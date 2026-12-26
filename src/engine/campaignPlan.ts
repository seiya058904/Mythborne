import { buildEndlessStage, CAMPAIGN_STAGES } from '../data/campaign';
import { DEITIES, RARITY_INFO, STAGE_COMPANIONS } from '../data/deities';
import { duplicateGrowth } from '../data/packs';
import { SECRET_SCROLLS } from '../data/scrolls';
import type { SaveSlotData, StageDef } from '../types';

/** Campaign chapters in V2 are open. Only the endless gate has a prerequisite. */
export function accessibleStages(save: SaveSlotData): StageDef[] {
  if (!save.clearedStages.includes('5-3')) return CAMPAIGN_STAGES;
  const floor = Math.max(1, save.endlessFloor);
  return [...CAMPAIGN_STAGES, ...(floor > 1 ? [buildEndlessStage(floor - 1)] : []), buildEndlessStage(floor)];
}

export function nextStage(save: SaveSlotData): StageDef {
  const stages = accessibleStages(save);
  return stages.find((st) => !save.clearedStages.includes(st.id)) || stages[stages.length - 1];
}

export function stagePrizes(save: SaveSlotData, stage: StageDef) {
  const firstClear = !save.clearedStages.includes(stage.id);
  const r = stage.rewards;
  const unlocks = Object.values(SECRET_SCROLLS).filter(
    (sc) =>
      !save.unlockedScrolls.includes(sc.id) &&
      (sc.unlockSource === `stage:${stage.id}` ||
        (stage.chapter === 6 &&
          sc.unlockSource.startsWith('endless:') &&
          stage.stageNum >= Number(sc.unlockSource.slice(8))) ||
        (firstClear && r.firstClearScrollId === sc.id)),
  );
  const companion = firstClear ? STAGE_COMPANIONS[stage.id] : undefined;
  const duplicate =
    companion && save.roster[companion]
      ? duplicateGrowth(RARITY_INFO[DEITIES[companion].rarity].shardValue)
      : 0;
  return {
    companion,
    duplicate,
    gold: r.gold + duplicate,
    jade: r.jade + (firstClear ? r.firstClearJade : 0),
    firstClear,
    bonusPack: firstClear ? r.firstClearPack : undefined,
    bonusTreasurePack: firstClear ? r.firstClearTreasurePack : undefined,
    unlocks,
  };
}

// Re-export the V6.1 empirical lineup recommender (pure module, tree-shaken out of the entry bundle!).
export {
  analyzeStage,
  extractSynergyBadges,
  recommendLineups,
  suggestFormation,
  type AdoptScope,
  type LineupLoadout,
  type LineupRecommendation,
  type RecommendationMode,
  type StageProfile,
  type SubstitutionNote,
  type SynergyBadge,
} from '../data/recommendedLineups';
