import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from '../engine/limits';
import { FIELD_NOTES, type FieldNote } from './fieldNotes';
import { PEAK_DEITY_POWER } from '../engine/peakPowerCalibration';
import { DEITIES, isOffensiveSupport } from './deities';
import { formatScrollUnlockSource, SECRET_SCROLLS } from './scrolls';
import { computeResonance, getTreasureActiveMultiplier, getTreasurePassiveValue, TREASURES, TREASURE_TIER_INFO } from './treasures';
import { corePressure, suppliesShields } from '../engine/battleLinks';
import { computeSynergies } from '../engine/battleSummaryHelpers';
import { BONDS, bondStats } from '../engine/bonds';
import { hasCard, slotsOf } from '../engine/loadout';
import { computeDeityStats, growthCap } from '../engine/progression';
import { assess, AXES, type Profile } from '../engine/skillValue';
import { cardPower, treasurePower, formationPower } from '../engine/power';
import type { ElementType, OwnedDeity, OwnedTreasure, PathType, SaveSlotData, StageDef } from '../types';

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

export interface MetaSubstituteOption {
  id: string;
}

export interface EmpiricalMetaLineup {
  id: string;
  name: string;
  shortName: string;
  formation: readonly [string, string, string, string, string, string];
  treasures: readonly [string, string, string, string];
  scrolls: readonly [string, string, string, string];
  substitutes: Readonly<Record<number, readonly MetaSubstituteOption[]>>;
}

