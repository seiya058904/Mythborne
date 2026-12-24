import { describe, expect, it } from 'vitest';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import { PLAYABLE_DEITY_IDS } from '../../data/deities';
import { createFreshSave } from '../saveManager';
import { availableGrowth, forecastGrowth, growthOptions, growthSelection, planGrowth } from '../growth';
import { propose } from '../loadout';

describe('阵容编辑器', () => {
  it('moves or swaps a deployed card, without mutating a save or preset', () => {
    const s = createFreshSave(0);
    const before = structuredClone(s);
    expect(propose(s, 'deity', 4, 'nezha')).toMatchObject({ ok: true, action: 'swap',
      draft: { formation: ['yunxiao','zhu_bajie',null,'yang_jian','nezha','baize'] } });
    expect(propose(s, 'deity', 2, 'nezha')).toMatchObject({ ok: true, action: 'move',
      draft: { formation: [null,'zhu_bajie','nezha','yang_jian','yunxiao','baize'] } });
    expect(propose(s, 'treasure', 2, 'fantian_yin')).toMatchObject({ ok: true, action: 'swap',
      draft: { equippedTreasures: ['merit_golden_lotus','dinghai_pearls','fantian_yin'] } });
    expect(propose(s, 'treasure', 0, null)).toMatchObject({ ok: true, action: 'remove' });
    expect(s).toEqual(before);
  });
  it('blocks locked and sixth heroes, duplicate slots and out-of-range positions', () => {
    const s = createFreshSave(0);
    expect(propose(s,'deity',0,'sun_wukong').ok).toBe(false);
    s.roster.sun_wukong = { ...s.roster.nezha, id: 'sun_wukong' };
    expect(propose(s,'deity',2,'sun_wukong').ok).toBe(false);
    expect(propose(s,'deity',0,'sun_wukong')).toMatchObject({ ok: true, action: 'replace' });
    expect(propose(s,'deity',0,'nezha').ok).toBe(false);
    expect(propose(s,'treasure',-1,null).ok).toBe(false);
    expect(propose(s,'scroll',4,null).ok).toBe(false);
    expect(propose(s,'scroll',0,'art_golden_elixir').ok).toBe(false);
    s.deckScrolls = [];
    expect(propose(s,'scroll',3,'array_bagua')).toMatchObject({ ok: true, destination: 0, draft: { deckScrolls: ['array_bagua'] } });
  });
});
describe('成长费用和收益', () => {
  it('limits batch upgrades by realm and uses the real price for the prompt', () => {
    const s = createFreshSave(0);
    s.gold = s.elixir = 5000;
    s.roster.nezha.level = 8;
    expect(availableGrowth(s,'deity','nezha')).toEqual(['升级','研习']);
    const p = planGrowth(s,'deity','nezha','five')!;
    expect(p.option.count).toBe(2);
    expect(p.draft.roster.nezha.level).toBe(10);
    expect(s.roster.nezha.level).toBe(8);
    expect(availableGrowth(p.draft,'deity','nezha')).toEqual(['突破','研习']);
    expect(planGrowth(p.draft,'deity','nezha','realm')!.gains).toContainEqual({ label: '等级上限', before: 10, after: 20 });
    s.gold = 0;
    expect(availableGrowth(s,'deity','nezha')).toEqual([]);
    expect(planGrowth(s,'deity','nezha','five')).toBeNull();
  });
  it('keeps the button locked to its original action after spending the last batch',()=>{
    const s=createFreshSave(0);
    s.roster.nezha.level=8;
    s.gold=s.elixir=5000;
    const after=planGrowth(s,'deity','nezha','five')!.draft;
    const options=growthOptions(after,'deity','nezha');
    expect(growthSelection(options,'five')).toMatchObject({key:'five',reason:'先突破境界'});
    expect(growthSelection(options,null).key).toBe('realm');
    expect(planGrowth(after,'deity','nezha','five')).toBeNull();
  });
  it('forecasts an unaffordable upgrade without allowing its draft to be applied',()=>{
    const s=createFreshSave(0);
    s.gold=s.roster.nezha.shards=0;
    const before=structuredClone(s);
    const benefits=forecastGrowth(s,'deity','nezha','star');
    expect(benefits.length).toBeGreaterThan(1);
    expect(planGrowth(s,'deity','nezha','star')).toBeNull();
    expect(s).toEqual(before);
    s.gold=s.roster.nezha.shards=5000;
    expect(planGrowth(s,'deity','nezha','star')!.gains).toEqual(benefits);
  });
  it('reconciles every enabled action with its actual debit across the catalogue', () => {
    const s = createFreshSave(0);
    s.gold = s.elixir = s.essence = s.scroll = s.spiritStone = 50000;
    for (const kind of ['deity','treasure'] as const) {
      for (const id of kind === 'deity' ? PLAYABLE_DEITY_IDS : ALL_TREASURE_IDS) {
        if (kind === 'deity') s.roster[id] = { ...s.roster.nezha, id, shards: 800 };
        else s.treasures[id] = { ...s.treasures.fantian_yin, id, shards: 800 };
        const before = structuredClone(s);
        for (const opt of growthOptions(s, kind, id)) {
          const plan = planGrowth(s, kind, id, opt.key);
          if (opt.reason) { expect(plan).toBeNull(); continue; }
          const { draft, gains } = plan!;
          expect(gains.every(g => g.after > g.before)).toBe(true);
          for (const c of opt.costs) {
            const remaining = c.currency === 'shards' ? (kind === 'deity' ? draft.roster : draft.treasures)[id].shards : draft[c.currency];
            expect(c.held - remaining).toBe(c.total);
          }
        }
        expect(s).toEqual(before);
      }
    }
  });
});
