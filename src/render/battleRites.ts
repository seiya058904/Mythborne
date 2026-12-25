import { clamp, lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { add, bearing, extend, GEMS, GOLD, INK, IVORY, span, TAU, type Brush } from './battleBrush';

const JADE: RGB = [.16, .89, .74];
const WATER: RGB = [.179, .751, 1];
const PURPLE: RGB = [.728, .289, 1];
const STONES = ['prop_stone_red', 'prop_stone_gold', 'prop_stone_jade', 'prop_stone_azure', 'prop_stone_violet'];

/** Support skills open a court above the centre aisle. The ring is
 * compressed on phones without changing the endpoints of the gift. */
function ritual(f: MotionFrame, source: Point) {
  const { action: a, windup, launch, scale, fade, reduced, width, height, arena, receivers, target } = f;
  const w = Math.min((arena?.split ? 167 : 152) * scale, width * .394, height * .347);
  const center = { x: Math.min(width - w * .76, Math.max(w * .76, source.x)), y: source.y };
  const alpha = fade * windup;
  const time = reduced ? .19 : a.time - a.windupAt;
  const k = smooth(launch);
  const destinations = receivers.length ? receivers : [target];
  return { w, center, alpha, time, k, destinations, exclusive: a.cast.skillKind === 'exclusive' };
}

function arch(from: Point, to: Point, k: number, height: number): Point {
  return add(lerpPoint(from, to, k), 0, -4 * k * (1 - k) * height);
}

/** The serpent turns to the allies. Its jade brow is at atlas pixel
 * (94,25) inside a 128×112 frame and carries the five threads of life. */
export function earthSerpentPose(f: MotionFrame, origin: Point, size: number) {
  const { windup, launch, reduced, home, width } = f;
  const side = home.x <= width * .5 ? -1 : 1;
  const rise = reduced ? 1 : smooth(windup * 1.096);
  const release = reduced ? 0 : Math.sin(Math.PI * smooth(launch * 1.082));
  const angle = side * ((1 - rise) * -.257 + release * .179);
  const w = size * (.864 + rise * .425 + release * .066);
  const center = add(origin, -side * size * .052, size * (.367 * (1 - rise) + .123 - release * .05));
  const x = side * (94 - 64) * w / 128, y = (25 - 56) * w / 128;
  const jewel = add(center, x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle));
  return { center, w, angle, side, jewel };
}

/** Five fragments form a canopy before separating to reach the living
 * and the fallen. A revival gets gold threads only if the engine issued it. */
