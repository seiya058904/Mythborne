#!/usr/bin/env python3
"""
Combat Pixel Weapons, Dharma Avatars, Ground Ritual Arrays & Guardian Seal Atlas Builder (V4).
Generates crisp transparent-background pixel art sprites packed cleanly into:
  - public/assets/props_atlas.png
  - public/assets/props_atlas.json
  - output/art_preview/props_preview.png

All sprites use sharp sel-out outlines, rich hue-shifted palettes, and zero background box clutter.
"""
from __future__ import annotations

import json
import math
from pathlib import Path
from PIL import Image, ImageDraw

from pixel_lib import (
    CHAOS_IRID_CYAN,
    CHAOS_IRID_GOLD,
    CHAOS_IRID_VIOLET,
    CHAOS_STAR_WHITE,
    MAT_CLOTH,
    MAT_CRYSTAL,
    MAT_EMISSIVE,
    MAT_GOLD,
    MAT_JADE,
    MAT_SILVER,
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
    hex_rgb,
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUT_ASSETS = PROJECT_ROOT / "public" / "assets"
PREVIEW_DIR = PROJECT_ROOT / "output" / "art_preview"


def _finish_prop(c: PixelCanvas, ink: tuple[int, int, int] = (14, 10, 22), sel_out: bool = True) -> Image.Image:
    c.apply_silhouette_outline(ink=ink, sel_out=sel_out, transparent_mode=True)
    return c.to_images()[0]


# ==============================================================================
# 1. NEZHA PROPS: Wind-Fire Wheel, Fire Spear, Universe Ring, Huntian Silk
# ==============================================================================

def draw_prop_wind_fire_wheel() -> Image.Image:
    c = PixelCanvas(64, 64)
    cx, cy = 32.0, 32.0
    c.draw_radial_glow(cx, cy, 29, (255, 118, 32), 0.36, mat=None, rings=4)
    c.set_fg(True)
    # 8 Dynamic Spiraling 3-Tone Pixel Flame Tongues whipping tangentially around wheel!
    for i in range(8):
        ang = i * (2 * math.pi / 8.0)
        x0 = cx + math.cos(ang) * 14
        y0 = cy + math.sin(ang) * 14
        t_ang = ang + 0.55
        x1 = cx + math.cos(t_ang) * 26
        y1 = cy + math.sin(t_ang) * 26
        mx = cx + math.cos(ang + 0.25) * 22
        my = cy + math.sin(ang + 0.25) * 22
        c.draw_bezier_ribbon((x0, y0), (mx, my), (x1, y1), (x1 + math.cos(t_ang + 0.4) * 3, y1 + math.sin(t_ang + 0.4) * 3), 4.2, 0.9, "crimson", outline=True, dither=0.06)
        c.draw_bezier_ribbon((x0, y0), (mx, my), (x1, y1), (x1, y1), 2.5, 0.7, "flame", outline=False, dither=0.04)
    # Heavy beveled burnished bronze-gold outer wheel rim & 6 carved spokes
    c.fill_shaded_ellipse(cx, cy, 17.5, 17.5, "gold", outline=True, metallic=True, dither=0.06)
    c.fill_shaded_ellipse(cx, cy, 12.2, 12.2, "obsidian", outline=True, light_bias=-0.35)
    # Cut transparent gaps between spokes by drawing blazing inner ember core + 6 golden spokes
    for i in range(6):
        ang = i * (math.pi / 3.0)
        c.draw_capsule(cx, cy, cx + math.cos(ang) * 15, cy + math.sin(ang) * 15, 1.5, 1.2, "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(cx, cy, 5.2, 5.2, "flame", outline=True, light_bias=0.22)
    c.px(31, 31, (255, 255, 240))
    return _finish_prop(c, ink=(36, 10, 12))


def draw_prop_fire_spear() -> Image.Image:
    """Horizontal pointing-RIGHT blazing Fire-Tipped Spear (火尖枪, 96x48)."""
    c = PixelCanvas(96, 48)
    cy = 24.0
    c.draw_radial_glow(74, cy, 20, (255, 118, 36), 0.34, mat=None, rings=4)
    c.set_fg(True)
    # Long gilded crimson-gold spear haft with engraved grip bands
    c.draw_capsule(4, cy, 64, cy, 2.2, 2.2, "crimson", outline=True, metallic=True)
    for gx in (8, 24, 42, 58):
        c.fill_shaded_ellipse(gx, cy, 1.8, 3.0, "gold", outline=True, metallic=True)
    # Rear gilded spear butt finial (枪尾)
    c.fill_shaded_polygon([(2, cy), (8, cy - 3.5), (10, cy), (8, cy + 3.5)], "gold", outline=True, metallic=True)
    # Billowing Scarlet-Flame Spear Tassel (红缨) streaming dramatically back-down from socket!
    c.draw_bezier_ribbon((61, cy + 1), (52, cy + 10), (42, cy + 14), (30, cy + 12), 4.4, 1.0, "crimson", outline=True, folds=0.14)
    c.draw_bezier_ribbon((61, cy - 1), (54, cy - 8), (46, cy - 12), (37, cy - 10), 3.4, 0.9, "flame", outline=True, folds=0.10)
    # Ornate Golden Lotus Spear Collar (枪锷)
    c.fill_shaded_polygon([(59, cy - 6), (66, cy - 3), (66, cy + 3), (59, cy + 6), (62, cy)], "gold", outline=True, metallic=True)
    # Razor-sharp double-edged silver spearhead blazing with flame tongue!
    c.draw_blade(64, cy, 94, cy, 5.4, "silver", glow_edge=(255, 224, 88))
    c.draw_bezier_ribbon((66, cy - 5), (76, cy - 9), (86, cy - 6), (92, cy - 1), 1.8, 0.6, "flame", outline=False)
    c.draw_bezier_ribbon((66, cy + 5), (76, cy + 9), (86, cy + 6), (92, cy + 1), 1.8, 0.6, "flame", outline=False)
    return _finish_prop(c, ink=(34, 10, 12))


def draw_prop_universe_ring() -> Image.Image:
    """Qiankun Universe Ring (乾坤圈, 64x64) — beveled golden ring with engraved runes & cardinal jade studs."""
    c = PixelCanvas(64, 64)
    cx, cy = 32.0, 32.0
    c.draw_radial_glow(cx, cy, 28, (255, 205, 78), 0.30, mat=None, rings=4)
    c.set_fg(True)
    r_out, r_in = 23.0, 15.2
    rmid = (r_out + r_in) * 0.5
    half_t = (r_out - r_in) * 0.5
    gold = RAMPS["gold"]
    for y in range(6, 58):
        for x in range(6, 58):
            dx, dy = x - cx, y - cy
            d = math.hypot(dx, dy)
            if r_in <= d <= r_out:
                # 3D torus surface normal!
                u = (d - rmid) / half_t
                z = math.sqrt(max(0.0, 1.0 - u * u))
                nx, ny = dx / max(1.0, d), dy / max(1.0, d)
                ndotl = (nx * -0.55 + ny * -0.65) * u * 0.65 + z * 0.72
                val = 0.42 + ndotl * 0.54 + 0.25 * math.exp(-((ndotl - 0.58) / 0.22) ** 2)
                # Engraved dark rune notches around torus midpoint
                ang = math.atan2(dy, dx)
                if abs(u) < 0.28 and int((ang + math.pi) * 14 / math.pi) % 2 == 0:
                    val -= 0.28
                if abs(d - r_out) < 1.05 or abs(d - r_in) < 1.05:
                    col = gold[0]
                else:
                    col = c.sample_ramp("gold", val, x, y, dither=0.10)
                c.px(x, y, col, MAT_WEAPON_GOLD)
    # 4 Cardinal crimson-jade inlaid studs around the ring
    for ang in (0, math.pi * 0.5, math.pi, math.pi * 1.5):
        sx, sy = cx + math.cos(ang) * rmid, cy + math.sin(ang) * rmid
        c.fill_shaded_ellipse(sx, sy, 3.2, 3.2, "crimson", outline=True, light_bias=0.15)
        c.px(int(round(sx - 1)), int(round(sy - 1)), (255, 245, 190))
    c.draw_sparkle_stars([(15, 15, 2), (49, 49, 2)], (255, 248, 175))
    return _finish_prop(c, ink=(36, 16, 10))


def draw_prop_huntian_silk() -> Image.Image:
    """Huntian Divine Silk Ribbon Segment (混天绫, 96x48)."""
    c = PixelCanvas(96, 48)
    c.set_fg(True)
    # Graceful sweeping double S-wave crimson silk with gleaming gold brocade edges & curled fluttering ribbon tail!
    c.draw_bezier_ribbon(
        (3, 30), (24, 6), (48, 42), (74, 18),
        5.8, 4.4, "imperial_red", folds=0.22, gold_edge=True, edge_ramp="gold",
    )
    c.draw_bezier_ribbon(
        (71, 20), (80, 12), (88, 12), (93, 21),
        4.0, 1.0, "crimson", folds=0.14, gold_edge=True, edge_ramp="gold",
    )
    # Secondary trailing silken under-fold sweeping underneath for 3D ribbon twist!
    c.draw_bezier_ribbon(
        (16, 26), (34, 38), (58, 16), (82, 31),
        2.6, 0.9, "vermilion", folds=0.14, gold_edge=True, edge_ramp="gold",
    )
    c.draw_cloud_scroll(26, 19, 0.9, "gold", MAT_GOLD, flip_x=1)
    c.draw_cloud_scroll(53, 29, 0.9, "gold", MAT_GOLD, flip_x=-1)
    c.draw_sparkle_stars([(24, 11, 2), (82, 11, 2)], (255, 224, 118))
    return _finish_prop(c, ink=(36, 6, 14))


# ==============================================================================
# 2. YANG JIAN PROPS: Celestial Third Eye Dharma, Tri-Blade Glaive, Xiao Tianquan
# ==============================================================================

def draw_prop_third_eye() -> Image.Image:
    """Yang Jian Celestial Third-Eye Dharma Avatar (杨戬天眼法相, 96x64)."""
    c = PixelCanvas(96, 64)
    cx, cy = 48.0, 32.0
    # Radiant sky-gold divine aura behind celestial eye
    c.draw_radial_glow(cx, cy, 38, (255, 210, 82), 0.36, mat=None, rings=5)
    c.draw_radial_glow(cx, cy, 24, (118, 232, 255), 0.32, mat=None, rings=4)
    c.set_fg(True)

    # Sweeping Xuan-Guang Golden Cloud-Brow Filigree Wings (玄光眉纹) flanking eye!
    for side in (-1, 1):
        c.draw_bezier_ribbon(
            (cx + side * 6, cy - 15), (cx + side * 22, cy - 26), (cx + side * 36, cy - 22), (cx + side * 44, cy - 10),
            2.6, 0.9, "gold", metallic=True,
        )
        c.draw_bezier_ribbon(
            (cx + side * 12, cy + 12), (cx + side * 26, cy + 20), (cx + side * 36, cy + 16), (cx + side * 42, cy + 6),
            2.0, 0.8, "thunder", outline=True,
        )
        c.draw_cloud_scroll(cx + side * 28, cy - 18, 1.1, "pale_gold", MAT_GOLD, flip_x=side)

    # Outer Sacred Golden Almond Eye Frame (grand celestial aperture)
    outer_pts = [
        (cx - 32, cy), (cx - 18, cy - 14), (cx, cy - 19), (cx + 18, cy - 14),
        (cx + 32, cy), (cx + 18, cy + 14), (cx, cy + 19), (cx - 18, cy + 14),
    ]
    c.fill_shaded_polygon(outer_pts, "gold", outline=True, metallic=True, bias=0.14, dither=0.06)
    # Inner Luminous Sky-Cyan Sclera & Deep Golden-Crimson Vertical Slit Iris!
    inner_pts = [
        (cx - 26, cy), (cx - 14, cy - 10), (cx, cy - 14), (cx + 14, cy - 10),
        (cx + 26, cy), (cx + 14, cy + 10), (cx, cy + 14), (cx - 14, cy + 10),
    ]
    c.fill_shaded_polygon(inner_pts, "thunder", outline=True, bias=0.18, dither=0.06)
    # Radiant Golden Solar Ring Iris + Vertical Piercing Slit Pupil!
    c.fill_shaded_ellipse(cx, cy, 11.5, 11.5, "gold", outline=True, metallic=True, light_bias=0.16)
    c.fill_shaded_ellipse(cx, cy, 8.2, 8.2, "flame", outline=False, light_bias=0.22)
    # Vertical celestial diamond slit pupil (竖瞳)
    c.fill_shaded_polygon([(cx, cy - 10), (cx + 3.2, cy), (cx, cy + 10), (cx - 3.2, cy)], "pale_gold", outline=True, bias=0.40)
    c.px(int(cx), int(cy), (255, 255, 255))
    c.px(int(cx - 3), int(cy - 4), (255, 255, 255))
    c.px(int(cx - 2), int(cy - 4), (255, 255, 240))
    c.draw_sparkle_stars([(48, 6, 3), (48, 58, 3), (10, 32, 2), (86, 32, 2)], (255, 248, 175))
    return _finish_prop(c, ink=(22, 16, 34))


def draw_prop_tri_glaive() -> Image.Image:
    """Three-Pointed Double-Edged Glaive (三尖两刃刀, 96x48, horizontal pointing RIGHT)."""
    c = PixelCanvas(96, 48)
    cy = 24.0
    c.draw_radial_glow(74, cy, 22, (118, 230, 255), 0.28, mat=None, rings=4)
    c.set_fg(True)
    # Sleek silver-gold dragon haft with engraved grip & butt-spike
    c.draw_capsule(6, cy, 58, cy, 2.2, 2.2, "gold", outline=True, metallic=True)
    c.fill_shaded_polygon([(2, cy), (8, cy - 3.5), (10, cy), (8, cy + 3.5)], "silver", outline=True, metallic=True)
    for gx in (20, 36, 50):
        c.fill_shaded_ellipse(gx, cy, 1.8, 3.0, "pale_gold", outline=True, metallic=True)
    # Sculpted Gilded Dragon-Head Blade Socket (金锷)
    c.fill_shaded_polygon([(54, cy - 7), (64, cy - 5), (67, cy), (64, cy + 5), (54, cy + 7), (57, cy)], "gold", outline=True, metallic=True)
    c.px(61, int(cy), (125, 242, 255))
    # Twin curved silver crescent side prongs + towering central lance blade!
    c.draw_blade(62, cy - 4, 82, cy - 16, 3.0, "silver", glow_edge=(145, 240, 255))
    c.draw_blade(62, cy + 4, 82, cy + 16, 3.0, "silver", glow_edge=(145, 240, 255))
    c.draw_blade(64, cy, 94, cy, 5.2, "silver", glow_edge=(175, 248, 255))
    c.draw_sparkle_stars([(93, 24, 2), (82, 8, 2), (82, 40, 2)], (188, 248, 255))
    return _finish_prop(c, ink=(12, 18, 34))


def draw_prop_xiaotian_hound() -> Image.Image:
    """Xiao Tianquan Lunging Spirit Hound Sprite (哮天犬突袭像素立绘, 80x64, pouncing RIGHT)."""
    c = PixelCanvas(80, 64)
    c.set_fg(True)
    # Trailing icy-cyan spirit-wind speed streaks behind pouncing hound!
    c.draw_bezier_ribbon((4, 34), (16, 30), (26, 32), (34, 34), 2.4, 0.8, "thunder", outline=False, alpha=165)
    c.draw_bezier_ribbon((8, 42), (20, 40), (30, 42), (38, 44), 1.8, 0.7, "azure", outline=False, alpha=145)
    # Streaming obsidian tail arched behind
    c.draw_bezier_ribbon((16, 31), (8, 26), (5, 19), (9, 13), 3.4, 1.0, "obsidian", outline=True, dither=0.04)
    # Hind legs kicking powerfully back-left!
    c.draw_capsule(22, 34, 12, 46, 4.4, 2.8, "ink_black", outline=True)
    c.draw_capsule(12, 46, 5, 53, 2.6, 1.8, "obsidian", outline=True)
    c.draw_capsule(26, 37, 20, 50, 3.8, 2.2, "ink_black", outline=True)
    # Sleek muscular arched torso surging diagonally forward!
    body = [(16, 32), (26, 25), (44, 24), (54, 31), (45, 40), (25, 39)]
    c.fill_shaded_polygon(body, "ink_black", outline=True, bias=0.06, dither=0.04)
    # Cool blue-silver fur sheen along spine & shoulder
    c.draw_bezier_ribbon((20, 29), (32, 25), (44, 26), (52, 30), 1.8, 1.1, "obsidian", outline=False, bias=0.22)
    # Outstretched front predatory legs & sharp silver claws lunging right!
    c.draw_capsule(48, 34, 62, 42, 3.8, 2.4, "obsidian", outline=True)
    c.draw_capsule(62, 42, 71, 41, 2.4, 1.8, "obsidian", outline=True)
    c.draw_capsule(44, 38, 56, 49, 3.4, 2.1, "ink_black", outline=True)
    for clx, cly in ((72, 40), (72, 42), (58, 50)):
        c.px(clx, cly, (230, 242, 255))
    # Gleaming Silver-Gold Spirit Hound Collar!
    c.draw_capsule(48, 24, 54, 34, 2.3, 2.3, "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(52, 30, 2.3, 2.3, "silver", outline=True, metallic=True)
    # Fierce Sculpted Lunging Wolf-Hound Head (pointed swept ears, glowing crimson eye, snarling white fangs!)
    c.fill_shaded_polygon([(50, 24), (58, 18), (68, 19), (77, 23), (75, 27), (64, 28), (53, 30)], "obsidian", outline=True, bias=0.14, dither=0.04)
    c.fill_shaded_polygon([(60, 28), (74, 28), (72, 33), (58, 32)], "ink_black", outline=True)
    # Razor white fangs & crimson maw
    c.px(73, 27, (255, 252, 245))
    c.px(69, 28, (255, 252, 245))
    c.px(71, 31, (255, 252, 245))
    c.px(65, 30, (220, 48, 62))
    c.px(67, 30, (220, 48, 62))
    # Twin tall swept wolf ears
    c.fill_shaded_polygon([(52, 22), (46, 9), (58, 18)], "obsidian", outline=True, bias=0.18)
    c.fill_shaded_polygon([(58, 19), (56, 8), (64, 18)], "obsidian", outline=True, bias=0.04)
    # Blazing crimson-gold predator eye!
    c.px(63, 22, (255, 58, 42))
    c.px(64, 22, (255, 245, 148))
    c.px(65, 22, (215, 30, 32))
    return _finish_prop(c, ink=(8, 10, 22))


# ==============================================================================
# 3. NUWA PROPS: Five-Color Sky-Mending Stones Ring (+ 5 Individual Gems!)
# ==============================================================================

def draw_prop_five_stones() -> Image.Image:
    """Five-Color Sky-Mending Stones Celestial Ring Array (五色神石环阵, 80x80)."""
    c = PixelCanvas(80, 80)
    cx, cy = 40.0, 40.0
    c.draw_radial_glow(cx, cy, 34, (118, 248, 212), 0.28, mat=None, rings=4)
    c.set_fg(True)
    # Delicate radiant silver-jade pentagram & circular orbit thread linking the 5 stones
    c.draw_bagua_halo(cx, cy, 26.5, 23.5, "pale_gold", spokes=5, alpha=210)
    specs = [
        ("jade", (135, 255, 222)),     # Top (Wood/Creation)
        ("azure", (135, 225, 255)),    # Top-Right (Water)
        ("violet", (222, 160, 255)),   # Bot-Right (Mystic)
        ("crimson", (255, 128, 118)),  # Bot-Left (Fire)
        ("gold", (255, 238, 128)),     # Top-Left (Earth/Gold)
    ]
    pts: list[tuple[float, float]] = []
    for i in range(5):
        ang = -math.pi * 0.5 + i * (2 * math.pi / 5.0)
        pts.append((cx + math.cos(ang) * 24.5, cy + math.sin(ang) * 24.5))
    # Star-line creation links
    for i in range(5):
        p0, p1 = pts[i], pts[(i + 2) % 5]
        c.line(int(round(p0[0])), int(round(p0[1])), int(round(p1[0])), int(round(p1[1])), (155, 238, 215, 175))
    # 5 Sculpted Multi-Faceted Radiant Sky-Mending Gems!
    for (sx, sy), (sramp, gcol) in zip(pts, specs):
        c.draw_radial_glow(sx, sy, 12, gcol, 0.42, mat=None, rings=3)
        c.fill_shaded_polygon([(sx, sy - 9.2), (sx + 7.2, sy), (sx, sy + 9.2), (sx - 7.2, sy)], sramp, outline=True, bias=0.14, dither=0.05)
        c.fill_shaded_polygon([(sx, sy - 5.2), (sx + 3.8, sy), (sx, sy + 5.2), (sx - 3.8, sy)], sramp, outline=False, bias=0.34, dither=0.0)
        c.px(int(round(sx - 1)), int(round(sy - 3)), (255, 255, 255))
        c.px(int(round(sx)), int(round(sy - 3)), gcol)
    c.draw_sparkle_stars([(40, 40, 3)], (235, 255, 248))
    return _finish_prop(c, ink=(10, 20, 26))


def _draw_single_stone(ramp: str, glow: tuple[int, int, int]) -> Image.Image:
    c = PixelCanvas(32, 32)
    c.draw_radial_glow(16, 16, 13, glow, 0.40, mat=None, rings=3)
    c.set_fg(True)
    c.fill_shaded_polygon([(16, 4), (25, 16), (16, 28), (7, 16)], ramp, outline=True, bias=0.14, dither=0.05)
    c.fill_shaded_polygon([(16, 9), (21, 16), (16, 23), (11, 16)], ramp, outline=False, bias=0.34, dither=0.0)
    c.px(14, 12, (255, 255, 255))
    c.px(15, 12, glow)
    return _finish_prop(c, ink=(12, 14, 24))


# ==============================================================================
# 4. TONGTIAN PROPS: Four Distinct Immortal-Slaying Swords (诛仙/戮仙/陷仙/绝仙)
# ==============================================================================

def _draw_immortal_sword(
    blade_ramp: str,
    edge_glow: tuple[int, int, int],
    guard_ramp: str,
    hilt_ramp: str,
    guard_style: str,
) -> Image.Image:
    """High-craft 96x32 horizontal pointing-RIGHT ancient Chinese Jian sword."""
    c = PixelCanvas(96, 32)
    cy = 16.0
    c.draw_radial_glow(58, cy, 20, edge_glow, 0.24, mat=None, rings=4)
    c.set_fg(True)
    # Pommel gem & wrapped hilt
    c.fill_shaded_ellipse(6, cy, 3.6, 3.6, guard_ramp, outline=True, metallic=True)
    c.px(6, int(cy), edge_glow)
    c.draw_capsule(9, cy, 24, cy, 2.1, 2.1, hilt_ramp, outline=True, metallic=True)
    for hx in (12, 16, 20):
        c.line(hx, int(cy - 2), hx, int(cy + 2), RAMPS[guard_ramp][3])
    # Bespoke ancient Jian crossguard per sword!
    if guard_style == "zhuxian":  # Fierce swept crimson-gold dragon-fang guard
        c.fill_shaded_polygon([(22, cy - 11), (31, cy - 5), (27, cy), (31, cy + 5), (22, cy + 11), (25, cy)], guard_ramp, outline=True, metallic=True)
    elif guard_style == "luxian":  # Curved emerald cloud-scroll guard
        c.fill_shaded_polygon([(23, cy - 10), (28, cy - 8), (30, cy), (28, cy + 8), (23, cy + 10), (21, cy)], guard_ramp, outline=True, metallic=True)
        c.fill_shaded_ellipse(26, cy, 3.2, 3.2, "jade", outline=True)
    elif guard_style == "xianxian":  # Twin-ring Zixiao arcane guard
        c.draw_capsule(25, cy - 10, 25, cy + 10, 2.2, 2.2, guard_ramp, outline=True, metallic=True)
        c.fill_shaded_ellipse(25, cy - 9, 3.0, 3.0, "violet", outline=True)
        c.fill_shaded_ellipse(25, cy + 9, 3.0, 3.0, "violet", outline=True)
    else:  # Juexian celestial lotus-petal platinum guard
        c.fill_shaded_polygon([(27, cy - 11), (22, cy - 4), (22, cy + 4), (27, cy + 11), (31, cy)], guard_ramp, outline=True, metallic=True)
    c.px(26, int(cy), edge_glow)
    # Tapered Razor-Sharp Double-Edged Ancient Jian Blade!
    c.draw_blade(28, cy, 93, cy, 5.0, blade_ramp, glow_edge=edge_glow, fuller=True)
    # Ancient glowing rune dots along spine fuller
    for rx in (36, 44, 52, 60, 68):
        c.px(rx, int(cy), edge_glow)
    c.draw_sparkle_stars([(92, 16, 2)], edge_glow)
    return _finish_prop(c, ink=(14, 10, 24))


# ==============================================================================
# 5. WUKONG, PANGU, LUOHOU & WENZHONG PROPS
# ==============================================================================

def draw_prop_jingu_bang() -> Image.Image:
    """Colossal Ruyi Jingu Bang (巨大化金箍棒, 96x32, horizontal)."""
    c = PixelCanvas(96, 32)
    cy = 16.0
    c.draw_radial_glow(48, cy, 24, (255, 198, 65), 0.24, mat=None, rings=4)
    c.set_fg(True)
    # Heavy crimson-lacquer core shaft
    c.draw_capsule(10, cy, 86, cy, 5.2, 5.2, "imperial_red", outline=True, metallic=True, dither=0.06)
    # Chunky beveled Golden Hoops capping BOTH ends (金箍云纹)!
    c.draw_capsule(5, cy, 24, cy, 6.4, 6.0, "gold", outline=True, metallic=True, dither=0.06)
    c.draw_capsule(72, cy, 91, cy, 6.0, 6.4, "gold", outline=True, metallic=True, dither=0.06)
    # Engraved collar rings & Yunlei cloud bands on both golden end-hoops
    for rx in (24, 34, 62, 72):
        c.fill_shaded_ellipse(rx, cy, 2.0, 6.6, "pale_gold", outline=True, metallic=True)
    c.draw_taotie_band(7, 13, 14, 5, "gold", MAT_GOLD)
    c.draw_taotie_band(75, 13, 14, 5, "gold", MAT_GOLD)
    # Luminous engraved rune inscriptions along red center shaft
    for rx in range(38, 59, 4):
        c.px(rx, int(cy - 1), RAMPS["gold"][4])
        c.px(rx + 1, int(cy), RAMPS["gold"][3])
        c.px(rx, int(cy + 1), RAMPS["gold"][3])
    c.draw_sparkle_stars([(12, 9, 2), (84, 9, 2)], (255, 244, 165))
    return _finish_prop(c, ink=(34, 10, 12))


def draw_prop_pangu_axe() -> Image.Image:
    """Colossal Pangu Chaos Sky-Splitting Battle Axe (盘古开天巨斧, 96x80)."""
    c = PixelCanvas(96, 80)
    c.draw_radial_glow(60, 32, 34, (255, 205, 88), 0.30, mat=None, rings=4)
    c.set_fg(True)
    # Heavy weathered ancient bronze-stone haft angled dramatically SW -> NE!
    c.draw_capsule(8, 73, 60, 22, 3.8, 4.2, "bronze", outline=True, metallic=True)
    # Butt pommel & leather-bronze grip wraps
    c.fill_shaded_ellipse(8, 73, 4.8, 4.8, "gold", outline=True, metallic=True)
    for t in (0.18, 0.28, 0.38):
        gx, gy = 8 + 52 * t, 73 - 51 * t
        c.fill_shaded_ellipse(gx, gy, 4.4, 2.2, "earth", outline=True)
    # Rear primeval bronze counter-fang spike
    c.fill_shaded_polygon([(47, 26), (31, 14), (44, 38)], "bronze", outline=True, metallic=True)
    # Colossal Twin-Horned Hongmeng Chaos Obsidian-Stone Crescent Blade!
    upper = [(49, 24), (62, 8), (82, 4), (92, 22), (76, 35), (58, 35)]
    lower = [(58, 33), (76, 34), (91, 48), (78, 68), (58, 56), (52, 40)]
    c.fill_shaded_polygon(upper, "chaos_bell", outline=True, bias=0.14, metallic=True, dither=0.06)
    c.fill_shaded_polygon(lower, "chaos_bell", outline=True, bias=-0.02, metallic=True, dither=0.06)
    # Glowing primordial stone creation fissures across axe cheek!
    c.draw_jagged_crack([(57, 27), (68, 20), (80, 16)], 1.2, "gold")
    c.draw_jagged_crack([(60, 40), (72, 45), (81, 54)], 1.2, "gold")
    # Blazing Heaven-Cleaving Golden-Flame Razor Crescent Edge!
    c.draw_bezier_ribbon((81, 5), (92, 22), (91, 48), (77, 67), 3.0, 3.0, "gold", metallic=True)
    c.draw_bezier_ribbon((83, 5), (93, 22), (92, 48), (79, 67), 1.4, 1.4, "flame", outline=False)
    # Engraved golden socket boss
    c.fill_shaded_ellipse(56, 33, 6.4, 6.4, "gold", outline=True, metallic=True)
    c.px(56, 33, (255, 255, 225))
    c.draw_sparkle_stars([(88, 12, 2), (89, 52, 2)], (255, 245, 175))
    return _finish_prop(c, ink=(16, 10, 18))


def draw_prop_chaos_lotus() -> Image.Image:
    """Luohou Twelve-Grade World-Ending Black Lotus (罗睺十二品灭世黑莲法相, 96x80)."""
    c = PixelCanvas(96, 80)
    cx, cy = 48.0, 44.0
    c.draw_radial_glow(cx, cy, 38, (238, 48, 138), 0.40, mat=None, rings=5)
    c.set_fg(True)

    def _black_petal(bx: float, by: float, plen: float, pw: float, ang: float, bias_p: float) -> None:
        ux, uy = math.cos(ang), math.sin(ang)
        nx, ny = -uy, ux
        l_pts, r_pts = [], []
        for i in range(11):
            t = i / 10.0
            w = pw * (math.sin(t * math.pi) ** 0.72) * (1.0 - 0.14 * t * t)
            px, py = bx + ux * (t * plen), by + uy * (t * plen)
            l_pts.append((px + nx * w, py + ny * w))
            r_pts.append((px - nx * w, py - ny * w))
        c.fill_shaded_polygon(l_pts + list(reversed(r_pts[1:-1])), "ink_black", outline=True, bias=bias_p, metallic=True, dither=0.05)
        # Glowing crimson-magenta ruin vein & tip ember!
        tx, ty = bx + ux * plen, by + uy * plen
        mx, my = bx + ux * plen * 0.72, by + uy * plen * 0.72
        c.line(int(round(bx + ux * 3)), int(round(by + uy * 3)), int(round(mx)), int(round(my)), (215, 42, 118))
        c.px(int(round(tx - ux)), int(round(ty - uy)), (255, 118, 205))

    # Back upright obsidian lotus petals
    for ox, oy, plen, pw, ang, bp in (
        (-16, 6, 28, 8.2, -math.pi * 0.66, 0.02), (16, 6, 28, 8.2, -math.pi * 0.34, -0.04),
        (-8, 4, 32, 8.8, -math.pi * 0.57, 0.08), (8, 4, 32, 8.8, -math.pi * 0.43, 0.02),
        (0, 3, 35, 9.6, -math.pi * 0.50, 0.14),
    ):
        _black_petal(cx + ox, cy + oy, plen, pw, ang, bp)

    # Hovering Crimson-Violet Chaos Singularity Orb in lotus heart!
    c.draw_radial_glow(cx, cy - 8, 16, (255, 62, 168), 0.55, mat=None, rings=4)
    c.fill_shaded_ellipse(cx, cy - 8, 8.2, 8.2, "chaos", outline=True, light_bias=0.12)
    c.fill_shaded_ellipse(cx, cy - 8, 4.2, 4.2, "ink_black", outline=False)
    c.px(int(cx), int(cy - 8), (255, 225, 245))

    # Outer spreading obsidian petals
    for ox, oy, plen, pw, ang, bp in (
        (-13, 15, 27, 8.6, -math.pi * 0.84, 0.06), (13, 15, 27, 8.6, -math.pi * 0.16, 0.00),
        (-10, 17, 26, 8.8, -math.pi * 0.72, 0.12), (10, 17, 26, 8.8, -math.pi * 0.28, 0.06),
        (-6, 19, 24, 8.4, -math.pi * 0.60, 0.14), (6, 19, 24, 8.4, -math.pi * 0.40, 0.10),
        (0, 20, 26, 9.8, -math.pi * 0.50, 0.18),
    ):
        _black_petal(cx + ox, cy + oy, plen, pw, ang, bp)

    c.draw_sparkle_stars([(48, 8, 2), (16, 26, 2), (80, 26, 2)], (255, 128, 212))
    return _finish_prop(c, ink=(12, 4, 18))


def draw_prop_thunder_whip() -> Image.Image:
    """Wenzhong Twin Dragon-Subduing Whips & Ink-Qilin Thunder Arcs (闻仲雌雄双鞭与墨麒麟雷纹, 96x48)."""
    c = PixelCanvas(96, 48)
    c.draw_radial_glow(48, 24, 30, (112, 215, 255), 0.34, mat=None, rings=4)
    c.set_fg(True)
    # Crossed Male (Gold) & Female (Pale-Gold/Silver) Segmented Dragon-Subduing Whips!
    c.draw_capsule(10, 41, 86, 8, 2.9, 2.2, "gold", outline=True, metallic=True)
    c.draw_capsule(10, 8, 86, 41, 2.9, 2.2, "pale_gold", outline=True, metallic=True)
    # Segmented bamboo-node whip collars along both rods
    for t in (0.20, 0.35, 0.50, 0.65, 0.80):
        c.fill_shaded_ellipse(10 + 76 * t, 41 - 33 * t, 2.6, 3.8, "pale_gold", outline=True, metallic=True)
        c.fill_shaded_ellipse(10 + 76 * t, 8 + 33 * t, 2.6, 3.8, "gold", outline=True, metallic=True)
    # Ornate Qilin-horn whip hilts on left ends
    c.fill_shaded_ellipse(10, 41, 4.2, 4.2, "obsidian", outline=True, metallic=True)
    c.fill_shaded_ellipse(10, 8, 4.2, 4.2, "obsidian", outline=True, metallic=True)
    # Crackling Azure-White Qilin Thunder Arcs weaving violently across both whips!
    c.draw_jagged_crack([(18, 24), (32, 16), (48, 28), (64, 14), (82, 24)], 1.6, "thunder", glow_col=(115, 228, 255))
    c.draw_jagged_crack([(26, 34), (44, 22), (62, 34), (78, 18)], 1.1, "thunder")
    c.draw_sparkle_stars([(48, 24, 3), (86, 8, 2), (86, 41, 2)], (205, 248, 255))
    return _finish_prop(c, ink=(10, 14, 32))


# ==============================================================================
# 6. THREE 128x128 GROUND MAIN RITUAL ARRAYS & 64x64 GUARDIAN SEAL
# ==============================================================================

def _draw_circle_line(c: PixelCanvas, cx: float, cy: float, r: float, col: tuple[int, int, int] | tuple[int, int, int, int], thickness: float = 1.0) -> None:
    steps = max(48, int(r * 7))
    for i in range(steps):
        ang = i * (2 * math.pi / steps)
        px = int(round(cx + math.cos(ang) * r))
        py = int(round(cy + math.sin(ang) * r))
        c.px(px, py, col)
        if thickness >= 1.5:
            c.px(px + 1, py, col)
            c.px(px, py + 1, col)


def draw_prop_array_bagua() -> Image.Image:
    """Ground Array 1: Taiji Bagua Xuanmo-Gold Formation (太极八卦玄墨金阵图, 128x128)."""
    c = PixelCanvas(128, 128)
    cx, cy = 64.0, 64.0
    g = RAMPS["gold"]
    pg = RAMPS["pale_gold"]
    # Subtle Xuanmo obsidian backing disc for ground legibility
    c.fill_shaded_ellipse(cx, cy, 58, 58, "xuanmo_slate", outline=False, alpha=165, dither=0.10)
    # Outer crisp golden double ritual rings & 16 compass ticks
    _draw_circle_line(c, cx, cy, 58, g[2], 1.5)
    _draw_circle_line(c, cx, cy, 54, g[3], 1.0)
    for i in range(16):
        ang = i * (2 * math.pi / 16.0)
        r0 = 54 if i % 2 == 0 else 55.5
        c.line(int(round(cx + math.cos(ang) * r0)), int(round(cy + math.sin(ang) * r0)), int(round(cx + math.cos(ang) * 58)), int(round(cy + math.sin(ang) * 58)), g[4] if i % 2 == 0 else g[2])
    # Octagonal inner geometric star linking 8 cardinal Bagua houses
    oct_pts = [(cx + math.cos(i * math.pi / 4.0) * 52, cy + math.sin(i * math.pi / 4.0) * 52) for i in range(8)]
    for i in range(8):
        p0, p1 = oct_pts[i], oct_pts[(i + 1) % 8]
        c.line(int(round(p0[0])), int(round(p0[1])), int(round(p1[0])), int(round(p1[1])), (g[2][0], g[2][1], g[2][2], 210))
        p2 = oct_pts[(i + 3) % 8]
        c.line(int(round(p0[0])), int(round(p0[1])), int(round(p2[0])), int(round(p2[1])), (g[1][0], g[1][1], g[1][2], 150))
    # Crisp Engraved Eight Bagua Trigrams Ring!
    c.draw_bagua_halo(cx, cy, 48, 32, "gold", spokes=8, alpha=245)
    # Central True Curved S-Curve Taiji Yin-Yang Medallion!
    c.draw_radial_glow(cx, cy, 26, (255, 215, 110), 0.25, mat=None, rings=4)
    c.draw_taiji_medallion(cx, cy, 22.0, "pale_gold", "xuanmo_slate", "gold", alpha=245)
    # 8 Cardinal glowing golden diamond nodes on outer ring
    for px, py in oct_pts:
        c.fill_shaded_polygon([(px, py - 3), (px + 3, py), (px, py + 3), (px - 3, py)], "pale_gold", outline=True)
    return c.to_images()[0]


def draw_prop_array_sword() -> Image.Image:
    """Ground Array 2: Immortal-Slaying Scarlet Sword Formation (诛仙剑阵玄红煞阵图, 128x128)."""
    c = PixelCanvas(128, 128)
    cx, cy = 64.0, 64.0
    cr = RAMPS["crimson"]
    fl = RAMPS["flame"]
    c.fill_shaded_ellipse(cx, cy, 58, 58, "xuanmo_basalt", outline=False, alpha=170, dither=0.10)
    c.draw_radial_glow(cx, cy, 44, (235, 38, 52), 0.28, mat=None, rings=5)
    _draw_circle_line(c, cx, cy, 58, cr[2], 1.5)
    _draw_circle_line(c, cx, cy, 52, cr[3], 1.0)
    _draw_circle_line(c, cx, cy, 28, cr[3], 1.5)
    # Interlocking Deadly 8-Point Scarlet Sword Octagram!
    for offset in (0.0, math.pi / 4.0):
        sq = [(cx + math.cos(offset + i * math.pi / 2.0) * 51, cy + math.sin(offset + i * math.pi / 2.0) * 51) for i in range(4)]
        for i in range(4):
            c.line(int(round(sq[i][0])), int(round(sq[i][1])), int(round(sq[(i + 1) % 4][0])), int(round(sq[(i + 1) % 4][1])), cr[3])
    # 4 Cardinal Miniature Ancient Sword Emblems pointing outward from core!
    for i in range(4):
        ang = i * (math.pi / 2.0)
        ux, uy = math.cos(ang), math.sin(ang)
        nx, ny = -uy, ux
        # Blade pointing outward (r=22 -> r=55)
        c.draw_blade(cx + ux * 22, cy + uy * 22, cx + ux * 55, cy + uy * 55, 3.0, "crimson", glow_edge=fl[3])
        # Crossguard at r=22
        c.draw_capsule(cx + ux * 22 - nx * 6, cy + uy * 22 - ny * 6, cx + ux * 22 + nx * 6, cy + uy * 22 + ny * 6, 1.4, 1.4, "gold", metallic=True)
        # Hilt pointing inward (r=13 -> r=22)
        c.draw_capsule(cx + ux * 14, cy + uy * 14, cx + ux * 22, cy + uy * 22, 1.2, 1.2, "obsidian", metallic=True)
    # Central glowing scarlet-gold sword-intent seal core
    c.draw_bagua_halo(cx, cy, 20, 14, "flame", spokes=4, alpha=230)
    c.fill_shaded_ellipse(cx, cy, 7.5, 7.5, "crimson", outline=True, light_bias=0.18)
    c.px(64, 64, (255, 245, 205))
    return c.to_images()[0]


def draw_prop_array_five_elem() -> Image.Image:
    """Ground Array 3: Five-Element Creation Jade Formation (五行造化青玉阵图, 128x128)."""
    c = PixelCanvas(128, 128)
    cx, cy = 64.0, 64.0
    jd = RAMPS["jade"]
    pg = RAMPS["pale_gold"]
    c.fill_shaded_ellipse(cx, cy, 58, 58, "xuanmo_teal", outline=False, alpha=165, dither=0.10)
    c.draw_radial_glow(cx, cy, 42, (62, 224, 185), 0.25, mat=None, rings=5)
    _draw_circle_line(c, cx, cy, 58, jd[2], 1.5)
    _draw_circle_line(c, cx, cy, 53, jd[3], 1.0)
    _draw_circle_line(c, cx, cy, 33, jd[2], 1.0)
    # Crisp Five-Element Generating Cycle Pentagon + Overcoming Star Pentagram!
    elem_ramps = ["jade", "crimson", "gold", "silver", "azure"]
    pts = [(cx + math.cos(-math.pi * 0.5 + i * 2 * math.pi / 5.0) * 46, cy + math.sin(-math.pi * 0.5 + i * 2 * math.pi / 5.0) * 46) for i in range(5)]
    for i in range(5):
        p0, p1 = pts[i], pts[(i + 1) % 5]
        p2 = pts[(i + 2) % 5]
        c.line(int(round(p0[0])), int(round(p0[1])), int(round(p1[0])), int(round(p1[1])), jd[3])
        c.line(int(round(p0[0])), int(round(p0[1])), int(round(p2[0])), int(round(p2[1])), pg[3])
    # 5 Colored Element Orb Nodes at vertices!
    for (ex, ey), er in zip(pts, elem_ramps):
        c.fill_shaded_ellipse(ex, ey, 6.2, 6.2, "pale_gold", outline=True, metallic=True)
        c.fill_shaded_ellipse(ex, ey, 4.0, 4.0, er, outline=False, light_bias=0.22)
        c.px(int(round(ex - 1)), int(round(ey - 1)), (255, 255, 255))
    # Central Jade Creation Lotus Medallion
    for i in range(8):
        ang = i * (math.pi / 4.0)
        tx, ty = cx + math.cos(ang) * 20, cy + math.sin(ang) * 20
        nx, ny = -math.sin(ang) * 4.5, math.cos(ang) * 4.5
        c.fill_shaded_polygon([(cx, cy), (cx + (tx - cx) * 0.55 + nx, cy + (ty - cy) * 0.55 + ny), (tx, ty), (cx + (tx - cx) * 0.55 - nx, cy + (ty - cy) * 0.55 - ny)], "jade", outline=True, bias=0.12)
    c.fill_shaded_ellipse(cx, cy, 6.5, 6.5, "pale_gold", outline=True, metallic=True)
    c.px(64, 64, (240, 255, 248))
    return c.to_images()[0]


def draw_prop_guardian_seal() -> Image.Image:
    """Guardian Card Flip Talisman Seal (护法卡翻牌符印：朱砂太极护法金印, 64x64)."""
    c = PixelCanvas(64, 64)
    cx, cy = 32.0, 32.0
    c.draw_radial_glow(cx, cy, 30, MERIT_GOLD, 0.34, mat=None, rings=4)
    c.set_fg(True)
    # Sculpted Octagonal Imperial Cinnabar & Gold Seal Tablet!
    oct_out = [(18, 6), (46, 6), (58, 18), (58, 46), (46, 58), (18, 58), (6, 46), (6, 18)]
    oct_in = [(20, 10), (44, 10), (54, 20), (54, 44), (44, 54), (20, 54), (10, 44), (10, 20)]
    c.fill_shaded_polygon(oct_out, "zhibao_gold", outline=True, metallic=True, bias=0.14, dither=0.05)
    c.fill_shaded_polygon(oct_in, "zhibao_lacquer", outline=True, bias=0.12, dither=0.06)
    # Luminous Cinnabar inner glow field & golden Bagua halo
    c.fill_shaded_ellipse(cx, cy, 20, 20, "crimson", outline=True, light_bias=0.05)
    c.draw_bagua_halo(cx, cy, 19.5, 14.5, "zhibao_gold", spokes=8, alpha=245)
    # Crisp central Golden-Obsidian Taiji Yin-Yang Seal!
    c.draw_taiji_medallion(cx, cy, 11.5, "pale_gold", "zhibao_lacquer", "zhibao_gold")
    # 4 Cardinal Xuanhuang Gold Talisman Studs
    for sx, sy in ((32, 8), (32, 56), (8, 32), (56, 32)):
        c.fill_shaded_ellipse(sx, sy, 2.5, 2.5, "pale_gold", outline=True, metallic=True)
        c.px(sx, sy, MERIT_GOLD)
    return _finish_prop(c, ink=(42, 8, 10))


# ==============================================================================
# 7. EXPANDED COLLECTOR MYTHIC PROPS (19 NEW ICONIC WEAPONS, RELICS & TALISMANS)
# ==============================================================================

def draw_prop_houyi_bow() -> Image.Image:
    """Hou Yi Sun-Slaying Crimson-Gold Recurve Bow (射日赤金彤弓, 64x80, aiming RIGHT)."""
    c = PixelCanvas(64, 80)
    c.draw_radial_glow(36, 40, 30, (255, 168, 52), 0.34, mat=None, rings=5)
    c.set_fg(True)
    # Taut luminous pale-gold bowstring with drawn energy gleam at nock center
    c.line(18, 11, 18, 69, (255, 245, 198))
    c.line(19, 13, 19, 67, (255, 195, 78, 175))
    c.draw_radial_glow(18, 40, 8, (255, 238, 145), 0.55, mat=None, rings=3)
    c.px(18, 40, (255, 255, 255))
    # Upper & lower sculpted crimson-gold recurve bow limbs (彤弓反曲)
    c.draw_bezier_ribbon((14, 7), (32, 12), (48, 22), (45, 40), 2.2, 3.8, "imperial_red", outline=True, metallic=True, gold_edge=True, edge_ramp="gold")
    c.draw_bezier_ribbon((14, 73), (32, 68), (48, 58), (45, 40), 2.2, 3.8, "imperial_red", outline=True, metallic=True, gold_edge=True, edge_ramp="gold")
    # Swept golden-flame solar crow tips at both bow nocks
    c.fill_shaded_polygon([(10, 6), (20, 6), (22, 12), (14, 13)], "gold", outline=True, metallic=True)
    c.fill_shaded_polygon([(10, 74), (20, 74), (22, 68), (14, 67)], "gold", outline=True, metallic=True)
    c.draw_bezier_ribbon((14, 8), (9, 5), (6, 9), (8, 15), 1.8, 0.8, "flame", outline=False)
    c.draw_bezier_ribbon((14, 72), (9, 75), (6, 71), (8, 65), 1.8, 0.8, "flame", outline=False)
    # Central ornate Sun-Crow Golden Grip Medallion & Guard Wing
    c.fill_shaded_polygon([(41, 31), (53, 35), (56, 40), (53, 45), (41, 49), (44, 40)], "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(46, 40, 4.4, 4.4, "flame", outline=True, light_bias=0.22)
    c.px(46, 40, (255, 255, 240))
    c.draw_sparkle_stars([(56, 40, 2), (16, 8, 2), (16, 72, 2)], (255, 246, 175))
    return _finish_prop(c, ink=(36, 10, 12))


def draw_prop_sun_arrow() -> Image.Image:
    """Golden Crow Solar Flame Arrow (金乌烈焰神箭, 96x32, pointing RIGHT)."""
    c = PixelCanvas(96, 32)
    cy = 16.0
    c.draw_radial_glow(74, cy, 18, (255, 178, 48), 0.42, mat=None, rings=4)
    c.set_fg(True)
    # Phoenix-crow crimson-gold tri-fletching feathers at rear
    c.fill_shaded_polygon([(4, cy - 9), (22, cy - 6), (26, cy - 1), (10, cy - 2)], "crimson", outline=True, bias=0.14)
    c.fill_shaded_polygon([(4, cy + 9), (22, cy + 6), (26, cy + 1), (10, cy + 2)], "crimson", outline=True, bias=0.04)
    c.draw_bezier_ribbon((6, cy - 8), (13, cy - 6), (19, cy - 4), (24, cy - 1), 1.4, 0.8, "flame", outline=False)
    c.draw_bezier_ribbon((6, cy + 8), (13, cy + 6), (19, cy + 4), (24, cy + 1), 1.4, 0.8, "flame", outline=False)
    # Gilded solar shaft with spiraling flame ribbon!
    c.draw_capsule(8, cy, 74, cy, 1.9, 1.9, "gold", outline=True, metallic=True)
    c.draw_bezier_ribbon((24, cy + 2), (38, cy - 7), (52, cy + 7), (70, cy - 2), 1.6, 0.9, "flame", outline=False, alpha=230)
    # Barbed incandescent Golden-Crow Solar Arrowhead
    c.fill_shaded_polygon([(68, cy - 7), (93, cy), (68, cy + 7), (74, cy)], "gold", outline=True, metallic=True, bias=0.22)
    c.fill_shaded_polygon([(74, cy - 3.2), (91, cy), (74, cy + 3.2), (77, cy)], "flame", outline=False, bias=0.35)
    c.line(76, int(cy), 91, int(cy), (255, 255, 238))
    c.draw_sparkle_stars([(91, 16, 2), (72, 8, 1), (72, 24, 1)], (255, 250, 192))
    return _finish_prop(c, ink=(38, 12, 10))


def draw_prop_luya_knife() -> Image.Image:
    """Luya Winged Twin-Eyed Immortal-Slaying Flying Knife (展翼双目斩仙飞刀, 80x64, flying RIGHT)."""
    c = PixelCanvas(80, 64)
    cy = 32.0
    c.draw_radial_glow(38, cy, 28, (255, 236, 198), 0.36, mat=None, rings=5)
    c.set_fg(True)
    # Trailing pale soul-light plume behind dagger
    c.draw_bezier_ribbon((4, cy), (12, cy - 4), (18, cy + 3), (24, cy), 2.4, 1.0, "pale_gold", outline=False, alpha=175)
    # Twin Luminous Swept Feathered Wings arching back-up & back-down from body!
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [
                (26, cy + side * 4), (16, cy + side * 12), (5, cy + side * 26),
                (14, cy + side * 25), (12, cy + side * 21), (22, cy + side * 21),
                (20, cy + side * 17), (30, cy + side * 16), (37, cy + side * 5),
            ],
            "white_robe", outline=True, bias=0.18, dither=0.04,
        )
        # Layered golden-white primary feather barbs
        c.draw_bezier_ribbon(
            (32, cy + side * 6), (24, cy + side * 14), (15, cy + side * 20), (6, cy + side * 25),
            1.7, 0.8, "pale_gold", outline=False,
        )
        c.line(28, int(cy + side * 8), 14, int(cy + side * 20), RAMPS["gold"][3])
        c.line(33, int(cy + side * 8), 22, int(cy + side * 17), RAMPS["gold"][3])
    # Razor-sharp ivory-platinum tapered immortal-slaying blade pointing RIGHT!
    c.draw_blade(36, cy, 76, cy, 5.4, "white_robe", glow_edge=(255, 232, 165), fuller=True)
    c.line(42, int(cy), 72, int(cy), (255, 118, 92))
    # Sculpted ivory-gold winged-spirit hilt head with ICONIC TWIN PIERCING EYES!
    c.fill_shaded_ellipse(29, cy, 9.5, 8.6, "pale_gold", outline=True, metallic=True, light_bias=0.14)
    c.fill_shaded_ellipse(31, cy, 6.4, 6.4, "white_robe", outline=False, light_bias=0.22)
    # Twin fierce crimson-gold divine eyes with dark slant brows staring forward!
    for ey, sgn in ((int(cy - 3), -1), (int(cy + 3), 1)):
        c.line(29, ey + sgn * 2, 34, ey + sgn, (48, 10, 18))
        c.px(30, ey, (185, 20, 32))
        c.px(31, ey, (255, 58, 42))
        c.px(32, ey, (255, 250, 168))
        c.px(33, ey, (255, 145, 58))
    c.draw_sparkle_stars([(75, 32, 2), (10, 8, 2), (10, 56, 2)], (255, 250, 218))
    return _finish_prop(c, ink=(26, 14, 24))


def draw_prop_white_gourd() -> Image.Image:
    """Luya Celestial White-Jade Gourd (白玉仙葫芦, 64x64)."""
    c = PixelCanvas(64, 64)
    c.draw_radial_glow(44, 16, 20, (255, 248, 218), 0.44, mat=None, rings=4)
    c.draw_radial_glow(30, 38, 24, (175, 242, 232), 0.24, mat=None, rings=4)
    c.set_fg(True)
    # Radiant misty white-gold soul-light flare pouring upward-right from uncorked mouth!
    c.draw_radial_glow(51, 10, 14, (255, 248, 205), 0.56, mat=None, rings=4)
    c.draw_bezier_ribbon((43, 16), (48, 10), (54, 10), (59, 6), 2.8, 1.4, "white_robe", outline=False, alpha=210)
    c.draw_bezier_ribbon((44, 17), (51, 14), (56, 15), (60, 12), 1.8, 0.9, "pale_gold", outline=False, alpha=180)
    c.draw_bezier_ribbon((42, 14), (44, 8), (48, 5), (53, 4), 1.8, 0.8, "thunder", outline=False, alpha=170)
    # Fluttering crimson silk waist ribbon tails streaming behind gourd
    c.draw_bezier_ribbon((29, 28), (18, 26), (11, 31), (7, 39), 2.2, 0.9, "crimson", outline=True, gold_edge=True)
    c.draw_bezier_ribbon((36, 33), (45, 38), (50, 46), (48, 55), 2.0, 0.8, "crimson", outline=True)
    # Lower plump luminous celadon-white jade bulb + upper graceful bulb
    c.fill_shaded_ellipse(25, 42, 14.5, 13.8, "white_robe", outline=True, light_bias=0.14, dither=0.05)
    c.fill_shaded_ellipse(36, 25, 9.4, 9.4, "white_robe", outline=True, light_bias=0.18, dither=0.04)
    # Subtle warm celadon jade bounce shadow on lower-right curve
    c.draw_bezier_ribbon((17, 49), (26, 54), (35, 49), (37, 41), 2.0, 1.2, "celadon", outline=False, alpha=135)
    # Tightly bound Crimson-Gold Dao Waist Cord around gourd constriction
    c.draw_capsule(25, 29, 39, 37, 2.3, 2.3, "imperial_red", outline=True)
    c.fill_shaded_ellipse(32, 33, 2.6, 2.6, "gold", outline=True, metallic=True)
    # Uncorked gilded spout mouth
    c.fill_shaded_polygon([(38, 17), (44, 12), (49, 17), (43, 22)], "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(45, 15, 2.6, 2.2, "pale_gold", outline=False, light_bias=0.38)
    # Crisp Cinnabar Daoist seal emblem on belly + jade specular highlights
    c.fill_shaded_ellipse(24, 43, 3.2, 3.2, "crimson", outline=False, alpha=210)
    c.px(24, 43, MERIT_GOLD)
    c.px(19, 36, (255, 255, 255))
    c.px(20, 35, (255, 255, 255))
    c.px(32, 20, (255, 255, 255))
    c.draw_sparkle_stars([(55, 8, 2), (49, 13, 1), (14, 24, 1)], (255, 252, 222))
    return _finish_prop(c, ink=(20, 24, 34))


def draw_prop_samadhi_lotus() -> Image.Image:
    """Hong Haier Samadhi True-Fire Crimson Lotus (三昧真火红莲, 80x72)."""
    c = PixelCanvas(80, 72)
    cx, cy = 40.0, 44.0
    c.draw_radial_glow(cx, cy - 4, 34, (255, 92, 24), 0.44, mat=None, rings=5)
    c.set_fg(True)

    def _fire_petal(bx: float, by: float, plen: float, pw: float, ang: float, ramp: str, bias_p: float) -> None:
        ux, uy = math.cos(ang), math.sin(ang)
        nx, ny = -uy, ux
        l_pts, r_pts = [], []
        for i in range(11):
            t = i / 10.0
            w = pw * (math.sin(t * math.pi) ** 0.68) * (1.0 - 0.12 * t * t)
            px, py = bx + ux * (t * plen), by + uy * (t * plen)
            l_pts.append((px + nx * w, py + ny * w))
            r_pts.append((px - nx * w, py - ny * w))
        c.fill_shaded_polygon(l_pts + list(reversed(r_pts[1:-1])), ramp, outline=True, bias=bias_p, dither=0.05)
        tx, ty = bx + ux * plen, by + uy * plen
        mx, my = bx + ux * plen * 0.72, by + uy * plen * 0.72
        c.line(int(round(bx + ux * 4)), int(round(by + uy * 4)), int(round(mx)), int(round(my)), (255, 222, 92))
        c.px(int(round(tx - ux)), int(round(ty - uy)), (255, 252, 215))

    # Back tall flame-crested crimson petals
    for ox, oy, plen, pw, ang, bp in (
        (-13, 3, 25, 7.2, -math.pi * 0.67, 0.04), (13, 3, 25, 7.2, -math.pi * 0.33, -0.02),
        (-6, 1, 29, 7.8, -math.pi * 0.57, 0.12), (6, 1, 29, 7.8, -math.pi * 0.43, 0.06),
        (0, 0, 32, 8.6, -math.pi * 0.50, 0.18),
    ):
        _fire_petal(cx + ox, cy + oy, plen, pw, ang, "vermilion", bp)

    # Roaring golden-white Samadhi flame tongues rising from lotus heart
    c.draw_bezier_ribbon((cx, cy - 6), (cx - 5, cy - 18), (cx + 4, cy - 26), (cx, cy - 35), 4.6, 0.9, "flame", outline=True)
    c.draw_bezier_ribbon((cx - 7, cy - 4), (cx - 14, cy - 14), (cx - 11, cy - 22), (cx - 15, cy - 28), 2.8, 0.7, "flame", outline=False)
    c.draw_bezier_ribbon((cx + 7, cy - 4), (cx + 14, cy - 14), (cx + 11, cy - 22), (cx + 15, cy - 28), 2.8, 0.7, "flame", outline=False)
    c.fill_shaded_ellipse(cx, cy - 8, 6.2, 6.2, "flame", outline=False, light_bias=0.35)
    c.px(int(cx), int(cy - 10), (255, 255, 250))

    # Front spreading radiant crimson lotus petals
    for ox, oy, plen, pw, ang, bp in (
        (-11, 10, 24, 7.8, -math.pi * 0.85, 0.08), (11, 10, 24, 7.8, -math.pi * 0.15, 0.02),
        (-8, 12, 23, 8.0, -math.pi * 0.70, 0.14), (8, 12, 23, 8.0, -math.pi * 0.30, 0.08),
        (0, 14, 23, 9.0, -math.pi * 0.50, 0.22),
    ):
        _fire_petal(cx + ox, cy + oy, plen, pw, ang, "crimson", bp)

    # Gilded lotus pedestal ring underneath
    c.fill_shaded_ellipse(cx, cy + 16, 15.0, 4.2, "gold", outline=True, metallic=True)
    c.draw_sparkle_stars([(40, 7, 2), (14, 20, 2), (66, 20, 2)], (255, 242, 165))
    return _finish_prop(c, ink=(40, 8, 10))


def draw_prop_banana_fan() -> Image.Image:
    """Princess Iron Fan Taiyin Emerald Banana Fan (太阴翠绿芭蕉扇, 80x64)."""
    c = PixelCanvas(80, 64)
    c.draw_radial_glow(48, 28, 30, (68, 235, 168), 0.32, mat=None, rings=4)
    c.set_fg(True)
    # Swirling Taiyin frost-jade wind ribbons curving behind fan
    c.draw_bezier_ribbon((18, 16), (36, 4), (62, 6), (75, 22), 2.2, 0.8, "silk_cyan", outline=False, alpha=175)
    c.draw_bezier_ribbon((36, 56), (56, 56), (70, 46), (76, 32), 2.0, 0.7, "jade", outline=False, alpha=165)
    # Sculpted curved emerald Banana Leaf blade with natural scalloped side notches!
    leaf = [
        (25, 43), (20, 31), (24, 18), (34, 11), (42, 13), (48, 8),
        (60, 10), (68, 18), (64, 22), (73, 27), (68, 39), (58, 47),
        (53, 44), (45, 51), (32, 48),
    ]
    c.fill_shaded_polygon(leaf, "emerald", outline=True, bias=0.12, folds=0.14, dither=0.05)
    # Luminous jade-cyan upper sheen along sunlit curve
    c.draw_bezier_ribbon((26, 24), (39, 13), (56, 12), (66, 20), 2.0, 1.0, "jade", outline=False, bias=0.25, alpha=160)
    # Prominent pale-gold central banana-leaf stem rib & crisp lateral ribs!
    c.draw_capsule(25, 43, 66, 19, 1.8, 0.9, "pale_gold", outline=True, metallic=True)
    for (x0, y0, x1, y1) in (
        (33, 38, 27, 21), (41, 34, 37, 14), (49, 29, 49, 11), (57, 24, 60, 14),
        (36, 37, 45, 47), (44, 32, 56, 44), (53, 27, 65, 36),
    ):
        c.line(x0, y0, x1, y1, RAMPS["jade"][3])
    # Carved antique-gold & obsidian handle with crimson wind tassel
    c.draw_capsule(11, 53, 27, 42, 2.5, 2.3, "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(26, 43, 3.6, 3.6, "jade", outline=True)
    c.draw_bezier_ribbon((11, 53), (8, 57), (12, 60), (19, 60), 2.1, 0.8, "crimson", outline=True)
    c.draw_sparkle_stars([(69, 15, 2), (24, 15, 2), (65, 44, 1)], (188, 255, 224))
    return _finish_prop(c, ink=(8, 26, 18))


def draw_prop_taiji_scroll() -> Image.Image:
    """Taishang Laojun Unfurled Xuanmo Taiji Scroll (展开水墨太极图卷, 96x64)."""
    c = PixelCanvas(96, 64)
    cx, cy = 48.0, 32.0
    c.draw_radial_glow(cx, cy, 34, (242, 228, 178), 0.28, mat=None, rings=4)
    c.set_fg(True)
    # Aged silk-parchment unfurled scroll canvas with gilded brocade borders
    c.fill_shaded_polygon([(12, 11), (84, 11), (84, 53), (12, 53)], "antique_gold", outline=True, metallic=True, bias=0.06)
    c.fill_shaded_polygon([(15, 14), (81, 14), (81, 50), (15, 50)], "pale_gold", outline=True, bias=0.22, dither=0.06)
    # Xuanmo atmospheric ink-wash distant mountains & misty cloud strokes on both wings!
    c.fill_shaded_polygon([(16, 48), (22, 34), (29, 41), (34, 30), (38, 48)], "obsidian", outline=False, alpha=185)
    c.fill_shaded_polygon([(58, 48), (64, 31), (70, 39), (76, 33), (80, 48)], "obsidian", outline=False, alpha=185)
    c.draw_bezier_ribbon((17, 22), (24, 18), (30, 23), (36, 20), 1.6, 0.9, "ink_black", outline=False, alpha=165)
    c.draw_bezier_ribbon((60, 20), (66, 24), (72, 18), (79, 22), 1.6, 0.9, "ink_black", outline=False, alpha=165)
    # Crisp Central Curved S-Curve Taiji Yin-Yang & Subtle Golden Bagua Ring!
    c.draw_bagua_halo(cx, cy, 17.5, 14.2, "antique_gold", spokes=8, alpha=215)
    c.draw_taiji_medallion(cx, cy, 12.2, "white_robe", "ink_black", "gold")
    # Carved left & right dark-obsidian scroll rollers with lustrous jade finial knobs!
    for rx in (10, 86):
        c.draw_capsule(rx, 8, rx, 56, 3.2, 3.2, "obsidian", outline=True, metallic=True)
        c.fill_shaded_ellipse(rx, 6, 3.4, 2.8, "jade", outline=True)
        c.fill_shaded_ellipse(rx, 58, 3.4, 2.8, "jade", outline=True)
        c.fill_shaded_ellipse(rx, 12, 3.4, 1.8, "gold", outline=True, metallic=True)
        c.fill_shaded_ellipse(rx, 52, 3.4, 1.8, "gold", outline=True, metallic=True)
    # Tiny cinnabar Dao seal stamp on scroll corner
    c.fill_shaded_polygon([(73, 41), (78, 41), (78, 46), (73, 46)], "crimson", outline=False)
    c.px(75, 43, MERIT_GOLD)
    c.draw_sparkle_stars([(48, 8, 2), (48, 56, 2)], (255, 246, 188))
    return _finish_prop(c, ink=(20, 16, 24))


def draw_prop_fuxi_guqin() -> Image.Image:
    """Fuxi Seven-String Innate Guqin Zither (七弦先天伏羲琴, 96x48)."""
    c = PixelCanvas(96, 48)
    cy = 26.0
    c.draw_radial_glow(48, cy - 3, 28, (132, 232, 255), 0.28, mat=None, rings=4)
    c.set_fg(True)
    # Delicate golden-cyan harmonic soundwave arcs resonating above the Guqin!
    c.draw_bezier_ribbon((26, 12), (40, 5), (56, 5), (70, 12), 1.5, 0.8, "thunder", outline=False, alpha=190)
    c.draw_bezier_ribbon((34, 15), (44, 10), (54, 10), (64, 15), 1.2, 0.7, "pale_gold", outline=False, alpha=210)
    # Fluttering crimson silk tassels hanging from tuning end (right) & phoenix tail (left)
    c.draw_bezier_ribbon((11, cy + 4), (6, cy + 10), (9, cy + 15), (14, cy + 17), 1.8, 0.8, "crimson", outline=True)
    c.draw_bezier_ribbon((84, cy + 5), (88, cy + 11), (84, cy + 16), (79, cy + 17), 1.8, 0.8, "crimson", outline=True)
    # Sculpted Zhongni-style antique Guqin soundboard body (taller clear lacquered face for distinct 7 strings!)
    body = [
        (8, cy - 8), (22, cy - 8), (28, cy - 10), (48, cy - 10),
        (58, cy - 12), (76, cy - 12), (87, cy - 10), (90, cy - 4),
        (90, cy + 5), (87, cy + 11), (76, cy + 12), (58, cy + 12),
        (48, cy + 10), (28, cy + 10), (22, cy + 8), (8, cy + 8),
    ]
    c.fill_shaded_polygon(body, "zhibao_lacquer", outline=True, metallic=True, bias=-0.04, dither=0.04)
    # Recessed dark ink-lacquer string-bed contrast plate so every golden string gleams crisply!
    c.fill_shaded_polygon([(14, cy - 7), (80, cy - 8), (80, cy + 8), (14, cy + 7)], "ink_black", outline=False)
    # Burnished antique-gold bridge (岳山) & tail nut (龙龈)
    c.draw_capsule(13, cy - 7, 13, cy + 7, 1.5, 1.5, "gold", outline=True, metallic=True)
    c.draw_capsule(82, cy - 10, 82, cy + 10, 1.8, 1.8, "gold", outline=True, metallic=True)
    # 7 distinct separated luminous Innate Dao Guqin Strings (2px pitch across 12px span)!
    for i in range(7):
        sy = int(round(cy - 6 + i * 2.0))
        col = (255, 248, 190) if i % 2 == 0 else (152, 236, 255)
        c.line(15, sy, 80, sy, col)
    # Luminous Jade Hui (徽) position studs along upper lacquer rim
    for hx in (24, 32, 40, 48, 56, 64, 72):
        c.px(hx, int(cy - 9), (138, 255, 224))
        c.px(hx, int(cy - 10), (76, 210, 180))
    # Subtle Bagua inlay motif near head
    c.fill_shaded_ellipse(86, cy, 2.2, 2.2, "gold", outline=False)
    c.draw_sparkle_stars([(48, 6, 2), (24, 12, 1), (72, 12, 1)], (215, 248, 255))
    return _finish_prop(c, ink=(22, 8, 14))


def draw_prop_willow_dew() -> Image.Image:
    """Guanyin Willow Branch & White-Jade Vase of Purity Nectar (杨柳枝净瓶甘露, 64x80)."""
    c = PixelCanvas(64, 80)
    c.draw_radial_glow(36, 36, 30, (98, 248, 212), 0.34, mat=None, rings=5)
    c.set_fg(True)
    # Graceful arching Willow Branch rising from vase neck & drooping to the right!
    c.draw_bezier_ribbon((24, 30), (30, 12), (46, 8), (54, 24), 1.7, 0.9, "earth", outline=True)
    c.draw_bezier_ribbon((42, 12), (50, 16), (55, 28), (52, 44), 1.3, 0.7, "emerald", outline=True)
    # Slender emerald willow leaves hanging gracefully along the branch
    for (lx, ly, dx, dy) in (
        (33, 14, -5, 8), (39, 12, -3, 10), (46, 14, 3, 10),
        (51, 20, 6, 8), (54, 28, 5, 9), (53, 37, 3, 10),
        (48, 24, -4, 9), (44, 18, 2, 9),
    ):
        c.fill_shaded_polygon(
            [(lx, ly), (lx + dx * 0.45 - 2, ly + dy * 0.45), (lx + dx, ly + dy), (lx + dx * 0.45 + 2, ly + dy * 0.45)],
            "emerald", outline=True, bias=0.18,
        )
    # Sculpted White-Jade Vase of Purity (玉净瓶) on lower-left
    # Flared lotus foot
    c.fill_shaded_polygon([(16, 72), (32, 72), (29, 65), (19, 65)], "pale_gold", outline=True, metallic=True)
    # Plump pear-shaped white-celadon jade vase body
    c.fill_shaded_ellipse(24, 53, 12.2, 14.5, "white_robe", outline=True, light_bias=0.16, dither=0.04)
    c.draw_bezier_ribbon((17, 60), (24, 65), (32, 60), (34, 50), 1.8, 1.1, "celadon", outline=False, alpha=145)
    # Graceful narrow neck & gilded collar + lotus mouth
    c.fill_shaded_polygon([(20, 41), (28, 41), (27, 29), (21, 29)], "white_robe", outline=True, bias=0.14)
    c.draw_capsule(19, 39, 29, 39, 1.6, 1.6, "gold", outline=True, metallic=True)
    c.fill_shaded_polygon([(18, 27), (30, 27), (28, 30), (20, 30)], "pale_gold", outline=True, metallic=True)
    # Subtle sculpted jade lotus relief on vase belly & highlight
    c.px(19, 48, (255, 255, 255))
    c.px(20, 47, (255, 255, 255))
    c.fill_shaded_ellipse(24, 55, 3.2, 4.2, "jade", outline=False, alpha=170)
    # Radiant Glowing Sweet-Dew Nectar Drops (甘露水滴) falling from willow tip!
    for (dx, dy, sr) in ((50, 50, 3.8), (44, 60, 3.2), (55, 62, 2.8), (47, 70, 2.4)):
        c.draw_radial_glow(dx, dy, sr * 2.8, (118, 255, 228), 0.48, mat=None, rings=3)
        c.fill_shaded_polygon([(dx, dy - sr * 1.4), (dx + sr, dy + sr * 0.4), (dx, dy + sr * 1.2), (dx - sr, dy + sr * 0.4)], "silk_cyan", outline=True, bias=0.28)
        c.px(int(dx - 1), int(dy), (255, 255, 255))
    c.draw_sparkle_stars([(50, 48, 2), (38, 10, 2), (16, 42, 1)], (205, 255, 242))
    return _finish_prop(c, ink=(10, 24, 26))


def draw_prop_cosmos_sleeve() -> Image.Image:
    """Zhenyuan Sleeve-Containing-the-Cosmos Starry Vortex (星漩乾坤袖影, 96x64)."""
    c = PixelCanvas(96, 64)
    c.draw_radial_glow(66, 32, 30, (132, 92, 255), 0.42, mat=None, rings=5)
    c.set_fg(True)
    # Swirling cosmic starry vortex emerging from wide sleeve mouth on right!
    vx, vy = 68.0, 32.0
    c.fill_shaded_ellipse(vx, vy, 23.0, 23.0, "xuanmo_abyss", outline=True, light_bias=-0.12)
    # 3 Spiraling Galaxy Starlight Arms inside the sleeve cosmos!
    for arm in range(3):
        a0 = arm * (2 * math.pi / 3.0)
        pts = []
        for i in range(14):
            t = i / 13.0
            r = 3.0 + t * 19.5
            ang = a0 + t * 2.45
            pts.append((vx + math.cos(ang) * r, vy + math.sin(ang) * r))
        ramp_a = "thunder" if arm == 0 else ("xiantian_violet" if arm == 1 else "pale_gold")
        c.draw_bezier_ribbon(pts[0], pts[4], pts[9], pts[13], 2.6, 0.8, ramp_a, outline=False, alpha=225)
    c.fill_shaded_ellipse(vx, vy, 5.2, 5.2, "pale_gold", outline=False, light_bias=0.35)
    c.px(int(vx), int(vy), (255, 255, 255))
    # Sweeping Grand Daoist Celestial Brocade Wide Sleeve curving gracefully with billowing lower drape!
    sleeve = [
        (5, 16), (26, 12), (48, 8), (62, 10), (53, 24), (53, 42),
        (64, 54), (44, 58), (20, 56), (9, 44), (12, 30), (5, 24),
    ]
    c.fill_shaded_polygon(sleeve, "indigo", outline=True, folds=0.24, bias=0.06, dither=0.06)
    # Flowing Daoist silk sleeve fold drapes & fluttering pale ribbon edge
    c.draw_bezier_ribbon((7, 18), (24, 15), (40, 14), (54, 14), 2.4, 1.4, "azure", outline=False, alpha=175)
    c.draw_bezier_ribbon((11, 44), (26, 51), (42, 53), (56, 51), 2.6, 1.6, "white_robe", outline=False, alpha=165)
    c.draw_bezier_ribbon((58, 10), (51, 22), (51, 42), (60, 54), 2.8, 2.8, "gold", outline=True, metallic=True)
    c.draw_cloud_scroll(32, 33, 1.1, "pale_gold", MAT_GOLD, flip_x=1)
    # Swirling cosmic starlight ribbons spilling out past the wide sleeve rim!
    c.draw_bezier_ribbon((56, 22), (72, 10), (88, 16), (91, 32), 1.8, 0.7, "thunder", outline=False, alpha=210)
    c.draw_bezier_ribbon((56, 42), (72, 54), (88, 48), (91, 32), 1.8, 0.7, "xiantian_violet", outline=False, alpha=210)
    c.draw_sparkle_stars([(76, 18, 2), (84, 38, 2), (62, 48, 1), (72, 31, 2), (88, 24, 1)], (245, 248, 255))
    return _finish_prop(c, ink=(10, 8, 24))


def draw_prop_xingtian_shield() -> Image.Image:
    """Xingtian Archaic Taotie Bronze War Shield (饕餮古盾干, 64x72)."""
    c = PixelCanvas(64, 72)
    cx, cy = 32.0, 36.0
    c.draw_radial_glow(cx, cy, 32, (235, 118, 42), 0.28, mat=None, rings=4)
    c.set_fg(True)
    # Heavy archaic rectangular-beveled bronze-obsidian shield silhouette (干)
    outer = [(12, 8), (32, 4), (52, 8), (56, 22), (54, 52), (46, 65), (32, 68), (18, 65), (10, 52), (8, 22)]
    inner = [(16, 13), (32, 10), (48, 13), (51, 24), (49, 50), (42, 60), (32, 62), (22, 60), (15, 50), (13, 24)]
    c.fill_shaded_polygon(outer, "bronze", outline=True, metallic=True, bias=0.10, dither=0.06)
    c.fill_shaded_polygon(inner, "obsidian", outline=True, metallic=True, bias=-0.06, dither=0.06)
    # Sculpted Fierce Bronze Taotie Mythic Beast Relief (饕餮青铜兽面纹) across shield center!
    # Sweeping connected C-scroll bronze Taotie ram-horns framing top of face
    c.draw_bezier_ribbon((30, 25), (22, 14), (14, 17), (16, 28), 2.8, 1.5, "bronze", outline=True, metallic=True)
    c.draw_bezier_ribbon((34, 25), (42, 14), (50, 17), (48, 28), 2.8, 1.5, "bronze", outline=True, metallic=True)
    # Menacing furrowed V-shaped bronze brow crest & raised central nasal flange
    c.fill_shaded_polygon([(16, 23), (27, 29), (32, 26), (37, 29), (48, 23), (44, 31), (32, 33), (20, 31)], "gold", outline=True, metallic=True, bias=0.14)
    c.fill_shaded_polygon([(30, 22), (34, 22), (35, 47), (29, 47)], "bronze", outline=True, metallic=True, bias=0.18)
    # Twin glaring slit-angled incandescent crimson-gold Taotie eyes!
    for ex, sgn in ((22, -1), (42, 1)):
        c.fill_shaded_polygon([(ex - 5, 32 - sgn), (ex + 5, 32 + sgn), (ex + 3, 36 + sgn), (ex - 4, 36 - sgn)], "crimson", outline=True)
        c.px(ex, 34, (255, 248, 148))
        c.px(ex - sgn, 34, (255, 118, 36))
    # Curled bronze cheek-scrolls & ferocious wide fanged Taotie war-maw!
    c.draw_bezier_ribbon((16, 39), (19, 46), (26, 48), (30, 45), 2.2, 1.4, "bronze", outline=True, metallic=True)
    c.draw_bezier_ribbon((48, 39), (45, 46), (38, 48), (34, 45), 2.2, 1.4, "bronze", outline=True, metallic=True)
    c.fill_shaded_polygon([(20, 48), (44, 48), (41, 56), (32, 54), (23, 56)], "zhibao_lacquer", outline=True)
    # Razor protruding curved bronze-ivory fangs
    for fx, fh in ((22, 4), (27, 3), (37, 3), (42, 4)):
        c.line(fx, 48, fx, 48 + fh, (255, 236, 178))
        c.line(fx + 1, 48, fx + 1, 47 + fh, RAMPS["gold"][3])
    # 6 Heavy riveted bronze border bosses
    for (bx, by) in ((14, 14), (50, 14), (12, 36), (52, 36), (19, 59), (45, 59)):
        c.fill_shaded_ellipse(bx, by, 2.2, 2.2, "gold", outline=True, metallic=True)
    # Battle-scarred diagonal bronze scratch gleam
    c.line(18, 20, 46, 50, (255, 214, 142, 135))
    return _finish_prop(c, ink=(26, 12, 10))


def draw_prop_xingtian_axe() -> Image.Image:
    """Xingtian Blazing Archaic Qi Battle Axe (烈焰战斧戚, 80x72)."""
    c = PixelCanvas(80, 72)
    c.draw_radial_glow(52, 30, 30, (255, 92, 28), 0.36, mat=None, rings=5)
    c.set_fg(True)
    # Heavy archaic iron-bronze war haft angled SW -> NE with crimson pommel tassel
    c.draw_bezier_ribbon((10, 62), (7, 67), (14, 69), (21, 65), 2.3, 0.9, "crimson", outline=True)
    c.draw_capsule(10, 62, 54, 18, 3.3, 3.5, "bronze", outline=True, metallic=True)
    c.fill_shaded_ellipse(10, 62, 4.2, 4.2, "gold", outline=True, metallic=True)
    for t in (0.24, 0.38, 0.52):
        c.fill_shaded_ellipse(10 + 44 * t, 62 - 44 * t, 3.8, 2.0, "imperial_red", outline=True)
    # Rear spiked bronze hammer spur
    c.fill_shaded_polygon([(42, 22), (30, 12), (38, 31)], "bronze", outline=True, metallic=True)
    # Massive Broad Archaic Yue/Qi Flared Bronze-Obsidian Axe Blade!
    blade = [(44, 20), (58, 7), (73, 14), (75, 34), (69, 53), (52, 56), (43, 39)]
    c.fill_shaded_polygon(blade, "obsidian", outline=True, metallic=True, bias=0.06, dither=0.06)
    # Engraved bronze Taotie cheek collar & circular ritual cutout hole
    c.fill_shaded_polygon([(43, 21), (56, 15), (59, 32), (52, 44), (43, 37)], "bronze", outline=True, metallic=True, bias=0.14)
    c.fill_shaded_ellipse(56, 31, 4.2, 4.2, "flame", outline=True, light_bias=0.25)
    c.fill_shaded_ellipse(56, 31, 2.0, 2.0, "obsidian", outline=False)
    # Glowing molten magma cracks + blazing crimson-flame crescent war edge!
    c.draw_jagged_crack([(56, 23), (65, 21), (72, 24)], 1.1, "flame")
    c.draw_jagged_crack([(56, 38), (64, 42), (69, 48)], 1.1, "flame")
    c.draw_bezier_ribbon((58, 7), (73, 14), (75, 34), (68, 53), 3.1, 2.8, "vermilion", outline=True)
    c.draw_bezier_ribbon((60, 8), (74, 15), (76, 34), (69, 52), 1.5, 1.3, "flame", outline=False)
    c.draw_sparkle_stars([(74, 16, 2), (72, 46, 2)], (255, 236, 155))
    return _finish_prop(c, ink=(30, 8, 10))


def draw_prop_sea_pearl_orb() -> Image.Image:
    """Zhao Gongming Violet-Azure Lustrous Sea-Calming Pearl (紫青流光定海珠, 56x56)."""
    c = PixelCanvas(56, 56)
    cx, cy = 28.0, 28.0
    c.draw_radial_glow(cx, cy, 26, (108, 210, 255), 0.42, mat=None, rings=5)
    c.set_fg(True)
    # Back orbital luminous water-violet ribbon arc
    c.draw_bezier_ribbon((6, 34), (10, 14), (42, 8), (50, 22), 2.0, 1.0, "xiantian_violet", outline=False, alpha=190)
    # Pixel-by-pixel spherical iridescent Sea-Calming Pearl with violet->azure->celadon nebula!
    rad = 15.5
    for y in range(10, 47):
        for x in range(10, 47):
            dx, dy = x - cx, y - cy
            d = math.hypot(dx, dy)
            if d <= rad:
                u = d / rad
                z = math.sqrt(max(0.0, 1.0 - u * u))
                nx, ny = dx / rad, dy / rad
                ndotl = nx * -0.52 + ny * -0.62 + z * 0.68
                swirl = math.sin(nx * 4.2 - ny * 3.1 + z * 2.5) * 0.5 + 0.5
                if d > rad - 1.1:
                    col = RAMPS["indigo"][0]
                elif swirl > 0.58:
                    col = c.sample_ramp("azure", 0.30 + ndotl * 0.58 + 0.14 * (1.0 - u), x, y, dither=0.10)
                elif swirl > 0.25:
                    col = c.sample_ramp("xiantian_violet", 0.28 + ndotl * 0.54, x, y, dither=0.10)
                else:
                    col = c.sample_ramp("silk_cyan", 0.34 + ndotl * 0.56, x, y, dither=0.10)
                # Subtle bright cyan-violet rim bounce on bottom-right
                if u > 0.72 and (nx + ny) > 0.35:
                    col = (min(255, col[0] + 45), min(255, col[1] + 75), min(255, col[2] + 95))
                c.px(x, y, col, MAT_CRYSTAL)
    # Crisp glassy crescent specular highlight upper-left
    c.fill_shaded_ellipse(22, 21, 4.0, 2.5, "white_robe", outline=False, light_bias=0.38)
    c.px(21, 20, (255, 255, 255))
    c.px(22, 20, (255, 255, 255))
    c.px(23, 21, (255, 255, 255))
    # Front translucent azure-gold orbital tide ribbon crossing pearl
    c.draw_bezier_ribbon((8, 36), (22, 46), (42, 40), (50, 24), 2.3, 0.9, "thunder", outline=False, alpha=215)
    c.draw_sparkle_stars([(12, 13, 2), (44, 42, 2), (45, 13, 1)], (215, 248, 255))
    return _finish_prop(c, ink=(12, 14, 34))


def draw_prop_golden_dipper() -> Image.Image:
    """Yunxiao Hunyuan Golden Dipper Vessel (混元金斗, 72x64)."""
    c = PixelCanvas(72, 64)
    cx = 36.0
    c.draw_radial_glow(cx, 24, 30, (255, 198, 72), 0.38, mat=None, rings=5)
    c.set_fg(True)
    # Swirling crimson-gold primal energy vortex erupting from open vessel mouth!
    c.draw_bezier_ribbon((cx, 26), (cx - 10, 16), (cx + 12, 11), (cx - 4, 4), 3.4, 0.9, "flame", outline=False, alpha=215)
    c.draw_bezier_ribbon((cx, 26), (cx + 10, 18), (cx - 12, 12), (cx + 6, 5), 2.6, 0.8, "thunder", outline=False, alpha=200)
    # Rear gilded interior rim & dark mystical void mouth
    c.fill_shaded_polygon([(12, 23), (60, 23), (56, 30), (16, 30)], "gold", outline=True, metallic=True, bias=0.18)
    c.fill_shaded_polygon([(17, 24), (55, 24), (52, 29), (20, 29)], "xuanmo_abyss", outline=False)
    c.fill_shaded_ellipse(cx, 26, 10.0, 2.6, "flame", outline=False, alpha=210)
    # Heavy Ornate Tapered Square-Beveled Burnished Gold Dou-Vessel Body!
    c.fill_shaded_polygon([(14, 27), (58, 27), (50, 52), (22, 52)], "gold", outline=True, metallic=True, bias=0.06, dither=0.06)
    # Sculpted crimson-lacquer & bronze Taotie frieze across front panel
    c.fill_shaded_polygon([(20, 32), (52, 32), (47, 46), (25, 46)], "zhibao_lacquer", outline=True)
    c.draw_taotie_band(24, 35, 24, 8, "gold", MAT_GOLD)
    # Heavy golden dragon-ear handles flanking vessel rim
    c.draw_bezier_ribbon((14, 26), (5, 24), (6, 37), (16, 39), 2.3, 1.9, "gold", outline=True, metallic=True)
    c.draw_bezier_ribbon((58, 26), (67, 24), (66, 37), (56, 39), 2.3, 1.9, "gold", outline=True, metallic=True)
    # Flared carved golden lotus foot base
    c.fill_shaded_polygon([(19, 52), (53, 52), (56, 58), (16, 58)], "antique_gold", outline=True, metallic=True)
    c.draw_sparkle_stars([(36, 8, 2), (16, 16, 2), (56, 16, 2)], (255, 246, 178))
    return _finish_prop(c, ink=(36, 14, 10))


def draw_prop_fire_hood() -> Image.Image:
    """Taiyi Nine-Dragon Divine Fire Hood (九龙神火罩, 80x80)."""
    c = PixelCanvas(80, 80)
    cx = 40.0
    c.draw_radial_glow(cx, 44, 35, (255, 118, 34), 0.42, mat=None, rings=5)
    c.set_fg(True)
    # Roaring incandescent Samadhi inner core visible through dome lattice!
    dome = [
        (16, 62), (15, 42), (20, 26), (30, 17), (40, 14),
        (50, 17), (60, 26), (65, 42), (64, 62),
    ]
    c.fill_shaded_polygon(dome, "vermilion", outline=True, bias=0.14, dither=0.06)
    c.fill_shaded_ellipse(cx, 44, 15.0, 18.0, "flame", outline=False, light_bias=0.25)
    c.fill_shaded_ellipse(cx, 46, 8.0, 10.0, "pale_gold", outline=False, light_bias=0.35)
    # Ornate Gilded Bell-Cage Structural Ribs enclosing the fire dome!
    for rx_off in (-16, -8, 0, 8, 16):
        c.draw_bezier_ribbon(
            (cx + rx_off * 0.25, 15), (cx + rx_off * 1.15, 28), (cx + rx_off * 1.35, 46), (cx + rx_off * 1.32, 62),
            1.7, 1.9, "gold", outline=True, metallic=True,
        )
    # Top Golden Lotus Spire Finial & Flared Scalloped Base Rim
    c.draw_capsule(cx, 15, cx, 5, 2.2, 0.9, "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(cx, 14, 7.5, 3.6, "gold", outline=True, metallic=True)
    c.fill_shaded_polygon([(11, 61), (69, 61), (73, 68), (7, 68)], "gold", outline=True, metallic=True, bias=0.10)
    c.draw_taotie_band(15, 62, 50, 4, "zhibao_lacquer", MAT_GOLD)
    # Twin Coiling Crimson-Gold Fire Dragons spiraling vibrantly around the hood!
    c.draw_bezier_ribbon((14, 56), (26, 46), (52, 42), (66, 30), 3.4, 2.0, "crimson", outline=True, scales=True, gold_edge=True)
    c.draw_bezier_ribbon((66, 54), (50, 38), (26, 34), (16, 22), 3.2, 1.8, "flame", outline=True, scales=True, gold_edge=True)
    # Sculpted miniature dragon heads with glowing golden eyes!
    for (dx, dy) in ((66, 29), (16, 22)):
        c.fill_shaded_ellipse(dx, dy, 4.2, 3.4, "gold", outline=True, metallic=True)
        c.px(dx, dy, (255, 255, 235))
    # Flame licks emerging beneath the hood rim
    for fx in (20, 32, 40, 48, 60):
        c.draw_bezier_ribbon((fx, 68), (fx - 2, 72), (fx + 2, 74), (fx, 77), 2.2, 0.7, "flame", outline=False)
    c.draw_sparkle_stars([(40, 5, 2), (10, 38, 2), (70, 38, 2)], (255, 244, 168))
    return _finish_prop(c, ink=(38, 10, 10))


def draw_prop_wind_thunder_wing() -> Image.Image:
    """Leizhenzi Twin Wind & Thunder Crackling Wings (风雷双翼电芒, 96x64)."""
    c = PixelCanvas(96, 64)
    cx, cy = 48.0, 34.0
    c.draw_radial_glow(24, 28, 24, (58, 235, 178), 0.34, mat=None, rings=4)
    c.draw_radial_glow(72, 28, 24, (112, 198, 255), 0.38, mat=None, rings=4)
    c.set_fg(True)
    # LEFT WING — Emerald-Cyan Sharp Raptor Gale Wing (风翼) with serrated primary flight feathers!
    w_left_upper = [(44, 34), (34, 16), (16, 6), (4, 8), (11, 18), (6, 20), (16, 28), (28, 34)]
    w_left_mid = [(43, 36), (26, 27), (6, 27), (15, 34), (10, 38), (22, 41), (34, 41)]
    w_left_low = [(43, 38), (28, 40), (14, 49), (24, 51), (22, 46), (34, 47), (41, 43)]
    c.fill_shaded_polygon(w_left_low, "jade", outline=True, bias=-0.04)
    c.fill_shaded_polygon(w_left_mid, "emerald", outline=True, bias=0.06)
    c.fill_shaded_polygon(w_left_upper, "silk_cyan", outline=True, bias=0.16, dither=0.05)
    c.draw_bezier_ribbon((42, 32), (28, 17), (15, 10), (5, 9), 2.3, 0.9, "pale_gold", outline=False)
    c.draw_bezier_ribbon((32, 48), (16, 54), (7, 45), (5, 32), 1.8, 0.7, "silk_cyan", outline=False, alpha=210)

    # RIGHT WING — Electric Azure-Violet Sharp Lightning Pinions (雷翼) flaring dramatically right!
    w_right_upper = [(52, 34), (62, 16), (80, 6), (92, 8), (85, 18), (90, 20), (80, 28), (68, 34)]
    w_right_mid = [(53, 36), (70, 27), (90, 27), (81, 34), (86, 38), (74, 41), (62, 41)]
    w_right_low = [(53, 38), (68, 40), (82, 49), (72, 51), (74, 46), (62, 47), (55, 43)]
    c.fill_shaded_polygon(w_right_low, "indigo", outline=True, bias=-0.04)
    c.fill_shaded_polygon(w_right_mid, "azure", outline=True, bias=0.08)
    c.fill_shaded_polygon(w_right_upper, "thunder", outline=True, bias=0.16, dither=0.05)
    c.draw_bezier_ribbon((54, 32), (68, 18), (80, 12), (90, 11), 2.2, 0.9, "gold", outline=False)
    # Jagged electric lightning arcs crackling across Thunder Wing!
    c.draw_jagged_crack([(56, 32), (68, 24), (76, 32), (88, 20)], 1.4, "thunder", glow_col=(145, 232, 255))
    c.draw_jagged_crack([(62, 42), (72, 36), (82, 44)], 1.1, "pale_gold")

    # Central Ornate Bronze-Gold Wind-Thunder Back Clasp Crest
    c.fill_shaded_polygon([(cx, cy - 10), (cx + 8, cy), (cx, cy + 10), (cx - 8, cy)], "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(cx, cy, 3.6, 3.6, "thunder", outline=True, light_bias=0.25)
    c.px(int(cx), int(cy), (255, 255, 255))
    c.draw_sparkle_stars([(8, 10, 2), (88, 10, 2), (48, 22, 2)], (220, 252, 255))
    return _finish_prop(c, ink=(10, 16, 30))


def draw_prop_talisman_seal() -> Image.Image:
    """Flying Gold-Trimmed Daoist Talisman Seal (金纹符箓飞印, 48x64)."""
    c = PixelCanvas(48, 64)
    c.draw_radial_glow(24, 32, 24, (255, 206, 86), 0.38, mat=None, rings=4)
    c.set_fg(True)
    # Slightly angled fluttering imperial golden-parchment talisman slip!
    slip = [(13, 6), (38, 9), (35, 57), (10, 54)]
    inner = [(16, 10), (35, 12), (32, 53), (13, 51)]
    c.fill_shaded_polygon(slip, "gold", outline=True, metallic=True, bias=0.14)
    c.fill_shaded_polygon(inner, "pale_gold", outline=True, bias=0.18, dither=0.05)
    # Crisp vermilion imperial seal header (敕令三清印)
    c.fill_shaded_polygon([(18, 13), (32, 15), (31, 21), (17, 19)], "crimson", outline=False)
    c.line(20, 16, 29, 17, MERIT_GOLD)
    c.px(25, 15, MERIT_GOLD)
    c.px(24, 18, MERIT_GOLD)
    # Stylized Daoist cinnabar calligraphic talisman zigzag runes down center!
    c.draw_jagged_crack([(24, 23), (29, 27), (19, 32), (28, 37), (19, 42), (26, 48)], 1.3, "crimson")
    c.line(18, 28, 30, 29, MERIT_CINNABAR)
    c.line(17, 39, 29, 40, MERIT_CINNABAR)
    # Bottom luminous Daoist swirl seal & fluttering gold sparks
    c.fill_shaded_ellipse(23, 48, 3.0, 2.2, "crimson", outline=False)
    c.px(23, 48, (255, 245, 188))
    c.draw_sparkle_stars([(9, 14, 2), (40, 26, 2), (38, 52, 2), (10, 46, 1)], (255, 246, 168))
    return _finish_prop(c, ink=(42, 14, 10))


def draw_prop_pagoda_tower() -> Image.Image:
    """Li Jing Seven-Treasure Linglong Golden Pagoda (七宝玲珑塔, 64x80)."""
    c = PixelCanvas(64, 80)
    cx = 32.0
    c.draw_radial_glow(cx, 42, 32, (255, 210, 86), 0.36, mat=None, rings=5)
    c.set_fg(True)
    # Radiant carved lotus base pedestal
    c.fill_shaded_polygon([(12, 72), (52, 72), (48, 65), (16, 65)], "gold", outline=True, metallic=True)
    c.fill_shaded_polygon([(16, 66), (48, 66), (44, 62), (20, 62)], "zhibao_lacquer", outline=True)
    # 5 stacked concave upturned golden pagoda tiers with glowing emerald-gold shrine doors!
    y = 62.0
    for t in range(5):
        w = 21.0 - t * 2.8
        h = 8.4 - t * 0.45
        c.fill_shaded_polygon(
            [(cx - w * 0.62, y), (cx + w * 0.62, y), (cx + w * 0.56, y - h), (cx - w * 0.56, y - h)],
            "zhibao_lacquer", outline=True, bias=0.06,
        )
        # Glowing lotus shrine window
        c.fill_shaded_ellipse(cx, y - h * 0.48, max(1.8, 2.6 - t * 0.2), max(2.0, h * 0.35), "flame", outline=False)
        c.px(int(cx), int(y - h * 0.5), (255, 255, 232))
        # Sweeping concave golden eaves (飞檐)
        ey = y - h
        eave = [
            (cx - w - 3.5, ey - 2.6), (cx - w * 0.78, ey + 1.4),
            (cx + w * 0.78, ey + 1.4), (cx + w + 3.5, ey - 2.6),
            (cx + w * 0.50, ey - 3.4), (cx - w * 0.50, ey - 3.4),
        ]
        c.fill_shaded_polygon(eave, "gold", outline=True, metallic=True, bias=0.14)
        y = ey - 2.8
    # Towering golden spire finial
    c.draw_capsule(cx, y + 1, cx, max(5.0, y - 12.0), 1.8, 0.7, "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(cx, max(8.0, y - 6.0), 2.6, 2.2, "pale_gold", outline=True, metallic=True)
    c.draw_sparkle_stars([(32, 6, 2), (10, 44, 2), (54, 44, 2)], (255, 248, 176))
    return _finish_prop(c, ink=(36, 12, 10))


def draw_prop_golden_bell() -> Image.Image:
    """Primordial Protective Golden Bell (太古护体金钟, 64x72)."""
    c = PixelCanvas(64, 72)
    cx = 32.0
    c.draw_radial_glow(cx, 40, 30, (255, 212, 82), 0.38, mat=None, rings=5)
    c.set_fg(True)
    # Coiled bronze-gold dragon suspension loop (蒲牢钟钮) on crown
    c.draw_bezier_ribbon((24, 16), (24, 6), (40, 6), (40, 16), 2.4, 2.4, "gold", outline=True, metallic=True)
    c.fill_shaded_ellipse(cx, 15, 8.5, 4.0, "antique_gold", outline=True, metallic=True)
    # Monumental flared antique-gold bell body
    bell = [
        (21, 17), (43, 17), (48, 32), (53, 52), (57, 60),
        (46, 63), (32, 64), (18, 63), (7, 60), (11, 52), (16, 32),
    ]
    c.fill_shaded_polygon(bell, "gold", outline=True, metallic=True, bias=0.10, dither=0.06)
    # Deep glowing resonance rim cavity beneath bell skirt
    c.fill_shaded_ellipse(cx, 61, 21.0, 4.2, "flame", outline=True, light_bias=0.16)
    c.fill_shaded_ellipse(cx, 61, 15.0, 2.4, "obsidian", outline=False)
    # Engraved Taotie cloud-thunder relief bands & glowing Bagua medallion on front!
    c.draw_taotie_band(17, 25, 30, 6, "antique_gold", MAT_GOLD)
    c.draw_taotie_band(13, 47, 38, 6, "antique_gold", MAT_GOLD)
    c.draw_bagua_halo(cx, 39, 9.5, 6.5, "pale_gold", spokes=8, alpha=240)
    c.fill_shaded_ellipse(cx, 39, 4.2, 4.2, "flame", outline=True, light_bias=0.25)
    c.px(int(cx), 39, (255, 255, 240))
    c.draw_sparkle_stars([(12, 22, 2), (52, 22, 2), (32, 6, 2)], (255, 248, 178))
    return _finish_prop(c, ink=(36, 14, 10))


ALL_PROPS = [
    ("prop_wind_fire_wheel", draw_prop_wind_fire_wheel),
    ("prop_fire_spear", draw_prop_fire_spear),
    ("prop_universe_ring", draw_prop_universe_ring),
    ("prop_huntian_silk", draw_prop_huntian_silk),
    ("prop_third_eye", draw_prop_third_eye),
    ("prop_tri_glaive", draw_prop_tri_glaive),
    ("prop_xiaotian_hound", draw_prop_xiaotian_hound),
    ("prop_five_stones", draw_prop_five_stones),
    ("prop_stone_red", lambda: _draw_single_stone("crimson", (255, 130, 118))),
    ("prop_stone_gold", lambda: _draw_single_stone("gold", (255, 238, 128))),
    ("prop_stone_jade", lambda: _draw_single_stone("jade", (135, 255, 222))),
    ("prop_stone_azure", lambda: _draw_single_stone("azure", (135, 225, 255))),
    ("prop_stone_violet", lambda: _draw_single_stone("violet", (222, 160, 255))),
    ("prop_sword_zhuxian", lambda: _draw_immortal_sword("crimson", (255, 108, 92), "gold", "obsidian", "zhuxian")),
    ("prop_sword_luxian", lambda: _draw_immortal_sword("jade", (125, 255, 218), "pale_gold", "dark_hair", "luxian")),
    ("prop_sword_xianxian", lambda: _draw_immortal_sword("violet", (224, 152, 255), "silver", "indigo", "xianxian")),
    ("prop_sword_juexian", lambda: _draw_immortal_sword("silver", (240, 250, 255), "pale_gold", "white_robe", "juexian")),
    ("prop_jingu_bang", draw_prop_jingu_bang),
    ("prop_pangu_axe", draw_prop_pangu_axe),
    ("prop_chaos_lotus", draw_prop_chaos_lotus),
    ("prop_thunder_whip", draw_prop_thunder_whip),
    ("prop_array_bagua", draw_prop_array_bagua),
    ("prop_array_sword", draw_prop_array_sword),
    ("prop_array_five_elem", draw_prop_array_five_elem),
    ("prop_guardian_seal", draw_prop_guardian_seal),
    # === 17 REQUIRED + 2 BONUS COLLECTOR PROPS (TOTAL 44) ===
    ("prop_houyi_bow", draw_prop_houyi_bow),
    ("prop_sun_arrow", draw_prop_sun_arrow),
    ("prop_luya_knife", draw_prop_luya_knife),
    ("prop_white_gourd", draw_prop_white_gourd),
    ("prop_samadhi_lotus", draw_prop_samadhi_lotus),
    ("prop_banana_fan", draw_prop_banana_fan),
    ("prop_taiji_scroll", draw_prop_taiji_scroll),
    ("prop_fuxi_guqin", draw_prop_fuxi_guqin),
    ("prop_willow_dew", draw_prop_willow_dew),
    ("prop_cosmos_sleeve", draw_prop_cosmos_sleeve),
    ("prop_xingtian_shield", draw_prop_xingtian_shield),
    ("prop_xingtian_axe", draw_prop_xingtian_axe),
    ("prop_sea_pearl_orb", draw_prop_sea_pearl_orb),
    ("prop_golden_dipper", draw_prop_golden_dipper),
    ("prop_fire_hood", draw_prop_fire_hood),
    ("prop_wind_thunder_wing", draw_prop_wind_thunder_wing),
    ("prop_talisman_seal", draw_prop_talisman_seal),
    ("prop_pagoda_tower", draw_prop_pagoda_tower),
    ("prop_golden_bell", draw_prop_golden_bell),
]


def build_all() -> None:
    OUT_ASSETS.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    rendered: list[tuple[str, Image.Image]] = [(pid, fn()) for pid, fn in ALL_PROPS]

    # Simple clean shelf-packing into a power-friendly rectangular atlas (max width 640)
    pad = 2
    max_w = 640
    # Sort descending by height for compact shelf packing
    sorted_items = sorted(rendered, key=lambda kv: (-kv[1].height, -kv[1].width))
    placements: dict[str, tuple[int, int, Image.Image]] = {}
    cur_x, cur_y, shelf_h = pad, pad, 0
    used_w = 0
    for pid, im in sorted_items:
        w, h = im.size
        if cur_x + w + pad > max_w:
            cur_x = pad
            cur_y += shelf_h + pad
            shelf_h = 0
        placements[pid] = (cur_x, cur_y, im)
        used_w = max(used_w, cur_x + w + pad)
        cur_x += w + pad
        shelf_h = max(shelf_h, h)
    atlas_w = used_w
    atlas_h = cur_y + shelf_h + pad

    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames: dict[str, dict] = {}
    for pid, _ in ALL_PROPS:
        x, y, im = placements[pid]
        w, h = im.size
        atlas.paste(im, (x, y))
        frames[pid] = {
            "x": x, "y": y, "w": w, "h": h,
            "u0": round(x / atlas_w, 6), "v0": round(y / atlas_h, 6),
            "u1": round((x + w) / atlas_w, 6), "v1": round((y + h) / atlas_h, 6),
        }

    atlas.save(OUT_ASSETS / "props_atlas.png", optimize=True)
    with open(OUT_ASSETS / "props_atlas.json", "w", encoding="utf-8") as f:
        json.dump({"width": atlas_w, "height": atlas_h, "frames": frames}, f, indent=2)

    # Clean 2x visual showcase preview sheet on deep Xuanmo background with subtle cell boxes
    scale = 2
    prev = Image.new("RGBA", (atlas_w * scale + 24, atlas_h * scale + 24), (16, 17, 25, 255))
    draw = ImageDraw.Draw(prev)
    for pid, _ in ALL_PROPS:
        x, y, im = placements[pid]
        w, h = im.size
        gx, gy = 12 + x * scale, 12 + y * scale
        draw.rectangle([gx - 1, gy - 1, gx + w * scale, gy + h * scale], fill=(22, 23, 33, 255), outline=(44, 48, 66, 255))
        prev.alpha_composite(im.resize((w * scale, h * scale), Image.NEAREST), (gx, gy))
    prev.save(PREVIEW_DIR / "props_preview.png")
    print(f"[OK] Built {len(ALL_PROPS)} crisp combat pixel props & ground arrays ({atlas_w}x{atlas_h})")


if __name__ == "__main__":
    build_all()
