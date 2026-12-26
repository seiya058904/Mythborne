import { describe,expect,it } from 'vitest';
import { DEITIES } from '../../data/deities';
import { impactGrade,impactReference } from '../impactScale';

const hero=(id:string,level:number)=>({
  deityId:id,atk:DEITIES[id].baseStats.atk*level,skillLv:1,level
});

describe('field-relative impact',()=>{
  it('keeps superior attack visible instead of normalizing each hero by their own output',()=>{
    const a=hero('luohou',50),b=hero('zhu_bajie',50);
    expect(a.atk).toBeGreaterThan(b.atk);
    expect(impactReference(a,'basic',120)).toBeCloseTo(impactReference(b,'basic',120));
  });
  it('lets a new hero land a storm and a veteran land an ordinary hit',()=>{
    const fresh=impactReference(hero('nezha',1),'basic',230);
    const grown=impactReference(hero('nezha',50),'basic',230);
    expect(fresh*5).toBeLessThan(grown);
    expect(impactGrade(fresh*5/fresh,.1)).toBe('storm');
    expect(impactGrade(grown/grown,.1)).toBe('gold');
    expect(impactReference(hero('nezha',1),'basic',500)).toBeLessThan(fresh);
  });
  it('paces the four grades and keeps a cheap one-shot below the top grade',()=>{
    expect([1,1.5,2.4,5].map(v=>impactGrade(v,.18))).toEqual(['gold','violet','prism','storm']);
    expect(impactGrade(.6,1)).toBe('prism');
    expect(impactGrade(3,.7)).toBe('storm');
    expect(impactGrade(2.5,1)).toBe('storm');
    expect(impactReference(undefined,'basic',300)).toBe(0);
  });
});
