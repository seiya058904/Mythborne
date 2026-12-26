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

  intercept(uid: string, p: Point, size: number, broken: boolean): void {
    // Replace an unfinished casting halo at the actual damage snapshot.
    // A subsequent re-application can coexist with the outgoing shards.
    const i = this.shields.findIndex(s => s.uid === uid && s.struck !== 'break');
    const shell: Shell = { uid, x:p.x, y:p.y, size, age:0, tone:[.28,.82,1], struck:broken?'break':'block' };
    if (i < 0) this.shields.push(shell);
    else this.shields[i] = shell;
  }

  bloom(uid: string, p: Point, size: number, revival: boolean): void {
    if (this.blossoms.some(s => s.uid === uid)) return;
    this.blossoms.push({ uid, x: p.x, y: p.y, size, tone: revival ? GOLD : [.27, .97, .83], age: 0, revival });
  }

  land(f: MotionFrame): void {
    const { action: a, actor, target, scale, arena } = f;
    const { color, delivery } = a.technique;
    const heavy = a.strong && (!a.index || a.last);
    const body = a.close || delivery === 'avatar' || delivery === 'trinity' || delivery === 'tower';
    if (!body && !heavy) return;
    // Keep the centre of a formation readable as a large spell sweeps through it.
    const size = arena ? Math.min(scale * 1.29, arena.unitH / 131) : scale;
    const force = (heavy ? a.last ? 1.48 : 1.23 : a.strong ? .94 : .71) * (a.damagedUids.size > 1 ? .83 : 1);
    this.marks.push({
      x: target.x, y: target.y, age: 0,
      foot: (arena?.unitH ?? scale * 138) * .47, lightning: delivery === 'bolt',
        radius: (a.volley ? 81 : 129) * size * force, tone: color, angle: bearing(actor, target),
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
        gl.pushFxQuad(m.x,m.y+m.foot*1.21,span,span*.35,[...m.tone,.96*(1-smooth(t))],
          0,61,t,m.lightning ? 1 : 0,true);
      }
      if (!m.body) continue;
      const w = m.radius * 2.49;
      const phase = m.age / .77;
      gl.pushFxQuad(m.x, m.y + m.foot, w, w * .34,
        [...m.tone, .99 * (1 - smooth((phase - .34) / .66))], 0, 10, phase, m.index * .337, false);
    }
  }

  overlay(gl: GlEngine): void {
    this.seals.draw(gl);
    for (const flower of this.blossoms) {
      const { x, y, size, age, tone, revival } = flower;
      const t = age / (revival ? 1.03 : .64);
      const w = size * (revival ? 1.36 : .991) * (.53 + .47 * smooth(t * 4.5));
      const opacity = 1 - smooth((t - .51) / .49);
      gl.pushFxQuad(x, y + size * .201, w, w * .477, [...tone, opacity], 0, 25, t, revival ? 1 : 0, false);
      gl.pushFxQuad(x, y + size * .28, w * 1.21, w * .36, [...tone, opacity * .82], 0, 1, 0, 7, true);
      // The recipient, not the caster, sheds the petals. Keep the
      // centre column clear for healing and shield totals.
      for (const side of [-1,1]) for (let i=0; i<3; i++) {
        const k = (t-i*.077)*1.19;
        if (k<=0 || k>=1) continue;
        const arc = side*(.283 + .185*Math.sin(k*Math.PI) + i*.052);
        const drift = .29 - (.72 + i*.059)*k;
        const d = size*(.082+.027*i);
        gl.pushFxQuad(x+arc*size, y+drift*size, d, d*(.38+.26*Math.sin(k*6+i)),
          [...(i===1 ? IVORY : tone), Math.sin(k*Math.PI)],side*(k*3.71+i),28,k,2,false);
      }
      if (revival) {
        const d = size * (.94 + .4 * smooth(t * 1.72));
        gl.pushFxQuad(x, y, d, d, [...tone, opacity * .86], 0, 14, t * 3, 4, true);
        for (const sign of [-1, 1]) {
          gl.pushFxQuad(x + sign * size * .324, y - size * .13, size * 1.75, size * .19,
            [...tone, opacity * .86], -Math.PI / 2, 3, t, 13, true);
        }
      }
    }
    for (const s of this.shields) {
      if (s.struck) {
        const broken = s.struck === 'break';
        const t = s.age / (broken ? .46 : .23);
        const span = s.size * (broken ? 2.07 : 1.31);
        gl.pushFxQuad(s.x,s.y,span,span*1.09,[...s.tone,1-smooth((t-.23)/.77)],
          0,62,t,broken ? 1 : 0,false);
        continue;
      }
      const q = s.age / .74;
      const size = s.size * (1.08 + .23 * smooth(q * 4.7) - .08 * smooth((q - .3) * 2.8));
      gl.pushFxQuad(s.x, s.y, size, size * 1.14, [...s.tone, .91 * (1 - smooth((q - .41) / .59))],
        0, 13, q, 1, true);
    }
    for (const m of this.marks) {
      const t = m.age / (m.body ? .25 : .19);
      if (t < 1) {
        const w = m.radius * 1.98;
        if (m.heavy) {
          const span = w * (m.last ? 1.19 : .957);
          gl.pushFxQuad(m.x,m.y,span,span*.81,[...m.tone,.99*(1-smooth(t))],
            m.angle,47,t,.317*m.index,false);
        }
        gl.pushFxQuad(m.x, m.y, w, w * .80, [...m.tone, (1 - smooth(t)) * (m.heavy ? .68 : .86)],
          m.angle + m.index * .21, 11, t, 1, false);
      }
      if (m.body) this.debris(gl, m);
    }
    if (this.release) this.ascend(gl, this.release);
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
      gl.pushFxQuad(x, y, w, w * 1.46, [...m.tone, 1 - smooth((t - .67) / .33)],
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
    gl.pushFxQuad(c.x, y, w, w * .33, [...GOLD, gate * .749], 0, 2, progress, 4, true);
    gl.pushFxQuad(c.x, y, w * .853, w * .291, [...IVORY, gate * .74], 0, 7, progress, 1, true);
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
      gl.pushFxQuad(x, py, size, size * .523 * turn, [...(i % 3 ? GOLD : c.light.tone), alpha],
        angle, 28, seed, 2, false);
      if (i % 2) gl.pushFxQuad(x, py, size * 1.29, size * 1.36, [...IVORY, alpha * turn],
        angle + .26, 37, seed, 2, true);
    }
  }
}
