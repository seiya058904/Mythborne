import { powerRole } from './powerRole';
import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from './limits';
import { DEITIES, DEMON } from '../data/deities';
import { SECRET_SCROLLS } from '../data/scrolls';
import { computeResonance, getTreasureActiveMultiplier, getTreasurePassiveValue, TREASURES, TREASURE_TIER_INFO } from '../data/treasures';
import type { CombatCardCategory, OwnedDeity, OwnedTreasure, SaveSlotData, TargetPattern } from '../types';
import { bondStats, characterBondPower, computeSynergies } from './bonds';
import { hasCard, slotsOf, type Collection } from './loadout';
import { deityTotal, deityParts } from './skillValue';
import { corePressure, suppliesShields } from './battleLinks';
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

export function deityPower(o:OwnedDeity):PowerParts {
  return deityParts(deityTotal(o));
}

function reach(target:TargetPattern) {
  if (target==='all_enemies' || target==='all_allies') return 1.65;
  if (target==='enemy_row' || target==='enemy_col') return 1.32;
  return 1;
}

export function treasurePower(o:OwnedTreasure): PowerParts {
  const def=TREASURES[o.id];
  if (!def?.active) return parts(0,0);
  const grade=[300,460,680,960][TREASURE_TIER_INFO[def.tier].rank];
  const active=def.active;
  const scale=getTreasureActiveMultiplier(o.level,o.refine);
  const passive=getTreasurePassiveValue(def,o.level,o.refine)/def.passiveVal;
  const effect=(active.power??0)+6*((active.shieldMaxHpRatio??0)+(active.healMaxHpRatio??0));
  const statusUtil=(active.statuses?.length??0)+(active.allyStatuses?.length??0);
  const econUtil=(active.drawCards??0)*1.6+(active.spiritGain??0)*1.2+((active.rageGrant??0)/15)*.75+(active.cleanseCount??0)*.6;
  const action=.25+.082*effect*reach(active.target)+statusUtil*.055+econUtil*.05+(active.reusable ? .12 : 0)-.024*active.cost;
  // Persistent contributions remain useful after the active card is spent.
  const bodyFactor=({primordial_cycle:.72,first_card_refund:.83,element_reaction_mastery:.69,
    chaos_domination:.68,low_hp_surge:.67,crit_follow_spark:.70,shield_thorns:.66,
    water_thunder_boost:.67} as Partial<Record<typeof def.passiveKey,number>>)[def.passiveKey]??.56;
  return parts(grade*bodyFactor*passive,grade*action*(effect?scale:1));
}

export function cardPower(s:SaveSlotData,kind:Collection,id:string):PowerParts {
  if(kind==='deity')return deityPower(s.roster[id]??{id,level:1,realm:0,stars:1,skillLv:1});
  if(kind==='treasure')return treasurePower(s.treasures[id]??{id,level:1,refine:1});
  const scroll=SECRET_SCROLLS[id];
  if(!scroll)return parts(0,0);
  const value={art:360,array:390,guardian:310}[scroll.category];
  return parts(0,value+Number(!!scroll.reusable)*60-20*scroll.cost);
}

export function tacticPower(s:SaveSlotData,category:CombatCardCategory,id:string) {
  return cardPower(s,category==='deity'||category==='treasure'?category:'scroll',id).tactic;
}

const pactWeight = {bonus:.12, max:3, release:1};

// A catalyst pays out once per round, even with multiple finishers.

