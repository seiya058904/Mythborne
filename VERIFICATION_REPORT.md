# Mythborne (`《洪荒神话 · 封神录》`) V2 — Flagship Production Verification Report

> **Target Build**: Mythborne V2 (`dist/`, Vite 6.4.6 + TypeScript 5.8.3 strict build, `0` TS errors, built in `376 ms`)
> **Baseline Compared Against**: Commit `7c65110` (Round-1 Milestone 2, measured on the exact same machine, GPU, browser, and viewport)
> **Verification Date**: 2026-12-24
> **Automated Harnesses**: `src/engine/__tests__/battleEngine.test.ts` (Vitest 3.2.7), `scripts/qa_v2_acceptance.py` (Playwright Chromium + live master-bus Web Audio capture), `ffprobe`/`ffmpeg` loudness & silence verification, plus **3 Independent Specialist Cross-Auditors (Unanimous Sign-Off: `0 P0 / 0 P1`)**.
> **Read-Only External Reference Integrity**: `D:\xia zai\AI project\Project in Iteration\MythRip` verified unmodified (`0` tracked changes via `git status --short`).

---

## 1. Test Environment, Measurement Methodology & Transparency Disclosure

| Parameter | Desktop Production Run (`1280×720`) | Simulated Mobile Viewport (`390×844`) |
|---|---|---|
| **Browser** | Google Chrome `159.0.8154.113` (Headless ANGLE) | Google Chrome `159.0.8154.113` (Playwright emulation) |
| **GPU / WebGL2 Backend** | `ANGLE (AMD, AMD Radeon RX 7900 XT Direct3D11 vs_5_0 ps_5_0, D3D11)` | Same host GPU via Playwright mobile emulation (**NOT a physical handset**) |
| **Logical Viewport / DPR** | `1280 × 720` (`DPR 1`) | `390 × 844` (`DPR 2`, `is_mobile=True`, `has_touch=True`) |
| **Actual Canvas Backing Size** | `1280 × 720` px | `780 × 1688` px |
| **Runtime** | Windows (PowerShell 5.1), Node `v24.15.0`, Python `3.12.10` | Same |

### Metric Separation & Disclaimers
1. **Engine Loop FPS vs. Presentation rAF FPS vs. Video Capture FPS**:
   - **Engine Loop** (`engine.*`): Measured inside `GlEngine` / `PerfGuard` per-tick `requestAnimationFrame` delta (`>250 ms` background tab pauses filtered cleanly to prevent sleep-spike distortion).
   - **Presentation rAF** (`presentation.*`): Independently sampled in Playwright via a separate browser-side `requestAnimationFrame` observer over the exact same window.
   - **Recorded Gameplay Video** (`output/boss_battle_1x_full_audio.mp4`): Encoded at a fixed `30/1` H.264 stream rate (`1280×720`, `44.76 s`, `24.81 MB`) purely for crisp playback & archival; it is strictly distinct from the ~320 Hz engine/presentation render loop.
2. **Simulated Mobile Viewport ≠ Physical Phone**:
   - Mobile metrics (`390×844 DPR 2`, `780×1688` canvas) verify responsive layout, zero horizontal overflow, touch ergonomics, and shader scaling on desktop GPU hardware, **not** physical Android/iOS thermal/SoC performance. Runtime `PerfGuard` auto-scales quality tiers (`high → medium → low`) alongside manual quality & Reduced Motion toggles.

---

## 2. Same-Machine Performance Comparison: Baseline `7c65110` vs. Mythborne V2

All benchmarks run on identical hardware (`AMD Radeon RX 7900 XT`, `ANGLE D3D11`, `1280×720 DPR 1`, production `dist/` builds served over local HTTP).

