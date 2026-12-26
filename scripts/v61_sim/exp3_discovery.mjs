import { mkdirSync, writeFileSync } from 'node:fs';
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

const OUT_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v60_baseline');
mkdirSync(OUT_DIR, { recursive: true });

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
// STRICT TRAIN vs HELD-OUT SEED & STAGE SPLITS (ZERO LEAKAGE)
// =============================================================================
// Training fixtures used ONLY during evolution, fast hill-climb, semi-finals, and exact polish:
const FAST_TRAIN_PUSH = [
  { floor: 62, seed: 101 }, { floor: 67, seed: 211 }, { floor: 71, seed: 307 }, { floor: 75, seed: 401 },
  { floor: 79, seed: 503 }, { floor: 83, seed: 601 }, { floor: 87, seed: 701 }, { floor: 91, seed: 809 },
  { floor: 65, seed: 907 }, { floor: 73, seed: 1009 }, { floor: 81, seed: 1103 }, { floor: 89, seed: 1201 },
  { floor: 95, seed: 1301 }, { floor: 100, seed: 1409 }, { floor: 105, seed: 1511 }, { floor: 110, seed: 1601 },
];
const FAST_TRAIN_MIDHIGH = [
  { floor: 52, seed: 101 }, { floor: 57, seed: 211 }, { floor: 61, seed: 307 }, { floor: 65, seed: 401 },
  { floor: 69, seed: 503 }, { floor: 73, seed: 601 }, { floor: 77, seed: 701 }, { floor: 81, seed: 809 },
  { floor: 55, seed: 907 }, { floor: 63, seed: 1009 }, { floor: 71, seed: 1103 }, { floor: 79, seed: 1201 },
  { floor: 85, seed: 1301 }, { floor: 90, seed: 1409 }, { floor: 95, seed: 1511 }, { floor: 100, seed: 1601 },
];
const FAST_TRAIN_SPEED = [
  { floor: 30, seed: 101 }, { floor: 35, seed: 211 }, { floor: 40, seed: 307 }, { floor: 45, seed: 401 },
  { floor: 50, seed: 503 }, { floor: 55, seed: 601 }, { floor: 60, seed: 701 }, { floor: 65, seed: 809 },
  { floor: 33, seed: 907 }, { floor: 43, seed: 1009 }, { floor: 53, seed: 1103 }, { floor: 63, seed: 1201 },
  { floor: 48, seed: 1301 }, { floor: 58, seed: 1409 }, { floor: 68, seed: 1511 }, { floor: 72, seed: 1601 },
];

const EXACT_SEMI_TESTS = [
  { floor: 50, seed: 2111 }, { floor: 55, seed: 2221 }, { floor: 60, seed: 2333 }, { floor: 65, seed: 2441 },
  { floor: 70, seed: 2551 }, { floor: 75, seed: 2663 }, { floor: 80, seed: 2777 }, { floor: 85, seed: 2887 },
  { floor: 90, seed: 2999 }, { floor: 95, seed: 3109 }, { floor: 100, seed: 3221 }, { floor: 105, seed: 3331 },
  { floor: 52, seed: 3449 }, { floor: 62, seed: 3557 }, { floor: 72, seed: 3671 }, { floor: 82, seed: 3779 },
  { floor: 88, seed: 3889 }, { floor: 92, seed: 3989 }, { floor: 98, seed: 4099 }, { floor: 108, seed: 4211 },
];

// Completely UNSEEN Held-Out Validation Fixtures (400 unseen battles per team, covering ALL 16 companies x 5 brackets!)
const HELDOUT_SEEDS_4 = [90011, 90247, 90499, 90749];
const HELDOUT_SEEDS_6 = [90011, 90127, 90247, 90373, 90499, 90617];
const HELDOUT_BRACKETS = [
  { name: 'F20_35', floors: Array.from({ length: 16 }, (_, i) => 20 + i), seeds: HELDOUT_SEEDS_4 }, // 64
  { name: 'F40_55', floors: Array.from({ length: 16 }, (_, i) => 40 + i), seeds: HELDOUT_SEEDS_6 }, // 96
  { name: 'F60_75', floors: Array.from({ length: 16 }, (_, i) => 60 + i), seeds: HELDOUT_SEEDS_6 }, // 96
  { name: 'F80_95', floors: Array.from({ length: 16 }, (_, i) => 80 + i), seeds: HELDOUT_SEEDS_6 }, // 96
  { name: 'F96_120', floors: [96, 98, 100, 102, 104, 106, 108, 110, 112, 115, 118, 120], seeds: HELDOUT_SEEDS_4 }, // 48
];
const HELDOUT_TESTS = [];
for (const br of HELDOUT_BRACKETS) {
  for (const floor of br.floors) {
    for (const seed of br.seeds) {
      HELDOUT_TESTS.push({ bracket: br.name, floor, seed });
    }
  }
}

