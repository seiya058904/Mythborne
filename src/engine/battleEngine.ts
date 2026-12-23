import { DEITIES, FACTION_INFO, getElementModifier } from '../data/deities';
import { computeDeityStats } from './progression';
import type {
  ActiveSynergy,
  BattleEvent,
  BattleState,
  BattleUnit,
  FactionId,
  OwnedDeity,
  SkillSpec,
  StageDef,
  StatusEffect,
  StatusKind,
} from '../types';

/**
 * Pure, Deterministic, Synchronous Turn-Based Battle Engine for Mythborne.
 * Architectural inspirations (zero copied code):
 * - Ancient Beast: Initiative queue, strict trigger ordering, death interception,
 *   chain-loop prevention (`isCounter` / `isDot` guards).
 * - Teamfight Tactics: Front/Back row protection, column alignment, Faction synergies.
 * - Hearthstone / Fantasy Westward Journey: Upper/Lower card confrontation, Rage Ultimates,
 *   readable Boss Telegraphs & tactical counterplay (stun / shield-break / rage-drain).
 */

const STATUS_LABELS: Record<StatusKind, string> = {
  shield: '护盾',
  burn: '灼烧',
  shock: '感电',
  stun: '束缚',
  seal: '封法',
  taunt: '嘲讽',
  atk_up: '增攻',
  atk_down: '减攻',
  def_down: '破甲',
  spd_up: '疾速',
  spd_down: '减速',
  sword_mark: '剑印',
  weak_spot: '破绽',
  undying: '补天免死',
  thorns: '反伤',
};

const DEBUFF_KINDS = new Set<StatusKind>([
  'burn',
  'shock',
  'stun',
  'seal',
  'atk_down',
  'def_down',
  'spd_down',
  'sword_mark',
  'weak_spot',
]);

const BUFF_KINDS = new Set<StatusKind>(['shield', 'taunt', 'atk_up', 'spd_up', 'undying', 'thorns']);

