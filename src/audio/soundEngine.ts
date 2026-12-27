import { fetchAsset } from '../assets';
import { SFX_KEYS, type SfxKey } from './samples';
import { partAt, phrase, type Beat, type ScoreTrack, type Timbre } from './battleScore';
import { prepareBattleLoop } from './battleLoop';
import { isBuff, isDebuff } from '../engine/status';
import type {
  CombatCardCategory,
  ElementReactionKind,
  SkillPulse,
  SettingsData,
  SignatureVfxId,
  StatusKind,
  TreasureTier,
} from '../types';

/**
 * Mythborne V3 — Flagship Web Audio Sound Engine
 *
 * Architecture:
 *   [Real Local 8-bit BGM (gapless loop + 0.65s crossfade)] ──┐
 *   [Graceful Soft Pentatonic Guzheng Fallback (on 404/err)] ──┼─> bgmDuckGain ─> bgmGain ─┐
 *   [Priority-Managed SFX Pool (max 6 concurrent voices)] ───────────────────────> sfxGain ─┴─> DynamicsCompressor ─> masterGain ─> destination
 *
 * Key upgrades over V1:
 * 1. Real gapless-looping local 8-bit BGM:
 *    - menu: ./assets/bgm/bgm_menu.m4a (《未白镇》8-bit)
 *    - battle / boss: ./assets/bgm/bgm_battle.m4a (《云宫迅音》8-bit)
 *    - Smooth 0.65s crossfade on scene transitions + silent fallback to delicate pentatonic guzheng.
 * 2. Mastering DynamicsCompressorNode ahead of masterGain to eliminate clipping & harsh stacking.
 * 3. Strict 6-voice SFX cap with 4-tier priority stealing + per-key/group cooldown merging.
 * 4. Battle music bypasses the menu's spotlight filter and gain automation.
 * 5. Tactile card & mechanism SFX (`playCardHover`, `playCardDraw`, `playCardPlay`, `playArrayBreak`,
 *    `playGuardianFlip`, `playElementReaction`) + multi-stage narrative choreography for `playSkillSfx`.
 */

export type { SfxKey } from './samples';
export type BgmMood = 'menu' | 'battle' | 'boss';
export type SkillSfxTier = 'basic' | 'ultimate' | 'exclusive' | 'treasure';

const BGM_URLS: Record<BgmMood, string> = {
  menu: './assets/bgm/bgm_menu.m4a',
  battle: './assets/bgm/bgm_battle.m4a',
  boss: './assets/bgm/bgm_battle.m4a',
};

// Chinese D Pentatonic Scale (宫商角徵羽: D4, E4, F#4, A4, B4, D5, E5, F#5, A5)
const PENTATONIC_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0] as const;
// Upper-register guzheng pentatonic scale for silky slot-indexed card hover (宫商角徵羽 -> 高宫高商高角)
const HOVER_PENTATONIC_HZ = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98] as const;

const MAX_SFX_VOICES = 6;
const BGM_CROSSFADE_SEC = 0.65;

// Audible cut points for the shipped samples, in seconds. Keep the full
// recordings available to long-form skills, which use their own envelopes.
const SAMPLE_WINDOWS: Partial<Record<SfxKey, { start: number; length: number }>> = {
  atk_impact: { start: 0, length: .236 },
  hit_heavy: { start: .009, length: .308 },
  skill_shield: { start: .091, length: .47 },
  ui_select: { start: 0, length: .315 },
  ui_tab: { start: 0, length: .308 },
  pack_explode: { start: .791, length: .68 },
  reveal_0: { start: .024, length: .57 },
  reveal_1: { start: .028, length: .64 },
  reveal_2: { start: .023, length: .72 },
  reveal_3: { start: .01, length: .93 },
  reveal_4: { start: .012, length: 1.16 },
};

type SfxPriority = 0 | 1 | 2 | 3;

interface ActiveVoiceSlot {
  id: number;
  key: string;
  priority: SfxPriority;
  startedAt: number;
  expiresAt: number;
  bus: GainNode;
  released: boolean;
  onSteal?: () => void;
}

type HarmonicFamily =
  | 'jade'
  | 'bronze'
  | 'water'
  | 'thunder'
  | 'fire'
  | 'blade'
  | 'celestial'
  | 'void';

interface VfxSonicProfile {
  sample: SfxKey;
  family: HarmonicFamily;
  useDrumOnSpotlight: boolean;
  tailNotes: [number, number, number]; // indices into PENTATONIC_HZ
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private distanceFilter?: BiquadFilterNode;
  private bgmVisibilityGain: GainNode | null = null;

  // Real BGM streaming/buffer state
  private bgmBuffers = new Map<string, AudioBuffer>();
  private battleLoop?: ReturnType<typeof prepareBattleLoop>;
  private bgmPromises = new Map<string, Promise<AudioBuffer | null>>();
  private duckTarget = 1;
  private bgmRetry: number | undefined;
  private currentBgmUrl: string | null = null;
  private currentBgmSource: AudioBufferSourceNode | null = null;
  private currentBgmTrackGain: GainNode | null = null;
  private bgmTransitionSeq = 0;
  private bgmMode: 'idle' | 'audio' | 'fallback' = 'idle';
  private duckHoldUntil = 0;

  // Procedural fallback BGM state (soft pentatonic guzheng + subtle temple drone)
  private fallbackActive = false;
  private fallbackTimer: number | null = null;
  private fallbackStep = 0;
  private fallbackBusGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneRootOsc: OscillatorNode | null = null;
  private droneFifthOsc: OscillatorNode | null = null;
  private droneStopTimer: number | null = null;

  // SFX sample pool & voice manager
  private buffers = new Map<string, AudioBuffer>();
  private legends?: AudioBuffer;
  private noiseBuf: AudioBuffer | null = null;
  private sfxLoading = false;
  private lastPlayed = new Map<string, number>();
  private lastImpactMs = 0;
  private lastRipMs = 0;
  private lastHoverMs = 0;
  private hoverArpCursor = 0;
  private voiceSeq = 0;
  private activeVoices: ActiveVoiceSlot[] = [];

  private bgmMood: BgmMood = 'menu';
  private settings: SettingsData;
  private captureDest: MediaStreamAudioDestinationNode | null = null;
  private captureRecorder: MediaRecorder | null = null;
  private captureChunks: Blob[] = [];
  private visibilityBound = false;

  constructor(settings: SettingsData) {
    this.settings = { ...settings };
  }

  public getBgmMode(): 'idle' | 'audio' | 'fallback' {
    return this.bgmMode;
  }

