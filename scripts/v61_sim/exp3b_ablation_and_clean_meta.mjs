import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildEngineBundle } from './build_engine.mjs';
import { SimWorkerPool, MAX_WORKERS } from './pool.mjs';
import { REPO_ROOT, buildSave, mulberry32, wilsonCI, r2, r4 } from './helpers.mjs';

const OUT_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v60_baseline');
mkdirSync(OUT_DIR, { recursive: true });

const tStart = performance.now();
const bundle = await buildEngineBundle();
const engine = await import(pathToFileURL(bundle.bundlePath).href);
const pool = new SimWorkerPool(bundle.bundlePath, MAX_WORKERS);

const HERO_IDS = engine.PLAYABLE_DEITY_IDS;
const NO_HH_HEROES = HERO_IDS.filter((id) => id !== 'hong_haier');
const TREASURE_IDS = engine.ALL_TREASURE_IDS;
const NO_JADE_TREASURES = TREASURE_IDS.filter((id) => id !== 'jade_disc_fate');
const SCROLL_IDS = engine.ALL_SCROLL_IDS;
const ART_IDS = engine.getScrollsByCategory('art').map((s) => s.id);
const ARRAY_IDS = engine.getScrollsByCategory('array').map((s) => s.id);
const GUARD_IDS = engine.getScrollsByCategory('guardian').map((s) => s.id);

// Identical unseen held-out test suite from Exp3 (400 battles/team!)
const HELDOUT_SEEDS_4 = [90011, 90247, 90499, 90749];
const HELDOUT_SEEDS_6 = [90011, 90127, 90247, 90373, 90499, 90617];
const HELDOUT_BRACKETS = [
  { name: 'F20_35', floors: Array.from({ length: 16 }, (_, i) => 20 + i), seeds: HELDOUT_SEEDS_4 },
  { name: 'F40_55', floors: Array.from({ length: 16 }, (_, i) => 40 + i), seeds: HELDOUT_SEEDS_6 },
  { name: 'F60_75', floors: Array.from({ length: 16 }, (_, i) => 60 + i), seeds: HELDOUT_SEEDS_6 },
  { name: 'F80_95', floors: Array.from({ length: 16 }, (_, i) => 80 + i), seeds: HELDOUT_SEEDS_6 },
  { name: 'F96_120', floors: [96, 98, 100, 102, 104, 106, 108, 110, 112, 115, 118, 120], seeds: HELDOUT_SEEDS_4 },
];
const HELDOUT_TESTS = [];
for (const br of HELDOUT_BRACKETS) {
  for (const floor of br.floors) {
    for (const seed of br.seeds) HELDOUT_TESTS.push({ bracket: br.name, floor, seed });
  }
}

console.log(`[Exp3B] Starting 2x2x2 Broken-Engine Ablation + Non-Hong-Haier Clean-Meta Discovery (${MAX_WORKERS} workers)...`);

// =============================================================================
// PART 1: EXACT 2x2x2 Factorial Ablation on Rank #1 Team (hong_haier x feng_huo_banner x jade_disc_fate)
// =============================================================================
// Rank #1: [zhao_gongming, niu_mowang, laojun, hong_haier, jiang_ziya, tieshan]
// Relics:  [feng_huo_banner, qian_kun_ding, jade_disc_fate, zi_jin_gourd]
// Scrolls: [array_wuxing, array_zhuxian, art_divine_focus, guard_qingxin]
// Substitutions when ablated (top tier fair substitutes):
//   hong_haier      -> tongtian (highest-power Origin mage)
//   feng_huo_banner -> chaos_green_lotus (Chaos Immortal relic)
//   jade_disc_fate  -> hongmeng_ruler (Chaos Mystic relic)
const BASE_FORM = ['zhao_gongming', 'niu_mowang', 'laojun', 'hong_haier', 'jiang_ziya', 'tieshan'];
const BASE_RELICS = ['feng_huo_banner', 'qian_kun_ding', 'jade_disc_fate', 'zi_jin_gourd'];
const BASE_SCROLLS = ['array_wuxing', 'array_zhuxian', 'art_divine_focus', 'guard_qingxin'];

const ABLATIONS = [];
for (const hasHH of [true, false]) {
  for (const hasFHB of [true, false]) {
    for (const hasJade of [true, false]) {
      const form = BASE_FORM.map((h) => (h === 'hong_haier' && !hasHH ? 'tongtian' : h));
      const relics = BASE_RELICS.map((r) =>
        r === 'feng_huo_banner' && !hasFHB ? 'chaos_green_lotus' :
        r === 'jade_disc_fate' && !hasJade ? 'hongmeng_ruler' : r,
      );
      ABLATIONS.push({
        label: `HH=${hasHH ? 1 : 0}_FHB=${hasFHB ? 1 : 0}_JADE=${hasJade ? 1 : 0}`,
        hasHH, hasFHB, hasJade,
        formation: form,
        treasures: relics,
        scrolls: BASE_SCROLLS,
      });
    }
  }
}

