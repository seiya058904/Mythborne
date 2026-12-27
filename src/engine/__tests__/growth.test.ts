import { describe, expect, it } from 'vitest';
import { deityAspect } from '../../data/apotheosis';
import { PLAYABLE_DEITY_IDS, SUMMON_DEITY_IDS } from '../../data/deities';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import { trainTeam, teamTraining, availableGrowth, forecastGrowth, purchaseGrowth } from '../growth';
import { advanceGrowth, deityGrowthMultiplier, growthCost, growthTotalCost } from '../progression';
import { createFreshSave, migrateSaveSlot } from '../saveManager';
import { ascend, trialStatus } from '../trials';

function training(id:string, gold:number) {
  const s=createFreshSave(0);
  s.gold=gold;
  s.roster[id]={id,level:1,realm:0,stars:1,skillLv:1};
  return s;
}

describe('修行报价与证道门槛',()=>{
  it('prices every standard deity and treasure at the original rate at every level',()=>{
    const regular=PLAYABLE_DEITY_IDS.filter(id=>id!=='hongjun'&&id!=='luohou');
    expect(regular).toHaveLength(30);
    expect(ALL_TREASURE_IDS).toHaveLength(24);
    for(const id of regular) {
      expect(deityGrowthMultiplier(id)).toBe(1);
      for(let lv=1;lv<50;lv++) expect(growthCost('deity',lv,id)).toBe(35+5*lv);
      expect(growthTotalCost('deity',id,1,50)).toBe(7840);
    }
    for(const id of ALL_TREASURE_IDS) {
      for(let lv=1;lv<20;lv++) expect(growthCost('treasure',lv,id)).toBe(70+15*lv);
      expect(growthTotalCost('treasure',id,1,20)).toBe(4180);
    }
    for(const [from,to] of [[0,50],[1,51],[2,1],[50,50],[1.5,4],[1,Infinity]]) {
      expect(growthTotalCost('deity','hongjun',from,to)).toBe(0);
    }
  });

  for(const [id,title] of [['hongjun','天道化身'],['luohou','无相魔祖']]) {
    it(id+' reprices all 49 levels for single, bulk and stale orders',()=>{
      const s=training(id,15679);
      const snapshot=structuredClone(s);
      expect(deityGrowthMultiplier(id)).toBe(2);
      const q=forecastGrowth(s,'deity',id,50)!;
      expect(q).toMatchObject({level:1,target:50,cap:50,reachable:49,cost:15680,shortfall:1});
      expect(purchaseGrowth(s,q)).toBe(false);
      expect(advanceGrowth(s,'deity',id,49)).toBe(false);
      expect(s).toEqual(snapshot);
      s.gold++;
      const full=forecastGrowth(s,'deity',id,50)!;
      expect(full).toMatchObject({reachable:50,shortfall:0});
      expect(purchaseGrowth(s,{...full,cost:7840})).toBe(false);
      expect(purchaseGrowth(s,full)).toBe(true);
      expect(purchaseGrowth(s,full)).toBe(false);
      expect(s.gold).toBe(0);
      expect(s.roster[id]).toEqual({id,level:50,realm:4,stars:5,skillLv:5});
      expect(forecastGrowth(s,'deity',id)).toMatchObject({cost:0,reachable:50,title:'圆满'});
      const steps=training(id,15680);
      for(let lv=1;lv<50;lv++) {
        const before=steps.gold;
        expect(advanceGrowth(steps,'deity',id,1)).toBe(true);
        expect(before-steps.gold).toBe(2*(35+5*lv));
      }
      expect(steps.roster[id]).toEqual(s.roster[id]);
      expect(steps.gold).toBe(0);
    });

    it(id+' offers upgrades only at the exact cost, including the next milestone',()=>{
      const s=training(id,79);
      expect(availableGrowth(s,'deity',id)).toEqual([]);
      expect(forecastGrowth(s,'deity',id)).toMatchObject({cost:80,reachable:1,shortfall:1});
      s.gold=80;
      expect(availableGrowth(s,'deity',id)).toEqual(['修行']);
      const quote=forecastGrowth(s,'deity',id)!;
      s.gold=79;
      expect(purchaseGrowth(s,quote)).toBe(false);
      expect(s.gold).toBe(79);
      s.gold=growthTotalCost('deity',id,1,10);
      expect(s.gold).toBe(1080);
      expect(availableGrowth(s,'deity',id)).toEqual(['突破']);
      expect(forecastGrowth(s,'deity',id,10)).toMatchObject({cost:1080,reachable:10,major:true});
      expect(advanceGrowth(s,'deity',id,9)).toBe(true);
      expect(s.gold).toBe(0);
      expect(forecastGrowth(s,'deity',id,50)).toMatchObject({cost:14600,reachable:10,shortfall:14600});
    });

    it(id+' preserves empty legacy slots and requires 50 levels and 15 sources exactly once',()=>{
      const raw=createFreshSave(0);
      raw.version=4;
      raw.formation=[null,null,null,null,null,null];
      raw.deckScrolls=[];
      raw.clearedStages=['4-3','5-3',...Array.from({length:12},(_,i)=>'endless-'+(3*(i+1)))];
      const s=migrateSaveSlot(raw);
      expect(SUMMON_DEITY_IDS).toContain(id);
      expect(deityAspect(id,true)).toMatchObject({title,tier:'太初'});
      expect(trialStatus(s,id)).toEqual({state:'missing',level:50,cost:15});
      expect(s.daoSource).toBe(15);
      expect(trialStatus(s,'boss_luohou').state).toBe('missing');
      expect(ascend(s,'boss_luohou',()=>true)).toBe(false);
      expect(forecastGrowth(s,'deity',id)).toBeNull();
      s.roster[id]={id,level:49,realm:4,stars:5,skillLv:5};
      expect(trialStatus(s,id).state).toBe('train');
      expect(ascend(s,id,()=>true)).toBe(false);
      s.gold=560;
      expect(advanceGrowth(s,'deity',id,1)).toBe(true);
      expect(s.gold).toBe(0);
      for(const balance of [14,-1,15.5,NaN,Infinity]) {
        s.daoSource=balance;
        expect(trialStatus(s,id).state).toBe('source');
        expect(ascend(s,id,()=>true)).toBe(false);
        expect(s.daoSource).toBe(balance);
      }
      s.daoSource=15;
      expect(availableGrowth(s,'deity',id)).toEqual(['证道']);
      const before=structuredClone(s);
      expect(ascend(s,id,()=>false)).toBe(false);
      expect(s).toEqual(before);
      expect(ascend(s,id,()=>true)).toBe(true);
      expect(s.daoSource).toBe(0);
      const restored=migrateSaveSlot(JSON.parse(JSON.stringify(s)));
      expect(restored.formation).toEqual(raw.formation);
      expect(restored.deckScrolls).toEqual([]);
      expect(trialStatus(restored,id).state).toBe('complete');
      expect(availableGrowth(restored,'deity',id)).toEqual([]);
      restored.daoSource=15;
      expect(ascend(restored,id,()=>true)).toBe(false);
      expect(restored.daoSource).toBe(15);
    });
  }
});

