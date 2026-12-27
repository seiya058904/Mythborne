import type { PackTierDef, Rarity, SaveSlotData } from '../types';
import { DEITIES, SUMMON_DEITY_IDS, RARITY_INFO } from './deities';

/** Match the value credited when migrating existing player inventories. */
export function duplicateGrowth(shards: number, essence = 0) {
  return shards * 5 + essence;
}

export const PACK_TIERS: Record<'bronze' | 'epic' | 'primordial', PackTierDef> = {
  bronze: {
    id: 'bronze',
    name: '玄鹤灵卷',
    subtitle: '内含 3 张神将',
    costJade: 100,
    cardsPerPack: 3,
    originStep: 3,
    artKey: 'pack_bronze',
    weights: [0, 0, 85.8, 14, 0.2],
  },
  epic: {
    id: 'epic',
    name: '紫霄仙卷',
    subtitle: '4 张 · 必得神品及以上',
    costJade: 200,
    cardsPerPack: 4,
    originStep: 6,
    artKey: 'pack_epic',
    weights: [0, 0, 71.3, 28, 0.7],
    guaranteeMinRarity: 3,
  },
  primordial: {
    id: 'primordial',
    name: '洪荒圣卷',
    subtitle: '5 张 · 必得神品及以上',
    costJade: 420,
    cardsPerPack: 5,
    originStep: 13,
    artKey: 'pack_primordial',
    weights: [0, 0, 56.4, 42, 1.6],
    guaranteeMinRarity: 3,
  },
};

export const HERO_PITY = { gold: 5, red: 60 } as const;
export const ORIGIN_TARGETS = [
  { id: 'luohou', goal: 750, share: 0.020 },
  { id: 'hongjun', goal: 1260, share: 0.014 },
] as const;
// Keep earned progress in old saves even when it exceeds the new last target.
export const ORIGIN_LIMIT = 1500;
const lastGoal = ORIGIN_TARGETS[ORIGIN_TARGETS.length - 1].goal;

// Fixed weights use V7.0 launch ranks, independent of later rating changes. A missing
// ordinary card gains one point, less than the gap to its next neighbour.
const WEIGHTS: Record<string, number> = {
  baize:10, hou_yi:12, yunxiao:14, sha_wujing:16, jiang_ziya:18, zhu_bajie:20, leizhenzi:22, shen_gongbao:24,
  donghuang:10, sun_wukong:12, hong_haier:14, kunpeng:16, fuxi:18, yuhuang:20,
  yang_jian:22, nezha:24, xingtian:26, tieshan:28, zhao_gongming:30, guanyin:32,
  tongtian:10, yuanshi:12, laojun:14, xifang:16, pangu:18, nuwa:20,
};
type PoolRarity = 2 | 3 | 4;
const pools: Record<PoolRarity, string[]> = { 2: [], 3: [], 4: [] };
for (const id of SUMMON_DEITY_IDS) {
  if (ORIGIN_TARGETS.some(target => target.id === id)) continue;
  const rarity = DEITIES[id].rarity;
  if (rarity < 2 || !WEIGHTS[id]) throw new Error('Missing recruitment weight for ' + id);
  pools[rarity as PoolRarity].push(id);
}

function weight(id: string, owned: Set<string>) {
  return WEIGHTS[id] + Number(!owned.has(id));
}

function poolWeight(pool: string[], owned: Set<string>) {
  let total = 0;
  for (const id of pool) total += weight(id, owned);
  return total;
}

function choose(pool: string[], owned: Set<string>, rng: () => number) {
  let roll = rng() * poolWeight(pool, owned);
  for (const id of pool) {
    roll -= weight(id, owned);
    if (roll < 0) return id;
  }
  return pool[pool.length - 1];
}

// The display and draw share this partition. A floor only promotes lower
// grades to the ordinary pool. The two personal rates use natural red odds.
function distribution(tier: PackTierDef, epic: number, legend: number, packFloor = 2) {
  const floor = legend >= HERO_PITY.red ? 4 : epic >= HERO_PITY.gold ? 3 : packFloor;
  const natural = tier.weights[4];
  const silver = floor >= 3 ? 0 : tier.weights[2];
  const gold = floor >= 4 ? 0 : tier.weights[3] + tier.weights[2] - silver;
  const red = (floor >= 4 ? 100 : natural) - natural * (ORIGIN_TARGETS[0].share + ORIGIN_TARGETS[1].share);
  return { silver, gold, red, natural };
}

