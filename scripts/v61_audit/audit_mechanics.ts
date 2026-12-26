import {
  createBattleState,
  executeArenaRound,
  getShieldTotal,
  getStatus,
  planAutoTurn,
  playCard,
  previewCardPlay,
} from '../../src/engine/battleEngine';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../src/data/deities';
import { AWAKENING_GIFTS, CREATION_MAX } from '../../src/data/ascendantSkills';
import { ALL_TREASURE_IDS, TREASURES, computeResonance } from '../../src/data/treasures';
import { ALL_SCROLL_IDS, SECRET_SCROLLS } from '../../src/data/scrolls';
import { CAMPAIGN_STAGES, buildEndlessStage } from '../../src/data/campaign';
import { createFreshSave, deleteSlot, migrateSaveSlot } from '../../src/engine/saveManager';
import { applyGrowthRank } from '../../src/engine/progression';
import { trialStatus, trialStage } from '../../src/engine/trials';
import { formationPower } from '../../src/engine/power';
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
function mkSave(
  formation: Array<string | null>,
  treasures: Array<string | null>,
  scrolls: string[],
  level = 40,
  awakened = false,
  relicLv = 1,
): SaveSlotData {
  const s = createFreshSave(0);
  s.roster = {};
  for (const id of formation) if (id) s.roster[id] = mkHero(id, level, awakened);
  s.formation = [...formation, null, null, null, null, null, null].slice(0, 6);
  s.treasures = {};
  for (const tid of treasures) if (tid) s.treasures[tid] = mkRelic(tid, relicLv);
  s.equippedTreasures = [treasures[0] ?? null, treasures[1] ?? null, treasures[2] ?? null, treasures[3] ?? null];
  s.unlockedScrolls = [...ALL_SCROLL_IDS];
  s.deckScrolls = scrolls.slice(0, 4);
  return s;
}

