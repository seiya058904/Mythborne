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

describe('证道 · 26 位神将的两重神相',()=>{
  it('keeps story companions separate from summon tiers and enemy forms',()=>{
    expect(new Set(PLAYABLE_DEITY_IDS)).toEqual(new Set([...Object.keys(CHAMPIONS),...SUMMON_DEITY_IDS]));
    expect(SUMMON_DEITY_IDS).toHaveLength(22);
    expect(PLAYABLE_DEITY_IDS.filter(id=>DEITIES[id].rarity===4)).toHaveLength(6);
    expect(PLAYABLE_DEITY_IDS.every(id=>DEITIES[id].rarity>=2)).toBe(true);
    for (const data of [ASCENSIONS,AWAKENING_GIFTS]) expect(new Set(Object.keys(data))).toEqual(new Set(PLAYABLE_DEITY_IDS));
    expect(new Set(PLAYABLE_DEITY_IDS.map(id=>deityAspect(id,true).title))).toHaveLength(26);
    expect(new Set(PLAYABLE_DEITY_IDS.map(id=>JSON.stringify(trialStage(id).enemies)))).toHaveLength(26);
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
      expect([v.cost,destiny.finish]).toEqual(
        destiny.tier==='神品'?[1,'gilt']:destiny.tier==='太初'?[4,'primordial']:[9,'iridescent']);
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
      expect(forecast.newPower).toBeGreaterThan(forecast.oldPower*1.2);
      const restored=migrateSaveSlot(JSON.parse(JSON.stringify(s)));
      expect(trialStatus(restored,id).state).toBe('complete');
      const {state}=createBattleState(stage,restored,134);
      expect(state.units[0]).toMatchObject({deityId:id,awakened:true,maxHp:forecast.newStats.hp});
      expect(state.units.filter(u=>u.team==='enemy').every(u=>!u.awakened)).toBe(true);
    }
  });
});
