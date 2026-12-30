import { GOLD, IVORY, bearing } from './battleBrush';
import { castSky, type BattleSky } from './battleSky';
import { smooth, type ArenaProjection, type MotionFrame, type Point, type RGB } from './battleMotion';
import type { GlEngine } from './glEngine';
import { BattleSeals } from './battleSeals';

interface Print extends Point {
  age: number;
  radius: number;
  tone: RGB;
  angle: number;
  foot: number;
  body: boolean;
  lightning: boolean;
  heavy: boolean;
  cut?: 'cleave' | 'thrust' | 'sweep';
  critical: boolean;
  last: boolean;
  index: number;
}

interface Release extends Point {
  age: number;
  lifetime: number;
  width: number;
  height: number;
  home: Point;
  light: BattleSky;
}

interface Shell extends Point {
  uid: string;
  size: number;
  age: number;
  tone: RGB;
  struck?: 'block' | 'break';
  incoming?: number;
}

/** A hit is consumed once, even if the pose is re-sampled on resize.
 * All fragments run on the stopped effect clock. Only a confirmed final
 * casualty carries the current cast's light beyond the end of the pose. */
export class BattleImpact {
  readonly seals=new BattleSeals();
  private marks: Print[] = [];
  private shields: Shell[] = [];
  private blossoms: Array<Shell & { revival: boolean }> = [];
  private release?: Release;
  private readonly tintBuf = new Float32Array(4);
  private tint(rgb: readonly [number, number, number], a: number): Float32Array {
    this.tintBuf[0] = rgb[0]; this.tintBuf[1] = rgb[1]; this.tintBuf[2] = rgb[2]; this.tintBuf[3] = a;
    return this.tintBuf;
  }
  private tint4(r: number, g: number, b: number, a: number): Float32Array {
    this.tintBuf[0] = r; this.tintBuf[1] = g; this.tintBuf[2] = b; this.tintBuf[3] = a;
    return this.tintBuf;
  }

  clear(): void {
    this.seals.clear();
    this.marks.length = 0;
    this.shields.length = 0;
    this.blossoms.length = 0;
    this.release = undefined;
  }

  reflow(p: ArenaProjection, width: number, height: number): void {
    this.seals.reflow(p);
    for (const mark of this.marks) {
      Object.assign(mark, p.point(mark.x, mark.y));
      mark.radius *= p.scale;
      mark.foot *= p.scale;
    }
    for (const shield of [...this.shields, ...this.blossoms]) {
      Object.assign(shield, p.point(shield.x, shield.y));
      shield.size *= p.scale;
    }
    const c = this.release;
    if (c) {
      Object.assign(c, p.point(c.x, c.y), { width, height });
      c.home = p.point(c.home.x, c.home.y);
    }
  }

  guard(uid: string, p: Point, size: number, tone?: RGB): void {
    if (this.shields.some(s => s.uid === uid && !s.struck)) return;
    this.shields.push({ uid, x: p.x, y: p.y, size, tone: tone ?? [.23, .74, 1], age: 0 });
  }

  intercept(uid: string, p: Point, size: number, broken: boolean, incoming = 0): void {
    // Replace an unfinished casting halo at the actual damage snapshot.
    // A subsequent re-application can coexist with the outgoing shards.
    const i = this.shields.findIndex(s => s.uid === uid && s.struck !== 'break');
    const shell: Shell = { uid, x:p.x, y:p.y, size, age:0, tone:[.28,.82,1], struck:broken?'break':'block', incoming };
    if (i < 0) this.shields.push(shell);
    else this.shields[i] = shell;
  }

  bloom(uid: string, p: Point, size: number, revival: boolean): void {
    const active = this.blossoms.find(s => s.uid === uid);
    if (active) {
      // A shield/heal relay can run into a return from death. Promote
      // the open bud once, never restart it with the follow-up heal.
      if (revival && !active.revival)
        Object.assign(active,{ x:p.x, y:p.y, size, tone:GOLD, age:0, revival:true });
      return;
    }
    this.blossoms.push({ uid, x: p.x, y: p.y, size, tone: revival ? GOLD : [.18, .82, .651], age: 0, revival });
  }

