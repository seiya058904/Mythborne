#!/usr/bin/env python3
"""
Build the 24 spirit treasure (灵宝) cards and icons for Mythborne.

V7 prints the matching battle plate from public/assets/ui/sacraments.webp
inside the original pixel frames. The procedural studies remain available
individually via the registry for comparisons.

Promotes the verified 4-tier museum-grade flagship benchmarks across all 24 spirit treasures
(3 Daoist Paths x 4 Tiers x 2 per cell) defined in `src/data/treasures.ts`:

  Row 1 — 后天灵宝 (POSTNATAL, 青铜古玉, STRICT B=0 matte patina, zero emissive):
    fantian_yin, jin_jiao_scissors, feng_huo_banner, zi_jin_gourd, huang_jin_rope, yu_jing_bottle
  Row 2 — 先天灵宝 (INNATE, 紫霄玄光, carved cloud silver-violet frame & stardust):
    xuanyuan_sword [功], jin_gang_zhuo, dinghai_pearls, ba_jiao_fan, luo_shu_hetu, ren_shen_branch
  Row 3 — 先天至宝 (SUPREME, 朱漆曜金, heavy vermilion lacquer & imperial gold relief frame):
    shi_shen_spear, qian_kun_ding, zhuxian_sword_map, pangu_banner, merit_golden_lotus [功], taiji_scroll [功]
  Row 4 — 混沌至宝 (CHAOS, 归墟鸿蒙, obsidian star-void + 1px iridescence + frame-breaking star flares):
    chaos_bell, kaiti_axe, chaos_green_lotus, annihilation_mill, jade_disc_fate [功], hongmeng_ruler [功]

Outputs:
  - public/assets/treasures_atlas.png            (24 x 96x112 cards + 24 x 64x64 transparent icons in 6x4 grids)
  - public/assets/treasures_mask_atlas.png       (matching strict 4-channel physical material masks)
  - public/assets/treasures_atlas.json           (atlas manifest with frame & UV rects for all 48 entries)
  - public/assets/treasures/{id}.png             (24 standalone 64x64 transparent icons)
  - output/art_preview/treasures_all24_sheet.png (2x 4-row x 6-col full 24-treasure showcase)
  - output/art_preview/treasures_all24_icons_sheet.png (2x 4-row x 6-col transparent icon + mask QA sheet)
  - output/art_preview/treasure_4tiers_sample.png (4x 4-tier benchmark comparator retained)
"""
from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Callable
import numpy as np
from PIL import Image, ImageDraw
from card_grounds import paint_ground

from pixel_lib import (
    CHAOS_IRID_CYAN,
    CHAOS_IRID_GOLD,
    CHAOS_IRID_VIOLET,
    CHAOS_STAR_WHITE,
    MAT_AURA_HOLO,
    MAT_BG_DHARMA,
    MAT_BG_GLOW,
    MAT_CLOTH,
    MAT_CRYSTAL,
    MAT_EMISSIVE,
    MAT_FG_DHARMA,
    MAT_GOLD,
    MAT_HOUTIAN_BRONZE,
    MAT_HOUTIAN_FG_BRONZE,
    MAT_HOUTIAN_FG_JADE,
    MAT_HOUTIAN_JADE,
    MAT_JADE,
    MAT_SILVER,
    MAT_SKY,
    MAT_WEAPON_EDGE,
    MAT_WEAPON_FIRE,
    MAT_WEAPON_GOLD,
    MAT_WEAPON_JADE,
    MAT_WEAPON_SILVER,
    MERIT_CINNABAR,
    MERIT_CINNABAR_DARK,
    MERIT_CINNABAR_HI,
    MERIT_GOLD,
    PixelCanvas,
    RAMPS,
    RAMP_ARRAYS,
    hex_rgb,
    lerp_rgb,
)

CARD_W, CARD_H = 96, 112
ICON_W, ICON_H = 64, 64
PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUT_ASSETS = PROJECT_ROOT / "public" / "assets"
OUT_ICONS = OUT_ASSETS / "treasures"
# This input comes from build_battle_art.mjs. An isolated card-only rebuild
# redirects OUT_ASSETS without redirecting the upstream battle plates.
PLATE_SOURCE = OUT_ASSETS / "ui" / "sacraments.webp"
PREVIEW_DIR = PROJECT_ROOT / "output" / "art_preview"


def _register_local_ramp(name: str, hex_stops: list[str]) -> None:
    """Register treasure-local ramps in memory without touching scripts/pixel_lib.py."""
    if name not in RAMPS:
        cols = [hex_rgb(h) for h in hex_stops]
        RAMPS[name] = cols
        RAMP_ARRAYS[name] = np.array(cols, dtype=np.uint8)


# Subtle tier-faithful sub-ramps for specialized treasure materials
_register_local_ramp("houtian_cord", ["#241412", "#4E241E", "#7B372B", "#A2503E", "#C47A62"])
_register_local_ramp("houtian_white_jade", ["#1E2E2D", "#3E6A65", "#76A8A0", "#9ECBC3", "#D8EDE8"])
_register_local_ramp("houtian_willow", ["#142420", "#244D40", "#3D775F", "#65A583", "#9ECBC3"])
_register_local_ramp("xiantian_cyan", ["#191036", "#313B78", "#5B8CE0", "#A6E2FF", "#EEFAFF"])
_register_local_ramp("xiantian_jade", ["#1E1638", "#3B4F6C", "#6E9BA8", "#BBE5E2", "#F3E8FF"])
_register_local_ramp("xiantian_fruit", ["#3B1854", "#7C4C9E", "#C69BE8", "#F1DCFF", "#FFF8F4"])
_register_local_ramp("xiantian_gold", ["#311640", "#764B70", "#C5986E", "#F0D5A2", "#FFF4D8"])
_register_local_ramp("chaos_lotus", ["#09070E", "#102832", "#26727C", "#78DCD8", "#F5F7FF"])
_register_local_ramp("chaos_jade", ["#09070E", "#1A223B", "#4B628A", "#ADC8EA", "#F5F7FF"])
_register_local_ramp("chaos_merit_qi", ["#2D1F18", "#7D5F2C", "#D4AC56", "#FCEBA6", "#FFFCE6"])


# ==============================================================================
# SHARED ARTISANAL DRAWING PRIMITIVES
# ==============================================================================

def _draw_lotus_petal(
    c: PixelCanvas,
    bx: float,
    by: float,
    length: float,
    width: float,
    angle_rad: float,
    ramp_name: str,
    mat: tuple[int, int, int, int],
    bias: float = 0.08,
    curl: float = 0.0,
    vein_col: tuple[int, int, int] | None = None,
    tip_glow: tuple[int, int, int] | None = None,
    tip_mat: tuple[int, int, int, int] = MAT_EMISSIVE,
) -> None:
    """
    Smooth curved Chinese lotus petal (wide rounded belly tapering gracefully to a slightly
    pointed upturned apex — ZERO angular airplane-wing triangles!).
    angle_rad = -pi/2 points straight up.
    """
    ux, uy = math.cos(angle_rad), math.sin(angle_rad)
    nx, ny = -uy, ux
    steps = 12
    left_pts: list[tuple[float, float]] = []
    right_pts: list[tuple[float, float]] = []
    for i in range(steps + 1):
        t = i / steps
        w_prof = math.sin(t * math.pi) ** 0.72 * (1.0 - 0.16 * (t ** 2))
        w = width * w_prof
        bend = curl * (t ** 2.2) * width
        px = bx + ux * (t * length) + nx * bend
        py = by + uy * (t * length) + ny * bend
        left_pts.append((px + nx * w, py + ny * w))
        right_pts.append((px - nx * w, py - ny * w))
    poly = left_pts + list(reversed(right_pts[1:-1]))
    c.fill_shaded_polygon(
        poly,
        ramp_name,
        mat=mat,
        outline=True,
        light_dir=(-0.55, -0.78),
        bias=bias,
        metallic=True,
        dither=0.05,
        grad_strength=0.34,
    )
    tip_x = bx + ux * length + nx * (curl * width)
    tip_y = by + uy * length + ny * (curl * width)
    if vein_col is not None:
        mid_x = bx + ux * (length * 0.72) + nx * (curl * 0.45 * width)
        mid_y = by + uy * (length * 0.72) + ny * (curl * 0.45 * width)
        c.line(int(round(bx + ux * 2)), int(round(by + uy * 2)), int(round(mid_x)), int(round(mid_y)), vein_col, mat)
    if tip_glow is not None:
        c.px(int(round(tip_x - ux)), int(round(tip_y - uy)), tip_glow, tip_mat)


