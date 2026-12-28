import { isCelestialArt, drawZenith } from './battleZenith';
import { drawCastWind } from './battleWind';
import { lerpPoint, mix, smooth, type MotionFrame, type RGB } from './battleMotion';
import type { GlEngine } from './glEngine';
import type { FxSystem } from './fxSystem';
import { add, bearing, extend, span, Brush, GOLD, INK, IVORY, RED, WHITE, weapon, type WeaponPose } from './battleBrush';
import { drawSpell, shoulder } from './battleSpellFx';
import { drawSwordThread } from './battleSwords';
import { drawJadePearl } from './battleMandate';
import { drawAvalanche, drawRiverGuard, drawTorrent } from './battleChampions';
import { drawBinding, drawTrinity, drawWindWheels, trinityPose } from './battleNezha';
import { drawGaze } from './battleErlang';
import { avatarStroke, cudgelPose, palmSeal } from './battleWukong';
import { diagonalAxe, drawTitan, drawTitanGrip, panguPose } from './battleTitans';
import { martialActor, martialPose, wheelPose } from './battleMartial';

export function meleePose(f: MotionFrame, k: number): WeaponPose {
  const { action: a, actor, sweepTarget: target, side, scale } = f;
  const { delivery, prop } = a.technique;
  if (a.strong && a.awakened && a.technique.motif === 'genesis') return panguPose(f, k).axe;
  const thrust = delivery === 'thrust';
  const heavy = delivery === 'cleave';
  const base = bearing(actor, target);
  const crosscut = heavy && a.strong &&
    (a.technique.motif === 'genesis' ? a.cast.skillKind === 'exclusive' : a.cast.skillKind === 'ultimate');
  const rake = a.strong && a.technique.motif === 'river';
  const returnSwing = rake && a.cast.skillKind === 'ultimate';
  const bull = a.technique.motif === 'bull';
  // Pangu's left shoulder opens away from the portrait on a vertical
  // approach. Bring the heavy head back from that same side.
  const backhand = a.technique.motif==='genesis' && !a.strong && side<0 && f.arena && !f.arena.split && !f.reduced;
  const arc = bull ? a.strong ? 1.822 : -.812 :
    rake ? returnSwing ? a.index ? -.492 : -1.018 : 1.811 :
    thrust ? 0.18 : heavy ? crosscut ? -.613 : backhand ? -1.572 : 1.76 : 1.4;
  const swing = (a.index === 0 ? 1 - k ** 2.3 : Math.sin(k * Math.PI)) * arc * (f.reduced ? 0.26 : 1);
  let pivot;
  // A portrait lunge steps sideways to pass the ally in front. Lead
  // with the opposite arm and bring the grip up from below the jaw.
  if (!a.strong && !f.reduced && f.arena && (!f.arena.split || a.technique.motif==='bronze')) {
    const h=f.arena.unitH, raise=smooth(k*1.358);
    pivot=add(actor, side*h*(thrust?.301:.194+.101*raise),h*(heavy?.211:thrust?.107:.229-.127*raise));
  } else if (a.strong && heavy) {
    // Anchor the long handle at the advancing actor, even in the windup.
    const reverse = Math.max(0, Math.min(36 * scale, 140 * scale - span(actor, target)));
    pivot = extend(actor, base + Math.PI, reverse);
  } else pivot = extend(actor, base - side * .6, 12 * scale);
  if (f.reduced && span(pivot, target) > 136 * scale) pivot = extend(target, base + Math.PI, 136 * scale);
  const draw = a.index ? 1 - Math.sin(k * Math.PI) * 0.13 : k ** 2.25;
  const axeLength = f.arena?.split ? Math.min(211 * scale, f.width * .182) : 130 * scale;
  // Hold a readable blade length during the rush. Interpolating the first
  // few frames against the entire battlefield would inflate a short spear.
  const held = heavy && a.strong ? axeLength : (bull ? a.strong ? 177 : 128 : rake ? 148 : thrust ? 87 : heavy ? 118 : 94) * scale;
  const distance = span(pivot,target);
  const reach = mix(held, Math.min(distance, held * 1.54), draw) +
    Math.max(0,distance - held * 1.54) * smooth((draw - .39) / .61);
  const angle = bearing(pivot, target) - side * swing;
  const length = reach * (1 - f.recover * 0.48);
  const point = prop === 'prop_jingu_bang' ? 95 :
    prop === 'prop_fire_spear' || prop === 'prop_tri_glaive' || prop === 'prop_dragon_lance' ? 94 : 93;
  return heavy ? diagonalAxe(pivot, angle, length, prop === 'prop_pangu_axe') :
    weapon(pivot, angle, length, 0.1, point / 96);
}

