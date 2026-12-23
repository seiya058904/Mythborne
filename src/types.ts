export type Rarity = 0 | 1 | 2 | 3 | 4;
// 0=凡品(Common/青铜), 1=灵品(Rare/寒玉), 2=仙品(Epic/紫霄), 3=神品(Legendary/金仙), 4=洪荒(Primordial/混沌)

export type ElementType = 'metal' | 'wood' | 'water' | 'fire' | 'earth' | 'thunder';
export type FactionId = 'primordial' | 'chan' | 'jie' | 'west';
export type RoleType = 'tank' | 'warrior' | 'assassin' | 'mage' | 'support';
export type TargetPattern =
  | 'front_enemy'      // Standard melee: must hit front row if any alive
  | 'any_enemy'        // Ranged / pierce: can target any enemy including backline
  | 'enemy_row'        // Hits target's entire row
  | 'enemy_col'        // Hits target's column (front + back)
  | 'all_enemies'      // Hits all alive enemies
  | 'random_enemies'   // Multi-hit random enemies (Zhao Gongming 24 Pearls)
  | 'self'
  | 'ally_single'
  | 'all_allies'
  | 'lowest_ally';

export type SignatureVfxId =
  | 'wukong_cudgel'
  | 'nezha_silk'
  | 'yangjian_eye'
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
  | 'boss_tidal'
  | 'boss_cleave'
  | 'boss_pagoda'
  | 'boss_thunder_array'
  | 'boss_chaos_lotus'
  | 'basic_slash'
  | 'basic_spell';

export type StatusKind =
  | 'shield'       // Absorbs damage (value stored in magnitude)
  | 'burn'         // Fire DoT at turn start
  | 'shock'        // Conducts extra thunder damage when hit
  | 'stun'         // Skips next turn (束缚/眩晕/石化)
  | 'seal'         // Cannot cast skill/ult (封法/宝塔镇压)
  | 'taunt'        // Forces enemy attacks onto this unit
  | 'atk_up'       // +ATK %
  | 'atk_down'     // -ATK %
  | 'def_down'     // +Damage taken % (破甲)
  | 'spd_up'       // +Speed %
  | 'spd_down'     // -Speed %
  | 'sword_mark'   // Tongtian's stackable Sword Mark (剑印)
  | 'weak_spot'    // Baize's Weak Spot (+30% crit dmg taken)
  | 'undying'      // Nuwa's Sky-Mend lethal damage prevention
  | 'thorns';      // Reflects part of damage taken

export interface StatusEffect {
  id: string;
  kind: StatusKind;
  turns: number;
  stacks: number;
  value: number;
  sourceId: string;
}

export interface SkillSpec {
  id: string;
  name: string;
  desc: string;
  kind: 'basic' | 'skill' | 'ultimate';
  target: TargetPattern;
  cooldown: number;      // 0 for basic/ult
  rageGain: number;      // Rage gained on cast
  rageCost: number;      // 100 for ultimate
  power: number;         // Base ATK multiplier (e.g. 1.0, 2.4)
  hits?: number;         // Multi-hit count (default 1)
  vfx: SignatureVfxId;
  // Tactical properties
  pierceFront?: boolean;
  ignoreShield?: boolean;
  shieldBreakerMult?: number;
  lifesteal?: number;
  healRatio?: number;        // Multiplier of caster ATK
  selfHealMaxHpRatio?: number; // Multiplier of caster MaxHP (self heal)
  shieldRatio?: number;
  selfShieldMaxHpRatio?: number; // Multiplier of caster MaxHP (self shield)
  cleanseCount?: number;
  dispelCount?: number;
  rageDrain?: number;
  rageSteal?: boolean;       // If true, caster gains actual rage drained
  rageGrant?: number;
  executeThreshold?: number; // Bonus damage if target HP% below threshold
  statuses?: Array<{
    kind: StatusKind;
    turns: number;
    value: number;
    stacks?: number;
    chance?: number;
    onSelf?: boolean;
    primaryOnly?: boolean;
  }>;
  allyStatuses?: Array<{
    kind: StatusKind;
    turns: number;
    value: number;
    stacks?: number;
    chance?: number;
  }>;
}

export interface PassiveSpec {
  name: string;
  desc: string;
  key:
    | 'pangu_bastion'
    | 'nuwa_nurture'
    | 'tongtian_marks'
    | 'yuanshi_qi'
    | 'wukong_72'
    | 'nezha_lotus'
    | 'yangjian_pupil'
    | 'zhao_pearls'
    | 'houyi_focus'
    | 'ziya_tactics'
    | 'yunxiao_array'
    | 'bajie_counter'
    | 'leizhenzi_wings'
    | 'wujing_calm'
    | 'shiji_thorns'
    | 'baize_wisdom'
    | 'boss_dragon_scale'
    | 'boss_bull_rage'
    | 'boss_pagoda_seal'
    | 'boss_thunder_lord'
    | 'boss_chaos_core'
    | 'none';
}

export interface DeityDef {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  faction: FactionId;
  element: ElementType;
  role: RoleType;
  playable: boolean;
  artId: string;
  lore: string;
  baseStats: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
    crit: number;     // 0..1
    critDmg: number;  // e.g. 1.5
  };
  passive: PassiveSpec;
  basic: SkillSpec;
  skill: SkillSpec;
  ultimate: SkillSpec;
}

export interface OwnedDeity {
  id: string;
  level: number;        // 1..50
  xp: number;
  stars: number;        // 1..5
  shards: number;
  realm: number;        // 0..4 (炼气/筑基/金丹/元婴/大罗金仙)
  skillLv: number;      // 1..5
}

