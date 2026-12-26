import {
  createBattleState,
  executeArenaRound,
  getShieldTotal,
  getStatus,
  planAutoTurn,
  playCard,
  previewCardPlay,
  simulateFullBattle,
  tuckCard,
  computeSynergies,
  earnsDuoRefund,
} from '../../src/engine/battleEngine';
import { DEITIES, PLAYABLE_DEITY_IDS, getSkillDescription, getSkillMultiplier } from '../../src/data/deities';
import { AWAKENING_GIFTS, CREATION_MAX, BOSS_DRAIN_LIMIT } from '../../src/data/ascendantSkills';
import { ASCENSIONS } from '../../src/data/apotheosis';
import { ALL_TREASURE_IDS, TREASURES, computeResonance, rollTreasurePack, getTreasurePassiveValue } from '../../src/data/treasures';
import { ALL_SCROLL_IDS, SECRET_SCROLLS } from '../../src/data/scrolls';
import { CAMPAIGN_STAGES, buildEndlessStage } from '../../src/data/campaign';
import { rollPackCards } from '../../src/data/packs';
import { ROUND_LIMIT, MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from '../../src/engine/limits';
import {
  createFreshSave,
  migrateSaveSlot,
  claimBattleVictory,
  openBoosterPack,
  openTreasureVault,
  saveCurrentAsPreset,
  applyPreset,
  deleteSlot,
  saveSlot,
  loadSlot,
  previewBackup,
} from '../../src/engine/saveManager';
import { advanceGrowth, applyGrowthRank, computeDeityStats, growthCap, growthCost } from '../../src/engine/progression';
import { availableGrowth, forecastGrowth, purchaseGrowth } from '../../src/engine/growth';
import { applyLineup, canUndoLineup, propose, slotsOf, undoLineup } from '../../src/engine/loadout';
import { deityPower, formationPower, treasurePower } from '../../src/engine/power';
import { assess } from '../../src/engine/skillValue';
import { ascend, trialPreview, trialStage, trialStatus } from '../../src/engine/trials';
import { accessibleStages, nextStage, stagePrizes, suggestFormation } from '../../src/engine/campaignPlan';
import type { BattleEvent, BattleState, OwnedDeity, OwnedTreasure, SaveSlotData, StageDef } from '../../src/types';

// Minimal deterministic PRNG for fuzzing
class FuzzRng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  next(): number {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  sample<T>(arr: readonly T[], count: number): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  }
}

interface Violation {
  category: string;
  scenario: string;
  detail: string;
}

const violations: Violation[] = [];
const violationCounts = new Map<string, number>();

function recordViolation(category: string, scenario: string, detail: string) {
  const key = `${category}::${detail.replace(/\d+/g, '#').slice(0, 120)}`;
  const n = (violationCounts.get(key) ?? 0) + 1;
  violationCounts.set(key, n);
  if (n <= 3) {
    violations.push({ category, scenario, detail });
  }
}

function makeOwnedHero(id: string, level: number, awakened: boolean): OwnedDeity {
  const o: OwnedDeity = { id, level, stars: 1, realm: 0, skillLv: 1, ...(awakened ? { awakened: true } : {}) };
  applyGrowthRank(o);
  return o;
}

function makeOwnedRelic(id: string, level: number): OwnedTreasure {
  const t: OwnedTreasure = { id, level, refine: 1 };
  applyGrowthRank(t);
  return t;
}

function makeSave(
  formation: Array<string | null>,
  treasures: Array<string | null>,
  scrolls: string[],
  level: number,
  awakened: boolean,
  relicLevel = 1,
): SaveSlotData {
  const s = createFreshSave(0);
  s.roster = {};
  for (const id of formation) {
    if (id && DEITIES[id]?.playable) s.roster[id] = makeOwnedHero(id, level, awakened);
  }
  s.formation = formation.slice(0, MAX_HEROES);
  while (s.formation.length < MAX_HEROES) s.formation.push(null);
  s.treasures = {};
  for (const tid of treasures) {
    if (tid && TREASURES[tid]) s.treasures[tid] = makeOwnedRelic(tid, relicLevel);
  }
  s.equippedTreasures = [
    treasures[0] ?? null,
    treasures[1] ?? null,
    treasures[2] ?? null,
    treasures[3] ?? null,
  ];
  s.unlockedScrolls = [...ALL_SCROLL_IDS];
  s.deckScrolls = scrolls.slice(0, MAX_SCROLLS);
  return s;
}

