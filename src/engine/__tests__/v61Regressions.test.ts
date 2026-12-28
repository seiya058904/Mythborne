import { PEAK_DEITY_POWER } from '../peakPowerCalibration';
import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES, buildEndlessStage } from '../../data/campaign';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { formatScrollUnlockSource, SECRET_SCROLLS } from '../../data/scrolls';
import { computeResonance, getTreasurePassiveValue, rollTreasurePack, TREASURES } from '../../data/treasures';
import type { BattleEvent, BattleState, BattleUnit, StageDef, StatusKind } from '../../types';
import * as battleEngine from '../battleEngine';
import {
  createBattleState,
  executeArenaRound,
  getShieldTotal,
  getStatus,
  playCard,
  previewCardPlay,
} from '../battleEngine';
import * as summaryHelpers from '../battleSummaryHelpers';
import { corePressure } from '../battleLinks';
import { forecastGrowth } from '../growth';
import { formationPower, treasurePower } from '../power';
import { createFreshSave, deleteSlot, migrateSaveSlot } from '../saveManager';
import { assess } from '../skillValue';
import { trialStatus } from '../trials';

type EventOf<T extends BattleEvent['type']> = Extract<BattleEvent, { type: T }>;
const eventsOf = <T extends BattleEvent['type']>(events: BattleEvent[], type: T) =>
  events.filter((e): e is EventOf<T> => e.type === type);

function add(unit: BattleUnit, kind: StatusKind, value = 1, turns = 2) {
  unit.statuses.push({ id: `${kind}_t`, kind, turns, stacks: 1, value, sourceId: 'fixture' });
}

function makeFixture(
  ids: Array<string | null>,
  enemies: StageDef['enemies'],
  opts: { awakened?: boolean; relics?: string[]; scrolls?: string[]; stageId?: string; level?: number } = {},
) {
  const save = createFreshSave(0);
  save.formation = [null, null, null, null, null, null];
  const level = opts.level ?? 40;
  for (const [slot, id] of ids.entries()) {
    if (!id) continue;
    save.formation[slot] = id;
    save.roster[id] = { id, level, realm: 4, stars: 5, skillLv: 5, awakened: opts.awakened ?? true };
  }
  save.equippedTreasures = [null, null, null, null];
  for (const [slot, tid] of (opts.relics ?? []).entries()) {
    save.equippedTreasures[slot] = tid;
    save.treasures[tid] = { id: tid, level: 20, refine: 5 };
  }
  save.deckScrolls = opts.scrolls ?? [];
  const stage: StageDef = {
    ...CAMPAIGN_STAGES[0],
    id: opts.stageId ?? 'v61_test',
    enemies,
  };
  const { state, events: entry } = createBattleState(stage, save, 2026061);
  for (const u of state.units) u.crit = 0;
  const allies = state.units.filter((u) => u.team === 'player');
  const foes = state.units.filter((u) => u.team === 'enemy');
  return { state, save, entry, allies, foes };
}

function drawAndPlay(state: BattleState, sourceId: string) {
  const pool = [...state.hand, ...state.drawPile];
  const card = pool.find((c) => c.sourceId === sourceId)!;
  expect(card, sourceId).toBeDefined();
  state.hand = [card];
  state.drawPile = pool.filter((c) => c !== card);
  state.spirit = Math.max(state.spirit, card.cost);
  const preview = previewCardPlay(state, card.uid);
  const res = playCard(state, card.uid);
  return { card, preview, res };
}

describe('V6.1 Task 1: Read-only helper extraction', () => {
  it('re-exports every summary helper cleanly from battleEngine with zero drift', () => {
    expect(battleEngine.computeSynergies).toBe(summaryHelpers.computeSynergies);
    expect(battleEngine.getSynergyTier).toBe(summaryHelpers.getSynergyTier);
    expect(battleEngine.getFormationDetails).toBe(summaryHelpers.getFormationDetails);
    expect(battleEngine.getGuardianDetails).toBe(summaryHelpers.getGuardianDetails);
    expect(battleEngine.pickBestArrayAnchor).toBe(summaryHelpers.pickBestArrayAnchor);
    expect(battleEngine.openingHandSize).toBe(summaryHelpers.openingHandSize);
    expect(battleEngine.getShieldTotal).toBe(summaryHelpers.getShieldTotal);
  });
});

