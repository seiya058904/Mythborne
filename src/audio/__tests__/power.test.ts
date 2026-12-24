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

describe('combat articulation', () => {
  it('keeps both short staff hits distinct and reserves the full drum and tail for contact three', () => {
    const { sound,qing } = session();
    const thump=vi.fn(), drum=vi.fn(), tail=vi.fn();
    Object.assign(sound,{playSolidImpactThumpInto:thump,playWarDrumInto:drum,playFamilyTailInto:tail});
    sound.playBattleCue('impact','wukong_cudgel','ultimate',0,false);
    vi.advanceTimersByTime(384);
    sound.playBattleCue('impact','wukong_cudgel','ultimate',1,false);
    expect(qing).toHaveBeenCalledTimes(2);
    expect(thump.mock.calls[0][2]).not.toBe(thump.mock.calls[1][2]);
    expect(drum).not.toHaveBeenCalled();
    expect(tail).not.toHaveBeenCalled();
    vi.advanceTimersByTime(460);
    sound.playBattleCue('impact','wukong_cudgel','ultimate',2,true);
    expect(drum).toHaveBeenCalledOnce();
    expect(tail).toHaveBeenCalledOnce();
    expect(thump.mock.calls[2][0]).toBeGreaterThan(thump.mock.calls[0][0]);
  });

  it('separates the hound launch and return from the three arcs of the eye', () => {
    const {sound,qing}=session();
    const cry=vi.fn(),wind=vi.fn(),thump=vi.fn();
    Object.assign(sound,{houndCry:cry,weaponWind:wind,playSolidImpactThumpInto:thump});
    sound.playBattleCue('swing','yangjian_hound','exclusive',0,false);
    expect(cry).toHaveBeenCalledOnce();
    expect(wind.mock.calls[0][1]+wind.mock.calls[0][2]).toBeLessThan(.44);
    sound.playBattleCue('impact','yangjian_hound','exclusive',0,false);
    expect(qing).not.toHaveBeenCalled();
    vi.advanceTimersByTime(240);
    sound.playBattleCue('swing','yangjian_hound','exclusive',1,true);
    expect(cry).toHaveBeenCalledOnce();
    expect(wind.mock.lastCall![2]).toBeLessThan(.192);
    sound.playBattleCue('impact','yangjian_hound','exclusive',1,true);
    expect(thump.mock.lastCall![0]).toBeGreaterThan(thump.mock.calls[0][0]);
    expect(qing).toHaveBeenCalledOnce();
    wind.mockClear();
    sound.playBattleCue('swing','yangjian_eye','ultimate');
    expect(cry).toHaveBeenCalledOnce();
    expect(wind).toHaveBeenCalledTimes(4);
    expect(wind.mock.calls.every(c=>c[1]+c[2]<.44)).toBe(true);
  });

  it('binds the critical body and metallic transient to one voice and gates the softer hit', () => {
    const {sound,slots}=session();
    const sample=vi.fn(),thump=vi.fn();
    const ring={duration:.39},body={duration:.57};
    Object.assign(sound,{playSampleInto:sample,playSolidImpactThumpInto:thump,
      buffers:new Map([['hit_heavy',ring],['atk_impact',body]])});
    sound.play('hit_heavy',.8);
    expect(slots).toHaveLength(1);
    expect(sample.mock.calls.map(c=>c[0])).toEqual([ring,body]);
    expect(sample.mock.calls.every(c=>c[1]===slots[0].bus)).toBe(true);
    expect(thump).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(600);
    sound.play('atk_impact',.65);
    expect(sample.mock.calls[2][6]).toBeLessThan(.25);
  });
});
