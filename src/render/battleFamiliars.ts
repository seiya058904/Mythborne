import { clamp, lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { add, bearing, extend, GOLD, INK, IVORY, TAU, type Brush } from './battleBrush';

const TEAL: RGB = [.178,.916,.728];
const FROST: RGB = [.46,.873,1];
const LAPIS: RGB = [.174,.135,.433];
type Beast = 'prop_black_tiger' | 'prop_snow_bull' | 'prop_mo_qilin' | 'prop_black_panther';

/** All four mounts use a 128 x 96 plane and share the same named joints.
 * Moving the nose to a contact point must also carry shoulders and feet. */
export function steedPose(anchor: Point, width: number, roll: number, side: number, nose: boolean) {
  const joint = (x:number,y:number) => {
    const dx = (x - 64) * width * side / 128, dy = (y - 48) * width / 128;
    return {x:dx * Math.cos(roll) - dy * Math.sin(roll), y:dx * Math.sin(roll) + dy * Math.cos(roll)};
  };
  const hinge = nose ? joint(123,31) : joint(58,29);
  const center = add(anchor,-hinge.x,-hinge.y);
  const point = (x:number,y:number) => {
    const p = joint(x,y);
    return add(center,p.x,p.y);
  };
  return { center, width, roll, nose:point(123,31), shoulder:point(58,29),
    fore:point(87,84), hind:point(27,81), tail:point(8,44) };
}

function conjure(b: Brush, mount: Beast, p: ReturnType<typeof steedPose>, tone: RGB, alpha: number) {
  const { side, action, launch, reduced } = b.frame;
  b.figure(mount,p.center,p.width,p.roll,alpha,side < 0);
  const w = p.width, t = reduced ? 0 : action.time * 3.57;
  const foot = lerpPoint(p.fore,p.hind,.45);
  b.quad(foot,w*1.13,w*.163,INK,alpha*.963,0,1,.26,false);
  b.quad(foot,w*.926,w*.199,tone,alpha*.691,0,2,5);
  if (reduced || b.quiet) return;
  for (const toe of [p.fore,p.hind]) {
    const trample = extend(toe,p.roll,-side*w*(.382 + .271 * Math.sin(launch*Math.PI)));
    b.beam(trample,toe,tone,alpha*.711,w*.136,16);
    b.star(toe,w*.123,IVORY,alpha*.747);
    const wake = add(trample,-side*w*.257,-w*.055);
    b.ribbon(wake,add(trample,0,w*.086),toe,w*.133,tone,alpha*.836);
  }
  for (let i=0; i<3; i++) {
    const phase = i - 1;
    const end = add(p.tail, -side*w*(.28 + .157*Math.sin(t + i)), w * (.082*phase+.068*Math.cos(t + i)));
    b.beam(end, p.tail, i % 2 ? GOLD : tone, alpha * .542, w * .073, 23);
  }
}

/** The charge ends at the horn, underneath the iron staff. */
export function whiteBull(b: Brush, tip: Point, alpha: number) {
  const f = b.frame;
  const { actor, side, launch, windup, arena, action, reduced } = f;
  const w = Math.min(f.width * .478, (arena?.unitH ?? f.scale*148) * 1.265);
  const horn = lerpPoint(add(actor,side*w*.458,w*.152),tip,action.index ? 1 : smooth(launch * 1.07));
  const roll = side * (reduced ? -.06 : -.182 + .226 * launch - .12 * Math.sin(launch*Math.PI));
  const p = steedPose(horn,w * (.704 + .296*windup),roll,side,true);
  b.quad(p.center,w*1.71,w*.839,INK,.84*alpha,0,1,4,false);
  conjure(b,'prop_snow_bull',p,IVORY,alpha);
  b.arc(p.nose,w * .28,roll + side * .842,side * 2.16,GOLD,alpha*.728,.177);
  b.star(p.nose,w*.188,IVORY,alpha);
}

export function thunderMount(b: Brush, origin: Point, alpha: number) {
  const { action, side, launch, windup, arena, width, scale, reduced } = b.frame;
  const w = Math.min(width * .479, (arena?.unitH ?? scale * 144) * 1.72);
  const recoil = reduced ? 0 : Math.sin(launch*Math.PI);
  const shoulder = add(origin,-side * w*.198, w * (.244 - .116 * recoil));
  const p = steedPose(shoulder,w * (.68 + .32 * windup),side * (.07 - .121 * recoil),side,false);
  conjure(b,'prop_mo_qilin',p,FROST,alpha);
  const horn = add(p.nose, -side * w * .138, -w * (.39 + .049 * Math.sin(action.time*4)));
  b.lightning(horn,p.nose,FROST,alpha,w * .206,.422);
  b.lightning(origin,horn,GOLD,.72*alpha,w*.149,.438);
  b.star(p.nose,w*.181,IVORY,alpha);
}

export function tigerMount(b: Brush, origin: Point, alpha: number, night = false) {
  const { action, side, windup, launch, arena, width, reduced, scale } = b.frame;
  const w = Math.min(width*.464, (arena?.unitH ?? scale * 133)*1.62);
  const stride = reduced ? 0 : Math.sin(Math.PI*launch);
  const shoulder = add(origin, -side*w * (.181 - .127*stride), w*(.194 - .105*stride));
  const p = steedPose(shoulder,w * (.632 + windup*.368),side*(.05 - .145*stride),side,false);
  conjure(b,night?'prop_black_panther':'prop_black_tiger',p, night ? LAPIS : GOLD,alpha);
  if (night) {
    b.quad(p.center,w*1.77,w*1.14,LAPIS,alpha*.88,0,1,2,false);
    b.arc(p.center,w*.371,action.time,4.926,FROST,alpha*.762,.053);
    return p;
  }
  const whip = add(p.shoulder,0,w*-.079);
  const turn = side * (.419 - .278 * Math.cos(launch * Math.PI));
  b.sprite('prop_thunder_whip',whip,w * .745,turn,alpha);
  b.star(p.nose,w*.129,IVORY,alpha);
  return p;
}

/** The water curse leaves the familiar's jaw. On the single-target
 * command the three tablets fold around the victim, while the column
 * torrent races on from the previous contact without a fresh windup. */
export function drawUndertow(b: Brush, origin: Point): void {
  const f = b.frame;
  const { action: a, windup, launch, fade, reduced, scale, side, target } = f;
  const alpha = windup * fade;
  const w = Math.min(f.width * .324, scale * 133);
  const time = reduced ? 0 : a.time - a.windupAt;
  const binding = a.cast.skillKind === 'exclusive';
  const mount = a.awakened ? tigerMount(b, origin, alpha, true) : undefined;
  const root = mount ? add(mount.nose, -side * w * .076, w * .047) : origin;
  const start = a.previousPoint ?? root;
  const k = a.index ? smooth(launch) : launch ** 1.326;
  const angle = bearing(start, target);
  const travel = (q: number) => add(lerpPoint(start, target, q), 0,
    -Math.sin(Math.PI * q) * w * (binding ? .957 : a.index ? .25 : .427));
  const tip = travel(k);
  const tone = a.technique.color;
  b.quad(tip, w * 2.194, w * 2.083, LAPIS, alpha * .824, 0, 1, 8, false);
  b.quad(root, w * 1.09, w * 1.09, tone, alpha, 0, 2, 3);
  if (binding) {
    const seal = w * (1.21 - .566 * k);
    b.quad(tip, seal * 1.731, seal * 1.688, tone, alpha, .378 * time, 7, 1);
    for (let i = 0; i < 3; i++) {
      const phi = time * 2.443 + i * TAU / 3;
      const p = extend(tip, phi, seal * .576);
      b.sprite('prop_talisman_seal', p, w * (.317 - .134 * k),
        phi + Math.PI * .5, alpha, false, false, FROST);
      b.arc(tip, seal * .561, phi, 1.926, FROST, alpha, .062);
      b.wisp(root, p, tone, alpha * .763, w * .092);
    }
  } else {
    const front = travel(Math.max(0, k - .055));
    const bank = k > .001 ? bearing(front, tip) : angle;
    for (const sign of [-1, 1]) {
      const surf = extend(tip, bank + sign * 1.931, w * .288);
      b.arc(surf, w * .429, bank - sign * .751, -sign * 2.379, LAPIS, alpha, .328, false);
      b.arc(surf, w * .444, bank - sign * .608, -sign * 2.29, FROST, alpha, .138);
      for (let i = 0; i < 4; i++) {
        const tail = travel(Math.max(0, k - .52 + .07 * i));
        const line = extend(tip, bank + sign * 1.71, w * (.099 + .128 * i));
        b.wisp(tail, line, i % 2 ? FROST : tone, alpha, w * .143);
      }
    }
  }
  b.sprite(a.technique.prop, tip, w * (binding ? .564 - .338 * k : .743 - .361 * k), -time, alpha);
  b.star(tip, w * .364, FROST, alpha);
}

function antlers(b: Brush, origin: Point, size: number, alpha: number) {
  const { windup, reduced, action } = b.frame;
  const t = reduced ? 0 : action.time;
  for (const sign of [-1,1]) {
    const base = add(origin, sign*size*.285, -size*.234);
    const bend = add(origin, sign*size*.517, -size*.429);
    const tip = add(origin, sign*size*.615, -size*(.721 + .049*Math.sin(t*2)));
    const active = lerpPoint(bend,tip,smooth(windup));
    for (const [a,p] of [[base,bend],[bend,active]]) {
      b.beam(a,p,TEAL,alpha*.97,size*.141,19,false);
      b.beam(a,p,IVORY,alpha*.79,size*.043,12);
    }
    for (const n of [0,1]) {
      const branch = lerpPoint(base,active,.33 + n*.31);
      const bud = add(branch,sign*size*(.077-n*.188),size*-.172);
      b.beam(branch,bud,TEAL,alpha*.88,size*.063,19);
      b.quad(bud,size*.133,size*.058,IVORY,alpha,-Math.PI/2,28,0,false);
    }
    b.star(active,size*.111,IVORY,alpha);
  }
}

function pageFlight(origin: Point, end: Point, k: number, lift: number) {
  return add(lerpPoint(origin, end, smooth(k)),0,-Math.sin(k*Math.PI)*lift);
}

/** Bai Ze casts an individual leaf at each enemy, then sends ink back
 * through the open book. Only a real heal can light an allied page. */
export function drawBook(b: Brush, origin: Point) {
  const f: MotionFrame = b.frame;
  const { action, side, scale, windup, launch, fade, target, reduced, arena } = f;
  const ex = action.cast.skillKind === 'exclusive';
  const color = ex ? FROST : TEAL;
  const alpha = windup * fade;
  const t = reduced ? 0 : action.time;
  const w = Math.min(f.width * .422,(arena?.unitH ?? scale * 143) * (ex ? 1.08 : 1.258));
  const center = add(origin,0,w * (.131 + .035 * Math.sin(t*3.2)));
  const shine = alpha * (1 - smooth((action.time - action.contactAt)/.384));
  b.crest(center,w*1.719,color,alpha*.41);
  b.quad(center,w*1.87,w*1.265,INK,alpha*.919,0,1,2,false);
  if (!b.quiet) {
    const lift = action.index ? 1 : smooth(launch);
    const spread = reduced ? 1 : smooth(windup*.96);
    const panel = add(center,0,-w*(.141+.126*lift));
    const width = Math.min(f.width*.839,w*2.218) * (.193 + .807*spread);
    const tilt = side * (.1 - lift*.176);
    b.gl.pushFxQuad(panel.x,panel.y,width,w*.911,[...color,alpha*.956],tilt,48,t*1.56,0,false);
    for (const dir of [-1,1]) {
      const pin = extend(panel,tilt,dir*width*.506);
      b.quad(pin,w*.965,w*.083,GOLD,alpha,tilt+Math.PI*.5,44,0,false);
      const bottom = extend(pin,tilt+Math.PI*.5,w*.403);
      b.star(bottom,w*.146,IVORY,alpha);
    }
  }
  if (action.awakened) antlers(b,center,w,alpha);
  const open = .57 + .43 * smooth(windup);
  const roll = side * (-.18 + .231 * open) + .061*Math.sin(t*2.03);
  b.figure('prop_celestial_book',center,w * open,roll,alpha,side<0);
  const hinge = add(center,0,-w*.164);
  const many = action.hits.length;
  const orbit = w * .611;
  for (let i=0; i<many; i++) {
    if (i < action.index) continue;
    const current = i === action.index;
    const a = -(i + 1) * Math.PI / (many + 1);
    const seat = add(hinge,Math.cos(a)*orbit,Math.sin(a)*orbit*.842);
    const source = lerpPoint(hinge,seat,windup);
    const paper = current ? pageFlight(source,target,launch,w*.225) : source;
    const pulse = current ? smooth(launch * 2) : 0;
    const sw = w*(.173 + pulse * .235);
    const tilt = mixRotation(a,side,pulse,t+i);
    b.sprite(ex ? 'prop_third_eye' : 'prop_talisman_seal',paper,sw,tilt,current ? shine : alpha);
    if (current) {
      const k = action.index ? 1 : launch;
      b.beam(hinge,paper,color,alpha*(.273+.58*k),w*.136,22);
      if (launch > .18) {
        const past = pageFlight(source,target,clamp(launch-.276),w*.225);
        b.ribbon(source,pageFlight(source,target,launch*.5,w*.225),paper,w*.123,color,shine);
        b.beam(past,paper,IVORY,shine*.82,w*.091,19);
      }
      b.star(paper,sw*.851,IVORY,shine);
      if (action.phase !== 'approach') b.quad(target,w*.915,w*.915,color,shine,t,29,0,false);
    }
  }
  if (action.phase === 'recovery') {
    for (const uid of action.recipientUids) {
      if (!action.responded.has(uid)) continue;
      const ally = f.receivers[action.recipientUids.indexOf(uid)];
      if (!ally) continue;
      b.beam(hinge,ally,color,alpha*.625,w*.076,23);
      b.quad(ally,w*.714,w*.217,color,alpha,.041,2,3);
    }
  }
}

function mixRotation(a: number, side: number, k: number, t: number) {
  return (a + Math.PI / 2) * .68 * (1 - k) + side * k * TAU + .131 * Math.sin(t * 2.08);
}