function partnerships(s:SaveSlotData, heroes:string[], bodies:Map<string,number>, relics:string[], scrolls:string[],disabledBond?:string) {
  const links:{name:string;score:number}[]=[];
  const bonds=computeSynergies(heroes).filter(b=>b.id!==disabledBond);
  const members=heroes.map(id=>{
    const d=DEITIES[id],o=s.roster[id],a=bondStats(bonds,id,computeDeityStats(o));
    const skills=[d.basic,d.ultimate,d.exclusive.skill];
    const slot=s.formation.indexOf(id);
    return {id,name:d.name,slot,role:powerRole(id,d.role),spd:a.spd,atk:a.atk,crit:a.crit,body:bodies.get(id)!,
      critRoom:(1-a.crit)*(a.critDmg-1),
      pressure:corePressure(id,a.atk,a.crit,a.critDmg,o.skillLv),
      seeds:skills.map(sk=>sk.statuses?.filter(st=>!st.onSelf).map(st=>st.kind)??[]),
      element:skills.some(sk=>sk.power>0)?d.element:null};
  });
  const add=(name:string,value:number)=>{if(value>=.5)links.push({name,score:Math.round(value)});};
  const mother=members.find(m=>m.id==='nuwa');
  const core=members.filter(m=>m!==mother&&m.pressure>0).sort((a,b)=>b.pressure-a.pressure)[0];
  if(mother&&core) {
    const beneficiary=core;
    const fit=Math.min(1,core.pressure/core.body*3);
    add('补天契 · '+beneficiary.name, Math.min(mother.body,core.body)*pactWeight.bonus*2*fit);
    if (s.roster.nuwa.awakened) {
      // One eligible finisher, discounted for the two spent layers and reserve.
      add('补天破界 · '+beneficiary.name, Math.min(mother.body,core.body)*(pactWeight.release-pactWeight.max*pactWeight.bonus)*.17*fit);
    }
  }
  // Single-card estimates assume 2.55 recipients of a group effect. Count
  // only additional allies, capped by both caster and recipient investment.
  // Rotate ultimates and exclusives instead of pricing both on the same turn.
  if (members.length>=3) for (const source of members) {
    const def=DEITIES[source.id];
    let bonus=0, opening=0;
    for(const skill of [def.ultimate,def.exclusive.skill]) {
      const whole=skill.target==='all_allies'||skill.allyTarget==='all';
      const buffs=whole ? skill.allyStatuses ?? [] : [];
      const gain=buffs.reduce((v,b)=>v+(b.onSelf||b.primaryOnly?0:
        b.kind==='atk_up'||b.kind==='crit_up'?b.value:0),0);
      const cycle=whole?(skill.rageGrant??0)/100:0;
      // A party can exploit defense breaks together. A self-buff or an
      // effect on the primary target alone is not a field-wide opening.
      const breach=skill.target==='all_enemies' ? (skill.statuses??[]).reduce((v,b)=>v+
        (!b.onSelf&&!b.primaryOnly&&(b.kind==='def_down'||b.kind==='weak_spot')?b.value*(b.chance??1):0),0):0;
      if(!gain&&!cycle&&!breach)continue;
      for(const peer of members) {
        if(peer===source)continue;
        const share=Math.min(source.body,peer.body);
        const offense=peer.pressure>0?Math.min(1,peer.pressure*3/peer.body):0;
        bonus+=share*(gain*offense*.22+cycle*.16);
        opening+=share*offense*breach*.18;
      }
    }
    const extra=(members.length-2.55)/(members.length-1);
    add(source.name+' · 全队助阵',bonus*.5*extra);
    add(source.name+' · 破防合击',opening*.5*extra);
    // Team effects beyond the three recipients already approximated by the
    // solo skill profile. A low-level carrier cannot inherit a maxed ally.
    if(members.length>3){
      const peers=members.reduce((v,m)=>v+(m===source?0:Math.min(source.body,m.body)),0)*extra;
      if(source.id==='luohou')
        add('魔威 · 同阵增攻',peers*DEMON.attack/100*.12);
      if(source.id==='hongjun'){
        const layers=s.roster.hongjun.awakened?4.25:2.5;
        add('天道 · 同阵增益',peers*layers*(.10*.12+.08*.1));
      }
      if(source.id==='nuwa' && s.roster.nuwa.awakened)
        add('五色石 · 同阵复生',peers*.6*.085);
      if(source.id==='tieshan' && s.roster.tieshan.awakened)
        add('太阴借风 · 转赠全队',peers*.054);
      if(source.id==='laojun')
        add('延寿 · 全队气血',peers*.22*.12);
      if(source.id==='yuhuang'){
        const gift=s.roster.yuhuang.awakened;
        add(gift?'统御三界 · 回怒蓄势':'统御三界 · 全队回怒',peers*(.08*3*.16+(gift ? .08*.20 : 0)));
      }
      if(source.id==='fuxi' && (s.roster.fuxi.awakened || scrolls.some(id=>SECRET_SCROLLS[id].category==='array')))
        add('先天卦象 · 阵中暴击',peers*.12*(s.roster.fuxi.awakened ? .32 : .20));
    }
  }
  const pangu=members.find(m=>m.id==='pangu');
  if (pangu && s.roster.pangu.awakened && relics.includes('kaiti_axe')) {
    add('化盾开天 · 盘古',pangu.body*.14);
  }
  if (relics.includes('qian_kun_ding')) {
    const shielder=members.filter(m=>suppliesShields(m.id,s.roster[m.id].awakened));
    if (shielder.length) add('乾坤鼎 · 反震回怒', Math.max(...shielder.map(m=>m.body))*.055);
  }
  // A single mark can be collected only once. Give credit for having an
  // eligible striker, never once for every possible pair in a six-person team.
  const child=members.find(m=>m.id==='hong_haier');
  const fan=members.find(m=>m.id==='tieshan');
  if(fan) {
    const carrier=members.filter(m=>m!==fan&&DEITIES[m.id].basic.power>0)
      .sort((a,b)=>Number(b.element==='fire')-Number(a.element==='fire')||b.atk-a.atk||a.slot-b.slot)[0];
    if(carrier)add('借风引燃 · '+carrier.name,Math.min(fan.body,carrier.body)*.14);
  }
  if (child && members.some(m=>m!==child && DEITIES[m.id].basic.power>0)) {
    const fuel=heroes.includes('nezha') || relics.includes('feng_huo_banner');
    add(fan?'借风引火 · 铁扇与红孩儿':'火引 · 红孩儿',child.body*(.085+Number(!!fan)*.046+Number(fuel)*.034));
  }
  const marshal=members.find(m=>m.id==='wen_zhong');
  if(marshal&&members.some(m=>m!==marshal&&m.seeds.some(seed=>seed.includes('wet'))))
    add('闻仲 · 水雷回怒',marshal.body*.12);
  if(marshal&&s.roster.wen_zhong.awakened&&members.some(m=>m!==marshal&&m.seeds.some(seed=>seed.includes('shock'))))
    add('闻仲 · 感电封法',marshal.body*.14);
  const wards=members.filter(m=>(m.id==='tang_sanzang'||m.id==='sha_wujing'||
    (m.id==='xifang'&&s.roster[m.id].awakened))&&members.some(other=>other!==m&&DEITIES[other.id].basic.power>0));
  if (wards.length) {
    add('净衣 · 戒印夺气',Math.max(...wards.map(m=>m.body))*.047);
  }
  // An uncovered opponent can grant one crit, not one for each ally.
  // Discount a partner that already crits reliably without help.
  const sage=members.find(m=>m.id==='baize'&&s.roster[m.id].awakened);
  if(sage) {
    let best=0;
    for(const m of members)if(m!==sage && m.pressure>0)
      best=Math.max(best,Math.min(m.body,sage.body,m.pressure*2)*m.critRoom);
    add('白泽 · 破绽必暴',best*.092);
  }
  let cover=0, reactions=0;
  for(const a of members) {
    const other=members.find(b=>b.slot===a.slot+(a.slot<3?3:-3));
    if(other) {
      const pair=Math.min(a.body,other.body);
      if(a.id==='pangu'&&a.slot<3)add('擎天代受 · '+other.name,pair*(other.role==='tank'?.028:.073));
      if(a.id==='donghuang' && a.slot<3 && s.roster.donghuang.awakened)
        add('混沌钟鸣 · '+other.name,pair*.061);
      if(a.id==='ao_bing')add('龙鳞 · '+other.name,pair*.045);
      if(a.id==='zhu_bajie')add('八戒同列净厄 · '+other.name,pair*.023);
    }
    if(a.slot>=3 && a.id==='hou_yi')add('后羿后排神射',a.body*.085);
    if(a.slot<3 && members.length>1)
      cover+=a.body*(a.role==='tank'?.052:a.role==='warrior'?.024:0);
    let peak=0,description='';
    for (const b of members) {
      if(a===b||!b.element)continue;
      const match=({thunder:['wet','感电'],metal:['burn','熔甲'],wood:['wet','滋养'],
        earth:['burn','崩岩'],water:null,fire:null} as const)[b.element];
      if(!match)continue;
      const [prime,name]=match;
      const index=a.seeds.findIndex(list=>list.includes(prime)||b.element==='earth'&&list.includes('shock'));
      if(index<0)continue;
      const chance=(index===0?1:.58)*(a.spd>=b.spd?1:.82);
      const score=Math.min(a.body,b.body)*.049*chance;
      if(score>peak){peak=score;description=name+' · '+a.name+'与'+b.name;}
    }
    if(peak>0)reactions++;
    add(description,peak);
  }
  add('前排坚守',cover);
  // One alchemy pair per round. Its two card types must be affordable
  // together. Cycling both halves makes the pairing repeatable.
  const brewer=members.find(m=>m.id==='laojun');
  if (brewer && relics.length) {
    const arts=scrolls.map(k=>SECRET_SCROLLS[k]).filter(s=>s.category==='art');
    let best=0;
    for(const art of arts)for(const id of relics) {
      const spell=TREASURES[id].active;
      const refund=s.roster.laojun.awakened && Math.max(art.cost,spell.cost)>0 ? 1 : 0;
      if(art.cost+spell.cost>4+refund)continue;
      best=Math.max(best,(art.reusable && spell.reusable ? .11 : .065)*Math.min(1,heroes.length/5));
    }
    add('老君炼丹 · 神通与宝术',brewer.body*best);
  }
  // A solo carrier already has the item rating. Credit extra beneficiaries:
  // one refund per round, one formation at a time, one focus recipient.
  if (heroes.length>1) {
    const peers=members.reduce((sum,m)=>sum+m.body,0)*(1-1/heroes.length);
    for(const id of relics) {
      const def=TREASURES[id], o=s.treasures[id];
      const val=getTreasurePassiveValue(def,o.level,o.refine);
      let share=0;
      switch(def.passiveKey){
        case 'primordial_cycle': share=.36*val; break;
        case 'rage_accel': share=.12*val; break;
        case 'low_hp_surge': share=.042*val+.20*.08; break;
        case 'chaos_domination': share=.058*val; break;
        case 'merit_blessing': share=.071*val; break;
        case 'kill_momentum': share=.012*Math.min(1,members.filter(m=>m.pressure>0).length/4); break;
        case 'sword_intent_stack': share=.055*val; break;
        case 'crit_follow_spark':
          share=.025*val*Math.min(1,members.reduce((v,m)=>v+(m.pressure?m.crit:0),0)/2); break;
        case 'element_reaction_mastery':
          share=.066*val*Math.min(1,reactions/2); break;
        case 'water_thunder_boost':
          share=.04*val*members.filter(m=>m.element==='water'||m.element==='thunder').length/heroes.length; break;
        case 'first_card_refund': {
          const costs=[...heroes.map(k=>DEITIES[k].exclusive.cost),
            ...relics.map(k=>TREASURES[k].active!.cost),...scrolls.map(k=>SECRET_SCROLLS[k].cost)];
          share=.044*Math.min(1,costs.filter(c=>c>=2).length/5);
          break;
        }
      }
      add(def.name+' · '+def.passiveName,peers*share);
    }
    const field=scrolls.includes('array_jiuqu');
    if(field)add('九曲黄河阵 · 压制攻防',peers*.010);
    else if(reactions && scrolls.includes('array_wuxing'))
      add('五行造化阵 · 反应回怒',peers*.003*Math.min(1,reactions/2));
    if(scrolls.includes('art_battle_drum'))add('天鼓催征 · 振奋全队',peers*.006);
    if(scrolls.includes('art_weak_curse'))add('落魂咒 · 削弱攻防',peers*(field ? .003 : .005));
    if(scrolls.includes('art_shift_formation'))add('移形换影 · 换位护盾',peers*.005);
    if(scrolls.includes('art_divine_focus')){
      const focus=members.filter(m=>m.pressure>0).sort((a,b)=>b.atk-a.atk||a.slot-b.slot)[0];
      if(focus)add('兵主加持 · '+focus.name,Math.min(focus.body,focus.pressure*3)*.018);
    }
  }
  return links;
}

