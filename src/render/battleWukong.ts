import { mix, smooth, type MotionFrame, type RGB } from './battleMotion';
import { add, bearing, extend, span, weapon, type Brush, GOLD, IVORY, RED } from './battleBrush';

const JADE: RGB = [.11,.83,.73];
const MOSS: RGB = [.014,.284,.304];

/** Registered against the fist at (138, 100) in the 192 × 224 avatar. */
export function cudgelPose(f: MotionFrame, k: number) {
  const { action: a, sweepTarget: target, side, scale, reduced, width, height } = f;
  const turn = a.index > 0 ? Math.sin(k * Math.PI) : 1 - k;
  const final = a.last && a.index > 0;
  const rise = reduced ? 0.28 : 1;
  const backswing = a.index % 2 && !final;
  const force = a.index ? (k < 0.46 ? smooth(k / 0.46) : 1 - Math.pow((k - 0.46) / 0.54, 2.55)) : 1 - k ** 2.65;
  // The low parry has less room in front of the action scroll. Lift the
  // fist, then turn the swing out towards the viewer at the lower rank.
  const low = f.arena?.split ? smooth((target.y / height - .389) / .206) : 0;
  const arc = (backswing ? mix(-1.1, -.602, low) : final ? 1.92 : 1.48) * force * rise;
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
  const portrait = f.arena != null && !f.arena.split && width <= height;
  const y = portrait ? height * (.426 + .039 * anticipation) : Math.min(height * 0.6,
    Math.max(height * .305, target.y - (28 - 54 * anticipation) * scale * rise));
  // Draw the whole shoulder back, spring above the low parry, then
  // settle under the weight of the last blow. Endpoints are shared
  // across consecutive strokes, even when a victim vanishes.
  const leap = Math.sin(k * Math.PI) * rise;
  const step = f.arena?.split ? backswing ? -height * (.026 + .068 * low) * force :
    final ? -height * .116 * leap : -height * .039 * leap : 0;
  const drive = (f.arena?.split ? .215 : .109) * avatarWidth * rise;
  const pivot = add(target, -side * (distance + drive * (force - .37 * slam + .51 * f.recover)),
    y - target.y + step + (f.arena?.split ? height * (.019 * slam - .031*low) : 0));
  const roll = side * mix(backswing ? .32 : final ? -.34 : -.21, .14 - .29 * rebound + .12 * slam, punch);
  const fistX = side * avatarWidth * (138 - 96) / 192;
  const fistY = avatarWidth * (100 - 112) / 192;
  const avatar = add(pivot, -fistX * Math.cos(roll) + fistY * Math.sin(roll), -fistX * Math.sin(roll) - fistY * Math.cos(roll));
  // The enlightened form can kill its initial target and turn on a victim
  // on the opposite edge. Hold the same hand and shift the whole figure,
  // then solve the shaft from the shifted grip to the actual victim.
  const margin = .527 * avatarWidth + .022 * width;
  const shift = Math.max(margin, Math.min(width - margin, avatar.x)) - avatar.x;
  avatar.x += shift;
  pivot.x += shift;
  const angle = bearing(pivot, target) - side * arc;
  // Foreshorten the raised end when it would leave the frame, especially on narrow screens.
  const ceiling = Math.min(target.y - 22, pivot.y - 8, Math.max(mobile ? 89 : 62, height * 0.128));
  const floor = Math.max(pivot.y + 8, target.y + 6, height * .738);
  const maxLength = Math.min((pivot.y - ceiling) / Math.max(0.01, -Math.sin(angle)),
    (floor - pivot.y) / Math.max(0.01, Math.sin(angle)));
  const edge = (Math.cos(angle) < 0 ? pivot.x : width - pivot.x) - width * .043;
  const maxReach = edge / Math.max(.01, Math.abs(Math.cos(angle)));
  const length = Math.min(maxLength, Math.max(24,maxReach), span(pivot, target) * (0.18 + 0.82 * f.windup) * (1 - f.recover * 0.42));
  // Keep the rear cap clear of the monkey's eyes as he leans into the blow.
  const rod = weapon(pivot, angle, length, 12 / 96, 95 / 96);
  return { ...rod, avatar, avatarWidth, roll };
}

/** Open palm at (52,110) on the enlightened form. The jewel stays on the
 * palm as the figure rocks into the attack, independently of the staff. */
export function palmSeal(rod: ReturnType<typeof cudgelPose>, side: number) {
  const dx = side * -44 * rod.avatarWidth / 192;
  const dy = -2 * rod.avatarWidth / 192;
  const c = Math.cos(rod.roll), s = Math.sin(rod.roll);
  return add(rod.avatar, dx * c - dy * s, dx * s + dy * c);
}

