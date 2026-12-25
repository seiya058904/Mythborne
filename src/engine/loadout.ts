import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from './limits';
import { DEITIES } from '../data/deities';
import { SECRET_SCROLLS } from '../data/scrolls';
import { TREASURES } from '../data/treasures';
import type { SaveSlotData } from '../types';

export type Collection = 'deity' | 'treasure' | 'scroll';
export const slotNames = {
  deity: ['前左', '前中', '前右', '后左', '后中', '后右'],
  treasure: ['灵宝一', '灵宝二', '灵宝三', '灵宝四'],
  scroll: ['秘卷一', '秘卷二', '秘卷三', '秘卷四'],
};

export function slotsOf(s: SaveSlotData, kind: Collection): Array<string | null> {
  const list = kind === 'deity' ? s.formation : kind === 'treasure' ? s.equippedTreasures : s.deckScrolls;
  const length = kind === 'deity' ? MAX_HEROES : kind === 'treasure' ? MAX_RELICS : MAX_SCROLLS;
  return list.length === length ? list : Array.from({ length }, (_, i) => list[i] ?? null);
}

export function hasCard(s: SaveSlotData, kind: Collection, id: string) {
  if (kind === 'deity') return !!DEITIES[id]?.playable && Object.hasOwn(s.roster, id);
  if (kind === 'treasure') return Object.hasOwn(TREASURES, id) && Object.hasOwn(s.treasures, id);
  return Object.hasOwn(SECRET_SCROLLS, id) && s.unlockedScrolls.includes(id);
}

type Placement = 'add' | 'replace' | 'move' | 'swap' | 'remove';
export type Proposal = { ok: false; reason: string } |
  { ok: true; draft: SaveSlotData; action: Placement; source: number; destination: number };

/** A picker has exactly one pending edit. Inspecting a candidate never edits a save or a preset. */
export function propose(s: SaveSlotData, kind: Collection, slot: number, id: string | null): Proposal {
  const list = slotsOf(s, kind).slice();
  if (!Number.isInteger(slot) || slot < 0 || slot >= list.length) return { ok: false, reason: '请选择位置' };
  if (id !== null && !hasCard(s, kind, id)) return { ok: false, reason: '尚未解锁' };
  const old = list[slot];
  if (old === id) return { ok: false, reason: id === null ? '此处已空' : '当前已选用' };
  const source = id === null ? -1 : list.indexOf(id);
  if (source >= 0) list[source] = old;
  list[slot] = id;
  const draft = { ...s };
  if (kind === 'deity') draft.formation = list;
  else if (kind === 'treasure') draft.equippedTreasures = list as SaveSlotData['equippedTreasures'];
  else draft.deckScrolls = list.filter((v): v is string => !!v);
  // Empty scroll slots form a compact queue in V2 saves. Report the actual destination.
  const destination = id === null ? slot : slotsOf(draft, kind).indexOf(id);
  if (source >= 0 && destination === source) return { ok: false, reason: '已在牌库中' };
  return {
    ok: true, draft, source, destination,
    action: !id ? 'remove' : source >= 0 ? (old ? 'swap' : 'move') : old ? 'replace' : 'add',
  };
}

type Lineup = Pick<SaveSlotData, 'formation' | 'equippedTreasures' | 'deckScrolls'>;
const lineupHistory = new WeakMap<SaveSlotData, Lineup[]>();

/** Only the three configuration arrays are reversible. Levels, rewards and presets stay live. */
export function applyLineup(save: SaveSlotData, next: Lineup) {
  const stack = lineupHistory.get(save) ?? [];
  const { formation, equippedTreasures, deckScrolls } = save;
  if (formation === next.formation && equippedTreasures === next.equippedTreasures && deckScrolls === next.deckScrolls) return;
  stack.push({ formation:[...formation], equippedTreasures:[...equippedTreasures], deckScrolls:[...deckScrolls] });
  if (stack.length > 12) stack.shift();
  lineupHistory.set(save, stack);
  save.formation = next.formation;
  save.equippedTreasures = next.equippedTreasures;
  save.deckScrolls = next.deckScrolls;
}

export function canUndoLineup(save: SaveSlotData) {
  return !!lineupHistory.get(save)?.length;
}

export function undoLineup(save: SaveSlotData) {
  const previous = lineupHistory.get(save)?.pop();
  if (!previous) return false;
  Object.assign(save, previous);
  return true;
}
