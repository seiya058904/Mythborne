import { DEITIES, FACTION_INFO } from '../data/deities';
import { describeFormation, describeGuardian, SECRET_SCROLLS } from '../data/scrolls';
import { getTreasurePassiveValue, TREASURES } from '../data/treasures';
import type {
  ActiveSynergy,
  BattleState,
  BattleUnit,
  FactionId,
  PathType,
  StatusEffect,
  StatusKind,
  TreasurePassiveKey,
} from '../types';

export type TreasureLoadout = Pick<BattleState, 'equippedTreasureIds' | 'equippedTreasureLevels'>;

export function isFrontRow(unit: BattleUnit): boolean {
  return unit.team === 'player' ? unit.slot <= 2 : unit.slot >= 3;
}

export function getStatus(unit: BattleUnit, kind: StatusKind): StatusEffect | undefined {
  return unit.statuses.find((s) => s.kind === kind && s.turns > 0);
}

export function getShieldTotal(unit: BattleUnit): number {
  return getStatus(unit, 'shield')?.value ?? 0; // Shields always merge into a single capped pool.
}

export function computeSynergies(deityIds: string[]): ActiveSynergy[] {
  const counts: Record<FactionId, number> = { primordial: 0, chan: 0, jie: 0, west: 0 };
  for (const id of deityIds) {
    const def = DEITIES[id];
    if (def) counts[def.faction] += 1;
  }
  const res: ActiveSynergy[] = [];
  (Object.keys(FACTION_INFO) as FactionId[]).forEach((fid) => {
    const info = FACTION_INFO[fid];
    const count = counts[fid];
    if (count > 0) {
      const tier: 0 | 1 | 2 = count >= info.tier2Need ? 2 : count >= info.tier1Need ? 1 : 0;
      res.push({
        faction: fid,
        count,
        tier,
        name: info.name,
        bonusText: tier === 2 ? info.tier2Desc : tier === 1 ? info.tier1Desc : `需${info.tier1Need}人激活`,
      });
    }
  });
  return res.sort((a, b) => b.tier - a.tier || b.count - a.count);
}

export function getSynergyTier(syns: ActiveSynergy[], faction: FactionId): 0 | 1 | 2 {
  return syns.find((s) => s.faction === faction)?.tier ?? 0;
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

export function getFormationDetails(state: TreasureLoadout, scrollId: string, team: BattleUnit['team'] = 'player') {
  const spec = SECRET_SCROLLS[scrollId]?.arraySpec;
  if (!spec) return null;
  const fortify = team === 'player' ? getTeamTreasurePassive(state, 'array_fortify')?.val ?? 0 : 0;
  return describeFormation(spec.effectKey, fortify, team === 'enemy');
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
  return deckSize >= 13 ? 5 : 4;
}
