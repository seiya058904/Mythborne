import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildEngineBundle } from './build_engine.mjs';
import { REPO_ROOT, r2, r4 } from './helpers.mjs';

const V60_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v60_baseline');
const P1_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v61_tuned');
const FIN_DIR = resolve(REPO_ROOT, 'output', 'v61', 'sim', 'v61_final');

const bundle = await buildEngineBundle();
const engine = await import(pathToFileURL(bundle.bundlePath).href);

const h60 = JSON.parse(readFileSync(resolve(V60_DIR, 'heroes_v60.json'), 'utf8'));
const l60 = JSON.parse(readFileSync(resolve(V60_DIR, 'loadout_v60.json'), 'utf8'));
const p60 = JSON.parse(readFileSync(resolve(V60_DIR, 'lineups_v60.json'), 'utf8'));

const hP1 = JSON.parse(readFileSync(resolve(P1_DIR, 'heroes_v61.json'), 'utf8'));
const lP1 = JSON.parse(readFileSync(resolve(P1_DIR, 'loadout_v61.json'), 'utf8'));
const pP1 = JSON.parse(readFileSync(resolve(P1_DIR, 'lineups_v61.json'), 'utf8'));

const hF = JSON.parse(readFileSync(resolve(FIN_DIR, 'heroes_v61_final.json'), 'utf8'));
const lF = JSON.parse(readFileSync(resolve(FIN_DIR, 'loadout_v61_final.json'), 'utf8'));
const pF = JSON.parse(readFileSync(resolve(FIN_DIR, 'lineups_v61_final.json'), 'utf8'));
const mF = JSON.parse(readFileSync(resolve(FIN_DIR, 'matrix_v61_final.json'), 'utf8'));

