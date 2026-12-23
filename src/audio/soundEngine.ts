import type { SettingsData, SignatureVfxId } from '../types';

/**
 * Hybrid Web Audio Sound Engine for Mythborne:
 * - Decodes & pools curated CC0-1.0 OpenDuelyst SFX (public/assets/sfx/*.m4a)
 * - Synthesizes authentic Chinese pentatonic plucked guzheng (triangle + soft overtones + lowpass envelope),
 *   warm low-pass filtered temple drone pads, metallic foil-rip ticks, and bronze war-drum grooves!
 * - Implements per-sound cooldowns, voice capping, boss/battle/menu BGM moods, and thematic skill SFX routing.
 */

const SFX_KEYS = [
  'ui_select',
  'ui_hover',
  'ui_tab',
  'ui_swoosh',
  'ui_error',
  'your_turn',
  'pack_hum',
  'pack_explode',
  'reveal_0',
  'reveal_1',
  'reveal_2',
  'reveal_3',
  'reveal_4',
  'atk_swing',
  'atk_impact',
  'hit_heavy',
  'skill_thunder',
  'skill_fire',
  'skill_blade',
  'skill_shield',
  'skill_heal',
  'skill_cosmic',
  'skill_void',
  'skill_water',
] as const;

export type SfxKey = (typeof SFX_KEYS)[number];
export type BgmMood = 'menu' | 'battle' | 'boss';

