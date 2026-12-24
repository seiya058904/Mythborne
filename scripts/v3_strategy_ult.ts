// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Paired first-ultimate probes. Run with node_modules/.bin/vite-node scripts/v3_strategy_ult.ts */
import { DEITIES } from '../src/data/deities';
import type { BattleEvent, StageDef } from '../src/types';
import { baseline, live, loadBaseline, mean, output, percentile, play, round, squad, stage, type Rules } from './v3_strategy_tools';

const historical = await loadBaseline();
const seeds = Array.from({ length: 160 }, (_, i) => 8759 + 421 * i);
const raw: object[] = [];
const mages = ['yuanshi', 'tongtian', 'hong_haier', 'tieshan', 'yunxiao', 'leizhenzi', 'longji', 'taiyi', 'shen_gongbao'];
const pure = ['dinghai_pearls', 'zi_jin_gourd', 'zhuxian_sword_map'];
const scenarios = [
  { label: 'solo', count: 1, wet: false, pure: false },
  { label: 'three', count: 3, wet: false, pure: false },
  { label: 'five', count: 5, wet: false, pure: false },
  { label: 'five+pearls', count: 5, wet: false, pure: true },
  { label: 'five+wet', count: 5, wet: true, pure: true },
  { label: 'six+wet+max', count: 6, wet: true, pure: true, max: true },
];

// One legal cast with energy primed on turn two. Identical high-HP targets (no overkill or death)
// separate raw skill shape from tactical sequencing, ally auras, enemy casualties and turn-one cover.
function probe(rules: Rules, id: string, scene: typeof scenarios[number]) {
  const level = scene.max ? 50 : 19;
  const save = squad({ formation: [null, null, null, null, id, null], level,
    stars: scene.max ? 5 : 2, skill: scene.max ? 5 : 2, treasures: scene.pure ? pure : [],
    treasureLevel: scene.max ? 20 : 1, refine: scene.max ? 5 : 1 });
  const testStage: StageDef = {
    ...stage('1-1'),
    enemies: [4, 3, 1, 5, 0, 2].slice(0, scene.count).map((slot) => ({
      deityId: 'enemy_yaksha', slot, level, hpMult: 100, atkMult: 0.1,
    })),
  };
  const data = seeds.map((seed) => {
    const { state } = rules.createBattleState(testStage, save, seed);
    state.round = 2;
    state.units[0].rage = 100;
    for (const enemy of state.units.slice(1)) {
      enemy.element = 'thunder'; // Neutral vs every element.
      if (scene.wet) enemy.statuses.push({ id: 'scenario', kind: 'wet', value: 1, stacks: 1, turns: 2, sourceId: 'setup' });
    }
    const events = rules.executeArenaRound(state);
    const start = events.findIndex((e) => e.type === 'cast' && e.casterUid === state.units[0].uid && e.skillKind === 'ultimate');
    if (start < 0) throw new Error('Missing ultimate');
    const hits: Array<Extract<BattleEvent, { type: 'damage' }>> = [];
    for (const e of events.slice(start + 1)) {
      if (e.type === 'cast' || e.type === 'round_start') break;
      if (e.type === 'damage' && e.sourceUid === state.units[0].uid && !e.isDot && !e.isCounter) hits.push(e);
    }
    const dmg = (subset: typeof hits) => subset.reduce((sum, e) => sum + e.amount, 0);
    return { seed, total: dmg(hits), direct: dmg(hits.filter((e) => !e.isReaction)), reaction: dmg(hits.filter((e) => e.isReaction)),
      peak: Math.max(...state.units.slice(1).map((u) => dmg(hits.filter((e) => e.targetUid === u.uid)))) };
  });
  raw.push({ condition: scene.label, id, version: rules === historical ? 'reference' : 'current', data });
  return {
    mean: round(mean(data.map((x) => x.total))), p95: percentile(data.map((x) => x.total), 0.95),
    direct: round(mean(data.map((x) => x.direct))), reaction: round(mean(data.map((x) => x.reaction))),
    peakTarget: round(mean(data.map((x) => x.peak))),
  };
}

// First naturally charged ultimate in actual battles. No card policy, so no direct card
// override, policy-induced RNG divergence or hidden draws. Measure effective HP, not overkill.
function natural(rules: Rules, id: string, encounter: string, level: number) {
  const save = squad({ formation: ['shiji', 'nezha', null, 'yunxiao', id, 'laojun'], level,
    treasures: pure, skill: 2, stars: 1 });
  const combats = seeds.map((seed) => {
    let first = 0, turn = 0;
    let tally = false;
    let amount = 0;
    const hp = new Map<string, number>();
    const result = play(rules, stage(encounter), save, seed, () => null, (events, state) => {
      if (!hp.size) for (const u of state.units) hp.set(u.uid, u.hp);
      const subject = state.units.find((u) => u.slot === 4 && u.team === 'player')!.uid;
      for (const e of events) {
        if (e.type === 'round_start') turn = e.round;
        if (e.type === 'cast' || e.type === 'round_start') tally = false;
        if (e.type === 'cast' && !first && e.casterUid === subject && e.skillKind === 'ultimate') {
          first = turn;
          tally = true;
        }
        if (e.type === 'damage') {
          const previous = hp.get(e.targetUid)!;
          if (tally && e.sourceUid === subject && !e.isDot && !e.isCounter) amount += e.effective ?? Math.min(e.amount, previous);
          hp.set(e.targetUid, e.hpAfter ?? Math.max(0, previous - e.amount));
        } else if (e.type === 'heal') hp.set(e.targetUid, hp.get(e.targetUid)! + e.amount);
        else if (e.type === 'death_intercept') hp.set(e.targetUid, e.healAmount);
      }
    });
    return { seed, first, amount, win: result.win, hp: result.hp, rounds: result.rounds };
  });
  raw.push({ encounter, level, id, version: rules === historical ? 'reference' : 'current', data: combats });
  const cast = combats.filter((x) => x.first);
  return {
    casts: cast.length, firstTurn: round(mean(cast.map((x) => x.first))),
    earliest: Math.min(...cast.map((x) => x.first)), latest: Math.max(...cast.map((x) => x.first)),
    firstHpDamage: round(mean(cast.map((x) => x.amount))),
    p95: percentile(cast.map((x) => x.amount), 0.95), wins: combats.filter((x) => x.win).length,
    hp: round(mean(combats.map((x) => x.hp))), rounds: round(mean(combats.map((x) => x.rounds))),
  };
}

const subjects = mages.filter((x) => x !== 'yunxiao');
const forced = scenarios.flatMap((scenario) => mages.map((id) => ({
  condition: scenario.label, id, name: DEITIES[id].name, reference: probe(historical, id, scenario), current: probe(live, id, scenario),
})));
const field = (['2-3', '4-3', '5-3'] as const).flatMap((encounter, i) => subjects.map((id) => {
  const level = [8, 22, 29][i];
  return { encounter, level, id, reference: natural(historical, id, encounter, level), current: natural(live, id, encounter, level) };
}));
output('ultimate', { baseline, seeds, forced, field });
output('ultimate-rows', raw);
console.table(forced.map(({ condition, id, reference, current }) => ({
  condition, id, v2: reference.mean, v3: current.mean, peak: current.peakTarget, reaction: current.reaction,
})));
console.table(field.map(({ encounter, id, reference, current }) => ({
  encounter, id, v2: reference.firstHpDamage, v3: current.firstHpDamage, t2: reference.firstTurn, t3: current.firstTurn,
  n: current.casts, w2: reference.wins, w3: current.wins, hp: current.hp, rounds: current.rounds,
})));
