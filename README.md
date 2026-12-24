<p align="center">
  <img src="docs/media/v3-sanctum.png" width="100%" alt="Nezha at the gates of the celestial court in Mythborne V3" />
</p>

<h1 align="center">Mythborne</h1>
<p align="center"><strong>洪荒神话 · 封神录　/　V3</strong></p>

<p align="center">
  <a href="#first-expedition">First expedition</a> ·
  <a href="#the-collection">Collection</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="VERIFICATION_REPORT.md">Playtest report</a>
</p>

Choose five heroes, leave one position open and give the company three treasures. The empty space matters. A spear thrust can reach the second rank. A dragon can guard a companion in the same column. After his ascension, the Monkey King can change targets in the middle of his three-hit ultimate.

**Mythborne** is a single-player formation and deck-building RPG set in a Chinese mythological world. The game plays your hand and resolves battles automatically by default. You can take over card play at any time. The interface and story are in Simplified Chinese.

The screenshots below show the original V3 artwork. The local build includes [new pixel portraits](docs/hero-trial.md) for all 26 heroes in both forms and all 11 campaign opponents. The [hosted game](https://seiya058904.github.io/Mythborne/) has a separate deployment history.

## First expedition

1. Select **踏入洪荒**. The opening party already has five heroes, three treasures and four scrolls. Inspect the enemy line on the right (under **敌情** on mobile) or drag a portrait to preview a move. Choose **出征** when ready.
2. Watch the opening hand fly into battle. **智能出牌** considers public enemy intentions and can save a card for the next round. Select **战况** (the pause icon on narrow screens) to pause and inspect either side.
3. Clear **1-1** to recruit Sun Wukong. Open his card, compare the two forms and spend **修为** to train him. Preview the exchange with a deployed hero before confirming.
4. Open **寻仙** and swipe right on the seal of a hero scroll or treasure chest. The result links directly to each new item. Return to the map to take the next stage or save the party as a preset.

<table>
  <tr>
    <td width="50%"><img src="docs/media/v3-monkey.jpg" alt="The Monkey King draws his staff across the vermilion banner" /><br /><strong>Before the strike</strong> · The golden staff follows Wukong’s grip as he leans into the swing.</td>
    <td width="50%"><img src="docs/media/v3-contact.jpg" alt="The third blow connects on the heavenly battlefield" /><br /><strong>On impact</strong> · The combat ribbon counts the hits as the weapon reaches each target.</td>
  </tr>
  <tr>
    <td><img src="docs/media/v3-campaign.png" alt="Stage scroll, editable two-rank formation and enemy scouting report" /><br /><strong>Formation</strong> · Every equipped hero and treasure contributes a card to the twelve-card deck.</td>
    <td><img src="docs/media/v3-treasure.jpg" alt="Side-by-side relic comparison with projected formation power" /><br /><strong>Trade-offs</strong> · Equipping a stronger relic can break a resonance. Check the whole party before swapping.</td>
  </tr>
</table>

## The collection

- **26 playable heroes.** Ten start at 仙品, ten at 神品 and six at 洪荒. All have a second portrait, a personal ordeal and a new ability. Ao Bing, the Bull Demon King and Wen Zhong also have separate boss identities.
- **24 treasures across four tiers.** Match Martial, Immortal and Mystic paths for a focused, paired or three-path resonance. Open a card in the gallery to inspect the reverse, turn the foil under the light or reveal the original pixels.
- **18 scrolls.** Pick four from arts, arrays and reactive guardians. Check the anchor and duration of an array or follow a suggested pairing straight to the other scroll.
- **Five battlefields.** The East Sea, Flaming Mountains, Heavenly Gate, Sword Array and Primordial Chaos have different foregrounds, skies and ground treatments. Fifteen campaign encounters lead into the Endless Trial.

Training and treasure enhancement share **修为**. Choose a target level and confirm the total cost once. Hero levels reach 50, with automatic advancements at 10, 20, 30 and 40. Treasure levels reach 20, with refinements every five levels. Duplicate pulls convert to training resources. **灵玉** funds new draws.

**战力** estimates the value of a collection card or a whole team. The team ledger counts each dedicated card once, alongside the four scrolls, the heroes' base contributions, passive effects, bonds and resonance. The hint never blocks a formation. To earn the second form, meet the hero's level and campaign requirements and win the personal ordeal with that hero on the field.

<p align="center">
  <img src="docs/media/v3-buddha.jpg" width="100%" alt="After the trial, Sun Wukong takes the form of the Victorious Fighting Buddha" />
  <br /><sub>Sun Wukong's ordeal requires level 50 and the third Endless Trial. A frame from the uninterrupted 1× run.</sub>
</p>

## Controls

| Action | Mouse, touch or keyboard |
| --- | --- |
| Change positions or equipment | Select a slot to browse and compare. Drag a portrait to another position, then confirm or cancel. |
| Choose your own cards | Switch to **手动出牌**. Drag upward or select a card, then play it. Unused cards carry over. |
| End a manual planning phase | **结束出牌** or Space with no control focused |
| Advance a sequence | With no control focused, Space advances the pack reveal or skips the current action queue. |
| Inspect the fight | **战况** (pause icon) or select a combatant. Use **继续演武** to return. |
| Pace and comfort | **1×**, **2×** or **极速**. In **设置**, independently skip cut-ins, reduce motion and flashes, and adjust music and effects. |
| Dismiss a dialog, step back from the collection or cancel a hand selection | Escape |
| Frame statistics | F3 |

There are three local save slots and up to five party presets per slot. Select the portrait beside **本地存档** on the title screen to export a backup before moving a file or changing browsers. Development saves from older builds are outside V3 acceptance.

## Run locally

Use Node.js 24 and npm with the checked-in lockfile. The game uses TypeScript, WebGL 2, the DOM and Web Audio with zero runtime packages.

```sh
npm ci --ignore-scripts
npm run dev
npm test
```

For a local production build, use `npm run build` and `npm run preview`. Local builds can use personal music under the ignored `public/assets/bgm/`. Keep them private.

### Public asset set and offline archive

The public switch limits the asset set to the allowlist and selects the procedural soundtrack. In PowerShell, use fresh output directories.

```powershell
$env:MYTHBORNE_PUBLIC_BUILD = '1'
npm run build -- --outDir output/public-web --emptyOutDir false
python scripts/package_offline.py output/public-web output/offline-edition
python scripts/qa_v3_offline.py output/offline-edition --browser chrome
```

For a POSIX shell, prefix the build command with `MYTHBORNE_PUBLIC_BUILD=1`. The Python packager uses the standard library. It verifies the files and sound hashes, writes the ZIP, reads every member back and creates an extracted copy with a manifest. Extract the ZIP and open `index.html` in a modern WebGL 2 browser with hardware acceleration and support for textures at least 2,172 pixels wide. The archive contains no personal music. The optional browser check uses Python Playwright and an installed Chrome.

### Art and production notes

All game assets needed to play are checked in. To check the portraits, material masks, props and landscapes in an isolated output directory, use `python scripts/qa_v3_art_assets.py --rebuild` with Pillow and NumPy. The separate `npm run art` pipeline writes into the source asset tree and also needs the local upstream OpenDuelyst reference files.

| Area | Source | Notes |
| --- | --- | --- |
| Composition and interaction | [Collection](src/ui/collection.ts), [formation](src/ui/campaign.ts), [power](src/engine/power.ts) | [Art direction and references](docs/v3-design.md) |
| Rendering | [WebGL renderer](src/render/glEngine.ts), [shaders](src/render/shaders.ts) | [Pixel studies and material checks](docs/v3-art.md) |
| Combat | [Choreographer](src/render/choreographer.ts), [battle presentation](src/ui/battlePresentation.ts) | [Timing, impacts and trials](docs/v3-choreography.md) |
| Card play | [Planner](src/engine/autoPlanner.ts), [battle engine](src/engine/battleEngine.ts) | [Public-information strategy trials](docs/v3-strategy-live.md) |
| Acceptance | [Verification report](VERIFICATION_REPORT.md) | [Project handoff](HANDOFF.md) |

The screenshots above are actual V3 gameplay. Mobile layouts in the report are browser simulations. The measurements apply to the documented desktop hardware.

## Credits

Mythborne draws on traditional mythology, *Journey to the West* and *Investiture of the Gods*. The game's portraits, encounters and character interpretations were created for this project. Selected effect frames, sound samples and shader techniques come from [OpenDuelyst](https://github.com/open-duelyst/duelyst). The Chinese display face is [Ma Shan Zheng](https://fonts.google.com/specimen/Ma+Shan+Zheng). See [LICENSE](LICENSE) and [third-party provenance](THIRD_PARTY_LICENSES.md).
