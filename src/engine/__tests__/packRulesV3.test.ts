import { describe, expect, it } from 'vitest';
import { PLAYABLE_DEITY_IDS, RARITY_INFO } from '../../data/deities';
import { PACK_TIERS, rollPackCards } from '../../data/packs';
import { ALL_TREASURE_IDS, rollTreasurePack, TREASURE_PACK_TIERS, TREASURE_TIER_INFO } from '../../data/treasures';

describe('Pack guarantees and displayed duplicate rewards', () => {
  it('the sixth treasure is supreme or higher even when it is the last slot of the innate chest', () => {
    // 23% is within the 24% bronze bucket, yet outside the 22% innate guarantee upgrade.
    const chest = rollTreasurePack('innate', 2, 0, new Set(), () => 0.23);
    expect(chest.pulls.map((p) => p.tier)).toEqual(['postnatal', 'postnatal', 'postnatal', 'supreme']);
    expect(chest.nextPitySupreme).toBe(0);
    const both = rollTreasurePack('innate', 2, 16, new Set(), () => 0.23);
    expect(both.pulls[3].tier).toBe('chaos');
    expect([both.nextPitySupreme, both.nextPityChaos]).toEqual([0, 0]);
  });

  it('zero is a legal roll but never selects a zero-weight entry', () => {
    const heroes = rollPackCards('primordial', 0, 0, new Set(), () => 0);
    const relics = rollTreasurePack('chaos_vault', 0, 0, new Set(), () => 0);
    expect(heroes.pulls.every((p) => PACK_TIERS.primordial.weights[p.rarity] > 0)).toBe(true);
    expect(relics.pulls.every((p) => TREASURE_PACK_TIERS.chaos_vault.weights[p.tier] > 0)).toBe(true);
    expect(heroes.pulls[0].rarity).toBe(2);
    expect(relics.pulls[0].tier).toBe('innate');
  });

  it('honors exact fifth and sixtieth thresholds and converts duplicates consistently at every rarity', () => {
    const both = rollPackCards('bronze', 2, 57, new Set(), () => 0);
    expect(both.pulls[2].rarity).toBe(4);
    expect([both.nextPityEpic, both.nextPityLegend]).toEqual([0, 0]);
    expect(rollPackCards('bronze', 2, 56, new Set(), () => 0).nextPityLegend).toBe(59);
    expect(rollPackCards('bronze', 2, 32, new Set(), () => 0).nextPityLegend).toBe(35);
    expect(rollPackCards('bronze', 2, 0, new Set(), () => 0).pulls[2].rarity).toBeGreaterThanOrEqual(3);
    const heroTiers = new Set<number>();
    const treasureTiers = new Set<string>();
    for (const roll of [0, 0.35, 0.71, 0.85, 0.94, 0.96, 0.9999]) {
      const heroes = rollPackCards('bronze', 0, 0, new Set(PLAYABLE_DEITY_IDS), () => roll);
      const relics = rollTreasurePack('postnatal', 0, 0, new Set(ALL_TREASURE_IDS), () => roll);
      for (const p of heroes.pulls) {
        expect(p.growthGained).toBe(5 * RARITY_INFO[p.rarity].shardValue);
        heroTiers.add(p.rarity);
      }
      for (const p of relics.pulls) {
        expect(p.growthGained).toBe(5 * TREASURE_TIER_INFO[p.tier].shardValue + TREASURE_TIER_INFO[p.tier].essenceValue);
        treasureTiers.add(p.tier);
      }
    }
    expect(heroTiers).toEqual(new Set([2, 3, 4]));
    expect(treasureTiers.size).toBe(4);
  });
});