/** The four portions of the wake share deterministic time samples. The
 * moving pivot is just as important as the angle when the actor dashes. */
function wake(b: Brush, pose: WeaponPose, alpha: number) {
  const f = b.frame;
  const { action: a, launch, home, target, height, width, arena, scale } = f;
  const { color, delivery, prop } = a.technique;
  const heavy = delivery === 'cleave', stab = delivery === 'thrust';
  const live = alpha * (1 - smooth((a.time - a.contactAt) / .183));
  if (live < .027 || launch < .059 || f.reduced || b.quiet) return;
  const reach = (heavy ? .417 : stab ? .284 : .364) * Math.min(1, launch * 1.94);
  const w = (arena?.unitH ?? 126 * scale) * (heavy ? .613 : stab ? .324 : .494);
  const count = 5;
  let front = pose;
  for (let i = 1; i <= count; i++) {
    const k = Math.max(0, launch - reach * i/count);
    const before = a.sample(home,target,width,height,false,arena,k);
    const tail = meleePose(before,k);
    const center = lerpPoint(tail.tip,front.tip,.5);
    const length = span(tail.tip,front.tip);
    if (length > .674) {
      const angle = bearing(tail.tip,front.tip);
      b.gl.pushFxQuad(center.x,center.y,length + Math.min(6*scale,length*.27),w,
        [...color, live * (1.011 - .152 * i)], angle, 32, 1 - i/count, stab ? -1 : 1, false);
    }
    if (i === 2 || i === 4) {
      b.sprite(prop,tail.center,tail.width,tail.angle,live * (i === 2 ? .23 : .116),true,false,color);
    }
    front = tail;
    if (k <= 0) break;
  }
}

function rush(b: Brush, alpha: number) {
  const f = b.frame;
  const { action: a, launch, actor, home, windup, scale, arena } = f;
  const { delivery, color } = a.technique;
  if (a.index || f.reduced || b.quiet) return;
  const h = arena?.unitH ?? scale * 142;
  const foot = add(actor,0,h * .438);
  const planted = add(home,0,h * .45);
  const recoil = Math.sin(Math.PI * f.travel);
  const dust = smooth(launch * 5) * (1 - smooth((launch - .47) * 2.32));
  const vanish = windup * (1 - smooth((launch - .15) * 1.53));
  if (vanish > .03) {
    b.quad(planted,h * .98,h * .184,color,vanish * .763,0,2,3);
    b.quad(planted,h * 1.32,h * .236,INK,vanish * .687,0,2,3,false);
  }
  if (launch < .04 || alpha < .04) return;
  const direction = bearing(home,actor), travel = span(home,actor);
  if (travel > h * .127 && dust > .045) {
    const back = extend(foot,direction,-Math.min(travel,1.412*h));
    for (const sign of [-1,1]) {
      const source = add(back,0, h * (.038 + sign * .071));
      const end = extend(foot, direction, h * .088);
      b.beam(source,end,color,alpha * .762 * dust,h * .103,15);
    }
    const skid = extend(actor,direction,-Math.min(travel,h * 1.565));
    b.beam(add(skid,0,-h * .253),actor,color,alpha * .671 * recoil,h * .147,13);
    if (delivery === 'thrust') b.beam(skid,actor,IVORY,alpha * .742 * recoil,h * .064,16);
  }
  b.quad(foot, h * 1.194, h * .224, color, alpha * f.travel * .714,0,2,4);
}

