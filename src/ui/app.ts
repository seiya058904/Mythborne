import { GamePanel, type PanelKind } from './panels';
import { Vault } from './vault';
import { CampaignView } from './campaign';
import { sanctum, showcaseLabel } from './sanctum';
import { CollectionView } from './collection';
import { alertDot, fmt, icon, seal, token } from './insignia';
import { availableGrowth } from '../engine/growth';
import { accessibleStages, stagePrizes } from '../engine/campaignPlan';
import { BattlePresentation } from './battlePresentation';
import { SoundEngine, type SkillSfxTier } from '../audio/soundEngine';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { DEITIES, DEITY_PATH_INFO, ELEMENT_INFO, RARITY_INFO } from '../data/deities';
import { PACK_TIERS } from '../data/packs';
import {
  PATH_INFO,
  TREASURE_PACK_TIERS,
  TREASURE_TIER_INFO,
  TREASURES,
} from '../data/treasures';
import {
  createBattleState,
  executeArenaRound,
  getShieldTotal,
  autoPlanSteps,
  playCard,
  previewCardPlay,
  simulateFullBattle,
  tuckCard,
} from '../engine/battleEngine';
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
import { BattleChoreographer, type FloatingCallout, type UnitVisualState } from '../render/choreographer';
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
      statuses: u.statuses.map(s => ({ ...s })),
    }])),
  };
}

