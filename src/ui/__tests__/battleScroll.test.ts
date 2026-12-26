import { describe, expect, it } from 'vitest';
import { CastCounter, closeOfCast, notePages, tally } from '../battleScroll';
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

  it('excludes a dodge from both the running headcount and final total',()=>{
    const events=[strike(830,'foe'),{...strike(0,'kunpeng'),dodged:true}];
    expect(tally(events)).toMatchObject({figure:'830',impacts:1,recipients:['foe']});
    expect(closeOfCast(events,'hero')).toMatchObject({value:830,people:1,hits:1});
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

describe('one running number per cast',()=>{
  it('lands the first hit instantly and retargets mid-count without skipping ahead',()=>{
    const counter=new CastCounter();
    counter.receive('总伤害',21038,0);
    expect(counter.sample(0)).toBe(21038);
    counter.receive('总伤害',51000,.3);
    const mid=counter.sample(.34);
    expect(mid).toBeGreaterThan(21038);
    expect(mid).toBeLessThan(51000);
    counter.receive('总伤害',123876,.34);
    expect(counter.sample(.34)).toBe(mid);
    const seq=Array.from({length:31},(_,i)=>counter.sample(.34+i/100));
    expect(seq).toEqual([...seq].sort((a,b)=>a-b));
    expect(seq.at(-1)).toBe(123876);
    expect(counter.impulse(.6)).toBe(0);
  });
  it('uses the cast clock, resolves on demand and never blends between currencies',()=>{
    const counter=new CastCounter();
    counter.receive('总抵御',6500,0);
    counter.receive('总伤害',32,.05);
    expect(counter.sample(.05)).toBe(32);
    counter.receive('总伤害',8692,.1);
    const paused=counter.sample(.124);
    counter.receive('总伤害',8692,.124);
    expect(counter.sample(.124)).toBe(paused);
    expect(counter.sample(.124,true)).toBe(8692);
    counter.receive('总治疗',4321,.125);
    expect(counter.sample(.125)).toBe(4321);
  });
  it('fits short notes together and keeps longer notes intact at phone width',()=>{
    const group=(...names:string[])=>names.map(name=>({name,hue:'gold' as const}));
    expect(notePages(group('暴击 ×5','治疗 +19,459','回怒 +12'),320,568)).toEqual([0]);
    const long=group('攻击+22% ×6','治疗 +123,456','护盾 +123,456','削怒 60');
    expect(notePages(long,320,568)).toEqual([0,2]);
    expect(notePages(long,1440,810)).toEqual([0,3]);
    expect(notePages(long,740,390)).toEqual([0,2]);
  });
});

describe('closing inscription',()=>{
  it('counts immediate burn once without adding a swing or a natural end tick',()=>{
    const burn={...strike(81,'foe'),isDot:true};
    const receipts=[strike(720,'foe'),{...burn,bonusLabel:'余焰'}];
    expect(tally(receipts)).toMatchObject({figure:'801',impacts:1});
    expect(closeOfCast([...receipts,burn],'hero')).toMatchObject({value:801,hits:1,notes:[{name:'余焰 81'}]});
  });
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
