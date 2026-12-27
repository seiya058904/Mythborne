// ==============================================================================
// MYTHBORNE V2 — FLAGSHIP TYPE DEFINITIONS
// Tactical Card Play (Slay the Spire 2 Feel) + Automatic Turn-Based Arena
// 32+ Deities · 24 4-Tier Treasures · 3-Path Resonance · 5 Combat Card Types
// ==============================================================================

export type Rarity = 0 | 1 | 2 | 3 | 4;
// 0=凡品(青铜), 1=灵品(寒玉), 2=仙品(紫霄), 3=神品(金仙), 4=洪荒(混沌)

export type PathType = 'martial' | 'immortal' | 'mystic';
// 武道系(martial) | 仙法系(immortal) | 玄道系(mystic) — independent of faction & rarity!

export type TreasureTier = 'postnatal' | 'innate' | 'supreme' | 'chaos';
// 后天灵宝(青铜古玉) | 先天灵宝(紫霄玄光) | 先天至宝(朱漆曜金) | 混沌至宝(归墟鸿蒙)
// Note: 功德 (isMerit) is an independent badge (#FCEBA6), NOT a 5th tier.

export type ElementType = 'metal' | 'wood' | 'water' | 'fire' | 'earth' | 'thunder';
export type FactionId = 'primordial' | 'chan' | 'jie' | 'west';
export type RoleType = 'tank' | 'warrior' | 'assassin' | 'mage' | 'support';

export type TargetPattern =
  | 'front_enemy'      // Standard melee: front row (same column first, else nearest alive front)
  | 'any_enemy'        // Ranged / pierce: can reach back row (prioritizes priority target)
  | 'back_enemy'       // Ambush / snipe: prefers back row, falls back to front row
  | 'enemy_row'        // Hits target's entire row
  | 'enemy_col'        // Hits target's column (front + back)
  | 'all_enemies'      // Hits all alive enemies
  | 'random_enemies'   // Multi-hit random enemies
  | 'self'
  | 'ally_single'      // Auto-selects best ally (e.g. highest ATK or lowest HP)
  | 'all_allies'
  | 'lowest_ally';     // Lowest HP% alive ally

export type SignatureVfxId =
  | 'wukong_cudgel'
  | 'nezha_silk'
  | 'nezha_windfire'
  | 'yangjian_eye'
  | 'yangjian_hound'
  | 'tongtian_swords'
  | 'yuanshi_banner'
  | 'zhao_pearls'
  | 'nuwa_stones'
  | 'pangu_axe'
  | 'houyi_arrows'
  | 'ziya_whip'
  | 'yunxiao_dipper'
  | 'bajie_taunt'
  | 'leizhenzi_storm'
  | 'wujing_sand'
  | 'shiji_petrify'
  | 'baize_insight'
  | 'taiji_ink'
  | 'fuxi_bagua'
  | 'xingtian_cleave'
  | 'guanyin_dew'
  | 'zhenyuan_sleeve'
  | 'luya_dart'
  | 'crimson_fire'
  | 'jade_wind'
  | 'thunder_judgment'
  | 'golden_bell'
  | 'treasure_manifest'
  | 'array_deploy'
  | 'guardian_flip'
  | 'boss_tidal'
  | 'boss_cleave'
  | 'boss_pagoda'
  | 'boss_thunder_array'
  | 'boss_chaos_lotus'
  | 'basic_slash'
  | 'basic_spell';