def _draw_merit_seal_badge(c: PixelCanvas, x0: int, y0: int) -> None:
    """Ultra-crisp Cinnabar & Xuanhuang Gold (#FCEBA6) 「功」 seal badge for all 5 isMerit treasures."""
    w, h = 15, 15
    c.draw_radial_glow(x0 + w // 2, y0 + h // 2, 12, MERIT_GOLD, 0.55, mat=MAT_EMISSIVE, rings=4)
    c.rect_frame(x0, y0, x0 + w - 1, y0 + h - 1, MERIT_GOLD, MAT_EMISSIVE)
    c.rect_frame(x0 + 1, y0 + 1, x0 + w - 2, y0 + h - 2, MERIT_CINNABAR_DARK, MAT_GOLD)
    for yy in range(y0 + 2, y0 + h - 2):
        for xx in range(x0 + 2, x0 + w - 2):
            col = MERIT_CINNABAR_HI if (xx - x0 + yy - y0) < 10 else MERIT_CINNABAR
            c.px(xx, yy, col, MAT_WEAPON_GOLD)
    glyph = [
        "11110001000",
        "00100001000",
        "00100111110",
        "00100001010",
        "00100001010",
        "00100010010",
        "11110010010",
        "00000100100",
        "00001001100",
    ]
    gx0, gy0 = x0 + 2, y0 + 3
    for ry, row in enumerate(glyph):
        for rx, ch in enumerate(row):
            if ch == "1":
                c.px(gx0 + rx, gy0 + ry, MERIT_GOLD, MAT_EMISSIVE)


def _draw_4point_star_flare(
    c: PixelCanvas,
    cx: int,
    cy: int,
    arm: int,
    core_col: tuple[int, int, int],
    ray_col: tuple[int, int, int],
) -> None:
    c.px(cx, cy, CHAOS_STAR_WHITE, MAT_EMISSIVE)
    for d in range(1, arm + 1):
        t = d / max(1, arm)
        col = core_col if d <= 2 else lerp_rgb(core_col, ray_col, t)
        a = int(255 * (1.0 - t * 0.45))
        c.px(cx - d, cy, (col[0], col[1], col[2], a), MAT_EMISSIVE)
        c.px(cx + d, cy, (col[0], col[1], col[2], a), MAT_EMISSIVE)
        c.px(cx, cy - d, (col[0], col[1], col[2], a), MAT_EMISSIVE)
        c.px(cx, cy + d, (col[0], col[1], col[2], a), MAT_EMISSIVE)
    for dx_d, dy_d in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        c.px(cx + dx_d, cy + dy_d, core_col, MAT_EMISSIVE)


def _apply_chaos_irid_edge(
    c: PixelCanvas,
    cx: float,
    cy: float,
    s: float,
    mode: str = "lit",
) -> None:
    """Signature 1px prismatic iridescent edge (#7CE8FF -> #D7AEFF -> #FFE394) on Chaos silhouettes."""
    fg = c.fg
    if not np.any(fg):
        return
    pad_f = np.pad(fg, 1, mode="constant", constant_values=False)
    int_f = pad_f[1:-1, 1:-1] & pad_f[:-2, 1:-1] & pad_f[2:, 1:-1] & pad_f[1:-1, :-2] & pad_f[1:-1, 2:]
    edge_ys, edge_xs = np.where(fg & ~int_f)
    irid_palette = (CHAOS_IRID_CYAN, CHAOS_IRID_VIOLET, CHAOS_IRID_GOLD)
    for ey, ex in zip(edge_ys, edge_xs):
        dx_e = ex - cx
        dy_e = ey - cy
        ok = False
        if mode == "all":
            ok = True
        elif mode == "upper_left":
            ok = (dx_e < 10 * s and dy_e < 14 * s) or (dy_e < -12 * s)
        elif mode == "ring":
            ok = (dx_e + dy_e) < 18 * s
        else:
            ok = (dx_e < 6 * s and dy_e < 20 * s) or (dy_e < -14 * s) or (dy_e > 16 * s and abs(dx_e) > 8 * s)
        if ok:
            band = int((ex * 0.15 + ey * 0.15)) % 3
            c.px(int(ex), int(ey), irid_palette[band], MAT_WEAPON_EDGE)


def _draw_braided_rope(
    c: PixelCanvas,
    p0: tuple[float, float],
    p1: tuple[float, float],
    p2: tuple[float, float],
    p3: tuple[float, float],
    radius: float,
    ramp_name: str,
    mat: tuple[int, int, int, int],
    steps: int = 28,
    bias: float = 0.06,
) -> None:
    """Sculpted braided antique cordage with crisp oblique rope-twist segments (zero flat tubing!)."""
    ramp = RAMPS[ramp_name]
    pts: list[tuple[float, float]] = []
    for i in range(steps + 1):
        t = i / steps
        u = 1.0 - t
        x = (u**3) * p0[0] + 3 * (u**2) * t * p1[0] + 3 * u * (t**2) * p2[0] + (t**3) * p3[0]
        y = (u**3) * p0[1] + 3 * (u**2) * t * p1[1] + 3 * u * (t**2) * p2[1] + (t**3) * p3[1]
        pts.append((x, y))
    # Thick base braided body
    c.draw_bezier_ribbon(p0, p1, p2, p3, radius, radius, ramp_name, mat=mat, steps=steps, outline=True, bias=bias, metallic=True, dither=0.05)
    # Crisp oblique twist ridges & recessed braid seams along the rope
    accum = 0.0
    for i in range(1, steps):
        x0, y0 = pts[i - 1]
        x1, y1 = pts[i]
        seg = math.hypot(x1 - x0, y1 - y0)
        accum += seg
        tx, ty = (x1 - x0) / max(1e-4, seg), (y1 - y0) / max(1e-4, seg)
        nx, ny = -ty, tx
        phase = int(accum / max(1.4, radius * 0.92)) % 2
        if i % 2 == 0:
            # Diagonal twist notch from lit side to shadow side
            c.line(
                int(round(x1 + nx * radius * 0.55 - tx * 0.7)),
                int(round(y1 + ny * radius * 0.55 - ty * 0.7)),
                int(round(x1 - nx * radius * 0.55 + tx * 0.7)),
                int(round(y1 - ny * radius * 0.55 + ty * 0.7)),
                ramp[4] if phase == 0 else ramp[1],
                mat,
            )


def _draw_mini_flying_sword(
    c: PixelCanvas,
    bx: float,
    by: float,
    length: float,
    angle_rad: float,
    blade_ramp: str,
    glow_col: tuple[int, int, int],
    s: float = 1.0,
) -> None:
    """Crisp luminous miniature flying sword (for Zhuxian Sword Array)."""
    ux, uy = math.cos(angle_rad), math.sin(angle_rad)
    nx, ny = -uy, ux
    tx, ty = bx + ux * length, by + uy * length
    gx, gy = bx + ux * (length * 0.24), by + uy * (length * 0.24)
    c.draw_radial_glow(bx + ux * (length * 0.56), by + uy * (length * 0.56), 7.5 * s, glow_col, 0.44, mat=MAT_BG_GLOW, rings=3)
    # Hilt & pommel
    c.draw_capsule(bx, by, gx, gy, 0.9 * s, 1.0 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.px(int(round(bx)), int(round(by)), RAMPS["zhibao_gold"][4], MAT_WEAPON_GOLD)
    # Winged mini gold crossguard
    c.draw_capsule(
        gx - nx * 3.4 * s, gy - ny * 3.4 * s,
        gx + nx * 3.4 * s, gy + ny * 3.4 * s,
        1.0 * s, 1.0 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True,
    )
    # Faceted elemental sword blade
    c.draw_blade(gx, gy, tx, ty, 2.1 * s, ramp_name=blade_ramp, mat=MAT_WEAPON_EDGE, glow_edge=glow_col, fuller=True)
    c.px(int(round(tx)), int(round(ty)), (255, 255, 255), MAT_EMISSIVE)


# ==============================================================================
# UNIFIED 4-TIER COLLECTOR CARD & ICON WRAPPERS
# ==============================================================================

def _wrap_postnatal(
    draw_fn: Callable[[PixelCanvas, float, float, float], None],
    card_cx: float = 48,
    card_cy: float = 57,
    card_s: float = 1.06,
    icon_cx: float = 32,
    icon_cy: float = 33,
    icon_s: float = 0.84,
) -> tuple[PixelCanvas, PixelCanvas]:
    """Postnatal Tier (青铜古玉): antique bronze & celadon double-fret frame, STRICT B=0!"""
    br = RAMPS["houtian_bronze"]
    jb = RAMPS["houtian_jade"]

    c = PixelCanvas(CARD_W, CARD_H)
    c.fill_sky_gradient(hex_rgb("#131D1D"), hex_rgb("#1E2E2D"), hex_rgb("#152120"), mat=MAT_SKY, mid_pos=0.55)
    c.draw_bagua_halo(48, 53, 35, 29, "houtian_jade", mat=(0, 80, 0, 36), spokes=8, alpha=95)
    c.rect_frame(3, 3, CARD_W - 4, CARD_H - 4, br[1], MAT_HOUTIAN_BRONZE)
    c.rect_frame(4, 4, CARD_W - 5, CARD_H - 5, br[2], MAT_HOUTIAN_BRONZE)
    c.rect_frame(5, 5, CARD_W - 6, CARD_H - 6, jb[0], MAT_SKY)
    c.rect_frame(7, 7, CARD_W - 8, CARD_H - 8, jb[2], MAT_HOUTIAN_JADE)
    for cx_b, cy_b, fx, fy in ((4, 4, 1, 1), (CARD_W - 5, 4, -1, 1), (4, CARD_H - 5, 1, -1), (CARD_W - 5, CARD_H - 5, -1, -1)):
        for i in range(11):
            c.px(cx_b + fx * i, cy_b, br[4] if i < 6 else br[3], MAT_HOUTIAN_BRONZE)
            c.px(cx_b + fx * i, cy_b + fy, br[2], MAT_HOUTIAN_BRONZE)
            c.px(cx_b, cy_b + fy * i, br[4] if i < 6 else br[3], MAT_HOUTIAN_BRONZE)
            c.px(cx_b + fx, cy_b + fy * i, br[2], MAT_HOUTIAN_BRONZE)
        c.px(cx_b + fx * 4, cy_b + fy * 4, br[3], MAT_HOUTIAN_BRONZE)
        c.px(cx_b + fx * 5, cy_b + fy * 4, br[3], MAT_HOUTIAN_BRONZE)
        c.px(cx_b + fx * 4, cy_b + fy * 5, br[3], MAT_HOUTIAN_BRONZE)

    draw_fn(c, card_cx, card_cy, card_s)
    c.apply_silhouette_outline(ink=(15, 24, 24), sel_out=True)
    c.mat[:, :, 2] = 0  # STRICT B=0 Guarantee!

    ic = PixelCanvas(ICON_W, ICON_H)
    draw_fn(ic, icon_cx, icon_cy, icon_s)
    ic.apply_silhouette_outline(ink=(15, 24, 24), sel_out=True, transparent_mode=True)
    ic.mat[:, :, 2] = 0
    return c, ic


def _wrap_innate(
    draw_fn: Callable[[PixelCanvas, float, float, float], None],
    card_cx: float = 48,
    card_cy: float = 57,
    card_s: float = 1.05,
    icon_cx: float = 32,
    icon_cy: float = 33,
    icon_s: float = 0.84,
    is_merit: bool = False,
) -> tuple[PixelCanvas, PixelCanvas]:
    """Innate Tier (紫霄玄光): Zixiao violet-silver cloud-carved jade frame & stardust."""
    vp = RAMPS["xiantian_violet"]
    sv = RAMPS["xiantian_silver"]

    c = PixelCanvas(CARD_W, CARD_H)
    c.fill_sky_gradient(hex_rgb("#130824"), hex_rgb("#27113E"), hex_rgb("#3C1A60"), mat=MAT_SKY, mid_pos=0.55)
    c.draw_radial_glow(48, 48, 42, vp[2], 0.48, mat=MAT_BG_GLOW, rings=6)
    for sx, sy, br_i in ((16, 18, 4), (78, 22, 4), (24, 34, 3), (72, 38, 3), (18, 76, 3), (80, 74, 4), (48, 14, 4)):
        c.px(sx, sy, vp[br_i], MAT_BG_GLOW)
    c.rect_frame(3, 3, CARD_W - 4, CARD_H - 4, vp[1], MAT_SILVER)
    c.rect_frame(4, 4, CARD_W - 5, CARD_H - 5, sv[3], MAT_SILVER)
    c.rect_frame(5, 5, CARD_W - 6, CARD_H - 6, vp[0], MAT_SKY)
    c.rect_frame(7, 7, CARD_W - 8, CARD_H - 8, vp[2], MAT_AURA_HOLO)
    corners = [(8, 8, 1, 1), (8, CARD_H - 9, 1, -1), (CARD_W - 9, CARD_H - 9, -1, -1)]
    if not is_merit:
        corners.append((CARD_W - 9, 8, -1, 1))
    for cx_b, cy_b, fx, fy in corners:
        c.draw_cloud_scroll(cx_b + fx * 4, cy_b + fy * 3, 1.0, "xiantian_silver", MAT_SILVER, flip_x=fx)
        c.px(cx_b, cy_b, vp[4], MAT_EMISSIVE)
        c.px(cx_b + fx, cy_b, vp[3], MAT_CRYSTAL)
        c.px(cx_b, cy_b + fy, vp[3], MAT_CRYSTAL)

    draw_fn(c, card_cx, card_cy, card_s)
    c.apply_elemental_rim_light(vp[3], rim_dir=(-0.7, -0.5), strength=0.55, dual=True, rim_color_b=vp[2])
    c.apply_silhouette_outline(ink=(22, 10, 38), sel_out=True)
    if is_merit:
        _draw_merit_seal_badge(c, CARD_W - 21, 6)

    ic = PixelCanvas(ICON_W, ICON_H)
    draw_fn(ic, icon_cx, icon_cy, icon_s)
    ic.apply_elemental_rim_light(vp[3], rim_dir=(-0.7, -0.5), strength=0.50)
    ic.apply_silhouette_outline(ink=(22, 10, 38), sel_out=True, transparent_mode=True)
    return c, ic


def _wrap_supreme(
    draw_fn: Callable[[PixelCanvas, float, float, float], None],
    card_cx: float = 48,
    card_cy: float = 58,
    card_s: float = 1.05,
    icon_cx: float = 32,
    icon_cy: float = 33,
    icon_s: float = 0.84,
    is_merit: bool = False,
) -> tuple[PixelCanvas, PixelCanvas]:
    """Supreme Tier (朱漆曜金): vermilion lacquer brocade & heavy gilded relief frame."""
    zl = RAMPS["zhibao_lacquer"]
    zg = RAMPS["zhibao_gold"]

    c = PixelCanvas(CARD_W, CARD_H)
    c.fill_sky_gradient(hex_rgb("#260608"), hex_rgb("#470E0E"), hex_rgb("#7A1B1B"), mat=MAT_SKY, mid_pos=0.58)
    for y in range(10, CARD_H - 10, 2):
        for x in range(10, CARD_W - 10, 2):
            if (x + y) % 12 == 0 or (x - y) % 12 == 0:
                c.px(x, y, (98, 22, 22), MAT_SKY)
    c.draw_radial_glow(48, 52, 46, zg[2], 0.42, mat=MAT_BG_GLOW, rings=6)

    c.rect_frame(2, 2, CARD_W - 3, CARD_H - 3, zl[0], MAT_GOLD)
    c.rect_frame(3, 3, CARD_W - 4, CARD_H - 4, zg[2], MAT_GOLD)
    c.rect_frame(4, 4, CARD_W - 5, CARD_H - 5, zg[4], MAT_WEAPON_GOLD)
    c.rect_frame(5, 5, CARD_W - 6, CARD_H - 6, zl[1], MAT_GOLD)
    c.rect_frame(7, 7, CARD_W - 8, CARD_H - 8, zg[2], MAT_GOLD)
    corners = [(8, 8, 1, 1), (8, CARD_H - 9, 1, -1), (CARD_W - 9, CARD_H - 9, -1, -1)]
    if not is_merit:
        corners.append((CARD_W - 9, 8, -1, 1))
    for cx_b, cy_b, fx, fy in corners:
        c.draw_cloud_scroll(cx_b + fx * 5, cy_b + fy * 3, 1.1, "zhibao_gold", MAT_WEAPON_GOLD, flip_x=fx)
        c.fill_shaded_ellipse(cx_b + fx, cy_b + fy, 2.2, 2.2, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=False, metallic=True)

    draw_fn(c, card_cx, card_cy, card_s)
    c.apply_elemental_rim_light(zg[4], rim_dir=(-0.6, -0.6), strength=0.60, dual=True, rim_color_b=zg[3])
    c.apply_silhouette_outline(ink=(42, 8, 10), sel_out=True)
    if is_merit:
        _draw_merit_seal_badge(c, CARD_W - 21, 6)

    ic = PixelCanvas(ICON_W, ICON_H)
    draw_fn(ic, icon_cx, icon_cy, icon_s)
    ic.apply_elemental_rim_light(zg[4], rim_dir=(-0.6, -0.6), strength=0.55)
    ic.apply_silhouette_outline(ink=(42, 8, 10), sel_out=True, transparent_mode=True)
    return c, ic


def _wrap_chaos(
    draw_fn: Callable[[PixelCanvas, float, float, float], None],
    card_cx: float = 48,
    card_cy: float = 56,
    card_s: float = 1.06,
    icon_cx: float = 32,
    icon_cy: float = 33,
    icon_s: float = 0.84,
    is_merit: bool = False,
    card_accents: list[tuple[int, int, int, tuple[int, int, int]]] | None = None,
    icon_accents: list[tuple[int, int, int, tuple[int, int, int]]] | None = None,
) -> tuple[PixelCanvas, PixelCanvas]:
    """Chaos Tier (归墟鸿蒙): Guixu star-void, 1px prismatic frame & frame-breaking 4-point star flares."""
    c = PixelCanvas(CARD_W, CARD_H)
    c.fill_sky_gradient(hex_rgb("#09070E"), hex_rgb("#0F0D18"), hex_rgb("#09070E"), mat=MAT_SKY, mid_pos=0.50)

    c.draw_radial_glow(48, 52, 44, (46, 34, 82), 0.44, mat=MAT_BG_GLOW, rings=6)
    c.draw_radial_glow(34, 42, 22, (38, 70, 94), 0.24, mat=MAT_BG_GLOW, rings=4)
    c.draw_radial_glow(64, 64, 22, (74, 38, 88), 0.24, mat=MAT_BG_GLOW, rings=4)

    stars = [
        (14, 16, CHAOS_STAR_WHITE), (28, 12, CHAOS_IRID_CYAN), (76, 15, CHAOS_STAR_WHITE),
        (84, 30, CHAOS_IRID_VIOLET), (12, 40, CHAOS_IRID_GOLD), (82, 54, CHAOS_STAR_WHITE),
        (16, 72, CHAOS_IRID_CYAN), (80, 84, CHAOS_IRID_GOLD), (24, 96, CHAOS_STAR_WHITE),
        (70, 98, CHAOS_IRID_VIOLET), (48, 10, CHAOS_STAR_WHITE), (64, 22, CHAOS_STAR_WHITE),
        (22, 58, CHAOS_STAR_WHITE), (74, 42, CHAOS_IRID_CYAN), (34, 88, CHAOS_IRID_VIOLET),
    ]
    for sx, sy, scol in stars:
        c.px(sx, sy, scol, MAT_BG_GLOW)

    c.rect_frame(4, 4, CARD_W - 5, CARD_H - 5, hex_rgb("#242138"), MAT_GOLD)
    c.rect_frame(5, 5, CARD_W - 6, CARD_H - 6, hex_rgb("#9EA7C9"), MAT_WEAPON_GOLD)
    for x in range(14, CARD_W - 14):
        if x % 3 == 0:
            col = (CHAOS_IRID_CYAN, CHAOS_IRID_VIOLET, CHAOS_IRID_GOLD)[(x // 9) % 3]
            c.px(x, 5, col, MAT_WEAPON_EDGE)
            c.px(x, CARD_H - 6, col, MAT_WEAPON_EDGE)
    for y in range(14, CARD_H - 14):
        if y % 3 == 0:
            col = (CHAOS_IRID_VIOLET, CHAOS_IRID_GOLD, CHAOS_IRID_CYAN)[(y // 9) % 3]
            c.px(5, y, col, MAT_WEAPON_EDGE)
            c.px(CARD_W - 6, y, col, MAT_WEAPON_EDGE)

    draw_fn(c, card_cx, card_cy, card_s)
    c.apply_silhouette_outline(ink=(6, 4, 12), sel_out=False)

    # For isMerit Chaos cards, tuck the crisp 功 badge inside top-right at (74, 7) so the
    # outer corner star flare at (90, 5) sits cleanly beside it with ZERO overlap!
    if is_merit:
        _draw_merit_seal_badge(c, CARD_W - 22, 7)

    # Frame-breaking 4-Point Prismatic Star Flares (破框四角星芒)
    _draw_4point_star_flare(c, 5, 5, 6, CHAOS_STAR_WHITE, CHAOS_IRID_CYAN)
    _draw_4point_star_flare(c, CARD_W - 6, 5, 5 if is_merit else 6, CHAOS_STAR_WHITE, CHAOS_IRID_VIOLET)
    _draw_4point_star_flare(c, 5, CARD_H - 6, 6, CHAOS_STAR_WHITE, CHAOS_IRID_GOLD)
    _draw_4point_star_flare(c, CARD_W - 6, CARD_H - 6, 6, CHAOS_STAR_WHITE, CHAOS_IRID_CYAN)
    for ax, ay, arm, acol in (card_accents or [(20, 26, 3, CHAOS_IRID_CYAN), (77, 29, 3, CHAOS_IRID_GOLD)]):
        if is_merit and ax > 68 and ay < 28:
            continue
        _draw_4point_star_flare(c, ax, ay, arm, CHAOS_STAR_WHITE, acol)

    ic = PixelCanvas(ICON_W, ICON_H)
    draw_fn(ic, icon_cx, icon_cy, icon_s)
    ic.apply_silhouette_outline(ink=(6, 4, 12), sel_out=False, transparent_mode=True)
    for ax, ay, arm, acol in (icon_accents or [(11, 14, 3, CHAOS_IRID_CYAN), (53, 16, 3, CHAOS_IRID_GOLD)]):
        _draw_4point_star_flare(ic, ax, ay, arm, CHAOS_STAR_WHITE, acol)
    return c, ic


# ==============================================================================
# ROW 1: 后天灵宝 (POSTNATAL — 青铜古玉, STRICT B=0) — 6 PIECES
# ==============================================================================

# 1. fantian_yin (番天印 — ACCEPTED BENCHMARK PRESERVED VERBATIM)
def _draw_fantian_seal_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    jb = RAMPS["houtian_jade"]
    br = RAMPS["houtian_bronze"]

    if s >= 0.9:
        c.fill_shaded_ellipse(cx, cy + 26 * s, 29 * s, 7.5 * s, "houtian_jade", mat=MAT_SKY, outline=False, light_bias=-0.48, alpha=165, dither=0.08)

    c.set_fg(True)

    top_n = (cx, cy - 9 * s)
    top_w = (cx - 25 * s, cy + 3 * s)
    top_s = (cx, cy + 15 * s)
    top_e = (cx + 25 * s, cy + 3 * s)

    bot_w = (cx - 26 * s, cy + 21 * s)
    bot_s = (cx, cy + 33 * s)
    bot_e = (cx + 26 * s, cy + 21 * s)

    c.fill_shaded_polygon([top_w, top_s, bot_s, bot_w], "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_dir=(-0.7, -0.5), bias=0.14, dither=0.08)
    c.fill_shaded_polygon([top_s, top_e, bot_e, bot_s], "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_dir=(-0.7, -0.5), bias=-0.16, dither=0.08)
    c.fill_shaded_polygon([top_n, top_e, top_s, top_w], "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_dir=(-0.6, -0.8), bias=0.28, dither=0.06)

    in_n = (cx, cy - 5.5 * s)
    in_w = (cx - 17 * s, cy + 2.5 * s)
    in_s = (cx, cy + 10.5 * s)
    in_e = (cx + 17 * s, cy + 2.5 * s)
    c.fill_shaded_polygon([in_n, in_e, in_s, in_w], "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, bias=0.06, dither=0.04)

    for p0, p1 in ((bot_w, bot_s), (bot_s, bot_e), (top_w, top_s), (top_s, top_e)):
        c.draw_capsule(p0[0], p0[1], p1[0], p1[1], 1.65 * s, 1.65 * s, "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, metallic=True, dither=0.06)
    c.draw_capsule(top_w[0], top_w[1], bot_w[0], bot_w[1], 2.0 * s, 2.2 * s, "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, metallic=True)
    c.draw_capsule(top_s[0], top_s[1], bot_s[0], bot_s[1], 2.2 * s, 2.3 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True)
    c.draw_capsule(top_e[0], top_e[1], bot_e[0], bot_e[1], 1.9 * s, 2.1 * s, "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, metallic=True)

    for rx, ry in (
        (cx - 24 * s, cy + 7 * s), (cx - 24 * s, cy + 17 * s),
        (cx, cy + 18 * s), (cx, cy + 29 * s),
        (cx + 24 * s, cy + 7 * s), (cx + 24 * s, cy + 17 * s),
    ):
        c.px(int(round(rx)), int(round(ry)), br[4], MAT_HOUTIAN_FG_BRONZE)

    for side, ox, oy in ((-1, -12.5, 18.0), (1, 12.5, 18.0)):
        px, py = int(round(cx + ox * s)), int(round(cy + oy * s))
        hi = br[4] if side < 0 else br[3]
        mid = br[3] if side < 0 else br[2]
        dk = jb[0]
        for dx_g in range(-4, 5):
            dy_iso = int(round(dx_g * (-0.48 * side)))
            c.px(px + dx_g, py + dy_iso - 4, hi, MAT_HOUTIAN_BRONZE)
            c.px(px + dx_g, py + dy_iso + 4, dk, MAT_HOUTIAN_JADE)
            if abs(dx_g) <= 2:
                c.px(px + dx_g, py + dy_iso, mid, MAT_HOUTIAN_BRONZE)
        for dy_g in range(-3, 4):
            c.px(px - 4, py + int(round(-4 * (-0.48 * side))) + dy_g, hi, MAT_HOUTIAN_BRONZE)
            c.px(px + 4, py + int(round(4 * (-0.48 * side))) + dy_g, dk, MAT_HOUTIAN_JADE)
            if abs(dy_g) <= 2:
                c.px(px, py + dy_g, hi, MAT_HOUTIAN_BRONZE)
        for f_off in (-7, 7):
            fx = px + int(round(f_off * s))
            fy = py + int(round(f_off * (-0.48 * side) * s))
            c.px(fx, fy - 2, mid, MAT_HOUTIAN_BRONZE)
            c.px(fx, fy + 2, mid, MAT_HOUTIAN_BRONZE)
            c.px(fx, fy, dk, MAT_HOUTIAN_JADE)

    c.draw_bezier_ribbon(
        (cx + 12 * s, cy + 2 * s),
        (cx + 16 * s, cy - 8 * s),
        (cx + 12 * s, cy - 22 * s),
        (cx + 2 * s, cy - 26 * s),
        2.6 * s, 3.5 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, scales=True, metallic=True, dither=0.06,
    )
    c.draw_bezier_ribbon(
        (cx - 12 * s, cy + 3 * s),
        (cx - 15 * s, cy - 12 * s),
        (cx - 4 * s, cy - 28 * s),
        (cx + 5 * s, cy - 24 * s),
        2.8 * s, 3.4 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, scales=True, metallic=True, dither=0.06,
    )
    for fx, fy in ((cx - 12 * s, cy - 10 * s), (cx - 7 * s, cy - 21 * s), (cx + 1 * s, cy - 27 * s), (cx + 10 * s, cy - 22 * s)):
        c.fill_shaded_polygon(
            [(fx - 1.5 * s, fy + 1 * s), (fx + 1.5 * s, fy - 3.5 * s), (fx + 2.5 * s, fy + 1.5 * s)],
            "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, bias=0.22, dither=0.0,
        )
    for claw_x, claw_y in ((cx - 12 * s, cy + 3.5 * s), (cx + 12 * s, cy + 2.5 * s), (cx - 1 * s, cy + 7 * s)):
        c.fill_shaded_ellipse(claw_x, claw_y, 3.0 * s, 1.9 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, dither=0.0)
    hx, hy = cx - 4 * s, cy - 13 * s
    c.fill_shaded_polygon(
        [
            (hx - 10 * s, hy + 1 * s),
            (hx - 8 * s, hy - 3 * s),
            (hx - 1 * s, hy - 5 * s),
            (hx + 6 * s, hy - 4 * s),
            (hx + 6 * s, hy + 1 * s),
            (hx - 6 * s, hy + 2.5 * s),
        ],
        "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, bias=0.22, dither=0.04,
    )
    c.fill_shaded_polygon(
        [(hx - 8 * s, hy + 4 * s), (hx + 2 * s, hy + 2.5 * s), (hx + 4 * s, hy + 5.5 * s), (hx - 5 * s, hy + 6.5 * s)],
        "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, bias=-0.04, dither=0.04,
    )
    c.px(int(round(hx - 7 * s)), int(round(hy + 3 * s)), br[4], MAT_HOUTIAN_FG_BRONZE)
    c.px(int(round(hx - 2 * s)), int(round(hy - 2 * s)), jb[0], MAT_HOUTIAN_BRONZE)
    c.px(int(round(hx - 1 * s)), int(round(hy - 3 * s)), br[4], MAT_HOUTIAN_FG_BRONZE)
    c.draw_capsule(hx + 2 * s, hy - 4 * s, hx + 11 * s, hy - 12 * s, 1.15 * s, 0.55 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True)
    c.draw_capsule(hx - 1 * s, hy - 4 * s, hx + 5 * s, hy - 13 * s, 1.05 * s, 0.55 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True)
    c.draw_bezier_ribbon(
        (hx - 8 * s, hy + 1 * s), (hx - 14 * s, hy - 1 * s), (hx - 15 * s, hy + 5 * s), (hx - 11 * s, hy + 8 * s),
        0.9 * s, 0.55 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=False, metallic=True,
    )
    c.fill_shaded_ellipse(cx - 2 * s, cy - 3 * s, 2.7 * s, 2.5 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=0.34, dither=0.0)
    c.px(int(round(cx - 3 * s)), int(round(cy - 4 * s)), jb[4], MAT_HOUTIAN_FG_JADE)
    for vx, vy in ((cx - 10 * s, cy - 6 * s), (cx + 8 * s, cy - 17 * s), (cx + 12 * s, cy - 8 * s)):
        c.px(int(round(vx)), int(round(vy)), jb[3], MAT_HOUTIAN_FG_JADE)


def build_fantian_yin() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_postnatal(_draw_fantian_seal_object, card_cx=48, card_cy=58, card_s=1.08, icon_cx=32, icon_cy=34, icon_s=0.86)


# 2. jin_jiao_scissors (金蛟剪 — 两条交错首尾相扣的古铜苍龙化作巨剪，古玉铰轴)
def _draw_jinjiao_dragon_blade(
    c: PixelCanvas,
    cx: float,
    cy: float,
    s: float,
    side: int,
    is_front: bool,
) -> None:
    """Draws one of the two interlocking antique-bronze Jiaolong dragons forming a giant scissor half."""
    br = RAMPS["houtian_bronze"]
    jb = RAMPS["houtian_jade"]
    mat_b = MAT_HOUTIAN_FG_BRONZE if is_front else MAT_HOUTIAN_BRONZE
    mat_j = MAT_HOUTIAN_FG_JADE if is_front else MAT_HOUTIAN_JADE
    b_shift = 0.08 if is_front else -0.10

    # Lower curled tail-ring handle (smooth cast antique-bronze donut + celadon inner eyelet!)
    hs = -side
    ring_cx, ring_cy = cx + hs * 13.5 * s, cy + 20.5 * s
    # Rasterize smooth hollow cast-bronze ring (zero capsule-segment speckling!)
    r_out_h = 9.4 * s
    r_in_h = 4.8 * s
    x0h = max(0, int(ring_cx - r_out_h - 2))
    x1h = min(c.w - 1, int(ring_cx + r_out_h + 2))
    y0h = max(0, int(ring_cy - r_out_h - 2))
    y1h = min(c.h - 1, int(ring_cy + r_out_h + 2))
    if x0h <= x1h and y0h <= y1h:
        yyh, xxh = np.mgrid[y0h : y1h + 1, x0h : x1h + 1]
        dh = np.hypot(xxh - ring_cx, yyh - ring_cy)
        rmask = (dh >= r_in_h) & (dh <= r_out_h)
        if np.any(rmask):
            mid_r = (r_out_h + r_in_h) * 0.5
            tube_t = (dh - mid_r) / max(0.8, (r_out_h - r_in_h) * 0.5)
            nz_h = np.sqrt(np.maximum(0.0, 1.0 - np.minimum(1.0, tube_t * tube_t)))
            nx_h = (xxh - ring_cx) / max(1.0, r_out_h)
            ny_h = (yyh - ring_cy) / max(1.0, r_out_h)
            val_h = 0.44 + (nx_h * -0.45 + ny_h * -0.55 + nz_h * 0.58) * 0.45 + b_shift
            cols_h = c._sample_ramp_grid("houtian_bronze", val_h, y0h, y1h, x0h, x1h, dither=0.05)
            pad_h = np.pad(rmask, 1, mode="constant", constant_values=False)
            intr_h = pad_h[1:-1, 1:-1] & pad_h[:-2, 1:-1] & pad_h[2:, 1:-1] & pad_h[1:-1, :-2] & pad_h[1:-1, 2:]
            cols_h[rmask & ~intr_h] = RAMP_ARRAYS["houtian_bronze"][0]
            c._write_masked_region(y0h, y1h, x0h, x1h, rmask, cols_h, 255, mat_b)
            # Crisp celadon jade inner bevel accent on ring eyelet
            jade_rim = rmask & (dh < r_in_h + 1.25 * s) & intr_h
            if np.any(jade_rim):
                jcols = np.broadcast_to(RAMP_ARRAYS["houtian_jade"][3], cols_h.shape)
                c._write_masked_region(y0h, y1h, x0h, x1h, jade_rim, jcols, 255, mat_j)
    # Sculpted curled dragon tail-fin flair on the outside of the handle ring
    c.fill_shaded_polygon(
        [
            (ring_cx + hs * 7.8 * s, ring_cy + 2.5 * s),
            (ring_cx + hs * 14.0 * s, ring_cy + 6.5 * s),
            (ring_cx + hs * 11.8 * s, ring_cy + 0.5 * s),
            (ring_cx + hs * 7.8 * s, ring_cy - 1.5 * s),
        ],
        "houtian_bronze", mat=mat_b, outline=True, metallic=True, bias=b_shift + 0.12, dither=0.04,
    )

    # Connecting neck from handle ring through the central pivot
    c.draw_bezier_ribbon(
        (ring_cx - hs * 4.5 * s, ring_cy - 5.5 * s),
        (cx + hs * 4.5 * s, cy + 10 * s),
        (cx + side * 1.5 * s, cy + 2 * s),
        (cx + side * 6.5 * s, cy - 6 * s),
        3.2 * s, 3.8 * s, "houtian_bronze", mat=mat_b, scales=True, metallic=True, bias=b_shift, dither=0.05,
    )

    # Sweeping upper giant scissor blade: honed celadon-jade inner cutting edge + scaled antique-bronze outer spine!
    blade_poly = [
        (cx + side * 2.0 * s, cy + 1.0 * s),
        (cx + side * 9.5 * s, cy - 3.0 * s),
        (cx + side * 19.5 * s, cy - 16.5 * s),
        (cx + side * 18.0 * s, cy - 29.0 * s),
        (cx + side * 12.5 * s, cy - 23.0 * s),
        (cx + side * 7.5 * s, cy - 11.5 * s),
        (cx + side * 0.5 * s, cy - 1.5 * s),
    ]
    c.fill_shaded_polygon(blade_poly, "houtian_jade", mat=mat_j, outline=True, light_dir=(-0.6, -0.7), bias=0.22 + b_shift, dither=0.05)

    # Honed razor inner shear bevel line (unmistakable pale jade cutting edge!)
    c.line(
        int(round(cx + side * 1.5 * s)), int(round(cy - 1.5 * s)),
        int(round(cx + side * 12.5 * s)), int(round(cy - 22.0 * s)),
        jb[4], mat_j,
    )
    c.line(
        int(round(cx + side * 12.5 * s)), int(round(cy - 22.0 * s)),
        int(round(cx + side * 17.5 * s)), int(round(cy - 28.0 * s)),
        jb[4], mat_j,
    )

    # Heavy scaled antique-bronze Jiaolong dragon spine along the outer back of the blade
    c.draw_bezier_ribbon(
        (cx + side * 6.0 * s, cy - 1.5 * s),
        (cx + side * 14.0 * s, cy - 7.5 * s),
        (cx + side * 21.0 * s, cy - 16.0 * s),
        (cx + side * 18.5 * s, cy - 26.0 * s),
        3.1 * s, 2.2 * s, "houtian_bronze", mat=mat_b, scales=True, metallic=True, bias=b_shift + 0.06, dither=0.05,
    )
    # Crisp serrated bronze dorsal spines along outer blade curve
    for fx, fy in ((13.5, -6.0), (19.5, -13.5), (21.2, -20.5)):
        sx_f, sy_f = cx + side * fx * s, cy + fy * s
        c.fill_shaded_polygon(
            [(sx_f, sy_f + 2 * s), (sx_f + side * 3.8 * s, sy_f - 1.2 * s), (sx_f + side * 0.5 * s, sy_f - 2.2 * s)],
            "houtian_bronze", mat=mat_b, outline=True, metallic=True, bias=0.16, dither=0.0,
        )

    # Fierce sculpted dragon head at the upper tip snapping inward toward the shear mouth!
    hx, hy = cx + side * 17.0 * s, cy - 24.5 * s
    c.fill_shaded_polygon(
        [
            (hx + side * 4.5 * s, hy - 3.5 * s),
            (hx - side * 5.0 * s, hy - 4.5 * s),
            (hx - side * 6.5 * s, hy - 0.5 * s),
            (hx + side * 2.5 * s, hy + 1.5 * s),
        ],
        "houtian_bronze", mat=mat_b, outline=True, metallic=True, bias=0.22 + b_shift, dither=0.04,
    )
    # Lower snapping jaw
    c.fill_shaded_polygon(
        [(hx - side * 4.5 * s, hy + 2.0 * s), (hx + side * 2.0 * s, hy + 1.5 * s), (hx + side * 1.0 * s, hy + 4.0 * s), (hx - side * 3.5 * s, hy + 3.5 * s)],
        "houtian_bronze", mat=mat_b, outline=True, metallic=True, bias=-0.04, dither=0.04,
    )
    # Matte eye, fang & swept horn
    c.px(int(round(hx - side * 4.8 * s)), int(round(hy + 1.2 * s)), br[4], mat_b)
    c.px(int(round(hx - side * 0.8 * s)), int(round(hy - 2.2 * s)), jb[4], mat_j)
    c.draw_capsule(hx + side * 3 * s, hy - 3.5 * s, hx + side * 8.5 * s, hy - 8.5 * s, 1.0 * s, 0.5 * s, "houtian_bronze", mat=mat_b, outline=True, metallic=True)


def _draw_jin_jiao_scissors_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    br = RAMPS["houtian_bronze"]
    jb = RAMPS["houtian_jade"]

    if s >= 0.9:
        c.fill_shaded_ellipse(cx, cy + 30 * s, 24 * s, 5.5 * s, "houtian_jade", mat=MAT_SKY, outline=False, light_bias=-0.50, alpha=150, dither=0.08)

    c.set_fg(True)

    # Rear dragon (blade sweeping up-right, handle bottom-left)
    _draw_jinjiao_dragon_blade(c, cx, cy, s, side=1, is_front=False)
    # Cast shadow at crossing heart for clear depth separation
    c.fill_shaded_ellipse(cx, cy + 2 * s, 7.5 * s, 7.0 * s, "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=False, light_bias=-0.52, alpha=165)
    # Front dragon (blade sweeping up-left, handle bottom-right)
    _draw_jinjiao_dragon_blade(c, cx, cy, s, side=-1, is_front=True)

    # Central Sculpted Celadon-Jade Octagonal Hinge Pivot (古玉铰轴)
    c.fill_shaded_ellipse(cx, cy + 2.0 * s, 6.2 * s, 6.2 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, light_bias=0.14, dither=0.04)
    c.fill_shaded_ellipse(cx, cy + 2.0 * s, 4.3 * s, 4.3 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=0.30, dither=0.04)
    # Central raised bronze pivot stud & 4 bezel rivets
    c.fill_shaded_ellipse(cx, cy + 2.0 * s, 1.7 * s, 1.7 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=False, metallic=True, light_bias=0.28)
    c.px(int(round(cx - 0.5 * s)), int(round(cy + 1.2 * s)), br[4], MAT_HOUTIAN_FG_BRONZE)
    for rx, ry in ((-4.8, 2.0), (4.8, 2.0), (0.0, -2.8), (0.0, 6.8)):
        c.px(int(round(cx + rx * s)), int(round(cy + ry * s)), br[4], MAT_HOUTIAN_FG_BRONZE)
    c.px(int(round(cx - 2.0 * s)), int(round(cy + 0.5 * s)), jb[4], MAT_HOUTIAN_FG_JADE)


def build_jin_jiao_scissors() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_postnatal(_draw_jin_jiao_scissors_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# 3. feng_huo_banner (聚仙风火旗 — 古铜玉杆三角阵旗，石青织锦绘风火云纹)
def _draw_feng_huo_banner_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    br = RAMPS["houtian_bronze"]
    jb = RAMPS["houtian_jade"]

    if s >= 0.9:
        c.fill_shaded_ellipse(cx - 10 * s, cy + 31 * s, 18 * s, 4.5 * s, "houtian_jade", mat=MAT_SKY, outline=False, light_bias=-0.50, alpha=155, dither=0.08)

    c.set_fg(True)

    # Pole endpoints (slightly tilted dynamic martial flag angle)
    px_bot, py_bot = cx - 19 * s, cy + 30 * s
    px_top, py_top = cx - 12 * s, cy - 23 * s

    # Billowing Triangular Celadon-Brocade Array Pennant (石青织锦三角阵旗)
    top_attach = (cx - 13 * s, cy - 19 * s)
    bot_attach = (cx - 17 * s, cy + 14 * s)
    tip_r = (cx + 27 * s, cy - 3 * s)

    # Curved wind-billowing triangular silhouette polygon
    flag_pts = [
        top_attach,
        (cx - 1 * s, cy - 17.5 * s),
        (cx + 13 * s, cy - 11.0 * s),
        tip_r,
        (cx + 13 * s, cy + 4.5 * s),
        (cx - 2 * s, cy + 11.5 * s),
        bot_attach,
    ]
    c.draw_drapery_poly(
        flag_pts,
        "houtian_jade",
        fold_origin=top_attach,
        fold_count=7.5,
        fold_depth=0.22,
        mat=MAT_HOUTIAN_JADE,
        light_dir=(-0.55, -0.75),
        bias=0.04,
        outline=True,
    )

    # Antique-Bronze Serrated Flame-Tooth Pennant Border (古铜火焰锯齿缘)
    for t_step in range(1, 10):
        t = t_step / 10.0
        # Top slanted border teeth
        tx = top_attach[0] * (1 - t) + tip_r[0] * t
        ty = top_attach[1] * (1 - t) + tip_r[1] * t - math.sin(t * math.pi) * 2.8 * s
        c.fill_shaded_polygon(
            [(tx - 2.2 * s, ty + 0.5 * s), (tx + 0.8 * s, ty - 3.6 * s), (tx + 2.6 * s, ty + 1.8 * s)],
            "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, metallic=True, bias=0.14, dither=0.0,
        )
        # Bottom slanted border teeth
        bx = bot_attach[0] * (1 - t) + tip_r[0] * t
        by = bot_attach[1] * (1 - t) + tip_r[1] * t + math.sin(t * math.pi) * 2.5 * s
        c.fill_shaded_polygon(
            [(bx - 2.2 * s, by - 0.5 * s), (bx + 0.8 * s, by + 3.6 * s), (bx + 2.6 * s, by - 1.8 * s)],
            "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, metallic=True, bias=-0.04, dither=0.0,
        )

    # Inner double bronze brocade hem lines following the triangle
    c.line(int(round(top_attach[0] + 3 * s)), int(round(top_attach[1] + 3 * s)), int(round(tip_r[0] - 5 * s)), int(round(tip_r[1])), br[3], MAT_HOUTIAN_BRONZE)
    c.line(int(round(bot_attach[0] + 3 * s)), int(round(bot_attach[1] - 3 * s)), int(round(tip_r[0] - 5 * s)), int(round(tip_r[1])), br[2], MAT_HOUTIAN_BRONZE)

    # Woven Antique-Bronze Wind-Fire Cloud Emblem (风火云纹) at banner heart!
    ex, ey = cx - 1.0 * s, cy - 2.5 * s
    # Dark recessed backing ring so emblem reads razor-sharp
    c.fill_shaded_ellipse(ex, ey, 10.2 * s, 10.2 * s, "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_bias=-0.34, dither=0.04)
    # Archaic Swirling Wind Spiral (lower/left swirl)
    c.draw_bezier_ribbon(
        (ex - 7.8 * s, ey + 2.2 * s), (ex - 7.5 * s, ey + 8.8 * s), (ex + 3.5 * s, ey + 8.8 * s), (ex + 5.8 * s, ey + 2.2 * s),
        1.7 * s, 1.1 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=False, metallic=True, bias=0.26,
    )
    c.draw_cloud_scroll(ex - 2.2 * s, ey + 3.2 * s, 1.25 * s, "houtian_bronze", MAT_HOUTIAN_FG_BRONZE, flip_x=1)
    # Stylized 3-Tongue Archaic Flame Crest rising from the wind swirl
    for fdx, fdy, fh, fw in ((-3.8, 0.8, 7.6, 2.4), (0.6, 1.2, 10.6, 3.0), (4.6, 1.0, 7.0, 2.2)):
        c.fill_shaded_polygon(
            [
                (ex + (fdx - fw) * s, ey + fdy * s),
                (ex + (fdx + 0.8) * s, ey + (fdy - fh) * s),
                (ex + (fdx + fw) * s, ey + fdy * s),
                (ex + fdx * s, ey + (fdy + 2.2) * s),
            ],
            "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, bias=0.28, dither=0.0,
        )
    # Trailing wind-cloud flourish toward banner tip
    c.draw_cloud_scroll(cx + 13.0 * s, cy - 2.5 * s, 1.15 * s, "houtian_bronze", MAT_HOUTIAN_BRONZE, flip_x=-1)

    # Braided bronze-jade hanging tassel at the far right banner apex
    c.draw_bezier_ribbon(
        tip_r, (tip_r[0] + 1 * s, tip_r[1] + 6 * s), (tip_r[0] - 2 * s, tip_r[1] + 11 * s), (tip_r[0] - 1 * s, tip_r[1] + 16.5 * s),
        1.4 * s, 2.1 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, bias=0.16,
    )
    c.fill_shaded_ellipse(tip_r[0], tip_r[1] + 2.2 * s, 2.0 * s, 2.0 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=0.30)

    # Antique Bronze & Celadon-Jade Bamboo-Node Flagpole (古铜玉杆)
    c.draw_capsule(px_bot, py_bot, px_top, py_top, 2.0 * s, 1.8 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, dither=0.05)
    # Celadon jade shaft inlay sleeve on lower-middle handle
    c.draw_capsule(
        px_bot + (px_top - px_bot) * 0.14, py_bot + (py_top - py_bot) * 0.14,
        px_bot + (px_top - px_bot) * 0.36, py_bot + (py_top - py_bot) * 0.36,
        2.1 * s, 2.1 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, bias=0.18, dither=0.04,
    )
    # Raised bronze bamboo-joint tie rings binding flag to pole
    for frac in (0.14, 0.36, 0.56, 0.78, 0.96):
        rx = px_bot + (px_top - px_bot) * frac
        ry = py_bot + (py_top - py_bot) * frac
        c.fill_shaded_ellipse(rx, ry, 2.8 * s, 1.6 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, light_bias=0.22)
    # Sculpted Antique-Bronze Spearhead Finial at Pole Top + Jade Collar Bead
    c.fill_shaded_ellipse(px_top, py_top - 1.5 * s, 2.8 * s, 2.5 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=0.32)
    c.fill_shaded_polygon(
        [
            (px_top - 3.0 * s, py_top - 3.0 * s),
            (px_top + 0.8 * s, py_top - 12.5 * s),
            (px_top + 3.2 * s, py_top - 2.8 * s),
            (px_top, py_top - 1.5 * s),
        ],
        "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, bias=0.26, dither=0.0,
    )
    c.px(int(round(px_top + 0.5 * s)), int(round(py_top - 10.5 * s)), br[4], MAT_HOUTIAN_FG_BRONZE)
    # Weighted bronze bottom ferrule spike
    c.fill_shaded_polygon(
        [(px_bot - 2.0 * s, py_bot), (px_bot + 2.0 * s, py_bot), (px_bot - 0.8 * s, py_bot + 4.5 * s)],
        "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, metallic=True, bias=0.05,
    )


def build_feng_huo_banner() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_postnatal(_draw_feng_huo_banner_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# 4. zi_jin_gourd (紫金红葫芦 — 沉稳古铜包边古玉宝葫芦，系红绳玉塞)
def _draw_zi_jin_gourd_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    br = RAMPS["houtian_bronze"]
    jb = RAMPS["houtian_jade"]
    cd = RAMPS["houtian_cord"]

    if s >= 0.9:
        c.fill_shaded_ellipse(cx, cy + 29 * s, 21 * s, 5.5 * s, "houtian_jade", mat=MAT_SKY, outline=False, light_bias=-0.50, alpha=160, dither=0.08)

    c.set_fg(True)

    # Stepped antique-bronze gourd foot cup
    c.fill_shaded_ellipse(cx, cy + 27.5 * s, 11.5 * s, 3.8 * s, "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, metallic=True, light_bias=0.02)

    # Lower plump celadon-jade gourd belly (古玉宝葫芦下腹)
    c.fill_shaded_ellipse(cx, cy + 12.5 * s, 18.8 * s, 16.2 * s, "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_bias=0.14, dither=0.06)

    # Upper smaller celadon-jade bulb (上腹)
    c.fill_shaded_ellipse(cx + 0.5 * s, cy - 10.5 * s, 11.6 * s, 10.2 * s, "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_bias=0.18, dither=0.06)

    # Smooth concave waist transition between bulbs
    c.fill_shaded_polygon(
        [(cx - 9.0 * s, cy - 4.5 * s), (cx + 10.0 * s, cy - 4.5 * s), (cx + 11.5 * s, cy + 2.5 * s), (cx - 11.5 * s, cy + 2.5 * s)],
        "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=False, bias=0.02, dither=0.06,
    )

    # Sculpted Antique-Bronze Vertical Armor Binding Ribs (沉稳古铜包边) framing both bulbs!
    for side in (-1, 1):
        # Lower belly curved side ribs
        c.draw_bezier_ribbon(
            (cx + side * 7.5 * s, cy + 0.5 * s),
            (cx + side * 19.5 * s, cy + 5.5 * s),
            (cx + side * 19.5 * s, cy + 20.5 * s),
            (cx + side * 8.0 * s, cy + 27.0 * s),
            1.75 * s, 1.85 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, bias=(0.14 if side < 0 else -0.10),
        )
        # Upper bulb curved side ribs
        c.draw_bezier_ribbon(
            (cx + 0.5 * s + side * 4.5 * s, cy - 19.5 * s),
            (cx + 0.5 * s + side * 12.2 * s, cy - 15.0 * s),
            (cx + 0.5 * s + side * 12.0 * s, cy - 6.0 * s),
            (cx + side * 7.5 * s, cy - 1.5 * s),
            1.45 * s, 1.55 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, bias=(0.14 if side < 0 else -0.10),
        )
    # Central decorative antique-bronze medallion boss & cloud ring on lower belly
    c.fill_shaded_ellipse(cx, cy + 13.5 * s, 7.6 * s, 7.6 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, light_bias=0.14, dither=0.05)
    c.fill_shaded_ellipse(cx, cy + 13.5 * s, 5.2 * s, 5.2 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=-0.10, dither=0.04)
    # Archaic seal rune inlaid in center bronze boss
    for dx_r, dy_r in ((0, -2), (0, -1), (0, 0), (0, 1), (0, 2), (-2, 0), (-1, 0), (1, 0), (2, 0), (-2, -2), (2, -2), (-2, 2), (2, 2)):
        c.px(int(round(cx + dx_r * s)), int(round(cy + 13.5 * s + dy_r * s)), br[4], MAT_HOUTIAN_FG_BRONZE)

    # Crisp antique celadon specular highlight patches on upper-left curves
    c.fill_shaded_ellipse(cx - 8.5 * s, cy + 7.0 * s, 3.0 * s, 5.2 * s, "houtian_white_jade", mat=MAT_HOUTIAN_JADE, outline=False, light_bias=0.35, alpha=185, dither=0.0)
    c.fill_shaded_ellipse(cx - 4.5 * s, cy - 12.5 * s, 2.2 * s, 3.5 * s, "houtian_white_jade", mat=MAT_HOUTIAN_JADE, outline=False, light_bias=0.38, alpha=185, dither=0.0)

    # Flared antique-bronze mouth rim collar at top of upper bulb
    c.fill_shaded_ellipse(cx + 0.5 * s, cy - 19.5 * s, 6.8 * s, 2.8 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, light_bias=0.18)

    # Tapered Beveled Celadon-Jade Stopper (玉塞) & Bronze Pull-Ring
    c.fill_shaded_polygon(
        [
            (cx - 3.6 * s, cy - 19.5 * s),
            (cx - 5.0 * s, cy - 26.2 * s),
            (cx + 6.0 * s, cy - 26.2 * s),
            (cx + 4.6 * s, cy - 19.5 * s),
        ],
        "houtian_white_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_dir=(-0.6, -0.7), bias=0.22, dither=0.04,
    )
    c.fill_shaded_ellipse(cx + 0.5 * s, cy - 26.2 * s, 5.2 * s, 1.9 * s, "houtian_white_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=0.34)
    # Bronze ring atop stopper
    c.draw_bezier_ribbon(
        (cx - 2.0 * s, cy - 26.8 * s), (cx - 2.6 * s, cy - 31.5 * s), (cx + 3.6 * s, cy - 31.5 * s), (cx + 3.0 * s, cy - 26.8 * s),
        1.0 * s, 1.0 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True,
    )

    # Matte Antique Red Waist Cord (系红绳) with sculpted bow & dangling tassels!
    c.draw_capsule(cx - 10.2 * s, cy - 1.8 * s, cx + 10.6 * s, cy - 1.8 * s, 2.2 * s, 2.2 * s, "houtian_cord", mat=MAT_CLOTH, outline=True, bias=0.10, dither=0.04)
    c.draw_capsule(cx - 9.8 * s, cy + 0.6 * s, cx + 10.2 * s, cy + 0.6 * s, 1.7 * s, 1.7 * s, "houtian_cord", mat=MAT_CLOTH, outline=True, bias=-0.04, dither=0.04)
    # Bow loops tucked gracefully at left-front waist
    c.draw_bezier_ribbon(
        (cx - 4.0 * s, cy - 0.5 * s), (cx - 14.5 * s, cy - 6.5 * s), (cx - 17.0 * s, cy + 2.5 * s), (cx - 4.5 * s, cy + 0.5 * s),
        1.6 * s, 1.4 * s, "houtian_cord", mat=MAT_CLOTH, outline=True, bias=0.14, dither=0.04,
    )
    c.draw_bezier_ribbon(
        (cx + 3.5 * s, cy - 0.5 * s), (cx + 14.0 * s, cy - 6.0 * s), (cx + 16.0 * s, cy + 2.0 * s), (cx + 4.0 * s, cy + 0.5 * s),
        1.5 * s, 1.3 * s, "houtian_cord", mat=MAT_CLOTH, outline=True, bias=0.02, dither=0.04,
    )
    # Two gracefully fluttering red-cord tails with celadon-jade beads!
    c.draw_bezier_ribbon(
        (cx - 2.5 * s, cy + 1.0 * s), (cx - 11.5 * s, cy + 8.5 * s), (cx - 16.5 * s, cy + 16.0 * s), (cx - 15.0 * s, cy + 24.5 * s),
        1.4 * s, 1.1 * s, "houtian_cord", mat=MAT_CLOTH, outline=True, bias=0.10, dither=0.04,
    )
    c.draw_bezier_ribbon(
        (cx + 2.5 * s, cy + 1.0 * s), (cx + 12.0 * s, cy + 7.5 * s), (cx + 16.5 * s, cy + 15.0 * s), (cx + 17.5 * s, cy + 22.5 * s),
        1.35 * s, 1.05 * s, "houtian_cord", mat=MAT_CLOTH, outline=True, bias=-0.04, dither=0.04,
    )
    # Central crimson knot & dangling jade end-beads
    c.fill_shaded_ellipse(cx, cy - 0.5 * s, 3.0 * s, 2.6 * s, "houtian_cord", mat=MAT_CLOTH, outline=True, light_bias=0.18)
    c.fill_shaded_ellipse(cx - 15.0 * s, cy + 24.5 * s, 2.3 * s, 2.3 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=0.30)
    c.fill_shaded_ellipse(cx + 17.5 * s, cy + 22.5 * s, 2.2 * s, 2.2 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=0.22)
    c.px(int(round(cx - 1.0 * s)), int(round(cy - 1.4 * s)), cd[4], MAT_CLOTH)
    c.px(int(round(cx - 15.6 * s)), int(round(cy + 23.8 * s)), jb[4], MAT_HOUTIAN_FG_JADE)


def build_zi_jin_gourd() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_postnatal(_draw_zi_jin_gourd_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# 5. huang_jin_rope (捆仙绳 — 盘绕成太极结的古铜金索，两端玉扣)
def _draw_huang_jin_rope_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    br = RAMPS["houtian_bronze"]
    jb = RAMPS["houtian_jade"]

    if s >= 0.9:
        c.fill_shaded_ellipse(cx, cy + 29 * s, 24 * s, 5.5 * s, "houtian_jade", mat=MAT_SKY, outline=False, light_bias=-0.50, alpha=145, dither=0.08)

    c.set_fg(True)

    # Back-layer figure-8 Taiji braided golden-bronze rope strands (under-crossings first!)
    # Upper-right descending through center to lower-left
    _draw_braided_rope(
        c,
        (cx + 14.5 * s, cy - 15.5 * s),
        (cx + 12.0 * s, cy - 6.0 * s),
        (cx - 12.0 * s, cy + 4.0 * s),
        (cx - 16.5 * s, cy + 12.5 * s),
        3.2 * s, "houtian_bronze", MAT_HOUTIAN_BRONZE, bias=-0.06,
    )
    # Upper left-to-right outer arch
    _draw_braided_rope(
        c,
        (cx - 15.0 * s, cy - 14.0 * s),
        (cx - 14.0 * s, cy - 29.0 * s),
        (cx + 14.0 * s, cy - 29.0 * s),
        (cx + 14.5 * s, cy - 15.5 * s),
        3.3 * s, "houtian_bronze", MAT_HOUTIAN_BRONZE, bias=0.14,
    )
    # Lower bottom curve completing lower Taiji ring
    _draw_braided_rope(
        c,
        (cx - 16.5 * s, cy + 12.5 * s),
        (cx - 14.0 * s, cy + 25.0 * s),
        (cx + 14.0 * s, cy + 25.0 * s),
        (cx + 16.5 * s, cy + 12.5 * s),
        3.3 * s, "houtian_bronze", MAT_HOUTIAN_BRONZE, bias=0.02,
    )

    # Inner spiral Taiji S-coil nestled cleanly inside upper & lower loops
    _draw_braided_rope(
        c,
        (cx - 5.5 * s, cy - 15.5 * s),
        (cx + 9.5 * s, cy - 19.5 * s),
        (cx + 9.5 * s, cy - 6.5 * s),
        (cx, cy - 2.0 * s),
        2.1 * s, "houtian_bronze", MAT_HOUTIAN_BRONZE, bias=0.10,
    )
    _draw_braided_rope(
        c,
        (cx, cy - 2.0 * s),
        (cx - 10.5 * s, cy + 4.0 * s),
        (cx - 10.5 * s, cy + 17.5 * s),
        (cx + 5.5 * s, cy + 14.0 * s),
        2.1 * s, "houtian_bronze", MAT_HOUTIAN_BRONZE, bias=-0.04,
    )
    # Two recessed celadon-jade Taiji eye-beads nestled inside the upper & lower coils!
    c.fill_shaded_ellipse(cx, cy - 15.0 * s, 3.2 * s, 3.2 * s, "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_bias=0.28)
    c.px(int(round(cx - 1.0 * s)), int(round(cy - 16.0 * s)), jb[4], MAT_HOUTIAN_JADE)
    c.fill_shaded_ellipse(cx, cy + 11.5 * s, 3.2 * s, 3.2 * s, "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_bias=0.16)
    c.px(int(round(cx - 1.0 * s)), int(round(cy + 10.5 * s)), jb[4], MAT_HOUTIAN_JADE)

    # Cast dark shadow at crossing before front-layer strand overlaps
    c.fill_shaded_ellipse(cx, cy - 1.5 * s, 8.5 * s, 7.0 * s, "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=False, light_bias=-0.52, alpha=160)

    # Front-layer crossing diagonal braided strand (upper-left -> center -> lower-right)
    _draw_braided_rope(
        c,
        (cx - 15.0 * s, cy - 14.0 * s),
        (cx - 11.5 * s, cy - 5.5 * s),
        (cx + 12.0 * s, cy + 4.0 * s),
        (cx + 16.5 * s, cy + 12.5 * s),
        3.4 * s, "houtian_bronze", MAT_HOUTIAN_FG_BRONZE, bias=0.16,
    )

    # Two graceful free trailing rope ends sweeping outward from lower sides to twin jade clasps!
    _draw_braided_rope(
        c,
        (cx - 15.5 * s, cy + 14.0 * s),
        (cx - 24.0 * s, cy + 16.5 * s),
        (cx - 24.5 * s, cy + 23.0 * s),
        (cx - 19.5 * s, cy + 26.5 * s),
        2.6 * s, "houtian_bronze", MAT_HOUTIAN_FG_BRONZE, bias=0.12,
    )
    _draw_braided_rope(
        c,
        (cx + 15.5 * s, cy + 14.0 * s),
        (cx + 24.0 * s, cy + 16.5 * s),
        (cx + 24.5 * s, cy + 23.0 * s),
        (cx + 19.5 * s, cy + 26.5 * s),
        2.6 * s, "houtian_bronze", MAT_HOUTIAN_FG_BRONZE, bias=-0.02,
    )

    # Central Celadon-Jade Locking Ring clamping the Taiji crossing!
    c.fill_shaded_ellipse(cx, cy - 1.5 * s, 6.2 * s, 5.2 * s, "houtian_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_bias=0.26, dither=0.04)
    c.fill_shaded_ellipse(cx, cy - 1.5 * s, 2.5 * s, 2.0 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, light_bias=0.24)
    c.px(int(round(cx - 2.5 * s)), int(round(cy - 3.0 * s)), jb[4], MAT_HOUTIAN_FG_JADE)

    # Twin Carved Beveled Celadon-Jade End Clasps (两端玉扣) with bronze collars & fringe tips!
    for side in (-1, 1):
        ex, ey = cx + side * 19.2 * s, cy + 26.2 * s
        # Bronze ferrule collar
        c.fill_shaded_ellipse(ex + side * 2.5 * s, ey - 1.2 * s, 2.8 * s, 2.5 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, light_bias=0.20)
        # Sculpted octagonal/diamond celadon-jade clasp buckle (bolder museum presence!)
        c.fill_shaded_polygon(
            [
                (ex - side * 5.4 * s, ey + 0.5 * s),
                (ex, ey - 4.4 * s),
                (ex + side * 4.5 * s, ey + 0.5 * s),
                (ex, ey + 5.2 * s),
            ],
            "houtian_white_jade", mat=MAT_HOUTIAN_FG_JADE, outline=True, light_dir=(-0.6, -0.7), bias=(0.18 if side < 0 else 0.06), dither=0.04,
        )
        # Inner clasp pinhole & bright jade specular
        c.px(int(round(ex)), int(round(ey + 0.5 * s)), br[0], MAT_HOUTIAN_BRONZE)
        c.px(int(round(ex - 1.2 * s)), int(round(ey - 1.5 * s)), jb[4], MAT_HOUTIAN_FG_JADE)
        # Tiny splayed bronze rope fringe tips beyond clasp
        for dy_t in (-1.8, 0.5, 2.8):
            c.line(
                int(round(ex - side * 5.4 * s)), int(round(ey + 0.5 * s)),
                int(round(ex - side * 8.4 * s)), int(round(ey + dy_t * s)),
                br[3], MAT_HOUTIAN_FG_BRONZE,
            )


def build_huang_jin_rope() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_postnatal(_draw_huang_jin_rope_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# 6. yu_jing_bottle (玉净瓶 — 温润青白古玉长颈净瓶，插一枝青翠杨柳枝)
def _draw_yu_jing_bottle_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    br = RAMPS["houtian_bronze"]
    wj = RAMPS["houtian_white_jade"]
    wl = RAMPS["houtian_willow"]

    vx = cx - 5.0 * s  # Shift vase slightly left so willow branch arches gracefully to the right!

    if s >= 0.9:
        c.fill_shaded_ellipse(vx, cy + 30.5 * s, 16 * s, 4.5 * s, "houtian_jade", mat=MAT_SKY, outline=False, light_bias=-0.50, alpha=160, dither=0.08)

    c.set_fg(True)

    # 1. Arching Verdant Willow Sprig (青翠杨柳枝) rising out of the bottle neck & sweeping right!
    # Main woody willow twig arching up and gracefully drooping right
    c.draw_bezier_ribbon(
        (vx + 0.5 * s, cy - 17 * s),
        (vx + 3.5 * s, cy - 31 * s),
        (vx + 20.5 * s, cy - 31 * s),
        (vx + 27.5 * s, cy - 12 * s),
        1.15 * s, 0.65 * s, "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, bias=0.10,
    )
    # Graceful secondary weeping willow sub-twig drooping downward
    c.draw_bezier_ribbon(
        (vx + 11.0 * s, cy - 26.5 * s),
        (vx + 17.0 * s, cy - 21.0 * s),
        (vx + 19.0 * s, cy - 11.0 * s),
        (vx + 18.0 * s, cy - 1.5 * s),
        0.85 * s, 0.50 * s, "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=False, bias=0.05,
    )
    # Shorter upper-left counterbalance shoot
    c.draw_bezier_ribbon(
        (vx + 2.0 * s, cy - 23.0 * s),
        (vx - 3.5 * s, cy - 29.0 * s),
        (vx - 8.5 * s, cy - 29.5 * s),
        (vx - 11.0 * s, cy - 25.0 * s),
        0.80 * s, 0.45 * s, "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=False, bias=0.12,
    )

    # Slender sculpted drooping willow leaves (fresh antique viridian, STRICT B=0!)
    willow_leaves = [
        # (bx, by, len, w, angle_rad, bias, curl)
        (vx - 4.5 * s, cy - 27.5 * s, 8.5 * s, 2.3 * s, math.pi * 0.78, 0.14, -0.15),
        (vx - 9.0 * s, cy - 26.5 * s, 8.0 * s, 2.2 * s, math.pi * 0.68, 0.08, -0.12),
        (vx + 5.5 * s, cy - 28.5 * s, 9.5 * s, 2.4 * s, -math.pi * 0.22, 0.24, 0.14),
        (vx + 11.5 * s, cy - 27.5 * s, 10.5 * s, 2.6 * s, math.pi * 0.18, 0.22, 0.16),
        (vx + 17.5 * s, cy - 24.5 * s, 10.5 * s, 2.5 * s, math.pi * 0.28, 0.18, 0.18),
        (vx + 23.0 * s, cy - 19.5 * s, 11.0 * s, 2.6 * s, math.pi * 0.42, 0.12, 0.14),
        (vx + 26.5 * s, cy - 13.0 * s, 10.5 * s, 2.5 * s, math.pi * 0.54, 0.06, 0.10),
        # Lower weeping sub-twig leaves
        (vx + 15.5 * s, cy - 18.0 * s, 10.0 * s, 2.4 * s, math.pi * 0.62, 0.16, -0.14),
        (vx + 18.0 * s, cy - 11.5 * s, 10.5 * s, 2.5 * s, math.pi * 0.46, 0.14, 0.14),
        (vx + 18.2 * s, cy - 4.5 * s, 10.0 * s, 2.4 * s, math.pi * 0.56, 0.08, -0.10),
    ]
    for lbx, lby, llen, lw, lang, lb, lcurl in willow_leaves:
        _draw_lotus_petal(
            c, lbx, lby, llen, lw, lang, "houtian_willow", MAT_HOUTIAN_FG_JADE,
            bias=lb, curl=lcurl, vein_col=wl[4], tip_glow=None,
        )
    # Delicate matte celadon dewdrop beads tipping two weeping leaves (B=0!)
    for dx_d, dy_d in ((vx + 26.0 * s, cy - 2.0 * s), (vx + 17.0 * s, cy + 6.5 * s)):
        c.fill_shaded_ellipse(dx_d, dy_d, 1.4 * s, 1.9 * s, "houtian_white_jade", mat=MAT_HOUTIAN_FG_JADE, outline=False, light_bias=0.38)

    # 2. Stepped Antique-Bronze Foot Pedestal cradling the Pure-Jade Vase
    c.fill_shaded_polygon(
        [
            (vx - 10.5 * s, cy + 29.5 * s),
            (vx - 8.5 * s, cy + 25.0 * s),
            (vx + 8.5 * s, cy + 25.0 * s),
            (vx + 10.5 * s, cy + 29.5 * s),
            (vx + 7.5 * s, cy + 31.2 * s),
            (vx - 7.5 * s, cy + 31.2 * s),
        ],
        "houtian_bronze", mat=MAT_HOUTIAN_BRONZE, outline=True, metallic=True, bias=0.08, dither=0.05,
    )
    c.draw_capsule(vx - 9.8 * s, cy + 29.0 * s, vx + 9.8 * s, cy + 29.0 * s, 1.1 * s, 1.1 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=False, metallic=True)

    # 3. Sculpted Pale Celadon-White Pure-Jade Amphora Vase (温润青白古玉长颈净瓶)
    # Profile curve from foot -> plump amphora belly -> graceful shoulders -> slender long neck -> flared cup lip
    profile = [
        (cy + 25.5, 6.2),
        (cy + 21.0, 9.2),
        (cy + 14.5, 13.0),
        (cy + 7.5, 14.6),
        (cy + 1.0, 12.8),
        (cy - 3.5, 7.6),
        (cy - 7.0, 4.4),
        (cy - 13.0, 3.8),
        (cy - 17.5, 4.4),
        (cy - 20.5, 7.0),
    ]
    left_side = [(vx - w * s, y * s if False else cy + (y - cy) * s) for y, w in profile]
    right_side = [(vx + w * s, cy + (y - cy) * s) for y, w in reversed(profile)]
    vase_poly = left_side + right_side

    # True cylindrical porcelain-jade smooth shading across the amphora profile!
    x0, x1, y0, y1, mask = c._rasterize_polygon(vase_poly)
    yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
    # Compute smooth half-width at each scanline from profile
    prof_ys = np.array([cy + (y - cy) * s for y, _ in profile], dtype=np.float32)
    prof_ws = np.array([w * s for _, w in profile], dtype=np.float32)
    # prof_ys is descending, reverse for np.interp
    hw = np.interp(yy, prof_ys[::-1], prof_ws[::-1])
    nx_v = np.clip((xx - vx) / np.maximum(1.5, hw), -1.0, 1.0)
    nz_v = np.sqrt(np.maximum(0.0, 1.0 - nx_v * nx_v))
    # Gentle warm-cool top-left jade luminance + subtle porcelain-jade rim bounce on right
    val = 0.42 + (nx_v * -0.52 + nz_v * 0.56) * 0.48 + 0.14 * np.exp(-((nx_v - 0.78) / 0.18) ** 2)
    # Bright glossy mutton-fat celadon highlight band on upper-left curve
    val = val + 0.24 * np.exp(-((nx_v + 0.42) / 0.18) ** 2)
    cols = c._sample_ramp_grid("houtian_white_jade", val, y0, y1, x0, x1, dither=0.05)
    padded = np.pad(mask, 1, mode="constant", constant_values=False)
    interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
    cols[mask & ~interior] = RAMP_ARRAYS["houtian_white_jade"][0]
    c._write_masked_region(y0, y1, x0, x1, mask, cols, 255, MAT_HOUTIAN_FG_JADE)

    # Dark recessed vase mouth opening at top lip (so willow sprig emerges cleanly from inside!)
    c.fill_shaded_ellipse(vx, cy - 20.5 * s, 6.2 * s, 2.0 * s, "houtian_jade", mat=MAT_HOUTIAN_JADE, outline=True, light_bias=-0.42)
    # Re-stamp willow twig entry cleanly emerging from dark mouth center
    c.draw_capsule(vx + 0.2 * s, cy - 20.5 * s, vx + 2.2 * s, cy - 25.5 * s, 1.0 * s, 0.9 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=False)

    # Delicate antique-bronze collar ring around slender neck & sculpted lotus-petal fluting on lower belly
    c.fill_shaded_ellipse(vx, cy - 8.5 * s, 5.2 * s, 1.6 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, light_bias=0.18)
    c.fill_shaded_ellipse(vx, cy - 17.5 * s, 4.9 * s, 1.4 * s, "houtian_bronze", mat=MAT_HOUTIAN_FG_BRONZE, outline=True, metallic=True, light_bias=0.16)
    for fx_f in (-7.5, -3.5, 0.5, 4.5, 8.0):
        c.line(
            int(round(vx + fx_f * s)), int(round(cy + 14.5 * s)),
            int(round(vx + fx_f * 0.65 * s)), int(round(cy + 23.5 * s)),
            wj[2] if fx_f < 1 else wj[1], MAT_HOUTIAN_JADE,
        )
    # Crisp porcelain-jade vertical specular glint along shoulder
    for gy_h in range(int(cy + 2 * s), int(cy + 11 * s)):
        c.px(int(round(vx - 6.0 * s)), gy_h, wj[4], MAT_HOUTIAN_FG_JADE)


def build_yu_jing_bottle() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_postnatal(_draw_yu_jing_bottle_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=34, icon_s=0.84)


# ==============================================================================
# ROW 2: 先天灵宝 (INNATE — 紫霄玄光) — 6 PIECES
# ==============================================================================

# 7. xuanyuan_sword (轩辕夏禹剑 — 功德! 一面刻日月星辰、一面刻山川草木的紫霄玄金古帝剑)
def _draw_xuanyuan_sword_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    vp = RAMPS["xiantian_violet"]
    xg = RAMPS["xiantian_gold"]

    # Clean Zixiao celestial sword-halo behind the imperial crossguard (leaves razor sword silhouette uncluttered!)
    c.draw_radial_glow(cx, cy - 5 * s, 24 * s, vp[2], 0.44, mat=MAT_BG_GLOW, rings=5)
    c.draw_bagua_halo(cx, cy + 8 * s, 19.5 * s, 16.5 * s, "xiantian_silver", mat=MAT_BG_DHARMA, spokes=8, alpha=165)

    c.set_fg(True)

    # 1. Flowing Ceremonial Zixiao-Gold Imperial Sword Tassel curving cleanly bottom-left from pommel
    c.draw_bezier_ribbon(
        (cx - 2.0 * s, cy + 29.0 * s),
        (cx - 11.5 * s, cy + 31.5 * s),
        (cx - 19.5 * s, cy + 25.0 * s),
        (cx - 20.5 * s, cy + 17.5 * s),
        1.8 * s, 0.9 * s, "xiantian_violet", mat=MAT_FG_DHARMA, outline=True, bias=0.22, gold_edge=True, edge_ramp="pale_gold",
    )

    # 2. Imperial Ring-Pommel (古帝环首) & Cord-Wrapped Amethyst Grip
    c.draw_capsule(cx, cy + 12.5 * s, cx, cy + 26.5 * s, 2.3 * s, 2.1 * s, "xiantian_violet", mat=MAT_CLOTH, outline=True, bias=-0.06, dither=0.04)
    for ry in (15.0, 18.0, 21.0, 24.0):
        c.line(int(round(cx - 2.2 * s)), int(round(cy + ry * s)), int(round(cx + 2.2 * s)), int(round(cy + ry * s)), xg[3], MAT_GOLD)
    c.fill_shaded_ellipse(cx, cy + 29.0 * s, 5.0 * s, 4.3 * s, "xiantian_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.14)
    c.fill_shaded_ellipse(cx, cy + 29.0 * s, 2.2 * s, 2.0 * s, "xiantian_violet", mat=MAT_EMISSIVE, outline=False, light_bias=0.35)
    c.px(int(round(cx)), int(round(cy + 28.5 * s)), MERIT_GOLD, MAT_EMISSIVE)

    # 3. Regal Tall Broad Imperial Jian Blade (紫霄玄金古帝剑 — tall majestic sword silhouette!)
    tip_y = cy - 33.0 * s
    base_y = cy + 10.5 * s
    sh_y = cy - 23.5 * s
    w_base = 6.6 * s
    w_sh = 5.0 * s
    left_blade = [(cx, base_y), (cx - w_base, base_y - 1.5 * s), (cx - w_sh, sh_y), (cx, tip_y)]
    right_blade = [(cx, base_y), (cx, tip_y), (cx + w_sh, sh_y), (cx + w_base, base_y - 1.5 * s)]
    c.fill_shaded_polygon(left_blade, "xiantian_gold", mat=MAT_WEAPON_GOLD, outline=True, light_dir=(-0.7, -0.5), bias=0.16, metallic=True, dither=0.04)
    c.fill_shaded_polygon(right_blade, "xiantian_violet", mat=MAT_WEAPON_SILVER, outline=True, light_dir=(-0.7, -0.5), bias=0.10, metallic=True, dither=0.04)

    # Blinding Honed Outer Sword Edges (#FFFDF2 & #E5D1FF!)
    c.line(int(round(cx - w_base)), int(round(base_y - 2 * s)), int(round(cx - w_sh)), int(round(sh_y)), (255, 252, 232), MAT_WEAPON_EDGE)
    c.line(int(round(cx - w_sh)), int(round(sh_y)), int(round(cx)), int(round(tip_y)), (255, 255, 255), MAT_WEAPON_EDGE)
    c.line(int(round(cx + w_base)), int(round(base_y - 2 * s)), int(round(cx + w_sh)), int(round(sh_y)), vp[4], MAT_WEAPON_EDGE)
    c.line(int(round(cx + w_sh)), int(round(sh_y)), int(round(cx)), int(round(tip_y)), (255, 255, 255), MAT_WEAPON_EDGE)

    # Raised Imperial-Gold Central Sword Spine (剑脊) cleanly bisecting the two engraved faces!
    c.line(int(round(cx)), int(round(base_y - 2 * s)), int(round(cx)), int(round(tip_y + 2 * s)), MERIT_GOLD, MAT_WEAPON_GOLD)
    c.line(int(round(cx + 1)), int(round(base_y - 2 * s)), int(round(cx + 1)), int(round(sh_y)), xg[1], MAT_GOLD)

    # LEFT BLADE ENGRAVING: Sun, Moon & Stars (一面刻日月星辰!)
    sx_u, sy_u = int(round(cx - 3.1 * s)), int(round(cy - 16.5 * s))
    for dx_s, dy_s in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
        c.px(sx_u + dx_s, sy_u + dy_s, MERIT_GOLD if (dx_s or dy_s) else (255, 255, 248), MAT_EMISSIVE)
    mx_u, my_u = int(round(cx - 3.3 * s)), int(round(cy - 9.0 * s))
    for dx_m, dy_m in ((0, -1), (-1, 0), (0, 1), (1, -1), (1, 1)):
        c.px(mx_u + dx_m, my_u + dy_m, vp[4], MAT_EMISSIVE)
    for stx, sty in ((-2.6, -2.5), (-4.0, 0.8), (-2.4, 3.8)):
        c.px(int(round(cx + stx * s)), int(round(cy + sty * s)), MERIT_GOLD, MAT_EMISSIVE)

    # RIGHT BLADE ENGRAVING: Mountains, Rivers & Flora (一面刻山川草木!)
    c.line(int(round(cx + 1.8 * s)), int(round(cy - 13.0 * s)), int(round(cx + 3.2 * s)), int(round(cy - 17.0 * s)), MERIT_GOLD, MAT_EMISSIVE)
    c.line(int(round(cx + 3.2 * s)), int(round(cy - 17.0 * s)), int(round(cx + 4.5 * s)), int(round(cy - 13.0 * s)), vp[4], MAT_CRYSTAL)
    for w_i in range(-1, 3):
        c.px(int(round(cx + (2.9 + (w_i % 2)) * s)), int(round(cy + (-9.5 + w_i * 1.5) * s)), (170, 232, 255), MAT_EMISSIVE)
    c.line(int(round(cx + 3.2 * s)), int(round(cy + 4.2 * s)), int(round(cx + 3.2 * s)), int(round(cy - 1.5 * s)), vp[4], MAT_CRYSTAL)
    c.px(int(round(cx + 2.2 * s)), int(round(cy - 0.5 * s)), MERIT_GOLD, MAT_EMISSIVE)
    c.px(int(round(cx + 4.2 * s)), int(round(cy - 0.5 * s)), MERIT_GOLD, MAT_EMISSIVE)
    c.px(int(round(cx + 3.2 * s)), int(round(cy - 2.3 * s)), (255, 255, 245), MAT_EMISSIVE)

    # 4. Winged Imperial Taotie Crossguard (饕餮玄金吞口护手 — bold crisp sword T-silhouette!)
    guard_pts = [
        (cx - 17.0 * s, cy + 7.5 * s),
        (cx - 12.5 * s, cy + 13.5 * s),
        (cx, cy + 15.5 * s),
        (cx + 12.5 * s, cy + 13.5 * s),
        (cx + 17.0 * s, cy + 7.5 * s),
        (cx + 11.2 * s, cy + 9.5 * s),
        (cx + 6.2 * s, cy + 6.8 * s),
        (cx, cy + 8.5 * s),
        (cx - 6.2 * s, cy + 6.8 * s),
        (cx - 11.2 * s, cy + 9.5 * s),
    ]
    c.fill_shaded_polygon(guard_pts, "xiantian_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.20, dither=0.04)
    c.fill_shaded_ellipse(cx, cy + 11.5 * s, 3.6 * s, 2.8 * s, "xiantian_violet", mat=MAT_CRYSTAL, outline=True, light_bias=0.24)
    c.px(int(round(cx)), int(round(cy + 11.0 * s)), MERIT_GOLD, MAT_EMISSIVE)
    c.px(int(round(cx - 10.5 * s)), int(round(cy + 11.2 * s)), vp[4], MAT_EMISSIVE)
    c.px(int(round(cx + 10.5 * s)), int(round(cy + 11.2 * s)), vp[4], MAT_EMISSIVE)

    # 5. Delicate low-profile Zixiao merit sparkles (NO thick arcs obscuring the crisp sword silhouette!)
    c.draw_sparkle_stars(
        [
            (int(round(cx)), int(round(tip_y - 1.0 * s)), 3),
            (int(round(cx - 14 * s)), int(round(cy - 15 * s)), 2),
            (int(round(cx + 14 * s)), int(round(cy - 7 * s)), 2),
            (int(round(cx - 12 * s)), int(round(cy - 1 * s)), 1),
        ],
        MERIT_GOLD,
        mat=MAT_EMISSIVE,
    )


def build_xuanyuan_sword() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_innate(_draw_xuanyuan_sword_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84, is_merit=True)


# 8. jin_gang_zhuo (金刚琢 — 悬空斜置的紫金玄玉金刚圆环，内蕴银紫星辉)
def _draw_jin_gang_zhuo_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    vp = RAMPS["xiantian_violet"]
    sv = RAMPS["xiantian_silver"]
    xg = RAMPS["xiantian_gold"]

    # Radiant Zixiao cosmic starlight vortex inside the tilted Vajra ring
    c.draw_radial_glow(cx, cy, 28 * s, vp[2], 0.54, mat=MAT_BG_GLOW, rings=6)
    c.draw_radial_glow(cx, cy, 15 * s, vp[4], 0.36, mat=MAT_EMISSIVE, rings=4)

    c.set_fg(True)

    # Smooth pinhole-free analytical 3D tilted torus (dense parametric raster + hole-closing pass!)
    R_maj = 21.0 * s
    r_min = 5.6 * s
    pitch = math.radians(44.0)
    roll = math.radians(-24.0)
    cp, sp = math.cos(pitch), math.sin(pitch)
    cr, sr = math.cos(roll), math.sin(roll)

    def proj(u_ang: float, v_ang: float, r_override: float | None = None) -> tuple[float, float, float, float, float, float]:
        rt = r_min if r_override is None else r_override
        rr = R_maj + rt * math.cos(v_ang)
        lx = rr * math.cos(u_ang)
        ly = rr * math.sin(u_ang)
        lz = rt * math.sin(v_ang)
        nx0 = math.cos(v_ang) * math.cos(u_ang)
        ny0 = math.cos(v_ang) * math.sin(u_ang)
        nz0 = math.sin(v_ang)
        y1 = ly * cp - lz * sp
        z1 = ly * sp + lz * cp
        ny1 = ny0 * cp - nz0 * sp
        nz1 = ny0 * sp + nz0 * cp
        x2 = lx * cr - y1 * sr
        y2 = lx * sr + y1 * cr
        nx2 = nx0 * cr - ny1 * sr
        ny2 = nx0 * sr + ny1 * cr
        return cx + x2, cy + y2, z1, nx2, ny2, nz1

    def render_torus_half(is_front: bool) -> None:
        # High-density continuous rasterization with ZERO pinholes!
        u_arr = np.linspace(0.0, 2.0 * math.pi, 360, endpoint=False, dtype=np.float32)
        if is_front:
            u_arr = u_arr[np.sin(u_arr) >= -0.05]
        else:
            u_arr = u_arr[np.sin(u_arr) < 0.05]
        v_arr = np.linspace(0.0, 2.0 * math.pi, 140, endpoint=False, dtype=np.float32)
        uu, vv = np.meshgrid(u_arr, v_arr)

        # 4 sculpted raised imperial violet-gold cardinal collar bands!
        c_dist = np.minimum(
            np.minimum(np.abs(((uu + math.pi) % (2 * math.pi)) - math.pi),
                       np.abs(((uu - math.pi * 0.5 + math.pi) % (2 * math.pi)) - math.pi)),
            np.minimum(np.abs(((uu - math.pi + math.pi) % (2 * math.pi)) - math.pi),
                       np.abs(((uu - math.pi * 1.5 + math.pi) % (2 * math.pi)) - math.pi)),
        )
        is_collar = c_dist < 0.14
        is_groove = (~is_collar) & (np.abs((uu * 10.0 / math.pi) % 1.0 - 0.5) < 0.07)
        rt = np.where(is_collar, r_min * 1.13, r_min)

        cu, su = np.cos(uu), np.sin(uu)
        cv, sv_g = np.cos(vv), np.sin(vv)
        rr = R_maj + rt * cv
        lx = rr * cu
        ly = rr * su
        lz = rt * sv_g
        nx0, ny0, nz0 = cv * cu, cv * su, sv_g
        y1 = ly * cp - lz * sp
        z1 = ly * sp + lz * cp
        ny1 = ny0 * cp - nz0 * sp
        nz1 = ny0 * sp + nz0 * cp
        px_f = cx + (lx * cr - y1 * sr)
        py_f = cy + (lx * sr + y1 * cr)
        nx2 = nx0 * cr - ny1 * sr
        ny2 = nx0 * sr + ny1 * cr

        ix = np.rint(px_f).astype(np.int32)
        iy = np.rint(py_f).astype(np.int32)
        valid = (nz1 >= -0.08) & (ix >= 0) & (ix < c.w) & (iy >= 0) & (iy < c.h)

        # Flatten & sort back-to-front by z1 so nearest surface wins cleanly!
        ix_v = ix[valid]
        iy_v = iy[valid]
        z_v = z1[valid]
        nx_v = nx2[valid]
        ny_v = ny2[valid]
        nz_v = nz1[valid]
        col_flag = is_collar[valid]
        grv_flag = is_groove[valid]
        inner_rim_flag = (np.abs(sv_g[valid]) < 0.34) & (cv[valid] < 0)

        order = np.argsort(z_v)
        ix_v, iy_v = ix_v[order], iy_v[order]
        nx_v, ny_v, nz_v = nx_v[order], ny_v[order], nz_v[order]
        col_flag, grv_flag, inner_rim_flag = col_flag[order], grv_flag[order], inner_rim_flag[order]

        # Rich deep Zixiao amethyst-gold-silver metallic shading (rich midtones, crisp specular!)
        ndotl = nx_v * -0.55 + ny_v * -0.62 + nz_v * 0.56
        spec = 0.36 * np.exp(-((ndotl - 0.62) / 0.18) ** 2)
        val = 0.28 + ndotl * 0.42 + spec - np.where(grv_flag, 0.14, 0.0)

        hit = np.zeros((c.h, c.w), dtype=np.bool_)
        col_buf = np.zeros((c.h, c.w, 3), dtype=np.uint8)
        mat_buf = np.zeros((c.h, c.w, 4), dtype=np.uint8)

        # Sample colors cleanly using vectorized ramps
        def sample_1d(rname: str, vv_in: np.ndarray) -> np.ndarray:
            arr = RAMP_ARRAYS[rname]
            n_s = len(arr) - 1
            idx_s = np.clip(np.rint(np.clip(vv_in, 0.0, 1.0) * n_s).astype(np.int32), 0, n_s)
            return arr[idx_s]

        c_gold = sample_1d("xiantian_gold", val + 0.08)
        c_vio = sample_1d("xiantian_violet", val + 0.14)
        c_body = sample_1d("xiantian_violet", val * 0.92 + 0.04)
        c_sil = sample_1d("xiantian_silver", val + 0.04)
        # Blend outer body smoothly between rich amethyst jade & bright silver highlight
        body_mix = np.where((val > 0.68)[:, None], c_sil, c_body)
        pix_cols = np.where(col_flag[:, None], c_gold, np.where(inner_rim_flag[:, None], c_vio, body_mix))

        m_gold = np.array(MAT_WEAPON_GOLD if is_front else MAT_GOLD, dtype=np.uint8)
        m_crys = np.array(MAT_CRYSTAL, dtype=np.uint8)
        m_sil = np.array(MAT_WEAPON_SILVER if is_front else MAT_SILVER, dtype=np.uint8)
        pix_mats = np.where(col_flag[:, None], m_gold, np.where(inner_rim_flag[:, None], m_crys, m_sil))

        hit[iy_v, ix_v] = True
        col_buf[iy_v, ix_v] = pix_cols
        mat_buf[iy_v, ix_v] = pix_mats

        if np.any(hit):
            pad_h = np.pad(hit, 1, mode="constant", constant_values=False)
            intr = pad_h[1:-1, 1:-1] & pad_h[:-2, 1:-1] & pad_h[2:, 1:-1] & pad_h[1:-1, :-2] & pad_h[1:-1, 2:]
            col_buf[hit & ~intr] = RAMP_ARRAYS["xiantian_violet"][0]
            ys, xs = np.where(hit)
            for y, x in zip(ys, xs):
                c.px(int(x), int(y), tuple(int(v) for v in col_buf[y, x]), tuple(int(v) for v in mat_buf[y, x]))

    # 1. Rear half of the tilted Vajra ring
    render_torus_half(is_front=False)

    # 2. Inner Swirling Silver-Violet Cosmic Starlight Core (内蕴银紫星辉) + Threading Qi Ribbon!
    c.draw_bagua_halo(cx, cy, 14.5 * s, 11.2 * s, "xiantian_silver", mat=MAT_FG_DHARMA, spokes=8, alpha=185, squash_y=0.68)
    c.draw_bezier_ribbon(
        (cx - 23 * s, cy - 12 * s), (cx - 10 * s, cy - 23 * s), (cx + 12 * s, cy - 10 * s), (cx + 2 * s, cy + 1 * s),
        1.5 * s, 0.9 * s, "xiantian_violet", mat=MAT_FG_DHARMA, outline=False, bias=0.28, alpha=225,
    )
    c.draw_bezier_ribbon(
        (cx + 2 * s, cy + 1 * s), (cx - 10 * s, cy + 11 * s), (cx + 12 * s, cy + 23 * s), (cx + 24 * s, cy + 10 * s),
        1.0 * s, 1.4 * s, "xiantian_silver", mat=MAT_EMISSIVE, outline=False, bias=0.30, alpha=215,
    )
    c.draw_sparkle_stars(
        [
            (int(round(cx)), int(round(cy - 1 * s)), 3),
            (int(round(cx - 7 * s)), int(round(cy + 3 * s)), 2),
            (int(round(cx + 7 * s)), int(round(cy - 4 * s)), 2),
            (int(round(cx - 3 * s)), int(round(cy - 6 * s)), 1),
        ],
        vp[4],
        mat=MAT_EMISSIVE,
    )

    # 3. Front half of the tilted Vajra ring cleanly overlapping core & ribbon!
    render_torus_half(is_front=True)

    for u_hi in (math.pi * 0.5, math.pi * 0.0, math.pi * 1.0):
        hx, hy, _, _, _, _ = proj(u_hi, math.pi * 0.25, r_min * 1.12)
        c.px(int(round(hx)), int(round(hy)), (255, 255, 255), MAT_EMISSIVE)
        c.px(int(round(hx + 1)), int(round(hy)), xg[4], MAT_WEAPON_GOLD)

    c.draw_sparkle_stars(
        [
            (int(round(cx - 20 * s)), int(round(cy - 16 * s)), 2),
            (int(round(cx + 21 * s)), int(round(cy + 15 * s)), 2),
        ],
        sv[4],
        mat=MAT_EMISSIVE,
    )


def build_jin_gang_zhuo() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_innate(_draw_jin_gang_zhuo_object, card_cx=48, card_cy=56, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# 9. dinghai_pearls (二十四颗定海神珠 — ACCEPTED BENCHMARK PRESERVED VERBATIM)
def _draw_pearls_sphere(
    c: PixelCanvas,
    px: float,
    py: float,
    r: float,
    mat_body: tuple[int, int, int, int],
    is_sovereign: bool = False,
) -> None:
    vp = RAMPS["xiantian_violet"]
    x0 = max(0, int(px - r - 2))
    x1 = min(c.w - 1, int(px + r + 2))
    y0 = max(0, int(py - r - 2))
    y1 = min(c.h - 1, int(py + r + 2))
    if x0 > x1 or y0 > y1:
        return
    yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
    nx = (xx - px) / max(0.5, r)
    ny = (yy - py) / max(0.5, r)
    r2 = nx * nx + ny * ny
    mask = r2 <= 1.0
    if not np.any(mask):
        return
    nz = np.sqrt(np.maximum(0.0, 1.0 - r2))
    ndotl = nx * -0.58 + ny * -0.62 + nz * 0.52
    bounce = np.clip((nx * 0.55 + ny * 0.65) - 0.15, 0.0, 1.0) * 0.34
    val = 0.28 + ndotl * 0.52 + bounce
    if is_sovereign:
        swirl = np.sin(nx * 3.8 + ny * 2.4 - np.sqrt(r2) * 3.2) * 0.14 * (1.0 - r2)
        val = val + swirl
    cols = c._sample_ramp_grid("xiantian_violet", val, y0, y1, x0, x1, dither=0.05)
    edge = mask & (r2 > 0.80)
    cols[edge] = RAMP_ARRAYS["xiantian_violet"][0]
    c._write_masked_region(y0, y1, x0, x1, mask, cols, 255, mat_body)
    sx = int(round(px - r * 0.36))
    sy = int(round(py - r * 0.36))
    c.px(sx, sy, (255, 255, 255), MAT_EMISSIVE)
    if r >= 3.8:
        c.px(sx + 1, sy, vp[4], MAT_EMISSIVE)
        c.px(sx, sy + 1, vp[3], MAT_EMISSIVE)
    if is_sovereign:
        c.px(sx + 2, sy, vp[3], MAT_EMISSIVE)
        c.px(sx - 1, sy + 1, vp[4], MAT_EMISSIVE)
        c.px(int(round(px + r * 0.42)), int(round(py + r * 0.42)), vp[4], MAT_CRYSTAL)
        c.px(int(round(px + r * 0.28)), int(round(py + r * 0.50)), vp[3], MAT_CRYSTAL)


def _draw_dinghai_pearls_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    vp = RAMPS["xiantian_violet"]

    c.set_fg(True)

    c.draw_bagua_halo(cx, cy - 5 * s, 27 * s, 24.5 * s, "xiantian_violet", mat=MAT_BG_DHARMA, spokes=8, alpha=165, squash_y=0.62)
    rear_orbit = [
        (-24, -14, 2.8), (-15, -24, 3.1), (0, -28, 3.5), (15, -24, 3.1), (24, -14, 2.8),
        (-27, -1, 2.7), (27, -1, 2.7),
    ]
    for ox, oy, pr in rear_orbit:
        _draw_pearls_sphere(c, cx + ox * s, cy + oy * s, pr * s, MAT_JADE, is_sovereign=False)

    ped_pts = [
        (cx - 21 * s, cy + 28 * s),
        (cx - 16 * s, cy + 19 * s),
        (cx + 16 * s, cy + 19 * s),
        (cx + 21 * s, cy + 28 * s),
        (cx + 13 * s, cy + 32 * s),
        (cx - 13 * s, cy + 32 * s),
    ]
    c.fill_shaded_polygon(ped_pts, "xiantian_violet", mat=MAT_SILVER, outline=True, bias=-0.16, metallic=True, dither=0.06)
    c.draw_capsule(cx - 20 * s, cy + 28 * s, cx + 20 * s, cy + 28 * s, 1.5 * s, 1.5 * s, "xiantian_silver", mat=MAT_SILVER, outline=True, metallic=True)
    c.draw_cloud_scroll(cx - 14 * s, cy + 25 * s, 1.0 * s, "xiantian_silver", MAT_SILVER, flip_x=1)
    c.draw_cloud_scroll(cx + 14 * s, cy + 25 * s, 1.0 * s, "xiantian_silver", MAT_SILVER, flip_x=-1)
    c.fill_shaded_ellipse(cx, cy + 24 * s, 3.5 * s, 2.2 * s, "xiantian_silver", mat=MAT_CRYSTAL, outline=True, metallic=True)
    c.fill_shaded_polygon(
        [(cx - 8 * s, cy + 13 * s), (cx + 8 * s, cy + 13 * s), (cx + 11 * s, cy + 20 * s), (cx - 11 * s, cy + 20 * s)],
        "xiantian_violet", mat=MAT_SILVER, outline=True, bias=-0.22, metallic=True,
    )
    c.fill_shaded_ellipse(cx, cy + 12 * s, 25.5 * s, 9.2 * s, "xiantian_silver", mat=MAT_SILVER, outline=True, metallic=True, light_bias=0.02, dither=0.05)
    c.fill_shaded_ellipse(cx, cy + 11.5 * s, 21.5 * s, 7.2 * s, "xiantian_violet", mat=MAT_JADE, outline=True, light_bias=-0.26, dither=0.06)
    c.draw_bagua_halo(cx, cy + 11.5 * s, 19.0 * s, 14.5 * s, "xiantian_silver", mat=MAT_CRYSTAL, spokes=8, alpha=235, squash_y=0.35)

    c.draw_bezier_ribbon(
        (cx - 24 * s, cy + 8 * s), (cx - 29 * s, cy - 10 * s), (cx - 8 * s, cy - 23 * s), (cx + 15 * s, cy - 18 * s),
        1.4 * s, 0.8 * s, "xiantian_violet", mat=MAT_FG_DHARMA, outline=False, bias=0.22, alpha=220,
    )
    c.draw_bezier_ribbon(
        (cx + 24 * s, cy + 8 * s), (cx + 28 * s, cy - 6 * s), (cx + 10 * s, cy - 17 * s), (cx - 14 * s, cy - 14 * s),
        1.3 * s, 0.8 * s, "xiantian_silver", mat=MAT_FG_DHARMA, outline=False, bias=0.24, alpha=205,
    )

    c.draw_radial_glow(cx, cy - 5 * s, 19 * s, vp[2], 0.50, mat=MAT_BG_GLOW, rings=5)
    _draw_pearls_sphere(c, cx, cy - 5 * s, 11.5 * s, MAT_CRYSTAL, is_sovereign=True)

    front_orbit = [
        (-22, 5, 3.6), (-12, 12, 4.1), (0, 14.5, 4.4), (12, 12, 4.1), (22, 5, 3.6),
        (-17, -9, 3.2), (17, -9, 3.2), (-8, -19, 3.0), (8, -19, 3.0),
    ]
    for ox, oy, pr in front_orbit:
        _draw_pearls_sphere(c, cx + ox * s, cy + oy * s, pr * s, MAT_CRYSTAL, is_sovereign=False)

    c.draw_sparkle_stars(
        [
            (int(round(cx - 20 * s)), int(round(cy - 20 * s)), 2),
            (int(round(cx + 21 * s)), int(round(cy - 18 * s)), 2),
            (int(round(cx)), int(round(cy - 31 * s)), 2),
        ],
        vp[4],
        mat=MAT_EMISSIVE,
    )


def build_dinghai_pearls() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_innate(_draw_dinghai_pearls_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=34, icon_s=0.86)


# 10. ba_jiao_fan (太阴芭蕉扇 — 银紫玄玉骨扇展开硕大灵叶扇面，卷起紫青灵风)
def _draw_ba_jiao_fan_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    vp = RAMPS["xiantian_violet"]
    sv = RAMPS["xiantian_silver"]
    xc = RAMPS["xiantian_cyan"]

    # Swirling violet-cyan Taiyin spirit wind backdrop aura
    c.draw_radial_glow(cx + 3 * s, cy - 5 * s, 27 * s, xc[2], 0.34, mat=MAT_BG_GLOW, rings=5)

    c.set_fg(True)

    # Fan axis from handle grip bottom-left (-17, +28) up-right through leaf tip (+17, -25)
    hx0, hy0 = cx - 17.5 * s, cy + 27.5 * s
    hx1, hy1 = cx - 6.5 * s, cy + 10.0 * s
    tip_x, tip_y = cx + 16.5 * s, cy - 25.0 * s
    dx, dy = tip_x - hx1, tip_y - hy1
    ln = max(1.0, math.hypot(dx, dy))
    ux, uy = dx / ln, dy / ln
    nx, ny = -uy, ux

    # 1. Lush Broad Organic Banana-Leaf Fan Face (硕大灵叶扇面) with crisp natural leaf clefts!
    left_pts: list[tuple[float, float]] = []
    right_pts: list[tuple[float, float]] = []
    steps = 36
    for i in range(steps + 1):
        t = i / steps
        base_w = 19.2 * s * (math.sin(t * math.pi) ** 0.60) * (1.06 - 0.16 * t)
        notch_l = 0.72 if abs(t - 0.36) < 0.035 or abs(t - 0.68) < 0.032 else 1.0
        notch_r = 0.72 if abs(t - 0.42) < 0.035 or abs(t - 0.72) < 0.032 else 1.0
        px = hx1 + ux * (t * ln)
        py = hy1 + uy * (t * ln)
        left_pts.append((px + nx * base_w * notch_l, py + ny * base_w * notch_l))
        right_pts.append((px - nx * base_w * notch_r, py - ny * base_w * notch_r))
    leaf_poly = left_pts + list(reversed(right_pts[1:-1]))

    # Rich high-contrast Taiyin Amethyst-to-Moonlit-Cyan veined leaf shader!
    x0, x1, y0, y1, mask = c._rasterize_polygon(leaf_poly)
    yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
    rel_x = xx - hx1
    rel_y = yy - hy1
    along = (rel_x * ux + rel_y * uy) / max(1.0, ln)
    across = (rel_x * nx + rel_y * ny) / max(1.0, 18.5 * s)
    vein_wave = np.sin((along * 15.0 - np.abs(across) * 5.0) * math.pi)
    light = 0.32 + along * 0.24 - across * 0.28 + vein_wave * 0.14
    cols_v = c._sample_ramp_grid("xiantian_violet", light, y0, y1, x0, x1, dither=0.05)
    cols_c = c._sample_ramp_grid("xiantian_cyan", light + 0.06, y0, y1, x0, x1, dither=0.05)
    outer_blend = (np.abs(across) > 0.62) | (along > 0.76)
    cols = np.where(outer_blend[:, :, None], cols_c, cols_v)
    padded = np.pad(mask, 1, mode="constant", constant_values=False)
    interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
    cols[mask & ~interior] = RAMP_ARRAYS["xiantian_violet"][0]
    c._write_masked_region(y0, y1, x0, x1, mask, cols, 255, MAT_JADE)

    # Crisp Luminous Curved Silver-Cyan Leaf Veins radiating from the central jade rib
    for vt in (0.18, 0.32, 0.46, 0.60, 0.74, 0.85):
        vx0 = hx1 + ux * (vt * ln)
        vy0 = hy1 + uy * (vt * ln)
        vw = 15.8 * s * (math.sin(vt * math.pi) ** 0.60) * (1.0 - 0.14 * vt)
        for sgn in (-1, 1):
            vx1 = vx0 + (ux * 0.40 + nx * sgn * 0.90) * vw
            vy1 = vy0 + (uy * 0.40 + ny * sgn * 0.90) * vw
            c.line(int(round(vx0)), int(round(vy0)), int(round(vx1)), int(round(vy1)), sv[4] if sgn < 0 else xc[3], MAT_CRYSTAL)

    # Central Sculpted Silver-Violet Mystic Jade Midrib Spine (银紫玄玉骨)
    c.draw_capsule(hx1, hy1, tip_x - ux * 3 * s, tip_y - uy * 3 * s, 2.3 * s, 0.75 * s, "xiantian_silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True, bias=0.14)

    # 2. Carved Silver-Violet Mystic Jade Handle & Lotus Guard + Flowing Tassel
    c.draw_capsule(hx0, hy0, hx1, hy1, 2.3 * s, 2.5 * s, "xiantian_silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True, bias=0.12)
    for hf in (0.25, 0.55, 0.85):
        jx = hx0 + (hx1 - hx0) * hf
        jy = hy0 + (hy1 - hy0) * hf
        c.fill_shaded_ellipse(jx, jy, 2.9 * s, 2.2 * s, "xiantian_violet", mat=MAT_CRYSTAL, outline=True, light_bias=0.20)
    c.fill_shaded_ellipse(hx1, hy1, 4.6 * s, 3.6 * s, "xiantian_silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True, light_bias=0.18)
    c.px(int(round(hx1)), int(round(hy1)), vp[4], MAT_EMISSIVE)
    c.fill_shaded_ellipse(hx0, hy0, 3.0 * s, 3.0 * s, "xiantian_violet", mat=MAT_CRYSTAL, outline=True, light_bias=0.28)
    c.draw_bezier_ribbon(
        (hx0 + 1 * s, hy0 + 2 * s), (hx0 + 7 * s, hy0 + 4 * s), (hx0 + 13 * s, hy0 + 1 * s), (hx0 + 17 * s, hy0 - 3 * s),
        1.4 * s, 0.7 * s, "xiantian_violet", mat=MAT_FG_DHARMA, outline=True, bias=0.20,
    )

    # 3. Graceful Swirling Violet-Cyan Taiyin Spirit Wind Ribbons sweeping OFF the fan face!
    c.draw_bezier_ribbon(
        (cx - 21 * s, cy - 11 * s), (cx - 12 * s, cy - 23 * s), (cx + 1 * s, cy - 19 * s), (cx - 4 * s, cy - 11 * s),
        1.3 * s, 0.6 * s, "xiantian_cyan", mat=MAT_EMISSIVE, outline=False, bias=0.28, alpha=215,
    )
    c.draw_bezier_ribbon(
        (cx - 4 * s, cy + 20 * s), (cx + 14 * s, cy + 17 * s), (cx + 26 * s, cy + 3 * s), (cx + 22 * s, cy - 11 * s),
        1.5 * s, 0.7 * s, "xiantian_cyan", mat=MAT_EMISSIVE, outline=False, bias=0.26, alpha=215,
    )
    c.draw_bezier_ribbon(
        (cx + 4 * s, cy + 12 * s), (cx + 18 * s, cy + 8 * s), (cx + 25 * s, cy - 4 * s), (cx + 18 * s, cy - 14 * s),
        1.1 * s, 0.6 * s, "xiantian_violet", mat=MAT_FG_DHARMA, outline=False, bias=0.28, alpha=215,
    )
    c.draw_sparkle_stars(
        [
            (int(round(cx - 20 * s)), int(round(cy - 14 * s)), 2),
            (int(round(cx + 22 * s)), int(round(cy - 14 * s)), 2),
            (int(round(cx + 21 * s)), int(round(cy + 10 * s)), 2),
        ],
        xc[4],
        mat=MAT_EMISSIVE,
    )


def build_ba_jiao_fan() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_innate(_draw_ba_jiao_fan_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# 11. luo_shu_hetu (河图洛书 — 悬空双玉简与紫霄黑白点阵星图龟甲)
def _draw_luo_shu_hetu_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    vp = RAMPS["xiantian_violet"]
    sv = RAMPS["xiantian_silver"]

    # Luminous Zixiao divination astrolabe halo behind the ensemble
    c.draw_radial_glow(cx, cy - 2 * s, 27 * s, vp[2], 0.44, mat=MAT_BG_GLOW, rings=5)
    c.draw_bagua_halo(cx, cy - 4 * s, 25 * s, 21.5 * s, "xiantian_silver", mat=MAT_BG_DHARMA, spokes=8, alpha=150)

    c.set_fg(True)

    # 1. Flanking Twin Freely-Floating Outward-Angled Carved Zixiao Jade Slips (悬空双玉简 — NO padlock arch!)
    for side, y_off in ((-1, -11.5), (1, -9.0)):
        sx = cx + side * 19.0 * s
        sy = cy + y_off * s
        ang = side * math.radians(17.0)
        ca, sa = math.cos(ang), math.sin(ang)

        def rot_pt(lx: float, ly: float) -> tuple[float, float]:
            return (sx + (lx * ca - ly * sa) * s, sy + (lx * sa + ly * ca) * s)

        slip_pts = [rot_pt(-4.8, -14.5), rot_pt(4.8, -14.5), rot_pt(4.8, 13.5), rot_pt(-4.8, 13.5)]
        c.fill_shaded_polygon(slip_pts, "xiantian_jade", mat=MAT_CRYSTAL, outline=True, light_dir=(-0.6, -0.7), bias=(0.14 if side < 0 else 0.04), dither=0.05)
        # Silver-violet ornate end-caps along angled slip ends
        c.draw_capsule(*rot_pt(-5.2, -14.2), *rot_pt(5.2, -14.2), 1.4 * s, 1.4 * s, "xiantian_silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True)
        c.draw_capsule(*rot_pt(-5.2, 13.2), *rot_pt(5.2, 13.2), 1.4 * s, 1.4 * s, "xiantian_silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True)
        # Glowing carved Bagua Trigram bars down each tilted jade tablet!
        for gi, gy_o in enumerate((-9.0, -6.0, -3.0, 2.0, 5.0, 8.0)):
            broken = (gi + (0 if side < 0 else 1)) % 2 == 1
            if broken:
                p0, p1 = rot_pt(-3.0, gy_o), rot_pt(-0.7, gy_o)
                p2, p3 = rot_pt(0.7, gy_o), rot_pt(3.0, gy_o)
                c.line(int(round(p0[0])), int(round(p0[1])), int(round(p1[0])), int(round(p1[1])), vp[4], MAT_EMISSIVE)
                c.line(int(round(p2[0])), int(round(p2[1])), int(round(p3[0])), int(round(p3[1])), vp[4], MAT_EMISSIVE)
            else:
                p0, p1 = rot_pt(-3.0, gy_o), rot_pt(3.0, gy_o)
                c.line(int(round(p0[0])), int(round(p0[1])), int(round(p1[0])), int(round(p1[1])), vp[4], MAT_EMISSIVE)

    # 2. Foreground Sculpted Scalloped Zixiao Celestial Tortoise Carapace (紫霄星图龟甲!)
    tcx, tcy = cx, cy + 7.5 * s
    # Characteristic ancient tortoise-shell silhouette (wider lower skirt, neck notch top, tail tip bottom!)
    rim_pts = [
        (tcx - 5.5 * s, tcy - 19.5 * s),
        (tcx, tcy - 18.0 * s),
        (tcx + 5.5 * s, tcy - 19.5 * s),
        (tcx + 14.5 * s, tcy - 13.5 * s),
        (tcx + 19.0 * s, tcy - 3.5 * s),
        (tcx + 18.5 * s, tcy + 8.5 * s),
        (tcx + 12.0 * s, tcy + 17.5 * s),
        (tcx, tcy + 22.0 * s),
        (tcx - 12.0 * s, tcy + 17.5 * s),
        (tcx - 18.5 * s, tcy + 8.5 * s),
        (tcx - 19.0 * s, tcy - 3.5 * s),
        (tcx - 14.5 * s, tcy - 13.5 * s),
    ]
    c.fill_shaded_polygon(rim_pts, "xiantian_silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True, bias=0.04, dither=0.05)

    # Deep domed mystic-amethyst carapace interior
    c.fill_shaded_ellipse(tcx, tcy + 0.5 * s, 14.8 * s, 16.5 * s, "xiantian_violet", mat=MAT_JADE, outline=True, light_bias=-0.24, dither=0.05)

    # Hexagonal tortoise scute ribs across the carapace dome
    scute_ring = [
        (tcx, tcy - 9.5 * s), (tcx + 8.2 * s, tcy - 4.5 * s), (tcx + 8.2 * s, tcy + 5.0 * s),
        (tcx, tcy + 10.0 * s), (tcx - 8.2 * s, tcy + 5.0 * s), (tcx - 8.2 * s, tcy - 4.5 * s),
    ]
    for i in range(6):
        p0, p1 = scute_ring[i], scute_ring[(i + 1) % 6]
        c.line(int(round(p0[0])), int(round(p0[1])), int(round(p1[0])), int(round(p1[1])), vp[2], MAT_CRYSTAL)
        ox = tcx + (p0[0] - tcx) * 1.60
        oy = tcy + (p0[1] - tcy) * 1.60
        c.line(int(round(p0[0])), int(round(p0[1])), int(round(ox)), int(round(oy)), vp[1], MAT_SILVER)

    # 3. BOLD ULTRA-CRISP Black & White Dot-Matrix Star Chart (河图洛书黑白点阵星图!)
    c.line(int(round(tcx - 7.0 * s)), int(round(tcy + 0.5 * s)), int(round(tcx + 7.0 * s)), int(round(tcy + 0.5 * s)), sv[3], MAT_CRYSTAL)
    c.line(int(round(tcx)), int(round(tcy - 11.5 * s)), int(round(tcx)), int(round(tcy + 12.0 * s)), sv[3], MAT_CRYSTAL)

    def draw_dot(dx_o: float, dy_o: float, is_yang_white: bool) -> None:
        px, py = int(round(tcx + dx_o * s)), int(round(tcy + 0.5 * s + dy_o * s))
        if is_yang_white:
            # Bold 2x2 luminous pure-white Yang star dot!
            c.px(px, py, (255, 255, 255), MAT_EMISSIVE)
            c.px(px + 1, py, (255, 255, 255), MAT_EMISSIVE)
            c.px(px, py + 1, vp[4], MAT_EMISSIVE)
            c.px(px + 1, py + 1, vp[3], MAT_CRYSTAL)
        else:
            # Bold 2x2 deep obsidian-black Yin dot with glowing lavender halo outline!
            for oy_b in (-1, 0, 1, 2):
                for ox_b in (-1, 0, 1, 2):
                    if 0 <= ox_b <= 1 and 0 <= oy_b <= 1:
                        c.px(px + ox_b, py + oy_b, (10, 4, 20), MAT_CLOTH)
                    elif abs(ox_b - 0.5) + abs(oy_b - 0.5) < 2.2:
                        c.px(px + ox_b, py + oy_b, vp[3], MAT_CRYSTAL)

    # Central 5-dot White Yang Cross (中宫五白点)
    for dx_w, dy_w in ((0, 0), (-3.8, 0), (3.8, 0), (0, -4.0), (0, 4.0)):
        draw_dot(dx_w, dy_w, True)
    # Top (9 Yang white arc) & Bottom (1 Yang white dot)
    for dx_w, dy_w in ((-4.2, -11.5), (0, -12.8), (4.2, -11.5)):
        draw_dot(dx_w, dy_w, True)
    draw_dot(0, 12.2, True)
    # Left & Right Bold Black Yin dot clusters (清晰可辨的黑点阵!)
    for dx_b, dy_b in ((-9.2, -3.5), (-9.8, 1.5), (-7.0, 8.5), (9.2, -3.5), (9.8, 1.5), (7.0, 8.5)):
        draw_dot(dx_b, dy_b, False)

    c.draw_sparkle_stars(
        [
            (int(round(cx)), int(round(cy - 24 * s)), 2),
            (int(round(cx - 25 * s)), int(round(cy - 24 * s)), 2),
            (int(round(cx + 25 * s)), int(round(cy - 22 * s)), 2),
        ],
        vp[4],
        mat=MAT_EMISSIVE,
    )


def build_luo_shu_hetu() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_innate(_draw_luo_shu_hetu_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# 12. ren_shen_branch (人参果灵枝 — 紫霄灵气滋养的苍玉仙枝，垂挂晶莹剔透人形仙果)
def _draw_ginseng_baby_fruit(c: PixelCanvas, fx: float, fy: float, fs: float) -> None:
    """Draws a translucent crystalline baby-shaped immortal Ginseng Fruit (晶莹剔透人形仙果)!"""
    fr = RAMPS["xiantian_fruit"]
    vp = RAMPS["xiantian_violet"]
    xj = RAMPS["xiantian_jade"]

    # Luminous aura halo around the immortal fruit
    c.draw_radial_glow(fx, fy + 2 * fs, 13 * fs, vp[3], 0.46, mat=MAT_BG_GLOW, rings=4)

    # Stem & tiny 3-leaf jade calyx cap atop head
    c.draw_capsule(fx, fy - 12.0 * fs, fx, fy - 7.5 * fs, 0.9 * fs, 0.8 * fs, "xiantian_jade", mat=MAT_JADE, outline=False)
    for ang_c in (-math.pi * 0.82, -math.pi * 0.18, -math.pi * 0.50):
        _draw_lotus_petal(c, fx, fy - 7.2 * fs, 4.2 * fs, 1.5 * fs, ang_c, "xiantian_jade", MAT_JADE, bias=0.18)

    # Tiny tucked lower baby-legs (curled peacefully underneath!)
    c.fill_shaded_ellipse(fx - 2.6 * fs, fy + 10.0 * fs, 2.5 * fs, 3.0 * fs, "xiantian_fruit", mat=MAT_CRYSTAL, outline=True, light_bias=0.14, dither=0.04)
    c.fill_shaded_ellipse(fx + 2.6 * fs, fy + 10.0 * fs, 2.5 * fs, 3.0 * fs, "xiantian_fruit", mat=MAT_CRYSTAL, outline=True, light_bias=0.04, dither=0.04)

    # Plump pearlescent crystalline baby-fruit torso
    c.fill_shaded_ellipse(fx, fy + 3.5 * fs, 6.2 * fs, 6.8 * fs, "xiantian_fruit", mat=MAT_CRYSTAL, outline=True, light_bias=0.22, dither=0.04)

    # Tiny cute tucked baby-arms hugging the translucent belly
    c.draw_capsule(fx - 5.4 * fs, fy + 0.8 * fs, fx - 2.2 * fs, fy + 4.4 * fs, 1.7 * fs, 1.5 * fs, "xiantian_fruit", mat=MAT_CRYSTAL, outline=True, bias=0.24, dither=0.0)
    c.draw_capsule(fx + 5.4 * fs, fy + 0.8 * fs, fx + 2.2 * fs, fy + 4.4 * fs, 1.7 * fs, 1.5 * fs, "xiantian_fruit", mat=MAT_CRYSTAL, outline=True, bias=0.12, dither=0.0)

    # Translucent glowing rounded baby head
    c.fill_shaded_ellipse(fx, fy - 3.8 * fs, 5.2 * fs, 4.8 * fs, "xiantian_fruit", mat=MAT_CRYSTAL, outline=True, light_bias=0.28, dither=0.04)

    # Peaceful tiny sleeping eyes & soft rosy-violet crystal catchlights!
    c.px(int(round(fx - 1.9 * fs)), int(round(fy - 3.6 * fs)), fr[0], MAT_CRYSTAL)
    c.px(int(round(fx + 1.9 * fs)), int(round(fy - 3.6 * fs)), fr[0], MAT_CRYSTAL)
    # Razor-sharp pearlescent crystal highlights on brow & plump belly
    c.px(int(round(fx - 2.2 * fs)), int(round(fy - 6.0 * fs)), (255, 255, 255), MAT_EMISSIVE)
    c.px(int(round(fx - 1.2 * fs)), int(round(fy - 6.0 * fs)), fr[4], MAT_EMISSIVE)
    c.px(int(round(fx - 2.5 * fs)), int(round(fy + 1.5 * fs)), (255, 255, 255), MAT_EMISSIVE)
    c.px(int(round(fx + 2.5 * fs)), int(round(fy + 6.0 * fs)), vp[4], MAT_CRYSTAL)
    # Tiny jade glow dot on calyx
    c.px(int(round(fx)), int(round(fy - 8.2 * fs)), xj[4], MAT_EMISSIVE)


def _draw_ren_shen_branch_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    vp = RAMPS["xiantian_violet"]
    xj = RAMPS["xiantian_jade"]

    c.set_fg(True)

    # 1. Swirling Zixiao Spirit Aura nourishing the immortal branch
    c.draw_bezier_ribbon(
        (cx - 25 * s, cy + 16 * s), (cx - 26 * s, cy - 12 * s), (cx + 10 * s, cy - 28 * s), (cx + 25 * s, cy - 14 * s),
        1.5 * s, 0.7 * s, "xiantian_violet", mat=MAT_FG_DHARMA, outline=False, bias=0.26, alpha=205,
    )

    # 2. Rear Immortal Jade Leaves along the arched bough (luminous jade-cyan contrast against darker wood!)
    rear_leaves = [
        (cx - 18 * s, cy - 14 * s, 11 * s, 3.6 * s, -math.pi * 0.78, 0.14, -0.15),
        (cx - 10 * s, cy - 18 * s, 12 * s, 3.8 * s, -math.pi * 0.62, 0.22, -0.10),
        (cx + 2 * s, cy - 19 * s, 12 * s, 3.8 * s, -math.pi * 0.42, 0.24, 0.10),
        (cx + 13 * s, cy - 16 * s, 12 * s, 3.7 * s, -math.pi * 0.25, 0.18, 0.15),
        (cx + 18 * s, cy - 12 * s, 10 * s, 3.3 * s, math.pi * 0.12, 0.12, 0.14),
        (cx - 20 * s, cy - 8 * s, 10 * s, 3.3 * s, math.pi * 0.84, 0.10, -0.16),
    ]
    for bx, by, blen, bw, bang, bb, bcurl in rear_leaves:
        _draw_lotus_petal(c, bx, by, blen, bw, bang, "silk_cyan", MAT_JADE, bias=bb, curl=bcurl, vein_col=vp[4], tip_glow=vp[4])

    # 3. Gnarled Sculpted Deep Amethyst-Jade Immortal Branch (苍玉仙枝 — crisp value contrast vs bright leaves!)
    c.draw_bezier_ribbon(
        (cx - 26 * s, cy - 11 * s),
        (cx - 12 * s, cy - 23 * s),
        (cx + 8 * s, cy - 22 * s),
        (cx + 24 * s, cy - 10 * s),
        3.5 * s, 1.4 * s, "xiantian_violet", mat=MAT_WEAPON_JADE, outline=True, metallic=True, bias=-0.16, dither=0.05,
    )
    c.draw_bezier_ribbon(
        (cx - 19 * s, cy - 14 * s),
        (cx - 21 * s, cy - 7 * s),
        (cx - 17 * s, cy - 2 * s),
        (cx - 12 * s, cy - 1 * s),
        2.0 * s, 1.0 * s, "xiantian_violet", mat=MAT_JADE, outline=True, bias=-0.18, dither=0.04,
    )
    # Crisp hanging fruit stems linking bough cleanly down to both baby fruits!
    c.draw_capsule(cx + 6.5 * s, cy - 18.0 * s, cx + 6.5 * s, cy - 5.0 * s, 1.1 * s, 0.9 * s, "xiantian_jade", mat=MAT_JADE, outline=True)
    c.draw_capsule(cx - 12.0 * s, cy - 1.5 * s, cx - 12.0 * s, cy + 4.5 * s, 0.9 * s, 0.8 * s, "xiantian_jade", mat=MAT_JADE, outline=True)
    for kx, ky in ((-14, -18), (-2, -19), (10, -17)):
        c.px(int(round(cx + kx * s)), int(round(cy + ky * s)), xj[4], MAT_CRYSTAL)

    # 4. Hanging Translucent Baby-Shaped Ginseng Fruits (垂挂晶莹剔透人形仙果!)
    _draw_ginseng_baby_fruit(c, cx - 12.0 * s, cy + 13.0 * s, 0.88 * s)
    _draw_ginseng_baby_fruit(c, cx + 6.5 * s, cy + 8.0 * s, 1.32 * s)

    # 5. Front Crisp Accent Leaves & Zixiao Stardust Motes
    front_leaves = [
        (cx - 3 * s, cy - 18 * s, 10 * s, 3.0 * s, math.pi * 0.72, 0.24, -0.14),
        (cx + 15 * s, cy - 13 * s, 10 * s, 3.0 * s, math.pi * 0.32, 0.22, 0.14),
    ]
    for bx, by, blen, bw, bang, bb, bcurl in front_leaves:
        _draw_lotus_petal(c, bx, by, blen, bw, bang, "silk_cyan", MAT_WEAPON_JADE, bias=bb, curl=bcurl, vein_col=vp[4], tip_glow=vp[4])

    c.draw_sparkle_stars(
        [
            (int(round(cx + 18 * s)), int(round(cy + 14 * s)), 2),
            (int(round(cx - 21 * s)), int(round(cy + 6 * s)), 2),
            (int(round(cx + 2 * s)), int(round(cy - 28 * s)), 2),
        ],
        vp[4],
        mat=MAT_EMISSIVE,
    )


def build_ren_shen_branch() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_innate(_draw_ren_shen_branch_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# ==============================================================================
# ROW 3: 先天至宝 (SUPREME — 朱漆曜金) — 6 PIECES
# ==============================================================================

# 13. shi_shen_spear (弑神枪 — 朱漆暗金杀气凝结的长枪，赤金血纹枪刃锋芒毕露)
def _draw_shi_shen_spear_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    zl = RAMPS["zhibao_lacquer"]
    zg = RAMPS["zhibao_gold"]
    fl = RAMPS["flame"]

    # Menacing dark-crimson & gold killing-aura glow behind the spearhead
    c.draw_radial_glow(cx + 10 * s, cy - 13 * s, 24 * s, zl[3], 0.45, mat=MAT_BG_GLOW, rings=5)

    c.set_fg(True)

    # Long lethal diagonal war-spear axis from bottom-left (-24, +30) to razor top-right point (+24, -30)
    bx, by = cx - 23.5 * s, cy + 29.5 * s
    col_x, col_y = cx - 3.5 * s, cy + 4.5 * s
    tx, ty = cx + 24.0 * s, cy - 30.0 * s
    dx, dy = tx - bx, ty - by
    ln = max(1.0, math.hypot(dx, dy))
    ux, uy = dx / ln, dy / ln
    nx, ny = -uy, ux

    # 1. Sleek Wind-Swept Crimson War-Tassel (朱漆红缨) streaming dramatically BACKWARD along the shaft!
    tassel_curves = [
        ((col_x, col_y), (col_x - 10 * s, col_y + 1 * s), (col_x - 17 * s, col_y + 7 * s), (col_x - 21 * s, col_y + 14 * s), 2.6, 0.6, "zhibao_lacquer", 0.16),
        ((col_x, col_y), (col_x - 6 * s, col_y - 3 * s), (col_x - 15 * s, col_y + 1 * s), (col_x - 20 * s, col_y + 7 * s), 2.1, 0.5, "crimson", 0.22),
        ((col_x, col_y), (col_x + 2 * s, col_y + 9 * s), (col_x - 4 * s, col_y + 17 * s), (col_x - 11 * s, col_y + 22 * s), 2.3, 0.6, "zhibao_lacquer", 0.08),
    ]
    for p0, p1, p2, p3, w0, w1, rmp, b_t in tassel_curves:
        c.draw_bezier_ribbon(p0, p1, p2, p3, w0 * s, w1 * s, rmp, mat=MAT_WEAPON_FIRE, outline=True, bias=b_t, dither=0.05)

    # 2. Dark Vermilion-Lacquer & Imperial-Gold Spiraled War-Shaft (朱漆暗金长枪杆)
    c.draw_capsule(bx, by, col_x, col_y, 2.2 * s, 2.4 * s, "zhibao_lacquer", mat=MAT_GOLD, outline=True, metallic=True, bias=-0.10, dither=0.04)
    for frac in (0.16, 0.34, 0.52, 0.70, 0.86):
        rx = bx + (col_x - bx) * frac
        ry = by + (col_y - by) * frac
        c.draw_capsule(rx - nx * 2.3 * s, ry - ny * 2.3 * s, rx + nx * 2.3 * s, ry + ny * 2.3 * s, 0.95 * s, 0.95 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=False, metallic=True)
    # Sharp spiked imperial-gold butt-cap
    c.fill_shaded_polygon(
        [
            (bx + nx * 2.5 * s, by + ny * 2.5 * s),
            (bx - nx * 2.5 * s, by - ny * 2.5 * s),
            (bx - ux * 6.5 * s, by - uy * 6.5 * s),
        ],
        "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.14,
    )

    # 3. Sleek Razor-Lethal Double-Winged God-Slaying Spearhead (赤金血纹枪刃 — 45% spearhead length!)
    for sgn in (-1, 1):
        barb = [
            (col_x + ux * 2.5 * s, col_y + uy * 2.5 * s),
            (col_x + ux * 11.5 * s + nx * sgn * 4.5 * s, col_y + uy * 11.5 * s + ny * sgn * 4.5 * s),
            (col_x + ux * 5.0 * s + nx * sgn * 10.5 * s, col_y + uy * 5.0 * s + ny * sgn * 10.5 * s),
            (col_x - ux * 1.5 * s + nx * sgn * 7.5 * s, col_y - uy * 1.5 * s + ny * sgn * 7.5 * s),
            (col_x + ux * 1.0 * s + nx * sgn * 3.5 * s, col_y + uy * 1.0 * s + ny * sgn * 3.5 * s),
        ]
        c.fill_shaded_polygon(barb, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=(0.24 if sgn < 0 else 0.08), dither=0.04)

    bl_len = math.hypot(tx - col_x, ty - col_y)
    mid_bx = col_x + ux * (bl_len * 0.30)
    mid_by = col_y + uy * (bl_len * 0.30)
    bw = 5.6 * s
    left_face = [
        (col_x + ux * 2 * s, col_y + uy * 2 * s),
        (mid_bx + nx * bw, mid_by + ny * bw),
        (tx, ty),
    ]
    right_face = [
        (col_x + ux * 2 * s, col_y + uy * 2 * s),
        (tx, ty),
        (mid_bx - nx * bw, mid_by - ny * bw),
    ]
    c.fill_shaded_polygon(left_face, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.24, dither=0.04)
    c.fill_shaded_polygon(right_face, "zhibao_lacquer", mat=MAT_GOLD, outline=True, metallic=True, bias=0.06, dither=0.04)

    # Deep dark blood-lacquer inner fuller channel inlaid with glowing Crimson-Gold Blood-Vein Runes (赤金血纹!)
    inner_poly = [
        (col_x + ux * 4 * s, col_y + uy * 4 * s),
        (mid_bx + nx * 2.3 * s, mid_by + ny * 2.3 * s),
        (col_x + ux * (bl_len * 0.86), col_y + uy * (bl_len * 0.86)),
        (mid_bx - nx * 2.3 * s, mid_by - ny * 2.3 * s),
    ]
    c.fill_shaded_polygon(inner_poly, "zhibao_lacquer", mat=MAT_WEAPON_FIRE, outline=False, bias=-0.26, dither=0.0)
    for i in range(2, 34):
        t = i / 34.0
        px = col_x + ux * (bl_len * t)
        py = col_y + uy * (bl_len * t)
        wob = math.sin(t * math.pi * 7.0) * 1.1 * s if t < 0.78 else 0.0
        c.px(int(round(px + nx * wob)), int(round(py + ny * wob)), fl[3] if i % 2 == 0 else fl[2], MAT_EMISSIVE)
        c.px(int(round(px)), int(round(py)), zg[4] if t > 0.65 else fl[3], MAT_WEAPON_EDGE)

    # Razor-honed outer imperial-gold cutting edges (#FFF3B0 -> pure white needle tip!)
    c.line(int(round(mid_bx + nx * bw)), int(round(mid_by + ny * bw)), int(round(tx)), int(round(ty)), zg[4], MAT_WEAPON_EDGE)
    c.line(int(round(mid_bx - nx * bw)), int(round(mid_by - ny * bw)), int(round(tx)), int(round(ty)), zg[3], MAT_WEAPON_EDGE)
    c.px(int(round(tx)), int(round(ty)), (255, 255, 248), MAT_EMISSIVE)

    # Ornate Imperial-Gold Dragon-Throat Spear Collar Boss (吞口)
    c.fill_shaded_ellipse(col_x, col_y, 4.3 * s, 4.3 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.22)
    c.fill_shaded_ellipse(col_x, col_y, 1.9 * s, 1.9 * s, "flame", mat=MAT_EMISSIVE, outline=False, light_bias=0.35)

    # Razor spearhead gleam & subtle killing sparks (zero crossing arcs muddying the tip!)
    c.draw_sparkle_stars(
        [
            (int(round(tx)), int(round(ty)), 3),
            (int(round(cx + 15 * s)), int(round(cy - 6 * s)), 2),
            (int(round(cx + 3 * s)), int(round(cy - 18 * s)), 1),
        ],
        zg[4],
        mat=MAT_EMISSIVE,
    )


def build_shi_shen_spear() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_supreme(_draw_shi_shen_spear_object, card_cx=48, card_cy=57, card_s=1.06, icon_cx=32, icon_cy=33, icon_s=0.84)


# 14. qian_kun_ding (乾坤鼎 — 三足两耳厚重曜金朱漆古鼎，鼎口溢散金焰丹气)
def _draw_qian_kun_ding_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    zg = RAMPS["zhibao_gold"]
    fl = RAMPS["flame"]

    # Radiant imperial golden flame halo rising behind the cauldron mouth
    c.draw_radial_glow(cx, cy - 12 * s, 26 * s, zg[3], 0.50, mat=MAT_BG_GLOW, rings=5)

    if s >= 0.9:
        c.fill_shaded_ellipse(cx, cy + 30 * s, 24 * s, 5.5 * s, "zhibao_lacquer", mat=MAT_SKY, outline=False, light_bias=-0.46, alpha=165, dither=0.06)

    c.set_fg(True)

    # 1. Two Towering Proud Pierced Rectangular-Arch Imperial-Gold Ding Ears (高耸厚重两耳!)
    for side in (-1, 1):
        ex = cx + side * 18.2 * s
        c.draw_capsule(ex - side * 3.0 * s, cy - 2.0 * s, ex - side * 3.6 * s, cy - 19.5 * s, 2.2 * s, 2.0 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True, bias=(0.14 if side < 0 else -0.04))
        c.draw_capsule(ex + side * 3.0 * s, cy - 2.0 * s, ex + side * 3.6 * s, cy - 19.5 * s, 2.2 * s, 2.0 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True, bias=(0.14 if side < 0 else -0.04))
        c.draw_capsule(ex - side * 3.6 * s, cy - 19.5 * s, ex + side * 3.6 * s, cy - 19.5 * s, 2.3 * s, 2.3 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.22)
        c.fill_shaded_polygon(
            [
                (ex - 1.6 * s, cy - 5.5 * s), (ex + 1.6 * s, cy - 5.5 * s),
                (ex + 1.8 * s, cy - 17.0 * s), (ex - 1.8 * s, cy - 17.0 * s),
            ],
            "zhibao_lacquer", mat=MAT_CLOTH, outline=False, bias=-0.40,
        )

    # 2. Organic Billowing Golden Flame & Swirling Elixir-Qi Plumes (鼎口溢散金焰丹气 — ZERO stiff petals!)
    # Swirling S-curved flame ribbons rising organically from molten mouth!
    c.draw_bezier_ribbon(
        (cx - 10 * s, cy - 3 * s), (cx - 14 * s, cy - 13 * s), (cx - 4 * s, cy - 20 * s), (cx - 8 * s, cy - 28 * s),
        4.2 * s, 0.8 * s, "flame", mat=MAT_EMISSIVE, outline=True, bias=0.12, dither=0.05,
    )
    c.draw_bezier_ribbon(
        (cx + 10 * s, cy - 3 * s), (cx + 13 * s, cy - 12 * s), (cx + 4 * s, cy - 19 * s), (cx + 9 * s, cy - 27 * s),
        4.0 * s, 0.8 * s, "flame", mat=MAT_EMISSIVE, outline=True, bias=0.06, dither=0.05,
    )
    c.draw_bezier_ribbon(
        (cx - 2 * s, cy - 3 * s), (cx - 8 * s, cy - 14 * s), (cx + 7 * s, cy - 21 * s), (cx + 1 * s, cy - 31 * s),
        5.5 * s, 1.0 * s, "flame", mat=MAT_EMISSIVE, outline=True, bias=0.24, dither=0.05,
    )
    # Billowing auspicious golden elixir-qi cloud wisps curling around the rising flame!
    c.draw_cloud_scroll(cx - 9.5 * s, cy - 12.5 * s, 1.25 * s, "zhibao_gold", MAT_EMISSIVE, flip_x=1)
    c.draw_cloud_scroll(cx + 9.5 * s, cy - 11.5 * s, 1.25 * s, "zhibao_gold", MAT_EMISSIVE, flip_x=-1)
    # Radiant Golden Elixir Core (悬空金丹) coalescing inside the cauldron qi!
    c.draw_radial_glow(cx, cy - 16.5 * s, 11 * s, MERIT_GOLD, 0.62, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(cx, cy - 16.5 * s, 4.4 * s, 4.4 * s, "zhibao_gold", mat=MAT_EMISSIVE, outline=True, light_bias=0.38)
    c.px(int(round(cx - 1.2 * s)), int(round(cy - 17.8 * s)), (255, 255, 248), MAT_EMISSIVE)

    # 3. Three Heavy Curved Sculpted Beast-Claw Tripod Legs (三足!)
    for side in (-1, 1):
        c.draw_bezier_ribbon(
            (cx + side * 14.5 * s, cy + 16.5 * s),
            (cx + side * 19.0 * s, cy + 21.5 * s),
            (cx + side * 19.0 * s, cy + 26.0 * s),
            (cx + side * 16.5 * s, cy + 29.0 * s),
            3.5 * s, 2.4 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True, bias=(0.14 if side < 0 else -0.08),
        )
        c.fill_shaded_ellipse(cx + side * 16.5 * s, cy + 29.2 * s, 3.6 * s, 2.0 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_bezier_ribbon(
        (cx, cy + 18.5 * s),
        (cx - 0.5 * s, cy + 23.0 * s),
        (cx + 0.5 * s, cy + 27.5 * s),
        (cx, cy + 31.0 * s),
        3.9 * s, 2.7 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.20,
    )
    c.fill_shaded_ellipse(cx, cy + 31.2 * s, 4.0 * s, 2.2 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.22)

    # 4. Monumental Heavy Vermilion-Lacquer & Imperial-Gold Cauldron Belly (厚重朱漆曜金鼎腹)
    c.fill_shaded_ellipse(cx, cy + 9.0 * s, 22.0 * s, 14.2 * s, "zhibao_lacquer", mat=MAT_GOLD, outline=True, light_bias=0.06, dither=0.05)
    c.fill_shaded_polygon(
        [(cx - 21.5 * s, cy - 2.5 * s), (cx + 21.5 * s, cy - 2.5 * s), (cx + 21.8 * s, cy + 9.5 * s), (cx - 21.8 * s, cy + 9.5 * s)],
        "zhibao_lacquer", mat=MAT_GOLD, outline=True, bias=0.02, dither=0.05,
    )
    for by_off, hw_b in ((2.5, 21.8), (11.0, 21.0)):
        c.draw_bezier_ribbon(
            (cx - hw_b * s, cy + by_off * s),
            (cx - hw_b * 0.4 * s, cy + (by_off + 2.8) * s),
            (cx + hw_b * 0.4 * s, cy + (by_off + 2.8) * s),
            (cx + hw_b * s, cy + by_off * s),
            1.6 * s, 1.6 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.18,
        )
    c.draw_taotie_band(int(round(cx - 17 * s)), int(round(cy + 4.5 * s)), int(round(34 * s)), max(4, int(round(5.5 * s))), ramp_name="zhibao_gold", mat=MAT_WEAPON_GOLD)
    for rx_rib in (-12.5, 0.0, 12.5):
        c.draw_capsule(
            cx + rx_rib * s, cy - 0.5 * s, cx + rx_rib * 0.85 * s, cy + 17.5 * s,
            1.45 * s, 1.25 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=(0.24 if rx_rib <= 0 else 0.04),
        )
    c.px(int(round(cx - 5.5 * s)), int(round(cy + 7.2 * s)), zg[4], MAT_EMISSIVE)
    c.px(int(round(cx + 5.5 * s)), int(round(cy + 7.2 * s)), zg[4], MAT_EMISSIVE)

    # 5. Thickened Beveled Imperial-Gold Rim Lip & Glowing Molten Cauldron Interior
    c.fill_shaded_ellipse(cx, cy - 2.5 * s, 23.2 * s, 5.4 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.22, dither=0.04)
    c.fill_shaded_ellipse(cx, cy - 2.8 * s, 18.8 * s, 3.4 * s, "flame", mat=MAT_EMISSIVE, outline=False, light_bias=0.32, dither=0.04)
    c.px(int(round(cx)), int(round(cy - 3.0 * s)), (255, 255, 240), MAT_EMISSIVE)

    c.draw_sparkle_stars(
        [
            (int(round(cx - 12 * s)), int(round(cy - 25 * s)), 2),
            (int(round(cx + 12 * s)), int(round(cy - 25 * s)), 2),
            (int(round(cx)), int(round(cy - 31 * s)), 2),
        ],
        fl[4],
        mat=MAT_EMISSIVE,
    )


def build_qian_kun_ding() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_supreme(_draw_qian_kun_ding_object, card_cx=48, card_cy=58, card_s=1.05, icon_cx=32, icon_cy=33, icon_s=0.84)


# 15. zhuxian_sword_map (诛仙剑图 — 展开的朱漆鎏金古阵卷轴，四道赤青紫金迷你剑芒悬浮其上)
def _draw_zhuxian_sword_map_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    zg = RAMPS["zhibao_gold"]

    # Radiant imperial sword-array aura above the open ancient scroll
    c.draw_radial_glow(cx, cy - 8 * s, 27 * s, zg[2], 0.44, mat=MAT_BG_GLOW, rings=5)

    c.set_fg(True)

    # 1. Wide Perspective Unrolled Ancient Vermilion-Lacquer & Gilded Scroll (展开的古阵卷轴 — unmistakable scroll!)
    sy_top = cy + 6.0 * s
    sy_bot = cy + 26.5 * s
    sw = 24.0 * s
    # Foreshortened floating open scroll body (wider at front bottom, softly curved!)
    scroll_outer = [
        (cx - sw + 3.5 * s, sy_top),
        (cx + sw - 3.5 * s, sy_top),
        (cx + sw, sy_bot),
        (cx - sw, sy_bot),
    ]
    c.fill_shaded_polygon(scroll_outer, "zhibao_lacquer", mat=MAT_CLOTH, outline=True, bias=0.06, dither=0.05)
    c.draw_capsule(cx - sw + 3.0 * s, sy_top + 1.0 * s, cx + sw - 3.0 * s, sy_top + 1.0 * s, 1.4 * s, 1.4 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_capsule(cx - sw, sy_bot - 1.0 * s, cx + sw, sy_bot - 1.0 * s, 1.5 * s, 1.5 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True)

    # Inner dark crimson-parchment ancient formation diagram canvas
    inner_map = [
        (cx - sw + 6.0 * s, sy_top + 3.2 * s),
        (cx + sw - 6.0 * s, sy_top + 3.2 * s),
        (cx + sw - 3.5 * s, sy_bot - 3.2 * s),
        (cx - sw + 3.5 * s, sy_bot - 3.2 * s),
    ]
    c.fill_shaded_polygon(inner_map, "zhibao_lacquer", mat=MAT_CLOTH, outline=True, bias=-0.24, dither=0.04)

    # Glowing Golden Zhuxian Four-Gate Killing Array Diagram on the open scroll canvas!
    mcx, mcy = cx, (sy_top + sy_bot) * 0.5
    c.draw_bagua_halo(mcx, mcy, 12.8 * s, 9.6 * s, "zhibao_gold", mat=MAT_EMISSIVE, spokes=8, alpha=235, squash_y=0.46)
    for gx_o, gy_o, gcol in (
        (-13.5, -2.5, RAMPS["flame"][3]),
        (-6.0, 3.2, RAMPS["silk_cyan"][3]),
        (6.0, 3.2, RAMPS["xiantian_violet"][3]),
        (13.5, -2.5, zg[4]),
    ):
        c.line(int(round(mcx)), int(round(mcy)), int(round(mcx + gx_o * s)), int(round(mcy + gy_o * s)), zg[3], MAT_GOLD)
        c.px(int(round(mcx + gx_o * s)), int(round(mcy + gy_o * s)), gcol, MAT_EMISSIVE)

    # Chunky Rolled Scroll Ends (左右卷轴筒身 — angled slightly to match foreshortened scroll perspective!)
    for side in (-1, 1):
        rx_top = cx + side * (sw - 2.5 * s)
        rx_bot = cx + side * (sw + 1.0 * s)
        c.draw_capsule(rx_top, sy_top - 1.2 * s, rx_bot, sy_bot + 1.2 * s, 3.1 * s, 3.2 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=(0.18 if side < 0 else -0.02))
        c.draw_capsule(rx_top + side * 0.4 * s, sy_top + 2.0 * s, rx_bot - side * 0.2 * s, sy_bot - 2.0 * s, 2.3 * s, 2.3 * s, "zhibao_lacquer", mat=MAT_GOLD, outline=False, bias=0.10)
        c.fill_shaded_ellipse(rx_top, sy_top - 3.2 * s, 2.3 * s, 2.0 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.26)
        c.fill_shaded_ellipse(rx_bot, sy_bot + 3.2 * s, 2.3 * s, 2.0 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.14)

    # 2. Four Freely Hovering Fanned Elemental Flying Swords (四道赤青紫金迷你剑芒悬浮其上 — NO top frame!)
    # Dynamic majestic V-fan hovering freely in mid-air above the open scroll!
    swords_spec = [
        # 1. 诛仙剑 (Crimson Red / 赤) — angled outward left
        (-15.5, 0.5, 22.5, -math.pi * 0.64, "flame", RAMPS["flame"][3]),
        # 2. 戮仙剑 (Cyan Jade / 青) — hovering higher inner-left
        (-5.5, -5.0, 25.0, -math.pi * 0.54, "silk_cyan", RAMPS["silk_cyan"][3]),
        # 3. 陷仙剑 (Amethyst Violet / 紫) — hovering higher inner-right
        (5.5, -5.0, 25.0, -math.pi * 0.46, "xiantian_violet", RAMPS["xiantian_violet"][3]),
        # 4. 绝仙剑 (Imperial Gold / 金) — angled outward right
        (15.5, 0.5, 22.5, -math.pi * 0.36, "zhibao_gold", zg[4]),
    ]
    # Subtle rising golden spark-motes drifting up from scroll to the 4 floating swords (no stiff vertical rack strings!)
    for sx_o, sy_o, _slen, _sang, _srmp, sglow in swords_spec:
        c.px(int(round(cx + sx_o * 0.85 * s)), int(round(cy + (sy_o + 4.5) * s)), sglow, MAT_EMISSIVE)
        c.px(int(round(cx + sx_o * 0.78 * s)), int(round(cy + (sy_o + 8.0) * s)), zg[4], MAT_EMISSIVE)
    for sx_o, sy_o, slen, sang, srmp, sglow in swords_spec:
        _draw_mini_flying_sword(c, cx + sx_o * s, cy + sy_o * s, slen * s, sang, srmp, sglow, s=s)

    c.draw_sparkle_stars(
        [
            (int(round(cx)), int(round(cy - 30 * s)), 2),
            (int(round(cx - 24 * s)), int(round(cy - 18 * s)), 2),
            (int(round(cx + 24 * s)), int(round(cy - 18 * s)), 2),
        ],
        zg[4],
        mat=MAT_EMISSIVE,
    )


def build_zhuxian_sword_map() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_supreme(_draw_zhuxian_sword_map_object, card_cx=48, card_cy=58, card_s=1.05, icon_cx=32, icon_cy=33, icon_s=0.84)


# 16. pangu_banner (盘古幡 — 威严朱漆曜金古幡，幡面绣混沌玄纹、垂挂曜金流苏)
def _draw_pangu_banner_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    zl = RAMPS["zhibao_lacquer"]
    zg = RAMPS["zhibao_gold"]

    # Radiant golden primordial sword-qi backdrop glow
    c.draw_radial_glow(cx, cy - 3 * s, 27 * s, zg[3], 0.44, mat=MAT_BG_GLOW, rings=5)

    c.set_fg(True)

    # Flanking sharp curving Chaos Sword-Qi wisps radiating off the sacred banner (sleek & non-bracketing!)
    c.draw_bezier_ribbon(
        (cx - 24 * s, cy + 13 * s), (cx - 26 * s, cy + 1 * s), (cx - 22 * s, cy - 11 * s), (cx - 17 * s, cy - 19 * s),
        1.1 * s, 0.45 * s, "zhibao_gold", mat=MAT_EMISSIVE, outline=False, bias=0.28, alpha=175,
    )
    c.draw_bezier_ribbon(
        (cx + 24 * s, cy + 13 * s), (cx + 26 * s, cy + 1 * s), (cx + 22 * s, cy - 11 * s), (cx + 17 * s, cy - 19 * s),
        1.1 * s, 0.45 * s, "zhibao_gold", mat=MAT_EMISSIVE, outline=False, bias=0.24, alpha=175,
    )

    # 1. Three Dramatic Pointed Ceremonial Streamer Tails & Imperial-Gold Tassels (幡脚 & 垂挂曜金流苏!)
    tail_specs = [(-8.5, 11.5, 27.5, -1.5), (0.0, 13.0, 30.5, 0.5), (8.5, 11.5, 27.5, 2.5)]
    for tx_o, ty_top, ty_bot, sway in tail_specs:
        # Vermilion silk pointed tail
        tail_pts = [
            (cx + (tx_o - 3.6) * s, cy + ty_top * s),
            (cx + (tx_o + 3.6) * s, cy + ty_top * s),
            (cx + (tx_o + 2.8 + sway * 0.5) * s, cy + (ty_bot - 5.5) * s),
            (cx + (tx_o + sway) * s, cy + (ty_bot - 1.5) * s),
            (cx + (tx_o - 2.8 + sway * 0.5) * s, cy + (ty_bot - 5.5) * s),
        ]
        c.fill_shaded_polygon(tail_pts, "zhibao_lacquer", mat=MAT_CLOTH, outline=True, bias=0.06, dither=0.04)
        # Gold trim on tail V-edge
        c.line(int(round(cx + (tx_o - 2.5 + sway * 0.5) * s)), int(round(cy + (ty_bot - 5.5) * s)), int(round(cx + (tx_o + sway) * s)), int(round(cy + (ty_bot - 1.5) * s)), zg[3], MAT_GOLD)
        c.line(int(round(cx + (tx_o + 2.5 + sway * 0.5) * s)), int(round(cy + (ty_bot - 5.5) * s)), int(round(cx + (tx_o + sway) * s)), int(round(cy + (ty_bot - 1.5) * s)), zg[2], MAT_GOLD)
        # Lush golden tassel bead & thick golden fringe brush hanging from each streamer tip!
        c.fill_shaded_ellipse(cx + (tx_o + sway) * s, cy + (ty_bot - 1.0) * s, 2.0 * s, 2.0 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.25)
        c.fill_shaded_polygon(
            [
                (cx + (tx_o + sway - 1.2) * s, cy + ty_bot * s),
                (cx + (tx_o + sway + 1.2) * s, cy + ty_bot * s),
                (cx + (tx_o + sway + 2.5) * s, cy + (ty_bot + 4.8) * s),
                (cx + (tx_o + sway - 2.2) * s, cy + (ty_bot + 4.8) * s),
            ],
            "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.20, dither=0.0,
        )

    # 2. Tall Majestic Vertical Ceremonial Vermilion-Lacquer Banner Body (威严朱漆曜金古幡)
    banner_pts = [
        (cx - 12.2 * s, cy - 18.5 * s),
        (cx + 12.2 * s, cy - 18.5 * s),
        (cx + 13.0 * s, cy - 2.0 * s),
        (cx + 12.5 * s, cy + 13.5 * s),
        (cx - 12.0 * s, cy + 13.5 * s),
        (cx - 12.6 * s, cy - 2.0 * s),
    ]
    c.draw_drapery_poly(
        banner_pts, "zhibao_lacquer", fold_origin=(cx, cy - 22 * s),
        fold_count=6.0, fold_depth=0.16, mat=MAT_CLOTH, bias=0.08, outline=True,
    )

    # Heavy Embossed Imperial-Gold Brocade Frame Rails around the banner body
    for p0, p1 in (
        ((cx - 12.0 * s, cy - 18.0 * s), (cx - 12.2 * s, cy + 13.0 * s)),
        ((cx + 12.0 * s, cy - 18.0 * s), (cx + 12.2 * s, cy + 13.0 * s)),
        ((cx - 12.2 * s, cy + 13.0 * s), (cx + 12.2 * s, cy + 13.0 * s)),
    ):
        c.draw_capsule(p0[0], p0[1], p1[0], p1[1], 1.55 * s, 1.55 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.18)

    # Embroidered Imperial-Gold Primordial Chaos-Cloud & Archaic Seal Runes (幡面绣混沌玄纹!)
    # Upper radiant Chaos-Vortex Crest Medallion
    c.draw_bagua_halo(cx, cy - 8.5 * s, 8.2 * s, 5.8 * s, "zhibao_gold", mat=MAT_EMISSIVE, spokes=8, alpha=240)
    c.fill_shaded_ellipse(cx, cy - 8.5 * s, 3.4 * s, 3.4 * s, "zhibao_gold", mat=MAT_EMISSIVE, outline=False, light_bias=0.35)
    c.px(int(round(cx)), int(round(cy - 8.5 * s)), (255, 255, 240), MAT_EMISSIVE)
    # Lower embroidered symmetrical Archaic Daoist Primordial Talisman Sigils (混沌古篆玄纹)
    # Central spine stroke + 3 ornate cross-scroll chevrons
    c.line(int(round(cx)), int(round(cy - 1.5 * s)), int(round(cx)), int(round(cy + 10.5 * s)), zg[4], MAT_EMISSIVE)
    for ry_sig, rw_sig in ((1.0, 6.2), (4.5, 4.8), (8.0, 6.5)):
        y_s = int(round(cy + ry_sig * s))
        c.line(int(round(cx - rw_sig * s)), y_s, int(round(cx + rw_sig * s)), y_s, zg[3], MAT_WEAPON_GOLD)
        c.px(int(round(cx - rw_sig * s)), y_s - 1, zg[4], MAT_EMISSIVE)
        c.px(int(round(cx + rw_sig * s)), y_s - 1, zg[4], MAT_EMISSIVE)
        c.px(int(round(cx - rw_sig * 0.55 * s)), y_s + 1, zg[2], MAT_GOLD)
        c.px(int(round(cx + rw_sig * 0.55 * s)), y_s + 1, zg[2], MAT_GOLD)

    # 3. Upturned Imperial-Gold Dragon-Cloud Canopy Roof Crossbar (朱漆曜金宝盖幡顶)
    canopy_pts = [
        (cx - 21.5 * s, cy - 22.0 * s),
        (cx - 15.5 * s, cy - 17.5 * s),
        (cx + 15.5 * s, cy - 17.5 * s),
        (cx + 21.5 * s, cy - 22.0 * s),
        (cx + 14.5 * s, cy - 23.0 * s),
        (cx, cy - 27.5 * s),
        (cx - 14.5 * s, cy - 23.0 * s),
    ]
    c.fill_shaded_polygon(canopy_pts, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.22, dither=0.04)
    # Vermilion lacquer decorative inset along canopy fascia
    c.draw_capsule(cx - 13.5 * s, cy - 20.0 * s, cx + 13.5 * s, cy - 20.0 * s, 1.5 * s, 1.5 * s, "zhibao_lacquer", mat=MAT_CLOTH, outline=False, bias=0.10)
    # Blazing Golden Lotus-Spire Finial crowning top of canopy
    c.fill_shaded_ellipse(cx, cy - 28.5 * s, 3.4 * s, 3.4 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.30)
    c.fill_shaded_polygon(
        [(cx - 2.2 * s, cy - 30.0 * s), (cx, cy - 34.5 * s), (cx + 2.2 * s, cy - 30.0 * s)],
        "zhibao_gold", mat=MAT_EMISSIVE, outline=True, metallic=True, bias=0.35,
    )
    c.px(int(round(cx)), int(round(cy - 32.0 * s)), (255, 255, 240), MAT_EMISSIVE)

    # Side golden hanging canopy tassels from upturned left & right eaves!
    for side in (-1, 1):
        ex = cx + side * 19.5 * s
        ey = cy - 20.5 * s
        c.line(int(round(ex)), int(round(ey)), int(round(ex + side * 0.5 * s)), int(round(ey + 10.5 * s)), zg[3], MAT_WEAPON_GOLD)
        c.fill_shaded_ellipse(ex + side * 0.5 * s, ey + 11.5 * s, 2.0 * s, 2.6 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.20)
        c.px(int(round(ex)), int(round(ey)), zg[4], MAT_EMISSIVE)

    c.draw_sparkle_stars([(int(round(cx - 21 * s)), int(round(cy - 24 * s)), 2), (int(round(cx + 21 * s)), int(round(cy - 24 * s)), 2)], zg[4], mat=MAT_EMISSIVE)


def build_pangu_banner() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_supreme(_draw_pangu_banner_object, card_cx=48, card_cy=58, card_s=1.04, icon_cx=32, icon_cy=34, icon_s=0.82)


# 17. merit_golden_lotus (十二品功德金莲 — 功德! ACCEPTED BENCHMARK PRESERVED VERBATIM)
def _draw_merit_lotus_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    zg = RAMPS["zhibao_gold"]
    zl = RAMPS["zhibao_lacquer"]

    c.set_fg(True)

    c.draw_radial_glow(cx, cy - 7 * s, 27 * s, zg[3], 0.42, mat=MAT_BG_GLOW, rings=5)
    c.draw_bagua_halo(cx, cy - 8 * s, 25 * s, 21 * s, "zhibao_gold", mat=MAT_BG_DHARMA, spokes=8, alpha=150)

    c.fill_shaded_polygon(
        [(cx - 21 * s, cy + 31 * s), (cx - 18 * s, cy + 25 * s), (cx + 18 * s, cy + 25 * s), (cx + 21 * s, cy + 31 * s), (cx + 14 * s, cy + 34 * s), (cx - 14 * s, cy + 34 * s)],
        "zhibao_lacquer", mat=MAT_CLOTH, outline=True, bias=0.04, dither=0.06,
    )
    c.fill_shaded_polygon(
        [(cx - 14 * s, cy + 25 * s), (cx - 12 * s, cy + 17 * s), (cx + 12 * s, cy + 17 * s), (cx + 14 * s, cy + 25 * s)],
        "zhibao_lacquer", mat=MAT_CLOTH, outline=True, bias=-0.10, dither=0.06,
    )
    c.draw_capsule(cx - 20 * s, cy + 30.5 * s, cx + 20 * s, cy + 30.5 * s, 1.5 * s, 1.5 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_capsule(cx - 16 * s, cy + 24.5 * s, cx + 16 * s, cy + 24.5 * s, 1.4 * s, 1.4 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_capsule(cx - 14 * s, cy + 17 * s, cx + 14 * s, cy + 17 * s, 1.6 * s, 1.6 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(cx, cy + 21 * s, 4.4 * s, 2.8 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(int(round(cx)), int(round(cy + 21 * s)), MERIT_GOLD, MAT_EMISSIVE)

    back_specs = [
        (-13, 4, 21, 7.2, -math.pi * 0.66, -0.04, -0.18),
        (13, 4, 21, 7.2, -math.pi * 0.34, -0.08, 0.18),
        (-7, 2, 24, 7.6, -math.pi * 0.57, 0.04, -0.10),
        (7, 2, 24, 7.6, -math.pi * 0.43, 0.00, 0.10),
        (0, 1, 26, 8.2, -math.pi * 0.50, 0.12, 0.00),
    ]
    for ox, oy, plen, pw, ang, b_p, curl in back_specs:
        _draw_lotus_petal(c, cx + ox * s, cy + oy * s, plen * s, pw * s, ang, "zhibao_gold", MAT_GOLD, bias=b_p, curl=curl, vein_col=zl[2], tip_glow=zg[4])

    c.draw_radial_glow(cx, cy - 6 * s, 13 * s, MERIT_GOLD, 0.52, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(cx, cy - 6 * s, 6.2 * s, 6.2 * s, "zhibao_gold", mat=MAT_CRYSTAL, outline=True, light_bias=0.34, dither=0.0)
    c.fill_shaded_ellipse(cx - 1.2 * s, cy - 7.4 * s, 3.2 * s, 3.2 * s, "pale_gold", mat=MAT_EMISSIVE, outline=False, light_bias=0.46, dither=0.0)
    c.px(int(round(cx - 1.5 * s)), int(round(cy - 8 * s)), (255, 255, 245), MAT_EMISSIVE)

    outer_specs = [
        (-11, 13, 21, 7.6, -math.pi * 0.84, 0.06, -0.22),
        (11, 13, 21, 7.6, -math.pi * 0.16, 0.00, 0.22),
        (-9, 14, 21, 7.8, -math.pi * 0.72, 0.14, -0.14),
        (9, 14, 21, 7.8, -math.pi * 0.28, 0.08, 0.14),
    ]
    for ox, oy, plen, pw, ang, b_p, curl in outer_specs:
        _draw_lotus_petal(c, cx + ox * s, cy + oy * s, plen * s, pw * s, ang, "zhibao_gold", MAT_WEAPON_GOLD, bias=b_p, curl=curl, vein_col=zl[2], tip_glow=MERIT_GOLD)

    front_specs = [
        (-7, 16, 19, 7.4, -math.pi * 0.62, 0.16, -0.08),
        (7, 16, 19, 7.4, -math.pi * 0.38, 0.12, 0.08),
        (0, 17, 21, 8.8, -math.pi * 0.50, 0.24, 0.00),
    ]
    for ox, oy, plen, pw, ang, b_p, curl in front_specs:
        _draw_lotus_petal(c, cx + ox * s, cy + oy * s, plen * s, pw * s, ang, "zhibao_gold", MAT_WEAPON_GOLD, bias=b_p, curl=curl, vein_col=zg[4], tip_glow=MERIT_GOLD)

    c.draw_sparkle_stars(
        [
            (int(round(cx)), int(round(cy - 28 * s)), 2),
            (int(round(cx - 19 * s)), int(round(cy - 15 * s)), 2),
            (int(round(cx + 19 * s)), int(round(cy - 15 * s)), 2),
        ],
        MERIT_GOLD,
        mat=MAT_EMISSIVE,
    )


def build_merit_golden_lotus() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_supreme(_draw_merit_lotus_object, card_cx=48, card_cy=59, card_s=1.06, icon_cx=32, icon_cy=34, icon_s=0.84, is_merit=True)


# 18. taiji_scroll (太极图 — 功德! 悬空展开的曜金锦轴，中央阴阳金玉双鱼化出金桥！)
def _draw_taiji_scroll_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    zg = RAMPS["zhibao_gold"]
    jd = RAMPS["jade"]

    # Sacred warm Xuanhuang golden merit glow radiating behind the Taiji medallion & golden bridge
    c.draw_radial_glow(cx, cy - 4 * s, 27 * s, MERIT_GOLD, 0.46, mat=MAT_BG_GLOW, rings=5)

    c.set_fg(True)

    # 1. Rear Luminous Golden Bagua Ring framing the ascending Taiji Yin-Yang Dual Fish
    c.draw_bagua_halo(cx, cy - 7.5 * s, 20.5 * s, 17.5 * s, "zhibao_gold", mat=MAT_BG_DHARMA, spokes=8, alpha=195)

    # 2. Central Grand Imperial-Gold & Deep Jade Taiji Yin-Yang Dual-Fish Medallion (阴阳金玉双鱼!)
    c.draw_taiji_medallion(
        cx, cy - 7.5 * s, 14.5 * s,
        yang_ramp="zhibao_gold", yin_ramp="jade", rim_ramp="zhibao_gold",
        mat_rim=MAT_WEAPON_GOLD, mat_yang=MAT_WEAPON_GOLD, mat_yin=MAT_WEAPON_JADE, mat_dots=MAT_EMISSIVE,
    )
    # Crisp luminous eye catchlights + sculpted outer golden-jade twin-fish swirl fins!
    c.px(int(round(cx)), int(round(cy - 14.5 * s)), (255, 255, 240), MAT_EMISSIVE)
    c.px(int(round(cx)), int(round(cy - 0.5 * s)), jd[4], MAT_EMISSIVE)
    c.draw_bezier_ribbon(
        (cx - 15 * s, cy - 8 * s), (cx - 17 * s, cy - 22 * s), (cx - 3 * s, cy - 26 * s), (cx + 8 * s, cy - 22 * s),
        1.5 * s, 0.7 * s, "zhibao_gold", mat=MAT_EMISSIVE, outline=False, bias=0.28, alpha=215,
    )
    c.draw_bezier_ribbon(
        (cx + 15 * s, cy - 7 * s), (cx + 17 * s, cy + 5 * s), (cx + 5 * s, cy + 10 * s), (cx - 7 * s, cy + 7 * s),
        1.4 * s, 0.7 * s, "jade", mat=MAT_FG_DHARMA, outline=False, bias=0.24, alpha=210,
    )

    # 3. Levitating Sweeping Unrolled Imperial-Gold Brocade Scroll Cradle (悬空展开的曜金锦轴!)
    # Arched floating imperial-gold brocade silk scroll sweeping cleanly underneath
    c.draw_bezier_ribbon(
        (cx - 24 * s, cy + 17 * s),
        (cx - 10 * s, cy + 25 * s),
        (cx + 10 * s, cy + 25 * s),
        (cx + 24 * s, cy + 17 * s),
        6.2 * s, 6.2 * s, "zhibao_gold", mat=MAT_GOLD, outline=True, metallic=True, bias=0.12, dither=0.05,
    )
    # Vermilion lacquer brocade backing stripe along the scroll interior
    c.draw_bezier_ribbon(
        (cx - 22 * s, cy + 17 * s),
        (cx - 9 * s, cy + 24 * s),
        (cx + 9 * s, cy + 24 * s),
        (cx + 22 * s, cy + 17 * s),
        3.4 * s, 3.4 * s, "zhibao_lacquer", mat=MAT_CLOTH, outline=False, bias=0.06, dither=0.04,
    )
    # Left & Right Heavy Jade-Capped Imperial-Gold Scroll Rollers (曜金玉轴头)
    for side in (-1, 1):
        rx = cx + side * 24.5 * s
        ry = cy + 17.0 * s
        c.draw_capsule(rx, ry - 7.5 * s, rx, ry + 7.5 * s, 3.0 * s, 3.0 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=(0.20 if side < 0 else 0.02))
        c.fill_shaded_ellipse(rx, ry - 8.5 * s, 2.5 * s, 2.2 * s, "jade", mat=MAT_WEAPON_JADE, outline=True, light_bias=0.26)
        c.fill_shaded_ellipse(rx, ry + 8.5 * s, 2.5 * s, 2.2 * s, "jade", mat=MAT_WEAPON_JADE, outline=True, light_bias=0.16)

    # 4. SIGNATURE ARCHED WHITE-JADE & IMPERIAL-GOLD BRIDGE (太极图化出白玉金桥!)
    # Spanning heroically across the open scroll & beneath the Taiji heart!
    # Warm merit glow beneath the golden bridge arch
    c.draw_radial_glow(cx, cy + 8 * s, 16 * s, MERIT_GOLD, 0.50, mat=MAT_EMISSIVE, rings=4)
    # Lower structural bridge arch in lustrous white-gold & jade
    c.draw_bezier_ribbon(
        (cx - 22.0 * s, cy + 16.5 * s),
        (cx - 10.0 * s, cy + 5.0 * s),
        (cx + 10.0 * s, cy + 5.0 * s),
        (cx + 22.0 * s, cy + 16.5 * s),
        2.6 * s, 2.6 * s, "zhibao_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.26, dither=0.04,
    )
    # Luminous white-jade Xuanhuang bridge deck top walkway (#FCEBA6!)
    c.draw_bezier_ribbon(
        (cx - 21.0 * s, cy + 14.5 * s),
        (cx - 9.5 * s, cy + 3.5 * s),
        (cx + 9.5 * s, cy + 3.5 * s),
        (cx + 21.0 * s, cy + 14.5 * s),
        1.1 * s, 1.1 * s, "pale_gold", mat=MAT_EMISSIVE, outline=False, bias=0.38,
    )
    # Crisp miniature imperial-gold bridge balustrade posts & arched handrail!
    bal_xs = [-16.0, -10.0, -4.0, 4.0, 10.0, 16.0]
    post_tops: list[tuple[float, float]] = []
    for bx_o in bal_xs:
        t_b = (bx_o + 22.0) / 44.0
        arch_y = cy + 15.5 * s - math.sin(t_b * math.pi) * 9.2 * s
        px_b = cx + bx_o * s
        c.line(int(round(px_b)), int(round(arch_y)), int(round(px_b)), int(round(arch_y - 3.8 * s)), zg[4], MAT_WEAPON_GOLD)
        c.px(int(round(px_b)), int(round(arch_y - 4.2 * s)), MERIT_GOLD, MAT_EMISSIVE)
        post_tops.append((px_b, arch_y - 3.6 * s))
    for i in range(len(post_tops) - 1):
        c.line(int(round(post_tops[i][0])), int(round(post_tops[i][1])), int(round(post_tops[i + 1][0])), int(round(post_tops[i + 1][1])), MERIT_GOLD, MAT_EMISSIVE)

    c.draw_sparkle_stars(
        [
            (int(round(cx)), int(round(cy - 26 * s)), 2),
            (int(round(cx - 19 * s)), int(round(cy - 14 * s)), 2),
            (int(round(cx)), int(round(cy + 2 * s)), 2),
        ],
        MERIT_GOLD,
        mat=MAT_EMISSIVE,
    )


def build_taiji_scroll() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_supreme(_draw_taiji_scroll_object, card_cx=48, card_cy=58, card_s=1.05, icon_cx=32, icon_cy=33, icon_s=0.84, is_merit=True)


# ==============================================================================
# ROW 4: 混沌至宝 (CHAOS — 归墟鸿蒙 + 1px虹彩 + 破框四角星芒) — 6 PIECES
# ==============================================================================

# 19. chaos_bell (混沌钟 — ACCEPTED BENCHMARK PRESERVED VERBATIM)
def _draw_chaos_bell_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    cb = RAMPS["chaos_bell"]

    c.draw_bagua_halo(cx, cy + 25 * s, 30 * s, 26 * s, "chaos_bell", mat=MAT_BG_DHARMA, spokes=8, alpha=145, squash_y=0.32)

    c.set_fg(True)

    c.draw_bezier_ribbon(
        (cx - 10 * s, cy - 17 * s),
        (cx - 12 * s, cy - 31 * s),
        (cx + 12 * s, cy - 31 * s),
        (cx + 10 * s, cy - 17 * s),
        2.3 * s, 2.3 * s, "chaos_bell", mat=MAT_WEAPON_GOLD, metallic=True, bias=0.05, dither=0.05,
    )
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [
                (cx + side * 9 * s, cy - 18 * s),
                (cx + side * 17 * s, cy - 23 * s),
                (cx + side * 14 * s, cy - 27 * s),
                (cx + side * 8 * s, cy - 23 * s),
            ],
            "chaos_bell", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=(0.14 if side < 0 else -0.10), dither=0.04,
        )
        c.line(
            int(round(cx + side * 13 * s)), int(round(cy - 26 * s)),
            int(round(cx + side * 16 * s)), int(round(cy - 30 * s)),
            CHAOS_STAR_WHITE if side < 0 else cb[3], MAT_WEAPON_GOLD,
        )
    c.fill_shaded_ellipse(cx, cy - 28 * s, 3.0 * s, 3.0 * s, "chaos_bell", mat=MAT_CRYSTAL, outline=True, light_bias=0.35, dither=0.0)
    c.px(int(round(cx)), int(round(cy - 29 * s)), CHAOS_STAR_WHITE, MAT_EMISSIVE)

    c.fill_shaded_ellipse(cx, cy + 22 * s, 24.5 * s, 7.6 * s, "chaos_void", mat=MAT_CLOTH, outline=True, light_bias=-0.46, dither=0.04)
    c.draw_radial_glow(cx, cy + 23 * s, 11 * s, CHAOS_IRID_CYAN, 0.55, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(cx, cy + 23 * s, 4.0 * s, 3.6 * s, "chaos_bell", mat=MAT_EMISSIVE, outline=False, light_bias=0.45, dither=0.0)
    c.px(int(round(cx)), int(round(cy + 23 * s)), CHAOS_STAR_WHITE, MAT_EMISSIVE)

    bell_pts = [
        (cx - 13.5 * s, cy - 16 * s),
        (cx - 8 * s, cy - 20 * s),
        (cx + 8 * s, cy - 20 * s),
        (cx + 13.5 * s, cy - 16 * s),
        (cx + 17.5 * s, cy - 4 * s),
        (cx + 20.5 * s, cy + 10 * s),
        (cx + 25.5 * s, cy + 21 * s),
        (cx + 14 * s, cy + 25 * s),
        (cx, cy + 23 * s),
        (cx - 14 * s, cy + 25 * s),
        (cx - 25.5 * s, cy + 21 * s),
        (cx - 20.5 * s, cy + 10 * s),
        (cx - 17.5 * s, cy - 4 * s),
    ]
    x0, x1, y0, y1, mask = c._rasterize_polygon(bell_pts)
    yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
    t_h = np.clip((yy - (cy - 20 * s)) / max(1.0, 45.0 * s), 0.0, 1.0)
    half_w_y = (13.0 + 12.5 * (t_h ** 1.45)) * s
    nx_c = np.clip((xx - cx) / np.maximum(2.0, half_w_y), -1.0, 1.0)
    cyl_base = 0.24 - nx_c * 0.16 - t_h * 0.06
    spec_col = 0.44 * np.exp(-((nx_c + 0.44) / 0.16) ** 2)
    rim_r = 0.20 * np.exp(-((nx_c - 0.86) / 0.14) ** 2)
    val = cyl_base + spec_col + rim_r
    cols = c._sample_ramp_grid("chaos_bell", val, y0, y1, x0, x1, dither=0.06)
    padded = np.pad(mask, 1, mode="constant", constant_values=False)
    interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
    cols[mask & ~interior] = RAMP_ARRAYS["chaos_bell"][0]
    c._write_masked_region(y0, y1, x0, x1, mask, cols, 255, MAT_GOLD)

    for by_off, half_w in ((-12, 14.8), (-2.5, 17.5), (12.5, 21.0)):
        y_b = cy + by_off * s
        c.draw_bezier_ribbon(
            (cx - half_w * s, y_b),
            (cx - half_w * 0.4 * s, y_b + 2.3 * s),
            (cx + half_w * 0.4 * s, y_b + 2.3 * s),
            (cx + half_w * s, y_b),
            1.15 * s, 1.15 * s, "chaos_bell", mat=MAT_WEAPON_GOLD, outline=False, bias=0.14, metallic=True,
        )
    for by_off, half_w in ((-10.5, 15.0), (-1.0, 17.7), (14.0, 21.3)):
        y_b = cy + by_off * s
        for ix in range(-int(half_w * s), int(half_w * s) + 1):
            t_x = ix / max(1.0, half_w * s)
            yy_s = int(round(y_b + (1.0 - t_x * t_x) * 1.8 * s))
            c.px(int(round(cx + ix)), yy_s, cb[0], MAT_GOLD)

    for row_y in (-9.2, -5.8):
        for ox in (-10.5, -5.5, 5.5, 10.5):
            sx, sy = int(round(cx + ox * s)), int(round(cy + row_y * s))
            c.px(sx, sy, CHAOS_STAR_WHITE if ox < 0 else cb[3], MAT_WEAPON_GOLD)
            c.px(sx, sy + 1, cb[0], MAT_GOLD)

    sun_x, sun_y = int(round(cx - 10 * s)), int(round(cy + 4.5 * s))
    for dx_s, dy_s in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
        c.px(sun_x + dx_s, sun_y + dy_s, CHAOS_IRID_GOLD if (dx_s or dy_s) else CHAOS_STAR_WHITE, MAT_EMISSIVE)
    for dx_s, dy_s in ((-2, -2), (2, -2), (-2, 2), (2, 2)):
        c.px(sun_x + dx_s, sun_y + dy_s, CHAOS_IRID_GOLD, MAT_EMISSIVE)

    moon_x, moon_y = int(round(cx + 10 * s)), int(round(cy + 4.5 * s))
    for dx_m, dy_m in ((0, -2), (-1, -1), (-1, 0), (-1, 1), (0, 2), (1, -2), (1, 2)):
        c.px(moon_x + dx_m, moon_y + dy_m, CHAOS_IRID_CYAN if dx_m <= 0 else CHAOS_STAR_WHITE, MAT_EMISSIVE)

    dipper = [(-4, 7), (-2, 4), (0, 5), (2, 2), (4, 4), (2, 7), (0, 8)]
    for idx_d, (dx_d, dy_d) in enumerate(dipper):
        px, py = int(round(cx + dx_d * s)), int(round(cy + dy_d * s))
        c.px(px, py, CHAOS_STAR_WHITE if idx_d % 2 == 0 else CHAOS_IRID_VIOLET, MAT_EMISSIVE)

    for i in range(-18, 19, 3):
        wx = int(round(cx + i * s))
        wy = int(round(cy + (17.5 + math.sin(i * 0.55) * 1.6) * s))
        c.px(wx, wy, cb[3] if i < 2 else cb[2], MAT_CRYSTAL)

    fg = c.fg
    pad_f = np.pad(fg, 1, mode="constant", constant_values=False)
    int_f = pad_f[1:-1, 1:-1] & pad_f[:-2, 1:-1] & pad_f[2:, 1:-1] & pad_f[1:-1, :-2] & pad_f[1:-1, 2:]
    edge_ys, edge_xs = np.where(fg & ~int_f)
    irid_palette = (CHAOS_IRID_CYAN, CHAOS_IRID_VIOLET, CHAOS_IRID_GOLD)
    for ey, ex in zip(edge_ys, edge_xs):
        dx_e = ex - cx
        dy_e = ey - cy
        if (dx_e < 4 * s and dy_e < 20 * s) or (dy_e < -15 * s) or (dy_e > 18 * s and abs(dx_e) > 9 * s):
            band = int((ex * 0.14 + ey * 0.14)) % 3
            c.px(int(ex), int(ey), irid_palette[band], MAT_WEAPON_EDGE)


def build_chaos_bell() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_chaos(_draw_chaos_bell_object, card_cx=48, card_cy=56, card_s=1.08, icon_cx=32, icon_cy=33, icon_s=0.86)


# 20. kaiti_axe (开天斧 — 玄黑星白巨型鸿蒙神斧，斧刃闪耀 1px 虹彩裂空寒芒)
def _draw_kaiti_axe_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    cb = RAMPS["chaos_bell"]

    # Cosmic rift radiance behind the world-cleaving axe blade
    c.draw_radial_glow(cx - 5 * s, cy - 4 * s, 26 * s, CHAOS_IRID_CYAN, 0.30, mat=MAT_BG_GLOW, rings=5)

    c.set_fg(True)

    # Diagonal heavy haft axis from bottom-left (-19, +29) to top-right (+18, -26)
    hx0, hy0 = cx - 19.0 * s, cy + 28.5 * s
    hx1, hy1 = cx + 17.5 * s, cy - 26.5 * s
    dx, dy = hx1 - hx0, hy1 - hy0
    ln = max(1.0, math.hypot(dx, dy))
    ux, uy = dx / ln, dy / ln
    nx, ny = -uy, ux  # points up-left (toward main crescent axe blade!)

    # Axe socket center along upper haft
    ax = hx0 + ux * (ln * 0.66)
    ay = hy0 + uy * (ln * 0.66)

    # 1. Heavy Obsidian-Starlight Primordial Haft & Dragon-Spine Rings
    c.draw_capsule(hx0, hy0, hx1, hy1, 2.7 * s, 2.5 * s, "chaos_bell", mat=MAT_GOLD, outline=True, metallic=True, bias=-0.12, dither=0.05)
    for frac in (0.14, 0.28, 0.42, 0.54, 0.86):
        rx = hx0 + dx * frac
        ry = hy0 + dy * frac
        c.draw_capsule(rx - nx * 3.0 * s, ry - ny * 3.0 * s, rx + nx * 3.0 * s, ry + ny * 3.0 * s, 1.2 * s, 1.2 * s, "chaos_bell", mat=MAT_WEAPON_GOLD, outline=False, metallic=True, bias=0.22)
    # Sharp star-silver top finial spike & heavy hexagonal bottom pommel
    c.fill_shaded_polygon(
        [(hx1 + nx * 3.2 * s, hy1 + ny * 3.2 * s), (hx1 - nx * 3.2 * s, hy1 - ny * 3.2 * s), (hx1 + ux * 7.5 * s, hy1 + uy * 7.5 * s)],
        "chaos_bell", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.26,
    )
    c.fill_shaded_ellipse(hx0, hy0, 4.0 * s, 4.0 * s, "chaos_bell", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.14)
    c.px(int(round(hx0)), int(round(hy0)), CHAOS_IRID_CYAN, MAT_EMISSIVE)

    # 2. Fierce Hooked Obsidian Rear Axe-Beak / Counter-Wing (right-lower side of socket)
    rear_wing = [
        (ax + ux * 5.0 * s, ay + uy * 5.0 * s),
        (ax + ux * 10.5 * s - nx * 11.5 * s, ay + uy * 10.5 * s - ny * 11.5 * s),
        (ax + ux * 3.0 * s - nx * 16.5 * s, ay + uy * 3.0 * s - ny * 16.5 * s),
        (ax - ux * 6.5 * s - nx * 14.5 * s, ay - uy * 6.5 * s - ny * 14.5 * s),
        (ax - ux * 11.5 * s - nx * 8.0 * s, ay - uy * 11.5 * s - ny * 8.0 * s),
        (ax - ux * 6.0 * s, ay - uy * 6.0 * s),
    ]
    c.fill_shaded_polygon(rear_wing, "chaos_bell", mat=MAT_GOLD, outline=True, metallic=True, bias=-0.04, dither=0.05)

    # 3. COLOSSAL SWEEPING CRESCENT GREAT-AXE BLADE (巨型鸿蒙神斧刃!)
    outer_arc: list[tuple[float, float]] = []
    arc_steps = 20
    for i in range(arc_steps + 1):
        t = i / arc_steps
        ang = -1.16 + t * 2.32
        rad_a = (28.5 + 3.4 * math.cos(ang * 1.4)) * s
        px = ax + (nx * math.cos(ang) + ux * math.sin(ang)) * rad_a
        py = ay + (ny * math.cos(ang) + uy * math.sin(ang)) * rad_a
        outer_arc.append((px, py))

    inner_back = [
        (ax - ux * 16.0 * s + nx * 12.0 * s, ay - uy * 16.0 * s + ny * 12.0 * s),
        (ax - ux * 8.5 * s + nx * 3.0 * s, ay - uy * 8.5 * s + ny * 3.0 * s),
        (ax + ux * 8.5 * s + nx * 3.0 * s, ay + uy * 8.5 * s + ny * 3.0 * s),
        (ax + ux * 16.0 * s + nx * 12.0 * s, ay + uy * 16.0 * s + ny * 12.0 * s),
    ]
    axe_poly = outer_arc + inner_back

    # Custom high-contrast obsidian-to-star-white beveled axe-blade shader!
    x0, x1, y0, y1, mask = c._rasterize_polygon(axe_poly)
    yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
    rel_x = xx - ax
    rel_y = yy - ay
    dist_sock = np.hypot(rel_x, rel_y) / max(1.0, 28.5 * s)
    along_h = (rel_x * ux + rel_y * uy) / max(1.0, 26.0 * s)
    # Deep obsidian cheek near socket transitioning abruptly into gleaming star-white honed cutting bevel!
    val = 0.16 + 0.14 * along_h + 0.30 * np.power(np.clip(dist_sock, 0.0, 1.0), 2.4)
    # Blinding star-white honed bevel band on outer 18% of blade!
    bevel = dist_sock > 0.78
    val = np.where(bevel, 0.86 + (dist_sock - 0.78) * 0.9, val)
    # Subtle primordial cosmology ridge arc inside the dark obsidian cheek
    ridge = np.abs(dist_sock - 0.56) < 0.035
    val = np.where(ridge, val + 0.34, val)
    cols = c._sample_ramp_grid("chaos_bell", val, y0, y1, x0, x1, dither=0.05)
    padded = np.pad(mask, 1, mode="constant", constant_values=False)
    interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
    cols[mask & ~interior] = RAMP_ARRAYS["chaos_bell"][0]
    c._write_masked_region(y0, y1, x0, x1, mask, cols, 255, MAT_WEAPON_GOLD)
    # Mark gleaming outer bevel as MAT_WEAPON_EDGE
    c.mat[y0 : y1 + 1, x0 : x1 + 1][mask & bevel] = MAT_WEAPON_EDGE

    # Engraved primordial starlight constellation runes on the dark obsidian blade cheek
    for rt, ro in ((-0.4, 14.5), (0.0, 16.5), (0.4, 14.5), (0.0, 11.5)):
        rx = ax + (nx * math.cos(rt) + ux * math.sin(rt)) * ro * s
        ry = ay + (ny * math.cos(rt) + uy * math.sin(rt)) * ro * s
        c.px(int(round(rx)), int(round(ry)), CHAOS_STAR_WHITE, MAT_EMISSIVE)
    # Heavy socket collar & blazing primordial star-eye core
    c.fill_shaded_ellipse(ax, ay, 5.8 * s, 5.8 * s, "chaos_bell", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.18)
    c.draw_radial_glow(ax, ay, 9 * s, CHAOS_IRID_VIOLET, 0.55, mat=MAT_EMISSIVE, rings=3)
    c.fill_shaded_ellipse(ax, ay, 2.7 * s, 2.7 * s, "chaos_bell", mat=MAT_EMISSIVE, outline=False, light_bias=0.46)
    c.px(int(round(ax)), int(round(ay)), CHAOS_STAR_WHITE, MAT_EMISSIVE)

    # 4. SIGNATURE 1px PRISMATIC IRIDESCENT SPACE-CLEAVING EDGE along the entire crescent blade!
    irid = (CHAOS_IRID_CYAN, CHAOS_IRID_VIOLET, CHAOS_IRID_GOLD)
    for i in range(len(outer_arc) - 1):
        p0, p1 = outer_arc[i], outer_arc[i + 1]
        col_i = irid[i % 3]
        c.line(int(round(p0[0])), int(round(p0[1])), int(round(p1[0])), int(round(p1[1])), col_i, MAT_WEAPON_EDGE)

    # 5. Crisp hovering 1px Star-White Spatial Rift Slash Arc (裂空寒芒!) just outside the razor edge!
    for i in range(2, len(outer_arc) - 3):
        p0, p1 = outer_arc[i], outer_arc[i + 1]
        # Offset 3.2px outward along radial normal
        v0x, v0y = p0[0] - ax, p0[1] - ay
        l0 = max(1.0, math.hypot(v0x, v0y))
        v1x, v1y = p1[0] - ax, p1[1] - ay
        l1 = max(1.0, math.hypot(v1x, v1y))
        q0 = (p0[0] + v0x / l0 * 3.0 * s, p0[1] + v0y / l0 * 3.0 * s)
        q1 = (p1[0] + v1x / l1 * 3.0 * s, p1[1] + v1y / l1 * 3.0 * s)
        c.line(int(round(q0[0])), int(round(q0[1])), int(round(q1[0])), int(round(q1[1])), CHAOS_STAR_WHITE if i % 2 == 0 else CHAOS_IRID_CYAN, MAT_EMISSIVE)

    _apply_chaos_irid_edge(c, cx, cy, s, mode="upper_left")


def build_kaiti_axe() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_chaos(
        _draw_kaiti_axe_object,
        card_cx=49, card_cy=57, card_s=1.05, icon_cx=33, icon_cy=33, icon_s=0.83,
        card_accents=[(18, 24, 3, CHAOS_IRID_CYAN), (76, 78, 3, CHAOS_IRID_GOLD)],
        icon_accents=[(12, 13, 3, CHAOS_IRID_CYAN), (51, 50, 2, CHAOS_IRID_GOLD)],
    )


# 21. chaos_green_lotus (三十六品混沌青莲 — 深渊星穹中盛开的星白青翠虹彩三十六品神莲，孕育鸿蒙灵珠)
def _draw_chaos_green_lotus_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    cl = RAMPS["chaos_lotus"]

    # Swirling Guixu cosmic abyssal vortex ring beneath the weightless lotus (NO throne — distinct from 金莲!)
    c.draw_radial_glow(cx, cy - 3 * s, 28 * s, CHAOS_IRID_CYAN, 0.34, mat=MAT_BG_GLOW, rings=5)
    c.draw_bagua_halo(cx, cy + 20 * s, 29 * s, 24.5 * s, "chaos_lotus", mat=MAT_BG_DHARMA, spokes=8, alpha=175, squash_y=0.34)
    c.draw_bagua_halo(cx, cy - 6 * s, 26 * s, 23.0 * s, "chaos_bell", mat=MAT_BG_DHARMA, spokes=8, alpha=130)

    c.set_fg(True)

    # 1. Drooping Lower Calyx/Sepal Petals floating weightlessly above the abyssal ripple ring!
    calyx_specs = [
        (-13, 15, 13, 4.4, math.pi * 0.78, -0.06, 0.16),
        (13, 15, 13, 4.4, math.pi * 0.22, -0.10, -0.16),
        (-6, 17, 12, 4.6, math.pi * 0.62, 0.00, 0.10),
        (6, 17, 12, 4.6, math.pi * 0.38, -0.04, -0.10),
        (0, 18, 12, 5.0, math.pi * 0.50, 0.06, 0.00),
    ]
    for ox, oy, plen, pw, ang, b_p, curl in calyx_specs:
        _draw_lotus_petal(c, cx + ox * s, cy + oy * s, plen * s, pw * s, ang, "chaos_lotus", MAT_JADE, bias=b_p, curl=curl, vein_col=cl[3], tip_glow=CHAOS_IRID_CYAN)

    # 2. Tall Majestic Rear 7-Petal Cosmic Crown Tier
    rear_specs = [
        (-15, 6, 20, 5.6, -math.pi * 0.74, -0.08, -0.22),
        (15, 6, 20, 5.6, -math.pi * 0.26, -0.12, 0.22),
        (-11, 3, 23, 6.0, -math.pi * 0.64, 0.00, -0.14),
        (11, 3, 23, 6.0, -math.pi * 0.36, -0.04, 0.14),
        (-6, 1, 26, 6.4, -math.pi * 0.56, 0.08, -0.08),
        (6, 1, 26, 6.4, -math.pi * 0.44, 0.04, 0.08),
        (0, 0, 28, 6.8, -math.pi * 0.50, 0.16, 0.00),
    ]
    for ox, oy, plen, pw, ang, b_p, curl in rear_specs:
        _draw_lotus_petal(c, cx + ox * s, cy + oy * s, plen * s, pw * s, ang, "chaos_lotus", MAT_CRYSTAL, bias=b_p, curl=curl, vein_col=CHAOS_IRID_CYAN, tip_glow=CHAOS_STAR_WHITE)

    # 3. Wide Flaring Mid 36-Petal Rosette Tier
    mid_specs = [
        (-13, 12, 21, 6.4, -math.pi * 0.88, 0.06, -0.24),
        (13, 12, 21, 6.4, -math.pi * 0.12, 0.00, 0.24),
        (-10, 12, 22, 6.8, -math.pi * 0.76, 0.12, -0.16),
        (10, 12, 22, 6.8, -math.pi * 0.24, 0.06, 0.16),
        (-6, 12, 21, 6.8, -math.pi * 0.63, 0.16, -0.10),
        (6, 12, 21, 6.8, -math.pi * 0.37, 0.12, 0.10),
    ]
    for ox, oy, plen, pw, ang, b_p, curl in mid_specs:
        _draw_lotus_petal(c, cx + ox * s, cy + oy * s, plen * s, pw * s, ang, "chaos_lotus", MAT_WEAPON_JADE, bias=b_p, curl=curl, vein_col=CHAOS_IRID_VIOLET, tip_glow=CHAOS_STAR_WHITE)

    # 4. Cradled Primordial Chaos Spirit Orb (孕育鸿蒙灵珠!) floating in the lotus heart!
    ox_p, oy_p = cx, cy - 7.5 * s
    c.draw_radial_glow(ox_p, oy_p, 14 * s, CHAOS_STAR_WHITE, 0.56, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(ox_p, oy_p, 6.4 * s, 6.4 * s, "chaos_lotus", mat=MAT_CRYSTAL, outline=True, light_bias=0.38, dither=0.0)
    c.fill_shaded_ellipse(ox_p - 1.3 * s, oy_p - 1.5 * s, 3.3 * s, 3.3 * s, "chaos_bell", mat=MAT_EMISSIVE, outline=False, light_bias=0.48, dither=0.0)
    c.px(int(round(ox_p - 1.8 * s)), int(round(oy_p - 2.0 * s)), (255, 255, 255), MAT_EMISSIVE)
    c.px(int(round(ox_p + 2.4 * s)), int(round(oy_p + 2.2 * s)), CHAOS_IRID_VIOLET, MAT_EMISSIVE)
    # Tilted 1px iridescent orbital ring encircling the Primordial Orb (bright & unmistakable!)
    for i in range(36):
        a = (i / 36.0) * 2.0 * math.pi
        if math.sin(a) > -0.25:
            rx = ox_p + math.cos(a) * 11.2 * s - math.sin(a) * 2.4 * s
            ry = oy_p + math.sin(a) * 3.6 * s + math.cos(a) * 2.8 * s
            col_r = (CHAOS_IRID_CYAN, CHAOS_IRID_VIOLET, CHAOS_IRID_GOLD)[i % 3]
            c.px(int(round(rx)), int(round(ry)), col_r, MAT_EMISSIVE)
            if i % 4 == 0:
                c.px(int(round(rx)), int(round(ry - 1)), CHAOS_STAR_WHITE, MAT_EMISSIVE)

    # 5. Grand Sculpted Foreground Cupped Petals (front 5-petal emerald-starlight crown)
    front_specs = [
        (-9, 16, 17, 6.2, -math.pi * 0.70, 0.14, -0.12),
        (9, 16, 17, 6.2, -math.pi * 0.30, 0.10, 0.12),
        (-5, 17, 18, 6.5, -math.pi * 0.58, 0.20, -0.06),
        (5, 17, 18, 6.5, -math.pi * 0.42, 0.16, 0.06),
        (0, 18, 19, 7.6, -math.pi * 0.50, 0.28, 0.00),
    ]
    for ox, oy, plen, pw, ang, b_p, curl in front_specs:
        _draw_lotus_petal(c, cx + ox * s, cy + oy * s, plen * s, pw * s, ang, "chaos_lotus", MAT_WEAPON_JADE, bias=b_p, curl=curl, vein_col=CHAOS_STAR_WHITE, tip_glow=CHAOS_IRID_GOLD)

    # Signature 1px Prismatic Iridescent Chaos Edge tracing the blossom silhouette!
    _apply_chaos_irid_edge(c, cx, cy, s, mode="all")


def build_chaos_green_lotus() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_chaos(
        _draw_chaos_green_lotus_object,
        card_cx=48, card_cy=57, card_s=1.05, icon_cx=32, icon_cy=33, icon_s=0.83,
        card_accents=[(18, 25, 3, CHAOS_IRID_CYAN), (78, 27, 3, CHAOS_IRID_VIOLET)],
        icon_accents=[(11, 13, 3, CHAOS_IRID_CYAN), (53, 14, 2, CHAOS_IRID_VIOLET)],
    )


# 22. annihilation_mill (灭世大磨 — 上下双层玄黑星纹太古石磨凌空对转，磨缝溢出星白虹彩法则弧光)
def _draw_millstone_drum(
    c: PixelCanvas,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    height: float,
    s: float,
    is_upper: bool,
) -> None:
    """Renders a monumental carved obsidian-starlight cylindrical primordial millstone drum."""
    cb = RAMPS["chaos_bell"]
    # Cylindrical vertical side wall polygon
    wall_pts = [
        (cx - rx, cy),
        (cx + rx, cy),
        (cx + rx, cy + height),
        (cx + rx * 0.70, cy + height + ry * 0.72),
        (cx, cy + height + ry),
        (cx - rx * 0.70, cy + height + ry * 0.72),
        (cx - rx, cy + height),
    ]
    x0, x1, y0, y1, mask = c._rasterize_polygon(wall_pts)
    yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
    nx_m = np.clip((xx - cx) / max(2.0, rx), -1.0, 1.0)
    # Cylindrical obsidian stone shading + vertical carved grinding tooth flutes!
    flutes = np.sin(nx_m * math.pi * 10.0) * 0.10
    val = 0.22 - nx_m * 0.16 + 0.34 * np.exp(-((nx_m + 0.46) / 0.18) ** 2) + 0.18 * np.exp(-((nx_m - 0.85) / 0.15) ** 2) + flutes
    cols = c._sample_ramp_grid("chaos_bell", val, y0, y1, x0, x1, dither=0.05)
    padded = np.pad(mask, 1, mode="constant", constant_values=False)
    interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
    cols[mask & ~interior] = RAMP_ARRAYS["chaos_bell"][0]
    c._write_masked_region(y0, y1, x0, x1, mask, cols, 255, MAT_GOLD)

    # Crisp star-white engraved archaic law-band & grinding notches along drum perimeter
    for i in range(-8, 9, 2):
        frac = i / 9.0
        px = cx + frac * rx * 0.94
        py_mid = cy + height * 0.54 + math.sqrt(max(0.0, 1.0 - frac * frac)) * ry * 0.85
        col_g = CHAOS_STAR_WHITE if frac < 0.1 else cb[3]
        c.px(int(round(px)), int(round(py_mid)), col_g, MAT_CRYSTAL)
        c.px(int(round(px)), int(round(py_mid + 1.5 * s)), cb[0], MAT_GOLD)

    # Top flat beveled millstone face
    c.fill_shaded_ellipse(cx, cy, rx, ry, "chaos_bell", mat=MAT_GOLD, outline=True, metallic=True, light_bias=(0.06 if is_upper else -0.14), dither=0.05)
    # Inner carved bevel lip
    c.fill_shaded_ellipse(cx, cy, rx * 0.82, ry * 0.78, "chaos_void", mat=MAT_CLOTH, outline=True, light_bias=-0.22, dither=0.04)

    if is_upper:
        # Carved Star-White Celestial Spiral & Bagua Law Grooves across the top millstone face!
        c.draw_bagua_halo(cx, cy, rx * 0.78, rx * 0.54, "chaos_bell", mat=MAT_EMISSIVE, spokes=8, alpha=215, squash_y=ry / max(1.0, rx))
        # Central glowing Mill-Eye Funnel Vortex (磨眼!)
        c.fill_shaded_ellipse(cx, cy, rx * 0.24, ry * 0.30, "chaos_void", mat=MAT_CLOTH, outline=True, light_bias=-0.46)
        c.draw_radial_glow(cx, cy, 7.5 * s, CHAOS_IRID_VIOLET, 0.55, mat=MAT_EMISSIVE, rings=3)
        c.fill_shaded_ellipse(cx, cy, rx * 0.12, ry * 0.16, "chaos_bell", mat=MAT_EMISSIVE, outline=False, light_bias=0.45)
        c.px(int(round(cx)), int(round(cy)), CHAOS_STAR_WHITE, MAT_EMISSIVE)


def _draw_annihilation_mill_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    # Abyssal annihilation gravity halo beneath the floating twin millstones
    c.draw_bagua_halo(cx, cy + 25 * s, 29 * s, 25 * s, "chaos_bell", mat=MAT_BG_DHARMA, spokes=8, alpha=145, squash_y=0.30)

    c.set_fg(True)

    # 1. Lower Millstone Drum (下磨盘 — brought tighter to upper drum for dramatic razor grinding gap!)
    _draw_millstone_drum(c, cx, cy + 5.0 * s, 23.2 * s, 7.8 * s, 12.2 * s, s, is_upper=False)

    # Counter-clockwise swirling star-cyan motion trail around lower drum
    c.draw_bezier_ribbon(
        (cx + 25 * s, cy + 16 * s), (cx + 10 * s, cy + 25 * s), (cx - 12 * s, cy + 25 * s), (cx - 25 * s, cy + 14 * s),
        1.25 * s, 0.55 * s, "chaos_bell", mat=MAT_EMISSIVE, outline=False, bias=0.34, alpha=205,
    )

    # 2. TIGHT RAZOR-BLAZING GRINDING SEAM (深邃磨缝迸发星白虹彩法则弧光 — NO bulky white block!)
    seam_y = cy + 2.8 * s
    c.draw_radial_glow(cx, seam_y + 1.5 * s, 24 * s, CHAOS_IRID_CYAN, 0.36, mat=MAT_BG_GLOW, rings=5)
    # Dark obsidian shadow recess inside the gap + crisp thin blinding star-white & prismatic arc right on the lip!
    c.fill_shaded_ellipse(cx, seam_y + 1.5 * s, 22.8 * s, 5.2 * s, "chaos_void", mat=MAT_CLOTH, outline=False, light_bias=-0.46)
    irid = (CHAOS_IRID_CYAN, CHAOS_STAR_WHITE, CHAOS_IRID_VIOLET, CHAOS_IRID_GOLD)
    for ix in range(-int(23.5 * s), int(23.5 * s) + 1):
        frac = ix / max(1.0, 23.5 * s)
        ey = seam_y + 1.2 * s + math.sqrt(max(0.0, 1.0 - min(1.0, frac * frac))) * 6.4 * s
        col_i = irid[int((ix + 30) / 4) % 4]
        c.px(int(round(cx + ix)), int(round(ey - 1)), col_i, MAT_EMISSIVE)
        c.px(int(round(cx + ix)), int(round(ey)), CHAOS_STAR_WHITE, MAT_EMISSIVE)
        c.px(int(round(cx + ix)), int(round(ey + 1)), col_i, MAT_WEAPON_EDGE)

    # 3. Upper Millstone Drum (上磨盘) hovering tight & counter-rotated right above the blazing seam!
    _draw_millstone_drum(c, cx, cy - 13.5 * s, 22.6 * s, 7.6 * s, 11.8 * s, s, is_upper=True)

    # Sculpted Protruding Obsidian-Silver Turning Handle / Lug (磨柄) on upper-left rim
    c.draw_capsule(cx - 21.0 * s, cy - 7.5 * s, cx - 26.8 * s, cy - 11.0 * s, 2.3 * s, 2.0 * s, "chaos_bell", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.16)
    c.fill_shaded_ellipse(cx - 27.0 * s, cy - 11.3 * s, 2.4 * s, 2.4 * s, "chaos_bell", mat=MAT_CRYSTAL, outline=True, light_bias=0.34)
    c.px(int(round(cx - 27.2 * s)), int(round(cy - 11.9 * s)), CHAOS_STAR_WHITE, MAT_EMISSIVE)

    # 4. Erupting Jagged Prismatic Law Lightning Arcs shooting fiercely out of the tight grinding seam!
    c.draw_jagged_crack(
        [(cx - 20 * s, seam_y + 2 * s), (cx - 25 * s, seam_y - 1 * s), (cx - 28 * s, seam_y + 4 * s)],
        1.1 * s, "chaos_bell", glow_col=CHAOS_IRID_CYAN, mat=MAT_EMISSIVE,
    )
    c.draw_jagged_crack(
        [(cx + 20 * s, seam_y + 2 * s), (cx + 25 * s, seam_y - 1 * s), (cx + 28 * s, seam_y + 4 * s)],
        1.1 * s, "chaos_bell", glow_col=CHAOS_IRID_VIOLET, mat=MAT_EMISSIVE,
    )
    c.draw_jagged_crack(
        [(cx - 9 * s, seam_y + 7 * s), (cx - 2 * s, seam_y + 5.5 * s), (cx + 6 * s, seam_y + 7.5 * s)],
        0.95 * s, "chaos_bell", glow_col=CHAOS_IRID_GOLD, mat=MAT_EMISSIVE,
    )
    # Clockwise starlight rotation-motion trail curving across the upper stone!
    c.draw_bezier_ribbon(
        (cx - 23 * s, cy - 17 * s), (cx - 8 * s, cy - 26 * s), (cx + 12 * s, cy - 25 * s), (cx + 24 * s, cy - 15 * s),
        1.25 * s, 0.55 * s, "chaos_bell", mat=MAT_EMISSIVE, outline=False, bias=0.34, alpha=210,
    )

    _apply_chaos_irid_edge(c, cx, cy, s, mode="lit")


def build_annihilation_mill() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_chaos(
        _draw_annihilation_mill_object,
        card_cx=48, card_cy=57, card_s=1.05, icon_cx=32, icon_cy=33, icon_s=0.83,
        card_accents=[(17, 25, 3, CHAOS_IRID_VIOLET), (79, 28, 3, CHAOS_IRID_CYAN)],
        icon_accents=[(11, 13, 2, CHAOS_IRID_VIOLET), (53, 15, 3, CHAOS_IRID_CYAN)],
    )


# 23. jade_disc_fate (造化玉碟 — 功德! 悬于归墟星穹的星白裂纹天道玉碟，三千大道符文环绕)
def _draw_jade_disc_fate_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    # Cosmic Dao radiance pouring from the center aperture
    c.draw_radial_glow(cx, cy, 29 * s, CHAOS_IRID_CYAN, 0.34, mat=MAT_BG_GLOW, rings=5)
    c.draw_radial_glow(cx, cy, 13 * s, CHAOS_STAR_WHITE, 0.56, mat=MAT_EMISSIVE, rings=4)

    # 1. Outer Orbiting Ring of 3,000 Great Dao Runes (三千大道符文环绕!)
    # Delicate concentric cosmic script orbit + crisp 1-2px luminous floating Dao rune glyphs
    r_orbit = 25.8 * s
    irid_merit = (CHAOS_STAR_WHITE, CHAOS_IRID_CYAN, CHAOS_IRID_VIOLET, MERIT_GOLD)
    for k in range(24):
        ang = (k / 24.0) * 2.0 * math.pi
        # Leave small breathing clearance near top-right merit badge on cards
        if s >= 0.95 and math.cos(ang) > 0.45 and math.sin(ang) < -0.45:
            continue
        rx = cx + math.cos(ang) * r_orbit
        ry = cy + math.sin(ang) * r_orbit
        col_r = irid_merit[k % 4]
        ix, iy = int(round(rx)), int(round(ry))
        c.px(ix, iy, col_r, MAT_EMISSIVE)
        # Alternate tiny vertical/horizontal Daoist rune strokes so they read as sacred runes!
        if k % 3 == 0:
            c.px(ix + 1, iy, CHAOS_STAR_WHITE, MAT_EMISSIVE)
            c.px(ix, iy + 1, col_r, MAT_EMISSIVE)
        elif k % 3 == 1:
            c.px(ix - 1, iy, col_r, MAT_EMISSIVE)
            c.px(ix, iy - 1, CHAOS_STAR_WHITE, MAT_EMISSIVE)

    c.set_fg(True)

    # 2. Iconic Shattered Celestial Jade Bi-Disc (星白裂纹天道玉碟 — grander museum presence!)
    r_out = 22.4 * s
    r_in = 7.2 * s
    x0 = max(0, int(cx - r_out - 4))
    x1 = min(c.w - 1, int(cx + r_out + 4))
    y0 = max(0, int(cy - r_out - 4))
    y1 = min(c.h - 1, int(cy + r_out + 4))
    yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]

    # Define 3 crisp primordial fracture angles splitting the disc (iconic shattered Creation relic!)
    # Sector A (upper-left shard) floats slightly offset by (-1.6*s, -1.6*s)!
    def disc_eval(gx: np.ndarray, gy: np.ndarray, ox: float, oy: float, sector_filter: Callable[[np.ndarray], np.ndarray]) -> None:
        dx = gx - (cx + ox)
        dy = gy - (cy + oy)
        d = np.hypot(dx, dy)
        ang = np.arctan2(dy, dx)
        # Slight organic ancient-stone rim undulation
        ro_mod = r_out + np.sin(ang * 6.0) * 0.45 * s
        in_ring = (d >= r_in) & (d <= ro_mod) & sector_filter(ang)
        if not np.any(in_ring):
            return
        # Beveled translucent celestial jade shading (bright beveled outer & inner rims + deep star-slate body!)
        t_rad = (d - r_in) / max(1.0, r_out - r_in)
        nx_d = dx / max(1.0, r_out)
        ny_d = dy / max(1.0, r_out)
        ndotl = nx_d * -0.58 + ny_d * -0.64
        bevel_edge = np.exp(-((t_rad - 0.08) / 0.12) ** 2) * 0.34 + np.exp(-((t_rad - 0.92) / 0.12) ** 2) * 0.32
        # Subtle concentric celestial Dao grooves engraved into the jade face
        groove = np.where((np.abs(t_rad - 0.35) < 0.04) | (np.abs(t_rad - 0.68) < 0.04), -0.14, 0.0)
        val = 0.36 + ndotl * 0.32 + bevel_edge + groove
        cols = c._sample_ramp_grid("chaos_jade", val, y0, y1, x0, x1, dither=0.05)
        pad_r = np.pad(in_ring, 1, mode="constant", constant_values=False)
        intr = pad_r[1:-1, 1:-1] & pad_r[:-2, 1:-1] & pad_r[2:, 1:-1] & pad_r[1:-1, :-2] & pad_r[1:-1, 2:]
        cols[in_ring & ~intr] = RAMP_ARRAYS["chaos_jade"][0]
        c._write_masked_region(y0, y1, x0, x1, in_ring, cols, 255, MAT_CRYSTAL)

    # Main body (angles outside [-2.65, -1.25])
    disc_eval(xx, yy, 0.0, 0.0, lambda a: ~((a > -2.62) & (a < -1.22)))
    # Detached levitating upper-left celestial shard (shifted cleanly by -1.8*s, -1.8*s!)
    disc_eval(xx, yy, -1.8 * s, -1.8 * s, lambda a: (a > -2.56) & (a < -1.28))

    # 3. Engraved Star-White Bagua / Dao Trigrams around the jade face
    c.draw_bagua_halo(cx, cy, 16.5 * s, 11.2 * s, "chaos_bell", mat=MAT_EMISSIVE, spokes=8, alpha=210)

    # 4. Luminous Star-White & Iridescent Celestial Cracklines (星白裂纹) stitching the Creation fissures!
    cracks = [
        # Fracture 1 (upper-left cleft)
        [(cx - 5.5 * s, cy - 3.5 * s), (cx - 11.5 * s, cy - 8.5 * s), (cx - 18.5 * s, cy - 11.5 * s)],
        # Fracture 2 (upper-mid cleft)
        [(cx + 1.5 * s, cy - 6.8 * s), (cx + 4.5 * s, cy - 12.5 * s), (cx + 7.2 * s, cy - 19.5 * s)],
        # Fracture 3 (lower-right branching hairline crack!)
        [(cx + 5.2 * s, cy + 4.8 * s), (cx + 10.5 * s, cy + 8.5 * s), (cx + 13.5 * s, cy + 14.5 * s), (cx + 17.5 * s, cy + 12.0 * s)],
        # Fracture 4 (lower-left fine fracture)
        [(cx - 4.0 * s, cy + 5.8 * s), (cx - 7.5 * s, cy + 12.0 * s), (cx - 12.5 * s, cy + 16.5 * s)],
    ]
    for ci, cpts in enumerate(cracks):
        gcol = (CHAOS_IRID_CYAN, CHAOS_IRID_VIOLET, MERIT_GOLD, CHAOS_IRID_CYAN)[ci]
        for i in range(len(cpts) - 1):
            p0, p1 = cpts[i], cpts[i + 1]
            c.line(int(round(p0[0])), int(round(p0[1])), int(round(p1[0])), int(round(p1[1])), CHAOS_STAR_WHITE, MAT_EMISSIVE)
            c.px(int(round(p0[0] + 1)), int(round(p0[1])), gcol, MAT_WEAPON_EDGE)

    # Radiant Central Dao-Eye Core (center opening glowing star-white & Xuanhuang gold!)
    c.draw_sparkle_stars([(int(round(cx)), int(round(cy)), 3)], MERIT_GOLD, mat=MAT_EMISSIVE)

    # Signature 1px Prismatic Iridescent Rim around both outer edge & detached shard!
    _apply_chaos_irid_edge(c, cx, cy, s, mode="all")


def build_jade_disc_fate() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_chaos(
        _draw_jade_disc_fate_object,
        card_cx=47, card_cy=58, card_s=1.04, icon_cx=32, icon_cy=33, icon_s=0.83,
        is_merit=True,
        card_accents=[(17, 24, 3, CHAOS_IRID_CYAN), (79, 86, 3, MERIT_GOLD)],
        icon_accents=[(11, 13, 2, CHAOS_IRID_CYAN), (53, 50, 2, MERIT_GOLD)],
    )


# 24. hongmeng_ruler (鸿蒙量天尺 — 功德! 玄黑镶星白刻度与玄黄瑞气的无上功德量天直尺！)
def _draw_hongmeng_ruler_object(c: PixelCanvas, cx: float, cy: float, s: float = 1.0) -> None:
    # Tilted heroically top-left (-11, -28) to bottom-right (+11, +28) so top-right 功 badge sits 100% unobstructed!
    p_top = (cx - 11.0 * s, cy - 27.5 * s)
    p_bot = (cx + 11.0 * s, cy + 27.5 * s)
    dx, dy = p_bot[0] - p_top[0], p_bot[1] - p_top[1]
    ln = max(1.0, math.hypot(dx, dy))
    ux, uy = dx / ln, dy / ln  # points down-right along ruler length
    nx, ny = -uy, ux           # points up-right perpendicular to ruler

    # Warm Xuanhuang merit & cosmic starlight glow around the ruler
    c.draw_radial_glow(cx, cy, 27 * s, MERIT_GOLD, 0.36, mat=MAT_BG_GLOW, rings=5)

    c.set_fg(True)

    # 1. Rear helical coil of Xuanhuang Merit Auspicious Qi (玄黄瑞气) passing BEHIND the ruler!
    c.draw_bezier_ribbon(
        (cx - 21 * s, cy + 16 * s), (cx - 24 * s, cy - 2 * s), (cx + 14 * s, cy - 12 * s), (cx + 21 * s, cy - 20 * s),
        2.3 * s, 1.0 * s, "chaos_merit_qi", mat=MAT_EMISSIVE, outline=False, bias=0.22, alpha=215,
    )
    c.draw_bezier_ribbon(
        (cx - 19 * s, cy - 6 * s), (cx - 12 * s, cy - 25 * s), (cx + 12 * s, cy - 16 * s), (cx + 20 * s, cy + 4 * s),
        1.5 * s, 0.8 * s, "chaos_bell", mat=MAT_FG_DHARMA, outline=False, bias=0.30, alpha=190,
    )

    # 2. Cosmic Top Suspension Ring at ruler apex
    ring_cx, ring_cy = p_top[0] - ux * 3.8 * s, p_top[1] - uy * 3.8 * s
    c.fill_shaded_ellipse(ring_cx, ring_cy, 4.0 * s, 4.0 * s, "chaos_bell", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, light_bias=0.26)
    c.fill_shaded_ellipse(ring_cx, ring_cy, 1.8 * s, 1.8 * s, "chaos_void", mat=MAT_SKY, outline=False, light_bias=-0.46)

    # 3. Monumental Beveled Obsidian Monolith Ruler Body (玄黑量天直尺 — bolder measuring edge!)
    w_half = 6.5 * s
    # Split cleanly along central longitudinal bevel ridge into 2 crisp 3D facets!
    # Left-lower facet (measuring scale side — lit star-slate obsidian!)
    left_facet = [
        (p_top[0], p_top[1]),
        (p_top[0] - nx * w_half, p_top[1] - ny * w_half),
        (p_bot[0] - nx * w_half, p_bot[1] - ny * w_half),
        (p_bot[0], p_bot[1]),
    ]
    # Right-upper facet (deep Guixu abyssal obsidian!)
    right_facet = [
        (p_top[0], p_top[1]),
        (p_bot[0], p_bot[1]),
        (p_bot[0] + nx * w_half, p_bot[1] + ny * w_half),
        (p_top[0] + nx * w_half, p_top[1] + ny * w_half),
    ]
    c.fill_shaded_polygon(left_facet, "chaos_bell", mat=MAT_GOLD, outline=True, metallic=True, bias=0.06, dither=0.05)
    c.fill_shaded_polygon(right_facet, "chaos_void", mat=MAT_GOLD, outline=True, metallic=True, bias=-0.10, dither=0.05)

    # Sculpted Star-Silver & Xuanhuang Gold Cloud-Scroll End Caps (尺首 / 尺尾包金!)
    for ep, sgn_e in ((p_top, 1.0), (p_bot, -1.0)):
        cap = [
            (ep[0] - nx * (w_half + 0.8 * s), ep[1] - ny * (w_half + 0.8 * s)),
            (ep[0] + nx * (w_half + 0.8 * s), ep[1] + ny * (w_half + 0.8 * s)),
            (ep[0] + ux * sgn_e * 5.2 * s + nx * (w_half + 0.5 * s), ep[1] + uy * sgn_e * 5.2 * s + ny * (w_half + 0.5 * s)),
            (ep[0] + ux * sgn_e * 5.2 * s - nx * (w_half + 0.5 * s), ep[1] + uy * sgn_e * 5.2 * s - ny * (w_half + 0.5 * s)),
        ]
        c.fill_shaded_polygon(cap, "chaos_merit_qi", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.18, dither=0.04)

    # Crisp Star-White Central Spine Bevel & Archaic Xuanhuang Measurement Nodes
    c.line(int(round(p_top[0] + ux * 5 * s)), int(round(p_top[1] + uy * 5 * s)), int(round(p_bot[0] - ux * 5 * s)), int(round(p_bot[1] - uy * 5 * s)), CHAOS_STAR_WHITE, MAT_WEAPON_EDGE)
    for k_node in range(1, 7):
        t = 0.14 + (k_node / 7.0) * 0.72
        nx_p = p_top[0] + dx * t + nx * 2.5 * s
        ny_p = p_top[1] + dy * t + ny * 2.5 * s
        c.px(int(round(nx_p)), int(round(ny_p)), MERIT_GOLD if k_node % 2 == 0 else CHAOS_IRID_CYAN, MAT_EMISSIVE)

    # 4. ULTRA-CRISP STAR-WHITE HEAVEN-MEASURING GRADUATION TICKS (星白刻度!) along left edge!
    for i_tick in range(1, 16):
        t = 0.11 + (i_tick / 16.0) * 0.78
        is_major = (i_tick % 3 == 0)
        ex = p_top[0] + dx * t - nx * (w_half - 0.5 * s)
        ey = p_top[1] + dy * t - ny * (w_half - 0.5 * s)
        t_len = (4.2 if is_major else 2.2) * s
        ix = ex + nx * t_len
        iy = ey + ny * t_len
        t_col = CHAOS_STAR_WHITE if is_major else CHAOS_IRID_CYAN
        c.line(int(round(ex)), int(round(ey)), int(round(ix)), int(round(iy)), t_col, MAT_EMISSIVE)
        if is_major:
            c.px(int(round(ix + nx * 0.8 * s)), int(round(iy + ny * 0.8 * s)), MERIT_GOLD, MAT_EMISSIVE)

    # 5. Foreground Coiling Xuanhuang Merit Auspicious Qi Ribbon (玄黄瑞气盘绕尺身!) passing IN FRONT!
    c.draw_bezier_ribbon(
        (cx - 21 * s, cy + 16 * s), (cx - 10 * s, cy + 25 * s), (cx + 12 * s, cy + 14 * s), (cx + 22 * s, cy + 2 * s),
        2.4 * s, 1.2 * s, "chaos_merit_qi", mat=MAT_EMISSIVE, outline=False, bias=0.28, alpha=230,
    )
    c.draw_bezier_ribbon(
        (cx - 19 * s, cy - 5 * s), (cx - 5 * s, cy + 5 * s), (cx + 12 * s, cy - 3 * s), (cx + 20 * s, cy - 15 * s),
        1.9 * s, 0.9 * s, "chaos_merit_qi", mat=MAT_EMISSIVE, outline=False, bias=0.32, alpha=220,
    )
    # Intertwining 1px iridescent cyan-violet cosmic thread accent
    c.draw_bezier_ribbon(
        (cx - 18 * s, cy + 13 * s), (cx - 6 * s, cy + 20 * s), (cx + 11 * s, cy + 11 * s), (cx + 20 * s, cy - 2 * s),
        0.9 * s, 0.5 * s, "chaos_bell", mat=MAT_WEAPON_EDGE, outline=False, bias=0.40, alpha=210,
    )

    c.draw_sparkle_stars(
        [
            (int(round(p_top[0] - 5 * s)), int(round(p_top[1] - 2 * s)), 2),
            (int(round(cx - 18 * s)), int(round(cy + 14 * s)), 2),
            (int(round(cx + 20 * s)), int(round(cy + 2 * s)), 2),
        ],
        MERIT_GOLD,
        mat=MAT_EMISSIVE,
    )

    # Signature 1px Prismatic Iridescent Chaos Edge along ruler monolith!
    _apply_chaos_irid_edge(c, cx, cy, s, mode="upper_left")


def build_hongmeng_ruler() -> tuple[PixelCanvas, PixelCanvas]:
    return _wrap_chaos(
        _draw_hongmeng_ruler_object,
        card_cx=48, card_cy=57, card_s=1.05, icon_cx=32, icon_cy=33, icon_s=0.83,
        is_merit=True,
        card_accents=[(16, 28, 3, CHAOS_IRID_CYAN), (76, 86, 3, MERIT_GOLD)],
        icon_accents=[(12, 16, 2, CHAOS_IRID_CYAN), (52, 48, 2, MERIT_GOLD)],
    )


# ==============================================================================
# COMPLETE 24-TREASURE REGISTRY (4 TIERS x 6 TREASURES, EXACT src/data/treasures.ts ORDER)
# ==============================================================================

# Tuple: (id, tier, path, is_merit, label, builder_fn)
ALL_TREASURES: list[tuple[str, str, str, bool, str, Callable[[], tuple[PixelCanvas, PixelCanvas]]]] = [
    # Row 1: 后天灵宝 (POSTNATAL) — 6 pieces, STRICT B=0
    ("fantian_yin",        "postnatal", "martial",  False, "番天印",         build_fantian_yin),
    ("jin_jiao_scissors",  "postnatal", "martial",  False, "金蛟剪",         build_jin_jiao_scissors),
    ("feng_huo_banner",    "postnatal", "immortal", False, "聚仙风火旗",     build_feng_huo_banner),
    ("zi_jin_gourd",       "postnatal", "immortal", False, "紫金红葫芦",     build_zi_jin_gourd),
    ("huang_jin_rope",     "postnatal", "mystic",   False, "捆仙绳",         build_huang_jin_rope),
    ("yu_jing_bottle",     "postnatal", "mystic",   False, "玉净瓶",         build_yu_jing_bottle),
    # Row 2: 先天灵宝 (INNATE) — 6 pieces
    ("xuanyuan_sword",     "innate",    "martial",  True,  "轩辕夏禹剑[功]", build_xuanyuan_sword),
    ("jin_gang_zhuo",      "innate",    "martial",  False, "金刚琢",         build_jin_gang_zhuo),
    ("dinghai_pearls",     "innate",    "immortal", False, "定海神珠",       build_dinghai_pearls),
    ("ba_jiao_fan",        "innate",    "immortal", False, "太阴芭蕉扇",     build_ba_jiao_fan),
    ("luo_shu_hetu",       "innate",    "mystic",   False, "河图洛书",       build_luo_shu_hetu),
    ("ren_shen_branch",    "innate",    "mystic",   False, "人参果灵枝",     build_ren_shen_branch),
    # Row 3: 先天至宝 (SUPREME) — 6 pieces
    ("shi_shen_spear",     "supreme",   "martial",  False, "弑神枪",         build_shi_shen_spear),
    ("qian_kun_ding",      "supreme",   "martial",  False, "乾坤鼎",         build_qian_kun_ding),
    ("zhuxian_sword_map",  "supreme",   "immortal", False, "诛仙剑图",       build_zhuxian_sword_map),
    ("pangu_banner",       "supreme",   "immortal", False, "盘古幡",         build_pangu_banner),
    ("merit_golden_lotus", "supreme",   "mystic",   True,  "功德金莲[功]",   build_merit_golden_lotus),
    ("taiji_scroll",       "supreme",   "mystic",   True,  "太极图[功]",     build_taiji_scroll),
    # Row 4: 混沌至宝 (CHAOS) — 6 pieces
    ("chaos_bell",         "chaos",     "martial",  False, "混沌钟",         build_chaos_bell),
    ("kaiti_axe",          "chaos",     "martial",  False, "开天斧",         build_kaiti_axe),
    ("chaos_green_lotus",  "chaos",     "immortal", False, "混沌青莲",       build_chaos_green_lotus),
    ("annihilation_mill",  "chaos",     "immortal", False, "灭世大磨",       build_annihilation_mill),
    ("jade_disc_fate",     "chaos",     "mystic",   True,  "造化玉碟[功]",   build_jade_disc_fate),
    ("hongmeng_ruler",     "chaos",     "mystic",   True,  "鸿蒙量天尺[功]", build_hongmeng_ruler),
]

BENCHMARK_4_IDS = ("fantian_yin", "dinghai_pearls", "merit_golden_lotus", "chaos_bell")


def _plate_pair(plate: Image.Image, tier: str, merit: bool, ground: Image.Image) -> tuple[PixelCanvas, PixelCanvas]:
    """Print both fixed pixel grids from the same transparent battle plate."""
    bounds = plate.getbbox()
    assert bounds and min(bounds[0], bounds[1], plate.width - bounds[2], plate.height - bounds[3]) >= 2
    subject = plate.crop(bounds)

    def print_subject(c: PixelCanvas, _x: float, _y: float, _scale: float) -> None:
        icon = c.w == ICON_W
        # Leave room for the ink outline, the parallax guard and the 功 seal.
        max_w, max_h = (58, 58) if icon else (74, 74 if merit else 86)
        scale = min(max_w / subject.width, max_h / subject.height)
        w, h = round(subject.width * scale), round(subject.height * scale)
        x = (c.w - w) // 2
        y = (c.h - h) // 2 + (6 if merit and not icon else 0)
        box = np.s_[y:y + h, x:x + w]
        # RGBA resampling in Pillow uses premultiplied channels. Snap coverage
        # only at the final pixel grid so holes and narrow handles stay clear.
        tile = np.asarray(subject.resize((w, h), Image.Resampling.LANCZOS))
        inside = tile[:, :, 3] >= 112
        c.fg[box] = inside
        c.rgb[box][inside, :3] = tile[inside, :3]
        c.rgb[box][inside, 3] = 255

        # Separate the polished warm metal from jade, violet and cool enamel.
        # Only the brightest glints emit. Matte postnatal cards never emit.
        r, g, b = tile[inside, :3].astype(np.float32).T
        shine = np.maximum.reduce([r, g, b])
        enamel = (g > r) | (b > r)
        # Pale paper and white jade already carry highlights in the source.
        # Keep the diagonal foil sweep from obscuring the star map.
        pale = np.minimum.reduce([r, g, b])
        shine *= np.clip((182 - pale) / 55, .16, 1)
        c.mat[box][inside] = np.column_stack((
            np.where(enamel, .16, .83) * shine, np.where(enamel, .82, .11) * shine,
            np.clip((pale - 212) * 1.4, 0, 60), np.full_like(r, 236),
        )).astype(np.uint8)

    if tier == "postnatal":
        card, icon = _wrap_postnatal(print_subject)
    else:
        wrapper = {"innate":_wrap_innate, "supreme":_wrap_supreme, "chaos":_wrap_chaos}[tier]
        card, icon = wrapper(print_subject, is_merit=merit)
    # Replace only the distant sky once the outline, star flares, rails and
    # 功 seal occupy their final layers. Keep every near pixel bit-exact.
    inset = np.s_[8:-8, 8:-8]
    sky = card.mat[inset][:, :, 3] < 100
    if merit:
        sky[:14, 67:] = False
    colors = np.asarray(ground)
    card.rgb[inset][sky] = colors[sky]
    card.mat[inset][sky] = MAT_SKY
    points = sky & (colors[:, :, :3].max(axis=2) >= 154)
    card.mat[inset][points] = (31, 32, 0, 43)
    return card, icon


def build_all() -> None:
    OUT_ASSETS.mkdir(parents=True, exist_ok=True)
    OUT_ICONS.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    cols_n = 6
    rows_n = 4
    pad = 2
    assert len(ALL_TREASURES) == cols_n * rows_n == 24

    # Compact 6x4 Cards block on top + 6x4 Transparent Icons block below (590 x 722!)
    atlas_w = cols_n * (CARD_W + pad) + pad
    cards_block_h = rows_n * (CARD_H + pad)
    icons_block_h = rows_n * (ICON_H + pad)
    atlas_h = pad + cards_block_h + icons_block_h

    color_atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    mask_atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames: dict[str, dict] = {}

    cards_col: dict[str, Image.Image] = {}
    cards_msk: dict[str, Image.Image] = {}
    icons_col: dict[str, Image.Image] = {}
    icons_msk: dict[str, Image.Image] = {}

    merit_ids_verified: list[str] = []
    postnatal_b_max: dict[str, tuple[int, int]] = {}

    plates = Image.open(PLATE_SOURCE)
    assert plates.size == (6*256, 4*256) and plates.mode == "RGBA"
    # Seven reusable scenes in the unused space to the right of the 64px
    # icons. Keep the 48 public UVs and the atlas dimensions fixed.
    fields = json.loads((PROJECT_ROOT / "src/ui/cardGrounds.json").read_text(encoding="utf-8"))
    assert (fields["width"], fields["height"]) == (atlas_w, atlas_h)
    grounds = {}
    for key, rect in fields["scenes"].items():
        x, y, w, h = (rect[k] for k in ("x", "y", "w", "h"))
        assert x >= pad + cols_n*(ICON_W + pad) and y >= cards_block_h + pad
        assert x + w < atlas_w and y + h < atlas_h
        assert not color_atlas.crop((x-1,y-1,x+w+1,y+h+1)).getbbox()
        grounds[key] = paint_ground(key, w, h)
        color_atlas.paste(grounds[key], (x, y))
    for idx, (tid, tier, _path, is_merit, label, _study) in enumerate(ALL_TREASURES):
        r = idx // cols_n
        col_i = idx % cols_n

        x, y = col_i * 256, r * 256
        card_c, icon_c = _plate_pair(plates.crop((x, y, x + 256, y + 256)), tier, is_merit, grounds[tier])
        c_img, c_msk = card_c.to_images()
        i_img, i_msk = icon_c.to_images()

        # --- STRICT PROGRAMMATIC QUALITY ASSURANCE ---
        c_msk_arr = np.array(c_msk)
        i_msk_arr = np.array(i_msk)
        if tier == "postnatal":
            cb_max = int(c_msk_arr[:, :, 2].max())
            ib_max = int(i_msk_arr[:, :, 2].max())
            postnatal_b_max[tid] = (cb_max, ib_max)
            assert cb_max == 0 and ib_max == 0, f"Postnatal {tid} violated B=0! card={cb_max}, icon={ib_max}"

        # Verify merit badge (#FCEBA6) presence in top-right badge box [x=73..91, y=5..22]
        c_rgb_arr = np.array(c_img)
        badge_patch = c_rgb_arr[5:23, 73:91, :3]
        merit_px = int(np.sum((badge_patch[:, :, 0] == MERIT_GOLD[0]) & (badge_patch[:, :, 1] == MERIT_GOLD[1]) & (badge_patch[:, :, 2] == MERIT_GOLD[2])))
        if is_merit:
            assert merit_px >= 60, f"Merit treasure {tid} missing crisp 功 badge! merit_px={merit_px}"
            merit_ids_verified.append(tid)
        else:
            assert merit_px < 10, f"Non-merit treasure {tid} unexpectedly has merit gold badge pixels ({merit_px})!"

        # Verify standalone 64x64 transparent icon coverage & non-empty silhouette
        i_alpha = np.array(i_img)[:, :, 3]
        assert not (i_alpha[:2].any() or i_alpha[-2:].any() or i_alpha[:, :2].any() or i_alpha[:, -2:].any()), f"{tid} clipped"
        occ = float(np.mean(i_alpha > 0))
        assert 0.14 <= occ <= 0.86, f"Icon {tid} ({label}) unexpected coverage {occ:.2%}"

        cards_col[tid] = c_img
        cards_msk[tid] = c_msk
        icons_col[tid] = i_img
        icons_msk[tid] = i_msk

        # Paste card into 6x4 top grid
        cx = pad + col_i * (CARD_W + pad)
        cy = pad + r * (CARD_H + pad)
        color_atlas.paste(c_img, (cx, cy))
        mask_atlas.paste(c_msk, (cx, cy))
        frames[tid] = {
            "x": cx, "y": cy, "w": CARD_W, "h": CARD_H,
            "u0": round(cx / atlas_w, 6), "v0": round(cy / atlas_h, 6),
            "u1": round((cx + CARD_W) / atlas_w, 6), "v1": round((cy + CARD_H) / atlas_h, 6),
        }

        # Paste icon into 6x4 bottom grid
        ix = pad + col_i * (ICON_W + pad)
        iy = pad + cards_block_h + r * (ICON_H + pad)
        color_atlas.paste(i_img, (ix, iy))
        mask_atlas.paste(i_msk, (ix, iy))
        frames[f"{tid}_icon"] = {
            "x": ix, "y": iy, "w": ICON_W, "h": ICON_H,
            "u0": round(ix / atlas_w, 6), "v0": round(iy / atlas_h, 6),
            "u1": round((ix + ICON_W) / atlas_w, 6), "v1": round((iy + ICON_H) / atlas_h, 6),
        }

    # Publish only after all 24 cards and cutouts have passed validation.
    for tid, icon in icons_col.items():
        icon.save(OUT_ICONS / f"{tid}.png", optimize=True)
    color_atlas.save(OUT_ASSETS / "treasures_atlas.png", optimize=True)
    mask_atlas.save(OUT_ASSETS / "treasures_mask_atlas.png", optimize=True)
    with open(OUT_ASSETS / "treasures_atlas.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump({"width": atlas_w, "height": atlas_h, "frames": frames}, f, indent=2)

    # --------------------------------------------------------------------------
    # 1. FULL 24-TREASURE 2x COMPARISON SHEET (4 rows x 6 cols, grouped by tier!)
    # --------------------------------------------------------------------------
    scale2 = 2
    gap_x = 14
    gap_y = 20
    margin = 20
    cell_w = CARD_W * scale2
    cell_h = CARD_H * scale2
    sheet24_w = margin * 2 + cols_n * cell_w + (cols_n - 1) * gap_x
    sheet24_h = margin * 2 + rows_n * cell_h + (rows_n - 1) * gap_y
    sheet24 = Image.new("RGBA", (sheet24_w, sheet24_h), (12, 13, 19, 255))
    draw24 = ImageDraw.Draw(sheet24)

    tier_accents = [
        (62, 106, 101, 255),   # Postnatal
        (156, 92, 232, 255),   # Innate
        (217, 160, 46, 255),   # Supreme
        (124, 232, 255, 255),  # Chaos
    ]
    for r in range(rows_n):
        ry = margin + r * (cell_h + gap_y)
        # Subtle 3px tier color bar on left edge of each row
        draw24.rectangle([6, ry, 10, ry + cell_h - 1], fill=tier_accents[r])
        for col_i in range(cols_n):
            tid = ALL_TREASURES[r * cols_n + col_i][0]
            gx = margin + col_i * (cell_w + gap_x)
            card_2x = cards_col[tid].resize((cell_w, cell_h), Image.NEAREST)
            sheet24.paste(card_2x, (gx, ry))
            draw24.rectangle([gx - 1, ry - 1, gx + cell_w, ry + cell_h], outline=(42, 46, 62, 255))
    sheet24.save(PREVIEW_DIR / "treasures_all24_sheet.png")

    # --------------------------------------------------------------------------
    # 2. FULL 24-ICON 2x TRANSPARENT ICON & MASK CHECK SHEET (4 rows x 6 cols)
    # --------------------------------------------------------------------------
    ic_w = ICON_W * scale2
    ic_h = ICON_H * scale2
    ish_w = margin * 2 + cols_n * ic_w + (cols_n - 1) * gap_x
    ish_h = margin * 2 + rows_n * ic_h + (rows_n - 1) * gap_x
    ish = Image.new("RGBA", (ish_w, ish_h), (16, 17, 24, 255))
    draw_i = ImageDraw.Draw(ish)
    for r in range(rows_n):
        ry = margin + r * (ic_h + gap_x)
        draw_i.rectangle([6, ry, 10, ry + ic_h - 1], fill=tier_accents[r])
        for col_i in range(cols_n):
            tid = ALL_TREASURES[r * cols_n + col_i][0]
            gx = margin + col_i * (ic_w + gap_x)
            draw_i.rectangle([gx - 1, ry - 1, gx + ic_w, ry + ic_h], fill=(22, 24, 34, 255), outline=(48, 52, 68, 255))
            ish.alpha_composite(icons_col[tid].resize((ic_w, ic_h), Image.NEAREST), (gx, ry))
    ish.save(PREVIEW_DIR / "treasures_all24_icons_sheet.png")

    # --------------------------------------------------------------------------
    # 3. RETAIN 4x 4-TIER BENCHMARK SAMPLE SHEET
    # --------------------------------------------------------------------------
    scale4 = 4
    gap4 = 20
    margin4 = 24
    n4 = len(BENCHMARK_4_IDS)
    sheet4_w = margin4 * 2 + n4 * (CARD_W * scale4) + (n4 - 1) * gap4
    row1_h = CARD_H * scale4
    row2_h = ICON_H * scale4
    row3_h = CARD_H * 2
    sheet4_h = margin4 * 2 + row1_h + 24 + row2_h + 24 + row3_h
    sheet4 = Image.new("RGBA", (sheet4_w, sheet4_h), (14, 15, 22, 255))
    draw4 = ImageDraw.Draw(sheet4)
    for i, tid in enumerate(BENCHMARK_4_IDS):
        gx = margin4 + i * (CARD_W * scale4 + gap4)
        sheet4.paste(cards_col[tid].resize((CARD_W * scale4, CARD_H * scale4), Image.NEAREST), (gx, margin4))
        draw4.rectangle([gx - 1, margin4 - 1, gx + CARD_W * scale4, margin4 + CARD_H * scale4], outline=(48, 52, 68, 255))
        iy_s = margin4 + row1_h + 24
        ix_s = gx + (CARD_W * scale4 - ICON_W * scale4) // 2
        draw4.rectangle([ix_s - 4, iy_s - 4, ix_s + ICON_W * scale4 + 4, iy_s + ICON_H * scale4 + 4], fill=(20, 21, 30, 255), outline=(54, 58, 76, 255))
        sheet4.alpha_composite(icons_col[tid].resize((ICON_W * scale4, ICON_H * scale4), Image.NEAREST), (ix_s, iy_s))
        my_s = iy_s + row2_h + 24
        msk_arr = np.array(cards_msk[tid])
        rgb_vis = Image.fromarray(np.dstack([msk_arr[:, :, :3], np.full((CARD_H, CARD_W), 255, dtype=np.uint8)]), "RGBA")
        dep_vis = Image.fromarray(np.dstack([msk_arr[:, :, 3], msk_arr[:, :, 3], msk_arr[:, :, 3], np.full((CARD_H, CARD_W), 255, dtype=np.uint8)]), "RGBA")
        sheet4.paste(rgb_vis.resize((CARD_W * 2, CARD_H * 2), Image.NEAREST), (gx, my_s))
        sheet4.paste(dep_vis.resize((CARD_W * 2, CARD_H * 2), Image.NEAREST), (gx + CARD_W * 2, my_s))
    sheet4.save(PREVIEW_DIR / "treasure_4tiers_sample.png")

    print(f"[OK] Built ALL 24 spirit treasures -> atlas ({atlas_w}x{atlas_h}, {len(frames)} frames) + 24 standalone icons")
    print(f"[OK] Verified 6/6 Postnatal strict B=0: {postnatal_b_max}")
    print(f"[OK] Verified 5/5 Merit badge (#FCEBA6): {merit_ids_verified}")
    print(f"[OK] Exported previews: {PREVIEW_DIR / 'treasures_all24_sheet.png'} & treasures_all24_icons_sheet.png")


if __name__ == "__main__":
    build_all()
