// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Post-hoc, paired replays of disagreements. Never imported by the planner. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { BattleState } from '../src/types';
import { live, mean, onePly, out, output, play, round, squad, stage, type Squad } from './v3_strategy_tools';

const rows: Array<{ opts: Squad & { label: string; id: string }; pairs: Array<{
  seed: number; current: { win: number }; oneStep: { win: number };
}> }> = JSON.parse(readFileSync(resolve(out, 'policy-pairs.json'), 'utf8'));

const board = (state: BattleState) => {
  const side = (team: 'player' | 'enemy') => {
    const units = state.units.filter((u) => u.team === team);
    return {
      hp: round(100 * mean(units.map((u) => u.hp / u.maxHp))),
      alive: units.filter((u) => u.alive).length,
      charged: units.filter((u) => u.alive && u.rage >= 100).length,
    };
  };
  return { player: side('player'), enemy: side('enemy'),
    array: state.playerArray?.scrollId, enemyArray: state.enemyArray?.scrollId,
    guardian: state.playerGuardian?.scrollId };
};
function replay(opts: typeof rows[number]['opts'], seed: number, mode: 'current' | 'oneStep') {
  const turns: Array<{
    round: number; proposal: string[]; spirit: number; gain: number; hand: string[];
    ultimates: string[]; before: ReturnType<typeof board>; after?: ReturnType<typeof board>;
  }> = [];
  const result = play(live, stage(opts.id), squad(opts), seed, (state) => {
    const plan = mode === 'oneStep' ? onePly(state) : live.planAutoTurn(state);
    const card = (uid: string) => state.hand.find((c) => c.uid === uid)!.sourceId;
    turns.push({
      round: state.round, proposal: plan.sequence.map(card), spirit: state.spirit,
      gain: round(plan.value - plan.passValue), hand: state.hand.map((c) => c.sourceId),
      ultimates: state.units.filter((u) => u.alive && u.intent?.actionKind === 'ultimate').map((u) => u.deityId),
      before: board(state),
    });
    return plan.sequence[0] ?? null;
  }, (events, state) => {
    if (turns.length && events.some((e) => e.type === 'round_start' || e.type === 'battle_end')) {
      turns.at(-1)!.after = board(state);
    }
  });
  return { turns, win: result.win };
}
const cases = rows.flatMap(({ opts, pairs }) => pairs.filter((row) => row.current.win !== row.oneStep.win).map((row) => {
  const { seed } = row;
  const a = replay(opts, seed, 'current'), b = replay(opts, seed, 'oneStep');
  if (a.win !== row.current.win || b.win !== row.oneStep.win) throw new Error('Stale paired sample');
  const index = a.turns.findIndex((t, i) => t.proposal[0] !== b.turns[i]?.proposal[0]);
  if (index < 0 || !b.turns[index]) throw new Error('No first disagreement');
  const focus = (list: typeof a.turns) => {
    const range = list.slice(index).filter((e) => e.round === list[index].round);
    return { ...list[index], actual: range.flatMap((r) => r.proposal.slice(0, 1)), after: range.at(-1)?.after };
  };
  const full = focus(a.turns), single = focus(b.turns);
  return { label: opts.label, stage: opts.id, seed, delta: a.win - b.win, full, single,
    sameSet: [...full.actual].sort().join('/') === [...single.actual].sort().join('/') };
}));
const groups = new Map<string, { gains: number; losses: number }>();
for (const c of cases) {
  const a = c.full.proposal;
  const b = c.single.proposal[0] || 'pass';
  for (const key of [
    'all', 'case/' + c.label, 'round/' + c.full.round, 'same-set/' + c.sameSet, 'single/' + b,
    'multi/' + a[0], 'length/' + a.length, 'shared-card/' + (!c.sameSet && a.includes(b)),
    'draw-effect/' + a.some((id) => ['art_spirit_breath', 'luo_shu_hetu', 'jade_disc_fate'].includes(id)),
    'array/' + c.full.before.enemyArray, 'threat/' + !!c.full.ultimates.length, 'boss-threat/' + c.full.ultimates.some((id) => id.startsWith('boss_')),
    ...a.map((id) => 'includes/' + id),
  ]) {
    const tally = groups.get(key) ?? { gains: 0, losses: 0 };
    if (c.delta > 0) tally.gains++;
    else tally.losses++;
    groups.set(key, tally);
  }
}
output('policy-diagnostics', { summary: Object.fromEntries(groups), cases });
console.table(Object.fromEntries(groups));
