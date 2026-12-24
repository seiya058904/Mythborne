import { describe, expect, it } from 'vitest';
import { createBattleState } from '../../engine/battleEngine';
import { createFreshSave } from '../../engine/saveManager';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { arrivalPose, musterDuration } from '../battleArrival';
import { displayedIntent, intentDiagram } from '../battleIntent';
import { battleLayout } from '../battleLayout';

describe('The opening gesture and visible intent',()=>{
  const {state}=createBattleState(CAMPAIGN_STAGES[8],createFreshSave(0),417);
  const intent=state.units.find(u=>u.intent?.lockType==='lock_unit' && u.intent.targetSlots.length)!.intent!;
  it('follows a unit on a swap while keeping lane and ground locks in place',()=>{
    const slot=(intent.targetSlots[0]+1)%6;
    const before=JSON.stringify(intent);
    expect(displayedIntent(intent,()=>slot)?.targetSlots).toEqual([slot]);
    for (const lockType of ['lock_row','lock_col','all_allies','lock_slot'] as const) {
      const fixed={...intent,lockType};
      expect(displayedIntent(fixed,()=>slot)).toBe(fixed);
    }
    expect(JSON.stringify(intent)).toBe(before);
  });
  it('shows one endpoint per declared slot and no attack arrow on support skills',()=>{
    for(const [w,h] of [[1024,680],[375,812],[812,375]]) {
      for(const targetSlots of [[],[4],[1,4],[0,1,2,3,4,5]]) {
        const line=intentDiagram({...intent,targetSlots},3,battleLayout(w,h,true));
        expect(line.match(/<rect /g)?.length??0).toBe(targetSlots.length);
        expect(line).not.toMatch(/NaN|undefined/);
      }
    }
  });
  it('settles the rear, the vanguard and the boss before the first automatic play',()=>{
    for(const [w,h] of [[320,568],[844,390],[1280,720]]) {
      const l=battleLayout(w,h,true);
      for(const u of state.units) {
        expect(arrivalPose(u,l,0).opacity).toBe(0);
        const end=arrivalPose(u,l,musterDuration);
        expect(Math.abs(end.x)+Math.abs(end.y)).toBeLessThan(.18);
        expect(end.scale).toBeCloseTo(1,2);
        expect(Math.abs(end.flip)).toBe(0);
        expect(end.plate).toBe(1);
      }
    }
    expect(musterDuration).toBeLessThan(.8);
  });
});
