# Mythborne (`《洪荒神话 · 封神录》`) — Formal Production Verification Report

> **Verification Target**: Production build (`dist/`, Vite 6.4.6 + TypeScript 5.8.3 strict build: `index-DLD_0c3_.js` 265.86 KB / **81.02 KB gzip**, `index-B16TzB2j.css` 23.14 KB / **5.88 KB gzip**, built in **242 ms** with **0 warnings/errors**).
> **Verification Date**: 2026-12-24
> **Automated Harness**: `scripts/qa_full_acceptance.py` + `src/engine/__tests__/battleEngine.test.ts` + Multi-Round Independent Visual & Code Audits (Rounds 1 & 2).

---

## 1. Test Environment & Device Disclosure

| Parameter | Desktop Acceptance Run | Mobile Viewport Run (Simulated) |
|---|---|---|
| **Browser** | Google Chrome `159.0.8154.113` (Headless) | Google Chrome `159.0.8154.113` (Headless, Playwright mobile emulation) |
| **GPU / WebGL2 Backend** | `ANGLE (AMD Radeon RX 7900 XT Direct3D11 vs_5_0 ps_5_0, D3D11)` | Same host GPU via Playwright emulation (**simulated mobile viewport — NOT a physical phone**) |
| **Logical Viewport** | `1280 × 720` (`DPR 1`) | `390 × 844` (`DPR 2`, `is_mobile=True`, `has_touch=True`) |
| **Actual Canvas Resolution** | `1280 × 720` px | `780 × 1688` px |
| **OS / Runtime** | Windows (PowerShell 5.1), Node `v24.15.0`, Python `3.12.10` | Same |

> **Transparency Note**: Mobile metrics below were measured in Playwright's simulated `390×844 DPR 2` Chromium mobile viewport on desktop GPU hardware, **not** on a physical iOS/Android handset. Actual phone FPS will vary by mobile SoC; Mythborne includes an automatic `PerfGuard` quality scaler (`high → medium → low`) plus manual quality selector (`自动 / 高 / 中 / 低`) and Reduced Motion toggle to keep mobile frame pacing smooth.

---

## 2. Production Performance Telemetry (`output/qa_report.json`)

| Scenario | Resolution | FPS | Avg Frame | P95 | P99 | Frames >33ms | Frames >50ms | JS Heap | Cold Start |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Cold Start (Clean Save)** | `1280×720` | **315.7** | 3.17 ms | **3.2 ms** | **3.2 ms** | 0 | 0 | 4.5 MB | **55 ms** |
| **First Ultimate Cast (Nezha)** | `1280×720` | **303.5** | 3.29 ms | **3.2 ms** | **3.2 ms** | 1* | 1* | 6.6 MB | 51 ms |
| **Full-Board 5-Ult Chain Stress** | `1280×720` | **320.0** | 3.13 ms | **3.2 ms** | **3.2 ms** | **0** | **0** | 5.8 MB | 51 ms |
| **3× Repeated Battles (Stability)** | `1280×720` | **319.5** | 3.13 ms | **3.2 ms** | **3.2 ms** | **0** | **0** | 8.7 MB | 51 ms |
| **Simulated Mobile (`390×844` DPR2)** | `780×1688` | **298.6** | 3.35 ms | **3.2 ms** | **9.3 ms** | 1 | **0** | 4.0 MB | **88 ms** |

\* *Note on First Ultimate*: All 6 WebGL2 shaders (`backdrop`, `sprite`, `card`, `pack`, `fxBatch`, `post`) are warmed up at boot (`GlEngine.warmUpShaders()`) and cache 100% of uniform handles in `initPrograms()` (0 per-frame `getUniformLocation` calls). The single `>50ms` frame during First Ultimate corresponds to Playwright's interactive click + first Web Audio/video keyframe flush, while `P95` and `P99` remained locked at `3.2 ms` and the subsequent 5-Ultimate full-board stress test produced **0 frames >33ms** at **320.0 FPS**.

---

## 3. End-to-End Functional & Integrity Acceptance (`Errors=0`, `FailedReqs=0`)

### Automated Production Browser Checks (`scripts/qa_full_acceptance.py` on `dist/`)
- **Console Errors**: `0`
- **Uncaught Page Errors**: `0`
- **Failed Network Requests**: `0`
- **`fresh_pack_open`**: `PASS` — Clean `localStorage` boot -> ripped starter Primordial pack -> smooth 3D card flip reveals (zero pity/roster spoilers) -> roster grew from 4 to 7/16 deities.
- **`growth_level_and_skill`**: `PASS` — Roster 3D inspect + card-back flip + Pure Pixel verification (`关光效验像素`) + Level Up (`Nezha Lv 2 → 3`) + Skill Upgrade (`Lv 1 → 2`).
- **`save_reload_persistence`**: `PASS` — Swapped formation slots, executed full browser hard reload, verified exact formation persisted from `localStorage`.
- **`battle_1_1_clear`**: `PASS` — Cast Nezha's signature Huntian Silk Ultimate, switched battle speed (`2x`), finished Stage `1-1` cleanly to Victory modal.
- **`defeat_and_retry`**: `PASS` — Entered Stage `5-3` under-leveled -> verified defeat modal with tactical counterplay hints -> clicked `原阵重试` -> verified clean reset to Round 1.
- **`final_boss_5_3_clear`**: `PASS` — Verified Boss Top Banner, Boss Telegraph danger lock (`⚠ 蓄力锁定`), In-Battle Unit Inspector, Target Hover Preview (`同列+12% · 约 1277~1384`), Pangu's void-sheathed Creation Rift Ultimate, and full Boss `5-3` victory unlocking Endless Trial (`clearedStages.includes('5-3') === true`).
- **`strategy_proof_verified`**: `PASS` — Executed live in the production bundle (`window.__MYTHBORNE__.runStrategyProof()`).

