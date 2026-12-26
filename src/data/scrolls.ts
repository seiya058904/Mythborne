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
    desc: '按阵法偏好自动选定阵眼，持续3轮。阵眼倒下或遭破阵触发反噬，主动换阵或自然到期不反噬。',
  },
  guardian: {
    id: 'guardian' as const,
    name: '护法密令',
    shortName: '护法',
    color: '#D08BFF',
    bgTint: 'rgba(208, 139, 255, 0.14)',
    desc: '预先伏置1张护法，满足条件时自动触发。部分效果在面对首领时有所变化。',
  },
} as const;

type ArraySpec = NonNullable<SecretScrollDef['arraySpec']>;

/** Formation bonuses that are active for each side. Enemy formations enter directly,
 * so they do not receive player-only deployment blessings or treasure procs. */
export function describeFormation(key: ArraySpec['effectKey'], fortify = 0, enemy = false) {
  const pct = (base: number, cap = Infinity) => Math.round(Math.min(cap, base * (1 + fortify)) * 100) / 100 + '%';
  const duration = fortify > 0 ? 4 : 3;
  switch (key) {
    case 'zhuxian_sword_array': return {
      duration,
      desc: `仙法优先担任阵眼。全队增攻${pct(14)}，阵眼增攻${pct(24)}、暴击率提高${pct(20)}${enemy ? '' : '，暴击时追加剑气'}。持续${duration}轮。`,
      teamBonusDesc: `全队攻击提高${pct(14)}。`,
      anchorBonusDesc: `攻击加成升至${pct(24)}，暴击率提高${pct(20)}。${enemy ? '' : '暴击时追加一次45%攻击力的剑气。'}`,
      backlashDesc: '全队灼烧，防御降低22%，持续2轮。',
    };
    case 'bagua_iron_array': return {
      duration,
      desc: `优先以武道前排为阵眼。前排减伤${pct(16, 35)}，位于前排的阵眼减伤${pct(22, 35)}。${enemy ? '' : '布阵时阵眼获得嘲讽和荆棘。'}持续${duration}轮。`,
      teamBonusDesc: `前排减伤${pct(16, 35)}。`,
      anchorBonusDesc: `位于前排时减伤升至${pct(22, 35)}。${enemy ? '' : '布阵时获得2轮嘲讽和30%荆棘反伤。'}`,
      backlashDesc: '存活的阵眼眩晕，全队获得24%破绽，持续1轮。首领眩晕转为降攻和破甲。',
    };
    case 'liangyi_dust_array': return {
      duration,
      desc: `玄道优先担任阵眼。全队减伤${pct(14, 35)}${enemy ? '' : '，自下轮开始叠盾'}。阵眼减伤${pct(22, 35)}，轮末回复12%气血。持续${duration}轮。`,
      teamBonusDesc: `全队减伤${pct(14, 35)}。` + (enemy ? '' : `自下轮起每轮开始时获得各自气血上限${pct(10)}的护盾。`),
      anchorBonusDesc: `减伤升至${pct(22, 35)}，轮末回复12%气血。`,
      backlashDesc: '清空本方护盾，全队攻击降低18%，持续2轮。',
    };
    case 'wuxing_creation_array': return {
      duration,
      desc: `以面板攻击最高者为阵眼。全队增攻${pct(8)}，五行反应增幅${pct(45)}，触发时全队回怒。阵眼加成翻倍。持续${duration}轮。`,
      teamBonusDesc: `全队攻击提高${pct(8)}，五行反应增幅${pct(45)}。每次触发时，全队回复8点怒气。`,
      anchorBonusDesc: `攻击加成升至${pct(16)}，五行反应增幅升至${pct(90)}，每次行动额外回复15点怒气。`,
      backlashDesc: (enemy ? '' : '下轮少得1点灵力。') + '全队速度降低20%，持续2轮。',
    };
    case 'jiuqu_yellow_array': return {
      duration,
      desc: `仙法优先担任阵眼。削减对方${pct(16, 28)}攻击和${pct(14, 30)}速度，轮末再削减12点怒气。阵眼命中主目标时额外削怒。持续${duration}轮。`,
      teamBonusDesc: `对方全体攻击降低${pct(16, 28)}，速度降低${pct(14, 30)}，轮末失去12点怒气。`,
      anchorBonusDesc: '命中主目标时削减18点怒气，降低其16%攻击至轮末，自身回复12点怒气。',
      backlashDesc: '本方全队各失去25点怒气。',
    };
  }
}

