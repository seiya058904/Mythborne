import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildEngineBundle } from './build_engine.mjs';
import { SimWorkerPool, MAX_WORKERS } from './pool.mjs';
import {
  REPO_ROOT,
  loadEndgameTemplate,
  buildSave,
  mulberry32,
  wilsonCI,
  r2,
  r4,
} from './helpers.mjs';

const IS_FINAL = process.env.V61_FINAL === '1';
const V60_LINEUPS_PATH = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v60_baseline', 'lineups_v60.json');
const OUT_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', IS_FINAL ? 'v61_final' : 'v61_tuned');
const FILE_SUFFIX = IS_FINAL ? 'v61_final' : 'v61';
mkdirSync(OUT_DIR, { recursive: true });

const v60Lineups = JSON.parse(readFileSync(V60_LINEUPS_PATH, 'utf8'));
const v60Rank1 = v60Lineups.top20Lineups[0];
const v60PresetsByName = Object.fromEntries(v60Lineups.presetBenchmarks.map((p) => [p.name, p]));

const tStart = performance.now();
const bundle = await buildEngineBundle();
const engine = await import(pathToFileURL(bundle.bundlePath).href);
const template = loadEndgameTemplate();
const pool = new SimWorkerPool(bundle.bundlePath, MAX_WORKERS);

const HERO_IDS = engine.PLAYABLE_DEITY_IDS;
const TREASURE_IDS = engine.ALL_TREASURE_IDS;
const SCROLL_IDS = engine.ALL_SCROLL_IDS;
const ART_IDS = engine.getScrollsByCategory('art').map((s) => s.id);
const ARRAY_IDS = engine.getScrollsByCategory('array').map((s) => s.id);
const GUARD_IDS = engine.getScrollsByCategory('guardian').map((s) => s.id);
const ORIGIN_IDS = new Set(HERO_IDS.filter((id) => engine.ASCENSIONS[id]?.rank === 'origin'));
const NON_ORIGIN_IDS = HERO_IDS.filter((id) => !ORIGIN_IDS.has(id));

// =============================================================================
// STRICT TRAIN vs DUAL UNSEEN HELD-OUT SEED SPLITS (ZERO LEAKAGE)
// =============================================================================
// Training fixtures tuned for V6.1 (smooth floor gradient F52..F104)
const FAST_TRAIN_PUSH = [
  { floor: 55, seed: 101 }, { floor: 60, seed: 211 }, { floor: 64, seed: 307 }, { floor: 68, seed: 401 },
  { floor: 72, seed: 503 }, { floor: 76, seed: 601 }, { floor: 80, seed: 701 }, { floor: 84, seed: 809 },
  { floor: 58, seed: 907 }, { floor: 66, seed: 1009 }, { floor: 74, seed: 1103 }, { floor: 82, seed: 1201 },
  { floor: 88, seed: 1301 }, { floor: 92, seed: 1409 }, { floor: 96, seed: 1511 }, { floor: 102, seed: 1601 },
];
const FAST_TRAIN_MIDHIGH = [
  { floor: 48, seed: 101 }, { floor: 53, seed: 211 }, { floor: 58, seed: 307 }, { floor: 62, seed: 401 },
  { floor: 66, seed: 503 }, { floor: 70, seed: 601 }, { floor: 74, seed: 701 }, { floor: 78, seed: 809 },
  { floor: 52, seed: 907 }, { floor: 60, seed: 1009 }, { floor: 68, seed: 1103 }, { floor: 76, seed: 1201 },
  { floor: 82, seed: 1301 }, { floor: 86, seed: 1409 }, { floor: 90, seed: 1511 }, { floor: 95, seed: 1601 },
];
const FAST_TRAIN_SPEED = [
  { floor: 30, seed: 101 }, { floor: 35, seed: 211 }, { floor: 40, seed: 307 }, { floor: 45, seed: 401 },
  { floor: 50, seed: 503 }, { floor: 55, seed: 601 }, { floor: 60, seed: 701 }, { floor: 65, seed: 809 },
  { floor: 33, seed: 907 }, { floor: 43, seed: 1009 }, { floor: 53, seed: 1103 }, { floor: 63, seed: 1201 },
  { floor: 48, seed: 1301 }, { floor: 58, seed: 1409 }, { floor: 68, seed: 1511 }, { floor: 72, seed: 1601 },
];

const EXACT_SEMI_TESTS = [
  { floor: 48, seed: 2111 }, { floor: 53, seed: 2221 }, { floor: 58, seed: 2333 }, { floor: 63, seed: 2441 },
  { floor: 68, seed: 2551 }, { floor: 73, seed: 2663 }, { floor: 78, seed: 2777 }, { floor: 83, seed: 2887 },
  { floor: 88, seed: 2999 }, { floor: 93, seed: 3109 }, { floor: 98, seed: 3221 }, { floor: 102, seed: 3331 },
  { floor: 51, seed: 3449 }, { floor: 61, seed: 3557 }, { floor: 71, seed: 3671 }, { floor: 81, seed: 3779 },
  { floor: 86, seed: 3889 }, { floor: 91, seed: 3989 }, { floor: 95, seed: 4099 }, { floor: 100, seed: 4211 },
];

// Held-Out Suite A: EXACT SAME 400 unseen (floor,seed) pairs as V6.0 (direct apples-to-apples!)
const V60_SEEDS_4 = [90011, 90247, 90499, 90749];
const V60_SEEDS_6 = [90011, 90127, 90247, 90373, 90499, 90617];
const V60_BRACKETS = [
  { name: 'F20_35', floors: Array.from({ length: 16 }, (_, i) => 20 + i), seeds: V60_SEEDS_4 },
  { name: 'F40_55', floors: Array.from({ length: 16 }, (_, i) => 40 + i), seeds: V60_SEEDS_6 },
  { name: 'F60_75', floors: Array.from({ length: 16 }, (_, i) => 60 + i), seeds: V60_SEEDS_6 },
  { name: 'F80_95', floors: Array.from({ length: 16 }, (_, i) => 80 + i), seeds: V60_SEEDS_6 },
  { name: 'F96_120', floors: [96, 98, 100, 102, 104, 106, 108, 110, 112, 115, 118, 120], seeds: V60_SEEDS_4 },
];

// Held-Out Suite B: BRAND-NEW V6.1 fresh unseen seed suite (200 battles/team across all 16 companies F40..F120!)
const V61_FRESH_SEEDS_3 = [91009, 91253, 91513];
const V61_FRESH_SEEDS_4 = [91009, 91129, 91253, 91381];
const V61_FRESH_BRACKETS = [
  { name: 'F20_35', floors: Array.from({ length: 16 }, (_, i) => 20 + i), seeds: [91009, 91513] }, // 32
  { name: 'F40_55', floors: Array.from({ length: 16 }, (_, i) => 40 + i), seeds: V61_FRESH_SEEDS_3 }, // 48
  { name: 'F60_75', floors: Array.from({ length: 16 }, (_, i) => 60 + i), seeds: V61_FRESH_SEEDS_3 }, // 48
  { name: 'F80_95', floors: Array.from({ length: 16 }, (_, i) => 80 + i), seeds: V61_FRESH_SEEDS_3 }, // 48
  { name: 'F96_120', floors: [96, 98, 100, 102, 104, 106, 108, 110, 112, 115, 118, 120], seeds: [91009, 91513] }, // 24
];

