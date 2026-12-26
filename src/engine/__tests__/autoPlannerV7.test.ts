import { describe, expect, it } from 'vitest';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../../data/campaign';
import type { BattleState, BattleUnit, SaveSlotData, StatusKind } from '../../types';
import { createBattleState, executeArenaRound, planAutoTurn, playCard } from '../battleEngine';
import { searchTurn } from '../autoPlanner';
import { ROUND_LIMIT } from '../limits';
import { createFreshSave } from '../saveManager';

function duel(ids: string[], scrolls: string[] = [], seed = 77, relics: string[] = []) {
  const save = createFreshSave(0);
  save.formation = Array.from({ length: 6 }, (_, i) => ids[i] ?? null);
  for (const id of ids) {
    save.roster[id] = { id, level: 5, realm: 0, stars: 1, skillLv: 1, awakened: false };
  }
  save.equippedTreasures = [null, null, null, null];
  for (const [slot, id] of relics.entries()) {
    save.equippedTreasures[slot] = id;
    save.treasures[id] = { id, level: 1, refine: 1, shards: 0 };
  }
  save.deckScrolls = scrolls;
  const { state } = createBattleState({
    ...CAMPAIGN_STAGES[0], enemies: [{ deityId: 'enemy_yaksha', slot: 3, level: 5 }],
  }, save, seed);
  state.hand.push(...state.drawPile.splice(0));
  return state;
}

function keep(state: BattleState, ...ids: string[]) {
  state.hand = ids.map(id => state.hand.find(c => c.sourceId === id)!);
}

function proposed(state: BattleState) {
  return planAutoTurn(state).sequence.map(uid => state.hand.find(c => c.uid === uid)!.sourceId);
}

describe('V7 status opportunities at the end of a projected round', () => {
  // Hold the arena boundary fixed so the score change isolates what waiting
  // is worth, separate from damage or healing already paid this round.
  function worth(s: BattleState) {
    const search = searchTurn(s, playCard, () => {});
    let step = search.next();
    while (!step.done) step = search.next();
    return step.value.passValue;
  }

  function mark(unit: BattleUnit, kind: StatusKind, source = unit) {
    unit.statuses.push({ id: kind, kind, sourceId: source.uid, stacks: 1, turns: 1, value: kind === 'penance' ? 25 : 1 });
  }

  it('values a fuse only with live burn layers and a different attacker to ignite them', () => {
    const s = duel(['hong_haier', 'hou_yi']);
    const [source, ally, foe] = s.units;
    const plain = worth(s);
    mark(foe, 'kindling', source);
    expect(worth(s)).toBe(plain);
    mark(foe, 'burn', source);
    const layers = [{ sourceId: source.uid, cap: 1, turns: 1 }];
    foe.statuses.at(-1)!.burnLayers = layers;
    const small = worth(s);
    layers[0].cap = foe.maxHp;
    expect(worth(s)).toBeGreaterThan(small);
    ally.alive = false;
    const alone = worth(s);
    foe.statuses = foe.statuses.filter(st => st.kind !== 'kindling');
    expect(worth(s)).toBe(alone);
    ally.alive = true;
    const noFuse = worth(s);
    mark(foe, 'kindling', source);
    expect(worth(s)).toBeGreaterThan(noFuse);
  });

  it('does not credit borrowed wind on a healer or a fully immune enemy column', () => {
    const s = duel(['tieshan', 'nuwa']);
    const [fan, healer, foe] = s.units;
    const plain = worth(s);
    mark(healer, 'tailwind', fan);
    expect(worth(s)).toBe(plain);
    mark(fan, 'tailwind');
    expect(worth(s)).toBeGreaterThan(plain);
    foe.deityId = 'nezha';
    const immune = worth(s);
    fan.statuses = fan.statuses.filter(st => st.kind !== 'tailwind');
    expect(worth(s)).toBe(immune);
  });

  it('credits a ward against a debuff and penance only if there is rage or a buff to take', () => {
    const s = duel(['hou_yi']);
    const [hero, foe] = s.units;
    foe.rage = 0;
    const plain = worth(s);
    mark(hero, 'sutra');
    mark(foe, 'penance', hero);
    expect(worth(s)).toBe(plain);
    foe.rage = 100; // The yaksha's charged attack inflicts wet.
    const charged = worth(s);
    hero.statuses = [];
    expect(worth(s)).toBeLessThan(charged);
    const debt = worth(s);
    foe.statuses = [];
    expect(worth(s)).toBeLessThan(debt);
    foe.rage = 0;
    mark(foe, 'atk_up');
    const buffed = worth(s);
    mark(foe, 'penance', hero);
    expect(worth(s)).toBeGreaterThan(buffed);
  });
});