function arrayCard(effectKey: ArraySpec['effectKey'], preferredPath: ArraySpec['preferredPath'], propId: string) {
  const { desc, ...detail } = describeFormation(effectKey);
  return { propId, desc, arraySpec: { propId, preferredPath, effectKey, ...detail } };
}

type GuardianSpec = NonNullable<SecretScrollDef['guardianSpec']>;

/** The Taiji Scroll adds a different benefit to each guardian. Only the listed
 * percentages scale. Integer rage gains follow the battle engine's rounding. */
export function describeGuardian(key: GuardianSpec['effectKey'], boost = 0) {
  const pct = (base: number, cap = Infinity) => Math.round(Math.min(cap, base * (1 + boost)) * 100) / 100 + '%';
  switch (key) {
    case 'jin_guang_shield': {
      const triggerDesc = '敌方施放整排、纵列或全体范围技时触发。';
      const effectDesc = `全队各获气血上限${pct(22)}的护盾，反震施法者，造成其面板攻击力${pct(55)}的真实伤害。`
        + (boost ? '全队各净化1个减益并回复10点怒气。' : '');
      return { triggerDesc, effectDesc, desc: triggerDesc + effectDesc, shortTag: '敌群攻触发 · 金光护盾反震',
        bossFallbackDesc: '对首领同样生效。' };
    }
    case 'ding_hai_counter': {
      const triggerDesc = '敌方施放绝技时触发。';
      const effectDesc = '打断普通敌人的本次绝技，已消耗的怒气不返还。'
        + (boost ? '打断成功时，全队各净化1个减益并回复12点怒气。' : '');
      const bossFallbackDesc = `首领免疫打断，改为降低本次绝技直接伤害${pct(38, 55)}，使其防御降低25%，持续2轮。`;
      return { triggerDesc, effectDesc, bossFallbackDesc,
        desc: triggerDesc + effectDesc + bossFallbackDesc, shortTag: '打断绝技 · 削弱首领' };
    }
    case 'qimen_intercept': {
      const triggerDesc = '敌方单体攻击瞄准后排时触发。';
      const effectDesc = `当前气血最高的前排神将承受攻击，本次减伤25%，并以自身${pct(85)}攻击力反击。`
        + (boost ? '若敌人仍可行动，全队各回复10点怒气。' : '');
      const bossFallbackDesc = `对首领同样生效。前排无人时，后排各获气血上限${pct(28)}的护盾。`;
      return { triggerDesc, effectDesc, bossFallbackDesc, shortTag: '敌切后触发 · 强转前排反击',
        desc: triggerDesc + effectDesc + bossFallbackDesc };
    }
    case 'qingxin_mirror': {
      const triggerDesc = '敌方对己方施加减益时触发。';
      const effectDesc = `抵挡敌方即将施加的1个减益，清除全队已有的减益，全队回复${Math.round(15 * (1 + boost))}点怒气。`
        + (boost ? '全队各恢复自身气血上限的8%。' : '');
      return { triggerDesc, effectDesc, desc: triggerDesc + effectDesc,
        shortTag: '抵挡减益 · 净化回怒', bossFallbackDesc: '能抵挡首领技能施加的首个减益。后续减益仍会生效，不解除阵法压制。' };
    }
    case 'tishen_straw_doll': {
      const triggerDesc = '任一己方神将受到致命伤时触发。';
      const effectDesc = `恢复至${pct(28, 45)}气血，清除减益并获得气血上限${pct(22)}的护盾。`
        + (boost ? '获救者回复15点怒气。' : '');
      return { triggerDesc, effectDesc, desc: triggerDesc + effectDesc,
        shortTag: `免死 · 保留${pct(28, 45)}气血`, bossFallbackDesc: '能抵挡首领的致命一击。若为连击，后续攻击仍会生效。' };
    }
  }
}

