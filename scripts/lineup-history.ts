// Historical V6.1 study only. Do not import from production.
import type { PathType } from '../src/types';
import type { HeroMechanicTag } from '../src/data/recommendedLineups';

export interface HeroEmpiricalEntry {
  id: string;
  preferredRow: 'front' | 'back';
  scores: {
    overall: number;
    highEndless: number;
    survival: number;
    midgame: number;
    burst: number;
    sustain: number;
    control: number;
    counter: number;
  };
  tags: readonly HeroMechanicTag[];
}

export interface HeroPairSynergyEntry {
  a: string;
  b: string;
  lift: number;
  z: number;
}

export interface TreasureEmpiricalEntry {
  id: string;
  path: PathType;
  utilityScore: number;
  standaloneWr: number;
  mcLift: number;
  tags: readonly string[];
}

export interface ScrollEmpiricalEntry {
  id: string;
  category: 'art' | 'array' | 'guardian';
  utilityScore: number;
  deckDeltaWr: number;
  soloDeltaWr: number;
  tags: readonly string[];
}

export interface MetaSubstituteOption {
  id: string;
  role: 'tank' | 'support' | 'warrior' | 'assassin' | 'mage';
  fitScore: number;
  avgPairLift: number;
}

export interface EmpiricalMetaLineup {
  id: string;
  name: string;
  shortName: string;
  archetype: string;
  tier: 'T0' | 'T1';
  formation: readonly [string, string, string, string, string, string];
  treasures: readonly [string, string, string, string];
  scrolls: readonly [string, string, string, string];
  heldOutWr: number;
  f80_95Wr: number;
  maxFloorGe50Wr: number;
  avgRounds: number;
  applicableScenarios: readonly string[];
  coreStrategy: string;
  strengths: readonly string[];
  caution: string;
  hardestCounters: readonly string[];
  substitutes: Readonly<Record<number, readonly MetaSubstituteOption[]>>;
}

export const EMPIRICAL_DATASET_META = {
  version: 'V6.1_final_pass2',
  exactBattles: 112256,
  fastBattles: 495072,
} as const;

