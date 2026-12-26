import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildEngineBundle } from './build_engine.mjs';
import { SimWorkerPool, MAX_WORKERS } from './pool.mjs';
import { AWAKEN_MIN_LEVEL, resolveStage, r2, r4, wilsonCI } from './helpers.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..');
const RECOMMENDER_BUNDLE = resolve(__dirname, '.bundle', 'recommender.mjs');
const OUTPUT_PATH = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v61_final', 'recommender_eval_v61.json');

async function buildRecommenderBundle() {
  const t0 = performance.now();
  mkdirSync(dirname(RECOMMENDER_BUNDLE), { recursive: true });
  await build({
    entryPoints: [resolve(REPO_ROOT, 'src', 'engine', 'campaignPlan.ts')],
    outfile: RECOMMENDER_BUNDLE,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    sourcemap: false,
    logLevel: 'silent',
  });
  return Math.round((performance.now() - t0) * 10) / 10;
}

/** Exact copy of V6.0 Legacy suggestFormation(s, st) before V6.1 upgrade. */
function legacySuggestFormationV60(engine, s, st) {
  const pool = Object.values(s.roster)
    .map((o) => ({
      id: o.id,
      power: engine.deityPower(o).total,
      stats: engine.computeDeityStats(o),
      role: engine.DEITIES[o.id].role,
    }))
    .sort((a, b) => b.power - a.power);

  const formation = Array(engine.MAX_HEROES).fill(null);
  const tankScore = (v) => v.stats.hp + v.stats.def * 6 + (v.role === 'tank' ? v.stats.hp * 0.36 : 0);
  const front = pool
    .filter((v) => v.role === 'tank' || v.role === 'warrior')
    .sort((a, b) => tankScore(b) - tankScore(a))
    .slice(0, 2);
  const support = pool.find((v) => v.role === 'support');
  const back = support ? [support] : [];
  for (const u of pool) {
    if (front.length + back.length === engine.MAX_HEROES) break;
    if (!front.includes(u) && !back.includes(u)) back.push(u);
  }
  while (back.length > 3 || (front.length === 0 && back.length > 0)) {
    const pick = back.slice().sort((a, b) => tankScore(b) - tankScore(a))[0];
    front.push(pick);
    back.splice(back.indexOf(pick), 1);
  }
  const pressure = [0, 0, 0];
  for (const e of st.enemies) {
    pressure[e.slot % 3] += (e.isBoss ? 2 : 1) * engine.DEITIES[e.deityId].baseStats.atk * (e.atkMult ?? 1);
  }
  const lanes = [1, 0, 2].sort((a, b) => pressure[b] - pressure[a]);
  front.forEach((u, i) => {
    formation[lanes[i]] = u.id;
  });
  back.forEach((u, i) => {
    formation[lanes[i] + 3] = u.id;
  });
  return formation;
}

/**
 * V6.0 Legacy full lineup baseline:
 * - Heroes: exact V6.0 suggestFormation(s, st)
 * - Treasures & Scrolls: V6.0 had no relic/scroll recommender, so players sorted by V6.0 panel power
 *   (treasurePower & cardPower tactic score), capped at 4 owned relics / 4 unlocked scrolls.
 */
function legacyRecommendV60(engine, s, st) {
  const formation = legacySuggestFormationV60(engine, s, st);
  const relics = Object.values(s.treasures)
    .sort((a, b) => engine.treasurePower(b).total - engine.treasurePower(a).total)
    .slice(0, engine.MAX_RELICS)
    .map((o) => o.id);
  const equippedTreasures = Array.from({ length: engine.MAX_RELICS }, (_, i) => relics[i] ?? null);
  const deckScrolls = [...s.unlockedScrolls]
    .sort((a, b) => engine.cardPower(s, 'scroll', b).tactic - engine.cardPower(s, 'scroll', a).tactic)
    .slice(0, engine.MAX_SCROLLS);
  return { formation, equippedTreasures, deckScrolls };
}

