import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  claimBattleVictory, createFreshSave, deleteSlot, listAllSlots, loadOrCreateSlot, loadSettings, loadSlot,
  migrateSaveSlot, openBoosterPack, openTreasureVault, persistSettings, saveSlot, slotIssue,
  previousSlot, originalSlots, previewBackup, slotBackupText, legacySlotBackupText, migrationReceipt, preV4SlotBackupText, applyPreset, saveCurrentAsPreset,
} from '../saveManager';

import { CAMPAIGN_STAGES, buildEndlessStage } from '../../data/campaign';
import { heroOdds, PACK_TIERS } from '../../data/packs';
import { TREASURE_PACK_TIERS } from '../../data/treasures';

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

  it.each(['{', 'null', '{"roster":{}}', '{"roster":{"unknown":{}}}', '{"version":6,"roster":{"nezha":{}}}'])(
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

  it.each([false,true])('keeps export of the unsaved session available after listing slots (empty %s)', empty => {
    const live = empty ? createFreshSave(0) : loadOrCreateSlot(0);
    const before = slotBackupText(0);
    live.gold += 900;
    const failure = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('full'); });
    expect(saveSlot(live)).toBe(false);
    listAllSlots();
    expect(slotIssue(0)).toContain('当前页面');
    expect(slotBackupText(0)).toBe(before);
    failure.mockRestore();
    expect(saveSlot(live)).toBe(true);
    expect(listAllSlots()[0]?.gold).toBe(live.gold);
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
    expect(migrated.equippedTreasures).toEqual([null, 'fantian_yin', null, null]);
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

describe('V4 存档转换', () => {
  it('archives V3 without converting XP or disturbing an older backup, then persists all 14 cards', () => {
    const raw = createFreshSave(0);
    raw.version = 3;
    raw.equippedTreasures = ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'];
    raw.deckScrolls = [];
    raw.presets = Array.from({length:5}, (_, i) => ({
      ...raw.presets[0], id:'team'+i, treasures:raw.equippedTreasures, deckScrolls:[],
    }));
    const bytes = JSON.stringify(raw, null, 2);
    db.set(key, bytes);
    db.set(key+'_before_v3','earlier');
    expect(listAllSlots()[0]?.version).toBe(5);
    expect(db.get(key)).toBe(bytes);
    const s = loadOrCreateSlot(0);
    expect(preV4SlotBackupText(0)).toBe(bytes);
    expect(legacySlotBackupText(0)).toBe('earlier');
    expect(migrationReceipt(s)).toBeNull();
    expect(s).toMatchObject({ version:5, gold:raw.gold, formation:raw.formation, deckScrolls:[] });
    expect(s.presets).toHaveLength(5);
    for (const p of s.presets) expect(p.treasures).toEqual([...raw.equippedTreasures, null]);
    s.roster.sun_wukong = { ...s.roster.nezha, id:'sun_wukong' };
    s.treasures.chaos_bell = { id:'chaos_bell', level:1, refine:1 };
    s.formation[2]='sun_wukong';
    s.equippedTreasures[3]='chaos_bell';
    s.deckScrolls=createFreshSave(0).deckScrolls;
    saveCurrentAsPreset(s,'满阵','team4');
    expect(applyPreset(s,'team0')).toBe(true);
    expect(s.deckScrolls).toEqual([]);
    expect(applyPreset(s,'team4')).toBe(true);
    const copy=previewBackup(slotBackupText(0)!,1,null);
    expect(copy.formation.filter(Boolean)).toHaveLength(6);
    expect(copy.equippedTreasures[3]).toBe('chaos_bell');
    expect(copy.deckScrolls).toHaveLength(4);
    expect(copy.presets[4].treasures).toEqual(s.equippedTreasures);
    expect(loadSlot(0)).toEqual(s);
    expect(preV4SlotBackupText(0)).toBe(bytes);
  });

  it.each([2,3])('keeps distinct originals when reusing a version %i slot', version => {
    const backup=key+'_before_v'+(version+1);
    db.set(backup, 'earlier');
    const bytes=JSON.stringify({...createFreshSave(0),version,gold:700});
    db.set(key,bytes);
    const save=loadOrCreateSlot(0);
    expect(db.get(backup)).toBe('earlier');
    expect((version===3?preV4SlotBackupText:legacySlotBackupText)(0)).toBe(bytes);
    expect(save.gold).toBe(700);
    expect(saveSlot(save)).toBe(true);
    expect(db.has(backup+'_2')).toBe(false);
  });

  function oldProfile() {
    const raw = { ...createFreshSave(0), version: 2, gold: 1568, jade: 347,
      elixir: 4, spiritStone: 5, scroll: 6, essence: 7 };
    raw.roster.nezha = { id: 'nezha', level: 30, stars: 5, realm: 1, skillLv: 1, xp: 32, shards: 8 };
    raw.roster.yang_jian = { id: 'yang_jian', level: 7, stars: 3, realm: 2, skillLv: 5, xp: 0, shards: 0 };
    raw.treasures.fantian_yin = { id: 'fantian_yin', level: 15, refine: 2, shards: 9 };
    raw.treasures.dinghai_pearls = { id: 'dinghai_pearls', level: 1, refine: 5, shards: 0 };
    raw.pityLegend = 14;
    raw.treasurePityChaos = 19;
    raw.clearedStages = ['1-1', '1-2'];
    raw.claimedRewards = ['old-win'];
    raw.deckScrolls = [];
    return raw;
  }

  it('converts old balances and XP exactly once, preserving all higher individual ranks', () => {
    const raw = oldProfile();
    const original = structuredClone(raw);
    const s = migrateSaveSlot(raw);
    expect(raw).toEqual(original);
    const converted = 4 + 5*20 + 6*15 + 7 + 32 + (8+9)*5;
    expect(s.gold).toBe(raw.gold + converted);
    expect(migrationReceipt(s)).toEqual({ fromVersion: 2, converted, total: s.gold });
    expect(s).toMatchObject({ version: 5, jade: 347, pityLegend: 14, treasurePityChaos: 19,
      deckScrolls: [], clearedStages: raw.clearedStages, claimedRewards: raw.claimedRewards });
    expect(s.unlockedScrolls).toContain('art_aegis_bell');
    expect(s.roster.nezha).toEqual({ id:'nezha', level:30, stars:5, realm:3, skillLv:4 });
    expect(s.roster.yang_jian).toEqual({ id:'yang_jian', level:7, stars:3, realm:2, skillLv:5 });
    expect(s.treasures.fantian_yin).toEqual({ id:'fantian_yin', level:15, refine:4 });
    expect(s.treasures.dinghai_pearls.refine).toBe(5);
    const after = migrateSaveSlot(s);
    expect(after).toEqual(s);
    expect(migrationReceipt(after)).toBeNull();
    expect(migrateSaveSlot({ ...raw, version: 3 }).gold).toBe(raw.gold);
    expect(() => migrateSaveSlot({ ...raw, version: 6 })).toThrow();
  });

  it('lists without writing and commits the original bytes before the converted slot', () => {
    const bytes = JSON.stringify(oldProfile(), null, 2);
    db.set(key, bytes);
    const stale = listAllSlots()[0]!;
    expect(db.get(key)).toBe(bytes);
    expect(legacySlotBackupText(0)).toBeNull();
    const s = loadOrCreateSlot(0);
    expect(legacySlotBackupText(0)).toBe(bytes);
    expect(migrationReceipt(s)?.fromVersion).toBe(2);
    expect(JSON.parse(slotBackupText(0)!)).toEqual(s);
    expect(saveSlot(stale)).toBe(false);
    const reloaded = loadOrCreateSlot(0);
    expect(reloaded).toEqual(s);
    expect(migrationReceipt(reloaded)).toBeNull();
    reloaded.gold++;
    expect(saveSlot(reloaded)).toBe(true);
    expect(legacySlotBackupText(0)).toBe(bytes);
    expect(previewBackup(legacySlotBackupText(0)!, 1, null).gold).toBe(s.gold);
    expect(claimBattleVictory(reloaded, CAMPAIGN_STAGES[0], 'old-win').alreadyClaimed).toBe(true);
  });

  it.each(['backup','primary'])('keeps the old save through a failed %s write, then retries safely', (failure) => {
    const bytes = JSON.stringify(oldProfile());
    db.set(key, bytes);
    const write = vi.spyOn(localStorage, 'setItem').mockImplementation((name, text) => {
      if ((failure === 'primary') === (name === key)) throw new Error('quota');
      db.set(name, text);
    });
    const s = loadOrCreateSlot(0);
    expect(slotIssue(0)).toBeTruthy();
    expect(db.get(key)).toBe(bytes);
    write.mockRestore();
    expect(saveSlot(s)).toBe(true);
    expect(legacySlotBackupText(0)).toBe(bytes);
    expect(loadOrCreateSlot(0)).toEqual(s);
  });

  it('preserves the source of an imported V1 backup only on confirmation', () => {
    const original = { ...oldProfile(), version: 1 };
    const bytes = '\uFEFF'+JSON.stringify(original);
    const s = previewBackup(bytes, 1, null);
    expect(migrationReceipt(s)?.fromVersion).toBe(1);
    expect(legacySlotBackupText(1)).toBeNull();
    expect(saveSlot(s)).toBe(true);
    expect(legacySlotBackupText(1)).toBe(bytes);
    expect(loadSlot(1)).toEqual(s);
  });

  it('archives the destination first when importing over an unopened old slot', () => {
    const original = JSON.stringify(oldProfile(), null, 2);
    db.set(key, original);
    const imported = previewBackup(JSON.stringify(createFreshSave(1)), 0, loadSlot(0));
    expect(legacySlotBackupText(0)).toBeNull();
    expect(saveSlot(imported)).toBe(true);
    expect(loadSlot(0)).toEqual(imported);
    expect(legacySlotBackupText(0)).toBe(original);
  });
});

describe('寻仙与重复收藏', () => {
  it.each(['deity', 'treasure'])('%s 存档冲突时不消耗赠品、灵玉或保底，也不丢失先前未保存的进度', kind => {
    const stale = loadOrCreateSlot(0);
    const active = loadOrCreateSlot(0);
    active.gold += 50;
    expect(saveSlot(active)).toBe(true);
    stale.gold += 75;
    stale.originProgress = 749;
    for (const free of [1, 0]) {
      stale.freePacks.primordial = stale.freeTreasurePacks.chaos_vault = free;
      const before = structuredClone(stale);
      const result = kind === 'deity' ? openBoosterPack(stale, 'primordial', () => 0)
        : openTreasureVault(stale, 'chaos_vault', () => 0);
      expect(result.ok).toBe(false);
      expect(result.pulls).toBeUndefined();
      expect(result.msg).toContain('其他页面');
      expect(stale).toEqual(before);
      expect(loadSlot(0)).toEqual(active);
    }
  });

  it('允许临时游玩并提示导出，恢复存储后遇到其他页面更新则停止消费', () => {
    const live = loadOrCreateSlot(0);
    const active = loadOrCreateSlot(0);
    const failure = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw Error('quota'); });
    expect(openBoosterPack(live, 'bronze', () => 0)).toMatchObject({ ok: true, msg: expect.stringContaining('导出') });
    expect(openTreasureVault(live, 'postnatal', () => 0)).toMatchObject({ ok: true, msg: expect.stringContaining('导出') });
    expect(live.totalPulls).toBe(3);
    expect(live.totalTreasurePulls).toBe(3);
    failure.mockRestore();
    db.set(key, JSON.stringify({ ...active, gold: active.gold + 1 }));
    const previous = structuredClone(live);
    expect(openBoosterPack(live, 'epic', () => 0)).toMatchObject({ ok:false, msg:expect.stringContaining('其他页面') });
    expect(live).toEqual(previous);
  });

  it('keeps previous card counts, invested heroes and empty slots on the current rules', () => {
    const old = { ...createFreshSave(0), originProgress: undefined, totalPulls: 5678, pityLegend: 31, pityEpic: 1,
      daoSource:8, deckScrolls: [], formation: [null,null,null,null,null,null] };
    old.roster.fuxi = {id:'fuxi',level:45,realm:4,stars:5,skillLv:5,awakened:true};
    db.set(key, JSON.stringify(old));
    const s = loadSlot(0)!;
    expect(heroOdds(s,'bronze')).toMatchObject({redGoal:60, progress:0});
    expect(openBoosterPack(s,'bronze',()=>0).pulls!.every(p=>p.rarity===2)).toBe(true);
    const restored = loadSlot(0)!;
    expect(restored).toMatchObject({pityLegend:34,pityEpic:4,originProgress:3,daoSource:9});
    expect(heroOdds(restored,'bronze').rates.some(r=>r.chance>0&&r.rarity===3)).toBe(true);
    const pack = openBoosterPack(restored,'bronze',()=>0);
    expect(pack.pulls!.map(p=>p.rarity)).toEqual([2,2,3]);
    const complete = loadSlot(0)!;
    expect(complete).toMatchObject({originProgress:6,pityLegend:37,pityEpic:2,totalPulls:5684,
      deckScrolls:[],formation:old.formation,jade:old.jade});
    expect(complete.roster.fuxi).toEqual(old.roster.fuxi);
    expect(s.daoSource).toBe(9);
    expect(heroOdds(complete,'epic').redGoal).toBe(60);
    expect(complete.roster.hongjun ?? complete.roster.luohou).toBeUndefined();
  });

  it('honours both overdue ancestors in order and preserves earned progress across reloads',()=>{
    const s=loadOrCreateSlot(0);
    s.originProgress=1400;
    expect(saveSlot(s)).toBe(true);
    for(const id of ['luohou','hongjun']){
      const old=loadSlot(0)!;
      expect(old.originProgress).toBe(1400);
      expect(heroOdds(old,'bronze').rates.find(x=>x.chance===1)?.id).toBe(id);
      const roll=openBoosterPack(old,'bronze',()=>0);
      expect(roll.pulls?.filter(x=>x.pityTarget).map(x=>x.deityId)).toEqual([id]);
    }
    expect(loadSlot(0)!.originProgress).toBe(1400);
  });

  it('records free and paid progress per hero pack without counting relics, failed purchases or other slots', () => {
    const s=loadOrCreateSlot(0);
    s.originProgress=734;
    s.jade=0;
    openTreasureVault(s,'postnatal',()=>0);
    expect(s.originProgress).toBe(734);
    openBoosterPack(s,'primordial',()=>0);
    const before=structuredClone(s);
    expect(before.originProgress).toBe(747);
    expect(openBoosterPack(s,'primordial',()=>0).ok).toBe(false);
    expect(s).toEqual(before);
    expect(openBoosterPack(s,'bronze',()=>0).pulls).toContainEqual({
      deityId:'luohou',isNew:true,growthGained:0,rarity:4,pityTarget:true,
    });
    const midway=loadSlot(0)!;
    expect(midway.originProgress).toBe(750);
    expect(midway.roster.luohou.level).toBe(1);
    expect(midway.roster.boss_luohou).toBeUndefined();
    midway.originProgress=1259;
    midway.jade=420;
    expect(openBoosterPack(midway,'primordial',()=>0).pulls!.filter(p=>p.pityTarget).map(p=>p.deityId))
      .toEqual(['hongjun']);
    const complete=loadSlot(0)!;
    expect(complete).toMatchObject({jade:0,originProgress:1260,roster:{hongjun:{level:1},luohou:{level:1}}});
    expect(openBoosterPack(complete,'bronze',()=>0).pulls!.some(p=>p.pityTarget)).toBe(false);
    expect(loadSlot(0)!.originProgress).toBe(1260);
    expect(loadOrCreateSlot(1).originProgress).toBe(0);
  });

  for (const pack of [...Object.values(PACK_TIERS), ...Object.values(TREASURE_PACK_TIERS)]) {
    it(pack.name + ' consumes a gift before jade and deposits each duplicate immediately', () => {
      const s = loadOrCreateSlot(0);
      const open = () => 'cardsPerPack' in pack
        ? openBoosterPack(s, pack.id, () => 0.05) : openTreasureVault(s, pack.id, () => 0.05);
      if ('cardsPerPack' in pack) s.freePacks[pack.id] = 1;
      else s.freeTreasurePacks[pack.id] = 1;
      expect(pack.costJade).toBeGreaterThan(0);
      s.gold = s.jade = 0;
      const gift = open();
      expect(gift.ok).toBe(true);
      for (const p of gift.pulls!) expect(p.isNew ? p.growthGained === 0 : p.growthGained > 0).toBe(true);
      expect(s.gold).toBe(gift.pulls!.reduce((n, p) => n + p.growthGained, 0));
      expect(s.jade).toBe(0);
      s.gold = 999999;
      s.jade = pack.costJade - 1;
      const before = structuredClone(s);
      expect(open().ok).toBe(false);
      expect(s).toEqual(before);
      s.jade++;
      const paid = open();
      expect(paid.ok).toBe(true);
      expect(s.jade).toBe(0);
      expect(s.gold - before.gold).toBe(paid.pulls!.reduce((n,p) => n+p.growthGained, 0));
      expect(loadSlot(0)).toEqual(s);
    });
  }
});