| Benchmark Scenario | Build | Engine FPS | Presentation FPS | Avg Frame | P95 | P99 | Frames >33ms | Frames >50ms | JS Heap | Notes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **Cold Start** | `7c65110` (V1) | — | — | — | — | — | — | — | 3.2 MB | `703 ms` |
| **Cold Start** | **V2 Flagship** | — | — | — | — | — | — | — | 5.0 MB | `908 ms` (+205 ms loading 43 V4 deities, 24 treasures, 44 props, 15 HD-2D scene layers) |
| **Title Idle** | `7c65110` (V1) | 320.0 | 320.0 (450s) | 3.13 ms | 3.2 ms | 3.2 ms | 0 | 0 | 3.2 MB | — |
| **Title Idle** | **V2 Flagship** | **320.0** | **320.0** (450s) | **3.13 ms** | **3.2 ms** | **3.2 ms** | **0** | **0** | 5.0 MB | Identical frame pacing |
| **First Highlight Cast** | `7c65110` (V1) | 308.7 | 309.0 (649s) | 3.24 ms | 3.2 ms | 3.3 ms | 1 | 1 | 4.2 MB | Nezha Ult |
| **First Highlight Cast** | **V2 Flagship** | **319.5** | **319.5** (675s) | **3.13 ms** | **3.2 ms** | **3.2 ms** | **0** | **0** | 8.2 MB | Zhuxian Array + Nezha Exclusive (`>33ms: 1→0`, `>50ms: 1→0`) |
| **5-Ult Chain Stress** | `7c65110` (V1) | 319.5 | 319.6 (833s) | 3.13 ms | 3.2 ms | 3.2 ms | 0 | 0 | 4.6 MB | V1 5-hero chain |
| **5-Ult Chain Stress** | **V2 Flagship** | **311.7** | **313.9** (818s) | **3.21 ms** | **3.2 ms** | **3.2 ms** | 1 | 1 | 9.0 MB | Verified `5/5` alive heroes spent 100 rage + Chaos Bell + Zhuxian Array (`five_ult_chain_verified: true`) |
| **3× Battle Stability** | `7c65110` (V1) | 320.0 | 320.0 (448s) | 3.13 ms | 3.2 ms | 3.2 ms | 0 | 0 | 5.9 MB | 3 consecutive battles |
| **3× Battle Stability** | **V2 Flagship** | **319.3** | **319.3** (450s) | **3.13 ms** | **3.2 ms** | **3.2 ms** | **0** | **0** | 13.3 MB | 3 Turbo battles, 0 leaks/jank |
| **Simulated Mobile Battle** (`390×844 DPR 2`) | **V2 Flagship** | **319.3** | **319.3** (479s) | **3.13 ms** | **3.2 ms** | **3.2 ms** | **0** | **0** | 6.5 MB | `780×1688` canvas, `0` horizontal overflow (simulated, not physical phone) |

---

## 3. Controlled-Variable Strategy Proof & 3-Path Resonance Balance Matrix

### A. Single-Variable Controlled Strategy Proofs (Identical Squad, Level, Opponent & 10 Fixed Seeds)
Verified identically in both `npm test` (`src/engine/__tests__/battleEngine.test.ts`) and live inside the built `dist/` bundle (`window.__MYTHBORNE__.runStrategyProof()` on Boss Stage `2-3 · 魔山绝顶 · 牛魔王`):

| Controlled Experiment (Only 1 Variable Changed) | Baseline Variant | Optimal Tactical Variant | Win Rate Delta | Avg Surviving HP Delta |
|---|---|---|---:|---:|
| **1. Formation Placement Only** (same cards, same treasures, same 10 seeds) | Squishies front / Tank back (`80%` WR, `40.7%` HP) | Tank front / Backline protected (`100%` WR, `75.8%` HP) | **+20% WR** | **+35.1% HP** |
| **2. Tactical Hand-Card Play Only** (same formation, same treasures, same 10 seeds) | Zero cards played (`30%` WR, `12.7%` HP) | Active Exclusives, Arrays, Guardians & Scrolls (`100%` WR, `75.8%` HP) | **+70% WR** | **+63.1% HP** |
| **3. Treasure & 3-Path Resonance Only** (same formation, same cards, same 10 seeds) | No Treasures (`20%` WR) | `1-1-1` Tri-Path (`100%` WR) / `3-0-0` Pure Martial (`100%` WR) | **+80% WR** | Full survivability swing |

### B. 3-Path Resonance Empirical Matrix (`3-0-0` Pure Martial / Immortal / Mystic vs. `2-1-0` vs. `1-1-1`)
Executed across 10 fixed seeds on Boss `2-3` (`Lv.9` squads vs. `Lv.12` Bull Demon King), with strict programmatic path assertions verifying 100% authentic path membership (`DEITIES[id].path`) and valid `SECRET_SCROLLS` IDs:

| Build Archetype | Resonance Tier | Win Rate | Avg Clear Rounds | Avg Surviving HP | Distinct Tactical Identity |
|---|---|---:|---:|---:|---|
| **3-0-0 Pure Martial** (`nezha/sun_wukong/yang_jian/zhu_bajie/julingshen`) | 武道极意 (3-0-0) | **100%** | **6.1 R** | 59.5% | Fastest physical crit/pursuit burst |
| **3-0-0 Pure Immortal** (`shiji/yunxiao/leizhenzi/jiang_ziya/tiefan`) | 仙法通玄 (3-0-0) | **100%** | **6.6 R** | 43.8% | High-tempo spell/elemental shatter |
| **3-0-0 Pure Mystic** (`sha_wujing/zhenyuan/zhao_gongming/fuxi/nuwa`) | 玄道太一 (3-0-0) | **100%** | **12.3 R** | **100.0%** | Impenetrable healing/shield fortress |
| **2-1-0 Hybrid** (2 Martial + 1 Mystic) | 主辅双修 (2-1-0) | **100%** | **6.9 R** | 75.2% | Fast clear with reliable front/back cushion |
| **1-1-1 Tri-Path** (Martial + Immortal + Mystic) | 三才混元 (1-1-1) | **100%** | **7.7 R** | **87.7%** | All-around stability + extra elemental reaction synergy |

### C. Low-Rarity Accessibility Proof (No Paywall / No UR Lock)
- Accessible `N / R / SR` roster (`zhu_bajie`, `sha_wujing`, `hou_yi`, `yunxiao`, `baize`) with non-Chaos Treasures clears **Final Boss `5-3 · 鸿蒙归墟 · 罗睺`** cleanly under standard progression (`Test #10 PASS`).

---

## 4. Exhaustive Rules, Edge Cases, Save Migration & Public Build Verification

### Deterministic Unit Test Suite (`npm test` — `11 / 11 PASS`, `85 ms`)
1. **32 Playable Deities + 5 Bosses + 6 Enemies, 24 Four-Tier Treasures (with 5 Merit tags), 18 Secret Scrolls, 44 Bespoke Pixel Props** — 100% atlas/registry cross-integrity verified (`0` missing, `0` orphaned).
2. **100% Seeded Determinism** (`createBattleState` + Mulberry32 PRNG) and **Speed-Decoupled Settlement Parity** (`1×` / `2×` / `3×` Turbo produce bit-identical combat logs, HP, and outcomes).
3. **Strict Front-Row Protection & Downgraded/Swapped Intent Integrity** — standard single-target attacks and downgraded/re-targeted `lock_unit` melee intents always respect living front-row protectors before backline units.
4. **Exclusive Skill Slot Override, Rage Preservation & Dead-Caster Sealing** — Exclusive card replaces regular/ultimate slot without double-granting energy, preserves accumulated Ultimate rage, seals dead caster's exclusive card cleanly, and unseals on resurrection.
5. **Array Anchor Persistence & Break Backlash** — Anchor moves across slots without breaking Array; Anchor death or explicit Array-Break skill triggers defined negative backlash; natural expiry or voluntary array swap does not backlash.
6. **Guardian Pre-Set Counter & Boss CC Resilience** — Armed Guardian flips automatically once when trigger condition meets; Bosses display transparent immunity/damage-reduction fallback rules.
7. **Deck Exhaustion, Reusable Card Anti-Infinite Loop & Tuck Reshuffle** — Consumable cards exhaust for the battle (restored next battle); reusable cards (`luo_shu_hetu`, `jade_disc_fate`) enforce once-per-round deferred discard (`reusablePlayedUidsThisRound`) preventing infinite loops; `tuckCard` cleanly reshuffles discard pile when draw pile is empty; combat continues smoothly even after deck exhaustion.
8. **Legacy V1 → V2 Save Migration (`schemaVersion 1 → 2`)** — Preserves owned deities, levels, stars, cleared stages, and currencies while auto-seeding starter V2 Treasures, Secret Scrolls, and 12-card tactical deck.
9. **Idempotent Victory Rewards & Endless Trial Scroll Unlocks** — Duplicate `claimBattleVictory` tokens never double-grant rewards; Endless Trial floor unlocks evaluate `stageNum >= unlockFloor` with no skip deadlock.
10. **Low-Rarity `N/R/SR` Final Boss `5-3` Clear**.
11. **All 24/24 Treasure Passives & Actives + All 32 Deity Passives Live Smoke + 3-Path Resonance Balance Matrix**.

