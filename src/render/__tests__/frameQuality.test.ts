import { describe, expect, it } from 'vitest';
import { FrameQuality } from '../frameQuality';

function device(ceiling: 'high' | 'medium' = 'high') {
  const quality = new FrameQuality();
  let tier: 'high' | 'medium' | 'low' = ceiling;
  const sample = (frames: number, ms: number, allow = true) => {
    for (let i = 0; i < frames; i++) tier = quality.observe(ms, tier, ceiling, allow);
    return tier;
  };
  return { sample, reset: () => quality.reset() };
}

describe('automatic resolution', () => {
  it.each([3.125, 8, 16.6])('ignores navigation spikes and single bad windows at %s ms', ms => {
    const { sample } = device();
    expect(sample(1, 2500)).toBe('high');
    sample(12, 50);
    expect(sample(1150, ms)).toBe('high');
    expect(sample(38, 40)).toBe('high');
    expect(sample(1150, ms)).toBe('high');
  });

  it('steps down under sustained pressure and keeps the medium budget distinct', () => {
    const { sample } = device();
    expect(sample(90, 40)).toBe('medium');
    expect(sample(120, 30)).toBe('medium');
    expect(sample(120, 40)).toBe('low');
    expect(sample(400, 50)).toBe('low');
  });

  it('waits for a break in the action before restoring one step', () => {
    const { sample } = device();
    expect(sample(150, 40)).toBe('low');
    expect(sample(700, 15, false)).toBe('low');
    expect(sample(1, 15)).toBe('medium');
    expect(sample(599, 15)).toBe('medium');
    expect(sample(1, 15)).toBe('high');
  });

  it('abandons a pending upgrade if a fresh burst starts before the next safe frame', () => {
    const { sample } = device();
    expect(sample(75, 40)).toBe('medium');
    expect(sample(600, 15, false)).toBe('medium');
    sample(20, 28, false);
    expect(sample(1, 15)).toBe('medium');
  });

  it('never probes beyond the software renderer ceiling', () => {
    const { sample } = device('medium');
    expect(sample(75, 40)).toBe('low');
    expect(sample(2400, 15)).toBe('medium');
  });

  it('backs off after a failed probe and clears history on a preference change', () => {
    const { sample, reset } = device();
    expect(sample(75, 40)).toBe('medium');
    expect(sample(600, 15)).toBe('high');
    expect(sample(75, 40)).toBe('medium');
    expect(sample(1199, 15)).toBe('medium');
    expect(sample(1, 15)).toBe('high');
    sample(38, 40);
    reset();
    expect(sample(38, 40)).toBe('high');
    expect(sample(38, 40)).toBe('medium');
    expect(sample(600, 15)).toBe('high');
  });
});
