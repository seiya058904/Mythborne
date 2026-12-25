# V5 · The cut and the afterimage

A player should be able to identify the attacker before reading the damage. The first gesture sets the direction. The weapon carries the eye across the formation. Ground light catches up at the point of contact. During a rapid combo, the background stays on its original axis even if the attacker has to turn.

## Looking at motion

I reviewed store screenshots and sampled trailer frames from [Octopath Traveler II](https://store.steampowered.com/app/1971650/) for how grazing light ties sprites to terrain, and [BlazBlue Entropy Effect](https://store.steampowered.com/app/2273430/) for how a silhouette remains legible between attacks. In Mythborne a dark board surrounds one bright accent. An exclusive opens a short diagonal strip of painted sky. An ultimate can fill the viewport. Text, portrait, weapon and distant landscape move separately. No reference frames are distributed.

## Portraits and motion

The game retains a 192 × 224 pixel grid for every painting. The V5 collection changes 27 of the 63 colour frames from V4. The unit of review is one painting, including each separately drawn ascended form. Cel shadows, a legible silhouette and a few large blocks of hair carry the expression at card size. In particular, the archer draws against the sun, the fire general holds a curved blade, and the mistress of the void carries the black crystal in her palm. Their cut-ins light the weapon already in the painting. In motion the general swings a forged blade and the crystal splits on the way to its target.

The source paintings and material masks live under [deities](../art/deities) and [hero-trial](../art/hero-trial). [Portrait landmarks](../src/render/portraitRig.ts) place the neck, eyelids, hair, clothing, light source and optional rigid shaft independently for each view. [Shared shading](../src/render/portraitShader.ts) resolves a moving pixel boundary without blurring a stationary interior. [The gallery](../src/render/portraitGallery.ts) borrows the existing WebGL back buffer for visible portraits. Small icons and reduced motion keep the static art. The cut-in uses its own masked figure and a light pass on the combat clock.

To check a changed atlas, run `python -X utf8 scripts/qa_v3_art_assets.py --rebuild`. This regenerates the game atlases under `output/` and compares their decoded pixels and frame data with the playable assets. Keep external studies and rejected drafts outside the shipped game.

## Reading a battle

The paintings live behind the figures during a cut. The shader then draws ink, folded metal and paper directly in the battle world. [The stage directions](../src/render/battleOmen.ts), [the cut shapes](../src/render/woodcuts.ts) and [the action clock](../src/render/battleMotion.ts) are separate. Here are the cues to look for in addition to the [weapons and abilities](v4-heroes.md).

| Company | Landmarks |
| --- | --- |
| 哪吒 · 孙悟空 · 杨戬 | Petals open into a spear fan. A dark sun clears over the staff. The heavenly eye peels open between two strokes. |
| 盘古 · 刑天 · 牛魔王 | The axe splits two mountain shelves. Chains haul a ridge inward. Horns rise out of the rock. |
| 后羿 · 通天 · 元始 | An arrow crosses a ring of nine suns. Four blades converge. Three decrees descend through thunderclouds. |
| 敖丙 · 云霄 · 沙悟净 | Three blue wave fronts travel in sequence. Gold water folds against a blue current. A crescent hangs over the river. |
| 闻仲 · 雷震子 · 申公豹 | Twin conductors meet. Feathers swing out in matching banks. An iron line closes over a red eclipse. |
| 红孩儿 · 铁扇 · 猪八戒 | Fire crests beneath a lotus. Nine folded leaves catch a gust. Nine tines fall through the celestial river. |
| 女娲 · 太上老君 · 伏羲 | Five stones converge on a rainbow. Opposing seals orbit inside the trigrams. Five strings ripple outward. |
| 赵公明 · 观音 · 姜子牙 | Pearls coil inward. A jade lotus opens under a white moon. Command banners ride the wind. |
| 唐三藏 · 白泽 | Counter-rotating rings surround the sutra. A star chart bridges mountain peaks. |
| 首领敖丙 · 牛魔王 · 李靖 | Tides close on the sea eye. Horns frame a volcanic sun. A golden tower compresses in tiers. |
| 首领闻仲 · 罗睺 | Crossed lightning strikes the ground. A black lotus blooms under crossed chains. |

The charge, launch, hit and recovery share an action clock. On the way in, light runs up the two whips that Wen Zhong already holds in his portrait. In battle, the lightning branches along fixed seams in the paving. The light stays where the blow fell as the target recoils. Multi-target axe strikes use short blade notes before the closing drum. Thunder volleys climb in pitch and roll into a single peal.

If the shield holds, the rim contracts and a muted note sounds. The event that exhausts it opens the same rim into tumbling facets, even if it absorbs the entire blow. The last confirmed death gets the drum and bell accent. Motion reduction omits the moving ground motifs and holds the cut at its reading pose. Turbo skips the large compositions.

## Original image studies

The UI studies yielded four production files encoded in WebP under [public/assets/ui](../public/assets/ui). The orb retains transparency. The two rejected middle tiles in the second nine-panel test remain unreferenced. [Tile assignments](../src/ui/landscapes.ts) combine the selected panels with existing landscape sheets. A separate six-frame study compared the shape of a staff impact, an electrical run, a lotus and a splitting shield on dark stone. Those studies informed the geometry and lighting of the real-time brushes. The game supplies typography, movement, light and combat geometry.

<details>
<summary>Generation prompts</summary>

### Battle silhouettes · study only

```text
Original pixel art Chinese mythology RPG art direction contact sheet. Six widescreen side view tactical combat keyframes, each tiny pixel heroes lower left against giant boss at right, deep teal mountain landscape. Explore distinct bold negative space: a giant gold sun pierced by an archer's black arrow; vermilion lotus exploding into spear points; a luminous jade waterfall curling into a dragon; a colossal stone axe sundering the sky; a violet eclipse bound by chains; white cranes sweeping a moon. Strict chunky hand-clustered pixels, ink contours, atmospheric stepped planes, no text no UI. Dramatic restraint.
```

### daoyuan.webp · transparent icon

```text
A single precious inventory icon for a Chinese mythology pixel RPG: Hongmeng primordial source, an ancient openwork gold armillary sphere holding one brilliantly glowing faceted cyan jade seed shaped like a curved teardrop, center has one white star, surrounded by two asymmetric curling cinnabar and teal cloud tails. Distinct memorable silhouette, rich deep ink outlines, broad stepped pixel clusters like a 64x64 hand painted sprite, few crisp glints, no base, no shadow, no text, isolated centered on transparent background, square.
```

### omensEast.webp · nine backgrounds

```text
Landscape 3:2 sprite atlas of EXACTLY 3 columns x 3 rows, nine equally sized landscape rectangles edge-to-edge, no space, no frames, no text. Each cell an independent majestic Chinese mythology pixel-art background for a game ultimate, strong chunky stepped pixels like 16bit, dark rich lacquered jewel tones, luminous silhouettes, flowing Chinese ink landscape scroll art, dramatic clouds, powerful contrast, no characters. Row 1: a roaring cyan dragon tsunami over ancient flooded underwater city; black fiery bull horns rising from red volcano; colossal glowing gold nine story pagoda above clouds. Row 2: violet lightning split into two dragon heads; huge purple solar eclipse bound by chains over black lotus; orange sky with nine fiery golden suns one pierced by a giant black arrow. Row 3: giant green banana leaf storm over desert; lone white crane above turquoise lotus pond and white full moon; red banners on snowy mountain summit with golden military tent. Align perfectly to a uniform 3x3 grid.
```

### omensWest.webp · seven backgrounds in use

```text
Landscape 3:2 sprite atlas of EXACTLY 3 columns x 3 rows, nine equally sized landscape rectangles edge-to-edge, no space, no frames, no text. Each cell an independent majestic Chinese mythology pixel-art background for a game ultimate, strong chunky stepped pixels like 16bit, dark rich lacquered jewel tones, luminous silhouettes, flowing Chinese ink landscape scroll art, dramatic clouds, powerful contrast, no characters. Row 1: gigantic bronze axe smashing a red mountain at sunset; golden palace in the purple sky three streams of blue lightning; gigantic winding golden river floating above the clouds. Row 2: radiant red samadhi lotus of fire hovering over a dark red lava lake; a silver moon shaped spade in a sand whirlpool; nine golden rake blades rising above starry celestial river. Row 3: white feathered wings of blue lightning above stormy mountain cliffs; seven golden pearls in a spiral above an emerald sea with a tiger spirit; giant jade yin yang symbol above a steaming red alchemy furnace on a mountaintop. Align perfectly to a uniform 3x3 grid.
```

### immortals.webp · two backgrounds and two rituals

```text
Landscape 3:2 sprite atlas of EXACTLY 2 columns x 2 rows, four equally sized landscape rectangles edge-to-edge, no space, no frames, no text. Each cell an independent majestic Chinese mythology pixel-art background for a game ultimate, strong chunky stepped pixels like 16bit, dark rich lacquered jewel tones, luminous silhouettes, flowing Chinese ink landscape scroll art, dramatic clouds, powerful contrast, no characters. Row 1 left: a monumental golden nine-toothed rake with long handle angled across a starry celestial river. Row 1 right: a gigantic sideways thin silver crescent moon with both points upward, mirrored in a sandy ochre river whirlpool below sandstone cliffs at midnight. Row 2 left: A jade comet streaming into an ornate ancient Chinese armillary sphere above turquoise clouds. Row 2 right: A beautiful golden celestial staircase floating upwards through cinnabar clouds to a brilliant radiant white sun disc, distant small cranes in flight. No frames, 2x2 exact grid.
```

</details>
