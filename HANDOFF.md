# Mythborne (《洪荒神话 · 封神录》) — Living Engineering Handoff

> **Last Updated**: 2026-12-24 (Round-1 Flagship Elevation Completed & Verified; Round-2 Independent Harsh Audit In Progress)
> **Workspace**: `D:\xia zai\AI project\Project in Iteration\Mythborne`
> **External References (Read-Only / Outside Repo)**:
> - OpenDuelyst (`CC0-1.0`): `D:\xia zai\AI project\Mythborne-Refs\duelyst` (`df697549cad25dae6f7a2a863989e2e380841a5b`)
> - AncientBeast (`AGPL-3.0`, design study only): `D:\xia zai\AI project\Mythborne-Refs\AncientBeast` (`12946c2446ac680112aaadcaf67907e7c5bef349`)
> - MythRip (`Read-Only`, design study only): `D:\xia zai\AI project\Project in Iteration\MythRip` (`0001a7c58ea964c04a0f56f90e2f8d89132874df`)

---

## 1. Key Architecture & Technical Decisions

- **Tech Stack**: Pure TypeScript + Vite + Single-Context Multi-Pass WebGL2 (GLSL 300 es) + Hybrid Web Audio API. **Zero heavy runtime dependencies** (`dist/` JS 259.55 KB / **79.04 KB gz**, CSS 21.43 KB / 5.53 KB gz; cold start **49–61ms** on desktop Chrome ANGLE D3D11).
- **Single Full-Viewport WebGL2 Canvas (`#stage-canvas`) + Per-Frame GPU-Synced DOM Overlay (`#ui-layer`)**:
  - Zero per-frame `gl.getUniformLocation(...)` calls (all 6 shader programs cache uniform handles once in `initPrograms()`).
  - Multi-pass pipeline in `src/render/glEngine.ts` + `src/render/shaders.ts`:
    1. Pass 1: Bayer-dithered ink/aurora backdrop OR **3-layer Octopath HD-2D parallax battlefields** (`_far`, `_mid`, `_fg` with transparent combat center).
    2. Pass 2: Batched radial ground lights (`FX_BATCH` mode 1).
    3. Pass 3: Grounded rounded-card 3D drop shadows (width tracks `cos(flip + tiltX)`) + 3D-tilting collectible cards (`CARD_VS`/`CARD_FS`, 4-channel physical material masks: `R=metal`, `G=mythic prism/Voronoi holo`, `B=pulsing emissive runes`, `A=parallax depth relief`, 3D metallic edge bevel catchlights, `u_noLight` pure-pixel verification mode, `u_alpha` dash afterimage ghosts, `u_danger` pulsing Boss-telegraph hazard rim, rarity-reactive rotating-Bagua Card Back, smooth organic `fbm2` ember burn-wipe dissolve) & 3-stage procedural foil pack tear (`PACK_FS`).
    4. Pass 3b: Transparent-center 3rd foreground parallax framing layer (`{scene}_fg.png`).
    5. Pass 4: OpenDuelyst CC0 animated pixel FX atlas (`fx_atlas.png`, 158 frames) + Instanced Hard-Pixel VFX Batch (`FX_BATCH`, up to 2,048 quads/call: sparks, rings, Bagua halos, lightning, void-sheathed Creation Rift beams, Huntian Silk ribbons, 5-band flames).
    6. Pass 5: OpenDuelyst CC0 Screen-Space Chromatic Spatial Refraction Shockwaves (`0.017` refract / `0.0036` chroma) + Focal-Protected Radial Zoom Blur (`<=0.32`) + Dynamic `gl.NEAREST` crisp pass when idle (`POST_PROCESS_FS`).
  - Zero-Desync Battle Overlay Sync: `syncBattleOverlaysFrame()` updates `.unit-overlay` GPU `translate3d + rotate + scale`, trailing HP ghost bars, shield/rage bars, and Boss Top Health Banner per-frame without destroying DOM nodes on rapid damage/heal ticks.
- **Decoupled Pure Deterministic Battle Engine (`src/engine/battleEngine.ts`)**:
  - 100% synchronous pure TypeScript with seeded Mulberry32 PRNG — rule resolution NEVER waits on animation frames.
  - Complete tactical parity with all Chinese skill/passive descriptions (verified by 9 unit tests): Jiang Ziya & Baize Ult team ATK buffs (`allyStatuses`), Leizhenzi Ult shock-chain lightning, Zhao Gongming actual rage steal (`rageSteal`), Nezha Ult primary-only 100% stun (`primaryOnly`), Bajie/Pangu MaxHP self heal/shield, and all 5 Chapter Boss distinct passives & telegraphs (`boss_dragon_scale`, `boss_bull_rage`, `boss_pagoda_seal`, `boss_thunder_lord`, `boss_chaos_core`).
  - Exports pure `previewSkillTargets()` single-source-of-truth helper for real-time AoE footprint, Five-Element advantage, Column +12% alignment, Shield-Breaker, and estimated damage hover previews.
- **Offline Local Save & Progression (`src/engine/saveManager.ts`, `src/engine/progression.ts`)**:
  - 3 independent localStorage slots with two-step reset confirmation, idempotent `battleToken` reward ledger, combat victory XP auto-leveling for deployed deities, full growth (Level 1–50, 1★–5★, 5 Realms, Skill Lv1–5), 3 pack tiers with anti-spoiler pity & collection counters during pack flips, and free-pack tier auto-advance.
