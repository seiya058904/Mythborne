/** Shared with the roster repairer. Formation order is front, then back, left to right.
 * Replays: scripts/v71_lineups.mjs final + verify. Each floor is an independent battle. */
const relics = ['zi_jin_gourd','annihilation_mill','jade_disc_fate','chaos_bell'] as const;
const arts = ['art_divine_focus','art_battle_drum','array_jiuqu','art_shift_formation'] as const;

export const FIELD_NOTES = [
  {
    id:'peak_bell', name:'东皇 · 钟鸣镇阵', shortName:'东皇镇阵',
    formation:['laojun','donghuang','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts, tour:120, summit:94,
    tip:'让东皇站在罗睺前面。每轮首次反震，东皇会给罗睺加盾。敌人快满怒时，东皇的绝技能削怒、封法。',
  },
  {
    id:'peak_cover', name:'开天 · 护佑女娲', shortName:'盘古护娲',
    formation:['luohou','pangu','hongjun','yuanshi','nuwa','laojun'],
    treasures:['kaiti_axe','annihilation_mill','jade_disc_fate','chaos_bell'],
    scrolls:['art_divine_focus','art_battle_drum','art_shift_formation','art_weak_curse'],
    tour:119, summit:70,
    tip:'女娲被单体招式盯上时，先让盘古留盾代受。等危险过去，再用开天斧把盾化成伤害。群攻和整列攻击不能代受。',
  },
  {
    id:'peak_wind', name:'借风 · 魔焰燎原', shortName:'借风魔焰',
    formation:['laojun','tieshan','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts, tour:120, summit:69,
    tip:'铁扇借风给罗睺，罗睺下招能点燃一列。队友身上有火时，让铁扇用绝技或专属技把火送回去。',
  },
  {
    id:'peak_sages', name:'三清 · 白泽观阵', shortName:'三清白泽',
    formation:['yuanshi','tieshan','laojun','nuwa','baize','tongtian'],
    treasures:relics, scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_weak_curse'],
    tour:117, summit:36,
    tip:'缺鸿钧或罗睺，可以试试三清。白泽在场时，每轮每名带破绽的敌人，第一次被我方招式命中必暴。尽量让主攻先打。',
  },
] as const;
export type FieldNote = typeof FIELD_NOTES[number];
