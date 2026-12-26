import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildEngineBundle } from './build_engine.mjs';
import { SimWorkerPool, MAX_WORKERS } from './pool.mjs';
import { REPO_ROOT, r2, r4 } from './helpers.mjs';

const IS_FINAL = process.env.V61_FINAL === '1';
const V60_PATH = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v60_baseline', 'loadout_v60.json');
const OUT_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', IS_FINAL ? 'v61_final' : 'v61_tuned');
const FILE_SUFFIX = IS_FINAL ? 'v61_final' : 'v61';
mkdirSync(OUT_DIR, { recursive: true });

const v60 = JSON.parse(readFileSync(V60_PATH, 'utf8'));
const v60T = Object.fromEntries(v60.treasures.map((t) => [t.id, t]));
const v60S = Object.fromEntries(v60.scrolls.map((s) => [s.id, s]));
const v60RPat = Object.fromEntries(v60.resonances.byPattern.map((p) => [p.pattern, p]));
const v60RStr = Object.fromEntries(v60.resonances.byStructure.map((p) => [p.id, p]));

const tStart = performance.now();
const bundle = await buildEngineBundle();
const engine = await import(pathToFileURL(bundle.bundlePath).href);
const pool = new SimWorkerPool(bundle.bundlePath, MAX_WORKERS);

const TREASURE_IDS = engine.ALL_TREASURE_IDS;
const SCROLL_IDS = engine.ALL_SCROLL_IDS;
console.log(`[V6.1 Exp2] Starting V6.1 Treasures(24), Resonances(15), Scrolls(18) Comparison Study (${MAX_WORKERS} workers)...`);

const TEST_TEAMS = [
  { name: 'water_thunder', formation: ['ao_bing', 'pangu', 'sun_wukong', 'wen_zhong', 'nuwa', 'leizhenzi'] },
  { name: 'burn_melt', formation: ['nezha', 'sun_wukong', 'xingtian', 'hong_haier', 'yang_jian', 'guanyin'] },
  { name: 'sword_metal', formation: ['pangu', 'niu_mowang', 'yang_jian', 'hou_yi', 'tongtian', 'fuxi'] },
  { name: 'control_drain', formation: ['ao_bing', 'zhu_bajie', 'zhao_gongming', 'yunxiao', 'shen_gongbao', 'yuanshi'] },
  { name: 'west_bruiser', formation: ['zhu_bajie', 'sun_wukong', 'niu_mowang', 'sha_wujing', 'hong_haier', 'tang_sanzang'] },
  { name: 'primordial_aid', formation: ['pangu', 'xingtian', 'jiang_ziya', 'hou_yi', 'baize', 'nuwa'] },
];
const BASE_SCROLLS = ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'];
const SEEDS_4 = [503, 1997, 4391, 9001];
const SEEDS_3 = [503, 1997, 4391];