export type StatusKind =
  | 'lifesteal'    // Heal from effective direct HP damage
  | 'debuff_immunity' // Block debuffs through the end of this round
  | 'tailwind'     // Ignites a column on the next offensive cast
  | 'kindling'     // Another caster can trigger a bonus burn tick
  | 'sutra'        // Wards one hostile status and marks the caster
  | 'penance'      // The next attacker can strip a buff and take rage
  | 'heartlink'    // Nuwa's bond, maintained while its caster is in battle
  | 'duel'         // Wukong's target-local pressure
  | 'reserve'      // Banked strength for the next exclusive or ultimate
  | 'shield'       // Absorbs damage (integer value stored in `value`)
  | 'burn'         // Fire DoT at round end + melts with Metal
  | 'shock'        // Conducts extra thunder damage when hit / pairs with Water
  | 'wet'          // Water mark: primes Electro-Charge (with Thunder) or Verdant Bloom (with Wood)
  | 'stun'         // Skips action (束缚/眩晕/石化)
  | 'seal'         // Seals ultimate / blocks exclusive cast (封法/镇压)
  | 'taunt'        // Forces enemy single-target attacks onto this unit
  | 'atk_up'       // +ATK %
  | 'atk_down'     // -ATK %
  | 'def_up'       // -Damage taken % (护体/金身)
  | 'def_down'     // +Damage taken % (破甲)
  | 'spd_up'       // +Speed %
  | 'spd_down'     // -Speed %
  | 'crit_up'      // +Crit %
  | 'sword_mark'   // Tongtian's stackable Sword Mark (剑印)
  | 'weak_spot'    // Baize / Fuxi Weak Spot (+28% damage taken)
  | 'undying'      // Prevents lethal damage once
  | 'thorns'       // Reflects part of damage taken
  | 'regen';       // Round-end HoT heal

export interface StatusEffect {
  /** Sources are replaced immutably so queued combat frames keep their own clocks. */
  sources?: ReadonlyArray<{sourceId:string; value:number; turns:number}>;
  shares?: ReadonlyArray<{sourceId:string; amount:number; turns?:number}>;
  burnLayers?: Array<{ sourceId: string; turns: number; cap: number }>;
  id: string;
  kind: StatusKind;
  turns: number;
  stacks: number;
  value: number;
  sourceId: string;
}

export interface StatusGrantSpec {
  kind: StatusKind;
  turns: number;
  value: number;
  stacks?: number;
  chance?: number;
  onSelf?: boolean;
  primaryOnly?: boolean;
}

export interface SkillSpec {
  id: string;
  name: string;
  desc: string;
  kind: 'basic' | 'ultimate' | 'exclusive';
  target: TargetPattern;
  rageGain: number;
  rageCost: number;              // 100 for ultimate, 0 for basic/exclusive
  power: number;                 // Base ATK multiplier
  secondaryPower?: number;       // Split attacks with a distinct primary victim
  hits?: number;                 // Multi-hit count (default 1)
  vfx: SignatureVfxId;
  propId?: string;               // Real pixel weapon/avatar sprite shown in choreography!
  // Tactical properties
  pierceFront?: boolean;
  ignoreShield?: boolean;
  shieldBreakerMult?: number;
  breakArray?: boolean;          // Explicitly shatters enemy Array Anchor & triggers backlash!
  lifesteal?: number;
  healRatio?: number;            // Multiplier of caster ATK
  selfHealMaxHpRatio?: number;
  shieldRatio?: number;          // Multiplier of caster ATK
  selfShieldMaxHpRatio?: number; // Multiplier of caster MaxHP
  allyTarget?: 'all' | 'lowest'; // Explicit ally scope for hybrid attack+shield/heal skills
  cleanseCount?: number;
  dispelCount?: number;
  rageDrain?: number;
  rageSteal?: boolean;
  rageGrant?: number;
  executeThreshold?: number;
  bonusPerStatus?: { kind: StatusKind; mult: number };
  statuses?: StatusGrantSpec[];
  allyStatuses?: StatusGrantSpec[];
  swapFrontBack?: boolean;       // Tactical reposition built into skill
}

export interface ExclusiveCardSpec {
  cost: number;                  // Spirit cost 1..3
  reusable?: boolean;            // Default false (consumed to Exhaust pile for this battle)
  subtitle: string;              // Crisp 6-12 char tactical tag
  skill: SkillSpec;              // Independent Exclusive Skill that overrides Basic or Ultimate!
}

