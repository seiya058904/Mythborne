import { describe, expect, it, vi } from 'vitest';
import { instrument } from '../instruments';

function mixer() {
  const createPeriodicWave = vi.fn((_real: Float32Array, imag: Float32Array, _options: PeriodicWaveConstraints) => imag);
  const createOscillator = vi.fn(() => ({
    frequency: { setValueAtTime: vi.fn() },
    setPeriodicWave: vi.fn(),
  }));
  const ctx = { createPeriodicWave, createOscillator } as unknown as BaseAudioContext;
  return { ctx, createPeriodicWave, createOscillator };
}

describe('instrument tables', () => {
  it('shares the timbre, never the voice or a different context’s table', () => {
    const live = mixer(), offline = mixer();
    const first = instrument(live.ctx, 'jade', 440, 1);
    const next = instrument(live.ctx, 'jade', 587.33, 2);
    instrument(offline.ctx, 'jade', 440, 1);
    expect(first).not.toBe(next);
    expect(live.createOscillator).toHaveBeenCalledTimes(2);
    expect(live.createPeriodicWave).toHaveBeenCalledOnce();
    expect(offline.createPeriodicWave).toHaveBeenCalledOnce();
    expect(first.setPeriodicWave).toHaveBeenCalledWith(live.createPeriodicWave.mock.results[0].value);
    expect(next.frequency.setValueAtTime).toHaveBeenCalledWith(587.33 / 100, 2);
  });

  it.each([
    ['jade', [1, 2.49]],
    ['bronze', [1, 2, 2.756]],
    ['silk', [1, 2, 3, 5, 7, 9, 11, 13, 15]],
    ['body', [1, 2, 3, 4, 5]],
  ] as const)('keeps the %s partials at the intended ratios and level', (name, partials) => {
    const { ctx, createPeriodicWave } = mixer();
    const tone = instrument(ctx, name, 392, 1.2);
    const [real, imag, options] = createPeriodicWave.mock.calls[0];
    const indexes = [...imag.keys()].filter(i => imag[i]);
    expect(real.every(v => v === 0)).toBe(true);
    expect(indexes.map(i => i / indexes[0])).toEqual(partials);
    expect(tone.frequency.setValueAtTime).toHaveBeenCalledWith(392 / indexes[0], 1.2);
    expect(options.disableNormalization).toBe(true);
  });
});
