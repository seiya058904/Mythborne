import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from '../engine/limits';
import { FIELD_NOTES, type FieldNote } from './fieldNotes';
import { ASCENSIONS } from './apotheosis';
import { DEITIES, getSkillMultiplier, PLAYABLE_DEITY_IDS } from './deities';
import { formatScrollUnlockSource, SECRET_SCROLLS } from './scrolls';
import { computeResonance, getTreasureActiveMultiplier, getTreasurePassiveValue, TREASURES, TREASURE_TIER_INFO } from './treasures';
import { corePressure, suppliesShields } from '../engine/battleLinks';
import { computeSynergies } from '../engine/battleSummaryHelpers';
import { BONDS, bondStats } from '../engine/bonds';
import { hasCard, slotsOf } from '../engine/loadout';
import { computeDeityStats, growthCap } from '../engine/progression';
import { assess, AXES, type Profile } from '../engine/skillValue';
import { cardPower, treasurePower } from '../engine/power';
import type { ElementType, OwnedDeity, OwnedTreasure, PathType, RoleType, SaveSlotData, StageDef } from '../types';

/**
 * Historical V6.1 presets, held-out rates and search priors. The lineup
 * discovery run predates the four Origin buffs. Do not report it as V7.
 */

export type HeroMechanicTag =
  | 'burn'
  | 'wet'
  | 'shock'
  | 'sword_mark'
  | 'shield_break'
  | 'array_break'
  | 'cleanse'
  | 'cc_save'
  | 'backline_snipe'
  | 'protect'
  | 'rage_drain'
  | 'rage_battery'
  | 'carry';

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
  role: RoleType;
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
    tags: ['sword_mark', 'array_break', 'carry'],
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

// ==============================================================================
// Free search keeps measured team priors. Repairing a specific vacancy
// instead values the remaining team's coverage and the candidate's training.
// ==============================================================================

export type RecommendationMode = 'best_owned' | 'stage_counter' | 'meta_top';
export type AdoptScope = 'full' | 'formation_only';

export interface LineupLoadout {
  formation: Array<string | null>;
  equippedTreasures: [string | null, string | null, string | null, string | null];
  deckScrolls: string[];
}

export interface SubstitutionNote {
  kind: 'deity' | 'treasure' | 'scroll';
  slot: number;
  idealId: string;
  substituteId: string | null;
  reason: string;
}

export interface SynergyBadge {
  kind: 'resonance' | 'bond' | 'heartlink' | 'pangu_cover' | 'aobing_scales' | 'reaction' | 'counter' | 'relic';
  label: string;
  tone: 'gold' | 'jade' | 'ice' | 'ember' | 'violet';
}

export interface LineupRecommendation {
  id: string;
  mode: RecommendationMode;
  title: string;
  shortTitle: string;
  tierTag?: string;
  ownershipNote?: string;
  ideal: LineupLoadout;
  playable: LineupLoadout;
  substitutions: SubstitutionNote[];
  badges: SynergyBadge[];
  rationale: {
    core: string;
    strengths: string[];
    caution: string;
  };
  diff: {
    heroesChanged: number;
    treasuresChanged: number;
    scrollsChanged: number;
    identical: boolean;
  };
}

export interface StageProfile {
  tier: 'early_campaign' | 'late_campaign' | 'mid_endless' | 'high_endless';
  endlessFloor: number;
  hasBoss: boolean;
  bossId: string | null;
  hasEnemyArray: boolean;
  hasHeavyShields: boolean;
  hasBacklineSnipers: boolean;
  hasHeavyDebuff: boolean;
  hasEnemyHealers: boolean;
  hasColumnLock: boolean;
  hasAoEBossUlt: boolean;
  burnCasters: number;
  companyName: string | null;
  lanePressure: [number, number, number];
  enemyElements: Partial<Record<ElementType, number>>;
}

interface HeroCacheEntry {
  index: number;
  pair: Float64Array;
  share: Profile;
  readiness: number;
  healer: boolean;
  id: string;
  owned: OwnedDeity;
  stats: ReturnType<typeof computeDeityStats>;
  pressure: number;
  growthRatio: number;
  baseQuality: number;
  counterAffinity: number;
  frontSuitability: number;
  tankiness: number;
  tags: ReadonlySet<HeroMechanicTag>;
  bondBit: number;
  seedMask: number;
  elemIdx: number;
  hasBasicAtk: boolean;
  isFrontRole: boolean;
  isSustainAnchor: boolean;
  isPureHealer: boolean;
  isPureDefender: boolean;
  isLowBurst: boolean;
  isHighBurst: boolean;
  burst: number;
  control: number;
  survival: number;
  sustain: number;
  highEndless: number;
  tagMask: number;
}

const TAG_ARRAY_BREAK = 1;
const TAG_SHIELD_BREAK = 2;
const TAG_CLEANSE = 4;
const TAG_BACKLINE_SNIPE = 8;
const TAG_RAGE_DRAIN = 16;
const TAG_RAGE_BATTERY = 32;
const ELEM_INDEX: Record<ElementType, number> = { metal: 0, wood: 1, water: 2, fire: 3, earth: 4, thunder: 5 };
// Precompute member masks once. Avoid allocating a new set for every candidate team.
const memberBit = new Map([...new Set(BONDS.flatMap(b => b.members))].map((id,i) => [id, 1 << i]));
const bondScores = BONDS.map(b => ({
  mask: b.members.reduce((mask,id) => mask | memberBit.get(id)!, 0),
  // 紫霄 adds starting rage to the same three beneficiaries as 三清.
  // Do not give a second full stat-bond premium for those three slots.
  score: b.id==='zixiao' ? 8 : {SSS:40, SS:22, S:17, A:13}[b.rank],
}));

type SearchEmphasis = 'balanced' | 'sustain_control' | 'burst_tempo' | 'stage_counter';

const ASCENT_MULT: Record<string, number> = { gold: 1.27, prism: 1.32, legend: 1.39, origin: 1.29 };
const MAX_LV50_SCALE = (1 + 49 * 0.088) * (1 + 4 * 0.14) * (1 + 4 * 0.16) * 1.32;
const PURE_HEALERS: Record<string, 1> = { nuwa: 1, guanyin: 1, tang_sanzang: 1 };
const PURE_DEFENDERS: Record<string, 1> = { sha_wujing: 1, zhu_bajie: 1, ao_bing: 1 };
const HEAVY_SHIELD_ENEMIES: Record<string, 1> = {
  boss_aobing: 1, boss_lijing: 1, boss_niumowang: 1, enemy_sky_guard: 1,
  ao_bing: 1, pangu: 1, sha_wujing: 1, guanyin: 1, xifang: 1,
};
const HEAVY_DEBUFF_ENEMIES: Record<string, 1> = {
  boss_lijing: 1, boss_wenzhong: 1, boss_luohou: 1, wen_zhong: 1, shen_gongbao: 1,
  hong_haier: 1, yunxiao: 1, tieshan: 1, enemy_chaos_fiend: 1, enemy_thunder_warden: 1,
  baize: 1, yuanshi: 1, donghuang: 1, yuhuang: 1, kunpeng: 1,
};
const PHASE2_ARRAY_BOSSES: Record<string, 1> = { boss_wenzhong: 1, boss_luohou: 1 };
const ELEMENT_COUNTER_MAP: Partial<Record<ElementType, ElementType>> = {
  fire: 'water', metal: 'fire', wood: 'metal', earth: 'wood', water: 'earth',
};

const ENDLESS_COMPANY_HINTS: Record<
  string,
  { focus: string; caution: string; preferScrolls?: string[]; preferTags?: HeroMechanicTag[] }
> = {
  沧海引雷: {
    focus: '防闻仲借水雷感电回怒，优先净化潮湿并压制敌方雷系',
    caution: '留好清心玉镜诀或净化手牌，避免被敌方水雷连续刷满怒气。',
    preferScrolls: ['guard_qingxin', 'art_break_array', 'array_jiuqu'],
    preferTags: ['cleanse', 'rage_drain'],
  },
  三昧连营: {
    focus: '分散同列抗烧并快速压低红孩儿与铁扇输出',
    caution: '敌方灼烧会蔓延同列，优先控怒或清减益避免持续掉血。',
    preferScrolls: ['guard_qingxin', 'guard_dinghai', 'art_break_array'],
    preferTags: ['cleanse', 'rage_drain', 'carry'],
  },
  两仪玄甲: {
    focus: '敖丙护盾厚，先削盾，再集火他保护的后排',
    caution: '两仪玄甲叠盾极厚，务必先破敌阵与护盾再倾泻主力绝技。',
    preferScrolls: ['art_break_array', 'array_wuxing', 'art_divine_focus'],
    preferTags: ['shield_break', 'array_break', 'carry'],
  },
  穿云猎阵: {
    focus: '杨戬、后羿直击后排，优先保护输出位',
    caution: '奇门截影阵与前排盘古/护盾可有效化解敌方穿排点杀。',
    preferScrolls: ['guard_qimen', 'guard_tishen', 'art_break_array'],
    preferTags: ['protect', 'carry'],
  },
  逆流断法: {
    focus: '云霄与赵公明高频削怒，需配回怒辅助或高循环专属牌抢节奏',
    caution: '保留回怒或高爆发专属牌抢先出手，防止主力被连续断怒。',
    preferScrolls: ['art_spirit_breath', 'art_divine_focus', 'array_wuxing'],
    preferTags: ['rage_battery', 'carry'],
  },
  补天灵契: {
    focus: '女娲擅长恢复，先压怒气，再集中爆发',
    caution: '切忌堆叠过多纯守御辅助，保持高输出与控怒速破后排女娲。',
    preferScrolls: ['art_divine_focus', 'array_jiuqu', 'art_break_array'],
    preferTags: ['carry', 'backline_snipe', 'rage_drain'],
  },
  金鸣剑雨: {
    focus: '通天续剑印叠加爆发，优先控怒净化并伏置护法防暴毙',
    caution: '定海镇魂印与清心玉镜诀可打断金系爆发链，防剑印叠层秒杀。',
    preferScrolls: ['guard_dinghai', 'guard_qingxin', 'array_jiuqu'],
    preferTags: ['rage_drain', 'cleanse'],
  },
  万妖蚀骨: {
    focus: '申公豹与白泽会叠加减益，优先净化破绽',
    caution: '及时触发清心玉镜诀或老君/女娲净化，防止敌方叠加破绽破防。',
    preferScrolls: ['guard_qingxin', 'art_divine_focus', 'array_wuxing'],
    preferTags: ['cleanse', 'carry'],
  },
  摧城破阵: {
    focus: '牛魔王破盾后会追击，优先压制怒气',
    caution: '牛魔王破盾会回怒追真伤，前排血线危急时靠护法与控怒兜底。',
    preferScrolls: ['guard_tishen', 'guard_dinghai', 'array_jiuqu'],
    preferTags: ['rage_drain', 'carry'],
  },
  莲台渡厄: {
    focus: '观音会把多余治疗转成护盾，优先集火治疗位',
    caution: '赶在下一次治疗前集火，先打掉一人。',
    preferScrolls: ['art_divine_focus', 'array_wuxing', 'array_jiuqu'],
    preferTags: ['carry', 'shield_break', 'rage_drain'],
  },
  八卦天罚: {
    focus: '伏羲护阵加元始驱散，先破敌阵触发反噬再打爆发',
    caution: '开局优先交破阵玄光锥或破阵专属牌瓦解敌方强化阵眼。',
    preferScrolls: ['art_break_array', 'guard_dinghai', 'array_wuxing'],
    preferTags: ['array_break', 'carry'],
  },
  龙鳞惊涛: {
    focus: '敖丙护列配雷震子引雷传导，净化潮湿并集火断链',
    caution: '尽早净化潮湿或控住雷震子怒气，打断敌方水雷连锁溅射。',
    preferScrolls: ['guard_qingxin', 'art_break_array', 'array_wuxing'],
    preferTags: ['cleanse', 'rage_drain'],
  },
  西行护法: {
    focus: '唐僧每轮能解控一次，先削怒，再集中火力',
    caution: '唐僧会抵消单次硬控，以高伤真伤、削怒与破阵强压其防线。',
    preferScrolls: ['art_divine_focus', 'array_wuxing', 'array_jiuqu'],
    preferTags: ['carry', 'rage_drain', 'shield_break'],
  },
  焚金裂甲: {
    focus: '红孩儿配通天先火后金熔甲，带清心与护法防首轮暴击崩盘',
    caution: '优先压制敌方灼烧与剑印节奏，善用清心玉镜诀或替身草人诀兜底。',
    preferScrolls: ['guard_qingxin', 'guard_tishen', 'array_jiuqu'],
    preferTags: ['cleanse', 'rage_drain'],
  },
  擎天反戈: {
    focus: '盘古代受与刑天反击压力大，重真伤爆发、破盾与稳血',
    caution: '避免盲目平摊小伤害触发刑天连反，用高爆发与破盾直击主核。',
    preferScrolls: ['art_divine_focus', 'array_wuxing', 'guard_tishen'],
    preferTags: ['carry', 'shield_break', 'cleanse'],
  },
  风雷夺旗: {
    focus: '铁扇控怒反烧配闻仲感电，带净化与控怒抢占出手权',
    caution: '注意净化感电与减益，利用高爆发和兵主加持快速击溃雷系核心。',
    preferScrolls: ['guard_qingxin', 'art_divine_focus', 'array_wuxing'],
    preferTags: ['cleanse', 'rage_drain', 'carry'],
  },
};

