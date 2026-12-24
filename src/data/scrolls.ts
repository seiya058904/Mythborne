import type { SecretScrollDef } from '../types';

// ==============================================================================
// SECRET SCROLLS (秘卷体系 — 18 Curated Tactical Cards)
// 8 Universal Arts (通用神通) · 5 Arrays (阵法卡) · 5 Guardians (护法卡)
// ==============================================================================

export const SCROLL_CATEGORY_INFO = {
  art: {
    id: 'art' as const,
    name: '通用神通',
    shortName: '神通',
    color: '#63C5FF',
    bgTint: 'rgba(99, 197, 255, 0.14)',
    desc: '即时生效的战术道法，涵盖回灵、换位、疗伤、破阵与爆发加持。',
  },
  array: {
    id: 'array' as const,
    name: '阵法秘卷',
    shortName: '阵法',
    color: '#F2B84B',
    bgTint: 'rgba(242, 184, 75, 0.14)',
    desc: '择选一名友方神将作为阵眼展开持续 3 轮的领域大阵；阵眼倒下或遭破阵将触发反噬。',
  },
  guardian: {
    id: 'guardian' as const,
    name: '护法密令',
    shortName: '护法',
    color: '#D08BFF',
    bgTint: 'rgba(208, 139, 255, 0.14)',
    desc: '伏置于战场的反制底牌，满足触发时机时自动翻牌逆转局势（针对 Boss 免疫附有专属替代收益）。',
  },
} as const;