  public applySettings(settings: SettingsData): void {
    this.settings = { ...settings };
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.bgmGain) return;
    const t = this.ctx.currentTime;
    const masterTarget = settings.muted ? 0.0001 : Math.max(0.0001, settings.masterVol);
    this.masterGain.gain.setTargetAtTime(masterTarget, t, 0.03);
    this.sfxGain.gain.setTargetAtTime(Math.max(0, settings.sfxVol * 0.84), t, 0.03);
    this.bgmGain.gain.setTargetAtTime(Math.max(0, settings.bgmVol * 0.54), t, 0.08);
    if (settings.muted || settings.sfxVol === 0 || settings.masterVol === 0) {
      for (const slot of [...this.activeVoices]) {
        if (slot.key === 'power' || slot.key === 'growth') this.fadeVoice(slot);
      }
    }
    this.updateVisibilityAndDrone();
  }

  public unlock(): void {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;

      this.ctx = new AC();

      // Mastering compressor placed ahead of masterGain to glue mix & prevent harsh peak stacking
      this.masterCompressor = this.ctx.createDynamicsCompressor();
      this.masterCompressor.threshold.value = -14;
      this.masterCompressor.knee.value = 18;
      this.masterCompressor.ratio.value = 4;
      this.masterCompressor.attack.value = 0.006;
      this.masterCompressor.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.bgmDuckGain = this.ctx.createGain();
      this.bgmVisibilityGain = this.ctx.createGain();
      this.fallbackBusGain = this.ctx.createGain();

      this.bgmDuckGain.gain.value = 1.0;
      this.bgmVisibilityGain.gain.value = document.hidden ? 0.0001 : 1.0;
      this.fallbackBusGain.gain.value = 0.0001;

      // Audio graph:
      // Menu & fallback -> bgmDuckGain -> distanceFilter -> bgmVisibilityGain -> bgmGain -> masterCompressor -> masterGain -> destination
      // Battle music -------------------------------------> bgmVisibilityGain
      // SFX voices           -> sfxGain                                       -> masterCompressor -> masterGain -> destination
      this.fallbackBusGain.connect(this.bgmDuckGain);
      this.distanceFilter = this.ctx.createBiquadFilter();
      this.distanceFilter.type = 'lowpass';
      this.distanceFilter.Q.value = -3;
      this.distanceFilter.frequency.value = 20000;
      this.bgmDuckGain.connect(this.distanceFilter);
      this.distanceFilter.connect(this.bgmVisibilityGain);
      this.bgmVisibilityGain.connect(this.bgmGain);
      this.bgmGain.connect(this.masterCompressor);
      this.sfxGain.connect(this.masterCompressor);
      this.masterCompressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applySettings(this.settings);
      void this.preloadSfx();
      void this.transitionBgm(this.bgmMood);
      void this.loadBgmBuffer(this.bgmMood === 'menu' ? BGM_URLS.battle : BGM_URLS.menu);

      if (!this.visibilityBound) {
        this.visibilityBound = true;
        document.addEventListener('visibilitychange', () => {
          this.updateVisibilityAndDrone();
          if (!document.hidden && this.bgmMode === 'fallback') void this.transitionBgm(this.bgmMood);
        });
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => this.updateVisibilityAndDrone());
    }
    this.updateVisibilityAndDrone();
  }

  public setBgmMood(mood: BgmMood): void {
    if (this.bgmMood === mood && this.bgmMode !== 'fallback') return;
    this.bgmMood = mood;
    this.fallbackStep = 0;
    if (!this.ctx) return;
    void this.transitionBgm(mood);
  }

  /** Optional real-time master-bus audio capture for uncut playtest video verification (zero idle overhead). */
  public startAudioCapture(): boolean {
    this.unlock();
    if (!this.ctx || !this.masterGain || typeof MediaRecorder === 'undefined') return false;
    if (!this.captureDest) {
      this.captureDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.captureDest);
    }
    this.captureChunks = [];
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : 'audio/webm';
    this.captureRecorder = new MediaRecorder(this.captureDest.stream, { mimeType: mime, audioBitsPerSecond: 128000 });
    this.captureRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.captureChunks.push(e.data);
    };
    this.captureRecorder.start(250);
    return true;
  }

  public async stopAudioCapture(): Promise<string | null> {
    const rec = this.captureRecorder;
    if (!rec) return null;
    this.captureRecorder = null;
    return await new Promise<string | null>((resolve) => {
      rec.onstop = () => {
        const blob = new Blob(this.captureChunks, { type: rec.mimeType || 'audio/webm' });
        this.captureChunks = [];
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = typeof reader.result === 'string' ? reader.result : null;
          resolve(res ? res.split(',')[1] || null : null);
        };
        reader.readAsDataURL(blob);
      };
      if (rec.state !== 'inactive') rec.stop();
      else resolve(null);
    });
  }

  /** Only non-combat sequences, such as ascension and pack reveals, dip the music. */
  public duckBgm(durationSec = 1.1, targetRatio = 0.35): void {
    if (this.bgmMood !== 'menu' || !this.ctx || !this.bgmDuckGain) return;
    const now = this.ctx.currentTime;
    const clampedRatio = Math.max(0.18, Math.min(1.0, targetRatio, now < this.duckHoldUntil ? this.duckTarget : 1));
    this.duckTarget = clampedRatio;
    const holdUntil = Math.max(this.duckHoldUntil, now + Math.max(0.2, durationSec));
    this.duckHoldUntil = holdUntil;

    const param = this.bgmDuckGain.gain;
    const currentVal = Math.max(0.18, Math.min(1.0, param.value));
    param.cancelScheduledValues(now);
    param.setValueAtTime(currentVal, now);
    param.linearRampToValueAtTime(clampedRatio, now + 0.085);
    param.setValueAtTime(clampedRatio, holdUntil);
    param.linearRampToValueAtTime(1.0, holdUntil + 0.48);
    const filter=this.distanceFilter?.frequency;
    if(filter) {
      const cutoff=clampedRatio<=.2?734:clampedRatio<=.34?2750:20000;
      const start=Math.max(100,filter.value);
      filter.cancelScheduledValues(now);
      filter.setValueAtTime(start,now);
      filter.exponentialRampToValueAtTime(cutoff,now+.139);
      filter.setValueAtTime(cutoff,holdUntil);
      filter.exponentialRampToValueAtTime(20000,holdUntil+.53);
    }
  }

  // ============================================================================
  // BGM LOADING, SEAMLESS 0.65s CROSSFADE & GRACEFUL FALLBACK
  // ============================================================================

  private async loadBgmBuffer(url: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    const cached = this.bgmBuffers.get(url);
    if (cached) return cached;

    const inflight = this.bgmPromises.get(url);
    if (inflight) return inflight;

    const promise = (async () => {
      try {
        const res = await fetchAsset(url);
        const arr = await res.arrayBuffer();
        if (!this.ctx) return null;
        const decoded = await this.ctx.decodeAudioData(arr);
        if (url === BGM_URLS.battle) this.battleLoop = prepareBattleLoop(decoded);
        this.bgmBuffers.set(url, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.bgmPromises.delete(url);
      }
    })();

    this.bgmPromises.set(url, promise);
    return promise;
  }

  private async transitionBgm(mood: BgmMood, retry = true): Promise<void> {
    if (!this.ctx || !this.bgmDuckGain) return;
    // Invalidate an in-flight change even when returning to the playing cue.
    const seq = ++this.bgmTransitionSeq;
    window.clearTimeout(this.bgmRetry);
    const url = BGM_URLS[mood];

    // Keep flowing smoothly if the target mood resolves to the exact same track already playing
    if (this.bgmMode === 'audio' && this.currentBgmUrl === url && this.currentBgmSource) {
      return;
    }

    // If audio isn't cached yet and takes >900ms, gently wake fallback so there's never dead silence
    const slowFallbackTimer = window.setTimeout(() => {
      if (seq === this.bgmTransitionSeq && this.bgmMode === 'idle') {
        this.enableFallbackBgm();
      }
    }, 900);

    const buffer = await this.loadBgmBuffer(url);
    window.clearTimeout(slowFallbackTimer);

    if (seq !== this.bgmTransitionSeq || !this.ctx || !this.bgmDuckGain) return;

    if (!buffer) {
      // Missing file or decode failure -> graceful soft pentatonic guzheng fallback, never throw!
      this.fadeOutCurrentBgmTrack();
      this.enableFallbackBgm();
      if (retry) this.bgmRetry = window.setTimeout(() => {
        if (seq === this.bgmTransitionSeq) void this.transitionBgm(mood, false);
      }, 2500);
      return;
    }

    // Real BGM decoded successfully -> fade out fallback & previous track, fade in new track over 0.65s
    this.disableFallbackBgm();
    this.crossfadeToBuffer(url, buffer);
  }

  private crossfadeToBuffer(url: string, buffer: AudioBuffer): void {
    if (!this.ctx || !this.bgmDuckGain || !this.bgmVisibilityGain) return;
    const now = this.ctx.currentTime;

    this.fadeOutCurrentBgmTrack();

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const battle = url === BGM_URLS.battle;
    if (battle && this.battleLoop) {
      src.loopStart = this.battleLoop.loopStart;
      src.loopEnd = this.battleLoop.loopEnd;
    }

    const trackGain = this.ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, now);
    trackGain.gain.linearRampToValueAtTime(1.0, now + BGM_CROSSFADE_SEC);

    src.connect(trackGain);
    // Scene crossfades can outlive the previous cue's automation. Keep battle
    // music at the player's level even while the menu is still fading away.
    trackGain.connect(battle ? this.bgmVisibilityGain : this.bgmDuckGain);
    if (battle && this.battleLoop) src.start(now, this.battleLoop.entry);
    else src.start(now);

    this.currentBgmSource = src;
    this.currentBgmTrackGain = trackGain;
    this.currentBgmUrl = url;
    this.bgmMode = 'audio';
  }

  private fadeOutCurrentBgmTrack(): void {
    if (!this.ctx) return;
    const prevSrc = this.currentBgmSource;
    const prevGain = this.currentBgmTrackGain;
    this.currentBgmSource = null;
    this.currentBgmTrackGain = null;
    this.currentBgmUrl = null;

    if (prevSrc && prevGain) {
      const now = this.ctx.currentTime;
      const cur = Math.max(0.0001, prevGain.gain.value);
      prevGain.gain.cancelScheduledValues(now);
      prevGain.gain.setValueAtTime(cur, now);
      prevGain.gain.linearRampToValueAtTime(0.0001, now + BGM_CROSSFADE_SEC);
      try {
        prevSrc.stop(now + BGM_CROSSFADE_SEC + 0.05);
      } catch {
        // Already stopped
      }
      window.setTimeout(() => {
        try {
          prevSrc.disconnect();
          prevGain.disconnect();
        } catch {
          // Ignore disconnect race
        }
      }, Math.ceil((BGM_CROSSFADE_SEC + 0.12) * 1000));
    }
  }

  private updateVisibilityAndDrone(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const hidden = document.hidden || this.settings.muted || this.ctx.state !== 'running';

    if (this.bgmVisibilityGain) {
      this.bgmVisibilityGain.gain.setTargetAtTime(hidden ? 0.0001 : 1.0, now, 0.12);
    }

    if (this.droneGain && this.droneFilter) {
      const targetGain =
        hidden || !this.fallbackActive
          ? 0.0001
          : this.bgmMood === 'boss'
            ? 0.078
            : this.bgmMood === 'battle'
              ? 0.068
              : 0.056;
      const targetCutoff = this.bgmMood === 'boss' ? 340 : this.bgmMood === 'battle' ? 280 : 225;
      this.droneGain.gain.setTargetAtTime(targetGain, now, 0.25);
      this.droneFilter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
    }
  }

  // ============================================================================
  // SOFT PENTATONIC GUZHENG FALLBACK (Only active if real BGM files are absent)
  // ============================================================================

  private stopFallbackDroneNow(): void {
    if (this.droneStopTimer !== null) {
      window.clearTimeout(this.droneStopTimer);
      this.droneStopTimer = null;
    }
    try { this.droneRootOsc?.stop(); } catch { /* ignore */ }
    try { this.droneFifthOsc?.stop(); } catch { /* ignore */ }
    try { this.droneRootOsc?.disconnect(); } catch { /* ignore */ }
    try { this.droneFifthOsc?.disconnect(); } catch { /* ignore */ }
    try { this.droneFilter?.disconnect(); } catch { /* ignore */ }
    try { this.droneGain?.disconnect(); } catch { /* ignore */ }
    this.droneRootOsc = null;
    this.droneFifthOsc = null;
    this.droneFilter = null;
    this.droneGain = null;
  }

  private ensureFallbackDrone(): void {
    if (!this.ctx || !this.fallbackBusGain) return;
    if (this.droneStopTimer !== null) {
      window.clearTimeout(this.droneStopTimer);
      this.droneStopTimer = null;
    }
    if (this.droneGain) return;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 230;
    lp.Q.value = 0.7;

    const dg = this.ctx.createGain();
    dg.gain.value = 0.0001;

    const rootOsc = this.ctx.createOscillator();
    const fifthOsc = this.ctx.createOscillator();
    const fifthGain = this.ctx.createGain();
    rootOsc.type = 'sine';
    fifthOsc.type = 'triangle';
    rootOsc.frequency.value = 73.42; // D2
    fifthOsc.frequency.value = 110.0; // A2
    fifthGain.gain.value = 0.28;

    rootOsc.connect(lp);
    fifthOsc.connect(fifthGain);
    fifthGain.connect(lp);
    lp.connect(dg);
    dg.connect(this.fallbackBusGain);

    rootOsc.start();
    fifthOsc.start();
    this.droneRootOsc = rootOsc;
    this.droneFifthOsc = fifthOsc;
    this.droneFilter = lp;
    this.droneGain = dg;
  }

  private enableFallbackBgm(): void {
    if (!this.ctx || !this.fallbackBusGain) return;
    this.ensureFallbackDrone();
    this.fallbackActive = true;
    this.bgmMode = 'fallback';
    const now = this.ctx.currentTime;
    this.fallbackBusGain.gain.cancelScheduledValues(now);
    this.fallbackBusGain.gain.setTargetAtTime(0.85, now, 0.22);
    this.updateVisibilityAndDrone();

    if (this.fallbackTimer !== null) return;
    const menuPhrase = [0, 3, -1, 4, 5, 3, -1, 2, 1, 0, -1, 3, 5, 6, 5, 3];
    const battlePhrase = [0, -1, 3, 4, 5, 3, -1, 2, 3, 5, 7, 5, 4, 3, 2, 0];

    const scheduleNext = () => {
      if (!this.fallbackActive) {
        this.fallbackTimer = null;
        return;
      }
      const intervalMs = this.bgmMood === 'menu' ? 760 : 540;
      this.fallbackTimer = window.setTimeout(() => {
        if (!this.fallbackActive) {
          this.fallbackTimer = null;
          return;
        }
        this.tickFallbackGuzheng(menuPhrase, battlePhrase);
        scheduleNext();
      }, intervalMs);
    };
    scheduleNext();
  }

  private disableFallbackBgm(): void {
    this.fallbackActive = false;
    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.ctx && this.fallbackBusGain) {
      const now = this.ctx.currentTime;
      this.fallbackBusGain.gain.cancelScheduledValues(now);
      this.fallbackBusGain.gain.setTargetAtTime(0.0001, now, 0.18);
    }
    this.updateVisibilityAndDrone();
    if (this.droneGain && this.droneStopTimer === null) {
      this.droneStopTimer = window.setTimeout(() => {
        this.droneStopTimer = null;
        if (!this.fallbackActive) this.stopFallbackDroneNow();
      }, 650);
    }
  }

  private tickFallbackGuzheng(menuPhrase: number[], battlePhrase: number[]): void {
    if (
      this.settings.muted ||
      !this.ctx ||
      !this.fallbackBusGain ||
      this.ctx.state !== 'running' ||
      document.hidden
    ) {
      return;
    }
    const seq = this.bgmMood === 'menu' ? menuPhrase : battlePhrase;
    const idx = seq[this.fallbackStep % seq.length];
    if (idx >= 0) {
      const freq = this.bgmMood === 'menu' ? PENTATONIC_HZ[idx] : PENTATONIC_HZ[idx] * 0.5;
      const dur = this.bgmMood === 'menu' ? 1.45 : 0.92;
      const vol = this.bgmMood === 'menu' ? 0.088 : 0.11;
      this.playPluckedGuzheng(freq, dur, vol, this.fallbackBusGain, 0.78, 0);
    }
    this.fallbackStep += 1;
  }

  // ============================================================================
  // SFX PRELOADING & 6-VOICE PRIORITY POOL MANAGER
  // ============================================================================

  private async preloadSfx(): Promise<void> {
    if (this.sfxLoading || !this.ctx) return;
    this.sfxLoading = true;
    const queue = ['legends',...SFX_KEYS];
    const workers = Array.from({ length: 4 }, async () => {
      while (queue.length > 0) {
        const key = queue.shift()!;
        try {
          const res = await fetchAsset(`./assets/sfx/${key}.m4a`);
          const arr = await res.arrayBuffer();
          if (this.ctx) {
            const decoded = await this.ctx.decodeAudioData(arr);
            if(key==='legends') this.legends=decoded;
            else this.buffers.set(key, decoded);
          }
        } catch {
          // Graceful fallback to clean pentatonic synth
        }
      }
    });
    await Promise.all(workers);
  }

  private pruneExpiredVoices(nowMs: number): void {
    for (let i = this.activeVoices.length - 1; i >= 0; i--) {
      const v = this.activeVoices[i];
      if (v.released || nowMs >= v.expiresAt) {
        this.releaseVoice(v);
      }
    }
  }

  private releaseVoice(slot: ActiveVoiceSlot): void {
    if (slot.released) return;
    slot.released = true;
    const idx = this.activeVoices.indexOf(slot);
    if (idx >= 0) this.activeVoices.splice(idx, 1);
    try {
      slot.bus.disconnect();
    } catch {
      // Already disconnected
    }
  }

  /** Fade the entire bus, including any notes already scheduled for a later beat. */
  private fadeVoice(slot: ActiveVoiceSlot): void {
    const index = this.activeVoices.indexOf(slot);
    if (!this.ctx || slot.released || index < 0) return;
    const t = this.ctx.currentTime;
    slot.bus.gain.cancelScheduledValues(t);
    slot.bus.gain.setTargetAtTime(0.0001, t, 0.006);
    slot.onSteal?.();
    this.activeVoices.splice(index, 1);
    window.setTimeout(() => this.releaseVoice(slot), 32);
  }

  /**
   * Acquires a voice slot under the strict MAX_SFX_VOICES (6) ceiling.
   * Enforces per-key cooldown merging and steals the oldest lowest-priority voice
   * whenever a higher-priority highlight sound arrives.
   */
  private claimVoice(
    cooldownKey: string,
    cooldownMs: number,
    priority: SfxPriority,
    estimatedDurSec: number,
    replaceEarlier = false,
  ): ActiveVoiceSlot | null {
    if (this.settings.muted || this.settings.sfxVol === 0 || this.settings.masterVol === 0 || !this.ctx || !this.sfxGain) return null;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    const nowMs = performance.now();
    const last = this.lastPlayed.get(cooldownKey);
    if (last !== undefined && nowMs - last < cooldownMs) return null;

    this.pruneExpiredVoices(nowMs);
    if (replaceEarlier) {
      const previous = this.activeVoices.find(v => v.key === cooldownKey);
      if (previous) this.fadeVoice(previous);
    }

    if (this.activeVoices.length >= MAX_SFX_VOICES) {
      // Locate oldest lowest-priority active voice
      let victim: ActiveVoiceSlot | null = null;
      for (const v of this.activeVoices) {
        if (
          !victim ||
          v.priority < victim.priority ||
          (v.priority === victim.priority && v.startedAt < victim.startedAt)
        ) {
          victim = v;
        }
      }

      if (!victim || victim.priority > priority) {
        return null;
      }
      if (victim.priority === priority && priority < 2) {
        return null;
      }

      this.fadeVoice(victim);
    }

    this.lastPlayed.set(cooldownKey, nowMs);
    const bus = this.ctx.createGain();
    bus.gain.value = 1.0;
    bus.connect(this.sfxGain);

    const durMs = Math.max(80, Math.ceil(estimatedDurSec * 1000) + 60);
    const slot: ActiveVoiceSlot = {
      id: ++this.voiceSeq,
      key: cooldownKey,
      priority,
      startedAt: nowMs,
      expiresAt: nowMs + durMs,
      bus,
      released: false,
    };
    this.activeVoices.push(slot);
    window.setTimeout(() => this.releaseVoice(slot), durMs + 40);
    return slot;
  }

  private getKeyPolicy(key: SfxKey): { priority: SfxPriority; cooldownMs: number; gainScale: number } {
    switch (key) {
      case 'ui_hover':
        return { priority: 0, cooldownMs: 55, gainScale: 0.45 };
      case 'ui_select':
      case 'ui_tab':
      case 'ui_swoosh':
      case 'ui_error':
      case 'your_turn':
        return { priority: 1, cooldownMs: 65, gainScale: 0.72 };
      case 'atk_impact':
        return { priority: 1, cooldownMs: 85, gainScale: 0.47 };
      case 'atk_swing':
        return { priority: 1, cooldownMs: 85, gainScale: 0.68 };
      case 'hit_heavy':
      case 'skill_shield':
      case 'skill_heal':
      case 'skill_water':
      case 'skill_blade':
      case 'skill_fire':
      case 'skill_thunder':
        return { priority: 2, cooldownMs: 95, gainScale: 0.78 };
      case 'skill_cosmic':
      case 'skill_void':
      case 'pack_hum':
        return { priority: 3, cooldownMs: 80, gainScale: 0.85 };
      case 'reveal_0':
      case 'reveal_1':
      case 'reveal_2':
      case 'reveal_3':
      case 'reveal_4':
        return { priority: 3, cooldownMs: 80, gainScale: 0.49 };
      case 'pack_explode':
        return { priority: 3, cooldownMs: 80, gainScale: 0.54 };
    }
  }

  /**
   * Core sample playback with priority voice capping, cooldown merging,
   * multi-hit fatigue attenuation, and subtle micro-pitch variation.
   */
  public play(key: SfxKey, volume = 0.82, pitch = 1.0, priorityOverride?: SfxPriority): void {
    if (this.settings.muted || !this.ctx || !this.sfxGain) return;

    const policy = this.getKeyPolicy(key);
    const priority = priorityOverride ?? policy.priority;
    const isImpact = key === 'atk_impact' || key === 'atk_swing' || key === 'hit_heavy';

    let finalVol = volume * policy.gainScale;
    let finalPitch = pitch;

    if (isImpact) {
      const nowMs = performance.now();
      if (nowMs - this.lastImpactMs < 145) {
        finalVol *= 0.76;
      }
      this.lastImpactMs = nowMs;
      // Subtle ±4% organic pitch variation avoids robotic repetition
      finalPitch *= 0.96 + Math.random() * 0.08;
    }

    const buf = this.buffers.get(key);
    const segment = SAMPLE_WINDOWS[key];
    const maxSampleDur = segment?.length ?? (buf && buf.duration > 2.2 ? 1.55 : 0);
    const estDur = buf ? Math.min(maxSampleDur || 1.65, buf.duration / Math.max(0.65, finalPitch)) : 0.35;
    const reveal=key.startsWith('reveal_');
    const slot = this.claimVoice(reveal ? 'sfx:reveal' : `sfx:${key}`, policy.cooldownMs, priority, estDur, reveal);
    if (!slot || !this.ctx) return;

    if (buf) {
      const cutoff=key==='atk_impact' ? 5800 : reveal ? 5300 : key==='ui_error' ? 3900 : 0;
      this.playSampleInto(buf, slot.bus, finalVol, finalPitch, 0, cutoff, maxSampleDur,segment?.start);
      if (key==='ui_tab') {
        // Carry the quiet switch click through the music with a short jade tap.
        this.playJadeQingInto(659.25,.17,finalVol*.19,.004,slot.bus,2700);
      } else if (reveal) {
        const rank=Number(key.at(-1));
        this.playJadeQingInto(PENTATONIC_HZ[rank+2], .4+.083*rank, finalVol*.32, .018, slot.bus);
      } else if (key==='hit_heavy') {
        // The metal ring alone has much less body than a normal hit.
        // Keep all three components on one voice for dense multi-target casts.
        const body=this.buffers.get('atk_impact');
        if (body) this.playSampleInto(body,slot.bus,finalVol*.61,finalPitch*.932,0,4300,.278);
        this.playSolidImpactThumpInto(finalVol*.24,0,96,slot.bus);
      } else if (key==='skill_shield') {
        this.playJadeQingInto(PENTATONIC_HZ[4],.258,finalVol*.22,0,slot.bus);
      } else if (key==='pack_explode') {
        this.playSolidImpactThumpInto(finalVol*.34,0,120,slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[3],.43,finalVol*.16,.053,slot.bus);
      }
    } else {
      const note = PENTATONIC_HZ[Math.floor(Math.random() * 6)] * finalPitch;
      this.playPluckedGuzheng(note, 0.28, finalVol * 0.38, slot.bus, 1.0, 0);
    }
  }

  private playSampleInto(
    buf: AudioBuffer,
    dest: AudioNode,
    volume: number,
    pitch: number,
    startOffsetSec: number,
    lowpassHz = 0,
    maxDurSec = 0,
    sourceOffsetSec = 0,
    sustain = .62,
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + Math.max(0, startOffsetSec);
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.65, Math.min(1.5, pitch));
    const safeVol = Math.max(0.001, volume);

    if (maxDurSec > 0.04) {
      // Sculpted short-gate envelope prevents basic skills from bleeding into BGM or dragging >0.28s
      const fadeStart = t + Math.max(0.025, maxDurSec * sustain);
      const fadeEnd = t + maxDurSec;
      gain.gain.setValueAtTime(0.0008, t);
      gain.gain.linearRampToValueAtTime(safeVol, t + 0.005);
      gain.gain.setValueAtTime(safeVol, fadeStart);
      gain.gain.exponentialRampToValueAtTime(0.0005, fadeEnd);
    } else {
      gain.gain.setValueAtTime(safeVol, t);
    }

    if (lowpassHz > 0) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lowpassHz, t);
      src.connect(lp);
      lp.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(dest);
    src.start(t, sourceOffsetSec < buf.duration ? sourceOffsetSec : 0);
    if (maxDurSec > 0.04) {
      src.stop(t + maxDurSec + 0.015);
    }
  }

  // ============================================================================
  // NEW V2/V3 TACTICAL CARD, TREASURE REVEAL & MECHANISM SFX
  // ============================================================================

  /**
   * Silk-paper card brush + delicate pentatonic guzheng harmonic scaled smoothly across
   * hand slots (宫商角徵羽), so sweeping across a hand feels like stroking a guzheng.
   */
  public playCardHover(slotIdx?: number, total?: number): void {
    const slot = this.claimVoice('card_hover', 38, 0, 0.11);
    if (!slot || !this.ctx) return;
    const t = this.ctx.currentTime;
    const nowMs = performance.now();

    // Resolve pentatonic scale index from slot position (or smooth fallback arpeggio for 0-arg calls)
    let scaleIdx: number;
    if (typeof slotIdx === 'number' && Number.isFinite(slotIdx)) {
      const safeIdx = Math.max(0, Math.floor(slotIdx));
      if (typeof total === 'number' && Number.isFinite(total) && total > 1) {
        const span = Math.min(HOVER_PENTATONIC_HZ.length - 1, Math.max(4, Math.floor(total) - 1));
        const norm = Math.max(0, Math.min(1, safeIdx / (total - 1)));
        scaleIdx = Math.round(norm * span);
      } else {
        scaleIdx = safeIdx % HOVER_PENTATONIC_HZ.length;
      }
    } else {
      if (nowMs - this.lastHoverMs > 1200) this.hoverArpCursor = 0;
      scaleIdx = this.hoverArpCursor % 5;
      this.hoverArpCursor = (this.hoverArpCursor + 1) % 5;
    }
    this.lastHoverMs = nowMs;

    const baseFreq = HOVER_PENTATONIC_HZ[scaleIdx] * (0.994 + Math.random() * 0.012);

    // 1. Ultra-soft silk/Xuan-paper brush transient (restrained, zero harsh fizz)
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2350 + scaleIdx * 95 + Math.random() * 180, t);
    bp.Q.setValueAtTime(2.5, t);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0005, t);
    ng.gain.linearRampToValueAtTime(0.026, t + 0.005);
    ng.gain.exponentialRampToValueAtTime(0.0004, t + 0.032);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(slot.bus);
    noise.start(t);
    noise.stop(t + 0.038);

    // 2. Delicate plucked guzheng-silk harmonic shimmer (soft warm lowpass <= 3600Hz)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const og = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(baseFreq, t);
    osc2.frequency.setValueAtTime(baseFreq * 2.0, t);
    g2.gain.value = 0.14;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(3600, baseFreq * 3.1), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(800, baseFreq * 1.35), t + 0.075);

    og.gain.setValueAtTime(0.0005, t);
    og.gain.linearRampToValueAtTime(0.032, t + 0.004);
    og.gain.exponentialRampToValueAtTime(0.0004, t + 0.082);

    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    lp.connect(og);
    og.connect(slot.bus);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.092);
    osc2.stop(t + 0.092);
  }

  /**
   * Crisp parchment scroll & jade-slip draw sound with organic pitch & timing stagger
   * when dealing multiple cards in sequence.
   */
  public playCardDraw(staggerIdx?: number): void {
    const hasStagger = typeof staggerIdx === 'number' && Number.isFinite(staggerIdx);
    const stagger = hasStagger ? Math.max(0, Math.min(8, Math.floor(staggerIdx!))) : 0;
    const offsetSec = stagger * 0.061 / this.settings.battleSpeed;
    const cooldownKey = hasStagger ? `card_draw:${stagger}` : 'card_draw';
    const slot = this.claimVoice(cooldownKey, hasStagger ? 45 : 65, 1, offsetSec + 0.18);
    if (!slot || !this.ctx) return;

    const t = this.ctx.currentTime + offsetSec;
    const pitchMult = (1 + stagger * 0.048) * (0.985 + Math.random() * 0.03);
    const volScale = Math.max(0.72, 1 - stagger * 0.038);

    // 1. Airy parchment/scroll brush gliding crisply into hand
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(2600, 1120 * pitchMult), t);
    bp.frequency.exponentialRampToValueAtTime(Math.min(4300, 2680 * pitchMult), t + 0.082);
    bp.Q.setValueAtTime(2.3, t);

    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0006, t);
    ng.gain.linearRampToValueAtTime(0.084 * volScale, t + 0.013);
    ng.gain.exponentialRampToValueAtTime(0.0005, t + 0.098);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(slot.bus);
    noise.start(t);
    noise.stop(t + 0.106);

    // 2. Warm bamboo/jade-slip finger-flick tap
    const tap = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    tap.type = 'triangle';
    tap.frequency.setValueAtTime(660 * pitchMult, t);
    tap.frequency.exponentialRampToValueAtTime(375 * pitchMult, t + 0.028);
    tg.gain.setValueAtTime(0.0006, t);
    tg.gain.linearRampToValueAtTime(0.048 * volScale, t + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.0005, t + 0.036);
    tap.connect(tg);
    tg.connect(slot.bus);
    tap.start(t);
    tap.stop(t + 0.042);

    // 3. Subtle ascending jade-slip pentatonic overtone glint
    const glint = this.ctx.createOscillator();
    const gg = this.ctx.createGain();
    glint.type = 'sine';
    const noteHz = PENTATONIC_HZ[Math.min(PENTATONIC_HZ.length - 1, 3 + stagger)] * 1.5;
    glint.frequency.setValueAtTime(noteHz, t + 0.014);
    gg.gain.setValueAtTime(0.0004, t + 0.014);
    gg.gain.linearRampToValueAtTime(0.021 * volScale, t + 0.02);
    gg.gain.exponentialRampToValueAtTime(0.0004, t + 0.082);
    glint.connect(gg);
    gg.connect(slot.bus);
    glint.start(t + 0.014);
    glint.stop(t + 0.09);
  }

  /** Warm, tactile carved-jade lift resonance when picking up a card from hand (温润起势玉鸣). */
  public playCardLift(): void {
    const slot = this.claimVoice('card_lift', 55, 1, 0.21);
    if (!slot || !this.ctx) return;
    const t = this.ctx.currentTime;

    // 1. Subtle silk-paper lift whisper
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, t);
    bp.frequency.exponentialRampToValueAtTime(2450, t + 0.048);
    bp.Q.setValueAtTime(2.4, t);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0005, t);
    ng.gain.linearRampToValueAtTime(0.032, t + 0.008);
    ng.gain.exponentialRampToValueAtTime(0.0004, t + 0.056);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(slot.bus);
    noise.start(t);
    noise.stop(t + 0.062);

    // 2. Warm rising jade interval (A4 -> D5 mellow lowpassed resonance)
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, t);
    lp.connect(slot.bus);

    const tones = [
      { f: PENTATONIC_HZ[3], delay: 0.0, dur: 0.14, vol: 0.068 },
      { f: PENTATONIC_HZ[5], delay: 0.018, dur: 0.16, vol: 0.054 },
    ];
    for (const tone of tones) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.f * 0.985, t + tone.delay);
      osc.frequency.exponentialRampToValueAtTime(tone.f, t + tone.delay + 0.024);
      g.gain.setValueAtTime(0.0005, t + tone.delay);
      g.gain.linearRampToValueAtTime(tone.vol, t + tone.delay + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0004, t + tone.delay + tone.dur);
      osc.connect(g);
      g.connect(lp);
      osc.start(t + tone.delay);
      osc.stop(t + tone.delay + tone.dur + 0.015);
    }
  }

  /** Pure, liminal ancient temple bell micro-chime when crossing card cast threshold (澄澈古钟微鸣). */
  public playCardCastReady(): void {
    const slot = this.claimVoice('card_cast_ready', 110, 1, 0.28);
    if (!slot || !this.ctx) return;
    const t = this.ctx.currentTime;

    // Pure crystalline bronze-jade resonance (F#5 + subtle octave halo, restrained volume)
    this.playBianzhongBell(PENTATONIC_HZ[7], 0.24, 0.086, 0, slot.bus);

    const halo = this.ctx.createOscillator();
    const hg = this.ctx.createGain();
    halo.type = 'sine';
    halo.frequency.setValueAtTime(PENTATONIC_HZ[7] * 2.0, t + 0.008);
    hg.gain.setValueAtTime(0.0004, t + 0.008);
    hg.gain.linearRampToValueAtTime(0.026, t + 0.018);
    hg.gain.exponentialRampToValueAtTime(0.0004, t + 0.19);
    halo.connect(hg);
    hg.connect(slot.bus);
    halo.start(t + 0.008);
    halo.stop(t + 0.21);
  }

  /**
   * Directional, category-distinct light-flight swoosh when a card launches onto the arena:
   *   - 武道金锋 (martial / deity): metallic blade-wind + bronze glint
   *   - 仙法清啸 (immortal / art): soaring airy flute-wind whistle
   *   - 玄道玉磬 (mystic / array / guardian): Daoist slip + crystalline jade-qing resonance
   *   - 灵宝破印 (treasure): ceremonial seal-break rush scaled by treasure tier
   */
  public playCardFlight(category: string, tier?: string, path?: {fromX:number;toX:number}): void {
    const key = (category || 'art').trim().toLowerCase();
    const normTier = (tier || '').trim().toLowerCase();
    const isTreasure = key === 'treasure';
    const priority: SfxPriority =
      isTreasure || normTier === 'chaos' || normTier === 'supreme' ? 3 : 2;
    // Listen for the blade only as it leaves the card. Arrival is sounded
    // by playCardPlay at contact, so no predicted hit can precede a pause.
    const lift = this.settings.reducedMotion ? 0 : 0.119 / this.settings.battleSpeed;
    const slot = this.claimVoice(`card_flight:${key}`, 75, priority, lift + (isTreasure ? 0.61 : 0.42));
    if (!slot || !this.ctx) return;
    const t = this.ctx.currentTime + lift;

    // Match the screen direction with a restrained stereo field.
    let outNode: AudioNode = slot.bus;
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      const pan = (x:number) => Number.isFinite(x) ? Math.max(-.46,Math.min(.46,(x-.5)*1.04)) : 0;
      panner.pan.setValueAtTime(pan(path?.fromX ?? .5), t);
      panner.pan.linearRampToValueAtTime(pan(path?.toX ?? .5), t + (this.settings.reducedMotion ? .096 : .267 / this.settings.battleSpeed));
      panner.connect(slot.bus);
      outNode = panner;
    }

    // Shared directional air-flight whoosh generator
    const playWhoosh = (fStart: number, fEnd: number, q: number, dur: number, vol: number, offset=0) => {
      if (!this.ctx) return;
      const onset=t+offset;
      const src = this.ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer();
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(fStart, onset);
      bp.frequency.exponentialRampToValueAtTime(fEnd, onset + dur * 0.85);
      bp.Q.setValueAtTime(q, onset);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0006, onset);
      g.gain.linearRampToValueAtTime(vol, onset + dur * 0.28);
      g.gain.exponentialRampToValueAtTime(0.0005, onset + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(outNode);
      src.start(onset);
      src.stop(onset + dur + 0.02);
    };

    if (!this.settings.reducedMotion) {
      // A short down-sweep follows the moving point through the far side
      // of the arc. Leave room for the actual impact.
      const speed=this.settings.battleSpeed;
      playWhoosh(3740,820,1.18,.137/speed,.082,.19/speed);
    }

    if (isTreasure) {
      // 灵宝破印：沉凝破封风旋 + 依品阶分层的金玉钟鸣
      playWhoosh(420, 2550, 2.2, 0.26, 0.095);
      const sealLow = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const lg = this.ctx.createGain();
      sealLow.type = 'triangle';
      sealLow.frequency.setValueAtTime(normTier === 'chaos' ? 82 : 112, t);
      sealLow.frequency.exponentialRampToValueAtTime(normTier === 'chaos' ? 164 : 196, t + 0.22);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, t);
      lg.gain.setValueAtTime(0.0008, t);
      lg.gain.linearRampToValueAtTime(0.14, t + 0.05);
      lg.gain.exponentialRampToValueAtTime(0.0005, t + 0.28);
      sealLow.connect(lp);
      lp.connect(lg);
      lg.connect(outNode);
      sealLow.start(t);
      sealLow.stop(t + 0.31);

      if (normTier === 'chaos') {
        this.playJadeQingInto(PENTATONIC_HZ[5], 0.38, 0.11, 0.04, outNode);
        this.playJadeQingInto(PENTATONIC_HZ[8], 0.44, 0.10, 0.11, outNode);
        this.playJadeQingInto(PENTATONIC_HZ[5] * 2, 0.42, 0.075, 0.18, outNode);
      } else if (normTier === 'supreme') {
        this.playBianzhongBell(PENTATONIC_HZ[3], 0.44, 0.15, 0.03, outNode);
        this.playBianzhongBell(PENTATONIC_HZ[8], 0.42, 0.12, 0.11, outNode);
      } else if (normTier === 'innate') {
        this.playJadeQingInto(PENTATONIC_HZ[6], 0.36, 0.11, 0.04, outNode);
        this.playJadeQingInto(PENTATONIC_HZ[4] * 2, 0.38, 0.085, 0.11, outNode);
      } else {
        this.playBianzhongBell(PENTATONIC_HZ[5], 0.34, 0.11, 0.04, outNode);
      }
      return;
    }

    if (key === 'martial' || key === 'deity' || key === 'blade' || key === 'warrior') {
      // 武道金锋：凌厉金铁破空 + 锋锐剑吟泛音
      playWhoosh(820, 3450, 2.7, 0.21, 0.092);
      const blade = this.ctx.createOscillator();
      const over = this.ctx.createOscillator();
      const og2 = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();
      blade.type = 'triangle';
      over.type = 'sine';
      blade.frequency.setValueAtTime(PENTATONIC_HZ[5], t + 0.015);
      blade.frequency.exponentialRampToValueAtTime(PENTATONIC_HZ[8], t + 0.19);
      over.frequency.setValueAtTime(PENTATONIC_HZ[5] * 2.76, t + 0.015);
      over.frequency.exponentialRampToValueAtTime(PENTATONIC_HZ[8] * 2.4, t + 0.19);
      og2.gain.value = 0.22;
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4100, t);
      env.gain.setValueAtTime(0.0006, t + 0.015);
      env.gain.linearRampToValueAtTime(0.11, t + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0005, t + 0.26);
      blade.connect(lp);
      over.connect(og2);
      og2.connect(lp);
      lp.connect(env);
      env.connect(outNode);
      blade.start(t + 0.015);
      over.start(t + 0.015);
      blade.stop(t + 0.28);
      over.stop(t + 0.28);
      return;
    }

    if (key === 'mystic' || key === 'array' || key === 'guardian' || key === 'support') {
      // 玄道玉磬：幽深符纸滑风 + 澄明玉磬余韵
      playWhoosh(560, 1920, 2.1, 0.23, 0.074);
      this.playJadeQingInto(PENTATONIC_HZ[7], 0.34, 0.105, 0.035, outNode);
      this.playBianzhongBell(PENTATONIC_HZ[3], 0.30, 0.082, 0.09, outNode);
      return;
    }

    // 仙法清啸 (immortal / art / default)：空灵御风清啸 + 轻灵五声流光
    playWhoosh(1280, 3580, 3.1, 0.23, 0.076);
    const whistle = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const wg = this.ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(PENTATONIC_HZ[6], t + 0.01);
    whistle.frequency.exponentialRampToValueAtTime(PENTATONIC_HZ[4] * 2.0, t + 0.20);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3800, t);
    wg.gain.setValueAtTime(0.0005, t + 0.01);
    wg.gain.linearRampToValueAtTime(0.088, t + 0.055);
    wg.gain.exponentialRampToValueAtTime(0.0005, t + 0.27);
    whistle.connect(lp);
    lp.connect(wg);
    wg.connect(outNode);
    whistle.start(t + 0.01);
    whistle.stop(t + 0.29);
  }

  /** Crisp, nimble downward parchment & jade tuck sound when returning/stowing a card (卡牌归库音). */
  public playCardTuck(): void {
    const slot = this.claimVoice('card_tuck', 48, 0, 0.12);
    if (!slot || !this.ctx) return;
    const t = this.ctx.currentTime;

    // 1. Swift downward parchment tuck
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2420, t);
    bp.frequency.exponentialRampToValueAtTime(860, t + 0.062);
    bp.Q.setValueAtTime(2.2, t);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0005, t);
    ng.gain.linearRampToValueAtTime(0.064, t + 0.008);
    ng.gain.exponentialRampToValueAtTime(0.0004, t + 0.072);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(slot.bus);
    noise.start(t);
    noise.stop(t + 0.078);

    // 2. Soft muted wood/jade nestle tap
    const tap = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const tg = this.ctx.createGain();
    tap.type = 'triangle';
    tap.frequency.setValueAtTime(510, t + 0.012);
    tap.frequency.exponentialRampToValueAtTime(280, t + 0.04);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1750, t);
    tg.gain.setValueAtTime(0.0005, t + 0.012);
    tg.gain.linearRampToValueAtTime(0.044, t + 0.016);
    tg.gain.exponentialRampToValueAtTime(0.0004, t + 0.052);
    tap.connect(lp);
    lp.connect(tg);
    tg.connect(slot.bus);
    tap.start(t + 0.012);
    tap.stop(t + 0.058);
  }

  /**
   * Four-tier ceremonial Spirit Treasure casket reveal SFX with unmistakable rarity hierarchy
   * plus optional Sacred Merit high-register glint (`isMerit`):
   *   - postnatal (后天): steady antique bronze & matte jade knock
   *   - innate    (先天): clear violet-jade qing chime overtones
   *   - supreme   (先天至宝): weighty imperial golden Bianzhong chord sustain
   *   - chaos     (混沌至宝): deep primordial void oscillation + 5-note starlight crystal pentatonic arpeggio
   */
  public playTreasureReveal(tier: TreasureTier, isMerit = false): void {
    const estDur =
      tier === 'chaos' ? 1.72 : tier === 'supreme' ? 1.48 : tier === 'innate' ? 1.05 : 0.76;
    const slot = this.claimVoice(`treasure_reveal:${tier}`, 140, 3, estDur);
    if (!slot || !this.ctx) return;
    const t = this.ctx.currentTime;

    let meritDelaySec = 0.16;

    switch (tier) {
      case 'postnatal': {
        // 后天灵宝：沉稳青铜古玉叩击（古朴克制，无浮夸高频）
        this.duckBgm(0.6, 0.62);
        const knock = this.ctx.createOscillator();
        const klp = this.ctx.createBiquadFilter();
        const kg = this.ctx.createGain();
        knock.type = 'triangle';
        knock.frequency.setValueAtTime(176, t);
        knock.frequency.exponentialRampToValueAtTime(76, t + 0.095);
        klp.type = 'lowpass';
        klp.frequency.setValueAtTime(420, t);
        kg.gain.setValueAtTime(0.001, t);
        kg.gain.linearRampToValueAtTime(0.21, t + 0.006);
        kg.gain.exponentialRampToValueAtTime(0.0006, t + 0.12);
        knock.connect(klp);
        klp.connect(kg);
        kg.connect(slot.bus);
        knock.start(t);
        knock.stop(t + 0.13);

        this.playJadeQingInto(PENTATONIC_HZ[7], 0.28, 0.10, 0.025, slot.bus, 1950);
        this.playBianzhongBell(PENTATONIC_HZ[0], 0.56, 0.165, 0.05, slot.bus);
        meritDelaySec = 0.17;
        break;
      }

      case 'innate': {
        // 先天灵宝：紫霄清越玉磬泛音
        this.duckBgm(0.92, 0.48);
        const mist = this.ctx.createBufferSource();
        mist.buffer = this.getNoiseBuffer();
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1150, t);
        bp.frequency.exponentialRampToValueAtTime(2850, t + 0.14);
        bp.Q.setValueAtTime(2.6, t);
        const mg = this.ctx.createGain();
        mg.gain.setValueAtTime(0.0006, t);
        mg.gain.linearRampToValueAtTime(0.045, t + 0.03);
        mg.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);
        mist.connect(bp);
        bp.connect(mg);
        mg.connect(slot.bus);
        mist.start(t);
        mist.stop(t + 0.19);

        this.playJadeQingInto(PENTATONIC_HZ[3], 0.72, 0.15, 0.015, slot.bus, 3800);
        this.playJadeQingInto(PENTATONIC_HZ[6], 0.78, 0.145, 0.09, slot.bus, 4100);
        this.playPluckedGuzheng(PENTATONIC_HZ[7], 0.64, 0.12, slot.bus, 1.12, 0.165);
        meritDelaySec = 0.23;
        break;
      }

      case 'supreme': {
        // 先天至宝：厚重帝金编钟长鸣
        this.duckBgm(1.32, 0.34);
        this.playWarDrumInto(0.34, 0, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[0], 1.24, 0.21, 0.015, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[3], 1.18, 0.19, 0.11, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[5], 1.12, 0.175, 0.215, slot.bus);
        this.playPluckedGuzheng(PENTATONIC_HZ[7], 0.78, 0.135, slot.bus, 1.18, 0.28);
        this.playPluckedGuzheng(PENTATONIC_HZ[8], 0.86, 0.125, slot.bus, 1.2, 0.36);
        meritDelaySec = 0.34;
        break;
      }

      case 'chaos': {
        // 混沌至宝：归墟低频震荡 + 星芒水晶五声琶音
        this.duckBgm(1.65, 0.26);
        // 1. Deep Primordial Void dual-detuned low-frequency resonant swell (D1/A1 warm sub-pulse)
        const subA = this.ctx.createOscillator();
        const subB = this.ctx.createOscillator();
        const subLp = this.ctx.createBiquadFilter();
        const subG = this.ctx.createGain();
        subA.type = 'sine';
        subB.type = 'triangle';
        subA.frequency.setValueAtTime(55.0, t);
        subA.frequency.exponentialRampToValueAtTime(36.71, t + 1.05);
        subB.frequency.setValueAtTime(55.8, t);
        subB.frequency.exponentialRampToValueAtTime(37.2, t + 1.05);
        subLp.type = 'lowpass';
        subLp.frequency.setValueAtTime(175, t);
        subG.gain.setValueAtTime(0.001, t);
        subG.gain.linearRampToValueAtTime(0.24, t + 0.075);
        subG.gain.exponentialRampToValueAtTime(0.0008, t + 1.18);
        subA.connect(subLp);
        subB.connect(subLp);
        subLp.connect(subG);
        subG.connect(slot.bus);
        subA.start(t);
        subB.start(t);
        subA.stop(t + 1.22);
        subB.stop(t + 1.22);

        // 2. Deep cosmic bronze anchor
        this.playBianzhongBell(PENTATONIC_HZ[0], 1.32, 0.18, 0.055, slot.bus);

        // 3. Starlight Crystal 5-Note Pentatonic Arpeggio (宫商角徵高宫: D5 -> E5 -> F#5 -> A5 -> D6)
        const arpNotes = [587.33, 659.25, 739.99, 880.0, 1174.66];
        arpNotes.forEach((freq, i) => {
          const offset = 0.14 + i * 0.068;
          this.playJadeQingInto(freq, 0.72 + i * 0.06, 0.105 - i * 0.006, offset, slot.bus, 4500);
        });
        meritDelaySec = 0.49;
        break;
      }
    }

    // Optional Sacred Merit Ornament (功德清圣高音点缀): serene pure-sine celestial interval
    if (isMerit) {
      this.playMeritHaloInto(meritDelaySec, slot.bus);
    }
  }

  /** Category-distinct sonic signature when playing any of the 5 Combat Card types. */
  public playCardPlay(category: CombatCardCategory): void {
    const priority: SfxPriority =
      category === 'treasure' || category === 'deity' ? 3 : 2;
    const slot = this.claimVoice(`card_play:${category}`, 90, priority, 0.85);
    if (!slot || !this.ctx) return;
    const t = this.ctx.currentTime;

    switch (category) {
      case 'deity': {
        // 金石鸣响 + 英雄古筝上扬 (Exclusive Deity Override Card)
        this.playBianzhongBell(PENTATONIC_HZ[5], 0.52, 0.24, 0, slot.bus);
        this.playPluckedGuzheng(PENTATONIC_HZ[6], 0.38, 0.19, slot.bus, 1.25, 0.055);
        this.playPluckedGuzheng(PENTATONIC_HZ[8], 0.58, 0.22, slot.bus, 1.3, 0.115);
        break;
      }
      case 'treasure': {
        // 灵宝破印钟磬
        this.playWarDrumInto(0.32, 0, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[3], 0.72, 0.26, 0.02, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[7], 0.65, 0.18, 0.09, slot.bus);
        break;
      }
      case 'array': {
        // 阵法展开低频共鸣 + 符光五度泛音
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const eg = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(98, t);
        osc.frequency.exponentialRampToValueAtTime(146.83, t + 0.34);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(340, t);
        lp.frequency.exponentialRampToValueAtTime(960, t + 0.28);
        eg.gain.setValueAtTime(0.001, t);
        eg.gain.linearRampToValueAtTime(0.24, t + 0.06);
        eg.gain.exponentialRampToValueAtTime(0.0008, t + 0.56);
        osc.connect(lp);
        lp.connect(eg);
        eg.connect(slot.bus);
        osc.start(t);
        osc.stop(t + 0.6);

        this.playBianzhongBell(PENTATONIC_HZ[3], 0.62, 0.16, 0.09, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[5], 0.56, 0.14, 0.17, slot.bus);
        break;
      }
      case 'guardian': {
        // 护法伏置清脆符响 (Crisp mysterious seal click — saves big drama for flip!)
        const click = this.ctx.createOscillator();
        const cg = this.ctx.createGain();
        click.type = 'triangle';
        click.frequency.setValueAtTime(1180, t);
        click.frequency.exponentialRampToValueAtTime(520, t + 0.036);
        cg.gain.setValueAtTime(0.16, t);
        cg.gain.exponentialRampToValueAtTime(0.0006, t + 0.048);
        click.connect(cg);
        cg.connect(slot.bus);
        click.start(t);
        click.stop(t + 0.055);

        this.playPluckedGuzheng(PENTATONIC_HZ[4], 0.34, 0.14, slot.bus, 0.9, 0.03);
        this.playPluckedGuzheng(PENTATONIC_HZ[6], 0.42, 0.12, slot.bus, 0.85, 0.09);
        break;
      }
      case 'art': {
        // 通用神通清流 (Clear flowing pentatonic ripple)
        this.playPluckedGuzheng(PENTATONIC_HZ[5], 0.32, 0.17, slot.bus, 1.15, 0);
        this.playPluckedGuzheng(PENTATONIC_HZ[6], 0.34, 0.16, slot.bus, 1.2, 0.055);
        this.playPluckedGuzheng(PENTATONIC_HZ[8], 0.44, 0.15, slot.bus, 1.22, 0.11);
        break;
      }
    }
  }

  /** Crisp crystalline jade shatter + deep resonant shock drop when an Array breaks! */
  public playArrayBreak(): void {
    const slot = this.claimVoice('array_break', 180, 3, 0.95);
    if (!slot || !this.ctx) return;

    const t = this.ctx.currentTime;
    // 1. Three crisp staggered crystalline jade shatter partials (clean, zero harsh static)
    const shards = [
      { f: 2093, delay: 0.0, dur: 0.14, vol: 0.18 },
      { f: 2794, delay: 0.032, dur: 0.12, vol: 0.15 },
      { f: 3520, delay: 0.068, dur: 0.16, vol: 0.13 },
      { f: 1661, delay: 0.095, dur: 0.24, vol: 0.14 },
    ];
    for (const s of shards) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(s.f, t + s.delay);
      osc.frequency.exponentialRampToValueAtTime(s.f * 0.92, t + s.delay + s.dur);
      g.gain.setValueAtTime(0.0008, t + s.delay);
      g.gain.linearRampToValueAtTime(s.vol, t + s.delay + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, t + s.delay + s.dur);
      osc.connect(g);
      g.connect(slot.bus);
      osc.start(t + s.delay);
      osc.stop(t + s.delay + s.dur + 0.02);
    }

    // 2. Deep low-end collapse shockwave
    const sub = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const sg = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(142, t + 0.04);
    sub.frequency.exponentialRampToValueAtTime(42, t + 0.42);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, t + 0.04);
    sg.gain.setValueAtTime(0.001, t + 0.04);
    sg.gain.linearRampToValueAtTime(0.36, t + 0.055);
    sg.gain.exponentialRampToValueAtTime(0.0008, t + 0.5);
    sub.connect(lp);
    lp.connect(sg);
    sg.connect(slot.bus);
    sub.start(t + 0.04);
    sub.stop(t + 0.54);
  }

  /** Dramatic thunder-snap flip + decisive Daoist sealing bell when a Guardian card triggers! */
  public playGuardianFlip(): void {
    const slot = this.claimVoice('guardian_flip', 220, 3, 1.1);
    if (!slot || !this.ctx) return;

    const t = this.ctx.currentTime;
    // Stage 1: Crisp card-snap flip transient (0.00s)
    const snap = this.ctx.createBufferSource();
    snap.buffer = this.getNoiseBuffer();
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2200, t);
    hp.Q.setValueAtTime(1.8, t);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.18, t + 0.006);
    ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
    snap.connect(hp);
    hp.connect(ng);
    ng.connect(slot.bus);
    snap.start(t);
    snap.stop(t + 0.062);

    // Stage 2: Micro-breath gap (0.055s -> 0.115s) -> Stage 3: Thunder-drum impact + Sealing bell
    const thunderBuf = this.buffers.get('skill_thunder');
    if (thunderBuf) {
      this.playSampleInto(thunderBuf, slot.bus, 0.52, 1.06, 0.115, 5400);
    }
    this.playWarDrumInto(0.38, 0.115, slot.bus);
    this.playBianzhongBell(PENTATONIC_HZ[3], 0.78, 0.25, 0.13, slot.bus);
    this.playBianzhongBell(PENTATONIC_HZ[8], 0.72, 0.22, 0.19, slot.bus);
  }

  private playTimbre(bus:GainNode,clip:Timbre,amp:number,rate:number,duration:number,
    {rise=0,accent=false,lead=0}:{rise?:number;accent?:boolean;lead?:number}={}) {
    if (!this.legends) return;
    const {seconds,pitch,start}=phrase(clip,rate,duration,rise,accent);
    if (seconds<.05 || start>=this.legends.duration) return;
    this.playSampleInto(this.legends,bus,amp,pitch,lead,0,seconds,start,rise?.968:.738);
  }

  public playScore(beat:Beat,track:ScoreTrack) {
    if(!this.legends)return;
    const part=partAt(beat,track,this.settings.battleSpeed);
    if (!part) return;
    const {clip,amp,rate,duration,rise,lead=0}=part;
    const major=beat==='contact' && (track.last || (track.cast.deityId==='pangu' && !track.index));
    const slot=this.claimVoice('score:'+beat+(major?':final':''),major?42:61,
      track.cast.skillKind==='basic'?1:major?3:2,lead+Math.max(duration,rise));
    if(!slot)return;
    this.playTimbre(slot.bus,clip,amp,rate,duration,{rise,lead,accent:beat==='contact' || track.cast.skillKind==='basic'});
    if (track.cast.deityId==='nuwa' && track.cast.skillKind!=='basic') {
      // One note per stone, in the travel interval, independent of team size.
      // The answering chord waits for the real contact even after a speed change.
      const revive=track.cast.skillKind==='exclusive';
      if (beat==='release') {
        const flight=(track.contactAt-track.launchAt)/this.settings.battleSpeed;
        const tones=revive?[5,4,2,3,5]:[0,2,3,4,5];
        tones.forEach((tone,i)=>this.playJadeQingInto(PENTATONIC_HZ[tone],
          flight*.44,.133+i*.009,flight*(.018+i*.175),slot.bus,3300));
      } else if (beat==='contact') {
        this.playBianzhongBell(revive?293.66:440,.53,.14,0,slot.bus);
        this.playJadeQingInto(revive?880:659.25,.47,.12,.053,slot.bus);
      }
    }
    if(beat==='contact' && track.cast.deityId==='tongtian'){
      const tone=track.last?293.66:[440,587.33,739.99,880][track.index%4];
      this.playJadeQingInto(tone,track.last?.73:.22,.15,.012,slot.bus,4600);
    }
  }

  /** A quiet rising jade chime follows each displayed amount. Never
   * schedule across pause or run a second impact sample per victim. */
  public playReadout(rank:number,id?:string) {
    if(this.settings.battleSpeed===3)return;
    const seal=rank<0;
    const slot=this.claimVoice('readout',85,1,seal?.52:.17);
    if(!slot)return;
    if(seal)this.playBianzhongBell(293.66,.49,.097,0,slot.bus);
    else if(id==='donghuang'||id==='xifang') {
      this.playBianzhongBell(id==='donghuang'?[196,146.83,98][rank%3]:[392,523.25][rank%2],.34,.091,0,slot.bus);
    } else {
      const i=Math.min(5,rank);
      const pitch=id==='hongjun'?[293.66,369.99,440,493.88,587.33,739.99][i]:
        id==='luohou'?[311,277,233,207,184,139][i]:PENTATONIC_HZ[2+(id==='kunpeng'?5-i:i)];
      this.playJadeQingInto(pitch,.154,id==='hongjun'?.087:.074,0,slot.bus,id==='luohou'?1460:3900);
    }
  }

  /** Group flashes and repeated applications into one quiet answer per side
   * of the harmony. Shields, bonds and pulses already have their own cues. */
  public playStatus(kind:StatusKind): void {
    if (this.settings.battleSpeed===3 || kind==='shield') return;
    const up=isBuff(kind);
    if (!up && !isDebuff(kind)) return;
    const lock=kind==='seal' || kind==='stun';
    const slot=this.claimVoice(lock?'status-lock':up?'status-up':'status-down',
      lock?340:490,lock?2:1,.32);
    if (!slot) return;
    const lead=.038;
    if (up) {
      this.playJadeQingInto(493.88,.14,.082,lead,slot.bus,2800);
      this.playJadeQingInto(739.99,.197,.089,lead+.065,slot.bus,3100);
    } else {
      this.weaponWind(slot.bus,lead,.13,1760,290,.132);
      this.playJadeQingInto(lock?587.33:440,.128,.103,lead,slot.bus,2100);
      this.playJadeQingInto(lock?246.94:293.66,.202,.109,lead+.066,slot.bus,1520);
      if(lock)this.playTimbre(slot.bus,'snap',.144,.84,.176,{accent:true});
    }
  }

  public playContact(kind:'hit'|'crit'|'heal'|'shield',layer?:string) {
    if (layer==='counter' || layer==='dot') {
      const counter=layer==='counter';
      const slot=this.claimVoice(layer,counter?104:195,counter?2:1,.31);
      if (!slot) return;
      if (counter) {
        this.playTimbre(slot.bus,'blade',.223,1.26,.235,{accent:true});
        this.weaponWind(slot.bus,0,.14,315,3010,.18,-.41);
        this.playSolidImpactThumpInto(.18,.034,148,slot.bus);
      } else {
        this.playTimbre(slot.bus,'fire',.172,1.21,.213,{accent:true});
        this.weaponWind(slot.bus,0,.14,2470,512,.157,.21);
      }
      return;
    }
    const under=this.legends && layer;
    if(kind==='hit')this.play('atk_impact',under==='pass'?.107:under?.227:.395);
    else if(kind==='crit')this.play('hit_heavy',under==='pass'?.237:under?.43:.619);
    else if(kind==='shield')this.play('skill_shield',under?.158:.374);
    else this.play('skill_heal',under?.071:.351);
  }

  /** A brief shower of fragments for ordinary defeats. A sweeping strike
   * can take out a whole row, but should not leave six overlapping tails. */
  public playDeath(): void {
    // The last death in a sweep can be dispatched after hitstop and recoil.
    const slot = this.claimVoice('death', 520, 2, .36);
    if (!slot) return;
    this.playTimbre(slot.bus, 'ice', .18, 1.34, .19, {accent:true});
    this.playTimbre(slot.bus, 'glass', .205, 1.21, .29, {accent:true,lead:.056});
    this.weaponWind(slot.bus, 0, .244, 2180, 235, .17, .25);
    this.playJadeQingInto(522, .23, .072, .02, slot.bus, 2600);
    this.playJadeQingInto(293, .25, .085, .08, slot.bus, 1800);
  }

  public playPhase(id?:string) {
    const speed=this.settings.battleSpeed;
    if(speed===3)return this.playWarDrum(.56);
    const slot=this.claimVoice('boss-phase',350,3,1.56);
    if(!slot)return;
    const bus=slot.bus;
    this.playTimbre(bus,id==='boss_aobing'?'dragon':id==='boss_niumowang'?'tiger':
      id==='boss_wenzhong'?'thunder':id==='boss_lijing'?'bowl':'void',.37,.92,1.53);
    this.playWarDrumInto(.41,0,bus);
    if(id==='boss_aobing'){
      this.weaponWind(bus,0,.56/speed,280,3100,.42,-.3);
      this.weaponWind(bus,.26/speed,.51/speed,2400,118,.32,.29);
    }else if(id==='boss_wenzhong'){
      for(let i=0;i<3;i++)this.weaponWind(bus,i*.11/speed,.09,4900,193,.37,i%2?-.28:.28);
    }else if(id==='boss_lijing'){
      this.playBianzhongBell(392,.92,.22,0,bus);
      this.playBianzhongBell(587,.78,.18,.16/speed,bus);
    }else if(id==='boss_niumowang'){
      if(!this.legends)this.houndCry(bus,speed*.79);
    }else{
      this.weaponWind(bus,.03,.52/speed,1130,81,.31);
      this.playBianzhongBell(147,.91,.23,.1/speed,bus);
    }
    this.playSolidImpactThumpInto(.3,.36/speed,84,bus);
  }

  /** The last mark resolves the low stave. Small confirmations share a voice
   * gate across the entire party, so six allies cannot form a wall of bells. */
  public playLink({kind,level}:SkillPulse):void {
    const speed=this.settings.battleSpeed;
    if(speed===3 || (kind==='pursuit' && level!==4))return;
    const minor=kind==='gather'||kind==='relay'||kind==='release';
    const slot=this.claimVoice(minor?'link-small':'link-'+kind,minor?205:118,minor?1:2,minor?.32:.85);
    if(!slot)return;
    const bus=slot.bus;
    if(kind==='bind'||kind==='rescue'){
      const rescue=kind==='rescue';
      const tone=rescue?392:level===1?294:level===2?330:440;
      this.playJadeQingInto(tone,.43,.102,0,bus);
      this.playJadeQingInto(tone*1.5,.49,.092,(rescue?.045:.12)/speed,bus);
      if(rescue||level===3)this.playJadeQingInto(tone*2,.55,.08,.145/speed,bus);
    }else if(kind==='vow'){
      this.playSolidImpactThumpInto(.21,0,116,bus);
      this.weaponWind(bus,0,.21/speed,240,1320,.15);
      this.playSolidImpactThumpInto(.135,.099/speed,91,bus);
    }else if(kind==='interrupt'){
      this.weaponWind(bus,0,.13/speed,3200,190,.25);
      this.playJadeQingInto(784,.082,.096,0,bus,2300);
      this.playSolidImpactThumpInto(.23,.045/speed,163,bus);
    }else if(kind==='pursuit'){
      this.playSolidImpactThumpInto(.21,0,126,bus);
      this.playBianzhongBell(196,.33,.12,.011,bus);
    }else{
      const tone=kind==='release'?330:kind==='relay'?659:[392,494,587][level-1]??392;
      this.playJadeQingInto(tone,.22,.077,0,bus,2350);
    }
  }

  /** A shield that holds gives one muted bronze note, without the glass tail. */
  public playBlock():void {
    const slot=this.claimVoice('shield-block',94,2,.28);
    if(!slot)return;
    this.playSolidImpactThumpInto(.16,0,172,slot.bus);
    this.playJadeQingInto(745,.19,.1,.004,slot.bus,1650);
  }

  /** One voice per fracture, shared by simultaneous victims. No delayed
   * gameplay callbacks: the final chord is triggered by the last real death. */
  public playRupture(kind:'shatter'|'final'):void {
    const final=kind==='final', speed=this.settings.battleSpeed;
    const slot=this.claimVoice(kind,final?500:142,3,final?1.18:.46);
    if(!slot)return;
    const bus=slot.bus;
    if(final){
      if(speed!==3)this.playTimbre(bus,'drum',.28,.89,1.16);
      this.weaponWind(bus,0,.28,1780,128,.28);
      this.playSolidImpactThumpInto(.39,0,81,bus);
      this.playWarDrumInto(.27,.046,bus);
      this.playBianzhongBell(PENTATONIC_HZ[0]*.5,1.03,.17,.066,bus);
      this.playJadeQingInto(PENTATONIC_HZ[3],.83,.119,.136,bus,2400);
      return;
    }
    if(speed!==3)this.playTimbre(bus,'glass',.26,1.41,.455);
    this.weaponWind(bus,0,.081,6300,1220,.27);
    this.playSolidImpactThumpInto(.18,.008,153,bus);
    for(let i=0;i<(speed===3?1:3);i++){
      const delay=[0,.023,.066][i]/speed;
      this.playJadeQingInto([1823,2771,1283][i],.24-i*.035,.092-i*.018,delay,bus,4900);
      this.weaponWind(bus,delay,.055,3400+i*430,5900,.119,i%2?-.38:.38);
    }
  }

  /** Clear, distinct harmonic chord cue for each of the 4 Five-Element Reactions. */
  public playElementReaction(kind: ElementReactionKind): void {
    const slot = this.claimVoice(`reaction:${kind}`, 120, 2, 0.7);
    if (!slot || !this.ctx) return;
    const t = this.ctx.currentTime;

    switch (kind) {
      case 'electro_charge': {
        this.weaponWind(slot.bus,0,.046,760,5300,.17,-.36);
        this.weaponWind(slot.bus,.044,.068,4900,1400,.14,.36);
        // 感电：清脆高频水雷三和弦 + 极轻电弧泛音
        this.playBianzhongBell(PENTATONIC_HZ[6], 0.36, 0.18, 0, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[8], 0.42, 0.18, 0.045, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[4] * 2, 0.45, 0.14, 0.09, slot.bus);
        break;
      }
      case 'melt_armor': {
        // 熔甲：金火锻鸣共震
        this.playBianzhongBell(PENTATONIC_HZ[2], 0.48, 0.21, 0, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[5], 0.54, 0.18, 0.06, slot.bus);
        // Gentle filtered steam quench
        const steam = this.ctx.createBufferSource();
        steam.buffer = this.getNoiseBuffer();
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3400, t);
        bp.Q.setValueAtTime(2.0, t);
        const sg = this.ctx.createGain();
        sg.gain.setValueAtTime(0.001, t);
        sg.gain.linearRampToValueAtTime(0.07, t + 0.02);
        sg.gain.exponentialRampToValueAtTime(0.0006, t + 0.22);
        steam.connect(bp);
        bp.connect(sg);
        sg.connect(slot.bus);
        steam.start(t);
        steam.stop(t + 0.24);
        break;
      }
      case 'verdant_bloom': {
        // 蔓生绽放：温润古筝玉露琶音
        this.playPluckedGuzheng(PENTATONIC_HZ[5], 0.42, 0.17, slot.bus, 1.1, 0);
        this.playPluckedGuzheng(PENTATONIC_HZ[7], 0.46, 0.18, slot.bus, 1.15, 0.055);
        this.playPluckedGuzheng(PENTATONIC_HZ[8], 0.52, 0.17, slot.bus, 1.2, 0.11);
        this.playPluckedGuzheng(PENTATONIC_HZ[5] * 2, 0.56, 0.14, slot.bus, 1.15, 0.165);
        break;
      }
      case 'earth_shatter': {
        this.weaponWind(slot.bus,0,.183,712,104,.19);
        // 震岳碎岩：沉厚磐石五度震响
        this.playWarDrumInto(0.32, 0, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[0], 0.52, 0.22, 0.03, slot.bus);
        this.playBianzhongBell(PENTATONIC_HZ[3], 0.56, 0.19, 0.08, slot.bus);
        break;
      }
    }
  }

  // ============================================================================
  // REDESIGNED MULTI-STAGE NARRATIVE SKILL SFX
  // ============================================================================

  private resolveVfxProfile(vfx: SignatureVfxId): VfxSonicProfile {
    switch (vfx) {
      case 'nuwa_stones':
      case 'baize_insight':
      case 'guanyin_dew':
      case 'taiji_ink':
        return { sample: 'skill_heal', family: 'jade', useDrumOnSpotlight: false, tailNotes: [5, 7, 8] };

      case 'pangu_axe':
      case 'xingtian_cleave':
      case 'wukong_cudgel':
      case 'boss_cleave':
        return { sample: 'hit_heavy', family: 'bronze', useDrumOnSpotlight: true, tailNotes: [0, 3, 5] };

      case 'bajie_taunt':
      case 'wujing_sand':
      case 'golden_bell':
        return { sample: 'skill_shield', family: 'bronze', useDrumOnSpotlight: true, tailNotes: [0, 3, 7] };

      case 'boss_tidal':
      case 'yunxiao_dipper':
      case 'jade_wind':
      case 'zhenyuan_sleeve':
        return { sample: 'skill_water', family: 'water', useDrumOnSpotlight: false, tailNotes: [3, 5, 6] };

      case 'leizhenzi_storm':
      case 'boss_thunder_array':
      case 'yangjian_eye':
      case 'thunder_judgment':
        return { sample: 'skill_thunder', family: 'thunder', useDrumOnSpotlight: true, tailNotes: [4, 6, 8] };

      case 'nezha_silk':
      case 'nezha_windfire':
      case 'crimson_fire':
      case 'houyi_arrows':
        return { sample: 'skill_fire', family: 'fire', useDrumOnSpotlight: true, tailNotes: [2, 5, 8] };

      case 'tongtian_swords':
      case 'ziya_whip':
      case 'yangjian_hound':
      case 'luya_dart':
        return { sample: 'skill_blade', family: 'blade', useDrumOnSpotlight: true, tailNotes: [5, 6, 8] };

      case 'yuanshi_banner':
      case 'zhao_pearls':
      case 'fuxi_bagua':
      case 'boss_pagoda':
      case 'treasure_manifest':
      case 'array_deploy':
      case 'guardian_flip':
        return { sample: 'skill_cosmic', family: 'celestial', useDrumOnSpotlight: true, tailNotes: [3, 5, 8] };

      case 'boss_chaos_lotus':
      case 'shiji_petrify':
        return { sample: 'skill_void', family: 'void', useDrumOnSpotlight: true, tailNotes: [0, 2, 4] };

      case 'basic_slash':
        return { sample: 'atk_swing', family: 'blade', useDrumOnSpotlight: false, tailNotes: [3, 5, 6] };

      case 'basic_spell':
        return { sample: 'ui_swoosh', family: 'water', useDrumOnSpotlight: false, tailNotes: [3, 5, 6] };
    }
  }

  /**
   * Thematic skill SFX with clean separation between short, restrained basic actions (<0.28s)
   * and refined 4-stage narrative choreography for Ultimates, Exclusives, and Treasures:
   *   1. Clear 0.16s harmonic + breath inhale charge (蓄力吸气)
   *   2. Deliberate 55ms breath gap (短暂留白)
   *   3. Sculpted solid low-end impact punch + filtered thematic hit (扎实低频重击)
   *   4. Characteristic instrument / spirit-artifact tail (特色乐器/法器余韵)
   *
   * Accepts both the new `SkillSfxTier` and legacy `boolean` (`isUltimate`) for full compatibility.
   */
  public playSkillSfx(
    vfx: SignatureVfxId,
    tierOrUltimate: boolean | SkillSfxTier = 'basic',
  ): void {
    const tier: SkillSfxTier =
      typeof tierOrUltimate === 'boolean'
        ? tierOrUltimate
          ? 'ultimate'
          : 'basic'
        : tierOrUltimate;

    const profile = this.resolveVfxProfile(vfx);

    // 1. Basic tier: crisp, strictly short (<0.28s), low-fatigue, never fights BGM
    if (tier === 'basic') {
      const slot = this.claimVoice(`skill_basic:${profile.family}`, 78, 1, 0.26);
      if (!slot || !this.ctx) return;

      const microPitch = 0.98 + Math.random() * 0.09;
      const sampleBuf = this.buffers.get(profile.sample);
      if (sampleBuf) {
        // Hard-sculpted 0.24s tail + 4.8kHz lowpass keeps regular turns snappy and clean
        this.playSampleInto(sampleBuf, slot.bus, 0.46, microPitch, 0, 4800, 0.24);
      } else {
        const note = PENTATONIC_HZ[profile.tailNotes[0]] * microPitch;
        this.playPluckedGuzheng(note, 0.19, 0.15, slot.bus, 0.92, 0);
      }
      return;
    }

    // 2. Spotlight tiers (ultimate / exclusive / treasure):
    //    4-stage choreography (0.16s Charge Inhale -> 55ms Breath Gap -> Solid Low Impact -> Signature Tail)
    const slot = this.claimVoice(`skill_spotlight:${tier}`, 140, 3, 1.58);
    if (!slot || !this.ctx) return;

    const [n0] = profile.tailNotes;
    const chargeFreq = PENTATONIC_HZ[n0] * (tier === 'treasure' ? 0.75 : 1.0);

    // Stage 1 (0.00s - 0.16s): Clear 0.16s qi-gathering harmonic + silky breath inhale (蓄力吸气)
    this.playChargeSwellInto(chargeFreq, 0.16, tier === 'ultimate' ? 0.13 : 0.165, slot.bus);

    // Stage 2 (0.16s - 0.215s): Deliberate 55ms breath gap (短暂留白) for huge contrast!
    const impactAt = 0.215;

    // Stage 3 (0.215s): Solid low-frequency punch + cleanly filtered thematic impact (扎实低频重击)
    this.playSolidImpactThumpInto(
      tier === 'ultimate' ? 0.24 : 0.31,
      impactAt,
      profile.family === 'void' || profile.family === 'bronze' ? 98 : 114,
      slot.bus,
    );

    const sampleBuf = this.buffers.get(profile.sample);
    const sampleVol = tier === 'treasure' ? 0.58 : tier === 'exclusive' ? 0.56 : 0.52;
    const samplePitch = tier === 'treasure' ? 0.92 : tier === 'exclusive' ? 0.98 : 0.96;
    if (sampleBuf) {
      // 5.6kHz warm lowpass preserves impact snap without ever competing with 8-bit BGM treble
      this.playSampleInto(sampleBuf, slot.bus, sampleVol, samplePitch, impactAt, 5600, 1.21);
    }

    if (profile.useDrumOnSpotlight) {
      this.playWarDrumInto(tier === 'ultimate' ? 0.28 : 0.35, impactAt, slot.bus);
    }

    // Stage 4 (0.265s - 0.96s): Family-characteristic instrument / artifact tail (特色乐器/法器余韵)
    this.playFamilyTailInto(profile, tier, impactAt + 0.05, slot.bus);
  }

  // Fired by the pose clock. Scheduling impact from charge drifts on hitstop,
  // a mid-cast speed change or a skipped portrait.
  public playBattleCue(
    cue: 'charge' | 'swing' | 'impact', vfx: SignatureVfxId, tier: Exclude<SkillSfxTier, 'treasure'>,
    index = 0, last = true, sequence?: 'cleave' | 'bolt',
  ): void {
    const basic = tier === 'basic';
    const profile = this.resolveVfxProfile(vfx);
    const dense = this.settings.battleSpeed === 3;
    if (cue === 'charge' && basic && dense) return;
    const cudgel = !basic && vfx === 'wukong_cudgel';
    const axe = !basic && vfx === 'pangu_axe';
    const fan = vfx === 'jade_wind';
    const spear = tier === 'exclusive' && vfx === 'nezha_windfire';
    const silk = tier === 'ultimate' && vfx === 'nezha_silk';
    const volley = tier === 'ultimate' && vfx === 'houyi_arrows';
    const hound = tier === 'exclusive' && vfx === 'yangjian_hound';
    const eye = tier === 'ultimate' && vfx === 'yangjian_eye';
    const early = (cudgel || spear || silk || volley || hound || !!sequence) && cue === 'impact' && !last && !(axe && !index);
    const quickStroke = (spear || silk || volley || hound) && cue === 'swing' && index>0;
    const voice = this.claimVoice(`pose:${cue}:${profile.family}${sequence && last ? ':resolve' : ''}`, dense ? 100 : 54,
      basic ? 1 : cue === 'impact' && !early ? 3 : 2,
      basic ? .29 : early || quickStroke ? .32 : cue === 'impact' ? 1.06 : axe || silk ? .69 : .48);
    if (!voice) return;
    const { bus } = voice;
    if(this.legends && !basic && !dense)bus.gain.value=cue==='charge'?.35:cue==='impact'?.63:.81;
    const [root, third] = profile.tailNotes;
    const note = PENTATONIC_HZ[root];
    const soft = profile.family === 'jade' || profile.family === 'water';
    const heavy = profile.family === 'bronze' || profile.family === 'void';
    if (cue === 'charge') {
      if (basic) this.playPluckedGuzheng(note * 0.5, 0.13, 0.054, bus, 0.84, 0);
      else {
        const rise=dense?.11:.32/this.settings.battleSpeed;
        if (!this.legends) this.playChargeSwellInto(note*(heavy?.5:.75),rise,dense?.065:.115,bus);
        if(!dense){
          // A pair of approaching resonances, kept out of the contact transient.
          this.weaponWind(bus,0,rise,heavy?176:341,soft?1420:2760,.112,-.29);
          this.weaponWind(bus,rise*.31,rise*.69,soft?1630:3190,heavy?431:1160,.091,.29);
        }
        this.playBianzhongBell(PENTATONIC_HZ[third], 0.46, 0.094, 0, bus);
      }
    } else if (cue === 'swing') {
      const blade = heavy || profile.family === 'blade';
      const air = this.buffers.get('ui_swoosh');
      const speed=this.settings.battleSpeed;
      if (axe) {
        const flight=(tier==='ultimate'?.714:.528)/speed;
        this.weaponWind(bus,0,flight*.91,235,1550,.26,-.45);
        this.weaponWind(bus,flight*.41,flight*.55,3250,100,.42,.28);
      } else if (fan) {
        const travel=(basic?.27:.46)/speed;
        this.weaponWind(bus,0,travel,420,4190,.22,-.54);
        this.weaponWind(bus,.25*travel,.74*travel,2710,231,.27,.43);
      } else if (basic && blade) {
        // Keep the breath and vocal exertion out of the recurring weapon pass.
        const pitch=1.1+Math.random()*.18;
        this.weaponWind(bus,.003,.179/speed,350,2060*pitch,.19,.21);
        this.weaponWind(bus,.05/speed,.224/speed,2250*pitch,270,.23,-.21);
      } else if (cudgel) {
        // The return stroke is shorter than the opening sweep or final
        // downswing. Only the moving air is timed here, never the hit.
        const reverse=index>0 && !last;
        const lead=(!index ? .135 : reverse ? .012 : .081)/speed;
        const width=(reverse ? .22 : .29)/speed;
        if(air) this.playSampleInto(air,bus,last ? .37 : .29,reverse ? 1.27 : last ? .72 : .87,lead,4400,width,speed>1 ? .075 : 0);
        this.weaponWind(bus,lead,width,reverse?260:1980,reverse?2820:last?156:320,last ? .22 : .148);
      } else if (spear) {
        // The crossed spear points trade sides on each thrust. Leave the
        // last fraction of every stroke quiet before the contact transient.
        const duration=(!index ? .44 : last ? .295 : index%2 ? .19 : .25)/speed;
        const side=index%2 ? -.27 : .27;
        this.weaponWind(bus,duration*.09,duration*.71,720,3710,.275,side);
        this.weaponWind(bus,duration*.255,duration*.62,3970,1280,.19,-side);
      } else if (silk) {
        const duration=(index ? .403 : .615)/speed;
        const side=index?-.46:.46;
        this.weaponWind(bus,0,duration*.65,index?2110:420,index?280:2350,.29,side);
        this.weaponWind(bus,duration*.46,duration*.49,3180,620,.23,-side);
        this.playPluckedGuzheng(PENTATONIC_HZ[index?2:5],duration*.63,.14,bus,.88,0);
      } else if (volley) {
        // One release. A front target can fall before the third hit, so a
        // change of victim never restarts the bow or extends the fly-by.
        if (!index) {
          this.bowString(bus,speed);
          this.weaponWind(bus,.054/speed,.304/speed,3530,425,.26,.37);
        } else {
          const side=index%2 ? -.43 : .43;
          this.weaponWind(bus,.003,.147/speed,3680+index*86,734,.28,side);
          this.weaponWind(bus,.018/speed,.103/speed,1190,2820,.13,side);
        }
      } else if (hound) {
        // A launch cry, then a low second rush. The second part is scheduled
        // only if the hound has a living target for another contact.
        if (!index) {
          if(!this.legends)this.houndCry(bus,speed);
          this.weaponWind(bus,.078/speed,.301/speed,835,214,.31,-.29);
        } else {
          this.weaponWind(bus,0,.145/speed,1290,241,.38,.31);
        }
      } else if (eye) {
        // Three brief arcs converge before the beam. The thunder sample is
        // reserved for the impact, including after a live change of speed.
        this.weaponWind(bus,.017/speed,.315/speed,780,3240,.238,.17);
        for (let n=0;n<3;n++) {
          this.weaponWind(bus,(.075+n*.082)/speed,.041/speed,4170,737,.23,n%2 ? -.31 : .29);
        }
        this.playJadeQingInto(1384,.261/speed,.056,.038/speed,bus,3200);
      } else if (air) {
        this.playSampleInto(air,bus,blade ? (basic ? .20 : .34) : (basic ? .39 : .52),
          heavy ? .86 : soft ? 1.23 : 1,0,4600,(basic ? .281 : .31)/speed,blade ? (speed>1 ? .073 : .018) : .094);
      }
      if (soft) this.playJadeQingInto(note, 0.23, 0.09, 0, bus);
    } else {
      const hit = this.legends && (profile.sample==='skill_heal' || profile.sample==='skill_shield')
        ? undefined : this.buffers.get(profile.sample);
      if (axe) {
        if (!index) {
          // The bronze edge and drum coincide with the only axe contact.
          if (hit) this.playSampleInto(hit,bus,.45,.83,0,4600,.33,.029);
          this.playSolidImpactThumpInto(.43,0,108,bus);
          this.playWarDrumInto(.4,.019,bus);
          this.playBianzhongBell(155.56,.71,.156,.041,bus);
          const speed=this.settings.battleSpeed;
          this.playTimbre(bus,'crush',.324,.83,.61/speed,{accent:true,lead:.089/speed});
          this.playTimbre(bus,'ice',.12,.75,.57/speed,{accent:true,lead:.223/speed});
        } else {
          // The fissure propagates sideways. Only shale and falling grit.
          this.weaponWind(bus,0,.136,1280+index*210,152,.22,index%2?.39:-.39);
          if(!this.legends || last)this.playSolidImpactThumpInto(last?.18:.095,0,74,bus);
        }
        return;
      }
      if (fan) {
        this.playTimbre(bus,'snap',basic?.16:.26,basic?1.23:.88,.18,{accent:true});
        this.weaponWind(bus,0,basic?.17:.38,3400,240,basic?.19:.38,-.44);
        return;
      }
      if (profile.sample==='skill_water') {
        if(hit)this.playSampleInto(hit,bus,basic?.18:.33,1.01,0,4900,basic?.23:.59,.19);
        this.playJadeQingInto(basic?880:587.33,basic?.19:.35,basic?.07:.142,.006,bus,3400);
        return;
      }
      if (sequence === 'cleave') {
        const edge = this.buffers.get('skill_blade');
        const weight = last ? 1 : index ? .48 : .69;
        const duration = last ? .41 : .135 / this.settings.battleSpeed;
        if (edge) this.playSampleInto(edge,bus,(this.legends?.19:.44)*weight,last ? .74 : 1.16-index*.046,0,4400,duration);
        this.playSolidImpactThumpInto(.31*weight,0,last ? 86 : 158-index*7,bus);
        this.playJadeQingInto(last ? 324 : 531+index*57,duration,.096*weight,.009,bus,3100);
        if (last) {
          this.playWarDrumInto(.31,.016,bus);
          this.playBianzhongBell(192,.59,.14,.046,bus);
        }
        return;
      }
      if (sequence === 'bolt') {
        if (!index) {
          this.playSolidImpactThumpInto(.21,0,68,bus);
          this.playJadeQingInto(528,.32,.084,.012,bus,3200);
        }
        const pitch = [1056,1320,1584,2112,2376,2640][index%6];
        this.weaponWind(bus,0,.073/this.settings.battleSpeed,pitch,4900,.24,index%2 ? -.23 : .23);
        this.playJadeQingInto(pitch,.083,.062,.007,bus,4700);
        if (last) {
          const thunder = this.buffers.get('skill_thunder');
          if (thunder) this.playSampleInto(thunder,bus,.39,.92,0,5200,.54);
          this.playSolidImpactThumpInto(.28,.012,82,bus);
          this.playJadeQingInto(792,.41,.072,.056,bus,3400);
        }
        return;
      }
      if (hound) {
        if (hit) this.playSampleInto(hit,bus,last ? .29 : .16,last ? .84 : 1.23,0,3700,last ? .34 : .108);
        this.playSolidImpactThumpInto(last ? .32 : .145,0,last ? 93 : 138,bus);
        this.weaponWind(bus,.008,last ? .144 : .068,1475,245,last ? .29 : .175);
        if (last) this.playJadeQingInto(648,.335,.088,.034,bus,2630);
        return;
      }
      if (volley) {
        // A dry point entering armor, a short metallic ring and the shaft
        // stopping. Keep the low body of the hit for the final arrow.
        this.weaponWind(bus,0,.028,4960,937,.36);
        this.playJadeQingInto(740+(index%3)*78,last ? .275 : .098,last ? .116 : .079,.005,bus,3650);
        this.playSolidImpactThumpInto(last ? .31 : .129,.014,last ? 100 : 166-(index%3)*12,bus);
        if (last && hit) this.playSampleInto(hit,bus,.24,.83,0,3600,.46);
        return;
      }
      if (early && spear) {
        const edge=this.buffers.get('skill_blade');
        if (edge) this.playSampleInto(edge,bus,.18,index%2 ? 1.22 : 1.06,0,4600,.113);
        this.playSolidImpactThumpInto(.101,0,index%2 ? 137 : 112,bus);
        return;
      }
      if (silk) {
        if (hit && last) this.playSampleInto(hit,bus,.23,.91,0,3600,.46,.095);
        this.weaponWind(bus,0,.063,4630,695,.34,index?-.24:.24);
        if (last) {
          this.weaponWind(bus,0,.175,1740,182,.178);
          this.playSolidImpactThumpInto(.29,.028,91,bus);
          this.playJadeQingInto(PENTATONIC_HZ[3],.43,.11,.071,bus,2800);
        }
        return;
      }
      if (early) {
        // Hard ferrule, hollow shaft, then the full drum on the finishing blow.
        if (hit) this.playSampleInto(hit,bus,index ? .29 : .34,index ? 1.23 : 1.04,0,5100,.238);
        this.playSolidImpactThumpInto(index ? .18 : .22,0,index ? 132 : 108,bus);
        this.playJadeQingInto(PENTATONIC_HZ[index ? 5 : 3],.17,.058,.012,bus,3300);
        return;
      }
      if (hit && profile.sample !== 'atk_swing' && profile.sample !== 'ui_swoosh') {
        const offset=profile.sample==='skill_thunder'?.15:profile.sample==='skill_cosmic'?.155:0;
        const gain=profile.sample==='skill_void'?.59:profile.sample==='skill_blade'?.74:1;
        this.playSampleInto(hit, bus, gain*(basic ? .23 : dense ? .32 : .44), heavy ? .88 : 1.01, 0, 5300,
          basic ? .23 : dense ? .38 : .73,offset);
      }
      if(!dense && (heavy || profile.family==='blade')){
        const root=heavy?332:821;
        this.playJadeQingInto(root,basic?.11:.27,basic?.048:.075,.006,bus,3100);
        if(!basic)this.playJadeQingInto(root*2.72,.147,.046,.017,bus,4000);
      }
      if (!soft) this.playSolidImpactThumpInto(basic ? 0.105 : heavy ? 0.32 : 0.23, 0, heavy ? 90 : 120, bus);
      if (!basic) {
        if (profile.useDrumOnSpotlight && !dense) this.playWarDrumInto(heavy ? 0.30 : 0.20, 0, bus);
        if (!dense) this.playFamilyTailInto(profile, tier, 0.054, bus);
      }
    }
  }

  /** A short descending bark made from a pulsed glottal source and two
   * moving vocal resonances. No recording, stream or external sample. */
  private houndCry(bus:GainNode,speed:number) {
    const ctx=this.ctx;
    if (!ctx) return;
    const start=ctx.currentTime+.015/speed, length=.287/speed, end=start+length;
    const voice=ctx.createOscillator();
    voice.type='sawtooth';
    voice.frequency.setValueAtTime(83,start);
    voice.frequency.exponentialRampToValueAtTime(164,start+length*.155);
    voice.frequency.exponentialRampToValueAtTime(69,end);
    const growl=ctx.createOscillator(), depth=ctx.createGain();
    growl.type='triangle';
    growl.frequency.setValueAtTime(41,start);
    growl.frequency.exponentialRampToValueAtTime(24,end);
    depth.gain.value=23;
    growl.connect(depth).connect(voice.frequency);
    for (const [from,peak,to,volume] of [[335,688,232,.46],[1795,1410,818,.29]]) {
      const band=ctx.createBiquadFilter(), level=ctx.createGain();
      band.type='bandpass';
      band.Q.value=2.34;
      band.frequency.setValueAtTime(from,start);
      band.frequency.exponentialRampToValueAtTime(peak,start+length*.22);
      band.frequency.exponentialRampToValueAtTime(to,end);
      level.gain.setValueAtTime(.0006,start);
      level.gain.linearRampToValueAtTime(volume,start+length*.086);
      level.gain.linearRampToValueAtTime(volume*.66,start+length*.43);
      level.gain.exponentialRampToValueAtTime(.0006,end);
      voice.connect(band).connect(level).connect(bus);
    }
    voice.start(start);
    growl.start(start);
    voice.stop(end+.006);
    growl.stop(end+.006);
  }

  private bowString(bus:GainNode,speed:number) {
    const ctx=this.ctx;
    if (!ctx) return;
    const start=ctx.currentTime;
    // Pitch relaxes almost immediately as the arrow clears the string.
    for(const [ratio,volume,length] of [[1,.23,.245],[2.018,.103,.129],[4.16,.051,.075]]) {
      const cord=ctx.createOscillator();
      const gain=ctx.createGain();
      const end=start+length/speed;
      cord.frequency.setValueAtTime(357*ratio,start);
      cord.frequency.exponentialRampToValueAtTime(232*ratio,start+.029/speed);
      cord.frequency.exponentialRampToValueAtTime(215*ratio,end);
      gain.gain.setValueAtTime(.0006,start);
      gain.gain.linearRampToValueAtTime(volume,start+.003);
      gain.gain.exponentialRampToValueAtTime(.0006,end);
      cord.connect(gain).connect(bus);
      cord.start(start);
      cord.stop(end+.006);
    }
  }

  private weaponWind(bus:GainNode,lead:number,width:number,fromHz:number,toHz:number,gain:number,pan=0) {
    const ctx=this.ctx;
    if (!ctx) return;
    const start=ctx.currentTime+lead;
    const wind=ctx.createBufferSource();
    wind.buffer=this.getNoiseBuffer();
    wind.loop=true;
    const band=ctx.createBiquadFilter();
    band.type='bandpass';
    band.Q.value=.86;
    band.frequency.setValueAtTime(fromHz,start);
    band.frequency.exponentialRampToValueAtTime(toHz,start+width);
    const amplitude=ctx.createGain();
    amplitude.gain.setValueAtTime(.0006,start);
    amplitude.gain.linearRampToValueAtTime(gain,start+width*.67);
    amplitude.gain.exponentialRampToValueAtTime(.0006,start+width);
    wind.connect(band).connect(amplitude);
    if (pan && typeof ctx.createStereoPanner==='function') {
      const stereo=ctx.createStereoPanner();
      stereo.pan.setValueAtTime(pan,start);
      stereo.pan.linearRampToValueAtTime(-pan,start+width);
      amplitude.connect(stereo).connect(bus);
    } else amplitude.connect(bus);
    wind.start(start);
    wind.stop(start+width+.009);
  }

  /** Ascension runs on the gallery clock, independent of battle speed.
   * A single bell, two paired answers or three ascending triplets reach
   * the jade strike together as the offering closes at 920 ms. */
  public playOffering(cost:number):void {
    const voice=this.claimVoice('offering',120,3,.94,true);
    if(!voice)return;
    const {bus}=voice;
    const steps=cost===9?9:cost===4?4:1;
    this.weaponWind(bus,0,.45,281,1813,.109);
    this.playBianzhongBell(PENTATONIC_HZ[0]*.5,.79,.165,0,bus);
    for(let i=0;i<steps;i++){
      const delay=steps===1?.14:i*.406/(steps-1);
      const pitch=PENTATONIC_HZ[steps===1?5:Math.round(i*8/(steps-1))];
      const gain=steps===9?(i%3===0?.107:.054):steps===4?.103:.155;
      this.playJadeQingInto(pitch,.33,gain,delay,bus,3400);
    }
  }

  public playGrowth(major: boolean): void {
    const voice = this.claimVoice('growth', 85, major ? 3 : 2, major ? 1.25 : 0.5, true);
    if (!voice) return;
    const { bus } = voice;
    this.playPluckedGuzheng(PENTATONIC_HZ[4], 0.38, 0.16, bus, 1.1, 0);
    this.playJadeQingInto(PENTATONIC_HZ[6], 0.37, 0.12, 0.075, bus);
    if (major) {
      this.duckBgm(0.94, 0.53);
      this.playWarDrumInto(0.28, 0.15, bus);
      this.playBianzhongBell(PENTATONIC_HZ[3], 0.92, 0.18, 0.17, bus);
      this.playJadeQingInto(PENTATONIC_HZ[8], 0.72, 0.13, 0.26, bus);
      this.playMeritHaloInto(0.32, bus);
    }
  }

  /** Call once when the power counter starts. The jade strike coincides with
   * the displayed total, independently of any growth sound at the purchase. */
  public playPower(up: boolean, major: boolean, milestone: boolean): void {
    const landing = major ? 0.810 : 0.450;
    const voice = this.claimVoice('power', 0, major || milestone ? 3 : 2, landing + 0.52, true);
    if (!voice) return;
    const { bus } = voice;
    if (!up) {
      this.playPluckedGuzheng(PENTATONIC_HZ[2], 0.12, 0.049, bus, 0.78, landing - 0.095);
      this.playJadeQingInto(PENTATONIC_HZ[0], 0.305, 0.086, landing, bus, 1900);
      return;
    }
    this.playPluckedGuzheng(PENTATONIC_HZ[major ? 5 : 4], 0.16, 0.062, bus, 1.08, landing - 0.115);
    this.playJadeQingInto(PENTATONIC_HZ[major ? 8 : 7], major ? 0.46 : 0.35, major ? 0.118 : 0.099, landing, bus);
    if (major) this.playJadeQingInto(PENTATONIC_HZ[3], 0.32, 0.048, landing, bus);
    if (milestone) this.playJadeQingInto(PENTATONIC_HZ[0] * 4, 0.23, 0.065, landing + 0.117, bus);
  }

  public playOutcome(victory:boolean):void {
    const voice=this.claimVoice('outcome',350,3,1.95);
    if (!voice) return;
    const { bus }=voice;
    this.duckBgm(1.64,.4);
    this.playWarDrumInto(.24,0,bus);
    const notes=victory?[0,2,4,5,8]:[4,2,0];
    notes.forEach((v,i)=>this.playPluckedGuzheng(PENTATONIC_HZ[v],.72,.155,bus,1.06,.07+i*(victory?.118:.24)));
    this.playBianzhongBell(PENTATONIC_HZ[victory?5:0],1.18,.14,.56,bus);
    if(victory) this.playJadeQingInto(PENTATONIC_HZ[7],.7,.1,.71,bus);
  }

  /** Semantic alias for `playSkillSfx` exposing the refined 4-stage narrative cue directly. */
  public playSkillCue(
    vfx: SignatureVfxId,
    tierOrUltimate: boolean | SkillSfxTier = 'basic',
  ): void {
    this.playSkillSfx(vfx, tierOrUltimate);
  }

  // ============================================================================
  // PACK RIP, REVEAL CHARGE & LEGACY COMPATIBLE HELPERS
  // ============================================================================

  /** Crisp metallic foil-tear tick + rising pentatonic micro-chime scaled by drag progress. */
  public playRipScratch(progress: number): void {
    if (this.settings.muted || !this.ctx || !this.sfxGain) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    const now = performance.now();
    if (now - this.lastRipMs < 58) return;
    this.lastRipMs = now;

    const slot = this.claimVoice('rip_scratch', 55, 1, 0.09);
    if (!slot || !this.ctx) return;

    const p = Math.max(0, Math.min(1, progress));
    const t = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200 + p * 2600, t);
    bp.Q.setValueAtTime(3.2, t);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(0.085 + p * 0.075, t + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.038);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(slot.bus);
    noise.start(t);
    noise.stop(t + 0.045);

    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.floor(p * (PENTATONIC_HZ.length - 1)));
    const osc = this.ctx.createOscillator();
    const cg = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(PENTATONIC_HZ[idx] * 2.0, t);
    cg.gain.setValueAtTime(0.0008, t);
    cg.gain.linearRampToValueAtTime(0.03 + p * 0.045, t + 0.005);
    cg.gain.exponentialRampToValueAtTime(0.0006, t + 0.06);
    osc.connect(cg);
    cg.connect(slot.bus);
    osc.start(t);
    osc.stop(t + 0.068);
  }

  /** Synthesizes a shimmering Chinese Guzheng note for pack charge & UI feedback. */
  public playGuzhengNote(freq: number, dur = 0.65, vol = 0.25): void {
    const slot = this.claimVoice('guzheng_note', 45, 1, dur);
    if (!slot) return;
    this.playPluckedGuzheng(freq, dur, vol, slot.bus, 1.1, 0);
  }

  /** Rising pentatonic charge chime during mythic card/treasure reveal. */
  public playRevealChargeStep(step: number, rarity: number): void {
    const idx = Math.min(PENTATONIC_HZ.length - 1, step + Math.min(3, rarity));
    const slot = this.claimVoice(`reveal_step:${step}`, 40, 2, 0.55);
    if (!slot) return;
    this.playPluckedGuzheng(PENTATONIC_HZ[idx], 0.48, 0.19 + step * 0.038, slot.bus, 1.15, 0);
  }

  /** Deep Chinese bronze war-drum thud for battle start and dramatic emphasis. */
  public playWarDrum(vol = 0.42): void {
    const slot = this.claimVoice('war_drum', 140, 2, 0.45);
    if (!slot) return;
    this.playWarDrumInto(vol, 0, slot.bus);
  }

  // ============================================================================
  // CLEAN CHINESE ACOUSTIC SYNTHESIS PRIMITIVES
  // ============================================================================

  private getNoiseBuffer(): AudioBuffer {
    if (this.noiseBuf || !this.ctx) return this.noiseBuf!;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * 0.25));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - (i / len) * 0.6);
    }
    this.noiseBuf = buf;
    return buf;
  }

  private playChargeSwellInto(freq: number, dur: number, vol: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.75, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
    osc2.frequency.setValueAtTime(freq * 1.125, t);
    osc2.frequency.exponentialRampToValueAtTime(freq * 2.25, t + dur);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, t);
    lp.frequency.exponentialRampToValueAtTime(2600, t + dur);

    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.84);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);

    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(dest);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.012);
    osc2.stop(t + dur + 0.012);

    // Subtle reverse-breath air intake (蓄力吸气) cutting cleanly into the breath gap!
    const breath = this.ctx.createBufferSource();
    breath.buffer = this.getNoiseBuffer();
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, t);
    bp.frequency.exponentialRampToValueAtTime(2150, t + dur * 0.92);
    bp.Q.setValueAtTime(2.6, t);
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.0005, t);
    bg.gain.linearRampToValueAtTime(Math.min(0.068, vol * 0.42), t + dur * 0.86);
    bg.gain.exponentialRampToValueAtTime(0.0004, t + dur);
    breath.connect(bp);
    bp.connect(bg);
    bg.connect(dest);
    breath.start(t);
    breath.stop(t + dur + 0.01);
  }

  /** Sculpted tight low-end impact body punch (扎实低频重击 — weight without muddy sub-bleed). */
  private playSolidImpactThumpInto(
    vol: number,
    startOffsetSec: number,
    startHz: number,
    dest: AudioNode,
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + Math.max(0, startOffsetSec);
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(215, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.002, vol), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.24);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  /** Characteristic instrument/artifact tail per harmonic family & spotlight tier (特色乐器/法器余韵). */
  private playFamilyTailInto(
    profile: VfxSonicProfile,
    tier: Exclude<SkillSfxTier, 'basic'>,
    startOffsetSec: number,
    dest: AudioNode,
  ): void {
    const [n0, n1, n2] = profile.tailNotes;

    if (tier === 'treasure') {
      // Ceremonial 3-note spirit-artifact bell + silk guzheng halo
      this.playBianzhongBell(PENTATONIC_HZ[n0], 0.84, 0.19, startOffsetSec, dest);
      this.playJadeQingInto(PENTATONIC_HZ[n1], 0.78, 0.16, startOffsetSec + 0.085, dest, 3900);
      this.playPluckedGuzheng(PENTATONIC_HZ[n2], 0.88, 0.18, dest, 1.16, startOffsetSec + 0.175);
      return;
    }

    switch (profile.family) {
      case 'jade':
      case 'water': {
        // Silky Guzheng + crystalline jade-droplet ripple
        this.playPluckedGuzheng(PENTATONIC_HZ[n1], 0.62, 0.175, dest, 1.08, startOffsetSec);
        if (tier === 'exclusive') {
          this.playJadeQingInto(PENTATONIC_HZ[n2], 0.68, 0.14, startOffsetSec + 0.09, dest, 3800);
        }
        break;
      }
      case 'blade': {
        // Pure resonant Damascus sword-singing harmonic (剑鸣清越, warm-capped <= 4300Hz)
        this.playJadeQingInto(PENTATONIC_HZ[n1], 0.52, 0.145, startOffsetSec, dest, 4200);
        if (tier === 'exclusive') {
          this.playJadeQingInto(PENTATONIC_HZ[n2], 0.64, 0.135, startOffsetSec + 0.075, dest, 4300);
        }
        break;
      }
      case 'thunder': {
        // Crisp resonant Thunder-Ministry jade-bronze fifth
        this.playJadeQingInto(PENTATONIC_HZ[n1], 0.56, 0.15, startOffsetSec, dest, 4100);
        if (tier === 'exclusive') {
          this.playBianzhongBell(PENTATONIC_HZ[n2], 0.66, 0.16, startOffsetSec + 0.08, dest);
        }
        break;
      }
      case 'fire': {
        // Warm ascending flame-bronze gong & bright silk pluck
        this.playBianzhongBell(PENTATONIC_HZ[n1], 0.62, 0.17, startOffsetSec, dest);
        if (tier === 'exclusive') {
          this.playPluckedGuzheng(PENTATONIC_HZ[n2], 0.72, 0.18, dest, 1.2, startOffsetSec + 0.085);
        }
        break;
      }
      case 'void': {
        // Deep abyssal shadowed bronze resonance
        this.playBianzhongBell(PENTATONIC_HZ[n0], 0.74, 0.175, startOffsetSec, dest);
        if (tier === 'exclusive') {
          this.playJadeQingInto(PENTATONIC_HZ[n2], 0.68, 0.13, startOffsetSec + 0.095, dest, 3100);
        }
        break;
      }
      case 'bronze':
      case 'celestial': {
        // Regal temple Bianzhong chime + heroic Guzheng resonance on exclusive
        this.playBianzhongBell(PENTATONIC_HZ[n1], 0.68, 0.18, startOffsetSec, dest);
        if (tier === 'exclusive') {
          this.playPluckedGuzheng(PENTATONIC_HZ[n2], 0.76, 0.19, dest, 1.18, startOffsetSec + 0.09);
        }
        break;
      }
    }
  }

  /** Crystalline Chinese Jade-Qing (玉磬) stone-chime with pure ringing harmonics & warm lowpass cap. */
  private playJadeQingInto(
    freq: number,
    dur: number,
    vol: number,
    startOffsetSec: number,
    dest: AudioNode,
    maxCutoffHz = 4000,
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + Math.max(0, startOffsetSec);

    const f1 = this.ctx.createOscillator();
    const f2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    f1.type = 'sine';
    f2.type = 'sine';
    f1.frequency.setValueAtTime(freq, t);
    f2.frequency.setValueAtTime(freq * 2.49, t); // Pure resonant stone-jade overtone
    g2.gain.value = 0.18;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(maxCutoffHz, freq * 4.4), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(600, freq * 1.45), t + dur * 0.7);

    env.gain.setValueAtTime(0.0005, t);
    env.gain.linearRampToValueAtTime(Math.max(0.002, vol), t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0004, t + dur);

    f1.connect(lp);
    f2.connect(g2);
    g2.connect(lp);
    lp.connect(env);
    env.connect(dest);

    f1.start(t);
    f2.start(t);
    f1.stop(t + dur + 0.025);
    f2.stop(t + dur + 0.025);
  }

  /** Serene high-register celestial glint layered onto Merit treasures (功德清圣高音点缀). */
  private playMeritHaloInto(startOffsetSec: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + Math.max(0, startOffsetSec);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(4300, t);
    lp.connect(dest);

    const notes = [
      { f: 880.0, delay: 0.0, dur: 0.46, vol: 0.068 },   // A5 徵
      { f: 1174.66, delay: 0.085, dur: 0.56, vol: 0.06 }, // D6 清宫
    ];
    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, t + n.delay);
      g.gain.setValueAtTime(0.0004, t + n.delay);
      g.gain.linearRampToValueAtTime(n.vol, t + n.delay + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0004, t + n.delay + n.dur);
      osc.connect(g);
      g.connect(lp);
      osc.start(t + n.delay);
      osc.stop(t + n.delay + n.dur + 0.02);
    }
  }

  private playWarDrumInto(vol: number, startOffsetSec: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + Math.max(0, startOffsetSec);
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.26);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.002, vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.36);
    osc.connect(lp);
    lp.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.39);
  }

  /** Ancient Chinese Bianzhong (编钟) bronze chime: pure fundamental + subtle bell partials. */
  private playBianzhongBell(
    freq: number,
    dur: number,
    vol: number,
    startOffsetSec: number,
    dest: AudioNode,
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + Math.max(0, startOffsetSec);

    const f1 = this.ctx.createOscillator();
    const f2 = this.ctx.createOscillator();
    const f3 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    f1.type = 'sine';
    f2.type = 'sine';
    f3.type = 'triangle';
    f1.frequency.setValueAtTime(freq, t);
    f2.frequency.setValueAtTime(freq * 2.0, t);
    f3.frequency.setValueAtTime(freq * 2.756, t); // Classic bronze bell overtone

    g2.gain.value = 0.24;
    g3.gain.value = 0.1;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5200, freq * 5.2), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 1.55), t + dur * 0.72);

    env.gain.setValueAtTime(0.0008, t);
    env.gain.linearRampToValueAtTime(Math.max(0.002, vol), t + 0.007);
    env.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    f1.connect(lp);
    f2.connect(g2);
    g2.connect(lp);
    f3.connect(g3);
    g3.connect(lp);
    lp.connect(env);
    env.connect(dest);

    f1.start(t);
    f2.start(t);
    f3.start(t);
    const stopT = t + dur + 0.03;
    f1.stop(stopT);
    f2.stop(stopT);
    f3.stop(stopT);
  }

  /** Warm plucked Chinese Guzheng note (triangle + gentle harmonics + silk-string filter sweep). */
  private playPluckedGuzheng(
    freq: number,
    dur: number,
    vol: number,
    dest: AudioNode,
    brightness = 1.0,
    startOffsetSec = 0,
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + Math.max(0, startOffsetSec);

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
    g2.gain.value = 0.25;
    g3.gain.value = 0.06;

    lp.type = 'lowpass';
    lp.Q.setValueAtTime(1.25, t);
    const startCutoff = Math.min(4400, Math.max(850, freq * 4.6 * brightness));
    const endCutoff = Math.min(startCutoff, Math.max(360, freq * 1.4));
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
}
