import { SoundEngine, type SkillSfxTier } from '../audio/soundEngine';
import { buildEndlessStage, CAMPAIGN_STAGES, CHAPTER_INFO } from '../data/campaign';
import { DEITIES, DEITY_PATH_INFO, ELEMENT_INFO, FACTION_INFO, PLAYABLE_DEITY_IDS, RARITY_INFO, REALM_NAMES } from '../data/deities';
import { PACK_TIERS, type PullOutcome } from '../data/packs';
import { ALL_SCROLL_IDS, formatScrollUnlockSource, SCROLL_CATEGORY_INFO, SECRET_SCROLLS } from '../data/scrolls';
import {
  ALL_TREASURE_IDS,
  computeResonance,
  getTreasurePassiveValue,
  MERIT_BADGE_INFO,
  PATH_INFO,
  TREASURE_PACK_TIERS,
  TREASURE_TIER_INFO,
  TREASURE_TIER_ORDER,
  TREASURES,
  type TreasurePullOutcome,
} from '../data/treasures';
import {
  computeSynergies,
  createBattleState,
  executeArenaRound,
  getShieldTotal,
  pickAutoCardUid,
  playCard,
  previewCardPlay,
  simulateFullBattle,
  tuckCard,
} from '../engine/battleEngine';
import {
  breakthroughDeity,
  computeDeityStats,
  getBreakthroughCost,
  getFormationPower,
  getLevelCap,
  getLevelUpCost,
  getSkillUpCost,
  getStarUpCost,
  getTreasureRefineCost,
  getTreasureUpgradeCost,
  levelUpDeity,
  refineTreasure,
  starUpDeity,
  upgradeSkillDeity,
  upgradeTreasureLevel,
} from '../engine/progression';
import {
  applyPreset,
  claimBattleVictory,
  createFreshSave,
  deleteSlot,
  getActiveSlotIndex,
  listAllSlots,
  loadOrCreateSlot,
  loadSettings,
  openBoosterPack,
  openTreasureVault,
  persistSettings,
  saveCurrentAsPreset,
  saveSlot,
  setActiveSlotIndex,
  type ClaimedRewardSummary,
} from '../engine/saveManager';
import { BattleChoreographer, type UnitVisualState } from '../render/choreographer';
import { FxSystem } from '../render/fxSystem';
import { GlEngine, type CardRenderItem, type PackRenderItem, type PerfSnapshot } from '../render/glEngine';
import {
  getCardAccentHex,
  getCardTierLabel,
  launchCardFlight,
  launchExhaustDissolve,
  launchTuckFlight,
  type CardFlightRect,
} from './cardFlight';
import { HandFanController, type AtlasFrameMap } from './handFan';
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
  FactionId,
  PathType,
  SaveSlotData,
  SettingsData,
  SignatureVfxId,
  StageDef,
  StatusEffect,
  TreasureTier,
} from '../types';

type ScreenId = 'title' | 'packs' | 'roster' | 'treasures' | 'campaign' | 'battle';

interface PackRevealItem {
  kind: 'deity' | 'treasure';
  id: string;
  name: string;
  subtitle: string;
  rarity: number;
  cardMode: number;
  isMerit: boolean;
  isNew: boolean;
  shardsGained: number;
  essenceGained: number;
  frameHex: string;
  elemHex: string;
}

interface PackSession {
  mode: 'deity' | 'treasure';
  phase: 'idle' | 'ripping' | 'revealing' | 'summary';
  deityTierId: 'bronze' | 'epic' | 'primordial';
  treasureTierId: 'postnatal' | 'innate' | 'chaos_vault';
  ripProgress: number;
  dissolve: number;
  items: PackRevealItem[];
  revealIdx: number;
  revealTimer: number;
  chargeStepPlayed: number;
  flipped: boolean;
  cardFlip: number;
  flipTarget: number;
  flipCrossedMid: boolean;
  pointerDragging: boolean;
  dragStartX: number;
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function treasureTierToCardMode(tier: TreasureTier): number {
  return tier === 'postnatal' ? 1 : tier === 'innate' ? 2 : tier === 'supreme' ? 3 : 4;
}

const STATUS_SHORT: Record<string, string> = {
  shield: '盾',
  burn: '灼',
  shock: '电',
  wet: '湿',
  stun: '晕',
  seal: '封',
  taunt: '嘲',
  atk_up: '攻+',
  atk_down: '攻-',
  def_up: '护',
  def_down: '破甲',
  spd_up: '速+',
  spd_down: '缓',
  crit_up: '暴+',
  sword_mark: '剑印',
  weak_spot: '破绽',
  undying: '免死',
  thorns: '反伤',
  regen: '再生',
};

const BAD_STATUS_SET = new Set(['burn', 'shock', 'wet', 'stun', 'seal', 'atk_down', 'def_down', 'spd_down', 'sword_mark', 'weak_spot']);

export class MythborneApp {
  public gl!: GlEngine;
  public fx = new FxSystem();
  public choreo = new BattleChoreographer();
  public sound!: SoundEngine;
  public settings!: SettingsData;
  public save!: SaveSlotData;
  public handFan!: HandFanController;

  private uiLayer!: HTMLElement;
  private fxTextLayer!: HTMLElement;
  private toastLayer!: HTMLElement;

  public screen: ScreenId = 'title';
  private modal: 'none' | 'settings' | 'slots' | 'piles' = 'none';
  private showPerfHud = false;

  // Pointer tracking for 3D card tilt
  private normPtrX = 0;
  private normPtrY = 0;

  // Title Showcase
  private titleShowcaseList: Array<{ kind: 'deity' | 'treasure'; id: string }> = [
    { kind: 'deity', id: 'nezha' },
    { kind: 'treasure', id: 'chaos_bell' },
    { kind: 'deity', id: 'yang_jian' },
    { kind: 'treasure', id: 'merit_golden_lotus' },
    { kind: 'deity', id: 'tongtian' },
    { kind: 'deity', id: 'nuwa' },
    { kind: 'deity', id: 'sun_wukong' },
    { kind: 'treasure', id: 'dinghai_pearls' },
  ];
  private titleTimer = 0;
  private titleShowcaseIdx = 0;

  // Pack / Treasure Vault Altar
  private packSession: PackSession = {
    mode: 'deity',
    phase: 'idle',
    deityTierId: 'primordial',
    treasureTierId: 'chaos_vault',
    ripProgress: 0,
    dissolve: 0,
    items: [],
    revealIdx: 0,
    revealTimer: 0,
    chargeStepPlayed: 0,
    flipped: false,
    cardFlip: Math.PI,
    flipTarget: Math.PI,
    flipCrossedMid: false,
    pointerDragging: false,
    dragStartX: 0,
  };

  // Roster & Treasure Collection Inspect State
  private selectedDeityId = 'nezha';
  private rosterPathFilter: 'all' | PathType = 'all';
  private rosterFactionFilter: 'all' | FactionId = 'all';
  private selectedTreasureId = 'chaos_bell';
  private treasureTierFilter: 'all' | TreasureTier = 'all';
  private treasurePathFilter: 'all' | PathType = 'all';
  private inspectFlipped = false;
  private inspectFlipAngle = 0;
  private inspectPurePixelMode = false;
  private inspectTiltX = 0;
  private inspectTiltY = 0;

  // Campaign, Formation & Deck Editor
  private selectedChapter = 1;
  private selectedStageId = '1-1';
  private selectedFormSlot: number | null = null;
  private campaignSubTab: 'formation' | 'deck' = 'formation';

  // Battle Runtime State
  public battleState: BattleState | null = null;
  private battleStage: StageDef | null = null;
  private battleToken = '';
  private battleSessionSeq = 0;
  private battleAutoPlay = false;
  private autoPlayCooldown = 0;
  private autoCardsThisRound = 0;
  private hoveredCardUid: string | null = null;
  private hoveredCardPreview: CardPlayPreview | null = null;
  private inspectedBattleUid: string | null = null;
  private battleVisuals = new Map<string, UnitVisualState>();
  private battleUnitDomMap = new Map<string, HTMLElement>();
  // Full Causal Presentation Snapshot: ensures 1x/2x HUD, Spirit, Piles, Arrays, Guardian, Statuses, WebGL Telegraphs & Death Dissolve stay 100% synced!
  private presentationSnap: {
    round: number;
    spirit: number;
    maxSpirit: number;
    drawCount: number;
    exhaustCount: number;
    discardCount: number;
    playerArray: ActiveArrayState | null;
    enemyArray: ActiveArrayState | null;
    playerGuardian: ActiveGuardianState | null;
    units: Map<
      string,
      {
        hp: number;
        maxHp: number;
        shield: number;
        rage: number;
        alive: boolean;
        bossPhase: number;
        intent: EnemyIntent | null;
        plannedAction: BattleUnit['plannedAction'];
        statuses: StatusEffect[];
      }
    >;
  } | null = null;
  private battleResult: {
    winner: 'player' | 'enemy';
    rounds: number;
    report: BattleSummaryReport;
    reward?: ClaimedRewardSummary;
  } | null = null;

  // Frame loop
  private time = 0;
  private lastRaf = 0;
  private ambientTimer = 0;
  public coldStartMs = 0;
  private bootT0 = performance.now();
  private lastBannerKey = '';

