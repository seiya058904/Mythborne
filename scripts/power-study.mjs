import { build } from 'esbuild';
import { buildSave, mulberry32, REPO_ROOT } from './v61_sim/helpers.mjs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { PEAK_PROTOCOL, peakDesign } from './power-study-peak-design.mjs';

const scaleVersion = 'opponent-v1';
const modes = { quick: [30, 12, 12], standard: [360, 36, 36], deep: [880, 84, 72] };
const draw = (rng, values) => values[Math.floor(rng() * values.length)];
function sample(rng, values, size) {
  const remaining = values.slice();
  return Array.from({ length: size }, () => remaining.splice(Math.floor(rng() * remaining.length), 1)[0]);
}

function design(e, mode, focus, seed) {
  const [randomCount, pairedRuns, holdRuns] = modes[mode];
  const jobs = [];
  const rng = mulberry32(seed);
  const hero = e.PLAYABLE_DEITY_IDS, relic = e.ALL_TREASURE_IDS, scroll = e.ALL_SCROLL_IDS;
  const meta = e.EMPIRICAL_META_LINEUPS;
  const roles = (...roles) => hero.filter(id => roles.includes(e.DEITIES[id].role));
  const front = roles('tank', 'warrior'), support = roles('healer', 'support');
  const add = (group, split, builds, runs, native = false) => {
    jobs.push({ group, split, builds, runs, native, seed: Math.floor(rng() * 2 ** 32) });
  };
  function random(profile, count, coherent = true) {
    const formation = Array(6).fill(null);
    const reserved = coherent ? [draw(rng, front), draw(rng, support)] : [];
    const units = [...reserved, ...sample(rng, hero.filter(id => !reserved.includes(id)), count - reserved.length)];
    const slots = coherent ? [draw(rng, [0, 1, 2]), draw(rng, [3, 4, 5])] : [];
    slots.push(...sample(rng, [0, 1, 2, 3, 4, 5].filter(i => !slots.includes(i)), count - slots.length));
    units.forEach((id, i) => formation[slots[i]] = id);
    const [level, awakened] = profile;
    return { formation, heroLevel: level, awakenedMode: awakened, treasureLevel: Math.max(1, Math.round(level / 2.5)),
      treasures: sample(rng, relic, draw(rng, [1, 2, 3, 4, 4])), scrolls: sample(rng, scroll, draw(rng, [0, 2, 3, 4, 4])) };
  }
  const profiles = [[1, 'none'], [12, 'none'], [25, 'none'], [40, 'eligible'], [50, 'none'], [50, 'all'], [50, 'all']];
  {
    for (let i = 0; i < randomCount; i++) {
      const split = i % 5 === 0 ? 'hold' : 'train';
      const p = profiles[i % profiles.length];
      const a = random(p, draw(rng, [2, 3, 4, 5, 6, 6, 6, 6]), i % 5 !== 1);
      if (i % 6 === 0) {
        a.customHeroLevels = Object.fromEntries(a.formation.filter(Boolean).map(id => [id, Math.max(1, p[0] - Math.floor(rng() * 24))]));
        if (a.awakenedMode === 'all') a.awakenedMode = 'eligible';
      }
      const b = structuredClone(a);
      const i1 = Math.floor(rng() * 3), i2 = 3 + Math.floor(rng() * 3);
      if (i % 3 === 0) [b.formation[i1], b.formation[i2]] = [b.formation[i2], b.formation[i1]];
      else {
        const slot = draw(rng, a.formation.flatMap((id, j) => id ? [j] : []));
        b.formation[slot] = draw(rng, hero.filter(id => !b.formation.includes(id)));
      }
      add('random:' + i, split, split === 'hold' || i % 4 === 0 ? [a, b] : [a],
        split === 'hold' ? holdRuns : pairedRuns);
    }
    meta.forEach((m, i) => {
      const a = { formation: m.formation, treasures: m.treasures, scrolls: m.scrolls };
      const b = { ...a, formation: [...a.formation.slice(3), ...a.formation.slice(0, 3)] };
      add('recommended:' + m.id, 'hold', [a, b], holdRuns * 2);
      add('native:' + m.id, 'native', [a, b], holdRuns * 2, true);
    });
  }
  const repetitions = mode === 'quick' ? 1 : mode === 'deep' ? 12 : 6;
  for (const [kind, pool] of [['hero', hero], ['relic', relic], ['scroll', scroll], ['bond', e.BONDS.map(b => b.id)]]) {
    const subjects = pool;
    for (let i = 0; i < subjects.length; i++) {
      const id = subjects[i];
      for (let j = 0; j < repetitions; j++) {
        const split = j % 4 === 3 ? 'hold' : 'train';
        const p = kind === 'hero' ? profiles[[0, 2, 4, 5, 5, 3][j % 6]] : profiles[[1, 2, 5, 5, 5, 5][j % 6]];
        const a = random(p, 6), b = structuredClone(a);
        if (kind === 'bond') {
          const members = e.BONDS.find(bond => bond.id === id).members;
          b.formation = sample(rng, [...members, ...sample(rng, hero.filter(h => !members.includes(h)), 6 - members.length)], 6);
          Object.assign(a, b, { disabledBond: id });
        } else if (kind === 'hero') {
          const slot = (j + i) % 6;
          if (b.formation.includes(id)) [b.formation[slot], b.formation[b.formation.indexOf(id)]] = [id, b.formation[slot]];
          else b.formation[slot] = id;
          a.formation = b.formation.slice();
          a.formation[slot] = j % 3 === 2 ? null : draw(rng, hero.filter(h => !b.formation.includes(h)));
        } else {
          const key = kind === 'relic' ? 'treasures' : 'scrolls';
          a[key] = sample(rng, pool.filter(x => x !== id), j % 3 === 2 ? 4 : 3);
          b[key] = [...a[key].slice(0, 3), id];
        }
        add(kind + ':' + id, split, [a, b], split === 'hold' ? holdRuns : pairedRuns);
      }
    }
  }
  return focus ? jobs.filter(job => {
    const [kind, id] = job.group.split(':');
    return ['hero', 'relic', 'scroll', 'bond'].includes(kind) && focus.has(id);
  }) : jobs;
}

