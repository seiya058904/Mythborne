import { add, bearing, extend, GOLD, INK, span, type Brush } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { avatarJoint } from './battleTitans';

const SKY: RGB = [.269, .676, 1];
const JADE: RGB = [.232, .926, .657];
const SNOW: RGB = [.783, .956, 1];

function aisle(f: MotionFrame, source: Point) {
  if (f.arena?.split || !f.action.strong) return source;
  const player = f.home.y > f.target.y;
  const row = f.arena?.coordinates(player ? 'player' : 'enemy', 1);
  const point = { x: f.width * .5, y: (row?.y ?? f.height * (player ? .567 : .326)) + (player ? 1 : -1) * f.height * .068 };
  return lerpPoint(source, point, smooth(1.224 * f.windup));
}

/** Conversions use the registered 80×64 fan, not a tight cropping
 * rectangle. Its handle is the pivot through every change in rotation. */
export function fanPose(f: MotionFrame, source: Point) {
  const { action: a, side, width, height, arena, scale, launch, windup, reduced } = f;
  const ex = a.cast.skillKind === 'exclusive';
  const time = reduced ? 0 : a.time - a.windupAt;
  const wide = arena?.split;
  const size = a.strong ? Math.min(width * (wide ? .222 : .347), height * (wide ? .354 : .219)) : 109 * scale;
  const w = size * (.724 + .276 * windup);
  const turn = a.index ? 1 - Math.sin(launch * Math.PI) * .097 : smooth((launch - .084) * 1.64);
  const arc = ex ? .358 - 1.78 * turn : -1.416 + 1.644 * turn;
  const roll = side * (Math.atan2(44, 60) + (reduced ? -.39 : arc + .041 * Math.cos(time * 4.737)));
  const center = add(aisle(f, source), a.strong && wide ? -side * w * .183 : 0, 0);
  const pivot = add(center, -side * w * (.29 + .051 * (1 - turn)), w * (ex ? .061 : .128));
  const handle = avatarJoint({ x: 0, y: 0 }, w, roll, side, 80, 64, 11, 56);
  const body = add(pivot, -handle.x, -handle.y);
  const leaf = avatarJoint(body, w, roll, side, 80, 64, 71, 12);
  const knot = avatarJoint(body, w, roll, side, 80, 64, 27, 41);
  return { center, pivot, body, leaf, knot, w, roll, turn, ex };
}

/** Carry the gale towards this hit only. Four curved strokes narrow to
 * the leading edge, so the array-clearing cut reads differently from a
 * broad hurricane even before the HP bars move. */
