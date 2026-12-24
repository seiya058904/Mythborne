/** Same-engine paired policy audit. Run with node_modules/.bin/vite-node scripts/v3_strategy.ts. */
import { baseline, live, loadBaseline, mean, output, percentile, play, round, squad, stage, type Policy, type Squad } from './v3_strategy_tools';
import type { BattleState } from '../src/types';

const old = await loadBaseline();
const training = process.env.V3_TRAINING === '1';
const count = Number(process.env.V3_SEEDS ?? (training ? 24 : 128));
const seeds = Array.from({ length: count }, (_, i) => (training ? 44411 + 289 * i : 99317 + 1543 * i));
const starter = ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'];
const tri = ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'];
const martial = ['fantian_yin', 'xuanyuan_sword', 'chaos_bell'];
const early = ['art_spirit_breath', 'art_aegis_bell', 'array_bagua', 'guard_dinghai'];
const late = ['art_spirit_breath', 'art_break_array', 'array_wuxing', 'guard_jinguang'];
const encounters: Array<Squad & { id: string; label: string }> = [
  { id: '1-1', label: '初阵', level: 2, formation: starter, treasures: tri,
    scrolls: ['art_spirit_breath', 'art_shift_formation', 'array_bagua', 'guard_dinghai'] },
  { id: '2-3', label: '锁列', level: 3, formation: starter, treasures: tri,
    scrolls: ['art_spirit_breath', 'art_shift_formation', 'art_golden_elixir', 'guard_dinghai'] },
  { id: '2-3', label: '纯武', level: 4, formation: starter, treasures: martial, scrolls: early },
  { id: '3-3', label: '拖延', level: 5, formation: starter, treasures: tri, scrolls: early },
  { id: '4-3', label: '天雷', level: 12, formation: starter, treasures: martial, scrolls: early },
  { id: '4-3', label: '攻阵', level: 12, formation: starter, treasures: tri, scrolls: late },
  { id: '4-3', label: '灼烧', level: 15, formation: ['xingtian', 'nezha', null, 'hong_haier', 'hou_yi', 'jiang_ziya'],
    treasures: ['feng_huo_banner', 'fantian_yin', 'jin_gang_zhuo'], scrolls: ['guard_qimen', 'guard_dinghai', 'array_bagua', 'art_golden_elixir'] },
  { id: '5-3', label: '终战', level: 18, formation: starter, treasures: tri, scrolls: early },
  { id: '5-3', label: '追击', level: 18, formation: starter, treasures: martial, scrolls: early },
  { id: '5-3', label: '复生', level: 18, formation: ['shiji', 'sha_wujing', null, 'tongtian', 'leizhenzi', 'guanyin'],
    treasures: ['dinghai_pearls', 'zi_jin_gourd', 'luo_shu_hetu'], scrolls: ['array_zhuxian', 'guard_qingxin', 'guard_tishen', 'art_break_array'] },
  { id: '5-3', label: '雷雨', level: 17, formation: ['shiji', 'zhu_bajie', null, 'yuanshi', 'yunxiao', 'taiyi'],
    treasures: ['dinghai_pearls', 'zi_jin_gourd', 'zhuxian_sword_map'], scrolls: late },
  { id: 'endless-5', label: '无尽', level: 25, formation: starter, treasures: tri, scrolls: early },
  { id: 'endless-5', label: '换阵', level: 25, formation: starter, treasures: martial, scrolls: late },
  { id: 'endless-15', label: '三才', level: 34, stars: 2, skill: 2, formation: starter, treasures: tri,
    scrolls: ['array_jiuqu', 'art_break_array', 'guard_dinghai', 'guard_tishen'] },
  { id: 'endless-20', label: '循环', level: 40, stars: 2, skill: 3, formation: ['pangu', 'nezha', null, 'luya', 'tongtian', 'nuwa'],
    treasures: ['luo_shu_hetu', 'jade_disc_fate', 'chaos_green_lotus'],
    scrolls: ['art_divine_focus', 'art_aegis_bell', 'art_shift_formation', 'guard_jinguang'] },
];

