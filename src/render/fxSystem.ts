import type { FxClipInstance, GlEngine, PropDrawItem, ShockwaveItem } from './glEngine';
import type { ElementReactionKind, SignatureVfxId, TreasureTier } from '../types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  t: number;
  life: number;
  gravity: number;
  seed: number;
  color: [number, number, number, number];
  kind: 'spark' | 'star' | 'shard';
  additive: boolean;
}

interface RingFx {
  x: number;
  y: number;
  r0: number;
  r1: number;
  t: number;
  life: number;
  thick: number;
  color: [number, number, number, number];
  bagua: boolean;
  additive: boolean;
  squashY?: number;
}

interface BeamFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  t: number;
  life: number;
  substyle: number; // <10 lightning, 10..19 laser, 20..29 silk/wave ribbon, >=30 dark void rift sheath
  seed: number;
  color: [number, number, number, number];
  additive: boolean;
}

interface InkSlashFx {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  t: number;
  life: number;
  seed: number;
  color: [number, number, number, number];
  mode: 5 | 6; // 5=ink feibai brush, 6=crescent sword-qi arc
  additive: boolean;
}

interface GroundLight {
  x: number;
  y: number;
  r: number;
  t: number;
  life: number;
  color: [number, number, number, number];
  additive?: boolean;
}

interface FlameFx {
  x: number;
  y: number;
  r: number;
  t: number;
  life: number;
  seed: number;
  color: [number, number, number, number];
}

interface ActiveClip {
  clipId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  t: number;
  duration: number;
  tint: [number, number, number, number];
  additive: boolean;
}

interface ProjectileFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  arcH: number;
  t: number;
  life: number;
  size: number;
  color: [number, number, number, number];
  propId?: string;
  spinSpeed?: number;
  onImpact?: () => void;
}

/** Real pixel-art weapons, avatars, five-colored stones, flying swords, and guardian seals! */
export interface ActivePropFx {
  propId: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  arcH: number;
  w0: number;
  h0: number;
  w1: number;
  h1: number;
  rot0: number;
  rotSpeed: number;
  delay: number;
  t: number;
  life: number;
  tint: [number, number, number, number];
  additive?: boolean;
  flipX?: boolean;
  orbitCenter?: { x: number; y: number; rx: number; ry: number; ang0: number; angSpeed: number };
  easeOut?: boolean;
  onEnd?: () => void;
}

interface TreasureManifestFx {
  treasureArtId: string;
  x: number;
  y: number;
  t: number;
  life: number;
  tier: TreasureTier;
}

const MAX_PARTICLES = 420;
const MAX_RINGS = 34;
const MAX_BEAMS = 26;
const MAX_SLASHES = 28;
const MAX_LIGHTS = 26;
const MAX_PROPS = 36;

function resolveColorRgb(color: [number, number, number] | string): [number, number, number] {
  if (typeof color !== 'string') return color;
  const clean = color.replace('#', '').trim();
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) / 255,
      parseInt(clean.slice(2, 4), 16) / 255,
      parseInt(clean.slice(4, 6), 16) / 255,
    ];
  }
  return [1.0, 0.86, 0.44];
}

function resolveArrayPropId(propId: string): string {
  if (propId.startsWith('prop_')) return propId;
  switch (propId) {
    case 'array_zhuxian':
      return 'prop_array_sword';
    case 'array_wuxing':
    case 'array_jiuqu':
      return 'prop_array_five_elem';
    case 'array_bagua':
    case 'array_liangyi':
    default:
      return 'prop_array_bagua';
  }
}

export class FxSystem {
  private particles: Particle[] = [];
  private rings: RingFx[] = [];
  private beams: BeamFx[] = [];
  private slashes: InkSlashFx[] = [];
  private lights: GroundLight[] = [];
  private flames: FlameFx[] = [];
  private clips: ActiveClip[] = [];
  private projectiles: ProjectileFx[] = [];
  private props: ActivePropFx[] = [];
  private treasureManifests: TreasureManifestFx[] = [];

  public shockwaves: ShockwaveItem[] = [];
  public shakeAmp = 0;
  public shakeX = 0;
  public shakeY = 0;
  public radialOrigin: [number, number] = [640, 360];
  public radialStrength = 0;
  public screenFlash = 0;
  public flashCol: [number, number, number] = [1, 0.94, 0.78];
  public heroDuck = 0;
  public reducedMotion = false;

  public clear(): void {
    this.particles.length = 0;
    this.rings.length = 0;
    this.beams.length = 0;
    this.slashes.length = 0;
    this.lights.length = 0;
    this.flames.length = 0;
    this.clips.length = 0;
    this.projectiles.length = 0;
    this.props.length = 0;
    this.treasureManifests.length = 0;
    this.shockwaves.length = 0;
    this.shakeAmp = 0;
    this.radialStrength = 0;
    this.screenFlash = 0;
    this.heroDuck = 0;
  }

  public addShake(amp: number): void {
    const scale = this.reducedMotion ? 0.22 : 1.0;
    this.shakeAmp = Math.min(18, Math.max(this.shakeAmp, amp * scale));
  }

  public addFlash(strength: number, col: [number, number, number]): void {
    const scale = this.reducedMotion ? 0.25 : 1.0;
    this.screenFlash = Math.min(0.65, Math.max(this.screenFlash, strength * scale));
    this.flashCol = col;
  }

  public addShockwave(x: number, y: number, strength = 0.85): void {
    if (this.shockwaves.length >= 4) this.shockwaves.shift();
    this.shockwaves.push({ x, y, t: 0.01, strength: this.reducedMotion ? strength * 0.25 : strength });
  }

  public addRadialBlur(x: number, y: number, strength = 0.6): void {
    this.radialOrigin = [x, y];
    this.radialStrength = Math.max(this.radialStrength, this.reducedMotion ? strength * 0.2 : strength);
  }

  public spawnLight(x: number, y: number, r: number, color: [number, number, number, number], life = 0.45, additive = true): void {
    if (this.lights.length >= MAX_LIGHTS) this.lights.shift();
    this.lights.push({ x, y, r, color, t: 0, life, additive });
  }

  public spawnRing(
    x: number,
    y: number,
    r0: number,
    r1: number,
    color: [number, number, number, number],
    life = 0.45,
    thick = 6,
    bagua = false,
    additive = true,
    squashY = 1.0,
  ): void {
    if (this.rings.length >= MAX_RINGS) this.rings.shift();
    this.rings.push({ x, y, r0, r1, t: 0, life, thick, color, bagua, additive, squashY });
  }

  public spawnBeam(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    width: number,
    color: [number, number, number, number],
    life = 0.36,
    substyle = 5,
    additive = true,
  ): void {
    if (this.beams.length >= MAX_BEAMS) this.beams.shift();
    this.beams.push({ x0, y0, x1, y1, width, color, t: 0, life, substyle, seed: Math.random() * 100, additive });
  }

  public spawnSlash(
    x: number,
    y: number,
    w: number,
    h: number,
    rot: number,
    color: [number, number, number, number],
    mode: 5 | 6 = 6,
    life = 0.32,
    additive = true,
  ): void {
    if (this.slashes.length >= MAX_SLASHES) this.slashes.shift();
    this.slashes.push({ x, y, w, h, rot, t: 0, life, seed: Math.random() * 50, color, mode, additive });
  }

  public spawnFlame(x: number, y: number, r: number, color: [number, number, number, number], life = 0.55): void {
    this.flames.push({ x, y, r, t: 0, life, seed: Math.random() * 40, color });
  }

  public spawnProp(spec: Omit<ActivePropFx, 't'>): void {
    if (this.props.length >= MAX_PROPS) this.props.shift();
    this.props.push({ ...spec, t: 0 });
  }

  public spawnClip(
    clipId: string,
    x: number,
    y: number,
    w: number,
    h: number,
    duration = 0.55,
    tint: [number, number, number, number] = [1, 1, 1, 1],
    rot = 0,
    additive = true,
  ): void {
    this.clips.push({ clipId, x, y, w, h, rot, t: 0, duration, tint, additive });
  }