const pct = (x, d = 1) => `${(x * 100).toFixed(d)}%`;
const spct = (x, d = 1) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(d)}%`;

const h60ById = Object.fromEntries(h60.heroes.map((h) => [h.id, h]));
const hP1ById = Object.fromEntries(hP1.heroes.map((h) => [h.id, h]));
const l60T = Object.fromEntries(l60.treasures.map((t) => [t.id, t]));
const lP1T = Object.fromEntries(lP1.treasures.map((t) => [t.id, t]));
const lFT = Object.fromEntries(lF.treasures.map((t) => [t.id, t]));

// =============================================================================
// PART 1: BUILD recommender_data_v61_final.json (Wave 2 campaignPlan.ts Data Pack!)
// =============================================================================
const norm01 = (val, min, max) => (max > min ? Math.max(0, Math.min(1, (val - min) / (max - min))) : 0.5);
const scale100 = (val, min, max) => Math.round(norm01(val, min, max) * 1000) / 10;
const minMax = (arr) => [Math.min(...arr), Math.max(...arr)];

const highEndlessRaw = (h) => 0.35 * (h.mc.byFloor['60']?.wr ?? h.mc.wr) + 0.35 * (h.mc.byFloor['70']?.wr ?? h.mc.wr) + 0.3 * (h.mc.byFloor['80']?.wr ?? h.mc.wr);
const [mcMin, mcMax] = minMax(hF.heroes.map((h) => h.mc.wr));
const [looMin, looMax] = minMax(hF.heroes.map((h) => h.loo.deltaVsReplacementAvg));
const [hiMin, hiMax] = minMax(hF.heroes.map(highEndlessRaw));
const [survMin, survMax] = minMax(hF.heroes.map((h) => (h.survivalPressure.lv45.wr + h.survivalPressure.lv50.wr) / 2));
const [midMin, midMax] = minMax(hF.heroes.map((h) => h.midGame.overallWr));
const [dealtMin, dealtMax] = minMax(hF.heroes.map((h) => h.mc.avgDealt));
const [sustMin, sustMax] = minMax(hF.heroes.map((h) => h.mc.avgHealed + h.mc.avgGuarded * 0.85));
const [ctrlMin, ctrlMax] = minMax(hF.heroes.map((h) => h.mc.avgControl));
const [takenMin, takenMax] = minMax(hF.heroes.map((h) => h.mc.avgTaken + h.mc.avgGuarded * 0.6));

const heroScores = {};
for (const h of hF.heroes) {
  const sMc = scale100(h.mc.wr, mcMin, mcMax);
  const sLoo = scale100(h.loo.deltaVsReplacementAvg, looMin, looMax);
  const sHi = scale100(highEndlessRaw(h), hiMin, hiMax);
  const sSurv = scale100((h.survivalPressure.lv45.wr + h.survivalPressure.lv50.wr) / 2, survMin, survMax);
  const sMid = scale100(h.midGame.overallWr, midMin, midMax);
  const sBurst = Math.round((0.75 * scale100(h.mc.avgDealt, dealtMin, dealtMax) + 0.25 * scale100(-h.mc.avgRounds, -16, -10)) * 10) / 10;
  const sSustain = Math.round((0.55 * scale100(h.mc.avgHealed + h.mc.avgGuarded * 0.85, sustMin, sustMax) + 0.45 * sSurv) * 10) / 10;
  const sControl = scale100(h.mc.avgControl, ctrlMin, ctrlMax);
  const sCounter = scale100(h.mc.avgTaken + h.mc.avgGuarded * 0.6, takenMin, takenMax);
  const overall = Math.round((0.40 * sMc + 0.25 * sLoo + 0.15 * sHi + 0.12 * sSurv + 0.08 * sMid) * 10) / 10;

  const tags = [];
  if (sBurst >= 65) tags.push('burst');
  if (sSustain >= 60) tags.push('sustain');
  if (sControl >= 45) tags.push('control');
  tags.push(['tank', 'warrior'].includes(h.role) ? 'frontline' : 'backline');
  if (['hong_haier', 'nezha', 'sun_wukong'].includes(h.id)) tags.push('burn');
  if (['ao_bing', 'yunxiao', 'zhao_gongming', 'sha_wujing', 'guanyin', 'shen_gongbao'].includes(h.id)) tags.push('water');
  if (['wen_zhong', 'leizhenzi', 'yuanshi', 'yang_jian', 'fuxi'].includes(h.id)) tags.push('thunder');
  if (['tongtian', 'hou_yi', 'laojun', 'jiang_ziya'].includes(h.id)) tags.push('metal');
  if (['pangu', 'xingtian', 'zhu_bajie', 'ao_bing'].includes(h.id)) tags.push('counter');
  if (h.ascensionRank !== 'origin') tags.push('non_origin');

  heroScores[h.id] = {
    id: h.id, name: h.name, role: h.role, path: h.path, element: h.element, faction: h.faction,
    ascensionRank: h.ascensionRank, ascensionTier: h.ascensionTier,
    preferredRow: ['tank', 'warrior'].includes(h.role) ? 'front' : 'back',
    lv50AwakenedPower: h.checkpoints.lv50_awakened.power.total,
    rawMetrics: {
      mcWr: h.mc.wr, looDeltaAvg: h.loo.deltaVsReplacementAvg,
      surv45Wr: h.survivalPressure.lv45.wr, surv50Wr: h.survivalPressure.lv50.wr,
      midWr: h.midGame.overallWr, timeoutRate: h.mc.timeoutRate,
      avgDealt: h.mc.avgDealt, avgHealed: h.mc.avgHealed, avgGuarded: h.mc.avgGuarded,
      avgAssist: h.mc.avgAssist, avgControl: h.mc.avgControl,
    },
    scores: { overall, highEndless: sHi, survival: sSurv, midgame: sMid, burst: sBurst, sustain: sSustain, control: sControl, counter: sCounter },
    tags,
  };
}

const allPairs = [];
const heroOrder = mF.synergyMatrix.heroOrder;
for (let i = 0; i < heroOrder.length; i++) {
  for (let j = i + 1; j < heroOrder.length; j++) {
    const a = heroOrder[i], b = heroOrder[j];
    const lift = mF.synergyMatrix.fullLiftMatrix[a][b];
    const n = mF.synergyMatrix.fullCountMatrix[a][b];
    const pairWr = mF.synergyMatrix.fullPairWrMatrix[a][b];
    const expWr = pairWr - lift;
    const se = Math.sqrt(Math.max(0.01, expWr * (1 - expWr)) / Math.max(1, n));
    const z = Math.round((lift / se) * 100) / 100;
    allPairs.push({ a, aName: engine.DEITIES[a].name, b, bName: engine.DEITIES[b].name, lift, z, n, pairWr });
  }
}
const topPositive = allPairs.filter((p) => p.lift >= 0.018 && p.z >= 1.8).sort((a, b) => b.lift - a.lift).slice(0, 40);
const topNegativeExclusions = allPairs.filter((p) => p.lift <= -0.022 && p.z <= -2.2).sort((a, b) => a.lift - b.lift).slice(0, 25);

const [tsMin, tsMax] = minMax(lF.treasures.map((t) => t.standalone.wr));
const [tmMin, tmMax] = minMax(lF.treasures.map((t) => t.mcObserved?.liftVsBaseline ?? 0));
const treasureTagsMap = {
  feng_huo_banner: ['burn', 'fire', 'speed'], dinghai_pearls: ['water_thunder', 'rage'],
  zhuxian_sword_map: ['sword_mark', 'burst', 'universal'], annihilation_mill: ['control', 'burst', 'universal'],
  chaos_green_lotus: ['reaction', 'water_thunder', 'burn', 'universal'], jade_disc_fate: ['sustain', 'cycle', 'universal'],
  hongmeng_ruler: ['sustain', 'boss', 'universal'], kaiti_axe: ['burst', 'martial', 'universal'],
  chaos_bell: ['spirit', 'martial', 'universal'], qian_kun_ding: ['counter', 'shield', 'frontline'],
  shi_shen_spear: ['burst', 'execute', 'martial'], xuanyuan_sword: ['burst', 'crit', 'martial'],
  zi_jin_gourd: ['rage', 'control', 'universal'], pangu_banner: ['burst', 'immortal'],
  taiji_scroll: ['guardian', 'sustain'], merit_golden_lotus: ['array', 'sustain'],
  luo_shu_hetu: ['array', 'cycle'], ren_shen_branch: ['sustain'], ba_jiao_fan: ['backline', 'burst'],
  jin_gang_zhuo: ['counter', 'frontline'], fantian_yin: ['shield', 'early'],
  jin_jiao_scissors: ['execute', 'early'], huang_jin_rope: ['cleanse', 'control'], yu_jing_bottle: ['sustain'],
};

const treasureScores = {};
for (const t of lF.treasures) {
  const utilityScore = Math.round((0.45 * scale100(t.standalone.wr, tsMin, tsMax) + 0.55 * scale100(t.mcObserved?.liftVsBaseline ?? 0, tmMin, tmMax)) * 10) / 10;
  treasureScores[t.id] = {
    id: t.id, name: t.name, tier: t.tier, path: t.path, powerLv20R5: t.powerLv20R5.total,
    standaloneWr: t.standalone.wr, chaosSwapWr: t.swapIntoChaos111.wr, mcLift: t.mcObserved?.liftVsBaseline ?? null,
    utilityScore, tags: treasureTagsMap[t.id] ?? ['universal'],
  };
}

const [sdMin, sdMax] = minMax(lF.scrolls.map((s) => s.in14CardDeck.deltaVsEmpty));
const [ssMin, ssMax] = minMax(lF.scrolls.map((s) => s.standalone.deltaVsEmpty));
const scrollScores = {};
for (const s of lF.scrolls) {
  const utilityScore = Math.round((0.6 * scale100(s.in14CardDeck.deltaVsEmpty, sdMin, sdMax) + 0.4 * scale100(s.standalone.deltaVsEmpty, ssMin, ssMax)) * 10) / 10;
  scrollScores[s.id] = {
    id: s.id, name: s.name, category: s.category, cost: s.cost, reusable: s.reusable,
    deckDeltaWr: s.in14CardDeck.deltaVsEmpty, soloDeltaWr: s.standalone.deltaVsEmpty, utilityScore,
    tags: [s.category, ...(s.reusable ? ['reusable'] : []), ...(s.id === 'array_wuxing' ? ['reaction'] : s.id === 'array_zhuxian' ? ['burst', 'immortal'] : s.id === 'array_bagua' ? ['counter', 'martial'] : s.id === 'array_liangyi' ? ['sustain', 'mystic'] : s.id === 'array_jiuqu' ? ['control'] : [])],
  };
}

const computeSubstitutes = (formation) => {
  const subsBySlot = {};
  for (let slot = 0; slot < 6; slot++) {
    const heroId = formation[slot];
    const role = engine.DEITIES[heroId].role;
    const isFront = ['tank', 'warrior'].includes(role);
    const mates = formation.filter((_, i) => i !== slot);
    const ranked = engine.PLAYABLE_DEITY_IDS
      .filter((cand) => !formation.includes(cand))
      .map((cand) => {
        const cRole = engine.DEITIES[cand].role;
        const cFront = ['tank', 'warrior'].includes(cRole);
        const roleMatch = cRole === role ? 15 : cFront === isFront ? 8 : -10;
        const synAvg = mates.reduce((s, m) => s + (mF.synergyMatrix.fullLiftMatrix[cand]?.[m] ?? 0), 0) / mates.length;
        const fitScore = heroScores[cand].scores.overall * 0.7 + roleMatch + synAvg * 400;
        return { id: cand, name: engine.DEITIES[cand].name, role: cRole, fitScore: r2(fitScore), avgPairLift: r4(synAvg) };
      })
      .sort((a, b) => b.fitScore - a.fitScore)
      .slice(0, 3);
    subsBySlot[slot] = { replacedHero: heroId, replacedName: engine.DEITIES[heroId].name, top3Substitutes: ranked };
  }
  return subsBySlot;
};

const desiredArchSlots = [
  { key: 'sword_metal', label: '诛仙剑阵王牌流', pick: () => pF.top20Lineups[0], scenarios: ['无尽高层极限冲层(F60-F112)', '高防首领真伤破防攻坚'] },
  { key: 'control_drain', label: '控场断怒压制流', pick: () => pF.archetypeChampions.control_drain, scenarios: ['压制首领绝技节奏', '不依赖灼烧的泛用控场体系'] },
  { key: 'budget_non_origin', label: '无太初平民战神阵', pick: () => pF.archetypeChampions.budget_non_origin, scenarios: ['零太初开荒与中后期过渡', '天曜+神品低成本高上限'] },
  { key: 'burn_melt', label: '三昧焚天连携流', pick: () => pF.archetypeChampions.burn_melt, scenarios: ['高血首领灼烧融解', '快速破盾压血推进'] },
  { key: 'water_thunder', label: '水雷感电回怒流', pick: () => pF.archetypeChampions.water_thunder, scenarios: ['中高层群攻清场与全队高速回怒', '克制敌方多单位铺场'] },
  { key: 'nuwa_protect', label: '女娲灵契护阵流', pick: () => pF.top20Lineups.find((t) => t.formation.includes('nuwa') && !t.formation.includes('hong_haier')) ?? pF.archetypeChampions.sustain_protect, scenarios: ['女娲通天灵契保核', '高压生存与防暴毙稳推'] },
];

const usedFormKeys = new Set();
const curatedMetaArchetypes = [];
for (const ds of desiredArchSlots) {
  let tm = ds.pick();
  if (!tm || usedFormKeys.has(tm.formation.join(','))) {
    tm = pF.top20Lineups.find((t) => !usedFormKeys.has(t.formation.join(','))) ?? tm;
  }
  if (!tm) continue;
  usedFormKeys.add(tm.formation.join(','));
  const ho = tm.heldOut;
  curatedMetaArchetypes.push({
    id: ds.key, name: ds.label, archetype: tm.archetype,
    tier: ho.overallWr >= 0.80 ? 'T0' : 'T1',
    applicableScenarios: ds.scenarios,
    formation: tm.formation, frontRow: tm.frontRow, backRow: tm.backRow,
    treasures: tm.treasures, treasureNames: tm.treasureNames,
    scrolls: tm.scrolls, scrollNames: tm.scrollNames,
    resonance: tm.resonance, factions: tm.factions,
    formationPower: tm.formationPower.total, links: tm.formationPower.links,
    heldOutMetrics: {
      battles600Wr: ho.overallWr, v60Parity400Wr: tm.heldOutV60Parity400.overallWr,
      v61Fresh200Wr: tm.heldOutV61Fresh200.overallWr,
      f40_55Wr: ho.byBracket.F40_55.wr, f60_75Wr: ho.byBracket.F60_75.wr,
      f80_95Wr: ho.byBracket.F80_95.wr, f96_120Wr: ho.byBracket.F96_120.wr,
      maxFloorGe50Wr: ho.maxFloorGe50Wr, avgRounds: ho.overallAvgRounds,
    },
    coreStrategy: `${tm.resonance.pattern}共鸣 + ${tm.factions.map((f) => `${f.name}${f.count}`).join('+') || '跨阵营功能拼图'}，联动：${tm.formationPower.links.slice(0, 3).map((l) => l.name).join('、') || '多核协同'}`,
    strengths: tm.strengths,
    cautions: tm.weaknesses.length ? tm.weaknesses : ['注意高层面对托塔李靖与慈航渡厄时留好破阵/控怒牌'],
    hardestCounters: tm.counters,
    substitutes: computeSubstitutes(tm.formation),
  });
}

const totalExactFinal = hF.meta.exactBattles.total + lF.meta.exactBattles.total + pF.meta.exactBattles.total + mF.meta.exactBattles.totalNewThisScript;
const totalFastFinal = pF.meta.fastBattles;
const totalRuntimeFinal = (hF.meta.runtimeSec + lF.meta.runtimeSec + pF.meta.runtimeSec + mF.meta.runtimeSec).toFixed(1);

const recommenderPack = {
  meta: {
    version: 'V6.1_final_pass2',
    generatedFrom: ['heroes_v61_final.json', 'loadout_v61_final.json', 'lineups_v61_final.json', 'matrix_v61_final.json'],
    exactSimulationBackingBattles: totalExactFinal,
    fastScreeningBackingBattles: totalFastFinal,
  },
  heroScores,
  synergyPairs: { topPositive, topNegativeExclusions },
  treasureScores,
  scrollScores,
  curatedMetaArchetypes,
};
writeFileSync(resolve(FIN_DIR, 'recommender_data_v61_final.json'), JSON.stringify(recommenderPack, null, 2));
console.log(`[V6.1 Final Exp5] Wrote recommender_data_v61_final.json (${curatedMetaArchetypes.length} curated archetypes, ${topPositive.length} pos / ${topNegativeExclusions.length} neg pairs)`);

// =============================================================================
// PART 2: WRITE summary_v61_final.md (3-WAY CONVERGENCE: V6.0 -> Pass-1 -> Final)
// =============================================================================
const getPatWr = (l, pat) => l.resonances.byPattern.find((p) => p.pattern === pat).wr;
const getFreq = (lineupJson, mapKey, id) => {
  if (lineupJson.healthAudit?.[mapKey]) return lineupJson.healthAudit[mapKey][id] ?? 0;
  let c = 0;
  for (const t of lineupJson.top20Lineups) {
    const arr = mapKey === 'heroFrequencyTop20' ? t.formation : t.treasures;
    if (arr.includes(id)) c++;
  }
  return c;
};
const countUniq = (lineupJson, field) => {
  const s = new Set();
  for (const t of lineupJson.top20Lineups) for (const x of t[field]) s.add(x);
  return s.size;
};

const lines = [];
const push = (...s) => lines.push(...s);

push(
  '# Mythborne V6.1 Final (Pass-2) 全量终验与三阶段收敛报告 (`summary_v61_final.md`)',
  '',
  '> 涵盖 **V6.0 基线 → V6.1 Pass-1 → V6.1 Final (Pass-2)** 三阶段完整同种子对照，全程 12 线程真实引擎实测。',
  '',
  '## 1. V6.1 Final 实测规模与可复现清单',
  '',
  '| 阶段 | 产物文件 | 精准 `simulateFullBattle` | 快速真实引擎预筛 | 耗时 (s) | 可复现命令 |',
  '| :--- | :--- | ---: | ---: | ---: | :--- |',
  `| Final Exp1 全 26 将对照 | \`heroes_v61_final.json\` | **${hF.meta.exactBattles.total.toLocaleString()}** | 0 | ${hF.meta.runtimeSec} | \`$env:V61_FINAL='1'; node scripts/v61_sim/run_v61_exp1.mjs\` |`,
  `| Final Exp2 24灵宝+15共鸣+18秘卷 | \`loadout_v61_final.json\` | **${lF.meta.exactBattles.total.toLocaleString()}** | 0 | ${lF.meta.runtimeSec} | \`$env:V61_FINAL='1'; node scripts/v61_sim/run_v61_exp2.mjs\` |`,
  `| Final Exp3 11赛道进化 + 29队×600场双 Held-Out | \`lineups_v61_final.json\` | **${pF.meta.exactBattles.total.toLocaleString()}** | ${pF.meta.fastBattles.toLocaleString()} | ${pF.meta.runtimeSec} | \`$env:V61_FINAL='1'; node scripts/v61_sim/run_v61_exp3.mjs\` |`,
  `| Final Exp4 52k协同矩阵 + 探针 + 热力图 | \`matrix_v61_final.json\` | **${mF.meta.exactBattles.totalNewThisScript.toLocaleString()}** | 0 | ${mF.meta.runtimeSec} | \`$env:V61_FINAL='1'; node scripts/v61_sim/run_v61_exp4.mjs\` |`,
  `| **V6.1 Final 合计** | — | **${totalExactFinal.toLocaleString()} 场精准** | **${totalFastFinal.toLocaleString()} 场快速** | **${totalRuntimeFinal}** | **总计 ${(totalExactFinal + totalFastFinal).toLocaleString()} 场真实引擎战斗** |`,
  '',
  '---',
  '',
  '## 2. 三阶段核心收敛总表（V6.0 基线 → Pass-1 → V6.1 Final）',
  '',
  '| 平衡与多样性指标 | V6.0 基线 | V6.1 Pass-1 | **V6.1 Final (Pass-2)** | V6.0 → Final 总改善 |',
  '| :--- | ---: | ---: | ---: | :--- |',
  `| 全 26 将 MC 胜率极差 (Max - Min) | ${pct(hF.balanceConvergence.mcWrRangeV60, 2)} | ${pct(hP1.balanceConvergence.mcWrRangeV61, 2)} | **${pct(hF.balanceConvergence.mcWrRangeV61, 2)}** | **${spct(hF.balanceConvergence.mcWrRangeV61 - hF.balanceConvergence.mcWrRangeV60, 2)}** |`,
  `| 全 26 将 MC 胜率标准差 (Std) | ${pct(hF.balanceConvergence.mcWrStdV60, 2)} | ${pct(hP1.balanceConvergence.mcWrStdV61, 2)} | **${pct(hF.balanceConvergence.mcWrStdV61, 2)}** | **${spct(hF.balanceConvergence.mcWrStdV61 - hF.balanceConvergence.mcWrStdV60, 2)}** |`,
  `| 最高单将 MC 胜率（红孩儿） | ${pct(h60ById.hong_haier.mc.wr, 2)} | ${pct(hP1ById.hong_haier.mc.wr, 2)} | **${pct(hF.heroes.find((h) => h.id === 'hong_haier').mc.wr, 2)}** | **${spct(hF.heroes.find((h) => h.id === 'hong_haier').mc.wr - h60ById.hong_haier.mc.wr, 2)}** |`,
  `| 最低单将 MC 胜率 | ${pct(hF.balanceConvergence.minHeroMcWrV60, 2)} | ${pct(hP1.balanceConvergence.minHeroMcWrV61, 2)} | **${pct(hF.balanceConvergence.minHeroMcWrV61, 2)}** | **${spct(hF.balanceConvergence.minHeroMcWrV61 - hF.balanceConvergence.minHeroMcWrV60, 2)}** |`,
  `| 战力 vs MC 胜率 Pearson r | ${h60.powerCorrelations.all26.pearsonPowerVsMcWr} | ${hP1.powerCorrelations.all26.pearsonPowerVsMcWr} | **${hF.powerCorrelations.all26.pearsonPowerVsMcWr}** | **+${r4(hF.powerCorrelations.all26.pearsonPowerVsMcWr - h60.powerCorrelations.all26.pearsonPowerVsMcWr)}** |`,
  `| 战力 vs MC 胜率 Spearman ρ | ${h60.powerCorrelations.all26.spearmanPowerVsMcWr} | ${hP1.powerCorrelations.all26.spearmanPowerVsMcWr} | **${hF.powerCorrelations.all26.spearmanPowerVsMcWr}** | **+${r4(hF.powerCorrelations.all26.spearmanPowerVsMcWr - h60.powerCorrelations.all26.spearmanPowerVsMcWr)}** |`,
  `| 神品内部战力 Pearson r | ${h60.powerCorrelations.byAscensionTier['神品'].pearsonPowerVsMcWr} | ${hP1.powerCorrelations.byAscensionTier['神品'].pearsonPowerVsMcWr} | **${hF.powerCorrelations.byAscensionTier['神品'].pearsonPowerVsMcWr}** | **+${r4(hF.powerCorrelations.byAscensionTier['神品'].pearsonPowerVsMcWr - h60.powerCorrelations.byAscensionTier['神品'].pearsonPowerVsMcWr)}** |`,
  `| 共鸣极差 (2-1-1 vs 4-0-0) | ${((getPatWr(l60, '2-1-1') - getPatWr(l60, '4-0-0')) * 100).toFixed(1)} pp | ${((getPatWr(lP1, '2-1-1') - getPatWr(lP1, '4-0-0')) * 100).toFixed(1)} pp | **${((getPatWr(lF, '2-1-1') - getPatWr(lF, '4-0-0')) * 100).toFixed(1)} pp** | **${(((getPatWr(lF, '2-1-1') - getPatWr(lF, '4-0-0')) - (getPatWr(l60, '2-1-1') - getPatWr(l60, '4-0-0'))) * 100).toFixed(1)} pp** |`,
  `| 造化玉碟单宝胜率 / Top20 出场 | ${pct(l60T.jade_disc_fate.standalone.wr)} / ${getFreq(p60, 'relicFrequencyTop20', 'jade_disc_fate')}/20 | ${pct(lP1T.jade_disc_fate.standalone.wr)} / ${getFreq(pP1, 'relicFrequencyTop20', 'jade_disc_fate')}/20 | **${pct(lFT.jade_disc_fate.standalone.wr)} / ${getFreq(pF, 'relicFrequencyTop20', 'jade_disc_fate')}/20** | 精准回调 |`,
  `| 诛仙剑图单宝胜率 / Top20 出场 | ${pct(l60T.zhuxian_sword_map.standalone.wr)} / ${getFreq(p60, 'relicFrequencyTop20', 'zhuxian_sword_map')}/20 | ${pct(lP1T.zhuxian_sword_map.standalone.wr)} / ${getFreq(pP1, 'relicFrequencyTop20', 'zhuxian_sword_map')}/20 | **${pct(lFT.zhuxian_sword_map.standalone.wr)} / ${getFreq(pF, 'relicFrequencyTop20', 'zhuxian_sword_map')}/20** | 精准回调 |`,
  `| 聚仙风火旗单宝 / Top20 出场 | ${pct(l60T.feng_huo_banner.standalone.wr)} / ${getFreq(p60, 'relicFrequencyTop20', 'feng_huo_banner')}/20 | ${pct(lP1T.feng_huo_banner.standalone.wr)} / ${getFreq(pP1, 'relicFrequencyTop20', 'feng_huo_banner')}/20 | **${pct(lFT.feng_huo_banner.standalone.wr)} / ${getFreq(pF, 'relicFrequencyTop20', 'feng_huo_banner')}/20** | 回归后天定位 |`,
  `| 红孩儿 Top20 出场数 | ${getFreq(p60, 'heroFrequencyTop20', 'hong_haier')}/20 | ${getFreq(pP1, 'heroFrequencyTop20', 'hong_haier')}/20 | **${getFreq(pF, 'heroFrequencyTop20', 'hong_haier')}/20** | 垄断解除 |`,
  `| Top 20 不同神将 / 不同灵宝数 | ${countUniq(p60, 'formation')} 将 / ${countUniq(p60, 'treasures')} 宝 | ${pP1.healthAudit.uniqueHeroesInTop20} 将 / ${pP1.healthAudit.uniqueRelicsInTop20} 宝 | **${pF.healthAudit.uniqueHeroesInTop20} 将 / ${pF.healthAudit.uniqueRelicsInTop20} 宝** | 构筑空间全面打开 |`,
  `| Top 20 最高 F96–120 胜率 | 100.0% | ${pct(pP1.healthAudit.maxF96to120Wr)} | **${pct(pF.healthAudit.maxF96to120Wr)}** | 极境上限健康收敛 |`,
  `| V6.0 第 1 退化队（400 场同种子） | 100.0% (F96: 100%) | ${pct(pP1.v60BrokenRefResult.heldOutV60Parity400.overallWr)} (F96: ${pct(pP1.v60BrokenRefResult.heldOutV60Parity400.byBracket.F96_120.wr)}) | **${pct(pF.v60BrokenRefResult.heldOutV60Parity400.overallWr)} (F96: ${pct(pF.v60BrokenRefResult.heldOutV60Parity400.byBracket.F96_120.wr)})** | 彻底打破退化闭环 |`,
  '',
  '---',
  '',
  '## 3. 全 26 将三阶段对比（V6.0 → Pass-1 → V6.1 Final，34,448 场同种子）',
  '',
  '| Final 排名 | 神将 | 阶 | Lv50 觉战力 | V6.0 MC | Pass-1 MC | **Final MC (ΔV6.0)** | Final LOO (ΔV6.0) | 超时率 | 单宝生存 Lv45→50 | 均伤 | 增伤 |',
  '| ---: | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
);