const HELDOUT_TESTS = [];
for (const br of V60_BRACKETS) {
  for (const floor of br.floors) for (const seed of br.seeds) HELDOUT_TESTS.push({ suite: 'v60_parity', bracket: br.name, floor, seed });
}
for (const br of V61_FRESH_BRACKETS) {
  for (const floor of br.floors) for (const seed of br.seeds) HELDOUT_TESTS.push({ suite: 'v61_fresh', bracket: br.name, floor, seed });
}
// Total = 400 + 200 = 600 completely unseen EXACT battles per team!

// =============================================================================
// 11 EVOLUTIONARY TRACKS (2 Unconstrained + 9 Archetype-Constrained)
// =============================================================================
const TRACKS = [
  {
    id: 'unconstrained_push', cnName: '无限制冲层极境 A', archetype: 'unconstrained', tests: FAST_TRAIN_PUSH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.4 + (r.wins / r.n) * 400 + (r.aliveSum / r.n) * 18 - (r.rounds / r.n) * 2.2 - (r.timeouts / r.n) * 60,
    validate: () => true, repair: (rng, form) => form,
    seedTeams: [
      ['pangu', 'sun_wukong', 'nezha', 'tongtian', 'nuwa', 'baize'],
      ['yuanshi', 'nezha', 'fuxi', 'tongtian', 'yunxiao', 'nuwa'],
      ['pangu', 'yang_jian', 'sun_wukong', 'hou_yi', 'baize', 'nuwa'],
    ],
  },
  {
    id: 'unconstrained_island2', cnName: '无限制冲层极境 B', archetype: 'unconstrained', tests: FAST_TRAIN_PUSH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.3 + (r.wins / r.n) * 500 + (r.hpSum / r.n) * 1.2 - (r.rounds / r.n) * 3.0,
    validate: () => true, repair: (rng, form) => form,
    seedTeams: [
      ['pangu', 'xingtian', 'yang_jian', 'hou_yi', 'fuxi', 'yuanshi'],
      ['ao_bing', 'zhu_bajie', 'sun_wukong', 'wen_zhong', 'laojun', 'tang_sanzang'],
    ],
  },
  {
    id: 'burst_execute', cnName: '爆发收割', archetype: 'burst_execute', tests: FAST_TRAIN_PUSH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.2 + (r.wins / r.n) * 450 - (r.rounds / r.n) * 6.5,
    validate: (form) => {
      const burst = new Set(['sun_wukong', 'yang_jian', 'hou_yi', 'nezha', 'tongtian', 'niu_mowang', 'xingtian']);
      return form.filter((h) => burst.has(h)).length >= 3 && form.filter((h) => engine.DEITIES[h].role === 'support').length <= 1;
    },
    repair: (rng, form) => {
      const burst = ['sun_wukong', 'yang_jian', 'hou_yi', 'nezha', 'tongtian', 'niu_mowang', 'xingtian'];
      const f = form.slice();
      let supIdx = f.map((h, i) => (engine.DEITIES[h].role === 'support' ? i : -1)).filter((i) => i >= 0);
      while (supIdx.length > 1) { const idx = supIdx.pop(); const av = burst.filter((h) => !f.includes(h)); f[idx] = av[Math.floor(rng() * av.length)]; }
      while (f.filter((h) => burst.includes(h)).length < 3) { const nb = f.map((h, i) => (!burst.includes(h) ? i : -1)).filter((i) => i >= 0); const av = burst.filter((h) => !f.includes(h)); f[nb[Math.floor(rng() * nb.length)]] = av[Math.floor(rng() * av.length)]; }
      return f;
    },
    seedTeams: [['pangu', 'sun_wukong', 'nezha', 'yang_jian', 'hou_yi', 'baize'], ['xingtian', 'sun_wukong', 'niu_mowang', 'hou_yi', 'tongtian', 'jiang_ziya']],
  },
  {
    id: 'sustain_protect', cnName: '护阵续航·女娲灵契', archetype: 'sustain_protect', tests: FAST_TRAIN_PUSH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.45 + (r.wins / r.n) * 420 + (r.aliveSum / r.n) * 28 - (r.timeouts / r.n) * 80,
    validate: (form) => form.includes('nuwa') && form.filter((h) => ['pangu', 'guanyin', 'tang_sanzang', 'sha_wujing', 'ao_bing', 'fuxi', 'laojun'].includes(h)).length >= 2,
    repair: (rng, form) => {
      const prot = ['pangu', 'guanyin', 'tang_sanzang', 'sha_wujing', 'ao_bing', 'fuxi', 'laojun'];
      const f = form.slice();
      if (!f.includes('nuwa')) f[4] = 'nuwa';
      while (f.filter((h) => prot.includes(h)).length < 2) { const ci = f.map((h, i) => (h !== 'nuwa' && !prot.includes(h) ? i : -1)).filter((i) => i >= 0); const av = prot.filter((h) => !f.includes(h)); f[ci[Math.floor(rng() * ci.length)]] = av[Math.floor(rng() * av.length)]; }
      return f;
    },
    seedTeams: [['pangu', 'sun_wukong', 'ao_bing', 'tongtian', 'nuwa', 'tang_sanzang'], ['pangu', 'sha_wujing', 'sun_wukong', 'hou_yi', 'nuwa', 'guanyin']],
  },
  {
    id: 'control_drain', cnName: '控场断怒', archetype: 'control_drain', tests: FAST_TRAIN_MIDHIGH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 450 + (r.aliveSum / r.n) * 15 - (r.rounds / r.n) * 2.5,
    validate: (form) => form.filter((h) => ['yunxiao', 'shen_gongbao', 'zhao_gongming', 'wen_zhong', 'yuanshi', 'tieshan', 'fuxi', 'tang_sanzang', 'yang_jian'].includes(h)).length >= 3,
    repair: (rng, form) => {
      const ctrl = ['yunxiao', 'shen_gongbao', 'zhao_gongming', 'wen_zhong', 'yuanshi', 'tieshan', 'fuxi', 'tang_sanzang', 'yang_jian'];
      const f = form.slice();
      while (f.filter((h) => ctrl.includes(h)).length < 3) { const non = f.map((h, i) => (!ctrl.includes(h) ? i : -1)).filter((i) => i >= 0); const av = ctrl.filter((h) => !f.includes(h)); f[non[Math.floor(rng() * non.length)]] = av[Math.floor(rng() * av.length)]; }
      return f;
    },
    seedTeams: [['pangu', 'zhao_gongming', 'yang_jian', 'yunxiao', 'wen_zhong', 'yuanshi'], ['ao_bing', 'pangu', 'shen_gongbao', 'yunxiao', 'fuxi', 'tang_sanzang']],
  },
  {
    id: 'burn_melt', cnName: '三昧焚金', archetype: 'burn_melt', tests: FAST_TRAIN_PUSH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 440 - (r.rounds / r.n) * 3.0,
    validate: (form) => form.includes('hong_haier') && form.filter((h) => ['hong_haier', 'nezha', 'sun_wukong'].includes(h)).length >= 2 && form.filter((h) => ['tongtian', 'hou_yi', 'laojun', 'jiang_ziya', 'pangu', 'niu_mowang', 'xingtian'].includes(h)).length >= 2,
    repair: (rng, form) => {
      const fire = ['hong_haier', 'nezha', 'sun_wukong'];
      const melt = ['tongtian', 'hou_yi', 'laojun', 'jiang_ziya', 'pangu', 'niu_mowang', 'xingtian'];
      const f = form.slice();
      if (!f.includes('hong_haier')) f[3] = 'hong_haier';
      while (f.filter((h) => fire.includes(h)).length < 2) { const non = f.map((h, i) => (!fire.includes(h) ? i : -1)).filter((i) => i >= 0); const av = fire.filter((h) => !f.includes(h)); f[non[Math.floor(rng() * non.length)]] = av[Math.floor(rng() * av.length)]; }
      while (f.filter((h) => melt.includes(h)).length < 2) { const non = f.map((h, i) => (!fire.includes(h) && !melt.includes(h) ? i : -1)).filter((i) => i >= 0); const av = melt.filter((h) => !f.includes(h)); f[non.length ? non[Math.floor(rng() * non.length)] : 0] = av[Math.floor(rng() * av.length)]; }
      return f;
    },
    seedTeams: [['pangu', 'nezha', 'sun_wukong', 'hong_haier', 'tongtian', 'nuwa'], ['pangu', 'nezha', 'niu_mowang', 'hong_haier', 'hou_yi', 'baize']],
  },
  {
    id: 'water_thunder', cnName: '水雷感电', archetype: 'water_thunder', tests: FAST_TRAIN_MIDHIGH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 440 - (r.rounds / r.n) * 3.0,
    validate: (form) => form.filter((h) => ['ao_bing', 'yunxiao', 'sha_wujing', 'zhao_gongming', 'guanyin', 'shen_gongbao'].includes(h)).length >= 2 && form.filter((h) => ['wen_zhong', 'leizhenzi', 'yuanshi', 'yang_jian', 'fuxi'].includes(h)).length >= 2,
    repair: (rng, form) => {
      const water = ['ao_bing', 'yunxiao', 'sha_wujing', 'zhao_gongming', 'guanyin', 'shen_gongbao'];
      const thunder = ['wen_zhong', 'leizhenzi', 'yuanshi', 'yang_jian', 'fuxi'];
      const f = form.slice();
      while (f.filter((h) => water.includes(h)).length < 2) { const non = f.map((h, i) => (!water.includes(h) && !thunder.includes(h) ? i : -1)).filter((i) => i >= 0); const av = water.filter((h) => !f.includes(h)); f[non.length ? non[Math.floor(rng() * non.length)] : 0] = av[Math.floor(rng() * av.length)]; }
      while (f.filter((h) => thunder.includes(h)).length < 2) { const non = f.map((h, i) => (!water.includes(h) && !thunder.includes(h) ? i : -1)).filter((i) => i >= 0); const av = thunder.filter((h) => !f.includes(h)); f[non.length ? non[Math.floor(rng() * non.length)] : 3] = av[Math.floor(rng() * av.length)]; }
      return f;
    },
    seedTeams: [['ao_bing', 'pangu', 'zhao_gongming', 'wen_zhong', 'yuanshi', 'nuwa'], ['ao_bing', 'sha_wujing', 'yang_jian', 'wen_zhong', 'leizhenzi', 'fuxi']],
  },
  {
    id: 'sword_metal', cnName: '诛仙剑阵', archetype: 'sword_metal', tests: FAST_TRAIN_PUSH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 440 - (r.rounds / r.n) * 3.0,
    validate: (form) => form.includes('tongtian') && form.filter((h) => ['hou_yi', 'laojun', 'jiang_ziya', 'baize', 'fuxi', 'shen_gongbao', 'yuanshi'].includes(h)).length >= 2,
    repair: (rng, form) => {
      const ms = ['hou_yi', 'laojun', 'jiang_ziya', 'baize', 'fuxi', 'shen_gongbao', 'yuanshi'];
      const f = form.slice();
      if (!f.includes('tongtian')) f[4] = 'tongtian';
      while (f.filter((h) => ms.includes(h)).length < 2) { const non = f.map((h, i) => (h !== 'tongtian' && !ms.includes(h) ? i : -1)).filter((i) => i >= 0); const av = ms.filter((h) => !f.includes(h)); f[non[Math.floor(rng() * non.length)]] = av[Math.floor(rng() * av.length)]; }
      return f;
    },
    seedTeams: [['pangu', 'niu_mowang', 'yang_jian', 'hou_yi', 'tongtian', 'fuxi'], ['pangu', 'sun_wukong', 'nezha', 'tongtian', 'baize', 'jiang_ziya']],
  },
  {
    id: 'counter_thorns', cnName: '反击反震', archetype: 'counter_thorns', tests: FAST_TRAIN_MIDHIGH, allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 440 + (r.aliveSum / r.n) * 16 - (r.timeouts / r.n) * 60,
    validate: (form) => form.filter((h) => ['xingtian', 'zhu_bajie', 'ao_bing', 'pangu'].includes(h)).length >= 2 && form.filter((h) => ['xingtian', 'zhu_bajie', 'ao_bing', 'pangu', 'sha_wujing', 'niu_mowang', 'zhao_gongming'].includes(h)).length >= 3,
    repair: (rng, form) => {
      const core = ['xingtian', 'zhu_bajie', 'ao_bing', 'pangu'];
      const ext = ['xingtian', 'zhu_bajie', 'ao_bing', 'pangu', 'sha_wujing', 'niu_mowang', 'zhao_gongming'];
      const f = form.slice();
      while (f.filter((h) => core.includes(h)).length < 2) { const non = f.map((h, i) => (!core.includes(h) ? i : -1)).filter((i) => i >= 0); const av = core.filter((h) => !f.includes(h)); f[non[Math.floor(rng() * non.length)]] = av[Math.floor(rng() * av.length)]; }
      while (f.filter((h) => ext.includes(h)).length < 3) { const non = f.map((h, i) => (!ext.includes(h) ? i : -1)).filter((i) => i >= 0); const av = ext.filter((h) => !f.includes(h)); f[non[Math.floor(rng() * non.length)]] = av[Math.floor(rng() * av.length)]; }
      return f;
    },
    seedTeams: [['pangu', 'xingtian', 'zhu_bajie', 'ao_bing', 'nuwa', 'baize'], ['pangu', 'zhu_bajie', 'xingtian', 'sha_wujing', 'tang_sanzang', 'hou_yi']],
  },
  {
    id: 'budget_non_origin', cnName: '无太初平民·天曜神品队', archetype: 'budget_non_origin', tests: FAST_TRAIN_MIDHIGH, allowedHeroes: NON_ORIGIN_IDS,
    fitness: (r) => r.floorScore * 1.4 + (r.wins / r.n) * 450 + (r.aliveSum / r.n) * 18 - (r.rounds / r.n) * 2.5,
    validate: (form) => form.every((h) => !ORIGIN_IDS.has(h)),
    repair: (rng, form) => {
      const f = form.slice();
      for (let i = 0; i < 6; i++) if (ORIGIN_IDS.has(f[i])) { const av = NON_ORIGIN_IDS.filter((h) => !f.includes(h)); f[i] = av[Math.floor(rng() * av.length)]; }
      return f;
    },
    seedTeams: [['zhu_bajie', 'sun_wukong', 'niu_mowang', 'hong_haier', 'baize', 'tang_sanzang'], ['ao_bing', 'nezha', 'sun_wukong', 'yang_jian', 'hou_yi', 'guanyin']],
  },
  {
    id: 'speed_clear', cnName: '极速推图', archetype: 'speed_clear', tests: FAST_TRAIN_SPEED, allowedHeroes: HERO_IDS,
    fitness: (r) => (r.wins / r.n) * 1000 - (r.rounds / r.n) * 38 + (r.hpSum / r.n) * 0.5,
    validate: () => true, repair: (rng, form) => form,
    seedTeams: [['pangu', 'sun_wukong', 'nezha', 'tongtian', 'hong_haier', 'baize'], ['sun_wukong', 'nezha', 'yang_jian', 'hou_yi', 'tongtian', 'yuanshi']],
  },
];

