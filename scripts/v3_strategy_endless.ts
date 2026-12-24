// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Change just the selected scrolls at each fresh no-pack save's first visit to
 * Endless 18. Repeat the generated battle seed and three additional seeds. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ALL_SCROLL_IDS, SECRET_SCROLLS } from '../src/data/scrolls';
import type { SaveSlotData } from '../src/types';
import { live, mean, out, output, play, round, stage } from './v3_strategy_tools';

const inputs: Array<{ seed: number; battleSeed: number; file: SaveSlotData }> =
  JSON.parse(readFileSync(resolve(out, 'endless-entry.json'), 'utf8'));
const runs: Array<{ seed: number; route: string; battles: Array<{ id: string; seed: number; rounds: number; win: boolean }> }> =
  JSON.parse(readFileSync(resolve(out, 'economy-through-20-runs.json'), 'utf8'));
const encounter = stage('endless-18');
const offsets = [0, 4033, 9029, 18059];
const baseline = ['art_break_array', 'art_shift_formation', 'array_bagua', 'guard_dinghai'];
const arrays = ALL_SCROLL_IDS.filter((id) => SECRET_SCROLLS[id].arraySpec);
const options = ALL_SCROLL_IDS.filter((id) => SECRET_SCROLLS[id].category === 'art' && id !== 'art_break_array');
const rows = arrays.flatMap((array) => options.map((art) => {
  const scrolls = ['art_break_array', art, array, 'guard_dinghai'];
  const control = scrolls.join() === baseline.join();
  const trials = inputs.flatMap(({ seed, battleSeed, file }) => {
    if (file.deckScrolls.join() !== baseline.join() || !scrolls.every((s) => file.unlockedScrolls.includes(s))) {
      throw new Error('Missing scroll or incompatible save');
    }
    const save = { ...file, deckScrolls: scrolls };
    return offsets.map((offset) => {
      const result = play(live, encounter, save, battleSeed + offset, live.pickAutoCardUid);
      if (!offset && control) {
        const row = runs.find((r) => r.seed === seed && r.route === 'starter')!
          .battles.find((b) => b.id === encounter.id)!;
        if (row.seed !== battleSeed || row.rounds !== result.rounds || Number(row.win) !== result.win) {
          throw new Error('Failed to reproduce the original encounter ' + seed);
        }
      }
      return { seed, battleSeed, offset, win: result.win, rounds: result.rounds, hp: round(result.hp),
        enemies: result.enemies, cards: result.cards, reactions: result.state.totalReactionsTriggered };
    });
  });
  const initial = trials.filter((r) => !r.offset), repeat = trials.filter((r) => r.offset);
  const avg = (key: 'rounds' | 'hp' | 'cards' | 'reactions') => round(mean(trials.map((r) => r[key])));
  const summary = { control, art, array, n: trials.length, initialWins: initial.filter((r) => r.win).length,
    repeatWins: repeat.filter((r) => r.win).length, rounds: avg('rounds'), hp: avg('hp'),
    cards: avg('cards'), reactions: avg('reactions') };
  return { summary, trials };
}));
const results = rows.map(({ summary }) => summary);
output('endless', { id: encounter.id, saves: inputs.length, offsets, baseline, arrays, options, results });
output('endless-pairs', rows);
console.table(results);
