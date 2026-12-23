#!/usr/bin/env python3
"""
Flagship 2D Pixel Art Portrait & Material-Mask Generator for Mythborne (v3 — Collector Grade).
Every deity, boss, and enemy features:
  - Commanding 3/4 Upper-Body / Bust-to-Thigh framing (+25% bolder heads, crowns, weapons & shoulders)
  - Truly varied silhouettes, dynamic shoulder tilts, expressive poses & Chinese mythic motifs
  - Clean cel-shaded faces with crisp brow/eye separation and face-locked eye depth
  - Colored elemental rim lighting + selective dark-ink outlines
  - Strict 4-channel physical Material Mask (Skin/Cloth R=G=B=0; Metal R=220..255; Jade/Holo G=200..255;
    Emissive B=220..255; Parallax Depth A: Backdrop 20..45, Body 135..160, Foreground 225..255)
"""
from __future__ import annotations

import json
import math
from pathlib import Path
from PIL import Image

from pixel_lib import (
    MAT_AURA_HOLO,
    MAT_BG_GLOW,
    MAT_BRONZE,
    MAT_CLOTH,
    MAT_CRYSTAL,
    MAT_EMISSIVE,
    MAT_EYE_GLOW,
    MAT_FG_CLOTH,
    MAT_FG_SILK,
    MAT_FUR,
    MAT_GOLD,
    MAT_JADE,
    MAT_SILK,
    MAT_SILVER,
    MAT_SKIN,
    MAT_SKY,
    MAT_WEAPON_FIRE,
    MAT_WEAPON_GOLD,
    MAT_WEAPON_JADE,
    MAT_WEAPON_SILVER,
    PixelCanvas,
    RAMPS,
    hex_rgb,
)

W, H = 96, 112
PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUT_ASSETS = PROJECT_ROOT / "public" / "assets"
PREVIEW_DIR = PROJECT_ROOT / "output" / "art_preview"


# ==============================================================================
# 8 FLAGSHIP CORE DEITIES (孙悟空 / 哪吒 / 杨戬 / 通天教主 / 元始天尊 / 赵公明 / 女娲 / 盘古)
# ==============================================================================