function pickDistinct(rng, arr, k) {
  const c = arr.slice(), out = [];
  for (let i = 0; i < k && c.length; i++) { const idx = Math.floor(rng() * c.length); out.push(c[idx]); c[idx] = c[c.length - 1]; c.pop(); }
  return out;
}
function dedupeRepair(rng, form, allowed, track) {
  const seen = new Set(), f = form.slice(0, 6);
  for (let i = 0; i < 6; i++) {
    if (!f[i] || seen.has(f[i]) || !allowed.includes(f[i])) {
      const av = allowed.filter((h) => !seen.has(h) && !f.includes(h));
      f[i] = av[Math.floor(rng() * av.length)];
    }
    seen.add(f[i]);
  }
  return track.repair(rng, f);
}
function randomGenome(rng, track) {
  const raw = pickDistinct(rng, track.allowedHeroes, 6);
  const front = raw.filter((h) => ['tank', 'warrior'].includes(engine.DEITIES[h].role));
  const back = raw.filter((h) => !['tank', 'warrior'].includes(engine.DEITIES[h].role));
  return {
    formation: track.repair(rng, [...front, ...back].slice(0, 6)),
    treasures: pickDistinct(rng, TREASURE_IDS, 4),
    scrolls: rng() < 0.8 ? [...pickDistinct(rng, ART_IDS, 2), ...pickDistinct(rng, ARRAY_IDS, 1), ...pickDistinct(rng, GUARD_IDS, 1)] : pickDistinct(rng, SCROLL_IDS, 4),
  };
}
function mutateGenome(rng, g, track) {
  const form = g.formation.slice(), treasures = g.treasures.slice(), scrolls = g.scrolls.slice();
  const roll = rng();
  if (roll < 0.36) { const idx = Math.floor(rng() * 6); const av = track.allowedHeroes.filter((h) => !form.includes(h)); if (av.length) form[idx] = av[Math.floor(rng() * av.length)]; }
  else if (roll < 0.54) { const i = Math.floor(rng() * 6); let j = Math.floor(rng() * 5); if (j >= i) j++; [form[i], form[j]] = [form[j], form[i]]; }
  else if (roll < 0.78) { const idx = Math.floor(rng() * 4); const av = TREASURE_IDS.filter((t) => !treasures.includes(t)); treasures[idx] = av[Math.floor(rng() * av.length)]; }
  else { const idx = Math.floor(rng() * 4); const av = SCROLL_IDS.filter((s) => !scrolls.includes(s)); scrolls[idx] = av[Math.floor(rng() * av.length)]; }
  if (rng() < 0.25) { const idx = Math.floor(rng() * 4); const av = TREASURE_IDS.filter((t) => !treasures.includes(t)); treasures[idx] = av[Math.floor(rng() * av.length)]; }
  return { formation: dedupeRepair(rng, form, track.allowedHeroes, track), treasures, scrolls };
}
function crossoverGenome(rng, a, b, track) {
  const form = Array.from({ length: 6 }, (_, i) => (rng() < 0.5 ? a.formation[i] : b.formation[i]));
  const fill4 = (arrA, arrB, universe) => {
    const s = new Set(), out = [];
    for (let i = 0; i < 4; i++) { const p = rng() < 0.5 ? arrA[i] : arrB[i]; if (!s.has(p)) { s.add(p); out.push(p); } }
    while (out.length < 4) { const av = universe.filter((x) => !s.has(x)); const p = av[Math.floor(rng() * av.length)]; s.add(p); out.push(p); }
    return out;
  };
  return { formation: dedupeRepair(rng, form, track.allowedHeroes, track), treasures: fill4(a.treasures, b.treasures, TREASURE_IDS), scrolls: fill4(a.scrolls, b.scrolls, SCROLL_IDS) };
}
const genomeKey = (g) => `${g.formation.join(',')}|${g.treasures.slice().sort().join(',')}|${g.scrolls.slice().sort().join(',')}`;
const heroSetKey = (f) => f.slice().sort().join(',');
const heroOverlap = (f1, f2) => { const s = new Set(f1); return f2.filter((h) => s.has(h)).length; };