  public async init(): Promise<void> {
    this.settings = loadSettings();
    this.save = loadOrCreateSlot(getActiveSlotIndex());
    this.sound = new SoundEngine(this.settings);
    this.fx.reducedMotion = this.settings.reducedMotion;
    this.battleAutoPlay = !!this.settings.autoPlayCards;

    this.handFan = new HandFanController({
      onHoverCard: (uid, preview) => {
        this.hoveredCardUid = uid;
        this.hoveredCardPreview = preview;
        this.syncPreviewCalloutAndRings();
      },
      onPlayCard: (uid) => this.handlePlayCard(uid),
      onTuckCard: (uid) => this.handleTuckCard(uid),
      onCardHoverSfx: () => this.sound.playCardHover(),
      onHoverCardSfx: (slotIdx, total) => this.sound.playCardHover(slotIdx, total),
      onCardLiftSfx: () => this.sound.playCardLift(),
      onCastReadySfx: () => this.sound.playCardCastReady(),
      onCardDealSfx: (count) => {
        for (let i = 0; i < Math.min(4, count); i++) this.sound.playCardDraw(i);
      },
      getTargetPoints: (preview) => this.resolveCardTargetPoints(preview),
      onCardFlightLaunch: (card, fromRect, preview, done) => this.launchPlayedCardSpectacle(card, fromRect, preview, done),
      onTuckFlightLaunch: (_card, fromRect) => this.launchTuckSpectacle(fromRect),
    });
    this.handFan.setReducedMotion(this.settings.reducedMotion);

    const canvas = document.getElementById('stage-canvas') as HTMLCanvasElement;
    this.uiLayer = document.getElementById('ui-layer')!;
    this.fxTextLayer = document.getElementById('fx-text-layer')!;
    this.toastLayer = document.getElementById('toast-layer')!;

    this.gl = new GlEngine(canvas, this.settings);
    this.bindGlobalEvents(canvas);
    this.renderUi();

    await this.gl.loadAllAssets();
    this.coldStartMs = Math.round(performance.now() - this.bootT0);
    this.renderUi();

    this.lastRaf = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private getAtlasMap(): AtlasFrameMap {
    return {
      deities: this.gl.cardFrames,
      deityW: this.gl.cardAtlasW,
      deityH: this.gl.cardAtlasH,
      treasures: this.gl.treasureFrames,
      treasureW: this.gl.treasureAtlasW,
      treasureH: this.gl.treasureAtlasH,
    };
  }

  private getThumbBgCss(kind: 'deity' | 'treasure', artId: string): string {
    if (kind === 'treasure') {
      const fr = this.gl.treasureFrames[artId];
      if (fr) {
        const bx = (fr.x / Math.max(1, this.gl.treasureAtlasW - fr.w)) * 100;
        const by = (fr.y / Math.max(1, this.gl.treasureAtlasH - fr.h)) * 100;
        const sx = (this.gl.treasureAtlasW / fr.w) * 100;
        const sy = (this.gl.treasureAtlasH / fr.h) * 100;
        return `background-image:url('./assets/treasures_atlas.png');background-position:${bx.toFixed(2)}% ${by.toFixed(2)}%;background-size:${sx.toFixed(1)}% ${sy.toFixed(1)}%;`;
      }
      return `background:linear-gradient(135deg,#2a263d,#15141f);`;
    }
    const fr = this.gl.cardFrames[artId] || this.gl.cardFrames.sun_wukong;
    if (!fr) return '';
    const bx = (fr.x / Math.max(1, this.gl.cardAtlasW - fr.w)) * 100;
    const by = (fr.y / Math.max(1, this.gl.cardAtlasH - fr.h)) * 100;
    const sx = (this.gl.cardAtlasW / fr.w) * 100;
    const sy = (this.gl.cardAtlasH / fr.h) * 100;
    return `background-image:url('./assets/cards_atlas.png');background-position:${bx.toFixed(2)}% ${by.toFixed(2)}%;background-size:${sx.toFixed(1)}% ${sy.toFixed(1)}%;`;
  }

  private bindGlobalEvents(canvas: HTMLCanvasElement): void {
    window.addEventListener('resize', () => {
      this.gl.resize();
      if (this.screen === 'battle' && this.battleState) {
        this.layoutBattleVisuals();
      }
    });

    const unlock = () => this.sound.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    window.addEventListener('pointermove', (e) => {
      this.normPtrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      this.normPtrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;

      if (this.screen === 'packs' && this.packSession.pointerDragging && this.packSession.phase === 'idle') {
        const dx = Math.max(0, e.clientX - this.packSession.dragStartX);
        const prog = Math.min(1, dx / Math.min(260, window.innerWidth * 0.34));
        if (prog > this.packSession.ripProgress) {
          this.packSession.ripProgress = prog;
          this.sound.playRipScratch(prog);
          this.fx.spawnPackTearSparks(e.clientX, e.clientY, [1.0, 0.82, 0.38]);
          if (prog >= 0.82) {
            this.packSession.pointerDragging = false;
            this.triggerPackOpen();
          }
        }
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (this.screen === 'packs') {
        if (this.packSession.phase === 'idle') {
          this.packSession.pointerDragging = true;
          this.packSession.dragStartX = e.clientX;
        } else if (this.packSession.phase === 'revealing') {
          this.advancePackReveal();
        }
      } else if (this.screen === 'title') {
        this.titleShowcaseIdx = (this.titleShowcaseIdx + 1) % this.titleShowcaseList.length;
        this.sound.play('ui_tab', 0.55);
        this.renderUi();
      }
    });

    window.addEventListener('pointerup', () => {
      if (this.packSession.pointerDragging && this.packSession.phase === 'idle') {
        this.packSession.pointerDragging = false;
        if (this.packSession.ripProgress > 0.35) this.triggerPackOpen();
        else this.packSession.ripProgress = 0;
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'F3') {
        this.showPerfHud = !this.showPerfHud;
        this.renderUi();
      } else if (e.key === 'Escape' && this.modal !== 'none') {
        this.modal = 'none';
        this.renderUi();
      } else if (e.code === 'Space' && this.screen === 'battle' && this.battleState && this.modal === 'none') {
        e.preventDefault();
        if (this.choreo.isBusy()) {
          this.choreo.flushRemaining(this.battleVisuals, this.battleState, this.makeChoreoCallbacks());
          this.presentationSnap = null;
          this.syncBattleHud();
        } else if (this.battleState.phase === 'player_planning' && !this.handFan.isCardInFlight()) {
          this.handleExecuteArena();
        }
      } else if (e.code === 'Space' && this.screen === 'packs' && this.packSession.phase === 'revealing') {
        e.preventDefault();
        this.advancePackReveal();
      }
    });
  }

  public showToast(msg: string): void {
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = msg;
    this.toastLayer.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }

  public spawnFloatingText(text: string, x: number, y: number, cls: string): void {
    if (this.screen !== 'battle' || this.battleResult) return;
    const el = document.createElement('div');
    el.className = `float-text ${cls}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.fxTextLayer.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  public navigate(next: ScreenId): void {
    this.screen = next;
    this.modal = 'none';
    this.inspectedBattleUid = null;
    this.hoveredCardPreview = null;
    this.fx.clear();
    this.fxTextLayer.innerHTML = '';
    if (next !== 'battle') {
      this.battleSessionSeq += 1;
      this.battleState = null;
      this.presentationSnap = null;
      this.choreo.clear();
      this.handFan.reset();
      const flightLayer = document.getElementById('card-flight-layer');
      if (flightLayer) flightLayer.innerHTML = '';
      this.sound.setBgmMood('menu');
    }
    if (next === 'packs') {
      this.packSession.phase = 'idle';
      this.packSession.ripProgress = 0;
      this.packSession.dissolve = 0;
    }
    this.sound.play('ui_tab', 0.6);
    this.renderUi();
  }

  // ============================================================================
  // PACK & TREASURE VAULT OPENING FLOW
  // ============================================================================

  public triggerPackOpen(): void {
    if (this.packSession.phase !== 'idle') return;
    const items: PackRevealItem[] = [];

    if (this.packSession.mode === 'deity') {
      const res = openBoosterPack(this.save, this.packSession.deityTierId);
      if (!res.ok || !res.pulls) {
        this.sound.play('ui_error', 0.7);
        this.showToast(res.msg || '无法开启卡包');
        this.packSession.ripProgress = 0;
        return;
      }
      for (const p of res.pulls as PullOutcome[]) {
        const d = DEITIES[p.deityId];
        items.push({
          kind: 'deity',
          id: p.deityId,
          name: d.name,
          subtitle: `${d.title} · ${DEITY_PATH_INFO[d.path].name}`,
          rarity: d.rarity,
          cardMode: 0,
          isMerit: false,
          isNew: p.isNew,
          shardsGained: p.shardsGained,
          essenceGained: 0,
          frameHex: RARITY_INFO[d.rarity].color,
          elemHex: ELEMENT_INFO[d.element].color,
        });
      }
    } else {
      const res = openTreasureVault(this.save, this.packSession.treasureTierId);
      if (!res.ok || !res.pulls) {
        this.sound.play('ui_error', 0.7);
        this.showToast(res.msg || '无法开启灵宝匣');
        this.packSession.ripProgress = 0;
        return;
      }
      for (const p of res.pulls as TreasurePullOutcome[]) {
        const t = TREASURES[p.treasureId];
        const ti = TREASURE_TIER_INFO[t.tier];
        items.push({
          kind: 'treasure',
          id: p.treasureId,
          name: t.name,
          subtitle: `${ti.name} · ${PATH_INFO[t.path].name}${t.isMerit ? ' · 功德' : ''}`,
          rarity: ti.rank,
          cardMode: treasureTierToCardMode(t.tier),
          isMerit: !!t.isMerit,
          isNew: p.isNew,
          shardsGained: p.shardsGained,
          essenceGained: p.essenceGained,
          frameHex: ti.borderColor,
          elemHex: PATH_INFO[t.path].badgeColor,
        });
      }
    }

    this.packSession.items = items;
    this.packSession.phase = 'ripping';
    this.packSession.ripProgress = 1;
    this.packSession.dissolve = 0;
    this.sound.play('pack_explode', 0.82);
    this.fx.addShake(9);
    this.fx.addShockwave(this.gl.width * 0.5, this.gl.height * 0.44, 0.82);
    this.fx.spawnSparks(this.gl.width * 0.5, this.gl.height * 0.44, 32, [1.0, 0.84, 0.36, 1], 280, 9, 0.65, 90, 'star', true);
    this.renderUi();
  }

  private beginCardReveal(idx: number): void {
    const ps = this.packSession;
    if (idx >= ps.items.length) {
      ps.phase = 'summary';
      this.renderUi();
      return;
    }
    ps.revealIdx = idx;
    ps.revealTimer = 0;
    ps.chargeStepPlayed = 0;
    ps.flipped = false;
    ps.cardFlip = Math.PI;
    ps.flipTarget = Math.PI;
    ps.flipCrossedMid = false;
    this.renderUi();
  }

  public advancePackReveal(): void {
    const ps = this.packSession;
    if (ps.phase !== 'revealing') return;
    if (!ps.flipped) {
      ps.flipped = true;
      ps.flipTarget = 0;
      const item = ps.items[ps.revealIdx];
      if (item.kind === 'treasure') {
        const tdef = TREASURES[item.id];
        this.sound.playTreasureReveal(tdef?.tier || 'postnatal', !!tdef?.isMerit);
      } else {
        const rarKey = `reveal_${Math.min(4, Math.max(0, item.rarity))}` as 'reveal_0';
        this.sound.play(rarKey, 0.85);
      }
      if (item.rarity >= 2 || item.cardMode >= 3) {
        this.fx.addShake(item.cardMode === 4 || item.rarity >= 4 ? 10 : 6);
        this.fx.addShockwave(this.gl.width * 0.5, this.gl.height * 0.43, 0.72);
        this.fx.spawnSparks(this.gl.width * 0.5, this.gl.height * 0.43, 24, [...hexToRgb01(item.frameHex), 1], 240, 8, 0.6, 50, 'star', true);
      }
      this.renderUi();
    } else {
      this.beginCardReveal(ps.revealIdx + 1);
    }
  }

  // ============================================================================
  // BATTLE LIFECYCLE (Tactical Fan Hand + Automatic Turn-Based Arena)
  // ============================================================================

  public startBattle(stage: StageDef, seed = Date.now() & 0x7fffffff): void {
    const deployed = this.save.formation.filter(Boolean);
    if (deployed.length === 0) {
      this.showToast('请至少编排 1 名神将上阵！');
      return;
    }

    this.battleStage = stage;
    this.battleSessionSeq += 1;
    this.battleToken = `${stage.id}_${Date.now()}_${seed}`;
    this.battleResult = null;
    this.presentationSnap = null;
    this.autoCardsThisRound = 0;
    const oldFlight = document.getElementById('card-flight-layer');
    if (oldFlight) oldFlight.innerHTML = '';
    this.hoveredCardPreview = null;
    this.inspectedBattleUid = null;
    this.battleUnitDomMap.clear();
    this.choreo.clear();
    this.fx.clear();
    this.handFan.reset();
    this.handFan.setReducedMotion(this.settings.reducedMotion);

    const { state, events } = createBattleState(stage, this.save, seed);
    this.battleState = state;
    this.save.totalBattles += 1;
    saveSlot(this.save);

    this.screen = 'battle';
    this.modal = 'none';
    const hasBoss = stage.enemies.some((e) => e.isBoss);
    this.sound.setBgmMood(hasBoss ? 'boss' : 'battle');

    this.initBattleVisuals();
    this.renderUi();
    // Apply battle-start opening buffs instantly so player can immediately interact with Fan Hand!
    this.choreo.enqueue(events);
    this.choreo.flushRemaining(this.battleVisuals, this.battleState, this.makeChoreoCallbacks());
    this.syncBattleHud();
  }

  private getSlotScreenPos(team: 'player' | 'enemy', slot: number): { x: number; y: number } {
    const w = this.gl.width;
    const h = this.gl.height;
    const mobile = w <= 900;
    const col = slot % 3;
    const colSpread = mobile ? Math.min(112, w * 0.29) : Math.min(232, w * 0.182);
    const cx = w * 0.5 + (col - 1) * colSpread;

    if (team === 'enemy') {
      // Enemy: 0..2 back row, 3..5 front row (17px vertical clearance between rows!)
      const isBack = slot <= 2;
      return { x: cx, y: h * (isBack ? 0.200 : 0.352) };
    }
    // Player: 0..2 front row, 3..5 back row (27px center arena lane, 20px row gap, 40px above Fan Hand!)
    const isFront = slot <= 2;
    return { x: cx, y: h * (isFront ? 0.516 : 0.672) };
  }

  private initBattleVisuals(): void {
    this.battleVisuals.clear();
    if (!this.battleState) return;
    for (const u of this.battleState.units) {
      const pos = this.getSlotScreenPos(u.team, u.slot);
      this.battleVisuals.set(u.uid, {
        x: pos.x,
        y: pos.y,
        baseX: pos.x,
        baseY: pos.y,
        offsetX: 0,
        offsetY: 0,
        roll: 0,
        lift: 0,
        hitFlash: 0,
        dissolve: 0,
        tiltX: 0,
        tiltY: 0,
        seed: (u.slot + 1) * 1.37 + (u.team === 'enemy' ? 5.1 : 0.4),
        ghosts: [],
        ghostHpPct: 100,
        scalePulse: 0,
      });
    }
  }

  private layoutBattleVisuals(): void {
    if (!this.battleState) return;
    for (const u of this.battleState.units) {
      const v = this.battleVisuals.get(u.uid);
      if (!v) continue;
      const pos = this.getSlotScreenPos(u.team, u.slot);
      v.baseX = pos.x;
      v.baseY = pos.y;
    }
  }

  private capturePresentationSnapshot(): void {
    const st = this.battleState;
    if (!st) return;
    const units = new Map<
      string,
      {
        hp: number;
        maxHp: number;
        shield: number;
        rage: number;
        alive: boolean;
        bossPhase: number;
        intent: EnemyIntent | null;
        plannedAction: BattleUnit['plannedAction'];
        statuses: StatusEffect[];
      }
    >();
    for (const u of st.units) {
      units.set(u.uid, {
        hp: u.hp,
        maxHp: u.maxHp,
        shield: getShieldTotal(u),
        rage: u.rage,
        alive: u.alive,
        bossPhase: u.bossPhase,
        intent: u.intent ? { ...u.intent } : null,
        plannedAction: u.plannedAction,
        statuses: u.statuses.map((s) => ({ ...s })),
      });
    }
    this.presentationSnap = {
      round: st.round,
      spirit: st.spirit,
      maxSpirit: st.maxSpirit,
      drawCount: st.drawPile.length,
      exhaustCount: st.exhaustPile.length,
      discardCount: st.discardPile.length,
      playerArray: st.playerArray ? { ...st.playerArray } : null,
      enemyArray: st.enemyArray ? { ...st.enemyArray } : null,
      playerGuardian: st.playerGuardian ? { ...st.playerGuardian } : null,
      units,
    };
  }

  private getDisplayUnit(u: BattleUnit) {
    if (this.presentationSnap && this.choreo.isBusy()) {
      const snap = this.presentationSnap.units.get(u.uid);
      if (snap) return snap;
    }
    return {
      hp: u.hp,
      maxHp: u.maxHp,
      shield: getShieldTotal(u),
      rage: u.rage,
      alive: u.alive,
      bossPhase: u.bossPhase,
      intent: u.intent,
      plannedAction: u.plannedAction,
      statuses: u.statuses,
    };
  }

  private getDisplayArraysAndGuardian(st: BattleState) {
    if (this.presentationSnap && this.choreo.isBusy()) {
      return {
        playerArray: this.presentationSnap.playerArray,
        enemyArray: this.presentationSnap.enemyArray,
        playerGuardian: this.presentationSnap.playerGuardian,
      };
    }
    return {
      playerArray: st.playerArray,
      enemyArray: st.enemyArray,
      playerGuardian: st.playerGuardian,
    };
  }

  private applyPresentationEvent(ev: BattleEvent): void {
    const snap = this.presentationSnap;
    if (!snap) return;
    let dirty = false;

    if (ev.type === 'damage') {
      const du = snap.units.get(ev.targetUid);
      if (du) {
        du.shield = Math.max(0, du.shield - ev.shieldAbsorbed);
        du.hp = Math.max(0, du.hp - ev.amount);
        dirty = true;
      }
    } else if (ev.type === 'heal') {
      const du = snap.units.get(ev.targetUid);
      if (du) {
        du.alive = true;
        du.hp = Math.min(du.maxHp, du.hp + ev.amount);
        dirty = true;
      }
    } else if (ev.type === 'shield') {
      const du = snap.units.get(ev.targetUid);
      if (du) {
        du.shield = Math.min(Math.round(du.maxHp * 0.48), du.shield + ev.amount);
        dirty = true;
      }
    } else if (ev.type === 'rage') {
      const du = snap.units.get(ev.targetUid);
      if (du) {
        du.rage = ev.value;
        dirty = true;
      }
    } else if (ev.type === 'status') {
      const du = snap.units.get(ev.targetUid);
      if (du && ev.kind !== 'shield') {
        const existing = du.statuses.find((s) => s.kind === ev.kind);
        if (existing) existing.stacks = Math.min(3, existing.stacks + 1);
        else du.statuses.push({ id: `snap_${ev.kind}`, kind: ev.kind, turns: 2, stacks: 1, value: 0, sourceId: 'snap' });
        dirty = true;
      }
    } else if (ev.type === 'death') {
      const du = snap.units.get(ev.targetUid);
      if (du) {
        du.hp = 0;
        du.alive = false;
        dirty = true;
      }
    } else if (ev.type === 'death_intercept') {
      const du = snap.units.get(ev.targetUid);
      if (du) {
        du.hp = Math.min(du.maxHp, Math.max(1, ev.healAmount));
        du.alive = true;
        dirty = true;
      }
    } else if (ev.type === 'phase_transition') {
      const du = snap.units.get(ev.uid);
      if (du) {
        du.bossPhase = ev.phase;
        dirty = true;
      }
    } else if (ev.type === 'exclusive_armed') {
      const du = snap.units.get(ev.uid);
      if (du) {
        du.plannedAction = 'exclusive';
        dirty = true;
      }
    } else if (ev.type === 'array_deployed') {
      if (ev.array.team === 'player') snap.playerArray = { ...ev.array };
      else snap.enemyArray = { ...ev.array };
      dirty = true;
    } else if (ev.type === 'array_broken' || ev.type === 'array_expired') {
      if (ev.array.team === 'player') snap.playerArray = null;
      else snap.enemyArray = null;
      dirty = true;
    } else if (ev.type === 'guardian_set') {
      if (ev.guardian.team === 'player') snap.playerGuardian = { ...ev.guardian };
      dirty = true;
    } else if (ev.type === 'guardian_triggered') {
      if (ev.guardian.team === 'player') snap.playerGuardian = null;
      if (ev.guardian.effectKey === 'tishen_straw_doll') {
        // Reflect lethal save immediately on display snapshot
        const st = this.battleState;
        if (st) {
          for (const u of st.units.filter((x) => x.team === ev.guardian.team && x.alive)) {
            const du = snap.units.get(u.uid);
            if (du && du.hp <= 0) du.hp = Math.max(1, Math.round(du.maxHp * 0.28));
          }
        }
      }
      dirty = true;
    } else if (ev.type === 'card_played') {
      snap.spirit = ev.spiritLeft;
      if (ev.consumed) snap.exhaustCount += 1;
      else snap.discardCount += 1;
      dirty = true;
    } else if (ev.type === 'card_drawn') {
      snap.drawCount = Math.max(0, snap.drawCount - ev.cards.length);
      dirty = true;
    } else if (ev.type === 'round_start') {
      snap.round = ev.round;
      snap.spirit = ev.spirit;
      snap.maxSpirit = ev.maxSpirit;
      if (this.battleState) {
        snap.drawCount = this.battleState.drawPile.length;
        snap.exhaustCount = this.battleState.exhaustPile.length;
        snap.discardCount = this.battleState.discardPile.length;
      }
      dirty = true;
    } else if (ev.type === 'enemy_intents_declared') {
      for (const intent of ev.intents) {
        const du = snap.units.get(intent.uid);
        if (du) du.intent = { ...intent };
      }
      dirty = true;
    } else if (ev.type === 'battle_end') {
      this.presentationSnap = null;
      return;
    }

    if (dirty) this.syncBattleHud();
  }

  private resolveCardTargetPoints(preview: CardPlayPreview): Array<{ x: number; y: number; kind: 'enemy' | 'ally' | 'anchor' | 'center' }> {
    const pts: Array<{ x: number; y: number; kind: 'enemy' | 'ally' | 'anchor' | 'center' }> = [];
    if (preview.anchorUid) {
      const av = this.battleVisuals.get(preview.anchorUid);
      if (av) pts.push({ x: av.x, y: av.y, kind: 'anchor' });
    }
    for (const uid of preview.targetUids) {
      const v = this.battleVisuals.get(uid);
      if (v) pts.push({ x: v.x, y: v.y, kind: 'enemy' });
    }
    if (pts.length === 0) {
      for (const uid of preview.beneficiaryUids) {
        const v = this.battleVisuals.get(uid);
        if (v) pts.push({ x: v.x, y: v.y, kind: 'ally' });
      }
    }
    if (pts.length === 0) {
      pts.push({ x: this.gl.width * 0.5, y: this.gl.height * 0.44, kind: 'center' });
    }
    return pts;
  }

  private launchPlayedCardSpectacle(
    card: CombatCardInstance,
    fromRect: CardFlightRect,
    preview: CardPlayPreview,
    done: () => void,
  ): void {
    const targets = this.resolveCardTargetPoints(preview);
    let toPoint = { x: this.gl.width * 0.5, y: this.gl.height * 0.43 };
    if (card.category === 'deity' && card.ownerDeityUid) {
      const ov = this.battleVisuals.get(card.ownerDeityUid);
      if (ov) toPoint = { x: ov.x, y: ov.y };
    } else if (card.category === 'array' && preview.anchorUid) {
      const av = this.battleVisuals.get(preview.anchorUid);
      if (av) toPoint = { x: av.x, y: av.y };
    } else if (card.category === 'guardian') {
      const flank = document.getElementById('battle-flank-left');
      if (flank && flank.offsetParent) {
        const r = flank.getBoundingClientRect();
        toPoint = { x: r.left + r.width * 0.5, y: r.top + r.height * 0.72 };
      } else {
        toPoint = { x: this.gl.width * 0.5, y: this.gl.height * 0.56 };
      }
    } else if (targets.length > 0) {
      const avgX = targets.reduce((s, p) => s + p.x, 0) / targets.length;
      const avgY = targets.reduce((s, p) => s + p.y, 0) / targets.length;
      toPoint = { x: avgX, y: avgY };
    }

    const accentHex = getCardAccentHex(card);
    const tierLabel = getCardTierLabel(card);
    const flightCat = card.category === 'deity' ? card.path || 'martial' : card.category;
    this.sound.playCardFlight(flightCat, card.treasureTier);

    const speedMult = this.settings.battleSpeed === 3 ? 2.4 : this.settings.battleSpeed === 2 ? 1.5 : 1.0;
    const isHighTier =
      card.category === 'deity' ||
      card.category === 'array' ||
      card.treasureTier === 'supreme' ||
      card.treasureTier === 'chaos';

    if (!card.reusable) {
      const exBtn = document.getElementById('btn-open-exhaust-pile');
      if (exBtn) {
        const er = exBtn.getBoundingClientRect();
        void launchExhaustDissolve(fromRect, { x: er.left + er.width * 0.5, y: er.top + er.height * 0.5 }, accentHex, this.settings.reducedMotion);
      }
    }

    const sessionSeq = this.battleSessionSeq;
    this.handFan.setCardInFlight(card.uid, true);
    const endBtn = document.getElementById('btn-execute-arena') as HTMLButtonElement | null;
    if (endBtn) endBtn.disabled = true;

    void launchCardFlight({
      card,
      fromRect,
      toPoint,
      accentHex,
      tierLabel,
      reducedMotion: this.settings.reducedMotion,
      speedMult,
      onProgress: (x, y, vx, vy, prog) => {
        if (this.screen !== 'battle' || sessionSeq !== this.battleSessionSeq) return;
        if (prog > 0.14 && prog < 0.90) {
          this.fx.spawnCardFlightStep(x, y, vx, vy, accentHex, card.category);
        }
      },
      onArrive: () => {
        if (this.screen !== 'battle' || sessionSeq !== this.battleSessionSeq) return;
        this.fx.spawnCardFlightBurst(toPoint.x, toPoint.y, accentHex, isHighTier);
        done();
      },
    }).finally(() => {
      this.handFan.setCardInFlight(card.uid, false);
      if (this.screen === 'battle' && sessionSeq === this.battleSessionSeq) {
        this.syncBattleHud();
      }
    });
  }

  private launchTuckSpectacle(fromRect: CardFlightRect): void {
    this.sound.playCardTuck();
    const drawBtn = document.getElementById('btn-open-draw-pile');
    const drawRect: CardFlightRect = drawBtn
      ? (() => {
          const r = drawBtn.getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height };
        })()
      : { x: 40, y: window.innerHeight - 60, w: 68, h: 28 };
    void launchTuckFlight(fromRect, drawRect, this.settings.reducedMotion);
  }

  public handlePlayCard(cardUid: string): void {
    if (this.screen !== 'battle' || !this.battleState || this.battleState.phase !== 'player_planning' || this.choreo.isBusy()) {
      if (this.screen === 'battle' && this.battleState) this.syncBattleHud();
      return;
    }
    const card = this.battleState.hand.find((c) => c.uid === cardUid);
    if (this.settings.battleSpeed < 3) this.capturePresentationSnapshot();
    const res = playCard(this.battleState, cardUid);
    if (!res.ok) {
      this.presentationSnap = null;
      this.sound.play('ui_error', 0.65);
      this.showToast(res.reason || '无法打出该手牌');
      this.syncBattleHud();
      return;
    }
    if (card) this.sound.playCardPlay(card.category);
    this.hoveredCardUid = null;
    this.hoveredCardPreview = null;
    this.layoutBattleVisuals();
    this.choreo.enqueue(res.events);
    this.syncBattleHud();
  }

  public handleTuckCard(cardUid: string): void {
    if (this.screen !== 'battle' || !this.battleState || this.battleState.phase !== 'player_planning' || this.choreo.isBusy()) return;
    const res = tuckCard(this.battleState, cardUid);
    if (!res.ok) {
      this.sound.play('ui_error', 0.6);
      this.showToast(res.reason || '无法换牌');
      return;
    }
    this.sound.playCardDraw(0);
    this.showToast('已将手牌置底并重抽 1 张！');
    this.hoveredCardUid = null;
    this.hoveredCardPreview = null;
    this.syncBattleHud();
  }

  public handleExecuteArena(): void {
    if (this.screen !== 'battle' || !this.battleState || this.battleState.phase !== 'player_planning' || this.choreo.isBusy() || this.handFan.isCardInFlight()) return;
    this.sound.playWarDrum(0.55);
    this.hoveredCardUid = null;
    this.hoveredCardPreview = null;
    this.autoCardsThisRound = 0;
    this.handFan.hideTargetingArc();
    if (this.settings.battleSpeed < 3) this.capturePresentationSnapshot();
    const events = executeArenaRound(this.battleState);
    this.choreo.enqueue(events);
    this.syncBattleHud();
  }

  private makeChoreoCallbacks() {
    return {
      onFloatingText: (c: { text: string; x: number; y: number; cls: string }) => {
        this.spawnFloatingText(c.text, c.x, c.y, c.cls);
      },
      onAudioSkill: (vfx: string, tier: SkillSfxTier) => {
        this.sound.playSkillSfx(vfx as SignatureVfxId, tier);
      },
      onAudioSfx: (
        kind: 'hit' | 'crit' | 'heal' | 'shield' | 'death' | 'array' | 'array_break' | 'guardian' | 'reaction' | 'phase',
        extra?: string,
      ) => {
        if (kind === 'hit') this.sound.play('atk_impact', 0.65);
        else if (kind === 'crit') this.sound.play('hit_heavy', 0.8);
        else if (kind === 'heal') this.sound.play('skill_heal', 0.62);
        else if (kind === 'shield') this.sound.play('skill_shield', 0.62);
        else if (kind === 'death') this.sound.play('skill_void', 0.72);
        else if (kind === 'array') this.sound.playCardPlay('array');
        else if (kind === 'array_break') this.sound.playArrayBreak();
        else if (kind === 'guardian') this.sound.playGuardianFlip();
        else if (kind === 'reaction') this.sound.playElementReaction((extra || 'electro_charge') as ElementReactionKind);
        else if (kind === 'phase') this.sound.playWarDrum(0.75);
      },
      onDuckBgm: (dur: number, ratio = 0.35) => this.sound.duckBgm(dur, ratio),
      onBattleEnded: (winner: 'player' | 'enemy', rounds: number, report: BattleSummaryReport) => {
        this.fxTextLayer.innerHTML = '';
        let reward: ClaimedRewardSummary | undefined;
        if (winner === 'player' && this.battleStage) {
          reward = claimBattleVictory(this.save, this.battleStage, this.battleToken);
        }
        this.battleResult = { winner, rounds, report, reward };
        this.renderUi();
      },
      onStateVisualDirty: () => {
        this.layoutBattleVisuals();
        this.syncBattleHud();
      },
      onEventDispatched: (ev: BattleEvent) => {
        this.applyPresentationEvent(ev);
      },
    };
  }

  // ============================================================================
  // FRAME LOOP & WEBGL2 SCENE SUBMISSION
  // ============================================================================

  private loop(now: number): void {
    const dtMs = Math.min(100, Math.max(1, now - this.lastRaf));
    this.lastRaf = now;
    const dt = dtMs / 1000;
    this.time += dt;
    this.gl.recordFrameMs(dtMs);

    this.updateState(dt);
    this.renderWebGL();

    requestAnimationFrame((t) => this.loop(t));
  }

  private updateState(dt: number): void {
    this.fx.update(dt);

    // Ambient floating dust motes on battlefield
    this.ambientTimer += dt;
    if (this.ambientTimer > (this.screen === 'battle' ? 0.24 : 0.55)) {
      this.ambientTimer = 0;
      const sc = this.screen === 'battle' && this.battleState ? this.battleState.scene : 'primordial_chaos';
      this.fx.spawnAmbientMote(this.gl.width, this.gl.height, sc);
    }

    if (this.screen === 'title') {
      this.titleTimer += dt;
      if (this.titleTimer > 6.5) {
        this.titleTimer = 0;
        this.titleShowcaseIdx = (this.titleShowcaseIdx + 1) % this.titleShowcaseList.length;
        const lbl = document.getElementById('title-showcase-label');
        if (lbl) lbl.textContent = this.getTitleShowcaseLabel();
      }
    }

    if (this.screen === 'roster' || this.screen === 'treasures') {
      const targetFlip = this.inspectFlipped ? Math.PI : 0;
      this.inspectFlipAngle += (targetFlip - this.inspectFlipAngle) * Math.min(1, dt * 10);
      const tX = this.inspectPurePixelMode ? 0 : this.normPtrX * 0.28;
      const tY = this.inspectPurePixelMode ? 0 : -this.normPtrY * 0.22;
      this.inspectTiltX += (tX - this.inspectTiltX) * Math.min(1, dt * 9);
      this.inspectTiltY += (tY - this.inspectTiltY) * Math.min(1, dt * 9);
    }

    if (this.screen === 'packs') {
      const ps = this.packSession;
      if (ps.phase === 'ripping') {
        ps.dissolve += dt * 2.1;
        if (ps.dissolve >= 1.0) {
          ps.phase = 'revealing';
          this.beginCardReveal(0);
        }
      } else if (ps.phase === 'revealing') {
        ps.cardFlip += (ps.flipTarget - ps.cardFlip) * Math.min(1, dt * 11);
        if (!ps.flipped && this.settings.fastReveal) {
          ps.revealTimer += dt;
          if (ps.revealTimer > 0.24) this.advancePackReveal();
        }
      }
    }

    if (this.screen === 'battle' && this.battleState) {
      this.choreo.update(
        dt,
        this.settings.battleSpeed,
        this.settings.reducedMotion,
        this.settings.skipUltCutscene,
        this.gl.width,
        this.gl.height,
        this.battleState,
        this.battleVisuals,
        this.fx,
        this.makeChoreoCallbacks(),
      );

      // Sync Cinematic Banner & Hand Dock tuck smoothly as choreography completes
      const b = this.choreo.activeBanner;
      const bKey = b ? `${b.kicker}|${b.title}|${b.tag}` : '';
      if (bKey !== this.lastBannerKey) {
        this.lastBannerKey = bKey;
        this.syncCinematicBanner();
      }
      const dockEl = document.querySelector<HTMLElement>('.battle-hand-dock');
      if (dockEl) {
        const busyNow = this.choreo.isBusy();
        const wasExec = dockEl.classList.contains('arena-executing');
        if (!busyNow && this.presentationSnap) {
          this.presentationSnap = null;
          this.syncBattleHud();
        } else if (wasExec !== busyNow) {
          this.syncBattleHud();
        }
      }

      // Smooth spring animation of all battle cards (dissolve strictly follows causal display alive!)
      const ease = Math.min(1, dt * 11);
      for (const u of this.battleState.units) {
        const v = this.battleVisuals.get(u.uid);
        if (!v) continue;
        const disp = this.getDisplayUnit(u);
        v.x += (v.baseX + v.offsetX - v.x) * ease;
        v.y += (v.baseY + v.offsetY - v.y) * ease;
        v.offsetX *= Math.pow(0.001, dt);
        v.offsetY *= Math.pow(0.001, dt);
        v.roll *= Math.pow(0.002, dt);
        v.lift *= Math.pow(0.01, dt);
        v.scalePulse *= Math.pow(0.004, dt);
        v.hitFlash = Math.max(0, v.hitFlash - dt * 4.5);
        if (!disp.alive) v.dissolve = Math.min(1, v.dissolve + dt * 1.6);
        else v.dissolve = Math.max(0, v.dissolve - dt * 2.5);
        for (let i = v.ghosts.length - 1; i >= 0; i--) {
          v.ghosts[i].alpha -= dt * 2.1;
          if (v.ghosts[i].alpha <= 0.02) v.ghosts.splice(i, 1);
        }
      }

      // Optional Full-Auto Card Play Helper (with real Card Flight at 1x/2x + strict anti-loop cap!)
      if (
        this.battleAutoPlay &&
        !this.choreo.isBusy() &&
        !this.handFan.isCardInFlight() &&
        this.battleState.phase === 'player_planning' &&
        !this.battleResult
      ) {
        this.autoPlayCooldown -= dt;
        if (this.autoPlayCooldown <= 0) {
          const nextCard = this.autoCardsThisRound < 8 ? pickAutoCardUid(this.battleState) : null;
          if (nextCard) {
            this.autoCardsThisRound += 1;
            const cObj = this.battleState.hand.find((c) => c.uid === nextCard);
            const rect = this.handFan.getCardRect(nextCard);
            if (cObj && rect && this.settings.battleSpeed < 3) {
              const prev = previewCardPlay(this.battleState, nextCard);
              this.launchPlayedCardSpectacle(cObj, rect, prev, () => this.handlePlayCard(nextCard));
              this.autoPlayCooldown = this.settings.battleSpeed === 2 ? 0.36 : 0.68;
            } else {
              this.handlePlayCard(nextCard);
              this.autoPlayCooldown = this.settings.battleSpeed === 3 ? 0.08 : 0.42;
            }
          } else {
            this.handleExecuteArena();
            this.autoPlayCooldown = this.settings.battleSpeed === 3 ? 0.12 : 0.45;
          }
        }
      }

      this.syncBattleOverlayPositions();
    }

    if (this.showPerfHud) {
      const hud = document.getElementById('perf-hud');
      if (hud) {
        const snap = this.gl.getPerfSnapshot();
        hud.textContent = `FPS ${snap.fps} | Avg ${snap.avgMs}ms | P95 ${snap.p95Ms}ms | P99 ${snap.p99Ms}ms | >33ms:${snap.longFrames33} | ${snap.qualityTier}`;
      }
    }
  }

  private renderWebGL(): void {
    const gl = this.gl;
    if (!gl.isReady()) return;

    gl.beginScenePass();

    if (this.screen === 'battle' && this.battleState) {
      const st = this.battleState;
      const shakeX = this.fx.shakeX;
      const shakeY = this.fx.shakeY;
      gl.drawParallaxBattlefield(
        st.scene,
        this.time,
        shakeX,
        shakeY,
        this.normPtrX * 0.5,
        this.normPtrY * 0.5,
        this.choreo.camZoom,
        this.choreo.camOffX,
        this.choreo.camOffY,
      );

      // Ground Lights + Persistent Formation Arrays + Anchor Tethers (100% synced with causal presentation snapshot)!
      const dispAG = this.getDisplayArraysAndGuardian(st);
      const activeArrays: Array<{
        cx: number;
        cy: number;
        anchorX: number;
        anchorY: number;
        propId: string;
        color: [number, number, number];
        isEnemy: boolean;
      }> = [];
      if (dispAG.playerArray) {
        const av = this.battleVisuals.get(dispAG.playerArray.anchorUid);
        activeArrays.push({
          cx: gl.width * 0.5 + this.choreo.camOffX,
          cy: gl.height * 0.62 + this.choreo.camOffY,
          anchorX: (av ? av.x : gl.width * 0.5) + this.choreo.camOffX,
          anchorY: (av ? av.y : gl.height * 0.62) + this.choreo.camOffY,
          propId: dispAG.playerArray.propId,
          color: [1.0, 0.84, 0.36],
          isEnemy: false,
        });
      }
      if (dispAG.enemyArray) {
        const av = this.battleVisuals.get(dispAG.enemyArray.anchorUid);
        activeArrays.push({
          cx: gl.width * 0.5 + this.choreo.camOffX,
          cy: gl.height * 0.29 + this.choreo.camOffY,
          anchorX: (av ? av.x : gl.width * 0.5) + this.choreo.camOffX,
          anchorY: (av ? av.y : gl.height * 0.29) + this.choreo.camOffY,
          propId: dispAG.enemyArray.propId,
          color: [0.96, 0.32, 0.44],
          isEnemy: true,
        });
      }
      this.fx.submitGroundLayer(gl, this.time, activeArrays);

      // Build live 3D cards for all battle units (exact 74x93 tactical card proportions, zero row overlap!)
      const mobile = gl.width <= 900;
      const baseW = mobile ? 62 : Math.min(75, Math.round(gl.width * 0.059));
      const baseH = Math.round(baseW * (136 / 108));
      const cards: CardRenderItem[] = [];

      const dangerSlots = new Set<number>();
      for (const e of st.units.filter((x) => x.team === 'enemy')) {
        const de = this.getDisplayUnit(e);
        if (de.alive && de.intent?.isDanger) {
          for (const sl of de.intent.targetSlots) dangerSlots.add(sl);
        }
      }

      for (const u of st.units) {
        const v = this.battleVisuals.get(u.uid);
        if (!v || v.dissolve >= 0.99) continue;
        const def = DEITIES[u.deityId];
        if (!def) continue;
        const du = this.getDisplayUnit(u);
        const frameCol = hexToRgb01(RARITY_INFO[def.rarity].color);
        const elemCol = hexToRgb01(ELEMENT_INFO[def.element].color);
        const isAnchor = dispAG.playerArray?.anchorUid === u.uid || dispAG.enemyArray?.anchorUid === u.uid || this.hoveredCardPreview?.anchorUid === u.uid;
        const isDim = this.choreo.spotlightUid && this.choreo.spotlightUid !== u.uid ? this.choreo.spotlightDim : 0;
        const szMult = (u.isBoss ? 1.12 : 1.0) * (1 + v.scalePulse) * this.choreo.camZoom;
        const drawX = (v.x - gl.width * 0.5) * this.choreo.camZoom + gl.width * 0.5 + this.choreo.camOffX + shakeX;
        const drawY = (v.y - gl.height * 0.5) * this.choreo.camZoom + gl.height * 0.5 + this.choreo.camOffY + shakeY;

        // Render dash afterimage ghosts behind caster
        for (const gh of v.ghosts) {
          cards.push({
            id: `${u.uid}_gh`,
            artId: def.artId,
            x: gh.x + shakeX,
            y: gh.y + shakeY,
            w: baseW * szMult,
            h: baseH * szMult,
            rarity: def.rarity,
            tiltX: 0,
            tiltY: 0,
            flip: 0,
            roll: gh.roll,
            lift: 0.4,
            hover: 0,
            seed: v.seed,
            hitFlash: 0.25,
            activeGlow: 0.5,
            telegraph: 0,
            dim: 0,
            dissolve: 0,
            frameColor: frameCol,
            elemColor: elemCol,
            alpha: gh.alpha,
          });
        }

        cards.push({
          id: u.uid,
          artId: def.artId,
          x: drawX,
          y: drawY,
          w: baseW * szMult,
          h: baseH * szMult,
          rarity: def.rarity,
          tiltX: (this.normPtrX * 0.08),
          tiltY: (-this.normPtrY * 0.06),
          flip: 0,
          roll: v.roll,
          lift: v.lift + (du.plannedAction === 'exclusive' ? 0.35 : 0),
          hover: this.inspectedBattleUid === u.uid ? 0.9 : 0,
          seed: v.seed,
          hitFlash: v.hitFlash,
          activeGlow: du.plannedAction === 'exclusive' ? 0.95 : du.plannedAction === 'ultimate' ? 0.55 : 0,
          telegraph: u.team === 'enemy' && du.intent?.isDanger ? 0.85 : 0,
          dangerGlow: u.team === 'player' && dangerSlots.has(u.slot) ? 0.9 : 0,
          anchorGlow: isAnchor ? 1.0 : 0,
          dim: isDim,
          dissolve: v.dissolve,
          frameColor: frameCol,
          elemColor: elemCol,
        });
      }

      gl.drawCards(cards, this.time);
      this.fx.submitOverlayFx(gl, this.time);
      gl.drawParallaxForeground(st.scene, this.time, shakeX, shakeY, this.normPtrX * 0.5, this.normPtrY * 0.5, this.choreo.camZoom, this.choreo.camOffX, this.choreo.camOffY);
    } else {
      // Xuan-Mo (#12131A - #1B1822) atmospheric ink backdrop for non-battle screens
      gl.drawBackdrop(
        this.time,
        [0.64, 0.44],
        [0.071, 0.075, 0.102],
        [0.095, 0.090, 0.135],
        [0.145, 0.125, 0.195],
        [0.92, 0.72, 0.34],
        0.58,
        [this.normPtrX * 0.4, this.normPtrY * 0.4],
      );

      if (this.screen === 'title') {
        const show = this.titleShowcaseList[this.titleShowcaseIdx];
        const isMob = gl.width <= 900;
        const cardH = isMob ? Math.min(255, gl.height * 0.30) : Math.min(390, gl.height * 0.54);
        const cardW = cardH * (show.kind === 'treasure' ? 96 / 112 : 108 / 136);
        const cx = isMob ? gl.width * 0.5 : gl.width * 0.71;
        const cy = isMob ? gl.height * 0.77 : gl.height * 0.49;
        gl.drawCards([this.makeShowcaseCardItem(show.kind, show.id, cx, cy, cardW, cardH, this.normPtrX * 0.25 + Math.sin(this.time * 0.9) * 0.09, -this.normPtrY * 0.2 + Math.cos(this.time * 0.7) * 0.06, 0, false)], this.time);
      } else if (this.screen === 'roster') {
        const isMob = gl.width <= 900;
        const cardH = isMob ? Math.min(188, gl.height * 0.23) : Math.min(365, gl.height * 0.52);
        const cardW = cardH * (108 / 136);
        const cx = gl.width * 0.5;
        const cy = isMob ? 404 : gl.height * 0.47;
        gl.drawCards(
          [this.makeShowcaseCardItem('deity', this.selectedDeityId, cx, cy, cardW, cardH, this.inspectTiltX, this.inspectTiltY, this.inspectFlipAngle, this.inspectPurePixelMode)],
          this.time,
        );
      } else if (this.screen === 'treasures') {
        const isMob = gl.width <= 900;
        const cardH = isMob ? Math.min(184, gl.height * 0.22) : Math.min(360, gl.height * 0.52);
        const cardW = cardH * (96 / 112);
        const cx = gl.width * 0.5;
        const cy = isMob ? 404 : gl.height * 0.47;
        gl.drawCards(
          [this.makeShowcaseCardItem('treasure', this.selectedTreasureId, cx, cy, cardW, cardH, this.inspectTiltX, this.inspectTiltY, this.inspectFlipAngle, this.inspectPurePixelMode)],
          this.time,
        );
      } else if (this.screen === 'packs') {
        const ps = this.packSession;
        const cx = gl.width * 0.5;
        const cy = gl.height * 0.43;
        if (ps.phase === 'idle' || ps.phase === 'ripping') {
          const packH = Math.min(320, gl.height * 0.46);
          const packW = packH * (64 / 92);
          const tierNum =
            ps.mode === 'deity'
              ? (ps.deityTierId === 'bronze' ? 0 : ps.deityTierId === 'epic' ? 1 : 2)
              : (ps.treasureTierId === 'postnatal' ? 0 : ps.treasureTierId === 'innate' ? 1 : 2);
          const packItem: PackRenderItem = {
            tierKey: tierNum === 0 ? 'pack_bronze' : tierNum === 1 ? 'pack_epic' : 'pack_primordial',
            tierNum,
            x: cx,
            y: cy,
            w: packW,
            h: packH,
            tiltX: this.normPtrX * 0.22,
            tiltY: -this.normPtrY * 0.16,
            roll: ps.ripProgress * 0.08,
            lift: 0.35 + ps.ripProgress * 0.4,
            rip: ps.ripProgress,
            dissolve: ps.dissolve,
            glowCol: tierNum === 0 ? [0.62, 0.80, 0.76] : tierNum === 1 ? [0.76, 0.50, 1.0] : [1.0, 0.82, 0.36],
          };
          gl.drawPacks([packItem], this.time);
        } else if (ps.phase === 'revealing' && ps.items[ps.revealIdx]) {
          const it = ps.items[ps.revealIdx];
          const cardH = Math.min(350, gl.height * 0.5);
          const cardW = cardH * (it.kind === 'treasure' ? 96 / 112 : 108 / 136);
          gl.drawCards(
            [this.makeShowcaseCardItem(it.kind, it.id, cx, cy, cardW, cardH, this.normPtrX * 0.24, -this.normPtrY * 0.18, ps.cardFlip, false)],
            this.time,
          );
        }
      }

      this.fx.submitOverlayFx(gl, this.time);
    }

    gl.drawPostProcess(this.fx.shockwaves, this.fx.radialOrigin, this.fx.radialStrength, this.fx.screenFlash, this.fx.flashCol);
  }

  private makeShowcaseCardItem(
    kind: 'deity' | 'treasure',
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    tiltX: number,
    tiltY: number,
    flip: number,
    purePixel: boolean,
  ): CardRenderItem {
    if (kind === 'treasure') {
      const t = TREASURES[id] || TREASURES.chaos_bell;
      const ti = TREASURE_TIER_INFO[t.tier];
      return {
        id: `show_t_${t.id}`,
        artId: t.artId,
        atlasSource: 'treasure',
        cardMode: treasureTierToCardMode(t.tier),
        isMerit: !!t.isMerit,
        x,
        y,
        w,
        h,
        rarity: ti.rank,
        tiltX,
        tiltY,
        flip,
        roll: 0,
        lift: purePixel ? 0 : 0.4,
        hover: purePixel ? 0 : 0.85,
        seed: 2.3,
        hitFlash: 0,
        activeGlow: 0,
        telegraph: 0,
        dim: 0,
        dissolve: 0,
        frameColor: hexToRgb01(ti.borderColor),
        elemColor: hexToRgb01(PATH_INFO[t.path].badgeColor),
        disableLighting: purePixel,
      };
    }
    const d = DEITIES[id] || DEITIES.nezha;
    return {
      id: `show_d_${d.id}`,
      artId: d.artId,
      atlasSource: 'deity',
      cardMode: 0,
      x,
      y,
      w,
      h,
      rarity: d.rarity,
      tiltX,
      tiltY,
      flip,
      roll: 0,
      lift: purePixel ? 0 : 0.4,
      hover: purePixel ? 0 : 0.85,
      seed: 1.7,
      hitFlash: 0,
      activeGlow: 0,
      telegraph: 0,
      dim: 0,
      dissolve: 0,
      frameColor: hexToRgb01(RARITY_INFO[d.rarity].color),
      elemColor: hexToRgb01(ELEMENT_INFO[d.element].color),
      disableLighting: purePixel,
    };
  }

  private getTitleShowcaseLabel(): string {
    const show = this.titleShowcaseList[this.titleShowcaseIdx];
    if (show.kind === 'treasure') {
      const t = TREASURES[show.id];
      return `✦ 3D灵宝材质展台：${t.name}（${TREASURE_TIER_INFO[t.tier].name}·${TREASURE_TIER_INFO[t.tier].styleName}${t.isMerit ? '·功德' : ''}）— 点击切换`;
    }
    const d = DEITIES[show.id];
    return `✦ 3D像素视差展台：${d.name} · ${d.title}（${DEITY_PATH_INFO[d.path].name}）— 移动指针赏立体视差`;
  }

  // ============================================================================
  // UI RENDERING (All 6 Unified Screens + Modals)
  // ============================================================================

  public renderUi(): void {
    const parts: string[] = [];
    if (this.screen !== 'title' && this.screen !== 'battle') {
      parts.push(this.renderTopNav());
    }
    if (this.screen === 'title') parts.push(this.renderTitleScreen());
    else if (this.screen === 'packs') parts.push(this.renderPacksScreen());
    else if (this.screen === 'roster') parts.push(this.renderRosterScreen());
    else if (this.screen === 'treasures') parts.push(this.renderTreasuresScreen());
    else if (this.screen === 'campaign') parts.push(this.renderCampaignScreen());
    else if (this.screen === 'battle') parts.push(this.renderBattleScreen());

    if (this.modal === 'settings') parts.push(this.renderSettingsModal());
    else if (this.modal === 'slots') parts.push(this.renderSlotsModal());
    else if (this.modal === 'piles') parts.push(this.renderPilesModal());

    if (this.showPerfHud) {
      parts.push(`<div id="perf-hud" style="position:fixed;bottom:6px;left:6px;padding:3px 8px;background:rgba(0,0,0,0.8);color:#7ce8ff;font-family:monospace;font-size:11px;z-index:95;">Perf</div>`);
    }

    this.uiLayer.innerHTML = parts.join('');
    this.bindUiEvents();

    if (this.screen === 'battle' && this.battleState) {
      this.battleUnitDomMap.clear();
      this.mountBattleUnitOverlays();
      this.syncBattleHud();
    }
  }

  private renderTopNav(): string {
    const freeDeityPacks = Object.values(this.save.freePacks).reduce((a, b) => a + b, 0);
    const freeTreasurePacks = Object.values(this.save.freeTreasurePacks).reduce((a, b) => a + b, 0);
    const totalFree = freeDeityPacks + freeTreasurePacks;
    const ownedD = Object.keys(this.save.roster).length;
    const ownedT = Object.keys(this.save.treasures).length;

    return `
      <header class="top-nav">
        <div class="nav-brand" data-nav="title">⚔ 洪荒神话 · 封神录</div>
        <div class="nav-tabs">
          <button class="nav-tab ${this.screen === 'campaign' ? 'active' : ''}" data-nav="campaign">征战布阵</button>
          <button class="nav-tab ${this.screen === 'packs' ? 'active' : ''}" data-nav="packs">
            寻仙启匣${totalFree > 0 ? `<span class="nav-badge">${totalFree}</span>` : ''}
          </button>
          <button class="nav-tab ${this.screen === 'roster' ? 'active' : ''}" data-nav="roster">神将 (${ownedD}/${PLAYABLE_DEITY_IDS.length})</button>
          <button class="nav-tab ${this.screen === 'treasures' ? 'active' : ''}" data-nav="treasures">灵宝 (${ownedT}/${ALL_TREASURE_IDS.length})</button>
        </div>
        <div class="res-bar">
          <span class="res-pill">金 <b>${this.save.gold}</b></span>
          <span class="res-pill">玉 <b>${this.save.jade}</b></span>
          <span class="res-pill">丹 <b>${this.save.elixir}</b></span>
          <span class="res-pill">粹 <b>${this.save.essence}</b></span>
          <button class="btn btn-sm" data-open-modal="settings">设置</button>
        </div>
      </header>
    `;
  }

  private renderTitleScreen(): string {
    const ownedD = Object.keys(this.save.roster).length;
    const ownedT = Object.keys(this.save.treasures).length;
    const freeTotal =
      Object.values(this.save.freePacks).reduce((a, b) => a + b, 0) +
      Object.values(this.save.freeTreasurePacks).reduce((a, b) => a + b, 0);

    return `
      <div class="title-wrap">
        <div class="title-left">
          <h1 class="title-logo">洪荒神话</h1>
          <div class="title-sub">封神录 · 旗舰像素战术出牌与自动演武 RPG</div>
          <p class="title-desc">
            执掌 <b>${PLAYABLE_DEITY_IDS.length}</b> 位三系神话神将与 <b>${ALL_TREASURE_IDS.length}</b> 件四阶灵宝，构筑专属 12 张战术牌库。战前布阵、阵眼立阵、护法反制、上拖出牌，观赏神将携真实像素兵器与法相精彩演武！
          </p>
          <div class="title-stats">
            <span class="title-stat-chip">存档 <strong>${this.save.playerName}</strong></span>
            <span class="title-stat-chip">神将 <strong>${ownedD}/${PLAYABLE_DEITY_IDS.length}</strong></span>
            <span class="title-stat-chip">灵宝 <strong>${ownedT}/${ALL_TREASURE_IDS.length}</strong></span>
            <span class="title-stat-chip">秘卷 <strong>${this.save.unlockedScrolls.length}/${ALL_SCROLL_IDS.length}</strong></span>
            <span class="title-stat-chip">战役 <strong>${this.save.clearedStages.filter((s) => !s.startsWith('endless')).length}/15</strong></span>
          </div>
          <div class="title-actions">
            <button class="btn btn-gold btn-hero" data-nav="campaign">启程 · 踏入洪荒</button>
            <button class="btn btn-crimson" data-nav="packs">寻仙启匣 ${freeTotal > 0 ? `(赠${freeTotal})` : ''}</button>
            <button class="btn btn-violet" data-nav="treasures">灵宝藏珍阁</button>
            <button class="btn" data-nav="roster">神将图鉴养成</button>
            <button class="btn" data-open-modal="slots">本地存档槽 (3)</button>
            <button class="btn" data-open-modal="settings" style="grid-column:span 2;">画质 / 音效 / 速度设置</button>
          </div>
        </div>
        <div></div>
      </div>
      <div class="title-showcase-bar" id="title-showcase-label">${this.getTitleShowcaseLabel()}</div>
    `;
  }

  private renderPacksScreen(): string {
    const ps = this.packSession;
    const isDeity = ps.mode === 'deity';
    const pityTxt = isDeity
      ? `仙品保底 <b>${this.save.pityEpic}/5</b> · 神品/洪荒保底 <b>${this.save.pityLegend}/15</b>`
      : `先天至宝保底 <b>${this.save.treasurePitySupreme}/6</b> · 混沌至宝保底 <b>${this.save.treasurePityChaos}/20</b>`;

    let bottomHtml = '';
    if (ps.phase === 'idle') {
      const tiers = isDeity
        ? (['bronze', 'epic', 'primordial'] as const).map((tid) => {
            const t = PACK_TIERS[tid];
            const free = this.save.freePacks[tid] || 0;
            return `
              <div class="pack-tier-card ${ps.deityTierId === tid ? 'active' : ''}" data-select-deity-pack="${tid}">
                <div class="pt-name">${t.name}</div>
                <div class="pt-sub">${t.subtitle}</div>
                <div class="pt-cost">${free > 0 ? `免费赠送 ×${free}` : t.costGold > 0 ? `${t.costGold} 金币` : `${t.costJade} 灵玉`}</div>
              </div>
            `;
          })
        : (['postnatal', 'innate', 'chaos_vault'] as const).map((tid) => {
            const t = TREASURE_PACK_TIERS[tid];
            const free = this.save.freeTreasurePacks[tid] || 0;
            return `
              <div class="pack-tier-card ${ps.treasureTierId === tid ? 'active' : ''}" data-select-treasure-pack="${tid}">
                <div class="pt-name">${t.name}</div>
                <div class="pt-sub">${t.subtitle}</div>
                <div class="pt-cost">${free > 0 ? `免费启匣 ×${free}` : t.costGold > 0 ? `${t.costGold} 金币` : `${t.costJade} 灵玉`}</div>
              </div>
            `;
          });

      bottomHtml = `
        <div class="pack-tier-row">${tiers.join('')}</div>
        <div style="display:flex;gap:10px;align-items:center;">
          <button class="btn btn-gold" id="btn-rip-pack" style="padding:10px 28px;font-size:15px;">
            ${isDeity ? '✦ 划开封印 · 召神启卷' : '✦ 破印启匣 · 显化灵宝'}
          </button>
          <span style="color:var(--text-sub);font-size:12px;">或按住卡包向右拖拽撕封</span>
        </div>
      `;
    } else if (ps.phase === 'revealing' && ps.items[ps.revealIdx]) {
      const it = ps.items[ps.revealIdx];
      bottomHtml = `
        <div class="pack-reveal-hud">
          ${
            ps.flipped
              ? `<div style="font-size:18px;font-weight:900;color:${it.frameHex};">${it.name} ${it.isNew ? '<span style="color:#6ce0c5;font-size:12px;">[新收录!]</span>' : `<span style="color:#ffd166;font-size:12px;">[转化碎片+${it.shardsGained}${it.essenceGained ? ` 精粹+${it.essenceGained}` : ''}]</span>`}</div>
                 <div style="color:var(--text-sub);font-size:12px;">${it.subtitle}</div>`
              : `<div style="font-size:15px;color:var(--gold-peak);">点击画布或下方按钮翻开第 ${ps.revealIdx + 1}/${ps.items.length} 张</div>`
          }
          <div style="display:flex;gap:10px;margin-top:4px;">
            <button class="btn btn-gold" id="btn-reveal-next">${ps.flipped ? (ps.revealIdx + 1 >= ps.items.length ? '查看总览' : '下一张') : '翻牌显形'}</button>
            <button class="btn btn-sm" id="btn-reveal-skip">全部翻开</button>
          </div>
        </div>
      `;
    }

    const summaryOverlay =
      ps.phase === 'summary'
        ? `
        <div class="pack-summary-overlay">
          <h2 class="modal-title" style="justify-content:center;">${isDeity ? '✦ 召神圣卷 · 启封收获 ✦' : '✦ 灵宝秘匣 · 破印收获 ✦'}</h2>
          <div class="pack-summary-grid">
            ${ps.items
              .map(
                (it) => `
                <div class="summary-card-chip" style="border-color:${it.frameHex};">
                  <div class="thumb-art" style="${this.getThumbBgCss(it.kind, it.id)}"></div>
                  <div style="font-weight:800;color:${it.frameHex};font-size:13px;">${it.name}</div>
                  <div style="font-size:11px;color:var(--text-sub);">${it.subtitle}</div>
                  <div style="font-size:11px;color:${it.isNew ? '#6ce0c5' : '#ffd166'};font-weight:700;">
                    ${it.isNew ? '★ 新收录' : `碎片 +${it.shardsGained}${it.essenceGained ? ` · 精粹+${it.essenceGained}` : ''}`}
                  </div>
                </div>
              `,
              )
              .join('')}
          </div>
          <div style="display:flex;gap:12px;">
            <button class="btn btn-gold" id="btn-pack-again">继续启封</button>
            <button class="btn" data-nav="${isDeity ? 'roster' : 'treasures'}">前往${isDeity ? '神将养成' : '灵宝藏珍阁'}</button>
          </div>
        </div>
      `
        : '';

    return `
      <div class="packs-wrap">
        <div class="packs-top-bar">
          <div class="pack-mode-tabs">
            <button class="btn ${isDeity ? 'btn-gold' : ''}" data-pack-mode="deity">神将圣卷 (${Object.values(this.save.freePacks).reduce((a, b) => a + b, 0)} 赠)</button>
            <button class="btn ${!isDeity ? 'btn-violet' : ''}" data-pack-mode="treasure">灵宝启匣 (${Object.values(this.save.freeTreasurePacks).reduce((a, b) => a + b, 0)} 赠)</button>
          </div>
          <div class="packs-pity">${pityTxt}</div>
        </div>
        <div class="pack-bottom-bar">${bottomHtml}</div>
      </div>
      ${summaryOverlay}
    `;
  }

  private renderRosterScreen(): string {
    const filtered = PLAYABLE_DEITY_IDS.filter((id) => {
      const d = DEITIES[id];
      if (this.rosterPathFilter !== 'all' && d.path !== this.rosterPathFilter) return false;
      if (this.rosterFactionFilter !== 'all' && d.faction !== this.rosterFactionFilter) return false;
      return true;
    }).sort((a, b) => {
      const oa = this.save.roster[a] ? 1 : 0;
      const ob = this.save.roster[b] ? 1 : 0;
      return ob - oa || DEITIES[b].rarity - DEITIES[a].rarity;
    });

    const d = DEITIES[this.selectedDeityId] || DEITIES.nezha;
    const owned = this.save.roster[d.id];
    const stats = owned
      ? computeDeityStats(owned)
      : { ...d.baseStats, power: Math.round(d.baseStats.hp * 0.45 + d.baseStats.atk * 3.8) };
    const lvCost = owned ? getLevelUpCost(owned.level) : null;
    const starCost = owned ? getStarUpCost(owned.stars) : null;
    const brkCost = owned ? getBreakthroughCost(owned.realm) : null;
    const skCost = owned ? getSkillUpCost(owned.skillLv) : null;

    return `
      <div class="collection-wrap">
        <div class="panel-box collection-list-panel">
          <div class="filter-row">
            ${(['all', 'martial', 'immortal', 'mystic'] as const)
              .map(
                (p) =>
                  `<button class="filter-pill ${this.rosterPathFilter === p ? 'active' : ''}" data-filter-path="${p}">${p === 'all' ? '全三系' : DEITY_PATH_INFO[p].name}</button>`,
              )
              .join('')}
          </div>
          <div class="filter-row">
            ${(['all', 'primordial', 'chan', 'jie', 'west'] as const)
              .map(
                (f) =>
                  `<button class="filter-pill ${this.rosterFactionFilter === f ? 'active' : ''}" data-filter-faction="${f}">${f === 'all' ? '全阵营' : FACTION_INFO[f].name}</button>`,
              )
              .join('')}
          </div>
          <div class="collection-grid">
            ${filtered
              .map((id) => {
                const it = DEITIES[id];
                const ow = this.save.roster[id];
                const deployed = this.save.formation.includes(id);
                return `
                  <div class="unit-thumb ${this.selectedDeityId === id ? 'selected' : ''} ${ow ? '' : 'unowned'}" data-select-deity="${id}">
                    ${deployed ? `<span class="thumb-badge">上阵</span>` : ''}
                    <span class="thumb-path-dot" style="color:${DEITY_PATH_INFO[it.path].color}">${DEITY_PATH_INFO[it.path].short}</span>
                    <div class="thumb-art" style="${this.getThumbBgCss('deity', it.artId)}"></div>
                    <div class="thumb-name" style="color:${RARITY_INFO[it.rarity].color}">${it.name}</div>
                    <div class="thumb-meta">${ow ? `Lv.${ow.level} · ${ow.stars}★` : '未收录'}</div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="inspect-stage-col">
          <div class="inspect-controls">
            <div class="inspect-nameplate">${d.name} · ${RARITY_INFO[d.rarity].name} · ${DEITY_PATH_INFO[d.path].name} · ${ELEMENT_INFO[d.element].name}系</div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-sm" id="btn-inspect-flip">翻转赏卡背</button>
              <button class="btn btn-sm ${this.inspectPurePixelMode ? 'btn-gold' : ''}" id="btn-inspect-pure">
                ${this.inspectPurePixelMode ? '✓ 纯像素静态检视中' : '关光效验像素'}
              </button>
            </div>
          </div>
        </div>

        <div class="panel-box panel-gold detail-panel">
          <div class="detail-head">
            <div>
              <h2 class="detail-name">${d.name}</h2>
              <div class="detail-title">${d.title} · ${FACTION_INFO[d.faction].name}</div>
            </div>
            <span style="padding:3px 8px;border:1px solid ${DEITY_PATH_INFO[d.path].color};color:${DEITY_PATH_INFO[d.path].color};font-weight:800;white-space:nowrap;flex-shrink:0;">
              ${DEITY_PATH_INFO[d.path].name}
            </span>
          </div>
          <div style="color:var(--text-sub);font-size:12px;line-height:1.5;">${d.lore}</div>
          <div style="font-size:12px;color:var(--gold-peak);">
            ${owned ? `Lv.${owned.level}/${getLevelCap(owned.realm)} · ${owned.stars}★ · 【${REALM_NAMES[owned.realm]}】 · 技Lv.${owned.skillLv} · 战力 ${stats.power}` : '尚未收录（可通过寻仙启匣获得）'}
          </div>
          <div class="stat-grid">
            <div class="stat-cell"><span>气血</span><b>${stats.hp}</b></div>
            <div class="stat-cell"><span>攻击</span><b>${stats.atk}</b></div>
            <div class="stat-cell"><span>防御</span><b>${stats.def}</b></div>
            <div class="stat-cell"><span>速度</span><b>${stats.spd}</b></div>
            <div class="stat-cell"><span>暴击</span><b>${Math.round(stats.crit * 100)}%</b></div>
            <div class="stat-cell"><span>暴伤</span><b>${Math.round(stats.critDmg * 100)}%</b></div>
          </div>
          ${
            owned && lvCost && starCost && brkCost && skCost
              ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <button class="btn btn-gold btn-sm" id="btn-lv-up">升级+1 (丹${lvCost.elixir}/金${lvCost.gold})</button>
              <button class="btn btn-sm" id="btn-lv-up5">连升 +5 级</button>
              <button class="btn btn-sm" id="btn-star-up">升星 (${owned.shards}/${starCost.shards}碎)</button>
              <button class="btn btn-sm" id="btn-breakthrough">突破 (石${brkCost.spiritStone}/Lv.${brkCost.reqLevel})</button>
              <button class="btn btn-jade btn-sm" id="btn-skill-up" style="grid-column:span 2;">
                研习三技 Lv.${owned.skillLv}→${Math.min(5, owned.skillLv + 1)} (残卷${skCost.scroll}/金${skCost.gold})
              </button>
            </div>
          `
              : ''
          }
          <div class="skill-card">
            <div class="sk-title"><span>【被动】${d.passive.name}</span><span>常驻</span></div>
            <div>${d.passive.desc}</div>
          </div>
          <div class="skill-card">
            <div class="sk-title"><span>【常规技】${d.basic.name}</span><span>自动 · +${d.basic.rageGain}怒</span></div>
            <div>${d.basic.desc}</div>
          </div>
          <div class="skill-card" style="border-left-color:#9c5ce8;">
            <div class="sk-title"><span>【能量绝技】${d.ultimate.name}</span><span>满100怒自动</span></div>
            <div>${d.ultimate.desc}</div>
          </div>
          <div class="skill-card sk-exclusive">
            <div class="sk-title"><span>【神将专属牌】${d.exclusive.skill.name}</span><span>${d.exclusive.cost}灵力 · 覆盖本轮行动</span></div>
            <div>${d.exclusive.skill.desc}</div>
          </div>
        </div>
      </div>
    `;
  }

  private renderTreasuresScreen(): string {
    const filtered = ALL_TREASURE_IDS.filter((id) => {
      const t = TREASURES[id];
      if (this.treasureTierFilter !== 'all' && t.tier !== this.treasureTierFilter) return false;
      if (this.treasurePathFilter !== 'all' && t.path !== this.treasurePathFilter) return false;
      return true;
    }).sort((a, b) => {
      const oa = this.save.treasures[a] ? 1 : 0;
      const ob = this.save.treasures[b] ? 1 : 0;
      return ob - oa || TREASURE_TIER_INFO[TREASURES[b].tier].rank - TREASURE_TIER_INFO[TREASURES[a].tier].rank;
    });

    const t = TREASURES[this.selectedTreasureId] || TREASURES.chaos_bell;
    const ti = TREASURE_TIER_INFO[t.tier];
    const owned = this.save.treasures[t.id];
    const eqIdx = this.save.equippedTreasures.indexOf(t.id);
    const res = computeResonance(this.save.equippedTreasures);
    const upCost = owned ? getTreasureUpgradeCost(owned.level) : null;
    const refCost = owned ? getTreasureRefineCost(owned.refine) : null;
    const passVal = owned ? getTreasurePassiveValue(t, owned.level, owned.refine) : t.passiveVal;

    return `
      <div class="collection-wrap">
        <div class="panel-box collection-list-panel">
          <div class="filter-row">
            <button class="filter-pill ${this.treasureTierFilter === 'all' ? 'active' : ''}" data-filter-ttier="all">全四阶</button>
            ${TREASURE_TIER_ORDER.map(
              (tier) =>
                `<button class="filter-pill ${this.treasureTierFilter === tier ? 'active' : ''}" data-filter-ttier="${tier}" style="color:${TREASURE_TIER_INFO[tier].accentColor}">${TREASURE_TIER_INFO[tier].shortName}</button>`,
            ).join('')}
          </div>
          <div class="filter-row">
            ${(['all', 'martial', 'immortal', 'mystic'] as const)
              .map(
                (p) =>
                  `<button class="filter-pill ${this.treasurePathFilter === p ? 'active' : ''}" data-filter-tpath="${p}">${p === 'all' ? '全三系' : PATH_INFO[p].name}</button>`,
              )
              .join('')}
          </div>
          <div class="collection-grid">
            ${filtered
              .map((id) => {
                const it = TREASURES[id];
                const itTier = TREASURE_TIER_INFO[it.tier];
                const ow = this.save.treasures[id];
                const equipped = this.save.equippedTreasures.includes(id);
                return `
                  <div class="unit-thumb ${this.selectedTreasureId === id ? 'selected' : ''} ${ow ? '' : 'unowned'}" data-select-treasure="${id}" style="border-color:${this.selectedTreasureId === id ? itTier.accentColor : itTier.borderColor};">
                    ${equipped ? `<span class="thumb-badge">携行</span>` : ''}
                    <span class="thumb-path-dot" style="color:${PATH_INFO[it.path].badgeColor}">${PATH_INFO[it.path].emblem}</span>
                    <div class="thumb-art" style="${this.getThumbBgCss('treasure', it.artId)}"></div>
                    <div class="thumb-name" style="color:${itTier.textColor}">${it.name}</div>
                    <div class="thumb-meta">${itTier.shortName}${it.isMerit ? '·功德' : ''} ${ow ? `Lv.${ow.level}` : '未获'}</div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="inspect-stage-col">
          <div class="inspect-controls">
            <div class="inspect-nameplate" style="border-color:${ti.borderColor};color:${ti.textColor};">
              ${t.name} · ${ti.name}（${ti.styleName}）${t.isMerit ? ` · <span style="color:${MERIT_BADGE_INFO.color}">功德</span>` : ''}
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-sm" id="btn-inspect-flip">翻转赏宝背</button>
              <button class="btn btn-sm ${this.inspectPurePixelMode ? 'btn-gold' : ''}" id="btn-inspect-pure">
                ${this.inspectPurePixelMode ? '✓ 纯像素静态检视中' : '关光效验像素'}
              </button>
            </div>
          </div>
        </div>

        <div class="panel-box panel-gold detail-panel">
          <div class="detail-head">
            <div>
              <h2 class="detail-name" style="color:${ti.accentColor};">${t.name}</h2>
              <div class="detail-title">${t.subtitle} · ${ti.name}（${ti.styleName}）${t.isMerit ? ' · 功德至宝' : ''}</div>
            </div>
            <span style="padding:3px 8px;border:1px solid ${PATH_INFO[t.path].badgeColor};color:${PATH_INFO[t.path].badgeColor};font-weight:800;white-space:nowrap;flex-shrink:0;">${PATH_INFO[t.path].name}</span>
          </div>
          <div style="color:var(--text-sub);font-size:12px;line-height:1.5;">${t.lore}</div>
          ${
            owned && upCost && refCost
              ? `
            <div style="font-size:12px;color:var(--gold-peak);">
              Lv.${owned.level}/20 · 精炼 ${owned.refine}阶 · 碎片 ${owned.shards} · ${t.passiveKey === 'first_card_refund' ? `每轮首张高费牌返还 ${Math.max(1, Math.round(passVal))} 灵力` : `当前被动系数 ${(passVal * 100).toFixed(0)}%`}
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <button class="btn btn-gold btn-sm" id="btn-t-up">祭炼+1 (粹${upCost.essence}/金${upCost.gold})</button>
              <button class="btn btn-violet btn-sm" id="btn-t-ref">精炼 (${owned.shards}/${refCost.shards}碎)</button>
            </div>
          `
              : `<div style="color:#ffb3b3;font-size:12px;">尚未收录，前往「寻仙启匣 → 灵宝启匣」获取！</div>`
          }
          <div class="skill-card" style="border-left-color:${ti.borderColor};">
            <div class="sk-title"><span>【整场被动】${t.passiveName}</span><span>主动消耗后仍生效</span></div>
            <div>${t.passiveDesc}</div>
          </div>
          <div class="skill-card sk-exclusive">
            <div class="sk-title"><span>【灵宝主动牌】${t.activeName}</span><span>${t.active.cost}灵力 · ${t.active.reusable ? '可循环' : '消耗'}</span></div>
            <div>${t.activeDesc}</div>
          </div>

          <div style="font-weight:800;color:var(--gold-peak);font-size:12px;">战前携行灵宝槽（点击装配 / 卸下）</div>
          <div class="treasure-equip-bar">
            ${[0, 1, 2]
              .map((idx) => {
                const curId = this.save.equippedTreasures[idx];
                const cur = curId ? TREASURES[curId] : null;
                return `
                  <button class="treasure-slot-btn ${cur ? 'filled' : ''}" data-equip-tslot="${idx}">
                    <span style="color:var(--text-sub);font-size:10px;">灵宝槽 ${idx + 1}</span>
                    <b style="color:${cur ? TREASURE_TIER_INFO[cur.tier].accentColor : '#666'}">${cur ? cur.name : '空置'}</b>
                    <span style="font-size:10px;color:${cur ? PATH_INFO[cur.path].badgeColor : '#666'}">${cur ? PATH_INFO[cur.path].name : owned ? (eqIdx === idx ? '点击卸下' : '点击装配') : '—'}</span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="resonance-box">
            <div style="font-weight:800;color:#e5d1ff;margin-bottom:3px;">✦ 三系共鸣：${res.title}</div>
            <div style="color:var(--text-sub);font-size:11px;">${res.summary}</div>
            ${(['martial', 'immortal', 'mystic'] as PathType[])
              .map((p) => {
                const lb = res.perPathBonus[p].label;
                return lb ? `<div style="font-size:11px;color:${PATH_INFO[p].badgeColor};">• ${lb}</div>` : '';
              })
              .join('')}
            ${res.triSynergyBonus ? `<div style="font-size:11px;color:#ffd166;font-weight:700;">★ ${res.triSynergyBonus.label}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  private renderCampaignScreen(): string {
    const unlockedEndless = this.save.clearedStages.includes('5-3');
    const stages =
      this.selectedChapter === 6
        ? (this.save.endlessFloor > 1
            ? [buildEndlessStage(this.save.endlessFloor - 1), buildEndlessStage(this.save.endlessFloor)]
            : [buildEndlessStage(this.save.endlessFloor)])
        : CAMPAIGN_STAGES.filter((s) => s.chapter === this.selectedChapter);
    const activeStage = stages.find((s) => s.id === this.selectedStageId) || stages[0];
    this.selectedStageId = activeStage.id;

    const deployedIds = this.save.formation.filter((x): x is string => !!x);
    const synergies = computeSynergies(deployedIds);
    const res = computeResonance(this.save.equippedTreasures);
    const formPower = getFormationPower(this.save);
    const deckCount = deployedIds.length + this.save.equippedTreasures.filter(Boolean).length + this.save.deckScrolls.length;

    return `
      <div class="campaign-wrap">
        <div class="panel-box campaign-left">
          <div class="chapter-tabs">
            ${[1, 2, 3, 4, 5]
              .map(
                (ch) =>
                  `<button class="filter-pill ${this.selectedChapter === ch ? 'active' : ''}" data-select-ch="${ch}">第${ch}章</button>`,
              )
              .join('')}
            <button class="filter-pill ${this.selectedChapter === 6 ? 'active' : ''}" data-select-ch="6" ${unlockedEndless ? '' : 'disabled title="通关5-3解锁"'}>
              无尽试炼${unlockedEndless ? `(${this.save.endlessFloor}重)` : '🔒'}
            </button>
          </div>
          <div style="font-weight:800;color:var(--gold-peak);font-size:14px;">
            ${this.selectedChapter === 6 ? '混沌无尽试炼 · 终局进阶挑战' : CHAPTER_INFO[this.selectedChapter].title}
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${stages
              .map((st) => {
                const cleared = this.save.clearedStages.includes(st.id);
                const hasBoss = st.enemies.some((e) => e.isBoss);
                return `
                  <div class="stage-item ${activeStage.id === st.id ? 'selected' : ''}" data-select-stage="${st.id}">
                    <div>
                      <div style="font-weight:800;color:${hasBoss ? '#ff99a2' : 'var(--text-main)'};">
                        ${st.id} · ${st.name} ${hasBoss ? '<span style="font-size:10px;color:#ffd166;">[BOSS]</span>' : ''}
                      </div>
                      <div style="font-size:11px;color:var(--text-sub);">推荐 Lv.${st.recommendedLv} · 金${st.rewards.gold} 玉${st.rewards.jade}</div>
                    </div>
                    <span style="font-size:11px;color:${cleared ? '#6ce0c5' : '#888'};">${cleared ? '✓ 已破关' : '未首通'}</span>
                  </div>
                `;
              })
              .join('')}
          </div>
          <div class="stage-preview-box">
            <div style="font-weight:800;color:var(--gold-bright);">战前情报 · 敌方机制预览</div>
            <div style="color:#ffd8dc;">${activeStage.bossMechanicSummary || activeStage.tacticalTip}</div>
            <div style="color:var(--text-sub);">${activeStage.tacticalTip}</div>
            ${activeStage.enemyArrayId ? `<div style="color:#ff8c94;font-weight:700;">⚠ 敌方开场自带主阵：${SECRET_SCROLLS[activeStage.enemyArrayId]?.name}（携带破阵卡可触发重度反噬！）</div>` : ''}
          </div>
          <button class="btn btn-gold" id="btn-launch-battle" style="padding:12px;font-size:16px;letter-spacing:2px;margin-top:auto;">
            ⚔ 出征 · 开阵演武 (战力 ${formPower})
          </button>
        </div>

        <div class="panel-box panel-gold campaign-right">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm ${this.campaignSubTab === 'formation' ? 'btn-gold' : ''}" data-camp-tab="formation">2×3 阵容与灵宝 (${deployedIds.length}/5)</button>
              <button class="btn btn-sm ${this.campaignSubTab === 'deck' ? 'btn-gold' : ''}" data-camp-tab="deck">12张实战牌库编辑 (${deckCount}/12)</button>
            </div>
            <div style="display:flex;gap:5px;align-items:center;">
              ${this.save.presets
                .map((pr) => `<button class="btn btn-xs" data-load-preset="${pr.id}" title="一键载入预设">${pr.name}</button>`)
                .join('')}
              <button class="btn btn-xs btn-jade" id="btn-save-preset">+存预设</button>
              <button class="btn btn-xs" id="btn-auto-form">智能布阵</button>
            </div>
          </div>

          ${
            this.campaignSubTab === 'formation'
              ? `
            <div class="form-grid-pair">
              <div>
                <div style="font-size:12px;font-weight:700;color:var(--gold-peak);margin-bottom:5px;">己方阵型（上3前排护后排 · 下3后排）</div>
                <div class="grid-2x3">
                  ${[0, 1, 2, 3, 4, 5]
                    .map((slot) => {
                      const did = this.save.formation[slot];
                      const d = did ? DEITIES[did] : null;
                      const ow = did ? this.save.roster[did] : null;
                      return `
                        <div class="form-slot ${d ? 'filled' : ''} ${this.selectedFormSlot === slot ? 'selected' : ''}" data-form-slot="${slot}">
                          <span style="position:absolute;top:2px;left:4px;font-size:9px;color:var(--text-dim);">${slot <= 2 ? `前${slot + 1}` : `后${slot - 2}`}</span>
                          ${
                            d && ow
                              ? `<div class="slot-mini-art" style="${this.getThumbBgCss('deity', d.artId)}"></div>
                                 <div style="font-size:11px;font-weight:700;color:${RARITY_INFO[d.rarity].color};">${d.name}</div>
                                 <div style="font-size:9px;color:${DEITY_PATH_INFO[d.path].color};">${DEITY_PATH_INFO[d.path].short} · Lv.${ow.level}</div>`
                              : `<span style="font-size:11px;color:#555;">点击空位布阵</span>`
                          }
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              </div>

              <div>
                <div style="font-size:12px;font-weight:700;color:#ff99a2;margin-bottom:5px;">敌方镜像布阵（上3敌后排 · 下3敌前排）</div>
                <div class="grid-2x3">
                  ${[0, 1, 2, 3, 4, 5]
                    .map((slot) => {
                      const sp = activeStage.enemies.find((e) => e.slot === slot);
                      const d = sp ? DEITIES[sp.deityId] : null;
                      return `
                        <div class="form-slot enemy-slot ${d ? 'filled' : ''}">
                          <span style="position:absolute;top:2px;left:4px;font-size:9px;color:#7a4e56;">${slot <= 2 ? `敌后${slot + 1}` : `敌前${slot - 2}`}</span>
                          ${
                            d && sp
                              ? `<div class="slot-mini-art" style="${this.getThumbBgCss('deity', d.artId)}"></div>
                                 <div style="font-size:11px;font-weight:700;color:${sp.isBoss ? '#ffd166' : '#ffb8be'};">${d.name}${sp.isBoss ? '★' : ''}</div>
                                 <div style="font-size:9px;color:var(--text-sub);">Lv.${sp.level} · ${ELEMENT_INFO[d.element].name}</div>`
                              : `<span style="font-size:10px;color:#3d3038;">—</span>`
                          }
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              </div>
            </div>

            <div>
              <div style="font-size:11px;color:var(--text-sub);margin-bottom:4px;">点击上方格位后再点下方神将上阵/换位（再次点击已上阵神将可下阵）：</div>
              <div class="bench-strip">
                ${Object.keys(this.save.roster)
                  .sort((a, b) => DEITIES[b].rarity - DEITIES[a].rarity || this.save.roster[b].level - this.save.roster[a].level)
                  .map((id) => {
                    const d = DEITIES[id];
                    const ow = this.save.roster[id];
                    const dep = this.save.formation.includes(id);
                    return `
                      <div class="bench-chip ${dep ? 'deployed' : ''}" data-bench-deity="${id}">
                        <span style="font-weight:700;color:${RARITY_INFO[d.rarity].color};">${d.name}</span>
                        <span style="font-size:10px;color:${DEITY_PATH_INFO[d.path].color};">${DEITY_PATH_INFO[d.path].short}·Lv.${ow.level}</span>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div class="resonance-box">
                <div style="font-weight:800;color:#e5d1ff;">✦ 灵宝三系共鸣：${res.title}</div>
                <div style="display:flex;gap:6px;margin:5px 0;">
                  ${this.save.equippedTreasures
                    .map((tid, idx) => {
                      const t = tid ? TREASURES[tid] : null;
                      return `<span style="padding:3px 7px;background:#13141d;border:1px solid ${t ? TREASURE_TIER_INFO[t.tier].borderColor : '#444'};font-size:11px;color:${t ? TREASURE_TIER_INFO[t.tier].accentColor : '#777'};">${idx + 1}.${t ? t.name : '空'}</span>`;
                    })
                    .join('')}
                  <button class="btn btn-xs btn-violet" data-nav="treasures">更换灵宝</button>
                </div>
                <div style="font-size:11px;color:var(--text-sub);">${res.summary}</div>
              </div>
              <div class="panel-box" style="padding:8px 10px;font-size:11px;">
                <div style="font-weight:800;color:var(--gold-peak);margin-bottom:4px;">阵营羁绊</div>
                ${
                  synergies
                    .map(
                      (s) =>
                        `<div style="color:${s.tier > 0 ? '#ffd166' : 'var(--text-dim)'};">• ${s.name} (${s.count})：${s.bonusText}</div>`,
                    )
                    .join('') || '<div style="color:#666;">暂无</div>'
                }
              </div>
            </div>
          `
              : `
            <div style="font-size:12px;color:var(--text-sub);line-height:1.5;">
              初始 12 张牌库由 <b>${deployedIds.length} 张上阵神将专属牌</b> + <b>${this.save.equippedTreasures.filter(Boolean).length} 张灵宝主动牌</b> + <b>最多 4 张自选秘卷</b> 组成（当前已选 ${this.save.deckScrolls.length}/4）：
            </div>
            <div class="deck-scroll-grid">
              ${ALL_SCROLL_IDS.map((sid) => {
                const s = SECRET_SCROLLS[sid];
                const unlocked = this.save.unlockedScrolls.includes(sid);
                const picked = this.save.deckScrolls.includes(sid);
                const cat = SCROLL_CATEGORY_INFO[s.category];
                return `
                  <div class="scroll-pick-card ${picked ? 'picked' : ''} ${unlocked ? '' : 'locked'}" data-toggle-scroll="${sid}">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <b style="color:${cat.color};">${s.name}</b>
                      <span style="color:var(--gold-bright);font-weight:800;">${s.cost}灵</span>
                    </div>
                    <div style="font-size:10px;color:#b8c0d8;">${cat.shortName} · ${s.reusable ? '可循环' : '消耗'} · ${s.shortTag}</div>
                    <div style="font-size:10px;color:var(--text-sub);">${unlocked ? s.desc.slice(0, 38) + (s.desc.length > 38 ? '…' : '') : `🔒 ${formatScrollUnlockSource(s.unlockSource)}`}</div>
                  </div>
                `;
              }).join('')}
            </div>
          `
          }
        </div>
      </div>
    `;
  }

  private renderBattleScreen(): string {
    const st = this.battleState!;
    const stage = this.battleStage!;
    const boss = st.units.find((u) => u.isBoss && u.alive);

    const bossBanner = boss
      ? `
        <div class="boss-top-banner" id="boss-banner">
          <div class="boss-hp-head">
            <span>☠ ${DEITIES[boss.deityId]?.title} · ${DEITIES[boss.deityId]?.name} <span id="boss-phase-txt">[第${boss.bossPhase}/${boss.bossMaxPhases}阶]</span></span>
            <span id="boss-hp-txt">${boss.hp}/${boss.maxHp} · 怒${boss.rage}%</span>
          </div>
          <div class="boss-hp-track">
            <div class="boss-hp-fill" id="boss-hp-fill" style="width:${Math.round((boss.hp / Math.max(1, boss.maxHp)) * 100)}%"></div>
            ${boss.bossMaxPhases > 1 ? `<div class="boss-phase-mark" title="50%二阶段线"></div>` : ''}
          </div>
        </div>
      `
      : '';

    const resultModal = this.battleResult ? this.renderBattleResultModal() : '';

    return `
      <div class="battle-hud">
        <div class="battle-top-bar">
          <div class="battle-top-left">
            <span class="battle-stage-title">${stage.id} · ${stage.name}</span>
            <span class="battle-round-pill" id="battle-round-pill">第 ${st.round} 轮</span>
            <span class="battle-res-note">共鸣：${st.resonance.title}</span>
          </div>
          <div class="battle-top-right">
            <button class="btn btn-xs ${this.battleAutoPlay ? 'btn-gold' : ''}" id="btn-toggle-auto">托管出牌:${this.battleAutoPlay ? '开' : '关'}</button>
            <button class="btn btn-xs ${this.settings.battleSpeed === 1 ? 'btn-gold' : ''}" data-set-speed="1">1×</button>
            <button class="btn btn-xs ${this.settings.battleSpeed === 2 ? 'btn-gold' : ''}" data-set-speed="2">2×</button>
            <button class="btn btn-xs ${this.settings.battleSpeed === 3 ? 'btn-gold' : ''}" data-set-speed="3">极速</button>
            <button class="btn btn-xs" data-open-modal="settings">设置</button>
            <button class="btn btn-xs btn-crimson" id="btn-retreat">撤退</button>
          </div>
        </div>

        ${bossBanner}

        <div class="battle-flank-left" id="battle-flank-left"></div>
        <div class="battle-flank-right" id="battle-flank-right"></div>

        <div id="battle-units-layer"></div>
        <div id="cinematic-banner-host"></div>
        <div id="card-preview-callout-host"></div>
        <div id="battle-inspector-host"></div>

        <div class="battle-hand-dock">
          <div class="hand-orb-col">
            <div class="spirit-orb">
              <span class="sp-num" id="spirit-orb-num">${st.spirit}/${st.maxSpirit}</span>
              <span class="sp-lbl">灵力</span>
            </div>
            <button class="pile-pill" id="btn-open-draw-pile">牌库 <b id="draw-pile-cnt">${st.drawPile.length}</b></button>
          </div>

          <div class="hand-fan-stage" id="hand-fan-stage"></div>

          <div class="hand-action-col">
            <button class="btn-end-plan" id="btn-execute-arena">开阵演武</button>
            <button class="pile-pill" id="btn-open-exhaust-pile">消耗 <b id="exhaust-pile-cnt">${st.exhaustPile.length}</b> · 弃 <b id="discard-pile-cnt">${st.discardPile.length}</b></button>
          </div>
        </div>

        ${resultModal}
      </div>
    `;
  }

  private renderBattleResultModal(): string {
    const res = this.battleResult!;
    const win = res.winner === 'player';
    const maxDealt = Math.max(1, ...res.report.unitReports.map((u) => u.dealt));

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <h2 class="modal-title" style="color:${win ? '#ffd166' : '#ff7b82'};">
            <span>${win ? '✦ 演武大捷 · 凯旋封神 ✦' : '❖ 阵势失利 · 整军再战 ❖'}</span>
            <span style="font-size:13px;color:var(--text-sub);">共 ${res.rounds} 轮</span>
          </h2>
          <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--text-sub);">
            <span>出牌 <b>${res.report.cardsPlayed}</b></span>
            <span>专属技 <b>${res.report.exclusivesPlayed}</b></span>
            <span>灵宝显形 <b>${res.report.treasuresActivated}</b></span>
            <span>立阵 <b>${res.report.arraysDeployed}</b></span>
            <span>护法反制 <b>${res.report.guardiansTriggered}</b></span>
            <span>五行连携 <b>${res.report.reactionsTriggered}</b></span>
          </div>
          ${
            win && res.reward && !res.reward.alreadyClaimed
              ? `
            <div class="panel-box" style="padding:10px;border-color:var(--border-gold);font-size:12px;">
              <div style="font-weight:800;color:var(--gold-peak);margin-bottom:4px;">${res.reward.firstClear ? '★ 首通丰厚战利品' : '战利品收获'}</div>
              <div>金币 +${res.reward.gold} · 灵玉 +${res.reward.jade} · 灵气丹 +${res.reward.elixir} · 灵宝精粹 +${res.reward.essence} · 灵石 +${res.reward.spiritStone} · 残卷 +${res.reward.scroll}</div>
              ${res.reward.bonusPack ? `<div style="color:#ffd166;margin-top:3px;">★ 首通加赠神将卡包：${PACK_TIERS[res.reward.bonusPack].name} ×1</div>` : ''}
              ${res.reward.bonusTreasurePack ? `<div style="color:#d7aeff;margin-top:3px;">★ 首通加赠灵宝秘匣：${TREASURE_PACK_TIERS[res.reward.bonusTreasurePack].name} ×1</div>` : ''}
              ${res.reward.unlockedScrollNames?.length ? `<div style="color:#6ce0c5;margin-top:3px;">★ 解锁新秘卷：【${res.reward.unlockedScrollNames.join('】【')}】</div>` : ''}
            </div>
          `
              : !win && this.battleStage
                ? `<div class="panel-box" style="padding:10px;border-color:#a8242e;font-size:12px;color:#ffd0d4;">策略提示：${this.battleStage.tacticalTip}</div>`
                : ''
          }
          <div style="font-weight:800;color:var(--gold-peak);font-size:13px;">战后神将演武战报</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${res.report.unitReports
              .map((ur) => {
                const supportVal = ur.healed + ur.shielded;
                const maxMetric = Math.max(1, maxDealt, ...res.report.unitReports.map((x) => x.healed + x.shielded));
                const dmgPct = Math.round((ur.dealt / maxMetric) * 100);
                const healPct = Math.min(100 - dmgPct, Math.round((supportVal / maxMetric) * 100));
                return `
                <div class="report-row">
                  <span style="color:${DEITY_PATH_INFO[ur.path].color};font-weight:700;">${ur.name}${ur.alive ? '' : '(陨)'}</span>
                  <div class="report-bar-track">
                    <div class="report-bar-fill" style="width:${dmgPct}%"></div>
                    ${healPct > 0 ? `<div class="report-bar-heal" style="width:${healPct}%"></div>` : ''}
                  </div>
                  <span style="text-align:right;color:var(--text-sub);">伤${ur.dealt} · 疗${supportVal}</span>
                </div>
              `;
              })
              .join('')}
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:6px;">
            <button class="btn" id="btn-retry-battle">原阵再战</button>
            <button class="btn btn-gold" data-nav="campaign">返回征战布阵</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderSettingsModal(): string {
    const s = this.settings;
    return `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card" onclick="event.stopPropagation()">
          <h2 class="modal-title"><span>⚙ 画质与音效设置</span><button class="btn btn-xs" data-close-modal="1">关闭</button></h2>
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>总音量 (${Math.round(s.masterVol * 100)}%)</span>
            <input type="range" id="set-master" min="0" max="1" step="0.05" value="${s.masterVol}" />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>背景配乐 (${Math.round(s.bgmVol * 100)}%) — ${this.sound.getBgmMode() === 'fallback' ? '五声古筝原声配乐（公开构建安全模式）' : '非战斗《未白镇》 / 战斗《云宫迅音》'}</span>
            <input type="range" id="set-bgm" min="0" max="1" step="0.05" value="${s.bgmVol}" />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>战斗音效 (${Math.round(s.sfxVol * 100)}%)</span>
            <input type="range" id="set-sfx" min="0" max="1" step="0.05" value="${s.sfxVol}" />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>静音</span>
            <input type="checkbox" id="set-muted" ${s.muted ? 'checked' : ''} />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>减少闪光与震屏 (无障碍舒适模式)</span>
            <input type="checkbox" id="set-reduced" ${s.reducedMotion ? 'checked' : ''} />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;">
            <span>跳过绝技长镜头特写</span>
            <input type="checkbox" id="set-skip-ult" ${s.skipUltCutscene ? 'checked' : ''} />
          </label>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span>渲染画质</span>
            <div style="display:flex;gap:6px;">
              ${(['auto', 'high', 'medium', 'low'] as const)
                .map((q) => `<button class="btn btn-xs ${s.quality === q ? 'btn-gold' : ''}" data-set-qual="${q}">${q}</button>`)
                .join('')}
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span>性能监控 HUD (F3)</span>
            <button class="btn btn-xs" id="btn-toggle-perf">${this.showPerfHud ? '隐藏' : '显示'}</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderSlotsModal(): string {
    const slots = listAllSlots();
    return `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card" onclick="event.stopPropagation()">
          <h2 class="modal-title"><span>❖ 本地存档槽 (兼容V1旧档自动迁移)</span><button class="btn btn-xs" data-close-modal="1">关闭</button></h2>
          ${[0, 1, 2]
            .map((i) => {
              const sl = slots[i];
              const active = this.save.slotIndex === i;
              return `
                <div class="panel-box" style="padding:10px;display:flex;justify-content:space-between;align-items:center;border-color:${active ? 'var(--gold-bright)' : ''};">
                  <div>
                    <div style="font-weight:800;color:var(--gold-peak);">槽位 ${i + 1}${active ? ' [当前]' : ''}</div>
                    <div style="font-size:11px;color:var(--text-sub);">${sl ? `神将 ${Object.keys(sl.roster).length}/32 · 灵宝 ${Object.keys(sl.treasures).length}/24 · 已破关 ${sl.clearedStages.length}` : '空白存档'}</div>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-sm btn-gold" data-switch-slot="${i}">${sl ? '载入' : '新建'}</button>
                    ${sl ? `<button class="btn btn-sm btn-crimson" data-reset-slot="${i}">重置</button>` : ''}
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  private renderPilesModal(): string {
    const st = this.battleState;
    if (!st) return '';
    return `
      <div class="modal-backdrop" data-close-modal="1">
        <div class="modal-card" onclick="event.stopPropagation()">
          <h2 class="modal-title"><span>📜 本场牌库与消耗区</span><button class="btn btn-xs" data-close-modal="1">关闭</button></h2>
          <div style="font-weight:700;color:#7ce8ff;">待抽牌库 (${st.drawPile.length})</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:11px;">
            ${st.drawPile.map((c) => `<span class="res-pill">${c.name} (${c.cost}灵${c.sealed ? '·封存' : ''})</span>`).join('') || '<span style="color:#666;">已抽空</span>'}
          </div>
          <div style="font-weight:700;color:#ffb899;">本场消耗区 (${st.exhaustPile.length} — 下场战斗恢复)</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:11px;">
            ${st.exhaustPile.map((c) => `<span class="res-pill" style="opacity:0.75;">${c.name}</span>`).join('') || '<span style="color:#666;">暂无</span>'}
          </div>
          <div style="font-weight:700;color:#6ce0c5;">可循环弃牌堆 (${st.discardPile.length})</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:11px;">
            ${st.discardPile.map((c) => `<span class="res-pill">${c.name}</span>`).join('') || '<span style="color:#666;">暂无</span>'}
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================================
  // ZERO-DESYNC BATTLE OVERLAY & FAN HAND SYNC
  // ============================================================================

  private mountBattleUnitOverlays(): void {
    const host = document.getElementById('battle-units-layer');
    if (!host || !this.battleState) return;
    host.innerHTML = '';
    for (const u of this.battleState.units) {
      const el = document.createElement('div');
      el.className = 'battle-unit-ov';
      el.dataset.uid = u.uid;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.inspectedBattleUid = this.inspectedBattleUid === u.uid ? null : u.uid;
        this.syncInspectorPopover();
      });
      host.appendChild(el);
      this.battleUnitDomMap.set(u.uid, el);
    }
    this.syncBattleOverlayPositions();
  }

  private syncBattleOverlayPositions(): void {
    if (!this.battleState) return;
    const hud = document.querySelector<HTMLElement>('.battle-hud');
    if (hud && hud.scrollTop !== 0) hud.scrollTop = 0;
    const w = this.gl.width;
    const h = this.gl.height;
    const mobile = w <= 900;
    const baseW = mobile ? 62 : Math.min(75, Math.round(w * 0.059));
    const baseH = Math.round(baseW * (136 / 108));
    const zoom = this.choreo.camZoom;

    for (const u of this.battleState.units) {
      const el = this.battleUnitDomMap.get(u.uid);
      const v = this.battleVisuals.get(u.uid);
      if (!el || !v) continue;
      const disp = this.getDisplayUnit(u);
      if (!disp.alive && v.dissolve >= 0.95) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'block';
      const sx = (v.x - w * 0.5) * zoom + w * 0.5 + this.choreo.camOffX;
      const sy = (v.y - h * 0.5) * zoom + h * 0.5 + this.choreo.camOffY;
      const mult = (u.isBoss ? 1.12 : 1.0) * zoom;
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
      el.style.width = `${(baseW * mult).toFixed(1)}px`;
      el.style.height = `${(baseH * mult).toFixed(1)}px`;
    }
  }

  private syncBattleHud(): void {
    const st = this.battleState;
    if (!st) return;

    const busy = this.choreo.isBusy();
    const snap = this.presentationSnap && busy ? this.presentationSnap : null;
    const dispAG = this.getDisplayArraysAndGuardian(st);

    const roundEl = document.getElementById('battle-round-pill');
    if (roundEl) roundEl.textContent = `第 ${snap ? snap.round : st.round} 轮`;

    const orbEl = document.getElementById('spirit-orb-num');
    if (orbEl) orbEl.textContent = snap ? `${snap.spirit}/${snap.maxSpirit}` : `${st.spirit}/${st.maxSpirit}`;
    const drawEl = document.getElementById('draw-pile-cnt');
    if (drawEl) drawEl.textContent = String(snap ? snap.drawCount : st.drawPile.length);
    const exhEl = document.getElementById('exhaust-pile-cnt');
    if (exhEl) exhEl.textContent = String(snap ? snap.exhaustCount : st.exhaustPile.length);
    const disEl = document.getElementById('discard-pile-cnt');
    if (disEl) disEl.textContent = String(snap ? snap.discardCount : st.discardPile.length);

    const endBtn = document.getElementById('btn-execute-arena') as HTMLButtonElement | null;
    const dockEl = document.querySelector<HTMLElement>('.battle-hand-dock');
    const inFlight = this.handFan.isCardInFlight();
    if (dockEl) {
      dockEl.classList.toggle('arena-executing', busy);
    }
    if (endBtn) {
      endBtn.disabled = st.phase !== 'player_planning' || busy || inFlight;
      endBtn.textContent = busy ? '演武中...' : '开阵演武';
    }

    // Boss top bar (strictly follows causal presentation snapshot during 1x/2x choreography!)
    const boss = st.units.find((u) => u.isBoss && this.getDisplayUnit(u).alive);
    const bossFill = document.getElementById('boss-hp-fill');
    const bossTxt = document.getElementById('boss-hp-txt');
    const bossPhaseEl = document.getElementById('boss-phase-txt');
    const bossBan = document.getElementById('boss-banner');
    if (boss && bossFill && bossTxt) {
      const db = this.getDisplayUnit(boss);
      bossFill.style.width = `${Math.round((db.hp / Math.max(1, db.maxHp)) * 100)}%`;
      bossTxt.textContent = `${db.hp}/${db.maxHp} · 怒${db.rage}%`;
      if (bossPhaseEl) bossPhaseEl.textContent = `[第${db.bossPhase}/${boss.bossMaxPhases}阶]`;
    } else if (!boss && bossBan) {
      bossBan.style.display = 'none';
    }

    // Left / Right Array & Guardian Flanks (100% synced with causal presentation snapshot!)
    const leftFlank = document.getElementById('battle-flank-left');
    if (leftFlank) {
      const pArr = dispAG.playerArray;
      const pGuard = dispAG.playerGuardian;
      const anchorName = pArr ? DEITIES[st.units.find((u) => u.uid === pArr.anchorUid)?.deityId || '']?.name : '';
      leftFlank.innerHTML = `
        <div class="flank-card ${pArr ? 'array-active' : ''}">
          <div class="flank-title"><span>己方主阵</span><span>${pArr ? `余${pArr.turnsLeft}轮` : '未立阵'}</span></div>
          ${pArr ? `<div style="color:#ffd166;font-weight:700;">${pArr.name}</div><div>阵眼：<b>${anchorName}</b>（换位不破阵）</div><div style="color:#ffb3b3;font-size:10px;">破阵${pArr.backlashDesc.startsWith('反噬') ? pArr.backlashDesc : `反噬：${pArr.backlashDesc}`}</div>` : '<div style="color:var(--text-dim);">打出阵法牌绑定阵眼</div>'}
        </div>
        <div class="flank-card ${pGuard ? 'guardian-armed' : ''}">
          <div class="flank-title"><span>护法台</span><span>${pGuard ? '伏置待发' : '空置'}</span></div>
          ${pGuard ? `<div style="color:#e5d1ff;font-weight:700;">${pGuard.name}</div><div>${pGuard.triggerDesc}</div>` : '<div style="color:var(--text-dim);">伏置1张护法自动翻牌反制</div>'}
        </div>
      `;
    }

    const rightFlank = document.getElementById('battle-flank-right');
    if (rightFlank) {
      const eArr = dispAG.enemyArray;
      const eAnchorName = eArr ? DEITIES[st.units.find((u) => u.uid === eArr.anchorUid)?.deityId || '']?.name : '';
      rightFlank.innerHTML = `
        ${
          eArr
            ? `<div class="flank-card enemy-array-active">
                 <div class="flank-title"><span style="color:#ff99a2;">敌方主阵</span><span>余${eArr.turnsLeft}轮</span></div>
                 <div style="color:#ffd166;font-weight:700;">${eArr.name}</div>
                 <div>阵眼：<b>${eAnchorName}</b></div>
                 <div style="color:#6ce0c5;font-size:10px;">用破阵技或斩杀阵眼可触发敌方反噬！</div>
               </div>`
            : ''
        }
        <div class="flank-card">
          <div class="flank-title"><span>携行灵宝被动</span><span>常驻</span></div>
          ${st.equippedTreasureIds
            .map((tid) => {
              const t = TREASURES[tid];
              return t ? `<div style="color:${TREASURE_TIER_INFO[t.tier].accentColor};">• ${t.name}：${t.passiveName}</div>` : '';
            })
            .join('') || '<div style="color:#666;">未装备</div>'}
        </div>
      `;
    }

    // Update each Unit Overlay (HP, Shield, Rage, Intent, Planned Action, Anchor Pin, Statuses)
    for (const u of st.units) {
      const el = this.battleUnitDomMap.get(u.uid);
      if (!el) continue;
      const def = DEITIES[u.deityId];
      if (!def) continue;
      const du = this.getDisplayUnit(u);
      const hpPct = Math.round((du.hp / Math.max(1, du.maxHp)) * 100);
      const shield = du.shield;
      const shPct = Math.min(100, Math.round((shield / Math.max(1, du.maxHp)) * 100));
      const isAnchor = dispAG.playerArray?.anchorUid === u.uid || dispAG.enemyArray?.anchorUid === u.uid;

      let topBadges = '';
      if (isAnchor) topBadges += `<span class="bu-anchor-pin">☯阵眼</span>`;
      if (u.team === 'enemy' && du.intent) {
        const lockLabel =
          du.intent.lockType === 'lock_col'
            ? '锁列'
            : du.intent.lockType === 'lock_slot'
              ? '锁格'
              : du.intent.lockType === 'all_allies'
                ? '全体'
                : du.intent.lockType === 'lock_row'
                  ? '锁排'
                  : '锁人';
        topBadges += `<span class="bu-intent-tag ${du.intent.isDanger ? 'danger' : ''}" title="${du.intent.desc} | ${du.intent.fallbackRule}">${du.intent.isDanger ? '⚠' : ''}${lockLabel}·${du.intent.skillName.slice(0, 5)}</span>`;
      } else if (u.team === 'player' && du.alive) {
        const actCls = du.plannedAction === 'exclusive' ? 'is-ex' : du.plannedAction === 'ultimate' ? 'is-ult' : '';
        const actTxt = du.plannedAction === 'exclusive' ? '✦专属覆写' : du.plannedAction === 'ultimate' ? '★绝技就绪' : '常规技';
        topBadges += `<span class="bu-action-tag ${actCls}">${actTxt}</span>`;
      }

      const stChips = du.statuses
        .filter((s) => s.kind !== 'shield')
        .slice(0, 4)
        .map(
          (s) =>
            `<span class="bu-st-chip ${BAD_STATUS_SET.has(s.kind) ? 'bad' : 'good'}">${STATUS_SHORT[s.kind] || s.kind}${s.stacks > 1 ? `×${s.stacks}` : ''}</span>`,
        )
        .join('');

      el.innerHTML = `
        <div class="bu-preview-ring" data-ring-uid="${u.uid}"></div>
        <div class="bu-top-badges">${topBadges}</div>
        <div class="bu-bars">
          <div class="bu-name-row">
            <span class="bu-uname">${def.name}</span>
          </div>
          <div class="bu-hp-track">
            <div class="bu-hp-fill ${u.team === 'enemy' ? 'enemy' : ''}" style="width:${hpPct}%"></div>
            ${shPct > 0 ? `<div class="bu-shield-fill" style="width:${shPct}%"></div>` : ''}
            <span class="bu-hp-num">${du.hp}${shield > 0 ? `+${shield}` : ''}</span>
          </div>
          <div class="bu-rage-track"><div class="bu-rage-fill" style="width:${du.rage}%"></div></div>
        </div>
        <div class="bu-statuses">${stChips}</div>
      `;
    }

    // Re-render Slay-the-Spire-2 Fan Hand
    const fanStage = document.getElementById('hand-fan-stage');
    if (fanStage) {
      this.handFan.render(fanStage, st, this.getAtlasMap(), busy);
    }
    this.syncPreviewCalloutAndRings();
    this.syncInspectorPopover();
  }

  private syncPreviewCalloutAndRings(): void {
    const p = this.hoveredCardPreview;
    const host = document.getElementById('card-preview-callout-host');
    if (host) {
      if (p) {
        const card = this.hoveredCardUid && this.battleState ? this.battleState.hand.find((c) => c.uid === this.hoveredCardUid) : null;
        const descHtml = card?.desc ? `<div class="card-preview-sub">${card.desc}</div>` : '';
        host.innerHTML = `<div class="card-preview-callout" style="border-color:${p.playable ? '#ffd166' : '#e0464e'};color:${p.playable ? '#fff3b0' : '#ffb8be'};">
          <div>${p.playable ? `✦ ${p.summaryText}` : `✕ ${p.reason || '不可打出'}`}</div>${descHtml}
        </div>`;
      } else {
        host.innerHTML = '';
      }
    }

    for (const [uid, el] of this.battleUnitDomMap.entries()) {
      const ring = el.querySelector<HTMLElement>('.bu-preview-ring');
      if (!ring) continue;
      ring.className = 'bu-preview-ring';
      if (!p || !p.playable) continue;
      if (p.anchorUid === uid) ring.classList.add('target-anchor');
      else if (p.targetUids.includes(uid)) ring.classList.add('target-enemy');
      else if (p.beneficiaryUids.includes(uid)) ring.classList.add('target-ally');
    }
  }

  private syncCinematicBanner(): void {
    const host = document.getElementById('cinematic-banner-host');
    if (!host) return;
    const b = this.choreo.activeBanner;
    if (!b) {
      host.innerHTML = '';
      return;
    }
    host.innerHTML = `
      <div class="cinematic-banner" style="--banner-accent:${b.accentHex};">
        <div class="cb-kicker">${b.kicker}</div>
        <div class="cb-title">${b.title}</div>
      </div>
    `;
  }

  private syncInspectorPopover(): void {
    const host = document.getElementById('battle-inspector-host');
    if (!host || !this.battleState) return;
    if (!this.inspectedBattleUid) {
      host.innerHTML = '';
      return;
    }
    const u = this.battleState.units.find((x) => x.uid === this.inspectedBattleUid);
    if (!u) {
      host.innerHTML = '';
      return;
    }
    const d = DEITIES[u.deityId];
    const du = this.getDisplayUnit(u);
    host.innerHTML = `
      <div class="inspector-popover">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <b style="color:var(--gold-bright);font-size:14px;">${d.name} Lv.${u.level}</b>
          <button class="btn btn-xs" id="btn-close-inspector">关</button>
        </div>
        <div style="color:var(--text-sub);margin-bottom:6px;">${d.title} · ${DEITY_PATH_INFO[u.path].name} · ${ELEMENT_INFO[u.element].name}系</div>
        <div>气血 ${du.hp}/${du.maxHp} · 护盾 ${du.shield} · 怒气 ${du.rage}/100</div>
        <div>攻击 ${u.atk} · 防御 ${u.def} · 速度 ${u.spd}</div>
        <div style="margin-top:6px;color:#ffd8dc;"><b>被动：</b>${d.passive.name} — ${d.passive.desc}</div>
        ${
          du.intent
            ? `<div style="margin-top:6px;padding:5px;background:rgba(122,27,27,0.35);border:1px solid #d9534f;">
                 <b>本轮公开意图：</b>${du.intent.skillName}<br/>
                 <span style="color:#ffd8dc;">${du.intent.fallbackRule}</span>
                 ${du.intent.bossCounterNote ? `<div style="color:#ffd166;margin-top:3px;">${du.intent.bossCounterNote}</div>` : ''}
               </div>`
            : `<div style="margin-top:6px;color:#b8ffea;"><b>常规技：</b>${d.basic.name}<br/><b>绝技：</b>${d.ultimate.name}<br/><b>专属牌：</b>${d.exclusive.skill.name} (${d.exclusive.cost}灵)</div>`
        }
      </div>
    `;
    document.getElementById('btn-close-inspector')?.addEventListener('click', () => {
      this.inspectedBattleUid = null;
      this.syncInspectorPopover();
    });
  }

  // ============================================================================
  // DOM EVENT BINDINGS
  // ============================================================================

  private bindUiEvents(): void {
    this.uiLayer.querySelectorAll<HTMLElement>('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => this.navigate(el.dataset.nav as ScreenId));
    });

    this.uiLayer.querySelectorAll<HTMLElement>('[data-open-modal]').forEach((el) => {
      el.addEventListener('click', () => {
        this.modal = el.dataset.openModal as 'settings' | 'slots';
        this.renderUi();
      });
    });

    this.uiLayer.querySelectorAll<HTMLElement>('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => {
        this.modal = 'none';
        this.renderUi();
      });
    });

    // Packs Screen
    this.uiLayer.querySelectorAll<HTMLElement>('[data-pack-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        this.packSession.mode = el.dataset.packMode as 'deity' | 'treasure';
        this.packSession.phase = 'idle';
        this.packSession.ripProgress = 0;
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-select-deity-pack]').forEach((el) => {
      el.addEventListener('click', () => {
        this.packSession.deityTierId = el.dataset.selectDeityPack as 'bronze' | 'epic' | 'primordial';
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-select-treasure-pack]').forEach((el) => {
      el.addEventListener('click', () => {
        this.packSession.treasureTierId = el.dataset.selectTreasurePack as 'postnatal' | 'innate' | 'chaos_vault';
        this.renderUi();
      });
    });
    document.getElementById('btn-rip-pack')?.addEventListener('click', () => this.triggerPackOpen());
    document.getElementById('btn-reveal-next')?.addEventListener('click', () => this.advancePackReveal());
    document.getElementById('btn-reveal-skip')?.addEventListener('click', () => {
      this.packSession.phase = 'summary';
      this.renderUi();
    });
    document.getElementById('btn-pack-again')?.addEventListener('click', () => {
      this.packSession.phase = 'idle';
      this.packSession.ripProgress = 0;
      this.packSession.dissolve = 0;
      this.renderUi();
    });

    // Roster Screen
    this.uiLayer.querySelectorAll<HTMLElement>('[data-filter-path]').forEach((el) => {
      el.addEventListener('click', () => {
        this.rosterPathFilter = el.dataset.filterPath as 'all' | PathType;
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-filter-faction]').forEach((el) => {
      el.addEventListener('click', () => {
        this.rosterFactionFilter = el.dataset.filterFaction as 'all' | FactionId;
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-select-deity]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedDeityId = el.dataset.selectDeity!;
        this.inspectFlipped = false;
        this.renderUi();
      });
    });
    document.getElementById('btn-inspect-flip')?.addEventListener('click', () => {
      this.inspectFlipped = !this.inspectFlipped;
      this.sound.play('ui_swoosh', 0.5);
    });
    document.getElementById('btn-inspect-pure')?.addEventListener('click', () => {
      this.inspectPurePixelMode = !this.inspectPurePixelMode;
      this.renderUi();
    });
    document.getElementById('btn-lv-up')?.addEventListener('click', () => {
      const r = levelUpDeity(this.save, this.selectedDeityId, 1);
      saveSlot(this.save);
      this.showToast(r.msg);
      this.renderUi();
    });
    document.getElementById('btn-lv-up5')?.addEventListener('click', () => {
      const r = levelUpDeity(this.save, this.selectedDeityId, 5);
      saveSlot(this.save);
      this.showToast(r.msg);
      this.renderUi();
    });
    document.getElementById('btn-star-up')?.addEventListener('click', () => {
      const r = starUpDeity(this.save, this.selectedDeityId);
      saveSlot(this.save);
      this.showToast(r.msg);
      this.renderUi();
    });
    document.getElementById('btn-breakthrough')?.addEventListener('click', () => {
      const r = breakthroughDeity(this.save, this.selectedDeityId);
      saveSlot(this.save);
      this.showToast(r.msg);
      this.renderUi();
    });
    document.getElementById('btn-skill-up')?.addEventListener('click', () => {
      const r = upgradeSkillDeity(this.save, this.selectedDeityId);
      saveSlot(this.save);
      this.showToast(r.msg);
      this.renderUi();
    });

    // Treasures Screen
    this.uiLayer.querySelectorAll<HTMLElement>('[data-filter-ttier]').forEach((el) => {
      el.addEventListener('click', () => {
        this.treasureTierFilter = el.dataset.filterTtier as 'all' | TreasureTier;
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-filter-tpath]').forEach((el) => {
      el.addEventListener('click', () => {
        this.treasurePathFilter = el.dataset.filterTpath as 'all' | PathType;
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-select-treasure]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedTreasureId = el.dataset.selectTreasure!;
        this.inspectFlipped = false;
        this.renderUi();
      });
    });
    document.getElementById('btn-t-up')?.addEventListener('click', () => {
      const r = upgradeTreasureLevel(this.save, this.selectedTreasureId);
      saveSlot(this.save);
      this.showToast(r.msg);
      this.renderUi();
    });
    document.getElementById('btn-t-ref')?.addEventListener('click', () => {
      const r = refineTreasure(this.save, this.selectedTreasureId);
      saveSlot(this.save);
      this.showToast(r.msg);
      this.renderUi();
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-equip-tslot]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.equipTslot);
        const cur = this.save.equippedTreasures[idx];
        if (cur === this.selectedTreasureId) {
          this.save.equippedTreasures[idx] = null;
          this.showToast(`已卸下 ${TREASURES[cur].name}`);
        } else if (this.save.treasures[this.selectedTreasureId]) {
          // Remove from other slot if already equipped there
          for (let i = 0; i < 3; i++) {
            if (this.save.equippedTreasures[i] === this.selectedTreasureId) this.save.equippedTreasures[i] = null;
          }
          this.save.equippedTreasures[idx] = this.selectedTreasureId;
          this.showToast(`已将 ${TREASURES[this.selectedTreasureId].name} 装配至灵宝槽 ${idx + 1}`);
        } else {
          this.showToast('尚未收录该灵宝');
          return;
        }
        saveSlot(this.save);
        this.renderUi();
      });
    });

    // Campaign, Formation, Deck & Presets
    this.uiLayer.querySelectorAll<HTMLElement>('[data-select-ch]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedChapter = Number(el.dataset.selectCh);
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-select-stage]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedStageId = el.dataset.selectStage!;
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-camp-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        this.campaignSubTab = el.dataset.campTab as 'formation' | 'deck';
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-form-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        const slot = Number(el.dataset.formSlot);
        if (this.selectedFormSlot !== null && this.selectedFormSlot !== slot) {
          const tmp = this.save.formation[slot];
          this.save.formation[slot] = this.save.formation[this.selectedFormSlot];
          this.save.formation[this.selectedFormSlot] = tmp;
          this.selectedFormSlot = null;
          saveSlot(this.save);
          this.renderUi();
        } else {
          this.selectedFormSlot = this.selectedFormSlot === slot ? null : slot;
          this.renderUi();
        }
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-bench-deity]').forEach((el) => {
      el.addEventListener('click', () => {
        const did = el.dataset.benchDeity!;
        const existingIdx = this.save.formation.indexOf(did);
        if (existingIdx >= 0) {
          if (this.selectedFormSlot !== null) {
            const tmp = this.save.formation[this.selectedFormSlot];
            this.save.formation[this.selectedFormSlot] = did;
            this.save.formation[existingIdx] = tmp;
            this.selectedFormSlot = null;
          } else {
            this.save.formation[existingIdx] = null;
          }
        } else {
          const deployedCnt = this.save.formation.filter(Boolean).length;
          const targetSlot = this.selectedFormSlot !== null ? this.selectedFormSlot : this.save.formation.findIndex((x) => x === null);
          if (targetSlot < 0 || (deployedCnt >= 5 && this.save.formation[targetSlot] === null)) {
            this.showToast('最多同时上阵 5 名神将，请先点击格位替换或下阵一名');
            return;
          }
          this.save.formation[targetSlot] = did;
          this.selectedFormSlot = null;
        }
        saveSlot(this.save);
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-toggle-scroll]').forEach((el) => {
      el.addEventListener('click', () => {
        const sid = el.dataset.toggleScroll!;
        if (!this.save.unlockedScrolls.includes(sid)) return;
        const idx = this.save.deckScrolls.indexOf(sid);
        if (idx >= 0) this.save.deckScrolls.splice(idx, 1);
        else if (this.save.deckScrolls.length < 4) this.save.deckScrolls.push(sid);
        else {
          this.showToast('自选秘卷上限为 4 张，请先取消 1 张');
          return;
        }
        saveSlot(this.save);
        this.renderUi();
      });
    });
    document.getElementById('btn-save-preset')?.addEventListener('click', () => {
      const p = saveCurrentAsPreset(this.save, `预设·${this.save.presets.length + 1}`);
      this.showToast(`已保存【${p.name}】（阵容+灵宝+牌库）`);
      this.renderUi();
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-load-preset]').forEach((el) => {
      el.addEventListener('click', () => {
        if (applyPreset(this.save, el.dataset.loadPreset!)) {
          this.showToast('已一键载入阵容、灵宝与牌库预设！');
          this.renderUi();
        }
      });
    });
    document.getElementById('btn-auto-form')?.addEventListener('click', () => {
      const owned = Object.values(this.save.roster).sort((a, b) => computeDeityStats(b).power - computeDeityStats(a).power).slice(0, 5);
      const tanks = owned.filter((o) => DEITIES[o.id].role === 'tank' || DEITIES[o.id].role === 'warrior').slice(0, 2);
      const rest = owned.filter((o) => !tanks.includes(o));
      const form: Array<string | null> = [null, null, null, null, null, null];
      const frontSlots = [0, 1, 2];
      const backSlots = [3, 4, 5];
      let fi = 0;
      let bi = 0;
      for (const t of tanks) form[frontSlots[fi++]] = t.id;
      for (const r of rest) {
        if (bi < backSlots.length) form[backSlots[bi++]] = r.id;
        else if (fi < frontSlots.length) form[frontSlots[fi++]] = r.id;
      }
      this.save.formation = form;
      saveSlot(this.save);
      this.showToast('已按前排坦克/武者 + 后排法辅智能排阵！');
      this.renderUi();
    });
    document.getElementById('btn-launch-battle')?.addEventListener('click', () => {
      const stages =
        this.selectedChapter === 6
          ? (this.save.endlessFloor > 1
              ? [buildEndlessStage(this.save.endlessFloor - 1), buildEndlessStage(this.save.endlessFloor)]
              : [buildEndlessStage(this.save.endlessFloor)])
          : CAMPAIGN_STAGES.filter((s) => s.chapter === this.selectedChapter);
      const stage = stages.find((s) => s.id === this.selectedStageId) || stages[0];
      this.startBattle(stage);
    });

    // Battle Screen Controls (in-place toggle so active cinematic banners & HandFan drag state are NEVER wiped!)
    document.getElementById('btn-execute-arena')?.addEventListener('click', () => this.handleExecuteArena());
    document.getElementById('btn-toggle-auto')?.addEventListener('click', (e) => {
      this.battleAutoPlay = !this.battleAutoPlay;
      this.settings.autoPlayCards = this.battleAutoPlay;
      persistSettings(this.settings);
      const btn = e.currentTarget as HTMLElement | null;
      if (btn) {
        btn.classList.toggle('btn-gold', this.battleAutoPlay);
        btn.textContent = `托管出牌:${this.battleAutoPlay ? '开' : '关'}`;
      }
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-set-speed]').forEach((el) => {
      el.addEventListener('click', () => {
        this.settings.battleSpeed = Number(el.dataset.setSpeed) as 1 | 2 | 3;
        persistSettings(this.settings);
        this.uiLayer.querySelectorAll<HTMLElement>('[data-set-speed]').forEach((b) => {
          b.classList.toggle('btn-gold', Number(b.dataset.setSpeed) === this.settings.battleSpeed);
        });
      });
    });
    document.getElementById('btn-retreat')?.addEventListener('click', () => this.navigate('campaign'));
    document.getElementById('btn-retry-battle')?.addEventListener('click', () => {
      if (this.battleStage) this.startBattle(this.battleStage);
    });
    document.getElementById('btn-open-draw-pile')?.addEventListener('click', () => {
      this.modal = 'piles';
      this.renderUi();
    });
    document.getElementById('btn-open-exhaust-pile')?.addEventListener('click', () => {
      this.modal = 'piles';
      this.renderUi();
    });

    // Settings Modal
    document.getElementById('set-master')?.addEventListener('input', (e) => {
      this.settings.masterVol = Number((e.target as HTMLInputElement).value);
      this.sound.applySettings(this.settings);
      persistSettings(this.settings);
    });
    document.getElementById('set-bgm')?.addEventListener('input', (e) => {
      this.settings.bgmVol = Number((e.target as HTMLInputElement).value);
      this.sound.applySettings(this.settings);
      persistSettings(this.settings);
    });
    document.getElementById('set-sfx')?.addEventListener('input', (e) => {
      this.settings.sfxVol = Number((e.target as HTMLInputElement).value);
      this.sound.applySettings(this.settings);
      persistSettings(this.settings);
    });
    document.getElementById('set-muted')?.addEventListener('change', (e) => {
      this.settings.muted = (e.target as HTMLInputElement).checked;
      this.sound.applySettings(this.settings);
      persistSettings(this.settings);
    });
    document.getElementById('set-reduced')?.addEventListener('change', (e) => {
      this.settings.reducedMotion = (e.target as HTMLInputElement).checked;
      this.fx.reducedMotion = this.settings.reducedMotion;
      this.handFan.setReducedMotion(this.settings.reducedMotion);
      persistSettings(this.settings);
    });
    document.getElementById('set-skip-ult')?.addEventListener('change', (e) => {
      this.settings.skipUltCutscene = (e.target as HTMLInputElement).checked;
      persistSettings(this.settings);
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-set-qual]').forEach((el) => {
      el.addEventListener('click', () => {
        this.settings.quality = el.dataset.setQual as SettingsData['quality'];
        this.gl.applySettings(this.settings);
        persistSettings(this.settings);
        this.renderUi();
      });
    });
    document.getElementById('btn-toggle-perf')?.addEventListener('click', () => {
      this.showPerfHud = !this.showPerfHud;
      this.renderUi();
    });

    // Slots Modal
    this.uiLayer.querySelectorAll<HTMLElement>('[data-switch-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.switchSlot);
        setActiveSlotIndex(idx);
        this.save = loadOrCreateSlot(idx);
        this.modal = 'none';
        this.showToast(`已切换至存档槽 ${idx + 1}`);
        this.renderUi();
      });
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-reset-slot]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.resetSlot);
        deleteSlot(idx);
        if (this.save.slotIndex === idx) this.save = loadOrCreateSlot(idx);
        this.showToast(`已重置存档槽 ${idx + 1}`);
        this.renderUi();
      });
    });
  }

  // ============================================================================
  // DETERMINISTIC VERIFICATION & TELEMETRY HOOKS (For Production QA & Proofs!)
  // ============================================================================

  public getPerfSnapshot(): PerfSnapshot {
    return this.gl.getPerfSnapshot();
  }

  /**
   * Controlled-variable Strategy Proof inside the live production bundle:
   * Holds squad, levels, opponent (Stage 2-3 Bull Demon King), and 10 deterministic seeds CONSTANT,
   * varying ONLY (1) Placement, (2) Tactical Card Play, and (3) Treasure Resonance!
   */
  public runStrategyProof(): {
    placementProof: { badWinRate: number; goodWinRate: number; badAvgHp: number; goodAvgHp: number };
    cardStrategyProof: { noCardsWinRate: number; tacticalCardsWinRate: number; noCardsAvgHp: number; tacticalCardsAvgHp: number };
    resonanceProof: { noneWinRate: number; triWinRate: number; pureMartialWinRate: number };
  } {
    const stage = CAMPAIGN_STAGES.find((s) => s.id === '2-3')!;
    const seeds = [101, 202, 303, 404, 505, 606, 707, 808, 909, 1010];
    const mkSave = (
      formation: Array<string | null>,
      treasures: [string | null, string | null, string | null],
    ): SaveSlotData => {
      const s = createFreshSave(0);
      const ids = ['zhu_bajie', 'nezha', 'yang_jian', 'yunxiao', 'baize'];
      for (const id of ids) {
        s.roster[id] = { id, level: 6, xp: 0, stars: 1, shards: 0, realm: 0, skillLv: 1 };
      }
      s.formation = formation;
      s.equippedTreasures = treasures;
      s.deckScrolls = ['art_spirit_breath', 'art_aegis_bell', 'array_bagua', 'guard_dinghai'];
      return s;
    };

    const runBatch = (save: SaveSlotData, policy: 'tactical' | 'naive_no_cards') => {
      let wins = 0;
      let hpSum = 0;
      for (const sd of seeds) {
        const r = simulateFullBattle(stage, save, sd, policy);
        if (r.winner === 'player') wins += 1;
        hpSum += r.avgHpPct;
      }
      return { winRate: wins / seeds.length, avgHp: Math.round((hpSum / seeds.length) * 10) / 10 };
    };

    const goodForm = ['nezha', 'zhu_bajie', null, 'baize', 'yunxiao', 'yang_jian'];
    const badForm = ['baize', 'yang_jian', 'yunxiao', 'zhu_bajie', 'nezha', null];
    const triT: [string, string, string] = ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'];
    const pureMartialT: [string, string, string] = ['fantian_yin', 'xuanyuan_sword', 'chaos_bell'];

    const badPlace = runBatch(mkSave(badForm, triT), 'tactical');
    const goodPlace = runBatch(mkSave(goodForm, triT), 'tactical');
    const noCards = runBatch(mkSave(goodForm, triT), 'naive_no_cards');
    const noTreasures = runBatch(mkSave(goodForm, [null, null, null]), 'tactical');
    const pureRes = runBatch(mkSave(goodForm, pureMartialT), 'tactical');

    return {
      placementProof: {
        badWinRate: badPlace.winRate,
        goodWinRate: goodPlace.winRate,
        badAvgHp: badPlace.avgHp,
        goodAvgHp: goodPlace.avgHp,
      },
      cardStrategyProof: {
        noCardsWinRate: noCards.winRate,
        tacticalCardsWinRate: goodPlace.winRate,
        noCardsAvgHp: noCards.avgHp,
        tacticalCardsAvgHp: goodPlace.avgHp,
      },
      resonanceProof: {
        noneWinRate: noTreasures.winRate,
        triWinRate: goodPlace.winRate,
        pureMartialWinRate: pureRes.winRate,
      },
    };
  }
}