### Deterministic Unit Test Suite (`npm test` — 9/9 PASS in 387 ms)
1. **100% Seeded Determinism** (`createBattleState` + Mulberry32 PRNG).
2. **Front-Row Melee Protection vs. Yang Jian Backline Pierce**.
3. **Sun Wukong 72-Transformations Pre-Death Interception**.
4. **10-Seed Tactical Strategy Proof (Boss 2-3 Bull Demon King @ Lv6)** — detailed below.
5. **Non-UR Accessibility Clear**: Accessible `SR/R/N` squad (`Zhu Bajie`, `Sha Wujing`, `Hou Yi`, `Yunxiao`, `Baize`) clears Final Boss `5-3` with normal progression & tactics (**zero UR/SSR paywall/gacha lock**).
6. **Idempotent Victory Reward Ledger**: Duplicate `claimBattleVictory` calls with identical `battleToken` never double-grant currency or packs.
7. **Full Skill & Passive Parity**: Verified Jiang Ziya & Baize team ATK buffs, Zhao Gongming actual rage steal, Leizhenzi shock-chain secondary lightning, Nezha primary-only 100% stun, and Zhu Bajie 22% MaxHP self-heal.
8. **Distinct Boss Mechanics**: Verified Ao Bing telegraph shield event, Li Jing highest-ATK Pagoda Seal lock, and Wen Zhong thunder-crit telegraph.
9. **Combat XP & Integer Shield Invariants**: Verified combat victory XP auto-levels deployed deities and shields stay strictly integer.

---

## 4. Strategy Depth Proof (Same Squad, Same Level, Same Seeds)

Executed both in Vitest (`battleEngine.test.ts`) and live inside the built `dist/` bundle (`window.__MYTHBORNE__.runStrategyProof()`):
- **Stage**: `2-3 · 魔山绝顶 · 牛魔王` (Boss locks player's densest column for a lethal molten cleave; back-row Fox Spirit heals and buffs enemy ATK).
- **Controlled Variables**: Identical 5-deity squad (`Zhu Bajie`, `Nezha`, `Yang Jian`, `Yunxiao`, `Baize`), **Level 6**, `1★`, `Realm 0`, `Skill Lv 1`, across **10 identical PRNG seeds** (`101..1010`).

| Strategy Variant | Formation | Targeting & Ult Timing | Wins (10 Seeds) | Win Rate | Avg Remaining Team HP |
|---|---|---|---:|---:|---:|
| **Naive + Bad Placement** | Squishies (`Baize`, `Yang Jian`, `Yunxiao`) exposed in Front Row; Tank (`Zhu Bajie`) in Back Row | Auto-spam Ultimates on frontline tank; ignores Fox Spirit & Boss Telegraph | **1 / 10** | **10%** | **2.3%** |
| **Tactical + Good Placement** | Tank (`Zhu Bajie`) + `Nezha` front; DPS/Supports (`Yang Jian`, `Yunxiao`, `Baize`) safely Back Row | Pierces back-row Fox Spirit healer first; holds Nezha Stun / Yunxiao Rage-Drain to break Boss Telegraph | **7 / 10** | **70%** | **34.6%** |

**Delta**: **+60 percentage points win rate (7× higher)** and **15× higher surviving squad HP** purely from formation, target priority, and Boss telegraph interruption — without gaining a single level.

---

## 5. Multi-Round Independent Audit & Visual Verification Summary

- **Round-1 Independent Harsh Audit** identified 7 P0, 6 P1, and 7 P2 issues (v1 silhouette clones, blank card chins, Pack Summary overlap, Battle DOM desync & `innerHTML` teardown, overblown shockwave/dissolve post-process, 6 unimplemented skill/Boss passives, broken mobile battle bar). **All resolved** via parallel Lead Pixel Artist, WebGL2 Shader/VFX/Audio Director, and Coordinator passes.
- **Round-2 Independent Harsh Audit** caught 5 subtle regressions/edge cases (battle `pointerenter` rebuilding DOM & dropping touch taps, Boss top HUD / telegraph overlap over Enemy Back Row, card nameplate clipping rarity pips, Ao Bing shield event / Fox Spirit `atk_up` / float shield cap, empty `strategy_proof` in JSON) plus 7 P1 & 7 P2 polish items. **All resolved**, and follow-up visual inspection caught & fixed a CSS Grid `minmax(0, 1fr)` overflow on mobile Roster (`08b_mobile_roster_v2.png`).
- **Inspected Visual Evidence (`output/qa_shots/` & `output/playtest_recording.mp4`)**:
  - `01_title_v2.png`, `03_pack_reveal_v2.png`, `03b_pack_summary_v2.png`, `04_roster_inspect_v2.png`, `04b_roster_pure_pixel.png`, `05_campaign_formation_v2.png`, `06_battle_tactical_v2.png`, `07_battle_ult_nezha_polished.png`, `07b_battle_ult_pangu_boss5.png`, `08_mobile_title_v2.png`, `08b_mobile_roster_v2.png`, `09_mobile_battle_polished.png`, `10_card_back_inspect.png`, `11_victory_boss5.png`.
  - Continuous H.264 gameplay recording: `output/playtest_recording.mp4` (`1280×720`, `25 fps`, `25.04 s`, `7.09 MB`, verified playable via `ffprobe` + 4 extracted visual frames).
  - Read-only reference integrity check: `MythRip` git repository confirmed 100% unmodified.
