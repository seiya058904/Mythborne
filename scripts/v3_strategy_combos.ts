// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** One-turn interventions. Hand and spirit are fixed, draws are disabled by emptying the piles.
 * Never pool these laboratory scenarios with the natural paired win-rate study. */
import { baseline, live, loadBaseline, mean, onePly, output, round, squad, stage } from './v3_strategy_tools';
import type { BattleState } from '../src/types';

const old = await loadBaseline();
const seeds = Array.from({ length: 160 }, (_, i) => 396001 + 2011 * i);
const formation = ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'];
const fixtures = [
  { name: 'curse', id: '2-3', hand: ['dinghai_pearls', 'art_weak_curse'], spirit: 3 },
  { name: 'spirit', id: '3-3', hand: ['art_break_array', 'art_spirit_breath'], spirit: 1 },
  { name: 'expiry', id: '3-3', hand: ['art_break_array'], spirit: 2 },
  { name: 'hold', id: '5-3', hand: ['guard_dinghai', 'art_golden_elixir'], spirit: 3 },
];
const policies = {
  legacy: old.pickAutoCardUid,
  oneStep: (s: BattleState) => onePly(s).sequence[0] ?? null,
  current: live.pickAutoCardUid,
};
const fixed = (ids: string[]) => (s: BattleState): string | null => {
  const id = ids[s.cardsPlayedThisRound];
  if (!id) return null;
  const uid = s.hand.find((c) => c.sourceId === id)?.uid;
  if (!uid) throw new Error('Missing fixed-order card ' + id);
  return uid;
};
const pairs = fixtures.flatMap(({ name, id, hand, spirit }) => {
  const options = {
    level: 12, formation, treasures: hand.filter((x) => x === 'dinghai_pearls'),
    scrolls: hand.filter((x) => x !== 'dinghai_pearls'),
  };
  const variants = name === 'curse' ? { ...policies, pearlsFirst: fixed(hand), curseFirst: fixed([...hand].reverse()) }
    : name === 'hold' ? { ...policies, deploy: fixed(['guard_dinghai']), heal: fixed(['art_golden_elixir']) }
      : { ...policies, holdAll: fixed([]), playAll: fixed([...hand].reverse()) };
  return Object.entries(variants).map(([version, pick]) => {
    const runs = seeds.map((seed) => {
      const { state } = live.createBattleState(stage(id), squad(options), seed);
      const cards = state.hand.concat(state.drawPile);
      state.hand = hand.map((source) => cards.find((c) => c.sourceId === source)!);
      state.drawPile = [];
      state.spirit = spirit;
      if (name === 'expiry') state.enemyArray!.turnsLeft = 1;
      const line: string[] = [];
      let broken = false;
      while (!state.winner && line.length < hand.length) {
        const uid = pick(state);
        if (!uid) break;
        line.push(state.hand.find((c) => c.uid === uid)!.sourceId);
        const result = live.playCard(state, uid);
        if (!result.ok) throw new Error(name + ' / ' + version + ' illegal play ' + result.reason);
        if (result.events.some((e) => e.type === 'array_broken')) broken = true;
      }
      const cardDamage = state.cardDamage ?? 0;
      const remaining = state.hand.length;
      if (!state.winner) live.executeArenaRound(state);
      const hp = (team: 'player' | 'enemy') => round(100 * mean(
        state.units.filter((u) => u.team === team).map((u) => u.hp / u.maxHp)));
      return { seed, line: line.join('>') || 'pass', cards: line.length, remaining,
        broken: Number(broken), cardDamage, playerHp: hp('player'), enemyHp: hp('enemy') };
    });
    const lines: Record<string, number> = {};
    for (const r of runs) lines[r.line] = (lines[r.line] ?? 0) + 1;
    const avg = (field: 'cards' | 'remaining' | 'cardDamage' | 'playerHp' | 'enemyHp') =>
      round(mean(runs.map((r) => r[field])));
    const summary = { name, id, spirit, version, lines: JSON.stringify(lines), n: runs.length,
      breaks: runs.filter((r) => r.broken).length, cards: avg('cards'), remaining: avg('remaining'),
      cardDamage: avg('cardDamage'), playerHp: avg('playerHp'), enemyHp: avg('enemyHp') };
    return { summary, runs };
  });
});
const results = pairs.map((r) => r.summary);
output('combinations', { baseline, formation, fixtures, seeds, results });
output('combination-pairs', pairs);
console.table(results);
