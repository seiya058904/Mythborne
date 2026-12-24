import { add, bearing, extend, GOLD, INK, IVORY, RED, span, TAU, type Brush } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { avatarJoint } from './battleTitans';

const PEONY: RGB = [1, .458, .497];

/** A live source is kept through the row change. The lip of the dragon
 * and the real end of each breath are different points. */
export function samadhiPose(f: MotionFrame, source: Point) {
  const { action: a, width, height, windup, launch, sweepTarget: target, reduced, arena } = f;
  const side = arena?.split ? f.side : f.home.x <= width * .5 ? 1 : -1;
  const size = Math.min(width * (arena?.split ? .269 : .423), height * (arena?.split ? .432 : .257));
  const up = smooth(windup);
  const flow = a.index ? 1 : smooth(launch * 1.537);
  const bottom = f.home.y > target.y;
  const altar = arena?.split ? add(source, -side * size * .516, size * .233) :
    lerpPoint(source, { x: width * (.5 - side * .163), y: height * (bottom ? .634 : .214) }, up);
  const heading = bearing(altar, target);
  const angle = side > 0 ? heading : Math.atan2(Math.sin(heading - Math.PI), Math.cos(heading - Math.PI));
  const dip = reduced ? 0 : (1 - flow) * .237 * side;
  const roll = Math.max(-.72, Math.min(.72, angle)) - dip;
  const w = size * (.431 + .569 * up);
  const reach = arena?.split ? .493 + .197 * flow : .275 + .099 * flow;
  const step = Math.min(.604, w * reach / Math.max(1, span(altar, target)));
  const mouth = add(lerpPoint(altar, target, step), 0, -w * ((arena?.split ? .217 : .068) + .12 * (1 - flow)));
  const offset = avatarJoint({ x: 0, y: 0 }, w, roll, side, 128, 96, 123, 48);
  const center = add(mouth, -offset.x, -offset.y);
  const jewel = avatarJoint(center, w, roll, side, 128, 96, 86, 23);
  const impact = lerpPoint(mouth, target, a.index ? 1 : launch ** 1.468);
  return { w, side, altar, center, roll, mouth, jewel, impact };
}

export function drawSamadhi(b: Brush, source: Point): void {
  const f = b.frame;
  const { action: a, windup, fade, launch, reduced } = f;
  const { w, side, altar, center, roll, mouth, jewel, impact } = samadhiPose(f, source);
  const alpha = windup * fade;
  const time = reduced ? 0 : a.time - a.windupAt;
  const tone = a.awakened ? PEONY : RED;
  const seat = add(altar, 0, w * .103);
  b.quad(center, w * 2.17, w * 1.857, INK, alpha, 0, 1, 13, false);
  b.crest(center, w * 1.392, RED, alpha * .876);
  if (a.awakened) {
    // A lamp and its shadow share an axis with the neck. The open lotus
    // rocks outwards while the dragon turns, leaving the mouth unobscured.
    for (let dir = -1; dir <= 1; dir += 2) {
      for (let i = 0; i < 3; i++) {
        const angle = dir * (.11 + .391 * i + .149 * windup) - Math.PI * .5;
        const root = add(seat, 0, .147 * w);
        const flame = extend(root, angle, w * (.572 - .046 * i));
        const stem = lerpPoint(root, flame, .5);
        b.quad(stem, span(root, flame), w * .173, PEONY, alpha, angle, 28, 0, false);
        b.wisp(root, flame, IVORY, alpha, w * .051);
        b.star(flame, w * .119, IVORY, alpha);
      }
    }
    b.quad(seat, w * .822, w * .203, IVORY, alpha, 0, 2, 4);
    for (let j = 0; j < 7; j++) {
      const angle = j * TAU / 7 - time * .788;
      const rim = extend(jewel, angle, w * .288);
      const foot = extend(jewel, angle, w * .132);
      b.quad(lerpPoint(rim, foot, .5), span(rim, foot), w * .092, PEONY, alpha, angle, 28, 0, false);
      b.star(rim, w * .073, IVORY, alpha);
    }
  }
  b.figure('prop_samadhi_dragon', center, w, roll, alpha, side < 0);
  b.figure(a.technique.prop, seat, w * .477, 0, alpha, false);
  const d = span(mouth, impact);
  if (d < 1) return;
  const angle = bearing(mouth, impact);
  const pressure = alpha * (a.index ? 1 : smooth(launch * 2));
  const count = reduced ? 3 : 8;
  const depth = Math.min(w * .088, d * .088);
  const thickness = Math.min(w * .124, d * .58);
  let last = mouth;
  for (let i = 1; i <= count; i++) {
    const z = i / count;
    const phase = z * 6.909 - time * 11.569;
    const offset = depth * Math.sin(Math.PI * z) * Math.sin(phase);
    const fire = extend(lerpPoint(mouth, impact, z), angle + Math.PI * .5, offset);
    const body = thickness * (.783 + .323 * (1 - z));
    b.beam(last, fire, RED, pressure * .863, body * 2.67, 14);
    b.wisp(last, fire, a.awakened ? IVORY : GOLD, pressure * .731, body * .793);
    if (i < count && !reduced) {
      const angleOfFire = angle + Math.PI * .5 + .983 * Math.sin(phase);
      b.quad(fire, body * 1.29, body * 2.67, tone, pressure * .764, angleOfFire, 4, .16);
      if (a.awakened && i % 2 === 0) {
        const spur = extend(fire, angleOfFire, body * 1.329);
        b.quad(spur, body, body * .45, PEONY, pressure, angleOfFire, 28, 0, false);
        b.star(spur, body * .88, IVORY, pressure);
      }
    }
    last = fire;
  }
  b.star(impact, w * .268, IVORY, pressure);
}

