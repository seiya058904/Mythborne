import { clamp, lerpPoint, smooth, type MotionFrame, type Point } from './battleMotion';
import { add, bearing, extend, GOLD, INK, IVORY, RED, span, TAU, type Brush } from './battleBrush';
import { thunderMount, whiteBull } from './battleFamiliars';

const ICE: [number, number, number] = [.5, .964, 1];
const COPPER: [number, number, number] = [.8, .272, .042];

function orbit(p: Point, angle: number, r: number, flat: number): Point {
  return add(p, Math.cos(angle) * r, Math.sin(angle) * r * flat);
}

function emblemSize(f: MotionFrame) {
  return f.action.strong ? Math.min(f.width * .34, f.height * (f.arena?.split ? .234 : .194))
    : Math.min(f.width * .21, 78 * f.scale);
}

/** Ao Bing's star canopy opens from the lance. Its seven hanging jewels
 * trail the crown by one fold, then settle over the receiving allies. */
function starCanopy(b: Brush, socket: Point, size: number, alpha: number) {
  const { action, windup, launch, reduced } = b.frame;
  const t = reduced ? 0 : action.time - action.windupAt;
  const opened = reduced ? 1 : smooth(.712 * windup + .598 * launch);
  const width = size * (.468 + .897 * opened);
  const arc = (i: number) => {
    const z = (i - 3) / 3;
    return add(socket, z * width * .5, (.031 + .158 * Math.abs(z) + .043 * Math.sin(i * 2.37 + t * 3.7)) * width);
  };
  for (let i = 0; i < 7; i++) {
    const knot = arc(i);
    const hinge = add(socket, 0, -size * .057);
    const tassel = add(knot, Math.sin(t * 3.78 + i) * size * .043, size * (.132 + .055 * (i % 2)));
    b.wisp(hinge, knot, i % 2 ? ICE : GOLD, alpha, size * .078);
    if (i) b.beam(arc(i - 1), knot, ICE, alpha * .671, size * .045, 12);
    b.wisp(knot, tassel, GOLD, alpha * .871, size * .029);
    b.quad(tassel, size * .057, size * .112, ICE, alpha, 0, 8, 1);
    b.star(knot, size * .117, IVORY, alpha);
  }
  const rim = add(socket, 0, size * .168);
  b.quad(rim, width * 1.131, width * .241, ICE, alpha * .884, 0, 2, 4);
}

/** A coil of water climbs the shaft and breaks at the silver point. */
export function drawTorrent(b: Brush, grip: Point, tip: Point, alpha: number): void {
  const { action, launch, windup, reduced, scale } = b.frame;
  const angle = bearing(grip, tip), length = span(grip, tip);
  const w = scale * (action.strong ? 69 : 31);
  const color = action.technique.color;
  b.beam(grip, tip, color, .65 * alpha, w, 23);
  if (!action.strong) {
    b.arc(tip, w * .68, angle + .41, 1.89, ICE, alpha, .12);
    return;
  }
  const phase = reduced ? .84 : action.time * 8.1;
  if (action.awakened) {
    const size = Math.min(b.frame.width * .476, w * 2.965);
    const flip = Math.cos(angle) < 0;
    const head = extend(tip, angle, -size * (.126 + .143 * launch));
    const neck = extend(head, angle, -size * (123 - 64) / 128);
    b.figure('prop_ice_dragon', neck, size, flip ? angle - Math.PI : angle, alpha, flip);
    b.quad(neck, size * 1.697, size * .99, ICE, alpha * .524, angle, 1, 7);
    for (const dir of [-1, 1]) {
      const antler = extend(neck, angle + Math.PI + dir * .752, size * .547);
      b.wisp(antler, head, ICE, alpha * .923, size * .14);
      b.star(antler, size * .111, IVORY, alpha);
    }
  }
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    const t = .12 + .88 * u;
    const a = u * TAU * 1.63 - phase;
    const point = extend(grip, angle, t * length);
    const size = w * (.36 + .23 * t);
    const p = extend(point, angle + Math.PI / 2, Math.sin(a) * w * (.41 + .23 * u));
    b.quad(p, size * .43, size, i % 2 ? color : ICE, .79 * alpha, angle - .58 * Math.cos(a), 8, 1);
    if (i % 2) b.star(p, size * .42, ICE, alpha);
  }
  for (let i = -1; i <= 1; i += 2) {
    const edge = add(tip, i * Math.sin(angle) * w * .41, -i * Math.cos(angle) * w * .41);
    b.arc(edge, w * (.72 + .24 * launch), angle + i * 1.52, i * 2.316, ICE, alpha * windup, .117, false);
  }
}