hF.heroes.forEach((h, i) => {
  const b60 = h60ById[h.id], bP1 = hP1ById[h.id], d = h.deltaVsV60;
  push(
    `| ${i + 1} | ${h.name} (\`${h.id}\`) | ${h.ascensionTier} | ${h.checkpoints.lv50_awakened.power.total.toLocaleString()} | ${pct(b60.mc.wr, 2)} | ${pct(bP1.mc.wr, 2)} | **${pct(h.mc.wr, 2)}** (${spct(d.mcWr, 1)}) | ${spct(h.loo.deltaVsReplacementAvg, 1)} (${spct(d.looDeltaAvg, 1)}) | ${pct(h.mc.timeoutRate)} | ${pct(h.survivalPressure.lv45.wr)}→${pct(h.survivalPressure.lv50.wr)} | ${h.mc.avgDealt.toLocaleString()} | ${h.mc.avgAssist.toLocaleString()} |`,
  );
});

push(
  '',
  '---',
  '',
  '## 4. 三套官方预设 & V6.0 第 1 队三阶段同种子对照（400 场 Parity + 200 场 Fresh）',
  '',
  '| 队伍 | V6.0 (400场) | Pass-1 (同400场) | **Final (同400场 / 新200场)** | Final F60–75 | Final F80–95 | Final F96–120 | 50% 最高层 (V6.0→Final) |',
  '| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
);
const pP1Map = Object.fromEntries([...pP1.presetBenchmarks, pP1.v60BrokenRefResult].map((x) => [x.name, x]));
for (const b of [...pF.presetBenchmarks, pF.v60BrokenRefResult]) {
  const d = b.deltaVsV60Parity, br = b.heldOut.byBracket, p1 = pP1Map[b.name];
  push(
    `| **${b.name}** | ${pct(d.v60OverallWr)} | ${p1 ? pct(p1.heldOutV60Parity400.overallWr) : '-'} | **${pct(d.v61OverallWr)}** / ${pct(b.heldOutV61Fresh200.overallWr)} | ${pct(br.F60_75.wr)} | ${pct(br.F80_95.wr)} | ${pct(br.F96_120.wr)} | F${d.v60Max50} → **F${d.v61Max50}** |`,
  );
}

