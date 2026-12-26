import { expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { createBattleState, executeArenaRound, getShieldTotal, playCard, previewCardPlay } from '../battleEngine';
import { applyGrowthRank } from '../progression';
import { createFreshSave } from '../saveManager';

it.each([
  ['nuwa', false], ['nuwa', true], ['guanyin', false], ['guanyin', true],
] as const)('移形换影后 %s 复生倒下队友时保留独立站位（证道 %s）', (medic, awakened) => {
  const save = createFreshSave(0);
  save.formation = [medic, null, null, 'hou_yi', null, null];
  save.equippedTreasures = [null, null, null, null];
  save.deckScrolls = ['art_shift_formation'];
  for (const id of [medic, 'hou_yi']) {
    save.roster[id] = { id, level: id === medic ? 50 : 1, awakened: id === medic && awakened,
      realm: 0, stars: 1, skillLv: 1, xp: 0, shards: 0 };
    applyGrowthRank(save.roster[id]);
  }
  const stage = CAMPAIGN_STAGES.find(s => s.id === '2-3')!;
  const { state } = createBattleState(stage, save, 74255);
  const [caster, fallen] = state.units.filter(u => u.team === 'player');
  for (let i = 0; i < 3; i++) executeArenaRound(state);
  expect(fallen.alive).toBe(false);
  const move = state.hand.find(c => c.sourceId === 'art_shift_formation')!;
  const revive = state.hand.find(c => c.sourceId === medic)!;
  expect(previewCardPlay(state, move.uid)).toMatchObject({swapPair: [0, 3], beneficiaryUids: [caster.uid]});
  const swap = playCard(state, move.uid);
  expect(swap.ok).toBe(true);
  expect(getShieldTotal(fallen)).toBe(0);
  expect(playCard(state, revive.uid).ok).toBe(true);
  const events = executeArenaRound(state);
  expect(events.some(e => e.type === 'heal' && e.revive && e.targetUid === fallen.uid)).toBe(true);
  expect([caster.slot, fallen.slot]).toEqual([3, 0]);
  expect(swap.events).toContainEqual(expect.objectContaining({
    type: 'reposition', uidA: caster.uid, uidB: fallen.uid, slotA: 3, slotB: 0,
  }));
});
