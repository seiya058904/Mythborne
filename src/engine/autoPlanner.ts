import { DEITIES } from '../data/deities';
import { ROUND_LIMIT } from './limits';
import { CREATION_MAX } from '../data/ascendantSkills';
import { SECRET_SCROLLS } from '../data/scrolls';
import { TREASURES } from '../data/treasures';
import type { BattleState, BattleUnit, CombatCardInstance } from '../types';

/** The UI consumes the iterator a few candidates at a time. Time never changes the search result. */
export interface AutoPlan {
  sequence: string[];
  explored: number;
  passValue: number;
  value: number;
}

const forecast = Symbol('public combat projection');
type Projection = BattleState & { [forecast]: 'mean' | 'adverse' };
export function isForecast(state: BattleState): boolean {
  return forecast in state;
}

function isAdverse(state: BattleState): boolean {
  return (state as Projection)[forecast] === 'adverse';
}

export function forecastCrit(state: BattleState, chance: number, enemy: boolean) {
  if (!isAdverse(state)) return chance;
  return enemy ? Math.min(0.95, chance + 0.12) : chance * 0.84;
}

// Enumerate the public fields explicitly. Copying then overwriting seed/deck would still
// read the hidden stream. Random draws have option value but never enter a projected hand.
function publicPosition(state: BattleState, adverse = false): Projection {
  return {
    [forecast]: adverse ? 'adverse' : 'mean',
    stageId: state.stageId, scene: state.scene, round: state.round, phase: state.phase,
    seed: 0, rngState: 0, winner: null,
    units: state.units.map((u) => ({
      uid: u.uid, deityId: u.deityId, team: u.team, slot: u.slot,
      level: u.level, stars: u.stars, realm: u.realm, skillLv: u.skillLv,
      awakened: u.team === 'player' && u.awakened === true,
      path: u.path, element: u.element, isBoss: u.isBoss, bossPhase: u.bossPhase, bossMaxPhases: u.bossMaxPhases,
      maxHp: u.maxHp, hp: u.hp, atk: u.atk, def: u.def, spd: u.spd, crit: u.crit, critDmg: u.critDmg,
      rage: u.rage, alive: u.alive, statuses: u.statuses.map((s) => ({ ...s })),
      passiveUsed: u.passiveUsed, passiveStacks: u.passiveStacks, intent: u.intent,
      creationStacks: u.creationStacks,
      exclusiveOverride: u.team === 'player' ? u.exclusiveOverride : null,
      plannedAction: u.team === 'player' ? u.plannedAction : 'basic',
      statsDealt: 0, statsTaken: 0, statsHealed: 0, statsShielded: 0, exclusiveCasts: 0,
    })),
    // Definitions and intents are immutable during card play and execution.
    playerSynergies: state.playerSynergies, enemySynergies: state.enemySynergies,
    equippedTreasureIds: state.equippedTreasureIds, equippedTreasureLevels: state.equippedTreasureLevels,
    resonance: state.resonance, spirit: state.spirit, maxSpirit: state.maxSpirit,
    hand: state.hand.map((c) => ({ ...c })), drawPile: [], discardPile: [], exhaustPile: [],
    tuckUsedThisRound: state.tuckUsedThisRound, cardsPlayedThisRound: state.cardsPlayedThisRound,
    previousExclusivePath: state.previousExclusivePath,
    reusablePlayedUidsThisRound: [...state.reusablePlayedUidsThisRound],
    nextRoundSpiritPenalty: state.nextRoundSpiritPenalty, nextSpiritBonus: state.nextSpiritBonus,
    roundProcs: { ...state.roundProcs }, ccImmunityUsedUids: [...state.ccImmunityUsedUids],
    zhaoWealthStacks: state.zhaoWealthStacks,
    enemyWealthStacks: state.enemyWealthStacks,
    playerArray: state.playerArray && { ...state.playerArray }, enemyArray: state.enemyArray && { ...state.enemyArray },
    playerGuardian: state.playerGuardian && { ...state.playerGuardian }, enemyGuardian: null,
    roundTriggerCounts: { ...state.roundTriggerCounts },
    totalCardsPlayed: 0, totalExclusivesPlayed: 0, totalTreasuresActivated: 0,
    totalArraysDeployed: 0, totalGuardiansTriggered: 0, totalReactionsTriggered: 0, log: [],
  };
}

