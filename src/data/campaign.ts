import type { SceneId, StageDef } from '../types';

export const CHAPTER_INFO: Record<number, { title: string; subtitle: string; scene: SceneId }> = {
  1: { title: '第一章 · 东海龙宫', subtitle: '水晶宫阙，覆海龙王初试锋芒', scene: 'east_sea' },
  2: { title: '第二章 · 火焰妖山', subtitle: '熔岩炙天，平天牛魔列阵拦道', scene: 'flame_mountain' },
  3: { title: '第三章 · 南天金阙', subtitle: '祥云仙柱，托塔天王宝塔镇威', scene: 'heaven_gate' },
  4: { title: '第四章 · 诛仙古阵', subtitle: '四剑悬空，闻仲太师九霄引雷', scene: 'sword_array' },
  5: { title: '第五章 · 混沌太虚', subtitle: '鸿蒙裂隙，罗睺魔祖灭世终战', scene: 'primordial_chaos' },
};

export const CAMPAIGN_STAGES: StageDef[] = [
  // ================= CHAPTER 1: 东海龙宫 =================
  {
    id: '1-1',
    chapter: 1,
    stageNum: 1,
    name: '东海哨卡',
    scene: 'east_sea',
    recommendedLv: 1,
    tacticalTip: '将坦克神将置于前排吸收近战攻击，脆皮输出置后排可减免20%群伤。',
    enemies: [
      { deityId: 'enemy_yaksha', slot: 3, level: 1, hpMult: 0.72, atkMult: 0.72 },
      { deityId: 'enemy_yaksha', slot: 5, level: 1, hpMult: 0.72, atkMult: 0.72 },
    ],
    rewards: { gold: 220, jade: 60, elixir: 80, spiritStone: 2, scroll: 2, firstClearJade: 120, firstClearPack: 'bronze' },
  },
  {
    id: '1-2',
    chapter: 1,
    stageNum: 2,
    name: '珊瑚迷阵',
    scene: 'east_sea',
    recommendedLv: 3,
    tacticalTip: '敌方后排「青丘妖狐」会持续治疗前排！点击后排用穿刺技能优先集火秒杀。',
    enemies: [
      { deityId: 'enemy_yaksha', slot: 3, level: 3, hpMult: 0.85, atkMult: 0.78 },
      { deityId: 'enemy_yaksha', slot: 4, level: 3, hpMult: 0.85, atkMult: 0.78 },
      { deityId: 'enemy_fox_spirit', slot: 1, level: 3, hpMult: 0.78, atkMult: 0.75 },
    ],
    rewards: { gold: 280, jade: 70, elixir: 110, spiritStone: 3, scroll: 2, firstClearJade: 140 },
  },
  {
    id: '1-3',
    chapter: 1,
    stageNum: 3,
    name: '龙宫正殿 · 敖丙',
    scene: 'east_sea',
    recommendedLv: 5,
    tacticalTip: 'Boss敖丙会构筑水盾并蓄力「覆海惊涛」；留存破盾/控制绝技在蓄力回合打断可化险为夷！',
    enemies: [
      { deityId: 'enemy_yaksha', slot: 3, level: 4, hpMult: 0.8, atkMult: 0.75 },
      { deityId: 'boss_aobing', slot: 4, level: 5, hpMult: 0.82, atkMult: 0.78, isBoss: true },
      { deityId: 'enemy_fox_spirit', slot: 2, level: 4, hpMult: 0.72, atkMult: 0.72 },
    ],
    rewards: { gold: 420, jade: 120, elixir: 180, spiritStone: 5, scroll: 4, firstClearJade: 260, firstClearPack: 'epic' },
  },

  // ================= CHAPTER 2: 火焰妖山 =================
  {
    id: '2-1',
    chapter: 2,
    stageNum: 1,
    name: '赤焰山口',
    scene: 'flame_mountain',
    recommendedLv: 7,
    tacticalTip: '水系克制火系(+25%伤害)！水系神将上阵事半功倍。',
    enemies: [
      { deityId: 'enemy_fire_demon', slot: 3, level: 7, hpMult: 0.9, atkMult: 0.84 },
      { deityId: 'enemy_fire_demon', slot: 5, level: 7, hpMult: 0.9, atkMult: 0.84 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 7, hpMult: 0.82, atkMult: 0.8 },
    ],
    rewards: { gold: 380, jade: 85, elixir: 180, spiritStone: 4, scroll: 3, firstClearJade: 160 },
  },
  {
    id: '2-2',
    chapter: 2,
    stageNum: 2,
    name: '芭蕉熔洞',
    scene: 'flame_mountain',
    recommendedLv: 9,
    tacticalTip: '注意同列对位：敌方中路火妖猛攻，安排高防坦克正对中路。',
    enemies: [
      { deityId: 'enemy_fire_demon', slot: 3, level: 9, hpMult: 0.92, atkMult: 0.86 },
      { deityId: 'enemy_fire_demon', slot: 4, level: 9, hpMult: 0.96, atkMult: 0.88 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 9, hpMult: 0.85, atkMult: 0.82 },
      { deityId: 'enemy_fox_spirit', slot: 2, level: 9, hpMult: 0.85, atkMult: 0.82 },
    ],
    rewards: { gold: 440, jade: 95, elixir: 220, spiritStone: 5, scroll: 4, firstClearJade: 180 },
  },
  {
    id: '2-3',
    chapter: 2,
    stageNum: 3,
    name: '魔山绝顶 · 牛魔王',
    scene: 'flame_mountain',
    recommendedLv: 11,
    tacticalTip: '牛魔王蓄力「混天裂地斩」锁定单列！切勿把主C和坦克排在被锁定的同一纵列，或用眩晕/清怒打断！',
    enemies: [
      { deityId: 'enemy_fire_demon', slot: 3, level: 11, hpMult: 1.44, atkMult: 1.48 },
      { deityId: 'boss_niumowang', slot: 4, level: 12, hpMult: 1.78, atkMult: 1.72, isBoss: true },
      { deityId: 'enemy_fire_demon', slot: 5, level: 11, hpMult: 1.44, atkMult: 1.48 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 11, hpMult: 1.35, atkMult: 1.36 },
    ],
    rewards: { gold: 600, jade: 160, elixir: 320, spiritStone: 8, scroll: 6, firstClearJade: 320, firstClearPack: 'epic' },
  },

  // ================= CHAPTER 3: 南天金阙 =================
  {
    id: '3-1',
    chapter: 3,
    stageNum: 1,
    name: '南天石阶',
    scene: 'heaven_gate',
    recommendedLv: 13,
    tacticalTip: '金甲卫会开启嘲讽护盾，火系克金，穿刺神将可直接绕过金甲卫打击后排雷卫。',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: 13, hpMult: 0.95, atkMult: 0.88 },
      { deityId: 'enemy_sky_guard', slot: 5, level: 13, hpMult: 0.95, atkMult: 0.88 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 13, hpMult: 0.9, atkMult: 0.88 },
    ],
    rewards: { gold: 540, jade: 110, elixir: 280, spiritStone: 6, scroll: 5, firstClearJade: 190 },
  },
  {
    id: '3-2',
    chapter: 3,
    stageNum: 2,
    name: '凌霄偏殿',
    scene: 'heaven_gate',
    recommendedLv: 15,
    tacticalTip: '凑齐2/4阵营羁绊可带来质变增益，及时进行境界突破解锁更高属性。',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 4, level: 15, hpMult: 0.98, atkMult: 0.9 },
      { deityId: 'enemy_thunder_warden', slot: 0, level: 15, hpMult: 0.92, atkMult: 0.9 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 15, hpMult: 0.92, atkMult: 0.9 },
      { deityId: 'enemy_fox_spirit', slot: 1, level: 15, hpMult: 0.9, atkMult: 0.86 },
    ],
    rewards: { gold: 620, jade: 120, elixir: 340, spiritStone: 7, scroll: 5, firstClearJade: 210 },
  },
  {
    id: '3-3',
    chapter: 3,
    stageNum: 3,
    name: '南天金阙 · 托塔天王',
    scene: 'heaven_gate',
    recommendedLv: 18,
    tacticalTip: '李靖会施放全队护盾并蓄力「宝塔镇压」封法主力！携带驱散/净化或高破盾输出最为有效。',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: 17, hpMult: 1.35, atkMult: 1.32 },
      { deityId: 'boss_lijing', slot: 4, level: 18, hpMult: 1.78, atkMult: 1.56, isBoss: true },
      { deityId: 'enemy_sky_guard', slot: 5, level: 17, hpMult: 1.35, atkMult: 1.32 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 17, hpMult: 1.32, atkMult: 1.34 },
    ],
    rewards: { gold: 820, jade: 200, elixir: 460, spiritStone: 10, scroll: 8, firstClearJade: 400, firstClearPack: 'primordial' },
  },

  // ================= CHAPTER 4: 诛仙古阵 =================
  {
    id: '4-1',
    chapter: 4,
    stageNum: 1,
    name: '剑阵外围',
    scene: 'sword_array',
    recommendedLv: 20,
    tacticalTip: '雷部神卫的感电会连锁传导，使用沙悟净或女娲及时净化可避免全队雪崩。',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: 20, hpMult: 0.98, atkMult: 0.92 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 20, hpMult: 0.95, atkMult: 0.92 },
      { deityId: 'enemy_thunder_warden', slot: 0, level: 20, hpMult: 0.95, atkMult: 0.92 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 20, hpMult: 0.95, atkMult: 0.92 },
    ],
    rewards: { gold: 760, jade: 135, elixir: 420, spiritStone: 9, scroll: 7, firstClearJade: 230 },
  },
  {
    id: '4-2',
    chapter: 4,
    stageNum: 2,
    name: '戮仙雷台',
    scene: 'sword_array',
    recommendedLv: 22,
    tacticalTip: '双妖狐后排回复惊人，必须优先击杀妖狐再处理前排魔灵。',
    enemies: [
      { deityId: 'enemy_chaos_fiend', slot: 3, level: 22, hpMult: 1.0, atkMult: 0.94 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 22, hpMult: 1.0, atkMult: 0.94 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 22, hpMult: 0.95, atkMult: 0.9 },
      { deityId: 'enemy_fox_spirit', slot: 2, level: 22, hpMult: 0.95, atkMult: 0.9 },
    ],
    rewards: { gold: 860, jade: 150, elixir: 490, spiritStone: 10, scroll: 8, firstClearJade: 260 },
  },
  {
    id: '4-3',
    chapter: 4,
    stageNum: 3,
    name: '诛仙古阵 · 闻仲太师',
    scene: 'sword_array',
    recommendedLv: 25,
    tacticalTip: '闻仲每2回合张开「九天落雷阵」预兆！在预兆当回合保留女娲护盾/云霄消怒或哪吒束缚即可完美化解！',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: 24, hpMult: 1.38, atkMult: 1.32 },
      { deityId: 'boss_wenzhong', slot: 4, level: 25, hpMult: 1.82, atkMult: 1.58, isBoss: true },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 24, hpMult: 1.38, atkMult: 1.32 },
      { deityId: 'enemy_thunder_warden', slot: 0, level: 24, hpMult: 1.28, atkMult: 1.28 },
      { deityId: 'enemy_fox_spirit', slot: 2, level: 24, hpMult: 1.24, atkMult: 1.22 },
    ],
    rewards: { gold: 1120, jade: 240, elixir: 650, spiritStone: 14, scroll: 10, firstClearJade: 480, firstClearPack: 'primordial' },
  },

  // ================= CHAPTER 5: 混沌太虚 =================
  {
    id: '5-1',
    chapter: 5,
    stageNum: 1,
    name: '太虚裂隙',
    scene: 'primordial_chaos',
    recommendedLv: 28,
    tacticalTip: '混沌魔灵会削减怒气并破甲，善用姜子牙充能或西游羁绊保持绝技循环。',
    enemies: [
      { deityId: 'enemy_chaos_fiend', slot: 3, level: 28, hpMult: 1.05, atkMult: 0.96 },
      { deityId: 'enemy_chaos_fiend', slot: 4, level: 28, hpMult: 1.08, atkMult: 0.98 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 28, hpMult: 1.05, atkMult: 0.96 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 28, hpMult: 1.0, atkMult: 0.95 },
    ],
    rewards: { gold: 1050, jade: 180, elixir: 620, spiritStone: 14, scroll: 10, firstClearJade: 300 },
  },
  {
    id: '5-2',
    chapter: 5,
    stageNum: 2,
    name: '黑莲魔殿',
    scene: 'primordial_chaos',
    recommendedLv: 30,
    tacticalTip: '终战前夕：检查神将等级、星级、境界突破与技能研习，调整针对性站位！',
    enemies: [
      { deityId: 'enemy_fire_demon', slot: 3, level: 30, hpMult: 1.08, atkMult: 0.98 },
      { deityId: 'enemy_sky_guard', slot: 4, level: 30, hpMult: 1.1, atkMult: 0.98 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 30, hpMult: 1.08, atkMult: 0.98 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 30, hpMult: 1.0, atkMult: 0.95 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 30, hpMult: 1.02, atkMult: 0.96 },
    ],
    rewards: { gold: 1220, jade: 200, elixir: 740, spiritStone: 16, scroll: 12, firstClearJade: 340 },
  },
  {
    id: '5-3',
    chapter: 5,
    stageNum: 3,
    name: '混沌终战 · 罗睺魔祖',
    scene: 'primordial_chaos',
    recommendedLv: 33,
    tacticalTip: '罗睺半血开启混沌护盾并蓄力「十二品灭世黑莲」：控怒、打断与全队护盾将决定洪荒存亡！',
    enemies: [
      { deityId: 'enemy_chaos_fiend', slot: 3, level: 32, hpMult: 1.32, atkMult: 1.28 },
      { deityId: 'boss_luohou', slot: 4, level: 33, hpMult: 1.75, atkMult: 1.52, isBoss: true },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 32, hpMult: 1.32, atkMult: 1.28 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 32, hpMult: 1.22, atkMult: 1.2 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 32, hpMult: 1.22, atkMult: 1.2 },
    ],
    rewards: { gold: 1800, jade: 400, elixir: 1100, spiritStone: 25, scroll: 18, firstClearJade: 800, firstClearPack: 'primordial' },
  },
];

