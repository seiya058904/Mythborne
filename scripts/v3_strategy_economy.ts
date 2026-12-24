// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Fresh-file campaign, repeated rewards, reload and resource audit. No browser or actual saves.
 * Run with node_modules/.bin/vite-node scripts/v3_strategy_economy.ts.
 */
import { CAMPAIGN_STAGES } from '../src/data/campaign';
import { ALL_SCROLL_IDS } from '../src/data/scrolls';
import { accessibleStages, nextStage, stagePrizes } from '../src/engine/campaignPlan';
import { planGrowth, type GrowthAction } from '../src/engine/growth';
import {
  getBreakthroughCost, getLevelUpCost, getSkillUpCost, getStarUpCost, getTreasureRefineCost, getTreasureUpgradeCost,
} from '../src/engine/progression';
import { claimBattleVictory, loadOrCreateSlot, loadSlot, openBoosterPack, openTreasureVault, saveSlot } from '../src/engine/saveManager';
import type { StageDef } from '../src/types';
import { live, mean, output, percentile, round } from './v3_strategy_tools';
import { candidate, encounters, type Id, validation } from './v3_strategy_variants';

const routes = ['xp', 'starter', 'free', 'jade'] as const;
type Route = typeof routes[number];
const seeds = Array.from({ length: Number(process.env.V3_ECONOMY_SEEDS ?? 24) },
  (_, i) => validation ? 102029 + 1171 * i : 2903 + 1237 * i);
const budget = Number(process.env.V3_BUDGET ?? 72);
const lastFloor = Number(process.env.V3_FLOOR ?? 5);
const scheduledRematches = process.env.V3_REMATCH === '1';
const recordFixtures = process.env.V3_FIXTURES === '1';
const cohort = validation ? '-validation' : '';
const prefix = (recordFixtures ? 'economy-calibration' : scheduledRematches ? 'economy-rematch'
  : lastFloor !== 5 ? 'economy-through-' + lastFloor : 'economy') + cohort;
const fixtures: object[] = [];
const endlessEntry: object[] = [];

