import type { ActiveSynergy, BondId, FactionId } from '../types';

// Percentages are shared by the simulation and the formation preview.
export const BOND = {
  sanqing: 30, overflow: 90, pursuit: 90, ignition: 50, guard: 10, finish: 25,
  zixiaoRage: 15, daomoCrit: 10,
} as const;

export const BONDS: readonly Omit<ActiveSynergy, 'count' | 'tier'>[] = [
  { id:'sanqing', rank:'SSS', name:'三清同道', members:['tongtian','yuanshi','laojun'],
    bonusText:`三清各自的攻击、防御和气血上限提高 ${BOND.sanqing}%。` },
  { id:'zixiao', rank:'SSS', name:'紫霄传道', members:['hongjun','tongtian','yuanshi','laojun'],
    bonusText:`开战时，鸿钧与三清各获得 ${BOND.zixiaoRage} 点怒气。` },
  { id:'daomo', rank:'SS', name:'道魔之争', members:['hongjun','luohou'],
    bonusText:`鸿钧与罗睺的暴击率各提高 ${BOND.daomoCrit}%。` },
  { id:'creation', rank:'SS', name:'开天补天', members:['pangu','nuwa'],
    bonusText:`女娲治疗任意队友时，溢出量的 ${BOND.overflow}% 转为盘古的护盾，持续 2 轮。` },
  { id:'rivals', rank:'SS', name:'花果山斗法', members:['sun_wukong','yang_jian'],
    bonusText:`悟空或杨戬出招后，搭档追击本招命中后仍存活的首个敌人，造成自身攻击 ${BOND.pursuit}% 的伤害。每人每轮限 1 次，眩晕时无法追击。` },
  { id:'flame', rank:'S', name:'火焰山一家', members:['niu_mowang','tieshan','hong_haier'],
    bonusText:`铁扇的借风多点燃 1 名敌人，红孩儿的火引引爆伤害提高 ${BOND.ignition}%。` },
  { id:'pilgrimage', rank:'A', name:'西行师徒', members:['tang_sanzang','sun_wukong','zhu_bajie','sha_wujing'],
    bonusText:`师徒四人受到的直伤降低 ${BOND.guard}%。悟空对气血不超过一半的敌人直伤提高 ${BOND.finish}%。` },
];

type Formation = readonly (string | null)[];

export function bondProgress(ids: Formation): ActiveSynergy[] {
  return BONDS.map(b => {
    const count = b.members.filter(id => ids.includes(id)).length;
    return { ...b, count, tier: count === b.members.length ? 1 : 0 };
  });
}

export function computeSynergies(ids: Formation): ActiveSynergy[] {
  return bondProgress(ids).filter(b => b.tier);
}

// Keep the public experiment helper. Old faction IDs no longer grant any tier.
export function getSynergyTier(syns: readonly ActiveSynergy[], id: BondId | FactionId): 0 | 1 | 2 {
  return syns.find(b => b.id === id)?.tier ?? 0;
}

export function hasBond(syns: readonly ActiveSynergy[], id: BondId, member?: string) {
  return syns.some(b => b.id === id && b.tier && (!member || b.members.includes(member)));
}

// The exact same rounding feeds array-anchor previews and battle creation.
export function bondStats<T extends {atk:number; def:number; hp:number; crit?:number}>(syns: readonly ActiveSynergy[], id: string, base: T): T {
  if (base.crit != null && hasBond(syns, 'daomo', id))
    return { ...base, crit:Math.min(1,base.crit + BOND.daomoCrit / 100) };
  if (!hasBond(syns, 'sanqing', id)) return base;
  const scale = (x: number) => Math.round(x * (1 + BOND.sanqing / 100));
  return { ...base, atk:scale(base.atk), def:scale(base.def), hp:scale(base.hp) };
}

// Value only the additional benefit for the actual recipients. Innate skill
// combinations, formations and relic synergies have their own ledger entries.
export function characterBondPower(heroes: string[], bodies: ReadonlyMap<string, number>, disabledBond?:string) {
  const body = (id: string) => bodies.get(id) ?? 0;
  return computeSynergies(heroes).filter(b=>b.id!==disabledBond).map(b => {
    const sum = b.members.reduce((n, id) => n + body(id), 0);
    function estimate(id: BondId) {
      switch (id) {
        case 'sanqing': return sum * .84 * BOND.sanqing / 100;
        case 'zixiao': return sum * .20 * BOND.zixiaoRage / 100;
        case 'daomo': return sum * .50 * BOND.daomoCrit / 100;
        case 'creation': return Math.min(body('nuwa'), body('pangu')) * .16;
        case 'rivals': return sum * .13;
        case 'flame': return body('hong_haier') * .17 + body('tieshan') * .04;
        case 'pilgrimage': return sum * .035 + body('sun_wukong') * .085;
      }
    }
    return { name:b.name, score:Math.round(estimate(b.id)) };
  });
}