// =============================================================================
// STAGE 3A: 11-Track Evolutionary + Hill-Climb Discovery on V6.1 Engine (FAST)
// =============================================================================
console.log(`[V6.1 Exp3-3A] Running 11-track Evolutionary Discovery + Hill-Climb on V6.1 (${MAX_WORKERS} workers)...`);
const t3a0 = performance.now();
let fastBattleCount = 0;
const POP_SIZE = 56, GENERATIONS = 22, ELITE_KEEP = 10;
const trackWinners = [];

for (let ti = 0; ti < TRACKS.length; ti++) {
  const track = TRACKS[ti];
  const rng = mulberry32(61300001 + ti * 99991);
  const evalCache = new Map();
  const defaultRelics = [
    ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'],
    ['kaiti_axe', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler'],
    ['chaos_bell', 'kaiti_axe', 'shi_shen_spear', 'qian_kun_ding'],
  ];
  const defaultScrolls = [
    ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_dinghai'],
    ['art_spirit_breath', 'art_divine_focus', 'array_zhuxian', 'guard_tishen'],
    ['art_spirit_breath', 'art_weak_curse', 'array_bagua', 'guard_jinguang'],
  ];

  let pop = track.seedTeams.map((f, s) => ({ formation: f.slice(), treasures: defaultRelics[s % 3].slice(), scrolls: defaultScrolls[s % 3].slice() }));
  while (pop.length < POP_SIZE) pop.push(randomGenome(rng, track));
  const hallOfFame = new Map();

  for (let gen = 0; gen < GENERATIONS; gen++) {
    const uniq = [], seen = new Set();
    for (const g of pop) {
      const k = genomeKey(g);
      if (!evalCache.has(k) && !seen.has(k)) { seen.add(k); uniq.push({ id: k, ...g }); }
    }
    if (uniq.length) {
      const res = await pool.evoEvalBatch(uniq, track.tests, { policy: 'fast' });
      fastBattleCount += uniq.length * track.tests.length;
      for (const r of res) evalCache.set(r.id, { raw: r, fit: track.fitness(r) });
    }
    const scored = pop.map((g) => ({ genome: g, ...evalCache.get(genomeKey(g)) })).sort((a, b) => b.fit - a.fit);
    for (const s of scored.slice(0, 18)) {
      const hk = heroSetKey(s.genome.formation);
      const prev = hallOfFame.get(hk);
      if (!prev || s.fit > prev.fit) hallOfFame.set(hk, s);
    }
    if (gen === GENERATIONS - 1) break;
    const nextPop = scored.slice(0, ELITE_KEEP).map((s) => s.genome);
    while (nextPop.length < POP_SIZE - 4) {
      const p1 = scored[Math.floor(rng() * Math.min(20, scored.length))].genome;
      if (rng() < 0.45) {
        const p2 = scored[Math.floor(rng() * Math.min(24, scored.length))].genome;
        const child = crossoverGenome(rng, p1, p2, track);
        nextPop.push(rng() < 0.6 ? mutateGenome(rng, child, track) : child);
      } else nextPop.push(mutateGenome(rng, p1, track));
    }
    while (nextPop.length < POP_SIZE) nextPop.push(randomGenome(rng, track));
    pop = nextPop;
  }

  const hofSorted = [...hallOfFame.values()].sort((a, b) => b.fit - a.fit);
  const seedsForHill = [];
  for (const cand of hofSorted) {
    if (seedsForHill.length === 0 || seedsForHill.every((s) => heroOverlap(s.genome.formation, cand.genome.formation) <= 4)) seedsForHill.push(cand);
    if (seedsForHill.length >= 4) break;
  }
  while (seedsForHill.length < Math.min(4, hofSorted.length)) {
    const next = hofSorted.find((c) => !seedsForHill.includes(c));
    if (!next) break;
    seedsForHill.push(next);
  }

  const polished = [];
  for (const seedObj of seedsForHill) {
    let cur = seedObj;
    for (let round = 0; round < 2; round++) {
      const neighbors = [], seenN = new Set([genomeKey(cur.genome)]);
      const pushN = (g) => { if (!track.validate(g.formation)) return; const k = genomeKey(g); if (seenN.has(k) || evalCache.has(k)) return; seenN.add(k); neighbors.push({ id: k, ...g }); };
      for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const f = cur.genome.formation.slice(); [f[a], f[b]] = [f[b], f[a]]; pushN({ formation: f, treasures: cur.genome.treasures, scrolls: cur.genome.scrolls }); }
      for (let i = 0; i < 4; i++) for (const t of TREASURE_IDS) { if (cur.genome.treasures.includes(t)) continue; const tr = cur.genome.treasures.slice(); tr[i] = t; pushN({ formation: cur.genome.formation, treasures: tr, scrolls: cur.genome.scrolls }); }
      for (let i = 0; i < 4; i++) for (const s of SCROLL_IDS) { if (cur.genome.scrolls.includes(s)) continue; const sc = cur.genome.scrolls.slice(); sc[i] = s; pushN({ formation: cur.genome.formation, treasures: cur.genome.treasures, scrolls: sc }); }
      for (let i = 0; i < 6; i++) for (const h of track.allowedHeroes) { if (cur.genome.formation.includes(h)) continue; const f = cur.genome.formation.slice(); f[i] = h; pushN({ formation: f, treasures: cur.genome.treasures, scrolls: cur.genome.scrolls }); }
      if (!neighbors.length) break;
      const res = await pool.evoEvalBatch(neighbors, track.tests, { policy: 'fast' });
      fastBattleCount += neighbors.length * track.tests.length;
      let improved = false;
      for (let ni = 0; ni < res.length; ni++) {
        const fit = track.fitness(res[ni]);
        evalCache.set(res[ni].id, { raw: res[ni], fit });
        if (fit > cur.fit + 1e-6) {
          cur = { genome: { formation: neighbors[ni].formation, treasures: neighbors[ni].treasures, scrolls: neighbors[ni].scrolls }, fit, raw: res[ni] };
          improved = true;
        }
      }
      if (!improved) break;
    }
    polished.push({ trackId: track.id, archetype: track.archetype, cnName: track.cnName, ...cur });
  }
  for (const extra of hofSorted) {
    if (polished.length >= 7) break;
    if (polished.every((p) => heroOverlap(p.genome.formation, extra.genome.formation) <= 4)) polished.push({ trackId: track.id, archetype: track.archetype, cnName: track.cnName, ...extra });
  }
  trackWinners.push(...polished);
  const top = polished[0];
  console.log(`  [V6.1 Track ${ti + 1}/${TRACKS.length} ${track.id.padEnd(22)}] fastWR=${r4(top.raw.wins / top.raw.n)}, avgR=${r2(top.raw.rounds / top.raw.n)}, form=[${top.genome.formation.join(',')}], rel=[${top.genome.treasures.join(',')}]`);
}
console.log(`[V6.1 Exp3-3A] COMPLETE: ${fastBattleCount} FAST battles in ${r2((performance.now() - t3a0) / 1000)}s`);