/** The wave unfolds from the planted lance to a separate scale canopy above each ally. */
export function drawScales(b: Brush, source: Point): void {
  const f = b.frame;
  const { action, scale, windup, fade, launch, receivers, side } = f;
  const alpha = windup * fade;
  const size = emblemSize(f);
  const angle = -Math.PI / 2 - side * ((1 - windup) * .76 - .17 * smooth(launch));
  const center = add(source, 0, size * .19 * smooth(launch * 3));
  const foot = extend(center, angle, -size * .704);
  b.crest(center, size * 1.74, ICE, alpha);
  if (action.awakened) {
    const socket = extend(center, angle, .744 * size);
    starCanopy(b, socket, size * 1.26, alpha);
  }
  b.sprite(action.technique.prop, center, size * 1.64, angle, alpha);
  b.star(extend(center, angle, .787 * size), size * .25, IVORY, alpha);
  b.quad(foot, size * 2.14, size * .43, ICE, alpha, 0, 2, 4);
  if (launch <= 0) return;
  for (const p of receivers) {
    const end = lerpPoint(foot, p, smooth(launch));
    b.wisp(foot, end, ICE, .86 * alpha, scale * 19);
    if (launch < .48) continue;
    const w = (f.arena?.unitW ?? 94 * scale) * 1.17;
    b.gl.pushFxQuad(end.x, end.y, w, w * 1.28, [...ICE, alpha], 0, 27, launch, .215, false);
    if (action.awakened) {
      const knot = add(end, 0, -w * .424);
      b.quad(knot, w * .614, w * .112, ICE, .866 * alpha, 0, 2, 3);
      b.star(knot, w * .147, GOLD, alpha);
    }
  }
}

/** Horns and a wedge of red-hot earth bracket the broad iron staff. */
export function drawAvalanche(b: Brush, grip: Point, tip: Point, alpha: number): void {
  const { action, launch, reduced, scale, actor, side, home } = b.frame;
  const size = (action.strong ? 99 : 44) * scale;
  const thrust = action.technique.motif === 'stampede';
  const ground = add(actor, 0, (b.frame.arena?.unitH ?? 124 * scale) * .379);
  const edge = add(ground, -side * size * .851, 0);
  b.beam(grip, tip, COPPER, .66 * alpha, size * .72, 22, false);
  b.quad(ground, size * 1.53, size * .32, GOLD, .73 * alpha, 0, 2, 4);
  if (!action.strong) return;
  if (action.awakened) whiteBull(b, tip, alpha);
  b.beam(home, edge, RED, .66 * alpha, size * .378, 22);
  for (const sign of [-1, 1]) {
    const center = add(actor, sign * size * .674, -size * .581);
    const turn = sign * (.36 + .24 * launch);
    b.arc(center, size * .493, turn + Math.PI / 2, -sign * 2.362, INK, alpha, .427, false);
    b.arc(center, size * .493, turn + Math.PI / 2, -sign * 2.317, IVORY, alpha, .268, false);
    b.star(add(actor, sign * size * .173, -size * .221), size * .183, RED, alpha);
  }
  if (reduced) return;
  for (let i = 0; i < 8; i++) {
    const q = (i * .371 + launch) % 1;
    const x = ground.x - side * size * q * (thrust ? 1.63 : .91);
    const y = ground.y - size * Math.sin(Math.PI * q) * (.119 + (i % 4) * .104);
    const d = size * (.08 + (i % 3) * .027);
    b.quad({ x, y }, d, d * 1.34, COPPER, alpha * Math.sin(Math.PI * q), q * i, 12, 0, false);
  }
}

/** Wen Zhong's paired whips share a fulcrum. Each arm strikes once, as
 * signalled by two distinct damage events. The ordinary strike and the
 * wide thunder court throw lightning from the crossed tips instead. */
export function drawThunderCourt(b: Brush, source: Point): void {
  const f = b.frame;
  const { action, windup, fade, launch, target, side, scale, sweepTarget, reduced } = f;
  const { color, motif, prop } = action.technique;
  const size = emblemSize(f);
  const alpha = windup * fade;
  const twin = motif === 'twin_drakes';
  const turn = reduced ? 0 : side * (.293 * (1 - windup) + .163 * launch);
  if (action.strong) b.crest(source, size * 1.99, color, alpha);
  b.quad(source, size * 2.05, size * 2.12, INK, .94 * alpha, 0, 1, 14, false);
  const spread = twin ? smooth(windup * 1.44 - .47) : 0;
  if (action.strong && action.awakened) thunderMount(b, source, alpha);
  b.sprite(prop, source, size, turn, alpha * (1 - spread));
  const joint = add(source, 0, -size * .064);
  for (const sign of [-1, 1]) {
    const head = add(source, (38 * Math.cos(turn) - 16 * sign * Math.sin(turn)) * size / 96,
      (38 * Math.sin(turn) + sign * 16 * Math.cos(turn)) * size / 96);
    const tone = sign < 0 ? GOLD : ICE;
    if (twin) {
      const active = (action.index === 0) === (sign < 0);
      const k = active ? launch ** 2.148 : action.index ? 1 - smooth(launch * 1.531) : 0;
      const grip = add(joint, side * size * -.277, sign * size * .183);
      const angle = bearing(grip, target) + sign * side * (.742 + .871 * spread);
      const raised = extend(grip, angle, size * .923);
      const tip = lerpPoint(raised, !active && action.previousPoint || target, k);
      const center = lerpPoint(grip, tip, .5);
      b.gl.pushFxQuad(center.x, center.y, span(grip, tip), size * .162, [...tone, alpha * spread],
        bearing(grip, tip), 26, k, sign, false);
      b.star(tip, size * .251, IVORY, alpha);
      b.lightning(tip, joint, tone, alpha * .713, size * .372, .56);
      continue;
    }
    const sky = action.strong ? {
      x: sweepTarget.x + sign * size * .315, y: Math.max((f.arena?.top ?? 45) + 8, sweepTarget.y - size * 1.293),
    } : head;
    const terminal = action.index ? sweepTarget : lerpPoint(sky, target, launch ** 1.84);
    b.star(head, size * .229, tone, alpha);
    if (action.strong) b.lightning(head, sky, color, .672 * alpha, 46 * scale, .71);
    if (launch > .015 || action.index) {
      b.lightning(sky, terminal, tone, alpha, (action.strong ? 67 : 42) * scale, 1.184);
      b.star(terminal, size * .235, IVORY, alpha);
    }
  }
}

