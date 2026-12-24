import type { BattleEvent, TreasureTier } from '../types';
import type { GlEngine } from './glEngine';
import { GOLD, IVORY, TAU, PATH_CREST, add, bearing, drawCrest, span } from './battleBrush';
import { clamp, lerpPoint, smooth, summarizeHarm, summarizeSupport,
  type ArenaProjection, type Point, type RGB } from './battleMotion';

type Manifest = Extract<BattleEvent, { type: 'treasure_cast' }>;
type Status = Extract<BattleEvent, { type: 'status' }>;
interface Ray extends Point {
  start: number;
  end: number;
  hit?: number;
  side: number;
}

const TINT: Record<TreasureTier, RGB> = {
  postnatal: [.62, .88, .78], innate: [.68, .42, .96],
  supreme: [1, .8, .35], chaos: [.68, .92, 1],
};

/** The event stream is the source of truth. Preview targets may include
 * a full-health ally without a heal, or omit an auxiliary ward. Hold each
 * numeric event at the head of the queue until its own ray has arrived. */
export class RelicCast {
  readonly color: RGB;
  readonly contact: number;
  readonly refine: number;
  readonly statusSummary = new Map<Status, number>();
  readonly targets = new Set<string>();
  readonly cues = new Set<string>();
  readonly pending = new Map<BattleEvent, Ray>();
  private rays: Ray[] = [];
  t = 0;
  x = 0;
  y = 0;
  size = 0;
  private compact = false;
  expires = 0;

  constructor(readonly cast: Manifest, queue: readonly BattleEvent[], units: Map<string, Point>,
    width: number, height: number, refine: number, turbo: boolean) {
    this.color = TINT[cast.tier];
    this.refine = Math.max(1, Math.min(5, Math.round(refine)));
    this.contact = turbo ? .42 : .77;
    this.expires = this.contact + .29;
    this.layout(width, height);
    const harm = new Set<string>();
    const aid = new Set<string>();
    let lastHit = -1;
    for (let index = 0; index < queue.length; index++) {
      const e = queue[index];
      if (['card_played', 'cast', 'treasure_cast', 'battle_end', 'round_start', 'array_broken'].includes(e.type)) break;
      const numeric = e.type === 'damage' || e.type === 'heal' || e.type === 'shield';
      if (!numeric && e.type !== 'rage' && e.type !== 'status') continue;
      if (numeric) {
        if (e.sourceUid !== 'treasure' || !e.amount && !(e.type === 'damage' && e.shieldAbsorbed)) continue;
        if (e.type === 'damage') {
          harm.add(e.targetUid);
          lastHit = index;
        } else aid.add(e.targetUid);
      } else if (!cast.targetUids.includes(e.targetUid) || (e.type === 'status' && !e.label)) continue;
      const v = units.get(e.targetUid);
      if (!v || this.targets.has(e.targetUid)) continue;
      const first = !this.targets.size;
      const ray = { x: v.x, y: v.y, start: first ? this.contact * .57 : -1, end: first ? this.contact : -1,
        side: this.targets.size % 2 ? 1 : -1 };
      this.targets.add(e.targetUid);
      this.pending.set(e, ray);
      this.rays.push(ray);
    }
    if (harm.size >= 3) summarizeHarm(queue, harm, this.statusSummary);
    if (aid.size > 1) summarizeSupport([...aid], queue, lastHit + 1, this.statusSummary);
  }

  private layout(width: number, height: number): void {
    this.compact = width < 536 || width / height < 1.23;
    this.x = width / 2;
    this.y = height * (this.compact ? .409 : .465);
    this.size = Math.max(72, Math.min(width * .34, height * .237, 237));
  }

  reflow(p: ArenaProjection, width: number, height: number): void {
    this.layout(width, height);
    for (const ray of this.rays) Object.assign(ray, p.point(ray.x, ray.y));
  }

  waitFor(e: BattleEvent, instant: boolean): number {
    const ray = this.pending.get(e);
    if (!ray || instant) return 0;
    if (ray.start < 0) {
      ray.start = this.t;
      ray.end = this.t + .095;
    }
    return Math.max(0, ray.end - this.t);
  }

  arrive(e: BattleEvent): Point | undefined {
    const ray = this.pending.get(e);
    if (!ray) return;
    this.pending.delete(e);
    this.expires = this.t + .29;
    if (ray.start < 0) ray.start = this.t - .04;
    ray.end = ray.hit = this.t;
    return ray;
  }