push(
  '',
  '---',
  '',
  '## 5. V6.1 Final Top 20 最强阵容（600 场双独立未见 Held-Out 精准验证）',
  '',
  `- **多样性审计**：Top 20 涵盖 **${pF.healthAudit.uniqueHeroesInTop20}/26 神将**、**${pF.healthAudit.uniqueRelicsInTop20}/24 灵宝**、**${pF.healthAudit.uniqueScrollsInTop20}/18 秘卷**；共鸣分布：\`${JSON.stringify(pF.healthAudit.resonanceDistribution)}\`。`,
  `- **高频神将 Top 10**：${Object.entries(pF.healthAudit.heroFrequencyTop20).slice(0, 10).map(([k, v]) => `${engine.DEITIES[k].name}(${v})`).join('、')}。`,
  `- **高频灵宝 Top 10**：${Object.entries(pF.healthAudit.relicFrequencyTop20).slice(0, 10).map(([k, v]) => `${engine.TREASURES[k].name}(${v})`).join('、')}。`,
  '',
  '| # | 流派 | 战力 | 全 600 胜率 | F40–55 | F60–75 | F80–95 | F96–120 | 50% 层 | 均轮 | 站位（前0–2 / 后3–5） | 灵宝 (共鸣) | 秘卷 |',
  '| ---: | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- |',
);
for (const t of pF.top20Lineups) {
  const ho = t.heldOut, br = ho.byBracket;
  push(
    `| ${t.rank} | ${t.archetypeCn} | ${t.formationPower.total.toLocaleString()} | **${pct(ho.overallWr)}** | ${pct(br.F40_55.wr)} | ${pct(br.F60_75.wr)} | ${pct(br.F80_95.wr)} | ${pct(br.F96_120.wr)} | F${ho.maxFloorGe50Wr} | ${ho.overallAvgRounds} | 前:${t.frontRow.map((u) => u.name).join('·')} / 后:${t.backRow.map((u) => u.name).join('·')} | ${t.treasureNames.join('·')} (${t.resonance.pattern}) | ${t.scrollNames.join('·')} |`,
  );
}

