import { describe, expect, it } from 'vitest';
import { tally } from '../battleScroll';
import type { BattleEvent } from '../../types';

const strike = (amount: number, targetUid: string, crit = false, shieldAbsorbed = 0) => ({
  type:'damage', sourceUid:'hero', targetUid, amount, shieldAbsorbed, crit,
  elementMod:'neutral', effective:Math.min(50, amount),
} satisfies BattleEvent);

describe('action scroll', () => {
  it('follows actual contacts and shows the same numbers as the floating text', () => {
    const first = strike(720,'foe',false,123);
    const second = strike(810,'foe',true);
    const third = strike(221,'other');
    expect(tally([])).toMatchObject({word:'',figure:'',recipients:[]});
    expect(tally([first])).toMatchObject({figure:'720',extra:'抵御 123',recipients:['foe']});
    expect(tally([first,second])).toMatchObject({word:'2击 · 暴击',figure:'1,530',recipients:['foe']});
    expect(tally([first,second,third])).toMatchObject({figure:'1,751',recipients:['foe','other']});
  });

  it('keeps a fully absorbed hit, recovery and shield creation distinct', () => {
    const recovery = {type:'heal', sourceUid:'hero', targetUid:'ally', amount:381, revive:true} as const;
    const guard = {type:'shield', sourceUid:'hero', targetUid:'ally', amount:230} as const;
    expect(tally([strike(0,'foe',true,402)])).toMatchObject({figure:'402',word:'护盾抵御'});
    expect(tally([guard])).toMatchObject({figure:'+230',word:'护盾'});
    expect(tally([recovery,guard])).toMatchObject({figure:'+381',word:'复苏',extra:'护盾 +230'});
    expect(tally([{ type:'rage',targetUid:'hero',delta:12,value:44 },strike(243,'foe'),recovery]))
      .toMatchObject({figure:'243',word:'伤害',extra:'回复 381'});
  });
});

import { closeOfCast } from '../battleScroll';
describe('closing inscription',()=>{
  it('counts real targets, excludes counters and separates protection from damage',()=>{
    const hero='hero';
    const events=[
      {...strike(40,'one',true,100),shieldAfter:0},
      {...strike(80,'one'),bonusLabel:'斧罡',isReaction:true},
      strike(35,'two'), {...strike(90,'other'),isCounter:true},
      {...strike(45,'three'),sourceUid:'ally'},
    ];
    const result=closeOfCast(events,hero);
    expect(result).toMatchObject({value:155,people:2,hits:2,label:'总伤害',focus:'命中2人'});
    expect(result.notes.map(n=>n.name)).toEqual(['破盾 ×1','暴击 ×1','抵御 100','斧罡 80']);
  });
  it('keeps real healing, shield and buff potency separate, removing refreshes',()=>{
    const attack={id:'a',kind:'atk_up',value:.22,turns:2,stacks:1,sourceId:'p_1'} as const;
    const grant={type:'status',kind:'atk_up',applied:true,label:'攻+',targetUid:'p_2',statusesAfter:[attack]} as const;
    const result=closeOfCast([
      {type:'heal',targetUid:'p_2',sourceUid:'p_1',amount:40,revive:true},
      {type:'shield',targetUid:'p_2',sourceUid:'p_1',amount:22},
      {...grant,statusesAfter:[attack]}, {...grant,statusesAfter:[attack]},
      {...grant,targetUid:'p_3',statusesAfter:[attack]},
    ],'p_1');
    expect(result).toMatchObject({label:'总治疗',value:40});
    expect(result.notes.map(n=>n.name)).toEqual(['复活 1人','护盾 +22','攻击+22% ×2']);
  });
});
