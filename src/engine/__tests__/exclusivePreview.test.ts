import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { createBattleState, executeArenaRound, planAutoTurn, playCard, previewCardPlay } from '../battleEngine';
import { createFreshSave } from '../saveManager';

function opening(id: string, awakened: boolean) {
  const save = createFreshSave(0);
  save.formation = [id, 'yang_jian', 'hou_yi', null, null, null];
  save.equippedTreasures = [null, null, null, null];
  save.deckScrolls = [];
  for (const hero of save.formation) {
    if (hero) save.roster[hero] = { id: hero, level: 50, stars: 5, realm: 4, skillLv: 5, awakened: hero === id && awakened };
  }
  const enemies = [3, 4, 5, 0, 1, 2].map(slot => ({ deityId: 'enemy_yaksha', slot, level: 12, hpMult: 400, atkMult: .2 }));
  const { state } = createBattleState({ ...CAMPAIGN_STAGES[0], enemies }, save, 193);
  const allies = state.units.filter(u => u.team === 'player');
  const hero = allies[0];
  hero.spd = 950;
  for (const ally of allies) ally.hp = Math.floor(ally.maxHp * .4);
  const card = state.hand.find(c => c.ownerDeityId === id)!;
  return { state, allies, hero, card };
}

describe.each([false, true])('专属牌攻守预览，证道=%s', awakened => {
  it.each([
    ['leizhenzi', 'spd_up'], ['fuxi', 'rage'], ['zhao_gongming', 'shield'], ['baize', 'heal'],
    ['yuanshi', 'atk_up'], ['xifang', 'shield'], ['yuhuang', 'atk_up'], ['hongjun', 'shield'],
  ])('%s 的敌方目标和全队受益者与同次出招一致', (id, effect) => {
    const { state, allies, hero, card } = opening(id, awakened);
    const fallen = allies[2];
    fallen.alive = false;
    fallen.hp = 0;
    const preview = previewCardPlay(state, card.uid);
    expect(preview.beneficiaryUids).toEqual(allies.filter(u => u.alive).map(u => u.uid));
    expect(playCard(state, card.uid).ok).toBe(true);
    const events = executeArenaRound(state);
    const first = events.findIndex(e => e.type === 'cast');
    const next = events.findIndex((e, i) => i > first && e.type === 'cast');
    expect(events[first]).toMatchObject({ casterUid: hero.uid, skillKind: 'exclusive', targetUids: preview.targetUids });
    const recipients = events.slice(first, next < 0 ? undefined : next).flatMap(e => {
      if (e.type === 'status' && e.kind === effect && e.applied) return [e.targetUid];
      if (e.type === 'rage' && effect === 'rage' && e.delta === 20) return [e.targetUid];
      if ((e.type === 'shield' || e.type === 'heal') && e.type === effect && e.sourceUid === hero.uid) return [e.targetUid];
      return [];
    });
    expect(recipients).toEqual(preview.beneficiaryUids);
  });

  it.each(['donghuang', 'kunpeng', 'luohou'])('%s 的个人效果不标记成全队受益', id => {
    const { state, hero, card } = opening(id, awakened);
    const preview = previewCardPlay(state, card.uid);
    expect(preview.beneficiaryUids).toEqual([hero.uid]);
    expect(preview.targetUids.length).toBeGreaterThan(0);
  });

  it('查看白泽受益者不改变智能出牌或随机数', () => {
    const { state, card, allies } = opening('baize', awakened);
    state.hand = [card];
    const rng = state.rngState;
    const before = planAutoTurn(state);
    expect(before.sequence).toEqual([card.uid]);
    expect(previewCardPlay(state, card.uid).beneficiaryUids).toEqual(allies.map(u => u.uid));
    expect(planAutoTurn(state)).toEqual(before);
    expect(state.rngState).toBe(rng);
  });
});
