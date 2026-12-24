import { clamp, lerpPoint, type MotionFrame, type Point, type RGB } from './battleMotion';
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

/** Transient strokes render underneath the sharp atlas sprites, in world coordinates. */
export class Brush {
  readonly sprites: PropDrawItem[] = [];
  constructor(readonly gl: GlEngine, readonly frame: MotionFrame) {}

  sprite(id: string, p: Point, width: number, rot = 0, alpha = 1, additive = false, flipX = false, color: RGB = WHITE): void {
    if (alpha < 0.008 || width < 1) return;
    const atlas = this.gl.propFrames[id];
    if (!atlas) return;
    this.sprites.push({
      propId: id, ...p, w: width, h: width * atlas.h / atlas.w, rot,
      tint: [...color, clamp(alpha)], additive, flipX,
    });
  }

  quad(p: Point, w: number, h: number, color: RGB, alpha: number, rot: number, mode: number, style: number, additive = true): void {
    if (alpha < 0.007 || w <= 0 || h <= 0) return;
    this.gl.pushFxQuad(p.x, p.y, w, h, [...color, clamp(alpha)], rot, mode, 1.7, style, additive);
  }

  beam(a: Point, b: Point, color: RGB, alpha: number, width: number, style = 13, additive = true): void {
    this.quad(lerpPoint(a, b, 0.5), span(a, b), width, color, alpha, bearing(a, b), 3, style, additive);
  }

  star(p: Point, size: number, color: RGB, alpha: number, angle = 0.1): void {
    this.quad(p, size * 1.1, size, color, alpha, angle, 0, 2);
  }

  crest(p: Point, diameter: number, color: RGB, alpha: number, aspect = 1): void {
    const { grade, time } = this.frame.action;
    if (!grade || alpha <= .02) return;
    this.gl.pushFxQuad(p.x, p.y, diameter, diameter * aspect, [...color, clamp(alpha)],
      0, 14, this.frame.reduced ? 0 : time, grade, true);
  }

  lightning(a: Point, b: Point, color: RGB, alpha: number, width: number, force = 1): void {
    const l = span(a, b);
    if (l < .01 || alpha < .01) return;
    this.gl.pushFxQuad((a.x + b.x) / 2, (a.y + b.y) / 2, l + Math.min(7, .25 * l), width,
      [...color, clamp(alpha)], bearing(a, b), 15, this.frame.action.time, force, false);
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
