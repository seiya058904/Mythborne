import { describe, expect, it, vi } from 'vitest';
import { prepareBattleLoop } from '../battleLoop';
import { SoundEngine } from '../soundEngine';
import { DEFAULT_SETTINGS } from '../../engine/saveManager';

describe('battle music', () => {
  it.each([44100, 48000])('joins consecutive samples at %i Hz without modifying the intro', hz => {
    const length = 164 * hz;
    // Opposite polarities catch channel mixups at the splice.
    const channels = [1, -1].map(sign => {
      const data = new Float32Array(length);
      data.fill(sign * .25, 9 * hz, 10 * hz);
      data.fill(sign * .125, 161 * hz, 162 * hz);
      return data;
    });
    const buf = {sampleRate:hz, length, numberOfChannels:2, getChannelData:(i:number)=>channels[i]};
    const loop = prepareBattleLoop(buf as AudioBuffer)!;
    expect(loop.entry).toBeCloseTo(9.1);
    expect(loop.loopEnd).toBeLessThan(161.3);
    expect(loop.loopStart).toBeGreaterThan(loop.entry);
    for (const ch of channels) {
      const begin = Math.round(loop.loopStart * hz), end = Math.round(loop.loopEnd * hz);
      expect(ch[end - 1]).toBe(ch[begin - 1]);
      expect(ch[end - 1]).toBe(ch[begin]);
      expect(Math.abs(ch[end - Math.round(hz * .075)])).toBe(.125);
      expect(Math.abs(ch[Math.round(loop.entry * hz)])).toBe(.25);
      expect(Math.abs(ch[end])).toBe(.125);
    }
  });

  it.each(['battle', 'boss'] as const)('ignores overlapping spotlight requests in %s', mood => {
    const engine = new SoundEngine(DEFAULT_SETTINGS);
    engine.setBgmMood(mood);
    const gain = {value: 1, cancelScheduledValues: vi.fn()};
    Object.assign(engine, {ctx: {currentTime: 1}, bgmDuckGain: {gain}});
    for (const level of [.18, .33, .18, .26]) engine.duckBgm(1, level);
    expect(gain.cancelScheduledValues).not.toHaveBeenCalled();
  });
});
