/// <reference types="vite/client" />
import './battlePresentation.css';
import { warmImpacts } from './impactArc';
import { printedImage, retainLoadedUiArt } from '../assets';
import { battleLayout, type BattleLayout } from './battleLayout';
import type { AscensionRite } from './ascension';
import type { BattleArrival } from './battleArrival';
import type { BattlePresentation } from './battlePresentation';
import type { BattleScroll } from './battleScroll';
import type { CampaignView } from './campaign';
import type { CollectionView } from './collection';
import type { HandFanController } from './handFan';
import type { Result } from './settlement';
import type { Vault } from './vault';
import type { CardFlightRect } from './cardFlight';
import type { GamePanel, PanelKind } from './panels';
import { sanctum, showcaseLabel, type Showcase } from './sanctum';
import { bindShowpiece, drawShowpiece } from './showpiece';
import { alertDot, fmt, jewel, token } from './insignia';
import { PowerDisplay, squadSeal } from './powerDisplay';
import { availableGrowth } from '../engine/growth';
import { accessibleStages, nextStage, stagePrizes } from '../engine/campaignPlan';
import { getShieldTotal, reposition } from '../engine/battleSummaryHelpers';
import { drawableCount, PLAYS_PER_ROUND } from '../engine/handRules';
import { releaseCommitGuard } from './confirmPress';
import { pressSurface, touchSeal } from './sealRipple';
import { astrolabe } from './ornament';
import { SoundEngine, type SkillSfxTier } from '../audio/soundEngine';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { deityAspect } from '../data/apotheosis';
import { DEITIES, ELEMENT_INFO } from '../data/deities';
import {
  PATH_INFO,
  TREASURE_TIER_INFO,
  TREASURES,
} from '../data/treasures';
import {
  claimBattleVictory,
  createFreshSave,
  getActiveSlotIndex,
  loadOrCreateSlot,
  loadSettings,
  persistSettings,
  saveSlot,
  setActiveSlotIndex,
  slotIssue,
  type ClaimedRewardSummary,
} from '../engine/saveManager';
import type { BattleChoreographer, ChoreoCallbacks, FloatingCallout, UnitVisualState } from '../render/choreographer';
import { FxSystem } from '../render/fxSystem';
import { GlEngine, type CardRenderItem, type PerfSnapshot } from '../render/glEngine';
import { battlePaintings } from '../render/battlePaintings';
import type {
  BattleEvent,
  BattleState,
  BattleSummaryReport,
  BattleUnit,
  CardPlayPreview,
  CombatCardInstance,
  ElementReactionKind,
  SaveSlotData,
  SettingsData,
  SignatureVfxId,
  StageDef,
  TreasureTier,
} from '../types';

type BattleChunk = {
  choreo: typeof import('../render/choreographer');
  vision: typeof import('../render/battleVision');
  prelude: typeof import('../render/battlePrelude');
  presentation: typeof import('./battlePresentation');
  scroll: typeof import('./battleScroll');
  hud: typeof import('./battleHud');
  arrival: typeof import('./battleArrival');
  intent: typeof import('./battleIntent');
  handFan: typeof import('./handFan');
  flight: typeof import('./cardFlight');
  engine: typeof import('../engine/battleEngine');
};
type SettlementChunk = typeof import('./settlement');
type VaultChunk = {
  Vault: typeof import('./vault').Vault;
  drawVault: typeof import('./vaultScene').drawVault;
};
type AscensionChunk = typeof import('./ascension');

function presentationSnapshot(st: BattleState) {
  return {
    round: st.round, spirit: st.spirit, maxSpirit: st.maxSpirit,
    handUids: new Set(st.hand.map(c => c.uid)),
    drawCount: st.drawPile.length, exhaustCount: st.exhaustPile.length, discardCount: st.discardPile.length,
    playerArray: st.playerArray && { ...st.playerArray },
    enemyArray: st.enemyArray && { ...st.enemyArray },
    playerGuardian: st.playerGuardian && { ...st.playerGuardian },
    units: new Map(st.units.map(u => [u.uid, {
      hp: u.hp, maxHp: u.maxHp, slot: u.slot, shield: getShieldTotal(u),
      rage: u.rage, alive: u.alive, bossPhase: u.bossPhase,
      intent: u.intent && { ...u.intent }, plannedAction: u.plannedAction,
      creationStacks: u.creationStacks, bastion: u.bastion, swordWill: u.swordWill, vitalityBonus: u.vitalityBonus,
      daoStacks: u.daoStacks, daoVitality: u.daoVitality, demonCount: u.demonSouls?.length, demonReborn: u.deityId==='luohou' && u.passiveUsed,
      statuses: u.statuses.map(s => ({ ...s })),
    }])),
  };
}

type ScreenId = 'title' | 'packs' | 'roster' | 'treasures' | 'campaign' | 'battle' | 'scrolls';

