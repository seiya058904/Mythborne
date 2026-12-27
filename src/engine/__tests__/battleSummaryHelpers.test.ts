import { describe, expect, it } from 'vitest';
import { getTreasurePassiveValue, TREASURES } from '../../data/treasures';
import { getTeamTreasurePassive, type TreasureLoadout } from '../battleSummaryHelpers';

describe('Combat passive lookup', () => {
  it('indexes unique passive definitions but always uses the live loadout and progression', () => {
    const loadout: TreasureLoadout = { equippedTreasureIds: [], equippedTreasureLevels: {} };
    const definitions = Object.values(TREASURES);
    expect(new Set(definitions.map(t => t.passiveKey)).size).toBe(definitions.length);
    for (const t of definitions) {
      expect(getTeamTreasurePassive(loadout, t.passiveKey)).toBeNull();
      loadout.equippedTreasureIds.push(t.id);
      const read = () => getTeamTreasurePassive(loadout, t.passiveKey);
      expect(read()).toEqual({
        treasureId: t.id, name: t.name, val: getTreasurePassiveValue(t, 1, 1),
      });
      const owned = { level: 13, refine: 2 };
      loadout.equippedTreasureLevels[t.id] = owned;
      expect(read()?.val).toBe(getTreasurePassiveValue(t, 13, 2));
      owned.refine = 5;
      expect(read()?.val).toBe(getTreasurePassiveValue(t, 13, 5));
      loadout.equippedTreasureIds.pop();
      expect(read()).toBeNull();
    }
  });
});
