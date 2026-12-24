import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { add, bearing, extend, GOLD, INK, IVORY, span, TAU, type Brush } from './battleBrush';
import { avatarJoint } from './battleTitans';

const INDIGO: RGB = [.371, .191, .883];
const JADE: RGB = [.364, .922, .946];

export const MANDATE_GRIP = [124, 106] as const;

/** Yuanshi channels his pearl into a real standard, whose ferrule is
 * held at atlas (36,96). The bolt originates in its uppermost eyelet. */
export function imperialPose(f: MotionFrame, source: Point) {
  const { action: a, arena, windup, width, height, side, launch, reduced } = f;
  const edict = a.technique.motif === 'edict';
  const w = Math.min(width * (arena?.split ? .317 : .453), height * (arena?.split ? .429 : .291)) * (.772 + .228 * windup);
  const t = reduced ? 0 : a.time - a.windupAt;
  const rising = reduced ? 0 : a.index ? .46 * Math.sin(Math.PI * launch) : 1 - smooth(launch * 1.367);
  const center = arena?.split ?
    add(source, -side * w * .221, w * (.107 + .098 * rising)) :
    { x: width * (.5 - side * .131), y: height * .578 };
  const roll = side * (-.063 * rising + Math.sin(t * 3.06) * .026);
  const grip = avatarJoint(center, w, roll, side, 168, 188, ...MANDATE_GRIP);
  const orb = avatarJoint(center, w, roll, side, 168, 188, 38, 91);
  // Keep the wide brocade outside the eye line even at maximum recoil.
  const angle = side * (edict ? .487 + .217 * rising : .716 - .269 * rising);
  const size = a.awakened ? w * .527 : w * .614;
  const mast = a.awakened ? grip : add(source, -side * size * .269, size * .47);
  const flag = extend(mast, angle - Math.PI * .5, size * 40 / 72);
  const eyelet = extend(mast, angle - Math.PI * .5, size * 88 / 72);
  return { center, w, roll, grip, orb, angle, size, flag, eyelet, edict, t };
}

/** Distant jagged branches pass through the corridor between files.
 * Only the last segment turns towards the selected victim. */
function splitBolt(b: Brush, origin: Point, size: number, alpha: number) {
  const { action: a, target, launch, side, reduced } = b.frame;
  const first = a.index === 0;
  const offset = side * Math.min(size * .18, Math.abs(target.x - origin.x) * .29);
  const drop = target.y - origin.y;
  const joints = [origin, add(origin, offset * .76, drop * .32),
    add(origin, -offset * .43, drop * .39), add(origin, offset * .61, drop * .66),
    add(origin, offset * .17, drop * .77), target];
  const advance = launch ** 1.32 * (joints.length - 1);
  let tip = origin;
  for (let i = 0; i < advance; i++) {
    const z = joints[i];
    const next = lerpPoint(z, joints[i + 1], Math.min(advance - i, 1));
    b.lightning(z, next, INDIGO, alpha, size * (first ? .387 : .286), 1.03 - .064 * i);
    b.wisp(z, next, a.technique.color, alpha * .648, size * .099);
    b.star(z, size * (first ? .117 : .077), IVORY, alpha, .53);
    if ((i === 1 || i === 3) && (first || a.grade >= 2) && !reduced) {
      const end = add(z, -side * size * (i === 1 ? .64 : .41), size * .29);
      const bend = add(lerpPoint(z, end, .57), -side * size * .08, -size * .09);
      b.lightning(z, bend, a.technique.color, .82 * alpha, size * .181);
      b.lightning(bend, end, INDIGO, .78 * alpha, size * .134, .66);
    }
    tip = next;
  }
  return tip;
}

/** The decree draws a twin spiral column. Both filaments and the jade
 * core converge onto the same point only at the end of the downbeat. */
function twinBolt(b: Brush, sky: Point, size: number, alpha: number) {
  const { action: a, target, launch, reduced } = b.frame;
  const t = reduced ? 0 : a.time - a.windupAt;
  const angle = bearing(sky, target);
  const k = launch ** 1.29;
  const tip = lerpPoint(sky, target, k);
  const colors = [GOLD, JADE];
  const radius = size * (a.index ? .139 : .204);
  const width = radius * (1.722 + .434 * k);
  b.quad(lerpPoint(sky, tip, .5), span(sky, tip), width, INDIGO, alpha, angle, 30, k, false);
  for (let i = 0; i < 2; i++) {
    let last = sky;
    const segments = reduced ? 4 : 12;
    for (let j = 1; j <= segments; j++) {
      const z = j / segments;
      const bend = Math.sin(Math.PI * z * k) * Math.sin((z * k * 2.18 + t * .671) * TAU + i * Math.PI);
      const p = extend(lerpPoint(sky, tip, z), angle + Math.PI * .5, radius * bend);
      b.quad(lerpPoint(last, p, .5), span(last, p) + 1, size * .052, colors[i], alpha, bearing(last, p), 24, 0, false);
      if (j % 3 === 0) b.star(p, size * .126, colors[i], alpha);
      last = p;
    }
  }
  return tip;
}