function main(seed: number, route: Route) {
  // Per-run memory storage. Exercise the actual save, migration, revision and reward paths.
  const local = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => { local.set(key, value); },
  } });
  let file = loadOrCreateSlot(0);
  let packState = seed;
  const rng = () => ((packState = (Math.imul(packState, 1664525) + 1013904223) >>> 0) / 4294967296);
  const heroes = file.formation.filter((id): id is string => !!id);
  const relics = file.equippedTreasures.filter((id): id is string => !!id);
  const developed = () => heroes.map((id) => file.roster[id]);
  const snapshot = () => ({
    gold: file.gold, jade: file.jade, elixir: file.elixir, stone: file.spiritStone, scroll: file.scroll, essence: file.essence,
    roster: Object.keys(file.roster).length, treasures: Object.keys(file.treasures).length, unlocked: file.unlockedScrolls.length,
    level: mean(developed().map((u) => u.level)), star: mean(developed().map((u) => u.stars)),
    realm: mean(developed().map((u) => u.realm)), skill: mean(developed().map((u) => u.skillLv)),
    relic: round(mean(relics.map((id) => file.treasures[id].level))), refine: round(mean(relics.map((id) => file.treasures[id].refine))),
  });
  const spending = { level: 0, realm: 0, star: 0, skill: 0, forge: 0, refine: 0, earnedJade: 0 };
  const upgrades: { battle: number; id: string; action: GrowthAction }[] = [];
  const battles: Array<{ id: string; seed: number; n: number; first: boolean; win: boolean; rematch: boolean;
    rounds: number; hp: number; level: number; end: ReturnType<typeof snapshot> }> = [];
  let fundedPacks = 0;
  function collect() {
    if (route !== 'free' && route !== 'jade') return;
    for (const key of ['bronze', 'epic', 'primordial'] as const) {
      while (file.freePacks[key] > 0) if (!openBoosterPack(file, key, rng).ok) throw new Error('Free pack failed');
    }
    for (const key of ['postnatal', 'innate', 'chaos_vault'] as const) {
      while (file.freeTreasurePacks[key] > 0) if (!openTreasureVault(file, key, rng).ok) throw new Error('Free relic pack failed');
    }
    // Only the starting balance and earned in-game jade. Two divine packs, one relic pack.
    if (route === 'jade') while (true) {
      const before = file.jade;
      const result = fundedPacks % 3 === 2 ? openTreasureVault(file, 'innate', rng) : openBoosterPack(file, 'epic', rng);
      if (!result.ok) break;
      spending.earnedJade += before - file.jade;
      fundedPacks++;
    }
  }
  function grow(id: string, action: Exclude<GrowthAction, 'five'>) {
    const quote = planGrowth(file, action === 'forge' || action === 'refine' ? 'treasure' : 'deity', id, action);
    if (!quote) return false;
    if (quote.draft.gold > file.gold || quote.gains.length === 0) throw new Error('Invalid growth receipt');
    spending[action] += file.gold - quote.draft.gold;
    Object.assign(file, quote.draft);
    upgrades.push({ battle: battles.length + 1, id, action });
    return true;
  }
  function prepare(stage: StageDef) {
    if (route === 'xp') return;
    collect();
    // Same five heroes, three relics and positions for every route. Replace the opening
    // breath with the newly earned counter on array stages only.
    file.deckScrolls = ['art_spirit_breath', 'art_shift_formation', 'array_bagua', 'guard_dinghai'];
    if (file.unlockedScrolls.includes('art_break_array') &&
        (stage.enemyArrayId || stage.id === '4-3' || stage.id === '5-3')) file.deckScrolls[0] = 'art_break_array';
    for (const id of heroes) grow(id, 'realm');
    for (const id of heroes) grow(id, 'star');
    for (const id of relics) grow(id, 'refine');
    const under = [...heroes].sort((a, b) => file.roster[a].level - file.roster[b].level);
    // At most one level per hero and one skill/forge in each preparation. Alternate investments.
    for (const id of under) if (file.roster[id].level < stage.recommendedLv) grow(id, 'level');
    const casting = [...heroes].sort((a, b) => file.roster[a].skillLv - file.roster[b].skillLv);
    const forging = [...relics].sort((a, b) => file.treasures[a].level - file.treasures[b].level);
    if (battles.length % 2 === 0) grow(casting[0], 'skill');
    else grow(forging[0], 'forge');
  }
  const rewards = { first: 0, repeat: 0, replayGold: 0, replayJade: 0, xpLevels: 0, duplicateChecks: 0 };
  function battle(stage: StageDef, rematch = false) {
    // Always recreate pre-tuning first-contact snapshots when recording the comparison cohort.
    if (recordFixtures && encounters.includes(stage.id as Id)) stage = candidate(stage.id as Id, 0);
    if (!accessibleStages(file).some((s) => s.id === stage.id)) throw new Error('Unavailable stage');
    if (!rematch) prepare(stage);
    const level = snapshot().level;
    const n = battles.length + 1;
    const battleSeed = seed + 7919 * n;
    const token = [route, seed, n, stage.id].join('-');
    const preview = stagePrizes(file, stage);
    if (route === 'starter' && stage.id === 'endless-18' && !battles.some((row) => row.id === stage.id)) {
      endlessEntry.push({ seed, battleSeed, file: structuredClone(file) });
    }
    if (recordFixtures && !rematch && !battles.some((row) => row.id === stage.id) &&
        encounters.includes(stage.id as Id)) {
      fixtures.push({ route, id: stage.id, seed: battleSeed, file: structuredClone(file) });
    }
    file.totalBattles++;
    if (!saveSlot(file)) throw new Error('Unable to save before battle');
    const result = live.simulateFullBattle(stage, file, battleSeed, 'tactical');
    const win = result.winner === 'player';
    if (win) {
      const before = snapshot();
      const claim = claimBattleVictory(file, stage, token);
      if (claim.alreadyClaimed || claim.firstClear !== preview.firstClear || claim.gold !== preview.gold ||
          claim.jade !== preview.jade || claim.elixir !== preview.elixir || claim.bonusPack !== preview.bonusPack ||
          claim.spiritStone !== preview.spiritStone || claim.scroll !== preview.scroll || claim.essence !== preview.essence ||
          claim.bonusTreasurePack !== preview.bonusTreasurePack || claim.unlockedScrollNames?.length !== preview.unlocks.length) {
        throw new Error('Reward preview mismatch');
      }
      if (file.gold !== before.gold + preview.gold || file.jade !== before.jade + preview.jade ||
          file.elixir !== before.elixir + preview.elixir || file.spiritStone !== before.stone + preview.spiritStone ||
          file.scroll !== before.scroll + preview.scroll || file.essence !== before.essence + preview.essence ||
          file.unlockedScrolls.length !== before.unlocked + preview.unlocks.length ||
          !preview.unlocks.every((s) => file.unlockedScrolls.includes(s.id))) throw new Error('Payout mismatch');
      if (!claim.firstClear) {
        if (claim.bonusPack || claim.bonusTreasurePack || claim.jade !== stage.rewards.jade || claim.unlockedScrollNames?.length) {
          throw new Error('First-clear reward duplicated');
        }
        rewards.repeat++;
        rewards.replayGold += claim.gold;
        rewards.replayJade += claim.jade;
      } else rewards.first++;
      rewards.xpLevels += claim.leveledUpIds?.length ?? 0;
      const check = JSON.stringify(file);
      if (!claimBattleVictory(file, stage, token).alreadyClaimed || JSON.stringify(file) !== check) throw new Error('Duplicate claim accepted');
      rewards.duplicateChecks++;
    }
    const expected = snapshot();
    file = loadSlot(0)!;
    if (!file || JSON.stringify(expected) !== JSON.stringify(snapshot()) || file.totalBattles !== n ||
        file.totalWins !== rewards.first + rewards.repeat) throw new Error('Reload mismatch');
    if (file.clearedStages.includes('endless-1') && !file.unlockedScrolls.includes('array_jiuqu')) throw new Error('Missing final array');
    if (Object.values(snapshot()).some((value) => !Number.isFinite(value) || value < 0)) throw new Error('Invalid resources');
    battles.push({ id: stage.id, seed: battleSeed, n, win, rematch, rounds: result.rounds, hp: result.avgHpPct,
      first: win && preview.firstClear, level, end: expected });
    return win;
  }

  let losses = 0;
  while (battles.length < budget && file.endlessFloor <= lastFloor) {
    const target = nextStage(file);
    if (battle(target)) {
      losses = 0;
      // Exercise re-challenge and persist/reload on the last campaign and first endless stage.
      if (scheduledRematches && (target.id === '5-3' || target.id === 'endless-1') && battles.length < budget) battle(target, true);
      continue;
    }
    losses++;
    if (route === 'xp' && losses >= 3 && developed().every((u) => u.level >= 10)) break;
    if (battles.length >= budget) break;
    const practice = [...accessibleStages(file)].reverse().find((s) => file.clearedStages.includes(s.id));
    if (practice) battle(practice, true);
  }
  const campaign = battles.find((row) => row.id === '5-3' && row.first);
  const allScrolls = battles.find((row) => row.end.unlocked === ALL_SCROLL_IDS.length);
  return { route, seed, battles, upgrades, rewards, spending, fundedPacks, end: snapshot(),
    cleared: file.clearedStages.length, campaignAt: campaign?.n ?? 0, allAt: allScrolls?.n ?? 0,
    endlessFloor: file.endlessFloor, nextStage: nextStage(file).id };
}