export function analyzeStage(st: StageDef): StageProfile {
  const endlessFloor = st.chapter === 6 ? st.stageNum : 0;
  const tier: StageProfile['tier'] =
    endlessFloor >= 40
      ? 'high_endless'
      : endlessFloor > 0
        ? 'mid_endless'
        : st.recommendedLv >= 22
          ? 'late_campaign'
          : 'early_campaign';

  const boss = st.enemies.find((e) => e.isBoss);
  const bossId = boss?.deityId ?? null;
  const enemyIds = st.enemies.map((e) => e.deityId);
  const lanePressure: [number, number, number] = [0, 0, 0];
  const enemyElements: Partial<Record<ElementType, number>> = {};
  let hasBacklineSnipers=false,hasEnemyHealers=false,hasColumnLock=false,hasAoEBossUlt=false,burnCasters=0;

  for (const e of st.enemies) {
    const def = DEITIES[e.deityId];
    if (!def) continue;
    // Enemy rotations use only their basic and ultimate, never the player's
    // exclusive card. A single-target boss ultimate cannot trigger 金光护体.
    for(const skill of [def.basic,def.ultimate]) {
      if(skill.target==='back_enemy')hasBacklineSnipers=true;
      if(skill.target==='enemy_col')hasColumnLock=true;
      if(skill.healRatio)hasEnemyHealers=true;
    }
    if([def.basic,def.ultimate].some(sk=>sk.statuses?.some(st=>st.kind==='burn'&&!st.onSelf)))burnCasters++;
    if(e.isBoss&&['enemy_row','enemy_col','all_enemies'].includes(def.ultimate.target))hasAoEBossUlt=true;
    const w = (e.isBoss ? 2.1 : 1) * def.baseStats.atk * (e.atkMult ?? 1);
    lanePressure[e.slot % 3] += w;
    enemyElements[def.element] = (enemyElements[def.element] ?? 0) + (e.isBoss ? 2 : 1);
  }

  const companyName = st.chapter === 6 ? st.tacticalTip.split(' · ')[0] || null : null;

  return {
    tier,
    endlessFloor,
    hasBoss: !!boss,
    bossId,
    hasEnemyArray: !!st.enemyArrayId || (!!bossId && !!PHASE2_ARRAY_BOSSES[bossId]),
    hasHeavyShields:
      enemyIds.some((id) => !!HEAVY_SHIELD_ENEMIES[id]) ||
      st.enemyArrayId === 'array_liangyi' ||
      st.enemyArrayId === 'array_bagua',
    hasBacklineSnipers,
    hasHeavyDebuff: enemyIds.some((id) => !!HEAVY_DEBUFF_ENEMIES[id]),
    hasEnemyHealers,
    hasColumnLock,
    hasAoEBossUlt,
    burnCasters,
    companyName,
    lanePressure,
    enemyElements,
  };
}

function heroGrowthRatio(owned: OwnedDeity): number {
  const rank = ASCENSIONS[owned.id]?.rank ?? 'prism';
  const ascent = ASCENT_MULT[rank] ?? 1.3;
  const lvScale = 1 + (owned.level - 1) * 0.088;
  const starScale = 1 + (owned.stars - 1) * 0.14;
  const realmScale = 1 + owned.realm * 0.16;
  const skillScale = getSkillMultiplier(owned.skillLv);
  const awakenFactor = owned.awakened ? 1.0 : 1 / (ascent * 1.07);
  return Math.max(0.05, ((lvScale * starScale * realmScale * skillScale) / MAX_LV50_SCALE) * awakenFactor);
}

function treasureReadiness(o: OwnedTreasure): number {
  const def = TREASURES[o.id];
  if (!def) return 0.5;
  const activeRatio = getTreasureActiveMultiplier(o.level, o.refine) / getTreasureActiveMultiplier(20, 5);
  const maxPassive = Math.max(0.0001, getTreasurePassiveValue(def, 20, 5));
  const passiveRatio = getTreasurePassiveValue(def, o.level, o.refine) / maxPassive;
  return 0.62 + 0.38 * (activeRatio * 0.5 + passiveRatio * 0.5);
}

let heroSeedsCache: Map<string, Set<string>> | null = null;
function heroSeeds(id: string): Set<string> {
  if (!heroSeedsCache) heroSeedsCache = new Map<string, Set<string>>();
  let s = heroSeedsCache.get(id);
  if (!s) {
    s = new Set<string>();
    const def = DEITIES[id];
    if (def) {
      for (const sk of [def.basic, def.ultimate, def.exclusive.skill]) {
        for (const st of sk.statuses ?? []) {
          if (!st.onSelf) s.add(st.kind);
        }
      }
    }
    heroSeedsCache.set(id, s);
  }
  return s;
}

function detectTeamReactions(heroes: string[]): Array<{ kind: 'electro' | 'melt' | 'bloom' | 'shatter'; label: string }> {
  const hasWet = heroes.some((id) => heroSeeds(id).has('wet'));
  const hasBurn = heroes.some((id) => heroSeeds(id).has('burn'));
  const hasShock = heroes.some((id) => heroSeeds(id).has('shock'));
  const hasThunder = heroes.some((id) => DEITIES[id]?.element === 'thunder');
  const hasMetal = heroes.some((id) => DEITIES[id]?.element === 'metal' && DEITIES[id].basic.power > 0);
  const hasWood = heroes.some((id) => DEITIES[id]?.element === 'wood' && DEITIES[id].basic.power > 0);
  const hasEarth = heroes.some((id) => DEITIES[id]?.element === 'earth' && DEITIES[id].basic.power > 0);

  const out: Array<{ kind: 'electro' | 'melt' | 'bloom' | 'shatter'; label: string }> = [];
  if (hasWet && hasThunder) out.push({ kind: 'electro', label: '水雷感电' });
  if (hasBurn && hasMetal) out.push({ kind: 'melt', label: '真火熔甲' });
  if ((hasBurn || hasShock) && hasEarth) out.push({ kind: 'shatter', label: '震岳崩岩' });
  if (hasWet && hasWood) out.push({ kind: 'bloom', label: '灵木滋养' });
  return out;
}

function healsTeam(id: string) {
  const def = DEITIES[id];
  return [def.basic,def.ultimate,def.exclusive.skill].some(sk=>sk.healRatio &&
    (sk.allyTarget==='all'||sk.target==='all_allies'||sk.target==='all_enemies'));
}

// Live mechanics are shared by team selection, scroll selection and visible badges.
// Keep V6.1's tags and recorded results intact, including its original omissions.
const activeTags = new Map<string, Set<HeroMechanicTag>>();
export function lineupTags(id: string, awakened = false): ReadonlySet<HeroMechanicTag> {
  const key = awakened ? id + ':awakened' : id;
  const cached = activeTags.get(key);
  if (cached) return cached;
  const def = DEITIES[id];
  const tags = new Set<HeroMechanicTag>();
  for (const skill of [def.basic, def.ultimate, def.exclusive.skill]) {
    if (skill.breakArray) tags.add('array_break');
    if (skill.ignoreShield || skill.shieldBreakerMult) tags.add('shield_break');
    if (skill.cleanseCount) tags.add('cleanse');
    if (skill.rageDrain) tags.add('rage_drain');
    if (skill.rageGrant) tags.add('rage_battery');
    if (skill.target === 'back_enemy') tags.add('backline_snipe');
    if (skill.shieldRatio || skill.selfShieldMaxHpRatio || skill.statuses?.some(st => st.kind === 'taunt')) tags.add('protect');
    for (const st of skill.statuses ?? []) {
      if (!st.onSelf && (st.kind === 'shock' || st.kind === 'burn' || st.kind === 'wet' || st.kind === 'sword_mark')) tags.add(st.kind);
    }
  }
  // Passive and conditional effects resolved outside SkillSpec.
  if (id === 'zhu_bajie') tags.add('cleanse');
  if (id === 'fuxi') tags.add('rage_drain');
  if (id === 'wen_zhong' || id === 'xifang' || id === 'ao_bing' || (awakened && (id === 'yunxiao' || id === 'nuwa'))) tags.add('rage_battery');
  if (awakened && id === 'hongjun') tags.add('shield_break');
  if (id === 'guanyin' || (awakened && id === 'fuxi')) tags.add('protect');
  if (id === 'guanyin' || id === 'nuwa' || id === 'tang_sanzang' || (awakened && id === 'xifang')) tags.add('cc_save');
  if (HERO_EMPIRICAL[id]?.tags.includes('carry') || id === 'luohou' || id === 'kunpeng') tags.add('carry');
  activeTags.set(key, tags);
  return tags;
}

// Map the full-training power range of measured heroes onto their existing
// score range. Only unmeasured heroes use this estimate. heroGrowthRatio below
// applies the account's actual investment once. No invented win or pair rates.
let scoreRange: { low: number; high: number; minScore: number; maxScore: number } | undefined;
const trainedPower = new Map<string, number>();
function estimatedScores(id: string, share: Profile) {
  function fullPower(key: string) {
    if (!trainedPower.has(key)) trainedPower.set(key, assess({ id:key, level:50, stars:5, skillLv:5, realm:4, awakened:true }).total);
    return trainedPower.get(key)!;
  }
  if (!scoreRange) {
    const powers = Object.keys(HERO_EMPIRICAL).map(fullPower);
    const scores = Object.values(HERO_EMPIRICAL).map(h => h.scores.overall);
    scoreRange = { low:Math.min(...powers), high:Math.max(...powers), minScore:Math.min(...scores), maxScore:Math.max(...scores) };
  }
  const { low, high, minScore, maxScore } = scoreRange;
  const position = (fullPower(id) - low) / Math.max(1, high - low);
  const overall = Math.max(0, Math.min(100, minScore + position * (maxScore - minScore)));
  return { overall, midgame: overall, highEndless: overall, burst: 100 * share.strike,
    control: 100 * share.control, survival: 100 * share.guard, sustain: 100 * share.aid };
}

