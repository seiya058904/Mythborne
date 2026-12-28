import { MAX_RELICS } from '../engine/limits';
import type {
  PathType,
  ResonancePattern,
  ResonanceState,
  TreasureDef,
  TreasurePackTierDef,
  TreasureTier,
} from '../types';
import { scaledText } from './scaledText';
import { duplicateGrowth } from './packs';

// ==============================================================================
// 4-TIER TREASURE PALETTES & INDEPENDENT MERIT BADGE
// Note: 功德 (isMerit) is an independent golden badge (#FCEBA6), NOT a 5th tier.
// ==============================================================================

export const MERIT_BADGE_COLOR = '#FCEBA6' as const;

export const MERIT_BADGE_INFO = {
  label: '功德',
  color: MERIT_BADGE_COLOR,
  border: '#FCEBA6',
  bg: 'rgba(252, 235, 166, 0.16)',
  glow: 'rgba(252, 235, 166, 0.45)',
} as const;

export const TREASURE_TIER_ORDER: readonly TreasureTier[] = [
  'postnatal',
  'innate',
  'supreme',
  'chaos',
] as const;

export const TREASURE_TIER_INFO = {
  postnatal: {
    id: 'postnatal' as const,
    rank: 0,
    name: '后天灵宝',
    shortName: '后天',
    styleName: '青铜古玉',
    outline: '#1E2E2D',
    primary: '#3E6A65',
    bronze: '#8C7355',
    highlight: '#9ECBC3',
    sheen: '#C4A77D',
    glow: false,
    // Unified UI helper tokens
    bgColor: '#1E2E2D',
    borderColor: '#8C7355',
    accentColor: '#9ECBC3',
    textColor: '#D6ECE8',
    shardValue: 15,
    essenceValue: 20,
  },
  innate: {
    id: 'innate' as const,
    rank: 1,
    name: '先天灵宝',
    shortName: '先天',
    styleName: '紫霄玄光',
    dark: '#27113E',
    mid: '#4A2370',
    main: '#9C5CE8',
    bright: '#E5D1FF',
    peak: '#F3E8FF',
    glow: true,
    // Unified UI helper tokens
    bgColor: '#27113E',
    borderColor: '#9C5CE8',
    accentColor: '#E5D1FF',
    textColor: '#F3E8FF',
    shardValue: 25,
    essenceValue: 45,
  },
  supreme: {
    id: 'supreme' as const,
    rank: 2,
    name: '先天至宝',
    shortName: '至宝',
    styleName: '朱漆曜金',
    dark: '#470E0E',
    mid: '#7A1B1B',
    gold: '#D9A02E',
    bright: '#FFD166',
    peak: '#FFF3B0',
    glow: true,
    // Unified UI helper tokens
    bgColor: '#470E0E',
    borderColor: '#D9A02E',
    accentColor: '#FFD166',
    textColor: '#FFF3B0',
    shardValue: 40,
    essenceValue: 90,
  },
  chaos: {
    id: 'chaos' as const,
    rank: 3,
    name: '混沌至宝',
    shortName: '混沌',
    styleName: '归墟鸿蒙',
    abyss: '#09070E',
    slate: '#0F0D18',
    star: '#F5F7FF',
    prism: ['#7CE8FF', '#D7AEFF', '#FFE394'] as const,
    glow: true,
    // Unified UI helper tokens
    bgColor: '#09070E',
    borderColor: '#D7AEFF',
    accentColor: '#7CE8FF',
    textColor: '#F5F7FF',
    shardValue: 60,
    essenceValue: 160,
  },
} as const;

// ==============================================================================
// THREE DAOIST PATHS (武道系 / 仙法系 / 玄道系)
// ==============================================================================

export interface PathInfoDef {
  id: PathType;
  name: string;
  shortName: string;
  badgeColor: string;
  accentColor: string;
  bgTint: string;
  emblem: string;
  specialty: string;
  desc: string;
}

export const PATH_INFO: Record<PathType, PathInfoDef> = {
  martial: {
    id: 'martial',
    name: '武道系',
    shortName: '武道',
    badgeColor: '#E8684A',
    accentColor: '#FFB085',
    bgTint: 'rgba(232, 104, 74, 0.16)',
    emblem: '武',
    specialty: '暴击杀伐 · 破盾斩杀 · 前排反击',
    desc: '以力证道，擅破盾镇压、高额暴击追击与浴血反杀，正面对决极具摧枯拉朽之势。',
  },
  immortal: {
    id: 'immortal',
    name: '仙法系',
    shortName: '仙法',
    badgeColor: '#58B9FF',
    accentColor: '#BDE4FF',
    bgTint: 'rgba(88, 185, 255, 0.16)',
    emblem: '仙',
    specialty: '充能绝技 · 五行连携 · 法术回响',
    desc: '御气通玄，擅高速蓄怒、引爆水雷火木元素反应与剑阵群伤，法相叠加势不可挡。',
  },
  mystic: {
    id: 'mystic',
    name: '玄道系',
    shortName: '玄道',
    badgeColor: '#62D8A8',
    accentColor: '#B8F5DC',
    bgTint: 'rgba(98, 216, 168, 0.16)',
    emblem: '玄',
    specialty: '阵法推演 · 护法庇佑 · 净疗续航',
    desc: '顺天应道，擅强化阵眼护盾、净疗免控与护法翻盘，越是绝境越显运筹帷幄之功。',
  },
};

// ==============================================================================
// 24 MYTHICAL SPIRITUAL TREASURES (3 Paths × 4 Tiers × 2 per Cell)
// ==============================================================================

