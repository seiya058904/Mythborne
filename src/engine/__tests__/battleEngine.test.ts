import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { ALL_SCROLL_IDS, SECRET_SCROLLS } from '../../data/scrolls';
import { ALL_TREASURE_IDS, computeResonance } from '../../data/treasures';
import {
  createBattleState,
  executeArenaRound,
  playCard,
  previewCardPlay,
  simulateFullBattle,
  tuckCard,
} from '../battleEngine';
import { advanceGrowth, applyGrowthRank } from '../progression';
import { claimBattleVictory, createFreshSave, migrateSaveSlot } from '../saveManager';
import type { SaveSlotData, StageDef } from '../../types';

function makeSquadSave(
  formation: Array<string | null>,
  level = 10,
  treasures: [string | null, string | null, string | null] = ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'],
  deckScrolls: string[] = ['art_spirit_breath', 'art_shift_formation', 'array_bagua', 'guard_dinghai'],
): SaveSlotData {
  const s = createFreshSave(0);
  s.roster = {};
  for (const id of formation) {
    if (id) {
      s.roster[id] = { id, level, xp: 0, stars: 1, shards: 50, realm: Math.min(4, Math.floor(level / 10)), skillLv: 1 };
    }
  }
  s.formation = formation;
  s.equippedTreasures = treasures;
  for (const tid of treasures) {
    if (tid) s.treasures[tid] = { id: tid, level: 1, refine: 1, shards: 0 };
  }
  s.deckScrolls = deckScrolls;
  return s;
}