export const HERO_EMPIRICAL: Readonly<Record<string, HeroEmpiricalEntry>> = {
  hong_haier: {
    id: 'hong_haier',
    preferredRow: 'back',
    scores: { overall: 88.3, highEndless: 100, survival: 25, midgame: 66.6, burst: 84.9, sustain: 11.3, control: 0.5, counter: 0.4 },
    tags: ['burn', 'carry'],
  },
  tongtian: {
    id: 'tongtian',
    preferredRow: 'back',
    scores: { overall: 69.9, highEndless: 54.7, survival: 8.9, midgame: 79.9, burst: 70.4, sustain: 4, control: 1.6, counter: 0 },
    tags: ['sword_mark', 'array_break', 'carry', 'rage_drain'],
  },
  fuxi: {
    id: 'fuxi',
    preferredRow: 'back',
    scores: { overall: 59.3, highEndless: 43.7, survival: 22.3, midgame: 79.9, burst: 33.5, sustain: 12.3, control: 0, counter: 8.8 },
    tags: ['shock', 'rage_battery'],
  },
  wen_zhong: {
    id: 'wen_zhong',
    preferredRow: 'back',
    scores: { overall: 54.7, highEndless: 48.7, survival: 25, midgame: 40, burst: 42.1, sustain: 11.3, control: 83.9, counter: 1.7 },
    tags: ['shock', 'rage_drain', 'rage_battery', 'carry'],
  },
  nezha: {
    id: 'nezha',
    preferredRow: 'front',
    scores: { overall: 48, highEndless: 24.7, survival: 7.1, midgame: 0, burst: 47.4, sustain: 5.4, control: 26.5, counter: 11.1 },
    tags: ['burn', 'shield_break', 'array_break', 'carry'],
  },
  zhao_gongming: {
    id: 'zhao_gongming',
    preferredRow: 'front',
    scores: { overall: 58.5, highEndless: 42.5, survival: 25, midgame: 50, burst: 17, sustain: 13.1, control: 56.9, counter: 15.5 },
    tags: ['wet', 'rage_drain', 'protect'],
  },
  yuanshi: {
    id: 'yuanshi',
    preferredRow: 'back',
    scores: { overall: 76.5, highEndless: 64.0, survival: 38.5, midgame: 88.0, burst: 48.0, sustain: 18.0, control: 42.0, counter: 6.5 },
    tags: ['shock', 'rage_battery', 'carry'],
  },
  pangu: {
    id: 'pangu',
    preferredRow: 'front',
    scores: { overall: 71.8, highEndless: 74.0, survival: 36.0, midgame: 56.0, burst: 56.5, sustain: 34.0, control: 3.0, counter: 58.0 },
    tags: ['protect', 'shield_break', 'array_break', 'carry'],
  },
  tieshan: {
    id: 'tieshan',
    preferredRow: 'back',
    scores: { overall: 45.7, highEndless: 21.3, survival: 25, midgame: 60, burst: 31.1, sustain: 15.2, control: 100, counter: 0.8 },
    tags: ['array_break', 'rage_drain'],
  },
  yunxiao: {
    id: 'yunxiao',
    preferredRow: 'back',
    scores: { overall: 49.2, highEndless: 33.7, survival: 33, midgame: 70, burst: 19.7, sustain: 19.8, control: 68.2, counter: 6 },
    tags: ['wet', 'rage_drain'],
  },
  baize: {
    id: 'baize',
    preferredRow: 'back',
    scores: { overall: 46.5, highEndless: 20.1, survival: 27.7, midgame: 60, burst: 18.7, sustain: 27.4, control: 35.8, counter: 10.6 },
    tags: ['cleanse'],
  },
  nuwa: {
    id: 'nuwa',
    preferredRow: 'back',
    scores: { overall: 61.5, highEndless: 52.0, survival: 100, midgame: 100, burst: 0, sustain: 100, control: 72.0, counter: 58.0 },
    tags: ['cleanse', 'protect', 'cc_save'],
  },
  jiang_ziya: {
    id: 'jiang_ziya',
    preferredRow: 'back',
    scores: { overall: 38.4, highEndless: 24.6, survival: 27.7, midgame: 66.6, burst: 6, sustain: 24.5, control: 0, counter: 25.6 },
    tags: ['rage_battery', 'protect'],
  },
  niu_mowang: {
    id: 'niu_mowang',
    preferredRow: 'front',
    scores: { overall: 35.9, highEndless: 24.2, survival: 14.3, midgame: 26.7, burst: 37, sustain: 7.2, control: 1, counter: 25 },
    tags: ['shield_break', 'array_break'],
  },
  laojun: {
    id: 'laojun',
    preferredRow: 'back',
    scores: { overall: 72.4, highEndless: 64.5, survival: 94.0, midgame: 85.0, burst: 6.0, sustain: 78.0, control: 88.0, counter: 22.0 },
    tags: ['cleanse', 'rage_battery', 'rage_drain', 'protect'],
  },
  sun_wukong: {
    id: 'sun_wukong',
    preferredRow: 'front',
    scores: { overall: 35.7, highEndless: 11.4, survival: 25, midgame: 79.9, burst: 43.5, sustain: 22.5, control: 4.8, counter: 30.9 },
    tags: ['burn', 'shield_break', 'carry'],
  },
  yang_jian: {
    id: 'yang_jian',
    preferredRow: 'back',
    scores: { overall: 31.2, highEndless: 13.9, survival: 0, midgame: 60, burst: 32.6, sustain: 0, control: 15.7, counter: 3.6 },
    tags: ['shock', 'backline_snipe', 'shield_break'],
  },
  xingtian: {
    id: 'xingtian',
    preferredRow: 'front',
    scores: { overall: 20.8, highEndless: 1.2, survival: 19.6, midgame: 20, burst: 28.9, sustain: 12, control: 3.9, counter: 28.4 },
    tags: ['array_break', 'protect'],
  },
  shen_gongbao: {
    id: 'shen_gongbao',
    preferredRow: 'back',
    scores: { overall: 24.9, highEndless: 1.2, survival: 17, midgame: 53.4, burst: 12.4, sustain: 7.7, control: 25.4, counter: 0.8 },
    tags: ['wet', 'rage_drain'],
  },
  hou_yi: {
    id: 'hou_yi',
    preferredRow: 'back',
    scores: { overall: 24.3, highEndless: 0.4, survival: 19.6, midgame: 0, burst: 30.3, sustain: 8.8, control: 0, counter: 5.5 },
    tags: ['backline_snipe', 'shield_break', 'carry'],
  },
  leizhenzi: {
    id: 'leizhenzi',
    preferredRow: 'back',
    scores: { overall: 24.4, highEndless: 2.4, survival: 3.6, midgame: 100, burst: 37.4, sustain: 1.6, control: 0.2, counter: 3 },
    tags: ['shock', 'shield_break', 'carry'],
  },
  guanyin: {
    id: 'guanyin',
    preferredRow: 'back',
    scores: { overall: 25.1, highEndless: 11.7, survival: 78.6, midgame: 93.3, burst: 0, sustain: 82.2, control: 68.5, counter: 49.9 },
    tags: ['cleanse', 'cc_save', 'protect'],
  },
  zhu_bajie: {
    id: 'zhu_bajie',
    preferredRow: 'front',
    scores: { overall: 16.6, highEndless: 0, survival: 21.4, midgame: 100, burst: 15.5, sustain: 33, control: 62.1, counter: 100 },
    tags: ['protect', 'cleanse'],
  },
  sha_wujing: {
    id: 'sha_wujing',
    preferredRow: 'front',
    scores: { overall: 13, highEndless: 3.9, survival: 33, midgame: 79.9, burst: 2.8, sustain: 54.1, control: 59, counter: 70.9 },
    tags: ['wet', 'cleanse', 'protect'],
  },
  ao_bing: {
    id: 'ao_bing',
    preferredRow: 'front',
    scores: { overall: 7.3, highEndless: 2.7, survival: 6.2, midgame: 40, burst: 10.7, sustain: 11, control: 3.5, counter: 49.5 },
    tags: ['wet', 'protect', 'cleanse'],
  },
  tang_sanzang: {
    id: 'tang_sanzang',
    preferredRow: 'back',
    scores: { overall: 19.5, highEndless: 6.2, survival: 62.5, midgame: 79.9, burst: 0.8, sustain: 53.2, control: 33.8, counter: 16.9 },
    tags: ['cleanse', 'cc_save', 'rage_battery', 'rage_drain'],
  },
};