// =============================================================================
// 11 EVOLUTIONARY TRACKS (2 Unconstrained + 9 Archetype-Constrained)
// =============================================================================
const TRACKS = [
  {
    id: 'unconstrained_push',
    cnName: '无限制冲层极境 A',
    archetype: 'unconstrained',
    tests: FAST_TRAIN_PUSH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.4 + (r.wins / r.n) * 400 + (r.aliveSum / r.n) * 18 - (r.rounds / r.n) * 2.2 - (r.timeouts / r.n) * 60,
    validate: () => true,
    repair: (rng, form) => form,
    seedTeams: [
      ['pangu', 'sun_wukong', 'nezha', 'tongtian', 'nuwa', 'baize'],
      ['pangu', 'ao_bing', 'sun_wukong', 'wen_zhong', 'nuwa', 'leizhenzi'],
      ['pangu', 'niu_mowang', 'sun_wukong', 'hong_haier', 'tongtian', 'nuwa'],
    ],
  },
  {
    id: 'unconstrained_island2',
    cnName: '无限制冲层极境 B',
    archetype: 'unconstrained',
    tests: FAST_TRAIN_PUSH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.3 + (r.wins / r.n) * 500 + (r.hpSum / r.n) * 1.2 - (r.rounds / r.n) * 3.0,
    validate: () => true,
    repair: (rng, form) => form,
    seedTeams: [
      ['pangu', 'xingtian', 'yang_jian', 'hou_yi', 'fuxi', 'yuanshi'],
      ['zhu_bajie', 'sun_wukong', 'niu_mowang', 'hong_haier', 'laojun', 'tang_sanzang'],
    ],
  },
  {
    id: 'burst_execute',
    cnName: '爆发收割',
    archetype: 'burst_execute',
    tests: FAST_TRAIN_PUSH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.2 + (r.wins / r.n) * 450 - (r.rounds / r.n) * 6.5,
    validate: (form) => {
      const burst = new Set(['sun_wukong', 'yang_jian', 'hou_yi', 'nezha', 'tongtian', 'niu_mowang', 'xingtian']);
      const bCnt = form.filter((h) => burst.has(h)).length;
      const supCnt = form.filter((h) => engine.DEITIES[h].role === 'support').length;
      return bCnt >= 3 && supCnt <= 1;
    },
    repair: (rng, form) => {
      const burst = ['sun_wukong', 'yang_jian', 'hou_yi', 'nezha', 'tongtian', 'niu_mowang', 'xingtian'];
      const f = form.slice();
      // Cap supports at 1
      let supIdx = f.map((h, i) => (engine.DEITIES[h].role === 'support' ? i : -1)).filter((i) => i >= 0);
      while (supIdx.length > 1) {
        const idx = supIdx.pop();
        const avail = burst.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      // Ensure >= 3 burst carries
      while (f.filter((h) => burst.includes(h)).length < 3) {
        const nonBurst = f.map((h, i) => (!burst.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = nonBurst[Math.floor(rng() * nonBurst.length)];
        const avail = burst.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      return f;
    },
    seedTeams: [
      ['pangu', 'sun_wukong', 'nezha', 'yang_jian', 'hou_yi', 'baize'],
      ['xingtian', 'sun_wukong', 'niu_mowang', 'hou_yi', 'tongtian', 'jiang_ziya'],
    ],
  },
  {
    id: 'sustain_protect',
    cnName: '护阵续航·女娲灵契',
    archetype: 'sustain_protect',
    tests: FAST_TRAIN_PUSH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.45 + (r.wins / r.n) * 420 + (r.aliveSum / r.n) * 28 - (r.timeouts / r.n) * 80,
    validate: (form) => {
      const prot = new Set(['pangu', 'guanyin', 'tang_sanzang', 'sha_wujing', 'ao_bing', 'fuxi', 'laojun']);
      return form.includes('nuwa') && form.filter((h) => prot.has(h)).length >= 2;
    },
    repair: (rng, form) => {
      const prot = ['pangu', 'guanyin', 'tang_sanzang', 'sha_wujing', 'ao_bing', 'fuxi', 'laojun'];
      const f = form.slice();
      if (!f.includes('nuwa')) f[4] = 'nuwa';
      while (f.filter((h) => prot.includes(h)).length < 2) {
        const candIdx = f.map((h, i) => (h !== 'nuwa' && !prot.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = candIdx[Math.floor(rng() * candIdx.length)];
        const avail = prot.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      return f;
    },
    seedTeams: [
      ['pangu', 'sun_wukong', 'ao_bing', 'tongtian', 'nuwa', 'tang_sanzang'],
      ['pangu', 'sha_wujing', 'sun_wukong', 'hou_yi', 'nuwa', 'guanyin'],
    ],
  },
  {
    id: 'control_drain',
    cnName: '控场断怒',
    archetype: 'control_drain',
    tests: FAST_TRAIN_MIDHIGH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 450 + (r.aliveSum / r.n) * 15 - (r.rounds / r.n) * 2.5,
    validate: (form) => {
      const ctrl = new Set(['yunxiao', 'shen_gongbao', 'zhao_gongming', 'wen_zhong', 'yuanshi', 'tieshan', 'fuxi', 'tang_sanzang', 'yang_jian']);
      return form.filter((h) => ctrl.has(h)).length >= 3;
    },
    repair: (rng, form) => {
      const ctrl = ['yunxiao', 'shen_gongbao', 'zhao_gongming', 'wen_zhong', 'yuanshi', 'tieshan', 'fuxi', 'tang_sanzang', 'yang_jian'];
      const f = form.slice();
      while (f.filter((h) => ctrl.includes(h)).length < 3) {
        const non = f.map((h, i) => (!ctrl.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = non[Math.floor(rng() * non.length)];
        const avail = ctrl.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      return f;
    },
    seedTeams: [
      ['pangu', 'zhao_gongming', 'yang_jian', 'yunxiao', 'wen_zhong', 'yuanshi'],
      ['ao_bing', 'pangu', 'shen_gongbao', 'yunxiao', 'fuxi', 'tang_sanzang'],
    ],
  },
  {
    id: 'burn_melt',
    cnName: '三昧焚金',
    archetype: 'burn_melt',
    tests: FAST_TRAIN_PUSH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 440 - (r.rounds / r.n) * 3.0,
    validate: (form) => {
      const fire = new Set(['hong_haier', 'nezha', 'sun_wukong']);
      const melt = new Set(['tongtian', 'hou_yi', 'laojun', 'jiang_ziya', 'pangu', 'niu_mowang', 'xingtian']);
      return form.includes('hong_haier') && form.filter((h) => fire.has(h)).length >= 2 && form.filter((h) => melt.has(h)).length >= 2;
    },
    repair: (rng, form) => {
      const fire = ['hong_haier', 'nezha', 'sun_wukong'];
      const melt = ['tongtian', 'hou_yi', 'laojun', 'jiang_ziya', 'pangu', 'niu_mowang', 'xingtian'];
      const f = form.slice();
      if (!f.includes('hong_haier')) f[3] = 'hong_haier';
      while (f.filter((h) => fire.includes(h)).length < 2) {
        const non = f.map((h, i) => (!fire.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = non[Math.floor(rng() * non.length)];
        const avail = fire.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      while (f.filter((h) => melt.includes(h)).length < 2) {
        const non = f.map((h, i) => (!fire.includes(h) && !melt.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = non.length ? non[Math.floor(rng() * non.length)] : 0;
        const avail = melt.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      return f;
    },
    seedTeams: [
      ['pangu', 'nezha', 'sun_wukong', 'hong_haier', 'tongtian', 'nuwa'],
      ['pangu', 'nezha', 'niu_mowang', 'hong_haier', 'hou_yi', 'baize'],
    ],
  },
  {
    id: 'water_thunder',
    cnName: '水雷感电',
    archetype: 'water_thunder',
    tests: FAST_TRAIN_MIDHIGH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 440 - (r.rounds / r.n) * 3.0,
    validate: (form) => {
      const water = new Set(['ao_bing', 'yunxiao', 'sha_wujing', 'zhao_gongming', 'guanyin', 'shen_gongbao']);
      const thunder = new Set(['wen_zhong', 'leizhenzi', 'yuanshi', 'yang_jian', 'fuxi']);
      return form.filter((h) => water.has(h)).length >= 2 && form.filter((h) => thunder.has(h)).length >= 2;
    },
    repair: (rng, form) => {
      const water = ['ao_bing', 'yunxiao', 'sha_wujing', 'zhao_gongming', 'guanyin', 'shen_gongbao'];
      const thunder = ['wen_zhong', 'leizhenzi', 'yuanshi', 'yang_jian', 'fuxi'];
      const f = form.slice();
      while (f.filter((h) => water.includes(h)).length < 2) {
        const non = f.map((h, i) => (!water.includes(h) && !thunder.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = non.length ? non[Math.floor(rng() * non.length)] : 0;
        const avail = water.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      while (f.filter((h) => thunder.includes(h)).length < 2) {
        const non = f.map((h, i) => (!water.includes(h) && !thunder.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = non.length ? non[Math.floor(rng() * non.length)] : 3;
        const avail = thunder.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      return f;
    },
    seedTeams: [
      ['ao_bing', 'pangu', 'zhao_gongming', 'wen_zhong', 'yuanshi', 'nuwa'],
      ['ao_bing', 'sha_wujing', 'yang_jian', 'wen_zhong', 'leizhenzi', 'fuxi'],
    ],
  },
  {
    id: 'sword_metal',
    cnName: '诛仙剑阵',
    archetype: 'sword_metal',
    tests: FAST_TRAIN_PUSH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 440 - (r.rounds / r.n) * 3.0,
    validate: (form) => {
      const metalSupport = new Set(['hou_yi', 'laojun', 'jiang_ziya', 'baize', 'fuxi', 'shen_gongbao', 'yuanshi']);
      return form.includes('tongtian') && form.filter((h) => metalSupport.has(h)).length >= 2;
    },
    repair: (rng, form) => {
      const metalSupport = ['hou_yi', 'laojun', 'jiang_ziya', 'baize', 'fuxi', 'shen_gongbao', 'yuanshi'];
      const f = form.slice();
      if (!f.includes('tongtian')) f[4] = 'tongtian';
      while (f.filter((h) => metalSupport.includes(h)).length < 2) {
        const non = f.map((h, i) => (h !== 'tongtian' && !metalSupport.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = non[Math.floor(rng() * non.length)];
        const avail = metalSupport.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      return f;
    },
    seedTeams: [
      ['pangu', 'niu_mowang', 'yang_jian', 'hou_yi', 'tongtian', 'fuxi'],
      ['pangu', 'sun_wukong', 'nezha', 'tongtian', 'baize', 'jiang_ziya'],
    ],
  },
  {
    id: 'counter_thorns',
    cnName: '反击反震',
    archetype: 'counter_thorns',
    tests: FAST_TRAIN_MIDHIGH,
    allowedHeroes: HERO_IDS,
    fitness: (r) => r.floorScore * 1.35 + (r.wins / r.n) * 440 + (r.aliveSum / r.n) * 16 - (r.timeouts / r.n) * 60,
    validate: (form) => {
      const core = new Set(['xingtian', 'zhu_bajie', 'ao_bing', 'pangu']);
      const ext = new Set(['xingtian', 'zhu_bajie', 'ao_bing', 'pangu', 'sha_wujing', 'niu_mowang', 'zhao_gongming']);
      return form.filter((h) => core.has(h)).length >= 2 && form.filter((h) => ext.has(h)).length >= 3;
    },
    repair: (rng, form) => {
      const core = ['xingtian', 'zhu_bajie', 'ao_bing', 'pangu'];
      const ext = ['xingtian', 'zhu_bajie', 'ao_bing', 'pangu', 'sha_wujing', 'niu_mowang', 'zhao_gongming'];
      const f = form.slice();
      while (f.filter((h) => core.includes(h)).length < 2) {
        const non = f.map((h, i) => (!core.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = non[Math.floor(rng() * non.length)];
        const avail = core.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      while (f.filter((h) => ext.includes(h)).length < 3) {
        const non = f.map((h, i) => (!ext.includes(h) ? i : -1)).filter((i) => i >= 0);
        const idx = non[Math.floor(rng() * non.length)];
        const avail = ext.filter((h) => !f.includes(h));
        f[idx] = avail[Math.floor(rng() * avail.length)];
      }
      return f;
    },
    seedTeams: [
      ['pangu', 'xingtian', 'zhu_bajie', 'ao_bing', 'nuwa', 'baize'],
      ['pangu', 'zhu_bajie', 'xingtian', 'sha_wujing', 'tang_sanzang', 'hou_yi'],
    ],
  },
  {
    id: 'budget_non_origin',
    cnName: '无太初平民·天曜神品队',
    archetype: 'budget_non_origin',
    tests: FAST_TRAIN_MIDHIGH,
    allowedHeroes: NON_ORIGIN_IDS,
    fitness: (r) => r.floorScore * 1.4 + (r.wins / r.n) * 450 + (r.aliveSum / r.n) * 18 - (r.rounds / r.n) * 2.5,
    validate: (form) => form.every((h) => !ORIGIN_IDS.has(h)),
    repair: (rng, form) => {
      const f = form.slice();
      for (let i = 0; i < 6; i++) {
        if (ORIGIN_IDS.has(f[i])) {
          const avail = NON_ORIGIN_IDS.filter((h) => !f.includes(h));
          f[i] = avail[Math.floor(rng() * avail.length)];
        }
      }
      return f;
    },
    seedTeams: [
      ['zhu_bajie', 'sun_wukong', 'niu_mowang', 'hong_haier', 'baize', 'tang_sanzang'],
      ['ao_bing', 'nezha', 'sun_wukong', 'yang_jian', 'hou_yi', 'guanyin'],
    ],
  },
  {
    id: 'speed_clear',
    cnName: '极速推图',
    archetype: 'speed_clear',
    tests: FAST_TRAIN_SPEED,
    allowedHeroes: HERO_IDS,
    fitness: (r) => (r.wins / r.n) * 1000 - (r.rounds / r.n) * 38 + (r.hpSum / r.n) * 0.5,
    validate: () => true,
    repair: (rng, form) => form,
    seedTeams: [
      ['pangu', 'sun_wukong', 'nezha', 'tongtian', 'hong_haier', 'baize'],
      ['sun_wukong', 'nezha', 'yang_jian', 'hou_yi', 'tongtian', 'yuanshi'],
    ],
  },
];

// Helpers for genomes
function pickDistinct(rng, arr, k) {
  const copy = arr.slice();
  const out = [];
  for (let i = 0; i < k && copy.length > 0; i++) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy[idx]);
    copy[idx] = copy[copy.length - 1];
    copy.pop();
  }
  return out;
}

function dedupeRepair(rng, form, allowed, track) {
  const seen = new Set();
  const f = form.slice(0, 6);
  for (let i = 0; i < 6; i++) {
    if (!f[i] || seen.has(f[i]) || !allowed.includes(f[i])) {
      const avail = allowed.filter((h) => !seen.has(h) && !f.includes(h));
      f[i] = avail[Math.floor(rng() * avail.length)];
    }
    seen.add(f[i]);
  }
  return track.repair(rng, f);
}

function randomGenome(rng, track) {
  const raw = pickDistinct(rng, track.allowedHeroes, 6);
  // Put tanks/warriors front preferentially at init (mutations can freely swap slots later!)
  const front = raw.filter((h) => ['tank', 'warrior'].includes(engine.DEITIES[h].role));
  const back = raw.filter((h) => !['tank', 'warrior'].includes(engine.DEITIES[h].role));
  const form = track.repair(rng, [...front, ...back].slice(0, 6));
  const treasures = pickDistinct(rng, TREASURE_IDS, 4);
  const scrolls = rng() < 0.8
    ? [...pickDistinct(rng, ART_IDS, 2), ...pickDistinct(rng, ARRAY_IDS, 1), ...pickDistinct(rng, GUARD_IDS, 1)]
    : pickDistinct(rng, SCROLL_IDS, 4);
  return { formation: form, treasures, scrolls };
}

function mutateGenome(rng, g, track) {
  const form = g.formation.slice();
  const treasures = g.treasures.slice();
  const scrolls = g.scrolls.slice();

  const roll = rng();
  if (roll < 0.36) {
    // Mutate 1 hero
    const idx = Math.floor(rng() * 6);
    const avail = track.allowedHeroes.filter((h) => !form.includes(h));
    if (avail.length > 0) form[idx] = avail[Math.floor(rng() * avail.length)];
  } else if (roll < 0.54) {
    // Swap 2 exact slots (0..5)
    const i = Math.floor(rng() * 6);
    let j = Math.floor(rng() * 5);
    if (j >= i) j++;
    [form[i], form[j]] = [form[j], form[i]];
  } else if (roll < 0.78) {
    // Mutate 1 treasure
    const idx = Math.floor(rng() * 4);
    const avail = TREASURE_IDS.filter((t) => !treasures.includes(t));
    treasures[idx] = avail[Math.floor(rng() * avail.length)];
  } else {
    // Mutate 1 scroll
    const idx = Math.floor(rng() * 4);
    const avail = SCROLL_IDS.filter((s) => !scrolls.includes(s));
    scrolls[idx] = avail[Math.floor(rng() * avail.length)];
  }
  // Occasional second mutation for escaping local optima
  if (rng() < 0.25) {
    const idx = Math.floor(rng() * 4);
    const avail = TREASURE_IDS.filter((t) => !treasures.includes(t));
    treasures[idx] = avail[Math.floor(rng() * avail.length)];
  }
  return {
    formation: dedupeRepair(rng, form, track.allowedHeroes, track),
    treasures,
    scrolls,
  };
}

function crossoverGenome(rng, a, b, track) {
  const form = [];
  for (let i = 0; i < 6; i++) form.push(rng() < 0.5 ? a.formation[i] : b.formation[i]);
  const tSet = new Set();
  const treasures = [];
  for (let i = 0; i < 4; i++) {
    const pick = rng() < 0.5 ? a.treasures[i] : b.treasures[i];
    if (!tSet.has(pick)) { tSet.add(pick); treasures.push(pick); }
  }
  while (treasures.length < 4) {
    const avail = TREASURE_IDS.filter((t) => !tSet.has(t));
    const pick = avail[Math.floor(rng() * avail.length)];
    tSet.add(pick); treasures.push(pick);
  }
  const sSet = new Set();
  const scrolls = [];
  for (let i = 0; i < 4; i++) {
    const pick = rng() < 0.5 ? a.scrolls[i] : b.scrolls[i];
    if (!sSet.has(pick)) { sSet.add(pick); scrolls.push(pick); }
  }
  while (scrolls.length < 4) {
    const avail = SCROLL_IDS.filter((s) => !sSet.has(s));
    const pick = avail[Math.floor(rng() * avail.length)];
    sSet.add(pick); scrolls.push(pick);
  }
  return {
    formation: dedupeRepair(rng, form, track.allowedHeroes, track),
    treasures,
    scrolls,
  };
}

function genomeKey(g) {
  return `${g.formation.join(',')}|${g.treasures.slice().sort().join(',')}|${g.scrolls.slice().sort().join(',')}`;
}

function heroSetKey(form) {
  return form.slice().sort().join(',');
}

function heroOverlap(f1, f2) {
  const s = new Set(f1);
  return f2.filter((h) => s.has(h)).length;
}

// =============================================================================
// STAGE 3A: Ultra-Wide Evolutionary + Hill-Climb Discovery (FAST real-engine policy)
// =============================================================================
console.log(`[Exp3-3A] Running 11-track Evolutionary Discovery + Fast Local Hill-Climb (${MAX_WORKERS} workers)...`);
const t3a0 = performance.now();
let fastBattleCount = 0;

const POP_SIZE = 56;
const GENERATIONS = 22;
const ELITE_KEEP = 10;
const trackWinners = [];

for (let ti = 0; ti < TRACKS.length; ti++) {
  const track = TRACKS[ti];
  const rng = mulberry32(60300001 + ti * 99991);
  const evalCache = new Map();

  // Initialize population with seed teams + random genomes
  let pop = [];
  const defaultRelics = [
    ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'],
    ['kaiti_axe', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler'],
    ['chaos_bell', 'kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate'],
  ];
  const defaultScrolls = [
    ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'],
    ['art_spirit_breath', 'art_battle_drum', 'array_bagua', 'guard_tishen'],
    ['art_spirit_breath', 'art_weak_curse', 'array_zhuxian', 'guard_dinghai'],
  ];
  for (let s = 0; s < track.seedTeams.length; s++) {
    pop.push({
      formation: track.seedTeams[s].slice(),
      treasures: defaultRelics[s % defaultRelics.length].slice(),
      scrolls: defaultScrolls[s % defaultScrolls.length].slice(),
    });
  }
  while (pop.length < POP_SIZE) pop.push(randomGenome(rng, track));

  let hallOfFame = new Map(); // heroSetKey -> { genome, fit, raw }

  for (let gen = 0; gen < GENERATIONS; gen++) {
    const toEval = [];
    for (let i = 0; i < pop.length; i++) {
      const k = genomeKey(pop[i]);
      if (!evalCache.has(k)) {
        toEval.push({ id: k, ...pop[i] });
      }
    }
    if (toEval.length > 0) {
      // Deduplicate within batch
      const uniq = [];
      const seen = new Set();
      for (const c of toEval) {
        if (!seen.has(c.id)) { seen.add(c.id); uniq.push(c); }
      }
      const res = await pool.evoEvalBatch(uniq, track.tests, { policy: 'fast' });
      fastBattleCount += uniq.length * track.tests.length;
      for (const r of res) {
        evalCache.set(r.id, { raw: r, fit: track.fitness(r) });
      }
    }

    const scored = pop.map((g) => {
      const ev = evalCache.get(genomeKey(g));
      return { genome: g, fit: ev.fit, raw: ev.raw };
    }).sort((a, b) => b.fit - a.fit);

    for (const s of scored.slice(0, 18)) {
      const hk = heroSetKey(s.genome.formation);
      const prev = hallOfFame.get(hk);
      if (!prev || s.fit > prev.fit) hallOfFame.set(hk, s);
    }

    if (gen === GENERATIONS - 1) break;

    // Next generation: elites + crossover + mutation + fresh blood
    const nextPop = scored.slice(0, ELITE_KEEP).map((s) => s.genome);
    while (nextPop.length < POP_SIZE - 4) {
      const p1 = scored[Math.floor(rng() * Math.min(20, scored.length))].genome;
      if (rng() < 0.45) {
        const p2 = scored[Math.floor(rng() * Math.min(24, scored.length))].genome;
        const child = crossoverGenome(rng, p1, p2, track);
        nextPop.push(rng() < 0.6 ? mutateGenome(rng, child, track) : child);
      } else {
        nextPop.push(mutateGenome(rng, p1, track));
      }
    }
    while (nextPop.length < POP_SIZE) nextPop.push(randomGenome(rng, track));
    pop = nextPop;
  }

  // Pick top 4 diverse elites from Hall of Fame for exhaustive 1-step FAST hill-climbing
  const hofSorted = [...hallOfFame.values()].sort((a, b) => b.fit - a.fit);
  const seedsForHill = [];
  for (const cand of hofSorted) {
    if (seedsForHill.length === 0 || seedsForHill.every((s) => heroOverlap(s.genome.formation, cand.genome.formation) <= 4)) {
      seedsForHill.push(cand);
    }
    if (seedsForHill.length >= 4) break;
  }
  while (seedsForHill.length < Math.min(4, hofSorted.length)) {
    const next = hofSorted.find((c) => !seedsForHill.includes(c));
    if (!next) break;
    seedsForHill.push(next);
  }

  // 2 rounds of 1-step local hill-climb (slots, treasures, scrolls, hero swaps)
  const polished = [];
  for (let hi = 0; hi < seedsForHill.length; hi++) {
    let cur = seedsForHill[hi];
    for (let round = 0; round < 2; round++) {
      const neighbors = [];
      const seenN = new Set([genomeKey(cur.genome)]);
      const pushN = (g) => {
        if (!track.validate(g.formation)) return;
        const k = genomeKey(g);
        if (seenN.has(k) || evalCache.has(k)) return;
        seenN.add(k);
        neighbors.push({ id: k, ...g });
      };
      // All 15 pairwise slot swaps
      for (let a = 0; a < 6; a++) {
        for (let b = a + 1; b < 6; b++) {
          const f = cur.genome.formation.slice();
          [f[a], f[b]] = [f[b], f[a]];
          pushN({ formation: f, treasures: cur.genome.treasures, scrolls: cur.genome.scrolls });
        }
      }
      // All single treasure swaps (4 x 20 = 80)
      for (let ti2 = 0; ti2 < 4; ti2++) {
        for (const t of TREASURE_IDS) {
          if (cur.genome.treasures.includes(t)) continue;
          const tr = cur.genome.treasures.slice(); tr[ti2] = t;
          pushN({ formation: cur.genome.formation, treasures: tr, scrolls: cur.genome.scrolls });
        }
      }
      // All single scroll swaps (4 x 14 = 56)
      for (let si2 = 0; si2 < 4; si2++) {
        for (const s of SCROLL_IDS) {
          if (cur.genome.scrolls.includes(s)) continue;
          const sc = cur.genome.scrolls.slice(); sc[si2] = s;
          pushN({ formation: cur.genome.formation, treasures: cur.genome.treasures, scrolls: sc });
        }
      }
      // All single hero swaps (6 x ~20 = ~120)
      for (let hi2 = 0; hi2 < 6; hi2++) {
        for (const h of track.allowedHeroes) {
          if (cur.genome.formation.includes(h)) continue;
          const f = cur.genome.formation.slice(); f[hi2] = h;
          pushN({ formation: f, treasures: cur.genome.treasures, scrolls: cur.genome.scrolls });
        }
      }

      if (neighbors.length === 0) break;
      const res = await pool.evoEvalBatch(neighbors, track.tests, { policy: 'fast' });
      fastBattleCount += neighbors.length * track.tests.length;
      let improved = false;
      for (let ni = 0; ni < res.length; ni++) {
        const fit = track.fitness(res[ni]);
        evalCache.set(res[ni].id, { raw: res[ni], fit });
        if (fit > cur.fit + 1e-6) {
          cur = {
            genome: { formation: neighbors[ni].formation, treasures: neighbors[ni].treasures, scrolls: neighbors[ni].scrolls },
            fit,
            raw: res[ni],
          };
          improved = true;
        }
      }
      if (!improved) break;
    }
    polished.push({ trackId: track.id, archetype: track.archetype, cnName: track.cnName, ...cur });
  }

  // Also keep top 3 additional distinct hof candidates
  for (const extra of hofSorted) {
    if (polished.length >= 7) break;
    if (polished.every((p) => heroOverlap(p.genome.formation, extra.genome.formation) <= 4)) {
      polished.push({ trackId: track.id, archetype: track.archetype, cnName: track.cnName, ...extra });
    }
  }

  trackWinners.push(...polished);
  const top = polished[0];
  console.log(
    `  [Track ${ti + 1}/${TRACKS.length} ${track.id.padEnd(22)}] best fast WR=${r4(top.raw.wins / top.raw.n)}, avgR=${r2(top.raw.rounds / top.raw.n)}, form=[${top.genome.formation.join(',')}]`,
  );
}

const t3aSec = (performance.now() - t3a0) / 1000;
console.log(`[Exp3-3A] COMPLETE: ${fastBattleCount} FAST real-engine battles in ${r2(t3aSec)}s (${r2(fastBattleCount / t3aSec)} bps) -> ${trackWinners.length} track candidates`);

// =============================================================================
// STAGE 3B: Exact simulateFullBattle Semi-Finals + Exact Local Polish
// =============================================================================
let exactBattleCount = 0;
const t3b0 = performance.now();

// Deduplicate trackWinners + add the 3 V5/V6 Endgame presets
const semiMap = new Map();
for (const tw of trackWinners) {
  const k = genomeKey(tw.genome);
  if (!semiMap.has(k)) {
    semiMap.set(k, {
      id: k,
      trackId: tw.trackId,
      archetype: tw.archetype,
      cnName: tw.cnName,
      isPreset: false,
      ...tw.genome,
    });
  }
}
for (const p of template.presets) {
  const k = `preset_${p.id}`;
  semiMap.set(k, {
    id: k,
    trackId: p.id,
    archetype: 'preset',
    cnName: p.name,
    isPreset: true,
    formation: p.formation,
    treasures: p.treasures,
    scrolls: p.deckScrolls,
  });
}
const semiCandidates = [...semiMap.values()];
console.log(`[Exp3-3B] Evaluating ${semiCandidates.length} semi-final candidates on EXACT simulateFullBattle (${EXACT_SEMI_TESTS.length} train tests each = ${semiCandidates.length * EXACT_SEMI_TESTS.length} battles)...`);

const semiRes = await pool.evoEvalBatch(semiCandidates, EXACT_SEMI_TESTS, { policy: 'exact' });
exactBattleCount += semiCandidates.length * EXACT_SEMI_TESTS.length;

const semiScored = semiCandidates.map((c, idx) => {
  const r = semiRes[idx];
  const score = r.floorScore * 1.3 + (r.wins / r.n) * 450 - (r.rounds / r.n) * 2.5 - (r.timeouts / r.n) * 50;
  const speedScore = (r.wins / r.n) * 1000 - (r.rounds / r.n) * 35;
  return { ...c, semiRaw: r, semiScore: score, speedScore };
});

// Select Top 25 distinct discovered teams for EXACT polish & Held-Out Validation:
// 1) Guaranteed #1 champion of each of the 9 named archetypes!
const ARCHETYPES = [
  'burst_execute', 'sustain_protect', 'control_drain', 'burn_melt',
  'water_thunder', 'sword_metal', 'counter_thorns', 'budget_non_origin', 'speed_clear',
];
const selected = [];
const selectedKeys = new Set();

for (const arch of ARCHETYPES) {
  const list = semiScored
    .filter((c) => !c.isPreset && c.archetype === arch)
    .sort((a, b) => (arch === 'speed_clear' ? b.speedScore - a.speedScore : b.semiScore - a.semiScore));
  if (list.length > 0 && !selectedKeys.has(list[0].id)) {
    selected.push(list[0]);
    selectedKeys.add(list[0].id);
  }
}

// 2) Fill up to 25 discovered teams with the strongest diverse overall candidates
const overallSorted = semiScored.filter((c) => !c.isPreset).sort((a, b) => b.semiScore - a.semiScore);
for (const cand of overallSorted) {
  if (selected.length >= 25) break;
  if (selectedKeys.has(cand.id)) continue;
  // Require at least 2 hero differences from already-selected teams (so Top 25 is genuinely diverse!)
  if (selected.every((s) => heroOverlap(s.formation, cand.formation) <= 4)) {
    selected.push(cand);
    selectedKeys.add(cand.id);
  }
}
// If diversity cap left <25, relax to <=5 overlap (different hero or slot+loadout)
for (const cand of overallSorted) {
  if (selected.length >= 25) break;
  if (selectedKeys.has(cand.id)) continue;
  if (selected.every((s) => heroSetKey(s.formation) !== heroSetKey(cand.formation))) {
    selected.push(cand);
    selectedKeys.add(cand.id);
  }
}

// Exact simulateFullBattle slot-order & top-relic/scroll polish on top 15 selected teams (training tests only!)
const POLISH_TESTS = EXACT_SEMI_TESTS.slice(0, 12);
const TOP_RELIC_SWAPS = ['kaiti_axe', 'chaos_bell', 'chaos_green_lotus', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler', 'taiji_scroll', 'merit_golden_lotus', 'zhuxian_sword_map', 'pangu_banner'];
const TOP_SCROLL_SWAPS = ['art_spirit_breath', 'art_battle_drum', 'art_weak_curse', 'art_divine_focus', 'art_break_array', 'array_wuxing', 'array_bagua', 'array_zhuxian', 'array_liangyi', 'array_jiuqu', 'guard_tishen', 'guard_jinguang', 'guard_dinghai', 'guard_qingxin'];

console.log(`[Exp3-3B] Running EXACT simulateFullBattle local polish on Top 15 selected teams...`);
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
  // All 15 slot swaps
  for (let a = 0; a < 6; a++) {
    for (let b = a + 1; b < 6; b++) {
      const f = cur.formation.slice(); [f[a], f[b]] = [f[b], f[a]];
      cands.push({ id: `slot_${a}_${b}`, formation: f, treasures: cur.treasures, scrolls: cur.scrolls });
    }
  }
  // Top relic swaps (4 x ~6 = ~24)
  for (let ti2 = 0; ti2 < 4; ti2++) {
    for (const tr of TOP_RELIC_SWAPS) {
      if (cur.treasures.includes(tr)) continue;
      const nextT = cur.treasures.slice(); nextT[ti2] = tr;
      cands.push({ id: `rel_${ti2}_${tr}`, formation: cur.formation, treasures: nextT, scrolls: cur.scrolls });
    }
  }
  // Top scroll swaps (4 x ~10 = ~40)
  for (let sci = 0; sci < 4; sci++) {
    for (const sc of TOP_SCROLL_SWAPS) {
      if (cur.scrolls.includes(sc)) continue;
      const nextS = cur.scrolls.slice(); nextS[sci] = sc;
      cands.push({ id: `scr_${sci}_${sc}`, formation: cur.formation, treasures: cur.treasures, scrolls: nextS });
    }
  }

  const pRes = await pool.evoEvalBatch(cands, POLISH_TESTS, { policy: 'exact' });
  exactBattleCount += cands.length * POLISH_TESTS.length;
  for (let ci = 0; ci < pRes.length; ci++) {
    const sc = scoreFn(pRes[ci]);
    if (sc > bestScore + 1e-6) {
      bestScore = sc;
      cur.formation = cands[ci].formation;
      cur.treasures = cands[ci].treasures;
      cur.scrolls = cands[ci].scrolls;
      polishAccepted++;
    }
  }
}
const t3bSec = (performance.now() - t3b0) / 1000;
console.log(`[Exp3-3B] COMPLETE: ${exactBattleCount} EXACT semi-final+polish battles in ${r2(t3bSec)}s (accepted ${polishAccepted} improvements)`);

// =============================================================================
// STAGE 3C: COMPLETELY UNSEEN HELD-OUT VALIDATION (28 teams x 400 EXACT battles = 11,200!)
// =============================================================================
const presets = semiScored.filter((c) => c.isPreset);
const final28 = [...selected, ...presets];
console.log(`[Exp3-3C] Running INDEPENDENT HELD-OUT VALIDATION on ${final28.length} teams x ${HELDOUT_TESTS.length} unseen (floor,seed) battles = ${final28.length * HELDOUT_TESTS.length} EXACT battles...`);
const t3c0 = performance.now();

// Precompute exact boss & company for each held-out floor
const BOSS_NAMES = {
  boss_aobing: '敖丙', boss_niumowang: '牛魔王', boss_lijing: '李靖', boss_wenzhong: '闻仲', boss_luohou: '罗睺',
};
const floorInfo = {};
for (const br of HELDOUT_BRACKETS) {
  for (const f of br.floors) {
    if (!floorInfo[f]) {
      const st = engine.buildEndlessStage(f);
      floorInfo[f] = {
        boss: st.enemies.find((e) => e.isBoss)?.deityId ?? 'boss_luohou',
        company: st.tacticalTip.split(' · ')[0],
      };
    }
  }
}

const hoTasks = [];
let htid = 0;
for (let ti = 0; ti < final28.length; ti++) {
  const tm = final28[ti];
  for (const ht of HELDOUT_TESTS) {
    hoTasks.push({
      id: htid++,
      stageSpec: ht.floor,
      saveSpec: {
        formation: tm.formation,
        treasures: tm.treasures,
        scrolls: tm.scrolls,
        heroLevel: 50,
        treasureLevel: 20,
        awakenedMode: 'all',
      },
      seed: ht.seed,
      policy: 'exact',
      meta: { ti, bracket: ht.bracket, floor: ht.floor, boss: floorInfo[ht.floor].boss, company: floorInfo[ht.floor].company },
    });
  }
}

const hoRes = await pool.evalBatch(hoTasks);
exactBattleCount += hoRes.length;
const t3cSec = (performance.now() - t3c0) / 1000;
console.log(`[Exp3-3C] COMPLETE: ${hoRes.length} EXACT held-out battles in ${r2(t3cSec)}s (${r2(hoRes.length / t3cSec)} bps)`);

// Analyze each of the 28 teams in detail
const validatedTeams = final28.map((tm, ti) => {
  const rows = hoRes.filter((r) => r.meta.ti === ti);
  const save = buildSave(engine, {
    formation: tm.formation,
    treasures: tm.treasures,
    scrolls: tm.scrolls,
    heroLevel: 50,
    treasureLevel: 20,
    awakenedMode: 'all',
  });
  const fPow = engine.formationPower(save);
  const resInfo = engine.computeResonance(tm.treasures);
  const syns = engine.computeSynergies(tm.formation).filter((s) => s.tier > 0);

  const byBracket = {};
  for (const br of HELDOUT_BRACKETS) {
    const sub = rows.filter((r) => r.meta.bracket === br.name);
    const w = sub.reduce((s, r) => s + r.won, 0);
    const rds = sub.reduce((s, r) => s + r.rounds, 0);
    const to = sub.reduce((s, r) => s + r.timeout, 0);
    const alv = sub.reduce((s, r) => s + r.aliveCount, 0);
    const ci = wilsonCI(w, sub.length);
    byBracket[br.name] = {
      n: sub.length,
      wins: w,
      wr: ci.p,
      wilson95: [ci.lo, ci.hi],
      avgRounds: r2(rds / sub.length),
      avgAlive: r2(alv / sub.length),
      timeoutRate: r4(to / sub.length),
    };
  }

  // Per-floor breakdown -> maxFloorGe50Wr & maxFloorAnyWin
  const floorMap = new Map();
  for (const r of rows) {
    const f = r.meta.floor;
    if (!floorMap.has(f)) floorMap.set(f, { n: 0, w: 0 });
    floorMap.get(f).n++;
    floorMap.get(f).w += r.won;
  }
  let maxFloorGe50Wr = 0;
  let maxFloorAnyWin = 0;
  let weightedFloorScore = 0;
  for (const [f, v] of floorMap.entries()) {
    const fwr = v.w / v.n;
    if (fwr >= 0.5 && f > maxFloorGe50Wr) maxFloorGe50Wr = f;
    if (v.w >= 1 && f > maxFloorAnyWin) maxFloorAnyWin = f;
    weightedFloorScore += f * fwr;
  }

  // Overall F40-95 and overall all 400 held-out battles
  const f40to95 = rows.filter((r) => r.meta.floor >= 40 && r.meta.floor <= 95);
  const w40to95 = f40to95.reduce((s, r) => s + r.won, 0);
  const wAll = rows.reduce((s, r) => s + r.won, 0);
  const ciAll = wilsonCI(wAll, rows.length);
  const ci40to95 = wilsonCI(w40to95, f40to95.length);

  // Per-boss & per-company on high floors (F60-95) to detect real strengths & counters!
  const highRows = rows.filter((r) => r.meta.floor >= 60 && r.meta.floor <= 95);
  const bossStats = {};
  const compStats = {};
  for (const r of highRows) {
    const b = r.meta.boss;
    if (!bossStats[b]) bossStats[b] = { name: BOSS_NAMES[b], n: 0, w: 0, r: 0 };
    bossStats[b].n++; bossStats[b].w += r.won; bossStats[b].r += r.rounds;
    const c = r.meta.company;
    if (!compStats[c]) compStats[c] = { n: 0, w: 0, r: 0 };
    compStats[c].n++; compStats[c].w += r.won; compStats[c].r += r.rounds;
  }
  const bossArr = Object.entries(bossStats)
    .map(([id, v]) => ({ id, name: v.name, n: v.n, wr: r4(v.w / v.n), avgRounds: r2(v.r / v.n) }))
    .sort((a, b) => a.wr - b.wr);
  const compArr = Object.entries(compStats)
    .map(([name, v]) => ({ name, n: v.n, wr: r4(v.w / v.n), avgRounds: r2(v.r / v.n) }))
    .sort((a, b) => a.wr - b.wr);

  // Build readable Chinese name
  const heroNames = tm.formation.map((h) => engine.DEITIES[h].name);
  const autoName = tm.isPreset
    ? tm.cnName
    : `${tm.cnName} · ${heroNames.slice(0, 3).join('/')}`;

  // Derive data-grounded strengths, weaknesses, and counters
  const strengths = [];
  const weaknesses = [];
  if (byBracket.F80_95.wr >= 0.85) strengths.push(`高层冲层极稳(F80-95胜率${(byBracket.F80_95.wr * 100).toFixed(1)}%)`);
  if (byBracket.F96_120.wr >= 0.50) strengths.push(`极限上限突出(F96-120胜率${(byBracket.F96_120.wr * 100).toFixed(1)}%, 50%线达F${maxFloorGe50Wr})`);
  if (byBracket.F40_55.avgRounds <= 7.0) strengths.push(`推图节奏极快(F40-55均${byBracket.F40_55.avgRounds}轮)`);
  if (fPow.links.some((l) => l.name.startsWith('补天契'))) strengths.push(fPow.links.find((l) => l.name.startsWith('补天契')).name);
  if (fPow.links.some((l) => l.name.startsWith('擎天代受'))) strengths.push(fPow.links.find((l) => l.name.startsWith('擎天代受')).name);
  if (syns.length) strengths.push(`羁绊:${syns.map((s) => `${s.name}${s.count}人`).join('+')}`);

  if (byBracket.F80_95.timeoutRate >= 0.12) weaknesses.push(`高层存在25轮超时风险(F80-95超时率${(byBracket.F80_95.timeoutRate * 100).toFixed(1)}%)`);
  if (byBracket.F60_75.avgRounds >= 13) weaknesses.push(`节奏偏慢(F60-75均${byBracket.F60_75.avgRounds}轮)`);
  if (bossArr[0] && bossArr[0].wr < 0.75) weaknesses.push(`惧怕首领:${bossArr[0].name}(F60-95胜率${(bossArr[0].wr * 100).toFixed(1)}%)`);

  return {
    name: autoName,
    archetype: tm.archetype,
    archetypeCn: tm.cnName,
    isPreset: tm.isPreset,
    formation: tm.formation,
    frontRow: tm.formation.slice(0, 3).map((id) => ({ id, name: engine.DEITIES[id].name })),
    backRow: tm.formation.slice(3, 6).map((id) => ({ id, name: engine.DEITIES[id].name })),
    treasures: tm.treasures,
    treasureNames: tm.treasures.map((id) => engine.TREASURES[id].name),
    scrolls: tm.scrolls,
    scrollNames: tm.scrolls.map((id) => engine.SECRET_SCROLLS[id].name),
    resonance: { pattern: resInfo.pattern, title: resInfo.title },
    factions: syns.map((s) => ({ faction: s.faction, name: s.name, count: s.count, tier: s.tier })),
    formationPower: {
      total: fPow.total,
      deities: fPow.deities,
      treasures: fPow.treasures,
      deck: fPow.deck,
      resonance: fPow.resonance,
      bonds: fPow.bonds,
      links: fPow.links,
    },
    heldOut: {
      totalBattles: rows.length,
      overallWr: ciAll.p,
      overallWilson95: [ciAll.lo, ciAll.hi],
      f40to95Wr: ci40to95.p,
      f40to95Wilson95: [ci40to95.lo, ci40to95.hi],
      overallAvgRounds: r2(rows.reduce((s, r) => s + r.rounds, 0) / rows.length),
      overallSurvivalRate: r4(rows.reduce((s, r) => s + r.aliveCount / 6, 0) / rows.length),
      overallTimeoutRate: r4(rows.reduce((s, r) => s + r.timeout, 0) / rows.length),
      maxFloorGe50Wr,
      maxFloorAnyWin,
      weightedFloorScore: r2(weightedFloorScore),
      byBracket,
      vsBossesF60to95: bossArr,
      hardestCompaniesF60to95: compArr.slice(0, 3),
      easiestCompaniesF60to95: compArr.slice(-3).reverse(),
    },
    strengths,
    weaknesses,
    counters: compArr.slice(0, 3).map((c) => `${c.name}(${(c.wr * 100).toFixed(0)}%)`),
  };
});

// Sort discovered teams by held-out overall WR, then weightedFloorScore, then speed
const discoveredSorted = validatedTeams
  .filter((t) => !t.isPreset)
  .sort((a, b) =>
    b.heldOut.overallWr - a.heldOut.overallWr ||
    b.heldOut.weightedFloorScore - a.heldOut.weightedFloorScore ||
    a.heldOut.overallAvgRounds - b.heldOut.overallAvgRounds,
  );

// Top 20 verified strongest lineups (ranks 1..20)
const top20Lineups = discoveredSorted.slice(0, 20).map((t, i) => ({ rank: i + 1, ...t }));

// Archetype champions (best held-out team per archetype!)
const archetypeChampions = {};
for (const arch of ARCHETYPES) {
  const candidates = discoveredSorted.filter((t) => t.archetype === arch);
  if (arch === 'speed_clear') {
    candidates.sort((a, b) =>
      (b.heldOut.byBracket.F40_55.wr - a.heldOut.byBracket.F40_55.wr) ||
      (a.heldOut.byBracket.F40_55.avgRounds - b.heldOut.byBracket.F40_55.avgRounds),
    );
  }
  archetypeChampions[arch] = candidates[0] ?? null;
}

const presetBenchmarks = validatedTeams
  .filter((t) => t.isPreset)
  .sort((a, b) => b.heldOut.overallWr - a.heldOut.overallWr);

const totalSec = (performance.now() - tStart) / 1000;

const output = {
  meta: {
    version: 'V6.0_baseline',
    experiment: 'exp3_discovery',
    policies: {
      stage3A_evolutionAndFastHillClimb: 'fast_deterministic_heuristic_on_real_engine',
      stage3B_semiFinalsAndExactPolish: 'exact_simulateFullBattle_autoPlanner',
      stage3C_independentHeldOutValidation: 'exact_simulateFullBattle_autoPlanner',
    },
    workers: MAX_WORKERS,
    fastBattles: fastBattleCount,
    exactBattles: {
      semiFinalsAndPolish: exactBattleCount - hoRes.length,
      independentHeldOut: hoRes.length,
      total: exactBattleCount,
    },
    totalEngineBattles: fastBattleCount + exactBattleCount,
    runtimeSec: r2(totalSec),
    seedIsolation: {
      trainSeedsFast: FAST_TRAIN_PUSH.map((t) => t.seed),
      trainSeedsExactSemi: EXACT_SEMI_TESTS.map((t) => t.seed),
      heldOutSeedsCompletelyUnseen: HELDOUT_SEEDS_6,
      heldOutBattlesPerTeam: HELDOUT_TESTS.length,
    },
    reproduceCmd: 'node scripts/v61_sim/exp3_discovery.mjs',
  },
  top20Lineups,
  archetypeChampions,
  presetBenchmarks,
  all28Validated: validatedTeams,
};

const outPath = resolve(OUT_DIR, 'lineups_v60.json');
writeFileSync(outPath, JSON.stringify(output, null, 2));
console.log(`[Exp3] COMPLETE! ${fastBattleCount} FAST + ${exactBattleCount} EXACT = ${fastBattleCount + exactBattleCount} real-engine battles in ${r2(totalSec)}s -> ${outPath}`);

console.log('\n=== TOP 20 VERIFIED STRONGEST LINEUPS (400 UNSEEN HELD-OUT EXACT BATTLES EACH) ===');
console.log('#  | Archetype         | Power  | All400 | F40-55 | F60-75 | F80-95 | F96-120 | Max50 | AvgR | Formation');
for (const t of top20Lineups) {
  const ho = t.heldOut;
  const br = ho.byBracket;
  console.log([
    String(t.rank).padStart(2),
    t.archetype.padEnd(17),
    String(t.formationPower.total).padStart(6),
    (ho.overallWr * 100).toFixed(1).padStart(6),
    (br.F40_55.wr * 100).toFixed(1).padStart(6),
    (br.F60_75.wr * 100).toFixed(1).padStart(6),
    (br.F80_95.wr * 100).toFixed(1).padStart(6),
    (br.F96_120.wr * 100).toFixed(1).padStart(7),
    ('F' + ho.maxFloorGe50Wr).padStart(5),
    ho.overallAvgRounds.toFixed(1).padStart(4),
    t.formation.map((h) => engine.DEITIES[h].name).join('/'),
  ].join(' | '));
}

console.log('\n=== 3 V5/V6 ENDGAME PRESETS (IDENTICAL 400 UNSEEN HELD-OUT EXACT BATTLES) ===');
for (const p of presetBenchmarks) {
  const ho = p.heldOut;
  const br = ho.byBracket;
  console.log(`${p.name.padEnd(8)} | Pow=${p.formationPower.total} | All400=${(ho.overallWr*100).toFixed(1)}% | F40-55=${(br.F40_55.wr*100).toFixed(1)}% | F60-75=${(br.F60_75.wr*100).toFixed(1)}% | F80-95=${(br.F80_95.wr*100).toFixed(1)}% | F96-120=${(br.F96_120.wr*100).toFixed(1)}% | Max50=F${ho.maxFloorGe50Wr} | AvgR=${ho.overallAvgRounds}`);
}

await pool.close();