function meleeStroke(b: Brush): void {
  const f = b.frame;
  const { actor, action, launch, windup, scale, fade, reduced, side } = f;
  const { prop, color, motif } = action.technique;
  const alpha = smooth(windup * 1.35) * fade;
  const strike = meleePose(f, launch);
  const giant = action.strong && action.awakened && motif === 'genesis';
  if (action.strong && !giant) b.crest(add(actor, 0, scale * 44), scale * 242, color, alpha, .39);
  if (action.technique.delivery === 'shield') {
    const shield = lerpPoint(actor, f.sweepTarget, action.index ? 1 : launch ** 2);
    const w = scale * (action.strong ? 101 : 72);
    b.quad(shield, w * 1.4, w * 1.4, GOLD, 0.54 * alpha, action.time, 7, 1);
    b.sprite(prop, shield, w, side * (0.16 - launch * 0.24), alpha);
    return;
  }
  rush(b,alpha);
  wake(b,strike,alpha);
  if (motif === 'windfire') {
    drawWindWheels(b, alpha);
  } else if (motif === 'frost' || motif === 'torrent') {
    drawTorrent(b, strike.pivot, strike.tip, alpha);
  } else if (motif === 'avalanche' || motif === 'stampede') {
    drawAvalanche(b, strike.pivot, strike.tip, alpha);
  } else if (action.strong && (motif === 'genesis' || motif === 'bronze')) {
    drawTitan(b,alpha,strike);
  } else if (motif === 'bronze') {
    // The offhand shield clears Xingtian's chest as the axe sweeps.
    const h=f.arena?.unitH??111*scale;
    const guard=add(actor,-side*h*.281,h*(.121+.17*launch));
    b.sprite('prop_xingtian_shield',guard,Math.min(62*scale,h*.516),side*(.112+.227*launch),alpha);
  } else if (action.strong && motif === 'river') {
    drawRiverGuard(b, strike, alpha);
  } else if (action.strong && (motif === 'prayer' || motif === 'fork')) {
    b.beam(f.home, strike.tip, [0.39, 0.74, 1], 0.73 * alpha, 57 * scale, 25);
  } else if (motif === 'bull') {
    const head = extend(strike.tip,strike.angle,-strike.width*.084);
    const trail = extend(head,strike.angle,-strike.width*.521);
    b.quad(head,strike.width*.899,strike.width*.768,RED,alpha*.864,strike.angle,1,11);
    b.wisp(trail,head,GOLD,alpha*.799,strike.width*.087);
    if (action.strong) {
      for (const dir of [-1,1]) {
        const tongue = extend(head,strike.angle+dir*2.48,strike.width*.226);
        b.quad(tongue,strike.width*.292,strike.width*.628,RED,alpha*.819,
          strike.angle-side*1.338+dir*.341,4,.13);
      }
    }
  } else if (motif === 'ember') {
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
    if (!b.quiet && launch > .385 && action.technique.delivery === 'thrust') {
      const through = smooth((launch - .372) / .573) * (1 - smooth((action.time - action.contactAt) / .172));
      const hub = extend(strike.tip, strike.angle, -strike.width * .235);
      b.quad(hub, strike.width * .298, strike.width * .499, color, alpha * through, strike.angle, 2, 3);
      b.beam(strike.pivot, strike.tip, IVORY, alpha * through * .828, strike.width * .196, 16);
    }
  }
  if (motif === 'ember') {
    b.quad(strike.center, strike.width, strike.width * .294, RED, alpha, strike.angle, 59, 0, false);
  } else {
    b.figure(prop, strike.center, strike.width, strike.angle, alpha, false, WHITE);
  }
  if (giant) drawTitanGrip(b,alpha);
  if (action.phase==='approach' || action.strikesUnit())
    b.star(strike.tip, scale * (11 + 18 * launch), IVORY, 0.88 * alpha);
}

/** A narrow inlay is drawn over the actual shaft, between the hilt
 * and blade. Unlike a second weapon sprite it cannot change its reach. */
