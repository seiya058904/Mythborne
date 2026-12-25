import { clamp, lerpPoint, smooth, type MotionFrame, type Point } from './battleMotion';
import { add, bearing, extend, GOLD, INK, IVORY, RED, span, type Brush } from './battleBrush';

type Shaft = { tip: Point; center: Point; angle: number; w: number; flight: number; alpha: number; index: number };

function flightFraction(progress: number, i: number) {
  return clamp(progress / (i + 1)) ** 1.21;
}

function curve(start: Point, end: Point, a0: number, a1: number, flight: number, bend: number) {
  const turn = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
  const angle = a0 + turn * smooth(flight * 1.16);
  const arc = Math.sin(flight * Math.PI) * bend;
  const tip = extend(lerpPoint(start, end, flight), a1 + Math.PI / 2, arc);
  return { angle, tip };
}

/** The recurve, its two string nocks and the arrow tail all share one
 * local basis. A column attack lets the same three arrows continue from
 * the last impact. A kill may shorten either set of contacts. */
export function sunBowPose(f: MotionFrame) {
  const { action: a, windup, launch, target, actor, width, height, scale, arena, hand } = f;
  const first = a.piercedPoint ?? target;
  const column = a.hits.findIndex(h => h.targetUid !== a.hits[0]?.targetUid);
  const step = a.index - (a.piercedPoint ? column : 0);
  const shots = a.cast.skillKind === 'ultimate' ? 3 : 1;
  const size = a.strong ? arena?.split ? Math.min(.27 * height, .173 * width) :
    Math.min(width * .318, height * .189) : Math.min(83 * scale, width * .207);
  const origin = add(actor, hand * size * .58, -size * .154);
  const sign = f.home.x <= width * .5 ? 1 : -1;
  const center = a.strong ? lerpPoint(origin, {
    x: width * (arena?.split ? .5 - sign * .036 : .5),
    y: height * (arena?.split ? .46 : .553),
  }, f.reduced ? 1 : smooth(windup * 1.58)) : origin;
  const angle = bearing(center, first);
  const w = size * (.77 + .23 * windup) * (1 - .061 * f.recover);
  const limb = extend(center, angle, -w * 14 / 64);
  const top = extend(limb, angle - Math.PI / 2, w * 29 / 64);
  const bottom = extend(limb, angle + Math.PI / 2, w * 29 / 64);
  const draw = extend(limb, angle, -w * .561 * windup);
  const reach = span(draw, first);
  // The feather must pass the relaxed string before the arrowhead can
  // reach a close enemy. The tail drives the string until that happens.
  const shaft = Math.min(w * (a.technique.motif === 'pierce' ? 1.66 : 1.31), span(limb, first) * .931);
  const progress = step + (step ? smooth(launch) : launch ** 1.084);
  const delta = (reach - shaft * 85 / 96) * flightFraction(progress, 0) - w * .561 * windup;
  const vibration = f.reduced ? 0 : Math.sin(Math.max(0, delta) / w * 13) * (1 - launch);
  const slack = a.index ? 0 : Math.min(0, delta) + vibration * w * .067;
  const string = extend(limb, angle, slack);
  const shafts: Shaft[] = [];
  for (let i = 0; i < shots; i++) {
    // A fanned triad leaves one string. Only one tip may reach the target
    // per event. Extra arrows dissipate if the victim falls early.
    const wing = i === 0 ? 0 : i === 1 ? -1 : 1;
    const flight = flightFraction(progress, i);
    const spread = wing * .173;
    const start = extend(draw, angle + spread, shaft * 85 / 96);
    const end = i < step ? a.previousPoint ?? target : target;
    // If the first victim fell early, the trailing arrows were still
    // airborne. Carry their exact transforms into the second flight.
    const leg = curve(start, a.piercedPoint ?? end, angle + spread, angle - spread * .71,
      a.piercedPoint ? flightFraction(column, i) : flight, wing * size * .135);
    const { angle: theta, tip } = a.piercedPoint
      ? curve(leg.tip, end, leg.angle, bearing(leg.tip, end) - spread * 1.58, flight, wing * size * .27)
      : leg;
    const length = shaft * (a.piercedPoint ? 1 - .373 * smooth(flight) : 1);
    const alpha = i < step ? .67 * (1 - smooth((progress - i - 1) * .866)) : 1;
    shafts.push({
      tip, angle: theta, w: length, flight, alpha, index: i,
      center: extend(tip, theta, -length * 45 / 96)
    });
  }
  return { center, angle, w, top, bottom, draw, limb, string, shafts, step };
}

