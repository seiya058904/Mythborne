<p align="center">
  <a href="https://seiya058904.github.io/Mythborne/"><img src="docs/media/v4-cover.webp" width="100%" alt="封神录 · Mythborne — Sun Wukong beneath a jade moon. Play in your browser." /></a>
</p>

<p align="center">
  <strong><a href="https://seiya058904.github.io/Mythborne/">▶　Play Mythborne　·　踏入洪荒</a></strong><br />
  <sub>V4　 /　 Single-player card RPG　 /　 简体中文</sub>
</p>

<p align="center">Six heroes. Fourteen cards. One journey through Chinese mythology.<br />When the Monkey King swings three times, who takes the last blow?</p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/v4-contact.jpg" />
    <img src="docs/media/v4-staff.webp" width="100%" alt="Sun Wukong swings his staff three times against Wen Zhong in the Endless Trial" />
  </picture>
  <br /><sub>无尽十九重　·　Endless Trial XIX　 /　 27,046 damage in three strikes　 /　 <a href="docs/media/v4-contact.jpg">Final hit</a></sub>
</p>

## 证道　Ascension

A dragon prince, a stone monkey, the goddess who mended the sky. Each of the [26 heroes](docs/v4-heroes.md) has a personal trial. Win it to earn a second portrait and change how that hero fights.

<p align="center">
  <img width="15%" src="docs/media/v4-ao_bing.webp" alt="Ao Bing" /><img width="15%" src="docs/media/v4-ao_bing_awakened.webp" alt="Ao Bing after ascension" /> <img width="15%" src="docs/media/v4-sun_wukong.webp" alt="Sun Wukong" /><img width="15%" src="docs/media/v4-sun_wukong_awakened.webp" alt="Sun Wukong after ascension" /> <img width="15%" src="docs/media/v4-nuwa.webp" alt="Nuwa" /><img width="15%" src="docs/media/v4-nuwa_awakened.webp" alt="Nuwa after ascension" />
  <br /><sub>敖丙　Ao Bing　 /　 孙悟空　Sun Wukong　 /　 女娲　Nuwa</sub>
</p>

Ascended **Wukong** can turn mid-combo when a target falls. **Nuwa** can extend her protection to a companion in the same column. Move one card and you change who survives the next strike.

## 布阵　The sixth seat

You reach the East Sea with five heroes. Clear the first battle to recruit Wukong. Drag him into the empty seat, or keep it open to draw your other heroes’ cards more often.

![Six heroes in two ranks, four treasures and the opposing lineup on floor 19](docs/media/v4-campaign.jpg)

**Your formation builds your deck.** Each hero and treasure contributes a card. Pick four scrolls from eighteen to complete the hand you want to draw. A full party with four treasures brings fourteen cards into battle.

![Bai Ze's card selected in a five-card hand at the East Sea gate](docs/media/v4-hand.webp)

Let the party play automatically or take the hand yourself. You get one free redraw each round. Hold a card for later, or spend it now to set up a chain that refunds spirit.

<details>
<summary><strong>牌库　Inside the deck</strong> · View the scrolls and card costs</summary>

![Four scroll slots and the fourteen cards in the Endless Trial deck](docs/media/v4-deck.webp)

</details>

## 绝技　A closer look

<p align="center">
  <img width="32%" src="docs/media/v4-nezha.jpg" alt="Nezha summons a ring of fire" />
  <img width="32%" src="docs/media/v4-hit.jpg" alt="Wukong lands the third strike for 14,318 damage" />
  <img width="32%" src="docs/media/v4-blessing.jpg" alt="Nuwa raises the Five-Colored Stone" />
  <br /><sub>哪吒　·　孙悟空　·　女娲　 /　 V4 gameplay in a simulated phone viewport</sub>
</p>

<p align="center"><strong><a href="https://seiya058904.github.io/Mythborne/">Begin at the East Sea　·　出征 →</a></strong></p>

---

<details>
<summary><strong>First expedition, controls and saves</strong></summary>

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

There are three local save slots and up to five party presets per slot. Select the portrait beside **本地存档** on the title screen to export a backup before moving a file or changing browsers. V4 preserves V3 formations, empty slots and presets.

</details>

<details>
<summary><strong>Run locally or build the offline edition</strong></summary>

Use Node.js 24 and npm with the checked-in lockfile. The game uses TypeScript, WebGL 2, the DOM and Web Audio with zero runtime packages.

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

The cover is an AI-assisted illustration created for this page. The portraits are game assets. The battle loop is a silent excerpt from a V4 run at normal speed.

Mythborne draws on traditional mythology, *Journey to the West* and *Investiture of the Gods*. The game's portraits, encounters and character interpretations were created for this project. Selected effect frames, sound samples and shader techniques come from [OpenDuelyst](https://github.com/open-duelyst/duelyst). The Chinese display face is [Ma Shan Zheng](https://fonts.google.com/specimen/Ma+Shan+Zheng). See [LICENSE](LICENSE) and [third-party provenance](THIRD_PARTY_LICENSES.md).

[Art direction](docs/v3-design.md) · [Playtest report](VERIFICATION_REPORT.md) · [Project handoff](HANDOFF.md)

</details>