export function drawTaiyin(b: Brush, source: Point): void {
  const f = b.frame;
  const { action: a, side, target, windup, launch, fade, reduced } = f;
  const { center, pivot, body, leaf, knot, w, roll, turn, ex } = fanPose(f, source);
  const alpha = windup * fade;
  const time = reduced ? 0 : a.time - a.windupAt;
  const cold = a.strong && a.awakened;
  const ray = bearing(pivot, leaf);
  if (a.strong) {
    b.quad(center, w * 2.549, w * 2.53, INK, alpha * .91, 0, 1, 14, false);
    b.crest(center, w * 1.618, JADE, alpha * .781);
    if (cold) {
      const moon = add(center, -side * w * .219, -w * .091);
      const size = w * (1.122 + .225 * windup);
      b.quad(moon, size, size, JADE, alpha * .879, -time * .227, 42, 1, false);
      for (const d of [-1, 1]) b.arc(moon, size * .554, time * .66 + d * Math.PI * .5, d * 2.68, SKY, alpha * .677, .038);
    }
    const cut = side * (ex ? -1.91 : 1.83) * Math.sin(Math.PI * turn);
    if (!reduced) {
      b.arc(pivot, w * .924, ray, cut, JADE, alpha * .813, .154);
      b.arc(pivot, w * 1.041, ray, cut * .73, GOLD, alpha * .637, .047);
    }
  }
  b.figure(a.technique.prop, body, w, roll, alpha, side < 0);
  b.star(knot, w * .115, GOLD, alpha);
  const k = launch ** (a.index ? 1.13 : 1.374);
  if (k <= .004) return;
  const axis = bearing(pivot, target);
  const start = lerpPoint(knot, leaf, .684);
  const length = Math.min(span(start, target) * .202, w * .33);
  const curve = (z: number, shift: number) => {
    const swell = Math.sin(z * Math.PI);
    const tide = ex ? 1 : .583 + .52 * Math.sin(z * 7.738 - time * 4.654);
    const radius = (side * .556 + shift * tide) * length;
    return extend(lerpPoint(start, target, z), axis + Math.PI * .5, swell * radius);
  };
  const tip = curve(k, 0);
  const tail = curve(Math.max(0, k - .138), 0);
  const angle = bearing(tail, tip);
  const r = w * (ex ? .449 : a.strong ? .278 : .237);
  const sweep = (ex ? 1.887 : 2.565) * side;
  const guard = extend(tip, angle, -r);
  b.arc(guard, r, angle + sweep * .5, sweep, ex ? SNOW : JADE, .974 * alpha, ex ? .139 : .196);
  if (a.strong) {
    b.arc(guard, r * .86, angle + sweep * .433, sweep * .866, GOLD, .876 * alpha, .041);
    b.arc(guard, r * .739, angle + sweep * .376, sweep * .79, JADE, .667 * alpha, .056);
  }
  if (!reduced) {
    const count = a.strong ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const shift = (i - (count - 1) * .5) * (ex ? .199 : .384);
      let last = curve(Math.max(0, k - .763), shift);
      const tone = cold && i === 0 ? GOLD : i % 2 ? JADE : SNOW;
      for (let j = 1; j <= 8; j++) {
        const z = Math.max(0, k - .763 * (1 - j / 8));
        const p = curve(z, shift);
        const width = w * .048 * (j / 8);
        b.wisp(last, p, tone, alpha * (.171 + .73 * (j / 8)), width);
        if (i === 1 && j % 3 === 0) b.quad(p, w * .099, w * .047, JADE, alpha * .841, bearing(last, p), 28, 0, false);
        last = p;
      }
    }
  }
  b.star(tip, w * .147, SNOW, alpha);
}

/** Two wing tips, one gem. The bolt that hits must be rooted in a
 * named socket. A chain leaves the last contact, not the old sky port. */
export function stormPose(f: MotionFrame, source: Point) {
  const { action: a, width, height, windup, arena, scale, launch, side, target, reduced } = f;
  const ex = a.cast.skillKind === 'exclusive';
  const t = reduced ? 0 : a.time - a.windupAt;
  const active = (a.index % 2 ? -1 : 1) * side;
  const size = a.strong ? Math.min(width * (arena?.split ? .342 : .529), height * (arena?.split ? .489 : .284)) : 126 * scale;
  const w = size * (.714 + .286 * windup);
  const lift = a.index ? .079 * Math.sin(Math.PI * launch) : .147 * (1 - smooth(launch));
  const roll = reduced ? 0 : side * (ex ? -.22 : .117) * Math.sin(3.72 * t) - active * lift;
  const base = aisle(f, source);
  const center = add(base, 0, w * (.106 * (1 - windup) + .037 * Math.cos(t * 6.973)));
  const joint = (x: number, y: number) => avatarJoint(center, w, roll, 1, 96, 64, x, y);
  const pearl = joint(48, 35);
  const wings = [joint(11, 6), joint(85, 6)];
  const bank = wings[active < 0 ? 0 : 1];
  const chain = ex && a.previousPoint;
  const angle = bearing(pearl, target) - side * (reduced ? 0 : 1.12 * (1 - smooth(launch * 1.836)));
  const rod = extend(pearl, angle, w * .622);
  const bolt = chain || (!a.strong ? rod : ex ? pearl : bank);
  const skip = arena?.split ? Math.min(f.width * .107, scale * 95) : Math.min(width * .155, scale * 135);
  // Approach down the empty lane instead of crossing the card first.
  const portX = target.x + (arena?.split ? -side : Math.sign(bank.x - target.x) || 1) * skip;
  const portY = arena?.split ? Math.max(height * .215, target.y - height * .327) : Math.max(64, target.y - height * .209);
  const port = { x: Math.max(23, Math.min(width - 23, portX)), y: portY };
  const elbow = arena?.split ? bolt : { x: port.x, y: bolt.y - height * .029 };
  const t0 = a.strong && !ex ? arena?.split ? .424 : .491 : 0;
  const cross = arena?.split ? 0 : t0 * .349;
  const k = launch ** 1.176;
  const approach = t0 > 0 && k < t0;
  const sweeping = k < cross;
  const source2 = !t0 || sweeping ? bolt : approach ? elbow : port;
  const tip = sweeping ? lerpPoint(bolt, elbow, k / cross) : approach
    ? lerpPoint(elbow, port, (k - cross) / (t0 - cross)) : lerpPoint(source2, target, (k - t0) / (1 - t0));
  return { center, w, pearl, wings, bank, bolt, port, roll, tip, source2, approach, ex, rod, elbow, sweeping };
}

