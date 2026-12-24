import { DEITIES, DEITY_PATH_INFO } from '../data/deities';
import { SCROLL_CATEGORY_INFO } from '../data/scrolls';
import { MERIT_BADGE_INFO, TREASURES, TREASURE_TIER_INFO } from '../data/treasures';
import { previewCardPlay } from '../engine/battleEngine';
import type { BattleState, CardPlayPreview, CombatCardInstance } from '../types';
import {
  CardTargetingArcOverlay,
  getCardAccentHex,
  type CardFlightRect,
  type CardTargetPoint,
} from './cardFlight';

export interface AtlasFrameMap {
  deities: Record<string, { x: number; y: number; w: number; h: number }>;
  deityW: number;
  deityH: number;
  treasures: Record<string, { x: number; y: number; w: number; h: number }>;
  treasureW: number;
  treasureH: number;
}

export interface HandFanCallbacks {
  onHoverCard: (cardUid: string | null, preview: CardPlayPreview | null) => void;
  onPlayCard: (cardUid: string) => void;
  onTuckCard: (cardUid: string) => void;
  onCardHoverSfx: () => void;
  // Optional Slay-the-Spire-2 audio, targeting & continuous card-flight hooks
  onHoverCardSfx?: (slotIdx: number, total: number) => void;
  onCardLiftSfx?: () => void;
  onCastReadySfx?: () => void;
  onCardDealSfx?: (count: number) => void;
  getTargetPoints?: (
    preview: CardPlayPreview,
  ) => Array<{ x: number; y: number; kind: 'enemy' | 'ally' | 'anchor' | 'center' }>;
  onCardFlightLaunch?: (
    card: CombatCardInstance,
    fromRect: { x: number; y: number; w: number; h: number; rotDeg: number },
    preview: CardPlayPreview,
    done: () => void,
  ) => void;
  onTuckFlightLaunch?: (
    card: CombatCardInstance,
    fromRect: { x: number; y: number; w: number; h: number },
  ) => void;
}

const CAT_BADGE: Record<CombatCardInstance['category'], { label: string; cls: string }> = {
  deity: { label: '专属', cls: 'cat-deity' },
  treasure: { label: '灵宝', cls: 'cat-treasure' },
  art: { label: '神通', cls: 'cat-art' },
  array: { label: '阵法', cls: 'cat-array' },
  guardian: { label: '护法', cls: 'cat-guardian' },
};