function makePartialSave(engine, spec) {
  const roster = {};
  for (const id of spec.ownedHeroes) {
    const lv = spec.customHeroLevels?.[id] ?? spec.heroLevel;
    const rank = engine.growthRank('deity', lv);
    let awakened = false;
    if (spec.awakenedMode === 'all') awakened = true;
    else if (spec.awakenedMode === 'eligible') {
      const req = AWAKEN_MIN_LEVEL[engine.ASCENSIONS[id]?.rank ?? 'prism'];
      awakened = lv >= req;
    }
    roster[id] = { id, level: lv, realm: rank - 1, stars: rank, skillLv: rank, awakened };
  }

  const treasures = {};
  const tRank = engine.growthRank('treasure', spec.treasureLevel);
  for (const tid of spec.ownedTreasures) {
    treasures[tid] = { id: tid, level: spec.treasureLevel, refine: tRank };
  }

  const initForm = Array.from({ length: 6 }, (_, i) => spec.ownedHeroes[i] ?? null);
  const initRelics = Array.from({ length: 4 }, (_, i) => spec.ownedTreasures[i] ?? null);

  return {
    version: 5,
    slotIndex: 0,
    updatedAt: 0,
    playerName: spec.id,
    gold: 10000,
    jade: 1000,
    daoSource: 0,
    freePacks: { bronze: 0, epic: 0, primordial: 0 },
    freeTreasurePacks: { postnatal: 0, innate: 0, chaos_vault: 0 },
    pityEpic: 0,
    pityLegend: 0,
    treasurePitySupreme: 0,
    treasurePityChaos: 0,
    roster,
    formation: initForm,
    treasures,
    equippedTreasures: initRelics,
    unlockedScrolls: [...spec.unlockedScrolls],
    deckScrolls: spec.unlockedScrolls.slice(0, 4),
    presets: [],
    clearedStages: [],
    claimedRewards: [],
    endlessFloor: 1,
    totalPulls: 0,
    totalTreasurePulls: 0,
    totalBattles: 0,
    totalWins: 0,
    starterGranted: true,
  };
}

