import { PACK_TIERS, rollPackCards, type PullOutcome } from '../data/packs';
import { SECRET_SCROLLS, STARTER_SCROLL_IDS } from '../data/scrolls';
import { rollTreasurePack, TREASURE_PACK_TIERS, TREASURES, type TreasurePullOutcome } from '../data/treasures';
import { getLevelCap } from './progression';
import type { OwnedDeity, OwnedTreasure, SaveSlotData, SettingsData, SquadPreset, StageDef } from '../types';

const SAVE_PREFIX = 'mythborne_save_v1_slot_';
const SETTINGS_KEY = 'mythborne_settings_v1';
const ACTIVE_SLOT_KEY = 'mythborne_active_slot_v1';

export const DEFAULT_SETTINGS: SettingsData = {
  muted: false,
  masterVol: 0.78,
  sfxVol: 0.84,
  bgmVol: 0.50,
  reducedMotion: false,
  battleSpeed: 1, // Default 1x flagship showcase speed!
  fastReveal: false,
  skipUltCutscene: false,
  quality: 'auto',
  autoPlayCards: false,
};

function makeOwned(id: string, level = 1, shards = 0): OwnedDeity {
  return { id, level, xp: 0, stars: 1, shards, realm: 0, skillLv: 1 };
}

function makeOwnedTreasure(id: string, level = 1): OwnedTreasure {
  return { id, level, refine: 1, shards: 0 };
}

export function createFreshSave(slotIndex: number): SaveSlotData {
  // Generous tactical starter squad (5 playable heroes covering all 3 paths + iconic showcase cast!)
  // plus 3 starter treasures (1-1-1 Tri-Path Resonance immediately playable!) and 6 starter scrolls!
  return {
    version: 2,
    slotIndex,
    updatedAt: Date.now(),
    playerName: `洪荒仙主·${slotIndex + 1}`,
    gold: 880,
    jade: 620,
    elixir: 360,
    spiritStone: 8,
    scroll: 8,
    essence: 180,
    freePacks: {
      bronze: 2,
      epic: 1,
      primordial: 1,
    },
    freeTreasurePacks: {
      postnatal: 2,
      innate: 1,
      chaos_vault: 1,
    },
    pityEpic: 0,
    pityLegend: 0,
    treasurePitySupreme: 0,
    treasurePityChaos: 0,
    roster: {
      zhu_bajie: makeOwned('zhu_bajie', 2, 10),
      nezha: makeOwned('nezha', 2, 10),
      yang_jian: makeOwned('yang_jian', 2, 10),
      baize: makeOwned('baize', 2, 15),
      yunxiao: makeOwned('yunxiao', 2, 10),
    },
    // Front Row [0,1,2]: Nezha(0), Bajie(1) | Back Row [3,4,5]: Yang Jian(3), Yunxiao(4), Baize(5)
    formation: ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'],
    treasures: {
      fantian_yin: makeOwnedTreasure('fantian_yin', 1),         // 后天·武道
      dinghai_pearls: makeOwnedTreasure('dinghai_pearls', 1),   // 先天·仙法
      merit_golden_lotus: makeOwnedTreasure('merit_golden_lotus', 1), // 先天至宝·玄道·功德
    },
    equippedTreasures: ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'],
    unlockedScrolls: [...STARTER_SCROLL_IDS],
    deckScrolls: ['art_spirit_breath', 'art_shift_formation', 'array_bagua', 'guard_dinghai'],
    presets: [
      {
        id: 'preset_1',
        name: '三才混元阵',
        formation: ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'],
        treasures: ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'],
        deckScrolls: ['art_spirit_breath', 'art_shift_formation', 'array_bagua', 'guard_dinghai'],
      },
    ],
    clearedStages: [],
    claimedRewards: [],
    endlessFloor: 1,
    totalPulls: 0,
    totalTreasurePulls: 0,
    totalBattles: 0,
    totalWins: 0,
    starterGranted: true,
  };
}

/**
 * Seamless V1 -> V2 Save Migration:
 * Preserves 100% of legacy V1 roster, levels, currencies, cleared stages, and formation,
 * while hydrating V2 Treasures, Secret Scrolls, Presets, and Starter Treasure Vaults!
 */
