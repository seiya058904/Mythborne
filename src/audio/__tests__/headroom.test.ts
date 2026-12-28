import { expect, it } from 'vitest';
import { peakCurve } from '../headroom';

it('leaves quiet samples unchanged and rounds only the largest peaks symmetrically', () => {
  const curve=peakCurve();
  const last=curve.length-1;
  expect(curve[last]).toBeLessThan(10**(-1/20));
  expect(curve[last]).toBeGreaterThan(10**(-1.2/20));
  expect(curve.every((value,i) => {
    const x=2*i/last-1;
    return (Math.abs(x)>.75 || value===x) && value+curve[last-i]===0 &&
      (!i || value>curve[i-1] && value-curve[i-1]<=2/last);
  })).toBe(true);
});
