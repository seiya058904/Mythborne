import type { SceneId, StageDef } from '../types';
import { endlessCompany } from './endless';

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
    tacticalTip: '单攻优先打前中。前排存活时，后排减伤25%，全体受击时前排还会分担伤害。点敌军可预览招式。切到手动出牌后，向上拖牌即可施放。',
    bossMechanicSummary: '东海夜叉专注攻击前排同列目标，适合演练前排保护与水雷感电反应。',
    enemies: [
      { deityId: 'enemy_yaksha', slot: 3, level: 1, hpMult: 0.78, atkMult: 0.72 },
      { deityId: 'enemy_yaksha', slot: 5, level: 1, hpMult: 0.78, atkMult: 0.72 },
    ],
    rewards: { gold: 440, jade: 70, firstClearJade: 120, firstClearPack: 'bronze' },
  },
  {
    id: '1-2',
    chapter: 1,
    stageNum: 2,
    name: '珊瑚迷阵',
    scene: 'east_sea',
    recommendedLv: 3,
    tacticalTip: '青丘妖狐会为敌军疗伤。杨戬和后羿的专属技可以穿过前排，优先狙击后排辅助。',
    bossMechanicSummary: '后排青丘妖狐拥有高频群疗，优先以穿排招式击破后排。',
    enemies: [
      { deityId: 'enemy_yaksha', slot: 3, level: 3, hpMult: 0.88, atkMult: 0.78 },
      { deityId: 'enemy_yaksha', slot: 4, level: 3, hpMult: 0.88, atkMult: 0.78 },
      { deityId: 'enemy_fox_spirit', slot: 1, level: 3, hpMult: 0.82, atkMult: 0.76 },
    ],
    rewards: { gold: 580, jade: 80, firstClearJade: 140, firstClearTreasurePack: 'postnatal' },
  },
  {
    id: '1-3',
    chapter: 1,
    stageNum: 3,
    name: '龙宫正殿 · 敖丙',
    scene: 'east_sea',
    recommendedLv: 5,
    tacticalTip: '敖丙半血时获得水盾，绝技「覆海惊涛斩」席卷全队。用雷系或破盾技能削盾，金光护体符能抵御群攻。',
    bossMechanicSummary: '敖丙半血时获得水盾并提高攻击，绝技席卷全队。定海镇魂印能减轻这次绝技的直接伤害。',
    enemies: [
      { deityId: 'enemy_yaksha', slot: 3, level: 4, hpMult: 0.85, atkMult: 0.76 },
      { deityId: 'boss_aobing', slot: 4, level: 5, hpMult: 0.92, atkMult: 0.80, isBoss: true, bossPhases: 2 },
      { deityId: 'enemy_fox_spirit', slot: 2, level: 4, hpMult: 0.78, atkMult: 0.74 },
    ],
    rewards: { gold: 910, jade: 130, firstClearJade: 260, firstClearPack: 'epic', firstClearTreasurePack: 'postnatal' },
  },

  // ================= CHAPTER 2: 火焰妖山 =================
  {
    id: '2-1',
    chapter: 2,
    stageNum: 1,
    name: '赤焰山口',
    scene: 'flame_mountain',
    recommendedLv: 7,
    tacticalTip: '水克火，伤害提高25%。先施加潮湿，再用雷系攻击触发水雷感电。',
    bossMechanicSummary: '赤焰妖将攻击附带灼烧持续伤，后排妖狐持续回复。善用水系克火与净化应对。',
    enemies: [
      { deityId: 'enemy_fire_demon', slot: 3, level: 7, hpMult: 0.94, atkMult: 0.84 },
      { deityId: 'enemy_fire_demon', slot: 5, level: 7, hpMult: 0.94, atkMult: 0.84 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 7, hpMult: 0.86, atkMult: 0.80 },
    ],
    rewards: { gold: 790, jade: 90, firstClearJade: 160 },
  },
  {
    id: '2-2',
    chapter: 2,
    stageNum: 2,
    name: '芭蕉熔洞',
    scene: 'flame_mountain',
    recommendedLv: 9,
    tacticalTip: '雷部神卫会锁定后排位置。用奇门截影阵转移单体攻击，或用移形换影调整承伤者。',
    bossMechanicSummary: '敌后排雷部神卫穿透前排锁定后排格位，善用前排护盾与换位护航。',
    enemies: [
      { deityId: 'enemy_fire_demon', slot: 3, level: 9, hpMult: 0.96, atkMult: 0.86 },
      { deityId: 'enemy_fire_demon', slot: 4, level: 9, hpMult: 1.0, atkMult: 0.88 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 9, hpMult: 0.88, atkMult: 0.84 },
      { deityId: 'enemy_fox_spirit', slot: 2, level: 9, hpMult: 0.88, atkMult: 0.82 },
    ],
    rewards: { gold: 935, jade: 100, firstClearJade: 180 },
  },
  {
    id: '2-3',
    chapter: 2,
    stageNum: 3,
    name: '魔山绝顶 · 牛魔王',
    scene: 'flame_mountain',
    recommendedLv: 11,
    tacticalTip: '牛魔王的「混天裂地斩」锁定一列。分散站位，用移形换影避开锁列，或提前放好护法。',
    bossMechanicSummary: '牛魔王绝技锁定人数最多的一列，半血时狂暴加盾。分散站位并善用换位与护法化解。',
    enemies: [
      { deityId: 'enemy_fire_demon', slot: 3, level: 11, hpMult: 1.764, atkMult: 2.262 },
      { deityId: 'boss_niumowang', slot: 4, level: 12, hpMult: 2.289, atkMult: 2.639, isBoss: true, bossPhases: 2 },
      { deityId: 'enemy_fire_demon', slot: 5, level: 11, hpMult: 1.764, atkMult: 2.262 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 11, hpMult: 1.554, atkMult: 2.03 },
    ],
    rewards: { gold: 1360, jade: 170, firstClearJade: 320, firstClearPack: 'epic', firstClearTreasurePack: 'innate' },
  },

  // ================= CHAPTER 3: 南天金阙 =================
  {
    id: '3-1',
    chapter: 3,
    stageNum: 1,
    name: '南天石阶',
    scene: 'heaven_gate',
    recommendedLv: 13,
    tacticalTip: '金甲卫有护盾和嘲讽。先施加灼烧，再用金系攻击触发真火熔甲。穿透攻击可绕过嘲讽。',
    bossMechanicSummary: '双金甲卫前排嘲讽护盾，雷部神卫穿袭后排。以真火熔甲或穿排技能破防。',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: 13, hpMult: 0.98, atkMult: 0.90 },
      { deityId: 'enemy_sky_guard', slot: 5, level: 13, hpMult: 0.98, atkMult: 0.90 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 13, hpMult: 0.94, atkMult: 0.90 },
    ],
    rewards: { gold: 1145, jade: 115, firstClearJade: 190 },
  },
  {
    id: '3-2',
    chapter: 3,
    stageNum: 2,
    name: '凌霄偏殿',
    scene: 'heaven_gate',
    recommendedLv: 15,
    tacticalTip: '同道途灵宝可大幅强化对应神将，装满4件成阵还能在连出专属牌时返还灵力；三系齐备（1-1-1 / 2-1-1）可触发三才共鸣，首轮首张付费牌返还1点灵力。',
    bossMechanicSummary: '双雷卫后排穿袭叠加感电，配青丘妖狐续航，宜优先速破后排。',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 4, level: 15, hpMult: 1.02, atkMult: 0.92 },
      { deityId: 'enemy_thunder_warden', slot: 0, level: 15, hpMult: 0.96, atkMult: 0.92 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 15, hpMult: 0.96, atkMult: 0.92 },
      { deityId: 'enemy_fox_spirit', slot: 1, level: 15, hpMult: 0.92, atkMult: 0.88 },
    ],
    rewards: { gold: 1320, jade: 125, firstClearJade: 210 },
  },
  {
    id: '3-3',
    chapter: 3,
    stageNum: 3,
    name: '南天金阙 · 托塔天王',
    scene: 'heaven_gate',
    recommendedLv: 18,
    tacticalTip: '双雷卫穿袭后排，李靖锁定面板攻击最高者并封法。先破八卦玄甲阵，再用净化保护主力。',
    bossMechanicSummary: '李靖开场布下八卦玄甲阵，半血时获盾增攻，绝技锁定高攻封法。先破敌阵再集中突破。',
    enemyArrayId: 'array_bagua',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: 17, hpMult: 1.098, atkMult: 1.536 },
      { deityId: 'boss_lijing', slot: 4, level: 18, hpMult: 1.3664, atkMult: 1.344, isBoss: true, bossPhases: 2 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 17, hpMult: 1.22, atkMult: 1.9456 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 17, hpMult: 1.22, atkMult: 1.9456 },
    ],
    rewards: { gold: 1825, jade: 210, firstClearJade: 400, firstClearPack: 'primordial', firstClearTreasurePack: 'innate' },
  },

  // ================= CHAPTER 4: 诛仙古阵 =================
  {
    id: '4-1',
    chapter: 4,
    stageNum: 1,
    name: '剑阵外围',
    scene: 'sword_array',
    recommendedLv: 20,
    tacticalTip: '混沌魔灵攻击整列，雷部神卫穿透后排。前排做好护卫，后排带上净化与治疗。',
    bossMechanicSummary: '混沌魔灵纵列削怒破甲，配双雷卫高频感电。注意前排承伤与全队净化。',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: 20, hpMult: 1.02, atkMult: 0.94 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 20, hpMult: 1.0, atkMult: 0.94 },
      { deityId: 'enemy_thunder_warden', slot: 0, level: 20, hpMult: 0.98, atkMult: 0.94 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 20, hpMult: 0.98, atkMult: 0.94 },
    ],
    rewards: { gold: 1640, jade: 140, firstClearJade: 230 },
  },
  {
    id: '4-2',
    chapter: 4,
    stageNum: 2,
    name: '戮仙雷台',
    scene: 'sword_array',
    recommendedLv: 22,
    tacticalTip: '雷部神卫藏在两只青丘妖狐之间。用后排狙击压制治疗，准备护盾化解雷击。',
    bossMechanicSummary: '双青丘妖狐高频续航护持雷部神卫，优先穿排集火断疗。',
    enemies: [
      { deityId: 'enemy_chaos_fiend', slot: 3, level: 22, hpMult: 1.04, atkMult: 1.04 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 22, hpMult: 1.04, atkMult: 1.04 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 22, hpMult: 0.96, atkMult: 0.92 },
      { deityId: 'enemy_fox_spirit', slot: 2, level: 22, hpMult: 0.96, atkMult: 0.92 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 22, hpMult: 1.00, atkMult: 1.60 },
    ],
    rewards: { gold: 1850, jade: 155, firstClearJade: 260 },
  },
  {
    id: '4-3',
    chapter: 4,
    stageNum: 3,
    name: '诛仙古阵 · 闻仲太师',
    scene: 'sword_array',
    recommendedLv: 25,
    tacticalTip: '闻仲半血时会展开九霄天雷煞阵。留住哪吒、通天、盘古等破阵专属牌，或破阵玄光锥、番天印，待阵成后一举击破。',
    bossMechanicSummary: '闻仲半血时获盾增攻并展开天雷煞阵。用金光护体符或定海镇魂印反制全屏落雷。',
    enemies: [
      { deityId: 'enemy_sky_guard', slot: 3, level: 24, hpMult: 1.8176, atkMult: 1.7424 },
      { deityId: 'boss_wenzhong', slot: 4, level: 25, hpMult: 2.368, atkMult: 2.0064, isBoss: true, bossPhases: 2 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 24, hpMult: 1.8176, atkMult: 1.7424 },
      { deityId: 'enemy_thunder_warden', slot: 0, level: 24, hpMult: 1.6128, atkMult: 1.6368 },
      { deityId: 'enemy_fox_spirit', slot: 2, level: 24, hpMult: 1.5872, atkMult: 1.584 },
    ],
    rewards: { gold: 2510, jade: 250, firstClearJade: 480, firstClearPack: 'primordial', firstClearTreasurePack: 'chaos_vault' },
  },

  // ================= CHAPTER 5: 混沌太虚 =================
  {
    id: '5-1',
    chapter: 5,
    stageNum: 1,
    name: '太虚裂隙',
    scene: 'primordial_chaos',
    recommendedLv: 28,
    tacticalTip: '三名魔灵的列攻会削减怒气。分散站位，用天鼓催征或定海珠补充怒气。',
    bossMechanicSummary: '三魔灵纵列削怒破甲，演练玄道净化与反制阵型。',
    enemies: [
      { deityId: 'enemy_chaos_fiend', slot: 3, level: 28, hpMult: 1.06, atkMult: 0.98 },
      { deityId: 'enemy_chaos_fiend', slot: 4, level: 28, hpMult: 1.10, atkMult: 1.0 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 28, hpMult: 1.06, atkMult: 0.98 },
      { deityId: 'enemy_thunder_warden', slot: 1, level: 28, hpMult: 1.02, atkMult: 0.96 },
    ],
    rewards: { gold: 2370, jade: 190, firstClearJade: 300 },
  },
  {
    id: '5-2',
    chapter: 5,
    stageNum: 2,
    name: '黑莲魔殿',
    scene: 'primordial_chaos',
    recommendedLv: 30,
    tacticalTip: '魔祖前哨五军齐发。出阵前检查前后排站位、灵宝共鸣、秘卷搭配与神将修行等级。',
    bossMechanicSummary: '魔祖五军前哨齐发，兼具前排盾嘲、纵列削怒与后排群疗穿袭。',
    enemies: [
      { deityId: 'enemy_fire_demon', slot: 3, level: 30, hpMult: 1.08, atkMult: 0.98 },
      { deityId: 'enemy_sky_guard', slot: 4, level: 30, hpMult: 1.12, atkMult: 0.98 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 30, hpMult: 1.08, atkMult: 0.98 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 30, hpMult: 1.02, atkMult: 0.96 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 30, hpMult: 1.04, atkMult: 0.96 },
    ],
    rewards: { gold: 2750, jade: 210, firstClearJade: 340 },
  },
  {
    id: '5-3',
    chapter: 5,
    stageNum: 3,
    name: '混沌终战 · 罗睺魔祖',
    scene: 'primordial_chaos',
    recommendedLv: 33,
    tacticalTip: '罗睺半血时展开太古混沌魔阵。准备破阵牌，用金光护体符或定海镇魂印抵御「十二品灭世黑莲」。',
    bossMechanicSummary: '罗睺半血时获盾增攻并展开太古混沌魔阵，绝技施加全体破甲与灼烧。',
    enemies: [
      { deityId: 'enemy_chaos_fiend', slot: 3, level: 32, hpMult: 1.836, atkMult: 1.728 },
      { deityId: 'boss_luohou', slot: 4, level: 33, hpMult: 2.457, atkMult: 1.971, isBoss: true, bossPhases: 2 },
      { deityId: 'enemy_chaos_fiend', slot: 5, level: 32, hpMult: 1.836, atkMult: 1.728 },
      { deityId: 'enemy_fox_spirit', slot: 0, level: 32, hpMult: 1.647, atkMult: 1.593 },
      { deityId: 'enemy_thunder_warden', slot: 2, level: 32, hpMult: 1.647, atkMult: 1.593 },
    ],
    rewards: { gold: 4160, jade: 420, firstClearJade: 800, firstClearPack: 'primordial', firstClearTreasurePack: 'chaos_vault' },
  },
];