export const TREASURES: Record<string, TreasureDef> = {
  // ---------------------------------------------------------------------------
  // 后天灵宝 (POSTNATAL) — 6件 (武道2 / 仙法2 / 玄道2)
  // ---------------------------------------------------------------------------
  fantian_yin: {
    id: 'fantian_yin',
    name: '番天印',
    subtitle: '半截不周 · 镇岳破阵',
    tier: 'postnatal',
    path: 'martial',
    artId: 'fantian_yin',
    lore: '元始天尊采不周山半截神石炼成，赐予广成子镇洞。祭起时山岳倾覆，专克护身金光与严整战阵。',
    passiveName: '不周先声',
    passiveDesc: '开场为全队施加护盾，按各自气血上限计算，持续 2 轮。',
    passiveKey: 'battle_start_shield',
    passiveVal: 0.14,
    activeName: '镇岳翻天',
    activeDesc: '番天印重砸前排，造成{power}土伤并破阵。降低目标20%防御2轮，有75%概率眩晕目标1轮。',
    active: {
      cost: 2,
      target: 'front_enemy',
      power: 1.55,
      element: 'earth',
      breakArray: true,
      statuses: [
        { kind: 'stun', turns: 1, value: 1, chance: 0.75, primaryOnly: true },
        { kind: 'def_down', turns: 2, value: 0.2 },
      ],
      vfx: 'golden_bell',
      summary: '重击破阵 · 破甲2轮 · 75%眩晕',
    },
  },

  jin_jiao_scissors: {
    id: 'jin_jiao_scissors',
    name: '金蛟剪',
    subtitle: '双蛟化剪 · 残血收割',
    tier: 'postnatal',
    path: 'martial',
    artId: 'jin_jiao_scissors',
    lore: '太古阴阳两条蛟龙采天地灵气化形而成，首尾交错如电剪金铁，残敌见之难逃一断。',
    passiveName: '双蛟索命',
    passiveDesc: '对气血低于 40% 的敌人造成额外直接伤害。',
    passiveKey: 'execute_reaper',
    passiveVal: 0.2,
    activeName: '阴阳双剪',
    activeDesc: '双蛟穿透前排绞杀单体，两击共造成{power}金伤，降低目标22%防御，持续2轮。',
    active: {
      cost: 2,
      target: 'any_enemy',
      power: 1.35,
      element: 'metal',
      hits: 2,
      pierceFront: true,
      statuses: [{ kind: 'def_down', turns: 2, value: 0.22 }],
      vfx: 'xingtian_cleave',
      summary: '穿透2段斩击 · 破甲2轮',
    },
  },

  feng_huo_banner: {
    id: 'feng_huo_banner',
    name: '聚仙风火旗',
    subtitle: '三昧燎原 · 借风助焰',
    tier: 'postnatal',
    path: 'immortal',
    artId: 'feng_huo_banner',
    lore: '以南明离火与巽风道纹织就的军阵法旗，摇旗即召风火连天，最善催动烈焰灼烧。',
    passiveName: '风助火威',
    passiveDesc: '提高全队的灼烧伤害，以及火系招式对灼烧目标的直接伤害。',
    passiveKey: 'burn_amplify',
    passiveVal: 0.16,
    activeName: '风火卷阵',
    activeDesc: '风火横扫一排，造成{power}火伤，施加2轮灼烧。全队本轮速度提高15%。',
    active: {
      cost: 1,
      target: 'enemy_row',
      power: 0.95,
      element: 'fire',
      statuses: [{ kind: 'burn', turns: 2, value: 0.35 }],
      allyStatuses: [{ kind: 'spd_up', turns: 1, value: 0.15 }],
      vfx: 'crimson_fire',
      summary: '整排火伤 · 灼烧2轮 · 全队加速',
    },
  },

  zi_jin_gourd: {
    id: 'zi_jin_gourd',
    name: '紫金红葫芦',
    subtitle: '唤名摄魂 · 吸怒封法',
    tier: 'postnatal',
    path: 'immortal',
    artId: 'zi_jin_gourd',
    lore: '昆仑山下太上老君摘得的仙藤奇宝，叫人一声敢应便吸魂摄气，令强敌灵力枯竭。',
    passiveName: '壶天聚气',
    passiveDesc: '加快全队回怒，开场怒气和窃取的怒气除外。',
    passiveKey: 'rage_accel',
    passiveVal: 0.18,
    activeName: '应声摄灵',
    activeDesc: '紫金葫芦穿透前排锁定单体，造成{power}火伤，削减35点怒气，降低20%攻击2轮，有75%概率封法1轮。全队回复15点怒气。',
    active: {
      cost: 2,
      target: 'any_enemy',
      pierceFront: true,
      power: 1.15,
      element: 'fire',
      rageDrain: 35,
      rageGrant: 15,
      statuses: [
        { kind: 'seal', turns: 1, value: 1, chance: 0.75 },
        { kind: 'atk_down', turns: 2, value: 0.2 },
      ],
      vfx: 'zhenyuan_sleeve',
      summary: '穿透削35怒 · 全队+15怒 · 降攻封法',
    },
  },

  huang_jin_rope: {
    id: 'huang_jin_rope',
    name: '捆仙绳',
    subtitle: '金索缚神 · 清障固心',
    tier: 'postnatal',
    path: 'mystic',
    artId: 'huang_jin_rope',
    lore: '惧留孙以玄门金蚕神丝祭炼而成的拘神宝索，抛出即自动绕身锁脉，亦能护持道心不受邪祟侵扰。',
    passiveName: '道心辟邪',
    passiveDesc: '有机会抵挡敌方减益。从第 2 轮起，每轮开始时为一名队友净化 1 个减益。',
    passiveKey: 'debuff_cleanse_guard',
    passiveVal: 0.22,
    activeName: '金索锁脉',
    activeDesc: '金绳穿透前排束缚单体，造成{power}金伤，降低20%速度2轮，有80%概率眩晕1轮。净化每名队友1个减益。',
    active: {
      cost: 1,
      target: 'any_enemy',
      pierceFront: true,
      power: 0.7,
      element: 'metal',
      cleanseCount: 1,
      statuses: [
        { kind: 'stun', turns: 1, value: 1, chance: 0.8 },
        { kind: 'spd_down', turns: 2, value: 0.2 },
      ],
      vfx: 'nezha_silk',
      summary: '穿透80%眩晕 · 减速 · 全队净化',
    },
  },

  yu_jing_bottle: {
    id: 'yu_jing_bottle',
    name: '玉净瓶',
    subtitle: '杨枝甘露 · 溢疗成盾',
    tier: 'postnatal',
    path: 'mystic',
    artId: 'yu_jing_bottle',
    lore: '羊脂白玉琢就，内储三光神水与枯木逢春之甘露，滴水可净百毒，余泽更化清光护体。',
    passiveName: '甘露凝盾',
    passiveDesc: '治疗溢出超过 12 点时，将部分溢出量转为 2 轮护盾。观音菩萨亲自治疗时用其被动比例。',
    passiveKey: 'heal_to_shield',
    passiveVal: 0.5,
    activeName: '杨枝洒露',
    activeDesc: '清露遍洒全队，各恢复{healMaxHpRatio}气血，净化1个减益。溢出治疗可转为护盾。',
    active: {
      cost: 1,
      target: 'all_allies',
      healMaxHpRatio: 0.16,
      cleanseCount: 1,
      vfx: 'guanyin_dew',
      summary: '全队治疗 · 净化 · 溢疗转盾',
    },
  },

  // ---------------------------------------------------------------------------
  // 先天灵宝 (INNATE) — 6件 (武道2 / 仙法2 / 玄道2)
  // ---------------------------------------------------------------------------
  xuanyuan_sword: {
    id: 'xuanyuan_sword',
    name: '轩辕夏禹剑',
    subtitle: '圣道人皇 · 功德剑气',
    tier: 'innate',
    path: 'martial',
    isMerit: true,
    artId: 'xuanyuan_sword',
    lore: '采首山之铜铸成，一面刻日月星辰，一面刻山川草木，蕴藏人族兴盛之功德，乃圣道斩邪第一剑。',
    passiveName: '圣道追芒',
    passiveDesc: '神将招式暴击后，若目标仍在阵，追加一道真伤剑气。全队每轮最多6次。',
    passiveKey: 'crit_follow_spark',
    passiveVal: 0.42,
    activeName: '人皇断邪',
    activeDesc: '圣道金虹穿透单体，造成{power}金伤。目标防御降低22%，全队暴击率提高20%，持续2轮。',
    active: {
      cost: 2,
      target: 'any_enemy',
      power: 1.75,
      element: 'metal',
      pierceFront: true,
      statuses: [{ kind: 'def_down', turns: 2, value: 0.22 }],
      allyStatuses: [{ kind: 'crit_up', turns: 2, value: 0.2 }],
      vfx: 'tongtian_swords',
      summary: '穿透破甲 · 全队暴击+20%',
    },
  },

  jin_gang_zhuo: {
    id: 'jin_gang_zhuo',
    name: '金刚琢',
    subtitle: '昆仑白环 · 收兵反震',
    tier: 'innate',
    path: 'martial',
    artId: 'jin_gang_zhuo',
    lore: '太上老君过函谷关化胡之先天护身灵宝，水火不侵、善套诸天兵器，守势一转即令强敌反受其挫。',
    passiveName: '玉环反震',
    passiveDesc: '前排减伤，受到敌方招式直击后，以自身攻击力反击。全队每轮最多反击4次。',
    passiveKey: 'front_block_counter',
    passiveVal: 0.48,
    activeName: '收兵卸甲',
    activeDesc: '金刚琢横扫一排，造成{power}金伤，驱散1个增益，降低目标26%攻击2轮。全队各获气血上限{shieldMaxHpRatio}的护盾。',
    active: {
      cost: 2,
      target: 'enemy_row',
      power: 1.25,
      element: 'metal',
      dispelCount: 1,
      shieldMaxHpRatio: 0.14,
      statuses: [{ kind: 'atk_down', turns: 2, value: 0.26 }],
      vfx: 'golden_bell',
      summary: '整排驱散降攻 · 全队护盾',
    },
  },

  dinghai_pearls: {
    id: 'dinghai_pearls',
    name: '二十四颗定海神珠',
    subtitle: '五色毫光 · 水雷感电',
    tier: 'innate',
    path: 'immortal',
    artId: 'dinghai_pearls',
    lore: '通天教主赐予赵公明的先天灵宝，二十四颗宝珠内蕴四海伟力，祭出时五色毫光眩目，水雷交鸣如天河倒悬。',
    passiveName: '四海引雷',
    passiveDesc: '提高全队水、雷系直接伤害和水雷感电的反应伤害。',
    passiveKey: 'water_thunder_boost',
    passiveVal: 0.32,
    activeName: '沧溟震雷',
    activeDesc: '二十四颗定海珠齐落，造成全体{power}水伤，施加潮湿与感电，持续2轮。全队回复20点怒气。',
    active: {
      cost: 2,
      target: 'all_enemies',
      power: 1.28,
      element: 'water',
      rageGrant: 20,
      statuses: [
        { kind: 'wet', turns: 2, value: 1 },
        { kind: 'shock', turns: 2, value: 0.3 },
      ],
      vfx: 'zhao_pearls',
      summary: '潮湿感电 · 全队+20怒',
    },
  },

  ba_jiao_fan: {
    id: 'ba_jiao_fan',
    name: '太阴芭蕉扇',
    subtitle: '昆仑阴风 · 吹散敌阵',
    tier: 'innate',
    path: 'immortal',
    artId: 'ba_jiao_fan',
    lore: '昆仑山后自混沌开辟时孕育的先天太阴灵根所生，一扇息火，二扇生风，三扇便吹散漫天法阵与护身灵光。',
    passiveName: '阴风透阵',
    passiveDesc: '提高对后排目标的直接伤害。',
    passiveKey: 'backline_pierce_bonus',
    passiveVal: 0.26,
    activeName: '千里太阴风',
    activeDesc: '太阴飓风席卷全体，造成{power}木伤，驱散2个增益，破阵并降低目标25%速度，持续2轮。',
    active: {
      cost: 2,
      target: 'all_enemies',
      power: 1.1,
      element: 'wood',
      pierceFront: true,
      breakArray: true,
      dispelCount: 2,
      statuses: [{ kind: 'spd_down', turns: 2, value: 0.25 }],
      vfx: 'jade_wind',
      summary: '全体驱散2层 · 破阵 · 减速25%',
    },
  },

  luo_shu_hetu: {
    id: 'luo_shu_hetu',
    name: '河图洛书',
    subtitle: '星宿推演 · 阵法倍增',
    tier: 'innate',
    path: 'mystic',
    artId: 'luo_shu_hetu',
    lore: '伏羲观龙马负图、神龟献书而演先天八卦，内藏周天星斗运转之秘，布阵推演皆洞悉敌方命门。',
    passiveName: '周天衍阵',
    passiveDesc: '延长己方阵法，增强阵法的增攻、减伤、治疗、五行反应增伤与敌方攻防削弱。',
    passiveKey: 'array_fortify',
    passiveVal: 0.3,
    activeName: '推演天机',
    activeDesc: '看破单体，施加28%破绽，持续2轮。抽1张牌并回复1点灵力。每轮可用1次。',
    active: {
      cost: 1,
      reusable: true,
      target: 'any_enemy',
      pierceFront: true,
      drawCards: 1,
      spiritGain: 1,
      statuses: [{ kind: 'weak_spot', turns: 2, value: 0.28 }],
      vfx: 'fuxi_bagua',
      summary: '破绽2轮 · 抽1牌 · 回1灵 · 可循环',
    },
  },

  ren_shen_branch: {
    id: 'ren_shen_branch',
    name: '人参果灵枝',
    subtitle: '五庄灵根 · 轮初回春',
    tier: 'innate',
    path: 'mystic',
    artId: 'ren_shen_branch',
    lore: '万寿山五庄观天地灵根所折的一缕先天青枝，三千年一开花，常驻生生不息的乙木造化灵气。',
    passiveName: '先天木息',
    passiveDesc: '从第 2 轮起，每轮开始时按各自气血上限治疗全队。',
    passiveKey: 'round_start_regen',
    passiveVal: 0.06,
    activeName: '灵根华盖',
    activeDesc: '五庄观乙木生机庇佑全队，各恢复{healMaxHpRatio}气血，获得气血上限{shieldMaxHpRatio}的护盾。每轮再生8%气血，持续2轮。',
    active: {
      cost: 2,
      target: 'all_allies',
      healMaxHpRatio: 0.2,
      shieldMaxHpRatio: 0.12,
      allyStatuses: [{ kind: 'regen', turns: 2, value: 0.08 }],
      vfx: 'nuwa_stones',
      summary: '全队治疗护盾 · 再生2轮',
    },
  },

  // ---------------------------------------------------------------------------
  // 先天至宝 (SUPREME) — 6件 (武道2 / 仙法2 / 玄道2)
  // ---------------------------------------------------------------------------
  shi_shen_spear: {
    id: 'shi_shen_spear',
    name: '弑神枪',
    subtitle: '混沌莲茎 · 杀伐滚势',
    tier: 'supreme',
    path: 'martial',
    artId: 'shi_shen_spear',
    lore: '混沌青莲莲茎所化的先天杀伐至宝，枪尖凝聚无尽凶煞破灭法则，专破圣人护体金身，一杀即势不可挡。',
    passiveName: '杀道滚势',
    passiveDesc: '神将击杀敌人后，自身叠加攻击增益，全队回复20点怒气，每轮最多回怒6次。灵宝、秘卷、不同来源叠加的灼烧或荆棘造成的击杀不计。',
    passiveKey: 'kill_momentum',
    passiveVal: 0.28,
    activeName: '穿霄弑神',
    activeDesc: '弑神枪穿透前排，无视护盾对单体造成{power}金伤。施加28%破绽，降低28%防御，持续2轮。',
    active: {
      cost: 2,
      target: 'any_enemy',
      power: 2.15,
      element: 'metal',
      pierceFront: true,
      ignoreShield: true,
      statuses: [
        { kind: 'def_down', turns: 2, value: 0.28 },
        { kind: 'weak_spot', turns: 2, value: 0.28 },
      ],
      vfx: 'luya_dart',
      summary: '穿盾斩击 · 破甲破绽',
    },
  },

  qian_kun_ding: {
    id: 'qian_kun_ding',
    name: '乾坤鼎',
    subtitle: '返后为先 · 棘甲转攻',
    tier: 'supreme',
    path: 'martial',
    artId: 'qian_kun_ding',
    lore: '鸿钧道祖分宝岩所赐至宝，能逆转乾坤、化后天为先天，镇压气运之时将一切来袭攻势尽数反炼为己用。',
    passiveName: '鼎镇反炼',
    passiveDesc: '持盾时提高攻击。受击后若护盾仍在，反弹部分伤害，全队每轮最多4次。每人每轮首次挡伤并反弹时回复15点怒气。',
    passiveKey: 'shield_thorns',
    passiveVal: 0.35,
    activeName: '乾坤逆炼',
    activeDesc: '乾坤鼎护佑全队，各获气血上限{shieldMaxHpRatio}的护盾，净化1个减益。获得35%荆棘反伤和18%攻击加成，持续2轮。',
    active: {
      cost: 2,
      target: 'all_allies',
      shieldMaxHpRatio: 0.24,
      cleanseCount: 1,
      allyStatuses: [
        { kind: 'thorns', turns: 2, value: 0.35 },
        { kind: 'atk_up', turns: 2, value: 0.18 },
      ],
      vfx: 'golden_bell',
      summary: '全队护盾荆棘 · 攻击+18%',
    },
  },

  zhuxian_sword_map: {
    id: 'zhuxian_sword_map',
    name: '诛仙剑图',
    subtitle: '非四圣不可破 · 剑印叠斩',
    tier: 'supreme',
    path: 'immortal',
    artId: 'zhuxian_sword_map',
    lore: '天道第一杀阵阵图，配诛仙、戮仙、陷仙、绝仙四口宝剑，阵图一展剑气盈空，凡入阵者剑印层叠难逃灰飞烟灭。',
    passiveName: '诛仙剑意',
    passiveDesc: '打出战斗牌或施放攻击型绝技、专属技时，给1名敌人叠加1层剑印，全队每轮最多6次。剑印提高目标所受直伤，最多算3层。',
    passiveKey: 'sword_intent_stack',
    passiveVal: 0.075,
    activeName: '四剑齐悬',
    activeDesc: '剑雨横扫全体，两击共{power}金伤并破阵。叠加2层剑印，持续3轮，降低24%防御2轮。',
    active: {
      cost: 3,
      target: 'all_enemies',
      power: 1.75,
      element: 'metal',
      hits: 2,
      breakArray: true,
      statuses: [
        { kind: 'sword_mark', turns: 3, value: 0.12, stacks: 2 },
        { kind: 'def_down', turns: 2, value: 0.24 },
      ],
      vfx: 'tongtian_swords',
      summary: '全体2段剑雨 · 破阵 · 2层剑印破甲',
    },
  },

  pangu_banner: {
    id: 'pangu_banner',
    name: '盘古幡',
    subtitle: '斧刃所化 · 混沌回响',
    tier: 'supreme',
    path: 'immortal',
    artId: 'pangu_banner',
    lore: '开天斧斧刃所化先天至宝，乃阐教镇教气运之基。一摇可撕裂鸿蒙空间，放出毁天灭地的混沌剑气。',
    passiveName: '混沌剑鸣',
    passiveDesc: '神将施放攻击型绝技或专属技后，向1名敌人追加剑气。全队每轮最多6次。',
    passiveKey: 'spell_echo',
    passiveVal: 0.4,
    activeName: '幡裂太虚',
    activeDesc: '盘古幡横贯一列，无视护盾造成{power}雷伤。目标防御降低30%，持续2轮。全队回复18点怒气。',
    active: {
      cost: 2,
      target: 'enemy_col',
      power: 1.95,
      element: 'thunder',
      ignoreShield: true,
      rageGrant: 18,
      statuses: [{ kind: 'def_down', turns: 2, value: 0.3 }],
      vfx: 'yuanshi_banner',
      summary: '整列穿盾破甲 · 全队+18怒',
    },
  },

  merit_golden_lotus: {
    id: 'merit_golden_lotus',
    name: '十二品功德金莲',
    subtitle: '万法不侵 · 阵眼金身',
    tier: 'supreme',
    path: 'mystic',
    isMerit: true,
    artId: 'merit_golden_lotus',
    lore: '混沌青莲莲子所化无上防御功德至宝，端坐莲台之上则万劫不磨、诸邪退避，护持阵眼稳如泰山。',
    passiveName: '莲台镇眼',
    passiveDesc: '降低阵眼与当前气血比例最低的神将所受直接伤害。每人首次受此庇佑时，还可抵挡 1 次眩晕或封法。',
    passiveKey: 'anchor_aegis',
    passiveVal: 0.22,
    activeName: '功德护世',
    activeDesc: '十二品功德金莲绽放，全队各恢复{healMaxHpRatio}气血，获得气血上限{shieldMaxHpRatio}的护盾，净化2个减益，增攻14%、减伤22%，持续2轮。',
    active: {
      cost: 2,
      target: 'all_allies',
      shieldMaxHpRatio: 0.26,
      healMaxHpRatio: 0.14,
      cleanseCount: 2,
      allyStatuses: [
        { kind: 'def_up', turns: 2, value: 0.22 },
        { kind: 'atk_up', turns: 2, value: 0.14 },
      ],
      vfx: 'nuwa_stones',
      summary: '金莲护盾 · 净化治疗 · 增攻减伤',
    },
  },

  taiji_scroll: {
    id: 'taiji_scroll',
    name: '太极图',
    subtitle: '阴阳定序 · 护法翻盘',
    tier: 'supreme',
    path: 'mystic',
    isMerit: true,
    artId: 'taiji_scroll',
    lore: '开天斧斧背所化无上功德至宝，展卷化作白玉金桥平定地水火风，一阴一阳逆转危机于无形。',
    passiveName: '阴阳护法',
    passiveDesc: '全面增幅护法的护盾、反击、减伤与保命比例，并依护法种类额外追加全队净化、回怒或疗伤。',
    passiveKey: 'guardian_empower',
    passiveVal: 0.35,
    activeName: '金桥定地水',
    activeDesc: '太极图平定战局，全队各恢复{healMaxHpRatio}气血，获得气血上限{shieldMaxHpRatio}的护盾，净化2个减益，减伤18%、加速15%（2轮）并抽1张牌；同时对全体敌人施加18%破绽，持续2轮。',
    active: {
      cost: 2,
      target: 'all_allies',
      healMaxHpRatio: 0.18,
      shieldMaxHpRatio: 0.18,
      cleanseCount: 2,
      drawCards: 1,
      statuses: [{ kind: 'weak_spot', turns: 2, value: 0.18 }],
      allyStatuses: [
        { kind: 'def_up', turns: 2, value: 0.18 },
        { kind: 'spd_up', turns: 2, value: 0.15 },
      ],
      vfx: 'taiji_ink',
      summary: '净疗护盾 · 加速抽牌 · 敌全体破绽',
    },
  },

  // ---------------------------------------------------------------------------
  // 混沌至宝 (CHAOS) — 6件 (武道2 / 仙法2 / 玄道2)
  // ---------------------------------------------------------------------------
  chaos_bell: {
    id: 'chaos_bell',
    name: '混沌钟',
    subtitle: '东皇镇界 · 鸿蒙回灵',
    tier: 'chaos',
    path: 'martial',
    artId: 'chaos_bell',
    lore: '又名东皇钟，开天斧所化至高神钟，钟体刻日月星辰、地水火风，钟声一荡可禁锢时空、镇压鸿蒙气运。',
    passiveName: '鸿蒙钟韵',
    passiveDesc: '每轮首张消耗至少 2 点灵力的牌返还 1 点灵力，全队回20怒并获得12%气血护盾1轮。首轮与三才共鸣只返灵1次，回怒与护盾照常生效。',
    passiveKey: 'first_card_refund',
    passiveVal: 1,
    activeName: '东皇镇鸿蒙',
    activeDesc: '全队获得气血上限{shieldMaxHpRatio}的护盾2轮。钟声镇压全体，造成{power}土伤，破阵并削减25点怒气，降低24%攻击和防御2轮。有65%概率眩晕主目标1轮。',
    active: {
      cost: 3,
      target: 'all_enemies',
      power: 2.15,
      shieldMaxHpRatio: .28,
      element: 'earth',
      breakArray: true,
      rageDrain: 25,
      statuses: [
        { kind: 'stun', turns: 1, value: 1, chance: 0.65, primaryOnly: true },
        { kind: 'atk_down', turns: 2, value: 0.24 },
        { kind: 'def_down', turns: 2, value: 0.24 },
      ],
      vfx: 'golden_bell',
      summary: '全队护盾 · 破阵降攻 · 削25怒',
    },
  },

  kaiti_axe: {
    id: 'kaiti_axe',
    name: '开天斧',
    subtitle: '劈分清浊 · 绝境狂涌',
    tier: 'chaos',
    path: 'martial',
    artId: 'kaiti_axe',
    lore: '盘古大神于混沌中执掌的创世第一神斧，一斧划开清浊阴阳，血战愈烈则开天伟力愈盛。',
    passiveName: '盘古血勇',
    passiveDesc: '全队直击无视20%防御。气血越低攻击越高，气血降至55%时达到上限。证道盘古施放绝技或专属技时，耗盾强化斧罡。',
    passiveKey: 'low_hp_surge',
    passiveVal: 0.45,
    activeName: '一斧开鸿蒙',
    activeDesc: '开天斧穿透前排，无视护盾对单体造成{power}土伤并破阵。全队攻击提高24%，暴击率提高18%，持续2轮。',
    active: {
      cost: 3,
      target: 'any_enemy',
      power: 3.7,
      element: 'earth',
      pierceFront: true,
      ignoreShield: true,
      breakArray: true,
      allyStatuses: [
        { kind: 'atk_up', turns: 2, value: 0.24 },
        { kind: 'crit_up', turns: 2, value: 0.18 },
      ],
      vfx: 'pangu_axe',
      summary: '穿盾破阵 · 全队攻暴提升',
    },
  },

  chaos_green_lotus: {
    id: 'chaos_green_lotus',
    name: '三十六品混沌青莲',
    subtitle: '创世莲台 · 元素质变',
    tier: 'chaos',
    path: 'immortal',
    artId: 'chaos_green_lotus',
    lore: '混沌未开时唯一孕育的创世青莲，三十六瓣莲花各演地水火风本源，一念花开即令五行连携发生质变。',
    passiveName: '青莲衍法',
    passiveDesc: '强化全队五行反应，触发者回8怒。每轮首次反应再令全队回12怒。',
    passiveKey: 'element_reaction_mastery',
    passiveVal: 0.45,
    activeName: '创世灵潮',
    activeDesc: '青莲掀起灵潮，造成全体{power}水伤，施加潮湿与灼烧，持续2轮。抽2张牌并回复1点灵力。',
    active: {
      cost: 2,
      target: 'all_enemies',
      power: 1.45,
      element: 'water',
      drawCards: 2,
      spiritGain: 1,
      statuses: [
        { kind: 'wet', turns: 2, value: 1 },
        { kind: 'burn', turns: 2, value: 0.35 },
      ],
      vfx: 'boss_chaos_lotus',
      summary: '全体五行潮汐 · 抽2牌 · 回1灵',
    },
  },

  annihilation_mill: {
    id: 'annihilation_mill',
    name: '灭世大磨',
    subtitle: '归墟法则 · 吞盾噬怒',
    tier: 'chaos',
    path: 'immortal',
    artId: 'annihilation_mill',
    lore: '混沌归墟深处的毁灭奇宝，磨盘缓转便将护身罡气与法力尽数碾作虚无，专克高盾与高怒强敌。',
    passiveName: '归墟重压',
    passiveDesc: '从第 2 轮起，轮初剥离敌方当前护盾的 20%，削减未满怒敌人 10 点怒气。对无盾敌人造成额外直接伤害。',
    passiveKey: 'chaos_domination',
    passiveVal: 0.27,
    activeName: '万法归墟碾',
    activeDesc: '灭世大磨碾压全体，造成{power}土伤，驱散2个增益，削减35点怒气。降低30%防御2轮，有70%概率封法1轮。',
    active: {
      cost: 3,
      target: 'all_enemies',
      power: 1.9,
      element: 'earth',
      rageDrain: 35,
      dispelCount: 2,
      statuses: [
        { kind: 'seal', turns: 1, value: 1, chance: 0.7 },
        { kind: 'def_down', turns: 2, value: 0.3 },
      ],
      vfx: 'boss_chaos_lotus',
      summary: '驱散封法 · 削35怒 · 破甲',
    },
  },

  jade_disc_fate: {
    id: 'jade_disc_fate',
    name: '造化玉碟',
    subtitle: '三千大道 · 天道循环',
    tier: 'chaos',
    path: 'mystic',
    isMerit: true,
    artId: 'jade_disc_fate',
    lore: '记载三千大道法则的混沌第一功德至宝，鸿钧合道之根基。碟轮运转则气数重塑，牌库与灵力生生不息。',
    passiveName: '三千大道环',
    passiveDesc: '提高全队攻击、气血与速度，减轻所受伤害。从第 2 轮起，每轮开始全队回复 5 点怒气。',
    passiveKey: 'primordial_cycle',
    passiveVal: 0.115,
    activeName: '天道重演',
    activeDesc: '回复1点灵力，抽1张牌。全队各获气血上限{shieldMaxHpRatio}的护盾，持续2轮。本轮全队减伤15%。每轮可用1次。',
    active: {
      cost: 2,
      reusable: true,
      target: 'all_allies',
      spiritGain: 1,
      drawCards: 1,
      shieldMaxHpRatio: 0.14,
      allyStatuses: [{ kind: 'def_up', turns: 1, value: 0.15 }],
      vfx: 'treasure_manifest',
      summary: '回1灵 · 抽1牌 · 全队护盾减伤 · 可循环',
    },
  },

  hongmeng_ruler: {
    id: 'hongmeng_ruler',
    name: '鸿蒙量天尺',
    subtitle: '鸿蒙功德尺 · 丈量天地',
    tier: 'chaos',
    path: 'mystic',
    isMerit: true,
    artId: 'hongmeng_ruler',
    lore: '开天功德玄黄之气凝就的丈天玄尺，杀人不沾因果，护世则金光万丈，乃天地功德与秩序之象征。',
    passiveName: '玄黄功德赐',
    passiveDesc: '开场为全队减伤 2 轮。全程提高对首领的直接伤害，对普通敌人亦享部分增伤。',
    passiveKey: 'merit_blessing',
    passiveVal: 0.28,
    activeName: '功德量天',
    activeDesc: '鸿蒙尺震慑全体，造成{power}土伤，驱散1个增益，施加28%破绽、降攻22%与破甲22%。全队各恢复{healMaxHpRatio}气血，获得气血上限{shieldMaxHpRatio}的护盾，净化2个减益，增攻16%、减伤22%。攻防与破绽变化持续2轮。',
    active: {
      cost: 2,
      target: 'all_enemies',
      power: 1.35,
      element: 'earth',
      dispelCount: 1,
      shieldMaxHpRatio: 0.24,
      healMaxHpRatio: 0.14,
      cleanseCount: 2,
      statuses: [
        { kind: 'atk_down', turns: 2, value: 0.22 },
        { kind: 'weak_spot', turns: 2, value: 0.28 },
        { kind: 'def_down', turns: 2, value: 0.22 },
      ],
      allyStatuses: [
        { kind: 'def_up', turns: 2, value: 0.22 },
        { kind: 'atk_up', turns: 2, value: 0.16 },
      ],
      vfx: 'treasure_manifest',
      summary: '功德震敌破绽破甲 · 全队血盾净疗攻防双增',
    },
  },
};