describe('布阵修行',()=>{
  it('预览不扣款，存档失败回滚，重复确认不二次扣款',()=>{
    const s=createFreshSave(0),original=structuredClone(s);
    const quote=teamTraining(s)!;
    expect(quote.reserves).toBe(false);
    expect(s).toEqual(original);
    expect(trainTeam(s,quote,()=>false)).toBe(false);
    expect(s).toEqual(original);
    expect(trainTeam(s,quote,()=>true)).toBe(true);
    expect(trainTeam(s,quote,()=>true)).toBe(false);
    expect(s.gold).toBe(original.gold-quote.cost);
    expect(s.formation).toEqual(original.formation);
    for(const x of quote.steps)expect((x.kind==='deity'?s.roster:s.treasures)[x.id].level).toBe(x.target);
  });
  it('主队与候补分开购买，不自动消耗道源',()=>{
    const s=createFreshSave(0);
    s.formation[0]=null;
    s.gold=500000;
    s.daoSource=50;
    expect(trainTeam(s,teamTraining(s)!,()=>true)).toBe(true);
    expect(s.roster.nezha.level).toBe(2);
    const bench=teamTraining(s)!;
    expect(bench.reserves).toBe(true);
    expect(trainTeam(s,bench,()=>true)).toBe(true);
    expect(s.roster.nezha.level).toBe(50);
    expect(s.roster.nezha.awakened).toBeFalsy();
    expect(s.daoSource).toBe(50);
    expect(teamTraining(s)).toBeNull();
  });
});
