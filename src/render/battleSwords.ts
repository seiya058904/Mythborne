import { add, bearing, extend, GOLD, INK, IVORY, TAU, type Brush } from './battleBrush';
import { lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { avatarJoint } from './battleTitans';

const RELICS = ['prop_sword_zhuxian', 'prop_sword_luxian', 'prop_sword_xianxian', 'prop_sword_juexian'];
const AURAS: RGB[] = [[.406, .893, 1], [1, .253, .212], [.916, .467, 1], [.193, 1, .649]];

function bladeCourt(f: MotionFrame, source: Point) {
  const { action: a, windup, arena, side, reduced, width, height } = f;
  const exclusive = a.cast.skillKind === 'exclusive';
  const time = reduced ? .22 : a.time - a.windupAt;
  const w = Math.min(width * (arena?.split ? .268 : .403), height * (arena?.split ? .392 : .253));
  const command = !reduced && a.strong ? Math.sin(Math.PI*f.launch) : 0;
  const roll = side * (Math.sin(time * 2.548) * .061 - .054*command);
  const center = arena?.split ? add(source, -side * w * .136, w * (.037 + .146 * (1 - windup))) :
    { x: width * (.5 - side * .137), y: height * .508 };
  center.y -= w * (.027*command + .042*Math.sin(time*2.47));
  const joint = (x: number, y: number) => avatarJoint(center, w, roll, side, 192, 192, x, y);
  return { center, w, roll, exclusive, time, hands: [joint(53, 110), joint(145, 105)], brow: joint(96, 38), eyes: joint(95, 53) };
}

function flight(start: Point, dest: Point, t: number, bend: number, exclusive: boolean, f: MotionFrame) {
  const arc = Math.sin(Math.PI * t) * bend;
  const axis = exclusive ? bearing(start, dest) - Math.PI * .5 : 0;
  const probe = extend(lerpPoint(start, dest, t), axis, arc);
  // The suspended blade must turn above the action scroll. Clamp
  // the bend alone, leaving both the true origin and impact intact.
  const inset = f.width * .047;
  const low = f.arena?.split ? .753 : .804;
  return {
    x: Math.max(Math.min(inset,start.x,dest.x),Math.min(Math.max(f.width-inset,start.x,dest.x),probe.x)),
    y: Math.max(Math.min(f.height*.119,start.y,dest.y),Math.min(Math.max(f.height*low,start.y,dest.y),probe.y)),
  };
}

/** Every straight blade in the atlas has its tip at (93,16), not x=96.
 * During the next blow the previous blade returns hilt-first to its own
 * station. Never assign impact to the phantom swords in the back row. */
export function swordPose(f: MotionFrame, source: Point, i: number, court = bladeCourt(f, source)) {
  const { action: a, side, sweepTarget, windup, launch, reduced } = f;
  const { center, w, exclusive, time } = court;
  const armed = a.strong;
  const count = armed ? 4 : 1;
  const active = i === a.index % count;
  const returning = count > 1 && a.index > 0 && i === (a.index - 1) % count;
  const t = active ? launch ** (exclusive ? 1.21 : 1.557) : returning ? 1 - smooth(launch) : 0;
  const point = returning ? a.previousPoint ?? f.target : active ? f.target : sweepTarget;
  const sign = i < 2 ? -1 : 1;
  const phi = i * TAU / count + Math.PI * .25 + time * .84;
  const slot = !armed ? source : exclusive ?
    add(center, w * (.624 + .189 * windup) * Math.cos(phi), w * .563 * Math.sin(phi)) :
    add(center, side * w * (i - 1.5) * .365, w * (-.452 - .219 * (i === 1 || i === 2 ? 1 : 0) + .049 * Math.cos(time * 4.71 + i)));
  const reach = armed ? w * (.439 + .297 * smooth(2.49 * t)) :
    Math.min(f.width * .248, 119 * f.scale) * (.71 + .29 * windup);
  const rest = !armed ? bearing(source, point) : exclusive ? phi + Math.PI * .5 : Math.PI * .5 + side * (i - 1.5) * .217;
  const tip0 = extend(slot, rest, (armed ? w*.439 : reach) * 45 / 96);
  const arc = reduced ? 0 : armed ? w * (exclusive ? .382 : .238) * sign : side * 42 * f.scale;
  const tip = flight(tip0, point, t, arc, exclusive || !armed, f);
  const near = flight(tip0, point, Math.max(0, t - .071), arc, exclusive || !armed, f);
  const tangent = bearing(near, tip);
  const offset = Math.atan2(Math.sin(tangent - rest), Math.cos(tangent - rest));
  const angle = rest + offset * smooth(t * 4.23);
  // Foreshorten only the hilt as the blade clears the lower rank.
  // The physical tip stays registered during both flight and recall.
  const room = (f.height*.771 - tip.y) / Math.max(.01,-Math.sin(angle));
  const length = armed && f.arena?.split && t > 0 ?
    mix(reach,Math.min(reach,Math.max(w*.32,room)),smooth(t*2.4)) : reach;
  return {
    tip, angle, length, center: extend(tip, angle, -length * 45 / 96),
    tail: extend(tip, angle, -length * .843), active, returning, t,
    origin: tip0, bend: arc, destination: point,
  };
}

export function drawSwords(b: Brush, source: Point) {
  const f = b.frame;
  const { action: a, windup, fade, side, reduced } = f;
  const alpha = windup * fade;
  const court = bladeCourt(f, source);
  const { center, w, roll, exclusive, time, hands, brow, eyes } = court;
  const ascended = a.strong && a.awakened;
  if (a.strong) {
    const radius = w * (ascended ? .825 : .667) * (.776 + .224 * windup);
    const seal = ascended ? add(eyes, 0, w * .041) : center;
    b.quad(center, w * 2.137, w * 2.196, INK, alpha, 0, 1, 12, false);
    b.crest(seal, w * 1.412, a.technique.color, alpha);
    b.sprite('prop_array_sword', seal, radius * 2.002, time * (exclusive ? -.617 : .368),
      alpha * (ascended ? .361 : .822), false);
    if (ascended) {
      b.quad(brow, w * .944, w * .946, a.technique.color, alpha * .516, 0, 1, 8);
      for (const hand of hands) b.quad(hand, w * .433, w * .433, IVORY, alpha * .917, 0, 7, 1);
    }
    // The additional swords are a static aureole; no simulated impacts.
    if (exclusive) {
      const count = ascended ? 12 : 8;
      for (let i = 0; i < count; i++) {
        // The guard points away from the crown in four squads. Each
        // salutes its own blade, without joining the flight to the target.
        const squad = i % 4;
        const angle = squad * TAU / 4 - time*.318 + (Math.floor(i/4)-1)*.26;
        const prime = a.index % 4 === squad;
        const length = w * (prime ? .412 : .286);
        const p = extend(seal, angle, radius * (.822 + (prime ? .097 : 0)));
        b.sprite(RELICS[squad], p, length, angle, alpha * (prime ? .731 : .278), true, false, AURAS[squad]);
      }
    }
  }
  for (let i = 0; i < (a.strong ? 4 : 1); i++) {
    const p = swordPose(f, source, i, court);
    const from = hands[p.tail.x * side < center.x * side ? 0 : 1];
    const tone = a.strong ? AURAS[i] : AURAS[3];
    if (!a.strong) {
      const travel = smooth(p.t * 2.7);
      const guard = extend(p.tail, p.angle, p.length * .169);
      const light = p.length * (.412 + .511 * (1 - travel));
      b.quad(guard, light, light, tone, .82 * alpha, time, 2, 3);
      b.quad(guard, light * 2.01, light * 2.01, tone, .626 * alpha, 0, 1, 6);
      if (travel > 0 && !reduced) {
        for (const dir of [-1, 1]) {
          const near = extend(guard, p.angle + dir * Math.PI * .5, p.length * .189);
          b.wisp(near, p.tip, tone, alpha * travel, p.length * .093);
          b.wisp(extend(near, p.angle, -p.length * .953), near, tone, alpha * travel, p.length * .075);
        }
      }
    }
    if (ascended) {
      b.wisp(from, p.tail, tone, alpha * mix(.727, .269, p.t), w * .074);
      b.star(from, w * .168, tone, alpha);
    }
    if (p.t > .01) {
      if (a.strong && !reduced && !b.quiet && p.active) {
        const via = flight(p.origin, p.destination, p.t*.5, p.bend, exclusive, f);
        const power = alpha * smooth(p.t*4) * (1 - smooth((a.time-a.contactAt)/.146));
        b.ribbon(p.origin, via, p.tip, w*.187, tone, power);
        const charge = extend(p.tip,p.angle,-p.length*.176);
        b.quad(charge,w*.737,w*.192,tone,power*.88,p.angle,1,8);
      }
      const back = extend(p.tail, p.angle, -p.length * .611);
      b.wisp(back, p.tip, tone, alpha * .862, p.length * .169);
      if (!reduced && p.active) {
        for (const dir of [-1, 1]) {
          const feather = extend(back, p.angle + dir * Math.PI * .5, p.length * .163);
          b.wisp(feather, p.tip, dir > 0 ? GOLD : tone, alpha * .778, p.length * .064);
        }
      }
    }
    const id = a.strong ? RELICS[i] : a.technique.prop;
    const opacity = p.active ? alpha : alpha * (p.returning ? .457 + .151*p.t : .671);
    b.figure(id, p.center, p.length, p.angle, opacity, false);
    if (p.active) b.star(p.tip, p.length * .224, IVORY, alpha);
  }
  // The four swords leave the ring *behind* the crown. A path crossing
  // either eye or the mouth must stay occluded until it clears the cape.
  // Only the seals on the hands and the short control thread pass in front.
  if (ascended) b.figure('prop_tongtian_avatar', center, w, roll, alpha, side < 0);
}

/** Only the active blade receives a thread over the body. Keeping the
 * inactive rig behind the cape leaves the eyes free as blades recross. */
export function drawSwordThread(b: Brush, source: Point): void {
  const f = b.frame;
  const court = bladeCourt(f, source);
  const i = f.action.index % 4;
  const p = swordPose(f, source, i, court);
  const from = court.hands[p.tail.x * f.side < court.center.x * f.side ? 0 : 1];
  const alpha = f.fade * f.windup * (1 - .866 * p.t);
  const w = court.w;
  b.star(court.brow, w * .097, GOLD, alpha);
  for (const hand of court.hands) {
    b.quad(hand, w * .177, w * .178, AURAS[i], .547 * alpha, 0, 2, 4);
    b.star(hand, w * (hand === from ? .183 : .141), IVORY, alpha);
  }
  const pull = lerpPoint(from, p.tail, .647);
  b.wisp(from, pull, AURAS[i], alpha * .869, w * .023);
}