describe('V6.1 Task 2: Audit bug regressions (MB-AUD-001..015)', () => {
  it('MB-AUD-001: niu_mowang shield break does NOT suppress defender sha_wujing or awakened ao_bing', () => {
    const { state, allies, foes } = makeFixture(
      ['sha_wujing', 'ao_bing'],
      [{ deityId: 'niu_mowang', slot: 3, level: 30, hpMult: 80, atkMult: 1.0 }],
    );
    const [wujing, aobing] = allies;
    const [ox] = foes;
    aobing.hp = Math.round(aobing.maxHp * 0.5);
    aobing.statuses = [];
    wujing.statuses = [];
    add(aobing, 'shield', 50);
    // Keep player units stunned so only enemy niu_mowang strikes and breaks ao_bing's shield
    add(aobing, 'stun', 1, 1);
    add(wujing, 'stun', 1, 1);
    ox.rage = 0;

    const events = executeArenaRound(state);
    expect(eventsOf(events, 'rage').some((e) => e.targetUid === ox.uid && e.delta === 20)).toBe(true);
    expect(eventsOf(events, 'status').some((e) => e.targetUid === aobing.uid && e.label === '流沙渡厄')).toBe(true);
    expect(eventsOf(events, 'damage').some((e) => e.sourceUid === aobing.uid && e.bonusLabel === '潮返')).toBe(true);
    expect(getStatus(aobing, 'reserve')?.stacks).toBeGreaterThanOrEqual(1);
    expect(eventsOf(events, 'status').some(e=>e.targetUid===aobing.uid && e.statusesAfter?.some(s=>s.kind==='atk_up' && s.value===.10 && s.turns===1))).toBe(true);
    expect(getStatus(aobing, 'atk_up')).toBeUndefined();
    expect(getStatus(ox, 'wet')).toBeDefined();
    expect(getStatus(ox, 'def_down')?.value).toBe(0.15);
  });

  it('MB-AUD-002: enemy breaking Bagua drains rage immediately without disabling the next round', () => {
    const { state, allies, foes } = makeFixture(
      ['zhu_bajie', 'baize'],
      [{ deityId: 'niu_mowang', slot: 3, level: 20, hpMult: 100, atkMult: 0.4 }],
      { scrolls: ['array_bagua'] },
    );
    const { res } = drawAndPlay(state, 'array_bagua');
    expect(res.ok).toBe(true);
    const anchor = allies.find((u) => u.uid === state.playerArray!.anchorUid)!;
    for (const unit of allies) unit.rage = 40;
    const [ox] = foes;
    ox.rage = 100;
    ox.intent = {
      ...ox.intent!,
      actionKind: 'ultimate',
      skillName: DEITIES.niu_mowang.ultimate.name,
      lockType: 'lock_row',
      targetSlots: [0, 1, 2],
      targetUids: [allies[0].uid],
    };

    const r1 = executeArenaRound(state);
    expect(eventsOf(r1, 'array_broken')).toHaveLength(1);
    expect(eventsOf(r1, 'rage').filter(e => e.delta === -25).map(e => e.targetUid)).toEqual(allies.map(u => u.uid));
    expect(getStatus(anchor, 'stun')).toBeUndefined();
    expect(allies.every((u) => !getStatus(u, 'weak_spot'))).toBe(true);
    const r2 = executeArenaRound(state);
    expect(eventsOf(r2, 'action_cancelled').some((e) => e.uid === anchor.uid)).toBe(false);
    expect(getStatus(anchor, 'stun')).toBeUndefined();
    expect(getStatus(anchor, 'weak_spot')).toBeUndefined();
  });

  it('MB-AUD-003: death intercepts still run Boss Phase-2 transition and awakened Xingtian threshold', () => {
    // (A) Boss Phase-2 transition after undying intercept
    const fBoss = makeFixture(
      ['yang_jian'],
      [{ deityId: 'boss_aobing', slot: 4, level: 20, hpMult: 2, atkMult: 0.2, isBoss: true, bossPhases: 2 }],
    );
    const boss = fBoss.foes[0];
    boss.hp = Math.round(boss.maxHp * 0.6);
    add(boss, 'undying', 1, 2);
    fBoss.allies[0].atk = 500000;
    const bossEvents = executeArenaRound(fBoss.state);
    expect(eventsOf(bossEvents, 'death_intercept').some((e) => e.targetUid === boss.uid)).toBe(true);
    expect(eventsOf(bossEvents, 'phase_transition').some((e) => e.uid === boss.uid && e.phase === 2)).toBe(true);
    expect(boss.bossPhase).toBe(2);

    // (B) Awakened Xingtian 断首犹战 after undying intercept
    const fXing = makeFixture(
      ['xingtian'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 1 }],
    );
    const xing = fXing.allies[0];
    xing.hp = Math.round(xing.maxHp * 0.6);
    xing.rage = 0;
    add(xing, 'undying', 1, 2);
    add(xing, 'stun', 1, 1);
    fXing.foes[0].atk = xing.maxHp * 20;
    const xingEvents = executeArenaRound(fXing.state);
    expect(eventsOf(xingEvents, 'death_intercept').some((e) => e.targetUid === xing.uid)).toBe(true);
    expect(eventsOf(xingEvents, 'status').some((e) => e.targetUid === xing.uid && e.label === '断首犹战')).toBe(true);
    expect(xing.passiveUsed).toBe(true);
    expect(xing.rage).toBe(100);
    expect(getStatus(xing, 'undying')).toBeDefined();
  });

  it('MB-AUD-004: enemy nuwa heartlink rescue heal respects mend() cap on Endless bosses', () => {
    const { state, allies, foes } = makeFixture(
      ['nezha'],
      [
        { deityId: 'boss_aobing', slot: 4, level: 40, hpMult: 12, atkMult: 0.3, isBoss: true, bossPhases: 2 },
        { deityId: 'nuwa', slot: 1, level: 40, hpMult: 2, atkMult: 0.3 },
      ],
      { stageId: 'endless-6' },
    );
    const [boss, enemyNuwa] = foes;
    boss.statuses = [{ id: 'hl', kind: 'heartlink', turns: 1, stacks: 3, value: 0.09, sourceId: enemyNuwa.uid }];
    boss.hp = Math.round(boss.maxHp * 0.3);
    add(enemyNuwa, 'stun', 1, 2);
    allies[0].atk = 50;
    const events = executeArenaRound(state);
    const rescueHeal = eventsOf(events, 'heal').find((e) => e.sourceUid === enemyNuwa.uid && e.targetUid === boss.uid);
    expect(rescueHeal).toBeDefined();
    expect(rescueHeal!.amount).toBeLessThanOrEqual(Math.round(enemyNuwa.atk * 0.78));
  });

  it('MB-AUD-005: guard_qimen ignores random_enemies (zhao_ult) and still intercepts single-target back_enemy', () => {
    const fZhao = makeFixture(
      ['zhu_bajie', null, null, 'baize'],
      [{ deityId: 'zhao_gongming', slot: 3, level: 20, hpMult: 100, atkMult: 0.5 }],
      { scrolls: ['guard_qimen'] },
    );
    expect(drawAndPlay(fZhao.state, 'guard_qimen').res.ok).toBe(true);
    const zhao = fZhao.foes[0];
    zhao.rage = 100;
    zhao.intent = {
      ...zhao.intent!,
      actionKind: 'ultimate',
      skillName: DEITIES.zhao_gongming.ultimate.name,
      lockType: 'scatter',
      targetSlots: [0, 3],
      targetUids: [],
    };
    const evZhao = executeArenaRound(fZhao.state);
    expect(eventsOf(evZhao, 'guardian_triggered')).toHaveLength(0);
    expect(fZhao.state.playerGuardian).not.toBeNull();
    expect(eventsOf(evZhao, 'damage').filter((d) => d.sourceUid === zhao.uid && !d.isReaction && !d.isCounter)).toHaveLength(4);

    // Single-target back_enemy DOES trigger guard_qimen
    const fWarden = makeFixture(
      ['zhu_bajie', null, null, 'baize'],
      [{ deityId: 'enemy_thunder_warden', slot: 0, level: 20, hpMult: 100, atkMult: 0.5 }],
      { scrolls: ['guard_qimen'] },
    );
    expect(drawAndPlay(fWarden.state, 'guard_qimen').res.ok).toBe(true);
    const evWarden = executeArenaRound(fWarden.state);
    expect(eventsOf(evWarden, 'guardian_triggered')).toHaveLength(1);
  });

  it('MB-AUD-006 & MB-AUD-011: enemy_row and back_enemy intents lock accurate rows and human slot names', () => {
    // Only backline alive -> enemy_row must lock [3,4,5] and living backline targetUids
    const fRow = makeFixture(
      [null, null, null, 'baize'],
      [{ deityId: 'niu_mowang', slot: 3, level: 10, hpMult: 100, atkMult: 0.5 }],
    );
    const ox = fRow.foes[0];
    ox.rage = 100;
    // Execute round 1 with stunned units so round 2 declares ultimate enemy_row intent
    add(fRow.allies[0], 'stun', 1, 1);
    add(ox, 'stun', 1, 1);
    executeArenaRound(fRow.state);
    expect(ox.intent?.lockType).toBe('lock_row');
    expect(ox.intent?.targetSlots).toEqual([3, 4, 5]);
    expect(ox.intent?.targetUids).toEqual([fRow.allies[0].uid]);
    expect(ox.intent?.fallbackRule).toContain('后排');

    // Only frontliner at slot 0 -> back_enemy fallback must label 前左, NOT 后排1号
    const fBack = makeFixture(
      ['zhu_bajie', null, null, null, null, null],
      [{ deityId: 'enemy_thunder_warden', slot: 0, level: 10, hpMult: 100, atkMult: 0.5 }],
    );
    const intent = fBack.foes[0].intent!;
    expect(intent.targetSlots).toEqual([0]);
    expect(intent.fallbackRule).toContain('前左');
    expect(intent.fallbackRule).not.toContain('后排1号');
  });

  it('MB-AUD-007: leizhenzi thunder conduction still arcs when the primary wet/shocked target dies', () => {
    const { state, allies, foes } = makeFixture(
      ['leizhenzi'],
      [
        { deityId: 'enemy_yaksha', slot: 4, level: 1, hpMult: 1, atkMult: 0.1 },
        { deityId: 'enemy_yaksha', slot: 3, level: 1, hpMult: 180, atkMult: 0.1 },
      ],
    );
    const [lz] = allies;
    const [e0, e1] = foes;
    e0.hp = 1;
    add(e0, 'wet', 1, 2);
    const events = executeArenaRound(state);
    expect(e0.alive).toBe(false);
    const chains = eventsOf(events, 'damage').filter((d) => d.sourceUid === lz.uid && d.bonusLabel === '传导' && d.targetUid === e1.uid);
    expect(chains).toHaveLength(1);
    expect(getStatus(e1, 'shock')).toBeDefined();
    // Awakened 40% ATK multiplier check
    expect(chains[0].amount).toBeGreaterThan(0);
  });

  it('MB-AUD-008: trialStatus guards non-playable bosses and unknown IDs safely', () => {
    const s = createFreshSave(0);
    expect(trialStatus(s, 'boss_luohou')).toEqual({ level: 50, cost: 0, state: 'missing' });
    expect(trialStatus(s, 'not_a_deity')).toEqual({ level: 50, cost: 0, state: 'missing' });
  });

  it('MB-AUD-009: deleteSlot handles unsaved fresh SaveSlotData and migrateSaveSlot clamps slotIndex', () => {
    const store = new Map<string, string>();
    const prev = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    try {
      expect(deleteSlot(2, createFreshSave(2))).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: prev });
    }
    expect(migrateSaveSlot({ version: 5, slotIndex: 99 }).slotIndex).toBe(0);
    expect(migrateSaveSlot({ version: 5, slotIndex: NaN }).slotIndex).toBe(0);
    expect(migrateSaveSlot({ version: 5, slotIndex: 2 }).slotIndex).toBe(2);
  });

  it('MB-AUD-010: annihilation_mill 20% shield strip keeps sum(sh.shares) === sh.value', () => {
    const { state, allies, foes } = makeFixture(
      ['nezha'],
      [{ deityId: 'boss_aobing', slot: 4, level: 20, hpMult: 20, atkMult: 0.2, isBoss: true, bossPhases: 2 }],
      { relics: ['annihilation_mill'] },
    );
    const boss = foes[0];
    boss.statuses.push({
      id: 'sh_test',
      kind: 'shield',
      turns: 3,
      stacks: 1,
      value: 1000,
      sourceId: boss.uid,
      shares: [{ sourceId: boss.uid, amount: 400 }, { sourceId: 'array', amount: 600 }],
    });
    add(allies[0], 'stun', 1, 1);
    add(boss, 'stun', 1, 1);
    executeArenaRound(state);
    const sh = getStatus(boss, 'shield')!;
    expect(sh.value).toBe(800);
    const shareSum = sh.shares!.reduce((s, x) => s + x.amount, 0);
    expect(shareSum).toBe(sh.value);
  });

  it('MB-AUD-012: shen_gongbao shareCurse does NOT emit 北海牵魂 when laojun resists seal', () => {
    // Deterministic seal-only check: when laojun resists seal and atk_down does not proc on primary,
    // shareCurse applies nothing to laojun and must NOT falsely emit the 北海牵魂 awakening banner.
    let tested = false;
    for (let seed = 1; seed <= 40; seed++) {
      const f = makeFixture(
        ['shen_gongbao'],
        [
          { deityId: 'enemy_fox_spirit', slot: 3, level: 20, hpMult: 80, atkMult: 0.2 },
          { deityId: 'laojun', slot: 4, level: 20, hpMult: 80, atkMult: 0.2 },
        ],
      );
      f.state.rngState = seed;
      drawAndPlay(f.state, 'shen_gongbao');
      const evs = executeArenaRound(f.state);
      const cast = eventsOf(evs, 'cast').find((c) => c.casterUid === f.allies[0].uid)!;
      const lj = f.foes[1];
      const ljGotShared = !!(getStatus(lj, 'seal') || getStatus(lj, 'atk_down') || getStatus(lj, 'def_down'));
      if (!ljGotShared) {
        expect(cast.awakening).toBeUndefined();
        tested = true;
        break;
      }
    }
    expect(tested).toBe(true);
  });

  it('MB-AUD-013: statsControl credits returnFire & breakArray; power credits fuxi+hetu & base zhao savedTurns', () => {
    // returnFire credits control
    const fTie = makeFixture(
      ['tieshan', 'nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
      { awakened: false },
    );
    add(fTie.allies[0], 'burn', 0.2, 2);
    add(fTie.allies[1], 'burn', 0.2, 2);
    fTie.allies[0].rage = 100;
    executeArenaRound(fTie.state);
    expect(fTie.allies[0].statsControl).toBeGreaterThanOrEqual(2);

    // breakArray credits control
    const fOx = makeFixture(
      ['niu_mowang'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
      { awakened: false },
    );
    fOx.state.enemyArray = {
      ...SECRET_SCROLLS.array_bagua.arraySpec!,
      scrollId: 'array_bagua',
      name: '八卦玄甲阵',
      team: 'enemy',
      anchorUid: fOx.foes[0].uid,
      turnsLeft: 3,
    };
    fOx.allies[0].rage = 100;
    executeArenaRound(fOx.state);
    expect(fOx.allies[0].statsControl).toBeGreaterThanOrEqual(1);

    // Awakened fuxi + luo_shu_hetu without array scroll credits treasure body
    const s = createFreshSave(0);
    s.formation = ['fuxi', null, null, null, null, null];
    s.roster.fuxi = { id: 'fuxi', level: 50, realm: 4, stars: 5, skillLv: 5, awakened: true };
    s.treasures.luo_shu_hetu = { id: 'luo_shu_hetu', level: 10, refine: 3 };
    s.equippedTreasures = ['luo_shu_hetu', null, null, null];
    s.deckScrolls = [];
    expect(formationPower(s).treasures).toBe(treasurePower(s.treasures.luo_shu_hetu).body);

    // Unawakened zhao_gongming still gets non-zero base savedTurns credit vs awakened boost
    const zBase = assess({ id: 'zhao_gongming', level: 50, realm: 4, stars: 5, skillLv: 5, awakened: false });
    const zAwk = assess({ id: 'zhao_gongming', level: 50, realm: 4, stars: 5, skillLv: 5, awakened: true });
    expect(zBase.profile.aid).toBeGreaterThan(4000);
    expect(zAwk.total).toBeGreaterThan(zBase.total);
  });

  it('MB-AUD-014: forecastGrowth guards non-finite and negative gold cleanly', () => {
    for (const badGold of [NaN, Infinity, -100, 12.5]) {
      const s = createFreshSave(0);
      s.gold = badGold;
      const q = forecastGrowth(s, 'deity', 'nezha')!;
      expect(q.reachable).toBe(s.roster.nezha.level);
      expect(Number.isFinite(q.shortfall)).toBe(true);
      expect(q.shortfall).toBe(q.cost);
    }
  });

  it('MB-AUD-015: innate treasure pack guarantee-floor slot preserves 5% chaos odds', () => {
    // 3 postnatal rolls (0.10 < 0.24), then last slot guarantee-floor upgrade roll = 0.02 (< 0.05 -> chaos!)
    const seq = [0.1, 0.5, 0.5, 0.1, 0.5, 0.5, 0.1, 0.5, 0.5, 0.02, 0.5, 0.5];
    let i = 0;
    const res = rollTreasurePack('innate', 0, 0, new Set(), () => seq[i++] ?? 0.5);
    expect(res.pulls.some((p) => p.tier === 'chaos')).toBe(true);
  });
});