// ============================================================================
// TEST A: REPRO 5 (fixed setup) — Awakened Xingtian saved from lethal by Undying / Tishen / Nuwa Creation
// fails to trigger 断首犹战 even though he survived the hit at <= 50% HP!
// ============================================================================
{
  const save = mkSave(['xingtian', null, null, null, null, null], [], [], 50, true);
  const stage: StageDef = {
    id: '1-1', chapter: 1, stageNum: 1, name: 'xingtian_repro', scene: 'east_sea',
    recommendedLv: 50, tacticalTip: '',
    enemies: [{ deityId: 'boss_luohou', slot: 4, level: 50, hpMult: 5, atkMult: 25, isBoss: true }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 505);
  const xt = state.units.find((u) => u.deityId === 'xingtian')!;
  xt.hp = Math.round(xt.maxHp * 0.6); // Above 50% before hit
  xt.statuses.push({ id: 'u1', kind: 'undying', turns: 2, stacks: 1, value: 1, sourceId: xt.uid });
  xt.statuses.push({ id: 's1', kind: 'stun', turns: 1, stacks: 1, value: 1, sourceId: 'e_0_boss_luohou' });
  const evs = executeArenaRound(state);
  const dmgEv = evs.find((e) => e.type === 'damage' && e.targetUid === xt.uid);
  const interceptEv = evs.find((e) => e.type === 'death_intercept' && e.targetUid === xt.uid);
  const giftEv = evs.find((e) => e.type === 'status' && e.targetUid === xt.uid && e.label === AWAKENING_GIFTS.xingtian.name);
  console.log('TEST A (Xingtian awakening skipped after undying save):', {
    dmg: dmgEv?.type === 'damage' ? dmgEv.amount : 0,
    intercepted: !!interceptEv,
    hpAfter: `${xt.hp}/${xt.maxHp} (${Math.round(xt.hp * 100 / xt.maxHp)}%)`,
    rageAfter: xt.rage,
    giftTriggered: !!giftEv,
    passiveUsed: xt.passiveUsed,
  });
}

// ============================================================================
// TEST B: REPRO 9 — Shen Gongbao awakening 北海牵魂 marks cast.awakening even when 0 curses actually land (vs laojun immune to seal)!
// ============================================================================
{
  const save = mkSave(['shen_gongbao', null, null, null, null, null], [], [], 50, true);
  const stage: StageDef = {
    id: 'endless-3', chapter: 6, stageNum: 3, name: 'gongbao_share_repro', scene: 'east_sea',
    recommendedLv: 50, tacticalTip: '',
    enemies: [
      { deityId: 'enemy_yaksha', slot: 3, level: 50, hpMult: 50, atkMult: 0.1 },
      { deityId: 'laojun', slot: 0, level: 50, hpMult: 50, atkMult: 0.1 },
    ],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 909);
  const sgb = state.units.find((u) => u.deityId === 'shen_gongbao')!;
  const laojun = state.units.find((u) => u.deityId === 'laojun')!;
  // Play gongbao_ex (only applies seal/wet/weak_spot, NOT atk_down/def_down unless passive 65% procs)
  // Find a seed where gongbao_curse 65% does NOT proc so primary ONLY has 'seal'
  let found = false;
  for (let sd = 1; sd < 50; sd++) {
    const { state: st } = createBattleState(stage, save, sd);
    const ex = st.hand.find((c) => c.sourceId === 'shen_gongbao') ?? st.drawPile.find((c) => c.sourceId === 'shen_gongbao')!;
    if (!st.hand.includes(ex)) { st.drawPile = st.drawPile.filter((c) => c !== ex); st.hand.push(ex); }
    playCard(st, ex.uid);
    const evs = executeArenaRound(st);
    const cast = evs.find((e) => e.type === 'cast' && e.deityId === 'shen_gongbao');
    const lj = st.units.find((u) => u.deityId === 'laojun')!;
    const ljGotAny = evs.some((e) => e.type === 'status' && e.targetUid === lj.uid && e.applied);
    if (cast?.type === 'cast' && cast.awakening && !ljGotAny) {
      console.log('TEST B (Shen Gongbao false awakening label when laojun resists seal):', {
        seed: sd, awakening: cast.awakening, laojunReceivedAnyStatus: ljGotAny,
      });
      found = true;
      break;
    }
  }
  if (!found) console.log('TEST B: not triggered in 50 seeds');
}

// ============================================================================
// TEST C: REPRO 10 — Annihilation Mill (灭世大磨) strips enemy shield.value by 20% without updating shield.shares!
// ============================================================================
{
  const save = mkSave(['pangu', null, null, null, null, null], ['annihilation_mill'], [], 30, false);
  const stage: StageDef = {
    id: 'endless-1', chapter: 6, stageNum: 1, name: 'mill_shares_repro', scene: 'east_sea',
    recommendedLv: 30, tacticalTip: '',
    enemies: [{ deityId: 'pangu', slot: 3, level: 30, hpMult: 5, atkMult: 0.2 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 1001);
  executeArenaRound(state); // round 1 ends -> beginRound 2 strips enemy pangu shield by 20%
  const ePangu = state.units.find((u) => u.team === 'enemy')!;
  const sh = getStatus(ePangu, 'shield');
  console.log('TEST C (annihilation_mill shield.shares drift):', {
    round: state.round,
    shieldValue: sh?.value,
    sharesSum: sh?.shares?.reduce((a, b) => a + b.amount, 0),
    shares: sh?.shares,
  });
}

// ============================================================================
// TEST D: REPRO 11 — trialStatus() crashes with TypeError when given non-playable or unknown id!
// ============================================================================
{
  const s = createFreshSave(0);
  try {
    trialStatus(s, 'boss_luohou');
    console.log('TEST D (trialStatus invalid id): did not throw');
  } catch (e: any) {
    console.log('TEST D (trialStatus invalid id): THREW', e.name, e.message);
  }
}

// ============================================================================
// TEST E: REPRO 12 — Check statsAssist / statsGuarded / statsHealed / statsControl edge cases!
// Specifically: Does tieshan returnFire credit statsControl? Does breakArray skill credit statsControl?
// Does player unit receiving overflow heal from yu_jing_bottle credit statsGuarded to 'treasure' (not a unit)?
// Does wukong_72 / undying credit statsHealed?
// ============================================================================
{
  const save = mkSave(['tieshan', 'niu_mowang', null, null, null, null], [], [], 35, false);
  const stage: StageDef = {
    id: '3-3', chapter: 3, stageNum: 3, name: 'control_credit_check', scene: 'heaven_gate',
    recommendedLv: 35, tacticalTip: '',
    enemyArrayId: 'array_bagua',
    enemies: [{ deityId: 'enemy_fire_demon', slot: 3, level: 30, hpMult: 10, atkMult: 0.5 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 1201);
  const ts = state.units.find((u) => u.deityId === 'tieshan')!;
  const ox = state.units.find((u) => u.deityId === 'niu_mowang')!;
  // Burn tieshan and ox so tieshan_ult returnFire cleanses 2 burns and reflects them!
  ts.statuses.push({ id: 'b1', kind: 'burn', turns: 2, stacks: 1, value: 0.055, sourceId: 'e_0_enemy_fire_demon', burnLayers: [{ sourceId: 'e_0_enemy_fire_demon', turns: 2, cap: 500 }] });
  ox.statuses.push({ id: 'b2', kind: 'burn', turns: 2, stacks: 1, value: 0.055, sourceId: 'e_0_enemy_fire_demon', burnLayers: [{ sourceId: 'e_0_enemy_fire_demon', turns: 2, cap: 500 }] });
  ts.rage = 100; // tieshan_ult (returnFire + dispel 2 + drain 20)
  ox.rage = 100; // niu_mowang_ult (breakArray)
  const foe = state.units.find((u) => u.team === 'enemy')!;
  foe.rage = 0; // Ensure tieshan_ult gets 0 drain credit and 0 dispel credit (no buffs)
  executeArenaRound(state);
  console.log('TEST E (statsControl omissions):', {
    tieshanControlAfterReturnFire2Burns: ts.statsControl ?? 0,
    oxControlAfterBreakArray: ox.statsControl ?? 0,
    enemyArrayAfter: state.enemyArray,
  });
}

// ============================================================================
// TEST F: Check autoPlanner decision quality on 5 concrete tactical traps!
// ============================================================================
{
  // Trap 1: 3-1-0 resonance duo refund — 2 exclusives in hand (primary martial + secondary mystic), 3 spirit, each costs 2.
  // Playing Primary -> Secondary costs 2 - 1 (refund) + 2 = 3 (CAN play BOTH!).
  // Playing Secondary -> Primary costs 2 + 2 = 4 (CANNOT play both!).
  // Does autoPlanner pick Primary FIRST?!
  const save = mkSave(['sun_wukong', 'pangu', null, 'fuxi', null, null],
    ['fantian_yin', 'jin_jiao_scissors', 'xuanyuan_sword', 'ren_shen_branch'], [], 30, false);
  const stage = buildEndlessStage(1);
  const { state } = createBattleState(stage, save, 2001);
  // Put wukong_ex (martial, cost 2) and fuxi_ex (mystic, cost 2) into hand with spirit = 3
  const all = [...state.hand, ...state.drawPile];
  const wkCard = all.find((c) => c.sourceId === 'sun_wukong')!;
  const fxCard = all.find((c) => c.sourceId === 'fuxi')!;
  state.hand = [fxCard, wkCard]; // Put secondary FIRST in hand to test order sensitivity!
  state.drawPile = all.filter((c) => c !== wkCard && c !== fxCard);
  state.spirit = 3;
  const plan = planAutoTurn(state);
  console.log('TEST F1 (autoPlanner 3-1-0 duo refund order):', {
    resonance: state.resonance.pattern,
    primary: state.resonance.primaryPath,
    secondary: state.resonance.secondaryPath,
    plannedSeq: plan.sequence.map((uid) => state.hand.find((c) => c.uid === uid)?.sourceId),
    expectedFirst: 'sun_wukong (martial)',
  });

  // Trap 2: Stunned hero's exclusive card in hand (no Tang Sanzang) — autoPlanner should NOT play it!
  const save2 = mkSave(['sun_wukong', 'nezha', null, null, null, null], [], [], 25, false);
  const { state: st2 } = createBattleState(CAMPAIGN_STAGES[5], save2, 2002);
  const wk = st2.units.find((u) => u.deityId === 'sun_wukong')!;
  wk.statuses.push({ id: 'stun', kind: 'stun', turns: 2, stacks: 1, value: 1, sourceId: 'e_0' });
  const wkC = [...st2.hand, ...st2.drawPile].find((c) => c.sourceId === 'sun_wukong')!;
  st2.hand = [wkC];
  st2.drawPile = [];
  const plan2 = planAutoTurn(st2);
  console.log('TEST F2 (autoPlanner refuses stunned exclusive):', {
    plannedSeq: plan2.sequence,
    passValue: plan2.passValue.toFixed(3),
    value: plan2.value.toFixed(3),
  });

  // Trap 3: Empty hand / 0 spirit — returns empty sequence cleanly
  st2.spirit = 0;
  const plan3 = planAutoTurn(st2);
  console.log('TEST F3 (autoPlanner 0 spirit):', { plannedSeq: plan3.sequence });

  // Trap 4: Does autoPlanner ever miss playing a 0-cost art_spirit_breath when spirit=1 and a 2-cost high-impact card is in hand?
  const save4 = mkSave(['sun_wukong', 'nezha', null, 'tongtian', null, null], [], ['art_spirit_breath'], 35, false);
  const { state: st4 } = createBattleState(CAMPAIGN_STAGES[8], save4, 2004);
  const all4 = [...st4.hand, ...st4.drawPile];
  const breath = all4.find((c) => c.sourceId === 'art_spirit_breath')!;
  const ttCard = all4.find((c) => c.sourceId === 'tongtian')!; // cost 3!
  st4.hand = [ttCard, breath];
  st4.drawPile = all4.filter((c) => c !== ttCard && c !== breath);
  st4.spirit = 1; // Only 1 spirit: needs 0-cost breath (+2 spirit -> 3 spirit) to play 3-cost tongtian_ex!
  const plan4 = planAutoTurn(st4);
  console.log('TEST F4 (autoPlanner 0-cost ramp into 3-cost card):', {
    plannedSeq: plan4.sequence.map((uid) => st4.hand.find((c) => c.uid === uid)?.sourceId),
  });
}

// ============================================================================
// TEST G: Check guard_dinghai on enemy non-boss ultimate with 100 rage:
// Does rage STAY 0 (already spent) as described ("已消耗的怒气不返还")?
// AND check boss_aobing / boss_wenzhong / boss_luohou phase 2 when boss drops to <= 50% HP!
// ============================================================================
{
  const save = mkSave(['zhu_bajie', null, null, 'baize', null, null], [], ['guard_dinghai'], 30, false);
  const stage: StageDef = {
    id: '2-1', chapter: 2, stageNum: 1, name: 'dinghai_test', scene: 'flame_mountain',
    recommendedLv: 30, tacticalTip: '',
    enemies: [{ deityId: 'enemy_fire_demon', slot: 3, level: 20, hpMult: 20, atkMult: 0.5 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 3001);
  const dh = [...state.hand, ...state.drawPile].find((c) => c.sourceId === 'guard_dinghai')!;
  if (!state.hand.includes(dh)) { state.drawPile = state.drawPile.filter((c) => c !== dh); state.hand.push(dh); }
  playCard(state, dh.uid);
  const fd = state.units.find((u) => u.deityId === 'enemy_fire_demon')!;
  fd.rage = 100;
  fd.intent = {
    uid: fd.uid, actionKind: 'ultimate', skillName: DEITIES.enemy_fire_demon.ultimate.name,
    desc: '', vfx: 'boss_cleave', lockType: 'lock_row', targetUids: [], targetSlots: [0, 1, 2],
    fallbackRule: '', isDanger: true,
  };
  const evs = executeArenaRound(state);
  const trig = evs.find((e) => e.type === 'guardian_triggered');
  console.log('TEST G (guard_dinghai interrupts non-boss ult, rage not refunded):', {
    triggered: !!trig,
    cancelled: trig?.type === 'guardian_triggered' ? trig.cancelledAction : false,
    enemyRageAfter: fd.rage,
  });
}

// ============================================================================
// TEST H: Check enemy_row intent when player front row is killed MID-ROUND vs ALREADY DEAD at round start,
// AND check back_enemy intent fallbackRule text when player back row is dead!
// ============================================================================
{
  const save = mkSave(['zhu_bajie', 'pangu', null, null, null, null], [], [], 25, false);
  const stage: StageDef = {
    id: '2-2', chapter: 2, stageNum: 2, name: 'back_enemy_text', scene: 'flame_mountain',
    recommendedLv: 25, tacticalTip: '',
    enemies: [{ deityId: 'enemy_thunder_warden', slot: 1, level: 20 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 4001);
  const tw = state.units.find((u) => u.deityId === 'enemy_thunder_warden')!;
  console.log('TEST H (back_enemy intent when back row is empty):', {
    targetSlots: tw.intent?.targetSlots,
    fallbackRule: tw.intent?.fallbackRule,
  });
}

// ============================================================================
// TEST I: Check Boss Phase 2 transition when Boss is hit from >50% to 0 HP while having undying (enemy Nuwa in Endless Floor 6)!
// ============================================================================
{
  const save = mkSave(['sun_wukong', 'yang_jian', null, 'hou_yi', null, null], [], [], 50, true);
  const stage = buildEndlessStage(6); // boss_aobing + nuwa
  const { state } = createBattleState(stage, save, 5001);
  const boss = state.units.find((u) => u.isBoss)!;
  boss.hp = Math.round(boss.maxHp * 0.55);
  boss.statuses.push({ id: 'u1', kind: 'undying', turns: 2, stacks: 1, value: 1, sourceId: 'e_nuwa' });
  // Huge hit drops boss from 55% -> 0 -> undying saves to 24% HP -> does bossPhase transition 1 -> 2?
  // Set player hero atk super high so 1 hit triggers undying
  const yj = state.units.find((u) => u.deityId === 'yang_jian')!;
  yj.atk = 500000;
  for (const u of state.units) if (u.team === 'player' && u !== yj) u.statuses.push({ id: 'st', kind: 'stun', turns: 2, stacks: 1, value: 1, sourceId: boss.uid });
  const evs = executeArenaRound(state);
  const saved = evs.some((e) => e.type === 'death_intercept' && e.targetUid === boss.uid);
  const phase2 = evs.some((e) => e.type === 'phase_transition' && e.uid === boss.uid);
  console.log('TEST I (Boss saved by Nuwa undying from >50% to 24% HP skips Phase 2 transition!):', {
    saved, phase2Triggered: phase2, bossPhase: boss.bossPhase, bossHpPct: Math.round(boss.hp * 100 / boss.maxHp),
  });
}

// ============================================================================
// TEST J: Check luo_shu_hetu (array_fortify) + awakened Fuxi (auto-deploys array_bagua) in formationPower!
// ============================================================================
{
  const sWithoutFuxi = mkSave(['pangu', null, null, null, null, null], ['luo_shu_hetu'], [], 45, true, 10);
  const sWithFuxi = mkSave(['pangu', null, null, 'fuxi', null, null], ['luo_shu_hetu'], [], 45, true, 10);
  console.log('TEST J (formationPower luo_shu_hetu with awakened fuxi and 0 array scrolls):', {
    treasuresWithoutFuxi: formationPower(sWithoutFuxi).treasures,
    treasuresWithAwakenedFuxi: formationPower(sWithFuxi).treasures,
  });
}
