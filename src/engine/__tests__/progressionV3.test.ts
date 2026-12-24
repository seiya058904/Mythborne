import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { createBattleState } from '../battleEngine';
import { advanceGrowth, growthCap, growthCost, growthRank } from '../progression';
import { createFreshSave, migrateSaveSlot } from '../saveManager';

describe('统一修行与灵宝强化', () => {
  for (const [kind, id, cap, milestone, total] of [
    ['deity', 'nezha', 50, 10, 7840],
    ['treasure', 'fantian_yin', 20, 5, 4180],
  ] as const) {
    it(kind + ' charges the exact same amount in bulk and individually, including every milestone', () => {
      const s = createFreshSave(0);
      s.roster.nezha.level = 1;
      const before = structuredClone(s);
      s.gold = total;
      const bulk = structuredClone(s);
      expect(growthCap(kind)).toBe(cap);
      for (let level = 1; level <= cap; level++) {
        const rank = Math.min(5, Math.floor(level / milestone) + 1);
        expect(growthRank(kind, level)).toBe(rank);
        if (kind === 'deity') {
          expect(s.roster[id]).toEqual({ id, level, stars: rank, realm: rank - 1, skillLv: rank });
          expect(s.treasures).toEqual(before.treasures);
        } else {
          expect(s.treasures[id]).toEqual({ id, level, refine: rank });
          expect(s.roster).toEqual(before.roster);
        }
        if (level === cap) break;
        const oldGold = s.gold;
        expect(advanceGrowth(s, kind, id, 1)).toBe(true);
        expect(oldGold - s.gold).toBe(growthCost(kind, level));
      }
      expect(s.gold).toBe(0);
      expect(s.jade).toBe(before.jade);
      expect(advanceGrowth(bulk, kind, id, cap - 1)).toBe(true);
      expect(bulk).toEqual(s);
      expect(growthCost(kind, cap)).toBe(0);
      bulk.gold = 99999;
      expect(advanceGrowth(bulk, kind, id, 1)).toBe(false);
      expect(bulk).toEqual({ ...s, gold: 99999 });
    });

    it(kind + ' rejects a shortfall of even one point, over-cap batches and invalid requests atomically', () => {
      const s = createFreshSave(0);
      s.roster.nezha.level = 1;
      s.gold = total - 1;
      const before = structuredClone(s);
      for (const count of [0, -1, 1.1, Infinity, NaN, cap - 1, cap, Number.MAX_SAFE_INTEGER]) {
        expect(advanceGrowth(s, kind, id, count)).toBe(false);
      }
      for (const unknown of ['__proto__', 'constructor', 'bad-id', 'toString', '']) {
        expect(advanceGrowth(s, kind, unknown, 1)).toBe(false);
      }
      for (const level of [0, 1.1, Infinity, NaN, cap + 1]) expect(growthCost(kind, level)).toBe(0);
      expect(s).toEqual(before);
      for (const gold of [NaN, Infinity, 60.7, -1]) {
        const corrupt = { ...s, gold };
        expect(advanceGrowth(corrupt, kind, id, 1)).toBe(false);
        expect(corrupt).toEqual({ ...before, gold });
      }
    });
  }

  it('rejects inconsistent inventory identities or malformed progression without deducting funds', () => {
    const s = createFreshSave(0);
    s.roster.nezha.id = 'yang_jian';
    s.roster.baize.stars = 9;
    s.roster.zhu_bajie.realm = NaN;
    s.treasures.fantian_yin.refine = 0;
    const before = structuredClone(s);
    expect(advanceGrowth(s, 'deity', 'nezha', 1)).toBe(false);
    expect(advanceGrowth(s, 'deity', 'baize', 1)).toBe(false);
    expect(advanceGrowth(s, 'deity', 'zhu_bajie', 1)).toBe(false);
    expect(advanceGrowth(s, 'treasure', 'fantian_yin', 1)).toBe(false);
    expect(advanceGrowth(s, 'deity', 'fantian_yin', 1)).toBe(false);
    expect(advanceGrowth(s, 'treasure', 'nezha', 1)).toBe(false);
    expect(s).toEqual(before);
  });

  it('retains each higher historical rank after a purchase and a second reload', () => {
    const raw = createFreshSave(0);
    raw.version = 2;
    Object.assign(raw.roster.nezha, { level: 9, realm: 4, stars: 3, skillLv: 1 });
    Object.assign(raw.treasures.fantian_yin, { level: 4, refine: 4 });
    const s = migrateSaveSlot(raw);
    expect(advanceGrowth(s, 'deity', 'nezha', 1)).toBe(true);
    expect(advanceGrowth(s, 'treasure', 'fantian_yin', 1)).toBe(true);
    expect(s.roster.nezha).toEqual({ id: 'nezha', level: 10, realm: 4, stars: 3, skillLv: 2 });
    expect(s.treasures.fantian_yin).toEqual({ id: 'fantian_yin', level: 5, refine: 4 });
    expect(migrateSaveSlot(s)).toEqual(s);
  });

  it('uses explicit values in battle fixtures without normalizing the caller or altering combat rank', () => {
    const raw = createFreshSave(0);
    raw.roster.nezha.level = 20;
    raw.treasures.fantian_yin.level = 15;
    const snapshot = structuredClone(raw);
    const { state } = createBattleState(CAMPAIGN_STAGES[0], raw, 123);
    expect(raw).toEqual(snapshot);
    expect(state.units.find(u => u.deityId === 'nezha')).toMatchObject({ level: 20, realm: 0, stars: 1, skillLv: 1 });
    expect(state.equippedTreasureLevels.fantian_yin).toEqual({ level: 15, refine: 1 });
    const loaded = migrateSaveSlot(raw);
    expect(loaded.roster.nezha).toMatchObject({ level: 20, realm: 2, stars: 3, skillLv: 3 });
    expect(loaded.treasures.fantian_yin).toMatchObject({ level: 15, refine: 4 });
  });
});
