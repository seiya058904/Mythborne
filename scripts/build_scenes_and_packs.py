#!/usr/bin/env python3
"""Generate the native pixel landscapes and their material maps, life atlas,
collection dais, sealed packs and the matching card back.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image

import build_forge as forge
import build_heaven as heaven
import build_landscapes as landscapes
import build_observatory as observatory
import build_swordcourt as swordcourt
import build_tidecourt as tidecourt
import build_wrappers
from pixel_lib import (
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
    builders = (
        (tidecourt.east_sea, tidecourt.preview), (forge.flame_mountain, forge.preview),
        (heaven.heaven_gate, heaven.preview), (swordcourt.sword_array, swordcourt.preview),
        (observatory.primordial_chaos, observatory.preview), (landscapes.sanctum, None),
    )
    for i, (build, preview) in enumerate(builders):
        # Contact sheet of stationary layers. Moving wildlife, petals and the
        # four suspended swords are drawn from the sprite atlases at runtime.
        layers = build()
        still = preview(*layers) if preview else None
        composite = landscapes.save(build.__name__, layers, still)
        if composite.size != (sw,sh):
            composite = composite.resize((sw,sh), Image.Resampling.NEAREST)
        overview.paste(composite, (10+(i%2)*(sw+10), 10+(i//2)*(sh+10)))
    overview.save(PREVIEW_DIR / "xuanmo_scenes_overview.png")

    packages = build_wrappers.build(OUT_ASSETS)
    cb_im, cb_msk = build_card_back()
    cb_im.save(OUT_ASSETS / "card_back.png", optimize=True)
    cb_msk.save(OUT_ASSETS / "card_back_mask.png", optimize=True)
    pack_prev = Image.new("RGBA", (680, 420), (14, 18, 28, 255))
    for i, im in enumerate(packages):
        scaled = im.resize((64 * 2, 92 * 2), Image.Resampling.NEAREST)
        pack_prev.alpha_composite(scaled, (20 + i % 3 * 145, 16 + i // 3 * 204))
    pack_prev.alpha_composite(cb_im.resize((96 * 2, 112 * 2), Image.Resampling.NEAREST), (468, 98))
    pack_prev.save(PREVIEW_DIR / "packs_and_back_preview.png")
    print("[OK] Built 5 arenas, sanctum, material maps, life atlas, altar, packs and card back")


if __name__ == "__main__":
    build_all()