// Evaluate the projected end of combat, not the printed damage on a card. All numbers are
// in fractions of a normal unit's maximum health. Knockouts, living supports and boss HP
// matter more than damage that can be healed away or shield in excess of the cap.
function unitValue(u: BattleUnit, urgency:number, press:boolean): number {
  if (!u.alive) return 0;
  const hp = u.hp / u.maxHp;
  const boss = u.isBoss;
  const player = u.team === 'player';
  const support = DEITIES[u.deityId]?.role === 'support';
  let value = player ? 1.02 : 0.68;
  // Overhealing a safe squad does not buy a turn. Price the last quarter of
  // HP and surplus protection below a clean hit, particularly near timeout.
  const safe=player?Math.min(1,Math.max(0,(hp-.55)/.35)):0;
  const protection=1-safe*.84*urgency;
  value += hp * (boss ? press?6.7:3.7 : player ? 1 : press?2.18:1.18);
  if(player)value-=Math.max(0,hp-.72)*.8*urgency;
  value += Math.min(0.18, hp) * 0.8;
  if (support) value += 0.2;
  if (u.creationStacks) {
    value += (u.creationStacks * .018 + (u.creationStacks >= 3 ? .05 : 0))*protection;
    if (u.creationStacks >= CREATION_MAX) value += hp < .45 ? .36 : .15;
  }
  value += u.rage / 100 * 0.22 + (u.rage >= 100 ? (boss ? 0.45 : 0.14) : 0);
  for (const s of u.statuses) {
    if (!s.turns) continue;
    // Only persistent effects survive into this evaluation (the engine ticks durations).
    switch (s.kind) {
      case 'shield': value += s.value / u.maxHp * (boss ? 2.5 : 0.42*protection); break;
      case 'undying': value += hp < 0.45 ? 0.35 : 0.09*protection; break;
      case 'regen': value += Math.min(1 - hp, s.value) * 0.75; break;
      case 'stun': value -= 0.4; break;
      case 'seal': value -= u.rage >= 95 ? 0.22 : 0.025; break;
      case 'burn': {
        const fraction = s.burnLayers?.reduce((damage, layer) =>
          damage + Math.min(0.055, layer.cap / u.maxHp), 0) ?? 0.055 * s.stacks;
        value -= Math.min(hp, fraction) * (boss ? 3 : 1);
        break;
      }
      case 'def_up': value+=s.value*.32*protection;break;
      case 'atk_up': case 'crit_up': value += s.value * 0.32; break;
      case 'weak_spot': case 'atk_down': case 'def_down': value -= s.value * (boss ? 0.72 : 0.32); break;
      case 'sword_mark': value -= s.stacks * 0.055; break;
      case 'duel': value -= s.stacks * (boss ? .047 : .023); break;
      case 'heartlink': value += s.stacks*.039 + Number(s.stacks===3 && hp<.55)*.11; break;
      case 'reserve': value += s.stacks*(u.rage>=65?.045:.023); break;
      case 'wet': case 'shock': value -= 0.022; break;
    }
  }
  return value;
}

function boardValue(state: BattleState,press:boolean): number {
  if (state.winner === 'player') return 1000;
  let value = state.winner === 'enemy' ? -1000 : 0;
  const urgency=press?Math.min(1,Math.max(0,(state.round-9)/14)):0;
  for (const u of state.units) value += unitValue(u,urgency,press) * (u.team === 'player' ? 1 : -1);
  for (const arr of [state.playerArray, state.enemyArray]) {
    if (!arr) continue;
    const anchor = state.units.find((u) => u.uid === arr.anchorUid);
    if (!anchor?.alive) continue;
    const risk = anchor.hp / anchor.maxHp < 0.24 ? 0.35 : 0;
    value += (0.19 * arr.turnsLeft - risk) * (arr.team === 'player' ? 1 : -1);
  }
  return value + state.zhaoWealthStacks * 0.04 + ((state.nextSpiritBonus ?? 0) - state.nextRoundSpiritPenalty) * 0.11;
}

function reserveCost(state: BattleState, card: CombatCardInstance) {
  if (card.reusable) return 0.008;
  let cost = 0.062 + 0.036 * card.cost;
  const skill = card.category === 'deity' ? DEITIES[card.sourceId].exclusive.skill : null;
  if (skill) {
    const owner = state.units.find((u) => u.uid === card.ownerDeityUid);
    if (owner?.plannedAction === 'ultimate') cost += 0.22;
    if (owner?.statuses.some((s) => s.kind === 'stun' || s.kind === 'seal')) cost += 0.8;
    if ((skill.id === 'nuwa_ex' || skill.id === 'guanyin_ex') &&
        !state.units.some((u) => u.team === 'player' && !u.alive)) cost += 0.55;
  }
  const breaksArray = card.sourceId === 'art_break_array' || skill?.breakArray || TREASURES[card.sourceId]?.active.breakArray;
  // A phase change can put up fresh shields or an array. Keep the one-use
  // shield breaker in reserve when the current array is about to expire.
  if (breaksArray && state.units.some((u) => u.alive && u.isBoss && u.bossPhase < u.bossMaxPhases)) {
    const future = card.sourceId === 'art_break_array' ? 0.55 : 0.16;
    if (!state.enemyArray) cost += future;
    else if (state.enemyArray.turnsLeft === 1) cost += future * 0.5;
  }
  return cost;
}

