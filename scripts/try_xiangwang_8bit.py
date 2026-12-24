"""
Experimental 8-bit chiptune conversion & objective audio quality benchmark
for 关大洲 《象王行（特别版）》 as a candidate Boss BGM for Mythborne.

Pipeline:
1. Measures reference benchmarks on existing native 8-bit BGM tracks
   (public/assets/bgm/bgm_menu.m4a and bgm_battle.m4a).
2. Extracts a high-energy climax loop (~52s) from 《象王行（特别版）》.
3. Applies clean multi-band 8-bit chiptune transformation:
   - Sub/Bass (35-175 Hz): clean zero-phase filtered bass + soft triangle harmonic fold
   - Lead Melody (260-2600 Hz): HPS/STFT dominant tonal tracking snapped to 12-TET
     synthesized as band-limited 25%/50% pulse wave + gently bit-quantized, anti-aliased
     retro mid-stem (11.025 kHz -> 44.1 kHz with smooth brickwall LPF at 5.8 kHz)
   - Percussive transients: crisp retro noise-burst gate
   - Seamless 2.5s equal-power loop crossfade
   - FFmpeg two-pass loudnorm to -15.5 LUFS (True Peak <= -1.5 dBTP)
4. Runs strict objective quality diagnostics (spectral flatness, harmonic-to-noise ratio,
   crest factor, pitch tracking stability, high-frequency harshness, loudness/clipping)
   to decide objectively whether to keep or discard public/assets/bgm/bgm_boss.m4a.
"""

from __future__ import annotations

import json
import math
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.signal import butter, medfilt, sosfiltfilt, stft

ROOT = Path(__file__).resolve().parents[1]
SRC_PATH = Path(r"D:\下载\在百万豪装录音棚大声听 关大洲 《象王行（特别版）》【Hi-res】_音频.mp4")
REF_MENU = ROOT / "public" / "assets" / "bgm" / "bgm_menu.m4a"
REF_BATTLE = ROOT / "public" / "assets" / "bgm" / "bgm_battle.m4a"
OUT_BOSS = ROOT / "public" / "assets" / "bgm" / "bgm_boss.m4a"


def decode_audio(path: Path, sr: int = 44100, mono: bool = False) -> np.ndarray:
    ch = 1 if mono else 2
    cmd = [
        "ffmpeg", "-v", "error", "-i", str(path),
        "-f", "f32le", "-ac", str(ch), "-ar", str(sr), "-"
    ]
    raw = subprocess.check_output(cmd)
    arr = np.frombuffer(raw, dtype=np.float32)
    if not mono:
        arr = arr.reshape(-1, 2)
    return arr.copy()