// Pool both independent V7.2 rotations. Shrink noisy one-slot results
// toward the previous rotations, especially for a single relic or scroll.
const rotationLift: Readonly<Record<string, number>> = {
  laojun:27, hongjun:25, nuwa:21, luohou:16, yuanshi:14, yuhuang:8, tieshan:8,
  tongtian:10, xifang:7, sun_wukong:3, hong_haier:2, donghuang:3, fuxi:2,
  jade_disc_fate:16, kaiti_axe:10, chaos_bell:14, hongmeng_ruler:8, chaos_green_lotus:7,
  annihilation_mill:7, zhuxian_sword_map:5, zi_jin_gourd:3, qian_kun_ding:4, jin_gang_zhuo:1,
  array_jiuqu:10, art_shift_formation:7, art_divine_focus:5, art_weak_curse:2,
  art_battle_drum:1, array_wuxing:1,
};

// The historical pairs depend only on identities. Allocate the table once,
// sharing it across both search directions and successive adjustments.
let pairRows:Map<string,Pick<HeroCacheEntry,'index'|'pair'>> | undefined;
function measuredPairRows(){
  if(pairRows)return pairRows;
  const rows=new Map(PLAYABLE_DEITY_IDS.map((id,index)=>[id,{index,pair:new Float64Array(PLAYABLE_DEITY_IDS.length)}]));
  for(const pairs of [HERO_PAIR_SYNERGY.positive,HERO_PAIR_SYNERGY.negative])for(const {a,b,lift} of pairs){
    const x=rows.get(a),y=rows.get(b);
    if(!x||!y)continue;
    const overlap=(PURE_HEALERS[a]||PURE_DEFENDERS[a])&&(PURE_HEALERS[b]||PURE_DEFENDERS[b]);
    const weight=lift<0&&overlap ? 480 : 145;
    x.pair[y.index]=y.pair[x.index]=lift*weight;
  }
  return pairRows=rows;
}

function buildHeroCache(s: SaveSlotData, profile: StageProfile): Map<string, HeroCacheEntry> {
  const map = new Map<string, HeroCacheEntry>();
  const ownedList = Object.values(s.roster).filter((o) => DEITIES[o.id]?.playable);
  if (ownedList.length === 0) return map;
  const pairs=measuredPairRows();

  const rawGrowths = ownedList.map((o) => heroGrowthRatio(o)).sort((a, b) => b - a);
  const topN = Math.min(6, rawGrowths.length);
  const values = new Map(ownedList.map(o => [o.id, assess(o)]));
  const referencePower = Math.max(1,...[...values.values()].map(v=>v.total));
  const refGrowth = rawGrowths.slice(0, topN).reduce((sum, v) => sum + v, 0) / topN;
  const avgTopLv =
    ownedList
      .map((o) => o.level)
      .sort((a, b) => b - a)
      .slice(0, topN)
      .reduce((a, b) => a + b, 0) / topN;

  const companyHint = profile.companyName ? ENDLESS_COMPANY_HINTS[profile.companyName] : undefined;

  for (const owned of ownedList) {
    const id = owned.id;
    const def = DEITIES[id];
    const emp = HERO_EMPIRICAL[id];
    const stats = computeDeityStats(owned);
    const pressure = corePressure(id, stats.atk, stats.crit, stats.critDmg, owned.skillLv);
    const relGrowth = heroGrowthRatio(owned) / Math.max(0.05, refGrowth);
    const value = values.get(id)!;
    const share = { ...value.profile };
    for (const axis of AXES) share[axis] /= Math.max(1, value.total);
    const sc = emp?.scores ?? estimatedScores(id, share);

    let envScore: number;
    if (profile.tier === 'high_endless') {
      envScore = sc.overall * 0.45 + sc.highEndless * 0.48 + sc.survival * 0.07;
    } else if (profile.tier === 'mid_endless') {
      envScore = sc.overall * 0.52 + sc.highEndless * 0.28 + sc.midgame * 0.12 + sc.survival * 0.08;
    } else if (profile.tier === 'late_campaign' || avgTopLv >= 24) {
      envScore = sc.overall * 0.48 + sc.midgame * 0.3 + sc.highEndless * 0.12 + sc.survival * 0.1;
    } else {
      envScore = sc.midgame * 0.5 + sc.overall * 0.35 + sc.survival * 0.15;
    }

    const healer = healsTeam(id);
    const field = (rotationLift[id] ?? 0) * (profile.endlessFloor >= 45 ? 2.2 : 1.65);
    const baseQuality = (51 + envScore*.68 + field) * Math.pow(Math.min(1.38, Math.max(0.18, relGrowth)), 1.35);

    const tagSet = lineupTags(id, owned.awakened);
    // Before the fan's two major casts, allied burns can be returned to
    // opposing slots. Inspect the actual rotation rather than its name.
    let counterAffinity = id==='tieshan' ? Math.min(profile.burnCasters,3)*11 : 0;
    for (const [enemyEl, weight] of Object.entries(profile.enemyElements) as Array<[ElementType, number]>) {
      if (ELEMENT_COUNTER_MAP[enemyEl] === def.element) {
        counterAffinity += 1.4 * weight;
      }
    }
    if (companyHint?.preferTags) {
      for (const t of companyHint.preferTags) {
        if (tagSet.has(t)) counterAffinity += 3.8;
      }
    }

    const seeds = heroSeeds(id);
    const seedMask = (seeds.has('wet') ? 1 : 0) | (seeds.has('burn') ? 2 : 0) | (seeds.has('shock') ? 4 : 0);
    const tagMask =
      (tagSet.has('array_break') ? TAG_ARRAY_BREAK : 0) |
      (tagSet.has('shield_break') ? TAG_SHIELD_BREAK : 0) |
      (tagSet.has('cleanse') || tagSet.has('cc_save') ? TAG_CLEANSE : 0) |
      (tagSet.has('backline_snipe') ? TAG_BACKLINE_SNIPE : 0) |
      (tagSet.has('rage_drain') ? TAG_RAGE_DRAIN : 0) |
      (tagSet.has('rage_battery') ? TAG_RAGE_BATTERY : 0);

    const tankiness = stats.hp + stats.def * 6 + (def.role === 'tank' ? stats.hp * 0.36 : def.role === 'warrior' ? stats.hp * 0.14 : 0);
    let frontSuitability = def.role === 'tank' ? 115 : def.role === 'warrior' ? 68 : -15;
    if (id === 'pangu') frontSuitability += 38;
    else if (id === 'ao_bing') frontSuitability += 26;
    else if (id === 'donghuang' || id === 'xingtian') frontSuitability += 44;
    else if (id === 'zhu_bajie' || id === 'sha_wujing') frontSuitability += 32;
    else if (id === 'zhao_gongming' || id === 'niu_mowang') frontSuitability += 22;
    else if (id === 'nezha' || id === 'sun_wukong') frontSuitability += 16;
    else if (id === 'hou_yi') frontSuitability -= 130;
    else if (PURE_HEALERS[id]) frontSuitability -= 75;
    else if (id === 'hong_haier' || id === 'tongtian' || id === 'yang_jian') frontSuitability -= 35;
    else if (id === 'baize' || id === 'jiang_ziya' || id === 'shen_gongbao') frontSuitability -= 24;

    map.set(id, {
      ...pairs.get(id)!,
      share, healer, readiness:value.total/referencePower,
      id,
      owned,
      stats,
      pressure,
      growthRatio: relGrowth,
      baseQuality,
      counterAffinity,
      frontSuitability,
      tankiness,
      tags: tagSet,
      bondBit: memberBit.get(id) ?? 0,
      seedMask,
      elemIdx: ELEM_INDEX[def.element],
      hasBasicAtk: def.basic.power > 0,
      isFrontRole: def.role === 'tank' || def.role === 'warrior',
      isSustainAnchor: def.role === 'support' || tagSet.has('protect') || sc.sustain >= 22,
      isPureHealer: !!PURE_HEALERS[id],
      isPureDefender: !!PURE_DEFENDERS[id],
      isLowBurst: sc.burst < 16,
      isHighBurst: sc.burst >= 35 || (!!emp && sc.highEndless >= 42),
      burst: sc.burst,
      control: sc.control,
      survival: sc.survival,
      sustain: sc.sustain,
      highEndless: sc.highEndless,
      tagMask,
    });
  }

  return map;
}