const time = { legacy: [] as number[], current: [] as number[], branches: [] as number[], step: [] as number[] };
const traces: unknown[] = [];
const reversals: unknown[] = [];
type Version = 'legacy' | 'current' | 'oneStep' | 'forced';
const records = encounters.map((opts) => {
  const save = squad(opts);
  const encounter = stage(opts.id);
  const seen = new Set<number>();
  const pairs = seeds.map((seed) => {
    const history = { legacy: [] as object[], current: [] as object[] };
    const run = (version: Version) => {
      let combinations = 0;
      let holds = 0;
      let mana = 0;
      let deadCards = 0;
      let laterPlays = 0, followed = 0, forecastNext = '';
      const kept = new Set<string>();
      const primary = version === 'legacy' || version === 'current';
      const traced = primary && seed === seeds[0];
      const decisions: object[] = [];
      const pick: Policy = (state) => {
        const start = performance.now();
        // One-step control: leave one search ply by reducing the remaining card budget
        // on a read-only facade. The live hand, legal costs and turn budget stay untouched.
        const view: BattleState = version === 'oneStep'
          ? Object.create(state, { cardsPlayedThisRound: { value: 7 } }) : state;
        const plan = version === 'legacy' ? undefined : live.planAutoTurn(view);
        if (version === 'oneStep' && plan!.sequence.length > 1) throw new Error('Invalid one-ply control');
        // Forced control: keep the new picks but fall back to V2 whenever it would pass.
        const uid = plan?.sequence[0] ?? (version === 'legacy' || version === 'forced' ? old.pickAutoCardUid(state) : null);
        const elapsed = performance.now() - start;
        const playable = state.hand.filter((c) => live.previewCardPlay(state, c.uid).playable);
        if (playable.length) {
          if (primary) time[version].push(elapsed);
          if (version === 'current') time.branches.push(plan!.explored);
          if (!uid) {
            holds++;
            for (const c of playable) kept.add(c.uid);
          }
          if (uid && kept.delete(uid)) laterPlays++;
        }
        if (primary && (traced || seen.size < 2) && playable.length) {
          const id = (uid: string) => state.hand.find((c) => c.uid === uid)!.sourceId;
          decisions.push({ round: state.round, spirit: state.spirit, playable: playable.map((c) => c.sourceId),
            declaredUltimates: state.units.filter((u) => u.alive && u.intent?.actionKind === 'ultimate').map((u) => u.deityId),
            played: uid && id(uid), proposed: plan?.sequence.map(id) });
          if (traced && plan) {
            // Repeat seed 0's decisions in frame-yielding mode outside the synchronous timer.
            const iterator = live.autoPlanSteps(state);
            while (true) {
              const before = performance.now();
              const step = iterator.next();
              time.step.push(performance.now() - before);
              if (step.done) {
                if (JSON.stringify(step.value) !== JSON.stringify(plan)) throw new Error('Yield changed decision');
                break;
              }
            }
          }
        }
        if (plan && plan.sequence.length >= 2) combinations++;
        if (uid && forecastNext === uid) followed++;
        forecastNext = plan?.sequence[1] ?? '';
        if (uid) mana += state.hand.find((c) => c.uid === uid)!.cost;
        return uid;
      };
      const res = play(live, encounter, save, seed, pick, (events) => {
        for (const e of events) if (e.type === 'action_cancelled' && e.wasExclusive) deadCards++;
      });
      if (traced) traces.push({ version, opts, seed, decisions, win: res.win });
      if (primary) history[version] = decisions;
      return {
        win: res.win, hp: round(res.hp), rounds: res.rounds, spent: res.spent, cards: res.cards,
        holds, combinations, followed, laterPlays, deadCards, mana, triggers: res.state.totalGuardiansTriggered,
        reactions: res.state.totalReactionsTriggered,
      };
    };
    const legacy = run('legacy'), current = run('current');
    const direction = current.win - legacy.win;
    if (direction && !seen.has(direction)) {
      seen.add(direction);
      reversals.push({ opts, seed, direction, legacy, current, history });
    }
    return { seed, legacy, current, oneStep: run('oneStep'), forced: run('forced') };
  });
  return { opts, pairs };
});

