import { applyLineup } from './loadout';
import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from './limits';
import { duplicateGrowth, HERO_PITY, ORIGIN_LIMIT, PACK_TIERS, rollPackCards, type PullOutcome } from '../data/packs';
import { DEITIES } from '../data/deities';
import { SECRET_SCROLLS, STARTER_SCROLL_IDS } from '../data/scrolls';
import { rollTreasurePack, TREASURE_PACK_TIERS, TREASURES, type TreasurePullOutcome } from '../data/treasures';
import { stagePrizes } from './campaignPlan';
import { applyGrowthRank } from './progression';
import type { OwnedDeity, OwnedTreasure, SaveSlotData, SettingsData, SquadPreset, StageDef } from '../types';

const SAVE_PREFIX = 'mythborne_save_v1_slot_';
const SAVE_VERSION = 5;
const SUPPORTED_VERSIONS = [1, 2, 3, 4, SAVE_VERSION];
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
  autoPlayCards: true,
};

function makeOwned(id: string, level = 1): OwnedDeity {
  const owned = { id, level, stars: 1, realm: 0, skillLv: 1 };
  applyGrowthRank(owned);
  return owned;
}

function makeOwnedTreasure(id: string, level = 1): OwnedTreasure {
  const owned = { id, level, refine: 1 };
  applyGrowthRank(owned);
  return owned;
}

