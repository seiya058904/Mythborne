import { DAO_LIMIT, DAO_REALMS } from '../data/daoRealm';
import { absorb, bank, commitStroke, creditBoost, creditControl, DUEL, duelPenetration, forecastEvents, LINK, nurture, RESERVE,
  statusFrame as emitStatus, type Boost } from './battleLinks';
import { DAO_TEAM_RAGE, SWORD_DAMAGE_PERCENT, SWORD_DRAIN, DEMON, demonFury, DEITIES, WUKONG, eyeBeamPercent, eyeBeamPower, getBattleSkillDescription, getElementModifier, getSkillDescription, getSkillMultiplier } from '../data/deities';
import { AWAKENING_GIFTS, BOSS_DRAIN_LIMIT, CREATION_MAX } from '../data/ascendantSkills';
import { additiveStatus, ageStat, grantStat, isBuff, isDebuff, LIMITS } from './status';
import { deityAspect } from '../data/apotheosis';
import { FORMATION, GUARDIAN, SECRET_SCROLLS } from '../data/scrolls';
import { computeResonance, getTreasureActiveDescription, getTreasureActiveMultiplier, getTreasurePassiveValue, TREASURES } from '../data/treasures';
import { computeDeityStats, healthScale, roleHealth } from './progression';
import { BOND, bondStats, hasBond } from './bonds';
import { MAX_HEROES, MAX_RELICS, MAX_SCROLLS, SIMULATION_ROUND_GUARD, recoveryFactor, FINAL_ROUND, thunderRatio, enemyAttackBonus, directAttack } from './limits';
import { forecastCrit, isForecast, searchTurn, type AutoPlan } from './autoPlanner';
import { BASE_SPIRIT, drawableCount, HAND_LIMIT, PLAYS_PER_ROUND } from './handRules';
import { slotNames } from './loadout';
import {
  canRevive,
  computeSynergies,
  formationScale,
  getFormationDetails,
  getGuardianDetails,
  getShieldTotal,
  getStatus,
  getSynergyTier,
  getTeamTreasurePassive,
  isFrontRow,
  openingHp, reposition, rowStrike,
  openingHandSize,
  pickBestArrayAnchor,
} from './battleSummaryHelpers';
import type {
  ActiveArrayState,
  ActiveGuardianState,
  BattleEvent,
  BattleState,
  BattleSummaryReport,
  BattleUnit,
  CardPlayPreview,
  CombatCardInstance,
  ElementReactionKind,
  EnemyIntent,
  OwnedDeity,
  OwnedTreasure,
  PathType,
  SaveSlotData,
  SkillSpec,
  StageDef,
  StatusEffect,
  StatusKind,
  TreasureActiveEffect,
} from '../types';

export {
  computeSynergies,
  getFormationDetails,
  getGuardianDetails,
  getShieldTotal,
  getStatus,
  getSynergyTier,
  isFrontRow,
  openingHp, reposition, rowStrike,
  openingHandSize,
  pickBestArrayAnchor,
};

// ==============================================================================
// DETERMINISTIC PRNG & GRID HELPERS
// ==============================================================================