type Pair = Pick<typeof records[number]['pairs'][number], 'seed' | 'legacy' | 'current'>;
function summarize(pairs: Pair[]) {
  const metrics = (version: 'legacy' | 'current') => {
    const rows = pairs.map((row) => row[version]);
    const won = rows.filter((row) => row.win);
    const avg = (field: keyof typeof rows[number]) => round(mean(rows.map((row) => row[field])));
    return {
      wins: won.length, winPct: round(mean(rows.map((x) => x.win)) * 100),
      hp: avg('hp'), rounds: avg('rounds'), spent: avg('spent'), cards: avg('cards'),
      cardsPerWin: won.length ? round(rows.reduce((sum, row) => sum + row.cards, 0) / won.length) : null,
      mana: avg('mana'), holds: avg('holds'), triggers: avg('triggers'), reactions: avg('reactions'),
      cancelled: avg('deadCards'), laterPlays: avg('laterPlays'),
      proposalsOfTwoOrMore: version === 'current' ? avg('combinations') : undefined,
      followed: version === 'current' ? avg('followed') : undefined,
    };
  };
  const plus = pairs.filter((row) => row.current.win > row.legacy.win).length;
  const minus = pairs.filter((row) => row.current.win < row.legacy.win).length;
  const joint = pairs.filter((row) => row.legacy.win && row.current.win);
  const conditional = (v: 'current' | 'legacy') => ({
    cards: round(mean(joint.map((row) => row[v].cards))), spent: round(mean(joint.map((row) => row[v].spent))),
    hp: round(mean(joint.map((row) => row[v].hp))), mana: round(mean(joint.map((row) => row[v].mana))),
  });
  // One seed is reused across multiple fixtures. Treat its mean change, not each battle,
  // as the independent observation for the descriptive paired interval.
  const clustered = new Map<number, number[]>();
  for (const row of pairs) {
    const values = clustered.get(row.seed) ?? [];
    values.push(row.current.win - row.legacy.win);
    clustered.set(row.seed, values);
  }
  const delta = [...clustered.values()].map(mean);
  const difference = mean(delta);
  const halfWidth = 1.96 * Math.sqrt(mean(delta.map((x) => (x - difference) ** 2)) / Math.max(1, delta.length - 1));
  return {
    n: pairs.length, legacy: metrics('legacy'), current: metrics('current'), plus, minus,
    sharedWins: { n: joint.length, legacy: conditional('legacy'), current: conditional('current') },
    deltaPoints: round(difference * 100), paired95: [round(100 * (difference - halfWidth)), round(100 * (difference + halfWidth))],
  };
}
const byCase = records.map((entry) => ({ id: entry.opts.id, name: entry.opts.label, ...summarize(entry.pairs) }));
const all = summarize(records.flatMap((entry) => entry.pairs));
const controls = (['oneStep', 'forced'] as const).map((version) => {
  const group = records.map(({ opts, pairs }) => ({
    id: opts.id, name: opts.label,
    pairs: pairs.map(({ seed, current, ...other }) => ({ seed, current, legacy: other[version] })),
  }));
  const { legacy, n, plus, minus, deltaPoints, paired95 } = summarize(group.flatMap((entry) => entry.pairs));
  return { version, n, reference: legacy, plus, minus, deltaPoints, paired95, byCase: group.map(({ id, name, pairs }) => ({
    id, name, wins: pairs.filter((row) => row.legacy.win).length, cards: round(mean(pairs.map((row) => row.legacy.cards))),
  })) };
});
const timing = Object.fromEntries(Object.entries(time).map(([name, xs]) => [name, {
  n: xs.length, p50: percentile(xs, 0.5), p95: percentile(xs, 0.95), p99: percentile(xs, 0.99), max: percentile(xs, 1),
}]));
const summary = { baseline, training, count, byCase, all, controls, timing };
output(training ? 'training' : 'policies', summary);
output(training ? 'training-pairs' : 'policy-pairs', records);
output(training ? 'training-examples' : 'policy-examples', traces);
output(training ? 'training-reversals' : 'policy-reversals', reversals);
console.table(byCase.map((s) => ({
  encounter: s.id, name: s.name, oldWins: s.legacy.wins, newWins: s.current.wins,
  gain: s.plus, loss: s.minus, hpDelta: round(s.current.hp - s.legacy.hp),
  cardsDelta: round(s.current.cards - s.legacy.cards), hold: s.current.holds,
})));
console.log({ all, timing });
