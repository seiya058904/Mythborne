import type { FxClipInstance, GlEngine, PropDrawItem, ShockwaveItem } from './glEngine';
import type { ActiveGuardianState, ElementReactionKind, SignatureVfxId } from '../types';
import { DEITIES } from '../data/deities';
import { paintOmen } from './battleOmen';
import { drawAction, drawChargedEdge, playImpact } from './battleActionFx';
import { castSky } from './battleSky';
import { BattleImpact } from './battleImpact';
import type { RelicCast } from './battleRelic';
import { drawFormations, unfoldFormation, type FormationField } from './battleArrayFx';
import { ScrollCast, drawIntercession } from './battleScroll';
import { SkillTrack, smooth, type ArenaProjection, type MotionFrame, type Point, type RGB } from './battleMotion';
import { drawApparition, hasTechnique, hasVision, invocation, paintHeaven } from './battleVision';
import { drawCardSkill } from './battleCards';
import { drawMartial, martialActor, martialPose } from './battleMartial';
import { drawGrace } from './battleGrace';
import { drawMystery } from './battleMysteries';
import { drawStrikeArt } from './battleStrikeArt';
import { cardScenery } from './cardStage';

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
  turnover?: { face: string; targets: Point[]; color: RGB; rescue: boolean; revealed: boolean };
  orbitCenter?: { x: number; y: number; rx: number; ry: number; ang0: number; angSpeed: number };
  easeOut?: boolean;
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

export class FxSystem {
  readonly impacts = new BattleImpact();
  private particles: Particle[] = [];
  private rings: RingFx[] = [];
  private beams: BeamFx[] = [];
  private slashes: InkSlashFx[] = [];
  private lights: GroundLight[] = [];
  private flames: FlameFx[] = [];
  private clips: ActiveClip[] = [];
  private props: ActivePropFx[] = [];
  private treasureManifests: RelicCast[] = [];
  private tablets: ScrollCast[] = [];
  private deployment = [1, 1];
  public rebound: { source: Point; target: Point; age: number; duration: number } | null = null;

  public shockwaves: ShockwaveItem[] = [];
  public shakeAmp = 0;
  private shakeAge = 0;
  public shakeX = 0;
  public shakeY = 0;
  public radialOrigin: [number, number] = [640, 360];
  public radialStrength = 0;
  public screenFlash = 0;
  public flashCol: [number, number, number] = [1, 0.94, 0.78];
  public heroDuck = 0;
  public reducedMotion = false;
  public turbo = false;
  public actionFrame: MotionFrame | null = null;

  public sky(zoom: number, offsetX: number, offsetY: number) {
    if (this.turbo || this.reducedMotion) return;
    const x = offsetX + this.shakeX, y = offsetY + this.shakeY;
    return this.impacts.sky(zoom, x, y) ?? (this.actionFrame ? castSky(this.actionFrame, zoom, x, y) : undefined);
  }

  /** Map all live emitters to the resized board without advancing their clocks.
   * Rebound endpoints are live unit references and move with those units. */
  public reflow(p: ArenaProjection, width: number, height: number): void {
    const { point, scale } = p;
    this.impacts.reflow(p, width, height);
    const move = (p: Point) => {
      Object.assign(p, point(p.x, p.y));
    };
    for (const list of [this.particles, this.rings, this.lights, this.flames,
      this.slashes, this.clips, this.shockwaves]) list.forEach(move);
    for (const tm of this.treasureManifests) tm.reflow(p, width, height);
    for (const tablet of this.tablets) tablet.reflow(p,width,height);
    for (const p of this.rings) { p.r0 *= scale; p.r1 *= scale; }
    for (const p of [...this.lights, ...this.flames]) p.r *= scale;
    for (const p of [...this.slashes, ...this.clips]) { p.w *= scale; p.h *= scale; }
    for (const p of [...this.beams, ...this.props]) {
      const start = point(p.x0, p.y0), end = point(p.x1, p.y1);
      p.x0 = start.x;
      p.y0 = start.y;
      p.x1 = end.x;
      p.y1 = end.y;
    }
    for (const p of this.props) {
      p.turnover?.targets.forEach(move);
      p.w0 *= scale; p.h0 *= scale; p.w1 *= scale; p.h1 *= scale;
      p.arcH *= scale;
      if (p.orbitCenter) {
        move(p.orbitCenter);
        p.orbitCenter.rx *= scale;
        p.orbitCenter.ry *= scale;
      }
    }
    const focus = point(...this.radialOrigin);
    this.radialOrigin = [focus.x, focus.y];
  }