export interface PassiveSpec {
  name: string;
  desc: string;
  key: string;
}

export interface DeityDef {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  path: PathType;                // 武道 / 仙法 / 玄道
  faction: FactionId;
  element: ElementType;
  role: RoleType;
  playable: boolean;
  artId: string;
  signatureProp?: string;        // Iconic pixel prop id
  lore: string;
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
    crit: number;                // 0..1
    critDmg: number;             // e.g. 1.5
  };
  passive: PassiveSpec;
  basic: SkillSpec;              // 1. 常规技 (auto, scales with skillLv, not merely basic attack)
  ultimate: SkillSpec;           // 2. 能量绝技 (auto at 100 rage)
  exclusive: ExclusiveCardSpec;  // 3. 专属强技牌 (player plays card to override this round's action!)
}

export interface OwnedDeity {
  id: string;
  awakened?: boolean;            // Permanent second form, independent of level and the original summon pool.
  level: number;                 // 1..50
  xp?: number;                   // Version 1/2 input only
  stars: number;                 // 1..5
  shards?: number;               // Version 1/2 input only
  realm: number;                 // 0..4 (炼气/筑基/金丹/元婴/大罗金仙)
  skillLv: number;               // 1..5
}

// ==============================================================================
// 4-TIER SPIRITUAL TREASURE SYSTEM (24 Treasures: 3 Paths x 4 Tiers x 2 each)
// ==============================================================================

export type TreasurePassiveKey =
  | 'battle_start_shield'
  | 'crit_follow_spark'
  | 'first_card_refund'
  | 'burn_amplify'
  | 'water_thunder_boost'
  | 'heal_to_shield'
  | 'front_block_counter'
  | 'backline_pierce_bonus'
  | 'rage_accel'
  | 'execute_reaper'
  | 'round_start_regen'
  | 'array_fortify'
  | 'guardian_empower'
  | 'element_reaction_mastery'
  | 'merit_blessing'
  | 'chaos_domination'
  | 'sword_intent_stack'
  | 'debuff_cleanse_guard'
  | 'low_hp_surge'
  | 'kill_momentum'
  | 'shield_thorns'
  | 'spell_echo'
  | 'anchor_aegis'
  | 'primordial_cycle';

export interface TreasureActiveEffect {
  cost: number;                  // 1..3 spirit
  reusable?: boolean;
  target: TargetPattern;
  power?: number;                // Scales off team avg ATK or highest ATK
  element?: ElementType;
  hits?: number;
  pierceFront?: boolean;
  ignoreShield?: boolean;
  breakArray?: boolean;
  shieldMaxHpRatio?: number;
  healMaxHpRatio?: number;
  spiritGain?: number;
  drawCards?: number;
  rageGrant?: number;
  rageDrain?: number;
  cleanseCount?: number;
  dispelCount?: number;
  statuses?: StatusGrantSpec[];
  allyStatuses?: StatusGrantSpec[];
  vfx: SignatureVfxId;
  summary: string;
}

export interface TreasureDef {
  id: string;
  name: string;
  subtitle: string;
  tier: TreasureTier;            // postnatal | innate | supreme | chaos
  path: PathType;                // martial | immortal | mystic
  isMerit?: boolean;             // Independent 功德 badge (#FCEBA6)
  artId: string;
  lore: string;
  passiveName: string;
  passiveDesc: string;
  passiveKey: TreasurePassiveKey;
  passiveVal: number;            // Base passive parameter (scales slightly with refine/level)
  activeName: string;
  activeDesc: string;
  active: TreasureActiveEffect;
}

export interface OwnedTreasure {
  id: string;
  level: number;                 // 1..20
  refine: number;                // 1..5 (精炼阶)
  shards?: number;               // Version 2 input only
}

export type ResonancePattern = '3-0-0' | '2-1-0' | '1-1-1' | '4-0-0' | '3-1-0' | '2-2-0' | '2-1-1' | 'none';