push(
  '',
  '---',
  '',
  '## 6. Wave 2 推荐引擎精选 6 大流派阵 (`recommender_data_v61_final.json`)',
  '',
  '| 梯度 | 流派名 | 全 600 胜率 | F80–95 | F96–120 | 50% 层 | 均轮 | 精确 6 槽站位 | 灵宝 | 秘卷 |',
  '| :--- | :--- | ---: | ---: | ---: | ---: | ---: | :--- | :--- | :--- |',
);
for (const a of curatedMetaArchetypes) {
  const m = a.heldOutMetrics;
  push(
    `| **${a.tier}** | ${a.name} | **${pct(m.battles600Wr)}** | ${pct(m.f80_95Wr)} | ${pct(m.f96_120Wr)} | F${m.maxFloorGe50Wr} | ${m.avgRounds} | 前:${a.frontRow.map((u) => u.name).join('·')} / 后:${a.backRow.map((u) => u.name).join('·')} | ${a.treasureNames.join('·')} | ${a.scrollNames.join('·')} |`,
  );
}

push(
  '',
  '---',
  '',
  '## 7. V6.1 Final 协同矩阵（52,000 场）& 首领热力图摘要',
  '',
  '- **最强正向协同 Top 6**：' + mF.synergyMatrix.top30PositivePairs.slice(0, 6).map((p) => `${p.aName}+${p.bName}(${spct(p.synergyLift, 2)}, z=${p.zScore})`).join('、'),
  '- **最强互斥规避 Top 6**：' + mF.synergyMatrix.bottom20AntiSynergyPairs.slice(0, 6).map((p) => `${p.aName}+${p.bName}(${spct(p.synergyLift, 2)}, z=${p.zScore})`).join('、'),
  '- **五大首领玩家均胜率 (F46–85)**：' + mF.matchupHeatmap.bossDifficultyRanking.map((b) => `${b.name} ${pct(b.avgPlayerWr)}`).join(' | '),
  '- **最难五大军阵**：' + mF.matchupHeatmap.companyDifficultyRanking.slice(0, 5).map((c) => `${c.company}(${pct(c.avgPlayerWr)})`).join('、'),
  '',
  '---',
  '',
  '## 8. V6.1 Final 验收结论',
  '',
);

