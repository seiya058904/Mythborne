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

export const FORMATION = {
  swordAtk: .25, swordStrike: .45, swordLimit: 6,
  armor: .20, reflect: .30, recovery: .12,
  reaction: .60, rage: 8, rageLimit: 3,
  yellowDebuff: .25, drain: 20, backlash: 25,
} as const;
export const GUARDIAN = {
  groupShield: .25, bossReduction: .60, reductionCap: .80,
  saveHp: .35, saveCap: .45, saveShield: .25,
} as const;

/** Enemies deploy directly. Only player formations ward the anchor. */
export function describeFormation(key: ArraySpec['effectKey'], fortify = 0, enemy = false) {
  const pct = (ratio: number) => Math.round(ratio * (1 + fortify) * 10000) / 100 + '%';
  const duration = fortify > 0 ? 4 : 3;
  const anchorBonusDesc = enemy ? '阵眼倒下则破阵。' : '布阵时获得气血上限14%的护盾，持续2轮。';
  const backlashDesc = `${enemy?'敌方':'我方'}全体各失去至多${FORMATION.backlash}点怒气。`;
  const detail = (anchor:string, teamBonusDesc:string) => ({
    duration, teamBonusDesc, anchorBonusDesc, backlashDesc,
    desc: `${anchor}。${teamBonusDesc}阵法持续${duration}轮。`,
  });
  switch (key) {
    case 'zhuxian_sword_array':
      return detail('仙法优先担任阵眼', `全队增攻${pct(FORMATION.swordAtk)}。神将招式暴击后，若目标仍在阵，追加攻击力${FORMATION.swordStrike*100}%的剑气，全队每轮至多${FORMATION.swordLimit}次。`);
    case 'bagua_iron_array':
      return detail('优先以武道前排为阵眼', `全队减伤${pct(FORMATION.armor)}。受敌方招式直接伤害后，若仍在阵，反弹实际扣血的${FORMATION.reflect*100}%。`);
    case 'liangyi_dust_array':
      return detail('玄道优先担任阵眼', `每轮末全队各恢复气血上限的${pct(FORMATION.recovery)}，溢出量等额转为2轮护盾。`);
    case 'wuxing_creation_array':
      return detail('以面板攻击最高者为阵眼', `五行反应增伤${pct(FORMATION.reaction)}。触发时全队回复${FORMATION.rage}点怒气，每轮至多${FORMATION.rageLimit}次。`);
    case 'jiuqu_yellow_array':
      return detail('仙法优先担任阵眼', `敌方全体攻击和防御各降低${pct(FORMATION.yellowDebuff)}，每轮末失去${FORMATION.drain}点怒气。`);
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
      const effectDesc = `全队各获气血上限${pct(GUARDIAN.groupShield*100)}的护盾，持续2轮。`
        + (boost ? '全队各净化1个减益并回复10点怒气。' : '');
      return { triggerDesc, effectDesc, desc: triggerDesc + effectDesc, shortTag: '敌群攻触发 · 全队护盾',
        bossFallbackDesc: '对首领同样生效。' };
    }
    case 'ding_hai_counter': {
      const triggerDesc = '敌方施放绝技时触发。';
      const effectDesc = '打断普通敌人的本次绝技，已消耗的怒气不返还。'
        + (boost ? '打断成功时，全队各净化1个减益并回复12点怒气。' : '');
      const bossFallbackDesc = `首领免疫打断，改为降低本次绝技直接伤害${pct(GUARDIAN.bossReduction*100, GUARDIAN.reductionCap*100)}。`;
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
      const effectDesc = '全队清除全部减益，免疫减益至本轮结束。'
        + (boost ? '全队各恢复自身气血上限的8%。' : '');
      return { triggerDesc, effectDesc, desc: triggerDesc + effectDesc,
        shortTag: '全队净化 · 本轮免疫减益', bossFallbackDesc: '对首领同样生效，不解除阵法压制。' };
    }
    case 'tishen_straw_doll': {
      const triggerDesc = '任一己方神将受到致命伤时触发。';
      const hp = pct(GUARDIAN.saveHp*100, GUARDIAN.saveCap*100);
      const effectDesc = `恢复至${hp}气血，清除减益并获得气血上限${pct(GUARDIAN.saveShield*100)}的护盾，持续2轮。`
        + (boost ? '获救者回复15点怒气。' : '');
      return { triggerDesc, effectDesc, desc: triggerDesc + effectDesc,
        shortTag: `免死 · 保留${hp}气血`, bossFallbackDesc: '能抵挡首领的致命一击。若为连击，后续攻击仍会生效。' };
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
    desc: '依敌方意图换位或移入空位，移动者各获气血上限20%的护盾，持续2轮。可避开锁格或锁列攻击，锁将攻击仍会追踪。每轮可用1次。',
    artEffect: {
      kind: 'swap_protect',
      target: 'ally_single',
      value: 0.20,
      vfx: 'jade_wind',
    },
  },

  // Keep the original unlock and deck key in existing saves.
  art_aegis_bell: {
    id: 'art_aegis_bell',
    name: '噬血诀',
    category: 'art',
    cost: 1,
    reusable: false,
    unlockSource: 'stage:1-2',
    artId: 'art_aegis_bell',
    shortTag: '全队吸血25% · 2轮',
    desc: '全队吸血25%，持续2轮。仅按招式实际扣血量回血。护盾、过量伤害、反击、反伤、追击和持续伤害不计。',
    artEffect: {
      kind: 'team_lifesteal',
      target: 'all_allies',
      value: 0.25,
      vfx: 'crimson_fire',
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
    shortTag: '全队回血25% · 净化',
    desc: '全队各恢复气血上限的25%，清除全部减益。',
    artEffect: {
      kind: 'heal_cleanse',
      target: 'all_allies',
      value: 0.25,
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
    shortTag: '穿盾直击 · 强破敌阵',
    desc: '无视护盾，造成全队平均攻击力155%的金伤。优先攻击敌方阵眼，破阵并触发反噬。无阵时优先攻击辅助或首领。',
    artEffect: {
      kind: 'break_array_strike',
      target: 'any_enemy',
      value: 1.55,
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
    shortTag: '全队+30怒 · 攻+25%',
    desc: '全队立即回复30点怒气，攻击提高25%，持续2轮。',
    artEffect: {
      kind: 'rage_surge',
      target: 'all_allies',
      value: 30,
      secondaryValue: 0.25,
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
    shortTag: '敌方攻防各降25%',
    desc: '敌方全体攻击和防御各降低25%，持续2轮。',
    artEffect: {
      kind: 'weaken_curse',
      target: 'all_enemies',
      value: 0.25,
      secondaryValue: 0.25,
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
    shortTag: '单体增攻30% · 暴击+35%',
    desc: '优先加持能主动造成伤害且面板攻击最高的神将，攻击提高30%，暴击率提高35个百分点，持续2轮。每轮可用1次。',
    artEffect: {
      kind: 'focus_buff',
      target: 'ally_single',
      value: 0.35,
      secondaryValue: 0.30,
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
    shortTag: '全队增攻 · 暴击追剑',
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
    shortTag: '全队减伤 · 反弹伤害',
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
    shortTag: '轮末回血 · 溢出转盾',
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
    shortTag: '反应增伤 · 全队回怒',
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
    shortTag: '敌方降攻破甲 · 削怒',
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
