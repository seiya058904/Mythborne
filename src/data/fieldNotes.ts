/** Shared with the roster repairer. Formation order is front, then back, left to right.
 * Replays: scripts/v721_peak.mjs standard. Each floor is an independent battle. */
const relics = ['zi_jin_gourd','annihilation_mill','jade_disc_fate','chaos_bell'] as const;
const arts = ['art_divine_focus','art_battle_drum','array_jiuqu','art_shift_formation'] as const;

export const FIELD_NOTES = [
  {
    id:'peak_bell', name:'东皇 · 钟鸣镇阵', shortName:'东皇镇阵',
    formation:['laojun','donghuang','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts, tour:120, summit:126,
    tip:'让东皇站在罗睺前面。每轮首次反震，东皇会给罗睺加盾。敌人快满怒时，东皇的绝技能削怒、封法。',
  },
  {
    id:'peak_curse', name:'申公豹 · 北海牵魂', shortName:'北海牵魂',
    formation:['laojun','shen_gongbao','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts, tour:120, summit:121,
    tip:'让申公豹对准耐打的主目标，趁它存活时扩散降攻、破甲和封法。无尽374重若罗睺先倒，可能与盘古陷入僵局。',
  },
  {
    id:'peak_wind', name:'借风 · 魔焰燎原', shortName:'借风魔焰',
    formation:['laojun','tieshan','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts, tour:120, summit:100,
    tip:'铁扇借风给罗睺，罗睺下招能点燃一列。队友身上有火时，让铁扇用绝技或专属技把火送回去。',
  },
  {
    id:'peak_trinity', name:'双祖 · 紫霄三清', shortName:'双祖三清',
    formation:['laojun','tongtian','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts, tour:119, summit:91,
    tip:'三清站前排，双祖和女娲站后排。鸿钧和三清开局多15怒，先让通天叠剑印，再用绝技或专属技引爆。',
  },
  {
    id:'peak_cover', name:'开天 · 护佑女娲', shortName:'盘古护娲',
    formation:['luohou','pangu','hongjun','yuanshi','nuwa','laojun'],
    treasures:['kaiti_axe','annihilation_mill','jade_disc_fate','chaos_bell'],
    scrolls:['art_divine_focus','art_battle_drum','art_shift_formation','art_weak_curse'],
    tour:119, summit:79,
    tip:'女娲被单体招式盯上时，先让盘古留盾代受。等危险过去，再用开天斧把盾化成伤害。群攻和整列攻击不能代受。',
  },
  {
    id:'peak_sages', name:'三清 · 白泽观阵', shortName:'三清白泽',
    formation:['yuanshi','tieshan','laojun','nuwa','baize','tongtian'],
    treasures:relics, scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_weak_curse'],
    tour:117, summit:38,
    tip:'缺鸿钧或罗睺，可以试试三清。白泽在场时，每轮每名带破绽的敌人，第一次被我方招式命中必暴。尽量让主攻先打。',
  },
] as const;
export type FieldNote = typeof FIELD_NOTES[number];
