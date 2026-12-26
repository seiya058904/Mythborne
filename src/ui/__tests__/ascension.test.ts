import { expect, it } from 'vitest';
import { ASCENSIONS } from '../../data/apotheosis';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { ORIGIN_TARGETS } from '../../data/packs';
import { forecastGrowth, purchaseGrowth } from '../../engine/growth';
import { createFreshSave } from '../../engine/saveManager';
import { ascend, trialStatus } from '../../engine/trials';
import type { GlEngine } from '../../render/glEngine';
import { AscensionRite } from '../ascension';
import { growthPanel } from '../growthPanel';
import { fmt } from '../insignia';

it('pairs every playable hero with the matching title and two lines of ceremonial verse',()=>{
  const s=createFreshSave(0);
  for(const id of PLAYABLE_DEITY_IDS) {
    s.roster[id]={id,level:50,stars:5,realm:4,skillLv:5,awakened:true};
    const html=new AscensionRite(id,s,'replay',true).render({} as GlEngine,s);
    expect(html,id).toContain(DEITIES[id].name);
    expect(html,id).toContain(ASCENSIONS[id].title);
    expect(html,id).toMatch(/class="zenith-words"><span>[^<]{5}<\/span><span>[^<]{5}<\/span>/);
  }
});

it.each(PLAYABLE_DEITY_IDS)('shows the real training and ascension prices for %s before each spend',id=>{
  const s=createFreshSave(0);
  const gl={cardFrames:{}} as GlEngine;
  const plan=()=>new AscensionRite(id,s,'preview',true).render(gl,s);
  const target=ORIGIN_TARGETS.find(t=>t.id===id);
  if(target)expect(plan()).toContain(`定向进度 0 / ${fmt(target.goal)}`);
  s.roster[id]={id,level:1,stars:1,realm:0,skillLv:1};
  s.gold=0;
  const gate=trialStatus(s,id);
  const quote=forecastGrowth(s,'deity',id,gate.level)!;
  expect(plan()).toContain(`1 → ${gate.level} 级需 ${fmt(quote.cost)} 修为`);
  expect(growthPanel(quote,s)).toContain(`共需 ${fmt(quote.cost)} 修为`);
  s.gold=quote.cost;
  expect(purchaseGrowth(s,quote)).toBe(true);
  s.daoSource=gate.cost-1;
  expect(plan()).toContain('还差 1 枚道源');
  expect(plan()).not.toContain('pledge-cost');
  s.daoSource=gate.cost;
  const ready=plan();
  expect(ready).toContain(`持有 ${gate.cost} / 需 ${gate.cost} 枚`);
  expect(ready).toContain(`献上鸿蒙道源 <strong>× ${gate.cost}</strong>`);
  expect(ready).toContain(`确认消耗 ${gate.cost} 枚`);
  expect(ascend(s,id,()=>true)).toBe(true);
  expect(s.daoSource).toBe(0);
  expect(plan()).toContain('重温证道');
  for(const mode of ['earned','replay'] as const){
    expect(new AscensionRite(id,s,mode,true).render(gl,s)).toContain('zenith-words');
  }
});
