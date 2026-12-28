import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES } from '../../data/deities';
import { computeResonance } from '../../data/treasures';
import { sheet } from '../../ui/catalogue';
import type { BattleEvent, BattleUnit, StatusKind } from '../../types';
import { createBattleState, executeArenaRound, getShieldTotal, getStatus, previewCardPlay } from '../battleEngine';
import { BONDS, bondProgress, computeSynergies, getSynergyTier } from '../bonds';
import { formationPower } from '../power';
import { computeDeityStats } from '../progression';
import { createFreshSave } from '../saveManager';

function fixture(ids:string[], slots=[3]) {
  const s=createFreshSave(0);
  s.formation=Array.from({length:6},(_,i)=>ids[i]??null);
  for(const id of ids)s.roster[id]={id,level:30,realm:3,stars:4,skillLv:4};
  s.equippedTreasures=[null,null,null,null];
  s.deckScrolls=['array_bagua','art_divine_focus'];
  const stage={...CAMPAIGN_STAGES[0],enemies:slots.map(slot=>({deityId:'enemy_yaksha',level:20,slot,hpMult:150}))};
  const {state,events}=createBattleState(stage,s,721);
  const allies=state.units.filter(u=>u.team==='player');
  const foes=state.units.filter(u=>u.team==='enemy');
  for(const u of state.units)u.crit=0;
  allies[0].spd=999;
  return {s,state,events,stage,allies,foes};
}

function mark(u:BattleUnit,kind:StatusKind,sourceId:string) {
  u.statuses.push({id:kind,kind,sourceId,value:1,stacks:1,turns:2});
}
function damage(events:BattleEvent[]) {
  return events.filter((x):x is Extract<BattleEvent,{type:'damage'}>=>x.type==='damage');
}