export function migrateSaveSlot(raw: Partial<SaveSlotData> & { slotIndex?: number }): SaveSlotData {
  const slotIdx = typeof raw.slotIndex === 'number' ? raw.slotIndex : 0;
  const fresh = createFreshSave(slotIdx);
  const migrated: SaveSlotData = {
    ...fresh,
    ...raw,
    version: 2,
    slotIndex: slotIdx,
  };

  if (!Array.isArray(migrated.formation) || migrated.formation.length !== 6) {
    migrated.formation = [...fresh.formation];
  }
  if (!migrated.freePacks) migrated.freePacks = { bronze: 0, epic: 0, primordial: 0 };
  if (!migrated.freeTreasurePacks) migrated.freeTreasurePacks = { ...fresh.freeTreasurePacks };
  if (typeof migrated.essence !== 'number') migrated.essence = 180;
  if (typeof migrated.treasurePitySupreme !== 'number') migrated.treasurePitySupreme = 0;
  if (typeof migrated.treasurePityChaos !== 'number') migrated.treasurePityChaos = 0;
  if (typeof migrated.totalTreasurePulls !== 'number') migrated.totalTreasurePulls = 0;

  if (!migrated.treasures || Object.keys(migrated.treasures).length === 0) {
    migrated.treasures = { ...fresh.treasures };
  }
  if (!Array.isArray(migrated.equippedTreasures) || migrated.equippedTreasures.length !== 3) {
    migrated.equippedTreasures = [...fresh.equippedTreasures];
  }
  const isLegacyMigration = (raw.version ?? 1) < 2 || !Array.isArray(raw.unlockedScrolls);
  if (!Array.isArray(migrated.unlockedScrolls) || migrated.unlockedScrolls.length === 0) {
    migrated.unlockedScrolls = [...STARTER_SCROLL_IDS];
  }
  if (isLegacyMigration) {
    // Retroactively unlock stage-based scrolls for cleared stages!
    for (const sid of Object.keys(SECRET_SCROLLS)) {
      const src = SECRET_SCROLLS[sid].unlockSource;
      if (src.startsWith('stage:') && migrated.clearedStages?.includes(src.slice(6))) {
        if (!migrated.unlockedScrolls.includes(sid)) migrated.unlockedScrolls.push(sid);
      } else if (src.startsWith('endless:') && (migrated.endlessFloor || 1) > Number(src.slice(8))) {
        if (!migrated.unlockedScrolls.includes(sid)) migrated.unlockedScrolls.push(sid);
      }
    }
  }
  if (!Array.isArray(migrated.deckScrolls) || migrated.deckScrolls.length === 0) {
    migrated.deckScrolls = [...fresh.deckScrolls];
  }
  if (!Array.isArray(migrated.presets)) {
    migrated.presets = [
      {
        id: 'preset_1',
        name: '主力阵容',
        formation: [...migrated.formation],
        treasures: [...migrated.equippedTreasures],
        deckScrolls: [...migrated.deckScrolls],
      },
    ];
  }
  if (!Array.isArray(migrated.claimedRewards)) migrated.claimedRewards = [];
  if (!Array.isArray(migrated.clearedStages)) migrated.clearedStages = [];

  return migrated;
}

export function loadSettings(): SettingsData {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function persistSettings(s: SettingsData): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

export function getActiveSlotIndex(): number {
  try {
    const v = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
    if (v === 0 || v === 1 || v === 2) return v;
  } catch {
    // ignore
  }
  return 0;
}

export function setActiveSlotIndex(idx: number): void {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(Math.max(0, Math.min(2, idx))));
  } catch {
    // ignore
  }
}

