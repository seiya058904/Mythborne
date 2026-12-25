import { lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { drawSunBow } from './battleHouyi';
import { drawTaiyin, drawThunderWings } from './battleTempest';
import { drawFireChariots, drawSamadhi } from './battleSamadhi';
import { drawSwords } from './battleSwords';
import { drawMandate } from './battleMandate';
import { drawDew } from './battleDew';
import { drawErlang } from './battleErlang';
import { drawBook, drawUndertow, tigerMount } from './battleFamiliars';
import { drawScales, drawSutra, drawThunderCourt } from './battleChampions';
import { drawElixir, drawHeavenStones, drawRiverMap, drawRosary } from './battleRites';
import { add, bearing, extend, GEMS, GOLD, INK, IVORY, span, TAU, WHITE, type Brush } from './battleBrush';

/** In a side-on battle strong spell props unfold in the open air between
 * armies. The same emitter begins beside its owner in a compact column. */
export function shoulder(f: MotionFrame, lift = 19): Point {
  const { actor, width, scale, hand } = f;
  const start = add(actor, hand * Math.min(87 * scale, width * 0.152), -lift * scale);
  if (!f.arena || !f.action.strong) return start;
  if (!f.arena.split) {
    // A wide robe or star dial must open between the two ranks rather
    // than spill over the right edge when its owner is in slot three.
    if (!f.action.support && f.action.technique.delivery !== 'music' &&
      f.action.technique.motif !== 'binding') return start;
    const ranks = lerpPoint(f.arena.coordinates('enemy', 4), f.arena.coordinates('player', 1), .5);
    const spot = { x: width * .5, y: ranks.y - lift * scale * .128 };
    return lerpPoint(start, spot, f.reduced ? 1 : smooth(f.windup * 1.21));
  }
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

const STONES = ['prop_stone_red', 'prop_stone_gold', 'prop_stone_jade', 'prop_stone_azure', 'prop_stone_violet'];

/** Three treasures of Yuqing. Roll the jade sceptre forward, then
 * peel three sparks off its pearl. The last arc ends precisely at the
 * victim. The straight white beam used to obscure that contact. */
function pointRuyi(b: Brush, origin: Point, alpha: number): void {
  const { action: a, target, windup, launch, scale, hand, reduced } = b.frame;
  const time = reduced ? .32 : a.time;
  const tilt = reduced ? 0 : hand * (.853 * (1 - smooth(launch * 2.49)) + .19 * (1 - windup));
  const aim = bearing(origin, target);
  const rotation = aim - tilt;
  const width = Math.min(b.frame.width * .268, 151 * scale) * (.712 + .288 * windup);
  const center = add(origin, 0, -14 * scale);
  // Ruyi pearl in the texture sits at (61,19) in an 80 by 48 sprite.
  const pearl = add(center, (21 * Math.cos(rotation) + 5 * Math.sin(rotation)) * width / 80,
    (21 * Math.sin(rotation) - 5 * Math.cos(rotation)) * width / 80);
  b.figure(a.technique.prop, center, width, rotation, alpha, false);
  const reach = Math.min(span(pearl, target) * .189, width * .562);
  const t = launch ** 1.26;
  const travel = smooth(t * 4.7);
  const charge = 1 - .742 * travel;
  b.quad(pearl, width * 1.28, width * 1.28, GEMS[2], alpha * charge, 0, 1, 12);
  b.quad(pearl, width * .736, width * .736, a.technique.color, alpha * charge, time, 2, 3);
  const line = bearing(pearl, target);
  const point = (k: number, i: number) => {
    const arch = reduced ? 0 : Math.sin(k * Math.PI) * reach * .76 * hand;
    const radius = width * (.333 + .168 * Math.sin(k * Math.PI)) * (1 - smooth((k - .624) * 2.66));
    const ring = time * 6.437 + k * 6.593 + i * TAU / 3;
    const head = extend(lerpPoint(pearl, target, k), line - Math.PI * .5, arch + Math.sin(ring) * radius);
    return extend(head, line, Math.cos(ring) * radius * .649);
  };
  for (let i = 0; i < 3; i++) {
    const tone = i === 0 ? IVORY : i === 1 ? GEMS[2] : GEMS[3];
    const head = point(t, i);
    if (!reduced && t > .01) {
      const tail = point(Math.max(0, t - .33), i);
      b.wisp(tail, head, tone, alpha * .64, width * .152);
      b.lightning(tail, head, tone, alpha * .619, width * .131, .41);
    }
    const d = width * (i === 0 ? .121 : .098) * (1 - .662 * smooth((t - .869) * 7.7));
    b.quad(head, d, d, tone, alpha, 0, 34, 0, false);
    b.star(head, d * 2.82, tone, alpha, 0);
  }
}

function storm(b: Brush): void {
  const { action: a, scale, target, sweepTarget, actor, windup, fade, launch, side, reduced } = b.frame;
  const { prop, color, motif } = a.technique;
  const origin = shoulder(b.frame);
  const alpha = windup * fade;
  const size = (a.strong ? b.frame.arena?.split ? 137 : 104 : 53) * scale;
  if (motif === 'ruyi') return pointRuyi(b, origin, alpha);
  if (motif === 'whips') {
    for (const sign of [-1, 1]) {
      const angle = sign * (0.88 + 0.54 * launch);
      const whip = add(actor, sign * size * 0.46, -size * 0.48);
      b.sprite(prop, whip, size, angle, alpha);
      b.beam(whip, origin, color, 0.78 * alpha, 29, 4);
    }
  } else if (motif !== 'edict' && motif !== 'heaven') {
    const sweep = a.index ? 1 - Math.sin(Math.PI * launch) * 0.39 : smooth(launch);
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
  if (motif === 'heaven' || motif === 'edict') return drawMandate(b, origin, sky, size, alpha);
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



function fallingSeal(b: Brush): void {
  const { action: a, target, launch, scale, windup, fade, side } = b.frame;
  const { color, prop } = a.technique;
  const alpha = windup * fade;
  const size = (a.strong ? 129 : 74) * scale;
  const drop = Math.min(size * 1.08, Math.max(36, target.y - size * 0.62 - 58));
  const center = a.index
    ? add(b.frame.sweepTarget, 0, -drop * Math.sin(Math.PI * launch))
    : add(target, -20 * side * (1 - launch), -drop * (1 - launch ** 2.75));
  const base = add(target, 0, 24 * scale);
  if (a.stars >= 3 && a.strong) b.crest(center, size * 1.91, color, alpha);
  b.quad(base, size * 1.62, size * 0.72, color, 0.68 * alpha, 0, 7, -1);
  for (const sign of [-1, 1]) {
    const offset = sign * size * 0.33;
    b.beam(add(center, offset, 0), add(base, offset, 0), color, 0.59 * alpha, 17, 12);
  }
  b.sprite(prop, center, size * (a.index ? 0.94 : 0.63 + 0.31 * launch), 0, alpha);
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
  if (a.awakened && a.strong && a.cast.deityId === 'zhao_gongming') tigerMount(b, origin, alpha);
  if (motif === 'lasso') return dragonRope(b, origin, alpha);
  const count = 24;
  const clock = a.time * (reduced ? 0.2 : 2.45);
  const idx = a.index % count;
  const radius = scale * (a.strong ? 83 : 37);
  const activeAngle = idx * TAU / count + clock;
  const active = orbit(origin, activeAngle, radius, 0.7);
  const restingSize = (angle: number) => scale * 19 * (1 + 0.23 * Math.sin(angle));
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
      b.sprite(prop, center, size, angle, alpha);
    }
  }
  const curve = scale * (idx % 2 ? -57 : 57);
  const tip = stream(b, a.strong ? active : origin, target, launch ** 1.47, curve, color, alpha);
  const activeSize = a.index ? mix(restingSize(activeAngle), launchedSize, released) : launchedSize;
  b.sprite(prop, tip, activeSize, activeAngle, alpha);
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
  if (a.awakened) {
    // Each star stands at the mouth of a silver tributary. The body of
    // the dipper can turn without detaching any of the nine sources.
    const power = alpha * (.827 - .471 * k);
    for (let i = 0; i < 9; i++) {
      const phi = TAU * i / 9 + time * .61;
      const ring = size * (.668 + .346 * windup);
      const star = orbit(center, phi, ring, .753);
      b.arc(center, ring * .878, phi, .496, [.577, .858, 1], power, .068);
      b.wisp(star, lip, color, power * .677, size * .063);
      b.star(star, size * (.087 + i % 3 * .049), IVORY, alpha);
    }
  }
  const length = span(lip, tip);
  if (!k || length < 1 || alpha < .01) return;
  const diameter = Math.min(size * (ex ? 1.58 : 1.04), length * (ex ? 1.72 : .78));
  const heading = bearing(lip, tip);
  b.gl.pushFxQuad((lip.x + tip.x) / 2, (lip.y + tip.y) / 2, length, diameter,
    [...color, alpha], heading, 17, time, hand * (ex ? 2 : f.arena?.split ? 1 : -1), false);
  if (a.awakened) {
    for (const dir of [-1, 1]) {
      let last = lip;
      const n = reduced ? 7 : 19;
      for (let i = 1; i <= n; i++) {
        const z = i / n;
        const swell = Math.sin(z * Math.PI);
        const cross = Math.sin(z * TAU * (ex ? 2.13 : 1.46) - time * 4.1);
        const strand = extend(lerpPoint(lip, tip, z), heading + dir * Math.PI * .5, diameter * swell * (.219 + cross * .187));
        const width = diameter * (.027 + .024 * swell);
        b.quad(lerpPoint(last, strand, .5), span(last, strand) + 1, width, dir === 1 ? color : GOLD,
          alpha * .768, bearing(last, strand), 24, 0, false);
        if (i % 4 === 1) b.star(strand, diameter * .104, IVORY, alpha);
        last = strand;
      }
    }
  }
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

/** The last lotus petal becomes a spear. In the exclusive attack the
 * same weapon stays in the world as it travels down the column. */
export function godslayerPose(f: MotionFrame, heart: Point, size: number) {
  const { action, launch, windup, reduced, side } = f;
  const pierce = action.cast.skillKind === 'exclusive';
  const continuous = pierce && action.index > 0;
  const target = continuous ? f.sweepTarget : f.target;
  const dir = bearing(heart, target);
  const k = continuous ? 1 : launch ** (pierce ? 1.57 : 1.191);
  const turn = reduced ? 0 : side * (pierce ? .989 : .421) * (1 - smooth(k * 1.26));
  // A vertical spear would run behind the front ally's HP and damage.
  // Bank into the gap, then aim along the tangent into the rear rank.
  const lateral = !reduced && !continuous && f.arena && !f.arena.split &&
      Math.abs(target.x - heart.x) < f.width * .131 ?
    Math.min(f.width * .134, span(heart, target) * .214) : 0;
  const tangent = add(heart, Math.PI * lateral * Math.cos(Math.PI * k), 0);
  const angle = (lateral ? bearing(tangent, target) : dir) - turn;
  const width = Math.min(size * (pierce ? 1.585 : 1.294), f.width * .667) *
    (pierce ? .441 + .559 * windup : .224 + .776 * smooth(launch * 1.413));
  const start = extend(heart, angle, width * (pierce ? .349 : .246));
  const tip = add(lerpPoint(start, target, k), -lateral * Math.sin(Math.PI * k), 0);
  const center = extend(tip, angle, -width * 46 / 96);
  const hand = extend(tip, angle, -width * 78 / 96);
  return { center, hand, tip, angle, width };
}

function godslayer(b: Brush, heart: Point, size: number, alpha: number): void {
  const f = b.frame;
  const { center, hand, tip, angle, width } = godslayerPose(f, heart, size);
  const color = f.action.technique.color;
  const wash: RGB = [1, .116, .447];
  const plume = extend(hand, angle, -width * .53);
  b.beam(plume, tip, color, alpha * .73, width * .429, 23);
  b.wisp(plume, tip, wash, alpha * .88, width * .106);
  for (const side of [-1, 1]) {
    const blade = extend(center, angle + side * 1.237, width * .219);
    b.wisp(blade, tip, wash, alpha, width * .061);
    if (!f.reduced) b.lightning(hand, blade, color, alpha * .723, width * .121, .327);
  }
  b.figure('prop_godslayer', center, width, angle, alpha, false);
  b.star(tip, width * .216, IVORY, alpha);
}

/** A black lotus opens in the empty lane. Its own twelve petals, not
 * twelve extra impacts, form the wheel. One thorn peels away per victim. */
function blackLotus(b: Brush, start: Point, alpha: number): void {
  const f = b.frame;
  const { action: a, width, height, arena, side, scale, target, windup, launch, reduced } = f;
  const time = reduced ? .25 : a.time - a.windupAt;
  // In portrait, open over the caster's own front rank. A wheel in the
  // middle of the screen would conceal the other army's front-row hits.
  const lane = { x: width * .5, y: height * (f.home.y < height * .5 ? .306 : .581) };
  const seat = a.strong && !arena?.split ? lerpPoint(start, lane, windup) : start;
  const size = a.strong ? Math.min(width * (arena?.split ? .213 : .324),
    height * (arena?.split ? .335 : .174)) : 94 * scale;
  const w = size * (.568 + .432 * windup);
  const timeWave = reduced ? 0 : Math.cos(time * 4.27);
  const center = add(seat, 0, w * (.064 + .031 * timeWave));
  const heart = add(center, 0, -w * 4 / 96);
  const ray = bearing(heart, target);
  const bloom = smooth(windup * 1.147);
  const tone: RGB = [1, .193, .595];
  if (a.strong) {
    b.quad(heart, w * 2.974, w * 2.623, INK, alpha * .976, 0, 1, 16, false);
    b.quad(heart, w * 2.626, w * 2.623, tone, alpha * .305, 0, 1, 13);
    b.quad(heart, w * 1.713, w * 1.713, a.technique.color, alpha * .572, -time * .884, 2, 5);
    const radius = w * (.301 + .219 * bloom);
    for (let i = 0; i < 12; i++) {
      const phi = i * TAU / 12 - time * .47;
      const odd = i % 2;
      const length = w * (.704 - .126 * odd + .063 * Math.cos(time * 3 + i));
      const point = extend(heart, phi, radius);
      const petalAngle = phi + side * (.144 + (1 - bloom) * .68);
      b.quad(point, length, length * .42, tone, alpha, petalAngle, 40, i, false);
      if (!odd) {
        const tip = extend(point, petalAngle, length * .471);
        b.star(tip, w * .16, tone, .877 * alpha, .331);
      }
    }
  }
  b.figure('prop_chaos_lotus', center, w, 0, alpha, false);
  if (a.cast.skillKind === 'exclusive') return godslayer(b, heart, w, alpha);
  if (a.strong && a.last) return godslayer(b, heart, w, alpha * smooth(launch * 2.79));
  const k = launch ** 1.341;
  if (k <= .001) return;
  // The point, head and violet vapour turn together, including strikes
  // in the opposite direction in the portrait layout.
  const arc = (a.index % 2 ? 1 : -1) * Math.min(span(heart, target) * .198, w * .425) * side;
  const point = path(heart, target, k, reduced ? 0 : arc);
  const tail = path(heart, target, Math.max(0, k - .42), reduced ? 0 : arc);
  const angle = bearing(tail, point);
  const length = Math.min(w * (a.strong ? .567 : .641), span(heart, point));
  const stem = extend(point, angle, -length);
  const split = Math.sin(k * Math.PI) * .261;
  b.wisp(extend(heart, ray, w * .188), point, tone, .637 * alpha, w * .087);
  b.lightning(tail, point, a.technique.color, alpha, w * .291, .71);
  for (const dir of [-1, 1]) {
    const edge = extend(stem, angle + dir * Math.PI * .5, length * split);
    b.quad(lerpPoint(edge, point, .5), span(edge, point), length * .302, tone, alpha, bearing(edge, point), 40, dir, false);
  }
  b.star(point, w * .211, tone, alpha);
}

function elements(b: Brush): void {
  const f = b.frame;
  const { action: a, target, scale, side, launch, windup, fade, reduced } = f;
  const { color, motif, prop, delivery } = a.technique;
  if (motif === 'dipper' && a.strong) return invertDipper(b);
  const start = shoulder(f);
  if (a.strong && motif === 'curse') return drawUndertow(b, start);
  if (motif === 'lotus') return blackLotus(b, start, windup * fade);
  const size = scale * (a.strong ? 112 : 58);
  const alpha = windup * fade;
  const time = a.time * (reduced ? 0.32 : 1);
  const k = launch ** 1.52;
  const curve = side * scale * (a.strong ? 71 : 29);
  const tip = stream(b, start, target, k, curve, color, alpha);
  const angle = bearing(start, target);
  b.quad(start, size * 1.9, size * 1.7, color, 0.43 * alpha, 0, 1, 4);
  if (delivery === 'fire') {
    b.sprite(prop, start, size * 0.85, Math.sin(time * 5) * 0.17, alpha);
    const count = a.strong ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const fire = orbit(tip, i * TAU / count + time * 5, count > 1 ? size * 0.22 : 0);
      const flameSize = size * 0.56;
      b.quad(fire, flameSize, flameSize, color, alpha * 0.91, -0.11, 4, 0.15);
      b.star(fire, flameSize * 0.45, IVORY, alpha);
    }
  } else if (delivery === 'water') {
    b.sprite(prop, start, size * (motif === 'curse' ? 0.65 : 0.86), motif === 'tide' ? angle : -side * (0.18 + 0.56 * launch), alpha);
    const count = a.strong ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const offset = i - (count - 1) * 0.5;
      const source = add(start, offset * 18 * scale, -offset * 11 * scale);
      const destination = add(tip, offset * 28 * scale * (1 - launch), 0);
      b.beam(source, destination, color, 0.68 * alpha, size * 0.51, 23.5);
    }
    if (motif === 'dipper' || motif === 'curse') {
      const ring = size * (1.48 - 0.53 * launch);
      b.quad(tip, ring, ring * 0.56, color, 0.64 * alpha, 0.22 * Math.sin(time), 7, -1);
    }
    b.star(tip, size * 0.31, IVORY, alpha);
  } else if (delivery === 'music') {
    b.sprite(prop, start, size * 1.3, -0.21, alpha);
    if (a.strong) b.sprite('prop_array_bagua', start, size * 1.57, time * 0.48, 0.57 * alpha, true);
    for (let i = -3; i <= 3; i++) {
      const source = add(start, 0, (i * 5 + Math.sin(time * 17 + i) * 4) * scale);
      const dest = add(tip, 0, i * 4 * scale);
      b.beam(source, dest, i % 2 ? GOLD : color, 0.41 * alpha, 8, 11);
    }
  } else if (delivery === 'void') {
    const sizeNow = size * (1.4 - 0.76 * launch);
    b.beam(start, tip, INK, alpha, 51 * scale, 37, false);
    b.quad(tip, sizeNow, sizeNow, INK, alpha * 0.9, 0, 1, 5, false);
    b.quad(tip, sizeNow, sizeNow * 0.58, color, 0.76 * alpha, time * 1.92, 2, 4.5);
    if (motif === 'abyss') {
      const crystal = size * (.8 + .21 * windup - .44 * k);
      b.quad(start, crystal * .55, crystal, color, alpha, 0, 60, 0, false);
      if (!reduced && a.strong) {
        // Two halves close over the target on the contact frame.
        const half = size * .38 * Math.sin(Math.PI * k);
        for (const sign of [-1, 1]) {
          const end = add(tip, sign * half, 0);
          b.wisp(start, end, [.96,.31,1], .89 * alpha, scale * 10);
          b.quad(end, size * .18, size * .48, color, alpha * k, sign * (1-k), 60, 0, false);
        }
      }
    } else b.sprite(prop, start, size, 0.2 * side, alpha);
  } else {
    b.sprite(prop, start, size, -0.13, alpha);
    b.sprite(motif === 'taiji' ? 'prop_array_bagua' : 'prop_array_five_elem', tip, size * 1.25, -time * 0.9, alpha * 0.8, true);
    b.star(tip, size * 0.43, color, 0.86 * alpha);
    if (motif === 'insight') b.sprite('prop_third_eye', tip, size * 0.77, 0, alpha);
  }
}

/** The apricot flag plants at the base of its staff, pixel (13,107). */
function unfurlStandard(b: Brush, origin: Point, alpha: number): void {
  const { action: a, scale, windup, launch, reduced, receivers, hand } = b.frame;
  const { prop, color } = a.technique;
  const time = reduced ? 0 : a.time;
  const rise = reduced ? 0 : 18 * smooth(launch * 3);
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
  if (a.awakened) {
    for (const dir of [-1, 1]) {
      const staff = add(planted, dir * size * (.386 + windup * .324), -size * .743);
      b.sprite(prop, staff, size * .836, dir * .423, alpha * .923, false, dir < 0);
      const spot = add(staff, dir * size * .268, -size * .654);
      b.star(spot, size * .283, IVORY, alpha);
    }
  }
  b.figure(prop, center, size, angle, alpha, hand < 0);
  b.star(finial, size * 0.24, IVORY, alpha, time);
  if (launch <= 0) return;
  for (const dest of receivers) {
    const k = smooth(launch);
    const sweep = lerpPoint(planted, dest, k);
    const tip = add(sweep, 0, -14 * scale * Math.sin(launch * Math.PI));
    b.beam(planted, tip, color, 0.46 * alpha, 20 * scale, 12);
    const radius = size * (0.16 + k * 0.51);
    b.quad(tip, radius, radius * 1.06, color, 0.89 * alpha, Math.PI / 4, 7, 1);
    b.star(tip, size * 0.29, IVORY, alpha);
    if (a.awakened) b.sprite('prop_talisman_seal', tip, size * .33, -hand * .102, alpha * (1 - .76 * k));
  }
}

function blessing(b: Brush): void {
  const { action: a, target, scale, windup, fade, launch, reduced, receivers } = b.frame;
  const { color, prop, motif } = a.technique;
  const center = shoulder(b.frame, 31);
  const alpha = windup * fade;
  if (motif === 'apricot') return unfurlStandard(b, center, alpha);
  if (a.strong && motif === 'stones') return drawHeavenStones(b, center);
  if (motif === 'prayer') return drawRosary(b, center);
  if (motif === 'taiji') return drawElixir(b, center);
  const size = (a.strong ? b.frame.arena?.split ? 131 : 106 : 61) * scale;
  const time = a.time * (reduced ? 0.18 : 1);
  const ward = a.technique.delivery === 'ward';
  const stone = motif === 'stones';
  const k = smooth(launch);
  b.quad(center, size * 2.2, size * 2.2, color, alpha * 0.46, 0, 1, 5);
  if (ward) {
    b.quad(center, size * 1.85, size * 1.85, color, 0.61 * alpha, -time * 0.38, 7, 1);
    if (motif === 'decree') {
      if (a.awakened) {
        const half = size * (.42 + .324 * windup);
        for (const dir of [-1, 1]) {
          const staff = add(center, dir * half, -size * (.327 - k * .18));
          b.sprite('prop_apricot_banner', staff, size * .645, dir * .221, alpha, false, dir > 0);
        }
      }
      b.sprite('prop_taiji_scroll', center, size * (1 + .56 * windup), 0, alpha);
    }
  }
  b.sprite(prop, center, size * (ward ? 0.67 : 0.87), Math.sin(time * 2.3) * 0.1, alpha);
  const count = stone ? 5 : 3;
  for (let i = 0; i < count; i++) {
    const angle = i * TAU / count + time * 2.55;
    const start = orbit(center, angle, size * 0.73, ward ? 0.74 : 1);
    const dest = receivers.length ? receivers[i % receivers.length] : target;
    const end = extend(dest, angle, size * 0.36);
    const pos = add(lerpPoint(start, end, k), 0, -Math.sin(launch * Math.PI) * size * 0.52);
    if (stone) b.sprite(STONES[i], pos, 22 * scale, angle, alpha);
    else b.star(pos, 26 * scale, IVORY, alpha);
    if (launch > 0) b.beam(start, pos, stone ? GEMS[i] : color, 0.53 * alpha, 14, 11);
  }
  if (launch <= 0) return;
  for (const dest of receivers) {
    const tip = path(center, dest, k, 22 * scale);
    b.beam(center, tip, color, alpha * 0.66, ward ? 20 : 35, ward ? 12 : 22);
    if (motif === 'decree') b.sprite(prop, tip, size * .34, -.362 * (1 - k), alpha * (1 - .71 * k));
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
  if (a.technique.motif === 'dew') return drawDew(b);
  if (a.technique.motif === 'samadhi' && a.strong) return drawSamadhi(b, shoulder(f, 21));
  if (a.technique.motif === 'convoy') return drawFireChariots(b, shoulder(f, 15));
  if (a.technique.motif === 'wings') return drawThunderWings(b,shoulder(f,22));
  if (a.technique.motif === 'fan') return drawTaiyin(b,shoulder(f,23));
  if (a.strong && a.technique.motif === 'insight') return drawBook(b, shoulder(f, 48));
  if (delivery === 'eye' || delivery === 'hound') return drawErlang(b);
  if (delivery === 'blade') return drawSwords(b, shoulder(f));
  if (a.cast.deityId === 'tang_sanzang') return drawSutra(b, shoulder(f, 28));
  if (a.cast.deityId === 'wen_zhong') return drawThunderCourt(b, shoulder(f, 35));
  if (a.technique.motif === 'scales') return drawScales(b, shoulder(f, 24));
  if (a.strong && !['seal', 'tower'].includes(delivery)) {
    const p = shoulder(f, a.support ? 31 : 19);
    const alpha = fade * windup;
    const diameter = scale * (f.arena?.split ? 309 : 234);
    if (a.technique.motif !== 'dipper' && a.cast.deityId !== 'yuanshi' && delivery !== 'arrow') {
      b.crest(p, diameter, color, alpha * .88);
    }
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
    case 'music': a.strong ? drawRiverMap(b, shoulder(f)) : elements(b); break;
    case 'arrow': drawSunBow(b); break;
    case 'orb': sphere(b); break;
    case 'bolt': storm(b); break;
    case 'tower': fallingSeal(b); break;
    case 'heal':
    case 'ward': blessing(b); break;
    default: elements(b);
  }
}