function scoreHeroSetFast(
  team: readonly HeroCacheEntry[],
  profile: StageProfile,
  emphasis: SearchEmphasis,
): number {
  const len = team.length;
  if (len === 0) return -1e9;
  let score = 0;

  let frontCount = 0;
  let supportOrSustain = 0;
  let pureHealerCount = 0;
  let pureDefenderCount = 0;
  let lowBurstCount = 0;
  let highBurstCount = 0;
  let totalBurst = 0;
  let totalControl = 0;
  let arrayBreakers = 0;
  let shieldBreakers = 0;
  let cleansers = 0;
  let backlineSnipers = 0;
  let rageDrainers = 0;
  let rageBatteries = 0;

  let memberMask = 0;
  let seedMask = 0;
  let hasThunder = false, hasMetal = false, hasWood = false, hasEarth = false;
  let hasWenZhong = false, hasTongtian = false, hasHongHaier = false, hasNuwa = false, nuwaAwakened = false;
  let hasBaizeAwakened = false, hasFuxi = false, hasFuxiAwakened = false, hasLaojun = false;
  let hasPangu = false, hasAoBing = false;
  let hasYuanshi = false;

  const isHighEndless = profile.endlessFloor >= 45;
  const hasSealBoss = profile.bossId === 'boss_lijing' || profile.companyName === '两仪玄甲';
  const counterScale = emphasis === 'stage_counter' ? (isHighEndless ? 1.4 : 1.75) : 0.65;

  for (let i = 0; i < len; i++) {
    const h = team[i];
    score += h.baseQuality + h.counterAffinity * counterScale;
    if (emphasis === 'sustain_control') {
      score += (h.survival * 0.24 + h.control * 0.18 + h.sustain * 0.16) * h.growthRatio;
    } else if (emphasis === 'burst_tempo') {
      score += (h.burst * 0.24 + h.highEndless * 0.16) * h.growthRatio;
    }

    memberMask |= h.bondBit;

    seedMask |= h.seedMask;
    if (h.elemIdx === 5) hasThunder = true;
    else if (h.hasBasicAtk) {
      if (h.elemIdx === 0) hasMetal = true;
      else if (h.elemIdx === 1) hasWood = true;
      else if (h.elemIdx === 4) hasEarth = true;
    }

    const id = h.id;
    if (id === 'wen_zhong') hasWenZhong = true;
    else if (id === 'tongtian') hasTongtian = true;
    else if (id === 'hong_haier') hasHongHaier = true;
    else if (id === 'nuwa') { hasNuwa = true; nuwaAwakened = !!h.owned.awakened; }
    else if (id === 'baize' && h.owned.awakened) hasBaizeAwakened = true;
    else if (id === 'fuxi') {
      hasFuxi = true;
      if (h.owned.awakened) hasFuxiAwakened = true;
    } else if (id === 'laojun') hasLaojun = true;
    else if (id === 'yuanshi') hasYuanshi = true;
    else if (id === 'pangu') hasPangu = true;
    else if (id === 'ao_bing') hasAoBing = true;

    if (h.isFrontRole) frontCount++;
    if (h.isSustainAnchor) supportOrSustain++;
    if (h.isPureHealer) pureHealerCount++;
    if (h.isPureDefender) pureDefenderCount++;
    if (h.isLowBurst) lowBurstCount++;
    if (h.isHighBurst) highBurstCount++;
    totalBurst += h.burst;
    totalControl += h.control;

    const tm = h.tagMask;
    if (tm & TAG_ARRAY_BREAK) arrayBreakers++;
    if (tm & TAG_SHIELD_BREAK) shieldBreakers++;
    if (tm & TAG_CLEANSE) cleansers++;
    if (tm & TAG_BACKLINE_SNIPE) backlineSnipers++;
    if (tm & TAG_RAGE_DRAIN) rageDrainers++;
    if (tm & TAG_RAGE_BATTERY) rageBatteries++;
  }

  for (let i = 0; i < len; i++) {
    const row=team[i].pair;
    for (let j = i + 1; j < len; j++) {
      score += row[team[j].index];
    }
  }

  if (len >= 5) {
    // Count the 20 starting rage paid to every other ally, including supports.
    if(hasYuanshi)score+=(len-1)*4;
    const healerOverlap = pureHealerCount + (hasLaojun ? 1 : 0);
    // In endurance fights a dedicated recovery slot can prevent a wipe.
    // Match the existing two-anchor credit, awarded only once.
    if (profile.endlessFloor > 0 && healerOverlap === 1) score += 18;
    if (pureHealerCount >= 2) score -= (pureHealerCount - 1) * 62;
    else if (healerOverlap >= 2) {
      // Rebirth and alchemy cover different risks in a long fight.
      score += hasNuwa ? (nuwaAwakened ? 24 : 15) : -35;
    }
    if (pureDefenderCount >= 2) score -= (pureDefenderCount - 1) * 48;
    if (lowBurstCount >= 3) score -= (lowBurstCount - 2) * (profile.endlessFloor >= 30 ? 50 : 30);
    if (highBurstCount < 2) score -= (2 - highBurstCount) * (profile.endlessFloor >= 30 ? 46 : 24);
    if (totalBurst < 135) score -= (135 - totalBurst) * (isHighEndless ? 0.55 : 0.42);

    if (frontCount === 0) score -= profile.tier === 'early_campaign' ? 32 : 18;
    else if (frontCount <= 2) score += 10;
    else if (frontCount >= 4) score -= (frontCount - 3) * 18;

    if (supportOrSustain === 0) score -= 28;
    else score += Math.min(2, supportOrSustain) * 9;

    if (totalControl >= 55) score += Math.min(22, totalControl * 0.14);
  }

  for (const bond of bondScores) if ((memberMask & bond.mask) === bond.mask) score += bond.score;

  if ((seedMask & 1) && hasThunder) score += hasWenZhong ? 26 : 16;
  if ((seedMask & 2) && hasMetal) score += hasTongtian || hasHongHaier ? 24 : 13;
  if ((seedMask & 6) && hasEarth) score += profile.hasHeavyShields ? 12 : 9;
  if ((seedMask & 1) && hasWood) score += 10;

  if (hasFuxi && highBurstCount >= 2) {
    score += hasFuxiAwakened ? 34 : 16;
  }
  if (hasLaojun && highBurstCount >= 2) {
    score += 18 + (hasSealBoss ? 28 * counterScale : 0);
  }
  if (hasNuwa) {
    let bestCore: HeroCacheEntry | null = null;
    let bestPressure = 0;
    for (let i = 0; i < len; i++) {
      const h = team[i];
      if (h.id === 'nuwa') continue;
      if (h.pressure > bestPressure) {
        bestPressure = h.pressure;
        bestCore = h;
      }
    }
    if (bestCore && bestCore.burst >= 40) score += hasSealBoss && isHighEndless ? -6 : 18;
    else if (bestCore && bestCore.burst < 20) score -= 14;
    if (nuwaAwakened && bestCore?.isHighBurst && profile.hasHeavyShields) score += 9 * counterScale;
  }
  if (hasBaizeAwakened && highBurstCount >= 2) {
    score += 11;
  }

  if (profile.hasEnemyArray) {
    if (arrayBreakers >= 1) score += (isHighEndless ? 5 : 9) * counterScale;
    if (arrayBreakers >= 2) score += (isHighEndless ? 2 : 4) * counterScale;
  }
  if (profile.hasHeavyShields) {
    score += Math.min(2, shieldBreakers) * (isHighEndless ? 4 : 8) * counterScale;
  }
  if (profile.hasHeavyDebuff) {
    score += Math.min(2, cleansers) * (isHighEndless ? 5 : 9) * counterScale;
    if (emphasis === 'stage_counter' && !isHighEndless && cleansers === 0) score -= 10;
  }
  if (profile.hasEnemyHealers) {
    score += Math.min(2, backlineSnipers) * (isHighEndless ? 2 : 7) * counterScale;
    score += Math.min(2, rageDrainers) * 6 * counterScale;
    if (highBurstCount >= 3) score += 9 * counterScale;
  }
  if (profile.hasBacklineSnipers) {
    if (hasPangu) score += 22 * counterScale;
    if (hasAoBing && !isHighEndless) score += 6 * counterScale;
  }
  if (profile.hasAoEBossUlt) {
    score += Math.min(2, rageDrainers) * 5 * counterScale;
  }
  if (rageBatteries >= 1) score += 6;

  return score;
}

let resonanceByCountsCache: Map<number, ReturnType<typeof computeResonance>> | null = null;
function cachedResonanceByCounts(m: number, i: number, y: number): ReturnType<typeof computeResonance> {
  if (!resonanceByCountsCache) resonanceByCountsCache = new Map();
  const key = (m << 6) | (i << 3) | y;
  let res = resonanceByCountsCache.get(key);
  if (!res) {
    const sample: string[] = [];
    const mIds = ['fantian_yin', 'xuanyuan_sword', 'qian_kun_ding', 'kaiti_axe'];
    const iIds = ['zi_jin_gourd', 'dinghai_pearls', 'zhuxian_sword_map', 'annihilation_mill'];
    const yIds = ['yu_jing_bottle', 'luo_shu_hetu', 'taiji_scroll', 'jade_disc_fate'];
    for (let k = 0; k < m; k++) sample.push(mIds[k]);
    for (let k = 0; k < i; k++) sample.push(iIds[k]);
    for (let k = 0; k < y; k++) sample.push(yIds[k]);
    res = computeResonance(sample);
    resonanceByCountsCache.set(key, res);
  }
  return res;
}

function alignTreasureOrder(
  chosen: string[],
  currentSlots: Array<string | null>,
): [string | null, string | null, string | null, string | null] {
  const out: [string | null, string | null, string | null, string | null] = [null, null, null, null];
  const remaining = new Set(chosen);
  for (let i = 0; i < MAX_RELICS; i++) {
    const cur = currentSlots[i];
    if (cur && remaining.has(cur)) {
      out[i] = cur;
      remaining.delete(cur);
    }
  }
  const rest = chosen.filter((id) => remaining.has(id));
  let idx = 0;
  for (let i = 0; i < MAX_RELICS && idx < rest.length; i++) {
    if (out[i] === null) out[i] = rest[idx++];
  }
  return out;
}

function optimizeTreasures(
  s: SaveSlotData,
  heroes: string[],
  profile: StageProfile,
  emphasis: SearchEmphasis,
  locked?: ReadonlySet<string>,
  missing: readonly string[] = [],
): [string | null, string | null, string | null, string | null] {
  const ownedIds = Object.keys(s.treasures).filter((id) => Object.hasOwn(TREASURES, id));
  if (ownedIds.length === 0) return [null, null, null, null];
  if (ownedIds.length <= MAX_RELICS) {
    return alignTreasureOrder(ownedIds, slotsOf(s, 'treasure'));
  }

  const counterScale = emphasis === 'stage_counter' ? 1.65 : 0.8;
  const reactions = detectTeamReactions(heroes);
  const hasBurn = heroes.some((id) => heroSeeds(id).has('burn'));
  const hasWaterThunder = reactions.some((r) => r.kind === 'electro');
  const hasShielder = heroes.some(id => suppliesShields(id, s.roster[id]?.awakened));
  const hasAwakenedPangu = heroes.includes('pangu') && !!s.roster.pangu?.awakened;
  const hasTongtianOrMetal =
    heroes.includes('tongtian') || heroes.filter((id) => DEITIES[id]?.element === 'metal').length >= 2;
  const hasAwakenedFuxi = heroes.includes('fuxi') && !!s.roster.fuxi?.awakened;
  const hasUnlockedArray = s.unlockedScrolls.some((id) => SECRET_SCROLLS[id]?.category === 'array');
  const hasUnlockedGuard = s.unlockedScrolls.some((id) => SECRET_SCROLLS[id]?.category === 'guardian');

  let wM = 0, wI = 0, wY = 0;
  for (const hid of heroes) {
    const def = DEITIES[hid];
    const emp = HERO_EMPIRICAL[hid];
    if (!def) continue;
    const live = !emp && s.roster[hid] ? assess(s.roster[hid]) : undefined;
    const burst = emp?.scores.burst ?? (live ? 100 * live.profile.strike / Math.max(1,live.total) : 0);
    const w = burst >= 35 ? 1.45 : burst < 15 ? 0.65 : 1.0;
    if (def.path === 'martial') wM += w;
    else if (def.path === 'immortal') wI += w;
    else wY += w;
  }

  const indivScore = new Map<string, number>();
  const pathIdxMap = new Map<string, number>();
  for (const tid of ownedIds) {
    const emp = TREASURE_EMPIRICAL[tid];
    const def = TREASURES[tid];
    const ready = treasureReadiness(s.treasures[tid]);
    let sc = (18 + (emp?.utilityScore ?? 20)*.72 + (rotationLift[tid]??0)*2.8) * ready;
    if (locked) {
      sc = treasurePower(s.treasures[tid]).total * .015 + (emp?.utilityScore ?? 20) * .8 * ready;
      if (def.active.reusable) sc += (profile.endlessFloor>=45 ? 13 : 6) * ready;
      if (def.active.ignoreShield && profile.hasHeavyShields) sc += 13 * counterScale;
      if (def.active.cleanseCount && profile.hasHeavyDebuff) sc += 8 * counterScale;
    }
    if (profile.endlessFloor >= 30) {
      if (tid === 'chaos_bell') sc += 44 * ready;
      if (tid === 'hongmeng_ruler' || tid === 'zi_jin_gourd') sc += 10 * ready;
    }
    if (tid === 'chaos_green_lotus' && reactions.length > 0) sc += 18 + reactions.length * 5;
    if (tid === 'dinghai_pearls' && hasWaterThunder) sc += 18;
    if (tid === 'feng_huo_banner') sc += hasBurn ? 14 : -14;
    if (tid === 'zhuxian_sword_map' && hasTongtianOrMetal) sc += 14;
    if (tid === 'qian_kun_ding' && hasShielder) sc += 16;
    if (tid === 'kaiti_axe' && hasAwakenedPangu) sc += profile.hasHeavyShields ? 32 : 20;
    if (tid === 'hongmeng_ruler' && profile.hasBoss) sc += 14 * counterScale;
    if (tid === 'annihilation_mill' && (profile.hasHeavyShields || profile.hasBoss)) sc += 16 * counterScale;
    if (tid === 'luo_shu_hetu') sc += hasAwakenedFuxi || hasUnlockedArray ? 8 : -20;
    if (tid === 'taiji_scroll') sc += hasUnlockedGuard ? 4 : -22;
    if (tid === 'huang_jin_rope' && profile.hasHeavyDebuff) sc += 10 * counterScale;
    if (tid === 'ba_jiao_fan' && profile.hasEnemyHealers) sc += 8 * counterScale;
    if (def.active.breakArray && profile.hasEnemyArray) sc += 10 * counterScale;
    indivScore.set(tid, sc);
    pathIdxMap.set(tid, def.path === 'martial' ? 0 : def.path === 'immortal' ? 1 : 2);
  }

  const ranked = [...ownedIds].sort((a, b) => indivScore.get(b)! - indivScore.get(a)!);

  const reactionBonusTri = 18 + reactions.length * 6;
  const scoreSetFast = (relics: string[]): number => {
    let sc = 0;
    let cm = 0, ci = 0, cy = 0;
    for (let k = 0; k < relics.length; k++) {
      const id = relics[k];
      sc += indivScore.get(id)!;
      const p = pathIdxMap.get(id)!;
      if (p === 0) cm++;
      else if (p === 1) ci++;
      else cy++;
    }
    const res = cachedResonanceByCounts(cm, ci, cy);
    const bm = res.perPathBonus.martial;
    const bi = res.perPathBonus.immortal;
    const by = res.perPathBonus.mystic;
    // A full path can win the old greedy score even with four weak passives.
    // Discount overlapping stat gains as in the formation ledger.
    const pathValue=(b:typeof bm)=>b.atkPct*95+b.hpPct*50+b.critBonus*70+b.dmgBonus*105+b.dmgReduce*75+b.startRage*.45;
    sc += .48*(wM*pathValue(bm)+wI*pathValue(bi)+wY*pathValue(by));
    if (res.triSynergyBonus) sc += reactionBonusTri;
    return sc;
  };

  // Protect the original path distribution when a trained substitute of
  // equal or higher tier exists. Spare slots still compete on whole-set fit.
  const fixed = new Set(locked);
  const rank = (id:string)=>TREASURE_TIER_INFO[TREASURES[id].tier].rank;
  for (const lost of [...missing].sort((a,b)=>rank(b)-rank(a))) {
    const fit = ranked.find(id=>!fixed.has(id) && TREASURES[id].path===TREASURES[lost].path &&
      rank(id)>=rank(lost) && treasureReadiness(s.treasures[id])>=.85);
    if (fit) fixed.add(fit);
  }
  // All interactions here depend only on path counts. Within one distribution,
  // the best prefix of each sorted path is exact. At most 15 distributions
  // cover all 10,626 four-relic sets, even when one path takes all four slots.
  const [m,i,y]=[0,1,2].map(p=>ranked.filter(id=>!fixed.has(id)&&pathIdxMap.get(id)===p));
  const open=MAX_RELICS-fixed.size;
  let bestSet:string[]=[], bestVal=-Infinity;
  for(let a=0;a<=Math.min(m.length,open);a++)for(let b=0;b<=Math.min(i.length,open-a);b++){
    const c=open-a-b;
    if(c>y.length)continue;
    const set=[...fixed,...m.slice(0,a),...i.slice(0,b),...y.slice(0,c)];
    const value=scoreSetFast(set);
    if(value>bestVal){bestVal=value;bestSet=set;}
  }
  return alignTreasureOrder(ranked.filter(id=>bestSet.includes(id)), slotsOf(s, 'treasure'));
}