export const HERO_PAIR_SYNERGY: {
  readonly positive: readonly HeroPairSynergyEntry[];
  readonly negative: readonly HeroPairSynergyEntry[];
} = {
  // 34 statistically significant positive synergy lifts (52,000-battle V6.1 Final matrix)
  positive: [
    { a: 'hong_haier', b: 'nuwa', lift: 0.0737, z: 7.25 },
    { a: 'zhao_gongming', b: 'wen_zhong', lift: 0.0562, z: 5.48 },
    { a: 'yunxiao', b: 'wen_zhong', lift: 0.0475, z: 4.67 },
    { a: 'hong_haier', b: 'tang_sanzang', lift: 0.0411, z: 4.05 },
    { a: 'tongtian', b: 'nuwa', lift: 0.041, z: 4.0 },
    { a: 'hong_haier', b: 'guanyin', lift: 0.0346, z: 3.38 },
    { a: 'hong_haier', b: 'sha_wujing', lift: 0.0343, z: 3.36 },
    { a: 'shen_gongbao', b: 'wen_zhong', lift: 0.034, z: 3.37 },
    { a: 'pangu', b: 'jiang_ziya', lift: 0.0319, z: 3.14 },
    { a: 'zhu_bajie', b: 'hong_haier', lift: 0.0317, z: 3.09 },
    { a: 'tongtian', b: 'sha_wujing', lift: 0.0305, z: 2.99 },
    { a: 'tongtian', b: 'jiang_ziya', lift: 0.0299, z: 2.97 },
    { a: 'tongtian', b: 'guanyin', lift: 0.0298, z: 2.95 },
    { a: 'niu_mowang', b: 'tang_sanzang', lift: 0.0287, z: 2.83 },
    { a: 'tongtian', b: 'tang_sanzang', lift: 0.0267, z: 2.66 },
    { a: 'tongtian', b: 'yunxiao', lift: 0.0264, z: 2.6 },
    { a: 'yuanshi', b: 'nuwa', lift: 0.0258, z: 2.56 },
    { a: 'hong_haier', b: 'ao_bing', lift: 0.0247, z: 2.45 },
    { a: 'leizhenzi', b: 'laojun', lift: 0.0231, z: 2.3 },
    { a: 'yang_jian', b: 'yunxiao', lift: 0.0224, z: 2.21 },
    { a: 'sha_wujing', b: 'wen_zhong', lift: 0.0224, z: 2.22 },
    { a: 'guanyin', b: 'niu_mowang', lift: 0.0221, z: 2.2 },
    { a: 'ao_bing', b: 'wen_zhong', lift: 0.022, z: 2.16 },
    { a: 'zhao_gongming', b: 'baize', lift: 0.0217, z: 2.1 },
    { a: 'yang_jian', b: 'sha_wujing', lift: 0.0213, z: 2.17 },
    { a: 'hou_yi', b: 'tieshan', lift: 0.0204, z: 1.99 },
    { a: 'hong_haier', b: 'jiang_ziya', lift: 0.0203, z: 2.01 },
    { a: 'yunxiao', b: 'fuxi', lift: 0.0202, z: 1.96 },
    { a: 'sun_wukong', b: 'nuwa', lift: 0.0201, z: 1.98 },
    { a: 'pangu', b: 'yuanshi', lift: 0.0196, z: 1.92 },
    { a: 'shen_gongbao', b: 'baize', lift: 0.0195, z: 1.93 },
    { a: 'leizhenzi', b: 'nuwa', lift: 0.0192, z: 1.94 },
    { a: 'sun_wukong', b: 'sha_wujing', lift: 0.0188, z: 1.84 },
    { a: 'yuanshi', b: 'ao_bing', lift: 0.0183, z: 1.8 },
  ],
  // 25 statistically significant negative exclusion penalties
  negative: [
    { a: 'nuwa', b: 'guanyin', lift: -0.0569, z: -5.71 },
    { a: 'nuwa', b: 'sha_wujing', lift: -0.0548, z: -5.47 },
    { a: 'nuwa', b: 'tang_sanzang', lift: -0.052, z: -5.19 },
    { a: 'guanyin', b: 'sha_wujing', lift: -0.0463, z: -4.62 },
    { a: 'yuanshi', b: 'leizhenzi', lift: -0.0429, z: -4.31 },
    { a: 'hong_haier', b: 'wen_zhong', lift: -0.0417, z: -4.22 },
    { a: 'guanyin', b: 'tang_sanzang', lift: -0.0357, z: -3.63 },
    { a: 'sun_wukong', b: 'wen_zhong', lift: -0.0356, z: -3.46 },
    { a: 'yunxiao', b: 'ao_bing', lift: -0.0353, z: -3.58 },
    { a: 'zhu_bajie', b: 'ao_bing', lift: -0.035, z: -3.59 },
    { a: 'yuanshi', b: 'hong_haier', lift: -0.0328, z: -3.28 },
    { a: 'hong_haier', b: 'leizhenzi', lift: -0.0313, z: -3.05 },
    { a: 'xingtian', b: 'zhu_bajie', lift: -0.03, z: -3.02 },
    { a: 'hou_yi', b: 'hong_haier', lift: -0.0297, z: -2.9 },
    { a: 'pangu', b: 'tongtian', lift: -0.0291, z: -2.88 },
    { a: 'yang_jian', b: 'hong_haier', lift: -0.0282, z: -2.74 },
    { a: 'laojun', b: 'jiang_ziya', lift: -0.0281, z: -2.81 },
    { a: 'tieshan', b: 'wen_zhong', lift: -0.0272, z: -2.65 },
    { a: 'laojun', b: 'guanyin', lift: -0.0268, z: -2.65 },
    { a: 'xingtian', b: 'niu_mowang', lift: -0.0263, z: -2.63 },
    { a: 'nezha', b: 'niu_mowang', lift: -0.0247, z: -2.44 },
    { a: 'tongtian', b: 'niu_mowang', lift: -0.0245, z: -2.41 },
    { a: 'zhu_bajie', b: 'shen_gongbao', lift: -0.0244, z: -2.48 },
    { a: 'sun_wukong', b: 'tongtian', lift: -0.0237, z: -2.32 },
    { a: 'laojun', b: 'tang_sanzang', lift: -0.0224, z: -2.24 },
  ],
};

let pairLiftMapCache: Map<string, number> | null = null;

/** Fast O(1) symmetric pair-lift lookup keyed by sorted "idA|idB" (lazily initialized, zero import side effects). */
export function getPairLift(a: string, b: string): number {
  if (!pairLiftMapCache) {
    pairLiftMapCache = new Map<string, number>();
    for (const e of HERO_PAIR_SYNERGY.positive) {
      pairLiftMapCache.set(e.a < e.b ? `${e.a}|${e.b}` : `${e.b}|${e.a}`, e.lift);
    }
    for (const e of HERO_PAIR_SYNERGY.negative) {
      pairLiftMapCache.set(e.a < e.b ? `${e.a}|${e.b}` : `${e.b}|${e.a}`, e.lift);
    }
  }
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  return pairLiftMapCache.get(key) ?? 0;
}

