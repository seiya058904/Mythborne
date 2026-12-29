import { CAMPAIGN_STAGES } from '../../data/campaign';
import { PLAYABLE_DEITY_IDS } from '../../data/deities';
import { ALL_SCROLL_IDS } from '../../data/scrolls';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import type { SaveSlotData } from '../../types';
import { applyGrowthRank } from '../progression';
import { createFreshSave } from '../saveManager';

export function createFullEndgameSave(): SaveSlotData {
  const s = createFreshSave(0);
  s.roster = {};
  for (const id of PLAYABLE_DEITY_IDS) {
    const owned = { id, level: 50, stars: 5, realm: 4, skillLv: 5, awakened: true };
    applyGrowthRank(owned);
    s.roster[id] = owned;
  }
  s.treasures = {};
  for (const tid of ALL_TREASURE_IDS) {
    const owned = { id: tid, level: 20, refine: 5 };
    applyGrowthRank(owned);
    s.treasures[tid] = owned;
  }
  s.unlockedScrolls = [...ALL_SCROLL_IDS];
  s.clearedStages = CAMPAIGN_STAGES.map((st) => st.id);
  s.endlessFloor = 60;
  return s;
}