describe('战利品', () => {
  it('credits first-clear companions without upgrading the deployed team, once per token across reloads', () => {
    const s = loadOrCreateSlot(0);
    const st = CAMPAIGN_STAGES[0];
    const before = structuredClone(s);
    const receipt = claimBattleVictory(s,st,'victory-1');
    expect(receipt).toMatchObject({ firstClear:true, gold:440, jade:190, bonusPack:'bronze' });
    expect(s.gold - before.gold).toBe(receipt.gold);
    expect(s.jade - before.jade).toBe(receipt.jade);
    expect(s.freePacks.bronze).toBe(before.freePacks.bronze + 1);
    expect(receipt.companion).toBe('sun_wukong');
    expect(s.roster).toEqual({ ...before.roster, sun_wukong: { id:'sun_wukong', level:1, stars:1, realm:0, skillLv:1 } });
    expect(s.treasures).toEqual(before.treasures);
    for (const k of ['experience','leveledUpIds','elixir','spiritStone','scroll','essence']) {
      expect(receipt).not.toHaveProperty(k);
      expect(s).not.toHaveProperty(k);
    }
    const again=loadSlot(0)!;
    expect(claimBattleVictory(again,st,'victory-1')).toMatchObject({gold:0,jade:0,alreadyClaimed:true});
    expect(again).toEqual(s);
    expect(claimBattleVictory(again,st,'victory-2')).toMatchObject({firstClear:false,jade:st.rewards.jade});
    expect(again.freePacks.bronze).toBe(s.freePacks.bronze);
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

describe('V5 道源与覆盖保护',()=>{
  it('preserves V4, grants past boss income once, and keeps empty positions',()=>{
    const s=createFreshSave(0);
    s.roster.nezha.awakened=true;
    const raw=JSON.stringify({...s,version:4,daoSource:undefined,deckScrolls:[],
      clearedStages:['4-3','5-3','endless-3','endless-3','endless-4','endless-6']});
    db.set(key,raw);
    expect(loadOrCreateSlot(0)).toMatchObject({daoSource:5,deckScrolls:[],formation:s.formation,roster:s.roster});
    expect(originalSlots(0,5)).toEqual([raw]);
    expect(loadOrCreateSlot(0).daoSource).toBe(5);
    expect(originalSlots(0,5)).toEqual([raw]);
  });
  it('only grants the boss drop on a distinct first clear',()=>{
    const s=loadOrCreateSlot(0);
    for(const [id,n] of [['3-3',0],['4-3',1],['5-3',2]] as const){
      const stage=CAMPAIGN_STAGES.find(x=>x.id===id)!;
      expect(claimBattleVictory(s,stage,id).source).toBe(n);
      expect(claimBattleVictory(s,stage,id+'retry').source).toBe(0);
    }
    const stage=buildEndlessStage(30);
    expect(claimBattleVictory(s,stage,'last').source).toBe(1);
    expect(claimBattleVictory(s,stage,'last').alreadyClaimed).toBe(true);
    expect(loadSlot(0)?.daoSource).toBe(4);
  });
  it('rolls once per paid or free hero pack, never on insufficient funds',()=>{
    const s=loadOrCreateSlot(0);
    s.jade=0;s.freePacks.epic=1;
    expect(openBoosterPack(s,'epic',()=>.039).source).toBe(1);
    expect(openBoosterPack(s,'epic',()=>0).ok).toBe(false);
    s.jade=8000;
    expect(openBoosterPack(s,'primordial',()=>.1).source).toBe(0);
    expect(loadSlot(0)?.daoSource).toBe(1);
  });
  it('protects malformed source data and preserves the last backup if the main write fails',()=>{
    const s=loadOrCreateSlot(0);
    const live=slotBackupText(0);
    for(const value of [null,undefined,-1,3.5,'9']) {
      expect(()=>previewBackup(JSON.stringify({...s,daoSource:value}),0,s)).toThrow('道源');
    }
    db.set(key+'_previous','last safe copy');
    const incoming=previewBackup(JSON.stringify({...s,daoSource:24}),0,s);
    const put=localStorage.setItem;
    localStorage.setItem=(k,v)=>{if(k===key)throw Error('quota');put(k,v);};
    expect(saveSlot(incoming)).toBe(false);
    expect(slotBackupText(0)).toBe(live);
    expect(previousSlot(0)).toBe('last safe copy');
    localStorage.setItem=put;
    expect(deleteSlot(0,s)).toBe(true);
    expect(previousSlot(0)).toBe(live);
    expect(slotBackupText(0)).toBeNull();
  });
  it('backs up exact occupied bytes only on confirmation, including a quota failure',()=>{
    const s=loadOrCreateSlot(0);
    const raw=slotBackupText(0)!;
    const replacement=previewBackup(JSON.stringify({...s,daoSource:52}),0,s);
    expect(previousSlot(0)).toBeNull();
    const put=localStorage.setItem;
    localStorage.setItem=(k,v)=>{if(k===key+'_previous')throw Error('quota');put(k,v);};
    expect(saveSlot(replacement)).toBe(false);
    expect(slotBackupText(0)).toBe(raw);
    localStorage.setItem=put;
    expect(saveSlot(replacement)).toBe(true);
    expect(previousSlot(0)).toBe(raw);
    replacement.gold++;
    expect(saveSlot(replacement)).toBe(true);
    expect(previousSlot(0)).toBe(raw);
    expect(loadSlot(0)?.daoSource).toBe(52);
  });
});
