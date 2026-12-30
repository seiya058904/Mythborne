<a id="top"></a>

<p align="center">
  <a href="https://seiya058904.github.io/Mythborne/">
    <img src="docs/media/v4-cover.webp" width="100%" alt="Mythborne — 封神录. The Monkey King beneath a jade moon." />
  </a>
</p>

<h1 align="center">Mythborne · 洪荒神话 封神录</h1>

<p align="center">
  <strong>Command the gods. Forge your destiny.</strong><br />
  A single-player, pixel-art tactical card RPG inspired by Chinese mythology.
</p>

<p align="center">
  <a href="https://seiya058904.github.io/Mythborne/"><strong>Play in your browser</strong></a>
  &nbsp;·&nbsp; <a href="#combat">Combat</a>
  &nbsp;·&nbsp; <a href="#heroes">Heroes</a>
  &nbsp;·&nbsp; <a href="#showcase">Endgame save</a>
  &nbsp;·&nbsp; <a href="#formation">Formation</a>
  &nbsp;·&nbsp; <a href="#first-expedition">Five realms</a>
  &nbsp;·&nbsp; <a href="#run-locally">Run locally</a>
</p>

<p align="center"><sub>V7.4.1 &nbsp;·&nbsp; 32 heroes &nbsp;·&nbsp; 24 treasures &nbsp;·&nbsp; 18 scrolls &nbsp;·&nbsp; WebGL 2 &nbsp;·&nbsp; 简体中文</sub></p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/v6-contact.jpg" />
    <img src="docs/media/v6-staff.webp" width="100%" alt="Sun Wukong unleashes his V6.0 three-hit ultimate with full manifestation art and flame impact." />
  </picture>
  <br />
  <sub><strong>Sun Wukong · 法天象地·擎天一棒</strong> — V6.0 reconstructed ultimate (26,413 damage) · <a href="docs/media/v6-contact.jpg">Final impact frame</a></sub>
</p>

---

Six gods, fourteen cards, and a world of myth. Recruit legendary figures into two ranks, shape a deck around your formation, and let intelligent card play guide the fight—or take control of every hand yourself. Spend **鸿蒙道源** to awaken a hero's second form, shifting title, portrait, abilities, and battlefield role.

- **Divine combat** — 32 heroes, 64 forms, and 128 signature and ultimate openings with full-bleed manifestations, synced weapon arcs, and layered impact seals.
- **Ascension** — Spend 1, 4, 9, or 15 Dao Sources to awaken a trained hero; preview the new portrait, gift, and party impact before confirming.
- **Formation & deckcraft** — Six heroes, four treasures, and four elective scrolls form a fourteen-card deck with drag repositioning and resonances.
- **Journey through the realms** — Five battlefields, fifteen campaign encounters, and the Endless Trial with full six-hero companies from Floor 19 onward.

<a id="combat"></a>
## Combat · 神魔演武

V7.2 preserves full-screen openings for all 32 heroes in both forms across signature cards and ultimates. After each title clears, the strike lands on the original card battlefield along its own route—axes cleave the center, spears pierce successively, lotus petals fan out—locking damage totals after the last effect lands. Automatic play defaults to `1×`, with options to speed up, skip cut-ins, or pick cards manually.

From round 31, end-of-round lightning strips shields and strikes both teams; healing tapers to zero by round 39, lightning deaths are permanent, and battles end by round 50.

For V7.4.0, [official ratings and validation](docs/final-combat.txt) align hero cards, training previews, and formation totals to one rating per fully trained, ascended hero, alongside 20 preset formations. Hongjun shares one five-tier passive with his team that drops a tier each time he loses HP, rewarding shields and careful placement. Research scores and historical win rates remain outside the game.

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
  <br /><sub>Nezha · Pangu · Luohou (Phase 2) — V6.0 portrait battle</sub>
</p>

<details>
<summary><strong>Release studies &amp; verification archive (V6.1 – V7.2.1)</strong></summary>