describe('V7 turn decisions', () => {
  it('covers a near miss even when expected critical damage says the free action would finish', () => {
    const state = duel(['yang_jian'], ['art_break_array'], 5);
    keep(state, 'art_break_array');
    const [hero, foe] = state.units;
    hero.crit = .4;
    hero.critDmg = 2;
    foe.hp = 292; // A plain hit does 243. The mean is higher than the target's HP.
    const before = structuredClone(state);
    expect(proposed(state)).toEqual(['art_break_array']);
    expect(state).toEqual(before);
    executeArenaRound(before);
    expect(before.winner).toBeNull();
    expect(playCard(state, state.hand[0].uid).ok).toBe(true);
    executeArenaRound(state);
    expect(state.winner).toBe('player');
  });

  it('uses a drum to reach a natural ultimate instead of covering it with a one-shot exclusive', () => {
    const state = duel(['nezha'], ['art_battle_drum']);
    state.units[0].rage = 80;
    expect(proposed(state)).toEqual(['art_battle_drum']);
    expect(playCard(state, planAutoTurn(state).sequence[0]).ok).toBe(true);
    expect(proposed(state)).toEqual([]);
    expect(executeArenaRound(state)).toContainEqual(expect.objectContaining({
      type: 'cast', casterUid: state.units[0].uid, skillKind: 'ultimate',
    }));
  });

  it('credits an actual cleanse before deciding that a stunned hero cannot use an exclusive', () => {
    const state = duel(['yang_jian', 'tang_sanzang']);
    keep(state, 'yang_jian');
    const [hero, monk, foe] = state.units;
    foe.hp = foe.maxHp = Math.floor(foe.maxHp * 1.5);
    hero.statuses.push({ kind: 'stun', id: 'stun', value: 1, stacks: 1, turns: 1, sourceId: foe.uid });
    const withoutRescue = structuredClone(state);
    withoutRescue.units[1].alive = false;
    withoutRescue.units[1].hp = 0;
    expect(proposed(withoutRescue)).toEqual([]);
    expect(monk.alive).toBe(true);
    expect(proposed(state)).toEqual(['yang_jian']);
    expect(playCard(state, state.hand[0].uid).ok).toBe(true);
    expect(executeArenaRound(state)).toContainEqual(expect.objectContaining({
      type: 'cast', casterUid: hero.uid, skillKind: 'exclusive',
    }));
  });

  it.each(['nuwa', 'guanyin'])('keeps %s available for a real casualty', id => {
    const state = duel([id, 'yang_jian', 'tang_sanzang', 'pangu', 'nezha', 'hou_yi']);
    keep(state, id);
    const foe = state.units[6];
    foe.maxHp *= 10;
    foe.hp = foe.maxHp;
    for (const u of state.units.slice(0, 6)) u.hp = Math.round(u.maxHp * .84);
    expect(proposed(state)).toEqual([]);
    const fallen = state.units[1];
    fallen.alive = false;
    fallen.hp = 0;
    expect(proposed(state)).toEqual([id]);
    expect(playCard(state, state.hand[0].uid).ok).toBe(true);
    executeArenaRound(state);
    expect(fallen.alive).toBe(true);
  });

  it('rescues a lethal hit, but plays for damage when surviving the last turn still loses', () => {
    const state = duel(['yang_jian'], ['guard_tishen', 'art_break_array']);
    keep(state, 'guard_tishen', 'art_break_array');
    state.spirit = 2;
    state.units[0].hp = 1;
    expect(proposed(state)).toEqual(['guard_tishen']);
    const last = structuredClone(state);
    last.round = ROUND_LIMIT;
    expect(proposed(last)).toEqual(['art_break_array']);
    expect(playCard(state, state.hand[0].uid).ok).toBe(true);
    expect(executeArenaRound(state)).toContainEqual(expect.objectContaining({ type: 'guardian_triggered' }));
    expect(state.units[0].alive).toBe(true);
  });

  it('does not search a spent cycle card or project a ninth play', () => {
    const s = duel(['yang_jian'], ['art_divine_focus']);
    keep(s, 'art_divine_focus');
    s.reusablePlayedUidsThisRound.push(s.hand[0].uid);
    expect(planAutoTurn(s).explored).toBe(0);
    s.reusablePlayedUidsThisRound = [];
    s.cardsPlayedThisRound = 8;
    expect(planAutoTurn(s).explored).toBe(0);
  });

  it('shares identical arena projections but preserves the marshal’s first-exclusive effect', () => {
    function recipients(marshal: boolean) {
      const ids = ['hou_yi', 'leizhenzi'];
      const state = duel(marshal ? [...ids, 'jiang_ziya'] : ids);
      keep(state, ...ids);
      if (marshal) state.units[2].awakened = true;
      const foe = state.units.at(-1)!;
      foe.maxHp *= 10;
      foe.hp = foe.maxHp;
      const targets: string[] = [];
      const search = searchTurn(state, playCard, arena => {
        if (arena.cardsPlayedThisRound === 2) {
          const recipient = arena.units.find(u => u.statuses.some(s => s.kind === 'undying'));
          targets.push(recipient?.deityId ?? 'none');
        }
        executeArenaRound(arena);
      });
      let step = search.next();
      while (!step.done) step = search.next();
      expect(step.value).toEqual(planAutoTurn(state));
      expect(step.value.explored).toBe(4);
      return targets.sort();
    }
    expect(recipients(false)).toEqual(['none']);
    expect(recipients(true)).toEqual(['hou_yi', 'leizhenzi']);
  });

  it('uses the 3-1-0 rebate to afford a third play even when the secondary path is first in hand', () => {
    const state = duel(['sun_wukong', 'hou_yi', 'fuxi'], [], 77,
      ['fantian_yin', 'jin_jiao_scissors', 'xuanyuan_sword', 'ren_shen_branch']);
    keep(state, 'fuxi', 'hou_yi', 'sun_wukong');
    const foe = state.units[3];
    foe.maxHp *= 2;
    foe.hp = foe.maxHp;
    expect(state.hand.reduce((n, c) => n + c.cost, 0)).toBe(5);
    expect(state.spirit).toBe(4);
    for (let i = 0; i < 3; i++) {
      const plan = planAutoTurn(state);
      expect(plan.sequence.length).toBe(3 - i);
      expect(playCard(state, plan.sequence[0]).ok).toBe(true);
      if (i === 1) expect(state.roundProcs?.duoRefund).toBe(1);
    }
    expect(state.spirit).toBe(0);
  });
});