function stages(e, split) {
  const frozen = new URL('./power-study-opponents.json', import.meta.url);
  if (existsSync(frozen)) return JSON.parse(readFileSync(frozen, 'utf8'))[split];
  // Same normalization for every edition. Native floor levels and global
  // multipliers are replaced; the boss, company, array and rules are preserved.
  const start = split === 'hold' ? 65 : 49;
  return Array.from({ length: 16 }, (_, i) => {
    const floor = start + i;
    const s = e.buildEndlessStage(floor);
    return { ...s, enemies: s.enemies.map(u => ({ ...u, level: u.isBoss ? 61 : 60,
      hpMult: u.hpMult / (1.05 + floor * .085), atkMult: u.atkMult / (1.05 + floor * .085) })) };
  });
}

function loadRun(file) {
  const [header, ...lines] = readFileSync(file, 'utf8').trimEnd().split('\n');
  return { header: JSON.parse(header), lines: lines.map(line => JSON.parse(line)) };
}

function simulateGroup(e, job, stageSets) {
  const saves = job.builds.map(b => Object.assign(buildSave(e, b), { studyDisabledBond: b.disabledBond }));
  const rng = mulberry32(job.seed);
  const source = stageSets[job.split === 'hold' ? 'hold' : 'train'];
  const fight = (s, stage, difficulty, seed) => {
    const scale = Math.exp(difficulty);
    const opponent = difficulty === null ? stage : { ...stage, enemies: stage.enemies.map(u => ({
      ...u, hpMult: u.hpMult * scale, atkMult: u.atkMult * scale,
    })) };
    const result = e.simulateFullBattle(opponent, s, seed, 'tactical');
    return [Number(result.winner === 'player'), result.rounds];
  };
  let center = 0;
  const probes = [];
  const locate = (seat, wide) => {
    // Fixed budget and a coarse 50% crossing. Only paired variants share this
    // center. Probe results are excluded from the fit and retained for audit.
    let low = job.precise ? -6 : -5;
    let high = job.precise || job.elite || job.peak ? 9 : 5;
    const probesPerStep = job.precise ? 5 : 3;
    for (let step = 0; step < (job.precise || wide ? 7 : job.peak ? 6 : 5); step++) {
      const midpoint = (low + high) / 2;
      let wins = 0;
      for (let j = 0; j < probesPerStep; j++) {
        const stage = source[(step * 3 + j * 5) % source.length], seed = Math.floor(rng() * 2 ** 32);
        const outcome = fight(saves[seat], stage, midpoint, seed);
        probes.push(wide ? [stage.id, midpoint, seed, ...outcome, seat] : [stage.id, midpoint, seed, ...outcome]);
        wins += outcome[0];
      }
      if (wins > probesPerStep / 2) low = midpoint;
      else high = midpoint;
    }
    return (low + high) / 2;
  };
  let alternate;
  if (!job.native && !job.replay) {
    center = locate(0, job.peakWide);
    if (job.peakWide) alternate = locate(1, true);
  }
  const order = sample(rng, source, source.length);
  const schedule = job.replay ? job.replay.map(([id, difficulty, seed]) =>
    [job.opponents[id], difficulty, seed]) : Array.from({ length: job.runs }, (_, i) => {
    const stage = job.native ? e.buildEndlessStage(180 + Math.floor(rng() * 320)) : order[i % order.length];
    const offsets = job.precise || job.peakWide ? [-.36, -.24, -.12, 0, .12, .24, .36]
      : job.peak ? [-.45, -.22, 0, .2, .4, .65, .9] : [-.65, -.36, -.18, 0, .18, .36, .65];
    const midpoint = alternate !== undefined && (i + Math.floor(i / 16)) % 2 ? alternate : center;
    const difficulty = job.native ? null : midpoint + offsets[(i + Math.floor(i / 16)) % 7];
    return [stage, difficulty, Math.floor(rng() * 2 ** 32)];
  });
  const { replay, opponents, ...record } = job;
  return { ...record, center: replay ? job.center : center, probes, schedule: schedule.map(([s, d, seed]) => [s.id, d, seed]),
    results: saves.map(s => schedule.map(([stage, d, seed]) => fight(s, stage, d, seed))),
    features: saves.map(s => e.studyFeatures(s, s.studyDisabledBond)) };
}