export function loadSlot(slotIndex: number): SaveSlotData | null {
  try {
    const raw = localStorage.getItem(`${SAVE_PREFIX}${slotIndex}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveSlotData>;
    if (!parsed || typeof parsed !== 'object' || !parsed.roster) return null;
    const migrated = migrateSaveSlot({ ...parsed, slotIndex });
    if ((parsed.version || 1) < 2) {
      saveSlot(migrated);
    }
    return migrated;
  } catch {
    return null;
  }
}

export function saveSlot(data: SaveSlotData): void {
  data.updatedAt = Date.now();
  try {
    localStorage.setItem(`${SAVE_PREFIX}${data.slotIndex}`, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function deleteSlot(slotIndex: number): void {
  try {
    localStorage.removeItem(`${SAVE_PREFIX}${slotIndex}`);
  } catch {
    // ignore
  }
}

export function loadOrCreateSlot(slotIndex: number): SaveSlotData {
  const existing = loadSlot(slotIndex);
  if (existing) return existing;
  const fresh = createFreshSave(slotIndex);
  saveSlot(fresh);
  return fresh;
}

export function listAllSlots(): Array<SaveSlotData | null> {
  return [loadSlot(0), loadSlot(1), loadSlot(2)];
}

export function openBoosterPack(
  save: SaveSlotData,
  tierId: 'bronze' | 'epic' | 'primordial',
  rng?: () => number,
): { ok: boolean; msg?: string; pulls?: PullOutcome[] } {
  const tier = PACK_TIERS[tierId];
  const hasFree = (save.freePacks[tierId] || 0) > 0;
  if (!hasFree) {
    if (tier.costGold > 0 && save.gold < tier.costGold) return { ok: false, msg: `金币不足（需要 ${tier.costGold}）` };
    if (tier.costJade > 0 && save.jade < tier.costJade) return { ok: false, msg: `洪荒灵玉不足（需要 ${tier.costJade}）` };
  }
  if (hasFree) save.freePacks[tierId] -= 1;
  else {
    save.gold -= tier.costGold;
    save.jade -= tier.costJade;
  }

  const ownedSet = new Set(Object.keys(save.roster));
  const { pulls, nextPityEpic, nextPityLegend } = rollPackCards(tierId, save.pityEpic, save.pityLegend, ownedSet, rng);
  save.pityEpic = nextPityEpic;
  save.pityLegend = nextPityLegend;
  save.totalPulls += pulls.length;

  for (const p of pulls) {
    if (p.isNew || !save.roster[p.deityId]) {
      save.roster[p.deityId] = makeOwned(p.deityId, 1, 0);
      const deployedCount = save.formation.filter(Boolean).length;
      if (deployedCount < 5) {
        const emptyIdx = save.formation.findIndex((x) => x === null);
        if (emptyIdx >= 0) save.formation[emptyIdx] = p.deityId;
      }
    } else {
      save.roster[p.deityId].shards += p.shardsGained;
    }
  }
  saveSlot(save);
  return { ok: true, pulls };
}

export function openTreasureVault(
  save: SaveSlotData,
  tierId: 'postnatal' | 'innate' | 'chaos_vault',
  rng?: () => number,
): { ok: boolean; msg?: string; pulls?: TreasurePullOutcome[] } {
  const tier = TREASURE_PACK_TIERS[tierId];
  const hasFree = (save.freeTreasurePacks[tierId] || 0) > 0;
  if (!hasFree) {
    if (tier.costGold > 0 && save.gold < tier.costGold) return { ok: false, msg: `金币不足（需要 ${tier.costGold}）` };
    if (tier.costJade > 0 && save.jade < tier.costJade) return { ok: false, msg: `洪荒灵玉不足（需要 ${tier.costJade}）` };
  }
  if (hasFree) save.freeTreasurePacks[tierId] -= 1;
  else {
    save.gold -= tier.costGold;
    save.jade -= tier.costJade;
  }

  const ownedSet = new Set(Object.keys(save.treasures));
  const { pulls, nextPitySupreme, nextPityChaos } = rollTreasurePack(
    tierId,
    save.treasurePitySupreme,
    save.treasurePityChaos,
    ownedSet,
    rng,
  );
  save.treasurePitySupreme = nextPitySupreme;
  save.treasurePityChaos = nextPityChaos;
  save.totalTreasurePulls += pulls.length;

  for (const p of pulls) {
    if (p.isNew || !save.treasures[p.treasureId]) {
      save.treasures[p.treasureId] = makeOwnedTreasure(p.treasureId, 1);
      const emptySlot = save.equippedTreasures.findIndex((x) => x === null);
      if (emptySlot >= 0) save.equippedTreasures[emptySlot] = p.treasureId;
    } else {
      save.treasures[p.treasureId].shards += p.shardsGained;
      save.essence += p.essenceGained;
    }
  }
  saveSlot(save);
  return { ok: true, pulls };
}

export function saveCurrentAsPreset(save: SaveSlotData, name: string, presetId?: string): SquadPreset {
  const cleanName = name.trim().slice(0, 14) || `预设 ${save.presets.length + 1}`;
  const existing = presetId ? save.presets.find((p) => p.id === presetId) : undefined;
  if (existing) {
    existing.name = cleanName;
    existing.formation = [...save.formation];
    existing.treasures = [...save.equippedTreasures];
    existing.deckScrolls = [...save.deckScrolls];
    saveSlot(save);
    return existing;
  }
  const next: SquadPreset = {
    id: `preset_${Date.now()}`,
    name: cleanName,
    formation: [...save.formation],
    treasures: [...save.equippedTreasures],
    deckScrolls: [...save.deckScrolls],
  };
  if (save.presets.length >= 5) save.presets.shift();
  save.presets.push(next);
  saveSlot(save);
  return next;
}

export function applyPreset(save: SaveSlotData, presetId: string): boolean {
  const p = save.presets.find((x) => x.id === presetId);
  if (!p) return false;
  save.formation = p.formation.map((id) => (id && save.roster[id] ? id : null));
  save.equippedTreasures = [
    p.treasures[0] && save.treasures[p.treasures[0]] && TREASURES[p.treasures[0]] ? p.treasures[0] : null,
    p.treasures[1] && save.treasures[p.treasures[1]] && TREASURES[p.treasures[1]] ? p.treasures[1] : null,
    p.treasures[2] && save.treasures[p.treasures[2]] && TREASURES[p.treasures[2]] ? p.treasures[2] : null,
  ];
  save.deckScrolls = p.deckScrolls.filter((sid) => save.unlockedScrolls.includes(sid)).slice(0, 4);
  saveSlot(save);
  return true;
}

export interface ClaimedRewardSummary {
  gold: number;
  jade: number;
  elixir: number;
  spiritStone: number;
  scroll: number;
  essence: number;
  firstClear: boolean;
  bonusPack?: 'bronze' | 'epic' | 'primordial';
  bonusTreasurePack?: 'postnatal' | 'innate' | 'chaos_vault';
  unlockedScrollNames?: string[];
  leveledUpIds?: string[];
  alreadyClaimed?: boolean;
}

export function claimBattleVictory(
  save: SaveSlotData,
  stage: StageDef,
  battleToken: string,
): ClaimedRewardSummary {
  if (save.claimedRewards.includes(battleToken)) {
    return {
      gold: 0,
      jade: 0,
      elixir: 0,
      spiritStone: 0,
      scroll: 0,
      essence: 0,
      firstClear: false,
      alreadyClaimed: true,
    };
  }
  save.claimedRewards.push(battleToken);
  if (save.claimedRewards.length > 120) save.claimedRewards.splice(0, save.claimedRewards.length - 120);

  const isFirst = !save.clearedStages.includes(stage.id);
  if (isFirst) save.clearedStages.push(stage.id);
  if (stage.id.startsWith('endless-')) {
    const fl = Number(stage.id.replace('endless-', '')) || 1;
    if (fl >= save.endlessFloor) save.endlessFloor = fl + 1;
  }

  const gold = stage.rewards.gold;
  const jade = stage.rewards.jade + (isFirst ? stage.rewards.firstClearJade : 0);
  const elixir = stage.rewards.elixir;
  const spiritStone = stage.rewards.spiritStone;
  const scroll = stage.rewards.scroll;
  const essence = stage.rewards.essence ?? Math.round(stage.rewards.gold * 0.14);
  const bonusPack = isFirst ? stage.rewards.firstClearPack : undefined;
  const bonusTreasurePack = isFirst ? stage.rewards.firstClearTreasurePack : undefined;

  save.gold += gold;
  save.jade += jade;
  save.elixir += elixir;
  save.spiritStone += spiritStone;
  save.scroll += scroll;
  save.essence += essence;
  if (bonusPack) save.freePacks[bonusPack] = (save.freePacks[bonusPack] || 0) + 1;
  if (bonusTreasurePack) save.freeTreasurePacks[bonusTreasurePack] = (save.freeTreasurePacks[bonusTreasurePack] || 0) + 1;
  save.totalWins += 1;

  // Unlock Secret Scrolls bound to this stage / endless milestone (backward-compatible for skipped endless floors!)
  const unlockedScrollNames: string[] = [];
  for (const sdef of Object.values(SECRET_SCROLLS)) {
    if (save.unlockedScrolls.includes(sdef.id)) continue;
    const matchStage = sdef.unlockSource === `stage:${stage.id}`;
    const matchEndless =
      stage.id.startsWith('endless-') &&
      sdef.unlockSource.startsWith('endless:') &&
      stage.stageNum >= (Number(sdef.unlockSource.slice(8)) || 1);
    const matchExplicit = isFirst && stage.rewards.firstClearScrollId === sdef.id;
    if (matchStage || matchEndless || matchExplicit) {
      save.unlockedScrolls.push(sdef.id);
      unlockedScrollNames.push(sdef.name);
    }
  }

  // Bonus combat XP for deployed deities
  const xpGain = Math.round(stage.rewards.elixir * 0.85);
  const leveledUpIds: string[] = [];
  for (const id of save.formation) {
    if (!id) continue;
    const owned = save.roster[id];
    if (!owned) continue;
    const cap = getLevelCap(owned.realm);
    if (owned.level >= cap) continue;
    owned.xp = (owned.xp || 0) + xpGain;
    let xpNeed = Math.round(60 + owned.level * 35);
    while (owned.xp >= xpNeed && owned.level < cap) {
      owned.xp -= xpNeed;
      owned.level += 1;
      if (!leveledUpIds.includes(id)) leveledUpIds.push(id);
      xpNeed = Math.round(60 + owned.level * 35);
    }
  }
  saveSlot(save);
  return { gold, jade, elixir, spiritStone, scroll, essence, firstClear: isFirst, bonusPack, bonusTreasurePack, unlockedScrollNames, leveledUpIds };
}
