import { parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { simulateFastBattle } from './fast_policy.mjs';
import { buildSave, resolveStage, summarizeBattle, mulberry32 } from './helpers.mjs';

const engine = await import(pathToFileURL(workerData.bundlePath).href);

// Cache stages by key so buildEndlessStage isn't rebuilt millions of times
const stageCache = new Map();
function getStage(stageSpec) {
  let s = stageCache.get(stageSpec);
  if (!s) {
    s = resolveStage(engine, stageSpec);
    stageCache.set(stageSpec, s);
  }
  return s;
}

function runOne(stageSpec, saveSpec, seed, policy) {
  const stage = getStage(stageSpec);
  const save = buildSave(engine, saveSpec);
  if (policy === 'fast') {
    return simulateFastBattle(engine, stage, save, seed);
  }
  return engine.simulateFullBattle(stage, save, seed, 'tactical');
}

function pickDistinct(rng, arr, k) {
  const copy = arr.slice();
  const out = [];
  for (let i = 0; i < k && copy.length > 0; i++) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy[idx]);
    copy[idx] = copy[copy.length - 1];
    copy.pop();
  }
  return out;
}

/** Place 6 heroes sensibly into front (0..2) and back (3..5) rows, with optional slight permutation */
function arrangeFormation(rng, heroes6, randomSlots = false) {
  if (randomSlots) {
    return pickDistinct(rng, heroes6, heroes6.length);
  }
  const frontPref = [];
  const backPref = [];
  for (const id of heroes6) {
    const role = engine.DEITIES[id].role;
    if (role === 'tank' || role === 'warrior') frontPref.push(id);
    else backPref.push(id);
  }
  // Shuffle within groups
  const f = pickDistinct(rng, frontPref, frontPref.length);
  const b = pickDistinct(rng, backPref, backPref.length);
  const ordered = [...f, ...b];
  // Fill slots 0..2 from front-most, 3..5 from back-most
  const form = ordered.slice(0, 6);
  // Ensure slots 0..2 and 3..5 are internally shuffled
  const front = pickDistinct(rng, form.slice(0, 3), 3);
  const back = pickDistinct(rng, form.slice(3, 6), 3);
  return [...front, ...back];
}

function emptyHeroAcc() {
  return {
    n: 0, wins: 0, timeouts: 0, rounds: 0, alive: 0, hpPct: 0,
    dealt: 0, taken: 0, healed: 0, shielded: 0, guarded: 0, assist: 0, control: 0, exCasts: 0,
    frontN: 0, frontWins: 0, backN: 0, backWins: 0,
    heartlinkChosen: 0, nuwaWithN: 0,
    byFloor: {},
  };
}

function ensureHero(map, id) {
  let h = map[id];
  if (!h) { h = emptyHeroAcc(); map[id] = h; }
  return h;
}

function emptyPairAcc() {
  return { n: 0, wins: 0, rounds: 0 };
}

