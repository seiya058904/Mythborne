import { describe, expect, it } from 'vitest';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../../data/campaign';
import { createFreshSave } from '../../engine/saveManager';
import type { GlEngine } from '../../render/glEngine';
import type { BattleSummaryReport } from '../../types';
import { contributionShare, contributions, followingStage, settlement } from '../settlement';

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
    expect(result.metrics).toHaveLength(4);
    Object.assign(report.unitReports[0],{guarded:45,assist:78,control:2});
    const live=contributions(report);
    expect(live.metrics).toHaveLength(7);
    expect(live.totals).toEqual({...result.totals,guarded:45,assist:78,control:2});
    expect(live.rows.at(-1)?.guarded).toBeUndefined();
    expect(live.rows.at(-1)?.assist).toBeUndefined();
    expect(live.rows.at(-1)?.control).toBeUndefined();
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
  it('keeps every first-clear reward actionable alongside the seven measures and one next-stage action',()=>{
    const s=createFreshSave(0);
    s.clearedStages.push('5-3');
    const report:BattleSummaryReport={
      winner:'player',rounds:3,cardsPlayed:7,exclusivesPlayed:2,treasuresActivated:3,
      arraysDeployed:1,guardiansTriggered:1,reactionsTriggered:4,cardDamage:32,
      unitReports:[{uid:'p0',deityId:'nezha',name:'哪吒',path:'martial',alive:true,hpPct:43,
        dealt:325000,taken:6123,healed:0,shielded:0,exclusiveCasts:2,guarded:0,assist:40,control:3}],
    };
    const html=settlement(s,{cardFrames:{},propFrames:{}} as GlEngine,CAMPAIGN_STAGES.at(-1)!,{
      report,winner:report.winner,rounds:report.rounds,
      reward:{firstClear:true,gold:4160,jade:1220,source:2,bonusPack:'primordial',
        bonusTreasurePack:'chaos_vault',unlockedScrollIds:['art_divine_focus']},
    });
    for(const marker of ['+4,160','+1,220','data-result-source','data-result-gift="deity"',
      'data-result-gift="treasure"','data-result-scroll="art_divine_focus"','data-result-jump','325,032']) {
      expect(html).toContain(marker);
    }
    expect(html.match(/data-measure=/g)).toHaveLength(7);
    expect(html.match(/data-primary/g)).toHaveLength(1);
    expect(html).toContain('data-primary data-result-next="endless-1"');
  });
  it('distinguishes tied leaders, card contributions and zeroes and suggests only available reserves',()=>{
    const s=createFreshSave(0);
    const report:BattleSummaryReport={
      winner:'enemy',rounds:3,cardsPlayed:1,exclusivesPlayed:0,treasuresActivated:0,
      arraysDeployed:0,guardiansTriggered:0,reactionsTriggered:0,cardShielding:50,
      unitReports:[{uid:'p0',deityId:'nezha',name:'哪吒',path:'martial',alive:false,hpPct:0,
        dealt:50,taken:24,healed:0,shielded:0,exclusiveCasts:1}],
      cardDamage:50,
    };
    const render=()=>settlement(s,{cardFrames:{}} as GlEngine,CAMPAIGN_STAGES[0],{report,winner:report.winner,rounds:report.rounds});
    const html=render();
    expect(html).toContain('哪吒、战术牌并列 · 各占 50%');
    expect(html).toContain('战术牌 · 占 100%');
    expect(html).toContain('本局无治疗');
    expect(html).toContain('data-result-tab="formation">补充阵容');
    expect(html).toContain('id="btn-retry-battle"');
    report.rounds=25;
    expect(render()).toContain('data-result-tab="formation">补充阵容');
    expect(render()).not.toContain('演武时尽');
    report.rounds=30;
    expect(render()).not.toContain('久战不利');
    report.rounds=31;
    expect(render()).toContain('敌方攻击已增加 10%');
    report.rounds=32;
    expect(render()).toContain('敌方攻击已增加 20%');
    report.rounds=36;
    expect(render()).toContain('本轮雷劫为气血上限的 60%');
    report.rounds=3;
    s.roster={nezha:s.roster.nezha};
    expect(render()).not.toContain('补充阵容');
  });
  it('opens a ready ascension from both the defeat shortcut and ledger, never offers a capped upgrade',()=>{
    const s=createFreshSave(0);
    s.daoSource=9; s.roster.baize.level=50;
    s.clearedStages.push('4-3','5-3','endless-3');
    const report:BattleSummaryReport={
      winner:'enemy',rounds:32,cardsPlayed:4,exclusivesPlayed:1,treasuresActivated:3,
      arraysDeployed:0,guardiansTriggered:0,reactionsTriggered:1,
      unitReports:[{uid:'p0',deityId:'baize',name:'白泽',path:'martial',alive:false,hpPct:0,
        dealt:200,taken:24,healed:0,shielded:66,exclusiveCasts:1}],
    };
    const render=()=>settlement(s,{cardFrames:{}} as GlEngine,buildEndlessStage(3),{
      report,winner:report.winner,rounds:report.rounds,
    });
    const ready=render();
    expect(ready).toContain('证道 · 白泽');
    expect(ready.match(/data-result-hero="baize" data-result-rite/g)).toHaveLength(2);
    expect(ready).not.toContain('修行 · 白泽');
    s.roster.baize.awakened=true;
    const done=render();
    expect(done).not.toContain('data-result-rite');
    expect(done).toContain('白泽 · 查看成长');
    expect(done).not.toContain('修行 · 白泽');
  });
});