function checkBattleInvariants(state: BattleState, initialDeckSize: number, scenario: string, events: BattleEvent[]) {
  const checkFinite = (val: unknown, label: string) => {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      recordViolation('non_finite', scenario, `${label} = ${String(val)}`);
    }
  };

  checkFinite(state.round, 'state.round');
  checkFinite(state.spirit, 'state.spirit');
  checkFinite(state.maxSpirit, 'state.maxSpirit');
  checkFinite(state.zhaoWealthStacks, 'state.zhaoWealthStacks');
  if (state.enemyWealthStacks !== undefined) checkFinite(state.enemyWealthStacks, 'state.enemyWealthStacks');
  if (state.cardDamage !== undefined) checkFinite(state.cardDamage, 'state.cardDamage');
  if (state.cardHealing !== undefined) checkFinite(state.cardHealing, 'state.cardHealing');
  if (state.cardShielding !== undefined) checkFinite(state.cardShielding, 'state.cardShielding');

  if (state.round > ROUND_LIMIT) {
    recordViolation('round_limit', scenario, `round ${state.round} > ROUND_LIMIT ${ROUND_LIMIT}`);
  }
  if (state.spirit < 0) {
    recordViolation('negative_spirit', scenario, `spirit ${state.spirit} < 0`);
  }
  if (state.hand.length > 7) {
    recordViolation('hand_overflow', scenario, `hand.length ${state.hand.length} > 7`);
  }

  // Card conservation
  const allCards = [...state.hand, ...state.drawPile, ...state.discardPile, ...state.exhaustPile];
  if (allCards.length !== initialDeckSize) {
    recordViolation('deck_conservation', scenario, `card count ${allCards.length} !== initial ${initialDeckSize}`);
  }
  const uidSet = new Set(allCards.map((c) => c.uid));
  if (uidSet.size !== allCards.length) {
    recordViolation('duplicate_card_uid', scenario, `duplicate card uid in piles`);
  }

  for (const u of state.units) {
    checkFinite(u.hp, `${u.uid}.hp`);
    checkFinite(u.maxHp, `${u.uid}.maxHp`);
    checkFinite(u.atk, `${u.uid}.atk`);
    checkFinite(u.def, `${u.uid}.def`);
    checkFinite(u.spd, `${u.uid}.spd`);
    checkFinite(u.crit, `${u.uid}.crit`);
    checkFinite(u.critDmg, `${u.uid}.critDmg`);
    checkFinite(u.rage, `${u.uid}.rage`);
    checkFinite(u.statsDealt, `${u.uid}.statsDealt`);
    checkFinite(u.statsTaken, `${u.uid}.statsTaken`);
    checkFinite(u.statsHealed, `${u.uid}.statsHealed`);
    checkFinite(u.statsShielded, `${u.uid}.statsShielded`);
    if (u.statsGuarded !== undefined) checkFinite(u.statsGuarded, `${u.uid}.statsGuarded`);
    if (u.statsAssist !== undefined) checkFinite(u.statsAssist, `${u.uid}.statsAssist`);
    if (u.statsControl !== undefined) checkFinite(u.statsControl, `${u.uid}.statsControl`);

    if (u.hp < 0 || u.hp > u.maxHp) {
      recordViolation('hp_bounds', scenario, `${u.uid} hp=${u.hp} maxHp=${u.maxHp}`);
    }
    if (!Number.isInteger(u.hp)) {
      recordViolation('hp_non_integer', scenario, `${u.uid} hp=${u.hp}`);
    }
    if (u.rage < 0 || u.rage > 100) {
      recordViolation('rage_bounds', scenario, `${u.uid} rage=${u.rage}`);
    }
    if (u.alive && u.hp <= 0) {
      recordViolation('alive_zero_hp', scenario, `${u.uid} alive=true hp=${u.hp}`);
    }
    if (!u.alive && u.hp > 0) {
      recordViolation('dead_positive_hp', scenario, `${u.uid} alive=false hp=${u.hp}`);
    }
    if (!u.alive && u.exclusiveOverride !== null) {
      recordViolation('dead_exclusive_override', scenario, `${u.uid} dead with exclusiveOverride`);
    }
    if ((u.creationStacks ?? 0) < 0 || (u.creationStacks ?? 0) > CREATION_MAX) {
      recordViolation('creation_bounds', scenario, `${u.uid} creationStacks=${u.creationStacks}`);
    }

    const kindSeen = new Set<string>();
    for (const st of u.statuses) {
      checkFinite(st.turns, `${u.uid}.${st.kind}.turns`);
      checkFinite(st.stacks, `${u.uid}.${st.kind}.stacks`);
      checkFinite(st.value, `${u.uid}.${st.kind}.value`);
      if (kindSeen.has(st.kind)) {
        recordViolation('duplicate_status_kind', scenario, `${u.uid} duplicate status ${st.kind}`);
      }
      kindSeen.add(st.kind);
      if (st.turns < 0) {
        recordViolation('negative_status_turns', scenario, `${u.uid} ${st.kind} turns=${st.turns}`);
      }
      if (st.kind === 'shield') {
        if (st.value < 0) recordViolation('negative_shield', scenario, `${u.uid} shield=${st.value}`);
        const cap = Math.round(u.maxHp * 0.48);
        if (st.value > cap) {
          recordViolation('shield_over_cap', scenario, `${u.uid} shield=${st.value} > cap=${cap}`);
        }
        if (st.shares) {
          const shareSum = st.shares.reduce((a, b) => a + b.amount, 0);
          if (shareSum !== st.value) {
            recordViolation('shield_shares_mismatch', scenario, `${u.uid} shield.value=${st.value} !== sharesSum=${shareSum} (shares=${JSON.stringify(st.shares)})`);
          }
          for (const sh of st.shares) {
            if (sh.amount < 0) recordViolation('negative_shield_share', scenario, `${u.uid} share=${sh.amount}`);
          }
        }
      }
      if (st.kind === 'burn') {
        if (st.stacks > 3 || st.stacks < 1) {
          recordViolation('burn_stacks', scenario, `${u.uid} burn stacks=${st.stacks}`);
        }
        if (st.burnLayers && st.burnLayers.length !== st.stacks) {
          recordViolation('burn_layers_mismatch', scenario, `${u.uid} burn stacks=${st.stacks} !== layers=${st.burnLayers.length}`);
        }
      }
      if (st.kind === 'sword_mark' && st.stacks > 3) {
        recordViolation('sword_mark_cap', scenario, `${u.uid} sword_mark stacks=${st.stacks}`);
      }
      if (st.kind === 'duel' && st.stacks > 4) {
        recordViolation('duel_cap', scenario, `${u.uid} duel stacks=${st.stacks}`);
      }
      if (st.kind === 'reserve' && st.stacks > 3) {
        recordViolation('reserve_cap', scenario, `${u.uid} reserve stacks=${st.stacks}`);
      }
      if (st.kind === 'heartlink' && st.stacks > 3) {
        recordViolation('heartlink_cap', scenario, `${u.uid} heartlink stacks=${st.stacks}`);
      }
    }
  }

  for (const ev of events) {
    if (ev.type === 'damage') {
      if (!Number.isFinite(ev.amount) || ev.amount < 0 || !Number.isFinite(ev.shieldAbsorbed) || ev.shieldAbsorbed < 0) {
        recordViolation('event_damage_invalid', scenario, `damage event invalid: ${JSON.stringify(ev)}`);
      }
      if (ev.hpAfter !== undefined && ev.hpAfter < 0) {
        recordViolation('event_hpAfter_neg', scenario, `hpAfter=${ev.hpAfter}`);
      }
      if (ev.shieldAfter !== undefined && ev.shieldAfter < 0) {
        recordViolation('event_shieldAfter_neg', scenario, `shieldAfter=${ev.shieldAfter}`);
      }
      if (ev.effective !== undefined && (ev.effective < 0 || ev.effective > ev.amount)) {
        recordViolation('event_effective_invalid', scenario, `effective=${ev.effective} amount=${ev.amount}`);
      }
    } else if (ev.type === 'heal' || ev.type === 'shield') {
      if (!Number.isFinite(ev.amount) || ev.amount < 0) {
        recordViolation('event_heal_shield_invalid', scenario, `${ev.type} amount=${ev.amount}`);
      }
    }
  }
}

