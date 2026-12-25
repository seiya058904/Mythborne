import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from './limits';
import { DEITIES, getSkillMultiplier } from '../data/deities';
import { SECRET_SCROLLS } from '../data/scrolls';
import { computeResonance, getTreasureActiveMultiplier, getTreasurePassiveValue, TREASURES, TREASURE_TIER_INFO } from '../data/treasures';
import type { CombatCardCategory, OwnedDeity, OwnedTreasure, SaveSlotData, TargetPattern } from '../types';
import { computeSynergies } from './battleEngine';
import { hasCard, slotsOf, type Collection } from './loadout';
import { computeDeityStats } from './progression';

/** Display estimates only. Combat, unlocks and card play never consume these numbers.
 * A collection card contains its tactical card. In the party ledger we separate
 * the two parts so that summing the whole deck never credits an ability twice. */
export interface PowerParts {
  body: number;
  tactic: number;
  total: number;
}
const parts = (body:number,tactic:number):PowerParts => {
  body=Math.round(body);
  tactic=Math.round(tactic);
  return {body,tactic,total:body+tactic};
};

function reach(target:TargetPattern) {
  if (target==='all_enemies' || target==='all_allies') return 1.65;
  if (target==='enemy_row' || target==='enemy_col') return 1.32;
  return 1;
}

export function deityPower(o:OwnedDeity): PowerParts {
  const def=DEITIES[o.id];
  if (!def?.playable) return parts(0,0);
  const {hp,atk,def:armor,spd,crit,critDmg}=computeDeityStats(o);
  const skillScale=getSkillMultiplier(o.skillLv);
  const body=hp*.45 + armor*2.4 + spd*2 + atk*3.6*(1+crit*(critDmg-1))*skillScale;
  // A split hit's listed multiplier is distributed across hits by combat.
  const {skill:s,reusable,cost}=def.exclusive;
  const strength=s.power+(s.healRatio??0)+(s.shieldRatio??0)+6*((s.selfHealMaxHpRatio??0)+(s.selfShieldMaxHpRatio??0));
  const utility=(s.statuses?.length??0)+(s.allyStatuses?.length??0)+Number(!!(s.cleanseCount||s.breakArray||s.dispelCount||s.rageGrant));
  const factor=.4 + .19*strength*reach(s.target) + .13*utility + (reusable ? .16 : 0) - .055*cost;
  return parts(body,(atk+hp*.024)*factor*skillScale);
}

export function treasurePower(o:OwnedTreasure): PowerParts {
  const def=TREASURES[o.id];
  if (!def?.active) return parts(0,0);
  const grade=[300,460,680,960][TREASURE_TIER_INFO[def.tier].rank];
  const active=def.active;
  const scale=getTreasureActiveMultiplier(o.level,o.refine);
  const passive=getTreasurePassiveValue(def,o.level,o.refine)/def.passiveVal;
  const effect=(active.power??0)+6*((active.shieldMaxHpRatio??0)+(active.healMaxHpRatio??0));
  const utility=(active.statuses?.length??0)+(active.allyStatuses?.length??0)+Number(!!(active.spiritGain||active.drawCards||active.rageGrant||active.cleanseCount));
  const action=.29+.09*effect*reach(active.target)+utility*.065+(active.reusable ? .08 : 0)-.024*active.cost;
  return parts(grade*.56*passive,grade*action*(effect?scale:1));
}

// A short tactical reserve for each hand-authored effect, in the same units as
// basic actives. Includes cost, repeatability and situational trigger restrictions.
const scrollValue:Record<string,number>={
  art_spirit_breath:328,art_shift_formation:235,art_aegis_bell:270,art_golden_elixir:344,
  art_break_array:296,art_battle_drum:364,art_weak_curse:252,art_divine_focus:312,
  array_zhuxian:420,array_bagua:376,array_liangyi:414,array_wuxing:408,array_jiuqu:432,
  guard_jinguang:282,guard_dinghai:326,guard_qimen:244,guard_qingxin:264,guard_tishen:338,
};

export function cardPower(s:SaveSlotData,kind:Collection,id:string):PowerParts {
  if(kind==='deity')return deityPower(s.roster[id]??{id,level:1,realm:0,stars:1,skillLv:1});
  if(kind==='treasure')return treasurePower(s.treasures[id]??{id,level:1,refine:1});
  return parts(0,Object.hasOwn(scrollValue,id)?scrollValue[id]:0);
}

export function tacticPower(s:SaveSlotData,category:CombatCardCategory,id:string) {
  return cardPower(s,category==='deity'||category==='treasure'?category:'scroll',id).tactic;
}

export function formationPower(s:SaveSlotData) {
  const valid=(kind:Collection,n:number)=>Array.from(new Set(slotsOf(s,kind).slice(0,n)
    .filter((id):id is string=>!!id&&hasCard(s,kind,id))));
  const heroes=valid('deity',MAX_HEROES);
  const relics=valid('treasure',MAX_RELICS);
  const scrolls=valid('scroll',MAX_SCROLLS);
  const paths=computeResonance(relics);
  let deities=0,treasures=0,exclusives=0,actives=0,manuscripts=0,attunement=0;
  for(const id of heroes) {
    const p=deityPower(s.roster[id]);
    deities+=p.body;
    exclusives+=p.tactic;
    const b=paths.perPathBonus[DEITIES[id].path];
    attunement+=p.body*(.4*b.atkPct+.33*b.hpPct+.22*b.critBonus+.4*b.dmgBonus+.45*b.dmgReduce+.001*b.startRage);
  }
  for(const id of relics) {
    const p=treasurePower(s.treasures[id]);
    const passive=TREASURES[id].passiveKey;
    const needs=passive==='guardian_empower'?'guardian':passive==='array_fortify'?'array':null;
    // Only apply a specialist passive when there is an eligible card.
    if(!needs||scrolls.some(k=>SECRET_SCROLLS[k].category===needs))treasures+=p.body;
    actives+=p.tactic;
  }
  for(const id of scrolls)manuscripts+=cardPower(s,'scroll',id).tactic;
  if(paths.triSynergyBonus)attunement+=deities*.032;
  const resonance=Math.round(attunement);
  const bonds=Math.round(deities*computeSynergies(heroes).reduce((sum,b)=>sum+[0,.052,.119][b.tier],0));
  const deck=exclusives+actives+manuscripts;
  const total=deities+treasures+deck+resonance+bonds;
  return {total,deities,treasures,deck,exclusives,actives,manuscripts,resonance,bonds};
}
export type FormationPower=ReturnType<typeof formationPower>;
