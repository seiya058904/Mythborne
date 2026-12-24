// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Full 32 × 2024 × 5 × 3 controlled interaction audit. Not a win-rate test.
 * Run via node_modules/.bin/vite-node scripts/v3_strategy_matrix.ts.
 * V3_SAMPLE=1 for a smoke run. Set V3_FROM_HERO=<0-based index> to resume unchanged inputs.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../src/data/deities';
import { ALL_SCROLL_IDS, SECRET_SCROLLS } from '../src/data/scrolls';
import { ALL_TREASURE_IDS, TREASURES } from '../src/data/treasures';
import type { BattleEvent, BattleState, StageDef } from '../src/types';
import { formation, live, out, output, roleSlots, root, round, squad, stage } from './v3_strategy_tools';

const arrays = ALL_SCROLL_IDS.filter((id) => SECRET_SCROLLS[id].arraySpec);
const triples: string[][] = [];
for (const [a, x] of ALL_TREASURE_IDS.entries()) {
  for (let b = a + 1; b < ALL_TREASURE_IDS.length; b++) {
    for (let c = b + 1; c < ALL_TREASURE_IDS.length; c++) triples.push([x, ALL_TREASURE_IDS[b], ALL_TREASURE_IDS[c]]);
  }
}
const sample = process.env.V3_SAMPLE === '1';
const startAt = Number(process.env.V3_FROM_HERO ?? 0);
const seeds = [907, 3203, 7001];
const folder = resolve(out, sample ? 'matrix-smoke' : 'matrix-full');
mkdirSync(folder, { recursive: true });
const file = (id: string) => resolve(folder, id + '.csv');
const sources = [
  'scripts/v3_strategy_matrix.ts', 'scripts/v3_strategy_tools.ts', 'src/engine/battleEngine.ts',
  'src/engine/progression.ts', 'src/engine/autoPlanner.ts', 'src/engine/saveManager.ts', 'src/data/campaign.ts',
  'src/data/deities.ts', 'src/data/scaledText.ts', 'src/data/scrolls.ts', 'src/data/treasures.ts',
];
const fingerprints = execFileSync('git', ['hash-object', ...sources], { cwd: root, encoding: 'utf8' }).trim().split(/\r?\n/);
const stageFixture: StageDef = {
  ...stage('5-3'), enemyArrayId: 'array_bagua',
  enemies: stage('5-3').enemies.map((u) => ({ ...u, hpMult: 24, atkMult: 0.28 })),
};
const rounds = 5;
const build = { level: 19, stars: 2, skill: 2, treasureLevel: 8, refine: 2 };
const selected = triples.map((_, i) => i).filter((i) => !sample || i % 251 === 0 || i === triples.length - 1);
const manifest = {
  sources: Object.fromEntries(sources.map((s, index) => [s, fingerprints[index]])),
  arrays, seeds, selected, triples, stageFixture, rounds, build, roleSlots,
  formations: Object.fromEntries(PLAYABLE_DEITY_IDS.map((hero) => [hero, formation(hero)])),
};
const manifestPath = resolve(folder, 'manifest.json');
const manifestBody = JSON.stringify(manifest, null, 2) + '\n';
if (startAt > 0 && (!existsSync(manifestPath) || readFileSync(manifestPath, 'utf8') !== manifestBody)) {
  throw new Error('Inputs changed. Resume only against a matching fixture.');
}
writeFileSync(manifestPath, manifestBody);
const metrics = ['teamDamage', 'teamHealing', 'teamShield', 'candidateDamage', 'candidateHealing', 'candidateShield',
  'cardDamage', 'cardHealing', 'cardShield', 'reactions', 'controlEvents', 'enemyUltimateCasts',
  'roundEvents', 'counters', 'reactionProcs', 'treasureProcs', 'refunds'] as const;
const header = ['trio', 'array', 'seed', 'pattern', ...metrics].join(',');
const start = performance.now();