### End-to-End Browser Acceptance (`scripts/qa_v2_acceptance.py` on `dist/`)
- **Console Errors**: `0` | **Uncaught Page Errors**: `0` | **Failed Network Requests**: `0`
- **Automated Checks (`10 / 10 PASS`)**: `legacy_v1_migration`, `deity_and_treasure_packs`, `roster_growth_and_skill_up`, `treasure_vault_upgrade`, `preset_and_reload_persistence`, `sts2_drag_bezier_and_flight`, `five_ult_chain_verified` (`5/5` alive heroes spent Ultimate rage), `three_battle_stability_pass`, `strategy_proof_verified`, `mobile_zero_horizontal_overflow`.

### Public Build Rights Isolation (`MYTHBORNE_PUBLIC_BUILD=1`)
- Verified `public/assets/bgm/` is excluded from Git via `.gitignore`.
- Verified `MYTHBORNE_PUBLIC_BUILD=1 npm run build` strips `dist/assets/bgm/` completely and injects `__MYTHBORNE_PUBLIC_BUILD__ = true` so `SoundEngine` switches seamlessly to procedural pentatonic fallback BGM (`bgmMode: "fallback"`) with **0 HTTP 404s, 0 console errors, 0 failed requests** and dynamic Settings UI label (`五声古筝原声配乐（公开构建安全模式）`).
- Verified `Mythborne-web-build.zip` contains **zero** `bgm` files, while local workspace `dist/` retains full local 8-bit BGM (`bgm_menu.m4a` *Littleroot Town 8-bit*, `bgm_battle.m4a` *Yungong Xunyin 8-bit*).

---

## 5. Audio Craft & Uncut 1× Full-Audio Boss Battle Video

- **Deliverable**: `output/boss_battle_1x_full_audio.mp4`
- **Specs (`ffprobe`)**: H.264 `1280×720` @ `30/1` fps, Stereo AAC `44100 Hz` (`160 kb/s`), **`44.76 s`** uncut continuous 1× gameplay (`44.80 s` wall-clock capture, `24.81 MB`).
- **Master Audio Mix (`ffmpeg volumedetect` & `silencedetect`)**:
  - `mean_volume`: **`-20.9 dB`**
  - `max_volume`: **`-3.6 dB`** (`3.6 dB` headroom — zero clipping)
  - Silence gaps (`-45 dB`, `>= 2.0 s`): **`0`** (all 10s segments consistently `-23.0 dB` to `-19.2 dB`)
- **Audio Systems Verified**: 6-voice priority SFX pool, `DynamicsCompressorNode`, BGM ducking on highlight casts, `<0.28s` crisp basic skills vs. 4-stage charge-pause-impact-tail highlight skills, `maxSampleDur = 1.55s` long-sample fade gate, pitch-stepped pentatonic STS2 hand hover/lift/cast-ready/flight SFX, and 4-Tier differentiated Treasure reveal SFX.

---

## 6. Multi-Agent Unanimous Final Sign-Off Ledger (Round 3)

| Independent Cross-Auditor | Scope Audited (Strictly Read-Only) | Round-2 Findings Raised | Round-3 Re-Audit Verdict |
|---|---|---|---|
| **Cross-Auditor #1** (`b0e366bf-...`) | Code architecture, all 6 P0 & 10 P1 regressions, `presentationSnap`, flight races, Test #11, `tsc`, `vitest` | 3 P1 (`presentationSnap` full HUD/WebGL sync, flight race guards, Test #11 pure Mystic) | **`FINAL VERDICT: APPROVED`** (`0 P0 / 0 P1`) |
| **Cross-Auditor #2** (`c91c5e19-...`) | All 4 V4 pixel atlases, 4-Tier Treasure palettes, pure-pixel mode, 19 live screenshots & 10 Boss video keyframes (`kf_01..10`) | 1 P0 (`.battle-hud` scroll desync) + 4 P1 (callout overlap, truncation/mobile `09b`/`09c`, float lanes, toast/Merit badge & parallax edge guard) | **`FINAL VERDICT: APPROVED`** (`0 P0 / 0 P1`; Art 9.5/10, Pure Pixel 9.5/10, STS2/1x 9.3/10, UI 9.2/10) |
| **Cross-Auditor #3** (`3ecd08af-...`) | STS2 card feel, `five_ult_chain_stress` telemetry vs `7c65110`, audio mix/loudness/silence, Boss MP4 & `MYTHBORNE_PUBLIC_BUILD=1` | 2 P1 (`five_ult_chain_stress` Chaos Bell flush + flight race lock) | **`FINAL VERDICT: APPROVED`** (`0 P0 / 0 P1`) |