function solarCrown(b: Brush, bow: ReturnType<typeof sunBowPose>, alpha: number): void {
  const f = b.frame;
  const { action, windup, launch, reduced, width } = f;
  const { center, angle, w, shafts } = bow;
  const pierce = action.technique.motif === 'pierce';
  const n = pierce ? 1 : 9;
  const time = reduced ? 0 : action.time;
  const radius = Math.min(width * .357, w * (f.arena?.split ? 1.044 : 1.057)) * (.44 + .56 * windup);
  const spin = reduced ? 0 : (1 - windup) * .6 - .046 * time;
  const power = action.index ? 1 : launch;
  const halo = alpha * (1 - .87 * smooth(power * 1.3));
  b.quad(center, w * 3.37, w * 3.37, INK, alpha, 0, 1, 15, false);
  b.crest(center, w * 1.88, GOLD, halo * .59);
  if (action.awakened) {
    // Molten feathers replace the upper and lower nocks as the wing
    // unfolds. A single heavy shot folds the pinions forward together.
    const release = smooth(power * 1.544);
    for (const side of [-1, 1]) {
      const knot = side < 0 ? bow.top : bow.bottom;
      for (let j = 0; j < 5; j++) {
        const direction = angle + side * (1.211 + j * .287 + (pierce ? -.437 : .319) * release);
        const length = w * (.488 + .132 * Math.sin(j * .736)) * (.35 + .65 * windup) * (1 - .472 * release);
        const base = extend(knot, angle + Math.PI, j * w * .036);
        const vane = extend(base, direction, length * .48);
        b.quad(vane, length, w * .124, j % 2 ? GOLD : RED, alpha * (1 - .492 * release), direction, 28, 0, false);
        if (j === 1) b.star(extend(base, direction, length), w * .184, IVORY, alpha);
      }
    }
  }
  for (const sign of [-1, 1]) {
    const edge = angle + Math.PI + spin + sign * 2.15;
    b.arc(center, radius, edge, sign * 2.26, RED, halo * .69, .093, false);
    b.arc(center, radius * 1.073, edge, sign * 2.26, IVORY, halo * .92, .024, false);
  }
  if (power >= .733) return;
  for (let i = 0; i < n; i++) {
    const order = i - (n - 1) * .5;
    const phi = angle + Math.PI + order * .48 + spin;
    const size = w * (pierce ? .872 : .484);
    const fold = smooth((power - Math.abs(order) * .025) * 1.72);
    const rest = extend(center, pierce ? phi - .754 : phi, radius);
    const arrow = shafts[Math.floor(i / 3)];
    const point = lerpPoint(rest, arrow.center, fold);
    const opacity = alpha * smooth(windup * 2.08 - Math.abs(order) * .18) * (1 - fold);
    if (opacity < .01) continue;
    const s = size * (1 - .63 * fold);
    b.gl.pushFxQuad(point.x, point.y, s, s, [...GOLD, opacity], 0, 21, time * 3.6 + i, 0, false);
    const roll = .263 * Math.cos(phi) + .088 * Math.sin(time * 3.14 + i);
    b.sprite('prop_sun_crow', point, s * .657, roll, opacity, false, f.hand < 0);
  }
}

export function drawSunBow(b: Brush): void {
  const f = b.frame;
  const { action, windup, launch, fade, reduced, scale } = f;
  const bow = sunBowPose(f);
  const { center, top, bottom, angle, string, w, shafts, step } = bow;
  const alpha = windup * fade;
  if (action.strong) solarCrown(b, bow, alpha);
  const light = alpha * (action.index ? .61 : 1);
  b.quad(center, w * 1.73, w * 1.73, GOLD, light * .34, 0, 1, 5);
  for (const end of [top, bottom]) {
    b.quad(lerpPoint(end, string, .5), span(end, string) + 1, Math.max(2, 4 * scale),
      IVORY, light, bearing(end, string), 22, 0, false);
    b.star(end, w * .154, GOLD, light);
  }
  b.sprite('prop_houyi_bow', center, w, angle, light);
  const draw = (s: Shaft) => {
    const op = alpha * s.alpha;
    if (op <= .006) return;
    const flight = s.flight;
    const head = s.tip;
    const wake = (action.strong ? .74 : .53) * s.w;
    const tail = extend(head, s.angle, -wake * 1.54);
    if (action.awakened && action.strong && s.index === step) {
      const base = extend(head, s.angle, -s.w * .746);
      const flare = smooth(flight * 2.09);
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const phi = s.angle + Math.PI + side * (.251 + j * .293);
          const d = s.w * (.307 - .051 * j) * (.731 + .391 * flare);
          b.quad(extend(base, phi, d * .483), d, d * .272, j === 1 ? RED : GOLD, op, phi, 28, 0, false);
        }
      }
      if (action.technique.motif === 'pierce') {
        const wheel = extend(head, s.angle, -.263 * s.w);
        b.quad(wheel, .337 * s.w, .611 * s.w, GOLD, op * .836, s.angle, 29, 0, false);
      }
    }
    if (flight > .02 && !reduced) {
      const fire = smooth(flight * 2.47) * op;
      if (action.strong && s.index===step && !b.quiet) {
        // A pair of burning pinions folds into the arrowhead. Their
        // trailing edges stay behind the first physical point of contact.
        for (const dir of [-1,1]) {
          const back = extend(tail,s.angle+dir*Math.PI*.5,w*.043);
          const bend = extend(lerpPoint(tail,head,.39),s.angle+dir*Math.PI*.5,w*.153);
          b.ribbon(back,bend,head,w*.157,dir>0 ? GOLD : RED,fire);
          const point = extend(head,s.angle+Math.PI+dir*.196,w*.42);
          b.quad(point,w*.601,w*.079,IVORY,fire*.88,s.angle+dir*.196,43,dir*.5,false);
        }
      }
      b.beam(tail, head, RED, fire * .84, w * .23, 22);
      b.beam(tail, head, IVORY, fire, w * .084, 13);
      if (action.grade >= 2 && s.index === step) {
        for (const side of [-1, 1]) {
          const feather = extend(tail, s.angle + side * Math.PI / 2, w * .136);
          b.beam(feather, head, GOLD, fire * .92, w * .064, 12);
        }
      }
    }
    b.sprite('prop_sun_arrow', s.center, s.w, s.angle, op);
    b.star(head, w * (.137 + launch * .135), IVORY, op);
  };
  for (const s of shafts) if (s.index !== step) draw(s);
  draw(shafts[step]);
}