function measure(id: string, trio: number, arrayIndex: number, seedIndex: number) {
  const picked = triples[trio], array = arrays[arrayIndex], seed = seeds[seedIndex];
  const relics = [...picked.slice(seedIndex), ...picked.slice(0, seedIndex)];
  const save = squad({ ...build, formation: formation(id), treasures: relics, scrolls: [array] });
  const { state } = live.createBattleState(stageFixture, save, seed);
  const allies = state.units.filter((u) => u.team === 'player');
  const foes = state.units.filter((u) => u.team === 'enemy');
  const hero = allies.find((u) => u.deityId === id)!;

  // Legal 4-card opening, fifth card top of deck. Fixed initial draw is an explicit lab
  // control. Subsequent plays go through the actual cost, draw, discard and queue paths.
  const chosen = [array, id, ...relics];
  const deck = [...state.hand, ...state.drawPile];
  const scripted = chosen.map((key) => deck.find((c) => c.sourceId === key)!);
  state.hand = scripted.slice(0, 4);
  state.drawPile = [...deck.filter((c) => !chosen.includes(c.sourceId)), scripted[4]];
  let next = 0, controls = 0, reactions = 0, enemyUltimates = 0;
  let peakBatch = 0, counters = 0, reactionProcs = 0, treasureProcs = 0, refunds = 0;
  function check(events: BattleEvent[]) {
    if (state.spirit < 0 || state.spirit > 7 || state.hand.length > 7) throw new Error('Resource overflow');
    for (const e of events) {
      if (e.type === 'status' && e.statusesAfter?.some((s) =>
        s.kind === 'burn' && (s.stacks > 3 || s.stacks !== s.burnLayers?.length))) throw new Error('Invalid burn layers');
      if (e.type === 'damage' && ((e.effective ?? -1) < 0 || e.amount < (e.effective ?? 0) || (e.hpAfter ?? -1) < 0 ||
        (e.shieldAfter ?? -1) < 0 || !Number.isFinite(e.amount))) throw new Error('Invalid impact');
      if (e.type === 'element_reaction' && e.sourceUid.startsWith('p_')) reactions++;
      if (e.type === 'status' && e.applied && (e.kind === 'seal' || e.kind === 'stun') && e.targetUid.startsWith('e_')) controls++;
      if (e.type === 'cast' && e.casterUid.startsWith('e_') && e.skillKind === 'ultimate') enemyUltimates++;
    }
  }
  function capture(caps: BattleState['roundTriggerCounts'], procs: BattleState['roundProcs']) {
    counters = Math.max(counters, caps.counters);
    reactionProcs = Math.max(reactionProcs, caps.reactions);
    treasureProcs = Math.max(treasureProcs, caps.treasureProcs);
    refunds = Math.max(refunds, caps.spiritRefunded);
    if (counters > 4 || reactionProcs > 6 || treasureProcs > 6 || refunds > 1) throw new Error('Proc cap exceeded');
    for (const [key, count] of Object.entries(procs ?? {})) {
      const limit = key === 'west' || key === 'honghaier' || key.endsWith(':chain') || key.endsWith('_zhu_bajie:counter') ? 2 : 1;
      if (!Number.isInteger(count) || count < 1 || count > limit) throw new Error('Invalid proc count ' + key);
    }
  }
  for (let i = 0; i < rounds; i++) {
    while (next < chosen.length) {
      const card = state.hand.find((c) => c.sourceId === chosen[next]);
      if (!card || card.cost > state.spirit) break;
      const result = live.playCard(state, card.uid);
      if (!result.ok) throw new Error('Illegal play ' + card.sourceId + ' ' + result.reason);
      check(result.events);
      next++;
    }
    // beginRound replaces this object. Keep the completed round's counters to catch resets.
    const activeCaps = state.roundTriggerCounts;
    const roundProcs = state.roundProcs;
    const events = live.executeArenaRound(state);
    capture(activeCaps, roundProcs);
    check(events);
    peakBatch = Math.max(peakBatch, events.length);
    if (state.zhaoWealthStacks > 6) throw new Error('Invalid wealth stacks');
    for (const u of state.units) {
      const shield = live.getShieldTotal(u);
      if (![u.hp, u.atk, u.rage, shield, u.statsDealt, u.statsHealed, u.statsShielded].every(Number.isFinite)
          || u.hp < 0 || u.hp > u.maxHp || (u.hp > 0) !== u.alive || u.rage < 0 || u.rage > 100
          || shield > Math.round(0.48 * u.maxHp)) throw new Error('Invalid unit state ' + u.uid);
    }
  }
  const all = [state.hand, state.drawPile, state.exhaustPile, state.discardPile].flat();
  if (all.length !== deck.length || new Set(all.map((c) => c.uid)).size !== deck.length) throw new Error('Card count changed');
  if (state.winner || state.round !== rounds + 1 || next !== chosen.length || state.totalArraysDeployed !== 1 ||
      state.totalTreasuresActivated !== 3 || hero.exclusiveCasts !== 1) throw new Error('Incomplete fixture');
  const cardDmg = state.cardDamage ?? 0, cardHeal = state.cardHealing ?? 0, cardShield = state.cardShielding ?? 0;
  const dealt = allies.reduce((sum, u) => sum + u.statsDealt, cardDmg);
  if (dealt !== foes.reduce((sum, u) => sum + u.statsTaken, 0)) throw new Error('Inconsistent damage attribution');
  return [trio, arrayIndex, seedIndex, state.resonance.pattern,
    dealt, allies.reduce((s, u) => s + u.statsHealed, cardHeal), allies.reduce((s, u) => s + u.statsShielded, cardShield),
    hero.statsDealt, hero.statsHealed, hero.statsShielded, cardDmg, cardHeal, cardShield,
    reactions, controls, enemyUltimates, peakBatch, counters, reactionProcs, treasureProcs, refunds].join(',');
}

