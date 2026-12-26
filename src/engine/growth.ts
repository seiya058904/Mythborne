import { trialStatus } from './trials';
import { getSkillMultiplier, REALM_NAMES } from '../data/deities';
import { getTreasureActiveMultiplier, getTreasurePassiveValue, TREASURES } from '../data/treasures';
import type { OwnedDeity, OwnedTreasure, SaveSlotData } from '../types';
import { deityPower, formationPower, treasurePower } from './power';
import type { Collection } from './loadout';
import { advanceGrowth, computeDeityStats, growthCap, growthCost, growthRank, growthTotalCost, type GrowthKind } from './progression';

/** Every level on a path has one price. A quote can describe an unattainable
 * destination, but only the live, independently repriced purchase can change it. */
export interface GrowthOption {
  kind: GrowthKind;
  id: string;
  level: number;
  target: number;
  cap: number;
  reachable: number;
  cost: number;
  shortfall: number;
  milestone: number;
  major: boolean;
  title: string;
  rewards: string[];
  gains: Gain[];
  party: { before:number; after:number };
}
export interface Gain {
  label: string;
  before: number;
  after: number;
  percent?: boolean;
}

export function growthPath(kind: GrowthKind) {
  return kind==='deity' ? [10,20,30,40,50] : [5,10,15,20];
}

function availableGold(s: SaveSlotData): number {
  return Number.isSafeInteger(s.gold) && s.gold >= 0 ? s.gold : 0;
}

function range(s:SaveSlotData,kind:GrowthKind,id:string,level:number) {
  let reachable=level,remaining=availableGold(s);
  const cap=growthCap(kind);
  while(reachable<cap) {
    const cost=growthCost(kind,reachable,id);
    if (cost<=0||cost>remaining) break;
    remaining-=cost;
    reachable++;
  }
  const milestone=growthPath(kind).find(n=>n>level)??cap;
  return {reachable,cap,milestone};
}

export function availableGrowth(s: SaveSlotData, kind: Collection, id: string): string[] {
  if(kind==='scroll')return [];
  const item=(kind==='deity'?s.roster:s.treasures)[id];
  if(!item)return [];
  const trial=kind==='deity' && trialStatus(s,id);
  const options=trial && trial.state==='ready'?['证道']:[];
  const {reachable,milestone}=range(s,kind,id,item.level);
  if(reachable>item.level) {
    if(reachable>=milestone)options.push(kind==='deity'?'突破':'进阶');
    else options.push(kind==='deity'?'修行':'强化');
  }
  return options;
}

function deityGains(a: OwnedDeity, b: OwnedDeity): Gain[] {
  const old = {power:deityPower(a).total,...computeDeityStats(a)}, next = {power:deityPower(b).total,...computeDeityStats(b)};
  const labels = { power: '战力', hp: '气血', atk: '攻击', def: '防御', spd: '速度', crit: '暴击', critDmg: '暴伤' };
  const gains: Gain[] = (Object.keys(labels) as Array<keyof typeof labels>).map(k => ({
    label: labels[k], before: old[k], after: next[k], percent: k === 'crit' || k === 'critDmg',
  }));
  gains.push({ label: '道法倍率', before: getSkillMultiplier(a.skillLv), after: getSkillMultiplier(b.skillLv), percent: true });
  return gains;
}

function treasureGains(a: OwnedTreasure, b: OwnedTreasure): Gain[] {
  const def = TREASURES[a.id];
  const gains: Gain[] = [
    { label: '战力', before: treasurePower(a).total, after: treasurePower(b).total },
    { label: '被动', before: getTreasurePassiveValue(def, a.level, a.refine),
      after: getTreasurePassiveValue(def, b.level, b.refine), percent: true },
  ];
  if (def.active.power || def.active.healMaxHpRatio || def.active.shieldMaxHpRatio) {
    gains.push({ label: '主动倍率', before: getTreasureActiveMultiplier(a.level, a.refine),
      after: getTreasureActiveMultiplier(b.level, b.refine), percent: true });
  }
  return gains;
}

export function forecastGrowth(s:SaveSlotData,kind:Collection,id:string,chosen=0):GrowthOption|null {
  if (kind==='scroll') return null;
  const original=(kind==='deity'?s.roster:s.treasures)[id];
  if (!original) return null;
  const {level}=original;
  const {reachable,cap,milestone}=range(s,kind,id,level);
  const target=Math.max(Math.min(cap,level+1),Math.min(cap,Number.isSafeInteger(chosen)?chosen:level+1));
  const cost=growthTotalCost(kind,id,level,target);
  const base={kind,id,level,target,cap,reachable,milestone,cost,shortfall:Math.max(0,cost-availableGold(s))};
  const before=formationPower(s).total;
  if(level>=cap) return {...base,party:{before,after:before},title:'圆满',major:false,rewards:[],gains:[]};
  const draft={...s,gold:cost};
  if(kind==='deity') draft.roster={...s.roster,[id]:{...s.roster[id]}};
  else draft.treasures={...s.treasures,[id]:{...s.treasures[id]}};
  if(!advanceGrowth(draft,kind,id,target-level))return null;
  const rewards:string[]=[];
  if(kind==='deity'){
    const a=s.roster[id],b=draft.roster[id];
    if (b.realm>a.realm) rewards.push(REALM_NAMES[b.realm]);
    if (b.stars>a.stars) rewards.push(`${b.stars} 星`);
    if (b.skillLv>a.skillLv) rewards.push(`道法 ${b.skillLv} 级`);
  } else if(draft.treasures[id].refine>s.treasures[id].refine) {
    rewards.push(`${draft.treasures[id].refine} 阶`);
  }
  if(target===cap)rewards.push('圆满');
  const major=target>=milestone;
  const title=kind==='deity'?(major?'突破':'修行'):(major?'进阶':'强化');
  const gains=(kind==='deity'?deityGains(s.roster[id],draft.roster[id]):treasureGains(s.treasures[id],draft.treasures[id]))
    .filter(g=>g.before!==g.after);
  return {...base,title,rewards,major,gains,party:{before,after:formationPower(draft).total}};
}

/** Reject stale buttons including a second click delivered to an old element. */
export function purchaseGrowth(s:SaveSlotData,quote:GrowthOption) {
  const {kind,id,level,target}=quote;
  const current=forecastGrowth(s,kind,id,target);
  if (!current || current.level!==level || current.target!==target || current.cost!==quote.cost || current.shortfall) return false;
  return advanceGrowth(s,kind,id,target-level);
}

export function milestoneLabel(kind:GrowthKind,level:number) {
  const rank=growthRank(kind,level);
  if(kind==='treasure') return `${rank} 阶`;
  return level===growthCap(kind)?'圆满':REALM_NAMES[rank-1];
}
