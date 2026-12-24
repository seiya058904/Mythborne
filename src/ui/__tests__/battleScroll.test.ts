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
