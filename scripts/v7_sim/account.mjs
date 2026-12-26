// node scripts/v7_sim/account.mjs RUN_NAME [seeds_per_stage=24] [seed_offset=100]
// All runs use the checked-out combat engine, real save APIs, and in-memory storage.
// A stage earns one first-clear reward after a win in the sample, never per seed.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const [name, count = '24', start = '100'] = process.argv.slice(2);
const n = Number(count), offset = Number(start);
if (!name || !/^[a-z0-9_-]+$/.test(name) || !Number.isInteger(n) || n < 1 || n > 100 ||
    !Number.isInteger(offset) || offset < 0 || offset > 10000) {
  throw new Error('Usage: node scripts/v7_sim/account.mjs RUN_NAME [seeds_per_stage=24] [seed_offset=100]');
}
const root = new URL('../../', import.meta.url);
const dir = new URL('output/v7/scroll-account/', root);
const output = new URL(name + '.json', dir);
if (existsSync(output)) throw new Error('Run name already used. Choose a new name.');
const modules = ['engine/saveManager', 'engine/progression', 'engine/loadout', 'engine/campaignPlan',
  'engine/battleEngine', 'engine/trials', 'data/campaign'];
const bundle = await build({
  write: false, format: 'esm', bundle: true, platform: 'node',
  stdin: {
    resolveDir: fileURLToPath(root),
    contents: modules.map(id => "export * from './src/" + id + ".ts'").join(';'),
  },
});
const code = bundle.outputFiles[0].contents;
const engine = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const out = {
  engine: createHash('sha256').update(code).digest('hex'),
  started: new Date().toISOString(), n, offset, tracks: [],
};

function fresh() {
  const map = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) },
  });
  const save = engine.createFreshSave(0);
  assert.ok(engine.saveSlot(save));
  return save;
}

function run(save, stage, track, policy = 'tactical') {
  const heroes = save.formation.filter(Boolean).map(id => save.roster[id].level);
  const relics = save.equippedTreasures.filter(Boolean).map(id => save.treasures[id].level);
  const games = Array.from({ length: n }, (_, i) => {
    const seed = 7520193 + (i + offset) * 307357 + stage.chapter * 1009 + stage.stageNum * 61;
    const { winner, rounds, avgHpPct, state } = engine.simulateFullBattle(stage, save, seed, policy);
    const survivors = state.units.filter(u => u.team === 'player' && u.alive).length;
    return {
      seed, won: winner === 'player', rounds, avgHpPct, survivors, cards: state.totalCardsPlayed,
      arrays: state.totalArraysDeployed, guardians: state.totalGuardiansTriggered,
    };
  });
  const wins = games.filter(g => g.won).length;
  const avg = key => +(games.reduce((sum, g) => sum + g[key], 0) / n).toFixed(1);
  const row = {
    track, stage: stage.id, lv: stage.recommendedLv, heroes, relics, gold: save.gold,
    formation: [...save.formation], scrolls: [...save.deckScrolls], treasures: [...save.equippedTreasures],
    wins, rounds: avg('rounds'), hp: avg('avgHpPct'), cards: avg('cards'), games,
  };
  out.tracks.push(row);
  console.log(track, stage.id, Math.min(...heroes) + '-' + Math.max(...heroes), wins + '/' + n, row.hp, row.rounds);
  return games.find(g => g.won);
}

// Spend only available gold, leveling the lowest normalized slot first.
// A level-16 treasure and a level-40 hero represent the same fraction of their cap.
function spend(save, recommended) {
  const slots = [
    ...save.formation.filter(Boolean).map(id => ({ id, item: save.roster[id], kind: 'deity', factor: 1 })),
    ...save.equippedTreasures.filter(Boolean).map(id => ({ id, item: save.treasures[id], kind: 'treasure', factor: 2.5 })),
  ];
  for (;;) {
    const slot = slots.filter(x => x.item.level * x.factor < Math.min(40, recommended) &&
        engine.growthCost(x.kind, x.item.level, x.id) <= save.gold)
      .sort((a, b) => a.item.level * a.factor - b.item.level * b.factor)[0];
    if (!slot) return;
    const before = slot.item.level;
    assert.ok(engine.advanceGrowth(save, slot.kind, slot.id, 1));
    assert.equal(slot.item.level, before + 1);
  }
}

function replace(save, kind, slot, id) {
  const next = engine.propose(save, kind, slot, id);
  assert.ok(next.ok, next.reason);
  Object.assign(save, next.draft);
}

// Control group: the untouched five-hero party on every stage in chapters 1 and 2.
const starter = fresh();
for (const stage of engine.CAMPAIGN_STAGES.slice(0, 6)) {
  run(starter, stage, 'fresh');
  run(starter, stage, 'fresh_no_cards', 'naive_no_cards');
}
for (const track of ['six_default', 'six_swaps', 'five_default']) {
  const save = fresh();
  const seen = new Set();
  const endless = Array.from({ length: 5 }, (_, i) => engine.buildEndlessStage(i + 1));
  for (const stage of [...engine.CAMPAIGN_STAGES, ...endless]) {
    assert.ok(engine.accessibleStages(save).some(x => x.id === stage.id));
    if (stage.id === '1-2' && track !== 'five_default') replace(save, 'deity', 2, 'sun_wukong');
    if (track === 'six_swaps' && stage.id === '1-3') replace(save, 'scroll', 1, 'art_aegis_bell');
    if (track === 'six_swaps' && stage.id === '3-1') replace(save, 'scroll', 0, 'art_break_array');
    spend(save, stage.recommendedLv);
    const win = run(save, stage, track);
    if (track === 'six_default') run(save, stage, track + '_no_cards', 'naive_no_cards');
    if (!win) break;
    save.totalBattles++;
    const reward = engine.claimBattleVictory(save, stage, track + '-' + stage.id + '-' + win.seed);
    assert.equal(reward.firstClear, true);
    assert.equal(engine.loadSlot(0).gold, save.gold);
    if (stage.chapter !== 6) continue;
    // Legacy ascension battle fixtures are separate controls, never a live gate or a reward.
    for (const id of save.formation.filter(Boolean)) {
      if (seen.has(id) || save.roster[id].level < engine.trialStatus(save, id).level) continue;
      seen.add(id);
      run(save, engine.trialStage(id), track + '_historical_trial');
    }
  }
  out[track] = save;
}
out.finished = new Date().toISOString();
mkdirSync(dir, { recursive: true });
writeFileSync(output, JSON.stringify(out, null, 2), { flag: 'wx' });
console.log(name, out.tracks.length * n, 'games', out.engine);
