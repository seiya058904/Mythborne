import { DEITY_PATH_INFO } from '../data/deities';
import { deityAspect } from '../data/apotheosis';
import { SCROLL_CATEGORY_INFO } from '../data/scrolls';
import { TREASURE_TIER_INFO } from '../data/treasures';
import type { CombatCardInstance } from '../types';
import { assetUrl } from '../assets';

export interface CardFlightRect {
  x: number;
  y: number;
  w: number;
  h: number;
  rotDeg?: number;
  face?: HTMLElement;
}

export interface CardTargetPoint {
  x: number;
  y: number;
  kind?: 'enemy' | 'ally' | 'anchor' | 'center';
}

export interface CardFlightOptions {
  card: CombatCardInstance;
  fromRect: CardFlightRect;
  toPoint: { x: number; y: number };
  accentHex: string;
  tierLabel: string;
  clock:()=>number;
  reducedMotion?: boolean;
  /** Optional speed multiplier (e.g. 1, 2, 3 from battle speed settings). */
  speedMult?: number;
  onProgress?: (x: number, y: number, vx: number, vy: number, progress: number) => void;
  onArrive?: () => void;
}

interface Vec2 {
  x: number;
  y: number;
}

interface NormalizedTarget {
  x: number;
  y: number;
  kind: 'enemy' | 'ally' | 'anchor' | 'center';
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_ARC_SLOTS = 3;
const BEADS_PER_ARC = 3;
const FLIGHT_PHANTOM_COUNT = 5;

const GOLD_PEAK = '#FFF3B0';
const GOLD_BRIGHT = '#FFD166';
const JADE_TUCK = '#9ECBC3';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  const k = 1 - clamp(t, 0, 1);
  return 1 - k * k * k;
}

function easeInOutQuad(t: number): number {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
}

function lerpAngleDeg(fromDeg: number, toDeg: number, t: number): number {
  const delta = ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
  return fromDeg + delta * t;
}

// The aiming ribbon and departing spear use the same arch. In narrow portrait
// scenes the upper controls stay in frame, even for the far enemy rank.
function cardArch(start:Vec2, end:Vec2, spread=0) {
  const dx=end.x-start.x, dy=end.y-start.y, distance=Math.hypot(dx,dy);
  const side=start.x<innerWidth*.5?-1:1;
  const bend=side*clamp(distance*.26,26,124)+spread;
  const ceiling=Math.min(38,innerHeight*.072);
  return {
    p1:{
      x:clamp(start.x+dx*.185+bend*.62,20,innerWidth-20),
      y:Math.max(ceiling,start.y-clamp(distance*.58,58,390)),
    },
    p2:{
      x:clamp(start.x+dx*.742+bend*.57,20,innerWidth-20),
      y:Math.max(ceiling,Math.min(start.y-24,end.y-clamp(distance*.21,27,134))),
    },
  };
}

function evalCubicBezier(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const u = 1 - t;
  const uu = u * u;
  const uuu = uu * u;
  const tt = t * t;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function evalCubicBezierDeriv(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const u = 1 - t;
  return {
    x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
  };
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  } else if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return [255, 209, 102];
}

function blendHex(hexA: string, hexB: string, t: number): string {
  const [ar, ag, ab] = parseHexRgb(hexA);
  const [br, bg, bb] = parseHexRgb(hexB);
  const k = clamp(t, 0, 1);
  const r = Math.round(lerp(ar, br, k));
  const g = Math.round(lerp(ag, bg, k));
  const b = Math.round(lerp(ab, bb, k));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function hexAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getOverlayHost(): HTMLElement {
  return document.getElementById('game-shell') || document.body;
}

let sharedFlightLayer: HTMLDivElement | null = null;

function ensureFlightLayer(): HTMLDivElement {
  const host = getOverlayHost();
  if (sharedFlightLayer && sharedFlightLayer.isConnected) {
    return sharedFlightLayer;
  }
  const layer = document.createElement('div');
  layer.id = 'card-flight-layer';
  layer.className = 'card-flight-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:75;overflow:hidden;perspective:900px;';
  host.appendChild(layer);
  sharedFlightLayer = layer;
  return layer;
}

/** Resolve unified Xuan-Mo / 4-Tier accent color for a combat card. */
export function getCardAccentHex(card: CombatCardInstance): string {
  if (card.category === 'treasure' && card.treasureTier) {
    return TREASURE_TIER_INFO[card.treasureTier].accentColor;
  }
  if (card.category === 'deity') {
    if (card.awakened) return deityAspect(card.sourceId,true).color;
    if (card.path) return DEITY_PATH_INFO[card.path].color;
    return GOLD_BRIGHT;
  }
  if (card.category === 'array') return SCROLL_CATEGORY_INFO.array.color;
  if (card.category === 'guardian') return SCROLL_CATEGORY_INFO.guardian.color;
  return SCROLL_CATEGORY_INFO.art.color;
}

/** Resolve crisp display tier/category label for a combat card. */
export function getCardTierLabel(card: CombatCardInstance): string {
  if (card.treasureTier) return TREASURE_TIER_INFO[card.treasureTier].shortName;
  if (card.category === 'deity') return card.awakened?'证道专属':'神将专属';
  if (card.category === 'array') return '阵法秘卷';
  if (card.category === 'guardian') return '护法密令';
  if (card.category === 'treasure') return '灵宝主动';
  return '通用神通';
}

function getTargetKindAccent(kind: NormalizedTarget['kind'], fallbackHex: string): string {
  if (kind === 'enemy') return '#FF6B78';
  if (kind === 'ally') return '#6CE0C5';
  if (kind === 'anchor') return GOLD_BRIGHT;
  return fallbackHex;
}

function pickUpToThreeTargets(targets: CardTargetPoint[]): NormalizedTarget[] {
  if (targets.length === 0) return [];
  const normalized: NormalizedTarget[] = targets.map((t) => ({
    x: t.x,
    y: t.y,
    kind: t.kind ?? 'center',
  }));
  if (normalized.length <= MAX_ARC_SLOTS) return normalized;
  const sorted = [...normalized].sort((a, b) => a.x - b.x);
  return [
    sorted[0],
    sorted[Math.floor(sorted.length / 2)],
    sorted[sorted.length - 1],
  ];
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
  }
  return el;
}

interface ArcSlotNodes {
  group: SVGGElement;
  grad: SVGLinearGradientElement;
  stop0: SVGStopElement;
  stop1: SVGStopElement;
  stop2: SVGStopElement;
  outerGlow: SVGPathElement;
  runeDash: SVGPathElement;
  coreFilament: SVGPathElement;
  beads: SVGPolygonElement[];
  reticleGroup: SVGGElement;
  outerDiamond: SVGPolygonElement;
  innerDiamond: SVGPolygonElement;
  ticksGroup: SVGGElement;
  arrowHead: SVGPolygonElement;
}

/**
 * Slay-the-Spire-2–inspired SVG Dynamic Cubic Bézier Targeting Arc Overlay.
 * Draws 1–3 smooth energy arcs with flowing Xuan-Mo rune dashes, fading tail glow,
 * traveling diamond chevrons, and rotating arrowhead/diamond reticles that flare
 * into radiant gold pulse when entering the cast-ready release threshold.
 */