export function formationPower(s:SaveSlotData,disabledBond?:string) {
  const valid=(kind:Collection,n:number)=>selected(s,kind,slotsOf(s,kind),n);
  const heroes=valid('deity',MAX_HEROES);
  const relics=heroes.length ? valid('treasure',MAX_RELICS) : [];
  const scrolls=heroes.length ? valid('scroll',MAX_SCROLLS) : [];
  const paths=computeResonance(relics);
  let deities=0,treasures=0,exclusives=0,actives=0,manuscripts=0,attunement=0;
  const bodies=new Map<string,number>();
  for(const id of heroes) {
    const p=deityPower(s.roster[id]);
    bodies.set(id,p.body);
    deities+=p.body;
    exclusives+=p.tactic;
    const b=paths.perPathBonus[DEITIES[id].path];
    attunement+=p.body*(.4*b.atkPct+.33*b.hpPct+.22*b.critBonus+.4*b.dmgBonus+.45*b.dmgReduce+.001*b.startRage);
  }
  const inactive:{id:string;needs:'array'|'guardian'}[]=[];
  const hasFuxiArray=heroes.includes('fuxi') && !!s.roster.fuxi?.awakened;
  for(const id of relics) {
    const p=treasurePower(s.treasures[id]);
    const passive=TREASURES[id].passiveKey;
    const needs=passive==='guardian_empower'?'guardian':passive==='array_fortify'?'array':null;
    // Only apply a specialist passive when there is an eligible card or awakened Fuxi's auto-array.
    if(!needs||scrolls.some(k=>SECRET_SCROLLS[k].category===needs)||(needs==='array'&&hasFuxiArray))treasures+=p.body;
    else inactive.push({id,needs});
    actives+=p.tactic;
  }
  for(const id of scrolls)manuscripts+=cardPower(s,'scroll',id).tactic;
  if(paths.triSynergyBonus)attunement+=deities*.032;
  // Marginal path bonuses overlap the team's own buffs.
  const resonance=Math.round(attunement*.25);
  const characterBonds=characterBondPower(heroes,bodies,disabledBond);
  const links=partnerships(s,heroes,bodies,relics,scrolls,disabledBond);
  const bonds=[...characterBonds,...links].reduce((sum,b)=>sum+b.score,0);
  const deck=exclusives+actives+manuscripts;
  const total=deities+treasures+deck+resonance+bonds;
  return {total,deities,treasures,deck,exclusives,actives,manuscripts,resonance,bonds,links,characterBonds,inactive};
}
export type FormationPower=ReturnType<typeof formationPower>;