export function drawThunderWings(b: Brush, source: Point): void {
  const f = b.frame;
  const { action: a, windup, launch, fade, side, reduced } = f;
  const p = stormPose(f, source);
  const { center, w, roll, tip, wings, pearl, ex } = p;
  const alpha = windup * fade;
  const time = reduced ? 0 : a.time - a.windupAt;
  if (a.strong) {
    b.quad(center, w * 2.19, w * 1.821, INK, alpha * .916, 0, 1, 13, false);
    b.crest(pearl, w * 1.178, SKY, alpha * .682);
    for (let i = 0; i < 2; i++) {
      const anchor = wings[i];
      const dir = i === 0 ? -1 : 1;
      const tone = i === 0 ? JADE : SKY;
      const armed = anchor === p.bank;
      b.quad(anchor, w * .426, w * .426, tone, alpha * (armed ? .67 : .31), 0, 1, 12);
      b.star(anchor, w * (armed ? .171 : .132), SNOW, alpha);
      if (a.awakened) {
        const radius = w * (.561 + .126 * windup);
        for (let j = 0; j < 7; j++) {
          const theta = roll - Math.PI * .5 + dir * (.854 + j * .202 + .061 * Math.sin(time * 4.27 + j) * windup);
          const feather = extend(pearl, theta, radius * (1 - j * .059));
          const quill = extend(pearl, theta, w * .188);
          b.quad(lerpPoint(quill, feather, .5), span(quill, feather), w * (.147 - j * .006),
            tone, alpha, bearing(quill, feather), 43, dir, false);
          b.star(feather, w * .077, j % 2 ? tone : GOLD, .96 * alpha, theta);
          if (!reduced && armed && j % 2) b.lightning(anchor, feather, tone, alpha * .697, w * .113, .63);
        }
      }
    }
    b.lightning(wings[0], wings[1], SKY, alpha * (.31 + .237 * windup), w * .273, .58);
  }
  if (!a.strong) {
    const axis = bearing(pearl, p.rod);
    const pommel = extend(pearl, axis, -w * .277);
    b.quad(lerpPoint(pommel, p.rod, .5), span(pommel, p.rod), w * .151, GOLD, alpha, axis, 44, 1, false);
    b.lightning(wings[0], p.rod, JADE, alpha * .799, w * .184, .516);
    b.lightning(wings[1], p.rod, SKY, alpha * .769, w * .211, .724);
    b.star(p.rod, w * .259, GOLD, alpha);
  }
  b.figure(a.technique.prop, center, w, roll, alpha, false);
  if (launch <= .003) return;
  if (a.strong && !ex && !p.sweeping && !f.arena?.split) {
    b.lightning(p.bolt, p.elbow, GOLD, alpha * .711, w * .133, .916);
  }
  if (!p.approach && a.strong && !ex) {
    b.lightning(p.elbow, p.port, GOLD, alpha * .646, w * .189, .91);
    b.star(p.port, w * .18, SNOW, .876 * alpha);
    b.quad(p.port, w * .426, w * .082, SKY, .725 * alpha, side * .211, 2, 4);
  }
  const surge = (a.index && ex || p.approach) ? .861 : 1;
  const core = ex ? SKY : a.index % 2 ? GOLD : SNOW;
  const life = alpha * (1 - smooth((a.time - a.contactAt) / .194));
  b.lightning(p.source2, tip, core, life, w * surge * (a.strong ? .364 : .258), 1.146);
  if (!reduced && a.strong && !p.approach) {
    const mid = lerpPoint(p.source2, tip, .447);
    const elbow = extend(mid, bearing(p.source2, tip) + Math.PI * .5, w * .129 * side);
    b.lightning(p.source2, elbow, SKY, .62 * life, w * .116, .567);
    b.lightning(elbow, tip, SKY, .72 * life, w * .127, .557);
  }
  b.star(tip, w * .15, core, life);
}