export const ALL_TREASURE_IDS: string[] = Object.keys(TREASURES);

const activeDescriptions = new Map<string, string>();
export function getTreasureActiveDescription(t: TreasureDef, level = 1, refine = 1): string {
  return scaledText(activeDescriptions.get(t.id) ?? t.activeDesc, t.active, getTreasureActiveMultiplier(level, refine));
}
for (const id of ALL_TREASURE_IDS) {
  const treasure = TREASURES[id];
  activeDescriptions.set(id, treasure.activeDesc);
  treasure.activeDesc = getTreasureActiveDescription(treasure);
}

export function getTreasuresByPath(path: PathType): TreasureDef[] {
  return ALL_TREASURE_IDS.map((id) => TREASURES[id]).filter((t) => t.path === path);
}

export function getTreasuresByTier(tier: TreasureTier): TreasureDef[] {
  return ALL_TREASURE_IDS.map((id) => TREASURES[id]).filter((t) => t.tier === tier);
}

/** Multiplier for active damage, healing and shielding. Fixed utility effects keep their printed values. */
export function getTreasureActiveMultiplier(level = 1, refine = 1): number {
  return 1 + (level - 1) * 0.03 + (refine - 1) * 0.08;
}

/**
 * Scales a treasure's passive value gently with level (1..20) and refine (1..5),
 * preserving strict tactical balance without numerical inflation.
 */
