import type { StatusEffect, StatusKind } from '../types';

// One icon per stat. Each caster owns one contribution with its own expiry.
// The uncapped amounts survive so an expiring source cannot erase another.
const additive = new Set<string>(['atk_up','atk_down','def_up','def_down','crit_up',
  'spd_up','spd_down','weak_spot','regen','thorns','lifesteal']);
export const LIMITS = { def_up:.80, def_down:.85, atk_down:.65, spd_down:.60, weak_spot:1.50, crit_up:1 };
export function additiveStatus(kind:StatusKind) { return additive.has(kind); }

function total(st:StatusEffect, parts:NonNullable<StatusEffect['sources']>) {
  st.sources=parts;
  let value=0, turns=0, largest=-1;
  for(const part of parts){
    if(part.value>=largest){largest=part.value;st.sourceId=part.sourceId;}
    value+=part.value;
    turns=Math.max(turns,part.turns);
  }
  st.turns=turns;
  const limit=(LIMITS as Partial<Record<StatusKind,number>>)[st.kind];
  st.value=limit==null?value:Math.min(value,limit);
}

export function grantStat(st:StatusEffect, sourceId:string, value:number, turns:number) {
  const old=st.sources??[{sourceId:st.sourceId,value:st.value,turns:st.turns}];
  const prior=old.find(part=>part.sourceId===sourceId);
  const next={sourceId,value:Math.max(value,prior?.value??0),turns:Math.max(turns,prior?.turns??0)};
  total(st,prior ? old.map(part=>part===prior?next:part) : [...old,next]);
}

export function ageStat(st:StatusEffect) {
  if(st.kind==='shield' && st.shares){
    const portions=st.shares.map(p=>({...p,turns:(p.turns??st.turns)-1})).filter(p=>p.turns>0);
    st.shares=portions;
    st.value=portions.reduce((sum,p)=>sum+p.amount,0);
    st.turns=Math.max(0,...portions.map(p=>p.turns));
    return;
  }
  if(!st.sources){if(st.kind!=='heartlink')st.turns--;return;}
  total(st,st.sources.filter(part=>part.turns>1).map(part=>({...part,turns:part.turns-1})));
}

// The HUD and the combat rules must agree on what a cleanse or purge can
// remove. Persistent bonds and permanent creation stacks are neither.
export function isDebuff(kind: StatusKind) {
  return kind === 'burn' || kind === 'shock' || kind === 'wet' ||
    kind === 'stun' || kind === 'seal' || kind === 'atk_down' ||
    kind === 'def_down' || kind === 'spd_down' || kind === 'weak_spot' ||
    kind === 'sword_mark' || kind === 'duel' || kind === 'kindling' || kind === 'penance';
}

export function isBuff(kind: StatusKind) {
  return kind === 'lifesteal' || kind === 'debuff_immunity' ||
    kind === 'shield' || kind === 'atk_up' || kind === 'def_up' ||
    kind === 'spd_up' || kind === 'crit_up' || kind === 'undying' ||
    kind === 'thorns' || kind === 'taunt' || kind === 'regen' ||
    kind === 'reserve' || kind === 'tailwind' || kind === 'sutra';
}
