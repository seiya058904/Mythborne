export { computeSynergies, getSynergyTier } from './bonds';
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
  return unit.team === 'player' && !unit.alive && (unit.revivals ?? 0) < 3;
}

export function isFrontRow(unit: Pick<BattleUnit, 'team' | 'slot'>): boolean {
  return unit.team === 'player' ? unit.slot <= 2 : unit.slot >= 3;
}

export function getStatus(unit: BattleUnit, kind: StatusKind): StatusEffect | undefined {
  return unit.statuses.find((s) => s.kind === kind && s.turns > 0);
}

export function getShieldTotal(unit: BattleUnit): number {
  return getStatus(unit, 'shield')?.value ?? 0; // Shields always merge into a single capped pool.
}

export function getTeamTreasurePassive(
  state: TreasureLoadout,
  key: TreasurePassiveKey,
): { treasureId: string; name: string; val: number } | null {
  for (const tid of state.equippedTreasureIds) {
    const tdef = TREASURES[tid];
    if (tdef && tdef.passiveKey === key) {
      const lv = state.equippedTreasureLevels[tid] || { level: 1, refine: 1 };
      return {
        treasureId: tid,
        name: tdef.name,
        val: getTreasurePassiveValue(tdef, lv.level, lv.refine),
      };
    }
  }
  return null;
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