function buildProfiles(engine) {
  const allHeroes = [...engine.PLAYABLE_DEITY_IDS];
  const nonOriginHeroes = allHeroes.filter((id) => engine.ASCENSIONS[id]?.rank !== 'origin');
  const allTreasures = [...engine.ALL_TREASURE_IDS];
  const nonChaosTreasures = allTreasures.filter((id) => engine.TREASURES[id].tier !== 'chaos');
  const allScrolls = [...engine.ALL_SCROLL_IDS];

  const scrollsUpTo = (allowedSources) =>
    allScrolls.filter((id) => allowedSources.includes(engine.SECRET_SCROLLS[id].unlockSource));

  return [
    {
      id: 'fresh_early',
      label: '新档前期 (Lv10 · 6将4+宝)',
      heroLevel: 10,
      treasureLevel: 5,
      awakenedMode: 'none',
      ownedHeroes: ['nezha', 'zhu_bajie', 'yang_jian', 'baize', 'yunxiao', 'sun_wukong'],
      ownedTreasures: ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus', 'xuanyuan_sword', 'yu_jing_bottle', 'jin_jiao_scissors'],
      unlockedScrolls: scrollsUpTo(['starter', 'stage:1-2', 'stage:1-3', 'stage:2-1']),
      stages: ['2-3', '3-1'],
      seedsPerStage: 30,
    },
    {
      id: 'mid_campaign',
      label: '战役中期 (Lv22 · 12将未证道)',
      heroLevel: 22,
      treasureLevel: 10,
      awakenedMode: 'none',
      ownedHeroes: [
        'nezha', 'zhu_bajie', 'yang_jian', 'baize', 'yunxiao', 'sun_wukong',
        'ao_bing', 'hong_haier', 'zhao_gongming', 'leizhenzi', 'sha_wujing', 'jiang_ziya',
      ],
      ownedTreasures: [
        'fantian_yin', 'dinghai_pearls', 'merit_golden_lotus', 'xuanyuan_sword',
        'yu_jing_bottle', 'zi_jin_gourd', 'qian_kun_ding', 'taiji_scroll',
      ],
      unlockedScrolls: scrollsUpTo(['starter', 'stage:1-2', 'stage:1-3', 'stage:2-1', 'stage:2-3', 'stage:3-1']),
      stages: ['4-2', '4-3', '5-2'],
      seedsPerStage: 30,
    },
    {
      id: 'late_campaign',
      label: '战役终章 (Lv33 · 16将4神品证道)',
      heroLevel: 33,
      treasureLevel: 14,
      awakenedMode: 'eligible',
      ownedHeroes: [
        'jiang_ziya', 'leizhenzi', 'zhu_bajie', 'sha_wujing', // 4 Gold awakened at Lv33!
        'hong_haier', 'zhao_gongming', 'wen_zhong', 'nezha',
        'sun_wukong', 'yang_jian', 'baize', 'yunxiao',
        'niu_mowang', 'guanyin', 'tongtian', 'nuwa',
      ],
      ownedTreasures: [
        'fantian_yin', 'dinghai_pearls', 'merit_golden_lotus', 'xuanyuan_sword',
        'zi_jin_gourd', 'qian_kun_ding', 'taiji_scroll', 'zhuxian_sword_map',
        'ba_jiao_fan', 'luo_shu_hetu', 'pangu_banner', 'hongmeng_ruler',
      ],
      unlockedScrolls: scrollsUpTo([
        'starter', 'stage:1-2', 'stage:1-3', 'stage:2-1', 'stage:2-3',
        'stage:3-1', 'stage:3-2', 'stage:3-3', 'stage:4-1', 'stage:4-2', 'stage:4-3',
      ]),
      stages: ['5-3', 1, 3, 5],
      seedsPerStage: 30,
    },
    {
      id: 'endless_mid_lv42',
      label: '无尽中层 (Lv42 · 20将部分证道)',
      heroLevel: 42,
      treasureLevel: 17,
      awakenedMode: 'eligible',
      ownedHeroes: [
        'hong_haier', 'wen_zhong', 'zhao_gongming', 'tieshan', 'yunxiao', 'baize',
        'niu_mowang', 'guanyin', 'tang_sanzang', 'xingtian', 'hou_yi',
        'jiang_ziya', 'leizhenzi', 'zhu_bajie', 'sha_wujing', 'ao_bing',
        'tongtian', 'fuxi', 'nuwa', 'pangu',
      ],
      ownedTreasures: [
        'jade_disc_fate', 'annihilation_mill', 'hongmeng_ruler', 'chaos_bell',
        'qian_kun_ding', 'zhuxian_sword_map', 'taiji_scroll', 'merit_golden_lotus',
        'shi_shen_spear', 'pangu_banner', 'xuanyuan_sword', 'dinghai_pearls',
        'ba_jiao_fan', 'luo_shu_hetu', 'zi_jin_gourd', 'fantian_yin',
      ],
      unlockedScrolls: allScrolls,
      stages: [15, 20, 25, 30],
      seedsPerStage: 30,
    },
    {
      id: 'budget_no_origin',
      label: '零太初平民满级 (Lv50 · 20非太初将 · 无混沌宝)',
      heroLevel: 50,
      treasureLevel: 20,
      awakenedMode: 'all',
      ownedHeroes: nonOriginHeroes,
      ownedTreasures: nonChaosTreasures,
      unlockedScrolls: allScrolls,
      stages: [35, 45, 55, 65],
      seedsPerStage: 30,
    },
    {
      id: 'unbalanced_power_trap',
      label: '高战虚胖陷阱档 (Lv48-50 混养测试)',
      heroLevel: 50,
      treasureLevel: 20,
      awakenedMode: 'all',
      ownedHeroes: [
        'nuwa', 'guanyin', 'tang_sanzang', 'sha_wujing', 'zhu_bajie', 'ao_bing',
        'xingtian', 'sun_wukong', 'yang_jian', 'hou_yi',
        'hong_haier', 'tongtian', 'zhao_gongming', 'wen_zhong', 'fuxi', 'laojun', 'nezha', 'baize',
      ],
      customHeroLevels: {
        // High-panel-power trap units at Lv50 vs top-synergy units at Lv48-49
        sun_wukong: 50,
        yang_jian: 50,
        nuwa: 50,
        guanyin: 50,
        tang_sanzang: 50,
        sha_wujing: 50,
        zhu_bajie: 50,
        ao_bing: 50,
        xingtian: 50,
        hou_yi: 50,
        hong_haier: 49,
        tongtian: 49,
        zhao_gongming: 49,
        wen_zhong: 49,
        fuxi: 48,
        laojun: 49,
        nezha: 49,
        baize: 48,
      },
      ownedTreasures: [
        'hongmeng_ruler', 'taiji_scroll', 'merit_golden_lotus', 'ren_shen_branch',
        'yu_jing_bottle', 'pangu_banner', 'jade_disc_fate', 'annihilation_mill',
        'zhuxian_sword_map', 'qian_kun_ding', 'dinghai_pearls', 'zi_jin_gourd',
      ],
      unlockedScrolls: allScrolls,
      stages: [40, 50, 60],
      seedsPerStage: 30,
    },
    {
      id: 'endgame_full_push',
      label: '满图鉴冲层 (Lv50 全26将 · 全24宝 · 全18卷)',
      heroLevel: 50,
      treasureLevel: 20,
      awakenedMode: 'all',
      ownedHeroes: allHeroes,
      ownedTreasures: allTreasures,
      unlockedScrolls: allScrolls,
      stages: [50, 60, 70, 80, 90, 100],
      seedsPerStage: 36,
    },
    {
      id: 'endless_counter_stress',
      label: '无尽高压五大棘手敌军专测 (F58–F83)',
      heroLevel: 50,
      treasureLevel: 20,
      awakenedMode: 'all',
      ownedHeroes: allHeroes,
      ownedTreasures: allTreasures,
      unlockedScrolls: allScrolls,
      // 慈航渡厄(58,74), 西行护法(61,77), 沧海引雷(65,81), 两仪玄甲(67,83), 补天灵契(70)
      stages: [58, 61, 65, 67, 70, 74, 77, 81, 83],
      seedsPerStage: 32,
    },
  ];
}