function runBattleWithInvariants(
  stage: StageDef,
  save: SaveSlotData,
  seed: number,
  policy: 'tactical' | 'aggressive' | 'naive',
  scenario: string,
  checkPlannerMutation: boolean,
  rng: FuzzRng,
): { winner: 'player' | 'enemy'; rounds: number; eventsCount: number; eventDigest: string } {
  const { state, events: initEvents } = createBattleState(stage, save, seed);
  const initialDeckSize = state.hand.length + state.drawPile.length + state.discardPile.length + state.exhaustPile.length;
  const allEvents: BattleEvent[] = [...initEvents];
  checkBattleInvariants(state, initialDeckSize, scenario + ':init', initEvents);

  let guard = 0;
  while (state.phase !== 'finished' && guard < 35) {
    guard++;
    if (policy === 'tactical') {
      let cardGuard = 0;
      while (cardGuard < 8 && state.phase === 'player_planning') {
        let beforeJson = '';
        if (checkPlannerMutation) {
          beforeJson = JSON.stringify(state);
        }
        const plan = planAutoTurn(state);
        if (checkPlannerMutation) {
          const afterJson = JSON.stringify(state);
          if (beforeJson !== afterJson) {
            recordViolation('planner_mutated_state', scenario, `planAutoTurn mutated live state on round ${state.round}`);
          }
        }
        const uid = plan.sequence[0] ?? null;
        if (!uid) break;
        const prev = previewCardPlay(state, uid);
        const res = playCard(state, uid);
        if (prev.playable !== res.ok) {
          recordViolation('preview_play_mismatch', scenario, `preview.playable=${prev.playable} but playCard.ok=${res.ok} reason=${res.reason}`);
        }
        allEvents.push(...res.events);
        checkBattleInvariants(state, initialDeckSize, scenario + `:r${state.round}:c${cardGuard}`, res.events);
        cardGuard++;
      }
    } else if (policy === 'aggressive') {
      // Randomly try tuckCard + play every playable card to stress-test all card interactions
      if (!state.tuckUsedThisRound && state.hand.length > 0 && rng.next() < 0.35) {
        const card = rng.pick(state.hand);
        const tRes = tuckCard(state, card.uid);
        allEvents.push(...tRes.events);
        checkBattleInvariants(state, initialDeckSize, scenario + `:r${state.round}:tuck`, tRes.events);
      }
      let cardGuard = 0;
      while (cardGuard < 10 && state.phase === 'player_planning') {
        let playedAny = false;
        for (const c of [...state.hand]) {
          const prev = previewCardPlay(state, c.uid);
          if (prev.playable) {
            const res = playCard(state, c.uid);
            if (!res.ok) {
              recordViolation('preview_play_mismatch', scenario, `aggressive preview.playable=true but playCard failed: ${res.reason}`);
            }
            allEvents.push(...res.events);
            checkBattleInvariants(state, initialDeckSize, scenario + `:r${state.round}:ag${cardGuard}`, res.events);
            playedAny = true;
            break;
          } else {
            // Verify unplayable card does not mutate state
            const snap = JSON.stringify({ spirit: state.spirit, hand: state.hand.length });
            const res = playCard(state, c.uid);
            if (res.ok) {
              recordViolation('preview_play_mismatch', scenario, `preview.playable=false (${prev.reason}) but playCard succeeded!`);
            }
            if (JSON.stringify({ spirit: state.spirit, hand: state.hand.length }) !== snap) {
              recordViolation('failed_play_mutated', scenario, `failed playCard mutated state`);
            }
          }
        }
        if (!playedAny) break;
        cardGuard++;
      }
    }

    if (state.phase === 'player_planning') {
      const roundEvents = executeArenaRound(state);
      allEvents.push(...roundEvents);
      checkBattleInvariants(state, initialDeckSize, scenario + `:r${state.round}:exec`, roundEvents);
    }
  }

  if (state.phase !== 'finished' || !state.winner) {
    recordViolation('non_termination', scenario, `battle did not finish after ${guard} rounds, round=${state.round}`);
  }

  return {
    winner: state.winner || 'enemy',
    rounds: state.round,
    eventsCount: allEvents.length,
    eventDigest: JSON.stringify(allEvents),
  };
}

// ============================================================================
// MAIN FUZZ EXECUTION
// ============================================================================

const t0 = Date.now();
const rng = new FuzzRng(0x20260601);
let totalBattles = 0;
let determinismChecks = 0;
let plannerChecks = 0;

console.log('=== SUITE 1: EXTREME & RANDOMIZED COMBAT FUZZING ===');

// 1A. Edge formations: empty formation (0 heroes)
{
  const emptySave = makeSave([null, null, null, null, null, null], [], [], 1, false);
  const r = runBattleWithInvariants(CAMPAIGN_STAGES[0], emptySave, 42, 'tactical', 'empty_formation_tactical', true, rng);
  totalBattles++;
  plannerChecks++;
  const r2 = runBattleWithInvariants(CAMPAIGN_STAGES[0], emptySave, 43, 'aggressive', 'empty_formation_aggressive', false, rng);
  totalBattles++;
  console.log(`Empty formation: tactical=${r.winner}(r${r.rounds}), aggressive=${r2.winner}(r${r2.rounds})`);
}

// 1B. Every single one of the 26 playable heroes SOLO (front & back, unawakened & awakened, Lv1/Lv50)
for (let i = 0; i < PLAYABLE_DEITY_IDS.length; i++) {
  const hero = PLAYABLE_DEITY_IDS[i];
  for (const [slot, lv, aw] of [[0, 1, false], [4, 50, true], [1, 30, true]] as const) {
    const form: Array<string | null> = [null, null, null, null, null, null];
    form[slot] = hero;
    const relics = rng.sample(ALL_TREASURE_IDS, rng.int(0, 4));
    const scrolls = rng.sample(ALL_SCROLL_IDS, rng.int(0, 4));
    const save = makeSave(form, relics, scrolls, lv, aw, rng.int(1, 20));
    const stage = i % 2 === 0 ? CAMPAIGN_STAGES[rng.int(0, CAMPAIGN_STAGES.length - 1)] : buildEndlessStage(rng.int(1, 40));
    runBattleWithInvariants(stage, save, 1000 + totalBattles, i % 3 === 0 ? 'tactical' : 'aggressive', `solo_${hero}_s${slot}_lv${lv}_aw${aw}`, totalBattles < 100, rng);
    totalBattles++;
    if (totalBattles <= 100) plannerChecks++;
  }
}