describe('V7 status timing on seeded endless encounters', () => {
  function trial(floor: number, seed: number, formation: string[], treasures: SaveSlotData['equippedTreasures'], scrolls: string[]) {
    const save = createFreshSave(0);
    save.formation = formation;
    save.equippedTreasures = treasures;
    save.deckScrolls = scrolls;
    for (const id of formation) save.roster[id] = { id, level: 50, realm: 4, stars: 5, skillLv: 5, awakened: true };
    for (const id of treasures) if (id) save.treasures[id] = { id, level: 20, refine: 5 };
    const { state } = createBattleState(buildEndlessStage(floor), save, seed);
    return () => {
      const held = state.hand.map(c => c.sourceId);
      const played = [];
      while (played.length < 8 && !state.winner) {
        const uid = planAutoTurn(state).sequence[0];
        if (!uid) break;
        played.push(state.hand.find(c => c.uid === uid)!.sourceId);
        expect(playCard(state, uid).ok).toBe(true);
      }
      return { held, played, events: executeArenaRound(state) };
    };
  }

  it('lets the monk use a basic ward, then takes the returned mark next round', () => {
    const round = trial(50, 947831,
      ['pangu', 'sun_wukong', 'sha_wujing', 'tang_sanzang', 'hou_yi', 'yang_jian'],
      ['qian_kun_ding', 'kaiti_axe', 'xuanyuan_sword', 'chaos_bell'],
      ['array_bagua', 'art_divine_focus', 'art_battle_drum', 'guard_jinguang']);
    round();
    const second = round();
    expect(second.held).toContain('tang_sanzang');
    expect(second.played).not.toContain('tang_sanzang');
    const mark = second.events.find(e => e.type === 'status' && e.kind === 'penance' && e.applied);
    expect(mark?.type).toBe('status');
    if (mark?.type === 'status') {
      expect(round().events).toContainEqual(expect.objectContaining({
        type: 'status', targetUid: mark.targetUid, kind: 'penance', applied: false,
      }));
    }
  });

  it('lets the existing fire relay run before deploying the saved treasure after the array', () => {
    const round = trial(75, 712389,
      ['niu_mowang', 'nezha', 'zhao_gongming', 'tieshan', 'hong_haier', 'jiang_ziya'],
      ['feng_huo_banner', 'zi_jin_gourd', 'jade_disc_fate', 'annihilation_mill'],
      ['array_wuxing', 'art_battle_drum', 'art_break_array', 'guard_jinguang']);
    round();
    const second = round();
    expect(second.held).toContain('annihilation_mill');
    expect(second.played).toEqual(['feng_huo_banner']);
    for (const kind of ['tailwind', 'kindling']) {
      expect(second.events).toContainEqual(expect.objectContaining({ type: 'status', kind, applied: false }));
    }
    expect(round().played).toEqual(['array_wuxing', 'annihilation_mill']);
  });
});
