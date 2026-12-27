import { describe,expect,it } from 'vitest';
import { createFreshSave } from '../../engine/saveManager';
import { PLAYABLE_DEITY_IDS } from '../../data/deities';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { createBattleState } from '../../engine/battleEngine';
import { assess } from '../../engine/skillValue';
import { cardPower,formationPower,tacticPower } from '../../engine/power';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import { ALL_SCROLL_IDS } from '../../data/scrolls';
import { treasureAdjustment, scrollAdjustment } from '../../engine/powerCalibration';
import type { GlEngine } from '../../render/glEngine';
import { deityPowerAxes,partyPreview,powerLedger,squadSeal } from '../powerDisplay';
import { entry } from '../catalogue';
import { fmt } from '../insignia';

describe('神将五维、图鉴和战术牌库使用同一份估值',()=>{
  it('校准表覆盖完整图鉴，并保留机制估值的主要权重',()=>{
    for(const [data,ids,cap] of [
      [treasureAdjustment,ALL_TREASURE_IDS,36],
      [scrollAdjustment,ALL_SCROLL_IDS,22],
    ] as const){
      expect(Object.keys(data).sort()).toEqual([...ids].sort());
      for(const v of Object.values(data))expect(Math.abs(v)).toBeLessThanOrEqual(cap);
    }
  });
  it('伏羲证道后的自带阵法激活河图洛书，明细与战力一致',()=>{
    const s=createFreshSave(0);
    const gl={cardFrames:{},treasureFrames:{},propFrames:{}} as GlEngine;
    s.roster.fuxi={id:'fuxi',level:50,stars:5,realm:4,skillLv:5,awakened:false};
    s.formation=['fuxi'];
    s.treasures.luo_shu_hetu={id:'luo_shu_hetu',level:10,refine:3};
    s.equippedTreasures=['luo_shu_hetu',null,null,null];
    s.deckScrolls=[];
    expect(formationPower(s).treasures).toBe(0);
    expect(powerLedger(s,gl)).toContain('被动暂未计入');
    s.roster.fuxi.awakened=true;
    expect(formationPower(s).treasures).toBeGreaterThan(0);
    expect(powerLedger(s,gl)).not.toContain('被动暂未计入');
  });
  it('灵宝助阵按不同受益者计算，不给空位或重复神将加分',()=>{
    const s=createFreshSave(0);
    s.treasures.jade_disc_fate={id:'jade_disc_fate',level:20,refine:5};
    s.equippedTreasures=['jade_disc_fate','jade_disc_fate',null,null];
    s.formation=['nezha',null,'nezha'];
    const links=()=>formationPower(s).links.filter(l=>l.name.includes('造化玉碟'));
    expect(links()).toHaveLength(0);
    s.formation[2]='yang_jian';
    expect(links()).toHaveLength(1);
  });
  it('尚未拥有的神将也能打开五维；初相与证道各有适用提示',()=>{
    const save=createFreshSave(0);
    save.roster={};
    for(const id of PLAYABLE_DEITY_IDS){
      const html=deityPowerAxes(save,id);
      expect(html,id).not.toMatch(/undefined|NaN|Infinity/);
      expect(html.match(/data-axis=/g),id).toHaveLength(5);
      expect(entry(save,'deity',id).power,id).toBe(cardPower(save,'deity',id).total);
    }
    for(const id of ['hongjun','luohou']){
      expect(deityPowerAxes(save,id)).toContain(id==='hongjun'?'每轮叠天道':'队友受疗减弱');
      if(id==='luohou') expect(deityPowerAxes(save,id)).toContain('全队增攻');
      save.roster[id]={id,level:50,stars:5,realm:4,skillLv:5,awakened:true};
      const summary=assess(save.roster[id]);
      expect(deityPowerAxes(save,id)).toContain(id==='hongjun'?'满层绝技与专属穿盾':'满血复生');
      expect(summary.profile.aid).toBeGreaterThan(0);
      expect(entry(save,'deity',id).power).toBe(summary.total);
    }
  });
  it('双祖、三清同阵时专属牌只入账一次，换下鸿钧同时失去两项羁绊',()=>{
    const save=createFreshSave(0);
    const roster=['pangu','luohou','tongtian','laojun','yuanshi','hongjun'];
    for(const id of roster) save.roster[id]={id,level:50,stars:5,realm:4,skillLv:5,awakened:true};
    save.formation=roster;
    const p=formationPower(save);
    const {state}=createBattleState(CAMPAIGN_STAGES[0],save,127);
    const cards=[...state.hand,...state.drawPile];
    expect(cards.filter(c=>c.category==='deity').map(c=>c.sourceId).sort()).toEqual([...roster].sort());
    expect(p.deck).toBe(cards.reduce((s,c)=>s+tacticPower(save,c.category,c.sourceId),0));
    expect(p.deities+p.exclusives).toBe(roster.reduce((s,id)=>s+entry(save,'deity',id).power,0));
    expect(p.bonds).toBe([...p.characterBonds,...p.links].reduce((s,x)=>s+x.score,0));
    expect(squadSeal(save)).toContain(fmt(p.total));
    const preview=partyPreview(save,{...save,formation:[...roster.slice(0,-1),null]});
    expect(preview).toContain('紫霄传道失效');
    expect(preview).toContain('道魔之争失效');
    expect(preview).not.toContain('三清同道失效');
  });
  it('西方二圣证道后可给队伍提供净衣联动，已有净衣也只计一次',()=>{
    const save=createFreshSave(0);
    const lineup=['donghuang','xifang','kunpeng','yuhuang','fuxi','guanyin'];
    for(const id of [...lineup,'sha_wujing'])save.roster[id]={id,level:50,stars:5,realm:4,skillLv:5,awakened:id!=='xifang'};
    save.formation=[...lineup];
    const wards=()=>formationPower(save).links.filter(x=>x.name.includes('戒印'));
    expect(wards()).toHaveLength(0);
    save.roster.xifang.awakened=true;
    expect(wards()).toHaveLength(1);
    for(const id of lineup){
      const stat=assess(save.roster[id]);
      expect(entry(save,'deity',id).power).toBe(stat.total);
      expect(stat.total).toBe(Object.values(stat.profile).reduce((n,x)=>n+x,0));
    }
    expect(deityPowerAxes(save,'xifang')).toContain('回复12怒');
    expect(deityPowerAxes(save,'kunpeng')).toContain('闪避后连击两次');
    expect(deityPowerAxes(save,'donghuang')).toContain('反震还会回怒');
    expect(deityPowerAxes(save,'yuhuang')).toContain('全队蓄势');
    save.formation[0]='sha_wujing';
    expect(wards()).toHaveLength(1);
    save.formation=['xifang'];
    expect(wards()).toHaveLength(0);
  });
});