  land(f: MotionFrame, axis = bearing(f.actor,f.target)): void {
    const { action: a, target, scale, arena } = f;
    const { color, delivery } = a.technique;
    const heavy = a.strong && (!a.index || a.last);
    const body = a.close || delivery === 'avatar' || delivery === 'trinity' || delivery === 'tower';
    const cut = delivery==='cleave' ? 'cleave' :
      delivery==='thrust' || delivery==='trinity' || delivery==='arrow' ? 'thrust' :
      delivery==='sweep' || delivery==='avatar' || delivery==='blade' ? 'sweep' : undefined;
    if (!cut && !body && !heavy) return;
    // Keep the centre of a formation readable as a large spell sweeps through it.
    const size = arena ? Math.min(scale * 1.29, arena.unitH / 131) : scale;
    const force = (heavy ? a.last ? 1.48 : 1.23 : a.strong ? .94 : .71) * (a.damagedUids.size > 1 ? .83 : 1);
    this.marks.push({
      x: target.x, y: target.y, age: 0,
      foot: (arena?.unitH ?? scale * 138) * .47, lightning: delivery === 'bolt',
      radius: (a.volley ? 81 : 129) * size * force, tone: color, angle: axis, cut,
      critical: !!a.hits[a.index]?.crit,
      body: body && heavy, heavy, last: heavy && a.last, index: a.index,
    });
    if (this.marks.length > 6) this.marks.shift();
  }

  finish(x: number, y: number, width: number, height: number, f: MotionFrame | null, remaining: number): void {
    this.release = {
      x, y, width, height, age: 0, home: f ? { ...f.home } : { x, y },
      // Fade with the last number. Never delay the result to fit the light.
      lifetime: Math.max(.797, remaining - .046),
      light: f && castSky(f, 1, 0, 0) || {
        mode: 0, grade: 0, tone: GOLD,
        time: 0, weight: 0, aspect: width / height, windup: 1, launch: 1,
        startX: 0, startY: 0, endX: 0, endY: 0, impact: 0, finish: 0,
      },
    };
  }