// =============================================================================
// STAGE 3B: Exact simulateFullBattle Semi-Finals + Local Polish
// =============================================================================
let exactBattleCount = 0;
const t3b0 = performance.now();

const semiMap = new Map();
for (const tw of trackWinners) {
  const k = genomeKey(tw.genome);
  if (!semiMap.has(k)) semiMap.set(k, { id: k, trackId: tw.trackId, archetype: tw.archetype, cnName: tw.cnName, kind: 'discovered', ...tw.genome });
}
const semiDiscovered = [...semiMap.values()];
console.log(`[V6.1 Exp3-3B] Semi-finals: ${semiDiscovered.length} candidates x ${EXACT_SEMI_TESTS.length} EXACT train battles...`);
const semiRes = await pool.evoEvalBatch(semiDiscovered, EXACT_SEMI_TESTS, { policy: 'exact' });
exactBattleCount += semiDiscovered.length * EXACT_SEMI_TESTS.length;

const semiScored = semiDiscovered.map((c, idx) => {
  const r = semiRes[idx];
  return {
    ...c, semiRaw: r,
    semiScore: r.floorScore * 1.3 + (r.wins / r.n) * 450 - (r.rounds / r.n) * 2.5 - (r.timeouts / r.n) * 50,
    speedScore: (r.wins / r.n) * 1000 - (r.rounds / r.n) * 35,
  };
});

const ARCHETYPES = ['burst_execute', 'sustain_protect', 'control_drain', 'burn_melt', 'water_thunder', 'sword_metal', 'counter_thorns', 'budget_non_origin', 'speed_clear'];
const selected = [], selectedKeys = new Set();
for (const arch of ARCHETYPES) {
  const list = semiScored.filter((c) => c.archetype === arch).sort((a, b) => (arch === 'speed_clear' ? b.speedScore - a.speedScore : b.semiScore - a.semiScore));
  if (list.length && !selectedKeys.has(list[0].id)) { selected.push(list[0]); selectedKeys.add(list[0].id); }
}
const overallSorted = semiScored.slice().sort((a, b) => b.semiScore - a.semiScore);
for (const cand of overallSorted) {
  if (selected.length >= 25) break;
  if (selectedKeys.has(cand.id)) continue;
  if (selected.every((s) => heroOverlap(s.formation, cand.formation) <= 4)) { selected.push(cand); selectedKeys.add(cand.id); }
}
for (const cand of overallSorted) {
  if (selected.length >= 25) break;
  if (selectedKeys.has(cand.id)) continue;
  if (selected.every((s) => heroSetKey(s.formation) !== heroSetKey(cand.formation))) { selected.push(cand); selectedKeys.add(cand.id); }
}

