/** Trailing gold records only the portion of a life bar lost to actual HP damage.
 * The displayed HP and the rules engine never wait for it. */
export class LifeTrail {
  private age = 0;
  readonly pause: number;
  readonly duration: number;
  readonly loss: number;
  value: number;

  constructor(readonly from: number, readonly to: number) {
    this.value = from;
    this.loss = Math.max(0, from - to);
    const weight = Math.sqrt(this.loss);
    this.pause = .21 + .41 * weight;
    this.duration = .42 + .99 * weight;
  }

  advance(dt: number) {
    this.age += dt;
    const t = Math.min(1, Math.max(0, (this.age - this.pause) / this.duration));
    // Ease into the fall. Most of the gold must still be visible when the
    // number lands. Stop exactly at the true HP before releasing the plate.
    this.value = t === 1 ? this.to : this.from - this.loss * t * t * (3 - 2 * t);
    return t === 1;
  }
}
