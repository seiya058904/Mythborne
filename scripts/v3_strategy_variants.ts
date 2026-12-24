// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
import type { StageDef } from '../src/types';
import { round, stage } from './v3_strategy_tools';
export const encounters = ['3-2', '3-3', '4-2', '5-2'] as const;
export type Id = typeof encounters[number];
export const selectedSets: Record<Id, number> = { '3-2': 0, '3-3': 12, '4-2': 6, '5-2': 0 };
export const validation = process.env.V3_VALIDATION === '1';
export const variants = {
  '3-2': [0.92, 1.18, 1.42, 1.68],
  '3-3': [
    [[1.24, 1.18], [1.56, 1.35], [1.24, 1.18], [1.18, 1.18]],
    [[1.14, 1.22], [1.28, 1.34], [1.14, 1.22], [1.12, 1.35]],
    [[1.12, 1.34], [1.16, 1.48], [1.12, 1.34], [1.10, 1.56]],
    [[1.06, 1.45], [1.14, 1.56], [1.06, 1.45], [1.12, 1.80]],
    [[1.12, 1.24], [1.20, 1.30], [1.12, 1.18], [1.12, 1.18]],
    [[1.12, 1.24], [1.20, 1.30], [1.12, 1.18], [1.12, 1.18]],
    [[1.08, 1.24], [1.10, 1.18], [1.08, 1.24], [1.08, 1.24]],
    [[1.02, 1.22], [1.12, 1.14], [1.02, 1.18], [1.08, 1.38]],
    [[0.88, 1.20], [1.12, 1.05], [1.00, 1.42], [1.00, 1.42]],
    [[0.88, 1.20], [1.12, 1.05], [1.00, 1.42], [1.00, 1.42]],
    [[0.86, 1.16], [1.02, 1.05], [0.96, 1.28], [0.96, 1.28]],
    [[0.88, 1.20], [1.12, 1.05], [0.88, 1.20], [1.00, 1.42]],
    [[0.90, 1.20], [1.12, 1.05], [1.00, 1.52], [1.00, 1.52]],
    [[0.88, 1.20], [1.18, 1.12], [1.00, 1.60], [1.00, 1.60]],
    [[0.90, 1.20], [1.12, 1.14], [0.94, 1.58], [0.94, 1.58]],
    [[0.90, 1.20], [1.10, 1.10], [1.00, 1.70], [1.00, 1.70]],
  ],
  '4-2': [0.96, 1.2, 1.44, 1.68, 0.96, 1.04, 1.04, 1.08, 1.08, 1.08, 1.24, 1.24, 1.12, 1.20, 1.28, 1.20],
  extraWardenAttack: [0.96, 1.28, 1.6, 1.9, 0, 1.24, 1.44, 1.44, 1.28, 1.36, 1.52, 1.52],
  '5-2': [1, 1.2, 1.4, 1.6],
};
export function candidate(id: Id, set: number): StageDef {
  const base = stage(id);
  const enemies = base.enemies.slice(0, id === '4-2' ? 4 : 5).map((u, i) => {
    if (id === '3-3') {
      const [hpMult, atkMult] = variants[id][set][i];
      if (i === 2) return { ...u, hpMult, atkMult,
        deityId: set >= 4 && set !== 7 && set !== 11 ? 'enemy_thunder_warden' : 'enemy_sky_guard',
        slot: [4, 6, 8, 10].includes(set) || set >= 12 ? 2 : 5 };
      return { ...u, hpMult, atkMult };
    }
    if (id === '3-2' && u.deityId === 'enemy_thunder_warden') return { ...u, atkMult: variants[id][set] };
    if (id === '4-2' && i < 2) {
      if (i === 0 && [9, 10, 11, 14, 15].includes(set)) return { ...u, deityId: 'enemy_sky_guard', slot: 4, hpMult: set >= 14 ? 0.78 : 1, atkMult: 1 };
      if (set === 12 || (i === 1 && [11, 13, 14].includes(set))) {
        return { ...u, deityId: 'enemy_thunder_warden', slot: i === 0 ? 3 : 5, hpMult: 1.04, atkMult: variants[id][set] };
      }
      return { ...u, slot: i === 0 ? 3 : 5, deityId: 'enemy_chaos_fiend', hpMult: 1.04, atkMult: variants[id][set] };
    }
    if (id === '5-2' && (i === 2 || i === 4)) return { ...u, atkMult: round((i === 2 ? 0.98 : 0.96) * variants[id][set]) };
    return u;
  });
  if (id === '4-2' && set === 8) {
    enemies.push({ deityId: 'enemy_sky_guard', slot: 4, level: 22, hpMult: 1, atkMult: 1.08 });
  } else if (id === '4-2' && set >= 4) {
    enemies.push({ deityId: 'enemy_thunder_warden', slot: 1, level: 22, hpMult: 1, atkMult: variants.extraWardenAttack[set - 4] });
  }
  return { ...base, enemies };
}