const rows = routes.flatMap((route) => seeds.map((seed) => main(seed, route)));
const summary = routes.map((route) => {
  const runs = rows.filter((row) => row.route === route);
  const campaign = runs.filter((row) => row.campaignAt);
  const all = runs.filter((row) => row.allAt);
  const ceiling = runs.filter((row) => row.endlessFloor > lastFloor);
  const keys = Object.keys(runs[0].end) as Array<keyof ReturnType<typeof main>['end']>;
  const growth = ['level', 'star', 'skill', 'refine', 'realm', 'forge'].map((action) => {
    const buys = runs.map((row) => row.upgrades.filter((up) => up.action === action));
    const first = buys.filter((list) => list.length).map((list) => list[0].battle);
    return [action, { users: first.length, medianFirst: percentile(first, 0.5), meanCount: round(mean(buys.map((list) => list.length))) }];
  });
  const byStage = [...CAMPAIGN_STAGES.map((st) => st.id), ...Array.from({ length: lastFloor }, (_, i) => 'endless-' + (i + 1))].map((id) => {
    const attempted = runs.flatMap((row) => row.battles.filter((b) => b.id === id && !b.rematch));
    const clears = attempted.filter((b) => b.win);
    return { id, attempts: attempted.length, wins: clears.length,
      level: round(mean(clears.map((b) => b.level))), turns: round(mean(attempted.map((b) => b.rounds))),
      hp: round(mean(clears.map((b) => b.hp))) };
  });
  const checkpoints = ['2-3', '3-3', '5-3', 'endless-1', 'endless-5', 'endless-10', 'endless-15', 'endless-20'].flatMap((id) => {
    const cleared = runs.flatMap((row) => row.battles.filter((b) => b.id === id && b.first));
    if (!cleared.length) return [];
    return [{ id, n: cleared.length, median: percentile(cleared.map((b) => b.n), 0.5),
      after: Object.fromEntries(keys.map((key) => [key, round(mean(cleared.map((row) => row.end[key])))])) }];
  });
  return { route, n: runs.length, campaign: campaign.length, allScrolls: all.length, clearedTarget: ceiling.length,
    medianCampaign: percentile(campaign.map((row) => row.campaignAt), 0.5),
    p90Campaign: percentile(campaign.map((row) => row.campaignAt), 0.90),
    medianScrolls: percentile(all.map((row) => row.allAt), 0.5),
    medianTarget: percentile(ceiling.map((row) => row.battles.length), 0.5),
    medianReached: percentile(runs.map((row) => row.cleared), 0.5),
    battles: runs.reduce((n, row) => n + row.battles.length, 0),
    growth: Object.fromEntries(growth), checkpoints,
    duplicateChecks: runs.reduce((n, row) => n + row.rewards.duplicateChecks, 0),
    repeats: runs.reduce((n, row) => n + row.rewards.repeat, 0),
    averageEnd: Object.fromEntries(keys.map((key) => [key, round(mean(runs.map((row) => row.end[key])))])),
    byStage };
});
const price = (n: number, start: number, quote: (level: number) => object) => {
  const totals: Record<string, number> = {};
  for (let level = start; level < n; level++) {
    for (const [key, value] of Object.entries(quote(level))) {
      if (key !== 'reqLevel') totals[key] = (totals[key] ?? 0) + value;
    }
  }
  return totals;
};
const costs = { level: price(50, 2, getLevelUpCost), star: price(5, 1, getStarUpCost),
  realm: price(4, 0, getBreakthroughCost), skill: price(5, 1, getSkillUpCost),
  forge: price(20, 1, getTreasureUpgradeCost), refine: price(5, 1, getTreasureRefineCost) };
output(prefix, { seeds, budget, lastFloor, scheduledRematches, costs, summary });
output(prefix + '-runs', rows);
if (recordFixtures) output('economy-fixtures' + cohort, fixtures);
if (prefix === 'economy-through-20') output('endless-entry', endlessEntry);
console.table(summary.map(({ growth, checkpoints, byStage, averageEnd, ...line }) => line));
console.log({ costs });