export function getTreasurePassiveValue(
  treasure: TreasureDef,
  level = 1,
  refine = 1,
): number {
  if (treasure.passiveKey === 'first_card_refund') {
    return treasure.passiveVal; // Discrete integer (1 spirit)
  }
  const lvScale = 1 + Math.max(0, level - 1) * 0.012;
  const refineScale = 1 + Math.max(0, refine - 1) * 0.08;
  const raw = Math.round(treasure.passiveVal * lvScale * refineScale * 10000) / 10000;
  // Surface the actual cap to growth previews, including levels beyond the cap.
  if (treasure.passiveKey === 'kill_momentum') return Math.min(0.36, raw);
  if (treasure.passiveKey === 'anchor_aegis') return Math.min(0.32, raw);
  return raw;
}

/** Collection comparison reads the same effective coefficients as combat. */
export function formatTreasurePassiveValue(t: TreasureDef, level = 1, refine = 1): string {
  const value = getTreasurePassiveValue(t, level, refine);
  const pct = (x = value) => Math.round(x * 10000) / 100 + '%';
  switch (t.passiveKey) {
    case 'first_card_refund': return `返还 ${value} 灵力`;
    case 'battle_start_shield': return `开场护盾为气血上限的 ${pct()}`;
    case 'crit_follow_spark': return `剑气 ${pct()} 攻击`;
    case 'front_block_counter': return `反击 ${pct()} 攻击 · 前排减伤 ${pct(Math.min(0.25, value * 0.35))}`;
    case 'rage_accel': return `回怒 +${pct()}`;
    case 'heal_to_shield': return `溢疗转盾 ${pct()}`;
    case 'round_start_regen': return `轮初恢复 ${pct()} 气血`;
    case 'array_fortify': return `阵法增幅 ${pct()} · 时长 +1 轮`;
    case 'guardian_empower': return `护法增幅 ${pct()}`;
    case 'element_reaction_mastery': return `五行反应 +${pct()} · 触发者 +8 怒 · 每轮首次全队 +12 怒`;
    case 'merit_blessing': return `开场减伤 ${pct()} · 对首领增伤 ${pct()} / 非首领 ${pct(value * 0.65)}`;
    case 'sword_intent_stack': return `每层增伤 ${pct()} · 最多 3 层`;
    case 'debuff_cleanse_guard': return `减益抵抗 ${pct()}`;
    case 'low_hp_surge': return `低血增攻 ${pct()} · 证道盘古耗盾追加护盾值52.5%的穿盾真伤`;
    case 'kill_momentum': return `每次击杀增攻 ${pct()} · 累计上限 36%`;
    case 'shield_thorns': return `持盾增攻 ${pct(value * 0.45)} · 反弹 ${pct()}（上限45%气血）`;
    case 'spell_echo': return `回响 ${pct()} 攻击`;
    case 'anchor_aegis': return `减伤 ${pct()} · 上限 32%`;
    case 'primordial_cycle': return `攻血 +${pct()} · 速度 +${pct(value * 0.6)} · 减伤 ${pct(value * 0.45)}`;
    case 'execute_reaper': return `对残血目标增伤 ${pct()}`;
    case 'chaos_domination': return `对无盾目标增伤 ${pct()}`;
    case 'backline_pierce_bonus': return `对后排增伤 ${pct()}`;
    case 'burn_amplify': return `灼烧与火系对灼烧目标增伤 ${pct()}`;
    case 'water_thunder_boost': return `水雷与感电 +${pct()}`;
  }
}