function formatShortBlockReason(card: CombatCardInstance, state: BattleState, preview: CardPlayPreview): string {
  if (card.sealed) return '已封存';
  if (state.phase !== 'player_planning') return '演武中';
  if (card.cost > state.spirit) return `缺灵(${card.cost}/${state.spirit})`;
  if (!preview.reason) return '不可出';
  if (preview.reason.includes('限1次')) return '本轮已出';
  if (preview.reason.includes('已替换')) return '已覆写';
  if (preview.reason.includes('护法台')) return '护法已满';
  if (preview.reason.includes('陨落')) return '已陨落';
  return preview.reason.length <= 7 ? preview.reason : '不可出';
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Slay the Spire 2–inspired Curved Fan Hand Controller:
 * - Zero-flicker keyed DOM reconciliation with staggered Deal-In arc from the Draw Pile
 * - Hover 3D micro-tilt (`--card-rx`/`--card-ry`) + live specular glare (`--glare-x`/`--glare-y`)
 * - Elastic neighbor parting + velocity-tilted drag physics + 220ms spring-back on cancel
 * - Live SVG cubic Bézier targeting energy arc (`CardTargetingArcOverlay`) turning radiant gold at release threshold
 * - Seamless handoff to `launchCardFlight` / `launchTuckFlight` without ghosting, plus full mobile tap-to-arm support
 */
export class HandFanController {
  private container: HTMLElement | null = null;
  private currentState: BattleState | null = null;
  private canInteract = false;
  private currentHandCount = 0;
  private reducedMotion = false;

  // Keyed DOM reconciliation & deal-in tracking
  private cardElMap = new Map<string, HTMLElement>();
  private knownCardUids = new Set<string>();
  private deferredDealUids = new Set<string>();
  private inFlightUids = new Set<string>();
  private dealTimers = new Set<number>();
  private returnTimers = new Map<string, number>();

  // Drag & selection physics state
  private dragCardUid: string | null = null;
  private dragEl: HTMLElement | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragLastX = 0;
  private dragLastT = 0;
  private dragVx = 0;
  private dragCurrentRot = 0;
  private dragReady = false;
  private dragMoved = false;
  private hoveredUid: string | null = null;
  private armedClickUid: string | null = null;

  private targetingArc: CardTargetingArcOverlay;
  private boundMove: (e: PointerEvent) => void;
  private boundUp: (e: PointerEvent) => void;
  private boundWindowDown: (e: PointerEvent) => void;
  private callbacks: HandFanCallbacks;

  constructor(callbacks: HandFanCallbacks) {
    this.callbacks = callbacks;
    this.targetingArc = new CardTargetingArcOverlay();
    this.boundMove = (e) => this.onPointerMove(e);
    this.boundUp = (e) => this.onPointerUp(e);
    this.boundWindowDown = (e) => this.onWindowPointerDown(e);
    window.addEventListener('pointermove', this.boundMove);
    window.addEventListener('pointerup', this.boundUp);
    window.addEventListener('pointercancel', this.boundUp);
    window.addEventListener('pointerdown', this.boundWindowDown);
  }

  public dispose(): void {
    window.removeEventListener('pointermove', this.boundMove);
    window.removeEventListener('pointerup', this.boundUp);
    window.removeEventListener('pointercancel', this.boundUp);
    window.removeEventListener('pointerdown', this.boundWindowDown);
    this.clearAllTimers();
    this.targetingArc.dispose();
    this.cardElMap.clear();
    this.knownCardUids.clear();
    this.deferredDealUids.clear();
    this.inFlightUids.clear();
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.targetingArc.setReducedMotion(reduced);
  }

  public hideTargetingArc(): void {
    this.targetingArc.hide();
  }

  public isCardInFlight(): boolean {
    return this.inFlightUids.size > 0;
  }

  public setCardInFlight(cardUid: string, inFlight: boolean): void {
    const el = this.cardElMap.get(cardUid);
    if (inFlight) {
      this.inFlightUids.add(cardUid);
      el?.classList.add('is-flying-out');
    } else {
      this.inFlightUids.delete(cardUid);
      el?.classList.remove('is-flying-out');
    }
  }

  public getCardRect(cardUid: string): CardFlightRect | null {
    const el = this.cardElMap.get(cardUid);
    if (!el || !el.isConnected) return null;
    const rect = el.getBoundingClientRect();
    const rotStr = el.style.getPropertyValue('--fan-rot');
    const rotDeg = parseFloat(rotStr) || 0;
    return { x: rect.left, y: rect.top, w: rect.width, h: rect.height, rotDeg };
  }

  public reset(): void {
    this.clearAllTimers();
    this.dragCardUid = null;
    this.dragEl = null;
    this.dragReady = false;
    this.dragMoved = false;
    this.dragVx = 0;
    this.dragCurrentRot = 0;
    this.hoveredUid = null;
    this.armedClickUid = null;
    this.cardElMap.clear();
    this.knownCardUids.clear();
    this.deferredDealUids.clear();
    this.inFlightUids.clear();
    this.container?.classList.remove('has-cast-ready');
    this.targetingArc.hide();
  }

  public getActivePreviewUid(): string | null {
    return this.dragCardUid || this.hoveredUid || this.armedClickUid;
  }

  private clearAllTimers(): void {
    for (const id of this.dealTimers) window.clearTimeout(id);
    this.dealTimers.clear();
    for (const id of this.returnTimers.values()) window.clearTimeout(id);
    this.returnTimers.clear();
  }

  private scheduleDealTimer(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.dealTimers.delete(id);
      fn();
    }, ms);
    this.dealTimers.add(id);
  }

  private cancelReturnTimer(uid: string): void {
    const id = this.returnTimers.get(uid);
    if (id !== undefined) {
      window.clearTimeout(id);
      this.returnTimers.delete(uid);
    }
  }

  private getPortraitCss(card: CombatCardInstance, atlas: AtlasFrameMap): string {
    if (card.category === 'deity') {
      const fr = atlas.deities[card.artId] || atlas.deities.sun_wukong;
      if (!fr) return '';
      // Crop cleanly onto the hero's upper face/bust without horizontal distortion
      const bx = (fr.x / Math.max(1, atlas.deityW - fr.w)) * 100;
      const by = ((fr.y + fr.h * 0.08) / Math.max(1, atlas.deityH - fr.h * 0.56)) * 100;
      const sx = (atlas.deityW / fr.w) * 100;
      const sy = (atlas.deityH / (fr.h * 0.56)) * 100;
      return `background-image:url('./assets/cards_atlas.png');background-position:${bx.toFixed(2)}% ${Math.min(100, by).toFixed(2)}%;background-size:${sx.toFixed(1)}% ${sy.toFixed(1)}%;`;
    }
    if (card.category === 'treasure') {
      return `background:radial-gradient(circle at 50% 50%, rgba(255,240,190,0.14) 0%, #0d0d16 82%);`;
    }
    const col =
      SCROLL_CATEGORY_INFO[
        card.category === 'array' ? 'array' : card.category === 'guardian' ? 'guardian' : 'art'
      ].color;
    return `background:radial-gradient(circle at 50% 42%, ${col}33 0%, #12131A 78%);`;
  }

  public render(container: HTMLElement, state: BattleState, atlas: AtlasFrameMap, isBusy: boolean): void {
    if (this.container !== container) {
      // Container remounted (e.g. after closing a modal); drop stale DOM & drag refs cleanly!
      this.cardElMap.clear();
      this.dragCardUid = null;
      this.dragEl = null;
      this.dragReady = false;
      this.dragMoved = false;
      this.targetingArc.hide();
      this.container = container;
    }

    this.currentState = state;
    const hand = state.hand;
    const n = hand.length;
    const canInteract = state.phase === 'player_planning' && !isBusy;
    this.canInteract = canInteract;
    this.currentHandCount = n;

    if (!canInteract) {
      if (this.armedClickUid) {
        this.armedClickUid = null;
      }
      if (!this.dragCardUid) {
        this.targetingArc.hide();
      }
    }

    if (n === 0) {
      for (const el of this.cardElMap.values()) el.remove();
      this.cardElMap.clear();
      this.knownCardUids.clear();
      this.deferredDealUids.clear();
      this.inFlightUids.clear();
      this.hoveredUid = null;
      this.armedClickUid = null;
      this.targetingArc.hide();
      container.innerHTML = `<div class="hand-empty-hint">${state.drawPile.length === 0 ? '牌库已尽 · 点击【开阵演武】神将继续自动迎战' : '等待抽牌...'}</div>`;
      return;
    }

    // Remove empty hint if transitioning from 0 -> N cards
    const emptyHint = container.querySelector('.hand-empty-hint');
    if (emptyHint) emptyHint.remove();

    // Prune cards that left the hand
    const activeUids = new Set(hand.map((c) => c.uid));
    for (const [uid, el] of this.cardElMap.entries()) {
      if (!activeUids.has(uid)) {
        el.remove();
        this.cardElMap.delete(uid);
        this.cancelReturnTimer(uid);
        this.inFlightUids.delete(uid);
      }
    }
    for (const uid of Array.from(this.knownCardUids)) {
      if (!activeUids.has(uid)) this.knownCardUids.delete(uid);
    }
    for (const uid of Array.from(this.deferredDealUids)) {
      if (!activeUids.has(uid)) this.deferredDealUids.delete(uid);
    }
    if (this.hoveredUid && !activeUids.has(this.hoveredUid)) this.hoveredUid = null;
    if (this.armedClickUid && !activeUids.has(this.armedClickUid)) {
      this.armedClickUid = null;
      if (!this.dragCardUid) this.targetingArc.hide();
    }
    if (this.dragCardUid && !activeUids.has(this.dragCardUid)) {
      this.dragCardUid = null;
      this.dragEl = null;
      this.dragReady = false;
      this.targetingArc.hide();
    }

    const mid = (n - 1) / 2;
    const availW = Math.max(280, container.clientWidth || window.innerWidth - 260);
    const isNarrow = window.innerWidth <= 900;
    const maxAngle = Math.min(isNarrow ? 6.5 : 12.5, n * (isNarrow ? 1.8 : 2.6));
    const maxStep = isNarrow ? 90 : 132;
    const stepX =
      n <= 1
        ? 0
        : n <= 4
          ? Math.min(maxStep, Math.round((availW - (isNarrow ? 94 : 138)) / Math.max(1, n - 1)))
          : Math.max(isNarrow ? 54 : 90, Math.round((availW - (isNarrow ? 96 : 142)) / n));

    const dealQueue: Array<{
      uid: string;
      el: HTMLElement;
      offsetX: number;
      arcY: number;
      deg: number;
    }> = [];

    for (let i = 0; i < n; i++) {
      const card = hand[i];
      const preview = previewCardPlay(state, card.uid);
      const norm = n > 1 ? (i - mid) / Math.max(1, mid) : 0; // -1..1
      const deg = norm * maxAngle;
      const offsetX = (i - mid) * stepX;
      const arcY = Math.abs(norm) * Math.abs(norm) * (isNarrow ? 4 : 7);

      const isNew = !this.knownCardUids.has(card.uid);
      const wasDeferred = this.deferredDealUids.has(card.uid);
      let shouldDealIn = false;

      if (isBusy) {
        // Arena spectacle in progress: hold newly drawn cards for crisp deal-in when planning resumes!
        if (isNew) this.deferredDealUids.add(card.uid);
      } else if (isNew || wasDeferred) {
        shouldDealIn = true;
        this.knownCardUids.add(card.uid);
        this.deferredDealUids.delete(card.uid);
      }

      let el = this.cardElMap.get(card.uid);
      if (!el || el.parentElement !== container) {
        el = this.createCardElement(card, atlas);
        this.cardElMap.set(card.uid, el);
        container.appendChild(el);
      }

      // Preserve existing CSS transitions: only reorder DOM node if its sibling order actually changed!
      const currentChildAtIdx = container.children[i] as HTMLElement | undefined;
      if (currentChildAtIdx !== el) {
        container.insertBefore(el, currentChildAtIdx || null);
      }

      this.updateCardElement(el, card, state, preview, i, offsetX, arcY, deg, canInteract);

      if (isBusy && this.deferredDealUids.has(card.uid)) {
        el.style.opacity = '0';
      } else if (shouldDealIn) {
        dealQueue.push({ uid: card.uid, el, offsetX, arcY, deg });
      }
    }

    if (dealQueue.length > 0) {
      this.callbacks.onCardDealSfx?.(dealQueue.length);
      this.animateDealIn(dealQueue, container);
    }

    this.applyNeighborParting();

    // Keep armed-card targeting arc aligned if hand layout shifted
    if (this.armedClickUid && canInteract && !this.dragCardUid) {
      const armedUid = this.armedClickUid;
      requestAnimationFrame(() => {
        if (this.armedClickUid === armedUid && !this.dragCardUid) {
          this.updateArcForCard(armedUid, false);
        }
      });
    }
  }

  private createCardElement(card: CombatCardInstance, atlas: AtlasFrameMap): HTMLElement {
    const el = document.createElement('div');
    const catMeta = CAT_BADGE[card.category];
    const tierCls = card.treasureTier ? `tier-${card.treasureTier}` : '';
    const meritHtml = card.isMerit
      ? `<span class="hc-merit" style="color:${MERIT_BADGE_INFO.color}">功德</span>`
      : '';
    const pathTag = card.path
      ? `<span class="hc-path" style="color:${DEITY_PATH_INFO[card.path].color}">${DEITY_PATH_INFO[card.path].short}</span>`
      : '';
    const reuseTag = card.reusable
      ? `<span class="hc-reuse">循环</span>`
      : `<span class="hc-exhaust">消耗</span>`;
    const tierLabel = card.treasureTier ? TREASURE_TIER_INFO[card.treasureTier].shortName : catMeta.label;
    const portCss = this.getPortraitCss(card, atlas);
    const isScrollArt = card.category === 'art' || card.category === 'array' || card.category === 'guardian';
    const scrollGlyph = card.category === 'array' ? '八卦阵' : card.category === 'guardian' ? '护法印' : '秘卷诀';

    el.className = `hand-card ${catMeta.cls} ${tierCls}`;
    el.dataset.cardUid = card.uid;
    el.style.touchAction = 'none';
    el.style.setProperty('--card-rx', '0deg');
    el.style.setProperty('--card-ry', '0deg');
    el.style.setProperty('--glare-x', '50%');
    el.style.setProperty('--glare-y', '50%');

    el.innerHTML = `
      <div class="hc-cost">${card.cost}</div>
      <div class="hc-head">
        <span class="hc-cat">${tierLabel}</span>
        ${pathTag}
        ${meritHtml}
      </div>
      <div class="hc-art ${isScrollArt ? 'is-scroll' : ''}" style="${portCss}">
        ${card.category === 'treasure' ? `<img class="hc-treasure-img" src="./assets/treasures/${card.artId}.png" alt="${card.name}" onerror="this.style.display='none'" />` : ''}
        ${isScrollArt ? `<span class="hc-scroll-sigil">${scrollGlyph}</span>` : ''}
      </div>
      <div class="hc-name">${card.name}</div>
      <div class="hc-tag">${card.shortTag}</div>
      <div class="hc-desc">${card.desc}</div>
      <div class="hc-foot">
        ${reuseTag}
        <span class="hc-hint"></span>
      </div>
      <div class="hc-glare" style="position:absolute;inset:0;pointer-events:none;z-index:3;"></div>
    `;

    this.attachCardListeners(el, card.uid);
    return el;
  }

  private updateCardElement(
    el: HTMLElement,
    card: CombatCardInstance,
    state: BattleState,
    preview: CardPlayPreview,
    idx: number,
    offsetX: number,
    arcY: number,
    deg: number,
    canInteract: boolean,
  ): void {
    const isPlayable = canInteract && preview.playable;
    el.dataset.idx = String(idx);
    el.style.setProperty('--fan-x', `${offsetX.toFixed(1)}px`);
    el.style.setProperty('--fan-y', `${arcY.toFixed(1)}px`);
    el.style.setProperty('--fan-rot', `${deg.toFixed(2)}deg`);
    el.style.zIndex = String(10 + idx);

    el.classList.toggle('playable', isPlayable);
    el.classList.toggle('unplayable', !isPlayable);
    el.classList.toggle('sealed', !!card.sealed);
    el.classList.toggle('click-armed', this.armedClickUid === card.uid);

    const isFlying = this.inFlightUids.has(card.uid);
    el.classList.toggle('is-flying-out', isFlying);
    if (isFlying) {
      el.style.visibility = 'hidden';
      el.style.pointerEvents = 'none';
    } else {
      el.style.visibility = '';
      el.style.pointerEvents = '';
    }

    const costEl = el.querySelector<HTMLElement>('.hc-cost');
    if (costEl) {
      costEl.textContent = String(card.cost);
      costEl.classList.toggle('lack', card.cost > state.spirit);
    }

    const showTuck =
      canInteract &&
      !state.tuckUsedThisRound &&
      (state.drawPile.length > 0 || state.discardPile.length > 0);
    const existingTuck = el.querySelector<HTMLButtonElement>('.hc-tuck-btn');
    if (showTuck && !existingTuck) {
      const btn = document.createElement('button');
      btn.className = 'hc-tuck-btn';
      btn.dataset.tuckUid = card.uid;
      btn.title = '免费置底换1张新牌(每轮1次)';
      btn.textContent = '换';
      if (costEl) costEl.after(btn);
      else el.prepend(btn);
    } else if (!showTuck && existingTuck) {
      existingTuck.remove();
    }

    const artEl = el.querySelector<HTMLElement>('.hc-art');
    if (artEl) {
      const existingStamp = artEl.querySelector<HTMLElement>('.hc-sealed-stamp');
      if (card.sealed && !existingStamp) {
        const stamp = document.createElement('div');
        stamp.className = 'hc-sealed-stamp';
        stamp.innerHTML = '已封存<small>复活解封</small>';
        artEl.appendChild(stamp);
      } else if (!card.sealed && existingStamp) {
        existingStamp.remove();
      }
    }

    let overrideText = '';
    if (card.category === 'deity' && preview.overrideInfo) {
      const ov = preview.overrideInfo;
      overrideText = `替${ov.fromKind === 'ultimate' ? '绝技' : '常规'}·留${ov.keepsRage}怒`;
    } else if (card.category === 'treasure' && TREASURES[card.sourceId]) {
      overrideText = '被动常驻·显形';
    }
    const existingOverride = el.querySelector<HTMLElement>('.hc-override');
    if (overrideText) {
      if (existingOverride) {
        if (existingOverride.textContent !== overrideText) existingOverride.textContent = overrideText;
      } else {
        const pill = document.createElement('div');
        pill.className = 'hc-override';
        pill.textContent = overrideText;
        const nameEl = el.querySelector<HTMLElement>('.hc-name');
        if (nameEl) nameEl.after(pill);
      }
    } else if (existingOverride) {
      existingOverride.remove();
    }

    const hintEl = el.querySelector<HTMLElement>('.hc-hint');
    if (hintEl) {
      const nextHint = isPlayable ? '↑上拖施放' : formatShortBlockReason(card, state, preview);
      if (hintEl.textContent !== nextHint) hintEl.textContent = nextHint;
    }
  }

  private animateDealIn(
    queue: Array<{ uid: string; el: HTMLElement; offsetX: number; arcY: number; deg: number }>,
    container: HTMLElement,
  ): void {
    const stageRect = container.getBoundingClientRect();
    const drawBtn = document.getElementById('btn-open-draw-pile');
    const drawRect = drawBtn ? drawBtn.getBoundingClientRect() : null;

    const stageCenterX = stageRect.left + stageRect.width * 0.5;
    const stageBottomY = stageRect.bottom - 4;
    const pileCenterX = drawRect ? drawRect.left + drawRect.width * 0.5 : Math.max(48, stageRect.left - 56);
    const pileCenterY = drawRect ? drawRect.top + drawRect.height * 0.5 : stageBottomY - 24;

    // Initial offset of the draw pile relative to card resting center-bottom
    const baseFromX = pileCenterX - stageCenterX;
    const baseFromY = pileCenterY - (stageBottomY - 68);

    const prepared = queue.map((item, k) => {
      const delayMs = this.reducedMotion ? 0 : Math.min(330, k * 55);
      const fromX = baseFromX - item.offsetX * 0.12;
      const fromY = baseFromY + 12;
      item.el.classList.add('is-dealing');
      item.el.style.setProperty('--deal-delay', `${delayMs}ms`);
      item.el.style.setProperty('--deal-from-x', `${fromX.toFixed(1)}px`);
      item.el.style.setProperty('--deal-from-y', `${fromY.toFixed(1)}px`);
      item.el.style.setProperty('--deal-from-rot', '-26deg');

      if (!this.reducedMotion) {
        item.el.style.transition = 'none';
        item.el.style.opacity = '0';
        item.el.style.transform = `translate(${fromX.toFixed(1)}px, ${fromY.toFixed(1)}px) rotate(-26deg) scale(0.42)`;
      } else {
        item.el.style.opacity = '';
      }
      return { ...item, delayMs };
    });

    if (!this.reducedMotion) {
      // Single layout flush so the initial deal origin commits cleanly before spring launch
      void container.offsetWidth;
    }

    for (const item of prepared) {
      if (this.reducedMotion) {
        this.scheduleDealTimer(() => {
          item.el.classList.remove('is-dealing');
        }, 60);
        continue;
      }

      this.scheduleDealTimer(() => {
        if (!item.el.isConnected || this.dragCardUid === item.uid || this.inFlightUids.has(item.uid)) {
          return;
        }
        item.el.style.transition =
          'transform 340ms cubic-bezier(0.18, 1.24, 0.32, 1), opacity 175ms ease-out';
        item.el.style.opacity = '';
        item.el.style.transform = '';
      }, item.delayMs);

      this.scheduleDealTimer(() => {
        if (!item.el.isConnected) return;
        if (this.dragCardUid !== item.uid && !item.el.classList.contains('is-returning')) {
          item.el.style.transition = '';
        }
        item.el.classList.remove('is-dealing');
      }, item.delayMs + 370);
    }
  }

  private attachCardListeners(el: HTMLElement, uid: string): void {
    el.addEventListener('pointerenter', (e) => {
      if (this.dragCardUid || !this.currentState || this.inFlightUids.has(uid)) return;
      this.hoveredUid = uid;
      this.applyNeighborParting();
      const prev = previewCardPlay(this.currentState, uid);
      this.callbacks.onHoverCard(uid, prev);

      const slotIdx = Number(el.dataset.idx ?? 0);
      if (this.callbacks.onHoverCardSfx) {
        this.callbacks.onHoverCardSfx(slotIdx, Math.max(1, this.currentHandCount));
      } else {
        this.callbacks.onCardHoverSfx();
      }

      if (e.pointerType !== 'touch') {
        this.updateCardHoverTilt(el, e);
      }
    });

    el.addEventListener('pointermove', (e) => {
      if (this.dragCardUid || e.pointerType === 'touch' || this.inFlightUids.has(uid)) return;
      if (this.hoveredUid !== uid) return;
      this.updateCardHoverTilt(el, e);
    });

    el.addEventListener('pointerleave', () => {
      this.resetCardHoverTilt(el);
      if (this.dragCardUid) return;
      if (this.hoveredUid === uid) {
        this.hoveredUid = null;
        this.applyNeighborParting();
        if (this.armedClickUid && this.currentState) {
          this.callbacks.onHoverCard(
            this.armedClickUid,
            previewCardPlay(this.currentState, this.armedClickUid),
          );
        } else {
          this.callbacks.onHoverCard(null, null);
        }
      }
    });

    el.addEventListener('pointerdown', (e) => {
      if (!this.canInteract || !this.currentState || this.inFlightUids.size > 0) return;
      const target = e.target as HTMLElement;
      if (target.closest('.hc-tuck-btn')) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      const prev = previewCardPlay(this.currentState, uid);
      if (!prev.playable) {
        this.callbacks.onHoverCard(uid, prev);
        return;
      }

      e.preventDefault();
      this.cancelReturnTimer(uid);
      el.classList.remove('is-returning', 'is-dealing');
      el.style.transition = '';
      this.resetCardHoverTilt(el);

      this.dragCardUid = uid;
      this.dragEl = el;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragLastX = e.clientX;
      this.dragLastT = performance.now();
      this.dragVx = 0;
      this.dragCurrentRot = 0;
      this.dragReady = false;
      this.dragMoved = false;

      el.classList.add('dragging');
      if (this.armedClickUid !== uid) {
        el.style.transform = `translate(calc(var(--fan-x) + var(--part-x, 0px)), calc(var(--fan-y) - 30px)) rotate(0deg) scale(1.08)`;
      }
      this.applyNeighborParting();
      this.callbacks.onCardLiftSfx?.();
      this.callbacks.onHoverCard(uid, prev);
      this.updateArcForCard(uid, false);
    });

    // Delegated tuck click handler so DOM reconciliation never duplicates or drops listeners
    el.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const btn = target.closest<HTMLButtonElement>('.hc-tuck-btn');
      if (!btn) return;
      e.stopPropagation();
      if (!this.canInteract || !this.currentState || this.inFlightUids.size > 0) return;
      const tuckUid = btn.dataset.tuckUid;
      if (!tuckUid) return;

      const card = this.currentState.hand.find((c) => c.uid === tuckUid);
      const rect = el.getBoundingClientRect();
      this.armedClickUid = null;
      this.hoveredUid = null;
      this.targetingArc.hide();
      this.callbacks.onHoverCard(null, null);

      if (card && this.callbacks.onTuckFlightLaunch) {
        this.callbacks.onTuckFlightLaunch(card, {
          x: rect.left,
          y: rect.top,
          w: rect.width,
          h: rect.height,
        });
      }
      this.callbacks.onTuckCard(tuckUid);
    });
  }

  private updateCardHoverTilt(el: HTMLElement, e: PointerEvent): void {
    if (this.reducedMotion) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) return;
    const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    const ry = (nx - 0.5) * 18; // -9deg..+9deg
    const rx = (0.5 - ny) * 16; // -8deg..+8deg
    el.style.setProperty('--card-rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--card-ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--glare-x', `${(nx * 100).toFixed(1)}%`);
    el.style.setProperty('--glare-y', `${(ny * 100).toFixed(1)}%`);
  }

  private resetCardHoverTilt(el: HTMLElement): void {
    el.style.setProperty('--card-rx', '0deg');
    el.style.setProperty('--card-ry', '0deg');
    el.style.setProperty('--glare-x', '50%');
    el.style.setProperty('--glare-y', '50%');
  }

  private applyNeighborParting(): void {
    if (!this.container) return;
    const cards = Array.from(this.container.querySelectorAll<HTMLElement>('.hand-card'));
    const focusUid = this.dragCardUid || this.hoveredUid || this.armedClickUid;
    const focusIdx = focusUid ? cards.findIndex((c) => c.dataset.cardUid === focusUid) : -1;
    const isNarrow = window.innerWidth <= 900;

    cards.forEach((el, idx) => {
      const uid = el.dataset.cardUid;
      el.classList.toggle('is-hovered', idx === focusIdx && !this.dragCardUid);
      el.classList.toggle('click-armed', !!uid && uid === this.armedClickUid);
      let shift = 0;
      let partRot = 0;
      if (focusIdx >= 0 && idx !== focusIdx) {
        const dist = idx - focusIdx;
        const absDist = Math.abs(dist);
        const base = isNarrow ? 38 : 52;
        const step = isNarrow ? 8 : 11;
        const minShift = isNarrow ? 10 : 14;
        shift = Math.sign(dist) * Math.max(minShift, base - absDist * step);
        partRot = Math.sign(dist) * Math.max(0.8, 3.2 - absDist * 0.7);
      }
      el.style.setProperty('--part-x', `${shift}px`);
      el.style.setProperty('--part-rot', `${partRot.toFixed(2)}deg`);
    });
  }

  private resolveTargetPoints(
    preview: CardPlayPreview,
    card: CombatCardInstance,
  ): CardTargetPoint[] {
    if (this.callbacks.getTargetPoints) {
      const custom = this.callbacks.getTargetPoints(preview);
      if (custom && custom.length > 0) return custom;
    }

    // Smart DOM fallback so the Bézier energy arc works seamlessly even before external hooks are wired
    const pts: CardTargetPoint[] = [];
    const pushUnitCenter = (uid: string, kind: 'enemy' | 'ally' | 'anchor') => {
      const node = document.querySelector<HTMLElement>(`.battle-unit-ov[data-uid="${uid}"]`);
      if (!node) return;
      const r = node.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      pts.push({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.48, kind });
    };

    if (preview.anchorUid) {
      pushUnitCenter(preview.anchorUid, 'anchor');
    }
    if (pts.length === 0 && preview.targetUids.length > 0) {
      for (const uid of preview.targetUids) pushUnitCenter(uid, 'enemy');
    }
    if (pts.length === 0 && card.category === 'guardian') {
      const guardBox = document.querySelector<HTMLElement>(
        '#battle-flank-left .flank-card:last-child',
      );
      if (guardBox) {
        const r = guardBox.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          pts.push({ x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, kind: 'ally' });
        }
      }
    }
    if (pts.length === 0 && preview.beneficiaryUids.length > 0) {
      for (const uid of preview.beneficiaryUids) pushUnitCenter(uid, 'ally');
    }
    if (pts.length === 0) {
      pts.push({ x: window.innerWidth * 0.5, y: window.innerHeight * 0.42, kind: 'center' });
    }
    return pts;
  }

  private updateArcForCard(uid: string, castReady: boolean): void {
    if (!this.currentState) {
      this.targetingArc.hide();
      return;
    }
    const card = this.currentState.hand.find((c) => c.uid === uid);
    const el = this.cardElMap.get(uid);
    if (!card || !el || !el.isConnected) {
      this.targetingArc.hide();
      return;
    }
    const preview = previewCardPlay(this.currentState, uid);
    if (!preview.playable) {
      this.targetingArc.hide();
      return;
    }
    const rect = el.getBoundingClientRect();
    const originX = rect.left + rect.width * 0.5;
    const originY = rect.top + 8;
    const targets = this.resolveTargetPoints(preview, card);
    this.targetingArc.update(originX, originY, targets, castReady, getCardAccentHex(card));
  }

  private onWindowPointerDown(e: PointerEvent): void {
    if (!this.armedClickUid || this.dragCardUid) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('.hand-card')) return;
    this.armedClickUid = null;
    this.targetingArc.hide();
    this.applyNeighborParting();
    this.callbacks.onHoverCard(null, null);
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.dragCardUid || !this.dragEl) return;

    const now = performance.now();
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (Math.hypot(dx, dy) > 8) this.dragMoved = true;
    // Keep a double-tap on an armed card rock-steady under tiny touch/mouse jitter
    if (this.armedClickUid === this.dragCardUid && !this.dragMoved) return;

    // Velocity-sensing drag tilt: dragTilt = clamp(vx * 0.45, -18, 18)
    const dtFrames = Math.max(0.45, (now - this.dragLastT) / 16.67);
    const instVx = (e.clientX - this.dragLastX) / dtFrames;
    this.dragVx = this.dragVx * 0.52 + instVx * 0.48;
    this.dragLastX = e.clientX;
    this.dragLastT = now;

    const dragTilt = clamp(this.dragVx * 0.45 + dx * 0.015, -18, 18);
    this.dragCurrentRot = dragTilt;

    // Upward drag threshold: pull up > 82px OR pointer above 68% viewport height
    const ready = dy < -82 || e.clientY < window.innerHeight * 0.68;
    if (ready && !this.dragReady) {
      this.callbacks.onCastReadySfx?.();
    }
    this.dragReady = ready;

    this.dragEl.style.transform = `translate(calc(var(--fan-x) + ${dx.toFixed(1)}px), calc(var(--fan-y) + ${dy.toFixed(1)}px - 30px)) rotate(${dragTilt.toFixed(2)}deg) scale(${ready ? 1.14 : 1.08})`;
    this.dragEl.classList.toggle('cast-ready', ready);
    this.container?.classList.toggle('has-cast-ready', ready);

    this.updateArcForCard(this.dragCardUid, ready);
  }

  private onPointerUp(_e: PointerEvent): void {
    if (!this.dragCardUid || !this.dragEl) return;

    const uid = this.dragCardUid;
    const el = this.dragEl;
    const wasReady = this.dragReady;
    const moved = this.dragMoved;
    const dropRot = this.dragCurrentRot;

    this.dragCardUid = null;
    this.dragEl = null;
    this.dragReady = false;
    this.dragMoved = false;
    this.dragVx = 0;
    this.dragCurrentRot = 0;
    this.container?.classList.remove('has-cast-ready');

    if (wasReady) {
      const rect = el.getBoundingClientRect();
      this.targetingArc.hide();
      this.launchPlayCard(uid, el, {
        x: rect.left,
        y: rect.top,
        w: rect.width,
        h: rect.height,
        rotDeg: dropRot,
      });
      return;
    }

    // Crisp 2-click / mobile tap-to-arm & tap-again-to-cast when not dragged
    if (!moved) {
      if (this.armedClickUid === uid) {
        const rect = el.getBoundingClientRect();
        this.targetingArc.hide();
        this.launchPlayCard(uid, el, {
          x: rect.left,
          y: rect.top,
          w: rect.width,
          h: rect.height,
          rotDeg: 0,
        });
      } else {
        el.classList.remove('dragging', 'cast-ready');
        el.style.transform = '';
        this.armedClickUid = uid;
        this.applyNeighborParting();
        if (this.currentState) {
          this.callbacks.onHoverCard(uid, previewCardPlay(this.currentState, uid));
        }
        // Wait 1 frame so `.click-armed` lift position is reflected in arc origin
        requestAnimationFrame(() => {
          if (this.armedClickUid === uid && !this.dragCardUid) {
            this.updateArcForCard(uid, false);
          }
        });
      }
      return;
    }

    // Dragged below release threshold -> smooth 220ms spring-back to fan slot (never snaps!)
    this.targetingArc.hide();
    this.armedClickUid = null;
    this.callbacks.onHoverCard(null, null);
    this.springReturnCard(uid, el);
    this.applyNeighborParting();
  }

  private springReturnCard(uid: string, el: HTMLElement): void {
    this.cancelReturnTimer(uid);
    const frozenTransform = el.style.transform;
    el.classList.remove('dragging', 'cast-ready');

    if (this.reducedMotion || !frozenTransform) {
      el.style.transform = '';
      el.style.transition = '';
      return;
    }

    // Keep drop transform for one layout frame so transition animates smoothly from exact drop point
    el.style.transform = frozenTransform;
    void el.offsetWidth;

    el.classList.add('is-returning');
    el.style.transition = 'transform 220ms cubic-bezier(0.22, 1.28, 0.36, 1)';
    el.style.transform = '';

    const timerId = window.setTimeout(() => {
      this.returnTimers.delete(uid);
      if (this.dragCardUid !== uid) {
        el.style.transition = '';
        el.classList.remove('is-returning');
      }
    }, 235);
    this.returnTimers.set(uid, timerId);
  }

  private launchPlayCard(
    uid: string,
    el: HTMLElement,
    fromRect: { x: number; y: number; w: number; h: number; rotDeg: number },
  ): void {
    this.armedClickUid = null;
    this.hoveredUid = null;
    this.callbacks.onHoverCard(null, null);

    el.classList.remove('dragging', 'cast-ready', 'click-armed', 'is-hovered', 'is-returning');
    el.style.transform = '';
    el.style.transition = '';

    const state = this.currentState;
    const card = state?.hand.find((c) => c.uid === uid);

    if (state && card && this.callbacks.onCardFlightLaunch) {
      const preview = previewCardPlay(state, uid);
      if (preview.playable) {
        this.inFlightUids.add(uid);
        el.classList.add('is-flying-out');
        el.style.visibility = 'hidden';
        el.style.pointerEvents = 'none';
        this.applyNeighborParting();

        let completed = false;
        const done = () => {
          if (completed) return;
          completed = true;
          this.inFlightUids.delete(uid);
          this.callbacks.onPlayCard(uid);
        };
        this.callbacks.onCardFlightLaunch(card, fromRect, preview, done);
        return;
      }
    }

    // Seamless backward-compatible fallback when `onCardFlightLaunch` is not wired
    this.applyNeighborParting();
    this.callbacks.onPlayCard(uid);
  }
}

export function describeDeityOwner(deityId: string): string {
  const d = DEITIES[deityId];
  return d ? `${d.name} · ${DEITY_PATH_INFO[d.path].short}` : deityId;
}
