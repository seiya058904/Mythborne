// Isolated four-cell contrasts for both status pairs. These seeds and builds
// are deliberately separate from probe.mjs and its historical denominator.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSave, REPO_ROOT } from '../v61_sim/helpers.mjs';

const name = process.argv[2];
assert.match(name || '', /^[a-z0-9_-]+$/);
const dir = resolve(REPO_ROOT, 'output/v7/sim', name);
const snapshot = JSON.parse(readFileSync(resolve(dir, 'snapshot.json'), 'utf8'));
const path = resolve(dir, 'engine.mjs');
assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), snapshot.bundleSha256);
const engine = await import(pathToFileURL(path));
const seed = 927311;
const floors = [48,72,96].flatMap(lo => Array.from({length:16},(_,i) => lo+i));
const builds = {}, groups = {};
for (const a of [0,1]) for (const b of [0,1]) {
  builds['fire'+a+b] = {
    formation: ['niu_mowang','nezha','zhao_gongming',a?'tieshan':'baize',b?'hong_haier':'wen_zhong','jiang_ziya'],
    treasures: ['feng_huo_banner','zi_jin_gourd','jade_disc_fate','annihilation_mill'],
    scrolls: ['array_wuxing','art_battle_drum','art_break_array','guard_jinguang'],
  };
  builds['guard'+a+b] = {
    formation: ['pangu','sun_wukong',a?'sha_wujing':'ao_bing',b?'tang_sanzang':'guanyin','hou_yi','yang_jian'],
    treasures: ['qian_kun_ding','kaiti_axe','xuanyuan_sword','chaos_bell'],
    scrolls: ['array_bagua','art_divine_focus','art_battle_drum','guard_jinguang'],
  };
}
const consumed = {tailwind:'借风·引火', kindling:'火引·燎原', sutra:'净衣·化厄', penance:'戒印·夺气'};
let games = 0, replayChecks = 0;
for (const [key,spec] of Object.entries(builds)) {
  const stats = groups[key] = {
    outcomes:'', wins:0, timeouts:0, rounds:0, maxRound:0, maxCards:0, ignitedDamage:0,
    usage:Object.fromEntries(Object.keys(consumed).map(k => [k,{applied:0, spent:0, games:0}])),
    enemySpent:0, bursts:0, mixedHits:0,
  };
  for (const floor of floors) {
    const stage = engine.buildEndlessStage(floor);
    const save = buildSave(engine, spec);
    const {state} = engine.createBattleState(stage, save, seed);
    const party = new Set(state.units.filter(u => u.team === 'player').map(u => u.uid));
    const seen = new Set();
    let rounds = 0;
    while (state.phase !== 'finished') {
      assert(++rounds <= engine.ROUND_LIMIT);
      const used = new Set();
      while (state.phase === 'player_planning' && used.size < 8) {
        const uid = engine.pickAutoCardUid(state);
        if (!uid) break;
        assert(!used.has(uid));
        used.add(uid);
        assert(engine.playCard(state, uid).ok);
      }
      stats.maxCards = Math.max(stats.maxCards, used.size);
      if (state.phase === 'finished') break;
      const events = engine.executeArenaRound(state);
      const casters = new Set(), paid = new Set();
      let spentWind = false;
      for (const [i,e] of events.entries()) {
        if (e.type === 'cast') {
          assert(!casters.has(e.casterUid));
          casters.add(e.casterUid);
          paid.clear();
          spentWind = false;
        }
        if (e.type !== 'status' || !Object.hasOwn(consumed,e.kind)) continue;
        const friendly = party.has(e.targetUid) === ['tailwind','sutra'].includes(e.kind);
        if (friendly && e.applied) stats.usage[e.kind].applied++;
        if (e.label !== consumed[e.kind]) continue;
        assert(!e.statusesAfter.some(s => s.kind === e.kind));
        const mark = e.targetUid + '/' + e.kind;
        assert(!paid.has(mark));
        paid.add(mark);
        if (!friendly) { stats.enemySpent++; continue; }
        seen.add(e.kind);
        stats.usage[e.kind].spent++;
        if (e.kind === 'tailwind') spentWind = true;
        if (e.kind === 'kindling') {
          const tick = events[i+1];
          assert(tick.type === 'damage' && tick.isDot && tick.bonusLabel === '燎原');
          stats.bursts++;
          stats.mixedHits += Number(spentWind);
          stats.ignitedDamage += tick.effective + tick.shieldAbsorbed;
        }
      }
    }
    const won = state.winner === 'player';
    const timeout = !won && state.round === engine.ROUND_LIMIT && state.units.some(u => u.alive && party.has(u.uid));
    stats.wins += Number(won);
    stats.timeouts += Number(timeout);
    stats.outcomes += won ? 'W' : timeout ? 'T' : 'L';
    stats.rounds += state.round;
    stats.maxRound = Math.max(stats.maxRound, state.round);
    for (const k of seen) stats.usage[k].games++;
    if (games++ % 16 === 0) {
      const reference = engine.simulateFullBattle(stage, save, seed, 'tactical');
      assert.equal(reference.winner, state.winner);
      assert.equal(reference.rounds, state.round);
      assert.deepEqual(reference.state.units, state.units);
      replayChecks++;
    }
  }
  console.log(key, stats.wins, stats.timeouts, stats.rounds, stats.bursts, stats.usage.sutra.spent, stats.usage.penance.spent);
}
writeFileSync(resolve(dir,'status.json'), JSON.stringify({snapshot, games, replayChecks, seed, floors, builds, groups}, null, 2), {flag:'wx'});
