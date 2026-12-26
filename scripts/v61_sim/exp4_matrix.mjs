import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildEngineBundle } from './build_engine.mjs';
import { SimWorkerPool, MAX_WORKERS, mergeMcChunks } from './pool.mjs';
import { REPO_ROOT, loadEndgameTemplate, r2, r4 } from './helpers.mjs';

const OUT_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v60_baseline');
mkdirSync(OUT_DIR, { recursive: true });

const tStart = performance.now();
const bundle = await buildEngineBundle();
const engine = await import(pathToFileURL(bundle.bundlePath).href);
const template = loadEndgameTemplate();
const pool = new SimWorkerPool(bundle.bundlePath, MAX_WORKERS);

const HERO_IDS = engine.PLAYABLE_DEITY_IDS;
console.log(`[Exp4] Starting 26x26 Hero Synergy Matrix & Boss/Company Matchup Heatmap (${MAX_WORKERS} workers)...`);

// =============================================================================
// PART 4A: Additional 26,000 High-Pressure EXACT MC Battles (combined with Exp1's 26,000 => 52,000 EXACT MC!)
// =============================================================================
const EXTRA_MC_COUNT = 26000;
const HP_FLOORS = [45, 50, 55, 60, 65, 70, 75];
const EXTRA_MC_SEED = 60400001;

const LOADOUT_POOL = [
  { treasures: ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'], scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'] },
  { treasures: ['kaiti_axe', 'annihilation_mill', 'jade_disc_fate', 'hongmeng_ruler'], scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_bagua', 'guard_tishen'] },
  { treasures: ['chaos_bell', 'kaiti_axe', 'shi_shen_spear', 'qian_kun_ding'], scrolls: ['art_spirit_breath', 'art_battle_drum', 'array_bagua', 'guard_jinguang'] },
  { treasures: ['chaos_green_lotus', 'annihilation_mill', 'zhuxian_sword_map', 'pangu_banner'], scrolls: ['art_spirit_breath', 'art_weak_curse', 'array_zhuxian', 'guard_dinghai'] },
  { treasures: ['jade_disc_fate', 'hongmeng_ruler', 'taiji_scroll', 'merit_golden_lotus'], scrolls: ['art_spirit_breath', 'art_golden_elixir', 'array_liangyi', 'guard_tishen'] },
  { treasures: ['chaos_bell', 'kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate'], scrolls: ['art_spirit_breath', 'art_divine_focus', 'array_wuxing', 'guard_qingxin'] },
];

console.log(`[Exp4-4A] Running ${EXTRA_MC_COUNT} additional high-pressure EXACT MC battles across floors [${HP_FLOORS.join(',')}]...`);
const tMc0 = performance.now();
const mc2 = await pool.runMonteCarlo(EXTRA_MC_COUNT, {
  floors: HP_FLOORS,
  policy: 'exact',
  heroLevel: 50,
  treasureLevel: 20,
  awakenedMode: 'all',
  loadoutPool: LOADOUT_POOL,
  randomSlotsProb: 0.15,
  baseSeed: EXTRA_MC_SEED,
});
console.log(`[Exp4-4A] Done in ${r2((performance.now() - tMc0) / 1000)}s (WR=${r4(mc2.totalWins / mc2.count)})`);

// Merge with Exp1's raw 26,000 exact MC battles if available
const exp1RawPath = resolve(OUT_DIR, '_raw_mc_exp1.json');
let combinedMc = mc2;
let exp1McIncluded = 0;
if (existsSync(exp1RawPath)) {
  const mc1 = JSON.parse(readFileSync(exp1RawPath, 'utf8'));
  exp1McIncluded = mc1.count;
  combinedMc = mergeMcChunks([mc1, mc2]);
  console.log(`[Exp4-4A] Merged with Exp1 MC (${mc1.count} + ${mc2.count} = ${combinedMc.count} total EXACT MC battles!)`);
}

// Compute 26x26 pairwise synergy lift (linear & log-odds interaction + z-score!)
const logit = (p) => {
  const c = Math.max(0.001, Math.min(0.999, p));
  return Math.log(c / (1 - c));
};
const invLogit = (x) => 1 / (1 + Math.exp(-x));

const baseWr = combinedMc.totalWins / combinedMc.count;
const baseLogit = logit(baseWr);
const heroWrMap = {};
for (const id of HERO_IDS) {
  const h = combinedMc.heroes[id];
  heroWrMap[id] = h.wins / h.n;
}