export interface ResonanceState {
  pattern: ResonancePattern;
  counts: Record<PathType, number>;
  primaryPath: PathType | null;
  secondaryPath: PathType | null;
  title: string;
  summary: string;
  perPathBonus: Record<PathType, {
    atkPct: number;
    hpPct: number;
    critBonus: number;
    dmgBonus: number;
    dmgReduce: number;
    startRage: number;
    label: string;
  }>;
  triSynergyBonus?: {
    firstCardSpiritRefund: boolean;
    reactionMultBonus: number;
    label: string;
  };
}

// ==============================================================================
// FIVE COMBAT CARD CATEGORIES & 18 SECRET SCROLLS (秘卷体系)
// ==============================================================================

export type CombatCardCategory = 'deity' | 'treasure' | 'art' | 'array' | 'guardian';

export type GuardianTriggerKind =
  | 'on_enemy_ult'       // Triggers when enemy casts ultimate / boss special
  | 'on_fatal_hit'       // Triggers when any ally would take lethal damage
  | 'on_backline_hit'    // Triggers when enemy targets/hits back row
  | 'on_enemy_aoe'       // Triggers when enemy casts row/col/all AoE
  | 'on_enemy_debuff';   // Triggers when enemy inflicts stun/seal/burn/def_down

export interface SecretScrollDef {
  id: string;
  name: string;
  category: 'art' | 'array' | 'guardian';
  cost: number;                  // 0..3 spirit
  reusable?: boolean;            // Only a very small curated subset returns to deck
  unlockSource: string;          // 'starter' | 'stage:1-3' | 'stage:2-3' | 'endless:1' etc.
  artId: string;
  propId?: string;
  desc: string;
  shortTag: string;
  // For 'art' (通用神通)
  artEffect?: {
    kind:
      | 'heal_cleanse'
      | 'team_lifesteal'
      | 'spirit_draw'
      | 'swap_protect'
      | 'focus_buff'
      | 'break_array_strike'
      | 'weaken_curse'
      | 'rage_surge';
    target: TargetPattern;
    value: number;
    secondaryValue?: number;
    vfx: SignatureVfxId;
  };
  // For 'array' (阵法卡)
  arraySpec?: {
    preferredPath: PathType | 'any';
    duration: number;            // Rounds (typically 3)
    propId: string;              // Ground rune prop
    teamBonusDesc: string;
    anchorBonusDesc: string;
    backlashDesc: string;
    effectKey:
      | 'zhuxian_sword_array'
      | 'liangyi_dust_array'
      | 'wuxing_creation_array'
      | 'bagua_iron_array'
      | 'jiuqu_yellow_array';
  };
  // For 'guardian' (护法卡)
  guardianSpec?: {
    trigger: GuardianTriggerKind;
    triggerDesc: string;
    effectDesc: string;
    bossFallbackDesc: string;    // Explicitly tells player how it handles Boss immunity!
    effectKey:
      | 'jin_guang_shield'
      | 'ding_hai_counter'
      | 'tishen_straw_doll'
      | 'qimen_intercept'
      | 'qingxin_mirror';
  };
}

export interface CombatCardInstance {
  awakened?: boolean;
  uid: string;
  category: CombatCardCategory;
  sourceId: string;              // deityId | treasureId | scrollId
  name: string;
  cost: number;
  reusable: boolean;
  desc: string;
  shortTag: string;
  artId: string;
  ownerDeityUid?: string;        // For deity exclusive cards
  ownerDeityId?: string;
  treasureTier?: TreasureTier;
  path?: PathType;
  isMerit?: boolean;
  sealed?: boolean;              // True if owner deity died (can unseal on revive)
}

export interface ActiveArrayState {
  scrollId: string;
  name: string;
  team: 'player' | 'enemy';
  anchorUid: string;             // Bound to specific unit UID, NOT fixed slot! Moving won't break it.
  effectKey: NonNullable<SecretScrollDef['arraySpec']>['effectKey'];
  turnsLeft: number;
  propId: string;
  backlashDesc: string;
  teamBonusDesc: string;
  anchorBonusDesc: string;
}

