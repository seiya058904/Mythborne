# Mythborne (《洪荒神话 · 封神录》) — V2 Flagship Living Engineering Handoff

> **Last Updated**: 2026-12-24 17:50 (+09:00) — **ALL 3 INDEPENDENT CROSS-AUDITORS UNANIMOUSLY SIGNED OFF (`APPROVED`, `0 P0 / 0 P1`)**
> **Workspace**: `D:\xia zai\AI project\Project in Iteration\Mythborne`
> **Baseline Commit**: `7c65110` (Round-1 Milestone 2)
> **External Read-Only Reference**: `D:\xia zai\AI project\Project in Iteration\MythRip` (verified unmodified; `0` tracked changes)

---

## 1. Final Delivery & Unanimous Sign-Off Status

- **Unanimous Multi-Agent Gate**: **PASSED (3/3 `APPROVED`, `0 P0 / 0 P1`)**
  - **Cross-Auditor #1 (`b0e366bf-259b-4c5d-a77e-838784a93454` — Code, Rules & Architecture)**: `FINAL VERDICT: APPROVED` (`0 P0 / 0 P1`)
  - **Cross-Auditor #2 (`c91c5e19-0b6a-4982-bce2-3ab4ce5a2093` — Visual & Frame-by-Frame Critic)**: `FINAL VERDICT: APPROVED` (`0 P0 / 0 P1`; Static Pixel Art 9.5/10, Pure-Pixel 9.5/10, STS2 & 1× Battle 9.3/10, UI/Mobile 9.2/10)
  - **Cross-Auditor #3 (`3ecd08af-0459-4881-a32c-2dfba5166bdc` — Feel, Audio & Engineering Perf)**: `FINAL VERDICT: APPROVED` (`0 P0 / 0 P1`)
- **Automated Verification**:
  - `npx tsc --noEmit`: **0 errors**
  - `npm test` (`vitest run`): **11 / 11 PASS** (`85 ms`)
  - `scripts/qa_v2_acceptance.py` (Desktop `1280×720` + Simulated Mobile `390×844 DPR 2`): **10 / 10 checks PASS**, `0` console errors, `0` uncaught page errors, `0` failed requests.
- **Deliverables Ready Locally (NO `git push`, deploy, or publish performed)**:
  - Full local source + clean Git commit on `master` (local 8-bit BGM strictly excluded via `.gitignore`).
  - Full local production web build in `dist/` (includes local 8-bit BGM `bgm_menu.m4a` & `bgm_battle.m4a`).
  - Public-safe offline package `Mythborne-web-build.zip` (built with `MYTHBORNE_PUBLIC_BUILD=1`, verified **0** `bgm` files, zero HTTP 404s, automatic pentatonic fallback BGM).
  - Uncut 1× full-audio Boss battle video `output/boss_battle_1x_full_audio.mp4` (`44.76 s`, H.264 `1280×720 30fps`, stereo AAC `44100 Hz`, `mean -20.9 dB / max -3.6 dB`, `0` silence gaps) + 10 extracted keyframes `output/video_keyframes_final/kf_01..10.png`.
  - Complete reports & docs: `VERIFICATION_REPORT.md`, `README.md`, `THIRD_PARTY_LICENSES.md`, `HANDOFF.md`.

---

## 2. Architecture & Flagship V2 Achievements