const pairEntries = [];
const matrixLinearLift = {};
const matrixPairWr = {};
const matrixCounts = {};
for (const id of HERO_IDS) {
  matrixLinearLift[id] = {};
  matrixPairWr[id] = {};
  matrixCounts[id] = {};
}

let minPairN = Infinity, maxPairN = 0;
for (let i = 0; i < HERO_IDS.length; i++) {
  for (let j = i + 1; j < HERO_IDS.length; j++) {
    const a = HERO_IDS[i], b = HERO_IDS[j];
    const [k1, k2] = a < b ? [a, b] : [b, a];
    const pv = combinedMc.pairs[`${k1}|${k2}`];
    const n = pv?.n ?? 0;
    const wins = pv?.wins ?? 0;
    if (n < minPairN) minPairN = n;
    if (n > maxPairN) maxPairN = n;

    const wr = n ? wins / n : 0;
    const wrA = heroWrMap[a], wrB = heroWrMap[b];
    // Additive expectation: WR_A + WR_B - WR_0
    const expAdd = Math.max(0.001, Math.min(0.999, wrA + wrB - baseWr));
    // Logit expectation: invLogit(logit(WR_A) + logit(WR_B) - logit(WR_0))
    const expLogit = invLogit(logit(wrA) + logit(wrB) - baseLogit);
    const linearLift = wr - expAdd;
    const logitLift = logit(wr) - (logit(wrA) + logit(wrB) - baseLogit);
    const se = n ? Math.sqrt((expLogit * (1 - expLogit)) / n) : 1;
    const zScore = se > 0 ? (wr - expLogit) / se : 0;

    matrixLinearLift[a][b] = matrixLinearLift[b][a] = r4(wr - expLogit);
    matrixPairWr[a][b] = matrixPairWr[b][a] = r4(wr);
    matrixCounts[a][b] = matrixCounts[b][a] = n;

    pairEntries.push({
      a,
      aName: engine.DEITIES[a].name,
      b,
      bName: engine.DEITIES[b].name,
      n,
      wins,
      pairWr: r4(wr),
      wrA: r4(wrA),
      wrB: r4(wrB),
      expectedWrLogit: r4(expLogit),
      synergyLift: r4(wr - expLogit),
      linearLift: r4(linearLift),
      logitInteraction: r4(logitLift),
      zScore: r2(zScore),
      avgRounds: n ? r2(pv.rounds / n) : 0,
      sameFaction: engine.DEITIES[a].faction === engine.DEITIES[b].faction ? engine.DEITIES[a].faction : null,
      samePath: engine.DEITIES[a].path === engine.DEITIES[b].path ? engine.DEITIES[a].path : null,
      elements: `${engine.DEITIES[a].element}+${engine.DEITIES[b].element}`,
    });
  }
}

pairEntries.sort((a, b) => b.synergyLift - a.synergyLift);
console.log(`[Exp4-4A] Pairwise coverage across all 325 hero pairs: minN=${minPairN}, maxN=${maxPairN}`);

// =============================================================================
// PART 4B: Controlled Pair-Interaction Verification Probes (Top 25 positive & Bottom 10 anti-synergy pairs)
// =============================================================================
// Tests (A+B) vs (A+neutral) + (neutral+B) - (neutral+neutral) on fixed 4-hero neutral shells!
const probePairs = [...pairEntries.slice(0, 25), ...pairEntries.slice(-10)];
const PROBE_FLOORS = [55, 65, 75];
const PROBE_SEEDS = [701, 2311, 5101];
const NEUTRAL_POOL = ['zhu_bajie', 'sha_wujing', 'jiang_ziya', 'tieshan', 'xingtian', 'yunxiao', 'ao_bing', 'baize'];
const PROBE_RELICS = ['kaiti_axe', 'chaos_green_lotus', 'jade_disc_fate', 'hongmeng_ruler'];
const PROBE_SCROLLS = ['art_spirit_breath', 'art_battle_drum', 'array_wuxing', 'guard_tishen'];

const probeTasks = [];
let ptid = 0;
function makeForm(h6) {
  const front = h6.filter((id) => ['tank', 'warrior'].includes(engine.DEITIES[id].role));
  const back = h6.filter((id) => !['tank', 'warrior'].includes(engine.DEITIES[id].role));
  return [...front, ...back].slice(0, 6);
}