export interface ActiveGuardianState {
  scrollId: string;
  name: string;
  team: 'player' | 'enemy';
  trigger: GuardianTriggerKind;
  effectKey: NonNullable<SecretScrollDef['guardianSpec']>['effectKey'];
  triggerDesc: string;
  effectDesc: string;
  bossFallbackDesc: string;
  triggered: boolean;
}

// ==============================================================================
// PACKS, CAMPAIGN, PRESETS, SETTINGS & V2 SAVE COMPATIBILITY
// ==============================================================================

export interface PackTierDef {
  id: 'bronze' | 'epic' | 'primordial';
  name: string;
  subtitle: string;
  costJade: number;
  cardsPerPack: number;
  /** Progress toward individual first copies, including free packs. */
  originStep: number;
  artKey: string;
  weights: [number, number, number, number, number];
  guaranteeMinRarity?: Rarity;
}

export interface TreasurePackTierDef {
  id: 'postnatal' | 'innate' | 'chaos_vault';
  name: string;
  subtitle: string;
  costJade: number;
  itemsPerPack: number;
  weights: Record<TreasureTier, number>;
  guaranteeMinTier?: TreasureTier;
}

export type SceneId = 'east_sea' | 'flame_mountain' | 'heaven_gate' | 'sword_array' | 'primordial_chaos';

export interface StageEnemySpawn {
  deityId: string;
  slot: number;                  // Enemy: 0..2 back row, 3..5 front row
  level: number;
  hpMult?: number;
  atkMult?: number;
  isBoss?: boolean;
  bossPhases?: number;           // Multi-phase Boss support (e.g. 2 phases at 50% HP!)
}

export interface StageDef {
  trialHero?: string;
  id: string;
  chapter: number;
  stageNum: number;
  name: string;
  scene: SceneId;
  recommendedLv: number;
  tacticalTip: string;
  bossMechanicSummary?: string;  // Shown in pre-battle enemy preview!
  enemies: StageEnemySpawn[];
  enemyArrayId?: string;         // Optional Boss pre-battle / phase-2 array
  rewards: {
    gold: number;
    jade: number;
    firstClearJade: number;
    firstClearPack?: 'bronze' | 'epic' | 'primordial';
    firstClearTreasurePack?: 'postnatal' | 'innate' | 'chaos_vault';
    firstClearScrollId?: string;
  };
}

// Legacy fixtures and backups may still supply three slots. Loaded profiles always have four.
type LegacyRelics = [string | null, string | null, string | null];
type RelicSlots = LegacyRelics | [...LegacyRelics, string | null];

export interface SquadPreset {
  id: string;
  name: string;
  formation: Array<string | null>;           // length 6
  treasures: RelicSlots;
  deckScrolls: string[];                     // length <= 4
}

export interface SettingsData {
  muted: boolean;
  masterVol: number;
  sfxVol: number;
  bgmVol: number;
  reducedMotion: boolean;
  battleSpeed: 1 | 2 | 3;        // 1 = default flagship showcase speed, 2 = 2x, 3 = Turbo
  fastReveal: boolean;
  skipUltCutscene: boolean;
  quality: 'auto' | 'high' | 'medium' | 'low';
  autoPlayCards?: boolean;       // Smart play by default. Manual control is opt-in.
}