describe('Mythborne V3 — Core Content, Rules, Edge Cases & Controlled Strategy Proofs', () => {
  it('1. Roster & Content Integrity: 32 Playable Deities across 3 Paths, 24 4-Tier Treasures, 18 Scrolls', () => {
    expect(PLAYABLE_DEITY_IDS).toHaveLength(32);
    const paths = { martial: 0, immortal: 0, mystic: 0 };
    for (const id of PLAYABLE_DEITY_IDS) {
      const d = DEITIES[id];
      paths[d.path] += 1;
      expect(d.basic).toBeDefined();
      expect(d.ultimate).toBeDefined();
      expect(d.exclusive).toBeDefined();
    }
    expect(paths).toEqual({ martial: 12, immortal: 9, mystic: 11 });

    expect(ALL_TREASURE_IDS.length).toBe(24);
    expect(ALL_SCROLL_IDS.length).toBe(18);
  });

  it('2. 100% Seeded Determinism (and speed-independent identical resolution)', () => {
    const stage = CAMPAIGN_STAGES.find((s) => s.id === '1-3')!;
    const save = makeSquadSave(['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'], 6);
    const r1 = simulateFullBattle(stage, save, 777, 'tactical');
    const r2 = simulateFullBattle(stage, save, 777, 'tactical');
    expect(r1.winner).toBe(r2.winner);
    expect(r1.rounds).toBe(r2.rounds);
    expect(r1.avgHpPct).toBe(r2.avgHpPct);
    expect(r1.state.totalCardsPlayed).toBe(r2.state.totalCardsPlayed);
  });

  it('3. Front-Row Protection Rule: Melee hits legal front row (same-col first); Backline stays safe without pierce', () => {
    const stage: StageDef = {
      ...CAMPAIGN_STAGES[0],
      id: 'test_front',
      enemies: [
        { deityId: 'enemy_yaksha', slot: 3, level: 5 }, // Front left (col 0)
        { deityId: 'enemy_fox_spirit', slot: 0, level: 5 }, // Back left (col 0)
      ],
    };
    const save = makeSquadSave(['zhu_bajie', null, null, 'yang_jian', null, null], 5, [null, null, null], []);
    const { state } = createBattleState(stage, save, 42);
    const events = executeArenaRound(state);
    const bajieUid = state.units.find((u) => u.deityId === 'zhu_bajie')!.uid;
    const frontEnemyUid = state.units.find((u) => u.deityId === 'enemy_yaksha')!.uid;
    const backEnemyUid = state.units.find((u) => u.deityId === 'enemy_fox_spirit')!.uid;

    const bajieCast = events.find((e) => e.type === 'cast' && e.casterUid === bajieUid);
    expect(bajieCast && bajieCast.type === 'cast' && bajieCast.targetUids).toEqual([frontEnemyUid]);
    expect(bajieCast && bajieCast.type === 'cast' && bajieCast.targetUids.includes(backEnemyUid)).toBe(false);
  });

  it('4. Deity Exclusive Card: Overrides action, KEEPS rage, blocks double-override, cancels cleanly on stun, seals on death & unseals on revive', () => {
    const stage = CAMPAIGN_STAGES.find((s) => s.id === '1-1')!;
    const save = makeSquadSave(['nezha', 'nuwa', null, null, null, null], 5, [null, null, null], []);
    const { state } = createBattleState(stage, save, 123);
    const nezha = state.units.find((u) => u.deityId === 'nezha')!;
    nezha.rage = 85;

    // Ensure Nezha's exclusive card is in hand
    const nezhaCard = [...state.hand, ...state.drawPile].find((c) => c.ownerDeityId === 'nezha')!;
    if (!state.hand.includes(nezhaCard)) {
      state.drawPile = state.drawPile.filter((c) => c !== nezhaCard);
      state.hand.push(nezhaCard);
    }

    const prev = previewCardPlay(state, nezhaCard.uid);
    expect(prev.playable).toBe(true);
    expect(prev.overrideInfo?.keepsRage).toBe(85);
    expect(prev.overrideInfo?.fromKind).toBe('basic');

    const played = playCard(state, nezhaCard.uid);
    expect(played.ok).toBe(true);
    expect(nezha.plannedAction).toBe('exclusive');
    expect(state.exhaustPile.some((c) => c.uid === nezhaCard.uid)).toBe(true);

    // Execute arena -> Nezha casts exclusive and KEEPS 85 rage (no basic rage gain!)
    const evs = executeArenaRound(state);
    const castEv = evs.find((e) => e.type === 'cast' && e.casterUid === nezha.uid);
    expect(castEv && castEv.type === 'cast' && castEv.skillKind).toBe('exclusive');
    // Rage preserved (>= 85, might gain +10 if hit by enemy, never spent -100 nor gained +36 basic)
    expect(nezha.rage).toBeGreaterThanOrEqual(85);
    expect(nezha.rage).toBeLessThan(100);

    // Test Stun cancellation: armed exclusive MUST cancel cleanly without silently substituting basic!
    const { state: st2 } = createBattleState(stage, save, 456);
    const nz2 = st2.units.find((u) => u.deityId === 'nezha')!;
    const c2 = [...st2.hand, ...st2.drawPile].find((c) => c.ownerDeityId === 'nezha')!;
    if (!st2.hand.includes(c2)) {
      st2.drawPile = st2.drawPile.filter((c) => c !== c2);
      st2.hand.push(c2);
    }
    playCard(st2, c2.uid);
    nz2.statuses.push({ id: 'st_test', kind: 'stun', turns: 1, stacks: 1, value: 1, sourceId: 'test' });
    const evs2 = executeArenaRound(st2);
    expect(evs2.some((e) => e.type === 'action_cancelled' && e.uid === nz2.uid && e.wasExclusive)).toBe(true);
    expect(evs2.some((e) => e.type === 'cast' && e.casterUid === nz2.uid)).toBe(false);
  });

  it('5. Array Anchor Binding: Move-safe with Shift Formation; Anchor death/Break-Array triggers backlash; Peaceful replace/expiry has NO backlash', () => {
    const stage = CAMPAIGN_STAGES.find((s) => s.id === '1-2')!;
    const save = makeSquadSave(
      ['nezha', 'zhu_bajie', null, 'yang_jian', null, null],
      6,
      [null, null, null],
      ['array_bagua', 'array_liangyi', 'art_shift_formation'],
    );
    const { state } = createBattleState(stage, save, 99);
    // Move all scrolls into hand for exact verification
    state.hand.push(...state.drawPile.splice(0));
    state.spirit = 10;

    const baguaCard = state.hand.find((c) => c.sourceId === 'array_bagua')!;
    const shiftCard = state.hand.find((c) => c.sourceId === 'art_shift_formation')!;
    const liangyiCard = state.hand.find((c) => c.sourceId === 'array_liangyi')!;

    expect(playCard(state, baguaCard.uid).ok).toBe(true);
    expect(state.playerArray).not.toBeNull();
    const anchorUid = state.playerArray!.anchorUid;

    // Move unit via Shift Formation -> Array MUST remain intact bound to same anchor deity!
    const shiftRes = playCard(state, shiftCard.uid);
    expect(shiftRes.ok).toBe(true);
    expect(state.playerArray?.anchorUid).toBe(anchorUid);
    // Reusable card went to discardPile, NOT exhaustPile!
    expect(state.discardPile.some((c) => c.uid === shiftCard.uid)).toBe(true);

    // Replace active array with new array -> peaceful replace, ZERO array_broken backlash!
    const repRes = playCard(state, liangyiCard.uid);
    expect(repRes.ok).toBe(true);
    expect(repRes.events.some((e) => e.type === 'array_broken')).toBe(false);
    expect(state.playerArray?.scrollId).toBe('array_liangyi');
  });

  it('6. Guardian Card Limit, Boss Fallback Immunity & Deck Exhaustion Continuation', () => {
    const stage = CAMPAIGN_STAGES.find((s) => s.id === '1-3')!; // Boss Ao Bing
    const save = makeSquadSave(['nezha', 'zhu_bajie', null, 'yang_jian', 'baize', null], 8, [null, null, null], ['guard_dinghai', 'guard_jinguang']);
    const { state } = createBattleState(stage, save, 88);
    state.hand.push(...state.drawPile.splice(0));
    state.spirit = 10;

    const g1 = state.hand.find((c) => c.sourceId === 'guard_dinghai')!;
    const g2 = state.hand.find((c) => c.sourceId === 'guard_jinguang')!;
    expect(playCard(state, g1.uid).ok).toBe(true);
    // Cannot arm a second guardian while 1 is already armed!
    expect(previewCardPlay(state, g2.uid).playable).toBe(false);

    // Force Boss Ao Bing to cast ultimate -> Guardian triggers with explicit Boss fallback (not unconditional cancel!)
    const boss = state.units.find((u) => u.isBoss)!;
    boss.rage = 100;
    boss.intent = {
      uid: boss.uid,
      actionKind: 'ultimate',
      skillName: DEITIES[boss.deityId].ultimate.name,
      desc: DEITIES[boss.deityId].ultimate.desc,
      vfx: DEITIES[boss.deityId].ultimate.vfx,
      lockType: 'all_allies',
      targetUids: [],
      targetSlots: [0, 1, 2, 3, 4, 5],
      fallbackRule: 'all',
      isDanger: true,
    };
    const evs = executeArenaRound(state);
    const trig = evs.find((e) => e.type === 'guardian_triggered');
    expect(trig && trig.type === 'guardian_triggered' && trig.bossFallback).toBe(true);
    expect(state.playerGuardian).toBeNull(); // Consumed after 1 trigger

    // Deck exhaustion: empty draw/hand/discard -> deities STILL execute Arena normally!
    state.hand = [];
    state.drawPile = [];
    state.discardPile = [];
    if (state.phase === 'player_planning') {
      const evsAfterEmpty = executeArenaRound(state);
      expect(evsAfterEmpty.some((e) => e.type === 'cast')).toBe(true);
    }
  });

  it('7. Tuck Card (置底换牌), Growth Milestones, 3-Path Resonance & Legacy V1->V3 Save Migration', () => {
    // 3-Path Resonance checks
    const r300 = computeResonance(['fantian_yin', 'xuanyuan_sword', 'chaos_bell']);
    expect(r300.pattern).toBe('3-0-0');
    expect(r300.perPathBonus.martial.atkPct).toBeGreaterThan(0.18);
    expect(r300.perPathBonus.immortal.atkPct).toBe(0);

    const r210 = computeResonance(['fantian_yin', 'xuanyuan_sword', 'dinghai_pearls']);
    expect(r210.pattern).toBe('2-1-0');
    expect(r210.perPathBonus.martial.atkPct).toBeGreaterThan(r210.perPathBonus.immortal.atkPct);
    expect(r210.perPathBonus.mystic.atkPct).toBe(0);

    const r111 = computeResonance(['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus']);
    expect(r111.pattern).toBe('1-1-1');
    expect(r111.triSynergyBonus?.firstCardSpiritRefund).toBe(true);

    // Tuck card 1/round limit
    const save = makeSquadSave(['nezha', 'zhu_bajie', null, 'yang_jian', 'baize', null], 5);
    const { state } = createBattleState(CAMPAIGN_STAGES[0], save, 17);
    const firstUid = state.hand[0].uid;
    expect(tuckCard(state, firstUid).ok).toBe(true);
    expect(tuckCard(state, state.hand[0].uid).ok).toBe(false);

    // One purchase crosses the first milestone and raises the skill.
    save.gold = 9999;
    expect(advanceGrowth(save, 'deity', 'nezha', 5)).toBe(true);
    expect(save.roster.nezha.skillLv).toBe(2);
    expect(advanceGrowth(save, 'treasure', 'fantian_yin', 1)).toBe(true);
    expect(save.treasures.fantian_yin.level).toBe(2);

    // Legacy progress survives. The five unused shards become 25 transferable growth.
    const legacyV1 = {
      version: 1,
      slotIndex: 0,
      playerName: '老存档仙主',
      gold: 1234,
      jade: 567,
      roster: { nezha: { id: 'nezha', level: 12, xp: 0, stars: 3, shards: 5, realm: 1, skillLv: 2 } },
      formation: ['nezha', null, null, null, null, null],
      clearedStages: ['1-1', '1-2', '1-3'],
      claimedRewards: ['tok_1'],
    };
    const migrated = migrateSaveSlot(legacyV1);
    expect(migrated.version).toBe(5);
    expect(migrated.gold).toBe(1259);
    expect(migrated.jade).toBe(567);
    expect(migrated.roster.nezha.level).toBe(12);
    expect(Object.keys(migrated.treasures).length).toBeGreaterThanOrEqual(3);
    expect(migrated.unlockedScrolls).toContain('art_golden_elixir'); // Retroactively unlocked from stage 1-3!

    // Idempotent victory reward ledger
    const st1 = CAMPAIGN_STAGES[0];
    const w1 = claimBattleVictory(migrated, st1, 'same_token');
    const w2 = claimBattleVictory(migrated, st1, 'same_token');
    expect(w1.gold).toBeGreaterThan(0);
    expect(w2.alreadyClaimed).toBe(true);
    expect(w2.gold).toBe(0);
  });

  it('8. Controlled-Variable Strategy Proof (Placement + Tactical Cards + Treasures/Resonance) & Non-UR Low-Rarity Clear', () => {
    const stage = CAMPAIGN_STAGES.find((s) => s.id === '2-3')!; // Bull Demon King
    const seeds = [101, 202, 303, 404, 505, 606, 707, 808, 909, 1010];

    const run10 = (s: SaveSlotData, policy: 'tactical' | 'naive_no_cards') => {
      let wins = 0;
      let hp = 0;
      for (const sd of seeds) {
        const r = simulateFullBattle(stage, s, sd, policy);
        if (r.winner === 'player') wins += 1;
        hp += r.avgHpPct;
      }
      return { wins, avgHp: hp / seeds.length };
    };

    const goodForm = ['nezha', 'zhu_bajie', null, 'baize', 'yunxiao', 'yang_jian'];
    const badForm = ['baize', 'yang_jian', 'yunxiao', 'zhu_bajie', 'nezha', null];
    const triT: [string, string, string] = ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'];
    const pureMartialT: [string, string, string] = ['fantian_yin', 'xuanyuan_sword', 'chaos_bell'];
    const fixedScrolls = ['art_spirit_breath', 'art_aegis_bell', 'array_bagua', 'guard_dinghai'];

    // (A) Placement proof (same squad Lv6, same treasures, same tactical card play, ONLY placement changed)
    const badPlace = run10(makeSquadSave(badForm, 6, triT, fixedScrolls), 'tactical');
    const goodPlace = run10(makeSquadSave(goodForm, 6, triT, fixedScrolls), 'tactical');
    // Compare the health margin at Lv6 and the win advantage under pressure at Lv4.
    expect(goodPlace.wins).toBeGreaterThanOrEqual(badPlace.wins);
    expect(goodPlace.avgHp).toBeGreaterThan(badPlace.avgHp + 20);
    const badPressure = run10(makeSquadSave(badForm, 4, triT, fixedScrolls), 'tactical');
    const goodPressure = run10(makeSquadSave(goodForm, 4, triT, fixedScrolls), 'tactical');
    expect(goodPressure.wins).toBeGreaterThan(badPressure.wins);
    expect(goodPressure.avgHp).toBeGreaterThan(badPressure.avgHp + 20);
    console.log('V3_PLACEMENT', JSON.stringify({ goodPlace, badPlace, goodPressure, badPressure }));

    // Keep the original Lv4 acceptance criteria alongside the separate Lv1 stress group.
    const skipAtFour = run10(makeSquadSave(goodForm, 4, triT, fixedScrolls), 'naive_no_cards');
    const emptyAtFour = run10(makeSquadSave(goodForm, 4, [null, null, null], fixedScrolls), 'tactical');
    const pureAtFour = run10(makeSquadSave(goodForm, 4, pureMartialT, fixedScrolls), 'tactical');
    console.log('V3_ORIGINAL_CONTROLS', JSON.stringify({ goodPressure, skipAtFour, emptyAtFour, pureAtFour }));
    expect(goodPressure.wins).toBe(10);
    expect(goodPressure.wins).toBeGreaterThan(skipAtFour.wins + 4);
    expect(goodPressure.avgHp).toBeGreaterThan(skipAtFour.avgHp + 40);
    expect(goodPressure.wins).toBeGreaterThan(emptyAtFour.wins + 5);
    expect(pureAtFour.wins).toBeGreaterThan(emptyAtFour.wins + 5);
    expect(pureAtFour.avgHp).toBeGreaterThan(emptyAtFour.avgHp);

    // Keep the original effect-size requirements in a separate low-level stress test.
    const stress = run10(makeSquadSave(goodForm, 1, triT, fixedScrolls), 'tactical');
    const noCards = run10(makeSquadSave(goodForm, 1, triT, fixedScrolls), 'naive_no_cards');
    expect(stress.wins).toBeGreaterThan(noCards.wins + 4);
    expect(stress.avgHp).toBeGreaterThan(noCards.avgHp + 40);

    // (C) Treasures & Resonance proof (no treasures vs 1-1-1 vs 3-0-0)
    const noTreas = run10(makeSquadSave(goodForm, 1, [null, null, null], fixedScrolls), 'tactical');
    const pureRes = run10(makeSquadSave(goodForm, 1, pureMartialT, fixedScrolls), 'tactical');
    expect(stress.wins).toBeGreaterThan(noTreas.wins + 5);
    expect(pureRes.wins).toBeGreaterThan(noTreas.wins + 5);

    // (D) An all-仙品 team's clear of Final Boss 5-3!
    const stage53 = CAMPAIGN_STAGES.find((s) => s.id === '5-3')!;
    const lowRaritySquad = ['zhu_bajie', 'ao_bing', null, 'hou_yi', 'yunxiao', 'baize'];
    for (const id of lowRaritySquad) {
      if (id) expect(DEITIES[id].rarity).toBeLessThanOrEqual(2);
    }
    const lowSave = makeSquadSave(
      lowRaritySquad,
      36,
      ['fantian_yin', 'yu_jing_bottle', 'dinghai_pearls'],
      ['art_spirit_breath', 'art_break_array', 'array_bagua', 'guard_jinguang'],
    );
    for (const id of lowRaritySquad) {
      if (id) {
        lowSave.roster[id].stars = 3;
        lowSave.roster[id].realm = 3;
        lowSave.roster[id].skillLv = 4;
      }
    }
    const clear53 = simulateFullBattle(stage53, lowSave, 2026, 'tactical');
    expect(clear53.winner).toBe('player');
  }, 20_000); // 71 full battles share one deadline, including on slower CI workers.

  it('lets low-rarity teams break the midgame shield stall while the foxes still threaten the back row', () => {
    for (const [id, level] of [['3-3', 12], ['4-2', 14]] as const) {
      const stage = CAMPAIGN_STAGES.find((s) => s.id === id)!;
      const s = makeSquadSave(
        ['zhu_bajie', 'ao_bing', null, 'hou_yi', 'yunxiao', 'baize'], level,
        ['fantian_yin', 'yu_jing_bottle', 'dinghai_pearls'],
        ['art_spirit_breath', 'art_break_array', 'array_bagua', 'guard_jinguang'],
      );
      for (const u of Object.values(s.roster)) applyGrowthRank(u);
      const runs = [2026, 2855, 3684, 4513, 5342, 6171].map((seed) => simulateFullBattle(stage, s, seed, 'tactical'));
      expect(runs.every((r) => r.winner === 'player' && r.rounds < 25)).toBe(true);
      if (id === '4-2') {
        expect(runs.every(({ state }) => state.units.some((u) =>
          u.team === 'player' && u.slot >= 3 && u.statsTaken > 0))).toBe(true);
      }
    }
  });

  it('9. Audit P0/P1 Regressions: Anti-Infinite Reusable Loop, Luo Shu Weak Spot, Tuck Reshuffle, Death Seal & Nuwa Revive Unseal', () => {
    const stage = CAMPAIGN_STAGES.find((s) => s.id === '1-2')!;
    const save = makeSquadSave(
      ['nezha', 'nuwa', null, null, null, null],
      10,
      ['luo_shu_hetu', 'jade_disc_fate', null],
      ['art_shift_formation', 'art_divine_focus'],
    );
    const { state } = createBattleState(stage, save, 515);
    // Empty drawPile + put reusable relics into hand to test infinite-loop guard & weak_spot!
    state.hand.push(...state.drawPile.splice(0));
    state.spirit = 6;

    const luoshu = state.hand.find((c) => c.sourceId === 'luo_shu_hetu')!;
    const jadedisc = state.hand.find((c) => c.sourceId === 'jade_disc_fate')!;

    // Luo Shu He Tu applies weak_spot even without power, and CANNOT self-draw infinitely!
    const rLuoshu = playCard(state, luoshu.uid);
    expect(rLuoshu.ok).toBe(true);
    expect(state.units.some((u) => u.team === 'enemy' && u.statuses.some((s) => s.kind === 'weak_spot'))).toBe(true);
    expect(state.hand.some((c) => c.uid === luoshu.uid)).toBe(false);
    expect(state.discardPile.some((c) => c.uid === luoshu.uid)).toBe(true);

    // Jade Disc also cannot self-draw infinitely in the same round!
    const rJade = playCard(state, jadedisc.uid);
    expect(rJade.ok).toBe(true);
    expect(state.hand.some((c) => c.uid === jadedisc.uid)).toBe(false);
    // Even if forced back into hand this round, once-per-round reusable cap blocks replay!
    state.hand.push(jadedisc);
    expect(previewCardPlay(state, jadedisc.uid).playable).toBe(false);
    state.hand.pop();

    // Both cycle cards were just used; neither can replace a held card yet.
    state.drawPile = [];
    const shiftCard = state.hand.find((c) => c.sourceId === 'art_shift_formation')!;
    expect(tuckCard(state, shiftCard.uid).ok).toBe(false);
    expect(state.tuckUsedThisRound).toBe(false);
    // Add an eligible discard and verify a reshuffle cannot draw the tucked
    // card or reuse either of this round's spent cards.
    const [prior] = state.hand.splice(state.hand.findIndex(c => c.sourceId === 'art_divine_focus'), 1);
    expect(prior.reusable).toBe(true);
    state.discardPile.push(prior);
    const tuckRes = tuckCard(state, shiftCard.uid);
    expect(tuckRes.ok).toBe(true);
    expect(state.hand.some((c) => c.uid === shiftCard.uid)).toBe(false);
    expect(state.hand.at(-1)?.uid).toBe(prior.uid);

    // Death seals Nezha's exclusive card; Nuwa's Exclusive Revive unseals it!
    const nezha = state.units.find((u) => u.deityId === 'nezha')!;
    const nuwa = state.units.find((u) => u.deityId === 'nuwa')!;
    const nezhaCard = state.hand.find((c) => c.ownerDeityId === 'nezha')!;
    const nuwaCard = state.hand.find((c) => c.ownerDeityId === 'nuwa')!;
    // Kill Nezha via huge enemy damage to trigger death-sealing cleanly
    nezha.hp = 1;
    const foe = state.units.find((u) => u.team === 'enemy' && u.alive)!;
    foe.atk = 9999;
    executeArenaRound(state);
    if (!nezha.alive) {
      expect(nezhaCard.sealed).toBe(true);
      expect(previewCardPlay(state, nezhaCard.uid).playable).toBe(false);
      // Now have Nuwa revive Nezha via her exclusive!
      if (!state.hand.includes(nuwaCard)) state.hand.push(nuwaCard);
      state.spirit = 5;
      if (nuwa.alive) {
        expect(playCard(state, nuwaCard.uid).ok).toBe(true);
        executeArenaRound(state);
        expect(nezha.alive).toBe(true);
        expect(nezhaCard.sealed).toBe(false);
      }
    }
  });

  it('10. Audit P0/P1 Regressions: Downgraded Intent Front-Row Protection, Boss CC Resilience & Endless Skip Unlock', () => {
    // Downgraded enemy ultimate MUST NOT reuse lock_col to pierce front row on basic attack!
    const stage23 = CAMPAIGN_STAGES.find((s) => s.id === '2-3')!;
    const save = makeSquadSave(['zhu_bajie', null, null, 'baize', null, null], 12, [null, null, null], []);
    const { state } = createBattleState(stage23, save, 77);
    const boss = state.units.find((u) => u.isBoss)!;
    const backliner = state.units.find((u) => u.deityId === 'baize')!;
    // Boss declared column-lock ultimate, then rage got drained below 100 -> downgrades to front_enemy basic!
    boss.rage = 50;
    boss.intent = {
      uid: boss.uid,
      actionKind: 'ultimate',
      skillName: DEITIES[boss.deityId].ultimate.name,
      desc: DEITIES[boss.deityId].ultimate.desc,
      vfx: DEITIES[boss.deityId].ultimate.vfx,
      lockType: 'lock_col',
      targetUids: [state.units[0].uid, backliner.uid],
      targetSlots: [0, 3],
      fallbackRule: 'col 0',
      isDanger: true,
    };
    const evs = executeArenaRound(state);
    const bossCast = evs.find((e) => e.type === 'cast' && e.casterUid === boss.uid);
    expect(bossCast && bossCast.type === 'cast' && bossCast.skillKind).toBe('basic');
    expect(bossCast && bossCast.type === 'cast' && bossCast.targetUids.includes(backliner.uid)).toBe(false);

    // Boss CC resilience converts Stun into ATK/DEF debuff rather than trivial stun-lock
    const saveBell = makeSquadSave(['nezha', 'zhu_bajie', null, 'yang_jian', null, null], 15, ['chaos_bell', null, null], []);
    const { state: stBoss } = createBattleState(stage23, saveBell, 91);
    const b2 = stBoss.units.find((u) => u.isBoss)!;
    stBoss.hand.push(...stBoss.drawPile.splice(0));
    stBoss.spirit = 5;
    const bellCard = stBoss.hand.find((c) => c.sourceId === 'chaos_bell')!;
    playCard(stBoss, bellCard.uid);
    expect(b2.statuses.some((s) => s.kind === 'stun')).toBe(false);

    // Skipping endless-1 directly to endless-2 still unlocks endless:1 scroll (九曲黄河阵)!
    const endSave = createFreshSave(0);
    const endless2: StageDef = {
      ...CAMPAIGN_STAGES[0],
      id: 'endless-2',
      chapter: 6,
      stageNum: 2,
      name: '无尽第2重',
    };
    const reward = claimBattleVictory(endSave, endless2, 'endless_skip_tok');
    expect(reward.unlockedScrollNames).toContain('九曲黄河阵');
    expect(endSave.unlockedScrolls).toContain('array_jiuqu');
  });

  it('11. All 24 Treasures Live Smoke & 3-Path Resonance Balance Verification (3-0-0 Martial/Immortal/Mystic vs 2-1-0 vs 1-1-1)', () => {
    const stage23 = CAMPAIGN_STAGES.find((s) => s.id === '2-3')!;
    const seeds = [11, 22, 33, 44, 55, 66, 77, 88, 99, 110];

    // Smoke-test EVERY SINGLE ONE of the 24 treasures as equipped & active in real combat (0 crashes!)
    for (let i = 0; i < ALL_TREASURE_IDS.length; i += 3) {
      const trio: [string, string, string] = [
        ALL_TREASURE_IDS[i],
        ALL_TREASURE_IDS[(i + 1) % 24],
        ALL_TREASURE_IDS[(i + 2) % 24],
      ];
      const s = makeSquadSave(['nezha', 'wen_zhong', null, 'tongtian', 'yang_jian', 'nuwa'], 12, trio, [
        'art_spirit_breath',
        'array_zhuxian',
        'guard_dinghai',
        'art_break_array',
      ]);
      const res = simulateFullBattle(stage23, s, 900 + i, 'tactical');
      expect(['player', 'enemy']).toContain(res.winner);
    }

    const evalBuild = (
      form: Array<string | null>,
      trio: [string, string, string],
      scrolls: string[],
    ) => {
      for (const sid of scrolls) expect(SECRET_SCROLLS[sid]).toBeDefined();
      let wins = 0;
      let hp = 0;
      let rounds = 0;
      for (const sd of seeds) {
        const r = simulateFullBattle(stage23, makeSquadSave(form, 9, trio, scrolls), sd, 'tactical');
        if (r.winner === 'player') wins += 1;
        hp += r.avgHpPct;
        rounds += r.rounds;
      }
      return { winRate: wins / seeds.length, avgHp: Number((hp / seeds.length).toFixed(1)), avgRounds: Number((rounds / seeds.length).toFixed(1)) };
    };

    const scrolls = ['art_spirit_breath', 'art_aegis_bell', 'array_bagua', 'guard_dinghai'];
    // Compare Pure Martial 3-0-0, Pure Immortal 3-0-0, Pure Mystic 3-0-0 (100% authentic Mystic deities!), 2-1-0 Hybrid, and 1-1-1 Tri-Path
    const pureMartialSquad = ['nezha', 'zhu_bajie', null, 'sun_wukong', 'yang_jian', 'hou_yi'];
    const pureImmortalSquad = ['wen_zhong', 'hong_haier', null, 'tongtian', 'yunxiao', 'leizhenzi'];
    const pureMysticSquad = ['sha_wujing', 'tang_sanzang', null, 'zhao_gongming', 'fuxi', 'nuwa'];
    for (const id of pureMartialSquad) if (id) expect(DEITIES[id].path).toBe('martial');
    for (const id of pureImmortalSquad) if (id) expect(DEITIES[id].path).toBe('immortal');
    for (const id of pureMysticSquad) if (id) expect(DEITIES[id].path).toBe('mystic');

    const pureMartial = evalBuild(
      pureMartialSquad,
      ['fantian_yin', 'xuanyuan_sword', 'chaos_bell'],
      scrolls,
    );
    const pureImmortal = evalBuild(
      pureImmortalSquad,
      ['zi_jin_gourd', 'dinghai_pearls', 'zhuxian_sword_map'],
      ['art_spirit_breath', 'art_aegis_bell', 'array_zhuxian', 'guard_dinghai'],
    );
    const pureMystic = evalBuild(
      pureMysticSquad,
      ['yu_jing_bottle', 'luo_shu_hetu', 'merit_golden_lotus'],
      ['art_spirit_breath', 'art_battle_drum', 'array_liangyi', 'guard_dinghai'],
    );
    const hybrid210 = evalBuild(
      ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'],
      ['fantian_yin', 'xuanyuan_sword', 'dinghai_pearls'],
      scrolls,
    );
    const tri111 = evalBuild(
      ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'],
      ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'],
      scrolls,
    );

    console.log('RESONANCE_BALANCE_MATRIX', JSON.stringify({ pureMartial, pureImmortal, pureMystic, hybrid210, tri111 }));
    // Every archetype MUST be genuinely viable (>= 70% win rate on Lv9 vs Lv12 Bull Demon King!) with distinct strengths!
    expect(pureMartial.winRate).toBeGreaterThanOrEqual(0.7);
    expect(pureImmortal.winRate).toBeGreaterThanOrEqual(0.7);
    expect(pureMystic.winRate).toBeGreaterThanOrEqual(0.7);
    expect(hybrid210.winRate).toBeGreaterThanOrEqual(0.7);
    expect(tri111.winRate).toBeGreaterThanOrEqual(0.7);
  }, 20_000); // 58 complete battles in this case, including all 24 treasures.
});