// 2A-1: Standalone Single-Relic
const soloRelicTasks = [];
let tid = 0;
const SOLO_FLOORS = [35, 45, 55, 65];
for (const relic of [...TREASURE_IDS, null]) {
  for (let ti = 0; ti < TEST_TEAMS.length; ti++) {
    for (const floor of SOLO_FLOORS) {
      for (const seed of SEEDS_4) {
        soloRelicTasks.push({
          id: tid++,
          stageSpec: floor,
          saveSpec: { formation: TEST_TEAMS[ti].formation, treasures: relic ? [relic] : [], scrolls: BASE_SCROLLS, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' },
          seed, policy: 'exact', meta: { relic: relic ?? '__EMPTY__', ti, floor },
        });
      }
    }
  }
}
console.log(`[V6.1 Exp2-2A1] Running ${soloRelicTasks.length} EXACT standalone single-relic battles...`);
const soloRelicRes = await pool.evalBatch(soloRelicTasks);

// 2A-2: 4th-slot treasure swaps
const SWAP_BASES = [
  { name: 'postnatal_111', base: ['fantian_yin', 'zi_jin_gourd', 'huang_jin_rope'], alt: { fantian_yin: 'jin_jiao_scissors', zi_jin_gourd: 'feng_huo_banner', huang_jin_rope: 'yu_jing_bottle' } },
  { name: 'chaos_111', base: ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate'], alt: { kaiti_axe: 'chaos_bell', chaos_green_lotus: 'annihilation_mill', jade_disc_fate: 'hongmeng_ruler' } },
];
const SWAP_TEAMS = TEST_TEAMS.slice(0, 4);
const SWAP_FLOORS = [50, 60, 70, 80, 90];
const swapRelicTasks = [];
tid = 0;
for (const sb of SWAP_BASES) {
  for (const relic of [...TREASURE_IDS, null]) {
    const trio = sb.base.map((b) => (b === relic ? sb.alt[b] : b));
    const treasures = relic ? [...trio, relic] : trio;
    for (let ti = 0; ti < SWAP_TEAMS.length; ti++) {
      for (const floor of SWAP_FLOORS) {
        for (const seed of SEEDS_3) {
          swapRelicTasks.push({
            id: tid++,
            stageSpec: floor,
            saveSpec: { formation: SWAP_TEAMS[ti].formation, treasures, scrolls: BASE_SCROLLS, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' },
            seed, policy: 'exact', meta: { base: sb.name, relic: relic ?? '__EMPTY__', ti, floor },
          });
        }
      }
    }
  }
}
console.log(`[V6.1 Exp2-2A2] Running ${swapRelicTasks.length} EXACT 4th-slot treasure swap battles...`);
const swapRelicRes = await pool.evalBatch(swapRelicTasks);

// 2B: 15 Resonance Structures
const M_TOP = ['kaiti_axe', 'chaos_bell', 'shi_shen_spear', 'qian_kun_ding'];
const I_TOP = ['chaos_green_lotus', 'annihilation_mill', 'zhuxian_sword_map', 'pangu_banner'];
const Y_TOP = ['jade_disc_fate', 'hongmeng_ruler', 'taiji_scroll', 'merit_golden_lotus'];
const RESONANCE_CONFIGS = [
  { id: '4-0-0_martial', pattern: '4-0-0', primary: 'martial', treasures: M_TOP },
  { id: '4-0-0_immortal', pattern: '4-0-0', primary: 'immortal', treasures: I_TOP },
  { id: '4-0-0_mystic', pattern: '4-0-0', primary: 'mystic', treasures: Y_TOP },
  { id: '3-1-0_M3_I1', pattern: '3-1-0', primary: 'martial', treasures: [M_TOP[0], M_TOP[1], M_TOP[2], I_TOP[0]] },
  { id: '3-1-0_M3_Y1', pattern: '3-1-0', primary: 'martial', treasures: [M_TOP[0], M_TOP[1], M_TOP[2], Y_TOP[0]] },
  { id: '3-1-0_I3_M1', pattern: '3-1-0', primary: 'immortal', treasures: [I_TOP[0], I_TOP[1], I_TOP[2], M_TOP[0]] },
  { id: '3-1-0_I3_Y1', pattern: '3-1-0', primary: 'immortal', treasures: [I_TOP[0], I_TOP[1], I_TOP[2], Y_TOP[0]] },
  { id: '3-1-0_Y3_M1', pattern: '3-1-0', primary: 'mystic', treasures: [Y_TOP[0], Y_TOP[1], Y_TOP[2], M_TOP[0]] },
  { id: '3-1-0_Y3_I1', pattern: '3-1-0', primary: 'mystic', treasures: [Y_TOP[0], Y_TOP[1], Y_TOP[2], I_TOP[0]] },
  { id: '2-2-0_M2_I2', pattern: '2-2-0', primary: 'martial+immortal', treasures: [M_TOP[0], M_TOP[1], I_TOP[0], I_TOP[1]] },
  { id: '2-2-0_M2_Y2', pattern: '2-2-0', primary: 'martial+mystic', treasures: [M_TOP[0], M_TOP[1], Y_TOP[0], Y_TOP[1]] },
  { id: '2-2-0_I2_Y2', pattern: '2-2-0', primary: 'immortal+mystic', treasures: [I_TOP[0], I_TOP[1], Y_TOP[0], Y_TOP[1]] },
  { id: '2-1-1_M2_I1_Y1', pattern: '2-1-1', primary: 'martial', treasures: [M_TOP[0], M_TOP[1], I_TOP[0], Y_TOP[0]] },
  { id: '2-1-1_I2_M1_Y1', pattern: '2-1-1', primary: 'immortal', treasures: [I_TOP[0], I_TOP[1], M_TOP[0], Y_TOP[0]] },
  { id: '2-1-1_Y2_M1_I1', pattern: '2-1-1', primary: 'mystic', treasures: [Y_TOP[0], Y_TOP[1], M_TOP[0], I_TOP[0]] },
];
const RES_TEAMS = [
  { name: '6M_pure_martial', paths: '6M', formation: ['pangu', 'sun_wukong', 'nezha', 'yang_jian', 'xingtian', 'hou_yi'] },
  { name: '6I_pure_immortal', paths: '6I', formation: ['tongtian', 'yuanshi', 'hong_haier', 'wen_zhong', 'tieshan', 'yunxiao'] },
  { name: '6Y_pure_mystic', paths: '6Y', formation: ['sha_wujing', 'zhao_gongming', 'nuwa', 'fuxi', 'laojun', 'baize'] },
  { name: '4M_2Y', paths: '4M2Y', formation: ['pangu', 'sun_wukong', 'nezha', 'hou_yi', 'nuwa', 'baize'] },
  { name: '4I_2M', paths: '4I2M', formation: ['pangu', 'ao_bing', 'tongtian', 'wen_zhong', 'yuanshi', 'hong_haier'] },
  { name: '3M_3I', paths: '3M3I', formation: ['pangu', 'sun_wukong', 'yang_jian', 'tongtian', 'hong_haier', 'wen_zhong'] },
  { name: '2M_2I_2Y_balanced', paths: '2M2I2Y', formation: ['pangu', 'sun_wukong', 'tongtian', 'wen_zhong', 'nuwa', 'baize'] },
  { name: '3M_2I_1Y_default', paths: '3M2I1Y', formation: ['ao_bing', 'pangu', 'sun_wukong', 'wen_zhong', 'nuwa', 'leizhenzi'] },
];
const RES_FLOORS = [50, 60, 70, 80, 90];
const resTasks = [];
tid = 0;
for (const rc of RESONANCE_CONFIGS) {
  for (const rt of RES_TEAMS) {
    for (const floor of RES_FLOORS) {
      for (const seed of SEEDS_4) {
        resTasks.push({
          id: tid++,
          stageSpec: floor,
          saveSpec: { formation: rt.formation, treasures: rc.treasures, scrolls: BASE_SCROLLS, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' },
          seed, policy: 'exact', meta: { resId: rc.id, pattern: rc.pattern, teamName: rt.name, floor },
        });
      }
    }
  }
}
console.log(`[V6.1 Exp2-2B] Running ${resTasks.length} EXACT resonance structure battles...`);
const resRes = await pool.evalBatch(resTasks);

// 2C-1: Standalone Scrolls
const STD_RELICS = ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'];
const SCROLL_FLOORS = [45, 55, 65, 75, 85];
const soloScrollTasks = [];
tid = 0;
for (const sid of [...SCROLL_IDS, null]) {
  for (let ti = 0; ti < TEST_TEAMS.length; ti++) {
    for (const floor of SCROLL_FLOORS) {
      for (const seed of SEEDS_4) {
        soloScrollTasks.push({
          id: tid++,
          stageSpec: floor,
          saveSpec: { formation: TEST_TEAMS[ti].formation, treasures: STD_RELICS, scrolls: sid ? [sid] : [], heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' },
          seed, policy: 'exact', meta: { scroll: sid ?? '__EMPTY__', ti, floor },
        });
      }
    }
  }
}
console.log(`[V6.1 Exp2-2C1] Running ${soloScrollTasks.length} EXACT standalone 18-scroll battles...`);
const soloScrollRes = await pool.evalBatch(soloScrollTasks);

// 2C-2: Within-category 14-card scroll swaps
const artIds = engine.getScrollsByCategory('art').map((s) => s.id);
const arrayIds = engine.getScrollsByCategory('array').map((s) => s.id);
const guardIds = engine.getScrollsByCategory('guardian').map((s) => s.id);
const catSpecs = [
  ...arrayIds.map((id) => ({ cat: 'array', cand: id, scrolls: ['art_spirit_breath', 'art_battle_drum', 'guard_tishen', id] })),
  { cat: 'array', cand: '__EMPTY__', scrolls: ['art_spirit_breath', 'art_battle_drum', 'guard_tishen'] },
  ...guardIds.map((id) => ({ cat: 'guardian', cand: id, scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', id] })),
  { cat: 'guardian', cand: '__EMPTY__', scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_wuxing'] },
  ...artIds.filter((id) => id !== 'art_spirit_breath').map((id) => ({ cat: 'art_with_breath', cand: id, scrolls: ['art_spirit_breath', 'array_wuxing', 'guard_tishen', id] })),
  { cat: 'art_with_breath', cand: '__EMPTY__', scrolls: ['art_spirit_breath', 'array_wuxing', 'guard_tishen'] },
  ...artIds.filter((id) => id !== 'art_battle_drum').map((id) => ({ cat: 'art_with_drum', cand: id, scrolls: ['art_battle_drum', 'array_wuxing', 'guard_tishen', id] })),
  { cat: 'art_with_drum', cand: '__EMPTY__', scrolls: ['art_battle_drum', 'array_wuxing', 'guard_tishen'] },
];
const catScrollTasks = [];
tid = 0;
for (const sp of catSpecs) {
  for (let ti = 0; ti < TEST_TEAMS.length; ti++) {
    for (const floor of SCROLL_FLOORS) {
      for (const seed of SEEDS_3) {
        catScrollTasks.push({
          id: tid++,
          stageSpec: floor,
          saveSpec: { formation: TEST_TEAMS[ti].formation, treasures: STD_RELICS, scrolls: sp.scrolls, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' },
          seed, policy: 'exact', meta: { cat: sp.cat, cand: sp.cand, ti, floor },
        });
      }
    }
  }
}
console.log(`[V6.1 Exp2-2C2] Running ${catScrollTasks.length} EXACT within-category scroll swap battles...`);
const catScrollRes = await pool.evalBatch(catScrollTasks);

// Aggregate + V6.0 Deltas
let mcRaw = null;
const mcRawPath = resolve(OUT_DIR, `_raw_mc_exp1_${FILE_SUFFIX}.json`);
if (existsSync(mcRawPath)) mcRaw = JSON.parse(readFileSync(mcRawPath, 'utf8'));

function aggMap(rows, keyFn) {
  const m = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (!m.has(k)) m.set(k, { n: 0, wins: 0, rounds: 0, floorScore: 0, timeouts: 0, hp: 0 });
    const a = m.get(k);
    a.n++; a.wins += r.won; a.rounds += r.rounds; a.timeouts += r.timeout; a.hp += r.avgHpPct;
    if (r.won) a.floorScore += r.meta.floor;
  }
  return m;
}

const soloRelicMap = aggMap(soloRelicRes, (r) => r.meta.relic);
const swapRelicPostMap = aggMap(swapRelicRes.filter((r) => r.meta.base === 'postnatal_111'), (r) => r.meta.relic);
const swapRelicChaosMap = aggMap(swapRelicRes.filter((r) => r.meta.base === 'chaos_111'), (r) => r.meta.relic);
const emptySoloRelic = soloRelicMap.get('__EMPTY__');
const emptyPostSwap = swapRelicPostMap.get('__EMPTY__');
const emptyChaosSwap = swapRelicChaosMap.get('__EMPTY__');

const treasureReport = TREASURE_IDS.map((id) => {
  const def = engine.TREASURES[id];
  const tp = engine.treasurePower({ id, level: 20, refine: 5 });
  const solo = soloRelicMap.get(id);
  const sp = swapRelicPostMap.get(id);
  const sc = swapRelicChaosMap.get(id);
  const mc = mcRaw?.treasures?.[id];
  const mcBase = mcRaw ? mcRaw.totalWins / mcRaw.count : null;
  const soloWr = solo.wins / solo.n;
  const spWr = sp.wins / sp.n;
  const scWr = sc.wins / sc.n;
  const prev = v60T[id];
  const mcLift = mc ? r4(mc.wins / mc.n - mcBase) : null;

  return {
    id, name: def.name, tier: def.tier, path: def.path, passiveKey: def.passiveKey,
    activeCost: def.active.cost, reusable: !!def.active.reusable, isMerit: !!def.isMerit,
    powerLv20R5: tp,
    standalone: { n: solo.n, wr: r4(soloWr), deltaVsEmpty: r4(soloWr - emptySoloRelic.wins / emptySoloRelic.n), avgRounds: r2(solo.rounds / solo.n), floorScorePerBattle: r2(solo.floorScore / solo.n) },
    swapIntoPostnatal111: { n: sp.n, wr: r4(spWr), deltaVsEmpty: r4(spWr - emptyPostSwap.wins / emptyPostSwap.n), avgRounds: r2(sp.rounds / sp.n), floorScorePerBattle: r2(sp.floorScore / sp.n) },
    swapIntoChaos111: { n: sc.n, wr: r4(scWr), deltaVsEmpty: r4(scWr - emptyChaosSwap.wins / emptyChaosSwap.n), avgRounds: r2(sc.rounds / sc.n), floorScorePerBattle: r2(sc.floorScore / sc.n) },
    mcObserved: mc ? { n: mc.n, wr: r4(mc.wins / mc.n), liftVsBaseline: mcLift } : null,
    deltaVsV60: prev ? {
      power: tp.total - prev.powerLv20R5.total,
      standaloneWr: r4(soloWr - prev.standalone.wr),
      postSwapWr: r4(spWr - prev.swapIntoPostnatal111.wr),
      chaosSwapWr: r4(scWr - prev.swapIntoChaos111.wr),
      mcLift: mcLift != null && prev.mcObserved ? r4(mcLift - prev.mcObserved.liftVsBaseline) : null,
    } : null,
  };
}).sort((a, b) => b.standalone.wr - a.standalone.wr || b.swapIntoChaos111.wr - a.swapIntoChaos111.wr);

const resById = aggMap(resRes, (r) => r.meta.resId);
const resByPattern = aggMap(resRes, (r) => r.meta.pattern);
const resByCell = aggMap(resRes, (r) => `${r.meta.resId}|${r.meta.teamName}`);

const resonanceReport = {
  byPattern: ['4-0-0', '3-1-0', '2-2-0', '2-1-1'].map((pat) => {
    const a = resByPattern.get(pat);
    const wr = a.wins / a.n;
    const prev = v60RPat[pat];
    return {
      pattern: pat, n: a.n, wr: r4(wr), avgRounds: r2(a.rounds / a.n), floorScorePerBattle: r2(a.floorScore / a.n),
      v60Wr: prev?.wr ?? null, deltaVsV60Wr: prev ? r4(wr - prev.wr) : null,
    };
  }),
  byStructure: RESONANCE_CONFIGS.map((rc) => {
    const a = resById.get(rc.id);
    const wr = a.wins / a.n;
    const prev = v60RStr[rc.id];
    const byTeam = {};
    for (const rt of RES_TEAMS) {
      const c = resByCell.get(`${rc.id}|${rt.name}`);
      byTeam[rt.name] = { n: c.n, wr: r4(c.wins / c.n), avgRounds: r2(c.rounds / c.n) };
    }
    return {
      id: rc.id, pattern: rc.pattern, primary: rc.primary, treasures: rc.treasures,
      n: a.n, wr: r4(wr), avgRounds: r2(a.rounds / a.n), floorScorePerBattle: r2(a.floorScore / a.n),
      v60Wr: prev?.wr ?? null, deltaVsV60Wr: prev ? r4(wr - prev.wr) : null,
      byTeam,
    };
  }).sort((a, b) => b.wr - a.wr),
  bestStructurePerTeam: RES_TEAMS.map((rt) => {
    const ranked = RESONANCE_CONFIGS.map((rc) => {
      const c = resByCell.get(`${rc.id}|${rt.name}`);
      return { id: rc.id, pattern: rc.pattern, wr: r4(c.wins / c.n), avgRounds: r2(c.rounds / c.n) };
    }).sort((a, b) => b.wr - a.wr || a.avgRounds - b.avgRounds);
    return { team: rt.name, paths: rt.paths, top3: ranked.slice(0, 3), bottom2: ranked.slice(-2) };
  }),
};

const soloScrollMap = aggMap(soloScrollRes, (r) => r.meta.scroll);
const emptySoloScroll = soloScrollMap.get('__EMPTY__');
const catScrollMap = aggMap(catScrollRes, (r) => `${r.meta.cat}|${r.meta.cand}`);

const scrollReport = SCROLL_IDS.map((id) => {
  const def = engine.SECRET_SCROLLS[id];
  const solo = soloScrollMap.get(id);
  const soloWr = solo.wins / solo.n;
  const mc = mcRaw?.scrolls?.[id];
  const mcBase = mcRaw ? mcRaw.totalWins / mcRaw.count : null;
  const prev = v60S[id];

  let deckTest = null;
  if (def.category === 'array') {
    const a = catScrollMap.get(`array|${id}`); const e = catScrollMap.get('array|__EMPTY__');
    deckTest = { context: 'array_slot_in_14card', n: a.n, wr: r4(a.wins / a.n), deltaVsEmpty: r4(a.wins / a.n - e.wins / e.n), avgRounds: r2(a.rounds / a.n) };
  } else if (def.category === 'guardian') {
    const a = catScrollMap.get(`guardian|${id}`); const e = catScrollMap.get('guardian|__EMPTY__');
    deckTest = { context: 'guardian_slot_in_14card', n: a.n, wr: r4(a.wins / a.n), deltaVsEmpty: r4(a.wins / a.n - e.wins / e.n), avgRounds: r2(a.rounds / a.n) };
  } else {
    const a1 = catScrollMap.get(`art_with_breath|${id}`); const e1 = catScrollMap.get('art_with_breath|__EMPTY__');
    const a2 = catScrollMap.get(`art_with_drum|${id}`); const e2 = catScrollMap.get('art_with_drum|__EMPTY__');
    const parts = [];
    if (a1) parts.push({ wr: a1.wins / a1.n, de: a1.wins / a1.n - e1.wins / e1.n, r: a1.rounds / a1.n, n: a1.n });
    if (a2) parts.push({ wr: a2.wins / a2.n, de: a2.wins / a2.n - e2.wins / e2.n, r: a2.rounds / a2.n, n: a2.n });
    deckTest = {
      context: 'art_slot_in_14card', n: parts.reduce((s, p) => s + p.n, 0),
      wr: r4(parts.reduce((s, p) => s + p.wr, 0) / parts.length),
      deltaVsEmpty: r4(parts.reduce((s, p) => s + p.de, 0) / parts.length),
      avgRounds: r2(parts.reduce((s, p) => s + p.r, 0) / parts.length),
    };
  }

  return {
    id, name: def.name, category: def.category, cost: def.cost, reusable: !!def.reusable,
    powerVal: engine.cardPower({ roster: {}, treasures: {} }, 'scroll', id).tactic,
    standalone: { n: solo.n, wr: r4(soloWr), deltaVsEmpty: r4(soloWr - emptySoloScroll.wins / emptySoloScroll.n), avgRounds: r2(solo.rounds / solo.n), floorScorePerBattle: r2(solo.floorScore / solo.n) },
    in14CardDeck: deckTest,
    mcObserved: mc ? { n: mc.n, wr: r4(mc.wins / mc.n), liftVsBaseline: r4(mc.wins / mc.n - mcBase) } : null,
    deltaVsV60: prev ? {
      standaloneDeltaEmpty: r4((soloWr - emptySoloScroll.wins / emptySoloScroll.n) - prev.standalone.deltaVsEmpty),
      deckDeltaEmpty: r4(deckTest.deltaVsEmpty - prev.in14CardDeck.deltaVsEmpty),
    } : null,
  };
}).sort((a, b) => b.in14CardDeck.deltaVsEmpty - a.in14CardDeck.deltaVsEmpty);

const totalExactBattles = soloRelicRes.length + swapRelicRes.length + resRes.length + soloScrollRes.length + catScrollRes.length;
const totalSec = (performance.now() - tStart) / 1000;

const output = {
  meta: {
    version: IS_FINAL ? 'V6.1_final_pass2' : 'V6.1_tuned',
    experiment: IS_FINAL ? 'exp2_loadout_v61_final' : 'exp2_loadout_v61',
    policy: 'exact_simulateFullBattle_autoPlanner',
    workers: MAX_WORKERS,
    exactBattles: {
      standaloneTreasures: soloRelicRes.length, fourthSlotTreasureSwaps: swapRelicRes.length,
      resonanceStructures: resRes.length, standaloneScrolls: soloScrollRes.length,
      categoryDeckScrollSwaps: catScrollRes.length, total: totalExactBattles,
    },
    fastBattles: 0,
    runtimeSec: r2(totalSec),
    seeds: { seeds4: SEEDS_4, seeds3: SEEDS_3 },
    reproduceCmd: IS_FINAL ? 'V61_FINAL=1 node scripts/v61_sim/run_v61_exp2.mjs' : 'node scripts/v61_sim/run_v61_exp2.mjs',
  },
  treasures: treasureReport,
  resonances: resonanceReport,
  scrolls: scrollReport,
};

const outPath = resolve(OUT_DIR, `loadout_${FILE_SUFFIX}.json`);
writeFileSync(outPath, JSON.stringify(output, null, 2));
console.log(`[V6.1 Exp2] COMPLETE! ${totalExactBattles} EXACT battles in ${r2(totalSec)}s -> ${outPath}`);

console.log('\n=== V6.1 RESONANCE PATTERNS (vs V6.0) ===');
for (const p of resonanceReport.byPattern) {
  console.log(`${p.pattern} | V6.0=${(p.v60Wr*100).toFixed(1)}% -> V6.1=${(p.wr*100).toFixed(1)}% (Δ=${(p.deltaVsV60Wr>=0?'+':'')+(p.deltaVsV60Wr*100).toFixed(1)}%) | FloorSc=${p.floorScorePerBattle}`);
}
console.log('\n=== V6.1 ALL 24 TREASURES (SoloWR / PostWR / ChaosWR / MC_Lift & Δ vs V6.0) ===');
for (const t of treasureReport) {
  const d = t.deltaVsV60;
  console.log(`${t.id.padEnd(20)} | ${t.tier.padEnd(9)} | Pow=${String(t.powerLv20R5.total).padStart(4)}(${(d.power>=0?'+':'')+d.power}) | Solo=${(t.standalone.wr*100).toFixed(1)}%(${(d.standaloneWr>=0?'+':'')+(d.standaloneWr*100).toFixed(1)}%) | Post=${(t.swapIntoPostnatal111.wr*100).toFixed(1)}% | Chaos=${(t.swapIntoChaos111.wr*100).toFixed(1)}% | MC=${t.mcObserved?(t.mcObserved.liftVsBaseline>=0?'+':'')+(t.mcObserved.liftVsBaseline*100).toFixed(2)+'%':'-'}`);
}
console.log('\n=== V6.1 ALL 18 SCROLLS ===');
for (const s of scrollReport) {
  console.log(`${s.id.padEnd(20)} | ${s.category.padEnd(8)} | DeckΔ=${(s.in14CardDeck.deltaVsEmpty>=0?'+':'')+(s.in14CardDeck.deltaVsEmpty*100).toFixed(1)}% | SoloΔ=${(s.standalone.deltaVsEmpty>=0?'+':'')+(s.standalone.deltaVsEmpty*100).toFixed(1)}%`);
}

await pool.close();