type ScreenId = 'title' | 'packs' | 'roster' | 'treasures' | 'campaign' | 'battle' | 'scrolls';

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
  private modal: 'none' | PanelKind = 'none';
  private panel=new GamePanel();
  public showPerfHud = false;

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
  private titleTurn = 0;
  private titleDirection = 1;

  private changeShowcase(direction: number) {
    this.titleDirection=direction;
    this.titleTimer=0;
    this.titleTurn=this.settings.reducedMotion?0:.48;
    this.titleShowcaseIdx=(this.titleShowcaseIdx+direction+this.titleShowcaseList.length)%this.titleShowcaseList.length;
    const label = document.getElementById('title-showcase-label');
    if (label) label.innerHTML=showcaseLabel(this.titleShowcaseList[this.titleShowcaseIdx]);
  }

  // Pack / Treasure Vault Altar
  private packSession = new Vault();

  // Roster & Treasure Collection Inspect State
  private book = new CollectionView();
  private inspectFlipAngle = 0;
  private showcaseBox: DOMRect | null = null;
  private showcaseWatcher = new ResizeObserver(() => this.measureShowcase());
  private measureShowcase() {
    this.showcaseBox = document.getElementById('showpiece-slot')?.getBoundingClientRect() ?? null;
  }
  private inspectTiltX = 0;
  private inspectTiltY = 0;

  // Campaign, Formation & Deck Editor
  private campaign = new CampaignView();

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
  // UI is driven by dispatched events at every speed, including fast forward.
  private presentationSnap: ReturnType<typeof presentationSnapshot> | null = null;
  private hudDirty = false;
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
  private presentation = new BattlePresentation();
  private cardSearch: ReturnType<typeof autoPlanSteps> | null = null;

  public async init(): Promise<void> {
    this.settings = loadSettings();
    this.save = loadOrCreateSlot(getActiveSlotIndex());
    this.campaign.reset(this.save);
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
    this.bindGlobalEvents();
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

  private bindGlobalEvents(): void {
    window.addEventListener('resize', () => {
      this.gl.resize();
      this.measureShowcase();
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

    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'F3') {
        e.preventDefault();
        this.togglePerf();
        if (this.modal==='settings') this.panel.refresh(this);
      } else if (this.modal!=='none') {
        return;
      } else if (e.key === 'Escape' && ['roster','treasures','scrolls'].includes(this.screen)) {
        if (!this.book.back(this)) this.navigate('campaign');
      } else if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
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
        this.packSession.advance(this);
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
    this.showPerfHud=!this.showPerfHud;
    document.getElementById('perf-hud')?.remove();
    if (this.showPerfHud) this.uiLayer.insertAdjacentHTML('beforeend','<div id="perf-hud"></div>');
  }

  public switchSave(slot:number) {
    const selected=loadOrCreateSlot(slot);
    if (slotIssue(slot)) { this.showToast('此存档暂时无法载入'); return; }
    const remembered=setActiveSlotIndex(slot);
    this.save=selected;
    this.campaign.reset(this.save);
    this.dismissPanel();
    this.navigate('title');
    this.showToast(remembered?`已载入本地存档 ${slot+1}`:'已载入，未能记住选中的存档。');
  }

  private openPanel(tab:PanelKind) {
    this.modal=tab;
    this.panel.show(tab,this);
  }

  public dismissPanel() {
    this.modal='none';
    this.panel.hide();
    const mode=this.uiLayer.querySelector<HTMLButtonElement>('[data-plan="mode"]');
    if (mode) {
      mode.setAttribute('aria-pressed',String(this.settings.autoPlayCards));
      mode.textContent=this.settings.autoPlayCards?'智能出牌':'手动出牌';
    }
    if (this.screen==='battle') {
      this.syncControls();
      this.syncBattleHud();
    }
  }

  private syncControls() {
    const btn=document.getElementById('btn-toggle-auto');
    if (btn) {
      btn.classList.toggle('btn-gold',this.battleAutoPlay);
      btn.setAttribute('aria-pressed',String(this.battleAutoPlay));
      btn.textContent=this.battleAutoPlay?'智能出牌':'手动出牌';
    }
    this.uiLayer.querySelectorAll<HTMLElement>('[data-set-speed]').forEach(b=>{
      const active=Number(b.dataset.setSpeed)===this.settings.battleSpeed;
      b.classList.toggle('btn-gold',active);
      b.setAttribute('aria-pressed',String(active));
    });
  }

  public setAutoPlay(auto:boolean) {
    this.cardSearch = null;
    this.battleAutoPlay = auto;
    this.settings.autoPlayCards = auto;
    persistSettings(this.settings);
  }

  public seek(kind: 'deity' | 'treasure') {
    this.packSession.mode = kind;
    this.navigate('packs');
  }

  public seekScroll(id:string) {
    const stage=accessibleStages(this.save).find(st=>stagePrizes(this.save,st).unlocks.some(sc=>sc.id===id));
    this.campaign.select(stage?.id??'5-3');
    this.campaign.tab='deck';
    this.navigate('campaign');
    this.showToast(stage?`通关 ${stage.id} 可获得这张秘卷`:'先通关 5-3，再挑战无尽试炼。');
  }

  public navigate(next: ScreenId, options?: Parameters<CollectionView['open']>[2]): void {
    if (next==='roster'||next==='treasures'||next==='scrolls') {
      this.book.open(this.save, next==='roster'?'deity':next==='treasures'?'treasure':'scroll', options);
      this.inspectFlipAngle = 0;
    }
    this.presentation.clear();
    this.cardSearch = null;
    this.screen = next;
    this.modal = 'none';
    this.inspectedBattleUid = null;
    this.hoveredCardPreview = null;
    this.fx.clear();
    this.fxTextLayer.replaceChildren();
    this.toastLayer.replaceChildren();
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
    if (next === 'packs') this.packSession.reset();
    this.sound.play('ui_tab', 0.6);
    this.renderUi();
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

    this.presentation.clear();
    this.cardSearch = null;
    this.battleStage = stage;
    this.battleSessionSeq += 1;
    this.battleToken = `${stage.id}_${Date.now()}_${seed}`;
    this.battleResult = null;
    this.presentationSnap = null;
    this.autoCardsThisRound = 0;
    this.autoPlayCooldown = this.settings.battleSpeed === 3 ? 0.12 : 0.8 / this.settings.battleSpeed;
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
      const pos = this.getSlotScreenPos(u.team, this.getDisplayUnit(u).slot);
      v.baseX = pos.x;
      v.baseY = pos.y;
    }
  }

  private getDisplayUnit(u: BattleUnit) {
    if (this.presentationSnap && this.choreo.isBusy()) {
      const snap = this.presentationSnap.units.get(u.uid);
      if (snap) return snap;
    }
    return {
      slot: u.slot,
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
        du.shield = ev.shieldAfter ?? Math.min(Math.round(du.maxHp * 0.48), du.shield + ev.amount);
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
        if (ev.statusesAfter) {
          du.statuses = ev.statusesAfter;
          du.shield = du.statuses.find(s => s.kind === 'shield')?.value ?? 0;
        }
        else if (!ev.applied) du.statuses = du.statuses.filter(s => s.kind !== ev.kind);
        else if (ev.kind !== 'shield' && !du.statuses.some(s => s.kind === ev.kind)) {
          du.statuses.push({ id: `snap_${ev.kind}`, kind: ev.kind, turns: 1, stacks: 1, value: 0, sourceId: 'snap' });
        }
        dirty = true;
      }
    } else if (ev.type === 'reposition') {
      const a = snap.units.get(ev.uidA);
      const b = ev.uidB ? snap.units.get(ev.uidB) : null;
      if (a) a.slot = ev.slotA;
      if (b) b.slot = ev.slotB;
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
      if (this.screen === 'battle' && sessionSeq === this.battleSessionSeq) {
        this.handFan.setCardInFlight(card.uid, false);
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
    this.cardSearch = null;
    this.presentationSnap = presentationSnapshot(this.battleState);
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
    this.choreo.enqueue(res.events);
    this.syncBattleHud();
  }

  public handleTuckCard(cardUid: string): void {
    if (this.screen !== 'battle' || !this.battleState || this.battleState.phase !== 'player_planning' || this.choreo.isBusy()) return;
    this.cardSearch = null;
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
    this.cardSearch = null;
    this.sound.playWarDrum(0.55);
    this.hoveredCardUid = null;
    this.hoveredCardPreview = null;
    this.autoCardsThisRound = 0;
    this.handFan.hideTargetingArc();
    this.presentationSnap = presentationSnapshot(this.battleState);
    const events = executeArenaRound(this.battleState);
    this.choreo.enqueue(events);
    this.syncBattleHud();
  }

  private makeChoreoCallbacks() {
    return {
      onFloatingText: (c: FloatingCallout) => {
        if (this.screen === 'battle' && !this.battleResult) this.presentation.callout(this.fxTextLayer, c, this.gl.width, this.gl.height);
      },
      onAudioCue: (cue: 'charge' | 'swing' | 'impact', vfx: SignatureVfxId, tier: Exclude<SkillSfxTier, 'treasure'>) => {
        this.sound.playBattleCue(cue, vfx, tier);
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
        this.presentation.clear();
        let reward: ClaimedRewardSummary | undefined;
        if (winner === 'player' && this.battleStage) {
          reward = claimBattleVictory(this.save, this.battleStage, this.battleToken);
        }
        this.battleResult = { winner, rounds, report, reward };
        this.renderUi();
      },
      onStateVisualDirty: () => {
        this.layoutBattleVisuals();
        this.hudDirty = true;
      },
      onEventDispatched: (ev: BattleEvent) => {
        if (ev.type === 'cast' || ev.type === 'card_played') this.presentation.beginAction();
        this.applyPresentationEvent(ev);
      },
    };
  }

  // ============================================================================
  // FRAME LOOP & WEBGL2 SCENE SUBMISSION
  // ============================================================================

  private loop(now: number): void {
    const frameMs = Math.max(1, now - this.lastRaf);
    const dtMs = Math.min(100, frameMs);
    this.lastRaf = now;
    const dt = dtMs / 1000;
    this.time += dt;
    this.gl.recordFrameMs(frameMs);

    this.updateState(dt);
    this.renderWebGL();

    requestAnimationFrame((t) => this.loop(t));
  }

  private updateState(dt: number): void {
    if (this.screen !== 'battle' || !this.battleState) this.fx.update(dt);

    // Ambient floating dust motes on battlefield
    if (this.screen==='battle' && this.modal!=='none') return;
    this.ambientTimer += dt;
    if (this.ambientTimer > (this.screen === 'battle' ? 0.24 : 0.55)) {
      this.ambientTimer = 0;
      const sc = this.screen === 'battle' && this.battleState ? this.battleState.scene : 'primordial_chaos';
      this.fx.spawnAmbientMote(this.gl.width, this.gl.height, sc);
    }

    if (this.screen === 'title') {
      this.titleTurn=Math.max(0,this.titleTurn-dt);
      if (this.modal==='none' && !this.settings.reducedMotion && !document.querySelector('.home-relic:is(:hover,:focus-within)')) {
        this.titleTimer+=dt;
        if (this.titleTimer>=8) this.changeShowcase(1);
      }
    }

    if (this.screen === 'roster' || this.screen === 'treasures') {
      const targetFlip = this.book.flipped ? Math.PI : 0;
      this.inspectFlipAngle += (targetFlip - this.inspectFlipAngle) * Math.min(1, dt * 10);
      const tX = this.book.pixel || this.settings.reducedMotion ? 0 : this.normPtrX * 0.28;
      const tY = this.book.pixel || this.settings.reducedMotion ? 0 : -this.normPtrY * 0.22;
      this.inspectTiltX += (tX - this.inspectTiltX) * Math.min(1, dt * 9);
      this.inspectTiltY += (tY - this.inspectTiltY) * Math.min(1, dt * 9);
    }

    if (this.screen === 'packs' && this.modal==='none') this.packSession.update(dt,this);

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
      this.presentation.sync(this.choreo.activeBanner, this.gl, this.settings, dt);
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

      this.choreo.advanceUnits(this.battleVisuals, uid => {
        const unit = this.battleState!.units.find(u => u.uid === uid);
        return !!unit && this.getDisplayUnit(unit).alive;
      });
      if (this.hudDirty) this.syncBattleHud();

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
          const search = this.cardSearch ??= autoPlanSteps(this.battleState);
          const until = performance.now() + 1.8;
          let step = search.next();
          while (!step.done && performance.now() < until) step = search.next();
          if (!step.done) { this.syncBattleOverlayPositions(); return; }
          this.cardSearch = null;
          const nextCard = this.autoCardsThisRound < 8 ? step.value.sequence[0] : null;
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
        hud.textContent = `近 ${snap.sampleCount} 帧 | FPS ${snap.fps} | 均值 ${snap.avgMs}ms | P95 ${snap.p95Ms}ms | P99 ${snap.p99Ms}ms | >33.4ms ${snap.longFrames33} | >50ms ${snap.longFrames50} | ${snap.qualityTier}`;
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
        scrollId: string;
        propId: string;
        color: [number, number, number];
        isEnemy: boolean;
      }> = [];
      if (dispAG.playerArray) {
        const av = this.battleVisuals.get(dispAG.playerArray.anchorUid);
        activeArrays.push({
          cx: gl.width * 0.5,
          cy: gl.height * 0.62,
          anchorX: (av ? av.x : gl.width * 0.5),
          anchorY: (av ? av.y : gl.height * 0.62),
          scrollId: dispAG.playerArray.scrollId,
          propId: dispAG.playerArray.propId,
          color: [1.0, 0.84, 0.36],
          isEnemy: false,
        });
      }
      if (dispAG.enemyArray) {
        const av = this.battleVisuals.get(dispAG.enemyArray.anchorUid);
        activeArrays.push({
          cx: gl.width * 0.5,
          cy: gl.height * 0.29,
          anchorX: (av ? av.x : gl.width * 0.5),
          anchorY: (av ? av.y : gl.height * 0.29),
          scrollId: dispAG.enemyArray.scrollId,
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
            x: (gh.x - gl.width * 0.5) * this.choreo.camZoom + gl.width * 0.5 + this.choreo.camOffX + shakeX,
            y: (gh.y - gl.height * 0.5) * this.choreo.camZoom + gl.height * 0.5 + this.choreo.camOffY + shakeY,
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
          tiltX: v.tiltX + (this.settings.reducedMotion ? 0 : this.normPtrX * 0.08),
          tiltY: v.tiltY - (this.settings.reducedMotion ? 0 : this.normPtrY * 0.06),
          flip: 0,
          roll: v.roll,
          lift: v.lift + (du.plannedAction === 'exclusive' ? 0.35 : 0),
          hover: this.inspectedBattleUid === u.uid ? 0.9 : 0,
          seed: v.seed,
          hitFlash: v.hitFlash,
          activeGlow: du.plannedAction === 'exclusive' ? 0.95 : du.plannedAction === 'ultimate' ? 0.55 : 0,
          telegraph: u.team === 'enemy' && du.intent?.isDanger ? 0.85 : 0,
          dangerGlow: u.team === 'player' && dangerSlots.has(du.slot) ? 0.9 : 0,
          anchorGlow: isAnchor ? 1.0 : 0,
          dim: isDim,
          dissolve: v.dissolve,
          frameColor: frameCol,
          elemColor: elemCol,
        });
      }

      if (this.choreo.actingUid) {
        const caster = cards.findIndex(c => c.id === this.choreo.actingUid);
        if (caster >= 0 && caster < cards.length - 1) cards.push(...cards.splice(caster, 1));
      }
      gl.drawCards(cards, this.time);
      this.fx.submitOverlayFx(gl, this.time);
      gl.drawParallaxForeground(st.scene, this.time, shakeX, shakeY, this.normPtrX * 0.5, this.normPtrY * 0.5, this.choreo.camZoom, this.choreo.camOffX, this.choreo.camOffY);
    } else {
      if (this.screen==='campaign') {
        const scene = this.campaign.backdrop;
        gl.drawParallaxBattlefield(scene,this.time,0,0,this.normPtrX*.66,this.normPtrY*.66);
        gl.drawParallaxForeground(scene,this.time,0,0,this.normPtrX*.66,this.normPtrY*.66);
      } else gl.drawSanctum(this.time, this.normPtrX, this.normPtrY, this.screen);

      if (this.screen === 'title') {
        const show = this.titleShowcaseList[this.titleShowcaseIdx];
        const box=this.showcaseBox;
        if (box && box.width>0) {
          const ratio=show.kind==='treasure'?96/112:108/136;
          const h=Math.min(box.height,box.width/ratio), idle=this.settings.reducedMotion?0:1;
          const ease=(this.titleTurn/.48)**3;
          const x=box.left+box.width/2+ease*h*this.titleDirection*.23;
          const y=box.top+box.height/2+Math.sin(this.time*1.9)*h*.015*idle;
          const card=this.makeShowcaseCardItem(show.kind,show.id,x,y,h*ratio,h,
            (this.normPtrX*.26+Math.sin(this.time*.85)*.095)*idle,(-this.normPtrY*.2+Math.cos(this.time*.7)*.055)*idle,
            this.titleDirection*ease*1.42,false);
          card.lift+=ease*.15;
          gl.drawCards([card],this.time);
        }
      } else if (this.screen === 'roster' || this.screen === 'treasures') {
        const box = this.showcaseBox, k = this.screen==='roster' ? 'deity' : 'treasure';
        if (box && box.width > 0 && box.height > 0) {
          const ratio = k==='deity' ? 108/136 : 96/112;
          const h = Math.min(box.height, box.width / ratio);
          const bloom = this.settings.reducedMotion || this.book.pixel ? 0 : Math.sin(this.time * 1.85)*h*.012;
          gl.drawCards([this.makeShowcaseCardItem(k,this.book.id,box.left+box.width/2,box.top+box.height/2+bloom,
            h*ratio,h,this.inspectTiltX,this.inspectTiltY,this.inspectFlipAngle,this.book.pixel)],this.time);
        }
      } else if (this.screen === 'packs') {
        const ps = this.packSession;
        const rect=this.showcaseBox;
        const cx=rect?rect.left+rect.width/2:gl.width/2;
        const cy=rect?rect.top+rect.height/2:gl.height/2;
        const tilt=this.settings.reducedMotion ? 0:1;
        if (rect?.height && (ps.phase==='idle'||ps.phase==='ripping')) {
          const packH = Math.min(rect.height,rect.width*92/64);
          const packW = packH * (64 / 92);
          const tierNum = ps.tierNum;
          const packItem: PackRenderItem = {
            tierKey: tierNum === 0 ? 'pack_bronze' : tierNum === 1 ? 'pack_epic' : 'pack_primordial',
            tierNum,
            x: cx,
            y: cy,
            w: packW,
            h: packH,
            tiltX: this.normPtrX * 0.22 * tilt,
            tiltY: -this.normPtrY * 0.16 * tilt,
            roll: ps.ripProgress * 0.08,
            lift: 0.35 + ps.ripProgress * 0.4,
            rip: ps.ripProgress,
            dissolve: ps.dissolve,
            glowCol: tierNum === 0 ? [0.62, 0.80, 0.76] : tierNum === 1 ? [0.76, 0.50, 1.0] : [1.0, 0.82, 0.36],
          };
          gl.drawPacks([packItem], this.time);
        } else if (rect?.height && ps.phase === 'revealing' && ps.items[ps.revealIdx]) {
          const it = ps.items[ps.revealIdx];
          const cardH = Math.min(rect.height,rect.width*(it.kind==='treasure'?112/96:136/108));
          const cardW = cardH * (it.kind === 'treasure' ? 96 / 112 : 108 / 136);
          gl.drawCards(
            [this.makeShowcaseCardItem(it.kind, it.id, cx, cy, cardW, cardH, this.normPtrX * 0.24 * tilt, -this.normPtrY * 0.18 * tilt, ps.cardFlip, false)],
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

  public renderUi(): void {
    const parts: string[] = [];
    if (this.screen !== 'title' && this.screen !== 'battle') {
      parts.push(this.renderTopNav());
    }
    if (this.screen === 'title') parts.push(sanctum(this.save,this.campaign.current(this.save),this.titleShowcaseList[this.titleShowcaseIdx]));
    else if (this.screen === 'packs') parts.push(this.packSession.render(this));
    else if (['roster','treasures','scrolls'].includes(this.screen)) parts.push(this.book.render(this.gl,this.save));
    else if (this.screen === 'campaign') parts.push(this.campaign.render(this));
    else if (this.screen === 'battle') parts.push(this.renderBattleScreen());

    if (this.showPerfHud) parts.push('<div id="perf-hud"></div>');
    const issue = slotIssue(this.save.slotIndex);
    if (issue) parts.push(`<aside class="save-warning" role="alert">${issue}</aside>`);
    const root = this.uiLayer;
    const entering = root.dataset.screen!==this.screen;
    const scroll = new Map([...root.querySelectorAll<HTMLElement>('[data-scroll]')].map(el=>[el.dataset.scroll,[el.scrollTop,el.scrollLeft]]));
    const focused = document.activeElement;
    const selectors = focused instanceof HTMLElement && root.contains(focused) ?
      (focused.id ? '#' + CSS.escape(focused.id) : [...focused.attributes].filter(a=>a.name.startsWith('data-'))
        .map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join('')) : '';
    root.dataset.screen = this.screen;
    document.body.classList.toggle('calm',this.settings.reducedMotion);
    root.innerHTML = parts.join('');
    this.bindUiEvents();
    if (!entering) {
      root.querySelectorAll<HTMLElement>('[data-scroll]').forEach(el=>{
        const prev = scroll.get(el.dataset.scroll);
        if (prev) { el.scrollTop=prev[0]; el.scrollLeft=prev[1]; }
      });
      if (selectors) root.querySelector<HTMLElement>(selectors)?.focus({preventScroll:true});
    } else if (!this.settings.reducedMotion) {
      root.querySelector('.workbench')?.animate([{ opacity:.2, transform:'translateY(7px)' },{ opacity:1, transform:'translateY(0)' }],190);
    }
    this.showcaseWatcher.disconnect();
    const stand = document.getElementById('showpiece-slot');
    if (stand) this.showcaseWatcher.observe(stand);
    this.measureShowcase();

    if (this.screen === 'battle' && this.battleState) {
      this.battleUnitDomMap.clear();
      this.mountBattleUnitOverlays();
      this.syncBattleHud();
    }
  }

  private renderTopNav(): string {
    const s = this.save;
    const total = [...Object.values(s.freePacks),...Object.values(s.freeTreasurePacks)].reduce((a,b)=>a+b,0);
    const tabs = [['campaign','出征'],['packs','寻仙'],['roster','神将'],['treasures','灵宝']] as const;
    const growth = {
      campaign:false, packs:false,
      roster: Object.keys(s.roster).some(id => availableGrowth(s,'deity',id).length),
      treasures: Object.keys(s.treasures).some(id => availableGrowth(s,'treasure',id).length),
    };
    const active = this.screen==='scrolls'?'campaign':this.screen;
    return `<header class="court interactive">
      <button class="wordmark" data-nav="title" aria-label="返回首页">封神录${seal('洪荒')}</button>
      <nav aria-label="主导航">${tabs.map(([id,name])=>`<button class="nav-tab ${active===id?'active':''}" data-nav="${id}" ${active===id?'aria-current="page"':''}>
        ${icon(id)}${name}${id==='packs'&&total?`<span class="free-badge">${total}</span>`:growth[id]?alertDot('可成长'):''}</button>`).join('')}</nav>
      <div class="funds"><span title="金币">${token('gold')}${fmt(s.gold)}</span><span title="灵玉">${token('jade')}${fmt(s.jade)}</span></div>
      <button class="quiet cog" data-open-modal="settings" aria-label="设置">${icon('settings')}</button>
    </header>`;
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
            <button class="btn btn-xs ${this.battleAutoPlay ? 'btn-gold' : ''}" id="btn-toggle-auto">${this.battleAutoPlay ? '智能出牌' : '手动出牌'}</button>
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
      const sx = (v.x - w * 0.5) * zoom + w * 0.5 + this.choreo.camOffX + this.fx.shakeX;
      const sy = (v.y - h * 0.5) * zoom + h * 0.5 + this.choreo.camOffY + this.fx.shakeY;
      const mult = (u.isBoss ? 1.12 : 1.0) * zoom;
      el.classList.toggle('in-action', u.uid === this.choreo.actingUid);
      el.classList.toggle('out-of-focus', this.choreo.highlighting && u.uid !== this.choreo.focusTargetUid);
      el.classList.toggle('contact-target', u.uid === this.choreo.focusTargetUid);
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
      el.style.width = `${(baseW * mult).toFixed(1)}px`;
      el.style.height = `${(baseH * mult).toFixed(1)}px`;
    }
  }

  private syncBattleHud(): void {
    this.hudDirty = false;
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
        this.openPanel(el.dataset.openModal as PanelKind);
      });
    });

    this.uiLayer.querySelectorAll<HTMLButtonElement>('[data-show]').forEach(el=>el.onclick=()=>{
      if (el.dataset.show==='open') {
        const o=this.titleShowcaseList[this.titleShowcaseIdx];
        this.navigate(o.kind==='deity'?'roster':'treasures',{focus:o.id});
      } else {
        this.changeShowcase(el.dataset.show==='next'?1:-1);
        this.sound.playCardLift();
      }
    });

    if (this.screen==='packs') this.packSession.bind(this);
    this.book.bind(this.uiLayer,this);

    if (this.screen === 'campaign') this.campaign.bind(this);

    // Battle Screen Controls (in-place toggle so active cinematic banners & HandFan drag state are NEVER wiped!)
    document.getElementById('btn-execute-arena')?.addEventListener('click', () => this.handleExecuteArena());
    document.getElementById('btn-toggle-auto')?.addEventListener('click', () => {
      this.setAutoPlay(!this.battleAutoPlay);
      this.syncControls();
    });
    this.uiLayer.querySelectorAll<HTMLElement>('[data-set-speed]').forEach(el => {
      el.onclick=()=>{
        this.settings.battleSpeed=Number(el.dataset.setSpeed) as 1|2|3;
        persistSettings(this.settings);
        this.syncControls();
      };
    });
    document.getElementById('btn-retreat')?.addEventListener('click', () => this.openPanel('retreat'));
    document.getElementById('btn-retry-battle')?.addEventListener('click', () => {
      if (this.battleStage) this.startBattle(this.battleStage);
    });
    for (const id of ['btn-open-draw-pile','btn-open-exhaust-pile']) {
      document.getElementById(id)?.addEventListener('click',()=>this.openPanel('piles'));
    }
  }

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
