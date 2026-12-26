import { DEITIES } from '../data/deities';
import { ROUND_LIMIT } from './limits';
import { CREATION_MAX } from '../data/ascendantSkills';
import { SECRET_SCROLLS } from '../data/scrolls';
import { TREASURES } from '../data/treasures';
import { getStatus, getTeamTreasurePassive, isFrontRow } from './battleSummaryHelpers';
import { isBuff, isDebuff } from './status';
import type { BattleState, BattleUnit, CombatCardInstance, StatusEffect } from '../types';

/** The UI consumes the iterator a few candidates at a time. Time never changes the search result. */
export interface AutoPlan {
  sequence: string[];
  explored: number;
  passValue: number;
  value: number;
}

const forecast = Symbol('public combat projection');
type Projection = BattleState & { [forecast]: 'mean' | 'adverse' | 'no_player_crit' };
export function isForecast(state: BattleState): boolean {
  return forecast in state;
}

export function forecastCrit(state: BattleState, chance: number, enemy: boolean) {
  const mode = (state as Projection)[forecast];
  if (mode === 'no_player_crit' && !enemy) return 0;
  if (mode !== 'adverse' && mode !== 'no_player_crit') return chance;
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

function burnFraction(u: BattleUnit, burn: StatusEffect) {
  return burn.burnLayers?.reduce((sum, layer) => sum + Math.min(.055, layer.cap / u.maxHp), 0)
    ?? .055 * burn.stacks;
}

// Only marks still present AFTER the actual projected actions need option
// value. Estimate reach from surviving units and their public rage, never
// declare a future intent or assume an exclusive will be played.
function naturalSkill(u: BattleUnit) {
  if (getStatus(u, 'stun')) return;
  const def = DEITIES[u.deityId];
  return u.rage >= 100 && !getStatus(u, 'seal') ? def.ultimate : def.basic;
}

function followUp(state: BattleState, target: BattleUnit, mark: StatusEffect) {
  let best = 0;
  for (const actor of state.units) {
    if (!actor.alive || actor.team === target.team ||
        (mark.kind === 'kindling' && actor.uid === mark.sourceId)) continue;
    const skill = naturalSkill(actor);
    if (!skill) continue;
    if (mark.kind === 'sutra') {
      const wind = skill.power && getStatus(actor, 'tailwind');
      if (!wind && !skill.statuses?.some(s => !s.onSelf && isDebuff(s.kind))) continue;
    } else if (!skill.power) continue;
    // Delayed value is discounted even for wide attacks: purges, a
    // change of skill and an earlier kill can all remove the opportunity.
    if (skill.target === 'all_enemies' || !skill.power) return .5;
    if (!isFrontRow(target) && !skill.pierceFront &&
        (skill.target === 'front_enemy' || skill.target === 'enemy_row') &&
        state.units.some(u => u.alive && u.team === target.team && isFrontRow(u))) continue;
    const aligned = skill.target === 'enemy_row' || actor.slot % 3 === target.slot % 3;
    best = Math.max(best, aligned ? .35 : .15);
  }
  return best;
}

// Evaluate the projected end of combat, not the printed damage on a card. All numbers are
// in fractions of a normal unit's maximum health. Knockouts, living supports and boss HP
// matter more than damage that can be healed away or shield in excess of the cap.
function unitValue(state: BattleState, u: BattleUnit, urgency: number): number {
  if (!u.alive) return 0;
  const hp = u.hp / u.maxHp;
  const boss = u.isBoss;
  const player = u.team === 'player';
  const support = DEITIES[u.deityId]?.role === 'support';
  let value = player ? 1.35 : 1.12;
  // A wall on a healthy back line is worth less than the same shield on the
  // ally in danger. The round cap still matters after losing a teammate.
  const safe = player ? Math.min(1, Math.max(0, (hp - .45) / .5)) : 0;
  const protection = 1 - safe * (.72 + .24 * urgency);
  value += hp * (boss ? 5.6 + 2.5 * urgency : player ? 1 : 2.4 + urgency);
  if (player) value -= Math.max(0, hp - .6) * (.65 + .3 * urgency);
  value += Math.min(.2, hp) * 1.2;
  if (support) value += player ? .24 : .6;
  if (u.creationStacks) {
    value += (u.creationStacks * .018 + (u.creationStacks >= 3 ? .05 : 0))*protection;
    if (u.creationStacks >= CREATION_MAX) value += hp < .45 ? .36 : .15;
  }
  value += u.rage / 100 * .16 + (u.rage >= 100 ? (boss ? .25 : .09) : 0);
  for (const s of u.statuses) {
    if (!s.turns) continue;
    // Only persistent effects survive into this evaluation (the engine ticks durations).
    switch (s.kind) {
      case 'shield': value += s.value / u.maxHp * (boss ? 4 : player ? .48 * protection : 1.35); break;
      case 'undying': value += hp < 0.45 ? 0.35 : 0.09*protection; break;
      case 'regen': value += Math.min(1 - hp, s.value) * 0.75; break;
      case 'stun': value -= 0.4; break;
      case 'seal': value -= u.rage >= 95 ? 0.22 : 0.025; break;
      case 'burn': value -= Math.min(hp, burnFraction(u, s)) * (boss ? 3 : 1); break;
      case 'kindling': {
        const burn = getStatus(u, 'burn');
        if (!burn) break;
        const amp = player ? 1 : 1 + (getTeamTreasurePassive(state, 'burn_amplify')?.val ?? 0);
        const tick = Math.min(hp, burnFraction(u, burn) * amp);
        value -= followUp(state, u, s) * tick * (boss ? 4 : 1.8);
        break;
      }
      case 'tailwind': {
        if (!naturalSkill(u)?.power) break;
        // Discount the best surviving column since its first victim can
        // change. Use the public attack stat for the .25-strength burn cap.
        const columns = [0, 0, 0];
        const cap = u.atk * (.85 + .25 * 1.35);
        for (const foe of state.units) {
          if (!foe.alive || foe.team === u.team || getStatus(foe, 'sutra') ||
              DEITIES[foe.deityId].passive.key === 'nezha_lotus') continue;
          const hit = Math.min(.055, cap / foe.maxHp, foe.hp / foe.maxHp);
          columns[foe.slot % 3] += hit * (foe.isBoss ? 3 : 1);
        }
        value += Math.max(...columns) * .7;
        break;
      }
      case 'sutra': value += .095 * followUp(state, u, s); break;
      case 'penance': {
        // The current round's boss drain budget has already been applied.
        // Next turn only the rage actually held and one buff can be taken.
        const transfer = Math.min(s.value, u.rage) * .003;
        const purge = u.statuses.some(st => st.turns > 0 && isBuff(st.kind)) ? .07 : 0;
        const interrupt = !player && u.rage >= 100 && transfer ? .12 : 0;
        value -= (transfer + purge + interrupt) * followUp(state, u, s);
        break;
      }
      case 'def_up': value+=s.value*.32*protection;break;
      case 'atk_up': case 'crit_up': value += s.value * (player && u.rage >= 80 ? .48 : .32); break;
      case 'weak_spot': case 'atk_down': case 'def_down': value -= s.value * (boss ? .85 : .38); break;
      case 'sword_mark': value -= s.stacks * 0.055; break;
      case 'duel': value -= s.stacks * (boss ? .047 : .023); break;
      case 'heartlink': value += s.stacks*.039 + Number(s.stacks===3 && hp<.55)*.11; break;
      case 'reserve': value += s.stacks*(u.rage>=65?.045:.023); break;
      case 'wet': case 'shock': value -= 0.022; break;
    }
  }
  return value;
}

function enemyRemainder(state: BattleState) {
  let remaining = 0;
  for (const u of state.units) if (u.alive && u.team === 'enemy') remaining += 1 + u.hp / u.maxHp;
  return remaining;
}

function boardValue(state: BattleState): number {
  if (state.round >= ROUND_LIMIT) {
    // A surviving enemy at the cap is a defeat. If no expected line wins,
    // leave the smallest possible gap for an above-average hit to close.
    return -1000 - enemyRemainder(state);
  }
  let value = state.winner === 'enemy' ? -1000 : 0;
  const urgency = Math.max(0, 1 - (ROUND_LIMIT - state.round) / 12);
  for (const u of state.units) value += unitValue(state, u, urgency) * (u.team === 'player' ? 1 : -1);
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
  if ((skill?.id === 'nuwa_ex' || skill?.id === 'guanyin_ex') &&
      !state.units.some((u) => u.team === 'player' && !u.alive)) cost += 1.48;
  const breaksArray = card.sourceId === 'art_break_array' || skill?.breakArray || TREASURES[card.sourceId]?.active.breakArray;
  // A phase change can put up fresh shields or an array. Keep the one-use
  // shield breaker in reserve when the current array is about to expire.
  if (breaksArray && state.units.some((u) => u.alive && u.isBoss && u.bossPhase < u.bossMaxPhases)) {
    const future = card.sourceId === 'art_break_array' ? .8 : .16;
    if (!state.enemyArray) cost += future;
    else if (state.enemyArray.turnsLeft === 1) cost += future * 0.5;
  }
  return cost;
}

interface Choice {
  state: Projection;
  sequence: string[];
  mask: number;
  immediateOrder: number;
  cost: number;
  draw: number;
  priority: number;
}

const MAX_PLIES = 5;
const BEAM_WIDTH = 4;
const MAX_VISITS = 48;
const WIN = 1000;
const LIKELY_WIN = 500;

function possibleGuardian(state: BattleState, card: CombatCardInstance) {
  if (card.category !== 'guardian') return true;
  if (state.playerGuardian && !state.playerGuardian.triggered) return false;
  // A declared ultimate can downgrade to a basic, never the reverse.
  const trigger = SECRET_SCROLLS[card.sourceId].guardianSpec?.trigger;
  if (trigger === 'on_enemy_ult')
    return state.units.some(u => u.alive && u.team === 'enemy' && u.intent?.actionKind === 'ultimate');
  if (trigger !== 'on_enemy_aoe' && trigger !== 'on_backline_hit') return true;
  const targets = trigger === 'on_enemy_aoe'
    ? ['all_enemies', 'enemy_row', 'enemy_col'] : ['front_enemy', 'back_enemy', 'any_enemy'];
  return state.units.some(u => {
    if (u.team !== 'enemy' || !u.alive) return false;
    const d = DEITIES[u.deityId];
    return targets.includes(d.basic.target) || u.intent?.actionKind === 'ultimate' && targets.includes(d.ultimate.target);
  });
}

// Keep different starts of a possible refund even when the set of cards
// played is identical. The actual payment always goes through playCard.
function pendingChain(state: BattleState) {
  const path = state.previousExclusivePath;
  if (!path || state.roundProcs?.duoRefund) return 0;
  const { pattern, primaryPath, secondaryPath } = state.resonance;
  if (pattern === '2-2-0' && path === secondaryPath) return 2;
  return path === primaryPath && (pattern === '4-0-0' || pattern === '3-1-0' || pattern === '2-2-0') ? 1 : 0;
}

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
  if (state.phase !== 'player_planning' || state.cardsPlayedThisRound >= 8) return empty;
  const cards = state.hand.filter(c => !c.sealed && !(c.reusable && state.reusablePlayedUidsThisRound.includes(c.uid))
    && possibleGuardian(state, c));
  if (!cards.some(c => c.cost <= state.spirit)) return empty;
  const available = state.drawPile.length + state.discardPile.length;
  const ifHeld = Math.min(3, available, 7 - state.hand.length);
  // Add a safety margin when a declared ultimate or damaged ally makes a high roll lethal.
  const risk = state.units.some((u) => u.alive && (u.team === 'player' ? u.hp < u.maxHp * 0.35 : u.intent?.actionKind === 'ultimate'));
  const initial = publicPosition(state, risk);
  const reserve = Math.min(1, Math.max(0, ROUND_LIMIT - state.round) / 5);
  const marshal = initial.units.find(u => u.team === 'player' && u.alive && u.deityId === 'jiang_ziya');
  const evaluate = (s: BattleState, sequence: string[]) => {
    const arena = s.winner ? s : publicPosition(s, risk);
    if (!arena.winner) resolve(arena);
    if (arena.winner !== 'player') {
      let score = boardValue(arena);
      // Judge the whole prefix. A later cleanse (or Tang Sanzang) can rescue
      // a stunned caster, and a later drum may have funded a free ultimate.
      for (let i = 0; i < s.units.length; i++) {
        const u = s.units[i];
        if (!u.exclusiveOverride || initial.units[i].exclusiveOverride) continue;
        if (!arena.units[i].exclusiveCasts) score -= .8;
        else if (u.rage >= 100 && (!marshal?.awakened || initial.units[i].rage >= 100)) score -= reserve * .22;
      }
      return score;
    }
    // Expected crit damage can turn a near miss into an apparent kill. Only
    // stop searching when this line also wins without ordinary player crits.
    // Replay the prefix too, since relics can crit before the arena begins.
    const floor = publicPosition(initial);
    floor[forecast] = 'no_player_crit';
    for (const uid of sequence) {
      if (floor.winner || !play(floor, uid).ok) break;
    }
    if (!floor.winner) resolve(floor);
    return floor.winner === 'player' ? WIN : LIKELY_WIN - enemyRemainder(floor);
  };
  const passValue = evaluate(initial, []);
  const plan = { ...empty, value: passValue, passValue };
  if (passValue >= WIN) return plan;
  yield;
  // In the absence of card-play passives, arming a deity only replaces its
  // arena action. The other cards' relative order still matters. Cache the
  // arena score alone, never the cost, refund, draw or legal continuations.
  const ordered = marshal || state.equippedTreasureIds.includes('zhuxian_sword_map');
  const deferred = cards.map(c => !ordered && (c.category === 'deity' ||
    c.category === 'guardian' && ['on_enemy_ult', 'on_enemy_aoe', 'on_backline_hit']
      .includes(SECRET_SCROLLS[c.sourceId].guardianSpec!.trigger)));
  const scores = deferred.some(Boolean) ? new Map<number, number>() : null;
  let frontier: Choice[] = [{ state: initial, sequence: [], mask: 0, immediateOrder: 0,
    cost: 0, draw: 0, priority: passValue }];
  const maxDepth = Math.min(cards.length, MAX_PLIES, 8 - state.cardsPlayedThisRound);
  for (let depth = 0; depth < maxDepth && frontier.length; depth++) {
    const next = new Map<number, Choice>();
    for (const branch of frontier) {
      for (const [i, card] of cards.entries()) {
        if (branch.mask & (1 << i) || card.cost > branch.state.spirit) continue;
        const position = publicPosition(branch.state, risk);
        if (!play(position, card.uid).ok) continue;
        const sequence = [...branch.sequence, card.uid];
        const mask = branch.mask | 1 << i;
        // Only the remaining turns can benefit from holding a non-reusable card.
        const cost = branch.cost + reserveCost(branch.state, card) * reserve;
        const art = SECRET_SCROLLS[card.sourceId]?.artEffect;
        const requested = art?.kind === 'spirit_draw' ? art.secondaryValue ?? 1 : TREASURES[card.sourceId]?.active.drawCards ?? 0;
        const draw = Math.min(available, 7 - position.hand.length, branch.draw + requested);
        // Encode one nonzero digit per immediate play, followed by the card set.
        const immediateOrder = deferred[i] ? branch.immediateOrder : branch.immediateOrder * (cards.length + 1) + i + 1;
        const key = immediateOrder * (1 << cards.length) + mask;
        let board = scores?.get(key);
        if (board === undefined) {
          board = evaluate(position, sequence);
          scores?.set(key, board);
        }
        // Holding too many cards can block next round's draws. Only use the visible
        // number of cards and available slots. The identities of draws remain unknown.
        const nextDraw = Math.min(3, available - draw, 7 - position.hand.length - draw);
        const drawBonus = draw * (position.spirit ? 0.085 : 0.02) + (nextDraw - ifHeld) * 0.055;
        // Equal board results should prefer the order that actually earns the
        // four-relic refund, leaving enough spirit for another legal play.
        const paired = position.roundProcs?.duoRefund && !initial.roundProcs?.duoRefund;
        const future = state.round < ROUND_LIMIT ? drawBonus + (paired ? .055 : 0) : draw * (position.spirit ? .02 : 0);
        const value = board - cost + (board < LIKELY_WIN / 2 ? future : 0);
        if (value > plan.value + 1e-6) {
          plan.value = value;
          plan.sequence = sequence;
        }
        // Don't let a spent branch occupy a beam slot. Prefer the order
        // that can continue a resonance chain or afford another card.
        if (!position.winner && depth + 1 < maxDepth && cards.some((c, j) =>
          !(mask & (1 << j)) && c.cost <= position.spirit && (c.category !== 'guardian' || !position.playerGuardian))) {
          const chain = pendingChain(position);
          const slot = mask * 3 + chain;
          const priority = value + position.spirit * .09 + (chain ? .04 : 0);
          if (priority > (next.get(slot)?.priority ?? -Infinity)) {
            next.set(slot, { state: position, sequence, mask, immediateOrder, cost, draw, priority });
          }
        }
        plan.explored++;
        if (plan.explored >= MAX_VISITS) return plan;
        yield;
      }
    }
    if (plan.value > LIKELY_WIN) break;
    frontier = [...next.values()].sort((a, b) => b.priority - a.priority || a.mask - b.mask).slice(0, BEAM_WIDTH);
  }
  return plan;
}