export interface PackTierDef {
  id: 'bronze' | 'epic' | 'primordial';
  name: string;
  subtitle: string;
  costGold: number;
  costJade: number;
  cardsPerPack: number;
  artKey: string;
  weights: [number, number, number, number, number]; // Rarity 0..4 weights
  guaranteeMinRarity?: Rarity;
}

export type SceneId = 'east_sea' | 'flame_mountain' | 'heaven_gate' | 'sword_array' | 'primordial_chaos';

export interface StageEnemySpawn {
  deityId: string;
  slot: number; // 0..2 back row, 3..5 front row
  level: number;
  hpMult?: number;
  atkMult?: number;
  isBoss?: boolean;
}

export interface StageDef {
  id: string;
  chapter: number;
  stageNum: number;
  name: string;
  scene: SceneId;
  recommendedLv: number;
  tacticalTip: string;
  enemies: StageEnemySpawn[];
  rewards: {
    gold: number;
    jade: number;
    elixir: number;     // 灵气丹 (XP)
    spiritStone: number;// 先天灵石 (Realm breakthrough)
    scroll: number;     // 道法残卷 (Skill upgrade)
    firstClearJade: number;
    firstClearPack?: 'bronze' | 'epic' | 'primordial';
  };
}

export interface SettingsData {
  muted: boolean;
  masterVol: number;
  sfxVol: number;
  bgmVol: number;
  reducedMotion: boolean; // 降低闪光与震动
  battleSpeed: 1 | 2 | 3;
  fastReveal: boolean;
  skipUltCutscene: boolean;
  quality: 'auto' | 'high' | 'medium' | 'low';
}

export interface SaveSlotData {
  version: number;
  slotIndex: number;
  updatedAt: number;
  playerName: string;
  gold: number;          // 仙玉/金币 (开普通包 & 养成)
  jade: number;          // 洪荒灵玉 (开高阶包)
  elixir: number;        // 灵气丹
  spiritStone: number;   // 先天灵石
  scroll: number;        // 道法残卷
  freePacks: Record<'bronze' | 'epic' | 'primordial', number>;
  pityEpic: number;      // 0..5
  pityLegend: number;    // 0..15
  roster: Record<string, OwnedDeity>;
  formation: Array<string | null>; // Length 6: [0,1,2]=Front Row, [3,4,5]=Back Row
  clearedStages: string[];
  claimedRewards: string[]; // Idempotency guard!
  endlessFloor: number;
  totalPulls: number;
  totalBattles: number;
  totalWins: number;
  starterGranted: boolean;
}

// ==============================================================================
// BATTLE RUNTIME TYPES (100% Decoupled Deterministic Engine)
// ==============================================================================

export interface BattleUnit {
  uid: string;
  deityId: string;
  team: 'player' | 'enemy';
  slot: number; // Player: 0..2 front, 3..5 back | Enemy: 0..2 back, 3..5 front
  level: number;
  stars: number;
  realm: number;
  skillLv: number;
  isBoss: boolean;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  critDmg: number;
  rage: number; // 0..100
  skillCd: number;
  alive: boolean;
  actionGauge: number; // ATB gauge (reaches 1000 to act)
  statuses: StatusEffect[];
  passiveUsed: boolean;
  passiveStacks: number;
  tookDamageLastRound: boolean;
  telegraph: BossTelegraph | null;
}

export interface BossTelegraph {
  skillName: string;
  desc: string;
  targetSlots: number[];
  turnsLeft: number;
  counterHint: string;
  vfx: SignatureVfxId;
  power: number;
}

export interface ActiveSynergy {
  faction: FactionId;
  count: number;
  tier: 0 | 1 | 2;
  name: string;
  bonusText: string;
}

export type BattleEvent =
  | { type: 'round_start'; round: number }
  | { type: 'turn_start'; uid: string; round: number }
  | { type: 'stunned'; uid: string; reason: string }
  | { type: 'telegraph_set'; uid: string; telegraph: BossTelegraph }
  | { type: 'telegraph_broken'; uid: string; reason: string }
  | {
      type: 'cast';
      casterUid: string;
      deityId: string;
      skillKind: 'basic' | 'skill' | 'ultimate';
      skillName: string;
      vfx: SignatureVfxId;
      targetUids: string[];
    }
  | {
      type: 'damage';
      sourceUid: string;
      targetUid: string;
      amount: number;
      shieldAbsorbed: number;
      crit: boolean;
      elementMod: 'advantage' | 'resist' | 'neutral';
      isTrue?: boolean;
      isCounter?: boolean;
      isDot?: boolean;
      columnBonus?: boolean;
    }
  | { type: 'heal'; sourceUid: string; targetUid: string; amount: number }
  | { type: 'shield'; sourceUid: string; targetUid: string; amount: number }
  | { type: 'status'; targetUid: string; kind: StatusKind; applied: boolean; label: string }
  | { type: 'rage'; targetUid: string; delta: number; value: number }
  | { type: 'death_intercept'; targetUid: string; label: string; healAmount: number }
  | { type: 'death'; targetUid: string; killerUid: string }
  | { type: 'battle_end'; winner: 'player' | 'enemy'; rounds: number };

export interface BattleState {
  stageId: string;
  scene: SceneId;
  seed: number;
  rngState: number;
  round: number;
  turnCount: number;
  units: BattleUnit[];
  playerSynergies: ActiveSynergy[];
  enemySynergies: ActiveSynergy[];
  activeUid: string | null;
  phase: 'awaiting_input' | 'finished';
  winner: 'player' | 'enemy' | null;
  log: string[];
}
