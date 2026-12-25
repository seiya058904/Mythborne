import { describe, expect, it } from 'vitest';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../../data/campaign';
import { accessibleStages, nextStage, stagePrizes, suggestFormation } from '../campaignPlan';
import { applyPreset, claimBattleVictory, createFreshSave, saveCurrentAsPreset } from '../saveManager';

describe('出征 → 奖励 → 养成', () => {
  it('keeps V2 chapter access, with the latest and previous endless floors', () => {
    const s = createFreshSave(0);
    expect(accessibleStages(s)).toHaveLength(15);
    expect(nextStage(s).id).toBe('1-1');
    s.clearedStages.push(...CAMPAIGN_STAGES.map(v=>v.id));
    expect(nextStage(s).id).toBe('endless-1');
    s.endlessFloor=15;
    s.clearedStages.push('endless-14');
    expect(accessibleStages(s).slice(15).map(v=>v.id)).toEqual(['endless-14','endless-15']);
    expect(nextStage(s).id).toBe('endless-15');
  });
  it('pays exactly the preview on first and repeat clears with no duplicate unlocks', () => {
    const s=createFreshSave(0);
    for (const stage of [...CAMPAIGN_STAGES,buildEndlessStage(1),buildEndlessStage(3)]) {
      for (const pass of [0,1]) {
        const { unlocks,...reward }=stagePrizes(s,stage);
        expect(reward.firstClear).toBe(!pass);
        const before=structuredClone(s);
        expect(claimBattleVictory(s,stage,stage.id+pass)).toMatchObject({ ...reward, unlockedScrollNames:unlocks.map(v=>v.name) });
        for (const k of ['gold','jade'] as const) {
          expect(s[k]-before[k]).toBe(reward[k]);
        }
        const id = reward.companion;
        const joined = id ? { [id]: { id, level:1, stars:1, realm:0, skillLv:1 } } : {};
        expect(s.roster).toEqual({ ...before.roster, ...joined });
        expect(s.treasures).toEqual(before.treasures);
        for (const k of ['elixir','spiritStone','scroll','essence','experience']) expect(reward).not.toHaveProperty(k);
        expect(s.unlockedScrolls).toEqual([...before.unlockedScrolls,...unlocks.map(v=>v.id)]);
      }
    }
    expect(s.unlockedScrolls).toHaveLength(18);
    expect(Object.keys(s.roster)).toContain('wen_zhong');
    expect(Object.keys(s.roster)).toHaveLength(10);
  });
  it('leaves all five presets intact until a specific replacement is requested', () => {
    const s=createFreshSave(0);
    while (s.presets.length<5) saveCurrentAsPreset(s,'第二队');
    const before=structuredClone(s.presets);
    expect(saveCurrentAsPreset(s,'第六队')).toBeNull();
    expect(s.presets).toEqual(before);
    expect(new Set(s.presets.map(v=>v.id)).size).toBe(5);
    s.deckScrolls=[];
    expect(saveCurrentAsPreset(s,'仅神将灵宝',s.presets[0].id)).toMatchObject({ deckScrolls:[] });
    expect(s.presets.slice(1)).toEqual(before.slice(1));
    s.deckScrolls=['array_bagua'];
    expect(applyPreset(s,s.presets[0].id)).toBe(true);
    expect(s.deckScrolls).toEqual([]);
  });
  it('fills both rows with six unique owned heroes when available', () => {
    const s = createFreshSave(0);
    s.roster.sun_wukong = { ...s.roster.nezha, id:'sun_wukong' };
    for (const stage of CAMPAIGN_STAGES) {
      const ids = suggestFormation(s,stage).filter(Boolean);
      expect(new Set(ids).size).toBe(6);
      expect(ids.sort()).toEqual(Object.keys(s.roster).sort());
    }
  });
  it('previews valid unique formations even with fewer than five deities', () => {
    const s=createFreshSave(0);
    for (const id of Object.keys(s.roster)) {
      for (const stage of CAMPAIGN_STAGES) {
        const ids=suggestFormation(s,stage).filter(Boolean);
        expect(new Set(ids).size).toBe(Object.keys(s.roster).length);
      }
      delete s.roster[id];
    }
  });
});
