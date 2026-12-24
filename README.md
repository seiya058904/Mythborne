<p align="center">
  <a href="https://seiya058904.github.io/Mythborne/">
    <img src="docs/media/cover.png" width="100%" alt="Mythborne title screen featuring Xuan-Mo lacquer UI and a 3D parallax pixel-art Nezha portrait" />
  </a>
</p>

<h1 align="center">Mythborne</h1>

<p align="center"><sub>《洪荒神话 · 封神录》 — V2 Flagship Edition</sub></p>

<p align="center">
  <strong>32 deities. 24 four-tier treasures. 44 pixel battle props. Zero runtime frameworks.</strong>
</p>

<p align="center">
  A pixel-art tactical deck-play &amp; automatic turn-based arena RPG inspired by Chinese mythology<br />
  (<em>Honghuang</em>, <em>Journey to the West</em>, <em>Investiture of the Gods</em>), built with pure<br />
  TypeScript, single-context multi-pass WebGL2 (GLSL 300 es), and layered Web Audio.
</p>

<p align="center">
  <a href="https://seiya058904.github.io/Mythborne/"><strong>▶ Play in Your Browser</strong></a>
  &nbsp;·&nbsp;
  <a href="#visual-showcase">🖼️ Showcase</a>
  &nbsp;·&nbsp;
  <a href="#core-features">⚔️ Features</a>
  &nbsp;·&nbsp;
  <a href="#controls">⌨️ Controls</a>
  &nbsp;·&nbsp;
  <a href="#run-locally">⚙️ Run Locally</a>
</p>

<p align="center">
  <sub>32 DEITIES &nbsp;·&nbsp; 5 BOSSES &nbsp;·&nbsp; 24 TREASURES &nbsp;·&nbsp; 18 SECRET SCROLLS &nbsp;·&nbsp; 44 PROPS &nbsp;·&nbsp; 5 HD-2D ARENAS</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Play-Browser-d9a441?style=flat-square&labelColor=18151d" alt="Play in the browser" />
  <img src="https://img.shields.io/badge/WebGL-2%20(GLSL%20300%20es)-5fd6b2?style=flat-square&labelColor=18151d" alt="WebGL2 GLSL 300 es" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-7cc4ff?style=flat-square&labelColor=18151d" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Vite-6-c9b6ff?style=flat-square&labelColor=18151d" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Dependencies-0%20runtime-e88a6a?style=flat-square&labelColor=18151d" alt="Zero runtime dependencies" />
</p>

---

> **Read the enemy intent. Drag your cards along curved Bezier arcs. Watch the formation erupt.**
>
> Assemble a 12-card tactical battle deck (5 Deities, 3 Spiritual Treasures, and 4 Secret Scrolls) across three Daoist Paths (**Martial 武道 / Immortal 仙法 / Mystic 玄道**). Spend Spirit to play Deity Exclusives, Treasures, Arrays, and Reactive Guardians from a responsive fan hand, then trigger **Execute Arena (`开阵演武`)** to watch decoupled, choreography-driven turn-based combat unfold with hitstop frames, camera focus, calligraphy banners, and procedural Chinese pentatonic sound.

<a id="visual-showcase"></a>
## 🖼️ Visual Showcase

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/battle-card-arc.png" alt="Curved Bezier targeting arc and fan hand during tactical card play" />
      <p align="center"><sub><strong>Tactical Fan Hand &amp; Bezier Arcs</strong> — live targeting preview, Spirit cost, and reactive Guardians</sub></p>
    </td>
    <td width="50%">
      <img src="docs/media/battle-spectacle.png" alt="Nezha exclusive skill choreography with calligraphy banner and ground array sigil" />
      <p align="center"><sub><strong>1× Choreographed Arena</strong> — calligraphy banners, formation sigils, hitstop, and pixel VFX</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/treasures-chaos.png" alt="Chaos Bell four-tier spiritual treasure museum framing" />
      <p align="center"><sub><strong>24 Four-Tier Treasures</strong> — Postnatal, Innate, Supreme, and Chaos tiers with Merit seals</sub></p>
    </td>
    <td width="50%">
      <img src="docs/media/roster-32.png" alt="32 playable deities roster with 3D parallax portraits" />
      <p align="center"><sub><strong>32 Playable Deities</strong> — 96×112 pixel portraits with 4-channel physical material masks</sub></p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/media/mobile-battle.png" width="32%" alt="Mobile responsive portrait layout during battle" />
