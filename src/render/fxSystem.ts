import type { FxClipInstance, GlEngine, ShockwaveItem } from './glEngine';
import type { SignatureVfxId } from '../types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  t: number;
  life: number;
  gravity: number;
  color: [number, number, number, number];
  star: boolean;
  additive: boolean;
}

interface RingFx {
  x: number;
  y: number;
  r0: number;
  r1: number;
  t: number;
  life: number;
  thick: number;
  color: [number, number, number, number];
  bagua: boolean;
  additive: boolean;
}

interface BeamFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  t: number;
  life: number;
  substyle: number; // <10 lightning, 10..19 laser, 20..29 silk/wave ribbon, >=30 dark void rift sheath
  seed: number;
  color: [number, number, number, number];
  additive: boolean;
}

interface GroundLight {
  x: number;
  y: number;
  r: number;
  t: number;
  life: number;
  color: [number, number, number, number];
  additive?: boolean;
}

interface FlameFx {
  x: number;
  y: number;
  r: number;
  t: number;
  life: number;
  seed: number;
  color: [number, number, number, number];
}

interface ActiveClip {
  clipId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  t: number;
  duration: number;
  tint: [number, number, number, number];
  additive: boolean;
}

interface ProjectileFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  arcH: number;
  t: number;
  life: number;
  size: number;
  color: [number, number, number, number];
  onImpact?: () => void;
}

export class FxSystem {
  private particles: Particle[] = [];
  private rings: RingFx[] = [];
  private beams: BeamFx[] = [];
  private lights: GroundLight[] = [];
  private flames: FlameFx[] = [];
  private clips: ActiveClip[] = [];
  private projectiles: ProjectileFx[] = [];
  public shockwaves: ShockwaveItem[] = [];

  public shakeAmp = 0;
  public shakeX = 0;
  public shakeY = 0;
  public radialOrigin: [number, number] = [640, 360];
  public radialStrength = 0;
  public screenFlash = 0;
  public flashCol: [number, number, number] = [1, 0.96, 0.85];
  public heroDuck = 0; // MythRip VisualDirector principle: ducks secondary VFX during signature ults!
  public reducedMotion = false;

  public clear(): void {
    this.particles.length = 0;
    this.rings.length = 0;
    this.beams.length = 0;
    this.lights.length = 0;
    this.flames.length = 0;
    this.clips.length = 0;
    this.projectiles.length = 0;
    this.shockwaves.length = 0;
    this.shakeAmp = 0;
    this.radialStrength = 0;
    this.screenFlash = 0;
    this.heroDuck = 0;
  }

  public addShake(amount: number): void {
    const cap = this.reducedMotion ? 3.5 : 22.0;
    this.shakeAmp = Math.min(cap, Math.max(this.shakeAmp, amount * (this.reducedMotion ? 0.25 : 1.0)));
  }

  public addFlash(amount: number, col: [number, number, number] = [1, 0.96, 0.85]): void {
    this.screenFlash = Math.min(1.0, Math.max(this.screenFlash, amount));
    this.flashCol = col;
  }

  public addShockwave(x: number, y: number, strength = 1.0): void {
    if (this.shockwaves.length >= 4) this.shockwaves.shift();
    this.shockwaves.push({ x, y, t: 0.001, strength });
  }

  public addRadialBlur(x: number, y: number, strength = 0.85): void {
    this.radialOrigin = [x, y];
    this.radialStrength = Math.max(this.radialStrength, strength);
  }

  public spawnLight(
    x: number,
    y: number,
    r: number,
    color: [number, number, number, number],
    life = 0.35,
    additive = true,
  ): void {
    if (this.lights.length >= 28) this.lights.shift();
    this.lights.push({ x, y, r, t: 0, life, color, additive });
  }

  public spawnRing(
    x: number,
    y: number,
    r0: number,
    r1: number,
    color: [number, number, number, number],
    life = 0.45,
    thick = 8,
    bagua = false,
    additive = true,
  ): void {
    if (this.rings.length >= 56) this.rings.shift();
    this.rings.push({ x, y, r0, r1, t: 0, life, thick, color, bagua, additive });
  }

  public spawnBeam(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    width: number,
    color: [number, number, number, number],
    substyle: number,
    life = 0.42,
    additive = true,
  ): void {
    if (this.beams.length >= 96) this.beams.shift();
    this.beams.push({ x0, y0, x1, y1, width, t: 0, life, substyle, seed: Math.random() * 50, color, additive });
  }

  public spawnFlame(x: number, y: number, r: number, color: [number, number, number, number], life = 0.5): void {
    if (this.flames.length >= 36) this.flames.shift();
    this.flames.push({ x, y, r, t: 0, life, seed: Math.random() * 30, color });
  }

  public spawnClip(
    clipId: string,
    x: number,
    y: number,
    size: number,
    duration = 0.65,
    tint: [number, number, number, number] = [1, 1, 1, 1],
    rot = 0,
    additive = true,
  ): void {
    if (this.clips.length >= 32) this.clips.shift();
    this.clips.push({ clipId, x, y, w: size, h: size, rot, t: 0, duration, tint, additive });
  }

