import { describe, expect, it } from 'vitest';
import { forecastGrowth, purchaseGrowth } from '../../engine/growth';
import { createFreshSave } from '../../engine/saveManager';
import { joinGrowth, type GrowthRun } from '../growthRun';
import { cultivationButton, growthPanel } from '../growthPanel';
import { fmt } from '../insignia';

describe('growth feedback while tapping',()=>{
  for (const [kind,id,steps] of [
    ['deity','nezha',[9,10,11,12]],
    ['treasure','fantian_yin',[4,5,6,8]],
  ] as const) {
    it(`distinguishes the missing amount from the full ${kind} purchase cost`,()=>{
      const s=createFreshSave(0);
      s.gold=1;
      const q=forecastGrowth(s,kind,id,steps.at(-1))!;
      const button=cultivationButton(q);
      expect(button).toContain(`data-cost="${q.cost}"`);
      expect(button).toContain('disabled');
      expect(button.replace(/<[^>]+>/g,'')).toBe(`修为还差${fmt(q.cost-s.gold)}`);
      expect(growthPanel(q,s)).toContain(`共需 ${fmt(q.cost)} 修为`);
      s.gold=q.cost;
      const exact=cultivationButton(forecastGrowth(s,kind,id,q.target)!);
      expect(exact).not.toContain('disabled');
      expect(exact.replace(/<[^>]+>/g,'')).toBe(q.title+fmt(q.cost));
    });
    it(`carries the earned ${kind} milestone and totals from first to final purchase`,()=>{
      const s=createFreshSave(0);
      s.gold=50000;
      const expected=forecastGrowth(s,kind,id,steps.at(-1))!;
      let run:GrowthRun|undefined;
      for(const n of steps) {
        const q=forecastGrowth(s,kind,id,n)!;
        expect(purchaseGrowth(s,q)).toBe(true);
        const copy=structuredClone(q);
        run=joinGrowth(q,run);
        expect(q).toEqual(copy);
      }
      expect(run).toMatchObject({count:steps.length,party:expected.party,
        title:expected.title,major:true,rewards:expected.rewards,level:expected.level,target:expected.target});
      expect(run?.gains).toHaveLength(expected.gains.length);
      expect(run?.gains).toEqual(expect.arrayContaining(expected.gains));
      expect(s.gold).toBe(50000-expected.cost);
    });
  }
  it('separates changes of card, level and intervening formation',()=>{
    const s=createFreshSave(0);
    const first=forecastGrowth(s,'deity','nezha')!;
    expect(purchaseGrowth(s,first)).toBe(true);
    const commit=joinGrowth(first);
    const next=forecastGrowth(s,'deity','nezha')!;
    for(const old of [ {...commit,id:'baize'}, {...commit,target:commit.target-1},
      {...commit,party:{...commit.party,after:1}} ]) {
      expect(joinGrowth(next,old)).toEqual(joinGrowth(next));
    }
  });
});
