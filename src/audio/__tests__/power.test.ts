import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../engine/saveManager';
import { SoundEngine } from '../soundEngine';

function session() {
  const gain = () => ({
    connect: vi.fn(), disconnect: vi.fn(),
    gain: { value: 1, cancelScheduledValues: vi.fn(), setTargetAtTime: vi.fn() },
  });
  const qing = vi.fn(), pluck = vi.fn();
  const slots: Array<{key:string; bus:ReturnType<typeof gain>}> = [];
  const sound = new SoundEngine(DEFAULT_SETTINGS);
  Object.assign(sound, {
    ctx: { currentTime: 7.3, state:'running', createGain: gain },
    sfxGain: gain(), masterGain: gain(), bgmGain: gain(), activeVoices: slots,
    playJadeQingInto: qing, playPluckedGuzheng: pluck, updateVisibilityAndDrone:vi.fn(),
  });
  return { sound, qing, pluck, slots };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window',{setTimeout});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('power counter sound', () => {
  it.each([[false,0.45],[true,0.81]] as const)('schedules the %s accent on the landing frame', (major,landing) => {
    const { sound,qing,pluck,slots } = session();
    sound.playPower(true,major,false);
    expect(slots.map(v=>v.key)).toEqual(['power']);
    expect(pluck.mock.calls[0][5]).toBeCloseTo(landing-0.115);
    expect(qing.mock.calls[0][3]).toBeCloseTo(landing);
    expect(qing.mock.calls.every(c=>c[2]<0.13)).toBe(true);
    const first = qing.mock.calls[0][0];
    qing.mockClear();
    sound.playPower(false,major,true);
    expect(qing).toHaveBeenCalledTimes(1);
    expect(qing.mock.calls[0][0]).toBeLessThan(first);
    expect(qing.mock.calls[0][3]).toBeCloseTo(landing);
  });

  it('rings once more on entering a new band and replaces its own tail while letting growth play', () => {
    const { sound,qing,slots } = session();
    sound.playGrowth(false);
    qing.mockClear();
    sound.playPower(true,false,true);
    expect(qing.mock.calls.map(c=>c[3])).toEqual([0.45,0.45+0.117]);
    const prior = slots[1];
    for(let i=0;i<10;i++) sound.playPower(true,true,true);
    expect(slots.map(v=>v.key)).toEqual(['growth','power']);
    expect(prior.bus.gain.setTargetAtTime).toHaveBeenCalledWith(0.0001,7.3,0.006);
    vi.advanceTimersByTime(33);
    expect(prior.bus.disconnect).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1700);
    expect(slots).toHaveLength(0);
  });

  it('silences pending strikes and does not leave new notes queued when muted', () => {
    const { sound,qing,slots } = session();
    sound.playPower(true,true,true);
    sound.applySettings({...DEFAULT_SETTINGS,muted:true});
    expect(slots).toHaveLength(0);
    qing.mockClear();
    sound.playPower(false,false,false);
    sound.applySettings({...DEFAULT_SETTINGS,sfxVol:0});
    sound.playPower(true,true,false);
    expect(qing).not.toHaveBeenCalled();
  });
});