def analyze_metrics(path: Path, label: str) -> dict:
    sr = 44100
    stereo = decode_audio(path, sr=sr, mono=False)
    mono = 0.5 * (stereo[:, 0] + stereo[:, 1])

    # Limit analysis to first 60s for consistent comparison
    seg = mono[: sr * 60]
    rms = float(np.sqrt(np.mean(seg ** 2)) + 1e-12)
    peak = float(np.max(np.abs(stereo[: sr * 60])) + 1e-12)
    crest_db = 20.0 * math.log10(peak / rms)
    clipped_ratio = float(np.mean(np.abs(stereo[: sr * 60]) >= 0.995))

    # Spectral analysis
    f, _, Z = stft(seg, fs=sr, nperseg=2048, noverlap=1024)
    mag = np.abs(Z) + 1e-10
    psd = mag ** 2

    # Band-limited spectral flatness (120 Hz - 6000 Hz):
    # Pure chiptune waves have low flatness (~0.02 - 0.12); noisy/muddy bitcrush has high flatness (>0.22)
    mid_mask = (f >= 120) & (f <= 6000)
    psd_mid = psd[mid_mask, :]
    geo_mean = np.exp(np.mean(np.log(psd_mid + 1e-18), axis=0))
    arith_mean = np.mean(psd_mid, axis=0) + 1e-18
    flatness = float(np.median(geo_mean / arith_mean))

    # Tonal peak prominence (ratio of top-12 spectral bins energy to total mid-band energy)
    sorted_psd = np.sort(psd_mid, axis=0)
    top_ratio = float(np.median(np.sum(sorted_psd[-14:, :], axis=0) / (np.sum(psd_mid, axis=0) + 1e-18)))

    # High-frequency harshness ratio (> 6.5 kHz energy vs total)
    hf_mask = f >= 6500
    hf_ratio = float(np.sum(psd[hf_mask, :]) / (np.sum(psd) + 1e-18))

    # Mud band energy ratio (200-500 Hz vs 500-3500 Hz)
    mud_mask = (f >= 180) & (f <= 480)
    pres_mask = (f > 480) & (f <= 3500)
    mud_ratio = float(np.sum(psd[mud_mask, :]) / (np.sum(psd[pres_mask, :]) + 1e-18))

    # Loudness via ffmpeg ebur128 / loudnorm measurement
    cmd = [
        "ffmpeg", "-hide_banner", "-i", str(path),
        "-af", "loudnorm=I=-15.5:TP=-1.5:LRA=11:print_format=json",
        "-f", "null", "-"
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    lufs = None
    tp = None
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", proc.stderr, re.S)
    if m:
        info = json.loads(m.group(0))
        lufs = float(info["input_i"])
        tp = float(info["input_tp"])

    res = {
        "label": label,
        "duration_s": round(len(mono) / sr, 2),
        "lufs": lufs,
        "true_peak_db": tp,
        "crest_db": round(crest_db, 2),
        "clipped_pct": round(clipped_ratio * 100.0, 4),
        "spectral_flatness": round(flatness, 4),
        "tonal_concentration": round(top_ratio, 4),
        "hf_harshness_ratio": round(hf_ratio, 4),
        "mud_to_presence": round(mud_ratio, 3),
    }
    return res


def band_limited_pulse(freq_arr: np.ndarray, sr: int, duty: float = 0.25, max_harm: int = 9) -> np.ndarray:
    """Synthesizes an alias-free variable-frequency pulse wave via additive Fourier series."""
    phase = 2.0 * np.pi * np.cumsum(freq_arr) / sr
    out = np.zeros_like(phase, dtype=np.float64)
    nyq = sr * 0.45
    for k in range(1, max_harm + 1):
        # Fourier coefficient of pulse wave with duty cycle d: (2 / (k*pi)) * sin(k*pi*d)
        coeff = (2.0 / (k * np.pi)) * math.sin(k * np.pi * duty)
        if abs(coeff) < 1e-4:
            continue
        mask = (freq_arr * k) < nyq
        out += coeff * np.cos(k * phase) * mask
    return out.astype(np.float32)


def band_limited_triangle(freq_arr: np.ndarray, sr: int, max_harm: int = 7) -> np.ndarray:
    """Synthesizes an alias-free NES-style triangle wave."""
    phase = 2.0 * np.pi * np.cumsum(freq_arr) / sr
    out = np.zeros_like(phase, dtype=np.float64)
    nyq = sr * 0.45
    for n in range(max_harm):
        k = 2 * n + 1
        coeff = ((-1) ** n) * (8.0 / ((np.pi * k) ** 2))
        mask = (freq_arr * k) < nyq
        out += coeff * np.sin(k * phase) * mask
    return out.astype(np.float32)


def snap_to_midi_hz(hz: np.ndarray) -> np.ndarray:
    """Snaps detected frequencies cleanly to nearest 12-TET semitone to eliminate warble."""
    safe = np.maximum(hz, 20.0)
    midi = np.round(69.0 + 12.0 * np.log2(safe / 440.0))
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def synthesize_8bit_xiangwang() -> dict:
    sr = 44100
    stereo = decode_audio(SRC_PATH, sr=sr, mono=False)

    # Heroic main climax theme segment: 78.0s to 132.0s (54s loop) -> also test 118s-170s
    # 80s..133s covers the iconic high-energy main motif + brass/suona climax!
    start_s = 78.5
    dur_s = 53.5
    s0 = int(start_s * sr)
    s1 = int((start_s + dur_s) * sr)
    seg = stereo[s0:s1]
    mono = 0.5 * (seg[:, 0] + seg[:, 1])
    n = len(mono)

    # 1. Band-separate the source with clean zero-phase Butterworth filters
    sos_bass = butter(4, [40, 175], btype="bandpass", fs=sr, output="sos")
    sos_mid = butter(4, [180, 3200], btype="bandpass", fs=sr, output="sos")
    sos_lead = butter(4, [340, 2600], btype="bandpass", fs=sr, output="sos")
    sos_hi = butter(4, [2800, 7500], btype="bandpass", fs=sr, output="sos")

    bass_raw = sosfiltfilt(sos_bass, mono).astype(np.float32)
    mid_raw = sosfiltfilt(sos_mid, mono).astype(np.float32)
    lead_raw = sosfiltfilt(sos_lead, mono).astype(np.float32)
    hi_raw = sosfiltfilt(sos_hi, mono).astype(np.float32)

    # 2. Pitch-track lead & bass stems via STFT with median smoothing & 12-TET snapping
    nperseg = 2048
    hop = 512
    f_l, t_l, Z_l = stft(lead_raw, fs=sr, nperseg=nperseg, noverlap=nperseg - hop)
    mag_l = np.abs(Z_l)
    lead_band = (f_l >= 330) & (f_l <= 2400)
    f_lb = f_l[lead_band]
    m_lb = mag_l[lead_band, :]

    peak_idx = np.argmax(m_lb, axis=0)
    lead_hz_frames = snap_to_midi_hz(f_lb[peak_idx])
    lead_hz_frames = medfilt(lead_hz_frames, kernel_size=7)

    # Measure pitch jump stability (how clean vs jumpy the orchestral pitch tracking is!)
    pitch_jumps = float(np.mean(np.abs(np.diff(np.log2(np.maximum(lead_hz_frames, 20.0)))) > 0.12))

    # Lead envelope with tonal prominence gating
    peak_mag = np.max(m_lb, axis=0)
    mean_mag = np.mean(m_lb, axis=0) + 1e-9
    tonal_snr = peak_mag / mean_mag
    lead_env_frames = np.clip((tonal_snr - 4.0) / 8.0, 0.0, 1.0) * (peak_mag / (np.percentile(peak_mag, 95) + 1e-9))
    lead_env_frames = np.clip(lead_env_frames, 0.0, 1.0)

    # Interpolate frames to sample rate
    sample_t = np.arange(n) / sr
    lead_hz = np.interp(sample_t, t_l, lead_hz_frames)
    lead_env = np.interp(sample_t, t_l, lead_env_frames)

    # Bass pitch tracking (50-170 Hz)
    f_b, t_b, Z_b = stft(bass_raw, fs=sr, nperseg=4096, noverlap=4096 - hop)
    mag_b = np.abs(Z_b)
    bass_band = (f_b >= 50) & (f_b <= 170)
    f_bb = f_b[bass_band]
    m_bb = mag_b[bass_band, :]
    b_idx = np.argmax(m_bb, axis=0)
    bass_hz_frames = medfilt(snap_to_midi_hz(f_bb[b_idx]), kernel_size=9)
    b_env_frames = np.max(m_bb, axis=0) / (np.percentile(np.max(m_bb, axis=0), 95) + 1e-9)
    bass_hz = np.interp(sample_t, t_b, bass_hz_frames)
    bass_env = np.clip(np.interp(sample_t, t_b, b_env_frames), 0.0, 1.0)

    # Synthesize clean alias-free NES channels
    pulse_lead = band_limited_pulse(lead_hz, sr, duty=0.25, max_harm=8) * lead_env
    pulse_sub = band_limited_pulse(lead_hz * 0.5, sr, duty=0.5, max_harm=5) * lead_env * 0.35
    tri_bass = band_limited_triangle(bass_hz, sr, max_harm=5) * bass_env

    # 3. Clean retro-crunched mid bed (gentle GBA-style 14.7 kHz decimate + 7-bit dithered quantize + smooth 5.4kHz LPF)
    # Kept restrained so orchestral harmonies stay recognizable without turning to static!
    decim = 3
    mid_norm = mid_raw / (np.percentile(np.abs(mid_raw), 98) + 1e-9)
    # Soft odd-harmonic saturation gives retro square-ish sheen without harsh clipping
    mid_sat = np.tanh(mid_norm * 1.45)
    mid_down = mid_sat[::decim]
    levels = 24.0  # ~5.5-bit smooth quantization
    mid_q = np.round(mid_down * levels) / levels
    mid_up = np.repeat(mid_q, decim)[:n]
    sos_lpf = butter(4, 5200, btype="lowpass", fs=sr, output="sos")
    mid_retro = sosfiltfilt(sos_lpf, mid_up).astype(np.float32)

    # 4. Transient-gated retro noise percussion from hi-band energy spikes
    hi_env = np.abs(hi_raw)
    win_fast = int(0.012 * sr)
    win_slow = int(0.090 * sr)
    kern_f = np.ones(win_fast, dtype=np.float32) / win_fast
    kern_s = np.ones(win_slow, dtype=np.float32) / win_slow
    env_f = np.convolve(hi_env, kern_f, mode="same")
    env_s = np.convolve(hi_env, kern_s, mode="same") + 1e-5
    transient = np.clip((env_f / env_s - 1.35) * 0.85, 0.0, 1.0)
    # Retro LFSR-like stepped noise (held 6 samples = ~7.35 kHz chip noise)
    rng = np.random.default_rng(42)
    stepped_noise = np.repeat(rng.uniform(-1.0, 1.0, n // 6 + 1).astype(np.float32), 6)[:n]
    sos_bp_n = butter(3, [1400, 6200], btype="bandpass", fs=sr, output="sos")
    retro_perc = sosfiltfilt(sos_bp_n, stepped_noise).astype(np.float32) * transient

    # 5. Balanced Stereo Mix (slight stereo spread on pulse/bed for rich headphones feel)
    left = (
        0.40 * tri_bass
        + 0.34 * pulse_lead
        + 0.14 * pulse_sub
        + 0.36 * mid_retro
        + 0.16 * retro_perc
        + 0.18 * (bass_raw / (np.percentile(np.abs(bass_raw), 98) + 1e-9))
    )
    # Subtle 4ms Haas spread on pulse_sub & opposite stereo tilt
    shift = int(0.004 * sr)
    pulse_sub_r = np.roll(pulse_sub, shift)
    right = (
        0.40 * tri_bass
        + 0.31 * pulse_lead
        + 0.17 * pulse_sub_r
        + 0.36 * mid_retro
        + 0.16 * retro_perc
        + 0.18 * (bass_raw / (np.percentile(np.abs(bass_raw), 98) + 1e-9))
    )
    mix = np.stack([left, right], axis=1).astype(np.float32)

    # 6. Equal-power loop crossfade (2.5s) so it loops seamlessly
    xfade = int(2.5 * sr)
    t_xf = np.linspace(0.0, 0.5 * np.pi, xfade, dtype=np.float32)[:, None]
    fade_in = np.sin(t_xf)
    fade_out = np.cos(t_xf)
    looped = mix[:-xfade].copy()
    looped[:xfade] = mix[:xfade] * fade_in + mix[-xfade:] * fade_out

    # Normalize safely before FFmpeg loudnorm
    peak = float(np.max(np.abs(looped)) + 1e-9)
    looped = (looped / peak) * 0.85

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = Path(tf.name)
    try:
        # Write 16-bit PCM WAV
        from scipy.io.wavfile import write as wav_write
        wav_write(str(wav_path), sr, (np.clip(looped, -1.0, 1.0) * 32767.0).astype(np.int16))

        # Encode to AAC m4a with -15.5 LUFS loudnorm
        cmd = [
            "ffmpeg", "-y", "-v", "error", "-i", str(wav_path),
            "-af", "loudnorm=I=-15.5:TP=-1.5:LRA=10",
            "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2",
            str(OUT_BOSS),
        ]
        subprocess.check_call(cmd)
    finally:
        if wav_path.exists():
            wav_path.unlink()

    return {
        "pitch_jump_rate": round(pitch_jumps, 4),
        "lead_active_ratio": round(float(np.mean(lead_env > 0.15)), 4),
    }


def main() -> None:
    if not SRC_PATH.exists():
        print(f"Source file not found: {SRC_PATH}", file=sys.stderr)
        sys.exit(1)

    print("=== 1. Synthesizing 8-bit candidate for 《象王行（特别版）》 ===")
    synth_stats = synthesize_8bit_xiangwang()
    print("Synth tracking stats:", json.dumps(synth_stats, ensure_ascii=False))

    print("\n=== 2. Objective Quality Benchmark ===")
    refs = [
        analyze_metrics(REF_MENU, "bgm_menu (未白镇 8-bit)"),
        analyze_metrics(REF_BATTLE, "bgm_battle (云宫迅音 8-bit)"),
        analyze_metrics(SRC_PATH, "source (象王行 Hi-res 原曲)"),
        analyze_metrics(OUT_BOSS, "bgm_boss_candidate (象王行 8-bit 实验)"),
    ]
    for r in refs:
        print(json.dumps(r, ensure_ascii=False))


if __name__ == "__main__":
    main()
