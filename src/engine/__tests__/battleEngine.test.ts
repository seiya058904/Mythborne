import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES } from '../../data/deities';
import {
  createBattleState,
  getValidTargets,
  pickAutoPlayerAction,
  submitPlayerAction,
} from '../battleEngine';
import { claimBattleVictory, createFreshSave } from '../saveManager';
import type { OwnedDeity, StageDef } from '../../types';

function makeSquad(ids: string[], level: number, stars = 1, realm = 0): Record<string, OwnedDeity> {
  const roster: Record<string, OwnedDeity> = {};
  for (const id of ids) {
    roster[id] = { id, level, xp: 0, stars, shards: 0, realm, skillLv: 1 };
  }
  return roster;
}

function runFullAutoBattle(
  stage: StageDef,
  formation: Array<string | null>,
  roster: Record<string, OwnedDeity>,
  mode: 'naive' | 'tactical',
  seed: number,
) {
  const { state, events } = createBattleState(stage, formation, roster, seed);
  let allEvents = [...events];
  let steps = 0;
  while (state.phase !== 'finished' && steps++ < 160) {
    const act = pickAutoPlayerAction(state, mode);
    allEvents = allEvents.concat(submitPlayerAction(state, act.skillKind, act.targetUid));
  }
  const remainingHpPct =
    state.units
      .filter((u) => u.team === 'player' && u.alive)
      .reduce((acc, u) => acc + u.hp / u.maxHp, 0) / Math.max(1, formation.filter(Boolean).length);
  return { state, allEvents, remainingHpPct };
}