export function drawChargedEdge(gl: GlEngine, f: MotionFrame): void {
  const { action, fade, windup, reduced, launch } = f;
  if (action.technique.delivery === 'eye' || action.technique.delivery === 'hound') drawGaze(gl, f);
  if (!reduced && action.awakened && action.strong && action.technique.delivery === 'blade') {
    drawSwordThread(new Brush(gl,f), shoulder(f));
  }
  if (!reduced && action.awakened && action.strong && action.cast.deityId === 'yuanshi') {
    drawJadePearl(new Brush(gl,f), shoulder(f));
  }
  if (action.technique.delivery === 'trinity' && action.phase !== 'approach' && !reduced && action.strikesUnit()) {
    const elapsed = action.time - action.contactAt;
    const life = elapsed / (action.last ? .174 : .109);
    if (life < 1) {
      const p = trinityPose(f, 1);
      const size = (f.arena?.unitH ?? 134 * f.scale) * (action.last ? 1.73 : action.index ? 1.04 : 1.38);
      if (action.awakened && action.last) {
        const stamp = size * (.63 + .57 * life);
        gl.pushFxQuad(f.target.x, f.target.y, stamp, stamp, [.212,.978,.817,1 - life],
          p.angle + .28 * life, 29, 0, 0, false);
      }
      // Leave the flash where the spear landed while the shaft withdraws.
      gl.pushFxQuad(f.target.x, f.target.y, size, size, [...IVORY, 1], p.angle, 20, action.index, life, false);
    }
  }
  if (action.grade < 2 || reduced || !action.strong || fade * windup < .02) return;
  const { delivery, color } = action.technique;
  const staff = delivery === 'avatar';
  const spear = delivery === 'trinity';
  if (!staff && !spear && (!action.close || delivery === 'shield')) return;
  if (staff && action.awakened) {
    const rod = cudgelPose(f, launch);
    const palm = palmSeal(rod, f.side);
    const d = (.184 + .176 * smooth(launch)) * rod.avatarWidth;
    gl.pushFxQuad(palm.x, palm.y, d, d, [.43,1,.83,windup * fade], -action.time, 29, 0, 0, true);
  }
  const { pivot, tip, width } = staff ? cudgelPose(f, launch) : spear ? trinityPose(f, launch) : meleePose(f, launch);
  const axis = bearing(pivot, tip), size = span(pivot, tip);
  const center = lerpPoint(pivot, tip, staff ? .54 : .4);
  gl.pushFxQuad(center.x, center.y, size * (staff ? .96 : .67), width * (staff ? .209 : .165),
    [...color, windup * fade * (.22 + action.grade * .135)], axis, 16, action.time, action.grade, true);
}

/** From a tight coil above the owner to a line of flight. These are
 * wind and embers, never target markers. The action clock also stops
 * their drift on a hit stop, pause or mid-cast viewport change. */
