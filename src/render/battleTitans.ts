import { lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { add, bearing, extend, GOLD, INK, IVORY, RED, span, TAU, type Brush, type WeaponPose } from './battleBrush';

const JADE: RGB = [.143, .884, .753];
const COPPER: RGB = [.81, .256, .098];

/** A hand, eye or seal attached to a rotating avatar. Each drawing uses
 * its own original dimensions; mirroring reverses the local x axis. */
export function avatarJoint(center: Point, width: number, roll: number, side: number,
  sourceWidth: number, sourceHeight: number, x: number, y: number): Point {
  const u = (x - sourceWidth * .5) * width * side / sourceWidth;
  const v = (y - sourceHeight * .5) * width / sourceWidth;
  return add(center, u * Math.cos(roll) - v * Math.sin(roll), u * Math.sin(roll) + v * Math.cos(roll));
}

/** Both blades are diagonal, with offset cutting edges. Their centres
 * are solved from the contact pixel, never the bounding box corner. */
export function diagonalAxe(pivot: Point, angle: number, length: number, pangu: boolean): WeaponPose {
  const edge = pangu ? { x: 42 / 96, y: -5 / 96 } : { x: 35 / 80, y: -9 / 80 };
  const handle = pangu ? { x: 78 / 96, y: -34 / 96 } : { x: 65 / 80, y: -34 / 80 };
  const width = length / Math.hypot(handle.x, handle.y);
  const tip = extend(pivot, angle, length);
  const rotation = angle - Math.atan2(handle.y, handle.x);
  const center = add(tip, width * (-edge.x * Math.cos(rotation) + edge.y * Math.sin(rotation)),
    width * (-edge.x * Math.sin(rotation) - edge.y * Math.cos(rotation)));
  return { pivot, tip, center, width, angle: rotation };
}

/** Pangu's right palm grips the base of the haft. The body rises first,
 * then leans into the swing. A row sweep comes from the opposite side of
 * the waist. Consecutive contacts follow a continuous body path. */
export function panguPose(f: MotionFrame, k = f.launch) {
  const { action: a, side, windup, sweepTarget: target, arena, width, height, reduced } = f;
  const wide = arena?.split;
  const exclusive = a.cast.skillKind === 'exclusive';
  const w = Math.min(width * (wide ? .342 : .489), height * (wide ? .478 : .331)) * (.791 + .209 * windup);
  const charge = a.index ? 1 : smooth(k);
  const effort = reduced ? .116 : 1;
  const lean = Math.sin(k * Math.PI) * (a.index ? .217 : 1) * effort;
  const posture = side * ((charge - .682) * .247 - lean * .093) * effort;
  const rest = wide ? width * (.5 - side * .079) : width * (.5 - side * .162);
  const chase = target.x - side * w * .661;
  const guard = w * (exclusive ? .821 : .78);
  const center = {
    x: mix(rest, chase, .16) + side * w * (.072 * charge - .063 * lean),
    y: Math.max(w * .627, Math.min(height - w * .694, mix(wide ? height * .469 : height * .576,
      target.y + (wide ? -.11 : .883) * w, wide ? .24 : .14))) + w * ((1 - windup) * .279 - .084 * lean + charge * .068),
  };
  if (wide) {
    // The shoulders follow a row sweep. Solve horizontal reach from the
    // palm height so the axe stops stretching with every successive slot.
    const hand = avatarJoint(center, w, posture, side, 192, 224, 137, 98);
    const reach = Math.sqrt(Math.max((guard * .55) ** 2, guard ** 2 - (hand.y - target.y) ** 2));
    const step = target.x - side * reach - (hand.x - center.x);
    center.x = mix(rest, step, .782) + side * w * (.027 * charge - .041 * lean);
  }
  center.x = Math.max(.433 * w, Math.min(width - .433 * w, center.x));
  const pivot = avatarJoint(center, w, posture, side, 192, 224, 137, 98);
  const actual = bearing(pivot, target);
  const lift = exclusive ? (wide ? -.738 : .409) : -1.226;
  const angle = side > 0 ? lift : Math.PI - lift;
  const delta = Math.atan2(Math.sin(angle - actual), Math.cos(angle - actual));
  const sweep = a.index ? side * (exclusive ? .19 : -.268) * Math.sin(Math.PI * k) :
    delta * (1 - k ** (exclusive ? 1.644 : 2.451));
  const contact = span(pivot, target);
  const reach = mix(guard, contact, a.index ? 1 : smooth(k)) * (1 - .28 * f.recover);
  const axe = diagonalAxe(pivot, actual + sweep * effort, reach, true);
  return { center, width: w, posture, axe };
}

export function drawTitan(b: Brush, alpha: number, strike: WeaponPose): void {
  const { action: a, windup, launch, side, scale, actor, reduced } = b.frame;
  const ex = a.cast.skillKind === 'exclusive';
  const time = reduced ? .1 : a.time - a.windupAt;
  const pangu = a.technique.motif === 'genesis';
  if (pangu && a.awakened) {
    const pose = panguPose(b.frame);
    const { center, width: w, posture } = pose;
    const nimbus = add(center, -side * w * .086, -w * .24);
    b.quad(center, w * 2.65, w * 2.399, INK, alpha, 0, 1, 16, false);
    b.quad(nimbus, w * 1.916, w * 1.916, ex ? JADE : GOLD, alpha * .772, 0, 1, 12);
    b.crest(nimbus, w * 1.341, GOLD, alpha * .516);
    b.figure('prop_pangu_avatar', center, w, posture, alpha, side < 0);
    const feet = add(center, 0, w * .451);
    b.quad(feet, w * 1.574, w * .291, JADE, alpha * .789, 0, 2, 4);
    if (!reduced && !b.quiet) {
      // Pull two ridges apart. Their gold edge opens during the lift
      // and sheds pieces toward the axe, leaving the centre dark.
      const part = a.index ? 1 : smooth(launch*1.23);
      for (const sign of [-1,1]) for (let i=0;i<4;i++) {
        const ridge = add(feet,sign*w*(.233+i*.087+.093*part),-.114*w);
        const climb = w*(1.112-i*.23)*windup;
        const peak = add(ridge,sign*climb*(.236+.166*part),-climb);
        b.quad(lerpPoint(ridge,peak,.5),span(ridge,peak),w*.226,
          i%2 ? COPPER : JADE,alpha*.891,bearing(ridge,peak),39,i*.51,false);
        const drift = (time*.83 + .33*i + 1) % 1;
        const chip = add(peak,sign*drift*w*.186,-w*.117*drift);
        b.quad(chip,w*.047,w*.066,GOLD,alpha*Math.sin(drift*Math.PI),time*3.45+i,12,0,false);
      }
    }
    for (const dir of [-1, 1]) {
      const from = add(feet, dir * w * .142, 0);
      const to = add(nimbus, dir * w * .396, w * .064 * Math.sin(time * 5));
      b.wisp(from, to, dir === side ? JADE : GOLD, .637 * alpha, w * .219);
    }
  }
  if (!pangu) {
    const line = bearing(actor, strike.tip);
    const w = Math.min(b.frame.width * .31, scale * (a.awakened ? 168 : 105));
    const turn = side * (ex ? -.316 : .58) * (1 - launch);
    const guard = extend(actor, line + side * (ex ? 1.58 : 1.946), w * (.354 + .173 * windup));
    guard.x = Math.max(.716 * w,Math.min(b.frame.width - w * .716,guard.x));
    guard.y = Math.min(b.frame.height * .85 - w * .5, guard.y);
    b.figure('prop_xingtian_shield', guard, w, turn, alpha, false);
    b.quad(guard, w * 1.6, w * 1.53, COPPER, alpha * .74, 0, 1, 8);
    if (a.awakened) {
      // The severed mountain's red stone steps climb behind the shield.
      // Five ribs cast shadows in front of the ember edge.
      for (let i = -2; i <= 2; i++) {
        const rise = w * (1.49 - .269 * Math.abs(i)) * (.552 + .447 * windup);
        const foot = add(guard, i * w * .297, w * .46);
        const peak = add(foot, -side * rise * .26, -rise);
        b.quad(lerpPoint(foot, peak, .5), span(foot, peak), w * .557, COPPER, alpha,
          bearing(foot, peak), 39, time * .74 + i, false);
        b.star(peak, w * .149, GOLD, alpha * .876);
      }
    }
  }
  const tip = strike.tip, tint = pangu ? JADE : RED;
  const r = Math.min(128 * scale, strike.width * .443);
  const heading = bearing(strike.pivot, tip);
  const charged = a.index ? .521 : 1 - .765 * smooth(launch);
  for (let i = 0; i < (ex ? 3 : 5); i++) {
    const phi = heading + (i - (ex ? 1 : 2)) * .429;
    const start = extend(tip, phi, r * (.173 + .716 * windup));
    b.wisp(start, tip, i % 2 ? GOLD : tint, alpha * .767 * charged, r * .291);
  }
  if (ex) {
    b.quad(tip, r * 2.31, r * .484, tint, alpha * .976, 0, 2, 4);
    b.arc(tip, r * .773, -time * 1.41, -2.581, IVORY, .811 * alpha, .047);
  } else {
    for (const dir of [-1, 1]) b.arc(tip, r * .568, time + dir * TAU * .25, dir * 2.39, GOLD, charged * alpha, .058);
  }
}

/** Foreground knuckles occlude the handle only. */
export function drawTitanGrip(b: Brush, alpha: number): void {
  const p = panguPose(b.frame);
  b.sprite('prop_pangu_grip', p.center, p.width, p.posture, alpha, false, b.frame.side < 0);
}
