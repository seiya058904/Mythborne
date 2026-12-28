import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../engine/saveManager';
import { DEITIES } from '../../data/deities';
import { SkillTrack } from '../../render/battleMotion';
import { SoundEngine } from '../soundEngine';

function session(stageX?: (uid:string) => number) {
  const gain = () => ({
    connect: vi.fn(), disconnect: vi.fn(),
    gain: { value: 1, cancelScheduledValues: vi.fn(), setTargetAtTime: vi.fn() },
  });
  const qing = vi.fn(), pluck = vi.fn();
  const slots: Array<{key:string; bus:ReturnType<typeof gain>}> = [];
  const sound = new SoundEngine(DEFAULT_SETTINGS, stageX);
  const ctx = { currentTime: 7.3, state:'running', createGain: gain };
  Object.assign(sound, {
    ctx,
    sfxGain: gain(), masterGain: gain(), bgmGain: gain(), activeVoices: slots,
    playJadeQingInto: qing, playPluckedGuzheng: pluck, updateVisibilityAndDrone:vi.fn(),
  });
  return { sound, qing, pluck, slots, ctx };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window',{setTimeout,clearTimeout});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('music scheduling and audio clock', () => {
  it.each([{muted:true},{masterVol:0},{sfxVol:0,bgmVol:0}])('leaves the output device closed on a silent start %j', silent => {
    const sound=new SoundEngine(DEFAULT_SETTINGS);
    const ensureContext=vi.fn();
    Object.assign(sound,{ensureContext});
    sound.applySettings(DEFAULT_SETTINGS);
    sound.applySettings({...DEFAULT_SETTINGS,...silent});
    sound.unlock();
    sound.unlock();
    sound.setBgmMood('battle');
    sound.applySettings({...DEFAULT_SETTINGS,...silent});
    expect(ensureContext).not.toHaveBeenCalled();
    sound.applySettings(DEFAULT_SETTINGS);
    expect(ensureContext).toHaveBeenCalledOnce();
  });

  it.each([false,true])('starts at saved levels and ramps live changes (system rate required: %s)', fallback => {
    const node=()=>({connect:vi.fn(),gain:{value:1,setTargetAtTime:vi.fn()}});
    const rates:(number | undefined)[]=[];
    class Mixer {
      constructor(options?:AudioContextOptions) {
        rates.push(options?.sampleRate);
        if (fallback && options?.sampleRate) throw new Error('Only the system rate is available');
      }
      state='running';
      currentTime=0;
      createGain=node;
      createWaveShaper=node;
      createDynamicsCompressor=()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}});
      createBiquadFilter=()=>({...node(),Q:{},frequency:{}});
    }
    vi.stubGlobal('window',{AudioContext:Mixer,addEventListener:vi.fn()});
    vi.stubGlobal('document',{hidden:false,addEventListener:vi.fn()});
    const settings={...DEFAULT_SETTINGS,masterVol:.02,bgmVol:.02,sfxVol:.02};
    const sound=new SoundEngine(settings);
    Object.assign(sound,{preloadSfx:vi.fn(),startMusic:vi.fn()});
    sound.unlock();
    expect(rates).toEqual(fallback?[44100,undefined]:[44100]);
    const {masterGain,bgmGain,sfxGain}=sound as unknown as Record<string,ReturnType<typeof node>>;
    expect(masterGain.gain.value).toBe(.02);
    expect(bgmGain.gain.value).toBeCloseTo(.02*.54,5);
    expect(sfxGain.gain.value).toBeCloseTo(.02*.84,5);
    expect(masterGain.gain.setTargetAtTime).not.toHaveBeenCalled();
    sound.applySettings({...settings,masterVol:.5});
    expect(masterGain.gain.setTargetAtTime).toHaveBeenCalledWith(.5,0,expect.any(Number));
  });

  it('schedules a decoded battle track in the same task, without a new request', () => {
    const {sound}=session();
    const url='./assets/bgm/bgm_battle.m4a', track={}, play=vi.fn(), load=vi.fn();
    Object.assign(sound,{bgmDuckGain:{},bgmBuffers:new Map([[url,track]]),
      crossfadeToBuffer:play,loadBgmBuffer:load});
    sound.setBgmMood('boss');
    expect(play).toHaveBeenCalledWith(url,track);
    expect(load).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reverses rapid cached switches on the original playheads and retires only the outgoing track', () => {
    const {sound,ctx}=session();
    const source=()=>({start:vi.fn(),stop:vi.fn(),connect:vi.fn(),disconnect:vi.fn()});
    const createBufferSource=vi.fn(source);
    const node=()=>({connect:vi.fn(),disconnect:vi.fn(),gain:{
      value:1,setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),cancelScheduledValues:vi.fn()}});
    Object.assign(ctx,{createBufferSource,createGain:node});
    const menu='./assets/bgm/bgm_menu.m4a',battle='./assets/bgm/bgm_battle.m4a';
    Object.assign(sound,{bgmDuckGain:{},bgmVisibilityGain:{},bgmBuffers:new Map([[menu,{}],[battle,{}]])});
    sound.setBgmMood('battle');
    for (let i=0;i<10;i++) {
      sound.setBgmMood('menu');
      sound.setBgmMood('battle');
      vi.advanceTimersByTime(19);
      ctx.currentTime+=.019;
    }
    const [first,second]=createBufferSource.mock.results.map(r=>r.value);
    expect(createBufferSource).toHaveBeenCalledTimes(2);
    expect(first.start).toHaveBeenCalledOnce();
    expect(second.start).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(1000);
    expect(first.stop).not.toHaveBeenCalled();
    expect(first.disconnect).not.toHaveBeenCalled();
    expect(second.stop).toHaveBeenCalledOnce();
    expect(second.disconnect).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('invalidates a late battle decode even if the menu track never stopped', async () => {
    const {sound}=session();
    const play=vi.fn(), fade=vi.fn();
    Object.assign(sound,{bgmDuckGain:{},bgmMode:'audio',currentBgmSource:{},
      currentBgmUrl:'./assets/bgm/bgm_menu.m4a',loadBgmBuffer:()=>Promise.resolve({}),
      crossfadeToBuffer:play,fadeOutCurrentBgmTrack:fade});
    sound.setBgmMood('battle');
    sound.setBgmMood('menu');
    await vi.advanceTimersByTimeAsync(1000);
    expect(play).not.toHaveBeenCalled();
    expect(fade).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('idles only on sustained silence and wakes after an in-flight suspend', async () => {
    const {sound,ctx}=session();
    const muted={...DEFAULT_SETTINGS,muted:true};
    let finish!:()=>void;
    const suspend=vi.fn(()=>new Promise<void>(resolve=>{finish=()=>{ctx.state='suspended'; resolve();};}));
    const resume=vi.fn(async()=>{ctx.state='running';});
    Object.assign(ctx,{suspend,resume});
    Object.assign(sound,{preloadSfx:vi.fn(),startMusic:vi.fn()});
    sound.applySettings(muted);
    vi.advanceTimersByTime(60);
    sound.applySettings({...DEFAULT_SETTINGS,bgmVol:0});
    vi.advanceTimersByTime(600);
    expect(suspend).not.toHaveBeenCalled();
    sound.applySettings(muted);
    vi.advanceTimersByTime(160);
    expect(suspend).toHaveBeenCalledOnce();
    sound.applySettings(DEFAULT_SETTINGS);
    finish();
    await vi.advanceTimersByTimeAsync(0);
    expect(resume).toHaveBeenCalledOnce();
    expect(ctx.state).toBe('running');
    Object.assign(sound,{capture:{}});
    sound.applySettings(muted);
    vi.advanceTimersByTime(600);
    expect(suspend).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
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
  function wave() {
    let x=.9;
    const sessionWithStage=session(uid=>uid==='front'?x:.1);
    const {ctx,sound}=sessionWithStage;
    const pan={setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn()};
    Object.assign(ctx,{createStereoPanner:()=>({pan,connect:vi.fn()})});
    Object.assign(sound,{bgmMood:'battle',legends:{},playTimbre:vi.fn(),playBianzhongBell:vi.fn()});
    const skill=DEITIES.pangu.ultimate;
    const track=new SkillTrack({type:'cast',casterUid:'source',targetUids:['rear','front'],deityId:'pangu',
      skillKind:'ultimate',skillName:skill.name,vfx:skill.vfx},[],true);
    track.waveOrder.push('front','rear');
    return {...sessionWithStage,pan,track,reflow:()=>{x=.12;}};
  }

  it('follows the wave front and resolves contact again after a reflow', () => {
    const {sound,pan,track,reflow}=wave();
    sound.playScore('release',track);
    expect(pan.setValueAtTime.mock.calls[0][0]).toBeLessThan(0);
    expect(pan.linearRampToValueAtTime.mock.calls[0][0]).toBeGreaterThan(0);
    reflow();
    sound.playScore('contact',track);
    expect(pan.setValueAtTime.mock.calls[1][0]).toBeLessThan(0);
    expect(pan.linearRampToValueAtTime).toHaveBeenCalledOnce();
  });

  it('mirrors the weapon pass and keeps a stationary mix with reduced motion', () => {
    const {sound,pan,track}=wave();
    const wind=vi.fn();
    Object.assign(sound,{weaponWind:wind});
    sound.playBattleCue('swing','pangu_axe','ultimate',0,true,undefined,track);
    const left=wind.mock.calls.map(c=>c[6]);
    sound.cancelEffects();
    wind.mockClear();
    track.cast.casterUid='front';
    track.waveOrder.reverse();
    sound.playBattleCue('swing','pangu_axe','ultimate',0,true,undefined,track);
    expect(wind.mock.calls.map(c=>c[6])).toEqual(left.map(x=>-x));
    sound.applySettings({...DEFAULT_SETTINGS,battleSpeed:1,reducedMotion:true});
    sound.playScore('release',track);
    expect(pan.linearRampToValueAtTime).not.toHaveBeenCalled();
    expect(pan.setValueAtTime.mock.calls[0][0]).toBeLessThan(0);
  });

  it('keeps the first gestures identifiable before decoding finishes', () => {
    const {sound,qing}=session();
    const thump=vi.fn();
    Object.assign(sound,{weaponWind:vi.fn(),playSolidImpactThumpInto:thump});
    sound.play('ui_select');
    sound.play('ui_error');
    expect(qing.mock.calls[0][0]).toBeGreaterThan(qing.mock.calls[1][0]);
    sound.playContact('hit');
    sound.playContact('crit');
    expect(thump).toHaveBeenCalledTimes(2);
    expect(thump.mock.calls[1][2]).toBeLessThan(thump.mock.calls[0][2]);
  });

  it('cancels skipped portraits, obsolete travel notes and turbo tails without reviving stale audio', () => {
    const {sound,track,slots}=wave();
    const settings={...DEFAULT_SETTINGS,battleSpeed:1,skipUltCutscene:false} as const;
    sound.applySettings(settings);
    sound.playScore('portrait',track);
    sound.playScore('release',track);
    sound.applySettings({...settings,skipUltCutscene:true});
    expect(slots.map(v=>v.key)).toEqual(['score:release']);
    sound.applySettings({...settings,battleSpeed:2});
    expect(slots).toHaveLength(0);
    sound.playScore('contact',track);
    sound.applySettings(settings);
    expect(slots.map(v=>v.key)).toEqual(['score:contact:final']);
    sound.applySettings({...settings,battleSpeed:3});
    sound.playScore('contact',track);
    sound.playReadout(1,'pangu');
    expect(slots).toHaveLength(0);
    vi.advanceTimersByTime(35);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reserves one priority accent for revival and drops queued notes on an interruption', () => {
    const {sound,slots,qing}=wave();
    sound.playContact('heal','rescue','rear');
    for(let i=0;i<6;i++)sound.playContact('heal','revive','front');
    expect(slots.map(v=>v.key)).toEqual(['rescue','revive']);
    expect(qing.mock.calls).toHaveLength(3);
    sound.cancelEffects();
    expect(slots).toHaveLength(0);
    sound.playContact('heal','revive','rear');
    expect(slots.map(v=>v.key)).toEqual(['revive']);
    sound.applySettings({...DEFAULT_SETTINGS,masterVol:0});
    sound.playContact('heal','rescue','front');
    vi.advanceTimersByTime(35);
    expect(slots).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('separates reflected hits from burn ticks without stacking a row of identical ticks', () => {
    const {sound,slots}=session();
    const timbre=vi.fn(),thump=vi.fn();
    Object.assign(sound,{playTimbre:timbre,weaponWind:vi.fn(),playSolidImpactThumpInto:thump});
    sound.playContact('hit','counter');
    for(let i=0;i<6;i++)sound.playContact('hit','dot');
    expect(slots.map(v=>v.key)).toEqual(['counter','dot']);
    expect(timbre.mock.calls.map(c=>c[1])).toEqual(['blade','fire']);
    expect(thump).toHaveBeenCalledOnce();
  });

  it('groups rising and falling status notes, keeps control audible and skips shield duplicates', () => {
    const {sound,qing,slots}=session();
    Object.assign(sound,{playTimbre:vi.fn(),weaponWind:vi.fn()});
    for(const kind of ['atk_up','spd_up','atk_down','wet','stun','seal','shield','heartlink'] as const){
      sound.playStatus(kind);
    }
    expect(slots.map(v=>v.key)).toEqual(['status-up','status-down','status-lock']);
    expect(qing.mock.calls[0][0]).toBeLessThan(qing.mock.calls[1][0]);
    expect(qing.mock.calls[2][0]).toBeGreaterThan(qing.mock.calls[3][0]);
    vi.advanceTimersByTime(600);
    sound.applySettings({...DEFAULT_SETTINGS,battleSpeed:3});
    sound.playStatus('seal');
    expect(slots).toHaveLength(0);
  });

  it('uses one short fragment voice for a row of defeats and leaves room for the finale', () => {
    const {sound,slots}=session();
    const timbre=vi.fn(), wind=vi.fn();
    Object.assign(sound,{playTimbre:timbre,weaponWind:wind});
    for(let i=0;i<6;i++)sound.playDeath();
    vi.advanceTimersByTime(344);
    sound.playDeath();
    expect(slots.map(v=>v.key)).toEqual(['death']);
    expect(timbre.mock.calls.map(c=>c[1])).toEqual(['ice','glass']);
    vi.advanceTimersByTime(480);
    expect(slots).toHaveLength(0);
  });

  it('lands a single axe and follows it with debris on the same bus', () => {
    const {sound,slots}=session();
    const timbre=vi.fn(), drum=vi.fn(), thump=vi.fn();
    Object.assign(sound,{playTimbre:timbre,playWarDrumInto:drum,playSolidImpactThumpInto:thump,playBianzhongBell:vi.fn()});
    sound.playBattleCue('impact','pangu_axe','ultimate',0,true,'cleave');
    expect(slots).toHaveLength(1);
    expect(drum).toHaveBeenCalledOnce();
    expect(thump).toHaveBeenCalledOnce();
    expect(timbre.mock.calls.map(c=>c[1])).toEqual(['crush','ice']);
    expect(timbre.mock.calls.every(c=>c[0]===slots[0].bus && c[5].lead>0)).toBe(true);
  });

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