for (let pi = 0; pi < probePairs.length; pi++) {
  const { a, b } = probePairs[pi];
  const fillers = NEUTRAL_POOL.filter((h) => h !== a && h !== b);
  const core4 = fillers.slice(0, 4);
  const subA = fillers[4];
  const subB = fillers[5];
  const variants = [
    { kind: 'AB', team: makeForm([...core4, a, b]) },
    { kind: 'A0', team: makeForm([...core4, a, subB]) },
    { kind: '0B', team: makeForm([...core4, subA, b]) },
    { kind: '00', team: makeForm([...core4, subA, subB]) },
  ];
  for (const v of variants) {
    for (const floor of PROBE_FLOORS) {
      for (const seed of PROBE_SEEDS) {
        probeTasks.push({
          id: ptid++,
          stageSpec: floor,
          saveSpec: {
            formation: v.team,
            treasures: PROBE_RELICS,
            scrolls: PROBE_SCROLLS,
            heroLevel: 50,
            treasureLevel: 20,
            awakenedMode: 'all',
          },
          seed,
          policy: 'exact',
          meta: { pi, kind: v.kind },
        });
      }
    }
  }
}

console.log(`[Exp4-4B] Running ${probeTasks.length} EXACT controlled pair-interaction verification probes...`);
const tPr0 = performance.now();
const probeRes = await pool.evalBatch(probeTasks);
console.log(`[Exp4-4B] Done in ${r2((performance.now() - tPr0) / 1000)}s`);

const probeByPiKind = new Map();
for (const r of probeRes) {
  const k = `${r.meta.pi}|${r.meta.kind}`;
  if (!probeByPiKind.has(k)) probeByPiKind.set(k, { n: 0, w: 0 });
  const acc = probeByPiKind.get(k);
  acc.n++; acc.w += r.won;
}

const controlledPairProbes = probePairs.map((p, pi) => {
  const wr = (k) => { const v = probeByPiKind.get(`${pi}|${k}`); return v.w / v.n; };
  const wrAB = wr('AB'), wrA0 = wr('A0'), wr0B = wr('0B'), wr00 = wr('00');
  const interactionDelta = (wrAB - wrA0) - (wr0B - wr00);
  return {
    a: p.a, aName: p.aName, b: p.b, bName: p.bName,
    mcSynergyLift: p.synergyLift,
    mcZScore: p.zScore,
    controlledWrAB: r4(wrAB),
    controlledWrA0: r4(wrA0),
    controlledWr0B: r4(wr0B),
    controlledWr00: r4(wr00),
    controlledInteractionDelta: r4(interactionDelta),
  };
});

// =============================================================================
// PART 4C: Top Lineups & Archetypes vs All 5 Bosses & All 16 Endless Companies Heatmap (EXACT)
// =============================================================================
// Load Top Lineups from lineups_v60.json if Exp3 has run, else use diverse curated archetype teams + 3 presets
const lineupsPath = resolve(OUT_DIR, 'lineups_v60.json');
let heatmapTeams = [];
if (existsSync(lineupsPath)) {
  const linData = JSON.parse(readFileSync(lineupsPath, 'utf8'));
  // Pick top 3 overall + champion of each archetype + all 3 presets (deduped up to 15 teams)
  const seen = new Set();
  const addTeam = (label, tag, obj) => {
    const key = obj.formation.join(',');
    if (seen.has(key)) return;
    seen.add(key);
    heatmapTeams.push({ label, tag, formation: obj.formation, treasures: obj.treasures, scrolls: obj.scrolls });
  };
  for (const t of (linData.top20Lineups || []).slice(0, 5)) {
    addTeam(t.name, t.archetype, t);
  }
  for (const [arch, t] of Object.entries(linData.archetypeChampions || {})) {
    if (t) addTeam(t.name, arch, t);
  }
  for (const p of (linData.presetBenchmarks || [])) {
    addTeam(p.name, 'preset', p);
  }
  heatmapTeams = heatmapTeams.slice(0, 15);
} else {
  for (const p of template.presets) {
    heatmapTeams.push({ label: p.name, tag: 'preset', formation: p.formation, treasures: p.treasures, scrolls: p.deckScrolls });
  }
}

