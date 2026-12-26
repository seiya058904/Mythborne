import { ASCENSIONS } from '../data/apotheosis';
import { DEITIES } from '../data/deities';
import { TREASURES } from '../data/treasures';
import type { OwnedDeity, OwnedTreasure, SaveSlotData } from '../types';

export interface ComputedStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  critDmg: number;
}

export type GrowthKind = 'deity' | 'treasure';

export function growthCap(kind: GrowthKind): 50 | 20 {
  return kind === 'deity' ? 50 : 20;
}

/** The milestone belongs to the level just reached. Lv.10 is already rank 2. */
export function growthRank(kind: GrowthKind, level: number): number {
  if (!Number.isFinite(level)) return 1;
  return 1 + Math.min(4, Math.max(0, Math.floor(level / (kind === 'deity' ? 10 : 5))));
}

// These two share the usual birth and ascension tiers with other heroes.
// Their higher requirements belong to the playable IDs, never to the tier.
const higherTraining = { multiplier: 2, level: 50, cost: 15 } as const;

export function trainingOverride(id: string) {
  return id === 'hongjun' || id === 'luohou' ? higherTraining : undefined;
}

export function deityGrowthMultiplier(id: string): number {
  return trainingOverride(id)?.multiplier ?? 1;
}

/** A two-argument query gives the standard rate. Price owned cards by ID. */
export function growthCost(kind: GrowthKind, level: number, id = ''): number {
  if (!Number.isInteger(level) || level < 1 || level >= growthCap(kind)) return 0;
  return kind === 'deity' ? (35 + 5 * level) * deityGrowthMultiplier(id) : kind === 'treasure' ? 70 + 15 * level : 0;
}

/** Also supports previews for heroes not yet in the collection. */
export function growthTotalCost(kind: GrowthKind, id: string, from: number, to: number): number {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to <= from || to > growthCap(kind)) return 0;
  let cost = 0;
  for (let level = from; level < to; level++) cost += growthCost(kind, level, id);
  return cost;
}

/** Called by acquisition, save migration and purchases only. A historical build
 * may already have advanced one track beyond the new level's minimum. */
export function applyGrowthRank(owned: OwnedDeity | OwnedTreasure): void {
  if ('refine' in owned) {
    owned.refine = Math.max(owned.refine, growthRank('treasure', owned.level));
  } else {
    const rank = growthRank('deity', owned.level);
    owned.realm = Math.max(owned.realm, rank - 1);
    owned.stars = Math.max(owned.stars, rank);
    owned.skillLv = Math.max(owned.skillLv, rank);
  }
}

/** An entire selection succeeds or fails together, including across milestones.
 * Callers can use the same operation on a copy for the exact purchase preview. */
export function advanceGrowth(save: SaveSlotData, kind: GrowthKind, id: string, count: number): boolean {
  if (!Number.isSafeInteger(count) || count <= 0 || !Number.isSafeInteger(save.gold) || save.gold < 0) return false;
  if (kind !== 'deity' && kind !== 'treasure') return false;
  const inventory = kind === 'deity' ? save.roster : save.treasures;
  if (!Object.hasOwn(inventory, id) || (kind === 'deity' ? !DEITIES[id]?.playable : !Object.hasOwn(TREASURES, id))) return false;
  const item = inventory[id];
  if (!item || item.id !== id || !Number.isInteger(item.level) || item.level < 1 ||
      count > growthCap(kind) - item.level || ('refine' in item) !== (kind === 'treasure')) return false;
  const ranks = 'refine' in item ? [item.refine] : [item.stars, item.skillLv, item.realm + 1];
  if (ranks.some(rank => !Number.isInteger(rank) || rank < 1 || rank > 5)) return false;
  const cost = growthTotalCost(kind, id, item.level, item.level + count);
  if (cost <= 0 || cost > save.gold) return false;
  save.gold -= cost;
  item.level += count;
  applyGrowthRank(item);
  return true;
}

export function computeDeityStats(owned: OwnedDeity): ComputedStats {
  const def = DEITIES[owned.id];
  if (!def) {
    return { hp: 1000, atk: 120, def: 80, spd: 100, crit: 0.15, critDmg: 1.5 };
  }
  const lvScale = 1 + (owned.level - 1) * 0.088;
  const starScale = 1 + (owned.stars - 1) * 0.14;
  const realmScale = 1 + owned.realm * 0.16;
  const path = owned.awakened && ASCENSIONS[owned.id];
  const ascent = path ? { gold: 1.27, prism: 1.32, legend: 1.39, origin: 1.29 }[path.rank] : 1;
  const mult = lvScale * starScale * realmScale * ascent;

  const hp = Math.round(def.baseStats.hp * mult);
  const atk = Math.round(def.baseStats.atk * mult);
  const armor = Math.round(def.baseStats.def * (1 + (owned.level - 1) * 0.068) * starScale * realmScale * ascent);
  const spd = Math.round(def.baseStats.spd + owned.realm * 3 + (owned.stars - 1) * 2);
  const crit = Math.min(0.85, def.baseStats.crit + (owned.stars - 1) * 0.025 + owned.realm * 0.015);
  const critDmg = def.baseStats.critDmg + (owned.stars - 1) * 0.06 + (owned.skillLv - 1) * 0.04;

  return { hp, atk, def: armor, spd, crit, critDmg };
}