// 1C. Mirror matchups (6v6 playable heroes vs same 6 playable heroes as enemies, with & without arrays)
for (let m = 0; m < 120; m++) {
  const heroes = rng.sample(PLAYABLE_DEITY_IDS, 6);
  const lv = rng.int(1, 50);
  const aw = m % 2 === 0;
  const relics = rng.sample(ALL_TREASURE_IDS, rng.int(0, 4));
  const scrolls = rng.sample(ALL_SCROLL_IDS, rng.int(0, 4));
  const save = makeSave(heroes, relics, scrolls, lv, aw, rng.int(1, 20));
  const mirrorStage: StageDef = {
    id: `endless-${rng.int(1, 60)}`,
    chapter: 6,
    stageNum: m + 1,
    name: `Mirror ${m}`,
    scene: 'primordial_chaos',
    recommendedLv: lv,
    tacticalTip: '',
    enemyArrayId: m % 3 === 0 ? rng.pick(['array_bagua', 'array_zhuxian', 'array_liangyi', 'array_wuxing', 'array_jiuqu']) : undefined,
    enemies: heroes.map((id, idx) => ({
      deityId: id,
      slot: idx,
      level: lv,
      isBoss: idx === 4 && m % 2 === 0,
      bossPhases: idx === 4 && m % 2 === 0 ? 2 : 1,
    })),
    rewards: { gold: 100, jade: 10, firstClearJade: 10 },
  };
  runBattleWithInvariants(mirrorStage, save, 5000 + m, m % 2 === 0 ? 'tactical' : 'aggressive', `mirror_${m}`, m < 40, rng);
  totalBattles++;
  if (m < 40) plannerChecks++;
}

// 1D. All 26 Trial stages + All 15 Campaign stages + Endless Floors 1..120 (every single floor!)
for (const hero of PLAYABLE_DEITY_IDS) {
  const team = [hero, ...rng.sample(PLAYABLE_DEITY_IDS.filter((h) => h !== hero), 5)];
  const save = makeSave(team, rng.sample(ALL_TREASURE_IDS, 4), rng.sample(ALL_SCROLL_IDS, 4), 50, true, 20);
  runBattleWithInvariants(trialStage(hero), save, 7000 + totalBattles, 'tactical', `trial_${hero}`, true, rng);
  totalBattles++;
  plannerChecks++;
}

for (let floor = 1; floor <= 120; floor++) {
  const size = rng.int(1, 6);
  const heroes = rng.sample(PLAYABLE_DEITY_IDS, size);
  const form: Array<string | null> = [null, null, null, null, null, null];
  const slots = rng.sample([0, 1, 2, 3, 4, 5], size);
  heroes.forEach((h, i) => (form[slots[i]] = h));
  const save = makeSave(form, rng.sample(ALL_TREASURE_IDS, rng.int(0, 4)), rng.sample(ALL_SCROLL_IDS, rng.int(0, 4)), rng.int(25, 50), rng.next() < 0.7, rng.int(1, 20));
  runBattleWithInvariants(buildEndlessStage(floor), save, 8000 + floor, floor % 3 === 0 ? 'tactical' : 'aggressive', `endless_f${floor}`, floor <= 60, rng);
  totalBattles++;
  if (floor <= 60) plannerChecks++;
}

// 1E. 2,850 Randomized stress battles covering all 26 heroes, 24 treasures, 18 scrolls, Lv1..50, F1..120 + determinism
const RANDOM_BATTLES = 2850;
for (let i = 0; i < RANDOM_BATTLES; i++) {
  const size = rng.int(1, 6);
  const heroes = rng.sample(PLAYABLE_DEITY_IDS, size);
  const form: Array<string | null> = [null, null, null, null, null, null];
  const slots = rng.sample([0, 1, 2, 3, 4, 5], size);
  heroes.forEach((h, idx) => (form[slots[idx]] = h));
  const relicCount = rng.int(0, 4);
  const relics = rng.sample(ALL_TREASURE_IDS, relicCount);
  const scrollCount = rng.int(0, 4);
  const scrolls = rng.sample(ALL_SCROLL_IDS, scrollCount);
  const lv = rng.int(1, 50);
  const aw = rng.next() < 0.5;
  const rLv = rng.int(1, 20);
  const save = makeSave(form, relics, scrolls, lv, aw, rLv);
  // Mix individual hero levels & awakening states!
  for (const h of heroes) {
    save.roster[h] = makeOwnedHero(h, rng.int(1, 50), rng.next() < 0.5);
  }
  const stage = i % 3 === 0
    ? CAMPAIGN_STAGES[rng.int(0, CAMPAIGN_STAGES.length - 1)]
    : buildEndlessStage(rng.int(1, 120));
  const seed = 20000 + i;
  const policy: 'tactical' | 'aggressive' | 'naive' = i % 5 === 0 ? 'tactical' : i % 5 === 4 ? 'naive' : 'aggressive';
  const checkMut = policy === 'tactical' && plannerChecks < 500;
  if (checkMut) plannerChecks++;
  const res1 = runBattleWithInvariants(stage, save, seed, policy, `rand_${i}_${stage.id}_${policy}`, checkMut, rng);
  totalBattles++;

  // Determinism check on 200 battles (tactical & naive)
  if (determinismChecks < 200 && policy !== 'aggressive') {
    const res2 = runBattleWithInvariants(stage, save, seed, policy, `rand_${i}_det`, false, rng);
    determinismChecks++;
    if (res1.eventDigest !== res2.eventDigest || res1.winner !== res2.winner || res1.rounds !== res2.rounds) {
      recordViolation('non_determinism', `rand_${i}`, `same seed ${seed} produced different event log!`);
    }
  }
}

console.log(`Suite 1 complete: ${totalBattles} battles, ${determinismChecks} determinism checks, ${plannerChecks} planner-immutability checks.`);

