// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/**
 * Replay fixed, first-encounter campaign snapshots with only enemy deployment and multipliers changed.
 * Run V3_FIXTURES=1 scripts/v3_strategy_economy.ts first. Compare cells within a row.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { SaveSlotData } from '../src/types';
import { live, mean, out, output, percentile, play, round, squad, stage } from './v3_strategy_tools';

import { candidate, encounters, type Id, selectedSets, validation, variants } from './v3_strategy_variants';
interface Fixture { route: string; id: Id; seed: number; file: SaveSlotData }
const cohort = validation ? '-validation' : '';
const fixtures: Fixture[] = JSON.parse(readFileSync(resolve(out, 'economy-fixtures' + cohort + '.json'), 'utf8'));
const probes = (id: Id) => validation ? Array.from(new Set([0, selectedSets[id]])) : variants[id].map((_, n) => n);
const routes = ['xp', 'starter', 'free', 'jade', 'low', 'lowSkill', 'lowLevel'];
for (const [index, id] of encounters.entries()) {
  if (JSON.stringify(candidate(id, selectedSets[id]).enemies) !== JSON.stringify(stage(id).enemies)) {
    throw new Error('Release and selected fixture differ at ' + id);
  }
  for (const route of routes.slice(4)) for (let i = 0; i < 24; i++) {
    fixtures.push({ route, id, seed: validation ? 101869 + i * 1693 : 2026 + i * 829, file: squad({
      formation: ['zhu_bajie', 'weihu', null, 'hou_yi', 'yunxiao', 'baize'],
      level: [10, 12, 14, 18][index] + (route === 'lowLevel' ? 3 : 0),
      skill: route === 'lowSkill' ? 2 : 1,
      treasures: ['fantian_yin', 'yu_jing_bottle', 'dinghai_pearls'],
      scrolls: ['art_spirit_breath', 'art_break_array', 'array_bagua', 'guard_jinguang'],
    }) });
  }
}
const rows = fixtures.flatMap(({ route, id, seed, file }) => probes(id).map((set) => {
  let least = 1, deaths = 0, hpLost = 0, teamHP = 0, incoming = 0, enemyUltimates = 0;
  const result = play(live, candidate(id, set), file, seed, live.pickAutoCardUid, (events, state) => {
    if (!teamHP) teamHP = state.units.filter((u) => u.team === 'player').reduce((s, u) => s + u.maxHp, 0);
    for (const e of events) {
      if (e.type === 'cast' && e.casterUid.startsWith('e_') && e.skillKind === 'ultimate') enemyUltimates++;
      if (e.type === 'death' && e.targetUid.startsWith('p_')) deaths++;
      if (e.type !== 'damage' || !e.targetUid.startsWith('p_')) continue;
      const target = state.units.find((u) => u.uid === e.targetUid)!;
      least = Math.min(least, e.hpAfter! / target.maxHp);
      hpLost += e.effective!;
      incoming += e.effective! + e.shieldAbsorbed;
    }
  });
  return { route, id, seed, set, win: result.win, rounds: result.rounds, hp: round(result.hp), nearDeath: Number(least < 0.4),
    deaths, least: round(100 * least), hpLost: round(100 * hpLost / teamHP), incoming: round(100 * incoming / teamHP), enemyUltimates };
}));
const summary = encounters.flatMap((id) => routes.flatMap((route) => probes(id).map((set) => {
  const group = rows.filter((row) => row.id === id && row.route === route && row.set === set);
  const avg = (k: Exclude<keyof typeof group[number], 'id' | 'route'>) => round(mean(group.map((r) => r[k])));
  return { id, route, set, n: group.length, wins: group.filter((r) => r.win).length,
    injured: group.filter((r) => r.hpLost > 0).length, atCap: group.filter((r) => r.rounds >= 25).length,
    rounds: avg('rounds'), p95: percentile(group.map((r) => r.rounds), 0.95), hp: avg('hp'),
    nearDeath: avg('nearDeath'), deaths: avg('deaths'), least: avg('least'), accumulatedLoss: avg('hpLost'),
    incoming: avg('incoming'), enemyUltimates: avg('enemyUltimates') };
})));
output('campaign-pressure' + cohort, { variants, selectedSets, validation, n: rows.length, summary });
output('campaign-pressure-pairs' + cohort, rows);
console.table(summary.filter((r) => r.n > 2));
