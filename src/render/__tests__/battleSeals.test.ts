import { expect, it } from 'vitest';
import { BattleSeals } from '../battleSeals';
import type { GlEngine } from '../glEngine';

it('opens the jade voice on the first visible stroke and drops pending sounds on skip',()=>{
  const tracks=new BattleSeals(),from={x:5,y:20},to={x:120,y:130};
  let bells=0,marks=0;
  const start=()=>tracks.start({kind:'bind',level:1,sourceUid:'mother'},'core',from,to,92,()=>bells++);
  const gl={pushFxQuad(){marks++;}} as unknown as GlEngine;
  start();
  tracks.update(.3);
  tracks.draw(gl);
  expect([bells,marks]).toEqual([0,0]);
  tracks.reflow({point:(x,y)=>({x:x+5,y:y+3}),scale:.75,switched:true});
  tracks.update(.04);
  tracks.draw(gl);
  expect(marks).toBeGreaterThan(0);
  tracks.update(.5);
  expect(bells).toBe(1);
  start();
  tracks.clear();
  tracks.update(.6);
  expect(bells).toBe(1);
});