export class CardTargetingArcOverlay {
  private svg: SVGSVGElement;
  private slots: ArcSlotNodes[] = [];
  private originGroup: SVGGElement;
  private originOuterRing: SVGCircleElement;
  private originInnerStar: SVGPolygonElement;
  private filterId: string;
  private gradPrefix: string;

  private visible = false;
  private reducedMotion = false;
  private rafId: number | null = null;
  private lastTickMs = 0;
  private elapsedSec = 0;

  private alpha = 0;
  private readyBlend = 0;
  private castReady = false;
  private accentHex = GOLD_BRIGHT;

  private targetOriginX = 0;
  private targetOriginY = 0;
  private curOriginX = 0;
  private curOriginY = 0;
  private activeTargets: NormalizedTarget[] = [];
  private boundResize: () => void;
  private disposed = false;

  constructor() {
    const uid = Math.random().toString(36).slice(2, 8);
    this.filterId = `myth-arc-glow-${uid}`;
    this.gradPrefix = `myth-arc-grad-${uid}`;

    this.svg = createSvgEl('svg', {
      class: 'card-targeting-arc-svg',
      'aria-hidden': 'true',
      viewBox: `0 0 ${window.innerWidth} ${window.innerHeight}`,
      preserveAspectRatio: 'none',
    });
    this.svg.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:36;overflow:visible;display:none;opacity:0;';

    const defs = createSvgEl('defs');
    const filter = createSvgEl('filter', {
      id: this.filterId,
      x: '-25%',
      y: '-25%',
      width: '150%',
      height: '150%',
    });
    const blur = createSvgEl('feGaussianBlur', { stdDeviation: '3.2', result: 'blur' });
    const merge = createSvgEl('feMerge');
    merge.appendChild(createSvgEl('feMergeNode', { in: 'blur' }));
    merge.appendChild(createSvgEl('feMergeNode', { in: 'SourceGraphic' }));
    filter.appendChild(blur);
    filter.appendChild(merge);
    defs.appendChild(filter);
    this.svg.appendChild(defs);

    // Pre-allocate 3 reusable SVG arc slots for zero per-frame DOM allocations.
    for (let i = 0; i < MAX_ARC_SLOTS; i++) {
      const grad = createSvgEl('linearGradient', {
        id: `${this.gradPrefix}-${i}`,
        gradientUnits: 'userSpaceOnUse',
      });
      const stop0 = createSvgEl('stop', { offset: '0%', 'stop-color': GOLD_BRIGHT, 'stop-opacity': '0.06' });
      const stop1 = createSvgEl('stop', { offset: '42%', 'stop-color': GOLD_BRIGHT, 'stop-opacity': '0.72' });
      const stop2 = createSvgEl('stop', { offset: '100%', 'stop-color': GOLD_PEAK, 'stop-opacity': '1' });
      grad.append(stop0, stop1, stop2);
      defs.appendChild(grad);

      const group = createSvgEl('g', { style: 'display:none;' });
      const outerGlow = createSvgEl('path', {
        fill: 'none',
        stroke: `url(#${this.gradPrefix}-${i})`,
        'stroke-width': '9',
        'stroke-linecap': 'round',
        opacity: '0.45',
        filter: `url(#${this.filterId})`,
      });
      const runeDash = createSvgEl('path', {
        fill: 'none',
        stroke: `url(#${this.gradPrefix}-${i})`,
        'stroke-width': '3.4',
        'stroke-linecap': 'round',
        'stroke-dasharray': '12 7 3 7',
      });
      const coreFilament = createSvgEl('path', {
        fill: 'none',
        stroke: GOLD_PEAK,
        'stroke-width': '1.35',
        'stroke-linecap': 'round',
        opacity: '0.78',
      });

      const beads: SVGPolygonElement[] = [];
      for (let b = 0; b < BEADS_PER_ARC; b++) {
        const bead = createSvgEl('polygon', {
          points: '7,0 0,-3.8 -4.5,0 0,3.8',
          fill: GOLD_PEAK,
          opacity: '0',
        });
        beads.push(bead);
      }

      const reticleGroup = createSvgEl('g');
      const outerDiamond = createSvgEl('polygon', {
        points: '0,-18 18,0 0,18 -18,0',
        fill: 'none',
        stroke: GOLD_BRIGHT,
        'stroke-width': '2',
      });
      const innerDiamond = createSvgEl('polygon', {
        points: '0,-10 10,0 0,10 -10,0',
        fill: 'rgba(255, 243, 176, 0.14)',
        stroke: GOLD_PEAK,
        'stroke-width': '1.4',
      });
      const ticksGroup = createSvgEl('g', {
        stroke: GOLD_PEAK,
        'stroke-width': '1.6',
        'stroke-linecap': 'square',
      });
      ticksGroup.append(
        createSvgEl('line', { x1: '0', y1: '-24', x2: '0', y2: '-19' }),
        createSvgEl('line', { x1: '0', y1: '19', x2: '0', y2: '24' }),
        createSvgEl('line', { x1: '-24', y1: '0', x2: '-19', y2: '0' }),
        createSvgEl('line', { x1: '19', y1: '0', x2: '24', y2: '0' }),
      );
      const arrowHead = createSvgEl('polygon', {
        points: '11,0 -9,-7.5 -4.5,0 -9,7.5',
        fill: GOLD_PEAK,
        stroke: '#161520',
        'stroke-width': '1.2',
        'stroke-linejoin': 'miter',
      });
      reticleGroup.append(outerDiamond, innerDiamond, ticksGroup, arrowHead);

      group.append(outerGlow, runeDash, coreFilament, ...beads, reticleGroup);
      this.svg.appendChild(group);

      this.slots.push({
        group,
        grad,
        stop0,
        stop1,
        stop2,
        outerGlow,
        runeDash,
        coreFilament,
        beads,
        reticleGroup,
        outerDiamond,
        innerDiamond,
        ticksGroup,
        arrowHead,
      });
    }

    // Origin seal flare right above the dragged/armed card.
    this.originGroup = createSvgEl('g');
    this.originOuterRing = createSvgEl('circle', {
      cx: '0',
      cy: '0',
      r: '8',
      fill: 'none',
      stroke: GOLD_BRIGHT,
      'stroke-width': '1.8',
      'stroke-dasharray': '4 3',
      opacity: '0.85',
    });
    this.originInnerStar = createSvgEl('polygon', {
      points: '0,-7 2.2,-2.2 7,0 2.2,2.2 0,7 -2.2,2.2 -7,0 -2.2,-2.2',
      fill: GOLD_PEAK,
      opacity: '0.92',
    });
    this.originGroup.append(this.originOuterRing, this.originInnerStar);
    this.svg.appendChild(this.originGroup);

    this.boundResize = () => {
      if (this.disposed) return;
      this.svg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
    };
    window.addEventListener('resize', this.boundResize);
  }

  private ensureMounted(): void {
    if (this.disposed) return;
    if (!this.svg.isConnected) {
      // Draw the aim line over the field but under the armed-card controls.
      // A front-rank target can otherwise put the arrowhead on the play button.
      const field = document.getElementById('card-preview-callout-host')?.parentElement;
      this.svg.style.zIndex = field ? '23' : '36';
      (field ?? getOverlayHost()).appendChild(this.svg);
    }
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    const filterVal = reduced ? 'none' : `url(#${this.filterId})`;
    for (const s of this.slots) {
      s.outerGlow.setAttribute('filter', filterVal);
    }
  }

