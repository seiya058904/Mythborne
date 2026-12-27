import { DEITIES, getSkillMultiplier, WUKONG } from '../data/deities';
import type { BattleEvent, BattleState, BattleUnit, SkillPulse, SkillSpec, StatusEffect, StatusKind } from '../types';

function targetReachWeight(target: string): number {
  if (target === 'all_enemies') return 1.42;
  if (target === 'enemy_row') return 1.24;
  if (target === 'enemy_col') return 1.14;
  return 1.0;
}

// A shared valuation of actual focused pressure for choosing a beneficiary.
// No displayed power, random rolls, temporary buffs or enemy information.
export function corePressure(id:string, atk:number, crit:number, critDmg:number, skillLv:number, rating?:(skill:SkillSpec)=>SkillSpec) {
  const def=DEITIES[id];
  const basic=rating ? rating(def.basic) : def.basic;
  const ultimate=rating ? rating(def.ultimate) : def.ultimate;
  const exclusive=rating ? rating(def.exclusive.skill) : def.exclusive.skill;
  const peak=Math.max(ultimate.power,exclusive.power);
  const reach=.55*targetReachWeight(ultimate.target)+.45*targetReachWeight(exclusive.target);
  return atk * getSkillMultiplier(skillLv) * (1+crit*(critDmg-1)) *
    (.45*basic.power+.55*peak) * reach * (1+Number(!!ultimate.ignoreShield)*.07);
}

export const LINK = {bonus:.09, max:3, threshold:.35, rescue:.18, healthy:.70, rage:12, release:.60, rescueRage:35};
export const DUEL = {bonus:.42, defPen:.30, max:5, price:WUKONG.burnPct/100};
/** The third mark opens the guard for subsequent hits, never for the hit that applied it. */
export function duelPenetration(stacks: number) {
  return stacks >= 3 ? .80 : stacks * DUEL.defPen;
}
export const RESERVE = {bonus:.08, max:3};

// Repeatable sources only. One-off guardian shields are too hand-dependent
// to assume when estimating the value of a counter-based loadout.
export function suppliesShields(id: string, awakened = false): boolean {
  const hero = DEITIES[id];
  if (!hero) return false;
  if (id === 'sha_wujing' || id === 'ao_bing' || id === 'guanyin') return true;
  if (awakened && (id === 'sun_wukong' || id === 'nezha')) return true;
  return [hero.basic, hero.ultimate, hero.exclusive.skill].some(s => !!(s.shieldRatio || s.selfShieldMaxHpRatio));
}

// A projection only evaluates the resulting state. Keep live queues as ordinary
// arrays and discard projected events before they can retain presentation data.
export const forecastEvents: BattleEvent[] = new class extends Array<BattleEvent> {
  override push() { return 0; }
}();
Object.freeze(forecastEvents);

export function statusFrame(target: BattleUnit, events: BattleEvent[], kind: StatusKind, label = '', applied = false,
  pulse?: SkillPulse, hpAfter?: number) {
  if (events === forecastEvents) return;
  events.push({
    type:'status', targetUid:target.uid, kind, label, applied, pulse, hpAfter,
    statusesAfter:target.statuses.map(s=>({...s})), creationStacksAfter:target.creationStacks, maxHpAfter:target.maxHp,
    swordWillAfter:target.swordWill, bastionAfter:target.bastion, vitalityBonusAfter:target.vitalityBonus,
    daoStacksAfter:target.daoStacks, daoVitalityAfter:target.daoVitality,
    demonSoulsAfter:target.demonSouls?.length, demonRebornAfter:target.deityId==='luohou' ? target.passiveUsed : undefined,
  });
}

function store(unit:BattleUnit,kind:'reserve'|'heartlink',source:BattleUnit,turns:number,limit:number,value:number) {
  let st=unit.statuses.find(s=>s.kind===kind);
  if(!st) {
    st={kind,id:kind+'_'+unit.uid,sourceId:source.uid,stacks:0,turns,value};
    unit.statuses.push(st);
  }
  st.turns=turns;
  if(st.stacks>=limit)return;
  st.stacks++;
  return st;
}

