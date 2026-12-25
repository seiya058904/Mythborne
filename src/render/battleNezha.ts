import { clamp, lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { add, bearing, extend, GOLD, INK, IVORY, RED, span, TAU, type Brush } from './battleBrush';

const JADE: RGB = [.18,.937,.802];
const PEARL: RGB = [.923,1,.986];

/** Seven calyx lights gather on the upper arc. Each spear thrust consumes
 * one flame and the final flame opens into a lotus on the contact point. */
function sevenLights(b: Brush, center: Point, w: number, alpha: number, sash: boolean) {
  const { action, reduced, launch, side, windup } = b.frame;
  const t = reduced ? 0 : action.time;
  const count = sash ? 0 : action.index + (action.phase === 'approach' ? 0 : 1);
  if (sash) b.quad(center, w * 1.78, w * 1.78, JADE, alpha * .655, t, 29, 0, false);
  for (let i = 0; i < 7; i++) {
    const angle = (i - 3) * .429 - Math.PI / 2 + side * .157 * Math.sin(t * 3);
    const by = .58 + .036 * Math.sin(t * 4 + i) + .057 * windup;
    const bud = extend(center, angle, by * w);
    const lit = i >= count;
    const power = lit ? alpha * (i === count && !sash ? .98 : .852) : alpha * .265;
    const petal = w * (lit ? .22 : .089);
    b.quad(bud, petal, petal * .698, lit ? JADE : GOLD, power, angle, 28, 0, false);
    if (lit) b.quad(bud, petal * .621, petal * .244, PEARL, power * .671, angle, 28, 0, false);
    if (!reduced && !b.quiet && lit) {
      const spin = Math.sin(i + 2 * t) * .141;
      const tip = extend(bud, angle + spin, w * (.203 + launch * .078));
      b.beam(bud, tip, JADE, power * .536, w * .05, 15);
      b.star(tip, w * .057, PEARL, power, angle);
    }
  }
}

function silk(b: Brush, a: Point, z: Point, depth: number, alpha: number, side: number, width = .97): void {
  const length = span(a, z);
  if (length < 1 || alpha < .01) return;
  const p = lerpPoint(a, z, .5);
  b.gl.pushFxQuad(p.x, p.y, length, Math.min(length * .65, depth), [...b.frame.action.awakened ? JADE : RED, alpha],
    bearing(a, z), 18, b.frame.reduced ? 0 : b.frame.action.time, side * width, false);
}

/** The spinning spokes are a solid sprite. A broken outer arc follows
 * each rim and leaves a short, tapering trail in the direction of travel. */
function wheels(b: Brush, p: Point, spacing: number, diameter: number, alpha: number, roll: number): void {
  const { side, reduced, action, launch } = b.frame;
  const time = reduced ? 0 : action.time;
  const motion = reduced ? 0 : Math.sin(launch * Math.PI);
  for (const s of [-1, 1]) {
    const hub = extend(p, roll, spacing * s);
    const theta = time * 9 * side + s * .53;
    const w = diameter * (s === side ? 1 : .91);
    const tail = add(hub, -side * w * (.86 + motion * .61), w * (.108 + s * .16));
    b.beam(tail, hub, action.awakened ? JADE : RED, .87 * alpha, w * .56, 23);
    b.quad(hub, w * 1.61, w * 1.52, GOLD, .49 * alpha, 0, 1, 5);
    if (!reduced) {
      b.arc(hub, .57 * w, theta, side * 2.31, GOLD, alpha, .12);
      b.arc(hub, .62 * w, theta + Math.PI, side * 1.9, action.awakened ? JADE : RED, alpha, .09);
    }
    b.sprite('prop_wind_fire_wheel', hub, w, theta, alpha);
  }
}

export function drawWindWheels(b: Brush, alpha: number): void {
  const { actor, launch, action, home, side, scale, arena } = b.frame;
  const size = Math.min((action.strong ? 65 : 45) * scale, (arena?.unitH ?? 125) * .51);
  const feet = add(actor, 0, (arena?.unitH ?? scale * 125) * .301);
  wheels(b, feet, size * .59, size, alpha, actor.roll * .6);
  // The ordinary lunge does not summon the full six-armed apparition.
  if (!action.strong && launch > .02) {
    const trail = add(lerpPoint(home, actor, .65), -side * size, 0);
    silk(b, add(actor, -side * size * .46, size * .22), trail, size * 1.14,
      alpha * smooth(launch * 4), side, .75);
  }
}

// Pixel coordinates shared with the DOM cut-in, in the 192 × 168 artwork.
export const TRINITY_MOUNTS = { spear: [129, 108], ring: [42, 116] } as const;

/** Each pose is built in the 192 × 168 apparition's own space, then
 * projected once. The near fingers, spear and ring cannot drift apart. */
export function trinityPose(f: MotionFrame, k: number) {
  const { action, side, reduced, width, height, sweepTarget: target, arena, windup } = f;
  const wide = arena?.split;
  const outgoing = action.index % 2 === 0 ? 1 : -1;
  // Draw, hold briefly at full tension, then release. The third pair
  // descends on the last victim instead of repeating the first feint.
  const recoil = action.index ? k < .39 ? smooth(k / .39) : 1 - ((k - .39) / .61) ** 2.16 : 1 - k ** 2.32;
  const motion = reduced ? .21 : 1;
  const pull = recoil * motion;
  const ceiling = (arena?.top ?? 48) + 4;
  const w = (wide ? Math.min(width * .289, height * .468) : Math.min(width * .553, height * .32))
    * (.73 + .27 * windup) * (1 - .087 * f.recover);
  const lastDive = action.last && action.index ? pull : 0;
  const bank = action.index ? Math.sin(Math.PI * k) * motion : 0;
  const roll = side * (.067 - outgoing * pull * .267 + .082 * lastDive);
  const center = wide ? {
    x: width / 2 + .24 * (target.x - width * (.5 + side * .232)) - side * w * (.052 + .269 * pull),
    y: height * .44 + .19 * (target.y - height * .5) + w * (.15 * (1 - windup) + .094 * pull * outgoing - .069*lastDive),
  } : {
    x: width / 2 - side * w * (.231 + .041 * pull + .106*bank*outgoing),
    y: height * .522 + w * (.126 * (1 - windup) - .079 * pull),
  };
  const anchor = (x: number, y: number) => {
    const dx = (x - 96) * w / 192 * side, dy = (y - 84) * w / 192;
    return add(center, dx * Math.cos(roll) - dy * Math.sin(roll), dx * Math.sin(roll) + dy * Math.cos(roll));
  };
  const pivot = anchor(...TRINITY_MOUNTS.spear);
  const reach = span(pivot, target);
  const arc = wide ? (action.last ? .797 : .691) : .407;
  const angle = bearing(pivot, target) - side * outgoing * arc * pull;
  const desired = mix(reach, Math.min(w * .76, reach * .71), recoil) * (1 - .45 * f.recover);
  // The raised spear can be longer than the margin above the enemy row.
  // Foreshorten it on the way in while preserving the exact contact.
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const maxY = sin < 0 ? (pivot.y - Math.min(target.y - 4, ceiling)) / -sin : (height - pivot.y) / sin;
  const maxX = cos < 0 ? (pivot.x - 2) / -cos : (width - 2 - pivot.x) / cos;
  const length = Math.max(0, Math.min(desired, maxX, maxY));
  const shaft = length * 96 / (94 - 16);
  return {
    avatar: center, w, roll, pivot, angle, width: shaft, pull, outgoing,
    center: extend(pivot, angle, shaft * 32 / 96), tip: extend(pivot, angle, length),
    ring: anchor(...TRINITY_MOUNTS.ring), silk: anchor(161, 68), feet: anchor(96, 151),
    crown: anchor(96, 60), knot: anchor(21, 54),
  };
}

export function drawTrinity(b: Brush): void {
  const f = b.frame;
  const { action, windup, launch, fade, side, reduced } = f;
  const p = trinityPose(f, launch);
  const { w, avatar, crown, ring, feet } = p;
  const alpha = fade * smooth(windup * 1.22);
  const time = reduced ? 0 : action.time;
  const heel = add(feet, 0, w * .084);
  const halo = alpha * (1 - (action.index ? .35 : .34 * launch));
  b.quad(heel, w * 1.21, w * .24, INK, .76 * alpha, 0, 1, 4, false);
  b.quad(crown, w * .98, w * .98, INK, alpha * .9, 0, 1, 2, false);
  b.quad(crown, w * 1.63, w * 1.51, action.awakened ? JADE : RED, halo * .38, 0, 1, 6);
  b.crest(crown, w * 1.06, GOLD, halo * .52);
  if (action.awakened) sevenLights(b, crown, w * .883, alpha, false);
  else for (let i = 0; i < 12; i++) {
    const angle = TAU * (i / 12) + time * .21;
    const petal = extend(crown, angle, w * .395);
    b.quad(petal, w * .156, w * .359, i % 2 ? GOLD : RED, halo * .53, angle + Math.PI / 2, 8, 1);
  }
  const sash = add(p.knot, -side * w * (.312 + .09 * p.pull), w * .165);
  if (!reduced && !b.quiet) {
    // Two long hems turn against the wind wheels. The outer cloth
    // follows the bank, the inner edge lags behind the shoulder.
    for (const dir of [-1, 1]) {
      const fold = Math.sin(time*7 + dir) * .063;
      const end = add(avatar, -side*w*(.947 + .17*p.pull), w*(dir*.248 + fold));
      const bend = add(avatar, -side*w*.567, w*(dir*.417 + fold + p.roll*.235));
      const anchor = dir < 0 ? p.knot : ring;
      b.ribbon(end, bend, anchor, w*.171, dir < 0 ? RED : action.awakened ? JADE : GOLD, alpha);
      for (let i=0; i<5; i++) {
        const travel = (time*1.168 + i*.2 + 1.1) % 1;
        const chip = add(bend, -side*w*(travel*.534), w*(fold + dir*.115*Math.sin(travel*5+i)));
        const d = w*(.046 + .043*(i%2));
        b.quad(chip,d,d*.51, i%2 ? GOLD : PEARL, alpha*Math.sin(Math.PI*travel),
          dir*.55 + time*2+i,28,0,false);
      }
    }
  }
  silk(b, p.silk, sash, w * .461, .94 * alpha, side, 1.04);
  silk(b, p.silk, add(sash, side * w * .186, -.273 * w), w * .389, .92 * alpha, -side, .77);
  b.arc(crown, w * .463, .24 + time, 2.98, GOLD, .86 * halo, .051);
  b.arc(crown, w * .464, .24 + Math.PI + time, 2.98, GOLD, .86 * halo, .051);
  wheels(b, feet, w * .187, w * .259, alpha, p.roll * .41);
  const spear = () => b.sprite('prop_fire_spear', p.center, p.width, p.angle, alpha);
  if (!f.arena?.split) spear();
  b.figure('prop_nezha_avatar', avatar, w, p.roll, alpha, side < 0);
  // A 19 / 64 centreline radius puts the upper-right edge in the
  // left fist near (63, 106) while the ring hangs free of the armour.
  b.sprite('prop_universe_ring', ring, w * .403, -time * 2.1, alpha);
  if (!reduced && !b.quiet && launch > .23) {
    const sample = (k: number) => trinityPose(action.sample(f.home, f.target, f.width, f.height, false, f.arena, k),k);
    const tail = Math.max(0,launch - .294);
    const lag = sample(tail);
    const delta = Math.atan2(Math.sin(p.angle - lag.angle), Math.cos(p.angle - lag.angle));
    const radius = span(p.pivot, p.tip);
    const power = alpha * (1-smooth((action.time-action.contactAt)/.142));
    b.ribbon(lag.tip,sample((launch+tail)*.5).tip,p.tip,w*.165,action.awakened ? JADE : RED,power);
    b.arc(p.pivot, radius, p.angle, delta, action.awakened ? JADE : RED, .61 * power, .125);
    b.arc(p.pivot, radius * .954, p.angle, delta, IVORY, .91 * power, .046);
    if (f.arena?.split) b.sprite('prop_fire_spear', lag.center, lag.width, lag.angle, power * .24, true, false, GOLD);
  }
  if (f.arena?.split) spear();
  b.sprite('prop_nezha_grip', avatar, w, p.roll, alpha, false, side < 0);
  b.star(ring, w * .14, GOLD, alpha);
  b.star(p.tip, w * (.093 + .064 * launch), IVORY, alpha, p.angle);
}

function bindTarget(b: Brush, p: Point, turn: number, alpha: number): void {
  const { scale, arena, reduced, action } = b.frame;
  const h = arena?.unitH ?? 136 * scale, w = arena?.unitW ?? h * .79;
  if (turn <= 0 || alpha <= .02) return;
  const width = w * (1.47 - .20 * turn);
  b.gl.pushFxQuad(p.x, p.y, width, h * .88, [...action.awakened ? JADE : RED, alpha], .083, 19,
    reduced ? 0 : action.time, turn, false);
  b.quad(add(p, 0, h * .381), width, width * .29, GOLD, .76 * alpha, 0, 2, 4);
}

/** The same leader runs down the entire column. A winding starts on the
 * first contact and stays there as the free end flies to the second. */
export function sashPose(f: MotionFrame) {
  const { action: a, actor, side, scale, arena, sweepTarget, launch, width } = f;
  const grip = add(actor, side * (arena?.unitW ?? 86 * scale) * .41, scale * -17);
  const release = a.index ? 1 : smooth(launch);
  const crown = arena?.split ? { x: width * .492, y: f.height * .367 } : {
    x: width * (.5 + side * .354), y: f.height * .495,
  };
  const source = lerpPoint(grip, crown, f.windup);
  const start = a.previousPoint ?? source;
  const target = a.previousPoint ? f.target : sweepTarget;
  const beat = a.index ? smooth(launch) : release;
  const sweep = Math.sin(beat * Math.PI) * (f.reduced ? .09 : 1);
  const bend = arena?.split ? 0 : side * Math.min(.121 * width, scale * 76);
  const tip = add(lerpPoint(start, target, beat), sweep * bend, -sweep * scale * (arena?.split ? 79 : 24));
  return { grip, source, start, tip, release };
}

export function drawBinding(b: Brush): void {
  const f = b.frame;
  const { action: a, windup, launch, scale, fade, reduced, side } = f;
  const { source, start, tip, grip, release } = sashPose(f);
  const alpha = windup * fade;
  const time = reduced ? 0 : a.time;
  const w = scale * (f.arena?.split ? 166 : 99);
  drawWindWheels(b, alpha);
  b.crest(source, w * 1.53, GOLD, alpha * (1 - .8 * release));
  if (a.awakened) sevenLights(b, source, w, alpha * (1 - .29 * release), true);
  silk(b, grip, source, w * .69, alpha, side);
  if (a.previousPoint) {
    silk(b, source, start, w * .87, alpha, side);
    bindTarget(b, start, clamp(.59 + .77 * launch), alpha);
  }
  silk(b, start, tip, w * (a.index ? .5 : .87), alpha, a.index ? -side : side);
  const wrapped = clamp(.093 + (a.time - a.contactAt) / .167);
  if (launch >= 1) bindTarget(b, f.target, wrapped, alpha);
  const roll = side * (-.69 + .47 * release + .083 * Math.sin(time * 7));
  b.sprite('prop_huntian_silk', source, w * (1 - .52 * release), roll, alpha);
  const rim = w * (.51 + release * .156 - .24 * wrapped);
  b.sprite('prop_universe_ring', tip, rim, time * side * 6, alpha);
  if (a.awakened) b.quad(tip, rim * 1.464, rim * 1.464, JADE, alpha, -time, 29, 0, false);
  b.arc(tip, rim * .59, -time * 4, 2.44, IVORY, .79 * alpha, .102);
  b.star(tip, rim * .431, GOLD, alpha);
}