function alignScrollOrder(chosen: string[], currentDeck: string[]): string[] {
  const chosenSet = new Set(chosen);
  const kept = currentDeck.filter((id) => chosenSet.has(id));
  const keptSet = new Set(kept);
  const added = chosen.filter((id) => !keptSet.has(id));
  return [...kept, ...added].slice(0, MAX_SCROLLS);
}

function optimizeScrolls(
  s: SaveSlotData,
  heroes: string[],
  treasures: Array<string | null>,
  profile: StageProfile,
  emphasis: SearchEmphasis,
  locked?: ReadonlySet<string>,
): string[] {
  const unlocked = s.unlockedScrolls.filter((id) => Object.hasOwn(SECRET_SCROLLS, id));
  if (unlocked.length === 0) return [];
  if (unlocked.length <= MAX_SCROLLS) {
    return alignScrollOrder(unlocked, s.deckScrolls);
  }

  const counterScale = emphasis === 'stage_counter' ? 1.9 : 0.85;
  const reactions = detectTeamReactions(heroes);
  const pathCounts: Record<PathType, number> = { martial: 0, immortal: 0, mystic: 0 };
  let teamArrayBreakers = 0;
  let teamHealers = 0;
  let teamCleansers = 0;

  for (const hid of heroes) {
    const def = DEITIES[hid];
    if (!def) continue;
    const tags = lineupTags(hid, s.roster[hid]?.awakened);
    pathCounts[def.path]++;
    if (tags.has('array_break')) teamArrayBreakers++;
    if (healsTeam(hid)) teamHealers++;
    if (tags.has('cleanse') || tags.has('cc_save')) teamCleansers++;
  }
  for (const tid of treasures) {
    if (tid && TREASURES[tid]?.active.breakArray) teamArrayBreakers++;
  }

  const hasTaiji = treasures.includes('taiji_scroll');
  const hasLuoshu = treasures.includes('luo_shu_hetu');
  const hasAwakenedFuxi = heroes.includes('fuxi') && !!s.roster.fuxi?.awakened;
  const companyHint = profile.companyName ? ENDLESS_COMPANY_HINTS[profile.companyName] : undefined;

  const isHighEndless = profile.endlessFloor >= 45;
  const isStallFloor = profile.hasEnemyHealers || profile.hasHeavyShields;

  const baseScrollScore = (id: string): number => {
    const def = SECRET_SCROLLS[id];
    if (!def) return 0;
    let sc = locked ? cardPower(s,'scroll',id).tactic * .25 - 35 :
      (SCROLL_EMPIRICAL[id]?.utilityScore ?? 0)*.65 + (rotationLift[id]??0)*5;

    if (isHighEndless) {
      if (id === 'array_jiuqu') sc += 39;
      if (id === 'art_shift_formation' && profile.hasColumnLock) sc += 29;
      if (id === 'art_battle_drum') sc += heroes.includes('laojun') ? 56 : 28;
      if (id === 'art_weak_curse' && heroes.includes('laojun')) sc += profile.hasBoss ? 64 : 44;
    }
    if (id === 'array_wuxing') sc += reactions.length > 0 ? 22 + reactions.length * 6 : -25;
    if (id === 'array_zhuxian') sc += pathCounts.immortal >= 2 ? 20 : pathCounts.immortal === 1 ? 6 : -8;
    if (id === 'array_bagua') sc += pathCounts.martial >= 2 ? 16 : -10;
    if (id === 'array_liangyi') sc += pathCounts.mystic >= 2 ? 14 : 0;
    if (id === 'array_jiuqu') sc += (pathCounts.immortal >= 1 ? 16 : 4) + (profile.hasBoss ? 14 : 0);
    if (id === 'art_divine_focus') sc += isHighEndless ? 26 : 16;
    if (id === 'art_battle_drum') sc += heroes.length * 4;
    if (id === 'art_weak_curse' && isStallFloor) sc += 14;
    if (id === 'art_spirit_breath') sc += 10;
    if (id === 'art_golden_elixir') sc += teamHealers === 0 ? 18 : 2;
    if (id === 'art_aegis_bell') sc += profile.tier === 'early_campaign' ? 12 : 0;

    if (hasTaiji && def.category === 'guardian') sc += 18;
    if (hasLuoshu && !hasAwakenedFuxi && def.category === 'array') sc += 16;

    if (id === 'art_break_array' && profile.hasEnemyArray) {
      const needBreak = teamArrayBreakers === 0 ? 48 : teamArrayBreakers === 1 ? (isHighEndless ? 16 : 30) : (isHighEndless ? 6 : 14);
      sc += needBreak * counterScale;
    }
    if (id === 'guard_qimen' && profile.hasBacklineSnipers) {
      sc += (isHighEndless && isStallFloor ? 12 : 34) * counterScale;
    }
    if (id === 'guard_qingxin' && profile.hasHeavyDebuff) {
      sc += (teamCleansers === 0 ? 36 : isHighEndless ? 18 : 24) * counterScale;
    }
    if (id === 'guard_dinghai' && profile.hasBoss) {
      sc += (isHighEndless && isStallFloor ? 10 : 24) * counterScale;
    }
    if (id === 'guard_jinguang' && profile.hasAoEBossUlt) {
      sc += (isHighEndless ? 10 : 20) * counterScale;
    }
    if (id === 'guard_tishen' && (profile.hasBoss || profile.endlessFloor >= 20)) {
      sc += 16 * counterScale;
    }
    if (id === 'art_shift_formation' && profile.hasColumnLock) {
      sc += (isHighEndless ? 6 : 16) * counterScale;
    }
    if (companyHint?.preferScrolls?.includes(id)) {
      sc += (isHighEndless ? 16 : 24) * counterScale;
    }

    return sc;
  };

  const singleScores = new Map<string, number>();
  for (const id of unlocked) singleScores.set(id, baseScrollScore(id));

  const scoreDeck = (deck: string[]): number => {
    let sum = 0;
    let arrays = 0;
    let guardians = 0;
    let totalCost = 0;
    for (const id of deck) {
      const def = SECRET_SCROLLS[id];
      sum += singleScores.get(id) ?? 0;
      totalCost += def.cost;
      if (def.category === 'array') arrays++;
      else if (def.category === 'guardian') guardians++;
    }
    if (arrays === 1) sum += 14;
    else if ((locked || isHighEndless) && arrays >= 2) sum -= (arrays-1)*44;
    else if (arrays === 2) sum += 4;
    else if (arrays > 2) sum -= (arrays - 2) * 42;

    if (guardians === 1) sum += 14;
    else if (guardians > 1) sum -= (guardians - 1) * 46;

    if (hasTaiji && guardians === 0) sum -= 24;
    if (hasLuoshu && !hasAwakenedFuxi && arrays === 0) sum -= 22;
    if (totalCost > 8) sum -= (totalCost - 8) * 10;
    return sum;
  };

  const sorted = unlocked.filter(id=>!locked?.has(id)).sort((a,b)=>singleScores.get(b)!-singleScores.get(a)!);
  const prefix=[0];
  for(const id of sorted)prefix.push(prefix[prefix.length-1]+singleScores.get(id)!);
  const cur = [...(locked ?? [])];
  let best:string[]=[],bestValue=-Infinity;
  // At most one +14 bonus in each of two categories. All other adjustments
  // are penalties, so a sorted prefix plus 28 bounds the entire branch.
  function visit(start:number,base:number) {
    const left=MAX_SCROLLS-cur.length;
    if(!left){
      const value=scoreDeck(cur);
      if(value>bestValue){bestValue=value;best=cur.slice();}
      return;
    }
    for(let i=start;i<=sorted.length-left;i++){
      if(base+prefix[i+left]-prefix[i]+28<=bestValue)break;
      const id=sorted[i];
      cur.push(id);
      visit(i+1,base+singleScores.get(id)!);
      cur.pop();
    }
  }
  visit(0,cur.reduce((sum,id)=>sum+singleScores.get(id)!,0));
  return alignScrollOrder(best,s.deckScrolls);
}

const PERMS3: readonly [number, number, number][] = [
  [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0],
];