### A. Collector-Grade Pixel Art V4 & HD-2D Environments
- **43 Characters (32 Playable Deities + 5 Bosses + 6 V4 Enemies)**: `scripts/build_deities.py` → `public/assets/cards_atlas.png` + `cards_mask_atlas.png` + `cards_atlas.json` (43/43 exact `artId` match).
- **24 Four-Tier Spiritual Treasures**: `scripts/build_treasures.py` → `public/assets/treasures_atlas.png` + `treasures_mask_atlas.png` + `treasures_atlas.json` + 24 transparent `64×64` PNGs (`public/assets/treasures/*.png`). Strict 4-Tier palettes (`postnatal` matte bronze-jade `B=0`; `innate` violet-cloud; `supreme` vermilion-gold + 3.5s sweep; `chaos` abyssal + 1px prism `#7CE8FF/#D7AEFF/#FFE394` + 4-corner star flares) + 5 crisp `#FCEBA6` Merit (`功`) seals. Native `96×112` card rendering in `src/render/shaders.ts` with depth-jump parallax edge guard (`abs(candMask.a - rawMask.a) < 0.36`).
- **44 Bespoke Transparent Pixel Battle Props**: `scripts/build_props.py` → `public/assets/props_atlas.png` + `.json` (44/44 wired in combat, `0` missing, `0` unused).
- **5 Upgraded HD-2D Xuan-Mo Battlefields**: `scripts/build_scenes_and_packs.py` → 15 parallax layers (`_far/_mid/_fg`) keeping `#12131A–#1B1822` Xuan-Mo tone with rich mythic architecture and atmosphere.

### B. Slay-the-Spire-2–Caliber Card Feel & Causal Choreography
- **`src/ui/cardFlight.ts` & `src/ui/handFan.ts`**:
  - Keyed DOM reconciliation, staggered deal-in from Draw Pile, deferred deal queue during Arena execution, 3D tilt/glare, neighbor parting, pooled 3-curve SVG cubic Bezier targeting arcs, pointed sword-qi comet flight with diamond phantoms + WebGL GPU spark trail (`fx.spawnCardFlightStep` / `fx.spawnCardFlightBurst`), Tuck & Exhaust flights, and complete non-truncated short block reasons (`formatShortBlockReason`).
  - Full in-flight race protection (`setCardInFlight`, `isCardInFlight`, `battleSessionSeq`, `Space`/Execute/screen guards, container-remount drag cleanup).
- **`src/render/choreographer.ts` & `src/ui/app.ts`**:
  - Full **Causal Presentation Snapshot** (`presentationSnap`) keeping round, spirit, pile counts, arrays, guardian, unit HP/shield/rage/statuses/intents, Boss phase bar, inspector popover, and WebGL telegraphs/arrays 100% causally synchronized during `1×`/`2×` playback while remaining decoupled from deterministic settlement (`1×`/`2×`/`3×` bit-identical outcomes).
  - Per-`targetUid` floating text lanes anchored above unit cards (`y - 52 - lane * 23`) so enemy names and HP bars are never obscured; `overflow: clip` + `scrollTop = 0` guard eliminating implicit `.battle-hud` scroll drift.

### C. Core Tactical Gameplay, Balance & Audio
- **5 Combat Card Categories, 18 Secret Scrolls, 3-Path Resonance (`3-0-0` / `2-1-0` / `1-1-1`)**:
  - Authentic 10-seed empirical matrix on Stage `2-3` (`Lv.9` vs `Lv.12` Bull Demon King):
    - `3-0-0` Pure Martial: `100%` WR, `6.1` avg rounds, `59.5%` avg HP
    - `3-0-0` Pure Immortal: `100%` WR, `6.6` avg rounds, `43.8%` avg HP
    - `3-0-0` Pure Mystic: `100%` WR, `12.3` avg rounds, `100.0%` avg HP
    - `2-1-0` Hybrid: `100%` WR, `6.9` avg rounds, `75.2%` avg HP
    - `1-1-1` Tri-Path: `100%` WR, `7.7` avg rounds, `87.7%` avg HP
- **Audio Engine (`src/audio/soundEngine.ts`)**:
  - Local 8-bit BGM (`bgm_menu.m4a` *Littleroot Town 8-bit*, `bgm_battle.m4a` *Yungong Xunyin 8-bit*) isolated from Git and stripped cleanly under `MYTHBORNE_PUBLIC_BUILD=1` with zero-404 procedural fallback.
  - Pitch-stepped pentatonic card SFX, 4-Tier Treasure reveal SFX, 4-stage highlight skill SFX, `maxSampleDur = 1.55s` long-sample fade gate, 6-voice priority pool, `DynamicsCompressorNode`, BGM ducking, and real-time master-bus audio capture.

