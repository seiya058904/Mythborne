import type {
  PathType,
  ResonancePattern,
  ResonanceState,
  TreasureDef,
  TreasurePackTierDef,
  TreasureTier,
} from '../types';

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
    passiveDesc: '开场为己方全队赋予 14% 最大生命护盾（随精炼提升），先声夺人。',
    passiveKey: 'battle_start_shield',
    passiveVal: 0.14,
    activeName: '镇岳翻天',
    activeDesc: '祭起番天印重砸敌方前排，造成 155% 团队均攻伤害，直接破除敌方主阵并施加 2 轮破甲，75% 概率眩晕主目标 1 轮。',
    active: {
      cost: 2,
      target: 'front_enemy',
      power: 1.55,
      breakArray: true,
      statuses: [
        { kind: 'stun', turns: 1, value: 1, chance: 0.75, primaryOnly: true },
        { kind: 'def_down', turns: 2, value: 0.2 },
      ],
      vfx: 'golden_bell',
      summary: '重击破阵 + 破甲2轮 + 75%眩晕',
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
    passiveDesc: '敌方生命低于 35% 时，己方全队对其造成的伤害提高 20%。',
    passiveKey: 'execute_reaper',
    passiveVal: 0.2,
    activeName: '阴阳双剪',
    activeDesc: '双蛟盘旋穿透前排绞杀任意敌将 2 次（共 135% 攻），附加 2 轮破甲，对半血以下目标收割威力尤为凌厉。',
    active: {
      cost: 2,
      target: 'any_enemy',
      power: 1.35,
      hits: 2,
      pierceFront: true,
      statuses: [{ kind: 'def_down', turns: 2, value: 0.22 }],
      vfx: 'xingtian_cleave',
      summary: '穿透2段斩击 + 破甲2轮',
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
    passiveDesc: '全队灼烧持续伤害与对灼烧目标造成的直接伤害提高 30%。',
    passiveKey: 'burn_amplify',
    passiveVal: 0.3,
    activeName: '风火卷阵',
    activeDesc: '横扫敌方一整排造成 95% 攻火伤并施加 2 轮灼烧，同时令己方全体下轮速度提升 15%。',
    active: {
      cost: 1,
      target: 'enemy_row',
      power: 0.95,
      statuses: [{ kind: 'burn', turns: 2, value: 0.35 }],
      allyStatuses: [{ kind: 'spd_up', turns: 1, value: 0.15 }],
      vfx: 'crimson_fire',
      summary: '整排火伤+灼烧2轮 + 全队加速',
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
    passiveDesc: '全队通过常规技与受击获得的怒气效率提高 18%。',
    passiveKey: 'rage_accel',
    passiveVal: 0.18,
    activeName: '应声摄灵',
    activeDesc: '锁定任意敌将造成 115% 攻伤害，吸取 35 点怒气并反哺全队 15 怒，同时施加 2 轮降攻与 75% 封法。',
    active: {
      cost: 2,
      target: 'any_enemy',
      pierceFront: true,
      power: 1.15,
      rageDrain: 35,
      rageGrant: 15,
      statuses: [
        { kind: 'seal', turns: 1, value: 1, chance: 0.75 },
        { kind: 'atk_down', turns: 2, value: 0.2 },
      ],
      vfx: 'zhenyuan_sleeve',
      summary: '吸35怒+全队+15怒 + 降攻封法',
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
    passiveDesc: '全队减益抵抗提高 22%，并周期性自动净化 1 层异常状态。',
    passiveKey: 'debuff_cleanse_guard',
    passiveVal: 0.22,
    activeName: '金索锁脉',
    activeDesc: '束缚任意敌方目标（70% 攻伤害、80% 概率眩晕 1 轮并降速 2 轮），同时为己方净化 1 层减益。',
    active: {
      cost: 1,
      target: 'any_enemy',
      pierceFront: true,
      power: 0.7,
      cleanseCount: 1,
      statuses: [
        { kind: 'stun', turns: 1, value: 1, chance: 0.8 },
        { kind: 'spd_down', turns: 2, value: 0.2 },
      ],
      vfx: 'nezha_silk',
      summary: '80%束缚眩晕 + 降速 + 己方净化',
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
    passiveDesc: '全队溢出的治疗量中有 50% 自动转化为护盾（持续 2 轮）。',
    passiveKey: 'heal_to_shield',
    passiveVal: 0.5,
    activeName: '杨枝洒露',
    activeDesc: '为己方全体回复 16% 最大生命并各净化 1 层减益，溢出的生机顺势凝结为清光护盾。',
    active: {
      cost: 1,
      target: 'all_allies',
      healMaxHpRatio: 0.16,
      cleanseCount: 1,
      vfx: 'guanyin_dew',
      summary: '全队回血16% + 净化1减益 + 溢疗转盾',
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
    passiveDesc: '己方神将打出暴击时，追击一道 42% 攻的轩辕功德剑气。',
    passiveKey: 'crit_follow_spark',
    passiveVal: 0.42,
    activeName: '人皇断邪',
    activeDesc: '斩出圣道金虹穿透前排重创任意敌将（175% 攻）并破甲 2 轮，同时赐予全队 2 轮 +20% 暴击率。',
    active: {
      cost: 2,
      target: 'any_enemy',
      power: 1.75,
      pierceFront: true,
      statuses: [{ kind: 'def_down', turns: 2, value: 0.22 }],
      allyStatuses: [{ kind: 'crit_up', turns: 2, value: 0.2 }],
      vfx: 'tongtian_swords',
      summary: '穿透175%斩击 + 破甲 + 全队暴击+20%',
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
    passiveDesc: '己方前排受击时格挡减伤，并反击一道 48% 攻的震荡反震波。',
    passiveKey: 'front_block_counter',
    passiveVal: 0.48,
    activeName: '收兵卸甲',
    activeDesc: '抛出金刚琢横扫敌方一整排（125% 攻），驱散 1 层增益并大幅降攻 26%（2 轮），同时赐全队 14% 护盾。',
    active: {
      cost: 2,
      target: 'enemy_row',
      power: 1.25,
      dispelCount: 1,
      shieldMaxHpRatio: 0.14,
      statuses: [{ kind: 'atk_down', turns: 2, value: 0.26 }],
      vfx: 'golden_bell',
      summary: '整排驱散+降攻26% + 全队14%护盾',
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
    passiveDesc: '全队水、雷系伤害及「感电」元素反应伤害提高 32%。',
    passiveKey: 'water_thunder_boost',
    passiveVal: 0.32,
    activeName: '沧溟震雷',
    activeDesc: '二十四颗定海珠齐落轰击敌方全体（128% 攻），同时施加 2 轮潮湿与感电引爆连携，并为全队充能 20 怒。',
    active: {
      cost: 2,
      target: 'all_enemies',
      power: 1.28,
      rageGrant: 20,
      statuses: [
        { kind: 'wet', turns: 2, value: 1 },
        { kind: 'shock', turns: 2, value: 0.3 },
      ],
      vfx: 'zhao_pearls',
      summary: '全体水雷轰击 + 潮湿感电 + 全队+20怒',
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
    passiveDesc: '己方对敌方后排及所有穿透类技能造成的伤害提高 26%。',
    passiveKey: 'backline_pierce_bonus',
    passiveVal: 0.26,
    activeName: '千里太阴风',
    activeDesc: '扇动太阴飓风席卷敌方全体（110% 攻），驱散 2 层增益、直接吹破敌方阵法并令敌方全体降速 25%（2 轮）。',
    active: {
      cost: 2,
      target: 'all_enemies',
      power: 1.1,
      pierceFront: true,
      breakArray: true,
      dispelCount: 2,
      statuses: [{ kind: 'spd_down', turns: 2, value: 0.25 }],
      vfx: 'jade_wind',
      summary: '全体驱散2层 + 破阵 + 降速25%',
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
    passiveDesc: '己方阵法生效期间，阵法增益效果额外增幅 30%，阵眼护持更稳。',
    passiveKey: 'array_fortify',
    passiveVal: 0.3,
    activeName: '推演天机',
    activeDesc: '洞察敌方破绽，对主目标施加 2 轮「弱点」(+28%易伤)，立刻抽 1 张牌并回复 1 点灵力（可循环归入牌库）。',
    active: {
      cost: 1,
      reusable: true,
      target: 'any_enemy',
      pierceFront: true,
      drawCards: 1,
      spiritGain: 1,
      statuses: [{ kind: 'weak_spot', turns: 2, value: 0.28 }],
      vfx: 'fuxi_bagua',
      summary: '弱点洞察2轮 + 抽1牌 + 回1灵力（可循环）',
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
    passiveDesc: '每轮开始时，己方全体自动回复 6% 最大生命值。',
    passiveKey: 'round_start_regen',
    passiveVal: 0.06,
    activeName: '灵根华盖',
    activeDesc: '催动五庄观乙木生机，为全队回复 20% 生命、赋予 12% 护盾并附加 2 轮持续再生。',
    active: {
      cost: 2,
      target: 'all_allies',
      healMaxHpRatio: 0.2,
      shieldMaxHpRatio: 0.12,
      allyStatuses: [{ kind: 'regen', turns: 2, value: 0.08 }],
      vfx: 'nuwa_stones',
      summary: '全队回血20% + 12%护盾 + 再生2轮',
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
    passiveDesc: '己方每击杀 1 名敌将，全队攻击提高 28%（2 轮）并回复 20 点怒气。',
    passiveKey: 'kill_momentum',
    passiveVal: 0.28,
    activeName: '穿霄弑神',
    activeDesc: '掷出黑红枪芒穿透前排且无视护盾，对任意敌将造成 215% 攻穿心绝杀，并附加 2 轮重度破甲与弱点。',
    active: {
      cost: 2,
      target: 'any_enemy',
      power: 2.15,
      pierceFront: true,
      ignoreShield: true,
      statuses: [
        { kind: 'def_down', turns: 2, value: 0.28 },
        { kind: 'weak_spot', turns: 2, value: 0.28 },
      ],
      vfx: 'luya_dart',
      summary: '无视护盾215%穿透斩 + 破甲弱点',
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
    passiveDesc: '己方单位持盾期间反弹 35% 所受伤害，并获得额外攻击增幅。',
    passiveKey: 'shield_thorns',
    passiveVal: 0.35,
    activeName: '乾坤逆炼',
    activeDesc: '祭起乾坤大鼎笼罩全队，赋予 24% 最大生命护盾、净化 1 层减益，并施加 2 轮荆棘反伤与 +18% 攻击。',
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
      summary: '全队24%护盾 + 荆棘反伤 + 攻+18%',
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
    passiveDesc: '己方每次打出战斗牌或施放绝技时，为主目标叠加「剑印」（每层使其受剑气与技能伤 +12%）。',
    passiveKey: 'sword_intent_stack',
    passiveVal: 0.12,
    activeName: '四剑齐悬',
    activeDesc: '展开诛仙剑图降下 2 段全屏剑雨（共 175% 攻），直接斩破敌阵并施加 2 层剑印与 2 轮破甲。',
    active: {
      cost: 3,
      target: 'all_enemies',
      power: 1.75,
      hits: 2,
      breakArray: true,
      statuses: [
        { kind: 'sword_mark', turns: 3, value: 0.12, stacks: 2 },
        { kind: 'def_down', turns: 2, value: 0.24 },
      ],
      vfx: 'tongtian_swords',
      summary: '全体2段剑雨 + 破阵 + 2层剑印破甲',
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
    passiveDesc: '己方神将施放绝技或专属强技后，追加一道 40% 攻的混沌剑气法术回响。',
    passiveKey: 'spell_echo',
    passiveVal: 0.4,
    activeName: '幡裂太虚',
    activeDesc: '摇动盘古幡劈裂敌方纵列，无视护盾造成 195% 攻重创与 30% 重度破甲，并为己方全队充能 18 怒。',
    active: {
      cost: 2,
      target: 'enemy_col',
      power: 1.95,
      ignoreShield: true,
      rageGrant: 18,
      statuses: [{ kind: 'def_down', turns: 2, value: 0.3 }],
      vfx: 'yuanshi_banner',
      summary: '纵列无视护盾195% + 重破甲 + 全队+18怒',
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
    passiveDesc: '己方阵眼及生命最低友军获得 22% 常驻减伤，且开场免受首次控场。',
    passiveKey: 'anchor_aegis',
    passiveVal: 0.22,
    activeName: '功德护世',
    activeDesc: '绽放十二品功德金莲，净化全队 2 层减益、回复 14% 生命并展开 26% 高额金莲护盾与 2 轮护体金身。',
    active: {
      cost: 2,
      target: 'all_allies',
      shieldMaxHpRatio: 0.26,
      healMaxHpRatio: 0.14,
      cleanseCount: 2,
      allyStatuses: [{ kind: 'def_up', turns: 2, value: 0.22 }],
      vfx: 'nuwa_stones',
      summary: '全队26%金莲盾 + 回血14% + 净2减益 + 护体',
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
    passiveDesc: '己方护法牌触发时，护盾与反制效果额外增强 35%，并顺势为全队净疗与充能。',
    passiveKey: 'guardian_empower',
    passiveVal: 0.35,
    activeName: '金桥定地水',
    activeDesc: '展开太极图卷平定战局：全队回血 18%、获 18% 护盾、净化 2 层减益并抽 1 张牌，附加 2 轮护体与加速。',
    active: {
      cost: 2,
      target: 'all_allies',
      healMaxHpRatio: 0.18,
      shieldMaxHpRatio: 0.18,
      cleanseCount: 2,
      drawCards: 1,
      allyStatuses: [
        { kind: 'def_up', turns: 2, value: 0.18 },
        { kind: 'spd_up', turns: 2, value: 0.15 },
      ],
      vfx: 'taiji_ink',
      summary: '全队血盾双补18% + 净2减益 + 抽1牌 + 护体加速',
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
    passiveDesc: '每轮打出的第 1 张高费牌（≥2灵力）返还 1 点灵力，并以时空钟波微弱压制敌军攻势。',
    passiveKey: 'first_card_refund',
    passiveVal: 1,
    activeName: '东皇镇鸿蒙',
    activeDesc: '敲响混沌钟震慑敌方全体（185% 攻），强制破除敌阵、剥夺 25 怒并施加 2 轮降攻破甲，65% 概率震晕主目标。',
    active: {
      cost: 3,
      target: 'all_enemies',
      power: 1.85,
      breakArray: true,
      rageDrain: 25,
      statuses: [
        { kind: 'stun', turns: 1, value: 1, chance: 0.65, primaryOnly: true },
        { kind: 'atk_down', turns: 2, value: 0.24 },
        { kind: 'def_down', turns: 2, value: 0.24 },
      ],
      vfx: 'golden_bell',
      summary: '全体185%镇压 + 破阵 + 削25怒 + 降攻破甲',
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
    passiveDesc: '己方神将生命越低伤害越高，最高获得 +45% 终极增伤。',
    passiveKey: 'low_hp_surge',
    passiveVal: 0.45,
    activeName: '一斧开鸿蒙',
    activeDesc: '劈出贯穿太虚的开天真伤（255% 攻，无视护盾、穿透前排且破除敌阵），并赐全队 2 轮 +24% 攻与 +18% 暴击。',
    active: {
      cost: 3,
      target: 'any_enemy',
      power: 2.55,
      pierceFront: true,
      ignoreShield: true,
      breakArray: true,
      allyStatuses: [
        { kind: 'atk_up', turns: 2, value: 0.24 },
        { kind: 'crit_up', turns: 2, value: 0.18 },
      ],
      vfx: 'pangu_axe',
      summary: '无视护盾255%真伤破阵 + 全队狂暴攻暴',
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
    passiveDesc: '全队五行元素反应伤害与收益提高 45%，每次触发反应额外为触发者充能。',
    passiveKey: 'element_reaction_mastery',
    passiveVal: 0.45,
    activeName: '创世灵潮',
    activeDesc: '青莲绽放掀起元素灵潮（敌全体 145% 攻），同时挂上潮湿与灼烧点燃连携，并抽 2 张牌且回 1 点灵力。',
    active: {
      cost: 2,
      target: 'all_enemies',
      power: 1.45,
      drawCards: 2,
      spiritGain: 1,
      statuses: [
        { kind: 'wet', turns: 2, value: 1 },
        { kind: 'burn', turns: 2, value: 0.35 },
      ],
      vfx: 'boss_chaos_lotus',
      summary: '全体元素潮汐 + 抽2牌 + 回1灵力',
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
    passiveDesc: '每轮剥蚀敌方护盾与怒气，全队对无护盾敌人的伤害额外提高 18%。',
    passiveKey: 'chaos_domination',
    passiveVal: 0.18,
    activeName: '万法归墟碾',
    activeDesc: '驱动灭世大磨碾压敌方全体（190% 攻），驱散 2 层增益、清空 35 怒气并施加 30% 重度破甲与 70% 封法。',
    active: {
      cost: 3,
      target: 'all_enemies',
      power: 1.9,
      rageDrain: 35,
      dispelCount: 2,
      statuses: [
        { kind: 'seal', turns: 1, value: 1, chance: 0.7 },
        { kind: 'def_down', turns: 2, value: 0.3 },
      ],
      vfx: 'boss_chaos_lotus',
      summary: '全体190% + 驱2增益 + 削35怒 + 封法破甲',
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
    passiveDesc: '全队全属性协同增益提升 16%，并在绝境中护持全队灵气周天运转。',
    passiveKey: 'primordial_cycle',
    passiveVal: 0.16,
    activeName: '天道重演',
    activeDesc: '转动造化玉碟重演气数：立刻回复 2 点灵力、抽 2 张牌、全队 +15 怒并赐予 1 轮不屈免死（可循环归入牌库）。',
    active: {
      cost: 2,
      reusable: true,
      target: 'all_allies',
      spiritGain: 2,
      drawCards: 2,
      rageGrant: 15,
      allyStatuses: [{ kind: 'undying', turns: 1, value: 1 }],
      vfx: 'treasure_manifest',
      summary: '回2灵力 + 抽2牌 + 全队+15怒与不屈（可循环）',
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
    passiveDesc: '天道功德加身：全队减伤提升并使对首领/精英的惩戒伤害提高 20%。',
    passiveKey: 'merit_blessing',
    passiveVal: 0.2,
    activeName: '功德量天',
    activeDesc: '挥尺丈量乾坤：以功德天威震伤敌方全体（135% 攻、驱散 1 层增益并降攻 22%），同时全队回血 14%、获 24% 护盾、净化 2 减益并获 2 轮攻防双增。',
    active: {
      cost: 2,
      target: 'all_enemies',
      power: 1.35,
      dispelCount: 1,
      shieldMaxHpRatio: 0.24,
      healMaxHpRatio: 0.14,
      cleanseCount: 2,
      statuses: [{ kind: 'atk_down', turns: 2, value: 0.22 }],
      allyStatuses: [
        { kind: 'def_up', turns: 2, value: 0.22 },
        { kind: 'atk_up', turns: 2, value: 0.16 },
      ],
      vfx: 'treasure_manifest',
      summary: '功德震敌驱散 + 全队血盾净化与攻防双增',
    },
  },
};

export const ALL_TREASURE_IDS: string[] = Object.keys(TREASURES);

export function getTreasuresByPath(path: PathType): TreasureDef[] {
  return ALL_TREASURE_IDS.map((id) => TREASURES[id]).filter((t) => t.path === path);
}

export function getTreasuresByTier(tier: TreasureTier): TreasureDef[] {
  return ALL_TREASURE_IDS.map((id) => TREASURES[id]).filter((t) => t.tier === tier);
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
  return Number((treasure.passiveVal * lvScale * refineScale).toFixed(4));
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

function scalePathBonus(path: PathType, factor: number): ResonanceState['perPathBonus'][PathType] {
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
    dmgBonus: round2(base.dmgBonus * factor),
    dmgReduce: round2(base.dmgReduce * factor),
    startRage: Math.round(base.startRage * factor),
  };
  return {
    ...scaled,
    label: formatPathBonusLabel(path, scaled),
  };
}

/**
 * Computes the 3-Path Treasure Resonance from up to 3 equipped treasure IDs.
 * - 3-0-0 (极道专精): 100% power to the chosen path, 0% to others — peak mono-path spike.
 * - 2-1-0 (双修辅佐): 68% to primary path, 38% to secondary path — resilient hybrid comp.
 * - 1-1-1 (三才混元): 42% to all three paths + Tri-Synergy (Round 1 first card refunds 1 spirit,
 *   +28% elemental reaction damage/gain, and treasure/scroll combo boost).
 */
export function computeResonance(equippedIds: Array<string | null>): ResonanceState {
  const counts: Record<PathType, number> = { martial: 0, immortal: 0, mystic: 0 };
  const validSlots = equippedIds.slice(0, 3);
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
          ? '装备 3 件灵宝以激活三系共鸣：3-0-0 极道专精 / 2-1-0 双修互济 / 1-1-1 三才混元。'
          : `已感应部分灵宝道韵，再装备 ${need} 件灵宝即可彻底激活三系完整共鸣！`,
      perPathBonus,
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
    summary: '武道、仙法、玄道全系共享 42% 均衡共鸣；首轮第 1 张牌返还 1 灵力，全队五行反应与灵宝/秘卷协同收益 +28%！',
    perPathBonus,
    triSynergyBonus: {
      firstCardSpiritRefund: true,
      reactionMultBonus: 0.28,
      label: '三才混元：首轮首牌返还1灵力 · 五行反应与牌组协同+28%',
    },
  };
}

// ==============================================================================
// TREASURE PACK TIERS & GACHA ROLLER (灵宝启匣)
// ==============================================================================

export const TREASURE_PACK_TIERS: Record<'postnatal' | 'innate' | 'chaos_vault', TreasurePackTierDef> = {
  postnatal: {
    id: 'postnatal',
    name: '后天秘匣',
    subtitle: '基础启匣 · 3件灵宝（后天/先天为主）',
    costGold: 360,
    costJade: 0,
    itemsPerPack: 3,
    weights: { postnatal: 64, innate: 28, supreme: 7, chaos: 1 },
  },
  innate: {
    id: 'innate',
    name: '先天宝匣',
    subtitle: '必出先天灵宝及以上 · 4件灵宝',
    costGold: 0,
    costJade: 240,
    itemsPerPack: 4,
    weights: { postnatal: 24, innate: 50, supreme: 21, chaos: 5 },
    guaranteeMinTier: 'innate',
  },
  chaos_vault: {
    id: 'chaos_vault',
    name: '鸿蒙混沌匣',
    subtitle: '必出先天至宝 · 高概率混沌至宝 · 5件灵宝',
    costGold: 0,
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
  shardsGained: number;
  essenceGained: number;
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
      maxRankInPack < TIER_RANK[pack.guaranteeMinTier]
    ) {
      rolledTier = pack.guaranteeMinTier;
      if (rolledTier === 'supreme' && rng() < 0.28) {
        rolledTier = 'chaos';
      } else if (rolledTier === 'innate' && rng() < 0.22) {
        rolledTier = 'supreme';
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
        if (roll <= 0) {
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
      shardsGained: isNew ? 0 : tierMeta.shardValue,
      essenceGained: isNew ? 0 : tierMeta.essenceValue,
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
