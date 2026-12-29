<a id="top"></a>

<p align="center">
  <a href="https://seiya058904.github.io/Mythborne/">
    <img src="docs/media/v4-cover.webp" width="100%" alt="Mythborne — 封神录. The Monkey King beneath a jade moon." />
  </a>
</p>

<h1 align="center">Mythborne</h1>

<p align="center">
  <strong>洪荒神话 · 封神录</strong><br />
  <strong>Command the gods. Forge your destiny.</strong>
</p>

<p align="center">
  A single-player, pixel-art tactical card RPG inspired by Chinese mythology.<br />
  Assemble your divine company, discover legendary treasures and ascend through the mythic realms.
</p>

<p align="center">
  <a href="https://seiya058904.github.io/Mythborne/"><strong>▶ Play in Your Browser</strong></a>
  &nbsp;·&nbsp;
  <a href="#showcase">Endgame Save</a>
  &nbsp;·&nbsp;
  <a href="#combat">⚔️ Combat</a>
  &nbsp;·&nbsp;
  <a href="#heroes">✦ Heroes</a>
  &nbsp;·&nbsp;
  <a href="#formation">🃏 Formation</a>
  &nbsp;·&nbsp;
  <a href="#first-expedition">🧭 Explore</a>
  &nbsp;·&nbsp;
  <a href="#run-locally">⚙️ Run Locally</a>
</p>

<p align="center">
  <sub>V7.4.1 &nbsp;·&nbsp; 32 HEROES &nbsp;·&nbsp; 24 TREASURES &nbsp;·&nbsp; 18 SCROLLS &nbsp;·&nbsp; WEBGL 2 &nbsp;·&nbsp; 简体中文</sub>
</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/v6-contact.jpg" />
    <img src="docs/media/v6-staff.webp" width="100%" alt="Sun Wukong unleashes his V6.0 three-hit ultimate with full manifestation art and flame impact." />
  </picture>
  <br />
  <sub><strong>Sun Wukong · 法天象地·擎天一棒</strong> &nbsp;·&nbsp; V6.0 reconstructed ultimate &nbsp;·&nbsp; 26,413 damage &nbsp;·&nbsp; <a href="docs/media/v6-contact.jpg">View final impact</a></sub>
</p>

---

> **Six gods. Fourteen cards. A world of myth.**
>
> Recruit a pantheon of legendary figures, position your heroes in two ranks and build a deck that grows with your formation. Let intelligent card play guide the battle, or take direct control of every hand. Choose who receives your next **鸿蒙道源**. An ascension changes the hero’s title, portrait, abilities and performance in battle.

## ✦ The Mythborne Experience

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⚔️ Divine Combat</h3>
      <p><sub>32 HEROES · 64 FORMS · 128 SIGNATURE &amp; ULTIMATE OPENINGS</sub></p>
      <p>Full-bleed manifestations, synced weapon arcs, dynamic portraits and layered impact seals bring every strike, spell and rescue to life across both forms of all 32 gods.</p>
    </td>
    <td width="50%" valign="top">
      <h3>☯️ Ascension</h3>
      <p><sub>32 HEROES · TWO FORMS · ONE RARE OFFERING</sub></p>
      <p>Spend 1, 4, 9 or 15 Dao Sources to awaken a trained hero. Preview the new portrait, divine gift and effect on your party before you commit.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🃏 Formation &amp; Deckcraft</h3>
      <p><sub>6 HEROES · 4 TREASURES · 4 ELECTIVE SCROLLS</sub></p>
      <p>Every equipped hero and treasure shapes your deck. Drag to reposition your team, combine resonances and choose scrolls that turn a good lineup into a powerful one.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🏯 Journey Through the Realms</h3>
      <p><sub>5 BATTLEFIELDS · 15 ENCOUNTERS · 16 ENDLESS COMPANIES</sub></p>
      <p>Travel from the East Sea to Primordial Chaos, then face rotating enemy formations in the Endless Trial, with full six-hero teams from Floor 19 onward.</p>
    </td>
  </tr>
</table>

<a id="combat"></a>
## ⚔️ A Battlefield of Gods · 神魔演武

V7.2 retains the full-screen openings for all 32 heroes, in both forms, for signature cards and ultimates. After the title clears, the spell lands on the original card battlefield. Each attack has a distinct route. The axe strikes at the centre, spears pierce successive targets and lotus petals fan out. Health, damage and reaction cues follow the impacts. The total locks after the last effect lands. The default is automatic card play at 1×. A player can speed up, skip the introduction or select cards manually.