export const EMPIRICAL_META_LINEUPS: readonly EmpiricalMetaLineup[] = [
  {
    id: 'sword_metal',
    name: '诛仙剑阵王牌流',
    shortName: '诛仙剑阵',
    formation: ['fuxi', 'zhao_gongming', 'tieshan', 'hong_haier', 'tongtian', 'laojun'],
    treasures: ['annihilation_mill', 'jade_disc_fate', 'zhuxian_sword_map', 'zi_jin_gourd'],
    scrolls: ['array_wuxing', 'art_divine_focus', 'array_jiuqu', 'art_weak_curse'],
    substitutes: {
      0: [
        { id: 'nuwa' },
        { id: 'baize' },
        { id: 'jiang_ziya' },
      ],
      1: [
        { id: 'nezha' },
        { id: 'pangu' },
        { id: 'niu_mowang' },
      ],
      2: [
        { id: 'wen_zhong' },
        { id: 'yunxiao' },
        { id: 'yuanshi' },
      ],
      3: [
        { id: 'wen_zhong' },
        { id: 'yunxiao' },
        { id: 'yuanshi' },
      ],
      4: [
        { id: 'wen_zhong' },
        { id: 'yunxiao' },
        { id: 'yuanshi' },
      ],
      5: [
        { id: 'nuwa' },
        { id: 'baize' },
        { id: 'jiang_ziya' },
      ],
    },
  },
  {
    id: 'control_drain',
    name: '控场断怒压制流',
    shortName: '控场断怒',
    formation: ['yuanshi', 'laojun', 'wen_zhong', 'fuxi', 'zhao_gongming', 'baize'],
    treasures: ['annihilation_mill', 'zhuxian_sword_map', 'jade_disc_fate', 'dinghai_pearls'],
    scrolls: ['art_spirit_breath', 'art_divine_focus', 'art_shift_formation', 'array_zhuxian'],
    substitutes: {
      0: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'yunxiao' },
      ],
      1: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'yunxiao' },
      ],
      2: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'yunxiao' },
      ],
      3: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'yunxiao' },
      ],
      4: [
        { id: 'pangu' },
        { id: 'nezha' },
        { id: 'hong_haier' },
      ],
      5: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'yunxiao' },
      ],
    },
  },
  {
    id: 'budget_non_origin',
    name: '无太初平民战神阵',
    shortName: '无太初战神',
    formation: ['zhao_gongming', 'nezha', 'wen_zhong', 'hong_haier', 'baize', 'jiang_ziya'],
    treasures: ['qian_kun_ding', 'annihilation_mill', 'zi_jin_gourd', 'jade_disc_fate'],
    scrolls: ['array_wuxing', 'art_golden_elixir', 'art_break_array', 'array_liangyi'],
    substitutes: {
      0: [
        { id: 'pangu' },
        { id: 'tongtian' },
        { id: 'niu_mowang' },
      ],
      1: [
        { id: 'pangu' },
        { id: 'tongtian' },
        { id: 'niu_mowang' },
      ],
      2: [
        { id: 'tongtian' },
        { id: 'yunxiao' },
        { id: 'yuanshi' },
      ],
      3: [
        { id: 'tongtian' },
        { id: 'yunxiao' },
        { id: 'yuanshi' },
      ],
      4: [
        { id: 'tongtian' },
        { id: 'fuxi' },
        { id: 'nuwa' },
      ],
      5: [
        { id: 'tongtian' },
        { id: 'fuxi' },
        { id: 'nuwa' },
      ],
    },
  },
  {
    id: 'burn_melt',
    name: '三昧焚天连携流',
    shortName: '三昧焚天',
    formation: ['hong_haier', 'nezha', 'niu_mowang', 'wen_zhong', 'yunxiao', 'laojun'],
    treasures: ['annihilation_mill', 'jade_disc_fate', 'qian_kun_ding', 'feng_huo_banner'],
    scrolls: ['art_shift_formation', 'art_divine_focus', 'array_bagua', 'array_wuxing'],
    substitutes: {
      0: [
        { id: 'tongtian' },
        { id: 'yuanshi' },
        { id: 'fuxi' },
      ],
      1: [
        { id: 'zhao_gongming' },
        { id: 'pangu' },
        { id: 'tongtian' },
      ],
      2: [
        { id: 'zhao_gongming' },
        { id: 'pangu' },
        { id: 'tongtian' },
      ],
      3: [
        { id: 'tongtian' },
        { id: 'yuanshi' },
        { id: 'fuxi' },
      ],
      4: [
        { id: 'tongtian' },
        { id: 'yuanshi' },
        { id: 'fuxi' },
      ],
      5: [
        { id: 'fuxi' },
        { id: 'tongtian' },
        { id: 'nuwa' },
      ],
    },
  },
  {
    id: 'water_thunder',
    name: '水雷感电回怒流',
    shortName: '水雷感电',
    formation: ['yunxiao', 'zhao_gongming', 'wen_zhong', 'fuxi', 'yuanshi', 'laojun'],
    treasures: ['dinghai_pearls', 'jade_disc_fate', 'annihilation_mill', 'zhuxian_sword_map'],
    scrolls: ['art_weak_curse', 'art_divine_focus', 'array_wuxing', 'art_aegis_bell'],
    substitutes: {
      0: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'tieshan' },
      ],
      1: [
        { id: 'nezha' },
        { id: 'pangu' },
        { id: 'hong_haier' },
      ],
      2: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'tieshan' },
      ],
      3: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'baize' },
      ],
      4: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'tieshan' },
      ],
      5: [
        { id: 'hong_haier' },
        { id: 'tongtian' },
        { id: 'baize' },
      ],
    },
  },
  {
    id: 'nuwa_protect',
    name: '女娲灵契护阵流',
    shortName: '女娲灵契',
    formation: ['yuanshi', 'zhao_gongming', 'wen_zhong', 'nuwa', 'fuxi', 'tongtian'],
    treasures: ['annihilation_mill', 'zhuxian_sword_map', 'jade_disc_fate', 'dinghai_pearls'],
    scrolls: ['guard_jinguang', 'art_battle_drum', 'array_wuxing', 'array_zhuxian'],
    substitutes: {
      0: [
        { id: 'hong_haier' },
        { id: 'yunxiao' },
        { id: 'tieshan' },
      ],
      1: [
        { id: 'hong_haier' },
        { id: 'nezha' },
        { id: 'pangu' },
      ],
      2: [
        { id: 'hong_haier' },
        { id: 'yunxiao' },
        { id: 'tieshan' },
      ],
      3: [
        { id: 'hong_haier' },
        { id: 'yunxiao' },
        { id: 'baize' },
      ],
      4: [
        { id: 'hong_haier' },
        { id: 'baize' },
        { id: 'yunxiao' },
      ],
      5: [
        { id: 'hong_haier' },
        { id: 'yunxiao' },
        { id: 'tieshan' },
      ],
    },
  },
];

// ==============================================================================
// Free search uses the current roster and its live skill mix. Repairing a specific vacancy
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
    caution: '切忌带过多坦克和辅助，保持高输出与控怒速破后排女娲。',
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
  if (id === 'fuxi' || id === 'tongtian') tags.add('rage_drain');
  if (id === 'wen_zhong' || id === 'xifang' || id === 'ao_bing' || (awakened && (id === 'yunxiao' || id === 'nuwa'))) tags.add('rage_battery');
  if (awakened && id === 'hongjun') tags.add('shield_break');
  if (id === 'guanyin' || (awakened && id === 'fuxi')) tags.add('protect');
  if (id === 'guanyin' || id === 'nuwa' || id === 'tang_sanzang' || (awakened && id === 'xifang')) tags.add('cc_save');
  if (['hong_haier', 'tongtian', 'wen_zhong', 'nezha', 'yuanshi', 'pangu', 'sun_wukong', 'hou_yi', 'leizhenzi'].includes(id) || id === 'luohou' || id === 'kunpeng') tags.add('carry');
  activeTags.set(key, tags);
  return tags;
}

