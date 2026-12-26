// Standalone holdout. All teams and seeds are fixed before playing a battle.
// node scripts/v7_sim/teamReview.mjs > path/to/review.json
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { buildSave, mulberry32, REPO_ROOT } from '../v61_sim/helpers.mjs';
import { kit } from './rankSets.mjs';

const raw = await build({
  entryPoints: [REPO_ROOT + '/scripts/v61_sim/engine_exports.ts'],
  bundle: true, format: 'esm', platform: 'node', write: false,
});
const e = await import('data:text/javascript;base64,' + Buffer.from(raw.outputFiles[0].contents).toString('base64'));
const pool = [...e.PLAYABLE_DEITY_IDS];
const random = mulberry32(708301);
for (let i = pool.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1));
  [pool[i], pool[j]] = [pool[j], pool[i]];
}
// Optional follow-up at lower floors after the hardest slot-4 group scored
// zero wins. Keep its seeds and results distinct from the original holdout.
const middle = process.argv.includes('--middle');
const seeds = middle ? [710393, 710916, 711439] : [708824, 709347, 709870];
const sample = middle ? [{ level: 50, floors: [41,47,53,59,64,70,76,82] }] : [
  { level: 25, floors: [13,16,19,22,25,28,31,34] },
  { level: 50, floors: [73,79,87,93,102,113,124,135] },
];
// Use average ranks for ties. All wins are worth the same, even after 20 rounds.
function centeredRanks(values) {
  return values.map(x => values.reduce((sum, y) => sum + Math.sign(x - y), 0) / 2);
}
function correlation(rows) {
  const power = centeredRanks(rows.map(r => r.power));
  const wins = centeredRanks(rows.map(r => r.wins));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const denominator = Math.sqrt(dot(power, power) * dot(wins, wins));
  return denominator ? dot(power, wins) / denominator : null;
}
const teams = [
  // Each deity plays every slot once in each progression group.
  { type: 'rotation', kitIndex: 3, formations: pool.map((_, i) =>
    [0,1,5,11,17,26].map(offset => pool[(i + offset) % pool.length])) },
  ...[0,1].map(kitIndex => {
    const core = kit[kitIndex][1].split(' ');
    const slot = kitIndex === 0 ? 2 : 4;
    core[slot] = null;
    return { type: 'slot' + slot, kitIndex, formations: pool.filter(id => !core.includes(id))
      .map(id => core.map(hero => hero ?? id)) };
  }),
];
const groups = [];
for (const { level, floors } of sample) {
  for (const { type, kitIndex, formations } of teams) {
    const treasures = kit[kitIndex][3].split(' ');
    const scrolls = kit[kitIndex][4].split(' ');
    const rows = formations.map(formation => {
      const save = buildSave(e, { formation, treasures, scrolls, heroLevel: level,
        treasureLevel: level / 2.5, awakenedMode: level === 50 ? 'all' : 'none' });
      const p = e.formationPower(save);
      assert.equal(p.total, p.deities + p.treasures + p.deck + p.resonance + p.bonds);
      assert.equal(p.deck, p.exclusives + p.actives + p.manuscripts);
      assert.equal(p.bonds, [...p.links, ...p.characterBonds].reduce((s, link) => s + link.score, 0));
      const results = floors.map(floor => seeds.map(seed => {
        const { state, winner } = e.simulateFullBattle(e.buildEndlessStage(floor), save, seed, 'tactical');
        assert.equal(state.phase, 'finished');
        const players = state.units.filter(u => u.team === 'player');
        assert.equal(new Set(players.map(u => u.slot)).size, 6);
        return winner === 'player' ? 1 : 0;
      }).reduce((a, b) => a + b, 0));
      return { formation, power: p.total, wins: results.reduce((a, b) => a + b, 0), results };
    });
    const summary = { level, type, rho: correlation(rows), n: rows.length * floors.length * seeds.length,
      wins: rows.reduce((s, r) => s + r.wins, 0) };
    console.error(summary);
    groups.push({ ...summary, floors, treasures, scrolls, rows });
  }
}
console.log(JSON.stringify({ seeds, groups }, null, 2));
