import type { GrowthOption } from '../engine/growth';

/** A visual receipt only. Never resubmit this as a purchase. */
export type GrowthRun = Pick<GrowthOption,
  'kind'|'id'|'level'|'target'|'title'|'major'|'rewards'|'party'|'gains'
> & { count:number };

/** Merge by attribute, including gains only present on a breakthrough.
 * The caller also checks time and whether the same counter is on screen. */
export function joinGrowth(q:GrowthOption,prev?:GrowthRun):GrowthRun {
  const {kind,id,level,target,title,major,rewards,party,gains}=q;
  if(!prev||prev.kind!==kind||prev.id!==id||prev.target!==level||prev.party.after!==party.before) {
    return {kind,id,level,target,title,major,rewards,party,gains,count:1};
  }
  const rows=new Map(prev.gains.map(g=>[g.label,g]));
  for(const g of gains) {
    const first=rows.get(g.label);
    rows.set(g.label,first?{...g,before:first.before}:g);
  }
  const badge=major||!prev.major?q:prev;
  return {
    kind,id,level:prev.level,target,count:prev.count+1,
    title:badge.title,major:badge.major,rewards:badge.rewards,
    party:{before:prev.party.before,after:party.after},gains:[...rows.values()],
  };
}