const HEX_RGB_CACHE = new Map<string, [number, number, number]>();
function hexToRgb01(hex: string): [number, number, number] {
  const cached = HEX_RGB_CACHE.get(hex);
  if (cached) return cached;
  const clean = hex.replace('#', '');
  const rgb: [number, number, number] = [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
  HEX_RGB_CACHE.set(hex, rgb);
  return rgb;
}

function treasureTierToCardMode(tier: TreasureTier): number {
  return tier === 'postnatal' ? 1 : tier === 'innate' ? 2 : tier === 'supreme' ? 3 : 4;
}

export class MythborneApp {
  public gl!: GlEngine;
  public fx = new FxSystem();
  public choreo!: BattleChoreographer;
  public sound!: SoundEngine;
  public readonly power = new PowerDisplay();
  public settings!: SettingsData;
  private readonly systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private systemCalm = this.systemMotion.matches;
  private calmPlayback?: SettingsData;

  // A live system preference affects presentation only. Always save the
  // player's actual switch, even while the OS requests reduced movement.
  public get reducedMotion() {
    return this.systemCalm || this.settings.reducedMotion;
  }

  public get playbackSettings() {
    if (!this.systemCalm || this.settings.reducedMotion) return this.settings;
    const playback = this.calmPlayback ??= { ...this.settings };
    Object.assign(playback, this.settings);
    playback.reducedMotion = true;
    return playback;
  }

  public applyMotionPreferences() {
    const opts = this.playbackSettings;
    this.fx.reducedMotion = opts.reducedMotion;
    this.gl.applySettings(opts);
    this.sound.applySettings(opts);
    this.handFan?.setReducedMotion(opts.reducedMotion);
    this.rite?.setReducedMotion(opts.reducedMotion);
    document.body.classList.toggle('calm', opts.reducedMotion);
    if (opts.reducedMotion) {
      this.inspectTiltX = this.inspectTiltY = this.titleTurn = 0;
      this.arrival?.finish();
    }
  }
  public save!: SaveSlotData;
  public handFan!: HandFanController;

  private uiLayer!: HTMLElement;
  private fxTextLayer!: HTMLElement;
  private toastLayer!: HTMLElement;
  private skirmishEl: HTMLElement | null = null;
  private handDockEl: HTMLElement | null = null;
  private plateLayer: HTMLElement | null = null;
  private plateView = '';
  private hadPreviewRings = false;
  private hudRefs: {
    round: HTMLElement | null;
    orb: HTMLElement | null;
    drawCnt: HTMLElement | null;
    exhaustCnt: HTMLElement | null;
    discardCnt: HTMLElement | null;
    playCount: HTMLElement | null;
    exchange: HTMLElement | null;
    endBtn: HTMLButtonElement | null;
    drawBtn: HTMLButtonElement | null;
    exhaustBtn: HTMLButtonElement | null;
    fanStage: HTMLElement | null;
    previewHost: HTMLElement | null;
  } | null = null;

  public screen: ScreenId = 'title';
  private modal: 'none' | PanelKind = 'none';
  private panel: GamePanel | null = null;
  private panelModPromise: Promise<GamePanel> | null = null;
  public showPerfHud = false;
  private nextPerfUpdate = 0;
  private navSeq = 0;

  // Lazy-loaded feature modules (code-split from Title entry chunk)
  private battleMod: BattleChunk | null = null;
  private battleModPromise: Promise<BattleChunk> | null = null;
  private settlementMod: SettlementChunk | null = null;
  private settlementModPromise: Promise<SettlementChunk> | null = null;
  private campaignModPromise: Promise<CampaignView> | null = null;
  private collectionModPromise: Promise<CollectionView> | null = null;
  private vaultMod: VaultChunk | null = null;
  private vaultModPromise: Promise<VaultChunk> | null = null;
  private ascensionMod: AscensionChunk | null = null;
  private ascensionModPromise: Promise<AscensionChunk> | null = null;
  private battlePrimed = false;
  private battlePrimerEl: HTMLElement | null = null;
  private battlePrimerTimer = 0;

  // Pointer tracking for 3D card tilt
  private normPtrX = 0;
  private normPtrY = 0;

  // Title Showcase
  private readonly defaultShowcase: Showcase[] = [
    { kind: 'deity', id: 'nezha' },
    { kind: 'treasure', id: 'chaos_bell' },
    { kind: 'deity', id: 'yang_jian' },
    { kind: 'treasure', id: 'merit_golden_lotus' },
    { kind: 'deity', id: 'tongtian' },
    { kind: 'deity', id: 'nuwa' },
    { kind: 'deity', id: 'sun_wukong' },
    { kind: 'treasure', id: 'dinghai_pearls' },
  ];
  private titleShowcaseList = this.defaultShowcase;

  private arrangeShowcase() {
    const active = this.save.formation.filter((id): id is string => !!id && !!this.save.roster[id]?.awakened);
    this.titleShowcaseList = [
      ...active.map(id => ({ kind: 'deity' as const, id })),
      ...this.defaultShowcase.filter(piece => !active.includes(piece.id)),
    ];
    this.titleShowcaseIdx = this.titleTurn = this.titleTimer = 0;
    this.previousShowcase = undefined;
  }
  private titleTimer = 0;
  private titleShowcaseIdx = 0;
  private titleTurn = 0;
  private titleDirection = 1;
  private previousShowcase?: Showcase;

  private changeShowcase(direction: number) {
    this.previousShowcase = this.titleShowcaseList[this.titleShowcaseIdx];
    this.titleDirection = direction;
    this.titleTimer = 0;
    this.titleTurn = this.reducedMotion ? 0 : .48;
    this.titleShowcaseIdx = (this.titleShowcaseIdx + direction + this.titleShowcaseList.length) % this.titleShowcaseList.length;
    const label = document.getElementById('title-showcase-label');
    const show = this.titleShowcaseList[this.titleShowcaseIdx];
    if (label) label.innerHTML = showcaseLabel(show, this.save);
    const stage = this.uiLayer.querySelector<HTMLElement>('.home-relic');
    if (stage) stage.dataset.kind = show.kind;
  }

  // Pack / Treasure Vault Altar (lazy-loaded)
  private packSession: Vault | null = null;

  // Roster & Treasure Collection Inspect State (lazy-loaded)
  private book: CollectionView | null = null;
  private inspectFlipAngle = 0;
  private showcaseBox: DOMRect | null = null;
  private showcaseWatcher = new ResizeObserver(() => this.measureShowcase());
  private measureShowcase() {
    this.showcaseBox = document.getElementById('showpiece-slot')?.getBoundingClientRect() ?? null;
  }
  public watchShowcase() {
    this.showcaseWatcher.disconnect();
    const stand = document.getElementById('showpiece-slot');
    if (stand) this.showcaseWatcher.observe(stand);
    // In compact shelf mode the stage is display:none. Its observer will
    // deliver the new size on reveal. Avoid flushing a hidden dossier.
    if (!stand || (this.screen === 'roster' || this.screen === 'treasures') &&
        this.book?.shelfOnly) {
      this.showcaseBox = null;
    } else this.measureShowcase();
  }
  private inspectTiltX = 0;
  private inspectTiltY = 0;
  private overCard = false;
  private foilLight = 0;

  private trackShowcase(dt: number) {
    const box = this.showcaseBox;
    const title = this.screen === 'title';
    const book = this.screen === 'roster' || this.screen === 'treasures';
    if (!box?.width || !box.height || this.reducedMotion || (book && this.book?.pixel)) {
      this.inspectTiltX = this.inspectTiltY = this.foilLight = 0;
      return;
    }
    // Work in the visible card's coordinates, independent of monitor size.
    const relic = title ? this.titleShowcaseList[this.titleShowcaseIdx]?.kind === 'treasure' :
      this.screen === 'treasures' || this.screen === 'packs' && this.packSession?.mode==='treasure';
    const aspect = relic ? 6 / 7 : 108 / 136;
    const slotH = Math.min(box.height, box.width / (title ? 6 / 7 : aspect));
    const h = title ? slotH * (relic ? .728 : .8) : slotH;
    const x = ((this.normPtrX + 1) * innerWidth - 2 * box.left - box.width) / (h * aspect);
    const y = ((this.normPtrY + 1) * innerHeight - 2 * box.top - box.height + (title && relic ? slotH * .076 : 0)) / h;
    const active = this.modal === 'none' && this.overCard && Math.max(Math.abs(x), Math.abs(y)) < 1.08;
    const ease = 1 - Math.exp(-dt * (active ? 16 : 9));
    this.inspectTiltX += ((active ? x * .244 : 0) - this.inspectTiltX) * ease;
    this.inspectTiltY += ((active ? -y * .176 : 0) - this.inspectTiltY) * ease;
    this.foilLight += ((+active) - this.foilLight) * ease;
  }

  // Campaign, Formation & Deck Editor (lazy-loaded)
  private campaign: CampaignView | null = null;

  // Battle Runtime State
  public battleState: BattleState | null = null;
  private rite?: AscensionRite;
  private battleStage: StageDef | null = null;
  private battleToken = '';
  private battleSessionSeq = 0;
  private battleTime = 0;
  private portraitTime = 0;
  private readBattleTime = () => this.battleTime;
  private playingRound = false;
  private battleAutoPlay = false;
  private autoPlayCooldown = 0;
  private hoveredCardUid: string | null = null;
  private hoveredCardPreview: CardPlayPreview | null = null;
  private inspectedBattleUid: string | null = null;
  private board!: BattleLayout;
  private arrival!: BattleArrival;
  private battleVisuals = new Map<string, UnitVisualState>();
  private battleUnitDomMap = new Map<string, HTMLElement>();
  // UI is driven by dispatched events at every speed, including fast forward.
  private readonly actors = new Map<string, BattleUnit>();
  private readonly plates = new WeakMap<HTMLElement, {
    x: number; y: number; scale: number; flags: number; arriving: boolean; trail: boolean; hidden: boolean;
  }>();
  private presentationSnap: ReturnType<typeof presentationSnapshot> | null = null;
  private hudDirty = false;
  private battleResult: Result | null = null;
  private resultOpaque = false;

  // Frame loop & reusable scratch buffers (P2-1)
  private time = 0;
  private lastRaf = 0;
  private readonly nextFrame = (now: number) => this.loop(now);
  private ambientTimer = 0;
  public coldStartMs = 0;
  private bootT0 = performance.now();
  private presentation!: BattlePresentation;
  private scroll!: BattleScroll;
  private cardSearch: ReturnType<BattleChunk['engine']['autoPlanSteps']> | null = null;
  private choreoCbNormal: ChoreoCallbacks | null = null;
  private choreoCbSkip: ChoreoCallbacks | null = null;
  private battleWarmQueue: Array<{cast: BattleEvent; steps: Array<() => void>}> = [];
  private readonly frameActiveArrays: Array<{
    cx: number; cy: number; anchorX: number; anchorY: number;
    scrollId: string; propId: string; color: [number, number, number]; isEnemy: boolean;
  }> = [];
  private readonly playerArrayField = {
    cx: 0, cy: 0, anchorX: 0, anchorY: 0, scrollId: '', propId: '',
    color: [1.0, 0.84, 0.36] as [number, number, number], isEnemy: false,
  };
  private readonly enemyArrayField = {
    cx: 0, cy: 0, anchorX: 0, anchorY: 0, scrollId: '', propId: '',
    color: [0.96, 0.32, 0.44] as [number, number, number], isEnemy: true,
  };
  private readonly frameCards: CardRenderItem[] = [];
  private readonly battleCards = new Map<string,CardRenderItem>();
  private readonly frameDangerSlots = new Set<number>();

  private loadCampaign(): Promise<CampaignView> {
    if (this.campaign) return Promise.resolve(this.campaign);
    if (!this.campaignModPromise) {
      this.campaignModPromise = import('./campaign').then(({ CampaignView }) => {
        if (!this.campaign) {
          this.campaign = new CampaignView();
          this.campaign.reset(this.save);
        }
        return this.campaign;
      }).catch(error => {
        this.campaignModPromise = null;
        throw error;
      });
    }
    return this.campaignModPromise;
  }

  private loadCollection(): Promise<CollectionView> {
    if (this.book) return Promise.resolve(this.book);
    if (!this.collectionModPromise) {
      this.collectionModPromise = import('./collection').then(({ CollectionView }) => {
        if (!this.book) this.book = new CollectionView();
        return this.book;
      }).catch(error => {
        this.collectionModPromise = null;
        throw error;
      });
    }
    return this.collectionModPromise;
  }

  private loadVault(): Promise<VaultChunk> {
    if (this.vaultMod) return Promise.resolve(this.vaultMod);
    if (!this.vaultModPromise) {
      this.vaultModPromise = Promise.all([import('./vault'), import('./vaultScene'), this.gl.loadPanelAssets('vault')]).then(([v, s]) => {
        this.vaultMod = { Vault: v.Vault, drawVault: s.drawVault };
        if (!this.packSession) this.packSession = new v.Vault();
        return this.vaultMod;
      }).catch(error => {
        this.vaultModPromise = null;
        throw error;
      });
    }
    return this.vaultModPromise;
  }

  private loadAscension(): Promise<AscensionChunk> {
    if (this.ascensionMod) return Promise.resolve(this.ascensionMod);
    if (!this.ascensionModPromise) {
      this.ascensionModPromise = Promise.all([import('./ascension'),this.gl.loadPanelAssets('ascension')]).then(([m]) => {
        this.ascensionMod = m;
        return m;
      }).catch(error => {
        this.ascensionModPromise = null;
        throw error;
      });
    }
    return this.ascensionModPromise;
  }

  private loadSettlement(): Promise<SettlementChunk> {
    if (this.settlementMod) return Promise.resolve(this.settlementMod);
    if (!this.settlementModPromise) {
      this.settlementModPromise = import('./settlement').then((m) => {
        this.settlementMod = m;
        return m;
      }, error => {
        this.settlementModPromise = null;
        throw error;
      });
    }
    return this.settlementModPromise;
  }

  private loadBattle(): Promise<BattleChunk> {
    if (this.battleMod) return Promise.resolve(this.battleMod);
    if (!this.battleModPromise) {
      this.battleModPromise = Promise.all([
        import('../render/choreographer'),
        import('../render/battleVision'),
        import('../render/battlePrelude'),
        import('./battlePresentation'),
        import('./battleScroll'),
        import('./battleHud'),
        import('./battleArrival'),
        import('./battleIntent'),
        import('./handFan'),
        import('./cardFlight'),
        import('../engine/battleEngine'),
      ]).then(([choreo, vision, prelude, presentation, scroll, hud, arrival, intent, handFan, flight, engine]) => {
        const mod: BattleChunk = { choreo, vision, prelude, presentation, scroll, hud, arrival, intent, handFan, flight, engine };
        this.battleMod = mod;
        if (!this.choreo) this.choreo = new choreo.BattleChoreographer();
        if (!this.presentation) this.presentation = new presentation.BattlePresentation();
        if (!this.scroll) this.scroll = new scroll.BattleScroll();
        if (!this.arrival) this.arrival = new arrival.BattleArrival();
        if (!this.handFan) {
          this.handFan = new handFan.HandFanController({
            onHoverCard: (uid, preview) => {
              this.hoveredCardUid = uid;
              this.hoveredCardPreview = preview;
              this.syncPreviewCalloutAndRings();
            },
            onPlayCard: (uid) => this.handlePlayCard(uid),
            onTuckCard: (uid) => this.handleTuckCard(uid),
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
          this.handFan.setReducedMotion(this.reducedMotion);
        }
        // Give chunk evaluation and the first HUD layout separate frames.
        if (document.querySelector('#opening[open]')) this.primeBattleSurfaces();
        requestAnimationFrame(()=>{
          void handFan.warmHandAtlases();
          requestAnimationFrame(()=>{
            if(this.screen!=='battle') this.primeBattleSurfaces();
          });
        });
        return mod;
      }, error => {
        this.battleModPromise = null;
        throw error;
      });
    }
    return this.battleModPromise;
  }

  private clearBattlePrimer(): void {
    if (this.battlePrimerTimer) {
      clearTimeout(this.battlePrimerTimer);
      this.battlePrimerTimer = 0;
    }
    if (this.battlePrimerEl) {
      retainLoadedUiArt();
      this.battlePrimerEl.remove();
      this.battlePrimerEl = null;
    }
  }

  /** Give Chrome's Skia Graphite/Dawn rasterizer an unoccluded inert paint pass over
   * battle HUD, wide/narrow unit plates, hand dock, lotus filter, edicts, cut-ins, and
   * phase scrolls BEFORE the player launches battle so Frame 0 and first-card never stall. */
  private primeBattleSurfaces(): void {
    if (this.battlePrimed || typeof document === 'undefined') return;
    this.battlePrimed = true;
    const shell = document.getElementById('game-shell');
    if (!shell) return;
    const primer = document.createElement('div');
    primer.className = 'battle-primer';
    primer.inert = true;
    primer.setAttribute('aria-hidden', 'true');
    primer.innerHTML = `<div class="skirmish battle-hud" style="--header-h:62px;--dock-h:140px;--deck-wing:120px;--card-w:140px;--card-h:112px;--lane:180px;--row-h:120px;--arena-top:80px">
      <header class="war-court">
        <div class="battle-heading"><button>‹</button><div class="battle-stage-title"><span class="seal">1-1</span><span>演武</span></div><b>第 1 轮</b></div>
        <div class="boss-top-banner"><span><b>首领</b><em>1 阶</em><strong>100</strong></span><i class="boss-hp-track"><i class="echo"></i><i class="life"></i><i class="phase-mark"></i></i></div>
        <div class="battle-controls"><button aria-pressed="true">智能出牌</button><div class="rates"><button aria-pressed="true">1×</button></div></div>
      </header>
      <div class="war-wing own"><span class="wing-rank"><i class="wing-seal"></i><span>共鸣<small>3 件</small></span></span></div>
      <div class="war-wing theirs"><span class="wing-rank warning"><i class="wing-seal"></i><span>绝技<small>前中</small></span></span></div>
      <button class="battle-unit-ov player has-shield full-rage" style="transform:translate3d(24px,110px,0);--hp:0.8;--guard:0.3;--rage:1">
        <span class="bu-creation"><i class="whole">造5</i></span>
        <span class="bu-signs"><span class="bu-anchor-pin">阵<i>眼</i></span><span class="bu-plan exclusive">专属</span></span>
        <span class="bu-statuses"><i class="good">护体</i><i class="bad bound">眩晕</i></span>
        <span class="bu-plate"><span class="bu-legend"><b>神将</b><span class="bu-hp-num"><span>9999</span><em>+2000</em></span></span>
          <i class="bu-hp-track"><i class="bu-echo"></i><i class="bu-hp-fill"></i><i class="bu-shield-fill"></i></i>
          <i class="bu-rage-track"><i class="bu-rage-fill"></i></i></span>
      </button>
      <button class="battle-unit-ov enemy endangered" style="width:88px;--lane:96px;transform:translate3d(210px,110px,0) rotate(.02deg);--hp:0.45;--guard:0.2;--rage:0.7">
        <span class="bu-plate"><span class="bu-legend"><b>首领</b><span class="bu-hp-num"><span>8800</span></span></span>
          <i class="bu-hp-track"><i class="bu-echo deep-cut"></i><i class="bu-hp-fill"></i><i class="bu-shield-fill"></i></i>
          <i class="bu-rage-track"><i class="bu-rage-fill"></i></i></span>
      </button>
      <div class="battle-hand-dock">
        <div class="hand-orb-col"><div class="spirit-orb" style="--spirit:0.6"><i class="lotus-jewel"></i><strong>4/6</strong><small>灵力</small></div><button class="pile-pill">牌库 <b>8</b></button></div>
        <div class="hand-fan-stage"><button class="hand-card cat-deity playable"><span class="hc-paint"><b class="hc-cost">2</b><strong class="hc-name">专属</strong></span></button></div>
        <div class="hand-action-col"><button class="imperial">开始演武</button><button class="pile-pill">耗 <b>0</b> · 弃 <b>0</b></button></div>
      </div>
      <div class="battle-edict" style="--accent:#ffd66b"><small>阵法</small><strong>演武</strong></div>
      <div class="cut-in cinema polished" data-strike="ultimate" style="--paper:0%;--crest:0%;--prism:#ffd66b;--count:4">
        <div class="cut-name"><i class="cut-paper"></i><i class="cut-crown"></i><div class="cut-credit"><span>称号</span><b>神将</b><em>满怒绝技</em></div><div class="cut-title"><span data-glyph="演" style="transform:translate(0)">演</span></div><div class="cut-rule"><b>证道</b></div></div>
      </div>
      <div class="phase-scroll" style="--phase:#ffd66b;--intro:0;--outro:0;--progress:0.5"><div class="phase-print"></div><div class="phase-portrait"></div><div><small>第二相</small><strong>变相</strong></div></div>
      <div class="float-text ft-crit ft-major"><span>暴击</span><b data-face="-9999">-9999</b><small class="ft-follow">连携</small><em class="ft-response">盾 +1000</em></div>
      <div style="position:absolute;left:16px;top:90px;width:96px;height:14px;border-radius:99px;overflow:hidden;transform:rotate(.02deg)"><i style="position:absolute;inset:0;border-radius:6px;background:var(--enamel) 0 0/100% 100% no-repeat"></i></div>
    </div>`;
    (document.querySelector('#opening[open]') ?? shell).append(primer);
    this.battlePrimerEl = primer;
    this.battlePrimerTimer = window.setTimeout(() => this.clearBattlePrimer(), 450);
  }

  private loadPanel(): Promise<GamePanel> {
    if (this.panel) return Promise.resolve(this.panel);
    if (!this.panelModPromise) {
      this.panelModPromise = import('./panels').then(({ GamePanel }) => {
        this.panel = new GamePanel();
        return this.panel;
      }).catch(error => {
        this.panelModPromise = null;
        throw error;
      });
    }
    return this.panelModPromise;
  }

  private schedulePreload() {
    // Only one speculative module group per idle turn. Explicit navigation
    // shares its promise and can always overtake the queue.
    const connection = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection;
    if(connection?.saveData)return;
    const vault = () => this.loadVault();
    let deferred = false;
    const jobs = [
      () => this.loadCampaign(), () => this.loadCollection(),
      () => this.loadSettlement(), vault,
    ];
    void this.gl.prepareBattleShaders().catch(()=>{});
    void this.loadBattle().catch(()=>{});
    // Warm CSS images through the same loader as their destination.
    // A detached Image can otherwise fetch them again on first paint.
    const preview=document.querySelector<HTMLElement>('.court-primer');
    if(preview)preview.style.backgroundImage='var(--register),var(--washes),var(--moon-terrace)';
    const next = () => {
      if (!jobs.length || this.screen==='battle') return;
      requestAnimationFrame(()=>{
        const run = () => {
          // While the launch button is waiting for assets we still look like
          // the campaign. Leave the decoder queue to the foreground request.
          if (this.screen==='battle' || document.querySelector('#btn-launch-battle[aria-busy="true"]')) return;
          // A slow connection can deliver this idle turn before the title
          // even opens. Never queue the three vault sheets ahead of a fight.
          if (jobs[0]===vault) {
            if (this.screen==='campaign') return;
            if (!this.gl.battleAssetsLoaded) { deferred=true; return; }
          }
          void jobs.shift()!().catch(()=>{}).finally(next);
        };
        if ('requestIdleCallback' in window) requestIdleCallback(run,{timeout:350});
        else setTimeout(run,32);
      });
    };
    next();
    return () => { if (deferred) next(); };
  }

  public async init(onRecovery?: ConstructorParameters<typeof GlEngine>[2]): Promise<void> {
    this.settings = loadSettings();
    document.body.classList.toggle('calm', this.reducedMotion);
    this.save = loadOrCreateSlot(getActiveSlotIndex());
    this.arrangeShowcase();
    this.sound = new SoundEngine(this.playbackSettings, uid => {
      const x = this.battleVisuals.get(uid)?.baseX;
      return x == null ? .5 : x / Math.max(1, this.gl.width);
    });
    this.fx.reducedMotion = this.reducedMotion;
    this.battleAutoPlay = !!this.settings.autoPlayCards;

    const canvas = document.getElementById('stage-canvas') as HTMLCanvasElement;
    this.uiLayer = document.getElementById('ui-layer')!;
    this.fxTextLayer = document.getElementById('fx-text-layer')!;
    this.toastLayer = document.getElementById('toast-layer')!;

    // A loss can interrupt the very first index request. A restored context
    // must be able to start the loop without waiting for that old response.
    let opening: { ready: () => void; failed: (error: unknown) => void } | undefined;
    const restored = new Promise<void>((ready, failed) => { opening = { ready, failed }; });
    this.gl = new GlEngine(canvas, this.playbackSettings, (state,error)=>{
      if (state === 'lost') {
        this.sound.cancelEffects();
        this.handFan?.cancel();
        this.handFan?.setPaused(true);
        this.campaign?.cancelGesture();
      } else if (opening) {
        if (state === 'ready') opening.ready();
        else opening.failed(error);
        return;
      } else if (state === 'ready') {
        this.lastRaf = 0;
        this.handFan?.setPaused(this.modal !== 'none');
      }
      onRecovery?.(state,error);
    }, () => this.screen === 'battle');
    this.bindGlobalEvents();
    // Settings and slots share one texture. Overlap their decode and code
    // loading with the mandatory title atlases, bounded on slow connections.
    const paper = printedImage('./assets/ui/preference-scroll.webp');
    document.body.classList.add('paper-pending');
    const panels = Promise.allSettled([
      paper.decode().then(()=>document.body.classList.remove('paper-pending')), this.loadPanel(),
    ]);
    const preview = document.createElement('div');
    // Large SVG and gradient masks incur a first-raster pipeline cost.
    // Paint only those samples during the opening, before the title moves.
    const layer = this.fxTextLayer;
    const parent = layer.parentNode!;
    const anchor = layer.nextSibling;
    if (!this.reducedMotion) {
      document.getElementById('opening')!.append(layer);
      warmImpacts(layer);
    }
    let resumePreload: (() => void) | undefined;
    const indexed = () => {
      this.renderUi();
      this.prepareCourt(preview);
      resumePreload = this.schedulePreload();
    };
    try {
      await Promise.race([this.gl.loadAllAssets(indexed), restored]);
      if (!this.gl.isReady()) await restored;
      if (!this.uiLayer.dataset.screen) indexed();
    } finally {
      opening = undefined;
      if (layer.parentNode!==parent) {
        layer.replaceChildren();
        parent.insertBefore(layer,anchor);
      }
      preview.remove();
    }
    this.renderWebGL();
    const network = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection;
    if (!network?.saveData) {
      const stage=nextStage(this.save);
      void this.gl.loadBattleAssets(false,stage.scene,battlePaintings(this.save,stage))
        .then(resumePreload).catch(()=>{});
    }
    if (!document.hidden) {
      await Promise.race([panels, new Promise(resolve=>setTimeout(resolve,80))]);
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    }
    this.coldStartMs = Math.round(performance.now() - this.bootT0);
    this.lastRaf = performance.now();
    requestAnimationFrame(this.nextFrame);
  }

  /** Chrome builds the paint programs for bronze trim, relief and lacquer on
   * first raster. Give the core court surfaces a lightweight inert paint pass
   * under the opening veil without pulling campaign/collection chunks into entry. */
  private prepareCourt(preview: HTMLElement) {
    preview.className = 'court-primer';
    preview.inert = true;
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = this.renderTopNav()
      + `<div class="workbench"><div class="lacquer"></div><button class="imperial">出征</button><button class="plain">布阵</button></div>`
      + `<div class="court-glaze">
        <div class="setting-check"><input type="checkbox" checked></div>
        <div class="sound-slider"><input type="range" style="--filled:70%"></div>
        <div class="power-wheel" style="--segments:#b83 0 18%,#e52 18% 53%,#a52 53% 70%,#da4 70% 96%,#5f2 96% 100%"></div>
        <div class="realm-gate">${astrolabe}</div>
        <div class="battle-glaze">
          <div class="glaze-track"><i class="glaze-grad"></i><i class="glaze-solid"></i></div>
          <div class="glaze-track msaa"><i class="glaze-grad"></i><i class="glaze-img"></i></div>
          <div class="glaze-orb"></div>
        </div>
      </div>`;
    for (const el of preview.querySelectorAll('[id]')) el.removeAttribute('id');
    document.getElementById('opening')!.append(preview);
  }

  private bindGlobalEvents(): void {
    this.systemMotion.addEventListener('change', e => {
      this.systemCalm = e.matches;
      this.applyMotionPreferences();
    });
    document.addEventListener('visibilitychange',()=>{this.lastRaf=0;});
    window.addEventListener('resize', () => {
      this.gl.resize();
      this.measureShowcase();
      if (this.screen === 'battle' && this.battleState && !this.battleResult && this.battleMod) {
        const previous = this.board;
        this.measureBattle();
        this.layoutBattleVisuals();
        this.presentation.reflow(previous, this.board, this.gl, this.playbackSettings, this.choreo, this.battleVisuals, this.fx);
        this.syncBattleHud();
        this.syncBattleOverlayPositions();
      }
    });

    window.addEventListener('pointerdown', pressSurface, { capture: true, passive: true });
    // A blocked duplicate purchase is stopped at the window before this seal.
    document.addEventListener('click', touchSeal, { capture: true, passive: true });
    // A receipt for the last action should never obscure the next decision.
    const dismissReceipt = () => {
      if (this.toastLayer.firstChild && (this.screen === 'campaign' || this.screen === 'battle')) {
        this.toastLayer.replaceChildren();
      }
    };
    window.addEventListener('pointerdown', dismissReceipt, { capture: true, passive: true });
    window.addEventListener('keydown', dismissReceipt, { capture: true, passive: true });
    const unlock = () => this.sound.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    const trackPointer = (e: PointerEvent) => {
      this.normPtrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      this.normPtrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      this.overCard = e.target instanceof Element && !!e.target.closest('#showpiece-slot');
    };
    const releaseCard = () => { this.overCard = false; };
    window.addEventListener('pointermove', trackPointer, { passive: true });
    window.addEventListener('pointerdown', trackPointer, { passive: true });
    window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') releaseCard(); });
    window.addEventListener('pointercancel', releaseCard);
    window.addEventListener('blur', releaseCard);
    document.documentElement.addEventListener('pointerleave', releaseCard);

    window.addEventListener('keydown', (e) => {
      if (!this.gl.isReady()) return;
      if (e.key === 'F3') {
        e.preventDefault();
        this.togglePerf();
      } else if (this.modal !== 'none') {
        return;
      } else if (this.rite) {
        if (e.key === 'Escape') this.rite.back(this);
        return;
      } else if (e.key === 'Escape' && ['roster', 'treasures', 'scrolls'].includes(this.screen)) {
        if (!this.book?.back(this)) this.navigate('campaign');
      } else if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      } else if (e.code === 'Space' && this.screen === 'battle' && this.battleState && this.modal === 'none' && this.battleMod) {
        e.preventDefault();
        if (e.repeat || this.battleResult) return;
        if (this.choreo.isBusy()) {
          this.sound.cancelEffects();
          this.finishSequence();
        } else if (!this.battleAutoPlay && this.battleState.phase === 'player_planning' && !this.handFan.isCardInFlight()) {
          this.handleExecuteArena();
        }
      } else if (e.code === 'Space' && this.screen === 'packs' && this.packSession?.phase === 'revealing') {
        e.preventDefault();
        if (!e.repeat) this.packSession.advance(this);
      }
    });
  }

  public showToast(msg: string): void {
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = msg;
    this.toastLayer.replaceChildren(el);
    setTimeout(() => el.remove(), 2200);
  }

  public togglePerf() {
    this.showPerfHud = !this.showPerfHud;
    this.nextPerfUpdate = 0;
    const pref=document.querySelector<HTMLInputElement>('.sheet-settings #btn-toggle-perf');
    if(pref)pref.checked=this.showPerfHud;
    document.getElementById('perf-hud')?.remove();
    if (this.showPerfHud) this.uiLayer.insertAdjacentHTML('beforeend', '<div id="perf-hud"></div>');
  }

  public switchSave(slot: number) {
    const selected = loadOrCreateSlot(slot);
    if (slotIssue(slot)) { this.showToast('此存档暂时无法载入'); return; }
    const remembered = setActiveSlotIndex(slot);
    this.power.clear();
    this.save = selected;
    this.campaign?.reset(this.save);
    this.dismissPanel();
    this.navigate('title');
    this.showToast(remembered ? `已载入本地存档 ${slot + 1}` : '已载入，未能记住选中的存档。');
  }

  public inspectBattle(uid?: string) {
    if (!this.battleState || this.battleResult || this.skirmishEl?.classList.contains('has-cinema')) return;
    this.inspectedBattleUid = uid || null;
    this.openPanel(uid ? 'inspect' : 'orders');
  }

  public readBattle() {
    const st = this.battleState!;
    const hud = this.battleMod!.hud;
    const unit = st.units.find(u => u.uid === this.inspectedBattleUid);
    const snap = this.choreo.isBusy() ? this.presentationSnap : null;
    if (unit) return hud.battleDossier(unit, this.getDisplayUnit(unit), this.gl, snap ? {...st,round:snap.round} : st, other=>this.getDisplayUnit(other).alive);
    return hud.battleOrders(snap ? { ...st, round: snap.round } : st, this.getDisplayArraysAndGuardian(st), st.units.map(u => this.getDisplayUnit(u)), this.battleStage!, this.gl);
  }

  public openPanel(tab: PanelKind) {
    if (this.screen === 'battle' && !this.battleResult) this.sound.cancelEffects();
    this.clearIntent();
    this.handFan?.cancel();
    this.handFan?.setPaused(true);
    this.navSeq++;
    this.modal = tab;
    if (this.panel) {
      this.panel.show(tab, this);
    } else {
      void this.loadPanel().then((p) => {
        if (this.modal === tab) p.show(tab, this);
      }).catch(() => {
        if (this.modal !== tab) return;
        this.dismissPanel();
        this.showToast('面板未能打开，请重试');
      });
    }
  }

  public dismissPanel() {
    this.modal = 'none';
    this.panel?.hide();
    this.gl.gallery.prune();
    this.handFan?.setPaused(false);
    this.inspectedBattleUid = null;
    this.campaign?.syncMode(this.uiLayer, this.settings.autoPlayCards);
    if (this.screen === 'battle') {
      this.syncControls();
      this.syncBattleHud();
    }
  }

  private syncControls() {
    // The ledger shares the battle screen id but has no arena controls.
    // Preparing the cast here would reopen the bitmaps just closed on victory.
    if (this.battleResult) return;
    // The settings panel and the arena buttons both refresh here.
    if (this.settings.battleSpeed === 3) this.autoPlayCooldown = 0;
    if (this.battleState && this.presentation && this.settings.battleSpeed !== 3 && !this.settings.skipUltCutscene) {
      this.presentation.prepare(this.battleState.units.map(u => deityAspect(u.deityId, !!u.awakened).artId), this.settings);
    }
    const arena = this.skirmishEl ?? this.uiLayer.querySelector<HTMLElement>('.skirmish');
    const rate = this.battleMod ? this.battleMod.choreo.calloutSpeed(this.settings.battleSpeed) : this.settings.battleSpeed;
    arena?.style.setProperty('--rate', String(rate));
    const btn = document.getElementById('btn-toggle-auto');
    if (btn) {
      btn.setAttribute('aria-pressed', String(this.battleAutoPlay));
      btn.textContent = this.battleAutoPlay ? '智能出牌' : '手动出牌';
      btn.title = this.battleAutoPlay ? '切换到手动出牌' : '切换到智能出牌';
    }
    const cycle = document.getElementById('cycle-speed');
    if (cycle) cycle.textContent = ['1×', '2×', '极速'][this.settings.battleSpeed - 1];
    this.uiLayer.querySelectorAll<HTMLElement>('[data-set-speed]').forEach(b => {
      const active = Number(b.dataset.setSpeed) === this.settings.battleSpeed;
      b.setAttribute('aria-pressed', String(active));
    });
  }

  private setBattleSpeed(rate: 1 | 2 | 3) {
    this.settings.battleSpeed = rate;
    this.sound.applySettings(this.playbackSettings);
    persistSettings(this.settings);
    this.syncControls();
  }

  public setAutoPlay(auto: boolean) {
    this.cardSearch = null;
    this.battleAutoPlay = auto;
    this.settings.autoPlayCards = auto;
    persistSettings(this.settings);
  }

  public seek(kind: 'deity' | 'treasure') {
    if (!this.packSession) {
      const seq = ++this.navSeq;
      void this.loadVault().then(() => {
        if (seq !== this.navSeq) return;
        this.packSession!.mode = kind;
        this.navigate('packs');
      },()=>this.navigationFailed(seq));
      return;
    }
    this.packSession.mode = kind;
    this.navigate('packs');
  }

  public seekScroll(id: string) {
    const stage = accessibleStages(this.save).find(st => stagePrizes(this.save, st).unlocks.some(sc => sc.id === id));
    const go = (camp: CampaignView) => {
      camp.prepare(stage?.id ?? '5-3', 'deck');
      this.navigate('campaign');
      this.showToast(stage ? `通关 ${stage.id} 可获得这张秘卷` : '先通关 5-3，再挑战无尽试炼。');
    };
    if (this.campaign) go(this.campaign);
    else {
      const seq = ++this.navSeq;
      void this.loadCampaign().then(camp => { if (seq === this.navSeq) go(camp); },()=>this.navigationFailed(seq));
    }
  }

  public showDestiny(id: string, mode: 'preview' | 'earned' | 'replay' = 'preview', source?: HTMLButtonElement) {
    if (!DEITIES[id]?.playable || this.screen !== 'roster' || mode !== 'preview' && !this.save.roster[id]?.awakened) return;
    if (!this.ascensionMod) {
      const seq = ++this.navSeq;
      // Changing the dossier replaces its button. Back on compact screens
      // only hides the spread, so the old button can still be connected.
      const current = () => seq === this.navSeq && (!source || source.isConnected && source.getClientRects().length > 0);
      void this.loadAscension().then(() => {
        if (current()) this.showDestiny(id, mode);
      },()=>{ if (current()) this.navigationFailed(seq); });
      return;
    }
    this.power.clear();
    this.fx.clear();
    this.rite = new this.ascensionMod.AscensionRite(id, this.save, mode, this.reducedMotion);
    this.renderUi();
  }

  public closeDestiny() {
    this.rite = undefined;
    this.renderUi();
    this.uiLayer.querySelector<HTMLButtonElement>('[data-destiny]')?.focus({ preventScroll: true });
  }

  public rearrange() {
    const id = this.campaign ? this.campaign.current(this.save).id : nextStage(this.save).id;
    this.seekStage(id);
  }

  private navigationFailed(seq: number) {
    if (seq === this.navSeq) {
      releaseCommitGuard();
      this.showToast('画卷未能载入，请重试');
    }
  }

  public seekStage(id: string) {
    if (this.campaign) {
      this.campaign.prepare(id, 'formation');
      this.navigate('campaign');
      return;
    }
    const seq = ++this.navSeq;
    void this.loadCampaign().then(camp => {
      if (seq !== this.navSeq) return;
      camp.prepare(id, 'formation');
      this.navigate('campaign');
    },()=>this.navigationFailed(seq));
  }

  public navigate(next: ScreenId, options?: Parameters<CollectionView['open']>[2], picker?: { current():boolean; leave():void }): void {
    const seq = ++this.navSeq;
    if (next === 'campaign') this.sound.prepareBattle();
    if (next === 'campaign' && !this.campaign) {
      void this.loadCampaign().then(() => { if (seq === this.navSeq) this.navigate(next, options); },()=>this.navigationFailed(seq));
      return;
    }
    if ((next === 'roster' || next === 'treasures' || next === 'scrolls') && !this.book) {
      const current = () => seq === this.navSeq && (!picker || picker.current());
      void this.loadCollection().then(() => {
        if (current()) this.navigate(next, options, picker);
      },()=>{ if (current()) this.navigationFailed(seq); });
      return;
    }
    if (next === 'packs' && !this.packSession) {
      void this.loadVault().then(() => { if (seq === this.navSeq) this.navigate(next, options); },()=>this.navigationFailed(seq));
      return;
    }

    if (next === 'roster' || next === 'treasures' || next === 'scrolls') {
      picker?.leave();
      this.book!.open(this.save, next === 'roster' ? 'deity' : next === 'treasures' ? 'treasure' : 'scroll', options);
      this.inspectFlipAngle = 0;
    }
    this.presentation?.clear();
    this.battleWarmQueue.length = 0;
    this.cardSearch = null;
    this.power.clear();
    this.rite = undefined;
    this.screen = next;
    if (next === 'title') this.arrangeShowcase();
    // Only the roster can open a rite. Keep its atlas out of the first
    // battle queue, while sharing the load with an immediate tap.
    if (next === 'roster' && !(navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData)
      void this.loadAscension().catch(()=>{});
    if (next === 'campaign') {
      void this.loadBattle().then((mod) => {
        if (this.screen !== 'campaign') return;
        const stage = this.campaign!.current(this.save);
        const portraits = this.save.formation.map(id => id ? deityAspect(id, !!this.save.roster[id]?.awakened).artId : '');
        this.presentation.prepare([...portraits, ...stage.enemies.map(e => e.deityId)], this.settings);
        void mod.handFan.warmHandAtlases();
        mod.handFan.warmCardFrames(this.gl.height <= 520 && this.gl.width > this.gl.height);
      }, () => {}); // Speculative load. Surface failures on explicit launch.
    }
    this.modal = 'none';
    this.inspectedBattleUid = null;
    this.hoveredCardPreview = null;
    this.fx.clear();
    this.fxTextLayer.replaceChildren();
    this.toastLayer.replaceChildren();
    if (next !== 'battle') {
      this.releaseBattleHud();
      this.arrival?.finish();
      this.battleResult = null;
      this.battleSessionSeq += 1;
      this.battleState = null;
      this.battleWarmQueue.length = 0;
      this.actors.clear();
      this.battleCards.clear();
      this.frameCards.length = 0;
      this.presentationSnap = null;
      this.choreo?.clear();
      const flightLayer = document.getElementById('card-flight-layer');
      if (flightLayer) flightLayer.innerHTML = '';
      this.sound.setBgmMood('menu');
    }
    if (next === 'packs') this.packSession!.reset();
    this.sound.play('ui_tab', 0.6);
    this.renderUi();
  }

  // ============================================================================
  // BATTLE LIFECYCLE (Tactical Fan Hand + Automatic Turn-Based Arena)
  // ============================================================================

  private releaseBattleHud() {
    this.skirmishEl = null;
    this.handDockEl = null;
    this.plateLayer = null;
    this.hudRefs = null;
    this.hadPreviewRings = false;
    this.battleUnitDomMap.clear();
    this.handFan?.reset();
    this.scroll?.reset();
  }

  public startBattle(stage: StageDef, seed = Date.now() & 0x7fffffff): void {
    this.power.clear();
    const deployed = this.save.formation.filter(Boolean);
    if (stage.trialHero) return;
    this.rite = undefined;
    if (deployed.length === 0) {
      this.showToast('请至少编排 1 名神将上阵！');
      return;
    }

    const paintings=battlePaintings(this.save,stage);
    if (!this.battleMod || !this.settlementMod || !this.gl.hasBattleAssets(stage.scene,paintings)) {
      const seq = ++this.navSeq;
      const button = document.querySelector<HTMLButtonElement>('#btn-launch-battle');
      // A stage change, equipment edit or deployment replaces the campaign
      // controls without navigating away. Only the original view can launch.
      const current=()=>seq===this.navSeq && (!button || button.isConnected);
      if (button) {
        button.disabled = true;
        button.setAttribute('aria-busy','true');
        button.textContent = '备战中';
      }
      const hint = window.setTimeout(()=>{
        if (current()) this.showToast('正在布置战场…');
      }, 240);
      // A stalled response from the old context can outlive the entire
      // recovery. Release this press on loss and ignore its late completion.
      const canvas = this.gl.canvas;
      let interrupt: () => void;
      const lost = new Promise<void>(resolve => {
        interrupt = () => resolve();
        canvas.addEventListener('webglcontextlost', interrupt, { once: true });
      });
      const ready = Promise.all([this.loadBattle(), this.loadSettlement(),
        this.gl.loadBattleAssets(true,stage.scene,paintings)]);
      void Promise.race([ready, lost]).finally(()=>{
        canvas.removeEventListener('webglcontextlost', interrupt);
        clearTimeout(hint);
        if (button) {
          button.disabled = false;
          button.removeAttribute('aria-busy');
          button.textContent = '出征';
        }
      }).then(loaded => {
        if (!current()) return;
        if (!loaded || !this.gl.isReady() || !this.gl.hasBattleAssets(stage.scene,battlePaintings(this.save,stage))) {
          releaseCommitGuard();
          this.showToast('战场载入中断，请重试');
          return;
        }
        this.beginBattle(stage, seed);
      }, () => {
        if (current()) {
          releaseCommitGuard();
          this.showToast('战场载入失败，请重试');
        }
      });
      return;
    }
    this.beginBattle(stage, seed);
  }

  private beginBattle(stage: StageDef, seed: number): void {
    const mod = this.battleMod!;
    this.clearBattlePrimer();
    this.presentation.clear(true);
    this.battleWarmQueue.length = 0;
    this.cardSearch = null;
    this.battleStage = stage;
    this.battleSessionSeq += 1;
    this.battleToken = `${stage.id}_${Date.now()}_${seed}`;
    this.playingRound = false;
    this.battleResult = null;
    this.presentationSnap = null;
    this.autoPlayCooldown = this.settings.battleSpeed === 3 ? 0 : 0.8 / this.settings.battleSpeed;
    this.toastLayer.replaceChildren();
    this.fxTextLayer.replaceChildren();
    const oldFlight = document.getElementById('card-flight-layer');
    if (oldFlight) oldFlight.innerHTML = '';
    this.hoveredCardPreview = null;
    this.inspectedBattleUid = null;
    this.battleUnitDomMap.clear();
    this.choreo.clear();
    this.fx.clear();
    this.handFan.reset();
    this.handFan.setReducedMotion(this.reducedMotion);

    // P0-4: Free dead Title/Vault/Sanctum GPU textures before entering battle
    this.gl.evictPanelsForBattle(stage.scene,battlePaintings(this.save,stage));

    const { state, events } = mod.engine.createBattleState(stage, this.save, seed);
    this.battleState = state;
    this.actors.clear();
    this.battleCards.clear();
    for (const unit of state.units) {
      this.actors.set(unit.uid, unit);
      const skin = deityAspect(unit.deityId,unit.awakened);
      const element = DEITIES[unit.deityId].element;
      // Each actor owns one draw item. The renderer consumes it immediately,
      // so only motion and game-state fields need updating on subsequent frames.
      this.battleCards.set(unit.uid,{
        id:unit.uid, battleTeam:unit.team, artId:skin.artId, finish:skin.finish, rarity:skin.rarity,
        frameColor:hexToRgb01(skin.color), elemColor:hexToRgb01(ELEMENT_INFO[element].color), element,
        x:0, y:0, w:0, h:0, tiltX:0, tiltY:0, flip:0, roll:0, lift:0, hover:0, seed:0,
        alpha:1, hitFlash:0, activeGlow:0, telegraph:0, dangerGlow:0, anchorGlow:0, dim:0, dissolve:0, effort:0,
      });
    }
    this.presentation.prepare(state.units.map(u => this.battleCards.get(u.uid)!.artId), this.settings);
    this.save.totalBattles += 1;
    saveSlot(this.save);

    this.screen = 'battle';
    this.modal = 'none';
    const hasBoss = stage.enemies.some((e) => e.isBoss);
    this.sound.setBgmMood(hasBoss ? 'boss' : 'battle');

    this.measureBattle();
    this.initBattleVisuals();
    // P0-1: renderUi(true) mounts battle overlays and skips redundant syncBattleHud(),
    // because we immediately flush opening events and call syncBattleHud() once below.
    this.renderUi(true);
    this.choreo.enqueue(events);
    this.choreo.flushRemaining(this.battleVisuals, this.battleState, this.getChoreoCallbacks(false));
    this.syncBattleHud();
  }

  private measureBattle() {
    this.clearIntent();
    this.fx.compactViewport = this.gl.width < 700 || this.gl.height < 520;
    this.board = battleLayout(this.gl.width, this.gl.height, !!this.battleState?.units.some(u => u.isBoss));
    this.choreo.arena = this.board;
    this.presentation.headerBottom = this.board.top;
    this.presentation.layout = this.board;
    const el = this.skirmishEl ?? this.uiLayer.querySelector<HTMLElement>('.skirmish');
    if (el && this.battleMod) {
      this.battleMod.hud.resizeArena(el, this.board);
      this.syncControls();
    }
  }

  private getSlotScreenPos(team: 'player' | 'enemy', slot: number) {
    return this.board.coordinates(team, slot);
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
      const pos = this.getSlotScreenPos(u.team, this.getDisplayUnit(u).slot);
      v.baseX = pos.x;
      v.baseY = pos.y;
    }
  }

  private getDisplayUnit(u: BattleUnit) {
    const displayedIntent = this.battleMod!.intent.displayedIntent;
    if (this.presentationSnap && this.choreo.isBusy()) {
      const snap = this.presentationSnap.units.get(u.uid);
      if (snap) {
        if (!snap.intent) return snap;
        const intent = displayedIntent(snap.intent, id => this.presentationSnap?.units.get(id)?.slot);
        return intent === snap.intent ? snap : { ...snap, intent };
      }
    }
    return {
      slot: u.slot,
      hp: u.hp,
      maxHp: u.maxHp,
      shield: getShieldTotal(u),
      rage: u.rage,
      alive: u.alive,
      bossPhase: u.bossPhase,
      intent: u.intent && displayedIntent(u.intent, id => this.battleState?.units.find(v => v.uid === id)?.slot),
      plannedAction: u.plannedAction,
      creationStacks: u.creationStacks, bastion: u.bastion, swordWill: u.swordWill, vitalityBonus: u.vitalityBonus,
      daoStacks: u.daoStacks, daoVitality: u.daoVitality, demonCount: u.demonSouls?.length, demonReborn: u.deityId==='luohou' && u.passiveUsed,
      statuses: u.statuses,
    };
  }

  private getDisplayArraysAndGuardian(st: BattleState) {
    return this.presentationSnap && this.choreo.isBusy() ? this.presentationSnap : st;
  }

  private applyPresentationEvent(ev: BattleEvent): void {
    const snap = this.presentationSnap;
    if (!snap) return;
    let dirty = false;

    if (ev.type === 'damage') {
      const du = snap.units.get(ev.targetUid);
      if (du) {
        if (ev.sourceUid==='env' && ev.bonusLabel==='雷劫') du.statuses=du.statuses.filter(s=>s.kind!=='shield');
        du.shield = ev.shieldAfter ?? Math.max(0, du.shield - ev.shieldAbsorbed);
        du.hp = ev.hpAfter ?? Math.max(0, du.hp - ev.amount);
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
        du.shield = ev.shieldAfter ?? Math.min(du.maxHp, du.shield + ev.amount);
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
      if (du) {
        if (ev.creationStacksAfter != null) du.creationStacks = ev.creationStacksAfter;
        if (ev.maxHpAfter != null) du.maxHp = ev.maxHpAfter;
        if (ev.swordWillAfter != null) du.swordWill = ev.swordWillAfter;
        if (ev.bastionAfter != null) du.bastion = ev.bastionAfter;
        if (ev.vitalityBonusAfter != null) du.vitalityBonus = ev.vitalityBonusAfter;
        if (ev.daoStacksAfter != null) du.daoStacks = ev.daoStacksAfter;
        if (ev.daoVitalityAfter != null) du.daoVitality = ev.daoVitalityAfter;
        if (ev.demonSoulsAfter != null) du.demonCount = ev.demonSoulsAfter;
        if (ev.demonRebornAfter != null) du.demonReborn = ev.demonRebornAfter;
        if (ev.hpAfter != null) du.hp = ev.hpAfter;
        if (ev.statusesAfter) {
          du.statuses = ev.statusesAfter;
          du.shield = du.statuses.find(s => s.kind === 'shield')?.value ?? 0;
        } else if (!ev.applied) du.statuses = du.statuses.filter(s => s.kind !== ev.kind);
        else if (ev.kind !== 'shield' && !du.statuses.some(s => s.kind === ev.kind)) {
          du.statuses.push({ id: `snap_${ev.kind}`, kind: ev.kind, turns: 1, stacks: 1, value: 0, sourceId: 'snap' });
        }
        dirty = true;
      }
    } else if (ev.type === 'reposition') {
      const a = snap.units.get(ev.uidA);
      const b = ev.uidB ? snap.units.get(ev.uidB) : null;
      if (a) reposition(a, ev.slotA);
      if (b) reposition(b, ev.slotB);
      this.layoutBattleVisuals();
      dirty = true;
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
      const saved = ev.savedUid ? snap.units.get(ev.savedUid) : null;
      if (saved && ev.savedHp != null) { saved.hp = ev.savedHp; saved.alive = true; }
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
        snap.drawCount = this.battleState.drawPile.length + this.battleState.hand.filter(c => !snap.handUids.has(c.uid)).length;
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

    if (dirty) this.hudDirty = true;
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
    const flight = this.battleMod!.flight;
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

    const accentHex = flight.getCardAccentHex(card);
    const tierLabel = flight.getCardTierLabel(card);
    const flightCat = card.category === 'deity' ? card.path || 'martial' : card.category;
    this.sound.playCardFlight(flightCat, card.treasureTier, {
      fromX: (fromRect.x + fromRect.w * 0.5) / this.gl.width,
      toX: toPoint.x / this.gl.width,
    });

    const speedMult = this.settings.battleSpeed;
    const isHighTier =
      card.category === 'deity' ||
      card.category === 'array' ||
      card.treasureTier === 'supreme' ||
      card.treasureTier === 'chaos';

    if (!card.reusable) {
      const targetX = this.board.stack ? this.board.width * 0.66 : this.board.width - this.board.sides * 0.5;
      const targetY = this.board.height - (this.board.stack ? 24 : Math.min(28, this.board.dock * 0.22));
      void flight.launchExhaustDissolve(fromRect, { x: targetX, y: targetY }, accentHex, this.reducedMotion, this.readBattleTime);
    }

    const sessionSeq = this.battleSessionSeq;
    this.handFan.setCardInFlight(card.uid, true);
    const endBtn = this.hudRefs?.endBtn ?? document.getElementById('btn-execute-arena') as HTMLButtonElement | null;
    if (endBtn) endBtn.disabled = true;

    void flight.launchCardFlight({
      card,
      fromRect,
      toPoint,
      accentHex,
      tierLabel,
      clock: this.readBattleTime,
      reducedMotion: this.reducedMotion,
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
      if (this.screen === 'battle' && sessionSeq === this.battleSessionSeq) {
        this.handFan.setCardInFlight(card.uid, false);
        this.syncBattleHud();
      }
    });
  }

  private launchTuckSpectacle(fromRect: CardFlightRect): void {
    const flight = this.battleMod!.flight;
    this.sound.playCardTuck();
    const drawBtn = document.getElementById('btn-open-draw-pile');
    const drawRect: CardFlightRect = drawBtn
      ? (() => {
          const r = drawBtn.getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height };
        })()
      : { x: 40, y: window.innerHeight - 60, w: 68, h: 28 };
    void flight.launchTuckFlight(fromRect, drawRect, this.reducedMotion, this.readBattleTime);
  }

  public handlePlayCard(cardUid: string): void {
    if (this.screen !== 'battle' || !this.battleState || !this.battleMod || this.battleState.phase !== 'player_planning' || this.choreo.isBusy()) {
      if (this.screen === 'battle' && this.battleState) this.syncBattleHud();
      return;
    }
    const card = this.battleState.hand.find((c) => c.uid === cardUid);
    this.cardSearch = null;
    this.presentationSnap = presentationSnapshot(this.battleState);
    const res = this.battleMod.engine.playCard(this.battleState, cardUid);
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
    this.choreo.enqueue(res.events);
    this.syncBattleHud();
  }

  public handleTuckCard(cardUid: string): void {
    if (this.screen !== 'battle' || !this.battleState || !this.battleMod || this.battleState.phase !== 'player_planning' || this.choreo.isBusy()) return;
    this.cardSearch = null;
    const res = this.battleMod.engine.tuckCard(this.battleState, cardUid);
    if (!res.ok) {
      this.sound.play('ui_error', 0.6);
      this.showToast(res.reason || '无法换牌');
      return;
    }
    this.sound.playCardDraw(0);
    const drawn = this.battleState.hand.at(-1);
    if (drawn && !this.battleAutoPlay) this.showToast(`换得「${drawn.name}」`);
    this.hoveredCardUid = null;
    this.hoveredCardPreview = null;
    this.syncBattleHud();
  }

  public handleExecuteArena(): void {
    if (this.screen !== 'battle' || !this.battleState || !this.battleMod || this.battleState.phase !== 'player_planning' || this.choreo.isBusy() || this.handFan.isCardInFlight()) return;
    this.cardSearch = null;
    this.sound.playWarDrum(0.15);
    this.hoveredCardUid = null;
    this.hoveredCardPreview = null;
    this.playingRound = true;
    this.handFan.hideTargetingArc();
    this.presentationSnap = presentationSnapshot(this.battleState);
    const events = this.battleMod.engine.executeArenaRound(this.battleState);
    // Only the resolved round knows which cut-ins will play. Warming
    // every participant at entry would evict useful art before its turn.
    this.battleWarmQueue.length = 0;
    if (this.settings.battleSpeed !== 3 && !this.settings.skipUltCutscene) {
      const { realmFor, closeUpId } = this.battleMod.prelude;
      for (const ev of events) {
        if (ev.type !== 'cast' || ev.skillKind === 'basic') continue;
        const lit = !!this.actors.get(ev.casterUid)?.awakened;
        const [sheet, cell] = realmFor(ev.deityId, lit);
        const id = closeUpId({deityId:ev.deityId, awakened:lit, bossPhase:ev.bossPhase});
        this.battleWarmQueue.push({cast:ev, steps:[
          () => this.gl.warmBattleCell(sheet, cell),
          () => {
            const img = this.presentation.getStudy(id);
            if (img) this.gl.warmOath(id, img);
          },
        ]});
      }
    }
    this.choreo.enqueue(events);
    this.syncBattleHud();
  }

  // Both skip paths finish the same events once. Only the current hit
  // labels expire here. Keep decoded portraits for the next turn.
  private finishSequence() {
    this.choreo.flushRemaining(this.battleVisuals, this.battleState, this.getChoreoCallbacks(true));
    this.presentation.clear(true);
    this.presentationSnap = null;
    if (!this.battleResult) this.syncBattleHud();
  }

  /** P2-1: Memoize ChoreoCallbacks instead of allocating 11 closures 300x/sec. */
  private getChoreoCallbacks(skipping = false): ChoreoCallbacks {
    if (skipping) return this.choreoCbSkip ??= this.makeChoreoCallbacks(true);
    return this.choreoCbNormal ??= this.makeChoreoCallbacks(false);
  }

  private makeChoreoCallbacks(skipping = false): ChoreoCallbacks {
    return {
      lifeBefore: uid => this.presentationSnap?.units.get(uid),
      onFloatingText: (c: FloatingCallout) => {
        if (this.screen === 'battle' && !this.battleResult) this.presentation.callout(this.fxTextLayer, c, this.gl.width, this.gl.height);
      },
      onScore: (beat, track) => this.sound.playScore(beat, track),
      onReadout: (rank,id,targetUid,critical) => this.sound.playReadout(rank,id,targetUid,critical),
      readoutHold: (events,caster) => this.scroll.readingTime(events,caster,this.gl),
      onAudioCue: (cue, vfx, tier, index, last, sequence, track) => {
        this.sound.playBattleCue(cue, vfx, tier, index, last, sequence, track);
      },
      onAudioSkill: (vfx: string, tier: SkillSfxTier) => {
        this.sound.playSkillSfx(vfx as SignatureVfxId, tier);
      },
      onAudioSfx: (kind, extra, targetUid) => {
        if (kind === 'hit' || kind === 'crit' || kind === 'heal' || kind === 'shield') this.sound.playContact(kind, extra, targetUid);
        else if (kind === 'block') this.sound.playBlock(targetUid);
        else if (kind === 'shatter' || kind === 'final') this.sound.playRupture(kind, targetUid);
        else if (kind === 'death') this.sound.playDeath(targetUid);
        else if (kind === 'array') this.sound.playCardPlay('array');
        else if (kind === 'array_break') this.sound.playArrayBreak();
        else if (kind === 'guardian') this.sound.playGuardianFlip();
        else if (kind === 'reaction') this.sound.playElementReaction((extra || 'electro_charge') as ElementReactionKind,targetUid);
        else if (kind === 'phase') this.sound.playPhase(extra);
      },
      onDuckBgm: (dur: number, ratio = 0.35) => this.sound.duckBgm(dur, ratio),
      onBattleEnded: (winner: 'player' | 'enemy', rounds: number, report: BattleSummaryReport) => {
        this.presentation.clear();
        this.battleWarmQueue.length = 0;
        let reward: ClaimedRewardSummary | undefined;
        if (winner === 'player' && this.battleStage) {
          reward = claimBattleVictory(this.save, this.battleStage, this.battleToken);
        }
        this.battleResult = { winner, rounds, report, reward };
        if (winner === 'player' && this.settlementMod && this.campaign) {
          this.campaign.select(this.settlementMod.followingStage(this.save, this.battleStage!).id);
        }
        this.sound.setBgmMood('menu');
        this.sound.playOutcome(winner === 'player');
        this.releaseBattleHud();
        this.renderUi();
      },
      onStateVisualDirty: () => {
        this.layoutBattleVisuals();
        this.hudDirty = true;
      },
      onEventDispatched: (ev: BattleEvent) => {
        if (this.battleWarmQueue[0]?.cast === ev) this.battleWarmQueue.shift();
        if (ev.type === 'cast' || ev.type === 'card_played') this.presentation.beginAction();
      },
      onEventPresented: (ev: BattleEvent) => {
        this.applyPresentationEvent(ev);
        if (!skipping && ev.type === 'status' && ev.applied && !ev.pulse && ev.label && this.settings.battleSpeed !== 3)
          this.sound.playStatus(ev.kind);
        if (!skipping && ev.type === 'status' && ev.pulse && this.settings.battleSpeed !== 3) {
          const src = this.battleVisuals.get(ev.pulse.sourceUid), dst = this.battleVisuals.get(ev.targetUid);
          if (!src || !dst) return;
          const pulse = ev.pulse;
          const opening = !this.reducedMotion && pulse.kind === 'bind' && this.battleState?.round === 1;
          if (!opening) this.sound.playLink(pulse,ev.targetUid);
          if (!this.reducedMotion) {
            this.fx.impacts.seals.start(pulse, ev.targetUid, src, dst, this.board.unitH,
              opening ? () => this.sound.playLink(pulse,ev.targetUid) : undefined);
          }
        }
      },
    };
  }

  // ============================================================================
  // FRAME LOOP & WEBGL2 SCENE SUBMISSION
  // ============================================================================

  private loop(now: number): void {
    const frameMs = this.lastRaf ? Math.max(1, now - this.lastRaf) : 0;
    const dtMs = Math.min(100, frameMs);
    this.lastRaf = now;

    if (!this.gl.isReady() || document.hidden) {
      this.lastRaf=0;
      requestAnimationFrame(this.nextFrame);
      return;
    }
    const frameStart = performance.now();
    const dt = dtMs / 1000;
    this.time += dt;
    if (this.screen !== 'battle' || (this.modal === 'none' && (!this.choreo || this.choreo.hitstopTimer <= 0))) {
      this.portraitTime += dt;
    }
    const canRestore = this.gl.qualityTier !== 'high' && !this.rite && (this.screen !== 'battle' ||
      (!this.arrival.active && !this.choreo.isBusy() && !this.handFan.isCardInFlight()));
    this.gl.recordFrameMs(frameMs, canRestore);

    const uploads = this.gl.textureUploads;
    this.updateState(dt);
    this.renderWebGL();
    // Give the current cast first refusal on the upload budget. A long
    // frame can jump straight past the banner's fade-in even at 1x.
    if (this.screen==='battle' && this.battleWarmQueue[0]?.steps.length &&
        this.modal==='none' && !this.battleResult && this.settings.battleSpeed!==3 &&
        !this.settings.skipUltCutscene && !this.choreo.inContact &&
        (!this.choreo.highlighting || this.choreo.activeBanner?.casterUid) &&
        this.gl.textureUploads===uploads && performance.now()-frameStart<3) {
      this.battleWarmQueue[0].steps.shift()!();
    }
    if (this.showPerfHud && frameStart >= this.nextPerfUpdate) {
      this.nextPerfUpdate = frameStart + 250;
      const hud = document.getElementById('perf-hud');
      if (hud) {
        const snap = this.gl.getPerfSnapshot();
        hud.textContent = `近 ${snap.sampleCount} 帧 | FPS ${snap.fps} | 均值 ${snap.avgMs}ms | P95 ${snap.p95Ms}ms | P99 ${snap.p99Ms}ms | >33.4ms ${snap.longFrames33} | >50ms ${snap.longFrames50} | ${snap.qualityTier}`;
      }
    }

    requestAnimationFrame(this.nextFrame);
  }

  private updateState(dt: number): void {
    if (this.battleResult && this.resultOpaque) return;
    if (this.rite) { this.rite.tick(dt, this); return; }
    if (this.screen !== 'battle' || !this.battleState) this.fx.update(dt);

    // Ambient floating dust motes on battlefield
    if (this.screen === 'battle' && this.modal !== 'none') return;
    this.ambientTimer += dt;
    if (this.ambientTimer > (this.screen === 'battle' ? 0.24 : 0.55)) {
      this.ambientTimer = 0;
      const sc = this.screen === 'battle' && this.battleState ? this.battleState.scene : 'primordial_chaos';
      this.fx.spawnAmbientMote(this.gl.width, this.gl.height, sc);
    }

    if (this.screen === 'title') {
      this.titleTurn = Math.max(0, this.titleTurn - dt);
      if (this.modal === 'none' && !this.reducedMotion && !document.querySelector('.home-relic:is(:hover,:focus-within)')) {
        this.titleTimer += dt;
        if (this.titleTimer >= 8) this.changeShowcase(1);
      }
    }

    if (this.screen !== 'battle') this.trackShowcase(dt);
    if ((this.screen === 'roster' || this.screen === 'treasures') && this.book) {
      const targetFlip = this.book.flipped ? Math.PI : 0;
      this.inspectFlipAngle += (targetFlip - this.inspectFlipAngle) * (this.reducedMotion ? 1 : Math.min(1, dt * 10));
    }

    if (this.screen === 'packs' && this.modal === 'none' && this.packSession) this.packSession.update(dt, this);

    if (this.screen === 'battle' && this.battleState && this.battleMod) {
      const playback = this.playbackSettings;
      this.battleTime += dt * 1000;
      if (this.arrival.active) {
        if (playback.reducedMotion || this.settings.battleSpeed === 3 || this.choreo.isBusy() || this.handFan.isCardInFlight()) this.arrival.finish();
        else this.arrival.advance(dt * this.settings.battleSpeed, this.board, this.battleState, this.fx, this.sound);
      }
      // At maximum speed keep every planning decision and reward, and spend
      // no frames waiting for a resolved batch of animations. Manual play
      // still waits for the player's next card or round confirmation.
      if (this.settings.battleSpeed === 3 && this.choreo.isBusy()) {
        this.finishSequence();
        if (this.battleResult) return;
      }
      this.choreo.update(
        dt,
        this.settings.battleSpeed,
        playback.reducedMotion,
        this.settings.skipUltCutscene,
        this.gl.width,
        this.gl.height,
        this.battleState,
        this.battleVisuals,
        this.fx,
        this.getChoreoCallbacks(false),
      );

      // Sync Cinematic Banner & Hand Dock tuck smoothly as choreography completes
      this.presentation.sync(this.choreo.activeBanner, this.gl, playback, dt, this.choreo);
      const dockEl = this.handDockEl;
      if (dockEl) {
        const busyNow = this.choreo.isBusy();
        const brief=this.choreo.brief;
        const presenting=this.playingRound || !!brief?.strong;
        this.scroll.sync(this.gl, this.battleState.units, brief,
          busyNow && presenting && !this.choreo.hasEndBolt && !this.choreo.activeBanner?.casterUid, playback.reducedMotion);
        dockEl.classList.toggle('arena-executing', busyNow && (presenting || !!this.choreo.activeBanner));
        const wasExec = dockEl.inert;
        if (!busyNow && this.presentationSnap) {
          this.presentationSnap = null;
          this.syncBattleHud();
        } else if (wasExec !== busyNow) {
          this.syncBattleHud();
        }
      }

      const live = this.choreo.isBusy() && this.presentationSnap ? this.presentationSnap.units : this.actors;
      this.choreo.advanceUnits(this.battleVisuals, uid => live.get(uid)?.alive ?? false);
      // Accumulate snapshots during the cut-in. Resolve once, before the
      // first visible frame. Dock interlocks above still update immediately.
      if (this.hudDirty && !this.skirmishEl?.classList.contains('has-cinema')) this.syncBattleHud();

      // Keep all card decisions on the same planning and flight path.
      if (
        this.battleAutoPlay && this.modal === 'none' &&
        !this.choreo.isBusy() &&
        !this.handFan.isCardInFlight() &&
        this.battleState.phase === 'player_planning' &&
        !this.battleResult
      ) {
        this.autoPlayCooldown -= dt;
        if (this.autoPlayCooldown <= 0) {
          // Yield between branches; never use a time budget to choose a
          // different result. Only the presentation latency may vary.
          const search = this.cardSearch ??= this.battleMod.engine.autoPlanSteps(this.battleState);
          const until = performance.now() + 1.8;
          let step = search.next();
          while (!step.done && performance.now() < until) step = search.next();
          if (!step.done) { this.syncBattleOverlayPositions(); return; }
          this.cardSearch = null;
          const { tuckUid, sequence: [nextCard] } = step.value;
          if (tuckUid) {
            this.handleTuckCard(tuckUid);
            this.autoPlayCooldown = this.settings.battleSpeed === 3 ? 0 : .21;
          } else if (nextCard) {
            const cObj = this.battleState.hand.find((c) => c.uid === nextCard);
            const rect = this.handFan.getCardRect(nextCard);
            if (cObj && rect && this.settings.battleSpeed < 3) {
              const prev = this.battleMod.engine.previewCardPlay(this.battleState, nextCard);
              this.launchPlayedCardSpectacle(cObj, rect, prev, () => this.handlePlayCard(nextCard));
              this.autoPlayCooldown = this.settings.battleSpeed === 2 ? 0.36 : 0.68;
            } else {
              this.handlePlayCard(nextCard);
              this.autoPlayCooldown = this.settings.battleSpeed === 3 ? 0 : 0.42;
            }
          } else {
            this.handleExecuteArena();
            this.autoPlayCooldown = this.settings.battleSpeed === 3 ? 0 : 0.45;
          }
        }
      }

      this.syncBattleOverlayPositions();
    }

  }

  private renderWebGL(): void {
    const gl = this.gl;
    if (!gl.isReady()) return;

    const stage = this.screen === 'battle' && this.modal === 'none';
    // The simulation, warm queue and HUD continue under the painting.
    // The two crossfades always include the live arena.
    if (stage && this.presentation?.drawIfCovered(gl,this.playbackSettings)) return;
    gl.drawCameos(stage ? this.portraitTime : this.time, this.modal !== 'none');
    // The result fills the viewport. Preserve its animated portraits and
    // the entire crossfade, then stop submitting the covered WebGL battle.
    if (this.battleResult && this.resultOpaque) return;
    gl.beginScenePass();
    if (this.rite) {
      this.rite.draw(gl, this.time, this.normPtrX, this.normPtrY);
      gl.drawPostProcess([], this.fx.radialOrigin, 0, 0, this.fx.flashCol);
      return;
    }

    if (this.screen === 'battle' && this.battleState && this.battleMod) {
      const st = this.battleState;
      const shakeX = this.fx.shakeX;
      const shakeY = this.fx.shakeY;
      const focus=this.choreo.stageFocus;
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
        this.fx.sky(this.choreo.camZoom, this.choreo.camOffX, this.choreo.camOffY),
        1-.305*focus,
      );

      // Ground Lights + Persistent Formation Arrays + Anchor Tethers
      const dispAG = this.getDisplayArraysAndGuardian(st);
      const activeArrays = this.frameActiveArrays;
      activeArrays.length = 0;
      if (dispAG.playerArray) {
        const av = this.battleVisuals.get(dispAG.playerArray.anchorUid);
        const center = this.choreo.formationCenter('player');
        const f = this.playerArrayField;
        f.cx = center.cx; f.cy = center.cy;
        f.anchorX = av?.x ?? center.cx; f.anchorY = av?.y ?? center.cy;
        f.scrollId = dispAG.playerArray.scrollId; f.propId = dispAG.playerArray.propId;
        activeArrays.push(f);
      }
      if (dispAG.enemyArray) {
        const av = this.battleVisuals.get(dispAG.enemyArray.anchorUid);
        const center = this.choreo.formationCenter('enemy');
        const f = this.enemyArrayField;
        f.cx = center.cx; f.cy = center.cy;
        f.anchorX = av?.x ?? center.cx; f.anchorY = av?.y ?? center.cy;
        f.scrollId = dispAG.enemyArray.scrollId; f.propId = dispAG.enemyArray.propId;
        activeArrays.push(f);
      }

      const { unitW: baseW, unitH: baseH } = this.board;
      const cards = this.frameCards;
      cards.length = 0;

      const dangerSlots = this.frameDangerSlots;
      dangerSlots.clear();
      const shown = this.choreo.isBusy() ? this.presentationSnap?.units : undefined;
      const displayedIntent = this.battleMod.intent.displayedIntent;
      // Below the frame shader threshold there is no intent outline to project.
      if (focus < .945) for (const e of st.units) {
        if (e.team !== 'enemy') continue;
        const de = shown?.get(e.uid) ?? e;
        if (de.alive && de.intent?.isDanger) {
          const intent = displayedIntent(de.intent, id => (shown ?? this.actors).get(id)?.slot);
          for (const sl of intent!.targetSlots) dangerSlots.add(sl);
        }
      }


      let actingCard: CardRenderItem | undefined;
      for (const u of st.units) {
        const v = this.battleVisuals.get(u.uid);
        if (!v || v.dissolve >= 0.99) continue;
        const card = this.battleCards.get(u.uid);
        if (!card) continue;
        const du = shown?.get(u.uid) ?? u;
        const isAnchor = dispAG.playerArray?.anchorUid === u.uid || dispAG.enemyArray?.anchorUid === u.uid || this.hoveredCardPreview?.anchorUid === u.uid;
        const isDim = this.choreo.dimFor(u.uid);
        const accent = (1 - isDim) * (1 - focus);
        const szMult = (u.isBoss ? 1.12 : this.board.split && (u.team === 'player' ? du.slot >= 3 : du.slot < 3) ? .954 : 1) * (1 + v.scalePulse) * this.choreo.camZoom;
        const drawX = (v.x - gl.width * 0.5) * this.choreo.camZoom + gl.width * 0.5 + this.choreo.camOffX + shakeX;
        const drawY = (v.y - gl.height * 0.5) * this.choreo.camZoom + gl.height * 0.5 + this.choreo.camOffY + shakeY;

        // Render dash afterimage ghosts behind caster
        for (const gh of v.ghosts) {
          cards.push({
            id: `${u.uid}_gh`,
            artId: card.artId, finish: card.finish,
            x: (gh.x - gl.width * 0.5) * this.choreo.camZoom + gl.width * 0.5 + this.choreo.camOffX + shakeX,
            y: (gh.y - gl.height * 0.5) * this.choreo.camZoom + gl.height * 0.5 + this.choreo.camOffY + shakeY,
            w: baseW * szMult,
            h: baseH * szMult,
            rarity: card.rarity,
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
            frameColor: card.frameColor,
            elemColor: card.elemColor,
            element: card.element,
            alpha: gh.alpha,
          });
        }

        const motion = this.choreo.actingUid === u.uid ? this.fx.actionFrame : null;
        const arriving = this.arrival.pose(u, this.board);
        const scale = arriving?.scale ?? 1;
        card.effort = motion ? motion.windup * (1 - motion.recover) : 0;
        card.x = drawX + (arriving?.x ?? 0);
        card.y = drawY + (arriving?.y ?? 0);
        card.w = baseW * szMult * scale;
        card.h = baseH * szMult * scale;
        card.tiltX = v.tiltX + (this.reducedMotion ? 0 : this.normPtrX * 0.08);
        card.tiltY = v.tiltY - (this.reducedMotion ? 0 : this.normPtrY * 0.06) + (arriving?.tilt ?? 0);
        card.flip = arriving?.flip ?? 0;
        card.roll = v.roll + (arriving?.roll ?? 0);
        card.alpha = arriving?.opacity ?? 1;
        card.lift = v.lift + (du.plannedAction === 'exclusive' ? 0.35 : 0);
        card.hover = this.inspectedBattleUid === u.uid ? 0.9 : 0;
        card.seed = v.seed;
        card.hitFlash = v.hitFlash;
        card.activeGlow = (motion ? focus*.94 : 0) + accent * (du.plannedAction === 'exclusive' ? 0.95 : du.plannedAction === 'ultimate' ? 0.55 : arriving?.light ?? 0);
        card.telegraph = u.team === 'enemy' && du.intent?.isDanger ? 0.85 * accent : 0;
        card.dangerGlow = u.team === 'player' && dangerSlots.has(du.slot) ? 0.9 * accent : 0;
        card.anchorGlow = isAnchor ? accent : 0;
        card.dim = isDim;
        card.dissolve = v.dissolve;
        if (u.uid === this.choreo.actingUid) actingCard = card;
        else cards.push(card);
      }

      if (actingCard) cards.push(actingCard);
      gl.shadeBattlefield(cards, st.scene, this.time);
      this.fx.submitGroundLayer(gl, this.time, activeArrays);
      gl.drawCards(cards, this.time, st.scene, this.portraitTime);
      this.fx.submitOverlayFx(gl, this.time);
      gl.drawParallaxForeground(st.scene, this.time, shakeX, shakeY, this.normPtrX * 0.5, this.normPtrY * 0.5, this.choreo.camZoom, this.choreo.camOffX, this.choreo.camOffY);
    } else {
      if (this.screen === 'campaign' && this.campaign) {
        const scene = this.campaign.backdrop;
        gl.drawParallaxBattlefield(scene, this.time, 0, 0, this.normPtrX * .66, this.normPtrY * .66);
        gl.drawParallaxForeground(scene, this.time, 0, 0, this.normPtrX * .66, this.normPtrY * .66);
      } else if (this.screen !== 'packs') gl.drawSanctum(this.time, this.normPtrX, this.normPtrY, this.screen);

      if (this.screen === 'title') {
        const show = this.titleShowcaseList[this.titleShowcaseIdx];
        const box = this.showcaseBox;
        if (box && box.width > 0) {
          const h = Math.min(box.height, box.width * 7 / 6), idle = this.reducedMotion ? 0 : 1;
          const time = idle * this.time;
          const phase = 1 - this.titleTurn / .48;
          const draw = (piece: Showcase, slide: number) => {
            const relic = piece.kind === 'treasure';
            const x = box.left + box.width / 2 + h * slide * .374;
            const y = box.top + box.height / 2 + (relic ? Math.sin(time * 1.71) * h * .012 : 0);
            const card = this.makeShowcaseCardItem(piece.kind, piece.id, x, y, h * 6 / 7, h,
              this.inspectTiltX + Math.sin(time * .85) * .048 * idle * (1 - this.foilLight),
              this.inspectTiltY + Math.cos(time * .7) * .033 * idle * (1 - this.foilLight),
              slide * 1.24, false);
            drawShowpiece(gl, piece, card, time, slide);
          };
          if (phase < .62 && this.previousShowcase) draw(this.previousShowcase, -this.titleDirection * phase / .62);
          draw(show, this.titleDirection * (1 - phase) ** 2.62);
        }
      } else if ((this.screen === 'roster' || this.screen === 'treasures') && this.book) {
        const box = this.showcaseBox, k = this.screen === 'roster' ? 'deity' : 'treasure';
        if (box && box.width > 0 && box.height > 0) {
          const ratio = k === 'deity' ? 108 / 136 : 96 / 112;
          const h = Math.min(box.height, box.width / ratio);
          const bloom = k === 'deity' || this.reducedMotion || this.book.pixel ? 0 : Math.sin(this.time * 1.85) * h * .012;
          const card = this.makeShowcaseCardItem(k, this.book.room?.current.id ?? this.book.id, box.left + box.width / 2, box.top + box.height / 2 + bloom,
            h * ratio, h, this.inspectTiltX, this.inspectTiltY, this.inspectFlipAngle, this.book.pixel);
          this.book.present(gl, card, this.time, this.reducedMotion);
        }
      } else if (this.screen === 'packs' && this.packSession && this.vaultMod) {
        this.vaultMod.drawVault(gl, this.packSession, this.showcaseBox, this.time, this.inspectTiltX / .244, -this.inspectTiltY / .176,
          this.reducedMotion, this.makeShowcaseCardItem.bind(this));
      }

      this.fx.submitOverlayFx(gl, this.time);
    }

    gl.drawPostProcess(this.fx.shockwaves, this.fx.radialOrigin, this.fx.radialStrength, this.fx.screenFlash, this.fx.flashCol);
    if (this.screen === 'battle' && this.presentation) this.presentation.prelude(gl, this.playbackSettings);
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
        foilLight: this.foilLight,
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
    const skin = deityAspect(d.id, this.screen !== 'packs' && this.save.roster[d.id]?.awakened);
    return {
      id: `show_d_${d.id}`,
      artId: skin.artId, finish: skin.finish,
      atlasSource: 'deity',
      cardMode: 0,
      x,
      y,
      w,
      h,
      rarity: skin.rarity,
      tiltX,
      tiltY,
      flip,
      roll: 0,
      lift: purePixel ? 0 : 0.4,
      hover: purePixel ? 0 : 0.85,
      foilLight: this.foilLight,
      seed: 1.7,
      hitFlash: 0,
      activeGlow: 0,
      telegraph: 0,
      dim: 0,
      dissolve: 0,
      frameColor: hexToRgb01(skin.color),
      elemColor: hexToRgb01(ELEMENT_INFO[d.element].color),
      element: d.element,
      disableLighting: purePixel,
    };
  }

  public renderUi(startingBattle = false): void {
    // Keep view state between visits, never observers or gestures on detached controls.
    this.book?.unmount();
    this.campaign?.unmount();
    const parts: string[] = [];
    if (!this.rite && this.screen !== 'title' && this.screen !== 'battle') {
      parts.push(this.renderTopNav());
    }
    if (this.rite) parts.push(this.rite.render(this.gl, this.save));
    else if (this.screen === 'title') {
      const stage = this.campaign ? this.campaign.current(this.save) : nextStage(this.save);
      parts.push(sanctum(this.gl, this.save, stage, this.titleShowcaseList[this.titleShowcaseIdx]));
    }
    else if (this.screen === 'packs' && this.packSession) parts.push(this.packSession.render(this));
    else if (['roster', 'treasures', 'scrolls'].includes(this.screen) && this.book) parts.push(this.book.render(this.gl, this.save));
    else if (this.screen === 'campaign' && this.campaign) parts.push(this.campaign.render(this));
    else if (this.screen === 'battle') parts.push(this.renderBattleScreen());

    if (this.showPerfHud) parts.push('<div id="perf-hud"></div>');
    const issue = slotIssue(this.save.slotIndex);
    if (issue) parts.push(`<aside class="save-warning" role="alert">${issue}</aside>`);
    const root = this.uiLayer;
    const entering = root.dataset.screen !== this.screen;
    const scroll = entering ? null : new Map([...root.querySelectorAll<HTMLElement>('[data-scroll]')].map(el => [el.dataset.scroll, [el.scrollTop, el.scrollLeft]]));
    const focused = entering ? null : document.activeElement;
    const selectors = focused instanceof HTMLElement && root.contains(focused) ?
      (focused.id ? '#' + CSS.escape(focused.id) : [...focused.attributes].filter(a => a.name.startsWith('data-'))
        .map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('')) : '';
    if (entering) retainLoadedUiArt();
    root.dataset.screen = this.screen;
    document.body.classList.toggle('calm', this.reducedMotion);
    root.innerHTML = parts.join('');
    this.skirmishEl = this.screen === 'battle' ? root.querySelector<HTMLElement>('.skirmish') : null;
    this.handDockEl = this.screen === 'battle' ? root.querySelector<HTMLElement>('.battle-hand-dock') : null;
    this.hudRefs = this.skirmishEl ? {
      round: document.getElementById('battle-round-pill'),
      orb: document.getElementById('spirit-orb-num'),
      drawCnt: document.getElementById('draw-pile-cnt'),
      exhaustCnt: document.getElementById('exhaust-pile-cnt'),
      discardCnt: document.getElementById('discard-pile-cnt'),
      playCount: document.getElementById('hand-play-count'),
      exchange: document.getElementById('hand-exchange'),
      endBtn: document.getElementById('btn-execute-arena') as HTMLButtonElement | null,
      drawBtn: document.getElementById('btn-open-draw-pile') as HTMLButtonElement | null,
      exhaustBtn: document.getElementById('btn-open-exhaust-pile') as HTMLButtonElement | null,
      fanStage: document.getElementById('hand-fan-stage'),
      previewHost: document.getElementById('card-preview-callout-host'),
    } : null;
    this.hadPreviewRings = false;
    this.gl.gallery.register(root);
    this.bindUiEvents();
    if (scroll) {
      root.querySelectorAll<HTMLElement>('[data-scroll]').forEach(el => {
        const prev = scroll.get(el.dataset.scroll);
        if (prev) { el.scrollTop = prev[0]; el.scrollLeft = prev[1]; }
      });
      if (selectors) root.querySelector<HTMLElement>(selectors)?.focus({ preventScroll: true });
    } else if (!this.reducedMotion) {
      const incoming = root.querySelector('.workbench,.title-stage');
      incoming?.animate([{ opacity: .26, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 215, easing: 'cubic-bezier(.18,.74,.27,1)' });
      // Only at navigation boundaries. Inventory edits keep their scroll and focus.
      incoming?.querySelectorAll('.fighter,.home-links button,.specimen:nth-child(-n+8),.offerings button')
        .forEach((node, i) => node.animate([{ opacity: .18, translate: '0 9px' }, { opacity: 1, translate: '0 0' }],
          { duration: 227, delay: 24 * Math.min(i, 7), fill: 'backwards', easing: 'ease-out' }));
    }
    this.watchShowcase();

    if (!this.rite && this.screen === 'battle' && this.battleState && this.battleMod) {
      // The very first layout must already use the incoming card poses.
      if (startingBattle && this.skirmishEl) {
        this.arrival.begin(this.skirmishEl, !this.reducedMotion && this.settings.battleSpeed < 3);
      }
      this.battleUnitDomMap.clear();
      this.mountBattleUnitOverlays();
      // P0-1: Skip duplicate syncBattleHud() on startingBattle since beginBattle() invokes it right after flushRemaining.
      if (!startingBattle) this.syncBattleHud();
    }
  }

  private renderTopNav(): string {
    const s = this.save;
    const total = [...Object.values(s.freePacks), ...Object.values(s.freeTreasurePacks)].reduce((a, b) => a + b, 0);
    const tabs = [['campaign', '出征'], ['packs', '寻仙'], ['roster', '神将'], ['treasures', '灵宝']] as const;
    const growth = {
      campaign: false, packs: false,
      roster: Object.keys(s.roster).some(id => availableGrowth(s, 'deity', id).length),
      treasures: Object.keys(s.treasures).some(id => availableGrowth(s, 'treasure', id).length),
    };
    const active = this.screen === 'scrolls' ? 'campaign' : this.screen;
    return `<header class="court interactive">
      <button class="wordmark" data-nav="title" aria-label="封神录 · 返回首页"></button>
      <nav aria-label="主导航">${tabs.map(([id, name]) => `<button class="nav-tab ${active === id ? 'active' : ''}" data-nav="${id}" ${active === id ? 'aria-current="page"' : ''}>
        ${jewel(id)}${name}${id === 'packs' && total ? `<span class="free-badge">${total}</span>` : growth[id] ? alertDot('可成长') : ''}</button>`).join('')}</nav>
      ${squadSeal(s)}
      <div class="funds"><span title="修为">${token('gold')}${fmt(s.gold)}</span><span title="灵玉">${token('jade')}${fmt(s.jade)}</span></div>
      <button class="quiet cog" data-open-modal="settings" aria-label="设置">${jewel('settings')}</button>
    </header>`;
  }

  private renderBattleScreen(): string {
    if (this.battleResult && this.settlementMod) {
      return this.settlementMod.settlement(this.save, this.gl, this.battleStage!, this.battleResult);
    }
    return this.battleMod ? this.battleMod.hud.battleScreen(this.battleStage!, this.battleState!, this.board) : '';
  }

  private bindResult() {
    const frame = this.uiLayer.querySelector<HTMLElement>('.settlement');
    if (!frame || !this.settlementMod) return;
    this.resultOpaque = this.reducedMotion;
    frame.onanimationend = e => {
      if (e.target === frame && e.animationName === 'unveil-outcome' && frame.isConnected) this.resultOpaque = true;
    };
    const { selectMetric } = this.settlementMod;
    // On a cold, data-saving visit the book, rite and vault can all be
    // missing. A late reward link must not overtake a replay or a new tab.
    const follow = <T>(loading: Promise<T>, go: (value:T) => void) => {
      const seq = ++this.navSeq;
      void loading.then(value => {
        if (seq === this.navSeq && frame.isConnected) go(value);
      }, () => { if (frame.isConnected) this.navigationFailed(seq); });
    };
    const openRite = (id: string, grow: boolean) => {
      const go = () => {
        this.navigate('roster', { focus: id, grow });
        this.showDestiny(id);
      };
      if (this.book && this.ascensionMod) go();
      else follow(Promise.all([this.loadCollection(), this.loadAscension()]), go);
    };
    frame.onclick = e => {
      const btn = (e.target as Element).closest('button');
      if (!btn) return;
      const b = btn.dataset, reward = this.battleResult?.reward;
      if (b.measure) {
        selectMetric(frame, b.measure);
        this.sound.playCardHover();
      } else if (b.resultJump !== undefined) {
        frame.querySelector<HTMLElement>('.war-ledger')?.scrollIntoView({ block: 'start', behavior: this.reducedMotion ? 'instant' : 'smooth' });
        frame.querySelector<HTMLElement>('.metric-selector [aria-pressed=true]')?.focus({ preventScroll: true });
        this.sound.playCardHover();
      } else if (b.resultTab || b.resultNext) {
        const go = (camp: CampaignView) => {
          camp.prepare(b.resultNext || this.battleStage!.id, b.resultTab === 'deck' ? 'deck' : 'formation');
          this.navigate('campaign');
        };
        if (this.campaign) go(this.campaign);
        else follow(this.loadCampaign(), go);
      } else if (b.resultScroll && this.save.unlockedScrolls.includes(b.resultScroll)) {
        const go = (camp: CampaignView) => {
          camp.prepare(this.battleStage!.id, 'deck');
          this.navigate('scrolls', { focus: b.resultScroll });
        };
        if (this.campaign) go(this.campaign);
        else follow(this.loadCampaign(), go);
      } else if (b.resultCompanion && b.resultCompanion === reward?.companion) {
        this.navigate('roster', { focus: b.resultCompanion });
      } else if (b.resultHero) {
        const id = b.resultHero;
        if (b.resultRite !== undefined) openRite(id, true);
        else this.navigate('roster', { focus: id, grow: true });
      } else if (b.resultSource !== undefined && reward?.source) {
        const id = Object.keys(this.save.roster).find(id => availableGrowth(this.save, 'deity', id).includes('证道'))
          ?? Object.keys(this.save.roster).find(id => !this.save.roster[id].awakened);
        if (id) openRite(id, false);
        else this.navigate('roster');
      } else if (b.resultGift === 'deity' && reward?.bonusPack) {
        const go = () => {
          this.packSession!.deityTierId = reward.bonusPack!;
          this.seek('deity');
        };
        if (this.packSession) go();
        else follow(this.loadVault(), go);
      } else if (b.resultGift === 'treasure' && reward?.bonusTreasurePack) {
        const go = () => {
          this.packSession!.treasureTierId = reward.bonusTreasurePack!;
          this.seek('treasure');
        };
        if (this.packSession) go();
        else follow(this.loadVault(), go);
      }
    };
    // Defer focus past paint so victory mount inside rAF does not force a ~100ms synchronous Layout.
    requestAnimationFrame(() => {
      if (frame.isConnected) frame.querySelector<HTMLElement>('.outcome-frame')?.focus({ preventScroll: true });
    });
  }

  private clearIntent() {
    document.getElementById('battle-intent-layer')?.replaceChildren();
    this.skirmishEl?.classList.remove('has-intent');
  }

  private showIntent(u: BattleUnit) {
    const layer = document.getElementById('battle-intent-layer');
    if (!layer || !this.battleMod || this.modal !== 'none' || this.arrival.active || this.choreo.isBusy() || this.handFan.isCardInFlight()
      || this.hoveredCardPreview || this.battleState?.phase !== 'player_planning') return;
    const unit = this.getDisplayUnit(u);
    if (unit.alive && unit.intent) {
      layer.innerHTML = this.battleMod.intent.intentDiagram(unit.intent, unit.slot, this.board);
      this.skirmishEl?.classList.add('has-intent');
    }
  }

  private mountBattleUnitOverlays(): void {
    const host = document.getElementById('battle-units-layer');
    this.plateLayer = host;
    this.plateView = '';
    if (!host || !this.battleState || !this.battleMod) return;
    const { mountUnitPlate } = this.battleMod.hud;
    host.innerHTML = '';
    for (const u of this.battleState.units) {
      const el = document.createElement('button');
      mountUnitPlate(el, u);
      el.onclick = () => {
        if (this.skirmishEl?.classList.contains('focusing') && el.classList.contains('out-of-focus') && !el.classList.contains('has-responded')) return;
        this.inspectBattle(u.uid);
      };
      if (u.team === 'enemy') {
        el.onpointerenter = e => { if (e.pointerType === 'mouse') this.showIntent(u); };
        el.onfocus = () => { if (el.matches(':focus-visible')) this.showIntent(u); };
        el.onpointerleave = el.onblur = () => this.clearIntent();
      }
      host.appendChild(el);
      this.battleUnitDomMap.set(u.uid, el);
    }
    this.syncBattleOverlayPositions();
  }

  private syncBattleOverlayPositions(): void {
    if (!this.battleState || !this.battleMod) return;
    const hud = this.skirmishEl;
    // The full-screen cut-in hides every plate. Reconcile the current
    // snapshot in a single pass on the frame that reveals the board.
    if (!hud || hud.classList.contains('has-cinema')) return;
    hud.classList.toggle('focusing', this.choreo.highlighting);
    const { width: w, height: h } = this.gl;
    const zoom = this.choreo.camZoom;
    const busy = this.choreo.isBusy();
    const dpr = busy ? 1 : window.devicePixelRatio || 1;
    // The layer fills the battlefield and shares its centre of projection.
    // Move it once per camera change. Children retain independent motion.
    // Entrance offsets are in screen pixels, and resting text is DPR snapped.
    const shared = busy && !this.arrival.active && !!this.plateLayer;
    const dx = this.choreo.camOffX + this.fx.shakeX;
    const dy = this.choreo.camOffY + this.fx.shakeY;
    const qdx = Math.round(dx * 4) / 4;
    const qdy = Math.round(dy * 4) / 4;
    const qz = Math.round(zoom * 2000) / 2000;
    const view = shared && (Math.abs(qz - 1) > .0002 || Math.abs(qdx) > .1 || Math.abs(qdy) > .1)
      ? `translate3d(${qdx}px,${qdy}px,0) scale(${qz})` : '';
    if (view !== this.plateView && this.plateLayer) {
      this.plateView = view;
      this.plateLayer.style.transform = view;
    }
    const shown = busy ? this.presentationSnap?.units : undefined;
    const { actingUid, focusTargetUid, highlighting } = this.choreo;
    const actor = !highlighting && actingUid && this.choreo.pinSelfPlate(actingUid) ? this.battleVisuals.get(actingUid) : null;
    const crossing = actor && Math.hypot(actor.x - actor.baseX, actor.y - actor.baseY) > this.board.unitW * .06;
    const caster = crossing && this.battleState.units.find(u => u.uid === actingUid);
    const actorScale = caster ? (caster.isBoss ? 1.12 : this.board.split &&
      (caster.team === 'player' ? caster.slot >= 3 : caster.slot < 3) ? .954 : 1) * (1 + actor.scalePulse) : 0;
    for (const u of this.battleState.units) {
      const el = this.battleUnitDomMap.get(u.uid);
      const v = this.battleVisuals.get(u.uid);
      if (!el || !v) continue;
      const disp = shown?.get(u.uid) ?? u;
      let plate = this.plates.get(el);
      if (!disp.alive && v.dissolve >= 0.95) {
        if (!plate || !plate.hidden) {
          el.style.display = 'none';
          if (plate?.trail) this.battleMod.hud.syncLifeTrail(el,u);
          if (plate?.arriving) el.style.removeProperty('opacity');
          if (plate) {
            plate.hidden = true; plate.trail = false; plate.arriving = false;
            plate.x = NaN; plate.y = NaN; plate.scale = NaN; plate.flags = -1;
          } else {
            this.plates.set(el, { x: NaN, y: NaN, scale: NaN, flags: -1, arriving: false, trail: false, hidden: true });
          }
          el.classList.remove('plate-crossed', 'band-crossed', 'name-crossed');
        }
        continue;
      }
      if (!plate || plate.hidden) {
        el.style.display = 'block';
        if (plate) { plate.hidden = false; }
        else {
          plate = { x: NaN, y: NaN, scale: NaN, flags: -1, arriving: false, trail: false, hidden: false };
          this.plates.set(el, plate);
        }
      }
      const trail = this.choreo.trails.get(u.uid);
      if (trail || plate.trail) {
        this.battleMod.hud.syncLifeTrail(el,u,trail);
        plate.trail = !!trail;
      }
      // Both drain and party shields are pinned to formation slots. Reserve
      // the caster's slot before its hidden plate fades in with the benefit.
      const pin = this.choreo.pinSelfPlate(u.uid) ||
        (highlighting && u.uid === actingUid && u.uid !== focusTargetUid);
      const x = pin ? v.baseX : v.x, y = pin ? v.baseY : v.y;
      const sx = (x - w * 0.5) * zoom + w * 0.5 + dx;
      const sy = (y - h * 0.5) * zoom + h * 0.5 + dy;
      // Perspective changes the size of the card, not the raster size of its text.
      const rear = this.board.split && (u.team === 'player' ? disp.slot >= 3 : disp.slot < 3);
      const size = u.isBoss ? 1.12 : rear ? .954 : 1;
      const labelScale = size * (1 + v.scalePulse);
      let crossed = actor && actorScale && u.uid !== actingUid ? this.battleMod.hud.crossedLabels(el,
        actor.x - v.x, actor.y - v.y, this.board.unitW * labelScale, this.board.unitH * labelScale,
        this.board.unitW * actorScale * .46, this.board.unitH * actorScale * .45, Math.max(0, plate.flags)) : 0;
      // The weapon tip arrives just after the card has cleared the strip.
      // Keep an already covered target clear for that last fraction of a beat.
      const holdingPlate = plate.flags > 0 && (plate.flags & 32);
      const responded = this.choreo.hasResponded(u.uid);
      if (highlighting && !responded && u.uid===focusTargetUid) {
        const cover=this.choreo.focusCover;
        if (cover === 'flight') crossed |= 32;
        else if (cover) crossed |= this.battleMod.hud.crossedLabels(el,cover.x-x,cover.y-y,
          this.board.unitW*labelScale,this.board.unitH*labelScale,cover.r,cover.r,Math.max(0,plate.flags));
      }
      if (holdingPlate && crossing && !responded && u.uid === focusTargetUid && this.board.stack) crossed |= 32;
      const receipt = busy && this.presentation.receiptFor(u.uid);
      if (receipt) {
        // Text stays in screen space. Use cached local bounds to clear the
        // vertical name and seals behind a number. A recoiling card alone
        // may carry the HP plate through its own stationary readout.
        const pulse = (pin ? size : labelScale) * zoom;
        const recoiling = !pin && Math.abs(v.y - v.baseY) > 3;
        const reach = Math.max(.5, receipt.textScale * .5);
        crossed |= this.battleMod.hud.crossedLabels(el, receipt.centerX - sx, receipt.y - receipt.lift - sy,
          this.board.unitW * pulse, this.board.unitH * pulse, receipt.width * reach + 6, receipt.height * reach + 2,
          Math.max(0, plate.flags), true) & (recoiling || this.board.stack && this.board.pitch < 72 ? 224 : 192);
        // A blocked melee hit leaves the blade on the rim for one beat.
        // Don't fade the plate back through it as the attacker steps away.
        if (holdingPlate && receipt.blocked && receipt.age < .215) crossed |= 32;
      }
      // A shared caption can pass a rear status seal on a short landscape
      // or the middle seal of a tablet. Keep both neighbouring counters.
      if (busy && (rear && this.board.short || !this.board.split && !this.board.stack)) {
        const caption = this.presentation.captionFor(u.team);
        if (caption) {
          const scale = (pin ? size : labelScale) * zoom;
          crossed |= this.battleMod.hud.crossedLabels(el, caption.centerX - sx, caption.y - sy,
            this.board.unitW * scale, this.board.unitH * scale, caption.width * .5 + 3, caption.height * .5 + 2,
            Math.max(0, plate.flags), true) & 64;
        }
      }
      const flags = Number(u.uid === actingUid) | (Number(highlighting && u.uid !== focusTargetUid) << 1) |
        (Number(u.uid === focusTargetUid) << 2) | (Number(responded) << 3) |
        (Number(rear) << 4) | crossed;
      if (plate.flags !== flags) {
        el.classList.toggle('in-action', !!(flags & 1));
        el.classList.toggle('out-of-focus', !!(flags & 2));
        el.classList.toggle('contact-target', !!(flags & 4));
        el.classList.toggle('has-responded', !!(flags & 8));
        el.classList.toggle('plate-crossed', !!(flags & 32));
        el.classList.toggle('band-crossed', !!(flags & 64));
        el.classList.toggle('name-crossed', !!(flags & 128));
        if (plate.flags < 0 || ((plate.flags ^ flags) & 16)) el.style.setProperty('--body-scale', String(size));
        plate.flags = flags;
      }
      const arriving = this.arrival.pose(u, this.board);
      if (arriving) el.style.opacity = String(arriving.plate);
      else if (plate.arriving) el.style.removeProperty('opacity');
      plate.arriving = !!arriving;
      const scale = (shared ? 1 : zoom) * (1 + (pin ? 0 : v.scalePulse)) * (arriving?.scale ?? 1);
      const still = !arriving && !busy;
      let px = (shared ? x : sx) - this.board.unitW * size * .5 + (arriving?.x ?? 0);
      let py = (shared ? y : sy) - this.board.unitH * size * .5 + (arriving?.y ?? 0);
      if (still) {
        px = Math.round(px * dpr) / dpr;
        py = Math.round(py * dpr) / dpr;
        if (plate.x !== px || plate.y !== py || plate.scale !== scale) {
          plate.x = px; plate.y = py; plate.scale = scale;
          el.style.transform = scale === 1 ? `translate(${px}px,${py}px)`
            : `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) scale(${scale.toFixed(3)})`;
        }
      } else {
        const qx = Math.round(px * 4) / 4;
        const qy = Math.round(py * 4) / 4;
        const qs = Math.round(scale * 500) / 500;
        if (plate.x !== qx || plate.y !== qy || plate.scale !== qs) {
          plate.x = qx; plate.y = qy; plate.scale = qs;
          el.style.transform = Math.abs(qs - 1) <= 0.001
            ? `translate3d(${qx}px,${qy}px,0)`
            : `translate3d(${qx}px,${qy}px,0) scale(${qs})`;
        }
      }
    }
  }

  private syncBattleHud(): void {
    this.clearIntent();
    this.hudDirty = false;
    const st = this.battleState;
    if (!st || this.battleResult || !this.battleMod) return;
    const hud = this.battleMod.hud;

    const busy = this.choreo.isBusy();
    const snap = this.presentationSnap && busy ? this.presentationSnap : null;
    const dispAG = this.getDisplayArraysAndGuardian(st);

    const refs = this.hudRefs;
    const roundEl = refs?.round ?? document.getElementById('battle-round-pill');
    const round = snap?.round ?? st.round;
    if (roundEl && roundEl.dataset.round!==String(round)) {
      roundEl.dataset.round=String(round);
      const pressure = hud.roundPressure(round);
      roundEl.textContent = `第 ${round} 轮`;
      if (pressure) roundEl.dataset.pressure = pressure;
      else delete roundEl.dataset.pressure;
      roundEl.setAttribute('aria-label', [roundEl.textContent, pressure].filter(Boolean).join('，'));
    }

    const orbEl = refs?.orb ?? document.getElementById('spirit-orb-num');
    const { spirit, maxSpirit } = snap ?? st;
    const orbText = `${spirit}/${maxSpirit}`;
    if (orbEl && orbEl.textContent !== orbText) {
      orbEl.textContent = orbText;
      orbEl.parentElement?.style.setProperty('--spirit', String(Math.min(1, spirit / Math.max(1, maxSpirit))));
    }
    const setCount=(el:HTMLElement|null,value:number)=>{
      const str=String(value);
      if (el && el.textContent!==str) el.textContent=str;
    };
    setCount(refs?.drawCnt ?? document.getElementById('draw-pile-cnt'), snap?.drawCount ?? st.drawPile.length);
    setCount(refs?.exhaustCnt ?? document.getElementById('exhaust-pile-cnt'), snap?.exhaustCount ?? st.exhaustPile.length);
    setCount(refs?.discardCnt ?? document.getElementById('discard-pile-cnt'), snap?.discardCount ?? st.discardPile.length);
    const count = refs?.playCount ?? document.getElementById('hand-play-count');
    if (count && !busy) {
      const playText = `已出 ${st.cardsPlayedThisRound}/${PLAYS_PER_ROUND}`;
      if (count.textContent !== playText) count.textContent = playText;
      const hint = refs?.exchange ?? document.getElementById('hand-exchange')!;
      const exText = st.pendingDraws ? `待补${st.pendingDraws}` :
        st.tuckUsedThisRound ? '已换' : drawableCount(st) ? '可换' : '无牌可换';
      if (hint.textContent !== exText) hint.textContent = exText;
    }

    const endBtn = refs?.endBtn ?? document.getElementById('btn-execute-arena') as HTMLButtonElement | null;
    const dockEl = this.handDockEl;
    const inFlight = this.handFan.isCardInFlight();
    if (!busy) this.playingRound = false;
    const showScene = this.playingRound || !!this.choreo.activeBanner;
    dockEl?.classList.toggle('arena-executing', busy && showScene);
    dockEl?.classList.toggle('observing', this.battleAutoPlay);
    this.skirmishEl?.classList.toggle('resolving', busy);
    if (dockEl && dockEl.inert!==busy) dockEl.inert = busy;
    if (endBtn) {
      const disabled = busy || inFlight || this.battleAutoPlay || st.phase !== 'player_planning';
      if(endBtn.disabled!==disabled)endBtn.disabled=disabled;
      const label = busy ? '演武中' : this.battleAutoPlay ? '智能演武' : '开始演武';
      if(endBtn.textContent!==label)endBtn.textContent=label;
    }
    const drawBtn = refs?.drawBtn ?? document.getElementById('btn-open-draw-pile') as HTMLButtonElement | null;
    if (drawBtn && drawBtn.disabled!==busy) drawBtn.disabled = busy;
    const exhaustBtn = refs?.exhaustBtn ?? document.getElementById('btn-open-exhaust-pile') as HTMLButtonElement | null;
    if (exhaustBtn && exhaustBtn.disabled!==busy) exhaustBtn.disabled = busy;
    const units = st.units.map(u => this.getDisplayUnit(u));
    hud.updateBoss(st, units, this.choreo.trails);
    hud.syncWings(st, dispAG, this.gl, units);
    st.units.forEach((u, j) => {
      const el = this.battleUnitDomMap.get(u.uid);
      if (el) hud.syncUnitPlate(el, u, units[j], dispAG, this.choreo.trails.has(u.uid));
    });
    const fanStage = refs?.fanStage ?? document.getElementById('hand-fan-stage');
    if (fanStage) {
      this.handFan.render(fanStage, st, this.gl, this.board, busy, this.battleAutoPlay, this.settings.battleSpeed);
    }
    this.syncPreviewCalloutAndRings();
  }

  private syncPreviewCalloutAndRings(): void {
    const p = this.hoveredCardPreview;
    if (p) this.clearIntent();
    const host = this.hudRefs?.previewHost ?? document.getElementById('card-preview-callout-host');
    if (host && this.battleMod) {
      const st = this.battleState;
      const card = st?.hand.find(c => c.uid === this.hoveredCardUid);
      const armed = this.handFan.isArmed();
      const show = !!(p && st && card && !this.battleAutoPlay && !this.choreo.isBusy());
      if(show || host.firstChild) host.innerHTML = show ? this.battleMod.hud.currentCardDetail(card!, p!, armed, this.handFan.canExchange(), !!this.battleState?.tuckUsedThisRound) : '';
      host.onclick ??= e => {
        const op = (e.target as Element).closest<HTMLButtonElement>('[data-card-order]')?.dataset.cardOrder;
        if (op) this.handFan.command(op);
      };
    }

    const activePreview = !!(p && p.playable);
    if (!activePreview && !this.hadPreviewRings) return;
    this.hadPreviewRings = activePreview;
    const getPlateRing = this.battleMod?.hud.getPlateRing;
    for (const [uid, el] of this.battleUnitDomMap.entries()) {
      const ring = getPlateRing ? getPlateRing(el) : el.querySelector<HTMLElement>('.bu-preview-ring');
      if (!ring) continue;
      if(ring.className!=='bu-preview-ring')ring.className='bu-preview-ring';
      if (!activePreview) continue;
      if (p!.anchorUid === uid) ring.classList.add('target-anchor');
      else if (p!.targetUids.includes(uid)) ring.classList.add('target-enemy');
      else if (p!.beneficiaryUids.includes(uid)) ring.classList.add('target-ally');
    }
  }

  // ============================================================================
  // DOM EVENT BINDINGS
  // ============================================================================

  /** A purchase can change both growth indicators, the purse and squad power.
   * Leave storage warnings and other exceptional states to a full render. */
  public refreshCourt(): boolean {
    const old = this.uiLayer.querySelector('.court');
    if (!old || slotIssue(this.save.slotIndex) || this.uiLayer.querySelector('.save-warning')) return false;
    const template = document.createElement('template');
    template.innerHTML = this.renderTopNav();
    const court = template.content.firstElementChild as HTMLElement;
    old.replaceWith(court);
    this.bindNavigation(court);
    return true;
  }

  private bindNavigation(root: HTMLElement): void {
    root.querySelectorAll<HTMLElement>('[data-nav]').forEach((el) => {
      if (el.dataset.nav === 'campaign' && this.screen !== 'campaign') {
        // A short dwell distinguishes intent from crossing the navigation.
        // A touch starts at pointerdown so the first unlock can share the load.
        let dwell: number | undefined;
        el.addEventListener('pointerenter', e => {
          if (e.pointerType === 'mouse') dwell = window.setTimeout(() => {
            if (el.isConnected && el.matches(':hover')) this.sound.prepareBattle(true);
          }, 125);
        });
        el.addEventListener('pointerleave', () => clearTimeout(dwell));
        el.addEventListener('focus', () => { if (el.matches(':focus-visible')) this.sound.prepareBattle(true); });
        el.addEventListener('pointerdown', e => {
          if (e.isPrimary && e.button === 0) this.sound.prepareBattle();
        }, { passive: true });
      }
      el.addEventListener('click', () => this.navigate(el.dataset.nav as ScreenId));
    });

    root.querySelectorAll<HTMLElement>('[data-open-modal]').forEach((el) => {
      el.addEventListener('click', () => {
        if (this.screen === 'battle' && this.skirmishEl?.classList.contains('has-cinema') && el.matches('.war-wing, .compact-wing')) return;
        this.openPanel(el.dataset.openModal as PanelKind);
      });
    });
  }

  private bindUiEvents(): void {
    if (this.rite) { this.rite.bind(this.uiLayer, this); return; }
    this.bindNavigation(this.uiLayer);
    if (this.screen === 'title') {
      const slot = document.getElementById('showpiece-slot');
      if (slot) bindShowpiece(slot, delta => { this.changeShowcase(delta); this.sound.playCardLift(); });
    }
    this.uiLayer.querySelectorAll<HTMLButtonElement>('[data-show]').forEach(el => el.onclick = () => {
      if (el.dataset.show === 'open') {
        const o = this.titleShowcaseList[this.titleShowcaseIdx];
        this.navigate(o.kind === 'deity' ? 'roster' : 'treasures', { focus: o.id });
      } else {
        this.changeShowcase(el.dataset.show === 'next' ? 1 : -1);
        this.sound.playCardLift();
      }
    });

    if (this.screen === 'packs' && this.packSession) this.packSession.bind(this);
    if (this.screen === 'battle' && this.battleResult) this.bindResult();
    if (this.book && ['roster', 'treasures', 'scrolls'].includes(this.screen)) this.book.bind(this.uiLayer, this);
    if (this.screen === 'campaign' && this.campaign) this.campaign.bind(this);

    // Battle Screen Controls (in-place toggle so active cinematic banners & HandFan drag state are NEVER wiped!)
    document.getElementById('btn-execute-arena')?.addEventListener('click', () => this.handleExecuteArena());
    document.getElementById('btn-toggle-auto')?.addEventListener('click', () => {
      this.setAutoPlay(!this.battleAutoPlay);
      this.syncControls();
      this.syncBattleHud();
    });
    document.getElementById('cycle-speed')?.addEventListener('click', () => {
      this.setBattleSpeed((this.settings.battleSpeed % 3 + 1) as 1 | 2 | 3);
    });
    this.uiLayer.querySelectorAll<HTMLButtonElement>('[data-battle-unit]').forEach(el => el.onclick = () => this.inspectBattle(el.dataset.battleUnit));
    if (this.screen === 'battle') this.syncControls();
    this.uiLayer.querySelectorAll<HTMLElement>('[data-set-speed]').forEach(el => {
      el.onclick = () => this.setBattleSpeed(Number(el.dataset.setSpeed) as 1 | 2 | 3);
    });
    document.getElementById('btn-retreat')?.addEventListener('click', () => this.openPanel('retreat'));
    document.getElementById('btn-retry-battle')?.addEventListener('click', () => {
      if (this.battleStage) this.startBattle(this.battleStage);
    });
    for (const id of ['btn-open-draw-pile', 'btn-open-exhaust-pile']) {
      document.getElementById(id)?.addEventListener('click', () => this.openPanel('piles'));
    }
  }

  public getPerfSnapshot(): PerfSnapshot {
    return this.gl.getPerfSnapshot();
  }

  /**
   * Controlled-variable Strategy Proof (DEV-only so simulateFullBattle tree-shakes in prod).
   */
  public runStrategyProof(): {
    placementProof: { badWinRate: number; goodWinRate: number; badAvgHp: number; goodAvgHp: number };
    cardStrategyProof: { noCardsWinRate: number; tacticalCardsWinRate: number; noCardsAvgHp: number; tacticalCardsAvgHp: number };
    resonanceProof: { noneWinRate: number; triWinRate: number; pureMartialWinRate: number };
  } {
    if (!import.meta.env.DEV || !this.battleMod) {
      throw new Error('runStrategyProof is only available in development builds after battle engine preload.');
    }
    const simulateFullBattle = this.battleMod.engine.simulateFullBattle;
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
