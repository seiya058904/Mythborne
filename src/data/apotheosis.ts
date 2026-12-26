import { DEITIES, RARITY_INFO } from './deities';
import type { Rarity } from '../types';

export type DeityFinish = 'standard' | 'gilt' | 'iridescent' | 'primordial';

export interface PathOfStars {
  title: string;
  gift: string;
  ordeal: string;
  rank: 'gold' | 'prism' | 'origin' | 'legend';
}

function path(title: string, gift: string, ordeal: string, rank: PathOfStars['rank'] = 'prism'): PathOfStars {
  return { title, gift, ordeal, rank };
}

// Birth quality is a summon attribute. A new form belongs to the owned character.
export const ASCENSIONS: Record<string, PathOfStars> = {
  xifang: path('极乐双尊', '莲开净土，净衣护众', '七宝莲池', 'origin'),
  donghuang: path('太古妖皇', '混沌钟鸣，反震回怒', '十日归一'),
  yuhuang: path('昊天上帝', '天条敕令，全队蓄势', '凌霄问道'),
  kunpeng: path('九天鹏祖', '扶摇避袭，双翼追击', '北冥化鹏'),
  hongjun: path('天道化身', '以身合道，满层穿盾', '紫霄合道', 'origin'),
  luohou: path('无相魔祖', '满血重生，魔威再涨', '黑莲再开', 'origin'),
  sun_wukong: path('斗战胜佛', '燃命叠痕，三棒追击', '踏碎凌霄', 'legend'),
  yang_jian: path('二郎显圣', '穿甲猎杀，专破护盾', '天眼照魔', 'legend'),
  nezha: path('莲华法身', '免疫灼烧，暴击加速', '莲火焚海', 'legend'),
  pangu: path('万象之祖', '开天巨盾，持盾抗控', '清浊初分', 'origin'),
  nuwa: path('大地之母', '灵契护主，造化续命', '五色补天', 'origin'),
  fuxi: path('太昊天皇', '八卦护阵，卜算破绽', '河图逆命'),
  laojun: path('大道天尊', '首牌增威，免疫封法', '炉炼真铅', 'origin'),
  yuanshi: path('万炁之宗', '全军聚怒，雷荡增益', '玉虚劈暗', 'origin'),
  tongtian: path('万仙之主', '叠印引爆，剑伤穿防', '万仙归阵', 'origin'),
  xingtian: path('不灭战魂', '愈伤愈勇，挥戚还击', '常羊断岳'),
  hou_yi: path('落日神君', '后排神射，三箭贯日', '九日当空'),
  baize: path('万妖图主', '看破命门，全军乘隙', '百妖夜行'),
  yunxiao: path('九曲河主', '削怒封仙，金斗护弱', '黄河倒悬'),
  hong_haier: path('善财童子', '遍地真火，余烬回怒', '心火化莲'),
  tieshan: path('太阴风后', '阴风滞敌，夺取先机', '芭蕉止焰'),
  zhao_gongming: path('玄坛武神', '连战聚财，全军增攻', '四海定波'),
  guanyin: path('白衣大士', '余疗成盾，净化回怒', '南海渡厄'),
  niu_mowang: path('大力白牛', '混铁破阵，横扫前排', '平天覆岳'),
  wen_zhong: path('九天雷祖', '双鞭引电，雷部齐攻', '九天应元'),
  tang_sanzang: path('旃檀功德佛', '清心护众，紧箍止战', '西行问心'),
  ao_bing: path('华盖星君', '龙鳞护列，寒潮布雨', '海眼擎天', 'gold'),
  jiang_ziya: path('太公望', '鸣旗抢先，出牌聚怒', '岐山点将', 'gold'),
  leizhenzi: path('风雷天翼', '电弧传导，遇水连雷', '风雷破关', 'gold'),
  shen_gongbao: path('北海镇水', '留步减攻，扰乱出手', '北海沉劫', 'gold'),
  zhu_bajie: path('净坛使者', '前排反震，蓄怒筑堤', '天河倒卷', 'gold'),
  sha_wujing: path('金身罗汉', '逐轮净身，凝盾护阵', '流沙渡魂', 'gold'),
};

export interface DeityAspect {
  artId: string;
  title: string;
  rarity: Rarity;
  finish: DeityFinish;
  tier: string;
  color: string;
}

export function deityAspect(id: string, awakened = false): DeityAspect {
  const d = DEITIES[id];
  const v = awakened && ASCENSIONS[id];
  if (!v) {
    const info = RARITY_INFO[d.rarity];
    return { title: d.title, artId: d.artId, rarity: d.rarity, tier: info.name, color: info.color, finish: 'standard' };
  }
  const glow = { title: v.title, artId: d.artId + '_awakened' };
  if (v.rank === 'gold') return { ...glow, rarity: 3, tier: '神品', color: RARITY_INFO[3].color, finish: 'gilt' };
  if (v.rank === 'origin') return { ...glow, rarity: 4, tier: '太初', color: '#ff8269', finish: 'primordial' };
  return { ...glow, rarity: 4, tier: '天曜', color: '#8ef4e6', finish: 'iridescent' };
}