interface Choice {
  state: Projection;
  sequence: string[];
  mask: number;
  cost: number;
  draw: number;
  value: number;
}

const MAX_PLIES = 5;
const BEAM_WIDTH = 4;
const MAX_VISITS = 48;

/**
 * Bounded, deterministic beam search. Every prefix is also a legal "end planning" option.
 * Re-run it after each real play, including any draw or RNG change revealed by that play.
 * The engine functions are passed in to keep this module independent of the live state.
 */
export function* searchTurn(
  state: BattleState,
  play: (s: BattleState, uid: string) => { ok: boolean },
  resolve: (s: BattleState) => void,
): Generator<void, AutoPlan> {
  const empty: AutoPlan = { sequence: [], explored: 0, passValue: 0, value: 0 };
  if (state.phase !== 'player_planning' || !state.hand.some((c) => c.cost <= state.spirit && !c.sealed)) return empty;
  const available = state.drawPile.length + state.discardPile.length;
  const ifHeld = Math.min(3, available, 7 - state.hand.length);
  // Add a safety margin when a declared ultimate or damaged ally makes a high roll lethal.
  const risk = state.units.some((u) => u.alive && (u.team === 'player' ? u.hp < u.maxHp * 0.35 : u.intent?.actionKind === 'ultimate'));
  const initial = publicPosition(state, risk);
  // Decide once, before exploring alternatives. Crossing the safety threshold
  // in one projection must never change the ruler for that particular branch.
  const press=state.units.every(u=>u.team!=='player'||(u.alive && u.hp>=.8*u.maxHp &&
    u.hp+(u.statuses.find(st=>st.kind==='shield')?.value??0)>=1.08*u.maxHp));
  const evaluate = (s: BattleState) => {
    if (s.winner) return boardValue(s,press);
    const arena = publicPosition(s, risk);
    if (!arena.winner && arena.phase !== 'finished') resolve(arena);
    return boardValue(arena,press);
  };
  const passValue = evaluate(initial);
  const plan = { ...empty, value: passValue, passValue };
  if (passValue >= 1000) return plan;
  yield;
  let frontier: Choice[] = [{ state: initial, sequence: [], mask: 0, cost: 0, draw: 0, value: passValue }];
  const maxDepth = Math.min(initial.hand.length, MAX_PLIES, 8 - state.cardsPlayedThisRound);
  for (let depth = 0; depth < maxDepth && frontier.length; depth++) {
    const next = new Map<number, Choice>();
    for (const branch of frontier) {
      for (const [i, card] of initial.hand.entries()) {
        if (branch.mask & (1 << i) || card.cost > branch.state.spirit || card.sealed) continue;
        const position = publicPosition(branch.state, risk);
        if (!play(position, card.uid).ok) continue;
        const sequence = [...branch.sequence, card.uid];
        const mask = branch.mask | 1 << i;
        // Only the remaining turns can benefit from holding a non-reusable card.
        const cost = branch.cost + reserveCost(branch.state, card)*Math.min(1,Math.max(0,ROUND_LIMIT-state.round)/5);
        const art = SECRET_SCROLLS[card.sourceId]?.artEffect;
        const requested = art?.kind === 'spirit_draw' ? art.secondaryValue ?? 1 : TREASURES[card.sourceId]?.active.drawCards ?? 0;
        const draw = Math.min(available, 7 - position.hand.length, branch.draw + requested);
        const board = evaluate(position);
        // Holding too many cards can block next round's draws. Only use the visible
        // number of cards and available slots. The identities of draws remain unknown.
        const nextDraw = Math.min(3, available - draw, 7 - position.hand.length - draw);
        const drawBonus = draw * (position.spirit ? 0.085 : 0.02) + (nextDraw - ifHeld) * 0.055;
        // Equal board results should prefer the order that actually earns the
        // four-relic refund, leaving enough spirit for another legal play.
        const paired = position.roundProcs?.duoRefund && !initial.roundProcs?.duoRefund;
        const value = board - cost + (board < 1000 ? drawBonus + (paired ? .055 : 0) : 0);
        if (value > plan.value + 1e-6) {
          plan.value = value;
          plan.sequence = sequence;
        }
        // Competing orders of the same set should not evict every other combination.
        if (!position.winner && value > (next.get(mask)?.value ?? -Infinity)) {
          next.set(mask, { state: position, sequence, mask, cost, draw, value });
        }
        plan.explored++;
        if (plan.explored >= MAX_VISITS) return plan;
        yield;
      }
    }
    if (plan.value > 900) break;
    frontier = [...next.values()].sort((a, b) =>
      (b.value + b.state.spirit * 0.055) - (a.value + a.state.spirit * 0.055) || a.mask - b.mask
    ).slice(0, BEAM_WIDTH);
  }
  return plan;
}
