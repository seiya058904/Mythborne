import { clamp, lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import type { GlEngine, PropDrawItem } from './glEngine';
import type { FxSystem } from './fxSystem';

const IVORY: RGB = [1, 0.93, 0.65];
const GOLD: RGB = [1, 0.68, 0.19];
const RED: RGB = [0.96, 0.19, 0.08];
const INK: RGB = [0.085, 0.038, 0.091];
const WHITE: RGB = [1, 1, 1];
const TAU = Math.PI * 2;
const add = (p: Point, dx: number, dy: number): Point => ({ x: p.x + dx, y: p.y + dy });
const extend = (p: Point, angle: number, distance: number) => add(p, Math.cos(angle) * distance, Math.sin(angle) * distance);
const bearing = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
const span = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** Transient strokes render underneath the sharp atlas sprites, in world coordinates. */
class Brush {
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
}

/** A weapon is a rigid body. Pivot-to-head distance fixes both sprite scale and centre. */
interface WeaponPose {
  center: Point;
  tip: Point;
  angle: number;
  width: number;
}

function weapon(pivot: Point, angle: number, length: number, grip = 0.18, edge = 0.97): WeaponPose {
  const width = length / (edge - grip);
  return { center: extend(pivot, angle, width * (0.5 - grip)), tip: extend(pivot, angle, length), angle, width };
}

/** Registered against the fist at (69, 50) in the 96 × 112 avatar. */
export function cudgelPose(f: MotionFrame, k: number) {
  const { action: a, sweepTarget: target, side, scale, reduced, width, height } = f;
  const turn = a.index > 0 ? Math.sin(k * Math.PI) : 1 - k;
  const final = a.last && a.index > 0;
  const rise = reduced ? 0.28 : 1;
  const backswing = a.index % 2 && !final;
  const force = a.index ? (k < 0.46 ? smooth(k / 0.46) : 1 - Math.pow((k - 0.46) / 0.54, 2.55)) : 1 - k ** 2.65;
  const arc = (backswing ? -0.98 : final ? 1.82 : 1.48) * force * rise;
  const anticipation = f.windup * turn;
  const punch = (1 - force) * rise;
  const available = side > 0 ? target.x : width - target.x;
  const avatarWidth = Math.min(width * 0.35, scale * (193 + 33 * f.windup + 13 * punch)) * (1 - 0.12 * f.recover);
  const distance = Math.max(28, Math.min(scale * (224 + 22 * anticipation + (final ? 35 * turn : 0)),
    available - width * 0.089 - avatarWidth * 0.7));
  const mobile = width < 670;
  const y = Math.min(height * 0.6, Math.max(height * (mobile ? 0.241 : 0.305),
    target.y - ((mobile ? 132 : 28) - 54 * anticipation) * scale * rise));
  const pivot = add(target, -side * distance, y - target.y + Math.sin(k * Math.PI) * 10 * scale);
  const roll = side * mix(-0.14, 0.11, punch);
  const fistX = side * avatarWidth * 21 / 96;
  const fistY = -avatarWidth * 6 / 96;
  const avatar = add(pivot, -fistX * Math.cos(roll) + fistY * Math.sin(roll), -fistX * Math.sin(roll) - fistY * Math.cos(roll));
  const angle = bearing(pivot, target) - side * arc;
  // Foreshorten the raised end when it would leave the frame, especially on narrow screens.
  const ceiling = Math.min(target.y - 22, pivot.y - 8, Math.max(mobile ? 89 : 62, height * 0.128));
  const maxLength = (pivot.y - ceiling) / Math.max(0.01, -Math.sin(angle));
  const length = Math.min(maxLength, span(pivot, target) * (0.18 + 0.82 * f.windup) * (1 - f.recover * 0.42));
  // Keep the rear cap clear of the monkey's eyes as he leans into the blow.
  const rod = weapon(pivot, angle, length, 12 / 96, 95 / 96);
  return { ...rod, pivot, avatar, avatarWidth, roll };
}

function avatarStroke(b: Brush): void {
  const f = b.frame;
  const { action, launch, windup, fade, side, reduced } = f;
  const rod = cudgelPose(f, launch);
  const { avatar, avatarWidth: w, roll, pivot } = rod;
  const aura = add(avatar, -side * w * 0.065, -w * 0.13);
  const alpha = windup * fade;
  const ex = action.cast.skillKind === 'exclusive';

  if (launch < 0.42) b.beam(f.actor, pivot, GOLD, 0.72 * alpha * (1 - launch * 2.3), 54, 24);
  b.quad(aura, w * 1.9, w * 1.4, RED, 0.6 * alpha, 0, 1, 6);
  b.quad(avatar, w * 2.48, w * 0.78, [0.46, 0.055, 0.047], 0.89 * alpha, -side * 0.14, 5, 1.1, false);
  b.quad(aura, w * 1.07, w * 1.07, GOLD, 0.55 * alpha, action.time * 0.32, 7, -1);
  b.quad(aura, w * 1.25, w * 1.25, GOLD, 0.31 * alpha, 0, 2, 3.5);
  if (ex && !reduced) {
    for (const sign of [-1, 1]) {
      const clone = add(avatar, -side * w * (0.36 + Math.sin(launch * Math.PI) * 0.15), sign * w * 0.24);
      b.sprite('prop_wukong_avatar', clone, w * 0.76, roll * sign, alpha * 0.44, true, side < 0, [1, 0.58, 0.21]);
    }
  }
  b.sprite('prop_wukong_avatar', avatar, w, roll, alpha, false, side < 0);
  if (!reduced && launch > 0.12 && fade > 0) {
    let previous = rod.tip;
    for (let i = 1; i <= 7; i++) {
      const k = launch - i * 0.035;
      if (k <= 0) break;
      const past = cudgelPose(f, k);
      const opacity = alpha * (1 - i / 8);
      if (i % 2 === 0) b.sprite('prop_jingu_bang', past.center, past.width, past.angle, 0.33 * opacity, true, false, GOLD);
      b.beam(previous, past.tip, i < 4 ? IVORY : GOLD, opacity * 0.77, 14, 12);
      b.star(past.tip, 11, GOLD, opacity);
      previous = past.tip;
    }
  }
  b.beam(pivot, rod.tip, GOLD, 0.52 * alpha, 56, 18);
  b.sprite('prop_jingu_bang', rod.center, rod.width, rod.angle, alpha);
  b.sprite('prop_wukong_grip', avatar, w, roll, alpha, false, side < 0);
  b.star(pivot, w * 0.18, IVORY, 0.84 * alpha);
  b.star(rod.tip, w * (0.13 + launch * 0.11), IVORY, alpha, 0.22);
}

export function meleePose(f: MotionFrame, k: number): WeaponPose {
  const { action: a, actor, sweepTarget: target, side, scale } = f;
  const { delivery, prop } = a.technique;
  const thrust = delivery === 'thrust';
  const heavy = delivery === 'cleave';
  const base = bearing(actor, target);
  const arc = thrust ? 0.18 : (heavy ? 1.76 : 1.4);
  const swing = (a.index === 0 ? 1 - k ** 2.3 : Math.sin(k * Math.PI)) * arc * (f.reduced ? 0.26 : 1);
  let pivot = extend(actor, base - side * 0.6, 12 * scale);
  if (a.strong && heavy) {
    // Anchor the long handle at the advancing actor, even in the windup.
    const reverse = Math.max(0, Math.min(36 * scale, 140 * scale - span(actor, target)));
    pivot = extend(actor, base + Math.PI, reverse);
  }
  if (f.reduced && span(pivot, target) > 136 * scale) pivot = extend(target, base + Math.PI, 136 * scale);
  const draw = a.index ? 1 - Math.sin(k * Math.PI) * 0.13 : k ** 2.25;
  const reach = mix((thrust ? 58 : heavy && a.strong ? 130 : 77) * scale, span(pivot, target), draw);
  const angle = bearing(pivot, target) - side * swing;
  const length = reach * (1 - f.recover * 0.48);
  const point = prop === 'prop_jingu_bang' ? 95 : prop === 'prop_fire_spear' || prop === 'prop_tri_glaive' ? 94 : 93;
  const shape = weapon(pivot, angle, length, 0.1, point / 96);
  // The two axes are drawn diagonally on their canvas, unlike horizontal staves and blades.
  if (heavy) {
    const pangu = prop === 'prop_pangu_axe';
    const edge = pangu ? { x: 42 / 96, y: -5 / 96 } : { x: 35 / 80, y: -9 / 80 };
    const handle = pangu ? { x: 78 / 96, y: -34 / 96 } : { x: 65 / 80, y: -34 / 80 };
    shape.width = length / Math.hypot(handle.x, handle.y);
    shape.angle -= Math.atan2(handle.y, handle.x);
    shape.center = add(shape.tip,
      shape.width * (-edge.x * Math.cos(shape.angle) + edge.y * Math.sin(shape.angle)),
      shape.width * (-edge.x * Math.sin(shape.angle) - edge.y * Math.cos(shape.angle)));
  }
  return shape;
}

/** Keep the mount behind Feihu until the final rush and place the near horn
 * on the victim at contact. The hoof beat and shoulder roll stop with the hit. */
function chargeMount(b: Brush, alpha: number): void {
  const { action: a, actor, sweepTarget, scale, launch, side, width, reduced, windup } = b.frame;
  const w = scale * (145 + 21 * windup);
  const beat = reduced ? 0 : Math.sin(launch * Math.PI);
  const roll = side * (0.085 - 0.24 * beat + (reduced ? 0 : 0.05 * Math.sin(launch * Math.PI * 3)));
  const c = Math.cos(roll), s = Math.sin(roll);
  const start = add(actor, -side * w * 0.088, w * 0.055);
  const horn = a.index ? sweepTarget : lerpPoint(start, sweepTarget, launch ** 2.1);
  const tip = add(horn, 0, -beat * 13 * scale);
  const size = Math.max(22, Math.min(w, (side < 0 ? width - tip.x : tip.x) - 13));
  const center = add(tip, (-side * 61 * c - 17 * s) * size / 128, (-side * 61 * s + 17 * c) * size / 128);
  const ground = add(center, 0, size * 0.34 + beat * 18 * scale);
  b.quad(ground, size * 1.27, size * 0.2, INK, alpha * 0.87, 0, 1, 2, false);
  for (let i = -2; i <= 2; i++) {
    const end = add(ground, size * (0.08 + i * 0.09), size * i * 0.018);
    const tail = add(end, -side * size * (0.55 + 0.13 * Math.abs(i)), size * (i * 0.04 - 0.06));
    b.beam(tail, end, GEMS[i + 2], 0.8 * alpha, 9 * scale, 12);
  }
  b.sprite('prop_feihu_mount', center, size, roll, alpha, false, side < 0);
  b.star(tip, size * 0.19, IVORY, alpha);
}

function meleeStroke(b: Brush): void {
  const f = b.frame;
  const { actor, action, launch, windup, scale, fade, reduced, side } = f;
  const { prop, color, motif } = action.technique;
  const alpha = smooth(windup * 1.35) * fade;
  const strike = meleePose(f, launch);
  if (action.technique.delivery === 'shield') {
    const shield = lerpPoint(actor, f.sweepTarget, action.index ? 1 : launch ** 2);
    const w = scale * (action.strong ? 101 : 72);
    b.quad(shield, w * 1.4, w * 1.4, GOLD, 0.54 * alpha, action.time, 7, 1);
    b.sprite(prop, shield, w, side * (0.16 - launch * 0.24), alpha);
    return;
  }
  if (motif === 'windfire' || motif === 'silk') {
    for (const sign of [-1, 1]) {
      const wheel = add(actor, sign * 30 * scale, 30 * scale);
      b.sprite('prop_wind_fire_wheel', wheel, (action.strong ? 63 : 37) * scale, sign * action.time * (reduced ? 1.2 : 10), alpha);
      b.quad(wheel, 84 * scale, 73 * scale, color, 0.56 * alpha, 0, 1, 5);
    }
    if (action.strong) {
      b.beam(f.home, strike.tip, RED, 0.85 * alpha, 72 * scale, 26, false);
      if (motif === 'windfire') {
        for (const offset of [-1, 1]) {
          const angle = strike.angle + offset * (0.48 - launch * 0.36);
          const center = extend(strike.center, angle + offset * Math.PI / 2, 26 * scale * (1 - launch * 0.62));
          b.sprite(prop, center, strike.width * 0.9, angle, 0.77 * alpha);
        }
      }
      const ring = add(strike.tip, 0, -15 * (1 - launch));
      b.sprite('prop_universe_ring', ring, (90 - 24 * launch) * scale, action.time * 5, alpha, true);
    }
  } else if (motif === 'mount') {
    chargeMount(b, alpha);
  } else if (motif === 'bronze') {
    b.sprite('prop_xingtian_shield', add(actor, 28 * side * scale, 12), 62 * scale, -side * 0.12, alpha);
  } else if (action.strong && (motif === 'cavalry' || motif === 'vajra')) {
    for (const sign of [-1, 1]) {
      const offset = sign * 25 * scale;
      b.beam(add(f.home, offset * 1.8, 20), add(strike.tip, offset, 0), GOLD, 0.87 * alpha, 18, 13);
      b.quad(add(actor, offset, 32), 79 * scale, 35 * scale, GOLD, 0.76 * alpha, 0, 7, 1);
    }
  } else if (action.strong && (motif === 'river' || motif === 'prayer' || motif === 'fork')) {
    b.beam(f.home, strike.tip, [0.39, 0.74, 1], 0.73 * alpha, 57 * scale, 25);
  } else if (motif === 'bull' || motif === 'ember') {
    b.quad(strike.tip, 59 * scale, 78 * scale, RED, 0.77 * alpha, 0, 4, 0.1);
    b.beam(actor, strike.tip, RED, alpha, 26, 14);
  }
  if (launch > 0.27 && !reduced) {
    for (let i = 1; i <= 3; i++) {
      const tail = meleePose(f, Math.max(0, launch - i * 0.054));
      b.sprite(prop, tail.center, tail.width, tail.angle, (0.31 - 0.07 * i) * alpha, true, false, color);
    }
  }
  b.sprite(prop, strike.center, strike.width, strike.angle, alpha, false, false, motif === 'bull' ? [0.86, 0.55, 0.69] : WHITE);
  b.star(strike.tip, scale * (11 + 18 * launch), IVORY, 0.88 * alpha);
}

/** Start spells beside their card. A straight line through a stacked column hides the missile. */
function shoulder(f: MotionFrame, lift = 19): Point {
  const { actor, width, scale, hand } = f;
  return add(actor, hand * Math.min(87 * scale, width * 0.152), -lift * scale);
}

function path(from: Point, to: Point, k: number, bow: number): Point {
  const angle = bearing(from, to);
  const side = Math.sin(k * Math.PI) * bow;
  return add(lerpPoint(from, to, k), Math.sin(angle) * side, -Math.cos(angle) * side);
}

function stream(b: Brush, from: Point, to: Point, k: number, curve: number, color: RGB, opacity: number): Point {
  const point = path(from, to, k, curve);
  const segments = b.frame.reduced ? 3 : 7;
  let head = point;
  for (let i = 1; i <= segments; i++) {
    const lag = Math.max(0, k - i * 0.076);
    const tail = path(from, to, lag, curve);
    const weight = 1 - i / (segments + 1);
    b.beam(tail, head, color, opacity * weight, 15, 12.7);
    if (i % 2 === 0) b.star(tail, 12 * weight, color, opacity * weight, i);
    head = tail;
    if (!lag) break;
  }
  return point;
}

function orbit(center: Point, angle: number, radius: number, aspect = 1): Point {
  return add(center, Math.cos(angle) * radius, Math.sin(angle) * radius * aspect);
}

const SWORDS = ['prop_sword_zhuxian', 'prop_sword_luxian', 'prop_sword_xianxian', 'prop_sword_juexian'];
const STONES = ['prop_stone_red', 'prop_stone_gold', 'prop_stone_jade', 'prop_stone_azure', 'prop_stone_violet'];
const GEMS: RGB[] = [[1, 0.32, 0.28], GOLD, [0.31, 1, 0.65], [0.38, 0.75, 1], [0.79, 0.47, 1]];

function arrow(b: Brush): void {
  const { action, scale, windup, fade, launch, target, reduced } = b.frame;
  const alpha = windup * fade;
  const shot = action.index ? alpha * smooth(launch * 5) : alpha;
  const start = shoulder(b.frame);
  const unit = (action.strong ? 103 : 76) * scale;
  const angle = bearing(start, lerpPoint(b.frame.sweepTarget, target, smooth(launch * 3)));
  const drawn = windup * (1 - smooth(launch * 4));
  const notch = extend(start, angle, -unit * (0.28 + 0.49 * drawn));
  const tip = stream(b, start, target, launch ** 1.28, 0, GOLD, alpha);
  const arrowHead = extend(tip, angle, (1 - launch) * unit * 0.18);
  const wing = 0.57 * unit;
  for (const sign of [-1, 1]) {
    const end = extend(start, angle + sign * Math.PI / 2, wing);
    b.beam(extend(end, angle, -unit * 0.2), notch, IVORY, alpha * 0.76, 6, 11);
  }
  b.quad(start, unit * 1.6, unit * 1.6, GOLD, alpha * 0.47, 0, 1, 5);
  if (action.strong) {
    const n = action.technique.motif === 'sun' ? 9 : 3;
    for (let i = 0; i < n; i++) {
      const phase = i * TAU / n + action.time * (reduced ? 0.2 : 1.4);
      const sun = orbit(start, phase, unit * (0.86 - 0.21 * launch));
      b.quad(sun, 18 * scale, 18 * scale, GOLD, 0.83 * alpha, 0, 4, 0.05);
      b.star(sun, 12 * scale, IVORY, alpha);
    }
  }
  b.sprite('prop_houyi_bow', start, unit, angle, alpha);
  const length = unit * (0.91 + 0.16 * (1 - drawn));
  b.sprite('prop_sun_arrow', extend(arrowHead, angle, -length * 45 / 96), length, angle, shot);
  b.star(arrowHead, scale * (20 + launch * 14), IVORY, shot);
}

/** Seven arrows converge on a single legal hit. A bow-shaped launch front
 * keeps the arrowheads readable even against a target in the caster's column. */
function sevenArrows(b: Brush, center: Point, alpha: number): void {
  const { target, width, scale, windup, launch, reduced, hand } = b.frame;
  const size = 112 * scale;
  const radius = Math.min(width * 0.205, size * 1.05) * (0.54 + 0.46 * windup);
  const aim = bearing(center, target);
  b.quad(center, size * 1.8, size * 1.8, RED, 0.58 * alpha, 0, 7, 1);
  b.sprite('prop_seven_scroll', center, size * 1.29, -hand * 0.08, alpha);
  const k = launch ** 1.48;
  const arrows = alpha * smooth(windup * 2 - 0.72);
  for (let i = -3; i <= 3; i++) {
    const initial = extend(center, aim + 0.41 * i, radius);
    const start = { ...initial, x: Math.max(12, Math.min(width - 12, initial.x)) };
    const bow = -(reduced ? 4 : 14) * i * scale;
    const tip = path(start, target, k, bow);
    const tail = path(start, target, Math.max(k - 0.26, 0), bow);
    const dir = bearing(path(start, target, Math.max(0, k - 0.09), bow), path(start, target, Math.min(1, k + 0.1), bow));
    const length = size * (0.5 + 0.18 * k);
    b.beam(tail, tip, i % 2 ? GOLD : RED, arrows * 0.91, 12 * scale, 12);
    b.sprite('prop_sun_arrow', extend(tip, dir, -length * 45 / 96), length, dir, arrows, false, false,
      i % 2 ? WHITE : [1, 0.58, 0.41]);
    b.star(tip, size * 0.15, IVORY, arrows);
  }
}

function blades(b: Brush): void {
  const f = b.frame;
  const { action: a, windup, fade, launch, scale, target, reduced } = f;
  const { motif, color, prop } = a.technique;
  const alpha = windup * fade;
  const center = shoulder(f);
  if (motif === 'seven') return sevenArrows(b, center, alpha);
  const luya = motif === 'gourd';
  const twins = motif === 'twins';
  const size = scale * (a.strong ? 116 : 78);
  const radius = a.strong ? size * 0.84 : size * 0.52;
  const count = luya ? 1 : twins ? 2 : a.strong ? 4 : 1;
  if (luya) b.sprite('prop_white_gourd', center, size * 0.66, 0.27, alpha);
  else if (a.strong) {
    b.sprite('prop_array_sword', center, size * 1.81, a.time * (reduced ? 0.1 : 0.61), alpha * 0.78, true);
    b.quad(center, size * 2.4, size * 2.4, color, alpha * 0.31, 0, 1, 6);
  }
  for (let i = 0; i < count; i++) {
    const angle = i * TAU / count + a.time * (reduced ? 0.1 : 1);
    const start = orbit(center, angle, count === 1 ? 0 : radius, 0.72);
    const active = i === a.index % count;
    const returning = count > 1 && a.index > 0 && i === (a.index - 1) % count;
    const dest = returning ? a.previousPoint ?? target : target;
    const k = active ? launch ** 1.5 : returning ? 1 - smooth(launch) : 0;
    const curvature = (i % 2 ? -1 : 1) * scale * (twins ? 58 : 23);
    const point = active ? stream(b, start, dest, k, curvature, color, alpha)
      : returning ? path(start, dest, k, curvature) : start;
    if (returning) b.beam(point, path(start, dest, Math.min(1, k + 0.18), curvature), color, alpha * 0.5, 11);
    const aim = returning ? lerpPoint(dest, target, smooth(launch * 2 - 1)) :
      active ? lerpPoint(f.sweepTarget, dest, smooth(launch * 3)) : f.sweepTarget;
    const direction = bearing(path(start, aim, Math.max(k - 0.12, 0), curvature), aim);
    const length = size * (count === 1 ? 1.03 : 0.72 + 0.31 * smooth(k * 2.5));
    const head = extend(point, direction, -length * (luya ? 36 / 80 : 45 / 96) * k);
    const blade = twins || luya || !a.strong ? prop : SWORDS[i];
    b.sprite(blade, head, length, direction, alpha * (active ? 1 : 0.78 + 0.22 * k));
    if (active) b.star(point, size * 0.27, IVORY, alpha);
  }
}

function storm(b: Brush): void {
  const { action: a, scale, target, actor, windup, fade, launch, side } = b.frame;
  const { prop, color, motif } = a.technique;
  const origin = shoulder(b.frame);
  const alpha = windup * fade;
  const size = (a.strong ? 104 : 53) * scale;
  if (motif === 'whips') {
    for (const sign of [-1, 1]) {
      const angle = sign * (0.88 + 0.54 * launch);
      const whip = add(actor, sign * size * 0.46, -size * 0.48);
      b.sprite(prop, whip, size, angle, alpha);
      b.beam(whip, origin, color, 0.78 * alpha, 29, 4);
    }
  } else if (motif === 'wings') {
    b.sprite(prop, add(actor, 0, -38 * scale), size * 1.73, -side * 0.16 * (1 - launch), alpha);
  } else {
    b.sprite(prop, origin, size, side * (0.24 - 0.38 * launch), alpha);
    if (motif === 'edict') b.sprite('prop_array_bagua', origin, size * 1.68, -a.time * 0.37, alpha * 0.63, true);
  }
  const sky = add(target, -side * Math.min(target.x * 0.4, 54 * scale), -Math.min(268 * scale, target.y * 0.89));
  if (a.strong) {
    b.beam(origin, sky, color, alpha * 0.44, 35, 4.5);
    b.quad(sky, size * 1.51, size * 0.52, color, alpha * 0.68, -0.18, 5, 0.82);
  }
  const source = a.strong ? sky : origin;
  const terminal = lerpPoint(source, target, launch ** 1.73);
  if (launch > 0) {
    b.beam(source, terminal, color, alpha, 59 * scale, a.strong ? 7 : 4);
    if (a.strong && launch > 0.55) {
      for (const offset of [-1, 1]) {
        b.beam(add(source, offset * 49 * scale, 7), terminal, color, 0.76 * alpha, 38 * scale, 3.9);
      }
    }
    b.star(terminal, size * 0.54, color, alpha);
  }
}

function pursuit(b: Brush): void {
  const { action: a, actor, target, scale, windup, fade, launch } = b.frame;
  const { color, delivery } = a.technique;
  const alpha = windup * fade;
  const start = shoulder(b.frame, 48);
  const width = (delivery === 'eye' ? 147 : 95) * scale;
  b.sprite('prop_third_eye', start, width, 0, alpha);
  b.quad(start, width * 1.7, width * 0.8, GOLD, alpha * 0.7, 0, 1, 6);
  b.beam(start, lerpPoint(start, target, launch ** 1.62), GOLD, alpha, 45, 17);
  if (delivery === 'hound') {
    const flip = b.frame.hand < 0;
    const side = flip ? -1 : 1;
    const horizontal = flip ? Math.PI : 0;
    const aim = bearing(actor, target) - horizontal;
    // Keep the spine readable during a same-column pounce.
    const pitch = Math.max(-0.81, Math.min(0.81, Math.atan2(Math.sin(aim), Math.cos(aim)) * 0.65));
    for (let i = 2; i >= 0; i--) {
      const k = Math.max(0, launch - i * 0.077);
      const turn = a.index ? Math.sin(Math.PI * k) * (b.frame.reduced ? 0.31 : 1) : 0;
      const angle = horizontal + pitch + side * turn * 0.57;
      const size = width * (a.index ? 1.43 - turn * 0.22 : 0.87 + k * 0.56);
      const p = a.index ? extend(target, angle + Math.PI, turn * width * 0.63)
        : path(actor, target, k, side * 55 * scale);
      // Lead with the muzzle at (77,21) in the 80 × 64 sprite. The second
      // bite springs back locally rather than teleporting home to launch again.
      const grip = size * (a.index ? 1 : k);
      const body = add(p, -grip * (37 * Math.cos(angle) + side * 11 * Math.sin(angle)) / 80,
        -grip * (37 * Math.sin(angle) - side * 11 * Math.cos(angle)) / 80);
      b.sprite('prop_xiaotian_hound', body, size, angle + (flip ? Math.PI : 0), alpha * (i ? 0.24 : 1), !!i, flip, i ? color : WHITE);
    }
  } else {
    const pos = lerpPoint(start, target, launch ** 1.62);
    b.star(pos, width * 0.44, IVORY, alpha);
    b.beam(add(start, 0, -17), pos, color, alpha * 0.75, 20, 12);
  }
}

function fallingSeal(b: Brush): void {
  const { action: a, target, launch, scale, windup, fade, reduced, side } = b.frame;
  const { color, delivery, motif, prop } = a.technique;
  const alpha = windup * fade;
  const size = (a.strong ? 129 : 74) * scale;
  const drop = Math.min(size * 1.08, Math.max(36, target.y - size * 0.62 - 58));
  const center = a.index
    ? add(b.frame.sweepTarget, 0, -drop * Math.sin(Math.PI * launch))
    : add(target, -20 * side * (1 - launch), -drop * (1 - launch ** 2.75));
  const base = add(target, 0, 24 * scale);
  b.quad(base, size * 1.62, size * 0.72, color, 0.68 * alpha, 0, 7, -1);
  if (delivery === 'tower') {
    for (const sign of [-1, 1]) {
      const offset = sign * size * 0.33;
      b.beam(add(center, offset, 0), add(base, offset, 0), color, 0.59 * alpha, 17, 12);
    }
    b.sprite(prop, center, size * (a.index ? 0.94 : 0.63 + 0.31 * launch), 0, alpha);
    if (motif === 'stars') for (let i = 0; i < 4; i++) {
      b.star(orbit(center, i * TAU / 4 + a.time, size * 0.59, 0.74), size * 0.25, IVORY, alpha);
    }
  } else if (delivery === 'chime') {
    b.sprite(prop, center, size * 0.86, Math.sin(a.time * 8) * (reduced ? 0.06 : 0.36), alpha);
    for (let i = 0; i < 3; i++) {
      const d = size * (0.95 + i * 0.32);
      b.quad(add(center, 0, i * 13 + 36), d, d * 0.33, color, (0.82 - 0.19 * i) * alpha, 0, 2, 4);
    }
  } else {
    b.sprite(prop, center, size * 0.88, a.time * 0.47, alpha);
    b.sprite('prop_stone_violet', center, size * 0.34, -a.time, alpha);
    for (let i = 0; i < 6; i++) {
      const p = orbit(target, i * TAU / 6 + a.time, size * (0.39 + 0.41 * (1 - launch)), 0.54);
      b.quad(p, size * 0.24, size * 0.58, color, alpha, i * 0.35, 8, 1);
    }
  }
}

function sphere(b: Brush): void {
  const f = b.frame;
  const { action: a, scale, target, windup, fade, launch, reduced } = f;
  const { prop, color, motif } = a.technique;
  const alpha = windup * fade;
  const origin = shoulder(f);
  const stone = motif === 'slingshot';
  const count = stone ? 5 : motif === 'pearls' ? 24 : 9;
  const clock = a.time * (reduced ? 0.2 : 2.45);
  const idx = a.index % count;
  const radius = scale * (a.strong ? 83 : 37);
  const active = orbit(origin, idx * TAU / count + clock, radius, 0.7);
  if (a.strong) {
    b.quad(origin, radius * 2.2, radius * 1.51, color, 0.53 * alpha, 0, 2, 3);
    for (let i = 0; i < count; i++) {
      if (i === idx) continue;
      const angle = i * TAU / count + clock;
      const pos = orbit(origin, angle, radius, 0.7);
      b.sprite(stone ? STONES[i] : prop, pos, scale * (stone ? 28 : 19) * (1 + 0.23 * Math.sin(angle)), angle, alpha);
    }
  }
  const curve = scale * (idx % 2 ? -57 : 57);
  const tip = stream(b, a.strong ? active : origin, target, launch ** 1.47, curve, stone ? GEMS[idx] : color, alpha);
  if (motif === 'lasso') b.beam(origin, tip, GOLD, alpha, 57, 24.5, false);
  b.sprite(stone ? STONES[idx] : prop, tip, scale * (a.strong ? 54 : 33), clock, alpha);
  b.star(tip, 21 * scale, IVORY, alpha * 0.7);
}

function elements(b: Brush): void {
  const f = b.frame;
  const { action: a, target, scale, side, launch, windup, fade, reduced } = f;
  const { color, motif, prop, delivery } = a.technique;
  const start = shoulder(f);
  const size = scale * (a.strong ? 112 : 58);
  const alpha = windup * fade;
  const time = a.time * (reduced ? 0.32 : 1);
  const k = launch ** 1.52;
  const curve = side * scale * (a.strong ? 71 : 29);
  const travelingFurnace = motif === 'furnace' && a.index > 0;
  const tip = travelingFurnace ? f.sweepTarget : stream(b, start, target, k, curve, color, alpha);
  const angle = bearing(start, target);
  b.quad(start, size * 1.9, size * 1.7, color, 0.43 * alpha, 0, 1, 4);
  if (delivery === 'fire') {
    const furnace = motif === 'furnace';
    const center = furnace ? tip : start;
    if (travelingFurnace) b.beam(start, tip, color, alpha * 0.65, 32, 14);
    b.sprite(prop, center, size * 0.85, Math.sin(time * 5) * 0.17, alpha);
    const count = a.strong ? (furnace ? 9 : 3) : 1;
    for (let i = 0; i < count; i++) {
      const fire = orbit(tip, i * TAU / count + time * 5, count > 1 ? size * (furnace ? 0.42 : 0.22) : 0);
      const flameSize = size * (furnace && a.strong ? 0.31 : 0.56);
      b.quad(fire, flameSize, flameSize, color, alpha * 0.91, -0.11, 4, 0.15);
      b.star(fire, flameSize * 0.45, IVORY, alpha);
    }
  } else if (delivery === 'water') {
    const spray = motif === 'mist' || motif === 'net';
    b.sprite(prop, start, size * (motif === 'curse' ? 0.65 : 0.86), motif === 'tide' ? angle : -side * (0.18 + 0.56 * launch), alpha);
    const count = a.strong ? (spray ? 5 : 3) : 1;
    for (let i = 0; i < count; i++) {
      const offset = i - (count - 1) * 0.5;
      const source = add(start, offset * 18 * scale, -offset * 11 * scale);
      const destination = add(tip, offset * 28 * scale * (1 - launch), 0);
      b.beam(source, destination, color, 0.68 * alpha, size * (spray ? 0.29 : 0.51), spray ? 12 : 23.5);
    }
    if (motif === 'dipper' || motif === 'curse') {
      const ring = size * (1.48 - 0.53 * launch);
      b.quad(tip, ring, ring * 0.56, color, 0.64 * alpha, 0.22 * Math.sin(time), 7, -1);
    }
    b.star(tip, size * 0.31, IVORY, alpha);
  } else if (delivery === 'wind') {
    b.sprite(prop, start, size, angle + 0.63 * side * (1 - 2 * launch), alpha);
    if (launch > 0) {
      for (let i = 0; i < (a.strong ? 4 : 2); i++) {
        const pos = path(start, target, Math.max(0, k - 0.1 * i), curve);
        b.quad(pos, size * 0.63, size * (1.4 - i * 0.16), color, alpha * (0.92 - i * 0.17), angle, 6, 1);
      }
    }
  } else if (delivery === 'music') {
    b.sprite(prop, start, size * 1.3, -0.21, alpha);
    if (a.strong) b.sprite('prop_array_bagua', start, size * 1.57, time * 0.48, 0.57 * alpha, true);
    for (let i = -3; i <= 3; i++) {
      const source = add(start, 0, (i * 5 + Math.sin(time * 17 + i) * 4) * scale);
      const dest = add(tip, 0, i * 4 * scale);
      b.beam(source, dest, i % 2 ? GOLD : color, 0.41 * alpha, 8, 11);
    }
  } else if (delivery === 'void') {
    const lotus = motif === 'lotus';
    const sizeNow = size * (1.4 - 0.76 * launch);
    b.sprite(prop, start, size, lotus ? 0 : 0.2 * side, alpha);
    if (lotus && a.strong) {
      for (let i = 0; i < 12; i++) {
        const phi = i * TAU / 12 - time;
        b.quad(orbit(tip, phi, sizeNow * 0.41), 14 * scale, 28 * scale, color, 0.8 * alpha, phi, 8, 1);
      }
    }
    if (motif === 'sleeve') b.beam(tip, start, color, alpha * 0.84, 68 * scale, 27, false);
    else b.beam(start, tip, INK, alpha, 51 * scale, 37, false);
    b.quad(tip, sizeNow, sizeNow, INK, alpha * 0.9, 0, 1, 5, false);
    b.quad(tip, sizeNow, sizeNow * 0.58, color, 0.76 * alpha, time * 1.92, 2, 4.5);
  } else {
    b.sprite(prop, start, size, -0.13, alpha);
    b.sprite(motif === 'taiji' ? 'prop_array_bagua' : 'prop_array_five_elem', tip, size * 1.25, -time * 0.9, alpha * 0.8, true);
    b.star(tip, size * 0.43, color, 0.86 * alpha);
    if (motif === 'insight') b.sprite('prop_third_eye', tip, size * 0.77, 0, alpha);
  }
}

/** The base of the staff is registered to (13,107) in both banner atlases.
 * The apricot flag plants and radiates wards. The silver flag lifts a cloud
 * canopy, then sends a separate rain of dew to each receiver. */
function unfurlStandard(b: Brush, origin: Point, alpha: number): void {
  const { action: a, scale, windup, launch, reduced, receivers, hand } = b.frame;
  const { motif, prop, color } = a.technique;
  const silver = motif === 'silver';
  const time = reduced ? 0 : a.time;
  const rise = reduced ? 0 : silver ? -22 * launch : 18 * smooth(launch * 3);
  const planted = add(origin, -hand * 22 * scale, (52 + rise) * scale);
  const angle = hand * (0.47 * (1 - windup) + 0.075 * Math.sin(time * 6) - launch * 0.1);
  const size = (76 + 22 * windup) * scale;
  const local = (x: number, y: number) => add(planted,
    size / 72 * (x * hand * Math.cos(angle) - y * Math.sin(angle)),
    size / 72 * (x * hand * Math.sin(angle) + y * Math.cos(angle)));
  const center = local(23, -51);
  const finial = local(0, -93);
  b.quad(planted, size * 1.68, size * 0.42, color, 0.71 * alpha, 0, 2, 4);
  b.quad(center, size * 2.2, size * 2.2, color, 0.48 * alpha, 0, 1, 6);
  b.sprite(prop, center, size, angle, alpha, false, hand < 0);
  b.star(finial, size * 0.24, IVORY, alpha, time);
  if (launch <= 0) return;
  for (const dest of receivers) {
    const start = silver ? finial : planted;
    const k = smooth(launch);
    const sweep = lerpPoint(start, dest, k);
    const tip = add(sweep, 0, -(silver ? 54 : 14) * scale * Math.sin(launch * Math.PI));
    b.beam(start, tip, color, 0.46 * alpha, 20 * scale, silver ? 22 : 12);
    if (silver) {
      b.quad(tip, size * 0.79, size * 0.23, color, 0.63 * alpha, 0, 1, 5);
      for (let i = -1; i <= 1; i++) {
        const drop = add(tip, i * size * 0.28, size * (0.13 + 0.11 * Math.sin(time * 8 + 3 * i)));
        b.star(drop, size * 0.2, i ? color : IVORY, 0.9 * alpha);
      }
    } else {
      const radius = size * (0.16 + k * 0.51);
      b.quad(tip, radius, radius * 1.06, color, 0.89 * alpha, Math.PI / 4, 7, 1);
      b.star(tip, size * 0.29, IVORY, alpha);
    }
  }
}

function blessing(b: Brush): void {
  const { action: a, target, scale, windup, fade, launch, reduced, receivers } = b.frame;
  const { color, prop, motif } = a.technique;
  const center = shoulder(b.frame, 31);
  const alpha = windup * fade;
  if (motif === 'apricot' || motif === 'silver') return unfurlStandard(b, center, alpha);
  const size = (a.strong ? 106 : 61) * scale;
  const time = a.time * (reduced ? 0.18 : 1);
  const ward = a.technique.delivery === 'ward';
  const stone = motif === 'stones';
  const tao = motif === 'taiji';
  const k = smooth(launch);
  b.quad(center, size * 2.2, size * 2.2, color, alpha * 0.46, 0, 1, 5);
  if (tao) b.sprite('prop_array_bagua', center, size * 1.75, time * 0.38, 0.9 * alpha, true);
  if (ward) {
    b.quad(center, size * 1.85, size * 1.85, color, 0.61 * alpha, -time * 0.38, 7, 1);
    if (motif === 'decree') b.sprite('prop_taiji_scroll', center, size * 1.56, 0, alpha);
  }
  b.sprite(prop, center, size * (ward ? 0.67 : 0.87), Math.sin(time * 2.3) * 0.1, alpha);
  const count = motif === 'prayer' ? 9 : stone || motif === 'peach' ? 5 : tao ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const angle = i * TAU / count + time * 2.55;
    const start = orbit(center, angle, size * 0.73, ward ? 0.74 : 1);
    const dest = receivers.length ? receivers[i % receivers.length] : target;
    const end = extend(dest, angle, size * 0.36);
    const pos = add(lerpPoint(start, end, k), 0, -Math.sin(launch * Math.PI) * size * 0.52);
    if (stone) b.sprite(STONES[i], pos, 22 * scale, angle, alpha);
    else if (motif === 'prayer') b.sprite(prop, pos, 19 * scale, angle, alpha);
    else if (motif === 'peach') b.quad(pos, 13 * scale, 24 * scale, color, alpha, angle, 8, 0);
    else if (tao) b.quad(pos, 29 * scale, 29 * scale, i ? IVORY : INK, alpha, 0, 1, 5, !!i);
    else b.star(pos, 26 * scale, motif === 'dew' ? color : IVORY, alpha);
    if (launch > 0) b.beam(start, pos, stone ? GEMS[i] : color, 0.53 * alpha, 14, 11);
  }
  if (launch <= 0) return;
  for (const dest of receivers) {
    const tip = path(center, dest, k, 22 * scale);
    b.beam(center, tip, color, alpha * 0.66, ward ? 20 : 35, ward ? 12 : 22);
    if (ward && launch > 0.65) {
      const width = 93 * scale;
      b.quad(tip, width, width * 1.2, color, 0.85 * alpha, 0, 2, 4);
    }
  }
}