function nextRand(state: BattleState): number {
  // Deterministic Mulberry32 PRNG step
  state.rngState = (state.rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rngState ^ (state.rngState >>> 15), 1 | state.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function isFrontRow(team: 'player' | 'enemy', slot: number): boolean {
  // Player board bottom: slots 0,1,2 are Front Row (top of player side), 3,4,5 are Back Row
  // Enemy board top: slots 3,4,5 are Front Row (bottom of enemy side), 0,1,2 are Back Row
  return team === 'player' ? slot < 3 : slot >= 3;
}

export function getRowIndex(slot: number): 0 | 1 {
  return slot < 3 ? 0 : 1;
}

export function getColIndex(slot: number): 0 | 1 | 2 {
  return (slot % 3) as 0 | 1 | 2;
}

export function computeSynergies(deityIds: string[]): ActiveSynergy[] {
  const counts: Record<FactionId, number> = { primordial: 0, chan: 0, jie: 0, west: 0 };
  const unique = new Set(deityIds);
  for (const id of unique) {
    const def = DEITIES[id];
    if (def) counts[def.faction] += 1;
  }
  const out: ActiveSynergy[] = [];
  (Object.keys(FACTION_INFO) as FactionId[]).forEach((fid) => {
    const info = FACTION_INFO[fid];
    const cnt = counts[fid];
    if (cnt <= 0) return;
    const tier: 0 | 1 | 2 = cnt >= info.tier2Need ? 2 : cnt >= info.tier1Need ? 1 : 0;
    out.push({
      faction: fid,
      count: cnt,
      tier,
      name: info.name,
      bonusText: tier === 2 ? info.tier2Desc : tier === 1 ? info.tier1Desc : `需${info.tier1Need}名激活：${info.tier1Desc}`,
    });
  });
  return out.sort((a, b) => b.tier - a.tier || b.count - a.count);
}

function getSynergyTier(state: BattleState, team: 'player' | 'enemy', faction: FactionId): 0 | 1 | 2 {
  const list = team === 'player' ? state.playerSynergies : state.enemySynergies;
  return list.find((s) => s.faction === faction)?.tier ?? 0;
}

export function getStatus(unit: BattleUnit, kind: StatusKind): StatusEffect | undefined {
  return unit.statuses.find((s) => s.kind === kind && s.turns > 0);
}

export function getShieldTotal(unit: BattleUnit): number {
  return unit.statuses
    .filter((s) => s.kind === 'shield' && s.turns > 0)
    .reduce((sum, s) => sum + s.value, 0);
}

export function getEffectiveSpd(unit: BattleUnit): number {
  let mult = 1.0;
  for (const s of unit.statuses) {
    if (s.kind === 'spd_up') mult += s.value;
    if (s.kind === 'spd_down') mult -= s.value;
  }
  return Math.max(40, Math.round(unit.spd * Math.max(0.45, mult)));
}

export function getEffectiveAtk(unit: BattleUnit): number {
  let mult = 1.0;
  for (const s of unit.statuses) {
    if (s.kind === 'atk_up') mult += s.value;
    if (s.kind === 'atk_down') mult -= s.value;
  }
  const def = DEITIES[unit.deityId];
  if (def.passive.key === 'pangu_bastion') {
    mult += unit.passiveStacks * 0.06;
  } else if (def.passive.key === 'yuanshi_qi') {
    mult += unit.passiveStacks * 0.08;
  } else if (def.passive.key === 'houyi_focus' && !unit.tookDamageLastRound) {
    mult += 0.25;
  } else if (def.passive.key === 'boss_bull_rage') {
    mult += unit.passiveStacks * 0.08;
  }
  return Math.max(20, Math.round(unit.atk * Math.max(0.45, mult)));
}

let statusIdCounter = 0;

function addStatus(
  unit: BattleUnit,
  kind: StatusKind,
  turns: number,
  value: number,
  sourceId: string,
  stacks = 1,
  events?: BattleEvent[],
): boolean {
  const def = DEITIES[unit.deityId];
  if (def.passive.key === 'nezha_lotus' && kind === 'burn') {
    return false;
  }
  if (kind === 'shield') {
    const existing = unit.statuses.find((s) => s.kind === 'shield');
    const cap = Math.round(unit.maxHp * 1.2);
    if (existing) {
      existing.value = Math.min(cap, Math.round(existing.value + value));
      existing.turns = Math.max(existing.turns, turns);
    } else {
      unit.statuses.push({
        id: `st_${kind}_${++statusIdCounter}`,
        kind,
        turns,
        stacks: 1,
        value: Math.min(cap, Math.round(value)),
        sourceId,
      });
    }
    return true;
  }

  const existing = unit.statuses.find((s) => s.kind === kind);
  if (existing) {
    existing.turns = Math.max(existing.turns, turns);
    if (kind === 'sword_mark') {
      existing.stacks = Math.min(5, existing.stacks + stacks);
    } else {
      existing.value = Math.max(existing.value, value);
      existing.stacks = Math.min(5, existing.stacks + stacks);
    }
  } else {
    unit.statuses.push({
      id: `st_${kind}_${unit.uid}_${unit.statuses.length}`,
      kind,
      turns,
      stacks: Math.min(5, stacks),
      value,
      sourceId,
    });
  }
  if (events) {
    events.push({ type: 'status', targetUid: unit.uid, kind, applied: true, label: STATUS_LABELS[kind] });
  }
  return true;
}

function addRage(unit: BattleUnit, delta: number, events: BattleEvent[]): void {
  if (!unit.alive || delta === 0) return;
  const prev = unit.rage;
  unit.rage = Math.max(0, Math.min(100, unit.rage + Math.round(delta)));
  if (unit.rage !== prev) {
    events.push({ type: 'rage', targetUid: unit.uid, delta: unit.rage - prev, value: unit.rage });
  }
}

function makeEnemyUnit(
  uid: string,
  deityId: string,
  slot: number,
  level: number,
  hpMult = 1,
  atkMult = 1,
  isBoss = false,
): BattleUnit {
  const def = DEITIES[deityId];
  const lvScale = 1 + (level - 1) * 0.088;
  const maxHp = Math.round(def.baseStats.hp * lvScale * hpMult);
  const atk = Math.round(def.baseStats.atk * lvScale * atkMult);
  const armor = Math.round(def.baseStats.def * (1 + (level - 1) * 0.06));
  return {
    uid,
    deityId,
    team: 'enemy',
    slot,
    level,
    stars: isBoss ? 3 : 1,
    realm: Math.min(4, Math.floor(level / 10)),
    skillLv: 1,
    isBoss,
    maxHp,
    hp: maxHp,
    atk,
    def: armor,
    spd: def.baseStats.spd,
    crit: def.baseStats.crit,
    critDmg: def.baseStats.critDmg,
    rage: isBoss ? 65 : 15,
    skillCd: 0,
    alive: true,
    actionGauge: 0,
    statuses: [],
    passiveUsed: false,
    passiveStacks: 0,
    tookDamageLastRound: false,
    telegraph: null,
  };
}

export function createBattleState(
  stage: StageDef,
  formation: Array<string | null>,
  roster: Record<string, OwnedDeity>,
  seed = 1337,
): { state: BattleState; events: BattleEvent[] } {
  const units: BattleUnit[] = [];
  const playerDeityIds: string[] = [];

  for (let slot = 0; slot < 6; slot++) {
    const id = formation[slot];
    if (!id || !roster[id] || !DEITIES[id]) continue;
    const owned = roster[id];
    const stats = computeDeityStats(owned);
    playerDeityIds.push(id);
    units.push({
      uid: `p_${slot}_${id}`,
      deityId: id,
      team: 'player',
      slot,
      level: owned.level,
      stars: owned.stars,
      realm: owned.realm,
      skillLv: owned.skillLv,
      isBoss: false,
      maxHp: stats.hp,
      hp: stats.hp,
      atk: stats.atk,
      def: stats.def,
      spd: stats.spd,
      crit: stats.crit,
      critDmg: stats.critDmg,
      rage: 30, // Start with 30 rage for crisp pacing
      skillCd: 0,
      alive: true,
      actionGauge: 0,
      statuses: [],
      passiveUsed: false,
      passiveStacks: 0,
      tookDamageLastRound: false,
      telegraph: null,
    });
  }

  const enemyDeityIds: string[] = [];
  stage.enemies.forEach((sp, idx) => {
    enemyDeityIds.push(sp.deityId);
    units.push(
      makeEnemyUnit(
        `e_${idx}_${sp.deityId}`,
        sp.deityId,
        sp.slot,
        sp.level,
        sp.hpMult ?? 1,
        sp.atkMult ?? 1,
        Boolean(sp.isBoss),
      ),
    );
  });

  const state: BattleState = {
    stageId: stage.id,
    scene: stage.scene,
    seed,
    rngState: seed | 0,
    round: 1,
    turnCount: 0,
    units,
    playerSynergies: computeSynergies(playerDeityIds),
    enemySynergies: computeSynergies(enemyDeityIds),
    activeUid: null,
    phase: 'awaiting_input',
    winner: null,
    log: [],
  };

  const events: BattleEvent[] = [{ type: 'round_start', round: 1 }];

  // Apply battle-start passives & Faction Synergies!
  const playerPrimTier = getSynergyTier(state, 'player', 'primordial');
  const playerChanTier = getSynergyTier(state, 'player', 'chan');
  const hasZiya = units.some((u) => u.team === 'player' && DEITIES[u.deityId].passive.key === 'ziya_tactics');

  for (const u of units) {
    const def = DEITIES[u.deityId];
    if (u.team === 'player') {
      if (playerPrimTier >= 1) {
        const sh = Math.round(u.maxHp * 0.14);
        addStatus(u, 'shield', 3, sh, 'synergy_primordial');
        events.push({ type: 'shield', sourceUid: u.uid, targetUid: u.uid, amount: sh });
      }
      if (playerChanTier >= 1) {
        u.crit = Math.min(0.95, u.crit + 0.15);
        addRage(u, 25, events);
      }
      if (hasZiya) {
        u.actionGauge += 200;
      }
    }
    if (def.passive.key === 'pangu_bastion') {
      const sh = Math.round(u.maxHp * 0.22);
      addStatus(u, 'shield', 3, sh, u.uid);
      events.push({ type: 'shield', sourceUid: u.uid, targetUid: u.uid, amount: sh });
    }
  }

  // Advance to first player decision (or enemy actions until first player unit acts)
  advanceUntilPlayerInput(state, events);
  return { state, events };
}

export function getSkillForUnit(unit: BattleUnit, kind: 'basic' | 'skill' | 'ultimate'): SkillSpec {
  const def = DEITIES[unit.deityId];
  if (kind === 'ultimate') return def.ultimate;
  if (kind === 'skill') return def.skill;
  return def.basic;
}

export function canCastSkill(unit: BattleUnit, kind: 'basic' | 'skill' | 'ultimate'): boolean {
  if (!unit.alive) return false;
  const sealed = Boolean(getStatus(unit, 'seal'));
  if (kind === 'basic') return true;
  if (sealed) return false;
  if (kind === 'skill') return unit.skillCd <= 0;
  return unit.rage >= 100;
}

/**
 * Computes strictly legal primary target UIDs for a unit + skill, enforcing
 * Front-Row protection, Taunt rules, and Yang Jian's Taunt/Frontline bypass!
 */
export function getValidTargets(state: BattleState, caster: BattleUnit, skill: SkillSpec): BattleUnit[] {
  const allies = state.units.filter((u) => u.alive && u.team === caster.team);
  const enemies = state.units.filter((u) => u.alive && u.team !== caster.team);

  if (skill.target === 'self') return [caster];
  if (skill.target === 'all_allies' || skill.target === 'ally_single') return allies;
  if (skill.target === 'lowest_ally') {
    return allies.length ? [[...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]] : [];
  }
  if (skill.target === 'all_enemies' || skill.target === 'random_enemies') return enemies;

  const def = DEITIES[caster.deityId];
  const ignoresTaunt = def.passive.key === 'yangjian_pupil';

  // Check enemy taunt first
  if (!ignoresTaunt) {
    const taunters = enemies.filter((e) => Boolean(getStatus(e, 'taunt')));
    if (taunters.length > 0) return taunters;
  }

  // Enforce Front-Row protection for non-piercing melee attacks
  const canPierce = Boolean(skill.pierceFront) || skill.target === 'any_enemy' || ignoresTaunt;
  if (!canPierce) {
    const frontEnemies = enemies.filter((e) => isFrontRow(e.team, e.slot));
    if (frontEnemies.length > 0) return frontEnemies;
  }
  return enemies;
}

function expandSkillTargets(
  state: BattleState,
  caster: BattleUnit,
  skill: SkillSpec,
  primary: BattleUnit,
): BattleUnit[] {
  const enemies = state.units.filter((u) => u.alive && u.team !== caster.team);
  const allies = state.units.filter((u) => u.alive && u.team === caster.team);

  switch (skill.target) {
    case 'self':
      return [caster];
    case 'ally_single':
    case 'lowest_ally':
      return [primary];
    case 'all_allies':
      return allies;
    case 'all_enemies':
      return enemies;
    case 'enemy_row': {
      const row = getRowIndex(primary.slot);
      const list = enemies.filter((e) => getRowIndex(e.slot) === row);
      return list.length ? list : [primary];
    }
    case 'enemy_col': {
      const col = getColIndex(primary.slot);
      const list = enemies.filter((e) => getColIndex(e.slot) === col);
      // Order primary target first
      list.sort((a, b) => (a.uid === primary.uid ? -1 : b.uid === primary.uid ? 1 : 0));
      return list.length ? list : [primary];
    }
    case 'random_enemies': {
      const hits = skill.hits ?? 3;
      const out: BattleUnit[] = [];
      for (let i = 0; i < hits; i++) {
        if (i === 0 && primary.alive) {
          out.push(primary);
        } else {
          const alive = enemies.filter((e) => e.alive);
          if (!alive.length) break;
          out.push(alive[Math.floor(nextRand(state) * alive.length) % alive.length]);
        }
      }
      return out;
    }
    default:
      return [primary];
  }
}

function breakBossTelegraphIfApplicable(
  target: BattleUnit,
  reason: string,
  events: BattleEvent[],
): void {
  if (!target.telegraph) return;
  target.telegraph = null;
  addStatus(target, 'def_down', 2, 0.25, 'break', 1, events);
  events.push({ type: 'telegraph_broken', uid: target.uid, reason });
}

function applyDamageStep(
  state: BattleState,
  attacker: BattleUnit,
  target: BattleUnit,
  rawMult: number,
  skill: SkillSpec,
  events: BattleEvent[],
  opts: { isCounter?: boolean; isDot?: boolean; isTrue?: boolean; hitScale?: number; isAoE?: boolean } = {},
): { dealt: number; killed: boolean; crit: boolean } {
  if (!target.alive) return { dealt: 0, killed: false, crit: false };

  const atkDef = DEITIES[attacker.deityId];
  const tgtDef = DEITIES[target.deityId];
  const skillScale = 1 + (attacker.skillLv - 1) * 0.09;
  const effAtk = getEffectiveAtk(attacker);

  // Defense mitigation (true damage ignores 80% def)
  const defDown = getStatus(target, 'def_down')?.value ?? 0;
  const effDef = Math.max(0, target.def * (1 - defDown));
  const defFactor = opts.isTrue ? 1.0 : 320 / (320 + effDef * 1.15);

  // Five-Element modifier
  const elem = getElementModifier(atkDef.element, tgtDef.element);

  // Column Alignment focus bonus (+12% on direct single/col duel!)
  const sameCol = !opts.isAoE && !opts.isDot && getColIndex(attacker.slot) === getColIndex(target.slot);
  const colMult = sameCol ? 1.12 : 1.0;

  // Back-row AoE protection (-20% AoE damage to back row!)
  const backRowMult = opts.isAoE && !isFrontRow(target.team, target.slot) ? 0.8 : 1.0;

  // Front-row Formation Discipline: Tanks fortify the frontline (-18% dmg), exposed squishies take +18% dmg!
  let posMult = 1.0;
  if (!opts.isDot && isFrontRow(target.team, target.slot)) {
    if (tgtDef.role === 'tank') posMult = 0.82;
    else if (tgtDef.role === 'support' || tgtDef.role === 'mage' || tgtDef.role === 'assassin') posMult = 1.18;
  }

  // Synergy modifiers
  let synMult = 1.0;
  if (getSynergyTier(state, attacker.team, 'primordial') >= 2 && getShieldTotal(attacker) > 0) {
    synMult += 0.25;
  }
  const jieTier = getSynergyTier(state, attacker.team, 'jie');
  if (jieTier >= 1) {
    const debuffCount = target.statuses.filter((s) => DEBUFF_KINDS.has(s.kind)).length;
    synMult += debuffCount * 0.09 + (jieTier >= 2 && debuffCount > 0 ? 0.15 : 0);
  }
  if (skill.kind === 'ultimate' && getSynergyTier(state, attacker.team, 'west') >= 2) {
    synMult += 0.3;
  }
  // Yunxiao passive: team takes -18% ultimate damage
  if (skill.kind === 'ultimate') {
    const hasYunxiao = state.units.some(
      (u) => u.alive && u.team === target.team && DEITIES[u.deityId].passive.key === 'yunxiao_array',
    );
    if (hasYunxiao) synMult *= 0.82;
  }

  // Passive damage bonuses
  if (atkDef.passive.key === 'tongtian_marks') {
    const marks = getStatus(target, 'sword_mark')?.stacks ?? 0;
    synMult += marks * 0.12;
  }
  if (atkDef.passive.key === 'leizhenzi_wings' && getStatus(target, 'shock')) {
    synMult += 0.25;
  }
  if (atkDef.passive.key === 'zhao_pearls' && skill.kind === 'ultimate') {
    synMult += attacker.passiveStacks * 0.1;
  }
  if (skill.executeThreshold && target.hp / target.maxHp <= skill.executeThreshold) {
    synMult += 0.4;
  }
  // Boss Wen Zhong Thunder Lord: guaranteed thunder crit & +35% dmg vs shocked targets on Ult!
  const wenThunderCrit =
    atkDef.id === 'boss_wenzhong' && skill.kind === 'ultimate' && Boolean(getStatus(target, 'shock'));
  if (wenThunderCrit) {
    synMult += 0.35;
  }

  // Critical roll
  let critRate = attacker.crit;
  if (atkDef.passive.key === 'yangjian_pupil' && target.hp / target.maxHp < 0.5) {
    critRate += 0.35;
  }
  const crit = !opts.isDot && (wenThunderCrit || nextRand(state) < Math.min(0.95, critRate));
  let critMult = 1.0;
  if (crit) {
    const weakBonus = getStatus(target, 'weak_spot')?.value ?? 0;
    critMult = attacker.critDmg + weakBonus;
  }

  let dmg = effAtk * rawMult * (opts.hitScale ?? 1) * skillScale * defFactor * elem.mult * colMult * backRowMult * posMult * synMult * critMult;
  // Subtle deterministic variance +-4%
  dmg *= 0.96 + nextRand(state) * 0.08;
  dmg = Math.max(12, Math.round(dmg));

  // Shield absorption (unless ignoreShield!)
  let shieldAbsorbed = 0;
  const hadShield = getShieldTotal(target) > 0;
  if (!skill.ignoreShield && !opts.isTrue && hadShield) {
    let sbMult = skill.shieldBreakerMult ?? 1.0;
    if (atkDef.element === 'thunder') sbMult *= 1.2;
    let remaining = dmg;
    for (const s of target.statuses) {
      if (s.kind !== 'shield' || s.value <= 0) continue;
      const effectiveBreak = Math.round(remaining * sbMult);
      if (s.value >= effectiveBreak) {
        s.value -= effectiveBreak;
        shieldAbsorbed += remaining;
        remaining = 0;
        break;
      } else {
        const consumedRaw = Math.round(s.value / sbMult);
        shieldAbsorbed += consumedRaw;
        remaining = Math.max(0, remaining - consumedRaw);
        s.value = 0;
      }
    }
    target.statuses = target.statuses.filter((s) => !(s.kind === 'shield' && s.value <= 0));
    dmg = remaining;
    // Breaking a boss's shield while telegraphing cancels its charge!
    if (hadShield && getShieldTotal(target) <= 0 && target.telegraph) {
      breakBossTelegraphIfApplicable(target, '护盾击碎 · 蓄力瓦解！', events);
    }
  }

  target.hp = Math.max(0, target.hp - dmg);
  target.tookDamageLastRound = true;

  events.push({
    type: 'damage',
    sourceUid: attacker.uid,
    targetUid: target.uid,
    amount: dmg,
    shieldAbsorbed,
    crit,
    elementMod: elem.label,
    isTrue: opts.isTrue,
    isCounter: opts.isCounter,
    isDot: opts.isDot,
    columnBonus: sameCol,
  });

  // Lifesteal
  if (skill.lifesteal && dmg > 0 && attacker.alive) {
    const heal = Math.round(dmg * skill.lifesteal);
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    events.push({ type: 'heal', sourceUid: attacker.uid, targetUid: attacker.uid, amount: heal });
  }

  // On-hit rage & passives
  if (!opts.isDot) {
    addRage(target, target.isBoss ? 10 : 14, events);
    if (crit && atkDef.id === 'sun_wukong' && skill.kind === 'basic') {
      addRage(attacker, 15, events);
    }
    if (crit && atkDef.passive.key === 'nezha_lotus') {
      addStatus(attacker, 'spd_up', 2, 0.18, attacker.uid, 1, events);
      addStatus(attacker, 'atk_up', 2, 0.12, attacker.uid, 1, events);
    }
    if (tgtDef.passive.key === 'pangu_bastion') {
      target.passiveStacks = Math.min(5, target.passiveStacks + 1);
    }
    if (tgtDef.passive.key === 'zhao_pearls') {
      target.passiveStacks = Math.min(6, target.passiveStacks + 1);
    }
    // West Journey 2-piece: front row hit grants team +10 rage
    if (isFrontRow(target.team, target.slot) && getSynergyTier(state, target.team, 'west') >= 1) {
      for (const ally of state.units) {
        if (ally.alive && ally.team === target.team) addRage(ally, 10, events);
      }
    }
    // Tongtian passive: any enemy taking damage gains Sword Mark if Tongtian is on attacker's team
    const hasTongtian = state.units.some(
      (u) => u.alive && u.team === attacker.team && DEITIES[u.deityId].passive.key === 'tongtian_marks',
    );
    if (hasTongtian && target.alive) {
      addStatus(target, 'sword_mark', 4, 1, attacker.uid, 1);
    }
    // Jie 4-piece: basic attack applies def_down
    if (skill.kind === 'basic' && getSynergyTier(state, attacker.team, 'jie') >= 2 && target.alive) {
      addStatus(target, 'def_down', 2, 0.15, attacker.uid, 1, events);
    }
    // Boss Luohou Phase 2 threshold at 50% HP!
    if (tgtDef.passive.key === 'boss_chaos_core' && !target.passiveUsed && target.hp > 0 && target.hp <= target.maxHp * 0.5) {
      target.passiveUsed = true;
      const sh = Math.round(target.maxHp * 0.24);
      addStatus(target, 'shield', 3, sh, target.uid);
      events.push({ type: 'shield', sourceUid: target.uid, targetUid: target.uid, amount: sh });
      target.telegraph = {
        skillName: '十二品灭世黑莲',
        desc: '罗睺半血苏醒！下回合将引爆全屏灭世黑莲，击碎护盾或控怒打断！',
        targetSlots: [0, 1, 2, 3, 4, 5],
        turnsLeft: 1,
        counterHint: '使用破盾、眩晕或云霄混元金斗打断！',
        vfx: 'boss_chaos_lotus',
        power: 2.35,
      };
      events.push({ type: 'telegraph_set', uid: target.uid, telegraph: target.telegraph });
    }
  }

  // DEATH INTERCEPTION CHECK (Ancient Beast architectural lesson: BEFORE dying!)
  if (target.hp <= 0) {
    // 1. Sun Wukong 72 Transformations Clone
    if (tgtDef.passive.key === 'wukong_72' && !target.passiveUsed) {
      target.passiveUsed = true;
      const rev = Math.round(target.maxHp * 0.35);
      target.hp = rev;
      addRage(target, 50, events);
      events.push({ type: 'death_intercept', targetUid: target.uid, label: '七十二变·毫毛替身！', healAmount: rev });
      return { dealt: dmg, killed: false, crit };
    }
    // 2. Nuwa Sky-Mend Undying protection
    const undying = getStatus(target, 'undying');
    if (undying) {
      target.statuses = target.statuses.filter((s) => s.kind !== 'undying');
      const rev = Math.round(target.maxHp * 0.25);
      target.hp = rev;
      events.push({ type: 'death_intercept', targetUid: target.uid, label: '五色补天·免死！', healAmount: rev });
      return { dealt: dmg, killed: false, crit };
    }

    target.alive = false;
    target.telegraph = null;
    events.push({ type: 'death', targetUid: target.uid, killerUid: attacker.uid });
    return { dealt: dmg, killed: true, crit };
  }

  // POST-DAMAGE REACTIONS (strictly guarded by !opts.isCounter && !opts.isDot to prevent loops!)
  if (!opts.isCounter && !opts.isDot && attacker.alive && target.alive) {
    // Shock conduction: bonus thunder zap!
    const shock = getStatus(target, 'shock');
    if (shock && dmg > 0) {
      const zap = Math.max(15, Math.round(effAtk * shock.value));
      target.hp = Math.max(1, target.hp - zap);
      events.push({
        type: 'damage',
        sourceUid: attacker.uid,
        targetUid: target.uid,
        amount: zap,
        shieldAbsorbed: 0,
        crit: false,
        elementMod: 'neutral',
        isCounter: true,
      });
    }
    // Shiji & Thorns reflection
    const thornsVal = (getStatus(target, 'thorns')?.value ?? 0) + (tgtDef.passive.key === 'shiji_thorns' ? 0.2 : 0);
    if (thornsVal > 0 && dmg > 0) {
      const ref = Math.max(10, Math.round(dmg * thornsVal));
      attacker.hp = Math.max(1, attacker.hp - ref);
      events.push({
        type: 'damage',
        sourceUid: target.uid,
        targetUid: attacker.uid,
        amount: ref,
        shieldAbsorbed: 0,
        crit: false,
        elementMod: 'neutral',
        isCounter: true,
      });
    }
    // Zhu Bajie passive self-heal + 45% counterattack!
    if (tgtDef.passive.key === 'bajie_counter') {
      const heal = Math.round(target.maxHp * 0.04);
      target.hp = Math.min(target.maxHp, target.hp + heal);
      events.push({ type: 'heal', sourceUid: target.uid, targetUid: target.uid, amount: heal });
      if (nextRand(state) < 0.45 && attacker.alive) {
        applyDamageStep(state, target, attacker, 0.7, tgtDef.basic, events, { isCounter: true });
      }
    }
  }

  return { dealt: dmg, killed: false, crit };
}

function checkBattleEnd(state: BattleState, events: BattleEvent[]): boolean {
  const playerAlive = state.units.some((u) => u.alive && u.team === 'player');
  const enemyAlive = state.units.some((u) => u.alive && u.team === 'enemy');
  if (!enemyAlive) {
    state.phase = 'finished';
    state.winner = 'player';
    state.activeUid = null;
    events.push({ type: 'battle_end', winner: 'player', rounds: state.round });
    return true;
  }
  if (!playerAlive) {
    state.phase = 'finished';
    state.winner = 'enemy';
    state.activeUid = null;
    events.push({ type: 'battle_end', winner: 'enemy', rounds: state.round });
    return true;
  }
  return false;
}

function executeSkillInternal(
  state: BattleState,
  caster: BattleUnit,
  skill: SkillSpec,
  primaryTarget: BattleUnit,
  events: BattleEvent[],
): void {
  const casterDef = DEITIES[caster.deityId];
  const targets = expandSkillTargets(state, caster, skill, primaryTarget);
  const isAoE = skill.target === 'all_enemies' || skill.target === 'enemy_row';

  if (skill.kind === 'ultimate') {
    caster.rage = 0;
    events.push({ type: 'rage', targetUid: caster.uid, delta: -100, value: 0 });
  } else {
    if (skill.kind === 'skill') caster.skillCd = skill.cooldown;
    addRage(caster, skill.rageGain, events);
  }
  if (casterDef.passive.key === 'zhao_pearls') {
    caster.passiveStacks = Math.min(6, caster.passiveStacks + 1);
  }

  events.push({
    type: 'cast',
    casterUid: caster.uid,
    deityId: caster.deityId,
    skillKind: skill.kind,
    skillName: skill.name,
    vfx: skill.vfx,
    targetUids: targets.map((t) => t.uid),
  });

  // Self statuses
  if (skill.statuses) {
    for (const st of skill.statuses) {
      if (st.onSelf) {
        addStatus(caster, st.kind, st.turns, st.value, caster.uid, st.stacks ?? 1, events);
      }
    }
  }
  if (skill.selfShieldMaxHpRatio && skill.selfShieldMaxHpRatio > 0) {
    const sh = Math.round(caster.maxHp * skill.selfShieldMaxHpRatio);
    addStatus(caster, 'shield', 2, sh, caster.uid);
    events.push({ type: 'shield', sourceUid: caster.uid, targetUid: caster.uid, amount: sh });
  }
  if (skill.shieldRatio && (skill.target === 'self' || skill.target === 'front_enemy' || skill.target === 'enemy_row')) {
    const sh = Math.round(getEffectiveAtk(caster) * skill.shieldRatio);
    addStatus(caster, 'shield', 2, sh, caster.uid);
    events.push({ type: 'shield', sourceUid: caster.uid, targetUid: caster.uid, amount: sh });
  }
  if (skill.selfHealMaxHpRatio && skill.selfHealMaxHpRatio > 0 && caster.alive) {
    const heal = Math.round(caster.maxHp * skill.selfHealMaxHpRatio);
    caster.hp = Math.min(caster.maxHp, caster.hp + heal);
    events.push({ type: 'heal', sourceUid: caster.uid, targetUid: caster.uid, amount: heal });
  }

  // Offensive damage hits
  if (skill.power > 0) {
    const hits = skill.target === 'random_enemies' ? 1 : (skill.hits ?? 1);
    const hitScale = skill.target === 'random_enemies' ? 1 / Math.max(1, targets.length) : 1 / hits;
    for (const t of targets) {
      if (!t.alive || t.team === caster.team) continue;
      for (let h = 0; h < hits; h++) {
        if (!t.alive) break;
        const isTrue = casterDef.id === 'pangu' && skill.kind === 'ultimate';
        applyDamageStep(state, caster, t, skill.power, skill, events, { isTrue, hitScale, isAoE });
      }
      if (!t.alive) continue;

      // Tongtian ultimate detonates Sword Marks!
      if (casterDef.id === 'tongtian' && skill.kind === 'ultimate') {
        const mk = getStatus(t, 'sword_mark');
        if (mk && mk.stacks > 0) {
          const bonus = mk.stacks * 0.28;
          t.statuses = t.statuses.filter((s) => s.kind !== 'sword_mark');
          applyDamageStep(state, caster, t, bonus, skill, events, { isTrue: true, isCounter: true });
        }
      }
      // Nezha ultimate detonates Burn!
      if (casterDef.id === 'nezha' && skill.kind === 'ultimate') {
        const brn = getStatus(t, 'burn');
        if (brn && t.alive) {
          applyDamageStep(state, caster, t, 0.55, skill, events, { isCounter: true });
        }
      }

      if (!t.alive) continue;

      // Dispel enemy buffs
      if (skill.dispelCount && skill.dispelCount > 0) {
        let removed = 0;
        t.statuses = t.statuses.filter((s) => {
          if (removed < skill.dispelCount! && BUFF_KINDS.has(s.kind)) {
            removed++;
            return false;
          }
          return true;
        });
      }

      // Rage drain / steal (breaks boss telegraph if >= 40 drained!)
      if (skill.rageDrain && skill.rageDrain > 0) {
        const drained = Math.min(t.rage, skill.rageDrain);
        addRage(t, -skill.rageDrain, events);
        if (skill.rageSteal && drained > 0 && caster.alive) {
          addRage(caster, drained, events);
        }
        if (skill.rageDrain >= 40 && t.telegraph) {
          breakBossTelegraphIfApplicable(t, '混元消怒 · 蓄力溃散！', events);
        }
      }

      // Apply target debuffs (stun / seal breaks boss telegraph!)
      if (skill.statuses) {
        for (const st of skill.statuses) {
          if (st.onSelf) continue;
          if (st.primaryOnly && t.uid !== primaryTarget.uid) continue;
          // Boss resists random stun slightly unless 100% chance (like Nezha ult)
          const chance = st.chance ?? 1.0;
          const bossResist = t.isBoss && st.kind === 'stun' && chance < 1.0 ? 0.72 : 1.0;
          if (nextRand(state) <= chance * bossResist) {
            addStatus(t, st.kind, st.turns, st.value, caster.uid, st.stacks ?? 1, events);
            if ((st.kind === 'stun' || st.kind === 'seal') && t.telegraph) {
              breakBossTelegraphIfApplicable(t, `${STATUS_LABELS[st.kind]}打断蓄力！`, events);
            }
          }
        }
      }
      // Pangu Ult always interrupts boss telegraph!
      if (casterDef.id === 'pangu' && skill.kind === 'ultimate' && t.telegraph) {
        breakBossTelegraphIfApplicable(t, '开天辟地 · 强行破阵！', events);
      }
    }

    // Leizhenzi Ult: secondary chain-lightning strike against ALL OTHER shocked enemies!
    if (casterDef.id === 'leizhenzi' && skill.kind === 'ultimate') {
      const shockedOthers = state.units.filter(
        (u) => u.alive && u.team !== caster.team && u.uid !== primaryTarget.uid && Boolean(getStatus(u, 'shock')),
      );
      for (const sEnemy of shockedOthers) {
        applyDamageStep(state, caster, sEnemy, 0.72, skill, events, { isCounter: true });
      }
    }

    // Boss Li Jing Ult: guaranteed 2-turn Pagoda Seal on the highest-ATK living opponent!
    if (casterDef.id === 'boss_lijing' && skill.kind === 'ultimate') {
      const topOpp = state.units
        .filter((u) => u.alive && u.team !== caster.team)
        .sort((a, b) => getEffectiveAtk(b) - getEffectiveAtk(a))[0];
      if (topOpp) {
        addStatus(topOpp, 'seal', 2, 1, caster.uid, 1, events);
      }
    }
  }

  // Allied heals / shields / buffs / cleanse / rage grant
  const hasAllySideEffect = Boolean(skill.healRatio || skill.rageGrant || (skill.allyStatuses && skill.allyStatuses.length > 0));
  const allyTargets =
    skill.target === 'all_allies' || skill.target === 'ally_single' || skill.target === 'lowest_ally'
      ? targets
      : hasAllySideEffect
        ? skill.target === 'all_enemies'
          ? state.units.filter((u) => u.alive && u.team === caster.team)
          : state.units
              .filter((u) => u.alive && u.team === caster.team)
              .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)
              .slice(0, 1)
        : [];

  for (const ally of allyTargets) {
    if (!ally.alive) continue;
    if (skill.healRatio && skill.healRatio > 0) {
      const heal = Math.round(getEffectiveAtk(caster) * skill.healRatio * (1 + (caster.skillLv - 1) * 0.08));
      const actual = Math.min(ally.maxHp - ally.hp, heal);
      ally.hp += actual;
      events.push({ type: 'heal', sourceUid: caster.uid, targetUid: ally.uid, amount: heal });
    }
    if (skill.shieldRatio && (skill.target === 'all_allies' || skill.target === 'lowest_ally' || skill.target === 'ally_single')) {
      const sh = Math.round(getEffectiveAtk(caster) * skill.shieldRatio);
      addStatus(ally, 'shield', 2, sh, caster.uid);
      events.push({ type: 'shield', sourceUid: caster.uid, targetUid: ally.uid, amount: sh });
    }
    if (skill.cleanseCount && skill.cleanseCount > 0) {
      let cleaned = 0;
      ally.statuses = ally.statuses.filter((s) => {
        if (cleaned < skill.cleanseCount! && DEBUFF_KINDS.has(s.kind)) {
          cleaned++;
          return false;
        }
        return true;
      });
    }
    if (skill.rageGrant && skill.rageGrant > 0) {
      addRage(ally, skill.rageGrant, events);
    }
    if (skill.statuses && (skill.target === 'all_allies' || skill.target === 'ally_single' || skill.target === 'lowest_ally')) {
      for (const st of skill.statuses) {
        if (!st.onSelf && BUFF_KINDS.has(st.kind)) {
          addStatus(ally, st.kind, st.turns, st.value, caster.uid, st.stacks ?? 1, events);
        }
      }
    }
    if (skill.allyStatuses) {
      for (const st of skill.allyStatuses) {
        if (nextRand(state) <= (st.chance ?? 1.0)) {
          addStatus(ally, st.kind, st.turns, st.value, caster.uid, st.stacks ?? 1, events);
        }
      }
    }
  }

  // Yuanshi passive: ally skill/ult fuels Yuanshi's Qi!
  if (skill.kind !== 'basic') {
    for (const u of state.units) {
      if (u.alive && u.team === caster.team && u.uid !== caster.uid && DEITIES[u.deityId].passive.key === 'yuanshi_qi') {
        u.passiveStacks = Math.min(4, u.passiveStacks + 1);
        addRage(u, 12, events);
      }
    }
  }

  // Chan 4-piece synergy: casting Ultimate triggers bonus celestial lightning splash!
  if (skill.kind === 'ultimate' && getSynergyTier(state, caster.team, 'chan') >= 2) {
    const aliveEnemies = state.units.filter((u) => u.alive && u.team !== caster.team);
    if (aliveEnemies.length > 0) {
      const zapTarget = aliveEnemies[Math.floor(nextRand(state) * aliveEnemies.length) % aliveEnemies.length];
      applyDamageStep(state, caster, zapTarget, 0.45, skill, events, { isCounter: true });
    }
  }
}

function startUnitTurn(state: BattleState, unit: BattleUnit, events: BattleEvent[]): boolean {
  const def = DEITIES[unit.deityId];
  events.push({ type: 'turn_start', uid: unit.uid, round: state.round });

  if (unit.skillCd > 0) unit.skillCd -= 1;

  // Primordial 4-piece regen
  if (getSynergyTier(state, unit.team, 'primordial') >= 2) {
    const heal = Math.round(unit.maxHp * 0.06);
    unit.hp = Math.min(unit.maxHp, unit.hp + heal);
    events.push({ type: 'heal', sourceUid: unit.uid, targetUid: unit.uid, amount: heal });
  }
  // West 3-piece cleanse 1 debuff
  if (getSynergyTier(state, unit.team, 'west') >= 2) {
    const idx = unit.statuses.findIndex((s) => DEBUFF_KINDS.has(s.kind));
    if (idx >= 0) unit.statuses.splice(idx, 1);
  }
  // Nuwa passive: shield lowest ally
  if (def.passive.key === 'nuwa_nurture') {
    const lowest = state.units
      .filter((u) => u.alive && u.team === unit.team)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (lowest) {
      const sh = Math.round(getEffectiveAtk(unit) * 0.75);
      addStatus(lowest, 'shield', 2, sh, unit.uid);
      events.push({ type: 'shield', sourceUid: unit.uid, targetUid: lowest.uid, amount: sh });
    }
  }
  // Baize passive: mark highest ATK enemy Weak Spot
  if (def.passive.key === 'baize_wisdom') {
    const topEnemy = state.units
      .filter((u) => u.alive && u.team !== unit.team)
      .sort((a, b) => getEffectiveAtk(b) - getEffectiveAtk(a))[0];
    if (topEnemy) addStatus(topEnemy, 'weak_spot', 2, 0.28, unit.uid, 1, events);
  }
  // Bull Demon King stacking rage
  if (def.passive.key === 'boss_bull_rage') {
    unit.passiveStacks = Math.min(6, unit.passiveStacks + 1);
  }
  // Ao Bing Dragon Scale passive: every 2 turns forge a water dragon shield!
  if (def.passive.key === 'boss_dragon_scale') {
    unit.passiveStacks += 1;
    if (unit.passiveStacks % 2 === 0 && !getStatus(unit, 'stun')) {
      const sh = Math.round(unit.maxHp * 0.12);
      addStatus(unit, 'shield', 2, sh, unit.uid);
      events.push({ type: 'shield', sourceUid: unit.uid, targetUid: unit.uid, amount: sh });
    }
  }
  // Li Jing Pagoda Seal & Wen Zhong Thunder Lord cycle counters
  if (def.passive.key === 'boss_pagoda_seal' || def.passive.key === 'boss_thunder_lord') {
    unit.passiveStacks += 1;
  }

  // Burn DoT tick
  const burn = getStatus(unit, 'burn');
  if (burn && unit.alive) {
    const src = state.units.find((u) => u.uid === burn.sourceId) ?? unit;
    applyDamageStep(state, src, unit, burn.value, DEITIES[src.deityId].basic, events, { isDot: true });
    if (!unit.alive) return false;
  }

  // Stun check
  if (getStatus(unit, 'stun')) {
    events.push({ type: 'stunned', uid: unit.uid, reason: '受束缚/眩晕影响，跳过本回合！' });
    endUnitTurn(state, unit, events);
    return false;
  }

  return true;
}

function endUnitTurn(state: BattleState, unit: BattleUnit, events: BattleEvent[]): void {
  const def = DEITIES[unit.deityId];
  if (unit.alive && def.passive.key === 'wujing_calm') {
    const lowest = state.units
      .filter((u) => u.alive && u.team === unit.team)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (lowest) {
      const heal = Math.round(getEffectiveAtk(unit) * 0.55);
      lowest.hp = Math.min(lowest.maxHp, lowest.hp + heal);
      events.push({ type: 'heal', sourceUid: unit.uid, targetUid: lowest.uid, amount: heal });
    }
  }

  // Tick status durations down
  for (const s of unit.statuses) {
    s.turns -= 1;
  }
  unit.statuses = unit.statuses.filter((s) => s.turns > 0);
  unit.tookDamageLastRound = false;
}

function chooseAiAction(state: BattleState, unit: BattleUnit, events: BattleEvent[]): { skill: SkillSpec; target: BattleUnit } {
  const def = DEITIES[unit.deityId];

  // If Boss has an active telegraph that survived to its turn -> UNLEASH IT!
  if (unit.isBoss && unit.telegraph) {
    const tele = unit.telegraph;
    unit.telegraph = null;
    const ult = def.ultimate;
    const enemies = state.units.filter((u) => u.alive && u.team !== unit.team);
    const chosenTarget =
      enemies.find((e) => tele.targetSlots.includes(e.slot)) ??
      enemies[0] ??
      unit;
    return { skill: { ...ult, power: tele.power, name: tele.skillName }, target: chosenTarget };
  }

  // Boss Telegraph Setup (1 turn BEFORE unleashing big ultimate!)
  const pagodaCycleReady = def.passive.key === 'boss_pagoda_seal' && unit.passiveStacks >= 3;
  const thunderCycleReady = def.passive.key === 'boss_thunder_lord' && unit.passiveStacks >= 2;
  if (unit.isBoss && !getStatus(unit, 'seal') && (unit.rage >= 60 || pagodaCycleReady || thunderCycleReady)) {
    const enemies = state.units.filter((u) => u.alive && u.team !== unit.team);
    if (def.id === 'boss_niumowang') {
      // Lock the most populated player column!
      const colScore = [0, 1, 2].map((col) => enemies.filter((e) => getColIndex(e.slot) === col).length);
      const bestCol = colScore.indexOf(Math.max(...colScore));
      unit.telegraph = {
        skillName: '混天裂地斩',
        desc: `锁定第${bestCol + 1}列蓄力重劈！下回合将毁灭该列！`,
        targetSlots: [bestCol, bestCol + 3],
        turnsLeft: 1,
        counterHint: '使用眩晕、清怒或前排护盾/免死化解！',
        vfx: 'boss_cleave',
        power: 3.95,
      };
    } else if (def.id === 'boss_aobing') {
      // Ao Bing immediately raises his breakable Dragon Water Shield on telegraph!
      const sh = Math.round(unit.maxHp * 0.14);
      addStatus(unit, 'shield', 2, sh, unit.uid);
      events.push({ type: 'shield', sourceUid: unit.uid, targetUid: unit.uid, amount: sh });
      unit.telegraph = {
        skillName: '覆海惊涛',
        desc: '蓄力东海龙盾与全屏惊涛！击碎水盾可打断！',
        targetSlots: [0, 1, 2, 3, 4, 5],
        turnsLeft: 1,
        counterHint: '集火破盾（后羿/悟空/雷系）或眩晕打断！',
        vfx: 'boss_tidal',
        power: 2.35,
      };
    } else if (def.id === 'boss_lijing') {
      unit.passiveStacks = 0;
      const topAtk = [...enemies].sort((a, b) => getEffectiveAtk(b) - getEffectiveAtk(a))[0];
      const targetName = topAtk ? DEITIES[topAtk.deityId].name : '主力';
      unit.telegraph = {
        skillName: '玲珑宝塔镇压',
        desc: `玲珑金塔锁定最高攻核心「${targetName}」！下回合全体重压并封法2回合！`,
        targetSlots: topAtk ? [topAtk.slot] : [0, 1, 2, 3, 4, 5],
        turnsLeft: 1,
        counterHint: '可用眩晕、清怒打断，或备好净化/护盾保护核心！',
        vfx: 'boss_pagoda',
        power: 2.15,
      };
    } else if (def.id === 'boss_wenzhong') {
      unit.passiveStacks = 0;
      const shockedSlots = enemies.filter((e) => Boolean(getStatus(e, 'shock'))).map((e) => e.slot);
      unit.telegraph = {
        skillName: '九天应元雷劫',
        desc:
          shockedSlots.length > 0
            ? `雷域张开！场上${shockedSlots.length}名感电单位下回合将遭必暴天雷连锁重创！`
            : '九天雷域蓄力！下回合紫霄神雷轰击全场，感电单位必暴！',
        targetSlots: shockedSlots.length > 0 ? shockedSlots : [0, 1, 2, 3, 4, 5],
        turnsLeft: 1,
        counterHint: '净化感电或用眩晕/清怒打断蓄力！',
        vfx: 'boss_thunder_array',
        power: 2.25,
      };
    } else {
      unit.telegraph = {
        skillName: def.ultimate.name,
        desc: `Boss正在蓄力终极绝技「${def.ultimate.name}」，下回合释放！`,
        targetSlots: [0, 1, 2, 3, 4, 5],
        turnsLeft: 1,
        counterHint: '保留护盾、清怒或眩晕绝技打断蓄力！',
        vfx: def.ultimate.vfx,
        power: def.ultimate.power * 1.25,
      };
    }
    // Use skill or basic on telegraph turn to charge & shield
    const prepSkill = canCastSkill(unit, 'skill') ? def.skill : def.basic;
    const valid = getValidTargets(state, unit, prepSkill);
    return { skill: prepSkill, target: valid[0] ?? unit };
  }

  // Standard AI priority: Ultimate > Skill > Basic
  const skill: SkillSpec = canCastSkill(unit, 'ultimate')
    ? def.ultimate
    : canCastSkill(unit, 'skill')
      ? def.skill
      : def.basic;

  const valid = getValidTargets(state, unit, skill);
  // Smart target preference: allies -> lowest HP; enemies -> lowest HP or squishy backline if pierce
  let target = valid[0] ?? unit;
  if (valid.length > 1) {
    if (skill.target === 'ally_single' || skill.target === 'lowest_ally') {
      target = [...valid].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    } else {
      target = [...valid].sort((a, b) => a.hp - b.hp)[0];
    }
  }
  return { skill, target };
}

function tickAtbToNextActor(state: BattleState, events: BattleEvent[]): BattleUnit | null {
  const alive = state.units.filter((u) => u.alive);
  if (alive.length === 0) return null;

  // Step ATB deterministically until at least one unit reaches 1000
  let guard = 0;
  while (guard++ < 200) {
    const ready = alive.filter((u) => u.actionGauge >= 1000);
    if (ready.length > 0) {
      ready.sort((a, b) => b.actionGauge - a.actionGauge || getEffectiveSpd(b) - getEffectiveSpd(a) || a.slot - b.slot);
      const chosen = ready[0];
      chosen.actionGauge -= 1000;
      state.turnCount += 1;
      const newRound = Math.floor((state.turnCount - 1) / Math.max(1, alive.length)) + 1;
      if (newRound > state.round) {
        state.round = newRound;
        events.push({ type: 'round_start', round: state.round });
      }
      return chosen;
    }
    // Advance gauges smoothly by minimum ticks needed
    let minTicks = Infinity;
    for (const u of alive) {
      const spd = getEffectiveSpd(u);
      const needed = (1000 - u.actionGauge) / spd;
      if (needed < minTicks) minTicks = needed;
    }
    const dt = Math.max(0.01, minTicks);
    for (const u of alive) {
      u.actionGauge += getEffectiveSpd(u) * dt;
    }
  }
  return alive[0];
}

export function advanceUntilPlayerInput(state: BattleState, events: BattleEvent[]): void {
  let safety = 0;
  while (state.phase !== 'finished' && safety++ < 60) {
    if (checkBattleEnd(state, events)) return;
    const actor = tickAtbToNextActor(state, events);
    if (!actor) return;

    const canAct = startUnitTurn(state, actor, events);
    if (checkBattleEnd(state, events)) return;
    if (!canAct) continue;

    if (actor.team === 'player') {
      state.activeUid = actor.uid;
      state.phase = 'awaiting_input';
      return;
    }

    // Enemy AI acts immediately and emits events
    const prevTele = actor.telegraph;
    const { skill, target } = chooseAiAction(state, actor, events);
    if (!prevTele && actor.telegraph) {
      events.push({ type: 'telegraph_set', uid: actor.uid, telegraph: actor.telegraph });
    }
    executeSkillInternal(state, actor, skill, target, events);
    endUnitTurn(state, actor, events);
    if (checkBattleEnd(state, events)) return;
  }
}

/**
 * Executes a Player's explicit decision (Skill + Target), then advances enemies until
 * the next Player unit is ready or the battle concludes.
 */
export function submitPlayerAction(
  state: BattleState,
  skillKind: 'basic' | 'skill' | 'ultimate',
  targetUid?: string,
): BattleEvent[] {
  const events: BattleEvent[] = [];
  if (state.phase !== 'awaiting_input' || !state.activeUid) return events;

  const actor = state.units.find((u) => u.uid === state.activeUid && u.alive);
  if (!actor) return events;

  const finalKind = canCastSkill(actor, skillKind) ? skillKind : 'basic';
  const skill = getSkillForUnit(actor, finalKind);
  const valid = getValidTargets(state, actor, skill);
  if (valid.length === 0) return events;

  const chosen = valid.find((v) => v.uid === targetUid) ?? valid[0];
  executeSkillInternal(state, actor, skill, chosen, events);
  endUnitTurn(state, actor, events);
  state.activeUid = null;

  if (!checkBattleEnd(state, events)) {
    advanceUntilPlayerInput(state, events);
  }
  return events;
}

/**
 * Recommended tactical auto-action (used when Auto-Battle is toggled ON).
 * Intentionally simpler than optimal manual play (e.g., spends Ultimates immediately
 * instead of holding for Boss telegraphs), ensuring manual tactics yield real advantage!
 */
export function pickAutoPlayerAction(
  state: BattleState,
  mode: 'naive' | 'tactical' = 'naive',
): { skillKind: 'basic' | 'skill' | 'ultimate'; targetUid: string } {
  const actor = state.units.find((u) => u.uid === state.activeUid && u.alive);
  if (!actor) return { skillKind: 'basic', targetUid: '' };
  const def = DEITIES[actor.deityId];

  const bossTelegraphing = state.units.find((u) => u.alive && u.team === 'enemy' && Boolean(u.telegraph));

  let skillKind: 'basic' | 'skill' | 'ultimate' = 'basic';
  if (mode === 'tactical') {
    const isInterruptUlt =
      def.id === 'nezha' || def.id === 'sun_wukong' || def.id === 'yunxiao' || def.id === 'pangu' || def.id === 'shiji';
    const isDefensiveUlt = def.id === 'nuwa' || def.id === 'sha_wujing';
    if (canCastSkill(actor, 'ultimate')) {
      // Tactical play holds interrupt/shield ults for boss telegraph if boss is alive & not telegraphing yet
      const bossAlive = state.units.some((u) => u.alive && u.team === 'enemy' && u.isBoss);
      if (bossTelegraphing || !bossAlive || (!isInterruptUlt && !isDefensiveUlt)) {
        skillKind = 'ultimate';
      } else if (canCastSkill(actor, 'skill')) {
        skillKind = 'skill';
      }
    } else if (canCastSkill(actor, 'skill')) {
      skillKind = 'skill';
    }
  } else {
    // Naive auto: fire ult/skill as soon as available on first target
    if (canCastSkill(actor, 'ultimate')) skillKind = 'ultimate';
    else if (canCastSkill(actor, 'skill')) skillKind = 'skill';
  }

  const skill = getSkillForUnit(actor, skillKind);
  const valid = getValidTargets(state, actor, skill);
  if (valid.length === 0) return { skillKind: 'basic', targetUid: '' };

  if (mode === 'tactical') {
    if (skill.target === 'ally_single' || skill.target === 'lowest_ally') {
      const target =
        skill.rageGrant
          ? [...valid].sort((a, b) => getEffectiveAtk(b) - getEffectiveAtk(a))[0]
          : [...valid].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      return { skillKind, targetUid: target.uid };
    }
    // Interrupt telegraphing boss first!
    if (bossTelegraphing && valid.some((v) => v.uid === bossTelegraphing.uid)) {
      return { skillKind, targetUid: bossTelegraphing.uid };
    }
    // Otherwise snipe enemy backline support (e.g. Fox Spirit) first!
    const healer = valid.find((v) => DEITIES[v.deityId].role === 'support');
    if (healer) return { skillKind, targetUid: healer.uid };
    // Otherwise focus lowest HP enemy to eliminate threats fast!
    const lowest = [...valid].sort((a, b) => a.hp - b.hp)[0];
    return { skillKind, targetUid: lowest.uid };
  }

  // Naive: always hit front-most / highest HP tank first
  const tankFirst = [...valid].sort((a, b) => b.hp - a.hp)[0];
  return { skillKind, targetUid: tankFirst.uid };
}

/** Projects the next N acting units from ATB gauges without mutating state. */
export function getTurnOrderPreview(state: BattleState, count = 8): Array<{ uid: string; deityId: string; team: 'player' | 'enemy'; isBoss: boolean }> {
  const sim = state.units
    .filter((u) => u.alive)
    .map((u) => ({
      uid: u.uid,
      deityId: u.deityId,
      team: u.team,
      isBoss: u.isBoss,
      gauge: u.actionGauge,
      spd: getEffectiveSpd(u),
      slot: u.slot,
    }));
  if (sim.length === 0) return [];

  const result: Array<{ uid: string; deityId: string; team: 'player' | 'enemy'; isBoss: boolean }> = [];
  if (state.activeUid) {
    const cur = sim.find((s) => s.uid === state.activeUid);
    if (cur) result.push({ uid: cur.uid, deityId: cur.deityId, team: cur.team, isBoss: cur.isBoss });
  }

  while (result.length < count) {
    let minDt = Infinity;
    for (const s of sim) {
      const dt = Math.max(0, (1000 - s.gauge) / s.spd);
      if (dt < minDt) minDt = dt;
    }
    for (const s of sim) s.gauge += s.spd * minDt;
    sim.sort((a, b) => b.gauge - a.gauge || b.spd - a.spd || a.slot - b.slot);
    const top = sim[0];
    top.gauge -= 1000;
    result.push({ uid: top.uid, deityId: top.deityId, team: top.team, isBoss: top.isBoss });
  }
  return result;
}

export interface TargetPreviewInfo {
  affectedUids: string[];
  elementMod: 'advantage' | 'resist' | 'neutral';
  sameCol: boolean;
  shieldBreaker: boolean;
  estMinDmg: number;
  estMaxDmg: number;
  randomHits: number;
  estHeal: number;
  estShield: number;
}

/** Pure non-mutating tactical preview for target hover (full synergy & passive parity with applyDamageStep!). */
export function previewSkillTargets(
  state: BattleState,
  caster: BattleUnit,
  skill: SkillSpec,
  primaryTarget: BattleUnit,
): TargetPreviewInfo {
  const affected =
    skill.target === 'random_enemies'
      ? state.units.filter((u) => u.alive && u.team !== caster.team)
      : expandSkillTargets(state, caster, skill, primaryTarget);
  const affectedUids = Array.from(new Set(affected.map((u) => u.uid)));

  const atkDef = DEITIES[caster.deityId];
  const tgtDef = DEITIES[primaryTarget.deityId];
  const effAtk = getEffectiveAtk(caster);
  const skillScale = 1 + (caster.skillLv - 1) * 0.09;

  if (skill.power <= 0 || primaryTarget.team === caster.team) {
    const estHeal = skill.healRatio ? Math.round(effAtk * skill.healRatio * (1 + (caster.skillLv - 1) * 0.08)) : 0;
    const estShield = skill.shieldRatio ? Math.round(effAtk * skill.shieldRatio) : 0;
    return {
      affectedUids,
      elementMod: 'neutral',
      sameCol: false,
      shieldBreaker: false,
      estMinDmg: 0,
      estMaxDmg: 0,
      randomHits: 0,
      estHeal,
      estShield,
    };
  }

  const isAoE = skill.target === 'all_enemies' || skill.target === 'enemy_row';
  const isTrue = atkDef.id === 'pangu' && skill.kind === 'ultimate';
  const defDown = getStatus(primaryTarget, 'def_down')?.value ?? 0;
  const effDef = Math.max(0, primaryTarget.def * (1 - defDown));
  const defFactor = isTrue ? 1.0 : 320 / (320 + effDef * 1.15);
  const elem = getElementModifier(atkDef.element, tgtDef.element);
  const sameCol = !isAoE && getColIndex(caster.slot) === getColIndex(primaryTarget.slot);
  const colMult = sameCol ? 1.12 : 1.0;
  const backRowMult = isAoE && !isFrontRow(primaryTarget.team, primaryTarget.slot) ? 0.8 : 1.0;
  let posMult = 1.0;
  if (isFrontRow(primaryTarget.team, primaryTarget.slot)) {
    if (tgtDef.role === 'tank') posMult = 0.82;
    else if (tgtDef.role === 'support' || tgtDef.role === 'mage' || tgtDef.role === 'assassin') posMult = 1.18;
  }

  // Full synergy & passive multiplier parity!
  let synMult = 1.0;
  if (getSynergyTier(state, caster.team, 'primordial') >= 2 && getShieldTotal(caster) > 0) synMult += 0.25;
  const jieTier = getSynergyTier(state, caster.team, 'jie');
  if (jieTier >= 1) {
    const debuffCount = primaryTarget.statuses.filter((s) => DEBUFF_KINDS.has(s.kind)).length;
    synMult += debuffCount * 0.09 + (jieTier >= 2 && debuffCount > 0 ? 0.15 : 0);
  }
  if (skill.kind === 'ultimate' && getSynergyTier(state, caster.team, 'west') >= 2) synMult += 0.3;
  if (skill.kind === 'ultimate') {
    const hasYunxiao = state.units.some(
      (u) => u.alive && u.team === primaryTarget.team && DEITIES[u.deityId].passive.key === 'yunxiao_array',
    );
    if (hasYunxiao) synMult *= 0.82;
  }
  if (atkDef.passive.key === 'tongtian_marks') {
    synMult += (getStatus(primaryTarget, 'sword_mark')?.stacks ?? 0) * 0.12;
  }
  if (atkDef.passive.key === 'leizhenzi_wings' && getStatus(primaryTarget, 'shock')) synMult += 0.25;
  if (atkDef.passive.key === 'zhao_pearls' && skill.kind === 'ultimate') synMult += caster.passiveStacks * 0.1;
  if (skill.executeThreshold && primaryTarget.hp / primaryTarget.maxHp <= skill.executeThreshold) synMult += 0.4;

  const randomHits = skill.target === 'random_enemies' ? (skill.hits ?? 1) : 0;
  const perHitScale = randomHits > 0 ? 1 / randomHits : 1;
  const baseDmg = effAtk * skill.power * perHitScale * skillScale * defFactor * elem.mult * colMult * backRowMult * posMult * synMult;
  const shieldBreaker =
    getShieldTotal(primaryTarget) > 0 &&
    (Boolean(skill.ignoreShield) || (skill.shieldBreakerMult ?? 1) > 1.05 || atkDef.element === 'thunder');

  return {
    affectedUids,
    elementMod: elem.label,
    sameCol,
    shieldBreaker,
    estMinDmg: Math.max(12, Math.round(baseDmg * 0.96)),
    estMaxDmg: Math.max(12, Math.round(baseDmg * 1.04)),
    randomHits,
    estHeal: 0,
    estShield: 0,
  };
}