[V7.4.0 official ratings and validation](docs/final-combat.txt) covers all 32 heroes. Hero cards, training previews and formation totals share one rating per fully trained, ascended hero. Equipment, scrolls, bonds and team synergies still matter. The recommendation menu includes 20 preset formations. Hongjun shares one five-tier passive with his team. Each hit that costs him HP drops one tier, so shields and positioning help him keep his piercing true damage. Research scores and historical win rates stay outside the game.

From round 31, end-of-round lightning strips shields and strikes both teams. Healing declines to zero by round 39. Lightning deaths are permanent and battles end by round 50.

**Earlier studies** · [Six new heroes](docs/v7-primordial.md) brought the roster to 32. In the earlier **26-hero** experiment, wins rose from 8,161 in V6.1 to 8,605 across the same 14,580 scenarios. See the [paired study](docs/v7-mechanics.md), [combat effects](docs/v7-status-study.md), [planner tests](scripts/v7_planner/verification.md) and [previous V6.1 research](docs/v61-research.md).

[V7.2.1 lineup study](docs/v721-peak.md) compares the complete Sanqing team with Donghuang and updates the six recommended formations.

[V7.2.1 verification report](docs/v721.md) covers the new attack aura and round scaling for Luohou, the [32-hero measurements](docs/v721/heroes.csv), high-floor replays, formation advice, frame timing and offline checks.

[V7.2 playtest report](docs/v72.md) documents the paired battle trials, hero adjustments, automated play and formation results. It also covers chapter loading, the formation hover fix, legibility during six consecutive ultimates and the limits of the measurements.

[V7.1 verification report](docs/v71.md) covers first-visit latency, frame times, staggered damage and healing, tactical trials, save compatibility and offline checks. Damage now arrives with each wave, with a separate beat for a second blow. The four field formations are available at the foot of team power and in the formation picker. The report includes regressions and the limits of desktop touch emulation.

[Second refinement report](Mythborne-V7.0-Phase-II.html) · Open locally to compare cold starts, combat timing, skill changes, recruitment odds and all 74 roster, treasure and scroll options. That build restored launch hero ratings and adjusted combat mechanics and formation estimates. Expand the foot of the team power panel to find four tested lineups. See the [reproduction notes](docs/phase2.md).

[First refinement report](Mythborne-V7.0-Performance.html) · Historical Chrome traces and the earlier rating study. That version changed displayed estimates and kept the launch combat rules.