export function drawHeavenStones(b: Brush, source: Point): void {
  const f = b.frame;
  const { action: a, windup, reduced } = f;
  const { w, center, alpha, time, k, destinations, exclusive } = ritual(f, source);
  const breath = .69 + .31 * windup;
  const turn = time * .931 - Math.PI * .5;
  const reach = (.244 + .54 * windup) * w;
  const seal = add(center, 0, (exclusive ? -.346 : -.107) * w * k);
  b.quad(seal, w * 2.64, w * 2.64, INK, alpha * .95, 0, 1, 12, false);
  b.sprite('prop_array_five_elem', seal, 1.548 * w * breath, -time * .54, alpha * .427, true);
  const serpent = a.awakened && b.gl.propFrames.prop_earth_serpent ?
    earthSerpentPose(f, center, w) : undefined;
  if (serpent) {
    const p = serpent;
    b.figure('prop_earth_serpent', p.center, p.w, p.angle, alpha, p.side < 0);
    const plinth = add(p.center, 0, p.w * .377);
    b.quad(plinth, w * 1.831, w * .325, JADE, alpha, 0, 2, 4);
    b.quad(plinth, w * 1.529, w * .263, GOLD, alpha, 0, 2, 3);
  } else b.sprite(a.technique.prop, seal, w * .742, -.27 * time, alpha * (1 - .731 * k));
  const crown = STONES.map((_, i) => {
    const p = extend(seal, turn + i * TAU / 5, reach);
    // Unfold the five jewels above the serpent. The first and last
    // pillars clear the eyes even at the narrowest portrait scale.
    const angle = Math.PI * (1.033 + i * .234);
    const span = exclusive ? .79 : .952;
    const arch = extend(seal, angle, w * span);
    return lerpPoint(p, arch, smooth((windup - .32) * 1.43 + k * .25));
  });
  for (let i = 0; i < 5; i++) {
    const start = crown[i], tone = GEMS[i];
    const next = crown[(i + (exclusive ? 1 : 2)) % 5];
    if (!b.quiet && !reduced) {
      const sky = {x: f.width*(.146+.177*i), y:f.height*(.142+.024*Math.sin(i*3.71))};
      const bend = add(lerpPoint(sky, start, .5), w*(i-2)*.155, -w*.163);
      b.ribbon(sky, bend, start, w*.216, tone, alpha*(.75-.57*k));
      const travel = (time*.86 + i*.481 + 1) % 1;
      const bead = add(lerpPoint(sky,start,travel),4*(bend.x-(sky.x+start.x)*.5)*travel*(1-travel),
        -w*.652*travel*(1-travel));
      b.star(bead,w*.165,tone,alpha*Math.sin(Math.PI*travel));
    }
    if (serpent) {
      b.wisp(serpent.jewel, start, tone, alpha * .726, w * .052);
      if (i < 4 || !exclusive) b.wisp(start, next, tone, alpha * .631, w * .036);
    } else if (i < 4 || !exclusive) {
      b.beam(start, next, tone, alpha * .687, w * .092, 11);
      b.beam(start, next, IVORY, alpha * .64, w * .033, 13);
    }
    b.quad(start, w * .484, w * .514, tone, alpha * .784, 0, 1, 4);
    b.star(start, w * .261, tone, alpha);
    b.sprite(STONES[i], start, w * (.162 + .106 * windup), turn * .577 + i * 1.26, alpha);
  }
  if (!k) return;
  for (let i = 0; i < destinations.length; i++) {
    const uid = a.recipientUids[i];
    const revive = a.revivalTargets.has(uid);
    const from = crown[i % 5], to = destinations[i];
    if(uid===a.cast.wardUid && !b.quiet && !reduced) {
      // The paired stream and the last stone trace the actual living bond.
      const dx=to.x-from.x, dy=to.y-from.y;
      const t=(1-Math.sqrt(1-k))*.57;
      b.gl.pushFxQuad(from.x+dx*.5,from.y+dy*.5,Math.hypot(dx,dy),w*.63,
        [...JADE,alpha*.92],Math.atan2(dy,dx),63,t,dx<0?-.54:.54,true);
      const open=smooth((k-.49)*2);
      if(open>0)for(let j=0;j<5;j++) {
        const angle=TAU*j/5+open;
        const at=add(to,w*.29*Math.cos(angle)*open,w*(.18+.11*Math.sin(angle)*open));
        b.quad(at,w*.106,w*.14,GEMS[j],alpha*open,angle,64,j,false);
      }
    }
    const tint = revive ? GOLD : GEMS[i % 5];
    const lift = w * (exclusive ? .368 : .192) * (reduced ? .37 : 1);
    const p = arch(from, to, k, lift);
    const tail = arch(from, to, clamp(k - .266), lift);
    const dim = alpha * (a.responded.has(uid) ? .29 : 1);
    b.wisp(tail, p, tint, dim, w * .151);
    if (reduced || b.quiet) b.beam(from, p, tint, .438 * dim, w * .096, 11);
    else b.ribbon(from, arch(from,to,k*.5,lift), p, w*.119, tint, dim*.95);
    b.star(p, (revive ? .4 : .216) * w, IVORY, dim);
    if (revive && !reduced) {
      for (const dir of [-1, 1]) {
        b.quad(add(p, dir * w * .121, -w * .087), w * .35, w * .127, GOLD, dim, dir * .964 - Math.PI / 2, 28, 0, false);
      }
    }
  }
}

/** A pluck of the real seven-string qin sends a paired wave through each
 * marked foe. Later hits bridge from the last string node, never restart. */