export interface SaveSlotData {
  version: number;               // Version 3 uses unified growth and two currencies.
  slotIndex: number;
  updatedAt: number;
  playerName: string;
  gold: number;                  // 修为, growth only
  jade: number;                  // 灵玉, packs only
  freePacks: Record<'bronze' | 'epic' | 'primordial', number>;
  freeTreasurePacks: Record<'postnatal' | 'innate' | 'chaos_vault', number>;
  pityEpic: number;
  pityLegend: number;
  /** Shared, non-spendable progress toward the two individual guarantees. */
  originProgress: number;
  treasurePitySupreme: number;
  treasurePityChaos: number;
  roster: Record<string, OwnedDeity>;
  formation: Array<string | null>;           // Length 6: [0,1,2]=Front Row, [3,4,5]=Back Row
  treasures: Record<string, OwnedTreasure>;
  equippedTreasures: RelicSlots;
  unlockedScrolls: string[];
  deckScrolls: string[];                     // Up to 4 chosen scrolls for 14-card battle deck
  presets: SquadPreset[];
  clearedStages: string[];
  claimedRewards: string[];
  endlessFloor: number;
  daoSource: number;
  totalPulls: number;
  totalTreasurePulls: number;
  totalBattles: number;
  totalWins: number;
  starterGranted: boolean;
}

// ==============================================================================
// BATTLE RUNTIME TYPES (100% Decoupled Deterministic Turn-Based Card + Auto Arena)
// ==============================================================================

export interface EnemyIntent {
  uid: string;
  actionKind: 'basic' | 'ultimate' | 'boss_special';
  skillName: string;
  desc: string;
  vfx: SignatureVfxId;
  lockType: 'lock_unit' | 'lock_slot' | 'lock_col' | 'lock_row' | 'all_allies' | 'scatter';
  targetUids: string[];
  targetSlots: number[];
  fallbackRule: string;
  isDanger: boolean;
  bossCounterNote?: string;
}

export interface BattleUnit {
  /** Actual returns after death, shared by every rescuer for this battle only. */
  thunderFallen?: boolean;
  revivals?: number;
  daoStacks?: number;
  daoVitality?: number;
  /** Replaced on gain so projected turns never alter a live kill ledger. */
  demonSouls?: readonly string[];
  vitalityBonus?: number;
  bastion?: number;
  swordWill?: number;
  uid: string;
  awakened?: boolean;            // Taken from the deployed character. Never inferred for an opponent.
  deityId: string;
  team: 'player' | 'enemy';
  slot: number;                  // Player: 0..2 front, 3..5 back | Enemy: 0..2 back, 3..5 front
  level: number;
  stars: number;
  realm: number;
  skillLv: number;
  path: PathType;
  element: ElementType;
  isBoss: boolean;
  bossPhase: number;             // 1 -> 2 on threshold
  bossMaxPhases: number;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  critDmg: number;
  rage: number;                  // 0..100
  alive: boolean;
  statuses: StatusEffect[];
  passiveUsed: boolean;
  passiveStacks: number;
  creationStacks?: number;       // Nuwa's enduring blessing belongs to each recipient.
  exclusiveOverride: ExclusiveCardSpec | null; // Set when player plays this deity's Exclusive Card this round!
  plannedAction: 'basic' | 'ultimate' | 'exclusive';
  intent: EnemyIntent | null;    // Publicly declared at start of round for enemies
  // Per-battle telemetry for post-battle report
  statsDealt: number;
  statsTaken: number;
  statsHealed: number;
  statsShielded: number;
  statsGuarded?: number;
  statsAssist?: number;
  statsControl?: number;
  exclusiveCasts: number;
}

export type BondId = 'sanqing' | 'creation' | 'rivals' | 'flame' | 'pilgrimage' | 'zixiao' | 'daomo';

export interface ActiveSynergy {
  id: BondId;
  rank: 'SSS' | 'SS' | 'S' | 'A';
  members: readonly string[];
  count: number;
  tier: 0 | 1;
  name: string;
  bonusText: string;
}

export type ElementReactionKind = 'electro_charge' | 'melt_armor' | 'verdant_bloom' | 'earth_shatter';

export interface CardPlayPreview {
  playable: boolean;
  reason?: string;
  cardUid: string;
  beneficiaryUids: string[];
  targetUids: string[];
  anchorUid?: string;
  swapPair?: [number, number];
  overrideInfo?: {
    uid: string;
    deityName: string;
    fromKind: 'basic' | 'ultimate';
    fromName: string;
    toName: string;
    keepsRage: number;
  };
  summaryText: string;
}

