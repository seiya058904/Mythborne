// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** One process at a time, with isolated options for each experiment.
 * node scripts/v3_strategy_verify.mjs                  # writes to the ignored archive only
 * node scripts/v3_strategy_verify.mjs --prepare-only   # stage matching sources without simulations
 * node scripts/v3_strategy_verify.mjs --write-tables   # also writes tables inside that archive
 */
import { spawnSync } from 'node:child_process';
import { runner, studyRoot } from './v3_strategy_archive.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const flags = new Set(process.argv.slice(2));
for (const argument of flags) {
  if (!['--write-tables', '--skip-matrix', '--prepare-only'].includes(argument)) throw new Error('Unknown option ' + argument);
}
const root = studyRoot();
if (flags.has('--prepare-only')) process.exit(0);
const out = resolve(root, 'output/v3/tactics');
mkdirSync(out, { recursive: true });
const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('V3_')));
function run(name, script, options = {}) {
  const start = performance.now();
  console.log('[start]', name);
  const result = spawnSync(process.execPath, [runner, 'scripts/v3_strategy' + script],
    { cwd: root, env: { ...base, ...options }, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024, windowsHide: true });
  const detail = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(resolve(out, name + '.log'), detail);
  if (result.error || result.status !== 0) {
    console.error(detail);
    throw result.error ?? new Error(name + ' failed with code ' + result.status);
  }
  console.log('[done]', name, ((performance.now() - start) / 1000).toFixed(1), 's');
}

run('policies', '.ts');
run('differences', '_diagnostics.ts');
run('combinations', '_combos.ts');
run('first-ultimates', '_ult.ts');
run('role-swaps', '_balance.ts');
run('role-context', '_tanks.ts');
run('relic-context', '_relics.ts');
run('economy', '_economy.ts');
run('economy-rematch', '_economy.ts', { V3_REMATCH: '1' });
run('economy-long', '_economy.ts', { V3_FLOOR: '20' });
run('endless-entry', '_endless.ts');
for (const validation of ['0', '1']) {
  const cohort = validation === '1' ? 'validation' : 'calibration';
  run('snapshots-' + cohort, '_economy.ts', { V3_FIXTURES: '1', V3_VALIDATION: validation });
  run('pressure-' + cohort, '_tuning.ts', { V3_VALIDATION: validation });
}
if (!flags.has('--skip-matrix')) run('matrix-verification', '_matrix.ts');
run('tables', '_report.mjs', { V3_WRITE_TABLES: flags.has('--write-tables') ? '1' : '0' });