  get done(): boolean {
    return !this.pending.size && this.t >= this.expires;
  }

  private get fade(): number {
    return this.pending.size ? 1 : 1 - smooth((this.t - this.expires + .29) / .29);
  }

  /** The engraved seal sits on the floor, below the original treasure art. */
  ground(gl: GlEngine, quiet: boolean): void {
    const k = clamp(this.t / this.contact);
    const alpha = smooth(k * 5) * this.fade;
    const d = this.size * (quiet ? 1.85 : 1.92 + .22 * smooth(k * 2))
      * (this.compact ? 1 - .54 * smooth((k - .61) / .34) : 1);
    gl.pushFxQuad(this.x, this.y, d, d, [...this.color, .86 * alpha], 0, 14,
      quiet ? 0 : this.t * 2.1, this.refine - 1, true);
    gl.pushFxQuad(this.x, this.y + d * .292, d * .95, d * .19,
      [...this.color, .86 * alpha], 0, 1, 0, 7, true);
    for (let i = 0; i < this.refine; i++) {
      const phase = i / this.refine * TAU - Math.PI * .5 + (quiet ? 0 : this.t * 1.63);
      const x = this.x + Math.cos(phase) * d * .36;
      const y = this.y + Math.sin(phase) * d * .36;
      const w = this.size * .154;
      gl.pushFxQuad(x, y, w, w, [...IVORY, alpha], phase + .57, 0, 0, 2, true);
    }
  }

  body(gl: GlEngine, quiet: boolean): void {
    const k = clamp(this.t / this.contact);
    const launch = smooth((k - .46) / .54);
    const pop = quiet ? 1 : .57 + .49 * smooth(k * 4.2) - .13 * launch + .04 * Math.sin(this.t * 8);
    const y = quiet ? this.y : this.y - this.size * .037 * Math.sin(this.t * 5);
    const flash = quiet ? 0 : .45 * (1 - smooth(k * 5));
    const transfer = this.compact ? quiet ? 1 : smooth((k - .56) / .33) : 0;
    const w = pop * this.size * (1 - .51 * transfer);
    if (!quiet && this.refine >= 4) {
      const full = this.refine === 5;
      const kind = this.cast.treasureId === 'dinghai_pearls' ? 'tide' : PATH_CREST[this.cast.path];
      const light = smooth(k * 4.6) * (1 - smooth((k - .51) / .44));
      drawCrest(gl, kind, { x: this.x, y }, w * (full ? 2.24 : 2.029),
        (full ? .91 : .714) * light * this.fade, k, full);
    }
    if (transfer < 1) {
      gl.drawTreasureManifest(this.cast.treasureId, this.x, y, w, w * 112 / 96,
        quiet ? 0 : -.16 * (1 - smooth(k * 3.8)),
        [1, 1, 1, smooth(k * 5.7) * this.fade * (1 - smooth(transfer * 2 - 1))], flash);
    }
    if (transfer) gl.drawTreasureManifest(this.cast.treasureId + '_icon', this.x, y, w, w, 0,
      [1, 1, 1, smooth(transfer * 2) * this.fade]);
  }

  overlay(gl: GlEngine, quiet: boolean): void {
    if (quiet) return;
    for (const ray of this.rays) {
      if (ray.start < 0 || this.t < ray.start || ray.hit !== undefined && this.t > ray.hit + .23) continue;
      const k = clamp((this.t - ray.start) / Math.max(.001, ray.end - ray.start));
      const alpha = ray.hit === undefined ? 1 : 1 - smooth((this.t - ray.hit) / .23);
      const curve = ray.side * Math.min(this.size * .46, span(this, ray) * .23);
      let end = add(lerpPoint(this, ray, k * k), 0, curve * Math.sin(Math.PI * k * k));
      const w = this.size * .22;
      gl.pushFxQuad(end.x, end.y, w, w, [...IVORY, alpha], .41, 0, 0, 2, true);
      for (let i = 1; i <= 6; i++) {
        const f = Math.max(0, k * k - i * .116);
        const p = add(lerpPoint(this, ray, f), 0, curve * Math.sin(Math.PI * f));
        const color = i < 3 && this.cast.isMerit ? GOLD : this.color;
        gl.pushFxQuad((end.x + p.x) / 2, (end.y + p.y) / 2, span(end, p) + 3, w * .65,
          [...color, alpha * (1 - i / 7)], bearing(p, end), 3, i, 14 - i * .41, true);
        end = p;
        if (!f) break;
      }
    }
  }
}