</p>
<p align="center"><sub>Responsive mobile viewport layout (<code>390×844 DPR 2</code>, zero horizontal overflow; tested in browser emulation)</sub></p>

<a id="core-features"></a>
## ⚔️ Core Features

- **Collector-Grade Pixel Art V4** — 43 characters (32 playable deities + 5 Bosses + 6 enemies), 24 four-tier Spiritual Treasures, 44 battle weapon/avatar/array pixel props, and 5 Xuan-Mo HD-2D 3-layer parallax battlefields with calibrated 4-channel Material Masks (`R=metal`, `G=jade/holo`, `B=emissive`, `A=3-tier parallax depth`) and **Pure Pixel inspection mode (`关光效验像素`)**.
- **Four-Tier Treasure System & 3-Path Resonance** — Postnatal (`后天灵宝`), Innate (`先天灵宝`), Supreme (`先天至宝`), and Chaos (`混沌至宝`), plus Merit (`功德`) seals and distinct `3-0-0` / `2-1-0` / `1-1-1` resonance builds.
- **Continuous Card Feel & Decoupled Choreography** — Staggered spring deal-in, 3D hover tilt, elastic neighbor parting, live SVG cubic Bezier targeting arcs, continuous card-to-light flight trails (`cardFlight.ts`), and speed-invariant deterministic resolution (`1×` / `2×` / `Turbo`).
- **5 Combat Card Categories** — Deity Exclusives (preserve rage, sealed on death), Treasure Actives (passives persist after exhaust), Universal Arts, anchor-bound Formation Arrays (with break backlash), and Reactive Guardians (with transparent Boss immunity fallbacks).
- **Offline Save & Migration** — 3 local save slots, up to 5 squad presets, and automatic legacy V1 → V2 schema migration.
- **Public-Safe Audio Pipeline** — `DynamicsCompressorNode` mastering bus, 6-voice priority SFX pool, BGM ducking, and `MYTHBORNE_PUBLIC_BUILD=1` build-time isolation so public deployments run 100% original procedural Chinese pentatonic BGM with zero HTTP 404s.

<a id="controls"></a>
## ⌨️ Controls

| Action | Control |
| :--- | :--- |
| Play a card | Drag upward (or click) from the curved fan hand |
| Execute Arena (`开阵演武`) / Fast-forward | `Space` or bottom-right button |
| Close modal / Unit Inspector | `Esc` |
| Toggle Performance HUD (`FPS / Avg / P95 / P99 / >33ms`) | `F3` |
| Toggle `1×` / `2×` / `Turbo` or Reduced Motion | Top bar / Settings |

<a id="run-locally"></a>
## ⚙️ Run Locally

```bash
npm install
npm run dev          # Live dev server (http://localhost:5173)
npm test             # Deterministic engine, edge-case, migration & strategy proof suite
npm run build        # Type-check + production build (tsc --noEmit && vite build)
npm run preview      # Preview production bundle (http://localhost:4173)
npm run art          # Regenerate all 43 characters, 24 treasures, 44 props, 5 arenas & CC0 FX
```

To build the public-safe distribution bundle (identical to GitHub Pages, stripping any local personal-use BGM files and activating the original procedural pentatonic soundtrack):

```bash
# macOS / Linux
MYTHBORNE_PUBLIC_BUILD=1 npm run build
```

```powershell
# Windows PowerShell
$env:MYTHBORNE_PUBLIC_BUILD="1"; npm run build
```

<details>
<summary><strong>🏗️ Project Architecture</strong></summary>