// Evaluate across 40 consecutive high-difficulty floors F46..F85!
// Note: F46..F85 covers all 5 Bosses exactly 8 times each AND all 16 Endless companies 2–3 times each!
// With 4 unseen seeds per floor => 160 battles per team (32 per Boss, 8–12 per Company)
const HM_FLOORS = Array.from({ length: 40 }, (_, i) => 46 + i);
const HM_SEEDS = [80111, 80233, 80369, 80513];
const BOSSES = ['boss_aobing', 'boss_niumowang', 'boss_lijing', 'boss_wenzhong', 'boss_luohou'];
const BOSS_NAMES = {
  boss_aobing: '敖丙(龙宫)',
  boss_niumowang: '牛魔王(焰山)',
  boss_lijing: '托塔李靖(天门)',
  boss_wenzhong: '闻仲(剑阵)',
  boss_luohou: '罗睺魔祖(太虚)',
};

// Map each floor to its exact bossId and companyName from the real engine
const floorMeta = {};
const companyOrder = [];
for (let f = 1; f <= 16; f++) {
  const st = engine.buildEndlessStage(f);
  companyOrder.push(st.tacticalTip.split(' · ')[0]);
}
for (const f of HM_FLOORS) {
  const st = engine.buildEndlessStage(f);
  const boss = st.enemies.find((e) => e.isBoss)?.deityId ?? BOSSES[(f - 1) % 5];
  const comp = st.tacticalTip.split(' · ')[0];
  floorMeta[f] = { boss, comp };
}

const hmTasks = [];
let htid = 0;
for (let ti = 0; ti < heatmapTeams.length; ti++) {
  const tm = heatmapTeams[ti];
  for (const floor of HM_FLOORS) {
    for (const seed of HM_SEEDS) {
      hmTasks.push({
        id: htid++,
        stageSpec: floor,
        saveSpec: {
          formation: tm.formation,
          treasures: tm.treasures,
          scrolls: tm.scrolls,
          heroLevel: 50,
          treasureLevel: 20,
          awakenedMode: 'all',
        },
        seed,
        policy: 'exact',
        meta: { ti, floor, boss: floorMeta[floor].boss, comp: floorMeta[floor].comp },
      });
    }
  }
}

console.log(`[Exp4-4C] Running ${hmTasks.length} EXACT Matchup Heatmap battles (${heatmapTeams.length} teams x 40 floors x 4 seeds)...`);
const tHm0 = performance.now();
const hmRes = await pool.evalBatch(hmTasks);
console.log(`[Exp4-4C] Done in ${r2((performance.now() - tHm0) / 1000)}s`);

const bossTotals = {};
const compTotals = {};
for (const b of BOSSES) bossTotals[b] = { n: 0, w: 0, r: 0, to: 0 };
for (const c of companyOrder) compTotals[c] = { n: 0, w: 0, r: 0, to: 0 };

const teamHeatmaps = heatmapTeams.map((tm, ti) => {
  const rows = hmRes.filter((r) => r.meta.ti === ti);
  const byBoss = {};
  const byComp = {};
  for (const b of BOSSES) byBoss[b] = { n: 0, w: 0, r: 0, to: 0 };
  for (const c of companyOrder) byComp[c] = { n: 0, w: 0, r: 0, to: 0 };

  let totW = 0, totR = 0;
  for (const r of rows) {
    totW += r.won; totR += r.rounds;
    const b = byBoss[r.meta.boss]; b.n++; b.w += r.won; b.r += r.rounds; b.to += r.timeout;
    const bt = bossTotals[r.meta.boss]; bt.n++; bt.w += r.won; bt.r += r.rounds; bt.to += r.timeout;
    const c = byComp[r.meta.comp]; c.n++; c.w += r.won; c.r += r.rounds; c.to += r.timeout;
    const ct = compTotals[r.meta.comp]; ct.n++; ct.w += r.won; ct.r += r.rounds; ct.to += r.timeout;
  }

  return {
    label: tm.label,
    tag: tm.tag,
    formation: tm.formation,
    treasures: tm.treasures,
    scrolls: tm.scrolls,
    overallWrF46to85: r4(totW / rows.length),
    overallAvgRounds: r2(totR / rows.length),
    vsBosses: Object.fromEntries(
      BOSSES.map((b) => [b, { name: BOSS_NAMES[b], n: byBoss[b].n, wr: r4(byBoss[b].w / byBoss[b].n), avgRounds: r2(byBoss[b].r / byBoss[b].n), timeoutRate: r4(byBoss[b].to / byBoss[b].n) }]),
    ),
    vsCompanies: Object.fromEntries(
      companyOrder.map((c) => [c, { n: byComp[c].n, wr: r4(byComp[c].w / byComp[c].n), avgRounds: r2(byComp[c].r / byComp[c].n), timeoutRate: r4(byComp[c].to / byComp[c].n) }]),
    ),
  };
});