export const TREASURE_EMPIRICAL: Readonly<Record<string, TreasureEmpiricalEntry>> = {
  jade_disc_fate: { id: 'jade_disc_fate', path: 'mystic', utilityScore: 99, standaloneWr: 0.2396, mcLift: 0.0597, tags: ['sustain', 'cycle', 'universal'] },
  annihilation_mill: { id: 'annihilation_mill', path: 'immortal', utilityScore: 97.5, standaloneWr: 0.2292, mcLift: 0.0625, tags: ['control', 'burst', 'universal', 'shield_break'] },
  chaos_green_lotus: { id: 'chaos_green_lotus', path: 'immortal', utilityScore: 75.5, standaloneWr: 0.1458, mcLift: 0.0569, tags: ['reaction', 'water_thunder', 'burn', 'universal'] },
  kaiti_axe: { id: 'kaiti_axe', path: 'martial', utilityScore: 67.6, standaloneWr: 0.1354, mcLift: 0.0412, tags: ['burst', 'martial', 'universal', 'array_break'] },
  zhuxian_sword_map: { id: 'zhuxian_sword_map', path: 'immortal', utilityScore: 63.6, standaloneWr: 0.1875, mcLift: -0.0059, tags: ['sword_mark', 'burst', 'universal', 'array_break'] },
  qian_kun_ding: { id: 'qian_kun_ding', path: 'martial', utilityScore: 63, standaloneWr: 0.2292, mcLift: -0.0366, tags: ['counter', 'shield', 'frontline'] },
  hongmeng_ruler: { id: 'hongmeng_ruler', path: 'mystic', utilityScore: 59, standaloneWr: 0.1146, mcLift: 0.0311, tags: ['sustain', 'boss', 'universal', 'cleanse'] },
  xuanyuan_sword: { id: 'xuanyuan_sword', path: 'martial', utilityScore: 57, standaloneWr: 0.1771, mcLift: -0.0179, tags: ['burst', 'crit', 'martial'] },
  zi_jin_gourd: { id: 'zi_jin_gourd', path: 'immortal', utilityScore: 48.8, standaloneWr: 0.1667, mcLift: -0.034, tags: ['rage', 'control', 'universal'] },
  chaos_bell: { id: 'chaos_bell', path: 'martial', utilityScore: 48.6, standaloneWr: 0.125, mcLift: -0.006, tags: ['spirit', 'martial', 'universal', 'array_break'] },
  shi_shen_spear: { id: 'shi_shen_spear', path: 'martial', utilityScore: 48, standaloneWr: 0.1667, mcLift: -0.0363, tags: ['burst', 'execute', 'martial'] },
  dinghai_pearls: { id: 'dinghai_pearls', path: 'immortal', utilityScore: 46.2, standaloneWr: 0.125, mcLift: -0.013, tags: ['water_thunder', 'rage'] },
  pangu_banner: { id: 'pangu_banner', path: 'immortal', utilityScore: 33.4, standaloneWr: 0.0833, mcLift: -0.0207, tags: ['burst', 'immortal', 'shield_break'] },
  ba_jiao_fan: { id: 'ba_jiao_fan', path: 'immortal', utilityScore: 32.2, standaloneWr: 0.1042, mcLift: -0.0388, tags: ['backline', 'burst', 'array_break'] },
  jin_jiao_scissors: { id: 'jin_jiao_scissors', path: 'martial', utilityScore: 26.4, standaloneWr: 0.125, mcLift: -0.0698, tags: ['execute', 'early'] },
  taiji_scroll: { id: 'taiji_scroll', path: 'mystic', utilityScore: 22.6, standaloneWr: 0.0521, mcLift: -0.0304, tags: ['guardian', 'sustain', 'cleanse'] },
  fantian_yin: { id: 'fantian_yin', path: 'martial', utilityScore: 21, standaloneWr: 0.1042, mcLift: -0.0708, tags: ['shield', 'early', 'array_break'] },
  luo_shu_hetu: { id: 'luo_shu_hetu', path: 'mystic', utilityScore: 20.6, standaloneWr: 0.1042, mcLift: -0.072, tags: ['array', 'cycle'] },
  feng_huo_banner: { id: 'feng_huo_banner', path: 'immortal', utilityScore: 16.4, standaloneWr: 0.1042, mcLift: -0.0841, tags: ['burn', 'fire', 'speed'] },
  merit_golden_lotus: { id: 'merit_golden_lotus', path: 'mystic', utilityScore: 13, standaloneWr: 0.0625, mcLift: -0.0649, tags: ['array', 'sustain', 'cleanse'] },
  jin_gang_zhuo: { id: 'jin_gang_zhuo', path: 'martial', utilityScore: 12.9, standaloneWr: 0.0625, mcLift: -0.0653, tags: ['counter', 'frontline'] },
  ren_shen_branch: { id: 'ren_shen_branch', path: 'mystic', utilityScore: 12.7, standaloneWr: 0.0521, mcLift: -0.0589, tags: ['sustain'] },
  huang_jin_rope: { id: 'huang_jin_rope', path: 'mystic', utilityScore: 11, standaloneWr: 0.0729, mcLift: -0.0779, tags: ['cleanse', 'control'] },
  yu_jing_bottle: { id: 'yu_jing_bottle', path: 'mystic', utilityScore: 0, standaloneWr: 0.0521, mcLift: -0.0952, tags: ['sustain'] },
};

