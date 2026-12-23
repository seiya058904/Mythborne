# Mythborne (`《洪荒神话 · 封神录》`)

A flagship 2D pixel-art dynamic collectible-card turn-based RPG web game inspired by Chinese traditional mythology (*Honghuang*, *Journey to the West*, *Investiture of the Gods*). Built from scratch in pure **TypeScript + Single-Context Multi-Pass WebGL2 (GLSL 300 es) + Hybrid Web Audio** with **zero runtime framework dependencies**.

---

## Core Highlights

- **16 Playable Mythic Deities + 5 Distinct Chapter Bosses + 6 Campaign Enemies**:
  - Hand-crafted `96×112` 3/4-scale heroic pixel portraits (`Sun Wukong`, `Nezha`, `Yang Jian`, `Tongtian Jiaozhu`, `Yuanshi Tianzun`, `Zhao Gongming`, `Nuwa`, `Pangu`, `Hou Yi`, `Jiang Ziya`, `Yunxiao`, `Zhu Bajie`, `Leizhenzi`, `Sha Wujing`, `Shiji`, `Baize`) paired with **4-channel physical Material Masks** (`R=metal armor/gold`, `G=jade/Voronoi holo`, `B=pulsing emissive runes/eyes`, `A=3-tier parallax relief depth`).
  - Core pixel art stands cleanly on its own — inspect any card in **Pure Pixel Mode (`关光效验像素`)** with all lighting and shaders disabled while keeping its rarity frame intact.
- **Tactile 3D Collectible Cards & Booster Pack Ritual**:
  - Mouse and touch 3D perspective tilt, metallic beveled edge catchlights, rounded 3D drop shadows tracking card tilt/flip, rarity-reactive rotating Bagua card backs, engraved nameplates, 3-stage procedural foil pack tearing with live tear-seam sparks & metallic audio, smooth 3D spin-flip reveals, and zero-spoiler pity/collection tracking.