function optimizePlacement(
  heroes: string[],
  cache: Map<string, HeroCacheEntry>,
  profile: StageProfile,
): Array<string | null> {
  const formation: Array<string | null> = Array(MAX_HEROES).fill(null);
  const unique = Array.from(new Set(heroes)).slice(0, MAX_HEROES);
  if (unique.length === 0) return formation;

  const rankedForFront = [...unique].sort((a, b) => {
    const ha = cache.get(a);
    const hb = cache.get(b);
    const sa = (ha?.frontSuitability ?? 0) + (ha?.tankiness ?? 0) * 0.002;
    const sb = (hb?.frontSuitability ?? 0) + (hb?.tankiness ?? 0) * 0.002;
    return sb - sa;
  });

  const targetFront =
    unique.length === 6
      ? 3
      : unique.length === 5
        ? Math.min(3, Math.max(2, unique.filter((id) => (cache.get(id)?.frontSuitability ?? 0) > 20).length))
        : unique.length === 4
          ? 2
          : Math.min(unique.length, Math.max(1, unique.filter((id) => (cache.get(id)?.frontSuitability ?? 0) > 20).length));

  const front = rankedForFront.slice(0, targetFront);
  const back = rankedForFront.slice(targetFront);

  if (front.includes('hou_yi') && back.length < 3) {
    front.splice(front.indexOf('hou_yi'), 1);
    back.push('hou_yi');
  } else if (front.includes('hou_yi') && back.length === 3) {
    const swapIdx = back.reduce(
      (best, id, i) =>
        (cache.get(id)?.frontSuitability ?? -999) > (cache.get(back[best])?.frontSuitability ?? -999) ? i : best,
      0,
    );
    const hyIdx = front.indexOf('hou_yi');
    const swapped = back[swapIdx];
    back[swapIdx] = 'hou_yi';
    front[hyIdx] = swapped;
  }

  const fPad: Array<string | null> = [front[0] ?? null, front[1] ?? null, front[2] ?? null];
  const bPad: Array<string | null> = [back[0] ?? null, back[1] ?? null, back[2] ?? null];

  const pressure = profile.lanePressure;
  const maxP = Math.max(1, ...pressure);
  const normP = [pressure[0] / maxP, pressure[1] / maxP, pressure[2] / maxP];

  let bestScore = -1e9;
  let bestF: Array<string | null> = fPad;
  let bestB: Array<string | null> = bPad;

  for (const pf of PERMS3) {
    const fRow: [string | null, string | null, string | null] = [fPad[pf[0]], fPad[pf[1]], fPad[pf[2]]];
    for (const pb of PERMS3) {
      const bRow: [string | null, string | null, string | null] = [bPad[pb[0]], bPad[pb[1]], bPad[pb[2]]];
      let sc = 0;

      for (let col = 0; col < 3; col++) {
        const fid = fRow[col];
        const bid = bRow[col];
        const fh = fid ? cache.get(fid) : undefined;
        const bh = bid ? cache.get(bid) : undefined;
        const laneP = normP[col];

        if (fh) {
          sc += (fh.tankiness / 1000) * (1.2 + laneP * 1.8);
          if (fh.frontSuitability < 0) sc -= laneP * 14;
        } else if (bid) {
          sc -= 26 * (1 + laneP);
        }

        if (fid === 'pangu' && bh) {
          const backVal = bh.pressure / 1000 + (DEITIES[bid!]?.role === 'tank' ? 0 : 14);
          sc += 28 + backVal * 1.4 + laneP * 12;
        }
        if (fid === 'ao_bing' && bh) {
          sc += 18 + (bh.pressure / 1000) * 1.1;
        }
        if (fid==='donghuang' && fh?.owned.awakened && bh) {
          sc += 18 + bh.pressure/1000 + laneP*8;
        }
        if (fid === 'zhu_bajie' && bh) {
          sc += 12 + (PURE_HEALERS[bid!] || bh.pressure > 0 ? 8 : 0);
        }

        if (bh && fid !== 'pangu') {
          const carryFragility = (bh.pressure / 1200 + (PURE_HEALERS[bid!] ? 10 : 0)) / Math.max(1, bh.tankiness / 1500);
          sc -= carryFragility * laneP * (profile.hasColumnLock ? 3.2 : 1.4);
        }

        if (col === 1 && fid && fh && (DEITIES[fid]?.role === 'tank' || DEITIES[fid]?.role === 'warrior')) {
          sc += 0.4;
        }
      }

      if (sc > bestScore) {
        bestScore = sc;
        bestF = fRow;
        bestB = bRow;
      }
    }
  }

  for (let c = 0; c < 3; c++) {
    formation[c] = bestF[c];
    formation[c + 3] = bestB[c];
  }
  return formation;
}

function searchBestHeroTeam(
  owned: Map<string, HeroCacheEntry>,
  profile: StageProfile,
  emphasis: SearchEmphasis,
  excludeTeam?: Set<string>,
): string[] {
  // A fresh pull must not replace a trained member just for a bond or a
  // counter. Use the sixth member as reference so small rosters still fill
  // every slot. Apply the same floor to greedy and historical seeds.
  const growth = [...owned.values()].map(h => h.growthRatio).sort((a, b) => b - a);
  const sixth = growth[MAX_HEROES - 1] ?? 0;
  const cache = new Map([...owned].filter(([, h]) => h.growthRatio >= sixth / 2));
  const allEntries = [...cache.values()];
  if (allEntries.length <= MAX_HEROES) return allEntries.map((h) => h.id);
  // When fewer than six are trained, preserve those far ahead of every
  // possible replacement and let the remaining slots use the full pool.
  const core = allEntries.filter(h => h.growthRatio > 2 * sixth);

  const cScale = emphasis === 'stage_counter' ? 1.5 : 0.5;
  const candPool = [...allEntries].sort(
    (a, b) => b.baseQuality + b.counterAffinity * cScale - (a.baseQuality + a.counterAffinity * cScale),
  );

  const diversityPenalty = (team: readonly HeroCacheEntry[]) => {
    if (!excludeTeam) return 0;
    let overlap = 0;
    for (let i = 0; i < team.length; i++) if (excludeTeam.has(team[i].id)) overlap++;
    return overlap >= 5 ? 95 : overlap === 4 ? 26 : 0;
  };

  const seeds: HeroCacheEntry[][] = [];
  const greedy: HeroCacheEntry[] = [...core];
  for (let k = greedy.length; k < MAX_HEROES; k++) {
    let bestH: HeroCacheEntry | null = null;
    let bestSc = -1e9;
    for (let c = 0; c < candPool.length; c++) {
      const cand = candPool[c];
      if (greedy.includes(cand)) continue;
      greedy.push(cand);
      const sc =
        scoreHeroSetFast(greedy, profile, emphasis) -
        (excludeTeam?.has(cand.id) ? 18 : 0);
      greedy.pop();
      if (sc > bestSc) {
        bestSc = sc;
        bestH = cand;
      }
    }
    if (bestH) greedy.push(bestH);
  }
  seeds.push(greedy);

  for (const meta of [...FIELD_NOTES,...EMPIRICAL_META_LINEUPS]) {
    const team: HeroCacheEntry[] = [];
    const used = new Set<string>();
    for (let slot = 0; slot < MAX_HEROES; slot++) {
      const idealId = meta.formation[slot];
      const ownedIdeal = cache.get(idealId);
      if (ownedIdeal && !used.has(idealId)) {
        team.push(ownedIdeal);
        used.add(idealId);
      } else if ('substitutes' in meta) {
        const sub = meta.substitutes[slot]?.find((opt) => cache.has(opt.id) && !used.has(opt.id));
        if (sub) {
          team.push(cache.get(sub.id)!);
          used.add(sub.id);
        }
      }
    }
    for (let c = 0; c < candPool.length && team.length < MAX_HEROES; c++) {
      const cand = candPool[c];
      if (!used.has(cand.id)) {
        team.push(cand);
        used.add(cand.id);
      }
    }
    if (team.length === MAX_HEROES && core.every(h => team.includes(h))) seeds.push(team);
  }

  const scoredSeeds = seeds
    .map((team) => ({
      team,
      score: scoreHeroSetFast(team, profile, emphasis) - diversityPenalty(team),
    }))
    .sort((a, b) => b.score - a.score);

  const uniqueTop: HeroCacheEntry[][] = [];
  const seenKeys = new Set<string>();
  for (const item of scoredSeeds) {
    const key = item.team
      .map((h) => h.id)
      .sort()
      .join('|');
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    uniqueTop.push(item.team);
    if (uniqueTop.length >= 2) break;
  }

  let bestTeam = uniqueTop[0] ?? greedy;
  let bestVal = -1e9;

  for (let sIdx = 0; sIdx < uniqueTop.length; sIdx++) {
    const cur = [...uniqueTop[sIdx]];
    let curVal = scoreHeroSetFast(cur, profile, emphasis) - diversityPenalty(cur);
    const maxPasses = sIdx === 0 ? 2 : 1;
    for (let pass = 0; pass < maxPasses; pass++) {
      let improved = false;
      for (let i = 0; i < cur.length; i++) {
        if (core.includes(cur[i])) continue;
        for (let c = 0; c < candPool.length; c++) {
          const cand = candPool[c];
          if (cur.includes(cand)) continue;
          const prev = cur[i];
          cur[i] = cand;
          const val = scoreHeroSetFast(cur, profile, emphasis) - diversityPenalty(cur);
          if (val > curVal + 0.05) {
            curVal = val;
            improved = true;
          } else {
            cur[i] = prev;
          }
        }
      }
      if (!improved) break;
    }
    if (curVal > bestVal) {
      bestVal = curVal;
      bestTeam = cur;
    }
  }

  return bestTeam.map((h) => h.id);
}

function getHeroPressureForBadges(s: SaveSlotData, id: string, bonds: ReturnType<typeof computeSynergies>): number {
  const owned: OwnedDeity = s.roster[id] ?? { id, level: 50, stars: 5, realm: 4, skillLv: 5, awakened: true };
  const stats = bondStats(bonds, id, computeDeityStats(owned));
  return corePressure(id, stats.atk, stats.crit, stats.critDmg, owned.skillLv);
}

export function extractSynergyBadges(
  s: SaveSlotData,
  loadout: LineupLoadout,
  profile: StageProfile,
): SynergyBadge[] {
  const badges: SynergyBadge[] = [];
  const heroes = loadout.formation.filter((id): id is string => !!id && !!DEITIES[id]);
  const bonds = computeSynergies(heroes);

  const res = computeResonance(loadout.equippedTreasures);
  if (res.pattern !== 'none') {
    const shortRes = res.title.split(' · ')[0];
    badges.push({ kind: 'resonance', label: `${shortRes} ${res.pattern}`, tone: 'gold' });
  }

  if (heroes.includes('pangu') && s.roster.pangu?.awakened && loadout.equippedTreasures.includes('kaiti_axe')) {
    badges.push({ kind: 'relic', label: '盘古·化盾开天', tone: 'gold' });
  }
  if (loadout.equippedTreasures.includes('qian_kun_ding') && heroes.some(id => suppliesShields(id,s.roster[id]?.awakened))) {
    badges.push({ kind: 'relic', label: '乾坤鼎·反震回怒', tone: 'ice' });
  }

  if (heroes.includes('nuwa')) {
    let coreId = '';
    let bestP = 0;
    for (const id of heroes) {
      if (id === 'nuwa') continue;
      const p = getHeroPressureForBadges(s, id, bonds);
      if (p > bestP) {
        bestP = p;
        coreId = id;
      }
    }
    if (coreId) {
      badges.push({ kind: 'heartlink', label: `${s.roster.nuwa?.awakened ? '补天破界' : '补天契'}·${DEITIES[coreId].name}`, tone: 'jade' });
    }
  }

  for (const b of bonds) {
    badges.push({ kind: 'bond', label: `${b.rank} · ${b.name}`, tone: b.rank === 'SSS' ? 'gold' : 'jade' });
  }

  const panguSlot = loadout.formation.indexOf('pangu');
  const mate=panguSlot>=0 && panguSlot<3 ? loadout.formation[panguSlot+3] : null;
  if (mate && DEITIES[mate]) {
    badges.push({ kind: 'pangu_cover', label: `擎天代受·${DEITIES[mate].name}`, tone: 'gold' });
  }

  const aobingSlot = loadout.formation.indexOf('ao_bing');
  if (aobingSlot >= 0) {
    const mate = loadout.formation[aobingSlot < 3 ? aobingSlot + 3 : aobingSlot - 3];
    if (mate && DEITIES[mate]) {
      badges.push({ kind: 'aobing_scales', label: `龙鳞护列·${DEITIES[mate].name}`, tone: 'ice' });
    }
  }

  const reactions = detectTeamReactions(heroes);
  for (const r of reactions.slice(0, 2)) {
    badges.push({
      kind: 'reaction',
      label: r.label,
      tone: r.kind === 'electro' ? 'ice' : r.kind === 'melt' ? 'ember' : r.kind === 'bloom' ? 'jade' : 'gold',
    });
  }

  const counterBadges: SynergyBadge[] = [];
  const tags = heroes.map(id => lineupTags(id, s.roster[id]?.awakened));
  const hasArrayBreak =
    loadout.deckScrolls.includes('art_break_array') ||
    tags.some(t => t.has('array_break')) ||
    loadout.equippedTreasures.some((tid) => !!tid && !!TREASURES[tid]?.active.breakArray);
  if (profile.hasEnemyArray && hasArrayBreak) {
    counterBadges.push({ kind: 'counter', label: '破阵反制', tone: 'violet' });
  }
  if (profile.hasBacklineSnipers && (loadout.deckScrolls.includes('guard_qimen') || mate)) {
    counterBadges.push({ kind: 'counter', label: '护后防切', tone: 'ice' });
  }
  if (
    profile.hasHeavyDebuff &&
    (loadout.deckScrolls.includes('guard_qingxin') ||
      tags.some(t => t.has('cleanse') || t.has('cc_save')))
  ) {
    counterBadges.push({ kind: 'counter', label: '净厄解控', tone: 'jade' });
  }
  if (
    profile.hasBoss &&
    (loadout.deckScrolls.includes('guard_dinghai') ||
      (profile.hasAoEBossUlt&&loadout.deckScrolls.includes('guard_jinguang')) ||
      loadout.deckScrolls.includes('guard_tishen'))
  ) {
    counterBadges.push({ kind: 'counter', label: '护法防爆', tone: 'violet' });
  }

  const maxTotal = 7;
  const keepCounters = counterBadges.slice(0, 3);
  const keepBase = badges.slice(0, Math.max(2, maxTotal - keepCounters.length));
  return [...keepBase, ...keepCounters];
}