export function buildEndlessStage(floor: number): StageDef {
  const scenes: SceneId[] = ['east_sea', 'flame_mountain', 'heaven_gate', 'sword_array', 'primordial_chaos'];
  const bosses = ['boss_aobing', 'boss_niumowang', 'boss_lijing', 'boss_wenzhong', 'boss_luohou'];
  const arrays = ['array_bagua', 'array_zhuxian', 'array_liangyi', 'array_wuxing', 'array_jiuqu'];
  const idx = (floor - 1) % 5;
  const lv = 34 + floor * 2;
  const mult = 1.05 + floor * 0.085;
  const band = endlessCompany(floor, bosses[idx], lv, mult);
  // Keep level and attack pressure. Only the second factor of HP growth tapers.
  if (floor > 60) {
    const extra = floor - 60;
    const vitality = 6.15 + .085 * extra / (1 + extra / 45);
    for (const unit of band.enemies) unit.hpMult = (unit.hpMult ?? 1) * vitality / mult;
  }
  return {
    id: `endless-${floor}`,
    chapter: 6,
    stageNum: floor,
    name: `混沌无尽试炼 · 第${floor}重天`,
    scene: scenes[idx],
    recommendedLv: lv,
    tacticalTip: `${band.name} · ${band.note}`,
    bossMechanicSummary: `${band.enemies.length}人携阵出战，首领半血变招。前中优先承伤，前排存活时后排减伤25%。双方每人每轮反伤最多承受自身气血上限的15%，至少留1点血。第6轮起，随从治疗和护盾每轮衰减11%，最低保留34%。`,
    enemyArrayId: arrays[idx],
    enemies: band.enemies,
    rewards: {
      gold: 2855 + floor * 395,
      jade: 240 + floor * 35,
      firstClearJade: 320 + floor * 50,
      firstClearPack: floor % 2 === 0 ? 'primordial' : 'epic',
      firstClearTreasurePack: floor % 2 === 1 ? 'chaos_vault' : 'innate',
    },
  };
}