// ============================================================================
// SUITE 2: SAVE, GROWTH, LOADOUT, POWER, PACKS & TRIALS FUZZING
// ============================================================================
console.log('=== SUITE 2: SAVE / GROWTH / LOADOUT / POWER FUZZING ===');
let suite2Checks = 0;

// 2A. SaveManager migration & corruption edge inputs
const edgeSaves: Array<[string, any]> = [
  ['empty_obj', {}],
  ['v1_huge_resources', { version: 1, gold: 1e12, elixir: 5000, spiritStone: 300, scroll: 100, essence: 999 }],
  ['v2_nan_fields', { version: 2, gold: NaN, jade: Infinity, endlessFloor: -5, pityEpic: -10, totalPulls: 1.7 }],
  ['v5_empty_slots_preserved', { version: 5, roster: { nezha: { id: 'nezha', level: 5, stars: 1, realm: 0, skillLv: 1 } }, formation: [null, null, null, null, null, null], equippedTreasures: [null, null, null, null], deckScrolls: [], daoSource: 3 }],
  ['v5_boss_in_roster', { version: 5, roster: { boss_luohou: { id: 'boss_luohou', level: 50, stars: 5, realm: 4, skillLv: 5 }, nezha: { id: 'nezha', level: 999, stars: 99, realm: 99, skillLv: 99 } }, formation: ['boss_luohou', 'nezha', 'nezha', 'unknown', null, null], daoSource: 0 }],
  ['v5_unknown_treasures_scrolls', { version: 5, treasures: { fake_relic: { id: 'fake_relic', level: 5, refine: 2 }, fantian_yin: { id: 'fantian_yin', level: -3, refine: 0 } }, equippedTreasures: ['fake_relic', 'fantian_yin', 'fantian_yin', null], unlockedScrolls: ['fake_scroll'], deckScrolls: ['fake_scroll', 'art_spirit_breath'], daoSource: 0 }],
  ['v5_slotIndex_oob', { version: 5, slotIndex: 99, daoSource: 0 }],
  ['v5_slotIndex_nan', { version: 5, slotIndex: NaN, daoSource: 0 }],
  ['v4_retro_dao_source', { version: 4, clearedStages: ['4-3', '5-3', 'endless-3', 'endless-6', 'endless-6'] }],
  ['v5_presets_malformed', { version: 5, daoSource: 0, presets: [null, {}, { id: 'a b', name: 'x'.repeat(100), formation: ['nezha', 'nezha'], treasures: ['fantian_yin'], deckScrolls: ['art_spirit_breath', 'art_spirit_breath'] }, { id: 'preset_2', name: 'dup', formation: [] }, { id: 'preset_2', name: 'dup2', formation: [] }] }],
];

for (const [name, raw] of edgeSaves) {
  try {
    const m = migrateSaveSlot(raw);
    suite2Checks++;
    if (!Number.isFinite(m.gold) || m.gold < 0) recordViolation('save_migrate', name, `invalid gold=${m.gold}`);
    if (!Number.isFinite(m.jade) || m.jade < 0) recordViolation('save_migrate', name, `invalid jade=${m.jade}`);
    if (m.formation.length !== MAX_HEROES) recordViolation('save_migrate', name, `formation.length=${m.formation.length}`);
    if (m.equippedTreasures.length !== MAX_RELICS) recordViolation('save_migrate', name, `equippedTreasures.length=${m.equippedTreasures.length}`);
    if (![0, 1, 2].includes(m.slotIndex)) {
      recordViolation('save_slotIndex_unsanitized', name, `migrateSaveSlot preserved invalid slotIndex=${m.slotIndex}`);
    }
    if (name === 'v5_empty_slots_preserved') {
      if (m.formation.some((x) => x !== null)) recordViolation('save_empty_formation_filled', name, `empty formation overwritten: ${m.formation}`);
      if (m.deckScrolls.length !== 0) recordViolation('save_empty_scrolls_filled', name, `empty deckScrolls overwritten: ${m.deckScrolls}`);
    }
    if (name === 'v4_retro_dao_source' && m.daoSource !== 5) {
      recordViolation('save_dao_migration', name, `expected daoSource=5 got ${m.daoSource}`);
    }
    // Check power doesn't crash on migrated save
    const fp = formationPower(m);
    if (!Number.isFinite(fp.total)) recordViolation('power_non_finite', name, `formationPower=${JSON.stringify(fp)}`);
    // Check suggestFormation doesn't crash
    suggestFormation(m, CAMPAIGN_STAGES[0]);
  } catch (e: any) {
    recordViolation('save_migrate_throw', name, `threw: ${e?.message}`);
  }
}

// 2B. Growth edge fuzzing
{
  const s = createFreshSave(0);
  s.gold = 999999;
  for (const id of PLAYABLE_DEITY_IDS) s.roster[id] = makeOwnedHero(id, 1, false);
  for (const tid of ALL_TREASURE_IDS) s.treasures[tid] = makeOwnedRelic(tid, 1);

  // Edge bad inputs
  for (const badCount of [0, -1, 1.5, NaN, Infinity, 51, 999999]) {
    if (advanceGrowth(s, 'deity', 'nezha', badCount)) {
      recordViolation('growth_bad_count', 'advanceGrowth', `accepted badCount=${badCount}`);
    }
    suite2Checks++;
  }
  if (advanceGrowth(s, 'deity', 'boss_luohou', 1)) recordViolation('growth_boss', 'advanceGrowth', 'allowed growing boss');
  if (advanceGrowth(s, 'deity', '__proto__', 1)) recordViolation('growth_proto', 'advanceGrowth', 'proto pollution');
  if (advanceGrowth(s, 'treasure', 'constructor', 1)) recordViolation('growth_proto', 'advanceGrowth', 'constructor pollution');

  // Monotonicity & NaN check on corrupted gold
  const nanGoldSave = createFreshSave(0);
  (nanGoldSave as any).gold = NaN;
  const nanQuote = forecastGrowth(nanGoldSave, 'deity', 'nezha', 10);
  if (nanQuote && (!Number.isFinite(nanQuote.shortfall) || nanQuote.reachable > nanQuote.level)) {
    recordViolation('growth_nan_gold', 'forecastGrowth', `NaN gold produced reachable=${nanQuote.reachable}, shortfall=${nanQuote.shortfall}`);
  }
  suite2Checks++;

  // Full level 1..50 monotonicity for ALL 26 heroes (unawakened & awakened) and Lv1..20 for ALL 24 treasures
  for (const id of PLAYABLE_DEITY_IDS) {
    for (const aw of [false, true]) {
      let prevP = -1;
      for (let lv = 1; lv <= 50; lv++) {
        const o = makeOwnedHero(id, lv, aw);
        const p = deityPower(o);
        if (!Number.isFinite(p.total) || p.total < prevP) {
          recordViolation('power_non_monotonic', `deity_${id}_aw${aw}`, `lv${lv} power ${p.total} < prev ${prevP}`);
        }
        prevP = p.total;
        suite2Checks++;
      }
      // Verify awakened > unawakened at lv 50
      const pUn = deityPower(makeOwnedHero(id, 50, false)).total;
      const pAw = deityPower(makeOwnedHero(id, 50, true)).total;
      if (pAw <= pUn) {
        recordViolation('awakened_power_not_higher', `deity_${id}`, `awakened ${pAw} <= unawakened ${pUn}`);
      }
    }
  }
  for (const tid of ALL_TREASURE_IDS) {
    let prevP = -1;
    for (let lv = 1; lv <= 20; lv++) {
      const t = makeOwnedRelic(tid, lv);
      const p = treasurePower(t);
      if (!Number.isFinite(p.total) || p.total < prevP) {
        recordViolation('power_non_monotonic', `treasure_${tid}`, `lv${lv} power ${p.total} < prev ${prevP}`);
      }
      prevP = p.total;
      suite2Checks++;
    }
  }
}