| Study / Report | Scope |
| --- | --- |
| [V7.4.0 official ratings](docs/final-combat.txt) | Unified ratings across all 32 heroes, training previews, and formation totals |
| [Six new heroes](docs/v7-primordial.md) | Expansion to 32 heroes (earlier 26-hero trial rose 8,161 → 8,605 wins across 14,580 scenarios) |
| [V7 paired study](docs/v7-mechanics.md) · [Combat effects](docs/v7-status-study.md) · [Planner tests](scripts/v7_planner/verification.md) | Mechanics comparisons, status interactions, and planner verification |
| [V7.2.1 lineup study](docs/v721-peak.md) · [Verification report](docs/v721.md) · [32-hero CSV](docs/v721/heroes.csv) | Sanqing vs Donghuang, Luohou aura/scaling, high-floor replays, frame timing |
| [V7.2 playtest report](docs/v72.md) | Paired trials, hero tuning, chapter loading, hover fix, readability under 6 ultimates |
| [V7.1 verification report](docs/v71.md) | First-visit latency, staggered damage/healing, save compatibility, touch emulation limits |
| [V7.0 Phase II report](Mythborne-V7.0-Phase-II.html) · [Reproduction notes](docs/phase2.md) | Cold starts, combat timing, recruitment odds, 74 roster/treasure/scroll entries |
| [V7.0 Performance report](Mythborne-V7.0-Performance.html) | Historical Chrome traces and earlier rating study |
| [V7.0 field guide (download)](https://raw.githubusercontent.com/seiya058904/Mythborne/main/Mythborne-V7.0-Research-Report.html) | Self-contained HTML with 19 recordings, UI revisions, and every hero's openings |
| [V6.1 balance &amp; research](docs/v61-research.md) | Prior balance baseline |

</details>

<a id="heroes"></a>
## Heroes & Ascension · 神将证道

**32 playable gods and immortals**, each with a personal gift and a second form. Ao Bing, Sun Wukong, and Nuwa show the shift from initial portrait to ascension.

<p align="center">
  <kbd><img width="116" src="docs/media/v4-ao_bing.webp" alt="Ao Bing, initial form" /><img width="116" src="art/deities/ao_bing_awakened.png" alt="Ao Bing, ascended form" /><br /><sub>敖丙 · Ao Bing</sub></kbd>
  <kbd><img width="116" src="docs/media/v4-sun_wukong.webp" alt="Sun Wukong, initial form" /><img width="116" src="art/hero-trial/sun_wukong_awakened.png" alt="Sun Wukong, ascended form" /><br /><sub>孙悟空 · Sun Wukong</sub></kbd>
  <kbd><img width="116" src="docs/media/v4-nuwa.webp" alt="Nuwa, initial form" /><img width="116" src="docs/media/v4-nuwa_awakened.webp" alt="Nuwa, ascended form" /><br /><sub>女娲 · Nuwa</sub></kbd>
  <br /><sub>Initial form → Ascended form · Original in-game card art</sub>
</p>

- **Distinct playstyles.** Wukong spends health to amplify three strikes that mark enemies for follow-up hits. Nuwa binds to a key attacker, banking a rescue that keeps wounded allies standing. See [V6.0 combat & Endless companies](docs/v6-battle.md) and [Bonds & lineup notes](docs/v51-combat.md).
- **Meaningful growth.** Train to level 50 and preview both forms in **神将**; power covers offense, survival, aid, control, and resource flow. Open **全阵战力** to inspect back-line protection and elemental reaction pairs.

### Choosing an ascension

Base rarity governs summon odds, and each hero has one destined second form. Ascension retains levels, stars, skill ranks, and formation slots. Preview the form and remaining Dao Sources before confirming; the ceremony can be replayed free.

<p align="center">
  <a href="docs/media/v5-pledge.jpg"><img width="64%" src="docs/media/v5-pledge.jpg" alt="Laozi's ascension preview with the offering and remaining Dao Sources" /></a>
  <a href="docs/media/v5-ascended.jpg"><img width="17%" src="docs/media/v5-ascended.jpg" alt="The new portrait, title and power gain after ascension" /></a>
  <br /><sub>太上老君 → 大道天尊 · Offering of four Dao Sources</sub>
</p>

| Destined form | Training | 鸿蒙道源 | Finish |
| --- | ---: | ---: | --- |
| 神品 | 30 | 1 | Hammered gold and jade |
| 太初 | 45 | 4 | Cinnabar lacquer with gold inlay |
| 天曜 | 40, or 50 for Wukong, Nezha and Yang Jian | 9 | Iridescent foil |

First clear of **4-3** awards one Dao Source, **5-3** awards two, and every third Endless floor grants one on first clear. Each hero pack can independently drop one bonus Dao Source (**1%** 玄鹤灵卷, **4%** 紫霄仙卷, **10%** 洪荒圣卷) without altering hero guarantees.

<a id="showcase"></a>
### Try the endgame · 九霄万象

[V7 endgame save](docs/Mythborne-V5-Endgame.json) (retains the V5 save filename format).

1. Download the JSON file, open **设置 → 存档管理 · 导入 / 导出**, and choose **导入** on an **空白存档**.
2. Confirm the profile **九霄 · 万象归一** so your main playthrough stays untouched in its own slot.
3. Launch **无尽 · 第 20 重** at `1×` with **智能出牌**. Ao Bing drives lightning reactions while Pangu and Nuwa sustain the party through Luohou's second phase and Wukong's three-hit staff. Draws vary per run.
4. On the result screen, toggle **增伤** (ally-enabled damage), **挡伤** (consumed shields), or **控场** (control/removal).

<p align="center">
  <a href="docs/media/v51-profile.jpg"><img width="26%" src="docs/media/v51-profile.jpg" alt="Nuwa’s power breakdown with zero offense and 47,740 aid" /></a>
  &nbsp;
  <a href="docs/media/v51-report.jpg"><img width="26%" src="docs/media/v51-report.jpg" alt="A four-round victory with all six heroes surviving and the seven combat metrics visible" /></a>
  <br /><sub>V5.1 screenshots — Nuwa's contribution from hero book to battle report</sub>
</p>

The save includes all 32 heroes at level 50, 29 ascensions, all 24 treasures at level 20, all 18 scrolls, and four formations (**三昧焚天**, **四剑贯日**, **道魔同阵** with six V7 heroes, plus the default water-and-thunder lineup) under **阵容 → 预设**. Sha Wujing, Laozi, and Yunxiao remain ready to ascend using the 99 included Dao Sources.

<a id="formation"></a>
## Formation & Deckcraft · 布阵与神通

Six hero slots, four treasures, and four elective scrolls compile into a fourteen-card deck. Leaving a seat empty can also be deliberate.

<p align="center">
  <a href="docs/media/v5-campaign.jpg"><img src="docs/media/v5-campaign.jpg" width="100%" alt="Six heroes in two ranks, four treasures, and the enemy scouting panel" /></a>
  <br /><sub><strong>Formation & scouting</strong> — Six editable positions, four treasures, and enemy scouting preview.</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center" valign="top"><a href="docs/media/v4-deck.webp"><img src="docs/media/v4-deck.webp" width="100%" alt="The full fourteen-card deck and four elective scrolls" /></a></td>
    <td width="50%" align="center" valign="top"><a href="docs/media/v4-hand.webp"><img src="docs/media/v4-hand.webp" width="100%" alt="Bai Ze's selected card in a five-card opening hand" /></a></td>
  </tr>
  <tr>
    <td valign="top"><strong>Deckcraft & resonance</strong><br /><sub>Pick 4 scrolls from 18; pair treasures across Martial, Immortal, and Mystic paths to unlock resonance.</sub></td>
    <td valign="top"><strong>Manual control</strong><br /><sub>Take over from auto-play, chain skills, carry unused cards across turns, and exchange one card free each round.</sub></td>
  </tr>
</table>

- **24 treasures across four tiers** with individual art, active skills, and passives, upgraded with the same training resource as heroes.
- **18 elective scrolls** mixing arts, arrays, and reactive guardians; swap entries freely without rebuilding the whole party.
- **Five party presets per save** for direct side-by-side comparison.

<a id="first-expedition"></a>
## Five Realms · 踏入洪荒

Cross the East Sea, Flaming Mountains, Heavenly Gate, Sword Array, and Primordial Chaos—fifteen campaign encounters leading into the Endless Trial.

1. Choose **踏入洪荒** to start with five heroes, three treasures, and four scrolls; inspect **敌情** and click **出征**.
2. Clear the opening fight to recruit the Monkey King and test the sixth slot.
3. Visit **寻仙** for heroes and treasures, train favorites, and compare ascensions in **神将**.
4. Return to the campaign or push into the Endless Trial.

No account is required. Progress stays in three local browser slots with JSON export/import in Settings. V7.4.1 preserves the V5 three-slot format and migrates earlier saves through V6.1.

**[Play Mythborne · 踏入洪荒](https://seiya058904.github.io/Mythborne/)** · [V7.4.0 ratings](docs/final-combat.txt) · [V7.2.1 report](docs/v721.md) · [V7.2 report](docs/v72.md) · [Back to top](#top)

---

<a id="run-locally"></a>
## Play, build & project notes

TypeScript · WebGL 2 · GLSL · Web Audio · Zero runtime dependencies (Node.js 24 and npm).

<details>
<summary><strong>Controls, accessibility and local saves</strong></summary>

The interface is in Simplified Chinese. Select **踏入洪荒**, check **敌情** on mobile, then **出征**. After battle, swipe right on a seal in **寻仙** to recruit heroes or treasures.

| Action | Mouse, touch or keyboard |
| --- | --- |
| Change positions or equipment | Select a slot to compare; drag a hero to move/swap, or drag from **候补** onto the field. **撤销** reverses the last edit. |
| Play cards manually | Switch to **手动出牌**, drag upward or select and play. Unused cards carry over; **免费换牌** swaps one card per round. |
| End manual planning | **结束出牌** or `Space` (with no control focused) |
| Advance a sequence | `Space` (unfocused) advances pack reveals or skips the current action queue |
| Inspect combat | **战况** (pause icon) or select a combatant; **继续演武** resumes |
| Pace and comfort | `1×`, `2×`, or **极速**; **设置** toggles cut-ins, reduced motion/flashes, music, and SFX |
| Dismiss / cancel | `Escape` |
| Frame statistics | `F3` |

Each slot keeps up to five presets. Open **设置 → 存档管理 · 导入 / 导出** or the title portrait to back up before switching browsers or devices. Imports show both profiles before overwriting; pre-replacement, pre-reset, and migration backups remain exportable, and invalid or newer saves are protected. Past qualifying first clears grant Dao Sources once on migration.

</details>

<details>
<summary><strong>Run locally or build the offline edition</strong></summary>

Use Node.js 24 and npm with the checked-in lockfile:

```sh
npm ci --ignore-scripts
npm run dev
npm test
```

For a production build, run `npm run build` and `npm run preview`. Both web and offline builds share the same two 8-bit arrangements, falling back to the procedural score if a track cannot load or decode:

```powershell
npm run build -- --outDir output/public-web --emptyOutDir false
python scripts/package_offline.py output/public-web output/offline-edition
python scripts/qa_v3_offline.py output/offline-edition --browser chrome
```

The Python packager (standard library) checks file and audio hashes, writes the ZIP, reads back every member, and emits an extracted copy with a manifest. Open `index.html` in a WebGL 2 browser supporting textures at least 2,172 px wide. Optional browser verification uses Python Playwright with an installed Chrome.

</details>

<details>
<summary><strong>Art, credits and project notes</strong></summary>

The cover is an AI-assisted illustration created for this page; portraits are game assets; portrait layouts were captured in an emulated phone viewport. The battle loop is a silent excerpt from a V6.0 capture at normal speed; V6.0 adds 27 AI-assisted battle sheets, 64 close-ups, and 32 edited SFX. Deck and hand captures show the V4 controls.

Mythborne draws on traditional mythology, *Journey to the West*, and *Investiture of the Gods*. Selected effect frames, sound samples, and shader techniques come from [OpenDuelyst](https://github.com/open-duelyst/duelyst). The Chinese display face is [Ma Shan Zheng](https://fonts.google.com/specimen/Ma+Shan+Zheng). See [LICENSE](LICENSE) and [third-party provenance](THIRD_PARTY_LICENSES.md).

[V6.1 research](docs/v61-research.md) · [V6.0 battle & verification](docs/v6-battle.md) · [V5 art & motion](docs/v5-art.md) · [Art direction](docs/v3-design.md) · [Rendering studies](docs/v3-art.md) · [Combat choreography](docs/v3-choreography.md) · [Strategy research](docs/v3-strategy-live.md) · [Project handoff](HANDOFF.md)

</details>