describe('named formation bonds',()=>{
  it.each(BONDS)('$name requires the exact members and survives position swaps',b=>{
    expect(computeSynergies([...b.members].reverse()).map(g=>g.id)).toContain(b.id);
    for(const removed of b.members) {
      const rest=b.members.filter(id=>id!==removed);
      expect(computeSynergies([...rest,rest[0],null]).map(g=>g.id)).not.toContain(b.id);
      expect(bondProgress(rest).find(g=>g.id===b.id)?.count).toBe(b.members.length-1);
    }
  });
  it('never grants a faction tier or faction power and preserves all path rewards',()=>{
    const {s,state,stage}=fixture(['nezha','yang_jian','jiang_ziya','leizhenzi']);
    expect(state.playerSynergies).toEqual([]);
    expect(getSynergyTier(state.playerSynergies,'chan')).toBe(0);
    expect(formationPower(s).characterBonds).toEqual([]);
    expect(state.units.filter(u=>u.team==='player').every(u=>u.rage===0)).toBe(true);
    s.equippedTreasures=['dinghai_pearls','jade_disc_fate','annihilation_mill','chaos_bell'];
    expect(createBattleState(stage,s).state.resonance).toEqual(computeResonance(s.equippedTreasures));
  });
  it('amplifies all three Sanqing base stats once, ignoring a spectator and a seventh slot',()=>{
    const {s,state,allies,stage}=fixture(['yuanshi','tongtian','laojun','yang_jian']);
    for(const u of allies) {
      const base=computeDeityStats(s.roster[u.deityId]);
      const mult=u.deityId==='yang_jian'?1:1.3;
      expect([u.atk,u.def,u.maxHp]).toEqual([Math.round(base.atk*mult),Math.round(base.def*mult),Math.round(Math.round(base.hp*mult)*(u.slot<3?1.2:1))]);
    }
    expect(getSynergyTier(state.playerSynergies,'sanqing')).toBe(1);
    s.formation[2]=null;
    s.formation.push('laojun');
    expect(createBattleState(stage,s).state.playerSynergies).toEqual([]);
    expect(formationPower(s).characterBonds).toEqual([]);
  });
  it('routes 90% of Nuwa overhealing a third ally to Pangu, credited only to Nuwa',()=>{
    const {allies:[other,pangu,nuwa],events}=fixture(['yang_jian','pangu','nuwa']);
    const overflow=Math.round(other.maxHp*.08);
    const extra=Math.round(overflow*.90);
    expect(nuwa.statsShielded).toBe(extra);
    expect(getShieldTotal(pangu)).toBe(Math.round(pangu.maxHp*.45)+extra);
    expect(getShieldTotal(other)).toBe(0);
    expect(events.filter(e=>e.type==='shield'&&e.sourceUid===nuwa.uid)).toMatchObject([{targetUid:pangu.uid,amount:extra}]);
  });
  it('answers one cast once per surviving partner even on a multi-hit, and respects stun',()=>{
    const {state,allies:[sun,yang]}=fixture(['sun_wukong','yang_jian']);
    sun.rage=100;
    const hits=damage(executeArenaRound(state)).filter(e=>e.bonusLabel==='斗法·追击');
    expect(hits.map(h=>h.sourceUid)).toEqual([yang.uid,sun.uid]);
    expect(hits.every(h=>h.isReaction)).toBe(true);
    mark(yang,'stun','enemy');
    expect(damage(executeArenaRound(state)).filter(e=>e.bonusLabel==='斗法·追击')).toHaveLength(0);
  });
  it('adds a distinct third wind target and 50% ignition without a second detonation',()=>{
    function cast(enabled:boolean) {
      const {state,allies:[ox,fan,child],foes}=fixture(['niu_mowang','tieshan','hong_haier'],[4,1,3]);
      if(!enabled)state.playerSynergies=[];
      mark(ox,'tailwind',fan.uid);
      for(const enemy of foes)mark(enemy,'kindling',child.uid);
      const events=executeArenaRound(state);
      const first=events.slice(0,events.findIndex(e=>e.type==='cast'&&e.casterUid!==ox.uid));
      const hits=damage(first).filter(e=>e.bonusLabel?.endsWith('燎原'));
      expect(hits).toHaveLength(1);
      const burns=first.filter(e=>e.type==='status' && e.kind==='burn');
      return {amount:hits[0].amount,burns:burns.length};
    }
    const before=cast(false), after=cast(true);
    expect(before.burns).toBe(2);
    expect(after.burns).toBe(3);
    expect(Math.abs(after.amount-before.amount*1.5)).toBeLessThanOrEqual(1);
  });
  it('protects the four pilgrims while only Wukong finishes a half-health opponent harder',()=>{
    function totals(enabled:boolean,half:boolean) {
      const {state,allies:[sun],foes:[foe]}=fixture(['sun_wukong','tang_sanzang','zhu_bajie','sha_wujing']);
      if(!enabled)state.playerSynergies=[];
      if(half)foe.hp=Math.floor(foe.maxHp/2);
      const hits=damage(executeArenaRound(state)).filter(h=>!h.isReaction&&!h.isCounter&&!h.isDot);
      return [hits.find(h=>h.sourceUid===sun.uid)!.amount,hits.find(h=>h.sourceUid===foe.uid)!.amount];
    }
    const full=totals(false,false), linked=totals(true,false);
    expect(linked[0]).toBe(full[0]);
    expect(Math.abs(linked[1]-full[1]*.9)).toBeLessThanOrEqual(1);
    expect(Math.abs(totals(true,true)[0]-totals(false,true)[0]*1.25)).toBeLessThanOrEqual(1);
  });
});

it('matches the automatic contract and array previews after Sanqing stats are applied',()=>{
  const {s,state,allies}=fixture(['yuanshi','laojun','tongtian','nuwa','yang_jian']);
  const core=allies.find(u=>getStatus(u,'heartlink'))!;
  expect(formationPower(s).links.map(l=>l.name)).toContain('补天契 · '+DEITIES[core.deityId].name);
  state.hand.push(...state.drawPile.splice(0));
  const anchorUid=previewCardPlay(state,state.hand.find(c=>c.sourceId==='array_bagua')!.uid).anchorUid;
  const id=allies.find(u=>u.uid===anchorUid)!.deityId;
  expect(sheet(s,'scroll','array_bagua').skills.some(v=>v.name==='预计 · '+DEITIES[id].name)).toBe(true);
});