interface CardContribution {
  cardDamage?: number;
  cardHealing?: number;
  cardShielding?: number;
}

export interface BattleSummaryReport extends CardContribution {
  judgment?: 'health' | 'lot';
  winner: 'player' | 'enemy';
  rounds: number;
  cardsPlayed: number;
  exclusivesPlayed: number;
  treasuresActivated: number;
  arraysDeployed: number;
  guardiansTriggered: number;
  reactionsTriggered: number;
  unitReports: Array<{
    uid: string;
    deityId: string;
    name: string;
    path: PathType;
    alive: boolean;
    hpPct: number;
    dealt: number;
    taken: number;
    healed: number;
    shielded: number;
    guarded?: number;
    assist?: number;
    control?: number;
    exclusiveCasts: number;
  }>;
}

export type SkillPulse = {
  kind: 'bind' | 'rescue' | 'pursuit' | 'vow' | 'gather' | 'release' | 'interrupt' | 'relay';
  sourceUid: string;
  level: number;
};

export type BattleEvent =
  | { type: 'round_start'; round: number; spirit: number; maxSpirit: number }
  | { type: 'enemy_intents_declared'; intents: EnemyIntent[] }
  | { type: 'card_drawn'; cards: CombatCardInstance[] }
  | {
      type: 'card_played';
      artTargets?: string[];
      spiritGain?: number;
      card: CombatCardInstance;
      spiritLeft: number;
      consumed: boolean;
      summary: string;
    }
  | {
      type: 'exclusive_armed';
      uid: string;
      deityId: string;
      cardName: string;
      overrodeKind: 'basic' | 'ultimate';
      keepsRage: number;
    }
  | {
      type: 'treasure_cast';
      treasureId: string;
      treasureName: string;
      tier: TreasureTier;
      path: PathType;
      isMerit?: boolean;
      targetUids: string[];
      vfx: SignatureVfxId;
      summary: string;
    }
  | { type: 'treasure_passive'; treasureId: string; treasureName: string; label: string; targetUid?: string }
  | { type: 'array_deployed'; array: ActiveArrayState; replaced?: string }
  | { type: 'array_broken'; array: ActiveArrayState; reason: string; backlashText: string }
  | { type: 'array_expired'; array: ActiveArrayState }
  | { type: 'guardian_set'; guardian: ActiveGuardianState }
  | {
      type: 'guardian_triggered';
      guardian: ActiveGuardianState;
      savedUid?: string;
      savedHp?: number;
      triggerSourceUid: string;
      cancelledAction: boolean;
      bossFallback: boolean;
      effectText: string;
    }
  | { type: 'reposition'; uidA: string; slotA: number; uidB?: string; slotB: number; reason: string }
  | { type: 'phase_transition'; uid: string; deityId: string; phase: number; label: string }
  | { type: 'action_cancelled'; uid: string; reason: string; wasExclusive: boolean }
  | {
      type: 'cast';
      bossPhase?: number;
      casterUid: string;
      deityId: string;
      skillKind: 'basic' | 'ultimate' | 'exclusive';
      skillName: string;
      awakening?: string;        // Named gift that actually activated during this cast.
      fuel?: number;             // HP paid after the guardian window.
      wardUid?: string;          // Living beneficiary at the instant of this cast.
      vfx: SignatureVfxId;
      propId?: string;
      targetUids: string[];
    }
  | {
      type: 'damage';
      sourceUid: string;
      targetUid: string;
      amount: number;
      shieldAbsorbed: number;
      hpAfter?: number;
      shieldAfter?: number;
      effective?: number;        // Actual HP removed, excluding overkill
      dodged?: boolean;          // The strike missed before shielding or on-hit effects
      crit: boolean;
      elementMod: 'advantage' | 'resist' | 'neutral';
      isTrue?: boolean;
      isCounter?: boolean;
      isDot?: boolean;
      isReaction?: boolean;
      bonusLabel?: string;
      columnBonus?: boolean;
    }
  | {
      type: 'element_reaction';
      kind: ElementReactionKind;
      label: string;
      sourceUid: string;
      targetUid: string;
      bonusValue: number;
    }
  | { type: 'heal'; sourceUid: string; targetUid: string; amount: number; revive?: boolean }
  | { type: 'shield'; sourceUid: string; targetUid: string; amount: number; shieldAfter?: number }
  | { type: 'status'; targetUid: string; kind: StatusKind; applied: boolean; label: string; statusesAfter?: StatusEffect[]; creationStacksAfter?: number; pulse?: SkillPulse; hpAfter?: number; maxHpAfter?: number; swordWillAfter?: number; bastionAfter?: number; vitalityBonusAfter?: number;
      daoStacksAfter?: number; daoVitalityAfter?: number; demonSoulsAfter?: number; demonRebornAfter?: boolean }
  | { type: 'rage'; targetUid: string; delta: number; value: number }
  | { type: 'death_intercept'; targetUid: string; label: string; healAmount: number }
  | { type: 'death'; targetUid: string; killerUid: string }
  | { type: 'card_sealed'; cardUid: string; deityUid: string; sealed: boolean }
  | { type: 'battle_end'; winner: 'player' | 'enemy'; rounds: number; report: BattleSummaryReport };