parentPort.on('message', (msg) => {
  const { jobId, type, payload } = msg;
  try {
    if (type === 'eval_batch') {
      const results = [];
      for (const task of payload.tasks) {
        const res = runOne(task.stageSpec, task.saveSpec, task.seed, task.policy ?? 'exact');
        const summary = summarizeBattle(engine, res);
        results.push({ id: task.id, meta: task.meta, ...summary });
      }
      parentPort.postMessage({ jobId, ok: true, results });
      return;
    }

    if (type === 'evo_eval_batch') {
      // payload: { candidates: [{ id, formation, treasures, scrolls }], tests: [{ floor, seed }], policy, heroLevel, treasureLevel, awakenedMode }
      const { candidates, tests, policy = 'exact', heroLevel = 50, treasureLevel = 20, awakenedMode = 'all' } = payload;
      const out = [];
      for (const cand of candidates) {
        let wins = 0, rounds = 0, hpSum = 0, timeouts = 0, aliveSum = 0;
        let floorScore = 0;
        const perFloor = {};
        const save = buildSave(engine, {
          formation: cand.formation,
          treasures: cand.treasures,
          scrolls: cand.scrolls,
          heroLevel,
          treasureLevel,
          awakenedMode,
        });
        for (const t of tests) {
          const stage = getStage(t.floor);
          const res = policy === 'fast'
            ? simulateFastBattle(engine, stage, save, t.seed)
            : engine.simulateFullBattle(stage, save, t.seed, 'tactical');
          const won = res.winner === 'player' ? 1 : 0;
          const pUnits = res.state.units.filter((u) => u.team === 'player');
          const alive = pUnits.filter((u) => u.alive).length;
          const to = !won && res.rounds >= engine.ROUND_LIMIT && alive > 0 ? 1 : 0;
          wins += won;
          rounds += res.rounds;
          hpSum += res.avgHpPct;
          timeouts += to;
          aliveSum += alive;
          if (won) floorScore += (typeof t.floor === 'number' ? t.floor : 20);
          const fk = String(t.floor);
          if (!perFloor[fk]) perFloor[fk] = { n: 0, w: 0, r: 0 };
          perFloor[fk].n++;
          perFloor[fk].w += won;
          perFloor[fk].r += res.rounds;
        }
        out.push({
          id: cand.id,
          n: tests.length,
          wins,
          rounds,
          hpSum,
          timeouts,
          aliveSum,
          floorScore,
          perFloor,
        });
      }
      parentPort.postMessage({ jobId, ok: true, results: out });
      return;
    }

    if (type === 'mc_chunk') {
      // Stratified randomized Monte Carlo directly inside worker (zero IPC bloat!)
      const {
        count,
        chunkSeed,
        floors,
        policy = 'exact',
        heroLevel = 50,
        treasureLevel = 20,
        awakenedMode = 'all',
        forcedPairs = null, // optional array of [idA, idB] to ensure pair coverage
        loadoutPool = null, // optional curated pool of { treasures, scrolls } or null for random
        randomSlotsProb = 0.2,
      } = payload;

      const rng = mulberry32(chunkSeed);
      const heroIds = engine.PLAYABLE_DEITY_IDS;
      const treasureIds = engine.ALL_TREASURE_IDS;
      const artIds = engine.getScrollsByCategory('art').map((s) => s.id);
      const arrayIds = engine.getScrollsByCategory('array').map((s) => s.id);
      const guardIds = engine.getScrollsByCategory('guardian').map((s) => s.id);

      const heroes = {};
      const pairs = {};
      const treasures = {};
      const scrolls = {};
      const resonances = {};
      const byFloor = {};
      let totalWins = 0, totalRounds = 0, totalTimeouts = 0;

      for (let i = 0; i < count; i++) {
        let team6;
        if (forcedPairs && forcedPairs.length > 0) {
          const [a, b] = forcedPairs[i % forcedPairs.length];
          const rest = heroIds.filter((h) => h !== a && h !== b);
          team6 = [a, b, ...pickDistinct(rng, rest, 4)];
        } else {
          team6 = pickDistinct(rng, heroIds, 6);
        }
        const formation = arrangeFormation(rng, team6, rng() < randomSlotsProb);

        let eqTreasures;
        let eqScrolls;
        if (loadoutPool && rng() < 0.5) {
          const lp = loadoutPool[Math.floor(rng() * loadoutPool.length)];
          eqTreasures = lp.treasures;
          eqScrolls = lp.scrolls;
        } else {
          eqTreasures = pickDistinct(rng, treasureIds, 4);
          // Realistic deck: 2 arts, 1 array, 1 guardian (75%) or completely random 4 scrolls (25%)
          if (rng() < 0.75) {
            eqScrolls = [
              ...pickDistinct(rng, artIds, 2),
              ...pickDistinct(rng, arrayIds, 1),
              ...pickDistinct(rng, guardIds, 1),
            ];
          } else {
            eqScrolls = pickDistinct(rng, engine.ALL_SCROLL_IDS, 4);
          }
        }

        const floor = floors[i % floors.length];
        const battleSeed = Math.floor(rng() * 1e9) + 1;
        const save = buildSave(engine, {
          formation,
          treasures: eqTreasures,
          scrolls: eqScrolls,
          heroLevel,
          treasureLevel,
          awakenedMode,
        });
        const stage = getStage(floor);
        const res = policy === 'fast'
          ? simulateFastBattle(engine, stage, save, battleSeed)
          : engine.simulateFullBattle(stage, save, battleSeed, 'tactical');
        const sum = summarizeBattle(engine, res);

        totalWins += sum.won;
        totalRounds += sum.rounds;
        totalTimeouts += sum.timeout;

        const fk = String(floor);
        if (!byFloor[fk]) byFloor[fk] = { n: 0, wins: 0, rounds: 0, timeouts: 0 };
        byFloor[fk].n++;
        byFloor[fk].wins += sum.won;
        byFloor[fk].rounds += sum.rounds;
        byFloor[fk].timeouts += sum.timeout;

        const hasNuwa = formation.includes('nuwa');
        for (const hid of formation) {
          const u = sum.units[hid];
          if (!u) continue;
          const acc = ensureHero(heroes, hid);
          acc.n++;
          acc.wins += sum.won;
          acc.timeouts += sum.timeout;
          acc.rounds += sum.rounds;
          acc.alive += u.alive;
          acc.hpPct += u.hpPct;
          acc.dealt += u.dealt;
          acc.taken += u.taken;
          acc.healed += u.healed;
          acc.shielded += u.shielded;
          acc.guarded += u.guarded;
          acc.assist += u.assist;
          acc.control += u.control;
          acc.exCasts += u.exclusiveCasts;
          if (u.slot < 3) { acc.frontN++; acc.frontWins += sum.won; }
          else { acc.backN++; acc.backWins += sum.won; }
          if (hasNuwa && hid !== 'nuwa') {
            acc.nuwaWithN++;
            if (sum.heartlinkTarget === hid) acc.heartlinkChosen++;
          }
          if (!acc.byFloor[fk]) acc.byFloor[fk] = { n: 0, w: 0 };
          acc.byFloor[fk].n++;
          acc.byFloor[fk].w += sum.won;
        }

        // Pairwise accumulation (lexicographically ordered key)
        const sortedTeam = formation.slice().sort();
        for (let a = 0; a < sortedTeam.length; a++) {
          for (let b = a + 1; b < sortedTeam.length; b++) {
            const pk = `${sortedTeam[a]}|${sortedTeam[b]}`;
            let pa = pairs[pk];
            if (!pa) { pa = emptyPairAcc(); pairs[pk] = pa; }
            pa.n++;
            pa.wins += sum.won;
            pa.rounds += sum.rounds;
          }
        }

        // Treasures & scrolls & resonance
        for (const tid of eqTreasures) {
          if (!treasures[tid]) treasures[tid] = { n: 0, wins: 0, rounds: 0 };
          treasures[tid].n++;
          treasures[tid].wins += sum.won;
          treasures[tid].rounds += sum.rounds;
        }
        for (const sid of eqScrolls) {
          if (!scrolls[sid]) scrolls[sid] = { n: 0, wins: 0, rounds: 0 };
          scrolls[sid].n++;
          scrolls[sid].wins += sum.won;
          scrolls[sid].rounds += sum.rounds;
        }
        const resPattern = res.state.resonance.pattern + (res.state.resonance.primaryPath ? ':' + res.state.resonance.primaryPath : '');
        if (!resonances[resPattern]) resonances[resPattern] = { n: 0, wins: 0, rounds: 0 };
        resonances[resPattern].n++;
        resonances[resPattern].wins += sum.won;
        resonances[resPattern].rounds += sum.rounds;
      }

      parentPort.postMessage({
        jobId,
        ok: true,
        results: {
          count,
          totalWins,
          totalRounds,
          totalTimeouts,
          byFloor,
          heroes,
          pairs,
          treasures,
          scrolls,
          resonances,
        },
      });
      return;
    }

    throw new Error(`Unknown worker job type: ${type}`);
  } catch (err) {
    parentPort.postMessage({ jobId, ok: false, error: err?.stack || String(err) });
  }
});
