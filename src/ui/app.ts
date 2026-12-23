import { SoundEngine } from '../audio/soundEngine';
import { buildEndlessStage, CAMPAIGN_STAGES, CHAPTER_INFO } from '../data/campaign';
import { DEITIES, ELEMENT_INFO, FACTION_INFO, PLAYABLE_DEITY_IDS, RARITY_INFO, REALM_NAMES } from '../data/deities';
import { PACK_TIERS, type PullOutcome } from '../data/packs';
import {
  canCastSkill,
  computeSynergies,
  createBattleState,
  getShieldTotal,
  getSkillForUnit,
  getTurnOrderPreview,
  getValidTargets,
  pickAutoPlayerAction,
  previewSkillTargets,
  submitPlayerAction,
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
  levelUpDeity,
  starUpDeity,
  upgradeSkillDeity,
} from '../engine/progression';
import {
  claimBattleVictory,
  createFreshSave,
  deleteSlot,
  getActiveSlotIndex,
  listAllSlots,
  loadOrCreateSlot,
  loadSettings,
  openBoosterPack,
  persistSettings,
  saveSlot,
  setActiveSlotIndex,
  type ClaimedRewardSummary,
} from '../engine/saveManager';
import { FxSystem } from '../render/fxSystem';
import { GlEngine, type CardRenderItem, type PackRenderItem, type PerfSnapshot } from '../render/glEngine';
import type {
  BattleEvent,
  BattleState,
  FactionId,
  SaveSlotData,
  SettingsData,
  StageDef,
} from '../types';

type ScreenId = 'title' | 'packs' | 'roster' | 'campaign' | 'battle';

interface UnitVisualState {
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  roll: number;
  lift: number;
  hitFlash: number;
  dissolve: number;
  tiltX: number;
  tiltY: number;
  seed: number;
  ghosts: Array<{ x: number; y: number; roll: number; alpha: number }>;
  ghostHpPct: number;
}

interface PackSession {
  phase: 'idle' | 'ripping' | 'revealing' | 'summary';
  tierId: 'bronze' | 'epic' | 'primordial';
  ripProgress: number;
  dissolve: number;
  pulls: PullOutcome[];
  revealIdx: number;
  revealTimer: number;
  chargeStepPlayed: number;
  flipped: boolean;
  cardFlip: number;
  flipTarget: number;
  flipCrossedMid: boolean;
  cardScale: number;
  pointerDragging: boolean;
  dragStartX: number;
  snapshotPityEpic: number;
  snapshotPityLegend: number;
  snapshotRosterCount: number;
  snapshotTotalPulls: number;
  revealedNewCount: number;
  revealedCardCount: number;
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

const STATUS_SHORT: Record<string, string> = {
  shield: '盾',
  burn: '灼',
  shock: '电',
  stun: '晕',
  seal: '封',
  taunt: '嘲',
  atk_up: '攻+',
  atk_down: '攻-',
  def_down: '破甲',
  spd_up: '速+',
  spd_down: '缓',
  sword_mark: '剑印',
  weak_spot: '破绽',
  undying: '免死',
  thorns: '反伤',
};

export class MythborneApp {
  public gl!: GlEngine;
  public fx = new FxSystem();
  public sound!: SoundEngine;
  public settings!: SettingsData;
  public save!: SaveSlotData;

  private uiLayer!: HTMLElement;
  private fxTextLayer!: HTMLElement;
  private toastLayer!: HTMLElement;

  public screen: ScreenId = 'title';
  private modal: 'none' | 'settings' | 'slots' = 'none';
  private showPerfHud = false;

  // Pointer tracking for 3D card tilt (mouse + touch!)
  private pointerX = 640;
  private pointerY = 360;
  private pointerDown = false;
  private normPtrX = 0;
  private normPtrY = 0;

  // Title Screen live showcase state
  private titleHeroIds = ['sun_wukong', 'nezha', 'yang_jian', 'nuwa', 'pangu', 'tongtian', 'yuanshi', 'zhao_gongming'];
  private titleTimer = 0;
  private titleHeroIdx = 0;

  // Pack Altar state
  private packSession: PackSession = {
    phase: 'idle',
    tierId: 'primordial',
    ripProgress: 0,
    dissolve: 0,
    pulls: [],
    revealIdx: 0,
    revealTimer: 0,
    chargeStepPlayed: 0,
    flipped: false,
    cardFlip: Math.PI,
    flipTarget: Math.PI,
    flipCrossedMid: false,
    cardScale: 1,
    pointerDragging: false,
    dragStartX: 0,
    snapshotPityEpic: 0,
    snapshotPityLegend: 0,
    snapshotRosterCount: 0,
    snapshotTotalPulls: 0,
    revealedNewCount: 0,
    revealedCardCount: 0,
  };

  // Roster / 3D Inspect state
  private selectedDeityId = 'nezha';
  private rosterFilter: 'all' | FactionId = 'all';
  private inspectFlipped = false;
  private inspectFlipAngle = 0;
  private inspectPurePixelMode = false;
  private inspectTiltX = 0;
  private inspectTiltY = 0;

  // Campaign & Formation state
  private selectedChapter = 1;
  private selectedStageId = '1-1';
  private selectedFormSlot: number | null = null;
  private campaignMobileTab: 'stages' | 'formation' = 'stages';
  private draggedFormSlot: number | null = null;
  private draggedBenchId: string | null = null;
  private confirmResetSlot: number | null = null;

  // Battle Runtime & Choreographer state
  public battleState: BattleState | null = null;
  private battleStage: StageDef | null = null;
  private battleToken = '';
  private battleSelectedSkill: 'basic' | 'skill' | 'ultimate' = 'basic';
  private battleConfirmArmed: 'basic' | 'skill' | 'ultimate' | null = null;
  private battleAuto = false;
  private hoveredBattleUid: string | null = null;
  private inspectedBattleUid: string | null = null;
  private showBattleInfo = false;
  private battleVisuals = new Map<string, UnitVisualState>();
  private eventQueue: BattleEvent[] = [];
  private eventWait = 0;
  private floatStagger = 0;
  private lastFloatMs = 0;
  private activeUltBanner: { deityName: string; title: string; skillName: string; timer: number } | null = null;
  private battleResult: {
    winner: 'player' | 'enemy';
    rounds: number;
    reward?: ClaimedRewardSummary;
  } | null = null;

  // Frame loop
  private time = 0;
  private lastRaf = 0;
  private ambientTimer = 0;
  private hitstopTimer = 0;
  private coldStartMs = 0;
  private bootT0 = performance.now();

  public async init(): Promise<void> {
    this.settings = loadSettings();
    this.save = loadOrCreateSlot(getActiveSlotIndex());
    this.sound = new SoundEngine(this.settings);

    const canvas = document.getElementById('stage-canvas') as HTMLCanvasElement;
    this.uiLayer = document.getElementById('ui-layer')!;
    this.fxTextLayer = document.getElementById('fx-text-layer')!;
    this.toastLayer = document.getElementById('toast-layer')!;

    this.gl = new GlEngine(canvas, this.settings);
    this.fx.reducedMotion = this.settings.reducedMotion;

    this.bindGlobalEvents(canvas);
    this.renderUi();

    await this.gl.loadAllAssets();
    this.coldStartMs = Math.round(performance.now() - this.bootT0);
    this.renderUi();

    this.lastRaf = performance.now();
    requestAnimationFrame((now) => this.loop(now));
  }

  private bindGlobalEvents(canvas: HTMLCanvasElement): void {
    window.addEventListener('resize', () => {
      this.gl.resize();
      if (this.screen === 'battle') this.renderUi();
    });

    const unlockOnce = () => {
      this.sound.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });

    window.addEventListener('pointermove', (e) => {
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.normPtrX = (e.clientX / Math.max(1, this.gl.width)) * 2 - 1;
      this.normPtrY = (e.clientY / Math.max(1, this.gl.height)) * 2 - 1;

      if (this.screen === 'packs' && this.packSession.phase === 'idle' && this.packSession.pointerDragging) {
        const dx = Math.abs(e.clientX - this.packSession.dragStartX);
        const nextProg = Math.min(1, dx / 135);
        if (nextProg > this.packSession.ripProgress + 0.03) {
          const cx = this.gl.width * 0.5;
          const cy = this.gl.height * 0.44 - Math.min(200, this.gl.height * 0.28) * 0.46;
          const tierGlow: [number, number, number] =
            this.packSession.tierId === 'primordial'
              ? [1.0, 0.52, 0.36]
              : this.packSession.tierId === 'epic'
                ? [0.78, 0.52, 1.0]
                : [1.0, 0.86, 0.45];
          const tearX = cx - 80 + nextProg * 160;
          this.fx.spawnPackTearSparks(tearX, cy, nextProg, tierGlow);
          this.sound.playRipScratch(nextProg);
        }
        this.packSession.ripProgress = nextProg;
        if (this.packSession.ripProgress >= 0.72) {
          this.packSession.pointerDragging = false;
          this.triggerPackRip();
        }
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      this.pointerDown = true;
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.sound.unlock();

      if (this.screen === 'packs') {
        if (this.packSession.phase === 'idle') {
          const cx = this.gl.width * 0.5;
          const cy = this.gl.height * 0.45;
          if (Math.abs(e.clientX - cx) < 130 && Math.abs(e.clientY - cy) < 180) {
            this.packSession.pointerDragging = true;
            this.packSession.dragStartX = e.clientX;
            this.sound.play('pack_hum', 0.65);
          }
        } else if (this.packSession.phase === 'revealing') {
          this.advancePackReveal();
        }
      }
    });

    window.addEventListener('pointerup', () => {
      if (this.screen === 'packs' && this.packSession.pointerDragging) {
        this.packSession.pointerDragging = false;
        // Single crisp click on pack also rips it smoothly!
        if (this.packSession.ripProgress < 0.72) {
          this.triggerPackRip();
        }
      }
      this.pointerDown = false;
    });

    // Desktop keyboard shortcuts (1/2/3 skills, Space confirm/reveal, Esc cancel/close, A Auto, F Speed)
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (this.modal !== 'none') {
          this.modal = 'none';
          this.confirmResetSlot = null;
          this.renderUi();
        } else if (this.inspectedBattleUid || this.showBattleInfo || this.battleConfirmArmed) {
          this.inspectedBattleUid = null;
          this.showBattleInfo = false;
          this.battleConfirmArmed = null;
          this.renderUi();
        }
        return;
      }
      if (this.modal !== 'none') return;

      if (this.screen === 'packs') {
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          if (this.packSession.phase === 'idle') this.triggerPackRip();
          else if (this.packSession.phase === 'revealing') this.advancePackReveal();
        }
        return;
      }

