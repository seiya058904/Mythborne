// node scripts/v7_planner/marks.mjs NAME [pilot|holdout]
// Use compare.mjs with V7_PRE_STATUS=1 first. Both bundles have the four
// status mechanics. Only the planner's treatment of surviving marks differs.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSave, REPO_ROOT } from '../v61_sim/helpers.mjs';

const [name, sample = 'holdout'] = process.argv.slice(2);
assert.match(name || '', /^[a-z0-9_-]+$/);
assert(['pilot', 'holdout'].includes(sample));
const seeds = sample === 'pilot' ? [712389, 947831] : [118392, 775119];
const dir = resolve(REPO_ROOT, 'output/v7/planner', name);
const manifest = JSON.parse(readFileSync(resolve(dir, 'source.json'), 'utf8'));
assert(manifest.preStatus);
const old = await import(pathToFileURL(resolve(dir, 'old.mjs')));
const current = await import(pathToFileURL(resolve(dir, 'new.mjs')));
const teams = {
  fire: {
    formation: ['niu_mowang', 'nezha', 'zhao_gongming', 'tieshan', 'hong_haier', 'jiang_ziya'],
    treasures: ['feng_huo_banner', 'zi_jin_gourd', 'jade_disc_fate', 'annihilation_mill'],
    scrolls: ['array_wuxing', 'art_battle_drum', 'art_break_array', 'guard_jinguang'],
  },
  guard: {
    formation: ['pangu', 'sun_wukong', 'sha_wujing', 'tang_sanzang', 'hou_yi', 'yang_jian'],
    treasures: ['qian_kun_ding', 'kaiti_axe', 'xuanyuan_sword', 'chaos_bell'],
    scrolls: ['array_bagua', 'art_divine_focus', 'art_battle_drum', 'guard_jinguang'],
  },
};
const marks = { tailwind: '借风·引火', kindling: '火引·燎原', sutra: '净衣·化厄', penance: '戒印·夺气' };
function play(engine, spec, floor, seed) {
  const { state } = engine.createBattleState(engine.buildEndlessStage(floor), buildSave(engine, spec), seed);
  const player = new Set(state.units.filter(u => u.team === 'player').map(u => u.uid));
  const turns = [];
  while (!state.winner) {
    assert(turns.length < engine.ROUND_LIMIT);
    const cards = [], spent = [];
    while (!state.winner && cards.length < 8) {
      const uid = engine.pickAutoCardUid(state);
      if (!uid) break;
      cards.push(state.hand.find(c => c.uid === uid).name);
      assert(engine.playCard(state, uid).ok);
    }
    const events = state.winner ? [] : engine.executeArenaRound(state);
    let ignition = 0;
    for (const [i, e] of events.entries()) {
      if (e.type !== 'status' || e.label !== marks[e.kind]) continue;
      if (player.has(e.targetUid) !== ['tailwind', 'sutra'].includes(e.kind)) continue;
      spent.push(e.kind);
      if (e.kind === 'kindling') {
        const hit = events[i + 1];
        assert.equal(hit.bonusLabel, '燎原');
        ignition += hit.effective + hit.shieldAbsorbed;
      }
    }
    turns.push({ cards, spent, ignition, marks: state.units.flatMap(u => u.alive
      ? u.statuses.filter(s => Object.hasOwn(marks, s.kind)).map(s => u.uid + ':' + s.kind) : []) });
  }
  return { win: state.winner === 'player', rounds: state.round, turns };
}
const groups = {}, differences = [];
for (const [key, spec] of Object.entries(teams)) {
  const group = groups[key] = { n: 0, old: 0, current: 0, gained: 0, lost: 0, changed: 0 };
  for (const seed of seeds) for (let floor = 48; floor < 112; floor++) {
    const a = play(old, spec, floor, seed), b = play(current, spec, floor, seed);
    group.n++;
    group.old += Number(a.win);
    group.current += Number(b.win);
    group.gained += Number(b.win && !a.win);
    group.lost += Number(a.win && !b.win);
    const i = a.turns.findIndex((turn, i) => turn.cards.join('/') !== b.turns[i]?.cards.join('/'));
    if (i < 0) { assert.deepEqual(a, b); continue; }
    group.changed++;
    for (let j = 0; j < i; j++) assert.deepEqual(a.turns[j], b.turns[j]);
    const summary = x => ({ won: x.win, rounds: x.rounds, turns: x.turns.slice(i, i + 2) });
    differences.push({ key, seed, floor, round: i + 1, old: summary(a), current: summary(b) });
  }
  console.log(key, group);
}
const file = sample === 'pilot' ? 'marks-pilot.json' : 'marks.json';
writeFileSync(resolve(dir, file), JSON.stringify({ sample, seeds, teams, groups, differences }, null, 2), { flag: 'wx' });
