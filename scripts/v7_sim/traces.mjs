// Walk the public card/round APIs so paid resources and counter triggers remain
// observable. Never load a player's save or patch the engine to gather events.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSave, REPO_ROOT } from '../v61_sim/helpers.mjs';

const name = process.argv[2];
assert.match(name || '', /^[a-z0-9_-]+$/);
const dir = resolve(REPO_ROOT, 'output/v7/sim', name);
const { builds, snapshot } = JSON.parse(readFileSync(resolve(dir,'main.json'), 'utf8'));
const engine = await import(pathToFileURL(resolve(dir,'engine.mjs')));
const seeds = [723013, 733031];
const floors = [48, 80, 96].flatMap(start => Array.from({length: 16}, (_,i) => start + i));
const groups = {};
let battles = 0, replayChecks = 0;
for (const team of ['shield11','siege11','west10','west11','carry10','carry11','twin','mortal','sword','thunder']) {
  const spec = builds[team];
  const stats = groups[team] = { games: 0, wins: 0, timeouts: 0, maxRounds: 0, maxCards: 0, maxCounters: 0,
    panguStrong: 0, cleaveGames: 0, cleaves: 0, hits: 0, cleaveHp: 0, cleaveShieldPctSum: 0,
    bondGames: 0, releases: 0, releaseHits: 0, releaseHp: 0, rescues: 0, rescueWins: 0,
    dingGames: 0, dingProcs: 0, dingRage: 0, coreCasts: {} };
  for (const floor of floors) for (const seed of seeds) {
    const stage = engine.buildEndlessStage(floor);
    const save = buildSave(engine, spec);
    const { state } = engine.createBattleState(stage, save, seed);
    const party = new Map(state.units.filter(u => u.team === 'player').map(u => [u.uid,u]));
    const flags = new Set();
    let rounds = 0;
    while (state.phase !== 'finished') {
      assert(++rounds <= engine.ROUND_LIMIT, 'No progress in planning');
      const used = new Set();
      while (state.phase === 'player_planning' && used.size < 8) {
        const uid = engine.pickAutoCardUid(state);
        if (!uid) break;
        assert(!used.has(uid), 'Card replayed in same round');
        used.add(uid);
        assert(engine.playCard(state, uid).ok);
      }
      stats.maxCards = Math.max(stats.maxCards, used.size);
      if (state.phase === 'finished') break;
      const shield = new Map([...party].map(([uid,u]) => [uid,u.statuses.find(s=>s.kind==='shield')?.value || 0]));
      const events = engine.executeArenaRound(state);
      const paid = new Set(), casters = new Set(), defenders = new Set();
      let counters = 0, release, cleave;
      for (const [i,e] of events.entries()) {
        if (e.type === 'cast') {
          assert(!casters.has(e.casterUid), 'Extra move');
          casters.add(e.casterUid);
          release = cleave = undefined;
          if (e.deityId === 'pangu' && party.has(e.casterUid) && e.skillKind !== 'basic') stats.panguStrong++;
        }
        if (e.type === 'status' && e.label === '化盾开天') {
          assert(!paid.has('axe') && party.get(e.targetUid)?.deityId === 'pangu');
          paid.add('axe');
          cleave = shield.get(e.targetUid);
          assert(cleave > 0 && !e.statusesAfter.some(s=>s.kind==='shield'));
          stats.cleaveShieldPctSum += cleave/party.get(e.targetUid).maxHp;
          stats.cleaves++;
          flags.add('cleave');
        }
        if (e.type === 'status' && e.label === '补天·破界') {
          assert(!paid.has('bond') && party.has(e.targetUid));
          assert.equal(e.statusesAfter.find(s=>s.kind==='heartlink')?.stacks,1);
          paid.add('bond');
          release = e.targetUid;
          const key = party.get(release).deityId;
          stats.coreCasts[key] = (stats.coreCasts[key] || 0)+1;
          stats.releases++;
          flags.add('bond');
        }
        if (e.type === 'status' && e.pulse?.kind === 'rescue' && party.get(e.pulse.sourceUid)?.deityId === 'nuwa') {
          stats.rescues++;
          flags.add('rescue');
        }
        if (e.type === 'treasure_passive' && e.treasureId === 'qian_kun_ding') {
          assert(!defenders.has(e.targetUid) && party.has(e.targetUid));
          defenders.add(e.targetUid);
          const next = events[i+1];
          assert(next.type === 'rage' && next.targetUid === e.targetUid && next.delta > 0);
          stats.dingProcs++;
          stats.dingRage += next.delta;
          flags.add('ding');
        }
        if (e.type === 'damage') {
          if (e.isCounter) counters++;
          if (e.bonusLabel === '开天') {
            assert(e.isTrue && e.isReaction && e.shieldAbsorbed === 0);
            assert.equal(e.amount, Math.round(cleave*1.5));
            stats.hits++;
            stats.cleaveHp += e.effective;
          }
          if (party.has(e.sourceUid) && !e.isReaction && !e.isCounter && !e.isDot) {
            assert.notEqual(party.get(e.sourceUid).deityId, 'nuwa');
            if (e.sourceUid === release) {
              assert.equal(e.shieldAbsorbed, 0);
              stats.releaseHits++;
              stats.releaseHp += e.effective;
            }
          }
        }
        if (e.statusesAfter) shield.set(e.targetUid,e.statusesAfter.find(s=>s.kind==='shield')?.value || 0);
        if (e.shieldAfter !== undefined) shield.set(e.targetUid,e.shieldAfter);
      }
      stats.maxCounters = Math.max(stats.maxCounters, counters);
    }
    const win = state.winner === 'player';
    stats.maxRounds = Math.max(stats.maxRounds, state.round);
    stats.wins += Number(win);
    stats.timeouts += Number(!win && state.round === engine.ROUND_LIMIT && [...party.values()].some(u=>u.alive));
    for (const f of ['cleave','bond','ding']) stats[f+'Games'] += Number(flags.has(f));
    stats.rescueWins += Number(win && flags.has('rescue'));
    if (stats.games % 16 === 0) {
      const reference = engine.simulateFullBattle(stage, save, seed, 'tactical');
      assert.equal(reference.winner, state.winner);
      assert.equal(reference.rounds, state.round);
      assert.deepEqual(reference.state.units, state.units);
      replayChecks++;
    }
    battles++;
    stats.games++;
  }
  console.log(team, stats.games, 'games', stats.cleaves, 'cleaves', stats.releases, 'releases', stats.dingProcs, 'rage procs');
}
writeFileSync(resolve(dir,'traces.json'), JSON.stringify({snapshot, battles, replayChecks, seeds, floors, groups}, null, 2), {flag:'wx'});