const abTasks = [];
let atid = 0;
for (let ai = 0; ai < ABLATIONS.length; ai++) {
  const ab = ABLATIONS[ai];
  for (const ht of HELDOUT_TESTS) {
    abTasks.push({
      id: atid++,
      stageSpec: ht.floor,
      saveSpec: { formation: ab.formation, treasures: ab.treasures, scrolls: ab.scrolls, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' },
      seed: ht.seed,
      policy: 'exact',
      meta: { ai, bracket: ht.bracket, floor: ht.floor },
    });
  }
}

console.log(`[Exp3B-1] Running ${abTasks.length} EXACT 2x2x2 factorial ablation battles on unseen held-out suite...`);
const tAb0 = performance.now();
const abRes = await pool.evalBatch(abTasks);
console.log(`[Exp3B-1] Done in ${r2((performance.now() - tAb0) / 1000)}s`);

const ablationSummary = ABLATIONS.map((ab, ai) => {
  const rows = abRes.filter((r) => r.meta.ai === ai);
  const byBracket = {};
  for (const br of HELDOUT_BRACKETS) {
    const sub = rows.filter((r) => r.meta.bracket === br.name);
    byBracket[br.name] = {
      wr: r4(sub.reduce((s, r) => s + r.won, 0) / sub.length),
      avgRounds: r2(sub.reduce((s, r) => s + r.rounds, 0) / sub.length),
      timeoutRate: r4(sub.reduce((s, r) => s + r.timeout, 0) / sub.length),
    };
  }
  const fMap = new Map();
  for (const r of rows) {
    if (!fMap.has(r.meta.floor)) fMap.set(r.meta.floor, { n: 0, w: 0 });
    fMap.get(r.meta.floor).n++; fMap.get(r.meta.floor).w += r.won;
  }
  let max50 = 0;
  for (const [f, v] of fMap.entries()) if (v.w / v.n >= 0.5 && f > max50) max50 = f;
  const wAll = rows.reduce((s, r) => s + r.won, 0);
  const save = buildSave(engine, { formation: ab.formation, treasures: ab.treasures, scrolls: ab.scrolls, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' });
  return {
    ...ab,
    formationPower: engine.formationPower(save).total,
    overallWr: r4(wAll / rows.length),
    overallAvgRounds: r2(rows.reduce((s, r) => s + r.rounds, 0) / rows.length),
    overallTimeoutRate: r4(rows.reduce((s, r) => s + r.timeout, 0) / rows.length),
    maxFloorGe50Wr: max50,
    byBracket,
  };
});

// =============================================================================
// PART 2: Non-Hong-Haier Clean-Meta Evolutionary Discovery (2 modes: w/ Jade Disc & w/o Jade Disc)
// =============================================================================
const TRAIN_CLEAN = [
  { floor: 52, seed: 101 }, { floor: 57, seed: 211 }, { floor: 62, seed: 307 }, { floor: 67, seed: 401 },
  { floor: 72, seed: 503 }, { floor: 77, seed: 601 }, { floor: 82, seed: 701 }, { floor: 87, seed: 809 },
  { floor: 55, seed: 907 }, { floor: 65, seed: 1009 }, { floor: 75, seed: 1103 }, { floor: 85, seed: 1201 },
  { floor: 90, seed: 1301 }, { floor: 95, seed: 1409 }, { floor: 100, seed: 1511 }, { floor: 105, seed: 1601 },
];

const CLEAN_TRACKS = [
  { id: 'no_hh_unconstrained', cn: '无红孩儿·全灵宝极境', heroes: NO_HH_HEROES, relics: TREASURE_IDS },
  { id: 'no_hh_no_jade', cn: '无红孩儿且无玉碟·纯净极境', heroes: NO_HH_HEROES, relics: NO_JADE_TREASURES },
  { id: 'no_hh_water_thunder', cn: '无红孩儿·水雷感电', heroes: NO_HH_HEROES, relics: TREASURE_IDS,
    validate: (f) => f.filter((h) => ['ao_bing','yunxiao','sha_wujing','zhao_gongming','guanyin','shen_gongbao'].includes(h)).length >= 2 && f.filter((h) => ['wen_zhong','leizhenzi','yuanshi','yang_jian','fuxi'].includes(h)).length >= 2 },
  { id: 'no_hh_sword_metal', cn: '无红孩儿·诛仙剑阵', heroes: NO_HH_HEROES, relics: TREASURE_IDS,
    validate: (f) => f.includes('tongtian') && f.filter((h) => ['hou_yi','laojun','jiang_ziya','baize','fuxi','shen_gongbao','yuanshi'].includes(h)).length >= 2 },
  { id: 'no_hh_nuwa_sustain', cn: '无红孩儿·女娲护阵', heroes: NO_HH_HEROES, relics: TREASURE_IDS,
    validate: (f) => f.includes('nuwa') && f.filter((h) => ['pangu','guanyin','tang_sanzang','sha_wujing','ao_bing','fuxi','laojun'].includes(h)).length >= 2 },
  { id: 'no_hh_martial_burst', cn: '无红孩儿·武道爆发', heroes: NO_HH_HEROES, relics: TREASURE_IDS,
    validate: (f) => f.filter((h) => ['sun_wukong','nezha','yang_jian','hou_yi','xingtian','niu_mowang','pangu'].includes(h)).length >= 4 },
];

function pickDistinct(rng, arr, k) {
  const c = arr.slice(), out = [];
  for (let i = 0; i < k && c.length; i++) {
    const idx = Math.floor(rng() * c.length);
    out.push(c[idx]); c[idx] = c[c.length - 1]; c.pop();
  }
  return out;
}

let fastBattles = 0;
const cleanWinners = [];

for (let ti = 0; ti < CLEAN_TRACKS.length; ti++) {
  const tr = CLEAN_TRACKS[ti];
  const rng = mulberry32(60390001 + ti * 7919);
  const evalCache = new Map();
  const fitFn = (r) => r.floorScore * 1.4 + (r.wins / r.n) * 450 - (r.rounds / r.n) * 2.5 - (r.timeouts / r.n) * 60;
  const gKey = (g) => `${g.formation.join(',')}|${g.treasures.slice().sort().join(',')}|${g.scrolls.slice().sort().join(',')}`;

  const randValid = () => {
    for (let tries = 0; tries < 200; tries++) {
      const f = pickDistinct(rng, tr.heroes, 6);
      if (!tr.validate || tr.validate(f)) {
        return {
          formation: f,
          treasures: pickDistinct(rng, tr.relics, 4),
          scrolls: [...pickDistinct(rng, ART_IDS, 2), ...pickDistinct(rng, ARRAY_IDS, 1), ...pickDistinct(rng, GUARD_IDS, 1)],
        };
      }
    }
    return {
      formation: pickDistinct(rng, tr.heroes, 6),
      treasures: pickDistinct(rng, tr.relics, 4),
      scrolls: pickDistinct(rng, SCROLL_IDS, 4),
    };
  };

  let pop = Array.from({ length: 48 }, () => randValid());
  let bestObj = null;

  for (let gen = 0; gen < 18; gen++) {
    const uniq = [];
    const seen = new Set();
    for (const g of pop) {
      const k = gKey(g);
      if (!evalCache.has(k) && !seen.has(k)) { seen.add(k); uniq.push({ id: k, ...g }); }
    }
    if (uniq.length) {
      const res = await pool.evoEvalBatch(uniq, TRAIN_CLEAN, { policy: 'fast' });
      fastBattles += uniq.length * TRAIN_CLEAN.length;
      for (const r of res) evalCache.set(r.id, { raw: r, fit: fitFn(r) });
    }
    const scored = pop.map((g) => ({ genome: g, ...evalCache.get(gKey(g)) })).sort((a, b) => b.fit - a.fit);
    if (!bestObj || scored[0].fit > bestObj.fit) bestObj = scored[0];
    if (gen === 17) break;

    const next = scored.slice(0, 8).map((s) => s.genome);
    while (next.length < 44) {
      const parent = scored[Math.floor(rng() * 16)].genome;
      let child = null;
      for (let tries = 0; tries < 25; tries++) {
        const f = parent.formation.slice();
        const rel = parent.treasures.slice();
        const scr = parent.scrolls.slice();
        const roll = rng();
        if (roll < 0.4) {
          const i = Math.floor(rng() * 6);
          const av = tr.heroes.filter((h) => !f.includes(h));
          f[i] = av[Math.floor(rng() * av.length)];
        } else if (roll < 0.55) {
          const a = Math.floor(rng() * 6); let b = Math.floor(rng() * 5); if (b >= a) b++;
          [f[a], f[b]] = [f[b], f[a]];
        } else if (roll < 0.8) {
          const i = Math.floor(rng() * 4);
          const av = tr.relics.filter((r) => !rel.includes(r));
          rel[i] = av[Math.floor(rng() * av.length)];
        } else {
          const i = Math.floor(rng() * 4);
          const av = SCROLL_IDS.filter((s) => !scr.includes(s));
          scr[i] = av[Math.floor(rng() * av.length)];
        }
        if (!tr.validate || tr.validate(f)) { child = { formation: f, treasures: rel, scrolls: scr }; break; }
      }
      next.push(child ?? randValid());
    }
    while (next.length < 48) next.push(randValid());
    pop = next;
  }

  // 1 round fast hill-climb on bestObj
  let cur = bestObj;
  const nbrs = [];
  const seenN = new Set([gKey(cur.genome)]);
  const addN = (g) => {
    if (tr.validate && !tr.validate(g.formation)) return;
    const k = gKey(g); if (seenN.has(k) || evalCache.has(k)) return;
    seenN.add(k); nbrs.push({ id: k, ...g });
  };
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const f = cur.genome.formation.slice(); [f[a], f[b]] = [f[b], f[a]]; addN({ formation: f, treasures: cur.genome.treasures, scrolls: cur.genome.scrolls }); }
  for (let i = 0; i < 4; i++) for (const r of tr.relics) { if (cur.genome.treasures.includes(r)) continue; const rel = cur.genome.treasures.slice(); rel[i] = r; addN({ formation: cur.genome.formation, treasures: rel, scrolls: cur.genome.scrolls }); }
  for (let i = 0; i < 4; i++) for (const s of SCROLL_IDS) { if (cur.genome.scrolls.includes(s)) continue; const sc = cur.genome.scrolls.slice(); sc[i] = s; addN({ formation: cur.genome.formation, treasures: cur.genome.treasures, scrolls: sc }); }
  for (let i = 0; i < 6; i++) for (const h of tr.heroes) { if (cur.genome.formation.includes(h)) continue; const f = cur.genome.formation.slice(); f[i] = h; addN({ formation: f, treasures: cur.genome.treasures, scrolls: cur.genome.scrolls }); }
  if (nbrs.length) {
    const res = await pool.evoEvalBatch(nbrs, TRAIN_CLEAN, { policy: 'fast' });
    fastBattles += nbrs.length * TRAIN_CLEAN.length;
    for (let i = 0; i < res.length; i++) {
      const fit = fitFn(res[i]);
      if (fit > cur.fit) cur = { genome: { formation: nbrs[i].formation, treasures: nbrs[i].treasures, scrolls: nbrs[i].scrolls }, fit, raw: res[i] };
    }
  }
  cleanWinners.push({ id: tr.id, cn: tr.cn, ...cur.genome });
  console.log(`  [Clean ${tr.id.padEnd(20)}] fastWR=${r4(cur.raw.wins / cur.raw.n)} | [${cur.genome.formation.join(',')}] | [${cur.genome.treasures.join(',')}]`);
}

// Validate all 6 clean-meta champions on IDENTICAL 400 UNSEEN HELD-OUT EXACT BATTLES!
const cleanTasks = [];
let ctid = 0;
for (let ci = 0; ci < cleanWinners.length; ci++) {
  const cw = cleanWinners[ci];
  for (const ht of HELDOUT_TESTS) {
    cleanTasks.push({
      id: ctid++,
      stageSpec: ht.floor,
      saveSpec: { formation: cw.formation, treasures: cw.treasures, scrolls: cw.scrolls, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' },
      seed: ht.seed,
      policy: 'exact',
      meta: { ci, bracket: ht.bracket, floor: ht.floor },
    });
  }
}
console.log(`[Exp3B-2] Validating ${cleanWinners.length} Clean-Meta champions on ${cleanTasks.length} EXACT unseen held-out battles...`);
const tC0 = performance.now();
const cleanRes = await pool.evalBatch(cleanTasks);
console.log(`[Exp3B-2] Done in ${r2((performance.now() - tC0) / 1000)}s`);

const cleanValidated = cleanWinners.map((cw, ci) => {
  const rows = cleanRes.filter((r) => r.meta.ci === ci);
  const save = buildSave(engine, { formation: cw.formation, treasures: cw.treasures, scrolls: cw.scrolls, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' });
  const fPow = engine.formationPower(save);
  const byBracket = {};
  for (const br of HELDOUT_BRACKETS) {
    const sub = rows.filter((r) => r.meta.bracket === br.name);
    byBracket[br.name] = {
      wr: r4(sub.reduce((s, r) => s + r.won, 0) / sub.length),
      avgRounds: r2(sub.reduce((s, r) => s + r.rounds, 0) / sub.length),
      timeoutRate: r4(sub.reduce((s, r) => s + r.timeout, 0) / sub.length),
    };
  }
  const fMap = new Map();
  for (const r of rows) {
    if (!fMap.has(r.meta.floor)) fMap.set(r.meta.floor, { n: 0, w: 0 });
    fMap.get(r.meta.floor).n++; fMap.get(r.meta.floor).w += r.won;
  }
  let max50 = 0, maxAny = 0;
  for (const [f, v] of fMap.entries()) {
    if (v.w / v.n >= 0.5 && f > max50) max50 = f;
    if (v.w >= 1 && f > maxAny) maxAny = f;
  }
  const wAll = rows.reduce((s, r) => s + r.won, 0);
  return {
    ...cw,
    formationNames: cw.formation.map((h) => engine.DEITIES[h].name),
    treasureNames: cw.treasures.map((t) => engine.TREASURES[t].name),
    scrollNames: cw.scrolls.map((s) => engine.SECRET_SCROLLS[s].name),
    formationPower: fPow.total,
    overallWr: r4(wAll / rows.length),
    wilson95: [wilsonCI(wAll, rows.length).lo, wilsonCI(wAll, rows.length).hi],
    overallAvgRounds: r2(rows.reduce((s, r) => s + r.rounds, 0) / rows.length),
    overallTimeoutRate: r4(rows.reduce((s, r) => s + r.timeout, 0) / rows.length),
    maxFloorGe50Wr: max50,
    maxFloorAnyWin: maxAny,
    byBracket,
  };
});

const totalExact = abRes.length + cleanRes.length;
const totalSec = (performance.now() - tStart) / 1000;

const outObj = {
  meta: {
    version: 'V6.0_baseline',
    experiment: 'exp3b_ablation_and_clean_meta',
    exactBattles: { ablation2x2x2: abRes.length, cleanMetaHeldOut: cleanRes.length, total: totalExact },
    fastBattles,
    runtimeSec: r2(totalSec),
    reproduceCmd: 'node scripts/v61_sim/exp3b_ablation_and_clean_meta.mjs',
  },
  ablation2x2x2: ablationSummary,
  cleanMetaChampions: cleanValidated,
};

// Also attach cleanMeta & ablation directly into lineups_v60.json so everything is cleanly accessible!
writeFileSync(resolve(OUT_DIR, 'ablation_clean_v60.json'), JSON.stringify(outObj, null, 2));
const lineupsPath = resolve(OUT_DIR, 'lineups_v60.json');
const lineups = JSON.parse(readFileSync(lineupsPath, 'utf8'));
lineups.ablation2x2x2 = ablationSummary;
lineups.nonHongHaierCleanMeta = cleanValidated;
lineups.meta.supplementExp3B = outObj.meta;
writeFileSync(lineupsPath, JSON.stringify(lineups, null, 2));

console.log(`[Exp3B] COMPLETE! ${totalExact} EXACT + ${fastBattles} FAST battles in ${r2(totalSec)}s`);
console.log('\n=== 2x2x2 ABLATION ON RANK #1 TEAM (400 UNSEEN HELD-OUT EXACT BATTLES EACH) ===');
for (const a of ablationSummary) {
  console.log(`${a.label.padEnd(22)} | Pow=${a.formationPower} | All400=${(a.overallWr*100).toFixed(1)}% | F60-75=${(a.byBracket.F60_75.wr*100).toFixed(1)}% | F80-95=${(a.byBracket.F80_95.wr*100).toFixed(1)}% | F96-120=${(a.byBracket.F96_120.wr*100).toFixed(1)}% | Max50=F${a.maxFloorGe50Wr} | AvgR=${a.overallAvgRounds} | TO=${(a.overallTimeoutRate*100).toFixed(1)}%`);
}
console.log('\n=== NON-HONG-HAIER CLEAN META CHAMPIONS (400 UNSEEN HELD-OUT EXACT BATTLES EACH) ===');
for (const c of cleanValidated) {
  console.log(`${c.id.padEnd(20)} | Pow=${c.formationPower} | All400=${(c.overallWr*100).toFixed(1)}% | F60-75=${(c.byBracket.F60_75.wr*100).toFixed(1)}% | F80-95=${(c.byBracket.F80_95.wr*100).toFixed(1)}% | F96-120=${(c.byBracket.F96_120.wr*100).toFixed(1)}% | Max50=F${c.maxFloorGe50Wr} | AvgR=${c.overallAvgRounds} | ${c.formationNames.join('/')}`);
}

await pool.close();