  public spawnSparks(
    x: number,
    y: number,
    count: number,
    color: [number, number, number, number],
    speed = 180,
    size = 7,
    life = 0.55,
    gravity = 160,
    kind: 'spark' | 'star' | 'shard' = 'spark',
    additive = true,
  ): void {
    const cap = this.particles.length > MAX_PARTICLES - 40 ? Math.ceil(count * 0.35) : count;
    for (let i = 0; i < cap; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (gravity > 0 ? 45 : 0),
        size: size * (0.7 + Math.random() * 0.65),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
        t: 0,
        life: life * (0.65 + Math.random() * 0.5),
        gravity,
        seed: Math.random() * 100,
        color: [...color],
        kind,
        additive,
      });
    }
  }

  public spawnPackTearSparks(x: number, y: number, color: [number, number, number]): void {
    this.spawnSparks(x, y, 6, [color[0], color[1], color[2], 1], 145, 7, 0.38, 120, 'star', true);
    this.spawnLight(x, y, 42, [color[0], color[1], color[2], 0.45], 0.22);
  }

  /**
   * Emits directional GPU pixel particles, star glints & calligraphic ink-feibai wake
   * along a flying played card's trajectory into the battlefield!
   */
  public spawnCardFlightStep(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: [number, number, number] | string,
    kind = 'deity',
  ): void {
    const rgb = resolveColorRgb(color);
    const spd = Math.hypot(vx, vy);
    const dirX = spd > 1 ? vx / spd : 0;
    const dirY = spd > 1 ? vy / spd : -1;
    const perpX = -dirY;
    const perpY = dirX;
    const ang = Math.atan2(dirY, dirX);

    const count = this.reducedMotion ? 1 : (kind === 'treasure' || kind === 'array' ? 4 : 3);
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const spread = (Math.random() - 0.5) * 18;
      const backSpd = Math.min(220, Math.max(48, spd * 0.24)) * (0.45 + Math.random() * 0.75);
      const pKind: 'spark' | 'star' | 'shard' =
        kind === 'treasure' && i === 0
          ? 'shard'
          : i % 2 === 0
            ? 'star'
            : 'spark';
      this.particles.push({
        x: x + perpX * spread - dirX * (4 + i * 3),
        y: y + perpY * spread - dirY * (4 + i * 3),
        vx: -dirX * backSpd + perpX * (Math.random() - 0.5) * 48,
        vy: -dirY * backSpd + perpY * (Math.random() - 0.5) * 48,
        size: (pKind === 'star' ? 8.5 : 6.2) * (0.75 + Math.random() * 0.45),
        rot: ang + (Math.random() - 0.5) * 0.8,
        vr: (Math.random() - 0.5) * 7,
        t: 0,
        life: 0.24 + Math.random() * 0.16,
        gravity: -18,
        seed: Math.random() * 100,
        color: [rgb[0], rgb[1], rgb[2], 0.92],
        kind: pKind,
        additive: true,
      });
    }

    // Subtle directional Xuanmo calligraphic ink-feibai wake (throttled cleanly to preserve legibility)
    if (!this.reducedMotion && spd > 24 && this.slashes.length < MAX_SLASHES - 4) {
      this.spawnSlash(
        x - dirX * 14,
        y - dirY * 14,
        Math.min(92, 42 + spd * 0.04),
        18,
        ang,
        [0.08, 0.06, 0.15, 0.52],
        5,
        0.22,
        false,
      );
    }

    // Soft colored light bead casting glow on Xuanmo tiles beneath flying card
    if (this.lights.length < MAX_LIGHTS - 4) {
      this.spawnLight(x, y + 12, 48, [rgb[0], rgb[1], rgb[2], 0.26], 0.18, true);
    }
  }

  /**
   * Plays tactile arrival burst when a played card lands onto a unit or battlefield zone!
   */
  public spawnCardFlightBurst(
    x: number,
    y: number,
    color: [number, number, number] | string,
    isHighTier = false,
  ): void {
    const rgb = resolveColorRgb(color);
    // Perspective ground light pool + crisp Bagua/energy ring
    this.spawnLight(x, y + 14, isHighTier ? 132 : 88, [rgb[0], rgb[1], rgb[2], isHighTier ? 0.52 : 0.36], 0.56, true);
    this.spawnRing(x, y + 10, 14, isHighTier ? 108 : 74, [rgb[0], rgb[1], rgb[2], 0.92], isHighTier ? 0.54 : 0.40, isHighTier ? 6 : 4, isHighTier, true, 0.52);
    this.spawnSlash(x, y, isHighTier ? 142 : 98, isHighTier ? 34 : 24, -0.22, [0.06, 0.05, 0.13, 0.72], 5, 0.38, false);

    const starCnt = this.reducedMotion ? 6 : (isHighTier ? 18 : 10);
    const shardCnt = this.reducedMotion ? 4 : (isHighTier ? 10 : 5);
    this.spawnSparks(x, y, starCnt, [rgb[0], rgb[1], rgb[2], 0.96], isHighTier ? 210 : 145, isHighTier ? 8.5 : 6.5, 0.48, 35, 'star', true);
    this.spawnSparks(x, y, shardCnt, [1.0, 0.96, 0.84, 0.95], isHighTier ? 230 : 165, 7.5, 0.44, 110, 'shard', true);

    if (isHighTier) {
      this.spawnProp({
        propId: 'prop_talisman_seal',
        x0: x,
        y0: y + 10,
        x1: x,
        y1: y - 24,
        arcH: 0,
        w0: 36,
        h0: 48,
        w1: 62,
        h1: 82,
        rot0: -0.18,
        rotSpeed: 0.45,
        delay: 0,
        life: 0.62,
        tint: [1, 1, 1, 0.96],
        easeOut: true,
      });
      this.addShockwave(x, y, 0.42);
      this.addShake(4.2);
    }
  }

  public spawnAmbientMote(w: number, h: number, scene: string): void {
    if (this.particles.length > 260) return;
    let col: [number, number, number, number] = [0.95, 0.85, 0.55, 0.38];
    let vy = -16 - Math.random() * 20;
    let vx = (Math.random() - 0.5) * 16;
    if (scene === 'east_sea') {
      col = [0.46, 0.86, 0.96, 0.34];
      vy = -22 - Math.random() * 18;
    } else if (scene === 'flame_mountain') {
      col = [1.0, 0.52, 0.20, 0.48];
      vy = -30 - Math.random() * 28;
      vx = 10 + Math.random() * 18;
    } else if (scene === 'sword_array') {
      col = [0.76, 0.58, 1.0, 0.38];
      vy = -14 - Math.random() * 16;
    } else if (scene === 'primordial_chaos') {
      col = [0.85, 0.72, 1.0, 0.36];
      vy = -12 - Math.random() * 16;
    }
    this.particles.push({
      x: Math.random() * w,
      y: h + 10,
      vx,
      vy,
      size: 4 + Math.random() * 4,
      rot: 0,
      vr: 0.8,
      t: 0,
      life: 4.5 + Math.random() * 3.0,
      gravity: 0,
      seed: Math.random() * 100,
      color: col,
      kind: Math.random() > 0.72 ? 'star' : 'spark',
      additive: true,
    });
  }

  // ============================================================================
  // BESPOKE SIGNATURE COMBAT & MYTHIC VFX CHOREOGRAPHY
  // ============================================================================

  /** Beat 1: Plays perspective Bagua rune floor charge-up + colored HD-2D GroundLight pool + inward convergence motes! */
  public playChargeAura(x: number, y: number, color: [number, number, number], isExclusive = false): void {
    const footY = y + 26;
    // Perspective-foreshortened Bagua rune ring beneath caster's feet!
    this.spawnRing(x, footY, 106, 26, [color[0], color[1], color[2], 0.92], 0.44, 6, true, true, 0.46);
    this.spawnRing(x, footY, 22, isExclusive ? 124 : 98, [1.0, 0.90, 0.52, isExclusive ? 0.85 : 0.62], 0.52, 4, true, true, 0.46);
    // Colored ambient GroundLight pool illuminating surrounding Xuanmo flagstones!
    this.spawnLight(x, footY, isExclusive ? 156 : 126, [color[0], color[1], color[2], isExclusive ? 0.62 : 0.48], 0.66, true);
    // Calligraphic Xuanmo ink brush halo beneath caster for mythic majesty
    this.spawnSlash(x, y + 8, 138, 40, -0.18, [0.06, 0.05, 0.11, 0.78], 5, 0.48, false);
    // Inward-converging star motes gathering toward caster!
    const gatherCnt = this.reducedMotion ? 5 : (isExclusive ? 14 : 9);
    for (let i = 0; i < gatherCnt; i++) {
      if (this.particles.length >= MAX_PARTICLES) break;
      const ang = (i / gatherCnt) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 58 + Math.random() * 44;
      this.particles.push({
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist * 0.72,
        vx: -Math.cos(ang) * (dist * 2.1),
        vy: -Math.sin(ang) * (dist * 1.6),
        size: isExclusive ? 8.2 : 6.6,
        rot: ang,
        vr: 6,
        t: 0,
        life: 0.36 + Math.random() * 0.12,
        gravity: 0,
        seed: Math.random() * 100,
        color: isExclusive ? [1.0, 0.92, 0.56, 0.96] : [color[0], color[1], color[2], 0.92],
        kind: 'star',
        additive: true,
      });
    }
  }

  /** Plays 4-Tier Treasure Manifestation & Seal-Break in center of battlefield! */
  public playTreasureManifest(
    treasureArtId: string,
    tier: TreasureTier,
    cx: number,
    cy: number,
    targets: Array<{ x: number; y: number }>,
  ): void {
    this.heroDuck = 0.85;
    this.treasureManifests.push({ treasureArtId, x: cx, y: cy, t: 0, life: 1.28, tier });

    const tierCol: Record<TreasureTier, [number, number, number]> = {
      postnatal: [0.62, 0.80, 0.76], // 青铜古玉冷光
      innate: [0.68, 0.42, 0.96],    // 紫霄玄光
      supreme: [1.00, 0.80, 0.35],   // 朱漆曜金
      chaos: [0.68, 0.92, 1.00],     // 归墟鸿蒙星白虹彩
    };
    const col = tierCol[tier];
    this.spawnRing(cx, cy, 24, 150, [col[0], col[1], col[2], 0.95], 0.75, 7, true, true);
    this.spawnLight(cx, cy, 150, [col[0], col[1], col[2], 0.55], 0.85, true);
    if (tier === 'supreme' || tier === 'chaos') {
      this.addShockwave(cx, cy, tier === 'chaos' ? 0.95 : 0.72);
      this.addShake(tier === 'chaos' ? 10 : 7);
      this.spawnSparks(cx, cy, 24, [col[0], col[1], col[2], 0.95], 230, 9, 0.65, 20, 'star', true);
    } else {
      this.spawnSparks(cx, cy, 12, [col[0], col[1], col[2], 0.85], 150, 6, 0.48, 30, 'shard', true);
    }
    for (const tg of targets) {
      this.spawnBeam(cx, cy, tg.x, tg.y, tier === 'chaos' ? 34 : 22, [col[0], col[1], col[2], 0.9], 0.48, 13, true);
      this.spawnRing(tg.x, tg.y, 12, 68, [col[0], col[1], col[2], 0.85], 0.45, 5, false, true);
    }
  }

  /** Plays Array deployment or dramatic Array Shatter Backlash! */
  public playArrayDeployed(cx: number, cy: number, anchorX: number, anchorY: number, color: [number, number, number]): void {
    this.spawnLight(cx, cy + 12, 185, [color[0], color[1], color[2], 0.48], 0.85, true);
    this.spawnLight(anchorX, anchorY + 14, 112, [1.0, 0.88, 0.44, 0.52], 0.75, true);
    this.spawnRing(cx, cy, 40, 220, [color[0], color[1], color[2], 0.9], 0.85, 7, true, true, 0.50);
    this.spawnRing(anchorX, anchorY + 12, 16, 88, [1.0, 0.88, 0.45, 0.95], 0.72, 6, true, true, 0.50);
    this.spawnBeam(anchorX, anchorY, cx, cy, 20, [1.0, 0.88, 0.46, 0.88], 0.58, 13, true);
    this.spawnProp({
      propId: 'prop_talisman_seal',
      x0: anchorX,
      y0: anchorY - 8,
      x1: anchorX,
      y1: anchorY - 42,
      arcH: 0,
      w0: 38,
      h0: 50,
      w1: 58,
      h1: 76,
      rot0: -0.15,
      rotSpeed: 0.35,
      delay: 0,
      life: 0.72,
      tint: [1, 1, 1, 0.96],
      easeOut: true,
    });
    this.spawnSparks(anchorX, anchorY, 16, [1.0, 0.92, 0.58, 0.95], 140, 8, 0.65, -45, 'star', true);
  }

  public playArrayBroken(cx: number, cy: number, anchorX: number, anchorY: number): void {
    this.addShake(11);
    this.addShockwave(cx, cy, 0.85);
    this.addFlash(0.28, [1.0, 0.32, 0.24]);
    this.spawnSlash(cx, cy, 260, 56, -0.35, [0.95, 0.25, 0.22, 0.95], 5, 0.55, false);
    this.spawnSparks(cx, cy, 30, [1.0, 0.42, 0.28, 0.95], 280, 11, 0.72, 180, 'shard', true);
    this.spawnSparks(anchorX, anchorY, 18, [0.95, 0.30, 0.25, 0.95], 200, 9, 0.58, 160, 'shard', true);
  }

  /** Plays Guardian card flip counter-trigger! */
  public playGuardianFlip(cx: number, cy: number, targetX: number, targetY: number): void {
    this.addShake(7);
    this.addShockwave(cx, cy, 0.62);
    this.spawnProp({
      propId: 'prop_guardian_seal',
      x0: cx,
      y0: cy + 20,
      x1: cx,
      y1: cy - 16,
      arcH: 0,
      w0: 42,
      h0: 42,
      w1: 96,
      h1: 96,
      rot0: -0.3,
      rotSpeed: 0.6,
      delay: 0,
      life: 0.95,
      tint: [1, 1, 1, 1],
      easeOut: true,
    });
    this.spawnRing(cx, cy, 18, 128, [1.0, 0.85, 0.40, 0.96], 0.65, 6, true, true);
    this.spawnBeam(cx, cy, targetX, targetY, 26, [1.0, 0.86, 0.42, 0.92], 0.48, 14, true);
    this.spawnSparks(cx, cy, 20, [1.0, 0.88, 0.45, 0.95], 200, 8, 0.55, 40, 'star', true);
  }

  /** Plays crisp Elemental Reaction combo feedback! */
  public playElementReaction(kind: ElementReactionKind, x: number, y: number): void {
    if (kind === 'electro_charge') {
      this.spawnRing(x, y, 14, 92, [0.46, 0.86, 1.0, 0.95], 0.48, 5, false, true);
      this.spawnBeam(x - 56, y - 42, x + 56, y + 36, 36, [0.58, 0.90, 1.0, 0.95], 0.36, 4, true);
      this.spawnSparks(x, y, 16, [0.55, 0.90, 1.0, 1.0], 210, 7, 0.45, 40, 'star', true);
    } else if (kind === 'melt_armor') {
      this.spawnSlash(x, y, 124, 42, -0.45, [1.0, 0.55, 0.18, 0.95], 6, 0.40, true);
      this.spawnSparks(x, y, 18, [1.0, 0.72, 0.25, 1.0], 220, 9, 0.52, 160, 'shard', true);
    } else if (kind === 'verdant_bloom') {
      this.spawnRing(x, y, 14, 84, [0.35, 0.96, 0.66, 0.92], 0.55, 5, true, true);
      this.spawnSparks(x, y, 14, [0.45, 1.0, 0.75, 0.95], 120, 7, 0.62, -60, 'star', true);
    } else {
      this.spawnRing(x, y, 16, 98, [0.95, 0.72, 0.32, 0.95], 0.48, 7, false, true);
      this.spawnSparks(x, y, 18, [0.92, 0.66, 0.30, 1.0], 240, 10, 0.55, 220, 'shard', false);
    }
  }

  /** Shattering shield / unit defeat feedback! */
  public playShieldBreak(x: number, y: number): void {
    this.spawnRing(x, y, 24, 74, [0.65, 0.92, 1.0, 0.9], 0.35, 5, false, true);
    this.spawnSparks(x, y, 16, [0.70, 0.95, 1.0, 0.95], 210, 9, 0.48, 170, 'shard', true);
  }

  public playDeathShatter(x: number, y: number): void {
    this.addShake(7);
    this.spawnSlash(x, y, 130, 56, 0.25, [0.08, 0.06, 0.14, 0.85], 5, 0.55, false);
    this.spawnSparks(x, y, 26, [0.95, 0.58, 0.32, 0.95], 210, 10, 0.72, 120, 'shard', true);
    this.spawnRing(x, y, 18, 96, [1.0, 0.68, 0.36, 0.82], 0.52, 5, false, true);
  }

  /**
   * Flagship Signature VFX Dispatcher:
   * - Basic skills: crisp, fast, restrained (never obscures battlefield!)
   * - Ultimates & Exclusive skills: unmistakable bespoke mythic spectacle using real pixel props + ink/blade/shockwave!
   */
  public playSignatureVfx(
    vfx: SignatureVfxId,
    casterPos: { x: number; y: number },
    targets: Array<{ x: number; y: number }>,
    tier: 'basic' | 'ultimate' | 'exclusive' | 'treasure',
    propId?: string,
  ): void {
    const primary = targets[0] || { x: casterPos.x, y: casterPos.y - 160 };
    const isHighlight = tier !== 'basic';
    if (isHighlight) this.heroDuck = 0.78;
    const angToPrimary = Math.atan2(primary.y - casterPos.y, primary.x - casterPos.x);

    // ================= 1. 哪吒：风火轮 + 火尖枪 + 混天绫 + 乾坤圈 =================
    if (vfx === 'nezha_windfire' || vfx === 'nezha_silk') {
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);
      this.spawnLight(casterPos.x, casterPos.y + 22, 118, [1.0, 0.44, 0.16, 0.46], 0.65, true);
      // Twin spinning pixel Wind-Fire Wheels around Nezha!
      this.spawnProp({
        propId: 'prop_wind_fire_wheel',
        x0: casterPos.x - 28,
        y0: casterPos.y + 26,
        x1: primary.x - 26,
        y1: primary.y + 22,
        arcH: 26,
        w0: 44,
        h0: 44,
        w1: 60,
        h1: 60,
        rot0: 0,
        rotSpeed: 16,
        delay: 0,
        life: isHighlight ? 0.78 : 0.42,
        tint: [1, 1, 1, 1],
      });
      this.spawnProp({
        propId: 'prop_wind_fire_wheel',
        x0: casterPos.x + 28,
        y0: casterPos.y + 26,
        x1: primary.x + 26,
        y1: primary.y + 22,
        arcH: 26,
        w0: 44,
        h0: 44,
        w1: 60,
        h1: 60,
        rot0: 1.5,
        rotSpeed: -16,
        delay: 0.04,
        life: isHighlight ? 0.78 : 0.42,
        tint: [1, 1, 1, 1],
      });
      // True aspect-ratio Fire-Tipped Spear thrusting forward!
      this.spawnProp({
        propId: 'prop_fire_spear',
        x0: casterPos.x,
        y0: casterPos.y - 6,
        x1: primary.x,
        y1: primary.y,
        arcH: 14,
        w0: 90,
        h0: 45,
        w1: 126,
        h1: 63,
        rot0: angToPrimary,
        rotSpeed: 0,
        delay: 0.05,
        life: isHighlight ? 0.58 : 0.34,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      if (vfx === 'nezha_silk') {
        // Sweeping pixel Huntian Silk Ribbon + Qiankun Universe Ring bind!
        this.spawnProp({
          propId: 'prop_huntian_silk',
          x0: casterPos.x,
          y0: casterPos.y - 12,
          x1: cx,
          y1: cy,
          arcH: 34,
          w0: 96,
          h0: 48,
          w1: 156,
          h1: 78,
          rot0: angToPrimary,
          rotSpeed: 0.6,
          delay: 0.04,
          life: 0.76,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
        this.spawnProp({
          propId: 'prop_universe_ring',
          x0: primary.x,
          y0: primary.y - 42,
          x1: primary.x,
          y1: primary.y,
          arcH: 0,
          w0: 78,
          h0: 78,
          w1: 58,
          h1: 58,
          rot0: 0,
          rotSpeed: 9,
          delay: 0.14,
          life: 0.58,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
      } else if (isHighlight) {
        this.spawnProp({
          propId: 'prop_universe_ring',
          x0: casterPos.x,
          y0: casterPos.y - 18,
          x1: cx,
          y1: cy - 8,
          arcH: 48,
          w0: 46,
          h0: 46,
          w1: 68,
          h1: 68,
          rot0: 0,
          rotSpeed: 15,
          delay: 0.10,
          life: 0.62,
          tint: [1, 1, 1, 1],
        });
      }

      if (vfx === 'nezha_silk' || isHighlight) {
        for (const tg of targets) {
          this.spawnLight(tg.x, tg.y + 18, 108, [1.0, 0.38, 0.18, 0.48], 0.62, true);
          this.spawnBeam(casterPos.x, casterPos.y, tg.x, tg.y, 40, [0.98, 0.24, 0.28, 0.94], 0.60, 23, false);
          this.spawnBeam(casterPos.x, casterPos.y, tg.x, tg.y, 24, [1.0, 0.78, 0.26, 0.85], 0.52, 22, true);
          this.spawnFlame(tg.x, tg.y, isHighlight ? 62 : 36, [1.0, 0.44, 0.14, 0.92], 0.60);
          this.spawnSlash(tg.x, tg.y, 130, 48, angToPrimary, [1.0, 0.56, 0.18, 0.95], 6, 0.38, true);
          this.spawnRing(tg.x, tg.y + 14, 16, 86, [1.0, 0.34, 0.26, 0.95], 0.56, 7, false, true, 0.52);
          this.spawnSparks(tg.x, tg.y, isHighlight ? 18 : 10, [1.0, 0.68, 0.22, 1], 240, 8, 0.56, 120, 'star', true);
        }
        if (isHighlight) {
          this.addShake(9);
          this.addShockwave(primary.x, primary.y, 0.78);
          this.addFlash(0.22, [1.0, 0.62, 0.30]);
        }
      }
      return;
    }

    // ================= 2. 杨戬：金色天眼法相 + 三尖两刃刀 + 哮天犬 =================
    if (vfx === 'yangjian_eye' || vfx === 'yangjian_hound') {
      this.spawnLight(casterPos.x, casterPos.y + 20, 122, [0.58, 0.88, 1.0, 0.46], 0.72, true);
      this.spawnLight(primary.x, primary.y + 18, 128, [1.0, 0.88, 0.44, 0.54], 0.68, true);
      // Majestic Golden Third Eye avatar opening high above Yang Jian (true 96x64 ratio)!
      this.spawnProp({
        propId: 'prop_third_eye',
        x0: casterPos.x,
        y0: casterPos.y - 66,
        x1: casterPos.x,
        y1: casterPos.y - 82,
        arcH: 0,
        w0: 66,
        h0: 44,
        w1: 132,
        h1: 88,
        rot0: 0,
        rotSpeed: 0,
        delay: 0,
        life: 0.95,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(casterPos.x, casterPos.y - 78, 12, 82, [1.0, 0.88, 0.42, 0.95], 0.62, 5, true, true);

      // Piercing tapered Golden-Thunder Third Eye Beam!
      this.spawnBeam(casterPos.x, casterPos.y - 76, primary.x, primary.y, 38, [1.0, 0.92, 0.50, 0.98], 0.54, 15, true);
      this.spawnBeam(casterPos.x, casterPos.y - 76, primary.x, primary.y, 52, [0.46, 0.84, 1.0, 0.88], 0.48, 5, true);

      // Real Tri-Pointed Glaive crescent slash OR Xiaotian Hound predatory pounce!
      const isHound = vfx === 'yangjian_hound';
      this.spawnProp({
        propId: isHound ? 'prop_xiaotian_hound' : 'prop_tri_glaive',
        x0: casterPos.x + (isHound ? 12 : 18),
        y0: casterPos.y - 10,
        x1: primary.x,
        y1: primary.y,
        arcH: isHound ? 64 : 18,
        w0: isHound ? 80 : 94,
        h0: isHound ? 64 : 47,
        w1: isHound ? 114 : 128,
        h1: isHound ? 91 : 64,
        rot0: isHound ? -0.14 : angToPrimary,
        rotSpeed: isHound ? 0.28 : 4.2,
        delay: 0.12,
        life: 0.62,
        tint: [1, 1, 1, 1],
        flipX: isHound && primary.x < casterPos.x,
        easeOut: true,
      });

      this.spawnSlash(primary.x, primary.y, 156, 56, -0.55, [0.64, 0.92, 1.0, 0.98], 6, 0.42, true);
      this.spawnSlash(primary.x, primary.y, 148, 52, 0.55, [1.0, 0.90, 0.48, 0.95], 6, 0.42, true);
      this.spawnClip('fx_crossslash', primary.x, primary.y, 165, 165, 0.46, [1.0, 0.95, 0.72, 1], 0, true);
      this.spawnSparks(primary.x, primary.y, 24, [1.0, 0.92, 0.55, 1], 290, 8, 0.56, 80, 'star', true);
      this.addShake(isHighlight ? 10 : 5);
      this.addShockwave(primary.x, primary.y, isHighlight ? 0.85 : 0.4);
      this.addRadialBlur(primary.x, primary.y, isHighlight ? 0.58 : 0.2);
      return;
    }

    // ================= 3. 女娲：五色神石环阵 + 五彩补天流石 =================
    if (vfx === 'nuwa_stones') {
      const fiveCols: Array<[number, number, number]> = [
        [0.98, 0.38, 0.38],
        [1.00, 0.86, 0.36],
        [0.32, 0.92, 0.72],
        [0.42, 0.84, 1.00],
        [0.74, 0.54, 1.00],
      ];
      const stoneProps = ['prop_stone_red', 'prop_stone_gold', 'prop_stone_jade', 'prop_stone_azure', 'prop_stone_violet'];
      this.spawnLight(casterPos.x, casterPos.y + 18, 128, [0.42, 0.96, 0.78, 0.46], 0.84, true);
      this.spawnProp({
        propId: 'prop_five_stones',
        x0: casterPos.x,
        y0: casterPos.y - 36,
        x1: casterPos.x,
        y1: casterPos.y - 58,
        arcH: 0,
        w0: 70,
        h0: 70,
        w1: 124,
        h1: 124,
        rot0: 0,
        rotSpeed: 1.5,
        delay: 0,
        life: isHighlight ? 1.12 : 0.65,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(casterPos.x, casterPos.y + 20, 24, 118, [0.42, 0.96, 0.78, 0.9], 0.72, 6, true, true, 0.48);

      targets.forEach((tg, idx) => {
        const sc = fiveCols[idx % fiveCols.length];
        if (isHighlight) {
          this.spawnProp({
            propId: stoneProps[idx % stoneProps.length],
            x0: casterPos.x + (idx - 2) * 18,
            y0: casterPos.y - 54,
            x1: tg.x,
            y1: tg.y - 10,
            arcH: 52,
            w0: 26,
            h0: 26,
            w1: 38,
            h1: 38,
            rot0: 0,
            rotSpeed: 4.5,
            delay: idx * 0.05,
            life: 0.66,
            tint: [1, 1, 1, 1],
            easeOut: true,
          });
        }
        this.spawnLight(tg.x, tg.y + 16, 98, [sc[0], sc[1], sc[2], 0.50], 0.82, true);
        this.spawnRing(tg.x, tg.y + 16, 16, 78, [sc[0], sc[1], sc[2], 0.92], 0.68, 5, true, true, 0.50);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 12 : 7, [sc[0], sc[1], sc[2], 0.95], 125, 8, 0.72, -55, 'star', true);
      });
      if (isHighlight) {
        this.addFlash(0.18, [0.68, 1.0, 0.88]);
      }
      return;
    }

    // ================= 4. 通天教主：诛仙四剑降临 + 诛仙剑阵 =================
    if (vfx === 'tongtian_swords') {
      const swordProps = ['prop_sword_zhuxian', 'prop_sword_luxian', 'prop_sword_xianxian', 'prop_sword_juexian'];
      const swordCols: Array<[number, number, number]> = [
        [1.00, 0.34, 0.34],
        [0.34, 0.94, 0.76],
        [0.78, 0.44, 1.00],
        [0.98, 0.92, 0.64],
      ];
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);

      if (isHighlight) {
        this.spawnLight(cx, cy + 16, 185, [0.95, 0.28, 0.42, 0.48], 0.95, true);
        this.spawnProp({
          propId: 'prop_array_sword',
          x0: cx,
          y0: cy + 10,
          x1: cx,
          y1: cy + 10,
          arcH: 0,
          w0: 150,
          h0: 96,
          w1: 315,
          h1: 185,
          rot0: 0,
          rotSpeed: 0.42,
          delay: 0,
          life: 1.15,
          tint: [1.0, 0.84, 0.84, 0.84],
          additive: true,
        });
      }

      const swordCount = isHighlight ? 4 : 1;
      for (let s = 0; s < swordCount; s++) {
        const tg = targets[s % targets.length] || primary;
        const sc = swordCols[s % 4];
        const offX = (s - 1.5) * 44;
        // True 96x32 ratio immortal sword plunging straight point-down (rot0 = PI/2)!
        this.spawnProp({
          propId: swordProps[s % 4],
          x0: tg.x + offX * 0.35,
          y0: tg.y - 210,
          x1: tg.x,
          y1: tg.y - 8,
          arcH: 0,
          w0: 102,
          h0: 34,
          w1: 124,
          h1: 42,
          rot0: Math.PI * 0.5,
          rotSpeed: 0,
          delay: s * 0.075,
          life: 0.64,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
        this.spawnLight(tg.x, tg.y + 16, 94, [sc[0], sc[1], sc[2], 0.44], 0.55, true);
        this.spawnSlash(tg.x, tg.y, 165, 52, -0.65 + s * 0.42, [sc[0], sc[1], sc[2], 0.96], 6, 0.42, true);
        this.spawnSlash(tg.x, tg.y, 140, 38, 0.45 - s * 0.3, [0.06, 0.05, 0.12, 0.85], 5, 0.46, false);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 8, [sc[0], sc[1], sc[2], 1.0], 240, 8, 0.55, 80, 'shard', true);
      }

      if (isHighlight) {
        this.addShake(11);
        this.addShockwave(cx, cy, 0.88);
        this.addRadialBlur(cx, cy, 0.52);
        this.addFlash(0.24, [0.92, 0.72, 1.0]);
      }
      return;
    }

    // ================= 5. 孙悟空：擎天金箍棒砸落 + 水墨震荡 =================
    if (vfx === 'wukong_cudgel') {
      this.spawnLight(primary.x, primary.y + 18, 155, [1.0, 0.72, 0.24, 0.58], 0.76, true);
      // True 96x32 ratio Jingu Bang crashing vertically from heaven!
      this.spawnProp({
        propId: 'prop_jingu_bang',
        x0: primary.x - 16,
        y0: primary.y - 220,
        x1: primary.x,
        y1: primary.y - 18,
        arcH: 0,
        w0: 138,
        h0: 46,
        w1: 228,
        h1: 76,
        rot0: Math.PI * 0.5 - 0.18,
        rotSpeed: 0.32,
        delay: 0,
        life: 0.76,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnSlash(primary.x, primary.y + 8, 220, 64, 0, [0.07, 0.04, 0.08, 0.88], 5, 0.56, false);
      this.spawnFlame(primary.x, primary.y, 82, [1.0, 0.52, 0.14, 0.95], 0.65);
      this.spawnRing(primary.x, primary.y + 16, 20, 152, [1.0, 0.82, 0.30, 0.96], 0.58, 9, false, true, 0.50);
      this.spawnSparks(primary.x, primary.y, 28, [1.0, 0.86, 0.36, 1], 320, 10, 0.64, 240, 'shard', true);
      this.addShake(12);
      this.addShockwave(primary.x, primary.y, 0.92);
      this.addRadialBlur(primary.x, primary.y, 0.55);
      return;
    }

    // ================= 6. 盘古：开天巨斧 + 鸿蒙裂隙 =================
    if (vfx === 'pangu_axe') {
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);
      this.spawnLight(cx, cy + 16, 185, [1.0, 0.82, 0.34, 0.56], 0.82, true);
      this.spawnProp({
        propId: 'prop_pangu_axe',
        x0: cx - 120,
        y0: cy - 110,
        x1: cx + 48,
        y1: cy + 20,
        arcH: 40,
        w0: 108,
        h0: 90,
        w1: 162,
        h1: 135,
        rot0: -1.3,
        rotSpeed: 3.4,
        delay: 0,
        life: 0.72,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnBeam(cx - 240, cy - 115, cx + 240, cy + 105, 84, [0.06, 0.03, 0.12, 0.92], 0.75, 36, false);
      this.spawnBeam(cx - 230, cy - 110, cx + 230, cy + 100, 34, [1.0, 0.86, 0.38, 0.96], 0.68, 14, true);
      this.spawnSlash(cx, cy, 260, 74, 0.42, [0.98, 0.74, 0.28, 0.92], 6, 0.48, true);
      for (const tg of targets) {
        this.spawnSparks(tg.x, tg.y, 16, [1.0, 0.82, 0.36, 1], 260, 9, 0.60, 180, 'shard', true);
      }
      this.addShake(12);
      this.addShockwave(cx, cy, 0.95);
      this.addRadialBlur(cx, cy, 0.56);
      return;
    }

    // ================= 6B. 刑天：饕餮古盾干 + 烈焰战斧戚 狂战裂斩 =================
    if (vfx === 'xingtian_cleave') {
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);
      this.spawnLight(casterPos.x, casterPos.y + 18, 118, [0.96, 0.52, 0.22, 0.46], 0.66, true);
      this.spawnLight(cx, cy + 18, 152, [1.0, 0.42, 0.18, 0.55], 0.74, true);
      // Archaic Taotie Bronze War Shield (干) flaring defensively in front of Xingtian!
      this.spawnProp({
        propId: 'prop_xingtian_shield',
        x0: casterPos.x - 18,
        y0: casterPos.y - 6,
        x1: casterPos.x - 10,
        y1: casterPos.y - 18,
        arcH: 0,
        w0: 60,
        h0: 68,
        w1: 88,
        h1: 99,
        rot0: -0.14,
        rotSpeed: 0.22,
        delay: 0,
        life: isHighlight ? 0.84 : 0.48,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(casterPos.x, casterPos.y + 16, 18, 86, [0.95, 0.62, 0.26, 0.88], 0.52, 5, false, true, 0.50);
      // Blazing Qi War Axe (戚) carving a ferocious diagonal arc across targets!
      this.spawnProp({
        propId: 'prop_xingtian_axe',
        x0: cx - 105,
        y0: cy - 96,
        x1: cx + 44,
        y1: cy + 18,
        arcH: 36,
        w0: 88,
        h0: 80,
        w1: isHighlight ? 142 : 112,
        h1: isHighlight ? 128 : 100,
        rot0: -1.45,
        rotSpeed: 4.1,
        delay: 0.06,
        life: isHighlight ? 0.68 : 0.42,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnSlash(cx, cy, 235, 68, 0.46, [1.0, 0.46, 0.16, 0.96], 6, 0.46, true);
      this.spawnSlash(cx, cy + 6, 210, 52, 0.36, [0.09, 0.04, 0.06, 0.88], 5, 0.52, false);
      for (const tg of targets) {
        this.spawnFlame(tg.x, tg.y, isHighlight ? 58 : 34, [1.0, 0.42, 0.14, 0.92], 0.55);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 18 : 9, [1.0, 0.64, 0.24, 1], 265, 9, 0.58, 190, 'shard', true);
      }
      this.addShake(isHighlight ? 11 : 5);
      if (isHighlight) {
        this.addShockwave(cx, cy, 0.86);
        this.addRadialBlur(cx, cy, 0.46);
      }
      return;
    }

    // ================= 7. 太上老君：水墨太极图卷 & 伏羲：七弦先天伏羲琴 =================
    if (vfx === 'taiji_ink') {
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);
      this.spawnLight(cx, cy + 18, 165, [0.96, 0.92, 0.72, 0.48], 0.86, true);
      // Unfurled Xuanmo Taiji Scroll spanning grandly across the arena!
      this.spawnProp({
        propId: 'prop_taiji_scroll',
        x0: cx,
        y0: cy - 32,
        x1: cx,
        y1: cy - 22,
        arcH: 0,
        w0: isHighlight ? 110 : 76,
        h0: isHighlight ? 73 : 50,
        w1: isHighlight ? 218 : 132,
        h1: isHighlight ? 145 : 88,
        rot0: 0,
        rotSpeed: 0,
        delay: 0,
        life: isHighlight ? 1.05 : 0.58,
        tint: [1, 1, 1, 0.96],
        easeOut: true,
      });
      if (isHighlight) {
        this.spawnProp({
          propId: 'prop_array_bagua',
          x0: cx,
          y0: cy + 12,
          x1: cx,
          y1: cy + 12,
          arcH: 0,
          w0: 130,
          h0: 66,
          w1: 260,
          h1: 130,
          rot0: 0,
          rotSpeed: 0.7,
          delay: 0.04,
          life: 0.98,
          tint: [0.96, 0.92, 0.72, 0.84],
          additive: true,
        });
      }
      this.spawnSlash(cx, cy, isHighlight ? 245 : 150, isHighlight ? 68 : 42, -0.22, [0.06, 0.06, 0.12, 0.88], 5, 0.65, false);
      this.spawnRing(cx, cy + 14, 20, isHighlight ? 156 : 86, [0.96, 0.88, 0.58, 0.92], 0.72, 6, true, true, 0.48);
      for (const tg of targets) {
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 7, [0.96, 0.94, 0.82, 0.95], 160, 8, 0.58, -30, 'star', true);
      }
      if (isHighlight) this.addShockwave(cx, cy, 0.64);
      return;
    }

    if (vfx === 'fuxi_bagua') {
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);
      this.spawnLight(casterPos.x, casterPos.y + 16, 128, [0.58, 0.90, 1.0, 0.48], 0.82, true);
      this.spawnLight(cx, cy + 18, 148, [0.76, 0.92, 1.0, 0.44], 0.82, true);
      // Floating Seven-String Innate Fuxi Guqin hovering before Fuxi strumming harmonic ripples!
      this.spawnProp({
        propId: 'prop_fuxi_guqin',
        x0: casterPos.x,
        y0: casterPos.y - 24,
        x1: casterPos.x,
        y1: casterPos.y - 46,
        arcH: 0,
        w0: isHighlight ? 104 : 78,
        h0: isHighlight ? 52 : 39,
        w1: isHighlight ? 172 : 118,
        h1: isHighlight ? 86 : 59,
        rot0: -0.06,
        rotSpeed: 0.12,
        delay: 0,
        life: isHighlight ? 1.02 : 0.58,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      if (isHighlight) {
        this.spawnProp({
          propId: 'prop_array_bagua',
          x0: cx,
          y0: cy + 12,
          x1: cx,
          y1: cy + 12,
          arcH: 0,
          w0: 120,
          h0: 62,
          w1: 250,
          h1: 125,
          rot0: 0,
          rotSpeed: 1.0,
          delay: 0.06,
          life: 0.96,
          tint: [0.74, 0.92, 1.0, 0.88],
          additive: true,
        });
      }
      // Harmonic sonic Bagua rings expanding from Guqin toward targets!
      this.spawnRing(casterPos.x, casterPos.y - 36, 16, isHighlight ? 148 : 84, [0.64, 0.92, 1.0, 0.92], 0.62, 5, true, true);
      this.spawnRing(cx, cy + 14, 18, isHighlight ? 146 : 82, [1.0, 0.90, 0.56, 0.88], 0.72, 5, true, true, 0.48);
      for (const tg of targets) {
        this.spawnBeam(casterPos.x, casterPos.y - 34, tg.x, tg.y, 18, [0.66, 0.92, 1.0, 0.82], 0.46, 22, true);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 12 : 7, [0.76, 0.94, 1.0, 0.96], 155, 8, 0.58, -35, 'star', true);
      }
      if (isHighlight) this.addShockwave(cx, cy, 0.62);
      return;
    }

    // ================= 8. 雷震子风雷双翼 / 闻仲雌雄双鞭 / 元始金符 / 罗睺十二品黑莲 =================
    if (vfx === 'leizhenzi_storm') {
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);
      this.spawnLight(casterPos.x, casterPos.y + 16, 134, [0.44, 0.94, 0.92, 0.50], 0.72, true);
      // Majestic Twin Wind & Thunder Wings spreading behind Leizhenzi!
      this.spawnProp({
        propId: 'prop_wind_thunder_wing',
        x0: casterPos.x,
        y0: casterPos.y - 8,
        x1: casterPos.x,
        y1: casterPos.y - 24,
        arcH: 0,
        w0: isHighlight ? 116 : 84,
        h0: isHighlight ? 77 : 56,
        w1: isHighlight ? 206 : 132,
        h1: isHighlight ? 137 : 88,
        rot0: 0,
        rotSpeed: 0,
        delay: 0,
        life: isHighlight ? 0.88 : 0.48,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(casterPos.x, casterPos.y + 14, 16, isHighlight ? 112 : 68, [0.38, 0.96, 0.78, 0.86], 0.52, 5, false, true, 0.50);
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 16, 114, [0.58, 0.88, 1.0, 0.54], 0.56, true);
        this.spawnBeam(tg.x + (Math.random() - 0.5) * 32, 0, tg.x, tg.y, isHighlight ? 58 : 38, [0.58, 0.88, 1.0, 0.96], 0.52, 5, true);
        this.spawnBeam(casterPos.x, casterPos.y - 16, tg.x, tg.y, 24, [0.38, 0.94, 0.76, 0.84], 0.46, 24, true);
        this.spawnRing(tg.x, tg.y + 14, 14, 86, [0.72, 0.92, 1.0, 0.95], 0.50, 6, false, true, 0.50);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 16 : 9, [0.70, 0.94, 1.0, 1], 240, 8, 0.52, 70, 'star', true);
      }
      if (isHighlight) {
        this.addShake(10);
        this.addShockwave(cx, cy, 0.82);
        this.addFlash(0.20, [0.72, 0.92, 1.0]);
      }
      return;
    }

    if (vfx === 'boss_thunder_array' || vfx === 'thunder_judgment' || vfx === 'yuanshi_banner') {
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);
      if (vfx === 'boss_thunder_array') {
        this.spawnProp({
          propId: 'prop_thunder_whip',
          x0: casterPos.x,
          y0: casterPos.y - 28,
          x1: cx,
          y1: cy - 28,
          arcH: 30,
          w0: 96,
          h0: 48,
          w1: 144,
          h1: 72,
          rot0: -0.4,
          rotSpeed: 6,
          delay: 0,
          life: 0.68,
          tint: [1, 1, 1, 1],
        });
      } else {
        // Golden Daoist Talisman Seal flying overhead for Yuanshi / Thunder Judgment!
        this.spawnProp({
          propId: 'prop_talisman_seal',
          x0: casterPos.x,
          y0: casterPos.y - 24,
          x1: cx,
          y1: cy - 64,
          arcH: 32,
          w0: 42,
          h0: 56,
          w1: 72,
          h1: 96,
          rot0: -0.2,
          rotSpeed: 0.5,
          delay: 0,
          life: isHighlight ? 0.86 : 0.48,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
      }
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 16, 114, [0.62, 0.88, 1.0, 0.52], 0.56, true);
        this.spawnBeam(tg.x + (Math.random() - 0.5) * 32, 0, tg.x, tg.y, 58, [0.58, 0.88, 1.0, 0.96], 0.52, 5, true);
        this.spawnRing(tg.x, tg.y + 14, 14, 88, [0.72, 0.92, 1.0, 0.95], 0.5, 6, false, true, 0.50);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 16 : 9, [0.70, 0.92, 1.0, 1], 240, 8, 0.52, 70, 'star', true);
      }
      if (isHighlight) {
        this.addShake(10);
        this.addShockwave(cx, cy, 0.82);
        this.addFlash(0.22, [0.72, 0.90, 1.0]);
      }
      return;
    }

    if (vfx === 'boss_chaos_lotus') {
      const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
      const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);
      this.spawnLight(cx, cy + 16, 188, [0.85, 0.24, 0.88, 0.56], 0.96, true);
      this.spawnProp({
        propId: 'prop_chaos_lotus',
        x0: cx,
        y0: cy - 28,
        x1: cx,
        y1: cy - 12,
        arcH: 0,
        w0: 96,
        h0: 80,
        w1: 186,
        h1: 155,
        rot0: 0,
        rotSpeed: 0.75,
        delay: 0,
        life: 1.05,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(cx, cy + 16, 24, 210, [0.78, 0.22, 0.95, 0.95], 0.78, 8, true, true, 0.50);
      this.spawnSlash(cx, cy, 250, 72, -0.15, [0.12, 0.04, 0.18, 0.92], 5, 0.65, false);
      for (const tg of targets) {
        this.spawnBeam(casterPos.x, casterPos.y, tg.x, tg.y, 38, [0.16, 0.05, 0.22, 0.88], 0.56, 35, false);
        this.spawnBeam(casterPos.x, casterPos.y, tg.x, tg.y, 20, [0.95, 0.34, 0.82, 0.92], 0.52, 13, true);
        this.spawnSparks(tg.x, tg.y, 16, [0.96, 0.36, 0.86, 1], 240, 9, 0.62, 70, 'shard', true);
      }
      this.addShake(12);
      this.addShockwave(cx, cy, 0.95);
      this.addFlash(0.26, [0.85, 0.28, 0.72]);
      return;
    }

    // ================= 9. 全阵容专属像素法器与独特空间轨迹演出 =================
    const cx = targets.reduce((s, p) => s + p.x, 0) / Math.max(1, targets.length);
    const cy = targets.reduce((s, p) => s + p.y, 0) / Math.max(1, targets.length);

    // 后羿：射日赤金彤弓拉满 + 金乌烈焰神箭穿云疾射！
    if (vfx === 'houyi_arrows') {
      this.spawnLight(casterPos.x, casterPos.y + 12, 118, [1.0, 0.74, 0.24, 0.54], 0.68, true);
      this.spawnProp({
        propId: 'prop_houyi_bow',
        x0: casterPos.x + Math.cos(angToPrimary) * 14,
        y0: casterPos.y + Math.sin(angToPrimary) * 14,
        x1: casterPos.x + Math.cos(angToPrimary) * 26,
        y1: casterPos.y + Math.sin(angToPrimary) * 26,
        arcH: 0,
        w0: isHighlight ? 70 : 54,
        h0: isHighlight ? 88 : 68,
        w1: isHighlight ? 88 : 66,
        h1: isHighlight ? 110 : 82,
        rot0: angToPrimary,
        rotSpeed: 0,
        delay: 0,
        life: isHighlight ? 0.82 : 0.44,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(casterPos.x, casterPos.y - 16, 14, isHighlight ? 78 : 48, [1.0, 0.84, 0.34, 0.94], 0.50, 5, false, true);
      const arrowCount = isHighlight ? Math.max(3, targets.length) : 1;
      for (let i = 0; i < arrowCount; i++) {
        const tg = targets[i % targets.length] || primary;
        const aAng = Math.atan2(tg.y - casterPos.y, tg.x - casterPos.x);
        this.spawnProp({
          propId: 'prop_sun_arrow',
          x0: casterPos.x + Math.cos(aAng) * 24,
          y0: casterPos.y + Math.sin(aAng) * 24 - (i % 3 - 1) * 10,
          x1: tg.x,
          y1: tg.y,
          arcH: isHighlight ? 18 : 8,
          w0: 84,
          h0: 28,
          w1: isHighlight ? 114 : 96,
          h1: isHighlight ? 38 : 32,
          rot0: aAng,
          rotSpeed: 0,
          delay: i * 0.08,
          life: 0.42,
          tint: [1, 1, 1, 1],
          easeOut: false,
        });
        this.spawnBeam(casterPos.x, casterPos.y - 12, tg.x, tg.y, isHighlight ? 22 : 14, [1.0, 0.82, 0.30, 0.94], 0.40, 14, true);
        this.spawnLight(tg.x, tg.y + 14, 96, [1.0, 0.62, 0.18, 0.48], 0.56, true);
        this.spawnFlame(tg.x, tg.y, isHighlight ? 58 : 32, [1.0, 0.52, 0.14, 0.92], 0.52);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 8, [1.0, 0.86, 0.34, 1.0], 265, 8, 0.50, 95, 'star', true);
      }
      this.addShake(isHighlight ? 9 : 3.5);
      if (isHighlight) this.addShockwave(cx, cy, 0.76);
      return;
    }

    // 陆压道君：白玉仙葫芦悬空锁魂 + 展翼双目斩仙飞刀弧光必杀！
    if (vfx === 'luya_dart') {
      this.spawnLight(casterPos.x, casterPos.y + 14, 114, [1.0, 0.95, 0.84, 0.48], 0.74, true);
      this.spawnProp({
        propId: 'prop_white_gourd',
        x0: casterPos.x,
        y0: casterPos.y - 34,
        x1: casterPos.x,
        y1: casterPos.y - 54,
        arcH: 0,
        w0: 52,
        h0: 52,
        w1: isHighlight ? 84 : 66,
        h1: isHighlight ? 84 : 66,
        rot0: -0.2,
        rotSpeed: 0.3,
        delay: 0,
        life: isHighlight ? 0.92 : 0.52,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(casterPos.x, casterPos.y - 44, 10, 68, [1.0, 0.95, 0.86, 0.95], 0.52, 5, true, true);
      for (let i = 0; i < targets.length; i++) {
        const tg = targets[i];
        const kAng = Math.atan2(tg.y - (casterPos.y - 44), tg.x - casterPos.x);
        this.spawnBeam(casterPos.x, casterPos.y - 44, tg.x, tg.y, 18, [1.0, 0.96, 0.90, 0.98], 0.44, 12, true);
        this.spawnProp({
          propId: 'prop_luya_knife',
          x0: casterPos.x + 10,
          y0: casterPos.y - 48,
          x1: tg.x + Math.cos(kAng) * 24,
          y1: tg.y + Math.sin(kAng) * 24,
          arcH: isHighlight ? 64 : 34,
          w0: 76,
          h0: 61,
          w1: isHighlight ? 112 : 88,
          h1: isHighlight ? 90 : 70,
          rot0: kAng,
          rotSpeed: 0.4,
          delay: 0.08 + i * 0.06,
          life: 0.54,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
        this.spawnLight(tg.x, tg.y + 14, 118, [1.0, 0.48, 0.28, 0.52], 0.58, true);
        this.spawnSlash(tg.x, tg.y, isHighlight ? 172 : 118, 44, 0.78, [1.0, 0.42, 0.24, 0.98], 6, 0.42, true);
        this.spawnSlash(tg.x, tg.y, isHighlight ? 172 : 118, 44, -0.78, [1.0, 0.95, 0.84, 0.96], 6, 0.42, true);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 18 : 10, [1.0, 0.55, 0.28, 1.0], 290, 8, 0.54, 40, 'star', true);
      }
      this.addShake(isHighlight ? 10 : 4);
      if (isHighlight) {
        this.addShockwave(primary.x, primary.y, 0.82);
        this.addFlash(0.18, [1.0, 0.92, 0.82]);
      }
      return;
    }

    // 太乙真人（九龙神火罩）& 红孩儿（三昧真火红莲）& 牛魔王烈焰
    if (vfx === 'crimson_fire' || vfx === 'boss_cleave') {
      const isFireHood = propId === 'prop_fire_hood';
      if (isFireHood) {
        // Taiyi Nine-Dragon Divine Fire Hood descending cleanly over target zone!
        this.spawnLight(cx, cy + 16, 165, [1.0, 0.54, 0.16, 0.58], 0.86, true);
        this.spawnProp({
          propId: 'prop_fire_hood',
          x0: cx,
          y0: cy - 190,
          x1: cx,
          y1: cy - 12,
          arcH: 0,
          w0: isHighlight ? 96 : 72,
          h0: isHighlight ? 96 : 72,
          w1: isHighlight ? 156 : 112,
          h1: isHighlight ? 156 : 112,
          rot0: 0,
          rotSpeed: 0,
          delay: 0,
          life: isHighlight ? 0.96 : 0.56,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
        this.spawnRing(cx, cy + 18, 22, isHighlight ? 158 : 92, [1.0, 0.72, 0.22, 0.96], 0.68, 7, true, true, 0.48);
      } else if (vfx === 'crimson_fire') {
        // Hong Haier Samadhi True-Fire Red Lotus blooming right over the target zone!
        this.spawnLight(cx, cy + 18, 152, [1.0, 0.38, 0.14, 0.56], 0.82, true);
        this.spawnProp({
          propId: 'prop_samadhi_lotus',
          x0: cx,
          y0: cy + 14,
          x1: cx,
          y1: cy - 10,
          arcH: 0,
          w0: isHighlight ? 64 : 48,
          h0: isHighlight ? 58 : 44,
          w1: isHighlight ? 148 : 92,
          h1: isHighlight ? 133 : 83,
          rot0: 0,
          rotSpeed: 0,
          delay: 0,
          life: isHighlight ? 0.94 : 0.52,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
        this.spawnRing(cx, cy + 16, 18, isHighlight ? 132 : 76, [1.0, 0.48, 0.16, 0.92], 0.62, 6, false, true, 0.50);
      } else {
        // Boss Ox King cleaving axe wave
        this.spawnProp({
          propId: 'prop_xingtian_axe',
          x0: cx - 92,
          y0: cy - 82,
          x1: cx + 38,
          y1: cy + 14,
          arcH: 30,
          w0: 96,
          h0: 86,
          w1: 146,
          h1: 130,
          rot0: -1.35,
          rotSpeed: 3.8,
          delay: 0,
          life: 0.66,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
      }
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 16, 102, [1.0, 0.42, 0.12, 0.48], 0.64, true);
        this.spawnFlame(tg.x - 18, tg.y + 8, isHighlight ? 64 : 36, [1.0, 0.38, 0.10, 0.96], 0.68);
        if (isHighlight) {
          this.spawnFlame(tg.x + 18, tg.y + 4, 60, [1.0, 0.68, 0.18, 0.92], 0.64);
          this.spawnFlame(tg.x, tg.y - 16, 72, [1.0, 0.86, 0.36, 0.90], 0.60);
        }
        this.spawnSparks(tg.x, tg.y, isHighlight ? 16 : 8, [1.0, 0.54, 0.16, 1.0], 230, 8, 0.64, -135, 'spark', true);
      }
      this.addShake(isHighlight ? 9.5 : 3.5);
      if (isHighlight) this.addShockwave(cx, cy, 0.78);
      return;
    }

    // 铁扇公主：太阴翠绿芭蕉扇挥卷翡翠罡风！
    if (vfx === 'jade_wind') {
      this.spawnLight(casterPos.x, casterPos.y + 16, 126, [0.34, 0.96, 0.68, 0.48], 0.74, true);
      this.spawnProp({
        propId: 'prop_banana_fan',
        x0: casterPos.x - 16,
        y0: casterPos.y - 8,
        x1: casterPos.x + 28,
        y1: casterPos.y - 24,
        arcH: 22,
        w0: isHighlight ? 84 : 64,
        h0: isHighlight ? 67 : 51,
        w1: isHighlight ? 136 : 94,
        h1: isHighlight ? 108 : 75,
        rot0: -0.95,
        rotSpeed: 4.2,
        delay: 0,
        life: isHighlight ? 0.78 : 0.46,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      const lanes = isHighlight ? [-1, 0, 1] : [0];
      for (const k of lanes) {
        this.spawnBeam(casterPos.x, casterPos.y + k * 22, cx + 80, cy + k * 38, isHighlight ? 46 : 30, [0.34, 0.94, 0.68, 0.88], 0.62, 24, true);
      }
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 16, 108, [0.36, 0.94, 0.72, 0.44], 0.62, true);
        this.spawnRing(tg.x, tg.y + 14, 14, isHighlight ? 98 : 64, [0.46, 0.96, 0.76, 0.90], 0.56, 5, false, true, 0.50);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 8, [0.52, 0.98, 0.78, 0.95], 255, 7, 0.58, -40, 'shard', true);
      }
      this.addShake(isHighlight ? 8 : 3.2);
      if (isHighlight) this.addShockwave(cx, cy, 0.74);
      return;
    }

    // 赵公明：紫青流光定海珠连环砸落！
    if (vfx === 'zhao_pearls') {
      this.spawnLight(cx, cy + 16, 152, [0.46, 0.82, 1.0, 0.50], 0.78, true);
      const pearlCount = isHighlight ? 5 : 2;
      for (let i = 0; i < pearlCount; i++) {
        const tg = targets[i % targets.length] || primary;
        const spreadX = (i - (pearlCount - 1) * 0.5) * 26;
        this.spawnProp({
          propId: 'prop_sea_pearl_orb',
          x0: casterPos.x + spreadX * 0.6,
          y0: casterPos.y - 46 - (i % 2) * 18,
          x1: tg.x + spreadX * 0.2,
          y1: tg.y - 6,
          arcH: isHighlight ? 64 + (i % 3) * 18 : 34,
          w0: 42,
          h0: 42,
          w1: isHighlight ? 64 : 52,
          h1: isHighlight ? 64 : 52,
          rot0: 0,
          rotSpeed: 5.5,
          delay: i * 0.065,
          life: 0.58,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
      }
      this.spawnRing(cx, cy + 16, 22, isHighlight ? 168 : 88, [0.48, 0.82, 1.0, 0.92], 0.68, 7, true, true, 0.50);
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 16, 98, [0.58, 0.72, 1.0, 0.44], 0.60, true);
        this.spawnRing(tg.x, tg.y + 12, 12, 82, [0.68, 0.86, 1.0, 0.94], 0.52, 5, false, true, 0.50);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 7, [0.64, 0.86, 1.0, 1.0], 215, 7, 0.56, 80, 'star', true);
      }
      this.addShake(isHighlight ? 8.5 : 3.5);
      if (isHighlight) this.addShockwave(cx, cy, 0.78);
      return;
    }

    // 云霄仙子：混元金斗悬空倒悬镇吸！
    if (vfx === 'yunxiao_dipper') {
      this.spawnLight(cx, cy + 16, 158, [1.0, 0.82, 0.36, 0.52], 0.84, true);
      this.spawnProp({
        propId: 'prop_golden_dipper',
        x0: cx,
        y0: cy - 165,
        x1: cx,
        y1: cy - 108,
        arcH: 0,
        w0: isHighlight ? 78 : 58,
        h0: isHighlight ? 69 : 52,
        w1: isHighlight ? 124 : 88,
        h1: isHighlight ? 110 : 78,
        rot0: Math.PI,
        rotSpeed: 0,
        delay: 0,
        life: isHighlight ? 0.96 : 0.56,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(cx, cy + 16, 24, isHighlight ? 172 : 94, [1.0, 0.84, 0.38, 0.92], 0.72, 7, true, true, 0.48);
      for (const tg of targets) {
        this.spawnBeam(cx, cy - 86, tg.x, tg.y, isHighlight ? 34 : 22, [1.0, 0.84, 0.38, 0.92], 0.56, 14, true);
        this.spawnBeam(cx, cy - 86, tg.x, tg.y, 24, [0.36, 0.88, 1.0, 0.84], 0.52, 22, true);
        this.spawnRing(tg.x, tg.y + 12, 12, 78, [0.56, 0.94, 1.0, 0.92], 0.52, 5, false, true, 0.50);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 7, [1.0, 0.88, 0.48, 1.0], 210, 7, 0.56, -70, 'star', true);
      }
      this.addShake(isHighlight ? 8.5 : 3.5);
      if (isHighlight) this.addShockwave(cx, cy, 0.78);
      return;
    }

    // 敖丙 / 水系惊涛：定海珠沧海漩涡
    if (vfx === 'boss_tidal') {
      this.spawnLight(cx, cy + 16, 152, [0.32, 0.84, 1.0, 0.50], 0.74, true);
      this.spawnProp({
        propId: 'prop_sea_pearl_orb',
        x0: casterPos.x,
        y0: casterPos.y - 32,
        x1: cx,
        y1: cy - 38,
        arcH: 40,
        w0: 48,
        h0: 48,
        w1: isHighlight ? 78 : 56,
        h1: isHighlight ? 78 : 56,
        rot0: 0,
        rotSpeed: 4,
        delay: 0,
        life: isHighlight ? 0.82 : 0.48,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(cx, cy + 16, 24, isHighlight ? 175 : 92, [0.32, 0.84, 1.0, 0.92], 0.70, 7, true, true, 0.50);
      for (const tg of targets) {
        this.spawnBeam(tg.x, tg.y - 135, tg.x, tg.y + 12, isHighlight ? 34 : 22, [0.36, 0.86, 1.0, 0.90], 0.56, 22, true);
        this.spawnRing(tg.x, tg.y + 12, 12, 82, [0.56, 0.94, 1.0, 0.94], 0.54, 5, false, true, 0.50);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 7, [0.52, 0.92, 1.0, 1.0], 215, 7, 0.56, 80, 'star', true);
      }
      this.addShake(isHighlight ? 8.5 : 3.2);
      if (isHighlight) this.addShockwave(cx, cy, 0.78);
      return;
    }

    // 观音 / 慈航道人：杨柳枝净瓶甘露倾洒莲雨！
    if (vfx === 'guanyin_dew') {
      this.spawnLight(cx, cy + 16, 152, [0.44, 0.98, 0.84, 0.52], 0.84, true);
      this.spawnProp({
        propId: 'prop_willow_dew',
        x0: cx,
        y0: cy - 88,
        x1: cx + 10,
        y1: cy - 72,
        arcH: 0,
        w0: isHighlight ? 64 : 48,
        h0: isHighlight ? 80 : 60,
        w1: isHighlight ? 96 : 70,
        h1: isHighlight ? 120 : 88,
        rot0: -0.22,
        rotSpeed: 0.55,
        delay: 0,
        life: isHighlight ? 0.98 : 0.58,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(cx, cy + 16, 22, isHighlight ? 162 : 90, [0.44, 0.96, 0.82, 0.88], 0.76, 6, true, true, 0.48);
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 14, 96, [0.46, 0.98, 0.82, 0.54], 0.78, true);
        this.spawnRing(tg.x, tg.y + 14, 12, 74, [0.82, 1.0, 0.88, 0.92], 0.64, 4, true, true, 0.48);
        this.spawnSparks(tg.x, tg.y + 10, isHighlight ? 14 : 8, [0.56, 0.98, 0.84, 0.96], 115, 8, 0.74, -85, 'star', true);
      }
      return;
    }

    // 镇元大仙：星漩乾坤袖影吞纳星河！
    if (vfx === 'zhenyuan_sleeve') {
      this.spawnLight(cx, cy + 16, 162, [0.54, 0.58, 1.0, 0.52], 0.86, true);
      this.spawnProp({
        propId: 'prop_cosmos_sleeve',
        x0: casterPos.x,
        y0: casterPos.y - 14,
        x1: cx,
        y1: cy - 12,
        arcH: 26,
        w0: isHighlight ? 108 : 78,
        h0: isHighlight ? 72 : 52,
        w1: isHighlight ? 198 : 132,
        h1: isHighlight ? 132 : 88,
        rot0: angToPrimary * 0.25,
        rotSpeed: 0.2,
        delay: 0,
        life: isHighlight ? 0.96 : 0.56,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      this.spawnRing(cx, cy + 14, 24, isHighlight ? 168 : 92, [0.64, 0.58, 1.0, 0.90], 0.74, 6, true, true, 0.48);
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 14, 96, [0.52, 0.88, 0.96, 0.46], 0.72, true);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 7, [0.76, 0.82, 1.0, 0.96], 145, 8, 0.68, -45, 'star', true);
      }
      if (isHighlight) this.addShockwave(cx, cy, 0.66);
      return;
    }

    // 白泽 / 沙悟净：金纹符箓瑞气 & 流沙玄阵
    if (vfx === 'baize_insight' || vfx === 'wujing_sand') {
      this.spawnLight(cx, cy + 16, 144, [0.46, 0.96, 0.82, 0.48], 0.76, true);
      this.spawnProp({
        propId: vfx === 'baize_insight' ? 'prop_talisman_seal' : 'prop_array_five_elem',
        x0: cx,
        y0: cy - 26,
        x1: cx,
        y1: cy - 42,
        arcH: 0,
        w0: vfx === 'baize_insight' ? 46 : 96,
        h0: vfx === 'baize_insight' ? 62 : 96,
        w1: vfx === 'baize_insight' ? 76 : 168,
        h1: vfx === 'baize_insight' ? 100 : 100,
        rot0: 0,
        rotSpeed: vfx === 'baize_insight' ? 0.3 : 0.9,
        delay: 0,
        life: isHighlight ? 0.88 : 0.52,
        tint: [1, 1, 1, 0.94],
        easeOut: true,
      });
      this.spawnRing(cx, cy + 16, 20, isHighlight ? 154 : 84, [0.46, 0.96, 0.82, 0.88], 0.72, 6, true, true, 0.48);
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 14, 92, [0.46, 0.96, 0.82, 0.48], 0.72, true);
        this.spawnSparks(tg.x, tg.y + 10, isHighlight ? 14 : 7, [0.56, 0.98, 0.84, 0.96], 115, 8, 0.70, -75, 'star', true);
      }
      return;
    }

    // 李靖七宝玲珑塔 / 太古护体金钟 / 姜子牙打神鞭！
    if (vfx === 'boss_pagoda' || vfx === 'golden_bell' || vfx === 'ziya_whip') {
      this.spawnLight(cx, cy + 16, 162, [1.0, 0.84, 0.34, 0.54], 0.82, true);
      if (vfx === 'boss_pagoda') {
        this.spawnProp({
          propId: 'prop_pagoda_tower',
          x0: cx,
          y0: cy - 185,
          x1: cx,
          y1: cy - 22,
          arcH: 0,
          w0: isHighlight ? 74 : 54,
          h0: isHighlight ? 92 : 68,
          w1: isHighlight ? 120 : 84,
          h1: isHighlight ? 150 : 105,
          rot0: 0,
          rotSpeed: 0,
          delay: 0,
          life: isHighlight ? 0.98 : 0.56,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
      } else if (vfx === 'golden_bell') {
        this.spawnProp({
          propId: 'prop_golden_bell',
          x0: cx,
          y0: cy - 120,
          x1: cx,
          y1: cy - 14,
          arcH: 0,
          w0: isHighlight ? 72 : 54,
          h0: isHighlight ? 81 : 61,
          w1: isHighlight ? 128 : 88,
          h1: isHighlight ? 144 : 99,
          rot0: 0,
          rotSpeed: 0,
          delay: 0,
          life: isHighlight ? 0.92 : 0.54,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
      } else {
        this.spawnProp({
          propId: 'prop_thunder_whip',
          x0: casterPos.x,
          y0: casterPos.y - 16,
          x1: cx,
          y1: cy - 12,
          arcH: 26,
          w0: 92,
          h0: 46,
          w1: isHighlight ? 142 : 108,
          h1: isHighlight ? 71 : 54,
          rot0: -0.35,
          rotSpeed: 4.5,
          delay: 0,
          life: isHighlight ? 0.72 : 0.44,
          tint: [1.0, 0.94, 0.65, 1],
          easeOut: true,
        });
      }
      const tiers = isHighlight ? 3 : 1;
      for (let tierIdx = 0; tierIdx < tiers; tierIdx++) {
        this.spawnRing(cx, cy + 14 - tierIdx * 24, 20 + tierIdx * 10, 132 - tierIdx * 18, [1.0, 0.86, 0.36, 0.94], 0.66 + tierIdx * 0.08, 6, true, true, 0.50);
      }
      for (const tg of targets) {
        this.spawnBeam(tg.x, tg.y - 150, tg.x, tg.y, isHighlight ? 34 : 20, [1.0, 0.88, 0.42, 0.86], 0.50, 14, true);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 14 : 7, [1.0, 0.90, 0.48, 1.0], 210, 8, 0.56, 70, 'star', true);
      }
      this.addShake(isHighlight ? 8.5 : 3.2);
      if (isHighlight) this.addShockwave(cx, cy, 0.74);
      return;
    }

    // 石矶娘娘：太古玄石紫晶石化封锁
    if (vfx === 'shiji_petrify') {
      this.spawnLight(cx, cy + 16, 138, [0.74, 0.44, 0.98, 0.48], 0.72, true);
      this.spawnProp({
        propId: 'prop_stone_violet',
        x0: casterPos.x,
        y0: casterPos.y - 24,
        x1: cx,
        y1: cy - 16,
        arcH: 36,
        w0: 42,
        h0: 42,
        w1: isHighlight ? 78 : 56,
        h1: isHighlight ? 78 : 56,
        rot0: 0,
        rotSpeed: 4,
        delay: 0,
        life: isHighlight ? 0.72 : 0.44,
        tint: [1, 1, 1, 1],
        easeOut: true,
      });
      for (const tg of targets) {
        this.spawnRing(tg.x, tg.y + 14, 16, isHighlight ? 88 : 56, [0.74, 0.46, 0.98, 0.94], 0.60, 6, true, true, 0.50);
        this.spawnSlash(tg.x, tg.y, isHighlight ? 145 : 98, 42, -0.3, [0.14, 0.06, 0.24, 0.90], 5, 0.50, false);
        this.spawnSparks(tg.x, tg.y, isHighlight ? 18 : 8, [0.78, 0.58, 1.0, 1.0], 220, 9, 0.60, 130, 'shard', true);
      }
      this.addShake(isHighlight ? 8 : 3.2);
      if (isHighlight) this.addShockwave(cx, cy, 0.72);
      return;
    }

    // ================= 10. 通用清爽常规技与剩余特色技 =================
    const vfxColorMap: Partial<Record<SignatureVfxId, [number, number, number]>> = {
      bajie_taunt: [0.96, 0.68, 0.34],
      basic_slash: [1.0, 0.90, 0.62],
      basic_spell: [0.58, 0.86, 1.0],
    };
    const col = vfxColorMap[vfx] || [1.0, 0.86, 0.48];

    if (tier === 'basic') {
      // Crisp, rapid, zero-clutter regular skill visual!
      if (propId) {
        this.spawnProp({
          propId,
          x0: casterPos.x,
          y0: casterPos.y,
          x1: primary.x,
          y1: primary.y,
          arcH: 14,
          w0: 64,
          h0: 54,
          w1: 80,
          h1: 68,
          rot0: angToPrimary,
          rotSpeed: 1.6,
          delay: 0,
          life: 0.34,
          tint: [1, 1, 1, 1],
          easeOut: true,
        });
      }
      for (const tg of targets) {
        this.spawnLight(tg.x, tg.y + 14, 72, [col[0], col[1], col[2], 0.32], 0.36, true);
        this.spawnSlash(tg.x, tg.y, 108, 36, angToPrimary + (Math.random() - 0.5) * 0.6, [col[0], col[1], col[2], 0.94], 6, 0.28, true);
        this.spawnSparks(tg.x, tg.y, 9, [col[0], col[1], col[2], 0.95], 175, 6, 0.34, 100, 'spark', true);
      }
      this.addShake(3.2);
      return;
    }

    // Highlight Ultimate / Exclusive fallback (e.g., Bajie Taunt earth shatter)
    this.spawnLight(cx, cy + 16, 148, [col[0], col[1], col[2], 0.48], 0.68, true);
    this.spawnSlash(cx, cy, 210, 58, angToPrimary * 0.3, [0.06, 0.05, 0.12, 0.82], 5, 0.52, false);
    this.spawnRing(cx, cy + 14, 18, 136, [col[0], col[1], col[2], 0.92], 0.64, 6, true, true, 0.50);
    for (const tg of targets) {
      this.spawnSlash(tg.x, tg.y, 148, 48, angToPrimary - 0.35, [col[0], col[1], col[2], 0.96], 6, 0.38, true);
      this.spawnSlash(tg.x, tg.y, 138, 44, angToPrimary + 0.45, [1.0, 0.96, 0.80, 0.90], 6, 0.36, true);
      this.spawnSparks(tg.x, tg.y, 16, [col[0], col[1], col[2], 1.0], 240, 8, 0.55, 110, 'star', true);
    }
    this.addShake(9);
    this.addShockwave(cx, cy, 0.76);
    this.addRadialBlur(cx, cy, 0.42);
  }

  public update(dt: number): void {
    this.heroDuck = Math.max(0, this.heroDuck - dt * 1.9);
    this.radialStrength = Math.max(0, this.radialStrength - dt * 2.3);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 2.6);

    if (this.shakeAmp > 0.05) {
      this.shakeAmp *= Math.pow(0.0008, dt);
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeAmp;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeAmp;
    } else {
      this.shakeAmp = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].t += dt * 1.55;
      if (this.shockwaves[i].t >= 1.0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(0.28, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.t += dt;
      if (pr.t >= pr.life) {
        pr.onImpact?.();
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.props.length - 1; i >= 0; i--) {
      const pr = this.props[i];
      if (pr.delay > 0) {
        pr.delay -= dt;
        continue;
      }
      pr.t += dt;
      if (pr.t >= pr.life) {
        pr.onEnd?.();
        this.props.splice(i, 1);
      }
    }

    for (let i = this.treasureManifests.length - 1; i >= 0; i--) {
      this.treasureManifests[i].t += dt;
      if (this.treasureManifests[i].t >= this.treasureManifests[i].life) this.treasureManifests.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].t += dt;
      if (this.rings[i].t >= this.rings[i].life) this.rings.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].t += dt;
      if (this.beams[i].t >= this.beams[i].life) this.beams.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].t += dt;
      if (this.slashes[i].t >= this.slashes[i].life) this.slashes.splice(i, 1);
    }
    for (let i = this.lights.length - 1; i >= 0; i--) {
      this.lights[i].t += dt;
      if (this.lights[i].t >= this.lights[i].life) this.lights.splice(i, 1);
    }
    for (let i = this.flames.length - 1; i >= 0; i--) {
      this.flames[i].t += dt;
      if (this.flames[i].t >= this.flames[i].life) this.flames.splice(i, 1);
    }
    for (let i = this.clips.length - 1; i >= 0; i--) {
      this.clips[i].t += dt;
      if (this.clips[i].t >= this.clips[i].duration) this.clips.splice(i, 1);
    }
  }

  /** Renders ground lights AND persistent Formation Array sigils directly onto the Xuan-Mo battlefield floor! */
  public submitGroundLayer(
    engine: GlEngine,
    time: number,
    activeArrays: Array<{
      cx: number;
      cy: number;
      anchorX: number;
      anchorY: number;
      propId: string;
      color: [number, number, number];
      isEnemy: boolean;
    }>,
  ): void {
    // 1. Real pixel Formation Array textures on floor (resolved cleanly to prop_array_* keys!)
    const groundProps: PropDrawItem[] = [];
    for (const arr of activeArrays) {
      groundProps.push({
        propId: resolveArrayPropId(arr.propId),
        x: arr.cx,
        y: arr.cy + 8,
        w: 340,
        h: 175,
        rot: Math.sin(time * 0.4) * 0.04,
        tint: [arr.color[0], arr.color[1], arr.color[2], 0.44 + 0.08 * Math.sin(time * 2.2)],
        additive: true,
      });
    }
    if (groundProps.length > 0) engine.drawProps(groundProps);

    // 2. Procedural rotating array rune rings + anchor tether beams + perspective elliptical ground light pools
    engine.beginFxBatch();
    for (const arr of activeArrays) {
      const pulse = 0.55 + 0.18 * Math.sin(time * 2.5);
      // Soft ambient colored HD-2D light pool illuminating the Xuanmo tiles beneath the active array!
      engine.pushFxQuad(
        arr.cx,
        arr.cy + 10,
        410,
        215,
        [arr.color[0], arr.color[1], arr.color[2], 0.18 * pulse],
        0,
        1,
        0,
        5,
        true,
      );
      engine.pushFxQuad(
        arr.cx,
        arr.cy + 10,
        360,
        180,
        [arr.color[0], arr.color[1], arr.color[2], 0.34 * pulse],
        0,
        7,
        arr.isEnemy ? 2.5 : 0.0,
        arr.isEnemy ? -1 : 1,
        true,
      );
      // Anchor pillar ground circle
      engine.pushFxQuad(
        arr.anchorX,
        arr.anchorY + 12,
        126,
        72,
        [1.0, 0.86, 0.42, 0.48 * pulse],
        0,
        7,
        1.1,
        1,
        true,
      );
      // Subtle luminous tether connecting Array Center to Array Anchor!
      const dx = arr.anchorX - arr.cx;
      const dy = arr.anchorY - arr.cy;
      const len = Math.max(12, Math.hypot(dx, dy));
      engine.pushFxQuad(
        (arr.cx + arr.anchorX) * 0.5,
        (arr.cy + arr.anchorY) * 0.5,
        len,
        10,
        [1.0, 0.86, 0.44, 0.32 * pulse],
        Math.atan2(dy, dx),
        3,
        0.5,
        11.5,
        true,
      );
    }

    for (const l of this.lights) {
      const k = l.t / l.life;
      const fade = 1 - k * k;
      const r = l.r * (0.9 + 0.18 * k);
      // True perspective-foreshortened elliptical light pool hugging the Xuanmo flagstones!
      engine.pushFxQuad(l.x, l.y, r * 2.0, r * 1.16, [l.color[0], l.color[1], l.color[2], l.color[3] * fade], 0, 1, 0, 5, l.additive ?? true);
    }
    engine.flushFxBatch(time, false);
    engine.flushFxBatch(time, true);
  }

  public submitOverlayFx(engine: GlEngine, time: number): void {
    // 1. OpenDuelyst CC0 animated pixel FX clips
    const clipDraws: FxClipInstance[] = [];
    for (const c of this.clips) {
      const frames = engine.fxClips[c.clipId];
      if (!frames || frames.length === 0) continue;
      const idx = Math.min(frames.length - 1, Math.floor((c.t / c.duration) * frames.length));
      clipDraws.push({
        clipId: c.clipId,
        frameIndex: idx,
        x: c.x,
        y: c.y,
        w: c.w,
        h: c.h,
        rot: c.rot,
        tint: c.tint,
        additive: c.additive,
      });
    }
    engine.drawFxClips(clipDraws);

    // 2. Real pixel-art Weapons, Divine Avatars, Five-Colored Stones, Four Zhuxian Swords & Guardian Seals!
    const propDraws: PropDrawItem[] = [];
    for (const pr of this.props) {
      if (pr.delay > 0) continue;
      const rawK = Math.min(1, pr.t / Math.max(0.01, pr.life));
      const k = pr.easeOut ? 1 - Math.pow(1 - rawK, 2.4) : rawK;
      let x = pr.x0 + (pr.x1 - pr.x0) * k;
      let y = pr.y0 + (pr.y1 - pr.y0) * k - Math.sin(rawK * Math.PI) * pr.arcH;
      if (pr.orbitCenter) {
        const ang = pr.orbitCenter.ang0 + pr.t * pr.orbitCenter.angSpeed;
        x = pr.orbitCenter.x + Math.cos(ang) * pr.orbitCenter.rx;
        y = pr.orbitCenter.y + Math.sin(ang) * pr.orbitCenter.ry;
      }
      const w = pr.w0 + (pr.w1 - pr.w0) * k;
      const h = pr.h0 + (pr.h1 - pr.h0) * k;
      const fadeIn = Math.min(1, rawK * 5.0);
      const fadeOut = rawK > 0.72 ? 1 - (rawK - 0.72) / 0.28 : 1;
      const alpha = pr.tint[3] * fadeIn * fadeOut;
      propDraws.push({
        propId: pr.propId,
        x,
        y,
        w,
        h,
        rot: pr.rot0 + pr.t * pr.rotSpeed,
        tint: [pr.tint[0], pr.tint[1], pr.tint[2], alpha],
        flash: rawK < 0.14 ? (1 - rawK / 0.14) * 0.65 : 0,
        additive: pr.additive,
        flipX: pr.flipX,
      });
    }
    if (propDraws.length > 0) engine.drawProps(propDraws);

    // 3. Treasure relic manifestations!
    for (const tm of this.treasureManifests) {
      const k = tm.t / tm.life;
      const pop = k < 0.22 ? 0.5 + (k / 0.22) * 0.65 : k < 0.75 ? 1.15 - (k - 0.22) * 0.15 : 1.07 + (k - 0.75) * 0.4;
      const alpha = k < 0.15 ? k / 0.15 : k > 0.76 ? 1 - (k - 0.76) / 0.24 : 1;
      const hoverY = Math.sin(tm.t * 5.0) * 5;
      engine.drawTreasureManifest(tm.treasureArtId, tm.x, tm.y + hoverY, 96 * pop, 112 * pop, 0, [1, 1, 1, alpha], k < 0.16 ? 0.72 * (1 - k / 0.16) : 0);
    }

    // 4. Instanced Hard-Pixel VFX Batch (Rings, Beams, Ink Slashes, Blade Arcs, Flames, Shards, Stars)
    engine.beginFxBatch();

    for (const sl of this.slashes) {
      const k = sl.t / sl.life;
      const scale = 0.75 + 0.45 * (1 - Math.pow(1 - Math.min(1, k * 2.2), 3));
      const fade = 1 - Math.pow(k, 1.5);
      engine.pushFxQuad(
        sl.x,
        sl.y,
        sl.w * scale,
        sl.h * scale,
        [sl.color[0], sl.color[1], sl.color[2], sl.color[3] * fade],
        sl.rot,
        sl.mode,
        sl.seed,
        1.0 - k,
        sl.additive,
      );
    }

    for (const r of this.rings) {
      const k = r.t / r.life;
      const ease = 1 - Math.pow(1 - k, 2.4);
      const rad = r.r0 + (r.r1 - r.r0) * ease;
      const fade = 1 - k;
      const sy = r.squashY ?? 1.0;
      engine.pushFxQuad(
        r.x,
        r.y,
        rad * 2 + 16,
        (rad * 2 + 16) * sy,
        [r.color[0], r.color[1], r.color[2], r.color[3] * fade],
        0,
        2,
        r.bagua ? 10 + time * 1.4 : 0,
        r.thick,
        r.additive,
      );
    }

    for (const b of this.beams) {
      const k = b.t / b.life;
      const fade = 1 - Math.pow(k, 1.7);
      const dx = b.x1 - b.x0;
      const dy = b.y1 - b.y0;
      const len = Math.max(8, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      engine.pushFxQuad(
        (b.x0 + b.x1) * 0.5,
        (b.y0 + b.y1) * 0.5,
        len,
        b.width,
        [b.color[0], b.color[1], b.color[2], b.color[3] * fade],
        ang,
        3,
        b.seed,
        b.substyle,
        b.additive,
      );
    }

    for (const f of this.flames) {
      const k = f.t / f.life;
      const rad = f.r * (0.45 + 0.65 * (1 - Math.pow(1 - Math.min(1, k * 2), 3)));
      const fade = 1 - Math.max(0, (k - 0.5) / 0.5);
      engine.pushFxQuad(f.x, f.y, rad * 2 + 10, rad * 2 + 10, [f.color[0], f.color[1], f.color[2], f.color[3] * fade], 0, 4, f.seed, k, true);
    }

    for (const pr of this.projectiles) {
      if (pr.t < 0) continue;
      const k = pr.t / pr.life;
      const x = pr.x0 + (pr.x1 - pr.x0) * k;
      const y = pr.y0 + (pr.y1 - pr.y0) * k - Math.sin(k * Math.PI) * pr.arcH;
      engine.pushFxQuad(x, y, pr.size * 2.2, pr.size * 2.2, pr.color, time * 8, 0, 0, 2, true);
      engine.pushFxQuad(x, y, pr.size * 3.8, pr.size * 3.8, [pr.color[0], pr.color[1], pr.color[2], 0.45], 0, 1, 0, 4, true);
    }

    const duck = 1.0 - this.heroDuck * 0.28;
    for (const p of this.particles) {
      const k = p.t / p.life;
      const fade = Math.sin(k * Math.PI) * duck;
      const mode = p.kind === 'shard' ? 8 : 0;
      const pW = p.kind === 'star' ? 2 : 0;
      engine.pushFxQuad(
        p.x,
        p.y,
        p.size * (1 - k * 0.35),
        p.size * (1 - k * 0.35),
        [p.color[0], p.color[1], p.color[2], p.color[3] * fade],
        p.rot,
        mode,
        p.seed,
        pW,
        p.additive,
      );
    }

    engine.flushFxBatch(time, false);
    engine.flushFxBatch(time, true);
  }
}