// 2C. Loadout fuzzing (200 random ops + undo)
{
  const s = createFreshSave(0);
  for (const id of PLAYABLE_DEITY_IDS) s.roster[id] = makeOwnedHero(id, 10, false);
  for (const tid of ALL_TREASURE_IDS) s.treasures[tid] = makeOwnedRelic(tid, 5);
  s.unlockedScrolls = [...ALL_SCROLL_IDS];
  for (let i = 0; i < 200; i++) {
    const kind = rng.pick(['deity', 'treasure', 'scroll'] as const);
    const slot = rng.int(-1, 7);
    const pool = kind === 'deity' ? PLAYABLE_DEITY_IDS : kind === 'treasure' ? ALL_TREASURE_IDS : ALL_SCROLL_IDS;
    const id = rng.next() < 0.2 ? null : rng.pick(pool);
    const prop = propose(s, kind, slot, id);
    if (prop.ok) {
      applyLineup(s, prop.draft);
      // Verify no duplicates in formation/treasures/scrolls
      const checkNoDup = (arr: Array<string | null>, label: string) => {
        const nonNull = arr.filter((x): x is string => !!x);
        if (new Set(nonNull).size !== nonNull.length) {
          recordViolation('loadout_duplicate', label, `duplicates in ${JSON.stringify(arr)}`);
        }
      };
      checkNoDup(s.formation, 'formation');
      checkNoDup(s.equippedTreasures, 'equippedTreasures');
      checkNoDup(s.deckScrolls, 'deckScrolls');
    }
    if (i % 15 === 0 && canUndoLineup(s)) undoLineup(s);
    suite2Checks++;
  }
}

// 2D. Pack & Treasure Pack gacha fuzzing (500 packs each + boundary RNG 0 and 0.99999999)
{
  for (const rVal of [0, 0.99999999, 0.5]) {
    for (const tier of ['bronze', 'epic', 'primordial'] as const) {
      const res = rollPackCards(tier, 0, 0, new Set(), () => rVal);
      if (res.pulls.some((p) => !DEITIES[p.deityId]?.playable)) {
        recordViolation('gacha_invalid_deity', `pack_${tier}_rng${rVal}`, JSON.stringify(res.pulls));
      }
      suite2Checks++;
    }
    for (const tier of ['postnatal', 'innate', 'chaos_vault'] as const) {
      const res = rollTreasurePack(tier, 0, 0, new Set(), () => rVal);
      if (res.pulls.some((p) => !TREASURES[p.treasureId])) {
        recordViolation('gacha_invalid_treasure', `tpack_${tier}_rng${rVal}`, JSON.stringify(res.pulls));
      }
      suite2Checks++;
    }
  }
}

console.log(`Suite 2 complete: ${suite2Checks} checks.`);

// ============================================================================
// SUITE 3: TARGETED REPROS FOR STATIC AUDIT CANDIDATES
// ============================================================================
console.log('=== SUITE 3: TARGETED BUG REPRO VERIFICATION ===');