// Exact polish on top 15 discovered teams
const POLISH_TESTS = EXACT_SEMI_TESTS.slice(0, 12);
const TOP_RELIC_SWAPS = ['kaiti_axe', 'chaos_bell', 'chaos_green_lotus', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler', 'taiji_scroll', 'merit_golden_lotus', 'zhuxian_sword_map', 'pangu_banner', 'qian_kun_ding', 'shi_shen_spear'];
const TOP_SCROLL_SWAPS = ['art_spirit_breath', 'art_battle_drum', 'art_weak_curse', 'art_divine_focus', 'art_break_array', 'array_wuxing', 'array_bagua', 'array_zhuxian', 'array_liangyi', 'array_jiuqu', 'guard_tishen', 'guard_jinguang', 'guard_dinghai', 'guard_qingxin'];

console.log(`[V6.1 Exp3-3B] Running EXACT local polish on Top 15 V6.1 candidates...`);
let polishAccepted = 0;
for (let si = 0; si < Math.min(15, selected.length); si++) {
  const cur = selected[si];
  const baseEv = (await pool.evoEvalBatch([{ id: 'base', ...cur }], POLISH_TESTS, { policy: 'exact' }))[0];
  exactBattleCount += POLISH_TESTS.length;
  const scoreFn = cur.archetype === 'speed_clear'
    ? (r) => (r.wins / r.n) * 1000 - (r.rounds / r.n) * 35
    : (r) => r.floorScore * 1.3 + (r.wins / r.n) * 450 - (r.rounds / r.n) * 2.5 - (r.timeouts / r.n) * 50;
  let bestScore = scoreFn(baseEv);
  const cands = [];
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) { const f = cur.formation.slice(); [f[a], f[b]] = [f[b], f[a]]; cands.push({ id: `s_${a}_${b}`, formation: f, treasures: cur.treasures, scrolls: cur.scrolls }); }
  for (let i = 0; i < 4; i++) for (const tr of TOP_RELIC_SWAPS) { if (cur.treasures.includes(tr)) continue; const nt = cur.treasures.slice(); nt[i] = tr; cands.push({ id: `r_${i}_${tr}`, formation: cur.formation, treasures: nt, scrolls: cur.scrolls }); }
  for (let i = 0; i < 4; i++) for (const sc of TOP_SCROLL_SWAPS) { if (cur.scrolls.includes(sc)) continue; const ns = cur.scrolls.slice(); ns[i] = sc; cands.push({ id: `c_${i}_${sc}`, formation: cur.formation, treasures: cur.treasures, scrolls: ns }); }
  const pRes = await pool.evoEvalBatch(cands, POLISH_TESTS, { policy: 'exact' });
  exactBattleCount += cands.length * POLISH_TESTS.length;
  for (let ci = 0; ci < pRes.length; ci++) {
    const sc = scoreFn(pRes[ci]);
    if (sc > bestScore + 1e-6) { bestScore = sc; cur.formation = cands[ci].formation; cur.treasures = cands[ci].treasures; cur.scrolls = cands[ci].scrolls; polishAccepted++; }
  }
}
console.log(`[V6.1 Exp3-3B] COMPLETE: ${exactBattleCount} EXACT semi+polish battles in ${r2((performance.now() - t3b0) / 1000)}s (accepted ${polishAccepted})`);

// =============================================================================
// STAGE 3C: DUAL INDEPENDENT HELD-OUT VALIDATION (29 teams x 600 unseen EXACT battles = 17,400!)
// =============================================================================
const benchmarks = [
  ...template.presets.map((p) => ({
    id: `preset_${p.id}`, trackId: p.id, archetype: 'preset', cnName: p.name, kind: 'preset',
    formation: p.formation, treasures: p.treasures, scrolls: p.deckScrolls,
  })),
  {
    id: 'v60_rank1_broken', trackId: 'v60_rank1', archetype: 'v60_broken_ref', cnName: 'V6.0第1名(红孩儿+风火旗+玉碟)', kind: 'v60_broken_ref',
    formation: v60Rank1.formation, treasures: v60Rank1.treasures, scrolls: v60Rank1.scrolls,
  },
];
const final29 = [...selected, ...benchmarks];

const BOSS_NAMES = { boss_aobing: '敖丙', boss_niumowang: '牛魔王', boss_lijing: '李靖', boss_wenzhong: '闻仲', boss_luohou: '罗睺' };
const floorInfo = {};
for (const ht of HELDOUT_TESTS) {
  if (!floorInfo[ht.floor]) {
    const st = engine.buildEndlessStage(ht.floor);
    floorInfo[ht.floor] = { boss: st.enemies.find((e) => e.isBoss)?.deityId ?? 'boss_luohou', company: st.tacticalTip.split(' · ')[0] };
  }
}