export interface BattleState extends CardContribution {
  stageId: string;
  scene: SceneId;
  judgment?: 'health' | 'lot';
  seed: number;
  rngState: number;
  round: number;
  phase: 'player_planning' | 'finished';
  winner: 'player' | 'enemy' | null;
  units: BattleUnit[];
  // Character bonds & 3-Path Treasure Resonance
  playerSynergies: ActiveSynergy[];
  enemySynergies: ActiveSynergy[];
  equippedTreasureIds: string[];
  equippedTreasureLevels: Record<string, { level: number; refine: number }>;
  resonance: ResonanceState;
  // Tactical Card System
  spirit: number;
  maxSpirit: number;
  drawPile: CombatCardInstance[];
  hand: CombatCardInstance[];
  exhaustPile: CombatCardInstance[];
  discardPile: CombatCardInstance[];   // Only reusable cards go here to reshuffle!
  sealedPile: CombatCardInstance[];    // Fallen owners' unused exclusives, outside the hand and deck.
  pendingDraws: number;               // Draws waiting for a hand slot during this planning phase.
  tuckUsedThisRound: boolean;          // Allows 1 free tactical "置底换牌" per round!
  cardsPlayedThisRound: number;
  previousExclusivePath?: PathType; // Only consecutive successful plays can pair.
  reusablePlayedUidsThisRound: string[]; // Anti-infinite-loop guard: each reusable card playable once per round
  nextRoundSpiritPenalty: number;        // Wuxing array break backlash penalty
  nextSpiritBonus?: number;
  roundProcs?: Record<string, number>;
  ccImmunityUsedUids: string[];          // Merit Golden Lotus first-CC immunity tracker
  zhaoWealthStacks: number;              // Zhao Gongming passive wealth stacks
  enemyWealthStacks?: number;
  // Arrays & Guardians (max 1 active primary array & max 1 armed guardian per team)
  playerArray: ActiveArrayState | null;
  enemyArray: ActiveArrayState | null;
  playerGuardian: ActiveGuardianState | null;
  enemyGuardian: ActiveGuardianState | null;
  // Loop & snowball caps per round
  roundTriggerCounts: {
    counters: number;
    reactions: number;
    treasureProcs: number;
    spiritRefunded: number;
  };
  // Battle telemetry counters
  totalCardsPlayed: number;
  totalExclusivesPlayed: number;
  totalTreasuresActivated: number;
  totalArraysDeployed: number;
  totalGuardiansTriggered: number;
  totalReactionsTriggered: number;
  log: string[];
}
