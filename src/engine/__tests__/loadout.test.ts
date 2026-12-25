import { describe, expect, it } from 'vitest';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import { PLAYABLE_DEITY_IDS } from '../../data/deities';
import { createFreshSave } from '../saveManager';
import { availableGrowth, forecastGrowth, purchaseGrowth, growthPath } from '../growth';
import { applyLineup, canUndoLineup, propose, undoLineup } from '../loadout';

describe('阵容编辑器', () => {
  it('moves or swaps a deployed card, without mutating a save or preset', () => {
    const s = createFreshSave(0);
    const before = structuredClone(s);
    expect(propose(s, 'deity', 4, 'nezha')).toMatchObject({ ok: true, action: 'swap',
      draft: { formation: ['yunxiao','zhu_bajie',null,'yang_jian','nezha','baize'] } });
    expect(propose(s, 'deity', 2, 'nezha')).toMatchObject({ ok: true, action: 'move',
      draft: { formation: [null,'zhu_bajie','nezha','yang_jian','yunxiao','baize'] } });
    expect(propose(s, 'treasure', 2, 'fantian_yin')).toMatchObject({ ok: true, action: 'swap',
      draft: { equippedTreasures: ['merit_golden_lotus','dinghai_pearls','fantian_yin',null] } });
    expect(propose(s, 'treasure', 0, null)).toMatchObject({ ok: true, action: 'remove' });
    expect(s).toEqual(before);
  });
  it('undoes consecutive swaps without rolling back progression, presets or another profile', () => {
    const s=createFreshSave(0), other=createFreshSave(1);
    const before=structuredClone(s);
    for (const [slot,id] of [[1,'nezha'],[2,'nezha']] as const) {
      const result=propose(s,'deity',slot,id);
      if (!result.ok) throw new Error(result.reason);
      applyLineup(s,result.draft);
    }
    s.gold++;
    s.presets[0].name='新阵';
    expect(canUndoLineup(other)).toBe(false);
    expect(canUndoLineup(s)).toBe(true);
    expect(undoLineup(s)).toBe(true);
    expect(s.formation[1]).toBe('nezha');
    expect(undoLineup(s)).toBe(true);
    expect(s.formation).toEqual(before.formation);
    expect(s.gold).toBe(before.gold+1);
    expect(s.presets[0].name).toBe('新阵');
    expect(undoLineup(s)).toBe(false);
  });
  it('allows six heroes and rejects locked, duplicate and out-of-range assignments', () => {
    const s = createFreshSave(0);
    expect(propose(s,'deity',0,'sun_wukong').ok).toBe(false);
    s.roster.sun_wukong = { ...s.roster.nezha, id: 'sun_wukong' };
    expect(propose(s,'deity',2,'sun_wukong').ok).toBe(true);
    expect(propose(s,'deity',6,'sun_wukong').ok).toBe(false);
    expect(propose(s,'deity',0,'sun_wukong')).toMatchObject({ ok: true, action: 'replace' });
    expect(propose(s,'deity',0,'nezha').ok).toBe(false);
    expect(propose(s,'treasure',-1,null).ok).toBe(false);
    expect(propose(s,'scroll',4,null).ok).toBe(false);
    expect(propose(s,'scroll',0,'art_golden_elixir').ok).toBe(false);
    s.deckScrolls = [];
    expect(propose(s,'scroll',3,'array_bagua')).toMatchObject({ ok: true, destination: 0, draft: { deckScrolls: ['array_bagua'] } });
  });
});
describe('统一成长',()=>{
  it('crosses multiple milestones with one charge, then rejects a stale repeat',()=>{
    const s=createFreshSave(0);
    s.gold=50000;
    const before=structuredClone(s);
    const chosen=forecastGrowth(s,'deity','nezha',20)!;
    expect(chosen).toMatchObject({major:true,target:20,level:2,shortfall:0});
    expect(s).toEqual(before);
    expect(purchaseGrowth(s,chosen)).toBe(true);
    expect(s.roster.nezha).toMatchObject({level:20,realm:2,stars:3,skillLv:3});
    expect(purchaseGrowth(s,chosen)).toBe(false);
    expect(s.gold).toBe(before.gold-chosen.cost);
  });
  it('shows unaffordable outcomes without mutating the slot',()=>{
    const s=createFreshSave(0);
    s.gold=0;
    const before=structuredClone(s);
    const q=forecastGrowth(s,'treasure','fantian_yin',20)!;
    expect(q.shortfall).toBe(q.cost);
    expect(q.gains.length).toBeGreaterThan(1);
    expect(purchaseGrowth(s,q)).toBe(false);
    expect(availableGrowth(s,'treasure','fantian_yin')).toEqual([]);
    expect(s).toEqual(before);
    expect(forecastGrowth(s,'scroll','array_bagua')).toBeNull();
  });
  it('reconciles all tiers and caps across the catalogue',()=>{
    const s=createFreshSave(0);
    for (const kind of ['deity','treasure'] as const) {
      for(const id of kind==='deity'?PLAYABLE_DEITY_IDS:ALL_TREASURE_IDS) {
        s.gold=25000;
        if(kind==='deity') s.roster[id]={id,level:1,realm:0,stars:1,skillLv:1};
        else s.treasures[id]={id,level:1,refine:1};
        for(const dest of growthPath(kind)) {
          const q=forecastGrowth(s,kind,id,dest)!;
          expect(q.gains.length).toBeGreaterThan(0);
          expect(q.gains.every(g=>g.after>g.before)).toBe(true);
          const gold=s.gold;
          expect(purchaseGrowth(s,q)).toBe(true);
          expect(s.gold).toBe(gold-q.cost);
          expect((kind==='deity'?s.roster:s.treasures)[id].level).toBe(dest);
        }
        expect(availableGrowth(s,kind,id)).toHaveLength(0);
        expect(purchaseGrowth(s,forecastGrowth(s,kind,id)!)).toBe(false);
      }
    }
  });
});