export function createFreshSave(slotIndex: number): SaveSlotData {
  // Generous tactical starter squad (5 playable heroes covering all 3 paths + iconic showcase cast!)
  // plus 3 starter treasures (1-1-1 Tri-Path Resonance immediately playable!) and 6 starter scrolls!
  return {
    version: SAVE_VERSION,
    slotIndex,
    updatedAt: Date.now(),
    playerName: `洪荒仙主·${slotIndex + 1}`,
    gold: 1800,
    daoSource: 0,
    jade: 620,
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
    originProgress: 0,
    treasurePitySupreme: 0,
    treasurePityChaos: 0,
    roster: {
      zhu_bajie: makeOwned('zhu_bajie', 2),
      nezha: makeOwned('nezha', 2),
      yang_jian: makeOwned('yang_jian', 2),
      baize: makeOwned('baize', 2),
      yunxiao: makeOwned('yunxiao', 2),
    },
    // Front Row [0,1,2]: Nezha(0), Bajie(1) | Back Row [3,4,5]: Yang Jian(3), Yunxiao(4), Baize(5)
    formation: ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'],
    treasures: {
      fantian_yin: makeOwnedTreasure('fantian_yin', 1),         // 后天·武道
      dinghai_pearls: makeOwnedTreasure('dinghai_pearls', 1),   // 先天·仙法
      merit_golden_lotus: makeOwnedTreasure('merit_golden_lotus', 1), // 先天至宝·玄道·功德
    },
    equippedTreasures: ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus', null],
    unlockedScrolls: [...STARTER_SCROLL_IDS],
    deckScrolls: ['art_spirit_breath', 'art_shift_formation', 'array_bagua', 'guard_dinghai'],
    presets: [
      {
        id: 'preset_1',
        name: '三才混元阵',
        formation: ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'],
        treasures: ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus', null],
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

type ProfileInput = Partial<SaveSlotData> & Partial<Record<'elixir' | 'spiritStone' | 'scroll' | 'essence', number>>;
export interface MigrationReceipt { fromVersion: 1 | 2; converted: number; total: number }
const conversions = new WeakMap<SaveSlotData, MigrationReceipt>();
const legacySource = new WeakMap<SaveSlotData, string>();
const v4Source = new WeakMap<SaveSlotData, string>();
const replacements = new WeakMap<SaveSlotData, string>();

export function firstSource(id:string) {
  if (id==='4-3') return 1;
  if (id==='5-3') return 2;
  const floor=/^endless-([1-9]\d*)$/.exec(id);
  return floor && Number(floor[1])%3===0 ? 1 : 0;
}
export const sourceChance={bronze:.01,epic:.04,primordial:.1};

const v3Source = new WeakMap<SaveSlotData, string>();

export function migrationReceipt(save: SaveSlotData): MigrationReceipt | null {
  return conversions.get(save) ?? null;
}

function count(value: unknown, fallback = 0, max = Number.MAX_SAFE_INTEGER): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(0, Math.floor(value))) : fallback;
}

function ids(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : [];
}

function slots(input: unknown, length: number, inventory: object): Array<string | null> {
  const seen = new Set<string>();
  return Array.from({ length }, (_, i) => {
    const id = Array.isArray(input) && input[i];
    if (typeof id !== 'string' || !Object.hasOwn(inventory, id) || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
}

export function migrateSaveSlot(raw: ProfileInput): SaveSlotData {
  const version = raw.version ?? 1;
  if (!SUPPORTED_VERSIONS.includes(version)) throw new Error('无法读取此版本的存档');
  const slotIdx = raw.slotIndex === 1 || raw.slotIndex === 2 ? raw.slotIndex : 0;
  const fresh = createFreshSave(slotIdx);
  const { elixir, spiritStone, scroll, essence, ...base } = raw;
  const migrated: SaveSlotData = {
    ...fresh,
    ...base,
    version: SAVE_VERSION,
    slotIndex: slotIdx,
  };

  migrated.playerName = typeof raw.playerName === 'string' ? raw.playerName.slice(0, 48) : fresh.playerName;
  for (const k of ['gold', 'jade', 'totalPulls', 'totalTreasurePulls',
    'pityEpic', 'pityLegend', 'treasurePitySupreme', 'treasurePityChaos', 'totalWins', 'totalBattles', 'updatedAt'] as const) {
    migrated[k] = count(migrated[k], fresh[k]);
  }
  migrated.endlessFloor = Math.max(1, count(migrated.endlessFloor, 1));
  // All profiles keep their card counts on the same current thresholds.
  // Lifetime totals cannot reconstruct a pack-price based guarantee.
  migrated.originProgress = count(raw.originProgress, 0, ORIGIN_LIMIT);
  migrated.pityEpic = Math.min(migrated.pityEpic, HERO_PITY.gold - 1);
  migrated.pityLegend = Math.min(migrated.pityLegend, HERO_PITY.red - 1);
  migrated.freePacks = {
    bronze: count(migrated.freePacks?.bronze), epic: count(migrated.freePacks?.epic),
    primordial: count(migrated.freePacks?.primordial),
  };
  migrated.freeTreasurePacks = {
    postnatal: count(migrated.freeTreasurePacks?.postnatal), innate: count(migrated.freeTreasurePacks?.innate),
    chaos_vault: count(migrated.freeTreasurePacks?.chaos_vault),
  };
  // Convert each old asset once. No shadow material balances survive the version change.
  let converted = count(elixir) + count(spiritStone) * 20 + count(scroll) * 15 + count(essence);
  migrated.roster = {};
  for (const [id, v] of Object.entries(raw.roster ?? fresh.roster)) {
    if (!v || typeof v !== 'object' || !DEITIES[id]?.playable) continue;
    converted += count(v.xp) + duplicateGrowth(count(v.shards));
    migrated.roster[id] = { id, level: Math.max(1, count(v.level, 1, 50)),
      realm: count(v.realm, 0, 4), stars: Math.max(1, count(v.stars, 1, 5)),
      skillLv: Math.max(1, count(v.skillLv, 1, 5)), ...(v.awakened === true ? { awakened: true } : {}) };
    applyGrowthRank(migrated.roster[id]);
  }
  migrated.treasures = {};
  for (const [id, v] of Object.entries(raw.treasures ?? fresh.treasures)) {
    if (!v || typeof v !== 'object' || !Object.hasOwn(TREASURES, id)) continue;
    converted += duplicateGrowth(count(v.shards));
    migrated.treasures[id] = { id, level: Math.max(1, count(v.level, 1, 20)),
      refine: Math.max(1, count(v.refine, 1, 5)) };
    applyGrowthRank(migrated.treasures[id]);
  }
  if (version < 3) {
    const total = migrated.gold + converted;
    if (!Number.isSafeInteger(total)) throw new Error('存档资源数量异常');
    migrated.gold = total;
    conversions.set(migrated, { fromVersion: version === 2 ? 2 : 1, converted, total });
  }
  migrated.formation = slots(migrated.formation, MAX_HEROES, migrated.roster);
  migrated.equippedTreasures = slots(migrated.equippedTreasures, MAX_RELICS, migrated.treasures) as SquadPreset['treasures'];
  migrated.claimedRewards = ids(raw.claimedRewards);
  migrated.clearedStages = ids(raw.clearedStages);
  migrated.daoSource=version<5 ? [...new Set(migrated.clearedStages)].reduce((n,id)=>n+firstSource(id),0)
    : count(raw.daoSource);
  migrated.unlockedScrolls = ids(migrated.unlockedScrolls).filter(id => Object.hasOwn(SECRET_SCROLLS, id));
  const isLegacyMigration = version < 3 || !Array.isArray(raw.unlockedScrolls);
  if (migrated.unlockedScrolls.length === 0) {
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
  const deck = (v: unknown) => ids(v).filter(id => migrated.unlockedScrolls.includes(id)).slice(0, MAX_SCROLLS);
  // Empty is a legal, deliberately smaller deck. Missing is a legacy save.
  migrated.deckScrolls = deck(raw.deckScrolls ?? fresh.deckScrolls);
  if (Array.isArray(raw.presets)) {
    const used = new Set<string>();
    migrated.presets = raw.presets.flatMap((p, i) => {
      if (!p || typeof p.name !== 'string' || !Array.isArray(p.formation)) return [];
      let id = typeof p.id === 'string' && /^[a-z0-9_-]+$/i.test(p.id) ? p.id : `preset_${i}`;
      while (used.has(id)) id += '_';
      used.add(id);
      return [{ id, name: p.name.slice(0, 32), formation: slots(p.formation, MAX_HEROES, migrated.roster),
        treasures: slots(p.treasures, MAX_RELICS, migrated.treasures) as SquadPreset['treasures'], deckScrolls: deck(p.deckScrolls) }];
    });
  } else {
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
  return migrated;
}

export function loadSettings(): SettingsData {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const result = { ...DEFAULT_SETTINGS };
    for (const key of ['muted', 'skipUltCutscene', 'reducedMotion', 'fastReveal', 'autoPlayCards'] as const) {
      if (typeof parsed[key] === 'boolean') result[key] = parsed[key];
    }
    for (const key of ['masterVol', 'sfxVol', 'bgmVol'] as const) {
      if (Number.isFinite(parsed[key])) result[key] = Math.min(1, Math.max(0, parsed[key]));
    }
    if ([1, 2, 3].includes(parsed.battleSpeed)) result.battleSpeed = parsed.battleSpeed;
    if (['auto', 'high', 'medium', 'low'].includes(parsed.quality)) result.quality = parsed.quality;
    return result;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function persistSettings(s: SettingsData): boolean {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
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

export function setActiveSlotIndex(idx: number): boolean {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(Math.max(0, Math.min(2, idx))));
    return true;
  } catch {
    return false;
  }
}

// An empty slot, a corrupt record and a different live tab must never be
// interchangeable. Keep the original revision on the object that read it,
// not on the slot index (listing slots must not bless a stale writer).
const revisions = new WeakMap<SaveSlotData, string | null>();
const issues = new Map<number, 'unavailable' | 'invalid' | 'newer' | 'changed'>();
const hasValidProfile = (data: Partial<SaveSlotData>) => data && typeof data.roster === 'object' &&
  !!data.roster && !Array.isArray(data.roster) && (!data.treasures || (typeof data.treasures==='object' && !Array.isArray(data.treasures)));
function decodeProfile(data: Partial<SaveSlotData>, slotIndex:number) {
  if (!hasValidProfile(data)) throw new Error('无法识别此存档');
  if (data.version!=null && !SUPPORTED_VERSIONS.includes(data.version)) throw new Error('无法读取更高版本的存档');
  if (data.version===5 && (!Number.isSafeInteger(data.daoSource) || (data.daoSource??-1)<0)) throw new Error('道源数量异常，请核对备份');
  if (data.presets && (!Array.isArray(data.presets) || data.presets.length>100)) throw new Error('预设数据异常');
  const migrated=migrateSaveSlot({ ...data, slotIndex });
  if (!Object.keys(migrated.roster).length || Object.keys(data.roster!).length!==Object.keys(migrated.roster).length ||
      (data.treasures && Object.keys(data.treasures).length!==Object.keys(migrated.treasures).length))
    throw new Error('神将或灵宝信息不完整');
  return migrated;
}

/** A preview may only replace the exact revision displayed to the player. */
export function previewBackup(text: string, slotIndex:number, expected: SaveSlotData|null): SaveSlotData {
  if (![0,1,2].includes(slotIndex) || (expected && expected.slotIndex!==slotIndex)) throw new Error('存档位置已变化');
  if (text.length>2_000_000) throw new Error('备份文件过大');
  let data: Partial<SaveSlotData>;
  try { data=JSON.parse(text.replace(/^\uFEFF/,'')); }
  catch { throw new Error('文件格式错误，请选择封神录备份'); }
  const copy=decodeProfile(data,slotIndex);
  revisions.set(copy,expected ? revisions.get(expected)??null : null);
  // An occupied V1/V2 destination is the only copy the player may have.
  // Prioritize those original bytes over the separately supplied file.
  const localSource = expected && legacySource.get(expected);
  if (localSource) legacySource.set(copy, localSource);
  else if (conversions.has(copy)) legacySource.set(copy, text);
  const localV3 = expected && v3Source.get(expected);
  if (localV3) v3Source.set(copy, localV3);
  else if (data.version === 3) v3Source.set(copy, text);
  const previous=expected && revisions.get(expected);
  if(previous) replacements.set(copy,previous);
  const localV4=expected && v4Source.get(expected);
  if(localV4)v4Source.set(copy,localV4);
  else if(data.version===4)v4Source.set(copy,text);
  return copy;
}

export function previousSlot(index:number){
  try{return localStorage.getItem(SAVE_PREFIX+index+'_previous');}catch{return null;}
}
export function slotBackupText(slotIndex: number) {
  try { return localStorage.getItem(`${SAVE_PREFIX}${slotIndex}`); }
  catch { return null; }
}

// A slot can hold several unrelated campaigns over its lifetime. Never
// replace a previous original when the slot is reused or a write is retried.
function migrationCopies(key: string): string[] {
  const copies: string[] = [];
  for (;;) {
    const text = localStorage.getItem(copies.length ? key+'_'+copies.length : key);
    if (text === null) return copies;
    copies.push(text);
  }
}

export function originalSlots(index: number, before: 3 | 4 | 5): string[] {
  try { return migrationCopies(`${SAVE_PREFIX}${index}_before_v${before}`); }
  catch { return []; }
}
export function legacySlotBackupText(index: number) {
  return originalSlots(index,3).at(-1) ?? null;
}
export function preV4SlotBackupText(index: number) {
  return originalSlots(index,4).at(-1) ?? null;
}
export function slotIssue(index: number): string | undefined {
  switch (issues.get(index)) {
    case 'unavailable': return '本地存储不可用，本次进度仅保留在当前页面。';
    case 'newer': return '存档来自更高版本，已保护原档。请切换存档。';
    case 'invalid': return '存档异常，已保护原档。请切换存档。';
    case 'changed': return '其他页面已更新存档，本页暂停保存。请重新载入。';
  }
}

export function loadSlot(slotIndex: number): SaveSlotData | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(`${SAVE_PREFIX}${slotIndex}`);
  } catch {
    issues.set(slotIndex, 'unavailable');
    return null;
  }
  if (raw == null) { issues.delete(slotIndex); return null; }
  try {
    const data = JSON.parse(raw) as Partial<SaveSlotData>;
    if (!hasValidProfile(data)) throw new Error();
    if (data.version != null && !SUPPORTED_VERSIONS.includes(data.version)) {
      issues.set(slotIndex, 'newer');
      return null;
    }
    const migrated = decodeProfile(data,slotIndex);
    revisions.set(migrated, raw);
    if (conversions.has(migrated)) legacySource.set(migrated, raw);
    if (data.version === 3) v3Source.set(migrated, raw);
    if (data.version === 4) v4Source.set(migrated, raw);
    if (issues.get(slotIndex) !== 'changed') issues.delete(slotIndex);
    return migrated;
  } catch {
    issues.set(slotIndex, 'invalid');
    return null;
  }
}

// A failed overwrite must not sacrifice the previous recovery point either.
// Both ordinary Storage mutations are atomic individually. Roll back only
// the backup that this operation wrote, never another tab's newer bytes.
function replaceProfile(key:string, before:string, write:()=>void) {
  const backup=key+'_previous';
  const prior=localStorage.getItem(backup);
  localStorage.setItem(backup,before);
  if(localStorage.getItem(backup)!==before) throw new Error('无法备份');
  try {
    if(localStorage.getItem(key)!==before) throw new Error('存档已变化');
    write();
  } catch (err) {
    if(localStorage.getItem(backup)===before) {
      if(prior==null)localStorage.removeItem(backup);
      else localStorage.setItem(backup,prior);
    }
    throw err;
  }
}

export function saveSlot(data: SaveSlotData): boolean {
  const idx = data.slotIndex;
  const key = `${SAVE_PREFIX}${idx}`;
  if (![0, 1, 2].includes(idx) || data.version !== SAVE_VERSION) return false;
  try {
    const previous = localStorage.getItem(key);
    if (previous !== (revisions.get(data) ?? null)) {
      if (!issues.has(idx) || issues.get(idx) === 'unavailable') issues.set(idx, 'changed');
      return false;
    }
    // Require a readable, byte-for-byte backup before replacing an old record.
    // A failed/quota-limited backup leaves the old primary completely intact.
    for (const [suffix, source] of [['_before_v3', legacySource], ['_before_v4', v3Source], ['_before_v5', v4Source]] as const) {
      const original = source.get(data);
      if (!original) continue;
      const copies = migrationCopies(key + suffix);
      if (copies.at(-1) === original) continue;
      const backupKey = key + suffix + (copies.length ? '_'+copies.length : '');
      localStorage.setItem(backupKey, original);
      if (localStorage.getItem(backupKey) !== original) throw new Error('无法保存旧存档');
    }
    const replacing=replacements.get(data);
    const updatedAt = Date.now();
    const raw = JSON.stringify({ ...data, updatedAt });
    const write=()=>localStorage.setItem(key,raw);
    if(replacing)replaceProfile(key,replacing,write);
    else write();
    data.updatedAt = updatedAt;
    revisions.set(data, raw);
    legacySource.delete(data);
    v3Source.delete(data);
    v4Source.delete(data);
    replacements.delete(data);
    issues.delete(idx);
    return true;
  } catch {
    issues.set(idx, 'unavailable');
    return false;
  }
}

export function deleteSlot(slotIndex: number, expected?: SaveSlotData): boolean {
  try {
    if (expected && (expected.slotIndex!==slotIndex || localStorage.getItem(`${SAVE_PREFIX}${slotIndex}`)!==(revisions.get(expected)??null))) {
      issues.set(slotIndex,'changed');
      return false;
    }
    const key=SAVE_PREFIX+slotIndex;
    const raw=expected && revisions.get(expected);
    if(raw)replaceProfile(key,raw,()=>localStorage.removeItem(key));
    else localStorage.removeItem(key);
    issues.delete(slotIndex);
    return true;
  } catch {
    issues.set(slotIndex, 'unavailable');
    return false;
  }
}

export function loadOrCreateSlot(slotIndex: number): SaveSlotData {
  const existing = loadSlot(slotIndex);
  if (existing) {
    issues.delete(slotIndex);
    if (conversions.has(existing) || v3Source.has(existing) || v4Source.has(existing)) saveSlot(existing);
    return existing;
  }
  const fresh = createFreshSave(slotIndex);
  if (!issues.has(slotIndex)) saveSlot(fresh);
  return fresh;
}

export function listAllSlots(): Array<SaveSlotData | null> {
  return [0,1,2].map(index => {
    // Reading disk for a preview does not make a failed write durable.
    const pending = issues.get(index);
    const slot = loadSlot(index);
    if (!issues.has(index) && (pending === 'unavailable' || pending === 'changed')) {
      issues.set(index, pending);
    }
    return slot;
  });
}

// A storage outage still allows a page-only session. A revision conflict
// must leave this action unspent, without discarding earlier unsaved progress.
function persistDraw(save: SaveSlotData, before: SaveSlotData) {
  if (saveSlot(save)) return { ok: true };
  if (issues.get(save.slotIndex) === 'unavailable') {
    return { ok: true, msg: '本次所得仅留在当前页面，请及时导出存档。' };
  }
  Object.assign(save, before);
  return { ok: false, msg: slotIssue(save.slotIndex) ?? '无法保存，本次未扣费。' };
}

export function openBoosterPack(
  save: SaveSlotData,
  tierId: 'bronze' | 'epic' | 'primordial',
  rng?: () => number,
): { ok: boolean; msg?: string; source?: number; pulls?: PullOutcome[] } {
  const tier = PACK_TIERS[tierId];
  const hasFree = (save.freePacks[tierId] || 0) > 0;
  if (!hasFree && (!Number.isSafeInteger(save.jade) || save.jade < tier.costJade))
    return { ok: false, msg: `灵玉不足（需要 ${tier.costJade}）` };

  const ownedSet = new Set(Object.keys(save.roster));
  const { pulls, nextPityEpic, nextPityLegend, nextOriginProgress } =
    rollPackCards(tierId, save.pityEpic, save.pityLegend, ownedSet, rng, save);
  const source=Number((rng??Math.random)()<sourceChance[tierId]);
  const before = { ...save };
  save.freePacks = { ...save.freePacks };
  save.roster = { ...save.roster };
  if (hasFree) save.freePacks[tierId] -= 1;
  else save.jade -= tier.costJade;
  save.pityEpic = nextPityEpic;
  save.pityLegend = nextPityLegend;
  save.originProgress = nextOriginProgress;
  save.totalPulls += pulls.length;
  save.daoSource+=source;

  for (const p of pulls) {
    if (p.isNew) save.roster[p.deityId] = makeOwned(p.deityId);
    save.gold += p.growthGained;
  }
  const result = persistDraw(save, before);
  return result.ok ? { ...result, pulls, source } : result;
}

export function openTreasureVault(
  save: SaveSlotData,
  tierId: 'postnatal' | 'innate' | 'chaos_vault',
  rng?: () => number,
): { ok: boolean; msg?: string; pulls?: TreasurePullOutcome[] } {
  const tier = TREASURE_PACK_TIERS[tierId];
  const hasFree = (save.freeTreasurePacks[tierId] || 0) > 0;
  if (!hasFree && (!Number.isSafeInteger(save.jade) || save.jade < tier.costJade))
    return { ok: false, msg: `灵玉不足（需要 ${tier.costJade}）` };

  const ownedSet = new Set(Object.keys(save.treasures));
  const { pulls, nextPitySupreme, nextPityChaos } = rollTreasurePack(
    tierId,
    save.treasurePitySupreme,
    save.treasurePityChaos,
    ownedSet,
    rng,
  );
  const before = { ...save };
  save.freeTreasurePacks = { ...save.freeTreasurePacks };
  save.treasures = { ...save.treasures };
  if (hasFree) save.freeTreasurePacks[tierId] -= 1;
  else save.jade -= tier.costJade;
  save.treasurePitySupreme = nextPitySupreme;
  save.treasurePityChaos = nextPityChaos;
  save.totalTreasurePulls += pulls.length;

  for (const p of pulls) {
    if (p.isNew) save.treasures[p.treasureId] = makeOwnedTreasure(p.treasureId);
    save.gold += p.growthGained;
  }
  const result = persistDraw(save, before);
  return result.ok ? { ...result, pulls } : result;
}

export function saveCurrentAsPreset(save: SaveSlotData, name: string, presetId?: string): SquadPreset | null {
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
  if (presetId || save.presets.length >= 5) return null;
  const seed = Date.now();
  let suffix = 0;
  while (save.presets.some(p=>p.id===`preset_${seed + suffix}`)) suffix++;
  const next: SquadPreset = {
    id: `preset_${seed + suffix}`,
    name: cleanName,
    formation: [...save.formation],
    treasures: [...save.equippedTreasures],
    deckScrolls: [...save.deckScrolls],
  };
  save.presets.push(next);
  saveSlot(save);
  return next;
}

export function applyPreset(save: SaveSlotData, presetId: string): boolean {
  const p = save.presets.find((x) => x.id === presetId);
  if (!p) return false;
  applyLineup(save, {
    formation: slots(p.formation, MAX_HEROES, save.roster),
    equippedTreasures: slots(p.treasures, MAX_RELICS, save.treasures) as SquadPreset['treasures'],
    deckScrolls: ids(p.deckScrolls).filter((sid) => save.unlockedScrolls.includes(sid)).slice(0, MAX_SCROLLS),
  });
  saveSlot(save);
  return true;
}

export interface ClaimedRewardSummary {
  gold: number;
  jade: number;
  source?: number;
  firstClear: boolean;
  bonusPack?: 'bronze' | 'epic' | 'primordial';
  bonusTreasurePack?: 'postnatal' | 'innate' | 'chaos_vault';
  companion?: string;
  duplicate?: number;
  unlockedScrollNames?: string[];
  unlockedScrollIds?: string[];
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
      firstClear: false,
      alreadyClaimed: true,
    };
  }
  save.claimedRewards.push(battleToken);
  if (save.claimedRewards.length > 120) save.claimedRewards.splice(0, save.claimedRewards.length - 120);

  const { gold, jade, bonusPack, bonusTreasurePack,
    firstClear: isFirst, companion, duplicate, unlocks } = stagePrizes(save, stage);
  const source=isFirst?firstSource(stage.id):0;
  save.daoSource+=source;
  if (isFirst) save.clearedStages.push(stage.id);
  if (companion && !duplicate) save.roster[companion] = makeOwned(companion);
  if (stage.id.startsWith('endless-')) {
    const fl = Number(stage.id.replace('endless-', '')) || 1;
    if (fl >= save.endlessFloor) save.endlessFloor = fl + 1;
  }

  save.gold += gold;
  save.jade += jade;
  if (bonusPack) save.freePacks[bonusPack] = (save.freePacks[bonusPack] || 0) + 1;
  if (bonusTreasurePack) save.freeTreasurePacks[bonusTreasurePack] = (save.freeTreasurePacks[bonusTreasurePack] || 0) + 1;
  save.totalWins += 1;

  const unlockedScrollNames = unlocks.map(v=>v.name);
  const unlockedScrollIds = unlocks.map(v=>v.id);
  save.unlockedScrolls.push(...unlockedScrollIds);

  saveSlot(save);
  return { gold, jade, source, firstClear: isFirst, companion, duplicate, bonusPack, bonusTreasurePack, unlockedScrollNames, unlockedScrollIds };
}