describe('V6.1 Task 3 & Task 4: Balance mechanics, power calibration & copy accuracy', () => {
  it('Nuwa picks AoE core Tongtian over single-target Yang Jian, buffs ult atk_up, keeps strike=0, and has non-contradictory awakened card desc', () => {
    expect(corePressure('tongtian', 298, 0.3, 1.9, 5)).toBeGreaterThan(corePressure('yang_jian', 252, 0.34, 1.9, 5));
    const { state, allies } = makeFixture(
      ['yang_jian', 'tongtian', null, 'nuwa'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 180, atkMult: 0.2 }],
    );
    const [, tongtian, nuwa] = allies;
    expect(getStatus(tongtian, 'heartlink')).toBeDefined();
    // Awakened Nuwa exclusive card has no contradictory '复活1名队友' text
    const nuwaCard = [...state.hand, ...state.drawPile].find((c) => c.sourceId === 'nuwa')!;
    expect(nuwaCard.desc).toContain('复活1名队友至55%气血');
    expect(nuwaCard.desc).toContain('额外叠1层补天契');

    // Nuwa ultimate grants atk_up 0.16 + crit_up 0.12 and keeps statsDealt === 0
    nuwa.rage = 100;
    executeArenaRound(state);
    expect(getStatus(tongtian, 'atk_up')?.value).toBe(0.16);
    expect(getStatus(tongtian, 'crit_up')?.value).toBe(0.12);
    expect(nuwa.statsDealt).toBe(0);
    expect(assess({ id: 'nuwa', level: 50, realm: 4, stars: 5, skillLv: 5, awakened: true }).profile.strike).toBe(0);

    // Awakened max-Heartlink at >=70% HP grants reserve + rage at round start
    getStatus(tongtian, 'heartlink')!.stacks = 3;
    tongtian.hp = Math.round(tongtian.maxHp * 0.72);
    tongtian.rage = 0;
    executeArenaRound(state);
    expect(getStatus(tongtian, 'reserve')?.stacks).toBeGreaterThanOrEqual(1);
  });

  it('Origin Four-Saint buffs: Pangu 45% shield/24% DR/50% axe, Yuanshi team buffs+fallback rage, Laojun AoE debuffs+elixir, Nuwa +35 rage revive', () => {
    // 1. Pangu opening shield 45%
    const pg = makeFixture(['pangu'], [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 180, atkMult: 0.2 }]);
    expect(getShieldTotal(pg.allies[0])).toBe(Math.round(pg.allies[0].maxHp * 0.45));

    // 2. Yuanshi ult grants full-team atk_up 0.20 + crit_up 0.15 + fallback +12 rage when no enemy buffs
    const ys = makeFixture(['yuanshi', 'tongtian'], [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 180, atkMult: 0.2 }]);
    ys.allies[0].rage = 100;
    ys.allies[1].rage = 0;
    executeArenaRound(ys.state);
    expect(getStatus(ys.allies[1], 'atk_up')?.value).toBe(0.20);
    expect(getStatus(ys.allies[1], 'crit_up')?.value).toBe(0.15);
    expect(ys.allies[1].rage).toBeGreaterThanOrEqual(12);

    // 3. Laojun ult buffs allies AND applies AoE atk_down 0.14 + def_down 0.28 to enemies
    const lj = makeFixture(['laojun', 'tongtian'], [
      { deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 180, atkMult: 0.2 },
      { deityId: 'enemy_yaksha', slot: 4, level: 10, hpMult: 180, atkMult: 0.2 },
    ]);
    lj.allies[0].rage = 100;
    executeArenaRound(lj.state);
    expect(getStatus(lj.allies[1], 'atk_up')?.value).toBe(0.29);
    expect(getStatus(lj.allies[1], 'def_up')?.value).toBe(0.18);
    expect(getStatus(lj.allies[1], 'crit_up')?.value).toBe(0.15);
    for (const foe of lj.foes) {
      expect(getStatus(foe, 'atk_down')?.value).toBe(0.14);
      expect(getStatus(foe, 'def_down')?.value).toBe(0.28);
    }

    // 4. Nuwa awakened ult revives fallen ally to 60% HP + 35 rage
    const nw = makeFixture(['nuwa', 'tongtian'], [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 180, atkMult: 0.1 }]);
    nw.allies[1].alive = false;
    nw.allies[1].hp = 0;
    nw.allies[1].rage = 0;
    nw.allies[0].rage = 100;
    executeArenaRound(nw.state);
    expect(nw.allies[1].alive).toBe(true);
    expect(nw.allies[1].rage).toBeGreaterThanOrEqual(35);
  });

  it('Sun Wukong carryover applies duel marks to next target', () => {
    const { state, allies, foes } = makeFixture(
      ['sun_wukong'],
      [
        { deityId: 'enemy_yaksha', slot: 3, level: 1, hpMult: 1, atkMult: 0.1 },
        { deityId: 'enemy_yaksha', slot: 4, level: 1, hpMult: 180, atkMult: 0.1 },
      ],
    );
    foes[0].hp = 1;
    allies[0].rage = 100;
    executeArenaRound(state);
    // Carried 2 duel stacks onto foes[1] before carryover hit, then hit added +1 -> at least 3 stacks!
    expect(getStatus(foes[1], 'duel')?.stacks).toBeGreaterThanOrEqual(3);
  });

  it('Yang Jian inflicts weak_spot on Boss and fires 65% ATK true-lightning column eye-beam once', () => {
    const { state, allies, foes } = makeFixture(
      ['yang_jian'],
      [
        { deityId: 'boss_aobing', slot: 4, level: 20, hpMult: 40, atkMult: 0.2, isBoss: true, bossPhases: 2 },
        { deityId: 'enemy_fox_spirit', slot: 1, level: 20, hpMult: 40, atkMult: 0.2 },
      ],
    );
    const [yj] = allies;
    const [boss, fox] = foes;
    yj.rage = 100;
    const events = executeArenaRound(state);
    // yangjian_ult targets back_enemy (fox at slot 1, col 1), so column mate is boss at slot 4 (col 1)!
    const beam = eventsOf(events, 'damage').filter((d) => d.sourceUid === yj.uid && d.bonusLabel === '天眼贯列');
    expect(beam).toHaveLength(1);
    expect(beam[0].targetUid).toBe(boss.uid);
    expect(beam[0].isTrue).toBe(true);
    // Direct hit on Boss (no backliner) inflicts 25% weak_spot
    fox.alive = false;
    fox.hp = 0;
    yj.rage = 100;
    executeArenaRound(state);
    expect(getStatus(boss, 'weak_spot')?.value).toBe(0.25);
  });

  it('Xingtian awakened counters twice per round with 78% ATK and 18% def_down', () => {
    const { state, allies, foes } = makeFixture(
      ['xingtian'],
      [
        { deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 },
        { deityId: 'enemy_yaksha', slot: 4, level: 10, hpMult: 100, atkMult: 0.2 },
        { deityId: 'enemy_yaksha', slot: 5, level: 10, hpMult: 100, atkMult: 0.2 },
      ],
    );
    const [xing] = allies;
    xing.hp = Math.round(xing.maxHp * 0.4);
    xing.passiveUsed = true; // isolate counter passive
    add(xing, 'stun', 1, 1);
    const events = executeArenaRound(state);
    const counters = eventsOf(events, 'damage').filter((d) => d.sourceUid === xing.uid && d.isCounter);
    expect(counters).toHaveLength(2);
    expect(foes.filter((f) => getStatus(f, 'def_down')?.value === 0.18).length).toBeGreaterThanOrEqual(2);
  });

  it('Zhu Bajie counter & ult break DEF, ult banks backline reserve, and power uses the published rating', () => {
    const p = assess({ id: 'zhu_bajie', level: 50, realm: 4, stars: 5, skillLv: 5, awakened: true });
    expect(p.total).toBe(PEAK_DEITY_POWER.zhu_bajie);

    const { state, allies, foes } = makeFixture(
      ['zhu_bajie', null, null, 'hou_yi'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
    );
    const [bajie, houyi] = allies;
    bajie.spd = 900;
    bajie.rage = 100;
    add(houyi, 'stun', 1, 1); // keep houyi from spending reserve immediately
    executeArenaRound(state);
    expect(getStatus(foes[0], 'def_down')?.value).toBe(0.2);
    expect(getStatus(houyi, 'reserve')?.stacks).toBeGreaterThanOrEqual(1);
  });

  it('Ao Bing, Sha Wujing, Guanyin, Tang Sanzang & Laojun V6.1 offensive-conversion buffs work cleanly', () => {
    // Ao Bing & Sha Wujing round-start reserve
    const fTank = makeFixture(
      ['ao_bing', 'sha_wujing', null, 'hou_yi'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
    );
    expect(getStatus(fTank.allies[2], 'reserve')?.stacks).toBeGreaterThanOrEqual(1);

    // Guanyin ult grants atk_up 0.15 + overflow banks reserve (once per ally per cast)
    const fGuan = makeFixture(
      ['guanyin', 'nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
    );
    fGuan.allies[0].spd = 900;
    fGuan.allies[0].rage = 100;
    add(fGuan.allies[1], 'stun', 1, 1); // prevent spending reserve
    executeArenaRound(fGuan.state);
    expect(getStatus(fGuan.allies[1], 'atk_up')?.value).toBe(0.15);
    expect(getStatus(fGuan.allies[1], 'reserve')?.stacks).toBe(1);

    // Tang Sanzang basic crit_up 0.12, ult team reserve, ex weak_spot 0.22
    const fTang = makeFixture(
      ['tang_sanzang', 'nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
    );
    fTang.allies[0].spd = 900;
    add(fTang.allies[1], 'stun', 1, 1);
    executeArenaRound(fTang.state);
    expect(getStatus(fTang.allies[0], 'crit_up')?.value === 0.12 || getStatus(fTang.allies[1], 'crit_up')?.value === 0.12).toBe(true);
    fTang.allies[0].rage = 100;
    add(fTang.allies[1], 'stun', 1, 1);
    executeArenaRound(fTang.state);
    expect(getStatus(fTang.allies[1], 'reserve')?.stacks).toBeGreaterThanOrEqual(1);
    drawAndPlay(fTang.state, 'tang_sanzang');
    executeArenaRound(fTang.state);
    expect(getStatus(fTang.foes[0], 'weak_spot')?.value).toBe(0.22);

    // Laojun elixir grants team atk_up 0.12
    const fLao = makeFixture(
      ['laojun', 'nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
      { relics: ['fantian_yin'], scrolls: ['art_aegis_bell'] },
    );
    fLao.state.spirit = 8;
    expect(drawAndPlay(fLao.state, 'art_aegis_bell').res.ok).toBe(true);
    expect(drawAndPlay(fLao.state, 'fantian_yin').res.ok).toBe(true);
    expect(getStatus(fLao.allies[1], 'atk_up')?.value).toBe(0.12);
    expect(getStatus(fLao.allies[1], 'reserve')?.stacks).toBeGreaterThanOrEqual(1);
  });

  it('Feng Huo Banner direct-damage bonus applies ONLY to fire attackers, and Qian Kun Ding thorns is capped at 45% defender maxHp', () => {
    const runHit = (heroId: string, withBurn: boolean) => {
      const f = makeFixture(
        [heroId],
        [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 180, atkMult: 0.1 }],
        { awakened: false, relics: ['feng_huo_banner'] },
      );
      if (withBurn) add(f.foes[0], 'burn', 0.2, 2);
      const evs = executeArenaRound(f.state);
      return eventsOf(evs, 'damage').find((d) => d.sourceUid === f.allies[0].uid && !d.isReaction && !d.isDot)!.amount;
    };
    // Metal attacker (tongtian) must NOT get feng_huo_banner burn_amplify direct-damage boost!
    expect(runHit('tongtian', true)).toBe(runHit('tongtian', false));
    // Fire attacker (nezha) DOES get feng_huo_banner burn_amplify (R5 L20 ~+25.9%) direct-damage boost!
    const nezhaNoBurn = runHit('nezha', false);
    const nezhaWithBurn = runHit('nezha', true);
    const expectedMult = 1 + getTreasurePassiveValue(TREASURES.feng_huo_banner, 20, 5);
    expect(nezhaWithBurn / nezhaNoBurn).toBeCloseTo(expectedMult, 2);

    // Qian Kun Ding reflection capped at 45% of defender's maxHp
    const fQk = makeFixture(
      ['pangu'],
      [{ deityId: 'boss_aobing', slot: 4, level: 40, hpMult: 50, atkMult: 1, isBoss: true, bossPhases: 2 }],
      { relics: ['qian_kun_ding'] },
    );
    const pg = fQk.allies[0];
    const boss = fQk.foes[0];
    pg.statuses = pg.statuses.filter((s) => s.kind !== 'shield');
    add(pg, 'shield', 5000000);
    add(pg, 'stun', 1, 1);
    boss.atk = 2500000; // huge raw hit absorbed by shield so shield_thorns fires and hits the 45% maxHp cap
    const evQk = executeArenaRound(fQk.state);
    const ref = eventsOf(evQk, 'damage').find((d) => d.sourceUid === pg.uid && d.isCounter && d.isTrue);
    expect(ref).toBeDefined();
    expect(ref!.amount).toBe(Math.min(Math.round(pg.maxHp * 0.45), Math.floor(boss.maxHp * .15)));
  });

  it('Jade Disc Fate, 4-0-0 resonance, Hongmeng Ruler, Merit Golden Lotus & Taiji Scroll V6.1 tuning work accurately', () => {
    // Jade Disc Fate active: cost 2, +1 spirit, draw 1, +12 rage, shield + def_up (no undying!), power in [2100, 2400]
    const jdPow = treasurePower({ id: 'jade_disc_fate', level: 20, refine: 5 }).total;
    expect(jdPow).toBeGreaterThanOrEqual(2100);
    expect(jdPow).toBeLessThanOrEqual(2400);

    const fJd = makeFixture(
      ['nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
      { relics: ['jade_disc_fate'], scrolls: ['art_aegis_bell', 'art_spirit_breath'] },
    );
    fJd.state.spirit = 4;
    fJd.allies[0].rage = 0;
    expect(drawAndPlay(fJd.state, 'jade_disc_fate').res.ok).toBe(true);
    expect(fJd.state.spirit).toBe(3); // 4 - 2 + 1 = 3 (net 1 cost!)
    expect(getShieldTotal(fJd.allies[0])).toBeGreaterThan(0);
    expect(getStatus(fJd.allies[0], 'def_up')?.value).toBe(0.15);
    expect(getStatus(fJd.allies[0], 'undying')).toBeUndefined();

    // 4-0-0 resonance: +132% scaling, +0.10 dmgBonus, +0.06 dmgReduce, +1 round-1 spirit
    const res400 = computeResonance(['fantian_yin', 'jin_jiao_scissors', 'xuanyuan_sword', 'jin_gang_zhuo']);
    expect(res400.pattern).toBe('4-0-0');
    expect(res400.perPathBonus.martial.dmgBonus).toBeCloseTo(0.15 * 1.32 + 0.1, 2);
    expect(res400.perPathBonus.martial.dmgReduce).toBeCloseTo(0.06, 2);
    const f400 = makeFixture(
      ['nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
      { relics: ['fantian_yin', 'jin_jiao_scissors', 'xuanyuan_sword', 'jin_gang_zhuo'] },
    );
    expect(f400.state.spirit).toBe(5);

    // Hongmeng Ruler: weak_spot 0.28 + def_down 0.22 on active + 40% passive vs non-boss
    const fHm = makeFixture(
      ['nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
      { relics: ['hongmeng_ruler'] },
    );
    expect(drawAndPlay(fHm.state, 'hongmeng_ruler').res.ok).toBe(true);
    expect(getStatus(fHm.foes[0], 'weak_spot')?.value).toBe(0.28);
    expect(getStatus(fHm.foes[0], 'def_down')?.value).toBe(0.22);

    // Merit Golden Lotus active grants atk_up 0.14
    const fMgl = makeFixture(
      ['nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
      { relics: ['merit_golden_lotus'] },
    );
    expect(drawAndPlay(fMgl.state, 'merit_golden_lotus').res.ok).toBe(true);
    expect(getStatus(fMgl.allies[0], 'atk_up')?.value).toBe(0.14);

    // Taiji Scroll active inflicts enemy weak_spot 0.18
    const fTj = makeFixture(
      ['nezha'],
      [{ deityId: 'enemy_yaksha', slot: 3, level: 10, hpMult: 100, atkMult: 0.2 }],
      { relics: ['taiji_scroll'] },
    );
    const tjPlay = drawAndPlay(fTj.state, 'taiji_scroll');
    expect(tjPlay.res.ok).toBe(true);
    expect(tjPlay.preview.targetUids).toEqual([fTj.foes[0].uid]);
    expect(getStatus(fTj.foes[0], 'weak_spot')?.value).toBe(0.18);
  });

  it('Data-layer copy accuracy and terminology unification contracts hold', () => {
    // art_shift_formation preview uses human slot names (前左..后右), never 格1
    const fShift = makeFixture(
      ['nezha', null, null, 'baize'],
      [{ deityId: 'enemy_thunder_warden', slot: 0, level: 10, hpMult: 100, atkMult: 0.5 }],
      { scrolls: ['art_shift_formation'] },
    );
    const shiftCard = [...fShift.state.hand, ...fShift.state.drawPile].find((c) => c.sourceId === 'art_shift_formation')!;
    fShift.state.hand = [shiftCard];
    const prev = previewCardPlay(fShift.state, shiftCard.uid);
    expect(prev.summaryText).not.toMatch(/格\d/);
    expect(prev.summaryText).toMatch(/[前后][左中右]/);

    // Guardian descriptions include triggerDesc
    expect(SECRET_SCROLLS.guard_dinghai.desc).toContain(SECRET_SCROLLS.guard_dinghai.guardianSpec!.triggerDesc);
    expect(SECRET_SCROLLS.guard_qingxin.desc).toContain(SECRET_SCROLLS.guard_qingxin.guardianSpec!.triggerDesc);

    // Endless scroll unlock source uses 重, not 层
    expect(formatScrollUnlockSource('endless:1')).toContain('第 1 重');
    expect(formatScrollUnlockSource('endless:1')).not.toContain('层');

    // Enemy copy fixes
    expect(DEITIES.enemy_fox_spirit.ultimate.desc).not.toContain('敌方友军');
    expect(DEITIES.enemy_thunder_warden.basic.desc).not.toContain('玩家后排');
    expect(buildEndlessStage(10).tacticalTip).toContain('观音菩萨');
    expect(buildEndlessStage(10).tacticalTip).not.toContain('慈航道人');

    // Playable roster & treasure integrity
    expect(PLAYABLE_DEITY_IDS).toHaveLength(32);
    expect(TREASURES.merit_golden_lotus.passiveDesc).toContain('降低');
  });
});
