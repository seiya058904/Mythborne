import { describe, expect, it } from 'vitest';
import { buildEndlessStage } from '../../data/campaign';
import {
  autoPlanSteps, createBattleState, executeArenaRound, getEffectiveAtk,
  planAutoTurn, playCard, simulateFullBattle,
} from '../battleEngine';
import { enemyAttackBonus, thunderRatio } from '../limits';
import { createFreshSave } from '../saveManager';

function party(carry: string) {
  const save = createFreshSave(0);
  const heroes = ['nuwa', 'pangu', 'hongjun', 'yuanshi', carry, 'laojun'];
  const relics: [string, string, string, string] = ['kaiti_axe', 'annihilation_mill', 'jade_disc_fate', 'chaos_bell'];
  save.formation = heroes;
  save.equippedTreasures = relics;
  save.deckScrolls = ['art_divine_focus', 'art_battle_drum', 'array_jiuqu', 'art_weak_curse'];
  for (const id of heroes) save.roster[id] = { id, level: 50, stars: 5, realm: 4, skillLv: 5, awakened: true };
  for (const id of relics) save.treasures[id] = { id, level: 20, refine: 5 };
  return save;
}

describe('Extended combat', () => {
  it('keeps the old boundaries playable and doubles the bonus without changing base stats', () => {
    const { state } = createBattleState(buildEndlessStage(20), party('tongtian'), 139);
    const foe = state.units.find(u => u.team === 'enemy' && u.isBoss)!;
    const ally = state.units.find(u => u.team === 'player')!;
    const base = foe.atk;
    const original = getEffectiveAtk(state, foe);
    const friendly = getEffectiveAtk(state, ally);
    for (const [round, bonus] of [[25, 0], [30, 0], [31, .1], [32, .2], [33,.4], [35,1.6], [40,51.2], [2000,51.2]]) {
      state.round = round;
      expect(enemyAttackBonus(round)).toBe(bonus);
      expect(getEffectiveAtk(state, foe)).toBe(Math.round(original * (1 + bonus)));
      expect(getEffectiveAtk(state, ally)).toBe(friendly);
      expect(foe.atk).toBe(base);
    }
    const fresh = createBattleState(buildEndlessStage(210), party('tongtian'), 139).state;
    for (const round of [25, 30, 31]) {
      const copy = structuredClone(fresh);
      copy.round = round;
      const events = executeArenaRound(copy);
      expect(events.some(e => e.type === 'battle_end')).toBe(false);
      expect(copy.round).toBe(round + 1);
      expect(copy.phase).toBe('player_planning');
    }
  });

  it('allows a real victory after the storm, without handing the enemy a timed win', () => {
    const save = createFreshSave(0);
    save.formation = ['sha_wujing', 'nezha', 'laojun', 'yang_jian', 'wen_zhong', 'guanyin'];
    save.equippedTreasures = ['qian_kun_ding', 'jade_disc_fate', 'zi_jin_gourd', 'fantian_yin'];
    save.deckScrolls = ['array_wuxing', 'art_golden_elixir', 'art_break_array', 'array_liangyi'];
    for (const id of save.formation) if (id) save.roster[id] = { id, level: 50, stars: 5, realm: 4, skillLv: 5, awakened: true };
    for (const id of save.equippedTreasures) if (id) save.treasures[id] = { id, level: 20, refine: 5 };
    const fast = simulateFullBattle(buildEndlessStage(73), save, 277582082);
    expect(fast.winner).toBe('player');
    expect(fast.rounds).toBeLessThan(31);
    const result = simulateFullBattle(buildEndlessStage(83), save, 277582082);
    expect(result.winner).toBe('player');
    expect(result.rounds).toBeGreaterThan(30);
    expect(result.state.units.some(u=>u.alive && u.team==='enemy')).toBe(false);
  });

  it('resolves a sustained confrontation by actual casualties, with no time-based result', () => {
    expect([30,31,32,35,39,1000].map(thunderRatio)).toEqual([0,.1,.15,.35,1,1.5]);
    const fast = simulateFullBattle(buildEndlessStage(346), party('luohou'), 646990004);
    expect(fast.winner).toBe('player');
    expect(fast.rounds).toBeLessThan(31);
    const exposed = party('luohou');
    const front = simulateFullBattle(buildEndlessStage(406), exposed, 646990004);
    expect(front.winner).toBe('enemy');
    const covered = party('luohou');
    [covered.formation[2],covered.formation[5]]=[covered.formation[5],covered.formation[2]];
    const result = simulateFullBattle(buildEndlessStage(406), covered, 646990004);
    expect(result.rounds).toBeGreaterThan(30);
    expect(result.rounds).toBeLessThan(50);
    expect(result.state.phase).toBe('finished');
    expect(result.winner).toBe('player');
    expect(result.state.units.some(u => u.team === 'enemy' && u.alive)).toBe(false);
  });
});

describe('Threatened formations', () => {
  it('keeps the healer standing by considering the following round without seeing hidden cards or luck', () => {
    const { state } = createBattleState(buildEndlessStage(229), party('tongtian'), 131807);
    const use = (id: string) => {
      const card = state.hand.find(c => c.sourceId === id)!;
      expect(playCard(state, card.uid).ok).toBe(true);
    };
    use('hongjun');
    use('pangu');
    use('art_divine_focus');
    executeArenaRound(state);
    use('jade_disc_fate');
    use('art_weak_curse');
    const before = structuredClone(state);
    const choice = planAutoTurn(state);
    const projected=structuredClone(state);
    for (const uid of choice.sequence) expect(playCard(projected,uid).ok).toBe(true);
    executeArenaRound(projected);
    expect(projected.units.find(u=>u.deityId==='nuwa' && u.team==='player')?.alive).toBe(true);
    expect(state).toEqual(before);
    const shadow = structuredClone(state);
    function forbidden(): never { throw new Error('Hidden information accessed'); }
    for (const key of ['seed', 'rngState', 'exhaustPile', 'sealedPile', 'enemyGuardian']) {
      Object.defineProperty(shadow, key, { get: forbidden });
    }
    for (const unit of shadow.units.filter(u => u.team === 'enemy')) {
      for (const key of ['plannedAction', 'exclusiveOverride', 'awakened']) {
        Object.defineProperty(unit, key, { get: forbidden });
      }
    }
    for (const key of ['drawPile', 'discardPile'] as const) {
      shadow[key] = new Proxy(shadow[key], { ownKeys: forbidden,
        get: (pile, prop) => prop === 'length' ? pile.length : forbidden() });
    }
    const iter = autoPlanSteps(shadow);
    let step = iter.next(), visits = 0;
    while (!step.done) {
      expect(++visits).toBeLessThanOrEqual(49);
      step = iter.next();
    }
    expect(step.value).toEqual(choice);
    expect(choice.explored).toBeGreaterThan(state.hand.length);
    expect(simulateFullBattle(buildEndlessStage(229), party('tongtian'), 131807).winner).toBe('player');
  });
});