  public spawnSparks(
    x: number,
    y: number,
    count: number,
    color: [number, number, number, number],
    speedMin = 90,
    speedMax = 320,
    star = true,
    gravity = 180,
  ): void {
    const cap = 700;
    const n = this.reducedMotion ? Math.max(2, Math.round(count * 0.5)) : count;
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= cap) this.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 6 + Math.random() * 10,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 8,
        t: 0,
        life: 0.35 + Math.random() * 0.45,
        gravity,
        color,
        star,
        additive: true,
      });
    }
  }

  /**
   * Emits crisp metallic foil sparkles + glowing seam light along the booster pack tear line as the player drags!
   */
  public spawnPackTearSparks(x: number, y: number, progress: number, color: [number, number, number]): void {
    const p = Math.max(0, Math.min(1, progress));
    const cap = 700;
    const count = this.reducedMotion ? 3 : Math.round(5 + p * 6);
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= cap) this.particles.shift();
      const isFoilGlint = i % 2 === 0;
      const spreadAng = -Math.PI * 0.35 + (Math.random() - 0.5) * 1.45;
      const spd = 75 + Math.random() * (140 + p * 170);
      const col: [number, number, number, number] = isFoilGlint
        ? [1.0, 0.98, 0.88, 1.0]
        : [color[0], color[1], color[2], 0.96];
      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(spreadAng) * spd,
        vy: Math.sin(spreadAng) * spd - 35,
        size: isFoilGlint ? 5 + Math.random() * 7 : 4 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 11,
        t: 0,
        life: 0.22 + Math.random() * 0.28,
        gravity: 210,
        color: col,
        star: isFoilGlint,
        additive: true,
      });
    }

    // Glowing seam light leaking along the torn foil edge
    this.spawnLight(x, y, 42 + p * 54, [color[0], color[1], color[2], 0.48 + p * 0.36], 0.16, true);
    if (p > 0.42 && Math.random() < 0.45) {
      this.spawnRing(x, y, 4, 24 + p * 26, [1.0, 0.95, 0.78, 0.85], 0.22, 4, false, true);
    }
  }

  public spawnAmbientMote(w: number, h: number, scene: string): void {
    if (this.particles.length > 260) return;
    const isFire = scene === 'flame_mountain';
    const isSea = scene === 'east_sea';
    const isChaos = scene === 'primordial_chaos' || scene === 'sword_array';
    const col: [number, number, number, number] = isFire
      ? [1.0, 0.52, 0.18, 0.72]
      : isSea
        ? [0.45, 0.88, 1.0, 0.65]
        : isChaos
          ? [0.78, 0.46, 1.0, 0.68]
          : [1.0, 0.88, 0.52, 0.68];
    this.particles.push({
      x: Math.random() * w,
      y: h + 10,
      vx: (Math.random() - 0.5) * 28,
      vy: -(24 + Math.random() * 42),
      size: 5 + Math.random() * 6,
      rot: 0,
      vr: 1.2,
      t: 0,
      life: 2.8 + Math.random() * 2.5,
      gravity: -4,
      color: col,
      star: !isSea,
      additive: true,
    });
  }

  /**
   * BESPOKE SIGNATURE SKILL CHOREOGRAPHY!
   * Every flagship deity and Chapter Boss has unmistakable visual vocabulary & spatial choreography,
   * with tight, distinct non-ultimate Skills (`isUltimate = false`) vs grand Ultimates (`isUltimate = true`).
   */
  public playSignatureVfx(
    vfx: SignatureVfxId,
    caster: { x: number; y: number },
    targets: Array<{ x: number; y: number }>,
    isUltimate: boolean,
  ): void {
    const primary = targets[0] ?? caster;
    const cx = targets.reduce((s, t) => s + t.x, 0) / Math.max(1, targets.length);
    const cy = targets.reduce((s, t) => s + t.y, 0) / Math.max(1, targets.length);
    let minX = primary.x;
    let maxX = primary.x;
    let minY = primary.y;
    let maxY = primary.y;
    for (const t of targets) {
      if (t.x < minX) minX = t.x;
      if (t.x > maxX) maxX = t.x;
      if (t.y < minY) minY = t.y;
      if (t.y > maxY) maxY = t.y;
    }

    if (isUltimate) this.heroDuck = 1.0;

    switch (vfx) {
      case 'wukong_cudgel': {
        if (!isUltimate) {
          // Sun Wukong Skill: Snappy sweeping golden staff arcs (3 quick cross-sweeps, zero sky-slam!)
          this.spawnBeam(primary.x - 74, primary.y - 42, primary.x + 74, primary.y + 34, 22, [1.0, 0.84, 0.30, 0.96], 12, 0.30);
          this.spawnBeam(primary.x - 68, primary.y + 38, primary.x + 72, primary.y - 36, 20, [1.0, 0.56, 0.18, 0.92], 11, 0.34);
          this.spawnBeam(caster.x, caster.y, primary.x, primary.y, 26, [1.0, 0.78, 0.24, 0.82], 22, 0.28);
          this.spawnClip('fire_slash', primary.x, primary.y, 134, 0.44, [1.0, 0.88, 0.44, 1.0]);
          this.spawnRing(primary.x, primary.y, 14, 92, [1.0, 0.74, 0.26, 0.9], 0.36, 7, false, true);
          this.spawnSparks(primary.x, primary.y, 16, [1.0, 0.82, 0.32, 1.0], 110, 300, true, 210);
          this.addShake(6.5);
          break;
        }
        // Sun Wukong Ult: 72-Transform Clone streaks converging + Giant Golden Cudgel slamming from heavens + lava cracks!
        this.spawnBeam(caster.x - 140, caster.y - 30, primary.x, primary.y, 28, [1.0, 0.85, 0.32, 0.92], 23, 0.45);
        this.spawnBeam(caster.x + 140, caster.y - 30, primary.x, primary.y, 28, [1.0, 0.55, 0.2, 0.92], 23, 0.45);
        this.spawnBeam(primary.x, primary.y - 440, primary.x, primary.y + 14, 52, [1.0, 0.78, 0.24, 1.0], 14, 0.58);
        this.spawnBeam(primary.x - 95, primary.y + 8, primary.x + 95, primary.y + 8, 26, [1.0, 0.42, 0.14, 0.95], 6, 0.55);
        this.spawnLight(primary.x, primary.y, 200, [1.0, 0.65, 0.2, 0.84], 0.55);
        this.spawnClip('fire_impact', primary.x, primary.y, 195, 0.65, [1.0, 0.88, 0.45, 1.0]);
        this.spawnRing(primary.x, primary.y, 18, 200, [1.0, 0.82, 0.3, 0.95], 0.54, 10, true, true);
        this.addShockwave(primary.x, primary.y, 1.15);
        this.addRadialBlur(primary.x, primary.y, 0.68);
        this.addShake(17);
        this.addFlash(0.32, [1.0, 0.88, 0.52]);
        for (const t of targets) {
          this.spawnFlame(t.x, t.y, 72, [1.0, 0.45, 0.16, 0.94], 0.56);
          this.spawnSparks(t.x, t.y, 24, [1.0, 0.84, 0.35, 1.0], 120, 380, true, 240);
        }
        break;
      }

      case 'nezha_silk': {
        if (!isUltimate) {
          // Nezha Skill: Crimson Wind-Fire Wheel rush rings & bouncing Qiankun Ring!
          this.spawnRing(caster.x, caster.y + 16, 18, 72, [1.0, 0.36, 0.18, 0.96], 0.36, 7, false, true);
          this.spawnRing(caster.x, caster.y + 16, 10, 52, [1.0, 0.82, 0.32, 0.92], 0.32, 5, false, true);
          for (let i = 0; i < targets.length; i++) {
            const t = targets[i];
            const from = i === 0 ? caster : targets[i - 1];
            this.projectiles.push({
              x0: from.x,
              y0: from.y,
              x1: t.x,
              y1: t.y,
              arcH: 34,
              t: -i * 0.06,
              life: 0.22,
              size: 16,
              color: [1.0, 0.78, 0.28, 1.0],
              onImpact: () => {
                this.spawnRing(t.x, t.y, 16, 78, [1.0, 0.32, 0.18, 0.95], 0.38, 7, false, true);
                this.spawnRing(t.x, t.y, 10, 52, [1.0, 0.84, 0.34, 0.92], 0.32, 5, false, true);
                this.spawnClip('fire_slash', t.x, t.y, 128, 0.45, [1.0, 0.65, 0.35, 1.0]);
                this.spawnSparks(t.x, t.y, 14, [1.0, 0.56, 0.24, 1.0], 90, 260, true, 120);
              },
            });
          }
          this.addShake(5.5);
          break;
        }
        // Nezha Ult: Dramatic Sweeping Crimson Huntian Silk ribbon weaving across the battlefield + Wind-Fire Lotus Burst!
        for (let i = 0; i < targets.length; i++) {
          const t = targets[i];
          const from = i === 0 ? caster : targets[i - 1];
          this.spawnBeam(from.x, from.y, t.x, t.y, 70, [0.98, 0.2, 0.22, 1.0], 26, 0.88);
          this.spawnBeam(from.x, from.y, t.x, t.y, 42, [1.0, 0.82, 0.32, 0.95], 23, 0.82);
          if (i === 0) {
            this.spawnBeam(caster.x - 110, caster.y + 30, t.x + 80, t.y - 24, 50, [0.92, 0.16, 0.2, 0.92], 25, 0.84);
          }
          this.spawnRing(t.x, t.y, 102, 34, [1.0, 0.3, 0.24, 0.98], 0.65, 9, false, true);
          this.spawnClip('lotus_flame', t.x, t.y, 158, 0.76, [1.0, 0.68, 0.55, 1.0]);
          this.spawnLight(t.x, t.y, 140, [1.0, 0.35, 0.2, 0.76], 0.55);
          this.spawnSparks(t.x, t.y, 24, [1.0, 0.58, 0.28, 1.0], 95, 310, true, 120);
        }
        this.addShockwave(primary.x, primary.y, 0.95);
        this.addRadialBlur(primary.x, primary.y, 0.48);
        this.addShake(12.5);
        break;
      }

      case 'yangjian_eye': {
        if (!isUltimate) {
          // Yang Jian Skill (哮天雷扑): Silver-blue Hound claw pounce arcs instead of Heaven Eye laser!
          this.spawnBeam(caster.x, caster.y, primary.x, primary.y, 24, [0.58, 0.88, 1.0, 0.88], 22, 0.28);
          for (let k = -1; k <= 1; k++) {
            const ox = k * 20;
            const oy = k * 12;
            this.spawnBeam(
              primary.x - 56 + ox,
              primary.y - 44 + oy,
              primary.x + 56 + ox,
              primary.y + 44 + oy,
              14,
              k === 0 ? [0.82, 0.96, 1.0, 1.0] : [0.46, 0.82, 1.0, 0.92],
              11,
              0.34,
            );
          }
          this.spawnClip('cross_slash', primary.x, primary.y, 136, 0.44, [0.68, 0.92, 1.0, 1.0]);
          this.spawnLight(primary.x, primary.y, 110, [0.52, 0.86, 1.0, 0.7], 0.34);
          this.spawnSparks(primary.x, primary.y, 18, [0.72, 0.94, 1.0, 1.0], 130, 320, true, 80);
          this.addShake(6);
          break;
        }
        // Yang Jian Ult: Blazing Crimson-Gold Third-Eye Laser piercing full column + cross slash!
        const farT = targets[targets.length - 1] ?? primary;
        this.spawnRing(caster.x, caster.y - 32, 8, 52, [1.0, 0.45, 0.35, 0.95], 0.38, 6, true, true);
        this.spawnBeam(caster.x, caster.y - 30, farT.x, farT.y, 42, [1.0, 0.38, 0.25, 1.0], 15, 0.52);
        this.spawnBeam(caster.x, caster.y - 30, farT.x, farT.y, 20, [1.0, 0.95, 0.68, 1.0], 12, 0.46);
        for (const t of targets) {
          this.spawnClip('beam_laser', t.x, t.y, 150, 0.52, [1.0, 0.78, 0.52, 1.0]);
          this.spawnClip('cross_slash', t.x, t.y, 146, 0.50, [1.0, 0.88, 0.58, 1.0]);
          this.spawnLight(t.x, t.y, 138, [1.0, 0.45, 0.35, 0.82], 0.42);
          this.spawnSparks(t.x, t.y, 22, [1.0, 0.88, 0.52, 1.0], 140, 350, true, 90);
        }
        this.addShockwave(primary.x, primary.y, 0.98);
        this.addRadialBlur(primary.x, primary.y, 0.62);
        this.addShake(13.5);
        break;
      }

      case 'tongtian_swords': {
        if (!isUltimate) {
          // Tongtian Skill: Tight twin jade-violet flying sword slashes
          this.spawnBeam(primary.x - 66, primary.y - 110, primary.x + 34, primary.y + 42, 18, [0.42, 0.94, 0.82, 0.96], 12, 0.36);
          this.spawnBeam(primary.x + 66, primary.y - 110, primary.x - 34, primary.y + 42, 18, [0.76, 0.56, 1.0, 0.96], 12, 0.38);
          for (const t of targets) {
            this.spawnClip('cross_slash', t.x, t.y, 128, 0.44, [0.78, 0.90, 1.0, 1.0]);
            this.spawnSparks(t.x, t.y, 12, [0.75, 0.92, 1.0, 1.0], 100, 270, true, 80);
          }
          this.addShake(6);
          break;
        }
        // Tongtian Ult: Four Elemental Immortal-Slaying Swords descending into a Bagua Sword Array!
        const swordCols: Array<[number, number, number, number]> = [
          [1.0, 0.35, 0.32, 1.0],
          [1.0, 0.88, 0.35, 1.0],
          [0.35, 0.95, 0.78, 1.0],
          [0.52, 0.78, 1.0, 1.0],
        ];
        this.spawnRing(cx, cy, 32, 230, [0.76, 0.48, 1.0, 0.95], 0.66, 10, true, true);
        for (let i = 0; i < 4; i++) {
          const sx = cx + (i - 1.5) * 95;
          this.spawnBeam(sx + (i % 2 ? 40 : -40), cy - 280, sx, cy + 20, 24, swordCols[i], 13, 0.54);
        }
        for (const t of targets) {
          this.spawnClip('blade_storm', t.x, t.y, 152, 0.58, [0.85, 0.75, 1.0, 1.0]);
          this.spawnSparks(t.x, t.y, 16, [0.78, 0.85, 1.0, 1.0], 110, 310, true, 80);
        }
        this.addShockwave(cx, cy, 1.08);
        this.addRadialBlur(cx, cy, 0.62);
        this.addShake(15);
        this.addFlash(0.28, [0.82, 0.72, 1.0]);
        break;
      }

      case 'yuanshi_banner': {
        if (!isUltimate) {
          // Yuanshi Skill: Focused jade-cyan Dao bolt + clean ring
          for (const t of targets) {
            this.spawnBeam(t.x, t.y - 240, t.x, t.y, 34, [0.55, 0.88, 1.0, 0.95], 5, 0.38);
            this.spawnClip('thunder_burst', t.x, t.y, 128, 0.46, [0.80, 0.95, 1.0, 1.0]);
            this.spawnRing(t.x, t.y, 14, 78, [0.62, 0.92, 1.0, 0.88], 0.38, 6, false, true);
            this.spawnSparks(t.x, t.y, 12, [0.85, 0.96, 1.0, 1.0], 100, 260, true, 60);
          }
          this.addShake(6);
          break;
        }
        // Yuanshi Ult: Pangu Banner Jade-Gold Lightning Pillars & Chained Thunder Arcs!
        for (const t of targets) {
          this.spawnBeam(t.x, t.y - 360, t.x, t.y, 54, [0.55, 0.88, 1.0, 1.0], 6, 0.52);
          this.spawnClip('thunder_burst', t.x, t.y, 152, 0.60, [0.85, 0.95, 1.0, 1.0]);
          this.spawnLight(t.x, t.y, 145, [0.65, 0.88, 1.0, 0.76], 0.5);
          this.spawnSparks(t.x, t.y, 18, [0.85, 0.96, 1.0, 1.0], 120, 320, true, 60);
        }
        for (let i = 1; i < targets.length; i++) {
          this.spawnBeam(targets[i - 1].x, targets[i - 1].y, targets[i].x, targets[i].y, 36, [1.0, 0.92, 0.55, 1.0], 5, 0.45);
        }
        this.addShockwave(primary.x, primary.y, 1.05);
        this.addRadialBlur(primary.x, primary.y, 0.54);
        this.addShake(14);
        this.addFlash(0.28, [0.82, 0.94, 1.0]);
        break;
      }

      case 'zhao_pearls': {
        // Zhao Gongming: Brisk Sea-Calming Pearls (tighter for Skill, grand barrage for Ult)
        targets.forEach((t, idx) => {
          this.projectiles.push({
            x0: caster.x + Math.cos(idx * 1.3) * (isUltimate ? 44 : 26),
            y0: caster.y + Math.sin(idx * 1.3) * (isUltimate ? 32 : 18) - 18,
            x1: t.x,
            y1: t.y,
            arcH: (isUltimate ? 68 : 42) + idx * 14,
            t: -idx * (isUltimate ? 0.055 : 0.045),
            life: isUltimate ? 0.32 : 0.24,
            size: isUltimate ? 18 : 14,
            color: [0.38, 0.86, 1.0, 1.0],
            onImpact: () => {
              this.spawnClip('water_splash', t.x, t.y, isUltimate ? 132 : 108, 0.48, [0.75, 0.95, 1.0, 1.0]);
              this.spawnRing(t.x, t.y, 12, isUltimate ? 88 : 64, [0.45, 0.88, 1.0, 0.9], 0.38, 6, false, true);
              this.spawnSparks(t.x, t.y, isUltimate ? 14 : 10, [0.65, 0.94, 1.0, 1.0], 80, 230, true, 160);
              this.addShake(isUltimate ? 6 : 4);
            },
          });
        });
        if (isUltimate) {
          this.addShockwave(primary.x, primary.y, 0.88);
        }
        break;
      }

      case 'nuwa_stones': {
        if (!isUltimate) {
          // Nuwa Skill: Focused jade-gold restorative blessing halo
          for (const t of targets) {
            this.spawnClip('cleanse_wave', t.x, t.y, 118, 0.56, [0.70, 1.0, 0.86, 1.0]);
            this.spawnRing(t.x, t.y, 14, 72, [0.42, 0.96, 0.78, 0.92], 0.48, 6, false, true);
            this.spawnLight(t.x, t.y, 96, [0.45, 0.95, 0.78, 0.55], 0.48);
            this.spawnSparks(t.x, t.y, 12, [0.72, 1.0, 0.86, 1.0], 40, 130, true, -60);
          }
          break;
        }
        // Nuwa Ult: Five-Colored Sky-Mending Aurora Rain & Golden-Jade Protective Sanctuary!
        const stoneCols: Array<[number, number, number, number]> = [
          [1.0, 0.42, 0.42, 1.0],
          [1.0, 0.88, 0.42, 1.0],
          [0.36, 0.96, 0.74, 1.0],
          [0.42, 0.78, 1.0, 1.0],
          [0.82, 0.55, 1.0, 1.0],
        ];
        targets.forEach((t, i) => {
          const sc = stoneCols[i % stoneCols.length];
          this.spawnClip('cleanse_wave', t.x, t.y, 138, 0.7, [0.75, 1.0, 0.88, 1.0]);
          this.spawnRing(t.x, t.y, 18, 92, sc, 0.6, 7, true, true);
          this.spawnLight(t.x, t.y, 125, [sc[0], sc[1], sc[2], 0.62], 0.65);
          this.spawnSparks(t.x, t.y, 18, sc, 45, 165, true, -60);
        });
        this.addShockwave(caster.x, caster.y, 0.82);
        this.addFlash(0.22, [0.78, 1.0, 0.9]);
        break;
      }

      case 'pangu_axe': {
        if (!isUltimate) {
          // Pangu Skill: Golden Mountain Bastion dome (NO Kaitian world rift!)
          this.spawnRing(caster.x, caster.y, 14, 132, [0.96, 0.76, 0.30, 0.96], 0.56, 10, true, true);
          this.spawnRing(caster.x, caster.y, 10, 92, [0.72, 0.48, 0.18, 0.92], 0.50, 7, false, true);
          this.spawnLight(caster.x, caster.y, 155, [0.96, 0.74, 0.28, 0.68], 0.55);
          this.spawnClip('buff_aura', caster.x, caster.y, 146, 0.56, [1.0, 0.86, 0.46, 1.0]);
          for (const t of targets) {
            if (t !== caster) {
              this.spawnBeam(t.x - 62, t.y + 16, t.x + 62, t.y + 16, 22, [0.96, 0.72, 0.26, 0.92], 6, 0.42);
              this.spawnClip('fire_impact', t.x, t.y, 128, 0.46, [0.96, 0.78, 0.40, 1.0]);
              this.spawnSparks(t.x, t.y, 12, [1.0, 0.84, 0.38, 1.0], 80, 240, false, 260);
            }
          }
          this.spawnSparks(caster.x, caster.y, 16, [1.0, 0.88, 0.46, 1.0], 55, 180, true, -45);
          this.addShake(6.5);
          break;
        }
        // Pangu Ult: High-contrast Kaitian Primordial Rift!
        // Deep void-indigo + dark-bronze framing trench (non-additive) around razor-sharp golden-white Dao core!
        const rx0 = cx - 370;
        const ry0 = cy - 210;
        const rx1 = cx + 370;
        const ry1 = cy + 210;
        const len = Math.hypot(rx1 - rx0, ry1 - ry0);
        const nx = -(ry1 - ry0) / len;
        const ny = (rx1 - rx0) / len;

        // 1. Deep void-indigo & dark-bronze contrast framing sheath (non-additive!)
        this.spawnBeam(rx0, ry0, rx1, ry1, 64, [0.06, 0.04, 0.16, 0.90], 39, 0.72, false);
        this.spawnBeam(rx0, ry0, rx1, ry1, 42, [0.36, 0.20, 0.07, 0.86], 35, 0.68, false);
        // 2. Twin dark-gold outer aura beams framing the fissure symmetrically
        this.spawnBeam(rx0 + nx * 16, ry0 + ny * 16, rx1 + nx * 16, ry1 + ny * 16, 16, [0.84, 0.56, 0.16, 0.72], 11, 0.62, true);
        this.spawnBeam(rx0 - nx * 16, ry0 - ny * 16, rx1 - nx * 16, ry1 - ny * 16, 16, [0.84, 0.56, 0.16, 0.72], 11, 0.62, true);
        // 3. Chaotic indigo-violet space crack along rift seam
        this.spawnBeam(rx0, ry0, rx1, ry1, 22, [0.58, 0.34, 0.92, 0.68], 5, 0.58, true);
        // 4. Razor-sharp golden-white Dao fissure line (narrow surgical core, zero blowout!)
        this.spawnBeam(rx0, ry0, rx1, ry1, 14, [1.0, 0.92, 0.56, 1.0], 11, 0.66, true);

        this.spawnLight(cx, cy, 195, [0.10, 0.06, 0.24, 0.72], 0.58, false);
        this.spawnRing(cx, cy, 24, 285, [0.96, 0.76, 0.30, 0.96], 0.66, 11, true, true);
        this.spawnClip('sun_bloom', cx, cy, 180, 0.66, [0.96, 0.76, 0.34, 0.92]);
        this.addShockwave(cx, cy, 1.15);
        this.addRadialBlur(cx, cy, 0.62);
        this.addShake(18);
        this.addFlash(0.26, [0.98, 0.86, 0.52]);
        for (const t of targets) {
          this.spawnSparks(t.x, t.y, 22, [1.0, 0.84, 0.38, 1.0], 140, 390, true, 180);
        }
        break;
      }

      case 'houyi_arrows': {
        const arrowCount = isUltimate ? 3 : 1;
        for (let i = 0; i < arrowCount; i++) {
          this.projectiles.push({
            x0: caster.x + (arrowCount > 1 ? (i - 1) * 18 : 0),
            y0: caster.y - 14,
            x1: primary.x,
            y1: primary.y,
            arcH: isUltimate ? 25 + i * 20 : 18,
            t: -i * 0.08,
            life: isUltimate ? 0.24 : 0.20,
            size: isUltimate ? 16 : 14,
            color: [1.0, 0.62, 0.22, 1.0],
            onImpact: () => {
              this.spawnClip(isUltimate ? 'phoenix_fire' : 'fire_slash', primary.x, primary.y, isUltimate ? 150 : 124, 0.5, [1.0, 0.82, 0.45, 1.0]);
              this.spawnSparks(primary.x, primary.y, isUltimate ? 18 : 14, [1.0, 0.78, 0.3, 1.0], 110, 320, true, 160);
              this.addShake(isUltimate ? 9 : 5.5);
              if (isUltimate && i === 2) {
                this.addShockwave(primary.x, primary.y, 0.9);
                this.addRadialBlur(primary.x, primary.y, 0.48);
              }
            },
          });
        }
        break;
      }

      // =========================================================================
      // 5 BESPOKE CHAPTER BOSS SIGNATURE ULTIMATES (P1-3)
      // =========================================================================

      case 'boss_tidal': {
        // Ao Bing (东海覆海龙王): Dual sweeping cerulean/foam tsunami wave walls crossing player rows + frost-blue splash rings!
        if (!isUltimate) {
          // Non-ult (东海龙盾 / Yaksha skill): swirling frost-blue dragon-scale barrier & crisp water surge
          for (const t of targets) {
            this.spawnRing(t.x, t.y, 16, 98, [0.30, 0.84, 1.0, 0.94], 0.52, 8, true, true);
            this.spawnRing(t.x, t.y, 10, 68, [0.80, 0.96, 1.0, 0.88], 0.44, 5, false, true);
            this.spawnClip('water_splash', t.x, t.y, 134, 0.52, [0.65, 0.94, 1.0, 1.0]);
            this.spawnLight(t.x, t.y, 115, [0.26, 0.78, 1.0, 0.68], 0.46);
            this.spawnSparks(t.x, t.y, 14, [0.62, 0.94, 1.0, 1.0], 70, 220, true, 110);
          }
          this.addShake(6);
          break;
        }
        const waveL = minX - 185;
        const waveR = maxX + 185;
        const rowTopY = targets.length > 1 ? minY : cy - 42;
        const rowBotY = targets.length > 1 ? maxY : cy + 42;

        // Dual sweeping cerulean & white sea-foam tsunami wave walls crossing front & back rows!
        this.spawnBeam(waveL, rowTopY, waveR, rowTopY, 82, [0.14, 0.66, 0.98, 0.96], 27, 0.86);
        this.spawnBeam(waveL, rowTopY - 10, waveR, rowTopY - 10, 44, [0.82, 0.97, 1.0, 0.92], 24, 0.80);
        this.spawnBeam(waveR, rowBotY, waveL, rowBotY, 86, [0.18, 0.74, 1.0, 0.96], 27, 0.90);
        this.spawnBeam(waveR, rowBotY - 10, waveL, rowBotY - 10, 46, [0.85, 0.98, 1.0, 0.92], 24, 0.84);
        // Secondary diagonal crest wave connecting caster surge into center
        this.spawnBeam(caster.x, caster.y, cx, cy, 52, [0.34, 0.84, 1.0, 0.88], 25, 0.62);

        this.spawnRing(cx, cy, 28, 250, [0.32, 0.86, 1.0, 0.92], 0.68, 9, false, true);
        for (const t of targets) {
          this.spawnClip('water_splash', t.x, t.y, 166, 0.66, [0.72, 0.96, 1.0, 1.0]);
          this.spawnRing(t.x, t.y, 16, 112, [0.46, 0.90, 1.0, 0.95], 0.56, 7, false, true);
          this.spawnRing(t.x, t.y, 10, 74, [0.88, 0.98, 1.0, 0.90], 0.48, 5, false, true);
          this.spawnLight(t.x, t.y, 145, [0.24, 0.80, 1.0, 0.72], 0.58);
          this.spawnSparks(t.x, t.y, 20, [0.76, 0.96, 1.0, 1.0], 95, 310, true, 165);
        }
        this.addShockwave(cx, cy, 1.06);
        this.addRadialBlur(cx, cy, 0.54);
        this.addShake(14.5);
        this.addFlash(0.24, [0.68, 0.94, 1.0]);
        break;
      }

      case 'boss_cleave': {
        // Bull Demon King (牛魔王): Volcanic ground magma cracks + towering vertical crimson-amber column fissure + flaming slag sparks!
        if (!isUltimate) {
          // Non-ult (焚天烈吼 / Fire Demon skill): fierce horizontal lava cleave across front row
          this.spawnBeam(minX - 90, cy, maxX + 90, cy, 34, [1.0, 0.40, 0.12, 0.94], 13, 0.42);
          for (const t of targets) {
            this.spawnClip('fire_slash', t.x, t.y, 138, 0.50, [1.0, 0.62, 0.28, 1.0]);
            this.spawnFlame(t.x, t.y, 56, [1.0, 0.42, 0.14, 0.9], 0.45);
            this.spawnSparks(t.x, t.y, 14, [1.0, 0.64, 0.22, 1.0], 90, 270, false, 290);
          }
          this.addShake(8);
          break;
        }
        const colTopY = Math.max(20, minY - 260);
        const colBotY = maxY + 105;

        // Towering vertical volcanic crimson-amber column fissure tearing straight down the targeted column!
        this.spawnBeam(cx, colTopY, cx, colBotY, 72, [0.26, 0.05, 0.03, 0.88], 38, 0.78, false);
        this.spawnBeam(cx, colTopY, cx, colBotY, 54, [0.96, 0.26, 0.08, 0.96], 15, 0.72, true);
        this.spawnBeam(cx, colTopY, cx, colBotY, 34, [1.0, 0.72, 0.24, 1.0], 6, 0.68, true);

        // Branching volcanic ground magma cracks splitting outward from the cleaved column!
        this.spawnBeam(cx, cy - 18, cx - 145, cy + 56, 26, [1.0, 0.36, 0.08, 0.95], 6, 0.66);
        this.spawnBeam(cx, cy - 18, cx + 145, cy + 56, 26, [1.0, 0.36, 0.08, 0.95], 6, 0.66);
        this.spawnBeam(cx, maxY + 10, cx - 110, maxY + 72, 22, [1.0, 0.64, 0.18, 0.92], 5, 0.62);
        this.spawnBeam(cx, maxY + 10, cx + 110, maxY + 72, 22, [1.0, 0.64, 0.18, 0.92], 5, 0.62);

        this.spawnRing(cx, cy, 20, 210, [1.0, 0.42, 0.12, 0.95], 0.58, 11, false, true);
        for (const t of targets) {
          this.spawnClip('fire_slash', t.x, t.y, 168, 0.58, [1.0, 0.56, 0.22, 1.0]);
          this.spawnClip('fire_impact', t.x, t.y, 172, 0.64, [1.0, 0.78, 0.32, 1.0]);
          this.spawnFlame(t.x, t.y, 82, [1.0, 0.38, 0.10, 0.96], 0.62);
          this.spawnLight(t.x, t.y, 165, [1.0, 0.38, 0.10, 0.80], 0.58);
          // Heavy molten slag chunks + bright volcanic embers
          this.spawnSparks(t.x, t.y, 16, [1.0, 0.36, 0.10, 1.0], 110, 340, false, 340);
          this.spawnSparks(t.x, t.y, 16, [1.0, 0.84, 0.32, 1.0], 140, 410, true, 220);
        }
        this.addShockwave(cx, cy, 1.15);
        this.addRadialBlur(cx, cy, 0.64);
        this.addShake(17.5);
        this.addFlash(0.28, [1.0, 0.62, 0.26]);
        break;
      }

      case 'boss_pagoda': {
        // Li Jing (托塔天王·李靖): Descending golden 7-tier pagoda light shaft from top of screen + interlocking rotating golden Bagua sealing cage!
        if (!isUltimate) {
          // Non-ult (天军列阵 / Sky Guard shield): golden pagoda ward halo
          for (const t of targets) {
            this.spawnRing(t.x, t.y, 16, 90, [1.0, 0.84, 0.34, 0.94], 0.52, 7, true, true);
            this.spawnClip('buff_aura', t.x, t.y, 130, 0.55, [1.0, 0.88, 0.45, 1.0]);
            this.spawnSparks(t.x, t.y, 12, [1.0, 0.90, 0.48, 1.0], 50, 170, true, -55);
          }
          this.addShake(5);
          break;
        }
        const shaftTopY = Math.min(cy - 390, -20);

        // Majestic descending golden light shaft from heaven's apex
        this.spawnBeam(cx, shaftTopY, cx, cy + 44, 68, [0.96, 0.72, 0.20, 0.78], 15, 0.82);
        this.spawnBeam(cx, shaftTopY, cx, cy + 44, 30, [1.0, 0.94, 0.60, 0.96], 12, 0.76);

        // 7 distinct horizontal golden pagoda eave tiers widening downward like the iconic Linglong Pagoda!
        for (let tier = 0; tier < 7; tier++) {
          const ty = cy - 196 + tier * 36;
          const halfW = 34 + tier * 17;
          const col: [number, number, number, number] =
            tier % 2 === 0 ? [1.0, 0.84, 0.32, 0.96] : [0.94, 0.68, 0.20, 0.92];
          this.spawnBeam(cx - halfW, ty, cx + halfW, ty, 16, col, 11, 0.74 + tier * 0.03);
        }

        // Interlocking rotating golden Bagua sealing cage tightening inward around primary & arena!
        this.spawnRing(primary.x, primary.y, 215, 48, [1.0, 0.84, 0.30, 0.98], 0.76, 10, true, true);
        this.spawnRing(primary.x, primary.y, 152, 32, [1.0, 0.94, 0.62, 0.94], 0.66, 7, true, true);
        this.spawnRing(cx, cy, 240, 72, [0.95, 0.72, 0.22, 0.90], 0.74, 9, true, true);
        // Four diagonal sealing bars clamping onto primary sealed target
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + Math.PI / 4;
          this.spawnBeam(
            primary.x + Math.cos(ang) * 145,
            primary.y + Math.sin(ang) * 145,
            primary.x + Math.cos(ang) * 24,
            primary.y + Math.sin(ang) * 24,
            18,
            [1.0, 0.82, 0.32, 0.94],
            12,
            0.64,
          );
        }

        this.spawnClip('sun_bloom', cx, cy - 196, 145, 0.70, [1.0, 0.88, 0.45, 1.0]);
        for (const t of targets) {
          this.spawnClip('buff_aura', t.x, t.y, 148, 0.66, [1.0, 0.84, 0.38, 1.0]);
          this.spawnLight(t.x, t.y, 138, [1.0, 0.80, 0.28, 0.72], 0.64);
          this.spawnSparks(t.x, t.y, 18, [1.0, 0.90, 0.46, 1.0], 70, 230, true, -60);
        }
        this.addShockwave(cx, cy, 1.05);
        this.addRadialBlur(primary.x, primary.y, 0.50);
        this.addShake(14);
        this.addFlash(0.24, [1.0, 0.90, 0.52]);
        break;
      }

      case 'boss_thunder_array': {
        // Wen Zhong (闻仲·九天应元雷声普化天尊): Sky-high heavenly purple-gold thunder gate + forked jagged lightning pillars striking & chaining!
        if (!isUltimate) {
          // Non-ult (雷声普化): crisp purple-gold row thunder bolts + single chain
          for (let i = 0; i < targets.length; i++) {
            const t = targets[i];
            this.spawnBeam(t.x, t.y - 230, t.x, t.y, 38, [0.68, 0.48, 1.0, 0.95], 6, 0.42);
            this.spawnClip('chain_lightning', t.x, t.y, 132, 0.48, [0.80, 0.72, 1.0, 1.0]);
            if (i > 0) {
              this.spawnBeam(targets[i - 1].x, targets[i - 1].y, t.x, t.y, 28, [1.0, 0.90, 0.46, 0.95], 5, 0.36);
            }
            this.spawnSparks(t.x, t.y, 12, [0.84, 0.76, 1.0, 1.0], 110, 280, true, 50);
          }
          this.addShake(8);
          break;
        }
        const gateX = cx;
        const gateY = Math.max(46, minY - 190);

        // Sky-high heavenly purple-gold thunder gate portal!
        this.spawnRing(gateX, gateY, 22, 138, [0.68, 0.44, 1.0, 0.98], 0.78, 10, true, true);
        this.spawnRing(gateX, gateY, 14, 92, [1.0, 0.86, 0.38, 0.95], 0.72, 7, true, true);
        this.spawnBeam(gateX - 180, gateY, gateX + 180, gateY, 34, [0.72, 0.50, 1.0, 0.92], 6, 0.70);
        this.spawnClip('thunder_burst', gateX, gateY, 150, 0.64, [0.84, 0.72, 1.0, 1.0]);
        this.spawnLight(gateX, gateY, 170, [0.62, 0.42, 1.0, 0.76], 0.65);

        // Forked jagged lightning pillars striking from the thunder gate down to EVERY target!
        for (let i = 0; i < targets.length; i++) {
          const t = targets[i];
          const gx = gateX + (t.x - gateX) * 0.32;
          this.spawnBeam(gx, gateY, t.x, t.y, 58, [0.64, 0.42, 1.0, 0.96], 7, 0.58);
          this.spawnBeam(gx, gateY, t.x, t.y, 28, [1.0, 0.92, 0.52, 1.0], 4, 0.50);
          // Side jagged fork branch off mid-bolt
          const midX = (gx + t.x) * 0.5;
          const midY = (gateY + t.y) * 0.5;
          this.spawnBeam(midX, midY, midX + (i % 2 === 0 ? 58 : -58), midY + 70, 22, [0.74, 0.56, 1.0, 0.86], 4, 0.40);

          this.spawnClip('thunder_burst', t.x, t.y, 158, 0.58, [0.82, 0.74, 1.0, 1.0]);
          this.spawnClip('chain_lightning', t.x, t.y, 144, 0.54, [1.0, 0.92, 0.58, 1.0]);
          this.spawnLight(t.x, t.y, 140, [0.62, 0.46, 1.0, 0.78], 0.52);
          this.spawnSparks(t.x, t.y, 18, [0.90, 0.84, 1.0, 1.0], 130, 370, true, 50);

          // Chain lightning arcing between targets!
          if (i > 0) {
            this.spawnBeam(targets[i - 1].x, targets[i - 1].y, t.x, t.y, 38, [1.0, 0.90, 0.48, 0.98], 5, 0.52);
          }
        }
        if (targets.length >= 3) {
          this.spawnBeam(targets[targets.length - 1].x, targets[targets.length - 1].y, targets[0].x, targets[0].y, 34, [0.72, 0.52, 1.0, 0.92], 5, 0.48);
        }
        this.addShockwave(cx, cy, 1.12);
        this.addRadialBlur(cx, cy, 0.58);
        this.addShake(16);
        this.addFlash(0.26, [0.82, 0.74, 1.0]);
        break;
      }

      case 'boss_chaos_lotus': {
        // Luohou (罗睺·灭世魔祖): Expanding 12-petal dark-crimson & obsidian Chaos Lotus mandala rings + dark void implosion beams + crimson ember storm!
        if (!isUltimate) {
          // Non-ult (魔莲蚀魂 / Chaos Fiend skill): sweeping dark-crimson lotus wave across row/col
          this.spawnRing(cx, cy, 150, 26, [0.88, 0.16, 0.34, 0.94], 0.50, 8, true, true);
          for (const t of targets) {
            this.spawnBeam(caster.x, caster.y, t.x, t.y, 34, [0.86, 0.16, 0.36, 0.9], 23, 0.46);
            this.spawnClip('lotus_flame', t.x, t.y, 134, 0.54, [0.96, 0.24, 0.42, 1.0]);
            this.spawnSparks(t.x, t.y, 14, [0.98, 0.26, 0.40, 1.0], 90, 260, true, 90);
          }
          this.addShake(8);
          break;
        }
        // Deep obsidian void pool behind the 12-petal Chaos Lotus for unmistakable dark contrast!
        this.spawnLight(cx, cy, 275, [0.06, 0.02, 0.12, 0.86], 0.80, false);
        this.spawnRing(cx, cy, 22, 265, [0.10, 0.03, 0.16, 0.92], 0.76, 16, true, false);

        // Expanding Chaos Lotus mandala rings + imploding crimson seal ring!
        this.spawnRing(cx, cy, 24, 275, [0.92, 0.14, 0.32, 0.98], 0.74, 11, true, true);
        this.spawnRing(cx, cy, 18, 200, [0.52, 0.14, 0.68, 0.94], 0.68, 8, true, true);
        this.spawnRing(cx, cy, 285, 24, [1.0, 0.46, 0.26, 0.95], 0.64, 9, false, true);

        // 12 radial dark-crimson & obsidian Chaos Lotus petals blooming symmetrically!
        for (let p = 0; p < 12; p++) {
          const ang = (p / 12) * Math.PI * 2;
          const dist = p % 2 === 0 ? 225 : 172;
          const px = cx + Math.cos(ang) * dist;
          const py = cy + Math.sin(ang) * dist * 0.78;
          if (p % 2 === 0) {
            this.spawnBeam(cx, cy, px, py, 30, [0.94, 0.14, 0.30, 0.95], 23, 0.72, true);
          } else {
            this.spawnBeam(cx, cy, px, py, 28, [0.14, 0.04, 0.20, 0.88], 35, 0.70, false);
          }
        }

        // 6 dark void implosion beams converging inward from outer perimeter into the black lotus core!
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + 0.26;
          this.spawnBeam(
            cx + Math.cos(ang) * 330,
            cy + Math.sin(ang) * 230,
            cx,
            cy,
            26,
            [0.98, 0.22, 0.44, 0.94],
            6,
            0.58,
          );
        }

        // Crimson ember storm & dark lotus vortex
        this.spawnClip('fire_tornado', cx, cy, 215, 0.78, [0.94, 0.18, 0.36, 0.94]);
        for (const t of targets) {
          this.spawnClip('lotus_flame', t.x, t.y, 160, 0.70, [0.98, 0.22, 0.40, 1.0]);
          this.spawnLight(t.x, t.y, 138, [0.88, 0.12, 0.28, 0.74], 0.58);
          this.spawnSparks(t.x, t.y, 20, [1.0, 0.26, 0.38, 1.0], 110, 340, true, -35);
        }
        this.spawnSparks(cx, cy, 26, [1.0, 0.56, 0.28, 1.0], 130, 390, true, -40);
        this.addShockwave(cx, cy, 1.18);
        this.addRadialBlur(cx, cy, 0.66);
        this.addShake(18);
        this.addFlash(0.26, [0.88, 0.18, 0.34]);
        break;
      }

      case 'ziya_whip': {
        // Jiang Ziya: Investiture Scroll celestial decree + crackling Golden God-Beating Whip lash!
        if (isUltimate) {
          this.spawnRing(caster.x, caster.y, 18, 145, [1.0, 0.88, 0.45, 0.95], 0.58, 8, true, true);
        } else {
          this.spawnRing(caster.x, caster.y, 12, 86, [1.0, 0.88, 0.45, 0.88], 0.42, 6, false, true);
        }
        for (const t of targets) {
          this.spawnBeam(caster.x, caster.y - 20, t.x, t.y, isUltimate ? 34 : 22, [1.0, 0.86, 0.36, 1.0], isUltimate ? 13 : 11, isUltimate ? 0.48 : 0.34);
          this.spawnClip('sun_bloom', t.x, t.y, isUltimate ? 165 : 122, isUltimate ? 0.58 : 0.44, [1.0, 0.94, 0.62, 1.0]);
          this.spawnSparks(t.x, t.y, isUltimate ? 20 : 12, [1.0, 0.9, 0.48, 1.0], 80, isUltimate ? 270 : 210, true, 80);
        }
        if (isUltimate) {
          this.addShockwave(cx, cy, 0.95);
          this.addShake(11);
          this.addFlash(0.24, [1.0, 0.94, 0.65]);
        } else {
          this.addShake(5.5);
        }
        break;
      }

      case 'yunxiao_dipper': {
        // Yunxiao: Hunyuan Golden Dipper vortex pulling enemy rage inward + imploding refraction!
        this.spawnRing(cx, cy, isUltimate ? 210 : 126, 22, [0.42, 0.86, 1.0, 0.95], isUltimate ? 0.65 : 0.46, isUltimate ? 9 : 7, isUltimate, true);
        if (isUltimate) {
          this.spawnRing(cx, cy, 150, 14, [1.0, 0.84, 0.38, 0.92], 0.58, 7, false, true);
        }
        for (const t of targets) {
          this.spawnBeam(t.x, t.y, caster.x, caster.y, isUltimate ? 32 : 20, [0.48, 0.88, 1.0, 0.9], 23, isUltimate ? 0.55 : 0.38);
          this.spawnClip('water_splash', t.x, t.y, isUltimate ? 138 : 112, isUltimate ? 0.55 : 0.44, [0.7, 0.92, 1.0, 1.0]);
          this.spawnSparks(t.x, t.y, isUltimate ? 16 : 10, [0.55, 0.9, 1.0, 1.0], 60, 210, true, -40);
        }
        if (isUltimate) {
          this.addShockwave(cx, cy, 1.02);
          this.addRadialBlur(cx, cy, 0.56);
          this.addShake(12);
        } else {
          this.addShake(5.5);
        }
        break;
      }

      case 'bajie_taunt': {
        // Zhu Bajie: Earth-shattering Nine-Toothed Rake slam + impenetrable golden rock dome!
        this.spawnRing(caster.x, caster.y, 18, isUltimate ? 138 : 102, [0.95, 0.74, 0.34, 0.95], isUltimate ? 0.56 : 0.44, isUltimate ? 10 : 7, isUltimate, true);
        this.spawnLight(caster.x, caster.y, isUltimate ? 160 : 120, [0.95, 0.72, 0.3, 0.70], 0.52);
        for (const t of targets) {
          if (t !== caster) {
            this.spawnBeam(t.x - 66, t.y + 16, t.x + 66, t.y + 16, isUltimate ? 26 : 18, [0.98, 0.68, 0.28, 0.95], 6, isUltimate ? 0.50 : 0.36);
            this.spawnClip('fire_impact', t.x, t.y, isUltimate ? 148 : 118, isUltimate ? 0.55 : 0.42, [0.95, 0.78, 0.45, 1.0]);
          }
          this.spawnSparks(t.x, t.y, isUltimate ? 18 : 11, [0.98, 0.8, 0.42, 1.0], 90, 270, false, 300);
        }
        if (isUltimate) {
          this.addShockwave(primary.x, primary.y, 0.95);
          this.addShake(14);
        } else {
          this.addShake(6.5);
        }
        break;
      }

      case 'leizhenzi_storm': {
        // Leizhenzi: High-speed twin cyan thunder dive + chained forked lightning across targets!
        this.spawnBeam(caster.x, caster.y, primary.x, primary.y, isUltimate ? 44 : 26, [0.46, 0.86, 1.0, 1.0], isUltimate ? 7 : 5, isUltimate ? 0.46 : 0.32);
        for (let i = 0; i < targets.length; i++) {
          const t = targets[i];
          if (isUltimate) {
            this.spawnBeam(t.x, t.y - 310, t.x, t.y, 50, [0.65, 0.92, 1.0, 1.0], 6, 0.48);
          }
          this.spawnClip(isUltimate ? 'thunder_burst' : 'chain_lightning', t.x, t.y, isUltimate ? 152 : 122, isUltimate ? 0.55 : 0.42, [0.75, 0.95, 1.0, 1.0]);
          if (i > 0) this.spawnBeam(targets[i - 1].x, targets[i - 1].y, t.x, t.y, isUltimate ? 34 : 22, [0.85, 0.96, 1.0, 1.0], 5, isUltimate ? 0.42 : 0.32);
          this.spawnSparks(t.x, t.y, isUltimate ? 20 : 12, [0.68, 0.94, 1.0, 1.0], 130, 340, true, 60);
        }
        if (isUltimate) {
          this.addShockwave(primary.x, primary.y, 0.95);
          this.addShake(13.5);
          this.addFlash(0.24, [0.75, 0.94, 1.0]);
        } else {
          this.addShake(6.5);
        }
        break;
      }

      case 'wujing_sand': {
        // Sha Wujing: Flowing Sand turquoise crescent ribbon + jade purification shield waves!
        for (const t of targets) {
          this.spawnBeam(caster.x, caster.y, t.x, t.y, isUltimate ? 42 : 26, [0.3, 0.88, 0.78, 0.92], 24, isUltimate ? 0.58 : 0.40);
          this.spawnClip('water_splash', t.x, t.y, isUltimate ? 145 : 116, isUltimate ? 0.6 : 0.44, [0.58, 0.98, 0.88, 1.0]);
          this.spawnRing(t.x, t.y, 16, isUltimate ? 105 : 74, [0.36, 0.94, 0.82, 0.9], isUltimate ? 0.52 : 0.40, isUltimate ? 7 : 5, false, true);
          this.spawnSparks(t.x, t.y, isUltimate ? 16 : 10, [0.52, 0.96, 0.86, 1.0], 70, 210, true, 90);
        }
        if (isUltimate) {
          this.addShockwave(primary.x, primary.y, 0.85);
          this.addShake(10);
        } else {
          this.addShake(5);
        }
        break;
      }

      case 'shiji_petrify': {
        // Shiji: Bagua Cloud-Light Kerchief expanding purple-gold seal clamping down on row!
        this.spawnRing(cx, cy, isUltimate ? 185 : 115, 28, [0.76, 0.45, 1.0, 0.96], isUltimate ? 0.62 : 0.44, isUltimate ? 10 : 7, isUltimate, true);
        for (const t of targets) {
          this.spawnClip('buff_aura', t.x, t.y, isUltimate ? 142 : 114, isUltimate ? 0.58 : 0.44, [0.82, 0.55, 1.0, 1.0]);
          this.spawnLight(t.x, t.y, isUltimate ? 120 : 92, [0.72, 0.42, 0.98, 0.70], 0.48);
          this.spawnSparks(t.x, t.y, isUltimate ? 18 : 11, [0.85, 0.68, 1.0, 1.0], 80, 230, false, 220);
        }
        if (isUltimate) {
          this.addShockwave(cx, cy, 0.92);
          this.addShake(12.5);
        } else {
          this.addShake(6);
        }
        break;
      }

      case 'baize_insight': {
        // Baize: Ancient Scroll emerald-gold Bagua reveal illuminating Weak Spots + lotus heal!
        this.spawnRing(cx, cy, 20, isUltimate ? 215 : 118, [0.46, 0.96, 0.78, 0.92], isUltimate ? 0.64 : 0.46, isUltimate ? 8 : 6, isUltimate, true);
        for (const t of targets) {
          this.spawnClip('cleanse_wave', t.x, t.y, isUltimate ? 140 : 114, isUltimate ? 0.62 : 0.46, [0.65, 1.0, 0.85, 1.0]);
          this.spawnRing(t.x, t.y, isUltimate ? 72 : 54, 20, [1.0, 0.88, 0.4, 0.95], 0.46, 5, false, true);
          this.spawnSparks(t.x, t.y, isUltimate ? 18 : 11, [0.68, 1.0, 0.86, 1.0], 60, 190, true, -50);
        }
        if (isUltimate) {
          this.addShockwave(cx, cy, 0.82);
          this.addFlash(0.20, [0.72, 1.0, 0.88]);
        }
        break;
      }

      default: {
        // Tactile crisp slash / elemental burst for basics & minor skills
        const clip = vfx === 'basic_slash' ? 'cross_slash' : 'buff_aura';
        for (const t of targets) {
          this.spawnClip(clip, t.x, t.y, 122, 0.46, [1, 0.94, 0.78, 1]);
          this.spawnRing(t.x, t.y, 12, 72, [1.0, 0.85, 0.45, 0.85], 0.38, 6, false, true);
          this.spawnSparks(t.x, t.y, 12, [1.0, 0.88, 0.52, 1.0], 80, 250, true, 140);
        }
        this.addShake(4.5);
        break;
      }
    }
  }

  public update(dt: number): void {
    this.heroDuck = Math.max(0, this.heroDuck - dt * 2.2);
    this.radialStrength = Math.max(0, this.radialStrength - dt * 2.4);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 2.8);

    if (this.shakeAmp > 0.05) {
      this.shakeAmp *= Math.pow(0.0008, dt);
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeAmp;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeAmp;
    } else {
      this.shakeAmp = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].t += dt * 1.65;
      if (this.shockwaves[i].t >= 1.0) this.shockwaves.splice(i, 1);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(0.28, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.t += dt;
      if (pr.t >= pr.life) {
        pr.onImpact?.();
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].t += dt;
      if (this.rings[i].t >= this.rings[i].life) this.rings.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].t += dt;
      if (this.beams[i].t >= this.beams[i].life) this.beams.splice(i, 1);
    }
    for (let i = this.lights.length - 1; i >= 0; i--) {
      this.lights[i].t += dt;
      if (this.lights[i].t >= this.lights[i].life) this.lights.splice(i, 1);
    }
    for (let i = this.flames.length - 1; i >= 0; i--) {
      this.flames[i].t += dt;
      if (this.flames[i].t >= this.flames[i].life) this.flames.splice(i, 1);
    }
    for (let i = this.clips.length - 1; i >= 0; i--) {
      this.clips[i].t += dt;
      if (this.clips[i].t >= this.clips[i].duration) this.clips.splice(i, 1);
    }
  }

  public submitGroundLights(engine: GlEngine): void {
    for (const l of this.lights) {
      const k = l.t / l.life;
      const fade = 1 - k * k;
      const r = l.r * (0.9 + 0.18 * k);
      engine.pushFxQuad(
        l.x,
        l.y,
        r * 2,
        r * 2,
        [l.color[0], l.color[1], l.color[2], l.color[3] * fade],
        0,
        1,
        0,
        5,
        l.additive ?? true,
      );
    }
  }

  public submitOverlayFx(engine: GlEngine, time: number): void {
    // 1. OpenDuelyst CC0 animated pixel FX clips
    const clipDraws: FxClipInstance[] = [];
    for (const c of this.clips) {
      const frames = engine.fxClips[c.clipId];
      if (!frames || frames.length === 0) continue;
      const idx = Math.min(frames.length - 1, Math.floor((c.t / c.duration) * frames.length));
      clipDraws.push({
        clipId: c.clipId,
        frameIndex: idx,
        x: c.x,
        y: c.y,
        w: c.w,
        h: c.h,
        rot: c.rot,
        tint: c.tint,
        additive: c.additive,
      });
    }
    engine.drawFxClips(clipDraws);

    // 2. Instanced Hard-Pixel VFX Batch
    engine.beginFxBatch();

    for (const r of this.rings) {
      const k = r.t / r.life;
      const ease = 1 - Math.pow(1 - k, 2.4);
      const rad = r.r0 + (r.r1 - r.r0) * ease;
      const fade = 1 - k;
      engine.pushFxQuad(
        r.x,
        r.y,
        rad * 2 + 16,
        rad * 2 + 16,
        [r.color[0], r.color[1], r.color[2], r.color[3] * fade],
        0,
        2,
        r.bagua ? 10 + time * 1.4 : 0,
        r.thick,
        r.additive,
      );
    }

    for (const b of this.beams) {
      const k = b.t / b.life;
      const fade = 1 - Math.pow(k, 1.7);
      const dx = b.x1 - b.x0;
      const dy = b.y1 - b.y0;
      const len = Math.max(8, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      engine.pushFxQuad(
        (b.x0 + b.x1) * 0.5,
        (b.y0 + b.y1) * 0.5,
        len,
        b.width,
        [b.color[0], b.color[1], b.color[2], b.color[3] * fade],
        ang,
        3,
        b.seed,
        b.substyle,
        b.additive,
      );
    }

    for (const f of this.flames) {
      const k = f.t / f.life;
      const rad = f.r * (0.45 + 0.65 * (1 - Math.pow(1 - Math.min(1, k * 2), 3)));
      const fade = 1 - Math.max(0, (k - 0.5) / 0.5);
      engine.pushFxQuad(f.x, f.y, rad * 2 + 10, rad * 2 + 10, [f.color[0], f.color[1], f.color[2], f.color[3] * fade], 0, 4, f.seed, k, true);
    }

    for (const pr of this.projectiles) {
      if (pr.t < 0) continue;
      const k = pr.t / pr.life;
      const x = pr.x0 + (pr.x1 - pr.x0) * k;
      const y = pr.y0 + (pr.y1 - pr.y0) * k - Math.sin(k * Math.PI) * pr.arcH;
      engine.pushFxQuad(x, y, pr.size * 2.2, pr.size * 2.2, pr.color, time * 8, 0, 0, 2, true);
      engine.pushFxQuad(x, y, pr.size * 3.8, pr.size * 3.8, [pr.color[0], pr.color[1], pr.color[2], 0.45], 0, 1, 0, 4, true);
    }

    const duck = 1.0 - this.heroDuck * 0.3;
    for (const p of this.particles) {
      const k = p.t / p.life;
      const fade = Math.sin(k * Math.PI) * duck;
      engine.pushFxQuad(
        p.x,
        p.y,
        p.size * (1 - k * 0.35),
        p.size * (1 - k * 0.35),
        [p.color[0], p.color[1], p.color[2], p.color[3] * fade],
        p.rot,
        0,
        0,
        p.star ? 2 : 0,
        p.additive,
      );
    }

    engine.flushFxBatch(time, false);
    engine.flushFxBatch(time, true);
  }
}
