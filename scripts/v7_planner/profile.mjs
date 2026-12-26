// node scripts/v7_planner/profile.mjs NAME [pairs]
// Interleave the two variants in one process. Time decisions only and verify
// every measured replay against the canonical simulateFullBattle result.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, buildSave, resolveStage, r4 } from '../v61_sim/helpers.mjs';

const [name, size = '160'] = process.argv.slice(2);
if (!/^[a-z0-9_-]+$/.test(name ?? '') || !/^[1-9]\d*$/.test(size)) throw Error('Invalid arguments');
const dir = resolve(REPO_ROOT, 'output/v7/planner', name);
const read = key => JSON.parse(readFileSync(resolve(dir, key + '.json'), 'utf8'));
const tasks = read('fixtures').slice(0, +size);
const datasets = {};
const forks = [];
for (const key of ['old', 'new']) datasets[key] = {
  engine: await import(pathToFileURL(resolve(dir, key + '.mjs'))), rows: read(key),
  counts: { decisions: 0, candidates: 0, cards: 0, overrides: 0, blocked: 0, revivesWhileAllAlive: 0,
    predictedFinishes: 0, missedFinishes: 0 }, latency: [], battleMs: [],
};

function replay(task, { engine, rows, counts, latency, battleMs }, warmup) {
  const { state } = engine.createBattleState(resolveStage(engine, task.stageSpec),
    buildSave(engine, task.saveSpec), task.seed);
  let ms = 0;
  while (!state.winner) {
    let forecastWin = false;
    let checkpoint;
    for (let i = 0; i < 8; i++) {
      const started = performance.now();
      const plan = engine.planAutoTurn(state);
      const dt = performance.now() - started;
      if (!warmup) {
        ms += dt;
        counts.decisions++;
        counts.candidates += plan.explored;
        if (plan.explored) latency.push(dt);
      }
      if (!plan.sequence.length) {
        forecastWin = plan.passValue > 900;
        if (!warmup && forecastWin && engine === datasets.old.engine) checkpoint = structuredClone(state);
        break;
      }
      const card = state.hand.find(c => c.uid === plan.sequence[0]);
      if (!card || plan.explored > 48) throw Error('Invalid plan ' + task.id);
      const owner = state.units.find(u => u.uid === card.ownerDeityUid);
      if (!warmup) {
        counts.cards++;
        if (owner?.plannedAction === 'ultimate') counts.overrides++;
        if (['nuwa', 'guanyin'].includes(card.sourceId) &&
            !state.units.some(u => u.team === 'player' && !u.alive)) counts.revivesWhileAllAlive++;
      }
      if (!engine.playCard(state, card.uid).ok) throw Error('Unplayable card ' + task.id);
      if (state.winner) break;
    }
    const events = state.winner ? [] : engine.executeArenaRound(state);
    if (checkpoint) forks.push({ id: task.id, checkpoint, oldWin: state.winner === 'player' });
    if (!warmup) {
      if (forecastWin) {
        counts.predictedFinishes++;
        counts.missedFinishes += Number(state.winner !== 'player');
      }
      counts.blocked += events.filter(e => e.type === 'action_cancelled' && e.wasExclusive).length;
    }
    if (state.round > engine.ROUND_LIMIT) throw Error('Round limit ' + task.id);
  }
  const ref = rows[task.id];
  if (ref.won !== Number(state.winner === 'player') || ref.rounds !== state.round ||
      ref.cards !== state.totalCardsPlayed) throw Error('Replay mismatch ' + task.id);
  if (!warmup) battleMs.push(ms);
}

for (const t of tasks.slice(0, 20)) for (const data of Object.values(datasets)) replay(t, data, true);
for (const t of tasks) {
  const pair = Object.values(datasets);
  if (t.id % 2) pair.reverse();
  for (const data of pair) replay(t, data, false);
}
function distribution(arr) {
  arr.sort((a, b) => a - b);
  const percentile = q => r4(arr[Math.ceil(q * arr.length) - 1]);
  return { n: arr.length, mean: r4(arr.reduce((a, b) => a + b, 0) / arr.length),
    p50: percentile(.50), p95: percentile(.95), p99: percentile(.99) };
}
const results = {};
for (const [key, data] of Object.entries(datasets)) {
  results[key] = { ...data.counts, decisionWithCandidatesMs: distribution(data.latency),
    planningPerBattleMs: distribution(data.battleMs) };
}
// Replay the old policy's actual "pass for lethal" decisions from identical
// checkpoints. Neither the differing earlier lines nor the timer affects this test.
const forkResults = { states: forks.length, changed: 0, oldMisses: 0, newMisses: 0, gained: 0, lost: 0 };
for (const { id, checkpoint: s, oldWin } of forks) {
  const engine = datasets.new.engine;
  const start = s.cardsPlayedThisRound;
  while (!s.winner && s.cardsPlayedThisRound < 8) {
    const uid = engine.pickAutoCardUid(s);
    if (!uid) break;
    if (!engine.playCard(s, uid).ok) throw Error('Invalid fork ' + id);
  }
  forkResults.changed += Number(s.cardsPlayedThisRound > start);
  if (!s.winner) engine.executeArenaRound(s);
  const win = s.winner === 'player';
  forkResults.oldMisses += Number(!oldWin);
  forkResults.newMisses += Number(!win);
  forkResults.gained += Number(!oldWin && win);
  forkResults.lost += Number(oldWin && !win);
}
results.sameCheckpoint = forkResults;
console.log(results);
writeFileSync(resolve(dir, 'profile-' + size + '.json'), JSON.stringify(results, null, 2), { flag: 'wx' });
