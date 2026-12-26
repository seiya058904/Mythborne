import { expect, it } from 'vitest';
import { HAND_LIMIT } from '../../engine/handRules';
import { battleLayout, fanPose } from '../battleLayout';
import { fitHandToHost } from '../handFan';

it('keeps the two outside cards visible when a narrower dock opens a middle card',()=>{
  for(const boardWidth of [280,320,390,1440]) {
    const board=battleLayout(boardWidth,653,false);
    const hand=fitHandToHost(board,280);
    expect(hand.fanHeight).toBeLessThanOrEqual(board.fanHeight);
    for(let n=1;n<=HAND_LIMIT;n++){
      let priorRight=-140;
      for(let i=0;i<n;i++){
        const {offsetX,step,deg}=fanPose(n,i,hand,280);
        // No overlap means an armed card cannot part the fan off-screen.
        expect(step).toBeGreaterThan(hand.handW);
        const extent=hand.handW/2+Math.abs(Math.sin(deg*Math.PI/180))*hand.fanHeight;
        expect(offsetX-extent).toBeGreaterThan(priorRight);
        priorRight=offsetX+extent;
      }
      expect(priorRight).toBeLessThan(140);
    }
  }
});

it('leaves the shared hand budget untouched in a full-size dock',()=>{
  for(const [w,h] of [[280,653],[320,568],[390,844],[568,320],[844,390],[1440,810]]){
    const board=battleLayout(w,h,false);
    expect(fitHandToHost(board,Math.round(w-board.sides*2))).toBe(board);
  }
});
