import {
  createBattleState,
  executeArenaRound,
  getStatus,
  planAutoTurn,
  playCard,
} from '../../src/engine/battleEngine';
import { DEITIES } from '../../src/data/deities';
import { AWAKENING_GIFTS } from '../../src/data/ascendantSkills';
import { ALL_SCROLL_IDS } from '../../src/data/scrolls';
import { buildEndlessStage } from '../../src/data/campaign';
import { createFreshSave } from '../../src/engine/saveManager';
import { applyGrowthRank } from '../../src/engine/progression';
import type { OwnedDeity, OwnedTreasure, SaveSlotData, StageDef } from '../../src/types';

function mkHero(id: string, level: number, awakened: boolean): OwnedDeity {
  const o: OwnedDeity = { id, level, stars: 1, realm: 0, skillLv: 1, ...(awakened ? { awakened: true } : {}) };
  applyGrowthRank(o);
  return o;
}
function mkRelic(id: string, level: number): OwnedTreasure {
  const t: OwnedTreasure = { id, level, refine: 1 };
  applyGrowthRank(t);
  return t;
}
function mkSave(formation: Array<string | null>, treasures: Array<string | null>, scrolls: string[], level = 50, awakened = true): SaveSlotData {
  const s = createFreshSave(0);
  s.roster = {};
  for (const id of formation) if (id) s.roster[id] = mkHero(id, level, awakened);
  s.formation = [...formation, null, null, null, null, null, null].slice(0, 6);
  s.treasures = {};
  for (const tid of treasures) if (tid) s.treasures[tid] = mkRelic(tid, 1);
  s.equippedTreasures = [treasures[0] ?? null, treasures[1] ?? null, treasures[2] ?? null, treasures[3] ?? null];
  s.unlockedScrolls = [...ALL_SCROLL_IDS];
  s.deckScrolls = scrolls.slice(0, 4);
  return s;
}

