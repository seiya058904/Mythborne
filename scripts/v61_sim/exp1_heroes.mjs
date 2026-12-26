import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildEngineBundle } from './build_engine.mjs';
import { SimWorkerPool, MAX_WORKERS } from './pool.mjs';
import {
  REPO_ROOT,
  AWAKEN_MIN_LEVEL,
  loadEndgameTemplate,
  wilsonCI,
  pearson,
  spearman,
  r2,
  r4,
} from './helpers.mjs';

const OUT_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v60_baseline');
mkdirSync(OUT_DIR, { recursive: true });

const tStart = performance.now();
const bundle = await buildEngineBundle();
const engine = await import(pathToFileURL(bundle.bundlePath).href);
const template = loadEndgameTemplate();
const pool = new SimWorkerPool(bundle.bundlePath, MAX_WORKERS);

const HERO_IDS = engine.PLAYABLE_DEITY_IDS;
console.log(`[Exp1] Starting V6.0 All-26-Heroes Baseline Study (${HERO_IDS.length} heroes, ${MAX_WORKERS} workers)...`);

// =============================================================================
// PART 1A: Exact V6.0 Stats & deityPower at 5 progression checkpoints
// =============================================================================
function heroCheckpoint(id, lv, awakenedMode) {
  const rank = engine.growthRank('deity', lv);
  const ascRank = engine.ASCENSIONS[id]?.rank ?? 'prism';
  const awakened = awakenedMode === 'all' ? true : awakenedMode === 'none' ? false : lv >= AWAKEN_MIN_LEVEL[ascRank];
  const owned = { id, level: lv, realm: rank - 1, stars: rank, skillLv: rank, awakened };
  const stats = engine.computeDeityStats(owned);
  const power = engine.assess(owned);
  return {
    level: lv,
    realm: owned.realm,
    stars: owned.stars,
    skillLv: owned.skillLv,
    awakened,
    stats,
    power: {
      body: power.body,
      tactic: power.tactic,
      total: power.total,
      profile: power.profile,
    },
  };
}

const heroMetadata = {};
for (const id of HERO_IDS) {
  const d = engine.DEITIES[id];
  const asc = engine.ASCENSIONS[id];
  const aspect = engine.deityAspect(id, true);
  heroMetadata[id] = {
    id,
    name: d.name,
    title: d.title,
    awakenedTitle: asc.title,
    rarity: d.rarity,
    ascensionRank: asc.rank,
    ascensionTier: aspect.tier,
    awakenMinLevel: AWAKEN_MIN_LEVEL[asc.rank],
    role: d.role,
    path: d.path,
    element: d.element,
    faction: d.faction,
    passiveKey: d.passive.key,
    exclusiveCost: d.exclusive.cost,
    exclusiveReusable: !!d.exclusive.reusable,
    checkpoints: {
      lv15_unawakened: heroCheckpoint(id, 15, 'none'),
      lv35_eligible: heroCheckpoint(id, 35, 'eligible'),
      lv45_eligible: heroCheckpoint(id, 45, 'eligible'),
      lv50_unawakened: heroCheckpoint(id, 50, 'none'),
      lv50_awakened: heroCheckpoint(id, 50, 'all'),
    },
  };
}

// =============================================================================
// PART 1B: Stratified Randomized Monte Carlo (26,000 EXACT simulateFullBattle)
// =============================================================================
const MC_COUNT = 26000;
const MC_FLOORS = [20, 30, 40, 45, 50, 55, 60, 65, 70, 75, 80];
const MC_BASE_SEED = 60100001;

// Curated diverse loadout pool used on 50% of MC trials (other 50% fully random treasures+scrolls)
const LOADOUT_POOL = [
  { treasures: ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'], scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'] },
  { treasures: ['kaiti_axe', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler'], scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_bagua', 'guard_tishen'] },
  { treasures: ['chaos_bell', 'kaiti_axe', 'shi_shen_spear', 'qian_kun_ding'], scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_bagua', 'guard_jinguang'] },
  { treasures: ['chaos_green_lotus', 'annihilation_mill', 'zhuxian_sword_map', 'pangu_banner'], scrolls: ['art_spirit_breath', 'art_weak_curse', 'array_zhuxian', 'guard_dinghai'] },
  { treasures: ['jade_disc_fate', 'hongmeng_ruler', 'taiji_scroll', 'merit_golden_lotus'], scrolls: ['art_spirit_breath', 'art_golden_elixir', 'array_liangyi', 'guard_tishen'] },
  { treasures: ['chaos_bell', 'kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate'], scrolls: ['art_spirit_breath', 'art_divine_focus', 'array_wuxing', 'guard_qingxin'] },
  { treasures: ['chaos_green_lotus', 'annihilation_mill', 'jade_disc_fate', 'taiji_scroll'], scrolls: ['art_spirit_breath', 'art_break_array', 'array_jiuqu', 'guard_dinghai'] },
  { treasures: ['kaiti_axe', 'chaos_bell', 'hongmeng_ruler', 'jade_disc_fate'], scrolls: ['art_spirit_breath', 'art_aegis_bell', 'array_bagua', 'guard_qimen'] },
];