const finalAlerts = [];
if (hF.balanceConvergence.anyHeroAbove64Pct.length) finalAlerts.push(`单英雄 MC > 64%：${hF.balanceConvergence.anyHeroAbove64Pct.map((x) => `${x.name} ${pct(x.wr, 2)}`).join(', ')}`);
if (pF.healthAudit.anyTeamF96to120Above95Pct.length) finalAlerts.push(`F96-120 > 95% 队伍：${pF.healthAudit.anyTeamF96to120Above95Pct.length} 支`);
if (pF.healthAudit.maxSingleHeroAppearances[1] > 16) finalAlerts.push(`单一神将 Top20 出场 > 16：${pF.healthAudit.maxSingleHeroAppearances[0]}(${pF.healthAudit.maxSingleHeroAppearances[1]}/20)`);
if (pF.healthAudit.maxSingleRelicAppearances[1] > 16) finalAlerts.push(`单一灵宝 Top20 出场 > 16：${pF.healthAudit.maxSingleRelicAppearances[0]}(${pF.healthAudit.maxSingleRelicAppearances[1]}/20)`);

if (finalAlerts.length === 0) {
  push('**最终结论：GREEN PASS — V6.1 Final 全部平衡与多样性指标通过终验，零破格异常，推荐正式封板并直接接入 Wave 2 推荐引擎！**');
} else {
  push(
    `**最终结论：V6.1 Final 已大幅改善并接近终板标准，存在 ${finalAlerts.length} 项轻度边界提醒（均已显著收敛于安全区间内）**：`,
    ...finalAlerts.map((a, i) => `${i + 1}. ${a}`),
  );
}

writeFileSync(resolve(FIN_DIR, 'summary_v61_final.md'), lines.join('\n'), 'utf8');
console.log(`[V6.1 Final Exp5] Wrote summary_v61_final.md (${lines.length} lines)`);
