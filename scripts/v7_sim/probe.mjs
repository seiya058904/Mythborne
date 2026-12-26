// Exact paired combat fixtures. Keep the sample independent of worker scheduling.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, mulberry32, r4 } from '../v61_sim/helpers.mjs';
import { SimWorkerPool } from '../v61_sim/pool.mjs';

const [name, ref, sample = 'main'] = process.argv.slice(2);
if (![name, ref || 'none', sample].every(x => /^[a-z0-9_-]+$/.test(x ?? '')) ||
    !['main', 'pilot', 'fresh'].includes(sample)) {
  throw new Error('Usage: node scripts/v7_sim/probe.mjs NAME [REFERENCE] [main|pilot|fresh]');
}
const dir = resolve(REPO_ROOT, 'output/v7/sim');
const input = (version, file) => JSON.parse(readFileSync(resolve(dir, version, file + '.json'), 'utf8'));
const output = (file, data) => writeFileSync(resolve(dir, name, file + '.json'), JSON.stringify(data, null, 2), { flag: 'wx' });
const snapshot = input(name, 'snapshot');
const sha = data => createHash('sha256').update(data).digest('hex');
const path = resolve(dir, name, 'engine.mjs');
if (sha(readFileSync(path)) !== snapshot.bundleSha256) throw new Error('Engine hash mismatch');
const engine = await import(pathToFileURL(path));
const rng = mulberry32({ main: 70100021, pilot: 70200517, fresh: 70301503 }[sample]);
const pilot = sample === 'pilot';
const draw = (list, n) => {
  const source = list.slice();
  return Array.from({ length: n }, () => source.splice(Math.floor(rng() * source.length), 1)[0]);
};
const builds = {};
function add(id, heroes, treasures, scrolls) {
  const spec = { formation: heroes.split(' '), treasures: treasures.split(' '), scrolls: scrolls.split(' ') };
  for (const [keys, table] of [[spec.formation, engine.DEITIES], [spec.treasures, engine.TREASURES], [spec.scrolls, engine.SECRET_SCROLLS]]) {
    if (new Set(keys).size !== keys.length || keys.some(k => !table[k])) throw new Error(id + ': invalid fixture ' + keys);
  }
  builds[id] = spec;
}
// Four-cell controls within two backgrounds per mechanic. No auto-reordering.
for (const withPangu of [0, 1]) for (const axe of [0, 1]) {
  const front = withPangu ? 'pangu' : 'sha_wujing';
  const relic = axe ? 'kaiti_axe' : 'fantian_yin';
  add('shield' + withPangu + axe, front + ' ao_bing xingtian hou_yi yang_jian baize',
    relic + ' qian_kun_ding xuanyuan_sword chaos_bell', 'array_bagua art_aegis_bell guard_jinguang art_divine_focus');
  add('siege' + withPangu + axe, front + ' zhao_gongming laojun tongtian nezha wen_zhong',
    relic + ' qian_kun_ding zhuxian_sword_map dinghai_pearls', 'array_wuxing art_battle_drum art_break_array guard_jinguang');
}
for (const withNuwa of [0, 1]) for (const monkey of [0, 1]) {
  const front = monkey ? 'sun_wukong' : 'yang_jian';
  const support = withNuwa ? 'nuwa' : 'guanyin';
  add('west' + withNuwa + monkey, front + ' zhu_bajie sha_wujing ' + support + ' baize tang_sanzang',
    'xuanyuan_sword chaos_bell merit_golden_lotus taiji_scroll', 'art_spirit_breath art_battle_drum guard_tishen array_bagua');
  add('carry' + withNuwa + monkey, front + ' zhao_gongming laojun ' + support + ' wen_zhong fuxi',
    'zhuxian_sword_map chaos_bell qian_kun_ding jade_disc_fate', 'array_wuxing art_divine_focus art_weak_curse guard_jinguang');
}
add('sword', 'fuxi zhao_gongming tieshan hong_haier tongtian laojun',
  'annihilation_mill jade_disc_fate zhuxian_sword_map zi_jin_gourd', 'array_wuxing art_divine_focus array_jiuqu art_weak_curse');
add('thunder', 'yunxiao zhao_gongming wen_zhong fuxi yuanshi laojun',
  'dinghai_pearls jade_disc_fate annihilation_mill zhuxian_sword_map', 'art_weak_curse art_divine_focus array_wuxing art_aegis_bell');
add('mortal', 'zhao_gongming nezha wen_zhong hong_haier baize jiang_ziya',
  'qian_kun_ding annihilation_mill zi_jin_gourd jade_disc_fate', 'array_wuxing art_golden_elixir art_break_array array_liangyi');
add('twin', 'pangu sun_wukong ao_bing nuwa baize laojun',
  'kaiti_axe qian_kun_ding chaos_bell xuanyuan_sword', 'array_bagua art_divine_focus guard_jinguang art_battle_drum');