  public clear(): void {
    this.impacts.clear();
    this.particles.length = 0;
    this.rings.length = 0;
    this.beams.length = 0;
    this.slashes.length = 0;
    this.lights.length = 0;
    this.flames.length = 0;
    this.clips.length = 0;
    this.props.length = 0;
    this.treasureManifests.length = 0;
    this.tablets.length=0;
    this.deployment.fill(1);
    this.rebound = null;
    this.shockwaves.length = 0;
    this.shakeAmp = 0;
    this.shakeAge = 0;
    this.shakeX = this.shakeY = 0;
    this.actionFrame = null;
    this.turbo = false;
    this.radialStrength = 0;
    this.screenFlash = 0;
    this.heroDuck = 0;
  }

  public addShake(amp: number): void {
    if (this.reducedMotion || this.turbo) return;
    if (amp > this.shakeAmp) {
      this.shakeAge = 0;
      this.shakeAmp = Math.min(15, amp);
    }
  }

  public addFlash(strength: number, col: [number, number, number]): void {
    if (this.reducedMotion || this.turbo) return;
    this.screenFlash = Math.min(0.21, Math.max(this.screenFlash, strength));
    this.flashCol = col;
  }

  public addShockwave(x: number, y: number, strength = 0.85): void {
    if (this.reducedMotion || this.turbo) return;
    if (this.shockwaves.length >= 4) this.shockwaves.shift();
    this.shockwaves.push({ x, y, t: 0.01, strength });
  }

