import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES } from '../../data/deities';
import type { BattleState, SaveSlotData } from '../../types';
import { autoPlanSteps, createBattleState, executeArenaRound, pickAutoCardUid, planAutoTurn, playCard, tuckCard } from '../battleEngine';
import { createFreshSave } from '../saveManager';

function position(id: string, scrolls: string[], treasures: SaveSlotData['equippedTreasures'] = [null, null, null], keepDeck = false) {
  const s = createFreshSave(0);
  for (const u of Object.values(s.roster)) { u.level = 12; u.realm = 1; }
  s.equippedTreasures = treasures;
  for (const tid of treasures) if (tid) s.treasures[tid] = { id: tid, level: 1, refine: 1, shards: 0 };
  s.deckScrolls = scrolls;
  const { state } = createBattleState(CAMPAIGN_STAGES.find((e) => e.id === id)!, s, 134);
  const deck = [...state.hand, ...state.drawPile];
  state.hand = deck.filter((c) => c.category !== 'deity').sort((a, b) => b.cost - a.cost);
  state.drawPile = keepDeck ? deck.filter(c => c.category === 'deity') : [];
  return state;
}
const proposed = (state: BattleState) => planAutoTurn(state).sequence.map((uid) => state.hand.find((c) => c.uid === uid)!.sourceId);

