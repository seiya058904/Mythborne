# Third-Party Licenses, Audio Isolation & Upstream Provenance

Mythborne (`《洪荒神话 · 封神录》`) is an original web game built in TypeScript + WebGL2 + Web Audio.
All 43 character portraits (32 playable deities, 5 Bosses, 6 enemies), 24 4-tier Spiritual Treasures, 44 battle weapon/avatar/array pixel props, 5 Xuan-Mo HD-2D 3-layer battlefields, booster packs, card back, WebGL2 shaders (except CC0 algorithms listed below), battle engine, choreographer, continuous card-flight UI, and procedural audio synthesis are authored originally for this project.

---

## 1. Local Personal-Use BGM Tracks (Strictly Isolated from Public Distribution Builds)

For local personal builds & demonstration playback only, two user-supplied local audio files were transcoded and loudness-normalized into `public/assets/bgm/`:
- `public/assets/bgm/bgm_menu.m4a`: Non-battle BGM transcoded from local file `【8bit音乐改编】宝可梦-未白镇 (8-bit ver.)_Pokémon-Littleroot Town (8-bit ver.) FC红白机风格BGM_音频.mp4`.
- `public/assets/bgm/bgm_battle.m4a`: Battle/Boss BGM transcoded from local file `自制8bit音乐：云宫迅音（波形同步）_音频.mp4`.
- *(Evaluated & rejected)*: Local file `关大洲 《象王行（特别版）》` was tested via `scripts/try_xiangwang_8bit.py`; because dense orchestral polyphony degraded under 8-bit resynthesis (`tonal_concentration 0.7805` vs native 8-bit `0.9362`), its temporary output was deleted and NOT shipped.

**Public Build Isolation**: Because public redistribution rights for these local music tracks are unverified, `vite.config.ts` implements `isolateLocalBgmForPublicBuild()` and injects `__MYTHBORNE_PUBLIC_BUILD__`: running with `MYTHBORNE_PUBLIC_BUILD=1` strips `dist/assets/bgm/` completely, and `SoundEngine` directly initializes Mythborne's 100% original procedural Chinese pentatonic guzheng & temple drone soundtrack with zero HTTP 404 requests and zero errors.

---

## 2. OpenDuelyst (CC0-1.0 Universal) — Selective Reuse & Porting

- **Repository**: <https://github.com/open-duelyst/duelyst> (`df697549cad25dae6f7a2a863989e2e380841a5b`)
- **License**: Creative Commons Zero v1.0 Universal (`CC0-1.0`, verified in upstream `LICENSE`).
- **Ported / Extracted**:
  1. Shader math concepts ported & upgraded to GLSL 300 es in `src/render/shaders.ts` (`ShockwaveFragment`, `Distortion`, `Refraction`, `Fresnel`, `RadialBlurFragment`, `VoronoiPrismaticFragment`).
  2. Repacked Pixel-Art VFX Animation Atlas (`public/assets/fx_atlas.png` + `fx_atlas.json`, 158 frames across 14 FX clips).
  3. Curated SFX base samples (`public/assets/sfx/*.m4a`, 24 files, processed through Mythborne's mastering compressor, lowpass shaping & layered procedural synth envelopes).

---

## 3. Read-Only References (Zero Copy Policy Verified)

- **MythRip** (`D:\xia zai\AI project\Project in Iteration\MythRip`, commit `0001a7c58ea964c04a0f56f90e2f8d89132874df`): Strictly read-only & untouched. Zero assets, sprites, audio, fonts, or GDScript copied; only conceptual principles (3D tilt card rendering, foil tear pacing, shader warm-up & PerfGuard) were independently engineered in TypeScript/GLSL 300 es.
- **Ancient Beast** (AGPL-3.0 code / CC BY-SA 4.0 art): Conceptual study only; zero code or assets copied.

---

## 4. Development Tooling (Build-Time Only; Zero Runtime Dependencies)

- **Vite** (MIT License), **TypeScript** (Apache-2.0 License), **Vitest** (MIT License).

## 5. Chinese display lettering

The local Ma Shan Zheng WOFF2 subset is copyright 2018 The Ma Shan Zheng Project Authors. It was served by [Google Fonts](https://fonts.google.com/specimen/Ma+Shan+Zheng) for the game's Chinese headings and ability names. Its [SIL Open Font License 1.1](public/assets/type/OFL.txt) ships alongside it. The game makes no requests to a font service.
