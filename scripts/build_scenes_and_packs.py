#!/usr/bin/env python3
"""
Builds all 5 Octopath HD-2D 3-Layer Parallax Mythic Pixel Battlefields (480x270 each x 3 layers:
  - {sid}_far.png: moody atmospheric skies, curved-eave palaces, mountains & soft god-rays
  - {sid}_mid.png: deep velvety dark perspective tiled stone arena dais, corner lanterns & Bagua duel circle
  - {sid}_fg.png:  transparent-center foreground parallax framing (pillars, coral, crags, chains, monoliths)
plus 3 polished Foil Booster Packs (64x92 + mask) and the ornate Mythic Card Back (96x112 + mask).
"""
from __future__ import annotations

import math
from pathlib import Path
import numpy as np
from PIL import Image

from pixel_lib import (
    MAT_AURA_HOLO,
    MAT_BRONZE,
    MAT_CLOTH,
    MAT_CRYSTAL,
    MAT_EMISSIVE,
    MAT_GOLD,
    MAT_JADE,
    MAT_SILVER,
    MAT_SKY,
    MAT_WEAPON_GOLD,
    PixelCanvas,
    RAMPS,
    RAMP_ARRAYS,
    hex_rgb,
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUT_ASSETS = PROJECT_ROOT / "public" / "assets"
OUT_SCENES = OUT_ASSETS / "scenes"
PREVIEW_DIR = PROJECT_ROOT / "output" / "art_preview"

SW, SH = 480, 270


# ==============================================================================
# ARCHITECTURAL & LANDSCAPE PIXEL HELPERS
# ==============================================================================

def draw_pagoda_silhouette(
    c: PixelCanvas,
    cx: int,
    base_y: int,
    scale: float,
    roof_ramp: str,
    wall_ramp: str | None = None,
    glow_col: tuple[int, int, int] | None = None,
    tiers: int = 4,
) -> None:
    """Refined Chinese curved upturned-eave palace / pagoda in crisp HD-2D pixel art."""
    w_ramp = wall_ramp or roof_ramp
    y = float(base_y)
    # Stone terrace foundation base
    base_w = int(42 * scale)
    c.fill_shaded_polygon(
        [(cx - base_w, y + 4 * scale), (cx + base_w, y + 4 * scale), (cx + base_w * 0.88, y - 3 * scale), (cx - base_w * 0.88, y - 3 * scale)],
        w_ramp,
        outline=False,
        bias=-0.26,
        grad_strength=0.14,
    )
    for t in range(tiers):
        w = (35 - t * 6.2) * scale
        h = (12.5 - t * 1.1) * scale
        # Recessed walls with pillars
        c.fill_shaded_polygon(
            [(cx - w * 0.62, y), (cx + w * 0.62, y), (cx + w * 0.58, y - h), (cx - w * 0.58, y - h)],
            w_ramp,
            outline=False,
            bias=-0.24,
            grad_strength=0.14,
        )
        # Warm glowing palace windows
        if glow_col:
            win_y = int(round(y - h * 0.48))
            span = max(1, int(w * 0.36))
            for wx in (-span, 0, span):
                if t == tiers - 1 and wx != 0:
                    continue
                c.px(cx + wx, win_y, glow_col)
                c.px(cx + wx, win_y - 1, glow_col)
                c.px(cx + wx + 1, win_y, glow_col)
        # Sweeping concave upturned Chinese eaves (飞檐翘角)
        eave_y = y - h
        roof_pts = [
            (cx - w - 5 * scale, eave_y - 3.5 * scale),
            (cx - w * 0.82, eave_y + 1.8 * scale),
            (cx + w * 0.82, eave_y + 1.8 * scale),
            (cx + w + 5 * scale, eave_y - 3.5 * scale),
            (cx + w * 0.62, eave_y - 2.6 * scale),
            (cx + w * 0.42, eave_y - 6.2 * scale),
            (cx - w * 0.42, eave_y - 6.2 * scale),
            (cx - w * 0.62, eave_y - 2.6 * scale),
        ]
        c.fill_shaded_polygon(roof_pts, roof_ramp, outline=False, bias=-0.04, grad_strength=0.22)
        # Crisp ridge highlight along upper eave
        c.draw_capsule(cx - w * 0.44, eave_y - 6.0 * scale, cx + w * 0.44, eave_y - 6.0 * scale, 0.7, 0.7, roof_ramp, outline=False, bias=0.18)
        y = eave_y - 5.2 * scale
    # Ornate golden spire finial (宝顶)
    c.draw_capsule(cx, y + 1, cx, y - 12 * scale, 1.5, 0.5, "gold", outline=False, metallic=True)
    c.fill_shaded_ellipse(cx, y - 6 * scale, 2.2 * scale, 1.8 * scale, "gold", outline=False, metallic=True)


def draw_mountain_range(
    c: PixelCanvas,
    y_base: int,
    amp: float,
    freq: float,
    seed: float,
    ramp: str,
    bias: float = -0.22,
    alpha: int = 255,
) -> None:
    pts: list[tuple[float, float]] = [(0, SH)]
    for x in range(0, SW + 6, 6):
        ridge = (
            math.sin(x * freq + seed) * amp
            + math.sin(x * freq * 2.4 + seed * 1.7) * (amp * 0.42)
            + abs(math.cos(x * freq * 0.72 - seed)) * (amp * 0.48)
        )
        pts.append((x, y_base - ridge))
    pts.append((SW, SH))
    c.fill_shaded_polygon(pts, ramp, outline=False, bias=bias, folds=0.05, grad_strength=0.18, alpha=alpha)


def draw_perspective_arena_dais(
    c: PixelCanvas,
    floor_ramp: str,
    trim_ramp: str,
    glow_col: tuple[int, int, int],
    lantern_col: tuple[int, int, int] = (255, 195, 95),
    magma_cracks: bool = False,
) -> None:
    """
    Octopath HD-2D deep velvety dark perspective stone dais:
    - Low-value rich slate/obsidian stonework so colorful 3D deity cards POP dramatically!
    - Vectorized perspective masonry tiles with mortar seams, subtle bevels & stone variation
    - Carved horizon stone balustrade, restrained central Bagua duel circle & warm corner lanterns
    """
    ramp = RAMP_ARRAYS[floor_ramp]
    trim_rgb = RAMPS[trim_ramp]

    # 1. Outer stone dais silhouette mask & stepped stone curb (y=98..270)
    y_top = 102
    y_bot = SH - 1
    yy, xx = np.mgrid[y_top : y_bot + 1, 0:SW]
    t_y = (yy - y_top) / max(1.0, float(y_bot - y_top))  # 0 at horizon -> 1 at bottom

    # Trapezoid horizontal bounds
    left_edge = 36.0 * (1.0 - t_y) + 2.0 * t_y
    right_edge = (SW - 36.0) * (1.0 - t_y) + (SW - 2.0) * t_y
    in_dais = (xx >= left_edge) & (xx <= right_edge)

    # True perspective projection coordinates (u, v) for stone masonry tiles!
    # Perspective depth z scales inversely with distance from vanishing point y_vp = -75
    y_vp = -75.0
    depth_z = 260.0 / np.maximum(20.0, (yy - y_vp))  # decreases toward bottom (closer)
    persp_v = (depth_z[0, 0] - depth_z) * 5.2  # 0 at top -> ~7.5 tile rows at bottom
    row_idx = np.floor(persp_v).astype(np.int32)
    row_frac = persp_v - row_idx

    persp_u = (xx - SW * 0.5) * (depth_z / depth_z[0, 0]) * 0.036 + (row_idx % 2) * 0.5
    col_idx = np.floor(persp_u).astype(np.int32)
    col_frac = persp_u - col_idx

    # Subtle per-stone deterministic tonal variation (weathered temple ashlar masonry)
    tile_hash = ((row_idx * 73856093) ^ (col_idx * 19349663)) & 255
    tile_var = (tile_hash.astype(np.float32) / 255.0 - 0.5) * 0.14

    # Mortar groove & subtle top-edge stone bevel highlight
    is_h_mortar = row_frac < 0.065
    is_h_bevel = (row_frac >= 0.065) & (row_frac < 0.13)
    is_v_mortar = (col_frac < 0.042) | (col_frac > 0.958)
    is_mortar = is_h_mortar | is_v_mortar

    # Edge vignette keeps flanks deep dark & combat center velvety dark-mid
    edge_dist = np.minimum(xx - left_edge, right_edge - xx) / 68.0
    vignette = np.clip(edge_dist, 0.0, 1.0)

    # Base low-key value (~0.24..0.44 on our dark floor ramp — NEVER glaring white!)
    val = 0.24 + 0.16 * vignette + (1.0 - t_y) * 0.07 + tile_var
    val = np.where(is_h_bevel, val + 0.09, val)
    val = np.where(is_mortar, 0.04, val)

    # Recessed inner ritual border frame inset ~14px from sides
    in_border = in_dais & ((xx < left_edge + 13) | (xx > right_edge - 13) | (yy < y_top + 7))
    val = np.where(in_border & ~is_mortar, val - 0.06, val)

    cols = c._sample_ramp_grid(floor_ramp, val, y_top, y_bot, 0, SW - 1, dither=0.35)

    # Optional subtle smoldering magma cracks in volcanic mortar seams!
    if magma_cracks:
        glow_seam = in_dais & is_mortar & (((row_idx * 5 + col_idx * 3) % 7 == 0) | ((np.abs(xx - 240) < 38) & (row_idx % 2 == 0))) & (t_y > 0.14)
        if np.any(glow_seam):
            cols[glow_seam] = np.array((128, 30, 18), dtype=np.uint8)

    c._write_masked_region(y_top, y_bot, 0, SW - 1, in_dais, cols, 255, None)

    # 2. Carved rear stone balustrade curb & gilded Chinese trim along horizon (y=98..107)
    c.fill_shaded_polygon(
        [(32, 98), (448, 98), (452, 106), (28, 106)],
        floor_ramp,
        outline=True,
        bias=-0.10,
        grad_strength=0.12,
    )
    # Carved stone rail posts along rear horizon (framing top combat zone without blocking cards)
    for rx in range(62, 422, 36):
        c.fill_shaded_polygon([(rx - 3, 94), (rx + 3, 94), (rx + 3, 103), (rx - 3, 103)], floor_ramp, outline=True, bias=0.05, grad_strength=0.14)
        c.px(rx, 95, trim_rgb[2])
    # Crisp gilded inlay stripe along rear terrace edge
    for x in range(36, 444):
        c.px(x, 103, trim_rgb[1] if (x // 6) % 2 == 0 else trim_rgb[2])
        c.px(x, 104, tuple(int(v) for v in ramp[0]))

    # 3. Restrained, elegant Central Duel Horizon Line & Glowing Bagua Circle (y=174)
    # Subtle dark carved trench + muted glowing rune line so cards pop right on top!
    c.draw_capsule(36, 175, 444, 175, 1.4, 1.4, floor_ramp, outline=False, bias=-0.42)
    c.draw_capsule(44, 174, 436, 174, 0.9, 0.9, trim_ramp, outline=False, bias=0.02, alpha=165)
    c.draw_radial_glow(240, 174, 46, glow_col, 0.22, mat=None, rings=5)
    c.draw_bagua_halo(240, 174, 34, 24, trim_ramp, mat=MAT_AURA_HOLO, spokes=8, alpha=185)
    # Delicate inner ring
    c.draw_bagua_halo(240, 174, 15, 13, trim_ramp, mat=MAT_AURA_HOLO, spokes=4, alpha=135)

    # 4. Sculpted Chinese Stone & Bronze Corner Brazier Lanterns (casting warm localized pools!)
    for lx, ly, sc in ((46, 104, 1.0), (434, 104, 1.0), (22, 244, 1.15), (458, 244, 1.15)):
        # Warm glow pool cast on nearby stones
        c.draw_radial_glow(lx, ly - 8 * sc, 34 * sc, lantern_col, 0.34, mat=None, rings=5)
        # Carved pedestal
        c.fill_shaded_polygon(
            [(lx - 8 * sc, ly + 10 * sc), (lx + 8 * sc, ly + 10 * sc), (lx + 6 * sc, ly - 5 * sc), (lx - 6 * sc, ly - 5 * sc)],
            floor_ramp,
            outline=True,
            bias=0.04,
            grad_strength=0.16,
        )
        c.draw_capsule(lx - 7 * sc, ly - 5 * sc, lx + 7 * sc, ly - 5 * sc, 1.5 * sc, 1.5 * sc, trim_ramp, outline=True, metallic=True)
        # Lantern flame bowl & eaves cap
        c.fill_shaded_ellipse(lx, ly - 11 * sc, 4.6 * sc, 5.4 * sc, "flame", outline=False, dither=0.2)
        c.px(int(lx), int(ly - 12 * sc), (255, 255, 238))
        # Tiny upturned roof cap over lantern
        c.fill_shaded_polygon(
            [(lx - 9 * sc, ly - 17 * sc), (lx + 9 * sc, ly - 17 * sc), (lx + 4 * sc, ly - 21 * sc), (lx - 4 * sc, ly - 21 * sc)],
            trim_ramp,
            outline=True,
            metallic=True,
        )


def draw_hanging_lantern(c: PixelCanvas, cx: int, cy: int, glow_col: tuple[int, int, int]) -> None:
    """Delicate Chinese palace hanging lantern for foreground upper corners."""
    c.draw_capsule(cx, 0, cx, cy - 9, 0.8, 0.8, "gold", outline=False)
    c.draw_radial_glow(cx, cy, 28, glow_col, 0.42, mat=None, rings=5)
    c.fill_shaded_ellipse(cx, cy, 6.5, 8.5, "crimson", outline=True, dither=0.2)
    c.fill_shaded_ellipse(cx, cy, 3.2, 5.0, "flame", outline=False, dither=0.2)
    c.draw_capsule(cx - 5, cy - 8, cx + 5, cy - 8, 1.5, 1.5, "gold", outline=True, metallic=True)
    c.draw_capsule(cx - 4, cy + 8, cx + 4, cy + 8, 1.3, 1.3, "gold", outline=True, metallic=True)
    c.draw_capsule(cx, cy + 10, cx, cy + 18, 1.1, 0.7, "crimson", outline=False)


def draw_pillar_column(
    c: PixelCanvas,
    px: int,
    width: int,
    top_y: int,
    bot_y: int,
    body_ramp: str,
    trim_ramp: str,
    band_ys: tuple[int, ...],
    coiled_dragon: bool = False,
) -> None:
    """Rich sculpted cylindrical temple pillar with carved gold/jade relief bands."""
    hw = width // 2
    c.fill_shaded_polygon(
        [(px - hw, bot_y), (px + hw, bot_y), (px + hw - 1, top_y), (px - hw + 1, top_y)],
        body_ramp,
        outline=True,
        bias=-0.08,
        grad_strength=0.28,
        folds=0.10,
    )
    if coiled_dragon:
        for i in range(len(band_ys) - 1):
            y0, y1 = band_ys[i], band_ys[i + 1]
            c.draw_bezier_ribbon(
                (px - hw + 2, y0 + 6),
                (px + hw, y0 + 18),
                (px - hw, y1 - 16),
                (px + hw - 2, y1 - 6),
                2.6,
                2.2,
                trim_ramp,
                outline=True,
                scales=True,
                metallic=True,
            )
    for ry in band_ys:
        c.draw_capsule(px - hw - 2, ry, px + hw + 2, ry, 2.8, 2.8, trim_ramp, outline=True, metallic=True)
        c.draw_capsule(px - hw - 1, ry + 4, px + hw + 1, ry + 4, 1.2, 1.2, trim_ramp, outline=False, bias=-0.12)


# ==============================================================================
# 5 OCTOPATH HD-2D 3-LAYER BATTLEFIELDS (far, mid, fg)
# ==============================================================================

def build_scene_east_sea() -> tuple[Image.Image, Image.Image, Image.Image]:
    # FAR: Deep moody abyssal ocean vault + soft muted underwater caustics + East Sea Dragon Palace
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#020814"), hex_rgb("#061B33"), hex_rgb("#0B3446"), mid_pos=0.55)
    far.draw_radial_glow(240, 38, 125, (42, 165, 200), 0.34, mat=None, rings=6)
    # Soft, muted translucent underwater caustic shafts (NEVER blinding white!)
    for sx, w_top, w_bot in ((68, 20, 48), (174, 24, 58), (300, 22, 52), (402, 18, 44)):
        far.fill_shaded_polygon(
            [(sx, 0), (sx + w_top, 0), (sx + w_bot + 26, 155), (sx + 22, 155)],
            "azure",
            outline=False,
            bias=-0.08,
            grad_strength=0.14,
            alpha=44,
        )
    # Multi-layered abyssal mountain & reef ridges
    draw_mountain_range(far, 146, 26, 0.020, 0.8, "dark_jade_slate", bias=-0.20)
    draw_mountain_range(far, 134, 16, 0.032, 2.4, "dark_jade_slate", bias=-0.30)
    # Ornate East Sea Dragon Palace (东海龙宫) with curved emerald-jade eaves
    draw_pagoda_silhouette(far, 240, 114, 1.38, "jade", wall_ramp="dark_jade_slate", glow_col=(145, 255, 232))
    draw_pagoda_silhouette(far, 108, 124, 0.88, "azure", wall_ramp="dark_jade_slate", glow_col=(115, 235, 255), tiers=3)
    draw_pagoda_silhouette(far, 372, 124, 0.88, "azure", wall_ramp="dark_jade_slate", glow_col=(115, 235, 255), tiers=3)
    # Delicate abyssal bioluminescent plankton motes
    for i in range(28):
        bx = (i * 83 + 17) % (SW - 16) + 8
        by = (i * 47 + 11) % 92 + 6
        far.px(bx, by, (110, 235, 245, 165))

    # MID: Deep velvety dark-jade tiled arena floor so cards pop vibrantly!
    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(mid, "dark_jade_slate", "jade", (75, 230, 235), lantern_col=(105, 245, 220))

    # FG: Transparent-center HD-2D foreground framing — Jade Dragon Pillars, Hanging Kelp & Coral!
    fg = PixelCanvas(SW, SH)
    # Flanking carved Jade Dragon Pillars along extreme left/right (x=0..34, x=446..480)
    draw_pillar_column(fg, 16, 24, 10, 270, "dark_jade_slate", "gold", (48, 114, 180, 242), coiled_dragon=True)
    draw_pillar_column(fg, 464, 24, 10, 270, "dark_jade_slate", "gold", (48, 114, 180, 242), coiled_dragon=True)
    # Glowing sea-pearls perched on pillar capitals
    for px in (16, 464):
        fg.draw_radial_glow(px, 28, 22, (95, 245, 255), 0.42, mat=None, rings=4)
        fg.fill_shaded_ellipse(px, 28, 5.5, 5.5, "azure", outline=True)
        fg.px(px - 1, 26, (255, 255, 255))
    # Swaying organic serrated kelp fronds hanging from upper corners
    for x0, side, length in ((24, 1, 74), (42, 1, 56), (56, 1, 38), (456, -1, 74), (438, -1, 56), (424, -1, 38)):
        fg.draw_bezier_ribbon(
            (x0, 0),
            (x0 + side * 12, length * 0.35),
            (x0 - side * 4, length * 0.68),
            (x0 + side * 10, length),
            3.6,
            0.9,
            "kelp",
            outline=True,
            wave_amp=2.6,
            folds=0.14,
            alpha=235,
        )
    # Multi-branched organic fan corals in lower corners (staying outside x=74..406)
    for cx, side in ((16, 1), (464, -1)):
        branches = [
            ((cx, 270), (cx + side * 14, 240), (cx + side * 26, 214), (cx + side * 38, 188), 5.2, 1.1),
            ((cx + side * 14, 242), (cx + side * 28, 232), (cx + side * 42, 224), (cx + side * 54, 206), 3.4, 0.9),
            ((cx + side * 22, 222), (cx + side * 32, 208), (cx + side * 44, 198), (cx + side * 52, 182), 2.4, 0.8),
            ((cx + side * 10, 258), (cx + side * 30, 252), (cx + side * 46, 244), (cx + side * 62, 230), 3.2, 0.9),
        ]
        for p0, p1, p2, p3, w0, w1 in branches:
            fg.draw_bezier_ribbon(p0, p1, p2, p3, w0, w1, "coral_dark", outline=True)
        fg.draw_bezier_ribbon((cx + side * 4, 270), (cx + side * 20, 258), (cx + side * 42, 260), (cx + side * 64, 252), 4.2, 1.1, "kelp", outline=True)
    # Luminescent rising bubble motes along extreme flanks
    for bx, by in ((42, 146), (54, 118), (38, 184), (438, 140), (426, 112), (442, 178)):
        fg.fill_shaded_ellipse(bx, by, 2.2, 2.2, "azure", outline=False, alpha=175)
        fg.px(bx - 1, by - 1, (235, 255, 255, 210))

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


def build_scene_flame_mountain() -> tuple[Image.Image, Image.Image, Image.Image]:
    # FAR: Smoldering ash-crimson sky + volcanic mountain ridges + glowing magma caldera
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#110306"), hex_rgb("#3C0B0C"), hex_rgb("#7F240D"), mid_pos=0.58)
    far.draw_radial_glow(240, 74, 138, (255, 105, 32), 0.46, mat=None, rings=6)
    draw_mountain_range(far, 142, 34, 0.022, 1.7, "dark_volcanic", bias=-0.16)
    # Towering jagged smoking caldera volcano peak at center horizon (sculpted notched crater rim!)
    caldera = [
        (164, 142),
        (196, 86),
        (212, 52),
        (228, 66),
        (242, 62),
        (254, 68),
        (268, 50),
        (286, 84),
        (316, 142),
    ]
    far.fill_shaded_polygon(caldera, "dark_volcanic", outline=False, bias=-0.06, grad_strength=0.18)
    far.draw_radial_glow(240, 62, 56, (255, 145, 42), 0.56, mat=None, rings=5)
    # Organic jagged magma streams winding down volcano slope
    far.draw_jagged_crack([(238, 64), (232, 78), (242, 92), (234, 108), (244, 126), (236, 140)], 3.2, "flame")
    far.draw_jagged_crack([(248, 66), (258, 82), (254, 98), (266, 114), (262, 134)], 1.8, "vermilion")
    # Billowing backlit ash clouds above caldera
    far.draw_clouds(32, "dark_volcanic", seed=3.4, count=5, alpha=165, scale=1.5)
    for i in range(30):
        ex = (i * 71 + 29) % (SW - 16) + 8
        ey = (i * 43 + 17) % 102 + 8
        far.px(ex, ey, (255, 175, 65, 200))

    # MID: Charred obsidian-basalt perspective arena with glowing magma mortar cracks!
    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(mid, "dark_volcanic", "vermilion", (255, 118, 38), lantern_col=(255, 145, 48), magma_cracks=True)

    # FG: Jagged volcanic obsidian crags with forked magma fissures & rising lava sparks!
    fg = PixelCanvas(SW, SH)
    for side, x_edge in ((1, 0), (-1, SW)):
        # Towering foreground volcanic crag framing side edge
        crag = [
            (x_edge, 270),
            (x_edge, 48),
            (x_edge + side * 26, 74),
            (x_edge + side * 46, 128),
            (x_edge + side * 34, 184),
            (x_edge + side * 56, 224),
            (x_edge + side * 66, 270),
        ]
        fg.fill_shaded_polygon(crag, "dark_volcanic", outline=True, bias=-0.10, grad_strength=0.22)
        # Jagged forked molten magma cracks tucked cleanly inside the faceted volcanic crag!
        fg.draw_jagged_crack(
            [
                (x_edge + side * 14, 108),
                (x_edge + side * 26, 132),
                (x_edge + side * 16, 162),
                (x_edge + side * 28, 192),
                (x_edge + side * 20, 222),
                (x_edge + side * 36, 250),
            ],
            2.0,
            "flame",
            glow_col=(255, 105, 32),
        )
        fg.draw_jagged_crack(
            [
                (x_edge + side * 26, 132),
                (x_edge + side * 36, 146),
                (x_edge + side * 30, 162),
            ],
            1.1,
            "vermilion",
        )
        fg.draw_jagged_crack(
            [
                (x_edge + side * 28, 192),
                (x_edge + side * 42, 214),
                (x_edge + side * 46, 232),
            ],
            1.1,
            "vermilion",
        )
        # Subtle warm magma rim-light along inner crag edge for HD-2D silhouette clarity
        fg.draw_capsule(x_edge + side * 26, 74, x_edge + side * 46, 128, 0.9, 0.9, "vermilion", outline=False, alpha=165)
        fg.draw_capsule(x_edge + side * 46, 128, x_edge + side * 34, 184, 0.8, 0.8, "vermilion", outline=False, alpha=145)
        # Jagged overhanging obsidian rock lip at upper corner
        overhang = [
            (x_edge, 0),
            (x_edge + side * 74, 0),
            (x_edge + side * 52, 22),
            (x_edge + side * 22, 34),
            (x_edge, 52),
        ]
        fg.fill_shaded_polygon(overhang, "dark_volcanic", outline=True, bias=-0.16)
        # Glowing ember vent pool at bottom corner
        fg.draw_radial_glow(x_edge + side * 38, 254, 30, (255, 115, 32), 0.48, mat=None, rings=5)
        fg.fill_shaded_ellipse(x_edge + side * 38, 258, 12.0, 5.0, "flame", outline=False)
        # Rising ember sparks along edges
        for sx, sy in ((46, 152), (58, 194), (36, 108), (62, 232), (52, 70)):
            px = x_edge + side * sx
            fg.px(px, sy, (255, 225, 110))
            fg.px(px, sy + 1, (255, 125, 38, 185))

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


def build_scene_heaven_gate() -> tuple[Image.Image, Image.Image, Image.Image]:
    # FAR: Regal twilight celestial court + starry heavens + Southern Heavenly Gate Palace + golden clouds
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#070E22"), hex_rgb("#182E5C"), hex_rgb("#684D28"), mid_pos=0.58)
    far.draw_radial_glow(240, 54, 138, (255, 218, 120), 0.42, mat=None, rings=6)
    # Crisp celestial stars in upper night sky
    for i in range(36):
        sx = (i * 89 + 13) % (SW - 16) + 8
        sy = (i * 37 + 7) % 68 + 4
        far.px(sx, sy, (255, 248, 215, 210) if i % 2 == 0 else (180, 215, 255, 175))
    # Towering Southern Heavenly Gate imperial palace complex
    draw_pagoda_silhouette(far, 240, 114, 1.50, "gold", wall_ramp="crimson", glow_col=(255, 248, 190))
    draw_pagoda_silhouette(far, 98, 126, 0.92, "pale_gold", wall_ramp="indigo", glow_col=(255, 235, 165), tiers=3)
    draw_pagoda_silhouette(far, 382, 126, 0.92, "pale_gold", wall_ramp="indigo", glow_col=(255, 235, 165), tiers=3)
    # Sea of auspicious twilight clouds beneath palace
    far.draw_clouds(118, "pale_gold", seed=1.2, count=7, alpha=165, scale=1.25)

    # MID: Deep midnight lapis-marble celestial terrace with gilded inlay & warm golden braziers
    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(mid, "dark_lapis", "gold", (255, 215, 105), lantern_col=(255, 215, 110))

    # FG: Monumental Crimson-Gold Heavenly Gate Dragon Pillars + Hanging Lanterns + Drifting Clouds!
    fg = PixelCanvas(SW, SH)
    draw_pillar_column(fg, 16, 26, 8, 270, "crimson", "gold", (44, 108, 172, 236), coiled_dragon=True)
    draw_pillar_column(fg, 464, 26, 8, 270, "crimson", "gold", (44, 108, 172, 236), coiled_dragon=True)
    # Ornate upturned golden gate-eave corners at top-left & top-right
    for side, x_edge in ((1, 0), (-1, SW)):
        eave = [
            (x_edge, 0),
            (x_edge + side * 78, 0),
            (x_edge + side * 66, 18),
            (x_edge + side * 34, 22),
            (x_edge, 28),
        ]
        fg.fill_shaded_polygon(eave, "gold", outline=True, bias=0.04, metallic=True)
    # Glowing hanging palace lanterns swinging gracefully in upper corners
    draw_hanging_lantern(fg, 54, 34, (255, 185, 72))
    draw_hanging_lantern(fg, 426, 34, (255, 185, 72))
    # Layered scrolling Chinese Auspicious Cloud Banks (祥云团) curling across bottom corners!
    fg.draw_auspicious_cloud_bank(32, 254, scale=1.15, ramp_name="pale_gold", flip_x=1, alpha=215)
    fg.draw_auspicious_cloud_bank(448, 254, scale=1.15, ramp_name="pale_gold", flip_x=-1, alpha=215)

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


def build_scene_sword_array() -> tuple[Image.Image, Image.Image, Image.Image]:
    # FAR: Cosmic violet sword-array abyss + colossal arcane Bagua + 4 Floating Elemental Sword Monoliths
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#060412"), hex_rgb("#1A0D38"), hex_rgb("#35102C"), mid_pos=0.58)
    far.draw_radial_glow(240, 68, 132, (165, 85, 245), 0.44, mat=None, rings=6)
    far.draw_bagua_halo(240, 72, 68, 56, "violet", mat=MAT_AURA_HOLO, spokes=8, alpha=185)
    draw_mountain_range(far, 146, 30, 0.026, 4.1, "dark_violet_slate", bias=-0.24)
    # 4 Colossal Floating Elemental Sword Monoliths (诛仙四剑) levitating with hilts clearly above wall!
    for sx, sy_tip, sy_hilt, sramp, gcol in (
        (84, 18, 80, "crimson", (255, 105, 90)),
        (164, 10, 74, "gold", (255, 232, 110)),
        (316, 10, 74, "jade", (105, 255, 215)),
        (396, 18, 80, "thunder", (135, 220, 255)),
    ):
        far.draw_radial_glow(sx, (sy_tip + sy_hilt) * 0.5, 32, gcol, 0.24, mat=None, rings=4)
        far.draw_blade(sx, sy_hilt, sx, sy_tip, 6.2, sramp, glow_edge=gcol)
        far.draw_capsule(sx - 12, sy_hilt, sx + 12, sy_hilt, 2.4, 2.4, "gold", metallic=True)
        far.draw_capsule(sx, sy_hilt, sx, sy_hilt + 14, 2.0, 1.8, "obsidian", metallic=True)
        far.fill_shaded_ellipse(sx, sy_hilt + 15, 3.0, 2.6, "gold", metallic=True)

    # MID: Deep moody violet-iron sword dais with arcane violet Bagua duel circle
    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(mid, "dark_violet_slate", "violet", (185, 110, 255), lantern_col=(185, 125, 255))

    # FG: Floating shattered sword-stones, interlocking iron seal-chains & protruding ancient blades!
    fg = PixelCanvas(SW, SH)
    for side, x_edge in ((1, 0), (-1, SW)):
        # Authentic interlocking pixel iron seal-chains draping across upper corners!
        fg.draw_chain_curve(
            (x_edge, 30),
            (x_edge + side * 24, 52),
            (x_edge + side * 48, 28),
            (x_edge + side * 70, 0),
            links=13,
            ramp_name="silver",
        )
        # Floating jagged obsidian sword-stone hovering mid-edge
        rock1 = [
            (x_edge, 130),
            (x_edge + side * 38, 102),
            (x_edge + side * 52, 148),
            (x_edge + side * 30, 192),
            (x_edge, 180),
        ]
        fg.fill_shaded_polygon(rock1, "dark_violet_slate", outline=True, bias=-0.08)
        # Glowing violet rune crack on rock
        fg.draw_capsule(x_edge + side * 18, 126, x_edge + side * 34, 162, 1.3, 0.8, "violet", outline=False)
        # Broken ancient sword jutting dramatically out of the floating stone!
        fg.draw_blade(x_edge + side * 26, 132, x_edge + side * 56, 78, 3.6, "silver", glow_edge=(195, 130, 255))
        fg.draw_capsule(x_edge + side * 18, 128, x_edge + side * 34, 138, 2.0, 2.0, "gold", metallic=True)
        # Lower floating jagged shard & glowing violet wisps
        rock2 = [
            (x_edge, 270),
            (x_edge + side * 18, 214),
            (x_edge + side * 58, 238),
            (x_edge + side * 66, 270),
        ]
        fg.fill_shaded_polygon(rock2, "dark_violet_slate", outline=True, bias=-0.12)
        fg.draw_radial_glow(x_edge + side * 40, 144, 24, (195, 115, 255), 0.35, mat=None, rings=4)

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


def build_scene_primordial_chaos() -> tuple[Image.Image, Image.Image, Image.Image]:
    # FAR: Split Yang Gold & Yin Violet Primordial Cosmos + starfield + floating chaos monoliths
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#05020C"), hex_rgb("#1B0A34"), hex_rgb("#0A1E36"), mid_pos=0.55)
    far.draw_radial_glow(166, 54, 124, (245, 185, 82), 0.42, mat=None, rings=6)
    far.draw_radial_glow(324, 84, 124, (205, 62, 165), 0.40, mat=None, rings=6)
    far.draw_bagua_halo(240, 72, 74, 60, "pale_gold", mat=MAT_AURA_HOLO, spokes=8, alpha=185)
    # Multi-size shimmering starfield
    for i in range(56):
        sx = (i * 97 + 23) % (SW - 10) + 5
        sy = (i * 53 + 11) % 116 + 4
        col = (255, 248, 218) if i % 3 == 0 else ((170, 222, 255) if i % 3 == 1 else (235, 165, 255))
        far.px(sx, sy, col)
        if i % 9 == 0:
            far.px(sx - 1, sy, col)
            far.px(sx + 1, sy, col)
            far.px(sx, sy - 1, col)
            far.px(sx, sy + 1, col)
    # Distant levitating shattered obsidian monolith islands
    for rx, ry, rs in ((78, 72, 16), (398, 66, 18), (138, 108, 12), (344, 102, 13)):
        far.fill_shaded_polygon([(rx, ry - rs), (rx + rs * 0.72, ry), (rx, ry + rs * 1.15), (rx - rs * 0.72, ry)], "dark_chaos_stone", outline=True)
        far.px(rx, ry, (255, 218, 115))

    # MID: Deep abyssal cosmic obsidian dais with golden-chaos Bagua duel circle
    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(mid, "dark_chaos_stone", "gold", (255, 185, 95), lantern_col=(245, 165, 255))

    # FG: Fractured primordial monolith cliff-edges, cosmic rifts & shimmering starry nebula dust!
    fg = PixelCanvas(SW, SH)
    for side, x_edge, rift_ramp, dust_col in (
        (1, 0, "gold", (255, 205, 105)),
        (-1, SW, "chaos", (225, 105, 245)),
    ):
        # Towering fractured chaos monolith along outer flank
        mono = [
            (x_edge, 270),
            (x_edge, 38),
            (x_edge + side * 32, 62),
            (x_edge + side * 46, 132),
            (x_edge + side * 28, 198),
            (x_edge + side * 54, 244),
            (x_edge + side * 62, 270),
        ]
        fg.fill_shaded_polygon(mono, "dark_chaos_stone", outline=True, bias=-0.08)
        # Forked jagged cosmic creation rift cracks tucked cleanly inside monolith!
        fg.draw_jagged_crack(
            [
                (x_edge + side * 14, 96),
                (x_edge + side * 28, 124),
                (x_edge + side * 16, 154),
                (x_edge + side * 28, 186),
                (x_edge + side * 18, 216),
                (x_edge + side * 34, 244),
            ],
            1.9,
            rift_ramp,
            glow_col=dust_col,
        )
        fg.draw_jagged_crack(
            [
                (x_edge + side * 28, 124),
                (x_edge + side * 38, 138),
                (x_edge + side * 32, 156),
            ],
            1.1,
            rift_ramp,
        )
        # Subtle cosmic rim-light catching inner monolith facet edge
        fg.draw_capsule(x_edge + side * 32, 62, x_edge + side * 46, 132, 0.9, 0.9, rift_ramp, outline=False, alpha=160)
        fg.draw_capsule(x_edge + side * 46, 132, x_edge + side * 28, 198, 0.8, 0.8, rift_ramp, outline=False, alpha=140)
        # Floating corner monolith shard at upper corner
        shard = [
            (x_edge + side * 14, 0),
            (x_edge + side * 66, 0),
            (x_edge + side * 44, 28),
            (x_edge + side * 12, 22),
        ]
        fg.fill_shaded_polygon(shard, "dark_chaos_stone", outline=True, bias=-0.10)
        # Shimmering starry nebula dust clouds & star sparkles along edges
        fg.draw_radial_glow(x_edge + side * 44, 136, 34, dust_col, 0.34, mat=None, rings=5)
        fg.draw_radial_glow(x_edge + side * 48, 242, 32, dust_col, 0.36, mat=None, rings=5)
        fg.draw_sparkle_stars(
            [(x_edge + side * 52, 86, 2), (x_edge + side * 58, 172, 2), (x_edge + side * 48, 224, 1)],
            dust_col,
        )

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


# ==============================================================================
# 3 POLISHED FOIL BOOSTER PACKS (64x92 + Mask) & MYTHIC CARD BACK (96x112 + Mask)
# ==============================================================================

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

    scene_builders = [
        ("east_sea", build_scene_east_sea),
        ("flame_mountain", build_scene_flame_mountain),
        ("heaven_gate", build_scene_heaven_gate),
        ("sword_array", build_scene_sword_array),
        ("primordial_chaos", build_scene_primordial_chaos),
    ]
    for sid, fn in scene_builders:
        far_im, mid_im, fg_im = fn()
        far_im.save(OUT_SCENES / f"{sid}_far.png", optimize=True)
        mid_im.save(OUT_SCENES / f"{sid}_mid.png", optimize=True)
        fg_im.save(OUT_SCENES / f"{sid}_fg.png", optimize=True)
        # Composite 3-layer preview (far + mid + fg)
        comp = far_im.copy()
        comp.alpha_composite(mid_im)
        comp.alpha_composite(fg_im)
        comp.resize((SW * 2, SH * 2), Image.NEAREST).save(PREVIEW_DIR / f"scene_{sid}.png")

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
    print("[OK] Built 5 3-layer HD-2D parallax battlefields (15 PNG layers), 3 foil packs + masks, and mythic card back")


if __name__ == "__main__":
    build_all()
