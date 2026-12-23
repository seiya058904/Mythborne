import { PACK_TIERS, rollPackCards, type PullOutcome } from '../data/packs';
import { getLevelCap } from './progression';
import type { OwnedDeity, SaveSlotData, SettingsData, StageDef } from '../types';

const SAVE_PREFIX = 'mythborne_save_v1_slot_';
const SETTINGS_KEY = 'mythborne_settings_v1';
const ACTIVE_SLOT_KEY = 'mythborne_active_slot_v1';

export const DEFAULT_SETTINGS: SettingsData = {
  muted: false,
  masterVol: 0.78,
  sfxVol: 0.85,
  bgmVol: 0.48,
  reducedMotion: false,
  battleSpeed: 1,
  fastReveal: false,
  skipUltCutscene: false,
  quality: 'auto',
};

function makeOwned(id: string, level = 1, shards = 0): OwnedDeity {
  return { id, level, xp: 0, stars: 1, shards, realm: 0, skillLv: 1 };
}

export function createFreshSave(slotIndex: number): SaveSlotData {
  // Generous balanced starter squad so players have real tactics from Battle 1
  // AND 4 free booster packs ready to rip immediately (2 Bronze, 1 Epic, 1 Primordial)!
  return {
    version: 1,
    slotIndex,
    updatedAt: Date.now(),
    playerName: `洪荒仙主·${slotIndex + 1}`,
    gold: 680,
    jade: 480,
    elixir: 260,
    spiritStone: 6,
    scroll: 6,
    freePacks: {
      bronze: 2,
      epic: 1,
      primordial: 1,
    },
    pityEpic: 0,
    pityLegend: 0,
    roster: {
      zhu_bajie: makeOwned('zhu_bajie', 2, 10),
      nezha: makeOwned('nezha', 2, 10),
      yang_jian: makeOwned('yang_jian', 2, 10),
      baize: makeOwned('baize', 2, 15),
    },
    // Front Row [0,1,2]: Bajie at Center Front (1), Nezha at Left Front (0)
    // Back Row [3,4,5]: Yang Jian at Left Back (3), Baize at Right Back (5)
    formation: ['nezha', 'zhu_bajie', null, 'yang_jian', null, 'baize'],
    clearedStages: [],
    claimedRewards: [],
    endlessFloor: 1,
    totalPulls: 0,
    totalBattles: 0,
    totalWins: 0,
    starterGranted: true,
  };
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
    // ignore quota/private mode errors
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
    const parsed = JSON.parse(raw) as SaveSlotData;
    if (!parsed || typeof parsed !== 'object' || !parsed.roster) return null;
    // Defensive defaults for schema forward-compatibility
    if (!Array.isArray(parsed.formation) || parsed.formation.length !== 6) {
      parsed.formation = [null, null, null, null, null, null];
    }
    if (!parsed.freePacks) parsed.freePacks = { bronze: 0, epic: 0, primordial: 0 };
    if (!Array.isArray(parsed.claimedRewards)) parsed.claimedRewards = [];
    if (!Array.isArray(parsed.clearedStages)) parsed.clearedStages = [];
    return parsed;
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
    if (tier.costGold > 0 && save.gold < tier.costGold) {
      return { ok: false, msg: `金币不足（需要 ${tier.costGold}）` };
    }
    if (tier.costJade > 0 && save.jade < tier.costJade) {
      return { ok: false, msg: `洪荒灵玉不足（需要 ${tier.costJade}）` };
    }
  }

  if (hasFree) {
    save.freePacks[tierId] -= 1;
  } else {
    save.gold -= tier.costGold;
    save.jade -= tier.costJade;
  }

  const ownedSet = new Set(Object.keys(save.roster));
  const { pulls, nextPityEpic, nextPityLegend } = rollPackCards(
    tierId,
    save.pityEpic,
    save.pityLegend,
    ownedSet,
    rng,
  );
  save.pityEpic = nextPityEpic;
  save.pityLegend = nextPityLegend;
  save.totalPulls += pulls.length;

  for (const p of pulls) {
    if (p.isNew || !save.roster[p.deityId]) {
      save.roster[p.deityId] = makeOwned(p.deityId, 1, 0);
      // Auto-slot into formation if fewer than 5 deployed!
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

export interface ClaimedRewardSummary {
  gold: number;
  jade: number;
  elixir: number;
  spiritStone: number;
  scroll: number;
  firstClear: boolean;
  bonusPack?: 'bronze' | 'epic' | 'primordial';
  leveledUpIds?: string[];
  alreadyClaimed?: boolean;
}

/**
 * Idempotent battle victory reward claimer:
 * keyed by unique `battleToken` so rapid double-clicks or refresh never double-grant!
 */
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
      firstClear: false,
      alreadyClaimed: true,
    };
  }
  save.claimedRewards.push(battleToken);
  // Keep reward token ledger bounded to last 120 battles
  if (save.claimedRewards.length > 120) {
    save.claimedRewards.splice(0, save.claimedRewards.length - 120);
  }

  const isFirst = !save.clearedStages.includes(stage.id);
  if (isFirst) {
    save.clearedStages.push(stage.id);
  }
  if (stage.id.startsWith('endless-')) {
    const fl = Number(stage.id.replace('endless-', '')) || 1;
    if (fl >= save.endlessFloor) save.endlessFloor = fl + 1;
  }

  const gold = stage.rewards.gold;
  const jade = stage.rewards.jade + (isFirst ? stage.rewards.firstClearJade : 0);
  const elixir = stage.rewards.elixir;
  const spiritStone = stage.rewards.spiritStone;
  const scroll = stage.rewards.scroll;
  const bonusPack = isFirst ? stage.rewards.firstClearPack : undefined;

  save.gold += gold;
  save.jade += jade;
  save.elixir += elixir;
  save.spiritStone += spiritStone;
  save.scroll += scroll;
  if (bonusPack) {
    save.freePacks[bonusPack] = (save.freePacks[bonusPack] || 0) + 1;
  }
  save.totalWins += 1;

  // Deployed deities also gain bonus combat XP (auto level up if under realm cap!)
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
  return { gold, jade, elixir, spiritStone, scroll, firstClear: isFirst, bonusPack, leveledUpIds };
}