const hoTasks = [];
let htid = 0;
for (let ti = 0; ti < final29.length; ti++) {
  const tm = final29[ti];
  for (const ht of HELDOUT_TESTS) {
    hoTasks.push({
      id: htid++,
      stageSpec: ht.floor,
      saveSpec: { formation: tm.formation, treasures: tm.treasures, scrolls: tm.scrolls, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' },
      seed: ht.seed, policy: 'exact',
      meta: { ti, suite: ht.suite, bracket: ht.bracket, floor: ht.floor, boss: floorInfo[ht.floor].boss, company: floorInfo[ht.floor].company },
    });
  }
}

console.log(`[V6.1 Exp3-3C] Running DUAL INDEPENDENT HELD-OUT VALIDATION: ${final29.length} teams x ${HELDOUT_TESTS.length} unseen battles = ${hoTasks.length} EXACT battles...`);
const t3c0 = performance.now();
const hoRes = await pool.evalBatch(hoTasks);
exactBattleCount += hoRes.length;
console.log(`[V6.1 Exp3-3C] COMPLETE: ${hoRes.length} EXACT held-out battles in ${r2((performance.now() - t3c0) / 1000)}s`);

function summarizeRows(rows) {
  const bracketNames = ['F20_35', 'F40_55', 'F60_75', 'F80_95', 'F96_120'];
  const byBracket = {};
  for (const bn of bracketNames) {
    const sub = rows.filter((r) => r.meta.bracket === bn);
    const w = sub.reduce((s, r) => s + r.won, 0);
    const ci = wilsonCI(w, sub.length);
    byBracket[bn] = {
      n: sub.length, wins: w, wr: ci.p, wilson95: [ci.lo, ci.hi],
      avgRounds: r2(sub.reduce((s, r) => s + r.rounds, 0) / sub.length),
      avgAlive: r2(sub.reduce((s, r) => s + r.aliveCount, 0) / sub.length),
      timeoutRate: r4(sub.reduce((s, r) => s + r.timeout, 0) / sub.length),
    };
  }
  const fMap = new Map();
  for (const r of rows) {
    if (!fMap.has(r.meta.floor)) fMap.set(r.meta.floor, { n: 0, w: 0 });
    fMap.get(r.meta.floor).n++; fMap.get(r.meta.floor).w += r.won;
  }
  let maxFloorGe50Wr = 0, maxFloorAnyWin = 0, weightedFloorScore = 0;
  for (const [f, v] of fMap.entries()) {
    const fwr = v.w / v.n;
    if (fwr >= 0.5 && f > maxFloorGe50Wr) maxFloorGe50Wr = f;
    if (v.w >= 1 && f > maxFloorAnyWin) maxFloorAnyWin = f;
    weightedFloorScore += f * fwr;
  }
  const wAll = rows.reduce((s, r) => s + r.won, 0);
  const ciAll = wilsonCI(wAll, rows.length);
  const f40to95 = rows.filter((r) => r.meta.floor >= 40 && r.meta.floor <= 95);
  const w40to95 = f40to95.reduce((s, r) => s + r.won, 0);
  const ci40 = wilsonCI(w40to95, f40to95.length);
  return {
    totalBattles: rows.length, overallWr: ciAll.p, overallWilson95: [ciAll.lo, ciAll.hi],
    f40to95Wr: ci40.p, f40to95Wilson95: [ci40.lo, ci40.hi],
    overallAvgRounds: r2(rows.reduce((s, r) => s + r.rounds, 0) / rows.length),
    overallSurvivalRate: r4(rows.reduce((s, r) => s + r.aliveCount / 6, 0) / rows.length),
    overallTimeoutRate: r4(rows.reduce((s, r) => s + r.timeout, 0) / rows.length),
    maxFloorGe50Wr, maxFloorAnyWin, weightedFloorScore: r2(weightedFloorScore), byBracket,
  };
}

const validatedTeams = final29.map((tm, ti) => {
  const allRows = hoRes.filter((r) => r.meta.ti === ti);
  const parityRows = allRows.filter((r) => r.meta.suite === 'v60_parity');
  const freshRows = allRows.filter((r) => r.meta.suite === 'v61_fresh');

  const save = buildSave(engine, { formation: tm.formation, treasures: tm.treasures, scrolls: tm.scrolls, heroLevel: 50, treasureLevel: 20, awakenedMode: 'all' });
  const fPow = engine.formationPower(save);
  const resInfo = engine.computeResonance(tm.treasures);
  const syns = engine.computeSynergies(tm.formation).filter((s) => s.tier > 0);

  const combined = summarizeRows(allRows);
  const v60Parity = summarizeRows(parityRows);
  const v61Fresh = summarizeRows(freshRows);

  // Per-boss & per-company on F60-95 across all 600 unseen battles
  const highRows = allRows.filter((r) => r.meta.floor >= 60 && r.meta.floor <= 95);
  const bossStats = {}, compStats = {};
  for (const r of highRows) {
    const b = r.meta.boss;
    if (!bossStats[b]) bossStats[b] = { name: BOSS_NAMES[b], n: 0, w: 0, r: 0 };
    bossStats[b].n++; bossStats[b].w += r.won; bossStats[b].r += r.rounds;
    const c = r.meta.company;
    if (!compStats[c]) compStats[c] = { n: 0, w: 0, r: 0 };
    compStats[c].n++; compStats[c].w += r.won; compStats[c].r += r.rounds;
  }
  const bossArr = Object.entries(bossStats).map(([id, v]) => ({ id, name: v.name, n: v.n, wr: r4(v.w / v.n), avgRounds: r2(v.r / v.n) })).sort((a, b) => a.wr - b.wr);
  const compArr = Object.entries(compStats).map(([name, v]) => ({ name, n: v.n, wr: r4(v.w / v.n), avgRounds: r2(v.r / v.n) })).sort((a, b) => a.wr - b.wr);

  const heroNames = tm.formation.map((h) => engine.DEITIES[h].name);
  const autoName = tm.kind !== 'discovered' ? tm.cnName : `${tm.cnName} · ${heroNames.slice(0, 3).join('/')}`;

  const strengths = [], weaknesses = [];
  if (combined.byBracket.F80_95.wr >= 0.70) strengths.push(`高层稳定(F80-95胜率${(combined.byBracket.F80_95.wr * 100).toFixed(1)}%)`);
  if (combined.byBracket.F96_120.wr >= 0.20) strengths.push(`极境冲层能力强(F96-120胜率${(combined.byBracket.F96_120.wr * 100).toFixed(1)}%, 50%线F${combined.maxFloorGe50Wr})`);
  if (combined.byBracket.F40_55.avgRounds <= 8.0) strengths.push(`推图效率高(F40-55均${combined.byBracket.F40_55.avgRounds}轮)`);
  if (fPow.links.some((l) => l.name.startsWith('补天契'))) strengths.push(fPow.links.find((l) => l.name.startsWith('补天契')).name);
  if (fPow.links.some((l) => l.name.startsWith('擎天代受'))) strengths.push(fPow.links.find((l) => l.name.startsWith('擎天代受')).name);
  if (syns.length) strengths.push(`羁绊:${syns.map((s) => `${s.name}${s.count}人`).join('+')}`);
  if (combined.byBracket.F80_95.timeoutRate >= 0.15) weaknesses.push(`高层有超时风险(F80-95超时率${(combined.byBracket.F80_95.timeoutRate * 100).toFixed(1)}%)`);
  if (bossArr[0] && bossArr[0].wr < 0.65) weaknesses.push(`惧怕首领:${bossArr[0].name}(F60-95胜率${(bossArr[0].wr * 100).toFixed(1)}%)`);

  let deltaVsV60Parity = null;
  if (tm.kind === 'preset' && v60PresetsByName[tm.cnName]) {
    const prev = v60PresetsByName[tm.cnName];
    deltaVsV60Parity = {
      v60OverallWr: prev.heldOut.overallWr, v61OverallWr: v60Parity.overallWr, deltaWr: r4(v60Parity.overallWr - prev.heldOut.overallWr),
      v60F60_75: prev.heldOut.byBracket.F60_75.wr, v61F60_75: v60Parity.byBracket.F60_75.wr,
      v60F80_95: prev.heldOut.byBracket.F80_95.wr, v61F80_95: v60Parity.byBracket.F80_95.wr,
      v60Max50: prev.heldOut.maxFloorGe50Wr, v61Max50: v60Parity.maxFloorGe50Wr,
    };
  } else if (tm.kind === 'v60_broken_ref') {
    deltaVsV60Parity = {
      v60OverallWr: v60Rank1.heldOut.overallWr, v61OverallWr: v60Parity.overallWr, deltaWr: r4(v60Parity.overallWr - v60Rank1.heldOut.overallWr),
      v60F80_95: v60Rank1.heldOut.byBracket.F80_95.wr, v61F80_95: v60Parity.byBracket.F80_95.wr,
      v60F96_120: v60Rank1.heldOut.byBracket.F96_120.wr, v61F96_120: v60Parity.byBracket.F96_120.wr,
      v60Max50: v60Rank1.heldOut.maxFloorGe50Wr, v61Max50: v60Parity.maxFloorGe50Wr,
    };
  }

  return {
    name: autoName, archetype: tm.archetype, archetypeCn: tm.cnName, kind: tm.kind,
    formation: tm.formation,
    frontRow: tm.formation.slice(0, 3).map((id) => ({ id, name: engine.DEITIES[id].name })),
    backRow: tm.formation.slice(3, 6).map((id) => ({ id, name: engine.DEITIES[id].name })),
    treasures: tm.treasures, treasureNames: tm.treasures.map((id) => engine.TREASURES[id].name),
    scrolls: tm.scrolls, scrollNames: tm.scrolls.map((id) => engine.SECRET_SCROLLS[id].name),
    resonance: { pattern: resInfo.pattern, title: resInfo.title },
    factions: syns.map((s) => ({ faction: s.faction, name: s.name, count: s.count, tier: s.tier })),
    formationPower: { total: fPow.total, deities: fPow.deities, treasures: fPow.treasures, deck: fPow.deck, resonance: fPow.resonance, bonds: fPow.bonds, links: fPow.links },
    heldOut: { ...combined, vsBossesF60to95: bossArr, hardestCompaniesF60to95: compArr.slice(0, 3), easiestCompaniesF60to95: compArr.slice(-3).reverse() },
    heldOutV60Parity400: v60Parity,
    heldOutV61Fresh200: v61Fresh,
    deltaVsV60Parity,
    strengths, weaknesses,
    counters: compArr.slice(0, 3).map((c) => `${c.name}(${(c.wr * 100).toFixed(0)}%)`),
  };
});

const discoveredSorted = validatedTeams.filter((t) => t.kind === 'discovered').sort((a, b) =>
  b.heldOut.overallWr - a.heldOut.overallWr || b.heldOut.weightedFloorScore - a.heldOut.weightedFloorScore || a.heldOut.overallAvgRounds - b.heldOut.overallAvgRounds,
);
const top20Lineups = discoveredSorted.slice(0, 20).map((t, i) => ({ rank: i + 1, ...t }));

const archetypeChampions = {};
for (const arch of ARCHETYPES) {
  const cands = discoveredSorted.filter((t) => t.archetype === arch);
  if (arch === 'speed_clear') cands.sort((a, b) => (b.heldOut.byBracket.F40_55.wr - a.heldOut.byBracket.F40_55.wr) || (a.heldOut.byBracket.F40_55.avgRounds - b.heldOut.byBracket.F40_55.avgRounds));
  archetypeChampions[arch] = cands[0] ?? null;
}

const presetBenchmarks = validatedTeams.filter((t) => t.kind === 'preset').sort((a, b) => b.heldOut.overallWr - a.heldOut.overallWr);
const v60BrokenRefResult = validatedTeams.find((t) => t.kind === 'v60_broken_ref');

// Diversity & Outlier Health Audit on V6.1 Top 20
const heroFreq = {}, relicFreq = {}, scrollFreq = {}, resFreq = {};
for (const t of top20Lineups) {
  for (const h of t.formation) heroFreq[h] = (heroFreq[h] || 0) + 1;
  for (const x of t.treasures) relicFreq[x] = (relicFreq[x] || 0) + 1;
  for (const x of t.scrolls) scrollFreq[x] = (scrollFreq[x] || 0) + 1;
  resFreq[t.resonance.pattern] = (resFreq[t.resonance.pattern] || 0) + 1;
}
const sortFreq = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]);
const healthAudit = {
  uniqueHeroesInTop20: Object.keys(heroFreq).length,
  uniqueRelicsInTop20: Object.keys(relicFreq).length,
  uniqueScrollsInTop20: Object.keys(scrollFreq).length,
  resonanceDistribution: resFreq,
  heroFrequencyTop20: Object.fromEntries(sortFreq(heroFreq)),
  relicFrequencyTop20: Object.fromEntries(sortFreq(relicFreq)),
  scrollFrequencyTop20: Object.fromEntries(sortFreq(scrollFreq)),
  maxSingleHeroAppearances: sortFreq(heroFreq)[0],
  maxSingleRelicAppearances: sortFreq(relicFreq)[0],
  anyTeamF96to120Above95Pct: top20Lineups.filter((t) => t.heldOut.byBracket.F96_120.wr > 0.95).map((t) => ({ rank: t.rank, name: t.name, f96: t.heldOut.byBracket.F96_120.wr })),
  maxF96to120Wr: Math.max(...top20Lineups.map((t) => t.heldOut.byBracket.F96_120.wr)),
};