/** Tang Sanzang's bowl gathers a golden drop, the pilgrim staff carries
 * nine bells and his binding spell tightens a fillet around one head. */
export function drawSutra(b: Brush, source: Point): void {
  const f = b.frame;
  const { action, target, scale, launch, windup, fade, reduced, side, receivers } = f;
  const { motif, prop } = action.technique;
  const time = reduced ? 0 : action.time;
  const alpha = windup * fade;
  const k = smooth(launch), w = emblemSize(f);
  if (action.strong) b.crest(source, w * 1.86, GOLD, alpha);
  b.quad(source, w * 1.81, w * 1.66, GOLD, .648 * alpha, 0, 1, 8);
  const robes = action.strong && action.awakened;
  if (robes) {
    // Two embroidered kāṣāya hems part as the staff or binding leaves.
    b.quad(source, w * 1.96, w * 1.96, GOLD, alpha * .927, -.21 * time, 29, 0, false);
    for (const dir of [-1, 1]) {
      const fold = add(source, dir * w * (.476 + .129 * k), w * (.073 + .11 * k));
      b.quad(fold, w * 1.41, w * .417, RED, alpha,
        Math.PI * .5 - dir * (.32 + .239 * k), 35, time * 4.67 + dir, false);
    }
  }
  if (motif === 'binding') {
    const center = lerpPoint(source, add(target, 0, -w * .192), k);
    const width = w * (1.42 - .687 * k);
    b.sprite(prop, source, w * (1 - .417 * k), -.097 * side, alpha);
    for (let i = 0; i < 3; i++) {
      const p = add(center, 0, (i - 1) * width * (.16 - k * .11));
      b.quad(p, width, width * .379, i === 1 ? IVORY : GOLD, alpha, 0, 2, 4);
    }
    if (robes) {
      const front = add(center, 0, width * .143);
      for (const dir of [-1, 1]) {
        const boss = add(front, dir * width * .102, -width * .046);
        const angle = dir * .786 - Math.PI * .5;
        b.arc(boss, width * .118, angle, dir * 2.943, GOLD, alpha, .258, false);
        b.arc(boss, width * .115, angle - dir * 2.904, dir * 2.737, IVORY, alpha, .204);
        b.star(boss, width * .092, GOLD, alpha);
      }
      b.quad(front, width * .086, width * .094, RED, alpha, 0, 34, 0, false);
    }
    b.star(add(center, 0, width * .151), width * .278, IVORY, alpha);
    return;
  }
  const staff = motif === 'sutra';
  const angle = staff ? -Math.PI / 2 - side * (.362 * (1 - windup) + .124 * k) : -.097 * side;
  const center = add(source, 0, w * .174 * k);
  const head = staff ? extend(center, angle, .624 * w) : add(center, 0, -.262 * w);
  b.sprite(prop, center, w * (staff ? 1.47 : 1), angle, alpha);
  b.star(head, w * .423, IVORY, alpha);
  if (staff) for (let i = 0; i < 9; i++) {
    const p = orbit(center, i * TAU / 9 + time * 1.63, w * (.493 + k * .413), .574);
    b.quad(p, w * .148, w * .148, GOLD, alpha, 0, 2, 3);
    if (robes) b.quad(p, w * .092, w * .092, GOLD, alpha, i, 34, 1, false);
    b.star(p, w * .108, IVORY, alpha);
  }
  if (launch <= 0) return;
  for (const dest of receivers) {
    const drop = add(lerpPoint(head, dest, k), 0, -Math.sin(launch * Math.PI) * 41 * scale);
    b.beam(head, drop, GOLD, alpha * .88, scale * 17, 11);
    b.quad(drop, w * .29, w * .204, GOLD, alpha, bearing(head, drop), 23, 0, false);
    if (staff && k > .6) {
      const d = clamp((k - .6) * 2.5) * w;
      b.quad(drop, d, d * .45, GOLD, alpha, 0, 2, 3);
    }
  }
}
