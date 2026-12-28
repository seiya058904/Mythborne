/** Formation order is front, then back, left to right. */
const relics = ['zi_jin_gourd','annihilation_mill','jade_disc_fate','chaos_bell'] as const;
const arts = ['art_divine_focus','art_battle_drum','array_jiuqu','art_shift_formation'] as const;

const sustainRelics = ['qian_kun_ding','zi_jin_gourd','jade_disc_fate','chaos_bell'] as const;
const sustainArts = ['array_liangyi','art_golden_elixir','art_shift_formation','art_divine_focus'] as const;

export const FIELD_NOTES = [
  {
    id:'peak_trinity', name:'双祖 · 紫霄三清', shortName:'双祖三清',
    formation:['laojun','tongtian','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts,
    tip:'三清守前排，罗睺站通天身后。通天每轮布印，敌方快满怒时，用绝技或专属技引爆剑印，打出真伤并削怒。',
  },
  {
    id:'peak_breakthrough', name:'盘古 · 三锋破阵', shortName:'三锋破阵',
    formation:['laojun','pangu','hongjun','yuanshi','tongtian','luohou'],
    treasures:sustainRelics, scrolls:sustainArts,
    tip:'盘古守前中，三名输出站后排。元始驱散敌方增益，通天引爆剑印，罗睺收割残血。遇到频繁减员可换女娲。',
  },
  {
    id:'peak_intercept', name:'东皇 · 天眼莲火', shortName:'天眼莲火',
    formation:['laojun','donghuang','hongjun','nezha','yang_jian','sun_wukong'],
    treasures:sustainRelics, scrolls:sustainArts,
    tip:'缺通天和罗睺时，用哪吒追击带盾目标，杨戬拦截绝技。悟空第三棒为全队加盾，适合多目标战。',
  },
  {
    id:'peak_sustain', name:'二圣 · 莲台续战', shortName:'莲台续战',
    formation:['laojun','xifang','nuwa','tongtian','hongjun','luohou'],
    treasures:sustainRelics, scrolls:sustainArts,
    tip:'缺东皇、盘古时，用二圣居中撑盾，老君和女娲分站两翼。适合持续受压的长战，想快攻可换双祖三清。',
  },
  {
    id:'peak_center', name:'东皇 · 前中守阵', shortName:'前中守阵',
    formation:['laojun','donghuang','nuwa','tongtian','hongjun','luohou'],
    treasures:sustainRelics, scrolls:sustainArts,
    tip:'敌方单体攻击多时，让东皇守前中，鸿钧在身后吃盾。老君和女娲留在前排，让通天、罗睺在后排输出。',
  },
  {
    id:'peak_monkey', name:'悟空 · 三棒破阵', shortName:'三棒破阵',
    formation:['laojun','donghuang','nuwa','sun_wukong','hongjun','luohou'],
    treasures:sustainRelics, scrolls:sustainArts,
    tip:'缺通天时，用悟空打多目标。让悟空在后排打完第三棒，溅射其余敌人并为全队加盾。',
  },
  {
    id:'peak_bell', name:'东皇 · 钟鸣镇阵', shortName:'东皇镇阵',
    formation:['laojun','donghuang','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts,
    tip:'让东皇站在罗睺前面。每轮首次反震，东皇会给罗睺加盾。敌人快满怒时，东皇的绝技能削怒、封法。',
  },
  {
    id:'peak_curse', name:'申公豹 · 北海牵魂', shortName:'北海牵魂',
    formation:['laojun','shen_gongbao','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts,
    tip:'让申公豹对准耐打的主目标，趁它存活时向同排扩散降攻、破甲和封法。遇到多名强攻手，优先封住即将放绝技的敌人。',
  },
  {
    id:'peak_wind', name:'借风 · 魔焰燎原', shortName:'借风魔焰',
    formation:['laojun','tieshan','yuanshi','hongjun','luohou','nuwa'],
    treasures:relics, scrolls:arts,
    tip:'铁扇借风给罗睺，罗睺下招能点燃一列。队友身上有火时，让铁扇用绝技或专属技把火送回去。',
  },
  {
    id:'peak_cover', name:'开天 · 护佑女娲', shortName:'盘古护娲',
    formation:['luohou','pangu','hongjun','yuanshi','nuwa','laojun'],
    treasures:['kaiti_axe','annihilation_mill','jade_disc_fate','chaos_bell'],
    scrolls:['art_divine_focus','art_battle_drum','art_shift_formation','art_weak_curse'],
    tip:'女娲被单体招式盯上时，先让盘古留盾代受。等危险过去，再用开天斧把盾化成伤害。群攻和整列攻击不能代受。',
  },
  {
    id:'peak_sages', name:'三清 · 白泽观阵', shortName:'三清白泽',
    formation:['yuanshi','tieshan','laojun','nuwa','baize','tongtian'],
    treasures:relics, scrolls:['art_divine_focus','art_battle_drum','array_jiuqu','art_weak_curse'],
    tip:'缺鸿钧或罗睺，可以试试三清。白泽在场时，每轮每名带破绽的敌人，第一次被我方招式命中必暴并额外增伤35%。尽量让主攻先打。',
  },
  {
    id:'peak_lotus', name:'二圣 · 紫霄莲台', shortName:'紫霄莲台',
    formation:['pangu','xifang','yuanshi','hongjun','tongtian','nuwa'],
    treasures:relics, scrolls:arts,
    tip:'缺老君时让二圣承担护盾和净衣。盘古护住身后的鸿钧，给天道留足叠层时间。',
  },
  {
    id:'peak_sky', name:'开天 · 三清净土', shortName:'三清净土',
    formation:['pangu','xifang','yuanshi','nuwa','tongtian','laojun'],
    treasures:relics, scrolls:arts,
    tip:'双祖都不在也能上阵。盘古护住身后的女娲，二圣的净衣挡减益，元始驱散后让通天引爆剑印。',
  },
  {
    id:'peak_light', name:'后羿 · 紫霄逐日', shortName:'紫霄逐日',
    formation:['laojun','xifang','yuanshi','hongjun','hou_yi','tongtian'],
    treasures:relics, scrolls:arts,
    tip:'不用女娲和罗睺。后羿在后排盯敌方后排，先用通天压低气血，再让后羿用第三箭穿盾收尾。',
  },
] as const;
export type FieldNote = typeof FIELD_NOTES[number];