// Chinese Pentatonic Scale (宫商角徵羽 - D pentatonic: D4, E4, F#4, A4, B4, D5, E5, F#5, A5)
const PENTATONIC_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loading = false;
  private lastPlayed = new Map<string, number>();
  private lastRipMs = 0;
  private activeVoices = 0;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMood: BgmMood = 'menu';
  private settings: SettingsData;

  constructor(settings: SettingsData) {
    this.settings = { ...settings };
  }

  public applySettings(settings: SettingsData): void {
    this.settings = { ...settings };
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.bgmGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.muted ? 0 : settings.masterVol, t, 0.03);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVol, t, 0.03);
    this.bgmGain.gain.setTargetAtTime(settings.bgmVol * 0.44, t, 0.08);
    this.updateDroneProfile();
  }

  public unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applySettings(this.settings);
      void this.preloadAll();
      this.startDronePad();
      this.startAmbientBgm();
      document.addEventListener('visibilitychange', () => this.updateDroneProfile());
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.updateDroneProfile();
  }

  private async preloadAll(): Promise<void> {
    if (this.loading || !this.ctx) return;
    this.loading = true;
    const queue = [...SFX_KEYS];
    const workers = Array.from({ length: 4 }, async () => {
      while (queue.length > 0) {
        const key = queue.shift()!;
        try {
          const res = await fetch(`./assets/sfx/${key}.m4a`);
          if (!res.ok) continue;
          const arr = await res.arrayBuffer();
          if (this.ctx) {
            const decoded = await this.ctx.decodeAudioData(arr);
            this.buffers.set(key, decoded);
          }
        } catch {
          // Graceful fallback to pentatonic synth
        }
      }
    });
    await Promise.all(workers);
  }

  public setBgmMood(mood: BgmMood): void {
    if (this.bgmMood === mood) return;
    this.bgmMood = mood;
    this.bgmStep = 0;
    this.updateDroneProfile();
  }

  public play(key: SfxKey, volume = 0.85, pitch = 1.0): void {
    if (this.settings.muted) return;
    if (!this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    const now = performance.now();
    const last = this.lastPlayed.get(key) ?? 0;
    if (now - last < 45) return;
    if (this.activeVoices >= 12) return;
    this.lastPlayed.set(key, now);

    const buf = this.buffers.get(key);
    if (buf) {
      const src = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.65, Math.min(1.5, pitch));
      gain.gain.value = volume;
      src.connect(gain);
      gain.connect(this.sfxGain);
      this.activeVoices += 1;
      src.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
      src.start();
    } else {
      // Clean plucked pentatonic guzheng fallback
      this.playGuzhengNote(PENTATONIC_HZ[Math.floor(Math.random() * 6)] * pitch, 0.28, volume * 0.42);
    }
  }

  /**
   * Maps every SignatureVfxId to its true elemental/thematic SFX!
   */
  public playSkillSfx(vfx: SignatureVfxId, isUltimate: boolean): void {
    let key: SfxKey;
    switch (vfx) {
      case 'nuwa_stones':
      case 'baize_insight':
        key = 'skill_heal';
        break;
      case 'pangu_axe':
      case 'bajie_taunt':
      case 'wujing_sand':
        key = isUltimate ? 'hit_heavy' : 'skill_shield';
        break;
      case 'boss_tidal':
      case 'yunxiao_dipper':
        key = 'skill_water';
        break;
      case 'leizhenzi_storm':
      case 'boss_thunder_array':
      case 'yangjian_eye':
        key = 'skill_thunder';
        break;
      case 'nezha_silk':
      case 'boss_cleave':
      case 'houyi_arrows':
      case 'wukong_cudgel':
        key = 'skill_fire';
        break;
      case 'boss_chaos_lotus':
      case 'shiji_petrify':
        key = 'skill_void';
        break;
      case 'yuanshi_banner':
      case 'zhao_pearls':
      case 'boss_pagoda':
        key = 'skill_cosmic';
        break;
      case 'tongtian_swords':
      case 'ziya_whip':
        key = 'skill_blade';
        break;
      case 'basic_slash':
        key = 'atk_swing';
        break;
      case 'basic_spell':
        key = 'ui_swoosh';
        break;
    }

    if (isUltimate) {
      if (key === 'skill_heal') {
        this.playGuzhengNote(PENTATONIC_HZ[5], 0.72, 0.24);
      } else {
        this.playWarDrum(0.56);
      }
      this.play(key, 0.92, 0.96);
    } else {
      this.play(key, 0.76, 1.07);
    }
  }

  /**
   * Subtle crisp metallic foil-tear tick + rising pentatonic micro-chime scaled by drag progress (throttled ~55ms).
   */
  public playRipScratch(progress: number): void {
    if (this.settings.muted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    const now = performance.now();
    if (now - this.lastRipMs < 55) return;
    this.lastRipMs = now;

    const p = Math.max(0, Math.min(1, progress));
    const t = this.ctx.currentTime;

    // 1. Short band-passed white-noise foil tear tick
    if (!this.noiseBuf) {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * 0.055));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      this.noiseBuf = buf;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400 + p * 3100, t);
    bp.Q.setValueAtTime(3.0, t);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.11 + p * 0.09, t + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.042);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.048);

    // 2. Crisp rising metallic pentatonic shimmer chime
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.floor(p * (PENTATONIC_HZ.length - 1)));
    const osc = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(PENTATONIC_HZ[idx] * 2.0, t);
    cg.gain.setValueAtTime(0.0008, t);
    cg.gain.linearRampToValueAtTime(0.035 + p * 0.05, t + 0.005);
    cg.gain.exponentialRampToValueAtTime(0.0006, t + 0.065);
    osc.connect(cg);
    cg.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  /**
   * Synthesizes a resonant plucked Chinese Guzheng note (triangle + soft harmonic overtones + lowpass filter envelope).
   */
  private playPluckedGuzheng(freq: number, dur: number, vol: number, dest: GainNode, brightness = 1.0): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc3.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2.0, t);
    osc3.frequency.setValueAtTime(freq * 3.0, t);
    g2.gain.value = 0.28;
    g3.gain.value = 0.08;

    // Plucked-string lowpass filter envelope: crisp initial silk-string attack settling into warm wooden body
    lp.type = 'lowpass';
    lp.Q.setValueAtTime(1.35, t);
    const startCutoff = Math.min(4800, Math.max(900, freq * 5.0 * brightness));
    const endCutoff = Math.min(startCutoff, Math.max(360, freq * 1.45));
    lp.frequency.setValueAtTime(startCutoff, t);
    lp.frequency.exponentialRampToValueAtTime(endCutoff, t + dur * 0.65);

    env.gain.setValueAtTime(0.0008, t);
    env.gain.exponentialRampToValueAtTime(Math.max(0.002, vol), t + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    osc3.connect(g3);
    g3.connect(lp);
    lp.connect(env);
    env.connect(dest);

    osc1.start(t);
    osc2.start(t);
    osc3.start(t);
    const stopT = t + dur + 0.03;
    osc1.stop(stopT);
    osc2.stop(stopT);
    osc3.stop(stopT);
  }

  /** Synthesizes a shimmering Chinese Guzheng / Temple Bell note for pack charge & UI feedback. */
  public playGuzhengNote(freq: number, dur = 0.65, vol = 0.28): void {
    if (this.settings.muted || !this.ctx || !this.sfxGain) return;
    this.playPluckedGuzheng(freq, dur, vol, this.sfxGain, 1.15);
  }

  /** Rising pentatonic charge chime during mythic card reveal (inspired by MythRip charge_step!). */
  public playRevealChargeStep(step: number, rarity: number): void {
    const idx = Math.min(PENTATONIC_HZ.length - 1, step + Math.min(3, rarity));
    this.playGuzhengNote(PENTATONIC_HZ[idx], 0.48, 0.22 + step * 0.048);
  }

  /** Deep Chinese bronze war-drum thud for ultimate triggers and battle start. */
  public playWarDrum(vol = 0.48): void {
    if (this.settings.muted || !this.ctx || !this.sfxGain) return;
    const now = performance.now();
    const last = this.lastPlayed.get('__war_drum') ?? 0;
    if (now - last < 120) return;
    this.lastPlayed.set('__war_drum', now);

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(126, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.28);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.40);
  }

  private playBgmDrum(freqStart: number, freqEnd: number, dur: number, vol: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const dg = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur * 0.78);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, t);
    dg.gain.setValueAtTime(Math.max(0.001, vol), t);
    dg.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(lp);
    lp.connect(dg);
    dg.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** Warm low-pass filtered D2 + A2 pentatonic temple drone pad under the BGM bus. */
  private startDronePad(): void {
    if (!this.ctx || !this.bgmGain || this.droneGain) return;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 280;
    lp.Q.value = 0.85;

    const dg = this.ctx.createGain();
    dg.gain.value = 0.0001;

    // D2 (73.42 Hz) root + A2 (110.0 Hz) fifth warm drone voices
    const rootOsc = this.ctx.createOscillator();
    const fifthOsc = this.ctx.createOscillator();
    const fifthGain = this.ctx.createGain();
    rootOsc.type = 'sine';
    fifthOsc.type = 'triangle';
    rootOsc.frequency.value = 73.42;
    fifthOsc.frequency.value = 110.0;
    fifthGain.gain.value = 0.34;

    rootOsc.connect(lp);
    fifthOsc.connect(fifthGain);
    fifthGain.connect(lp);
    lp.connect(dg);
    dg.connect(this.bgmGain);

    rootOsc.start();
    fifthOsc.start();
    this.droneFilter = lp;
    this.droneGain = dg;
    this.updateDroneProfile();
  }

  private updateDroneProfile(): void {
    if (!this.ctx || !this.droneGain || !this.droneFilter) return;
    const t = this.ctx.currentTime;
    const silent = this.settings.muted || document.hidden || this.ctx.state !== 'running';
    const targetGain = silent
      ? 0.0001
      : this.bgmMood === 'boss'
        ? 0.115
        : this.bgmMood === 'battle'
          ? 0.095
          : 0.082;
    const targetCutoff = this.bgmMood === 'boss' ? 420 : this.bgmMood === 'battle' ? 330 : 255;
    this.droneGain.gain.setTargetAtTime(targetGain, t, 0.25);
    this.droneFilter.frequency.setTargetAtTime(targetCutoff, t, 0.25);
  }

  private startAmbientBgm(): void {
    if (this.bgmTimer !== null) return;
    // -1 marks a gentle breath rest so the guzheng phrases naturally
    const menuMelody = [0, 3, -1, 4, 5, 3, -1, 2, 1, 0, -1, 3, 5, 6, 5, 3];
    const battleMelody = [0, 0, 3, 4, 5, 4, 3, 2, 3, 5, 7, 5, 4, 3, 2, 0];
    const bossOstinato = [0, 3, 0, 4, 5, 4, 3, 2, 0, 5, 4, 7, 5, 4, 2, 1];

    const scheduleNext = () => {
      const intervalMs = this.bgmMood === 'boss' ? 375 : this.bgmMood === 'battle' ? 540 : 730;
      this.bgmTimer = window.setTimeout(() => {
        this.tickBgmBeat(menuMelody, battleMelody, bossOstinato);
        scheduleNext();
      }, intervalMs);
    };
    scheduleNext();
  }

  private tickBgmBeat(menuMelody: number[], battleMelody: number[], bossOstinato: number[]): void {
    if (this.settings.muted || !this.ctx || !this.bgmGain || this.ctx.state !== 'running' || document.hidden) {
      this.updateDroneProfile();
      return;
    }
    this.updateDroneProfile();

    const step = this.bgmStep;
    const seq = this.bgmMood === 'boss' ? bossOstinato : this.bgmMood === 'battle' ? battleMelody : menuMelody;
    const noteIdx = seq[step % seq.length];

    if (noteIdx >= 0) {
      if (this.bgmMood === 'boss') {
        // Urgent driving low-register ostinato + dramatic high accent every 4 beats
        const baseFreq = PENTATONIC_HZ[noteIdx] * 0.5;
        this.playPluckedGuzheng(baseFreq, 0.62, 0.145, this.bgmGain, 1.05);
        if (step % 4 === 0) {
          const accentIdx = Math.min(PENTATONIC_HZ.length - 1, noteIdx + 3);
          this.playPluckedGuzheng(PENTATONIC_HZ[accentIdx], 0.88, 0.085, this.bgmGain, 0.92);
        }
      } else if (this.bgmMood === 'battle') {
        const freq = PENTATONIC_HZ[noteIdx] * 0.5;
        this.playPluckedGuzheng(freq, 0.95, 0.125, this.bgmGain, 0.92);
      } else {
        const freq = PENTATONIC_HZ[noteIdx];
        this.playPluckedGuzheng(freq, 1.35, 0.092, this.bgmGain, 0.80);
      }
    }

    // Bronze war-drum grooves for Battle & Boss moods!
    if (this.bgmMood === 'battle') {
      if (step % 4 === 0) {
        this.playBgmDrum(94, 38, 0.28, 0.19);
      } else if (step % 8 === 6) {
        this.playBgmDrum(112, 52, 0.18, 0.11);
      }
    } else if (this.bgmMood === 'boss') {
      // Deeper driving double war-drum groove on 8-beat cycle (0, 2, 4, 6, 7)
      const beat = step % 8;
      if (beat === 0 || beat === 4) {
        this.playBgmDrum(106, 33, 0.30, 0.25);
      } else if (beat === 2 || beat === 6) {
        this.playBgmDrum(92, 36, 0.22, 0.18);
      } else if (beat === 7) {
        this.playBgmDrum(118, 44, 0.16, 0.16);
      }
    }

    this.bgmStep += 1;
  }
}
