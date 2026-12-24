// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Publish compact, deterministic summaries. Raw rows and timing stay local. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = resolve(root, 'output/v3/tactics');
const local = resolve(out, 'tables');
const destinations = [local];
if (process.env.V3_WRITE_TABLES === '1') destinations.push(resolve(root, 'docs/v3-strategy'));
const read = (name) => JSON.parse(readFileSync(resolve(out, name + '.json'), 'utf8'));
const { baseline, firstCandidate, all, byCase, controls, timing, training } = read('policies');
const runs = read('policy-pairs');
const { summary: differences, cases } = read('policy-diagnostics');
const combinations = read('combinations');
const relics = read('relics');
const endless = read('endless');
const reversals = read('policy-reversals');
const tanks = read('tanks');
const matrix = read('matrix-full');
const swaps = read('swaps');
const ult = read('ultimate');
const pressure = [read('campaign-pressure'), read('campaign-pressure-validation')];
const economy = ['economy', 'economy-rematch', 'economy-through-20'].map(read);
if (training || byCase.length !== 15 || all.n !== 3840 || controls.length !== 3 ||
    runs.length !== 15 || runs.some((r) => r.pairs.length !== 256 ||
      r.pairs.some(({ seed }, i) => seed !== 903641 + 4783 * i)) ||
    differences.all.gains !== controls[0].plus || differences.all.losses !== controls[0].minus ||
    cases.length !== differences.all.gains + differences.all.losses ||
    combinations.results.length !== 20 || combinations.seeds.length !== 160 || combinations.baseline !== baseline ||
    relics.results.length !== 440 || relics.seeds.length !== 20 || relics.results.some((r) => r.n !== 20) ||
    new Set(relics.results.map((r) => r.relic)).size !== 24 ||
    endless.saves !== 24 || endless.results.length !== 35 || endless.results.some((r) => r.n !== 96) ||
    endless.results.filter((r) => r.control).length !== 1 ||
    tanks.seeds.length !== 20 || tanks.results.length !== 144 ||
    timing.branches.max > 48 || matrix.n !== 971520 || matrix.data.all.count !== matrix.n ||
    swaps.seeds.length !== 32 || swaps.roster.length !== 256 || swaps.baseline !== baseline ||
    ult.seeds.length !== 160 || ult.forced.length !== 54 || ult.field.length !== 24 || ult.baseline !== baseline ||
    !pressure[1].validation || pressure[0].validation || economy.some((file) => file.seeds.length !== 24)) {
  throw new Error('Incomplete or incompatible evidence. Run the full verification.');
}
const sources = Object.keys(matrix.sources);
const hashes = execFileSync('git', ['hash-object', ...sources], { cwd: root, encoding: 'utf8' }).trim().split(/\r?\n/);
if (sources.some((name, i) => matrix.sources[name] !== hashes[i])) {
  throw new Error('Matrix inputs have changed. Run the full verification.');
}
function write(name, body) {
  for (const dir of destinations) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, name), body);
  }
}
function csv(name, rows) {
  const fields = [...new Set(rows.flatMap(Object.keys))];
  const quote = (x) => {
    const s = String(x ?? '');
    return /[,"\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  };
  write(name + '.csv', '\uFEFF' + [fields.join(','), ...rows.map((row) =>
    fields.map((key) => quote(row[key])).join(','))].join('\n') + '\n');
  console.log(name, rows.length);
}
const prefix = (prefix, fields) => Object.fromEntries(Object.entries(fields).map(([key, value]) => [prefix + key, value]));
csv('policy', byCase.map(({ id, name, n, legacy, current, plus, minus, deltaPoints, paired95 }, i) => ({
  id, name, n, plus, minus, deltaPoints, lower: paired95[0], upper: paired95[1],
  ...prefix('old_', legacy), ...prefix('new_', current),
  ...Object.fromEntries(controls.map(({ version, byCase }) => [version + '_wins', byCase[i].wins])),
})));
csv('outcomes', runs.flatMap(({ opts, pairs }) => pairs.map(({ seed, ...strategies }) => ({
  id: opts.id, name: opts.label, seed, ...Object.assign({}, ...Object.entries(strategies).map(
    ([version, { win, rounds, cards, spent, hp }]) => prefix(version + '_', { win, rounds, cards, spent, hp }))),
}))));
csv('disagreements', cases.map(({ label, stage, seed, delta, full, single, sameSet }) => ({
  stage, label, seed, delta, round: full.round, spirit: full.spirit, sameSet,
  proposal: full.proposal.join('>'), actual: full.actual.join('>'), oneStep: single.actual.join('>') || 'pass',
  array: full.before.enemyArray, ultimates: full.ultimates.join('>'),
})));
csv('examples', reversals.map(({ opts, seed, direction, legacy, current, history }) => {
  const i = history.current.findIndex((row, i) => row.played !== history.legacy[i]?.played);
  if (i < 0 || !history.legacy[i]) throw new Error('Missing first paired disagreement');
  const row = history.current[i];
  return {
    id: opts.id, name: opts.label, seed, direction, round: row.round, spirit: row.spirit,
    playable: row.playable.join('>'), legacy: history.legacy[i].played ?? 'pass', current: row.played ?? 'pass',
    proposed: row.proposed.join('>'), oldRounds: legacy.rounds, newRounds: current.rounds,
  };
}));
csv('combinations', combinations.results);
csv('tanks', tanks.results);
csv('relics', relics.results);
csv('endless', endless.results);
csv('heroes', swaps.roster.map((row) => ({ ...row, treasureLevel: row.treasureLevel ?? 1, refine: row.refine ?? 1 })));
csv('interactions', Object.entries(matrix.data).map(([group, row]) => ({
  group, n: row.count, ...row.averages, minDamage: row.min[0], maxDamage: row.max[0],
  maxBatch: row.max[matrix.metrics.indexOf('roundEvents')],
})));
for (const group of ['forced', 'field']) {
  csv('ultimate-' + group, ult[group].map(({ reference, current, ...condition }) => ({
    ...condition, ...prefix('old_', reference), ...prefix('new_', current),
  })));
}
csv('campaign', pressure.flatMap(({ validation, selectedSets, summary }) => summary.filter((row) =>
  row.set === 0 || row.set === selectedSets[row.id]).map((row) => ({ validation, ...row }))));
csv('progress', economy.flatMap(({ scheduledRematches, lastFloor, budget, summary }) => summary.map((s) => ({
  scheduledRematches, lastFloor, budget, ...Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'object')),
  ...prefix('end_', s.averageEnd), ...Object.assign({}, ...Object.entries(s.growth).map(([k, v]) => prefix(k + '_', v))),
}))));
write('results.json', JSON.stringify({
  baseline, firstCandidate, matrixSources: matrix.sources,
  policy: { all, controls: controls.map(({ byCase, ...metrics }) => metrics), differences },
  matrix: { n: matrix.n, rounds: matrix.resolvedRounds, casts: matrix.casts, relics: matrix.relics, extremes: matrix.best },
  campaign: pressure.map(({ validation, n, selectedSets }) => ({ validation, n, selectedSets })),
  costs: economy[0].costs,
}, null, 2) + '\n');