// 1. Fixed TEST A: Awakened Xingtian takes a SINGLE lethal hit while having undying (or tishen_straw_doll) -> saved to 24% HP -> 断首犹战 FAILS to trigger!
{
  const save = mkSave(['xingtian', null, null, null, null, null], [], [], 50, true);
  const stage: StageDef = {
    id: '1-1', chapter: 1, stageNum: 1, name: 'xingtian_lethal_undying', scene: 'east_sea',
    recommendedLv: 50, tacticalTip: '',
    enemies: [{ deityId: 'enemy_yaksha', slot: 4, level: 50, hpMult: 5, atkMult: 150 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 505);
  const xt = state.units.find((u) => u.deityId === 'xingtian')!;
  xt.hp = Math.round(xt.maxHp * 0.6);
  xt.statuses.push({ id: 'u1', kind: 'undying', turns: 2, stacks: 1, value: 1, sourceId: xt.uid });
  xt.statuses.push({ id: 's1', kind: 'stun', turns: 1, stacks: 1, value: 1, sourceId: 'e_0_enemy_yaksha' });
  const evs = executeArenaRound(state);
  const dmgs = evs.filter((e) => e.type === 'damage' && e.targetUid === xt.uid);
  const intercept = evs.find((e) => e.type === 'death_intercept' && e.targetUid === xt.uid);
  const gift = evs.find((e) => e.type === 'status' && e.targetUid === xt.uid && e.label === AWAKENING_GIFTS.xingtian.name);
  console.log('FIXED TEST A (Xingtian single lethal hit saved by undying to 24% HP skips 断首犹战):', {
    hitCount: dmgs.length,
    dmg: dmgs[0]?.type === 'damage' ? dmgs[0].amount : 0,
    intercepted: !!intercept,
    hpAfter: `${xt.hp}/${xt.maxHp} (${Math.round(xt.hp * 100 / xt.maxHp)}%)`,
    rageAfter: xt.rage,
    giftTriggered: !!gift,
    passiveUsed: xt.passiveUsed,
    hasUndyingAfter: !!getStatus(xt, 'undying'),
  });
}

// 2. Fixed TEST B: Shen Gongbao awakening 北海牵魂 marks cast.awakening when laojun is the ONLY other enemy and resists seal!
{
  const save = mkSave(['shen_gongbao', null, null, null, null, null], [], [], 50, true);
  const stage: StageDef = {
    id: 'endless-3', chapter: 6, stageNum: 3, name: 'gongbao_share_repro', scene: 'east_sea',
    recommendedLv: 50, tacticalTip: '',
    enemies: [
      { deityId: 'enemy_fox_spirit', slot: 1, level: 50, hpMult: 50, atkMult: 0.1 }, // support priority 0, slot 1 -> primary target!
      { deityId: 'laojun', slot: 4, level: 50, hpMult: 50, atkMult: 0.1 }, // slot 4 -> secondary, immune to seal!
    ],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  let found = false;
  for (let sd = 1; sd < 50; sd++) {
    const { state: st } = createBattleState(stage, save, sd);
    const ex = [...st.hand, ...st.drawPile].find((c) => c.sourceId === 'shen_gongbao')!;
    if (!st.hand.includes(ex)) { st.drawPile = st.drawPile.filter((c) => c !== ex); st.hand.push(ex); }
    playCard(st, ex.uid);
    const evs = executeArenaRound(st);
    const cast = evs.find((e) => e.type === 'cast' && e.deityId === 'shen_gongbao');
    const lj = st.units.find((u) => u.deityId === 'laojun')!;
    const ljGotAny = evs.some((e) => e.type === 'status' && e.targetUid === lj.uid && e.applied);
    if (cast?.type === 'cast' && cast.awakening && !ljGotAny) {
      console.log('FIXED TEST B (Shen Gongbao false awakening label when laojun resists seal):', {
        seed: sd, awakening: cast.awakening, targetUids: cast.targetUids, laojunReceivedAnyStatus: ljGotAny,
      });
      found = true;
      break;
    }
  }
  if (!found) console.log('FIXED TEST B: not triggered');
}

// 3. Fixed TEST F1: autoPlanner 3-1-0 duo refund order with spirit=4 and a 1-cost follow-up card!
{
  const save = mkSave(['sun_wukong', 'pangu', null, 'fuxi', 'hou_yi', null],
    ['fantian_yin', 'jin_jiao_scissors', 'xuanyuan_sword', 'ren_shen_branch'], [], 30, false);
  const stage = buildEndlessStage(1);
  const { state } = createBattleState(stage, save, 2001);
  const all = [...state.hand, ...state.drawPile];
  const wkCard = all.find((c) => c.sourceId === 'sun_wukong')!; // martial, cost 2
  const fxCard = all.find((c) => c.sourceId === 'fuxi')!; // mystic, cost 2
  const hyCard = all.find((c) => c.sourceId === 'hou_yi')!; // martial, cost 1
  state.hand = [fxCard, hyCard, wkCard]; // Put secondary first
  state.drawPile = all.filter((c) => c !== wkCard && c !== fxCard && c !== hyCard);
  state.spirit = 4; // Primary(2)->Secondary(2,+1 refund)->HouYi(1) = 4 spirit total! Other orders can't play all 3!
  const plan = planAutoTurn(state);
  console.log('FIXED TEST F1 (autoPlanner 3-1-0 duo refund with spirit=4):', {
    resonance: state.resonance.pattern,
    plannedSeq: plan.sequence.map((uid) => state.hand.find((c) => c.uid === uid)?.sourceId),
  });
}

// 4. Verify REPRO 4 damage comparison: zhao_ult WITHOUT guard_qimen vs WITH guard_qimen (when tank has no shield)
{
  const saveNoG = mkSave(['zhu_bajie', null, null, 'baize', 'yunxiao', null], [], [], 25, false);
  const saveWithG = mkSave(['zhu_bajie', null, null, 'baize', 'yunxiao', null], [], ['guard_qimen'], 25, false);
  const stage: StageDef = {
    id: 'endless-5', chapter: 6, stageNum: 5, name: 'qimen_cmp', scene: 'east_sea',
    recommendedLv: 25, tacticalTip: '',
    enemies: [{ deityId: 'zhao_gongming', slot: 3, level: 25, hpMult: 5.0, atkMult: 1.5 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const run = (s: SaveSlotData, playG: boolean) => {
    const { state } = createBattleState(stage, s, 404);
    if (playG) {
      const g = [...state.hand, ...state.drawPile].find((c) => c.sourceId === 'guard_qimen')!;
      if (!state.hand.includes(g)) { state.drawPile = state.drawPile.filter((c) => c !== g); state.hand.push(g); }
      playCard(state, g.uid);
    }
    const zhao = state.units.find((u) => u.deityId === 'zhao_gongming')!;
    zhao.rage = 100;
    zhao.intent = {
      uid: zhao.uid, actionKind: 'ultimate', skillName: DEITIES.zhao_gongming.ultimate.name,
      desc: '', vfx: 'zhao_pearls', lockType: 'scatter', targetUids: [], targetSlots: [0, 3, 4],
      fallbackRule: '', isDanger: true,
    };
    // Stun players so bajie doesn't shield himself
    for (const u of state.units) if (u.team === 'player') u.statuses.push({ id: 'st', kind: 'stun', turns: 1, stacks: 1, value: 1, sourceId: zhao.uid });
    const evs = executeArenaRound(state);
    const hits = evs.filter((e) => e.type === 'damage' && e.sourceUid === zhao.uid && !e.isCounter && !e.isReaction);
    const wets = evs.filter((e) => e.type === 'status' && e.kind === 'wet' && e.applied);
    return {
      hitCount: hits.length,
      targets: hits.map((h) => h.type === 'damage' ? h.targetUid : ''),
      amounts: hits.map((h) => h.type === 'damage' ? h.amount : 0),
      wetApps: wets.length,
    };
  };
  console.log('TEST 4A (zhao_ult WITHOUT guard_qimen):', run(saveNoG, false));
  console.log('TEST 4B (zhao_ult WITH guard_qimen):', run(saveWithG, true));
}