[Download the V7 field guide](https://raw.githubusercontent.com/seiya058904/Mythborne/main/Mythborne-V7.0-Research-Report.html) and open it locally to play 19 recordings, compare UI revisions and inspect every hero's signature and ultimate. The self-contained guide is separate from the game download.

<p align="center">
  <a href="docs/media/v6-monkey.jpg"><img src="docs/media/v6-monkey.jpg" width="100%" alt="Sun Wukong Victorious Fighting Buddha full-frame V6.0 manifestation cut-in" /></a>
  <br />
  <sub><strong>Sun Wukong · 斗战胜佛</strong> — Full-bleed V6.0 close-up leading into the three-hit staff sequence.</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center" valign="top"><a href="docs/media/v6-tongtian.jpg"><img src="docs/media/v6-tongtian.jpg" width="100%" alt="Tongtian manifests the Four Immortal-Slaying Swords across five enemies" /></a></td>
    <td width="50%" align="center" valign="top"><a href="docs/media/v6-nuwa.jpg"><img src="docs/media/v6-nuwa.jpg" width="100%" alt="Nuwa raises the Five-Colored Stone to heal and shield bonded allies" /></a></td>
  </tr>
  <tr>
    <td align="center"><strong>Four Immortal-Slaying Swords · 诛仙四剑</strong><br /><sub>Tongtian sweeps five targets in a 9-hit barrage (31,285 damage).</sub></td>
    <td align="center"><strong>Five-Colored Stone · 五色石·补天圣佑</strong><br /><sub>Nuwa weaves healing and shields through her divine bonds.</sub></td>
  </tr>
</table>

<p align="center">
  <a href="docs/media/v6-nezha.jpg"><img width="30%" src="docs/media/v6-nezha.jpg" alt="Nezha in Three-Heads Six-Arms form unleashes the Red Armillary Sash in portrait mode" /></a>
  <a href="docs/media/v6-pangu.jpg"><img width="30%" src="docs/media/v6-pangu.jpg" alt="Pangu cleaves the mountains with his colossal axe in portrait mode" /></a>
  <a href="docs/media/v6-luohou.jpg"><img width="30%" src="docs/media/v6-luohou.jpg" alt="Luohou Phase 2 unveils the Twelve-Petal Black Lotus in portrait mode" /></a>
  <br /><sub>Nezha &nbsp;·&nbsp; Pangu &nbsp;·&nbsp; Luohou (Phase 2) — V6.0 portrait battle</sub>
</p>

<a id="heroes"></a>
## ✦ From Mortal Legend to Divine Form · 神将证道

**32 playable gods and immortals**, each with a personal gift and a second form. Ao Bing, Sun Wukong and Nuwa showcase the transformation from the initial portrait to ascension.

<p align="center">
  <kbd><img width="116" src="docs/media/v4-ao_bing.webp" alt="Ao Bing, initial form" /><img width="116" src="art/deities/ao_bing_awakened.png" alt="Ao Bing, ascended form" /><br /><sub>敖丙 · Ao Bing</sub></kbd>
  <kbd><img width="116" src="docs/media/v4-sun_wukong.webp" alt="Sun Wukong, initial form" /><img width="116" src="art/hero-trial/sun_wukong_awakened.png" alt="Sun Wukong, ascended form" /><br /><sub>孙悟空 · Sun Wukong</sub></kbd>
  <kbd><img width="116" src="docs/media/v4-nuwa.webp" alt="Nuwa, initial form" /><img width="116" src="docs/media/v4-nuwa_awakened.webp" alt="Nuwa, ascended form" /><br /><sub>女娲 · Nuwa</sub></kbd>
  <br /><sub>INITIAL FORM → ASCENDED FORM &nbsp;·&nbsp; Original in-game card art</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Distinct Playstyles</h3>
      <p>Wukong spends health to power his three strikes. Each hit leaves a mark that makes the next blow against that enemy stronger. Nuwa binds herself to a key attacker, building up a rescue that can keep a wounded ally in the fight.</p>
      <p><a href="docs/v6-battle.md"><strong>Explore V6.0 combat &amp; Endless companies →</strong></a> &nbsp;·&nbsp; <a href="docs/v51-combat.md">Bonds &amp; lineup notes</a></p>
    </td>
    <td width="50%" valign="top">
      <h3>Meaningful Growth</h3>
      <p>Train to level 50 and preview both forms in <strong>神将</strong>. A hero’s power includes offense, survival, aid, control and resource flow. Open <strong>全阵战力</strong> to see who protects your back line and which pairs can trigger elemental reactions.</p>
    </td>
  </tr>
</table>

### Choosing an ascension

The base rarity determines summon odds. Each hero has one destined second form. Ascension keeps levels, stars, skill ranks and formation slots. Preview the new form and your remaining Dao Sources before confirming. You can revisit the ceremony free of charge.

<p align="center">
  <a href="docs/media/v5-pledge.jpg"><img width="64%" src="docs/media/v5-pledge.jpg" alt="Laozi's ascension preview with the offering and remaining Dao Sources" /></a>
  <a href="docs/media/v5-ascended.jpg"><img width="17%" src="docs/media/v5-ascended.jpg" alt="The new portrait, title and power gain after ascension" /></a>
  <br /><sub>太上老君 → 大道天尊 &nbsp;·&nbsp; An offering of four Dao Sources</sub>
</p>

| Destined form | Training | 鸿蒙道源 | Finish |
| --- | ---: | ---: | --- |
| 神品 | 30 | 1 | Hammered gold and jade |
| 太初 | 45 | 4 | Cinnabar lacquer with gold inlay |
| 天曜 | 40, or 50 for Wukong, Nezha and Yang Jian | 9 | Iridescent foil |

The first clear of **4-3** awards one Dao Source and **5-3** awards two. Every third Endless floor gives one on its first clear. Each hero pack can independently award one extra, including free packs. The chances are **1%** for 玄鹤灵卷, **4%** for 紫霄仙卷 and **10%** for 洪荒圣卷. This roll leaves the hero guarantees intact.

<a id="showcase"></a>
### Try the endgame · 九霄万象

[V7 endgame save](docs/Mythborne-V5-Endgame.json) · The filename retains the V5 save format.

1. Save the linked JSON file to your device. Open **设置 → 存档管理 · 导入 / 导出**. Choose **导入** on an **空白存档** and select the file.
2. Check the name **九霄 · 万象归一** and choose **确认导入**. Leave your usual playthrough in its own slot.
3. Start **无尽 · 第 20 重** at **1×** with **智能出牌** on. Ao Bing sets up lightning reactions while Pangu and Nuwa sustain the formation. Watch Luohou’s second phase and Wukong’s three-hit staff. Your draws may vary.
4. In the result screen, select **增伤** for damage enabled by allies, **挡伤** for shields actually consumed or **控场** for successful control and removal effects.

<p align="center">
  <a href="docs/media/v51-profile.jpg"><img width="26%" src="docs/media/v51-profile.jpg" alt="Nuwa’s power breakdown with zero offense and 47,740 aid" /></a>
  &nbsp;
  <a href="docs/media/v51-report.jpg"><img width="26%" src="docs/media/v51-report.jpg" alt="A four-round victory with all six heroes surviving and the seven combat metrics visible" /></a>
  <br /><sub>V5.1 screenshots · Nuwa’s contribution from the hero book to the battle report</sub>
</p>

The file includes all 32 heroes at level 50, 29 ascensions, all 24 treasures at level 20, all 18 scrolls and four formations. Keep the water and thunder team or load **三昧焚天**, **四剑贯日** or **道魔同阵** (six V7 heroes) from **阵容 → 预设**. Sha Wujing, Laozi and Yunxiao are available for ascension using the 99 Dao Sources in the save.

<a id="formation"></a>
## 🃏 Build Your Own Pantheon · 布阵与神通

Your lineup is your deck. A full formation brings six hero cards, four treasure cards and four chosen scrolls into a fourteen-card deck. Leaving a seat empty can also be a tactical choice.

<p align="center">
  <a href="docs/media/v5-campaign.jpg"><img src="docs/media/v5-campaign.jpg" width="100%" alt="Six heroes in two ranks, four treasures, and the enemy scouting panel" /></a>
  <br /><sub><strong>Formation &amp; scouting</strong> · Six editable positions, four treasures and a preview of the opposing lineup.</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center" valign="top"><a href="docs/media/v4-deck.webp"><img src="docs/media/v4-deck.webp" width="100%" alt="The full fourteen-card deck and four elective scrolls" /></a></td>
    <td width="50%" align="center" valign="top"><a href="docs/media/v4-hand.webp"><img src="docs/media/v4-hand.webp" width="100%" alt="Bai Ze's selected card in a five-card opening hand" /></a></td>
  </tr>
  <tr>
    <td valign="top"><strong>Deckcraft &amp; resonance</strong><br /><sub>Choose four scrolls from eighteen. Equip treasures across Martial, Immortal and Mystic paths to unlock resonance effects.</sub></td>
    <td valign="top"><strong>Your hand, your decision</strong><br /><sub>Take over from intelligent card play, plan skill chains, preserve unused cards and exchange one card for free each round.</sub></td>
  </tr>
</table>

- **24 treasures across four tiers** — inspect their art, active abilities and passive effects. Enhance them with the same training resource used for heroes.
- **18 elective scrolls** — combine arts, arrays and reactive guardians. Choose replacements without rebuilding the whole party.
- **Five party presets per save** — compare builds, swap positions directly and explore different combinations.

<a id="first-expedition"></a>
## 🧭 Journey Through the Five Realms · 踏入洪荒

Explore the East Sea, Flaming Mountains, Heavenly Gate, Sword Array and Primordial Chaos. Fifteen campaign encounters lead into the Endless Trial.

1. Choose **踏入洪荒** to begin with five heroes, three treasures and four scrolls. Inspect the enemy and select **出征**.
2. Clear the first encounter to recruit the Monkey King, then try him in the sixth seat.
3. Open **寻仙** to discover heroes and treasures. Train your favorites, then compare their ascended forms in **神将**.
4. Return to the campaign or challenge the Endless Trial with your strongest formation.

> **No account required.** A modern WebGL 2 browser keeps progress in three local slots. You can export a backup from Settings. V7.4.1 preserves the V5 three-slot format and reads earlier saves through V6.1.

<p align="center">
  <a href="https://seiya058904.github.io/Mythborne/"><strong>▶ Begin Your Journey · 踏入洪荒</strong></a>
  &nbsp;·&nbsp;
  <a href="docs/final-combat.txt">V7.4.0 Official Ratings</a> ·
  <a href="docs/v721.md">V7.2.1 Verification Report</a> ·
  <a href="docs/v72.md">V7.2 Playtest Report</a>
  &nbsp;·&nbsp;
  <a href="docs/v61-research.md">V6.1 Balance &amp; Research</a>
  &nbsp;·&nbsp;
  <a href="#top">Back to Top ↑</a>
</p>

---

<a id="run-locally"></a>
## ⚙️ Play, Build &amp; Project Notes

**TypeScript · WebGL 2 · GLSL · Web Audio · Zero runtime dependencies**

Play online or run the project locally with Node.js 24 and npm. The web and offline editions share the same gameplay and audio assets.

<details>
<summary><strong>Controls, accessibility and local saves</strong></summary>

The game is in Simplified Chinese. Select **踏入洪荒**, inspect the enemy formation under **敌情** on mobile, then choose **出征**. After battle, open **寻仙** and swipe right on a seal to recruit heroes or discover treasures.

| Action | Mouse, touch or keyboard |
| --- | --- |
| Change positions or equipment | Select a slot to compare. Drag a hero to move or swap immediately, or open **候补** and drag a reserve onto the field. **撤销** reverses the last edit. |
| Choose your own cards | Switch to **手动出牌**. Drag upward or select a card, then play it. Unused cards carry over. **免费换牌** exchanges one card each round. |
| End a manual planning phase | **结束出牌** or Space with no control focused |
| Advance a sequence | With no control focused, Space advances the pack reveal or skips the current action queue. |
| Inspect the fight | **战况** (pause icon) or select a combatant. Use **继续演武** to return. |
| Pace and comfort | **1×**, **2×** or **极速**. In **设置**, independently skip cut-ins, reduce motion and flashes, and adjust music and effects. |
| Dismiss a dialog, step back from the collection or cancel a hand selection | Escape |
| Frame statistics | F3 |

Each of the three slots stores up to five party presets. Open **设置 → 存档管理 · 导入 / 导出** or the player portrait on the title screen. Export your main slot before changing browsers or devices. In battle, Settings exports saved progress without the live turn.

Import shows both profiles before you confirm an overwrite. The latest pre-replacement or pre-reset copy is available for export, alongside migration originals. An invalid or newer save stays protected. An older campaign keeps its trained heroes, existing ascensions, presets and deliberately empty slots. Past qualifying first clears award their Dao Sources once on migration.

</details>

<details>
<summary><strong>Run locally or build the offline edition</strong></summary>

Use Node.js 24 and npm with the checked-in lockfile. The game uses TypeScript, WebGL 2, GLSL, the DOM and Web Audio with zero runtime packages.

```sh
npm ci --ignore-scripts
npm run dev
npm test
```

For a local production build, use `npm run build` and `npm run preview`.

### Web and offline builds

Both builds use the same two 8-bit arrangements. The procedural score plays if the browser cannot load or decode a track. Use a fresh output directory.

```powershell
npm run build -- --outDir output/public-web --emptyOutDir false
python scripts/package_offline.py output/public-web output/offline-edition
python scripts/qa_v3_offline.py output/offline-edition --browser chrome
```

The Python packager uses the standard library. It verifies the files and sound hashes, writes the ZIP, reads every member back and creates an extracted copy with a manifest. Extract the ZIP and open `index.html` in a modern WebGL 2 browser with hardware acceleration and support for textures at least 2,172 pixels wide. The optional browser check uses Python Playwright and an installed Chrome.

</details>

<details>
<summary><strong>Art, credits and project notes</strong></summary>

The cover is an AI-assisted illustration created for this page. The portraits are game assets. The portrait layouts were captured in a simulated phone viewport. The battle loop is a silent excerpt from a V6.0 capture at normal speed, and V6.0 adds 27 original AI-assisted battle sheets, 64 battle close-ups and 32 edited combat sound effects. The deck and hand examples show the existing V4 controls.

Mythborne draws on traditional mythology, *Journey to the West* and *Investiture of the Gods*. The game's portraits, encounters and character interpretations were created for this project. Selected effect frames, sound samples and shader techniques come from [OpenDuelyst](https://github.com/open-duelyst/duelyst). The Chinese display face is [Ma Shan Zheng](https://fonts.google.com/specimen/Ma+Shan+Zheng). See [LICENSE](LICENSE) and [third-party provenance](THIRD_PARTY_LICENSES.md).

[V6.1 balance &amp; research](docs/v61-research.md) · [V6.0 battle &amp; verification](docs/v6-battle.md) · [V5 art and motion](docs/v5-art.md) · [Art direction](docs/v3-design.md) · [Rendering studies](docs/v3-art.md) · [Combat choreography](docs/v3-choreography.md) · [Strategy research](docs/v3-strategy-live.md) · [Project handoff](HANDOFF.md)

</details>

