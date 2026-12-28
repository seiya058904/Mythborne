import { afterEach, describe, expect, it, vi } from 'vitest';
import { PowerDigits, wheelLift } from '../powerDigits';

afterEach(()=>vi.unstubAllGlobals());

describe('power wheel carries',()=>{
  it('moves only the changing wheels and stops writing after the last frame',()=>{
    const write=vi.fn();
    vi.stubGlobal('document',{createElement:()=>({style:{setProperty:write}})});
    const mount=vi.fn();
    const host={classList:{add:vi.fn()},replaceChildren:mount} as unknown as HTMLElement;
    const digits=new PowerDigits(host,9999,10001);
    expect(digits.at(0)).toBe('9,999');
    expect(write).toHaveBeenCalledTimes(4);
    expect(digits.at(.5)).toBe('10,000');
    expect(write).toHaveBeenCalledTimes(9);
    expect(digits.at(1)).toBe('10,001');
    expect(digits.at(1)).toBe('10,001');
    expect(write).toHaveBeenCalledTimes(10);
    expect(mount).toHaveBeenCalledTimes(2);
    expect(mount.mock.calls.at(-1)!.map(s=>s.textContent).join('')).toBe('10,001');
  });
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