function guardianCard(effectKey: GuardianSpec['effectKey'], trigger: GuardianSpec['trigger']) {
  const { desc, shortTag, ...detail } = describeGuardian(effectKey);
  return { desc, shortTag, guardianSpec: { trigger, effectKey, ...detail } };
}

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
    desc: '吐纳灵气，立即获得2点灵力并抽1张牌。本场只能使用1次。',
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
    desc: '依敌方意图自动换位或移入空位，移动者各获气血上限16%护盾。可避开锁格/锁列攻击，锁将攻击仍会追踪。每轮可用1次。',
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
    desc: '玄光金钟护佑全队，各获气血上限18%的护盾，前排额外减伤16%，持续2轮。',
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
    desc: '气血比例最低的队友恢复34%气血，其余队友各恢复16%气血。每人净化至多2个减益。',
    artEffect: {
      kind: 'heal_cleanse',
      target: 'all_allies',
      value: 0.34,
      secondaryValue: 0.16,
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
    desc: '破法玄光直击敌方阵眼。若无阵眼，优先攻击辅助或首领。造成全队平均攻击力155%的金伤，破盾伤害翻倍，破阵并触发反噬。',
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
    desc: '擂响夔牛战鼓，全队立即回复25点怒气，攻击提高20%，持续2轮。',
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
    desc: '落魂咒动摇三魂七魄，使全体敌人攻击降低22%、防御降低20%，持续2轮。',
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
    shortTag: '暴击+35% · 攻击+25%',
    desc: '借兵主真意加持面板攻击最高的神将，暴击率提高35%，攻击提高25%，持续2轮。每轮可用1次。',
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
    shortTag: '仙法阵眼 · 剑气追击',
    ...arrayCard('zhuxian_sword_array', 'immortal', 'prop_array_sword'),
  },

  array_bagua: {
    id: 'array_bagua',
    name: '八卦玄甲阵',
    category: 'array',
    cost: 2,
    reusable: false,
    unlockSource: 'starter',
    artId: 'array_bagua',
    shortTag: '武道前排阵眼 · 格挡反伤',
    ...arrayCard('bagua_iron_array', 'martial', 'prop_array_bagua'),
  },

  array_liangyi: {
    id: 'array_liangyi',
    name: '两仪微尘阵',
    category: 'array',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:3-1',
    artId: 'array_liangyi',
    shortTag: '玄道阵眼 · 盾御回春',
    ...arrayCard('liangyi_dust_array', 'mystic', 'prop_array_liangyi'),
  },

  array_wuxing: {
    id: 'array_wuxing',
    name: '五行造化阵',
    category: 'array',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:3-3',
    artId: 'array_wuxing',
    shortTag: '攻击最高者 · 五行反应',
    ...arrayCard('wuxing_creation_array', 'any', 'prop_array_five_elem'),
  },

  array_jiuqu: {
    id: 'array_jiuqu',
    name: '九曲黄河阵',
    category: 'array',
    cost: 3,
    reusable: false,
    unlockSource: 'endless:1',
    artId: 'array_jiuqu',
    shortTag: '仙法阵眼 · 削怒压制',
    ...arrayCard('jiuqu_yellow_array', 'immortal', 'prop_array_jiuqu'),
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
    ...guardianCard('jin_guang_shield', 'on_enemy_aoe'),
  },

  guard_dinghai: {
    id: 'guard_dinghai',
    name: '定海镇魂印',
    category: 'guardian',
    cost: 2,
    reusable: false,
    unlockSource: 'starter',
    artId: 'guard_dinghai',
    ...guardianCard('ding_hai_counter', 'on_enemy_ult'),
  },

  guard_qimen: {
    id: 'guard_qimen',
    name: '奇门截影阵',
    category: 'guardian',
    cost: 1,
    reusable: false,
    unlockSource: 'stage:2-1',
    artId: 'guard_qimen',
    ...guardianCard('qimen_intercept', 'on_backline_hit'),
  },

  guard_qingxin: {
    id: 'guard_qingxin',
    name: '清心玉镜诀',
    category: 'guardian',
    cost: 1,
    reusable: false,
    unlockSource: 'stage:4-1',
    artId: 'guard_qingxin',
    ...guardianCard('qingxin_mirror', 'on_enemy_debuff'),
  },

  guard_tishen: {
    id: 'guard_tishen',
    name: '替身草人诀',
    category: 'guardian',
    cost: 2,
    reusable: false,
    unlockSource: 'stage:4-3',
    artId: 'guard_tishen',
    ...guardianCard('tishen_straw_doll', 'on_fatal_hit'),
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
    return `无尽试炼第 ${floor} 重首通解锁`;
  }
  return source;
}