export const SECRET_SCROLLS: Record<string, SecretScrollDef> = {
  // ---------------------------------------------------------------------------
  // 8 张通用神通 (art)
  // ---------------------------------------------------------------------------
  art_spirit_breath: {
    id: 'art_spirit_breath',
    name: '调息聚灵',
    category: 'art',
    cost: 0,
    reusable: false,
    unlockSource: 'starter',
    artId: 'art_spirit_breath',
    shortTag: '+2灵力 · 抽1牌',
    desc: '吐纳洪荒灵气：立刻获得 2 点灵力并抽取 1 张手牌（本场消耗）。',
    artEffect: {
      kind: 'spirit_draw',
      target: 'self',
      value: 2,
      secondaryValue: 1,
      vfx: 'guanyin_dew',
    },
  },

  art_shift_formation: {
    id: 'art_shift_formation',
    name: '移形换影',
    category: 'art',
    cost: 1,
    reusable: true,
    unlockSource: 'starter',
    artId: 'art_shift_formation',
    shortTag: '换位护盾 · 可循环',
    desc: '令指定同列前后排神将互换站位（或补位至前/后空位），并为双方赋予 16% 最大生命护盾，规避敌方锁定奇袭（可循环入牌库）。',
    artEffect: {
      kind: 'swap_protect',
      target: 'ally_single',
      value: 0.16,
      vfx: 'jade_wind',
    },
  },

  art_aegis_bell: {
    id: 'art_aegis_bell',
    name: '玄光护体咒',
    category: 'art',
    cost: 1,
    reusable: false,
    unlockSource: 'stage:1-2',
    artId: 'art_aegis_bell',
    shortTag: '全队护盾 · 前排减伤',
    desc: '敕令玄光金钟罩护佑全阵：全队获得 18% 最大生命护盾，前排神将额外获得 2 轮 16% 护体减伤。',
    artEffect: {
      kind: 'team_shield',
      target: 'all_allies',
      value: 0.18,
      secondaryValue: 0.16,
      vfx: 'golden_bell',
    },
  },

  art_golden_elixir: {
    id: 'art_golden_elixir',
    name: '九转还魂丹',
    category: 'art',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:1-3',
    artId: 'art_golden_elixir',
    shortTag: '高额疗伤 · 净2减益',
    desc: '太上兜率宫灵丹妙药：为血量最低友军大幅回复 34% 最大生命（其余全队回复 16%），并净化全队最多 2 层减益。',
    artEffect: {
      kind: 'heal_cleanse',
      target: 'all_allies',
      value: 0.24,
      secondaryValue: 2,
      vfx: 'guanyin_dew',
    },
  },

  art_break_array: {
    id: 'art_break_array',
    name: '破阵玄光锥',
    category: 'art',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:2-3',
    artId: 'art_break_array',
    shortTag: '双倍破盾 · 强破敌阵',
    desc: '凝聚破法玄光直击敌方阵眼或主目标（155% 攻，对护盾造成双倍压制），直接击碎敌方主阵并强制触发破阵反噬！',
    artEffect: {
      kind: 'break_array_strike',
      target: 'any_enemy',
      value: 1.55,
      secondaryValue: 2.0,
      vfx: 'yangjian_eye',
    },
  },

  art_battle_drum: {
    id: 'art_battle_drum',
    name: '天鼓催征',
    category: 'art',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:3-2',
    artId: 'art_battle_drum',
    shortTag: '全队+25怒 · 攻+20%',
    desc: '擂响夔牛战鼓激励三军：己方全体立刻获得 25 点怒气与 1 轮 +20% 攻击提升，催动多将连发绝技。',
    artEffect: {
      kind: 'rage_surge',
      target: 'all_allies',
      value: 25,
      secondaryValue: 0.2,
      vfx: 'thunder_judgment',
    },
  },

  art_weak_curse: {
    id: 'art_weak_curse',
    name: '落魂咒',
    category: 'art',
    cost: 1,
    reusable: false,
    unlockSource: 'stage:4-2',
    artId: 'art_weak_curse',
    shortTag: '敌全体降攻 · 破甲2轮',
    desc: '暗诵落魂秘咒动摇敌军三魂七魄：令敌方全体陷入 2 轮 -22% 攻击与 20% 破甲，大幅压制敌方爆发回合。',
    artEffect: {
      kind: 'weaken_curse',
      target: 'all_enemies',
      value: 0.22,
      secondaryValue: 0.2,
      vfx: 'shiji_petrify',
    },
  },

  art_divine_focus: {
    id: 'art_divine_focus',
    name: '兵主加持',
    category: 'art',
    cost: 1,
    reusable: true,
    unlockSource: 'stage:5-3',
    artId: 'art_divine_focus',
    shortTag: '主C暴+35%攻+25% · 可循环',
    desc: '借古战神杀伐真意灌注己方最高攻击神将：本轮暴击率 +35%、攻击 +25%（可循环入牌库）。',
    artEffect: {
      kind: 'focus_buff',
      target: 'ally_single',
      value: 0.35,
      secondaryValue: 0.25,
      vfx: 'yuanshi_banner',
    },
  },

  // ---------------------------------------------------------------------------
  // 5 张阵法卡 (array)
  // ---------------------------------------------------------------------------
  array_zhuxian: {
    id: 'array_zhuxian',
    name: '诛仙剑阵',
    category: 'array',
    cost: 2,
    reusable: false,
    unlockSource: 'starter',
    artId: 'array_zhuxian',
    propId: 'prop_array_sword',
    shortTag: '仙法阵眼 · 剑气追击',
    desc: '择己方仙法核心为阵眼布下持续 3 轮的绝世杀阵：全队增伤破甲，阵眼暴击追加凌厉剑气；破阵将遭剑煞反噬。',
    arraySpec: {
      preferredPath: 'immortal',
      duration: 3,
      propId: 'prop_array_sword',
      teamBonusDesc: '全队伤害 +16%，攻击附带破甲压制。',
      anchorBonusDesc: '仙法阵眼暴击 +20%，暴击时额外追击一道 45% 攻诛仙剑气。',
      backlashDesc: '反噬：阵破时己方全队陷入 2 轮灼烧与破甲。',
      effectKey: 'zhuxian_sword_array',
    },
  },

  array_bagua: {
    id: 'array_bagua',
    name: '八卦玄甲阵',
    category: 'array',
    cost: 2,
    reusable: false,
    unlockSource: 'starter',
    artId: 'array_bagua',
    propId: 'prop_array_bagua',
    shortTag: '武道前排阵眼 · 格挡反伤',
    desc: '择武道前排悍将为阵眼展开八卦铁壁大阵（3 轮）：前排铜墙铁壁并反击来敌，稳守反杀。',
    arraySpec: {
      preferredPath: 'martial',
      duration: 3,
      propId: 'prop_array_bagua',
      teamBonusDesc: '前排神将减伤 +16%，受击反击威力提升。',
      anchorBonusDesc: '武道阵眼获得嘲讽护体、25% 荆棘反伤与格挡反击。',
      backlashDesc: '反噬：阵破时阵眼震晕 1 轮，全队陷入 1 轮易伤破甲。',
      effectKey: 'bagua_iron_array',
    },
  },

  array_liangyi: {
    id: 'array_liangyi',
    name: '两仪微尘阵',
    category: 'array',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:3-1',
    artId: 'array_liangyi',
    propId: 'prop_array_bagua',
    shortTag: '玄道阵眼 · 盾御回春',
    desc: '择玄道神将为阵眼演化阴阳两仪微尘大阵（3 轮）：全队每轮叠盾减伤，阵眼稳健回血护阵。',
    arraySpec: {
      preferredPath: 'mystic',
      duration: 3,
      propId: 'prop_array_bagua',
      teamBonusDesc: '全队每轮获得 10% 护盾并减伤 +14%。',
      anchorBonusDesc: '玄道阵眼额外减伤 +18%，每轮结束回复 12% 生命。',
      backlashDesc: '反噬：阵破时己方现有护盾碎裂，全队降攻 1 轮。',
      effectKey: 'liangyi_dust_array',
    },
  },

  array_wuxing: {
    id: 'array_wuxing',
    name: '五行造化阵',
    category: 'array',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:3-3',
    artId: 'array_wuxing',
    propId: 'prop_array_five_elem',
    shortTag: '任意主C阵眼 · 五行翻倍',
    desc: '择任意核心输出为阵眼引动金木水火土相生大阵（3 轮）：全队元素反应质变且快速充能。',
    arraySpec: {
      preferredPath: 'any',
      duration: 3,
      propId: 'prop_array_five_elem',
      teamBonusDesc: '全队五行元素反应伤害 +45%，触发反应全队 +8 怒。',
      anchorBonusDesc: '阵眼元素连携倍率翻倍，且每次行动额外回复 15 怒。',
      backlashDesc: '反噬：阵破时灵气逆流，下轮灵力上限 -1 且全队减速 1 轮。',
      effectKey: 'wuxing_creation_array',
    },
  },

  array_jiuqu: {
    id: 'array_jiuqu',
    name: '九曲黄河阵',
    category: 'array',
    cost: 3,
    reusable: false,
    unlockSource: 'endless:1',
    artId: 'array_jiuqu',
    propId: 'prop_array_five_elem',
    shortTag: '仙法/玄道阵眼 · 削怒压制',
    desc: '三霄娘娘镇山绝阵（3 轮，仙法/玄道皆宜坐镇阵眼）：混元金斗之气笼罩敌阵，持续削夺敌方怒气与攻速。',
    arraySpec: {
      preferredPath: 'immortal',
      duration: 3,
      propId: 'prop_array_five_elem',
      teamBonusDesc: '敌方全体攻击 -16%、速度 -18%，每轮流失 12 点怒气。',
      anchorBonusDesc: '阵眼施法时额外吸取目标 18 怒并施加 1 轮降攻。',
      backlashDesc: '反噬：阵破时己方全队反失 25 点怒气。',
      effectKey: 'jiuqu_yellow_array',
    },
  },

  // ---------------------------------------------------------------------------
  // 5 张护法卡 (guardian)
  // ---------------------------------------------------------------------------
  guard_jinguang: {
    id: 'guard_jinguang',
    name: '金光护体符',
    category: 'guardian',
    cost: 1,
    reusable: false,
    unlockSource: 'starter',
    artId: 'guard_jinguang',
    shortTag: '敌群攻触发 · 金光护盾反震',
    desc: '伏置护法符箓：当敌方施放整排/纵列/全体群攻时立刻翻牌，为全队展开 24% 高额护盾并反震攻击者。',
    guardianSpec: {
      trigger: 'on_enemy_aoe',
      triggerDesc: '敌方施放整排、纵列或全体范围技时触发',
      effectDesc: '立刻为己方全队展开 24% 最大生命金光护盾，并向施法者反震 65% 攻伤害。',
      bossFallbackDesc: 'Boss 同样承受全额护盾抵御与金光反震伤害，无免疫折损。',
      effectKey: 'jin_guang_shield',
    },
  },

  guard_dinghai: {
    id: 'guard_dinghai',
    name: '定海镇魂印',
    category: 'guardian',
    cost: 2,
    reusable: false,
    unlockSource: 'starter',
    artId: 'guard_dinghai',
    shortTag: '敌绝技触发 · 打断/降Boss38%伤',
    desc: '伏置镇魂古印：当敌方施放能量绝技或 Boss 特殊技时自动翻牌打断；若 Boss 免疫打断则大幅削减其 38% 伤害并破甲！',
    guardianSpec: {
      trigger: 'on_enemy_ult',
      triggerDesc: '敌方施放能量绝技或 Boss 强技时触发',
      effectDesc: '强行打断普通敌将本次绝技并令其震晕 1 轮。',
      bossFallbackDesc: 'Boss 免疫打断时，改为使本次绝技最终伤害降低 38%，并对其施加 2 轮 25% 破甲。',
      effectKey: 'ding_hai_counter',
    },
  },

  guard_qimen: {
    id: 'guard_qimen',
    name: '奇门截影阵',
    category: 'guardian',
    cost: 1,
    reusable: false,
    unlockSource: 'stage:2-1',
    artId: 'guard_qimen',
    shortTag: '敌切后触发 · 强转前排反击',
    desc: '伏置奇门遁甲秘印：当敌方奇袭或穿透瞄准己方后排脆皮时立刻翻牌，强行将攻击转移至我方前排并触发凛冽反击！',
    guardianSpec: {
      trigger: 'on_backline_hit',
      triggerDesc: '敌方瞄准或穿透攻击己方后排神将时触发',
      effectDesc: '将本次攻击强制转移至己方健康前排承伤（减伤 25%），并立刻反击来敌 95% 攻伤害。',
      bossFallbackDesc: 'Boss 锁定后排时同样强制转嫁伤害并承受反击；若前排阵亡则改为赋予后排 28% 紧急护盾。',
      effectKey: 'qimen_intercept',
    },
  },

  guard_qingxin: {
    id: 'guard_qingxin',
    name: '清心玉镜诀',
    category: 'guardian',
    cost: 1,
    reusable: false,
    unlockSource: 'stage:4-1',
    artId: 'guard_qingxin',
    shortTag: '敌控场触发 · 免控净化+15怒',
    desc: '伏置太清玉镜：当敌方施加眩晕、封法、灼烧或破甲等减益时立刻翻牌，免疫并净化全队减益且全队 +15 怒。',
    guardianSpec: {
      trigger: 'on_enemy_debuff',
      triggerDesc: '敌方对己方施加控场或核心减益时触发',
      effectDesc: '抵消并净化全队 2 层减益，赋予 1 轮清心护体并令己方全体回复 15 点怒气。',
      bossFallbackDesc: '面对 Boss 不可驱散的光环压制时，仍全额触发全队 +15 怒与 14% 护盾补偿。',
      effectKey: 'qingxin_mirror',
    },
  },

  guard_tishen: {
    id: 'guard_tishen',
    name: '替身草人诀',
    category: 'guardian',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:4-3',
    artId: 'guard_tishen',
    shortTag: '致命伤触发 · 免死留28%血盾',
    desc: '伏置陆压道君秘传替身草人：当任意己方神将即将承受致命一击时立刻翻牌代死，保留 28% 生命并展开 20% 保命护盾！',
    guardianSpec: {
      trigger: 'on_fatal_hit',
      triggerDesc: '任意己方神将即将承受致命伤害时触发',
      effectDesc: '以替身草人承劫免死，保留 28% 最大生命、清除减益并立刻获得 20% 护盾。',
      bossFallbackDesc: '即便面对 Boss 无视护盾的斩杀绝技，依然 100% 保底锁血 28% 并保住该将专属牌不封印。',
      effectKey: 'tishen_straw_doll',
    },
  },
};

export const ALL_SCROLL_IDS: string[] = Object.keys(SECRET_SCROLLS);

export const STARTER_SCROLL_IDS: string[] = [
  'art_spirit_breath',
  'art_shift_formation',
  'array_zhuxian',
  'array_bagua',
  'guard_jinguang',
  'guard_dinghai',
];

export function getScrollsByCategory(category: 'art' | 'array' | 'guardian'): SecretScrollDef[] {
  return ALL_SCROLL_IDS.map((id) => SECRET_SCROLLS[id]).filter((s) => s.category === category);
}

export function formatScrollUnlockSource(source: string): string {
  if (source === 'starter') return '初始赠予';
  if (source.startsWith('stage:')) {
    const stageId = source.slice('stage:'.length);
    return `通关战役 ${stageId} 解锁`;
  }
  if (source.startsWith('endless:')) {
    const floor = source.slice('endless:'.length);
    return `无尽试炼第 ${floor} 层首通解锁`;
  }
  return source;
}