// Use the same peak order as the catalogue. Training is applied once below.
const strongest = Math.max(...Object.values(PEAK_DEITY_POWER));

// The three tabs score the same roster against the same opponents.
// Keep one snapshot per roster. Gear, scrolls and loadout diffs are always live.
const heroSnapshots = new WeakMap<SaveSlotData['roster'], {
  key: string;
  entries: Map<string, HeroCacheEntry>;
}>();

function heroSnapshot(s: SaveSlotData, profile: StageProfile) {
  const key = JSON.stringify([profile, s.roster]);
  const cached = heroSnapshots.get(s.roster);
  if (cached?.key === key) return cached.entries;
  const entries = buildHeroCache(s, profile);
  heroSnapshots.set(s.roster, { key, entries });
  return entries;
}

function buildHeroCache(s: SaveSlotData, profile: StageProfile): Map<string, HeroCacheEntry> {
  const map = new Map<string, HeroCacheEntry>();
  const ownedList = Object.values(s.roster).filter((o) => DEITIES[o.id]?.playable);
  if (ownedList.length === 0) return map;


  const growth=(id:string)=>values.get(id)!.total/PEAK_DEITY_POWER[id];
  const values = new Map(ownedList.map(o => [o.id, assess(o)]));
  const rawGrowths=ownedList.map(o=>growth(o.id)).sort((a,b)=>b-a);
  const topN = Math.min(6,rawGrowths.length);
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
    const stats = computeDeityStats(owned);
    const pressure = corePressure(id, stats.atk, stats.crit, stats.critDmg, owned.skillLv);
    const relGrowth = growth(id) / Math.max(0.05, refGrowth);
    const value = values.get(id)!;
    const share = { ...value.profile };
    for (const axis of AXES) share[axis] /= Math.max(1, value.total);
    const overall=100*PEAK_DEITY_POWER[id]/strongest;
    const sc={burst:100*share.strike,control:100*share.control,survival:100*share.guard,
      sustain:100*share.aid,highEndless:overall};
    const defenseWeight=profile.tier==='high_endless'?.16:avgTopLv>=24?.10:.08;
    const envScore=overall*(1-defenseWeight)+sc.survival*defenseWeight;
    const healer = healsTeam(id);
    // Keep the power gap meaningful alongside the one-off team bonuses.
    const baseQuality=2*envScore*relGrowth;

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

    const tankiness = stats.hp + stats.def * 6 + (def.role === 'tank' ? stats.hp * 0.36 : 0);
    let frontSuitability = def.role === 'tank' ? 115 : def.role === 'support' ? 35 : -30;
    if (isOffensiveSupport(id)) frontSuitability -= 18;
    if (id === 'pangu') frontSuitability += 38;
    else if (id === 'ao_bing') frontSuitability += 26;
    else if (id === 'donghuang' || id === 'xingtian') frontSuitability += 44;
    else if (id === 'zhu_bajie' || id === 'sha_wujing') frontSuitability += 32;
    else if (id === 'zhao_gongming' || id === 'niu_mowang') frontSuitability += 22;
    else if (id === 'hou_yi') frontSuitability -= 130;
    else if (PURE_HEALERS[id]) frontSuitability -= 28;
    else if (id === 'hong_haier' || id === 'tongtian' || id === 'yang_jian') frontSuitability -= 35;
    else if (id === 'baize' || id === 'jiang_ziya' || id === 'shen_gongbao') frontSuitability -= 24;

    map.set(id, {
      share, healer, readiness:value.total/referencePower,
      id,
      owned: { ...owned },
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
      isFrontRole: def.role === 'tank',
      isSustainAnchor: def.role === 'support' || tagSet.has('protect') || sc.sustain >= 22,
      isPureHealer: !!PURE_HEALERS[id],
      isPureDefender: !!PURE_DEFENDERS[id],
      isLowBurst: sc.burst < 16,
      isHighBurst: sc.burst >= 35,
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

  if (len >= 5) {
    // Count the opening rage paid to every other ally, including supports.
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
    if (!def) continue;
    const live = s.roster[hid] ? assess(s.roster[hid]) : undefined;
    const burst = (live ? 100 * live.profile.strike / Math.max(1,live.total) : 0);
    const w = burst >= 35 ? 1.45 : burst < 15 ? 0.65 : 1.0;
    if (def.path === 'martial') wM += w;
    else if (def.path === 'immortal') wI += w;
    else wY += w;
  }

  const indivScore = new Map<string, number>();
  const pathIdxMap = new Map<string, number>();
  for (const tid of ownedIds) {
    const utility=treasurePower(s.treasures[tid]).total*.02;
    const def = TREASURES[tid];
    const ready = treasureReadiness(s.treasures[tid]);
    let sc = (18 + utility*.72) * ready;
    if (locked) {
      sc = treasurePower(s.treasures[tid]).total * .015 + utility * .8 * ready;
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
      cardPower(s,'scroll',id).total*.10;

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
    if (front.some(id => DEITIES[id].role === 'tank') && (!fRow[1] || DEITIES[fRow[1]].role !== 'tank')) continue;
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

        if (col === 1 && fid && fh && DEITIES[fid]?.role === 'tank') {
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

// Only the search inputs below affect the six IDs. Never expose the stored
// array to placement, equipment selection or callers.
const searches = new WeakMap<Map<string, HeroCacheEntry>, Map<string, string[]>>();
function searchBestHeroTeam(
  owned: Map<string, HeroCacheEntry>,
  profile: StageProfile,
  emphasis: SearchEmphasis,
  excludeTeam?: Set<string>,
): string[] {
  let memo = searches.get(owned);
  if (!memo) searches.set(owned, memo = new Map());
  const key = emphasis + '|' + (excludeTeam ? [...excludeTeam].join(',') : '');
  const prior = memo.get(key);
  if (prior) return prior.slice();
  const ids = searchRoster(owned,profile,emphasis,excludeTeam);
  memo.set(key, ids.slice());
  return ids;
}

function searchRoster(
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
  // Keep a preset intact only inside its intended range, with all
  // fourteen slots fully trained. Missing cards,
  // other growth bands and alternatives always use live collection search.
  // In counter mode, prefer a counter to burns or single-target backline attacks.
  let preset:FieldNote|undefined;
  if(!excludeTeam && profile.endlessFloor>=181 && profile.endlessFloor<=410){
    let best=-Infinity;
    let hasCounter=false;
    for(const note of FIELD_NOTES){
      if(!note.formation.every(id=>s.roster[id]?.awakened && s.roster[id].level===growthCap('deity')) ||
         !note.treasures.every(id=>s.treasures[id]?.level===growthCap('treasure')) ||
         !note.scrolls.every(id=>s.unlockedScrolls.includes(id)))continue;
      const counter=mode==='stage_counter' && (profile.burnCasters>=2 ? note.formation.some(id=>id==='tieshan') :
        profile.hasBacklineSnipers && note.formation.some(id=>id==='pangu'));
      const draft:SaveSlotData={...s,formation:[...note.formation],
        equippedTreasures:[...note.treasures],deckScrolls:[...note.scrolls]};
      // Counter affinity guides recommendations only. Never add it to displayed power.
      const score=formationPower(draft).total;
      if((counter&&!hasCounter)||(counter===hasCounter&&score>best)){
        best=score;
        preset=note;
        hasCounter=counter;
      }
    }
  }
  const heroes = preset ? [...preset.formation] : searchBestHeroTeam(cache, profile, emphasis, excludeTeam);
  const formation = preset ? heroes : optimizePlacement(heroes, cache, profile);
  const equippedTreasures:LineupLoadout['equippedTreasures'] = preset ? [...preset.treasures] : optimizeTreasures(s, heroes, profile, emphasis);
  const deckScrolls = preset ? [...preset.scrolls] : optimizeScrolls(s, heroes, equippedTreasures, profile, emphasis);
  const loadout: LineupLoadout = { formation, equippedTreasures, deckScrolls };
  const badges = extractSynergyBadges(s, loadout, profile);
  const reactions = detectTeamReactions(heroes);
  const archLabel = preset?.shortName ?? describeArchetypeLabel(heroes, reactions);
  const rationale=buildOwnedRationale(s, st, loadout, profile, mode, badges);
  if(preset && mode==='best_owned')rationale.caution=preset.tip;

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
        : preset ? '满练度 · 天机阵谱原阵' : '按当前练度与配合推荐';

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
  if(!repaired && 'tip' in meta)rationale.caution=meta.tip;
  const actualName = describeArchetypeLabel(heroes,detectTeamReactions(heroes));

  return {
    id: `meta_${meta.id}`,
    mode: 'meta_top',
    title: repaired ? `${meta.shortName}替补 · ${actualName}` : meta.name,
    shortTitle: meta.shortName,
    tierTag: repaired ? '原阵缺卡 · 按现有阵容调整' : 'tip' in meta ? '天机阵谱 · 满练度阵容' : '经典阵容',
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
  const cache = heroSnapshot(s, profile);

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