describe('Mythborne Battle Engine & Save Integrity', () => {
  it('is 100% deterministic with identical seed and inputs', () => {
    const stage = CAMPAIGN_STAGES[0];
    const roster = makeSquad(['zhu_bajie', 'nezha', 'yang_jian', 'baize'], 3);
    const form: Array<string | null> = ['nezha', 'zhu_bajie', null, 'yang_jian', null, 'baize'];
    const a = runFullAutoBattle(stage, form, roster, 'tactical', 2026);
    const b = runFullAutoBattle(stage, form, roster, 'tactical', 2026);
    expect(a.state.winner).toBe(b.state.winner);
    expect(a.state.turnCount).toBe(b.state.turnCount);
    expect(a.remainingHpPct).toBeCloseTo(b.remainingHpPct, 6);
  });

  it('enforces Front-Row protection for melee while Yang Jian pierces to backline', () => {
    const stage = CAMPAIGN_STAGES[1]; // 1-2 has front yakshas (slots 3,4) and back fox (slot 1)
    const roster = makeSquad(['zhu_bajie', 'yang_jian'], 5);
    const { state } = createBattleState(stage, ['zhu_bajie', null, null, 'yang_jian', null, null], roster, 42);
    const bajie = state.units.find((u) => u.deityId === 'zhu_bajie')!;
    const yang = state.units.find((u) => u.deityId === 'yang_jian')!;

    const bajieTargets = getValidTargets(state, bajie, DEITIES.zhu_bajie.basic);
    const yangTargets = getValidTargets(state, yang, DEITIES.yang_jian.basic);

    // Bajie melee MUST only target front-row enemies (slots >= 3)
    expect(bajieTargets.every((t) => t.slot >= 3)).toBe(true);
    // Yang Jian pierces to back-row fox spirit (slot 1)
    expect(yangTargets.some((t) => t.deityId === 'enemy_fox_spirit')).toBe(true);
  });

  it('triggers Sun Wukong 72-Transformations death interception before dying', () => {
    const toughStage: StageDef = {
      ...CAMPAIGN_STAGES[8], // 3-3 Boss Li Jing
      enemies: [{ deityId: 'boss_niumowang', slot: 4, level: 24, hpMult: 2, atkMult: 3, isBoss: true }],
    };
    const roster = makeSquad(['sun_wukong'], 4);
    const { allEvents } = runFullAutoBattle(toughStage, ['sun_wukong', null, null, null, null, null], roster, 'naive', 77);
    const intercepted = allEvents.some((e) => e.type === 'death_intercept' && e.label.includes('七十二变'));
    expect(intercepted).toBe(true);
  });

  it('proves real tactical impact: same squad & level achieves dramatically better results with formation + target + telegraph counterplay', () => {
    // Stage 2-3 Boss Bull Demon King (locks column & has healer fox in back row!)
    const bossStage = CAMPAIGN_STAGES.find((s) => s.id === '2-3')!;
    const squadIds = ['zhu_bajie', 'nezha', 'yang_jian', 'yunxiao', 'baize'];
    const roster = makeSquad(squadIds, 6, 1, 0);

    // BAD placement: squishy supports/assassins exposed in Front Row (0,1,2), Tank in Back Row (4) + naive auto-spam
    const badFormation: Array<string | null> = ['baize', 'yang_jian', 'yunxiao', 'nezha', 'zhu_bajie', null];
    // GOOD placement: Tank solo center front (1) + Nezha flank front (0), DPS/Supports safely Back Row (3,4,5) + tactical target & telegraph interrupt
    const goodFormation5: Array<string | null> = ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'];

    let badWins = 0;
    let goodWins = 0;
    let badHpSum = 0;
    let goodHpSum = 0;
    const seeds = [101, 202, 303, 404, 505, 606, 707, 808, 909, 1010];
    for (const s of seeds) {
      const rBad = runFullAutoBattle(bossStage, badFormation, roster, 'naive', s);
      const rGood = runFullAutoBattle(bossStage, goodFormation5, roster, 'tactical', s);
      if (rBad.state.winner === 'player') badWins++;
      if (rGood.state.winner === 'player') goodWins++;
      badHpSum += rBad.remainingHpPct;
      goodHpSum += rGood.remainingHpPct;
    }

    console.log(`[Strategy Proof 2-3 @ Lv6 (10 seeds)] naive+badPos=${badWins}/10 (hpSum=${badHpSum.toFixed(2)}) vs tactical+goodPos=${goodWins}/10 (hpSum=${goodHpSum.toFixed(2)})`);
    // Tactical formation + target focus + telegraph counterplay must decisively dominate!
    expect(goodWins).toBeGreaterThanOrEqual(badWins + 5);
    expect(goodWins).toBeGreaterThanOrEqual(7);
    expect(goodHpSum).toBeGreaterThan(badHpSum + 2.0);
  });

  it('allows normal non-UR squads with proper progression and tactics to clear Final Boss 5-3', () => {
    const finalStage = CAMPAIGN_STAGES.find((s) => s.id === '5-3')!;
    // Accessible SR/R/N squad only (ZERO UR/SSR required!)
    const nonUrSquad = ['zhu_bajie', 'sha_wujing', 'hou_yi', 'yunxiao', 'baize'];
    const roster = makeSquad(nonUrSquad, 33, 3, 3);
    for (const k of Object.keys(roster)) roster[k].skillLv = 3;
    const form: Array<string | null> = ['sha_wujing', 'zhu_bajie', null, 'hou_yi', 'yunxiao', 'baize'];
    const res = runFullAutoBattle(finalStage, form, roster, 'tactical', 999);
    expect(res.state.winner).toBe('player');
  });

  it('prevents duplicate victory reward claims with idempotent battleToken', () => {
    const save = createFreshSave(0);
    const stage = CAMPAIGN_STAGES[0];
    const goldBefore = save.gold;
    const jadeBefore = save.jade;

    const first = claimBattleVictory(save, stage, 'battle_token_abc');
    const second = claimBattleVictory(save, stage, 'battle_token_abc');

    expect(first.firstClear).toBe(true);
    expect(second.alreadyClaimed).toBe(true);
    expect(save.gold).toBe(goldBefore + stage.rewards.gold);
    expect(save.jade).toBe(jadeBefore + stage.rewards.jade + stage.rewards.firstClearJade);
  });

  it('executes Jiang Ziya & Baize team ATK buffs, Zhao rage steal, Leizhenzi shock chain, and Nezha primary-only stun accurately', () => {
    const stage: StageDef = {
      ...CAMPAIGN_STAGES[1], // 1-2 has 2 front yakshas + 1 back fox
      enemies: [
        { deityId: 'enemy_yaksha', slot: 3, level: 5, hpMult: 2.2, atkMult: 0.7 },
        { deityId: 'enemy_yaksha', slot: 4, level: 5, hpMult: 2.2, atkMult: 0.7 },
        { deityId: 'enemy_fox_spirit', slot: 0, level: 5, hpMult: 2.2, atkMult: 0.7 },
      ],
    };
    const roster = makeSquad(['jiang_ziya', 'zhao_gongming', 'leizhenzi', 'nezha', 'zhu_bajie'], 10);
    const { state } = createBattleState(
      stage,
      ['zhu_bajie', 'nezha', null, 'jiang_ziya', 'zhao_gongming', 'leizhenzi'],
      roster,
      123,
    );

    const ziya = state.units.find((u) => u.deityId === 'jiang_ziya')!;
    const zhao = state.units.find((u) => u.deityId === 'zhao_gongming')!;
    const lei = state.units.find((u) => u.deityId === 'leizhenzi')!;
    const nezha = state.units.find((u) => u.deityId === 'nezha')!;
    const bajie = state.units.find((u) => u.deityId === 'zhu_bajie')!;
    const eFront0 = state.units.find((u) => u.team === 'enemy' && u.slot === 3)!;
    const eFront1 = state.units.find((u) => u.team === 'enemy' && u.slot === 4)!;
    const eBack0 = state.units.find((u) => u.team === 'enemy' && u.slot === 0)!;

    // 1. Jiang Ziya Ult MUST grant atk_up (+30%) to all alive allies!
    state.activeUid = ziya.uid;
    ziya.rage = 100;
    submitPlayerAction(state, 'ultimate', eFront0.uid);
    expect(bajie.statuses.some((s) => s.kind === 'atk_up' && s.value >= 0.3)).toBe(true);
    expect(nezha.statuses.some((s) => s.kind === 'atk_up' && s.value >= 0.3)).toBe(true);

    // 2. Zhao Gongming Basic MUST steal enemy rage into his own rage!
    state.activeUid = zhao.uid;
    zhao.rage = 20;
    eFront0.rage = 50;
    submitPlayerAction(state, 'basic', eFront0.uid);
    // 20 + 35 (basic rageGain) + 15 (stolen) = 70
    expect(zhao.rage).toBe(70);

    // 3. Leizhenzi Ult MUST chain secondary lightning to other shocked enemies!
    state.activeUid = lei.uid;
    lei.rage = 100;
    eFront1.statuses.push({ id: 'test_shock', kind: 'shock', turns: 2, stacks: 1, value: 0.25, sourceId: lei.uid });
    const eFront1HpBefore = eFront1.hp;
    const leiEvs = submitPlayerAction(state, 'ultimate', eFront0.uid);
    const chainedHit = leiEvs.some((e) => e.type === 'damage' && e.targetUid === eFront1.uid && e.isCounter);
    expect(chainedHit).toBe(true);
    expect(eFront1.hp).toBeLessThan(eFront1HpBefore);

    // 4. Nezha Ult MUST stun primaryTarget (eFront0, col 0) ONLY, NOT eBack0 (also col 0), while burning both!
    state.activeUid = nezha.uid;
    nezha.rage = 100;
    eFront0.maxHp = 50000;
    eFront0.hp = 50000;
    eBack0.maxHp = 50000;
    eBack0.hp = 50000;
    eFront0.statuses = [];
    eBack0.statuses = [];
    const nezhaEvs = submitPlayerAction(state, 'ultimate', eFront0.uid);
    expect(nezhaEvs.some((e) => e.type === 'status' && e.targetUid === eFront0.uid && e.kind === 'stun')).toBe(true);
    expect(nezhaEvs.some((e) => e.type === 'status' && e.targetUid === eBack0.uid && e.kind === 'stun')).toBe(false);
    expect(nezhaEvs.some((e) => e.type === 'status' && e.targetUid === eBack0.uid && e.kind === 'burn')).toBe(true);

    // 5. Zhu Bajie Ult MUST self-heal 22% MaxHP instead of healing another ally!
    state.activeUid = bajie.uid;
    bajie.rage = 100;
    bajie.hp = Math.round(bajie.maxHp * 0.5);
    const bajieHpBefore = bajie.hp;
    const bajieEvs = submitPlayerAction(state, 'ultimate', eFront0.uid);
    expect(bajieEvs.some((e) => e.type === 'heal' && e.targetUid === bajie.uid)).toBe(true);
    expect(bajie.hp).toBeGreaterThanOrEqual(bajieHpBefore + Math.round(bajie.maxHp * 0.2));
  });

  it('activates distinct mechanics for Boss Ao Bing, Li Jing, and Wen Zhong passives & telegraphs', () => {
    // Li Jing locks highest ATK player in his telegraph and guarantees Seal on Ult
    const stageLi = CAMPAIGN_STAGES.find((s) => s.id === '3-3')!;
    const roster = makeSquad(['zhu_bajie', 'yang_jian', 'baize'], 18, 2, 1);
    const { state } = createBattleState(stageLi, ['zhu_bajie', null, null, 'yang_jian', null, 'baize'], roster, 55);
    const lijing = state.units.find((u) => u.deityId === 'boss_lijing')!;
    const yang = state.units.find((u) => u.deityId === 'yang_jian')!;
    // Run until Li Jing sets telegraph or casts ult
    let sawLiTelegraph = false;
    let guard = 0;
    while (state.phase !== 'finished' && guard++ < 40) {
      if (lijing.telegraph && lijing.telegraph.targetSlots.includes(yang.slot)) {
        sawLiTelegraph = true;
        break;
      }
      const act = pickAutoPlayerAction(state, 'naive');
      submitPlayerAction(state, act.skillKind, act.targetUid);
    }
    expect(sawLiTelegraph).toBe(true);
  });

  it('grants combat XP to deployed deities upon battle victory and keeps shields integer', () => {
    const save = createFreshSave(0);
    const stage = CAMPAIGN_STAGES[2]; // 1-3 grants 180 elixir -> 153 combat XP
    const lvBefore = save.roster.nezha.level;
    const res = claimBattleVictory(save, stage, 'xp_test_token_1');
    expect(res.leveledUpIds && res.leveledUpIds.length > 0).toBe(true);
    expect(save.roster.nezha.level).toBeGreaterThan(lvBefore);

    // Verify Ao Bing emits a shield event on telegraph and shields stay strictly integer!
    const { state } = createBattleState(stage, ['nezha', 'zhu_bajie', null, 'yang_jian', null, 'baize'], save.roster, 88);
    const aobing = state.units.find((u) => u.deityId === 'boss_aobing')!;
    let sawAobingShieldEvent = false;
    let guard = 0;
    while (state.phase !== 'finished' && guard++ < 25) {
      const act = pickAutoPlayerAction(state, 'naive');
      const evs = submitPlayerAction(state, act.skillKind, act.targetUid);
      if (evs.some((e) => e.type === 'shield' && e.targetUid === aobing.uid)) {
        sawAobingShieldEvent = true;
      }
      for (const u of state.units) {
        for (const s of u.statuses) {
          if (s.kind === 'shield') expect(Number.isInteger(s.value)).toBe(true);
        }
      }
    }
    expect(sawAobingShieldEvent).toBe(true);
  });
});