const totalSec = (performance.now() - tStart) / 1000;
const output = {
  meta: {
    version: IS_FINAL ? 'V6.1_final_pass2' : 'V6.1_tuned',
    experiment: IS_FINAL ? 'exp3_discovery_v61_final' : 'exp3_discovery_v61',
    policies: {
      stage3A_evolutionAndFastHillClimb: 'fast_deterministic_heuristic_on_real_engine',
      stage3B_semiFinalsAndExactPolish: 'exact_simulateFullBattle_autoPlanner',
      stage3C_dualIndependentHeldOutValidation: 'exact_simulateFullBattle_autoPlanner',
    },
    workers: MAX_WORKERS,
    fastBattles: fastBattleCount,
    exactBattles: { semiFinalsAndPolish: exactBattleCount - hoRes.length, independentHeldOut: hoRes.length, total: exactBattleCount },
    totalEngineBattles: fastBattleCount + exactBattleCount,
    runtimeSec: r2(totalSec),
    seedIsolation: {
      trainSeedsFast: FAST_TRAIN_PUSH.map((t) => t.seed),
      trainSeedsExactSemi: EXACT_SEMI_TESTS.map((t) => t.seed),
      heldOutV60ParitySeeds: V60_SEEDS_6,
      heldOutV61FreshSeeds: V61_FRESH_SEEDS_4,
      heldOutBattlesPerTeam: HELDOUT_TESTS.length,
    },
    reproduceCmd: IS_FINAL ? 'V61_FINAL=1 node scripts/v61_sim/run_v61_exp3.mjs' : 'node scripts/v61_sim/run_v61_exp3.mjs',
  },
  healthAudit,
  top20Lineups,
  archetypeChampions,
  presetBenchmarks,
  v60BrokenRefResult,
  all29Validated: validatedTeams,
};

const outPath = resolve(OUT_DIR, `lineups_${FILE_SUFFIX}.json`);
writeFileSync(outPath, JSON.stringify(output, null, 2));
console.log(`[V6.1 Exp3] COMPLETE! ${fastBattleCount} FAST + ${exactBattleCount} EXACT = ${fastBattleCount + exactBattleCount} battles in ${r2(totalSec)}s -> ${outPath}`);

console.log('\n=== V6.1 TOP 20 VERIFIED STRONGEST LINEUPS (600 UNSEEN EXACT BATTLES EACH) ===');
console.log('#  | Archetype         | Power  | All600 | Par400 | Frs200 | F60-75 | F80-95 | F96-120 | Max50 | AvgR | Formation');
for (const t of top20Lineups) {
  const ho = t.heldOut, br = ho.byBracket;
  console.log([
    String(t.rank).padStart(2), t.archetype.padEnd(17), String(t.formationPower.total).padStart(6),
    (ho.overallWr * 100).toFixed(1).padStart(6), (t.heldOutV60Parity400.overallWr * 100).toFixed(1).padStart(6),
    (t.heldOutV61Fresh200.overallWr * 100).toFixed(1).padStart(6), (br.F60_75.wr * 100).toFixed(1).padStart(6),
    (br.F80_95.wr * 100).toFixed(1).padStart(6), (br.F96_120.wr * 100).toFixed(1).padStart(7),
    ('F' + ho.maxFloorGe50Wr).padStart(5), ho.overallAvgRounds.toFixed(1).padStart(4),
    t.formation.map((h) => engine.DEITIES[h].name).join('/'),
  ].join(' | '));
}

console.log('\n=== V6.1 BENCHMARKS (3 PRESETS + V6.0 #1 BROKEN TEAM, V6.0->V6.1 PARITY 400) ===');
for (const b of [...presetBenchmarks, v60BrokenRefResult]) {
  const d = b.deltaVsV60Parity;
  console.log(`${b.name.padEnd(28)} | V6.0=${(d.v60OverallWr*100).toFixed(1)}% -> V6.1=${(d.v61OverallWr*100).toFixed(1)}% (Δ=${(d.deltaWr>=0?'+':'')+(d.deltaWr*100).toFixed(1)}%) | F80-95:${(d.v60F80_95*100).toFixed(1)}%->${(d.v61F80_95*100).toFixed(1)}% | Max50:F${d.v60Max50}->F${d.v61Max50}`);
}
console.log('\n=== V6.1 TOP 20 DIVERSITY AUDIT ===');
console.log(`Unique Heroes: ${healthAudit.uniqueHeroesInTop20}/26 | Unique Relics: ${healthAudit.uniqueRelicsInTop20}/24 | Resonances:`, healthAudit.resonanceDistribution);
console.log('Hero Freq:', sortFreq(heroFreq).map(([k, v]) => `${k}:${v}`).join(', '));
console.log('Relic Freq:', sortFreq(relicFreq).map(([k, v]) => `${k}:${v}`).join(', '));

await pool.close();