function consecration(b: Brush, rod: ReturnType<typeof cudgelPose>, alpha: number) {
  const { action: a, launch, side, arena, sweepTarget, reduced } = b.frame;
  const { avatar, avatarWidth: w } = rod;
  const palm = palmSeal(rod, side);
  const phase = reduced ? 0 : (a.time - a.windupAt) * .67;
  const final = a.last && a.index > 0;
  const vow = 1 - smooth((launch - .58) / .42);
  const pad = add(avatar, 0, w * .423);
  b.quad(pad, w * 1.27, w * .317, JADE, alpha * .762, 0, 29, 0, false);
  b.quad(palm, w * .48, w * .48, JADE, alpha, 0, 1, .38);
  if (reduced || b.quiet) return;
  // A rotating crown instead of a wall of yellow behind the eyes.
  const center = add(avatar, -side * w * .035, -w * .124);
  const spacious = arena?.split && b.frame.height >= 480;
  b.quad(center, w * 1.469, w * 1.469, JADE, alpha * (.331 + .18 * vow), phase, 29, 0, false);
  for (let i = 0; i < 11; i++) {
    if (!spacious && i % 2) continue;
    const mark = -Math.PI / 2 + (i - 5) * .438 + .146 * Math.sin(phase * 2);
    const u = (i * .437 + phase * (final ? 1.77 : 1)) % 1;
    const glow = Math.sin(u * Math.PI);
    const p = extend(center, mark, w * (.52 + u * .42));
    b.quad(p, w * (.081 + .058 * glow), w * (.064 - .031 * u), i % 3 ? GOLD : JADE,
      alpha * glow, mark - .09 + u * .31, 28, 0, false);
    b.beam(extend(p, mark, -w * .19 * glow), p, i % 3 ? GOLD : JADE, glow * alpha * .632, w * .034);
  }
  // The seal opens only when the final hit has physically landed.
  if (!final || a.phase === 'approach') return;
  const k = smooth((a.time - a.contactAt) / .387);
  const r = (arena?.unitH ?? w * .692) * (1.56 + .88 * k);
  b.quad(sweepTarget, r, r, MOSS, alpha * (1 - k), .172 + k * .36, 29, 0, false);
}

function hairDoubles(b: Brush, rod: ReturnType<typeof cudgelPose>, alpha: number) {
  const { action, side, width, height, launch, windup, arena } = b.frame;
  const { avatar, avatarWidth: w, roll } = rod;
  const next = action.index % 2 ? -1 : 1;
  for (const sign of [-1, 1]) {
    const advance = (sign === next || action.last ? 1 : .36) * Math.sin(launch * Math.PI);
    const size = w * (.466 + .108 * advance);
    const x = avatar.x - side * w * (.476 + .235 * windup - .057 * advance);
    const y = avatar.y + sign * w * ((arena?.split ? .387 : .595) + .034 * Math.sin(action.time * 4.37));
    const p = {
      x: Math.min(width - size * .628, Math.max(size * .628, x)),
      y: Math.min(height * .786 - size * .573, Math.max(size * .65, y)),
    };
    const tint: RGB = action.awakened ? [.838,1,.887] : [1,.839,.614];
    const angle = roll * .57 - side * sign * .22;
    const power = alpha * (.924 + .073 * advance);
    b.quad(p, size * 1.343, size * 1.343, action.awakened ? JADE : GOLD, power * .536, angle, 29, 0);
    b.figure('prop_wukong_avatar', p, size, angle, power, side < 0, tint);
    const grip = add(p, size * (side * 42 * Math.cos(angle) + 12 * Math.sin(angle)) / 192,
      size * (side * 42 * Math.sin(angle) - 12 * Math.cos(angle)) / 192);
    const direction = Math.atan2(Math.sin(.24 * sign - side * (1.46 - advance)), side);
    const small = weapon(grip, direction, size * .62, 12 / 96, 95 / 96);
    b.sprite('prop_jingu_bang', small.center, small.width, small.angle, power, false, false, tint);
    b.sprite('prop_wukong_grip', p, size, angle, power, false, side < 0, tint);
  }
}