- **Hybrid Web Audio Engine (`src/audio/soundEngine.ts`)**:
  - 24 CC0 OpenDuelyst SFX (4-worker batched preload) + thematic `playSkillSfx()` across all 23 `SignatureVfxId`s + tactile foil-tear `playRipScratch()` + 3-mood BGM (`menu` / `battle` / `boss`) with warm low-pass pentatonic drone pad, plucked guzheng overtones, and Boss double war-drum ostinato + live Master/SFX/BGM volume sliders in Settings.

---

## 2. Verified Milestones & Subagent Contributions

| Milestone | Status | Verified Metrics / Evidence |
|---|---|---|
| Research & License Audit (MythRip, OpenDuelyst, AncientBeast) | DONE | Commit SHAs & license boundaries audited in `THIRD_PARTY_LICENSES.md` |
| **Round-1 Subagent 1: Independent Harsh Product Auditor** (`research`, `inherit`) | DONE | Identified 7 P0, 6 P1, 7 P2 defects across v1 screenshots & code — ALL addressed in Round 1 |
| **Round-1 Subagent 2: Lead Pixel Artist & Scene Director** (`self`, `inherit`) | DONE | Upgraded all 27 `96x112` portraits to 3/4 heroic scale + cel clusters + elemental rim light + clean 4-ch masks; upgraded all 5 arenas to velvety low-key HD-2D 3-layer parallax (`_far/_mid/_fg`, verified `fg center max alpha == 0`); polished 3 foil packs & Taiji Bagua card back |
| **Round-1 Subagent 3: WebGL2 Shader, VFX & Audio Director** (`self`, `inherit`) | DONE | 0 per-frame `getUniformLocation`, 6/6 GLSL 300 es shaders verified in Chromium, 3D edge bevels + burnished SSR gold + strict UR holo + rarity Card Backs + smooth `fbm2` burn dissolve + tamed shockwave/radial blur + 5 bespoke Boss Ultimates + distinct Skill vs Ult VFX + 3-mood BGM & `playSkillSfx` |
| **Round-1 Coordinator Integration: Engine + UI/UX + Mobile** | DONE | Fixed all P0-4 engine/skill discrepancies, added `previewSkillTargets`, combat XP, 0-desync per-frame battle HUD sync, engraved card nameplates, unobstructed Pack Summary, smooth 3D pack flip + anti-spoiler, Formation portraits + 2×3 Enemy Preview + Drag-Drop + Auto-Form, In-Battle Unit Inspector + Boss Top Banner + Telegraph Danger Lock + Hover Preview + Safe 2-Click Ult Confirm + Mobile 2-row Battle HUD + Volume Sliders + Shortcuts |
| **Round-1 Build, Unit Tests & Full Chrome Acceptance QA** | **PASS** | `npm run build`: **0 errors (230ms, 79.04 KB gz)**; `npm test`: **9/9 PASS** (Strategy Proof Boss 2-3 @ Lv7: `naive+badPos=3/6 hpSum=1.17 vs tactical+goodPos=5/6 hpSum=2.42`); Chrome RX 7900 XT QA: **0 errors, 0 failed requests, 6/6 functional checks PASS**, Cold Start **61ms / 309.9 FPS**, First Ult **307.3 FPS / P95 3.2ms**, Full-Board 5-Ult Chain **320.0 FPS / P95 3.2ms / 0 long frames**, Repeated 3x **319.5 FPS / 5.9 MB heap**, Simulated Mobile `390x844 DPR2` **304.3 FPS / P95 3.2ms / P99 6.3ms**; continuous recording `output/playtest_recording.mp4` (`7,003 KB`) |
| **Round-2 Independent Harsh Product Audit** | **IN PROGRESS** | Auditing all v2 screenshots, telemetry, and newly added UI/combat interactions (already spotted minor top-row overlap on `06_battle_tactical_v2.png` between `.boss-hud-strip`/`.telegraph-banner` and Enemy Back Row + `.target-preview-pill` z-index layering) |
| Final Packaging & Deliverables | PENDING | Round-2 fixes -> regression QA -> `README.md`, `VERIFICATION_REPORT.md`, final `HANDOFF.md`, clean distributable `Mythborne-web-build.zip`, verify `MythRip` clean |

---

## 3. Known Minor Visual Polish Items Already Spotted for Round-2 Fix

1. **`06_battle_tactical_v2.png` Boss Top Banner + Telegraph Banner vertical overlap**: Stacking `.boss-hud-strip` + `.telegraph-banner` beneath `.battle-top-bar` overlaps the top of Enemy Back Row cards (`青丘妖狐` & `雷部神卫`), and `.unit-inspector-drawer` slightly clips the right side of `.telegraph-banner`.
2. **`06_battle_tactical_v2.png` Target Hover Preview z-index**: `.target-preview-pill` on a Front-Row enemy sits visually behind the Enemy Back-Row sibling `.unit-overlay`; elevate hovered/targeted `.unit-overlay` `z-index` (or render preview pill in a top-most overlay slot).
3. **`07b_battle_ult_pangu_boss5.png` Ult Banner vs Boss Top Banner**: Hide `.boss-hud-strip` while `.ult-banner` is displaying so they never collide at `top: 52px`.
4. **`08_mobile_title_v2.png` Card Nameplate Padding**: Tighten `.card-plate` font/padding slightly on `<900px` so it leaves generous breathing room before the rarity pips.

---

## 4. Hard Boundaries & Git State

- **Local Git**: Committed verified Milestone 1 locally (NEVER push to remote, NEVER deploy publicly).
- **Read-Only Protection**: NEVER modify `MythRip` (`D:\xia zai\AI project\Project in Iteration\MythRip`) or `D:\xia zai\AI project\Mythborne-Refs\*`.
- **Subagent Rule**: Max 2 concurrent subagents, always `Model: "inherit"`.