function selected(save: SaveSlotData, kind: Collection, cards: readonly (string | null)[], max: number) {
  return [...new Set(cards.slice(0, max).filter((id): id is string => !!id && hasCard(save, kind, id)))];
}

/** Each delta is a separate counterfactual against the same complete build. */
export function formationImpact(save: SaveSlotData) {
  const breakdown = formationPower(save);
  const { total } = breakdown;
  const delta = (draft: SaveSlotData) => total - formationPower(draft).total;
  const heroes = selected(save, 'deity', save.formation, MAX_HEROES);
  const relics = selected(save, 'treasure', save.equippedTreasures, MAX_RELICS);
  const scrolls = selected(save, 'scroll', save.deckScrolls, MAX_SCROLLS);
  const items = [
    ...heroes.map(id => ({ id, name: DEITIES[id].name, kind: 'deity' as const,
      delta: delta({ ...save, formation: save.formation.map(h => h === id ? null : h) }) })),
    ...relics.map(id => ({ id, name: TREASURES[id].name, kind: 'treasure' as const,
      delta: delta({ ...save,
        equippedTreasures: save.equippedTreasures.map(h => h === id ? null : h) as SaveSlotData['equippedTreasures'],
      }) })),
    ...scrolls.map(id => ({ id, name: SECRET_SCROLLS[id].name, kind: 'scroll' as const,
      delta: delta({ ...save, deckScrolls: save.deckScrolls.filter(h => h !== id) }) })),
  ];
  const bonds = computeSynergies(heroes).map(b => ({ id: b.id, name: b.name, description: b.bonusText,
    delta: total - formationPower(save, b.id).total }));
  return { total, items, bonds, breakdown };
}
