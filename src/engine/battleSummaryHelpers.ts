export { computeSynergies, getSynergyTier } from './bonds';
import { DEITIES } from '../data/deities';
import { describeFormation, describeGuardian, SECRET_SCROLLS } from '../data/scrolls';
import { getTreasurePassiveValue, TREASURES } from '../data/treasures';
import { HAND_LIMIT } from './handRules';
import type {
  BattleState,
  BattleUnit,
  PathType,
  StatusEffect,
  StatusKind,
  TreasurePassiveKey,
} from '../types';

export type TreasureLoadout = Pick<BattleState, 'equippedTreasureIds' | 'equippedTreasureLevels'>;

/** Death intercepts never leave the field and therefore do not spend a revival. */
export function canRevive(unit: BattleUnit): boolean {
  return unit.team === 'player' && !unit.alive && !unit.thunderFallen && (unit.revivals ?? 0) < 3;
}

export function isFrontRow(unit: Pick<BattleUnit, 'team' | 'slot'>): boolean {
  return unit.team === 'player' ? unit.slot <= 2 : unit.slot >= 3;
}

export const FRONT_HP = 1.2;
export function rowStrike(unit: BattleUnit): number {
  if (isFrontRow(unit)) return 1;
  return DEITIES[unit.deityId]?.role === 'damage' ? 1.20 : 1.12;
}

export function openingHp(hp: number, front: boolean) {
  return Math.round(Math.round(hp) * (front ? FRONT_HP : 1));
}

// Preserve the remaining fraction, including revival state. A change of rank is not healing.
export function reposition(unit: Pick<BattleUnit, 'slot'|'hp'|'maxHp'|'alive'|'daoVitality'|'vitalityBonus'>, slot: number) {
  // Only the player's shift scroll can change slots during combat.
  const from = unit.slot < 3;
  unit.slot = slot;
  if (from === (slot < 3)) return;
  const ratio = from ? 1 / FRONT_HP : FRONT_HP;
  const oldMax = unit.maxHp;
  const base = oldMax - (unit.daoVitality ?? 0) - (unit.vitalityBonus ?? 0);
  if (unit.daoVitality) unit.daoVitality = Math.round(unit.daoVitality * ratio);
  if (unit.vitalityBonus) unit.vitalityBonus = Math.round(unit.vitalityBonus * ratio);
  unit.maxHp = Math.round(base * ratio) + (unit.daoVitality ?? 0) + (unit.vitalityBonus ?? 0);
  unit.hp = unit.alive ? Math.max(1, Math.round(unit.hp * unit.maxHp / oldMax)) : 0;
}

export function getStatus(unit: BattleUnit, kind: StatusKind): StatusEffect | undefined {
  // Spell and damage resolution ask for individual effects many times per hit.
  // Walk the live list without allocating a predicate or caching expiring effects.
  for (const status of unit.statuses) if (status.kind === kind && status.turns > 0) return status;
}

export function getShieldTotal(unit: BattleUnit): number {
  return getStatus(unit, 'shield')?.value ?? 0; // Shields always merge into a single capped pool.
}

// One treasure per passive. Index the static definitions only, so substitutions
// and level changes are visible even if a caller mutates a loadout in place.
const treasureByPassive = new Map(Object.values(TREASURES).map(t => [t.passiveKey, t]));
export function getTeamTreasurePassive(
  state: TreasureLoadout,
  key: TreasurePassiveKey,
): { treasureId: string; name: string; val: number } | null {
  const tdef = treasureByPassive.get(key);
  if (!tdef || !state.equippedTreasureIds.includes(tdef.id)) return null;
  const lv = state.equippedTreasureLevels[tdef.id];
  return {
    treasureId: tdef.id,
    name: tdef.name,
    val: getTreasurePassiveValue(tdef, lv?.level ?? 1, lv?.refine ?? 1),
  };
}

export function formationScale(state: TreasureLoadout, team: BattleUnit['team']) {
  return team === 'player' ? 1 + (getTeamTreasurePassive(state, 'array_fortify')?.val ?? 0) : 1;
}

export function getFormationDetails(state: TreasureLoadout, scrollId: string, team: BattleUnit['team'] = 'player') {
  const spec = SECRET_SCROLLS[scrollId]?.arraySpec;
  if (!spec) return null;
  return describeFormation(spec.effectKey, formationScale(state, team) - 1, team === 'enemy');
}

export function getGuardianDetails(state: TreasureLoadout, scrollId: string) {
  const spec = SECRET_SCROLLS[scrollId]?.guardianSpec;
  if (!spec) return null;
  const boost = getTeamTreasurePassive(state, 'guardian_empower')?.val ?? 0;
  return describeGuardian(spec.effectKey, boost);
}

export function pickBestArrayAnchor(
  state: Pick<BattleState, 'units'>,
  team: 'player' | 'enemy',
  preferredPath: PathType | 'any',
): BattleUnit | null {
  const allies = state.units.filter((u) => u.alive && u.team === team);
  return selectAnchor(allies, preferredPath);
}

export function selectAnchor<T extends Pick<BattleUnit, 'deityId' | 'team' | 'slot' | 'atk' | 'maxHp' | 'path'>>(
  allies: readonly T[], preferredPath: PathType | 'any',
): T | null {
  if (allies.length === 0) return null;
  if (preferredPath === 'any') return [...allies].sort((a, b) => b.atk - a.atk || a.slot - b.slot)[0];
  const matching = allies.filter((u) => u.path === preferredPath);
  const pool = matching.length > 0 ? matching : allies;
  return [...pool].sort((a, b) => {
    if (preferredPath === 'martial' && isFrontRow(a) !== isFrontRow(b)) return isFrontRow(a) ? -1 : 1;
    const scoreA = a.maxHp + a.atk * 8;
    const scoreB = b.maxHp + b.atk * 8;
    return scoreB - scoreA || a.slot - b.slot;
  })[0];
}

export function openingHandSize(deckSize: number): number {
  return Math.min(HAND_LIMIT, deckSize);
}
