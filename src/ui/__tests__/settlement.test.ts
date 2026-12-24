import { describe, expect, it } from 'vitest';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../../data/campaign';
import { createFreshSave } from '../../engine/saveManager';
import type { BattleSummaryReport } from '../../types';
import { contributionShare, contributions, followingStage } from '../settlement';

describe('战报',()=>{
  it('keeps very small and near-exclusive shares distinct from zero or all',()=>{
    expect(contributionShare(0,0)).toBe('');
    expect(contributionShare(0,1)).toBe('');
    expect(contributionShare(1,2000)).toBe('<1%');
    expect(contributionShare(1,100)).toBe('1%');
    expect(contributionShare(2,3)).toBe('67%');
    expect(contributionShare(999,1000)).toBe('>99%');
    expect(contributionShare(25,25)).toBe('100%');
  });
  it('counts direct card effects exactly once and normalizes each bar against its metric',()=>{
    const report:BattleSummaryReport={
      winner:'player',rounds:4,cardsPlayed:5,exclusivesPlayed:1,treasuresActivated:3,
      arraysDeployed:0,guardiansTriggered:0,reactionsTriggered:1,
      cardDamage:151,cardShielding:80,cardHealing:12,
      unitReports:[{uid:'p0',deityId:'nezha',name:'哪吒',path:'martial',alive:true,hpPct:50,
        dealt:200,taken:24,healed:0,shielded:66,exclusiveCasts:1}],
    };
    const result=contributions(report);
    expect(result.rows).toHaveLength(2);
    expect(result.totals).toEqual({dealt:351,taken:24,healed:12,shielded:146});
    expect(result.peaks).toEqual({dealt:200,taken:24,healed:12,shielded:80});
  });
  it('continues through chapters, into endless, and at the active endless floor after a replay',()=>{
    const s=createFreshSave(0);
    expect(followingStage(s,CAMPAIGN_STAGES[2]).id).toBe('2-1');
    const finale=CAMPAIGN_STAGES.at(-1)!;
    s.clearedStages.push(finale.id);
    expect(followingStage(s,finale).id).toBe('endless-1');
    s.endlessFloor=7;
    expect(followingStage(s,finale).id).toBe('endless-7');
    expect(followingStage(s,buildEndlessStage(6)).id).toBe('endless-7');
  });
});