  public update(
    originX: number,
    originY: number,
    targets: CardTargetPoint[],
    castReady: boolean,
    accentHex = GOLD_BRIGHT,
  ): void {
    if (this.disposed) return;
    const picked = pickUpToThreeTargets(targets);
    if (picked.length === 0) {
      this.hide();
      return;
    }

    this.ensureMounted();
    this.svg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);

    if (!this.visible && this.alpha < 0.05) {
      this.curOriginX = originX;
      this.curOriginY = originY;
    }

    this.targetOriginX = originX;
    this.targetOriginY = originY;
    this.activeTargets = picked;
    this.castReady = castReady;
    this.accentHex = accentHex || GOLD_BRIGHT;
    this.visible = true;

    this.svg.style.display = 'block';
    this.svg.classList.add('is-visible');
    this.svg.classList.toggle('is-cast-ready', castReady);

    if (this.rafId === null) {
      this.lastTickMs = performance.now();
      this.renderFrame(0.016);
      this.rafId = requestAnimationFrame((now) => this.tick(now));
    }
  }

  public hide(immediate = false): void {
    if (this.disposed) return;
    this.visible = false;
    this.castReady = false;
    this.svg.classList.remove('is-visible', 'is-cast-ready');
    if (immediate || this.reducedMotion) {
      this.alpha = 0;
      this.readyBlend = 0;
      this.svg.style.opacity = '0';
      this.svg.style.display = 'none';
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
  }

  // The overlay is reused between fights. Do not retain its previous arena.
  public detach(): void {
    this.hide(true);
    this.activeTargets = [];
    this.svg.remove();
  }

  public dispose(): void {
    this.detach();
    this.disposed = true;
    window.removeEventListener('resize', this.boundResize);
  }

  private tick(now: number): void {
    if (this.disposed) return;
    const dt = clamp((now - this.lastTickMs) / 1000, 0.001, 0.05);
    this.lastTickMs = now;
    this.renderFrame(dt);

    if (!this.visible && this.alpha <= 0.01) {
      this.alpha = 0;
      this.readyBlend = 0;
      this.svg.style.opacity = '0';
      this.svg.style.display = 'none';
      this.rafId = null;
      return;
    }

    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  private renderFrame(dt: number): void {
    this.elapsedSec += dt;

    // Smooth responsive origin following & fade transitions
    const followK = this.reducedMotion ? 1 : 1 - Math.exp(-26 * dt);
    this.curOriginX = lerp(this.curOriginX, this.targetOriginX, followK);
    this.curOriginY = lerp(this.curOriginY, this.targetOriginY, followK);

    const alphaRate = this.visible ? 11.5 : 8.2;
    this.alpha = clamp(this.alpha + (this.visible ? 1 : -1) * alphaRate * dt, 0, 1);

    const readyTarget = this.castReady ? 1 : 0;
    this.readyBlend = clamp(
      this.readyBlend + (readyTarget - this.readyBlend) * Math.min(1, dt * 14),
      0,
      1,
    );

    const pulse = this.reducedMotion
      ? 0.5
      : 0.5 + 0.5 * Math.sin(this.elapsedSec * (5.2 + this.readyBlend * 5.8));

    this.svg.style.opacity = this.alpha.toFixed(3);

    const x0 = this.curOriginX;
    const y0 = this.curOriginY;

    // Update origin seal
    const originColor = blendHex(this.accentHex, GOLD_BRIGHT, 0.25 + this.readyBlend * 0.75);
    const originScale = 0.92 + this.readyBlend * (0.28 + pulse * 0.16);
    const originRot = this.reducedMotion ? 0 : this.elapsedSec * (55 + this.readyBlend * 90);
    this.originGroup.setAttribute(
      'transform',
      `translate(${x0.toFixed(1)}, ${y0.toFixed(1)}) scale(${originScale.toFixed(3)})`,
    );
    this.originOuterRing.setAttribute('stroke', originColor);
    this.originOuterRing.setAttribute('transform', `rotate(${originRot.toFixed(1)})`);
    this.originInnerStar.setAttribute('fill', blendHex(originColor, GOLD_PEAK, 0.55 + this.readyBlend * 0.45));
    this.originInnerStar.setAttribute('transform', `rotate(${(-originRot * 0.75).toFixed(1)})`);

    const dashOffset = this.reducedMotion
      ? 0
      : -(this.elapsedSec * (115 + this.readyBlend * 115));

    for (let i = 0; i < MAX_ARC_SLOTS; i++) {
      const slot = this.slots[i];
      const tgt = this.activeTargets[i];
      if (!tgt) {
        slot.group.style.display = 'none';
        continue;
      }
      slot.group.style.display = 'inline';

      const x1 = tgt.x;
      const y1 = tgt.y;
      const fanSpreadOffset =
        this.activeTargets.length > 1
          ? (i - (this.activeTargets.length - 1) / 2) * 34
          : 0;
      const p0: Vec2 = { x: x0, y: y0 };
      const p3: Vec2 = { x: x1, y: y1 };
      const {p1,p2}=cardArch(p0,p3,fanSpreadOffset);

      const pathD = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;

      const baseTone = blendHex(this.accentHex, getTargetKindAccent(tgt.kind, this.accentHex), 0.38);
      const activeTone = blendHex(baseTone, GOLD_BRIGHT, this.readyBlend * 0.88);
      const tipTone = blendHex(activeTone, GOLD_PEAK, 0.48 + this.readyBlend * 0.45);

      slot.grad.setAttribute('x1', p0.x.toFixed(1));
      slot.grad.setAttribute('y1', p0.y.toFixed(1));
      slot.grad.setAttribute('x2', p3.x.toFixed(1));
      slot.grad.setAttribute('y2', p3.y.toFixed(1));
      slot.stop0.setAttribute('stop-color', activeTone);
      slot.stop1.setAttribute('stop-color', activeTone);
      slot.stop2.setAttribute('stop-color', tipTone);

      const glowWidth = 8.5 + this.readyBlend * (4.5 + pulse * 2.2);
      slot.outerGlow.setAttribute('d', pathD);
      slot.outerGlow.setAttribute('stroke-width', glowWidth.toFixed(2));
      slot.outerGlow.setAttribute('opacity', (0.36 + this.readyBlend * (0.34 + pulse * 0.14)).toFixed(3));

      slot.runeDash.setAttribute('d', pathD);
      slot.runeDash.setAttribute('stroke-width', (3.3 + this.readyBlend * 1.15).toFixed(2));
      slot.runeDash.setAttribute('stroke-dashoffset', dashOffset.toFixed(1));

      slot.coreFilament.setAttribute('d', pathD);
      slot.coreFilament.setAttribute('stroke', tipTone);
      slot.coreFilament.setAttribute('stroke-width', (1.3 + this.readyBlend * 0.85).toFixed(2));
      slot.coreFilament.setAttribute('opacity', (0.62 + this.readyBlend * 0.34).toFixed(3));

      // Traveling diamond chevrons along exact cubic Bézier curve
      const beadSpeed = this.reducedMotion ? 0 : 0.72 + this.readyBlend * 0.58;
      for (let b = 0; b < BEADS_PER_ARC; b++) {
        const bead = slot.beads[b];
        const t = ((this.elapsedSec * beadSpeed + b / BEADS_PER_ARC + i * 0.13) % 1 + 1) % 1;
        const pos = evalCubicBezier(p0, p1, p2, p3, t);
        const deriv = evalCubicBezierDeriv(p0, p1, p2, p3, t);
        const deg = (Math.atan2(deriv.y, deriv.x) * 180) / Math.PI;
        const env = Math.sin(t * Math.PI);
        const sc = 0.72 + this.readyBlend * 0.38;
        bead.setAttribute(
          'transform',
          `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${sc.toFixed(2)})`,
        );
        bead.setAttribute('fill', tipTone);
        bead.setAttribute('opacity', (env * (0.65 + this.readyBlend * 0.35)).toFixed(3));
      }

      // Rotating diamond reticle + tangent-aligned arrowhead at target point
      const endDeriv = evalCubicBezierDeriv(p0, p1, p2, p3, 0.985);
      const endAngleDeg = (Math.atan2(endDeriv.y, endDeriv.x) * 180) / Math.PI;
      const retScale = 0.94 + this.readyBlend * (0.2 + pulse * 0.12);
      const outerSpin = this.reducedMotion ? 0 : this.elapsedSec * (44 + this.readyBlend * 72);
      const innerSpin = this.reducedMotion ? 0 : -this.elapsedSec * (64 + this.readyBlend * 86);

      slot.reticleGroup.setAttribute(
        'transform',
        `translate(${p3.x.toFixed(1)}, ${p3.y.toFixed(1)}) scale(${retScale.toFixed(3)})`,
      );
      slot.outerDiamond.setAttribute('stroke', activeTone);
      slot.outerDiamond.setAttribute('stroke-width', (1.9 + this.readyBlend * 0.9).toFixed(2));
      slot.outerDiamond.setAttribute('transform', `rotate(${outerSpin.toFixed(1)})`);

      slot.innerDiamond.setAttribute('stroke', tipTone);
      slot.innerDiamond.setAttribute('fill', hexAlpha(activeTone, 0.14 + this.readyBlend * 0.16));
      slot.innerDiamond.setAttribute('transform', `rotate(${innerSpin.toFixed(1)})`);

      slot.ticksGroup.setAttribute('stroke', tipTone);
      slot.ticksGroup.setAttribute('transform', `rotate(${(outerSpin * 0.5).toFixed(1)})`);

      slot.arrowHead.setAttribute('fill', tipTone);
      slot.arrowHead.setAttribute('transform', `rotate(${endAngleDeg.toFixed(1)})`);
    }
  }
}

/** cloneNode copies the card's live labels but leaves canvas pixels empty. */
function cloneFace(source:HTMLElement) {
  const face=source.cloneNode(true) as HTMLElement;
  face.style.transform='none';
  const src=source.querySelector('canvas');
  if (src) face.querySelector('canvas')?.getContext('2d',{willReadFrequently:true})?.drawImage(src,0,0);
  return face;
}

// A fixed brush silhouette and its two curling streamers share one painted
// surface for the live projectile and its afterimages. Only transform and
// opacity change during the dash, including the hand-off from face to blade.
const cometStamps=new Map<string,string>();
function cometStamp(accent:string) {
  const existing=cometStamps.get(accent);
  if(existing)return existing;
  const paper=document.createElement('canvas');
  paper.width=160;paper.height=256;
  const p=paper.getContext('2d',{willReadFrequently:true});
  if(!p)return accent;
  const light=p.createRadialGradient(80,78,2,80,86,78);
  light.addColorStop(0,'#fffceb');light.addColorStop(.34,hexAlpha(accent,.69));light.addColorStop(1,hexAlpha(accent,0));
  p.fillStyle=light;p.fillRect(0,0,160,180);
  const sweep=p.createLinearGradient(0,0,0,256);
  sweep.addColorStop(0,'#fffef1');sweep.addColorStop(.29,GOLD_PEAK);sweep.addColorStop(.52,accent);sweep.addColorStop(1,hexAlpha(accent,0));
  p.fillStyle=sweep;
  p.beginPath();p.moveTo(80,0);p.lineTo(116,65);p.quadraticCurveTo(99,123,82,254);
  p.quadraticCurveTo(68,145,43,66);p.closePath();p.fill();
  p.fillStyle='#fffee5';p.beginPath();p.moveTo(80,0);p.lineTo(91,60);p.lineTo(79,195);p.lineTo(68,59);p.fill();
  for(let side=0;side<2;side++){
    p.save();p.translate(side?160:0,0);p.scale(side?-1:1,1);
    p.fillStyle=sweep;
    p.beginPath();p.moveTo(79,24);p.bezierCurveTo(-7,96,68,123,37,234);
    p.bezierCurveTo(104,166,12,112,79,24);p.fill();
    p.strokeStyle=GOLD_PEAK;p.lineWidth=2;
    p.beginPath();p.moveTo(59,63);p.quadraticCurveTo(18,100,38,141);p.stroke();
    for(let k=0;k<6;k++){
      p.fillStyle=k%2?accent:GOLD_PEAK;
      p.fillRect(13+((k*23+side*3)%38),80+22*k,k%2?4:6,k%3?3:7);
    }
    p.restore();
  }
  p.fillStyle='#fff9e7';p.beginPath();p.moveTo(0,66);p.lineTo(82,62);p.lineTo(160,66);p.lineTo(78,70);p.fill();
  const image='url('+paper.toDataURL('image/png')+') center/100% 100% no-repeat';
  cometStamps.set(accent,image);
  return image;
}

function buildFlightCardShell(
  card: CombatCardInstance,
  rect: CardFlightRect,
  accentHex: string,
  tierLabel: string,
): { root: HTMLDivElement; content: HTMLDivElement; sheen: HTMLDivElement } {
  const root = document.createElement('div');
  root.className = `cf-flight-card cat-${card.category}${card.treasureTier ? ` tier-${card.treasureTier}` : ''}`;
  root.style.cssText = `position:fixed;left:0;top:0;width:${rect.w}px;height:${rect.h}px;
    pointer-events:none;will-change:transform,opacity;transform-origin:center center;
    --fan-w:${rect.w}px;--fan-h:${rect.h}px;`;
  const content = document.createElement('div');
  content.className='cf-card-content';
  content.style.cssText='position:absolute;inset:0;pointer-events:none;will-change:opacity;';
  if(rect.face) {
    content.append(cloneFace(rect.face));
  } else {
    content.style.cssText+=`display:grid;place-content:center;background:#112631;color:${GOLD_PEAK};border:2px solid ${accentHex};`;
    content.innerHTML=`<b>${escapeHtml(tierLabel)}</b><strong>${escapeHtml(card.name)}</strong>`;
  }
  const sheen = document.createElement('div');
  sheen.className = 'cf-core-sheen';
  sheen.style.cssText = `position:absolute;inset:0;opacity:0;pointer-events:none;will-change:opacity;background:${cometStamp(accentHex)};`;

  root.append(content, sheen);
  return { root, content, sheen };
}

function buildImpactBurstElement(toPoint: Vec2, accentHex: string): {
  host: HTMLDivElement;
  ring: HTMLDivElement;
  ringInner: HTMLDivElement;
  star: SVGSVGElement;
  shards: Array<{ el: HTMLDivElement; angle: number; dist: number }>;
} {
  const host = document.createElement('div');
  host.className = 'cf-impact-burst';
  host.style.cssText = `position:fixed;left:${toPoint.x.toFixed(1)}px;top:${toPoint.y.toFixed(1)}px;width:0;height:0;pointer-events:none;display:none;z-index:76;`;

  const ring = document.createElement('div');
  ring.className = 'cf-impact-ring';
  ring.style.cssText = `position:absolute;left:-46px;top:-46px;width:92px;height:92px;border-radius:50%;border:2.5px solid ${GOLD_PEAK};box-shadow:0 0 18px ${accentHex}, inset 0 0 12px ${hexAlpha(accentHex, 0.7)};will-change:transform,opacity;`;

  const ringInner = document.createElement('div');
  ringInner.className = 'cf-impact-diamond';
  ringInner.style.cssText = `position:absolute;left:-24px;top:-24px;width:48px;height:48px;border:2px solid ${accentHex};background:${hexAlpha(GOLD_PEAK, 0.25)};box-shadow:0 0 14px ${GOLD_BRIGHT};will-change:transform,opacity;`;

  const star = createSvgEl('svg', {
    class: 'cf-impact-star',
    viewBox: '-60 -60 120 120',
    width: '120',
    height: '120',
  });
  star.style.cssText = 'position:absolute;left:-60px;top:-60px;overflow:visible;will-change:transform,opacity;';
  star.appendChild(
    createSvgEl('polygon', {
      points:
        '0,-56 5,-10 38,-38 10,-5 56,0 10,5 38,38 5,10 0,56 -5,10 -38,38 -10,5 -56,0 -10,-5 -38,-38 -5,-10',
      fill: GOLD_PEAK,
      stroke: accentHex,
      'stroke-width': '1.6',
    }),
  );

  const shards: Array<{ el: HTMLDivElement; angle: number; dist: number }> = [];
  const shardCount = 6;
  for (let i = 0; i < shardCount; i++) {
    const angle = (i / shardCount) * Math.PI * 2 + 0.35;
    const dist = 42 + (i % 2) * 20;
    const el = document.createElement('div');
    el.className = 'cf-impact-shard';
    const sz = i % 2 === 0 ? 7 : 5;
    el.style.cssText = `position:absolute;left:${(-sz / 2).toFixed(1)}px;top:${(-sz / 2).toFixed(1)}px;width:${sz}px;height:${sz}px;background:${i % 2 === 0 ? GOLD_PEAK : accentHex};box-shadow:0 0 8px ${accentHex};will-change:transform,opacity;`;
    host.appendChild(el);
    shards.push({ el, angle, dist });
  }

  host.append(ring, ringInner, star);
  return { host, ring, ringInner, star, shards };
}

/**
 * 3-Stage Continuous Luminous Card Flight Engine:
 *  - 0% -> 24% : Anticipation lift, rotation straightening, golden edge charge
 *  - 24% -> 82%: Curved Bézier dash morphing into a directional energy sword-shuttle
 *                with 5-layer fading pixel phantoms + evenly sampled WebGL sparks
 *  - 82% -> 100%: Pinpoint arrival invoking `onArrive()` seamlessly into starburst + shock ring
 */
export function launchCardFlight(opts: CardFlightOptions): Promise<void> {
  const layer = ensureFlightLayer();
  const accentHex = opts.accentHex || getCardAccentHex(opts.card);
  const tierLabel = opts.tierLabel || getCardTierLabel(opts.card);
  const reduced = !!opts.reducedMotion;

  const cx0 = opts.fromRect.x + opts.fromRect.w * 0.5;
  const cy0 = opts.fromRect.y + opts.fromRect.h * 0.5;
  const toX = opts.toPoint.x;
  const toY = opts.toPoint.y;
  const initRot = opts.fromRect.rotDeg ?? 0;

  const dist = Math.hypot(toX - cx0, toY - cy0);
  const speed = Math.max(1, opts.speedMult ?? 1);
  const baseDurMs = clamp(485 + dist * 0.16, 505, 625);
  const totalMs = reduced ? 150 : Math.max(190,Math.round(baseDurMs/speed));

  const liftH=clamp(18+dist*.097,26,opts.fromRect.h*.5);
  const p0: Vec2 = { x: cx0 + (toX - cx0) * 0.03, y: Math.max(opts.fromRect.h*.53,cy0 - liftH) };
  const p3: Vec2 = { x: toX, y: toY };
  const {p1,p2}=cardArch(p0,p3);
  const reachScale=clamp((dist+liftH)/(opts.fromRect.h*1.6),.32,1);

  const targetLeanRot = clamp((toX - cx0) * 0.035, -14, 14);
  const { root: cardEl, content: contentEl, sheen: sheenEl } = buildFlightCardShell(
    opts.card,
    opts.fromRect,
    accentHex,
    tierLabel,
  );
  const burst = buildImpactBurstElement(p3, accentHex);

  // 5-layer fading pixel phantom trail nodes
  const phantoms: Array<{
    el: HTMLDivElement;
    active: boolean;
    bornMs: number;
    x: number;
    y: number;
    rot: number;
    sx: number;
    sy: number;
  }> = [];

  if (!reduced) {
    for (let i = 0; i < FLIGHT_PHANTOM_COUNT; i++) {
      const pel = document.createElement('div');
      pel.className = 'cf-phantom';
      pel.style.cssText = [
        'position:fixed',
        'left:0',
        'top:0',
        `width:${opts.fromRect.w.toFixed(1)}px`,
        `height:${opts.fromRect.h.toFixed(1)}px`,
        'pointer-events:none',
        'opacity:0',
        'will-change:transform,opacity',
        'transform-origin:center center',
        `background:${cometStamp(accentHex)}`,
      ].join(';');
      layer.appendChild(pel);
      phantoms.push({ el: pel, active: false, bornMs: 0, x: cx0, y: cy0, rot: initRot, sx: 1, sy: 1 });
    }
  }

  layer.append(cardEl, burst.host);

  return new Promise<void>((resolve) => {
    const startMs = opts.clock();
    let prevMs = startMs;
    let prevX = cx0;
    let prevY = cy0;
    let prevProgress=0;
    let emitted=0;
    const trailEnd=reduced ? .72 : .82;
    const trailSamples=Math.max(1,Math.round(totalMs*(trailEnd-.14)*.06));
    // No more sparks on a 320 Hz display than on a 60 Hz one. At 30 Hz,
    // interpolate the missing positions so the ribbon doesn't break up.
    const trace=(x:number,y:number,progress:number)=>{
      const through=Math.min(trailSamples,Math.floor(trailSamples*(progress-.14)/(trailEnd-.14)+1e-8));
      if(through>emitted && progress>prevProgress) {
        const seconds=(progress-prevProgress)*totalMs*.001;
        const vx=(x-prevX)/seconds,vy=(y-prevY)/seconds;
        // Avoid spending a long frame's entire budget on a catch-up burst.
        emitted=Math.max(emitted,through-4);
        while(emitted<through) {
          const at=.14+(trailEnd-.14)*(++emitted/trailSamples);
          const u=clamp((at-prevProgress)/(progress-prevProgress),0,1);
          opts.onProgress?.(lerp(prevX,x,u),lerp(prevY,y,u),vx,vy,at);
        }
      }
      prevX=x;
      prevY=y;
      prevProgress=progress;
    };
    let lastPhantomMs = startMs;
    let phantomCursor = 0;
    let arrived = false;
    let resolved = false;

    const cleanup = () => {
      if (resolved) return;
      resolved = true;
      cardEl.remove();
      burst.host.remove();
      for (const ph of phantoms) ph.el.remove();
      resolve();
    };

    const fireArriveOnce = () => {
      if (arrived) return;
      arrived = true;
      try {
        opts.onArrive?.();
      } catch {
        // Keep DOM cleanup resilient even if a callback throws.
      }
    };

    const setCardTransform = (x: number, y: number, rot: number, sx: number, sy: number) => {
      const tx = x - opts.fromRect.w * 0.5;
      const ty = y - opts.fromRect.h * 0.5;
      cardEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    };

    setCardTransform(cx0, cy0, initRot, 1, 1);

    const frame = () => {
      if(!cardEl.isConnected){cleanup();return;}
      const now=opts.clock();
      if(now<=prevMs){requestAnimationFrame(frame);return;}
      const elapsed = now - startMs;
      prevMs = now;
      const p = clamp(elapsed / totalMs, 0, 1);

      if (reduced) {
        // Crisp low-motion alternative: quick glide + clean arrival pulse
        const u = easeOutCubic(Math.min(1, p / 0.72));
        const x = lerp(cx0, toX, u);
        const y = lerp(cy0, toY, u);
        const sc = lerp(1.0, 0.55, u);
        setCardTransform(x, y, lerp(initRot, 0, u), sc, sc);
        cardEl.style.opacity = p < 0.72 ? (1 - u * 0.55).toFixed(3) : '0';

        if (!arrived)trace(x,y,Math.min(p,trailEnd));
        if (p >= 0.72) {
          fireArriveOnce();
          const bU = clamp((p - 0.72) / 0.28, 0, 1);
          burst.host.style.display = 'block';
          burst.ring.style.transform = `scale(${lerp(0.35, 1.35, bU).toFixed(3)})`;
          burst.ring.style.opacity = (1 - bU).toFixed(3);
          burst.ringInner.style.opacity = '0';
          burst.star.style.opacity = (0.75 * (1 - bU)).toFixed(3);
          burst.star.style.transform = `scale(${lerp(0.4, 1.0, bU).toFixed(3)})`;
          for (const sh of burst.shards) sh.el.style.opacity = '0';
        }
        if (p >= 1) {
          fireArriveOnce();
          cleanup();
          return;
        }
        requestAnimationFrame(frame);
        return;
      }

      if (p < 0.24) {
        // Stage 1 (0% -> 24%): Anticipation Lift, Straighten & Golden Charge
        const s1 = easeOutCubic(p / 0.24);
        const x = lerp(cx0, p0.x, s1);
        const y = lerp(cy0, p0.y, s1);
        const rot = lerpAngleDeg(initRot, targetLeanRot, s1);
        const sx = lerp(1.0, 1.07, s1);
        const sy = lerp(1.0, 1.1, s1);

        setCardTransform(x, y, rot, sx, sy);
        cardEl.style.opacity = '1';
        sheenEl.style.opacity = (s1 * 0.18).toFixed(3);
        contentEl.style.opacity = '1';

        trace(x,y,p);
      } else if (p < 0.82) {
        // Stage 2 (24% -> 82%): Curved Bézier High-Speed Sword-Shuttle Dash
        const rawU = (p - 0.24) / 0.58;
        const u = 0.22 * rawU + 0.78 * Math.pow(rawU, 1.72);
        const pos = evalCubicBezier(p0, p1, p2, p3, u);
        const deriv = evalCubicBezierDeriv(p0, p1, p2, p3, u);
        const flightDeg = (Math.atan2(deriv.y, deriv.x) * 180) / Math.PI + 90;
        const rot = lerpAngleDeg(targetLeanRot, flightDeg, smoothstep(0, 0.34, rawU));

        const morph = smoothstep(0.06, 0.72, rawU);
        const sx = lerp(1.07,0.42,morph);
        const stretch = Math.sin(rawU * Math.PI * 0.78);
        const tipCompress = lerp(1.0, 0.52, smoothstep(0.76, 1.0, rawU));
        const sy = lerp(1.10,1.23,stretch)*tipCompress*lerp(1,reachScale,morph);
        // Track the leading point. Following the centre of an elongated card
        // would let the blade pass through the target before onArrive.
        const reach=opts.fromRect.h*sy*.49*smoothstep(.27,.77,rawU);
        const angle=rot*Math.PI/180;
        pos.x-=reach*Math.sin(angle);
        pos.y+=reach*Math.cos(angle);

        setCardTransform(pos.x, pos.y, rot, sx, sy);
        const changeover=smoothstep(0.02,0.49,rawU);
        sheenEl.style.opacity=lerp(.18,1,changeover).toFixed(3);
        contentEl.style.opacity=(1-changeover).toFixed(3);

        // Stream from the luminous shoulder so the tail stays attached as
        // the blade contracts on its last approach.
        const plume=reach*lerp(.58,1,smoothstep(.76,1,rawU));
        trace(pos.x+plume*Math.sin(angle),pos.y-plume*Math.cos(angle),p);

        // Stamp a crisp diamond comet phantom every ~16ms
        if (now - lastPhantomMs >= 16 && phantoms.length > 0) {
          lastPhantomMs = now;
          const ph = phantoms[phantomCursor % phantoms.length];
          phantomCursor += 1;
          ph.active = true;
          ph.bornMs = now;
          ph.x = pos.x;
          ph.y = pos.y;
          ph.rot = rot;
          ph.sx = sx * 0.78;
          ph.sy = sy * 0.88;
        }
      } else {
        // Stage 3 (82% -> 100%): Seamless Impact Burst & Arrival Handoff
        if (!arrived) {
          cardEl.style.opacity = '0';
          burst.host.style.display = 'block';
          trace(toX,toY,trailEnd);
          fireArriveOnce();
        }
        const bU = clamp((p - 0.82) / 0.18, 0, 1);
        const bEase = easeOutCubic(bU);
        const fade = 1 - bU;

        burst.ring.style.transform = `scale(${lerp(0.22, 1.88, bEase).toFixed(3)})`;
        burst.ring.style.opacity = (fade * 0.95).toFixed(3);

        burst.ringInner.style.transform = `rotate(${lerp(45, 112, bEase).toFixed(1)}deg) scale(${lerp(0.32, 1.4, bEase).toFixed(3)})`;
        burst.ringInner.style.opacity = (fade * 0.85).toFixed(3);

        burst.star.style.transform = `rotate(${lerp(0, 26, bEase).toFixed(1)}deg) scale(${lerp(0.35, 1.38, bEase).toFixed(3)})`;
        burst.star.style.opacity = (Math.pow(fade, 0.72)).toFixed(3);

        for (const sh of burst.shards) {
          const r = sh.dist * bEase;
          const sx = Math.cos(sh.angle) * r;
          const sy = Math.sin(sh.angle) * r;
          sh.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${(bEase * 120).toFixed(0)}deg) scale(${lerp(1.15, 0.25, bU).toFixed(2)})`;
          sh.el.style.opacity = fade.toFixed(3);
        }
      }

      // Update active phantom trail decay
      for (const ph of phantoms) {
        if (!ph.active) continue;
        const age = clamp((now - ph.bornMs) / 115, 0, 1);
        if (age >= 1) {
          ph.active = false;
          ph.el.style.opacity = '0';
          continue;
        }
        const phFade = (1 - age) * (1 - age) * 0.56;
        const shrink = lerp(1, 0.68, age);
        const tx = ph.x - opts.fromRect.w * 0.5;
        const ty = ph.y - opts.fromRect.h * 0.5;
        ph.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${ph.rot.toFixed(1)}deg) scale(${(ph.sx * shrink).toFixed(3)}, ${(ph.sy * shrink).toFixed(3)})`;
        ph.el.style.opacity = phFade.toFixed(3);
      }

      if (p >= 1) {
        fireArriveOnce();
        cleanup();
        return;
      }
      requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
  });
}

/**
 * Light downward-arcing card flip flight into the bottom-left 【牌库】 icon on Tuck (置底换牌).
 */
export function launchTuckFlight(
  fromRect: CardFlightRect,
  drawPileRect: { x: number; y: number; w?: number; h?: number },
  reducedMotion = false,
  clock:()=>number=()=>performance.now(),
): Promise<void> {
  const layer = ensureFlightLayer();
  const cx0 = fromRect.x + fromRect.w * 0.5;
  const cy0 = fromRect.y + fromRect.h * 0.5;
  const toX = drawPileRect.x + (drawPileRect.w ?? 0) * 0.5;
  const toY = drawPileRect.y + (drawPileRect.h ?? 0) * 0.5;
  const initRot = fromRect.rotDeg ?? 0;

  const cardEl = document.createElement('div');
  cardEl.className = 'cf-tuck-card';
  cardEl.style.cssText = [
    'position:fixed',
    'left:0',
    'top:0',
    `width:${fromRect.w.toFixed(1)}px`,
    `height:${fromRect.h.toFixed(1)}px`,
    'pointer-events:none',
    'will-change:transform,opacity',
    'transform-origin:center center',
    `border:2px solid ${JADE_TUCK}`,
    'background:linear-gradient(155deg, #253d3b 0%, #151824 55%, #1d2232 100%)',
    `box-shadow:0 0 18px ${hexAlpha(JADE_TUCK, 0.55)}, inset 0 0 12px rgba(255,209,102,0.22)`,
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'color:#d6f5ef',
    'font-weight:900',
    'font-size:15px',
    'letter-spacing:2px',
  ].join(';');
  cardEl.innerHTML = `<span style="padding:4px 8px;border:1px solid rgba(158,203,195,0.65);background:rgba(16,22,28,0.68);">置底</span>`;

  if(fromRect.face) {
    const face=cloneFace(fromRect.face);
    const back=document.createElement('img');
    back.src=assetUrl('./assets/card_back.png');
    back.alt='';
    back.style.cssText='position:absolute;inset:0;width:100%;height:100%;transform:rotateY(180deg) translateZ(1px);backface-visibility:hidden';
    face.style.cssText+=';backface-visibility:hidden;transform:translateZ(1px);transition:none';
    cardEl.style.transformStyle='preserve-3d';
    cardEl.style.willChange='transform';
    cardEl.style.setProperty('--fan-w',`${fromRect.w}px`);
    cardEl.style.setProperty('--fan-h',`${fromRect.h}px`);
    cardEl.replaceChildren(face,back);
  }
  const pilePulse = document.createElement('div');
  pilePulse.className = 'cf-pile-pulse';
  pilePulse.style.cssText = `position:fixed;left:${(toX - 24).toFixed(1)}px;top:${(toY - 24).toFixed(1)}px;width:48px;height:48px;border-radius:50%;border:2px solid ${JADE_TUCK};box-shadow:0 0 14px ${JADE_TUCK};opacity:0;pointer-events:none;will-change:transform,opacity;`;

  const ghosts: HTMLDivElement[] = [];
  if (!reducedMotion) {
    for (let i = 0; i < 3; i++) {
      const g = document.createElement('div');
      g.className = 'cf-phantom cf-tuck-phantom';
      g.style.cssText = `position:fixed;left:0;top:0;width:${fromRect.w.toFixed(1)}px;height:${fromRect.h.toFixed(1)}px;border:1.5px solid ${JADE_TUCK};background:${hexAlpha(JADE_TUCK, 0.22)};opacity:0;pointer-events:none;will-change:transform,opacity;`;
      layer.appendChild(g);
      ghosts.push(g);
    }
  }

  layer.append(cardEl, pilePulse);

  const p0: Vec2 = { x: cx0, y: cy0 };
  const p1: Vec2 = { x: lerp(cx0, toX, 0.25), y: cy0 - (reducedMotion?0:fromRect.h*.46) };
  const p2: Vec2 = { x: lerp(cx0, toX, 0.72), y: toY - (reducedMotion?0:fromRect.h*.31) };
  const p3: Vec2 = { x: toX, y: toY };
  const totalMs = reducedMotion ? 100 : 335;

  return new Promise<void>((resolve) => {
    const startMs = clock();
    const trail: Array<{ x: number; y: number; rot: number; sc: number }> = [];

    const frame = () => {
      if(!cardEl.isConnected){resolve();return;}
      const p=clamp((clock()-startMs)/totalMs,0,1);
      const flightP = clamp(p / 0.82, 0, 1);
      const u = easeInOutQuad(flightP);

      if (flightP < 1) {
        const pos = evalCubicBezier(p0, p1, p2, p3, u);
        const rot = lerp(initRot, reducedMotion ? 0 : -23, u);
        const flipY = reducedMotion ? 0 : lerp(0, 180, smoothstep(0.1, 0.85, u));
        const sc = lerp(1.0, 0.22, u);
        const tx = pos.x - fromRect.w * 0.5;
        const ty = pos.y - fromRect.h * 0.5;
        cardEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) rotateY(${flipY.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
        // Changing parent opacity would flatten the two 3D faces.
        if (!fromRect.face) cardEl.style.opacity = lerp(1, 0.35, smoothstep(0.65, 1, u)).toFixed(3);

        if (ghosts.length > 0) {
          trail.unshift({ x: pos.x, y: pos.y, rot, sc });
          if (trail.length > 10) trail.pop();
          for (let i = 0; i < ghosts.length; i++) {
            const sample = trail[(i + 1) * 2];
            if (!sample) continue;
            const gtx = sample.x - fromRect.w * 0.5;
            const gty = sample.y - fromRect.h * 0.5;
            ghosts[i].style.transform = `translate3d(${gtx.toFixed(1)}px, ${gty.toFixed(1)}px, 0) rotate(${sample.rot.toFixed(1)}deg) scale(${(sample.sc * 0.92).toFixed(3)})`;
            ghosts[i].style.opacity = ((0.36 - i * 0.1) * (1 - u * 0.65)).toFixed(3);
          }
        }
      } else {
        cardEl.style.opacity = '0';
        for (const g of ghosts) g.style.opacity = '0';
      }

      if (p >= 0.72) {
        const rU = clamp((p - 0.72) / 0.28, 0, 1);
        pilePulse.style.transform = `scale(${lerp(0.35, 1.55, easeOutCubic(rU)).toFixed(3)})`;
        pilePulse.style.opacity = (1 - rU).toFixed(3);
      }

      if (p >= 1) {
        cardEl.remove();
        pilePulse.remove();
        for (const g of ghosts) g.remove();
        resolve();
        return;
      }
      requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
  });
}

/**
 * Ember-dissolve trajectory streaming card ashes into the bottom-right 【消耗】 icon.
 */
export function launchExhaustDissolve(
  fromRect: CardFlightRect,
  exhaustPileRect: { x: number; y: number; w?: number; h?: number },
  accentHex = GOLD_BRIGHT,
  reducedMotion = false,
  clock:()=>number=()=>performance.now(),
): Promise<void> {
  const layer = ensureFlightLayer();
  const cx0 = fromRect.x + fromRect.w * 0.5;
  const cy0 = fromRect.y + fromRect.h * 0.5;
  const toX = exhaustPileRect.x + (exhaustPileRect.w ?? 0) * 0.5;
  const toY = exhaustPileRect.y + (exhaustPileRect.h ?? 0) * 0.5;
  const emberHex = blendHex(accentHex || GOLD_BRIGHT, '#FF7A59', 0.42);

  // Brief dissolving silhouette at source rect
  const husk = document.createElement('div');
  husk.className = 'cf-exhaust-husk';
  husk.style.cssText = [
    'position:fixed',
    'left:0',
    'top:0',
    `width:${fromRect.w.toFixed(1)}px`,
    `height:${fromRect.h.toFixed(1)}px`,
    'pointer-events:none',
    'will-change:transform,opacity',
    `border:2px solid ${emberHex}`,
    `background:radial-gradient(circle at 50% 45%, ${hexAlpha(GOLD_PEAK, 0.45)} 0%, ${hexAlpha(emberHex, 0.25)} 50%, rgba(18,14,20,0.85) 100%)`,
    `box-shadow:0 0 18px ${hexAlpha(emberHex, 0.7)}`,
    `transform:translate3d(${fromRect.x.toFixed(1)}px, ${fromRect.y.toFixed(1)}px, 0) rotate(${(fromRect.rotDeg ?? 0).toFixed(1)}deg)`,
  ].join(';');
  layer.appendChild(husk);

  const pilePulse = document.createElement('div');
  pilePulse.className = 'cf-pile-pulse cf-exhaust-pulse';
  pilePulse.style.cssText = `position:fixed;left:${(toX - 24).toFixed(1)}px;top:${(toY - 24).toFixed(1)}px;width:48px;height:48px;border-radius:50%;border:2px solid ${emberHex};box-shadow:0 0 16px ${emberHex};opacity:0;pointer-events:none;will-change:transform,opacity;`;
  layer.appendChild(pilePulse);

  interface EmberMote {
    el: HTMLDivElement;
    p0: Vec2;
    p1: Vec2;
    p2: Vec2;
    delay: number;
    dur: number;
    spin: number;
  }

  const motes: EmberMote[] = [];
  const moteCount = reducedMotion ? 3 : 9;
  for (let i = 0; i < moteCount; i++) {
    const frac = i / Math.max(1, moteCount - 1);
    const sx = cx0 + (frac - 0.5) * fromRect.w * 0.72;
    const sy = cy0 + ((i % 3) - 1) * fromRect.h * 0.26;
    const sz = i % 3 === 0 ? 7 : i % 2 === 0 ? 6 : 4;
    const col = i % 3 === 0 ? GOLD_PEAK : i % 2 === 0 ? emberHex : accentHex;

    const el = document.createElement('div');
    el.className = 'cf-exhaust-ember';
    el.style.cssText = `position:fixed;left:0;top:0;width:${sz}px;height:${sz}px;background:${col};box-shadow:0 0 10px ${col};opacity:0;pointer-events:none;will-change:transform,opacity;image-rendering:pixelated;`;
    layer.appendChild(el);

    const spread = (frac - 0.5) * 140;
    motes.push({
      el,
      p0: { x: sx, y: sy },
      p1: { x: lerp(sx, toX, 0.34) + spread * 0.55, y: sy - 38 - (i % 4) * 18 },
      p2: { x: lerp(sx, toX, 0.76) + spread * 0.25, y: lerp(sy, toY, 0.52) - 14 },
      delay: reducedMotion ? 0 : i * 0.032,
      dur: reducedMotion ? 0.78 : 0.64 + (i % 3) * 0.08,
      spin: (i % 2 === 0 ? 1 : -1) * (160 + i * 24),
    });
  }

  const totalMs = reducedMotion ? 115 : 370;

  return new Promise<void>((resolve) => {
    const startMs = clock();

    const frame = () => {
      if(!husk.isConnected){resolve();return;}
      const p=clamp((clock()-startMs)/totalMs,0,1);

      // Dissolve source card husk swiftly over first 34%
      const huskP = clamp(p / 0.34, 0, 1);
      if (huskP < 1) {
        const sc = lerp(1.0, 0.78, huskP);
        husk.style.transform = `translate3d(${fromRect.x.toFixed(1)}px, ${(fromRect.y - huskP * 14).toFixed(1)}px, 0) rotate(${(fromRect.rotDeg ?? 0).toFixed(1)}deg) scale(${sc.toFixed(3)})`;
        husk.style.opacity = (1 - huskP).toFixed(3);
      } else {
        husk.style.opacity = '0';
      }

      // Stream glowing pixel embers into exhaust pile
      for (const m of motes) {
        const mp = clamp((p - m.delay) / m.dur, 0, 1);
        if (mp <= 0 || mp >= 1) {
          m.el.style.opacity = '0';
          continue;
        }
        const u = easeInOutQuad(mp);
        const pos = evalCubicBezier(m.p0, m.p1, m.p2, { x: toX, y: toY }, u);
        const fade = Math.sin(mp * Math.PI);
        const sc = lerp(1.15, 0.35, u);
        m.el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) rotate(${(mp * m.spin).toFixed(0)}deg) scale(${sc.toFixed(2)})`;
        m.el.style.opacity = clamp(fade * 1.25, 0, 1).toFixed(3);
      }

      // Absorption glow on exhaust pile icon as embers land
      if (p >= 0.62) {
        const rU = clamp((p - 0.62) / 0.38, 0, 1);
        pilePulse.style.transform = `scale(${lerp(0.32, 1.5, easeOutCubic(rU)).toFixed(3)})`;
        pilePulse.style.opacity = (Math.sin(rU * Math.PI) * 0.9).toFixed(3);
      }

      if (p >= 1) {
        husk.remove();
        pilePulse.remove();
        for (const m of motes) m.el.remove();
        resolve();
        return;
      }
      requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
  });
}
