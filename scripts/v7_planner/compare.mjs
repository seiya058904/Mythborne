// node scripts/v7_planner/compare.mjs NAME [pilot|holdout] [pairs] [workers]
// Use V7_PIN_ENGINE=1 while tuning to keep mechanics fixed at the V6.1 baseline.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, version } from 'esbuild';
import { REPO_ROOT, mulberry32, r4 } from '../v61_sim/helpers.mjs';
import { SimWorkerPool } from '../v61_sim/pool.mjs';

const [name, sample = 'pilot', size = '400', workers = '2'] = process.argv.slice(2);
if (!/^[a-z0-9_-]+$/.test(name ?? '') || !['pilot', 'holdout'].includes(sample) ||
    !/^[1-9]\d*$/.test(size) || !/^[1-8]$/.test(workers)) throw Error('Invalid arguments');
const ref = '4227c1a558d5a84e549d14af4eaa7e0a65f24ab4';
const pin = process.env.V7_PIN_ENGINE === '1';
const planner = 'src/engine/autoPlanner.ts';
// Only remove the four persistent mark scores in the control bundle. This
// leaves their immediate combat effects and every other heuristic intact.
function withoutMarkScores() {
  const src = readFileSync(resolve(REPO_ROOT, planner), 'utf8');
  const start = src.indexOf("      case 'kindling':");
  const end = src.indexOf("      case 'def_up':", start);
  const kinds = [...src.slice(start, end).matchAll(/case '([^']+)'/g)].map(m => m[1]);
  if (start < 0 || end < 0 || kinds.join() !== 'kindling,tailwind,sutra,penance')
    throw Error('Check the planner switch before removing its four mark scores');
  return Buffer.from(src.slice(0, start) + src.slice(end));
}
const previous = process.env.V7_PRE_STATUS === '1' ? withoutMarkScores() : null;
const dir = resolve(REPO_ROOT, 'output/v7/planner', name);
const write = (file, data) => writeFileSync(resolve(dir, file), data, { flag: 'wx' });
const hash = data => createHash('sha256').update(data).digest('hex');
mkdirSync(dir, { recursive: true });
const sources = {};
const meta = { sample, ref, pin, preStatus: !!previous, pairs: +size, workers: +workers,
  node: process.version, esbuild: version, bundles: {} };

// Capture every shared input only once, even if the working tree changes during a run.
for (const variant of ['old', 'new']) {
  const files = {};
  const result = await build({
    entryPoints: [resolve(REPO_ROOT, 'scripts/v61_sim/engine_exports.ts')], bundle: true,
    format: 'esm', platform: 'node', target: 'node24', write: false,
    plugins: [{ name: 'compare-planner-only', setup(b) {
      b.onLoad({ filter: /\.ts$/ }, ({ path }) => {
        const key = relative(REPO_ROOT, path).replaceAll('\\', '/');
        const useGit = key === planner ? variant === 'old' : pin;
        const contents = sources[(useGit ? ref : 'worktree') + key] ??= useGit
          ? key === planner && previous ? previous : execFileSync('git', ['show', ref + ':' + key], { cwd: REPO_ROOT })
          : readFileSync(path);
        files[key] = hash(contents);
        if (key === planner) write(variant + '-planner.txt', contents);
        return { contents, loader: 'ts' };
      });
    } }],
  });
  const bytes = result.outputFiles[0].contents;
  meta.bundles[variant] = { sha256: hash(bytes), files };
  write(variant + '.mjs', bytes);
}
const engine = await import(pathToFileURL(resolve(dir, 'old.mjs')));
const rng = mulberry32(sample === 'pilot' ? 73429611 : 83471933);
function pick(list, count) {
  const choices = list.slice();
  return Array.from({ length: count }, () => choices.splice(Math.floor(choices.length * rng()), 1)[0]);
}
const tasks = Array.from({ length: +size }, (_, id) => {
  const label = ['story', 'growing', 'low', 'mid', 'high'][id % 5];
  const [stageSpec, heroLevel] = label === 'story'
    ? pick([['2-3', 6], ['3-3', 10], ['4-3', 16], ['5-3', 21]], 1)[0]
    : label === 'growing' ? [1 + Math.floor(23 * rng()), 33]
    : [({ low: 24, mid: 48, high: 72 })[label] + Math.floor(24 * rng()), 50];
  const formation = pick(engine.PLAYABLE_DEITY_IDS, label === 'story' ? 5 : 6);
  const back = id => Number(!['tank', 'warrior'].includes(engine.DEITIES[id].role));
  formation.sort((a, b) => back(a) - back(b));
  const saveSpec = { heroLevel, treasureLevel: Math.floor(heroLevel * .4),
    awakenedMode: heroLevel < 50 ? 'eligible' : 'all', formation,
    treasures: pick(engine.ALL_TREASURE_IDS, label === 'story' ? 3 : 4),
    scrolls: pick(engine.ALL_SCROLL_IDS, 4) };
  return { id, stageSpec, saveSpec, seed: Math.floor(rng() * 1e9), policy: 'exact', meta: { label } };
});
meta.fixtures = hash(JSON.stringify(tasks));
write('fixtures.json', JSON.stringify(tasks));
write('source.json', JSON.stringify(meta, null, 2));

const outcomes = {};
for (const variant of ['old', 'new']) {
  const pool = new SimWorkerPool(resolve(dir, variant + '.mjs'), +workers);
  const start = performance.now();
  try {
    const rows = await pool.evalBatch(tasks, 12);
    outcomes[variant] = rows.map((row, i) => {
      if (row.id !== i || row.rounds > engine.ROUND_LIMIT) throw Error('Invalid result ' + i);
      return { won: row.won, timeout: row.timeout, rounds: row.rounds, alive: row.aliveCount, cards: row.cardsPlayed };
    });
    write(variant + '.json', JSON.stringify(outcomes[variant]));
    console.log(variant, r4((performance.now() - start) / 1000), 's');
  } finally {
    await pool.close();
  }
}
const groups = {};
for (const { id, meta: { label } } of tasks) {
  const a = outcomes.old[id], b = outcomes.new[id];
  for (const key of ['all', label]) {
    const g = groups[key] ??= { n: 0, old: {}, new: {}, gained: 0, lost: 0 };
    g.n++;
    for (const stat in a) {
      g.old[stat] = (g.old[stat] ?? 0) + a[stat];
      g.new[stat] = (g.new[stat] ?? 0) + b[stat];
    }
    if (b.won > a.won) g.gained++;
    if (a.won > b.won) g.lost++;
  }
}
for (const [label, g] of Object.entries(groups)) {
  const delta = (g.gained - g.lost) / g.n;
  const se = Math.sqrt(((g.gained + g.lost) / g.n - delta ** 2) / Math.max(1, g.n - 1));
  g.winRateDelta = r4(delta);
  g.pairedNormal95 = [r4(delta - 1.96 * se), r4(delta + 1.96 * se)];
  for (const x of [g.old, g.new]) {
    for (const s of ['rounds', 'alive', 'cards']) x[s] = r4(x[s] / g.n);
  }
  console.log(label, JSON.stringify(g));
}
write('result.json', JSON.stringify(groups, null, 2));
