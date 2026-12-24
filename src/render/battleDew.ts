import { clamp, lerpPoint, smooth, type MotionFrame, type Point } from './battleMotion';
import { add, bearing, GOLD, INK, IVORY, span, type Brush } from './battleBrush';

const WATER: [number,number,number] = [.293, .944, .921];

/** The vessel, branch, first drop and lotus plinth turn about the same
 * point. A wide court leaves the centre aisle open above the allies. */
export function dewPose(f: MotionFrame) {
  const { actor, action, width, height, windup, launch, scale, arena, reduced } = f;
  const wide = arena?.split;
  const left = wide ? f.home.x < width * .5 : f.home.x <= width * .5;
  const side = left ? -1 : 1;
  const size = action.strong ? wide ? Math.min(.171 * width, .27 * height) :
    Math.min(.361 * width, .216 * height) : Math.min(83 * scale, width * .217);
  const shoulder = add(actor, -side * size * .39, -size * .56);
  const center = action.strong ? lerpPoint(shoulder, {
    x: width * (.5 - side * (wide ? .013 : .126)), y: height * (wide ? .412 : .369),
  }, reduced ? 1 : smooth(windup * 1.24)) : shoulder;
  const tilt = reduced ? 0 : side * (.328 * smooth(launch * 1.75) - .135 * windup);
  const w = size * (.66 + .34 * windup);
  const anchor = (x: number, y: number) => {
    const u = (x - 32) * side * w / 64, v = (y - 40) * w / 64;
    return add(center, u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt));
  };
  return { center, tilt, w, side, tip: anchor(52, 47), foot: anchor(24, 72), belly: anchor(24, 51) };
}

/** All tracks leave the willow tip. A drop gathers a little above each
 * card, then the engine's heal event opens the flower on that recipient. */
export function dewStream(start: Point, end: Point, t: number, arch: number, side: number): Point {
  const crest = { x: start.x * .43 + end.x * .57 + arch * .214 * side, y: Math.min(start.y,end.y) - arch };
  return lerpPoint(lerpPoint(start, crest, t), lerpPoint(crest, end, t), t);
}

export function drawDew(b: Brush): void {
  const f = b.frame;
  const { action, receivers, target, fade, launch, scale, windup, reduced } = f;
  const { center, tilt, w, side, tip, foot, belly } = dewPose(f);
  const alpha = windup * fade;
  const strong = action.strong;
  const exclusive = action.cast.skillKind === 'exclusive';
  const release = smooth((launch - .065) / .935);
  const dim = alpha * (1 - .591 * release);
  const time = reduced ? .34 : action.time;
  b.quad(belly, w * 2.74, w * 2.74, INK, alpha, 0, 1, 18, false);
  b.quad(center, w * 1.79, w * 1.94, WATER, .36 * dim, 0, 1, 8);
  if (strong) {
    b.crest(center, 1.76 * w, exclusive ? GOLD : WATER, .67 * dim);
    b.gl.pushFxQuad(foot.x, foot.y - .108 * w, w * 1.09, w * .453, [...WATER, dim], 0, 25,
      windup * .7, exclusive ? 1 : 0, false);
    b.quad(foot, w * 1.94, w * .336, WATER, .67 * dim, 0, 2, 4);
    b.quad(foot, w * 1.36, w * .161, IVORY, .83 * dim, 0, 2, 3);
    for (let i = 0; i < 7; i++) {
      const angle = time * .822 + i * .898;
      const pos = add(foot, Math.cos(angle) * w * .662, Math.sin(angle) * w * .097);
      b.star(pos, w * .123, i % 2 ? IVORY : WATER, dim);
    }
  }
  b.sprite('prop_willow_dew', center, w, tilt, alpha, false, side < 0);
  const size = (strong ? .224 : .288) * w;
  if (release < .37) {
    const d = size * (1 - smooth(release / .37)) * windup;
    b.quad(add(tip, 0, d * .413), d, d * .728, WATER, alpha, Math.PI / 2, 23, 0, false);
  }
  if (release <= 0) return;
  const points = receivers.length ? receivers : [target];
  const since = action.time - action.contactAt;
  for (let i = 0; i < points.length; i++) {
    const uid = action.recipientUids[i];
    const revival = uid && uid === action.revival?.targetUid;
    const reached = action.responded.has(uid);
    const tint = revival ? GOLD : WATER;
    const height = Math.min(w * (1.04 + i * .12), f.height * .256);
    const stem = add(points[i], 0, reached ? 0 : -10 * scale);
    const k = clamp(release * (1 - .035 * (i % 3) * (1 - release)));
    const amount = alpha * (1 - smooth((since - .035 - i * .026) / .187));
    const segments = reduced ? 3 : strong ? 9 : 5;
    const drop = dewStream(tip, stem, k, height, side);
    let head = drop;
    for (let j = 1; j <= segments; j++) {
      const at = Math.max(0, k - j * .79 / segments);
      const tail = dewStream(tip, stem, at, height, side);
      const fade = 1 - j / (segments + 1);
      const thick = (revival ? 15 : 9) * scale * (.31 + fade);
      b.quad(lerpPoint(tail, head, .5), span(tail, head) + 2, thick, tint,
        amount * fade * .82, bearing(tail, head), 24, 0, false);
      if (j === 2 || j === 4) b.star(head, size * .437, IVORY, amount * .82);
      head = tail;
      if (!at) break;
    }
    const d = size * (revival ? 1.21 : .723) * (1 - smooth((since + .013) / .142));
    const before = dewStream(tip, stem, Math.max(0,k - .067), height, side);
    b.quad(drop, d, d * .829, tint, amount, bearing(before, drop), 23, 0, false);
    b.quad(drop, d * 2.27, d * 2.44, tint, amount * .413, 0, 1, 5);
  }
}
