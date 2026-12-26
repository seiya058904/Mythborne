import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import type { BattleState } from '../../types';
import { createBattleState, executeArenaRound, planAutoTurn, playCard, previewCardPlay, tuckCard } from '../battleEngine';
import { createFreshSave } from '../saveManager';

const uid = (s: BattleState, id: string) => s.hand.find(c => c.sourceId === id)!.uid;

describe('Small hand economy', () => {
  it('keeps the exchange separate from the three plays and refuses a fourth even with spirit left', () => {
    const { state: s } = createBattleState(CAMPAIGN_STAGES[0], createFreshSave(0), 5);
    expect(s.hand).toHaveLength(4);
    expect(s.spirit).toBe(4);
    const tucked = uid(s, 'fantian_yin');
    expect(tuckCard(s, tucked).ok).toBe(true);
    expect(s.drawPile[0].uid).toBe(tucked);
    expect(tuckCard(s, uid(s, 'nezha')).ok).toBe(false);
    expect(s.cardsPlayedThisRound).toBe(0);
    for (const id of ['art_spirit_breath', 'yang_jian', 'nezha']) {
      expect(playCard(s, uid(s, id)).ok).toBe(true);
    }
    const before = structuredClone(s);
    const fourth = uid(s, 'baize');
    expect(s.spirit).toBeGreaterThanOrEqual(s.hand.find(c => c.uid === fourth)!.cost);
    expect(previewCardPlay(s, fourth)).toMatchObject({ playable: false, reason: expect.stringContaining('已出 3 张') });
    expect(playCard(s, fourth).ok).toBe(false);
    expect(planAutoTurn(s).sequence).toEqual([]);
    expect(s).toEqual(before);
  });

  it('retains unplayed cards in order, fills one slot and renews both budgets', () => {
    const { state: s } = createBattleState(CAMPAIGN_STAGES[0], createFreshSave(0), 5);
    expect(tuckCard(s, uid(s, 'fantian_yin')).ok).toBe(true);
    expect(playCard(s, uid(s, 'guard_dinghai')).ok).toBe(true);
    const kept = s.hand.map(c => c.uid);
    const next = s.drawPile.at(-1)!.uid;
    executeArenaRound(s);
    expect(s).toMatchObject({ round: 2, cardsPlayedThisRound: 0, tuckUsedThisRound: false, spirit: 4 });
    expect(s.hand.map(c => c.uid)).toEqual([...kept, next]);
  });

  it('releases one slot before drawing and credits the second lotus draw on the next play', () => {
    const save = createFreshSave(0);
    save.equippedTreasures[0] = 'chaos_green_lotus';
    const { state: s } = createBattleState(CAMPAIGN_STAGES[14], save, 5);
    const [first, second] = s.drawPile.slice(-2).reverse();
    for (const [id, drawn, pending] of [['chaos_green_lotus', first, 1], ['yang_jian', second, 0]] as const) {
      const result = playCard(s, uid(s, id));
      expect(result.ok).toBe(true);
      expect(s.hand).toHaveLength(4);
      expect(s.hand.at(-1)).toBe(drawn);
      expect(s.pendingDraws).toBe(pending);
    }
  });

  it('moves a fallen owner’s exclusive out of a full hand and refills with live cards', () => {
    const save = createFreshSave(0);
    save.formation = ['yang_jian', 'zhu_bajie', null, 'nezha', 'yunxiao', 'baize'];
    const { state: s } = createBattleState(CAMPAIGN_STAGES[0], save, 1);
    const fallen = uid(s, 'yang_jian');
    s.units[0].hp = 1;
    for (const foe of s.units.filter(u => u.team === 'enemy')) foe.atk = foe.hp = foe.maxHp = 9000;
    executeArenaRound(s);
    expect(s.units[0].alive).toBe(false);
    expect(s.sealedPile).toContainEqual(expect.objectContaining({ uid: fallen, sealed: true }));
    expect(s.hand).toHaveLength(4);
    expect([...s.hand, ...s.drawPile, ...s.discardPile].some(c => c.sealed || c.uid === fallen)).toBe(false);
  });

  it('exchanges a blocked hand exactly once without knowing the replacement', () => {
    const { state: s } = createBattleState(CAMPAIGN_STAGES[0], createFreshSave(0), 5);
    const breath = s.hand.splice(s.hand.findIndex(c => c.sourceId === 'art_spirit_breath'), 1)[0];
    s.drawPile.push(breath);
    s.spirit = 1;
    const { tuckUid } = planAutoTurn(s);
    expect(tuckUid).toBeTruthy();
    s.drawPile.reverse();
    expect(planAutoTurn(s).tuckUid).toBe(tuckUid);
    s.drawPile.reverse();
    expect(tuckCard(s, tuckUid!).ok).toBe(true);
    expect(s.hand.at(-1)?.uid).toBe(breath.uid);
    expect(planAutoTurn(s).tuckUid).toBeUndefined();
  });
});
