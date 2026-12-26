// node scripts/v7_planner/cache.mjs NAME [pairs]
// Compare the whole plan, including scores and candidate counts, before each
// real play on the recorded fixtures. No production switches are needed.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSave, REPO_ROOT, resolveStage } from '../v61_sim/helpers.mjs';

const [name, size = '300'] = process.argv.slice(2);
assert.match(name || '', /^[a-z0-9_-]+$/);
assert.match(size, /^[1-9]\d*$/);
const dir = resolve(REPO_ROOT, 'output/v7/planner', name);
const bundle = resolve(dir, 'new.mjs');
const engine = await import(pathToFileURL(bundle));
const source = readFileSync(bundle, 'utf8');
const reference = source.replace(/const scores = deferred\.some\(Boolean\).*? : null;/,
  'const scores = null;');
assert(reference !== source, 'Check the cache toggle in the compiled planner');
const uncached = await import('data:text/javascript;base64,' + Buffer.from(reference).toString('base64'));
const tasks = JSON.parse(readFileSync(resolve(dir, 'fixtures.json'), 'utf8')).slice(0, +size);
const checks = { pairedBattles: tasks.length, decisions: 0, candidates: 0, max: 0, cacheDisabled: true };
for (const task of tasks) {
  const { state } = engine.createBattleState(resolveStage(engine, task.stageSpec),
    buildSave(engine, task.saveSpec), task.seed);
  while (!state.winner) {
    const plan = engine.planAutoTurn(state);
    assert.deepEqual(plan, uncached.planAutoTurn(state), 'Mismatch #' + task.id + ' round ' + state.round);
    checks.decisions++;
    checks.candidates += plan.explored;
    checks.max = Math.max(plan.explored, checks.max);
    if (!plan.sequence.length) engine.executeArenaRound(state);
    else assert(engine.playCard(state, plan.sequence[0]).ok);
  }
}
console.log(checks);
writeFileSync(resolve(dir, 'cache-equivalence.json'), JSON.stringify(checks, null, 2), { flag: 'wx' });