export function drawRiverMap(b: Brush, source: Point): void {
  const f = b.frame;
  const { action: a, windup, launch, target, reduced } = f;
  const { w, center: aisle, alpha, time, exclusive } = ritual(f, source);
  const side = f.side;
  const compact = f.arena && !f.arena.split;
  const center = add(aisle, compact ? -side * Math.min(w * .812, f.width * .216) * windup : 0,
    compact ? w * .363 * windup : 0);
  const tint = a.technique.color;
  const first = !a.index;
  const charge = first ? smooth(launch * 1.234) : 1;
  const angle = side * (-.17 + .073 * Math.sin(time * 3.11));
  const tone = add(center, 0, w * (a.awakened ? .472 : .179) * windup);
  const origin = extend(tone, angle, side * w * .345);
  const radius = w * (.716 + .287 * windup);
  const disc = add(center, 0, a.awakened ? -w * .119 : 0);
  b.quad(disc, radius * 2.9, radius * 2.9, INK, alpha, 0, 1, 18, false);
  if (a.awakened) {
    b.quad(disc, radius * 1.974, radius * 1.974, GOLD, alpha, Math.sin(time) * .26, 36, 0, false);
    b.quad(disc, radius * 1.958, radius * 1.958, tint, alpha * .637, 0, 2, 4);
    b.sprite('prop_array_bagua', disc, radius * .852, time * .734, alpha * .394, true);
  } else {
    b.sprite('prop_array_bagua', disc, radius * 1.76, time * .683, alpha * .867);
  }
  const instrument = w * (1.12 + .269 * windup);
  b.figure(a.technique.prop, tone, instrument, angle, alpha, side < 0);
  for (let i = 0; i < 7; i++) {
    const phi = (i - 3) * .142 + .026 * Math.sin(time * 3.9);
    const tip = extend(origin, phi, side * windup * w * (.29 + .374 * (1 - charge)));
    const start = add(tone, 0, (i - 3) * w * .022);
    b.beam(start, tip, i % 2 ? GOLD : tint, alpha * (.55 - .36 * charge), w * .036, 13);
    if (!reduced && !b.quiet) {
      // A plucked string has fixed ends. Stagger the first seven
      // antinodes above the soundboard from bass to treble.
      const phase = time*(4.2+i*.54) + i*.47;
      const end = add(disc,side*w*(i-3)*.254,-w*(.535+.314*Math.cos(i*.473-1.42)));
      const knee = add(lerpPoint(start,end,.5),w*.079*Math.sin(phase),0);
      b.ribbon(start,knee,end,w*.046,i%2 ? GOLD : tint,alpha*.925);
      b.star(end,w*.119,IVORY,alpha*(.72+.26*Math.sin(phase)));
    }
    if ((i + a.index) % 3 === 0) b.star(tip, w * .111, IVORY, alpha);
  }
  if (!launch && first) return;
  const base = a.previousPoint ?? origin;
  const tip = first ? lerpPoint(origin, target, launch ** 1.28) : f.sweepTarget;
  const pulse = first ? launch : smooth(launch);
  if (exclusive) {
    const tangent = bearing(base, target);
    const count = first ? 7 : 4;
    let last = base;
    for (let i = 1; i <= count; i++) {
      const z = i / count;
      const arc = reduced ? 0 : Math.sin(z * Math.PI) * (.446 + .073 * Math.sin(z * TAU + time * 6)) * w;
      const star = extend(lerpPoint(base, tip, z), tangent - side * Math.PI * .5, arc * pulse);
      b.quad(lerpPoint(last, star, .5), span(last, star) + 1, w * .058, [.251, .311, .642],
        alpha * .934, bearing(last, star), 24, 0, false);
      b.wisp(last, star, tint, alpha * .714, w * .079);
      b.star(star, w * (i === count ? .257 : .148), i % 2 ? IVORY : tint, alpha);
      if (a.awakened && i % 2) b.quad(star, w * .166, w * .166, GOLD, alpha * .812, 0, 2, 3);
      last = star;
    }
  } else {
    b.lightning(base, tip, tint, alpha, w * .28, .826);
    const d = w * (.476 + .424 * pulse);
    b.sprite('prop_array_bagua', tip, d, time * 1.83, alpha * .893, true);
  }
  b.star(tip, w * .273, IVORY, alpha);
}

/** Three layered clear breaths, or a charge of violet pills from the
 * bronze furnace. The source of each particle moves with the actual lid. */
