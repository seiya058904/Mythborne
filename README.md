# Mythborne (`《洪荒神话 · 封神录》`) — V2 Flagship Edition

A flagship pixel-art tactical deck-play & automatic turn-based arena RPG inspired by Chinese traditional mythology (*Honghuang*, *Journey to the West*, *Investiture of the Gods*). Built in pure **TypeScript + Single-Context Multi-Pass WebGL2 (GLSL 300 es) + Layered Web Audio** with **zero runtime framework dependencies**.

---

## Core V2 Flagship Pillars

- **Collector-Grade Pixel Art V4 (32 Playable Deities + 5 Bosses + 6 V4 Enemies + 24 Relics + 44 Battle Props)**:
  - All 43 characters across 3 Daoist Paths (**Martial 武道 / Immortal 仙法 / Mystic 玄道**) feature refined `96×112` 3/4 heroic pixel portraits with calibrated **4-channel physical Material Masks** (`R=metal`, `G=jade/holo`, `B=emissive`, `A=3-tier parallax depth`) and **Pure Pixel inspection mode (`关光效验像素`)**.
  - **4-Tier Spiritual Treasure Art Architecture**: Postnatal (`后天灵宝` matte bronze-jade, zero outer glow), Innate (`先天灵宝` violet-cloud aura), Supreme (`先天至宝` carved vermilion-gold with ~3.5s platinum sweep), and Chaos (`混沌至宝` abyssal obsidian + 1px sharp prism rim + corner star flares), plus the independent **Merit (`功德`)** seal badge (`#FCEBA6`). Native `96×112` museum card framing with interior-only 3D depth parallax.
  - **44 Bespoke Battle Pixel Props & 5 Xuan-Mo HD-2D Arenas**: Real pixel Wind-Fire Wheels, Fire-Tipped Spear, Huntian Silk, Golden Third Eye, Tri-Pointed Glaive, Xiaotian Hound, Five-Colored Stones, Four Immortal-Slaying Swords, Jingu Bang, Pangu Axe, Chaos Lotus, Sun Bow & Arrow, Immortal-Slaying Flying Knife, White Gourd, Samadhi Fire Lotus, Banana Fan, Taiji Scroll, Fuxi Guqin, Willow & Dew Vase, Cosmos Sleeve, Xingtian Shield & Axe, Sea-Calming Pearl, Golden Dipper, Nine-Dragon Fire Hood, Wind-Thunder Wings, Seven-Tier Pagoda, Golden Bell, Talisman Seal, Guardian Seal, and 3 ground Formation Array sigils on `#12131A`–`#1B1822` 3-layer parallax battlefields.
- **Decoupled Battle Choreography & Slay-the-Spire-2–Caliber Continuous Card Flight**:
  - **Continuous Card Feel**: Staggered spring deal-in from the Draw Pile, real-time 3D hover tilt & pointer-tracking glare sheen, elastic neighbor parting, pitch-stepped pentatonic hover chimes, live **curved SVG cubic Bezier targeting arcs** linking lifted cards directly to auto-selected targets/anchors, and **continuous Card-to-Light Flight** (`cardFlight.ts`) streaming directional GPU pixel sparks & fading phantoms seamlessly into arrival impact bursts.
  - **Loop**: Public Enemy Intents (`lock_unit / lock_slot / lock_col / lock_row / all_allies` + fallback rules) → Player Spirit (`4/round`), Draw & Upward-Drag Fan Hand Play (zero manual enemy aiming; auto-highlights targets, array anchor, reposition pairs & action overrides) → Execute Arena (`开阵演武`) → Automatic Team Arena → Enemy Execution → Round-End Resolution.
  - **Default `1×` Showcase Speed** (with `2×` & `Turbo` toggles, 100% speed-invariant deterministic resolution & causal HUD presentation sync): snappy `0.65s` regular moves vs. `1.8–2.5s` 4-beat cinematic Ultimates, Deity Exclusives, Treasure Manifestations, Array Breaks & Guardian Flips with charge-up ground lighting, camera focus, calligraphy banners, hitstop frames, and BGM ducking.
  - **5 Combat Card Categories**: Deity Exclusive Cards (override regular/ult action while preserving rage; sealed on death, unsealed on revive), Treasure Active Cards (passives remain active all battle after exhaust), Universal Arts, Formation Arrays (bound to anchor deity — move-safe, triggers backlash on anchor death/break), and Reactive Guardians (1 armed per side; explicit Boss immunity fallback).
  - **3-Path Treasure Resonance (`3-0-0` / `2-1-0` / `1-1-1`) & 18 Secret Scrolls**: Build a tight 12-card battle deck (`5 Deities + 3 Treasures + 4 Scrolls`) with up to 5 one-click Squad Presets and full legacy V1→V2 save migration.
- **Refined Audio Pipeline**:
  - Local 8-bit BGM integration (non-battle *Littleroot Town 8-bit*, battle/Boss *Yungong Xunyin 8-bit*, isolated cleanly from public builds via `MYTHBORNE_PUBLIC_BUILD=1` with original pentatonic fallback), `DynamicsCompressorNode` mastering bus, 6-voice priority SFX pool, and automatic BGM ducking during cinematic highlights.

---

## Quick Start / 运行说明

### Option 1: Run the Pre-Built Production Bundle (`dist/` or `Mythborne-web-build.zip`)

```bash
# Python 3 static server
python -m http.server 4173 --directory dist

# Or Vite preview
npm run preview
```

Open **<http://127.0.0.1:4173>** in a WebGL2-capable browser (Chrome, Edge, Firefox, Safari).

### Option 2: Build, Test & Regenerate Pixel Art from Source

```bash
npm install
npm run dev          # Live dev server (http://localhost:5173)
npm test             # Deterministic engine, edge-case, migration & strategy proof suite
npm run build        # Local production build (tsc --noEmit && vite build)
npm run art          # Regenerate all 43 V4 characters, 24 treasures, 44 props, 5 arenas & CC0 FX
```

To generate a public-safe build excluding personal local BGM files (automatically falling back to original pentatonic procedural BGM):

```powershell
$env:MYTHBORNE_PUBLIC_BUILD="1"; npm run build
```

### Keyboard Shortcuts (Desktop)

- `Space`: Trigger **Execute Arena (`开阵演武`)**, fast-forward current choreography, or advance pack reveal
- `Esc`: Close modals / Unit Inspector
- `F3`: Toggle live Performance HUD (`FPS / Avg / P95 / P99 / >33ms`)

---

## Project Architecture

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
│       ├── handFan.ts                # Slay-the-Spire-2 curved fan hand, 3D hover tilt & deal springs
│       ├── app.ts                    # 6 unified screens, causal HUD presentation sync & zero-desync overlays
│       └── styles.css                # Xuan-Mo lacquer responsive desktop & mobile stylesheet
├── scripts/                          # Pixel Art V4 builders & Playwright QA/video harnesses
├── THIRD_PARTY_LICENSES.md           # Full provenance & local audio isolation ledger
├── VERIFICATION_REPORT.md            # Formal V2 QA, baseline comparison & strategy proof report
└── HANDOFF.md                        # Living engineering & multi-agent handoff log
```
