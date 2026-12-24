#!/usr/bin/env python3
"""Generate native 768×432 landscapes and their material maps, life atlas,
collection dais, sealed packs and the matching card back.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image

import build_battlefields as battlefields
import build_landscapes as landscapes
from pixel_lib import (
    MAT_BRONZE,
    MAT_CLOTH,
    MAT_CRYSTAL,
    MAT_EMISSIVE,
    MAT_GOLD,
    MAT_JADE,
    MAT_WEAPON_GOLD,
    PixelCanvas,
    RAMPS,
    hex_rgb,
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUT_ASSETS = PROJECT_ROOT / "public" / "assets"
OUT_SCENES = OUT_ASSETS / "scenes"
PREVIEW_DIR = PROJECT_ROOT / "output" / "art_preview"


def build_pack(tier: int) -> tuple[Image.Image, Image.Image]:
    pw, ph = 64, 92
    c = PixelCanvas(pw, ph)
    styles = [
        ("bronze", "pale_gold", "earth", (255, 222, 125), (140, 95, 55)),      # 0: 玄黄灵囊
        ("indigo", "gold", "violet", (195, 148, 255), (125, 90, 225)),         # 1: 紫霄仙匣
        ("crimson", "gold", "obsidian", (255, 235, 125), (255, 115, 55)),      # 2: 洪荒圣卷
    ]
    body_r, trim_r, accent_r, gem_col, glow_col = styles[tier]
    mat_body = MAT_GOLD if tier >= 1 else MAT_BRONZE

    # Outer crimped foil wrapper body (rich deep metallic foil, NO bright washed-out top-left!)
    c.fill_shaded_polygon(
        [(4, 2), (60, 2), (60, 90), (4, 90)],
        body_r,
        mat=mat_body,
        outline=True,
        folds=0.14,
        grad_strength=0.18,
        metallic=True,
        dither=0.28,
    )
    # Subtle diagonal foil sheen band across pack body
    c.fill_shaded_polygon(
        [(10, 18), (22, 18), (54, 78), (42, 78)],
        trim_r,
        mat=MAT_GOLD,
        outline=False,
        alpha=34,
        grad_strength=0.1,
    )

    # Crisp metallic crimped foil teeth top & bottom (fine 1px alternating ridges!)
    for x in range(6, 59, 3):
        c.fill_shaded_polygon([(x, 2), (x + 2, 2), (x + 2, 10), (x, 10)], trim_r, mat=MAT_GOLD, outline=False, metallic=True, bias=0.04)
        c.fill_shaded_polygon([(x, 82), (x + 2, 82), (x + 2, 90), (x, 90)], trim_r, mat=MAT_GOLD, outline=False, metallic=True, bias=-0.04)
        c.px(x, 3, RAMPS[trim_r][4], MAT_GOLD)
        c.px(x, 88, RAMPS[trim_r][0], MAT_GOLD)

    # Clear gleaming golden tear-strip shimmer band (y=13..15) with real tear notches on left/right!
    c.draw_capsule(4, 14, 60, 14, 1.8, 1.8, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for x in range(7, 58):
        if x % 2 == 0:
            c.px(x, 13, (255, 252, 220), MAT_EMISSIVE)
        c.px(x, 15, RAMPS["gold"][0], MAT_GOLD)
    # Left & right V-notches on tear strip
    for nx in (4, 59):
        c.px(nx, 14, (0, 0, 0, 0))
        c.px(nx + (1 if nx == 4 else -1), 14, (255, 245, 175), MAT_EMISSIVE)

    # Deep jewel-toned inner mythic panel
    c.fill_shaded_polygon(
        [(9, 19), (55, 19), (55, 77), (9, 77)],
        accent_r,
        mat=MAT_CLOTH,
        outline=True,
        bias=-0.12,
        grad_strength=0.14,
        dither=0.25,
    )
    # Double hairline gold inner border
    for x in range(10, 55):
        c.px(x, 20, RAMPS[trim_r][2], MAT_GOLD)
        c.px(x, 76, RAMPS[trim_r][1], MAT_GOLD)
    for y in range(20, 77):
        c.px(10, y, RAMPS[trim_r][2], MAT_GOLD)
        c.px(54, y, RAMPS[trim_r][1], MAT_GOLD)

    # Ornate Dragon-Cloud Corner Embossing (云纹包角) in all 4 inner corners!
    for cx_c, cy_c, fx, fy in ((13, 23, 1, 1), (51, 23, -1, 1), (13, 73, 1, -1), (51, 73, -1, -1)):
        for ox, oy in ((0, 0), (1, 0), (2, 0), (3, 0), (0, 1), (0, 2), (0, 3), (2, 2), (3, 1), (1, 3)):
            c.px(cx_c + ox * fx, cy_c + oy * fy, RAMPS[trim_r][3] if (ox + oy) <= 2 else RAMPS[trim_r][2], MAT_GOLD)

    # Subtle ambient glow behind crest
    c.draw_radial_glow(32, 48, 22, glow_col, 0.38, mat=None, rings=4)

    # Central Sculpted Glowing Bagua / Dragon-Taiji Crest!
    c.draw_bagua_halo(32, 48, 17.5, 11.5, trim_r, mat=MAT_WEAPON_GOLD, spokes=8)
    if tier == 2:
        # Primordial tier: blazing Taiji + dragon-flame diamond core!
        c.draw_taiji_medallion(32, 48, 9.5, "pale_gold", "obsidian", "gold", MAT_WEAPON_GOLD, MAT_CRYSTAL, MAT_JADE, MAT_EMISSIVE)
        c.fill_shaded_ellipse(32, 48, 2.8, 2.8, "flame", mat=MAT_EMISSIVE, outline=False)
    else:
        c.fill_shaded_ellipse(32, 48, 9.5, 9.5, body_r, mat=MAT_CRYSTAL, outline=True, metallic=True)
        c.fill_shaded_polygon([(32, 39), (40, 48), (32, 57), (24, 48)], trim_r, mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
        c.fill_shaded_ellipse(32, 48, 3.2, 3.2, "flame" if tier == 0 else "thunder", mat=MAT_EMISSIVE, outline=False)
    c.px(32, 48, (255, 255, 255), MAT_EMISSIVE)

    # Crisp Rarity Diamond Pips near bottom
    count = tier + 3
    for i in range(count):
        px = 32 - (count - 1) * 3 + i * 6
        c.px(px, 70, (255, 255, 240), MAT_EMISSIVE)
        c.px(px - 1, 70, gem_col, MAT_EMISSIVE)
        c.px(px + 1, 70, gem_col, MAT_EMISSIVE)
        c.px(px, 69, gem_col, MAT_EMISSIVE)
        c.px(px, 71, gem_col, MAT_EMISSIVE)
    return c.to_images()


def build_card_back() -> tuple[Image.Image, Image.Image]:
    c = PixelCanvas(96, 112)
    # Deep midnight celestial lapis background (NO washed-out light periwinkle corner!)
    c.fill_sky_gradient(hex_rgb("#070B18"), hex_rgb("#111936"), hex_rgb("#080E20"), mat=MAT_CLOTH)

    # Outer double-beveled burnished gold frame
    c.fill_shaded_polygon([(3, 3), (93, 3), (93, 109), (3, 109)], "gold", mat=MAT_GOLD, outline=True, grad_strength=0.18, metallic=True)
    c.fill_shaded_polygon([(7, 7), (89, 7), (89, 105), (7, 105)], "dark_lapis", mat=MAT_CLOTH, outline=True, bias=-0.06, grad_strength=0.12)

    # Delicate dark celestial diamond lattice filigree across inner field
    for y in range(12, 101, 2):
        for x in range(12, 85, 2):
            if (x + y) % 10 == 0 or (x - y) % 10 == 0:
                c.px(x, y, (34, 48, 86), MAT_CLOTH)

    # Inner hairline gold rule
    for x in range(10, 86):
        c.px(x, 10, RAMPS["gold"][2], MAT_GOLD)
        c.px(x, 102, RAMPS["gold"][1], MAT_GOLD)
    for y in range(10, 103):
        c.px(10, y, RAMPS["gold"][2], MAT_GOLD)
        c.px(86, y, RAMPS["gold"][1], MAT_GOLD)

    # Ornate Chinese Cloud-Scroll Corner Brackets (祥云回纹包角)
    for cx_c, cy_c, fx, fy in ((14, 14, 1, 1), (82, 14, -1, 1), (14, 98, 1, -1), (82, 98, -1, -1)):
        c.fill_shaded_polygon(
            [(cx_c, cy_c - 3 * fy), (cx_c + 6 * fx, cy_c - 3 * fy), (cx_c + 6 * fx, cy_c + 1 * fy), (cx_c + 1 * fx, cy_c + 1 * fy), (cx_c + 1 * fx, cy_c + 6 * fy), (cx_c - 3 * fx, cy_c + 6 * fy)],
            "gold",
            mat=MAT_GOLD,
            outline=True,
            metallic=True,
        )
        c.draw_cloud_scroll(cx_c + 7 * fx, cy_c + 5 * fy, 1.0, "gold", MAT_GOLD, flip_x=fx)

    # Central Luminous Celestial Bagua Astrolabe & TRUE Curved S-Curve Taiji Yin-Yang!
    c.draw_radial_glow(48, 56, 36, (255, 208, 105), 0.24, mat=None, rings=5)
    c.draw_bagua_halo(48, 56, 33, 23, "gold", mat=MAT_WEAPON_GOLD, spokes=8)
    c.draw_taiji_medallion(48, 56, 15.0, "pale_gold", "obsidian", "gold", MAT_WEAPON_GOLD, MAT_CRYSTAL, MAT_JADE, MAT_EMISSIVE)

    # Cardinal gold diamond accents
    for dx, dy in ((48, 16), (48, 96), (16, 56), (80, 56)):
        c.fill_shaded_polygon([(dx, dy - 3), (dx + 3, dy), (dx, dy + 3), (dx - 3, dy)], "pale_gold", mat=MAT_EMISSIVE, outline=True)

    return c.to_images()


def build_all() -> None:
    OUT_SCENES.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    landscapes.build_life()
    landscapes.altar().save(OUT_SCENES / "altar.png", optimize=True)
    sw, sh = landscapes.W, landscapes.H
    overview = Image.new("RGBA", (sw*2+30, sh*3+40), (10,11,16,255))
    layers = (
        battlefields.east_sea, battlefields.flame_mountain, battlefields.heaven_gate,
        battlefields.sword_array, battlefields.primordial_chaos, landscapes.sanctum,
    )
    for i, build in enumerate(layers):
        # Contact sheet of stationary layers. Moving wildlife, petals and the
        # four suspended swords are drawn from the sprite atlases at runtime.
        composite = landscapes.save(build.__name__, build())
        overview.paste(composite, (10+(i%2)*(sw+10), 10+(i//2)*(sh+10)))
    overview.save(PREVIEW_DIR / "xuanmo_scenes_overview.png")

    pack_names = ["pack_bronze", "pack_epic", "pack_primordial"]
    for idx, pname in enumerate(pack_names):
        im, msk = build_pack(idx)
        im.save(OUT_ASSETS / f"{pname}.png", optimize=True)
        msk.save(OUT_ASSETS / f"{pname}_mask.png", optimize=True)

    cb_im, cb_msk = build_card_back()
    cb_im.save(OUT_ASSETS / "card_back.png", optimize=True)
    cb_msk.save(OUT_ASSETS / "card_back_mask.png", optimize=True)

    # Preview packs + card back cleanly composited on dark showcase slate (NO white boxes!)
    pack_prev = Image.new("RGBA", (680, 260), (14, 18, 28, 255))
    for i, pname in enumerate(pack_names):
        im = Image.open(OUT_ASSETS / f"{pname}.png").resize((64 * 2, 92 * 2), Image.NEAREST)
        pack_prev.alpha_composite(im, (20 + i * 145, 38))
    pack_prev.alpha_composite(cb_im.resize((96 * 2, 112 * 2), Image.NEAREST), (468, 18))
    pack_prev.save(PREVIEW_DIR / "packs_and_back_preview.png")
    print("[OK] Built 5 arenas, sanctum, material maps, life atlas, altar, packs and card back")


if __name__ == "__main__":
    build_all()