export function drawElixir(b: Brush, source: Point): void {
  const f = b.frame;
  const { action: a, windup } = f;
  const { w, center, alpha, time, k, destinations, exclusive } = ritual(f, source);
  const furnace = a.awakened && b.gl.propFrames.prop_cinnabar_furnace;
  const size = w * (.826 + .169 * windup);
  const fire = furnace ? add(center, 0, w * .182) : center;
  const top = furnace ? add(center, 0, -w * .339) : add(center, 0, -w * .19);
  const colors: RGB[] = exclusive ? [PURPLE, GOLD, PURPLE] : [WATER, IVORY, JADE];
  b.quad(center, w * 2.76, w * 2.76, INK, alpha, 0, 1, 15, false);
  b.sprite('prop_array_bagua', center, size * 1.87, time * .346, alpha * .92);
  if (furnace) {
    b.figure('prop_cinnabar_furnace', center, size, 0, alpha, false);
    b.quad(fire, w, w * .859, GOLD, .947 * alpha, 0, 4, .26);
    const base = add(center, 0, w * .557);
    b.quad(base, w * 1.63, w * .435, GOLD, alpha * .764, 0, 2, 3);
  } else {
    b.figure(a.technique.prop, center, size * 1.246, Math.sin(time) * .117, alpha, false);
  }
  const orbs: Point[] = [];
  for (let i = 0; i < 3; i++) {
    const angle = time * .978 + i * TAU / 3;
    const orb = add(top, Math.cos(angle) * w * .587, (Math.sin(angle) * .287 - .24) * w);
    orbs.push(orb);
    const color = colors[i];
    const span = w * (exclusive ? .142 : .226);
    b.quad(orb, span * 2.87, span * 2.87, color, .86 * alpha, 0, 1, 5);
    b.quad(orb, span, span, color, alpha, 0, 34, 0, false);
    b.arc(top, w * .734, angle, .996, color, alpha * .827, .064);
  }
  for (let i = 0; i < destinations.length && k > 0; i++) {
    const start = orbs[i % 3], tint = colors[i % 3];
    const dest = destinations[i];
    const reach = arch(start, dest, k, w * .256);
    if (exclusive) {
      const tail = arch(start, dest, clamp(k - .294), w * .256);
      b.wisp(tail, reach, PURPLE, alpha, w * .139);
      b.quad(reach, w * .129, w * .129, GOLD, alpha, 0, 34, 0, false);
    } else {
      b.beam(start, reach, tint, alpha * .627, w * .114, 12);
      b.quad(reach, w * .566, w * .319, tint, alpha, 0, 2, 2.76);
      b.star(reach, w * .234, IVORY, alpha);
    }
  }
}

/** Rosary beads stay threaded through the shield release. The stronger
 * protection swings the crescent spade into a horizontal waterline. */
export function drawRosary(b: Brush, source: Point): void {
  const f = b.frame;
  const { action: a, windup, reduced } = f;
  const { w, center, alpha, time, k, destinations, exclusive } = ritual(f, source);
  const tint = a.awakened ? GOLD : WATER;
  const radius = w * (.427 + .341 * windup + .116 * k);
  const aspect = exclusive ? .489 + .371 * (1 - k) : .891;
  const d = radius * 2;
  b.quad(center, d * 1.65, d * 1.65, INK, alpha, 0, 1, 10, false);
  b.quad(center, d * 1.13, d * 1.13 * aspect, tint, alpha, 0, 2, 4);
  b.quad(center, d * 1.084, d * 1.084 * aspect, WATER, .69 * alpha, 0, 2, 3);
  if (a.awakened) b.quad(center, d * 1.39, d * 1.39 * aspect, GOLD, alpha * .917, -time * .457, 29, 0, false);
  if (exclusive) {
    const angle = -1.26 * (1 - k) - .088;
    b.figure('prop_moon_spade', center, w * 1.657, angle, alpha, false);
    b.arc(center, w * .76, angle, 1.31 * k, WATER, alpha, .193);
  } else {
    b.figure(a.technique.prop, center, w * .781, time * .306, alpha, false);
  }
  const ring = (angle: number) => add(center, Math.cos(angle) * radius, Math.sin(angle) * radius * aspect);
  for (let i = 0; i < 9; i++) {
    const phi = i * TAU / 9 + time * .87;
    const p = ring(phi), next = ring(phi + TAU / 9);
    const size = w * (.132 + .073 * windup);
    b.beam(p, next, tint, alpha, size * .317, 11);
    if (a.awakened) {
      b.quad(p, size * 1.38, size * 1.38, GOLD, alpha, 0, 2, 4);
      b.quad(p, size, size, i % 3 ? GOLD : WATER, alpha, phi, 34, 1, false);
    } else b.sprite(a.technique.prop, p, size, phi, alpha);
  }
  if (!k) return;
  for (let i = 0; i < destinations.length; i++) {
    const start = ring(i * TAU / destinations.length + time * .87);
    const p = arch(start, destinations[i], k, reduced ? 0 : .19 * w);
    b.beam(start, p, WATER, alpha * .55, w * .16, 23);
    const height = w * (.32 + .544 * k);
    if (exclusive) {
      b.quad(p, w * .824, height, WATER, alpha * .958, 0, 27, 1, false);
      b.star(p, w * .226, IVORY, alpha);
    } else {
      b.quad(p, w * .758, height, tint, .829 * alpha, 0, 2, 4);
      b.quad(p, w * .652, height * .9, WATER, .678 * alpha, 0, 2, 3);
    }
  }
}