export function buildEndlessStage(floor: number): StageDef {
  const scenes: SceneId[] = ['east_sea', 'flame_mountain', 'heaven_gate', 'sword_array', 'primordial_chaos'];
  const bosses = ['boss_aobing', 'boss_niumowang', 'boss_lijing', 'boss_wenzhong', 'boss_luohou'];
  const idx = (floor - 1) % 5;
  const lv = 34 + floor * 2;
  const mult = 1.05 + floor * 0.09;
  return {
    id: `endless-${floor}`,
    chapter: 6,
    stageNum: floor,
    name: `混沌无尽试炼 · 第${floor}重天`,
    scene: scenes[idx],
    recommendedLv: lv,
    tacticalTip: '终局试炼：每层词缀递增，灵活切换阵营羁绊与控怒打断策略冲击更高层数！',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: lv, hpMult: mult * 0.92, atkMult: mult * 0.88 },
      { deityId: bosses[idx], slot: 4, level: lv + 1, hpMult: mult, atkMult: mult * 0.95, isBoss: true },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: lv, hpMult: mult * 0.92, atkMult: mult * 0.88 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: lv, hpMult: mult * 0.85, atkMult: mult * 0.85 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: lv, hpMult: mult * 0.88, atkMult: mult * 0.86 },
    ],
    rewards: {
      gold: 1200 + floor * 180,
      jade: 220 + floor * 35,
      elixir: 800 + floor * 120,
      spiritStone: 14 + floor * 2,
      scroll: 10 + floor,
      firstClearJade: 300 + floor * 50,
      firstClearPack: floor % 2 === 0 ? 'primordial' : 'epic',
    },
  };
}
