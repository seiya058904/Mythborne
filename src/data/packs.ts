import type { PackTierDef, Rarity } from '../types';
import { DEITIES, SUMMON_DEITY_IDS, RARITY_INFO } from './deities';

/** Match the value credited when migrating existing player inventories. */
export function duplicateGrowth(shards: number, essence = 0) {
  return shards * 5 + essence;
}

export const PACK_TIERS: Record<'bronze' | 'epic' | 'primordial', PackTierDef> = {
  bronze: {
    id: 'bronze',
    name: '玄黄灵囊',
    subtitle: '基础召神 · 3张神将卡',
    costJade: 100,
    cardsPerPack: 3,
    artKey: 'pack_bronze',
    weights: [0, 0, 82, 17, 1],
  },
  epic: {
    id: 'epic',
    name: '紫霄仙匣',
    subtitle: '必出神品及以上 · 4张神将卡',
    costJade: 200,
    cardsPerPack: 4,
    artKey: 'pack_epic',
    weights: [0, 0, 64, 33, 3],
    guaranteeMinRarity: 3,
  },
  primordial: {
    id: 'primordial',
    name: '洪荒圣卷',
    subtitle: '必出神品及以上 · 洪荒概率提升 · 5张神将卡',
    costJade: 420,
    cardsPerPack: 5,
    artKey: 'pack_primordial',
    weights: [0, 0, 46, 48, 6],
    guaranteeMinRarity: 3,
  },
};

const POOL_BY_RARITY: Record<Rarity, string[]> = { 0: [], 1: [], 2: [], 3: [], 4: [] };
for (const id of SUMMON_DEITY_IDS) {
  POOL_BY_RARITY[DEITIES[id].rarity].push(id);
}

export const HERO_PITY = { gold: 5, red: 35 } as const;

export interface PullOutcome {
  deityId: string;
  rarity: Rarity;
  isNew: boolean;
  growthGained: number;
}

export function rollPackCards(
  tierId: 'bronze' | 'epic' | 'primordial',
  pityEpic: number,
  pityLegend: number,
  ownedIds: Set<string>,
  rng: () => number = Math.random,
): { pulls: PullOutcome[]; nextPityEpic: number; nextPityLegend: number } {
  const tier = PACK_TIERS[tierId];
  const pulls: PullOutcome[] = [];
  let pE = pityEpic;
  let pL = pityLegend;
  let maxRarInPack: Rarity = 0;

  for (let i = 0; i < tier.cardsPerPack; i++) {
    pE += 1;
    pL += 1;
    // A guarantee raises the floor without displacing a naturally rarer roll.
    let roll = rng() * 100;
    let rar: Rarity = 4;
    for (let r = 2; r <= 4; r++) {
      roll -= tier.weights[r];
      if (roll < 0) { rar = r as Rarity; break; }
    }
    if (i === tier.cardsPerPack - 1 && tier.guaranteeMinRarity && maxRarInPack < tier.guaranteeMinRarity)
      rar = Math.max(rar, tier.guaranteeMinRarity) as Rarity;
    if (pL >= HERO_PITY.red) rar = 4;
    else if (pE >= HERO_PITY.gold && rar < 3) rar = 3;
    if (rar >= 3) pE = 0;
    if (rar === 4) pL = 0;
    if (rar > maxRarInPack) maxRarInPack = rar;

    const pool = POOL_BY_RARITY[rar];
    // Slight preference for unowned deities at high rarity for joyful collection progress
    const unowned = pool.filter((id) => !ownedIds.has(id));
    const chosenPool = unowned.length > 0 && rng() < 0.65 ? unowned : pool;
    const deityId = chosenPool[Math.floor(rng() * chosenPool.length) % chosenPool.length];

    const isNew = !ownedIds.has(deityId);
    ownedIds.add(deityId);
    pulls.push({
      deityId,
      rarity: rar,
      isNew,
      growthGained: isNew ? 0 : duplicateGrowth(RARITY_INFO[rar].shardValue),
    });
  }

  // Sort reveal order for rising dramatic anticipation (highest rarity revealed last!)
  pulls.sort((a, b) => a.rarity - b.rarity);

  return { pulls, nextPityEpic: pE, nextPityLegend: pL };
}
