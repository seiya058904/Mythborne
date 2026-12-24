// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Check the pressure-test outlier with and without an independent healing line. */
import { DEITIES, PLAYABLE_DEITY_IDS } from '../src/data/deities';
import { live, mean, output, play, round, squad, stage } from './v3_strategy_tools';

const tanks = PLAYABLE_DEITY_IDS.filter((id) => DEITIES[id].role === 'tank');
const seeds = Array.from({ length: 20 }, (_, i) => 77339 + 2581 * i);
const teams = {
  balanced: ['nezha', null, 'yang_jian', 'yunxiao', 'baize'],
  covered: ['nezha', null, 'yang_jian', 'yunxiao', 'guanyin'],
  rush: ['sun_wukong', null, 'hong_haier', 'tongtian', 'hou_yi'],
};
const conditions = [
  ['2-3', 5, 1, 1, 1, 1], ['3-3', 10, 1, 1, 1, 1], ['4-3', 12, 1, 1, 1, 1],
  ['5-3', 18, 1, 1, 1, 1], ['endless-8', 28, 2, 2, 5, 2], ['endless-13', 34, 2, 2, 7, 2],
  ['endless-15', 38, 2, 2, 8, 2], ['endless-18', 43, 3, 3, 10, 3],
] as const;
const treasures = ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'];
const scrolls = ['art_spirit_breath', 'art_aegis_bell', 'array_bagua', 'guard_dinghai'];
const rows = Object.entries(teams).flatMap(([team, others]) => conditions.flatMap((condition) => tanks.map((id) => {
  const [encounter, level, stars, skill, treasureLevel, refine] = condition;
  const save = squad({ formation: [id, ...others], level, stars, skill, treasureLevel, refine, scrolls, treasures });
  const runs = seeds.map((seed) => {
    let bossUltimates = 0;
    const result = play(live, stage(encounter), save, seed, live.pickAutoCardUid, (events, state) => {
      for (const e of events) {
        if (e.type === 'cast' && e.skillKind === 'ultimate' && state.units.some((u) => u.uid === e.casterUid && u.isBoss)) {
          bossUltimates++;
        }
      }
    });
    const actor = result.state.units.find((u) => u.deityId === id)!;
    return { seed, win: result.win, hp: round(result.hp), rounds: result.rounds, bossUltimates,
      timedOut: Number(!result.win && result.rounds === 25 && result.state.units.some((u) => u.team === 'player' && u.alive)),
      damage: actor.statsDealt, healing: actor.statsHealed, shield: actor.statsShielded };
  });
  const avg = (key: keyof typeof runs[number]) => round(mean(runs.map((run) => run[key])));
  const summary = { team, id, encounter, wins: runs.filter((r) => r.win).length, timeouts: runs.filter((r) => r.timedOut).length,
    hp: avg('hp'), rounds: avg('rounds'), bossUltimates: avg('bossUltimates'),
    damage: avg('damage'), healing: avg('healing'), shield: avg('shield') };
  return { summary, runs };
})));
const results = rows.map((r) => r.summary);
output('tanks', { teams, conditions, tanks, seeds, treasures, scrolls, results });
output('tank-pairs', rows);
console.table(results);
