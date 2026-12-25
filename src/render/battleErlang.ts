import { add, bearing, extend, span, weapon, GOLD, INK, IVORY, WHITE, type Brush } from './battleBrush';
import { lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import type { GlEngine } from './glEngine';

const MOON: RGB = [.548,.79,1];
const NIGHT: RGB = [.131,.137,.395];

export const ERLANG_MOUNTS = { grip: [119, 121], eye: [84, 54] } as const;

/** All offsets are in the 168 × 188 apparition's local space. The active
 * interior ray starts at the vertical eye. A separate dog leaps from the
 * near shoulder over the glaive rather than moving the owner to the prey. */
export function erlangPose(f: MotionFrame, k: number) {
  const { actor, action, arena, side, width, height, windup, reduced, sweepTarget } = f;
  const split = arena?.split ?? width > height;
  const hound = action.technique.delivery === 'hound';
  const reach = action.awakened ? 1.061 : 1;
  const u = Math.min(width * (split ? .28 : .392), height * (split ? .413 : .252));
  const w = u * (.68 + .32 * windup) * reach * (hound ? .918 : 1);
  const lunge = action.index ? 1 : smooth(k);
  const recoil = reduced ? 0 : Math.sin(k * Math.PI);
  const aim = {
    x: width * (split ? .482 : .5) - side * (split ? w * .1 : width * .201),
    y: height * (split ? .502 : .456),
  };
  const center = lerpPoint(actor, aim, reduced ? 1 : smooth(windup * 1.32));
  const avatar = add(center, side * w * (.054 * lunge - .047 * recoil), w * (-.032 * recoil + .026 * lunge));
  const roll = reduced ? 0 : side * (-.098 + .157 * lunge - .076 * recoil);
  const anchor = (x: number, y: number) => {
    const dx = side * w * (x - 84) / 168;
    const dy = w * (y - 94) / 168;
    return add(avatar, dx * Math.cos(roll) - dy * Math.sin(roll), dx * Math.sin(roll) + dy * Math.cos(roll));
  };
  const grip = anchor(...ERLANG_MOUNTS.grip);
  const eye = anchor(...ERLANG_MOUNTS.eye);
  const horizontal = side > 0 ? 0 : Math.PI;
  const aimAngle = bearing(grip, sweepTarget) - horizontal;
  const angle = Math.atan2(Math.sin(aimAngle),Math.cos(aimAngle));
  const turn = hound ? mix(.414,.257,lunge) : mix(-1.423, Math.min(.16,Math.max(-.484,angle * side)) + .25,lunge);
  const maxLength = Math.max(.173 * w, .713 * span(grip, sweepTarget));
  const blade = weapon(grip, horizontal + side * turn, Math.min(maxLength, w * (.896 - .31 * lunge)), 16/96, 94/96);
  const end = lerpPoint(eye, sweepTarget, k ** (reduced ? 1 : 1.65));
  const kennel = anchor(117,94);
  return { w, avatar, eye, grip, roll, blade, end, kennel };
}

export function houndPose(f: MotionFrame, start: Point, width: number, k: number) {
  const { action, side, target, sweepTarget, reduced } = f;
  const horizontal = side < 0 ? Math.PI : 0;
  const raw = bearing(start, sweepTarget) - horizontal;
  const pitch = Math.max(-.81, Math.min(.81, Math.atan2(Math.sin(raw), Math.cos(raw)) * .65));
  const leap = Math.sin(Math.PI * k) * (reduced ? .29 : 1);
  const angle = horizontal + pitch + side * leap * (action.index ? .57 : -.137);
  const size = width * (action.index ? .754 - leap * .133 : .514 + .24 * smooth(k));
  const chase = lerpPoint(action.previousPoint ?? target, target, smooth(k));
  const tip = action.index ? extend(chase, angle + Math.PI, leap * width * .34)
    : add(lerpPoint(start, target, k), side * leap * width * .126, -leap * width * .282);
  // The nose (77,21) remains on the flight path, in either direction.
  const body = add(tip, -size * (37 * Math.cos(angle) + side * 11 * Math.sin(angle)) / 80,
    -size * (37 * Math.sin(angle) - side * 11 * Math.cos(angle)) / 80);
  return { tip, body, size, angle: angle - horizontal };
}

/** A foreground pass is necessary because the beam originates on the
 * forehead, inside the bounds of an opaque sprite. */
export function drawGaze(gl: GlEngine, f: MotionFrame) {
  const { action, launch, reduced, windup, fade } = f;
  const reveal = fade * smooth((windup - .49) * 2.17);
  if (reveal <= .01) return;
  const { eye, end, w, roll } = erlangPose(f, launch);
  const time = reduced ? 0 : action.time;
  if (action.awakened) {
    const d = w * (.249 - .115 * smooth(launch));
    gl.pushFxQuad(eye.x,eye.y,d,d * .621,[.138,.312,.983,reveal],roll,31,time,Math.min(1,reveal + .29),false);
  }
  if (action.technique.delivery === 'hound' || launch <= 0) return;
  const center = lerpPoint(eye, end, .5);
  const range = span(eye,end);
  if (range < 2) return;
  const light = action.awakened ? MOON : GOLD;
  gl.pushFxQuad(center.x,center.y,range,w * .19,[...light,reveal],bearing(eye,end),30,time,0,false);
  if (!reduced) {
    gl.pushFxQuad(eye.x,eye.y,w * .241,w * .129,[...light,.85 * reveal],roll,0,time,2,true);
  }
}

export function drawErlang(b: Brush) {
  const f = b.frame;
  const { action, windup, launch, fade, reduced, side } = f;
  const hound = action.technique.delivery === 'hound';
  const form = action.awakened;
  const { avatar, roll, w, eye, blade, end, kennel } = erlangPose(f, launch);
  const alpha = fade * smooth(windup * 1.25);
  const light = form ? MOON : GOLD;
  const t = reduced ? 0 : action.time;
  b.quad(avatar, w * 1.68, w * 1.527, INK, .93 * alpha, 0, 1, 6, false);
  b.crest(avatar, w * 1.395, light, alpha*.447);
  if (!b.quiet && !reduced) {
    // Open a second, much wider almond silhouette behind the crown.
    // Four sight lines converge as the real pupil discharges.
    const opening = smooth(windup) * (1 - .467*smooth(launch));
    const radius = Math.min(f.width*.435,w*.91);
    const iris = add(avatar,0,-w*.151);
    for (const dir of [-1,1]) {
      const corner = add(iris,dir*radius,0);
      for (const wing of [-1,1]) {
        const lid = add(iris,0,wing*w*.498*opening);
        const fold = add(iris,dir*radius*.523,wing*w*.397*opening);
        b.ribbon(corner,fold,lid,w*.109,light,alpha*.98);
      }
      b.star(corner,w*.169,IVORY,alpha);
      b.beam(add(corner,dir*w*.143,0),corner,light,alpha,w*.087,13);
    }
  }
  if (form) {
    const moon = add(avatar, -side * w * .224, -w * .152);
    b.quad(moon, w * 1.4, w * 1.4, NIGHT, .91 * alpha, 0, 1, 7, false);
    b.arc(moon, w * .584, -.26 * side, 4.735, MOON, .871 * alpha, .113);
    b.arc(moon, w * .594, -.26 * side, 4.354, WHITE, alpha, .026);
    b.arc(moon, w * .614, t, 2.431, MOON, .656 * alpha, .022);
  }
  b.figure('prop_yangjian_avatar', avatar, w, roll, alpha, side < 0);
  b.sprite('prop_tri_glaive', blade.center, blade.width, blade.angle, alpha);
  b.sprite('prop_yangjian_grip', avatar, w, roll, alpha, false, side < 0);
  const reveal = smooth((windup - .32) * 1.654);
  const irisSize = w * (form ? .404 : .32) * (action.index ? .39 : 1 - .53 * smooth(launch));
  b.sprite('prop_third_eye', eye, irisSize, roll, reveal * alpha);
  b.star(eye, w * .225 * reveal, IVORY, alpha);
  if (!hound) {
    const flood = smooth(launch * 3);
    const glow = alpha * flood;
    b.beam(eye, end, form ? NIGHT : INK, glow * .823, w * .151, 15, false);
    b.beam(eye, end, light, glow * .53, w * .083, 17);
    if (form && !reduced && !b.quiet) {
      const axis = bearing(eye, end);
      for (const sign of [-1,1]) {
        const branch = extend(lerpPoint(eye, end, .588),axis + Math.PI / 2,sign * w * (.081 + .056 * Math.sin(t * 6)));
        b.lightning(eye, branch, MOON, .763 * glow, w * .116, .344);
        b.lightning(branch, end, MOON, .781 * glow, w * .116, .344);
      }
    }
    b.star(end, w * .346, IVORY, glow);
    return;
  }
  for (let i = reduced || b.quiet ? 0 : 2; i >= 0; i--) {
    const k = Math.max(0, launch - i * .077);
    const p = houndPose(f, kennel, w, k);
    const opacity = alpha * (action.index ? 1 : smooth(k * 4.93));
    if (!i) {
      b.beam(eye, p.tip, light, opacity * .62, w * .078, 17);
      b.arc(p.tip, p.size * .32, p.angle + .76, 1.47, light, opacity * .78, .163);
    }
    if (i) b.sprite('prop_xiaotian_hound', p.body, p.size, p.angle, opacity * .214, true, side < 0, light);
    else b.figure('prop_xiaotian_hound', p.body, p.size, p.angle, opacity, side < 0);
  }
}
