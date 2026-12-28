import type { DeityDef } from '../types';

export const CREATION_MAX = 5;
export const BOSS_DRAIN_LIMIT = 50;

// These playable identities have their own skill and prop keys. A scenario's
// boss_* entry never acquires the corresponding player's abilities.
export const CHAMPIONS: Record<string, DeityDef> = {
  ao_bing: {
    id: 'ao_bing', name: '敖丙', title: '东海三太子', rarity: 2,
    path: 'martial', faction: 'primordial', element: 'water', role: 'tank',
    playable: true, artId: 'ao_bing', signatureProp: 'prop_dragon_lance',
    lore: '龙宫潮门夜开，少年横枪立在海眼之前。他身后那片静水，恰好够同伴站稳脚跟。',
    baseStats: { hp: 2260, atk: 177, def: 167, spd: 105, crit: .14, critDmg: 1.58 },
    passive: {
      key: 'ao_bing_scales', name: '龙鳞护心',
      desc: '每轮开始，给同列的另一名队友施加敖丙气血上限20%的护盾（2轮），回复12点怒气并叠加1层蓄势（下次绝技/专属威力+8%）。同列无人则护住自己。',
    },
    basic: {
      id: 'ao_bing_basic', name: '寒鳞枪', kind: 'basic', target: 'front_enemy',
      desc: '长枪挑起寒潮，造成{power}水伤，施加潮湿2轮。',
      rageGain: 36, rageCost: 0, power: 1.08, vfx: 'basic_slash', propId: 'prop_dragon_lance',
      statuses: [{ kind: 'wet', turns: 2, value: 1 }],
    },
    ultimate: {
      id: 'ao_bing_ult', name: '苍龙卷海', kind: 'ultimate', target: 'enemy_col',
      desc: '龙影冲过一列，造成{power}水伤，使目标潮湿、减速22%，自身嘲讽，均持续2轮。',
      rageGain: 0, rageCost: 100, power: 2.18, vfx: 'boss_tidal', propId: 'prop_dragon_lance',
      statuses: [
        { kind: 'wet', turns: 2, value: 1 },
        { kind: 'spd_down', turns: 2, value: .22 },
        { kind: 'taunt', turns: 2, value: 1, onSelf: true },
      ],
    },
    exclusive: {
      cost: 2, subtitle: '净化 · 全阵龙鳞甲',
      skill: {
        id: 'ao_bing_ex', name: '四海龙鳞阵', kind: 'exclusive', target: 'all_allies',
        desc: '为全队净化1个减益，施加敖丙攻击力{shieldRatio}的护盾与18%减伤，持续2轮。',
        rageGain: 0, rageCost: 0, power: 0, vfx: 'wujing_sand', propId: 'prop_dragon_lance',
        shieldRatio: 1.65, cleanseCount: 1, allyStatuses: [{ kind: 'def_up', turns: 2, value: .18 }],
      },
    },
  },
  wen_zhong: {
    id: 'wen_zhong', name: '闻仲', title: '九天应元', rarity: 3,
    path: 'immortal', faction: 'jie', element: 'thunder', role: 'damage',
    playable: true, artId: 'wen_zhong', signatureProp: 'prop_thunder_whip',
    lore: '雌雄双鞭本是两条蛟龙。闻太师扬鞭问罪时，云海中便有雷部诸将应声。',
    baseStats: { hp: 1770, atk: 237, def: 109, spd: 114, crit: .21, critDmg: 1.72 },
    passive: {
      key: 'wen_zhong_thunder', name: '雷部点将',
      desc: '每轮己方首次触发水雷感电时，全队回复8点怒气。',
    },
    basic: {
      id: 'wen_zhong_basic', name: '惊雷鞭', kind: 'basic', target: 'any_enemy',
      desc: '蛟鞭引雷，造成{power}雷伤，施加感电2轮。',
      rageGain: 35, rageCost: 0, power: 1.16, vfx: 'basic_spell', propId: 'prop_thunder_whip',
      statuses: [{ kind: 'shock', turns: 2, value: 1 }],
    },
    ultimate: {
      id: 'wen_zhong_ult', name: '九天应元·普化神雷', kind: 'ultimate', target: 'all_enemies',
      desc: '神雷轰击全体，造成{power}雷伤，对已有感电的目标增伤25%。削减10点怒气，施加感电2轮。',
      rageGain: 0, rageCost: 100, power: 2.56, vfx: 'thunder_judgment', propId: 'prop_thunder_whip',
      rageDrain: 10, bonusPerStatus: { kind: 'shock', mult: .25 }, statuses: [{ kind: 'shock', turns: 2, value: 1 }],
    },
    exclusive: {
      cost: 2, subtitle: '双鞭夺势 · 驱散眩晕',
      skill: {
        id: 'wen_zhong_ex', name: '雌雄双鞭·二蛟断罪', kind: 'exclusive', target: 'any_enemy',
        desc: '双蛟夹击单体，两击共{power}雷伤，驱散2个增益，眩晕1轮。',
        rageGain: 0, rageCost: 0, power: 2.96, hits: 2, vfx: 'thunder_judgment', propId: 'prop_thunder_whip',
        dispelCount: 2, statuses: [{ kind: 'stun', value: 1, turns: 1 }],
      },
    },
  },
  niu_mowang: {
    id: 'niu_mowang', name: '牛魔王', title: '平天大圣', rarity: 3,
    path: 'martial', faction: 'west', element: 'earth', role: 'tank',
    playable: true, artId: 'niu_mowang', signatureProp: 'prop_iron_staff',
    lore: '积雷山头一声长啸，披挂上阵的却是个使棒的魁梧汉子。盾越坚，他那根混铁棍落得越沉。',
    baseStats: { hp: 2110, atk: 231, def: 129, spd: 102, crit: .19, critDmg: 1.74 },
    passive: {
      key: 'niu_mowang_shatter', name: '撞阵蛮力',
      desc: '直击前排无视65%防御，每招对每名命中的前排敌人削减20点怒气。每轮首次用招式击破护盾时，回复20点怒气。目标若未倒下，追加牛魔王攻击力80%的真实伤害。',
    },
    basic: {
      id: 'niu_mowang_basic', name: '混铁棍·撼地', kind: 'basic', target: 'front_enemy',
      desc: '重砸前排，造成{power}土伤，破盾伤害提高100%，降低目标15%防御2轮。',
      rageGain: 34, rageCost: 0, power: 1.17, vfx: 'basic_slash', propId: 'prop_iron_staff',
      shieldBreakerMult: 2, statuses: [{ kind: 'def_down', value: .15, turns: 2 }],
    },
    ultimate: {
      id: 'niu_mowang_ult', name: '平天大圣·裂岳', kind: 'ultimate', target: 'enemy_row',
      desc: '混铁棍横断一排，造成{power}土伤，破盾伤害提高120%。击破敌阵，降低目标25%防御2轮。',
      rageGain: 0, rageCost: 100, power: 2.72, vfx: 'xingtian_cleave', propId: 'prop_iron_staff',
      shieldBreakerMult: 2.2, breakArray: true, statuses: [{ kind: 'def_down', value: .25, turns: 2 }],
    },
    exclusive: {
      cost: 2, subtitle: '冲锋贯列 · 嗜血护阵',
      skill: {
        id: 'niu_mowang_ex', name: '莽牛踏阵', kind: 'exclusive', target: 'enemy_col',
        desc: '冲向护盾总量最高的一列，造成{power}土伤，破盾伤害+100%，按实际扣血量的25%吸血。自身嘲讽2轮。',
        rageGain: 0, rageCost: 0, power: 2.68, vfx: 'boss_cleave', propId: 'prop_iron_staff',
        lifesteal: .25, shieldBreakerMult: 2, statuses: [{ kind: 'taunt', value: 1, turns: 2, onSelf: true }],
      },
    },
  },
  tang_sanzang: {
    id: 'tang_sanzang', name: '唐僧', title: '大唐圣僧', rarity: 2,
    path: 'mystic', faction: 'west', element: 'wood', role: 'support',
    playable: true, artId: 'tang_sanzang', signatureProp: 'prop_khakkhara',
    lore: '九环锡杖敲过万里风沙，紫金钵盂也曾空过许多回。惟有一卷心经，师徒四人一路诵来，从未落下一个字。',
    baseStats: { hp: 1780, atk: 192, def: 111, spd: 113, crit: .14, critDmg: 1.55 },
    passive: {
      key: 'tang_sanzang_sutra', name: '清心梵音',
      desc: '每轮为首名因眩晕或封法受阻的队友解控并蓄势1层（下次绝技或专属威力+8%，含自身）。普攻赠2轮净衣，绝技赠1轮净衣，挡1次敌将减益并返还2轮戒印。下招命中消印可驱散1个增益并窃取至多25怒。',
    },
    basic: {
      id: 'tang_sanzang_basic', name: '紫金钵·甘露', kind: 'basic', target: 'lowest_ally',
      desc: '为气血比例最低的队友恢复唐僧攻击力{healRatio}的气血，回复12点怒气，附加净衣并提升12%暴击率，持续2轮。',
      rageGain: 38, rageCost: 0, power: 0, vfx: 'guanyin_dew', propId: 'prop_golden_bowl',
      healRatio: 1.24, rageGrant: 12, allyStatuses: [{ kind: 'crit_up', turns: 2, value: .12 }, { kind:'sutra', turns:2, value:1 }],
    },
    ultimate: {
      id: 'tang_sanzang_ult', name: '大乘心经·渡厄', kind: 'ultimate', target: 'all_allies',
      desc: '经文护佑全队，以唐僧攻击力的{healRatio}治疗，净化2个减益，各蓄势1层并获1轮净衣与10%减伤。此后2轮，每轮末恢复各自气血上限的7%。',
      rageGain: 0, rageCost: 100, power: 0, vfx: 'golden_bell', propId: 'prop_khakkhara',
      healRatio: 1.84, cleanseCount: 2, allyStatuses: [{ kind:'def_up', turns:1, value:.10 }, { kind: 'regen', turns: 2, value: .07 }, { kind:'sutra', turns:1, value:1 }],
    },
    exclusive: {
      cost: 1, subtitle: '紧箍咒 · 封法破绽',
      skill: {
        id: 'tang_sanzang_ex', name: '紧箍咒·定心', kind: 'exclusive', target: 'any_enemy',
        desc: '紧箍收束单体，造成{power}木伤，削减35点怒气。封法、降低目标18%攻击并施加22%破绽，持续2轮。',
        rageGain: 0, rageCost: 0, power: 1.86, vfx: 'golden_bell', propId: 'prop_golden_bowl',
        rageDrain: 35, statuses: [
          { kind: 'seal', value: 1, turns: 2 },
          { kind: 'atk_down', value: .18, turns: 2 },
          { kind: 'weak_spot', value: .22, turns: 2 },
        ],
      },
    },
  },
};

