import { afterEach, describe, expect, it, vi } from 'vitest';
import { forecastGrowth, purchaseGrowth } from '../../engine/growth';
import { createFreshSave } from '../../engine/saveManager';
import { joinGrowth, type GrowthRun } from '../growthRun';
import { cultivationButton, growthPanel } from '../growthPanel';
import { fmt } from '../insignia';
import { GrowthEffect } from '../growthEffect';
import { PowerDisplay } from '../powerDisplay';

afterEach(()=>vi.unstubAllGlobals());

describe('growth feedback while tapping',()=>{
  it.each(['view change','timeout'])('lands the actual amount on %s even with animation frames suspended',trigger=>{
    const save=createFreshSave(0);
    const q=forecastGrowth(save,'deity','nezha')!;
    const gain=q.gains.find(g=>g.label==='战力')!;
    const party={textContent:''},card={textContent:''};
    const remove=vi.fn(), later=vi.fn();
    vi.stubGlobal('window',{setTimeout:later});
    vi.stubGlobal('matchMedia',()=>({matches:false}));
    vi.stubGlobal('requestAnimationFrame',vi.fn());
    vi.stubGlobal('cancelAnimationFrame',vi.fn());
    vi.stubGlobal('document',{
      querySelector:()=>({append:vi.fn()}),
      querySelectorAll:(s:string)=>[s==='[data-squad-total]'?party:card],
      createElement:()=>({
        setAttribute:vi.fn(),style:{setProperty:vi.fn()},isConnected:true,remove,
        querySelector:()=>({classList:{add:vi.fn()},replaceChildren:vi.fn()}),
      }),
    });
    const power=new PowerDisplay();
    power.change({save,settings:{reducedMotion:false},sound:{playPower:vi.fn()},showToast:vi.fn()},
      q.party.before,q.party.after,q.title,q);
    expect(party.textContent).toBe(fmt(q.party.before));
    expect(card.textContent).toBe(fmt(gain.before));
    if(trigger==='timeout')later.mock.calls[0][0]();
    else power.settle();
    expect(party.textContent).toBe(fmt(q.party.after));
    expect(card.textContent).toBe(fmt(gain.after));
    expect(remove).toHaveBeenCalledTimes(1);
  });
  for (const [kind,id,steps] of [
    ['deity','nezha',[9,10,11,12]],
    ['treasure','fantian_yin',[4,5,6,8]],
  ] as const) {
    it(`shows exactly one sign on the ${kind} receipt`,()=>{
      const s=createFreshSave(0);
      const run=joinGrowth(forecastGrowth(s,kind,id)!);
      const gain=run.gains.find(g=>g.label==='战力')!;
      const before=vi.fn();
      const stage={append:vi.fn()};
      const detail={querySelector:()=>({before})};
      vi.stubGlobal('window',{setTimeout:()=>0});
      vi.stubGlobal('document',{
        body:{classList:{contains:()=>true}},
        createElement:()=>({setAttribute:vi.fn()}),
        querySelector:(q:string)=>q==='.exhibit'?stage:detail,
      });
      new GrowthEffect().play(run,1,false);
      const html=before.mock.calls[0][0].innerHTML;
      expect(html).toContain(`单卡 +${fmt(gain.after-gain.before)}`);
      expect(html).not.toMatch(/[+−-]{2}\d/);
    });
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