console.log(`[Exp1-1B] Running ${MC_COUNT} EXACT Monte Carlo battles across floors [${MC_FLOORS.join(',')}]...`);
const tMc0 = performance.now();
const mcRes = await pool.runMonteCarlo(MC_COUNT, {
  floors: MC_FLOORS,
  policy: 'exact',
  heroLevel: 50,
  treasureLevel: 20,
  awakenedMode: 'all',
  loadoutPool: LOADOUT_POOL,
  randomSlotsProb: 0.2,
  baseSeed: MC_BASE_SEED,
});
const tMcSec = (performance.now() - tMc0) / 1000;
console.log(
  `[Exp1-1B] Done: ${mcRes.count} EXACT battles in ${r2(tMcSec)}s (${r2(mcRes.count / tMcSec)} bps), overall WR=${r4(mcRes.totalWins / mcRes.count)}`,
);

// Save raw MC accumulators for Exp4 synergy matrix merging
writeFileSync(
  resolve(OUT_DIR, '_raw_mc_exp1.json'),
  JSON.stringify({ baseSeed: MC_BASE_SEED, floors: MC_FLOORS, ...mcRes }),
);

// =============================================================================
// PART 1C: Controlled Leave-One-Out (LOO) Fixed-Shell Replacement Matrix (EXACT)
// =============================================================================
// 8 diverse 5-hero shells (4 front-slot open, 4 back-slot open) with balanced hero appearances
const LOO_SHELLS = [
  // Front-slot-1 open (slots: [0, OPEN, 2, 3, 4, 5])
  {
    name: 'front_water_thunder',
    openSlot: 1,
    slotRow: 'front',
    shell: ['ao_bing', null, 'sun_wukong', 'wen_zhong', 'nuwa', 'leizhenzi'],
    treasures: ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'],
    scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'],
  },
  {
    name: 'front_burn_melt',
    openSlot: 1,
    slotRow: 'front',
    shell: ['nezha', null, 'xingtian', 'hong_haier', 'yang_jian', 'guanyin'],
    treasures: ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'],
    scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_zhuxian', 'guard_tishen'],
  },
  {
    name: 'front_sword_control',
    openSlot: 1,
    slotRow: 'front',
    shell: ['pangu', null, 'niu_mowang', 'tongtian', 'fuxi', 'yunxiao'],
    treasures: ['kaiti_axe', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler'],
    scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_bagua', 'guard_tishen'],
  },
  {
    name: 'front_chan_burst',
    openSlot: 1,
    slotRow: 'front',
    shell: ['zhu_bajie', null, 'zhao_gongming', 'hou_yi', 'yuanshi', 'tang_sanzang'],
    treasures: ['chaos_bell', 'kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate'],
    scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'],
  },
  // Back-slot-4 open (slots: [0, 1, 2, 3, OPEN, 5])
  {
    name: 'back_primordial_core',
    openSlot: 4,
    slotRow: 'back',
    shell: ['pangu', 'xingtian', 'ao_bing', 'hou_yi', null, 'baize'],
    treasures: ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'],
    scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_bagua', 'guard_tishen'],
  },
  {
    name: 'back_west_bruiser',
    openSlot: 4,
    slotRow: 'back',
    shell: ['sun_wukong', 'zhu_bajie', 'niu_mowang', 'hong_haier', null, 'sha_wujing'],
    treasures: ['kaiti_axe', 'chaos_bell', 'jade_disc_fate', 'hongmeng_ruler'],
    scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'],
  },
  {
    name: 'back_jie_debuff',
    openSlot: 4,
    slotRow: 'back',
    shell: ['pangu', 'zhao_gongming', 'nezha', 'tongtian', null, 'shen_gongbao'],
    treasures: ['chaos_green_lotus', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler'],
    scrolls: ['art_spirit_breath', 'art_weak_curse', 'array_zhuxian', 'guard_tishen'],
  },
  {
    name: 'back_chan_thunder',
    openSlot: 4,
    slotRow: 'back',
    shell: ['ao_bing', 'yang_jian', 'jiang_ziya', 'wen_zhong', null, 'laojun'],
    treasures: ['chaos_green_lotus', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler'],
    scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'],
  },
];

const LOO_FLOORS = [45, 55, 65, 75, 85];
const LOO_SEEDS = [317, 1297, 3201, 7589];

const looTasks = [];
let tid = 0;
for (let si = 0; si < LOO_SHELLS.length; si++) {
  const sh = LOO_SHELLS[si];
  const candidates = [...HERO_IDS.filter((id) => !sh.shell.includes(id)), null];
  for (const cand of candidates) {
    const form = sh.shell.slice();
    form[sh.openSlot] = cand;
    for (const floor of LOO_FLOORS) {
      for (const seed of LOO_SEEDS) {
        looTasks.push({
          id: tid++,
          stageSpec: floor,
          saveSpec: {
            formation: form,
            treasures: sh.treasures,
            scrolls: sh.scrolls,
            heroLevel: 50,
            treasureLevel: 20,
            awakenedMode: 'all',
          },
          seed,
          policy: 'exact',
          meta: { si, shellName: sh.name, slotRow: sh.slotRow, cand: cand ?? '__EMPTY__', floor, seed },
        });
      }
    }
  }
}

console.log(`[Exp1-1C] Running ${looTasks.length} EXACT LOO replacement battles across 8 shells...`);
const tLoo0 = performance.now();
const looRes = await pool.evalBatch(looTasks);
const tLooSec = (performance.now() - tLoo0) / 1000;
console.log(`[Exp1-1C] Done: ${looRes.length} EXACT battles in ${r2(tLooSec)}s (${r2(looRes.length / tLooSec)} bps)`);

// Aggregate LOO metrics (paired against empty slot & against shell replacement average!)
const looByShellCand = new Map();
const looShellAvg = new Map();
for (const r of looRes) {
  const { si, cand } = r.meta;
  const k = `${si}|${cand}`;
  if (!looByShellCand.has(k)) looByShellCand.set(k, { n: 0, wins: 0, rounds: 0, alive: 0, timeouts: 0, hpPct: 0, dealt: 0, guarded: 0, assist: 0, control: 0, healed: 0 });
  const acc = looByShellCand.get(k);
  acc.n++; acc.wins += r.won; acc.rounds += r.rounds; acc.alive += r.aliveCount; acc.timeouts += r.timeout; acc.hpPct += r.avgHpPct;
  if (cand !== '__EMPTY__' && r.units[cand]) {
    acc.dealt += r.units[cand].dealt;
    acc.guarded += r.units[cand].guarded;
    acc.assist += r.units[cand].assist;
    acc.control += r.units[cand].control;
    acc.healed += r.units[cand].healed;
  }
  if (cand !== '__EMPTY__') {
    if (!looShellAvg.has(si)) looShellAvg.set(si, { n: 0, wins: 0, rounds: 0 });
    const sa = looShellAvg.get(si);
    sa.n++; sa.wins += r.won; sa.rounds += r.rounds;
  }
}

const looHeroSummary = {};
for (const id of [...HERO_IDS, '__EMPTY__']) {
  let allN = 0, allW = 0, deltaVsEmptySum = 0, deltaVsAvgSum = 0, shellsTested = 0;
  let prefDeltaVsAvgSum = 0, prefDeltaVsEmptySum = 0, prefShells = 0, prefN = 0, prefW = 0;
  const isFrontHero = id !== '__EMPTY__' && ['tank', 'warrior'].includes(engine.DEITIES[id].role);
  const perShell = {};

  for (let si = 0; si < LOO_SHELLS.length; si++) {
    const acc = looByShellCand.get(`${si}|${id}`);
    if (!acc) continue;
    const emptyAcc = looByShellCand.get(`${si}|__EMPTY__`);
    const avgAcc = looShellAvg.get(si);
    const wr = acc.wins / acc.n;
    const emptyWr = emptyAcc.wins / emptyAcc.n;
    const avgWr = avgAcc.wins / avgAcc.n;
    allN += acc.n;
    allW += acc.wins;
    deltaVsEmptySum += wr - emptyWr;
    deltaVsAvgSum += wr - avgWr;
    shellsTested++;

    const shRow = LOO_SHELLS[si].slotRow;
    if ((isFrontHero && shRow === 'front') || (!isFrontHero && shRow === 'back')) {
      prefDeltaVsAvgSum += wr - avgWr;
      prefDeltaVsEmptySum += wr - emptyWr;
      prefShells++;
      prefN += acc.n;
      prefW += acc.wins;
    }

    perShell[LOO_SHELLS[si].name] = {
      n: acc.n,
      wr: r4(wr),
      deltaVsEmpty: r4(wr - emptyWr),
      deltaVsShellAvg: r4(wr - avgWr),
      avgRounds: r2(acc.rounds / acc.n),
    };
  }
  looHeroSummary[id] = {
    shellsTested,
    n: allN,
    wr: r4(allW / Math.max(1, allN)),
    deltaVsEmpty: r4(deltaVsEmptySum / Math.max(1, shellsTested)),
    deltaVsReplacementAvg: r4(deltaVsAvgSum / Math.max(1, shellsTested)),
    preferredRowShells: prefShells,
    preferredRowWr: prefN ? r4(prefW / prefN) : null,
    preferredRowDeltaVsEmpty: prefShells ? r4(prefDeltaVsEmptySum / prefShells) : null,
    preferredRowDeltaVsAvg: prefShells ? r4(prefDeltaVsAvgSum / prefShells) : null,
    perShell,
  };
}

// =============================================================================
// PART 1D: Single-Relic Survival-Pressure Test (Lv45 & Lv50, All 26 + Empty)
// =============================================================================
const SURV_SHELLS = [
  ['xingtian', 'sun_wukong', 'niu_mowang', 'hou_yi', null, 'wen_zhong'],
  ['nezha', 'sun_wukong', 'niu_mowang', 'hong_haier', null, 'tongtian'],
  ['xingtian', 'zhu_bajie', 'zhao_gongming', 'leizhenzi', null, 'wen_zhong'],
  ['pangu', 'yang_jian', 'hou_yi', 'yuanshi', null, 'tongtian'],
];
const SURV_FLOORS = [25, 30, 35, 40, 45, 48, 50, 53];
const SURV_SEEDS = [317, 7589];
const SURV_RELIC = ['jin_jiao_scissors'];
const SURV_SCROLLS = ['art_spirit_breath', 'art_battle_drum', 'art_break_array', 'art_divine_focus'];

const survTasks = [];
let stid = 0;
for (const level of [45, 50]) {
  const awakenedMode = level >= 50 ? 'all' : 'eligible';
  for (let si = 0; si < SURV_SHELLS.length; si++) {
    const sh = SURV_SHELLS[si];
    const candidates = [...HERO_IDS.filter((id) => !sh.includes(id)), null];
    for (const cand of candidates) {
      const form = sh.slice();
      form[4] = cand;
      for (const floor of SURV_FLOORS) {
        for (const seed of SURV_SEEDS) {
          survTasks.push({
            id: stid++,
            stageSpec: floor,
            saveSpec: {
              formation: form,
              treasures: SURV_RELIC,
              scrolls: SURV_SCROLLS,
              heroLevel: level,
              treasureLevel: 20,
              awakenedMode,
            },
            seed,
            policy: 'exact',
            meta: { level, si, cand: cand ?? '__EMPTY__', floor, seed },
          });
        }
      }
    }
  }
}

console.log(`[Exp1-1D] Running ${survTasks.length} EXACT Single-Relic Survival-Pressure battles (Lv45 & Lv50)...`);
const tSurv0 = performance.now();
const survRes = await pool.evalBatch(survTasks);
const tSurvSec = (performance.now() - tSurv0) / 1000;
console.log(`[Exp1-1D] Done: ${survRes.length} EXACT battles in ${r2(tSurvSec)}s (${r2(survRes.length / tSurvSec)} bps)`);

const survSummary = { lv45: {}, lv50: {} };
for (const level of [45, 50]) {
  const key = `lv${level}`;
  const subset = survRes.filter((r) => r.meta.level === level);
  const byShellCand = new Map();
  for (const r of subset) {
    const k = `${r.meta.si}|${r.meta.cand}`;
    if (!byShellCand.has(k)) byShellCand.set(k, { n: 0, wins: 0, timeouts: 0, rounds: 0, alive: 0, hpPct: 0, guarded: 0, healed: 0, assist: 0, control: 0 });
    const a = byShellCand.get(k);
    a.n++; a.wins += r.won; a.timeouts += r.timeout; a.rounds += r.rounds; a.alive += r.aliveCount; a.hpPct += r.avgHpPct;
    const u = r.units[r.meta.cand];
    if (u) { a.guarded += u.guarded; a.healed += u.healed; a.assist += u.assist; a.control += u.control; }
  }
  for (const id of [...HERO_IDS, '__EMPTY__']) {
    let n = 0, wins = 0, timeouts = 0, rounds = 0, alive = 0, hpPct = 0, guarded = 0, healed = 0, assist = 0, control = 0;
    let deltaEmptySum = 0, shells = 0;
    for (let si = 0; si < SURV_SHELLS.length; si++) {
      const a = byShellCand.get(`${si}|${id}`);
      if (!a) continue;
      const e = byShellCand.get(`${si}|__EMPTY__`);
      n += a.n; wins += a.wins; timeouts += a.timeouts; rounds += a.rounds; alive += a.alive; hpPct += a.hpPct;
      guarded += a.guarded; healed += a.healed; assist += a.assist; control += a.control;
      deltaEmptySum += a.wins / a.n - e.wins / e.n;
      shells++;
    }
    survSummary[key][id] = {
      shells,
      n,
      wr: r4(wins / Math.max(1, n)),
      deltaVsEmpty: r4(deltaEmptySum / Math.max(1, shells)),
      timeoutRate: r4(timeouts / Math.max(1, n)),
      avgRounds: r2(rounds / Math.max(1, n)),
      avgAlive: r2(alive / Math.max(1, n)),
      avgTeamHpPct: r2(hpPct / Math.max(1, n)),
      avgHealed: Math.round(healed / Math.max(1, n)),
      avgGuarded: Math.round(guarded / Math.max(1, n)),
      avgAssist: Math.round(assist / Math.max(1, n)),
      avgControl: r2(control / Math.max(1, n)),
    };
  }
}

// =============================================================================
// PART 1E: Mid-Game & Campaign Progression Study (Lv11-35, Campaign + Endless 5-25)
// =============================================================================
const MID_CONTEXTS = [
  { label: 'camp_2-3_lv11', stage: '2-3', heroLevel: 11, treasureLevel: 4, awakenedMode: 'none' },
  { label: 'camp_3-3_lv18', stage: '3-3', heroLevel: 18, treasureLevel: 7, awakenedMode: 'none' },
  { label: 'camp_4-3_lv25', stage: '4-3', heroLevel: 25, treasureLevel: 10, awakenedMode: 'none' },
  { label: 'camp_5-3_lv33', stage: '5-3', heroLevel: 33, treasureLevel: 13, awakenedMode: 'eligible' },
  { label: 'endless_5_lv35', stage: 5, heroLevel: 35, treasureLevel: 14, awakenedMode: 'eligible' },
  { label: 'endless_10_lv35', stage: 10, heroLevel: 35, treasureLevel: 14, awakenedMode: 'eligible' },
  { label: 'endless_15_lv35', stage: 15, heroLevel: 35, treasureLevel: 14, awakenedMode: 'eligible' },
  { label: 'endless_25_lv35', stage: 25, heroLevel: 35, treasureLevel: 14, awakenedMode: 'eligible' },
];
const MID_SHELLS = [
  { openSlot: 1, shell: ['zhu_bajie', null, 'sun_wukong', 'hou_yi', 'guanyin', 'leizhenzi'] },
  { openSlot: 1, shell: ['ao_bing', null, 'nezha', 'wen_zhong', 'jiang_ziya', 'hong_haier'] },
  { openSlot: 4, shell: ['zhu_bajie', 'ao_bing', 'sun_wukong', 'hou_yi', null, 'leizhenzi'] },
  { openSlot: 4, shell: ['sha_wujing', 'niu_mowang', 'nezha', 'shen_gongbao', null, 'wen_zhong'] },
];
const MID_RELICS = ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus', 'xuanyuan_sword'];
const MID_SCROLLS = ['art_spirit_breath', 'art_aegis_bell', 'array_bagua', 'guard_dinghai'];
const MID_SEEDS = [409, 2027, 8191];

const midTasks = [];
let mtid = 0;
for (const ctx of MID_CONTEXTS) {
  for (let si = 0; si < MID_SHELLS.length; si++) {
    const sh = MID_SHELLS[si];
    const cands = [...HERO_IDS.filter((id) => !sh.shell.includes(id)), null];
    for (const cand of cands) {
      const form = sh.shell.slice();
      form[sh.openSlot] = cand;
      for (const seed of MID_SEEDS) {
        midTasks.push({
          id: mtid++,
          stageSpec: ctx.stage,
          saveSpec: {
            formation: form,
            treasures: MID_RELICS,
            scrolls: MID_SCROLLS,
            heroLevel: ctx.heroLevel,
            treasureLevel: ctx.treasureLevel,
            awakenedMode: ctx.awakenedMode,
          },
          seed,
          policy: 'exact',
          meta: { label: ctx.label, isAwakenedPhase: ctx.awakenedMode === 'eligible', si, cand: cand ?? '__EMPTY__' },
        });
      }
    }
  }
}

console.log(`[Exp1-1E] Running ${midTasks.length} EXACT Mid-Game/Campaign progression battles...`);
const tMid0 = performance.now();
const midRes = await pool.evalBatch(midTasks);
const tMidSec = (performance.now() - tMid0) / 1000;
console.log(`[Exp1-1E] Done: ${midRes.length} EXACT battles in ${r2(tMidSec)}s (${r2(midRes.length / tMidSec)} bps)`);

const midByCtxShellCand = new Map();
for (const r of midRes) {
  const k = `${r.meta.label}|${r.meta.si}|${r.meta.cand}`;
  if (!midByCtxShellCand.has(k)) midByCtxShellCand.set(k, { n: 0, wins: 0, rounds: 0 });
  const a = midByCtxShellCand.get(k);
  a.n++; a.wins += r.won; a.rounds += r.rounds;
}

const midHeroSummary = {};
for (const id of [...HERO_IDS, '__EMPTY__']) {
  let campN = 0, campW = 0, campDeltaEmpty = 0, campCells = 0;
  let lv35N = 0, lv35W = 0, lv35DeltaEmpty = 0, lv35Cells = 0;
  let allN = 0, allW = 0, allDeltaEmpty = 0, allCells = 0;
  const perStage = {};

  for (const ctx of MID_CONTEXTS) {
    let stN = 0, stW = 0, stDE = 0, stC = 0;
    for (let si = 0; si < MID_SHELLS.length; si++) {
      const a = midByCtxShellCand.get(`${ctx.label}|${si}|${id}`);
      if (!a) continue;
      const e = midByCtxShellCand.get(`${ctx.label}|${si}|__EMPTY__`);
      const wr = a.wins / a.n;
      const de = wr - e.wins / e.n;
      stN += a.n; stW += a.wins; stDE += de; stC++;
      allN += a.n; allW += a.wins; allDeltaEmpty += de; allCells++;
      if (ctx.awakenedMode === 'none') {
        campN += a.n; campW += a.wins; campDeltaEmpty += de; campCells++;
      } else {
        lv35N += a.n; lv35W += a.wins; lv35DeltaEmpty += de; lv35Cells++;
      }
    }
    if (stC > 0) perStage[ctx.label] = { n: stN, wr: r4(stW / stN), deltaVsEmpty: r4(stDE / stC) };
  }
  midHeroSummary[id] = {
    overallN: allN,
    overallWr: r4(allW / Math.max(1, allN)),
    overallDeltaVsEmpty: r4(allDeltaEmpty / Math.max(1, allCells)),
    unawakenedCampaignWr: r4(campW / Math.max(1, campN)),
    unawakenedCampaignDeltaEmpty: r4(campDeltaEmpty / Math.max(1, campCells)),
    lv33to35EligibleWr: r4(lv35W / Math.max(1, lv35N)),
    lv33to35EligibleDeltaEmpty: r4(lv35DeltaEmpty / Math.max(1, lv35Cells)),
    perStage,
  };
}

// =============================================================================
// SYNTHESIZE ALL-26 HERO PROFILES & POWER-VS-PERFORMANCE RESIDUALS
// =============================================================================
const mcBaselineWr = mcRes.totalWins / mcRes.count;
const heroesArr = [];

for (const id of HERO_IDS) {
  const meta = heroMetadata[id];
  const h = mcRes.heroes[id];
  const ci = wilsonCI(h.wins, h.n);

  // Ceiling Floor Score: sum of (floor * WR_on_floor) normalized by sum of floors,
  // plus highest floor with WR >= 50% in MC
  let floorWeightedSum = 0;
  let floorWeightTotal = 0;
  let highestFloorGe50 = 0;
  const byFloor = {};
  for (const f of MC_FLOORS) {
    const fd = h.byFloor[String(f)] ?? { n: 0, w: 0 };
    const fwr = fd.n ? fd.w / fd.n : 0;
    byFloor[String(f)] = { n: fd.n, wr: r4(fwr) };
    floorWeightedSum += f * fwr;
    floorWeightTotal += f;
    if (fwr >= 0.5 && f > highestFloorGe50) highestFloorGe50 = f;
  }
  const ceilingFloorScore = r2((floorWeightedSum / floorWeightTotal) * 100);

  const loo = looHeroSummary[id];
  const surv45 = survSummary.lv45[id];
  const surv50 = survSummary.lv50[id];
  const mid = midHeroSummary[id];

  heroesArr.push({
    ...meta,
    mc: {
      n: h.n,
      wins: h.wins,
      wr: ci.p,
      wilson95: [ci.lo, ci.hi],
      wrLiftVsBaseline: r4(ci.p - mcBaselineWr),
      timeoutRate: r4(h.timeouts / h.n),
      avgRounds: r2(h.rounds / h.n),
      survivalRate: r4(h.alive / h.n),
      avgHpPct: r2(h.hpPct / h.n),
      avgDealt: Math.round(h.dealt / h.n),
      avgTaken: Math.round(h.taken / h.n),
      avgHealed: Math.round(h.healed / h.n),
      avgShielded: Math.round(h.shielded / h.n),
      avgGuarded: Math.round(h.guarded / h.n),
      avgAssist: Math.round(h.assist / h.n),
      avgControl: r2(h.control / h.n),
      avgExCasts: r2(h.exCasts / h.n),
      frontN: h.frontN,
      frontWr: h.frontN ? r4(h.frontWins / h.frontN) : null,
      backN: h.backN,
      backWr: h.backN ? r4(h.backWins / h.backN) : null,
      nuwaHeartlinkFreq: h.nuwaWithN ? r4(h.heartlinkChosen / h.nuwaWithN) : null,
      nuwaWithCount: h.nuwaWithN,
      ceilingFloorScore,
      highestMcFloorGe50: highestFloorGe50,
      byFloor,
    },
    loo,
    survivalPressure: { lv45: surv45, lv50: surv50 },
    midGame: mid,
  });
}

// Compute Linear Regression Power -> MC Win Rate and Power -> LOO ΔWR
const powers = heroesArr.map((h) => h.checkpoints.lv50_awakened.power.total);
const mcWrs = heroesArr.map((h) => h.mc.wr);
const looDeltas = heroesArr.map((h) => h.loo.deltaVsReplacementAvg);
const ceilScores = heroesArr.map((h) => h.mc.ceilingFloorScore);

function linearFit(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
  const slope = den ? num / den : 0;
  const intercept = my - slope * mx;
  return { slope, intercept };
}

const fitMc = linearFit(powers, mcWrs);
const fitLoo = linearFit(powers, looDeltas);

// Also compute within-tier averages
const tierStats = {};
for (const tier of ['太初', '天曜', '神品']) {
  const list = heroesArr.filter((h) => h.ascensionTier === tier);
  const ps = list.map((h) => h.checkpoints.lv50_awakened.power.total);
  const ws = list.map((h) => h.mc.wr);
  const ls = list.map((h) => h.loo.deltaVsReplacementAvg);
  tierStats[tier] = {
    count: list.length,
    avgPower: Math.round(ps.reduce((a, b) => a + b, 0) / list.length),
    minPower: Math.min(...ps),
    maxPower: Math.max(...ps),
    avgMcWr: r4(ws.reduce((a, b) => a + b, 0) / list.length),
    avgLooDelta: r4(ls.reduce((a, b) => a + b, 0) / list.length),
    pearsonPowerVsMcWr: pearson(ps, ws),
    spearmanPowerVsMcWr: spearman(ps, ws),
  };
}

for (const h of heroesArr) {
  const p = h.checkpoints.lv50_awakened.power.total;
  const expectedMcWr = fitMc.intercept + fitMc.slope * p;
  const expectedLoo = fitLoo.intercept + fitLoo.slope * p;
  const tAvg = tierStats[h.ascensionTier];
  h.powerVsPerformance = {
    lv50AwakenedPower: p,
    expectedMcWrFromPower: r4(expectedMcWr),
    mcWrResidual: r4(h.mc.wr - expectedMcWr),
    expectedLooFromPower: r4(expectedLoo),
    looResidual: r4(h.loo.deltaVsReplacementAvg - expectedLoo),
    mcWrVsTierAvg: r4(h.mc.wr - tAvg.avgMcWr),
    looVsTierAvg: r4(h.loo.deltaVsReplacementAvg - tAvg.avgLooDelta),
  };
}

// Sort by composite exact performance (MC WR + LOO ΔWR)
heroesArr.sort((a, b) => b.mc.wr - a.mc.wr);

const totalExactBattles = mcRes.count + looRes.length + survRes.length + midRes.length;
const totalSec = (performance.now() - tStart) / 1000;

const output = {
  meta: {
    version: 'V6.0_baseline',
    experiment: 'exp1_heroes',
    policy: 'exact_simulateFullBattle_autoPlanner',
    workers: MAX_WORKERS,
    exactBattles: {
      mc: mcRes.count,
      loo: looRes.length,
      survivalPressure: survRes.length,
      midGame: midRes.length,
      total: totalExactBattles,
    },
    fastBattles: 0,
    runtimeSec: r2(totalSec),
    seeds: {
      mcBaseSeed: MC_BASE_SEED,
      looSeeds: LOO_SEEDS,
      survSeeds: SURV_SEEDS,
      midSeeds: MID_SEEDS,
    },
    floors: {
      mc: MC_FLOORS,
      loo: LOO_FLOORS,
      survival: SURV_FLOORS,
      midGame: MID_CONTEXTS.map((c) => c.label),
    },
    mcBaselineWr: r4(mcBaselineWr),
    mcByFloor: Object.fromEntries(
      Object.entries(mcRes.byFloor).map(([f, v]) => [f, { n: v.n, wr: r4(v.wins / v.n), avgRounds: r2(v.rounds / v.n), timeoutRate: r4(v.timeouts / v.n) }]),
    ),
    reproduceCmd: 'node scripts/v61_sim/exp1_heroes.mjs',
  },
  powerCorrelations: {
    all26: {
      pearsonPowerVsMcWr: pearson(powers, mcWrs),
      spearmanPowerVsMcWr: spearman(powers, mcWrs),
      pearsonPowerVsLooDelta: pearson(powers, looDeltas),
      spearmanPowerVsLooDelta: spearman(powers, looDeltas),
      pearsonPowerVsCeiling: pearson(powers, ceilScores),
      spearmanPowerVsCeiling: spearman(powers, ceilScores),
    },
    byAscensionTier: tierStats,
  },
  emptySlotBaselines: {
    loo: looHeroSummary.__EMPTY__,
    survivalLv45: survSummary.lv45.__EMPTY__,
    survivalLv50: survSummary.lv50.__EMPTY__,
    midGame: midHeroSummary.__EMPTY__,
  },
  heroes: heroesArr,
};

const outPath = resolve(OUT_DIR, 'heroes_v60.json');
writeFileSync(outPath, JSON.stringify(output, null, 2));
console.log(`[Exp1] COMPLETE! ${totalExactBattles} EXACT battles in ${r2(totalSec)}s -> ${outPath}`);

// Print concise table
console.log('\n=== TOP/BOTTOM HEROES (EXACT simulateFullBattle) ===');
console.log('Rank | Hero           | Tier | Power | MC_WR  | LOO_dAvg | LOO_dEmp | Ceil  | Surv45 | Surv50 | MidWR  | Resid');
heroesArr.forEach((h, i) => {
  console.log([
    String(i + 1).padStart(4),
    (h.id + ' ' + h.name).padEnd(16),
    h.ascensionTier.padEnd(3),
    String(h.checkpoints.lv50_awakened.power.total).padStart(5),
    (h.mc.wr * 100).toFixed(2).padStart(6),
    ((h.loo.deltaVsReplacementAvg >= 0 ? '+' : '') + (h.loo.deltaVsReplacementAvg * 100).toFixed(2)).padStart(8),
    ((h.loo.deltaVsEmpty >= 0 ? '+' : '') + (h.loo.deltaVsEmpty * 100).toFixed(2)).padStart(8),
    h.mc.ceilingFloorScore.toFixed(1).padStart(5),
    (h.survivalPressure.lv45.wr * 100).toFixed(1).padStart(6),
    (h.survivalPressure.lv50.wr * 100).toFixed(1).padStart(6),
    (h.midGame.overallWr * 100).toFixed(1).padStart(6),
    ((h.powerVsPerformance.mcWrResidual >= 0 ? '+' : '') + (h.powerVsPerformance.mcWrResidual * 100).toFixed(2)).padStart(6),
  ].join(' | '));
});

await pool.close();