  public addRadialBlur(x: number, y: number, strength = 0.6): void {
    if (this.reducedMotion || this.turbo) return;
    this.radialOrigin = [x, y];
    this.radialStrength = Math.max(this.radialStrength, strength);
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
    const cap = this.reducedMotion || this.turbo || this.particles.length > MAX_PARTICLES - 40 ? Math.ceil(count * 0.35) : count;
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

  public playTreasureManifest(rel: RelicCast): void {
    this.heroDuck = .85;
    this.treasureManifests.push(rel);
    const { color, x, y, size, cast } = rel;
    const rich = cast.tier === 'supreme' || cast.tier === 'chaos';
    this.spawnRing(x, y, size * .34, size * .93, [...color, .91], rel.contact, 5, true, true);
    this.spawnLight(x, y, size * 1.24, [...color, .66], rel.contact + .07);
    this.spawnSparks(x, y, rich ? 18 : 10, [...color, .88], size * 1.44,
      size * .044, .59, 26, rich ? 'star' : 'shard', true);
  }

  public playScroll(kind:'art'|'array'|'guardian',id:string,targets:Point[],width:number,height:number) {
    const cast=new ScrollCast(kind,id,targets,width,height,this.reducedMotion||this.turbo);
    this.tablets.push(cast);
    return cast.contact;
  }

  public playArray(field: FormationField, width: number, height: number, broken: boolean): void {
    this.deployment[Number(field.isEnemy)] = broken ? 1 : 0;
    if(!broken && field.scrollId) this.playScroll('array',field.scrollId,[{x:field.anchorX,y:field.anchorY}],width,height);
    unfoldFormation(this, field, width, height, broken);
  }

  public playGuardianFlip(cx: number, cy: number, guardian: Pick<ActiveGuardianState, 'trigger' | 'scrollId'>,
    targets: Point[], scale = 1): void {
    const { trigger, scrollId } = guardian;
    const rescue = trigger === 'on_fatal_hit' || trigger === 'on_enemy_debuff';
    const color: RGB = trigger === 'on_enemy_debuff' ? [0.37, 0.96, 1] : rescue ? [0.45, 1, 0.73] :
      trigger === 'on_enemy_ult' ? [0.68, 0.62, 1] : trigger === 'on_backline_hit' ? [1, 0.42, 0.32] : [1, 0.84, 0.39];
    this.addShake(rescue ? 3 : 6);
    this.addShockwave(cx, cy, rescue ? 0.35 : 0.58);
    this.spawnProp({
      propId: 'prop_guardian_seal',
      x0: cx,
      y0: cy + 20 * scale,
      x1: cx,
      y1: cy - 16 * scale,
      arcH: 0,
      w0: 42 * scale,
      h0: 42 * scale,
      w1: 121 * scale,
      h1: 121 * scale,
      rot0: -0.3,
      rotSpeed: 0.6,
      turnover: { face: 'prop_scroll_' + scrollId, targets, color, rescue, revealed: false },
      delay: 0,
      life: 0.95,
      tint: [1, 1, 1, 1],
      easeOut: true,
    });
    this.spawnRing(cx, cy, 18, 113 * scale, [...color, 0.91], 0.65, 6, true, true);
    this.spawnSparks(cx, cy, 14, [...color, 0.95], 169 * scale, 7, 0.55, 40, 'star', true);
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

  public playDeathShatter(x: number, y: number): void {
    this.addShake(7);
    this.spawnSlash(x, y, 130, 56, 0.25, [0.08, 0.06, 0.14, 0.85], 5, 0.55, false);
    this.spawnSparks(x, y, 26, [0.95, 0.58, 0.32, 0.95], 210, 10, 0.72, 120, 'shard', true);
    this.spawnRing(x, y, 18, 96, [1.0, 0.68, 0.36, 0.82], 0.52, 5, false, true);
  }

  /** Older isolated FX stress probes submit a synthetic impact outside an arena turn. */
  public playSignatureVfx(
    vfx: SignatureVfxId, origin: Point, targets: Point[],
    tier: 'basic' | 'ultimate' | 'exclusive' | 'treasure' | boolean, propId?: string,
  ): void {
    const kind = tier === 'basic' || tier === false ? 'basic' : tier === 'exclusive' ? 'exclusive' : 'ultimate';
    const def = Object.values(DEITIES).find(d => (kind === 'exclusive' ? d.exclusive.skill : d[kind]).vfx === vfx);
    const a = new SkillTrack({
      type: 'cast', deityId: def?.id ?? '', casterUid: '', targetUids: [],
      vfx, propId, skillName: '', skillKind: kind,
    }, [], false);
    a.advance(a.contactAt);
    for (const dest of targets.length ? targets : [origin]) {
      playImpact(this, a.sample(origin, dest, 1280, 720, this.reducedMotion));
    }
  }

  public update(dt: number): void {
    if (this.turbo || this.reducedMotion) this.impacts.clear();
    else this.impacts.update(dt);
    if (this.rebound) this.rebound.age += dt;
    if (this.turbo || this.reducedMotion) {
      this.shakeAmp = this.shakeX = this.shakeY = 0;
      this.screenFlash = this.radialStrength = 0;
      this.shockwaves.length = 0;
    }
    for (let i = 0; i < 2; i++) {
      if (this.deployment[i] < 1) this.deployment[i] = Math.min(1, this.deployment[i] + dt / (this.turbo ? 0.25 : 0.57));
    }
    for(let i=this.tablets.length-1;i>=0;i--){
      const item=this.tablets[i];
      item.t+=dt;
      if(item.t>=item.end)this.tablets.splice(i,1);
    }
    this.heroDuck = Math.max(0, this.heroDuck - dt * 1.9);
    this.radialStrength = Math.max(0, this.radialStrength - dt * 2.3);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 2.6);

    if (this.shakeAmp > 0.05) {
      // Damped camera kick, with the same frequency at 30 Hz and 240 Hz.
      const t = this.shakeAge += dt;
      this.shakeAmp *= Math.exp(-9.4 * dt);
      this.shakeX = this.shakeAmp * 0.74 * Math.sin(t * 78) * Math.cos(t * 24);
      this.shakeY = this.shakeAmp * (0.84 * Math.sin(t * 56) + 0.12 * Math.sin(t * 113));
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

    for (let i = this.props.length - 1; i >= 0; i--) {
      const pr = this.props[i];
      if (pr.delay > 0) {
        pr.delay -= dt;
        continue;
      }
      pr.t += dt;
      const flip = pr.turnover;
      if (flip && !flip.revealed && (pr.t >= pr.life * 0.24 || this.reducedMotion || this.turbo)) {
        flip.revealed = true;
        const { targets, color, rescue } = flip;
        for (const target of targets) {
          if(this.reducedMotion || this.turbo)this.spawnBeam(pr.x1,pr.y1,target.x,target.y,targets.length>1?14:26,
            [...color,targets.length>1?.47:.684],.274,rescue?22:13,true);
          this.spawnRing(target.x, target.y, 9, pr.w1 * 0.68, [...color, 0.85], 0.5, 5, false, true, rescue ? 1.23 : 0.63);
        }
      }
      if (pr.t >= pr.life) {
        this.props.splice(i, 1);
      }
    }

    for (let i = this.treasureManifests.length - 1; i >= 0; i--) {
      const tm = this.treasureManifests[i];
      const before = tm.t;
      tm.t += dt;
      if (before < tm.contact && tm.t >= tm.contact) {
        if (tm.cast.tier === 'supreme' || tm.cast.tier === 'chaos') {
          this.addShockwave(tm.x, tm.y, tm.cast.tier === 'chaos' ? 0.83 : 0.62);
          this.addShake(tm.cast.tier === 'chaos' ? 9 : 6);
        }
      }
      if (tm.done) this.treasureManifests.splice(i, 1);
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

  public submitGroundLayer(engine: GlEngine, time: number, activeArrays: FormationField[]): void {
    if (this.actionFrame && !this.turbo) paintHeaven(engine,this.actionFrame);
    if (this.actionFrame && !this.turbo) cardScenery(engine,this.actionFrame);
    engine.beginFxBatch();
    if (activeArrays.length) {
      drawFormations(engine, activeArrays, this.deployment, time, this.reducedMotion, !!this.actionFrame?.action.strong);
    }

    if (this.actionFrame && !this.turbo && !hasVision(this.actionFrame) && !hasTechnique(this.actionFrame))
      paintOmen(engine,this.actionFrame);
    this.impacts.ground(engine);
    for (const tm of this.treasureManifests) tm.ground(engine, this.turbo || this.reducedMotion);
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
    const replies: PropDrawItem[] = [];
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
      const turn = pr.turnover && !this.reducedMotion && !this.turbo
        ? Math.max(0.06, Math.abs(Math.cos(Math.PI * Math.min(1, rawK / 0.48)))) : 1;
      const w = (pr.w0 + (pr.w1 - pr.w0) * k) * turn;
      const h = pr.h0 + (pr.h1 - pr.h0) * k;
      const fadeIn = Math.min(1, rawK * 5.0);
      const fadeOut = rawK > 0.72 ? 1 - (rawK - 0.72) / 0.28 : 1;
      const alpha = pr.tint[3] * fadeIn * fadeOut;
      (pr.turnover?replies:propDraws).push({
        propId: pr.turnover?.revealed && engine.propFrames[pr.turnover.face] ? pr.turnover.face : pr.propId,
        x,
        y,
        w,
        h,
        rot: pr.rot0 + pr.t * pr.rotSpeed,
        tint: [pr.tint[0], pr.tint[1], pr.tint[2], alpha],
        flash: !this.reducedMotion && !this.turbo && rawK < 0.14 ? (1 - rawK / 0.14) * 0.65 : 0,
        additive: pr.additive,
        flipX: pr.flipX,
      });
    }
    if (propDraws.length > 0) engine.drawProps(propDraws);
    if (this.actionFrame) {
      // Weapon shaders follow the same stopped clock as the physical pose.
      const clock = this.actionFrame.action.time * (this.reducedMotion ? 0.28 : 1);
      const f=this.actionFrame;
      const actor=!this.turbo&&martialActor(f);
      const archer=actor&&actor[1]==='bow';
      if (!this.turbo&&!archer&&hasVision(f)&&(!actor||!f.action.index)) drawApparition(engine,f,actor?martialPose(f,.257):undefined);
      const handoff = actor && !archer && hasVision(f) ? smooth((invocation(f).release-.526)/.105) : 1;
      if (!this.turbo && !f.reduced) drawStrikeArt(engine,f,handoff);
      if (actor) drawMartial(engine,f,handoff*smooth(f.windup*1.72)*f.fade);
      else if (!this.turbo && hasTechnique(f)) drawCardSkill(engine,f);
      else if (this.turbo || !hasVision(f) || !(f.action.support?drawGrace(engine,f):drawMystery(engine,f)))
        drawAction(engine,clock,f,this.turbo);
    }

    for (const tm of this.treasureManifests) tm.body(engine, this.turbo || this.reducedMotion);
    for (const tablet of this.tablets) tablet.draw(engine,this.turbo || this.reducedMotion);
    if(replies.length){
      if(!this.turbo && !this.reducedMotion){
        for(const pr of this.props){
          if(pr.turnover?.revealed)drawIntercession(engine,pr.turnover.face,pr.turnover.targets,
            {x:pr.x1,y:pr.y1},pr.h1,pr.t/pr.life);
        }
      }
      engine.drawProps(replies);
    }

    // 4. Instanced Hard-Pixel VFX Batch (Rings, Beams, Ink Slashes, Blade Arcs, Flames, Shards, Stars)
    engine.beginFxBatch();
    if (this.actionFrame && !this.turbo && !hasVision(this.actionFrame) && !hasTechnique(this.actionFrame)) {
      drawChargedEdge(engine, this.actionFrame);
    }
    this.impacts.overlay(engine);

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

    if (this.rebound) {
      const { source, target, age, duration } = this.rebound;
      const t = Math.min(1, age / duration);
      const dx = (target.x - source.x) * t;
      const dy = (target.y - source.y) * t;
      engine.pushFxQuad(source.x + dx * 0.5, source.y + dy * 0.5, Math.hypot(dx, dy), 19,
        [0.46, 0.85, 1, 0.81], Math.atan2(dy, dx), 3, 1.2, 12.6, true);
      engine.pushFxQuad(source.x + dx, source.y + dy, 29, 25, [0.84, 1, 1, 0.91], 0, 0, 0, 2, true);
    }

    for (const f of this.flames) {
      const k = f.t / f.life;
      const rad = f.r * (0.45 + 0.65 * (1 - Math.pow(1 - Math.min(1, k * 2), 3)));
      const fade = 1 - Math.max(0, (k - 0.5) / 0.5);
      engine.pushFxQuad(f.x, f.y, rad * 2 + 10, rad * 2 + 10, [f.color[0], f.color[1], f.color[2], f.color[3] * fade], 0, 4, f.seed, k, true);
    }

    for (const tm of this.treasureManifests) tm.overlay(engine, this.turbo || this.reducedMotion);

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