export const SCROLL_EMPIRICAL: Readonly<Record<string, ScrollEmpiricalEntry>> = {
  art_divine_focus: { id: 'art_divine_focus', category: 'art', utilityScore: 85, deckDeltaWr: 0.1056, soloDeltaWr: 0.1167, tags: ['art', 'reusable', 'burst'] },
  array_wuxing: { id: 'array_wuxing', category: 'array', utilityScore: 82.9, deckDeltaWr: 0.1444, soloDeltaWr: 0.0667, tags: ['array', 'reaction'] },
  array_jiuqu: { id: 'array_jiuqu', category: 'array', utilityScore: 55.7, deckDeltaWr: 0.0889, soloDeltaWr: 0.05, tags: ['array', 'control', 'rage_drain'] },
  guard_tishen: { id: 'guard_tishen', category: 'guardian', utilityScore: 48.6, deckDeltaWr: 0.1, soloDeltaWr: 0.0167, tags: ['guardian', 'save'] },
  array_zhuxian: { id: 'array_zhuxian', category: 'array', utilityScore: 47.1, deckDeltaWr: 0.0444, soloDeltaWr: 0.075, tags: ['array', 'burst', 'immortal'] },
  guard_qingxin: { id: 'guard_qingxin', category: 'guardian', utilityScore: 37.2, deckDeltaWr: 0.0778, soloDeltaWr: 0.0083, tags: ['guardian', 'cleanse'] },
  guard_dinghai: { id: 'guard_dinghai', category: 'guardian', utilityScore: 37.1, deckDeltaWr: 0.0556, soloDeltaWr: 0.0333, tags: ['guardian', 'boss_ult'] },
  art_break_array: { id: 'art_break_array', category: 'art', utilityScore: 32.8, deckDeltaWr: 0.0444, soloDeltaWr: 0.0333, tags: ['art', 'array_break', 'shield_break'] },
  array_bagua: { id: 'array_bagua', category: 'array', utilityScore: 32.8, deckDeltaWr: 0.0444, soloDeltaWr: 0.0333, tags: ['array', 'counter', 'martial'] },
  guard_jinguang: { id: 'guard_jinguang', category: 'guardian', utilityScore: 32.8, deckDeltaWr: 0.0444, soloDeltaWr: 0.0333, tags: ['guardian', 'aoe_guard'] },
  guard_qimen: { id: 'guard_qimen', category: 'guardian', utilityScore: 31.5, deckDeltaWr: 0.0556, soloDeltaWr: 0.0167, tags: ['guardian', 'backline_guard'] },
  array_liangyi: { id: 'array_liangyi', category: 'array', utilityScore: 28.6, deckDeltaWr: 0.0556, soloDeltaWr: 0.0083, tags: ['array', 'sustain', 'mystic'] },
  art_golden_elixir: { id: 'art_golden_elixir', category: 'art', utilityScore: 18.6, deckDeltaWr: 0.0222, soloDeltaWr: 0.0167, tags: ['art', 'heal', 'cleanse'] },
  art_shift_formation: { id: 'art_shift_formation', category: 'art', utilityScore: 17.1, deckDeltaWr: 0.0111, soloDeltaWr: 0.025, tags: ['art', 'reusable', 'reposition'] },
  art_aegis_bell: { id: 'art_aegis_bell', category: 'art', utilityScore: 15, deckDeltaWr: 0.0278, soloDeltaWr: 0, tags: ['art', 'lifesteal'] },
  art_spirit_breath: { id: 'art_spirit_breath', category: 'art', utilityScore: 12.8, deckDeltaWr: 0.0222, soloDeltaWr: 0, tags: ['art', 'tempo'] },
  art_battle_drum: { id: 'art_battle_drum', category: 'art', utilityScore: 8.6, deckDeltaWr: -0.0111, soloDeltaWr: 0.025, tags: ['art', 'rage'] },
  art_weak_curse: { id: 'art_weak_curse', category: 'art', utilityScore: 7.1, deckDeltaWr: 0, soloDeltaWr: 0.0083, tags: ['art', 'debuff'] },
};

