import { pathToFileURL } from 'node:url';
import { buildEngineBundle } from './build_engine.mjs';
import { SimWorkerPool, MAX_WORKERS } from './pool.mjs';
import { loadEndgameTemplate, pearson, r2, r4 } from './helpers.mjs';

const bundle = await buildEngineBundle();
console.log(`[Phase A] Engine bundled in ${bundle.ms} ms -> ${bundle.bundlePath}`);

const engine = await import(pathToFileURL(bundle.bundlePath).href);
console.log(
  `[Inventory] Heroes: ${engine.PLAYABLE_DEITY_IDS.length}, Treasures: ${engine.ALL_TREASURE_IDS.length}, Scrolls: ${engine.ALL_SCROLL_IDS.length}, Campaign: ${engine.CAMPAIGN_STAGES.length}`,
);

const template = loadEndgameTemplate();
const pool = new SimWorkerPool(bundle.bundlePath, MAX_WORKERS);

// 1. Exact simulateFullBattle benchmark across 12 workers
const EXACT_N = 1200;
const floors = [30, 40, 45, 50, 55, 60, 65, 70];
const exactTasks = [];
for (let i = 0; i < EXACT_N; i++) {
  const preset = template.presets[i % template.presets.length];
  exactTasks.push({
    id: i,
    stageSpec: floors[i % floors.length],
    saveSpec: {
      formation: preset.formation,
      treasures: preset.treasures,
      scrolls: preset.deckScrolls,
      heroLevel: 50,
      treasureLevel: 20,
      awakenedMode: 'all',
    },
    seed: 100001 + i * 7919,
    policy: 'exact',
  });
}

const tExact0 = performance.now();
const exactRes = await pool.evalBatch(exactTasks);
const tExactSec = (performance.now() - tExact0) / 1000;
const exactBps = EXACT_N / tExactSec;
const exactWins = exactRes.reduce((s, r) => s + r.won, 0);
const exactRounds = exactRes.reduce((s, r) => s + r.rounds, 0) / EXACT_N;

console.log(
  `[Benchmark EXACT simulateFullBattle] ${EXACT_N} battles on ${MAX_WORKERS} workers in ${r2(tExactSec)}s => ${r2(exactBps)} battles/sec (WR=${r4(exactWins / EXACT_N)}, avgRounds=${r2(exactRounds)})`,
);

// 2. Fast policy benchmark on identical 1200 battles (for agreement check) + 12,000 battles for throughput
const fastSameTasks = exactTasks.map((t) => ({ ...t, policy: 'fast' }));
const tFast0 = performance.now();
const fastSameRes = await pool.evalBatch(fastSameTasks);
const tFastSameSec = (performance.now() - tFast0) / 1000;

let agree = 0;
const exactByKey = new Map();
const fastByKey = new Map();
for (let i = 0; i < EXACT_N; i++) {
  if (exactRes[i].won === fastSameRes[i].won) agree++;
  const k = `${i % 3}_${floors[i % floors.length]}`;
  if (!exactByKey.has(k)) { exactByKey.set(k, { w: 0, n: 0 }); fastByKey.set(k, { w: 0, n: 0 }); }
  exactByKey.get(k).w += exactRes[i].won; exactByKey.get(k).n++;
  fastByKey.get(k).w += fastSameRes[i].won; fastByKey.get(k).n++;
}
const exRates = [...exactByKey.values()].map((v) => v.w / v.n);
const faRates = [...fastByKey.values()].map((v) => v.w / v.n);
const fastWins = fastSameRes.reduce((s, r) => s + r.won, 0);

const tMc0 = performance.now();
const mcFast = await pool.runMonteCarlo(24000, {
  floors,
  policy: 'fast',
  baseSeed: 777001,
});
const tMcSec = (performance.now() - tMc0) / 1000;

console.log(
  `[Benchmark FAST policy] 1200 paired battles in ${r2(tFastSameSec)}s (${r2(EXACT_N / tFastSameSec)} bps), WR=${r4(fastWins / EXACT_N)}, per-battle agreement=${r4(agree / EXACT_N)}, condition-WR Pearson r=${pearson(exRates, faRates)}`,
);
console.log(
  `[Benchmark FAST MC] ${mcFast.count} randomized battles on ${MAX_WORKERS} workers in ${r2(tMcSec)}s => ${r2(mcFast.count / tMcSec)} battles/sec (WR=${r4(mcFast.totalWins / mcFast.count)})`,
);

// 3. Quick exact MC throughput check (2400 random battles)
const tMcEx0 = performance.now();
const mcExact = await pool.runMonteCarlo(2400, {
  floors: [20, 30, 40, 45, 50, 55, 60, 65, 70, 75, 80],
  policy: 'exact',
  baseSeed: 888001,
});
const tMcExSec = (performance.now() - tMcEx0) / 1000;
console.log(
  `[Benchmark EXACT MC] ${mcExact.count} randomized battles on ${MAX_WORKERS} workers in ${r2(tMcExSec)}s => ${r2(mcExact.count / tMcExSec)} battles/sec (WR=${r4(mcExact.totalWins / mcExact.count)})`,
);

await pool.close();
