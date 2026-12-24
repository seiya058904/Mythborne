import { DEITIES } from '../data/deities';
import { TREASURES, TREASURE_TIER_INFO } from '../data/treasures';
import type { OwnedDeity, OwnedTreasure, SaveSlotData } from '../types';

export interface ComputedStats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  critDmg: number;
  power: number;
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

/** Price of the next level. A completed or invalid entry cannot be purchased. */
export function growthCost(kind: GrowthKind, level: number): number {
  if (!Number.isInteger(level) || level < 1 || level >= growthCap(kind)) return 0;
  return kind === 'deity' ? 35 + 5 * level : kind === 'treasure' ? 70 + 15 * level : 0;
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
  let cost = 0;
  for (let i = 0; i < count; i++) cost += growthCost(kind, item.level + i);
  if (cost > save.gold) return false;
  save.gold -= cost;
  item.level += count;
  applyGrowthRank(item);
  return true;
}

export function computeDeityStats(owned: OwnedDeity): ComputedStats {
  const def = DEITIES[owned.id];
  if (!def) {
    return { hp: 1000, atk: 120, def: 80, spd: 100, crit: 0.15, critDmg: 1.5, power: 500 };
  }
  const lvScale = 1 + (owned.level - 1) * 0.088;
  const starScale = 1 + (owned.stars - 1) * 0.14;
  const realmScale = 1 + owned.realm * 0.16;
  const mult = lvScale * starScale * realmScale;

  const hp = Math.round(def.baseStats.hp * mult);
  const atk = Math.round(def.baseStats.atk * mult);
  const armor = Math.round(def.baseStats.def * (1 + (owned.level - 1) * 0.068) * starScale * realmScale);
  const spd = Math.round(def.baseStats.spd + owned.realm * 3 + (owned.stars - 1) * 2);
  const crit = Math.min(0.85, def.baseStats.crit + (owned.stars - 1) * 0.025 + owned.realm * 0.015);
  const critDmg = def.baseStats.critDmg + (owned.stars - 1) * 0.06 + (owned.skillLv - 1) * 0.04;
  const power = Math.round(hp * 0.45 + atk * 3.8 + armor * 2.4 + spd * 2 + owned.skillLv * 90);

  return { hp, atk, def: armor, spd, crit, critDmg, power };
}

export function getTreasurePower(owned: OwnedTreasure): number {
  const def = TREASURES[owned.id];
  if (!def) return 0;
  const tierBase = [280, 440, 680, 960][TREASURE_TIER_INFO[def.tier].rank] || 300;
  return Math.round(tierBase * (1 + (owned.level - 1) * 0.05 + (owned.refine - 1) * 0.16));
}

export function getFormationPower(save: SaveSlotData): number {
  let total = 0;
  for (const id of save.formation) {
    if (id && save.roster[id]) {
      total += computeDeityStats(save.roster[id]).power;
    }
  }
  for (const tid of save.equippedTreasures || []) {
    if (tid && save.treasures?.[tid]) {
      total += getTreasurePower(save.treasures[tid]);
    }
  }
  return total;
}
