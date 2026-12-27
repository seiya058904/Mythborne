import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function run(dir, ...options) {
  const cmd = execFileSync(process.execPath, ['scripts/power-study.mjs', '--out', dir, '--workers', '1', ...options], { encoding: 'utf8' });
  const report = JSON.parse(cmd.split(/\r?\n/)[0]);
  const [header, ...lines] = readFileSync(report.file, 'utf8').trimEnd().split('\n').map(JSON.parse);
  return { ...report, header, rows: lines.map(l => l.row) };
}

test('real-engine bond focus, cache reuse, and explicit identical replay', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mythborne-power-test-'));
  const first = run(dir, '--mode', 'quick', '--focus', 'sanqing');
  assert.equal(first.rows.length, 1);
  const [row] = first.rows;
  assert.equal(row.builds[0].disabledBond, 'sanqing');
  assert.deepEqual(row.builds[0].formation, row.builds[1].formation);
  assert.equal(row.features[0].f['bond:sanqing'], undefined);
  assert.ok(row.features[1].f['bond:sanqing'] > 0);
  assert.equal(row.schedule.length, 12);
  assert.equal(row.probes.length, 15);
  assert.equal(run(dir, '--mode', 'quick', '--focus', 'sanqing').pending, 0);
  const extended = run(dir, '--mode', 'quick', '--focus', 'sanqing,zixiao');
  assert.equal(extended.reused, 1);
  assert.equal(extended.pending, 1);
  assert.deepEqual(extended.rows.find(r => r.group === row.group).results, row.results);
  const replay = run(dir, '--replay', first.file);
  assert.deepEqual(replay.rows[0].schedule, row.schedule);
  assert.deepEqual(replay.rows[0].results, row.results);
  assert.equal(replay.rows[0].probes.length, 0);
  assert.equal(replay.header.replaySource, first.header.fingerprint);
  const confirm = run(dir, '--replay', first.file, '--new-seeds', '--seed', '489733');
  const seeds = new Set(row.schedule.map(x => x[2]));
  assert.deepEqual(confirm.rows[0].schedule.map(x => x.slice(0, 2)), row.schedule.map(x => x.slice(0, 2)));
  assert.ok(confirm.rows[0].schedule.every(x => !seeds.has(x[2])));
});
