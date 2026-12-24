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

import build_landscapes as landscapes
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
    fissure_col: tuple[int, int, int] | None = None,
    magma_cracks: bool = False,
    floor_style: str = "default",
) -> None:
    """
    V5 Xuanmo HD-2D Perspective Stone Arena Dais:
      - Velvety low-saturation Xuanmo ink-obsidian foundation (#12131A - #1B1822) so colorful 3D cards,
        ground arrays, treasures & combat VFX pop with gallery-grade contrast!
      - Scene-bespoke perspective floor motifs ('caustic', 'magma', 'celestial', 'blood_rune', 'cosmic')
      - TRUE perspective-foreshortened central carved Bagua / Taiji ritual circle (squash_y=0.42!)
      - Carved Chinese stone balustrade with lotus-post finials, Yunlei curb frieze & warm corner brazier pools
    """
    ramp = RAMP_ARRAYS[floor_ramp]
    trim_rgb = RAMPS[trim_ramp]

    y_top = 102
    y_bot = SH - 1
    yy, xx = np.mgrid[y_top : y_bot + 1, 0:SW]
    t_y = (yy - y_top) / max(1.0, float(y_bot - y_top))

    left_edge = 36.0 * (1.0 - t_y) + 2.0 * t_y
    right_edge = (SW - 36.0) * (1.0 - t_y) + (SW - 2.0) * t_y
    in_dais = (xx >= left_edge) & (xx <= right_edge)

    # True perspective stone slab grid (refined delicate seams, NOT thick black bars!)
    y_vp = -72.0
    depth_z = 260.0 / np.maximum(20.0, (yy - y_vp))
    persp_v = (depth_z[0, 0] - depth_z) * 5.8
    row_idx = np.floor(persp_v).astype(np.int32)
    row_frac = persp_v - row_idx

    persp_u = (xx - SW * 0.5) * (depth_z / depth_z[0, 0]) * 0.040 + (row_idx % 2) * 0.5
    col_idx = np.floor(persp_u).astype(np.int32)
    col_frac = persp_u - col_idx

    # Deterministic weathered stone block tonal variation + subtle natural stone micro-grain
    tile_hash = ((row_idx * 73856093) ^ (col_idx * 19349663)) & 255
    tile_var = (tile_hash.astype(np.float32) / 255.0 - 0.5) * 0.14
    micro_grain = ((((xx * 374761393) ^ (yy * 668265263)) >> 13) & 31).astype(np.float32) / 31.0 - 0.5

    # Fine 1px carved mortar grooves + crisp top/left stone edge specular bevel
    is_h_mortar = row_frac < 0.042
    is_h_bevel = (row_frac >= 0.042) & (row_frac < 0.088)
    is_v_mortar = (col_frac < 0.026) | (col_frac > 0.974)
    is_v_bevel = (col_frac >= 0.026) & (col_frac < 0.055)
    is_mortar = is_h_mortar | is_v_mortar

    # Soft central stage pool lighting + deep atmospheric flank & horizon vignette
    edge_dist = np.minimum(xx - left_edge, right_edge - xx) / 76.0
    vignette = np.clip(edge_dist, 0.0, 1.0)
    center_ell = np.hypot((xx - 240.0) / 145.0, (yy - 178.0) / 62.0)
    center_lift = np.clip(1.0 - center_ell, 0.0, 1.0) * 0.11

    # Low-key rich Xuanmo stone value (~0.20..0.44 on Xuanmo ramps)
    val = 0.21 + 0.13 * vignette + center_lift + tile_var + micro_grain * 0.04
    val = np.where(is_h_bevel & ~is_v_mortar, val + 0.10, val)
    val = np.where(is_v_bevel & ~is_h_mortar, val + 0.05, val)
    val = np.where(is_mortar, 0.05, val)

    # Subtle recessed ceremonial stone frame inset ~15px inside dais borders
    in_border = in_dais & ((xx < left_edge + 14) | (xx > right_edge - 14) | (yy < y_top + 8))
    val = np.where(in_border & ~is_mortar, val - 0.07, val)

    # Scene-bespoke perspective floor relief detail (kept restrained to preserve dark Xuanmo clarity!)
    if floor_style == "celestial":
        # Hanbaiyu-Xuanmo celestial carved step risers & subtle inlaid cloud-tile bevels
        step_band = in_dais & ((yy == 109) | (yy == 116) | (yy == 124)) & (np.abs(xx - 240) < 192)
        val = np.where(step_band, val + 0.16, val)
        tile_inlay = in_dais & ~is_mortar & (np.abs(col_frac - 0.5) < 0.08) & (np.abs(row_frac - 0.5) < 0.12) & ((row_idx + col_idx) % 2 == 0)
        val = np.where(tile_inlay, val + 0.07, val)
    elif floor_style == "blood_rune":
        # Carved geometric sword-array diagonal rune channels converging toward arena center
        diag_a = np.abs((xx - 240.0) * 0.42 - (yy - 174.0)) < 1.3
        diag_b = np.abs((xx - 240.0) * 0.42 + (yy - 174.0)) < 1.3
        rune_diag = in_dais & (diag_a | diag_b) & (center_ell > 0.36) & (center_ell < 1.25)
        val = np.where(rune_diag, 0.06, val)
    elif floor_style == "magma":
        # Fractured jagged volcanic obsidian crag texture on flanking tiles
        crag_var = np.sin(persp_u * 3.1 + persp_v * 2.3) * 0.05
        val = np.where(in_dais & ~is_mortar, val + crag_var, val)

    # Subtle horizontal dual-lane carved relief track (guides eye to player vs enemy board rows!)
    lane_track = in_dais & ((np.abs(yy - 138) <= 1) | (np.abs(yy - 214) <= 1)) & (np.abs(xx - 240) < 178)
    val = np.where(lane_track, val - 0.08, val)

    cols = c._sample_ramp_grid(floor_ramp, val, y_top, y_bot, 0, SW - 1, dither=0.22)

    # Scene-bespoke luminous surface inlays (water caustics / magma dark veins / blood runes / star flecks)
    if floor_style == "caustic":
        # Fine delicate refracted underwater caustic light filaments shimmering across Xuanmo-teal tiles!
        wave1 = np.sin(persp_u * 3.9 + np.sin(persp_v * 2.8) * 1.45)
        wave2 = np.cos(persp_v * 3.6 - np.sin(persp_u * 2.6) * 1.35)
        caustic_net = (np.abs(wave1 + wave2) < 0.068) | (np.abs(wave1 - wave2) < 0.042)
        c_mask = in_dais & ~is_mortar & caustic_net & (center_ell < 1.28)
        if np.any(c_mask):
            caust_rgb = np.array((74, 186, 202), dtype=np.float32)
            cur = cols[c_mask].astype(np.float32)
            cols[c_mask] = np.clip(cur * 0.80 + caust_rgb * 0.20, 0, 255).astype(np.uint8)
    elif floor_style == "magma":
        # Jagged fractured subterranean magma veins branching organically along volcanic basalt seams!
        jag_noise = (
            np.sin(persp_u * 2.1 + np.cos(persp_v * 2.6) * 1.3)
            + 0.55 * np.sin(persp_u * 5.7 - persp_v * 4.3 + tile_var * 9.0)
            + 0.35 * np.cos(persp_u * 8.9 + persp_v * 7.1)
        )
        lava_vein = (np.abs(jag_noise) < 0.052) & (center_ell > 0.42) & (t_y > 0.14) & (((row_idx + col_idx * 2) % 3) != 0)
        v_mask = in_dais & lava_vein
        if np.any(v_mask):
            lava_hot = np.array((215, 76, 24), dtype=np.float32)
            cur = cols[v_mask].astype(np.float32)
            cols[v_mask] = np.clip(cur * 0.48 + lava_hot * 0.52, 0, 255).astype(np.uint8)
    elif floor_style == "blood_rune":
        # Glowing deep crimson blood-ink etched along the converging sword-array diagonals!
        diag_a = np.abs((xx - 240.0) * 0.42 - (yy - 174.0)) < 1.15
        diag_b = np.abs((xx - 240.0) * 0.42 + (yy - 174.0)) < 1.15
        b_mask = in_dais & (diag_a | diag_b) & (center_ell > 0.44) & (center_ell < 1.22)
        if np.any(b_mask):
            br_rgb = np.array((162, 34, 62), dtype=np.float32)
            cur = cols[b_mask].astype(np.float32)
            cols[b_mask] = np.clip(cur * 0.38 + br_rgb * 0.62, 0, 255).astype(np.uint8)
    elif floor_style == "cosmic":
        # Subtle embedded purple-gold stardust & faint spacetime ripples in obsidian floor
        star_hash = ((xx * 1973) ^ (yy * 9277) ^ 0x5F3759) & 1023
        s_mask = in_dais & ~is_mortar & (star_hash == 7)
        if np.any(s_mask):
            cols[s_mask] = np.array((198, 174, 238), dtype=np.uint8)
        s_mask2 = in_dais & ~is_mortar & (star_hash == 19)
        if np.any(s_mask2):
            cols[s_mask2] = np.array((225, 188, 108), dtype=np.uint8)

    # Delicate luminous hairline fissures tucked naturally inside select stone mortar seams!
    f_col = fissure_col or ((172, 48, 22) if magma_cracks else None)
    if f_col is not None:
        seam_mask = (
            in_dais
            & is_mortar
            & (((row_idx * 7 + col_idx * 5) % 9 == 0) | ((center_ell < 0.72) & ((row_idx + col_idx) % 4 == 0)))
            & (t_y > 0.12)
        )
        if np.any(seam_mask):
            fc_arr = np.array(f_col, dtype=np.float32)
            cur = cols[seam_mask].astype(np.float32)
            cols[seam_mask] = np.clip(cur * 0.35 + fc_arr * 0.65, 0, 255).astype(np.uint8)

    c._write_masked_region(y_top, y_bot, 0, SW - 1, in_dais, cols, 255, None)

    # 2. Carved Xuanmo Stone Balustrade, Lotus-Finial Rail Posts & Yunlei Curb Trim (y=94..107)
    bal_ramp = "white_robe" if floor_style == "celestial" else floor_ramp
    bal_bias = -0.34 if floor_style == "celestial" else -0.08
    c.fill_shaded_polygon(
        [(30, 98), (450, 98), (454, 107), (26, 107)],
        bal_ramp, outline=True, bias=bal_bias, grad_strength=0.14, dither=0.14,
    )
    # Refined inlaid Yunlei fretwork accent line along rear horizon curb
    for x in range(36, 444):
        if (x % 8) in (0, 1, 2, 3, 4):
            c.px(x, 102, trim_rgb[1])
        if (x % 8) in (1, 2):
            c.px(x, 103, trim_rgb[2])
        c.px(x, 105, tuple(int(v) for v in ramp[0]))
    # Sculpted Chinese Lotus-Head Rail Posts (汉白玉/玄墨望柱头) along rear balustrade
    for rx in range(62, 422, 36):
        c.fill_shaded_polygon([(rx - 3, 93), (rx + 3, 93), (rx + 3, 103), (rx - 3, 103)], bal_ramp, outline=True, bias=-0.22 if floor_style == "celestial" else 0.08, grad_strength=0.16)
        c.px(rx - 1, 92, trim_rgb[2])
        c.px(rx, 91, trim_rgb[3])
        c.px(rx + 1, 92, trim_rgb[2])

    # 3. TRUE PERSPECTIVE-FORESHORTENED CENTRAL RITUAL ARRAY (squash_y = 0.42!)
    # Recessed dark horizon battle trench + fine etched duel line
    c.draw_capsule(38, 175, 442, 175, 1.3, 1.3, floor_ramp, outline=False, bias=-0.44)
    c.draw_capsule(48, 174, 432, 174, 0.7, 0.7, trim_ramp, outline=False, bias=0.02, alpha=145)
    # Restrained elliptical glow pool carved into floor stone
    c.draw_radial_glow(240, 174, 58, glow_col, 0.17, mat=None, rings=5)
    # True perspective-squashed carved double Bagua rings inlaid on the stone surface!
    c.draw_bagua_halo(240, 174, 66, 48, trim_ramp, mat=MAT_AURA_HOLO, spokes=8, alpha=155, squash_y=0.42)
    c.draw_bagua_halo(240, 174, 30, 24, trim_ramp, mat=MAT_AURA_HOLO, spokes=4, alpha=130, squash_y=0.42)
    c.draw_taiji_medallion(240, 174, 15.0, trim_ramp, floor_ramp, trim_ramp, squash_y=0.42, alpha=138)
    # Additional subtle cardinal floor compass runes flanking central array
    for ox in (-78, 78):
        c.fill_shaded_polygon([(240 + ox, 171), (240 + ox + 5, 174), (240 + ox, 177), (240 + ox - 5, 174)], trim_ramp, outline=False, alpha=130)

    # 4. Sculpted Chinese Stone & Bronze Corner Brazier Lanterns (casting warm localized pools on Xuanmo stone!)
    for lx, ly, sc in ((46, 104, 1.0), (434, 104, 1.0), (22, 244, 1.15), (458, 244, 1.15)):
        c.draw_radial_glow(lx, ly - 8 * sc, 38 * sc, lantern_col, 0.32, mat=None, rings=5)
        c.fill_shaded_polygon(
            [(lx - 8 * sc, ly + 10 * sc), (lx + 8 * sc, ly + 10 * sc), (lx + 6 * sc, ly - 5 * sc), (lx - 6 * sc, ly - 5 * sc)],
            floor_ramp, outline=True, bias=0.06, grad_strength=0.16,
        )
        if floor_style == "caustic":
            # Glowing coral-stone sea lantern housing with luminous turquoise sea-pearl core!
            c.draw_capsule(lx - 7 * sc, ly - 5 * sc, lx + 7 * sc, ly - 5 * sc, 1.5 * sc, 1.5 * sc, "coral_dark", outline=True)
            c.fill_shaded_ellipse(lx, ly - 11 * sc, 4.6 * sc, 5.2 * sc, "silk_cyan", outline=False, dither=0.12)
            c.px(int(lx), int(ly - 12 * sc), (235, 255, 252))
            c.fill_shaded_polygon(
                [(lx - 9 * sc, ly - 17 * sc), (lx + 9 * sc, ly - 17 * sc), (lx + 4 * sc, ly - 21 * sc), (lx - 4 * sc, ly - 21 * sc)],
                "celadon", outline=True,
            )
        else:
            c.draw_capsule(lx - 7 * sc, ly - 5 * sc, lx + 7 * sc, ly - 5 * sc, 1.4 * sc, 1.4 * sc, trim_ramp, outline=True, metallic=True)
            flame_r = "xiantian_violet" if floor_style == "blood_rune" else ("chaos" if floor_style == "cosmic" else "flame")
            c.fill_shaded_ellipse(lx, ly - 11 * sc, 4.4 * sc, 5.2 * sc, flame_r, outline=False, dither=0.14)
            c.px(int(lx), int(ly - 12 * sc), (255, 255, 238))
            c.fill_shaded_polygon(
                [(lx - 9 * sc, ly - 17 * sc), (lx + 9 * sc, ly - 17 * sc), (lx + 4 * sc, ly - 21 * sc), (lx - 4 * sc, ly - 21 * sc)],
                trim_ramp, outline=True, metallic=True,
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
    """V5 Xuanmo HD-2D Scene 1: 东海龙宫 (Abyssal Crystal Pillars + Dinghai Pillar Silhouette + Caustic Dais + Coral Lanterns)."""
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#040811"), hex_rgb("#081826"), hex_rgb("#0F2D3A"), mid_pos=0.56)
    far.draw_radial_glow(240, 34, 138, (48, 175, 205), 0.34, mat=None, rings=6)
    # Soft diagonal underwater sun-caustic shafts
    for sx, w_top, w_bot in ((56, 18, 48), (164, 24, 58), (298, 22, 52), (402, 16, 42)):
        far.fill_shaded_polygon(
            [(sx, 0), (sx + w_top, 0), (sx + w_bot + 28, 150), (sx + 20, 150)],
            "azure", outline=False, bias=-0.06, grad_strength=0.14, alpha=40,
        )
    # Distant towering Dinghai Shenzhen (定海神针 / Sea-Calming Golden-Banded Pillar) silhouette in sea mist!
    far.draw_radial_glow(338, 62, 34, (238, 198, 92), 0.22, mat=None, rings=4)
    far.fill_shaded_polygon([(332, 126), (344, 126), (343, 18), (333, 18)], "xuanmo_teal", outline=False, bias=-0.10, alpha=185)
    for hy in (24, 34, 102, 112):
        far.draw_capsule(331, hy, 345, hy, 2.0, 2.0, "antique_gold", outline=False, alpha=165)
    # Subtle distant sinuous sea-dragon silhouette gliding high in the abyssal mist
    far.draw_bezier_ribbon((112, 36), (146, 22), (174, 42), (206, 28), 3.0, 1.0, "xuanmo_teal", outline=False, alpha=110)

    draw_mountain_range(far, 144, 28, 0.019, 0.8, "xuanmo_teal", bias=-0.16)
    draw_mountain_range(far, 132, 16, 0.032, 2.4, "xuanmo_teal", bias=-0.28)
    # Misty turquoise sea-haze band separating distant reef & palace
    far.draw_clouds(116, "xuanmo_teal", seed=0.9, count=6, alpha=130, scale=1.3)
    draw_pagoda_silhouette(far, 240, 114, 1.40, "celadon", wall_ramp="xuanmo_teal", glow_col=(145, 255, 232))
    draw_pagoda_silhouette(far, 108, 124, 0.88, "houtian_jade", wall_ramp="xuanmo_teal", glow_col=(115, 235, 255), tiers=3)
    draw_pagoda_silhouette(far, 376, 124, 0.88, "houtian_jade", wall_ramp="xuanmo_teal", glow_col=(115, 235, 255), tiers=3)
    for i in range(36):
        bx = (i * 83 + 17) % (SW - 16) + 8
        by = (i * 47 + 11) % 92 + 6
        far.px(bx, by, (118, 242, 248, 180))

    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(
        mid, "xuanmo_teal", "celadon", (68, 218, 224),
        lantern_col=(105, 245, 220), fissure_col=(36, 118, 128), floor_style="caustic",
    )

    fg = PixelCanvas(SW, SH)
    # Deep-Sea Crystal Dragon Palace Pillars (深海玄晶殿柱) with faceted luminous cyan cores!
    draw_pillar_column(fg, 16, 26, 10, 270, "xuanmo_teal", "antique_gold", (48, 114, 180, 242), coiled_dragon=True)
    draw_pillar_column(fg, 464, 26, 10, 270, "xuanmo_teal", "antique_gold", (48, 114, 180, 242), coiled_dragon=True)
    for px in (16, 464):
        # Luminous crystal inlay flute down pillar core
        for cy_c in (76, 146, 210):
            fg.fill_shaded_polygon([(px, cy_c - 12), (px + 4, cy_c), (px, cy_c + 12), (px - 4, cy_c)], "silk_cyan", outline=False, alpha=165)
            fg.px(px, cy_c - 4, (225, 255, 255, 210))
        fg.draw_radial_glow(px, 28, 24, (95, 245, 255), 0.42, mat=None, rings=4)
        fg.fill_shaded_ellipse(px, 28, 5.5, 5.5, "azure", outline=True)
        fg.px(px - 1, 26, (255, 255, 255))
    for x0, side, length in ((24, 1, 74), (42, 1, 56), (56, 1, 38), (456, -1, 74), (438, -1, 56), (424, -1, 38)):
        fg.draw_bezier_ribbon(
            (x0, 0), (x0 + side * 12, length * 0.35), (x0 - side * 4, length * 0.68), (x0 + side * 10, length),
            3.4, 0.9, "kelp", outline=True, wave_amp=2.4, folds=0.14, alpha=230,
        )
    for cx, side in ((16, 1), (464, -1)):
        for p0, p1, p2, p3, w0, w1 in (
            ((cx, 270), (cx + side * 14, 240), (cx + side * 26, 214), (cx + side * 38, 188), 5.0, 1.1),
            ((cx + side * 14, 242), (cx + side * 28, 232), (cx + side * 42, 224), (cx + side * 54, 206), 3.2, 0.9),
            ((cx + side * 22, 222), (cx + side * 32, 208), (cx + side * 44, 198), (cx + side * 52, 182), 2.2, 0.8),
            ((cx + side * 10, 258), (cx + side * 30, 252), (cx + side * 46, 244), (cx + side * 62, 230), 3.0, 0.9),
        ):
            fg.draw_bezier_ribbon(p0, p1, p2, p3, w0, w1, "coral_dark", outline=True)
        # Tiny bioluminescent pearl buds on coral tips
        fg.draw_radial_glow(cx + side * 38, 188, 9, (115, 250, 242), 0.45, mat=None, rings=3)
        fg.px(cx + side * 38, 188, (235, 255, 252))
        fg.px(cx + side * 52, 182, (235, 255, 252))
        fg.draw_bezier_ribbon((cx + side * 4, 270), (cx + side * 20, 258), (cx + side * 42, 260), (cx + side * 64, 252), 4.0, 1.0, "kelp", outline=True)
    for bx, by in ((42, 146), (54, 118), (38, 184), (438, 140), (426, 112), (442, 178)):
        fg.fill_shaded_ellipse(bx, by, 2.0, 2.0, "azure", outline=False, alpha=170)
        fg.px(bx - 1, by - 1, (235, 255, 255, 210))

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


def build_scene_flame_mountain() -> tuple[Image.Image, Image.Image, Image.Image]:
    """V5 Xuanmo HD-2D Scene 2: 火焰山熔渊 (Obsidian Lava Gorge + Molten Dark Veins + Red-Lotus Karmic Fire Horizon)."""
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#0D0407"), hex_rgb("#320B0E"), hex_rgb("#742010"), mid_pos=0.58)
    far.draw_radial_glow(240, 72, 152, (255, 98, 30), 0.46, mat=None, rings=6)
    # Distant Red-Lotus Karmic Fire Horizon (远景红莲业火天际) — curved organic lotus-flame petals blooming above caldera!
    for lx_off, plen, pw, ang_p in (
        (-54, 40, 13.0, -math.pi * 0.66), (54, 40, 13.0, -math.pi * 0.34),
        (-30, 52, 15.0, -math.pi * 0.58), (30, 52, 15.0, -math.pi * 0.42),
        (0, 62, 17.5, -math.pi * 0.50),
    ):
        bx, by = 240.0 + lx_off, 102.0
        ux, uy = math.cos(ang_p), math.sin(ang_p)
        nx, ny = -uy, ux
        l_pts, r_pts = [], []
        for k in range(9):
            tk = k / 8.0
            w = pw * (math.sin(tk * math.pi) ** 0.72)
            px_p, py_p = bx + ux * (tk * plen), by + uy * (tk * plen)
            l_pts.append((px_p + nx * w, py_p + ny * w))
            r_pts.append((px_p - nx * w, py_p - ny * w))
        far.fill_shaded_polygon(l_pts + list(reversed(r_pts[1:-1])), "crimson", outline=False, bias=0.12, alpha=86)
        # Inner bright karmic ember tongue
        far.draw_bezier_ribbon((bx, by), (bx + ux * plen * 0.45, by + uy * plen * 0.45), (bx + ux * plen * 0.75, by + uy * plen * 0.75), (bx + ux * plen * 0.94, by + uy * plen * 0.94), 4.5, 0.9, "flame", outline=False, alpha=68)
    draw_mountain_range(far, 144, 34, 0.021, 1.7, "xuanmo_basalt", bias=-0.16)
    draw_mountain_range(far, 136, 20, 0.033, 0.4, "xuanmo_basalt", bias=-0.26)
    caldera = [(158, 142), (190, 82), (210, 48), (228, 66), (242, 60), (254, 68), (270, 46), (292, 82), (322, 142)]
    far.fill_shaded_polygon(caldera, "xuanmo_basalt", outline=False, bias=-0.04, grad_strength=0.18)
    far.draw_radial_glow(240, 62, 58, (255, 138, 40), 0.52, mat=None, rings=5)
    # Cascading molten lava rivers down the volcanic caldera slopes!
    far.draw_jagged_crack([(238, 62), (232, 78), (242, 92), (234, 108), (244, 126), (236, 140)], 2.6, "flame")
    far.draw_jagged_crack([(248, 66), (258, 82), (254, 98), (266, 114), (262, 134)], 1.7, "vermilion")
    far.draw_jagged_crack([(216, 76), (206, 94), (212, 112), (202, 132)], 1.4, "vermilion")
    # Distant scorched basalt flame-shrine silhouettes on flanking volcanic ridges!
    draw_pagoda_silhouette(far, 94, 124, 0.78, "vermilion", wall_ramp="xuanmo_basalt", glow_col=(255, 178, 68), tiers=3)
    draw_pagoda_silhouette(far, 386, 124, 0.78, "vermilion", wall_ramp="xuanmo_basalt", glow_col=(255, 178, 68), tiers=3)
    far.draw_clouds(28, "xuanmo_basalt", seed=3.4, count=5, alpha=165, scale=1.5)
    for i in range(42):
        ex = (i * 71 + 29) % (SW - 16) + 8
        ey = (i * 43 + 17) % 102 + 8
        far.px(ex, ey, (255, 178, 68, 210))

    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(
        mid, "xuanmo_basalt", "antique_gold", (255, 112, 36),
        lantern_col=(255, 145, 48), fissure_col=(186, 56, 22), magma_cracks=True, floor_style="magma",
    )

    fg = PixelCanvas(SW, SH)
    for side, x_edge in ((1, 0), (-1, SW)):
        crag = [
            (x_edge, 270), (x_edge, 44), (x_edge + side * 24, 72), (x_edge + side * 44, 126),
            (x_edge + side * 32, 182), (x_edge + side * 54, 224), (x_edge + side * 64, 270),
        ]
        fg.fill_shaded_polygon(crag, "xuanmo_basalt", outline=True, bias=-0.08, grad_strength=0.22)
        fg.draw_jagged_crack(
            [(x_edge + side * 14, 108), (x_edge + side * 24, 134), (x_edge + side * 16, 162), (x_edge + side * 26, 192), (x_edge + side * 18, 222), (x_edge + side * 34, 250)],
            1.8, "flame", glow_col=(255, 102, 30),
        )
        fg.draw_jagged_crack([(x_edge + side * 24, 134), (x_edge + side * 35, 148), (x_edge + side * 29, 164)], 1.0, "vermilion")
        fg.draw_capsule(x_edge + side * 24, 72, x_edge + side * 44, 126, 0.8, 0.8, "vermilion", outline=False, alpha=155)
        overhang = [(x_edge, 0), (x_edge + side * 72, 0), (x_edge + side * 50, 22), (x_edge + side * 22, 34), (x_edge, 52)]
        fg.fill_shaded_polygon(overhang, "xuanmo_basalt", outline=True, bias=-0.16)
        fg.draw_radial_glow(x_edge + side * 36, 254, 28, (255, 112, 30), 0.44, mat=None, rings=5)
        fg.fill_shaded_ellipse(x_edge + side * 36, 258, 10.5, 4.5, "flame", outline=False)
        for sx, sy in ((46, 152), (58, 194), (36, 108), (62, 232), (52, 70)):
            px = x_edge + side * sx
            fg.px(px, sy, (255, 225, 110))
            fg.px(px, sy + 1, (255, 125, 38, 185))

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


def build_scene_heaven_gate() -> tuple[Image.Image, Image.Image, Image.Image]:
    """V5 Xuanmo HD-2D Scene 3: 南天门玉阶/昆仑仙山 (Hanbaiyu-Xuanmo Steps + Floating Immortal Islands + Taiji Cloud Sea)."""
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#070B1A"), hex_rgb("#14244A"), hex_rgb("#523E22"), mid_pos=0.58)
    far.draw_radial_glow(240, 52, 144, (255, 212, 112), 0.40, mat=None, rings=6)
    # Soft diagonal celestial dawn god-rays radiating behind Southern Heavenly Gate!
    for sx, w_top, w_bot in ((126, 18, 44), (226, 26, 56), (324, 18, 44)):
        far.fill_shaded_polygon([(sx, 0), (sx + w_top, 0), (sx + w_bot + 16, 130), (sx + 10, 130)], "pale_gold", outline=False, alpha=30)
    # Floating Immortal Island Silhouettes (浮空仙岛剪影) with glowing jade waterfalls cascading into the cloud sea!
    for ix, iy, sc in ((72, 54, 0.92), (408, 48, 0.96), (154, 42, 0.58), (326, 40, 0.58)):
        isle = [
            (ix - 28 * sc, iy), (ix - 18 * sc, iy - 10 * sc), (ix + 2 * sc, iy - 14 * sc),
            (ix + 20 * sc, iy - 8 * sc), (ix + 28 * sc, iy), (ix + 14 * sc, iy + 12 * sc),
            (ix + 2 * sc, iy + 22 * sc), (ix - 10 * sc, iy + 14 * sc),
        ]
        far.fill_shaded_polygon(isle, "xuanmo_lapis", outline=False, bias=-0.06, alpha=220)
        # Tiny golden immortal pavilion perched atop floating peak
        far.fill_shaded_polygon([(ix - 9 * sc, iy - 11 * sc), (ix + 9 * sc, iy - 11 * sc), (ix, iy - 18 * sc)], "antique_gold", outline=False, alpha=210)
        # Cascading luminous silver-jade waterfall thread + soft cloud mist hugging floating island base!
        if sc > 0.7:
            far.draw_capsule(ix + 6 * sc, iy + 2, ix + 6 * sc, iy + 54, 1.3, 0.7, "silk_cyan", outline=False, alpha=125)
            far.draw_auspicious_cloud_bank(int(ix), int(iy + 16 * sc), scale=0.42, ramp_name="pale_gold", flip_x=1 if ix < 240 else -1, alpha=120)
    # Distant Bagua celestial cloud-ring halo behind main heavenly palace
    far.draw_bagua_halo(240, 68, 66, 56, "pale_gold", mat=MAT_AURA_HOLO, spokes=8, alpha=88)
    for i in range(42):
        sx = (i * 89 + 13) % (SW - 16) + 8
        sy = (i * 37 + 7) % 68 + 4
        far.px(sx, sy, (255, 248, 215, 215) if i % 2 == 0 else (180, 215, 255, 180))
    # Subtle distant immortal white cranes gliding across the dawn sky
    for cx_b, cy_b in ((186, 26), (194, 31), (294, 24)):
        far.px(cx_b - 2, cy_b - 1, (255, 248, 224))
        far.px(cx_b - 1, cy_b, (255, 248, 224))
        far.px(cx_b, cy_b, (255, 248, 224))
        far.px(cx_b + 1, cy_b, (255, 248, 224))
        far.px(cx_b + 2, cy_b - 1, (255, 248, 224))

    draw_pagoda_silhouette(far, 240, 114, 1.50, "gold", wall_ramp="imperial_red", glow_col=(255, 248, 190))
    draw_pagoda_silhouette(far, 96, 126, 0.92, "antique_gold", wall_ramp="xuanmo_lapis", glow_col=(255, 235, 165), tiers=3)
    draw_pagoda_silhouette(far, 384, 126, 0.92, "antique_gold", wall_ramp="xuanmo_lapis", glow_col=(255, 235, 165), tiers=3)
    far.draw_clouds(116, "pale_gold", seed=1.2, count=8, alpha=155, scale=1.3)

    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(
        mid, "xuanmo_lapis", "antique_gold", (255, 208, 102),
        lantern_col=(255, 215, 110), fissure_col=(118, 92, 42), floor_style="celestial",
    )

    fg = PixelCanvas(SW, SH)
    draw_pillar_column(fg, 16, 26, 8, 270, "imperial_red", "gold", (44, 108, 172, 236), coiled_dragon=True)
    draw_pillar_column(fg, 464, 26, 8, 270, "imperial_red", "gold", (44, 108, 172, 236), coiled_dragon=True)
    for side, x_edge in ((1, 0), (-1, SW)):
        eave = [(x_edge, 0), (x_edge + side * 78, 0), (x_edge + side * 66, 18), (x_edge + side * 34, 22), (x_edge, 28)]
        fg.fill_shaded_polygon(eave, "antique_gold", outline=True, bias=0.04, metallic=True)
    draw_hanging_lantern(fg, 54, 34, (255, 185, 72))
    draw_hanging_lantern(fg, 426, 34, (255, 185, 72))
    fg.draw_auspicious_cloud_bank(32, 254, scale=1.18, ramp_name="pale_gold", flip_x=1, alpha=210)
    fg.draw_auspicious_cloud_bank(448, 254, scale=1.18, ramp_name="pale_gold", flip_x=-1, alpha=210)

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


def build_scene_sword_array() -> tuple[Image.Image, Image.Image, Image.Image]:
    """V5 Xuanmo HD-2D Scene 4: 诛仙剑阵台 (Four Hanging Sword-Gate Monoliths + Distant Chains + Blood-Ink Rune Dais)."""
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#070511"), hex_rgb("#160C2E"), hex_rgb("#2C0E24"), mid_pos=0.58)
    far.draw_radial_glow(240, 68, 138, (175, 68, 218), 0.38, mat=None, rings=6)
    far.draw_bagua_halo(240, 72, 72, 58, "violet", mat=MAT_AURA_HOLO, spokes=8, alpha=155)
    # Distant heavy Xuan-iron chains spanning the abyssal misty gorge!
    far.draw_chain_curve((18, 56), (96, 84), (168, 62), (240, 72), links=14, ramp_name="obsidian")
    far.draw_chain_curve((462, 56), (384, 84), (312, 62), (240, 72), links=14, ramp_name="obsidian")
    draw_mountain_range(far, 146, 32, 0.025, 4.1, "xuanmo_abyss", bias=-0.20)
    # Distant Biyou Sword Pavilion perched in the mists!
    draw_pagoda_silhouette(far, 240, 118, 0.92, "violet", wall_ramp="xuanmo_abyss", glow_col=(218, 152, 255), tiers=3)
    # 4 Sword-Gate Monolith Stele Pillars (四门杀剑悬天碑柱) standing beneath the 4 Hanging Immortal-Slaying Swords!
    for sx, sy_hilt, sy_tip, sramp, gcol in (
        (82, 16, 78, "crimson", (255, 96, 86)),
        (160, 10, 72, "jade", (110, 255, 215)),
        (320, 10, 72, "violet", (215, 145, 255)),
        (398, 16, 78, "silver", (225, 244, 255)),
    ):
        # Weathered obsidian sword-gate monolith pillar beneath each sword
        far.fill_shaded_polygon([(sx - 9, 136), (sx + 9, 136), (sx + 7, sy_tip + 6), (sx - 7, sy_tip + 6)], "xuanmo_abyss", outline=False, bias=-0.08)
        far.fill_shaded_polygon([(sx - 11, sy_tip + 8), (sx + 11, sy_tip + 8), (sx + 8, sy_tip + 3), (sx - 8, sy_tip + 3)], "obsidian", outline=False)
        # Glowing carved vertical rune dots inscribed on monolith face
        for ry in range(sy_tip + 14, 122, 8):
            far.px(sx, ry, gcol)
            far.px(sx, ry + 1, (gcol[0] // 2, gcol[1] // 2, gcol[2] // 2))
        # Subtle hairline sword-intent beam tying sword to central celestial halo
        far.line(sx, sy_tip, 240, 72, (gcol[0], gcol[1], gcol[2], 55))
        far.draw_radial_glow(sx, (sy_tip + sy_hilt) * 0.5, 28, gcol, 0.25, mat=None, rings=4)
        far.draw_blade(sx, sy_hilt + 10, sx, sy_tip, 4.0, sramp, glow_edge=gcol)
        far.draw_capsule(sx - 9, sy_hilt + 10, sx + 9, sy_hilt + 10, 1.9, 1.9, "antique_gold", metallic=True)
        far.draw_capsule(sx, sy_hilt, sx, sy_hilt + 10, 1.5, 1.5, "obsidian", metallic=True)
        far.fill_shaded_ellipse(sx, sy_hilt - 1, 2.4, 2.2, "gold", metallic=True)
        far.px(sx, sy_hilt + 10, gcol)

    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(
        mid, "xuanmo_slate", "crimson", (185, 88, 235),
        lantern_col=(188, 125, 255), fissure_col=(142, 38, 72), floor_style="blood_rune",
    )

    fg = PixelCanvas(SW, SH)
    for side, x_edge in ((1, 0), (-1, SW)):
        fg.draw_chain_curve(
            (x_edge, 30), (x_edge + side * 24, 54), (x_edge + side * 48, 28), (x_edge + side * 72, 0),
            links=13, ramp_name="silver",
        )
        fg.draw_chain_curve(
            (x_edge, 64), (x_edge + side * 18, 80), (x_edge + side * 38, 60), (x_edge + side * 52, 0),
            links=10, ramp_name="obsidian",
        )
        rock1 = [(x_edge, 130), (x_edge + side * 36, 102), (x_edge + side * 50, 148), (x_edge + side * 28, 192), (x_edge, 180)]
        fg.fill_shaded_polygon(rock1, "xuanmo_abyss", outline=True, bias=-0.06)
        fg.draw_jagged_crack([(x_edge + side * 16, 124), (x_edge + side * 28, 144), (x_edge + side * 22, 166)], 1.2, "crimson")
        fg.draw_blade(x_edge + side * 26, 132, x_edge + side * 54, 78, 3.2, "silver", glow_edge=(225, 118, 255))
        fg.draw_capsule(x_edge + side * 18, 128, x_edge + side * 34, 138, 1.9, 1.9, "antique_gold", metallic=True)
        rock2 = [(x_edge, 270), (x_edge + side * 18, 214), (x_edge + side * 56, 238), (x_edge + side * 64, 270)]
        fg.fill_shaded_polygon(rock2, "xuanmo_abyss", outline=True, bias=-0.12)
        fg.draw_radial_glow(x_edge + side * 38, 144, 22, (205, 95, 255), 0.32, mat=None, rings=4)

    return far.to_images()[0], mid.to_images()[0], fg.to_images()[0]


def build_scene_primordial_chaos() -> tuple[Image.Image, Image.Image, Image.Image]:
    """V5 Xuanmo HD-2D Scene 5: 鸿蒙太虚境/归墟鸿蒙 (Stardust Floating Islands + Purple-Gold Rift + Ancient Taiji Guixu Vortex)."""
    far = PixelCanvas(SW, SH)
    far.fill_sky_gradient(hex_rgb("#06040C"), hex_rgb("#160A2B"), hex_rgb("#091628"), mid_pos=0.55)
    far.draw_radial_glow(166, 54, 128, (242, 182, 82), 0.38, mat=None, rings=6)
    far.draw_radial_glow(324, 84, 128, (195, 58, 158), 0.38, mat=None, rings=6)
    # Ancient Swirling Taiji Guixu Vortex (古太极归墟旋涡) at cosmic center!
    vx, vy = 240.0, 72.0
    for arm in range(4):
        a0 = arm * (math.pi * 0.5)
        pts = []
        for i in range(14):
            t = i / 13.0
            r = 10.0 + t * 62.0
            ang = a0 + t * 2.15
            pts.append((vx + math.cos(ang) * r * 1.18, vy + math.sin(ang) * r * 0.72))
        vramp = "pale_gold" if arm % 2 == 0 else "xiantian_violet"
        far.draw_bezier_ribbon(pts[0], pts[4], pts[9], pts[13], 3.2, 0.8, vramp, outline=False, alpha=72)
    far.draw_taiji_medallion(vx, vy, 22.0, "pale_gold", "xuanmo_abyss", "antique_gold", alpha=105)
    # Organic forked jagged Hongmeng Purple-Gold Spacetime Tear arcing across cosmic Bagua!
    far.draw_jagged_crack([(148, 8), (184, 22), (194, 42), (222, 48), (238, 66), (268, 72), (284, 92), (324, 106)], 1.5, "pale_gold", glow_col=(255, 212, 125))
    far.draw_jagged_crack([(194, 42), (174, 56), (164, 72)], 0.9, "chaos", glow_col=(222, 118, 255))
    far.draw_jagged_crack([(268, 72), (288, 58), (308, 48)], 0.9, "pale_gold")
    far.draw_bagua_halo(240, 72, 74, 60, "pale_gold", mat=MAT_AURA_HOLO, spokes=8, alpha=168)
    for i in range(72):
        sx = (i * 97 + 23) % (SW - 10) + 5
        sy = (i * 53 + 11) % 116 + 4
        col = (255, 248, 218) if i % 3 == 0 else ((170, 222, 255) if i % 3 == 1 else (235, 165, 255))
        far.px(sx, sy, col)
        if i % 9 == 0:
            far.px(sx - 1, sy, col)
            far.px(sx + 1, sy, col)
            far.px(sx, sy - 1, col)
            far.px(sx, sy + 1, col)
    # Stardust Meteorite Floating Islands (星尘陨石浮岛) with luminous starlight dust tails!
    for rx, ry, rs, accent in (
        (76, 68, 20, (255, 218, 115)),
        (402, 62, 22, (224, 148, 255)),
        (134, 102, 13, (158, 226, 255)),
        (348, 96, 14, (255, 212, 128)),
    ):
        isle_pts = [
            (rx - rs * 0.95, ry - rs * 0.15), (rx - rs * 0.4, ry - rs * 0.65),
            (rx + rs * 0.5, ry - rs * 0.55), (rx + rs * 0.95, ry - rs * 0.1),
            (rx + rs * 0.45, ry + rs * 0.72), (rx, ry + rs * 1.15), (rx - rs * 0.52, ry + rs * 0.65),
        ]
        far.fill_shaded_polygon(isle_pts, "xuanmo_abyss", outline=True, bias=-0.04)
        far.px(rx, ry - 2, accent)
        far.px(rx + 2, ry, accent)
        # Drifting stardust tail beneath floating island
        for dy_t in (4, 10, 16):
            far.px(int(rx + (dy_t % 3 - 1) * 2), int(ry + rs + dy_t), (accent[0], accent[1], accent[2], 145))

    mid = PixelCanvas(SW, SH)
    draw_perspective_arena_dais(
        mid, "xuanmo_abyss", "antique_gold", (255, 185, 95),
        lantern_col=(245, 165, 255), fissure_col=(145, 112, 62), floor_style="cosmic",
    )

    fg = PixelCanvas(SW, SH)
    for side, x_edge, rift_ramp, dust_col in ((1, 0, "gold", (255, 205, 105)), (-1, SW, "chaos", (225, 105, 245))):
        mono = [
            (x_edge, 270), (x_edge, 38), (x_edge + side * 30, 62), (x_edge + side * 44, 132),
            (x_edge + side * 26, 198), (x_edge + side * 52, 244), (x_edge + side * 60, 270),
        ]
        fg.fill_shaded_polygon(mono, "xuanmo_abyss", outline=True, bias=-0.08)
        fg.draw_jagged_crack(
            [(x_edge + side * 14, 96), (x_edge + side * 26, 124), (x_edge + side * 16, 154), (x_edge + side * 26, 186), (x_edge + side * 18, 216), (x_edge + side * 32, 244)],
            1.6, rift_ramp, glow_col=dust_col,
        )
        fg.draw_jagged_crack([(x_edge + side * 26, 124), (x_edge + side * 36, 138), (x_edge + side * 30, 156)], 1.0, rift_ramp)
        fg.draw_capsule(x_edge + side * 30, 62, x_edge + side * 44, 132, 0.8, 0.8, rift_ramp, outline=False, alpha=150)
        shard = [(x_edge + side * 14, 0), (x_edge + side * 66, 0), (x_edge + side * 44, 28), (x_edge + side * 12, 22)]
        fg.fill_shaded_polygon(shard, "xuanmo_abyss", outline=True, bias=-0.10)
        # Small hovering chaos meteorite crystal orbiting beside monolith
        fx_m = x_edge + side * 56
        fg.fill_shaded_polygon([(fx_m, 108), (fx_m + 5, 115), (fx_m, 123), (fx_m - 5, 115)], "xuanmo_abyss", outline=True)
        fg.px(fx_m, 114, dust_col)
        fg.draw_radial_glow(x_edge + side * 42, 136, 30, dust_col, 0.32, mat=None, rings=5)
        fg.draw_radial_glow(x_edge + side * 46, 242, 28, dust_col, 0.34, mat=None, rings=5)
        fg.draw_sparkle_stars([(x_edge + side * 50, 86, 2), (x_edge + side * 56, 172, 2), (x_edge + side * 46, 224, 1)], dust_col)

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
    landscapes.save("sanctum", landscapes.sanctum())
    landscapes.build_life()
    landscapes.altar().save(OUT_SCENES / "altar.png", optimize=True)

    scene_builders = [
        ("east_sea", build_scene_east_sea),
        ("flame_mountain", build_scene_flame_mountain),
        ("heaven_gate", build_scene_heaven_gate),
        ("sword_array", build_scene_sword_array),
        ("primordial_chaos", build_scene_primordial_chaos),
    ]
    scene_comps: list[Image.Image] = []
    for sid, fn in scene_builders:
        far_im, mid_im, fg_im = fn()
        far_im.save(OUT_SCENES / f"{sid}_far.png", optimize=True)
        mid_im.save(OUT_SCENES / f"{sid}_mid.png", optimize=True)
        fg_im.save(OUT_SCENES / f"{sid}_fg.png", optimize=True)
        comp = far_im.copy()
        comp.alpha_composite(mid_im)
        comp.alpha_composite(fg_im)
        scene_comps.append(comp)
        comp.resize((SW * 2, SH * 2), Image.NEAREST).save(PREVIEW_DIR / f"scene_{sid}.png")

    # Also save a crisp 5-scene Xuanmo HD-2D contact overview (2x3 grid at 1x native pixel resolution)
    ov = Image.new("RGBA", (SW * 2 + 30, SH * 3 + 40), (10, 11, 16, 255))
    for i, sc_im in enumerate(scene_comps):
        gx = 10 + (i % 2) * (SW + 10)
        gy = 10 + (i // 2) * (SH + 10)
        ov.paste(sc_im, (gx, gy))
    ov.save(PREVIEW_DIR / "xuanmo_scenes_overview.png")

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
