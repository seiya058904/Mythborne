import { lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import type { GlEngine } from './glEngine';
import type { FxSystem } from './fxSystem';
import { add, bearing, extend, span, Brush, GEMS, GOLD, INK, IVORY, RED, WHITE } from './battleBrush';
import { drawSpell } from './battleSpellFx';
import { drawBinding, drawTrinity, drawWindWheels, trinityPose } from './battleNezha';

/** A weapon is a rigid body. Pivot-to-head distance fixes both sprite scale and centre. */
interface WeaponPose {
  pivot: Point;
  center: Point;
  tip: Point;
  angle: number;
  width: number;
}

function weapon(pivot: Point, angle: number, length: number, grip = 0.18, edge = 0.97): WeaponPose {
  const width = length / (edge - grip);
  return { pivot, center: extend(pivot, angle, width * (0.5 - grip)), tip: extend(pivot, angle, length), angle, width };
}

/** Registered against the fist at (69, 50) in the 96 × 112 avatar. */
export function cudgelPose(f: MotionFrame, k: number) {
  const { action: a, sweepTarget: target, side, scale, reduced, width, height } = f;
  const turn = a.index > 0 ? Math.sin(k * Math.PI) : 1 - k;
  const final = a.last && a.index > 0;
  const rise = reduced ? 0.28 : 1;
  const backswing = a.index % 2 && !final;
  const force = a.index ? (k < 0.46 ? smooth(k / 0.46) : 1 - Math.pow((k - 0.46) / 0.54, 2.55)) : 1 - k ** 2.65;
  const arc = (backswing ? -1.1 : final ? 1.92 : 1.48) * force * rise;
  const anticipation = f.windup * turn;
  const punch = (1 - force) * rise;
  const available = side > 0 ? target.x : width - target.x;
  const hero = f.arena?.split ? Math.max(scale, Math.min(1.8, f.arena.unitH / 138)) : scale;
  const rebound = backswing ? smooth(k) : a.index > 1 && !(a.index % 2) ? 1 - smooth(k) : 0;
  const slam = final ? smooth(k) : 0;
  const mass = -13 * rebound + slam * (15 + 12 * punch);
  const avatarWidth = Math.min(width * 0.35, hero * (193 + 33 * f.windup + 13 * punch + mass)) * (1 - 0.12 * f.recover);
  // In a wide side-on arena the apparition rises from the unoccupied
  // center of the field. The actor's card stays at its own formation.
  const centerReach = f.arena?.split ? Math.min(width * 0.31, Math.abs(target.x - width / 2) - avatarWidth * 0.13) : 0;
  const distance = Math.max(28, Math.min(Math.max(centerReach, hero * 215) + scale * (22 * anticipation + (final ? 35 * turn : 0)),
    available - width * 0.089 - avatarWidth * 0.7));
  const mobile = width < 670;
  const y = Math.min(height * 0.6, Math.max(height * (mobile ? 0.241 : 0.305),
    target.y - ((mobile ? 132 : 28) - 54 * anticipation) * scale * rise));
  const step = f.arena?.split ? (backswing ? 27 * force : final ? -21 * force : 0) : 0;
  const pivot = add(target, -side * distance, y - target.y + (Math.sin(k * Math.PI) * 10 + step) * scale);
  const roll = side * mix(backswing ? 0.28 : final ? -0.26 : -0.14, 0.11 - 0.22 * rebound + 0.07 * slam, punch);
  const fistX = side * avatarWidth * 21 / 96;
  const fistY = -avatarWidth * 6 / 96;
  const avatar = add(pivot, -fistX * Math.cos(roll) + fistY * Math.sin(roll), -fistX * Math.sin(roll) - fistY * Math.cos(roll));
  const angle = bearing(pivot, target) - side * arc;
  // Foreshorten the raised end when it would leave the frame, especially on narrow screens.
  const ceiling = Math.min(target.y - 22, pivot.y - 8, Math.max(mobile ? 89 : 62, height * 0.128));
  const maxLength = Math.min((pivot.y - ceiling) / Math.max(0.01, -Math.sin(angle)),
    (height * 0.924 - pivot.y) / Math.max(0.01, Math.sin(angle)));
  const length = Math.min(maxLength, span(pivot, target) * (0.18 + 0.82 * f.windup) * (1 - f.recover * 0.42));
  // Keep the rear cap clear of the monkey's eyes as he leans into the blow.
  const rod = weapon(pivot, angle, length, 12 / 96, 95 / 96);
  return { ...rod, avatar, avatarWidth, roll };
}

function avatarStroke(b: Brush): void {
  const f = b.frame;
  const { action, launch, windup, fade, side, reduced } = f;
  const rod = cudgelPose(f, launch);
  const { avatar, avatarWidth: w, roll, pivot } = rod;
  const aura = add(avatar, -side * w * 0.065, -w * 0.13);
  const alpha = windup * fade;
  const ex = action.cast.skillKind === 'exclusive';

  if (launch < 0.42) b.beam(f.actor, pivot, GOLD, 0.72 * alpha * (1 - launch * 2.3), 54, 24);
  b.quad(aura, w * 1.9, w * 1.4, RED, 0.48 * alpha, 0, 1, 6);
  const shoulder = add(avatar, -side * w * 0.15, w * 0.02);
  for (let i = 0; i < 2; i++) {
    const wave = reduced ? 0 : Math.sin(action.time * 5 + i * 3.6 + launch) * 0.12;
    const tail = add(shoulder, -side * w * (i ? 0.97 : 1.24), w * (i ? 0.28 + wave : -0.16 + wave));
    // The cloak parts around the source card so that its eyes stay visible.
    const along = (f.actor.x - shoulder.x) / (tail.x - shoulder.x);
    let opacity = i ? .66 : .95;
    if (f.arena?.split && along > 0 && along < 1.34) {
      const pull = smooth((1.34 - along) * 3.4);
      const clear = f.actor.y + f.arena.unitH * (i ? .54 : -.83);
      const dy = Math.max(-w, Math.min(w, (clear - shoulder.y) / Math.max(.38, along)));
      tail.y = mix(tail.y, shoulder.y + dy + wave * w * .42, pull);
      opacity *= 1 - .44 * pull * (1 - smooth(along * 2.4));
    }
    b.beam(shoulder, tail, i ? [0.77, 0.12, 0.14] : RED, opacity * alpha, w * (i ? 0.26 : 0.4), i ? 25 : 28, false);
  }
  b.quad(aura, w * 1.07, w * 1.07, GOLD, 0.30 * alpha, action.time * 0.32, 7, -1);
  b.quad(aura, w * 1.25, w * 1.25, GOLD, 0.31 * alpha, 0, 2, 3.5);
  b.crest(aura, w * 1.65, GOLD, alpha);
  if (action.grade >= 3) {
    const crown = add(avatar, -side * w * .02, -w * .27);
    const angle = reduced ? 0 : action.time * .53;
    for (let i = -2; i <= 2; i++) {
      const ray = -Math.PI / 2 + .38 * i + .21 * Math.sin(angle);
      const end = extend(crown, ray, w * (.68 - .092 * Math.abs(i)));
      b.beam(extend(crown, ray, w * .19), end, i % 2 ? RED : GOLD, alpha * .72, w * .09, 15);
      b.star(end, w * .061, GOLD, alpha, ray + .57);
    }
  }
  if (action.grade === 4 && !reduced && action.last) {
    const sparks = smooth((launch - .14) / .56);
    for (const sign of [-1, 1]) {
      const echo = extend(avatar, Math.PI * (side > 0 ? 1 : 0) + sign * .31, w * (.29 + .17 * sparks));
      b.sprite('prop_wukong_avatar', echo, w * .89, roll - sign * .14,
        alpha * .27 * sparks, true, side < 0, sign < 0 ? RED : IVORY);
    }
  }
  if (ex && !reduced) {
    for (const sign of [-1, 1]) {
      const clone = add(avatar, -side * w * (0.36 + Math.sin(launch * Math.PI) * 0.15), sign * w * 0.24);
      b.sprite('prop_wukong_avatar', clone, w * 0.76, roll * sign, alpha * 0.44, true, side < 0, [1, 0.58, 0.21]);
    }
  }
  b.sprite('prop_wukong_avatar', avatar, w, roll, alpha, false, side < 0);
  if (!reduced && launch > 0.12 && fade > 0) {
    const old = cudgelPose(f, Math.max(0, launch - (action.index ? 0.33 : 0.4)));
    const delta = rod.angle - old.angle;
    const sweep = Math.atan2(Math.sin(delta), Math.cos(delta));
    const radius = span(pivot, rod.tip);
    const streak = alpha * smooth(Math.abs(sweep) / 0.6) *
      (1 - smooth((action.time - action.contactAt) / 0.23));
    b.arc(pivot, radius, rod.angle, sweep, action.index === 1 ? [0.27, 0.12, 0.47] : RED, streak, 0.29, false);
    b.arc(pivot, radius * 1.027, rod.angle, sweep, GOLD, streak * 0.89, 0.13);
    let previous = rod.tip;
    for (let i = 1; i <= 7; i++) {
      const k = launch - i * 0.035;
      if (k <= 0) break;
      const past = cudgelPose(f, k);
      const opacity = alpha * (1 - i / 8);
      if (i % 2 === 0) b.sprite('prop_jingu_bang', past.center, past.width, past.angle, 0.33 * opacity, true, false, GOLD);
      b.beam(previous, past.tip, i < 4 ? IVORY : GOLD, opacity * 0.77, 14, 12);
      b.star(past.tip, 11, GOLD, opacity);
      previous = past.tip;
    }
  }
  b.beam(pivot, rod.tip, GOLD, 0.52 * alpha, 56, 18);
  b.sprite('prop_jingu_bang', rod.center, rod.width, rod.angle, alpha);
  b.sprite('prop_wukong_grip', avatar, w, roll, alpha, false, side < 0);
  b.star(pivot, w * 0.18, IVORY, 0.84 * alpha);
  b.star(rod.tip, w * (0.13 + launch * 0.11), IVORY, alpha, 0.22);
}

export function meleePose(f: MotionFrame, k: number): WeaponPose {
  const { action: a, actor, sweepTarget: target, side, scale } = f;
  const { delivery, prop } = a.technique;
  const thrust = delivery === 'thrust';
  const heavy = delivery === 'cleave';
  const base = bearing(actor, target);
  const arc = thrust ? 0.18 : (heavy ? 1.76 : 1.4);
  const swing = (a.index === 0 ? 1 - k ** 2.3 : Math.sin(k * Math.PI)) * arc * (f.reduced ? 0.26 : 1);
  let pivot = extend(actor, base - side * 0.6, 12 * scale);
  if (a.strong && heavy) {
    // Anchor the long handle at the advancing actor, even in the windup.
    const reverse = Math.max(0, Math.min(36 * scale, 140 * scale - span(actor, target)));
    pivot = extend(actor, base + Math.PI, reverse);
  }
  if (f.reduced && span(pivot, target) > 136 * scale) pivot = extend(target, base + Math.PI, 136 * scale);
  const draw = a.index ? 1 - Math.sin(k * Math.PI) * 0.13 : k ** 2.25;
  const axeLength = f.arena?.split ? Math.min(211 * scale, f.width * .182) : 130 * scale;
  const reach = mix(heavy && a.strong ? axeLength : (thrust ? 58 : 77) * scale, span(pivot, target), draw);
  const angle = bearing(pivot, target) - side * swing;
  const length = reach * (1 - f.recover * 0.48);
  const point = prop === 'prop_jingu_bang' ? 95 : prop === 'prop_fire_spear' || prop === 'prop_tri_glaive' ? 94 : 93;
  const shape = weapon(pivot, angle, length, 0.1, point / 96);
  // The two axes are drawn diagonally on their canvas, unlike horizontal staves and blades.
  if (heavy) {
    const pangu = prop === 'prop_pangu_axe';
    const edge = pangu ? { x: 42 / 96, y: -5 / 96 } : { x: 35 / 80, y: -9 / 80 };
    const handle = pangu ? { x: 78 / 96, y: -34 / 96 } : { x: 65 / 80, y: -34 / 80 };
    shape.width = length / Math.hypot(handle.x, handle.y);
    shape.angle -= Math.atan2(handle.y, handle.x);
    shape.center = add(shape.tip,
      shape.width * (-edge.x * Math.cos(shape.angle) + edge.y * Math.sin(shape.angle)),
      shape.width * (-edge.x * Math.sin(shape.angle) - edge.y * Math.cos(shape.angle)));
  }
  return shape;
}

/** Keep the mount behind Feihu until the final rush and place the near horn
 * on the victim at contact. The hoof beat and shoulder roll stop with the hit. */
function chargeMount(b: Brush, alpha: number): void {
  const { action: a, actor, sweepTarget, scale, launch, side, width, reduced, windup } = b.frame;
  const w = scale * (145 + 21 * windup);
  const beat = reduced ? 0 : Math.sin(launch * Math.PI);
  const roll = side * (0.085 - 0.24 * beat + (reduced ? 0 : 0.05 * Math.sin(launch * Math.PI * 3)));
  const c = Math.cos(roll), s = Math.sin(roll);
  const start = add(actor, -side * w * 0.088, w * 0.055);
  const horn = a.index ? sweepTarget : lerpPoint(start, sweepTarget, launch ** 2.1);
  const tip = add(horn, 0, -beat * 13 * scale);
  const size = Math.max(22, Math.min(w, (side < 0 ? width - tip.x : tip.x) - 13));
  const center = add(tip, (-side * 61 * c - 17 * s) * size / 128, (-side * 61 * s + 17 * c) * size / 128);
  const ground = add(center, 0, size * 0.34 + beat * 18 * scale);
  b.quad(ground, size * 1.27, size * 0.2, INK, alpha * 0.87, 0, 1, 2, false);
  for (let i = -2; i <= 2; i++) {
    const end = add(ground, size * (0.08 + i * 0.09), size * i * 0.018);
    const tail = add(end, -side * size * (0.55 + 0.13 * Math.abs(i)), size * (i * 0.04 - 0.06));
    b.beam(tail, end, GEMS[i + 2], 0.8 * alpha, 9 * scale, 12);
  }
  b.sprite('prop_feihu_mount', center, size, roll, alpha, false, side < 0);
  b.star(tip, size * 0.19, IVORY, alpha);
}

function meleeStroke(b: Brush): void {
  const f = b.frame;
  const { actor, action, launch, windup, scale, fade, reduced, side } = f;
  const { prop, color, motif } = action.technique;
  const alpha = smooth(windup * 1.35) * fade;
  const strike = meleePose(f, launch);
  if (action.strong) b.crest(add(actor, 0, scale * 44), scale * 242, color, alpha, .39);
  if (action.technique.delivery === 'shield') {
    const shield = lerpPoint(actor, f.sweepTarget, action.index ? 1 : launch ** 2);
    const w = scale * (action.strong ? 101 : 72);
    b.quad(shield, w * 1.4, w * 1.4, GOLD, 0.54 * alpha, action.time, 7, 1);
    b.sprite(prop, shield, w, side * (0.16 - launch * 0.24), alpha);
    return;
  }
  if (motif === 'windfire') {
    drawWindWheels(b, alpha);
  } else if (motif === 'mount') {
    chargeMount(b, alpha);
  } else if (motif === 'bronze') {
    b.sprite('prop_xingtian_shield', add(actor, 28 * side * scale, 12), 62 * scale, -side * 0.12, alpha);
  } else if (action.strong && (motif === 'cavalry' || motif === 'vajra')) {
    for (const sign of [-1, 1]) {
      const offset = sign * 25 * scale;
      b.beam(add(f.home, offset * 1.8, 20), add(strike.tip, offset, 0), GOLD, 0.87 * alpha, 18, 13);
      b.quad(add(actor, offset, 32), 79 * scale, 35 * scale, GOLD, 0.76 * alpha, 0, 7, 1);
    }
  } else if (action.strong && (motif === 'river' || motif === 'prayer' || motif === 'fork')) {
    b.beam(f.home, strike.tip, [0.39, 0.74, 1], 0.73 * alpha, 57 * scale, 25);
  } else if (motif === 'bull' || motif === 'ember') {
    b.quad(strike.tip, 59 * scale, 78 * scale, RED, 0.77 * alpha, 0, 4, 0.1);
    b.beam(actor, strike.tip, RED, alpha, 26, 14);
  }
  if (launch > 0.27 && !reduced) {
    const blade = action.technique.delivery === 'cleave';
    if (blade || action.technique.delivery === 'sweep') {
      const old = meleePose(f, Math.max(0, launch - (blade ? .42 : .29)));
      const end = bearing(strike.pivot, strike.tip);
      const sweep = end - bearing(old.pivot, old.tip);
      const delta = Math.atan2(Math.sin(sweep), Math.cos(sweep));
      const reach = span(strike.pivot, strike.tip);
      const opacity = alpha * (1 - smooth((action.time - action.contactAt) / .24));
      if (blade) b.arc(strike.pivot, reach * 1.07, end, delta, INK, opacity, .31, false);
      b.arc(strike.pivot, reach, end, delta, color, opacity, blade ? .18 : .1);
      if (blade && action.strong && action.grade >= 2) {
        b.arc(strike.pivot, reach * 1.13, end, delta * .71, IVORY, .77 * opacity, .049);
      }
    }
    for (let i = 1; i <= 3; i++) {
      const tail = meleePose(f, Math.max(0, launch - i * 0.054));
      b.sprite(prop, tail.center, tail.width, tail.angle, (0.31 - 0.07 * i) * alpha, true, false, color);
    }
  }
  b.sprite(prop, strike.center, strike.width, strike.angle, alpha, false, false, motif === 'bull' ? [0.86, 0.55, 0.69] : WHITE);
  b.star(strike.tip, scale * (11 + 18 * launch), IVORY, 0.88 * alpha);
}

/** A narrow inlay is drawn over the actual shaft, between the hilt
 * and blade. Unlike a second weapon sprite it cannot change its reach. */
export function drawChargedEdge(gl: GlEngine, f: MotionFrame): void {
  const { action, fade, windup, reduced, launch } = f;
  if (action.technique.delivery === 'trinity' && action.phase !== 'approach' && !reduced) {
    const elapsed = action.time - action.contactAt;
    const life = elapsed / (action.last ? .174 : .109);
    if (life < 1) {
      const p = trinityPose(f, 1);
      const size = (f.arena?.unitH ?? 134 * f.scale) * (action.last ? 1.73 : action.index ? 1.04 : 1.38);
      // Leave the flash where the spear landed while the shaft withdraws.
      gl.pushFxQuad(f.target.x, f.target.y, size, size, [...IVORY, 1], p.angle, 20, action.index, life, false);
    }
  }
  if (action.grade < 2 || reduced || !action.strong || fade * windup < .02) return;
  const { delivery, color } = action.technique;
  const staff = delivery === 'avatar';
  const spear = delivery === 'trinity';
  if (!staff && !spear && (!action.close || delivery === 'shield')) return;
  const { pivot, tip, width } = staff ? cudgelPose(f, launch) : spear ? trinityPose(f, launch) : meleePose(f, launch);
  const axis = bearing(pivot, tip), size = span(pivot, tip);
  const center = lerpPoint(pivot, tip, staff ? .54 : .4);
  gl.pushFxQuad(center.x, center.y, size * (staff ? .96 : .67), width * (staff ? .209 : .165),
    [...color, windup * fade * (.22 + action.grade * .135)], axis, 16, action.time, action.grade, true);
}

export function drawAction(gl: GlEngine, time: number, f: MotionFrame): void {
  if (f.windup <= 0 || f.fade <= 0) return;
  const b = new Brush(gl, f);
  gl.beginFxBatch();
  switch (f.action.technique.delivery) {
    case 'avatar': avatarStroke(b); break;
    case 'trinity': drawTrinity(b); break;
    case 'silk': drawBinding(b); break;
    case 'sweep':
    case 'thrust':
    case 'cleave':
    case 'shield': meleeStroke(b); break;
    default: drawSpell(b);
  }
  gl.flushFxBatch(time, false);
  gl.flushFxBatch(time, true);
  gl.drawProps(b.sprites);
}

/** Only called when a delivered hit is consumed, never by a prop's end callback. */
export function playImpact(fx: FxSystem, f: MotionFrame): void {
  const { action, target: p, actor, side, scale } = f;
  const { color, delivery, motif } = action.technique;
  const strong = action.strong;
  const first = !action.index;
  const final = action.last;
  const main = strong && (first || final);
  const force = scale * (main ? 1.45 : strong ? 1.12 : 0.84);
  const point = add(p, 0, 22 * scale);
  fx.spawnLight(point.x, point.y, 96 * force, [...color, main ? 0.72 : 0.49], 0.44);
  if (main && !fx.turbo && !fx.reducedMotion) {
    // Sparse, hand-drawn frames add texture at impact. Intermediate hits keep their silhouette.
    const clip = (id: string, w: number, h: number, alpha: number, tint: RGB = WHITE) =>
      fx.spawnClip(id, p.x, p.y, w * scale, h * scale, 0.48, [...tint, alpha]);
    switch (delivery) {
      case 'ward': clip('buff_aura', 123, 151, 0.69, color); break;
      case 'heal': clip('cleanse_wave', 185, 126, 0.76, color); break;
      case 'trinity': case 'sweep': case 'thrust': case 'shield':
        if (motif === 'bull' || motif === 'windfire' || motif === 'ember') clip('fire_slash', 163, 163, 0.68);
        else if (motif === 'river' || motif === 'fork') clip('water_splash', 167, 121, 0.79);
        else clip('cross_slash', 137, 114, 0.61, color);
        break;
      case 'silk': clip('lotus_flame', 152, 155, .62); break;
      case 'cleave':
        if (motif === 'genesis') {
          // Split the stone at the axe head. A single long beam through two
          // unrelated cards would read as another attack.
          const span = Math.min(154 * scale, f.width * 0.31) * side;
          const depth = 58 * scale;
          fx.spawnBeam(p.x - span, p.y + depth, p.x + span, p.y - depth, 61, [...INK, 0.94], 0.57, 36, false);
          fx.spawnBeam(p.x - span, p.y + depth, p.x + span, p.y - depth, 22, [...IVORY, 0.92], 0.36, 12);
          for (const sign of [-1, 1]) {
            const joint = add(p, sign * span * 0.34, -sign * depth * 0.34);
            fx.spawnBeam(joint.x, joint.y, joint.x + sign * span * 0.49, joint.y + sign * depth * 0.48,
              23, [...GOLD, 0.82], 0.43, 3);
          }
        } else clip('fire_impact', 158, 137, 0.79);
        break;
      case 'bolt': clip('thunder_burst', 146, 157, 0.72, color); break;
      case 'hound': case 'eye': clip('cross_slash', 197, 165, 0.77, GOLD); break;
      case 'blade': clip('blade_storm', 189, 147, 0.74, color); break;
      case 'water': clip('water_splash', 206, 149, 0.77); break;
      case 'fire':
        if (motif === 'samadhi') clip('lotus_flame', 177, 177, 0.75);
        else if (motif === 'furnace') clip('fire_tornado', 134, 149, 0.72);
        else clip('fire_impact', 143, 125, 0.73);
        break;
      case 'tower': case 'arrow': case 'music': case 'mirror':
        clip('sun_bloom', 193, 193, 0.74, color); break;
      case 'void':
        fx.spawnBeam(p.x - 70, p.y + 74, p.x + 70, p.y - 74, 67, [...INK, 0.91], 0.54, 36, false);
        break;
    }
  }
  if (action.support) {
    fx.spawnRing(point.x, point.y, 14, 88 * force, [...color, 0.76], 0.52, 4, delivery === 'ward', true, 0.52);
    fx.spawnSparks(p.x, p.y, strong ? 16 : 7, [...color, 0.96], 130, 7, 0.55, -110, 'star');
    return;
  }
  if (!fx.reducedMotion && !fx.turbo) fx.impacts.land(f);
  if (delivery === 'avatar') {
    const { angle } = cudgelPose(f, 1);
    const direction = action.index % 2 && !final ? -1 : 1;
    // Fan fragments away from the end cap in the direction of travel.
    // Do not obscure the engraved handle with a full-width ink slash.
    const ink = add(p, 38 * side * scale, direction * 15 * scale);
    fx.spawnSlash(ink.x, ink.y, 145 * force, 43 * force, -0.2 * direction * side, [...INK, 0.88], 5, 0.32, false);
    fx.spawnRing(point.x, point.y, 12, 116 * force, [...GOLD, 0.94], 0.51, 6, false, true, 0.43);
    fx.spawnRing(point.x, point.y, 34, 121 * force, [...RED, 0.72], 0.4, 4, false, true, 0.4);
    for (const i of [-1, 0, 1]) {
      const tip = extend(p, angle + direction * side * (0.57 + i * 0.72), (i ? 60 : 84) * force);
      fx.spawnBeam(p.x, p.y, tip.x, tip.y, (i ? 10 : 18) * scale, [...(i ? GOLD : IVORY), 0.91], 0.19, 14);
    }
    fx.spawnSlash(p.x, p.y, 56 * force, 135 * force, angle, [...GOLD, 0.92], 6, 0.31);
  } else if (delivery === 'trinity') {
    const { angle, outgoing } = trinityPose(f, 1);
    const cut = angle + side * outgoing * .69;
    fx.spawnSlash(p.x, p.y, 141 * force, 36 * force, cut, [...INK, .89], 5, .24, false);
    fx.spawnSlash(p.x, p.y, 109 * force, 21 * force, cut, [...IVORY, .93], 5, .2);
    fx.spawnFlame(p.x, p.y + force * 25, force * 46, [...RED, .9], .302);
  } else if (delivery === 'silk') {
    fx.spawnRing(p.x, p.y, 12, 87 * force, [...GOLD, .94], .49, 6);
    fx.spawnRing(p.x, p.y, 19, 97 * force, [...RED, .92], .39, 4, false, true, .48);
  } else if (action.close || delivery === 'arrow' || delivery === 'blade') {
    const angle = bearing(actor, p);
    fx.spawnSlash(p.x, p.y, 139 * force, 38 * force, angle + side * 0.76, [...INK, 0.84], 5, 0.27, false);
    fx.spawnSlash(p.x, p.y, 62 * force, 139 * force, angle * 0.67, [...color, 0.91], 6, 0.28);
  } else {
    fx.spawnRing(p.x, p.y, 10, 58 * force, [...color, 0.83], 0.38, 4);
    if (delivery === 'fire') fx.spawnFlame(p.x, p.y, 60 * force, [...color, 0.87], 0.45);
  }
  fx.spawnSparks(p.x, p.y, main ? 23 : strong ? 10 : 7, [...color, 1], 207 * force, main ? 10 : 7, 0.51, 163, 'shard');
  if (main) {
    fx.spawnSparks(p.x, p.y, 10, [...IVORY, 1], 282, 7, 0.43, 55, 'star');
    fx.addShockwave(p.x, p.y, final ? 0.91 : 0.65);
    fx.addRadialBlur(p.x, p.y, final ? 0.32 : 0.19);
    fx.addFlash(delivery === 'trinity' || delivery === 'silk' ? .036 : final ? 0.105 : 0.062, color);
  }
  fx.addShake(strong ? final ? 11 : first ? 7 : 3.4 : 2.65);
}