if (!isMainThread) {
  const engine = await import(workerData);
  const stageSets = { train: stages(engine, 'train'), hold: stages(engine, 'hold') };
  parentPort.on('message', ({ index, job }) => parentPort.postMessage({ index, row: simulateGroup(engine, job, stageSets) }));
} else {
  const { values: args } = parseArgs({ options: {
    mode: { type: 'string', default: 'standard' }, out: { type: 'string', default: 'output/power-study' },
    source: { type: 'string', default: REPO_ROOT }, workers: { type: 'string', default: String(Math.min(10, availableParallelism())) },
    focus: { type: 'string' }, seed: { type: 'string', default: '71962835' },
    replay: { type: 'string' }, 'new-seeds': { type: 'boolean' }, groups: { type: 'string' }, field: { type: 'boolean' },
    'freeze-opponents': { type: 'boolean' },
    fit: { type: 'boolean' }, model: { type: 'string' }, compare: { type: 'string' },
    bridge: { type: 'string' }, precise: { type: 'boolean' }, elite: { type: 'boolean' },
    'anchor-field': { type: 'boolean' }, peak: { type: 'boolean' },
    'peak-case': { type: 'string' }, 'peak-wide': { type: 'boolean' },
    'older-ratings': { type: 'string' },
    'reuse': { type: 'string', multiple: true }, 'compare-source': { type: 'string' },
    help: { type: 'boolean' },
  } });
  if (args.help) {
    console.log([
      'npm run power:study -- --mode quick|standard|deep [--fit] [--workers N] [--out DIR]',
      '  --focus ID,ID [--model FILE]     Restrict the catalogue subjects',
      '  --field [--precise]               Test current recommended formations',
      '  --replay RUN --source WORKTREE    Reuse exact opponents, builds and random seeds',
      '  --replay RUN --new-seeds --seed N Replay fixed opponents and builds with new random seeds',
      '  --seed N                          Select a deterministic sample',
      '  --anchor-field                   Fit and independently confirm exact recommendations after --fit',
      '  --peak [--focus ID,ID]           Evaluate max-awakened seats in the fixed neutral and fit-specific shells',
      '  --peak-case ID:THEME[,ID:THEME]  Select individual peak benchmark cases',
      '  --peak-wide                     Locate both arms separately when the first schedule saturates',
      '  --reuse RUN                      Import identical completed groups from another cache directory',
      '  --compare-source WORKTREE         Replay the same schedule and compare an older engine with --fit',
      'See docs/power-study.md for reproducibility, review and deployment.',
    ].join('\n'));
    process.exit(0);
  }
  if (!Object.hasOwn(modes, args.mode)) throw new Error('Use quick, standard or deep mode');
  if ((args['peak-case'] || args['peak-wide']) && !args.peak) throw new Error('Peak case options require --peak');
  if (args.peak && (args.field || args.replay || args.bridge || args.elite || args['anchor-field']))
    throw new Error('--peak uses its own stable benchmark');
  if (args['compare-source'] && (!args.fit || args.compare || args['new-seeds']))
    throw new Error('--compare-source requires --fit and a fixed comparison schedule');
  if (args['new-seeds'] && !args.replay) throw new Error('--new-seeds requires --replay');
  if ([args.focus, args.field, args.replay, args.bridge, args.elite].filter(Boolean).length > 1)
    throw new Error('Use only one of focus, field, bridge or replay');
  if (args.fit && !args.peak && (args.focus || args.field || args.replay || args.bridge || args.elite) && !args.model)
    throw new Error('Use --model with --fit for a focused, field, bridge or replay run');
  if (args['anchor-field'] && (!args.fit || args.mode === 'quick' || args.model ||
      args.focus || args.field || args.replay || args.bridge || args.elite || args.groups))
    throw new Error('--anchor-field requires a complete standard/deep model fit');
  const workers = Number(args.workers), seed = Number(args.seed);
  if (!Number.isInteger(workers) || workers < 1 || workers > 32 || !Number.isInteger(seed) || seed < 0 || seed >= 2 ** 32)
    throw new Error('Invalid workers or seed');
  const root = resolve(args.source);
  const { outputFiles } = await build({
    stdin: { resolveDir: root, contents: `
      export { simulateFullBattle } from './src/engine/battleEngine';
      export { BONDS } from './src/engine/bonds';
      export { PLAYABLE_DEITY_IDS, DEITIES } from './src/data/deities';
      export { ALL_TREASURE_IDS, TREASURES } from './src/data/treasures';
      export { ALL_SCROLL_IDS, SECRET_SCROLLS } from './src/data/scrolls';
      export { growthRank } from './src/engine/progression';
      export { trialStatus } from './src/engine/trials';
      export { buildEndlessStage } from './src/data/campaign';
      export { EMPIRICAL_META_LINEUPS } from './src/data/recommendedLineups';
      export { FIELD_NOTES } from './src/data/fieldNotes';
      export { studyFeatures } from './src/engine/powerFeatures';
    ` },
    write: false, bundle: true, platform: 'node', format: 'esm',
    plugins: [{ name: 'study-bond-ablation', setup(b) {
      b.onResolve({ filter: /^\.\/src\/engine\/powerFeatures$/ }, () =>
        ({ path: resolve(root, 'src/engine/powerFeatures.ts'), namespace: 'study-features' }));
      b.onLoad({ filter: /.*/, namespace: 'study-features' }, () => ({
        contents: readFileSync(resolve(REPO_ROOT, 'src/engine/powerFeatures.ts'), 'utf8'),
        loader: 'ts', resolveDir: resolve(root, 'src/engine'),
      }));
      b.onLoad({ filter: /battleEngine\.ts$/ }, ({ path }) => {
        const source = readFileSync(path, 'utf8');
        const statement = 'computeSynergies(save.formation.slice(0, MAX_HEROES))';
        if (!source.includes(statement)) throw new Error('Check bond ablation against the current battle initialization');
        return { loader: 'ts', contents: source.replace(statement, statement + '.filter(b => b.id !== (save as SaveSlotData & {studyDisabledBond?: string}).studyDisabledBond)') };
      });
    } }],
  });
  const code = Buffer.from(outputFiles[0].contents);
  const bundle = 'data:text/javascript;base64,' + code.toString('base64');
  const engine = await import(bundle);
  const focus = args.focus && new Set(args.focus.split(',').map(id => id.trim()));
  if (focus) {
    const subjects = new Set([...engine.PLAYABLE_DEITY_IDS, ...engine.ALL_TREASURE_IDS, ...engine.ALL_SCROLL_IDS,
      ...engine.BONDS.map(b => b.id)]);
    for (const id of focus) if (!subjects.has(id)) throw new Error('Unknown study subject: ' + id);
  }
  if (args['freeze-opponents']) {
    const opponents = Object.fromEntries(['train', 'hold'].map(split => [split, stages(engine, split)]));
    writeFileSync(new URL('./power-study-opponents.json', import.meta.url), JSON.stringify(opponents, null, 2) + '\n', { flag: 'wx' });
    process.exit(0);
  }
  const replayRun = args.replay && loadRun(args.replay);
  if (replayRun && (replayRun.lines.length !== replayRun.header.jobs || replayRun.header.scaleVersion !== scaleVersion))
    throw new Error('Replay requires a complete compatible run');
  const referenceOpponents = replayRun && replayRun.header.opponents;
  if (replayRun && !referenceOpponents) throw new Error('Replay requires a recorded opponent manifest');
  const designJobs = args.peak ? peakDesign(engine, args.mode, seed, focus)
    : args.elite ? engine.FIELD_NOTES.flatMap((m, i) => {
    const rng = mulberry32(seed + i * 9811);
    return Array.from({ length: args.mode === 'quick' ? 2 : args.mode === 'deep' ? 9 : 6 }, (_, j) => {
      const a = { formation: [...m.formation], treasures: [...m.treasures], scrolls: [...m.scrolls] };
      if (j > 0 && j % 3 === 0) a.formation[j % 6] = draw(rng, engine.PLAYABLE_DEITY_IDS.filter(id => !a.formation.includes(id)));
      if (j % 3 === 1) a.formation.reverse();
      if (j % 3 === 2) [a.formation[1], a.formation[4]] = [a.formation[4], a.formation[1]];
      if (j >= 4 && j % 2 === 0) a.treasures[j % 4] = draw(rng, engine.ALL_TREASURE_IDS.filter(id => !a.treasures.includes(id)));
      if (j >= 4 && j % 2 === 1) a.scrolls[j % 4] = draw(rng, engine.ALL_SCROLL_IDS.filter(id => !a.scrolls.includes(id)));
      return { group: 'elite:' + m.id + ':' + j, split: 'train', builds: [a], elite: true,
        runs: args.mode === 'deep' ? 84 : 48, seed: Math.floor(rng() * 2 ** 32) };
    });
  }) : args.bridge ? loadRun(args.bridge).lines.sort((a, b) => a.index - b.index)
    .filter(({row}) => row.split === 'train' && row.group.startsWith('random:'))
    .filter((_, i) => i % 3 === 0)
    .map(({row}) => ({
      group: 'bridge:' + row.group, split: 'train', builds: row.builds.slice(0, 1), runs: row.schedule.length,
      seed: row.seed, center: row.center,
      replay: row.schedule.map(([id, d, s]) => ['endless-' + (Number(id.split('-').at(-1)) + 16), d, s]),
      opponents: Object.fromEntries(stages(engine, 'hold').map(stage => [stage.id, stage])),
    })) : args.field ? engine.FIELD_NOTES.flatMap((m, i) => {
    const a = { formation: m.formation, treasures: m.treasures, scrolls: m.scrolls };
    const b = { ...a, formation: [...a.formation.slice(3), ...a.formation.slice(0, 3)] };
    const runs = modes[args.mode][2] * 3;
    const field = { group: 'field:' + m.id, split: 'hold', builds: [a, b], runs: args.precise ? 768 : runs,
      precise: args.precise, seed: seed + i * 197 };
    return args.precise ? [field] : [
      field,
      { group: 'native:' + m.id, split: 'native', builds: [a, b], runs, seed: seed + 7919, native: true },
    ];
  }) : replayRun ? replayRun.lines.sort((a, b) => a.index - b.index).map(({ row }) => {
    const random = mulberry32(seed ^ row.seed);
    const oldSeeds = new Set(row.schedule.map(x => x[2]));
    const schedule = args['new-seeds'] ? row.schedule.map(([id, d]) => {
      let fresh;
      do fresh = Math.floor(random() * 2 ** 32);
      while (oldSeeds.has(fresh));
      oldSeeds.add(fresh);
      return [id, d, fresh];
    }) : row.schedule;
    return { ...row, replay: schedule, opponents: referenceOpponents };
  }) :
    design(engine, args.mode, focus, seed);
  const peakCases = args['peak-case']?.split(',').map(key => 'peak:' + key.trim());
  if (peakCases?.some(key => !designJobs.some(job => job.group === key)))
    throw new Error('Unknown peak benchmark case');
  const selectedJobs = peakCases ? designJobs.filter(job => peakCases.includes(job.group)) : designJobs;
  const groupLimit = args.groups === undefined ? selectedJobs.length : Number(args.groups);
  if (!Number.isInteger(groupLimit) || groupLimit < 1) throw new Error('Invalid group limit');
  const jobs = selectedJobs.slice(0, groupLimit).map(job => args['peak-wide'] ? { ...job, peakWide: true } : job);
  const opponents = referenceOpponents ?? Object.fromEntries([
    ...stages(engine, 'train'), ...stages(engine, 'hold'),
    ...(jobs.some(job => job.native) ? Array.from({ length: 320 }, (_, i) => engine.buildEndlessStage(i + 180)) : []),
  ].map(stage => [stage.id, stage]));
  const simulationFingerprint = createHash('sha256').update(scaleVersion).update(code).update(readFileSync(new URL(import.meta.url)))
    .update(readFileSync(new URL('./v61_sim/helpers.mjs', import.meta.url)))
    .update(readFileSync(new URL('./power-study-peak-design.mjs', import.meta.url))).digest('hex');
  const fingerprint = createHash('sha256').update(simulationFingerprint)
    .update(JSON.stringify(opponents)).update(JSON.stringify(jobs)).digest('hex');
  const trainFixtures = stages(engine, 'train');
  const holdFixtures = stages(engine, 'hold');
  const groupKeys = jobs.map(job => {
    const { group, split, builds, runs, seed, native, elite, precise, peak, peakWide, center, replay } = job;
    const stageFixtures = replay ? [...new Set(replay.map(([id]) => id))].map(id => [id, job.opponents[id]])
      : split === 'hold' ? holdFixtures : trainFixtures;
    return createHash('sha256').update(JSON.stringify({
      group, split, builds, runs, seed, native, elite, precise, peak, peakWide, center, replay, stageFixtures,
    })).digest('hex');
  });
  mkdirSync(args.out, { recursive: true });
  const file = resolve(args.out, fingerprint.slice(0, 16) + '.jsonl');
  const header = { fingerprint, simulationFingerprint, groupKeys, scaleVersion, opponents, jobs: jobs.length, seed, mode: args.mode,
    focus: args.focus ?? args['peak-case'], peakProtocol: args.peak ? PEAK_PROTOCOL : replayRun?.header.peakProtocol,
    replaySource: replayRun ? replayRun.header.fingerprint : undefined,
    names: Object.fromEntries([...engine.PLAYABLE_DEITY_IDS, ...engine.ALL_TREASURE_IDS, ...engine.ALL_SCROLL_IDS]
      .map(id => [id, (engine.DEITIES[id] ?? engine.TREASURES[id] ?? engine.SECRET_SCROLLS[id]).name])
      .concat(engine.BONDS.map(b => [b.id, b.name]), [...engine.EMPIRICAL_META_LINEUPS, ...engine.FIELD_NOTES].map(m => [m.id, m.name]))) };
  const completed = new Set();
  if (existsSync(file)) {
    const cache = loadRun(file);
    if (cache.header.fingerprint !== fingerprint) throw new Error('Cache fingerprint mismatch');
    for (const line of cache.lines) {
      if (completed.has(line.index) || !jobs[line.index]) throw new Error('Invalid cache index');
      completed.add(line.index);
    }
  }
  const missingByKey = new Map(groupKeys.flatMap((key, index) => completed.has(index) ? [] : [[key, index]]));
  const otherRuns = new Set([...readdirSync(args.out).filter(name => name.endsWith('.jsonl')).map(name => resolve(args.out, name)),
    ...(args.reuse ?? []).map(path => resolve(path))]);
  otherRuns.delete(file);
  let reused = 0;
  for (const path of otherRuns) {
    if (!missingByKey.size) break;
    // An interrupted or historical run can still supply complete matching rows.
    const [rawHeader, ...rawLines] = readFileSync(path, 'utf8').trimEnd().split('\n');
    let previous;
    try { previous = JSON.parse(rawHeader); } catch { continue; }
    if (previous.simulationFingerprint !== simulationFingerprint || !previous.groupKeys) continue;
    for (const line of rawLines) {
      let result;
      try { result = JSON.parse(line); } catch { continue; }
      const key = previous.groupKeys[result.index];
      const index = missingByKey.get(key);
      if (index === undefined || result.row.results.length !== jobs[index].builds.length ||
          result.row.results.some(seq => seq.length !== jobs[index].runs)) continue;
      if (!existsSync(file)) writeFileSync(file, JSON.stringify(header) + '\n', { flag: 'wx' });
      appendFileSync(file, JSON.stringify({ index, row: result.row }) + '\n');
      missingByKey.delete(key);
      completed.add(index);
      reused++;
    }
  }
  const todo = jobs.flatMap((job, index) => completed.has(index) ? [] : [{ index, job }]);
  console.log(JSON.stringify({ file, jobs: jobs.length, pending: todo.length, reused, workers }));
  if (todo.length) {
    if (!existsSync(file)) writeFileSync(file, JSON.stringify(header) + '\n', { flag: 'wx' });
    let cursor = 0, count = completed.size;
    const pool = [];
    try {
      await Promise.all(Array.from({ length: Math.min(workers, todo.length) }, () => new Promise((done, reject) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: bundle });
        pool.push(worker);
        function next() {
          const item = todo[cursor++];
          if (item) worker.postMessage(item);
          else done();
        }
        worker.on('message', result => {
          appendFileSync(file, JSON.stringify(result) + '\n');
          if (++count % 24 === 0 || count === jobs.length) console.log(count + '/' + jobs.length);
          next();
        });
        worker.on('error', reject);
        worker.on('exit', status => { if (status && count < jobs.length) reject(new Error('Worker exited ' + status)); });
        next();
      })));
    } finally {
      await Promise.all(pool.map(w => w.terminate()));
    }
  }
  if (args.fit) {
    const summaryDir = resolve(args.out, fingerprint.slice(0, 16));
    const python = process.env.MYTH_POWER_PYTHON ?? 'python';
    const studyRun = (options, source = root) => {
      const result = spawnSync(process.execPath, [process.argv[1], '--source', source, '--out', args.out,
        '--workers', String(workers), ...options], { cwd: REPO_ROOT, encoding: 'utf8' });
      if (result.status !== 0) throw new Error(result.stderr || result.error?.message || 'Supplemental study failed');
      return JSON.parse(result.stdout.split(/\r?\n/)[0]).file;
    };
    const fitRun = (options, peak = false) => {
      const script = peak ? 'power-study-seat.py' : 'power-study-fit.py';
      const result = spawnSync(python, [resolve(REPO_ROOT, 'scripts', script), ...options],
        { cwd: REPO_ROOT, stdio: 'inherit' });
      if (result.error) throw result.error;
      return result.status ?? 1;
    };
    let bridgeFile;
    let eliteFile;
    if (args.mode !== 'quick' && !args.model && !args.peak && !args.field && !args.focus && !args.replay && !args.bridge && !args.elite && !args.groups) {
      bridgeFile = studyRun(['--bridge', file]);
      console.log('Training bridge: ' + bridgeFile);
      eliteFile = studyRun(['--mode', args.mode, '--elite', '--seed', String((seed + 901981) >>> 0)]);
      console.log('Elite training: ' + eliteFile);
    }
    const comparison = args['compare-source'] ? studyRun(['--replay', file], resolve(args['compare-source'])) : args.compare;
    if (comparison) console.log('Version comparison: ' + comparison);
    process.exitCode = fitRun([file,
      '--out', summaryDir, ...(args.model && !args.peak ? ['--model', args.model] : []),
      ...(bridgeFile ? ['--bridge', bridgeFile] : []),
      ...(eliteFile ? ['--extra-train', eliteFile] : []),
      ...(args.peak && args['older-ratings'] ? ['--older-ratings', args['older-ratings']] : []),
      ...(comparison ? ['--compare', comparison] : [])], args.peak);
    if (!process.exitCode && args.peak && args.mode !== 'quick' && !args['peak-wide'] && !comparison) {
      const result = JSON.parse(readFileSync(resolve(summaryDir, 'seats.json'), 'utf8'));
      if (result.summary.censored.length) {
        const cases = result.summary.censored.map(group => group.slice('peak:'.length)).join(',');
        const wide = studyRun(['--peak', '--peak-wide', '--peak-case', cases, '--mode', 'deep',
          '--seed', String((seed + 864991) >>> 0)]);
        console.log('Wide peak recheck: ' + wide);
        process.exitCode = fitRun([file, '--out', summaryDir, '--extra', wide,
          ...(args['older-ratings'] ? ['--older-ratings', args['older-ratings']] : [])], true);
      }
    }
    if (!process.exitCode && args['anchor-field']) {
      const field = studyRun(['--field', '--precise', '--mode', 'deep', '--seed', String((seed + 18231) >>> 0)]);
      console.log('Field anchor calibration: ' + field);
      const confirmation = studyRun(['--replay', field, '--new-seeds', '--seed', String((seed + 39527) >>> 0)]);
      console.log('Field anchor confirmation: ' + confirmation);
      process.exitCode = fitRun([field, '--model', resolve(summaryDir, 'candidate.json'), '--calibrate-field',
        '--confirm-field', confirmation, '--out', resolve(summaryDir, 'field-confirmed')]);
    }
  }
}