function measureLatency(recommendLineups, fullSave, stages) {
  // Warmup
  for (let i = 0; i < 30; i++) {
    recommendLineups(fullSave, stages[i % stages.length], 'best_owned');
    recommendLineups(fullSave, stages[i % stages.length], 'stage_counter');
    recommendLineups(fullSave, stages[i % stages.length], 'meta_top');
  }

  const out = {};
  for (const mode of ['best_owned', 'stage_counter', 'meta_top']) {
    const times = [];
    const N = 1000;
    const tAll0 = performance.now();
    for (let i = 0; i < N; i++) {
      const st = stages[i % stages.length];
      const t0 = performance.now();
      recommendLineups(fullSave, st, mode);
      times.push(performance.now() - t0);
    }
    const totalMs = performance.now() - tAll0;
    times.sort((a, b) => a - b);
    out[mode] = {
      calls: N,
      avgMs: r4(totalMs / N),
      p50Ms: r4(times[Math.floor(N * 0.5)]),
      p95Ms: r4(times[Math.floor(N * 0.95)]),
      maxMs: r4(times[N - 1]),
    };
  }
  return out;
}

async function main() {
  const wallStart = performance.now();
  const engBuild = await buildEngineBundle();
  const recBuildMs = await buildRecommenderBundle();
  console.log(`Built engine (${engBuild.ms}ms) and recommender (${recBuildMs}ms) bundles.`);

  const engine = await import(pathToFileURL(engBuild.bundlePath).href);
  const recommender = await import(pathToFileURL(RECOMMENDER_BUNDLE).href);
  const { recommendLineups } = recommender;

  const profiles = buildProfiles(engine);

  // Measure 1,000-call compute latency on full endgame save
  const fullProfile = profiles.find((p) => p.id === 'endgame_full_push');
  const fullSave = makePartialSave(engine, fullProfile);
  const latStages = [
    resolveStage(engine, '3-3'),
    resolveStage(engine, '4-3'),
    resolveStage(engine, '5-3'),
    resolveStage(engine, 50),
    resolveStage(engine, 70),
    resolveStage(engine, 90),
  ];
  const latency = measureLatency(recommendLineups, fullSave, latStages);
  console.log('Latency (1,000 calls on full 26-hero/24-relic/18-scroll save):', latency);

  // Build all exact simulation tasks
  const tasks = [];
  const sampleLineups = {};
  let nextTaskId = 1;

  for (const prof of profiles) {
    const partialSave = makePartialSave(engine, prof);
    sampleLineups[prof.id] = {};

    for (const stageSpec of prof.stages) {
      const st = resolveStage(engine, stageSpec);
      const stageKey = String(stageSpec);

      const v60 = legacyRecommendV60(engine, partialSave, st);
      const v61Best = recommendLineups(partialSave, st, 'best_owned')[0].playable;
      const v61Counter = recommendLineups(partialSave, st, 'stage_counter')[0].playable;

      if (!sampleLineups[prof.id].stage) {
        sampleLineups[prof.id] = {
          stage: st.id,
          stageName: st.name,
          v60_legacy: v60,
          v61_best_owned: v61Best,
          v61_stage_counter: v61Counter,
        };
      }

      const methods = [
        ['v60_legacy', v60],
        ['v61_best_owned', v61Best],
        ['v61_stage_counter', v61Counter],
      ];

      for (const [method, loadout] of methods) {
        for (let sIdx = 0; sIdx < prof.seedsPerStage; sIdx++) {
          // Paired seeds across V6.0 and V6.1 on the same profile+stage for low-variance A/B comparison!
          const seed = 202606100 + prof.stages.indexOf(stageSpec) * 10000 + sIdx * 97 + profiles.indexOf(prof) * 100000;
          tasks.push({
            id: nextTaskId++,
            stageSpec,
            seed,
            policy: 'exact',
            saveSpec: {
              formation: loadout.formation,
              treasures: loadout.equippedTreasures,
              scrolls: loadout.deckScrolls,
              heroLevel: prof.heroLevel,
              treasureLevel: prof.treasureLevel,
              awakenedMode: prof.awakenedMode,
              customHeroLevels: prof.customHeroLevels ?? null,
            },
            meta: {
              profileId: prof.id,
              stageKey,
              stageName: st.name,
              company: st.chapter === 6 ? st.tacticalTip.split(' · ')[0] : null,
              method,
            },
          });
        }
      }
    }
  }

  console.log(`Dispatching ${tasks.length} exact simulateFullBattle A/B battles across ${MAX_WORKERS} workers...`);
  const pool = new SimWorkerPool(engBuild.bundlePath, MAX_WORKERS);
  let results;
  try {
    results = await pool.evalBatch(tasks);
  } finally {
    await pool.close();
  }

  // Aggregate results by profile -> method and overall
  const emptyAcc = () => ({ n: 0, wins: 0, rounds: 0, aliveSum: 0, hpPctSum: 0, timeouts: 0 });
  const finalize = (acc) => {
    const ci = wilsonCI(acc.wins, acc.n);
    return {
      n: acc.n,
      wins: acc.wins,
      wr: ci.p,
      ciLo: ci.lo,
      ciHi: ci.hi,
      avgRounds: acc.n ? r2(acc.rounds / acc.n) : 0,
      avgAlive: acc.n ? r2(acc.aliveSum / acc.n) : 0,
      avgHpPct: acc.n ? r2(acc.hpPctSum / acc.n) : 0,
      timeoutRate: acc.n ? r4(acc.timeouts / acc.n) : 0,
    };
  };

  const overallAcc = {
    v60_legacy: emptyAcc(),
    v61_best_owned: emptyAcc(),
    v61_stage_counter: emptyAcc(),
  };

  const byProfileAcc = {};
  const byStageAcc = {};

  for (const r of results) {
    const { profileId, stageKey, stageName, company, method } = r.meta;
    if (!byProfileAcc[profileId]) {
      byProfileAcc[profileId] = {
        v60_legacy: emptyAcc(),
        v61_best_owned: emptyAcc(),
        v61_stage_counter: emptyAcc(),
      };
    }
    const sk = `${profileId}::${stageKey}`;
    if (!byStageAcc[sk]) {
      byStageAcc[sk] = {
        profileId,
        stageKey,
        stageName,
        company,
        v60_legacy: emptyAcc(),
        v61_best_owned: emptyAcc(),
        v61_stage_counter: emptyAcc(),
      };
    }
    for (const acc of [overallAcc[method], byProfileAcc[profileId][method], byStageAcc[sk][method]]) {
      acc.n += 1;
      acc.wins += r.won;
      acc.rounds += r.rounds;
      acc.aliveSum += r.aliveCount;
      acc.hpPctSum += r.avgHpPct;
      acc.timeouts += r.timeout;
    }
  }

  const profileSummaries = profiles.map((prof) => {
    const pAcc = byProfileAcc[prof.id];
    const v60 = finalize(pAcc.v60_legacy);
    const v61Best = finalize(pAcc.v61_best_owned);
    const v61Counter = finalize(pAcc.v61_stage_counter);
    return {
      id: prof.id,
      label: prof.label,
      stages: prof.stages,
      seedsPerStage: prof.seedsPerStage,
      v60_legacy: v60,
      v61_best_owned: v61Best,
      v61_stage_counter: v61Counter,
      deltaBestVsV60: r4(v61Best.wr - v60.wr),
      deltaCounterVsV60: r4(v61Counter.wr - v60.wr),
      sampleLineups: sampleLineups[prof.id],
    };
  });

  const stageBreakdown = Object.values(byStageAcc).map((s) => {
    const v60 = finalize(s.v60_legacy);
    const v61Best = finalize(s.v61_best_owned);
    const v61Counter = finalize(s.v61_stage_counter);
    return {
      profileId: s.profileId,
      stage: s.stageKey,
      stageName: s.stageName,
      company: s.company,
      v60_wr: v60.wr,
      v61_best_wr: v61Best.wr,
      v61_counter_wr: v61Counter.wr,
      deltaBest: r4(v61Best.wr - v60.wr),
      deltaCounter: r4(v61Counter.wr - v60.wr),
      v60_timeout: v60.timeoutRate,
      v61_best_timeout: v61Best.timeoutRate,
      v61_counter_timeout: v61Counter.timeoutRate,
    };
  });

  const overallV60 = finalize(overallAcc.v60_legacy);
  const overallV61Best = finalize(overallAcc.v61_best_owned);
  const overallV61Counter = finalize(overallAcc.v61_stage_counter);

  const report = {
    meta: {
      experiment: 'exp6_recommender_ab_eval_v61',
      totalBattles: results.length,
      battlesPerMethod: overallV60.n,
      workers: MAX_WORKERS,
      wallSec: r2((performance.now() - wallStart) / 1000),
      generatedAt: new Date().toISOString(),
    },
    latencyMs: latency,
    overall: {
      v60_legacy: overallV60,
      v61_best_owned: overallV61Best,
      v61_stage_counter: overallV61Counter,
      deltaBestVsV60: r4(overallV61Best.wr - overallV60.wr),
      deltaCounterVsV60: r4(overallV61Counter.wr - overallV60.wr),
    },
    profiles: profileSummaries,
    stageBreakdown,
  };

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, JSON.stringify(report, null, 2), 'utf8');

  console.log('\n=== V6.0 Legacy vs V6.1 Empirical Recommender A/B Summary ===');
  console.log(
    `OVERALL (${overallV60.n} paired battles/method): V6.0=${(overallV60.wr * 100).toFixed(1)}% | V6.1 best_owned=${(overallV61Best.wr * 100).toFixed(1)}% (${report.overall.deltaBestVsV60 >= 0 ? '+' : ''}${(report.overall.deltaBestVsV60 * 100).toFixed(1)}pp) | V6.1 stage_counter=${(overallV61Counter.wr * 100).toFixed(1)}% (${report.overall.deltaCounterVsV60 >= 0 ? '+' : ''}${(report.overall.deltaCounterVsV60 * 100).toFixed(1)}pp)`,
  );
  for (const p of profileSummaries) {
    console.log(
      `- ${p.id.padEnd(23)} V6.0=${(p.v60_legacy.wr * 100).toFixed(1).padStart(5)}% | best=${(p.v61_best_owned.wr * 100).toFixed(1).padStart(5)}% (${p.deltaBestVsV60 >= 0 ? '+' : ''}${(p.deltaBestVsV60 * 100).toFixed(1)}pp) | counter=${(p.v61_stage_counter.wr * 100).toFixed(1).padStart(5)}% (${p.deltaCounterVsV60 >= 0 ? '+' : ''}${(p.deltaCounterVsV60 * 100).toFixed(1)}pp) | to: ${(p.v60_legacy.timeoutRate * 100).toFixed(1)}%->${(p.v61_best_owned.timeoutRate * 100).toFixed(1)}%`,
    );
  }
  console.log(`Saved full report -> ${OUTPUT_PATH} (${report.meta.wallSec}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