export const EMPIRICAL_META_LINEUPS: readonly EmpiricalMetaLineup[] = [
  {
    id: 'sword_metal',
    name: '诛仙剑阵王牌流',
    shortName: '诛仙剑阵',
    archetype: 'sword_metal',
    tier: 'T0',
    formation: ['fuxi', 'zhao_gongming', 'tieshan', 'hong_haier', 'tongtian', 'laojun'],
    treasures: ['annihilation_mill', 'jade_disc_fate', 'zhuxian_sword_map', 'zi_jin_gourd'],
    scrolls: ['array_wuxing', 'art_divine_focus', 'array_jiuqu', 'art_weak_curse'],
    heldOutWr: 0.9183,
    f80_95Wr: 0.8819,
    maxFloorGe50Wr: 112,
    avgRounds: 8.61,
    applicableScenarios: ['无尽高层攻坚', '高防首领真伤破防攻坚'],
    coreStrategy: '仙法3玄道1共鸣，红孩儿铺灼烧配合通天真火熔甲与剑印爆发，赵公明与铁扇双控怒，老君稳血净化。',
    strengths: ['V6.1 原阵胜率 91.8%', 'V6.1 曾达 112 重天', '水雷与火金双反应高频触发'],
    caution: '高层面对托塔李靖与西行护法时，注意预留通天或铁扇专属牌破阵与控怒。',
    hardestCounters: ['西行护法', '擎天反戈', '焚金裂甲'],
    substitutes: {
      0: [
        { id: 'nuwa', role: 'support', fitScore: 52.15, avgPairLift: 0.0201 },
        { id: 'baize', role: 'support', fitScore: 47.49, avgPairLift: -0.0002 },
        { id: 'jiang_ziya', role: 'support', fitScore: 44.94, avgPairLift: 0.0077 },
      ],
      1: [
        { id: 'nezha', role: 'warrior', fitScore: 49.58, avgPairLift: 0.0024 },
        { id: 'pangu', role: 'tank', fitScore: 45.25, avgPairLift: -0.0021 },
        { id: 'niu_mowang', role: 'warrior', fitScore: 41.3, avgPairLift: 0.0029 },
      ],
      2: [
        { id: 'wen_zhong', role: 'mage', fitScore: 53.44, avgPairLift: 0.0004 },
        { id: 'yunxiao', role: 'mage', fitScore: 52.06, avgPairLift: 0.0065 },
        { id: 'yuanshi', role: 'mage', fitScore: 49.44, avgPairLift: -0.0063 },
      ],
      3: [
        { id: 'wen_zhong', role: 'mage', fitScore: 54.6, avgPairLift: 0.0033 },
        { id: 'yunxiao', role: 'mage', fitScore: 51.4, avgPairLift: 0.0049 },
        { id: 'yuanshi', role: 'mage', fitScore: 50.79, avgPairLift: -0.0029 },
      ],
      4: [
        { id: 'wen_zhong', role: 'mage', fitScore: 52.15, avgPairLift: -0.0029 },
        { id: 'yunxiao', role: 'mage', fitScore: 49.92, avgPairLift: 0.0012 },
        { id: 'yuanshi', role: 'mage', fitScore: 49.01, avgPairLift: -0.0074 },
      ],
      5: [
        { id: 'nuwa', role: 'support', fitScore: 54.06, avgPairLift: 0.0248 },
        { id: 'baize', role: 'support', fitScore: 46.7, avgPairLift: -0.0021 },
        { id: 'jiang_ziya', role: 'support', fitScore: 46.42, avgPairLift: 0.0113 },
      ],
    },
  },
  {
    id: 'control_drain',
    name: '控场断怒压制流',
    shortName: '控场断怒',
    archetype: 'control_drain',
    tier: 'T0',
    formation: ['yuanshi', 'laojun', 'wen_zhong', 'fuxi', 'zhao_gongming', 'baize'],
    treasures: ['annihilation_mill', 'zhuxian_sword_map', 'jade_disc_fate', 'dinghai_pearls'],
    scrolls: ['art_spirit_breath', 'art_divine_focus', 'art_shift_formation', 'array_zhuxian'],
    heldOutWr: 0.9033,
    f80_95Wr: 0.8889,
    maxFloorGe50Wr: 110,
    avgRounds: 8.49,
    applicableScenarios: ['压制首领绝技节奏', '不依赖灼烧的泛用控场体系'],
    coreStrategy: '赵公明潮湿接闻仲与元始雷击感电回怒，白泽伏羲双破绽拉满暴击爆发，全程封锁敌方绝技。',
    strengths: ['V6.1 第 80–95 层胜率 88.9%', '破绽配合水雷控怒', '不依赖灼烧，泛用性极佳'],
    caution: '面对西行护法解控或擎天反戈反伤时，优先用灭世大磨与兵主加持集火点破核心。',
    hardestCounters: ['西行护法', '擎天反戈', '莲台渡厄'],
    substitutes: {
      0: [
        { id: 'hong_haier', role: 'mage', fitScore: 73.55, avgPairLift: -0.0082 },
        { id: 'tongtian', role: 'mage', fitScore: 64.92, avgPairLift: 0.0025 },
        { id: 'yunxiao', role: 'mage', fitScore: 54.16, avgPairLift: 0.0118 },
      ],
      1: [
        { id: 'hong_haier', role: 'mage', fitScore: 62.63, avgPairLift: -0.018 },
        { id: 'tongtian', role: 'mage', fitScore: 55.7, avgPairLift: -0.0031 },
        { id: 'yunxiao', role: 'mage', fitScore: 49.07, avgPairLift: 0.0166 },
      ],
      2: [
        { id: 'hong_haier', role: 'mage', fitScore: 74.26, avgPairLift: -0.0064 },
        { id: 'tongtian', role: 'mage', fitScore: 64.96, avgPairLift: 0.0026 },
        { id: 'yunxiao', role: 'mage', fitScore: 51.75, avgPairLift: 0.0058 },
      ],
      3: [
        { id: 'hong_haier', role: 'mage', fitScore: 65.07, avgPairLift: -0.0119 },
        { id: 'tongtian', role: 'mage', fitScore: 57.23, avgPairLift: 0.0008 },
        { id: 'yunxiao', role: 'mage', fitScore: 46.94, avgPairLift: 0.0112 },
      ],
      4: [
        { id: 'pangu', role: 'tank', fitScore: 49.18, avgPairLift: 0.0077 },
        { id: 'nezha', role: 'warrior', fitScore: 48.62, avgPairLift: 0.0001 },
        { id: 'hong_haier', role: 'mage', fitScore: 44.9, avgPairLift: -0.0173 },
      ],
      5: [
        { id: 'hong_haier', role: 'mage', fitScore: 65.03, avgPairLift: -0.012 },
        { id: 'tongtian', role: 'mage', fitScore: 56.52, avgPairLift: -0.001 },
        { id: 'yunxiao', role: 'mage', fitScore: 47.5, avgPairLift: 0.0127 },
      ],
    },
  },
  {
    id: 'budget_non_origin',
    name: '无太初平民战神阵',
    shortName: '无太初战神',
    archetype: 'budget_non_origin',
    tier: 'T0',
    formation: ['zhao_gongming', 'nezha', 'wen_zhong', 'hong_haier', 'baize', 'jiang_ziya'],
    treasures: ['qian_kun_ding', 'annihilation_mill', 'zi_jin_gourd', 'jade_disc_fate'],
    scrolls: ['array_wuxing', 'art_golden_elixir', 'art_break_array', 'array_liangyi'],
    heldOutWr: 0.8917,
    f80_95Wr: 0.8264,
    maxFloorGe50Wr: 112,
    avgRounds: 9.92,
    applicableScenarios: ['零太初开荒与中后期过渡', '天曜与神品低成本高上限'],
    coreStrategy: '零太初却拥有三才归元 2-1-1 共鸣，水雷感电与火金熔甲齐鸣，哪吒+破阵玄光锥双保险破阵。',
    strengths: ['原阵无需太初神将', 'V6.1 曾达 112 重天', '自带破阵与双体系五行联动'],
    caution: '遇到莲台渡厄与西行护法等高回复敌军时，宜集中红孩儿与哪吒爆发速破后排。',
    hardestCounters: ['莲台渡厄', '西行护法', '两仪玄甲'],
    substitutes: {
      0: [
        { id: 'pangu', role: 'tank', fitScore: 50.03, avgPairLift: 0.0099 },
        { id: 'tongtian', role: 'mage', fitScore: 40.52, avgPairLift: 0.004 },
        { id: 'niu_mowang', role: 'warrior', fitScore: 39.27, avgPairLift: -0.0022 },
      ],
      1: [
        { id: 'pangu', role: 'tank', fitScore: 48.64, avgPairLift: 0.0064 },
        { id: 'tongtian', role: 'mage', fitScore: 41.33, avgPairLift: 0.006 },
        { id: 'niu_mowang', role: 'warrior', fitScore: 41.07, avgPairLift: 0.0023 },
      ],
      2: [
        { id: 'tongtian', role: 'mage', fitScore: 66.48, avgPairLift: 0.0064 },
        { id: 'yunxiao', role: 'mage', fitScore: 51.26, avgPairLift: 0.0046 },
        { id: 'yuanshi', role: 'mage', fitScore: 50.9, avgPairLift: -0.0026 },
      ],
      3: [
        { id: 'tongtian', role: 'mage', fitScore: 65.35, avgPairLift: 0.0036 },
        { id: 'yunxiao', role: 'mage', fitScore: 54.43, avgPairLift: 0.0125 },
        { id: 'yuanshi', role: 'mage', fitScore: 53.74, avgPairLift: 0.0045 },
      ],
      4: [
        { id: 'tongtian', role: 'mage', fitScore: 58.04, avgPairLift: 0.0028 },
        { id: 'fuxi', role: 'support', fitScore: 56.12, avgPairLift: -0.001 },
        { id: 'nuwa', role: 'support', fitScore: 50.34, avgPairLift: 0.0155 },
      ],
      5: [
        { id: 'tongtian', role: 'mage', fitScore: 56.21, avgPairLift: -0.0018 },
        { id: 'fuxi', role: 'support', fitScore: 55.16, avgPairLift: -0.0034 },
        { id: 'nuwa', role: 'support', fitScore: 51.5, avgPairLift: 0.0185 },
      ],
    },
  },
  {
    id: 'burn_melt',
    name: '三昧焚天连携流',
    shortName: '三昧焚天',
    archetype: 'burn_melt',
    tier: 'T0',
    formation: ['hong_haier', 'nezha', 'niu_mowang', 'wen_zhong', 'yunxiao', 'laojun'],
    treasures: ['annihilation_mill', 'jade_disc_fate', 'qian_kun_ding', 'feng_huo_banner'],
    scrolls: ['art_shift_formation', 'art_divine_focus', 'array_bagua', 'array_wuxing'],
    heldOutWr: 0.8917,
    f80_95Wr: 0.8264,
    maxFloorGe50Wr: 112,
    avgRounds: 10.25,
    applicableScenarios: ['高血首领灼烧融解', '快速破盾压血推进'],
    coreStrategy: '红孩儿与哪吒双火叠烧，牛魔王重击触发震岳崩岩双倍破盾，云霄闻仲水雷控怒。',
    strengths: ['高盾首领克星（双倍破盾+真伤）', '三才归元强化五行反应', 'V6.1 第 40–75 层胜率 100%'],
    caution: '高层遇到托塔李靖或频繁净化的对手，留牛魔王与哪吒的绝技破盾。',
    hardestCounters: ['西行护法', '万妖蚀骨', '两仪玄甲'],
    substitutes: {
      0: [
        { id: 'tongtian', role: 'mage', fitScore: 63.86, avgPairLift: -0.0002 },
        { id: 'yuanshi', role: 'mage', fitScore: 56.06, avgPairLift: 0.0102 },
        { id: 'fuxi', role: 'support', fitScore: 53.87, avgPairLift: 0.0109 },
      ],
      1: [
        { id: 'zhao_gongming', role: 'warrior', fitScore: 58.57, avgPairLift: 0.0065 },
        { id: 'pangu', role: 'tank', fitScore: 47.25, avgPairLift: 0.0029 },
        { id: 'tongtian', role: 'mage', fitScore: 39.83, avgPairLift: 0.0023 },
      ],
      2: [
        { id: 'zhao_gongming', role: 'warrior', fitScore: 58.54, avgPairLift: 0.0065 },
        { id: 'pangu', role: 'tank', fitScore: 47.75, avgPairLift: 0.0042 },
        { id: 'tongtian', role: 'mage', fitScore: 41.07, avgPairLift: 0.0053 },
      ],
      3: [
        { id: 'tongtian', role: 'mage', fitScore: 64.99, avgPairLift: 0.0026 },
        { id: 'yuanshi', role: 'mage', fitScore: 53.22, avgPairLift: 0.0031 },
        { id: 'fuxi', role: 'support', fitScore: 52.74, avgPairLift: 0.0081 },
      ],
      4: [
        { id: 'tongtian', role: 'mage', fitScore: 61.99, avgPairLift: -0.0048 },
        { id: 'yuanshi', role: 'mage', fitScore: 52.04, avgPairLift: 0.0002 },
        { id: 'fuxi', role: 'support', fitScore: 51.11, avgPairLift: 0.004 },
      ],
      5: [
        { id: 'fuxi', role: 'support', fitScore: 58.86, avgPairLift: 0.0059 },
        { id: 'tongtian', role: 'mage', fitScore: 55.72, avgPairLift: -0.003 },
        { id: 'nuwa', role: 'support', fitScore: 51.14, avgPairLift: 0.0175 },
      ],
    },
  },
  {
    id: 'water_thunder',
    name: '水雷感电回怒流',
    shortName: '水雷感电',
    archetype: 'water_thunder',
    tier: 'T0',
    formation: ['yunxiao', 'zhao_gongming', 'wen_zhong', 'fuxi', 'yuanshi', 'laojun'],
    treasures: ['dinghai_pearls', 'jade_disc_fate', 'annihilation_mill', 'zhuxian_sword_map'],
    scrolls: ['art_weak_curse', 'art_divine_focus', 'array_wuxing', 'art_aegis_bell'],
    heldOutWr: 0.8883,
    f80_95Wr: 0.8472,
    maxFloorGe50Wr: 112,
    avgRounds: 9.09,
    applicableScenarios: ['中高层群攻清场与全队高速回怒', '克制敌方多单位铺场'],
    coreStrategy: '云霄与赵公明双潮湿控怒，闻仲、元始、伏羲三雷轰击高频触发水雷感电，定海神珠放大连锁回怒。',
    strengths: ['V6.1 第 40–55 层平均 4 轮', '双潮湿接雷击传导', '擅长群体清场'],
    caution: '面对李靖高抗或强解控敌军时，可用兵主加持集中压低主目标防线。',
    hardestCounters: ['西行护法', '万妖蚀骨', '两仪玄甲'],
    substitutes: {
      0: [
        { id: 'hong_haier', role: 'mage', fitScore: 72.03, avgPairLift: -0.012 },
        { id: 'tongtian', role: 'mage', fitScore: 63.52, avgPairLift: -0.001 },
        { id: 'tieshan', role: 'mage', fitScore: 44.58, avgPairLift: -0.006 },
      ],
      1: [
        { id: 'nezha', role: 'warrior', fitScore: 49.45, avgPairLift: 0.0021 },
        { id: 'pangu', role: 'tank', fitScore: 48.85, avgPairLift: 0.0069 },
        { id: 'hong_haier', role: 'mage', fitScore: 46.63, avgPairLift: -0.0129 },
      ],
      2: [
        { id: 'hong_haier', role: 'mage', fitScore: 75.99, avgPairLift: -0.002 },
        { id: 'tongtian', role: 'mage', fitScore: 66.51, avgPairLift: 0.0065 },
        { id: 'tieshan', role: 'mage', fitScore: 46.73, avgPairLift: -0.0006 },
      ],
      3: [
        { id: 'hong_haier', role: 'mage', fitScore: 66.8, avgPairLift: -0.0075 },
        { id: 'tongtian', role: 'mage', fitScore: 58.79, avgPairLift: 0.0046 },
        { id: 'baize', role: 'support', fitScore: 50.18, avgPairLift: 0.0066 },
      ],
      4: [
        { id: 'hong_haier', role: 'mage', fitScore: 75.28, avgPairLift: -0.0038 },
        { id: 'tongtian', role: 'mage', fitScore: 66.47, avgPairLift: 0.0064 },
        { id: 'tieshan', role: 'mage', fitScore: 45.83, avgPairLift: -0.0029 },
      ],
      5: [
        { id: 'hong_haier', role: 'mage', fitScore: 64.36, avgPairLift: -0.0136 },
        { id: 'tongtian', role: 'mage', fitScore: 57.25, avgPairLift: 0.0008 },
        { id: 'baize', role: 'support', fitScore: 49.4, avgPairLift: 0.0046 },
      ],
    },
  },
  {
    id: 'nuwa_protect',
    name: '女娲灵契护阵流',
    shortName: '女娲灵契',
    archetype: 'nuwa_protect',
    tier: 'T0',
    formation: ['yuanshi', 'zhao_gongming', 'wen_zhong', 'nuwa', 'fuxi', 'tongtian'],
    treasures: ['annihilation_mill', 'zhuxian_sword_map', 'jade_disc_fate', 'dinghai_pearls'],
    scrolls: ['guard_jinguang', 'art_battle_drum', 'array_wuxing', 'array_zhuxian'],
    heldOutWr: 0.8733,
    f80_95Wr: 0.7917,
    maxFloorGe50Wr: 110,
    avgRounds: 9.36,
    applicableScenarios: ['女娲通天补天灵契保核', '高压生存与防暴毙稳推'],
    coreStrategy: '赵公明和闻仲控怒，女娲护住主攻。女娲证道后，主攻满契又有蓄势时，打出攻击型专属技即可穿盾爆发。',
    strengths: ['防暴毙容错极高（女娲补天救场）', '赵公明与闻仲联手控怒', '推图稳健，中高层通吃'],
    caution: '爆发消耗2层补天契。主攻残血时，可先留契救急。',
    hardestCounters: ['西行护法', '万妖蚀骨', '两仪玄甲'],
    substitutes: {
      0: [
        { id: 'hong_haier', role: 'mage', fitScore: 79.5, avgPairLift: 0.0067 },
        { id: 'yunxiao', role: 'mage', fitScore: 54.02, avgPairLift: 0.0114 },
        { id: 'tieshan', role: 'mage', fitScore: 46.5, avgPairLift: -0.0012 },
      ],
      1: [
        { id: 'hong_haier', role: 'mage', fitScore: 50.85, avgPairLift: -0.0024 },
        { id: 'nezha', role: 'warrior', fitScore: 48.3, avgPairLift: -0.0007 },
        { id: 'pangu', role: 'tank', fitScore: 45.16, avgPairLift: -0.0023 },
      ],
      2: [
        { id: 'hong_haier', role: 'mage', fitScore: 80.21, avgPairLift: 0.0085 },
        { id: 'yunxiao', role: 'mage', fitScore: 51.61, avgPairLift: 0.0054 },
        { id: 'tieshan', role: 'mage', fitScore: 47.41, avgPairLift: 0.001 },
      ],
      3: [
        { id: 'hong_haier', role: 'mage', fitScore: 63.98, avgPairLift: -0.0146 },
        { id: 'yunxiao', role: 'mage', fitScore: 50.14, avgPairLift: 0.0192 },
        { id: 'baize', role: 'support', fitScore: 48.91, avgPairLift: 0.0034 },
      ],
      4: [
        { id: 'hong_haier', role: 'mage', fitScore: 71.02, avgPairLift: 0.003 },
        { id: 'baize', role: 'support', fitScore: 50.8, avgPairLift: 0.0081 },
        { id: 'yunxiao', role: 'mage', fitScore: 46.79, avgPairLift: 0.0109 },
      ],
      5: [
        { id: 'hong_haier', role: 'mage', fitScore: 76.63, avgPairLift: -0.0005 },
        { id: 'yunxiao', role: 'mage', fitScore: 53.3, avgPairLift: 0.0096 },
        { id: 'tieshan', role: 'mage', fitScore: 44.2, avgPairLift: -0.007 },
      ],
    },
  },
];