export function drawAction(gl: GlEngine, time: number, f: MotionFrame): void {
  if (f.windup <= 0 || f.fade <= 0) return;
  const b = new Brush(gl, f);
  gl.beginFxBatch();
  switch (f.action.technique.delivery) {
    case 'avatar': avatarStroke(b); break;
    case 'sweep':
    case 'thrust':
    case 'cleave':
    case 'shield': meleeStroke(b); break;
    case 'arrow': arrow(b); break;
    case 'blade': blades(b); break;
    case 'orb': sphere(b); break;
    case 'bolt': storm(b); break;
    case 'eye':
    case 'hound': pursuit(b); break;
    case 'chime':
    case 'seal':
    case 'tower': fallingSeal(b); break;
    case 'heal':
    case 'ward': blessing(b); break;
    default: elements(b);
  }
  gl.flushFxBatch(time, false);
  gl.flushFxBatch(time, true);
  gl.drawProps(b.sprites);
}

/** Only called when a delivered hit is consumed, never by a prop's end callback. */
export function playImpact(fx: FxSystem, f: MotionFrame): void {
  const { action, target: p, actor, side, scale } = f;
  const { color, delivery, motif } = action.technique;
  const strong = action.strong;
  const first = !action.index;
  const final = action.last;
  const main = strong && (first || final);
  const force = scale * (main ? 1.45 : strong ? 1.12 : 0.84);
  const point = add(p, 0, 22 * scale);
  fx.spawnLight(point.x, point.y, 96 * force, [...color, main ? 0.72 : 0.49], 0.44);
  if (main && !fx.turbo && !fx.reducedMotion) {
    // Sparse, hand-drawn frames add texture at impact. Intermediate hits keep their silhouette.
    const clip = (id: string, w: number, h: number, alpha: number, tint: RGB = WHITE) =>
      fx.spawnClip(id, p.x, p.y, w * scale, h * scale, 0.48, [...tint, alpha]);
    switch (delivery) {
      case 'ward': clip('buff_aura', 123, 151, 0.69, color); break;
      case 'heal': clip('cleanse_wave', 185, 126, 0.76, color); break;
      case 'sweep': case 'thrust': case 'shield':
        if (motif === 'bull' || motif === 'windfire' || motif === 'ember') clip('fire_slash', 163, 163, 0.68);
        else if (motif === 'river' || motif === 'fork') clip('water_splash', 167, 121, 0.79);
        else clip('cross_slash', 137, 114, 0.61, color);
        break;
      case 'cleave':
        if (motif === 'genesis') {
          // Split the stone at the axe head. A single long beam through two
          // unrelated cards would read as another attack.
          const span = Math.min(154 * scale, f.width * 0.31) * side;
          const depth = 58 * scale;
          fx.spawnBeam(p.x - span, p.y + depth, p.x + span, p.y - depth, 61, [...INK, 0.94], 0.57, 36, false);
          fx.spawnBeam(p.x - span, p.y + depth, p.x + span, p.y - depth, 22, [...IVORY, 0.92], 0.36, 12);
          for (const sign of [-1, 1]) {
            const joint = add(p, sign * span * 0.34, -sign * depth * 0.34);
            fx.spawnBeam(joint.x, joint.y, joint.x + sign * span * 0.49, joint.y + sign * depth * 0.48,
              23, [...GOLD, 0.82], 0.43, 3);
          }
        } else clip('fire_impact', 158, 137, 0.79);
        break;
      case 'bolt': clip('thunder_burst', 146, 157, 0.72, color); break;
      case 'hound': case 'eye': clip('cross_slash', 197, 165, 0.77, GOLD); break;
      case 'blade': clip('blade_storm', 189, 147, 0.74, color); break;
      case 'water': clip('water_splash', 206, 149, 0.77); break;
      case 'fire':
        if (motif === 'samadhi') clip('lotus_flame', 177, 177, 0.75);
        else if (motif === 'furnace') clip('fire_tornado', 134, 149, 0.72);
        else clip('fire_impact', 143, 125, 0.73);
        break;
      case 'tower': case 'arrow': case 'music': case 'mirror':
        clip('sun_bloom', 193, 193, 0.74, color); break;
      case 'void':
        fx.spawnBeam(p.x - 70, p.y + 74, p.x + 70, p.y - 74, 67, [...INK, 0.91], 0.54, 36, false);
        break;
    }
  }
  if (action.support) {
    fx.spawnRing(point.x, point.y, 14, 88 * force, [...color, 0.76], 0.52, 4, delivery === 'ward', true, 0.52);
    fx.spawnSparks(p.x, p.y, strong ? 16 : 7, [...color, 0.96], 130, 7, 0.55, -110, 'star');
    return;
  }
  if (delivery === 'avatar') {
    const { angle } = cudgelPose(f, 1);
    const direction = action.index % 2 && !final ? -1 : 1;
    // Fan fragments away from the end cap in the direction of travel.
    // Do not obscure the engraved handle with a full-width ink slash.
    const ink = add(p, 38 * side * scale, direction * 15 * scale);
    fx.spawnSlash(ink.x, ink.y, 145 * force, 43 * force, -0.2 * direction * side, [...INK, 0.88], 5, 0.32, false);
    fx.spawnRing(point.x, point.y, 12, 116 * force, [...GOLD, 0.94], 0.51, 6, false, true, 0.43);
    fx.spawnRing(point.x, point.y, 34, 121 * force, [...RED, 0.72], 0.4, 4, false, true, 0.4);
    for (const i of [-1, 0, 1]) {
      const tip = extend(p, angle + direction * side * (0.57 + i * 0.72), (i ? 60 : 84) * force);
      fx.spawnBeam(p.x, p.y, tip.x, tip.y, (i ? 10 : 18) * scale, [...(i ? GOLD : IVORY), 0.91], 0.19, 14);
    }
    fx.spawnSlash(p.x, p.y, 56 * force, 135 * force, angle, [...GOLD, 0.92], 6, 0.31);
  } else if (action.close || delivery === 'arrow' || delivery === 'blade') {
    const angle = bearing(actor, p);
    fx.spawnSlash(p.x, p.y, 139 * force, 38 * force, angle + side * 0.76, [...INK, 0.84], 5, 0.27, false);
    fx.spawnSlash(p.x, p.y, 62 * force, 139 * force, angle * 0.67, [...color, 0.91], 6, 0.28);
  } else {
    fx.spawnRing(p.x, p.y, 10, 58 * force, [...color, 0.83], 0.38, 4);
    if (delivery === 'fire') fx.spawnFlame(p.x, p.y, 60 * force, [...color, 0.87], 0.45);
  }
  fx.spawnSparks(p.x, p.y, main ? 23 : strong ? 10 : 7, [...color, 1], 207 * force, main ? 10 : 7, 0.51, 163, 'shard');
  if (main) {
    fx.spawnSparks(p.x, p.y, 10, [...IVORY, 1], 282, 7, 0.43, 55, 'star');
    fx.addShockwave(p.x, p.y, final ? 0.91 : 0.65);
    fx.addRadialBlur(p.x, p.y, final ? 0.32 : 0.19);
    fx.addFlash(final ? 0.105 : 0.062, color);
  }
  fx.addShake(strong ? final ? 11 : first ? 7 : 3.4 : 2.65);
}