      if (this.screen === 'battle' && this.battleState && !this.battleResult) {
        if (e.key === '1') this.selectBattleSkill('basic');
        else if (e.key === '2') this.selectBattleSkill('skill');
        else if (e.key === '3') this.selectBattleSkill('ultimate');
        else if (e.key === 'a' || e.key === 'A') {
          this.battleAuto = !this.battleAuto;
          this.sound.play('ui_select', 0.6);
          this.renderUi();
        } else if (e.key === 'f' || e.key === 'F') {
          this.settings.battleSpeed = this.settings.battleSpeed === 1 ? 2 : this.settings.battleSpeed === 2 ? 3 : 1;
          persistSettings(this.settings);
          this.renderUi();
        } else if (e.code === 'Space') {
          e.preventDefault();
          if (this.eventQueue.length > 0) {
            this.flushBattleEventsInstant();
          } else if (this.battleConfirmArmed) {
            this.selectBattleSkill(this.battleConfirmArmed);
          }
        }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.lastRaf = performance.now();
      }
    });
  }

  public showToast(msg: string): void {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    this.toastLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 2200);
  }

  public spawnFloatingText(x: number, y: number, text: string, kind: 'normal' | 'crit' | 'heal' | 'shield' | 'special' = 'normal'): void {
    const now = performance.now();
    if (now - this.lastFloatMs < 130) {
      this.floatStagger = (this.floatStagger + 1) % 4;
    } else {
      this.floatStagger = 0;
    }
    this.lastFloatMs = now;
    const el = document.createElement('div');
    el.className = `float-num ${kind}`;
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y - this.floatStagger * 18)}px`;
    el.textContent = text;
    this.fxTextLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 950);
  }

  public navigate(next: ScreenId): void {
    this.sound.unlock();
    this.sound.play('ui_tab', 0.7);
    this.screen = next;
    this.modal = 'none';
    this.sound.setBgmMood(next === 'battle' ? 'battle' : 'menu');
    if (next === 'packs' && this.packSession.phase !== 'revealing') {
      this.packSession.phase = 'idle';
      this.packSession.ripProgress = 0;
      this.packSession.dissolve = 0;
    }
    if (next !== 'battle') {
      this.activeUltBanner = null;
      this.battleResult = null;
      this.fx.clear();
    }
    this.renderUi();
  }

  // ==================== PACK OPENING FLOW ====================

  public selectPackTier(tierId: 'bronze' | 'epic' | 'primordial'): void {
    if (this.packSession.phase !== 'idle' && this.packSession.phase !== 'summary') return;
    this.sound.play('ui_select', 0.7);
    this.packSession.tierId = tierId;
    this.packSession.phase = 'idle';
    this.packSession.ripProgress = 0;
    this.packSession.dissolve = 0;
    this.renderUi();
  }

  public triggerPackRip(): void {
    if (this.packSession.phase !== 'idle') return;
    // Snapshot pre-open counters so top nav & pity bar NEVER spoil pack contents before cards flip!
    const prePityEpic = this.save.pityEpic;
    const prePityLegend = this.save.pityLegend;
    const preRosterCount = Object.keys(this.save.roster).length;
    const preTotalPulls = this.save.totalPulls;
    const res = openBoosterPack(this.save, this.packSession.tierId);
    if (!res.ok || !res.pulls) {
      this.sound.play('ui_error', 0.8);
      this.showToast(res.msg || '无法开启卡包');
      this.packSession.ripProgress = 0;
      return;
    }
    this.packSession.snapshotPityEpic = prePityEpic;
    this.packSession.snapshotPityLegend = prePityLegend;
    this.packSession.snapshotRosterCount = preRosterCount;
    this.packSession.snapshotTotalPulls = preTotalPulls;
    this.packSession.revealedNewCount = 0;
    this.packSession.revealedCardCount = 0;
    this.packSession.pulls = res.pulls;
    this.packSession.phase = 'ripping';
    this.packSession.ripProgress = Math.max(0.25, this.packSession.ripProgress);
    this.packSession.dissolve = 0;
    this.packSession.revealIdx = 0;
    this.sound.play('pack_explode', 0.85);
    this.fx.addShake(11);
    this.fx.addShockwave(this.gl.width * 0.5, this.gl.height * 0.44, 1.05);
    this.fx.spawnSparks(this.gl.width * 0.5, this.gl.height * 0.42, 48, [1.0, 0.88, 0.45, 1.0], 120, 420, true, 160);
    this.renderUi();
  }

  private autoSelectFreePackTier(): void {
    if ((this.save.freePacks[this.packSession.tierId] || 0) <= 0) {
      for (const tid of ['primordial', 'epic', 'bronze'] as const) {
        if ((this.save.freePacks[tid] || 0) > 0) {
          this.packSession.tierId = tid;
          break;
        }
      }
    }
  }

  private beginCardReveal(index: number): void {
    if (index >= this.packSession.pulls.length) {
      this.packSession.phase = 'summary';
      this.autoSelectFreePackTier();
      this.renderUi();
      return;
    }
    this.packSession.phase = 'revealing';
    this.packSession.revealIdx = index;
    this.packSession.revealTimer = 0;
    this.packSession.chargeStepPlayed = 0;
    this.packSession.flipped = false;
    this.packSession.flipCrossedMid = false;
    this.packSession.cardFlip = Math.PI;
    this.packSession.flipTarget = Math.PI;
    this.packSession.cardScale = 0.88;
    if (this.settings.fastReveal) {
      this.completeCurrentCardFlip(true);
    }
    this.renderUi();
  }

  private triggerFlipClimax(pull: PullOutcome): void {
    if (this.packSession.flipCrossedMid) return;
    this.packSession.flipCrossedMid = true;
    this.packSession.revealedCardCount += 1;
    if (pull.isNew) this.packSession.revealedNewCount += 1;
    this.packSession.cardScale = 1.09;

    const rar = pull.rarity;
    const cx = this.gl.width * 0.5;
    const cy = this.gl.height * 0.44;
    const col = hexToRgb01(RARITY_INFO[rar].glowHex);
    const revealSfxTable = ['reveal_0', 'reveal_1', 'reveal_2', 'reveal_3', 'reveal_4'] as const;
    const sfxKey = revealSfxTable[Math.max(0, Math.min(4, rar))];
    this.sound.play(sfxKey, 0.9);
    if (rar >= 3) {
      this.sound.playWarDrum(0.55);
      this.hitstopTimer = this.settings.reducedMotion ? 0 : 0.075 + rar * 0.018;
      this.fx.addShockwave(cx, cy, 0.82 + rar * 0.14);
      this.fx.addRadialBlur(cx, cy, 0.58);
      this.fx.addFlash(0.32, col);
    }
    this.fx.addShake(4 + rar * 3.2);
    this.fx.spawnRing(cx, cy, 30, 175 + rar * 45, [col[0], col[1], col[2], 0.95], 0.58, 8 + rar * 2, rar >= 3, true);
    this.fx.spawnSparks(cx, cy, 18 + rar * 18, [col[0], col[1], col[2], 1.0], 90, 360 + rar * 40, true, 120);
    this.renderUi();
  }

  private completeCurrentCardFlip(instant = false): void {
    const pull = this.packSession.pulls[this.packSession.revealIdx];
    if (!pull || this.packSession.flipped) return;
    this.packSession.flipped = true;
    this.packSession.flipTarget = 0;
    this.sound.play('ui_swoosh', 0.72);
    if (instant || this.settings.reducedMotion) {
      this.packSession.cardFlip = 0;
      this.triggerFlipClimax(pull);
    }
  }

  public advancePackReveal(): void {
    if (this.packSession.phase !== 'revealing') return;
    if (!this.packSession.flipped) {
      this.completeCurrentCardFlip(false);
    } else if (!this.packSession.flipCrossedMid) {
      const pull = this.packSession.pulls[this.packSession.revealIdx];
      this.packSession.cardFlip = 0;
      if (pull) this.triggerFlipClimax(pull);
    } else {
      this.sound.play('ui_select', 0.65);
      this.beginCardReveal(this.packSession.revealIdx + 1);
    }
  }

  public skipPackReveals(): void {
    if (this.packSession.phase === 'ripping' || this.packSession.phase === 'revealing') {
      this.packSession.phase = 'summary';
      this.autoSelectFreePackTier();
      this.sound.play('reveal_3', 0.75);
      this.renderUi();
    }
  }

  // ==================== BATTLE ORCHESTRATION ====================

  public startBattle(stage: StageDef, customSeed?: number): void {
    const deployedCount = this.save.formation.filter((id) => id && this.save.roster[id]).length;
    if (deployedCount === 0) {
      this.showToast('请先在阵型中编入至少 1 名神将！');
      return;
    }
    this.sound.unlock();
    this.sound.playWarDrum(0.55);
    const hasBoss = stage.enemies.some((e) => e.isBoss);
    this.sound.setBgmMood(hasBoss ? 'boss' : 'battle');

    this.battleStage = stage;
    this.battleToken = `bt_${stage.id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.save.totalBattles += 1;
    saveSlot(this.save);

    const seed = customSeed ?? Math.floor(Date.now() % 100000);
    const { state, events } = createBattleState(stage, this.save.formation, this.save.roster, seed);
    this.battleState = state;
    this.battleResult = null;
    this.battleSelectedSkill = 'basic';
    this.battleConfirmArmed = null;
    this.hoveredBattleUid = null;
    this.inspectedBattleUid = null;
    this.showBattleInfo = false;
    this.activeUltBanner = null;
    this.fx.clear();

    // Initialize visual transforms for every unit
    this.battleVisuals.clear();
    for (const u of state.units) {
      const pos = this.getBattleSlotPos(u.team, u.slot);
      this.battleVisuals.set(u.uid, {
        x: pos.x,
        y: pos.y,
        offsetX: 0,
        offsetY: 0,
        roll: 0,
        lift: 0,
        hitFlash: 0,
        dissolve: 0,
        tiltX: 0,
        tiltY: 0,
        seed: Math.random() * 40,
        ghosts: [],
        ghostHpPct: 100,
      });
    }

    this.eventQueue = [...events];
    this.eventWait = 0.25;
    this.screen = 'battle';
    this.modal = 'none';
    this.renderUi();
  }

  private getBattleSafeMargins(): { topSafe: number; botSafe: number } {
    const narrow = this.gl.width < 900;
    const hasBoss = Boolean(this.battleState?.units.some((u) => u.alive && u.team === 'enemy' && u.isBoss));
    const hasTelegraph = Boolean(this.battleState?.units.some((u) => u.alive && u.team === 'enemy' && Boolean(u.telegraph)));
    const topSafe = (narrow ? 88 : 56) + (hasBoss ? 34 : 0);
    const botSafe = (narrow ? 128 : 96) + (hasTelegraph ? 26 : 0);
    return { topSafe, botSafe };
  }

  private getBattleCardSize(): { w: number; h: number } {
    const narrow = this.gl.width < 900;
    const { topSafe, botSafe } = this.getBattleSafeMargins();
    const playH = Math.max(260, this.gl.height - topSafe - botSafe);
    // Guarantee all 4 rows + Boss Top Strip + Telegraph Bottom Strip NEVER overlap!
    const maxHByRows = Math.floor(playH * 0.204);
    const maxWByCols = Math.floor((this.gl.width - (narrow ? 28 : 120)) / (narrow ? 3.5 : 4.5));
    const h = Math.max(74, Math.min(130, maxHByRows, Math.round(maxWByCols * 1.26)));
    const w = Math.round(h / 1.26);
    return { w, h };
  }

  private getBattleSlotPos(team: 'player' | 'enemy', slot: number): { x: number; y: number } {
    const col = slot % 3; // 0, 1, 2
    const row = slot < 3 ? 0 : 1;
    const w = this.gl.width;
    const h = this.gl.height;
    const narrow = w < 900;
    const spacingX = narrow ? Math.min(w * 0.31, 126) : Math.min(w * 0.21, 218);
    const cx = w * 0.5 + (col - 1) * spacingX;

    const { topSafe, botSafe } = this.getBattleSafeMargins();
    const playH = Math.max(260, h - topSafe - botSafe);

    // 4 well-separated horizontal bands with clear space above Enemy Back Row & around Center Bagua Duel Line!
    let yNorm: number;
    if (team === 'enemy') {
      yNorm = row === 0 ? 0.135 : 0.375;
    } else {
      yNorm = row === 0 ? 0.645 : 0.88;
    }
    return { x: cx, y: topSafe + playH * yNorm };
  }

  public selectBattleSkill(kind: 'basic' | 'skill' | 'ultimate'): void {
    if (!this.battleState || !this.battleState.activeUid || this.eventQueue.length > 0) return;
    const actor = this.battleState.units.find((u) => u.uid === this.battleState!.activeUid);
    if (!actor || !canCastSkill(actor, kind)) {
      this.sound.play('ui_error', 0.7);
      return;
    }
    this.sound.play('ui_select', 0.7);

    const sk = getSkillForUnit(actor, kind);
    const isAutoTarget =
      sk.target === 'self' ||
      sk.target === 'all_allies' ||
      sk.target === 'all_enemies' ||
      sk.target === 'random_enemies' ||
      sk.target === 'lowest_ally';

    if (isAutoTarget) {
      // Safe 2-click confirmation: 1st click previews affected targets & full description; 2nd click (or clicking highlighted target) casts!
      if (this.battleConfirmArmed === kind && this.battleSelectedSkill === kind) {
        const valid = getValidTargets(this.battleState, actor, sk);
        if (valid.length > 0) {
          this.executePlayerBattleMove(kind, valid[0].uid);
          return;
        }
      }
      this.battleSelectedSkill = kind;
      this.battleConfirmArmed = kind;
      this.renderUi();
      return;
    }

    this.battleSelectedSkill = kind;
    this.battleConfirmArmed = null;
    this.renderUi();
  }

  public clickBattleUnit(uid: string): void {
    if (!this.battleState || !this.battleState.activeUid || this.eventQueue.length > 0) return;
    const actor = this.battleState.units.find((u) => u.uid === this.battleState!.activeUid);
    if (!actor) return;
    const sk = getSkillForUnit(actor, this.battleSelectedSkill);
    const valid = getValidTargets(this.battleState, actor, sk);
    if (valid.some((v) => v.uid === uid)) {
      this.executePlayerBattleMove(this.battleSelectedSkill, uid);
    } else if (this.battleConfirmArmed && valid.length > 0) {
      // Clicking any target when AoE/all_allies is armed confirms cleanly!
      this.executePlayerBattleMove(this.battleConfirmArmed, valid[0].uid);
    } else {
      this.sound.play('ui_error', 0.6);
      this.showToast('前排存护或嘲讽生效，请选择高亮合法目标！');
    }
  }

  private executePlayerBattleMove(kind: 'basic' | 'skill' | 'ultimate', targetUid: string): void {
    if (!this.battleState) return;
    const newEvents = submitPlayerAction(this.battleState, kind, targetUid);
    this.battleSelectedSkill = 'basic';
    this.battleConfirmArmed = null;
    this.hoveredBattleUid = null;
    this.eventQueue.push(...newEvents);
    this.eventWait = 0.04;
    this.renderUi();
  }

  public flushBattleEventsInstant(): void {
    // Guarantees animation skip NEVER breaks state or skips rewards!
    while (this.eventQueue.length > 0) {
      const ev = this.eventQueue.shift()!;
      this.processBattleEvent(ev, true);
    }
    this.activeUltBanner = null;
    this.eventWait = 0;
    this.renderUi();
  }

  private processBattleEvent(ev: BattleEvent, instant = false): number {
    if (!this.battleState) return 0;

    switch (ev.type) {
      case 'round_start':
        return 0.12;

      case 'turn_start': {
        const u = this.battleState.units.find((x) => x.uid === ev.uid);
        if (u && u.team === 'player' && !instant) {
          this.sound.play('your_turn', 0.45);
        }
        return 0.06;
      }

      case 'telegraph_set': {
        const u = this.battleState.units.find((x) => x.uid === ev.uid);
        const vis = this.battleVisuals.get(ev.uid);
        if (vis && !instant) {
          this.fx.spawnRing(vis.x, vis.y, 20, 120, [1.0, 0.25, 0.2, 0.95], 0.55, 8, true, true);
          this.sound.playWarDrum(0.45);
        }
        if (u && !instant) {
          this.showToast(`⚠ ${DEITIES[u.deityId].name} 正在蓄力【${ev.telegraph.skillName}】！`);
        }
        return 0.25;
      }

      case 'telegraph_broken': {
        const vis = this.battleVisuals.get(ev.uid);
        if (vis && !instant) {
          this.spawnFloatingText(vis.x, vis.y - 42, ev.reason, 'special');
          this.fx.addShockwave(vis.x, vis.y, 0.75);
          this.fx.spawnSparks(vis.x, vis.y, 24, [1.0, 0.9, 0.4, 1.0]);
          this.sound.play('skill_thunder', 0.8);
        }
        return 0.22;
      }

      case 'stunned': {
        const vis = this.battleVisuals.get(ev.uid);
        if (vis && !instant) this.spawnFloatingText(vis.x, vis.y - 34, '束缚跳过!', 'special');
        return 0.22;
      }

      case 'cast': {
        const cVis = this.battleVisuals.get(ev.casterUid);
        const tPositions = ev.targetUids
          .map((id) => this.battleVisuals.get(id))
          .filter((v): v is UnitVisualState => Boolean(v));
        const isUlt = ev.skillKind === 'ultimate';
        const def = DEITIES[ev.deityId];

        if (cVis && !instant) {
          // Physical attack lunge + high-speed afterimage ghosts!
          const primary = tPositions[0];
          if (primary && primary !== cVis) {
            const dx = primary.x - cVis.x;
            const dy = primary.y - cVis.y;
            const ln = Math.max(1, Math.hypot(dx, dy));
            const lungeDist = isUlt ? 58 : 36;
            const stepX = (dx / ln) * lungeDist;
            const stepY = (dy / ln) * lungeDist;
            // Spawn 3 crisp afterimage ghosts along the dash trail for ults & agile deities!
            const isAgile =
              isUlt ||
              ev.deityId === 'sun_wukong' ||
              ev.deityId === 'nezha' ||
              ev.deityId === 'yang_jian' ||
              ev.deityId === 'leizhenzi';
            if (isAgile && !this.settings.reducedMotion) {
              cVis.ghosts.push(
                { x: cVis.x, y: cVis.y, roll: 0, alpha: 0.44 },
                { x: cVis.x + stepX * 0.4, y: cVis.y + stepY * 0.4, roll: (dx > 0 ? 1 : -1) * 0.06, alpha: 0.34 },
                { x: cVis.x + stepX * 0.72, y: cVis.y + stepY * 0.72, roll: (dx > 0 ? 1 : -1) * 0.11, alpha: 0.24 },
              );
            }
            cVis.offsetX = stepX;
            cVis.offsetY = stepY;
            cVis.roll = (dx > 0 ? 1 : -1) * (isUlt ? 0.15 : 0.09);
            cVis.lift = isUlt ? 1.45 : 0.8;
          } else {
            cVis.lift = 1.25;
          }

          // Context-matched elemental Audio cue (SoundEngine handles WarDrum vs serene Guzheng for heal Ults!)
          if (ev.skillKind === 'basic') {
            this.sound.play('atk_swing', 0.68);
          } else {
            this.sound.playSkillSfx(ev.vfx, isUlt);
          }

          if (isUlt && !this.settings.skipUltCutscene) {
            this.activeUltBanner = {
              deityName: def.name,
              title: def.title,
              skillName: ev.skillName,
              timer: 0.78,
            };
          }

          this.fx.playSignatureVfx(
            ev.vfx,
            { x: cVis.x, y: cVis.y },
            tPositions.map((p) => ({ x: p.x, y: p.y })),
            isUlt,
          );
          if (isUlt && !this.settings.reducedMotion) {
            this.hitstopTimer = 0.06;
          }
        }
        return isUlt ? (this.settings.skipUltCutscene ? 0.25 : 0.62) : 0.28;
      }

      case 'damage': {
        const vis = this.battleVisuals.get(ev.targetUid);
        if (vis && !instant) {
          vis.hitFlash = 1.0;
          vis.offsetY += vis.y < this.gl.height * 0.5 ? -16 : 16;
          vis.roll = (Math.random() > 0.5 ? 1 : -1) * (ev.crit ? 0.18 : 0.09);
          this.sound.play(ev.crit ? 'hit_heavy' : 'atk_impact', ev.crit ? 0.85 : 0.6);
          const tag = ev.isTrue ? '真伤 ' : ev.elementMod === 'advantage' ? '克制 ' : '';
          const txt = ev.amount > 0 ? `${tag}-${ev.amount}${ev.crit ? '!' : ''}` : `格挡(${ev.shieldAbsorbed})`;
          this.spawnFloatingText(
            vis.x + (Math.random() - 0.5) * 28,
            vis.y - 20,
            txt,
            ev.amount <= 0 ? 'shield' : ev.crit ? 'crit' : 'normal',
          );
        }
        return 0.08;
      }

      case 'heal': {
        const vis = this.battleVisuals.get(ev.targetUid);
        if (vis && !instant && ev.amount > 0) {
          this.spawnFloatingText(vis.x, vis.y - 16, `+${ev.amount}`, 'heal');
        }
        return 0.05;
      }

      case 'shield': {
        const vis = this.battleVisuals.get(ev.targetUid);
        if (vis && !instant && ev.amount > 0) {
          this.spawnFloatingText(vis.x, vis.y - 30, `护盾+${ev.amount}`, 'shield');
          this.sound.play('skill_shield', 0.55);
        }
        return 0.05;
      }

      case 'death_intercept': {
        const vis = this.battleVisuals.get(ev.targetUid);
        if (vis && !instant) {
          this.spawnFloatingText(vis.x, vis.y - 38, `${ev.label} +${ev.healAmount}`, 'special');
          this.fx.spawnRing(vis.x, vis.y, 14, 130, [1.0, 0.88, 0.4, 1.0], 0.55, 8, true, true);
          this.fx.addShockwave(vis.x, vis.y, 0.85);
          this.sound.play('reveal_4', 0.85);
        }
        return 0.3;
      }

      case 'death': {
        const vis = this.battleVisuals.get(ev.targetUid);
        if (vis) {
          vis.dissolve = instant ? 1.0 : 0.02;
          if (!instant) {
            this.fx.spawnSparks(vis.x, vis.y, 22, [1.0, 0.65, 0.35, 1.0], 70, 260, true, 120);
            this.sound.play('skill_void', 0.65);
          }
        }
        return 0.18;
      }

      case 'battle_end': {
        let reward: ClaimedRewardSummary | undefined;
        if (ev.winner === 'player' && this.battleStage) {
          reward = claimBattleVictory(this.save, this.battleStage, this.battleToken);
          this.sound.play('reveal_4', 0.9);
          this.fx.spawnSparks(this.gl.width * 0.5, this.gl.height * 0.4, 65, [1.0, 0.88, 0.42, 1.0], 110, 420, true, 120);
        } else {
          this.sound.play('skill_void', 0.8);
        }
        this.battleResult = { winner: ev.winner, rounds: ev.rounds, reward };
        this.renderUi();
        return 0.2;
      }

      default:
        return 0.02;
    }
  }

  // ==================== MAIN ANIMATION & RENDER LOOP ====================

  private loop(now: number): void {
    const rawDtMs = now - this.lastRaf;
    this.lastRaf = now;
    this.gl.recordFrameMs(rawDtMs);

    const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
    this.time += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    } else {
      this.updateSimulation(dt);
    }

    this.renderFrame();
    requestAnimationFrame((t) => this.loop(t));
  }

  private updateSimulation(dt: number): void {
    this.fx.update(dt);

    // Ambient atmosphere motes
    this.ambientTimer += dt;
    const motePeriod = this.gl.qualityTier === 'low' ? 0.35 : 0.12;
    if (this.ambientTimer >= motePeriod) {
      this.ambientTimer = 0;
      const sceneKey = this.screen === 'battle' && this.battleStage ? this.battleStage.scene : 'heaven_gate';
      this.fx.spawnAmbientMote(this.gl.width, this.gl.height, sceneKey);
    }

    // Screen-specific updates
    if (this.screen === 'title') {
      this.titleTimer += dt;
      if (this.titleTimer >= 5.2) {
        this.titleTimer = 0;
        this.titleHeroIdx = (this.titleHeroIdx + 1) % this.titleHeroIds.length;
        const heroId = this.titleHeroIds[this.titleHeroIdx];
        const heroDef = DEITIES[heroId];
        const col = hexToRgb01(RARITY_INFO[heroDef.rarity].glowHex);
        const rx = this.gl.width < 900 ? this.gl.width * 0.5 : this.gl.width * 0.72;
        const ry = this.gl.width < 900 ? this.gl.height * 0.75 : this.gl.height * 0.48;
        this.fx.spawnRing(rx, ry, 20, 210, [col[0], col[1], col[2], 0.65], 0.7, 7, true, true);
        // Keep Title showcase caption synced in-place!
        const hintEl = this.uiLayer.querySelector('.title-showcase-hint');
        if (hintEl) {
          hintEl.innerHTML = `✨ 实时 3D 材质展台：<b>${heroDef.name} · ${heroDef.title}</b>（移动鼠标/手指倾斜欣赏金属与符文反光）`;
        }
      }
    } else if (this.screen === 'packs') {
      const ps = this.packSession;
      if (ps.phase === 'ripping') {
        ps.ripProgress = Math.min(1, ps.ripProgress + dt * 2.2);
        if (ps.ripProgress >= 1) {
          ps.dissolve += dt * 2.4;
          if (ps.dissolve >= 1) {
            this.beginCardReveal(0);
          }
        }
      } else if (ps.phase === 'revealing') {
        ps.revealTimer += dt;
        const pull = ps.pulls[ps.revealIdx];
        if (pull && !ps.flipped) {
          const chargeDur = 0.26 + pull.rarity * 0.16;
          const pulses = Math.max(1, pull.rarity);
          const curStep = Math.floor((ps.revealTimer / chargeDur) * pulses);
          if (curStep > ps.chargeStepPlayed && curStep <= pulses) {
            ps.chargeStepPlayed = curStep;
            this.sound.playRevealChargeStep(curStep, pull.rarity);
            const col = hexToRgb01(RARITY_INFO[pull.rarity].glowHex);
            this.fx.spawnSparks(this.gl.width * 0.5, this.gl.height * 0.44, 8 + pull.rarity * 4, [col[0], col[1], col[2], 1.0], 70, 220, true, 60);
          }
          if (ps.revealTimer >= chargeDur) {
            this.completeCurrentCardFlip(false);
          }
        } else if (pull && ps.flipped) {
          // Smooth physical 3D spin through Math.PI -> 0 with climax burst as it crosses edge-on!
          const prevFlip = ps.cardFlip;
          ps.cardFlip = Math.max(0, ps.cardFlip - dt * 11.5);
          if (!ps.flipCrossedMid && prevFlip >= Math.PI * 0.5 && ps.cardFlip <= Math.PI * 0.5) {
            this.triggerFlipClimax(pull);
          } else if (!ps.flipCrossedMid && ps.cardFlip <= 0.01) {
            this.triggerFlipClimax(pull);
          }
          ps.cardScale += (1.0 - ps.cardScale) * Math.min(1, dt * 10);
        }
      }
    } else if (this.screen === 'roster') {
      const targetFlip = this.inspectFlipped ? Math.PI : 0;
      this.inspectFlipAngle += (targetFlip - this.inspectFlipAngle) * Math.min(1, dt * 12);
    } else if (this.screen === 'battle' && this.battleState) {
      if (this.activeUltBanner) {
        this.activeUltBanner.timer -= dt * this.settings.battleSpeed;
        if (this.activeUltBanner.timer <= 0) {
          this.activeUltBanner = null;
          this.renderUi();
        }
      }

      // Smooth spring return of all unit combat cards + afterimage ghost decay + trailing HP ghost bar
      for (const u of this.battleState.units) {
        const vis = this.battleVisuals.get(u.uid);
        if (!vis) continue;
        const base = this.getBattleSlotPos(u.team, u.slot);
        vis.x = base.x;
        vis.y = base.y;
        vis.offsetX *= Math.pow(0.001, dt);
        vis.offsetY *= Math.pow(0.001, dt);
        vis.roll *= Math.pow(0.001, dt);
        vis.lift *= Math.pow(0.004, dt);
        vis.hitFlash = Math.max(0, vis.hitFlash - dt * 3.8);
        const curPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
        if (vis.ghostHpPct > curPct) {
          vis.ghostHpPct = Math.max(curPct, vis.ghostHpPct - dt * 36);
        } else {
          vis.ghostHpPct = curPct;
        }
        if (vis.ghosts.length > 0) {
          for (const g of vis.ghosts) g.alpha -= dt * 1.9;
          vis.ghosts = vis.ghosts.filter((g) => g.alpha > 0.02);
        }
        if (!u.alive && vis.dissolve < 1.0) {
          vis.dissolve = Math.min(1.0, vis.dissolve + dt * 1.9);
        }
      }

      // Drain BattleEvent choreography timeline at battleSpeed!
      // Selective DOM rebuild: NEVER tear down full battle innerHTML on rapid damage/heal/shield/rage ticks!
      if (this.eventQueue.length > 0) {
        this.eventWait -= dt * this.settings.battleSpeed;
        let safety = 0;
        let needsFullUi = false;
        while (this.eventWait <= 0 && this.eventQueue.length > 0 && safety++ < 12) {
          const ev = this.eventQueue.shift()!;
          this.eventWait += this.processBattleEvent(ev, false);
          if (
            ev.type === 'turn_start' ||
            ev.type === 'cast' ||
            ev.type === 'telegraph_set' ||
            ev.type === 'telegraph_broken' ||
            ev.type === 'status' ||
            ev.type === 'death' ||
            ev.type === 'death_intercept' ||
            ev.type === 'battle_end'
          ) {
            needsFullUi = true;
          }
        }
        if (needsFullUi || this.eventQueue.length === 0) {
          this.renderUi();
        }
      } else if (this.battleAuto && this.battleState.phase === 'awaiting_input' && this.battleState.activeUid && !this.battleResult) {
        this.eventWait -= dt * this.settings.battleSpeed;
        if (this.eventWait <= 0) {
          const act = pickAutoPlayerAction(this.battleState, 'naive');
          if (act.targetUid) {
            this.executePlayerBattleMove(act.skillKind, act.targetUid);
          }
        }
      }
    }
  }

  private renderFrame(): void {
    if (!this.gl.isReady()) return;

    this.gl.beginScenePass();
    const w = this.gl.width;
    const h = this.gl.height;
    const showcasePlates: Array<{ x: number; y: number; name: string; sub: string; color: string }> = [];

    // 1. Background Pass (Mythic Backdrop OR Multi-Layer Parallax Battlefield)
    if (this.screen === 'battle' && this.battleStage) {
      this.gl.drawParallaxBattlefield(
        this.battleStage.scene,
        this.time,
        this.fx.shakeX,
        this.fx.shakeY,
        this.normPtrX,
        this.normPtrY,
      );
    } else if (this.screen === 'packs') {
      const col = this.packSession.tierId === 'primordial' ? ([0.95, 0.55, 0.32] as [number, number, number]) : this.packSession.tierId === 'epic' ? ([0.72, 0.45, 1.0] as [number, number, number]) : ([0.95, 0.78, 0.45] as [number, number, number]);
      this.gl.drawBackdrop(this.time, [0.5, 0.42], [0.04, 0.05, 0.11], [0.09, 0.12, 0.24], [0.18, 0.2, 0.38], col, 1.15, [this.normPtrX * 0.6, this.normPtrY * 0.6]);
    } else {
      const glowPos: [number, number] =
        this.screen === 'title' ? (w < 900 ? [0.5, 0.69] : [0.72, 0.48]) : [0.52, 0.48];
      this.gl.drawBackdrop(this.time, glowPos, [0.04, 0.06, 0.12], [0.09, 0.14, 0.26], [0.18, 0.26, 0.42], [1.0, 0.78, 0.42], 0.95, [this.normPtrX * 0.7, this.normPtrY * 0.7]);
    }

    // 2. Ground Lights Pass (under cards!)
    this.gl.beginFxBatch();
    this.fx.submitGroundLights(this.gl);
    if (this.screen === 'title' || this.screen === 'packs' || this.screen === 'roster') {
      const lx =
        this.screen === 'title'
          ? w < 900
            ? w * 0.5
            : w * 0.72
          : this.screen === 'roster'
            ? this.getInspectCardCenter().x
            : w * 0.5;
      const ly =
        this.screen === 'title'
          ? w < 900
            ? h * 0.69
            : h * 0.48
          : this.screen === 'roster'
            ? this.getInspectCardCenter().y
            : this.packSession.phase === 'summary'
              ? h * 0.34
              : h * 0.44;
      this.gl.pushFxQuad(lx, ly, 460, 460, [1.0, 0.82, 0.42, 0.22], 0, 1, 0, 5, true);
    }
    this.gl.flushFxBatch(this.time, true);

    // 3. Live 3D Cards & Foil Packs Pass!
    const cardsToDraw: CardRenderItem[] = [];
    const packsToDraw: PackRenderItem[] = [];

    if (this.screen === 'title') {
      const heroId = this.titleHeroIds[this.titleHeroIdx];
      const def = DEITIES[heroId];
      const cx = w < 900 ? w * 0.5 : w * 0.72;
      const cy = w < 900 ? h * 0.69 : h * 0.48;
      const cw = w < 900 ? 152 : Math.min(268, h * 0.36);
      const ch = Math.round(cw * 1.26);
      const dx = (this.pointerX - cx) / Math.max(120, cw);
      const dy = (this.pointerY - cy) / Math.max(140, ch);
      const over = Math.abs(dx) < 1.1 && Math.abs(dy) < 1.1;
      const cardY = cy + Math.sin(this.time * 1.4) * 8;
      cardsToDraw.push({
        id: heroId,
        artId: def.artId,
        x: cx,
        y: cardY,
        w: cw,
        h: ch,
        rarity: def.rarity,
        tiltX: over ? Math.max(-0.42, Math.min(0.42, dx * 0.38)) : Math.sin(this.time * 0.9) * 0.24,
        tiltY: over ? Math.max(-0.36, Math.min(0.36, -dy * 0.34)) : Math.cos(this.time * 0.7) * 0.12,
        flip: 0,
        roll: Math.sin(this.time * 0.65) * 0.03,
        lift: over ? 0.65 : 0.15,
        hover: over ? 1.0 : 0.4,
        seed: 7.3,
        hitFlash: 0,
        activeGlow: 0.35,
        telegraph: 0,
        dim: 0,
        dissolve: 0,
        frameColor: hexToRgb01(RARITY_INFO[def.rarity].color),
        elemColor: hexToRgb01(ELEMENT_INFO[def.element].color),
      });
      showcasePlates.push({
        x: cx,
        y: cardY + ch * 0.5 + 6,
        name: def.name,
        sub: `${RARITY_INFO[def.rarity].name} · ${ELEMENT_INFO[def.element].name}`,
        color: RARITY_INFO[def.rarity].color,
      });
    } else if (this.screen === 'packs') {
      const ps = this.packSession;
      const cx = w * 0.5;
      const cy = ps.phase === 'summary' ? h * (w < 900 ? 0.32 : 0.34) : h * 0.43;
      if (ps.phase === 'idle' || ps.phase === 'ripping') {
        const tierMap = { bronze: 0, epic: 1, primordial: 2 };
        const keyMap = { bronze: 'pack_bronze', epic: 'pack_epic', primordial: 'pack_primordial' } as const;
        const glowMap: Record<string, [number, number, number]> = {
          bronze: [1.0, 0.84, 0.45],
          epic: [0.78, 0.52, 1.0],
          primordial: [1.0, 0.48, 0.38],
        };
        const pw = Math.min(200, h * 0.28);
        const ph = Math.round(pw * 1.44);
        const dx = Math.max(-1, Math.min(1, (this.pointerX - cx) / 140));
        const dy = Math.max(-1, Math.min(1, (this.pointerY - cy) / 170));
        const jitter = ps.phase === 'ripping' ? (Math.random() - 0.5) * 8 : 0;
        packsToDraw.push({
          tierKey: keyMap[ps.tierId],
          tierNum: tierMap[ps.tierId],
          x: cx + jitter,
          y: cy + Math.sin(this.time * 2.0) * 6,
          w: pw,
          h: ph,
          tiltX: dx * 0.34,
          tiltY: -dy * 0.28,
          roll: ps.ripProgress * 0.08 * Math.sin(this.time * 22),
          lift: ps.pointerDragging ? 0.8 : 0.2,
          rip: ps.ripProgress,
          dissolve: ps.dissolve,
          glowCol: glowMap[ps.tierId],
        });
      } else if (ps.phase === 'revealing') {
        const pull = ps.pulls[ps.revealIdx];
        if (pull) {
          const def = DEITIES[pull.deityId];
          const cw = Math.min(256, h * 0.35) * ps.cardScale;
          const ch = Math.round(cw * 1.26);
          const dx = Math.max(-1, Math.min(1, (this.pointerX - cx) / (cw * 0.65)));
          const dy = Math.max(-1, Math.min(1, (this.pointerY - cy) / (ch * 0.65)));
          const chargeJit = !ps.flipped ? (Math.random() - 0.5) * (2 + pull.rarity * 2.2) : 0;
          const cardY = cy + (!ps.flipped ? -Math.min(18, ps.revealTimer * 24) : Math.sin(this.time * 1.6) * 5);
          cardsToDraw.push({
            id: def.id,
            artId: def.artId,
            x: cx + chargeJit,
            y: cardY,
            w: cw,
            h: ch,
            rarity: def.rarity,
            tiltX: ps.flipped ? dx * 0.44 : Math.sin(this.time * 5) * 0.14,
            tiltY: ps.flipped ? -dy * 0.38 : 0.08,
            flip: ps.cardFlip,
            roll: 0,
            lift: ps.flipped ? 0.6 : 0.3,
            hover: ps.flipped ? 1.0 : 0.2,
            seed: ps.revealIdx * 9.7 + 1.4,
            hitFlash: !ps.flipped ? Math.min(0.45, ps.revealTimer * 0.45) : 0,
            activeGlow: pull.rarity >= 3 ? 0.85 : 0.35,
            telegraph: 0,
            dim: 0,
            dissolve: 0,
            frameColor: hexToRgb01(RARITY_INFO[def.rarity].color),
            elemColor: hexToRgb01(ELEMENT_INFO[def.element].color),
          });
          if (ps.flipCrossedMid && ps.cardFlip < 0.7) {
            showcasePlates.push({
              x: cx,
              y: cardY + ch * 0.5 + 6,
              name: def.name,
              sub: `${RARITY_INFO[def.rarity].name} · ${def.title}`,
              color: RARITY_INFO[def.rarity].color,
            });
          }
        }
      } else if (ps.phase === 'summary') {
        const n = ps.pulls.length;
        const cw = Math.min(156, (w - 60) / Math.max(3, n + 0.5));
        const ch = Math.round(cw * 1.26);
        const gap = Math.min(cw + 16, (w - 40) / Math.max(1, n));
        ps.pulls.forEach((p, idx) => {
          const def = DEITIES[p.deityId];
          const x = cx + (idx - (n - 1) * 0.5) * gap;
          const y = cy;
          const dx = (this.pointerX - x) / Math.max(80, cw * 0.6);
          const dy = (this.pointerY - y) / Math.max(90, ch * 0.6);
          const over = Math.abs(dx) < 1 && Math.abs(dy) < 1;
          const cardY = y + (over ? -10 : 0);
          cardsToDraw.push({
            id: `${def.id}_${idx}`,
            artId: def.artId,
            x,
            y: cardY,
            w: cw,
            h: ch,
            rarity: def.rarity,
            tiltX: over ? dx * 0.42 : Math.sin(this.time * 1.2 + idx) * 0.14,
            tiltY: over ? -dy * 0.36 : Math.cos(this.time * 1.1 + idx) * 0.08,
            flip: 0,
            roll: 0,
            lift: over ? 0.85 : 0.0,
            hover: over ? 1.0 : 0.25,
            seed: idx * 7.1 + 2.2,
            hitFlash: 0,
            activeGlow: p.rarity >= 3 ? 0.7 : 0,
            telegraph: 0,
            dim: 0,
            dissolve: 0,
            frameColor: hexToRgb01(RARITY_INFO[def.rarity].color),
            elemColor: hexToRgb01(ELEMENT_INFO[def.element].color),
          });
          if (w >= 900) {
            showcasePlates.push({
              x,
              y: cardY + ch * 0.5 + 6,
              name: def.name,
              sub: p.isNew ? '新' : RARITY_INFO[def.rarity].name,
              color: RARITY_INFO[def.rarity].color,
            });
          }
        });
      }
    } else if (this.screen === 'roster') {
      const def = DEITIES[this.selectedDeityId] || DEITIES.nezha;
      const center = this.getInspectCardCenter();
      const cw = w < 900 ? 108 : 244;
      const ch = Math.round(cw * 1.26);
      const dx = Math.max(-1, Math.min(1, (this.pointerX - center.x) / (cw * 0.7)));
      const dy = Math.max(-1, Math.min(1, (this.pointerY - center.y) / (ch * 0.7)));
      const over = Math.abs(this.pointerX - center.x) < cw * 0.85 && Math.abs(this.pointerY - center.y) < ch * 0.85;
      const targetTX = over || this.pointerDown ? dx * 0.46 : Math.sin(this.time * 1.1) * 0.22;
      const targetTY = over || this.pointerDown ? -dy * 0.4 : Math.cos(this.time * 0.9) * 0.1;
      this.inspectTiltX += (targetTX - this.inspectTiltX) * 0.16;
      this.inspectTiltY += (targetTY - this.inspectTiltY) * 0.16;
      const owned = Boolean(this.save.roster[def.id]);
      const cardItem: CardRenderItem = {
        id: def.id,
        artId: def.artId,
        x: center.x,
        y: center.y,
        w: cw,
        h: ch,
        rarity: def.rarity,
        tiltX: this.inspectPurePixelMode ? 0 : this.inspectTiltX,
        tiltY: this.inspectPurePixelMode ? 0 : this.inspectTiltY,
        flip: this.inspectFlipAngle,
        roll: 0,
        lift: over ? 0.55 : 0.1,
        hover: this.inspectPurePixelMode ? 0 : over ? 1.0 : 0.35,
        seed: 4.2,
        hitFlash: 0,
        activeGlow: owned && !this.inspectPurePixelMode ? 0.4 : 0,
        telegraph: 0,
        dim: owned ? 0 : 0.7,
        dissolve: 0,
        disableLighting: this.inspectPurePixelMode,
        frameColor: hexToRgb01(RARITY_INFO[def.rarity].color),
        elemColor: hexToRgb01(ELEMENT_INFO[def.element].color),
      };
      cardsToDraw.push(cardItem);
      if (this.inspectFlipAngle < Math.PI * 0.45) {
        showcasePlates.push({
          x: center.x,
          y: center.y + ch * 0.5 + 5,
          name: def.name,
          sub: `${RARITY_INFO[def.rarity].name} · ${ELEMENT_INFO[def.element].name}`,
          color: RARITY_INFO[def.rarity].color,
        });
      }
    } else if (this.screen === 'battle' && this.battleState) {
      const sz = this.getBattleCardSize();
      const dangerSlots = new Set<number>();
      for (const eu of this.battleState.units) {
        if (eu.alive && eu.team === 'enemy' && eu.telegraph) {
          for (const sl of eu.telegraph.targetSlots) dangerSlots.add(sl);
        }
      }
      for (const u of this.battleState.units) {
        const vis = this.battleVisuals.get(u.uid);
        if (!vis || (!u.alive && vis.dissolve >= 1.0)) continue;
        const def = DEITIES[u.deityId];
        const cw = u.isBoss ? Math.round(sz.w * 1.06) : sz.w;
        const ch = u.isBoss ? Math.round(sz.h * 1.06) : sz.h;
        // Render trailing high-speed afterimage ghosts first!
        for (let gi = 0; gi < vis.ghosts.length; gi++) {
          const g = vis.ghosts[gi];
          const ghostItem: CardRenderItem & { alpha?: number } = {
            id: `${u.uid}_g${gi}`,
            artId: def.artId,
            x: g.x + this.fx.shakeX,
            y: g.y + this.fx.shakeY,
            w: cw,
            h: ch,
            rarity: def.rarity,
            tiltX: 0,
            tiltY: 0,
            flip: 0,
            roll: g.roll,
            lift: 0.4,
            hover: 0,
            seed: vis.seed,
            hitFlash: 0.45,
            activeGlow: 0.6,
            telegraph: 0,
            dim: 0,
            dissolve: 0,
            alpha: g.alpha,
            frameColor: hexToRgb01(RARITY_INFO[def.rarity].color),
            elemColor: hexToRgb01(ELEMENT_INFO[def.element].color),
          };
          cardsToDraw.push(ghostItem);
        }

        const x = vis.x + vis.offsetX + this.fx.shakeX;
        const y = vis.y + vis.offsetY + this.fx.shakeY;
        const isActive = this.battleState.activeUid === u.uid && this.eventQueue.length === 0;
        const isDanger = u.alive && u.team === 'player' && dangerSlots.has(u.slot);
        const dx = (this.pointerX - x) / Math.max(60, sz.w * 0.7);
        const dy = (this.pointerY - y) / Math.max(70, sz.h * 0.7);
        const over = Math.abs(dx) < 1 && Math.abs(dy) < 1;
        const item: CardRenderItem & { dangerGlow?: number } = {
          id: u.uid,
          artId: def.artId,
          x,
          y: y + (isActive ? -6 : 0),
          w: cw,
          h: ch,
          rarity: def.rarity,
          tiltX: over ? dx * 0.36 : Math.sin(this.time * 1.3 + vis.seed) * 0.1,
          tiltY: over ? -dy * 0.3 : Math.cos(this.time * 1.1 + vis.seed) * 0.06,
          flip: 0,
          roll: vis.roll,
          lift: vis.lift + (isActive ? 0.55 : over ? 0.3 : 0),
          hover: over || isActive ? 1.0 : 0.25,
          seed: vis.seed,
          hitFlash: vis.hitFlash,
          activeGlow: isActive ? 1.0 : u.rage >= 100 && u.team === 'player' ? 0.55 : 0,
          telegraph: u.telegraph ? 1.0 : 0,
          dangerGlow: isDanger ? 1.0 : 0,
          dim: !u.alive ? 0.85 : 0,
          dissolve: vis.dissolve,
          frameColor: hexToRgb01(RARITY_INFO[def.rarity].color),
          elemColor: hexToRgb01(ELEMENT_INFO[def.element].color),
        };
        cardsToDraw.push(item);
      }
      this.syncBattleOverlaysFrame();
    }

    this.syncShowcaseNameplates(showcasePlates);

    this.gl.drawPacks(packsToDraw, this.time);
    this.gl.drawCards(cardsToDraw, this.time);

    // 3b. 3rd Parallax Foreground Framing Layer (Octopath HD-2D framing pillars/cloud wisps!)
    if (this.screen === 'battle' && this.battleStage) {
      this.gl.drawParallaxForeground(
        this.battleStage.scene,
        this.time,
        this.fx.shakeX,
        this.fx.shakeY,
        this.normPtrX,
        this.normPtrY,
      );
    }

    // 4. Overlay VFX Pass (OpenDuelyst CC0 animated pixel FX + Hard-Pixel Instanced Batch!)
    this.fx.submitOverlayFx(this.gl, this.time);

    // 5. Post-Process Pass (OpenDuelyst CC0 Screen-Space Spatial Refraction Shockwave + Radial Zoom Blur!)
    this.gl.drawPostProcess(
      this.fx.shockwaves,
      this.fx.radialOrigin,
      this.fx.radialStrength,
      this.fx.screenFlash,
      this.fx.flashCol,
    );
  }

  /** Per-frame 0-desync GPU sync for battle unit overlays & Boss top bar (ZERO innerHTML teardown!). */
  private syncBattleOverlaysFrame(): void {
    if (!this.battleState) return;
    for (const u of this.battleState.units) {
      const el = this.uiLayer.querySelector<HTMLElement>(`.unit-overlay[data-uid="${u.uid}"]`);
      const vis = this.battleVisuals.get(u.uid);
      if (!el || !vis) continue;
      if (!u.alive) {
        el.style.opacity = String(Math.max(0, 1 - vis.dissolve * 1.4));
      } else {
        el.style.opacity = '1';
      }
      const isActive = this.battleState.activeUid === u.uid && this.eventQueue.length === 0;
      const x = vis.x + vis.offsetX + this.fx.shakeX;
      const y = vis.y + vis.offsetY + this.fx.shakeY + (isActive ? -6 : 0);
      const liftScale = 1 + Math.min(0.14, (vis.lift + (isActive ? 0.55 : 0)) * 0.045);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${vis.roll.toFixed(4)}rad) scale(${liftScale.toFixed(3)})`;

      const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
      const shPct = Math.min(100, (getShieldTotal(u) / u.maxHp) * 100);
      const hpBar = el.querySelector<HTMLElement>('.bar-hp-live');
      const ghostBar = el.querySelector<HTMLElement>('.bar-hp-ghost');
      const shBar = el.querySelector<HTMLElement>('.bar-shield');
      const rageBar = el.querySelector<HTMLElement>('.bar-rage-fill');
      const hpTxt = el.querySelector<HTMLElement>('.unit-hp-txt');
      if (hpBar) hpBar.style.width = `${hpPct.toFixed(1)}%`;
      if (ghostBar) ghostBar.style.width = `${vis.ghostHpPct.toFixed(1)}%`;
      if (shBar) shBar.style.width = `${shPct.toFixed(1)}%`;
      if (rageBar) rageBar.style.width = `${u.rage}%`;
      if (hpTxt) hpTxt.textContent = String(u.hp);
    }

    // Also keep dedicated Boss top bar synced smoothly!
    const boss = this.battleState.units.find((u) => u.alive && u.team === 'enemy' && u.isBoss);
    if (boss) {
      const bossBar = this.uiLayer.querySelector<HTMLElement>('.boss-hud-hp-live');
      const bossSh = this.uiLayer.querySelector<HTMLElement>('.boss-hud-sh-live');
      const bossTxt = this.uiLayer.querySelector<HTMLElement>('.boss-hud-hp-txt');
      const hpPct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      const shVal = getShieldTotal(boss);
      const shPct = Math.min(100, (shVal / boss.maxHp) * 100);
      if (bossBar) bossBar.style.width = `${hpPct.toFixed(1)}%`;
      if (bossSh) bossSh.style.width = `${shPct.toFixed(1)}%`;
      if (bossTxt) bossTxt.textContent = `${boss.hp}/${boss.maxHp}${shVal > 0 ? ` (+盾${shVal})` : ''} · 怒${boss.rage}%`;
    }
  }

  /** Renders crisp engraved metallic nameplates below showcased 3D cards outside battle (0 blank black chins!). */
  private syncShowcaseNameplates(plates: Array<{ x: number; y: number; name: string; sub: string; color: string }>): void {
    let container = document.getElementById('card-plate-layer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'card-plate-layer';
      container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:12;';
      document.body.appendChild(container);
    }
    if (plates.length === 0 || this.modal !== 'none') {
      if (container.childElementCount > 0) container.innerHTML = '';
      return;
    }
    while (container.childElementCount > plates.length) container.lastElementChild?.remove();
    while (container.childElementCount < plates.length) {
      const d = document.createElement('div');
      d.className = 'card-plate';
      d.innerHTML = '<span class="card-plate-name"></span><span class="card-plate-sub"></span>';
      container.appendChild(d);
    }
    for (let i = 0; i < plates.length; i++) {
      const p = plates[i];
      const node = container.children[i] as HTMLElement;
      node.style.left = `${Math.round(p.x)}px`;
      node.style.top = `${Math.round(p.y)}px`;
      const nEl = node.children[0] as HTMLElement;
      const sEl = node.children[1] as HTMLElement;
      if (nEl.textContent !== p.name) nEl.textContent = p.name;
      nEl.style.color = p.color;
      if (sEl.textContent !== p.sub) sEl.textContent = p.sub;
    }
  }

  private getInspectCardCenter(): { x: number; y: number } {
    const stageCol = this.uiLayer?.querySelector<HTMLElement>('.inspect-stage-col');
    if (stageCol) {
      const r = stageCol.getBoundingClientRect();
      if (r.width > 40 && r.height > 40) {
        return { x: r.left + r.width * 0.5, y: r.top + r.height * (this.gl.width < 900 ? 0.39 : 0.48) };
      }
    }
    if (this.gl.width < 900) {
      return { x: this.gl.width * 0.5, y: 295 };
    }
    const rightStart = this.gl.width - 378 - 344;
    return { x: rightStart + 165, y: this.gl.height * 0.48 };
  }

  // ==================== DECLARATIVE DOM HUD RENDERER ====================

  public renderUi(): void {
    const freeTotal =
      (this.save.freePacks.bronze || 0) + (this.save.freePacks.epic || 0) + (this.save.freePacks.primordial || 0);
    const ps = this.packSession;
    const hidePackSpoilers = this.screen === 'packs' && (ps.phase === 'ripping' || ps.phase === 'revealing');
    const shownRosterCount = hidePackSpoilers
      ? ps.snapshotRosterCount + ps.revealedNewCount
      : Object.keys(this.save.roster).length;

    let html = '';

    if (this.screen !== 'title' && this.screen !== 'battle') {
      html += `
      <header class="top-nav">
        <div class="brand-mini" data-act="nav" data-val="title">
          <span>⚔ 洪荒神话</span>
        </div>
        <div class="nav-tabs">
          <button class="btn nav-tab ${this.screen === 'campaign' ? 'btn-active' : ''}" data-act="nav" data-val="campaign">征战布阵</button>
          <button class="btn nav-tab ${this.screen === 'packs' ? 'btn-active' : ''}" data-act="nav" data-val="packs">
            寻仙开包
            ${freeTotal > 0 ? `<span class="nav-badge">${freeTotal}</span>` : ''}
          </button>
          <button class="btn nav-tab ${this.screen === 'roster' ? 'btn-active' : ''}" data-act="nav" data-val="roster">神将养成 (${shownRosterCount}/16)</button>
        </div>
        <div class="currency-bar">
          <span class="currency-pill" style="color:#ffd86b">金 ${this.save.gold}</span>
          <span class="currency-pill" style="color:#7cf0d4">玉 ${this.save.jade}</span>
          <span class="currency-pill" style="color:#9cc8ff">丹 ${this.save.elixir}</span>
          <button class="btn btn-sm" data-act="modal" data-val="settings">设置</button>
        </div>
      </header>`;
    }

    if (this.screen === 'title') html += this.renderTitleScreen(freeTotal);
    else if (this.screen === 'packs') html += this.renderPackScreen();
    else if (this.screen === 'roster') html += this.renderRosterScreen();
    else if (this.screen === 'campaign') html += this.renderCampaignScreen();
    else if (this.screen === 'battle') html += this.renderBattleHud();

    if (this.modal === 'settings') html += this.renderSettingsModal();
    if (this.modal === 'slots') html += this.renderSlotsModal();

    if (this.showPerfHud) {
      const p = this.gl.getPerfSnapshot();
      html += `<div class="perf-badge">FPS ${p.fps} | P95 ${p.p95Ms}ms | P99 ${p.p99Ms}ms | Q:${p.qualityTier} | ${p.canvasW}x${p.canvasH}</div>`;
    }

    this.uiLayer.innerHTML = html;
    this.wireActions();
  }

  private renderTitleScreen(freeTotal: number): string {
    const cleared = this.save.clearedStages.filter((s) => !s.startsWith('endless')).length;
    const owned = Object.keys(this.save.roster).length;
    const heroDef = DEITIES[this.titleHeroIds[this.titleHeroIdx]];
    return `
      <section class="title-screen">
        <div class="title-left">
          <div class="title-logo">洪荒神话</div>
          <div class="title-ribbon">封神录 · 旗舰像素动态卡牌 RPG</div>
          <div class="title-sub">
            收录 16 位洪荒西游封神神将 · 4 通道物理材质 3D 藏卡 · 2×3 前后排策略布阵与 Boss 蓄力打断 · 5 大神话视差战场与终局无尽试炼。
            <br />当前存档：<b>${this.save.playerName}</b> · 已收集 <b>${owned}/16</b> · 战役进度 <b>${cleared}/15</b>
          </div>
          <div class="title-actions">
            <button class="btn btn-gold title-cta" data-act="nav" data-val="campaign">${cleared > 0 ? '继续征战洪荒' : '启程 · 踏入洪荒'}</button>
            <div class="title-row">
              <button class="btn btn-crimson" data-act="nav" data-val="packs">寻仙开包 ${freeTotal > 0 ? `(赠${freeTotal})` : ''}</button>
              <button class="btn" data-act="nav" data-val="roster">神将图鉴与赏卡</button>
            </div>
            <div class="title-row">
              <button class="btn" data-act="modal" data-val="slots">本地存档槽 (3)</button>
              <button class="btn" data-act="modal" data-val="settings">画质 / 音效设置</button>
            </div>
          </div>
        </div>
        <div class="title-showcase-hint">
          ✨ 实时 3D 材质展台：<b>${heroDef.name} · ${heroDef.title}</b>（移动鼠标/手指倾斜欣赏金属与符文反光）
        </div>
      </section>`;
  }

  private renderPackScreen(): string {
    const ps = this.packSession;
    const tier = PACK_TIERS[ps.tierId];
    const freeCount = this.save.freePacks[ps.tierId] || 0;
    const hideSpoilers = ps.phase === 'ripping' || ps.phase === 'revealing';
    const shownPityEpic = hideSpoilers ? ps.snapshotPityEpic : this.save.pityEpic;
    const shownPityLegend = hideSpoilers ? ps.snapshotPityLegend : this.save.pityLegend;
    const shownTotalPulls = hideSpoilers ? ps.snapshotTotalPulls + ps.revealedCardCount : this.save.totalPulls;

    let centerHtml = '';
    if (ps.phase === 'idle') {
      const priceLabel = freeCount > 0 ? `免费开启 (剩余 ${freeCount} 包)` : tier.costGold > 0 ? `消耗 ${tier.costGold} 金币开启` : `消耗 ${tier.costJade} 灵玉开启`;
      centerHtml = `
        <div class="pack-center-prompt">
          <div class="rip-hint">👆 点击或横划上方卡包金封，撕开【${tier.name}】！</div>
          <button class="btn btn-gold" data-act="rip-pack">${priceLabel}</button>
        </div>`;
    } else if (ps.phase === 'ripping') {
      centerHtml = `<div class="pack-center-prompt"><div class="rip-hint">⚡ 封印裂开中……</div></div>`;
    } else if (ps.phase === 'revealing') {
      const pull = ps.pulls[ps.revealIdx];
      const def = pull ? DEITIES[pull.deityId] : null;
      const rarInfo = pull ? RARITY_INFO[pull.rarity] : RARITY_INFO[0];
      const revealedFace = ps.flipCrossedMid && def;
      centerHtml = `
        <div class="reveal-bar">
          ${
            revealedFace
              ? `<div class="panel panel-gold reveal-caption">
                   <div style="font-size:18px;font-weight:900;color:${rarInfo.color}">【${rarInfo.name}】${def.name} · ${def.title}</div>
                   <div style="font-size:12px;color:#d6e2f0;margin-top:4px">${pull.isNew ? '✨ 新收录神将！（移动光标倾斜观赏全息与金属质感）' : `已有神将 → 转化为 +${pull.shardsGained} 枚神魂碎片用于升星`}</div>
                 </div>`
              : `<div class="rip-hint">✨ 蓄力揭晓中 (${ps.revealIdx + 1}/${ps.pulls.length}) · 点击立刻翻转</div>`
          }
          <div style="display:flex;gap:10px">
            <button class="btn btn-gold" data-act="advance-reveal">${revealedFace ? (ps.revealIdx + 1 >= ps.pulls.length ? '查看本次总览' : `揭晓下一张 (${ps.revealIdx + 2}/${ps.pulls.length})`) : '立刻翻开'}</button>
            <button class="btn btn-sm" data-act="skip-reveal">全部跳过</button>
          </div>
        </div>`;
    } else if (ps.phase === 'summary') {
      const names = ps.pulls
        .map(
          (p) =>
            `<button class="summary-pill-btn" data-act="inspect-pull" data-val="${p.deityId}" style="color:${RARITY_INFO[p.rarity].color};font-weight:800">[${RARITY_INFO[p.rarity].name}] ${DEITIES[p.deityId].name}${p.isNew ? ' · 新!' : ` (+${p.shardsGained}碎)`}</button>`,
        )
        .join('');
      const bestPull = [...ps.pulls].sort((a, b) => b.rarity - a.rarity)[0];
      centerHtml = `
        <div class="reveal-bar">
          <div class="panel panel-gold reveal-caption" style="max-width:780px">
            <div style="font-size:13px;color:var(--gold-bright);margin-bottom:4px">本次召神收获（悬停上方卡牌 3D 倾斜细赏 · 点击名牌直达养成）</div>
            <div style="font-size:12px;line-height:1.5">${names}</div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">
            <button class="btn btn-gold" data-act="pack-again">继续开包</button>
            <button class="btn btn-jade" data-act="nav" data-val="campaign">前往布阵出战</button>
            <button class="btn" data-act="inspect-pull" data-val="${bestPull ? bestPull.deityId : this.selectedDeityId}">赏卡培养</button>
          </div>
        </div>`;
    }

    const tiersHtml = (['bronze', 'epic', 'primordial'] as const)
      .map((tid) => {
        const t = PACK_TIERS[tid];
        const fc = this.save.freePacks[tid] || 0;
        const costTxt = fc > 0 ? `<b style="color:#70f5c4">免费 ×${fc}</b>` : t.costGold > 0 ? `金币 ${t.costGold}` : `灵玉 ${t.costJade}`;
        return `
          <div class="panel pack-tier-card ${ps.tierId === tid ? 'selected' : ''}" data-act="pick-pack" data-val="${tid}">
            <div style="font-size:15px;font-weight:900;color:var(--gold-bright)">${t.name}</div>
            <div style="font-size:11px;color:var(--text-dim)">${t.subtitle}</div>
            <div style="font-size:12px;margin-top:2px">${costTxt}</div>
          </div>`;
      })
      .join('');

    return `
      <section class="pack-screen">
        <div class="pack-header">
          <div class="panel pity-box">
            <span>仙品保底：<b style="color:var(--violet)">${shownPityEpic}/5</b></span>
            <span>神品/洪荒保底：<b style="color:var(--gold-bright)">${shownPityLegend}/15</b></span>
            <span>累计召神：<b>${shownTotalPulls}</b> 次</span>
          </div>
          <div class="interactive" style="display:flex;gap:8px">
            <button class="btn btn-sm ${this.settings.fastReveal ? 'btn-active' : ''}" data-act="toggle-fast-reveal">极速揭晓：${this.settings.fastReveal ? '开' : '关'}</button>
          </div>
        </div>
        ${centerHtml}
        ${ps.phase === 'idle' || ps.phase === 'summary' ? `<div class="pack-tiers">${tiersHtml}</div>` : ''}
      </section>`;
  }

  private renderRosterScreen(): string {
    const def = DEITIES[this.selectedDeityId] || DEITIES.nezha;
    const owned = this.save.roster[def.id];
    const rar = RARITY_INFO[def.rarity];
    const elem = ELEMENT_INFO[def.element];
    const fac = FACTION_INFO[def.faction];
    const stats = owned ? computeDeityStats(owned) : computeDeityStats({ id: def.id, level: 1, xp: 0, stars: 1, shards: 0, realm: 0, skillLv: 1 });

    const list = PLAYABLE_DEITY_IDS.filter((id) => this.rosterFilter === 'all' || DEITIES[id].faction === this.rosterFilter)
      .sort((a, b) => Number(Boolean(this.save.roster[b])) - Number(Boolean(this.save.roster[a])) || DEITIES[b].rarity - DEITIES[a].rarity);

    const narrowThumb = this.gl.width < 900;
    const gridHtml = list
      .map((id) => {
        const d = DEITIES[id];
        const o = this.save.roster[id];
        const deployed = this.save.formation.includes(id);
        const thumbStyle = this.makeThumbBgStyle(d.artId, narrowThumb ? 54 : 96, narrowThumb ? 63 : 112);
        return `
          <div class="deity-tile ${this.selectedDeityId === id ? 'selected' : ''} ${o ? '' : 'unowned'}" data-act="select-deity" data-val="${id}">
            ${deployed ? `<span class="deployed-tag">上阵</span>` : ''}
            <div class="deity-thumb" style="${thumbStyle};border-color:${RARITY_INFO[d.rarity].color}"></div>
            <div style="font-size:12px;font-weight:800;color:${RARITY_INFO[d.rarity].color}">${d.name}</div>
            <div style="font-size:10px;color:var(--text-dim)">${o ? `Lv.${o.level} · ${o.stars}★` : '未收录'}</div>
          </div>`;
      })
      .join('');

    let growthHtml = `<div class="skill-box" style="text-align:center;color:var(--text-dim)">尚未收录该神将，请前往【寻仙开包】召唤。</div>`;
    if (owned) {
      const cap = getLevelCap(owned.realm);
      const lvCost = getLevelUpCost(owned.level);
      const stCost = getStarUpCost(owned.stars);
      const brCost = getBreakthroughCost(owned.realm);
      const skCost = getSkillUpCost(owned.skillLv);
      const canLv = owned.level < cap && this.save.elixir >= lvCost.elixir && this.save.gold >= lvCost.gold;
      const canStar = owned.stars < 5 && owned.shards >= stCost.shards && this.save.gold >= stCost.gold;
      const canRealm =
        owned.realm < 4 &&
        owned.level >= brCost.reqLevel &&
        this.save.spiritStone >= brCost.spiritStone &&
        this.save.gold >= brCost.gold;
      const canSkill = owned.skillLv < 5 && this.save.scroll >= skCost.scroll && this.save.gold >= skCost.gold;
      growthHtml = `
        <div style="font-size:12px;color:var(--text-dim);display:flex;justify-content:space-between">
          <span>神魂碎片：<b style="color:var(--gold-bright)">${owned.shards}</b></span>
          <span>灵石：<b>${this.save.spiritStone}</b> · 残卷：<b>${this.save.scroll}</b></span>
        </div>
        <div class="growth-actions">
          <button class="btn btn-gold btn-sm ${canLv ? '' : 'btn-unaffordable'}" data-act="grow-lv" ${owned.level >= cap ? 'disabled' : ''}>升级 +1 (丹${lvCost.elixir}/金${lvCost.gold})</button>
          <button class="btn btn-sm ${canLv ? '' : 'btn-unaffordable'}" data-act="grow-lv5" ${owned.level >= cap ? 'disabled' : ''}>连升 +5 级</button>
          <button class="btn btn-jade btn-sm ${canStar ? '' : 'btn-unaffordable'}" data-act="grow-star" ${owned.stars >= 5 ? 'disabled' : ''}>${owned.stars >= 5 ? '已满 5★' : `升星→${owned.stars + 1}★ (碎${stCost.shards}/金${stCost.gold})`}</button>
          <button class="btn btn-crimson btn-sm ${canRealm ? '' : 'btn-unaffordable'}" data-act="grow-realm" ${owned.realm >= 4 ? 'disabled' : ''}>${owned.realm >= 4 ? '大罗圆满' : `突破 (Lv.${brCost.reqLevel}/石${brCost.spiritStone}/金${brCost.gold})`}</button>
          <button class="btn btn-sm ${canSkill ? '' : 'btn-unaffordable'}" style="grid-column:span 2" data-act="grow-skill" ${owned.skillLv >= 5 ? 'disabled' : ''}>${owned.skillLv >= 5 ? '技能已满 Lv.5' : `研习技能 → Lv.${owned.skillLv + 1} (残卷${skCost.scroll}/金${skCost.gold})`}</button>
        </div>`;
    }

    return `
      <section class="roster-screen">
        <div class="panel roster-grid-panel">
          <div class="filter-row">
            <button class="btn btn-sm ${this.rosterFilter === 'all' ? 'btn-active' : ''}" data-act="filter-roster" data-val="all">全部神将</button>
            ${(['primordial', 'chan', 'jie', 'west'] as FactionId[])
              .map(
                (fid) =>
                  `<button class="btn btn-sm ${this.rosterFilter === fid ? 'btn-active' : ''}" data-act="filter-roster" data-val="${fid}">${FACTION_INFO[fid].name}</button>`,
              )
              .join('')}
          </div>
          <div class="deity-grid">${gridHtml}</div>
        </div>

        <div class="inspect-stage-col">
          <div class="rip-hint" style="font-size:12px;padding:4px 12px">鼠标/手指悬停拖动可 3D 倾斜细赏卡面材质</div>
          <div style="display:flex;gap:8px" class="interactive">
            <button class="btn btn-sm" data-act="flip-inspect">${this.inspectFlipped ? '翻回正面' : '翻转欣赏卡背'}</button>
            <button class="btn btn-sm ${this.inspectPurePixelMode ? 'btn-active' : ''}" data-act="toggle-pure-art">${this.inspectPurePixelMode ? '恢复光效材质' : '关光效验像素'}</button>
          </div>
        </div>

        <div class="panel panel-gold inspect-detail-panel">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:20px;font-weight:900;color:${rar.color}">${def.name} <small style="font-size:12px;color:var(--text-dim)">${def.title}</small></span>
              <span style="font-size:12px;font-weight:800;color:${elem.color}">${elem.name}系 · ${fac.name}</span>
            </div>
            <div style="font-size:12px;color:var(--gold-bright);margin-top:3px">
              ${owned ? `Lv.${owned.level}/${getLevelCap(owned.realm)} · ${'★'.repeat(owned.stars)} · 【${REALM_NAMES[owned.realm]}】 · 技能Lv.${owned.skillLv} · 战力 ${stats.power}` : `【${rar.name}】预览战力 ${stats.power}`}
            </div>
            <div style="font-size:12px;color:var(--text-dim);margin-top:4px">${def.lore}</div>
          </div>

          <div class="stat-grid">
            <div class="stat-cell"><span>气血</span><b>${stats.hp}</b></div>
            <div class="stat-cell"><span>攻击</span><b>${stats.atk}</b></div>
            <div class="stat-cell"><span>防御</span><b>${stats.def}</b></div>
            <div class="stat-cell"><span>速度</span><b>${stats.spd}</b></div>
            <div class="stat-cell"><span>暴击</span><b>${Math.round(stats.crit * 100)}%</b></div>
            <div class="stat-cell"><span>暴伤</span><b>${Math.round(stats.critDmg * 100)}%</b></div>
          </div>

          ${growthHtml}

          <div class="skill-box"><b style="color:#78f0c8">【被动·${def.passive.name}】</b>${def.passive.desc}</div>
          <div class="skill-box"><b style="color:#9cc8ff">【战技·${def.skill.name}】</b>${def.skill.desc}</div>
          <div class="skill-box" style="border-color:var(--gold-dark)"><b style="color:var(--gold-bright)">【绝技·${def.ultimate.name}】</b>${def.ultimate.desc}</div>
        </div>
      </section>`;
  }

  private makeThumbBgStyle(artId: string, targetW: number, targetH: number): string {
    const fr = this.gl.cardFrames[artId];
    if (!fr) return '';
    const sx = targetW / fr.w;
    const sy = targetH / fr.h;
    return `background-image:url('./assets/cards_atlas.png');background-size:${Math.round(this.gl.cardAtlasW * sx)}px ${Math.round(this.gl.cardAtlasH * sy)}px;background-position:-${Math.round(fr.x * sx)}px -${Math.round(fr.y * sy)}px`;
  }

  private renderCampaignScreen(): string {
    const campaignCleared = this.save.clearedStages.includes('5-3');
    const isEndless = this.selectedChapter === 6;
    const stages = isEndless
      ? [buildEndlessStage(this.save.endlessFloor), buildEndlessStage(this.save.endlessFloor + 1)]
      : CAMPAIGN_STAGES.filter((s) => s.chapter === this.selectedChapter);

    const activeStage = stages.find((s) => s.id === this.selectedStageId) || stages[0];
    if (activeStage) this.selectedStageId = activeStage.id;

    const chapterTabs = [1, 2, 3, 4, 5]
      .map(
        (ch) =>
          `<button class="btn btn-sm ${this.selectedChapter === ch ? 'btn-active' : ''}" data-act="pick-chapter" data-val="${ch}">第${ch}章</button>`,
      )
      .join('');

    const stageListHtml = stages
      .map((st) => {
        const cleared = this.save.clearedStages.includes(st.id);
        const isBoss = st.enemies.some((e) => e.isBoss);
        return `
          <div class="stage-card ${activeStage.id === st.id ? 'selected' : ''}" data-act="pick-stage" data-val="${st.id}">
            <div>
              <div style="font-weight:800;font-size:14px;color:${isBoss ? 'var(--gold-bright)' : 'var(--text-main)'}">
                ${st.id.startsWith('endless') ? '🔥 ' : `${st.id} · `}${st.name} ${cleared ? '<span style="color:var(--jade);font-size:12px">✓ 已通关</span>' : ''}
              </div>
              <div style="font-size:11px;color:var(--text-dim);margin-top:2px">推荐 Lv.${st.recommendedLv} · 敌军 ${st.enemies.length} 位 · 赏 金${st.rewards.gold} 玉${st.rewards.jade}${st.rewards.firstClearPack && !cleared ? ' +首通卡包!' : ''}</div>
            </div>
            <span style="font-size:12px;color:var(--gold)">${isBoss ? 'BOSS' : '战役'}</span>
          </div>`;
      })
      .join('');

    // Mirrored 2x3 Enemy Formation Preview (slots 0..2 = Enemy Back Row, 3..5 = Enemy Front Row!)
    const enemyGridHtml = [0, 1, 2, 3, 4, 5]
      .map((sl) => {
        const sp = activeStage.enemies.find((e) => e.slot === sl);
        const rowTag = sl < 3 ? `敌后${sl + 1}` : `敌前${sl - 2}`;
        if (!sp) {
          return `<div class="enemy-mini-slot"><span style="color:#5e4d66;font-size:10px">${rowTag} 空</span></div>`;
        }
        const ed = DEITIES[sp.deityId];
        const thumbSt = this.makeThumbBgStyle(ed.artId, 32, 36);
        return `
          <div class="enemy-mini-slot occupied ${sp.isBoss ? 'boss-slot' : ''}">
            <div class="enemy-mini-thumb" style="${thumbSt};border-color:${sp.isBoss ? 'var(--gold-bright)' : RARITY_INFO[ed.rarity].color}"></div>
            <div style="min-width:0;line-height:1.2">
              <div style="font-weight:800;color:${sp.isBoss ? 'var(--gold-bright)' : '#ffd6cc'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sp.isBoss ? '👑' : ''}${ed.name}</div>
              <div style="font-size:10px;color:#b8c7de">${rowTag} · <span style="color:${ELEMENT_INFO[ed.element].color}">${ELEMENT_INFO[ed.element].name}</span> Lv.${sp.level}</div>
            </div>
          </div>`;
      })
      .join('');

    const deployedIds = this.save.formation.filter((x): x is string => Boolean(x && this.save.roster[x]));
    const synergies = computeSynergies(deployedIds);

    const slotsHtml = [0, 1, 2, 3, 4, 5]
      .map((slotIdx) => {
        const id = this.save.formation[slotIdx];
        const def = id ? DEITIES[id] : null;
        const owned = id ? this.save.roster[id] : null;
        const isFront = slotIdx < 3;
        const selected = this.selectedFormSlot === slotIdx;
        const thumbSt = def ? this.makeThumbBgStyle(def.artId, 44, 50) : '';
        return `
          <div class="form-slot ${isFront ? 'front-row' : ''} ${def ? 'filled' : ''} ${selected ? 'selected' : ''}"
               draggable="${def ? 'true' : 'false'}"
               data-slot-idx="${slotIdx}"
               data-act="click-form-slot"
               data-val="${slotIdx}"
               style="${def ? `border-color:${selected ? '#70f0c8' : RARITY_INFO[def.rarity].color}` : ''}">
            <span style="position:absolute;top:3px;left:5px;font-size:10px;color:${isFront ? 'var(--gold)' : 'var(--azure)'}">${isFront ? `前排·列${slotIdx + 1}` : `后排·列${slotIdx - 2}`}</span>
            ${
              def && owned
                ? `<div class="form-slot-body">
                     <div class="form-thumb" style="${thumbSt};border-color:${RARITY_INFO[def.rarity].color}"></div>
                     <div style="text-align:left;min-width:0">
                       <div style="font-size:13px;font-weight:900;color:${RARITY_INFO[def.rarity].color};white-space:nowrap">${def.name}</div>
                       <div style="font-size:10px;color:var(--text-dim)">Lv.${owned.level} · <span style="color:${ELEMENT_INFO[def.element].color}">${ELEMENT_INFO[def.element].name}</span></div>
                       <div style="font-size:10px;color:#b2c7e6">${def.role === 'tank' ? '坦克' : def.role === 'support' ? '辅助' : def.role === 'warrior' ? '战士' : def.role === 'assassin' ? '刺客' : '法核'}</div>
                     </div>
                   </div>
                   <button class="btn btn-sm" style="position:absolute;top:2px;right:2px;padding:0px 5px;font-size:10px" data-act="remove-slot" data-val="${slotIdx}">×</button>`
                : `<div style="font-size:11px;color:#6d80a3">${selected ? '点击下方神将上阵' : deployedIds.length >= 5 ? '空位（可换位）' : '拖入或点击编排'}</div>`
            }
          </div>`;
      })
      .join('');

    const benchIds = Object.keys(this.save.roster)
      .filter((id) => !this.save.formation.includes(id))
      .sort((a, b) => DEITIES[b].rarity - DEITIES[a].rarity);

    const benchHtml =
      benchIds.length > 0
        ? benchIds
            .map((id) => {
              const d = DEITIES[id];
              const o = this.save.roster[id];
              const thumbSt = this.makeThumbBgStyle(d.artId, 28, 32);
              return `
                <button class="btn btn-sm bench-chip" draggable="true" data-bench-id="${id}" data-act="deploy-bench" data-val="${id}" style="border-color:${RARITY_INFO[d.rarity].color}">
                  <span class="bench-thumb" style="${thumbSt}"></span>
                  <span>${d.name} <small style="color:var(--text-dim)">Lv.${o.level}</small></span>
                </button>`;
            })
            .join('')
        : `<span style="font-size:12px;color:var(--text-dim)">全部已拥有神将均已上阵（拖拽或点击两阵位可互换站位）</span>`;

    return `
      <section class="campaign-screen mobile-tab-${this.campaignMobileTab}">
        <div class="campaign-mobile-tabs">
          <button class="btn btn-sm ${this.campaignMobileTab === 'stages' ? 'btn-active' : ''}" data-act="campaign-tab" data-val="stages">选择关卡 (${activeStage.id})</button>
          <button class="btn btn-sm ${this.campaignMobileTab === 'formation' ? 'btn-active' : ''}" data-act="campaign-tab" data-val="formation">编排阵型 (${deployedIds.length}/5)</button>
        </div>

        <div class="panel campaign-panel">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div style="font-size:16px;font-weight:900;color:var(--gold-bright)">${isEndless ? '🔥 终局 · 混沌无尽试炼' : CHAPTER_INFO[this.selectedChapter].title}</div>
            <span style="font-size:12px;color:var(--text-dim)">${isEndless ? `当前第 ${this.save.endlessFloor} 重天` : CHAPTER_INFO[this.selectedChapter].subtitle}</span>
          </div>
          <div class="chapter-tabs">
            ${chapterTabs}
            <button class="btn btn-sm ${isEndless ? 'btn-crimson btn-active' : ''}" data-act="pick-chapter" data-val="6" ${campaignCleared ? '' : 'title="通关第5章解锁，也可直接试炼"'}>终局无尽${campaignCleared ? '' : '(可试炼)'}</button>
          </div>
          <div class="stage-list">${stageListHtml}</div>
          <div class="skill-box" style="border-color:var(--gold-dark)">
            <b style="color:var(--gold-bright)">战术情报：</b>${activeStage.tacticalTip}
            <div class="enemy-preview-wrap">
              <div style="font-size:11px;color:var(--gold);font-weight:800">敌军 2×3 阵位侦察（与我方列1/列2/列3正面对位）：</div>
              <div class="enemy-preview-grid">${enemyGridHtml}</div>
            </div>
          </div>
          <button class="btn btn-gold mobile-quick-fight" data-act="start-battle">⚔ 直接出征 · 挑战【${activeStage.name}】</button>
        </div>

        <div class="panel panel-gold formation-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <div style="font-size:15px;font-weight:900;color:var(--gold-bright)">2×3 阵型编排（已上阵 ${deployedIds.length}/5）</div>
            <div style="display:flex;align-items:center;gap:8px">
              <button class="btn btn-sm" data-act="auto-form" title="按职业自动将坦克置前排、输出辅助置后排">智能布阵</button>
              <span style="font-size:13px;font-weight:800;color:var(--jade)">战力 ${getFormationPower(this.save)}</span>
            </div>
          </div>
          <div style="font-size:11px;color:var(--text-dim)">
            💡 <b>拖拽或点击两格</b>互换站位：坦克前排获 <b>18%固阵减伤</b>，脆皮后排享 <b>20%群伤减免</b>，同列对位 <b>+12%</b>！
          </div>
          <div class="formation-grid">${slotsHtml}</div>
          <div class="synergy-strip">
            ${
              synergies.length
                ? synergies
                    .map(
                      (s) =>
                        `<span class="synergy-chip ${s.tier > 0 ? 'active' : ''}" title="${s.bonusText}">${s.name} ${s.count} · ${s.tier > 0 ? s.bonusText : `未激活`}</span>`,
                    )
                    .join('')
                : `<span class="synergy-chip">编入同阵营神将可激活强力羁绊</span>`
            }
          </div>
          <div style="font-size:12px;color:var(--text-dim)">候补神将（点击或拖拽上阵）：</div>
          <div class="bench-strip">${benchHtml}</div>
          <button class="btn btn-gold" style="margin-top:auto;font-size:16px;padding:12px" data-act="start-battle">⚔ 率阵出征 · 挑战【${activeStage.name}】</button>
        </div>
      </section>`;
  }

  private renderBattleHud(): string {
    const st = this.battleState;
    if (!st || !this.battleStage) return '';

    const queue = getTurnOrderPreview(st, 8);
    const activeUnit = st.activeUid ? st.units.find((u) => u.uid === st.activeUid && u.alive) : null;
    const isInputReady = Boolean(activeUnit && this.eventQueue.length === 0 && !this.battleResult);
    const activeSkill = activeUnit ? getSkillForUnit(activeUnit, this.battleSelectedSkill) : null;
    const validTargets = isInputReady && activeUnit && activeSkill ? getValidTargets(st, activeUnit, activeSkill) : [];
    const validTargetIds = new Set(validTargets.map((v) => v.uid));

    const telegraphingBoss = st.units.find((u) => u.alive && u.team === 'enemy' && Boolean(u.telegraph));
    const dangerSlots = new Set<number>(telegraphingBoss?.telegraph?.targetSlots ?? []);
    const liveBoss = st.units.find((u) => u.alive && u.team === 'enemy' && u.isBoss);
    const cardSz = this.getBattleCardSize();

    const overlaysHtml = st.units
      .filter((u) => u.alive)
      .map((u) => {
        const vis = this.battleVisuals.get(u.uid);
        const isActive = st.activeUid === u.uid && this.eventQueue.length === 0 && !this.battleResult;
        const pos = vis
          ? { x: vis.x + vis.offsetX + this.fx.shakeX, y: vis.y + vis.offsetY + this.fx.shakeY + (isActive ? -6 : 0) }
          : this.getBattleSlotPos(u.team, u.slot);
        const roll = vis?.roll ?? 0;
        const liftScale = 1 + Math.min(0.14, ((vis?.lift ?? 0) + (isActive ? 0.55 : 0)) * 0.045);
        const def = DEITIES[u.deityId];
        const w = u.isBoss ? Math.round(cardSz.w * 1.06) : cardSz.w;
        const h = u.isBoss ? Math.round(cardSz.h * 1.06) : cardSz.h;
        const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
        const ghostPct = vis ? vis.ghostHpPct : hpPct;
        const shPct = Math.min(100, (getShieldTotal(u) / u.maxHp) * 100);
        const valid = validTargetIds.has(u.uid);
        const isDanger = u.team === 'player' && dangerSlots.has(u.slot);
        const shortName = u.isBoss ? def.name.split('·')[0] : def.name;
        const statusPills = u.statuses
          .filter((s) => s.kind !== 'shield')
          .slice(0, 3)
          .map((s) => `<span class="st-pill">${STATUS_SHORT[s.kind] || s.kind}${s.stacks > 1 ? s.stacks : ''}</span>`)
          .join('');

        const transformStr = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${roll.toFixed(4)}rad) scale(${liftScale.toFixed(3)})`;
        return `
          <div class="unit-overlay ${valid ? 'valid-target' : ''} ${isDanger ? 'telegraph-danger' : ''}"
               data-uid="${u.uid}"
               style="transform:${transformStr};width:${w}px;height:${h}px"
               data-act="click-unit"
               data-val="${u.uid}">
            ${isDanger ? `<div class="telegraph-lock-tag">⚠ 蓄力锁定</div>` : ''}
            ${isActive && u.team === 'player' ? `<div class="active-turn-tag">▶ 行动中</div>` : ''}
            ${statusPills ? `<div class="status-pills">${statusPills}</div>` : ''}
            <button class="unit-inspect-dot" data-act="inspect-unit" data-val="${u.uid}" title="查看详细属性、被动与状态">i</button>
            <div class="unit-top-chips">
              <span style="background:rgba(7,10,18,0.82);padding:0 4px;color:${ELEMENT_INFO[def.element].color}">${ELEMENT_INFO[def.element].name}</span>
              ${u.telegraph ? `<span style="background:#b51c1c;color:#fff3b8;padding:0 4px">⚠蓄力</span>` : `<span style="background:rgba(7,10,18,0.82);padding:0 4px;color:#d9e5f5">Lv${u.level}</span>`}
            </div>
            <div class="unit-bars">
              <div class="unit-name-row">
                <span style="color:${RARITY_INFO[def.rarity].color}">${u.isBoss ? '👑' : ''}${shortName}</span>
                <span class="unit-hp-txt" style="font-family:var(--font-num)">${u.hp}</span>
              </div>
              <div class="bar-track">
                <div class="bar-hp-ghost" style="width:${ghostPct.toFixed(1)}%"></div>
                <div class="bar-hp-live ${u.team === 'player' ? 'bar-hp-player' : 'bar-hp-enemy'}" style="width:${hpPct.toFixed(1)}%"></div>
                <div class="bar-shield" style="width:${shPct.toFixed(1)}%"></div>
              </div>
              <div class="bar-rage-track"><div class="bar-rage-fill" style="width:${u.rage}%"></div></div>
            </div>
          </div>`;
      })
      .join('');

    // Dedicated Boss Top Health Banner (hidden cleanly during 0.78s Ult banner so zero collision!)
    let bossBannerHtml = '';
    if (liveBoss && !this.activeUltBanner) {
      const bDef = DEITIES[liveBoss.deityId];
      const bHpPct = Math.max(0, Math.min(100, (liveBoss.hp / liveBoss.maxHp) * 100));
      const bSh = getShieldTotal(liveBoss);
      const bShPct = Math.min(100, (bSh / liveBoss.maxHp) * 100);
      let passiveTag = '';
      if (bDef.passive.key === 'boss_bull_rage' && liveBoss.passiveStacks > 0) {
        passiveTag = ` <span style="color:#ffae70">[${bDef.passive.name}×${liveBoss.passiveStacks}]</span>`;
      } else if (bDef.passive.key === 'boss_dragon_scale') {
        passiveTag = ` <span style="color:#8cd8ff">[龙鳞 ${(liveBoss.passiveStacks % 2) + 1}/2]</span>`;
      } else if (bDef.passive.key === 'boss_pagoda_seal') {
        passiveTag = ` <span style="color:#ffd86b">[塔镇 ${Math.min(3, liveBoss.passiveStacks)}/3]</span>`;
      } else if (bDef.passive.key === 'boss_thunder_lord') {
        passiveTag = ` <span style="color:#c49bff">[雷域 ${Math.min(2, liveBoss.passiveStacks)}/2]</span>`;
      }
      bossBannerHtml = `
        <div class="boss-hud-strip" data-act="inspect-unit" data-val="${liveBoss.uid}" title="点击查看 Boss 技能与机制">
          <div class="boss-hud-head">
            <span style="color:var(--gold-bright)">👑 ${bDef.name} · <small style="color:#e5d2b8">${bDef.title}</small>${passiveTag}</span>
            <span class="boss-hud-hp-txt" style="font-family:var(--font-num);color:#ffeec4">${liveBoss.hp}/${liveBoss.maxHp}${bSh > 0 ? ` (+盾${bSh})` : ''} · 怒${liveBoss.rage}%</span>
          </div>
          <div class="boss-hud-bar">
            <div class="boss-hud-hp-live bar-hp-enemy" style="width:${bHpPct.toFixed(1)}%"></div>
            <div class="boss-hud-sh-live bar-shield" style="width:${bShPct.toFixed(1)}%"></div>
          </div>
        </div>`;
    }

    // In-Battle Unit Inspector Drawer (P0-5!)
    let inspectorHtml = '';
    const inspUnit = this.inspectedBattleUid ? st.units.find((u) => u.uid === this.inspectedBattleUid) : null;
    if (inspUnit) {
      const iDef = DEITIES[inspUnit.deityId];
      const iSh = getShieldTotal(inspUnit);
      const stList =
        inspUnit.statuses.length > 0
          ? inspUnit.statuses
              .map(
                (s) =>
                  `<span class="st-pill" style="font-size:10px;padding:2px 5px">${STATUS_SHORT[s.kind] || s.kind}${s.kind === 'shield' ? `(${s.value})` : s.stacks > 1 ? `×${s.stacks}` : ''} · ${s.turns}回合</span>`,
              )
              .join('')
          : `<span style="color:var(--text-dim)">无附加状态</span>`;
      inspectorHtml = `
        <aside class="panel panel-gold unit-inspector-drawer">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b style="font-size:14px;color:${RARITY_INFO[iDef.rarity].color}">${inspUnit.isBoss ? '👑 ' : ''}${iDef.name} <small style="color:var(--text-dim)">Lv.${inspUnit.level}</small></b>
            <button class="btn btn-sm" style="padding:1px 6px" data-act="inspect-unit" data-val="">关闭</button>
          </div>
          <div style="color:#c4d6f0">${iDef.title} · <span style="color:${ELEMENT_INFO[iDef.element].color}">${ELEMENT_INFO[iDef.element].name}系</span> · ${inspUnit.team === 'player' ? (inspUnit.slot < 3 ? `我方前排列${inspUnit.slot + 1}` : `我方后排列${inspUnit.slot - 2}`) : inspUnit.slot >= 3 ? `敌方前排列${inspUnit.slot - 2}` : `敌方后排列${inspUnit.slot + 1}`}</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;background:rgba(8,12,22,0.85);padding:6px;border:1px solid #304264">
            <span>气血：<b>${inspUnit.hp}/${inspUnit.maxHp}</b></span>
            <span>护盾：<b style="color:#8cd8ff">${iSh}</b></span>
            <span>攻击：<b>${inspUnit.atk}</b></span>
            <span>防御：<b>${inspUnit.def}</b></span>
            <span>速度：<b>${inspUnit.spd}</b></span>
            <span>怒气：<b style="color:#ffd86b">${inspUnit.rage}/100</b></span>
          </div>
          <div><b style="color:#78f0c8">【被动·${iDef.passive.name}${inspUnit.passiveStacks > 0 ? ` (${inspUnit.passiveStacks}层)` : ''}】</b> ${iDef.passive.desc}</div>
          <div><b style="color:#9cc8ff">【战技·${iDef.skill.name}】</b> ${iDef.skill.desc}</div>
          <div><b style="color:var(--gold-bright)">【绝技·${iDef.ultimate.name}】</b> ${iDef.ultimate.desc}</div>
          ${inspUnit.telegraph ? `<div style="color:#ffb4a2;border:1px solid #d9382a;padding:5px;background:rgba(90,12,16,0.75)"><b>⚠ 正在蓄力【${inspUnit.telegraph.skillName}】：</b>${inspUnit.telegraph.desc}<br/><b>应对：</b>${inspUnit.telegraph.counterHint}</div>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:2px">${stList}</div>
        </aside>`;
    }

    // In-Battle Synergy & Five-Element Cycle Popover
    let infoPopHtml = '';
    if (this.showBattleInfo) {
      const synList =
        st.playerSynergies.length > 0
          ? st.playerSynergies
              .map(
                (s) =>
                  `<div style="color:${s.tier > 0 ? 'var(--gold-bright)' : 'var(--text-dim)'}">• ${s.name} (${s.count})：${s.bonusText}</div>`,
              )
              .join('')
          : `<div style="color:var(--text-dim)">当前未激活阵营羁绊</div>`;
      infoPopHtml = `
        <div class="panel panel-gold battle-info-popover">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b style="color:var(--gold-bright)">五行相克与阵营羁绊</b>
            <button class="btn btn-sm" style="padding:1px 6px" data-act="toggle-battle-info">关闭</button>
          </div>
          <div style="background:rgba(8,12,24,0.85);padding:6px;border:1px solid #304264;line-height:1.5">
            <div><b style="color:#ffd86b">五行克制 (+25% / 被克 -15%)：</b></div>
            <div>金 → 木 → 土 → 水 → 火 → 金</div>
            <div><b style="color:#94b8ff">雷系：</b>破盾效率 +20%，感电传导连锁雷伤！</div>
            <div><b style="color:#78f0c8">站位：</b>坦克前排 -18%伤 · 后排减免 20%群伤 · 同列对位 +12%</div>
          </div>
          <div><b>我方当前羁绊：</b>${synList}</div>
        </div>`;
    }

    let commandHtml = this.battleResult
      ? `<div style="font-size:13px;color:var(--gold-bright)">⚔ 战局已定 · 请查看结算面板</div>`
      : `<div style="font-size:13px;color:var(--gold-bright)">⚡ 战斗演算演出中……（按空格或点击「快进」可立即跳过）</div>`;
    if (isInputReady && activeUnit && activeSkill) {
      const def = DEITIES[activeUnit.deityId];
      const canSk = canCastSkill(activeUnit, 'skill');
      const canUlt = canCastSkill(activeUnit, 'ultimate');
      const armedHint = this.battleConfirmArmed
        ? `✨ 已预选【${activeSkill.name}】— 再点按钮或点击高亮目标确认施放！`
        : `【${activeSkill.name}】${activeSkill.desc}`;
      commandHtml = `
        <div class="battle-actor-head" style="min-width:132px">
          <div style="font-size:14px;font-weight:900;color:${RARITY_INFO[def.rarity].color}">${def.name} 行动</div>
          <div style="font-size:11px;color:var(--gold-bright)">怒气 ${activeUnit.rage}/100 · ${this.battleConfirmArmed ? '再点确认施放' : '点高亮目标出招'}</div>
        </div>
        <div class="mobile-skill-summary">${armedHint}</div>
        <div class="cmd-skills">
          <button class="btn skill-btn ${this.battleSelectedSkill === 'basic' ? 'btn-active' : ''} ${this.battleConfirmArmed === 'basic' ? 'confirm-armed' : ''}" data-act="battle-skill" data-val="basic">
            <div class="sk-head"><span>1·普攻 ${def.basic.name}</span><span style="color:#ffd86b">+${def.basic.rageGain}怒</span></div>
            <div class="sk-desc">${def.basic.desc}</div>
          </button>
          <button class="btn skill-btn ${this.battleSelectedSkill === 'skill' ? 'btn-active' : ''} ${this.battleConfirmArmed === 'skill' ? 'confirm-armed' : ''}" data-act="battle-skill" data-val="skill" ${canSk ? '' : 'disabled'}>
            <div class="sk-head"><span>2·战技 ${def.skill.name}</span><span style="color:#8cd4ff">${this.battleConfirmArmed === 'skill' ? '再点施放' : activeUnit.skillCd > 0 ? `冷却${activeUnit.skillCd}` : '就绪'}</span></div>
            <div class="sk-desc">${def.skill.desc}</div>
          </button>
          <button class="btn skill-btn ${canUlt ? 'ult-ready' : ''} ${this.battleSelectedSkill === 'ultimate' ? 'btn-active' : ''} ${this.battleConfirmArmed === 'ultimate' ? 'confirm-armed' : ''}" data-act="battle-skill" data-val="ultimate" ${canUlt ? '' : 'disabled'}>
            <div class="sk-head"><span>3·★ ${def.ultimate.name}</span><span style="color:#fff0a8">${this.battleConfirmArmed === 'ultimate' ? '再点释放!' : canUlt ? '满怒可发!' : `${activeUnit.rage}%`}</span></div>
            <div class="sk-desc">${def.ultimate.desc}</div>
          </button>
        </div>`;
    }

    let resultModal = '';
    if (this.battleResult) {
      const win = this.battleResult.winner === 'player';
      const rw = this.battleResult.reward;
      const isFinalClear = win && this.battleStage.id === '5-3';
      const lvUpTxt =
        rw?.leveledUpIds && rw.leveledUpIds.length > 0
          ? `<br/><b style="color:#78f0c8">⬆ 实战历练升级：${rw.leveledUpIds.map((id) => `${DEITIES[id].name} Lv.${this.save.roster[id]?.level ?? ''}`).join('、')}！</b>`
          : '';
      resultModal = `
        <div class="modal-backdrop">
          <div class="panel panel-gold modal-card" style="text-align:center">
            <div style="font-size:30px;font-weight:900;color:${win ? 'var(--gold-bright)' : 'var(--crimson)'};letter-spacing:6px">
              ${isFinalClear ? '🏆 洪荒封神 · 通关大捷！' : win ? '⚔ 凯旋大胜' : '💀 阵线受挫'}
            </div>
            <div style="font-size:13px;color:var(--text-dim)">
              ${this.battleStage.name} · 历时 ${this.battleResult.rounds} 回合
            </div>
            ${
              win && rw
                ? `<div class="skill-box" style="text-align:left">
                     <b>战利品结算${rw.firstClear ? '（含首通额外厚礼！）' : ''}：</b><br/>
                     金币 +${rw.gold} · 洪荒灵玉 +${rw.jade} · 灵气丹 +${rw.elixir} · 先天灵石 +${rw.spiritStone} · 道法残卷 +${rw.scroll}
                     ${lvUpTxt}
                     ${rw.bonusPack ? `<br/><b style="color:var(--gold-bright)">🎁 获赠免费高阶卡包：${PACK_TIERS[rw.bonusPack].name} ×1！</b>` : ''}
                   </div>`
                : `<div class="skill-box" style="text-align:left;border-color:var(--crimson)">
                     <b>复盘建议：</b>${this.battleStage.tacticalTip}<br/>
                     无需硬刷等级——尝试调换前后排坦克站位、优先穿刺秒杀后排治疗，或在 Boss 蓄力预兆回合用哪吒/云霄/悟空打断！
                   </div>`
            }
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
              ${win ? `<button class="btn btn-gold" data-act="next-stage">${isFinalClear ? '挑战终局无尽试炼' : '继续下一关'}</button>` : ''}
              <button class="btn btn-jade" data-act="retry-battle">原阵重试</button>
              <button class="btn" data-act="nav" data-val="campaign">调整阵型</button>
              <button class="btn" data-act="nav" data-val="packs">去开卡包</button>
            </div>
          </div>
        </div>`;
    }

    return `
      <section class="battle-hud">
        <div style="display:flex;flex-direction:column">
          <div class="battle-top-bar">
            <div class="battle-top-left">
              <span style="font-weight:900;color:var(--gold-bright)">${this.battleStage.name}</span>
              <span style="font-size:12px;color:var(--text-dim)">第${st.round}回</span>
              <button class="btn btn-sm ${this.showBattleInfo ? 'btn-active' : ''}" data-act="toggle-battle-info">五行/羁绊</button>
            </div>
            <div class="turn-queue">
              <span style="font-size:11px;color:var(--text-dim)">行动序:</span>
              ${queue
                .map(
                  (q, idx) =>
                    `<span class="turn-pip ${q.team} ${idx === 0 ? 'active' : ''}">${DEITIES[q.deityId].name}</span>`,
                )
                .join('')}
            </div>
            <div class="battle-top-ctrls">
              <button class="btn btn-sm ${this.battleAuto ? 'btn-active' : ''}" data-act="toggle-auto">自动:${this.battleAuto ? '开' : '关'}</button>
              <button class="btn btn-sm" data-act="cycle-speed">${this.settings.battleSpeed}x</button>
              <button class="btn btn-sm" data-act="skip-anim">快进</button>
              <button class="btn btn-sm" data-act="modal" data-val="settings">设置</button>
              <button class="btn btn-sm btn-crimson" data-act="nav" data-val="campaign">撤退</button>
            </div>
          </div>
          ${bossBannerHtml}
        </div>

        ${overlaysHtml}
        <div id="battle-preview-pill" class="battle-preview-pill"></div>
        ${inspectorHtml}
        ${infoPopHtml}

        ${
          this.activeUltBanner
            ? `<div class="ult-banner">
                 <div class="ult-banner-title">${this.activeUltBanner.title} · ${this.activeUltBanner.deityName}</div>
                 <div class="ult-banner-skill">【${this.activeUltBanner.skillName}】</div>
               </div>`
            : ''
        }

        <div style="display:flex;flex-direction:column">
          ${
            telegraphingBoss?.telegraph && !this.battleResult
              ? `<div class="telegraph-banner">⚠ ${DEITIES[telegraphingBoss.deityId].name} 预兆【${telegraphingBoss.telegraph.skillName}】：${telegraphingBoss.telegraph.desc}（应对：${telegraphingBoss.telegraph.counterHint}）</div>`
              : ''
          }
          <div class="battle-command-dock">
            ${commandHtml}
          </div>
        </div>
        ${resultModal}
      </section>`;
  }

  /**
   * Zero-teardown in-place DOM update for battle target hover & AoE footprint preview!
   * NEVER rebuilds innerHTML so touch taps are never dropped and CSS animations never reset!
   */
  private syncBattleHoverPreview(): void {
    const st = this.battleState;
    const pill = this.uiLayer.querySelector<HTMLElement>('#battle-preview-pill');
    const overlays = this.uiLayer.querySelectorAll<HTMLElement>('.unit-overlay[data-uid]');
    if (!st || !pill) return;

    const activeUnit = st.activeUid ? st.units.find((u) => u.uid === st.activeUid && u.alive) : null;
    const isInputReady = Boolean(activeUnit && this.eventQueue.length === 0 && !this.battleResult);
    const activeSkill = activeUnit ? getSkillForUnit(activeUnit, this.battleSelectedSkill) : null;
    const validTargets = isInputReady && activeUnit && activeSkill ? getValidTargets(st, activeUnit, activeSkill) : [];
    const validIds = new Set(validTargets.map((v) => v.uid));

    let primary: (typeof validTargets)[0] | null = null;
    if (isInputReady && activeUnit && activeSkill) {
      if (this.hoveredBattleUid && validIds.has(this.hoveredBattleUid)) {
        primary = st.units.find((u) => u.uid === this.hoveredBattleUid && u.alive) ?? null;
      } else if (this.battleConfirmArmed && validTargets.length > 0) {
        primary = validTargets[0];
      }
    }

    if (!primary || !activeUnit || !activeSkill) {
      overlays.forEach((o) => o.classList.remove('targeted'));
      pill.style.display = 'none';
      return;
    }

    const info = previewSkillTargets(st, activeUnit, activeSkill, primary);
    const affectedSet = new Set(info.affectedUids);
    overlays.forEach((o) => {
      o.classList.toggle('targeted', affectedSet.has(o.dataset.uid || ''));
    });

    const tags: string[] = [];
    if (info.elementMod === 'advantage') tags.push(`<span style="color:#70f5b8">克制+25%</span>`);
    else if (info.elementMod === 'resist') tags.push(`<span style="color:#a8b4cc">被克-15%</span>`);
    if (info.sameCol) tags.push(`<span style="color:#ffd86b">同列+12%</span>`);
    if (info.shieldBreaker) tags.push(`<span style="color:#7de3ff">破盾!</span>`);
    if (info.estHeal > 0) tags.push(`<span style="color:#70f5b8">回血~${info.estHeal}</span>`);
    else if (info.estShield > 0) tags.push(`<span style="color:#8cd8ff">护盾~${info.estShield}</span>`);
    else if (info.estMaxDmg > 0) {
      tags.push(
        info.randomHits > 1
          ? `<span style="color:#fff4c8">每段 ${info.estMinDmg}~${info.estMaxDmg} ×${info.randomHits}</span>`
          : `<span style="color:#fff4c8">约 ${info.estMinDmg}~${info.estMaxDmg}</span>`,
      );
    }

    if (tags.length === 0) {
      pill.style.display = 'none';
      return;
    }

    const vis = this.battleVisuals.get(primary.uid);
    const sz = this.getBattleCardSize();
    const ch = primary.isBoss ? Math.round(sz.h * 1.06) : sz.h;
    const px = vis ? vis.x + vis.offsetX + this.fx.shakeX : this.gl.width * 0.5;
    const py = vis ? vis.y + vis.offsetY + this.fx.shakeY : this.gl.height * 0.35;
    // Place pill BELOW Enemy Back-Row cards (slot < 3) so it never collides with Boss Top Bar,
    // and cleanly ABOVE Front-Row / Player cards at z-index 36 (above ALL cards!)
    const showBelow = primary.team === 'enemy' && primary.slot < 3;
    pill.innerHTML = tags.join('<span>·</span>');
    pill.classList.toggle('below', showBelow);
    pill.style.left = `${Math.round(Math.max(100, Math.min(this.gl.width - 100, px)))}px`;
    pill.style.top = `${Math.round(showBelow ? py + ch * 0.5 + 4 : py - ch * 0.5 - 10)}px`;
    pill.style.display = 'flex';
  }

  private renderSettingsModal(): string {
    const s = this.settings;
    return `
      <div class="modal-backdrop">
        <div class="panel panel-gold modal-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b style="font-size:18px;color:var(--gold-bright)">系统与无障碍设置</b>
            <button class="btn btn-sm" data-act="modal" data-val="none">关闭</button>
          </div>
          <div class="skill-box" style="display:flex;flex-direction:column;gap:10px">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>全部静音</span>
              <button class="btn btn-sm ${s.muted ? 'btn-crimson' : ''}" data-act="set-mute">${s.muted ? '已静音' : '开启中'}</button>
            </label>
            <label class="vol-slider-row">
              <span>主音量 (${Math.round(s.masterVol * 100)}%)</span>
              <input type="range" min="0" max="100" value="${Math.round(s.masterVol * 100)}" data-vol="masterVol" />
            </label>
            <label class="vol-slider-row">
              <span>音效音量 (${Math.round(s.sfxVol * 100)}%)</span>
              <input type="range" min="0" max="100" value="${Math.round(s.sfxVol * 100)}" data-vol="sfxVol" />
            </label>
            <label class="vol-slider-row">
              <span>配乐音量 (${Math.round(s.bgmVol * 100)}%)</span>
              <input type="range" min="0" max="100" value="${Math.round(s.bgmVol * 100)}" data-vol="bgmVol" />
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>降低闪光与震动（护眼/晕动保护）</span>
              <button class="btn btn-sm ${s.reducedMotion ? 'btn-active' : ''}" data-act="set-reduced">${s.reducedMotion ? '已开启' : '关闭'}</button>
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>跳过绝技横幅动画</span>
              <button class="btn btn-sm ${s.skipUltCutscene ? 'btn-active' : ''}" data-act="set-skip-ult">${s.skipUltCutscene ? '跳过' : '完整演出'}</button>
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>极速开包揭晓</span>
              <button class="btn btn-sm ${s.fastReveal ? 'btn-active' : ''}" data-act="toggle-fast-reveal">${s.fastReveal ? '极速' : '完整仪式'}</button>
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>图形画质档位</span>
              <div style="display:flex;gap:5px">
                ${(['auto', 'high', 'medium', 'low'] as const)
                  .map(
                    (q) =>
                      `<button class="btn btn-sm ${s.quality === q ? 'btn-active' : ''}" data-act="set-quality" data-val="${q}">${q === 'auto' ? '自动' : q === 'high' ? '高' : q === 'medium' ? '中' : '低'}</button>`,
                  )
                  .join('')}
              </div>
            </label>
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>性能监控浮窗 (FPS / P95 / 分辨率)</span>
              <button class="btn btn-sm ${this.showPerfHud ? 'btn-active' : ''}" data-act="toggle-perf">${this.showPerfHud ? '显示中' : '隐藏'}</button>
            </label>
          </div>
          <div style="font-size:12px;color:var(--text-dim)">
            渲染器：${this.gl.getPerfSnapshot().renderer} · 冷启动加载：${this.coldStartMs}ms · 快捷键：1/2/3技能 · Space快进/翻卡 · A自动 · F变速 · Esc关闭。
          </div>
        </div>
      </div>`;
  }

  private renderSlotsModal(): string {
    const slots = listAllSlots();
    const rows = [0, 1, 2]
      .map((idx) => {
        const d = slots[idx];
        const active = this.save.slotIndex === idx;
        const armedReset = this.confirmResetSlot === idx;
        return `
          <div class="skill-box" style="display:flex;justify-content:space-between;align-items:center;border-color:${active ? 'var(--gold)' : '#2f405f'}">
            <div>
              <b>槽位 ${idx + 1}${active ? '（当前使用）' : ''}</b>
              <div style="font-size:12px;color:var(--text-dim)">
                ${d ? `神将 ${Object.keys(d.roster).length}/16 · 通关 ${d.clearedStages.length} 关 · 金 ${d.gold} · 玉 ${d.jade}` : '空存档（点击新建开荒档）'}
              </div>
            </div>
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm btn-gold" data-act="use-slot" data-val="${idx}">${active ? '继续' : d ? '切换' : '新建'}</button>
              ${d ? `<button class="btn btn-sm btn-crimson" data-act="reset-slot" data-val="${idx}">${armedReset ? '确认重置?' : '重置'}</button>` : ''}
            </div>
          </div>`;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="panel panel-gold modal-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <b style="font-size:18px;color:var(--gold-bright)">本地存档管理（3 独立槽位）</b>
            <button class="btn btn-sm" data-act="modal" data-val="none">关闭</button>
          </div>
          ${rows}
        </div>
      </div>`;
  }

  // ==================== UI EVENT WIRING ====================

  private wireActions(): void {
    // Live volume sliders in Settings modal
    this.uiLayer.querySelectorAll<HTMLInputElement>('input[data-vol]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.vol as 'masterVol' | 'sfxVol' | 'bgmVol';
        this.settings[key] = Math.max(0, Math.min(1, Number(inp.value) / 100));
        this.sound.unlock();
        this.sound.applySettings(this.settings);
        persistSettings(this.settings);
        const lbl = inp.parentElement?.querySelector('span');
        if (lbl) {
          const title = key === 'masterVol' ? '主音量' : key === 'sfxVol' ? '音效音量' : '配乐音量';
          lbl.textContent = `${title} (${inp.value}%)`;
        }
      });
    });

    // Click outside modal-card to dismiss Settings / Slots modals cleanly
    if (this.modal !== 'none') {
      const backdrop = this.uiLayer.querySelector<HTMLElement>('.modal-backdrop');
      backdrop?.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          this.modal = 'none';
          this.confirmResetSlot = null;
          this.renderUi();
        }
      });
    }

    // Battle unit hover preview (ZERO DOM teardown! Touch-safe!) + right-click inspect
    if (this.screen === 'battle') {
      this.uiLayer.querySelectorAll<HTMLElement>('.unit-overlay[data-uid]').forEach((el) => {
        const uid = el.dataset.uid!;
        el.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          if (this.hoveredBattleUid !== uid && this.eventQueue.length === 0 && !this.battleResult) {
            this.hoveredBattleUid = uid;
            if (el.classList.contains('valid-target')) {
              this.sound.play('ui_hover', 0.22);
            }
            this.syncBattleHoverPreview();
          }
        });
        el.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'touch') return;
          if (this.hoveredBattleUid === uid) {
            this.hoveredBattleUid = null;
            this.syncBattleHoverPreview();
          }
        });
        el.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          this.inspectedBattleUid = this.inspectedBattleUid === uid ? null : uid;
          this.sound.play('ui_select', 0.55);
          this.renderUi();
        });
      });
      this.syncBattleHoverPreview();
    }

    // Campaign 2x3 Formation Drag-and-Drop (in addition to click-swap!)
    if (this.screen === 'campaign') {
      this.uiLayer.querySelectorAll<HTMLElement>('.form-slot[data-slot-idx]').forEach((slotEl) => {
        const slotIdx = Number(slotEl.dataset.slotIdx);
        slotEl.addEventListener('dragstart', (e) => {
          if (!this.save.formation[slotIdx]) {
            e.preventDefault();
            return;
          }
          this.draggedFormSlot = slotIdx;
          this.draggedBenchId = null;
          e.dataTransfer?.setData('text/plain', String(slotIdx));
        });
        slotEl.addEventListener('dragover', (e) => {
          e.preventDefault();
          slotEl.classList.add('drag-over');
        });
        slotEl.addEventListener('dragleave', () => slotEl.classList.remove('drag-over'));
        slotEl.addEventListener('drop', (e) => {
          e.preventDefault();
          slotEl.classList.remove('drag-over');
          if (this.draggedFormSlot !== null && this.draggedFormSlot !== slotIdx) {
            const tmp = this.save.formation[this.draggedFormSlot];
            this.save.formation[this.draggedFormSlot] = this.save.formation[slotIdx];
            this.save.formation[slotIdx] = tmp;
            this.draggedFormSlot = null;
            this.selectedFormSlot = null;
            saveSlot(this.save);
            this.sound.play('ui_swoosh', 0.72);
            this.renderUi();
          } else if (this.draggedBenchId) {
            const deployedCount = this.save.formation.filter(Boolean).length;
            const replacing = this.save.formation[slotIdx] !== null;
            if (!replacing && deployedCount >= 5) {
              this.showToast('最多上阵 5 位神将，拖到已有神将格即可直接替换');
            } else {
              this.save.formation[slotIdx] = this.draggedBenchId;
              saveSlot(this.save);
              this.sound.play('ui_select', 0.72);
            }
            this.draggedBenchId = null;
            this.renderUi();
          }
        });
      });
      this.uiLayer.querySelectorAll<HTMLElement>('.bench-chip[data-bench-id]').forEach((bEl) => {
        bEl.addEventListener('dragstart', (e) => {
          this.draggedBenchId = bEl.dataset.benchId || null;
          this.draggedFormSlot = null;
          e.dataTransfer?.setData('text/plain', this.draggedBenchId || '');
        });
      });
    }

    const nodes = this.uiLayer.querySelectorAll<HTMLElement>('[data-act]');
    nodes.forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = el.dataset.act!;
        const val = el.dataset.val || '';
        this.sound.unlock();

        switch (act) {
          case 'nav':
            this.confirmResetSlot = null;
            this.navigate(val as ScreenId);
            break;
          case 'modal':
            this.modal = val as 'none' | 'settings' | 'slots';
            this.confirmResetSlot = null;
            this.sound.play('ui_select', 0.65);
            this.renderUi();
            break;
          case 'pick-pack':
            this.selectPackTier(val as 'bronze' | 'epic' | 'primordial');
            break;
          case 'rip-pack':
            this.triggerPackRip();
            break;
          case 'advance-reveal':
            this.advancePackReveal();
            break;
          case 'skip-reveal':
            this.skipPackReveals();
            break;
          case 'inspect-pull':
            if (val && DEITIES[val]) this.selectedDeityId = val;
            this.inspectFlipped = false;
            this.navigate('roster');
            break;
          case 'pack-again': {
            this.packSession.phase = 'idle';
            this.packSession.ripProgress = 0;
            this.packSession.dissolve = 0;
            // Auto-advance to any remaining free pack tier so players never hit an unexpected Jade prompt!
            if ((this.save.freePacks[this.packSession.tierId] || 0) <= 0) {
              for (const tid of ['primordial', 'epic', 'bronze'] as const) {
                if ((this.save.freePacks[tid] || 0) > 0) {
                  this.packSession.tierId = tid;
                  break;
                }
              }
            }
            this.renderUi();
            break;
          }
          case 'toggle-fast-reveal':
            this.settings.fastReveal = !this.settings.fastReveal;
            persistSettings(this.settings);
            this.renderUi();
            break;
          case 'filter-roster':
            this.rosterFilter = val as 'all' | FactionId;
            this.renderUi();
            break;
          case 'select-deity':
            this.selectedDeityId = val;
            this.inspectFlipped = false;
            this.sound.play('ui_select', 0.65);
            this.renderUi();
            break;
          case 'flip-inspect':
            this.inspectFlipped = !this.inspectFlipped;
            this.sound.play('ui_swoosh', 0.65);
            this.renderUi();
            break;
          case 'toggle-pure-art':
            this.inspectPurePixelMode = !this.inspectPurePixelMode;
            this.renderUi();
            break;
          case 'grow-lv':
          case 'grow-lv5': {
            const res = levelUpDeity(this.save, this.selectedDeityId, act === 'grow-lv5' ? 5 : 1);
            this.sound.play(res.ok ? 'reveal_1' : 'ui_error', 0.75);
            this.showToast(res.msg);
            if (res.ok) {
              saveSlot(this.save);
              const c = this.getInspectCardCenter();
              this.fx.spawnSparks(c.x, c.y, 20, [1, 0.88, 0.45, 1]);
            }
            this.renderUi();
            break;
          }
          case 'grow-star': {
            const res = starUpDeity(this.save, this.selectedDeityId);
            this.sound.play(res.ok ? 'reveal_3' : 'ui_error', 0.8);
            this.showToast(res.msg);
            if (res.ok) {
              saveSlot(this.save);
              const c = this.getInspectCardCenter();
              this.fx.spawnRing(c.x, c.y, 20, 180, [1, 0.85, 0.35, 1], 0.55, 8, true, true);
            }
            this.renderUi();
            break;
          }
          case 'grow-realm': {
            const res = breakthroughDeity(this.save, this.selectedDeityId);
            this.sound.play(res.ok ? 'reveal_4' : 'ui_error', 0.85);
            this.showToast(res.msg);
            if (res.ok) {
              saveSlot(this.save);
              const c = this.getInspectCardCenter();
              this.fx.addShockwave(c.x, c.y, 0.9);
            }
            this.renderUi();
            break;
          }
          case 'grow-skill': {
            const res = upgradeSkillDeity(this.save, this.selectedDeityId);
            this.sound.play(res.ok ? 'reveal_2' : 'ui_error', 0.75);
            this.showToast(res.msg);
            if (res.ok) saveSlot(this.save);
            this.renderUi();
            break;
          }
          case 'campaign-tab':
            this.campaignMobileTab = val === 'formation' ? 'formation' : 'stages';
            this.sound.play('ui_select', 0.6);
            this.renderUi();
            break;
          case 'auto-form': {
            // Smart Auto-Formation: pick top 5 by power, place Tanks/Warriors in Front Row [1,0,2] and Supports/Mages/Assassins in Back Row [3,4,5]!
            const ownedIds = Object.keys(this.save.roster).sort(
              (a, b) => computeDeityStats(this.save.roster[b]).power - computeDeityStats(this.save.roster[a]).power,
            );
            const top5 = ownedIds.slice(0, 5);
            const frontRole = top5.filter((id) => DEITIES[id].role === 'tank' || DEITIES[id].role === 'warrior');
            const backRole = top5.filter((id) => DEITIES[id].role !== 'tank' && DEITIES[id].role !== 'warrior');
            const nextForm: Array<string | null> = [null, null, null, null, null, null];
            const frontOrder = [1, 0, 2];
            const backOrder = [3, 4, 5];
            for (const id of frontRole) {
              const s = frontOrder.find((idx) => !nextForm[idx]) ?? backOrder.find((idx) => !nextForm[idx]);
              if (s !== undefined) nextForm[s] = id;
            }
            for (const id of backRole) {
              const s = backOrder.find((idx) => !nextForm[idx]) ?? frontOrder.find((idx) => !nextForm[idx]);
              if (s !== undefined) nextForm[s] = id;
            }
            this.save.formation = nextForm;
            this.selectedFormSlot = null;
            saveSlot(this.save);
            this.sound.play('ui_swoosh', 0.75);
            this.showToast('已智能编排前后排阵型（坦克护前、输出辅助居后）！');
            this.renderUi();
            break;
          }
          case 'pick-chapter':
            this.selectedChapter = Number(val);
            if (this.selectedChapter === 6) {
              this.selectedStageId = `endless-${this.save.endlessFloor}`;
            } else {
              const first = CAMPAIGN_STAGES.find((s) => s.chapter === this.selectedChapter);
              if (first) this.selectedStageId = first.id;
            }
            this.sound.play('ui_select', 0.65);
            this.renderUi();
            break;
          case 'pick-stage':
            this.selectedStageId = val;
            this.sound.play('ui_select', 0.65);
            this.renderUi();
            break;
          case 'click-form-slot': {
            const slotIdx = Number(val);
            if (this.selectedFormSlot === null) {
              this.selectedFormSlot = slotIdx;
            } else if (this.selectedFormSlot === slotIdx) {
              this.selectedFormSlot = null;
            } else {
              const tmp = this.save.formation[this.selectedFormSlot];
              this.save.formation[this.selectedFormSlot] = this.save.formation[slotIdx];
              this.save.formation[slotIdx] = tmp;
              this.selectedFormSlot = null;
              saveSlot(this.save);
              this.sound.play('ui_swoosh', 0.7);
            }
            this.renderUi();
            break;
          }
          case 'remove-slot': {
            const slotIdx = Number(val);
            if (this.save.formation.filter(Boolean).length <= 1) {
              this.showToast('至少保留 1 名上阵神将');
              return;
            }
            this.save.formation[slotIdx] = null;
            this.selectedFormSlot = null;
            saveSlot(this.save);
            this.renderUi();
            break;
          }
          case 'deploy-bench': {
            const deityId = val;
            const deployedCount = this.save.formation.filter(Boolean).length;
            if (this.selectedFormSlot !== null) {
              const replacing = this.save.formation[this.selectedFormSlot] !== null;
              if (!replacing && deployedCount >= 5) {
                this.showToast('最多上阵 5 位神将，请先选择已有神将阵位替换');
                return;
              }
              this.save.formation[this.selectedFormSlot] = deityId;
              this.selectedFormSlot = null;
            } else {
              if (deployedCount >= 5) {
                this.showToast('阵型已满 5 位，点击某个阵位即可替换');
                return;
              }
              const empty = this.save.formation.findIndex((x) => x === null);
              if (empty >= 0) this.save.formation[empty] = deityId;
            }
            saveSlot(this.save);
            this.sound.play('ui_select', 0.7);
            this.renderUi();
            break;
          }
          case 'start-battle': {
            const st = this.selectedStageId.startsWith('endless-')
              ? buildEndlessStage(Number(this.selectedStageId.replace('endless-', '')) || this.save.endlessFloor)
              : CAMPAIGN_STAGES.find((s) => s.id === this.selectedStageId) || CAMPAIGN_STAGES[0];
            this.startBattle(st);
            break;
          }
          case 'battle-skill':
            this.selectBattleSkill(val as 'basic' | 'skill' | 'ultimate');
            break;
          case 'click-unit':
            this.clickBattleUnit(val);
            break;
          case 'inspect-unit':
            this.inspectedBattleUid = val && this.inspectedBattleUid !== val ? val : null;
            this.sound.play('ui_select', 0.55);
            this.renderUi();
            break;
          case 'toggle-battle-info':
            this.showBattleInfo = !this.showBattleInfo;
            this.sound.play('ui_select', 0.55);
            this.renderUi();
            break;
          case 'toggle-auto':
            this.battleAuto = !this.battleAuto;
            this.sound.play('ui_select', 0.6);
            this.renderUi();
            break;
          case 'cycle-speed':
            this.settings.battleSpeed = this.settings.battleSpeed === 1 ? 2 : this.settings.battleSpeed === 2 ? 3 : 1;
            persistSettings(this.settings);
            this.renderUi();
            break;
          case 'skip-anim':
            this.flushBattleEventsInstant();
            break;
          case 'retry-battle':
            if (this.battleStage) this.startBattle(this.battleStage);
            break;
          case 'next-stage': {
            if (!this.battleStage) return;
            if (this.battleStage.id === '5-3') {
              this.startBattle(buildEndlessStage(this.save.endlessFloor));
            } else if (this.battleStage.id.startsWith('endless-')) {
              this.startBattle(buildEndlessStage(this.save.endlessFloor));
            } else {
              const curIdx = CAMPAIGN_STAGES.findIndex((s) => s.id === this.battleStage!.id);
              const nextSt = CAMPAIGN_STAGES[curIdx + 1];
              if (nextSt) {
                this.selectedChapter = nextSt.chapter;
                this.selectedStageId = nextSt.id;
                this.startBattle(nextSt);
              } else {
                this.navigate('campaign');
              }
            }
            break;
          }
          case 'set-mute':
            this.settings.muted = !this.settings.muted;
            persistSettings(this.settings);
            this.sound.applySettings(this.settings);
            this.renderUi();
            break;
          case 'set-reduced':
            this.settings.reducedMotion = !this.settings.reducedMotion;
            this.fx.reducedMotion = this.settings.reducedMotion;
            persistSettings(this.settings);
            this.renderUi();
            break;
          case 'set-skip-ult':
            this.settings.skipUltCutscene = !this.settings.skipUltCutscene;
            persistSettings(this.settings);
            this.renderUi();
            break;
          case 'set-quality':
            this.settings.quality = val as SettingsData['quality'];
            persistSettings(this.settings);
            this.gl.applySettings(this.settings);
            this.renderUi();
            break;
          case 'toggle-perf':
            this.showPerfHud = !this.showPerfHud;
            this.renderUi();
            break;
          case 'use-slot': {
            const idx = Number(val);
            setActiveSlotIndex(idx);
            this.save = loadOrCreateSlot(idx);
            this.modal = 'none';
            this.confirmResetSlot = null;
            this.selectedChapter = 1;
            this.selectedStageId = '1-1';
            this.selectedFormSlot = null;
            this.showToast(`已切换至存档槽位 ${idx + 1}`);
            this.renderUi();
            break;
          }
          case 'reset-slot': {
            const idx = Number(val);
            if (this.confirmResetSlot !== idx) {
              this.confirmResetSlot = idx;
              this.showToast(`再次点击「确认重置?」将清空槽位 ${idx + 1}`);
              this.renderUi();
              return;
            }
            this.confirmResetSlot = null;
            deleteSlot(idx);
            const fresh = createFreshSave(idx);
            saveSlot(fresh);
            if (this.save.slotIndex === idx) {
              this.save = fresh;
              this.selectedChapter = 1;
              this.selectedStageId = '1-1';
              this.selectedFormSlot = null;
            }
            this.showToast(`存档槽位 ${idx + 1} 已重置为干净新档`);
            this.renderUi();
            break;
          }
        }
      });
    });
  }

  public getPerfSnapshot(): PerfSnapshot & { coldStartMs: number } {
    return { ...this.gl.getPerfSnapshot(), coldStartMs: this.coldStartMs };
  }

  /**
   * Executes a deterministic 10-seed live production-bundle Strategy Proof on Boss 2-3:
   * identical squad, level, stars, and seeds — ONLY formation, targeting & Boss telegraph interruption change!
   */
  public runStrategyProof(): {
    stageId: string;
    squadLevel: number;
    seedsCount: number;
    naiveBadPos: { wins: number; winRate: number; avgRemainHpPct: number };
    tacticalGoodPos: { wins: number; winRate: number; avgRemainHpPct: number };
    verifiedAdvantage: boolean;
  } {
    const bossStage = CAMPAIGN_STAGES.find((s) => s.id === '2-3')!;
    const squadIds = ['zhu_bajie', 'nezha', 'yang_jian', 'yunxiao', 'baize'];
    const roster: Record<string, { id: string; level: number; xp: number; stars: number; shards: number; realm: number; skillLv: number }> = {};
    for (const id of squadIds) {
      roster[id] = { id, level: 6, xp: 0, stars: 1, shards: 0, realm: 0, skillLv: 1 };
    }
    const badForm: Array<string | null> = ['baize', 'yang_jian', 'yunxiao', 'nezha', 'zhu_bajie', null];
    const goodForm: Array<string | null> = ['nezha', 'zhu_bajie', null, 'yang_jian', 'yunxiao', 'baize'];
    const seeds = [101, 202, 303, 404, 505, 606, 707, 808, 909, 1010];

    const simOne = (form: Array<string | null>, mode: 'naive' | 'tactical', seed: number) => {
      const { state } = createBattleState(bossStage, form, roster, seed);
      let guard = 0;
      while (state.phase !== 'finished' && guard++ < 160) {
        const act = pickAutoPlayerAction(state, mode);
        submitPlayerAction(state, act.skillKind, act.targetUid);
      }
      const remain =
        state.units.filter((u) => u.team === 'player' && u.alive).reduce((acc, u) => acc + u.hp / u.maxHp, 0) / 5;
      return { won: state.winner === 'player', remain };
    };

    let badWins = 0;
    let goodWins = 0;
    let badHp = 0;
    let goodHp = 0;
    for (const s of seeds) {
      const rb = simOne(badForm, 'naive', s);
      const rg = simOne(goodForm, 'tactical', s);
      if (rb.won) badWins++;
      if (rg.won) goodWins++;
      badHp += rb.remain;
      goodHp += rg.remain;
    }
    return {
      stageId: bossStage.id,
      squadLevel: 6,
      seedsCount: seeds.length,
      naiveBadPos: {
        wins: badWins,
        winRate: Number((badWins / seeds.length).toFixed(2)),
        avgRemainHpPct: Number(((badHp / seeds.length) * 100).toFixed(1)),
      },
      tacticalGoodPos: {
        wins: goodWins,
        winRate: Number((goodWins / seeds.length).toFixed(2)),
        avgRemainHpPct: Number(((goodHp / seeds.length) * 100).toFixed(1)),
      },
      verifiedAdvantage: goodWins >= badWins + 5 && goodWins >= 7,
    };
  }
}
