import { describe, expect, it } from 'vitest';
import { wheelLift } from '../powerDigits';

describe('power wheel carries',()=>{
  it('keeps the leading five over 59,801 and turns all four nines together',()=>{
    expect(wheelLift(59801,10000)).toBeLessThan(.11);
    for (const place of [1,10,100,1000,10000]) {
      expect(wheelLift(59999.4,place)).toBeCloseTo(.4);
      expect(wheelLift(59999.6,place)).toBeCloseTo(-.4);
    }
  });
  it('keeps the dominant glyph equal to the label on gains and losses at all scales',()=>{
    for(const [from,to] of [[44405,61604],[297982,242275],[99993,100006],[1010,987]]){
      for(let i=0;i<=600;i++){
        const n=from+(to-from)*i/600;
        const shown=Math.round(n);
        let total=0;
        for(let place=1;place<=shown;place*=10){
          const digit=Math.floor(shown/place)%10;
          const shift=Number(wheelLift(n,place).toFixed(2));
          total+=Math.round(digit+shift)*place;
        }
        expect(total).toBe(shown);
      }
    }
  });
});