function computeLineupDiff(s: SaveSlotData, playable: LineupLoadout): LineupRecommendation['diff'] {
  const curForm = slotsOf(s, 'deity');
  const curRelics = slotsOf(s, 'treasure');
  let heroesChanged = 0;
  for (let i = 0; i < MAX_HEROES; i++) {
    if ((curForm[i] ?? null) !== (playable.formation[i] ?? null)) heroesChanged++;
  }
  let treasuresChanged = 0;
  for (let i = 0; i < MAX_RELICS; i++) {
    if ((curRelics[i] ?? null) !== (playable.equippedTreasures[i] ?? null)) treasuresChanged++;
  }
  const curScrollSet = new Set(s.deckScrolls);
  const nextScrollSet = new Set(playable.deckScrolls);
  const scrollsChanged = Math.max(
    playable.deckScrolls.filter((id) => !curScrollSet.has(id)).length,
    s.deckScrolls.filter((id) => !nextScrollSet.has(id)).length,
  );
  return {
    heroesChanged,
    treasuresChanged,
    scrollsChanged,
    identical: heroesChanged === 0 && treasuresChanged === 0 && scrollsChanged === 0,
  };
}

function describeArchetypeLabel(heroes: string[], reactions: Array<{ kind: string; label: string }>): string {
  if (heroes.includes('tongtian') && heroes.includes('yuanshi') && heroes.includes('laojun')) return '三清同道阵';
  if (heroes.includes('pangu') && heroes.includes('nuwa')) return '开天补天阵';
  if (heroes.includes('tieshan') && heroes.includes('luohou')) return '借风魔焰阵';
  if (heroes.includes('nuwa')) return '女娲灵契阵';
  if (reactions.some((r) => r.kind === 'electro') && reactions.some((r) => r.kind === 'melt')) return '雷火双鸣阵';
  if (heroes.includes('tongtian') && heroes.includes('hong_haier')) return '焚天剑阵';
  if (reactions.some((r) => r.kind === 'electro')) return '水雷感电阵';
  if (reactions.some((r) => r.kind === 'melt') || reactions.some((r) => r.kind === 'shatter')) return '三昧破甲阵';
  if (heroes.includes('pangu')) return '擎天护核阵';
  return '均衡强攻阵';
}

export function buildOwnedRationale(
  s: SaveSlotData,
  st: StageDef,
  loadout: LineupLoadout,
  profile: StageProfile,
  mode: 'best_owned' | 'stage_counter',
  badges: SynergyBadge[],
): LineupRecommendation['rationale'] {
  const heroes = loadout.formation.filter((id): id is string => !!id);
  const bonds = computeSynergies(heroes);
  const carries = heroes
    .map(id=>({id,pressure:getHeroPressureForBadges(s,id,bonds)}))
    .filter(h=>h.pressure>0)
    .sort((a,b)=>b.pressure-a.pressure)
    .slice(0, 2)
    .map(h=>DEITIES[h.id].name);
  const frontNames = loadout.formation
    .slice(0, 3)
    .filter((id): id is string => !!id)
    .slice(0, 2)
    .map((id) => DEITIES[id].name);
  const reactions = detectTeamReactions(heroes);
  const res = computeResonance(loadout.equippedTreasures);
  const companyHint = profile.companyName ? ENDLESS_COMPANY_HINTS[profile.companyName] : undefined;

  let core: string;
  if (mode === 'stage_counter' && companyHint) {
    core = `「${profile.companyName}」${companyHint.focus}。`;
  } else if (mode === 'stage_counter' && profile.hasBoss && profile.bossId && DEITIES[profile.bossId]) {
    const bossName = DEITIES[profile.bossId].name;
    const keyCounter = profile.hasEnemyArray && loadout.deckScrolls.includes('art_break_array')
      ? '破阵玄光锥直击敌阵'
      : loadout.deckScrolls.includes('guard_qingxin')
        ? '清心玉镜诀化解减益'
        : profile.hasBacklineSnipers && loadout.deckScrolls.includes('guard_qimen')
          ? '奇门截影阵拦截切后'
          : loadout.deckScrolls.includes('guard_dinghai')
            ? '定海镇魂印压制绝技'
            : `${carries.join('与') || '主力'}集火速破`;
    core = `迎战${bossName}，让${frontNames.join('、') || '前排'}挡在前面，${keyCounter}。`;
  } else {
    const bondText =
      badges.find((b) => b.kind === 'heartlink' || b.kind === 'pangu_cover' || b.kind === 'relic')?.label ??
      reactions[0]?.label ??
      (res.pattern !== 'none' ? `${res.title.split(' · ')[0]}` : '攻守均衡');
    core = `${frontNames.join('、') || '前排'}守前线，${carries.join('与') || '队友'}主攻。${bondText==='攻守均衡'?'':`配合「${bondText}」。`}`;
  }

  const strengths: string[] = [];
  if (reactions.length > 0) strengths.push(`${reactions.map((r) => r.label).join('+')}`);
  if (res.pattern !== 'none') strengths.push(`${res.title.split(' · ')[0]}（${res.pattern}）`);
  for (const b of badges) {
    if (strengths.length >= 3) break;
    if (b.kind === 'counter' || b.kind === 'heartlink' || b.kind === 'pangu_cover' || b.kind === 'bond' || b.kind === 'relic') {
      if (!strengths.includes(b.label)) strengths.push(b.label);
    }
  }
  if (strengths.length < 2) {
    strengths.push(heroes.length >= 6 ? '六将齐备' : '按现有练度配队');
  }

  let caution: string;
  if (heroes.length < MAX_HEROES) {
    caution = `当前可上阵 ${heroes.length} 名神将，还有 ${MAX_HEROES-heroes.length} 个空位。`;
  } else if (profile.hasEnemyArray && !s.unlockedScrolls.includes('art_break_array') &&
             !badges.some(b => b.label === '破阵反制')) {
    const unlockTxt = formatScrollUnlockSource(SECRET_SCROLLS.art_break_array.unlockSource);
    caution = `破阵玄光锥尚未解锁（${unlockTxt}），可先集火敌方阵眼。`;
  } else if (mode === 'stage_counter' && companyHint) {
    const response = loadout.deckScrolls.find(id=>companyHint.preferScrolls?.includes(id));
    caution = response ? `本阵带有${SECRET_SCROLLS[response].name}，${SECRET_SCROLLS[response].shortTag}。`
      : companyHint.caution;
  } else if (profile.hasEnemyArray) {
    caution = st.enemyArrayId
      ? `敌方开场布下「${SECRET_SCROLLS[st.enemyArrayId].name}」。先破阵让敌人掉怒，再放绝技。`
      : '首领到半血时会布阵。留一手破阵招式，等大阵展开再用。';
  } else if (profile.hasBacklineSnipers && !s.unlockedScrolls.includes('guard_qimen')) {
    caution = `敌方有后排穿袭单位，通关 2-1 解锁【奇门截影阵】后可进一步护住后排。`;
  } else if (profile.hasHeavyDebuff) {
    caution = '敌方减益密集，优先保护主攻手，避免连续受控。';
  } else {
    caution = '先看敌人瞄准了谁，再决定留哪张牌。';
  }

  return { core, strengths: strengths.slice(0, 3), caution };
}

function buildOwnedRecommendation(
  s: SaveSlotData,
  st: StageDef,
  cache: Map<string, HeroCacheEntry>,
  profile: StageProfile,
  mode: 'best_owned' | 'stage_counter',
  emphasis: SearchEmphasis,
  idSuffix: string,
  excludeTeam?: Set<string>,
): LineupRecommendation {
  // Keep a measured setup intact only inside its tested range, with all
  // fourteen slots available at the measured training. Missing cards,
  // other growth bands and alternatives always use live collection search.
  // In a tie, prefer a counter to burns or single-target backline attacks.
  let measured:FieldNote|undefined;
  if(!excludeTeam && profile.endlessFloor>=181 && profile.endlessFloor<=410){
    let best=-Infinity;
    for(const note of FIELD_NOTES){
      // Two of 48 targeted replays against Pangu exceeded 1,000 rounds.
      if(note.id==='peak_curse' && profile.endlessFloor===374)continue;
      if(!note.formation.every(id=>s.roster[id]?.awakened && s.roster[id].level===growthCap('deity')) ||
         !note.treasures.every(id=>s.treasures[id]?.level===growthCap('treasure')) ||
         !note.scrolls.every(id=>s.unlockedScrolls.includes(id)))continue;
      const counter=mode==='stage_counter' && (profile.burnCasters>=2 ? note.formation.some(id=>id==='tieshan') :
        profile.hasBacklineSnipers && note.formation.some(id=>id==='pangu'));
      // Within the early course prefer a relevant response if the
      // measured records differ by at most two wins out of 120.
      const score=profile.endlessFloor<=260
        ? note.tour+Number(counter)*2.5+note.summit/400
        : note.summit+Number(counter)*2.5+note.tour/400;
      if(score>best){best=score;measured=note;}
    }
  }
  const heroes = measured ? [...measured.formation] : searchBestHeroTeam(cache, profile, emphasis, excludeTeam);
  const formation = measured ? heroes : optimizePlacement(heroes, cache, profile);
  const equippedTreasures:LineupLoadout['equippedTreasures'] = measured ? [...measured.treasures] : optimizeTreasures(s, heroes, profile, emphasis);
  const deckScrolls = measured ? [...measured.scrolls] : optimizeScrolls(s, heroes, equippedTreasures, profile, emphasis);
  const loadout: LineupLoadout = { formation, equippedTreasures, deckScrolls };
  const badges = extractSynergyBadges(s, loadout, profile);
  const reactions = detectTeamReactions(heroes);
  const archLabel = measured?.shortName ?? describeArchetypeLabel(heroes, reactions);
  const rationale=buildOwnedRationale(s, st, loadout, profile, mode, badges);
  if(measured && mode==='best_owned')rationale.caution=measured.tip;

  const stageTag = st.chapter === 6 ? profile.companyName ?? `无尽${st.stageNum}重` : st.id;
  const title =
    mode === 'stage_counter'
      ? idSuffix === 'alt'
        ? `${stageTag} 稳守备选 · ${archLabel}`
        : `${stageTag} 破局 · ${archLabel}`
      : idSuffix === 'alt'
        ? `替选流派 · ${archLabel}`
        : `推荐阵容 · ${archLabel}`;

  const shortTitle =
    mode === 'stage_counter'
      ? idSuffix === 'alt'
        ? `稳守备选`
        : `${stageTag} 针对`
      : idSuffix === 'alt'
        ? archLabel
        : `首选·${archLabel}`;

  const tierTag =
    mode === 'stage_counter'
      ? profile.companyName
        ? `针对「${profile.companyName}」`
        : `针对 ${st.id} 关卡机制`
      : idSuffix === 'alt'
        ? '换个打法'
        : measured ? '满练度 · 天机阵谱原阵' : '按当前练度与配合推荐';

  return {
    id: `${mode}_${idSuffix}`,
    mode,
    title,
    shortTitle,
    tierTag,
    ownershipNote: heroes.length < MAX_HEROES ? `现有 ${heroes.length} 将可上阵` : '均已拥有',
    ideal: {
      formation: [...loadout.formation],
      equippedTreasures: [...loadout.equippedTreasures],
      deckScrolls: [...loadout.deckScrolls],
    },
    playable: loadout,
    substitutions: [],
    badges,
    rationale,
    diff: computeLineupDiff(s, loadout),
  };
}

