# Third-Party Licenses, Audio Isolation & Upstream Provenance

Mythborne (`《洪荒神话 · 封神录》`) is an original web game built in TypeScript + WebGL2 + Web Audio.
The V3 character atlas has 63 original pixel portraits. There are 26 playable heroes in two forms and 11 enemy or boss portraits. The 24 four-tier treasures, weapons, avatars, arrays, scroll insignia, five layered battlefields, sanctum, card back, gameplay code, choreography and procedural music were made for this project. See section 2 below for the specific OpenDuelyst shader techniques, effects and sound assets used in the game.

The [updated roster](docs/hero-trial.md) uses original AI-assisted pixel art created for this project. The native portraits, masks, battle figures and foreground hand layers for Sun Wukong and Nezha are stored in `art/hero-trial/`. The other 24 heroes and 11 campaign opponents use `art/deities/`.

The V3 interface combines original AI-assisted artwork created specifically for this project with procedural pixel and material work. Dedicated source sheets under `public/assets/ui/` supply lacquer, brush strokes, silk, reliefs, seals, title lettering, weapons, treasure cases and shrine architecture. The game composes the controls, text, cards, individual layers and animations at runtime. Commercial game footage and full-screen design studies used during development are excluded from the game and offline archive.

V5 adds four original AI-assisted WebP assets in `public/assets/ui/`. The `daoyuan` icon and `omensEast`, `omensWest` and `immortals` landscape sheets were made for Mythborne. V5 also revises 27 portrait paintings and the ascended Pangu battle figure using original project art and AI-assisted redraws. The game uses locally prepared masks and procedural animation. See [generation and scene notes](docs/v5-art.md). External study material is excluded.

V6 uses 27 new sheets and 64 battle close-ups under `public/assets/ui/`. These are original AI-assisted illustrations produced for Mythborne using the project's own character designs. The sound bank `public/assets/sfx/legends.m4a` contains 32 effects edited from new AI-generated sound recordings for this project. Only the processed game resources are included in the player builds. The original artwork, sound masters, prompts and review footage remain separate.

---

## 1. Background music

The project owner supplied the two 8-bit arrangements and confirmed permission to distribute them with the game. The arrangements and underlying compositions remain the property of their respective rights holders.

- `public/assets/bgm/bgm_menu.m4a`: Non-battle BGM transcoded from local file `【8bit音乐改编】宝可梦-未白镇 (8-bit ver.)_Pokémon-Littleroot Town (8-bit ver.) FC红白机风格BGM_音频.mp4`.
- `public/assets/bgm/bgm_battle.m4a`: Battle/Boss BGM transcoded from local file `自制8bit音乐：云宫迅音（波形同步）_音频.mp4`.

---

## 2. OpenDuelyst (CC0-1.0 Universal) — Selective Reuse & Porting

- **Repository**: <https://github.com/open-duelyst/duelyst> (`df697549cad25dae6f7a2a863989e2e380841a5b`)
- **License**: Creative Commons Zero v1.0 Universal (`CC0-1.0`, verified in upstream `LICENSE`).
- **Ported / Extracted**:
  1. Shader math concepts ported & upgraded to GLSL 300 es in `src/render/shaders.ts` (`ShockwaveFragment`, `Distortion`, `Refraction`, `Fresnel`, `RadialBlurFragment`, `VoronoiPrismaticFragment`).
  2. Repacked Pixel-Art VFX Animation Atlas (`public/assets/fx_atlas.png` + `fx_atlas.json`, 158 frames across 14 FX clips).
  3. Curated SFX base samples (24 files under `public/assets/sfx/`, excluding `legends.m4a`, processed through Mythborne's mastering compressor, lowpass shaping & layered procedural synth envelopes).

---

## 3. Read-Only References (Zero Copy Policy Verified)

- **MythRip** (`D:\xia zai\AI project\Project in Iteration\MythRip`, commit `0001a7c58ea964c04a0f56f90e2f8d89132874df`): Strictly read-only & untouched. Zero assets, sprites, audio, fonts, or GDScript copied; only conceptual principles (3D tilt card rendering, foil tear pacing, shader warm-up & PerfGuard) were independently engineered in TypeScript/GLSL 300 es.
- **Ancient Beast** (AGPL-3.0 code / CC BY-SA 4.0 art): Conceptual study only; zero code or assets copied.

---

## 4. Development Tooling (Build-Time Only; Zero Runtime Dependencies)

- **Vite** (MIT License), **TypeScript** (Apache-2.0 License), **Vitest** (MIT License).

## 5. Chinese display lettering

The two local Ma Shan Zheng WOFF2 subsets are copyright 2018 The Ma Shan Zheng Project Authors. They were served by [Google Fonts](https://fonts.google.com/specimen/Ma+Shan+Zheng) for the game's Chinese headings and ability names. The [SIL Open Font License 1.1](public/assets/type/OFL.txt) ships alongside both files. The game makes no requests to a font service.