const bossDifficultyRanking = BOSSES.map((b) => ({
  bossId: b,
  name: BOSS_NAMES[b],
  n: bossTotals[b].n,
  avgPlayerWr: r4(bossTotals[b].w / bossTotals[b].n),
  avgRounds: r2(bossTotals[b].r / bossTotals[b].n),
  timeoutRate: r4(bossTotals[b].to / bossTotals[b].n),
})).sort((a, b) => a.avgPlayerWr - b.avgPlayerWr);

const companyDifficultyRanking = companyOrder.map((c) => ({
  company: c,
  n: compTotals[c].n,
  avgPlayerWr: r4(compTotals[c].w / compTotals[c].n),
  avgRounds: r2(compTotals[c].r / compTotals[c].n),
  timeoutRate: r4(compTotals[c].to / compTotals[c].n),
})).sort((a, b) => a.avgPlayerWr - b.avgPlayerWr);

const totalNewExact = EXTRA_MC_COUNT + probeRes.length + hmRes.length;
const totalSec = (performance.now() - tStart) / 1000;

const output = {
  meta: {
    version: 'V6.0_baseline',
    experiment: 'exp4_matrix',
    policy: 'exact_simulateFullBattle_autoPlanner',
    workers: MAX_WORKERS,
    exactBattles: {
      newHighPressureMc: EXTRA_MC_COUNT,
      mergedExp1Mc: exp1McIncluded,
      totalMcForMatrix: combinedMc.count,
      controlledPairProbes: probeRes.length,
      matchupHeatmap: hmRes.length,
      totalNewThisScript: totalNewExact,
    },
    fastBattles: 0,
    runtimeSec: r2(totalSec),
    seeds: { extraMcSeed: EXTRA_MC_SEED, probeSeeds: PROBE_SEEDS, heatmapSeeds: HM_SEEDS },
    pairSampleCoverage: { totalPairs: pairEntries.length, minN: minPairN, maxN: maxPairN },
    reproduceCmd: 'node scripts/v61_sim/exp4_matrix.mjs',
  },
  synergyMatrix: {
    heroOrder: HERO_IDS,
    baselineWr: r4(baseWr),
    heroMarginalWr: Object.fromEntries(HERO_IDS.map((id) => [id, r4(heroWrMap[id])])),
    top30PositivePairs: pairEntries.slice(0, 30),
    bottom20AntiSynergyPairs: pairEntries.slice(-20).reverse(),
    controlledPairProbes,
    fullLiftMatrix: matrixLinearLift,
    fullPairWrMatrix: matrixPairWr,
    fullCountMatrix: matrixCounts,
  },
  matchupHeatmap: {
    floorsTested: HM_FLOORS,
    bossDifficultyRanking,
    companyDifficultyRanking,
    teams: teamHeatmaps,
  },
};

const outPath = resolve(OUT_DIR, 'matrix_v60.json');
writeFileSync(outPath, JSON.stringify(output, null, 2));
console.log(`[Exp4] COMPLETE! ${totalNewExact} new EXACT battles (${combinedMc.count} total MC for matrix) in ${r2(totalSec)}s -> ${outPath}`);

console.log('\n=== TOP 12 SYNERGY PAIRS (52k EXACT MC) ===');
for (const p of pairEntries.slice(0, 12)) {
  console.log(`${p.aName}+${p.bName} (${p.a}+${p.b}) | n=${p.n} | WR=${(p.pairWr*100).toFixed(1)}% vs Exp=${(p.expectedWrLogit*100).toFixed(1)}% | Lift=+${(p.synergyLift*100).toFixed(2)}% (z=${p.zScore}) | ${p.sameFaction ?? '-'} | ${p.elements}`);
}
console.log('\n=== BOSS DIFFICULTY (F46-85) ===');
for (const b of bossDifficultyRanking) {
  console.log(`${b.name.padEnd(16)} | PlayerWR=${(b.avgPlayerWr*100).toFixed(1)}% | AvgRounds=${b.avgRounds} | Timeout=${(b.timeoutRate*100).toFixed(1)}%`);
}
console.log('\n=== HARDEST 5 ENDLESS COMPANIES (F46-85) ===');
for (const c of companyDifficultyRanking.slice(0, 5)) {
  console.log(`${c.company.padEnd(8)} | PlayerWR=${(c.avgPlayerWr*100).toFixed(1)}% | AvgRounds=${c.avgRounds} | Timeout=${(c.timeoutRate*100).toFixed(1)}%`);
}

await pool.close();
