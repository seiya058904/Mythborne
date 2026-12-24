import { lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { add, bearing, extend, GEMS, GOLD, INK, IVORY, RED, span, TAU, WHITE, type Brush } from './battleBrush';

/** In a side-on battle strong spell props unfold in the open air between
 * armies. The same emitter begins beside its owner in a compact column. */
function shoulder(f: MotionFrame, lift = 19): Point {
  const { actor, width, scale, hand } = f;
  const start = add(actor, hand * Math.min(87 * scale, width * 0.152), -lift * scale);
  if (!f.arena?.split || !f.action.strong) return start;
  const center = {
    x: width * .5 + (f.home.x - width * .5) * .026,
    y: f.height * .497 - lift * scale,
  };
  return lerpPoint(start, center, f.reduced ? 1 : smooth(f.windup * 1.17));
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

function arrow(b: Brush): void {
  const { action, scale, windup, fade, launch, target, reduced } = b.frame;
  const alpha = windup * fade;
  const shot = action.index ? alpha * smooth(launch * 5) : alpha;
  const start = shoulder(b.frame);
  const unit = (action.strong ? b.frame.arena?.split ? 139 : 103 : 76) * scale;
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
  const size = scale * (a.strong ? f.arena?.split ? 131 : 116 : 78);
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

/** Forked charge descends in broken segments through the lane beside a
 * card, then bends in at the last joint. No branch precedes the live tip. */
function divineThunder(b: Brush, origin: Point, sky: Point, size: number, alpha: number): void {
  const f = b.frame;
  const { action: a, launch, target, scale, side } = f;
  const { color } = a.technique;
  const first = !a.index;
  const storm: RGB = [.37, .17, .89];
  const point = add(origin, side * size * .11, -size * .58);
  const crown = { x: origin.x + side * size * .18, y: sky.y - size * .06 };
  const live = alpha * (.44 + .36 * launch);
  b.beam(point, crown, color, live, size * .29, 4.7);
  const stormShift = f.reduced ? 0 : .044 * Math.sin(a.time * 8);
  let last = crown;
  for (const [k, bend] of [[.22, -.105], [.32, .044], [.39, -.123], [.68, -.064], [.71, -.144], [1, 0]]) {
    const next = add(lerpPoint(crown, sky, k), 0, size * (bend + Math.sin(k * Math.PI) * stormShift));
    b.lightning(last, next, storm, live, size * (.08 + k * .055), .87);
    last = next;
  }
  b.star(crown, size * .21, color, live, .57);
  b.quad(sky, size * 1.76, size * .43, INK, alpha * .84, -.07, 5, .86, false);
  b.quad(sky, size * 1.46, size * .33, color, alpha * .81, -.05, 2, 4);
  b.star(sky, size * (.16 + launch * .11), IVORY, alpha, .62);
  if (launch <= .01) return;
  const offset = side * Math.min(size * .18, Math.abs(target.x - sky.x) * .29);
  const height = target.y - sky.y;
  const joints = [
    sky, add(sky, offset * .76, height * .32),
    add(sky, -offset * .43, height * .39),
    add(sky, offset * .61, height * .66),
    add(sky, offset * .17, height * .77), target,
  ];
  const progress = launch ** 1.32 * (joints.length - 1);
  let tip = sky;
  for (let i = 0; i < progress; i++) {
    const z = joints[i];
    const next = lerpPoint(z, joints[i + 1], Math.min(progress - i, 1));
    b.lightning(z, next, storm, alpha, (first ? 53 : 38) * scale, 1.03 - .064 * i);
    b.beam(z, next, color, alpha * .5, 26 * scale, first ? 4 : 2);
    b.star(z, size * (first ? .095 : .072), IVORY, alpha, .53);
    if ((i === 1 || i === 3) && (first || a.grade >= 2) && !f.reduced) {
      const end = add(z, -side * size * (i === 1 ? .64 : .41), size * .29);
      const bend = add(lerpPoint(z, end, .57), -side * size * .08, -size * .09);
      b.lightning(z, bend, color, .82 * alpha, 22 * scale);
      b.lightning(bend, end, storm, .78 * alpha, 16 * scale, .66);
    }
    tip = next;
  }
  const power = (first || a.last ? 1 : .67) * size;
  b.quad(tip, power * 1.7, power * 1.15, storm, alpha * .85, 0, 1, 5);
  b.quad(tip, power, power * .27, color, alpha * .86, -.08, 2, 4);
  b.star(tip, power * .39, IVORY, alpha);
}

function storm(b: Brush): void {
  const { action: a, scale, target, sweepTarget, actor, windup, fade, launch, side, reduced } = b.frame;
  const { prop, color, motif } = a.technique;
  const origin = shoulder(b.frame);
  const alpha = windup * fade;
  const size = (a.strong ? b.frame.arena?.split ? 137 : 104 : 53) * scale;
  if (motif === 'ruyi') {
    const angle = bearing(origin, target) - side * 0.61 * (1 - launch);
    const center = add(origin, 0, -9 * scale);
    const length = 91 * scale;
    // The jade pearl sits at (61,19) in the 80 by 48 sceptre.
    const pearl = add(center, (21 * Math.cos(angle) + 5 * Math.sin(angle)) * length / 80,
      (21 * Math.sin(angle) - 5 * Math.cos(angle)) * length / 80);
    const tip = lerpPoint(pearl, target, launch ** 1.69);
    b.sprite(prop, center, length, angle, alpha);
    b.star(pearl, 28 * scale, color, alpha);
    b.beam(pearl, tip, color, alpha, 28 * scale, 4);
    for (let i = -1; i <= 1; i++) {
      const bead = orbit(tip, i * TAU / 3 + a.time * 4, scale * 18 * (1 - launch));
      b.star(bead, scale * 15, i ? color : IVORY, alpha);
    }
    return;
  }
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
    const sweep = a.index ? 1 - Math.sin(Math.PI * launch) * 0.39 : smooth(launch);
    if (motif === 'edict' || motif === 'heaven') {
      b.sprite(motif === 'edict' ? 'prop_array_liangyi' : 'prop_array_bagua', origin,
        size * 1.71, -a.time * .37, alpha * .78);
    }
    b.sprite(prop, origin, size, side * (0.32 - 0.56 * sweep), alpha);
  }
  // Keep the storm front over the previous contact until the next stroke
  // starts moving. It must not jump a column when targets change.
  // Route the descent through the gap between columns. A vertical bolt
  // through the rear card would read as a hit before the front victim.
  const split = b.frame.arena?.split;
  const gap = split ? Math.min(b.frame.width * .058, b.frame.height * .11)
    : Math.min(b.frame.width * 0.147, 123 * scale);
  const sky = {
    x: Math.max(17, Math.min(b.frame.width - 17, sweepTarget.x - side * gap)),
    y: split ? Math.max(b.frame.height * .177, 58) : Math.max(b.frame.height < 520 ? 51 : 64, sweepTarget.y - 245 * scale),
  };
  if (motif === 'heaven' || motif === 'edict') return divineThunder(b, origin, sky, size, alpha);
  if (a.strong) {
    b.beam(origin, sky, color, alpha * 0.44, 35, 4.5);
    b.quad(sky, size * 1.51, size * 0.52, color, alpha * 0.68, -0.18, 5, 0.82);
  }
  const source = a.strong ? sky : origin;
  const terminal = lerpPoint(source, target, launch ** 1.73);
  if (launch > 0) {
    b.beam(source, terminal, color, alpha * 0.81, 45 * scale, a.strong ? 7 : 4);
    if (a.strong && launch > 0.55 && !reduced) {
      for (const offset of [-1, 1]) {
        b.beam(add(source, offset * 38 * scale, 7), terminal, color, 0.61 * alpha, 29 * scale, 3.9);
      }
    }
    b.star(terminal, size * 0.4, color, alpha);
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
    const aim = bearing(actor, b.frame.sweepTarget) - horizontal;
    // Keep the spine readable during a same-column pounce.
    const pitch = Math.max(-0.81, Math.min(0.81, Math.atan2(Math.sin(aim), Math.cos(aim)) * 0.65));
    for (let i = 2; i >= 0; i--) {
      const k = Math.max(0, launch - i * 0.077);
      const turn = a.index ? Math.sin(Math.PI * k) * (b.frame.reduced ? 0.31 : 1) : 0;
      const angle = horizontal + pitch + side * turn * 0.57;
      const size = width * (a.index ? 1.43 - turn * 0.22 : 0.87 + k * 0.56);
      const victim = lerpPoint(a.previousPoint ?? target, target, smooth(k));
      const p = a.index ? extend(victim, angle + Math.PI, turn * width * 0.63)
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

function dragonRope(b: Brush, origin: Point, alpha: number): void {
  const { action: a, launch, target, scale, reduced, side } = b.frame;
  const time = a.time * (reduced ? 1.1 : 6.2);
  const length = 89 * scale;
  const k = launch ** 1.31;
  const tip = path(origin, target, k, side * scale * 46);
  const angle = bearing(origin, target);
  const segments = reduced ? 7 : 15;
  let prev = origin;
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const p = path(origin, target, k * t, side * scale * 46);
    const curl = Math.sin(t * TAU * 2 - time) * Math.sin(t * Math.PI) * length * (0.26 - k * 0.16);
    const next = extend(p, angle + Math.PI / 2, k * curl);
    b.beam(prev, next, INK, alpha, 14 * scale, 12, false);
    b.beam(prev, next, i % 2 ? IVORY : GOLD, alpha, 8 * scale, 12);
    prev = next;
  }
  b.sprite(a.technique.prop, tip, length * (0.78 + k * 0.48), side * (k - 1) * 1.9, alpha);
  if (k > 0.6) {
    const close = smooth((k - 0.6) / 0.4);
    for (let i = -1; i <= 1; i++) {
      const d = length * (1.49 - 0.32 * close);
      b.quad(add(tip, 0, i * length * 0.17), d, d * 0.41, GOLD, close * alpha, -0.18, 2, 5);
    }
  }
  b.star(tip, 27 * scale, GOLD, alpha);
}

function sphere(b: Brush): void {
  const f = b.frame;
  const { action: a, scale, target, windup, fade, launch, reduced } = f;
  const { prop, color, motif } = a.technique;
  const alpha = windup * fade;
  const origin = shoulder(f);
  if (motif === 'lasso') return dragonRope(b, origin, alpha);
  const stone = motif === 'slingshot';
  const count = stone ? 5 : 24;
  const clock = a.time * (reduced ? 0.2 : 2.45);
  const idx = a.index % count;
  const radius = scale * (a.strong ? 83 : 37);
  const activeAngle = idx * TAU / count + clock;
  const active = orbit(origin, activeAngle, radius, 0.7);
  const restingSize = (angle: number) => scale * (stone ? 28 : 19) * (1 + 0.23 * Math.sin(angle));
  const launchedSize = scale * (a.strong ? 54 : 33);
  const released = smooth(launch * 2);
  if (a.strong) {
    b.quad(origin, radius * 2.2, radius * 1.51, color, 0.53 * alpha, 0, 2, 3);
    for (let i = 0; i < count; i++) {
      if (i === idx) continue;
      const angle = i * TAU / count + clock;
      const home = orbit(origin, angle, radius, 0.7);
      const returning = a.index && i === (a.index - 1) % count && a.previousPoint;
      const center = returning ? path(returning, home, smooth(launch), (i % 2 ? -1 : 1) * scale * 49) : home;
      const size = returning ? mix(launchedSize, restingSize(angle), released) : restingSize(angle);
      b.sprite(stone ? STONES[i] : prop, center, size, angle, alpha);
    }
  }
  const curve = scale * (idx % 2 ? -57 : 57);
  const tip = stream(b, a.strong ? active : origin, target, launch ** 1.47, curve, stone ? GEMS[idx] : color, alpha);
  const activeSize = a.index ? mix(restingSize(activeAngle), launchedSize, released) : launchedSize;
  b.sprite(stone ? STONES[idx] : prop, tip, activeSize, activeAngle, alpha);
  b.star(tip, 21 * scale, IVORY, alpha * 0.7);
}

/** Yunxiao inverts the dipper once, sweeping one continuous current from
 * victim to victim. The exclusive's nine ripples tighten into a waterspout. */
export function dipperPose(f: MotionFrame) {
  const { action: a, sweepTarget: target, scale, launch, width, height, hand } = f;
  const ex = a.cast.skillKind === 'exclusive';
  const wide = !!f.arena?.split;
  const size = scale * (wide ? ex ? 126 : 157 : ex ? 102 : 116);
  const origin = shoulder(f, 34);
  const lift = a.index ? 1 : smooth(launch * 1.42);
  // Redirect the stream across ranks instead of pulling the inverted
  // vessel down onto the front row. A tall board leaves space for the
  // emitter above the hand, beneath the allied front rank's HP plate.
  const mid = width * .5;
  const crown = wide ? {
    x: ex ? mix(target.x, mid, .045) : mid + hand * size * .045,
    y: Math.max((f.arena?.top ?? 50) + size * .58 + 7, height * (ex ? .214 : .312)),
  } : {
    x: mid + hand * Math.min(width * .311, size * 1.61),
    y: f.arena ? f.arena.coordinates('player', 4).y - size * .12 : height * .599,
  };
  const center = lerpPoint(origin, crown, lift);
  if (!f.reduced) center.y -= Math.sin(lift * Math.PI) * size * (ex ? .52 : .19);
  const angle = hand * mix(-.17, wide ? ex ? Math.PI : 2.52 : 4.18, lift);
  const lip = extend(center, angle - Math.PI * 0.5, size * 0.11);
  const k = a.index ? 1 : smooth((launch - .37) / .63);
  const tip = a.index ? target : path(lip, target, k, hand * size * (ex ? .047 : .23));
  return { center, angle, lip, tip, size, ex, k };
}

function invertDipper(b: Brush): void {
  const f = b.frame;
  const { action: a, hand, windup, fade, reduced } = f;
  const { prop, color } = a.technique;
  const { center, angle, lip, tip, size, ex, k } = dipperPose(f);
  const alpha = windup * fade;
  const time = reduced ? 0 : a.time;
  const shell = size * (ex ? 1.52 : 1.64);
  b.quad(center, shell, shell, INK, alpha * .56, 0, 1, 6, false);
  b.crest(center, shell * 1.13, color, alpha * .89);
  b.sprite('prop_array_jiuqu', center, shell * .89, -.47 * time, alpha * .78);
  // The stream runs in front of the etched array but behind the lip.
  b.gl.drawProps(b.sprites.splice(0));
  b.quad(center, shell, shell, GOLD, alpha * .39, 0, 1, 6);
  b.sprite(prop, center, size, angle, alpha);
  const length = span(lip, tip);
  if (!k || length < 1 || alpha < .01) return;
  const diameter = Math.min(size * (ex ? 1.58 : 1.04), length * (ex ? 1.72 : .78));
  const heading = bearing(lip, tip);
  b.gl.pushFxQuad((lip.x + tip.x) / 2, (lip.y + tip.y) / 2, length, diameter,
    [...color, alpha], heading, 17, time, hand * (ex ? 2 : f.arena?.split ? 1 : -1), false);
  if (!reduced) {
    const rows = ex ? 9 : 5;
    for (let i = 0; i < rows; i++) {
      const t = ((i + time * 1.26) % rows) / rows;
      const p = lerpPoint(lip, tip, t);
      const radius = diameter * (ex ? .246 - .116 * t : .167);
      const wave = Math.sin(t * Math.PI);
      const direction = heading + Math.PI * .5 * (i % 2 ? 1 : -1);
      const drop = extend(p, direction, radius * (1.36 + wave * .39));
      b.star(drop, size * (.05 + .08 * wave), i % 2 ? WHITE : color, alpha * wave * k, time + i);
    }
  }
  const ring = size * (ex ? 1.23 : .77) * k;
  b.quad(tip, ring, ring * .42, color, alpha * .67, 0, 2, 4);
  b.star(tip, size * .36, IVORY, alpha);
}

/** Red Boy's five chariots form a shallow wedge. The leading horn at
 * (77,24) on an 80 by 64 canvas stays attached to the physical contact. */
function fireChariots(b: Brush): void {
  const { action: a, scale, windup, fade, launch, side, sweepTarget, width, reduced } = b.frame;
  const start = add(b.frame.actor, -side * Math.min(scale * 91, width * 0.17), -27 * scale);
  const tip = a.index ? sweepTarget : path(start, sweepTarget, launch ** 1.58, side * scale * 42);
  const alpha = fade * windup;
  const bounce = reduced ? 0 : Math.sin(launch * Math.PI);
  const roll = -side * (0.27 + 0.22 * bounce);
  const size = scale * (58 + 16 * windup);
  const c = Math.cos(roll), s = Math.sin(roll);
  const center = add(tip, (-side * 37 * c - 8 * s) * size / 80, (-side * 37 * s + 8 * c) * size / 80);
  for (const i of [-2, 2, -1, 1, 0]) {
    const rank = Math.abs(i);
    const w = size * (1 - 0.16 * rank);
    const rawX = center.x + i * size * (0.83 + 0.16 * bounce);
    const x = rank ? Math.max(w * 0.48, Math.min(width - w * 0.48, rawX)) : center.x;
    const y = center.y + rank * size * 0.43 + Math.abs(x - rawX) * 0.76;
    const p = { x, y };
    const rear = add(p, -side * w * 0.31, w * 0.09);
    const tail = add(p, -side * w * (0.96 + 0.22 * bounce), w * 0.49);
    b.beam(tail, rear, RED, alpha * 0.8, w * 0.53, 23.5);
    for (let j = 0; j < (reduced ? 1 : 3); j++) {
      const size = w * (0.68 - j * 0.14);
      const ember = lerpPoint(rear, tail, (j + 0.3) / 3);
      const flick = reduced ? 0 : Math.sin(a.time * 21 + i * 3 + j) * 0.11;
      b.quad(ember, size * 0.8, size * 1.25, j ? RED : GOLD, 0.78 * alpha, -side * (1.98 + flick), 4, 0.09);
    }
    b.sprite(a.technique.prop, p, w, roll + i * 0.08, alpha, false, side < 0);
  }
  b.star(tip, size * 0.28, GOLD, alpha);
}

function elements(b: Brush): void {
  const f = b.frame;
  const { action: a, target, scale, side, launch, windup, fade, reduced } = f;
  const { color, motif, prop, delivery } = a.technique;
  if (motif === 'dipper' && a.strong) return invertDipper(b);
  if (motif === 'convoy') return fireChariots(b);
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
  const size = (a.strong ? b.frame.arena?.split ? 131 : 106 : 61) * scale;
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

export function drawSpell(b: Brush): void {
  const f = b.frame;
  const { action: a, actor, windup, launch, fade, scale, reduced } = f;
  const { delivery, color } = a.technique;
  if (a.strong && !['seal', 'tower', 'chime'].includes(delivery)) {
    const p = shoulder(f, a.support ? 31 : delivery === 'eye' || delivery === 'hound' ? 48 : 19);
    const alpha = fade * windup;
    const diameter = scale * (f.arena?.split ? 309 : 234);
    if (a.grade && a.technique.motif !== 'dipper') b.crest(p, diameter, color, alpha * .88);
    if (!reduced && f.arena?.split && !a.index && launch < .91) {
      // Carry the caster's colour out of its card before the attack is released.
      const link = alpha * (1 - smooth(launch / .91));
      const knee = add(lerpPoint(actor, p, .5), 0, -31 * scale);
      b.beam(actor, knee, color, link * .56, 27 * scale, 23);
      b.beam(knee, p, color, link * .68, 33 * scale, 24);
      b.star(actor, scale * 32, color, link, .46);
      if (a.grade >= 3) {
        for (const s of [-1, 1]) {
          const line = add(p, s * diameter * .274, 0);
          b.beam(add(line, 0, -diameter * .67), line, IVORY, .43 * link, diameter * .06, 13);
        }
      }
    }
  }
  switch (delivery) {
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
}