function pickHeroSubstitute(
  cache: Map<string, HeroCacheEntry>,
  meta: EmpiricalMetaLineup | FieldNote,
  slot: number,
  used: Set<string>,
): { id: string | null; reason: string } {
  const idealId = meta.formation[slot];
  const ideal = DEITIES[idealId];
  const role = assess({id:idealId,level:50,stars:5,realm:4,skillLv:5,awakened:true});
  const remaining = [...used];
  const healingNeeded = healsTeam(idealId) && !remaining.some(id=>cache.get(id)?.healer);
  const reactions = detectTeamReactions(remaining).length;
  let best: HeroCacheEntry | undefined;
  let bestScore = -Infinity;
  for (const h of cache.values()) {
    if (used.has(h.id)) continue;
    const def = DEITIES[h.id];
    // Compare actual capabilities. A support who deals damage and another
    // who restores HP may share a class without covering the same role.
    let overlap = 0;
    for (const axis of AXES) overlap += Math.min(h.share[axis],role.profile[axis]/role.total);
    let fit = overlap * 58;
    if (healingNeeded && h.healer) fit += 60;
    if (slot<3 && h.isFrontRole) fit += 10;
    if (def.role===ideal.role) fit += 6;
    if (def.element===ideal.element) fit += 5;
    if (def.path===ideal.path) fit += 4;
    if (BONDS.some(b=>b.members.includes(h.id)&&b.members.every(id=>id===h.id||used.has(id)))) fit += 20;
    fit += (detectTeamReactions([...remaining,h.id]).length - reactions) * 6;
    // Legacy alternatives can break a close tie, never skip ownership,
    // training and the actual job that has been left vacant.
    if ('substitutes' in meta && meta.substitutes[slot]?.some(opt=>opt.id===h.id)) fit += 3;
    const score = h.baseQuality*.72 + 32*h.readiness + (fit+h.counterAffinity)*Math.min(1,h.growthRatio);
    if (score>bestScore) {best=h;bestScore=score;}
  }
  if(!best) return {id:null,reason:'暂无其他神将可补位'};
  const reason = healingNeeded && best.healer ? '接替全队治疗'
    : best.share.strike>=.42 ? '补足输出'
    : slot<3 && best.isFrontRole ? '补足前排承伤'
    : best.healer ? '补充治疗'
    : best.share.control >= .15 ? '补充控场'
    : '按现有练度补位';
  return {id:best.id,reason};
}

function buildMetaRecommendation(
  s: SaveSlotData,
  st: StageDef,
  cache: Map<string, HeroCacheEntry>,
  meta: EmpiricalMetaLineup | FieldNote,
  profile: StageProfile,
): LineupRecommendation {
  const ideal: LineupLoadout = {
    formation: [...meta.formation],
    equippedTreasures: [...meta.treasures],
    deckScrolls: [...meta.scrolls],
  };

  const substitutions: SubstitutionNote[] = [];

  const playableForm: Array<string | null> = Array(MAX_HEROES).fill(null);
  const usedHeroes = new Set<string>();
  const missingHeroSlots: number[] = [];
  for (let i = 0; i < MAX_HEROES; i++) {
    const hid = ideal.formation[i]!;
    if (hasCard(s, 'deity', hid) && !usedHeroes.has(hid)) {
      playableForm[i] = hid;
      usedHeroes.add(hid);
    } else {
      missingHeroSlots.push(i);
    }
  }
  for (const slot of missingHeroSlots) {
    const idealId = ideal.formation[slot]!;
    const sub = pickHeroSubstitute(cache, meta, slot, usedHeroes);
    playableForm[slot] = sub.id;
    if (sub.id) usedHeroes.add(sub.id);
    substitutions.push({ kind: 'deity', slot, idealId, substituteId: sub.id, reason: sub.reason });
  }

  const playableRelics: [string | null, string | null, string | null, string | null] = [null, null, null, null];
  const usedRelics = new Set<string>();
  const missingRelicSlots: number[] = [];
  for (let i = 0; i < MAX_RELICS; i++) {
    const tid = ideal.equippedTreasures[i]!;
    if (hasCard(s, 'treasure', tid) && !usedRelics.has(tid)) {
      playableRelics[i] = tid;
      usedRelics.add(tid);
    } else {
      missingRelicSlots.push(i);
    }
  }
  const heroes = [...usedHeroes];
  const missingRelicsById = missingRelicSlots.map(i=>ideal.equippedTreasures[i]!);
  const spareRelics = missingRelicSlots.length ?
    optimizeTreasures(s,heroes,profile,'balanced',usedRelics,missingRelicsById)
      .filter((id):id is string=>!!id&&!usedRelics.has(id)) : [];
  for (const slot of missingRelicSlots) {
    const idealId = ideal.equippedTreasures[slot]!;
    const match = spareRelics.findIndex(id=>TREASURES[id].path===TREASURES[idealId].path);
    const [substituteId = null] = spareRelics.splice(Math.max(0,match),1);
    playableRelics[slot] = substituteId;
    const reason = !substituteId ? '暂无其他灵宝可补位' :
      TREASURES[substituteId].path===TREASURES[idealId].path ? '保留原道途' : TREASURES[substituteId].active.summary;
    substitutions.push({ kind:'treasure',slot,idealId,substituteId,reason });
  }

  const resolvedScrollSlots: Array<string | null> = Array(MAX_SCROLLS).fill(null);
  const usedScrolls = new Set<string>();
  const missingScrollSlots: number[] = [];
  for (let i = 0; i < ideal.deckScrolls.length; i++) {
    const sid = ideal.deckScrolls[i];
    if (hasCard(s, 'scroll', sid) && !usedScrolls.has(sid)) {
      resolvedScrollSlots[i] = sid;
      usedScrolls.add(sid);
    } else {
      missingScrollSlots.push(i);
    }
  }
  const spareScrolls = missingScrollSlots.length ?
    optimizeScrolls(s,heroes,playableRelics,profile,'balanced',usedScrolls).filter(id=>!usedScrolls.has(id)) : [];
  for (const slot of missingScrollSlots) {
    const idealId = ideal.deckScrolls[slot];
    const substituteId = spareScrolls.shift() ?? null;
    resolvedScrollSlots[slot] = substituteId;
    const reason = substituteId ? SECRET_SCROLLS[substituteId].shortTag : '暂无其他秘卷可补位';
    substitutions.push({kind:'scroll',slot,idealId,substituteId,reason});
  }
  const playableScrolls = resolvedScrollSlots.filter((id): id is string => !!id);

  const playable: LineupLoadout = {
    formation: playableForm,
    equippedTreasures: playableRelics,
    deckScrolls: playableScrolls,
  };

  const missingDeities = substitutions.filter((x) => x.kind === 'deity').length;
  const missingRelics = substitutions.filter((x) => x.kind === 'treasure').length;
  const missingScrolls = substitutions.filter((x) => x.kind === 'scroll').length;
  const totalMissing = substitutions.length;

  const ownershipNote =
    totalMissing === 0
      ? '已集齐 · 按当前练度上阵'
      : [
          missingDeities ? `缺 ${missingDeities} 将` : '',
          missingRelics ? `缺 ${missingRelics} 宝` : '',
          missingScrolls ? `缺 ${missingScrolls} 卷` : '',
        ]
          .filter(Boolean)
          .join(' · ') + (substitutions.some(x=>!x.substituteId) ? '（仍有空位）' : '（已补位）');

  const badges = extractSynergyBadges(s,playable,profile);
  const rationale = buildOwnedRationale(s,st,playable,profile,'best_owned',badges);
  const repaired = totalMissing > 0;
  if(!repaired && 'tour' in meta)rationale.caution=meta.tip;
  const actualName = describeArchetypeLabel(heroes,detectTeamReactions(heroes));

  return {
    id: `meta_${meta.id}`,
    mode: 'meta_top',
    title: repaired ? `${meta.shortName}替补 · ${actualName}` : meta.name,
    shortTitle: meta.shortName,
    tierTag: repaired ? '原阵缺卡 · 按现有阵容调整' : 'tour' in meta ?
      `满练度 · 无尽181–410重抽测 ${meta.tour+meta.summit}胜 / 270场` : `V6.1 原阵记录 · 胜率 ${(meta.heldOutWr * 100).toFixed(1)}% · 无尽 ${meta.maxFloorGe50Wr} 层`,
    ownershipNote,
    ideal,
    playable,
    substitutions,
    badges,
    rationale,
    diff: computeLineupDiff(s, playable),
  };
}

/**
 * Deterministic owned-card search. Battle simulations stay in the offline harness.
 */
export function recommendLineups(
  s: SaveSlotData,
  st: StageDef,
  mode: RecommendationMode,
): LineupRecommendation[] {
  const profile = analyzeStage(st);
  const cache = buildHeroCache(s, profile);

  if (mode === 'meta_top') {
    return [...FIELD_NOTES,...EMPIRICAL_META_LINEUPS].map((meta) => buildMetaRecommendation(s, st, cache, meta, profile));
  }

  const ownedCount = cache.size;
  if (mode === 'stage_counter') {
    const primary = buildOwnedRecommendation(s, st, cache, profile, 'stage_counter', 'stage_counter', 'primary');
    if (ownedCount < 8) return [primary];
    const primarySet = new Set(primary.playable.formation.filter((id): id is string => !!id));
    const alt = buildOwnedRecommendation(s, st, cache, profile, 'stage_counter', 'sustain_control', 'alt', primarySet);
    const diffCount = alt.playable.formation.filter((id) => id && !primarySet.has(id)).length;
    return diffCount >= 2 ? [primary, alt] : [primary];
  }

  const primary = buildOwnedRecommendation(s, st, cache, profile, 'best_owned', 'balanced', 'primary');
  if (ownedCount < 8) return [primary];
  const primarySet = new Set(primary.playable.formation.filter((id): id is string => !!id));
  const altEmphasis: SearchEmphasis = primary.playable.formation.includes('nuwa') ? 'burst_tempo' : 'sustain_control';
  const alt = buildOwnedRecommendation(s, st, cache, profile, 'best_owned', altEmphasis, 'alt', primarySet);
  const diffCount = alt.playable.formation.filter((id) => id && !primarySet.has(id)).length;
  return diffCount >= 2 ? [primary, alt] : [primary];
}

/**
 * Backward-compatible 6-slot formation recommender.
 * Delegates to `best_owned`.
 */
export function suggestFormation(s: SaveSlotData, st: StageDef): Array<string | null> {
  const best = recommendLineups(s, st, 'best_owned')[0];
  return best ? [...best.playable.formation] : Array(MAX_HEROES).fill(null);
}