export const AWAKENING_GIFTS: Record<string, { name: string; desc: string }> = {
  xifang: {
    name: '莲开净土',
    desc: '绝技和专属技为全队回复20点怒气并施加2轮净衣，各抵挡1次减益，给施术者留下戒印。',
  },
  donghuang: {
    name: '混沌钟鸣',
    desc: '反震提升至承伤的80%，每次反震回复16怒、削减攻击者16怒。在前排每轮首次反震使攻击者破甲17%持续2轮，为同列后排加20%东皇气血上限的护盾（2轮）和1层蓄势。',
  },
  yuhuang: {
    name: '天条',
    desc: '施放绝技或专属技后，全队各获1层蓄势，下次绝技或专属威力提高8%。',
  },
  kunpeng: {
    name: '逍遥游',
    desc: '绝技和专属技命中主目标后，追加85%攻击力的穿盾真伤。闪避后的普攻反击改为连击2次，第二击威力为首击的2.1倍，不另选目标。',
  },
  hongjun: {
    name: '以身合道',
    desc: '开战时全队回复25点怒气，额外获得2层天道，首轮进入第三重。',
  },
  luohou: {
    name: '无相重生',
    desc: '绝技和专属技对气血低于40%的目标直伤加成再加10%。每场首次受到致命伤时满血复生并回满怒气。每轮前2次吸血溢出时，为气血比例最低的另一名队友回复18怒并提供等量护盾，最多为罗睺气血上限的40%，持续2轮。复生后伤害再提高50%，与以杀证道相加。',
  },
  pangu: {
    name: '开天清浊',
    desc: '开场获得2层开天劲，并为其他队友加盘古气血上限5%的护盾，持续2轮。每轮首次扛住招式直伤，自身获得22%气血上限的护盾，并为其他队友施加盘古气血上限9%的护盾，持续2轮。绝技或专属技命中后，对存活目标追加出手护盾值29.5%的真伤，保留护盾。装备开天斧时改为耗尽出手护盾，追加其52.5%的穿盾真伤。',
  },
  nuwa: {
    name: '五色还魂',
    desc: '绝技改为复活全员至60%气血，专属技仍救1人至55%气血并额外叠1层补天契。复活各回35怒。造化免死时同列队友得2层造化。\n满契轮初气血≥70%时回12怒，触发补天契救援时回35怒，均得1层蓄势。满契且蓄势时，攻击型绝技或专属技消耗2层契，本招穿盾，契约直伤加成改为60%。',
  },
  fuxi: {
    name: '河图归位',
    desc: '绝技或专属技结束时，若己方无主阵，自动立起2轮八卦玄甲阵。已有主阵时，改为阵眼回复35点怒气并获得其气血上限20%的护盾，持续2轮。',
  },
  xingtian: {
    name: '断首犹战',
    desc: '每场首次受伤后仍在阵且气血不高于50%时，净化自身全部减益、回满怒气并获得2轮不屈（抵挡1次致命伤并恢复24%气血）。此外，被动反击每轮上限提升至2次，每次反击后自身回23怒。',
  },
  hou_yi: {
    name: '逐日穿心',
    desc: '绝技和专属技对首领直伤加成再加35%。绝技对每名敌人的第三箭无视护盾。这一箭和专属技命中后，追加目标已损气血35%的穿盾真实伤害，最高为后羿攻击力的650%。',
  },
  baize: {
    name: '万妖尽录',
    desc: '每轮己方神将第一次用招式命中带破绽的敌人时，该段必定暴击并增伤35%。每名敌人独立计算。',
  },
  ao_bing: {
    name: '逆鳞潮返',
    desc: '龙鳞护心提升至23%气血上限的护盾和14怒。额外保护同列外气血比例最低的队友，盾值为敖丙气血上限的6%（2轮）。敌方招式击破己方护盾时，敖丙以攻击力108%的水伤反震攻击者，并施加潮湿与15%破甲（2轮）。每轮至多触发3次。',
  },
  laojun: {
    name: '九转还丹',
    desc: '每轮首次打出消耗灵力的神通或灵宝牌时，立即返还1点灵力。可以和首牌回灵叠加。',
  },
  yuanshi: {
    name: '万炁归宗',
    desc: '绝技和专属技对有盾目标直伤加成再加35%。开场全队回怒提高至50点。绝技或专属技每驱散1个增益，全队回复12点怒气，每次出招至多36点。若未驱散，则改为全队回复18点怒气并给主目标施加40%破绽，持续2轮。',
  },
  sun_wukong: {
    name: '余势追山',
    desc: '绝技三棒途中击倒敌人，余棒转攻下一名敌人并先为其附加至多2层斗痕（5轮）。第三棒命中时，对其余敌人各造成210%攻击力的真实伤害。打出第三棒后，全队获得孙悟空攻击力165%的护盾，持续2轮。',
  },
  nezha: {
    name: '莲火渡厄',
    desc: '绝技和专属技命中前目标已有灼烧时，追加110%攻击力的穿盾真伤，每层再加15%，最多3层。仅有盾时追加95%。绝技或专属技命中灼烧敌人时（含本招点燃），净化全队1个减益，为气血比例最低的队友回复24点怒气并施加其气血上限40%的护盾，持续2轮。每次出招只触发1次。',
  },
  yang_jian: {
    name: '天眼截命',
    desc: '绝技和专属技直伤加成提高35%，拦截时改为65%。命中首领或空怒目标，追加185%攻击力的穿盾真伤。绝技与专属技命中削20怒并降低目标24%攻击2轮，优先锁定本轮将施放绝技的敌人（后排优先），命中此类目标或首领时附加25%破绽2轮（拦截绝技时改为削减45点怒气并封法1轮，首领转为降攻破甲）；此外，每次施放绝技或专属技命中后，向同列另一名存活敌人追加雷系真实伤害，无视护盾并削25怒、降攻24%两轮。无同列敌人时仅将穿盾伤害打回存活的原目标，威力随技能等级提升。',
  },
  jiang_ziya: {
    name: '封神点将',
    desc: '每轮打出首张专属牌时，对应神将立刻回满怒气，获得2轮不屈（抵挡1次致命伤并恢复24%气血）。专属技不消耗怒气。',
  },
  guanyin: {
    name: '观自在',
    desc: '观音成功净化时，为目标恢复已损气血的22%并叠加1层蓄势（同一次净化移除多个减益只触发1次）。',
  },
  leizhenzi: {
    name: '风雷成网',
    desc: '雷击传导改为命中原目标以外的全体敌人，各受雷震子攻击力44%的雷伤并感电2轮。每轮仍至多传导2次。',
  },
  tongtian: {
    name: '诛仙余剑',
    desc: '引爆剑印时，剑气贯穿同列另一名敌人，造成与本次剑印引爆等量的真实伤害。',
  },
  yunxiao: {
    name: '九曲移星',
    desc: '己方有阵法时，绝技和专属技直伤加成再加25%，转怒时另给受益者1层蓄势。每次以招式削减敌方怒气时，将实际削减量的三分之一转给另一名怒气最高且未满怒的队友，每轮至多2次。',
  },
  zhao_gongming: {
    name: '玄坛散财',
    desc: '财气积至2、4、6层时，全队立即回复15点怒气，下轮额外获得1点灵力。',
  },
  shen_gongbao: {
    name: '北海牵魂',
    desc: '施放绝技或专属技后，若主目标仍在阵，将其降攻、破甲和封法扩散给同排其他敌人，至多1轮。扩散成功时，为气血比例最低的另一名队友回复12怒并施加自身攻击力120%的护盾，持续2轮。首领的封法转为降攻破甲。',
  },
  wen_zhong: {
    name: '雷狱问罪',
    desc: '绝技和专属技对已感电的目标直伤加成再加20%。绝技或专属技每命中1名出招前已感电的敌人，闻仲回复6点怒气，封法该目标1轮。首领的封法转为降攻破甲。',
  },
  zhu_bajie: {
    name: '净坛吞厄',
    desc: '在前排反击后，吞掉自身全部减益。每吞掉1个，恢复自身气血上限的9%，额外回复10点怒气。',
  },
  sha_wujing: {
    name: '罗汉护渡',
    desc: '每轮开始，自身护盾生效后，将当前护盾的39%复制给气血比例最低的另一名队友（2轮），并为其叠加1层蓄势。',
  },
  hong_haier: {
    name: '薪火不灭',
    desc: '施放绝技或专属技后，立即对全体敌人按165%威力额外结算灼烧伤害1次。不消耗持续轮数，不触发轮末回怒。',
  },
  tieshan: {
    name: '太阴借风',
    desc: '绝技或专属技将驱散的攻击、防御、速度和暴击增益转赠全队，持续2轮。每种只取最高值。',
  },
  niu_mowang: {
    name: '隔山震岳',
    desc: '前排每轮首次受到招式直击后，以95%攻击力反击，打前排穿防65%，并破甲18%持续2轮。反击时为身后队友加110%攻击力的护盾（2轮）。绝技或专属技每命中1名前排敌人，对其同列后排追加牛魔王攻击力96%的真实伤害。若无后排，余震落在前排自身。',
  },
  tang_sanzang: {
    name: '慈航渡生',
    desc: '唐僧在阵时，每场可救回1名即将阵亡的队友，使其恢复35%气血、净化全部减益并回复35点怒气（在其他免死效果用尽后触发）。',
  },
};