// REPRO 1: Enemy niu_mowang shield break suppresses player sha_wujing & awakened ao_bing (battleEngine.ts:3055-3074)
{
  const save = makeSave(['zhu_bajie', 'ao_bing', null, 'sha_wujing', null, null], [], [], 20, true);
  const stage: StageDef = {
    id: 'endless-5', chapter: 6, stageNum: 5, name: 'repro_shatter_else', scene: 'east_sea',
    recommendedLv: 20, tacticalTip: '',
    enemies: [{ deityId: 'niu_mowang', slot: 3, level: 25, atkMult: 2.0, hpMult: 3.0 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 101);
  // Injure zhu_bajie slightly and give him a small shield so enemy niu_mowang breaks it cleanly
  const bajie = state.units.find((u) => u.deityId === 'zhu_bajie')!;
  const aobing = state.units.find((u) => u.deityId === 'ao_bing')!;
  const wujing = state.units.find((u) => u.deityId === 'sha_wujing')!;
  const ox = state.units.find((u) => u.deityId === 'niu_mowang')!;
  bajie.hp = Math.round(bajie.maxHp * 0.7);
  // Make bajie the only frontliner in slot 0 with a small shield (100) so ox breaks it
  bajie.statuses = [{ id: 's1', kind: 'shield', turns: 2, stacks: 1, value: 100, sourceId: wujing.uid, shares: [{ sourceId: wujing.uid, amount: 100 }] }];
  // Stun player units so only ox acts
  for (const u of [bajie, aobing, wujing]) u.statuses.push({ id: 'st', kind: 'stun', turns: 1, stacks: 1, value: 1, sourceId: ox.uid });
  const evs = executeArenaRound(state);
  const oxShattered = evs.some((e) => e.type === 'status' && e.targetUid === ox.uid && e.label === '撞阵蛮力');
  const wujingHealed = evs.some((e) => e.type === 'status' && e.label === '流沙渡厄');
  const aobingCountered = evs.some((e) => e.type === 'status' && e.targetUid === aobing.uid && e.label === AWAKENING_GIFTS.ao_bing.name);
  console.log(`REPRO 1 (niu_mowang shatter else-branch): oxShattered=${oxShattered}, wujingHealed=${wujingHealed}, aobingCountered=${aobingCountered}`);
}

// REPRO 2: Enemy breaking player's array_bagua during Enemy Execution applies 1-turn stun/weak_spot that expires at round-end with ZERO effect!
{
  const save = makeSave(['pangu', 'zhu_bajie', null, 'baize', null, null], [], ['array_bagua'], 30, false);
  const stage: StageDef = {
    id: 'endless-5', chapter: 6, stageNum: 5, name: 'repro_bagua_backlash', scene: 'east_sea',
    recommendedLv: 30, tacticalTip: '',
    enemies: [{ deityId: 'niu_mowang', slot: 3, level: 25, hpMult: 5.0, atkMult: 0.6 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 202);
  // Play array_bagua on player side
  const baguaCard = state.hand.find((c) => c.sourceId === 'array_bagua') ?? state.drawPile.find((c) => c.sourceId === 'array_bagua')!;
  if (!state.hand.includes(baguaCard)) {
    state.drawPile = state.drawPile.filter((c) => c !== baguaCard);
    state.hand.push(baguaCard);
  }
  playCard(state, baguaCard.uid);
  const anchorUid = state.playerArray!.anchorUid;
  // Give enemy niu_mowang 100 rage and declare ultimate intent (which has breakArray: true)
  const ox = state.units.find((u) => u.deityId === 'niu_mowang')!;
  ox.rage = 100;
  ox.intent = {
    uid: ox.uid, actionKind: 'ultimate', skillName: DEITIES.niu_mowang.ultimate.name,
    desc: '', vfx: 'xingtian_cleave', lockType: 'lock_row', targetUids: [], targetSlots: [0, 1, 2],
    fallbackRule: '', isDanger: true,
  };
  const evs = executeArenaRound(state);
  const brokenEv = evs.find((e) => e.type === 'array_broken');
  const anchorAfterRound = state.units.find((u) => u.uid === anchorUid)!;
  const anchorStillStunnedInNextRound = !!getStatus(anchorAfterRound, 'stun');
  const anyPlayerWeakSpotInNextRound = state.units.some((u) => u.team === 'player' && !!getStatus(u, 'weak_spot'));
  console.log(`REPRO 2 (enemy breaks player array_bagua): broken=${!!brokenEv}, anchorStillStunnedNextRound=${anchorStillStunnedInNextRound}, anyWeakSpotNextRound=${anyPlayerWeakSpotInNextRound}`);
}

// REPRO 3: Enemy Nuwa heartlink rescue heals Endless Boss without mend() cap!
{
  const save = makeSave(['yang_jian', 'sun_wukong', null, 'hou_yi', null, null], [], [], 40, false);
  const stage = buildEndlessStage(6); // Floor 6: 补天灵契 (boss_aobing + nuwa)
  const { state } = createBattleState(stage, save, 303);
  const boss = state.units.find((u) => u.isBoss)!;
  const enemyNuwa = state.units.find((u) => u.team === 'enemy' && u.deityId === 'nuwa')!;
  // Give boss 3 stacks of heartlink from enemyNuwa and drop boss HP to 36% so next small hit drops <= 35%
  const hl = getStatus(boss, 'heartlink');
  if (hl) hl.stacks = 3;
  else boss.statuses.push({ id: 'hl', kind: 'heartlink', turns: 1, stacks: 3, value: 0.06, sourceId: enemyNuwa.uid });
  boss.hp = Math.round(boss.maxHp * 0.36);
  const evs = executeArenaRound(state);
  const nuwaRescueHeal = evs.find((e) => e.type === 'heal' && e.sourceUid === enemyNuwa.uid && e.targetUid === boss.uid);
  const mendCap = Math.round(enemyNuwa.atk * 0.78);
  console.log(`REPRO 3 (enemy Nuwa heartlink rescue uncapped on Boss): bossMaxHp=${boss.maxHp}, enemyNuwaAtk=${enemyNuwa.atk}, mendCap=${mendCap}, actualRescueHeal=${nuwaRescueHeal?.amount ?? 0}`);
}

// REPRO 4: guard_qimen (奇门截影阵) triggers on multi-target random_enemies (zhao_ult) and collapses 4 random hits into 1 giant hit!
{
  const save = makeSave(['zhu_bajie', null, null, 'baize', 'yunxiao', null], [], ['guard_qimen'], 25, false);
  const stage: StageDef = {
    id: 'endless-5', chapter: 6, stageNum: 5, name: 'repro_qimen_random', scene: 'east_sea',
    recommendedLv: 25, tacticalTip: '',
    enemies: [{ deityId: 'zhao_gongming', slot: 3, level: 25, hpMult: 5.0, atkMult: 1.0 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 404);
  const qimenCard = state.hand.find((c) => c.sourceId === 'guard_qimen') ?? state.drawPile.find((c) => c.sourceId === 'guard_qimen')!;
  if (!state.hand.includes(qimenCard)) {
    state.drawPile = state.drawPile.filter((c) => c !== qimenCard);
    state.hand.push(qimenCard);
  }
  playCard(state, qimenCard.uid);
  const zhao = state.units.find((u) => u.deityId === 'zhao_gongming')!;
  zhao.rage = 100;
  zhao.intent = {
    uid: zhao.uid, actionKind: 'ultimate', skillName: DEITIES.zhao_gongming.ultimate.name,
    desc: '', vfx: 'zhao_pearls', lockType: 'scatter', targetUids: [], targetSlots: [0, 3, 4],
    fallbackRule: '', isDanger: true,
  };
  const evs = executeArenaRound(state);
  const gTrig = evs.find((e) => e.type === 'guardian_triggered');
  const zhaoDmgHits = evs.filter((e) => e.type === 'damage' && e.sourceUid === zhao.uid && !e.isCounter && !e.isReaction);
  console.log(`REPRO 4 (guard_qimen on random_enemies zhao_ult): triggered=${!!gTrig}, zhaoHitCount=${zhaoDmgHits.length} (expected 4 if not intercepted), amounts=${zhaoDmgHits.map((e) => e.amount)}`);
}

// REPRO 5: Awakened xingtian saved from 0 HP to <= 50% HP by undying/guardian fails to trigger 断首犹战!
{
  const save = makeSave(['xingtian', null, null, null, null, null], [], ['guard_tishen'], 50, true);
  const stage: StageDef = {
    id: '1-1', chapter: 1, stageNum: 1, name: 'repro_xingtian_intercept', scene: 'east_sea',
    recommendedLv: 50, tacticalTip: '',
    enemies: [{ deityId: 'boss_luohou', slot: 4, level: 50, hpMult: 5.0, atkMult: 8.0, isBoss: true }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 505);
  const xt = state.units.find((u) => u.deityId === 'xingtian')!;
  // Give xingtian undying (like from his own ultimate) and stun him so boss hits him
  xt.statuses.push({ id: 'u1', kind: 'undying', turns: 2, stacks: 1, value: 1, sourceId: xt.uid });
  xt.statuses.push({ id: 's1', kind: 'stun', turns: 1, stacks: 1, value: 1, sourceId: 'e_0_boss_luohou' });
  const evs = executeArenaRound(state);
  const saved = evs.some((e) => e.type === 'death_intercept' && e.targetUid === xt.uid);
  const xtGiftTriggered = evs.some((e) => e.type === 'status' && e.targetUid === xt.uid && e.label === AWAKENING_GIFTS.xingtian.name);
  console.log(`REPRO 5 (awakened xingtian saved by undying to 24% HP): saved=${saved}, hpAfter=${xt.hp}/${xt.maxHp} (${Math.round(xt.hp * 100 / xt.maxHp)}%), giftTriggered=${xtGiftTriggered}, passiveUsed=${xt.passiveUsed}`);
}

// REPRO 6: Awakened leizhenzi killing a wet/shocked enemy does NOT conduct 风雷双翅/风雷成网!
{
  const save = makeSave(['leizhenzi', null, null, null, null, null], [], [], 50, true);
  const stage: StageDef = {
    id: '1-1', chapter: 1, stageNum: 1, name: 'repro_leizhenzi_kill', scene: 'east_sea',
    recommendedLv: 50, tacticalTip: '',
    enemies: [
      { deityId: 'enemy_yaksha', slot: 3, level: 1, hpMult: 0.1, atkMult: 0.1 },
      { deityId: 'enemy_yaksha', slot: 5, level: 50, hpMult: 5.0, atkMult: 0.1 },
    ],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 606);
  const e0 = state.units.find((u) => u.uid === 'e_0_enemy_yaksha')!;
  const e1 = state.units.find((u) => u.uid === 'e_1_enemy_yaksha')!;
  e0.statuses.push({ id: 'sh', kind: 'shock', turns: 2, stacks: 1, value: 0.2, sourceId: 'p_0_leizhenzi' });
  const evs = executeArenaRound(state);
  const e0Died = !e0.alive;
  const chainedToE1 = evs.some((e) => e.type === 'damage' && e.targetUid === e1.uid && e.bonusLabel === '传导');
  console.log(`REPRO 6 (leizhenzi kills shocked enemy): e0Died=${e0Died}, chainedToE1=${chainedToE1}`);
}

// REPRO 7: declareEnemyIntents enemy_row when player front row is all dead highlights empty front slots [0,1,2] and targetUids=[]!
{
  const save = makeSave([null, null, null, 'baize', 'yunxiao', 'hou_yi'], [], [], 20, false);
  const stage: StageDef = {
    id: '2-1', chapter: 2, stageNum: 1, name: 'repro_enemy_row_empty_front', scene: 'flame_mountain',
    recommendedLv: 20, tacticalTip: '',
    enemies: [{ deityId: 'enemy_fire_demon', slot: 3, level: 20 }],
    rewards: { gold: 0, jade: 0, firstClearJade: 0 },
  };
  const { state } = createBattleState(stage, save, 707);
  const fd = state.units.find((u) => u.deityId === 'enemy_fire_demon')!;
  fd.rage = 100; // Next round will declare enemy_row ultimate
  executeArenaRound(state); // round 1 -> begins round 2 and declares intents
  console.log(`REPRO 7 (enemy_row with empty player front row): round=${state.round}, intent=${JSON.stringify(fd.intent ? { actionKind: fd.intent.actionKind, lockType: fd.intent.lockType, targetSlots: fd.intent.targetSlots, targetUids: fd.intent.targetUids } : null)}`);
}

// REPRO 8: deleteSlot(idx, expected) with unsaved fresh save when storage slot is null fails with false 'changed' issue!
{
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  };
  const unsaved = createFreshSave(2);
  const ok = deleteSlot(2, unsaved);
  console.log(`REPRO 8 (deleteSlot on unsaved fresh save): ok=${ok} (expected true if null===null, fails because null!==undefined)`);
}

// REPRO 9: All 26 playable heroes' awakening gifts & skill descriptions sanity check
{
  for (const id of PLAYABLE_DEITY_IDS) {
    if (!ASCENSIONS[id]) recordViolation('missing_ascension', id, 'missing ASCENSIONS entry');
    if (!AWAKENING_GIFTS[id]) recordViolation('missing_gift', id, 'missing AWAKENING_GIFTS entry');
    const d = DEITIES[id];
    for (const sk of [d.basic, d.ultimate, d.exclusive.skill]) {
      for (let slv = 1; slv <= 5; slv++) {
        const desc = getSkillDescription(sk, slv);
        if (/\{\w+\}/.test(desc)) recordViolation('unexpanded_template', `${id}.${sk.id}`, desc);
      }
    }
  }
}

console.log('\n=== SUMMARY ===');
console.log(`Elapsed: ${Date.now() - t0}ms`);
console.log(`Total battles fuzzed: ${totalBattles}`);
console.log(`Total distinct violation classes: ${violationCounts.size}`);
if (violations.length > 0) {
  console.log('VIOLATIONS FOUND:');
  for (const v of violations) {
    console.log(`  [${v.category}] (${v.scenario}): ${v.detail}`);
  }
  console.log('Counts by class:');
  for (const [k, c] of violationCounts.entries()) {
    console.log(`  ${c}x  ${k}`);
  }
} else {
  console.log('ZERO INVARIANT VIOLATIONS!');
}
