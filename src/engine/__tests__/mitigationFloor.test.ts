import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { createBattleState, executeArenaRound, playCard } from '../battleEngine';
import { createFreshSave } from '../saveManager';

function impact(army: boolean, guard: boolean, empower: boolean, ward = 0) {
  const save = createFreshSave(0);
  // A vulnerable frontliner keeps the same exposure with and without the
  // guardian. Count the shield portion so a ward cannot look like mitigation.
  save.formation = ['hou_yi', null, null, null, null, null];
  save.roster.hou_yi = { id:'hou_yi', level:25, realm:2, stars:3, skillLv:1 };
  save.equippedTreasures = [empower?'taiji_scroll':null,null,null,null];
  if (empower) save.treasures.taiji_scroll = { id:'taiji_scroll', level:1, refine:1 };
  save.deckScrolls = ['guard_dinghai','array_bagua'];
  const {state} = createBattleState({...CAMPAIGN_STAGES[0],enemies:[
    {deityId:'enemy_yaksha',slot:3,level:15,hpMult:100,isBoss:true},
  ]},save,951);
  const [hero,foe] = state.units;
  foe.atk = 2000;
  foe.rage = 100;
  foe.crit = 0;
  foe.intent!.actionKind = 'ultimate';
  if (ward) hero.statuses.push({id:'ward',kind:'def_up',value:ward,sourceId:hero.uid,stacks:1,turns:1});
  for (const id of [army && 'array_bagua',guard && 'guard_dinghai']) if (id) {
    const c = state.hand.find(card=>card.sourceId===id)!;
    expect(playCard(state,c.uid).ok).toBe(true);
  }
  const events = executeArenaRound(state);
  expect(events.some(e=>e.type==='guardian_triggered' && e.bossFallback)).toBe(guard);
  const hit = events.filter(e=>e.type==='damage').find(e=>e.sourceUid===foe.uid && !e.isCounter)!;
  return hit.amount + hit.shieldAbsorbed;
}

describe('综合减伤下限',()=>{
  it('普通定海与八卦减伤相乘，未满上限时保留各自收益',()=>{
    const base = impact(false,false,false);
    expect(Math.abs(impact(true,true,false)-base*.4*.8)).toBeLessThanOrEqual(1);
  });

  it('太极图强化定海达到80%后，叠加八卦和护体也不能突破下限',()=>{
    const base = impact(false,false,true);
    const protectedHit = impact(false,true,true);
    expect(Math.abs(protectedHit-base*.2)).toBeLessThanOrEqual(1);
    expect(impact(true,true,true)).toBe(protectedHit);
    expect(impact(true,true,true,.8)).toBe(protectedHit);
    expect(impact(true,false,true,.8)).toBe(protectedHit);
  });
});