/** The leading chariot follows the row through every real hit. The
 * other four arrive in echelon and never cause phantom damage beats. */
export function chariotPose(f: MotionFrame, source: Point) {
  const { width, height, arena, action: a, sweepTarget: goal, windup, launch, reduced } = f;
  const broad = arena?.split;
  const side = broad ? f.side : f.home.x <= width * .5 ? 1 : -1;
  const w = Math.min(width * (broad ? .122 : .217), height * (broad ? .185 : .144)) * (.594 + .406 * windup);
  const up = f.home.y > goal.y ? 1 : -1;
  const stage = broad ? source : lerpPoint(source, { x: width * .5, y: f.home.y }, windup);
  const start = broad ? add(stage, side * w * .629, 0) : add(stage, 0, -up * w * .61);
  const k = a.index ? 1 : launch ** 1.57;
  const rise = reduced ? 0 : Math.sin(k * Math.PI);
  const tip = add(lerpPoint(start, goal, k), 0, -w * .45 * rise);
  const roll = side * (broad ? -.197 + .438 * rise - .107 * windup : -.71 * up);
  const offset = avatarJoint({ x: 0, y: 0 }, w, roll, side, 80, 64, 77, 24);
  const center = add(tip, -offset.x, -offset.y);
  return { tip, w, roll, center, side, up, broad, rise };
}

export function drawFireChariots(b: Brush, source: Point) {
  const f = b.frame;
  const { action: a, windup, fade, reduced, launch, width, height } = f;
  const { tip, w, roll, center, side, up, broad, rise } = chariotPose(f, source);
  const alpha = fade * windup;
  const elapsed = reduced ? 0 : a.time - a.windupAt;
  b.crest(center, w * 2.764, RED, alpha * .876);
  b.quad(center, w * 4.688, w * 3.67, INK, alpha, 0, 1, 12, false);
  for (const i of [-2, 2, -1, 1, 0]) {
    const rank = Math.abs(i);
    const size = w * (1 - rank * .14);
    const dir = Math.sign(i);
    const trail = rank * w * (.747 + .107 * rise);
    const spread = w * i * (.512 + .137 * windup);
    const bend = (height * .446 - center.y) * rank * .417;
    const p = broad ? add(center, -side * trail, spread + bend) : add(center, 1.138 * spread, up * trail * .651);
    if (i) {
      p.x = Math.max(size * .48, Math.min(width - size * .48, p.x));
      p.y = Math.max(height * .173, Math.min(height * .711, p.y));
    }
    const turn = roll + (broad ? side : up) * dir * (.17 + .118 * rise);
    const joint = (x: number, y: number) => avatarJoint(p, size, turn, side, 80, 64, x, y);
    const rear = joint(11, 36);
    const exhaust = joint(-47 - 17 * rise, 36);
    b.beam(exhaust, rear, RED, alpha * .789, size * .787, 23.5);
    b.wisp(exhaust, rear, GOLD, alpha, size * .149);
    for (let j = 0; j < (reduced ? 1 : 3); j++) {
      const heat = lerpPoint(rear, exhaust, (j + .19) / 3);
      const flick = Math.sin(elapsed * 19.372 + i * 2.79 + j) * .113;
      b.quad(heat, size * .423, size * (.937 - j * .121), j ? RED : GOLD, alpha * .8,
        turn - side * (1.781 + flick), 4, .093);
    }
    if (a.awakened) {
      const arch = joint(37, 22);
      const phase = side * (elapsed * 2.17 + rank * .704);
      for (let j = 0; j < (i ? 5 : 9); j++) {
        const angle = phase + j * TAU / (i ? 5 : 9);
        const leaf = extend(arch, angle, size * .556);
        b.quad(leaf, size * .331, size * .163, PEONY, alpha, angle, 28, 0, false);
      }
      b.arc(arch, size * .539, phase, TAU, GOLD, alpha * .706, .042);
    }
    for (const x of [24, 53]) {
      const hub = joint(x, 53);
      const turn = side * (elapsed * 14.5 + launch * 3.9);
      b.arc(hub, size * .215, turn, 4.39, GOLD, alpha, .084);
      b.star(extend(hub, turn, size * .209), size * .103, IVORY, alpha);
    }
    if (i) b.sprite(a.technique.prop, p, size, turn, alpha, false, side < 0);
    else b.figure(a.technique.prop, p, w, turn, alpha, side < 0);
  }
  b.star(tip, w * .28, IVORY, alpha);
}
