// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Natural draws and autoplay. Hold the first two relics fixed in each encounter,
 * then replace the last one and the selected formation scroll independently. */
import { ALL_SCROLL_IDS, SECRET_SCROLLS } from '../src/data/scrolls';
import { ALL_TREASURE_IDS, TREASURES } from '../src/data/treasures';
import { live, mean, output, play, round, squad, stage } from './v3_strategy_tools';

const formation = ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'];
const seeds = Array.from({ length: 20 }, (_, i) => 378101 + 6719 * i);
const arrays = ALL_SCROLL_IDS.filter((id) => SECRET_SCROLLS[id].arraySpec);
const contexts = [
  { id: '2-3', level: 4, fixed: ['fantian_yin', 'xuanyuan_sword'] },
  { id: '4-3', level: 12, fixed: ['dinghai_pearls', 'zi_jin_gourd'] },
  { id: '5-3', level: 18, fixed: ['merit_golden_lotus', 'yu_jing_bottle'] },
  { id: 'endless-15', level: 34, fixed: ['jin_gang_zhuo', 'ren_shen_branch'] },
];
const rows = contexts.flatMap(({ id, level, fixed }) => {
  const scrolls = ['art_spirit_breath', id === '2-3' ? 'art_aegis_bell' : 'art_break_array', 'guard_dinghai'];
  const encounter = stage(id);
  const candidates = ALL_TREASURE_IDS.filter((t) => !fixed.includes(t));
  return candidates.flatMap((relic) => arrays.map((array) => {
    const save = squad({
      formation, level, stars: level === 34 ? 2 : 1, skill: level === 34 ? 2 : 1,
      treasures: [...fixed, relic], scrolls: [...scrolls, array],
    });
    const trials = seeds.map((seed) => {
      let active = 0;
      const result = play(live, encounter, save, seed, live.pickAutoCardUid, (events) => {
        for (const e of events) if (e.type === 'card_played' && e.card.sourceId === relic) active++;
      });
      const s = result.state;
      if (s.equippedTreasureIds.length !== 3 || !s.equippedTreasureIds.includes(relic) ||
          !s.hand.concat(s.drawPile, s.discardPile, s.exhaustPile).some((c) => c.sourceId === array)) {
        throw new Error('Unexpected loadout ' + relic + ' / ' + array);
      }
      return {
        seed, win: result.win, hp: round(result.hp), rounds: result.rounds, pattern: s.resonance.pattern,
        cards: result.cards, spent: result.spent, relicCasts: active, deployed: s.totalArraysDeployed,
        reactions: s.totalReactionsTriggered,
        timeout: Number(!result.win && result.rounds === 25 && s.units.some((u) => u.team === 'player' && u.alive)),
      };
    });
    const avg = (key: Exclude<keyof typeof trials[number], 'pattern'>) => round(mean(trials.map((r) => r[key])));
    const summary = {
      id, level, fixed: fixed.join('/'), relic, name: TREASURES[relic].name, array, pattern: trials[0].pattern,
      n: seeds.length, wins: trials.filter((r) => r.win).length, timeouts: trials.filter((r) => r.timeout).length,
      hp: avg('hp'), rounds: avg('rounds'), cards: avg('cards'), spent: avg('spent'), reactions: avg('reactions'),
      relicCasts: avg('relicCasts'), deployed: avg('deployed'),
    };
    return { summary, trials };
  }));
});
const results = rows.map((row) => row.summary);
output('relics', { formation, seeds, contexts, arrays, results });
output('relic-pairs', rows);
console.table(contexts.flatMap(({ id }) => arrays.map((array) => {
  const table = results.filter((q) => q.id === id && q.array === array).sort((a, b) => b.wins - a.wins || b.hp - a.hp);
  return { id, array, wins: table.reduce((n, r) => n + r.wins, 0), best: table[0].name, max: table[0].wins,
    worst: table.at(-1)!.name, min: table.at(-1)!.wins };
})));
