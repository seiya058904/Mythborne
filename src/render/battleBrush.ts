import { clamp, lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { DEITIES } from '../data/deities';
import type { PathType } from '../types';
import type { GlEngine, PropDrawItem } from './glEngine';

export const IVORY: RGB = [1, 0.93, 0.65];
export const GOLD: RGB = [1, 0.68, 0.19];
export const RED: RGB = [0.96, 0.19, 0.08];
export const INK: RGB = [0.085, 0.038, 0.091];
export const WHITE: RGB = [1, 1, 1];
export const TAU = Math.PI * 2;
export const add = (p: Point, dx: number, dy: number): Point => ({ x: p.x + dx, y: p.y + dy });
export const extend = (p: Point, angle: number, distance: number) => add(p, Math.cos(angle) * distance, Math.sin(angle) * distance);
export const bearing = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
export const span = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
export const branchFlight = (i:number) => .29+.034*Math.min(i,3);

// Hand off from the large invocation to individual, legible projectiles
// in the space between the ranks. Do not move the camera's real target.
export function forkFrame(f:MotionFrame):MotionFrame {
  const route=f.action.route;
  if(!f.action.volley || !['drops','seals','gust','shards'].includes(route))return f;
  const wide=f.arena?.split??f.width>f.height;
  const front=(team:'enemy'|'player',slot:number)=>f.arena!.coordinates(team,slot).y;
  const target={
    x:f.width*(wide?.5+(f.home.x<f.width/2?.052:-.052):.5),
    y:wide||!f.arena?f.height*.446:(front('enemy',4)+front('player',1))*.5,
  };
  return {...f,target,sweepTarget:target,launch:clamp(f.launch*1.79)};
}

/** A weapon is a rigid body. Pivot-to-head distance fixes both sprite scale and centre. */
export interface WeaponPose {
  pivot: Point;
  center: Point;
  tip: Point;
  angle: number;
  width: number;
}

export function weapon(pivot: Point, angle: number, length: number, grip = 0.18, edge = 0.97): WeaponPose {
  const width = length / (edge - grip);
  return { pivot, center: extend(pivot, angle, width * (0.5 - grip)), tip: extend(pivot, angle, length), angle, width };
}

type Aureole = Parameters<GlEngine['drawAureole']>[0];
export const PATH_CREST: Record<PathType, Aureole> = {
  martial: 'dragon', immortal: 'sky', mystic: 'lotus',
};

/** Shared weapons stay in their owner's form, e.g. Baize borrows the
 * celestial eye without borrowing Erlang's ascended artwork. */
export function battlePropId(owner: string, awakened: boolean, prop: string, atlas: GlEngine['propFrames']): string {
  if (!awakened || !['sun_wukong','nezha','yang_jian','pangu','tongtian','yuanshi'].includes(owner)) return prop;
  const variant = prop + '_awakened';
  return atlas[variant] ? variant : prop;
}

/** A hand-painted ring follows the weapon source. Its light withdraws
 * ahead of the action so that gold numbers never compete with gold trim. */
export function drawCrest(gl: GlEngine, kind: Aureole, center: Point, size: number,
  opacity: number, travel: number, highest: boolean): void {
  if (opacity <= .014 || size < 26) return;
  const angle = kind === 'dragon' ? -.12 + travel * .35 : kind === 'lotus' ? -.24 - travel * .39 : travel * .26;
  gl.drawAureole(kind, center.x, center.y, size, angle, opacity, false, true);
  if (highest) {
    const shine = 1 - Math.abs(travel - .5) * 1.76;
    gl.drawAureole(kind, center.x, center.y, size, angle, opacity * (.092 + .21 * shine), true, true);
  }
}

/** Transient strokes render underneath the sharp atlas sprites, in world coordinates. */
export class Brush {
  readonly sprites: PropDrawItem[] = [];
  constructor(readonly gl: GlEngine, readonly frame: MotionFrame, readonly quiet = false) {}

  sprite(id: string, p: Point, width: number, rot = 0, alpha = 1, additive = false, flipX = false, color: RGB = WHITE, flash = 0): void {
    if (alpha < 0.008 || width < 1) return;
    const action = this.frame.action;
    id = battlePropId(action.cast.deityId, action.awakened, id, this.gl.propFrames);
    const atlas = this.gl.propFrames[id];
    if (!atlas) return;
    this.sprites.push({
      propId: id, ...p, w: width, h: width * atlas.h / atlas.w, rot,
      mount: action.cast.deityId==='enemy_fire_demon' && id==='prop_sword_zhuxian' ? 'prop_ember_saber' :
        action.cast.deityId==='enemy_sky_guard' && id==='prop_dragon_lance' ? 'prop_cloud_halberd' : undefined,
      tint: [...color, clamp(alpha)], additive, flipX, flash,
    });
  }

  /** Backlight is cut out of the same transparent sprite, displaced
   * towards the light. The dark keyline separates it from the face. */
  figure(id: string, p: Point, width: number, rot: number, alpha: number, flipX: boolean, color = WHITE): void {
    if (!this.quiet && !this.frame.reduced && width > 50) {
      const rim = Math.max(1.2, width * .011);
      const dir = flipX ? 1 : -1;
      this.sprite(id, p, width + rim * 2.92, rot, alpha * .89, false, flipX, INK);
      this.sprite(id, add(p, dir * rim * .668, -rim * .931), width + rim * .95, rot, alpha * .93,
        false, flipX, IVORY, .781);
    }
    this.sprite(id, p, width, rot, alpha, false, flipX, color);
  }

  quad(p: Point, w: number, h: number, color: RGB, alpha: number, rot: number, mode: number, style: number, additive = true): void {
    if (alpha < 0.007 || w <= 0 || h <= 0) return;
    this.gl.pushFxQuad(p.x, p.y, w, h, [...color, clamp(alpha)], rot, mode, 1.7, style, additive);
  }

  beam(a: Point, b: Point, color: RGB, alpha: number, width: number, style = 13, additive = true): void {
    this.quad(lerpPoint(a, b, 0.5), span(a, b), width, color, alpha, bearing(a, b), 3, style, additive);
  }

  star(p: Point, size: number, color: RGB, alpha: number, angle = 0.1): void {
    this.quad(p, size * 1.238, size * 1.142, color, alpha, angle, 37, 0);
  }

  wisp(a: Point, b: Point, color: RGB, alpha: number, width: number): void {
    this.quad(lerpPoint(a, b, .5), span(a, b), width, color, alpha, bearing(a, b), 38, 0);
  }

  /** A tapered lacquer stroke through the sampled flight. Encode the normal
   * displacement in local quad units so the bend survives camera zoom. */
  ribbon(start: Point, through: Point, end: Point, width: number, color: RGB, alpha: number): void {
    if (this.frame.reduced || this.quiet || alpha < .02) return;
    const dx = end.x - start.x, dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    if (length < 5) return;
    const u = clamp(((through.x - start.x) * dx + (through.y - start.y) * dy) / (length * length));
    const normal = ((through.y - start.y) * dx - (through.x - start.x) * dy) / length;
    const bend = Math.min(.62 * length, Math.max(-.62 * length, normal / Math.max(.45, 4 * u * (1 - u))));
    const radius = Math.min(width * .5, length * .18);
    const extent = Math.abs(bend) + radius * 1.42;
    this.gl.pushFxQuad((start.x + end.x) * .5, (start.y + end.y) * .5, length, extent * 2,
      [...color, clamp(alpha)], Math.atan2(dy, dx), 45, bend / extent, radius / extent, false);
  }

  crest(p: Point, diameter: number, color: RGB, alpha: number, aspect = 1): void {
    const { action, windup, launch, reduced, height, width } = this.frame;
    const { grade, stars, time } = action;
    if (alpha <= .02) return;
    const painted = !this.quiet && !reduced && stars >= 3 && action.strong;
    if (painted) {
      const hero = DEITIES[action.cast.deityId];
      const kind = hero.id === 'nezha' ? 'lotus' :
        hero.element === 'water' ? 'tide' : PATH_CREST[hero.path];
      const full = stars === 5;
      const linger = action.index ? .105 : 1 - .895 * smooth((launch - .06) * 1.58);
      const ceiling = height * (width > height ? .681 : .49);
      const size = Math.min(width * .688, ceiling, diameter * (aspect < .8 ? .88 : 1.06)) *
        (.81 + .19 * windup) * (full ? 1.069 : 1);
      const center = aspect < .8 ? add(p, 0, -size * .206) : p;
      drawCrest(this.gl, kind, center, size, clamp(alpha * (full ? .926 : .69) * linger),
        clamp((time - action.windupAt) / (action.firstContact - action.windupAt)), full);
    }
    if (!grade) return;
    this.gl.pushFxQuad(p.x, p.y, diameter, diameter * aspect, [...color, clamp(alpha * (painted ? .38 : 1))],
      0, 14, this.frame.reduced ? 0 : time, grade, true);
  }

  lightning(a: Point, b: Point, color: RGB, alpha: number, width: number, force = 1): void {
    const l = span(a, b);
    if (l < .01 || alpha < .01) return;
    this.gl.pushFxQuad((a.x + b.x) / 2, (a.y + b.y) / 2, l + Math.min(7, .25 * l), width,
      [...color, clamp(alpha)], bearing(a, b), 15, this.frame.reduced || this.quiet ? 0 : this.frame.action.time, force, false);
  }

  /** Both directions terminate at the physical tip. */
  arc(pivot: Point, radius: number, angle: number, swept: number,
    color: RGB, alpha: number, width: number, additive = true): void {
    if (radius < 7 || Math.abs(swept) < 0.035 || alpha < 0.02) return;
    const size = radius * 2.24;
    this.gl.pushFxQuad(pivot.x, pivot.y, size, size, [...color, clamp(alpha)], angle, 9, swept, width, additive);
  }
}

export const GEMS: RGB[] = [[1, 0.32, 0.28], GOLD, [0.31, 1, 0.65], [0.38, 0.75, 1], [0.79, 0.47, 1]];
