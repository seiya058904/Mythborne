import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  claimBattleVictory, createFreshSave, deleteSlot, listAllSlots, loadOrCreateSlot, loadSettings, loadSlot,
  migrateSaveSlot, openBoosterPack, openTreasureVault, persistSettings, saveSlot, slotIssue,
  previewBackup, slotBackupText,
} from '../saveManager';

import { CAMPAIGN_STAGES } from '../../data/campaign';

const key = 'mythborne_save_v1_slot_0';
let db: Map<string, string>;

beforeEach(() => {
  db = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => db.get(k) ?? null,
    setItem: (k: string, v: string) => db.set(k, v),
    removeItem: (k: string) => db.delete(k),
  });
  deleteSlot(0);
});
afterEach(() => vi.unstubAllGlobals());

describe('Local slots', () => {
  it('defaults to smart planning but keeps a previous explicit manual setting', () => {
    expect(loadSettings().autoPlayCards).toBe(true);
    persistSettings({ ...loadSettings(), autoPlayCards: false, masterVol: -8 });
    expect(loadSettings()).toMatchObject({ autoPlayCards: false, masterVol: 0 });
  });

  it('preserves a deliberately empty scroll deck and empty equipment slots across free pulls and reload', () => {
    const s = loadOrCreateSlot(0);
    s.formation[0] = null;
    s.equippedTreasures[2] = null;
    s.deckScrolls = [];
    openBoosterPack(s, 'epic', () => 0.3);
    openTreasureVault(s, 'chaos_vault', () => 0.32);
    const roundTrip = loadSlot(0)!;
    expect(roundTrip).toEqual(s);
    expect(roundTrip.formation[0]).toBeNull();
    expect(roundTrip.equippedTreasures[2]).toBeNull();
    expect(roundTrip.deckScrolls).toEqual([]);
  });

  it.each(['{', 'null', '{"roster":{}}', '{"roster":{"unknown":{}}}', '{"version":3,"roster":{"nezha":{}}}'])(
    'protects unreadable and future records when opening or saving (%s)', raw => {
      db.set(key, raw);
      const fallback = loadOrCreateSlot(0);
      expect(slotIssue(0)).toBeTruthy();
      expect(saveSlot(fallback)).toBe(false);
      expect(db.get(key)).toBe(raw);
    },
  );

  it('keeps each revision separate even after opening the slot menu', () => {
    const tabA = loadOrCreateSlot(0);
    const tabB = loadOrCreateSlot(0);
    tabA.gold += 999;
    expect(saveSlot(tabA)).toBe(true);
    listAllSlots();
    expect(saveSlot(tabB)).toBe(false);
    expect(slotIssue(0)).toContain('暂停保存');
    expect(loadOrCreateSlot(0).gold).toBe(tabA.gold);
    expect(slotIssue(0)).toBeUndefined();
  });

  it('repairs duplicate and unowned assignments without changing owned progress', () => {
    const old = createFreshSave(0);
    old.formation = ['nezha', 'nezha', 'missing', 'baize'];
    old.equippedTreasures = ['chaos_bell', 'fantian_yin', 'fantian_yin'];
    old.deckScrolls = ['art_shift_formation', 'art_shift_formation', 'missing', 'art_golden_elixir'];
    old.presets[0].formation = [...old.formation];
    const migrated = migrateSaveSlot(old);
    expect(migrated.formation).toEqual(['nezha', null, null, 'baize', null, null]);
    expect(migrated.presets[0].formation).toEqual(migrated.formation);
    expect(migrated.equippedTreasures).toEqual([null, 'fantian_yin', null]);
    expect(migrated.roster).toEqual(old.roster);
    expect(migrated.deckScrolls).toEqual(['art_shift_formation']);
  });

  it('warns when persistence fails and allows a retry after storage recovers', () => {
    const live = loadOrCreateSlot(0);
    const failure = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('full'); });
    live.gold++;
    expect(saveSlot(live)).toBe(false);
    expect(slotIssue(0)).toBeTruthy();
    failure.mockRestore();
    expect(saveSlot(live)).toBe(true);
    expect(slotIssue(0)).toBeUndefined();
  });
});

describe('战利品', () => {
  it('reports XP only for eligible deployed heroes and never pays twice on a repeated token after reload', () => {
    const s = loadOrCreateSlot(0);
    const ids = s.formation.filter((id):id is string=>!!id);
    const [capped,ready] = ids;
    s.roster[capped].level = 10;
    s.roster[ready].level = 1;
    s.roster[ready].xp = 94;
    const st = CAMPAIGN_STAGES[0];
    const receipt = claimBattleVictory(s,st,'victory-1');
    const xp = Math.round(st.rewards.elixir*.85);
    expect(receipt.firstClear).toBe(true);
    expect(receipt.experience).toEqual(Object.fromEntries(ids.slice(1).map(id=>[id,xp])));
    expect(receipt.leveledUpIds).toEqual([ready]);
    expect(s.roster[ready]).toMatchObject({level:2,xp:xp-1});
    expect(s.roster[capped]).toMatchObject({level:10,xp:0});
    const again=loadSlot(0)!;
    expect(claimBattleVictory(again,st,'victory-1')).toMatchObject({gold:0,jade:0,alreadyClaimed:true});
    expect(again).toEqual(s);
    expect(claimBattleVictory(again,st,'victory-2')).toMatchObject({firstClear:false,jade:st.rewards.jade});
    expect(loadSlot(0)!.totalWins).toBe(2);
  });
});

describe('存档备份', () => {
  it('restores to a chosen empty destination only on confirm and retains an intentionally empty deck', () => {
    const source=loadOrCreateSlot(0);
    source.deckScrolls=[];
    source.formation.reverse();
    saveSlot(source);
    const bytes=slotBackupText(0)!;
    const copy=previewBackup('\uFEFF'+bytes,1,null);
    expect(loadSlot(1)).toBeNull();
    expect(copy.slotIndex).toBe(1);
    expect(saveSlot(copy)).toBe(true);
    expect(loadSlot(1)).toMatchObject({ formation:source.formation, deckScrolls:[], slotIndex:1 });
    expect(slotBackupText(0)).toEqual(bytes);
  });
  it('cannot replace a newer write after preview or before reset', () => {
    const active=loadOrCreateSlot(0);
    const seen=loadSlot(0)!;
    const draft=previewBackup(JSON.stringify(createFreshSave(2)),0,seen);
    active.gold=9001;
    expect(saveSlot(active)).toBe(true);
    expect(saveSlot(draft)).toBe(false);
    expect(deleteSlot(0,seen)).toBe(false);
    expect(loadSlot(0)?.gold).toBe(9001);
  });
  it('declines malformed and unknown backups without damaging the live record', () => {
    loadOrCreateSlot(0);
    const bytes=slotBackupText(0);
    for (const value of ['{}','[]','null','{',JSON.stringify({...createFreshSave(0),version:99})])
      expect(()=>previewBackup(value,0,loadSlot(0))).toThrow();
    expect(slotBackupText(0)).toEqual(bytes);
  });
});