function nextRand(state: BattleState): number {
  // Only median outcomes for uncertain status rolls in a public projection.
  // Crit damage is integrated separately using its actual visible probability.
  if (isForecast(state)) return 0.5;
  let t = (state.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function shuffleDeterministic<T>(state: BattleState, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand(state) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getRowIndex(unit: BattleUnit): number {
  return unit.slot <= 2 ? 0 : 1;
}

export function getColIndex(unit: BattleUnit): number {
  return unit.slot % 3;
}

type CastEvent = Extract<BattleEvent, { type: 'cast' }>;

/** Ownership, not level or the enemy template, selects an awakened form. */
function hasGift(unit: BattleUnit, id: string) {
  return unit.team === 'player' && unit.awakened === true && unit.deityId === id;
}

type Side = BattleUnit['team'];
function opposite(side: Side): Side { return side === 'player' ? 'enemy' : 'player'; }
function livingHero(state: BattleState, id: string, awakened = false, side: Side = 'player') {
  return state.units.find(u => u.team === side && u.deityId === id && u.alive && u.hp > 0 &&
    (!awakened || u.awakened));
}


const DAO_ALLY_ATK = .10;

// Both kinds of life growth use the original battle maximum.
// Their order must not compound them or change the missing amount.
function baseVitality(u: BattleUnit) {
  return u.maxHp - (u.daoVitality ?? 0) - (u.vitalityBonus ?? 0);
}

// One shared stack count. Scale current health with its cap so oscillating
// between tiers cannot heal wounds, kill an ally or count as another hit.
function setDao(state:BattleState, caster:BattleUnit, stacks:number, events:BattleEvent[]) {
  if (stacks === caster.daoStacks) return;
  const falling = stacks < (caster.daoStacks ?? 0);
  for (const u of state.units) {
    if (u.team !== caster.team) continue;
    const bonus = Math.round(baseVitality(u) * .08 * stacks);
    const oldMax = u.maxHp;
    u.maxHp += bonus - (u.daoVitality ?? 0);
    u.daoVitality = bonus;
    u.daoStacks = stacks;
    if (u.hp > 0) {
      const change = u.hp * (u.maxHp - oldMax) / oldMax;
      u.hp = Math.max(1, u.hp + Math.floor(change * (falling ? 1 : recoveryFactor(state.round))));
    }
    const label = (falling ? '跌境·' : '') + DAO_REALMS[stacks-1].name;
    emitStatus(u, events, 'regen', u === caster ? label : '', false, undefined, u.hp);
  }
}

function loseRealm(state:BattleState, u:BattleUnit, effective:number, events:BattleEvent[]) {
  if (effective > 0 && u.deityId === 'hongjun' && (u.daoStacks ?? 0) > 1)
    setDao(state,u,u.daoStacks! - 1,events);
}

// Keep the original defensive grants intact. Losing or reviving Luohou
// changes the value of an existing ward immediately, including its expiry.
function demonAura(state: BattleState, recipient: BattleUnit) {
  return recipient.deityId !== 'luohou' && livingHero(state, 'luohou', false, recipient.team) ? 1 - DEMON.penalty/100 : 1;
}

function claimSoul(owner: BattleUnit | undefined, victim: BattleUnit, events: BattleEvent[]) {
  if (!owner?.alive || owner === victim || owner.deityId !== 'luohou') return;
  const souls = owner.demonSouls ?? [];
  if (souls.length >= DEMON.cap || souls.includes(victim.uid)) return;
  owner.demonSouls = [...souls, victim.uid];
  emitStatus(owner, events, 'atk_up', '魔威·' + owner.demonSouls.length + '层');
}

function teamProc(state: BattleState, team: Side, key: string, cap = 1) {
  return takeProc(state,team==='enemy'?'enemy:'+key:key,cap);
}

function wealth(state: BattleState, team: Side) {
  return team==='player' ? state.zhaoWealthStacks : state.enemyWealthStacks ?? 0;
}

// The cast is queued before contact. Label it only when the hit or its aftermath
// actually qualified. This also keeps the public planner and real action identical.
function markGift(cast: CastEvent) {
  cast.awakening = AWAKENING_GIFTS[cast.deityId].name;
}

/** Individual passives must not spend another passive's trigger allowance. */
function takeProc(state: BattleState, key: string, limit = 1) {
  const used = state.roundProcs ??= {};
  const count = used[key] ?? 0;
  if (count >= limit) return false;
  used[key] = count + 1;
  return true;
}

const STATUS_CN: Record<StatusKind, string> = {
  lifesteal: '吸血', debuff_immunity: '清心',
  tailwind: '借风', kindling: '火引', sutra: '净衣', penance: '戒印',
  heartlink: '补天契', duel: '斗痕', reserve: '蓄势',
  shield: '护盾',
  burn: '灼烧',
  shock: '感电',
  wet: '潮湿',
  stun: '眩晕',
  seal: '封法',
  taunt: '嘲讽',
  atk_up: '攻+',
  atk_down: '攻-',
  def_up: '护体',
  def_down: '破甲',
  spd_up: '速+',
  spd_down: '缓速',
  crit_up: '暴+',
  sword_mark: '剑印',
  weak_spot: '破绽',
  undying: '免死',
  thorns: '荆棘',
  regen: '再生',
};

// ==============================================================================
// ARRAY & GUARDIAN RUNTIME HELPERS
// ==============================================================================

function activeFormation(state: BattleState, scrollId: string, anchor: BattleUnit, name?: string): ActiveArrayState {
  const def = SECRET_SCROLLS[scrollId];
  const { effectKey, propId } = def.arraySpec!;
  const spec = getFormationDetails(state, scrollId, anchor.team)!;
  return {
    scrollId, name: name ?? def.name, team: anchor.team, anchorUid: anchor.uid,
    effectKey, turnsLeft: spec.duration, propId, backlashDesc: spec.backlashDesc,
    teamBonusDesc: spec.teamBonusDesc, anchorBonusDesc: spec.anchorBonusDesc,
  };
}

/** A formation raised by Fuxi still protects its anchor, at no card cost. */
function deployPlayerArray(state: BattleState, scrollId: string, anchor: BattleUnit, events: BattleEvent[], caster?: BattleUnit) {
  const replaced = state.playerArray?.name;
  const array = activeFormation(state, scrollId, anchor);
  if (caster) array.turnsLeft = 2;
  state.playerArray = array;
  state.totalArraysDeployed += 1;
  events.push({ type: 'array_deployed', array: { ...array }, replaced });
  addStatus(state, anchor, caster?.uid ?? scrollId, { kind: 'shield', turns: 2, value: Math.round(anchor.maxHp * 0.14) }, events);
}

function getTeamArray(state: BattleState, team: 'player' | 'enemy'): ActiveArrayState | null {
  return team === 'player' ? state.playerArray : state.enemyArray;
}

function setTeamArray(state: BattleState, team: 'player' | 'enemy', arr: ActiveArrayState | null): void {
  if (team === 'player') state.playerArray = arr;
  else state.enemyArray = arr;
}

function getTeamGuardian(state: BattleState, team: 'player' | 'enemy'): ActiveGuardianState | null {
  return team === 'player' ? state.playerGuardian : state.enemyGuardian;
}

function setTeamGuardian(state: BattleState, team: 'player' | 'enemy', g: ActiveGuardianState | null): void {
  if (team === 'player') state.playerGuardian = g;
  else state.enemyGuardian = g;
}

// ==============================================================================
// EFFECTIVE COMBAT STATS (Resonance + Arrays + Passives + Statuses)
// ==============================================================================

export function getEffectiveSpd(state: BattleState, unit: BattleUnit): number {
  let spd = unit.spd;
  const up = getStatus(unit, 'spd_up');
  const dn = getStatus(unit, 'spd_down');
  if (up) spd *= 1 + up.value;
  if (dn) spd *= 1 - Math.min(LIMITS.spd_down, dn.value);

  if (unit.team === 'player') {
    const cycleT = getTeamTreasurePassive(state, 'primordial_cycle');
    if (cycleT) spd *= 1 + cycleT.val * 0.6;
  }

  // Jiang Ziya team initiative
  if (state.units.some((u) => u.alive && u.team === unit.team && u.deityId === 'jiang_ziya')) {
    spd *= 1.06;
  }
  return Math.max(40, Math.round(spd));
}

const REAR_DAMAGE = .75;

// Snapshot both ranks once per team-wide cast. Transfer attack weight, not extra hits:
// 3+3 gives 1.6 per front and .4 per rear before defense and rear cover.
// A lone survivor cannot be charged for more than one ally.
function formationCover(targets: BattleUnit[]) {
  const front = targets.filter(isFrontRow).length;
  const rear = targets.length - front;
  if (!front || !rear) return undefined;
  const transfer = .6 * Math.min(front, rear);
  return { front: 1 + transfer / front, rear: 1 - transfer / rear };
}

export function getEffectiveAtk(state: BattleState, unit: BattleUnit, support = false): number {
  let atk = unit.atk;
  const up = getStatus(unit, 'atk_up');
  const dn = getStatus(unit, 'atk_down');
  let bonus = up?.value ?? 0;
  if (livingHero(state,'luohou',false,unit.team)) bonus += DEMON.attack/100;
  if (unit.daoStacks) bonus += unit.deityId === 'hongjun' ? DAO_REALMS[unit.daoStacks-1].attack / 100 : DAO_ALLY_ATK * unit.daoStacks;
  let penalty = dn?.value ?? 0;

  // 3-Path Treasure Resonance (ONLY boosts matching path deities!)
  if (unit.team === 'player') {
    const rb = state.resonance.perPathBonus[unit.path];
    if (rb && rb.atkPct > 0) bonus += rb.atkPct;
    const cycleT = getTeamTreasurePassive(state, 'primordial_cycle');
    if (cycleT) bonus += cycleT.val;
    const thornsT = getTeamTreasurePassive(state, 'shield_thorns');
    if (thornsT && getShieldTotal(unit) > 0) bonus += thornsT.val * 0.45;
  }
  const coins = wealth(state, unit.team);
  if (coins >= 2 && livingHero(state, 'zhao_gongming', false, unit.team))
    bonus += Math.min(0.18, Math.floor(coins / 2) * 0.06);

  // Active team array attack buffs (amplified by 河图洛书 array_fortify!)
  const myArr = getTeamArray(state, unit.team);
  if (myArr?.effectKey === 'zhuxian_sword_array') bonus += FORMATION.swordAtk * formationScale(state, myArr.team);
  const oppArr = getTeamArray(state, unit.team === 'player' ? 'enemy' : 'player');
  if (oppArr?.effectKey === 'jiuqu_yellow_array') {
    penalty += FORMATION.yellowDebuff * formationScale(state, oppArr.team);
  }

  // Deity-specific passives
  const def = DEITIES[unit.deityId];
  atk *= (1 + bonus) * (1 - Math.min(penalty, LIMITS.atk_down));
  if (unit.swordWill) atk *= 1 + unit.swordWill * .18;
  if (unit.bastion) atk *= 1 + unit.bastion * .18;
  if(unit.deityId==='nezha' && unit.passiveUsed)atk*=1.45;
  if (def?.passive.key === 'xingtian_fury') {
    const lostPct = Math.max(0, 1 - unit.hp / Math.max(1, unit.maxHp));
    atk *= 1 + lostPct * 1.6;
  }
  if (unit.team === 'player') {
    const lowSurge = getTeamTreasurePassive(state, 'low_hp_surge');
    if (lowSurge) atk *= 1 + lowSurge.val * Math.min(1, (1-unit.hp/unit.maxHp)/.45);
    const killMom = getTeamTreasurePassive(state, 'kill_momentum');
    if (killMom && unit.passiveStacks > 0) {
      atk *= 1 + Math.min(0.36, unit.passiveStacks * killMom.val);
    }
  }
  if (unit.isBoss && unit.bossPhase >= 2) {
    atk *= 1.15;
  }
  const power = Math.max(10, Math.round(atk));
  return unit.team === 'enemy' && !support ? Math.round(power * (1 + enemyAttackBonus(state.round))) : power;
}

// ==============================================================================
// STATUS, SHIELD, RAGE & HEAL PRIMITIVES
// ==============================================================================

function addRage(unit: BattleUnit, delta: number, events: BattleEvent[], state?: BattleState): void {
  if (!unit.alive || delta === 0) return;
  let adj = delta;
  if (adj > 0 && state && unit.team === 'player') {
    const rageT = getTeamTreasurePassive(state, 'rage_accel');
    if (rageT) adj = Math.max(1, Math.round(adj * (1 + rageT.val)));
  }
  const before = unit.rage;
  unit.rage = Math.max(0, Math.min(100, Math.round(unit.rage + adj)));
  if (unit.rage !== before) {
    events.push({ type: 'rage', targetUid: unit.uid, delta: unit.rage - before, value: unit.rage });
  }
}

// All hostile drains draw from one budget. Spending rage on an ultimate never
// counts against it. Credits and transfers use the amount actually removed.
function suppress(state:BattleState, target:BattleUnit, amount:number, events:BattleEvent[], caster?:BattleUnit) {
  const before=target.rage;
  const key='drain:'+target.uid;
  const used=state.roundProcs??={};
  const cap=target.isBoss?Math.max(0,BOSS_DRAIN_LIMIT-(used[key]??0)):amount;
  addRage(target,-Math.min(cap,amount),events);
  const paid=before-target.rage;
  if(target.isBoss && paid>0)used[key]=(used[key]??0)+paid;
  if(paid>0 && caster)creditControl(caster);
  if(cap<amount && before>paid && takeProc(state,'braced:'+target.uid))
    emitStatus(target,events,'seal','霸体·削怒上限');
  return paid;
}

function isCardSource(id: string) {
  return id === 'treasure' || id === 'art' || id === 'array' || id === 'guardian' || id === 'array_backlash' || !!SECRET_SCROLLS[id] || !!TREASURES[id];
}

/** A burn earns up to 5.5% max HP per tick, bounded by the caster's power when applied.
 * Keep layers immutable: forecasts and queued presentation events can share their snapshots. */
function addBurn(state: BattleState, target: BattleUnit, sourceId: string, turns: number, value: number) {
  let burn = getStatus(target, 'burn');
  if (!burn) {
    burn = { id: `burn_${target.uid}_${state.round}`, kind: 'burn', turns, stacks: 1, value, sourceId };
    target.statuses.push(burn);
  }
  const caster = state.units.find((u) => u.uid === sourceId);
  const sources = caster ? [caster] : state.units.filter((u) => u.alive && u.team !== target.team);
  const atk = sources.reduce((sum, u) => sum + getEffectiveAtk(state, u), 0) / Math.max(1, sources.length);
  const cap = Math.max(1, Math.round(atk * (0.85 + value * 1.35)));
  burn.burnLayers = [...(burn.burnLayers ?? []), { sourceId, turns, cap }].slice(-3);
  burn.stacks = burn.burnLayers.length;
  burn.turns = Math.max(...burn.burnLayers.map((layer) => layer.turns));
  burn.sourceId = sourceId;
  burn.value = value;
}

function addStatus(
  state: BattleState,
  target: BattleUnit,
  sourceUid: string,
  spec: { kind: StatusKind; turns: number; value: number; stacks?: number },
  events: BattleEvent[],
): boolean {
  if (!target.alive || (spec.kind==='undying' && !recoveryFactor(state.round))) return false;
  const def = DEITIES[target.deityId];

  // A deployed mirror covers every later hostile status this round,
  // without consuming another limited ward or a character's own immunity.
  if (isDebuff(spec.kind) && getStatus(target, 'debuff_immunity')) return false;

  // Built-in immunities
  if (spec.kind === 'burn' && def?.passive.key === 'nezha_lotus') return false;
  if (spec.kind === 'seal' && def?.passive.key === 'laojun_dao') return false;
  if ((spec.kind === 'stun' || spec.kind === 'seal') && def?.passive.key === 'pangu_bastion' && !target.passiveUsed && getShieldTotal(target) > 0) {
    target.passiveUsed = true;
    emitStatus(target, events, spec.kind, '混沌免控');
    return false;
  }

  // Boss CC Resilience: Bosses cannot be trivially stun/seal-locked -> explicit fallback (ATK-20% + DEF-15%)!
  if (target.isBoss && (spec.kind === 'stun' || spec.kind === 'seal')) {
    const attack=getStatus(target,'atk_down'), armor=getStatus(target,'def_down');
    if(!attack||attack.value<.2||attack.turns<2||!armor||armor.value<.15||armor.turns<2)
      creditControl(state.units.find(u=>u.uid===sourceUid));
    emitStatus(target, events, spec.kind, '霸体·转降攻破甲');
    addStatus(state, target, sourceUid, { kind: 'atk_down', turns: 2, value: 0.2 }, events);
    addStatus(state, target, sourceUid, { kind: 'def_down', turns: 2, value: 0.15 }, events);
    return false;
  }

  // Merit Golden Lotus (anchor_aegis): first CC immunity on array anchor or lowest-HP ally!
  if ((spec.kind === 'stun' || spec.kind === 'seal') && target.team === 'player') {
    const anchorT = getTeamTreasurePassive(state, 'anchor_aegis');
    if (anchorT && !state.ccImmunityUsedUids.includes(target.uid)) {
      const pAlive = state.units.filter((u) => u.alive && u.team === 'player');
      const lowest = [...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      const isProtected = state.playerArray?.anchorUid === target.uid || lowest?.uid === target.uid;
      if (isProtected) {
        state.ccImmunityUsedUids.push(target.uid);
        emitStatus(target, events, spec.kind, '功德莲台·免控');
        return false;
      }
    }
  }

  // Huang Jin Rope (debuff_cleanse_guard): debuff resistance check for player units
  if (isDebuff(spec.kind) && target.team === 'player') {
    const srcUnit = state.units.find((u) => u.uid === sourceUid);
    if (srcUnit && srcUnit.team !== target.team) {
      const ropeT = getTeamTreasurePassive(state, 'debuff_cleanse_guard');
      if (ropeT && nextRand(state) < ropeT.val) {
        emitStatus(target, events, spec.kind, '道心辟邪·抵抗');
        return false;
      }
    }
  }

  // Guardian: 清心玉镜诀 triggers when enemy tries to inflict control/debuff!
  if (isDebuff(spec.kind)) {
    const srcUnit = state.units.find((u) => u.uid === sourceUid);
    if (srcUnit && srcUnit.team !== target.team) {
      const g = getTeamGuardian(state, target.team);
      if (g && !g.triggered && g.trigger === 'on_enemy_debuff') {
        g.triggered = true;
        setTeamGuardian(state, target.team, null);
        state.totalGuardiansTriggered += 1;
        const taijiT = target.team === 'player' ? getTeamTreasurePassive(state, 'guardian_empower') : null;
        events.push({
          type: 'guardian_triggered',
          guardian: { ...g },
          triggerSourceUid: sourceUid,
          cancelledAction: false,
          bossFallback: false,
          effectText: '清心玉镜 · 全队净化，本轮免疫减益',
        });
        for (const ally of state.units.filter((u) => u.alive && u.team === target.team)) {
          cleanseDebuffs(state, ally, Infinity, null, events);
          addStatus(state, ally, g.scrollId, { kind:'debuff_immunity', turns:1, value:1 }, events);
          if (taijiT) healUnit(state, null, ally, Math.round(ally.maxHp * 0.08), events, 'guardian');
        }
        return false;
      }
    }
  }

  // Existing immunities, resistance and an armed guardian take precedence.
  // The returned mark can be resisted or cleansed, but never reflected back.
  if (spec.kind !== 'penance' && isDebuff(spec.kind)) {
    const ward = getStatus(target, 'sutra');
    const foe = ward && state.units.find(u => u.uid === sourceUid && u.team !== target.team);
    if (ward && foe) {
      consumeStatus(target, ward, '净衣·化厄', events);
      creditControl(state.units.find(u => u.uid === ward.sourceId));
      if (foe.alive && (getStatus(foe, 'penance')?.turns ?? 0) < 2) {
        addStatus(state, foe, target.uid, { kind: 'penance', turns: 2, value: 25 }, events);
      }
      return false;
    }
  }

  if (spec.kind === 'shield') {
    const src = state.units.find((u) => u.uid === sourceUid);
    const factor = recoveryFactor(state.round);
    if (!factor) return false;
    const amt = Math.max(1, Math.round(spec.value * trialRecovery(state,src) * factor));
    const existing = target.statuses.find((s) => s.kind === 'shield');
    const maxShieldCap = target.maxHp;
    const before = existing?.value ?? 0;
    const shieldAfter = Math.min(maxShieldCap, before + amt);
    const gained = shieldAfter - before;
    if (existing) {
      if(gained<=0)return false;
      existing.shares = [
        ...existing.shares ?? [{sourceId:existing.sourceId,amount:before,turns:existing.turns}], {sourceId:sourceUid,amount:gained,turns:spec.turns}
      ];
      existing.value = shieldAfter;
      existing.turns = Math.max(existing.turns, spec.turns);
    } else {
      target.statuses.push({
        id: `sh_${target.uid}_${state.round}`,
        kind: 'shield',
        turns: spec.turns,
        stacks: 1,
        value: shieldAfter, shares:[{sourceId:sourceUid,amount:gained,turns:spec.turns}],
        sourceId: sourceUid,
      });
    }
    if (src) src.statsShielded += gained;
    else if (target.team === 'player' && isCardSource(sourceUid)) state.cardShielding = (state.cardShielding ?? 0) + gained;
    if (gained > 0) events.push({ type: 'shield', sourceUid, targetUid: target.uid, amount: gained, shieldAfter });
    return true;
  }

  if (spec.kind === 'burn') {
    addBurn(state, target, sourceUid, spec.turns, spec.value);
    emitStatus(target, events, 'burn', STATUS_CN.burn, true);
    return true;
  }

  // The player order has already completed when enemies inflict a one-turn control.
  // Preserve its first usable turn past the immediate end-of-round decay.
  const turns = spec.turns + Number(target.team === 'player' && (spec.kind === 'seal' || spec.kind === 'stun')
    && state.units.some((u) => u.uid === sourceUid && u.team === 'enemy'));
  const existing = target.statuses.find((s) => s.kind === spec.kind);
  const capped=spec.kind==='duel' && existing?.stacks===DUEL.max;
  if (existing && additiveStatus(spec.kind)) {
    grantStat(existing, sourceUid, spec.value, turns);
  } else if (existing) {
    existing.turns = Math.max(existing.turns, turns);
    if (spec.kind === 'duel') {
      existing.stacks=Math.min(DUEL.max,existing.stacks+1);
    } else if (spec.kind === 'sword_mark') {
      existing.stacks = Math.min(3, existing.stacks + (spec.stacks ?? 1));
    } else {
      if (spec.value >= existing.value) existing.sourceId = sourceUid;
      existing.value = Math.max(existing.value, spec.value);
    }
  } else {
    target.statuses.push({
      id: `${spec.kind}_${target.uid}_${state.round}`,
      kind: spec.kind,
      turns,
      stacks: spec.stacks ?? 1,
      value: spec.value,
      sourceId: sourceUid,
    });
  }
  if (!existing && additiveStatus(spec.kind)) grantStat(target.statuses[target.statuses.length - 1],sourceUid,spec.value,turns);
  if (spec.kind==='duel') {
    const level=getStatus(target,'duel')!.stacks;
    emitStatus(target, events, 'duel', !capped&&level===DUEL.max?'斗痕·满':'',true,capped?undefined:{kind:'pursuit',sourceUid,level});
  } else emitStatus(target, events, spec.kind, STATUS_CN[spec.kind], true);
  if (spec.kind==='stun'||spec.kind==='seal') {
    if(!existing)creditControl(state.units.find(u=>u.uid===sourceUid));
  }
  return true;
}

// Front-loaded support gives a formation its identity. After the fifth
// round enemy followers run out of supplies. The lord's own phase and
// array effects do not decay. Preview and execution use the same round.
function trialRecovery(state:BattleState,source?:BattleUnit|null) {
  return state.round>5 && source?.team==='enemy' && !source.isBoss && state.stageId.startsWith('endless-')
    ? Math.max(.34,1-(state.round-5)*.11) : 1;
}

// The trial lord has several times the life of a player unit. Scale a
// follower's percentage-based mending to the healer's strength. Direct
// spells draw on attack directly.
function mend(source:BattleUnit|undefined, amount:number) {
  return source?.team==='enemy' && DEITIES[source.deityId].playable
    ? Math.min(amount, source.atk * .78) : amount;
}

function healUnit(state: BattleState, source: BattleUnit | null, target: BattleUnit, rawAmt: number, events: BattleEvent[], origin = 'passive'): number {
  if (!target.alive || rawAmt <= 0) return 0;
  const factor = recoveryFactor(state.round);
  if (!factor) return 0;
  const recovery = trialRecovery(state,source) * factor *
    (source?.deityId === 'hongjun' && source.daoStacks === 2 ? 1.10 : 1);
  const amt = Math.max(1, Math.round(rawAmt * recovery * demonAura(state,target)));
  const missing = Math.max(0, target.maxHp - target.hp);
  const actual = Math.min(missing, amt);
  const overflow = amt - actual;
  target.hp += actual;
  if (source) source.statsHealed += actual;
  else if (target.team === 'player' && isCardSource(origin)) state.cardHealing = (state.cardHealing ?? 0) + actual;
  if (actual > 0) {
    events.push({ type: 'heal', sourceUid: source?.uid ?? origin, targetUid: target.uid, amount: actual });
  }
  if (overflow > 0 && source?.deityId === 'nuwa' && source.team === 'player' &&
      target.team === source.team && hasBond(state.playerSynergies, 'creation')) {
    const pangu = livingHero(state, 'pangu');
    if (pangu) addStatus(state, pangu, source.uid, {kind:'shield', turns:2, value:overflow * BOND.overflow / 100 / factor}, events);
  }
  // A point of surplus healing can only be converted once.
  if (overflow > 0 && source && origin === 'demonDrain') {
    const ally = state.units.filter(u => u.alive && u.team === source.team && u !== source)
      .sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp)[0];
    if (ally && takeProc(state, 'lotusBlood', 2)) {
      addStatus(state, ally, source.uid, {kind:'shield', turns:2,
        value:Math.min(overflow / factor, source.maxHp * .40)}, events);
      addRage(ally, 18, events, state);
      return actual;
    }
  }
  if (overflow > 0 && origin === 'array_liangyi') {
    addStatus(state, target, origin, {kind:'shield', turns:2, value:overflow / factor}, events);
  } else if (overflow > 12) {
    const hasGuanyin = source?.deityId === 'guanyin';
    const healShieldT = target.team==='player' ? getTeamTreasurePassive(state, 'heal_to_shield') : null;
    if (hasGuanyin || healShieldT) {
      const ratio = hasGuanyin ? 0.65 : (healShieldT?.val ?? 0.45);
      // addStatus applies the same recovery factor to shields. Keep overflow
      // in pre-decay units to avoid charging the healer twice.
      addStatus(state, target, hasGuanyin ? source!.uid : 'treasure', { kind: 'shield', turns: 2, value: overflow * ratio / recovery }, events);
      if (hasGuanyin && source && origin === 'passive' && takeProc(state, 'guanyin_bank:' + source.uid + ':' + target.uid)) {
        bank(source, target, events);
      }
    }
  }
  return actual;
}

function cleanseDebuffs(state: BattleState, target: BattleUnit, count: number, source: BattleUnit | null, events: BattleEvent[]): number {
  let removed = 0;
  // The single-target rescue must not pick a stunned ally and then cleanse
  // a more recent, harmless status instead of the stun.
  if (source?.deityId === 'guanyin' && source.team === target.team) {
    for (const kind of ['stun','seal'] as const) {
      const i = target.statuses.findIndex(s => s.kind === kind);
      if (i >= 0 && removed < count) {
        target.statuses.splice(i, 1);
        removed++;
      }
    }
  }
  for (let i = target.statuses.length - 1; i >= 0 && removed < count; i--) {
    if (isDebuff(target.statuses[i].kind)) {
      target.statuses.splice(i, 1);
      removed += 1;
    }
  }
  if (removed > 0) {
    creditControl(source??undefined,removed);
    emitStatus(target, events, 'regen', `净化×${removed}`);
    if (source?.deityId === 'guanyin') {
      addRage(target, 12, events, state);
      if (hasGift(source, 'guanyin')) {
        healUnit(state, source, target, (target.maxHp - target.hp) * .22, events);
        if (takeProc(state, 'guanyin_bank:' + source.uid + ':' + target.uid)) bank(source, target, events);
      }
    }
  }
  return removed;
}

type BorrowedWind = Partial<Record<'atk_up' | 'def_up' | 'spd_up' | 'crit_up', number>>;

function dispelBuffs(target: BattleUnit, count: number, events: BattleEvent[], wind?: BorrowedWind): number {
  let removed = 0;
  for (let i = target.statuses.length - 1; i >= 0 && removed < count; i--) {
    const {kind, value} = target.statuses[i];
    if (isBuff(kind)) {
      if (wind && (kind === 'atk_up' || kind === 'def_up' || kind === 'spd_up' || kind === 'crit_up')) {
        const strongest=target.statuses[i].sources?.reduce((v,p)=>Math.max(p.value,v),0)??value;
        wind[kind] = Math.max(strongest, wind[kind] ?? 0);
      }
      target.statuses.splice(i, 1);
      removed += 1;
    }
  }
  if (removed > 0) {
    emitStatus(target, events, 'def_down', `驱散×${removed}`);
  }
  return removed;
}

/** Only a dispelled buff can be borrowed. An area strike commits the strongest
 * value of each kind once, after resolving all targets. */
function grantBorrowedWind(state: BattleState, actor: BattleUnit, wind: BorrowedWind, events: BattleEvent[]) {
  let granted = false;
  for (const kind of ['atk_up', 'def_up', 'spd_up', 'crit_up'] as const) {
    const value = wind[kind];
    if (!value) continue;
    for (const ally of state.units) if (ally.alive && ally.team === actor.team) {
      addStatus(state, ally, actor.uid, { kind, turns: 2, value }, events);
      granted = true;
    }
  }
  return granted;
}

function shareCurse(state: BattleState, actor: BattleUnit, primary: BattleUnit, events: BattleEvent[]) {
  let shared = false;
  for (const st of primary.statuses) {
    if (st.turns <= 0 || (st.kind !== 'atk_down' && st.kind !== 'def_down' && st.kind !== 'seal')) continue;
    for (const foe of state.units) if (foe !== primary && foe.alive && foe.team === primary.team && isFrontRow(foe) === isFrontRow(primary)) {
      if (addStatus(state, foe, actor.uid, { ...st, turns: 1, value: st.sources?.reduce((v,p)=>Math.max(p.value,v),0)??st.value }, events) || (foe.isBoss && st.kind === 'seal')) {
        shared = true;
      }
    }
  }
  return shared;
}

function grantTeamRage(state: BattleState, amount: number, events: BattleEvent[], team: Side = 'player') {
  for (const ally of state.units) if (ally.alive && ally.team === team) addRage(ally, amount, events, state);
}

function otherInColumn(state: BattleState, target: BattleUnit) {
  return state.units.find(u => u.alive && u.hp > 0 && u.team === target.team && u !== target && getColIndex(u) === getColIndex(target));
}

function consumeStatus(unit: BattleUnit, status: StatusEffect, label: string, events: BattleEvent[]) {
  unit.statuses = unit.statuses.filter(s => s !== status);
  emitStatus(unit, events, status.kind, label);
}

function lendWind(state: BattleState, actor: BattleUnit, events: BattleEvent[]) {
  // Only regular attackers can spend it reliably. Do not make a non-attacking
  // healer a source of fire damage. The fan wielder can carry her own last wind.
  const recipient = state.units.filter(u => u.alive && u.team === actor.team && u !== actor &&
    DEITIES[u.deityId].basic.power > 0)
    .sort((a,b) => Number(b.element === 'fire') - Number(a.element === 'fire') ||
      b.atk - a.atk || a.slot - b.slot)[0] ?? actor;
  addStatus(state, recipient, actor.uid, {kind:'tailwind', turns:2, value:1}, events);
}

// Once per surviving skill target, after direct hits and printed effects.
// The token is removed before paying out. Neither a burn tick nor a counter
// passes through this hook, and a multi-hit cannot spend one mark twice.
function resolveMarks(state: BattleState, actor: BattleUnit, target: BattleUnit, events: BattleEvent[]) {
  const debt = getStatus(target, 'penance');
  if (debt) {
    consumeStatus(target, debt, '戒印·夺气', events);
    creditControl(actor, dispelBuffs(target, 1, events));
    const stolen = suppress(state, target, debt.value, events, actor);
    if (stolen) addRage(actor, stolen, events);
  }
  const wind = getStatus(actor, 'tailwind');
  if (wind) {
    consumeStatus(actor, wind, '借风·引火', events);
    const flame = {kind:'burn', turns:2, value:.25} as const;
    addStatus(state, target, actor.uid, flame, events);
    const mate = otherInColumn(state, target);
    if (mate) addStatus(state, mate, actor.uid, flame, events);
    if (actor.team === 'player' && hasBond(state.playerSynergies, 'flame')) {
      const extra = state.units.find(u => u.team === target.team && u.alive && u !== target && u !== mate);
      if (extra) addStatus(state, extra, actor.uid, flame, events);
    }
  }
  if (!getStatus(target, 'burn')) return;
  const fuse = getStatus(target, 'kindling');
  if (fuse && fuse.sourceId !== actor.uid) {
    consumeStatus(target, fuse, '火引·燎原', events);
    const family = actor.team === 'player' && hasBond(state.playerSynergies, 'flame');
    tickBurn(state, target, events, family ? 1 + BOND.ignition / 100 : 1, family ? '火焰山·燎原' : '燎原');
  }
  if (actor.deityId === 'hong_haier' && target.alive && getStatus(target, 'burn')) {
    addStatus(state, target, actor.uid, {kind:'kindling', turns:2, value:1}, events);
  }
}

// The five stones are permanent gifts, not timed buffs. A dispel, death of
// the caster or a change of formation cannot erase the recipient's progress.
function grantCreation(ally: BattleUnit, amount: number, events: BattleEvent[]) {
  const before = ally.creationStacks ?? 0;
  if (!ally.alive || before >= CREATION_MAX) return;
  const next = ally.creationStacks = Math.min(CREATION_MAX, before + amount);
  const label = next === CREATION_MAX ? '造化·补天' : before < 3 && next >= 3 ? '造化·回春' :
    before === 0 ? '造化·护身' : '造化·' + next + '层';
  emitStatus(ally, events, 'regen', label);
}

function spendCreation(state: BattleState, ally: BattleUnit, events: BattleEvent[]) {
  if ((ally.creationStacks ?? 0) < CREATION_MAX) return false;
  ally.creationStacks = 0;
  const healAmount = ally.hp = Math.max(1, Math.round(ally.maxHp * .30 * recoveryFactor(state.round)));
  const nuwa = state.units.find(u => u.team === ally.team && u.deityId === 'nuwa');
  if (nuwa) nuwa.statsHealed += healAmount;
  events.push({ type: 'death_intercept', targetUid: ally.uid, label: '造化·补天续命', healAmount });
  emitStatus(ally, events, 'regen');
  const other = nuwa?.awakened && otherInColumn(state, ally);
  if (other) grantCreation(other, 2, events);
  return true;
}

function wealthRecipient(state: BattleState, receivingInvestiture?: BattleUnit) {
  if (state.zhaoWealthStacks < 2) return;
  return state.units.filter(u => u.team === 'player' && u.alive && u !== receivingInvestiture && !getStatus(u, 'undying'))
    .sort((a,b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot)[0];
}

// Follow-ups listen to casts only, never to reactions, reflections or burn ticks.
function linkAllies(state: BattleState, actor: BattleUnit, target: BattleUnit, events: BattleEvent[]) {
  if (actor.team === target.team || !target.alive) return;
  const mark = actor.element === 'metal' && actor.deityId !== 'tongtian' && getStatus(target, 'sword_mark');
  if (mark && mark.stacks < 3) {
    const master = livingHero(state, 'tongtian', false, actor.team);
    if (master && takeProc(state, 'sword:' + target.uid)) {
      emitStatus(master, events, 'sword_mark', '金鸣·续印');
      addStatus(state, target, master.uid, { kind: 'sword_mark', turns: 4, value: 1 }, events);
    }
  }
  if (target.statuses.length >= 4 && target.statuses.some(s => isBuff(s.kind)) &&
      target.statuses.filter(s => isDebuff(s.kind)).length >= 3) {
    const sage = livingHero(state, 'baize', false, actor.team);
    if (sage && takeProc(state, 'baize_dispel:' + target.uid)) {
      emitStatus(sage, events, 'weak_spot', '万妖图·破法');
      creditControl(sage,dispelBuffs(target, 1, events));
    }
  }
  if (actor.element === 'fire' && getStatus(target, 'burn')?.stacks === 3) {
    const child = livingHero(state, 'hong_haier', false, actor.team);
    const other = child && otherInColumn(state, target);
    if (child && other && teamProc(state, actor.team, 'fire:' + getColIndex(target))) {
      emitStatus(child, events, 'burn', '三昧·引火');
      addStatus(state, other, child.uid, { kind: 'burn', turns: 2, value: .055 }, events);
    }
  }
}

function returnFire(state: BattleState, actor: BattleUnit, events: BattleEvent[]) {
  for (const ally of state.units) {
    if (!ally.alive || ally.team !== actor.team || !getStatus(ally, 'burn')) continue;
    ally.statuses = ally.statuses.filter(s => s.kind !== 'burn');
    creditControl(actor);
    emitStatus(ally, events, 'burn', '芭蕉·熄火');
    const foe = state.units.find(u => u.team !== actor.team && u.alive &&
      getColIndex(u) === getColIndex(ally) && isFrontRow(u) === isFrontRow(ally));
    if (foe) addStatus(state, foe, actor.uid, { kind: 'burn', turns: 2, value: .055 }, events);
  }
}

// ==============================================================================
// AUTOMATIC TARGETING RULES (Strict Front-Row Protection + Column Priority!)
// ==============================================================================

function pickPrimaryEnemyTarget(state: BattleState, actor: BattleUnit, pattern: SkillSpec['target'], pierceFront: boolean): BattleUnit | null {
  const enemies = state.units.filter((u) => u.alive && u.team !== actor.team);
  if (enemies.length === 0) return null;

  // Taunt overrides non-piercing single target attacks
  const taunter = enemies.find((e) => getStatus(e, 'taunt'));
  if (taunter && !pierceFront && pattern !== 'back_enemy') return taunter;

  const front = enemies.filter((e) => isFrontRow(e));
  const back = enemies.filter((e) => !isFrontRow(e));
  const myCol = getColIndex(actor);

  if (pattern === 'back_enemy') {
    const pool = back.length > 0 ? back : front;
    // Prefer support, then damage dealers, then lowest HP%.
    return [...pool].sort((a, b) => {
      const roleScore = (u: BattleUnit) => {
        const role = DEITIES[u.deityId].role;
        return role === 'support' ? -2 : role === 'damage' ? -1 : 0;
      };
      return roleScore(a) - roleScore(b) || a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot;
    })[0];
  }

  if (pattern === 'any_enemy' && pierceFront) {
    // Prioritize Boss or backline healer or lowest HP%
    return [...enemies].sort((a, b) => {
      const aPrio = DEITIES[a.deityId]?.role === 'support' ? 0 : a.isBoss ? 1 : !isFrontRow(a) ? 2 : 3;
      const bPrio = DEITIES[b.deityId]?.role === 'support' ? 0 : b.isBoss ? 1 : !isFrontRow(b) ? 2 : 3;
      return aPrio - bPrio || a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot;
    })[0];
  }

  // Ordinary single-target attacks converge on the center. Area skills keep their own lanes.
  if (!pierceFront && (pattern === 'front_enemy' || pattern === 'any_enemy')) {
    const center = front.find(u => getColIndex(u) === 1);
    if (center) return center;
  }
  const pool = front.length > 0 ? front : enemies;
  return [...pool].sort((a, b) => {
    const da = Math.abs(getColIndex(a) - myCol);
    const db = Math.abs(getColIndex(b) - myCol);
    return da - db || a.slot - b.slot;
  })[0];
}

// A treasure uses its actual targeting rule, never the first hero's skill id.
type TargetRule = Pick<SkillSpec, 'target' | 'hits' | 'pierceFront' | 'secondaryPower'> &
  Partial<Pick<SkillSpec, 'id' | 'kind'>>;

function resolveSkillTargets(state: BattleState, actor: BattleUnit, skill: TargetRule): BattleUnit[] {
  const allies = state.units.filter((u) => u.alive && u.team === actor.team);
  const enemies = state.units.filter((u) => u.alive && u.team !== actor.team);
  // These decisions use visible conditions. The hand preview and arena both
  // run them, so a preceding card may legitimately change the chosen lane.
  const heroSkill = skill.id;
  if (heroSkill === 'wukong_ex' && actor.passiveUsed) return enemies;
  if (heroSkill === 'guanyin_basic') {
    const controlled = allies.filter(u => getStatus(u, 'stun') || getStatus(u, 'seal'));
    if (controlled.length) return controlled.sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp || a.slot - b.slot).slice(0, 1);
  }
  if (heroSkill === 'houyi_ex') {
    const back = enemies.filter(u => !isFrontRow(u));
    return (back.length ? back : enemies).sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp || a.slot - b.slot).slice(0, 1);
  }
  if (heroSkill === 'gongbao_ex') {
    const curses = (u: BattleUnit) => Number(!!getStatus(u, 'atk_down')) + Number(!!getStatus(u, 'def_down'));
    const cursed = enemies.filter(curses).sort((a,b) => curses(b) - curses(a) || b.rage - a.rage || a.slot - b.slot);
    if (cursed.length) return [cursed[0]];
  }
  if (skill.kind && skill.kind !== 'basic' && hasGift(actor, 'yang_jian')) {
    const ready = enemies.filter(u => u.intent?.actionKind === 'ultimate' && u.rage >= 100 &&
      !getStatus(u, 'seal') && !getStatus(u, 'stun'));
    if (ready.length) {
      ready.sort((a,b) => Number(isFrontRow(a)) - Number(isFrontRow(b)) || b.atk - a.atk || a.slot - b.slot);
      return [ready[0]];
    }
  }

  switch (skill.target) {
    case 'self':
      return [actor];
    case 'all_allies':
      return allies;
    case 'lowest_ally':
      return allies.length ? [[...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]] : [];
    case 'ally_single': {
      // Highest ATK ally (or self)
      return allies.length ? [[...allies].sort((a, b) => b.atk - a.atk)[0]] : [];
    }
    case 'all_enemies': {
      if (heroSkill === 'yunxiao_ult') {
        enemies.sort((a,b) => b.rage - a.rage || a.slot - b.slot);
      } else if (skill.secondaryPower !== undefined) {
        const enemyArray = getTeamArray(state, actor.team === 'player' ? 'enemy' : 'player');
        // Public targeting. The cut-in and the preview both receive the primary target first.
        enemies.sort((a, b) =>
          Number(b.uid === enemyArray?.anchorUid) - Number(a.uid === enemyArray?.anchorUid) ||
          Number(b.isBoss) - Number(a.isBoss) || b.atk - a.atk || a.slot - b.slot);
      }
      return enemies;
    }
    case 'random_enemies': {
      if (enemies.length === 0) return [];
      const hits = skill.hits ?? 3;
      const picked: BattleUnit[] = [];
      for (let i = 0; i < hits; i++) {
        picked.push(enemies[isForecast(state) ? i % enemies.length : Math.floor(nextRand(state) * enemies.length)]);
      }
      return picked;
    }
    case 'enemy_row': {
      if (heroSkill === 'nezha_ex') {
        const fire = (front: boolean) => enemies.reduce((n,u) =>
          n + (isFrontRow(u) === front ? getStatus(u, 'burn')?.stacks ?? 0 : 0), 0);
        if (fire(false) > fire(true)) return enemies.filter(u => !isFrontRow(u));
      }
      const p = pickPrimaryEnemyTarget(state, actor, 'enemy_row', !!skill.pierceFront);
      if (!p) return [];
      const row = getRowIndex(p);
      // The highlighted primary must receive primary-only control, even off the leftmost lane.
      return [p, ...enemies.filter((e) => e !== p && getRowIndex(e) === row)];
    }
    case 'enemy_col': {
      // Specific skills hunt resources. Ties fall back to density, then proximity.
      if (enemies.length === 0) return [];
      const colCounts = [0, 1, 2].map((col) => {
        const units = enemies.filter((e) => getColIndex(e) === col);
        const priority = units.reduce((sum,u) => sum + (heroSkill === 'niu_mowang_ex' ? getShieldTotal(u) :
          heroSkill === 'yunxiao_ex' ? u.rage : 0), 0);
        if (heroSkill === 'kunpeng_ex') {
          const back = units.find(u=>!isFrontRow(u));
          const vulnerable = back && (back.hp + getShieldTotal(back)) <= back.maxHp * .35;
          return {col,units,priority:units.length*4 + 2*Number(!!vulnerable) +
            Number(!!back && DEITIES[back.deityId].role==='support')};
        }
        return { col, units, priority };
      });
      colCounts.sort((a, b) => b.priority - a.priority || b.units.length - a.units.length ||
        Math.abs(a.col - getColIndex(actor)) - Math.abs(b.col - getColIndex(actor)));
      return colCounts[0].units.sort((a, b) => Number(isFrontRow(b)) - Number(isFrontRow(a)));
    }
    default: {
      const p = pickPrimaryEnemyTarget(state, actor, skill.target, !!skill.pierceFront);
      return p ? [p] : [];
    }
  }
}

// ==============================================================================
// ARRAY SYSTEM (Bind Anchor Deity, Move-Safe, Break + Backlash)
// ==============================================================================

function triggerArrayBacklash(
  state: BattleState,
  arr: ActiveArrayState,
  reason: string,
  events: BattleEvent[],
): void {
  setTeamArray(state, arr.team, null);
  // Present the break before any loss of rage, after the killing impact.
  events.push({ type: 'array_broken', array: { ...arr }, reason, backlashText:arr.backlashDesc });
  for (const u of state.units) {
    if (u.alive && u.team === arr.team) suppress(state, u, FORMATION.backlash, events);
  }
  const rival = opposite(arr.team);
  const formation = getTeamArray(state, rival);
  const diviner = formation && livingHero(state, 'fuxi', false, rival);
  if (diviner && formation && teamProc(state, rival, 'fuxi_break')) {
    formation.turnsLeft++;
    emitStatus(diviner, events, 'regen', '河图·续阵1轮');
  }
}

// ==============================================================================
// SEAL / UNSEAL DEITY EXCLUSIVE CARDS ON DEATH & REVIVE
// ==============================================================================

function setDeityCardsSealed(state: BattleState, deityUid: string, sealed: boolean, events: BattleEvent[]): void {
  // Spent exclusives stay spent even if the owner returns. Restored cards
  // are next in line for a free slot, never pushed over the hand limit.
  const allPiles = sealed ? [state.hand, state.drawPile, state.discardPile] : [state.sealedPile];
  for (const pile of allPiles) {
    const i = pile.findIndex(card => card.category === 'deity' && card.ownerDeityUid === deityUid);
    if (i < 0) continue;
    const [card] = pile.splice(i, 1);
    card.sealed = sealed;
    (sealed ? state.sealedPile : state.drawPile).push(card);
    events.push({ type: 'card_sealed', cardUid: card.uid, deityUid, sealed });
    return;
  }
}

// ==============================================================================
// DAMAGE RESOLUTION + ELEMENTAL REACTIONS + DEATH INTERCEPT + BOSS PHASES
// ==============================================================================

function checkBossPhaseTransition(state: BattleState, target: BattleUnit, events: BattleEvent[]): void {
  if (!(target.hp > 0 && target.isBoss && target.bossPhase < target.bossMaxPhases && target.hp <= target.maxHp * 0.5)) return;
  target.bossPhase += 1;
  const phaseNames: Record<string, string> = {
    boss_luohou: '魔祖真身·灭世黑莲绽放', boss_wenzhong: '雷神降世·九霄雷阵开',
    boss_aobing: '海眼洞开·万顷逆潮', boss_niumowang: '平天怒相·焰山崩',
    boss_lijing: '七宝玲珑·金阙镇妖',
  };
  const label = phaseNames[target.deityId] ?? '首领狂暴·二阶觉醒';
  events.push({ type: 'phase_transition', uid: target.uid, deityId: target.deityId, phase: target.bossPhase, label });
  addStatus(state, target, target.uid, { kind: 'shield', turns: 2, value: Math.round(target.maxHp * 0.16) }, events);
  addStatus(state, target, target.uid, { kind: 'atk_up', turns: 3, value: 0.18 }, events);
  // Boss phase-2 automatically deploys an enemy Formation Array if none active (gives Break-Array cards huge value!)
  if (!state.enemyArray && (target.deityId === 'boss_wenzhong' || target.deityId === 'boss_luohou')) {
    const scrollId = target.deityId === 'boss_wenzhong' ? 'array_zhuxian' : 'array_jiuqu';
    const sdef = SECRET_SCROLLS[scrollId];
    if (sdef?.arraySpec) {
      const name = target.deityId === 'boss_luohou' ? '太古混沌魔阵' : '九霄天雷煞阵';
      state.enemyArray = activeFormation(state, scrollId, target, name);
      events.push({ type: 'array_deployed', array: { ...state.enemyArray } });
    }
  }
}

// Roll only for the primary strike of a cast, before it could spend a shield,
// add a mark or trigger a reaction. Counter hits never re-enter this path.
function evadeStrike(state: BattleState, defender: BattleUnit, attacker: BattleUnit, events: BattleEvent[]) {
  if (getStatus(defender, 'stun')) return false;
  const key = 'evade:' + defender.uid;
  if ((state.roundProcs?.[key] ?? 0) >= 2 ||
      nextRand(state) >= Math.min(.50, getEffectiveSpd(state, defender) * .0022)) return false;
  takeProc(state, key, 2);
  events.push({
    type:'damage', sourceUid:attacker.uid, targetUid:defender.uid, dodged:true, bonusLabel:'闪避',
    amount:0, effective:0, shieldAbsorbed:0, shieldAfter:getShieldTotal(defender),
    hpAfter:defender.hp, crit:false, elementMod:'neutral',
  });
  const raw = getEffectiveAtk(state, defender) * DEITIES.kunpeng.basic.power * getSkillMultiplier(defender.skillLv);
  const hits = hasGift(defender, 'kunpeng') ? 2 : 1;
  for (let i = 0; i < hits && attacker.alive && defender.alive; i++) {
    state.roundTriggerCounts.counters++;
    applyDamage(state, defender, attacker, i ? raw * 2.1 : raw,
      {isCounter:true, element:defender.element, bonusLabel:i ? '逍遥游' : '扶摇反击'}, events);
  }
  return true;
}

function applyDamage(
  state: BattleState,
  source: BattleUnit | null,
  target: BattleUnit,
  rawDmg: number,
  opts: {
    element?: BattleUnit['element'];
    ignoreShield?: boolean;
    shieldBreakerMult?: number;
    isTrue?: boolean;
    isCounter?: boolean;
    isDot?: boolean;
    isReaction?: boolean;
    bonusLabel?: string;
    critBonus?: number;
    lifesteal?: number;
    executeThreshold?: number;
    columnBonus?: boolean;
    isAoE?: boolean;
    cover?: ReturnType<typeof formationCover>;
    guardianMultiplier?: number;
    skipGuardianIntercept?: boolean;
    card?: { origin: string; path?: PathType; crit?: number; critDmg?: number };
    reserve?: StatusEffect;
    releasedBond?: string;
    damageShares?: Array<{ sourceId: string; amount: number }>;
  },
  events: BattleEvent[],
): number {
  if (!target.alive || target.hp <= 0) return 0;

  // Guardian: 替身草人诀 (on_fatal_hit) checked below when hp hits 0!
  let dmg = Math.max(1, rawDmg);
  const direct = !!source && !opts.isCounter && !opts.isReaction && !opts.isDot && !opts.isTrue;
  const realm = source?.deityId === 'hongjun' && !opts.isDot ? source.daoStacks ?? 1 : 1;
  if (realm > 1) dmg *= 1 + DAO_REALMS[realm-1].damage / 100;
  if (realm === DAO_LIMIT) opts = {...opts, isTrue:true, ignoreShield:true};
  let boosts:Boost[]|undefined;
  const share=(sourceId:string|undefined, factor:number)=>{
    if(!direct || !sourceId || factor<=1 || sourceId===source?.uid || isForecast(state))return;
    if(state.units.some(u=>u.uid===sourceId && u.team===source?.team))(boosts??=[]).push({sourceId,factor});
  };
  const shareStatus=(status:StatusEffect,factor:number)=>{
    if(!status.sources?.length)return share(status.sourceId,factor);
    const total=status.sources.reduce((n,s)=>n+s.value,0);
    for(const part of status.sources)if(total>0)share(part.sourceId,factor**(part.value/total));
  };
  let crit = false;
  let critFollowWeight = 0;
  let critEvents: BattleEvent[] | undefined;
  let elementMod: 'advantage' | 'resist' | 'neutral' = 'neutral';

  if (!opts.isTrue && !opts.isDot) {
    const atkElem = opts.element || source?.element || 'earth';
    const mod = getElementModifier(atkElem, target.element);
    elementMod = mod.label;
    dmg *= mod.mult;

    // Defense mitigation
    let defVal = target.def * (realm === 4 ? .5 : 1);
    const yangjianPen = !!source && DEITIES[source.deityId]?.passive.key === 'yangjian_pupil';
    if (yangjianPen) defVal *= .25;
    // A standing center tank lets the back line exploit broken armor.
    if (direct && source && !isFrontRow(source) && DEITIES[source.deityId].role === 'damage' &&
        getStatus(target,'def_down') && state.units.some(u => u.team === source.team &&
          u.slot === (source.team === 'player' ? 1 : 4) && u.alive && u.hp > 0 && DEITIES[u.deityId].role === 'tank')) {
      defVal *= .8;
    }
    if (direct && source?.bastion) defVal *= 1 - .15 * source.bastion;
    if (source?.deityId === 'niu_mowang' && isFrontRow(target) && (direct || (opts.isCounter && hasGift(source,'niu_mowang') && !opts.card))) defVal *= .35;
    if (direct && source?.deityId === 'leizhenzi' && (getStatus(target,'wet') || getStatus(target,'shock'))) defVal *= .40;
    if (direct && source?.deityId === 'luohou') defVal *= .25;
    if (source?.deityId === 'kunpeng' && (direct || opts.isCounter) &&
        getEffectiveSpd(state,source) > getEffectiveSpd(state,target)) defVal *= .20;
    if (source?.deityId==='xingtian') {
      if (opts.isCounter) defVal *= .25;
      else if (direct) defVal *= Math.max(.25, source.hp / source.maxHp - .5);
    }
    if (direct && source?.team==='player' && getTeamTreasurePassive(state,'low_hp_surge')) defVal*=.8;
    const duelMark = source?.deityId === 'sun_wukong' ? getStatus(target, 'duel') : undefined;
    if (duelMark) defVal *= 1 - duelPenetration(duelMark.stacks);
    if (direct && source?.deityId === 'hou_yi' && !isFrontRow(source) && !isFrontRow(target)) defVal *= .40;
    const defDown = getStatus(target, 'def_down');
    let armorLoss=defDown?.value??0;
    const enemyFormation = getTeamArray(state, opposite(target.team));
    if (enemyFormation?.effectKey === 'jiuqu_yellow_array') armorLoss+=FORMATION.yellowDebuff * formationScale(state, enemyFormation.team);
    const penBase=defVal*(1-Math.min(LIMITS.def_down,armorLoss-(defDown?.value??0)));
    defVal*=1-Math.min(LIMITS.def_down,armorLoss);
    if (direct && source) {
      const up=getStatus(source,'atk_up');
      if(up)shareStatus(up,1+up.value);
      if (source.daoStacks && source.deityId !== 'hongjun') {
        // The passive and ordinary attack boon are added in getEffectiveAtk.
        // Credit the ratio after the boon, never a second multiplicative gain.
        const factor = 1 + source.daoStacks * DAO_ALLY_ATK / (1 + (up?.value ?? 0));
        share(state.units.find(u=>u.deityId==='hongjun' && u.team===source.team)?.uid,factor);
      }
      if (!isForecast(state) && source.deityId!=='luohou'){
        const demon=livingHero(state,'luohou',false,source.team);
        if(demon)share(demon.uid,1+DEMON.attack/100/(1+(up?.value??0)+(source.daoStacks??0)*DAO_ALLY_ATK));
      }
      const coins=wealth(state,source.team);
      if(coins>=2)
        share(livingHero(state,'zhao_gongming',false,source.team)?.uid,1+Math.min(.18,Math.floor(coins/2)*.06));
      if(defDown)shareStatus(defDown,(260+penBase)/(260+defVal));
      const bond=getStatus(source,'heartlink');
      if (opts.releasedBond) {
        dmg *= 1 + LINK.release;
        share(opts.releasedBond, 1 + LINK.release);
      } else if(bond && livingHero(state,'nuwa',false,source.team)?.uid===bond.sourceId) {
        dmg*=1+bond.stacks*LINK.bonus;
        share(bond.sourceId,1+bond.stacks*LINK.bonus);
      }
      if(opts.reserve) {
        let prior=1;
        for(const layer of opts.reserve.shares??[]) {
          share(layer.sourceId,(prior+RESERVE.bonus)/prior);
          prior+=RESERVE.bonus;
        }
      }
    }
    const mitigation = 260 / (260 + Math.max(0, defVal));
    dmg *= mitigation;

    // Crit check
    if (source) {
      let critRate = source.crit + (opts.critBonus ?? 0);
      const critUp = getStatus(source, 'crit_up');
      if (critUp) critRate += critUp.value;
      if (source.team === 'player') {
        critRate += state.resonance.perPathBonus[source.path]?.critBonus ?? 0;
      }
      if (DEITIES[source.deityId]?.passive.key === 'yangjian_pupil' && (target.statuses.some((s) => isDebuff(s.kind)) || getShieldTotal(target) > 0)) {
        critRate += 0.2;
      }
      if (DEITIES[source.deityId]?.passive.key === 'houyi_focus' && !isFrontRow(source)) {
        critRate += 0.16;
        dmg *= 1.14;
      }
      const myArr = getTeamArray(state, source.team);
      if (myArr && state.units.some((u) => u.alive && u.team === source.team && u.deityId === 'fuxi')) {
        critRate += 0.12;
      }
      const exposed = source.team === 'player' && !opts.isCounter && !opts.isReaction &&
        getStatus(target, 'weak_spot') && livingHero(state, 'baize', true) && takeProc(state, 'baize:' + target.uid);
      if (exposed) {
        dmg *= 1.35;
        share(livingHero(state,'baize',true)?.uid,1.35);
      }
      const chance = exposed ? 1 : Math.min(1, critRate);
      const predicting = isForecast(state);
      const roll=nextRand(state);
      crit = roll < chance && (!predicting || !!exposed || forecastCrit(state,chance,source.team==='enemy')>0);
      if(exposed && roll>=Math.min(1,critRate))share(livingHero(state,'baize',true)?.uid,source.critDmg);
      else if(crit && critUp && roll>=Math.min(1,critRate-critUp.value))shareStatus(critUp,source.critDmg);
      critFollowWeight = predicting && !exposed ? forecastCrit(state, chance, source.team === 'enemy') : Number(crit);
      if (crit || predicting) {
        dmg *= 1 + (source.critDmg - 1) * critFollowWeight;
        // Keep the original simulation timing. Queue these snapshots after their own
        // impact so that consecutive hits never telegraph the next critical.
        if (exposed && !predicting) {
          critEvents = [];
          emitStatus(target, critEvents, 'weak_spot', AWAKENING_GIFTS.baize.name);
        }
        if (crit && DEITIES[source.deityId]?.passive.key === 'nezha_lotus') {
          critEvents ??= predicting ? forecastEvents : [];
          addStatus(state, source, source.uid, { kind: 'spd_up', turns: 2, value: 0.18 }, critEvents);
          addStatus(state, source, source.uid, { kind: 'atk_up', turns: 2, value: 0.12 }, critEvents);
        }
      }
    }

    // Damage amplifiers (Resonance, Synergies, Treasures, Weak Spot, Sword Marks, Execute, Column Bonus)
    if (opts.card?.crit) {
      crit = nextRand(state) < opts.card.crit;
      dmg *= 1 + ((opts.card.critDmg ?? 1.5) - 1) * (isForecast(state) ? forecastCrit(state, opts.card.crit, false) : Number(crit));
    }
    if (source?.team === 'player' || (!source && opts.card)) {
      const path = source?.path ?? opts.card?.path;
      if (path) dmg *= 1 + state.resonance.perPathBonus[path].dmgBonus;
      if (direct && source?.deityId === 'sun_wukong' && target.hp * 2 <= target.maxHp &&
          hasBond(state.playerSynergies, 'pilgrimage')) dmg *= 1 + BOND.finish / 100;
      const pierceT = getTeamTreasurePassive(state, 'backline_pierce_bonus');
      if (pierceT && !isFrontRow(target)) dmg *= 1 + pierceT.val;
      const execT = getTeamTreasurePassive(state, 'execute_reaper');
      if (execT && target.hp / target.maxHp < 0.4) dmg *= 1 + execT.val;
      const wtT = getTeamTreasurePassive(state, 'water_thunder_boost');
      if (wtT && (atkElem === 'water' || atkElem === 'thunder')) dmg *= 1 + wtT.val;
      const burnAmpT = getTeamTreasurePassive(state, 'burn_amplify');
      if (burnAmpT && atkElem === 'fire' && getStatus(target, 'burn')) dmg *= 1 + burnAmpT.val;
      const millT = getTeamTreasurePassive(state, 'chaos_domination');
      if (millT && getShieldTotal(target) <= 0) dmg *= 1 + millT.val;
      const meritT = getTeamTreasurePassive(state, 'merit_blessing');
      if (meritT) dmg *= 1 + (target.isBoss ? meritT.val : meritT.val * 0.65);
      const swordMapT = getTeamTreasurePassive(state, 'sword_intent_stack');
      if (swordMapT) {
        const sm = getStatus(target, 'sword_mark');
        if (sm && sm.stacks > 0) dmg *= 1 + Math.min(3, sm.stacks) * swordMapT.val;
      }
    }

    const ws = getStatus(target, 'weak_spot');
    if (ws) { dmg *= 1 + ws.value; shareStatus(ws,1+ws.value); }
    if (opts.executeThreshold && target.hp / target.maxHp < opts.executeThreshold) dmg *= 1.38;
    if (opts.columnBonus) dmg *= 1.12;

    // Damage reductions (Back row AoE mitigation, def_up, arrays, Resonance, Passives)
    const defUp = getStatus(target, 'def_up');
    const tRole = DEITIES[target.deityId].role;

    if (direct && source) dmg *= rowStrike(source);
    const beforeProtection=dmg;
    if (opts.guardianMultiplier != null) dmg *= opts.guardianMultiplier;
    const defenseArray=getTeamArray(state,target.team);
    const armor=defenseArray?.effectKey==='bagua_iron_array'?FORMATION.armor*formationScale(state,defenseArray.team):0;
    const defenseBonus = (defUp?.value ?? 0) + armor;
    if (defenseBonus) dmg *= 1 - Math.min(LIMITS.def_up,defenseBonus * demonAura(state,target));
    if (target.creationStacks && !opts.isReaction && !opts.isCounter) dmg *= .94;
    if (target.team === 'player') {
      dmg *= Math.max(0.6, 1 - (state.resonance.perPathBonus[target.path]?.dmgReduce ?? 0));
      if (direct && hasBond(state.playerSynergies, 'pilgrimage', target.deityId)) dmg *= 1 - BOND.guard / 100;
      const cycleT = getTeamTreasurePassive(state, 'primordial_cycle');
      if (cycleT) dmg *= Math.max(0.75, 1 - cycleT.val * 0.45);
      const frontBlockT = getTeamTreasurePassive(state, 'front_block_counter');
      if (frontBlockT && isFrontRow(target)) dmg *= Math.max(0.75, 1 - frontBlockT.val * 0.35);
      const anchorT = getTeamTreasurePassive(state, 'anchor_aegis');
      if (anchorT) {
        const pAlive = state.units.filter((u) => u.alive && u.team === 'player');
        const lowest = [...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (state.playerArray?.anchorUid === target.uid || lowest?.uid === target.uid) {
          dmg *= Math.max(0.68, 1 - anchorT.val);
        }
      }
    }
    const targetArr = getTeamArray(state, target.team);
    if (targetArr) {
      if (targetArr.anchorUid === target.uid && state.units.some((u) => u.alive && u.team === target.team && u.deityId === 'fuxi')) {
        dmg *= 0.85;
      }
    }
    if (DEITIES[target.deityId]?.passive.key === 'pangu_bastion' && getShieldTotal(target) > 0) dmg *= 0.76;
    if(target.bastion)dmg*=1-target.bastion*.05;
    // Tank brace.
    if (isFrontRow(target) && tRole === 'tank') dmg *= 0.72;
    // Round 1 anti-snowball guard ("严阵以待") prevents trivial Turn-1 team-wide alpha wipe
    if (target.team === 'enemy' && state.round === 1) {
      dmg *= target.isBoss ? 0.74 : 0.82;
    }
    dmg=Math.max(dmg,beforeProtection*(1-LIMITS.def_up));
  }

  // Full-party hits share one snapshot. Other hits check the current formation.
  // End-of-round thunder is a separate environmental loss.
  if (opts.cover) {
    dmg *= isFrontRow(target) ? opts.cover.front : opts.cover.rear * REAR_DAMAGE;
  } else if (!isFrontRow(target) && state.units.some(u => u.team === target.team && u.alive && u.hp > 0 && isFrontRow(u))) {
    dmg *= REAR_DAMAGE;
  }

  // Shield absorption
  let shieldAbsorbed = 0;
  let hpDmg = Math.max(1, Math.round(dmg));
  const shieldStatus = target.statuses.find((s) => s.kind === 'shield' && s.value > 0);
  const shieldBefore=opts.ignoreShield ? 0 : shieldStatus?.value??0;
  // All percentage reflections are true counters. Share one budget across hits and defenders.
  if (opts.isTrue && opts.isCounter) {
    const key = 'reflection:' + target.uid;
    const procs = state.roundProcs ??= {};
    const used = procs[key] ?? 0;
    hpDmg = Math.min(hpDmg, Math.floor(target.maxHp * .15) - used, shieldBefore + target.hp - 1);
    if (hpDmg <= 0) return 0;
    procs[key] = used + hpDmg;
  }
  const breakMult = (opts.shieldBreakerMult ?? 1.0) * (opts.element === 'thunder' ? 1.2 : 1.0);
  if (shieldStatus && !opts.ignoreShield) {
    const shieldHit = Math.round(hpDmg * breakMult);
    if (shieldStatus.value >= shieldHit) {
      shieldStatus.value -= shieldHit;
      shieldAbsorbed = shieldHit;
      hpDmg = 0;
    } else {
      shieldAbsorbed = shieldStatus.value;
      const remRatio = 1 - shieldStatus.value / Math.max(1, shieldHit);
      shieldStatus.value = 0;
      hpDmg = Math.max(1, Math.round(hpDmg * remRatio));
    }
    // Forecasts also age their own shield slices at the end of the round.
    absorb(state, shieldStatus, shieldAbsorbed);
    if (shieldStatus.value <= 0) {
      target.statuses = target.statuses.filter((s) => s !== shieldStatus);
    }
  }

  // Keep the big impact number, but only actual damage may feed lifesteal or the report.
  // A save/transform is a response to a hit: the hit must be observable even on a lethal intercept.
  const effective = Math.min(hpDmg, target.hp);
  if(boosts)creditBoost(state,boosts,dmg,target.hp,shieldBefore,breakMult,effective+shieldAbsorbed);
  target.hp -= effective;
  if (opts.damageShares) {
    // Keep a single visible hit. Only apportion what actually hit HP or shield.
    let left = effective + shieldAbsorbed;
    let weight = opts.damageShares.reduce((sum, layer) => sum + layer.amount, 0);
    for (const layer of opts.damageShares) {
      const share = Math.min(left, weight > 0 ? Math.round(left * layer.amount / weight) : 0);
      const owner = state.units.find((u) => u.uid === layer.sourceId);
      if (owner) owner.statsDealt += share;
      else if (target.team === 'enemy' && isCardSource(layer.sourceId)) state.cardDamage = (state.cardDamage ?? 0) + share;
      left -= share;
      weight -= layer.amount;
    }
  } else if (source?.team==='player' && opts.card && target.team==='enemy') {
    state.cardDamage=(state.cardDamage??0)+effective+shieldAbsorbed;
  } else if (source) source.statsDealt += effective + shieldAbsorbed;
  else if (target.team === 'enemy' && opts.card) state.cardDamage = (state.cardDamage ?? 0) + effective + shieldAbsorbed;
  target.statsTaken += effective + shieldAbsorbed;
  events.push({
    type: 'damage', sourceUid: source?.uid ?? opts.card?.origin ?? 'env', targetUid: target.uid,
    amount: hpDmg, effective, hpAfter: target.hp, shieldAfter: getShieldTotal(target),
    shieldAbsorbed, crit, elementMod, isTrue: opts.isTrue, isCounter: opts.isCounter,
    isDot: opts.isDot, isReaction: opts.isReaction, columnBonus: opts.columnBonus, bonusLabel: opts.bonusLabel,
  });
  loseRealm(state,target,effective,events);
  if (critEvents?.length) events.push(...critEvents);
  if(direct && target.hp>0 && target.deityId==='pangu' && (effective>0||shieldAbsorbed>0)
      && takeProc(state,'bastion:'+target.uid)){
    addRage(target,20,events,state);
    if (hasGift(target, 'pangu')) {
      addStatus(state, target, target.uid, {kind:'shield', turns:2, value:Math.round(target.maxHp * .22)}, events);
      for (const ally of state.units) if (ally.team === target.team && ally.alive && ally !== target)
        addStatus(state, ally, target.uid, {kind:'shield', turns:2, value:Math.round(target.maxHp * .09)}, events);
    }
    if ((target.bastion??0)<4) {
      target.bastion=(target.bastion??0)+1;
      emitStatus(target,events,'def_up','开天劲·'+target.bastion);
    }
  }
  let intercepted = false;
  const rescue = recoveryFactor(state.round);
  if (target.hp === 0 && rescue > 0) {
    // 1. Guardian: 替身草人诀 (on_fatal_hit) — saves life, cleanses lethal debuffs, grants shield (+ Taiji empower!)
    const g = getTeamGuardian(state, target.team);
    if (!opts.skipGuardianIntercept && g && !g.triggered && g.trigger === 'on_fatal_hit') {
      g.triggered = true;
      setTeamGuardian(state, target.team, null);
      state.totalGuardiansTriggered += 1;
      const taijiT = target.team === 'player' ? getTeamTreasurePassive(state, 'guardian_empower') : null;
      const gMult = taijiT ? 1 + taijiT.val : 1;
      const keepHp = Math.max(1, Math.round(target.maxHp * Math.min(GUARDIAN.saveCap, GUARDIAN.saveHp * gMult) * rescue));
      target.hp = keepHp;
      target.statuses = target.statuses.filter((s) => !isDebuff(s.kind));
      events.push({
        type: 'guardian_triggered',
        guardian: { ...g },
        savedUid: target.uid,
        savedHp: keepHp,
        triggerSourceUid: source?.uid || target.uid,
        cancelledAction: false,
        bossFallback: false,
        effectText: `替身草人替死净化！${DEITIES[target.deityId]?.name}保留气血并获护盾！`,
      });
      emitStatus(target, events, 'regen');
      addStatus(state, target, 'guardian', { kind: 'shield', turns: 2, value: Math.round(target.maxHp * GUARDIAN.saveShield * gMult) }, events);
      if (taijiT) addRage(target, 15, events, state);
      intercepted = true;
    } else if (hasGift(target, 'luohou') && !target.passiveUsed) {
      target.passiveUsed = true;
      target.hp = Math.max(1, Math.round(target.maxHp * rescue));
      events.push({type:'death_intercept', targetUid:target.uid, label:AWAKENING_GIFTS.luohou.name, healAmount:target.hp});
      addRage(target, 100, events, state);
      emitStatus(target, events, 'atk_up', '', false, undefined, target.hp);
      intercepted = true;
    } else if (target.deityId==='nezha' && !target.passiveUsed) {
      target.passiveUsed=true;
      target.hp=Math.max(1,Math.round(target.maxHp*.34*rescue));
      events.push({type:'death_intercept',targetUid:target.uid,label:'莲花化身',healAmount:target.hp});
      addRage(target,70,events,state);
      intercepted=true;
    } else if (DEITIES[target.deityId]?.passive.key === 'wukong_72' && !target.passiveUsed) {
      // 2. Sun Wukong 72-Transformations pre-death intercept
      target.passiveUsed = true;
      const healAmt = Math.max(rescue < 1 ? 1 : 0, Math.round(target.maxHp * 0.50 * rescue));
      target.hp = healAmt;
      events.push({ type: 'death_intercept', targetUid: target.uid, label: '七十二变·毫毛替身', healAmount: healAmt });
      addRage(target, 55, events, state);
      intercepted = true;
    } else {
      // 3. Undying status intercept (Nuwa / Xingtian)
      const undying = getStatus(target, 'undying');
      if (undying) {
        target.statuses = target.statuses.filter((s) => s !== undying);
        const healAmt = Math.max(rescue < 1 ? 1 : 0, Math.round(target.maxHp * 0.24 * rescue));
        target.hp = healAmt;
        events.push({ type: 'death_intercept', targetUid: target.uid, label: '补天不屈', healAmount: healAmt });
        emitStatus(target, events, 'undying');
        intercepted = true;
      } else if (spendCreation(state, target, events)) {
        intercepted = true;
      } else {
        // The traveller spends his single rescue only after earlier protections.
        const monk = target.team === 'player' && livingHero(state, 'tang_sanzang', true);
        if (monk && monk !== target && !monk.passiveUsed) {
          monk.passiveUsed = true;
          const healAmount = Math.max(1, Math.round(target.maxHp * .35 * rescue));
          target.hp = healAmount;
          monk.statsHealed += healAmount;
          events.push({ type: 'death_intercept', targetUid: target.uid, label: AWAKENING_GIFTS.tang_sanzang.name, healAmount });
          cleanseDebuffs(state, target, Infinity, monk, events);
          addRage(target, 35, events, state);
          intercepted = true;
        }
      }
    }
  }
  if (effective > 0 && target.hp > 0 && target.hp <= target.maxHp * .5 && !target.passiveUsed && hasGift(target, 'xingtian')) {
    target.passiveUsed = true;
    emitStatus(target, events, 'undying', AWAKENING_GIFTS.xingtian.name);
    cleanseDebuffs(state, target, Infinity, target, events);
    addRage(target, 100, events, state);
    addStatus(state, target, target.uid, { kind: 'undying', turns: 2, value: 1 }, events);
  }
  // Settle direct HP loss once, even when a rescue follows the lethal hit.
  if (direct && source?.alive && effective > 0) {
    const ratio = (opts.lifesteal ?? 0) + (getStatus(source, 'lifesteal')?.value ?? 0);
    if (ratio > 0) healUnit(state, source, source, Math.round(effective * ratio), events, hasGift(source,'luohou') ? 'demonDrain' : 'passive');
  }
  if (intercepted) {
    checkBossPhaseTransition(state, target, events);
    return hpDmg;
  }

  // A nonlethal crisis spends the bond only after the triggering hit.
  const bond=target.hp>0 && effective>0 && target.hp<=target.maxHp*LINK.threshold && getStatus(target,'heartlink');
  if(bond && bond.stacks===LINK.max) {
    const mother=livingHero(state,'nuwa',false,target.team);
    if(mother && mother.uid===bond.sourceId) {
      bond.stacks=1;
      emitStatus(target,events,'heartlink','灵契·回生',false,{kind:'rescue',sourceUid:mother.uid,level:LINK.max});
      cleanseDebuffs(state,target,1,mother,events);
      healUnit(state,mother,target,mend(mother,target.maxHp*LINK.rescue),events);
      if (hasGift(mother, 'nuwa')) {
        addRage(target, LINK.rescueRage, events, state);
        bank(mother, target, events);
      }
    }
  }

  // Victim rage gain on actual HP damage (tanks gain more grit when holding front line!)
  if (target.hp > 0 && hpDmg > 0 && !opts.isDot) {
    const tRole = DEITIES[target.deityId].role;
    const hitRage = isFrontRow(target) && tRole === 'tank' ? (direct && target.team === 'player' && target.awakened ? 14 : 12) : 6;
    addRage(target, hitRage, events, state);
  }

  // The sword formation and Xuanyuan Sword each have their own budget.
  if (critFollowWeight > 0 && source && source.alive && target.hp > 0 && !opts.isCounter && !opts.isDot && !opts.isReaction) {
    if (source.team === 'player') {
      const xuanyuanT = getTeamTreasurePassive(state, 'crit_follow_spark');
      if (xuanyuanT && takeProc(state,'relic:'+xuanyuanT.treasureId,6)) {
        state.roundTriggerCounts.treasureProcs += 1;
        events.push({ type: 'treasure_passive', treasureId: xuanyuanT.treasureId, treasureName: xuanyuanT.name, targetUid: target.uid, label: '轩辕功德剑气' });
        applyDamage(state, source, target, Math.round(getEffectiveAtk(state, source) * xuanyuanT.val * critFollowWeight), { isReaction: true, isTrue: true, card:{origin:xuanyuanT.treasureId} }, events);
      }
    }
    if (target.alive && source.deityId==='nezha' && (crit || isForecast(state)) && takeProc(state,'lotus:chase:'+source.uid))
      applyDamage(state,source,target,Math.round(getEffectiveAtk(state,source)*2.15*critFollowWeight),
        {isReaction:true,element:'fire',bonusLabel:'火尖追击'},events);
    if (target.alive && getTeamArray(state, source.team)?.effectKey === 'zhuxian_sword_array' &&
        teamProc(state, source.team, 'sword_array', FORMATION.swordLimit)) {
      applyDamage(state, source, target, Math.round(getEffectiveAtk(state, source) * FORMATION.swordStrike * critFollowWeight),
        { isReaction: true, element: source.element, bonusLabel: '诛仙剑气', card:{origin:'array_zhuxian'} }, events);
    }
  }

  // Reflection is a counter. It cannot feed a return strike or lifesteal.
  if (direct && source?.alive && target.hp > 0 && effective > 0 &&
      getTeamArray(state, target.team)?.effectKey === 'bagua_iron_array') {
    const reflected = Math.round(effective * FORMATION.reflect);
    if (reflected) applyDamage(state, target, source, reflected, {isCounter:true, isTrue:true, bonusLabel:'玄甲反震',card:{origin:'array_bagua'}}, events);
  }

  // Counter-attacks & Thorns
  if (source && source.alive && target.hp > 0 && !opts.isCounter && !opts.isDot && !opts.isReaction) {
    const tDef = DEITIES[target.deityId];
    if (direct && tDef?.passive.key === 'donghuang_bell' && effective + shieldAbsorbed > 0 &&
        takeProc(state, target.uid + ':bell', 4)) {
      const empowered = hasGift(target, 'donghuang');
      const reflected = Math.round((effective + shieldAbsorbed) * (empowered ? .80 : .50));
      state.roundTriggerCounts.counters++;
      applyDamage(state, target, source, reflected,
        {isCounter:true, isTrue:true, bonusLabel:empowered ? '混沌钟鸣' : '太古钟魂'}, events);
      if (source.alive) suppress(state,source,empowered ? 16 : 12,events,target);
      if (empowered) {
        addRage(target, 16, events, state);
        // The first echo also protects the ally directly behind the bell.
        const partner=otherInColumn(state,target);
        if (isFrontRow(target) && takeProc(state,'bell-cover:'+target.uid)) {
          if (partner) {
            addStatus(state,partner,target.uid,{kind:'shield',turns:2,value:Math.round(target.maxHp*.20)},events);
            bank(target, partner, events);
          }
          if (source.alive) addStatus(state,source,target.uid,{kind:'def_down',turns:2,value:.17},events);
        }
      }
    } else if (direct && hasGift(target,'niu_mowang') && isFrontRow(target) &&
        takeProc(state, target.uid + ':bull')) {
      state.roundTriggerCounts.counters++;
      applyDamage(state, target, source, Math.round(getEffectiveAtk(state,target) * .95),
        {isCounter:true,element:target.element,bonusLabel:'撼山反击'},events);
      if (source.alive) addStatus(state,source,target.uid,{kind:'def_down',turns:2,value:.18},events);
      const partner = otherInColumn(state,target);
      if (partner) addStatus(state,partner,target.uid,
        {kind:'shield',turns:2,value:Math.round(getEffectiveAtk(state,target)*1.1)},events);
    } else if (tDef?.passive.key === 'bajie_counter' && isFrontRow(target) && takeProc(state, target.uid + ':counter', 1)) {
      state.roundTriggerCounts.counters += 1;
      applyDamage(state, target, source, Math.round(getEffectiveAtk(state, target) * 1.05), { isCounter: true, element: target.element }, events);
      if (source.alive) addStatus(state, source, target.uid, { kind: 'def_down', turns: 2, value: 0.18 }, events);
      addRage(target, 12, events, state);
      if (hasGift(target, 'zhu_bajie')) {
        const removed = cleanseDebuffs(state, target, Infinity, target, events);
        if (removed) {
          emitStatus(target, events, 'regen', AWAKENING_GIFTS.zhu_bajie.name);
          healUnit(state, target, target, target.maxHp * .09 * removed, events);
          addRage(target, 10 * removed, events, state);
        }
      }
    } else if (tDef?.passive.key === 'xingtian_fury' && (target.hp <= target.maxHp * .5 || nextRand(state) < 0.65) &&
        takeProc(state, target.uid + ':counter', hasGift(target, 'xingtian') ? 2 : 1)) {
      state.roundTriggerCounts.counters += 1;
      applyDamage(state, target, source, Math.round(getEffectiveAtk(state, target) * 2.50), { isCounter: true, element: target.element }, events);
      if (target.alive && hasGift(target, 'xingtian')) addRage(target, 23, events, state);
      if (source.alive) addStatus(state, source, target.uid, { kind: 'def_down', turns: 2, value: 0.18 }, events);
    }
    if (source.alive && target.team === 'player' && isFrontRow(target)) {
      const counterT = getTeamTreasurePassive(state, 'front_block_counter');
      if (counterT && takeProc(state,'relic:'+counterT.treasureId,4)) {
        state.roundTriggerCounts.counters += 1;
        applyDamage(state, target, source, Math.round(getEffectiveAtk(state, target) * counterT.val), { isCounter: true, element: target.element, card: { origin: counterT.treasureId } }, events);
      }
    }
    const thorns = getStatus(target, 'thorns');
    if (source.alive && thorns && hpDmg > 0 && takeProc(state,'thorns:'+target.uid,4)) {
      state.roundTriggerCounts.counters += 1;
      applyDamage(state, target, source, Math.max(15, Math.round(hpDmg * thorns.value)), {
        isCounter: true, isTrue: true,
        damageShares: thorns.sources?.map(part => ({ sourceId: part.sourceId, amount: part.value })),
        card: isCardSource(thorns.sourceId) ? { origin: thorns.sourceId } : undefined,
      }, events);
    }
    if (source.alive && target.team === 'player' && getShieldTotal(target) > 0) {
      const qkT = getTeamTreasurePassive(state, 'shield_thorns');
      if (qkT && (hpDmg + shieldAbsorbed) > 0 && takeProc(state,'relic:'+qkT.treasureId,4)) {
        state.roundTriggerCounts.counters += 1;
        const rawReflect = Math.max(18, Math.round((hpDmg + shieldAbsorbed) * qkT.val));
        applyDamage(state, target, source, Math.min(rawReflect, Math.round(target.maxHp * 0.45)), { isCounter: true, isTrue: true, card:{origin:qkT.treasureId} }, events);
        if (shieldAbsorbed > 0 && takeProc(state, 'ding:' + target.uid) && target.rage < 100) {
          events.push({ type: 'treasure_passive', treasureId: qkT.treasureId, treasureName: qkT.name,
            targetUid: target.uid, label: '乾坤鼎·反震回怒' });
          addRage(target, 15, events, state);
        }
      }
    }
  }

  // Elemental Reactions (Water+Thunder, Fire+Metal, Water+Wood, Earth+Burn/Shock)
  const comboKey = source && source.uid + ':combo:' + target.uid;
  if (source?.alive && target.hp > 0 && comboKey && !state.roundProcs?.[comboKey] &&
    !opts.isDot && !opts.isCounter && !opts.isReaction) {
    const atkElem = opts.element || source.element;
    let reaction: { kind: ElementReactionKind; label: string; bonus: number } | null = null;
    const myArr = getTeamArray(state, source.team);
    const wuxingBonus = myArr?.effectKey === 'wuxing_creation_array'
      ? FORMATION.reaction * formationScale(state, myArr.team)
      : 0;
    const wtElectroBonus = source.team === 'player' ? (getTeamTreasurePassive(state, 'water_thunder_boost')?.val ?? 0) : 0;
    const reactMult =
      1 +
      (source.team === 'player' ? state.resonance.triSynergyBonus?.reactionMultBonus ?? 0 : 0) +
      (source.team === 'player' ? getTeamTreasurePassive(state, 'element_reaction_mastery')?.val ?? 0 : 0) +
      wuxingBonus;

    if (atkElem === 'thunder' && getStatus(target, 'wet')) {
      reaction = { kind: 'electro_charge', label: '水雷感电', bonus: Math.round(getEffectiveAtk(state, source) * 0.36 * (reactMult + wtElectroBonus)) };
    } else if (atkElem === 'metal' && getStatus(target, 'burn')) {
      reaction = { kind: 'melt_armor', label: '真火熔甲', bonus: Math.round(getEffectiveAtk(state, source) * 0.34 * reactMult) };
    } else if (atkElem === 'wood' && getStatus(target, 'wet')) {
      reaction = { kind: 'verdant_bloom', label: '灵木滋养', bonus: Math.round(getEffectiveAtk(state, source) * 0.26 * reactMult) };
    } else if (atkElem === 'earth' && (getStatus(target, 'burn') || getStatus(target, 'shock'))) {
      reaction = { kind: 'earth_shatter', label: '震岳崩岩', bonus: Math.round(getEffectiveAtk(state, source) * 0.34 * reactMult) };
    }

    if (reaction) {
      takeProc(state, comboKey);
      state.roundTriggerCounts.reactions += 1;
      state.totalReactionsTriggered += 1;
      events.push({ type: 'element_reaction', kind: reaction.kind, label: reaction.label, sourceUid: source.uid, targetUid: target.uid, bonusValue: reaction.bonus });
      if (reaction.kind === 'melt_armor') {
        addStatus(state, target, source.uid, { kind: 'def_down', turns: 2, value: 0.22 }, events);
      } else if (reaction.kind === 'verdant_bloom') {
        const lowest = state.units.filter((u) => u.alive && u.team === source.team).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (lowest) healUnit(state, source, lowest, Math.round(lowest.maxHp * 0.1 * reactMult), events);
      }
      // The first cross-character reaction each round rewards the setter.
      // Bonus hits cannot enter this branch, including thunder forks and burn ticks.
      if(DEITIES[source.deityId]?.playable) {
        const primer=atkElem==='metal'?getStatus(target,'burn'):atkElem==='earth'?
          getStatus(target,'shock')??getStatus(target,'burn'):getStatus(target,'wet');
        const setter=primer && state.units.find(u=>u.uid===primer.sourceId && u.alive && u!==source && u.team===source.team);
        if(setter && !state.roundProcs?.['relay:'+setter.uid]) {
          let benefited=false;
          let label='';
          if(atkElem==='thunder' && setter.rage<100) {
            addRage(setter,12,events,state);
            label='引雷·回怒';
          } else if(atkElem==='metal' && primer.stacks>=2 && (getStatus(source,'reserve')?.stacks??0)<RESERVE.max) {
            bank(setter,source,events);
            benefited=true;
          } else if(atkElem==='wood' && cleanseDebuffs(state,setter,1,source,events)) {
            label='甘霖·涤尘';
          } else if(atkElem==='earth' && getShieldTotal(setter)<setter.maxHp) {
            addStatus(state,setter,source.uid,{kind:'shield',turns:2,value:setter.maxHp*.08},events);
            label='岩甲·护持';
          }
          if(label||benefited)takeProc(state,'relay:'+setter.uid);
          if(label)emitStatus(setter,events,atkElem==='earth'?'shield':'regen',label,false,
            {kind:'relay',sourceUid:source.uid,level:1});
        }
      }
      applyDamage(state, source, target, reaction.bonus, { isTrue: true, isReaction: true, shieldBreakerMult: reaction.kind === 'earth_shatter' ? 2.0 : 1.0 }, events);
      if (reaction.kind === 'electro_charge') {
        const marshal = livingHero(state, 'wen_zhong', false, source.team);
        if (marshal && teamProc(state, source.team, 'wen_zhong')) {
          emitStatus(marshal, events, 'shock', DEITIES.wen_zhong.passive.name);
          grantTeamRage(state, 8, events, source.team);
        }
      }
      if (source.team === 'player' && getTeamTreasurePassive(state, 'element_reaction_mastery')) {
        addRage(source, 8, events, state);
        if (state.units.some(u=>u.alive && u.team==='player' && u.rage<100) && takeProc(state,'lotus:rage'))
          grantTeamRage(state,12,events);
      }
      if (myArr?.effectKey === 'wuxing_creation_array' &&
          state.units.some(u => u.alive && u.team === source.team && u.rage < 100) &&
          teamProc(state, source.team, 'wuxing_rage', FORMATION.rageLimit)) {
        grantTeamRage(state, FORMATION.rage, events, source.team);
      }
      // Only a focused strike can fork. Area lightning already covers its entire footprint.
      if (reaction.kind === 'electro_charge' && !opts.isAoE) {
        const adj = state.units.find((u) => u.alive && u.team === target.team && u.uid !== target.uid);
        if (adj) {
          applyDamage(state, source, adj, Math.round(reaction.bonus * 0.65), { isTrue: true, isReaction: true }, events);
        }
      }
    }
  }

  // Boss Phase 2 Transition at <= 50% HP!
  checkBossPhaseTransition(state, target, events);

  // Death Handling + Array Anchor Death Backlash + Seal Exclusive Cards
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    target.hp = 0;
    target.exclusiveOverride = null;
    events.push({ type: 'death', targetUid: target.uid, killerUid: source?.uid || 'env' });
    // Only confirmed deaths grant a soul. A treasure echo, shared burn
    // or reflected blow can borrow the hero's uid without being his kill.
    claimSoul(livingHero(state,'luohou',false,target.team),target,events);
    if (source && source.team !== target.team && !opts.card && !opts.damageShares && !opts.isDot && !opts.isCounter)
      claimSoul(source,target,events);

    if (target.deityId==='nuwa') {
      for(const ally of state.units) {
        if (getStatus(ally,'heartlink')?.sourceId!==target.uid)continue;
        ally.statuses=ally.statuses.filter(st=>st.kind!=='heartlink');
        emitStatus(ally,events,'heartlink','灵契中断');
      }
    }
    // Card follow-ups reuse the caster's uid for animation. A mixed burn is
    // shared damage, not a personal kill by whoever supplied the final layer.
    if (source?.alive && source.team !== target.team && !opts.card &&
        (!opts.damageShares || opts.damageShares.every(part => part.sourceId === source.uid))) {
      source.passiveStacks += 1;
      // Shi Shen Spear (kill_momentum): team-wide +20 rage & momentum stack on kill!
      if (source.team === 'player') {
        const killMom = getTeamTreasurePassive(state, 'kill_momentum');
        if (killMom && takeProc(state,'relic:'+killMom.treasureId,6)) {
          state.roundTriggerCounts.treasureProcs += 1;
          for (const ally of state.units.filter((u) => u.alive && u.team === 'player')) addRage(ally, 20, events, state);
          events.push({ type: 'treasure_passive', treasureId: killMom.treasureId, treasureName: killMom.name, targetUid: source.uid, label: '弑神势起·全队+20怒' });
        }
      }
    }

    sealFallen(state,target,events);
  }

  return hpDmg;
}

// ==============================================================================
// ENEMY PUBLIC INTENT DECLARATION (Locked BEFORE player sees/plays cards!)
// ==============================================================================

function declareEnemyIntents(state: BattleState, events: BattleEvent[]): void {
  const intents: EnemyIntent[] = [];
  const playerAlive = state.units.filter((u) => u.alive && u.team === 'player');

  for (const enemy of state.units.filter((u) => u.alive && u.team === 'enemy')) {
    const def = DEITIES[enemy.deityId];
    if (!def) continue;

    const sealed = !!getStatus(enemy, 'seal');
    const willUlt = enemy.rage >= 100 && !sealed;
    const skill = willUlt ? def.ultimate : def.basic;

    let lockType: EnemyIntent['lockType'] = 'lock_unit';
    let targetUids: string[] = [];
    let targetSlots: number[] = [];
    let fallbackRule = '单攻优先前中，其次两翼，前排全灭再攻后排';

    if (skill.target === 'random_enemies') {
      // Announce potential targets. Drawing now would leak and advance the PRNG.
      lockType = 'scatter';
      targetSlots = playerAlive.map(u => u.slot);
      fallbackRule = '出手时逐击随机选取目标，可重复命中';
    } else if (skill.target === 'all_enemies') {
      lockType = 'all_allies';
      targetUids = playerAlive.map((u) => u.uid);
      targetSlots = [0, 1, 2, 3, 4, 5];
      fallbackRule = '全体受击，前排为后排分担伤害';
    } else if (skill.target === 'enemy_col') {
      // Lock the densest player column (fixed slot column!) — player can reposition out!
      const cols = [0, 1, 2].map((col) => ({
        col,
        units: playerAlive.filter((u) => getColIndex(u) === col),
      }));
      cols.sort((a, b) => b.units.length - a.units.length || a.col - b.col);
      const chosenCol = cols[0].col;
      const colLabel = (['左', '中', '右'] as const)[chosenCol];
      lockType = 'lock_col';
      targetSlots = [chosenCol, chosenCol + 3];
      targetUids = cols[0].units.map((u) => u.uid);
      fallbackRule = `锁列（${colLabel}列）：若该列全空则转攻人数最多一列`;
    } else if (skill.target === 'enemy_row') {
      const front = playerAlive.filter(isFrontRow);
      lockType = 'lock_row';
      if (front.length > 0) {
        targetSlots = [0, 1, 2];
        targetUids = front.map((u) => u.uid);
        fallbackRule = '锁定前排整行；前排全灭则转攻后排';
      } else {
        targetSlots = [3, 4, 5];
        targetUids = playerAlive.map((u) => u.uid);
        fallbackRule = '前排已空，本轮转攻后排整行';
      }
    } else if (skill.target === 'back_enemy') {
      const t = pickPrimaryEnemyTarget(state, enemy, 'back_enemy', true);
      lockType = 'lock_slot';
      targetSlots = t ? [t.slot] : [3];
      targetUids = t ? [t.uid] : [];
      const slotLabel = slotNames.deity[targetSlots[0]] ?? `后${(['左', '中', '右'] as const)[targetSlots[0] % 3]}`;
      fallbackRule = `锁格（${slotLabel}）：可用移形换影移开或以奇门截影阵拦截`;
    } else if (skill.target === 'all_allies' || skill.target === 'lowest_ally' || skill.target === 'self' || skill.target === 'ally_single') {
      lockType = 'lock_unit';
      targetUids = [];
      targetSlots = [];
      fallbackRule = '敌方自我回复或辅助增益';
    } else {
      const t = skill.id === 'lijing_u' ? [...playerAlive].sort((a, b) => b.atk - a.atk || a.slot - b.slot)[0]
        : pickPrimaryEnemyTarget(state, enemy, skill.target, !!skill.pierceFront);
      lockType = 'lock_unit';
      targetUids = t ? [t.uid] : [];
      targetSlots = t ? [t.slot] : [];
    }

    const intent: EnemyIntent = {
      uid: enemy.uid,
      actionKind: willUlt ? 'ultimate' : 'basic',
      skillName: skill.name,
      desc: getBattleSkillDescription(skill, enemy),
      vfx: skill.vfx,
      lockType,
      targetUids,
      targetSlots,
      fallbackRule,
      isDanger: willUlt || (enemy.isBoss && skill.target !== 'front_enemy'),
      bossCounterNote: enemy.isBoss
        ? '首领霸体，眩晕和封法转为降攻20%、破甲15%两轮。触发定海镇魂印时，' + getGuardianDetails(state, 'guard_dinghai')!.bossFallbackDesc
        : undefined,
    };
    enemy.intent = intent;
    intents.push(intent);
  }
  events.push({ type: 'enemy_intents_declared', intents });
}

// ==============================================================================
// BATTLE CREATION & ROUND LIFECYCLE
// ==============================================================================

function makeEnemyUnit(spawn: StageDef['enemies'][number], idx: number): BattleUnit {
  const def = DEITIES[spawn.deityId] || DEITIES.enemy_yaksha;
  const lvScale = 1 + (spawn.level - 1) * 0.12;
  const atkLvScale = 1 + (spawn.level - 1) * 0.145;
  const maxHp = openingHp(def.baseStats.hp * lvScale * 1.18 * (spawn.hpMult ?? 1.0) * (spawn.isBoss ? 1 : healthScale(def.id) / roleHealth.damage), spawn.slot >= 3);
  const atk = Math.round(def.baseStats.atk * atkLvScale * 1.24 * (spawn.atkMult ?? 1.0));
  const armor = Math.round(def.baseStats.def * (1 + (spawn.level - 1) * 0.085));
  const isBoss = !!spawn.isBoss;
  return {
    uid: `e_${idx}_${spawn.deityId}`,
    deityId: def.id,
    team: 'enemy',
    slot: spawn.slot,
    level: spawn.level,
    stars: isBoss ? 3 : 1,
    realm: Math.min(4, Math.floor(spawn.level / 10)),
    skillLv: 1,
    path: def.path,
    element: def.element,
    isBoss,
    bossPhase: 1,
    bossMaxPhases: spawn.bossPhases ?? (isBoss ? 2 : 1),
    maxHp,
    hp: maxHp,
    atk,
    def: armor,
    spd: def.baseStats.spd,
    crit: def.baseStats.crit,
    critDmg: def.baseStats.critDmg,
    rage: isBoss ? 40 : def.playable ? 22 : 10,
    alive: true,
    statuses: [],
    passiveUsed: false,
    passiveStacks: 0,
    exclusiveOverride: null,
    plannedAction: 'basic',
    intent: null,
    statsDealt: 0,
    statsTaken: 0,
    statsHealed: 0,
    statsShielded: 0,
    exclusiveCasts: 0,
  };
}

export function createBattleState(
  stage: StageDef,
  save: SaveSlotData,
  seed = 1337,
): { state: BattleState; events: BattleEvent[] } {
  const units: BattleUnit[] = [];
  const playerDeityIds: string[] = [];
  const playerSynergies = computeSynergies(save.formation.slice(0, MAX_HEROES));
  const equippedTreasureIds = [...new Set((save.equippedTreasures || []).slice(0, MAX_RELICS)
    .filter((id): id is string => !!id && !!TREASURES[id]?.active))];
  const resonance = computeResonance(equippedTreasureIds);

  const equippedTreasureLevels: Record<string, { level: number; refine: number }> = {};
  for (const tid of equippedTreasureIds) {
    const ownedT: OwnedTreasure | undefined = save.treasures?.[tid];
    equippedTreasureLevels[tid] = { level: ownedT?.level ?? 1, refine: ownedT?.refine ?? 1 };
  }

  // Only the deployed slots contribute units, resonance and cards.
  const cycleMult = (() => {
    for (const tid of equippedTreasureIds) {
      const td = TREASURES[tid];
      if (td?.passiveKey === 'primordial_cycle') {
        const lv = equippedTreasureLevels[tid] || { level: 1, refine: 1 };
        return 1 + getTreasurePassiveValue(td, lv.level, lv.refine);
      }
    }
    return 1;
  })();

  for (let slot = 0; slot < MAX_HEROES; slot++) {
    const did = save.formation[slot];
    if (!did || playerDeityIds.includes(did)) continue;
    const def = DEITIES[did];
    const owned: OwnedDeity = save.roster[did] || { id: did, level: 1, stars: 1, realm: 0, skillLv: 1 };
    if (!def?.playable) continue;
    const st = bondStats(playerSynergies, did, computeDeityStats(owned));
    const resHpMult = 1 + (resonance.perPathBonus[def.path]?.hpPct ?? 0);
    const maxHp = openingHp(st.hp * resHpMult * cycleMult, slot < 3);
    const startRage = Math.min(80, resonance.perPathBonus[def.path]?.startRage ?? 0);

    playerDeityIds.push(did);
    units.push({
      uid: `p_${slot}_${did}`,
      deityId: did,
      team: 'player',
      awakened: owned.awakened === true,
      slot,
      level: owned.level,
      stars: owned.stars,
      realm: owned.realm,
      skillLv: owned.skillLv,
      path: def.path,
      element: def.element,
      isBoss: false,
      bossPhase: 1,
      bossMaxPhases: 1,
      maxHp,
      hp: maxHp,
      atk: st.atk,
      def: st.def,
      spd: st.spd,
      crit: st.crit,
      critDmg: st.critDmg,
      rage: startRage,
      alive: true,
      statuses: [],
      passiveUsed: false,
      passiveStacks: 0,
      exclusiveOverride: null,
      plannedAction: 'basic',
      intent: null,
      statsDealt: 0,
      statsTaken: 0,
      statsHealed: 0,
      statsShielded: 0,
      exclusiveCasts: 0,
    });
  }

  // Create enemies
  const enemies = stage.enemies.map(makeEnemyUnit);
  const adds = enemies.filter(u => !u.isBoss);
  if (adds.length) {
    const limit = Math.min(4 * Math.min(...adds.map(u => u.maxHp)),
      Math.floor(3 * adds.reduce((sum,u) => sum + u.maxHp, 0) / adds.length));
    for (const boss of enemies) if (boss.isBoss) boss.hp = boss.maxHp = Math.min(boss.maxHp, limit);
  }
  units.push(...enemies);

  // Each deployed hero, relic and selected scroll contributes one card.
  const deck: CombatCardInstance[] = [];
  let cardSeq = 1;

  const exclusiveGiftNotes: Partial<Record<string, string>> = {
    xifang: AWAKENING_GIFTS.xifang.desc,
    donghuang: AWAKENING_GIFTS.donghuang.desc,
    yuhuang: AWAKENING_GIFTS.yuhuang.desc,
    kunpeng: AWAKENING_GIFTS.kunpeng.desc,
    hongjun: AWAKENING_GIFTS.hongjun.desc,
    luohou: AWAKENING_GIFTS.luohou.desc,
    pangu: equippedTreasureIds.includes('kaiti_axe')
      ? '装备开天斧，耗尽出手护盾，追加其52.5%的穿盾真伤。'
      : '持盾出招时，对存活目标追加出手护盾值29.5%的真实伤害。',
    nuwa: '专属技最多救1人，绝技可复活全队。',
    fuxi: '出招后无主阵则立2轮八卦玄甲阵；已有主阵则阵眼回35怒并获20%气血护盾。',
    hou_yi: '命中后追加目标已损气血35%的穿盾真实伤害（上限650%攻击）。对首领直伤加成再加35%。',
    yuanshi: '每驱散1个增益全队+12怒（上限36）；未驱散则全队+18怒并令主目标40%破绽2轮。对有盾目标直伤加成再加35%。',
    nezha: '命中灼烧目标时（含本招点燃），净化全队1减益并为残血队友加40%气血护盾、回24怒。命中前目标已有灼烧时，追加110%攻击力的穿盾真伤，每层再加15%，最多3层。仅有盾时追加95%。',
    yang_jian: '削20怒、降攻24%持续2轮，优先拦截本轮绝技目标（改为削45怒并封法），对拦截/首领加25%破绽，并向同列另一敌追加{beam}攻穿盾雷系真伤，削25怒、降攻24%两轮，无同列敌仅回击原目标。直伤加成提高35%，拦截时改为65%。命中首领或空怒目标，追加185%攻击力的穿盾真伤。',
    leizhenzi: '传导命中原目标外全体敌人，各受44%攻雷伤并感电2轮。',
    tongtian: '引爆剑印时，剑气贯穿同列另一敌造成等量真实伤害。',
    yunxiao: '削减敌方怒气的三分之一转给另一名怒气最高且未满怒的队友，每轮至多2次。己方有阵法时，直伤加成再加25%，转怒时另给受益者1层蓄势。',
    shen_gongbao: AWAKENING_GIFTS.shen_gongbao.desc,
    wen_zhong: '每命中1名出招前已感电的敌人，回6怒并封法该目标1轮。对已感电的目标直伤加成再加20%。',
    hong_haier: '出招后立即对全体敌人按165%威力额外结算1次灼烧伤害。',
    tieshan: '将驱散的攻防速暴增益转赠全队2轮（每种取最高值）。',
    niu_mowang: AWAKENING_GIFTS.niu_mowang.desc,
  };

  for (const u of units.filter((x) => x.team === 'player')) {
    const def = DEITIES[u.deityId];
    if (!def) continue;
    const gift = u.awakened && AWAKENING_GIFTS[u.deityId];
    const text = getSkillDescription(def.exclusive.skill, u.skillLv, u.awakened);
    const giftLine = gift
      ? `\n【${gift.name}】${exclusiveGiftNotes[u.deityId]?.replace('{beam}',eyeBeamPercent(u.skillLv)) ?? gift.desc}`
      : '';
    deck.push({
      uid: `c_${cardSeq++}_deity_${u.deityId}`,
      category: 'deity',
      sourceId: u.deityId,
      name: `${def.name}·${def.exclusive.skill.name.split('·')[0]}`,
      cost: def.exclusive.cost,
      reusable: !!def.exclusive.reusable,
      desc: text + giftLine,
      shortTag: def.exclusive.subtitle,
      artId: deityAspect(u.deityId, u.awakened).artId,
      awakened: u.awakened,
      ownerDeityUid: u.uid,
      ownerDeityId: u.deityId,
      path: def.path,
      sealed: false,
    });
  }

  for (const tid of equippedTreasureIds) {
    const tdef = TREASURES[tid];
    if (!tdef) continue;
    deck.push({
      uid: `c_${cardSeq++}_treasure_${tid}`,
      category: 'treasure',
      sourceId: tid,
      name: tdef.activeName,
      cost: tdef.active.cost,
      reusable: !!tdef.active.reusable,
      desc: getTreasureActiveDescription(tdef, equippedTreasureLevels[tid].level, equippedTreasureLevels[tid].refine),
      shortTag: tdef.active.summary,
      artId: tdef.artId,
      treasureTier: tdef.tier,
      path: tdef.path,
      isMerit: tdef.isMerit,
    });
  }

  const chosenScrolls = new Set((save.deckScrolls || []).slice(0, MAX_SCROLLS));
  const loadout = { equippedTreasureIds, equippedTreasureLevels };
  for (const sid of chosenScrolls) {
    const sdef = SECRET_SCROLLS[sid];
    if (!sdef) continue;
    const guardian = getGuardianDetails(loadout, sid);
    deck.push({
      uid: `c_${cardSeq++}_scroll_${sid}`,
      category: sdef.category,
      sourceId: sid,
      name: sdef.name,
      cost: sdef.cost,
      reusable: !!sdef.reusable,
      desc: getFormationDetails(loadout, sid)?.desc ?? guardian?.desc ?? sdef.desc,
      shortTag: guardian?.shortTag ?? sdef.shortTag,
      artId: sdef.artId,
    });
  }

  const state: BattleState = {
    stageId: stage.id,
    scene: stage.scene,
    seed,
    rngState: seed >>> 0,
    round: 0,
    phase: 'player_planning',
    winner: null,
    units,
    playerSynergies,
    enemySynergies: [], // Stage enemies have no player formation bonuses.
    equippedTreasureIds,
    equippedTreasureLevels,
    resonance,
    spirit: BASE_SPIRIT,
    maxSpirit: BASE_SPIRIT,
    drawPile: deck,
    hand: [],
    exhaustPile: [],
    discardPile: [],
    sealedPile: [],
    pendingDraws: 0,
    tuckUsedThisRound: false,
    cardsPlayedThisRound: 0,
    reusablePlayedUidsThisRound: [],
    nextRoundSpiritPenalty: 0,
    nextSpiritBonus: 0,
    roundProcs: {},
    ccImmunityUsedUids: [],
    zhaoWealthStacks: 0,
    playerArray: null,
    enemyArray: null,
    playerGuardian: null,
    enemyGuardian: null,
    roundTriggerCounts: { counters: 0, reactions: 0, treasureProcs: 0, spiritRefunded: 0 },
    totalCardsPlayed: 0,
    totalExclusivesPlayed: 0,
    totalTreasuresActivated: 0,
    totalArraysDeployed: 0,
    totalGuardiansTriggered: 0,
    totalReactionsTriggered: 0,
    log: [],
  };

  shuffleDeterministic(state, state.drawPile);
  const events: BattleEvent[] = [];

  // Battle-start buffs: Passives, Treasures
  const pUnits = state.units.filter((u) => u.team === 'player');
  for (const u of pUnits) if (hasBond(playerSynergies, 'zixiao',u.deityId))
    addRage(u, BOND.zixiaoRage, events);
  for (const team of ['player','enemy'] as const) {
    const origin = livingHero(state,'yuanshi',false,team);
    if (origin) {
      const opening = hasGift(origin, 'yuanshi') ? 50 : 36;
      for (const u of units) if(u.team===team) addRage(u, opening, events);
    }
  }
  if (livingHero(state,'hongjun',true)) for (const u of pUnits) addRage(u,25,events);
  for (const u of units) {
    const def = DEITIES[u.deityId];
    if (def?.passive.key === 'tongtian_marks') u.swordWill = 1;
    if (def?.passive.key === 'pangu_bastion') {
      if (hasGift(u, 'pangu')) u.bastion = 2;
      addStatus(state, u, u.uid, { kind: 'shield', turns: 3, value: Math.round(u.maxHp * 0.45) }, events);
      if (hasGift(u, 'pangu')) {
        for (const ally of pUnits) if (ally !== u)
          addStatus(state, ally, u.uid, { kind: 'shield', turns: 2, value: Math.round(u.maxHp * .05) }, events);
      }
    }
  }
  const startShieldT = getTeamTreasurePassive(state, 'battle_start_shield');
  if (startShieldT) {
    for (const u of pUnits) addStatus(state, u, startShieldT.treasureId, { kind: 'shield', turns: 2, value: Math.round(u.maxHp * startShieldT.val) }, events);
    events.push({ type: 'treasure_passive', treasureId: startShieldT.treasureId, treasureName: startShieldT.name, label: `${startShieldT.name}开局护盾` });
  }
  const meritBlessT = getTeamTreasurePassive(state, 'merit_blessing');
  if (meritBlessT) {
    for (const u of pUnits) addStatus(state, u, meritBlessT.treasureId, { kind: 'def_up', turns: 2, value: meritBlessT.val }, events);
  }

  // Optional pre-battle enemy array on tough stages
  if (stage.enemyArrayId && SECRET_SCROLLS[stage.enemyArrayId]?.arraySpec) {
    const sdef = SECRET_SCROLLS[stage.enemyArrayId];
    const anchor = pickBestArrayAnchor(state, 'enemy', sdef.arraySpec!.preferredPath);
    if (anchor) {
      state.enemyArray = activeFormation(state, sdef.id, anchor);
      events.push({ type: 'array_deployed', array: { ...state.enemyArray } });
    }
  }

  beginRound(state, events);
  return { state, events };
}

function drawCards(state: BattleState, count: number, events: BattleEvent[]): CombatCardInstance[] {
  if (isForecast(state)) return [];
  const drawn: CombatCardInstance[] = [];
  for (let i = 0; i < count; i++) {
    if (state.hand.length >= HAND_LIMIT) break;
    if (state.drawPile.length === 0 && state.discardPile.length > 0) {
      // Only reshuffle eligible cards. A repeatable card already used now
      // waits in discard rather than blocking a slot until next round.
      for (const c of state.discardPile.splice(0)) {
        (state.reusablePlayedUidsThisRound.includes(c.uid) ? state.discardPile : state.drawPile).push(c);
      }
      shuffleDeterministic(state, state.drawPile);
    }
    if (state.drawPile.length === 0) break;
    const card = state.drawPile.pop()!;
    state.hand.push(card);
    drawn.push(card);
  }
  if (drawn.length > 0) events.push({ type: 'card_drawn', cards: drawn });
  return drawn;
}

function refreshPlannedActions(state: BattleState): void {
  for (const u of state.units.filter((x) => x.alive && x.team === 'player')) {
    if (u.exclusiveOverride) {
      u.plannedAction = 'exclusive';
    } else if (u.rage >= 100 && !getStatus(u, 'seal')) {
      u.plannedAction = 'ultimate';
    } else {
      u.plannedAction = 'basic';
    }
  }
}

function beginRound(state: BattleState, events: BattleEvent[]): void {
  state.round += 1;
  state.phase = 'player_planning';
  const spiritPen = state.nextRoundSpiritPenalty || 0;
  state.nextRoundSpiritPenalty = 0;
  const monoOpeningSpirit = state.round === 1 && state.resonance.pattern === '4-0-0' ? 1 : 0;
  state.spirit = Math.max(1, state.maxSpirit - spiritPen + (state.nextSpiritBonus ?? 0) + monoOpeningSpirit);
  state.nextSpiritBonus = 0;
  state.roundProcs = {};
  state.tuckUsedThisRound = false;
  state.cardsPlayedThisRound = 0;
  state.pendingDraws = 0;
  state.previousExclusivePath = undefined;
  state.reusablePlayedUidsThisRound = [];
  state.roundTriggerCounts = { counters: 0, reactions: 0, treasureProcs: 0, spiritRefunded: 0 };

  for (const u of state.units) {
    u.exclusiveOverride = null;
  }

  // Round-start passives, Arrays & Treasures
  const pAlive = state.units.filter((u) => u.alive && u.team === 'player');
  const eAlive = state.units.filter((u) => u.alive && u.team === 'enemy');
  // Set the new maximum before any slot-specific heal or percentage shield.
  for (const side of ['player','enemy'] as const) {
    const caster = livingHero(state,'hongjun',false,side);
    if (caster) {
      const opening = hasGift(caster,'hongjun') ? 2 : 0;
      setDao(state,caster,Math.min(DAO_LIMIT,(caster.daoStacks ?? opening)+1),events);
      if (caster.daoStacks === DAO_LIMIT) grantTeamRage(state,DAO_TEAM_RAGE,events,side);
    }
  }
  for (const u of state.units) {
    if (!u.alive) continue;
    const friendly=u.team==='player'?pAlive:eAlive;
    const opponents=u.team==='player'?eAlive:pAlive;
    const pkey = DEITIES[u.deityId]?.passive.key;
    if (pkey === 'tongtian_marks') {
      for (const foe of opponents)
        addStatus(state,foe,u.uid,{kind:'sword_mark',turns:4,value:1},events);
    } else if (pkey === 'xifang_lotus') {
      // Cover two different allies. Prefer the less protected one on an HP tie.
      const pair = [...friendly].sort((a,b) => a.hp/a.maxHp - b.hp/b.maxHp ||
        getShieldTotal(a)/a.maxHp - getShieldTotal(b)/b.maxHp || a.slot - b.slot).slice(0,2);
      for (const ally of pair) {
        const urgent = ally.hp*2 <= ally.maxHp;
        addStatus(state, ally, u.uid, {kind:'shield', turns:2, value:Math.round(getEffectiveAtk(state,u,true)*(urgent?2.2:1.5))}, events);
        addRage(ally,24,events,state);
        if (urgent) cleanseDebuffs(state,ally,1,u,events);
      }
    } else if (pkey === 'yuhuang_edict') {
      grantTeamRage(state, 7, events, u.team);
      const strongest = [...opponents].sort((a,b) => getEffectiveAtk(state,b)-getEffectiveAtk(state,a) || a.slot-b.slot)[0];
      if (strongest) addStatus(state, strongest, u.uid, {kind:'atk_down', turns:1, value:.20}, events);
    } else if (pkey === 'nuwa_nurture') {
      const contract=nurture(friendly,u,events);
      const core=contract?.core;
      if(core && u.awakened && getStatus(core,'heartlink')?.stacks===LINK.max
          && core.hp>=LINK.healthy*core.maxHp) {
        if (core.rage < 100) addRage(core,LINK.rage,events,state);
        bank(u, core, events);
        if(!contract.grew)
          emitStatus(core,events,'heartlink','灵契·归元',true,{kind:'relay',sourceUid:u.uid,level:LINK.max});
      }
      const lowest = [...friendly].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (lowest) {
        healUnit(state, u, lowest, mend(u,lowest.maxHp * 0.08), events);
        cleanseDebuffs(state, lowest, 1, u, events);
        grantCreation(lowest, 1, events);
      }
    } else if (pkey === 'ao_bing_scales') {
      const ally = friendly.find((a) => a !== u && getColIndex(a) === getColIndex(u)) ?? u;
      addStatus(state, ally, u.uid, { kind: 'shield', turns: 2, value: Math.round(u.maxHp * (hasGift(u,'ao_bing') ? .23 : .20)) }, events);
      bank(u, ally, events);
      addRage(ally,hasGift(u,'ao_bing') ? 14 : 12,events,state);
      if (hasGift(u,'ao_bing')) {
        const exposed = friendly.filter(a => a !== u && a !== ally)
          .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp || a.slot-b.slot)[0];
        if (exposed) addStatus(state,exposed,u.uid,
          {kind:'shield',turns:2,value:Math.round(u.maxHp*.06)},events);
      }
    } else if (pkey === 'wujing_calm') {
      cleanseDebuffs(state, u, 1, u, events);
      addStatus(state, u, u.uid, { kind: 'shield', turns: 2, value: Math.round(u.maxHp * 0.06) }, events);
      if (hasGift(u, 'sha_wujing')) {
        const lowest = friendly.filter(ally => ally !== u).sort((a,b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot)[0];
        if (lowest) {
          emitStatus(u, events, 'shield', AWAKENING_GIFTS.sha_wujing.name);
          addStatus(state, lowest, u.uid, { kind: 'shield', turns: 2, value: Math.round(getShieldTotal(u) * .39) }, events);
          bank(u, lowest, events);
        }
      }
    } else if (pkey === 'fuxi_bagua') {
      const anchor=getTeamArray(state,opposite(u.team))?.anchorUid;
      const foe = opponents.find(enemy => enemy.uid === anchor) ?? opponents[0];
      if (foe) addStatus(state, foe, u.uid, { kind: 'weak_spot', turns: 2, value: 0.24 }, events);
    }
  }

  // Treasure round-start passives (Ren Shen Branch regen, Huang Jin Rope periodic cleanse, Annihilation Mill strip, Jade Disc cycle!)
  const regenT = getTeamTreasurePassive(state, 'round_start_regen');
  if (regenT && state.round > 1) {
    for (const u of pAlive) healUnit(state, null, u, Math.round(u.maxHp * regenT.val), events, 'treasure');
  }
  const ropeT = getTeamTreasurePassive(state, 'debuff_cleanse_guard');
  if (ropeT && state.round > 1) {
    const afflicted = pAlive.find((u) => u.statuses.some((s) => isDebuff(s.kind)));
    if (afflicted) cleanseDebuffs(state, afflicted, 1, null, events);
  }
  const millT = getTeamTreasurePassive(state, 'chaos_domination');
  if (millT && state.round > 1) {
    for (const e of eAlive) {
      const sh = e.statuses.find((s) => s.kind === 'shield');
      if (sh && sh.value > 0) {
        const before = sh.value;
        const after = Math.max(0, Math.round(before * 0.8));
        const stripped = before - after;
        sh.value = after;
        if (stripped > 0 && sh.shares) {
          let left = stripped;
          const keep: Array<{ sourceId: string; amount: number; turns?:number }> = [];
          for (const slice of sh.shares) {
            const cut = Math.min(left, slice.amount);
            left -= cut;
            if (slice.amount > cut) keep.push({ ...slice, amount: slice.amount - cut });
          }
          sh.shares = keep;
        }
        if (sh.value <= 0) e.statuses = e.statuses.filter((s) => s !== sh);
        emitStatus(e, events, 'shield');
      }
      // Intents are declared immediately below. Draining an already charged
      // enemy here would keep every ultimate permanently below the threshold.
      if (e.rage < 100) suppress(state,e,10,events);
    }
  }
  const cycleT = getTeamTreasurePassive(state, 'primordial_cycle');
  if (cycleT && state.round > 1) {
    for (const u of pAlive) addRage(u, 5, events, state);
  }

  events.push({ type: 'round_start', round: state.round, spirit: state.spirit, maxSpirit: state.maxSpirit });

  // 1. Publicly declare all enemy intents BEFORE player draws/plays!
  declareEnemyIntents(state, events);

  // Keep every unplayed card in place and refill only the open slots.
  drawCards(state, state.round === 1 ? openingHandSize(state.drawPile.length) : HAND_LIMIT - state.hand.length, events);
  refreshPlannedActions(state);
}

// ==============================================================================
// CARD PLAY PREVIEW (For Slay-the-Spire-2 Upward Drag Highlight!)
// ==============================================================================

function pickAutoSwapPair(state: BattleState): [number, number] | null {
  const allies = state.units.filter((u) => u.alive && u.team === 'player');
  const foes = state.units.filter((u) => u.alive && u.team === 'enemy' && u.intent);
  if (!allies.length) return null;

  const teamCover = formationCover(allies);
  // A locked unit follows the move. Only a locked slot/row/column can be evaded.
  // Compare both participants so protecting a tank does not expose a fragile caster.
  const exposure = (u: BattleUnit, slot: number, protectedByCard: boolean) => {
    const role = DEITIES[u.deityId].role;
    const frontline = role === 'tank';
    let incoming = 0;
    for (const e of foes) {
      const intent = e.intent!;
      const follows = intent.lockType === 'lock_unit';
      if (!(follows ? intent.targetUids.includes(u.uid) : intent.targetSlots.includes(slot))) continue;
      const skill = intent.actionKind === 'ultimate' ? DEITIES[e.deityId].ultimate : DEITIES[e.deityId].basic;
      const cover = allies.some(a => a !== u && (a.slot === slot ? u.slot : a.slot) < 3);
      const spread = skill.target === 'all_enemies' ? teamCover : undefined;
      const row = slot >= 3 ? (cover ? REAR_DAMAGE : 1) * (spread?.rear ?? 1)
        : (frontline ? .72 : 1) * (spread?.front ?? 1);
      incoming += directAttack(e, e.atk * (1 + enemyAttackBonus(state.round)), intent.actionKind === 'basic') * rowStrike(e) * skill.power * row * 260 / (260 + u.def) / (intent.lockType==='scatter'?allies.length:1);
    }
    const projected = {...u};
    reposition(projected, slot);
    const shield = Math.min(projected.maxHp, getShieldTotal(u) + (protectedByCard ? SECRET_SCROLLS.art_shift_formation.artEffect!.value * projected.maxHp : 0));
    const risk = Math.max(0, incoming - shield) / Math.max(1, projected.hp);
    return risk + (risk >= 1 ? 1 : 0) + (slot < 3 && !frontline ? 0.32 : slot >= 3 && frontline ? 0.1 : 0);
  };
  let best = -Infinity;
  let pair: [number, number] | null = null;
  for (const a of allies) {
    const before = exposure(a, a.slot, false);
    for (let slot = 0; slot < 6; slot++) {
      if (slot === a.slot) continue;
      const b = allies.find((u) => u.slot === slot);
      if (b && b.slot < a.slot) continue;
      let safety = before - exposure(a, slot, true);
      if (b) safety += exposure(b, slot, false) - exposure(b, a.slot, true) + 0.025;
      if (a.slot % 3 === slot % 3) safety += 0.01;
      if (safety > best) {
        best = safety;
        pair = [a.slot, slot];
      }
    }
  }
  return pair;
}

function alchemyRefund(state: BattleState, card: CombatCardInstance) {
  return card.cost > 0 && (card.category === 'art' || card.category === 'treasure') &&
    !state.roundProcs?.alchemy && livingHero(state, 'laojun', true);
}

// Complete at most one pair per round. The order determines its effect.
function alchemyPair(state: BattleState, card: CombatCardInstance) {
  if ((card.category !== 'art' && card.category !== 'treasure') ||
      state.roundProcs?.elixir || !livingHero(state,'laojun')) return;
  if (card.category === 'treasure' && state.roundProcs?.brew_art) return '丹成·全队净化1';
  if (card.category === 'art' && state.roundProcs?.brew_treasure) return '丹成·全队回怒12';
}

function investiture(state: BattleState) {
  return !state.roundProcs?.investiture && livingHero(state, 'jiang_ziya', true);
}

export function earnsDuoRefund(state: BattleState, card: CombatCardInstance) {
  const first = state.previousExclusivePath;
  if (!first || card.category !== 'deity' || state.roundProcs?.duoRefund) return false;
  const {pattern, primaryPath, secondaryPath} = state.resonance;
  switch (pattern) {
    case '4-0-0': return first === primaryPath && card.path === primaryPath;
    case '3-1-0': return first === primaryPath && card.path === secondaryPath;
    case '2-2-0': return (first === primaryPath && card.path === secondaryPath) ||
      (first === secondaryPath && card.path === primaryPath);
    default: return false;
  }
}

function helpsAllies(effect: TreasureActiveEffect): boolean {
  return !!(effect.healMaxHpRatio || effect.shieldMaxHpRatio || effect.cleanseCount ||
    effect.rageGrant || effect.allyStatuses?.length);
}

export function previewCardPlay(state: BattleState, cardUid: string): CardPlayPreview {
  const card = state.hand.find((c) => c.uid === cardUid);
  if (!card) {
    return { playable: false, reason: '手牌不存在', cardUid, beneficiaryUids: [], targetUids: [], summaryText: '' };
  }
  if (state.phase !== 'player_planning') {
    return { playable: false, reason: '演武进行中', cardUid, beneficiaryUids: [], targetUids: [], summaryText: '' };
  }
  if (state.cardsPlayedThisRound >= PLAYS_PER_ROUND) {
    return { playable: false, reason: `本轮已出 ${PLAYS_PER_ROUND} 张，请开始演武`, cardUid, beneficiaryUids: [], targetUids: [], summaryText: card.desc };
  }
  if (card.cost > state.spirit) {
    return { playable: false, reason: `灵力不足（需${card.cost}，当前${state.spirit}）`, cardUid, beneficiaryUids: [], targetUids: [], summaryText: card.desc };
  }
  if (card.reusable && state.reusablePlayedUidsThisRound.includes(card.uid)) {
    return { playable: false, reason: '本轮已打出过此循环牌，下轮可再用', cardUid, beneficiaryUids: [], targetUids: [], summaryText: '下轮可再施放' };
  }

  const pAlive = state.units.filter((u) => u.alive && u.team === 'player');
  const eAlive = state.units.filter((u) => u.alive && u.team === 'enemy');

  if (card.category === 'deity') {
    const owner = state.units.find((u) => u.uid === card.ownerDeityUid);
    if (!owner || !owner.alive || card.sealed) {
      if (owner?.thunderFallen || !recoveryFactor(state.round))
        return { playable:false,reason:'本场无法复活',cardUid,beneficiaryUids:[],targetUids:[],summaryText:'已封存' };
      return { playable: false, reason: '神将已离场，专属牌已封存（复活后解封）', cardUid, beneficiaryUids: [], targetUids: [], summaryText: '复活后解封' };
    }
    if (owner.exclusiveOverride) {
      return { playable: false, reason: '该神将本轮已安排专属技（每将每轮限1张）', cardUid, beneficiaryUids: [owner.uid], targetUids: [], summaryText: '每名神将每轮仅1个专属槽' };
    }
    const def = DEITIES[owner.deityId]!;
    const fromKind: 'basic' | 'ultimate' = owner.plannedAction === 'ultimate' ? 'ultimate' : 'basic';
    const fromName = fromKind === 'ultimate' ? def.ultimate.name : def.basic.name;
    // Highlight the possible pool for random-target skills without sampling combat RNG.
    const targets = def.exclusive.skill.target === 'random_enemies' ? eAlive : resolveSkillTargets(state, owner, def.exclusive.skill);
    const isAllySkill = def.exclusive.skill.target === 'all_allies' || def.exclusive.skill.target === 'lowest_ally' || def.exclusive.skill.target === 'ally_single' || def.exclusive.skill.target === 'self';
    const control = getStatus(owner, 'stun') ? '眩晕' : getStatus(owner, 'seal') ? '封法' : '';
    const blessed = investiture(state);
    const rescue = owner.deityId === 'zhao_gongming' && wealthRecipient(state, blessed ? owner : undefined);
    const returning = (owner.deityId === 'nuwa' || owner.deityId === 'guanyin')
      && recoveryFactor(state.round) ? state.units.filter(canRevive).slice(0, 1) : [];
    const hint = rescue ? ` · 耗2财气护${DEITIES[rescue.deityId].name}` :
      returning.length ? ` · 复活${returning.length}人` :
      owner.deityId === 'sun_wukong' && owner.passiveUsed ? ' · 分身袭全场' :
      owner.deityId === 'hongjun' && owner.daoStacks === DAO_LIMIT ? ' · 必中穿盾真伤' :
      owner.deityId === 'nuwa' ? ' · 全队造化+1' :
      hasGift(owner, 'pangu') && state.equippedTreasureIds.includes('kaiti_axe') && getShieldTotal(owner)
        ? ' · 耗盾开天' : '';
    const ccWarn = !control ? '' : livingHero(state, 'tang_sanzang') ? ` · ${control}中，唐僧每轮可解控1人` :
      ` · ${control}中，未解控将取消本轮专属`;
    const enemyDebuffs = isAllySkill && (def.exclusive.skill.statuses?.some((s) => !s.onSelf) || !!def.exclusive.skill.rageDrain);
    return {
      playable: true,
      cardUid,
      beneficiaryUids: isAllySkill ? [...targets, ...returning].map((u) => u.uid) :
        def.exclusive.skill.allyTarget === 'all' ? pAlive.map(u=>u.uid) :
        rescue && owner !== rescue ? [owner.uid, rescue.uid] : [owner.uid],
      targetUids: isAllySkill ? (enemyDebuffs ? eAlive.map((u) => u.uid) : []) : targets.map((u) => u.uid),
      overrideInfo: {
        uid: owner.uid,
        deityName: def.name,
        fromKind,
        fromName,
        toName: def.exclusive.skill.name,
        keepsRage: blessed ? 100 : owner.rage,
      },
      summaryText: `覆盖${def.name}本轮【${fromKind === 'ultimate' ? '绝技' : '普攻'}·${fromName}】→【${def.exclusive.skill.name}】` +
        (blessed ? '（点将·回满怒气，获得不屈）' : `（保留${owner.rage}怒）`) +
        (earnsDuoRefund(state, card) ? ' · 共鸣回灵1点' : '') + hint +
        (def.exclusive.skill.power && getStatus(owner,'reserve') && fullContract(state, owner) ? ' · 满契穿盾' : '') + ccWarn,
    };
  }

  const pair = alchemyPair(state, card);
  const rebate = (alchemyRefund(state, card) ? ' · 九转还丹回灵1点' : '') + (pair ? ' · ' + pair : '');
  if (card.category === 'treasure') {
    const tdef = TREASURES[card.sourceId];
    if (!tdef) return { playable: false, reason: '灵宝数据缺失', cardUid, beneficiaryUids: [], targetUids: [], summaryText: '' };
    const isAlly = tdef.active.target === 'all_allies' || tdef.active.target === 'lowest_ally' || tdef.active.target === 'self' || tdef.active.target === 'ally_single';
    const dummyActor = pAlive[0] || state.units[0];
    const tList = isAlly
      ? (tdef.active.target === 'lowest_ally' && pAlive.length ? [[...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]] : pAlive)
      : (dummyActor && tdef.active.target !== 'random_enemies'
        ? resolveSkillTargets(state, dummyActor, tdef.active)
        : eAlive);
    const enemyTargets = isAlly
      ? (tdef.active.statuses?.some((s) => !s.onSelf) ? eAlive.map((u) => u.uid) : [])
      : tList.map((u) => u.uid);
    return {
      playable: true,
      cardUid,
      beneficiaryUids: isAlly ? tList.map(u => u.uid) : helpsAllies(tdef.active) ? pAlive.map(u => u.uid) : [],
      targetUids: enemyTargets,
      summaryText: `显形【${tdef.name}】宝术（消耗后被动仍整场有效）` + rebate,
    };
  }

  const sdef = SECRET_SCROLLS[card.sourceId];
  if (!sdef) return { playable: false, reason: '秘卷数据缺失', cardUid, beneficiaryUids: [], targetUids: [], summaryText: '' };

  if (card.category === 'array' && sdef.arraySpec) {
    const anchor = pickBestArrayAnchor(state, 'player', sdef.arraySpec.preferredPath);
    if (!anchor) return { playable: false, reason: '无存活阵眼', cardUid, beneficiaryUids: [], targetUids: [], summaryText: '' };
    const replaceHint = state.playerArray ? `（和平替换【${state.playerArray.name}】，无反噬）` : '';
    return {
      playable: true,
      cardUid,
      beneficiaryUids: pAlive.map((u) => u.uid),
      targetUids: [],
      anchorUid: anchor.uid,
      summaryText: `绑定阵眼【${DEITIES[anchor.deityId]?.name}】展开${sdef.name}${replaceHint}`,
    };
  }

  if (card.category === 'guardian' && sdef.guardianSpec) {
    if (state.playerGuardian && !state.playerGuardian.triggered) {
      return {
        playable: false,
        reason: `已伏置护法【${state.playerGuardian.name}】，待其触发后再伏置新护法`,
        cardUid,
        beneficiaryUids: [],
        targetUids: [],
        summaryText: sdef.guardianSpec.triggerDesc,
      };
    }
    return {
      playable: true,
      cardUid,
      beneficiaryUids: pAlive.map((u) => u.uid),
      targetUids: [],
      summaryText: `伏置护法：${sdef.guardianSpec.triggerDesc}`,
    };
  }

  // Universal Art
  const eff = sdef.artEffect;
  if (eff?.kind === 'swap_protect') {
    const pair = pickAutoSwapPair(state);
    const affected = pair ? pAlive.filter((u) => u.slot === pair[0] || u.slot === pair[1]).map((u) => u.uid) : [];
    let moveText = '自动护盾调整站位';
    if (pair) {
      const uA = pAlive.find((u) => u.slot === pair[0]);
      const uB = pAlive.find((u) => u.slot === pair[1]);
      const slotA = slotNames.deity[pair[0]] ?? '前左';
      const slotB = slotNames.deity[pair[1]] ?? '后左';
      moveText = uA && uB
        ? `换位并获护盾：${DEITIES[uA.deityId]?.name}(${slotA}) ⇄ ${DEITIES[uB.deityId]?.name}(${slotB})`
        : uA
          ? `移位并获护盾：${DEITIES[uA.deityId]?.name}(${slotA}) → ${slotB}空位`
          : `换位并获护盾：${slotA} ⇄ ${slotB}`;
    }
    return {
      playable: true,
      cardUid,
      beneficiaryUids: affected,
      targetUids: [],
      swapPair: pair || undefined,
      summaryText: moveText + rebate,
    };
  }
  if (eff?.kind === 'break_array_strike' || eff?.kind === 'weaken_curse') {
    const primaryTarget = pAlive[0] ? pickPrimaryEnemyTarget(state, pAlive[0], 'any_enemy', true) : eAlive[0];
    const targets = eff.kind === 'weaken_curse'
      ? eAlive
      : (state.enemyArray ? [state.units.find((u) => u.uid === state.enemyArray!.anchorUid) || primaryTarget].filter((u): u is BattleUnit => !!u) : (primaryTarget ? [primaryTarget] : []));
    return {
      playable: true,
      cardUid,
      beneficiaryUids: [],
      targetUids: targets.map((u) => u.uid),
      summaryText: (eff.kind === 'break_array_strike' && state.enemyArray ? `破除敌阵【${state.enemyArray.name}】并触发反噬！` : sdef.shortTag) + rebate,
    };
  }
  if (eff?.kind === 'focus_buff') {
    const byAttack = [...pAlive].sort((a,b)=>b.atk-a.atk||a.slot-b.slot);
    const topDps = byAttack.find(u=> {
      const d=DEITIES[u.deityId];
      return d.basic.power>0 || d.ultimate.power>0 || d.exclusive.skill.power>0;
    }) ?? byAttack[0];
    return { playable: true, cardUid, beneficiaryUids: topDps ? [topDps.uid] : [], targetUids: [], summaryText: (topDps ? `加持【${DEITIES[topDps.deityId]?.name}】高暴增攻` : sdef.shortTag) + rebate };
  }
  return { playable: true, cardUid, beneficiaryUids: pAlive.map((u) => u.uid), targetUids: [], summaryText: sdef.shortTag + rebate };
}

// ==============================================================================
// PLAY CARD & TACTICAL TUCK (置底换牌)
// ==============================================================================

export function tuckCard(state: BattleState, cardUid: string): { ok: boolean; reason?: string; events: BattleEvent[] } {
  const events: BattleEvent[] = [];
  if (state.phase !== 'player_planning') return { ok: false, reason: '非出牌阶段', events };
  if (state.tuckUsedThisRound) return { ok: false, reason: '本轮置底换牌已使用（每轮限1次）', events };
  const idx = state.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return { ok: false, reason: '手牌不存在', events };
  if (drawableCount(state) === 0) {
    return { ok: false, reason: '本轮没有可换入的牌', events };
  }
  const [card] = state.hand.splice(idx, 1);
  // Draw from the eligible pool first, so the exchange cannot return itself.
  drawCards(state, 1, events);
  state.drawPile.unshift(card);
  state.tuckUsedThisRound = true;
  return { ok: true, events };
}

function meanStat(units: BattleUnit[], key: 'crit' | 'critDmg') {
  return units.reduce((sum, u) => sum + u[key], 0) / Math.max(1, units.length);
}

export function playCard(state: BattleState, cardUid: string): { ok: boolean; reason?: string; events: BattleEvent[] } {
  const events: BattleEvent[] = isForecast(state) ? forecastEvents : [];
  const preview = previewCardPlay(state, cardUid);
  if (!preview.playable) {
    return { ok: false, reason: preview.reason || '当前无法打出', events };
  }
  const idx = state.hand.findIndex((c) => c.uid === cardUid);
  const [card] = state.hand.splice(idx, 1);
  state.spirit -= card.cost;
  // Refund after payment. A rejected play or a tuck never breaks the chain.
  if (earnsDuoRefund(state, card) && takeProc(state, 'duoRefund')) state.spirit++;
  state.previousExclusivePath = card.category === 'deity' ? card.path : undefined;
  state.cardsPlayedThisRound += 1;
  state.totalCardsPlayed += 1;

  // Drawing two after releasing a single slot queues the remainder until
  // another play makes space. Queued draws expire at the next full refill.
  const consumed = !card.reusable;
  if (consumed) {
    state.exhaustPile.push(card);
  } else {
    state.reusablePlayedUidsThisRound.push(card.uid);
  }
  const finishCard = (): void => {
    if (!consumed) state.discardPile.push(card);
    if (state.pendingDraws && !isForecast(state)) {
      const count = Math.min(state.pendingDraws, drawableCount(state));
      const drawn = drawCards(state, count, events).length;
      state.pendingDraws = state.cardsPlayedThisRound < PLAYS_PER_ROUND ? count - drawn : 0;
    }
  };

  // Three paths (111 or 211) and Chaos Bell share the first-card refund.
  if (state.roundTriggerCounts.spiritRefunded < 1) {
    const triRefund = state.round === 1 && card.cost > 0 && !!state.resonance.triSynergyBonus?.firstCardSpiritRefund;
    const bellT = card.cost >= 2 ? getTeamTreasurePassive(state, 'first_card_refund') : null;
    if (triRefund || bellT) {
      state.spirit += 1;
      state.roundTriggerCounts.spiritRefunded += 1;
      if (bellT) {
        events.push({ type: 'treasure_passive', treasureId: bellT.treasureId, treasureName: bellT.name, label: '首牌回灵+1' });
      }
    }
  }

  const played: Extract<BattleEvent, {type: 'card_played'}> = {
    type: 'card_played', card, spiritLeft: state.spirit, consumed, summary: preview.summaryText,
  };
  if (card.category==='art') played.artTargets=[...preview.targetUids,...preview.beneficiaryUids];
  events.push(played);
  if(card.cost>=2 && getTeamTreasurePassive(state,'first_card_refund') && takeProc(state,'bell:ward')){
    grantTeamRage(state,20,events);
    for(const ally of state.units)if(ally.alive&&ally.team==='player')
      addStatus(state,ally,'chaos_bell',{kind:'shield',turns:1,value:ally.maxHp*.12},events);
  }

  const pAlive = state.units.filter((u) => u.alive && u.team === 'player');
  const eAlive = state.units.filter((u) => u.alive && u.team === 'enemy');
  const teamAvgAtk = pAlive.length ? Math.round(pAlive.reduce((s, u) => s + getEffectiveAtk(state, u), 0) / pAlive.length) : 200;
  const laojunBoost = (card.category === 'art' || card.category === 'treasure') &&
    pAlive.some((u) => u.deityId === 'laojun') && takeProc(state, 'laojun') ? 1.2 : 1;
  const alchemist = alchemyRefund(state, card);
  if (alchemist && takeProc(state, 'alchemy')) {
    state.spirit += 1;
    played.spiritLeft = state.spirit;
    emitStatus(alchemist, events, 'regen', AWAKENING_GIFTS.laojun.name + '·回灵1点');
  }
  if (card.category === 'art' || card.category === 'treasure') {
    const brewer = livingHero(state,'laojun');
    if (brewer) {
      const pair = alchemyPair(state, card);
      takeProc(state, 'brew_' + card.category);
      if (pair && takeProc(state, 'elixir')) {
        emitStatus(brewer, events, 'regen', pair);
        if (card.category === 'art') grantTeamRage(state, 12, events);
        else for (const ally of pAlive) cleanseDebuffs(state, ally, 1, brewer, events);
        for (const ally of pAlive) {
          addStatus(state, ally, brewer.uid, { kind: 'atk_up', turns: 2, value: .12 }, events);
          bank(brewer, ally, events);
        }
      }
    }
  }
  // A treasure belongs to the whole formation. It must not borrow the first deity's element,
  // personal passives, damage report, or even get that deity killed by a counter-attack.
  const cardStrike = {
    origin: card.category,
    path: card.path,
    crit: meanStat(pAlive, 'crit'),
    critDmg: meanStat(pAlive, 'critDmg'),
  };

  // Zhuxian Sword Map passive (sword_intent_stack): card plays stack Sword Mark on primary enemy!
  const swordMapT = getTeamTreasurePassive(state, 'sword_intent_stack');
  if (swordMapT && eAlive.length > 0 && takeProc(state,'relic:'+swordMapT.treasureId,6)) {
    const primaryFoe = pAlive[0] ? pickPrimaryEnemyTarget(state, pAlive[0], 'any_enemy', true) : eAlive[0];
    if (primaryFoe) {
      state.roundTriggerCounts.treasureProcs += 1;
      addStatus(state, primaryFoe, 'treasure', { kind: 'sword_mark', turns: 3, value: 1, stacks: 1 }, events);
    }
  }

  // 1. DEITY EXCLUSIVE CARD -> Arms unit's Exclusive Override for this round's Arena phase!
  if (card.category === 'deity') {
    const owner = state.units.find((u) => u.uid === card.ownerDeityUid)!;
    const def = DEITIES[owner.deityId]!;
    const overrodeKind: 'basic' | 'ultimate' = owner.plannedAction === 'ultimate' ? 'ultimate' : 'basic';
    owner.exclusiveOverride = def.exclusive;
    owner.plannedAction = 'exclusive';
    state.totalExclusivesPlayed += 1;
    const blessed = investiture(state);
    events.push({
      type: 'exclusive_armed',
      uid: owner.uid,
      deityId: owner.deityId,
      cardName: def.exclusive.skill.name,
      overrodeKind,
      keepsRage: blessed ? 100 : owner.rage,
    });
    if (blessed && takeProc(state, 'investiture')) {
      emitStatus(owner, events, 'undying', AWAKENING_GIFTS.jiang_ziya.name);
      addRage(owner, 100, events, state);
      addStatus(state, owner, blessed.uid, { kind: 'undying', turns: 2, value: 1 }, events);
    }
    // Help the lowest-HP ally when an exclusive is armed.
    const marshal=livingHero(state,'jiang_ziya');
    if (marshal) {
      if(takeProc(state,'banner'))bank(marshal,owner,events);
      const lowest = [...pAlive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (lowest) addRage(lowest, 5, events, state);
    }
    refreshPlannedActions(state);
    finishCard();
    return { ok: true, events };
  }

  // 2. TREASURE ACTIVE CARD -> Immediate mythic relic manifestation!
  if (card.category === 'treasure') {
    const tdef = TREASURES[card.sourceId]!;
    const eff = tdef.active;
    state.totalTreasuresActivated += 1;
    const isAlly = eff.target === 'all_allies' || eff.target === 'lowest_ally' || eff.target === 'self' || eff.target === 'ally_single';
    const targetUids = isAlly ? preview.beneficiaryUids : preview.targetUids;
    const targets = targetUids.map((uid) => state.units.find((u) => u.uid === uid && u.alive))
      .filter((u): u is BattleUnit => !!u);

    events.push({
      type: 'treasure_cast',
      treasureId: tdef.id,
      treasureName: tdef.name,
      tier: tdef.tier,
      path: tdef.path,
      isMerit: tdef.isMerit,
      targetUids,
      vfx: eff.vfx,
      summary: eff.summary,
    });

    if (eff.spiritGain) state.spirit = Math.min(state.maxSpirit + 3, state.spirit + eff.spiritGain);
    played.spiritLeft = state.spirit;
    if (eff.drawCards) state.pendingDraws += eff.drawCards;

    const lvInfo = state.equippedTreasureLevels[tdef.id] || { level: 1, refine: 1 };
    const lvMult = getTreasureActiveMultiplier(lvInfo.level, lvInfo.refine) * laojunBoost;

    if (!isAlly) {
      const cover = eff.target === 'all_enemies' ? formationCover(targets) : undefined;
      for (let ti = 0; ti < targets.length; ti++) {
        const tg = targets[ti];
        if (eff.power && eff.power > 0) {
          const hits = eff.hits ?? 1;
          const dmgPerHit = Math.round((teamAvgAtk * eff.power * lvMult) / hits);
          for (let h = 0; h < hits; h++) {
            if (!tg.alive) break;
            applyDamage(state, null, tg, dmgPerHit, {
              card: cardStrike, element: eff.element,
              cover, isAoE: eff.target === 'all_enemies' || eff.target === 'enemy_col' || eff.target === 'enemy_row',
              ignoreShield: eff.ignoreShield,
              shieldBreakerMult: eff.breakArray ? 1.7 : 1.1,
            }, events);
          }
        }
        if (tg.alive) {
          if (eff.dispelCount) dispelBuffs(tg, eff.dispelCount, events);
          if (eff.rageDrain) suppress(state,tg,eff.rageDrain,events);
          if (eff.statuses) {
            for (const st of eff.statuses) {
              if (st.onSelf) continue;
              if (st.primaryOnly && ti > 0) continue;
              if (nextRand(state) < (st.chance ?? 1)) addStatus(state, tg, card.sourceId, st, events);
            }
          }
        }
      }
      if (eff.breakArray && state.enemyArray) {
        triggerArrayBacklash(state, state.enemyArray, `灵宝【${tdef.name}】破阵`, events);
      }
    } else if (eff.statuses?.some((s) => !s.onSelf)) {
      for (const tg of eAlive) {
        if (!tg.alive) continue;
        for (const st of eff.statuses) {
          if (st.onSelf) continue;
          if (nextRand(state) < (st.chance ?? 1)) addStatus(state, tg, card.sourceId, st, events);
        }
      }
    }

    if (helpsAllies(eff)) {
      const allyTargets = isAlly && targets.length ? targets : pAlive;
      for (const ally of allyTargets) {
        if (eff.healMaxHpRatio) healUnit(state, null, ally, Math.round(ally.maxHp * eff.healMaxHpRatio * lvMult), events, 'treasure');
        if (eff.shieldMaxHpRatio) addStatus(state, ally, card.sourceId, { kind: 'shield', turns: 2, value: Math.round(ally.maxHp * eff.shieldMaxHpRatio * lvMult) }, events);
        if (eff.cleanseCount) cleanseDebuffs(state, ally, eff.cleanseCount, null, events);
        if (eff.rageGrant) addRage(ally, eff.rageGrant, events, state);
        if (eff.allyStatuses) {
          for (const st of eff.allyStatuses) addStatus(state, ally, card.sourceId, st, events);
        }
      }
    }
    finishCard();
    checkWinner(state, events);
    refreshPlannedActions(state);
    return { ok: true, events };
  }

  // 3. ARRAY CARD -> Binds Anchor Deity (Move-safe, peaceful replace if already active!)
  const sdef = SECRET_SCROLLS[card.sourceId]!;
  if (card.category === 'array' && sdef.arraySpec) {
    const anchor = state.units.find((u) => u.uid === preview.anchorUid && u.alive) || pickBestArrayAnchor(state, 'player', sdef.arraySpec.preferredPath);
    if (anchor) deployPlayerArray(state, sdef.id, anchor, events);
    finishCard();
    return { ok: true, events };
  }

  // 4. GUARDIAN CARD -> Sets armed reactive counter on the Guardian Altar!
  if (card.category === 'guardian' && sdef.guardianSpec) {
    const info = getGuardianDetails(state, sdef.id)!;
    const g: ActiveGuardianState = {
      scrollId: sdef.id,
      name: sdef.name,
      team: 'player',
      trigger: sdef.guardianSpec.trigger,
      effectKey: sdef.guardianSpec.effectKey,
      triggerDesc: info.triggerDesc,
      effectDesc: info.effectDesc,
      bossFallbackDesc: info.bossFallbackDesc,
      triggered: false,
    };
    state.playerGuardian = g;
    events.push({ type: 'guardian_set', guardian: { ...g } });
    finishCard();
    return { ok: true, events };
  }

  // 5. UNIVERSAL ART CARD
  const eff = sdef.artEffect;
  if (eff) {
    switch (eff.kind) {
      case 'spirit_draw':
        state.spirit = Math.min(state.maxSpirit + 3, state.spirit + eff.value);
        played.spiritGain=state.spirit-played.spiritLeft;
        played.spiritLeft = state.spirit;
        state.pendingDraws += eff.secondaryValue ?? 1;
        break;
      case 'swap_protect': {
        const pair = preview.swapPair || pickAutoSwapPair(state);
        if (pair) {
          const [sA, sB] = pair;
          const uA = pAlive.find((u) => u.slot === sA);
          // A fallen ally still needs a free slot if revived after this move.
          const uB = state.units.find((u) => u.team === 'player' && u.slot === sB);
          if (uA) {
            reposition(uA, sB);
            if (uB) reposition(uB, sA);
            events.push({ type: 'reposition', uidA: uA.uid, slotA: sB, uidB: uB?.uid, slotB: sA, reason: '移形换影' });
            addStatus(state, uA, card.sourceId, { kind: 'shield', turns: 2, value: Math.round(uA.maxHp * eff.value * laojunBoost) }, events);
            if (uB?.alive) addStatus(state, uB, card.sourceId, { kind: 'shield', turns: 2, value: Math.round(uB.maxHp * eff.value * laojunBoost) }, events);
          }
        }
        break;
      }
      case 'team_lifesteal':
        for (const u of pAlive) {
          addStatus(state, u, card.sourceId, { kind: 'lifesteal', turns: 2, value: eff.value }, events);
        }
        break;
      case 'heal_cleanse': {
        for (const u of pAlive) {
          healUnit(state, null, u, Math.round(u.maxHp * eff.value * laojunBoost), events, card.sourceId);
          cleanseDebuffs(state, u, Infinity, null, events);
        }
        break;
      }
      case 'break_array_strike': {
        const tg = eAlive.find(u => u.uid === preview.targetUids[0]);
        played.artTargets=tg?[tg.uid]:[];
        if (tg) {
          applyDamage(state, null, tg, Math.round(teamAvgAtk * eff.value * laojunBoost), {
            card: cardStrike, element: 'metal',
            ignoreShield: true,
          }, events);
        }
        if (state.enemyArray) {
          triggerArrayBacklash(state, state.enemyArray, '【破阵玄光锥】击碎阵眼', events);
        }
        break;
      }
      case 'rage_surge':
        for (const u of pAlive) {
          addRage(u, Math.round(eff.value * laojunBoost), events, state);
          addStatus(state, u, card.sourceId, { kind: 'atk_up', turns: 2, value: eff.secondaryValue! }, events);
        }
        break;
      case 'weaken_curse':
        for (const e of eAlive) {
          addStatus(state, e, card.sourceId, { kind: 'atk_down', turns: 2, value: eff.value }, events);
          addStatus(state, e, card.sourceId, { kind: 'def_down', turns: 2, value: eff.secondaryValue! }, events);
        }
        break;
      case 'focus_buff': {
        const top = pAlive.find(u => u.uid === preview.beneficiaryUids[0]);
        if (top) {
          addStatus(state, top, card.sourceId, { kind: 'crit_up', turns: 2, value: eff.value }, events);
          addStatus(state, top, card.sourceId, { kind: 'atk_up', turns: 2, value: eff.secondaryValue! }, events);
        }
        break;
      }
    }
  }

  finishCard();
  checkWinner(state, events);
  refreshPlannedActions(state);
  return { ok: true, events };
}

// ==============================================================================
// AUTOMATIC ARENA EXECUTION PHASE (开阵演武: Player Auto -> Enemy Auto -> Round End)
// ==============================================================================

function fullContract(state: BattleState, actor: BattleUnit) {
  const bond = getStatus(actor, 'heartlink');
  if (bond?.stacks === LINK.max && actor.team === 'player' && livingHero(state, 'nuwa', true)?.uid === bond.sourceId) return bond;
}

function executeUnitAction(state: BattleState, actor: BattleUnit, events: BattleEvent[]): void {
  if (!actor.alive || state.winner) return;
  const def = DEITIES[actor.deityId];
  if (!def) return;

  // Seal can expire without obstructing a basic action. Preserve the rescue
  // for the first teammate who would actually miss their intended move.
  const needsRescue = getStatus(actor, 'stun') || (getStatus(actor, 'seal') &&
    (actor.exclusiveOverride || actor.rage >= 100 && (actor.team==='player'||actor.intent?.actionKind==='ultimate')));
  const monk = needsRescue && livingHero(state,'tang_sanzang',false,actor.team);
  if (monk && teamProc(state,actor.team,'tang_sanzang')) {
    actor.statuses = actor.statuses.filter(s => s.kind !== 'stun' && s.kind !== 'seal');
    creditControl(monk);
    emitStatus(actor, events, 'regen', DEITIES.tang_sanzang.passive.name + '·解控');
    bank(monk,actor,events);
  }

  // Check Stun (cancels action cleanly; never silently substitutes another action!)
  if (getStatus(actor, 'stun')) {
    events.push({ type: 'action_cancelled', uid: actor.uid, reason: '眩晕束缚', wasExclusive: !!actor.exclusiveOverride });
    actor.exclusiveOverride = null;
    return;
  }

  let skill: SkillSpec;
  let skillKind: 'basic' | 'ultimate' | 'exclusive';

  if (actor.team === 'player') {
    if (actor.exclusiveOverride) {
      if (getStatus(actor, 'seal')) {
        events.push({ type: 'action_cancelled', uid: actor.uid, reason: '封法打断', wasExclusive: true });
        actor.exclusiveOverride = null;
        return;
      }
      skill = actor.exclusiveOverride.skill;
      skillKind = 'exclusive';
      actor.exclusiveCasts += 1;
      actor.exclusiveOverride = null;
      // NOTE: Exclusive preserves existing rage and does NOT grant basic rage gain!
    } else if (actor.rage >= 100 && !getStatus(actor, 'seal')) {
      skill = def.ultimate;
      skillKind = 'ultimate';
      addRage(actor, -100, events);
    } else {
      skill = def.basic;
      skillKind = 'basic';
    }
  } else {
    // Enemy follows pre-declared intent (cannot peek at player cards!)
    const wantsUlt = actor.intent?.actionKind === 'ultimate';
    if (wantsUlt && actor.rage >= 100 && !getStatus(actor, 'seal')) {
      skill = def.ultimate;
      skillKind = 'ultimate';
      addRage(actor, -100, events);
    } else {
      // A later hit may refill rage. Only signal an interruption at commitment.
      if(wantsUlt && actor.rage<100)
        emitStatus(actor,events,'seal','绝技受阻',false,{kind:'interrupt',sourceUid:actor.uid,level:1});
      skill = def.basic;
      skillKind = 'basic';
    }
  }

  // Resolve targets (ONLY honor locked slot/col/unit when actionKind matches pre-declared intent AND front-row protection holds!)
  let targets: BattleUnit[];
  if (
    actor.team === 'enemy' &&
    actor.intent &&
    skillKind === actor.intent.actionKind &&
    skill.target !== 'all_allies' &&
    skill.target !== 'lowest_ally' &&
    skill.target !== 'ally_single' &&
    skill.target !== 'self'
  ) {
    const pAlive = state.units.filter((u) => u.alive && u.team === 'player');
    const pFrontAlive = pAlive.filter((u) => isFrontRow(u));
    if (actor.intent.lockType === 'lock_col') {
      const col = actor.intent.targetSlots[0] % 3;
      const inCol = pAlive.filter((u) => getColIndex(u) === col);
      targets = inCol.length > 0 ? inCol : resolveSkillTargets(state, actor, skill);
    } else if (actor.intent.lockType === 'lock_row') {
      targets = pFrontAlive.length ? pFrontAlive : pAlive;
    } else if (actor.intent.lockType === 'lock_slot') {
      const slot = actor.intent.targetSlots[0];
      const atSlot = pAlive.find((u) => u.slot === slot);
      targets = atSlot ? [atSlot] : resolveSkillTargets(state, actor, skill);
    } else if (actor.intent.lockType === 'lock_unit' && actor.intent.targetUids.length > 0) {
      const locked = pAlive.find((u) => u.uid === actor.intent!.targetUids[0]);
      // Respect player Taunt & Front-Row Protection for non-piercing front attacks!
      const taunter = !skill.pierceFront ? pAlive.find((u) => getStatus(u, 'taunt')) : null;
      const frontBlocked = !skill.pierceFront && skill.target === 'front_enemy' && locked && !isFrontRow(locked) && pFrontAlive.length > 0;
      targets = taunter ? [taunter] : locked && !frontBlocked ? [locked] : resolveSkillTargets(state, actor, skill);
    } else {
      targets = resolveSkillTargets(state, actor, skill);
    }
  } else {
    targets = resolveSkillTargets(state, actor, skill);
  }

  // GUARDIAN COUNTER-TRIGGERS BEFORE ENEMY CAST LANDS!
  let bossDamageNerf = 1.0;
  if (actor.team === 'enemy') {
    const g = getTeamGuardian(state, 'player');
    if (g && !g.triggered) {
      const taijiT = getTeamTreasurePassive(state, 'guardian_empower');
      const gMult = taijiT ? 1 + taijiT.val : 1;
      const isAoE = skill.target === 'all_enemies' || skill.target === 'enemy_row' || skill.target === 'enemy_col';
      const isSingleTarget = targets.length === 1 && ['front_enemy', 'back_enemy', 'any_enemy'].includes(skill.target);
      const hitsBackline = isSingleTarget && targets[0].team === 'player' && !isFrontRow(targets[0]);

      if (g.trigger === 'on_enemy_ult' && skillKind === 'ultimate') {
        g.triggered = true;
        setTeamGuardian(state, 'player', null);
        state.totalGuardiansTriggered += 1;
        if (actor.isBoss) {
          bossDamageNerf = 1 - Math.min(GUARDIAN.reductionCap, GUARDIAN.bossReduction * gMult);
          events.push({
            type: 'guardian_triggered',
            guardian: { ...g },
            triggerSourceUid: actor.uid,
            cancelledAction: false,
            bossFallback: true,
            effectText: `定海镇魂·首领绝技减伤${Math.round((1 - bossDamageNerf) * 10000) / 100}%`,
          });
        } else {
          events.push({
            type: 'guardian_triggered',
            guardian: { ...g },
            triggerSourceUid: actor.uid,
            cancelledAction: true,
            bossFallback: false,
            effectText: `定海镇魂打断【${def.name}】绝技！`,
          });
          if (taijiT) {
            for (const ally of state.units.filter((u) => u.alive && u.team === 'player')) {
              cleanseDebuffs(state, ally, 1, null, events);
              addRage(ally, 12, events, state);
            }
          }
          return;
        }
      } else if (g.trigger === 'on_enemy_aoe' && isAoE) {
        g.triggered = true;
        setTeamGuardian(state, 'player', null);
        state.totalGuardiansTriggered += 1;
        events.push({
          type: 'guardian_triggered',
          guardian: { ...g },
          triggerSourceUid: actor.uid,
          cancelledAction: false,
          bossFallback: false,
          effectText: `金光护体·全队获得${Math.round(GUARDIAN.groupShield * gMult * 10000) / 100}%护盾`,
        });
        for (const ally of state.units.filter((u) => u.alive && u.team === 'player')) {
          addStatus(state, ally, 'guardian', { kind: 'shield', turns: 2, value: Math.round(ally.maxHp * GUARDIAN.groupShield * gMult) }, events);
          if (taijiT) {
            cleanseDebuffs(state, ally, 1, null, events);
            addRage(ally, 10, events, state);
          }
        }
      } else if (g.trigger === 'on_backline_hit' && hitsBackline) {
        g.triggered = true;
        setTeamGuardian(state, 'player', null);
        state.totalGuardiansTriggered += 1;
        const tank = state.units.filter((u) => u.alive && u.team === 'player' && isFrontRow(u)).sort((a, b) => b.hp - a.hp)[0];
        if (tank) {
          targets = [tank];
          bossDamageNerf = 0.75;
          events.push({
            type: 'guardian_triggered',
            guardian: { ...g },
            triggerSourceUid: actor.uid,
            cancelledAction: false,
            bossFallback: false,
            effectText: `奇门截影：【${DEITIES[tank.deityId]?.name}】拦截援护并反击！`,
          });
          applyDamage(state, tank, actor, Math.round(getEffectiveAtk(state, tank) * 0.85 * gMult), { isCounter: true, element: tank.element, card: { origin: g.scrollId } }, events);
          if (!actor.alive) { checkWinner(state, events); return; }
        } else {
          // Fallback when all frontliners have fallen: grant 28% emergency shield to backline!
          events.push({
            type: 'guardian_triggered',
            guardian: { ...g },
            triggerSourceUid: actor.uid,
            cancelledAction: false,
            bossFallback: false,
            effectText: `奇门截影·后排获得${Math.round(2800 * gMult) / 100}%护盾！`,
          });
          for (const ally of state.units.filter((u) => u.alive && u.team === 'player' && !isFrontRow(u))) {
            addStatus(state, ally, 'guardian', { kind: 'shield', turns: 2, value: Math.round(ally.maxHp * 0.28 * gMult) }, events);
          }
        }
        if (taijiT) {
          for (const ally of state.units.filter((u) => u.alive && u.team === 'player')) addRage(ally, 10, events, state);
        }
      }
    }
  }

  // Honour an armed guardian first. Pangu can take a single direct strike,
  // never a lane hit that happens to have just one surviving target.
  if (skill.power > 0 && targets.length === 1 &&
      ['front_enemy','back_enemy','any_enemy'].includes(skill.target) && !isFrontRow(targets[0])) {
    const guard = otherInColumn(state, targets[0]);
    if (guard?.deityId === 'pangu' && getShieldTotal(guard) && teamProc(state,guard.team,'pangu_guard')) {
      bank(guard,targets[0],events);
      targets = [guard];
      emitStatus(guard, events, 'shield', '盘古·擎天代受');
    }
  }

  const cast: CastEvent = {
    type: 'cast',
    ...(actor.isBoss ? {bossPhase:actor.bossPhase} : {}),
    casterUid: actor.uid,
    deityId: actor.deityId,
    skillKind,
    skillName: skill.name,
    vfx: skill.vfx,
    propId: skill.propId || def.signatureProp,
    targetUids: targets.map((t) => t.uid),
  };
  events.push(cast);

  if (actor.team === 'player') {
    if (skill.id === 'zhao_ex') {
      // Payment uses wealth banked before this attack, never its own proceeds.
      const recipient = wealthRecipient(state);
      if (recipient) {
        state.zhaoWealthStacks -= 2;
        emitStatus(actor, events, 'regen', '散财·余' + state.zhaoWealthStacks + '层');
        addStatus(state, recipient, actor.uid, { kind: 'undying', turns: 2, value: 1 }, events);
      }
    }
    if (skill.id === 'bajie_ex') {
      const other = otherInColumn(state, actor);
      if (other) {
        const eaten = cleanseDebuffs(state, other, 2, actor, events);
        if (eaten) {
          emitStatus(actor, events, 'regen', '代吞·' + eaten + '厄');
          addRage(actor, 15 * eaten, events, state);
        }
      }
    }
  }
  if (actor.deityId === 'tieshan' && skillKind !== 'basic') returnFire(state, actor, events);

  // Basic rage gain (Exclusive keeps rage, never adds basic gain!)
  if (skillKind === 'basic' && skill.rageGain > 0) {
    addRage(actor, skill.rageGain, events, state);
  }

  const hpBefore=actor.hp;
  const stroke=commitStroke(actor,skillKind,events);
  if(stroke?.risk)cast.fuel=hpBefore-actor.hp;
  if(actor.deityId==='nuwa')
    cast.wardUid=state.units.find(u=>u.alive&&getStatus(u,'heartlink')?.sourceId===actor.uid)?.uid;
  const skillScale = getSkillMultiplier(actor.skillLv);
  if(skill.id==='nuwa_ex' && hasGift(actor,'nuwa')){
    const pact=nurture(state.units.filter(u=>u.alive&&u.team===actor.team),actor,events);
    if(pact?.grew)markGift(cast);
  }
  const enhanced=skillScale*(1+(stroke?.reserve?.stacks??0)*RESERVE.bonus);
  const effAtk = getEffectiveAtk(state, actor);
  const castTier = actor.daoStacks;
  // A counter can lower Hongjun's tier before his follow-up or ally effects.
  const afterImpact = (snapshot:number, support=false) =>
    actor.deityId === 'hongjun' && castTier !== actor.daoStacks
      ? getEffectiveAtk(state, actor, support) : snapshot;
  // Late attack growth must not multiply enemy healing or shields.
  const supportAtk = actor.team === 'enemy' && thunderRatio(state.round) ? getEffectiveAtk(state,actor,true) : effAtk;

  // Revival precedes the group heal. A returning unit is eligible for this
  // spell's remaining effects, but doesn't gain an extra turn in the queue.
  const reviveUlt = skill.id==='nuwa_ult' && actor.team==='player';
  const reviveAll = reviveUlt && hasGift(actor,'nuwa');
  if ((skill.id === 'nuwa_ex' || skill.id === 'guanyin_ex' || reviveUlt) && actor.team === 'player') {
    const ratio = reviveAll ? .60 : skill.id === 'guanyin_ex' ? .5 : .55;
    for (const fallen of state.units) {
      if (!recoveryFactor(state.round) || !canRevive(fallen)) continue;
      if (reviveAll) markGift(cast);
      fallen.revivals = (fallen.revivals ?? 0) + 1;
      fallen.alive = true;
      fallen.hp = Math.max(1, Math.round(fallen.maxHp * ratio * recoveryFactor(state.round)));
      fallen.statuses = [];
      targets.push(fallen);
      cast.targetUids.push(fallen.uid);
      actor.statsHealed += fallen.hp;
      emitStatus(fallen, events, 'regen', '复活归阵', true);
      events.push({ type: 'heal', sourceUid: actor.uid, targetUid: fallen.uid, amount: fallen.hp, revive: true });
      if (actor.deityId === 'nuwa') addRage(fallen, 35, events, state);
      setDeityCardsSealed(state, fallen.uid, false, events);
      if (!reviveAll) break;
    }
  }

  // Offensive Damage Resolution
  if (skill.power > 0) {
    const isMultiRandom = skill.target === 'random_enemies';
    const hits = isMultiRandom ? 1 : (skill.hits ?? 1);
    const strikeAtk = directAttack(actor, effAtk, skillKind === 'basic');
    const strong = skillKind !== 'basic';
    const awakened = strong && actor.awakened && actor.team === 'player' ? actor.deityId : undefined;
    if (awakened === 'hongjun' && actor.daoStacks === DAO_LIMIT) markGift(cast);
    // One attack, one multiplier. The order of enemies in an area spell
    // cannot decide who suffers the next kill's extra damage.
    const fury = actor.deityId === 'luohou'
      ? 1 + (demonFury(state.round) + (actor.demonSouls?.length ?? 0) * DEMON.soul)/100 + (actor.passiveUsed ? .50 : 0) : 1;
    const pursue = skillKind === 'ultimate' && awakened === 'sun_wukong';
    const wind = awakened === 'tieshan' ? {} : undefined;
    // Commit once per legal cast, after cancellation. A kill, transfer or rebound
    // cannot pay twice. Self-shields granted at the end belong to the next cast.
    const openingShield = awakened === 'pangu' ? getShieldTotal(actor) : 0;
    const cleave = openingShield > 0 && state.equippedTreasureIds.includes('kaiti_axe');
    const axe = Math.round(openingShield * (cleave ? .525 : .295));
    if (cleave) {
      actor.statuses = actor.statuses.filter(s => s.kind !== 'shield');
      emitStatus(actor, events, 'shield', '化盾开天');
    }
    const contract = stroke?.reserve && fullContract(state, actor);
    if (contract) {
      contract.stacks = 1;
      emitStatus(actor, events, 'heartlink', '补天·破界', false, {kind:'relay', sourceUid:contract.sourceId, level:LINK.max});
    }
    const conductors = def.passive.key === 'leizhenzi_wings'
      ? targets.filter(foe => getStatus(foe, 'wet') || getStatus(foe, 'shock')) : undefined;
    const cover = skill.target === 'all_enemies' ? formationCover(targets) : undefined;
    const hitList = pursue ? [...targets] : targets;
    let missed: Set<BattleUnit> | undefined;
    let remaining = hits;
    let lotusBloom = false;
    let dispelled = 0;
    let yangjianBeamUsed = false;

    for (let ti = 0; ti < hitList.length; ti++) {
      const tg = hitList[ti];
      if (!actor.alive) break;
      if (!tg.alive) continue;

      // Damage bonuses use marks from before contact. Lotus protection also checks the burn after contact.
      const burning = awakened === 'nezha' && getStatus(tg, 'burn');
      const lotusStrike = awakened === 'nezha' && (burning || getStatus(tg,'shield'));
      const thunderTrial = awakened === 'wen_zhong' && getStatus(tg, 'shock');
      const breakArmy = awakened === 'yang_jian' && (tg.isBoss || tg.rage === 0);
      const announced = awakened === 'yang_jian' && tg.intent?.actionKind === 'ultimate' && tg.rage >= 100 &&
        !getStatus(tg, 'seal') && !getStatus(tg, 'stun');
      let statusMult = 1.0;
      const preparedCurse=def.passive.key==='gongbao_curse' && !!getStatus(tg,'def_down');
      if (skill.bonusPerStatus) {
        const st = getStatus(tg, skill.bonusPerStatus.kind);
        if (st) statusMult += skill.bonusPerStatus.mult * Math.max(1, st.stacks);
      }

      // Only the direct strike benefits. Echoes and multi-hit procs never multiply again.
      if (awakened === 'yang_jian') statusMult += announced ? .65 : .35;
      if (awakened === 'yuanshi' && getStatus(tg,'shield')) statusMult += .35;
      if (awakened === 'hou_yi' && tg.isBoss) statusMult += .35;
      if (awakened === 'yunxiao' && getTeamArray(state,actor.team)) statusMult += .25;
      if (awakened === 'luohou' && tg.hp < tg.maxHp * .4) statusMult += .10;
      if (thunderTrial) statusMult += .20;
      const power = ti === 0 ? skill.power : skill.secondaryPower ?? skill.power;
      // Reflection may lower the realm before the next target.
      const currentAtk = actor.deityId === 'hongjun' ? directAttack(actor,getEffectiveAtk(state,actor),skillKind === 'basic') : strikeAtk;
      const perHitRaw = (currentAtk * power * enhanced * (actor.deityId==='sun_wukong'?1+WUKONG.missingHpScale*(1-actor.hp/actor.maxHp):1) * statusMult) / (isMultiRandom ? Math.max(1, hitList.length) : hits);
      const colBonus = !isMultiRandom && skill.target === 'front_enemy' && getColIndex(actor) === getColIndex(tg);

      const isAoESkill = skill.target === 'all_enemies' || skill.target === 'enemy_row' || skill.target === 'enemy_col';
      const strikes = pursue ? remaining : hits;
      let landed = false;
      let prevDuelStacks = actor.deityId === 'sun_wukong' ? (getStatus(tg, 'duel')?.stacks ?? 0) : 0;
      for (let h = 0; h < strikes; h++) {
        if (!actor.alive || !tg.alive) break;
        const shielded = getStatus(tg, 'shield');
        const sunArrow = awakened === 'hou_yi' && (h === 2 || skillKind === 'exclusive');
        if (pursue) remaining--;
        if (tg.deityId === 'kunpeng' && !(actor.deityId === 'hongjun' && actor.daoStacks === DAO_LIMIT) && evadeStrike(state,tg,actor,events)) continue;
        landed = true;
        const pressing=actor.deityId==='sun_wukong';
        const step=pressing ? getStatus(tg,'duel')?.stacks??0 : 0;
        prevDuelStacks = step;
        applyDamage(state, actor, tg, perHitRaw*(1+step*DUEL.bonus)*fury, {
          reserve:stroke?.reserve,
          releasedBond:contract?.sourceId,
          element: actor.element,
          ignoreShield: skill.ignoreShield || sunArrow || !!contract,
          guardianMultiplier: bossDamageNerf,
          shieldBreakerMult: skill.shieldBreakerMult,
          lifesteal: skill.lifesteal,
          executeThreshold: skill.executeThreshold,
          columnBonus: colBonus,
          cover, isAoE: isAoESkill,
        }, events);
        if (pursue && remaining === 0 && actor.alive) {
          for (const foe of state.units) {
            if (!actor.alive) break;
            if (foe.team === actor.team || !foe.alive || foe === tg) continue;
            applyDamage(state, actor, foe, Math.round(effAtk * 2.1),
              { isTrue: true, isReaction: true, isAoE: true, bonusLabel: '棒震山河' }, events);
          }
        }
        if(pressing && actor.alive && tg.alive) {
          addStatus(state,tg,actor.uid,{kind:'duel',turns:5,value:DUEL.bonus},events);
          prevDuelStacks = getStatus(tg, 'duel')?.stacks ?? prevDuelStacks;
        }
        if (sunArrow && actor.alive) {
          markGift(cast);
          if (tg.alive && tg.hp < tg.maxHp) {
            const bonus = Math.min((tg.maxHp - tg.hp) * .35, effAtk * 6.5);
            applyDamage(state, actor, tg, Math.round(bonus), { isTrue: true, isReaction: true, ignoreShield: true, bonusLabel: '穿心' }, events);
          }
        }
        // An intercept may already have supplied a different shield. Inspect
        // the one this blow struck, rather than the combined post-hit value.
        if (shielded && shielded.value === 0 && actor.alive) {
          if (def.passive.key === 'niu_mowang_shatter' && teamProc(state,actor.team,'shatter')) {
            emitStatus(actor, events, 'shield', def.passive.name);
            addRage(actor, 20, events, state);
            if (tg.alive) applyDamage(state, actor, tg, Math.round(effAtk * .8), { isReaction: true, isTrue: true, bonusLabel: '破盾' }, events);
          }
          const ferryman = livingHero(state,'sha_wujing',false,tg.team);
          if(ferryman && tg.alive && tg.hp<tg.maxHp && teamProc(state,tg.team,'crossing')) {
            emitStatus(tg,events,'regen','流沙渡厄',false,{kind:'relay',sourceUid:ferryman.uid,level:1});
            healUnit(state,ferryman,tg,mend(ferryman,(tg.maxHp-tg.hp)*.10),events);
            bank(ferryman, tg, events);
            addStatus(state, tg, ferryman.uid, { kind: 'atk_up', turns: 1, value: 0.10 }, events);
          }
          const prince = livingHero(state, 'ao_bing', true, tg.team);
          if (prince && actor.alive && teamProc(state, tg.team, 'reverse_tide', 3)) {
            emitStatus(prince, events, 'wet', AWAKENING_GIFTS.ao_bing.name);
            applyDamage(state, prince, actor, Math.round(getEffectiveAtk(state, prince) * 1.08),
              { isReaction: true, element: 'water', bonusLabel: '潮返' }, events);
            if (actor.alive) {
              addStatus(state, actor, prince.uid, { kind: 'wet', turns: 2, value: 1 }, events);
              addStatus(state, actor, prince.uid, { kind: 'def_down', turns: 2, value: 0.15 }, events);
            }
          }
        }
      }

      if (!actor.alive) break;
      if (!landed) {
        (missed ??= new Set()).add(tg);
        continue;
      }
      if (burning) lotusBloom = true;
      // Snapshot before contact so breaking the shield or cleansing cannot cancel this hit.
      if (tg.alive && (lotusStrike || (awakened === 'kunpeng' && ti === 0) ||
          breakArmy)) {
        const [ratio,bonusLabel] = lotusStrike ? [burning ? 1.1 + .15 * Math.min(3,burning.stacks) : .95,'莲火破障'] as const :
          awakened === 'kunpeng' ? [.85,'扶摇追击'] as const : [1.85,'天眼破军'] as const;
        markGift(cast);
        applyDamage(state, actor, tg, Math.round(effAtk * ratio),
          {isTrue:true,isReaction:true,ignoreShield:true,bonusLabel}, events);
        if (!actor.alive) break;
      }
      if (pursue && !tg.alive && remaining > 0) {
        const next = resolveSkillTargets(state, actor, skill)[0];
        if (next) {
          hitList.push(next);
          cast.targetUids.push(next.uid);
          markGift(cast);
          const carryStacks = Math.min(2, prevDuelStacks || 2);
          for (let d = 0; d < carryStacks; d++) {
            addStatus(state, next, actor.uid, { kind: 'duel', turns: 5, value: DUEL.bonus }, events);
          }
        }
      }
      if (!tg.alive && skill.id === 'yangjian_ex' && actor.team === 'player' && takeProc(state, 'yangjian')) {
        // No card can be played after the arena starts. Carry the refund into the next planning phase.
        state.nextSpiritBonus = (state.nextSpiritBonus ?? 0) + 1;
        emitStatus(actor, events, 'regen', '下轮灵力+1');
      }
      if (awakened === 'yang_jian' && !yangjianBeamUsed) {
        const mate = otherInColumn(state, tg);
        if (actor.alive && (mate || tg.alive)) {
          yangjianBeamUsed = true;
          markGift(cast);
          applyDamage(state, actor, mate ?? tg, Math.round(eyeBeamPower(effAtk,actor.skillLv)), {
            element: 'thunder', isTrue: true, isReaction: true, ignoreShield: true, bonusLabel: '天眼贯列',
          }, events);
          if (mate?.alive) {
            suppress(state, mate, 25, events, actor);
            addStatus(state, mate, actor.uid, {kind:'atk_down',turns:2,value:.24}, events);
          }
        }
      }
      if (axe && tg.alive) {
        markGift(cast);
        applyDamage(state, actor, tg, axe, { isTrue: true, isReaction: true, ignoreShield: cleave, bonusLabel: cleave ? '开天' : '斧罡' }, events);
      }
      if (awakened === 'niu_mowang' && isFrontRow(tg)) {
        const aftershock = otherInColumn(state, tg) ?? tg;
        if (aftershock.alive) {
          markGift(cast);
          applyDamage(state, actor, aftershock, Math.round(effAtk * .96), { isTrue: true, isReaction: true, bonusLabel: '余震' }, events);
        }
      }
      if (thunderTrial) {
        markGift(cast);
        addRage(actor, 6, events, state);
        if (tg.alive) addStatus(state, tg, actor.uid, { kind: 'seal', turns: 1, value: 1 }, events);
      }
      if (tg.alive) {
        if (awakened === 'yang_jian') {
          suppress(state,tg,announced ? 45 : 20,events,actor);
          addStatus(state,tg,actor.uid,{kind:'atk_down',turns:2,value:.24},events);
        }
        if (announced) {
          markGift(cast);
          addStatus(state, tg, actor.uid, { kind: 'seal', turns: 1, value: 1 }, events);
          addStatus(state, tg, actor.uid, { kind: 'weak_spot', turns: 2, value: 0.25 }, events);
        } else if (awakened === 'yang_jian' && tg.isBoss) {
          markGift(cast);
          addStatus(state, tg, actor.uid, { kind: 'weak_spot', turns: 2, value: 0.25 }, events);
        }
        const dispel = (skill.dispelCount ?? 0) + Number(def.passive.key === 'yuanshi_qi');
        if (dispel) {
          const stripped=dispelBuffs(tg, dispel, events, wind);
          dispelled+=stripped;
          creditControl(actor,stripped);
        }
        if (skill.rageDrain) {
          const drained = suppress(state,tg,skill.rageDrain,events,actor);
          if (skill.rageSteal && drained > 0) addRage(actor, drained, events);
          if (def.passive.key === 'yunxiao_array' && drained > 0) {
            const allies = state.units.filter(u => u.alive && u.team === actor.team);
            const lowest = allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
            if (lowest && takeProc(state,'cloudWard:'+actor.uid,2)) addStatus(state, lowest, actor.uid, { kind: 'shield', turns: 2, value: Math.round(lowest.maxHp * 0.05) }, events);
            if (hasGift(actor, 'yunxiao') && drained >= 3 && takeProc(state, 'cloudRage:'+actor.uid, 2)) {
              const beneficiary = allies.filter(u => u !== actor && u.rage < 100).sort((a,b) => b.rage - a.rage || a.slot - b.slot)[0];
              if (beneficiary) {
                markGift(cast);
                addRage(beneficiary, Math.floor(drained / 3), events, state);
                if (getTeamArray(state,actor.team)) bank(actor,beneficiary,events);
              }
            }
          }
        }
        if (skill.statuses) {
          for (const st of skill.statuses) {
            if (st.onSelf) continue;
            if (st.primaryOnly && ti > 0) continue;
            if (nextRand(state) < (st.chance ?? 1)) addStatus(state, tg, actor.uid, st, events);
          }
        }
        if (awakened === 'nezha' && getStatus(tg, 'burn')) lotusBloom = true;
        linkAllies(state, actor, tg, events);
        if (def.passive.key === 'tieshan_wind') {
          addStatus(state, tg, actor.uid, { kind: 'spd_down', turns: 2, value: .12 }, events);
        }
        if (def.passive.key === 'gongbao_curse' && (nextRand(state) < 0.45 || preparedCurse)) {
          addStatus(state, tg, actor.uid, { kind: 'atk_down', turns: 1, value: 0.10 }, events);
        }
        if (def.passive.key === 'zhao_pearls' && wealth(state,actor.team) < 6 &&
          takeProc(state, actor.uid + ':wealth')) {
          // Every attack already carries its printed steal. The passive counts actions,
          // not hits: four pearls grant one wealth stack with no second drain.
          const stacks=wealth(state,actor.team)+1;
          if(actor.team==='player')state.zhaoWealthStacks=stacks;
          else state.enemyWealthStacks=stacks;
          emitStatus(actor, events, 'regen', '财气·' + stacks + '层');
          if (hasGift(actor, 'zhao_gongming') && stacks % 2 === 0) {
            markGift(cast);
            grantTeamRage(state, 15, events);
            state.nextSpiritBonus = (state.nextSpiritBonus ?? 0) + 1;
            emitStatus(actor, events, 'regen', '下轮灵力+1');
          }
        }
        // Tongtian Sword Mark detonation on Ultimate / Exclusive!
        if (def.passive.key === 'tongtian_marks' && skillKind !== 'basic') {
          const sm = getStatus(tg, 'sword_mark');
          if (sm && sm.stacks > 0) {
            if (sm.stacks >= 2) suppress(state,tg,SWORD_DRAIN,events,actor);
            const detDmg = Math.round(effAtk * (SWORD_DAMAGE_PERCENT / 100) * sm.stacks);
            tg.statuses = tg.statuses.filter((s) => s !== sm);
            emitStatus(tg, events, 'sword_mark');
            applyDamage(state, actor, tg, detDmg, { isTrue: true, isReaction: true, bonusLabel: '剑印' }, events);
            const echo = awakened === 'tongtian' && otherInColumn(state, tg);
            if (echo) {
              markGift(cast);
              applyDamage(state, actor, echo, detDmg, { isTrue: true, isReaction: true, bonusLabel: '余剑' }, events);
            }
          }
        }
      }
      // A volley suppresses each surviving rear target once, not once per arrow.
      if (actor.deityId === 'hou_yi' && tg.alive && !isFrontRow(actor) && !isFrontRow(tg)) {
        suppress(state, tg, 25, events, actor);
      }
      if (actor.deityId === 'niu_mowang' && tg.alive && isFrontRow(tg)) {
        suppress(state,tg,20,events,actor);
      }
      if (actor.alive && tg.alive) resolveMarks(state, actor, tg, events);
      if (actor.alive && conductors?.includes(tg) && takeProc(state, actor.uid + ':chain', 2)) {
        const network = hasGift(actor, 'leizhenzi');
        const chainMult = network ? 0.44 : 0.34;
        for (const chainFoe of state.units) {
          if (!chainFoe.alive || chainFoe.team !== tg.team || chainFoe === tg) continue;
          applyDamage(state, actor, chainFoe, Math.round(effAtk * chainMult), { element: 'thunder', isReaction: true, bonusLabel: '传导' }, events);
          if (!network) break;
          markGift(cast);
          if (chainFoe.alive) addStatus(state, chainFoe, actor.uid, { kind: 'shock', turns: 2, value: .22 }, events);
        }
      }
    }

    if (!actor.alive) {
      checkWinner(state, events);
      return;
    }

    if (pursue && remaining === 0) {
      markGift(cast);
      for (const ally of state.units) if (ally.alive && ally.team === 'player') {
        addStatus(state, ally, actor.uid, { kind: 'shield', turns: 2, value: Math.round(supportAtk * 1.65) }, events);
      }
    }
    if (lotusBloom) {
      markGift(cast);
      const allies = state.units.filter(u => u.alive && u.team === 'player');
      for (const ally of allies) cleanseDebuffs(state, ally, 1, actor, events);
      const weakest = allies.sort((a,b) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot)[0];
      addStatus(state, weakest, actor.uid, { kind: 'shield', turns: 2, value: Math.round(weakest.maxHp * .4) }, events);
      addRage(weakest, 24, events, state);
    }

    if (wind && grantBorrowedWind(state, actor, wind, events)) markGift(cast);
    if (actor.deityId === 'tieshan') lendWind(state, actor, events);
    if (awakened === 'yuanshi') {
      if (dispelled) {
        markGift(cast);
        grantTeamRage(state, Math.min(3, dispelled) * 12, events);
      } else {
        markGift(cast);
        grantTeamRage(state, 18, events);
        if (targets[0]?.alive && !missed?.has(targets[0])) addStatus(state, targets[0], actor.uid, { kind: 'weak_spot', turns: 2, value: .4 }, events);
      }
    }
    if (awakened === 'shen_gongbao' && targets[0]?.alive && !missed?.has(targets[0]) &&
        shareCurse(state, actor, targets[0], events)) {
      markGift(cast);
      // Reward a successful spread once, independent of how many effects were copied.
      const ally = state.units.filter(u=>u.team===actor.team && u.alive && u!==actor)
        .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp || a.slot-b.slot)[0];
      if (ally) {
        addStatus(state,ally,actor.uid,{kind:'shield',turns:2,value:Math.round(effAtk*1.2)},events);
        addRage(ally,12,events,state);
      }
    }
    if (awakened === 'hong_haier') {
      for (const foe of state.units) if (foe.alive && foe.team === 'enemy' && tickBurn(state, foe, events, 1.65, '余焰')) markGift(cast);
    }

    // Pangu Banner passive (spell_echo): Ultimate / Exclusive triggers 40% chaos sword-qi echo!
    if (skillKind !== 'basic' && actor.team === 'player') {
      const echoT = getTeamTreasurePassive(state, 'spell_echo');
      const echoFoe = state.units.find((e) => e.alive && e.team === 'enemy');
      if (echoT && echoFoe && takeProc(state,'relic:'+echoT.treasureId,6)) {
        state.roundTriggerCounts.treasureProcs += 1;
        events.push({ type: 'treasure_passive', treasureId: echoT.treasureId, treasureName: echoT.name, targetUid: echoFoe.uid, label: '盘古幡·混沌回响' });
        applyDamage(state, actor, echoFoe, Math.round(afterImpact(effAtk) * echoT.val), { isReaction: true, element: actor.element,card:{origin:echoT.treasureId} }, events);
      }
      const smT = getTeamTreasurePassive(state, 'sword_intent_stack');
      // The banner may have killed the first foe. The sword map can still mark a survivor.
      const markFoe = smT && (echoFoe?.alive ? echoFoe : state.units.find(e => e.alive && e.team === 'enemy'));
      if (smT && markFoe && takeProc(state,'relic:'+smT.treasureId,6)) {
        state.roundTriggerCounts.treasureProcs += 1;
        addStatus(state, markFoe, smT.treasureId, { kind: 'sword_mark', turns: 3, value: 1, stacks: 1 }, events);
      }
    }

    // Explicit Break-Array mechanic!
    if (skill.breakArray) {
      const oppTeam = actor.team === 'player' ? 'enemy' : 'player';
      const oppArr = getTeamArray(state, oppTeam);
      if (oppArr) {
        creditControl(actor);
        triggerArrayBacklash(state, oppArr, `【${def.name}·${skill.name}】强破大阵`, events);
      }
    }

    // One response per partner and round. A follow-up is never another cast.
    if (actor.team === 'player' && hasBond(state.playerSynergies, 'rivals', actor.deityId)) {
      const partner = livingHero(state, actor.deityId === 'sun_wukong' ? 'yang_jian' : 'sun_wukong');
      const foe = hitList.find(u => u.alive && u.team !== actor.team && !missed?.has(u));
      if (partner && foe && !getStatus(partner, 'stun') && takeProc(state, 'rivals:' + partner.uid)) {
        applyDamage(state, partner, foe, Math.round(getEffectiveAtk(state, partner) * BOND.pursuit / 100),
          { element:partner.element, isReaction:true, bonusLabel:'斗法·追击' }, events);
      }
    }
  }

  // Self statuses, Self heal/shield
  if (skill.selfHealMaxHpRatio && actor.alive) {
    healUnit(state, actor, actor, Math.round(actor.maxHp * skill.selfHealMaxHpRatio * skillScale), events);
  }
  if (skill.selfShieldMaxHpRatio && actor.alive) {
    addStatus(state, actor, actor.uid, { kind: 'shield', turns: 2, value: Math.round(actor.maxHp * skill.selfShieldMaxHpRatio * skillScale) }, events);
  }
  if (skill.statuses) {
    for (const st of skill.statuses.filter((s) => s.onSelf)) {
      if (nextRand(state) < (st.chance ?? 1)) addStatus(state, actor, actor.uid, st, events);
    }
  }

  // Ally Heal / Shield / Cleanse / RageGrant / Ally Statuses
  const isAllyTargeted = skill.target === 'all_allies' || skill.target === 'lowest_ally' || skill.target === 'ally_single' || skill.target === 'self';
  const allyList = isAllyTargeted ? targets : state.units.filter((u) => u.alive && u.team === actor.team);
  if (skill.healRatio || skill.shieldRatio || skill.cleanseCount || skill.rageGrant || skill.allyStatuses) {
    const allyAtk = afterImpact(supportAtk,true);
    const destAllies = skill.id === 'ziya_basic'
      ? allyList.filter((u) => u !== actor && u.rage < 100).sort((a, b) => b.rage - a.rage || a.slot - b.slot).slice(0, 1)
      : isAllyTargeted
      ? allyList
      : skill.allyTarget === 'all'
        ? allyList
        : skill.allyTarget === 'lowest' || (skill.target === 'front_enemy' && (skill.healRatio || skill.shieldRatio || skill.cleanseCount || skill.rageGrant))
          ? allyList.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 1)
          : allyList;
    for (const ally of destAllies) {
      if (!ally.alive) continue;
      if (actor.deityId === 'nuwa') grantCreation(ally, 1, events);
      if(skill.id==='laojun_ult' && !ally.vitalityBonus) {
        ally.vitalityBonus=Math.round(baseVitality(ally)*.26);
        ally.maxHp+=ally.vitalityBonus;
        emitStatus(ally,events,'regen','延寿·气血上限 +26%');
      }
      if (skill.healRatio) healUnit(state, actor, ally, Math.round(allyAtk * skill.healRatio * enhanced), events);
      if (skill.shieldRatio) addStatus(state, ally, actor.uid, { kind: 'shield', turns: 2, value: Math.round(allyAtk * skill.shieldRatio * enhanced) }, events);
      if (skill.cleanseCount) {
        // A cleanse can grant reserve even when the preceding heal exactly filled HP.
        const guanyin = hasGift(actor, 'guanyin');
        const hpBefore = ally.hp;
        const reserveBefore = guanyin ? getStatus(ally, 'reserve')?.stacks ?? 0 : 0;
        const removed = cleanseDebuffs(state, ally, skill.cleanseCount, actor, events);
        if (removed && actor.deityId === 'sha_wujing' && skillKind !== 'basic') {
          addStatus(state, ally, actor.uid, {kind:'sutra', turns:2, value:1}, events);
        }
        if (guanyin && removed && (ally.hp > hpBefore || (getStatus(ally, 'reserve')?.stacks ?? 0) > reserveBefore)) markGift(cast);
      }
      if (skill.rageGrant) addRage(ally, skill.rageGrant, events, state);
      if (skill.allyStatuses) {
        for (const st of skill.allyStatuses) addStatus(state, ally, actor.uid, st, events);
      }
      if (skill.id === 'tang_sanzang_ult') bank(actor, ally, events);
      if (skillKind !== 'basic' && hasGift(actor, 'xifang')) {
        addStatus(state, ally, actor.uid, {kind:'sutra',turns:2,value:1}, events);
        addRage(ally, 20, events, state);
        markGift(cast);
      }
      if (skillKind !== 'basic' && hasGift(actor, 'yuhuang')) {
        bank(actor, ally, events);
        markGift(cast);
      }
    }
  }

  // Support skills with secondary enemy debuffs / rage drain (e.g. Laojun Yin-Yang inversion)
  if (skill.power === 0 && isAllyTargeted && actor.alive) {
    const foeStatuses = skill.statuses?.filter((s) => !s.onSelf) ?? [];
    if (foeStatuses.length || skill.rageDrain) {
      const foes = state.units.filter((u) => u.alive && u.team !== actor.team);
      for (const foe of foes) {
        if (skill.rageDrain) suppress(state, foe, skill.rageDrain, events, actor);
        for (const st of foeStatuses) {
          if (nextRand(state) < (st.chance ?? 1)) addStatus(state, foe, actor.uid, st, events);
        }
      }
    }
  }

  if(actor.alive && skill.id==='fuxi_ult'){
    const foe=state.units.filter(u=>u.alive && u.team!==actor.team).sort((a,b)=>b.rage-a.rage||b.atk-a.atk)[0];
    if(foe)suppress(state,foe,35,events,actor);
  }
  if(actor.alive && skill.id==='laojun_ult'){
    const foe=state.units.filter(u=>u.alive && u.team!==actor.team)
      .sort((a,b)=>Number(a.isBoss)-Number(b.isBoss)||b.rage-a.rage||b.atk-a.atk)[0];
    if(foe)addStatus(state,foe,actor.uid,{kind:'stun',turns:1,value:1},events);
  }
  if(actor.alive && actor.deityId==='tongtian' && (actor.swordWill??0)<4){
    actor.swordWill=(actor.swordWill??0)+1;
    emitStatus(actor,events,'atk_up','剑势·'+actor.swordWill);
  }
  if (actor.alive && skill.id === 'bajie_ult') {
    const backMate = otherInColumn(state, actor);
    if (backMate && !isFrontRow(backMate)) bank(actor, backMate, events);
  }
  if(actor.alive && actor.deityId==='hou_yi' && !isFrontRow(actor) && skillKind==='basic')
    bank(actor,actor,events);

  // Fuxi Exclusive extends player Array by 1 round!
  if (skill.id === 'fuxi_ex' && state.playerArray) {
    state.playerArray.turnsLeft += 1;
  }
  if (skillKind !== 'basic' && hasGift(actor, 'fuxi')) {
    const anchor = state.units.find(u => u.alive && u.uid === state.playerArray?.anchorUid);
    markGift(cast);
    if (anchor) {
      addRage(anchor, 35, events, state);
      addStatus(state, anchor, actor.uid, { kind: 'shield', turns: 2, value: Math.round(anchor.maxHp * .2) }, events);
    } else {
      const replacement = pickBestArrayAnchor(state, 'player', SECRET_SCROLLS.array_bagua.arraySpec!.preferredPath);
      deployPlayerArray(state, 'array_bagua', replacement ?? actor, events, actor);
    }
  }

  checkWinner(state, events);
}

// Bonus burn damage has the same per-layer attribution and cap as the end
// tick. It neither advances the round clock nor awards the end-of-round rage.
function tickBurn(state: BattleState, u: BattleUnit, events: BattleEvent[], scale = 1, bonusLabel?: string) {
  const burn = getStatus(u, 'burn');
  if (!u.alive || !burn) return false;
  const burnAmp = u.team === 'enemy' ? 1 + (getTeamTreasurePassive(state, 'burn_amplify')?.val ?? 0) : 1;
  const burnShares = burn.burnLayers?.map((layer) => ({
    sourceId: layer.sourceId,
    amount: Math.max(1, Math.round(Math.min(u.maxHp * 0.055, layer.cap) * burnAmp * scale)),
  }));
  const dot = burnShares?.reduce((sum, layer) => sum + layer.amount, 0)
    ?? Math.max(1, Math.round(u.maxHp * 0.055 * Math.max(1, burn.stacks) * burnAmp * scale));
  const owner = state.units.find((caster) => caster.uid === burn.sourceId) ?? null;
  applyDamage(state, owner, u, dot, {
    isDot: true, isTrue: true, damageShares: burnShares, bonusLabel, card: isCardSource(burn.sourceId) ? { origin: burn.sourceId } : undefined,
  }, events);
  return true;
}

export function executeArenaRound(state: BattleState): BattleEvent[] {
  const events: BattleEvent[] = isForecast(state) ? forecastEvents : [];
  if (state.phase === 'finished') return events;

  // 1. Player Team Automatic Arena Execution (ordered by effective SPD descending, slot tie-breaker)
  const playerOrder = state.units
    .filter((u) => u.alive && u.team === 'player')
    .sort((a, b) => getEffectiveSpd(state, b) - getEffectiveSpd(state, a) || a.slot - b.slot);

  for (const unit of playerOrder) {
    if (state.winner) break;
    executeUnitAction(state, unit, events);
  }

  // 2. Enemy Team Automatic Execution (following pre-declared public intents)
  if (!state.winner) {
    const enemyOrder = state.units
      .filter((u) => u.alive && u.team === 'enemy')
      .sort((a, b) => getEffectiveSpd(state, b) - getEffectiveSpd(state, a) || a.slot - b.slot);

    for (const unit of enemyOrder) {
      if (state.winner) break;
      executeUnitAction(state, unit, events);
    }
  }

  // 3. Round-End Resolution: Burn DoT, Regen HoT, Status Decay, Array Natural Expiry (NO backlash!)
  if (!state.winner) {
    for (const u of state.units.filter((x) => x.alive)) {
      if (tickBurn(state, u, events)) {
        const hh = livingHero(state, 'hong_haier', false, opposite(u.team));
        if (hh && teamProc(state, hh.team, 'honghaier', 2)) addRage(hh, 6, events, state);
      }
      if (!u.alive) continue;

      const regen = getStatus(u, 'regen');
      if (regen) {
        // Resolve in application order so only a caster's own overflow can become shield.
        for (const part of regen.sources ?? [regen]) {
          const healer = state.units.find(caster => caster.uid === part.sourceId);
          healUnit(state, healer ?? null, u, mend(healer, u.maxHp * part.value), events, part.sourceId);
        }
      }
      if ((u.creationStacks ?? 0) >= 3) {
        const nuwa = state.units.find(ally => ally.team === u.team && ally.deityId === 'nuwa');
        healUnit(state, nuwa ?? null, u, mend(nuwa,u.maxHp * .06), events);
      }
    }

    // A late ally's regeneration can shield an earlier ally. All effects
    // from these ticks must cross the same boundary, independent of slot.
    for (const u of state.units) {
      if (u.alive && u.statuses.length) {
        for (const st of u.statuses) {
          ageStat(st);
          if (st.burnLayers) {
            st.burnLayers = st.burnLayers.filter((layer) => layer.turns > 1).map((layer) => ({ ...layer, turns: layer.turns - 1 }));
            st.stacks = st.burnLayers.length;
            st.sourceId = st.burnLayers.at(-1)?.sourceId ?? st.sourceId;
          }
        }
        u.statuses = u.statuses.filter((s) => s.turns > 0 && (s.kind !== 'shield' || s.value > 0));
        emitStatus(u, events, 'regen');
      }
    }

    // The final tick still pays out before a formation expires.
    for (const team of ['player', 'enemy'] as const) {
      const arr = getTeamArray(state, team);
      if (!arr) continue;
      if (arr.effectKey === 'liangyi_dust_array') {
        const ratio = FORMATION.recovery * formationScale(state, team);
        for (const ally of state.units) {
          if (ally.alive && ally.team === team) healUnit(state, null, ally, Math.round(ally.maxHp * ratio), events, arr.scrollId);
        }
      } else if (arr.effectKey === 'jiuqu_yellow_array') {
        for (const opp of state.units.filter((u) => u.alive && u.team !== team)) suppress(state,opp,FORMATION.drain,events);
      }
    }

    // Natural Array Expiry (NO backlash!)
    for (const team of ['player', 'enemy'] as const) {
      const arr = getTeamArray(state, team);
      if (arr) {
        arr.turnsLeft -= 1;
        if (arr.turnsLeft <= 0) {
          setTeamArray(state, team, null);
          events.push({ type: 'array_expired', array: { ...arr } });
        }
      }
    }

    checkWinner(state, events);
    if (!state.winner && thunderRatio(state.round)) resolveThunder(state, events);
    // Forecasts stop here until
    // the planner explicitly requests another projected round.
    if (!state.winner && !isForecast(state)) beginRound(state, events);
  }

  return events;
}

function sealFallen(state:BattleState,target:BattleUnit,events:BattleEvent[]) {
  // Seal this deity's unused Exclusive Cards!
  if (target.team === 'player') {
    setDeityCardsSealed(state, target.uid, true, events);
  }

  // If dead unit was an Array Anchor -> IMMEDIATE ARRAY BREAK + BACKLASH!
  const teamArr = getTeamArray(state, target.team);
  if (teamArr && teamArr.anchorUid === target.uid) {
    triggerArrayBacklash(state, teamArr, `阵眼【${DEITIES[target.deityId]?.name}】陨落`, events);
  }
}

// Snapshot before any death hooks. Compare team fractions to normalize different roster sizes.
export function resolveThunder(state: BattleState, events: BattleEvent[]) {
  const ratio = thunderRatio(state.round);
  if (!ratio || state.winner) return;
  const score = (side: Side) => {
    const team = state.units.filter(u => u.team === side);
    return team.reduce((sum,u) => sum + (u.alive ? Math.round(1e9*u.hp/u.maxHp) : 0),0) / Math.max(1,team.length);
  };
  const margin = score('player') - score('enemy');
  const fallen: BattleUnit[] = [];
  const struck = state.units.filter(u=>u.alive && u.deityId==='hongjun');
  for (const u of state.units) {
    if (!u.alive) continue;
    u.statuses = u.statuses.filter(s => s.kind !== 'shield');
    const amount = Math.max(1, Math.round(u.maxHp * ratio));
    const effective = Math.min(u.hp,amount);
    u.hp -= effective;
    u.statsTaken += effective;
    events.push({type:'damage',sourceUid:'env',targetUid:u.uid,amount,effective,hpAfter:u.hp,
      shieldAbsorbed:0,shieldAfter:0,crit:false,elementMod:'neutral',isTrue:true,isReaction:true,bonusLabel:'雷劫'});
    if (!u.hp) {
      u.alive = false;
      u.thunderFallen = true;
      fallen.push(u);
    }
  }
  for (const u of struck) loseRealm(state,u,1,events);
  for (const u of fallen) {
    u.exclusiveOverride = null;
    events.push({type:'death',targetUid:u.uid,killerUid:'env'});
    claimSoul(livingHero(state,'luohou',false,u.team),u,events);
    sealFallen(state,u,events);
    if (u.deityId === 'nuwa') for (const ally of state.units)
      ally.statuses = ally.statuses.filter(s => s.kind !== 'heartlink' || s.sourceId !== u.uid);
  }
  for (const u of state.units) if (u.alive) checkBossPhaseTransition(state,u,events);
  if (!state.units.some(u => u.alive) || (state.round >= FINAL_ROUND &&
      ['player','enemy'].every(side => state.units.some(u => u.team === side && u.alive)))) {
    state.judgment = margin ? 'health' : 'lot';
    finishBattle(state, margin > 0 || (margin === 0 && (state.seed & 1) === 0) ? 'player' : 'enemy',events);
  } else checkWinner(state,events);
}

function buildReport(state: BattleState, winner: 'player' | 'enemy'): BattleSummaryReport {
  return {
    winner,
    rounds: state.round,
    judgment: state.judgment,
    cardsPlayed: state.totalCardsPlayed,
    exclusivesPlayed: state.totalExclusivesPlayed,
    treasuresActivated: state.totalTreasuresActivated,
    arraysDeployed: state.totalArraysDeployed,
    guardiansTriggered: state.totalGuardiansTriggered,
    reactionsTriggered: state.totalReactionsTriggered,
    cardDamage: state.cardDamage ?? 0,
    cardHealing: state.cardHealing ?? 0,
    cardShielding: state.cardShielding ?? 0,
    unitReports: state.units
      .filter((u) => u.team === 'player')
      .map((u) => ({
        uid: u.uid,
        deityId: u.deityId,
        name: DEITIES[u.deityId]?.name || u.deityId,
        path: u.path,
        alive: u.alive,
        hpPct: Math.round((u.hp / Math.max(1, u.maxHp)) * 100),
        dealt: u.statsDealt,
        taken: u.statsTaken,
        healed: u.statsHealed,
        shielded: u.statsShielded,
        guarded: u.statsGuarded??0,
        assist: u.statsAssist??0,
        control: u.statsControl??0,
        exclusiveCasts: u.exclusiveCasts,
      })),
  };
}

function finishBattle(state: BattleState, winner: 'player' | 'enemy', events: BattleEvent[]): void {
  if (state.phase === 'finished') return;
  state.phase = 'finished';
  state.winner = winner;
  if (events !== forecastEvents) events.push({ type: 'battle_end', winner, rounds: state.round, report: buildReport(state, winner) });
}

function checkWinner(state: BattleState, events: BattleEvent[]): void {
  if (state.phase === 'finished') return;
  const pAlive = state.units.some((u) => u.alive && u.team === 'player');
  const eAlive = state.units.some((u) => u.alive && u.team === 'enemy');
  if (!eAlive) finishBattle(state, 'player', events);
  else if (!pAlive) finishBattle(state, 'enemy', events);
}

// ==============================================================================
// TACTICAL AUTO-CARD SEARCH
// ==============================================================================

function forecastNextRound(state: BattleState, prepare?: (s: BattleState) => void): void {
  if (!isForecast(state) || state.winner) return;
  beginRound(state, forecastEvents);
  prepare?.(state);
  executeArenaRound(state);
}

/** Resume between candidates for frame-budgeted UI work, or drain synchronously for headless play. */
export function autoPlanSteps(state: BattleState): Generator<void, AutoPlan> {
  return searchTurn(state, playCard, executeArenaRound, forecastNextRound);
}

export function planAutoTurn(state: BattleState): AutoPlan {
  const search = autoPlanSteps(state);
  let step = search.next();
  while (!step.done) step = search.next();
  return step.value;
}

export function pickAutoCardUid(state: BattleState): string | null {
  return planAutoTurn(state).sequence[0] ?? null;
}

/** Runs an entire battle deterministically with optional strategy policy (used for proofs & tests!) */
export function simulateFullBattle(
  stage: StageDef,
  save: SaveSlotData,
  seed: number,
  policy: 'tactical' | 'naive_no_cards' = 'tactical',
): { winner: 'player' | 'enemy'; rounds: number; avgHpPct: number; state: BattleState } {
  const { state } = createBattleState(stage, save, seed);
  let guard = 0;
  while (state.phase !== 'finished') {
    if (++guard > SIMULATION_ROUND_GUARD) throw new Error('Unresolved simulation '+stage.id+' at round '+state.round);
    if (policy === 'tactical') {
      while (state.phase === 'player_planning' && state.cardsPlayedThisRound < PLAYS_PER_ROUND) {
        const { tuckUid, sequence } = planAutoTurn(state);
        if (tuckUid && tuckCard(state, tuckUid).ok) continue;
        if (!sequence[0] || !playCard(state, sequence[0]).ok) break;
      }
    }
    if (state.phase === 'player_planning') {
      executeArenaRound(state);
    }
  }
  const pUnits = state.units.filter((u) => u.team === 'player');
  const avgHpPct = pUnits.length
    ? Math.round((pUnits.reduce((s, u) => s + (u.alive ? u.hp / u.maxHp : 0), 0) / pUnits.length) * 1000) / 10
    : 0;
  if (!state.winner) throw new Error('Finished simulation has no winner');
  return { winner: state.winner, rounds: state.round, avgHpPct, state };
}