```text
Mythborne/
├── src/
│   ├── types.ts                      # Complete V2 domain, card, treasure, array & save types
│   ├── data/
│   │   ├── deities.ts                # 32 playable deities (3 Paths × 3 Actions), 5 Bosses, 6 enemies
│   │   ├── treasures.ts              # 24 4-Tier Treasures, 3-Path Resonance & Treasure Vault packs
│   │   ├── scrolls.ts                # 18 Secret Scrolls (8 Arts, 5 Arrays, 5 Guardians)
│   │   ├── campaign.ts               # 5 Chapters (15 stages, 2-phase Bosses) + Endless Trial
│   │   └── packs.ts                  # Deity booster packs & pity logic
│   ├── engine/
│   │   ├── battleEngine.ts           # Pure deterministic tactical card + auto-arena engine
│   │   ├── progression.ts            # Deity & Treasure upgrade / refine / breakthrough math
│   │   ├── saveManager.ts            # 3-slot offline storage, V1->V2 migration, presets & ledger
│   │   └── __tests__/battleEngine.test.ts
│   ├── render/
│   │   ├── shaders.ts                # 6 GLSL 300 es shaders (3-layer parallax, 4-tier relics, ink/blade FX)
│   │   ├── glEngine.ts               # Multi-pass WebGL2 engine, cached uniforms, PerfGuard
│   │   ├── fxSystem.ts               # Real pixel weapon/avatar/array/treasure VFX orchestration
│   │   └── choreographer.ts          # Independent paced cinematic timeline & camera focus engine
│   ├── audio/
│   │   └── soundEngine.ts            # Mastering compressor, priority SFX pool, BGM crossfade & ducking
│   └── ui/
│       ├── cardFlight.ts             # Curved SVG Bezier targeting arcs & continuous card-to-light flight
│       ├── handFan.ts                # Curved fan hand, 3D hover tilt & deal springs
│       ├── app.ts                    # 6 unified screens, causal HUD presentation sync & overlays
│       └── styles.css                # Xuan-Mo lacquer responsive desktop & mobile stylesheet
├── scripts/                          # Pixel Art V4 builders & Playwright QA/video harnesses
├── docs/media/                       # Captured V2 showcase screenshots
├── THIRD_PARTY_LICENSES.md           # Full provenance & local audio isolation ledger
├── VERIFICATION_REPORT.md            # Formal V2 QA, baseline comparison & strategy proof report
└── HANDOFF.md                        # Engineering handoff log
```

</details>

## 🧪 Verification

- **Unit & Strategy Suite (`npm test`)**: 11/11 deterministic tests covering registry/atlas integrity, seeded replay parity, speed-invariant resolution, front-row protection, Exclusive slot override, Array anchor persistence & backlash, Guardian Boss fallbacks, reusable-card anti-infinite loops, V1 → V2 save migration, idempotent victory rewards, low-rarity (`N/R/SR`) final Boss `5-3` clear, and the 3-Path Resonance matrix.
- **Browser Acceptance**: Verified on Chromium (`1280×720` desktop and simulated `390×844 DPR 2` mobile) with `0` console errors, `0` uncaught page errors, and `0` failed network requests. Full baseline numbers are recorded in [VERIFICATION_REPORT.md](VERIFICATION_REPORT.md).
- **CI / GitHub Pages**: `.github/workflows/pages.yml` runs `npm ci --ignore-scripts`, `npm test`, and `MYTHBORNE_PUBLIC_BUILD=1 npm run build` on every push to `main` before deploying `dist/` to GitHub Pages.

## ⚠️ Known Limitations

- Performance benchmarks were captured on a single desktop GPU (`AMD Radeon RX 7900 XT`, ANGLE D3D11). Mobile metrics come from Playwright viewport emulation rather than a physical handset; runtime `PerfGuard` automatically adjusts quality tiers when frames run long.
- Simplified Chinese is the only in-game UI language.
- Public builds intentionally omit local personal-use BGM files and use the built-in original procedural Chinese pentatonic soundtrack instead (see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)).

## 🎨 Credits and License

Original code, pixel art, shaders, procedural audio, writing, and branding are © seiya058904, all rights reserved; see [LICENSE](LICENSE). Third-party components keep their own licenses: selected shader math concepts, repacked pixel-art VFX atlas, and SFX base samples from [OpenDuelyst](https://github.com/open-duelyst/duelyst) (**CC0-1.0 Universal**). Full attribution and audio isolation details are documented in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).

---

<p align="center">
  <strong>Read the intent. Play your array. Let the heavens tremble.</strong><br />
  <sub>《洪荒神话 · 封神录》</sub>
</p>