// ==============================================================================
// THREE-PATH RESONANCE SYSTEM (3-0-0 / 2-1-0 / 1-1-1)
// ==============================================================================

interface BasePathBonus {
  atkPct: number;
  hpPct: number;
  critBonus: number;
  dmgBonus: number;
  dmgReduce: number;
  startRage: number;
}

const FULL_RESONANCE_PROFILES: Record<PathType, BasePathBonus> = {
  // 武道极境：+22%攻 / +14%暴击 / +15%增伤
  martial: {
    atkPct: 0.22,
    hpPct: 0,
    critBonus: 0.14,
    dmgBonus: 0.15,
    dmgReduce: 0,
    startRage: 0,
  },
  // 仙法极境：+20%攻 / 开局+28怒 / 技能增伤+16%
  immortal: {
    atkPct: 0.2,
    hpPct: 0,
    critBonus: 0,
    dmgBonus: 0.16,
    dmgReduce: 0,
    startRage: 28,
  },
  // 玄道极境：+22%攻 / +20%血 / 减伤+14% / 增伤+22% / 开局+24怒（厚重护阵兼备天道惩戒收割力）
  mystic: {
    atkPct: 0.22,
    hpPct: 0.20,
    critBonus: 0,
    dmgBonus: 0.22,
    dmgReduce: 0.14,
    startRage: 24,
  },
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatPathBonusLabel(path: PathType, b: BasePathBonus): string {
  const parts: string[] = [];
  if (b.atkPct > 0) parts.push(`攻+${Math.round(b.atkPct * 100)}%`);
  if (b.hpPct > 0) parts.push(`血+${Math.round(b.hpPct * 100)}%`);
  if (b.critBonus > 0) parts.push(`暴击+${Math.round(b.critBonus * 100)}%`);
  if (b.dmgBonus > 0) {
    parts.push(path === 'immortal' ? `技能伤+${Math.round(b.dmgBonus * 100)}%` : `增伤+${Math.round(b.dmgBonus * 100)}%`);
  }
  if (b.dmgReduce > 0) parts.push(`减伤+${Math.round(b.dmgReduce * 100)}%`);
  if (b.startRage > 0) parts.push(`开局+${b.startRage}怒`);
  return parts.length > 0 ? `${PATH_INFO[path].shortName}：${parts.join(' / ')}` : `${PATH_INFO[path].shortName}：无加成`;
}

function scalePathBonus(path: PathType, factor: number, extraDmg = 0, extraReduce = 0): ResonanceState['perPathBonus'][PathType] {
  if (factor <= 0) {
    return {
      atkPct: 0,
      hpPct: 0,
      critBonus: 0,
      dmgBonus: 0,
      dmgReduce: 0,
      startRage: 0,
      label: `${PATH_INFO[path].shortName}：无加成`,
    };
  }
  const base = FULL_RESONANCE_PROFILES[path];
  const scaled: BasePathBonus = {
    atkPct: round2(base.atkPct * factor),
    hpPct: round2(base.hpPct * factor),
    critBonus: round2(base.critBonus * factor),
    dmgBonus: round2(base.dmgBonus * factor + extraDmg),
    dmgReduce: round2(base.dmgReduce * factor + extraReduce),
    startRage: Math.round(base.startRage * factor),
  };
  return {
    ...scaled,
    label: formatPathBonusLabel(path, scaled),
  };
}

/**
 * Computes the 3-Path Treasure Resonance from up to four equipped treasure IDs.
 * - 3-0-0 (极道专精): 100% power to the chosen path, 0% to others — peak mono-path spike.
 * - 2-1-0 (双修辅佐): 68% to primary path, 38% to secondary path — resilient hybrid comp.
 * - 1-1-1 (三才混元): 42% to all three paths + Tri-Synergy (Round 1 first card refunds 1 spirit,
 *   +28% elemental reaction damage/gain).
 */
export function computeResonance(equippedIds: Array<string | null>): ResonanceState {
  const counts: Record<PathType, number> = { martial: 0, immortal: 0, mystic: 0 };
  const validSlots = new Set(equippedIds.slice(0, MAX_RELICS));
  let total = 0;

  for (const id of validSlots) {
    if (!id) continue;
    const def = TREASURES[id];
    if (!def) continue;
    counts[def.path] += 1;
    total += 1;
  }

  const sortedPaths = (['martial', 'immortal', 'mystic'] as PathType[]).sort((a, b) => counts[b] - counts[a]);
  const [p1, p2, p3] = sortedPaths;
  const c1 = counts[p1];
  const c2 = counts[p2];
  const c3 = counts[p3];

  // Fewer than 3 treasures equipped -> gentle partial attunement, pattern 'none'
  if (total < 3) {
    const factorFor = (c: number) => (c >= 2 ? 0.48 : c === 1 ? 0.22 : 0);
    const perPathBonus: ResonanceState['perPathBonus'] = {
      martial: scalePathBonus('martial', factorFor(counts.martial)),
      immortal: scalePathBonus('immortal', factorFor(counts.immortal)),
      mystic: scalePathBonus('mystic', factorFor(counts.mystic)),
    };
    const need = 3 - total;
    return {
      pattern: 'none',
      counts,
      primaryPath: c1 > 0 ? p1 : null,
      secondaryPath: c2 > 0 ? p2 : null,
      title: total === 0 ? '未启道统共鸣' : `道韵初聚（差 ${need} 件成阵）`,
      summary:
        total === 0
          ? '装备 3 件灵宝即可成阵共鸣（极道/双修/三才）；装满 4 件更可解锁高阶共鸣（4-0-0 / 3-1-0 / 2-2-0 / 2-1-1）与额外返灵。'
          : `已感应部分灵宝道韵，再装备 ${need} 件灵宝即可彻底激活三系完整共鸣！`,
      perPathBonus,
    };
  }

  // Preserve three-relic strengths when a fourth is added, including the tri-path refund.
  if (total === MAX_RELICS) {
    const tri = c3 > 0;
    const pattern = c1 === 4 ? '4-0-0' : c1 === 3 ? '3-1-0' : c2 === 2 ? '2-2-0' : '2-1-1';
    const [name, summary] = {
      '4-0-0': ['极道圆满', `${PATH_INFO[p1].name}独享 132% 极道共鸣（额外增伤+10%、减伤+6%），首轮开场灵力+1；每轮首次连出两张该系专属牌，返还 1 灵力。`],
      '3-1-0': ['主辅相成', `${PATH_INFO[p1].name}获得 100% 共鸣，${PATH_INFO[p2].name}获得 38%。每轮首次按此顺序连出两系专属牌，返还 1 灵力。`],
      '2-2-0': ['双极并立', `${PATH_INFO[p1].name}与${PATH_INFO[p2].name}各获 68% 共鸣。每轮首次连出两系各一张专属牌，顺序不限，返还 1 灵力。`],
      '2-1-1': ['三才归元', `${PATH_INFO[p1].name}获得 68% 共鸣，其余两系各获 42%。首轮首张付费牌返还 1 灵力，五行反应收益提高 28%。`],
    }[pattern];
    const bonus = (path: PathType) => counts[path] === 4
      ? scalePathBonus(path, 1.32, 0.1, 0.06)
      : scalePathBonus(path, [0, tri ? .42 : .38, .68, 1, 1.32][counts[path]]);
    return {
      pattern, counts, primaryPath: p1, secondaryPath: tri || !c2 ? null : p2,
      title: `${name} · ${PATH_INFO[p1].shortName}${c1}${c2 ? PATH_INFO[p2].shortName+c2 : ''}${tri ? PATH_INFO[p3].shortName+c3 : ''} (${pattern})`,
      summary,
      perPathBonus: { martial: bonus('martial'), immortal: bonus('immortal'), mystic: bonus('mystic') },
      triSynergyBonus: tri ? triSynergy() : undefined,
    };
  }

  // 3-0-0: Pure Mono-Path Resonance
  if (c1 === 3) {
    const perPathBonus: ResonanceState['perPathBonus'] = {
      martial: scalePathBonus('martial', p1 === 'martial' ? 1 : 0),
      immortal: scalePathBonus('immortal', p1 === 'immortal' ? 1 : 0),
      mystic: scalePathBonus('mystic', p1 === 'mystic' ? 1 : 0),
    };
    const pName = PATH_INFO[p1].name;
    return {
      pattern: '3-0-0',
      counts,
      primaryPath: p1,
      secondaryPath: null,
      title: `极道专精 · 三${PATH_INFO[p1].shortName}共鸣 (3-0-0)`,
      summary: `${pName}神将获得满额极境加持（${perPathBonus[p1].label}），其余两系无共鸣加成。`,
      perPathBonus,
    };
  }

  // 2-1-0: Dual-Path Resonance (68% primary, 38% secondary)
  if (c1 === 2 && c2 === 1) {
    const perPathBonus: ResonanceState['perPathBonus'] = {
      martial: scalePathBonus('martial', p1 === 'martial' ? 0.68 : p2 === 'martial' ? 0.38 : 0),
      immortal: scalePathBonus('immortal', p1 === 'immortal' ? 0.68 : p2 === 'immortal' ? 0.38 : 0),
      mystic: scalePathBonus('mystic', p1 === 'mystic' ? 0.68 : p2 === 'mystic' ? 0.38 : 0),
    };
    return {
      pattern: '2-1-0',
      counts,
      primaryPath: p1,
      secondaryPath: p2,
      title: `双修互济 · ${PATH_INFO[p1].shortName}主${PATH_INFO[p2].shortName}辅 (2-1-0)`,
      summary: `主修${PATH_INFO[p1].shortName}(68%共鸣)兼顾${PATH_INFO[p2].shortName}(38%共鸣)，攻守衔接灵动稳健。`,
      perPathBonus,
    };
  }

  // 1-1-1: Tri-Path Harmony (42% all three + Tri-Synergy Bonus)
  const pattern: ResonancePattern = c1 === 1 && c2 === 1 && c3 === 1 ? '1-1-1' : 'none';
  const perPathBonus: ResonanceState['perPathBonus'] = {
    martial: scalePathBonus('martial', 0.42),
    immortal: scalePathBonus('immortal', 0.42),
    mystic: scalePathBonus('mystic', 0.42),
  };

  return {
    pattern,
    counts,
    primaryPath: null,
    secondaryPath: null,
    title: '三才混元 · 万法归宗 (1-1-1)',
    summary: '三系共享 42% 共鸣。首轮第一张付费牌返还 1 灵力，五行反应收益提高 28%。',
    perPathBonus,
    triSynergyBonus: triSynergy(),
  };
}

function triSynergy() {
  return {
    firstCardSpiritRefund: true,
    reactionMultBonus: 0.28,
    label: '首轮首张付费牌返还1灵力 · 五行反应+28%',
  };
}

// ==============================================================================
// TREASURE PACK TIERS & GACHA ROLLER (灵宝启匣)
// ==============================================================================

export const TREASURE_PACK_TIERS: Record<'postnatal' | 'innate' | 'chaos_vault', TreasurePackTierDef> = {
  postnatal: {
    id: 'postnatal',
    name: '后天秘匣',
    subtitle: '内含 3 件灵宝',
    costJade: 120,
    itemsPerPack: 3,
    weights: { postnatal: 64, innate: 28, supreme: 7, chaos: 1 },
  },
  innate: {
    id: 'innate',
    name: '先天宝匣',
    subtitle: '4 件 · 必得先天灵宝及以上',
    costJade: 240,
    itemsPerPack: 4,
    weights: { postnatal: 24, innate: 50, supreme: 21, chaos: 5 },
    guaranteeMinTier: 'innate',
  },
  chaos_vault: {
    id: 'chaos_vault',
    name: '鸿蒙混沌匣',
    subtitle: '5 件 · 必得先天至宝及以上',
    costJade: 480,
    itemsPerPack: 5,
    weights: { postnatal: 0, innate: 42, supreme: 40, chaos: 18 },
    guaranteeMinTier: 'supreme',
  },
};

const POOL_BY_TIER: Record<TreasureTier, string[]> = {
  postnatal: [],
  innate: [],
  supreme: [],
  chaos: [],
};

for (const id of ALL_TREASURE_IDS) {
  POOL_BY_TIER[TREASURES[id].tier].push(id);
}

const TIER_RANK: Record<TreasureTier, number> = {
  postnatal: 0,
  innate: 1,
  supreme: 2,
  chaos: 3,
};

export interface TreasurePullOutcome {
  treasureId: string;
  tier: TreasureTier;
  path: PathType;
  isMerit: boolean;
  isNew: boolean;
  growthGained: number;
}

export function rollTreasurePack(
  tierId: 'postnatal' | 'innate' | 'chaos_vault',
  pitySupreme: number,
  pityChaos: number,
  ownedIds: Set<string>,
  rng: () => number = Math.random,
): {
  pulls: TreasurePullOutcome[];
  nextPitySupreme: number;
  nextPityChaos: number;
} {
  const pack = TREASURE_PACK_TIERS[tierId];
  const pulls: TreasurePullOutcome[] = [];
  let pSup = pitySupreme;
  let pChaos = pityChaos;
  let maxRankInPack = -1;

  for (let i = 0; i < pack.itemsPerPack; i++) {
    pSup += 1;
    pChaos += 1;
    const isLast = i === pack.itemsPerPack - 1;
    let rolledTier: TreasureTier = 'postnatal';

    if (pChaos >= 20) {
      rolledTier = 'chaos';
      pChaos = 0;
      pSup = 0;
    } else if (
      isLast &&
      pack.guaranteeMinTier !== undefined &&
      (pSup < 6 || TIER_RANK[pack.guaranteeMinTier] >= TIER_RANK.supreme) &&
      maxRankInPack < TIER_RANK[pack.guaranteeMinTier]
    ) {
      rolledTier = pack.guaranteeMinTier;
      if (rolledTier === 'supreme' && rng() < 0.28) {
        rolledTier = 'chaos';
      } else if (rolledTier === 'innate') {
        const r = rng();
        if (r < 0.05) rolledTier = 'chaos';
        else if (r < 0.27) rolledTier = 'supreme';
      }
    } else if (pSup >= 6) {
      rolledTier = rng() < 0.22 ? 'chaos' : 'supreme';
      pSup = 0;
    } else {
      const totalWeight =
        pack.weights.postnatal +
        pack.weights.innate +
        pack.weights.supreme +
        pack.weights.chaos;
      let roll = rng() * totalWeight;
      for (const tier of TREASURE_TIER_ORDER) {
        roll -= pack.weights[tier];
        if (roll < 0) {
          rolledTier = tier;
          break;
        }
      }
    }

    if (TIER_RANK[rolledTier] >= TIER_RANK.supreme) pSup = 0;
    if (rolledTier === 'chaos') pChaos = 0;
    if (TIER_RANK[rolledTier] > maxRankInPack) {
      maxRankInPack = TIER_RANK[rolledTier];
    }

    const pool = POOL_BY_TIER[rolledTier];
    const unowned = pool.filter((id) => !ownedIds.has(id));
    // Gentle duplicate protection so collection progresses smoothly
    const chosenPool = unowned.length > 0 && rng() < 0.72 ? unowned : pool;
    const treasureId = chosenPool[Math.floor(rng() * chosenPool.length) % chosenPool.length];
    const def = TREASURES[treasureId];

    const isNew = !ownedIds.has(treasureId);
    ownedIds.add(treasureId);
    const tierMeta = TREASURE_TIER_INFO[rolledTier];

    pulls.push({
      treasureId,
      tier: rolledTier,
      path: def.path,
      isMerit: Boolean(def.isMerit),
      isNew,
      growthGained: isNew ? 0 : duplicateGrowth(tierMeta.shardValue, tierMeta.essenceValue),
    });
  }

  // Sort reveal order ascending by tier for dramatic anticipation (highest tier last!)
  pulls.sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier]);

  return {
    pulls,
    nextPitySupreme: pSup,
    nextPityChaos: pChaos,
  };
}
