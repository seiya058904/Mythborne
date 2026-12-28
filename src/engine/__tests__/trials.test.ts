import { describe, expect, it } from 'vitest';
import { ASCENSIONS, deityAspect } from '../../data/apotheosis';
import { AWAKENING_GIFTS, CHAMPIONS } from '../../data/ascendantSkills';
import { DEITIES, PLAYABLE_DEITY_IDS, SUMMON_DEITY_IDS } from '../../data/deities';
import { SECRET_SCROLLS } from '../../data/scrolls';
import { createBattleState } from '../battleEngine';
import { formationPower } from '../power';
import { applyGrowthRank } from '../progression';
import { createFreshSave, migrateSaveSlot } from '../saveManager';
import { ascend, trialPreview, trialStage, trialStatus } from '../trials';

describe('证道 · 32 位神将的两重神相',()=>{
  it('keeps story companions separate from summon tiers and enemy forms',()=>{
    expect(new Set(PLAYABLE_DEITY_IDS)).toEqual(new Set([...Object.keys(CHAMPIONS),...SUMMON_DEITY_IDS]));
    expect(PLAYABLE_DEITY_IDS).toHaveLength(32);
    expect(SUMMON_DEITY_IDS).toHaveLength(28);
    expect(PLAYABLE_DEITY_IDS.filter(id=>DEITIES[id].rarity===4)).toHaveLength(8);
    expect(PLAYABLE_DEITY_IDS.every(id=>DEITIES[id].rarity>=2)).toBe(true);
    for (const data of [ASCENSIONS,AWAKENING_GIFTS]) expect(new Set(Object.keys(data))).toEqual(new Set(PLAYABLE_DEITY_IDS));
    expect(new Set(PLAYABLE_DEITY_IDS.map(id=>deityAspect(id,true).title))).toHaveLength(32);
    expect(new Set(PLAYABLE_DEITY_IDS.map(id=>JSON.stringify(trialStage(id).enemies)))).toHaveLength(32);
  });
  it('uses the normal primordial and iridescent gates for the expanded summon roster',()=>{
    const s=createFreshSave(0);
    for(const id of ['xifang','donghuang','yuhuang','kunpeng','fuxi']) {
      const origin=id==='xifang';
      expect(SUMMON_DEITY_IDS).toContain(id);
      expect(deityAspect(id).tier).toBe(origin?'洪荒':'神品');
      expect(deityAspect(id,true).tier).toBe(origin?'太初':'天曜');
      expect(trialStatus(s,id)).toEqual({state:'missing',level:origin?45:40,cost:origin?9:4});
    }
  });
  it.each([true,false])('loads Fuxi under the current rules without changing ownership or balances (awakened=%s)',awakened=>{
    const raw=createFreshSave(0);
    raw.version=5;
    raw.roster.fuxi={id:'fuxi',level:45,realm:4,stars:5,skillLv:5,...(awakened?{awakened:true}:{})};
    raw.formation=[null,'fuxi',null,null,null,null];
    raw.deckScrolls=[];
    raw.daoSource=4;
    const s=migrateSaveSlot(JSON.parse(JSON.stringify(raw)));
    expect(s.roster.fuxi).toEqual(raw.roster.fuxi);
    expect(s.formation).toEqual(raw.formation);
    expect(s.deckScrolls).toEqual([]);
    expect(s.gold).toBe(raw.gold);
    expect(s.daoSource).toBe(4);
    expect(trialStatus(s,'fuxi')).toEqual({level:40,cost:4,state:awakened?'complete':'ready'});
    expect(ascend(s,'fuxi',()=>false)).toBe(false);
    expect(s.daoSource).toBe(4);
    expect(ascend(s,'fuxi',()=>true)).toBe(!awakened);
    const restored=migrateSaveSlot(JSON.parse(JSON.stringify(s)));
    expect(restored.roster.fuxi).toMatchObject({level:45,awakened:true});
    expect(restored.daoSource).toBe(awakened?4:0);
  });
  it('changes the appearance and powers once, without trial or deployment requirements',()=>{
    for(const id of PLAYABLE_DEITY_IDS) {
      const s=createFreshSave(0), stage=trialStage(id), base=deityAspect(id),destiny=deityAspect(id,true);
      expect(destiny.title).not.toBe(base.title);
      expect(destiny.artId).toBe(base.artId+'_awakened');
      expect(SECRET_SCROLLS[stage.enemyArrayId!].arraySpec).toBeDefined();
      expect(stage.enemies.every(e=>DEITIES[e.deityId] && !DEITIES[e.deityId].playable)).toBe(true);
      expect(stage.enemies.filter(e=>e.isBoss).length).toBe(ASCENSIONS[id].rank==='legend'||ASCENSIONS[id].rank==='origin'?2:1);
      s.formation=[null,null,null,null,null,null];
      // Compare the single-card forecast before any equipped relic bonuses.
      s.equippedTreasures=[null,null,null];
      s.roster[id]={id,level:1,realm:0,stars:1,skillLv:1};
      const v=trialStatus(s,id);
      expect(v.state).toBe('train');
      const gate = id==='hongjun'||id==='luohou' ? [50,15,'primordial'] : {
        gold:[30,1,'gilt'],prism:[40,4,'iridescent'],legend:[50,9,'iridescent'],origin:[45,9,'primordial'],
      }[ASCENSIONS[id].rank];
      expect([v.level,v.cost,destiny.finish]).toEqual(gate);
      expect(stage.recommendedLv).toBe(v.level);
      expect(stage.enemies.every(e=>e.level===v.level)).toBe(true);
      s.roster[id].level=v.level;applyGrowthRank(s.roster[id]);
      expect(trialStatus(s,id).state).toBe('source');
      s.daoSource=v.cost-1;
      expect(ascend(s,id,()=>true)).toBe(false);
      s.daoSource++;
      expect(ascend(s,id,()=>false)).toBe(false);
      expect(s.daoSource).toBe(v.cost);
      expect(trialStatus(s,id).state).toBe('ready');
      s.formation[0]=id;
      expect(trialStatus(s,id).state).toBe('ready');
      const forecast=trialPreview(s,id);
      const before=formationPower(s).total;
      expect(before).toBe(forecast.oldTeam);
      expect(ascend(s,id,()=>true)).toBe(true);
      expect(ascend(s,id,()=>true)).toBe(false);
      expect(s.totalWins).toBe(0);
      expect(s.daoSource).toBe(0);
      expect(s.clearedStages).toEqual([]);
      expect(formationPower(s).total).toBe(forecast.newTeam);
      expect(forecast.newPower).toBeGreaterThan(forecast.oldPower);
      const restored=migrateSaveSlot(JSON.parse(JSON.stringify(s)));
      expect(trialStatus(restored,id).state).toBe('complete');
      const {state}=createBattleState(stage,restored,134);
      // Awakened Hongjun opens round one with three layers of team vitality.
      const hp=Math.round(forecast.newStats.hp*1.2);
      expect(state.units[0]).toMatchObject({deityId:id,awakened:true,maxHp:hp+(id==='hongjun'?Math.round(hp*.24):0)});
      expect(state.units.filter(u=>u.team==='enemy').every(u=>!u.awakened)).toBe(true);
    }
  });
});