for (const id of PLAYABLE_DEITY_IDS.slice(startAt)) {
  const rows = [header];
  for (const t of selected) for (const a of arrays.keys()) for (const s of seeds.keys()) {
    try { rows.push(measure(id, t, a, s)); }
    catch (error) { console.error({ id, triple: triples[t], array: arrays[a], seed: seeds[s] }); throw error; }
  }
  writeFileSync(file(id), rows.join('\n') + '\n');
  if (!sample) console.log('completed', id, rows.length - 1, round((performance.now() - start) / 1000), 's elapsed');
}

// Aggregate independently from the CSV files. A partial rerun cannot quietly skip a combination.
type RecordStats = { count: number; sums: number[]; min: number[]; max: number[] };
const categories = new Map<string, RecordStats>();
function add(key: string, values: number[]) {
  let stats = categories.get(key);
  if (!stats) {
    stats = { count: 0, sums: values.map(() => 0), min: [...values], max: [...values] };
    categories.set(key, stats);
  }
  stats.count++;
  for (let i = 0; i < values.length; i++) {
    stats.sums[i] += values[i];
    stats.min[i] = Math.min(stats.min[i], values[i]);
    stats.max[i] = Math.max(stats.max[i], values[i]);
  }
}
const best = new Map<string, { value: number; id: string; triple: string[]; array: string; seed: number }>();
for (const id of PLAYABLE_DEITY_IDS) {
  const rows = readFileSync(file(id), 'utf8').trim().split('\n');
  if (rows.shift() !== header || rows.length !== selected.length * arrays.length * seeds.length) throw new Error('Missing rows ' + id);
  let cursor = 0;
  for (const t of selected) for (const a of arrays.keys()) for (const s of seeds.keys()) {
    const [ti, ai, si, pattern, ...raw] = rows[cursor++].split(',');
    const values = raw.map(Number);
    if (+ti !== t || +ai !== a || +si !== s || values.length !== metrics.length || !values.every(Number.isFinite)) {
      throw new Error('Invalid CSV ' + id);
    }
    const role = DEITIES[id].role;
    const paths = triples[t].map((item) => TREASURES[item].path).sort().join('/');
    for (const key of ['all', 'hero/' + id, 'role/' + role, 'pattern/' + pattern, 'array/' + arrays[a], 'paths/' + paths,
      ...triples[t].map((item) => 'relic/' + item)]) add(key, values);
    for (const [i, name] of metrics.entries()) {
      for (const dir of [1, -1]) {
        const key = name + (dir > 0 ? 'Max' : 'Min');
        const prior = best.get(key);
        if (!prior || dir * values[i] > dir * prior.value) {
          best.set(key, { value: values[i], id, triple: triples[t], array: arrays[a], seed: seeds[s] });
        }
      }
    }
  }
}
const data = Object.fromEntries([...categories].map(([key, v]) => [key, {
  count: v.count, averages: Object.fromEntries(metrics.map((name, i) => [name, round(v.sums[i] / v.count)])),
  min: v.min, max: v.max,
}]));
const n = data.all.count;
const report = { seeds, rounds, build, triples: selected.length, arrays, subjects: PLAYABLE_DEITY_IDS.length,
  n, casts: n, relics: n * 3, resolvedRounds: n * rounds, metrics, best: Object.fromEntries(best), data, sources: manifest.sources };
output(sample ? 'matrix-smoke' : 'matrix-full', report);
console.log('complete', { samples: n, casts: n, relics: n * 3, rounds: n * rounds, seconds: round((performance.now() - start) / 1000) });
