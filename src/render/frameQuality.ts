import type { SettingsData } from '../types';

type Tier = Exclude<SettingsData['quality'], 'auto'>;

/** Observe foreground time, not a number of frames that varies with refresh rate.
 * The raw intervals used by the performance HUD remain uncapped. */
export class FrameQuality {
  private elapsed = 0;
  private frames = 0;
  private slowMs = 0;
  private missed = 0;
  private stable = 0;
  private trial = 0;
  private recovery = 6;

  reset() {
    this.elapsed = this.frames = this.slowMs = this.missed = this.stable = this.trial = 0;
    this.recovery = 6;
  }

  observe(ms: number, tier: Tier, ceiling: 'high' | 'medium', canRestore: boolean): Tier {
    // A single load, GC or navigation can't occupy a whole observation window.
    const interval = Math.min(ms, 100);
    // Accumulate slow time continuously so a burst spanning a window boundary
    // counts just once. Four good seconds offset a second over budget.
    if (tier !== 'low') {
      if (ms > (tier === 'high' ? 26 : 34)) this.slowMs += interval;
      else this.slowMs = Math.max(0, this.slowMs - interval * 0.25);
      if (this.slowMs >= 3000) {
        // Back off if the higher resolution was too costly on this device.
        if (this.trial) this.recovery = Math.min(32, this.recovery * 2);
        this.elapsed = this.frames = this.slowMs = this.missed = this.stable = this.trial = 0;
        return tier === 'high' ? 'medium' : 'low';
      }
    }
    this.elapsed += interval;
    this.frames++;
    if (ms > 19) this.missed++;
    if (this.elapsed >= 1500) {
      this.stable = this.missed * 20 <= this.frames ? this.stable + 1 : 0;
      this.elapsed = this.frames = this.missed = 0;
      if (this.trial && --this.trial === 0) this.recovery = 6;
    }
    const belowCeiling = tier === 'low' || (tier === 'medium' && ceiling === 'high');
    if (belowCeiling && this.stable >= this.recovery && canRestore && ms <= 19 && this.missed * 20 <= this.frames) {
      this.elapsed = this.frames = this.slowMs = this.missed = this.stable = 0;
      this.trial = 6;
      return tier === 'low' ? 'medium' : 'high';
    }
    return tier;
  }
}
