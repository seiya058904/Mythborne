# Third-Party Licenses & Upstream Provenance

Mythborne (`洪荒神话 · 封神录`) is an original web game built in TypeScript + WebGL2 + Web Audio.
All playable deity pixel art, mythic battlefields, booster packs, card back, shaders (except ported CC0 algorithms documented below), battle engine, save system, and UI are authored originally for this project.

Below is the complete provenance ledger of studied references and officially reused CC0-1.0 upstream assets/algorithms.

---

## 1. OpenDuelyst (CC0-1.0 Universal) — Selective Reuse & Porting

- **Repository**: <https://github.com/open-duelyst/duelyst>
- **Verified Commit**: `df697549cad25dae6f7a2a863989e2e380841a5b`
- **License**: Creative Commons Zero v1.0 Universal (`CC0-1.0`, verified in upstream `LICENSE`; audited `app/resources/` and `docs/` for third-party exceptions — none on reused FX/SFX/shaders).
- **What was extracted & ported (zero legacy Cocos2d/client/backend dependencies imported)**:
  1. **Shader Algorithms (ported & upgraded to WebGL2 GLSL 300 es in `src/render/shaders.ts`)**:
     - `app/shaders/ShockwaveFragment.glsl`, `helpers/Distortion.glsl`, `helpers/Refraction.glsl`, `helpers/Fresnel.glsl` -> `POST_PROCESS_FS` screen-space chromatic spatial-refraction shockwaves.
     - `app/shaders/RadialBlurFragment.glsl` -> `POST_PROCESS_FS` impact radial zoom-blur.
     - `app/shaders/VoronoiPrismaticFragment.glsl` -> `CARD_FS` Chebyshev Voronoi crystal diffraction on `G` (holo/jade/crystal) material mask channel.
     - `app/view/fx/BatchLights.js` / `app/shaders/LightingFragment.glsl` -> concepts informing `GlEngine` batched ground-light pass.
  2. **Repacked Pixel-Art VFX Animation Atlas (`public/assets/fx_atlas.png` + `fx_atlas.json`, via `scripts/extract_duelyst_cc0.py`)**:
     - 158 trimmed frames across 14 spritesheets from `app/resources/fx/`: `fx_f2_eightgates_bluelotus`, `fx_bladestorm`, `fx_crossslash`, `fx_fireslash`, `fx_f2_phoenixfire`, `fx_fireimpact`, `fx_explosionyellowelectrical`, `fx_f1_sunbloom`, `fx_bluewatersplash`, `fx_cleanse`, `fx_buff`, `fx_firetornado`, `fx_beamlaser`, `fx_chainlightning`.
  3. **Curated Sound Effects (`public/assets/sfx/*.m4a`, 24 files via `scripts/extract_duelyst_cc0.py`)**:
     - Selected UI, booster-pack, rarity-reveal, attack, and spell SFX from `app/resources/sfx/`.

---

## 2. MythRip (Local Reference — Strictly Read-Only, Design Study Only)

- **Local Path**: `D:\xia zai\AI project\Project in Iteration\MythRip` (never modified or polluted).
- **Verified Commit**: `0001a7c58ea964c04a0f56f90e2f8d89132874df`
- **Rights Audit**: Per `MythRip/THIRD_PARTY_LICENSES.md`, MythRip's sprites, packs, audio, and original shaders derive from third-party commercial game *开卡包-精灵上桌 (KaiKaBao)*, and its `fonts/pixel.ttf` is a 1,596-glyph subset of Fusion Pixel 12px (missing key Honghuang characters).
- **Usage Policy**: **ZERO assets, sprites, audio, fonts, or GDScript files copied.** Only engineering and visual-pacing principles were studied and independently re-engineered in TypeScript/GLSL 300 es:
  - 3D perspective card tilt & pixel-quantized glare/lattice principles (upgraded in Mythborne with bespoke 4-channel physical Material Masks).
  - Multi-stage foil booster pack tear & charge/hitstop/flip reveal cadence.
  - Bayer-dithered pixel backdrop shader concept.
  - `VisualDirector` hero-ducking, `FxBatch` instanced hard-pixel shader batching & `warmUpShaders()`, and `PerfGuard` adaptive quality monitoring.

---

## 3. Ancient Beast (AGPL-3.0 Code / CC BY-SA 4.0 Art — Architecture Study Only)

- **Repository**: <https://github.com/FreezingMoon/AncientBeast>
- **Verified Commit**: `12946c2446ac680112aaadcaf67907e7c5bef349`
- **Usage Policy**: Because upstream uses AGPL-3.0 (code) and CC BY-SA 4.0 (art/audio), **ZERO code and ZERO assets were copied.** Studied purely at the conceptual/architectural level (`src/event_queue.ts`, `src/ability.ts`, `src/damage.ts`, `src/effect.ts`, `src/creature.ts`) to inform our independently written TypeScript engine (`src/engine/battleEngine.ts`):
  - Unified initiative queue & turn preview.
  - Strict damage-resolution trigger ordering & loop-prevention flags (`isCounter`, `isDot`).
  - Pre-death interception hooks (`death_intercept` for Sun Wukong's 72 Transformations & Nuwa's Sky-Mend Undying).

---

## 4. Development Tooling (Build-Time Only; Zero Runtime Dependencies)

- **Vite** (MIT License) — build & dev bundler.
- **TypeScript** (Apache-2.0 License) — static type checking.
- **Vitest** (MIT License) — deterministic unit testing.