export function nurture(allies:BattleUnit[],mother:BattleUnit,events:BattleEvent[]) {
  let core:BattleUnit|undefined, best=0;
  for(const a of allies) {
    if(a===mother)continue;
    if(a.statuses.some(s=>s.kind==='heartlink' && s.sourceId===mother.uid)){core=a;break;}
    const score=corePressure(a.deityId,a.atk,a.crit,a.critDmg,a.skillLv);
    if(score>best){best=score;core=a;}
  }
  if(!core)return;
  const mark=store(core,'heartlink',mother,1,LINK.max,LINK.bonus);
  if(mark)statusFrame(core,events,'heartlink',mark.stacks===1?'补天结契':mark.stacks===LINK.max?'灵契·圆满':'',true,
    {kind:'bind',sourceUid:mother.uid,level:mark.stacks});
  return {core,grew:!!mark};
}

export function bank(source:BattleUnit,target:BattleUnit,events:BattleEvent[]) {
  if(!target.alive || !source.alive || target.team!==source.team)return;
  const st=store(target,'reserve',source,3,RESERVE.max,RESERVE.bonus);
  if(!st)return;
  st.shares=[...st.shares??[],{sourceId:source.uid,amount:1}];
  statusFrame(target,events,'reserve','蓄势·'+st.stacks,true,{kind:'gather',sourceUid:source.uid,level:st.stacks});
}

// Called after cancellation, guardian checks and target selection. A denied action
// never spends the reserve or pays HP. Paying HP is not a hit and cannot retaliate.
export function commitStroke(actor:BattleUnit,kind:'basic'|'exclusive'|'ultimate',events:BattleEvent[]) {
  if(kind==='basic')return;
  const reserve=actor.statuses.find(s=>s.kind==='reserve');
  if(reserve) {
    actor.statuses=actor.statuses.filter(s=>s!==reserve);
    statusFrame(actor,events,'reserve','乘势',false,{kind:'release',sourceUid:actor.uid,level:reserve.stacks});
  }
  const price=Math.max(1,Math.round(actor.maxHp*DUEL.price));
  const risk=kind==='ultimate' && actor.deityId==='sun_wukong' && actor.hp>price;
  if(risk) {
    actor.hp-=price;
    statusFrame(actor,events,'duel','燃命 −'+price,false,{kind:'vow',sourceUid:actor.uid,level:1},actor.hp);
  }
  return {reserve,risk};
}

export function creditControl(unit:BattleUnit|undefined, count=1) {
  if(unit && count>0)unit.statsControl=(unit.statsControl??0)+count;
}

// Shields share one cap and timer. Keep their contributors in application order.
// Immutable slices are safe for the planner's shallow copies and delayed HUD frames.
export function absorb(state:BattleState, shield:StatusEffect, amount:number) {
  if(!amount || !shield.shares)return;
  let left=amount;
  const keep=[];
  for(const slice of shield.shares) {
    const spent=Math.min(left,slice.amount);
    if(spent) {
      const giver=state.units.find(u=>u.uid===slice.sourceId);
      if(giver)giver.statsGuarded=(giver.statsGuarded??0)+spent;
      left-=spent;
    }
    if(slice.amount>spent)keep.push({...slice,amount:slice.amount-spent});
  }
  shield.shares=keep;
}

export interface Boost { sourceId:string; factor:number }

// Compare the same contact without its external multipliers. Overkill, shield
// rounding and ignore-shield all matter. Split the single delta among providers.
export function creditBoost(state:BattleState, boosts:Boost[], raw:number, hp:number, shield:number, breaker:number, dealt:number) {
  const mult=boosts.reduce((m,b)=>m*b.factor,1);
  const plain=Math.max(1,Math.round(raw/mult));
  const hit=Math.round(plain*breaker);
  const through=shield===0 ? plain : shield>=hit ? 0 : Math.max(1,Math.round(plain*(1-shield/hit)));
  let diff=dealt-Math.min(hp,through)-Math.min(shield,hit);
  let total=boosts.reduce((n,b)=>n+b.factor-1,0);
  for(const b of boosts){
    if(diff<=0||total<=0)break;
    const earned=Math.min(diff,Math.round(diff*(b.factor-1)/total));
    const ally=state.units.find(u=>u.uid===b.sourceId);
    if(ally)ally.statsAssist=(ally.statsAssist??0)+earned;
    diff-=earned;
    total-=b.factor-1;
  }
}