function nextTarget(tier: PackTierDef, progress: number, owned: Set<string>) {
  return ORIGIN_TARGETS.find(t => progress + tier.originStep >= t.goal && !owned.has(t.id));
}

/** Probability of the very next card, before the reveal order is sorted. */
export function heroOdds(s: SaveSlotData, tierId: keyof typeof PACK_TIERS) {
  const owned = new Set(Object.keys(s.roster));
  const tier = PACK_TIERS[tierId];
  const target = nextTarget(tier, s.originProgress, owned);
  const odds = distribution(tier, s.pityEpic + 1, s.pityLegend + 1);
  const rates: {id: string; rarity: Rarity; chance: number}[] = [];
  for (const rarity of [2, 3, 4] as const) {
    const mass = rarity === 2 ? odds.silver : rarity === 3 ? odds.gold : odds.red;
    const total = poolWeight(pools[rarity], owned);
    for (const id of pools[rarity]) {
      rates.push({id, rarity, chance: target ? 0 : mass / 100 * weight(id, owned) / total});
    }
  }
  const targets = ORIGIN_TARGETS.map(t => ({...t, owned: owned.has(t.id)}));
  for (const t of targets) {
    rates.push({id:t.id, rarity:4, chance:target ? Number(target.id === t.id) : odds.natural / 100 * t.share});
  }
  return { redGoal: HERO_PITY.red, progress: s.originProgress, gain: tier.originStep, targets, rates };
}

export interface PullOutcome {
  deityId: string;
  rarity: Rarity;
  isNew: boolean;
  growthGained: number;
  pityTarget?: boolean;
}

export function rollPackCards(
  tierId: 'bronze' | 'epic' | 'primordial',
  pityEpic: number,
  pityLegend: number,
  ownedIds: Set<string>,
  rng: () => number = Math.random,
  progress: Pick<SaveSlotData, 'originProgress'> = { originProgress: 0 },
) {
  const tier = PACK_TIERS[tierId];
  const pulls: PullOutcome[] = [];
  let pE = pityEpic;
  let pL = pityLegend;
  // One step per pack, including gifts. A due first copy occupies the first
  // draw, so everyone can check its exact odds before spending.
  const due = nextTarget(tier, progress.originProgress, ownedIds);
  const nextOriginProgress = Math.max(progress.originProgress, Math.min(lastGoal, progress.originProgress + tier.originStep));
  let maxRarInPack: Rarity = 0;

  for (let i = 0; i < tier.cardsPerPack; i++) {
    pE += 1;
    pL += 1;
    const minimum = tier.guaranteeMinRarity ?? 2;
    const lastFloor = i === tier.cardsPerPack - 1 && maxRarInPack < minimum ? minimum : 2;
    const odds = distribution(tier, pE, pL, lastFloor);
    const target = i === 0 ? due : undefined;
    const roll = rng() * 100;
    const rar = target ? 4 : roll < odds.silver ? 2 : roll < odds.silver + odds.gold ? 3 : 4;
    let deityId: string;
    if (target) deityId = target.id;
    else if (roll >= 100 - odds.natural * ORIGIN_TARGETS[1].share) deityId = ORIGIN_TARGETS[1].id;
    else if (roll >= odds.silver + odds.gold + odds.red) deityId = ORIGIN_TARGETS[0].id;
    else deityId = choose(pools[rar], ownedIds, rng);
    if (rar >= 3) pE = 0;
    if (rar === 4) pL = 0;
    if (rar > maxRarInPack) maxRarInPack = rar;

    const isNew = !ownedIds.has(deityId);
    ownedIds.add(deityId);
    pulls.push({
      deityId,
      rarity: rar,
      isNew,
      growthGained: isNew ? 0 : duplicateGrowth(RARITY_INFO[rar].shardValue),
      ...(target ? { pityTarget: true } : {}),
    });
  }

  // Sort reveal order for rising dramatic anticipation (highest rarity revealed last!)
  pulls.sort((a, b) => a.rarity - b.rarity);

  return { pulls, nextPityEpic: pE, nextPityLegend: pL, nextOriginProgress };
}
