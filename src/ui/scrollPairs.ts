// One note per pairing. From either scroll, the player can inspect the partner.
// These describe play order, never a hidden modifier to power.
const PAIRS = [
  ['art_spirit_breath', 'art_battle_drum', '灵力见底时调息，正好够击鼓。等多人接近满怒，争取一轮连发绝技。'],
  ['art_spirit_breath', 'array_jiuqu', '手里留 1 点灵力，调息再布黄河阵。压住敌阵速度，抢在敌人之前出手。'],
  ['art_shift_formation', 'art_aegis_bell', '先换位，再让新前排吃到减伤。遇上锁定神将的追击，靠双层护盾硬接。'],
  ['art_shift_formation', 'guard_qimen', '攻击锁定位置就先换开。若锁定后排神将，伏下奇门，让前排截击。'],
  ['art_aegis_bell', 'array_liangyi', '两仪阵下一轮才开始叠盾。开阵当轮先用玄光护住全队。'],
  ['art_golden_elixir', 'guard_tishen', '先让草人挡下致命伤。若队友撑到下轮，用还魂丹拉回全队气血。'],
  ['art_golden_elixir', 'guard_qingxin', '还魂丹救急。对方还有后手时，再伏玉镜，防住新一轮减益。'],
  ['art_break_array', 'art_weak_curse', '先落魂降防，再以玄光锥直取阵眼。趁反噬追击，别给对手重整的机会。'],
  ['art_break_array', 'guard_dinghai', '敌人要放绝技时，破阵后伏下定海印。对首领可削弱绝技，接着趁破甲反攻。'],
  ['art_battle_drum', 'array_wuxing', '先开五行阵蓄怒，快到满怒时再击鼓，让连携后的绝技也吃到增攻。'],
  ['art_weak_curse', 'guard_jinguang', '遇上敌方范围技，先用落魂咒压低攻势，再用金光符挡伤反震。'],
  ['art_divine_focus', 'array_zhuxian', '让面板攻击最高的仙法神将担任阵眼。加持与阵眼落在同一人身上，暴击就能追剑。'],
  ['art_divine_focus', 'array_wuxing', '两卷都看面板攻击。让主攻手坐镇阵眼，借加持打出五行连携。'],
  ['array_bagua', 'guard_qimen', '玄甲阵护住前排，奇门再替后排拦下单体攻击。适合面对绕过前排的刺客。'],
  ['array_bagua', 'guard_tishen', '阵眼嘲讽时最怕被围攻。先伏草人保命，避免阵眼倒下引发反噬。'],
  ['array_liangyi', 'guard_jinguang', '两仪阵逐轮积盾，金光符专等敌方范围技。两者配合，后排也能扛住爆发。'],
  ['array_jiuqu', 'guard_dinghai', '黄河阵拖慢敌人积怒。仍有敌人要放绝技，再交定海印。'],
  ['array_zhuxian', 'guard_qingxin', '剑阵怕阵眼受控。先看敌方意图，遇到减益便伏下玉镜，给阵眼留出手的机会。'],
] as const;

export function scrollPairs(id: string) {
  return PAIRS.flatMap(([a, b, note]) => a === id || b === id ? [{ id: a === id ? b : a, note }] : []);
}