- **Octopath HD-2D 3-Layer Parallax Battlefields & Bespoke Signature Ultimates**:
  - 5 distinct mythic arenas (`East Sea Palace`, `Flame Mountain`, `South Heaven Gate`, `Immortal-Slaying Sword Array`, `Primordial Chaos`) rendered with deep low-key perspective flagstones and transparent-center 3-layer parallax (`_far`, `_mid`, `_fg`).
  - Independent signature Ultimate choreographies for every major deity and all 5 Chapter Bosses (e.g., Nezha's sweeping crimson Huntian Silk, Pangu's void-sheathed Creation Rift, Sun Wukong's 72-Transformations clone strikes + giant Jingu Bang, Tongtian's 4 Immortal-Slaying Swords, Luohou's 12-petal Chaos Lotus), dash afterimage ghosts, chromatic screen-space refraction shockwaves, and focal-protected radial blur.
- **Deep 2×3 Turn-Based Tactics & Complete Offline Progression**:
  - Front/Back row protection, Tank Front-Row Fortification (`-18%`), Exposed Squishy Vulnerability (`+18%`), Back-Row AoE Protection (`-20%`), Column Alignment (`+12%`), Taunt & Pierce targeting, Five-Element Counter Cycle (`Metal → Wood → Earth → Water → Fire → Metal`, plus `Thunder` shield-breaker), 4 Faction Synergies, Pre-Death Interception (Sun Wukong & Nuwa), readable Boss Telegraphs with board danger highlights and Stun/Shield-Break/Rage-Drain interruption, real-time Hover Target Preview, and In-Battle Unit Inspector.
  - Full offline local progression across **3 Local Save Slots** (`localStorage`): 3 pack tiers with pity (`5` Epic / `15` Legend+UR), Level 1–50, 1★–5★ Ascension, 5 Realms Breakthrough, Skill Lv 1–5, 5 Chapters (15 stages) + Endless Trial, and Accessibility controls (Mute, Master/SFX/BGM sliders, Reduced Flash/Shake, 1x/2x/3x speed, Fast Reveal, Skip Ult Banner).

---

## Quick Start / 运行说明

### Option 1: Play the Pre-Built Production Bundle (`dist/` or `Mythborne-web-build.zip`)

Because modern browsers block ES module & texture fetches over `file://`, serve `dist/` via any lightweight local static HTTP server (zero Node build required if using the ZIP):

```bash
# Using Python 3 (built into most systems)
python -m http.server 4173 --directory dist

# Or using Node / Vite preview
npm run preview
```

Then open **<http://127.0.0.1:4173>** in Chrome, Edge, Firefox, or Safari (WebGL2 required).

### Option 2: Development, Testing & Production Build from Source

Prerequisites: **Node.js 20+** (tested on Node `v24.15.0`) and **Python 3.12+** (only needed if regenerating pixel art or running automated Playwright QA).

```bash
# Install dev dependencies (Vite, TypeScript, Vitest)
npm install

# Start live dev server (http://localhost:5173)
npm run dev

# Type-check and build production bundle to dist/
npm run build

# Run deterministic battle engine & save integrity test suite (9 tests)
npm test

# (Optional) Regenerate all pixel art atlases, 3-layer scenes, packs & CC0 FX/SFX
npm run art
```

### Keyboard Shortcuts (Desktop)

- `1` / `2` / `3`: Select Basic / Skill / Ultimate in battle (press twice on AoE/Self skills to confirm)
- `Space`: Fast-forward battle animations, confirm armed AoE skill, or advance pack reveal
- `A`: Toggle Auto-Battle
- `F`: Cycle battle speed (`1x` / `2x` / `3x`)
- `Esc`: Close modals / Unit Inspector / cancel armed skill

---

## Project Architecture

```text
Mythborne/
├── index.html                        # Entry shell & responsive canvas host
├── src/
│   ├── types.ts                      # Immutable domain, save & battle event types
│   ├── data/
│   │   ├── deities.ts                # 16 playable deities, 5 Bosses, 6 enemies, synergies
│   │   ├── campaign.ts               # 5 Chapters (15 stages) + Endless Trial generator
│   │   └── packs.ts                  # 3 booster pack tiers & transparent pity logic
│   ├── engine/
│   │   ├── battleEngine.ts           # Pure synchronous deterministic combat & preview engine
│   │   ├── progression.ts            # Level, Star, Realm Breakthrough & Skill math
│   │   ├── saveManager.ts            # 3-slot offline localStorage & idempotent reward ledger
│   │   └── __tests__/battleEngine.test.ts
│   ├── render/
│   │   ├── shaders.ts                # 6 WebGL2 GLSL 300 es shaders (cards, packs, FX, post)
│   │   ├── glEngine.ts               # Multi-pass WebGL2 renderer, cached uniforms, PerfGuard
│   │   └── fxSystem.ts               # Signature deity & Boss VFX choreographies
│   ├── audio/
│   │   └── soundEngine.ts            # Batched CC0 SFX + procedural Chinese pentatonic BGM
│   └── ui/
│       ├── app.ts                    # Screen orchestrator, zero-desync battle HUD sync
│       └── styles.css                # Pixel-lacquer responsive desktop & mobile styling
├── public/assets/                    # Generated atlases, 3-layer scenes, packs & CC0 SFX
├── scripts/                          # Pixel art pipeline & automated Playwright QA harness
├── THIRD_PARTY_LICENSES.md           # Full license & upstream provenance audit
├── VERIFICATION_REPORT.md            # Formal production QA, telemetry & strategy proof
└── HANDOFF.md                        # Living engineering & multi-agent iteration handoff
```

---

## Licensing & Provenance

Original code, pixel art, battlefields, packs, and procedural audio are authored for **Mythborne**. Select CC0-1.0 FX spritesheets, SFX, and GLSL algorithms were selectively extracted/ported from OpenDuelyst and documented in full in [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md). Zero code or assets were copied from AGPL-3.0 or proprietary references.