export function drawMandate(b: Brush, source: Point, sky: Point, size: number, alpha: number): void {
  const f = b.frame;
  const { action: a, launch, side, windup, reduced } = f;
  const { color, prop } = a.technique;
  const { center, w, roll, angle, size: flagWidth, flag, eyelet, edict, t } = imperialPose(f, source);
  const origin = a.awakened ? center : source;
  const d = w * (a.awakened ? 1.461 : 1.332);
  b.crest(origin,d * 1.116,color,alpha * .784);
  b.quad(origin, w * 2.174, w * 2.194, INK, alpha, 0, 1, 13, false);
  b.sprite(edict ? 'prop_array_liangyi' : 'prop_array_bagua', origin, d, -t * .344, alpha * .734);
  if (a.awakened) {
    b.figure('prop_yuanshi_avatar', center, w, roll, alpha, side < 0);
    const base = add(center, 0, w * .432);
    b.quad(base, w * 1.562, w * .317, JADE, .92 * alpha, 0, 2, 4);
  }
  b.figure(prop, flag, flagWidth, angle, alpha, side < 0);
  if (a.awakened) b.sprite('prop_yuanshi_grip', center, w, roll, alpha, false, side < 0);
  const crown = { x: eyelet.x, y: sky.y - size * .092 };
  const live = alpha * (.53 + .393 * launch);
  b.lightning(eyelet, crown, color, live, size * .203, .769);
  const shift = reduced ? 0 : .044 * Math.sin(t * 8);
  let last = crown;
  for (const [k, bend] of [[.22, -.105], [.32, .044], [.39, -.123], [.68, -.064], [.71, -.144], [1, 0]]) {
    const next = add(lerpPoint(crown, sky, k), 0, size * (bend + Math.sin(k * Math.PI) * shift));
    b.lightning(last, next, edict ? JADE : INDIGO, live, size * (.097 + k * .059), .87);
    last = next;
  }
  b.star(crown, size * .227, color, live, .57);
  if (edict) {
    const d = Math.min(size * (.361 + .613 * windup), Math.max(27, (sky.y - (f.arena?.top ?? 44)) * 1.844));
    b.sprite('prop_array_liangyi', sky, d, t * .77, alpha);
    b.quad(sky, size * 1.73, size * .686, GOLD, alpha, 0, 2, 3);
  } else {
    b.quad(sky, size * 1.76, size * .43, INK, alpha * .84, -.07, 5, .86, false);
    b.quad(sky, size * 1.46, size * .33, color, alpha * .81, -.05, 2, 4);
  }
  b.star(sky, size * (.16 + launch * .11), IVORY, alpha, .62);
  if (launch <= .01) return;
  const tip = edict ? twinBolt(b, sky, size, alpha) : splitBolt(b, sky, size, alpha);
  // The first bolt is the strongest appointed strike, all other bolts
  // keep a smaller base even when the last one closes the sequence.
  const power = (!a.index ? 1.126 : a.last ? .782 : .641) * size;
  b.quad(tip, power * 1.7, power * 1.15, INDIGO, alpha * .85, 0, 1, 5);
  b.quad(tip, power, power * .274, color, alpha * .89, -.08, 2, 4);
  b.star(tip, power * .392, IVORY, alpha);
}

export function drawJadePearl(b: Brush, source: Point) {
  const f = b.frame;
  const { w, eyelet, orb, t, edict } = imperialPose(f, source);
  const alpha = f.windup * f.fade;
  const size = w * .131;
  b.quad(orb, size * 1.477, size * 1.478, edict ? GOLD : JADE, .827 * alpha, 0, 2, 4);
  b.star(orb, size * 1.168, IVORY, alpha, .172 * t);
  b.star(eyelet, w * .173, JADE, alpha);
  for (let i = 0; i < 3; i++) {
    const angle = t * 2.378 + i * TAU / 3;
    const ring = size * (.836 + .213 * f.launch);
    b.arc(orb, ring, angle, 1.677, JADE, .847 * alpha, .074);
    b.star(extend(orb, angle, ring), size * .311, GOLD, alpha);
  }
}