export function avatarStroke(b: Brush): void {
  const f = b.frame;
  const { action, launch, windup, fade, side, reduced } = f;
  const ascended = action.awakened;
  const rod = cudgelPose(f, launch);
  const { avatar, avatarWidth: w, roll, pivot } = rod;
  const aura = add(avatar, -side * w * 0.065, -w * 0.13);
  const alpha = windup * fade;
  const ex = action.cast.skillKind === 'exclusive';

  if (!reduced && !b.quiet) {
    const bank = add(aura, -side*w*.168, -w*(.073 + .043*windup));
    const d = w * (1.105 + .119 * windup);
    b.gl.pushFxQuad(bank.x,bank.y,d,d,[...(ascended ? MOSS : RED),alpha*.889],0,46,
      action.time - action.windupAt,0,false);
  }
  if (launch < 0.42) b.beam(f.actor, pivot, GOLD, 0.72 * alpha * (1 - launch * 2.3), 54, 24);
  b.quad(aura, w * 1.9, w * 1.4, ascended ? JADE : RED, 0.48 * alpha, 0, 1, 6);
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
    const cloth: RGB = ascended ? i ? GOLD : JADE : i ? [0.77, 0.12, 0.14] : RED;
    if (reduced || b.quiet) b.beam(shoulder, tail, cloth, opacity * alpha, w * (i ? .26 : .4), i ? 25 : 28, false);
    else {
      const waveTop = add(shoulder,(tail.x-shoulder.x)*.55,(tail.y-shoulder.y)*.55+w*(wave+(i ? .162 : -.127)));
      b.ribbon(tail,waveTop,shoulder,w*(i?.168:.231),cloth,opacity*alpha);
    }
  }
  b.crest(aura, w * 1.31, GOLD, alpha * .48);
  if (ascended) consecration(b, rod, alpha);
  if (action.grade >= 3 && !ascended) {
    const crown = add(avatar, -side * w * .02, -w * .27);
    const angle = reduced ? 0 : action.time * .53;
    for (let i = -2; i <= 2; i++) {
      const ray = -Math.PI / 2 + .38 * i + .21 * Math.sin(angle);
      const end = extend(crown, ray, w * (.68 - .092 * Math.abs(i)));
      b.beam(extend(crown, ray, w * .19), end, i % 2 ? RED : GOLD, alpha * .72, w * .09, 15);
      b.star(end, w * .061, GOLD, alpha, ray + .57);
    }
  }
  if (action.grade === 4 && !ex && !ascended && !reduced && action.last) {
    const sparks = smooth((launch - .14) / .56);
    for (const sign of [-1, 1]) {
      const echo = extend(avatar, Math.PI * (side > 0 ? 1 : 0) + sign * .31, w * (.29 + .17 * sparks));
      b.sprite('prop_wukong_avatar', echo, w * .89, roll - sign * .14,
        alpha * .27 * sparks, true, side < 0, sign < 0 ? RED : IVORY);
    }
  }
  if (ex && !reduced) hairDoubles(b, rod, alpha);
  b.figure('prop_wukong_avatar', avatar, w, roll, alpha, side < 0);
  if (!reduced && launch > 0.12 && fade > 0) {
    // Include the old victim when a finisher shifts columns.
    const sample = (k: number) => cudgelPose(action.sample(f.home, f.target, f.width, f.height, false, f.arena, k), k);
    const tailK = Math.max(0, launch - (action.index ? .29 : .37));
    const old = sample(tailK);
    const delta = rod.angle - old.angle;
    const sweep = Math.atan2(Math.sin(delta), Math.cos(delta));
    const radius = action.index % 2 && !action.last ?
      Math.min(span(pivot, rod.tip), span(old.pivot, old.tip)) : span(pivot, rod.tip);
    const streak = alpha * smooth(Math.abs(sweep) / 0.6) *
      (1 - smooth((action.time - action.contactAt) / 0.23));
    const ink: RGB = action.cast.fuel ? [.47,.044,.038] : ascended ? MOSS : action.index === 1 ? [0.27, 0.12, 0.47] : RED;
    b.ribbon(old.tip,sample((tailK + launch)*.5).tip,rod.tip,
      w*(action.last ? .483 : .317),ink,streak);
    b.arc(pivot, radius, rod.angle, sweep, ink, streak*.63, 0.18, false);
    if (ascended) b.arc(pivot, radius * .823, rod.angle, sweep, JADE, streak * .917, .103);
    b.arc(pivot, radius * 1.027, rod.angle, sweep, GOLD, streak * 0.89, 0.13);
    let previous = rod.tip;
    for (let i = 1; i <= 7; i++) {
      const k = launch - i * 0.035;
      if (k <= 0) break;
      const past = sample(k);
      const opacity = streak * (1 - i / 8);
      if (i % 2 === 0) b.sprite('prop_jingu_bang', past.center, past.width, past.angle, 0.33 * opacity, true, false, GOLD);
      b.beam(previous, past.tip, i < 4 ? IVORY : GOLD, opacity * 0.77, 14, 12);
      b.star(past.tip, 11, GOLD, opacity);
      previous = past.tip;
    }
  }
  b.beam(pivot, rod.tip, GOLD, 0.52 * alpha, 56, 18);
  b.sprite('prop_jingu_bang', rod.center, rod.width, rod.angle, alpha);
  if(action.cast.fuel && !reduced) {
    // A pulse of cinnabar traverses the actual grip-to-tip segment. The
    // final blow forges all three gilt bands into one white-hot edge.
    const reach=span(pivot,rod.tip);
    const phase=smooth(launch*1.28);
    for(let i=0;i<=action.index && i<3;i++) {
      const s=(.12+i*.114)*(1-phase)+(.94-.065*i)*phase;
      const p=extend(pivot,rod.angle,s*reach);
      b.quad(p,w*.039,w*.146,RED,alpha,rod.angle,64,0,false);
      b.star(p,w*(.076+.147*phase),GOLD,alpha,rod.angle);
    }
    const tip=extend(pivot,rod.angle,reach*phase);
    b.beam(pivot,tip,action.last?IVORY:RED,alpha*.92,w*(action.last?.081:.052),13);
  }
  b.sprite('prop_wukong_grip', avatar, w, roll, alpha, false, side < 0);
  b.star(pivot, w * 0.18, IVORY, 0.84 * alpha);
  b.star(rod.tip, w * (0.13 + launch * 0.11), IVORY, alpha, 0.22);
}
