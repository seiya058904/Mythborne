// Re-exports the real Mythborne V6.0 combat engine and data for esbuild bundling.
export {
  simulateFullBattle,
  createBattleState,
  playCard,
  previewCardPlay,
  executeArenaRound,
  pickAutoCardUid,
  planAutoTurn,
  computeSynergies,
  earnsDuoRefund,
} from '../../src/engine/battleEngine';

// Archived research keeps the original display ledger for reproducible comparisons.
export {
  deityPower,
  treasurePower,
  cardPower,
  tacticPower,
  formationPower,
} from '../../src/engine/legacyPower';

export { assess, AXES } from '../../src/engine/skillValue';
export { corePressure, LINK, DUEL, RESERVE } from '../../src/engine/battleLinks';
export { computeDeityStats, applyGrowthRank, growthRank } from '../../src/engine/progression';
// Archived simulation tools expect a finite loop guard under the old name.
export {
  MAX_HEROES, MAX_RELICS, MAX_SCROLLS, THUNDER_START_ROUND, thunderRatio, enemyAttackBonus,
  SIMULATION_ROUND_GUARD, SIMULATION_ROUND_GUARD as ROUND_LIMIT,
} from '../../src/engine/limits';
export { trialStatus } from '../../src/engine/trials';

export {
  DEITIES,
  PLAYABLE_DEITY_IDS,
  FACTION_INFO,
  ELEMENT_INFO,
  DEITY_PATH_INFO,
  RARITY_INFO,
  getSkillMultiplier,
} from '../../src/data/deities';

export { CHAMPIONS, AWAKENING_GIFTS } from '../../src/data/ascendantSkills';
export { ASCENSIONS, deityAspect } from '../../src/data/apotheosis';
export {
  TREASURES,
  ALL_TREASURE_IDS,
  TREASURE_TIER_INFO,
  PATH_INFO,
  computeResonance,
  getTreasureActiveMultiplier,
  getTreasurePassiveValue,
} from '../../src/data/treasures';
export { SECRET_SCROLLS, ALL_SCROLL_IDS, getScrollsByCategory } from '../../src/data/scrolls';
export { CAMPAIGN_STAGES, buildEndlessStage } from '../../src/data/campaign';
export { endlessCompany } from '../../src/data/endless';