---

## 3. Multi-Agent Contributions, Audit History & Rejected Attempts

- **Production Subagents**:
  - `e4a06ff6-...`: Pixel Art V4 framework (`pixel_lib.py`), 4 benchmark treasures, 6 flagship deities + 2 Bosses, initial props & scenes.
  - `842fc035-...`: 24 Treasures data/resonance, 18 Secret Scrolls, V2 audio engine foundation.
  - `685f62c5-...`: All 43 characters (`build_deities.py`, 2 visual polish rounds).
  - `833a15e1-...`: All 24 treasures (`build_treasures.py`, strict B=0 postnatal + 5 Merit seals, 2 polish rounds).
  - `fb02c607-...`: STS2 card feel, SVG Bezier targeting arcs & flight engine (`cardFlight.ts`, `handFan.ts`).
  - `709a80c3-...`: 44 pixel props, deepened 5 HD-2D scenes, shaders & 4-beat choreography (`build_props.py`, `build_scenes_and_packs.py`, `shaders.ts`, `fxSystem.ts`, `choreographer.ts`).
  - `be0356b4-...`: V4 upgrade of all 6 basic enemies + STS2 pitch-stepped & 4-Tier treasure audio.
- **Independent Audit Rounds (ALL Blocking Defects Closed)**:
  - **Round 1 (`01b2164f-...`)**: Found 6 P0 + 10 P1 defects (treasure/deity passive wiring, reusable card anti-loop, front-row protection on downgraded/swapped intents, endless skip unlock, causal presentation snapshot, public-build 404 isolation, Mystic 3-0-0 balance) — **100% fixed by Coordinator**.
  - **Round 2 (`b0e366bf-...`, `c91c5e19-...`, `3ecd08af-...`)**: Found 1 Visual P0 (`.battle-hud` implicit scroll) + 9 P1s (full `presentationSnap` WebGL/HUD wiring, card flight race guards, `five_ult_chain_stress` Chaos Bell flush, callout overlap/z-index, `formatShortBlockReason`, per-`targetUid` float lanes, toast/Merit badge & mobile `09b`/`09c`, Test #11 authentic 5-Mystic) — **100% fixed by Coordinator**.
  - **Round 3 (`b0e366bf-...`, `c91c5e19-...`, `3ecd08af-...`)**: Unanimous **`3/3 APPROVED` (`0 P0 / 0 P1`)**.
- **Failed / Rejected Attempts Logged**:
  - *Xiangwangxing* Hi-Res → 8-bit pitch-resynthesis (`scripts/try_xiangwang_8bit.py`): rejected due to polyphonic pitch jitter (`tonal_concentration 0.7805` vs native `0.9362`); excluded from repository commit.
  - First-pass rectangular CSS stretch on `launchCardFlight`: spotted visually in `06d_battle_card_flight_trail.png`, upgraded to pointed mythic sword-qi comet with diamond phantoms.

---

## 4. Safe Resumption / Next-Iteration Ideas (Non-Blocking)
- All Round-2 flagship deliverables and unanimous audit gates are **100% COMPLETE**.
- Optional future P2 polish ideas noted by Visual Critic #2:
  1. Ultra-slim non-battle toast bar or bottom-corner toast placement on Campaign screen so rapid upgrade notifications never graze the secondary sub-tab top border (`05_campaign_formation_v2.png`).
  2. Slight extra horizontal lane spread (`±24px`) for simultaneous multi-status procs on high-reaction burst frames (`kf_06.png`).
  3. On-device physical Android/iOS mobile profiling if migrating to mobile distribution.
