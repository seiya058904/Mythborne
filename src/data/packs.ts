import type { PackTierDef, Rarity } from '../types';
import { DEITIES, PLAYABLE_DEITY_IDS, RARITY_INFO } from './deities';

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
    weights: [25, 45, 22, 6.5, 1.5],
  },
  epic: {
    id: 'epic',
    name: '紫霄仙匣',
    subtitle: '必出仙品及以上 · 4张神将卡',
    costJade: 200,
    cardsPerPack: 4,
    artKey: 'pack_epic',
    weights: [8, 30, 40, 17, 5],
    guaranteeMinRarity: 2,
  },
  primordial: {
    id: 'primordial',
    name: '洪荒圣卷',
    subtitle: '高概率神品/洪荒古神 · 5张神将卡',
    costJade: 420,
    cardsPerPack: 5,
    artKey: 'pack_primordial',
    weights: [0, 14, 42, 30, 14],
    guaranteeMinRarity: 3,
  },
};

const POOL_BY_RARITY: Record<Rarity, string[]> = { 0: [], 1: [], 2: [], 3: [], 4: [] };
for (const id of PLAYABLE_DEITY_IDS) {
  POOL_BY_RARITY[DEITIES[id].rarity].push(id);
}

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
    let rar: Rarity = 0;

    // Last card honors pack guarantee or pity
    const isLast = i === tier.cardsPerPack - 1;
    if (pL >= 15) {
      rar = rng() < 0.38 ? 4 : 3;
      pL = 0;
      pE = 0;
    } else if (isLast && tier.guaranteeMinRarity !== undefined && maxRarInPack < tier.guaranteeMinRarity) {
      rar = tier.guaranteeMinRarity;
      if (rar >= 3 && rng() < 0.34) rar = 4;
    } else if (pE >= 5) {
      rar = rng() < 0.25 ? 3 : 2;
      pE = 0;
    } else {
      const total = tier.weights.reduce((a, b) => a + b, 0);
      let roll = rng() * total;
      for (let r = 0; r <= 4; r++) {
        roll -= tier.weights[r];
        if (roll < 0) {
          rar = r as Rarity;
          break;
        }
      }
    }

    if (rar >= 2) pE = 0;
    if (rar >= 3) pL = 0;
    if (rar > maxRarInPack) maxRarInPack = rar;

    // Pick deity from pool (fallback upward/downward if empty)
    let pool = POOL_BY_RARITY[rar];
    if (!pool.length) pool = POOL_BY_RARITY[1];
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