  update(dt: number): void {
    this.seals.update(dt);
    for (let i = this.blossoms.length - 1; i >= 0; i--) {
      const flower = this.blossoms[i];
      if ((flower.age += dt) > (flower.revival ? 1.03 : .64)) this.blossoms.splice(i, 1);
    }
    for (let i = this.shields.length - 1; i >= 0; i--) {
      const s = this.shields[i];
      if ((s.age += dt) > (s.struck === 'break' ? .46 : s.struck ? .23 : .74)) this.shields.splice(i, 1);
    }
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i];
      if ((m.age += dt) >= (m.body ? .77 : m.heavy ? .43 : .26)) this.marks.splice(i, 1);
    }
    if (this.release && (this.release.age += dt) >= this.release.lifetime) this.release = undefined;
  }

  sky(zoom: number, dx: number, dy: number): BattleSky | undefined {
    const c = this.release;
    if (!c) return;
    const { age, width, height, light } = c;
    const t = age / c.lifetime;
    const x = (n: number) => (n / width - .5) * zoom + .5 + dx / width;
    const y = (n: number) => (n / height - .5) * zoom + .5 + dy / height;
    return {
      ...light, time: light.time + age, aspect: width / height,
      weight: Math.max(light.weight, .78 * smooth(age / .19)) * (1 - smooth((t - .226) / .774)),
      impact: light.impact * (1 - smooth(age / .43)), finish: t,
      startX: x(c.home.x), startY: y(c.home.y), endX: x(c.x), endY: y(c.y),
    };
  }

  ground(gl: GlEngine): void {
    for (const m of this.marks) {
      if (m.heavy && m.age < .43) {
        // Low grazing light remains at the point of impact as the card recoils.
        const t = m.age / .43;
        const span = m.radius * (m.lightning ? 2.14 : 1.76);
        gl.pushFxQuad(m.x,m.y+m.foot*1.21,span,span*.35,this.tint(m.tone,.96*(1-smooth(t))),
          0,61,t,m.lightning ? 1 : 0,true);
      }
      if (!m.body) continue;
      const w = m.radius * 2.49;
      const phase = m.age / .77;
      gl.pushFxQuad(m.x, m.y + m.foot, w, w * .34,
        this.tint(m.tone, .99 * (1 - smooth((phase - .34) / .66))), 0, 10, phase, m.index * .337, false);
    }
  }

  overlay(gl: GlEngine): void {
    this.seals.draw(gl);
    let hasRevival=false;
    for (const flower of this.blossoms) {
      const { x, y, size, age, tone, revival } = flower;
      const t = age / (revival ? 1.03 : .64);
      const open = smooth(t * 3.26);
      const w = size * (revival ? 1.114 : .886) * (.55 + .45 * open);
      const rise = y + size * (.243 - .077 * open);
      const opacity = 1 - smooth((t - .51) / .49);
      if (opacity <= .01) continue;
      gl.pushFxQuad(x,rise,w,w*(revival?.375:.353),this.tint(tone,opacity*.93),0,25,t,revival?1:0,false);
      gl.pushFxQuad(x,rise+size*.071,w*1.13,w*.272,this.tint(tone,opacity*.49),0,1,0,7,true);
      // Outside petals break away in pairs, turn edge-on and drift up
      // along the margins. Reserve the middle for the heal/shield total.
      for (let i=0;i<6;i++) {
        const side=i%2?-1:1;
        const k=(t-.043*i)*1.263;
        if(k<=0||k>=1)continue;
        const air=Math.sin(k*Math.PI);
        const fold=k*6.17+i*1.37;
        const arc=side*(.249+air*(.144+.014*i)+.036*Math.sin(fold)+.125*k);
        const drift=.234-(.639+.028*i)*k-.04*air;
        const d=size*(.136+.025*(i%3))*(1-.24*k);
        const turn=side*(k*2.86+i*.634-1.12);
        const alpha=Math.min(1,air*1.33)*opacity;
        gl.pushFxQuad(x+arc*size,y+drift*size,d,d*(.19+.423*Math.abs(Math.cos(fold))),
          this.tint(i%3===2?IVORY:tone,alpha),turn,28,k,-1,false);
      }
      if (revival) hasRevival=true;
    }
    // Keep the gold threads together in front of the open flowers. Their
    // halos can share the following additive pass with any incoming wards.
    if (hasRevival) {
      for(const {x,y,size,tone,revival,age} of this.blossoms) {
        if(!revival)continue;
        const t=age/1.03;
        const opacity=1-smooth((t-.51)/.49);
        const d = size * (.96 + .299 * smooth(t * 1.72));
        gl.pushFxQuad(x, y, d, d, this.tint(tone, opacity * .82), 0, 14, t * 3, 4, true);
        for (const sign of [-1, 1]) {
          const lift=(t+(sign>0?.06:.02))*1.22;
          if(lift<1)gl.pushFxQuad(x+sign*size*.324,y-size*.157,size*1.084,size*.324,
            this.tint(tone,opacity),-Math.PI*.5+sign*.226,63,lift,-sign*.54,false);
        }
      }
    }
    for (const s of this.shields) {
      if (s.struck) {
        const broken = s.struck === 'break';
        const t = s.age / (broken ? .46 : .23);
        const span = s.size * (broken ? 2.07 : 1.31);
        // Encode atan2 in the broken shell's brush parameter. Even -PI
        // stays above the intact rim's .5 threshold.
        const fracture = broken ? 4 + (s.incoming ?? 0) : 0;
        gl.pushFxQuad(s.x,s.y,span,span*1.09,this.tint(s.tone,1-smooth((t-.23)/.77)),
          0,62,t,fracture,false);
        this.reflect(gl,s,t,broken);
        continue;
      }
      const q = s.age / .74;
      const size = s.size * (.954 + .147 * smooth(q * 4.7) - .091 * smooth((q - .3) * 2.8));
      gl.pushFxQuad(s.x, s.y, size, size * 1.22, this.tint(s.tone, .882 * (1 - smooth((q - .41) / .59))),
        0, 13, q, 1, true);
    }
    for (const m of this.marks) {
      const t = m.age / (m.body ? .25 : .19);
      if (t < 1 && m.cut) this.cut(gl,m,t);
      else if (t < 1) {
        const w = m.radius * 1.98;
        if (m.heavy) {
          const span = w * (m.last ? 1.19 : .957);
          gl.pushFxQuad(m.x,m.y,span,span*.81,this.tint(m.tone,.99*(1-smooth(t))),
            m.angle,47,t,.317*m.index,false);
        }
        gl.pushFxQuad(m.x, m.y, w, w * .80, this.tint(m.tone, (1 - smooth(t)) * (m.heavy ? .68 : .86)),
          m.angle + m.index * .21, 11, t, 1, false);
      }
      if (m.body) this.debris(gl, m);
    }
    if (this.release) this.ascend(gl, this.release);
  }

  /** Chisel, needle or axe. The first glint is the metal in contact. The
   * forked grain runs past it and opens up as the victim recoils. Use the
   * same non-additive pass for the highlights and the unlit stone faces. */
  private cut(gl: GlEngine, m: Print, t: number) {
    const thrust = m.cut === 'thrust', axe = m.cut === 'cleave';
    const d = m.radius * (m.critical ? 1.14 : 1);
    const force = 1 - smooth(t);
    const reach = 1 - (1-t) ** 3;
    const length = d * (thrust ? 1.78 : axe ? 1.42 : 1.63);
    const width = d * (thrust ? .53 : axe ? 1.46 : .87);
    gl.pushFxQuad(m.x,m.y,length,width,this.tint(m.tone,.96),m.angle,33,m.index,t,false);
    if (gl.qualityTier === 'low') return;
    const count = m.critical || m.heavy ? 4 : 2;
    for (let i=0; i<count; i++) {
      const side = i%2 ? -1 : 1;
      const wide = i>=2;
      const chip = axe && !wide;
      const angle = m.angle + side * (thrust ? .19 : axe ? .71 : .39) *
        (1 + (wide ? .96 : 0) + reach*.37) + (axe ? 0 : .08);
      const travel = d * (.33 + .54 * reach) * (wide ? .73 : 1);
      const w = d * (chip ? .23 : wide ? .36 : .58) * (1-.49*t);
      const h = d * (chip ? .112 : wide ? .056 : thrust ? .046 : .082);
      gl.pushFxQuad(m.x+Math.cos(angle)*travel,m.y+Math.sin(angle)*travel+(chip ? d*t*(.48*t-.31) : 0),
        w,h,this.tint(wide && m.critical ? GOLD : m.tone,force),angle+(chip ? side*2.42*t : 0),chip?39:38,t,i,false);
    }
  }

  /** A glancing strike spreads round the incident side of the rim. If
   * it gives way, flecks of enamel travel outwards from that same point.
   * All the pieces share the shell's material pass. */
  private reflect(gl: GlEngine, s: Shell, t: number, broken: boolean) {
    const normal = (s.incoming ?? 0) + Math.PI;
    const nx = Math.cos(normal), ny = Math.sin(normal);
    const h = s.size;
    const x = s.x + nx * h * .533, y = s.y + ny * h * .577;
    const pulse = 1 - smooth(t * (broken ? 2.68 : 1.18));
    if (pulse > .01) {
      const length = h * (.36 + .48 * (1 - pulse));
      gl.pushFxQuad(x,y,length,h*.193,this.tint4(.17,.72,1,pulse),normal+Math.PI/2,70,pulse,1,false);
    }
    if (gl.qualityTier==='low') return;
    for (const side of [-1,1]) {
      if (!broken) {
        const angle = normal + side * (.14 + t * (2.35 - t));
        const reach = h * (.554 - .03 * Math.sin(t * Math.PI));
        gl.pushFxQuad(s.x+Math.cos(angle)*reach,s.y+Math.sin(angle)*reach*1.09,h*.188,h*.067,
          this.tint4(.55,.94,1,1-smooth(t)),angle+Math.PI/2,64,0,0,false);
      } else {
        for (let i=0; i<2; i++) {
          const lift=h*t*(.35+i*.18)*(1.52-t);
          const tangent=h*side*t*(.71-i*.38);
          gl.pushFxQuad(x+nx*lift-ny*tangent,y+ny*lift+nx*tangent+h*t*(.64*t-.38),
            h*(.161-.073*i),h*(.058-.02*i),this.tint4(.32,.86,1,1-smooth(t)),normal+side*(.38+i+4*t),64,0,0,false);
        }
      }
    }
  }

  private debris(gl: GlEngine, m: Print): void {
    const count = m.last ? 13 : 9;
    for (let i = 0; i < count; i++) {
      const k = (i * .618033 + .11) % 1;
      const t = m.age / (.34 + .37 * k);
      if (t > 1) continue;
      const dir = i % 2 ? 1 : -1;
      const w = m.radius * (.028 + .084 * k);
      const x = m.x + dir * m.radius * (.08 + t * (.62 + (i % 3) * .32));
      const y = m.y + m.foot * .77 - m.radius * ((.32 + k * .38) * 4 * t * (1 - t) - .10 * t);
      gl.pushFxQuad(x, y, w, w * 1.46, this.tint(m.tone, 1 - smooth((t - .67) / .33)),
        t * dir * (3.4 + k * 3.8), 12, 0, 0, false);
    }
  }

  private ascend(gl: GlEngine, c: Release): void {
    const unit = Math.min(c.width * .00178, c.height * .00154);
    const progress = c.age / c.lifetime;
    // Gold leaves peel off the corners of the last card. The larger
    // shards turn edge-on, linger, then vanish through the light shaft.
    const gate = smooth(progress * 3.48) * (1 - smooth((progress - .49) / .51));
    const w = unit * (114 + 113 * progress);
    const y = c.y + unit * 57;
    gl.pushFxQuad(c.x, y, w, w * .33, this.tint(GOLD, gate * .749), 0, 2, progress, 4, true);
    gl.pushFxQuad(c.x, y, w * .853, w * .291, this.tint(IVORY, gate * .74), 0, 7, progress, 1, true);
    for (let i = 0; i < 24; i++) {
      const seed = (i * .618033 + .23) % 1;
      const t = (progress - .42 * seed) / .58;
      if (t <= 0 || t >= 1) continue;
      const phase = t * 4.83 + i * Math.PI + seed * 1.43;
      const x = c.x + Math.sin(phase) * unit * (27 + seed * 37 + t * 56);
      const py = y - unit * ((53 + seed * 36) * t + (174 + seed * 114) * t * t);
      const size = unit * (12 + 23 * seed) * (1 - t * .42);
      const alpha = smooth(t / .17) * (1 - smooth((t - .63) / .37));
      const angle = Math.atan2(-63 - 563 * t, 245 * Math.cos(phase));
      const turn = .3 + .7 * Math.abs(Math.cos(phase * 1.57 + i));
      gl.pushFxQuad(x, py, size, size * .523 * turn, this.tint(i % 3 ? GOLD : c.light.tone, alpha),
        angle, 28, seed, 2, false);
      if (i % 2) gl.pushFxQuad(x, py, size * 1.29, size * 1.36, this.tint(IVORY, alpha * turn),
        angle + .26, 37, seed, 2, true);
    }
  }
}
