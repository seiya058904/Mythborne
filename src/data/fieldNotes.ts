/** Shared with the roster repairer. Formation order is front, then back, left to right.
 * Replays: scripts/v7_sim/phase2.mjs search tour, summit summit, verify confirm. */
const relics = ['kaiti_axe','annihilation_mill','jade_disc_fate','chaos_bell'] as const;
const arts = ['art_divine_focus','art_battle_drum','array_jiuqu','art_weak_curse'] as const;
const core = ['nuwa','pangu','hongjun','yuanshi','luohou','laojun'] as const;

export const FIELD_NOTES = [
  {
    id:'peak_shift', name:'开天 · 移星换斗', shortName:'开天移星',
    formation:core, treasures:relics,
    scrolls:['art_divine_focus','art_battle_drum','art_shift_formation','art_weak_curse'],
    tour:117, summit:70,
    tip:'先看敌人锁定的目标。锁格、锁列时用移形换影避开重击。锁将会追人，换位只能借盾。',
  },
  {
    id:'peak_wind', name:'借风 · 魔焰燎原', shortName:'借风魔焰',
    formation:['nuwa','tieshan','yuanshi','hongjun','luohou','laojun'],
    treasures:['zi_jin_gourd','annihilation_mill','jade_disc_fate','chaos_bell'], scrolls:arts,
    tour:120, summit:56,
    tip:'铁扇借风给罗睺。罗睺下招命中后，首个存活的目标和同列敌人都会起火。敌人抱团时，先用九曲压住攻防。',
  },
  {
    id:'peak_lotus', name:'莲台 · 双圣护道', shortName:'双圣护道',
    formation:['nuwa','laojun','hongjun','yuanshi','xifang','luohou'],
    treasures:relics, scrolls:arts, tour:118, summit:50,
    tip:'西方二圣开盾护住前排。罗睺在场会降低队友的受疗，护盾量不受影响。首领将放绝技时，留好护盾。',
  },
  {
    id:'peak_blade', name:'开天 · 万剑归宗', shortName:'开天万剑',
    formation:['nuwa','pangu','hongjun','yuanshi','tongtian','laojun'],
    treasures:relics, scrolls:arts, tour:118, summit:44,
    tip:'还没抽到罗睺，可先用通天。用天鼓催征补怒，趁增攻还在，让通天接绝技。',
  },
] as const;
export type FieldNote = typeof FIELD_NOTES[number];