const band = floor => Array.from({length: 16}, (_, i) => floor + i);
const bands = [
  ['story', ['3-3','4-3','5-3'], [18,25,33]],
  ['growing', band(15), 40],
  ['low', band(32), 50],
  ['mid', band(52), 50],
  ['high', band(80), 50],
  ['summit', band(96), 50],
];
const tasks = [];
function stageTask(label, stageSpec, heroLevel, seed, team, loadout) {
  const saveSpec = { ...loadout, heroLevel, treasureLevel: Math.floor(heroLevel * .4),
    awakenedMode: heroLevel === 50 ? 'all' : heroLevel >= 30 ? 'eligible' : 'none' };
  tasks.push({ id: tasks.length, stageSpec, saveSpec, seed, policy: 'exact', meta: { label, team } });
}
for (const [label, stages, levels] of bands) {
  const variants = Array.from({ length: pilot ? 1 : 3 }, () => Math.floor(rng() * 1e9));
  const level = i => Array.isArray(levels) ? levels[i] : levels;
  for (const seed of variants) stages.forEach((stage, i) => {
    if (pilot && i % 3) return;
    for (const [id, loadout] of Object.entries(builds)) stageTask(label, stage, level(i), seed, id, loadout);
  });
  if (!pilot) for (let i = 0; i < 1600; i++) {
    const j = i % stages.length;
    const formation = draw(engine.PLAYABLE_DEITY_IDS, 6);
    const back = id => Number(!['tank','warrior'].includes(engine.DEITIES[id].role));
    formation.sort((a, b) => back(a) - back(b));
    stageTask(label, stages[j], level(j), Math.floor(rng() * 1e9), 'random', {
      formation, treasures: draw(engine.ALL_TREASURE_IDS, 4), scrolls: draw(engine.ALL_SCROLL_IDS, 4),
    });
  }
}
const fixtureSha256 = sha(JSON.stringify(tasks));
const other = ref ? input(ref, sample) : undefined;
if (other && fixtureSha256 !== other.fixtureSha256) throw new Error('Fixture mismatch');
const workers = Math.min(8, Math.max(1, Number(process.env.V7_WORKERS || 6)));
const pool = new SimWorkerPool(path, workers);
const started = performance.now();
const groups = {}, outcomes = [];
console.log(name, sample, workers, 'workers', tasks.length, 'simulateFullBattle', fixtureSha256);
try {
  for (let from = 0; from < tasks.length; from += 1200) {
    const batch = await pool.evalBatch(tasks.slice(from, from + 1200), 20);
    for (const row of batch) {
      const { label, team } = row.meta;
      if (row.id !== outcomes.length || row.rounds > engine.ROUND_LIMIT) throw new Error('Invalid result ' + row.id);
      const prior = other?.outcomes[row.id];
      outcomes.push(row.won ? 'W' : row.timeout ? 'T' : 'L');
      const group = team === 'random' ? 'random' : 'fixed';
      const labels = [group, group + '/' + label, 'team/' + team, team + '/' + label];
      if (team === 'random') for (const id of Object.keys(row.units)) labels.push('hero/' + id);
      for (const id of new Set(labels)) {
        const acc = groups[id] ??= { n: 0, wins: 0, timeouts: 0, wipeouts: 0, rounds: 0, alive: 0,
          cards: 0, timeoutToWin: 0, wipeToWin: 0, winToLoss: 0, linked: {} };
        acc.n++;
        acc.wins += row.won;
        acc.timeouts += row.timeout;
        acc.wipeouts += 1 - row.won - row.timeout;
        acc.rounds += row.rounds;
        acc.alive += row.aliveCount;
        acc.cards += row.cardsPlayed;
        acc.timeoutToWin += Number(prior === 'T' && row.won);
        acc.wipeToWin += Number(prior === 'L' && row.won);
        acc.winToLoss += Number(prior === 'W' && !row.won);
        const link = row.endHeartlinkTarget;
        if (link) acc.linked[link] = (acc.linked[link] || 0) + 1;
      }
    }
    console.log(outcomes.length, Math.round((performance.now() - started) / 1000) + 's');
  }
} finally {
  await pool.close();
}
for (const [key, g] of Object.entries(groups)) {
  const prev = other?.groups[key];
  g.winRate = r4(g.wins / g.n);
  g.timeoutRate = r4(g.timeouts / g.n);
  g.avgRounds = r4(g.rounds / g.n);
  g.avgAlive = r4(g.alive / g.n);
  if (prev) {
    g.before = { wins: prev.wins, timeouts: prev.timeouts, winRate: prev.winRate, avgRounds: prev.avgRounds };
    g.deltaWinRate = r4((g.wins - prev.wins) / g.n);
    g.deltaRounds = r4((g.rounds - prev.rounds) / g.n);
  }
}
output(sample, { snapshot, reference: other?.snapshot, policy: 'simulateFullBattle(tactical)', workers,
  battles: tasks.length, runtimeSec: r4((performance.now() - started) / 1000), fixtureSha256, sample, builds, bands,
  groups, outcomes: outcomes.join('') });
console.log(groups.fixed, groups.random);