export function drawAction(gl: GlEngine, time: number, f: MotionFrame, quiet = false): void {
  if (!quiet && !f.reduced && f.action.strong && isCelestialArt(f.action.cast.deityId))return drawZenith(gl,f);
  if (f.windup <= 0 || f.fade <= 0) return;
  const b = new Brush(gl, f, quiet);
  gl.beginFxBatch();
  drawCastWind(b);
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

/** Sample velocity once at receipt. The tip of a sweeping bar travels
 * across the face of the card, not along the axis of its handle. */
function strikeDirection(f: MotionFrame): number {
  const {action:a,actor,target,arena,home,width,height}=f;
  const delivery = a.technique.delivery;
  if (delivery==='bolt') return Math.PI/2;
  if (a.close || delivery==='avatar' || delivery==='trinity') {
    const k=.934;
    const actorType=martialActor(f)?.[0];
    if (actorType==='wheels') {
      const wheel=wheelPose({...f,launch:k}).pair[a.index%2];
      return bearing(wheel.hub,target);
    }
    const prior = actorType ? martialPose(f,k).rod :
      delivery==='avatar' ? cudgelPose(f,k) : delivery==='trinity' ? trinityPose(f,k) :
      meleePose(a.sample(home,target,width,height,false,arena,k),k);
    if (span(prior.tip,target) > 1) return bearing(prior.tip,target);
  }
  return bearing(actor,target);
}

/** Only called when a delivered hit is consumed, never by a prop's end callback. */
export function playImpact(fx: FxSystem, f: MotionFrame): void {
  const { action, target: p, actor, side, scale } = f;
  if (action.hits.length && !action.support && !action.strikesUnit()) return;
  const { color, delivery, motif } = action.technique;
  const strong = action.strong;
  const first = !action.index;
  const final = action.last;
  const main = strong && (first || final);
  const force = scale * (main ? 1.45 : strong ? 1.12 : 0.84);
  const point = add(p, 0, 22 * scale);
  // An area spell has its own timed local strikes. A generic explosion at
  // the arithmetic centre would hit an empty lane or hide a different card.
  if (strong && (action.volley || isCelestialArt(action.cast.deityId) || motif==='genesis' || motif==='river') && !fx.reducedMotion && !fx.turbo) {
    fx.addShake(motif==='genesis'?9:4.5);
    return;
  }
  if (main && action.support && (motif==='dew'||motif==='stones') && !fx.reducedMotion && !fx.turbo) {
    // The waterline reaches the lotus root. Leave the revived portrait
    // and its first reading clear even when several wards land together.
    const size=f.arena?.unitH??126*scale;
    const y=p.y+size*.239;
    const tone=action.revivalTargets.size?GOLD:color;
    fx.spawnClip('cleanse_wave',p.x,y,size*1.24,size*.433,.431,[...tone,.416],0,false);
    fx.spawnRing(p.x,y,size*.086,size*.624,[...tone,.853],.497,4,false,true,.307);
    fx.spawnSparks(p.x,y,7,[...tone,.95],size*.846,6,.536,-size*.841,'star');
    return;
  }
  if (delivery!=='avatar') fx.spawnLight(point.x, point.y, 96 * force, [...color, main ? 0.72 : 0.49], 0.44);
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
  const detailed = !fx.reducedMotion && !fx.turbo;
  const axis = detailed ? strikeDirection(f) : bearing(actor,p);
  const unit = f.arena?.unitH ?? 126*scale;
  const cutting = action.close || delivery==='avatar' || delivery==='trinity' || delivery==='arrow' || delivery==='blade';
  if (detailed) fx.impacts.land(f,axis);
  if (detailed && cutting) {
    // Keep a dry underpainting beneath the coloured bristles. The forks
    // themselves are anchored at the sampled contact in BattleImpact.
    const reach = unit * (main ? 1.18 : delivery==='thrust' || delivery==='arrow' ? .94 : .78);
    const ink = extend(p,axis,reach*.16);
    fx.spawnSlash(ink.x,ink.y,reach,reach*(delivery==='cleave' ? .36 : .21),axis,[...INK,.82],5,.196,false);
    if (delivery==='avatar') {
      fx.spawnRing(p.x,p.y+unit*.43,12,unit*(final ? .96 : .71),[...GOLD,.61],.387,4,false,true,.28);
    } else if (delivery==='trinity') {
      fx.spawnFlame(p.x,p.y+force*25,force*46,[...RED,.9],.302);
    }
  } else if (delivery === 'avatar') {
    const { angle } = cudgelPose(f, 1);
    const direction = action.index % 2 && !final ? -1 : 1;
    // Fan fragments away from the end cap in the direction of travel.
    // Do not obscure the engraved handle with a full-width ink slash.
    const ink = add(p, 38 * side * scale, direction * 15 * scale);
    fx.spawnSlash(ink.x, ink.y, 145 * force, 43 * force, -0.2 * direction * side, [...INK, 0.88], 5, 0.32, false);
    fx.spawnRing(point.x, point.y, 12, 86 * force, [...GOLD, 0.68], 0.45, 4, false, true, 0.39);
    for (const i of [-1, 0, 1]) {
      const tip = extend(p, angle + direction * side * (0.57 + i * 0.72), (i ? 60 : 84) * force);
      fx.spawnBeam(p.x, p.y, tip.x, tip.y, (i ? 5 : 8) * scale, [...(i ? GOLD : IVORY), 0.73], 0.19, 14);
    }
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
  if (detailed && cutting) {
    const edge = extend(p,axis,unit*.105);
    fx.spawnSparks(edge.x,edge.y,main?14:strong?8:6,[...color,.95],unit*(main?3.24:2.75),
      unit*(main?.066:.051),main?.419:.347,unit*2.7,'streak',true,axis);
  } else {
    fx.spawnSparks(p.x, p.y, main ? 23 : strong ? 10 : 7, [...color, 1], 207 * force, main ? 10 : 7, 0.51, 163, 'shard');
  }
  if (main) {
    fx.spawnSparks(p.x, p.y, detailed && cutting ? 5 : 10, [...IVORY, 1], 282, 7, 0.43, 55, 'star');
    fx.addShockwave(p.x, p.y, final ? 0.91 : 0.65);
    fx.addRadialBlur(p.x, p.y, final ? 0.32 : 0.19);
    fx.addFlash(delivery === 'trinity' || delivery === 'silk' ? .036 : final ? 0.105 : 0.062, color);
  }
  fx.addShake(strong ? final ? 11 : first ? 7 : 3.4 : 2.65);
}