describe('Public-information turn search', () => {
  it('never touches the live random stream, deck order, hidden guardians or private enemy intentions', () => {
    const { state } = createBattleState(CAMPAIGN_STAGES[14], createFreshSave(0), 572);
    const copy = structuredClone(state);
    const expected = planAutoTurn(state);
    expect(state).toEqual(copy);
    const forbid = () => { throw new Error('Hidden information accessed'); };
    for (const field of ['seed', 'rngState', 'enemyGuardian', 'exhaustPile']) {
      Object.defineProperty(state, field, { get: forbid });
    }
    for (const u of state.units.filter((u) => u.team === 'enemy')) {
      for (const field of ['exclusiveOverride', 'plannedAction', 'awakened']) Object.defineProperty(u, field, { get: forbid });
    }
    for (const zone of ['drawPile', 'discardPile'] as const) {
      state[zone] = new Proxy(state[zone], {
        ownKeys: forbid, get: (pile, key) => key === 'length' ? pile.length : forbid(),
      });
    }
    expect(planAutoTurn(state)).toEqual(expected);
    expect(pickAutoCardUid(state)).toBe(expected.sequence[0] ?? null);
  });

  it('evaluates legal multi-card lines and uses the debuff before the damaging treasure', () => {
    const state = position('2-3', ['art_weak_curse', 'art_aegis_bell'], ['dinghai_pearls', null, null]);
    state.spirit = 3;
    const before = structuredClone(state);
    const plan = planAutoTurn(state);
    expect(proposed(state)).toEqual(['art_weak_curse', 'dinghai_pearls']);
    expect(plan.value).toBeGreaterThan(plan.passValue);
    expect(plan.explored).toBeGreaterThan(state.hand.length);
    expect(state).toEqual(before);
    for (const uid of plan.sequence) expect(playCard(state, uid).ok).toBe(true);
    expect(state.spirit).toBe(0);
  });

  it('starts the planned combination before reconsidering an exchange on the smaller hand', () => {
    const state = position('2-3', ['art_weak_curse', 'art_aegis_bell'], ['dinghai_pearls', null, null], true);
    state.spirit = 3;
    const first = planAutoTurn(state);
    expect(first.sequence).toHaveLength(2);
    expect(first.tuckUid).toBeUndefined();
    expect(playCard(state, first.sequence[0]).ok).toBe(true);
    const next = planAutoTurn(state);
    expect(next.tuckUid).toBe(state.hand.find(c => c.sourceId === 'art_aegis_bell')!.uid);
    expect(next.sequence[0]).toBe(first.sequence[1]);
  });

  it('keeps a visible area ward for a charging boss, then plays it against the new intent', () => {
    const save = createFreshSave(0);
    for (const u of Object.values(save.roster)) { u.level = 8; u.realm = 1; }
    save.equippedTreasures = ['dinghai_pearls', null, null];
    save.treasures.dinghai_pearls = { id: 'dinghai_pearls', level: 1, refine: 1 };
    save.deckScrolls = ['art_weak_curse', 'guard_jinguang', 'art_aegis_bell'];
    const { state } = createBattleState(CAMPAIGN_STAGES.find(s => s.id === '2-3')!, save, 134);
    const deck = [...state.hand, ...state.drawPile];
    state.hand = deck.filter(c => c.category !== 'deity');
    state.drawPile = deck.filter(c => c.category === 'deity');
    state.spirit = 1;
    state.units[0].hp = Math.floor(.34 * state.units[0].maxHp);
    const boss = state.units.find(u => u.isBoss)!;
    boss.rage = 90;
    expect(boss.intent?.actionKind).toBe('basic');
    const action = planAutoTurn(state);
    const ward = state.hand.find(c => c.sourceId === 'guard_jinguang')!;
    expect(action.tuckUid).toBeDefined();
    expect(action.tuckUid).not.toBe(ward.uid);
    const shadow = structuredClone(state);
    shadow.drawPile.reverse();
    expect(planAutoTurn(shadow)).toEqual(action);

    const playRound = (s: BattleState) => {
      while (s.cardsPlayedThisRound < 3 && !s.winner) {
        const { tuckUid, sequence: [uid] } = planAutoTurn(s);
        if (tuckUid) expect(tuckCard(s, tuckUid).ok).toBe(true);
        else if (uid) expect(playCard(s, uid).ok).toBe(true);
        else break;
      }
      return executeArenaRound(s);
    };
    const withoutWard = structuredClone(state);
    expect(tuckCard(withoutWard, ward.uid).ok).toBe(true);
    playRound(state);
    playRound(withoutWard);
    expect(boss.intent?.actionKind).toBe('ultimate');
    expect(state.hand).toContainEqual(ward);
    expect(playRound(state)).toContainEqual(expect.objectContaining({
      type: 'guardian_triggered', guardian: expect.objectContaining({ scrollId: 'guard_jinguang' }),
    }));
    playRound(withoutWard);
    expect(state.units[0].hp).toBeGreaterThan(withoutWard.units[0].hp);
  });

  it('can invest in spirit to break an existing formation, yet reserves that one-shot before the next phase', () => {
    const early = position('4-3', ['art_break_array', 'art_spirit_breath']);
    const active = position('3-3', ['art_break_array', 'art_spirit_breath']);
    early.spirit = active.spirit = 1;
    expect(proposed(early)).toEqual([]);
    expect(proposed(active)).toEqual(['art_spirit_breath', 'art_break_array']);
  });

  it('holds a single-use shield breaker for a phase change when the array will expire naturally', () => {
    const s = position('3-3', ['art_break_array']);
    s.spirit = 2;
    expect(proposed(s)).toEqual(['art_break_array']);
    s.enemyArray!.turnsLeft = 1;
    expect(proposed(s)).toEqual([]);
    const boss = s.units.find((u) => u.isBoss)!;
    boss.bossPhase = 2;
    boss.statuses.push({id:'phase',kind:'shield',turns:2,value:boss.maxHp,sourceId:boss.uid,stacks:1});
    expect(proposed(s)).toEqual(['art_break_array']);
  });

  it('accounts for next round’s draw capacity without reading the remaining card identities', () => {
    const { state } = createBattleState(CAMPAIGN_STAGES[11], createFreshSave(0), 182);
    const pool = [...state.hand, ...state.drawPile];
    state.hand = pool.filter((c) => c.sourceId === 'art_spirit_breath');
    const other = pool.filter((c) => c.sourceId !== 'art_spirit_breath');
    state.drawPile = other.slice(0, 1);
    state.exhaustPile = other.slice(1);
    // Only one card remains. It will reach the hand without consuming the breath.
    expect(proposed(state)).toEqual([]);
    state.drawPile = other.slice(0, 4);
    state.exhaustPile = other.slice(4);
    // Now drawing one immediately still leaves three natural draws next round.
    expect(proposed(state)).toEqual(['art_spirit_breath']);
    state.drawPile.reverse();
    expect(proposed(state)).toEqual(['art_spirit_breath']);
  });

  it('projects capped damage over time without mutating layers or parsing display text', () => {
    const s = position('5-3', ['art_golden_elixir', 'guard_dinghai']);
    const boss = s.units.find((u) => u.isBoss)!;
    const layer = { sourceId: s.units[0].uid, cap: 1, turns: 3 };
    boss.statuses.push({ kind: 'burn', value: 0.2, stacks: 1, turns: 3,
      sourceId: layer.sourceId, id: 'burn-probe', burnLayers: [layer] });
    const before = structuredClone(s);
    const low = planAutoTurn(s);
    expect(s).toEqual(before);
    for (const c of s.hand) c.name = c.desc = c.shortTag = '破阵 暴击 复活 护盾 0费';
    expect(planAutoTurn(s)).toEqual(low);
    layer.cap = boss.maxHp;
    expect(planAutoTurn(s).passValue).toBeGreaterThan(low.passValue);
    expect(layer.turns).toBe(3);
  });

  it('passes with mana to spare, retaining a heal and an interruption until their effects matter', () => {
    const s = position('5-3', ['art_golden_elixir', 'guard_dinghai']);
    expect(proposed(s)).toEqual([]);
    // Nezha at the front can now recover from lethal damage on his own.
    const wound = s.units.find(u => u.deityId === 'baize')!;
    wound.hp = 1;
    expect(proposed(s)).toContain('art_golden_elixir');
    wound.hp = wound.maxHp;
    const boss = s.units.find((u) => u.isBoss)!;
    boss.rage = 100;
    boss.intent = {
      ...boss.intent!, actionKind: 'ultimate', skillName: DEITIES[boss.deityId].ultimate.name,
      lockType: 'all_allies', targetUids: s.units.filter((u) => u.team === 'player').map((u) => u.uid),
      targetSlots: [0, 1, 2, 3, 4, 5], isDanger: true,
    };
    // A center-targeted drain can cancel the ultimate from any lane.
    const yun = s.units.find(u=>u.deityId==='yunxiao')!;
    yun.spd = 1;
    expect(proposed(s)).not.toContain('guard_dinghai');
    const beforeSwap = structuredClone(s);
    const action = executeArenaRound(beforeSwap).find((e) => e.type === 'cast' && e.casterUid === boss.uid);
    expect(action).toMatchObject({skillKind:'basic'});
    yun.spd = 999; // Later attacks refill the rage she drained.
    expect(executeArenaRound(structuredClone(s))).toContainEqual(expect.objectContaining({type:'cast',casterUid:boss.uid,skillKind:'ultimate'}));
    expect(proposed(s)).toContain('guard_dinghai');
  });

  it('does not waste a sealed, stunned or already-charged caster’s exclusive on a winning turn', () => {
    const s = createFreshSave(0);
    s.formation = ['nezha', null, null, null, null, null];
    s.deckScrolls = [];
    s.equippedTreasures = [null, null, null];
    const { state } = createBattleState(CAMPAIGN_STAGES[0], s, 777);
    const hero = state.units[0];
    hero.rage = 100;
    hero.plannedAction = 'ultimate';
    state.units[1].hp = 1;
    state.units[2].alive = false;
    expect(pickAutoCardUid(state)).toBeNull();
    for (const kind of ['stun', 'seal'] as const) {
      hero.statuses = [{ kind, id: kind, value: 1, turns: 1, stacks: 1, sourceId: 'test' }];
      expect(pickAutoCardUid(state)).toBeNull();
    }
  });

  it('is resumable at every candidate and the search bound does not depend on frame rate', () => {
    const s = position('4-3', ['art_spirit_breath', 'art_divine_focus', 'array_bagua', 'guard_jinguang'],
      ['jade_disc_fate', 'luo_shu_hetu', 'chaos_green_lotus']);
    const before = structuredClone(s);
    const search = autoPlanSteps(s);
    let step = search.next();
    let yields = 0;
    while (!step.done) {
      yields++;
      expect(yields).toBeLessThanOrEqual(49);
      step = search.next();
    }
    expect(yields).toBeGreaterThan(7);
    expect(step.value).toEqual(planAutoTurn(s));
    expect(s).toEqual(before);
    // Actual draw always triggers a fresh plan. No speculative card from a future hand can be used.
    const visible = new Set(s.hand.map((c) => c.uid));
    expect(step.value.sequence.every((uid) => visible.has(uid))).toBe(true);
    executeArenaRound(s);
    expect(s.round).toBeGreaterThan(1);
  });
});