def draw_sun_wukong() -> PixelCanvas:
    c = PixelCanvas(W, H)
    # Dramatic crimson-amber Heavenly Palace dusk + blazing golden solar halo
    c.fill_sky_gradient(hex_rgb("#1B0716"), hex_rgb("#5C1520"), hex_rgb("#B84C1C"), mid_pos=0.58)
    c.draw_radial_glow(50, 40, 48, (255, 190, 62), 0.54)
    c.draw_clouds(96, "vermilion", seed=1.1, count=4, mat=MAT_SKY, alpha=175)

    c.set_fg(True)
    # Billowing Great Sage Crimson War-Cape sweeping aggressively behind & across both flanks
    cape_l = [(34, 52), (8, 56), (2, 84), (4, 113), (44, 113), (52, 60)]
    c.fill_shaded_polygon(cape_l, "crimson", mat=MAT_CLOTH, outline=True, folds=0.22)
    c.draw_bezier_ribbon((64, 54), (82, 62), (91, 82), (90, 113), 8.5, 14.0, "crimson", mat=MAT_CLOTH, folds=0.18)

    # Dynamic 3/4 swaggering Golden Chainmail Torso (left shoulder raised bracing staff, right dropped!)
    c.draw_hero_bust(
        48,
        56,
        lean_x=-4,
        tilt_y=4.5,
        shoulder_w=22,
        waist_w=14,
        torso_h=28,
        robe_ramp="vermilion",
        armor_ramp="gold",
        trim_ramp="crimson",
        mat_armor=MAT_GOLD,
        style="general",
        emblem="jade",
        apron_style="none",
    )
    # Diagonal crimson Great-Sage silk battle-sash slung boldly across golden cuirass!
    c.draw_bezier_ribbon((30, 56), (40, 66), (52, 74), (62, 82), 3.2, 2.8, "crimson", mat=MAT_CLOTH, folds=0.14)
    # Iconic striped Tiger-Skin Waist Wrap (虎皮裙) across lower hips!
    c.fill_shaded_polygon([(28, 82), (64, 84), (70, 113), (20, 113)], "monkey_fur", mat=MAT_FUR, outline=True, folds=0.14)
    for sx in (31, 40, 49, 58):
        c.draw_capsule(sx, 86, sx + 3, 108, 1.3, 1.0, "obsidian", mat=MAT_FUR, outline=False)
    c.draw_capsule(28, 83, 64, 84, 2.8, 2.8, "crimson", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(46, 83, 4.4, 3.4, "gold", mat=MAT_GOLD, outline=True, metallic=True)

    # Colossal Ruyi Jingu Bang (如意金箍棒) slung diagonally across shoulders in FOREGROUND!
    c.draw_capsule(4, 36, 92, 69, 4.0, 4.0, "crimson", mat=MAT_WEAPON_FIRE, metallic=True)
    c.draw_capsule(4, 36, 22, 43, 4.8, 4.6, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(73, 62, 92, 69, 4.6, 4.8, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for t in (0.28, 0.50, 0.72):
        c.fill_shaded_ellipse(4 + 88 * t, 36 + 33 * t, 4.4, 2.2, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)

    # Left armored arm draped casually up over Jingu Bang; right armored fist gripping forward!
    c.draw_capsule(28, 56, 21, 42, 5.4, 4.2, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(19, 40, 4.6, 4.2, "monkey_fur", mat=MAT_FUR, outline=True)
    c.draw_capsule(68, 63, 76, 66, 5.2, 4.2, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(77, 65, 4.6, 4.2, "monkey_fur", mat=MAT_FUR, outline=True)

    # ICONIC FIERCE MISCHIEVOUS MONKEY KING FACE (Bolder Peach-Heart Opera Mask + Blazing Golden Eyes!)
    cx, cy = 48, 39
    # Neck
    c.fill_shaded_polygon([(cx - 5, cy + 7), (cx + 5, cy + 7), (cx + 6, cy + 16), (cx - 6, cy + 16)], "monkey_fur", mat=MAT_FUR, outline=True, bias=-0.2)
    # Wild spiky golden fur mane framing head
    mane_pts = [
        (cx - 14, cy - 4), (cx - 11, cy - 13), (cx, cy - 15), (cx + 12, cy - 12), (cx + 14, cy - 3),
        (cx + 15, cy + 4), (cx + 10, cy + 11), (cx + 1, cy + 13), (cx - 9, cy + 11), (cx - 15, cy + 4),
    ]
    c.fill_shaded_polygon(mane_pts, "monkey_fur", mat=MAT_FUR, outline=True, dither=0.22)
    # Crisp Peking-Opera Peach-Heart Face Mask (桃心脸)
    face_pts = [
        (cx - 9, cy - 4), (cx - 4, cy - 8), (cx + 1, cy - 4), (cx + 6, cy - 8), (cx + 10, cy - 4),
        (cx + 9, cy + 4), (cx + 5, cy + 10), (cx + 1, cy + 12), (cx - 4, cy + 10), (cx - 8, cy + 4),
    ]
    c.fill_shaded_polygon(face_pts, "skin", mat=MAT_SKIN, outline=False, bias=0.08, dither=0.06)
    # Crimson opera cheek/eye-wing markings + Blazing Golden Fiery Eyes (火眼金睛)!
    for side in (-1, 1):
        ex = cx + 1 + side * 4
        ey = cy - 1
        # Crimson opera wing strokes
        c.px(ex + side * 2, ey - 1, (195, 28, 34), MAT_SKIN)
        c.px(ex + side * 2, ey, (215, 38, 38), MAT_SKIN)
        # Dark upper lash
        c.px(ex - side, ey - 1, (24, 10, 16), MAT_SKIN)
        c.px(ex, ey - 1, (24, 10, 16), MAT_SKIN)
        c.px(ex + side, ey - 1, (24, 10, 16), MAT_SKIN)
        # Blazing golden iris + white catchlight (locked to face depth!)
        c.px(ex - side, ey, (255, 255, 240), MAT_EYE_GLOW)
        c.px(ex, ey, (255, 215, 35), MAT_EYE_GLOW)
        c.px(ex + side, ey, (255, 145, 25), MAT_EYE_GLOW)
        c.px(ex - side, ey + 1, (255, 220, 45), MAT_EYE_GLOW)
        c.px(ex, ey + 1, (255, 165, 25), MAT_EYE_GLOW)
        # Fierce mischievous angled brows
        c.px(ex - side, ey - 3, (56, 20, 12), MAT_SKIN)
        c.px(ex, ey - 4, (56, 20, 12), MAT_SKIN)
        c.px(ex + side, ey - 4, (56, 20, 12), MAT_SKIN)
        c.px(ex + side * 2, ey - 5, (56, 20, 12), MAT_SKIN)
    # Sculpted nose & cocky fanged grin!
    c.px(cx + 1, cy + 2, RAMPS["skin"][1], MAT_SKIN)
    c.px(cx + 1, cy + 3, RAMPS["skin"][0], MAT_SKIN)
    for mx in range(cx - 3, cx + 6):
        c.px(mx, cy + 6, (150, 22, 32), MAT_SKIN)
    c.px(cx - 2, cy + 6, (255, 252, 238), MAT_SKIN)
    c.px(cx + 4, cy + 6, (255, 252, 238), MAT_SKIN)
    c.px(cx + 5, cy + 5, (90, 18, 22), MAT_SKIN)

    # Golden Headband Fillet (紧箍咒) + Phoenix-Wing Purple-Gold Crown + Twin Sweeping Pheasant Plumes!
    c.draw_crown(cx, cy - 10, 20, 10, "gold", gem_col=(255, 62, 48), style="phoenix")
    c.draw_bezier_ribbon((cx - 5, cy - 17), (28, 4), (12, 4), (4, 19), 2.8, 1.0, "flame", mat=MAT_WEAPON_GOLD, folds=0.05, metallic=True)
    c.draw_bezier_ribbon((cx + 5, cy - 17), (68, 4), (84, 4), (92, 19), 2.8, 1.0, "flame", mat=MAT_WEAPON_GOLD, folds=0.05, metallic=True)
    for px, py in ((22, 8), (11, 12), (74, 8), (85, 12)):
        c.fill_shaded_ellipse(px, py, 2.2, 1.4, "crimson", mat=MAT_GOLD, outline=False)

    # Golden Somersault Cloud (筋斗云) wisps framing bottom corners
    c.draw_clouds(107, "pale_gold", seed=2.0, count=3, mat=MAT_FG_SILK, alpha=240, scale=0.95)
    c.draw_sparkle_stars([(12, 22, 2), (86, 28, 2), (10, 62, 1), (86, 78, 2)], (255, 235, 120))
    c.apply_elemental_rim_light((255, 165, 52), rim_dir=(0.8, -0.3), strength=0.72, dual=True, rim_color_b=(255, 110, 42))
    c.apply_silhouette_outline()
    return c


def draw_nezha() -> PixelCanvas:
    c = PixelCanvas(W, H)
    # Deep blazing crimson lotus sky over turquoise East Sea mist
    c.fill_sky_gradient(hex_rgb("#180716"), hex_rgb("#5C1222"), hex_rgb("#103448"), mid_pos=0.62)
    c.draw_radial_glow(48, 46, 46, (255, 110, 45), 0.55)
    # Crimson blooming lotus mandala aura behind Nezha
    for i in range(9):
        ang = -math.pi + (i + 0.5) * (math.pi / 9)
        px = 48 + math.cos(ang) * 35
        py = 54 + math.sin(ang) * 30
        c.fill_shaded_polygon(
            [(48, 54), (px - 6, py + 4), (px + math.cos(ang) * 11, py + math.sin(ang) * 11), (px + 6, py + 4)],
            "crimson",
            mat=MAT_AURA_HOLO,
            outline=True,
        )

    c.set_fg(True)
    # Sweeping Continuous Crimson Huntian Silk (混天绫) arching dynamically behind shoulders!
    c.draw_bezier_ribbon((3, 76), (14, 14), (82, 12), (93, 46), 5.0, 4.0, "crimson", mat=MAT_SILK, folds=0.16)

    # Agile leaning Lotus-Petal Armor Bust (红莲甲) lunging forward!
    c.draw_hero_bust(
        48,
        55,
        lean_x=5,
        tilt_y=-4.0,
        shoulder_w=19,
        waist_w=13,
        torso_h=28,
        robe_ramp="crimson",
        armor_ramp="vermilion",
        trim_ramp="gold",
        mat_armor=MAT_GOLD,
        style="lotus",
        apron_style="none",
    )
    # Sculpted crimson-gold lotus-petal hip skirts!
    for sx in (33, 42, 51, 60, 69):
        c.fill_shaded_polygon([(sx - 5, 82), (sx + 5, 82), (sx + 2, 105)], "crimson", mat=MAT_CLOTH, outline=True)
        c.draw_capsule(sx - 4, 83, sx + 2, 104, 0.8, 0.7, "gold", mat=MAT_GOLD, outline=False)

    # Blazing Wind-Fire Wheel (风火轮) roaring in lower-left foreground!
    c.fill_shaded_ellipse(20, 96, 15.0, 10.5, "flame", mat=MAT_EMISSIVE, outline=False)
    c.draw_bagua_halo(20, 96, 11.5, 6.2, "gold", mat=MAT_WEAPON_GOLD, spokes=6)
    c.fill_shaded_ellipse(20, 96, 4.0, 4.0, "flame", mat=MAT_EMISSIVE, outline=False)

    # Left arm spinning the blazing golden Qiankun Universe Ring (乾坤圈) forward!
    c.draw_capsule(31, 61, 18, 53, 4.0, 3.2, "skin", mat=MAT_SKIN, dither=0.08)
    c.draw_capsule(25, 58, 19, 54, 4.4, 3.8, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bagua_halo(16, 48, 11.5, 7.2, "gold", mat=MAT_WEAPON_GOLD, spokes=4)
    c.draw_radial_glow(16, 48, 14, (255, 210, 80), 0.35, mat=MAT_EMISSIVE)

    # Continuous billowing Huntian Silk tail wrapping gracefully from right shoulder around waist!
    c.draw_bezier_ribbon((66, 56), (86, 62), (94, 84), (72, 104), 4.2, 3.0, "crimson", mat=MAT_FG_SILK, folds=0.16)
    c.draw_bezier_ribbon((72, 104), (58, 110), (44, 100), (34, 108), 3.0, 1.8, "vermilion", mat=MAT_FG_SILK, folds=0.14)

    # Blazing Fire-Tipped Spear (火尖枪) thrust aggressively across foreground!
    c.draw_capsule(64, 58, 74, 48, 4.0, 3.2, "skin", mat=MAT_SKIN, dither=0.08)
    c.draw_capsule(68, 54, 73, 49, 4.4, 3.8, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(28, 110, 80, 22, 2.3, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((76, 27), (87, 32), (91, 44), (84, 56), 4.0, 1.1, "flame", mat=MAT_EMISSIVE, folds=0.1)
    c.draw_blade(75, 29, 91, 5, 5.2, "silver", mat=MAT_WEAPON_FIRE, glow_edge=(255, 228, 95))

    # Youthful Fierce Head + Iconic Twin Black Hair Buns (哪吒双髻) with Gold Clasps & Fluttering Red Ribbons!
    c.fill_shaded_ellipse(33, 25, 7.2, 6.8, "dark_hair", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_ellipse(63, 25, 7.2, 6.8, "dark_hair", mat=MAT_CLOTH, outline=True)
    c.draw_capsule(31, 31, 37, 29, 1.5, 1.5, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(59, 29, 65, 31, 1.5, 1.5, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((31, 30), (24, 35), (21, 42), (22, 47), 2.2, 0.9, "crimson", mat=MAT_CLOTH, outline=False)
    c.draw_bezier_ribbon((65, 30), (72, 35), (75, 42), (74, 47), 2.2, 0.9, "crimson", mat=MAT_CLOTH, outline=False)
    c.draw_hero_head(48, 37, "skin", "dark_hair", eye_color=(255, 102, 42), expression="fierce", look_dx=1, scale=1.02)
    # Glowing crimson lotus forehead sigil
    c.px(49, 31, (255, 68, 48), MAT_EYE_GLOW)
    c.px(49, 30, (255, 228, 105), MAT_EYE_GLOW)
    c.px(48, 31, (220, 38, 36), MAT_EYE_GLOW)
    c.px(50, 31, (220, 38, 36), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(15, 37, 2), (89, 8, 2), (20, 86, 2), (82, 74, 2)], (255, 208, 100))
    c.apply_elemental_rim_light((255, 140, 48), rim_dir=(-0.75, -0.35), strength=0.72, dual=True, rim_color_b=(255, 200, 75))
    c.apply_silhouette_outline()
    return c


def draw_yang_jian() -> PixelCanvas:
    c = PixelCanvas(W, H)
    # Deep stormy Kunlun azure-indigo peak & silver-cyan celestial eye mandala
    c.fill_sky_gradient(hex_rgb("#070D20"), hex_rgb("#162652"), hex_rgb("#2C3E6E"), mid_pos=0.55)
    c.draw_radial_glow(49, 36, 44, (115, 200, 255), 0.50)
    c.draw_bagua_halo(49, 44, 40, 33, "silver", mat=MAT_AURA_HOLO, spokes=8)
    c.draw_clouds(100, "indigo", seed=2.2, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)
    # Regal sweeping cobalt-azure celestial war cloak flaring sharply to left!
    cloak_pts = [(34, 53), (8, 60), (2, 88), (6, 113), (48, 113), (66, 56)]
    c.fill_shaded_polygon(cloak_pts, "azure", mat=MAT_CLOTH, outline=True, folds=0.24)
    c.draw_bezier_ribbon((66, 54), (84, 66), (92, 88), (88, 113), 8.0, 13.0, "indigo", mat=MAT_CLOTH, folds=0.18)

    # Gleaming Silver-Gold Dragon Scale Armor (银甲明光铠) with proud diagonal posture!
    c.draw_hero_bust(
        49,
        56,
        lean_x=-2,
        tilt_y=-3.5,
        shoulder_w=22,
        waist_w=14,
        torso_h=29,
        robe_ramp="azure",
        armor_ramp="silver",
        trim_ramp="gold",
        mat_armor=MAT_SILVER,
        style="general",
        emblem="jade",
        apron_style="split_tassets",
    )
    # Armored arms: left gesturing down toward Xiao Tianquan, right gripping Halberd!
    c.draw_capsule(29, 62, 22, 75, 4.8, 3.8, "silver", mat=MAT_SILVER, metallic=True)
    c.draw_capsule(69, 58, 79, 53, 4.8, 3.8, "silver", mat=MAT_SILVER, metallic=True)
    c.fill_shaded_ellipse(79, 53, 4.0, 3.8, "gold", mat=MAT_GOLD, outline=True, metallic=True)

    # Towering Gleaming Three-Pointed Double-Edged Halberd (三尖两刃刀) in FOREGROUND right!
    c.draw_capsule(80, 112, 79, 36, 2.5, 2.5, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_blade(79, 38, 79, 4, 5.0, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(145, 235, 255))
    c.draw_blade(79, 36, 68, 18, 2.6, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(145, 235, 255))
    c.draw_blade(79, 36, 90, 18, 2.6, "silver", mat=MAT_WEAPON_SILVER)
    c.fill_shaded_ellipse(79, 38, 5.4, 3.4, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)

    # Fierce Sculpted Obsidian Spirit Hound Xiao Tianquan (哮天犬) surging out of lower-left FOREGROUND!
    hound_body = [(4, 96), (14, 80), (32, 82), (38, 98), (32, 113), (6, 113)]
    c.fill_shaded_polygon(hound_body, "obsidian", mat=MAT_FG_CLOTH, outline=True, folds=0.14)
    c.fill_shaded_polygon([(10, 82), (12, 68), (20, 79)], "obsidian", mat=MAT_FG_CLOTH, outline=True)
    c.fill_shaded_polygon([(24, 80), (31, 68), (34, 83)], "obsidian", mat=MAT_FG_CLOTH, outline=True)
    # Sculpted hound snout, snarling fangs, blazing amber eyes & gilded collar!
    c.fill_shaded_polygon([(14, 86), (28, 86), (25, 97), (17, 97)], "stone", mat=MAT_FG_CLOTH, outline=True)
    c.px(16, 84, (255, 205, 55), MAT_EMISSIVE)
    c.px(17, 84, (255, 250, 210), MAT_EMISSIVE)
    c.px(26, 84, (255, 205, 55), MAT_EMISSIVE)
    c.px(25, 84, (255, 250, 210), MAT_EMISSIVE)
    c.px(18, 95, (255, 252, 245), MAT_FG_CLOTH)
    c.px(24, 95, (255, 252, 245), MAT_FG_CLOTH)
    c.draw_capsule(10, 99, 33, 99, 2.2, 2.2, "gold", mat=MAT_WEAPON_GOLD, metallic=True)

    # Cold Aristocratic Face with blazing vertical crimson-gold Third Eye & Three-Pointed Silver Helmet!
    c.draw_hero_head(
        49,
        38,
        "skin",
        "dark_hair",
        eye_color=(125, 230, 255),
        third_eye=True,
        expression="cold",
        look_dx=-1,
        crown_style="helmet",
        crown_ramp="silver",
        gem_col=(255, 65, 45),
        scale=1.05,
    )
    # Flowing silver-white helmet ribbons
    c.draw_bezier_ribbon((38, 28), (24, 36), (16, 50), (12, 64), 2.4, 0.9, "white_robe", mat=MAT_CLOTH, outline=False)
    c.draw_bezier_ribbon((60, 28), (69, 36), (74, 48), (75, 58), 2.2, 0.9, "white_robe", mat=MAT_CLOTH, outline=False)

    c.draw_sparkle_stars([(79, 6, 2), (21, 74, 1), (67, 17, 1)], (170, 240, 255))
    c.apply_elemental_rim_light((105, 232, 255), rim_dir=(0.85, -0.30), strength=0.75, dual=True, rim_color_b=(155, 210, 255))
    c.apply_silhouette_outline()
    return c


def draw_tongtian() -> PixelCanvas:
    c = PixelCanvas(W, H)
    # Deep cosmic Biyou Palace midnight-violet void + spinning Sword-Array Bagua
    c.fill_sky_gradient(hex_rgb("#080616"), hex_rgb("#1E1042"), hex_rgb("#0E2040"), mid_pos=0.55)
    c.draw_radial_glow(48, 46, 48, (158, 95, 255), 0.54)
    c.draw_bagua_halo(48, 48, 43, 35, "violet", mat=MAT_AURA_HOLO, spokes=8)

    c.set_fg(True)
    # FOUR IMMORTAL-SLAYING SWORDS (诛仙四剑) fanned like cosmic wings of wrath behind shoulders!
    sword_specs = [
        (14, 68, 7, 10, "crimson", (255, 95, 80)),
        (29, 58, 21, 5, "gold", (255, 238, 110)),
        (67, 58, 75, 5, "jade", (110, 255, 215)),
        (82, 68, 89, 10, "thunder", (145, 215, 255)),
    ]
    for x0, y0, x1, y1, ramp, edge_col in sword_specs:
        c.draw_blade(x0, y0, x1, y1, 3.6, ramp, mat=MAT_WEAPON_JADE, glow_edge=edge_col)
        c.draw_capsule(x0 - 5, y0, x0 + 5, y0, 1.8, 1.8, "gold", mat=MAT_GOLD, metallic=True)

    # Wind-swept midnight-indigo hair flowing OUTWARD behind shoulders (exposing gold lapels & mudra!)
    c.draw_bezier_ribbon((38, 38), (24, 52), (14, 68), (10, 86), 5.2, 1.8, "dark_hair", mat=MAT_CLOTH, folds=0.14)
    c.draw_bezier_ribbon((58, 38), (72, 52), (82, 68), (86, 86), 5.2, 1.8, "dark_hair", mat=MAT_CLOTH, folds=0.14)

    # Imperious Flowing Biyou Palace Daoist Sovereign Robes!
    c.draw_hero_bust(
        48,
        55,
        lean_x=2,
        tilt_y=-3.0,
        shoulder_w=21,
        waist_w=15,
        torso_h=30,
        robe_ramp="indigo",
        armor_ramp="violet",
        trim_ramp="gold",
        style="daoist",
        apron_style="brocade",
    )

    # Left hand raised in sharp Daoist Sword-Finger Mudra (剑指) crackling with violet aura!
    c.draw_capsule(28, 66, 20, 60, 4.4, 3.6, "indigo", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(19, 58, 3.6, 3.4, "skin", mat=MAT_SKIN, outline=True, dither=0.05)
    c.draw_capsule(19, 57, 17, 46, 1.5, 1.1, "skin", mat=MAT_SKIN, outline=True, dither=0.05)
    c.draw_radial_glow(17, 46, 11, (205, 130, 255), 0.58, mat=MAT_EMISSIVE)

    # Right hand gripping gleaming emerald Qingping Sword (青萍剑) slashing diagonally across FOREGROUND!
    c.draw_capsule(68, 64, 64, 74, 4.2, 3.4, "indigo", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(63, 75, 3.6, 3.2, "skin", mat=MAT_SKIN, outline=True, dither=0.05)
    c.draw_blade(61, 77, 16, 108, 4.4, "jade", mat=MAT_WEAPON_JADE, glow_edge=(175, 255, 232))
    c.draw_capsule(55, 71, 68, 83, 2.2, 2.2, "gold", mat=MAT_WEAPON_GOLD, metallic=True)

    # Majestic Bearded Sovereign Face + Daoist Lotus Crown!
    c.draw_hero_head(
        48,
        37,
        "skin",
        "dark_hair",
        eye_color=(165, 238, 255),
        beard_ramp="dark_hair",
        beard_style="marshal",
        expression="fierce",
        look_dx=-1,
        crown_style="daoist",
        crown_ramp="gold",
        gem_col=(195, 115, 255),
        scale=1.05,
    )

    c.draw_sparkle_stars([(7, 10, 2), (21, 5, 2), (75, 5, 2), (89, 10, 2), (19, 46, 2), (20, 105, 2)], (215, 188, 255))
    c.apply_elemental_rim_light((195, 120, 255), rim_dir=(0.8, -0.3), strength=0.76, dual=True, rim_color_b=(130, 225, 255))
    c.apply_silhouette_outline()
    return c


def draw_yuanshi() -> PixelCanvas:
    c = PixelCanvas(W, H)
    # Radiant Kunlun Yuqing celestial lapis-gold heaven
    c.fill_sky_gradient(hex_rgb("#081628"), hex_rgb("#193B56"), hex_rgb("#6E5C30"), mid_pos=0.58)
    c.draw_radial_glow(49, 40, 48, (255, 236, 150), 0.58)
    c.draw_bagua_halo(49, 42, 41, 32, "pale_gold", mat=MAT_AURA_HOLO, spokes=8)
    c.draw_clouds(100, "white_robe", seed=0.5, count=4, mat=MAT_SKY, alpha=200)

    c.set_fg(True)
    # Silky silver-white sage hair flowing gracefully BEHIND golden Daoist shoulders!
    c.draw_bezier_ribbon((38, 36), (28, 52), (23, 70), (20, 86), 4.4, 1.8, "white_robe", mat=MAT_CLOTH, folds=0.12)
    c.draw_bezier_ribbon((60, 36), (70, 52), (75, 70), (78, 86), 4.4, 1.8, "white_robe", mat=MAT_CLOTH, folds=0.12)

    # Majestic Snowy-White & Imperial-Gold Kunlun Daoist Robes!
    c.draw_hero_bust(
        49,
        55,
        lean_x=0,
        tilt_y=2.0,
        shoulder_w=22,
        waist_w=15,
        torso_h=30,
        robe_ramp="white_robe",
        armor_ramp="pale_gold",
        trim_ramp="gold",
        style="daoist",
        apron_style="brocade",
    )
    # Sacred central Taiji clasp on chest — 100% unobstructed!
    c.draw_taiji_medallion(49, 73, 6.2, "pale_gold", "indigo", "gold", MAT_GOLD, MAT_JADE, MAT_GOLD, MAT_EYE_GLOW)

    # Towering Pangu Banner (盘古幡) unfurling on FOREGROUND left!
    c.draw_capsule(13, 112, 13, 8, 2.3, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    banner_pts = [(13, 10), (35, 17), (33, 60), (22, 76), (13, 58)]
    c.fill_shaded_polygon(banner_pts, "indigo", mat=MAT_CRYSTAL, outline=True, folds=0.16)
    for ry in (22, 33, 44, 55):
        c.draw_capsule(17, ry, 30, ry + 3, 1.1, 1.1, "gold", mat=MAT_EMISSIVE, outline=False)

    # Luminous Three-Treasure Jade Ruyi Scepter (三宝玉如意) gleaming prominently on FOREGROUND right!
    c.draw_capsule(69, 64, 75, 70, 4.2, 3.4, "white_robe", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(75, 71, 3.6, 3.2, "skin", mat=MAT_SKIN, outline=True, dither=0.05)
    c.draw_bezier_ribbon((72, 74), (84, 58), (89, 38), (81, 20), 2.8, 3.6, "jade", mat=MAT_WEAPON_JADE, folds=0.1)
    c.fill_shaded_ellipse(81, 17, 7.6, 5.4, "jade", mat=MAT_CRYSTAL, outline=True, light_bias=0.22)
    c.fill_shaded_ellipse(81, 17, 3.4, 2.6, "pale_gold", mat=MAT_EMISSIVE, outline=False)

    # Venerable Supreme Sage Face + Kunlun Daoist Crown!
    c.draw_hero_head(
        49,
        37,
        "skin",
        "white_robe",
        eye_color=(255, 240, 140),
        beard_ramp="white_robe",
        beard_style="sage",
        expression="serene",
        look_dx=0,
        crown_style="daoist",
        crown_ramp="gold",
        gem_col=(90, 248, 215),
        scale=1.05,
    )

    c.draw_sparkle_stars([(13, 8, 2), (82, 14, 3), (49, 10, 2), (86, 56, 1)], (255, 250, 195))
    c.apply_elemental_rim_light((125, 238, 255), rim_dir=(0.85, -0.35), strength=0.70, dual=True, rim_color_b=(255, 232, 128))
    c.apply_silhouette_outline()
    return c


def draw_zhao_gongming() -> PixelCanvas:
    c = PixelCanvas(W, H)
    # Stormy deep turquoise-indigo dragon vault sky
    c.fill_sky_gradient(hex_rgb("#061320"), hex_rgb("#0E344D"), hex_rgb("#195964"), mid_pos=0.58)
    c.draw_radial_glow(49, 46, 46, (85, 220, 255), 0.52)
    c.draw_clouds(100, "azure", seed=4.2, count=4, mat=MAT_SKY, alpha=190)

    c.set_fg(True)
    # Orbiting Sea-Calming Pearls (二十四定海神珠) ringing the backdrop!
    for i in range(11):
        ang = -math.pi * 0.90 + i * (math.pi * 1.80 / 10.0)
        px = 49 + math.cos(ang) * 40
        py = 50 + math.sin(ang) * 36
        if py < 92:
            c.fill_shaded_ellipse(px, py, 4.2, 4.2, "azure", mat=MAT_CRYSTAL, outline=True, light_bias=0.22)
            c.px(int(px - 1), int(py - 1), (248, 255, 255), MAT_EMISSIVE)

    # Billowing dark crimson Wealth Marshal cloak breaking out of silhouette!
    c.fill_shaded_polygon([(28, 54), (6, 74), (4, 113), (92, 113), (90, 74), (70, 54)], "crimson", mat=MAT_CLOTH, outline=True, folds=0.22)

    # Broad Powerful Obsidian-Crimson Wealth Marshal Lamellar Armor!
    c.draw_hero_bust(
        49,
        55,
        lean_x=-2,
        tilt_y=4.0,
        shoulder_w=24,
        waist_w=16,
        torso_h=29,
        robe_ramp="crimson",
        armor_ramp="obsidian",
        trim_ramp="gold",
        mat_armor=MAT_GOLD,
        style="general",
        emblem="ingot",
        apron_style="sash",
    )

    # Right armored arm raising heavy segmented Golden Dragon-Binding Whip (缚龙金鞭) in FOREGROUND!
    c.draw_capsule(71, 61, 79, 70, 5.0, 4.0, "obsidian", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(79, 70, 4.2, 3.8, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_capsule(78, 74, 86, 10, 2.8, 2.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for wy in range(18, 68, 9):
        c.fill_shaded_ellipse(78 + (74 - wy) * 0.125, wy, 3.8, 1.7, "pale_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)

    # Left armored gauntlet thrust forward levitating huge blazing Sea-Calming Pearl!
    c.draw_capsule(27, 61, 17, 63, 5.0, 4.0, "obsidian", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(16, 55, 8.2, 8.2, "azure", mat=MAT_CRYSTAL, outline=True, light_bias=0.25)
    c.draw_radial_glow(16, 55, 13, (125, 240, 255), 0.45, mat=MAT_EMISSIVE)
    c.px(13, 52, (255, 255, 255), MAT_EMISSIVE)
    c.px(14, 52, (240, 255, 255), MAT_EMISSIVE)

    # Bold Dark-Skinned Wealth Marshal Face (黑面浓须) + Winged Golden Battle Crown!
    c.draw_hero_head(
        49,
        37,
        "skin_dark",
        "dark_hair",
        eye_color=(255, 224, 65),
        beard_ramp="dark_hair",
        beard_style="marshal",
        expression="fierce",
        look_dx=1,
        crown_style="phoenix",
        crown_ramp="gold",
        gem_col=(72, 228, 255),
        scale=1.06,
    )

    c.draw_sparkle_stars([(16, 46, 2), (86, 9, 2), (14, 24, 1), (86, 42, 1)], (185, 248, 255))
    c.apply_elemental_rim_light((255, 215, 95), rim_dir=(0.8, -0.35), strength=0.72, dual=True, rim_color_b=(90, 228, 255))
    c.apply_silhouette_outline()
    return c


def draw_nuwa() -> PixelCanvas:
    c = PixelCanvas(W, H)
    # Deep starry mended-heaven twilight with Five-Color Primordial Aurora
    c.fill_sky_gradient(hex_rgb("#0B0A22"), hex_rgb("#1E1D52"), hex_rgb("#16464A"), mid_pos=0.58)
    c.draw_radial_glow(48, 36, 48, (105, 248, 200), 0.52)
    c.draw_bagua_halo(48, 40, 38, 31, "jade", mat=MAT_AURA_HOLO, spokes=8)

    c.set_fg(True)
    # Smooth sweeping emerald & pale-gold fairy ribbons curving gracefully!
    c.draw_bezier_ribbon((8, 96), (4, 48), (24, 26), (38, 50), 4.2, 2.4, "jade", mat=MAT_SILK, folds=0.14)
    c.draw_bezier_ribbon((88, 96), (92, 48), (72, 26), (58, 50), 4.2, 2.4, "pale_gold", mat=MAT_SILK, folds=0.14)

    # Lush Iridescent Emerald-Jade Scaled Serpent Lower Body (人首蛇身) coiling boldly across bottom!
    c.draw_bezier_ribbon((48, 76), (18, 82), (14, 106), (56, 109), 12.0, 9.0, "jade", mat=MAT_JADE, scales=True)
    c.draw_bezier_ribbon((56, 109), (84, 110), (92, 94), (78, 84), 8.6, 4.4, "emerald", mat=MAT_JADE, scales=True)
    c.draw_bezier_ribbon((44, 83), (28, 93), (38, 104), (62, 105), 3.4, 2.6, "pale_gold", mat=MAT_GOLD, outline=False, folds=0.08, metallic=True)

    # Graceful Slender Goddess Celestial Bodice with diagonal emerald & gold sashes!
    c.fill_shaded_polygon([(34, 53), (62, 53), (57, 79), (39, 79)], "white_robe", mat=MAT_CLOTH, outline=True, folds=0.14)
    c.draw_bezier_ribbon((37, 53), (45, 63), (50, 70), (55, 77), 2.4, 2.0, "jade", mat=MAT_SILK, outline=False)
    c.draw_bezier_ribbon((59, 53), (51, 63), (46, 70), (41, 77), 2.4, 2.0, "gold", mat=MAT_GOLD, outline=False, metallic=True)
    c.draw_capsule(37, 78, 59, 78, 2.5, 2.5, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 78, 3.6, 2.8, "jade", mat=MAT_JADE, outline=True)

    # Graceful Bent Goddess Arms weaving the FIVE-COLORED SKY-MENDING STONES (五色神石) in FOREGROUND!
    c.draw_capsule(35, 56, 23, 50, 3.0, 2.5, "skin_pale", mat=MAT_SKIN, dither=0.06)
    c.draw_capsule(23, 50, 18, 37, 2.6, 2.1, "skin_pale", mat=MAT_SKIN, dither=0.06)
    c.draw_capsule(61, 56, 73, 50, 3.0, 2.5, "skin_pale", mat=MAT_SKIN, dither=0.06)
    c.draw_capsule(73, 50, 78, 37, 2.6, 2.1, "skin_pale", mat=MAT_SKIN, dither=0.06)
    c.draw_capsule(21, 44, 18, 40, 3.2, 2.8, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(75, 44, 78, 40, 3.2, 2.8, "gold", mat=MAT_GOLD, metallic=True)
    five_stones = [
        (15, 29, "crimson"),
        (28, 16, "gold"),
        (48, 9, "jade"),
        (68, 16, "azure"),
        (81, 29, "violet"),
    ]
    for sx, sy, sramp in five_stones:
        c.fill_shaded_polygon([(sx, sy - 7), (sx + 5.5, sy), (sx, sy + 7), (sx - 5.5, sy)], sramp, mat=MAT_CRYSTAL, outline=True, bias=0.20, dither=0.18)
        c.px(sx, sy - 2, (255, 255, 255), MAT_EMISSIVE)

    # Flowing dark hair + Serene Radiant Goddess Face + Imperial Golden Phoenix Tiara!
    c.draw_bezier_ribbon((38, 36), (32, 52), (30, 66), (27, 78), 3.6, 1.5, "dark_hair", mat=MAT_CLOTH, folds=0.10)
    c.draw_bezier_ribbon((58, 36), (64, 52), (66, 66), (69, 78), 3.6, 1.5, "dark_hair", mat=MAT_CLOTH, folds=0.10)
    c.draw_hero_head(
        48,
        39,
        "skin_pale",
        "dark_hair",
        eye_color=(98, 255, 208),
        expression="serene",
        look_dx=-1,
        female=True,
        crown_style="tiara",
        crown_ramp="gold",
        gem_col=(90, 255, 200),
        scale=1.03,
    )
    # Delicate crimson forehead lotus blossom (花钿)
    c.px(47, 33, (255, 95, 138), MAT_EYE_GLOW)
    c.px(47, 32, (255, 220, 232), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(48, 7, 2), (15, 26, 2), (81, 26, 2), (30, 98, 1)], (188, 255, 232))
    c.apply_elemental_rim_light((95, 255, 195), rim_dir=(0.75, -0.35), strength=0.72, dual=True, rim_color_b=(185, 255, 225))
    c.apply_silhouette_outline()
    return c


def draw_pangu() -> PixelCanvas:
    c = PixelCanvas(W, H)
    # Split Primordial Chaos Cosmos: Yang Golden Heaven top-left vs Yin Violet Abyss bottom-right!
    c.fill_sky_gradient(hex_rgb("#38220D"), hex_rgb("#191036"), hex_rgb("#08172E"), mid_pos=0.52)
    c.draw_radial_glow(28, 24, 48, (255, 212, 95), 0.60)
    c.draw_radial_glow(70, 88, 46, (135, 90, 255), 0.52)
    c.draw_bagua_halo(46, 46, 43, 36, "pale_gold", mat=MAT_AURA_HOLO, spokes=8)

    c.set_fg(True)
    # Wild Primeval Titan Lion-Mane Hair sweeping behind massive shoulders!
    c.fill_shaded_polygon(
        [(26, 22), (10, 34), (6, 56), (16, 68), (28, 56), (64, 56), (76, 68), (84, 52), (76, 32), (62, 22)],
        "dark_hair",
        mat=MAT_FUR,
        outline=True,
        folds=0.22,
    )
    # COLOSSAL Broad Sculpted Primordial Titan Torso (filling nearly entire card width!)
    c.fill_shaded_polygon([(18, 52), (74, 52), (64, 92), (28, 92)], "bronze", mat=MAT_SKIN, outline=True, bias=0.06, dither=0.16)
    # Sculpted massive pectorals & collarbone ridges
    c.fill_shaded_ellipse(35, 64, 11.0, 7.6, "bronze", mat=MAT_SKIN, outline=True, light_bias=0.10, dither=0.14)
    c.fill_shaded_ellipse(57, 64, 11.0, 7.6, "bronze", mat=MAT_SKIN, outline=True, light_bias=0.03, dither=0.14)
    # Glowing Golden Creation Runes etched across bare chest (depth locked to body!)
    for rx, ry in ((35, 63), (57, 63), (46, 75), (46, 83)):
        c.px(rx, ry, (255, 242, 135), MAT_EYE_GLOW)
        c.px(rx - 1, ry + 1, (255, 185, 72), MAT_EYE_GLOW)
        c.px(rx + 1, ry + 1, (255, 185, 72), MAT_EYE_GLOW)
        c.px(rx, ry + 2, (255, 145, 52), MAT_EYE_GLOW)

    # Heavy rugged beast-pelt shoulder mantle & primordial belt bleeding to bottom!
    c.draw_bezier_ribbon((14, 58), (30, 47), (62, 47), (78, 58), 6.2, 6.2, "earth", mat=MAT_FUR, folds=0.24)
    c.fill_shaded_polygon([(26, 88), (66, 88), (74, 114), (18, 114)], "earth", mat=MAT_CLOTH, outline=True, folds=0.22)
    c.draw_capsule(25, 90, 67, 90, 3.4, 3.4, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(46, 90, 5.4, 4.0, "chaos", mat=MAT_CRYSTAL, outline=True)

    # Massive muscular arms gripping the ENORMOUS KAITIAN CREATION BATTLE-AXE (开天盘古斧) in FOREGROUND!
    c.draw_capsule(22, 56, 13, 82, 7.2, 5.4, "bronze", mat=MAT_SKIN, dither=0.14)
    c.draw_capsule(70, 56, 76, 48, 7.2, 5.4, "bronze", mat=MAT_SKIN, dither=0.14)
    # Thick bronze creation-axe shaft
    c.draw_capsule(8, 109, 75, 24, 3.2, 3.4, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    # Ornate rear axe fang-spike & colossal twin-horned obsidian-gold crescent axe blade!
    c.fill_shaded_polygon([(60, 27), (44, 15), (56, 36)], "bronze", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    axe_upper = [(62, 24), (72, 10), (89, 3), (95, 18), (83, 28), (70, 30)]
    axe_lower = [(70, 28), (83, 27), (94, 38), (83, 54), (68, 46), (64, 34)]
    c.fill_shaded_polygon(axe_upper, "obsidian", mat=MAT_WEAPON_GOLD, outline=True, bias=0.14, metallic=True)
    c.fill_shaded_polygon(axe_lower, "obsidian", mat=MAT_WEAPON_GOLD, outline=True, bias=0.06, metallic=True)
    # Blazing golden-flame razor crescent cutting edge!
    c.draw_bezier_ribbon((88, 4), (95, 18), (94, 38), (82, 53), 2.5, 2.5, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((89, 4), (95, 18), (94, 38), (83, 53), 1.3, 1.3, "flame", mat=MAT_WEAPON_FIRE, outline=False)
    c.fill_shaded_ellipse(70, 30, 5.4, 5.4, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.px(70, 30, (255, 252, 215), MAT_EMISSIVE)

    # Wild Primeval Titan Head: spiky wild hair, roaring beard, Solar-Gold & Lunar-Cyan Eyes!
    c.draw_hero_head(
        46,
        36,
        "bronze",
        "dark_hair",
        eye_color=(255, 225, 65),
        beard_ramp="dark_hair",
        beard_style="wild",
        expression="wrathful",
        look_dx=1,
        scale=1.10,
        bang_style="wild_spiky",
    )
    # Iconic Heterochromia: Left eye = Solar Gold, Right eye = Lunar Cyan!
    c.px(51, 35, (115, 235, 255), MAT_EYE_GLOW)
    c.px(51, 36, (115, 235, 255), MAT_EYE_GLOW)
    c.px(50, 36, (145, 245, 255), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(86, 10, 3), (15, 16, 2), (84, 46, 2), (14, 92, 1)], (255, 242, 175))
    # Chaotic Dual Rim Lighting: Yang Gold left + Yin Violet right!
    c.apply_elemental_rim_light((255, 210, 88), rim_dir=(-0.85, -0.35), strength=0.76, dual=True, rim_color_b=(192, 118, 255))
    c.apply_silhouette_outline()
    return c


# ==============================================================================
# 8 ADDITIONAL PLAYABLE DEITIES (后羿 / 姜子牙 / 云霄 / 猪八戒 / 雷震子 / 沙悟净 / 石矶 / 白泽)
# ==============================================================================

def draw_hou_yi() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#260A10"), hex_rgb("#882614"), hex_rgb("#D87222"), mid_pos=0.58)
    for sx, sy, sr in ((18, 16, 6.5), (76, 15, 7.5), (84, 34, 4.8)):
        c.fill_shaded_ellipse(sx, sy, sr, sr, "flame", mat=MAT_BG_GLOW, outline=False)

    c.set_fg(True)
    c.draw_bezier_ribbon((36, 54), (12, 58), (6, 78), (3, 104), 6.0, 10.5, "crimson", mat=MAT_CLOTH, folds=0.18)
    c.draw_hero_bust(42, 56, lean_x=5, tilt_y=-4.5, shoulder_w=20, waist_w=14, torso_h=29, robe_ramp="obsidian", armor_ramp="bronze", trim_ramp="gold", mat_armor=MAT_BRONZE, apron_style="split_tassets")
    # Quiver of blazing solar arrows slung behind left shoulder
    c.fill_shaded_polygon([(20, 34), (29, 31), (34, 58), (24, 60)], "earth", mat=MAT_CLOTH, outline=True)
    for ax in (21, 25, 28):
        c.draw_capsule(ax, 24, ax + 2, 35, 1.2, 1.2, "flame", mat=MAT_EMISSIVE, outline=False)

    # Colossal Curved Sun-Shooting Bow (射日神弓) drawn taut across FOREGROUND right!
    c.draw_bezier_ribbon((56, 12), (86, 36), (88, 72), (56, 102), 3.4, 3.4, "gold", mat=MAT_WEAPON_GOLD, folds=0.06, metallic=True)
    c.draw_capsule(56, 14, 41, 60, 0.9, 0.9, "pale_gold", mat=MAT_EMISSIVE, outline=False)
    c.draw_capsule(41, 60, 56, 100, 0.9, 0.9, "pale_gold", mat=MAT_EMISSIVE, outline=False)
    c.draw_capsule(41, 60, 88, 48, 1.8, 1.8, "flame", mat=MAT_WEAPON_FIRE)
    c.draw_blade(78, 50, 95, 46, 4.4, "flame", mat=MAT_WEAPON_FIRE, glow_edge=(255, 252, 180))
    c.draw_capsule(56, 58, 77, 56, 4.4, 3.4, "bronze", mat=MAT_SKIN, dither=0.1)
    c.draw_capsule(28, 60, 41, 60, 4.4, 3.4, "bronze", mat=MAT_SKIN, dither=0.1)

    c.draw_hero_head(42, 38, "skin", "dark_hair", eye_color=(255, 212, 65), expression="fierce", look_dx=1, scale=1.04)
    c.draw_capsule(32, 30, 52, 30, 2.3, 2.3, "crimson", mat=MAT_GOLD)
    c.px(43, 30, (255, 240, 110), MAT_EYE_GLOW)
    c.draw_sparkle_stars([(91, 46, 3), (76, 15, 2)], (255, 238, 130))
    c.apply_elemental_rim_light((255, 168, 55), rim_dir=(0.85, -0.3), strength=0.72)
    c.apply_silhouette_outline()
    return c


def draw_jiang_ziya() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#0B1824"), hex_rgb("#183947"), hex_rgb("#3C5C57"), mid_pos=0.58)
    c.draw_radial_glow(52, 42, 46, (240, 215, 125), 0.50)
    c.draw_clouds(100, "white_robe", seed=3.1, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)
    c.draw_hero_bust(50, 55, lean_x=-1, tilt_y=2.5, shoulder_w=20, waist_w=15, torso_h=30, robe_ramp="azure", armor_ramp="pale_gold", trim_ramp="gold", style="daoist", apron_style="brocade")

    # Floating Golden Investiture Scroll (封神榜) unfurled boldly on FOREGROUND left!
    c.fill_shaded_polygon([(5, 22), (33, 17), (35, 72), (7, 77)], "pale_gold", mat=MAT_CRYSTAL, outline=True, folds=0.12)
    c.draw_capsule(5, 22, 33, 17, 2.3, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(7, 77, 35, 72, 2.3, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for ry in (32, 41, 50, 59):
        c.draw_capsule(11, ry, 28, ry - 2, 1.0, 1.0, "crimson", mat=MAT_EMISSIVE, outline=False)

    # God-Beating Whip (打神鞭) raised in right hand!
    c.draw_capsule(68, 64, 77, 58, 4.0, 3.2, "azure", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(77, 58, 3.4, 3.0, "skin", mat=MAT_SKIN, outline=True, dither=0.05)
    c.draw_capsule(73, 82, 88, 12, 2.8, 2.2, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for t in (0.2, 0.4, 0.6, 0.8):
        c.fill_shaded_ellipse(73 + 15 * t, 82 - 70 * t, 3.8, 1.7, "pale_gold", mat=MAT_EMISSIVE, outline=False)

    c.draw_hero_head(50, 37, "skin", "white_robe", eye_color=(255, 240, 155), beard_ramp="white_robe", beard_style="sage", expression="serene", look_dx=-1, crown_style="daoist", crown_ramp="gold", gem_col=(90, 238, 215), scale=1.04)
    c.draw_sparkle_stars([(19, 25, 2), (88, 12, 2), (33, 52, 1)], (255, 242, 165))
    c.apply_elemental_rim_light((120, 248, 210), rim_dir=(-0.75, -0.3), strength=0.68, dual=True, rim_color_b=(255, 228, 125))
    c.apply_silhouette_outline()
    return c


def draw_yunxiao() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#081226"), hex_rgb("#163257"), hex_rgb("#266070"), mid_pos=0.58)
    c.draw_radial_glow(48, 44, 46, (105, 228, 255), 0.52)
    c.draw_bagua_halo(48, 46, 38, 31, "azure", mat=MAT_AURA_HOLO, spokes=8)

    c.set_fg(True)
    c.draw_bezier_ribbon((5, 96), (6, 46), (30, 26), (44, 50), 4.0, 2.2, "azure", mat=MAT_SILK, folds=0.14)
    c.draw_bezier_ribbon((91, 96), (90, 46), (66, 26), (52, 50), 4.0, 2.2, "white_robe", mat=MAT_SILK, folds=0.14)

    c.draw_hero_bust(48, 55, lean_x=2, tilt_y=-2.5, shoulder_w=18, waist_w=12, torso_h=28, robe_ramp="azure", armor_ramp="white_robe", trim_ramp="gold", style="daoist", apron_style="brocade")

    # Hunyuan Golden Dipper (混元金斗) hovering radiantly above left palm in FOREGROUND!
    c.draw_capsule(32, 62, 20, 64, 3.4, 2.6, "skin_pale", mat=MAT_SKIN, dither=0.06)
    c.fill_shaded_polygon([(8, 36), (31, 36), (27, 53), (12, 53)], "gold", mat=MAT_WEAPON_GOLD, outline=True, bias=0.18, metallic=True)
    c.fill_shaded_ellipse(19.5, 36, 11.5, 3.6, "pale_gold", mat=MAT_EMISSIVE, outline=True)
    c.draw_bagua_halo(19.5, 23, 10.5, 6.0, "thunder", mat=MAT_CRYSTAL, spokes=6)

    # Golden Dragon Scissors (金蛟剪) hovering diagonally on FOREGROUND right!
    c.draw_blade(66, 70, 86, 20, 3.4, "gold", mat=MAT_WEAPON_GOLD, glow_edge=(255, 245, 165))
    c.draw_blade(80, 70, 66, 20, 3.4, "gold", mat=MAT_WEAPON_GOLD, glow_edge=(255, 245, 165))

    c.draw_bezier_ribbon((38, 35), (32, 54), (30, 70), (28, 84), 3.4, 1.4, "dark_hair", mat=MAT_CLOTH)
    c.draw_bezier_ribbon((58, 35), (64, 54), (66, 70), (68, 84), 3.4, 1.4, "dark_hair", mat=MAT_CLOTH)
    c.draw_hero_head(48, 38, "skin_pale", "dark_hair", eye_color=(125, 238, 255), expression="serene", look_dx=1, female=True, crown_style="tiara", crown_ramp="gold", gem_col=(90, 218, 255), scale=1.02)
    c.draw_sparkle_stars([(20, 23, 2), (76, 18, 2)], (185, 248, 255))
    c.apply_elemental_rim_light((110, 230, 255), rim_dir=(-0.75, -0.35), strength=0.72, dual=True, rim_color_b=(255, 225, 130))
    c.apply_silhouette_outline()
    return c


def draw_zhu_bajie() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#1E0F14"), hex_rgb("#522C1E"), hex_rgb("#905D2C"), mid_pos=0.58)
    c.draw_radial_glow(48, 52, 44, (255, 195, 100), 0.45)
    c.draw_clouds(100, "earth", seed=5.5, count=4, mat=MAT_SKY, alpha=190)

    c.set_fg(True)
    # Hefty Marshal Tianpeng armored torso & sweeping dark war cloak!
    c.fill_shaded_ellipse(48, 86, 29.0, 28.0, "obsidian", mat=MAT_CLOTH, outline=True)
    c.draw_hero_bust(48, 55, lean_x=-2, tilt_y=3.5, shoulder_w=25, waist_w=20, torso_h=30, robe_ramp="obsidian", armor_ramp="bronze", trim_ramp="gold", mat_armor=MAT_BRONZE, apron_style="sash")

    # Heavy Nine-Toothed Rake (九齿钉耙) gripped across chest in FOREGROUND!
    c.draw_capsule(14, 108, 76, 26, 3.0, 3.0, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(63, 15, 89, 37, 3.2, 3.2, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for i in range(5):
        t = i / 4.0
        tx, ty = 63 + 26 * t, 15 + 22 * t
        c.draw_capsule(tx, ty, tx + 8, ty - 8, 1.6, 0.9, "silver", mat=MAT_WEAPON_SILVER, metallic=True)

    # Armored bronze sleeves & powerful fists gripping the rake shaft!
    c.draw_capsule(24, 64, 34, 78, 6.0, 4.8, "bronze", mat=MAT_BRONZE, metallic=True)
    c.fill_shaded_ellipse(36, 79, 4.6, 4.0, "pig_skin", mat=MAT_SKIN, outline=True)
    c.draw_capsule(72, 62, 62, 50, 6.0, 4.8, "bronze", mat=MAT_BRONZE, metallic=True)
    c.fill_shaded_ellipse(61, 49, 4.6, 4.0, "pig_skin", mat=MAT_SKIN, outline=True)

    # Expressive Bold Boar Marshal Head (larger sculpted ears, snout, ivory tusks, cocky golden eyes!)
    cx, cy = 48, 38
    c.fill_shaded_polygon([(cx - 12, cy - 6), (cx - 28, cy), (cx - 24, cy + 14), (cx - 11, cy + 8)], "pig_skin", mat=MAT_SKIN, outline=True, dither=0.12)
    c.fill_shaded_polygon([(cx + 12, cy - 6), (cx + 28, cy), (cx + 24, cy + 14), (cx + 11, cy + 8)], "pig_skin", mat=MAT_SKIN, outline=True, dither=0.12)
    c.fill_shaded_ellipse(cx, cy, 13.5, 11.8, "pig_skin", mat=MAT_SKIN, outline=True, dither=0.10)
    c.fill_shaded_ellipse(cx, cy + 5, 6.8, 4.4, "pig_skin", mat=MAT_SKIN, outline=True, light_bias=0.14, dither=0.08)
    c.px(cx - 2, cy + 5, (64, 20, 28), MAT_SKIN)
    c.px(cx + 2, cy + 5, (64, 20, 28), MAT_SKIN)
    # Sharp upturned white boar tusks!
    c.fill_shaded_polygon([(cx - 9, cy + 8), (cx - 7, cy), (cx - 5, cy + 9)], "white_robe", mat=MAT_GOLD, outline=True)
    c.fill_shaded_polygon([(cx + 9, cy + 8), (cx + 7, cy), (cx + 5, cy + 9)], "white_robe", mat=MAT_GOLD, outline=True)
    # Fierce eyes + dark Marshal cap
    for side in (-1, 1):
        ex = cx + side * 5
        c.px(ex - side, cy - 3, (35, 14, 18), MAT_SKIN)
        c.px(ex, cy - 3, (35, 14, 18), MAT_SKIN)
        c.px(ex, cy - 2, (255, 224, 95), MAT_EYE_GLOW)
        c.px(ex - side, cy - 2, (255, 252, 238), MAT_EYE_GLOW)
    c.fill_shaded_ellipse(cx, cy - 11, 12.6, 5.8, "obsidian", mat=MAT_CLOTH, outline=True)
    c.draw_capsule(cx - 11, cy - 8, cx + 11, cy - 8, 1.8, 1.8, "gold", mat=MAT_GOLD, metallic=True)

    c.draw_sparkle_stars([(84, 14, 2), (72, 24, 1)], (255, 232, 145))
    c.apply_elemental_rim_light((255, 208, 95), rim_dir=(0.8, -0.35), strength=0.68)
    c.apply_silhouette_outline()
    return c


def draw_leizhenzi() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#060B1E"), hex_rgb("#142450"), hex_rgb("#1E4E78"), mid_pos=0.58)
    c.draw_radial_glow(48, 44, 46, (95, 205, 255), 0.56)
    c.draw_bezier_ribbon((12, 4), (24, 24), (12, 44), (22, 66), 1.6, 0.9, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.draw_bezier_ribbon((86, 4), (74, 26), (86, 46), (74, 68), 1.6, 0.9, "thunder", mat=MAT_EMISSIVE, outline=False)

    c.set_fg(True)
    # Huge Sweeping Wind-Thunder Feathered Wings (风雷双翼)!
    c.fill_shaded_polygon([(38, 56), (4, 14), (2, 48), (14, 68), (34, 72)], "indigo", mat=MAT_CRYSTAL, outline=True, folds=0.18)
    c.fill_shaded_polygon([(58, 56), (92, 14), (94, 48), (82, 68), (62, 72)], "indigo", mat=MAT_CRYSTAL, outline=True, folds=0.18)
    c.draw_capsule(34, 58, 7, 20, 1.6, 1.0, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.draw_capsule(62, 58, 89, 20, 1.6, 1.0, "thunder", mat=MAT_EMISSIVE, outline=False)

    c.draw_hero_bust(48, 55, lean_x=4, tilt_y=-4.5, shoulder_w=20, waist_w=14, torso_h=28, robe_ramp="indigo", armor_ramp="bronze", trim_ramp="gold", mat_armor=MAT_GOLD, apron_style="split_tassets")
    # Golden Thunder Staff crackling diagonally across FOREGROUND!
    c.draw_capsule(14, 98, 82, 36, 2.7, 2.7, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(82, 36, 6.4, 6.4, "thunder", mat=MAT_EMISSIVE, outline=True)
    c.px(82, 36, (255, 255, 255), MAT_EMISSIVE)

    c.draw_hero_head(48, 37, "azure", "crimson", eye_color=(255, 245, 72), expression="wrathful", look_dx=1, scale=1.04)
    c.draw_sparkle_stars([(8, 18, 2), (88, 18, 2), (82, 36, 3)], (175, 242, 255))
    c.apply_elemental_rim_light((105, 232, 255), rim_dir=(0.8, -0.35), strength=0.76, dual=True, rim_color_b=(165, 240, 255))
    c.apply_silhouette_outline()
    return c


def draw_sha_wujing() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#0A1A22"), hex_rgb("#16434E"), hex_rgb("#685836"), mid_pos=0.58)
    c.draw_radial_glow(48, 48, 44, (90, 228, 198), 0.48)
    c.draw_clouds(100, "jade", seed=6.3, count=4, mat=MAT_SKY, alpha=190)

    c.set_fg(True)
    c.draw_hero_bust(48, 55, lean_x=-1, tilt_y=2.5, shoulder_w=22, waist_w=16, torso_h=30, robe_ramp="emerald", armor_ramp="obsidian", trim_ramp="gold", style="daoist", apron_style="sash")
    # Iconic 9-Bead Prayer Necklace draped heavily across broad chest!
    for i in range(7):
        ang = math.pi * 0.14 + i * (math.pi * 0.72 / 6.0)
        c.fill_shaded_ellipse(48 + math.cos(ang) * 18, 56 + math.sin(ang) * 17, 3.8, 3.8, "pale_gold", mat=MAT_GOLD, outline=True, metallic=True)

    # Crescent Demon-Subduing Staff (降妖宝杖) with glowing emerald crescent blade in FOREGROUND!
    c.draw_capsule(79, 112, 79, 25, 2.8, 2.8, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_polygon([(66, 18), (79, 28), (92, 18), (84, 7), (79, 18), (74, 7)], "jade", mat=MAT_WEAPON_JADE, outline=True)
    c.draw_capsule(66, 62, 79, 59, 4.4, 3.6, "skin_dark", mat=MAT_SKIN, dither=0.1)
    c.draw_capsule(30, 62, 22, 78, 4.4, 3.6, "skin_dark", mat=MAT_SKIN, dither=0.1)

    c.draw_hero_head(48, 37, "bronze", "crimson", eye_color=(125, 250, 225), beard_ramp="crimson", beard_style="marshal", expression="fierce", look_dx=-1, scale=1.05)
    c.draw_capsule(36, 28, 60, 28, 2.2, 2.2, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_sparkle_stars([(79, 12, 2), (22, 68, 1)], (155, 255, 232))
    c.apply_elemental_rim_light((95, 250, 198), rim_dir=(0.8, -0.35), strength=0.70)
    c.apply_silhouette_outline()
    return c


def draw_shiji() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#10071A"), hex_rgb("#2C133E"), hex_rgb("#402A44"), mid_pos=0.58)
    c.draw_radial_glow(48, 44, 46, (195, 115, 255), 0.50)
    c.draw_bagua_halo(48, 46, 39, 32, "stone", mat=MAT_AURA_HOLO, spokes=8)

    c.set_fg(True)
    c.draw_hero_bust(48, 55, lean_x=2, tilt_y=-3.0, shoulder_w=19, waist_w=13, torso_h=29, robe_ramp="violet", armor_ramp="stone", trim_ramp="silver", mat_armor=MAT_SILVER, apron_style="brocade")
    # Floating Bagua Cloud-Light Silk Kerchief (八卦云光帕) & levitating obsidian-amethyst shards in FOREGROUND!
    c.fill_shaded_polygon([(6, 17), (38, 10), (42, 35), (10, 42)], "violet", mat=MAT_CRYSTAL, outline=True, folds=0.14)
    c.draw_bagua_halo(24, 26, 9.8, 5.2, "gold", mat=MAT_EMISSIVE, spokes=4)
    for sx, sy in ((15, 72), (83, 46), (80, 82)):
        c.fill_shaded_polygon([(sx, sy - 11), (sx + 6, sy), (sx, sy + 11), (sx - 6, sy)], "stone", mat=MAT_CRYSTAL, outline=True)

    c.draw_bezier_ribbon((38, 35), (31, 54), (29, 70), (26, 86), 3.6, 1.5, "dark_hair", mat=MAT_CLOTH)
    c.draw_bezier_ribbon((58, 35), (65, 54), (67, 70), (70, 86), 3.6, 1.5, "dark_hair", mat=MAT_CLOTH)
    c.draw_hero_head(48, 38, "skin_pale", "dark_hair", eye_color=(220, 112, 255), expression="cold", look_dx=-1, female=True, crown_style="tiara", crown_ramp="silver", gem_col=(215, 100, 255), scale=1.03)
    c.draw_sparkle_stars([(24, 26, 2), (83, 42, 2)], (232, 178, 255))
    c.apply_elemental_rim_light((202, 118, 255), rim_dir=(-0.8, -0.3), strength=0.74, dual=True)
    c.apply_silhouette_outline()
    return c


def draw_baize() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#07181E"), hex_rgb("#123F42"), hex_rgb("#246856"), mid_pos=0.58)
    c.draw_radial_glow(48, 44, 46, (125, 255, 208), 0.56)
    c.draw_bagua_halo(48, 44, 39, 32, "jade", mat=MAT_AURA_HOLO, spokes=8)
    c.draw_clouds(100, "white_robe", seed=1.9, count=4, mat=MAT_SKY, alpha=195)

    c.set_fg(True)
    # Majestic Sculptural 3/4 Divine Kirin-Lion Bust & Sweeping Jade Mane (NO tiny stick legs!)
    c.draw_bezier_ribbon((70, 82), (90, 68), (93, 42), (78, 28), 5.6, 2.2, "jade", mat=MAT_CRYSTAL, folds=0.16)
    # Broad noble snow-white kirin chest & muscular forequarters with twin proud legs over clouds!
    body_pts = [(22, 66), (72, 64), (84, 92), (76, 113), (20, 113)]
    c.fill_shaded_polygon(body_pts, "white_robe", mat=MAT_CLOTH, outline=True, folds=0.14)
    # Regal sculpted chest fur mane tuft & twin dynamic kirin forelegs (one planted, one raised!)
    c.fill_shaded_polygon([(32, 66), (56, 66), (50, 90), (42, 95), (34, 88)], "jade", mat=MAT_JADE, outline=True, folds=0.16)
    c.draw_capsule(28, 76, 16, 94, 6.2, 4.2, "white_robe", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(14, 96, 4.6, 3.2, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_capsule(62, 82, 68, 108, 6.4, 4.6, "white_robe", mat=MAT_CLOTH)
    # Ornate golden celestial collar & jade chest pendant
    c.draw_bezier_ribbon((24, 68), (40, 77), (58, 77), (72, 66), 3.4, 3.0, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(44, 77, 5.2, 4.6, "jade", mat=MAT_JADE, outline=True)
    c.draw_clouds(108, "jade", seed=2.4, count=3, mat=MAT_FG_SILK, alpha=215, scale=0.85)

    # Lush Flowing Emerald-Jade Lion Mane framing sculpted Kirin Head!
    mane = [(14, 48), (26, 24), (58, 24), (72, 46), (62, 72), (24, 72)]
    c.fill_shaded_polygon(mane, "jade", mat=MAT_JADE, outline=True, folds=0.18)
    head = [(22, 40), (34, 28), (54, 30), (58, 49), (44, 63), (24, 56)]
    c.fill_shaded_polygon(head, "white_robe", mat=MAT_SKIN, outline=True, bias=0.12, dither=0.12)
    # Sculpted noble muzzle & whiskers
    c.fill_shaded_ellipse(37, 52, 6.5, 4.2, "pale_gold", mat=MAT_GOLD, outline=True, dither=0.12)
    c.px(35, 51, (65, 50, 42), MAT_SKIN)
    c.px(39, 51, (65, 50, 42), MAT_SKIN)
    # Twin Sweeping Curved Golden Celestial Antlers!
    c.draw_bezier_ribbon((35, 30), (24, 13), (12, 7), (9, 17), 3.2, 1.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((50, 30), (61, 13), (73, 7), (76, 16), 3.2, 1.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    # Luminous Emerald Eyes + Golden All-Seeing Third Eye!
    for ex in (31, 46):
        c.px(ex - 1, 41, (18, 44, 48), MAT_SKIN)
        c.px(ex, 41, (18, 44, 48), MAT_SKIN)
        c.px(ex + 1, 41, (18, 44, 48), MAT_SKIN)
        c.px(ex - 1, 42, (245, 255, 250), MAT_EYE_GLOW)
        c.px(ex, 42, (72, 255, 198), MAT_EYE_GLOW)
        c.px(ex, 43, (72, 255, 198), MAT_EYE_GLOW)
        c.px(ex - 1, 43, (125, 255, 218), MAT_EYE_GLOW)
    c.px(39, 35, (255, 238, 95), MAT_EYE_GLOW)
    c.px(39, 34, (255, 255, 245), MAT_EYE_GLOW)
    c.px(38, 35, (240, 185, 55), MAT_GOLD)
    c.px(40, 35, (240, 185, 55), MAT_GOLD)

    c.draw_sparkle_stars([(39, 17, 2), (12, 10, 2), (78, 28, 2)], (188, 255, 228))
    c.apply_elemental_rim_light((95, 255, 195), rim_dir=(-0.75, -0.35), strength=0.74, dual=True, rim_color_b=(195, 255, 225))
    c.apply_silhouette_outline()
    return c


# ==============================================================================
# 5 CHAPTER BOSSES (敖丙 / 牛魔王 / 托塔天王李靖 / 闻仲 / 罗睺·灭世魔祖)
# ==============================================================================

def draw_boss_aobing() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#040E20"), hex_rgb("#0B3258"), hex_rgb("#146078"), mid_pos=0.58)
    c.draw_radial_glow(48, 42, 48, (85, 228, 255), 0.58)
    c.set_fg(True)
    # Coiling Scaled Azure Sea Dragon arching massively behind Prince Ao Bing!
    c.draw_bezier_ribbon((6, 104), (2, 42), (24, 10), (56, 14), 8.2, 5.4, "azure", mat=MAT_CRYSTAL, scales=True)
    c.draw_bezier_ribbon((56, 14), (88, 18), (94, 56), (82, 104), 5.4, 7.2, "jade", mat=MAT_CRYSTAL, scales=True)

    c.draw_hero_bust(48, 55, lean_x=2, tilt_y=-3.0, shoulder_w=22, waist_w=15, torso_h=29, robe_ramp="azure", armor_ramp="silver", trim_ramp="jade", mat_armor=MAT_SILVER, apron_style="split_tassets")
    # Twin Ice-Crystal Dragon Hammers raised in FOREGROUND!
    c.draw_capsule(18, 92, 20, 38, 2.6, 2.6, "silver", mat=MAT_WEAPON_SILVER, metallic=True)
    c.fill_shaded_ellipse(20, 32, 10.0, 8.2, "thunder", mat=MAT_WEAPON_JADE, outline=True)
    c.draw_capsule(78, 92, 76, 38, 2.6, 2.6, "silver", mat=MAT_WEAPON_SILVER, metallic=True)
    c.fill_shaded_ellipse(76, 32, 10.0, 8.2, "thunder", mat=MAT_WEAPON_JADE, outline=True)

    c.draw_hero_head(48, 37, "skin_pale", "azure", eye_color=(85, 242, 255), expression="cold", look_dx=-1, scale=1.04)
    c.draw_bezier_ribbon((41, 28), (32, 12), (25, 7), (32, 5), 2.8, 1.0, "jade", mat=MAT_CRYSTAL)
    c.draw_bezier_ribbon((55, 28), (64, 12), (71, 7), (64, 5), 2.8, 1.0, "jade", mat=MAT_CRYSTAL)
    c.draw_sparkle_stars([(20, 29, 2), (76, 29, 2), (48, 14, 2)], (165, 248, 255))
    c.apply_elemental_rim_light((105, 238, 255), rim_dir=(0.8, -0.35), strength=0.76, dual=True)
    c.apply_silhouette_outline()
    return c


def draw_boss_niumowang() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#180508"), hex_rgb("#54100E"), hex_rgb("#A83810"), mid_pos=0.58)
    c.draw_radial_glow(48, 48, 48, (255, 105, 32), 0.60)
    c.set_fg(True)
    # Colossal Bull Demon Overlord filling nearly the entire frame!
    c.fill_shaded_polygon([(18, 54), (2, 82), (6, 114), (90, 114), (94, 82), (78, 54)], "crimson", mat=MAT_CLOTH, outline=True, folds=0.22)
    c.draw_hero_bust(48, 55, lean_x=-2, tilt_y=4.0, shoulder_w=26, waist_w=19, torso_h=30, robe_ramp="crimson", armor_ramp="obsidian", trim_ramp="gold", mat_armor=MAT_GOLD, apron_style="sash")
    # Massive Iron-Flame Demon Cudgel across FOREGROUND!
    c.draw_capsule(6, 108, 86, 24, 4.2, 4.2, "obsidian", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(86, 24, 9.6, 9.0, "flame", mat=MAT_WEAPON_FIRE, outline=True)

    # Massive Curved Ivory-Gold Bull Horns & Fierce Tapered Bull Overlord Visage!
    c.draw_bezier_ribbon((34, 32), (10, 22), (4, 8), (15, 4), 5.4, 1.4, "pale_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((62, 32), (86, 22), (92, 8), (81, 4), 5.4, 1.4, "pale_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_polygon([(32, 26), (64, 26), (67, 37), (58, 51), (48, 55), (38, 51), (29, 37)], "obsidian", mat=MAT_FUR, outline=True)
    c.fill_shaded_polygon([(38, 40), (58, 40), (55, 51), (41, 51)], "bronze", mat=MAT_FUR, outline=True)
    c.px(43, 45, (255, 115, 38), MAT_EYE_GLOW)
    c.px(53, 45, (255, 115, 38), MAT_EYE_GLOW)
    c.draw_bagua_halo(48, 51, 5.2, 3.0, "gold", mat=MAT_GOLD, spokes=4)
    for ex in (40, 56):
        c.px(ex, 34, (255, 78, 28), MAT_EYE_GLOW)
        c.px(ex - 1, 34, (255, 228, 95), MAT_EYE_GLOW)
        c.px(ex, 35, (255, 110, 32), MAT_EYE_GLOW)
    c.draw_sparkle_stars([(15, 6, 2), (81, 6, 2), (86, 24, 2)], (255, 198, 92))
    c.apply_elemental_rim_light((255, 132, 42), rim_dir=(-0.8, -0.35), strength=0.76, dual=True)
    c.apply_silhouette_outline()
    return c


def draw_boss_lijing() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#0E142C"), hex_rgb("#283966"), hex_rgb("#A67E32"), mid_pos=0.58)
    c.draw_radial_glow(22, 38, 38, (255, 228, 105), 0.62)
    c.draw_clouds(100, "pale_gold", seed=2.7, count=4, mat=MAT_SKY, alpha=190)
    c.set_fg(True)

    c.draw_hero_bust(54, 55, lean_x=-2, tilt_y=3.0, shoulder_w=22, waist_w=15, torso_h=29, robe_ramp="crimson", armor_ramp="gold", trim_ramp="pale_gold", mat_armor=MAT_GOLD)
    # Floating Exquisite Multi-Tier Golden Pagoda (玲珑宝塔) hovering above left armored palm in FOREGROUND!
    c.draw_capsule(35, 64, 21, 66, 4.4, 3.6, "gold", mat=MAT_GOLD, metallic=True)
    for tw, ty in ((26, 57), (22, 45), (17, 34), (12, 24)):
        c.fill_shaded_polygon([(22 - tw // 2, ty), (22 + tw // 2, ty), (22 + tw // 2 - 3, ty - 8), (22 - tw // 2 + 3, ty - 8)], "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
        c.draw_capsule(22 - tw // 2 - 3, ty - 8, 22 + tw // 2 + 3, ty - 8, 1.6, 1.6, "pale_gold", mat=MAT_EMISSIVE)
    c.draw_blade(22, 17, 22, 5, 2.6, "pale_gold", mat=MAT_EMISSIVE)
    c.draw_blade(80, 88, 88, 18, 3.8, "silver", mat=MAT_WEAPON_SILVER)
    c.draw_hero_head(54, 37, "skin", "dark_hair", eye_color=(255, 228, 90), beard_ramp="dark_hair", beard_style="marshal", expression="fierce", look_dx=-1, crown_style="helmet", crown_ramp="gold", gem_col=(255, 68, 55), scale=1.05)
    c.draw_sparkle_stars([(22, 6, 3), (22, 40, 2)], (255, 245, 165))
    c.apply_elemental_rim_light((255, 225, 108), rim_dir=(-0.85, -0.3), strength=0.72)
    c.apply_silhouette_outline()
    return c


def draw_boss_wenzhong() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#08081C"), hex_rgb("#1E1752"), hex_rgb("#244A75"), mid_pos=0.58)
    c.draw_radial_glow(48, 42, 48, (120, 195, 255), 0.58)
    c.draw_bagua_halo(48, 44, 42, 34, "thunder", mat=MAT_AURA_HOLO, spokes=8)
    c.set_fg(True)

    c.draw_hero_bust(48, 55, lean_x=0, tilt_y=-2.5, shoulder_w=22, waist_w=15, torso_h=29, robe_ramp="indigo", armor_ramp="gold", trim_ramp="thunder", mat_armor=MAT_GOLD, apron_style="split_tassets")
    # Twin Golden Dragon-Subduing Whips crackling with lightning arc!
    c.draw_capsule(14, 96, 32, 16, 2.8, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(82, 96, 64, 16, 2.8, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((12, 14), (34, 28), (62, 28), (84, 14), 1.6, 1.6, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.draw_hero_head(48, 37, "skin", "white_robe", eye_color=(135, 232, 255), beard_ramp="white_robe", beard_style="sage", third_eye=True, expression="fierce", look_dx=0, crown_style="phoenix", crown_ramp="gold", gem_col=(110, 228, 255), scale=1.05)
    c.draw_sparkle_stars([(32, 14, 2), (64, 14, 2)], (188, 248, 255))
    c.apply_elemental_rim_light((115, 232, 255), rim_dir=(0.8, -0.35), strength=0.76, dual=True)
    c.apply_silhouette_outline()
    return c


def draw_boss_luohou() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#070210"), hex_rgb("#280630"), hex_rgb("#600B26"), mid_pos=0.58)
    c.draw_radial_glow(48, 46, 50, (245, 58, 148), 0.62)
    for i in range(10):
        ang = i * (2 * math.pi / 10)
        px = 48 + math.cos(ang) * 36
        py = 50 + math.sin(ang) * 36
        c.fill_shaded_polygon([(48, 50), (px - 6, py), (px + math.cos(ang) * 11, py + math.sin(ang) * 11), (px + 6, py)], "chaos", mat=MAT_AURA_HOLO, outline=True)

    c.set_fg(True)
    # Tattered Abyssal Chaos Sovereign Mantle
    c.fill_shaded_polygon([(24, 52), (4, 70), (2, 114), (94, 114), (92, 70), (72, 52)], "obsidian", mat=MAT_CLOTH, outline=True, folds=0.24)
    c.draw_hero_bust(48, 54, lean_x=2, tilt_y=-3.5, shoulder_w=24, waist_w=15, torso_h=30, robe_ramp="obsidian", armor_ramp="chaos", trim_ramp="gold", mat_armor=MAT_CRYSTAL, apron_style="sash")

    # God-Slaying Demon Spear (弑神枪) & Floating Chaos Void Orb in FOREGROUND!
    c.draw_capsule(6, 108, 86, 14, 2.9, 2.9, "obsidian", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_blade(74, 26, 94, 3, 5.6, "chaos", mat=MAT_WEAPON_FIRE, glow_edge=(255, 95, 185))
    c.fill_shaded_ellipse(16, 54, 9.8, 9.8, "obsidian", mat=MAT_CRYSTAL, outline=True)
    c.draw_bagua_halo(16, 54, 12.2, 8.8, "chaos", mat=MAT_EMISSIVE, spokes=6)

    c.draw_hero_head(48, 37, "stone", "dark_hair", eye_color=(255, 72, 168), expression="wrathful", look_dx=1, crown_style="phoenix", crown_ramp="obsidian", gem_col=(255, 65, 158), scale=1.06)
    c.draw_bezier_ribbon((34, 24), (20, 10), (16, 4), (25, 4), 3.2, 1.1, "chaos", mat=MAT_EMISSIVE)
    c.draw_bezier_ribbon((62, 24), (76, 10), (80, 4), (71, 4), 3.2, 1.1, "chaos", mat=MAT_EMISSIVE)
    c.draw_sparkle_stars([(91, 6, 3), (16, 54, 2), (48, 14, 2)], (255, 132, 212))
    c.apply_elemental_rim_light((255, 95, 195), rim_dir=(0.8, -0.35), strength=0.78, dual=True, rim_color_b=(255, 195, 85))
    c.apply_silhouette_outline()
    return c


# ==============================================================================
# 6 DISTINCT CAMPAIGN ENEMIES (东海夜叉 / 火焰妖将 / 天庭金甲 / 九尾妖狐 / 雷部神卫 / 混沌魔灵)
# ==============================================================================

def draw_enemy_yaksha() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#061422"), hex_rgb("#0E3A4C"), hex_rgb("#175E66"), mid_pos=0.58)
    c.set_fg(True)
    # Hunched amphibious sea-warrior with spiky crimson coral fin crest & steel trident!
    c.fill_shaded_polygon([(34, 28), (47, 8), (58, 28)], "crimson", mat=MAT_CLOTH, outline=True)
    c.draw_hero_bust(44, 56, lean_x=6, tilt_y=-4.0, shoulder_w=20, waist_w=14, torso_h=28, robe_ramp="azure", armor_ramp="bronze", trim_ramp="jade", mat_armor=MAT_BRONZE, apron_style="none")
    c.draw_capsule(26, 64, 46, 74, 4.6, 3.6, "jade", mat=MAT_SKIN, dither=0.14)
    c.draw_capsule(62, 62, 77, 54, 4.6, 3.6, "jade", mat=MAT_SKIN, dither=0.14)
    c.draw_capsule(44, 78, 79, 28, 2.5, 2.5, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_blade(78, 30, 86, 7, 3.8, "silver", mat=MAT_WEAPON_SILVER)
    c.draw_blade(78, 30, 68, 14, 2.5, "silver", mat=MAT_WEAPON_SILVER)
    c.draw_blade(78, 30, 92, 18, 2.5, "silver", mat=MAT_WEAPON_SILVER)
    c.fill_shaded_polygon([(32, 34), (24, 40), (34, 44)], "crimson", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_polygon([(60, 34), (68, 40), (58, 44)], "crimson", mat=MAT_CLOTH, outline=True)
    c.draw_hero_head(46, 38, "jade", "crimson", eye_color=(255, 228, 65), expression="wrathful", look_dx=1, scale=1.04)
    c.apply_elemental_rim_light((95, 240, 255), rim_dir=(0.8, -0.35), strength=0.70)
    c.apply_silhouette_outline()
    return c


def draw_enemy_fire_demon() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#1E070A"), hex_rgb("#621810"), hex_rgb("#AA4416"), mid_pos=0.58)
    c.draw_radial_glow(52, 48, 44, (255, 110, 35), 0.50)
    c.set_fg(True)
    c.draw_hero_bust(46, 56, lean_x=-4, tilt_y=4.5, shoulder_w=23, waist_w=16, torso_h=29, robe_ramp="obsidian", armor_ramp="vermilion", trim_ramp="gold", mat_armor=MAT_BRONZE, apron_style="sash")
    c.draw_capsule(24, 64, 14, 80, 5.4, 4.2, "vermilion", mat=MAT_SKIN, dither=0.14)
    c.draw_capsule(66, 62, 76, 48, 5.4, 4.2, "vermilion", mat=MAT_SKIN, dither=0.14)
    c.draw_capsule(14, 106, 80, 30, 3.0, 3.0, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_polygon([(66, 22), (91, 10), (94, 36), (74, 44)], "flame", mat=MAT_WEAPON_FIRE, outline=True)
    c.draw_hero_head(46, 38, "vermilion", "crimson", eye_color=(255, 248, 95), expression="wrathful", look_dx=1, scale=1.05)
    c.draw_bezier_ribbon((36, 28), (26, 16), (22, 10), (30, 10), 2.8, 1.0, "pale_gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((56, 28), (66, 16), (70, 10), (62, 10), 2.8, 1.0, "pale_gold", mat=MAT_GOLD, metallic=True)
    c.apply_elemental_rim_light((255, 155, 48), rim_dir=(0.8, -0.35), strength=0.72)
    c.apply_silhouette_outline()
    return c


def draw_enemy_sky_guard() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#111830"), hex_rgb("#263A64"), hex_rgb("#6E5D3A"), mid_pos=0.58)
    c.set_fg(True)
    c.draw_hero_bust(48, 55, lean_x=0, tilt_y=2.0, shoulder_w=21, waist_w=15, torso_h=29, robe_ramp="white_robe", armor_ramp="gold", trim_ramp="silver", mat_armor=MAT_GOLD, apron_style="split_tassets")
    # Ornate Heavenly Tower Shield + Spear in FOREGROUND!
    c.fill_shaded_polygon([(8, 50), (35, 50), (33, 98), (21, 109), (10, 98)], "gold", mat=MAT_WEAPON_GOLD, outline=True, lamellar=True, metallic=True)
    c.fill_shaded_ellipse(21.5, 74, 5.6, 5.6, "azure", mat=MAT_CRYSTAL, outline=True)
    c.draw_capsule(68, 62, 80, 58, 4.4, 3.4, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(80, 112, 80, 24, 2.4, 2.4, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_blade(80, 26, 80, 6, 4.2, "silver", mat=MAT_WEAPON_SILVER)
    c.draw_hero_head(48, 37, "skin", "dark_hair", eye_color=(255, 238, 140), expression="cold", look_dx=-1, crown_style="helmet", crown_ramp="gold", gem_col=(90, 218, 255), scale=1.04)
    c.apply_elemental_rim_light((255, 224, 112), rim_dir=(0.8, -0.35), strength=0.68)
    c.apply_silhouette_outline()
    return c


def draw_enemy_fox_spirit() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#1A0822"), hex_rgb("#48134A"), hex_rgb("#842C5E"), mid_pos=0.58)
    c.draw_radial_glow(48, 46, 44, (255, 115, 200), 0.52)
    c.set_fg(True)
    # 5 Lush Smooth Sweeping Fox Tails fanning boldly behind!
    for i, ang in enumerate((-1.15, -0.58, 0.0, 0.58, 1.15)):
        tx = 48 + math.sin(ang) * 41
        ty = 34 - math.cos(ang) * 22
        c.draw_bezier_ribbon(
            (48, 86),
            (48 + math.sin(ang) * 28, 68),
            (tx, ty + 16),
            (tx, ty),
            6.8,
            2.6,
            "peach_pink" if i % 2 == 0 else "white_robe",
            mat=MAT_CLOTH,
            folds=0.14,
        )
    c.draw_hero_bust(48, 56, lean_x=-3, tilt_y=3.5, shoulder_w=17, waist_w=11, torso_h=27, robe_ramp="crimson", armor_ramp="chaos", trim_ramp="gold", style="daoist", apron_style="brocade")
    c.fill_shaded_polygon([(36, 31), (31, 12), (45, 25)], "white_robe", mat=MAT_FUR, outline=True)
    c.fill_shaded_polygon([(60, 31), (65, 12), (51, 25)], "white_robe", mat=MAT_FUR, outline=True)
    c.draw_hero_head(48, 39, "skin_pale", "dark_hair", eye_color=(255, 98, 195), expression="mischievous", look_dx=-1, female=True, scale=1.03)
    c.apply_elemental_rim_light((255, 138, 215), rim_dir=(-0.8, -0.3), strength=0.72, dual=True)
    c.apply_silhouette_outline()
    return c


def draw_enemy_thunder_warden() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#080D24"), hex_rgb("#18275B"), hex_rgb("#265280"), mid_pos=0.58)
    c.draw_radial_glow(48, 46, 46, (105, 205, 255), 0.50)
    c.set_fg(True)
    # 5 Floating Thunder Drums ringing the back!
    for i in range(5):
        ang = -math.pi * 0.85 + i * (math.pi * 0.7 / 4.0)
        dx, dy = 48 + math.cos(ang) * 37, 46 + math.sin(ang) * 31
        c.fill_shaded_ellipse(dx, dy, 7.2, 7.2, "gold", mat=MAT_GOLD, outline=True, metallic=True)
        c.fill_shaded_ellipse(dx, dy, 3.5, 3.5, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.draw_hero_bust(48, 55, lean_x=0, tilt_y=-2.5, shoulder_w=21, waist_w=15, torso_h=29, robe_ramp="indigo", armor_ramp="thunder", trim_ramp="gold", mat_armor=MAT_SILVER, apron_style="split_tassets")
    c.draw_capsule(28, 64, 15, 48, 4.4, 3.4, "indigo", mat=MAT_SILVER, metallic=True)
    c.draw_capsule(68, 64, 81, 48, 4.4, 3.4, "indigo", mat=MAT_SILVER, metallic=True)
    c.fill_shaded_ellipse(14, 46, 5.4, 5.4, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(82, 46, 5.4, 5.4, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_hero_head(48, 37, "azure", "dark_hair", eye_color=(255, 248, 95), expression="fierce", look_dx=0, crown_style="helmet", crown_ramp="silver", gem_col=(115, 232, 255), scale=1.04)
    c.apply_elemental_rim_light((108, 232, 255), rim_dir=(0.8, -0.35), strength=0.74, dual=True)
    c.apply_silhouette_outline()
    return c


def draw_enemy_chaos_fiend() -> PixelCanvas:
    c = PixelCanvas(W, H)
    c.fill_sky_gradient(hex_rgb("#080310"), hex_rgb("#260936"), hex_rgb("#48123C"), mid_pos=0.58)
    c.draw_radial_glow(48, 52, 48, (228, 68, 185), 0.58)
    c.draw_bagua_halo(48, 54, 42, 35, "chaos", mat=MAT_AURA_HOLO, spokes=6)
    c.set_fg(True)
    # Eldritch Primordial Monolith Spirit with 3 blazing chaos slit-eyes & floating obsidian shards!
    c.fill_shaded_polygon([(16, 58), (48, 12), (80, 58), (68, 104), (28, 104)], "obsidian", mat=MAT_CRYSTAL, outline=True, metallic=True)
    c.fill_shaded_polygon([(26, 56), (48, 24), (70, 56), (48, 92)], "chaos", mat=MAT_CRYSTAL, outline=True, folds=0.14)
    for ey in (39, 54, 69):
        c.fill_shaded_ellipse(48, ey, 7.5, 3.8, "flame", mat=MAT_EMISSIVE, outline=True)
        c.px(48, ey, (255, 255, 255), MAT_EMISSIVE)
        c.px(47, ey, (255, 255, 220), MAT_EMISSIVE)
        c.px(49, ey, (255, 255, 220), MAT_EMISSIVE)
    for sx, sy in ((11, 32), (85, 32), (13, 82), (83, 82)):
        c.fill_shaded_polygon([(sx, sy - 11), (sx + 6, sy), (sx, sy + 11), (sx - 6, sy)], "chaos", mat=MAT_WEAPON_FIRE, outline=True)
    c.apply_elemental_rim_light((255, 105, 205), rim_dir=(0.8, -0.35), strength=0.76, dual=True)
    c.apply_silhouette_outline()
    return c


ALL_CHARACTERS = [
    ("sun_wukong", draw_sun_wukong),
    ("nezha", draw_nezha),
    ("yang_jian", draw_yang_jian),
    ("tongtian", draw_tongtian),
    ("yuanshi", draw_yuanshi),
    ("zhao_gongming", draw_zhao_gongming),
    ("nuwa", draw_nuwa),
    ("pangu", draw_pangu),
    ("hou_yi", draw_hou_yi),
    ("jiang_ziya", draw_jiang_ziya),
    ("yunxiao", draw_yunxiao),
    ("zhu_bajie", draw_zhu_bajie),
    ("leizhenzi", draw_leizhenzi),
    ("sha_wujing", draw_sha_wujing),
    ("shiji", draw_shiji),
    ("baize", draw_baize),
    ("boss_aobing", draw_boss_aobing),
    ("boss_niumowang", draw_boss_niumowang),
    ("boss_lijing", draw_boss_lijing),
    ("boss_wenzhong", draw_boss_wenzhong),
    ("boss_luohou", draw_boss_luohou),
    ("enemy_yaksha", draw_enemy_yaksha),
    ("enemy_fire_demon", draw_enemy_fire_demon),
    ("enemy_sky_guard", draw_enemy_sky_guard),
    ("enemy_fox_spirit", draw_enemy_fox_spirit),
    ("enemy_thunder_warden", draw_enemy_thunder_warden),
    ("enemy_chaos_fiend", draw_enemy_chaos_fiend),
]


def build_all() -> None:
    OUT_ASSETS.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    cols = 6
    rows = math.ceil(len(ALL_CHARACTERS) / cols)
    pad = 2
    cell_w = W + pad
    cell_h = H + pad
    atlas_w = cols * cell_w + pad
    atlas_h = rows * cell_h + pad

    color_atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    mask_atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    meta_frames: dict[str, dict] = {}

    for idx, (cid, fn) in enumerate(ALL_CHARACTERS):
        col_i = idx % cols
        row_i = idx // cols
        x = pad + col_i * cell_w
        y = pad + row_i * cell_h
        canvas = fn()
        im_col, im_mask = canvas.to_images()
        color_atlas.paste(im_col, (x, y))
        mask_atlas.paste(im_mask, (x, y))
        meta_frames[cid] = {
            "x": x,
            "y": y,
            "w": W,
            "h": H,
            "u0": round(x / atlas_w, 6),
            "v0": round(y / atlas_h, 6),
            "u1": round((x + W) / atlas_w, 6),
            "v1": round((y + H) / atlas_h, 6),
        }

    color_atlas.save(OUT_ASSETS / "cards_atlas.png", optimize=True)
    mask_atlas.save(OUT_ASSETS / "cards_mask_atlas.png", optimize=True)
    with open(OUT_ASSETS / "cards_atlas.json", "w", encoding="utf-8") as f:
        json.dump({"width": atlas_w, "height": atlas_h, "frames": meta_frames}, f, indent=2)

    preview_sheet = color_atlas.resize((atlas_w * 2, atlas_h * 2), Image.NEAREST)
    preview_sheet.save(PREVIEW_DIR / "deities_contact_sheet.png")

    top8 = Image.new("RGBA", (4 * W * 3 + 50, 2 * H * 3 + 30), (14, 18, 28, 255))
    for i in range(8):
        cid = ALL_CHARACTERS[i][0]
        fr = meta_frames[cid]
        crop = color_atlas.crop((fr["x"], fr["y"], fr["x"] + W, fr["y"] + H)).resize((W * 3, H * 3), Image.NEAREST)
        gx = 10 + (i % 4) * (W * 3 + 10)
        gy = 10 + (i // 4) * (H * 3 + 10)
        top8.paste(crop, (gx, gy))
    top8.save(PREVIEW_DIR / "top8_flagship_preview.png")
    print(f"[OK] Regenerated {len(ALL_CHARACTERS)} v3 flagship pixel portraits + material masks ({atlas_w}x{atlas_h})")


if __name__ == "__main__":
    build_all()
