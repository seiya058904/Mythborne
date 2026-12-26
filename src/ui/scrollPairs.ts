// One note per pairing. From either scroll, the player can inspect the partner.
// These describe play order, never a hidden modifier to power.
const PAIRS = [
  ['art_spirit_breath', 'art_battle_drum', '灵力见底时调息，正好够击鼓。等多人接近满怒，争取一轮连发绝技。'],
  ['art_spirit_breath', 'array_jiuqu', '留 1 点灵力，调息后布黄河阵。压低敌方攻防，轮末再削怒。'],
  ['art_shift_formation', 'art_aegis_bell', '换位让伤员带盾避开锁位攻击，再用噬血诀让他出手回血。锁将攻击仍会追踪。'],
  ['art_shift_formation', 'guard_qimen', '攻击锁定位置就先换开。若锁定后排神将，伏下奇门，让前排截击。'],
  ['art_aegis_bell', 'array_liangyi', '出手靠噬血诀回血，轮末由两仪阵补足气血。阵法多出的治疗还能转成护盾。'],
  ['art_golden_elixir', 'guard_tishen', '先让草人挡下致命伤。若队友撑到下轮，用还魂丹拉回全队气血。'],
  ['art_golden_elixir', 'guard_qingxin', '还魂丹救急。对方还有后手时，再伏玉镜，防住新一轮减益。'],
  ['art_break_array', 'art_weak_curse', '先落魂降防，再以玄光锥直取阵眼。趁反噬追击，别给对手重整的机会。'],
  ['art_break_array', 'guard_dinghai', '玄光锥成功破阵后，反噬会削怒。再伏定海印打断绝技，对首领改为减伤。'],
  ['art_battle_drum', 'array_wuxing', '先开五行阵蓄怒，快到满怒时再击鼓，让连携后的绝技也吃到增攻。'],
  ['art_weak_curse', 'guard_jinguang', '遇上敌方范围技，先用落魂咒降低敌方攻击，再用金光符为全队挡伤。'],
  ['art_divine_focus', 'array_zhuxian', '用兵主加持提高暴击率。神将招式暴击时，剑阵追击存活目标，每轮至多 6 次。'],
  ['art_divine_focus', 'array_wuxing', '先挂潮湿或灼烧。兵主加持提高攻击和暴击，配合五行阵，触发元素反应时全队回怒。'],
  ['array_bagua', 'guard_qimen', '奇门让前排代受后排的单体攻击。玄甲阵再为全队减伤，受伤后还能反弹。'],
  ['array_bagua', 'guard_tishen', '阵眼气血见底时伏下草人，防止阵眼倒下，让全队继续享受减伤。'],
  ['array_liangyi', 'guard_jinguang', '金光符先挡敌方范围技，两仪阵轮末补回气血，多出的治疗转为护盾。'],
  ['array_jiuqu', 'guard_dinghai', '黄河阵拖慢敌人积怒。仍有敌人要放绝技，再交定海印。'],
  ['array_zhuxian', 'guard_qingxin', '剑阵怕阵眼受控。先看敌方意图，遇到减益便伏下玉镜，给阵眼留出手的机会。'],
] as const;

export function scrollPairs(id: string) {
  return PAIRS.flatMap(([a, b, note]) => a === id || b === id ? [{ id: a === id ? b : a, note }] : []);
}
