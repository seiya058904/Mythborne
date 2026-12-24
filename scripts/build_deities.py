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

import build_brocade as brocade
import build_gongbi as gongbi
import build_marshals as marshals
import build_celestials as celestials
import build_adversaries as foes
import build_greatsage as sage
import build_lotus as lotus
import build_celestialeye as erlang
import build_mercy as mercy
import build_sunbow as sunbow
import build_bestiary as beasts
import build_marshals_jie as jie
import build_bullking as bull
import build_earthmother as earth
import build_primordial as origin
import build_sectmaster as sect
import build_jadepalace as palace
import build_skyreader as reader
import build_alchemy as alchemy
import build_river as river
import build_unbroken as unbroken
import build_investiture as investiture
import build_thunderbird as thunderbird
import build_blacktide as blacktide
import build_canopy as canopy
import build_pilgrims as pilgrims
import build_sudhana as sudhana
import build_moonfan as moonfan
import build_sandalwood as sandalwood
import build_southerngate as gate
import build_faultlords as faultlords
from pixel_lib import (
    CHAOS_IRID_CYAN,
    CHAOS_IRID_GOLD,
    CHAOS_IRID_VIOLET,
    CHAOS_STAR_WHITE,
    MAT_AURA_HOLO,
    MAT_BG_DHARMA,
    MAT_BG_GLOW,
    MAT_BRONZE,
    MAT_CLOTH,
    MAT_CRYSTAL,
    MAT_EMISSIVE,
    MAT_EYE_GLOW,
    MAT_FG_CLOTH,
    MAT_FG_DHARMA,
    MAT_FG_SILK,
    MAT_FUR,
    MAT_GOLD,
    MAT_JADE,
    MAT_SILK,
    MAT_SILVER,
    MAT_SKIN,
    MAT_SKY,
    MAT_WEAPON_EDGE,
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
    """V4 Flagship: 齐天大圣孙悟空 — Swaggering 3/4 stance, twin sweeping pheasant plumes, lamellar golden armor, tiger kilt & Jingu Bang."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Havoc-in-Heaven dusk sky + Blazing Great-Sage Cloud-Fire Dharma Halo
    c.fill_sky_gradient(hex_rgb("#160612"), hex_rgb("#4B111C"), hex_rgb("#9E3D16"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 42, 48, (255, 178, 52), 0.56, mat=MAT_BG_GLOW, rings=6)
    # Subtle swirling fiery Dharma ring & Havoc cloud wisps behind shoulders
    c.draw_bagua_halo(48, 44, 40, 35, "flame", mat=MAT_BG_DHARMA, spokes=8, alpha=135)
    c.draw_clouds(92, "vermilion", seed=1.1, count=4, mat=MAT_SKY, alpha=165)

    c.set_fg(True)

    # 2. Billowing Great Sage Crimson Battle-Cape exploding asymmetrically behind shoulders!
    cape_l = [(36, 50), (14, 54), (3, 74), (2, 113), (44, 113), (50, 62)]
    c.draw_drapery_poly(cape_l, "imperial_red", (38, 50), fold_count=6.5, fold_depth=0.26, mat=MAT_CLOTH, trim_ramp="gold")
    cape_r = [(58, 54), (78, 58), (92, 78), (93, 113), (62, 113), (56, 68)]
    c.draw_drapery_poly(cape_r, "crimson", (58, 54), fold_count=5.0, fold_depth=0.24, mat=MAT_CLOTH, bias=-0.08)

    # 3. Sculpted 3/4 Swaggering Golden Fish-Scale Armor Torso (锁子黄金甲 — asymmetric elevated left shoulder!)
    # Torso leans slightly right-forward; left shoulder raised bracing cudgel, right dropped!
    torso = [(27, 51), (42, 48), (54, 49), (66, 58), (60, 82), (34, 81)]
    c.fill_shaded_polygon(torso, "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.06, dither=0.10)
    # High crimson-gold collar & sculpted breastplate ridge
    c.fill_shaded_polygon([(38, 47), (53, 47), (56, 55), (36, 55)], "crimson", mat=MAT_CLOTH, outline=True)
    c.draw_capsule(37, 54, 55, 54, 1.4, 1.4, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    # Central bronze-jade mirror clasp (护心镜)
    c.fill_shaded_ellipse(48, 64, 5.8, 5.4, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(48, 64, 2.8, 2.6, "jade", mat=MAT_JADE, outline=False, light_bias=0.25)
    # Flared sculpted dragon-mouth shoulder pauldrons following diagonal shoulder angle!
    c.draw_dragon_pauldron(28, 51, -1, "gold", "crimson", MAT_GOLD, scale=1.05)
    c.draw_dragon_pauldron(65, 59, 1, "gold", "crimson", MAT_GOLD, scale=1.02)
    # Diagonal crimson silk Great Sage battle-sash slung across golden cuirass!
    c.draw_bezier_ribbon((29, 53), (40, 64), (52, 72), (61, 80), 3.0, 2.6, "crimson", mat=MAT_CLOTH, folds=0.14, gold_edge=True)

    # 4. Iconic Striped Tiger-Skin Battle Kilt (虎皮战裙) & Gilded Waist Belt!
    kilt = [(30, 81), (62, 82), (72, 113), (20, 113)]
    c.draw_drapery_poly(kilt, "monkey_fur", (46, 81), fold_count=5.0, fold_depth=0.18, mat=MAT_FUR, bias=0.08)
    # Organic curved black tiger stripes across kilt!
    for sx, ex, sy in ((29, 36, 86), (39, 43, 89), (51, 57, 88), (58, 66, 94), (25, 34, 98), (44, 53, 100)):
        c.draw_bezier_ribbon((sx, sy), (sx + 3, sy + 4), (ex - 2, sy + 6), (ex + 2, sy + 10), 1.3, 0.7, "ink_black", mat=MAT_FUR, outline=False, dither=0.0)
    # Heavy crimson-gold waist girdle & jade buckle
    c.draw_capsule(29, 81, 63, 82, 2.7, 2.7, "crimson", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(46, 81.5, 4.5, 3.4, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(46, 81, (255, 248, 195), MAT_EMISSIVE)

    # 5. COLOSSAL RUYI JINGU BANG (如意金箍棒) slung brazenly across shoulders in FOREGROUND (A=244)!
    # Beveled crimson-gold shaft spanning edge-to-edge
    c.draw_capsule(3, 41, 93, 66, 3.7, 3.7, "crimson", mat=MAT_WEAPON_FIRE, metallic=True)
    # Ornate engraved Golden End-Hoops (金箍) with raised cloud collars!
    c.draw_capsule(3, 41, 21, 46, 4.5, 4.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(74, 61, 93, 66, 4.3, 4.5, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for t in (0.21, 0.36, 0.64, 0.79):
        rx = 3 + 90 * t
        ry = 41 + 25 * t
        c.fill_shaded_ellipse(rx, ry, 2.0, 4.6, "pale_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    # Crisp specular glint line along upper edge of cudgel
    c.line(6, 39, 19, 43, RAMPS["gold"][4], MAT_WEAPON_GOLD)
    c.line(76, 59, 90, 63, RAMPS["gold"][4], MAT_WEAPON_GOLD)

    # Left armored arm draped casually up over Jingu Bang; right muscular fist gripping forward!
    c.draw_capsule(27, 54, 19, 45, 4.6, 3.6, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(18, 43, "monkey_fur", MAT_FUR, angle=0.35, scale=1.10)
    c.draw_capsule(66, 62, 74, 62, 4.6, 3.6, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(76, 61, "monkey_fur", MAT_FUR, angle=-2.8, scale=1.10)

    # 6. V4 ICONIC MONKEY KING HEAD (Spiky Layered Golden Fur Mane + Opera Peach-Heart Mask + Blazing Golden Eyes!)
    cx, cy = 46, 37
    # Sculpted jagged golden fur mane fanning wildly around temples & jaw (NOT a bowl cut!)
    mane_poly = [
        (cx - 12, cy - 8), (cx - 15, cy - 3), (cx - 12, cy + 1), (cx - 15, cy + 5),
        (cx - 10, cy + 10), (cx, cy + 12), (cx + 10, cy + 10), (cx + 14, cy + 4),
        (cx + 11, cy + 0), (cx + 14, cy - 4), (cx + 11, cy - 8),
    ]
    c.fill_shaded_polygon(mane_poly, "monkey_fur", mat=MAT_FUR, outline=True, dither=0.06, bias=0.04)
    c.draw_v4_head(
        cx=cx, cy=cy, archetype="monkey_king", skin_ramp="skin", hair_ramp="monkey_fur",
        eye_color=(255, 212, 32), facing=1, scale=1.06, eye_emissive=True,
    )

    # 7. GOLDEN HEADBAND FILLET (紧箍) + PHOENIX-WING PURPLE-GOLD CROWN (凤翅紫金冠) + TWIN PHEASANT PLUMES!
    c.draw_capsule(cx - 9.5, cy - 7.5, cx + 9.5, cy - 7.5, 1.5, 1.5, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_crown(cx, cy - 9, 19, 10, "gold", gem_col=(255, 62, 42), style="phoenix")
    # Twin dramatic sweeping golden-flame pheasant plumes (翎子) arching boldly across sky!
    c.draw_bezier_ribbon((cx - 4, cy - 17), (26, 2), (10, 4), (3, 18), 2.5, 0.9, "flame", mat=MAT_WEAPON_GOLD, folds=0.05, metallic=True)
    c.draw_bezier_ribbon((cx + 5, cy - 17), (66, 2), (83, 4), (92, 18), 2.5, 0.9, "flame", mat=MAT_WEAPON_GOLD, folds=0.05, metallic=True)
    # Crimson peacock/pheasant eye-spots along plumes
    for px, py in ((20, 7), (10, 12), (74, 7), (85, 12)):
        c.fill_shaded_ellipse(px, py, 2.0, 1.3, "crimson", mat=MAT_GOLD, outline=False)

    # 8. Swirling Somersault Cloud (筋斗云) wisps framing bottom corners (A=236)
    c.draw_auspicious_cloud_bank(18, 106, scale=0.58, ramp_name="pale_gold", flip_x=1, alpha=235)
    c.draw_auspicious_cloud_bank(80, 107, scale=0.52, ramp_name="pale_gold", flip_x=-1, alpha=230)
    brocade.sun_wukong(c)
    c.draw_sparkle_stars([(11, 22, 2), (85, 26, 2), (8, 60, 1), (86, 78, 2)], (255, 232, 118))
    c.apply_elemental_rim_light((255, 168, 48), rim_dir=(0.8, -0.35), strength=0.68, dual=True, rim_color_b=(255, 110, 42))
    c.apply_silhouette_outline(ink=(22, 8, 14), sel_out=True)
    return c


def draw_nezha() -> PixelCanvas:
    """V4 Flagship: 莲花化身哪吒 — Dynamic 3/4 lunging youth war-god, twin buns, billowing Huntian Silk, Fire Spear & Wind-Fire Wheel."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Deep crimson-ember sky over turquoise East Sea mist + Lotus Dharma Halo
    c.fill_sky_gradient(hex_rgb("#160614"), hex_rgb("#4D0F20"), hex_rgb("#0D2D3E"), mat=MAT_SKY, mid_pos=0.60)
    c.draw_radial_glow(45, 45, 46, (255, 102, 40), 0.56, mat=MAT_BG_GLOW, rings=6)
    # Graceful translucent blooming Nine-Petal Crimson Lotus Dharma Halo behind Nezha (A=46, G=220)
    for i in range(9):
        ang = -math.pi * 0.92 + i * (math.pi * 0.84 / 8.0)
        bx, by = 45 + math.cos(ang) * 16, 50 + math.sin(ang) * 14
        tx, ty = 45 + math.cos(ang) * 41, 50 + math.sin(ang) * 35
        nx_p, ny_p = -math.sin(ang) * 5.2, math.cos(ang) * 5.2
        c.fill_shaded_polygon(
            [(bx, by), (bx + (tx - bx) * 0.55 + nx_p, by + (ty - by) * 0.55 + ny_p), (tx, ty), (bx + (tx - bx) * 0.55 - nx_p, by + (ty - by) * 0.55 - ny_p)],
            "crimson", mat=MAT_BG_DHARMA, outline=False, bias=0.08, alpha=165, dither=0.06,
        )

    c.set_fg(True)

    # 2. Sweeping Back Arch of Huntian Divine Silk (混天绫) whipping wildly behind shoulders!
    c.draw_bezier_ribbon(
        (2, 74), (10, 14), (72, 10), (92, 42),
        4.8, 3.6, "imperial_red", mat=MAT_SILK, folds=0.18, gold_edge=True, edge_ramp="gold", edge_mat=MAT_GOLD,
    )

    # 3. Dynamic Asymmetric Youthful Warrior Torso (lunging 3/4 RIGHT-FORWARD, zero boxy blocks!)
    # Flowing white-jade silk under-tunic + fitted vermilion lotus cuirass
    lower_robe = [(31, 78), (60, 76), (72, 113), (24, 113)]
    c.draw_drapery_poly(lower_robe, "white_robe", (46, 78), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH, bias=-0.04)
    # Sculpted curved crimson-gold Lotus-Petal Battle Skirt flaring dynamically over hips!
    for idx_p, (sx, tilt_p) in enumerate(((32, -5), (41, -2), (50, 1), (59, 4))):
        petal = [(sx - 5.5, 79), (sx + 5.5, 79), (sx + 4.5 + tilt_p, 97), (sx + tilt_p, 106), (sx - 4.5 + tilt_p, 97)]
        c.fill_shaded_polygon(petal, "imperial_red", mat=MAT_CLOTH, outline=True, bias=(0.08 if idx_p < 2 else -0.06), dither=0.08)
        c.line(int(sx - 4), 96, int(sx + tilt_p), 105, RAMPS["gold"][3], MAT_GOLD)
        c.line(int(sx + 4), 96, int(sx + tilt_p), 105, RAMPS["gold"][2], MAT_GOLD)

    # Leaning V-tapered crimson-gold armored chest (left shoulder thrust forward-down, right raised!)
    torso = [(29, 55), (41, 48), (52, 47), (64, 51), (59, 78), (34, 79)]
    c.fill_shaded_polygon(torso, "vermilion", mat=MAT_GOLD, outline=True, metallic=True, bias=0.05, dither=0.10)
    # Sculpted 3-Petal Lotus Shoulder Mantle (红莲披肩) draped organically across shoulders!
    for px_o, py_o, w_p, h_p, skew in ((-11, 53, 7.5, 11, -3), (1, 55, 8.2, 12, 0), (13, 51, 7.5, 11, 3)):
        px = 45 + px_o
        c.fill_shaded_polygon(
            [(px - w_p, py_o - 3), (px + w_p, py_o - 3), (px + w_p * 0.65 + skew, py_o + h_p * 0.55), (px + skew, py_o + h_p), (px - w_p * 0.65 + skew, py_o + h_p * 0.55)],
            "crimson", mat=MAT_CLOTH, outline=True, bias=0.06, dither=0.06,
        )
        c.line(int(px - w_p * 0.6 + skew), int(py_o + h_p * 0.55), int(px + skew), int(py_o + h_p), RAMPS["gold"][3], MAT_GOLD)
        c.line(int(px + w_p * 0.6 + skew), int(py_o + h_p * 0.55), int(px + skew), int(py_o + h_p), RAMPS["gold"][2], MAT_GOLD)
    # Golden lotus chest mirror & jade waist belt clasp
    c.fill_shaded_ellipse(46, 68, 5.0, 4.8, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(46, 68, 2.4, 2.3, "jade", mat=MAT_JADE, outline=False, light_bias=0.25)
    c.draw_capsule(33, 79, 60, 77, 2.3, 2.3, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(47, 78, 3.2, 2.5, "jade", mat=MAT_JADE, outline=True)

    # 4. Blazing Wind-Fire Wheel (风火轮) roaring dynamically in lower-left FOREGROUND (A=246)!
    # Sculpted 3-tier pixel flames licking upward off bronze wheel
    for ang_f in (-2.4, -1.9, -1.3, -0.7, 0.2, 2.6):
        fx0, fy0 = 19 + math.cos(ang_f) * 9, 96 + math.sin(ang_f) * 7
        fx1, fy1 = 19 + math.cos(ang_f) * 18, 96 + math.sin(ang_f) * 14 - 4
        c.draw_bezier_ribbon((fx0, fy0), (fx0 - 2, fy0 - 4), (fx1 + 2, fy1 + 3), (fx1, fy1), 3.4, 0.8, "flame", mat=MAT_WEAPON_FIRE, outline=False, dither=0.06)
    c.draw_radial_glow(19, 96, 17, (255, 130, 38), 0.45, mat=MAT_EMISSIVE, rings=4)
    c.draw_bagua_halo(19, 96, 11.5, 7.2, "gold", mat=MAT_WEAPON_GOLD, spokes=6, squash_y=0.78)
    c.fill_shaded_ellipse(19, 96, 3.6, 3.0, "flame", mat=MAT_EMISSIVE, outline=True)
    c.px(19, 95, (255, 255, 235), MAT_EMISSIVE)

    # 5. Left Arm raising the gleaming golden Qiankun Universe Ring (乾坤圈)!
    c.draw_capsule(31, 58, 19, 54, 3.5, 2.8, "skin", mat=MAT_SKIN, dither=0.0)
    c.draw_capsule(24, 56, 19, 54, 3.8, 3.4, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bagua_halo(15, 48, 10.8, 7.2, "gold", mat=MAT_WEAPON_GOLD, spokes=4)
    c.draw_radial_glow(15, 48, 12, (255, 215, 85), 0.35, mat=MAT_EMISSIVE, rings=4)
    c.draw_hand_grip(18, 53, "skin", MAT_SKIN, angle=0.5, scale=0.92)

    # 6. Billowing Foreground Huntian Silk tail whipping dramatically across lower-right (A=236)!
    c.draw_bezier_ribbon(
        (64, 52), (86, 62), (93, 86), (68, 104),
        4.4, 2.8, "crimson", mat=MAT_FG_CLOTH, folds=0.18, gold_edge=True, edge_ramp="gold", edge_mat=MAT_WEAPON_GOLD,
    )
    c.draw_bezier_ribbon(
        (68, 104), (54, 110), (42, 101), (32, 109),
        2.8, 1.4, "vermilion", mat=MAT_FG_CLOTH, folds=0.14, gold_edge=True, edge_ramp="gold", edge_mat=MAT_WEAPON_GOLD,
    )

    # 7. Blazing Fire-Tipped Spear (火尖枪) thrust diagonally across FOREGROUND (A=248)!
    c.draw_capsule(62, 54, 72, 46, 3.5, 2.9, "skin", mat=MAT_SKIN, dither=0.0)
    c.draw_capsule(67, 50, 72, 46, 3.9, 3.5, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(28, 111, 79, 24, 2.1, 2.1, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    # Billowing fiery crimson spear tassel (枪缨) streaming behind blade socket!
    c.draw_bezier_ribbon((76, 28), (88, 32), (92, 44), (84, 55), 3.8, 0.9, "flame", mat=MAT_WEAPON_FIRE, folds=0.12)
    c.draw_bezier_ribbon((75, 29), (84, 36), (86, 46), (78, 54), 2.4, 0.8, "crimson", mat=MAT_FG_CLOTH, outline=False)
    c.fill_shaded_ellipse(77, 26, 3.8, 2.6, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    # Razor silver-flame spearhead piercing top-right corner!
    c.draw_blade(76, 27, 92, 4, 4.8, "silver", mat=MAT_WEAPON_FIRE, glow_edge=(255, 230, 92))
    c.draw_hand_grip(71, 46, "skin", MAT_SKIN, angle=-1.05, scale=0.96)

    # 8. V4 YOUTHFUL WAR-GOD HEAD + ICONIC TWIN HAIR BUNS (哪吒双髻) & WIND-BLOWN HAIR!
    hx, hy = 45, 37
    # Cohesive wind-whipped dark back-hair sweeping dynamically to left behind neck (zero thick cheek noodles!)
    c.draw_drapery_poly(
        [(hx - 10, hy - 8), (hx + 9, hy - 8), (hx + 11, hy + 8), (hx + 6, hy + 15), (hx - 14, hy + 16), (hx - 19, hy + 10)],
        "dark_hair", (hx, hy - 6), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH,
    )
    # Iconic Twin Hair Buns (双髻) with gleaming gold lotus-rings & fluttering red ribbons!
    c.fill_shaded_ellipse(hx - 11.5, hy - 11, 5.8, 5.4, "dark_hair", mat=MAT_CLOTH, outline=True, dither=0.04)
    c.fill_shaded_ellipse(hx + 10.5, hy - 12, 5.6, 5.2, "dark_hair", mat=MAT_CLOTH, outline=True, dither=0.04)
    c.px(hx - 13, hy - 14, RAMPS["dark_hair"][3], MAT_CLOTH)
    c.px(hx - 12, hy - 14, RAMPS["dark_hair"][4], MAT_CLOTH)
    c.px(hx + 8, hy - 15, RAMPS["dark_hair"][3], MAT_CLOTH)
    c.px(hx + 9, hy - 15, RAMPS["dark_hair"][4], MAT_CLOTH)
    c.draw_capsule(hx - 14, hy - 6, hx - 8, hy - 8, 1.4, 1.4, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(hx + 7, hy - 9, hx + 13, hy - 7, 1.4, 1.4, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((hx - 14, hy - 6), (hx - 21, hy), (hx - 24, hy + 8), (hx - 21, hy + 14), 1.8, 0.7, "crimson", mat=MAT_CLOTH, outline=False)
    c.draw_bezier_ribbon((hx + 13, hy - 7), (hx + 20, hy - 2), (hx + 24, hy + 5), (hx + 22, hy + 12), 1.7, 0.7, "crimson", mat=MAT_CLOTH, outline=False)

    c.draw_v4_head(
        cx=hx, cy=hy, archetype="youth_hero", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(255, 118, 42), facing=1, scale=1.02, forehead_mark="lotus_red", eye_emissive=True,
    )

    brocade.nezha(c)
    c.draw_sparkle_stars([(15, 37, 2), (90, 7, 2), (18, 84, 2), (82, 74, 2)], (255, 212, 102))
    c.apply_elemental_rim_light((255, 138, 46), rim_dir=(-0.75, -0.35), strength=0.68, dual=True, rim_color_b=(255, 206, 78))
    c.apply_silhouette_outline(ink=(22, 8, 16), sel_out=True)
    return c


def draw_yang_jian() -> PixelCanvas:
    """V4 Flagship: 清源妙道杨戬 — Cool aristocratic silver-armored 3/4 general, vertical Golden Third Eye, Tri-Blade Glaive & lunging Xiao Tianquan."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Stormy Kunlun indigo-azure heaven + Giant Celestial Eye Dharma Halo
    c.fill_sky_gradient(hex_rgb("#070C1E"), hex_rgb("#14234C"), hex_rgb("#263966"), mat=MAT_SKY, mid_pos=0.56)
    c.draw_radial_glow(51, 37, 46, (112, 204, 255), 0.50, mat=MAT_BG_GLOW, rings=6)
    # Giant ethereal Celestial Third-Eye Aperture & Silver Ring Halo behind Yang Jian (A=46, G=225)
    c.draw_bagua_halo(51, 41, 39, 34, "silver", mat=MAT_BG_DHARMA, spokes=8, alpha=145)
    c.draw_bezier_ribbon((14, 41), (34, 24), (68, 24), (88, 41), 1.4, 1.4, "thunder", mat=MAT_BG_DHARMA, outline=False, alpha=130)
    c.draw_bezier_ribbon((14, 41), (34, 58), (68, 58), (88, 41), 1.4, 1.4, "thunder", mat=MAT_BG_DHARMA, outline=False, alpha=130)
    c.draw_clouds(98, "indigo", seed=2.2, count=4, mat=MAT_SKY, alpha=175)

    c.set_fg(True)

    # 2. Regal Sweeping Cobalt-Azure Celestial War-Cloak billowing left with natural tension pleats!
    cloak_l = [(42, 50), (14, 56), (2, 82), (4, 113), (52, 113), (62, 58)]
    c.draw_drapery_poly(cloak_l, "azure", (44, 50), fold_count=6.5, fold_depth=0.26, mat=MAT_CLOTH, trim_ramp="pale_gold")
    cloak_r = [(64, 52), (82, 62), (92, 86), (90, 113), (66, 113), (62, 64)]
    c.draw_drapery_poly(cloak_r, "indigo", (64, 52), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, bias=-0.06)

    # 3. Gleaming Silver Dragon Fish-Scale Lamellar Armor (银鳞明光铠) in proud 3/4 LEFT-FORWARD posture!
    # Lower robe & split silver lamellar thigh tassets
    c.draw_drapery_poly([(34, 80), (66, 79), (74, 113), (26, 113)], "indigo", (50, 80), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
    for side in (-1, 1):
        tasset = [(50 + side * 2, 81), (50 + side * 14, 80), (50 + side * 18, 112), (50 + side * 4, 112)]
        c.fill_shaded_polygon(tasset, "silver", mat=MAT_SILVER, outline=True, lamellar=True, metallic=True, dither=0.10)
        c.line(50 + side * 14, 81, 50 + side * 18, 111, RAMPS["gold"][3], MAT_GOLD)

    # Sculpted 3/4 angled silver lamellar chest (right shoulder slightly higher holding glaive!)
    torso = [(32, 55), (44, 48), (57, 48), (69, 52), (63, 80), (37, 81)]
    c.fill_shaded_polygon(torso, "silver", mat=MAT_SILVER, outline=True, lamellar=True, metallic=True, bias=0.06, dither=0.10)
    # High silver-gold armored gorget collar (护颈领) & sculpted golden chest mirror (护心镜)
    c.fill_shaded_polygon([(42, 47), (59, 47), (62, 54), (40, 54)], "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(50, 65, 6.2, 5.8, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(50, 65, 3.3, 3.1, "jade", mat=MAT_JADE, outline=False, light_bias=0.26)
    # Flared Silver-Gold Dragon-Mouth Pauldrons
    c.draw_dragon_pauldron(33, 55, -1, "silver", "gold", MAT_SILVER, scale=1.06)
    c.draw_dragon_pauldron(68, 52, 1, "silver", "gold", MAT_SILVER, scale=1.08)
    # Gilded jade waist belt
    c.draw_capsule(35, 80, 65, 79, 2.6, 2.6, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(50, 79.5, 4.0, 3.0, "jade", mat=MAT_JADE, outline=True)

    # 4. Towering Three-Pointed Double-Edged Glaive (三尖两刃刀) gleaming on FOREGROUND right (A=246)!
    c.draw_capsule(69, 55, 78, 50, 4.4, 3.5, "silver", mat=MAT_SILVER, metallic=True)
    c.draw_capsule(79, 112, 81, 36, 2.3, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    # Ornate golden dragon-socket crossguard (金锷)
    c.fill_shaded_polygon([(73, 37), (81, 33), (89, 37), (85, 42), (77, 42)], "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.px(81, 37, (125, 240, 255), MAT_EMISSIVE)
    # Central razor lance blade + twin curved crescent side prongs with icy cyan sword-edge!
    c.draw_blade(81, 36, 82, 3, 4.6, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(145, 240, 255))
    c.draw_blade(77, 36, 68, 17, 2.4, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(145, 240, 255))
    c.draw_blade(85, 36, 93, 17, 2.4, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(145, 240, 255))
    # Sculpted armored right gauntlet gripping glaive shaft cleanly!
    c.draw_hand_grip(79, 51, "silver", MAT_SILVER, angle=-1.55, scale=1.06, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # Left armored arm resting coolly above Xiao Tianquan
    c.draw_capsule(32, 60, 24, 72, 4.2, 3.4, "silver", mat=MAT_SILVER, metallic=True)

    # 5. FEROCIOUS LUNGING WOLF-HOUND XIAO TIANQUAN (哮天犬) surging diagonally up-right in lower-left FOREGROUND (A=236)!
    # Sleek muscular arched canine chest & shoulders lunging upward from bottom-left corner
    c.fill_shaded_polygon(
        [(1, 113), (2, 86), (12, 76), (25, 80), (31, 96), (34, 113)],
        "ink_black", mat=MAT_FG_CLOTH, outline=True, bias=0.04, dither=0.04,
    )
    # Sculpted fur sheen along arched nape & shoulder muscle
    c.draw_bezier_ribbon((5, 96), (9, 86), (15, 81), (22, 82), 2.0, 1.2, "obsidian", mat=MAT_FG_CLOTH, outline=False, bias=0.14)
    # Curved gilded spirit-hound collar hugging neck contour diagonally (NOT floating horizontally!)
    c.draw_bezier_ribbon((4, 98), (12, 95), (21, 95), (29, 98), 2.2, 2.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(18, 96, 2.6, 2.4, "silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True)
    # Sharp predatory hound skull & tapered snarling wolf snout lunging right!
    c.fill_shaded_polygon(
        [(11, 82), (17, 74), (27, 74), (35, 79), (41, 82), (39, 86), (29, 87), (16, 89)],
        "obsidian", mat=MAT_FG_CLOTH, outline=True, bias=0.12, dither=0.04,
    )
    # Snarling open lower jaw + crimson maw + razor white canines!
    c.fill_shaded_polygon([(24, 87), (39, 86), (37, 92), (23, 92)], "ink_black", mat=MAT_FG_CLOTH, outline=True)
    c.px(37, 86, (255, 252, 245), MAT_FG_CLOTH)  # upper fang
    c.px(33, 86, (255, 252, 245), MAT_FG_CLOTH)
    c.px(35, 90, (255, 252, 245), MAT_FG_CLOTH)  # lower fang
    c.px(29, 89, (218, 52, 66), MAT_FG_CLOTH)    # crimson tongue/maw
    c.px(31, 89, (218, 52, 66), MAT_FG_CLOTH)
    c.px(40, 82, (12, 12, 22), MAT_FG_CLOTH)     # nose
    # Twin tall swept predatory wolf ears!
    c.fill_shaded_polygon([(12, 79), (6, 62), (18, 73)], "obsidian", mat=MAT_FG_CLOTH, outline=True, bias=0.18)
    c.fill_shaded_polygon([(19, 75), (17, 61), (26, 73)], "obsidian", mat=MAT_FG_CLOTH, outline=True, bias=0.04)
    # Fierce glowing crimson-gold predator eye & crisp snout specular highlight!
    c.px(26, 79, (255, 62, 42), MAT_EMISSIVE)
    c.px(27, 79, (255, 244, 152), MAT_EMISSIVE)
    c.px(28, 79, (212, 28, 32), MAT_EMISSIVE)
    c.line(21, 76, 33, 79, RAMPS["silver"][2], MAT_FG_CLOTH)

    # 6. V4 COOL ARISTOCRATIC YANG JIAN HEAD + COHESIVE FLOWING HAIR + THREE-PEAK SILVER CROWN!
    hx, hy = 51, 37
    # Unified silky obsidian back-hair billowing gracefully behind shoulders (zero cheek noodles!)
    c.draw_drapery_poly(
        [(hx - 11, hy - 8), (hx + 11, hy - 8), (hx + 16, hy + 16), (hx + 11, hy + 20), (hx - 12, hy + 18), (hx - 16, hy + 10)],
        "dark_hair", (hx, hy - 6), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH,
    )
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="noble_general", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(110, 232, 255), facing=-1, scale=1.03, third_eye=True, eye_emissive=True,
    )
    c.draw_crown(hx, hy - 9, 19, 11, "silver", gem_col=(255, 62, 48), style="helmet")
    c.draw_bezier_ribbon((hx - 9, hy - 11), (hx - 15, hy - 14), (hx - 17, hy - 19), (hx - 12, hy - 20), 1.6, 0.7, "silver", mat=MAT_SILVER, metallic=True)
    c.draw_bezier_ribbon((hx + 9, hy - 11), (hx + 15, hy - 14), (hx + 17, hy - 19), (hx + 12, hy - 20), 1.6, 0.7, "silver", mat=MAT_SILVER, metallic=True)
    c.draw_bezier_ribbon((hx - 9, hy - 8), (25, 38), (16, 52), (12, 64), 2.0, 0.8, "white_robe", mat=MAT_CLOTH, outline=False)
    c.draw_bezier_ribbon((hx + 9, hy - 8), (69, 36), (74, 48), (74, 58), 1.8, 0.8, "white_robe", mat=MAT_CLOTH, outline=False)

    brocade.yang_jian(c)
    c.draw_sparkle_stars([(82, 5, 2), (68, 17, 1), (92, 17, 1), (49, 29, 1)], (175, 242, 255))
    c.apply_elemental_rim_light((105, 232, 255), rim_dir=(0.85, -0.32), strength=0.68, dual=True, rim_color_b=(162, 214, 255))
    c.apply_silhouette_outline(ink=(10, 14, 28), sel_out=True)
    return c


def draw_tongtian() -> PixelCanvas:
    """V4 Flagship: 碧游宫通天教主 — Imperious indigo-violet Daoist Sovereign, 4 distinct suspended Immortal-Slaying Swords, Sword-Mudra & Qingping Blade."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Cosmic Biyou Palace indigo-violet night + Arcane Sword-Array Formation Halo
    c.fill_sky_gradient(hex_rgb("#070515"), hex_rgb("#1C0E3E"), hex_rgb("#0D1F3D"), mat=MAT_SKY, mid_pos=0.56)
    c.draw_radial_glow(49, 44, 48, (152, 92, 255), 0.52, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(49, 46, 42, 35, "violet", mat=MAT_BG_DHARMA, spokes=8, alpha=160)

    c.set_fg(True)

    # 2. FOUR DISTINCT IMMORTAL-SLAYING SWORDS (诛仙/戮仙/陷仙/绝仙四剑) FANNED LIKE COSMIC WINGS (凌空倒悬)!
    swords_v4 = [
        # (hilt_x, hilt_y, tip_x, tip_y, ramp, edge_col, guard_style) — dramatically fanned radial angles!
        (7, 17, 23, 67, "crimson", (255, 96, 86), "fang"),       # 诛仙剑 (Crimson Slaughter, -17 deg)
        (24, 8, 32, 56, "jade", (110, 255, 210), "cloud"),       # 戮仙剑 (Emerald Jade, -8 deg)
        (73, 8, 65, 56, "violet", (215, 145, 255), "ring"),      # 陷仙剑 (Zixiao Violet, +8 deg)
        (90, 17, 74, 67, "silver", (235, 248, 255), "lotus"),    # 绝仙剑 (Platinum Celestial, +17 deg)
    ]
    for hx_s, hy_s, tx_s, ty_s, s_ramp, g_col, g_style in swords_v4:
        dx_s, dy_s = tx_s - hx_s, ty_s - hy_s
        ln_s = max(1.0, math.hypot(dx_s, dy_s))
        ux_s, uy_s = dx_s / ln_s, dy_s / ln_s
        nx_s, ny_s = -uy_s, ux_s
        gx, gy = hx_s + ux_s * 7.5, hy_s + uy_s * 7.5
        c.draw_blade(gx, gy, tx_s, ty_s, 3.0, s_ramp, mat=MAT_WEAPON_JADE, glow_edge=g_col)
        # Hilt aligned cleanly with blade axis!
        c.draw_capsule(hx_s - ux_s * 2, hy_s - uy_s * 2, gx, gy, 1.3, 1.3, "obsidian", mat=MAT_GOLD, metallic=True)
        c.fill_shaded_ellipse(hx_s - ux_s * 3, hy_s - uy_s * 3, 2.1, 2.1, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
        # Crossguard perpendicular to blade axis!
        c.draw_capsule(gx - nx_s * 5.8, gy - ny_s * 5.8, gx + nx_s * 5.8, gy + ny_s * 5.8, 1.7, 1.7, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
        c.px(int(round(gx)), int(round(gy)), g_col, MAT_EMISSIVE)

    # 3. Cohesive Wind-Whipped Midnight-Indigo Back Hair sweeping gracefully OUTWARD behind shoulders!
    c.draw_drapery_poly(
        [(36, 30), (62, 30), (74, 58), (64, 64), (34, 64), (24, 58)],
        "dark_hair", (49, 32), fold_count=5.5, fold_depth=0.20, mat=MAT_CLOTH,
    )

    # 4. Imperious Flowing Biyou Palace Qing-Violet Daoist Sovereign Robes (青紫道袍 — V4 Drapery!)
    c.draw_drapery_poly([(32, 79), (66, 79), (80, 113), (20, 113)], "indigo", (49, 78), fold_count=6.5, fold_depth=0.25, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(31, 52), (11, 66), (15, 91), (38, 76)], "violet", (32, 54), fold_count=4.5, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(67, 52), (87, 66), (83, 91), (60, 76)], "indigo", (66, 54), fold_count=4.5, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(31, 52), (43, 47), (56, 47), (67, 53), (62, 81), (36, 81)], "indigo", (49, 50), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
    c.fill_shaded_polygon([(41, 46), (57, 46), (59, 53), (39, 53)], "violet", mat=MAT_CLOTH, outline=True)
    c.draw_bezier_ribbon((41, 48), (47, 58), (53, 68), (58, 79), 2.4, 2.0, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((57, 48), (52, 56), (48, 63), (45, 68), 2.2, 1.8, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_cloud_scroll(39, 64, 0.9, "gold", MAT_GOLD, flip_x=1)
    c.draw_cloud_scroll(59, 64, 0.9, "gold", MAT_GOLD, flip_x=-1)
    c.draw_capsule(34, 80, 64, 80, 2.5, 2.5, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(49, 80, 3.8, 3.0, "jade", mat=MAT_JADE, outline=True)
    c.draw_bezier_ribbon((46, 82), (41, 93), (36, 102), (34, 113), 2.8, 2.0, "pale_gold", mat=MAT_GOLD, folds=0.12)
    c.draw_bezier_ribbon((52, 82), (57, 94), (62, 103), (65, 113), 2.6, 1.9, "pale_gold", mat=MAT_GOLD, folds=0.12)

    # 5. Raised Foreground Left Hand in Razor-Sharp Daoist Sword-Finger Mudra (剑指, A=248)!
    c.draw_sword_mudra(22, 58, "skin_pale", facing=-1, scale=1.10, glow_col=(205, 138, 255))

    # 6. Right Hand Gripping Gleaming Emerald Qingping Sword (青萍剑) slashing diagonally in FOREGROUND!
    c.draw_blade(64, 78, 17, 108, 4.0, "jade", mat=MAT_WEAPON_JADE, glow_edge=(178, 255, 232))
    c.draw_capsule(58, 72, 70, 84, 2.0, 2.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_hand_grip(66, 75, "skin_pale", MAT_SKIN, angle=2.45, scale=1.02)

    # 7. V4 IMPERIOUS DAOIST SOVEREIGN HEAD + BIYOU LOTUS CROWN (截教道冠)!
    hx, hy = 49, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(158, 235, 255), facing=-1, scale=1.04, beard_style="sovereign", beard_ramp="dark_hair", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 9, 18, 11, "gold", gem_col=(198, 118, 255), style="daoist")

    brocade.tongtian(c)
    c.draw_sparkle_stars([(11, 12, 2), (26, 6, 2), (71, 6, 2), (85, 12, 2), (20, 47, 2), (18, 106, 2)], (220, 195, 255))
    c.apply_elemental_rim_light((192, 124, 255), rim_dir=(0.8, -0.32), strength=0.70, dual=True, rim_color_b=(132, 228, 255))
    c.apply_silhouette_outline(ink=(12, 8, 26), sel_out=True)
    return c


def draw_yuanshi() -> PixelCanvas:
    """V4 Upgraded: 玉清元始天尊 — Kunlun Yuqing Sovereign, white beard, Pangu Banner, Three-Treasure Jade Ruyi & Auspicious Bagua Halo."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Radiant Kunlun Yuqing lapis-celadon heaven + Golden Bagua Halo + Auspicious Clouds
    c.fill_sky_gradient(hex_rgb("#071428"), hex_rgb("#163958"), hex_rgb("#68582E"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(49, 40, 48, (255, 236, 152), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(49, 42, 42, 34, "pale_gold", mat=MAT_BG_DHARMA, spokes=8, alpha=165)
    c.draw_clouds(96, "white_robe", seed=0.6, count=4, mat=MAT_SKY, alpha=190)

    c.set_fg(True)

    # 2. Silky Snow-White Sage Back-Hair curving organically behind broad Kunlun robes
    c.draw_drapery_poly(
        [(37, 30), (61, 30), (69, 54), (64, 68), (34, 68), (29, 54)],
        "white_robe", (49, 32), fold_count=5.5, fold_depth=0.18, mat=MAT_CLOTH,
    )

    # 3. Majestic Kunlun Yuqing White-Gold Daoist Sovereign Robes (V4 Drapery + Unobstructed Taiji Clasp)
    c.draw_drapery_poly([(32, 79), (66, 79), (78, 113), (22, 113)], "white_robe", (49, 79), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    # Asymmetric sleeves: left raised steadying Pangu Banner, right gracefully cradling Jade Ruyi
    c.draw_drapery_poly([(33, 52), (14, 58), (14, 84), (36, 76)], "celadon", (32, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(65, 51), (84, 60), (80, 88), (60, 77)], "white_robe", (66, 53), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(33, 51), (43, 47), (56, 47), (66, 52), (61, 81), (37, 81)], "white_robe", (49, 50), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH, bias=0.06)
    # Imperial Yuqing gilded lapel & brocade cloud-scrolls
    c.fill_shaded_polygon([(41, 46), (57, 46), (59, 53), (39, 53)], "indigo", mat=MAT_CLOTH, outline=True)
    c.draw_bezier_ribbon((40, 49), (47, 59), (53, 68), (58, 79), 2.5, 2.0, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((58, 49), (51, 58), (46, 65), (43, 70), 2.3, 1.8, "pale_gold", mat=MAT_GOLD, metallic=True)
    c.draw_cloud_scroll(39, 63, 0.9, "gold", MAT_GOLD, flip_x=1)
    c.draw_cloud_scroll(59, 63, 0.9, "gold", MAT_GOLD, flip_x=-1)
    # Sacred central Taiji Chest Medallion & gilded jade girdle
    c.draw_taiji_medallion(49, 72, 6.0, "pale_gold", "indigo", "gold", MAT_GOLD, MAT_CRYSTAL, MAT_JADE, MAT_EYE_GLOW)
    c.draw_capsule(35, 81, 63, 81, 2.5, 2.5, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(49, 81, 3.8, 2.8, "jade", mat=MAT_JADE, outline=True)
    c.draw_bezier_ribbon((47, 83), (43, 95), (39, 104), (37, 113), 2.6, 1.8, "pale_gold", mat=MAT_GOLD, folds=0.10)
    c.draw_bezier_ribbon((52, 83), (56, 95), (60, 104), (62, 113), 2.6, 1.8, "pale_gold", mat=MAT_GOLD, folds=0.10)

    # 4. Towering Pangu Banner (盘古幡) unfurling majestically on FOREGROUND left (A=246)!
    c.draw_capsule(13, 112, 14, 7, 2.2, 2.2, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(14, 7, 3.4, 3.4, "pale_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    banner_pts = [(14, 10), (35, 16), (34, 54), (24, 73), (18, 60), (14, 65)]
    c.draw_drapery_poly(banner_pts, "indigo", (14, 14), fold_count=4.5, fold_depth=0.22, mat=MAT_CRYSTAL, trim_ramp="gold", trim_mat=MAT_WEAPON_GOLD)
    for ry in (21, 31, 41, 51):
        c.draw_capsule(18, ry, 29, ry + 2.5, 1.0, 1.0, "pale_gold", mat=MAT_EMISSIVE, outline=False)
    c.draw_hand_grip(16, 66, "skin", MAT_SKIN, angle=-1.55, scale=0.96)

    # 5. Luminous Three-Treasure Jade Ruyi Scepter (三宝玉如意) gleaming prominently on FOREGROUND right!
    c.draw_bezier_ribbon((73, 76), (84, 59), (89, 38), (80, 19), 2.8, 3.4, "jade", mat=MAT_WEAPON_JADE, folds=0.10, gold_edge=True)
    c.fill_shaded_ellipse(80, 17, 7.8, 5.6, "jade", mat=MAT_CRYSTAL, outline=True, light_bias=0.26)
    c.fill_shaded_ellipse(80, 17, 3.6, 2.6, "pale_gold", mat=MAT_EMISSIVE, outline=False)
    c.px(79, 16, (255, 255, 245), MAT_EMISSIVE)
    c.draw_hand_grip(74, 70, "skin", MAT_SKIN, angle=-0.8, scale=0.98)

    # 6. V4 SUPREME YUQING SAGE HEAD + FLOWING WHITE BEARD + YU-QING DAOIST CROWN!
    hx, hy = 49, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin", hair_ramp="white_robe",
        eye_color=(255, 236, 138), facing=1, scale=1.04, beard_style="sage_silver", beard_ramp="white_robe", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 10, 19, 12, "gold", gem_col=(96, 252, 218), style="daoist")

    c.draw_auspicious_cloud_bank(16, 108, scale=0.45, ramp_name="pale_gold", flip_x=1, alpha=215)
    c.draw_auspicious_cloud_bank(82, 108, scale=0.45, ramp_name="pale_gold", flip_x=-1, alpha=215)
    brocade.yuanshi(c)
    c.draw_sparkle_stars([(14, 6, 2), (80, 12, 3), (49, 9, 2), (86, 52, 1)], (255, 250, 195))
    c.apply_elemental_rim_light((128, 240, 255), rim_dir=(0.82, -0.35), strength=0.68, dual=True, rim_color_b=(255, 232, 128))
    c.apply_silhouette_outline(ink=(10, 14, 28), sel_out=True)
    return c


def draw_zhao_gongming() -> PixelCanvas:
    """V4 Upgraded: 黑虎玄坛赵公明 — Black-faced bearded Wealth Marshal, iron-gold whip & orbiting 24 Sea-Calming Pearls."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Stormy deep turquoise-indigo dragon vault + Luminous Orbiting Sea-Calming Pearls
    c.fill_sky_gradient(hex_rgb("#051220"), hex_rgb("#0D334D"), hex_rgb("#165864"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(49, 44, 48, (82, 224, 255), 0.54, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(98, "azure", seed=4.2, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)

    # 2. Orbiting Spiral Halo of 24 Luminous Sea-Calming Pearls (二十四颗流光定海神珠) ringing behind Marshal Zhao!
    for i in range(14):
        ang = -math.pi * 0.94 + i * (math.pi * 1.88 / 13.0)
        rad_x = 42 if i % 2 == 0 else 35
        rad_y = 36 if i % 2 == 0 else 30
        px = 49 + math.cos(ang) * rad_x
        py = 46 + math.sin(ang) * rad_y
        if py < 90:
            pr = 3.5 if i % 2 == 0 else 2.5
            c.draw_radial_glow(px, py, pr + 2.5, (95, 235, 255), 0.28, mat=MAT_BG_GLOW, rings=2)
            c.fill_shaded_ellipse(px, py, pr, pr, "azure", mat=MAT_CRYSTAL, outline=True, light_bias=0.25)
            c.px(int(px - 1), int(py - 1), (252, 255, 255), MAT_EMISSIVE)

    # 3. Sweeping Imperial-Crimson Marshal Battle Cloak & Black-Tiger Pelt Shoulder Drape
    c.draw_drapery_poly(
        [(29, 52), (10, 68), (3, 113), (93, 113), (86, 68), (69, 52)],
        "imperial_red", (49, 52), fold_count=7.0, fold_depth=0.25, mat=MAT_CLOTH, trim_ramp="gold",
    )

    # 4. Broad Powerful Obsidian-Gold Lamellar Battle Armor (玄坛黑金战甲) in 3/4 Stance!
    c.draw_drapery_poly([(32, 81), (66, 81), (74, 113), (24, 113)], "crimson", (49, 81), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(49 + side * 2, 82), (49 + side * 15, 81), (49 + side * 19, 112), (49 + side * 4, 112)],
            "obsidian", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, dither=0.08,
        )
        c.line(49 + side * 15, 82, 49 + side * 19, 111, RAMPS["gold"][3], MAT_GOLD)
    torso = [(28, 55), (42, 47), (56, 47), (70, 52), (63, 81), (35, 81)]
    c.fill_shaded_polygon(torso, "obsidian", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.02, dither=0.08)
    # Roaring Golden Tiger-Ingot Chest Mirror (黑虎玄坛护心镜) & Crimson Collar
    c.fill_shaded_polygon([(40, 46), (58, 46), (60, 54), (38, 54)], "crimson", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_ellipse(49, 65, 6.4, 5.8, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(49, 65, 3.2, 2.8, "azure", mat=MAT_CRYSTAL, outline=False, light_bias=0.26)
    c.draw_dragon_pauldron(29, 55, -1, "obsidian", "gold", MAT_GOLD, scale=1.10)
    c.draw_dragon_pauldron(69, 52, 1, "obsidian", "gold", MAT_GOLD, scale=1.10)
    c.draw_capsule(33, 81, 65, 81, 2.8, 2.8, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(49, 81, 4.4, 3.2, "azure", mat=MAT_CRYSTAL, outline=True)

    # 5. Right Armored Gauntlet Brandishing Heavy Segmented Iron-Gold Whip (铁鞭/缚龙鞭) in FOREGROUND!
    c.draw_capsule(68, 57, 78, 66, 4.6, 3.8, "obsidian", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(75, 82, 88, 9, 2.8, 2.1, "obsidian", mat=MAT_WEAPON_GOLD, metallic=True)
    for t in (0.14, 0.28, 0.42, 0.56, 0.70, 0.84):
        wx, wy = 75 + 13 * t, 82 - 73 * t
        c.fill_shaded_ellipse(wx, wy, 3.8, 1.5, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_hand_grip(78, 66, "skin_dark", MAT_SKIN, angle=-1.40, scale=1.08, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # 6. Left Gauntlet Thrust Forward Levitating Huge Blazing Sea-Calming Pearl (定海神珠)!
    c.draw_capsule(28, 60, 17, 65, 4.6, 3.8, "obsidian", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(17, 65, "skin_dark", MAT_SKIN, angle=0.2, scale=1.04, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)
    c.draw_radial_glow(16, 53, 15, (110, 240, 255), 0.56, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(16, 53, 8.2, 8.2, "azure", mat=MAT_CRYSTAL, outline=True, light_bias=0.28)
    c.draw_bezier_ribbon((9, 54), (14, 48), (19, 49), (23, 55), 1.3, 0.9, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.px(13, 50, (255, 255, 255), MAT_EMISSIVE)
    c.px(14, 50, (230, 255, 255), MAT_EMISSIVE)

    # 7. V4 BOLD DARK-SKINNED WEALTH MARSHAL HEAD (黑面浓须) + WINGED GOLD CROWN!
    hx, hy = 49, 36
    c.draw_drapery_poly([(hx - 11, hy - 8), (hx + 11, hy - 8), (hx + 15, hy + 15), (hx - 15, hy + 15)], "dark_hair", (hx, hy - 6), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="primeval_titan", skin_ramp="skin_dark", hair_ramp="dark_hair",
        eye_color=(255, 224, 68), facing=1, scale=1.05, beard_style="wild", beard_ramp="dark_hair", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 10, 20, 11, "gold", gem_col=(72, 232, 255), style="phoenix")

    brocade.zhao_gongming(c)
    c.draw_sparkle_stars([(16, 42, 2), (88, 9, 2), (12, 22, 1), (86, 40, 2)], (185, 248, 255))
    c.apply_elemental_rim_light((255, 215, 95), rim_dir=(0.82, -0.35), strength=0.70, dual=True, rim_color_b=(90, 228, 255))
    c.apply_silhouette_outline(ink=(10, 14, 24), sel_out=True)
    return c


def draw_nuwa() -> PixelCanvas:
    """V4 Flagship: 补天圣母女娲 — Graceful S-curve goddess silhouette, serene porcelain beauty, jade-gold serpent coils, fairy silks & Five-Color Sky-Mending Stones."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Starry mended-heaven cosmos + Five-Color Primordial Aurora Halo
    c.fill_sky_gradient(hex_rgb("#0A0920"), hex_rgb("#1B194C"), hex_rgb("#133E44"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 36, 48, (96, 242, 198), 0.50, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(48, 38, 39, 33, "jade", mat=MAT_BG_DHARMA, spokes=8, alpha=145)
    # Subtle starry sky dots
    for sx, sy in ((12, 14), (84, 16), (22, 46), (76, 44), (10, 68), (86, 66)):
        c.px(sx, sy, (215, 255, 242), MAT_BG_GLOW)

    c.set_fg(True)

    # 2. Floating Weightless Creation Fairy Ribbons (造化仙袂 / 披帛) arcing behind & around shoulders!
    c.draw_bezier_ribbon((6, 98), (3, 46), (22, 24), (37, 48), 3.8, 2.0, "silk_cyan", mat=MAT_SILK, folds=0.14, gold_edge=True)
    c.draw_bezier_ribbon((90, 98), (93, 46), (74, 24), (59, 48), 3.8, 2.0, "pale_gold", mat=MAT_SILK, folds=0.14, gold_edge=True)

    # 3. Lush Iridescent Emerald-Jade & Gold Scaled Serpent Tail (人首蛇身) coiling sensuously across lower third!
    # Rear rising tail loop on right flank
    c.draw_bezier_ribbon((58, 108), (85, 108), (92, 91), (78, 79), 8.2, 3.8, "emerald", mat=MAT_JADE, scales=True, dither=0.08)
    # Main sweeping foreground emerald-jade serpent body coiling from waist down-left and across bottom!
    c.draw_bezier_ribbon((49, 75), (17, 81), (13, 105), (58, 109), 11.5, 8.6, "jade", mat=MAT_JADE, scales=True, dither=0.08)
    # Gleaming Golden Ribbed Ventral Belly Scales (金鳞蛇腹) following the inner coil curve!
    c.draw_bezier_ribbon((45, 82), (28, 92), (37, 103), (62, 104), 3.3, 2.4, "pale_gold", mat=MAT_GOLD, outline=False, metallic=True, folds=0.18)

    # 4. Slender S-Curved Goddess Celestial Hanfu Bodice & Flowing Wide Sleeves (飘逸仙袂 — asymmetric regal pose!)
    # Cohesive cascading lustrous obsidian goddess hair draping gracefully behind shoulders & waist!
    c.draw_drapery_poly(
        [(36, 30), (60, 30), (68, 56), (70, 74), (26, 74), (28, 56)],
        "dark_hair", (48, 32), fold_count=6.0, fold_depth=0.20, mat=MAT_CLOTH,
    )
    bodice = [(36, 50), (60, 51), (55, 77), (41, 77)]
    c.draw_drapery_poly(bodice, "white_robe", (48, 50), fold_count=5.0, fold_depth=0.16, mat=MAT_CLOTH, bias=0.06)
    c.draw_bezier_ribbon((38, 50), (45, 60), (50, 68), (54, 75), 2.3, 1.9, "jade", mat=MAT_SILK, outline=False)
    c.draw_bezier_ribbon((58, 51), (51, 60), (46, 68), (42, 75), 2.3, 1.9, "gold", mat=MAT_GOLD, outline=False, metallic=True)
    # Asymmetric graceful wide Hanfu gauze sleeves (rounded draping silk bell, zero sharp box edges!)
    c.draw_drapery_poly([(37, 52), (20, 44), (15, 62), (20, 73), (34, 68)], "silk_cyan", (22, 46), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(59, 52), (73, 56), (76, 67), (70, 78), (58, 76), (56, 68)], "white_robe", (62, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="jade", trim_mat=MAT_JADE)
    c.draw_capsule(39, 76, 57, 76, 2.3, 2.3, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 76, 3.6, 2.8, "jade", mat=MAT_JADE, outline=True)

    # 5. Graceful Asymmetric Goddess Hands: Left hand lifted weaving the Five-Color Stones; Right hand cradling glowing Spirit Jade!
    c.fill_shaded_ellipse(21, 42, 2.7, 2.2, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_capsule(21, 42, 18, 36, 1.2, 0.7, "skin_pale", mat=MAT_SKIN, outline=False, dither=0.0)
    c.fill_shaded_ellipse(63, 66, 2.8, 2.2, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(63, 61, 10, (125, 255, 222), 0.50, mat=MAT_EMISSIVE, rings=3)
    c.fill_shaded_ellipse(63, 61, 4.0, 4.0, "jade", mat=MAT_CRYSTAL, outline=True, light_bias=0.30, dither=0.0)
    c.px(62, 60, (255, 255, 255), MAT_EMISSIVE)

    # Overarching celestial arc of 5 Faceted Radiant Sky-Mending Gems (赤/黄/青/蓝/紫) linked by star-mist!
    five_stones = [
        (14, 27, "crimson", (255, 130, 120)),
        (28, 14, "gold", (255, 240, 140)),
        (48, 8, "jade", (145, 255, 222)),
        (68, 14, "azure", (145, 225, 255)),
        (82, 27, "violet", (222, 165, 255)),
    ]
    for sx, sy, sramp, gcol in five_stones:
        c.draw_radial_glow(sx, sy, 9.5, gcol, 0.36, mat=MAT_EMISSIVE, rings=3)
        c.fill_shaded_polygon([(sx, sy - 6.8), (sx + 5.2, sy), (sx, sy + 6.8), (sx - 5.2, sy)], sramp, mat=MAT_CRYSTAL, outline=True, bias=0.18, dither=0.05)
        c.px(sx - 1, sy - 2, (255, 255, 255), MAT_EMISSIVE)
        c.px(sx, sy - 3, gcol, MAT_EMISSIVE)

    # 6. Serene V4 Goddess Face + Imperial Winged Golden Phoenix Tiara & Step-Shake Hairpins (凤冠步摇)!
    c.draw_v4_head(
        cx=48, cy=38, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(98, 252, 206), facing=-1, scale=1.02, forehead_mark="goddess_jade", eye_emissive=True,
    )
    c.draw_crown(48, 29, 18, 10, "gold", gem_col=(96, 255, 208), style="tiara")
    for side in (-1, 1):
        bx_t = 48 + side * 11
        c.line(bx_t, 30, bx_t + side * 2, 38, RAMPS["gold"][3], MAT_GOLD)
        c.px(bx_t + side * 2, 39, (118, 255, 212), MAT_JADE)

    brocade.nuwa(c)
    c.draw_sparkle_stars([(48, 6, 2), (14, 24, 2), (82, 24, 2), (28, 98, 1)], (188, 255, 232))
    c.apply_elemental_rim_light((98, 252, 198), rim_dir=(0.75, -0.35), strength=0.66, dual=True, rim_color_b=(192, 255, 228))
    c.apply_silhouette_outline(ink=(10, 14, 24), sel_out=True)
    return c


def draw_pangu() -> PixelCanvas:
    """V4 Flagship: 开天古神盘古 — Monumental sculpted primeval titan musculature, glowing Taigu stone-runes, Yin-Yang Chaos fissure & colossal Creation Axe."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=26..48): Splitting Heaven (Yang Gold upper-left) & Earth (Yin Chaos Abyss lower-right) + Primordial Spacetime Rift!
    c.fill_sky_gradient(hex_rgb("#351F0B"), hex_rgb("#160E30"), hex_rgb("#071326"), mat=MAT_SKY, mid_pos=0.52)
    c.draw_radial_glow(24, 22, 50, (255, 208, 92), 0.60, mat=MAT_BG_GLOW, rings=6)
    c.draw_radial_glow(74, 86, 48, (132, 82, 252), 0.52, mat=MAT_BG_GLOW, rings=6)
    # Jagged luminous Yin-Yang Primordial Sky-Splitting Fissure slashing behind Pangu!
    c.draw_jagged_crack([(6, 12), (24, 26), (38, 42), (56, 62), (76, 82), (92, 102)], 2.2, "pale_gold", glow_col=(255, 225, 130), mat=MAT_BG_DHARMA)
    c.draw_bagua_halo(45, 45, 42, 36, "pale_gold", mat=MAT_BG_DHARMA, spokes=8, alpha=135)

    c.set_fg(True)

    # 2. Cohesive Wild Wind-Whipped Primeval Titan Lion-Mane with jagged streaming lock silhouettes!
    mane = [
        (33, 21), (20, 23), (12, 31), (16, 35), (6, 44), (11, 49), (3, 60), (11, 69),
        (24, 60), (64, 58), (76, 64), (80, 48), (72, 30), (57, 21), (45, 16),
    ]
    c.draw_drapery_poly(mane, "dark_hair", (45, 26), fold_count=8.0, fold_depth=0.25, mat=MAT_FUR, bias=0.02)

    # 3. MONUMENTAL SCULPTED PRIMEVAL TITAN MUSCULATURE (Zero cardboard cylinders — layered anatomical planes!)
    torso_base = [(18, 54), (32, 45), (58, 45), (72, 54), (63, 90), (28, 90)]
    c.fill_shaded_polygon(torso_base, "titan_skin", mat=MAT_SKIN, outline=True, bias=-0.02, dither=0.06, grad_strength=0.34)
    c.fill_shaded_ellipse(22, 56, 9.2, 8.2, "titan_skin", mat=MAT_SKIN, outline=True, light_bias=0.10, dither=0.05)
    c.fill_shaded_ellipse(68, 55, 9.2, 8.2, "titan_skin", mat=MAT_SKIN, outline=True, light_bias=-0.04, dither=0.05)
    c.fill_shaded_polygon([(25, 54), (44, 55), (43, 69), (26, 67)], "titan_skin", mat=MAT_SKIN, outline=True, bias=0.12, dither=0.04)
    c.fill_shaded_polygon([(46, 55), (65, 54), (64, 67), (47, 69)], "titan_skin", mat=MAT_SKIN, outline=True, bias=-0.02, dither=0.04)
    for ab_y in (72, 79):
        c.fill_shaded_ellipse(39, ab_y, 5.2, 3.2, "titan_skin", mat=MAT_SKIN, outline=True, light_bias=0.08, dither=0.0)
        c.fill_shaded_ellipse(51, ab_y, 5.2, 3.2, "titan_skin", mat=MAT_SKIN, outline=True, light_bias=-0.02, dither=0.0)
    for rx, ry in ((22, 55), (34, 60), (56, 60), (45, 73)):
        c.px(rx, ry, (255, 245, 165), MAT_EYE_GLOW)
        c.px(rx - 1, ry + 1, (255, 198, 84), MAT_EYE_GLOW)
        c.px(rx + 1, ry + 1, (255, 198, 84), MAT_EYE_GLOW)
        c.px(rx, ry + 2, (215, 145, 54), MAT_EYE_GLOW)
        c.px(rx, ry + 3, (145, 86, 36), MAT_SKIN)

    c.draw_drapery_poly([(14, 52), (34, 44), (50, 50), (30, 62), (12, 64)], "earth", (28, 48), fold_count=5.0, fold_depth=0.22, mat=MAT_FUR, bias=-0.06)
    c.draw_drapery_poly([(26, 87), (64, 87), (74, 113), (18, 113)], "earth", (45, 87), fold_count=5.5, fold_depth=0.24, mat=MAT_CLOTH)
    c.draw_capsule(24, 89, 66, 89, 3.4, 3.4, "bronze", mat=MAT_BRONZE, metallic=True)
    c.fill_shaded_ellipse(45, 89, 5.4, 4.0, "chaos", mat=MAT_CRYSTAL, outline=True)
    c.px(45, 88, CHAOS_STAR_WHITE, MAT_EMISSIVE)

    # 4. POWERFUL TWO-HANDED DIAGONAL CLEAVE STANCE ON COLOSSAL CHAOS SKY-SPLITTING AXE (混沌开天巨斧)!
    # Left muscular arm bending dynamically across waist to grip axe shaft!
    c.draw_capsule(20, 58, 15, 74, 6.2, 5.2, "titan_skin", mat=MAT_SKIN, dither=0.05)
    c.draw_capsule(15, 74, 29, 82, 5.2, 4.4, "titan_skin", mat=MAT_SKIN, dither=0.05)
    # Right upper arm driving axe head upward!
    c.draw_capsule(69, 58, 72, 46, 6.2, 4.8, "titan_skin", mat=MAT_SKIN, dither=0.05)
    c.draw_capsule(7, 109, 73, 25, 3.1, 3.3, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_polygon([(59, 28), (45, 16), (55, 37)], "bronze", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    axe_upper = [(61, 25), (71, 10), (88, 3), (95, 18), (82, 28), (69, 30)]
    axe_lower = [(69, 28), (82, 27), (94, 38), (83, 55), (67, 46), (63, 35)]
    c.fill_shaded_polygon(axe_upper, "chaos_bell", mat=MAT_WEAPON_GOLD, outline=True, bias=0.10, metallic=True, dither=0.06)
    c.fill_shaded_polygon(axe_lower, "chaos_bell", mat=MAT_WEAPON_GOLD, outline=True, bias=-0.02, metallic=True, dither=0.06)
    c.draw_jagged_crack([(69, 25), (77, 18), (86, 14)], 0.9, "gold", mat=MAT_EMISSIVE)
    c.draw_jagged_crack([(71, 34), (80, 38), (86, 44)], 0.9, "gold", mat=MAT_EMISSIVE)
    c.draw_bezier_ribbon((88, 4), (95, 18), (94, 38), (82, 54), 2.4, 2.4, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((89, 4), (95, 18), (94, 38), (83, 54), 1.2, 1.2, "flame", mat=MAT_WEAPON_EDGE, outline=False)
    c.fill_shaded_ellipse(69, 30, 5.2, 5.2, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.px(69, 30, (255, 252, 215), MAT_EMISSIVE)
    c.draw_hand_grip(29, 82, "titan_skin", MAT_SKIN, angle=-0.85, scale=1.22)
    c.draw_hand_grip(71, 46, "titan_skin", MAT_SKIN, angle=-0.85, scale=1.20)

    # 5. V4 PRIMEVAL TITAN HEAD (Cohesive wild wind-swept hair crest, zero banana-spikes! Sun-Gold & Moon-Cyan Eyes!)
    hx, hy = 45, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="primeval_titan", skin_ramp="titan_skin", hair_ramp="dark_hair",
        eye_color=(255, 224, 62), eye_color_r=(112, 238, 255), facing=1, scale=1.06,
        beard_style="wild", beard_ramp="dark_hair", eye_emissive=True,
    )
    # Sculpted jagged wind-swept wild hair crown sweeping left
    c.fill_shaded_polygon(
        [(hx - 11, hy - 8), (hx - 14, hy - 14), (hx - 6, hy - 13), (hx - 4, hy - 18), (hx + 2, hy - 13), (hx + 7, hy - 16), (hx + 11, hy - 8)],
        "dark_hair", mat=MAT_CLOTH, outline=False, bias=0.06, dither=0.04,
    )

    brocade.pangu(c)
    c.draw_sparkle_stars([(87, 9, 3), (14, 16, 2), (84, 47, 2), (12, 92, 1)], (255, 242, 178))
    c.apply_elemental_rim_light((255, 212, 90), rim_dir=(-0.85, -0.35), strength=0.72, dual=True, rim_color_b=(192, 118, 255))
    c.apply_silhouette_outline(ink=(18, 10, 14), sel_out=True)
    return c


# ==============================================================================
# 8 ADDITIONAL PLAYABLE DEITIES (后羿 / 姜子牙 / 云霄 / 猪八戒 / 雷震子 / 沙悟净 / 石矶 / 白泽)
# ==============================================================================

def draw_hou_yi() -> PixelCanvas:
    """V4 Upgraded: 射日神将后羿 — Taut side-draw archery tension, feathered battle armor, blazing Golden Crow sun halo & Crimson-Gold Sun Bow."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Scorched Nine-Suns crimson-amber sky + Radiant Golden Crow Solar Halo
    c.fill_sky_gradient(hex_rgb("#240810"), hex_rgb("#7C2012"), hex_rgb("#CE681E"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(68, 26, 44, (255, 198, 68), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(40, 42, 36, 31, "flame", mat=MAT_BG_DHARMA, spokes=8, alpha=130)
    # Twin distant blazing solar orbs & stylized Golden Crow wing arc in sky
    for sx, sy, sr in ((16, 17, 5.5), (78, 16, 8.0)):
        c.fill_shaded_ellipse(sx, sy, sr, sr, "flame", mat=MAT_BG_GLOW, outline=False, light_bias=0.25)
    c.draw_bezier_ribbon((64, 14), (74, 8), (85, 11), (92, 22), 2.2, 0.8, "gold", mat=MAT_BG_DHARMA, outline=False, alpha=180)

    c.set_fg(True)

    # 2. Whipping Crimson Hunter Mantle & Feathered Quiver Slung Behind Left Shoulder!
    c.draw_drapery_poly([(35, 50), (12, 58), (3, 86), (2, 113), (38, 113), (44, 62)], "imperial_red", (34, 52), fold_count=6.0, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="gold")
    c.fill_shaded_polygon([(16, 33), (26, 29), (32, 57), (22, 60)], "earth", mat=MAT_CLOTH, outline=True)
    for ax, ay in ((17, 22), (21, 20), (25, 22)):
        c.draw_capsule(ax, ay, ax + 3, ay + 13, 1.1, 1.1, "flame", mat=MAT_EMISSIVE, outline=False)
        c.px(ax, ay, (255, 250, 195), MAT_EMISSIVE)

    # 3. Dynamic 3/4 Angled Archer Torso in Bronze-Gold Feathered Lamellar Armor (羽翎战甲)!
    c.draw_drapery_poly([(26, 80), (56, 78), (64, 113), (18, 113)], "obsidian", (41, 80), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(41 + side * 2, 81), (41 + side * 13, 80), (41 + side * 16, 112), (41 + side * 4, 112)],
            "bronze", mat=MAT_BRONZE, outline=True, lamellar=True, metallic=True, dither=0.08,
        )
    torso = [(25, 54), (37, 48), (49, 47), (59, 53), (54, 80), (30, 81)]
    c.fill_shaded_polygon(torso, "bronze", mat=MAT_BRONZE, outline=True, lamellar=True, metallic=True, bias=0.08, dither=0.08)
    # Feathered crimson-gold shoulder collar & sun-disc chest medallion
    c.fill_shaded_polygon([(34, 47), (51, 47), (54, 54), (32, 54)], "crimson", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_ellipse(43, 64, 5.2, 5.0, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(43, 64, 2.4, 2.4, "flame", mat=MAT_EMISSIVE, outline=False)
    c.draw_dragon_pauldron(26, 54, -1, "gold", "crimson", MAT_GOLD, scale=1.02)
    c.draw_dragon_pauldron(58, 53, 1, "gold", "flame", MAT_GOLD, scale=0.98)
    c.draw_capsule(28, 80, 56, 79, 2.5, 2.5, "gold", mat=MAT_GOLD, metallic=True)

    # 4. COLOSSAL SUN-SHOOTING CRIMSON-GOLD BOW (落日赤金彤弓) AT FULL DRAW IN FOREGROUND (A=248)!
    # Bow arm braced straight forward gripping bow riser
    c.draw_capsule(55, 57, 79, 54, 4.0, 3.2, "bronze", mat=MAT_BRONZE, metallic=True)
    # Sweeping recurve golden-vermilion bow limbs spanning top-to-bottom right!
    c.draw_bezier_ribbon((57, 10), (88, 30), (89, 76), (57, 103), 3.6, 3.6, "gold", mat=MAT_WEAPON_GOLD, folds=0.05, metallic=True)
    c.draw_bezier_ribbon((61, 14), (86, 32), (87, 74), (61, 99), 1.6, 1.6, "crimson", mat=MAT_WEAPON_FIRE, outline=False)
    # Taut luminous solar bowstring pulled back to cheek/chest!
    c.line(58, 12, 41, 58, (255, 248, 175), MAT_EMISSIVE)
    c.line(41, 58, 58, 101, (255, 248, 175), MAT_EMISSIVE)
    # Blazing Solar Arrow shaft & razor phoenix-flame arrowhead aiming fiercely right!
    c.draw_capsule(41, 58, 86, 48, 1.7, 1.7, "flame", mat=MAT_WEAPON_FIRE)
    c.draw_blade(77, 50, 95, 45, 4.6, "flame", mat=MAT_WEAPON_FIRE, glow_edge=(255, 252, 185))
    c.draw_radial_glow(88, 47, 11, (255, 215, 78), 0.50, mat=MAT_EMISSIVE, rings=3)
    # Rear drawing arm pulling string back cleanly
    c.draw_capsule(27, 58, 40, 59, 4.2, 3.2, "bronze", mat=MAT_BRONZE, metallic=True)
    c.draw_hand_grip(41, 58, "skin", MAT_SKIN, angle=0.1, scale=0.96)
    c.draw_hand_grip(80, 54, "skin", MAT_SKIN, angle=-1.5, scale=0.96, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # 5. V4 FIERCE HEROIC ARCHER HEAD + CRIMSON EAGLE-FEATHER WAR BAND!
    hx, hy = 41, 36
    c.draw_drapery_poly([(hx - 11, hy - 8), (hx + 9, hy - 8), (hx + 10, hy + 12), (hx - 15, hy + 15)], "dark_hair", (hx, hy - 6), fold_count=4.5, fold_depth=0.16, mat=MAT_CLOTH)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="noble_general", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(255, 206, 52), facing=1, scale=1.03, eye_emissive=True,
    )
    c.draw_capsule(hx - 10, hy - 7.5, hx + 10, hy - 7.5, 2.0, 2.0, "crimson", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(hx + 2, hy - 7.5, 2.8, 2.4, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(hx + 2, hy - 7, (255, 245, 145), MAT_EYE_GLOW)
    # Sweeping eagle-plume feather flying backward off headband!
    c.draw_bezier_ribbon((hx - 9, hy - 8), (18, 20), (8, 16), (3, 25), 2.8, 0.9, "flame", mat=MAT_WEAPON_GOLD, folds=0.08)

    brocade.hou_yi(c)
    c.draw_sparkle_stars([(91, 45, 3), (78, 16, 2), (57, 11, 2)], (255, 238, 130))
    c.apply_elemental_rim_light((255, 162, 52), rim_dir=(0.85, -0.32), strength=0.72, dual=True, rim_color_b=(255, 110, 40))
    c.apply_silhouette_outline(ink=(22, 8, 12), sel_out=True)
    return c


def draw_jiang_ziya() -> PixelCanvas:
    """V4 Upgraded: 封神丞相姜子牙 — Crane-haired wise prime minister, Golden Investiture Scroll, God-Beating Whip & Apricot-Yellow Banner."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Kunlun serene cerulean-gold heaven + Apricot-Yellow Banner corner unfurling behind right!
    c.fill_sky_gradient(hex_rgb("#091724"), hex_rgb("#16394A"), hex_rgb("#3C5D55"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(50, 40, 46, (255, 224, 122), 0.52, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(98, "white_robe", seed=3.1, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)

    # 2. Central Apricot-Yellow Banner (中央戊己杏黄旗) golden corner billowing heroically behind upper-right!
    c.draw_drapery_poly([(62, 6), (94, 3), (94, 36), (66, 44)], "antique_gold", (64, 10), fold_count=4.5, fold_depth=0.22, mat=MAT_BG_DHARMA, trim_ramp="gold")
    c.draw_cloud_scroll(80, 18, 1.0, "pale_gold", MAT_EMISSIVE, flip_x=1)

    # 3. Crane-White Hair + Deep Cerulean-Gold Chancellor Daoist Robes (V4 Drapery)
    c.draw_drapery_poly([(38, 30), (62, 30), (68, 56), (32, 56)], "white_robe", (50, 32), fold_count=5.0, fold_depth=0.16, mat=MAT_CLOTH)
    c.draw_drapery_poly([(33, 80), (67, 80), (79, 113), (22, 113)], "azure", (50, 80), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(34, 52), (17, 62), (20, 86), (39, 77)], "azure", (34, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(66, 52), (83, 62), (80, 86), (61, 77)], "indigo", (66, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(34, 52), (44, 47), (57, 47), (66, 52), (62, 81), (38, 81)], "azure", (50, 50), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.fill_shaded_polygon([(42, 46), (58, 46), (60, 53), (40, 53)], "pale_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_bezier_ribbon((42, 49), (48, 59), (54, 69), (59, 80), 2.4, 1.9, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((58, 49), (52, 58), (47, 65), (44, 70), 2.2, 1.8, "pale_gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(36, 81, 64, 81, 2.5, 2.5, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(50, 81, 3.8, 2.8, "jade", mat=MAT_JADE, outline=True)

    # 4. Left Hand Raising Unfurled Golden Investiture Scroll (封神榜) in FOREGROUND left (A=246)!
    c.draw_radial_glow(19, 46, 18, (255, 228, 115), 0.36, mat=MAT_EMISSIVE, rings=3)
    c.draw_drapery_poly([(5, 22), (33, 17), (35, 70), (7, 75)], "pale_gold", (19, 20), fold_count=4.0, fold_depth=0.14, mat=MAT_CRYSTAL, trim_ramp="gold", trim_mat=MAT_WEAPON_GOLD)
    c.draw_capsule(4, 22, 34, 17, 2.3, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(6, 75, 36, 70, 2.3, 2.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for ry in (31, 40, 49, 58):
        c.draw_capsule(11, ry, 28, ry - 2.5, 1.0, 1.0, "crimson", mat=MAT_EMISSIVE, outline=False)
    c.draw_hand_grip(22, 74, "skin", MAT_SKIN, angle=-0.2, scale=0.96)

    # 5. Right Hand Brandishing Segmented Four-Sided God-Beating Whip (打神鞭) in FOREGROUND right!
    c.draw_capsule(73, 84, 88, 12, 2.6, 2.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for t in (0.18, 0.36, 0.54, 0.72, 0.88):
        wx, wy = 73 + 15 * t, 84 - 72 * t
        c.fill_shaded_ellipse(wx, wy, 3.6, 1.5, "pale_gold", mat=MAT_EMISSIVE, outline=True)
    c.draw_hand_grip(76, 63, "skin", MAT_SKIN, angle=-1.35, scale=0.98)

    # 6. V4 CRANE-HAIRED ROSY-CHEEKED PRIME MINISTER HEAD + DAOIST CHANCELLOR CROWN!
    hx, hy = 50, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin", hair_ramp="white_robe",
        eye_color=(255, 236, 142), facing=-1, scale=1.04, beard_style="sage_silver", beard_ramp="white_robe", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 10, 18, 11, "gold", gem_col=(90, 245, 215), style="daoist")

    c.draw_sparkle_stars([(19, 23, 2), (88, 12, 2), (33, 52, 1), (86, 30, 1)], (255, 242, 165))
    c.apply_elemental_rim_light((120, 248, 210), rim_dir=(-0.78, -0.32), strength=0.68, dual=True, rim_color_b=(255, 228, 125))
    c.apply_silhouette_outline(ink=(10, 18, 28), sel_out=True)
    return c


def draw_yunxiao() -> PixelCanvas:
    """V4 Upgraded: 云霄仙子 — Graceful Jiejiao Water Fairy, flowing turquoise silks, luminous Hunyuan Golden Dipper & Nine-Bends Ripples."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Serene Nine-Bends Yellow River turquoise-azure mist + Spiral Water Halo
    c.fill_sky_gradient(hex_rgb("#071326"), hex_rgb("#133658"), hex_rgb("#1F6270"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 42, 46, (105, 232, 255), 0.52, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(48, 44, 39, 32, "silk_cyan", mat=MAT_BG_DHARMA, spokes=8, alpha=145)
    # Nine-Bends flowing water-wave arcs across lower backdrop
    c.draw_bezier_ribbon((4, 96), (26, 86), (68, 104), (92, 90), 2.4, 2.0, "azure", mat=MAT_BG_DHARMA, outline=False, alpha=155)

    c.set_fg(True)

    # 2. Weightless Floating Water-Jade Fairy Silk Ribbons (水碧仙袂飘带) arcing behind & around!
    c.draw_bezier_ribbon((4, 94), (5, 42), (28, 22), (42, 49), 3.8, 2.0, "silk_cyan", mat=MAT_SILK, folds=0.14, gold_edge=True)
    c.draw_bezier_ribbon((92, 94), (91, 42), (68, 22), (54, 49), 3.8, 2.0, "white_robe", mat=MAT_SILK, folds=0.14, gold_edge=True)

    # 3. Flowing Obsidian Fairy Hair + Graceful S-Curve Turquoise-White Celestial Hanfu (V4 Drapery)
    c.draw_drapery_poly([(37, 30), (59, 30), (67, 58), (64, 78), (32, 78), (29, 58)], "dark_hair", (48, 32), fold_count=5.5, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_drapery_poly([(36, 77), (60, 77), (73, 113), (23, 113)], "azure", (48, 77), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(37, 51), (59, 51), (55, 78), (41, 78)], "white_robe", (48, 51), fold_count=5.0, fold_depth=0.16, mat=MAT_CLOTH, bias=0.06)
    c.draw_bezier_ribbon((39, 51), (45, 61), (50, 69), (54, 76), 2.3, 1.9, "silk_cyan", mat=MAT_SILK, outline=False)
    c.draw_bezier_ribbon((57, 51), (51, 61), (46, 69), (42, 76), 2.3, 1.9, "gold", mat=MAT_GOLD, outline=False, metallic=True)
    # Wide draped bell sleeves (left raised beneath Dipper, right poised delicately)
    c.draw_drapery_poly([(38, 52), (20, 56), (17, 74), (36, 73)], "silk_cyan", (24, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(58, 52), (74, 58), (72, 82), (56, 76)], "white_robe", (64, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="azure")
    c.draw_capsule(39, 77, 57, 77, 2.2, 2.2, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 77, 3.4, 2.6, "azure", mat=MAT_CRYSTAL, outline=True)

    # 4. Luminous Hunyuan Golden Dipper (混元金斗) hovering over graceful pale left palm in FOREGROUND!
    c.fill_shaded_ellipse(20, 61, 3.0, 2.2, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(19.5, 42, 16, (255, 224, 118), 0.45, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_polygon([(8, 36), (31, 36), (27, 54), (12, 54)], "gold", mat=MAT_WEAPON_GOLD, outline=True, bias=0.18, metallic=True)
    c.draw_taotie_band(13, 41, 13, 7, "antique_gold", MAT_WEAPON_GOLD)
    c.fill_shaded_ellipse(19.5, 36, 11.6, 3.6, "pale_gold", mat=MAT_EMISSIVE, outline=True)
    c.draw_bagua_halo(19.5, 22, 10.5, 6.0, "thunder", mat=MAT_CRYSTAL, spokes=6)

    # 5. Crossed Golden Dragon Scissors (金蛟剪) gleaming gracefully on FOREGROUND right!
    c.draw_blade(66, 72, 86, 20, 3.3, "gold", mat=MAT_WEAPON_GOLD, glow_edge=(255, 245, 165))
    c.draw_blade(81, 72, 66, 20, 3.3, "gold", mat=MAT_WEAPON_GOLD, glow_edge=(255, 245, 165))
    c.fill_shaded_ellipse(74, 48, 3.2, 3.2, "pale_gold", mat=MAT_EMISSIVE, outline=True)

    # 6. V4 SERENE JIEJIAO FAIRY GODDESS HEAD + AQUA-PEARL CELESTIAL TIARA!
    hx, hy = 48, 37
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(115, 242, 255), facing=1, scale=1.02, forehead_mark="goddess_jade", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 9, 17, 10, "gold", gem_col=(90, 228, 255), style="tiara")
    for side in (-1, 1):
        c.line(hx + side * 10, hy - 7, hx + side * 12, hy + 2, RAMPS["gold"][3], MAT_GOLD)
        c.px(hx + side * 12, hy + 3, (125, 245, 255), MAT_CRYSTAL)

    c.draw_sparkle_stars([(20, 22, 2), (76, 17, 2), (10, 48, 1), (86, 54, 1)], (188, 250, 255))
    c.apply_elemental_rim_light((110, 232, 255), rim_dir=(-0.78, -0.35), strength=0.68, dual=True, rim_color_b=(255, 228, 130))
    c.apply_silhouette_outline(ink=(10, 16, 30), sel_out=True)
    return c


def draw_zhu_bajie() -> PixelCanvas:
    """V4 Upgraded: 天蓬元帅猪八戒 — Charismatic burly Marshal Tianpeng, black-gold armor, crimson tasseled cloak & shouldered Nine-Toothed Rake."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Warm dusk amber-crimson sky + Auspicious Earth-Gold Cloud Banks
    c.fill_sky_gradient(hex_rgb("#1C0E14"), hex_rgb("#522A1B"), hex_rgb("#96602A"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(47, 46, 46, (255, 198, 98), 0.48, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(98, "earth", seed=5.5, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)

    # 2. Billowing Crimson Red-Tasseled Marshal Cloak (红缨披风) flaring behind burly silhouette!
    c.draw_drapery_poly(
        [(26, 52), (8, 68), (2, 113), (94, 113), (88, 70), (68, 52)],
        "imperial_red", (48, 52), fold_count=6.5, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="gold",
    )

    # 3. Burly Powerful Black-Gold Lamellar Battle Armor (黑金战甲) with Bold Belly Guard!
    c.draw_drapery_poly([(28, 82), (68, 82), (76, 113), (20, 113)], "obsidian", (48, 82), fold_count=5.0, fold_depth=0.22, mat=MAT_CLOTH)
    torso = [(24, 56), (40, 48), (56, 48), (72, 54), (66, 84), (30, 84)]
    c.fill_shaded_polygon(torso, "obsidian", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.04, dither=0.08)
    # Rounded gilded belly-plate + bold crimson silk marshal sash
    c.fill_shaded_ellipse(48, 69, 13.5, 9.5, "bronze", mat=MAT_BRONZE, outline=True, metallic=True)
    c.fill_shaded_ellipse(48, 68, 5.2, 4.6, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_dragon_pauldron(25, 56, -1, "obsidian", "gold", MAT_GOLD, scale=1.10)
    c.draw_dragon_pauldron(71, 54, 1, "obsidian", "gold", MAT_GOLD, scale=1.10)
    c.draw_capsule(28, 83, 68, 83, 3.2, 3.2, "crimson", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(48, 83, 5.0, 3.6, "gold", mat=MAT_GOLD, outline=True, metallic=True)

    # 4. COLOSSAL NINE-TOOTHED RAKE (硕大九齿钉耙) shouldered brazenly across right shoulder in FOREGROUND (A=246)!
    c.draw_capsule(12, 108, 75, 25, 3.2, 3.2, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    # Ornate gilded crossbar & gleaming curved silver-gold prongs!
    c.draw_capsule(61, 13, 89, 37, 3.6, 3.6, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for i in range(6):
        t = i / 5.0
        tx, ty = 61 + 28 * t, 13 + 24 * t
        c.draw_bezier_ribbon((tx, ty), (tx + 5, ty - 4), (tx + 8, ty - 8), (tx + 6, ty - 12), 1.8, 0.7, "silver", mat=MAT_WEAPON_SILVER, metallic=True)
    # Crimson marshal tassel fluttering beneath rake head
    c.draw_bezier_ribbon((73, 28), (82, 36), (86, 46), (81, 56), 3.0, 0.9, "crimson", mat=MAT_FG_CLOTH, folds=0.12)

    # Muscular armored arms & chunky expressive fists gripping the rake shaft cleanly!
    c.draw_capsule(25, 62, 34, 79, 5.8, 4.6, "obsidian", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(35, 79, "pig_skin", MAT_SKIN, angle=-0.85, scale=1.16)
    c.draw_capsule(71, 60, 62, 49, 5.8, 4.6, "obsidian", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(61, 48, "pig_skin", MAT_SKIN, angle=-0.85, scale=1.16)

    # 5. V4 BESPOKE SCULPTED BOAR-MARSHAL HEAD (威武滑稽兼备 — clean cel-shading, floppy ears, ivory tusks, cocky golden eyes!)
    cx, cy = 46, 37
    # Sculpted large expressive drooping ears with warm inner fold shadow
    c.fill_shaded_polygon([(cx - 10, cy - 6), (cx - 26, cy - 2), (cx - 28, cy + 11), (cx - 20, cy + 16), (cx - 10, cy + 7)], "pig_skin", mat=MAT_SKIN, outline=True, bias=0.06, dither=0.04)
    c.fill_shaded_polygon([(cx + 10, cy - 6), (cx + 25, cy - 1), (cx + 26, cy + 10), (cx + 18, cy + 15), (cx + 10, cy + 7)], "pig_skin", mat=MAT_SKIN, outline=True, bias=-0.10, dither=0.04)
    # Main noble-jolly boar cranium & plump cel-shaded cheeks
    c.fill_shaded_ellipse(cx, cy, 12.6, 11.4, "pig_skin", mat=MAT_SKIN, outline=True, dither=0.0, light_bias=0.04)
    # Sculpted rounded snout with bright top highlight & crisp shadowed nostrils
    c.fill_shaded_ellipse(cx + 1, cy + 4.5, 6.4, 4.3, "pig_skin", mat=MAT_SKIN, outline=True, light_bias=0.18, dither=0.0)
    c.px(cx - 1, cy + 4, (58, 18, 26), MAT_SKIN)
    c.px(cx - 1, cy + 5, (86, 28, 38), MAT_SKIN)
    c.px(cx + 3, cy + 4, (58, 18, 26), MAT_SKIN)
    c.px(cx + 3, cy + 5, (86, 28, 38), MAT_SKIN)
    # Cocky grinning mouth + sharp upturned ivory tusks!
    c.line(cx - 5, cy + 9, cx + 6, cy + 8, (76, 22, 30), MAT_SKIN)
    c.fill_shaded_polygon([(cx - 8, cy + 9), (cx - 7, cy + 1), (cx - 4, cy + 9)], "white_robe", mat=MAT_GOLD, outline=True, dither=0.0)
    c.fill_shaded_polygon([(cx + 9, cy + 9), (cx + 8, cy + 1), (cx + 5, cy + 9)], "white_robe", mat=MAT_GOLD, outline=True, dither=0.0)
    # Expressive V4 fierce-mischievous golden eyes with crisp brows, bright sclera & catchlights!
    for side in (-1, 1):
        ex = cx + 1 + side * 5
        ey = cy - 2
        c.line(ex - 2, ey - 3, ex + 2, ey - 2 - side, (34, 12, 18), MAT_SKIN)  # jaunty brow
        c.px(ex - 1, ey - 1, (26, 10, 16), MAT_SKIN)
        c.px(ex, ey - 1, (26, 10, 16), MAT_SKIN)
        c.px(ex + 1, ey - 1, (26, 10, 16), MAT_SKIN)
        c.px(ex - side * 2, ey, (250, 252, 255), MAT_SKIN)
        c.px(ex - 1, ey, (255, 255, 250), MAT_EYE_GLOW)
        c.px(ex, ey, (255, 224, 68), MAT_EYE_GLOW)
        c.px(ex + 1, ey, (218, 138, 22), MAT_EYE_GLOW)
        c.px(ex - 1, ey + 1, (255, 240, 138), MAT_EYE_GLOW)
        c.px(ex, ey + 1, (255, 214, 58), MAT_EYE_GLOW)
    # Black-Gold Marshal Tianpeng War-Cap with fluttering Crimson Plume!
    c.fill_shaded_polygon([(cx - 12, cy - 7), (cx - 9, cy - 16), (cx + 9, cy - 16), (cx + 12, cy - 7)], "obsidian", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_capsule(cx - 12, cy - 7, cx + 12, cy - 7, 1.8, 1.8, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(cx + 1, cy - 12, 2.8, 2.4, "crimson", mat=MAT_EMISSIVE, outline=True)
    c.draw_bezier_ribbon((cx, cy - 16), (cx - 10, cy - 24), (cx - 22, cy - 20), (cx - 27, cy - 11), 2.4, 0.8, "crimson", mat=MAT_CLOTH)

    c.draw_sparkle_stars([(84, 14, 2), (72, 24, 1), (16, 94, 1)], (255, 232, 145))
    c.apply_elemental_rim_light((255, 206, 92), rim_dir=(0.82, -0.35), strength=0.68, dual=True, rim_color_b=(255, 132, 62))
    c.apply_silhouette_outline(ink=(20, 10, 14), sel_out=True)
    return c


def draw_leizhenzi() -> PixelCanvas:
    """V4 Upgraded: 风雷神将雷震子 — Cyan-faced crimson-haired thunder god, sweeping layered blue feathered wings, Golden Thunder Staff & crackling arcs."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Electrifying storm-indigo thundercloud heaven + Crackling Lightning Bolts
    c.fill_sky_gradient(hex_rgb("#050A1E"), hex_rgb("#132350"), hex_rgb("#1D4E7A"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 42, 48, (96, 208, 255), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_jagged_crack([(10, 4), (22, 18), (14, 34), (24, 52)], 1.3, "thunder", glow_col=(115, 224, 255), mat=MAT_BG_DHARMA)
    c.draw_jagged_crack([(86, 4), (74, 20), (84, 36), (72, 54)], 1.3, "thunder", glow_col=(115, 224, 255), mat=MAT_BG_DHARMA)

    c.set_fg(True)

    # 2. MASSIVE WIDE-SPREAD LAYERED WIND-THUNDER FEATHERED WINGS (风雷双翼大张)!
    # Outer dramatic primary feather tier (indigo -> azure -> luminous thunder tips)
    for side in (-1, 1):
        base_x = 48 + side * 10
        wing_outer = [(base_x, 54), (48 + side * 45, 10), (48 + side * 46, 36), (48 + side * 37, 56), (48 + side * 24, 68), (base_x, 68)]
        c.draw_drapery_poly(wing_outer, "indigo", (base_x, 56), fold_count=6.5, fold_depth=0.26, mat=MAT_CRYSTAL, trim_ramp="thunder", trim_mat=MAT_EMISSIVE)
        # Inner bright electric-azure secondary plumage feathers!
        for fi, (fx, fy) in enumerate(((43, 18), (44, 31), (40, 45), (32, 58))):
            c.draw_bezier_ribbon(
                (base_x, 56 + fi * 2),
                (48 + side * (fx * 0.6), fy + 8),
                (48 + side * (fx * 0.85), fy + 2),
                (48 + side * fx, fy),
                2.6, 0.9, "azure" if fi % 2 == 0 else "thunder", mat=MAT_CRYSTAL, outline=False,
            )

    # 3. Dynamic Forward-Leaning Aerial Warrior Torso (Bronze-Gold & Indigo Battle Armor)
    c.draw_drapery_poly([(33, 79), (63, 77), (72, 113), (26, 113)], "indigo", (48, 78), fold_count=5.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_bezier_ribbon((36, 79), (20, 86), (12, 96), (6, 108), 3.6, 1.8, "crimson", mat=MAT_CLOTH, folds=0.14)
    torso = [(31, 55), (43, 48), (54, 47), (65, 51), (59, 78), (35, 79)]
    c.fill_shaded_polygon(torso, "bronze", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.06, dither=0.08)
    c.fill_shaded_ellipse(48, 64, 5.4, 5.0, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(48, 64, 2.8, 2.6, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.draw_dragon_pauldron(32, 55, -1, "gold", "thunder", MAT_GOLD, scale=1.02)
    c.draw_dragon_pauldron(64, 51, 1, "gold", "thunder", MAT_GOLD, scale=1.02)
    c.draw_capsule(34, 79, 61, 78, 2.5, 2.5, "crimson", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(48, 78.5, 3.8, 2.8, "gold", mat=MAT_GOLD, outline=True, metallic=True)

    # 4. GOLDEN THUNDER CUDGEL (黄金雷棍) + CRACKLING ELECTRIC ARCS IN FOREGROUND (A=248)!
    c.draw_capsule(11, 102, 84, 34, 2.9, 2.9, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for t in (0.18, 0.82):
        sx, sy = 11 + 73 * t, 102 - 68 * t
        c.fill_shaded_ellipse(sx, sy, 4.2, 3.6, "pale_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_radial_glow(84, 34, 15, (118, 232, 255), 0.56, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(84, 34, 5.8, 5.8, "thunder", mat=MAT_EMISSIVE, outline=True)
    c.px(84, 34, (255, 255, 255), MAT_EMISSIVE)
    c.draw_jagged_crack([(84, 34), (72, 46), (62, 40), (48, 58), (32, 74)], 1.2, "thunder", glow_col=(115, 230, 255), mat=MAT_EMISSIVE)
    # Gripping cyan-skinned warrior hands on staff
    c.draw_capsule(31, 60, 27, 82, 4.2, 3.4, "azure", mat=MAT_SKIN, dither=0.04)
    c.draw_hand_grip(29, 84, "azure", MAT_SKIN, angle=-0.75, scale=1.02)
    c.draw_capsule(64, 56, 68, 52, 4.2, 3.4, "azure", mat=MAT_SKIN, dither=0.04)
    c.draw_hand_grip(66, 51, "azure", MAT_SKIN, angle=-0.75, scale=1.02)

    # 5. V4 FIERCE CYAN-FACED CRIMSON-HAIRED THUNDER GOD HEAD (青面红发 — sculpted sweeping flame-hair locks!)
    hx, hy = 48, 36
    # Sweeping back crimson wild hair flowing organically behind shoulders
    c.draw_drapery_poly([(hx - 12, hy - 8), (hx + 12, hy - 8), (hx + 16, hy + 13), (hx - 16, hy + 13)], "crimson", (hx, hy - 6), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
    # Tapered blazing red hair spikes sweeping dynamically upward/backward!
    c.draw_hair_lock((hx - 2, hy - 9), (hx - 9, hy - 18), (hx - 16, hy - 20), (hx - 21, hy - 14), 3.6, 0.9, "crimson", MAT_CLOTH)
    c.draw_hair_lock((hx, hy - 10), (hx - 1, hy - 19), (hx + 4, hy - 24), (hx + 10, hy - 22), 3.8, 0.9, "vermilion", MAT_CLOTH)
    c.draw_hair_lock((hx + 5, hy - 9), (hx + 12, hy - 17), (hx + 18, hy - 18), (hx + 22, hy - 11), 3.2, 0.9, "crimson", MAT_CLOTH)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="youth_hero", skin_ramp="azure", hair_ramp="crimson",
        eye_color=(255, 244, 62), facing=1, scale=1.04, eye_emissive=True,
    )
    # Curved golden thunder-circlet hugging brow naturally
    c.draw_bezier_ribbon((hx - 9, hy - 6), (hx - 3, hy - 9), (hx + 4, hy - 9), (hx + 9, hy - 6), 1.5, 1.5, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(hx + 2, hy - 8.5, 2.4, 2.0, "thunder", mat=MAT_EYE_GLOW, outline=True)

    c.draw_sparkle_stars([(8, 16, 2), (88, 16, 2), (84, 34, 3), (18, 72, 1)], (175, 242, 255))
    c.apply_elemental_rim_light((105, 232, 255), rim_dir=(0.82, -0.35), strength=0.74, dual=True, rim_color_b=(185, 245, 255))
    c.apply_silhouette_outline(ink=(10, 12, 28), sel_out=True)
    return c


def draw_sha_wujing() -> PixelCanvas:
    """V4 Upgraded: 卷帘大将沙悟净 — Steadfast Curtain-Lifting General, violet-gold Zen robe, 9 luminous skull prayer beads & Crescent Staff."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Misty Liusha River twilight jade-amber sky + Rolling River Mist
    c.fill_sky_gradient(hex_rgb("#081720"), hex_rgb("#16404C"), hex_rgb("#685636"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(47, 46, 46, (94, 232, 200), 0.48, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(98, "jade", seed=6.3, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)

    # 2. Broad Steadfast Violet-Gold Buddhist-Martial Zen Robe (紫金禅袍) + Bronze Shoulder Guards!
    c.draw_drapery_poly([(30, 80), (66, 80), (76, 113), (20, 113)], "violet", (48, 80), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(29, 53), (13, 66), (17, 90), (36, 78)], "violet", (30, 55), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(67, 53), (82, 62), (79, 85), (60, 78)], "indigo", (66, 55), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    torso = [(29, 53), (42, 47), (56, 47), (68, 53), (62, 82), (34, 82)]
    c.draw_drapery_poly(torso, "violet", (48, 50), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH, trim_ramp="gold")
    # Diagonal saffron-gold monastic kasaya sash across violet robe
    c.draw_bezier_ribbon((30, 52), (42, 64), (54, 72), (63, 81), 3.6, 3.0, "gold", mat=MAT_GOLD, folds=0.12, metallic=True)
    c.draw_dragon_pauldron(29, 53, -1, "bronze", "gold", MAT_BRONZE, scale=1.02)
    c.draw_dragon_pauldron(67, 53, 1, "bronze", "gold", MAT_BRONZE, scale=1.02)
    c.draw_capsule(32, 82, 64, 82, 2.8, 2.8, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 82, 4.0, 3.0, "jade", mat=MAT_JADE, outline=True)

    # 3. ICONIC NINE LUMINOUS SKULL PRAYER BEADS (九颗发光骷髅佛珠) Draped Across Chest!
    for i in range(9):
        ang = math.pi * 0.08 + i * (math.pi * 0.84 / 8.0)
        bx = 48 + math.cos(ang) * 19.5
        by = 54 + math.sin(ang) * 19.5
        c.fill_shaded_ellipse(bx, by, 3.5, 3.7, "pale_gold", mat=MAT_CRYSTAL, outline=True, light_bias=0.14, dither=0.0)
        # Tiny iconic skull eye-sockets + subtle jade spirit glint!
        c.px(int(round(bx - 1)), int(round(by)), (24, 34, 42), MAT_CRYSTAL)
        c.px(int(round(bx + 1)), int(round(by)), (24, 34, 42), MAT_CRYSTAL)
        c.px(int(round(bx)), int(round(by - 2)), (195, 255, 232), MAT_EMISSIVE)

    # 4. TOWERING DEMON-SUBDUING CRESCENT STAFF (降妖宝杖) IN FOREGROUND RIGHT (A=246)!
    c.draw_capsule(80, 112, 80, 24, 2.8, 2.8, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(80, 25, 4.0, 2.6, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    # Sculpted gleaming emerald-gold crescent moon blade!
    crescent = [(66, 17), (73, 7), (76, 17), (80, 21), (84, 17), (87, 7), (94, 17), (87, 26), (80, 29), (73, 26)]
    c.fill_shaded_polygon(crescent, "jade", mat=MAT_WEAPON_JADE, outline=True, bias=0.18, metallic=True)
    c.px(80, 24, (230, 255, 245), MAT_EMISSIVE)
    c.draw_hand_grip(79, 62, "bronze", MAT_SKIN, angle=-1.55, scale=1.08)
    # Left strong hand resting steady on prayer-bead strand / hip
    c.draw_hand_grip(24, 78, "bronze", MAT_SKIN, angle=0.4, scale=1.04)

    # 5. V4 STEADFAST MONK-GENERAL HEAD (Rounded Monk Crown + Sweeping Russet Hair/Beard + Arched Golden Crescent Headband 月牙金箍)!
    hx, hy = 48, 36
    c.draw_drapery_poly([(hx - 13, hy - 4), (hx + 13, hy - 4), (hx + 16, hy + 15), (hx - 16, hy + 15)], "crimson", (hx, hy - 2), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    # Sculpted rounded russet hair crown above brow (never flat-topped!)
    c.fill_shaded_ellipse(hx, hy - 9, 10.6, 5.4, "crimson", mat=MAT_CLOTH, outline=True, dither=0.04)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="primeval_titan", skin_ramp="bronze", hair_ramp="crimson",
        eye_color=(122, 252, 224), facing=-1, scale=1.04, beard_style="wild", beard_ramp="crimson", eye_emissive=True,
    )
    c.draw_bezier_ribbon((hx - 10, hy - 6), (hx - 4, hy - 9.5), (hx + 4, hy - 9.5), (hx + 10, hy - 6), 1.8, 1.8, "gold", mat=MAT_GOLD, metallic=True)
    # Crisp gleaming golden crescent emblem centered on forehead band
    c.px(hx - 3, hy - 9, (255, 252, 195), MAT_EYE_GLOW)
    c.px(hx - 2, hy - 8, (255, 248, 175), MAT_EYE_GLOW)
    c.px(hx - 1, hy - 8, (255, 248, 175), MAT_EYE_GLOW)
    c.px(hx, hy - 9, (255, 252, 195), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(80, 12, 2), (48, 72, 1), (20, 62, 1)], (162, 255, 232))
    c.apply_elemental_rim_light((95, 250, 200), rim_dir=(0.8, -0.35), strength=0.68, dual=True, rim_color_b=(215, 145, 255))
    c.apply_silhouette_outline(ink=(14, 12, 24), sel_out=True)
    return c


def draw_shiji() -> PixelCanvas:
    """V4 Upgraded: 骷髅山玄石仙石矶娘娘 — Cool dark-celadon Jiejiao immortal, ancient basalt spire crown, Bagua Cloud-Light Silk & floating rune stones."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Eerie Skull Mountain dark violet-obsidian twilight + Stone Bagua Halo
    c.fill_sky_gradient(hex_rgb("#0D0618"), hex_rgb("#26123B"), hex_rgb("#352842"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 42, 46, (192, 118, 255), 0.50, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(48, 44, 39, 32, "stone", mat=MAT_BG_DHARMA, spokes=8, alpha=145)

    c.set_fg(True)

    # 2. Orbiting Jagged Primordial Dark-Stone Shards (悬浮太古玄石) with Glowing Violet Rune Veins!
    for sx, sy, sh in ((14, 78, 13), (84, 42, 14), (80, 84, 12), (82, 18, 9)):
        c.fill_shaded_polygon(
            [(sx, sy - sh), (sx + sh * 0.55, sy - sh * 0.15), (sx + sh * 0.35, sy + sh), (sx - sh * 0.52, sy + sh * 0.25)],
            "stone", mat=MAT_CRYSTAL, outline=True, bias=-0.06,
        )
        c.line(sx - 1, sy - sh // 2, sx + 1, sy + sh // 2, (215, 132, 255), MAT_EMISSIVE)

    # 3. Flowing Obsidian Hair + Cool Qing-Xuan Celadon & Dark-Violet Silk Robes (冷峻青玄仙姑)
    c.draw_drapery_poly([(37, 30), (59, 30), (67, 58), (65, 80), (31, 80), (29, 58)], "dark_hair", (48, 32), fold_count=5.5, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_drapery_poly([(35, 78), (61, 78), (74, 113), (22, 113)], "celadon", (48, 78), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="silver", trim_mat=MAT_SILVER)
    c.draw_drapery_poly([(36, 51), (60, 51), (56, 79), (40, 79)], "violet", (48, 51), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_bezier_ribbon((38, 51), (45, 62), (51, 70), (55, 78), 2.3, 1.9, "silver", mat=MAT_SILVER, metallic=True)
    c.draw_bezier_ribbon((58, 51), (51, 61), (46, 68), (42, 74), 2.2, 1.8, "celadon", mat=MAT_CLOTH, outline=False)
    # Asymmetric dramatic wide sleeves
    c.draw_drapery_poly([(37, 52), (18, 44), (15, 65), (34, 71)], "celadon", (22, 48), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="silver", trim_mat=MAT_SILVER)
    c.draw_drapery_poly([(59, 52), (76, 60), (73, 84), (57, 76)], "violet", (64, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="silver", trim_mat=MAT_SILVER)
    c.draw_capsule(38, 78, 58, 78, 2.4, 2.4, "silver", mat=MAT_SILVER, metallic=True)
    c.fill_shaded_ellipse(48, 78, 3.6, 2.8, "violet", mat=MAT_CRYSTAL, outline=True)

    # 4. Graceful Pale Hand Swirling Glowing Bagua Cloud-Light Silk Kerchief (八卦云光帕) in FOREGROUND!
    c.draw_sword_mudra(22, 50, "skin_pale", facing=-1, scale=0.92, glow_col=(215, 130, 255))
    c.draw_drapery_poly([(5, 14), (37, 8), (41, 35), (9, 41)], "violet", (22, 12), fold_count=4.5, fold_depth=0.18, mat=MAT_CRYSTAL, trim_ramp="pale_gold", trim_mat=MAT_WEAPON_GOLD)
    c.draw_bagua_halo(23, 25, 10.2, 5.4, "pale_gold", mat=MAT_EMISSIVE, spokes=8)
    c.px(23, 25, (255, 255, 255), MAT_EMISSIVE)

    # 5. V4 COOL IMPERIOUS IMMORTAL HEAD + JAGGED ANCIENT DARK-STONE SPIRE CROWN (玄石法冠)!
    hx, hy = 48, 37
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(214, 118, 255), facing=-1, scale=1.02, eye_emissive=True,
    )
    # Bespoke jagged dark basalt stone crown with glowing amethyst crystal core!
    stone_crown = [
        (hx - 10, hy - 8), (hx - 12, hy - 16), (hx - 6, hy - 14), (hx - 3, hy - 22),
        (hx + 1, hy - 16), (hx + 5, hy - 21), (hx + 11, hy - 15), (hx + 10, hy - 8),
    ]
    c.fill_shaded_polygon(stone_crown, "stone", mat=MAT_SILVER, outline=True, metallic=True)
    c.draw_capsule(hx - 10, hy - 8, hx + 10, hy - 8, 1.5, 1.5, "silver", mat=MAT_SILVER, metallic=True)
    c.fill_shaded_polygon([(hx, hy - 17), (hx + 2.5, hy - 13), (hx, hy - 9), (hx - 2.5, hy - 13)], "violet", mat=MAT_EMISSIVE, outline=False)

    c.draw_sparkle_stars([(23, 25, 2), (84, 34, 2), (48, 14, 2)], (232, 178, 255))
    c.apply_elemental_rim_light((202, 118, 255), rim_dir=(-0.82, -0.32), strength=0.72, dual=True, rim_color_b=(135, 224, 212))
    c.apply_silhouette_outline(ink=(14, 8, 24), sel_out=True)
    return c


def draw_baize() -> PixelCanvas:
    """V4 Upgraded: 通玄瑞兽白泽 — Graceful holy snow-white Kunlun Qilin-Lion, emerald-jade twin antlers, golden cloud scrolls & All-Seeing Third Eye."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Sacred Kunlun jade-emerald sanctuary mist + Golden-Jade All-Knowing Halo
    c.fill_sky_gradient(hex_rgb("#06171E"), hex_rgb("#113D42"), hex_rgb("#216655"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(47, 42, 48, (128, 255, 210), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(47, 43, 41, 33, "jade", mat=MAT_BG_DHARMA, spokes=8, alpha=160)
    c.draw_clouds(96, "white_robe", seed=1.9, count=4, mat=MAT_SKY, alpha=190)

    c.set_fg(True)

    # 2. Flowing Translucent Emerald-Jade Tail Plume & Auspicious Golden Cloud Ribbons!
    c.draw_bezier_ribbon((68, 82), (90, 68), (93, 40), (77, 25), 6.2, 2.0, "jade", mat=MAT_CRYSTAL, folds=0.16, gold_edge=True)
    c.draw_bezier_ribbon((14, 72), (5, 52), (10, 32), (24, 24), 2.4, 1.0, "pale_gold", mat=MAT_BG_DHARMA, outline=False)

    # 3. Sculptural Noble Snow-White Kunlun Beast Forequarters (优雅圣洁昆仑雪白瑞兽)!
    c.draw_drapery_poly([(22, 65), (72, 63), (84, 92), (76, 113), (20, 113)], "white_robe", (46, 65), fold_count=5.5, fold_depth=0.14, mat=MAT_FUR, bias=0.06)
    # Elegant golden-jade cloud collar & sculpted chest mane tuft
    c.draw_drapery_poly([(32, 65), (56, 65), (52, 91), (42, 96), (34, 89)], "silk_cyan", (44, 66), fold_count=5.0, fold_depth=0.18, mat=MAT_JADE)
    c.draw_bezier_ribbon((24, 67), (40, 76), (58, 76), (72, 65), 3.4, 3.0, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(44, 76, 5.2, 4.6, "jade", mat=MAT_CRYSTAL, outline=True, light_bias=0.25)
    c.px(43, 75, (255, 255, 250), MAT_EMISSIVE)
    # Proud lifted foreleg with golden cloven qilin hoof stepping over auspicious clouds!
    c.draw_capsule(28, 76, 15, 93, 6.0, 4.0, "white_robe", mat=MAT_FUR, dither=0.04)
    c.fill_shaded_ellipse(13, 95, 4.6, 3.4, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_capsule(62, 82, 68, 108, 6.2, 4.4, "white_robe", mat=MAT_FUR, dither=0.04)
    c.draw_cloud_scroll(64, 78, 1.0, "gold", MAT_GOLD, flip_x=-1)
    c.draw_cloud_scroll(26, 86, 0.9, "gold", MAT_GOLD, flip_x=1)

    # 4. Lush Jagged Flowing Emerald-Jade & Snow-White Qilin Mane Framing Sculpted Noble Beast Head!
    mane = [
        (12, 46), (17, 30), (26, 22), (44, 19), (60, 24), (72, 36), (75, 51), (66, 66), (52, 74), (30, 73), (18, 62),
    ]
    c.draw_drapery_poly(mane, "jade", (43, 38), fold_count=8.0, fold_depth=0.22, mat=MAT_JADE, trim_ramp="pale_gold")
    # Sweeping dynamic white cheek-mane tufts radiating outward
    c.draw_hair_lock((24, 44), (15, 48), (10, 56), (8, 64), 3.4, 1.0, "white_robe", MAT_FUR)
    c.draw_hair_lock((58, 44), (67, 48), (74, 56), (77, 65), 3.6, 1.0, "white_robe", MAT_FUR)
    # Sculpted Noble Qilin-Lion 3/4 Cranium & Tapered Cheekbones (regal feline-dragon geometry, zero flat marshmallow!)
    head = [(22, 36), (31, 26), (49, 26), (57, 36), (54, 48), (45, 58), (35, 62), (25, 56), (20, 46)]
    c.fill_shaded_polygon(head, "white_robe", mat=MAT_SKIN, outline=True, bias=0.10, dither=0.04)
    # Subtle sculpted snow-white brow ridge & nose bridge contour
    c.fill_shaded_polygon([(34, 38), (40, 38), (38, 49), (33, 49)], "white_robe", mat=MAT_SKIN, outline=False, bias=0.22)
    c.line(33, 39, 32, 49, RAMPS["white_robe"][1], MAT_SKIN)
    # Refined Noble Muzzle, Dark-Jade Lion Nose & Gentle Serene Smile!
    c.fill_shaded_ellipse(36, 52, 7.2, 4.8, "white_robe", mat=MAT_SKIN, outline=True, light_bias=0.16, dither=0.0)
    c.fill_shaded_polygon([(33, 49), (39, 49), (36, 53)], "celadon", mat=MAT_JADE, outline=True)
    c.line(32, 55, 36, 56, (44, 62, 68), MAT_SKIN)
    c.line(36, 56, 40, 55, (44, 62, 68), MAT_SKIN)
    # Flowing golden-jade dragon-qilin whiskers sweeping gracefully outward
    c.draw_bezier_ribbon((28, 53), (17, 56), (9, 51), (4, 43), 1.5, 0.6, "pale_gold", mat=MAT_GOLD, outline=False)
    c.draw_bezier_ribbon((44, 53), (56, 56), (66, 52), (73, 45), 1.5, 0.6, "pale_gold", mat=MAT_GOLD, outline=False)

    # 5. Sweeping Translucent Emerald-Jade Twin Antlers (碧玉双角) with Gold Cloud-Rings!
    c.draw_bezier_ribbon((31, 28), (20, 12), (10, 6), (6, 16), 3.2, 0.9, "jade", mat=MAT_WEAPON_JADE, gold_edge=True)
    c.draw_bezier_ribbon((19, 16), (17, 9), (20, 5), (24, 5), 1.7, 0.6, "jade", mat=MAT_WEAPON_JADE)
    c.draw_bezier_ribbon((47, 27), (59, 12), (71, 6), (75, 16), 3.2, 0.9, "jade", mat=MAT_WEAPON_JADE, gold_edge=True)
    c.draw_bezier_ribbon((60, 15), (62, 8), (59, 4), (55, 4), 1.7, 0.6, "jade", mat=MAT_WEAPON_JADE)
    c.fill_shaded_ellipse(31, 27, 3.0, 2.0, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(47, 27, 3.0, 2.0, "gold", mat=MAT_GOLD, outline=True, metallic=True)

    # 6. LARGE LUMINOUS NOBLE EMERALD ALMOND EYES + RADIANT GOLDEN ALL-SEEING THIRD EYE (通玄慧眼)!
    for side, ex in ((-1, 28), (1, 44)):
        ey = 41
        c.line(ex - 2, ey - 2, ex + 2, ey - 2, (16, 48, 50), MAT_SKIN)
        c.px(ex - 2, ey - 1, (14, 38, 42), MAT_SKIN)
        c.px(ex - 1, ey - 1, (14, 38, 42), MAT_SKIN)
        c.px(ex, ey - 1, (14, 38, 42), MAT_SKIN)
        c.px(ex + 1, ey - 1, (14, 38, 42), MAT_SKIN)
        c.px(ex + 2, ey - 1, (14, 38, 42), MAT_SKIN)
        c.px(ex - 1, ey, (255, 255, 252), MAT_EYE_GLOW)
        c.px(ex, ey, (72, 255, 204), MAT_EYE_GLOW)
        c.px(ex + 1, ey, (24, 162, 134), MAT_EYE_GLOW)
        c.px(ex - 1, ey + 1, (145, 255, 226), MAT_EYE_GLOW)
        c.px(ex, ey + 1, (72, 255, 204), MAT_EYE_GLOW)
        c.px(ex + 1, ey + 1, (48, 212, 175), MAT_EYE_GLOW)
    # Glowing vertical All-Seeing Third Eye on brow
    c.draw_radial_glow(36, 33, 7.5, (255, 236, 118), 0.45, mat=MAT_EMISSIVE, rings=3)
    c.px(36, 31, (240, 178, 48), MAT_GOLD)
    c.px(36, 35, (240, 178, 48), MAT_GOLD)
    c.px(35, 33, (240, 185, 55), MAT_GOLD)
    c.px(37, 33, (240, 185, 55), MAT_GOLD)
    c.px(36, 32, (255, 240, 115), MAT_EYE_GLOW)
    c.px(36, 33, (255, 255, 248), MAT_EYE_GLOW)
    c.px(36, 34, (125, 255, 215), MAT_EYE_GLOW)

    c.draw_auspicious_cloud_bank(48, 108, scale=0.68, ramp_name="silk_cyan", flip_x=1, alpha=230)
    c.draw_sparkle_stars([(37, 16, 2), (10, 11, 2), (76, 24, 2), (14, 88, 1)], (188, 255, 228))
    c.apply_elemental_rim_light((96, 255, 198), rim_dir=(-0.78, -0.35), strength=0.72, dual=True, rim_color_b=(255, 236, 148))
    c.apply_silhouette_outline(ink=(10, 22, 26), sel_out=True)
    return c


# ==============================================================================
# 5 CHAPTER BOSSES (敖丙 / 牛魔王 / 托塔天王李靖 / 闻仲 / 罗睺·灭世魔祖)
# ==============================================================================

def draw_boss_aobing() -> PixelCanvas:
    """V4 Upgraded Boss: 东海三太子敖丙 — Glacial aristocratic dragon prince, emerald coral antlers, coiling Azure Sea Dragon & Twin Ice-Crystal Hammers."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Abyssal East Sea sapphire vortex + Coiling Scaled Sea Dragon
    c.fill_sky_gradient(hex_rgb("#040E20"), hex_rgb("#0A3056"), hex_rgb("#135E78"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 42, 48, (88, 230, 255), 0.56, mat=MAT_BG_GLOW, rings=6)

    c.set_fg(True)

    # 2. Dynamic Diagonal Coiling East Sea Azure Dragon Surging Up Behind Prince Ao Bing!
    c.draw_bezier_ribbon((4, 108), (12, 74), (72, 62), (88, 22), 8.2, 5.2, "azure", mat=MAT_CRYSTAL, scales=True, dither=0.08)
    # Ferocious East Sea Azure Dragon Head cresting upper-right with jaws, fangs & whiskers!
    c.fill_shaded_polygon([(72, 16), (82, 9), (93, 13), (94, 21), (86, 25), (75, 24)], "jade", mat=MAT_CRYSTAL, outline=True, bias=0.14)
    c.fill_shaded_polygon([(78, 22), (92, 21), (90, 27), (78, 26)], "azure", mat=MAT_CRYSTAL, outline=True)
    c.px(91, 21, (255, 255, 248), MAT_CRYSTAL)  # dragon fang
    c.px(88, 21, (255, 255, 248), MAT_CRYSTAL)
    c.px(83, 15, (255, 248, 128), MAT_EMISSIVE)
    c.px(84, 15, (255, 255, 255), MAT_EMISSIVE)
    c.draw_bezier_ribbon((84, 10), (79, 4), (73, 4), (71, 8), 1.6, 0.6, "pale_gold", mat=MAT_WEAPON_GOLD)
    c.draw_bezier_ribbon((91, 20), (95, 29), (90, 38), (82, 37), 1.2, 0.6, "thunder", mat=MAT_EMISSIVE, outline=False)

    # 3. Gleaming Silver-Azure Dragon Fish-Scale Lamellar Armor (银鳞沧海甲 — Asymmetric Battle Stance!)
    c.draw_drapery_poly([(30, 80), (62, 80), (72, 113), (20, 113)], "azure", (46, 80), fold_count=5.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="silver", trim_mat=MAT_SILVER)
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(46 + side * 2, 81), (46 + side * 14, 80), (46 + side * 17, 112), (46 + side * 4, 112)],
            "silver", mat=MAT_SILVER, outline=True, lamellar=True, metallic=True, dither=0.08,
        )
    torso = [(28, 53), (40, 47), (52, 47), (64, 54), (59, 80), (33, 80)]
    c.fill_shaded_polygon(torso, "silver", mat=MAT_SILVER, outline=True, lamellar=True, metallic=True, bias=0.06, dither=0.08)
    c.fill_shaded_polygon([(38, 46), (54, 46), (57, 53), (36, 53)], "azure", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_ellipse(46, 64, 5.8, 5.4, "jade", mat=MAT_CRYSTAL, outline=True, light_bias=0.26)
    c.draw_dragon_pauldron(29, 53, -1, "silver", "jade", MAT_SILVER, scale=1.06)
    c.draw_dragon_pauldron(63, 54, 1, "silver", "jade", MAT_SILVER, scale=1.06)
    c.draw_capsule(32, 80, 60, 80, 2.5, 2.5, "jade", mat=MAT_JADE, metallic=True)

    # 4. ASYMMETRIC TWIN SPIKED ICE-CRYSTAL DRAGON HAMMERS (冰晶盘龙双锤 — High Smash Left + Low Sweep Right)!
    # Left arm raised aggressively wielding high angled spiked ice mace!
    c.draw_capsule(28, 56, 17, 52, 4.2, 3.4, "silver", mat=MAT_SILVER, metallic=True)
    c.draw_capsule(11, 88, 22, 24, 2.5, 2.5, "silver", mat=MAT_WEAPON_SILVER, metallic=True)
    mx1, my1 = 23, 21
    c.draw_radial_glow(mx1, my1, 14, (118, 240, 255), 0.48, mat=MAT_EMISSIVE, rings=3)
    c.fill_shaded_polygon(
        [(mx1, my1 - 11), (mx1 + 10, my1 - 4), (mx1 + 9, my1 + 6), (mx1, my1 + 10), (mx1 - 9, my1 + 6), (mx1 - 10, my1 - 4)],
        "thunder", mat=MAT_WEAPON_JADE, outline=True, bias=0.18,
    )
    c.draw_blade(mx1, my1 - 8, mx1, my1 - 16, 2.2, "silver", mat=MAT_EMISSIVE)
    c.px(mx1 - 2, my1 - 3, (255, 255, 255), MAT_EMISSIVE)
    c.draw_hand_grip(17, 52, "skin_pale", MAT_SKIN, angle=-1.40, scale=1.02, gauntlet_ramp="silver", gauntlet_mat=MAT_SILVER)

    # Right arm sweeping second spiked ice mace diagonally across lower-right foreground!
    c.draw_capsule(64, 58, 74, 70, 4.2, 3.4, "silver", mat=MAT_SILVER, metallic=True)
    c.draw_capsule(52, 92, 84, 54, 2.5, 2.5, "silver", mat=MAT_WEAPON_SILVER, metallic=True)
    mx2, my2 = 85, 52
    c.fill_shaded_polygon(
        [(mx2, my2 - 10), (mx2 + 9, my2 - 3), (mx2 + 8, my2 + 7), (mx2, my2 + 10), (mx2 - 9, my2 + 5), (mx2 - 9, my2 - 5)],
        "thunder", mat=MAT_WEAPON_JADE, outline=True, bias=0.14,
    )
    c.px(mx2 - 2, my2 - 2, (255, 255, 255), MAT_EMISSIVE)
    c.draw_hand_grip(72, 68, "skin_pale", MAT_SKIN, angle=-0.85, scale=1.02, gauntlet_ramp="silver", gauntlet_mat=MAT_SILVER)

    # 5. V4 COOL ARISTOCRATIC DRAGON PRINCE HEAD + FLOWING AZURE HAIR + CORAL JADE ANTLERS!
    hx, hy = 46, 36
    c.draw_drapery_poly([(hx - 11, hy - 8), (hx + 11, hy - 8), (hx + 15, hy + 16), (hx - 15, hy + 16)], "azure", (hx, hy - 6), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="noble_general", skin_ramp="skin_pale", hair_ramp="azure",
        eye_color=(96, 246, 255), facing=-1, scale=1.03, eye_emissive=True,
    )
    c.draw_crown(hx, hy - 9, 17, 9, "silver", gem_col=(85, 245, 255), style="tiara")
    c.draw_bezier_ribbon((hx - 7, hy - 9), (30, 12), (24, 6), (31, 4), 2.8, 0.9, "jade", mat=MAT_CRYSTAL)
    c.draw_bezier_ribbon((hx + 7, hy - 9), (62, 12), (70, 6), (63, 4), 2.8, 0.9, "jade", mat=MAT_CRYSTAL)

    c.draw_sparkle_stars([(23, 10, 2), (85, 42, 2), (84, 15, 2)], (168, 248, 255))
    c.apply_elemental_rim_light((105, 238, 255), rim_dir=(0.82, -0.35), strength=0.74, dual=True, rim_color_b=(120, 255, 224))
    c.apply_silhouette_outline(ink=(8, 16, 30), sel_out=True)
    return c


def draw_boss_niumowang() -> PixelCanvas:
    """V4 Upgraded Boss: 平天大圣牛魔王 — Colossal volcanic Bull Overlord, sculpted ivory horns, flaming Mixed-Iron Cudgel & crimson-obsidian plate."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Volcanic Flaming Mountain inferno + Roaring Fiery Aura
    c.fill_sky_gradient(hex_rgb("#180508"), hex_rgb("#54100E"), hex_rgb("#AA3A10"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 46, 48, (255, 108, 32), 0.62, mat=MAT_BG_GLOW, rings=6)

    c.set_fg(True)

    # 2. Towering Billowing Crimson Overlord War Mantle
    c.draw_drapery_poly(
        [(20, 52), (5, 74), (2, 113), (94, 113), (91, 74), (76, 52)],
        "imperial_red", (48, 52), fold_count=7.0, fold_depth=0.26, mat=MAT_CLOTH, trim_ramp="gold",
    )

    # 3. Massive Obsidian-Gold Overlord Lamellar Battle Armor (平天玄金重甲)
    c.draw_drapery_poly([(26, 82), (70, 82), (78, 113), (18, 113)], "obsidian", (48, 82), fold_count=5.0, fold_depth=0.22, mat=MAT_CLOTH)
    torso = [(22, 55), (38, 46), (58, 46), (74, 54), (66, 84), (30, 84)]
    c.fill_shaded_polygon(torso, "obsidian", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=-0.02, dither=0.08)
    c.fill_shaded_ellipse(48, 66, 7.2, 6.4, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(48, 66, 3.6, 3.2, "flame", mat=MAT_EMISSIVE, outline=False)
    c.draw_dragon_pauldron(23, 55, -1, "obsidian", "gold", MAT_GOLD, scale=1.18)
    c.draw_dragon_pauldron(73, 54, 1, "obsidian", "gold", MAT_GOLD, scale=1.18)
    c.draw_capsule(28, 83, 68, 83, 3.2, 3.2, "gold", mat=MAT_GOLD, metallic=True)

    # 4. MASSIVE FLAMING MIXED-IRON CUDGEL (混铁棍) SLASHING ACROSS FOREGROUND (A=248)!
    c.draw_capsule(5, 109, 86, 23, 4.3, 4.3, "obsidian", mat=MAT_WEAPON_GOLD, metallic=True)
    for t in (0.22, 0.50, 0.76):
        cx_r, cy_r = 5 + 81 * t, 109 - 86 * t
        c.fill_shaded_ellipse(cx_r, cy_r, 4.8, 2.2, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_radial_glow(86, 23, 15, (255, 118, 36), 0.56, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(86, 23, 9.2, 8.6, "flame", mat=MAT_WEAPON_FIRE, outline=True, light_bias=0.22)
    c.px(84, 21, (255, 255, 225), MAT_EMISSIVE)
    c.draw_hand_grip(26, 86, "obsidian", MAT_GOLD, angle=-0.8, scale=1.18, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)
    c.draw_hand_grip(68, 42, "obsidian", MAT_GOLD, angle=-0.8, scale=1.18, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # 5. V4 FEROCIOUS ANATOMICAL BULL DEMON OVERLORD HEAD + CURVED IVORY-GOLD HORNS + GOLD NOSE RING!
    # Wild flowing bull mane behind massive horned skull
    c.draw_drapery_poly([(26, 26), (70, 26), (74, 52), (22, 52)], "ink_black", (48, 30), fold_count=7.0, fold_depth=0.22, mat=MAT_FUR)
    # Massive Sweeping Curved Bull Horns with bronze base rings!
    c.draw_bezier_ribbon((33, 29), (10, 20), (3, 7), (15, 3), 5.6, 1.3, "pale_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((63, 29), (86, 20), (93, 7), (81, 3), 5.6, 1.3, "pale_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(33, 28, 3.8, 3.2, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(63, 28, 3.8, 3.2, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    # Pointed muscular bull ears tucked under horn bases
    c.fill_shaded_polygon([(30, 32), (18, 30), (22, 39), (31, 38)], "obsidian", mat=MAT_FUR, outline=True)
    c.fill_shaded_polygon([(66, 32), (78, 30), (74, 39), (65, 38)], "obsidian", mat=MAT_FUR, outline=True)
    # Anatomical Sculpted Bovine Cranium tapering dynamically to broad fierce bull muzzle!
    c.fill_shaded_polygon([(31, 24), (48, 20), (65, 24), (66, 37), (59, 48), (48, 54), (37, 48), (30, 37)], "obsidian", mat=MAT_FUR, outline=True, bias=0.06, dither=0.04)
    # Golden crown-plate crest between horns
    c.fill_shaded_polygon([(42, 22), (48, 17), (54, 22), (52, 29), (44, 29)], "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(48, 23, (255, 72, 38), MAT_EYE_GLOW)
    # Sculpted broad bronze-brown bull muzzle with flared smoking nostrils & roaring tusks!
    c.fill_shaded_ellipse(48, 45, 11.2, 6.8, "bronze", mat=MAT_FUR, outline=True, light_bias=0.06, dither=0.04)
    c.fill_shaded_ellipse(43, 44, 2.2, 1.8, "ink_black", mat=MAT_FUR, outline=False)
    c.fill_shaded_ellipse(53, 44, 2.2, 1.8, "ink_black", mat=MAT_FUR, outline=False)
    c.px(43, 44, (255, 132, 42), MAT_EYE_GLOW)
    c.px(53, 44, (255, 132, 42), MAT_EYE_GLOW)
    # Fierce upturned ivory tusks framing jaw + heavy gleaming Golden Nose Ring!
    c.fill_shaded_polygon([(37, 50), (35, 40), (41, 49)], "white_robe", mat=MAT_GOLD, outline=True)
    c.fill_shaded_polygon([(59, 50), (61, 40), (55, 49)], "white_robe", mat=MAT_GOLD, outline=True)
    c.draw_bagua_halo(48, 52, 5.2, 3.0, "gold", mat=MAT_WEAPON_GOLD, spokes=4)
    # Blazing furious demonic bovine eyes with deep angled brow ridges & bright gold catchlights!
    for side in (-1, 1):
        ex = 48 + side * 8
        c.line(ex - side * 4, 34, ex + side * 4, 30, (8, 4, 10), MAT_FUR)
        c.line(ex - side * 4, 35, ex + side * 4, 31, (18, 8, 14), MAT_FUR)
        c.px(ex - side, 35, (255, 255, 210), MAT_EYE_GLOW)
        c.px(ex, 35, (255, 198, 48), MAT_EYE_GLOW)
        c.px(ex + side, 35, (255, 76, 26), MAT_EYE_GLOW)
        c.px(ex, 36, (255, 128, 36), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(15, 5, 2), (81, 5, 2), (86, 23, 2)], (255, 198, 92))
    c.apply_elemental_rim_light((255, 132, 42), rim_dir=(-0.82, -0.35), strength=0.76, dual=True, rim_color_b=(255, 76, 42))
    c.apply_silhouette_outline(ink=(18, 6, 10), sel_out=True)
    return c


def draw_boss_lijing() -> PixelCanvas:
    """V4 Upgraded Boss: 托塔天王李靖 — Majestic bearded Heavenly King, golden lamellar armor, radiant 4-Tier Golden Pagoda & Heavenly Sword."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Imperial Heavenly Palace indigo-gold dusk + Radiant Pagoda Rays
    c.fill_sky_gradient(hex_rgb("#0D132B"), hex_rgb("#263865"), hex_rgb("#A67D30"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(22, 36, 42, (255, 228, 108), 0.62, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(98, "pale_gold", seed=2.7, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)

    # 2. Imperial Crimson Heavenly King Cloak + Gleaming Gold Lamellar Armor (天王黄金明光铠)
    c.draw_drapery_poly([(32, 52), (16, 68), (8, 113), (92, 113), (86, 68), (72, 52)], "imperial_red", (54, 52), fold_count=6.5, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(36, 80), (70, 80), (78, 113), (28, 113)], "crimson", (53, 80), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(53 + side * 2, 81), (53 + side * 14, 80), (53 + side * 18, 112), (53 + side * 4, 112)],
            "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, dither=0.08,
        )
    torso = [(34, 54), (46, 47), (60, 47), (72, 52), (66, 80), (40, 80)]
    c.fill_shaded_polygon(torso, "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.08, dither=0.08)
    c.fill_shaded_polygon([(45, 46), (61, 46), (63, 53), (43, 53)], "crimson", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_ellipse(53, 64, 6.0, 5.6, "pale_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(53, 64, 3.0, 2.8, "crimson", mat=MAT_EMISSIVE, outline=False)
    c.draw_dragon_pauldron(35, 54, -1, "gold", "pale_gold", MAT_GOLD, scale=1.08)
    c.draw_dragon_pauldron(71, 52, 1, "gold", "pale_gold", MAT_GOLD, scale=1.08)
    c.draw_capsule(38, 80, 68, 80, 2.6, 2.6, "gold", mat=MAT_GOLD, metallic=True)

    # 3. EXQUISITE MULTI-TIER GOLDEN PAGODA (玲珑宝塔) RADIATING OVER LEFT GAUNTLET IN FOREGROUND (A=248)!
    c.draw_capsule(36, 62, 22, 65, 4.4, 3.6, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(22, 65, "skin", MAT_SKIN, angle=0.1, scale=1.02, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)
    # Solid sculpted golden core pillar connecting all 4 pagoda stories cleanly!
    c.fill_shaded_polygon([(14, 58), (30, 58), (27, 20), (17, 20)], "antique_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    for tw, ty in ((27, 57), (23, 47), (18, 37), (14, 27)):
        c.fill_shaded_polygon([(22 - tw // 2, ty), (22 + tw // 2, ty), (22 + tw // 2 - 3, ty - 7), (22 - tw // 2 + 3, ty - 7)], "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
        c.draw_capsule(22 - tw // 2 - 2, ty - 7, 22 + tw // 2 + 2, ty - 7, 1.4, 1.4, "pale_gold", mat=MAT_EMISSIVE)
        c.px(22, ty - 3, (255, 252, 210), MAT_EMISSIVE)
    c.draw_blade(22, 20, 22, 5, 2.5, "pale_gold", mat=MAT_EMISSIVE)

    # 4. Shining Heavenly Broadsword Drawn in Right Hand!
    c.draw_blade(80, 88, 89, 17, 4.0, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(255, 245, 178))
    c.draw_capsule(74, 86, 86, 88, 2.0, 2.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_hand_grip(80, 88, "skin", MAT_SKIN, angle=-1.45, scale=1.04, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # 5. V4 STERN HEAVENLY KING HEAD + WINGED GOLDEN HELMET!
    hx, hy = 53, 36
    c.draw_drapery_poly([(hx - 11, hy - 8), (hx + 11, hy - 8), (hx + 14, hy + 14), (hx - 14, hy + 14)], "dark_hair", (hx, hy - 6), fold_count=4.5, fold_depth=0.16, mat=MAT_CLOTH)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(255, 228, 90), facing=-1, scale=1.04, beard_style="sovereign", beard_ramp="dark_hair", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 10, 19, 12, "gold", gem_col=(255, 68, 55), style="helmet")
    c.draw_bezier_ribbon((hx, hy - 22), (hx + 8, hy - 24), (hx + 16, hy - 18), (hx + 18, hy - 10), 2.2, 0.8, "crimson", mat=MAT_CLOTH)

    c.draw_sparkle_stars([(22, 5, 3), (22, 41, 2), (89, 17, 2)], (255, 245, 165))
    c.apply_elemental_rim_light((255, 226, 108), rim_dir=(-0.85, -0.32), strength=0.72, dual=True, rim_color_b=(255, 165, 72))
    c.apply_silhouette_outline(ink=(16, 12, 22), sel_out=True)
    return c


def draw_boss_wenzhong() -> PixelCanvas:
    """V4 Showcase Boss: 雷部天尊闻仲 — Regal silver-bearded Grand Preceptor, vertical Third Eye, Twin Golden Whips & Qilin Thunder Arcs."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Storm-indigo thundercloud heaven + Bagua Thunder-Drum Dharma Halo
    c.fill_sky_gradient(hex_rgb("#07081B"), hex_rgb("#19144A"), hex_rgb("#1E426C"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(49, 42, 48, (115, 198, 255), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(49, 44, 42, 34, "thunder", mat=MAT_BG_DHARMA, spokes=8, alpha=165)

    c.set_fg(True)

    # 2. Gracefully Sloping Storm-Indigo Grand Preceptor Mantle (sweeping curved cape — ZERO barn doors!)
    c.draw_drapery_poly([(32, 52), (18, 62), (7, 86), (3, 113), (93, 113), (88, 86), (78, 60), (66, 52)], "indigo", (49, 52), fold_count=7.0, fold_depth=0.25, mat=MAT_CLOTH, trim_ramp="gold")

    # 3. Heavy Imperial Gold-Indigo Dragon-Scale Battle Armor (太师明光重甲)
    c.draw_drapery_poly([(33, 81), (65, 81), (74, 113), (24, 113)], "indigo", (49, 81), fold_count=5.0, fold_depth=0.22, mat=MAT_CLOTH)
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(49 + side * 2, 82), (49 + side * 14, 82), (49 + side * 18, 112), (49 + side * 4, 112)],
            "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, dither=0.08,
        )
    torso = [(30, 54), (42, 47), (56, 47), (68, 52), (62, 81), (36, 81)]
    c.fill_shaded_polygon(torso, "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.05, dither=0.08)
    c.fill_shaded_polygon([(41, 46), (57, 46), (60, 54), (38, 54)], "indigo", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_ellipse(49, 65, 6.2, 5.8, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(49, 65, 3.4, 3.2, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.draw_dragon_pauldron(31, 54, -1, "gold", "thunder", MAT_GOLD, scale=1.08)
    c.draw_dragon_pauldron(67, 52, 1, "gold", "thunder", MAT_GOLD, scale=1.08)
    c.draw_capsule(34, 81, 64, 81, 2.7, 2.7, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(49, 81, 4.0, 3.0, "thunder", mat=MAT_CRYSTAL, outline=True)

    # 4. TWIN SEGMENTED GOLDEN-SILVER DRAGON-SUBDUING WHIPS (雌雄双鞭) + Jagged Qilin Thunder Arcs (A=246)!
    c.draw_capsule(30, 60, 17, 70, 4.4, 3.5, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(68, 58, 80, 68, 4.4, 3.5, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(13, 98, 29, 14, 2.6, 2.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(84, 98, 69, 14, 2.6, 2.0, "pale_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for t in (0.18, 0.34, 0.50, 0.66, 0.82):
        c.fill_shaded_ellipse(13 + 16 * t, 98 - 84 * t, 3.4, 1.4, "pale_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
        c.fill_shaded_ellipse(84 - 15 * t, 98 - 84 * t, 3.4, 1.4, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_hand_grip(18, 70, "gold", MAT_GOLD, angle=-1.35, scale=1.05, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)
    c.draw_hand_grip(79, 68, "gold", MAT_GOLD, angle=-1.80, scale=1.05, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)
    c.draw_jagged_crack([(28, 16), (39, 22), (48, 14), (58, 23), (69, 15)], 1.4, "thunder", glow_col=(125, 228, 255), mat=MAT_EMISSIVE)

    # 5. V4 REGAL AGED GRAND PRECEPTOR HEAD (Cohesive silver hair mass + flowing silver beard + glowing Third Eye!)
    hx, hy = 49, 36
    c.draw_drapery_poly([(hx - 11, hy - 8), (hx + 11, hy - 8), (hx + 16, hy + 18), (hx - 16, hy + 18)], "white_robe", (hx, hy - 6), fold_count=5.0, fold_depth=0.16, mat=MAT_CLOTH)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin", hair_ramp="white_robe",
        eye_color=(128, 232, 255), facing=-1, scale=1.04, third_eye=True, beard_style="sage_silver", beard_ramp="white_robe", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 10, 19, 11, "gold", gem_col=(110, 230, 255), style="phoenix")

    c.draw_sparkle_stars([(29, 13, 2), (69, 13, 2), (48, 14, 2)], (188, 248, 255))
    c.apply_elemental_rim_light((115, 232, 255), rim_dir=(0.8, -0.35), strength=0.72, dual=True, rim_color_b=(255, 224, 110))
    c.apply_silhouette_outline(ink=(10, 12, 26), sel_out=True)
    return c


def draw_boss_luohou() -> PixelCanvas:
    """V4 Showcase Boss: 灭世魔祖罗睺 — World-Ending Black Lotus aura, sharp sinister demon sovereign, God-Slaying Spear & Chaos Void Orb."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=26..48): Abyssal Crimson-Magenta Chaos Sky + Twelve-Grade World-Ending Black Lotus Dharma Aura!
    c.fill_sky_gradient(hex_rgb("#070210"), hex_rgb("#26062E"), hex_rgb("#5A0A24"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 46, 50, (242, 54, 142), 0.62, mat=MAT_BG_GLOW, rings=6)
    for i in range(10):
        ang = -math.pi * 0.95 + i * (math.pi * 1.9 / 10.0)
        bx, by = 48 + math.cos(ang) * 14, 48 + math.sin(ang) * 14
        tx, ty = 48 + math.cos(ang) * 43, 48 + math.sin(ang) * 40
        nx_p, ny_p = -math.sin(ang) * 5.8, math.cos(ang) * 5.8
        c.fill_shaded_polygon(
            [(bx, by), (bx + (tx - bx) * 0.55 + nx_p, by + (ty - by) * 0.55 + ny_p), (tx, ty), (bx + (tx - bx) * 0.55 - nx_p, by + (ty - by) * 0.55 - ny_p)],
            "ink_black", mat=MAT_BG_DHARMA, outline=True, bias=0.02, alpha=215, dither=0.06,
        )
        c.px(int(round(tx)), int(round(ty)), (255, 76, 165), MAT_EMISSIVE)

    c.set_fg(True)

    # 2. Sweeping Jagged Abyssal Chaos Sovereign Cloak (dramatic sloping silhouette — ZERO rectangular barn-door walls!)
    c.draw_drapery_poly(
        [(28, 50), (14, 64), (5, 88), (2, 113), (94, 113), (90, 88), (82, 64), (68, 50)],
        "ink_black", (48, 50), fold_count=7.5, fold_depth=0.26, mat=MAT_CLOTH, trim_ramp="chaos", trim_mat=MAT_CRYSTAL,
    )

    # 3. Jagged Obsidian-Chaos Demonic Sovereign Armor (灭世玄魔甲)
    torso = [(27, 52), (42, 46), (55, 46), (70, 54), (62, 82), (35, 82)]
    c.fill_shaded_polygon(torso, "obsidian", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=-0.06, dither=0.06)
    c.fill_shaded_polygon([(42, 54), (54, 54), (48, 72)], "chaos", mat=MAT_CRYSTAL, outline=True, bias=0.14)
    c.px(48, 62, (255, 225, 240), MAT_EMISSIVE)
    c.draw_dragon_pauldron(28, 52, -1, "obsidian", "chaos", MAT_CRYSTAL, scale=1.14)
    c.draw_dragon_pauldron(69, 54, 1, "obsidian", "chaos", MAT_CRYSTAL, scale=1.14)
    c.draw_capsule(33, 82, 64, 82, 2.8, 2.8, "chaos", mat=MAT_CRYSTAL, metallic=True)
    c.fill_shaded_ellipse(48, 82, 4.4, 3.2, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_drapery_poly([(32, 84), (64, 84), (72, 113), (24, 113)], "obsidian", (48, 84), fold_count=5.0, fold_depth=0.22, mat=MAT_CLOTH)

    # 4. GOD-SLAYING DEMON SPEAR (弑神枪) & Crushed Chaos Void Singularity in FOREGROUND (A=248)!
    c.draw_capsule(68, 58, 76, 48, 4.5, 3.5, "obsidian", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(6, 110, 82, 18, 2.6, 2.6, "ink_black", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_polygon([(74, 24), (84, 14), (86, 24), (76, 30)], "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_blade(76, 25, 95, 2, 5.4, "chaos", mat=MAT_WEAPON_FIRE, glow_edge=(255, 98, 195))
    c.draw_hand_grip(74, 48, "obsidian", MAT_GOLD, angle=-0.90, scale=1.08, gauntlet_ramp="chaos", gauntlet_mat=MAT_CRYSTAL)

    c.draw_capsule(28, 60, 18, 62, 4.4, 3.5, "obsidian", mat=MAT_GOLD, metallic=True)
    c.draw_radial_glow(16, 53, 15, (255, 62, 162), 0.56, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(16, 53, 8.6, 8.6, "ink_black", mat=MAT_CRYSTAL, outline=True, light_bias=-0.25)
    c.draw_bagua_halo(16, 53, 11.4, 8.2, "chaos", mat=MAT_EMISSIVE, spokes=6)
    c.px(16, 53, (255, 235, 248), MAT_EMISSIVE)

    # 5. V4 SINISTER DEMON SOVEREIGN HEAD + COHESIVE FLOWING DARK HAIR + HORNED ABYSSAL CROWN!
    hx, hy = 48, 36
    c.draw_drapery_poly([(hx - 11, hy - 8), (hx + 11, hy - 8), (hx + 15, hy + 16), (hx - 15, hy + 16)], "dark_hair", (hx, hy - 6), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="demon_lord", skin_ramp="stone", hair_ramp="dark_hair",
        eye_color=(255, 68, 164), facing=1, scale=1.05, eye_emissive=True,
    )
    c.draw_crown(hx, hy - 9, 19, 10, "obsidian", gem_col=(255, 62, 162), style="phoenix")
    c.draw_bezier_ribbon((hx - 10, hy - 11), (22, 10), (16, 4), (25, 4), 2.8, 0.9, "chaos", mat=MAT_EMISSIVE)
    c.draw_bezier_ribbon((hx + 10, hy - 11), (74, 10), (80, 4), (71, 4), 2.8, 0.9, "chaos", mat=MAT_EMISSIVE)

    c.draw_sparkle_stars([(92, 5, 3), (16, 53, 2), (48, 13, 2)], (255, 132, 212))
    c.apply_elemental_rim_light((255, 88, 192), rim_dir=(0.8, -0.35), strength=0.74, dual=True, rim_color_b=(255, 198, 86))
    c.apply_silhouette_outline(ink=(14, 4, 18), sel_out=True)
    return c


# ==============================================================================
# 6 V4 COLLECTOR-GRADE CAMPAIGN ENEMIES
#   (巡海夜叉 / 烈焰魔卒 / 南天金甲卫 / 青丘妖狐 / 雷部神卫 / 混沌魔灵)
# ==============================================================================

def draw_enemy_yaksha() -> PixelCanvas:
    """V4 Enemy: 巡海夜叉 — Abyssal cyan-scaled demon visage, wild crimson sea-mane, coral-bone lamellar armor & surging wave-trident."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Deep oceanic trench indigo-teal + Bioluminescent Sea Vortex & Rising Foam Crest
    c.fill_sky_gradient(hex_rgb("#040E1A"), hex_rgb("#0A2E44"), hex_rgb("#135864"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(46, 46, 48, (76, 228, 232), 0.54, mat=MAT_BG_GLOW, rings=6)
    c.draw_bezier_ribbon((2, 98), (18, 66), (48, 72), (94, 42), 4.6, 1.8, "azure", mat=MAT_BG_DHARMA, outline=False, alpha=140)
    c.draw_bezier_ribbon((4, 108), (34, 88), (64, 96), (94, 78), 3.8, 1.6, "silk_cyan", mat=MAT_BG_DHARMA, outline=False, alpha=130)

    c.set_fg(True)

    # 2. Tattered Deep-Sea Kelp/Azure Mantle + Coral-Bone War Skirt (strictly MAT_CLOTH R=G=B=0)
    c.draw_drapery_poly(
        [(26, 52), (11, 68), (5, 113), (88, 113), (82, 70), (66, 52)],
        "kelp", (46, 54), fold_count=6.0, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="coral_dark",
    )
    c.draw_drapery_poly(
        [(28, 80), (62, 80), (70, 113), (20, 113)],
        "azure", (45, 80), fold_count=5.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold",
    )
    # Articulated sea-scale & bone hip tassets (MAT_BRONZE metallic)
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(45 + side * 3, 81), (45 + side * 15, 80), (45 + side * 18, 112), (45 + side * 5, 112)],
            "bronze", mat=MAT_BRONZE, outline=True, lamellar=True, metallic=True, dither=0.08,
        )

    # 3. Hunched Predator Torso in Sculpted Coral-Bone Armor (珊瑚骨甲)
    torso = [(25, 55), (39, 46), (52, 46), (65, 53), (59, 81), (31, 81)]
    c.fill_shaded_polygon(torso, "bronze", mat=MAT_BRONZE, outline=True, lamellar=True, metallic=True, bias=0.04, dither=0.08)
    # Carved ivory-bone rib-plate relief across chest + glowing sea-pearl core
    for ry in (56, 63, 70):
        c.draw_bezier_ribbon((33, ry), (41, ry + 3), (49, ry + 3), (57, ry), 1.6, 1.4, "pale_gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(45, 62, 5.2, 4.8, "coral_dark", mat=MAT_BRONZE, outline=True, metallic=True)
    c.fill_shaded_ellipse(45, 62, 2.8, 2.6, "silk_cyan", mat=MAT_CRYSTAL, outline=False)
    c.px(44, 61, (220, 255, 255), MAT_EMISSIVE)
    # Branching Crimson Coral-Bone Spiked Pauldrons
    c.draw_dragon_pauldron(26, 55, -1, "bronze", "pale_gold", MAT_BRONZE, scale=1.06)
    c.draw_dragon_pauldron(64, 53, 1, "bronze", "pale_gold", MAT_BRONZE, scale=1.06)
    c.fill_shaded_polygon([(22, 50), (13, 39), (24, 44), (19, 34), (29, 47)], "crimson", mat=MAT_BRONZE, outline=True, bias=0.08)
    c.fill_shaded_polygon([(68, 49), (77, 38), (66, 43), (71, 33), (61, 46)], "crimson", mat=MAT_BRONZE, outline=True, bias=0.08)
    # Waist belt with fanged sea-shell buckle
    c.draw_capsule(30, 81, 61, 81, 2.7, 2.7, "coral_dark", mat=MAT_BRONZE, metallic=True)
    c.fill_shaded_ellipse(45, 81, 4.2, 3.0, "pale_gold", mat=MAT_GOLD, outline=True, metallic=True)

    # 4. Muscular Cyan-Scaled Arms + FOREGROUND WAVE-SPLITTING TRIDENT (海浪叉戟, A=244..250)!
    # Left forearm bracing lower shaft cleanly (strictly MAT_SKIN on skin!)
    c.draw_capsule(26, 59, 32, 82, 4.5, 3.6, "jade", mat=MAT_SKIN, dither=0.04)
    c.draw_capsule(29, 75, 33, 82, 4.6, 4.0, "bronze", mat=MAT_BRONZE, metallic=True)
    # Right arm reaching smoothly up-right directly into upper trident grip!
    c.draw_capsule(64, 57, 68, 43, 4.5, 3.6, "jade", mat=MAT_SKIN, dither=0.04)
    c.draw_capsule(66, 49, 68, 42, 4.6, 4.0, "bronze", mat=MAT_BRONZE, metallic=True)

    # Heavy bronze-bone trident haft cutting cleanly diagonally across foreground
    c.draw_capsule(13, 108, 79, 25, 2.6, 2.6, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    for t_ring in (0.28, 0.62, 0.88):
        rx_r, ry_r = 13 + 66 * t_ring, 108 - 83 * t_ring
        c.fill_shaded_ellipse(rx_r, ry_r, 3.6, 2.2, "pale_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    # Ornate crescent wave-guard & 3 gleaming steel trident prongs!
    c.draw_bezier_ribbon((69, 23), (76, 30), (83, 29), (89, 24), 2.4, 1.8, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_blade(79, 25, 91, 4, 4.2, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(145, 248, 255))
    c.draw_blade(74, 27, 70, 9, 2.8, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(145, 248, 255))
    c.draw_blade(84, 27, 94, 15, 2.8, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(145, 248, 255))
    # Graceful luminous sea-foam wave-arc curling cleanly around the trident prongs & crest!
    c.draw_bezier_ribbon((69, 36), (80, 34), (91, 26), (86, 12), 2.4, 0.8, "thunder", mat=MAT_EMISSIVE, outline=False, alpha=215)
    c.draw_bezier_ribbon((73, 14), (82, 10), (92, 16), (90, 29), 1.6, 0.7, "white_robe", mat=MAT_EMISSIVE, outline=False, alpha=190)
    # Sculpted gripping clawed hands locked onto shaft
    c.draw_hand_grip(33, 83, "jade", MAT_SKIN, angle=-0.92, scale=1.02)
    c.draw_hand_grip(67, 41, "jade", MAT_SKIN, angle=-0.92, scale=1.02)

    # 5. DEEP-SEA CYAN-SCALED DEMON FACE & WILD CRIMSON MANE (深海青鳞鬼面、赤红鬃发)!
    hx, hy = 45, 37
    # Layered wild crimson sea-mane sweeping upward & outward (MAT_CLOTH strictly R=G=B=0)
    c.draw_drapery_poly([(hx - 13, hy - 8), (hx + 13, hy - 8), (hx + 17, hy + 14), (hx - 17, hy + 14)], "crimson", (hx, hy - 6), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH)
    c.draw_hair_lock((hx - 5, hy - 9), (hx - 14, hy - 18), (hx - 18, hy - 25), (hx - 11, hy - 29), 4.0, 1.0, "crimson", MAT_CLOTH)
    c.draw_hair_lock((hx, hy - 10), (hx - 2, hy - 21), (hx + 2, hy - 29), (hx + 7, hy - 31), 4.4, 1.0, "vermilion", MAT_CLOTH)
    c.draw_hair_lock((hx + 6, hy - 9), (hx + 15, hy - 17), (hx + 20, hy - 23), (hx + 16, hy - 28), 3.6, 1.0, "crimson", MAT_CLOTH)
    # Finned aquatic yaksha ears (crimson webbing + jade spines)
    c.fill_shaded_polygon([(hx - 9, hy - 2), (hx - 19, hy - 6), (hx - 17, hy + 4), (hx - 9, hy + 5)], "crimson", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_polygon([(hx + 9, hy - 2), (hx + 19, hy - 6), (hx + 17, hy + 4), (hx + 9, hy + 5)], "crimson", mat=MAT_CLOTH, outline=True)
    # Fierce blue-green scaled demon head (draw_v4_head keeps skin MAT_SKIN & eye MAT_EYE_GLOW at face depth!)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="demon_lord", skin_ramp="jade", hair_ramp="crimson",
        eye_color=(255, 232, 68), facing=1, scale=1.04, eye_emissive=True,
    )
    # Bone coral-brow circlet with cyan sea-jewel
    c.draw_bezier_ribbon((hx - 9, hy - 6), (hx - 3, hy - 9), (hx + 4, hy - 9), (hx + 9, hy - 6), 1.6, 1.5, "pale_gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_polygon([(hx - 3, hy - 8), (hx + 1, hy - 15), (hx + 5, hy - 8)], "pale_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(hx + 1, hy - 10, (92, 245, 255), MAT_EYE_GLOW)
    # Subtle deep-sea gill-scale cheek stripes & crisp fanged snarl
    c.line(hx - 6, hy + 1, hx - 5, hy + 3, hex_rgb("#145952"), MAT_SKIN)
    c.line(hx - 4, hy + 2, hx - 3, hy + 4, hex_rgb("#145952"), MAT_SKIN)
    c.line(hx - 1, hy + 6, hx + 4, hy + 6, hex_rgb("#082428"), MAT_SKIN)
    c.px(hx - 1, hy + 5, (245, 242, 224), MAT_SKIN)
    c.px(hx + 4, hy + 5, (245, 242, 224), MAT_SKIN)

    c.draw_sparkle_stars([(90, 5, 2), (70, 10, 2), (83, 21, 2), (18, 86, 1)], (152, 248, 255))
    c.apply_elemental_rim_light((88, 240, 255), rim_dir=(0.82, -0.35), strength=0.74, dual=True, rim_color_b=(255, 118, 92))
    c.apply_silhouette_outline(ink=(6, 16, 26), sel_out=True)
    return c


def draw_enemy_fire_demon() -> PixelCanvas:
    """V4 Enemy: 烈焰魔卒 — Obsidian magma-cracked demon armor, bull-horned crimson-flame helm & incandescent molten heavy great-axe."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Volcanic Flaming Mountain magma inferno + Swirling Ember Glow
    c.fill_sky_gradient(hex_rgb("#160408"), hex_rgb("#4E0E0C"), hex_rgb("#9E3410"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 46, 48, (255, 114, 32), 0.62, mat=MAT_BG_GLOW, rings=6)
    c.draw_bezier_ribbon((4, 96), (16, 64), (10, 34), (24, 14), 3.6, 1.2, "vermilion", mat=MAT_BG_DHARMA, outline=False, alpha=145)
    c.draw_bezier_ribbon((90, 102), (82, 74), (92, 48), (80, 20), 3.4, 1.2, "flame", mat=MAT_BG_DHARMA, outline=False, alpha=140)

    c.set_fg(True)

    # 2. Scorched Volcanic War-Cape & Heavy Tattered Charcoal Battle Kilt (MAT_CLOTH R=G=B=0)
    c.draw_drapery_poly(
        [(22, 52), (8, 72), (3, 113), (93, 113), (88, 72), (72, 52)],
        "imperial_red", (46, 52), fold_count=6.5, fold_depth=0.25, mat=MAT_CLOTH, trim_ramp="ink_black",
    )
    c.draw_drapery_poly(
        [(27, 82), (65, 82), (74, 113), (18, 113)],
        "ink_black", (46, 82), fold_count=5.0, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="vermilion",
    )

    # 3. Hulking Obsidian Magma-Cracked Demon Armor (黑曜熔岩裂纹魔甲)
    torso = [(22, 54), (37, 46), (55, 46), (70, 53), (63, 83), (29, 83)]
    c.fill_shaded_polygon(torso, "obsidian", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=-0.04, dither=0.06)
    # Organic glowing molten lava fissures branching out from sternal furnace core!
    c.draw_jagged_crack([(30, 56), (37, 60), (43, 62)], 0.9, "flame", glow_col=(255, 108, 26), mat=MAT_EMISSIVE)
    c.draw_jagged_crack([(62, 55), (55, 61), (49, 63)], 0.9, "flame", glow_col=(255, 108, 26), mat=MAT_EMISSIVE)
    c.draw_jagged_crack([(46, 67), (42, 74), (47, 79)], 0.9, "vermilion", glow_col=(255, 108, 26), mat=MAT_EMISSIVE)
    c.draw_jagged_crack([(52, 69), (58, 75)], 0.8, "vermilion", mat=MAT_EMISSIVE)
    # Molten volcanic furnace core on sternum
    c.fill_shaded_polygon([(41, 58), (51, 58), (46, 70)], "bronze", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(46, 62, 3.4, 3.0, "flame", mat=MAT_EMISSIVE, outline=False)
    c.px(46, 62, (255, 255, 232), MAT_EMISSIVE)
    # Spiked obsidian-lava demon pauldrons
    c.draw_dragon_pauldron(23, 54, -1, "obsidian", "vermilion", MAT_GOLD, scale=1.14)
    c.draw_dragon_pauldron(69, 53, 1, "obsidian", "vermilion", MAT_GOLD, scale=1.14)
    c.fill_shaded_polygon([(14, 49), (7, 41), (19, 44)], "obsidian", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_polygon([(78, 48), (85, 40), (73, 43)], "obsidian", mat=MAT_GOLD, outline=True, metallic=True)
    # Forged magma-iron belt & blazing demon-buckle
    c.draw_capsule(28, 82, 64, 82, 3.0, 3.0, "bronze", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(46, 82, 4.8, 3.4, "obsidian", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(46, 82, (255, 198, 56), MAT_EMISSIVE)
    # Armored obsidian hip tassets with lava glow cracks
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(46 + side * 3, 84), (46 + side * 16, 83), (46 + side * 19, 112), (46 + side * 5, 112)],
            "obsidian", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, dither=0.06,
        )

    # 4. Brawny Scorched Arms + FOREGROUND MOLTEN HEAVY GREAT-AXE (炽热熔火重斧, A=244..252)!
    c.draw_capsule(24, 60, 23, 86, 5.0, 4.0, "vermilion", mat=MAT_SKIN, dither=0.04)
    c.draw_capsule(23, 76, 24, 86, 5.2, 4.4, "obsidian", mat=MAT_GOLD, metallic=True)
    # Right muscular forearm curving naturally straight into upper axe grip at (64, 46)!
    c.draw_capsule(68, 57, 65, 46, 5.0, 4.0, "vermilion", mat=MAT_SKIN, dither=0.04)
    c.draw_capsule(67, 52, 64, 45, 5.2, 4.4, "obsidian", mat=MAT_GOLD, metallic=True)

    # Massive iron-bronze haft slashing boldly diagonally across foreground
    c.draw_capsule(11, 108, 79, 24, 3.2, 3.2, "obsidian", mat=MAT_WEAPON_GOLD, metallic=True)
    for t_r in (0.24, 0.56, 0.84):
        rx_h, ry_h = 11 + 68 * t_r, 108 - 84 * t_r
        c.fill_shaded_ellipse(rx_h, ry_h, 4.0, 2.3, "bronze", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)

    # True Sculpted Crescent Volcanic Battle-Axe (熔火重斧): dark obsidian collar + broad sweeping molten bearded blade!
    c.draw_radial_glow(82, 26, 19, (255, 138, 32), 0.62, mat=MAT_EMISSIVE, rings=4)
    # Top forged iron spear-spike extending past axe socket
    c.draw_blade(77, 25, 86, 8, 3.0, "obsidian", mat=MAT_WEAPON_GOLD, glow_edge=(255, 196, 82))
    # Sweeping broad curved molten cleaver crescent blade hanging boldly off outer edge
    molten_blade = [
        (74, 24), (84, 14), (92, 11), (95, 24),
        (93, 39), (84, 49), (74, 45), (78, 35), (71, 31),
    ]
    c.fill_shaded_polygon(molten_blade, "flame", mat=MAT_WEAPON_FIRE, outline=True, bias=0.14)
    # Recessed dark obsidian bearded axe-body & riveted collar leaving a razor-bright glowing molten crescent edge!
    obsidian_body = [(69, 25), (78, 19), (86, 22), (86, 36), (78, 40), (72, 33)]
    c.fill_shaded_polygon(obsidian_body, "obsidian", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.04)
    c.draw_jagged_crack([(74, 27), (83, 25), (90, 20)], 1.0, "pale_gold", mat=MAT_EMISSIVE)
    c.draw_jagged_crack([(76, 32), (84, 34), (90, 38)], 0.9, "pale_gold", mat=MAT_EMISSIVE)
    # Rear obsidian pick-spike opposite blade + heavy gripping gauntlets
    c.fill_shaded_polygon([(71, 27), (60, 20), (67, 31)], "obsidian", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_hand_grip(24, 88, "obsidian", MAT_GOLD, angle=-0.88, scale=1.10, gauntlet_ramp="bronze", gauntlet_mat=MAT_GOLD)
    c.draw_hand_grip(64, 44, "obsidian", MAT_GOLD, angle=-0.88, scale=1.10, gauntlet_ramp="bronze", gauntlet_mat=MAT_GOLD)

    # 5. BULL-HORNED CRIMSON-FLAME DEMON HELMET (牛角赤焰头盔) + FIERCE DEMON VISAGE!
    hx, hy = 46, 37
    # Roaring crimson flame plume crest erupting from helmet peak!
    c.draw_radial_glow(hx, hy - 20, 14, (255, 128, 32), 0.50, mat=MAT_EMISSIVE, rings=3)
    flame_crest = [(hx - 6, hy - 14), (hx - 10, hy - 24), (hx - 4, hy - 21), (hx, hy - 32), (hx + 5, hy - 21), (hx + 10, hy - 24), (hx + 6, hy - 14)]
    c.fill_shaded_polygon(flame_crest, "flame", mat=MAT_EMISSIVE, outline=True, bias=0.14)
    c.fill_shaded_polygon([(hx - 3, hy - 15), (hx, hy - 26), (hx + 3, hy - 15)], "pale_gold", mat=MAT_EMISSIVE, outline=False)
    # Twin bold curved obsidian-ivory Bull Horns springing from helmet temples!
    c.draw_bezier_ribbon((hx - 9, hy - 9), (hx - 22, hy - 14), (hx - 26, hy - 26), (hx - 17, hy - 30), 4.2, 1.1, "pale_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((hx + 9, hy - 9), (hx + 22, hy - 14), (hx + 26, hy - 26), (hx + 17, hy - 30), 4.2, 1.1, "pale_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(hx - 10, hy - 10, 3.0, 2.6, "bronze", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(hx + 10, hy - 10, 3.0, 2.6, "bronze", mat=MAT_GOLD, outline=True, metallic=True)
    # Scorched fierce demon face (MAT_SKIN strictly R=G=B=0, eyes locked MAT_EYE_GLOW)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="demon_lord", skin_ramp="vermilion", hair_ramp="obsidian",
        eye_color=(255, 248, 92), facing=1, scale=1.04, eye_emissive=True,
    )
    # Heavy forged Obsidian War-Helm dome + cheek-plates + molten brow-plate
    helm_dome = [(hx - 11, hy - 4), (hx - 10, hy - 14), (hx, hy - 18), (hx + 10, hy - 14), (hx + 11, hy - 4), (hx + 6, hy - 7), (hx, hy - 5), (hx - 6, hy - 7)]
    c.fill_shaded_polygon(helm_dome, "obsidian", mat=MAT_GOLD, outline=True, metallic=True, bias=0.06)
    c.fill_shaded_polygon([(hx - 11, hy - 4), (hx - 12, hy + 6), (hx - 7, hy + 8), (hx - 8, hy - 3)], "obsidian", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_polygon([(hx + 11, hy - 4), (hx + 12, hy + 6), (hx + 7, hy + 8), (hx + 8, hy - 3)], "obsidian", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_capsule(hx - 9, hy - 7, hx + 9, hy - 7, 1.4, 1.4, "bronze", mat=MAT_GOLD, metallic=True)
    c.px(hx, hy - 10, (255, 224, 72), MAT_EYE_GLOW)
    c.px(hx, hy - 11, (255, 255, 220), MAT_EYE_GLOW)
    # Crisp dark demon snarl with upturned fangs
    c.line(hx - 1, hy + 6, hx + 4, hy + 6, hex_rgb("#3F0B10"), MAT_SKIN)
    c.px(hx - 1, hy + 5, (255, 245, 215), MAT_SKIN)
    c.px(hx + 4, hy + 5, (255, 245, 215), MAT_SKIN)

    c.draw_sparkle_stars([(91, 14, 2), (89, 41, 2), (46, 8, 2), (16, 70, 1)], (255, 216, 108))
    c.apply_elemental_rim_light((255, 142, 42), rim_dir=(0.82, -0.35), strength=0.76, dual=True, rim_color_b=(255, 78, 38))
    c.apply_silhouette_outline(ink=(20, 5, 8), sel_out=True)
    return c


def draw_enemy_sky_guard() -> PixelCanvas:
    """V4 Enemy: 南天金甲卫 — Ornate Ming-Guang golden lamellar armor, red-plumed iron-gold helmet, dragon-crested tower shield & Heavenly Ge polearm."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): South Heaven Gate lapis-gold imperial dawn + Auspicious Cloud Banks & Celestial Halo
    c.fill_sky_gradient(hex_rgb("#0B132C"), hex_rgb("#213869"), hex_rgb("#98773B"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(50, 40, 48, (255, 218, 112), 0.52, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(50, 40, 39, 33, "pale_gold", mat=MAT_BG_DHARMA, spokes=8, alpha=110)
    c.draw_clouds(99, "pale_gold", seed=4.2, count=4, mat=MAT_SKY, alpha=175)

    c.set_fg(True)

    # 2. Imperial Crimson Sentry Cloak + White-Gold Under-Robe & Articulated Lamellar Tassets
    c.draw_drapery_poly(
        [(31, 52), (18, 68), (12, 113), (88, 113), (84, 68), (70, 52)],
        "imperial_red", (50, 52), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold",
    )
    c.draw_drapery_poly(
        [(35, 79), (66, 79), (74, 113), (28, 113)],
        "white_robe", (50, 79), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH, trim_ramp="gold",
    )
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(50 + side * 2, 80), (50 + side * 14, 79), (50 + side * 17, 112), (50 + side * 4, 112)],
            "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, dither=0.08,
        )

    # 3. Refined Ming-Guang Golden Lamellar Armor (精致明光金甲)
    torso = [(31, 53), (43, 47), (57, 47), (69, 53), (64, 80), (37, 80)]
    c.fill_shaded_polygon(torso, "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.08, dither=0.08)
    # Imperial crimson brocade neck-collar
    c.fill_shaded_polygon([(42, 46), (58, 46), (60, 53), (40, 53)], "crimson", mat=MAT_CLOTH, outline=True)
    # Authentic Tang/Song Ming-Guang-Kai: embossed bronze-gold chest plate with central octagonal mirror & golden cord straps!
    c.draw_capsule(41, 53, 59, 73, 1.3, 1.3, "crimson", mat=MAT_CLOTH, outline=False)
    c.draw_capsule(59, 53, 41, 73, 1.3, 1.3, "crimson", mat=MAT_CLOTH, outline=False)
    # Twin beveled antique-gold pectoral shields + central engraved heart-mirror (护心明镜)
    c.fill_shaded_polygon([(38, 55), (47, 56), (47, 67), (39, 66)], "antique_gold", mat=MAT_GOLD, outline=True, metallic=True, bias=0.14)
    c.fill_shaded_polygon([(53, 56), (62, 55), (61, 66), (53, 67)], "antique_gold", mat=MAT_GOLD, outline=True, metallic=True, bias=0.14)
    c.fill_shaded_ellipse(50, 62, 4.8, 4.8, "gold", mat=MAT_GOLD, outline=True, metallic=True, light_bias=0.22)
    c.fill_shaded_ellipse(50, 62, 2.4, 2.4, "silver", mat=MAT_SILVER, outline=True, metallic=True, light_bias=0.28)
    # Dragon pauldrons + gilded imperial waist belt with jade clasp
    c.draw_dragon_pauldron(32, 53, -1, "gold", "silver", MAT_GOLD, scale=1.06)
    c.draw_dragon_pauldron(68, 53, 1, "gold", "silver", MAT_GOLD, scale=1.06)
    c.draw_capsule(36, 79, 65, 79, 2.7, 2.7, "crimson", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(50, 79, 4.4, 3.2, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(50, 79, 2.2, 1.8, "jade", mat=MAT_JADE, outline=False)

    # 4. FOREGROUND RIGHT: HEAVENLY GE HALBERD POLEARM (天兵长戈, A=244..248)!
    c.draw_capsule(68, 58, 80, 58, 4.6, 3.9, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(80, 112, 81, 20, 2.5, 2.5, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    # Vertical spearhead finial + classic Chinese horizontal crescent Ge dagger-axe blade!
    c.draw_blade(81, 22, 81, 4, 4.0, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(232, 246, 255))
    ge_blade = [(80, 21), (63, 21), (67, 28), (80, 29)]
    c.fill_shaded_polygon(ge_blade, "silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True, bias=0.16)
    c.line(64, 21, 80, 21, (245, 252, 255), MAT_WEAPON_EDGE)
    c.fill_shaded_polygon([(77, 19), (85, 19), (86, 30), (77, 30)], "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    # Fluttering crimson silk tassel beneath Ge blade (strictly MAT_FG_CLOTH R=G=B=0)
    c.draw_bezier_ribbon((81, 30), (88, 36), (92, 46), (88, 56), 2.8, 0.9, "crimson", mat=MAT_FG_CLOTH)
    c.draw_hand_grip(80, 58, "skin", MAT_SKIN, angle=-1.52, scale=1.04, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # 5. FOREGROUND LEFT: DRAGON-ENGRAVED GOLDEN TOWER SHIELD (龙纹金盾, A=244..248)!
    shield_outer = [(5, 50), (20, 44), (36, 50), (34, 95), (20, 110), (7, 95)]
    c.fill_shaded_polygon(shield_outer, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.12, dither=0.06)
    shield_inner = [(9, 54), (20, 49), (32, 54), (30, 92), (20, 104), (11, 92)]
    c.fill_shaded_polygon(shield_inner, "antique_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=-0.06, dither=0.08)
    # Embossed Taotie brow band + S-coiled Imperial Golden Dragon relief + Azure Spirit-Crystal Boss!
    c.draw_taotie_band(10, 54, 21, 6, "pale_gold", MAT_WEAPON_GOLD)
    c.draw_bezier_ribbon((12, 65), (29, 63), (11, 85), (28, 93), 2.4, 1.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((28, 65), (12, 74), (29, 82), (14, 95), 1.9, 1.1, "pale_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    # Corner gilded shield rivets
    for rx_s, ry_s in ((10, 53), (31, 53), (11, 92), (30, 92)):
        c.px(rx_s, ry_s, (255, 250, 210), MAT_WEAPON_GOLD)
    c.fill_shaded_ellipse(20.5, 76, 6.4, 6.4, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(20.5, 76, 3.8, 3.8, "azure", mat=MAT_CRYSTAL, outline=True, light_bias=0.24)
    c.px(19, 74, (240, 252, 255), MAT_EMISSIVE)

    # 6. STOIC HEAVENLY GUARD HEAD + RED-PLUMED IRON-GOLD HELMET (红缨铁盔)!
    hx, hy = 50, 36
    # Lush sweeping crimson horsehair helmet plume (红缨, MAT_CLOTH R=G=B=0)
    c.draw_bezier_ribbon((hx, hy - 22), (hx - 8, hy - 26), (hx - 18, hy - 22), (hx - 23, hy - 12), 3.2, 1.2, "crimson", mat=MAT_CLOTH)
    c.draw_bezier_ribbon((hx + 1, hy - 22), (hx + 10, hy - 25), (hx + 19, hy - 19), (hx + 22, hy - 9), 3.0, 1.0, "vermilion", mat=MAT_CLOTH)
    # Iron-silver neck guard (顿项) framing jaw cleanly behind face
    c.fill_shaded_polygon([(hx - 12, hy - 3), (hx + 12, hy - 3), (hx + 14, hy + 12), (hx - 14, hy + 12)], "silver", mat=MAT_SILVER, outline=True, lamellar=True, metallic=True)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="noble_general", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(255, 232, 128), facing=-1, scale=1.02, eye_emissive=True,
    )
    # Refined Iron-Silver Dome Helmet with Gilded Brow-Guard & Spear Finial!
    helm_pts = [(hx - 11, hy - 5), (hx - 10, hy - 14), (hx, hy - 19), (hx + 10, hy - 14), (hx + 11, hy - 5)]
    c.fill_shaded_polygon(helm_pts, "silver", mat=MAT_SILVER, outline=True, metallic=True, bias=0.14)
    c.draw_capsule(hx - 11, hy - 5, hx + 11, hy - 5, 1.8, 1.8, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_polygon([(hx - 3, hy - 18), (hx, hy - 24), (hx + 3, hy - 18)], "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(hx, hy - 10, 2.5, 2.2, "azure", mat=MAT_EYE_GLOW, outline=True)
    c.px(hx, hy - 11, (235, 252, 255), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(81, 5, 2), (20, 74, 2), (50, 12, 2), (65, 22, 1)], (255, 244, 178))
    c.apply_elemental_rim_light((255, 224, 114), rim_dir=(0.82, -0.35), strength=0.72, dual=True, rim_color_b=(122, 212, 255))
    c.apply_silhouette_outline(ink=(14, 14, 28), sel_out=True)
    return c


def draw_enemy_fox_spirit() -> PixelCanvas:
    """V4 Enemy: 青丘妖狐 — Alluring nine-tailed Qingqiu fox enchantress, gracefully fanning gradient spirit tails, gilded crimson gauze robes & fox-fire spirit orb."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Moonlit Qingqiu plum-crimson dreamscape + Enchanted Rose-Violet Glow
    c.fill_sky_gradient(hex_rgb("#14061E"), hex_rgb("#421048"), hex_rgb("#882C5F"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 44, 48, (255, 128, 212), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(100, "lotus_pink", seed=6.1, count=4, mat=MAT_SKY, alpha=145)

    c.set_fg(True)

    # 2. MULTI-LAYERED GRADIENT NINE TAILS FANNING IN LUSH SINUOUS ARCS (多层渐变灵尾扇形展开 — MAT_FUR R=G=B=0!)
    # Helper: draws a tapered, curved fluffy tail with smooth base->mid->tip color gradient!
    def draw_gradient_tail(
        p0: tuple[float, float], p1: tuple[float, float], p2: tuple[float, float], p3: tuple[float, float],
        w_base: float, w_mid: float, ramp_base: str, ramp_tip: str,
    ) -> None:
        # Full sweeping lower-to-mid lush fur body
        c.draw_bezier_ribbon(p0, p1, p2, p3, w_base, 1.4, ramp_base, mat=MAT_FUR, folds=0.14)
        # Smooth upper luminous gradient overlay along the distal 55% of the tail!
        mx = 0.125 * p0[0] + 0.375 * p1[0] + 0.375 * p2[0] + 0.125 * p3[0]
        my = 0.125 * p0[1] + 0.375 * p1[1] + 0.375 * p2[1] + 0.125 * p3[1]
        q1 = ((mx + p2[0]) * 0.5, (my + p2[1]) * 0.5)
        q2 = ((p2[0] + p3[0]) * 0.5, (p2[1] + p3[1]) * 0.5)
        c.draw_bezier_ribbon((mx, my), q1, q2, p3, w_mid, 1.1, ramp_tip, mat=MAT_FUR, outline=False, folds=0.10)

    # Back tier (4 lush sweeping rose-to-peach outer tails fanning dramatically wide!)
    draw_gradient_tail((46, 86), (14, 88), (2, 68), (5, 42), 5.6, 3.8, "lotus_pink", "peach_pink")
    draw_gradient_tail((47, 84), (24, 62), (10, 34), (17, 11), 5.8, 4.0, "lotus_pink", "white_robe")
    draw_gradient_tail((49, 84), (72, 62), (86, 34), (79, 11), 5.8, 4.0, "lotus_pink", "white_robe")
    draw_gradient_tail((50, 86), (82, 88), (94, 68), (91, 42), 5.6, 3.8, "lotus_pink", "peach_pink")

    # Mid-front tier (5 sweeping peach-to-ivory spirit tails framing silhouette in graceful arcs!)
    draw_gradient_tail((46, 90), (14, 98), (3, 86), (4, 64), 5.0, 3.2, "peach_pink", "white_robe")
    draw_gradient_tail((47, 84), (20, 68), (6, 42), (9, 21), 5.4, 3.6, "peach_pink", "white_robe")
    draw_gradient_tail((48, 82), (43, 52), (54, 24), (48, 5), 5.0, 3.2, "peach_pink", "white_robe")
    draw_gradient_tail((49, 84), (76, 68), (90, 42), (87, 21), 5.4, 3.6, "peach_pink", "white_robe")
    draw_gradient_tail((50, 90), (82, 98), (93, 86), (92, 64), 5.0, 3.2, "peach_pink", "white_robe")

    # 3. GILDED CRIMSON GAUZE ROBES (鎏金红纱衣 — cloth/silk strictly MAT_CLOTH/MAT_SILK R=G=B=0!)
    # Flowing translucent rose-gold fairy ribbon arching gently behind shoulders
    c.draw_bezier_ribbon((10, 98), (8, 52), (24, 36), (38, 52), 2.8, 1.4, "peach_pink", mat=MAT_SILK, folds=0.12)
    c.draw_bezier_ribbon((86, 98), (88, 52), (72, 36), (58, 52), 2.8, 1.4, "peach_pink", mat=MAT_SILK, folds=0.12)
    # Flowing dark hair behind shoulders
    c.draw_drapery_poly([(37, 32), (59, 32), (66, 62), (62, 78), (34, 78), (30, 62)], "dark_hair", (48, 34), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    # Billowing pleated crimson-gold silk skirt
    c.draw_drapery_poly([(35, 76), (61, 76), (75, 113), (21, 113)], "imperial_red", (48, 76), fold_count=6.5, fold_depth=0.24, mat=MAT_SILK, trim_ramp="gold", trim_mat=MAT_GOLD)
    # Center pale-gold brocade apron panel
    c.draw_drapery_poly([(43, 78), (53, 78), (56, 113), (40, 113)], "peach_pink", (48, 78), fold_count=3.5, fold_depth=0.14, mat=MAT_SILK, trim_ramp="gold", trim_mat=MAT_GOLD)
    # Graceful V-neck gilded crimson bodice
    c.draw_drapery_poly([(36, 51), (60, 51), (55, 77), (41, 77)], "crimson", (48, 52), fold_count=4.5, fold_depth=0.18, mat=MAT_SILK, bias=0.06)
    c.fill_shaded_polygon([(43, 49), (53, 49), (48, 60)], "skin_pale", mat=MAT_SKIN, outline=False, dither=0.0)
    c.draw_bezier_ribbon((38, 51), (44, 60), (50, 68), (54, 76), 2.1, 1.6, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((58, 51), (52, 60), (46, 68), (42, 76), 2.1, 1.6, "gold", mat=MAT_GOLD, metallic=True)
    # Wide draped translucent rose-crimson gauze sleeves connecting cleanly to raised wrists!
    c.draw_drapery_poly([(37, 52), (19, 60), (19, 84), (36, 76)], "crimson", (26, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_SILK, trim_ramp="gold", trim_mat=MAT_GOLD)
    c.draw_drapery_poly([(59, 52), (77, 60), (77, 84), (59, 76)], "crimson", (68, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_SILK, trim_ramp="gold", trim_mat=MAT_GOLD)
    # Ornate gilded waist-girdle + spirit-jade fox pendant + swaying silk waist-tassels!
    c.draw_capsule(39, 76, 57, 76, 2.4, 2.4, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 76, 3.4, 2.6, "lotus_pink", mat=MAT_CRYSTAL, outline=True)
    c.draw_bezier_ribbon((46, 79), (40, 90), (36, 102), (38, 111), 2.0, 1.0, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((50, 79), (56, 90), (60, 102), (58, 111), 2.0, 1.0, "gold", mat=MAT_GOLD, metallic=True)

    # 4. FOREGROUND LEFT & RIGHT: FOX-FIRE SPIRIT ORB (狐火灵珠, A=244..252)!
    # Left graceful pale wrist emerging naturally from silk sleeve to cradle Fox-Fire Spirit Orb
    c.draw_capsule(27, 68, 22, 63, 2.6, 2.2, "skin_pale", mat=MAT_SKIN, dither=0.0)
    c.fill_shaded_ellipse(21, 61, 3.0, 2.4, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(20, 50, 16, (255, 96, 212), 0.64, mat=MAT_EMISSIVE, rings=4)
    # Swirling spectral fox-fire tongues curling upward around orb
    c.draw_bezier_ribbon((14, 56), (8, 46), (11, 34), (19, 26), 2.5, 0.8, "chaos", mat=MAT_EMISSIVE, outline=False)
    c.draw_bezier_ribbon((26, 56), (31, 46), (28, 35), (22, 28), 2.3, 0.8, "thunder", mat=MAT_EMISSIVE, outline=False, alpha=205)
    c.fill_shaded_ellipse(20, 50, 6.8, 6.8, "chaos", mat=MAT_CRYSTAL, outline=True, light_bias=0.26)
    c.fill_shaded_ellipse(20, 50, 3.6, 3.6, "peach_pink", mat=MAT_EMISSIVE, outline=False, light_bias=0.30)
    c.px(18, 48, (255, 255, 255), MAT_EMISSIVE)
    c.px(19, 48, (255, 240, 255), MAT_EMISSIVE)

    # Right slender hand emerging cleanly from right sleeve, summoning a trailing cyan-rose fox-fire wisp
    c.draw_capsule(69, 68, 74, 62, 2.6, 2.2, "skin_pale", mat=MAT_SKIN, dither=0.0)
    c.fill_shaded_ellipse(75, 60, 3.0, 2.4, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(77, 49, 11, (148, 224, 255), 0.52, mat=MAT_EMISSIVE, rings=3)
    c.fill_shaded_polygon([(77, 55), (72, 48), (77, 37), (82, 48)], "thunder", mat=MAT_EMISSIVE, outline=True)
    c.px(77, 48, (255, 255, 255), MAT_EMISSIVE)

    # 5. ALLURING QINGQIU FOX HEAD + FLUFFY FOX EARS + GOLDEN HAIRPINS!
    hx, hy = 48, 38
    # Sculpted upright furry white-and-blush fox ears (MAT_FUR strictly R=G=B=0)
    c.fill_shaded_polygon([(hx - 11, hy - 5), (hx - 16, hy - 23), (hx - 2, hy - 11)], "white_robe", mat=MAT_FUR, outline=True, bias=0.10)
    c.fill_shaded_polygon([(hx - 10, hy - 8), (hx - 13, hy - 18), (hx - 5, hy - 11)], "peach_pink", mat=MAT_FUR, outline=False)
    c.fill_shaded_polygon([(hx + 11, hy - 5), (hx + 16, hy - 23), (hx + 2, hy - 11)], "white_robe", mat=MAT_FUR, outline=True, bias=0.10)
    c.fill_shaded_polygon([(hx + 10, hy - 8), (hx + 13, hy - 18), (hx + 5, hy - 11)], "peach_pink", mat=MAT_FUR, outline=False)
    # Alluring goddess face with luminous magenta fox-eyes & cinnabar forehead petal!
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(255, 92, 192), facing=-1, scale=1.02, forehead_mark="lotus_red", eye_emissive=True,
    )
    # Ornate gilded floral hairpin & pearl drop at brow
    c.draw_capsule(hx - 13, hy - 11, hx + 13, hy - 13, 1.1, 1.1, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(hx, hy - 11, 3.8, 2.4, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(hx, hy - 11, (255, 112, 198), MAT_EYE_GLOW)
    c.fill_shaded_ellipse(hx - 13, hy - 11, 1.9, 1.9, "peach_pink", mat=MAT_EMISSIVE, outline=False)
    c.fill_shaded_ellipse(hx + 13, hy - 13, 1.9, 1.9, "peach_pink", mat=MAT_EMISSIVE, outline=False)

    c.draw_sparkle_stars([(20, 32, 2), (77, 39, 2), (48, 8, 2), (14, 15, 1), (82, 15, 1)], (255, 212, 245))
    c.apply_elemental_rim_light((255, 128, 214), rim_dir=(-0.82, -0.32), strength=0.72, dual=True, rim_color_b=(255, 218, 122))
    c.apply_silhouette_outline(ink=(22, 6, 26), sel_out=True)
    return c


def draw_enemy_thunder_warden() -> PixelCanvas:
    """V4 Enemy: 雷部神卫 — Arc-infused celestial armor, fierce Thunder-God war mask, 6 orbiting Thunder Drums & crackling Twin Thunder Hammers."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Celestial Thunder Palace storm-indigo sky + Branching Lightning & Storm Halo
    c.fill_sky_gradient(hex_rgb("#05091E"), hex_rgb("#14255A"), hex_rgb("#225285"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 46, 48, (96, 212, 255), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_jagged_crack([(6, 6), (17, 20), (11, 35), (20, 48)], 1.1, "thunder", glow_col=(110, 224, 255), mat=MAT_BG_DHARMA)
    c.draw_jagged_crack([(90, 6), (79, 20), (85, 35), (76, 48)], 1.1, "thunder", glow_col=(110, 224, 255), mat=MAT_BG_DHARMA)

    c.set_fg(True)

    # 2. SIX ORBITING THUNDER DRUMS (环绕六面雷鼓) IN WIDE UPPER CELESTIAL ARCH (ZERO OVERLAP WITH HAMMERS)!
    c.draw_bagua_halo(48, 42, 38, 33, "thunder", mat=MAT_AURA_HOLO, spokes=6, alpha=165)
    drum_coords = [
        (11, 46), (16, 24), (32, 10),
        (64, 10), (80, 24), (85, 46),
    ]
    for dx, dy in drum_coords:
        c.draw_radial_glow(dx, dy, 9.5, (108, 224, 255), 0.36, mat=MAT_EMISSIVE, rings=2)
        c.fill_shaded_ellipse(dx, dy, 6.2, 6.2, "gold", mat=MAT_GOLD, outline=True, metallic=True, light_bias=0.14)
        c.fill_shaded_ellipse(dx, dy, 4.0, 4.0, "indigo", mat=MAT_SILVER, outline=True)
        # Luminous electric thunder-sigil center on each drumhead
        c.fill_shaded_ellipse(dx, dy, 2.1, 2.1, "thunder", mat=MAT_EMISSIVE, outline=False)
        c.px(dx, dy, (255, 255, 255), MAT_EMISSIVE)

    # 3. ARC-INFUSED CELESTIAL THUNDER ARMOR (电弧天甲)
    # Flowing storm-indigo battle cape & pleated war-skirt (MAT_CLOTH strictly R=G=B=0)
    c.draw_drapery_poly(
        [(28, 54), (16, 72), (10, 113), (86, 113), (80, 72), (68, 54)],
        "indigo", (48, 54), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="thunder",
    )
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(48 + side * 2, 80), (48 + side * 14, 79), (48 + side * 17, 112), (48 + side * 4, 112)],
            "silver", mat=MAT_SILVER, outline=True, lamellar=True, metallic=True, dither=0.08,
        )
    # Broad armored torso in gleaming silver-indigo lamellar plate with glowing electric arc-veins!
    torso = [(29, 53), (41, 47), (55, 47), (67, 53), (62, 80), (34, 80)]
    c.fill_shaded_polygon(torso, "silver", mat=MAT_SILVER, outline=True, lamellar=True, metallic=True, bias=0.06, dither=0.08)
    c.fill_shaded_polygon([(41, 46), (55, 46), (58, 53), (38, 53)], "indigo", mat=MAT_CLOTH, outline=True)
    # Electric arc conduits etched across chestplate into glowing Thunder Core!
    c.draw_jagged_crack([(33, 56), (40, 62), (48, 63), (56, 62), (63, 56)], 1.0, "thunder", glow_col=(110, 232, 255), mat=MAT_EMISSIVE)
    c.fill_shaded_ellipse(48, 63, 5.4, 5.0, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(48, 63, 3.0, 2.8, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.px(48, 63, (255, 255, 255), MAT_EMISSIVE)
    # Ornate silver-gold thunder pauldrons + gilded belt
    c.draw_dragon_pauldron(30, 53, -1, "silver", "gold", MAT_SILVER, scale=1.04)
    c.draw_dragon_pauldron(66, 53, 1, "silver", "gold", MAT_SILVER, scale=1.04)
    c.draw_capsule(34, 79, 62, 79, 2.6, 2.6, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 79, 4.0, 3.0, "thunder", mat=MAT_CRYSTAL, outline=True)

    # 4. FOREGROUND TWIN CRACKLING THUNDER HAMMERS (雷电双锤 — CLEANLY SEPARATED FROM PAULDRONS, A=244..252)!
    # Left armored arm extending cleanly outward-down, swinging octagonal Thunder Hammer forward-left!
    c.draw_capsule(29, 59, 21, 74, 4.3, 3.4, "indigo", mat=MAT_SILVER, metallic=True)
    c.draw_capsule(27, 94, 15, 67, 2.4, 2.4, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    lhx, lhy = 13, 66
    c.draw_radial_glow(lhx, lhy, 13, (118, 234, 255), 0.54, mat=MAT_EMISSIVE, rings=3)
    c.fill_shaded_polygon(
        [(lhx - 8, lhy - 5), (lhx + 1, lhy - 9), (lhx + 9, lhy - 3), (lhx + 7, lhy + 6), (lhx - 3, lhy + 9), (lhx - 10, lhy + 3)],
        "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.14,
    )
    c.fill_shaded_polygon(
        [(lhx - 5, lhy - 3), (lhx + 1, lhy - 5), (lhx + 5, lhy - 1), (lhx + 4, lhy + 4), (lhx - 2, lhy + 5), (lhx - 6, lhy + 1)],
        "silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True,
    )
    c.fill_shaded_ellipse(lhx, lhy, 3.0, 3.0, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.px(lhx, lhy, (255, 255, 255), MAT_EMISSIVE)
    c.draw_hand_grip(21, 78, "silver", MAT_SILVER, angle=-2.0, scale=1.00, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # Right armored arm wielding matching Thunder Hammer boldly outward-right!
    c.draw_capsule(67, 59, 75, 74, 4.3, 3.4, "indigo", mat=MAT_SILVER, metallic=True)
    c.draw_capsule(69, 94, 81, 67, 2.4, 2.4, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    rhx, rhy = 83, 66
    c.draw_radial_glow(rhx, rhy, 13, (118, 234, 255), 0.54, mat=MAT_EMISSIVE, rings=3)
    c.fill_shaded_polygon(
        [(rhx - 9, rhy - 3), (rhx - 1, rhy - 9), (rhx + 8, rhy - 5), (rhx + 10, rhy + 3), (rhx + 3, rhy + 9), (rhx - 7, rhy + 6)],
        "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.14,
    )
    c.fill_shaded_polygon(
        [(rhx - 5, rhy - 1), (rhx - 1, rhy - 5), (rhx + 5, rhy - 3), (rhx + 6, rhy + 1), (rhx + 2, rhy + 5), (rhx - 4, rhy + 4)],
        "silver", mat=MAT_WEAPON_SILVER, outline=True, metallic=True,
    )
    c.fill_shaded_ellipse(rhx, rhy, 3.0, 3.0, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.px(rhx, rhy, (255, 255, 255), MAT_EMISSIVE)
    c.draw_hand_grip(75, 78, "silver", MAT_SILVER, angle=-1.14, scale=1.00, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # Live crackling lightning arc surging between both Thunder Hammers across the chest!
    c.draw_jagged_crack([(lhx + 6, lhy + 1), (32, 71), (48, 64), (64, 71), (rhx - 6, rhy + 1)], 1.1, "thunder", glow_col=(128, 240, 255), mat=MAT_EMISSIVE)

    # 5. FIERCE SCULPTED THUNDER-GOD WAR MASK (雷公面罩) & STORM HELMET!
    hx, hy = 48, 36
    # Dark indigo-silver war-helm neck mantle behind mask
    c.draw_drapery_poly([(hx - 12, hy - 6), (hx + 12, hy - 6), (hx + 15, hy + 13), (hx - 15, hy + 13)], "indigo", (hx, hy - 4), fold_count=4.5, fold_depth=0.16, mat=MAT_CLOTH)
    # Angular faceted dark-steel & silver Lei-Gong Demon-General War Mask!
    mask_face = [(hx - 9, hy - 8), (hx, hy - 11), (hx + 9, hy - 8), (hx + 10, hy + 2), (hx + 6, hy + 10), (hx, hy + 12), (hx - 6, hy + 10), (hx - 10, hy + 2)]
    c.fill_shaded_polygon(mask_face, "indigo", mat=MAT_SILVER, outline=True, metallic=True, bias=0.06)
    # Recessed dark eye-visor band so glowing thunder-eyes pierce dramatically!
    c.fill_shaded_polygon([(hx - 9, hy - 4), (hx + 9, hy - 4), (hx + 8, hy + 1), (hx - 8, hy + 1)], "ink_black", mat=MAT_SILVER, outline=False)
    # Fierce swept golden winged brow-ridge & sharp metallic Lei-Gong cheek-fang jawplate!
    c.fill_shaded_polygon([(hx - 11, hy - 5), (hx - 3, hy - 2), (hx, hy - 6), (hx + 3, hy - 2), (hx + 11, hy - 5), (hx + 9, hy - 9), (hx, hy - 8), (hx - 9, hy - 9)], "gold", mat=MAT_GOLD, outline=True, metallic=True)
    # Sharp sculpted silver-gold angular beak-jaw guard with vented breath-slits
    c.fill_shaded_polygon([(hx - 7, hy + 2), (hx, hy + 0), (hx + 7, hy + 2), (hx + 5, hy + 9), (hx, hy + 11), (hx - 5, hy + 9)], "silver", mat=MAT_SILVER, outline=True, metallic=True, bias=0.14)
    c.fill_shaded_polygon([(hx - 2, hy + 0), (hx + 2, hy + 0), (hx + 1, hy + 6), (hx, hy + 8), (hx - 1, hy + 6)], "gold", mat=MAT_GOLD, outline=False, metallic=True)
    c.line(hx - 4, hy + 6, hx - 2, hy + 7, (12, 16, 36), MAT_SILVER)
    c.line(hx + 2, hy + 7, hx + 4, hy + 6, (12, 16, 36), MAT_SILVER)
    # Blazing electric gold-white eyes locked to mask depth (MAT_EYE_GLOW A=154)!
    for side in (-1, 1):
        ex = hx + side * 4
        c.px(ex - side, hy - 2, (255, 255, 232), MAT_EYE_GLOW)
        c.px(ex, hy - 2, (255, 240, 88), MAT_EYE_GLOW)
        c.px(ex + side, hy - 2, (118, 236, 255), MAT_EYE_GLOW)
        c.px(ex, hy - 1, (255, 224, 90), MAT_EYE_GLOW)
    # Pointed Storm-Crown Helmet crest with glowing thunder crystal!
    c.draw_crown(hx, hy - 8, 17, 11, "silver", gem_col=(112, 236, 255), style="helmet")
    c.draw_bezier_ribbon((hx - 8, hy - 10), (hx - 13, hy - 15), (hx - 15, hy - 12), (hx - 11, hy - 7), 1.8, 0.8, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((hx + 8, hy - 10), (hx + 13, hy - 15), (hx + 15, hy - 12), (hx + 11, hy - 7), 1.8, 0.8, "gold", mat=MAT_GOLD, metallic=True)

    c.draw_sparkle_stars([(32, 10, 2), (64, 10, 2), (48, 63, 2), (13, 57, 1), (83, 57, 1)], (178, 244, 255))
    c.apply_elemental_rim_light((104, 232, 255), rim_dir=(0.82, -0.35), strength=0.76, dual=True, rim_color_b=(255, 222, 112))
    c.apply_silhouette_outline(ink=(8, 12, 28), sel_out=True)
    return c


def draw_enemy_chaos_fiend() -> PixelCanvas:
    """V4 Enemy: 混沌魔灵 — Abyssal star-etched obsidian rhombus monolith, 3 flowing violet-gold demon eyes & orbiting shattered void rune shards."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Primordial Abyssal Void + Cosmic Rift Glow & Astral Chaos Ring
    c.fill_sky_gradient(hex_rgb("#06020E"), hex_rgb("#1E0730"), hex_rgb("#420E3C"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 54, 50, (220, 62, 188), 0.62, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(48, 54, 43, 38, "chaos", mat=MAT_AURA_HOLO, spokes=8, alpha=165)
    # Subtle swirling void mist rings in backdrop
    c.draw_bezier_ribbon((6, 94), (24, 108), (72, 108), (90, 94), 3.0, 1.4, "violet", mat=MAT_BG_DHARMA, outline=False, alpha=155)
    c.draw_bezier_ribbon((10, 16), (30, 5), (66, 5), (86, 16), 2.6, 1.2, "chaos", mat=MAT_BG_DHARMA, outline=False, alpha=145)

    c.set_fg(True)

    # 2. ABYSSAL STAR-ETCHED OBSIDIAN RHOMBUS MONOLITH (深渊星纹黑曜菱碑)!
    mono_outer = [(48, 9), (75, 42), (79, 56), (66, 92), (48, 106), (30, 92), (17, 56), (21, 42)]
    c.fill_shaded_polygon(mono_outer, "obsidian", mat=MAT_SILVER, outline=True, metallic=True, bias=-0.06, dither=0.06)

    # Crisp 3D Architectural Bevel Facets (lit left-upper bevel vs deep abyssal right-lower shadow bevel!)
    c.fill_shaded_polygon([(48, 9), (21, 42), (30, 46), (48, 21)], "obsidian", mat=MAT_SILVER, outline=True, metallic=True, bias=0.22)
    c.fill_shaded_polygon([(48, 9), (75, 42), (66, 46), (48, 21)], "ink_black", mat=MAT_SILVER, outline=True, metallic=True, bias=-0.10)
    c.fill_shaded_polygon([(17, 56), (30, 92), (37, 84), (27, 56)], "obsidian", mat=MAT_SILVER, outline=True, metallic=True, bias=0.10)
    c.fill_shaded_polygon([(79, 56), (66, 92), (59, 84), (69, 56)], "ink_black", mat=MAT_SILVER, outline=True, metallic=True, bias=-0.18)

    # Gilded-obsidian ritual relief trims & etched glowing abyssal starlight constellation veins!
    c.draw_capsule(48, 9, 48, 21, 1.4, 1.4, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(48, 93, 48, 106, 1.4, 1.4, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_jagged_crack([(24, 45), (30, 50), (26, 62), (33, 76)], 0.9, "violet", glow_col=(188, 92, 255), mat=MAT_EMISSIVE)
    c.draw_jagged_crack([(72, 45), (66, 50), (70, 62), (63, 76)], 0.9, "violet", glow_col=(188, 92, 255), mat=MAT_EMISSIVE)
    # Fine etched constellation lines connecting luminous star-nodes on obsidian facets!
    c.line(33, 30, 39, 23, hex_rgb("#9B68D8"), MAT_EMISSIVE)
    c.line(33, 30, 27, 39, hex_rgb("#9B68D8"), MAT_EMISSIVE)
    c.line(63, 30, 57, 23, hex_rgb("#9B68D8"), MAT_EMISSIVE)
    c.line(63, 30, 69, 39, hex_rgb("#9B68D8"), MAT_EMISSIVE)
    for sx, sy, col in (
        (33, 30, CHAOS_IRID_GOLD), (39, 23, CHAOS_IRID_CYAN), (63, 30, CHAOS_IRID_CYAN), (57, 23, CHAOS_IRID_GOLD),
        (25, 53, CHAOS_IRID_VIOLET), (71, 53, CHAOS_IRID_GOLD),
        (31, 79, CHAOS_IRID_CYAN), (65, 79, CHAOS_IRID_VIOLET),
        (48, 16, CHAOS_STAR_WHITE), (48, 98, CHAOS_IRID_GOLD),
    ):
        c.px(sx, sy, col, MAT_EMISSIVE)

    # Recessed central Chaos Rift Chamber housing the Three Flowing Demon Eyes!
    rift_inner = [(48, 20), (67, 46), (69, 56), (59, 84), (48, 94), (37, 84), (27, 56), (29, 46)]
    c.fill_shaded_polygon(rift_inner, "chaos", mat=MAT_CRYSTAL, outline=True, folds=0.16, bias=-0.06)
    # Swirling violet-gold astral currents inside the rift
    c.draw_bezier_ribbon((36, 36), (60, 44), (36, 64), (60, 74), 1.8, 1.2, "violet", mat=MAT_EMISSIVE, outline=False, alpha=175)
    c.draw_bezier_ribbon((60, 36), (36, 46), (60, 64), (36, 74), 1.6, 1.0, "pale_gold", mat=MAT_EMISSIVE, outline=False, alpha=160)

    # 3. THREE VIOLET-GOLD FLOWING DEMON EYES (紫金流转三魔瞳 — High-Contrast Abyssal Eyelids + Violet-Gold Irises)!
    eyes_spec = [
        (48, 36, 7.6, 3.6, 1.0),   # Upper vigilant eye
        (48, 55, 10.8, 5.4, 1.25), # Grand sovereign center eye
        (48, 74, 7.4, 3.5, 1.0),   # Lower abyssal eye
    ]
    for ex, ey, erx, ery, sc in eyes_spec:
        # Gilded-obsidian outer eye bezel + crisp dark-void shadow socket for razor contrast
        c.fill_shaded_polygon(
            [(ex - erx - 2.5, ey), (ex, ey - ery - 2.2), (ex + erx + 2.5, ey), (ex, ey + ery + 2.2)],
            "gold", mat=MAT_GOLD, outline=True, metallic=True, bias=0.10,
        )
        c.fill_shaded_ellipse(ex, ey, erx + 0.8, ery + 0.8, "ink_black", mat=MAT_CRYSTAL, outline=False)
        # Violet-magenta luminous sclera -> molten amber-gold inner iris -> vertical abyssal slit pupil!
        c.draw_radial_glow(ex, ey, erx * 1.45, (255, 178, 72), 0.42, mat=MAT_EMISSIVE, rings=2)
        c.fill_shaded_ellipse(ex, ey, erx, ery, "violet", mat=MAT_EMISSIVE, outline=True, light_bias=0.14)
        c.fill_shaded_ellipse(ex, ey, erx * 0.62, ery * 0.82, "flame", mat=MAT_EMISSIVE, outline=False, light_bias=0.28)
        # Razor vertical slit-pupil in deep void-black framed by white-gold starlight glint!
        ph = max(2, int(round(ery * 0.85)))
        c.line(ex, ey - ph, ex, ey + ph, (14, 4, 24), MAT_CRYSTAL)
        c.px(ex - 1, ey - 1, (255, 255, 245), MAT_EMISSIVE)
        c.px(ex + 1, ey, CHAOS_IRID_GOLD, MAT_EMISSIVE)
        if sc > 1.1:
            c.px(ex - 2, ey - 1, (255, 240, 175), MAT_EMISSIVE)
            c.px(ex + 2, ey + 1, CHAOS_IRID_VIOLET, MAT_EMISSIVE)

    # 4. FOREGROUND ORBITING SHATTERED VOID RUNE SHARDS (环绕碎裂虚空符片, A=244..252)!
    shards = [
        (12, 26, 6.0, 11.0, -0.25, CHAOS_IRID_VIOLET),
        (84, 25, 6.0, 11.0, 0.25, CHAOS_IRID_GOLD),
        (8, 58, 5.2, 10.5, 0.12, CHAOS_IRID_CYAN),
        (88, 57, 5.2, 10.5, -0.12, CHAOS_IRID_VIOLET),
        (15, 88, 5.8, 10.0, 0.30, CHAOS_IRID_GOLD),
        (81, 88, 5.8, 10.0, -0.30, CHAOS_IRID_CYAN),
    ]
    for sx, sy, sw, sh, tilt, rune_col in shards:
        # Subtle void-tether energy filament linking shard to monolith
        c.draw_bezier_ribbon((sx, sy), ((sx + 48) * 0.5, sy - 4), ((sx + 48) * 0.5, sy + 4), (48 + (sx - 48) * 0.52, sy), 1.0, 0.6, "chaos", mat=MAT_EMISSIVE, outline=False, alpha=145)
        # Beveled obsidian rune shard with gleaming gold edge & glowing rune glyph strokes
        dx_t = math.sin(tilt) * sh * 0.45
        pts = [
            (sx + dx_t, sy - sh),
            (sx + sw, sy - 1),
            (sx - dx_t, sy + sh),
            (sx - sw, sy + 1),
        ]
        c.fill_shaded_polygon(pts, "obsidian", mat=MAT_WEAPON_GOLD, outline=True, metallic=True, bias=0.14)
        # Inner glowing void-crystal rune inlay
        inner_pts = [
            (sx + dx_t * 0.5, sy - sh * 0.55),
            (sx + sw * 0.52, sy),
            (sx - dx_t * 0.5, sy + sh * 0.55),
            (sx - sw * 0.52, sy),
        ]
        c.fill_shaded_polygon(inner_pts, "chaos", mat=MAT_WEAPON_FIRE, outline=False, bias=0.18)
        # Crisp 1px arcane talisman glyph strokes on shard face
        c.line(int(round(sx)), int(round(sy - sh * 0.35)), int(round(sx)), int(round(sy + sh * 0.35)), rune_col, MAT_EMISSIVE)
        c.line(int(round(sx - 2)), int(round(sy - 1)), int(round(sx + 2)), int(round(sy - 1)), CHAOS_STAR_WHITE, MAT_EMISSIVE)

    c.draw_sparkle_stars([(48, 8, 3), (12, 26, 2), (84, 25, 2), (8, 58, 1), (88, 57, 1), (48, 105, 2)], CHAOS_IRID_GOLD)
    c.apply_elemental_rim_light((245, 96, 208), rim_dir=(0.82, -0.35), strength=0.76, dual=True, rim_color_b=(255, 206, 98))
    c.apply_silhouette_outline(ink=(12, 4, 20), sel_out=True)
    return c


# ==============================================================================
# 16 NEW V4 COLLECTOR-GRADE PLAYABLE DEITIES
#   Martial (5):  xingtian / huang_feihu / jinling_shengmu / weihu / deng_chanyu
#   Immortal (6): luya / hong_haier / tieshan / taiyi / shen_gongbao / longji
#   Mystic (5):   laojun / fuxi / guanyin / zhenyuan / xiwangmu
# ==============================================================================

def draw_xingtian() -> PixelCanvas:
    """V4 New (Martial): 舞戚战神刑天 — Headless primordial war-god! Blazing neck-aura, chest-eyes, fanged navel-mouth, Taotie Shield 'Gan' & Flaming Axe 'Qi'."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Scorched Changyang Mountain volcanic amber-crimson battlefield + War-Totem Ring
    c.fill_sky_gradient(hex_rgb("#190509"), hex_rgb("#5A1311"), hex_rgb("#9E3D14"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(49, 34, 48, (255, 118, 36), 0.62, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(49, 44, 41, 34, "flame", mat=MAT_BG_DHARMA, spokes=8, alpha=130)
    c.draw_clouds(100, "vermilion", seed=7.1, count=4, mat=MAT_SKY, alpha=170)

    c.set_fg(True)

    # 2. Roaring Undying Battle-Spirit Flame Crown erupting where Xingtian's head once stood!
    for fx, fy, w0, h_off in ((43, 29, 3.6, 18), (49, 27, 4.4, 22), (55, 29, 3.6, 17), (37, 32, 2.8, 12), (61, 32, 2.8, 12)):
        c.draw_bezier_ribbon(
            (fx, fy), (fx - 3, fy - h_off * 0.45), (fx + 3, fy - h_off * 0.78), (fx, fy - h_off),
            w0, 0.7, "flame", mat=MAT_WEAPON_FIRE, outline=False, dither=0.06,
        )
    c.draw_radial_glow(49, 22, 16, (255, 185, 58), 0.50, mat=MAT_EMISSIVE, rings=4)

    # 3. MONUMENTAL HEADLESS PRIMORDIAL TITAN TORSO (太古无首战神 — Athletic V-Taper Musculature, ZERO flat cardboard slab!)
    torso = [(18, 44), (31, 32), (67, 32), (80, 44), (72, 66), (64, 86), (34, 86), (26, 66)]
    c.fill_shaded_polygon(torso, "titan_skin", mat=MAT_SKIN, outline=True, bias=0.02, dither=0.05, grad_strength=0.34)
    # Muscular trapezius ridges sweeping smoothly into blazing neck-ring!
    c.fill_shaded_ellipse(49, 31, 9.2, 3.8, "flame", mat=MAT_EMISSIVE, outline=True, light_bias=0.22)
    c.fill_shaded_ellipse(49, 31, 5.0, 2.0, "pale_gold", mat=MAT_EMISSIVE, outline=False)
    # Huge sculpted deltoids & curved athletic pectorals
    c.fill_shaded_ellipse(22, 46, 9.8, 8.8, "titan_skin", mat=MAT_SKIN, outline=True, light_bias=0.10, dither=0.04)
    c.fill_shaded_ellipse(76, 46, 9.8, 8.8, "titan_skin", mat=MAT_SKIN, outline=True, light_bias=-0.04, dither=0.04)
    c.fill_shaded_ellipse(38, 51, 10.6, 8.0, "titan_skin", mat=MAT_SKIN, outline=True, light_bias=0.12, dither=0.04)
    c.fill_shaded_ellipse(60, 51, 10.6, 8.0, "titan_skin", mat=MAT_SKIN, outline=True, light_bias=-0.02, dither=0.04)
    # Carved ancient glowing Taigu stone war-tattoos on shoulders & sternum!
    for rx, ry in ((20, 44), (78, 44), (49, 39)):
        c.px(rx, ry - 2, (255, 224, 108), MAT_EYE_GLOW)
        c.px(rx - 1, ry, (255, 165, 58), MAT_EYE_GLOW)
        c.px(rx + 1, ry, (255, 165, 58), MAT_EYE_GLOW)
        c.px(rx, ry + 2, (220, 118, 38), MAT_EYE_GLOW)

    # 4. ICONIC CHEST FACE: 双乳为目 (Fierce Slanted Blazing War-God Chest-Eyes) & 肚脐为口 (Terrifying Roaring Fanged Navel-Mouth)!
    for side in (-1, 1):
        ex = 49 + side * 11
        ey = 51
        # Fierce angry brow ridges sloping DOWNWARD INWARD (\ /) for intimidating War God glare!
        c.draw_capsule(ex + side * 6, ey - 6, ex - side * 5, ey - 2, 1.5, 1.3, "crimson", mat=MAT_SKIN, outline=False)
        c.fill_shaded_polygon(
            [(ex - side * 5, ey + 1), (ex, ey - 3), (ex + side * 5, ey - 1), (ex + side * 2, ey + 3), (ex - side * 3, ey + 3)],
            "ink_black", mat=MAT_SKIN, outline=True,
        )
        c.px(ex - side, ey, (255, 255, 240), MAT_EYE_GLOW)
        c.px(ex, ey, (255, 228, 72), MAT_EYE_GLOW)
        c.px(ex + side, ey, (255, 128, 32), MAT_EYE_GLOW)
        c.px(ex, ey + 1, (255, 188, 52), MAT_EYE_GLOW)
    # Wide Fierce Snarling Battle-Cry Navel-Mouth with sharp curved fangs & glowing inner rage!
    mouth_poly = [(35, 69), (42, 65), (49, 67), (56, 65), (63, 69), (59, 78), (49, 80), (39, 78)]
    c.fill_shaded_polygon(mouth_poly, "ink_black", mat=MAT_SKIN, outline=True, dither=0.0)
    c.fill_shaded_ellipse(49, 74, 8.5, 3.2, "crimson", mat=MAT_EMISSIVE, outline=False)
    for fx in (39, 43, 49, 55, 59):
        c.px(fx, 67, (255, 252, 240), MAT_SKIN)
        c.px(fx, 68, (255, 242, 212), MAT_SKIN)
    for fx in (41, 46, 52, 57):
        c.px(fx, 77, (255, 252, 240), MAT_SKIN)
        c.px(fx, 76, (255, 238, 200), MAT_SKIN)

    # Rugged Ancient Beast-Pelt Battle Kilt & Heavy Bronze Taotie Belt
    c.draw_drapery_poly([(28, 85), (70, 85), (78, 113), (20, 113)], "earth", (49, 85), fold_count=6.0, fold_depth=0.24, mat=MAT_FUR, trim_ramp="bronze", trim_mat=MAT_BRONZE)
    c.draw_capsule(27, 86, 71, 86, 3.2, 3.2, "bronze", mat=MAT_BRONZE, metallic=True)
    c.fill_shaded_ellipse(49, 86, 5.2, 3.6, "gold", mat=MAT_GOLD, outline=True, metallic=True)

    # 5. FOREGROUND LEFT: MASSIVE ANCIENT BRONZE-STONE WAR SHIELD 'GAN' (巨盾「干」) WITH TAOTIE RELIEF!
    c.draw_capsule(22, 50, 16, 66, 5.4, 4.4, "titan_skin", mat=MAT_SKIN, dither=0.04)
    shield_pts = [(3, 44), (27, 41), (30, 88), (17, 106), (3, 94)]
    c.fill_shaded_polygon(shield_pts, "bronze", mat=MAT_WEAPON_GOLD, outline=True, bias=0.06, metallic=True, dither=0.08)
    c.draw_taotie_band(7, 50, 18, 10, "antique_gold", MAT_WEAPON_GOLD)
    # Sculpted fierce Taotie beast eyes & ridge on shield face!
    c.fill_shaded_polygon([(7, 65), (25, 65), (23, 82), (16, 89), (9, 82)], "antique_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.px(12, 72, (255, 198, 65), MAT_EMISSIVE)
    c.px(20, 72, (255, 198, 65), MAT_EMISSIVE)
    c.draw_capsule(3, 44, 27, 41, 1.8, 1.8, "gold", mat=MAT_WEAPON_GOLD, metallic=True)

    # 6. FOREGROUND RIGHT: COLOSSAL FLAMING BATTLE-AXE 'QI' (重斧「戚」) RAISED TO CLEAVE!
    c.draw_capsule(75, 50, 80, 62, 5.4, 4.4, "titan_skin", mat=MAT_SKIN, dither=0.04)
    c.draw_capsule(74, 108, 80, 18, 3.0, 3.0, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    axe_blade = [(78, 18), (64, 8), (82, 4), (95, 16), (94, 42), (82, 52), (72, 40)]
    c.fill_shaded_polygon(axe_blade, "obsidian", mat=MAT_WEAPON_GOLD, outline=True, bias=0.08, metallic=True)
    c.draw_bezier_ribbon((84, 5), (95, 17), (94, 41), (82, 51), 2.5, 2.5, "flame", mat=MAT_WEAPON_FIRE, outline=False)
    c.draw_bezier_ribbon((85, 6), (95, 18), (94, 40), (83, 50), 1.1, 1.1, "pale_gold", mat=MAT_WEAPON_EDGE, outline=False)
    c.draw_hand_grip(79, 64, "titan_skin", MAT_SKIN, angle=-1.55, scale=1.16)

    brocade.xingtian(c)
    c.draw_sparkle_stars([(49, 10, 2), (91, 15, 2), (88, 45, 2), (16, 46, 1)], (255, 218, 98))
    c.apply_elemental_rim_light((255, 138, 42), rim_dir=(0.82, -0.35), strength=0.76, dual=True, rim_color_b=(255, 212, 78))
    c.apply_silhouette_outline(ink=(22, 6, 10), sel_out=True)
    return c


def draw_huang_feihu() -> PixelCanvas:
    """V4 New (Martial): 镇国武成王黄飞虎 — Golden lamellar armor, imperial red cloak, tiger-head pauldrons, Tilu Spear & phantom Five-Color Bull horns."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Blazing Five-Passes golden-crimson sunset + Ethereal Five-Color Divine Bull Horns Silhouette!
    c.fill_sky_gradient(hex_rgb("#1E0912"), hex_rgb("#681C18"), hex_rgb("#C47222"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 42, 48, (255, 206, 82), 0.58, mat=MAT_BG_GLOW, rings=6)
    # Iconic translucent Five-Color Divine Bull spirit head & horns looming heroically behind shoulders (A=46, G=220)!
    c.fill_shaded_polygon([(28, 22), (48, 15), (68, 22), (62, 48), (34, 48)], "jade", mat=MAT_BG_DHARMA, outline=False, alpha=88)
    c.draw_bezier_ribbon((32, 46), (10, 34), (4, 16), (17, 7), 5.6, 1.4, "jade", mat=MAT_BG_DHARMA, outline=False, alpha=170)
    c.draw_bezier_ribbon((64, 46), (86, 34), (92, 16), (79, 7), 5.6, 1.4, "azure", mat=MAT_BG_DHARMA, outline=False, alpha=170)
    c.draw_bezier_ribbon((33, 45), (12, 34), (7, 17), (18, 9), 2.2, 0.7, "pale_gold", mat=MAT_BG_DHARMA, outline=False, alpha=190)
    c.draw_bezier_ribbon((63, 45), (84, 34), (89, 17), (78, 9), 2.2, 0.7, "pale_gold", mat=MAT_BG_DHARMA, outline=False, alpha=190)

    c.set_fg(True)

    # 2. Billowing Imperial-Red Martial Prince War-Cloak (红袍)
    c.draw_drapery_poly([(30, 52), (10, 68), (2, 113), (94, 113), (86, 68), (66, 52)], "imperial_red", (48, 52), fold_count=7.0, fold_depth=0.25, mat=MAT_CLOTH, trim_ramp="gold")

    # 3. Gleaming Imperial Gold Fish-Scale Armor (镇国金甲) + Fierce Sculpted Tiger-Head Shoulder Pauldrons (虎头肩吞)!
    c.draw_drapery_poly([(32, 80), (64, 80), (74, 113), (22, 113)], "crimson", (48, 80), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
    for side in (-1, 1):
        c.fill_shaded_polygon(
            [(48 + side * 2, 81), (48 + side * 14, 80), (48 + side * 18, 112), (48 + side * 4, 112)],
            "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, dither=0.08,
        )
    torso = [(30, 54), (42, 47), (54, 47), (66, 52), (61, 80), (35, 80)]
    c.fill_shaded_polygon(torso, "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.08, dither=0.08)
    c.fill_shaded_polygon([(41, 46), (55, 46), (58, 53), (38, 53)], "imperial_red", mat=MAT_CLOTH, outline=True)
    # Roaring Golden Tiger Chest Clasp
    c.fill_shaded_ellipse(48, 64, 6.2, 5.6, "pale_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(48, 64, 3.0, 2.8, "crimson", mat=MAT_EMISSIVE, outline=False)
    # Bespoke Sculpted Roaring Bronze-Gold Tiger-Head Pauldrons (虎头肩吞) with crisp amber eyes!
    for side, px_s, py_s in ((-1, 29, 54), (1, 67, 52)):
        c.draw_dragon_pauldron(px_s, py_s, side, "gold", "crimson", MAT_GOLD, scale=1.08)
        c.fill_shaded_ellipse(px_s + side * 4, py_s + 2, 4.8, 4.0, "bronze", mat=MAT_GOLD, outline=True, metallic=True)
        c.px(int(px_s + side * 5), int(py_s + 1), (40, 14, 10), MAT_GOLD)
        c.px(int(px_s + side * 2), int(py_s + 1), (40, 14, 10), MAT_GOLD)
        c.px(int(px_s + side * 5), int(py_s + 2), (255, 206, 68), MAT_EYE_GLOW)
        c.px(int(px_s + side * 2), int(py_s + 2), (255, 206, 68), MAT_EYE_GLOW)
    c.draw_capsule(33, 80, 63, 80, 2.6, 2.6, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 80, 4.0, 3.0, "jade", mat=MAT_JADE, outline=True)

    # 4. GOLD-CAPPED TILU SPEAR (金攥提芦枪) THRUST DIAGONALLY ACROSS FOREGROUND (A=248)!
    c.draw_capsule(10, 108, 79, 25, 2.5, 2.5, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    # Iconic sculpted Golden Gourd-Shaped Socket (提芦金攥) + billowing crimson spear tassel!
    c.fill_shaded_ellipse(76, 28, 4.4, 3.6, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(79, 25, 3.4, 2.8, "pale_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_bezier_ribbon((76, 29), (87, 35), (91, 47), (83, 58), 3.4, 0.9, "crimson", mat=MAT_FG_CLOTH, folds=0.14)
    c.draw_blade(78, 26, 94, 4, 4.8, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(255, 240, 148))
    # Heroic armored hands gripping spear cleanly
    c.draw_capsule(28, 60, 24, 84, 4.4, 3.6, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(26, 87, "skin", MAT_SKIN, angle=-0.85, scale=1.06, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)
    c.draw_capsule(67, 56, 65, 45, 4.4, 3.6, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(64, 44, "skin", MAT_SKIN, angle=-0.85, scale=1.06, gauntlet_ramp="gold", gauntlet_mat=MAT_GOLD)

    # 5. V4 HEROIC NOBLE MARTIAL PRINCE HEAD + SHORT BEARD + GOLDEN WAR-CROWN!
    hx, hy = 48, 36
    c.draw_drapery_poly([(hx - 11, hy - 8), (hx + 11, hy - 8), (hx + 14, hy + 14), (hx - 14, hy + 14)], "dark_hair", (hx, hy - 6), fold_count=4.5, fold_depth=0.16, mat=MAT_CLOTH)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(255, 212, 65), facing=1, scale=1.04, beard_style="sovereign", beard_ramp="dark_hair", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 10, 19, 12, "gold", gem_col=(255, 62, 48), style="phoenix")
    c.draw_bezier_ribbon((hx, hy - 22), (hx - 10, hy - 24), (hx - 18, hy - 18), (hx - 20, hy - 10), 2.3, 0.8, "crimson", mat=MAT_CLOTH)

    c.draw_sparkle_stars([(91, 6, 3), (17, 7, 2), (79, 7, 2), (76, 28, 2)], (255, 240, 148))
    c.apply_elemental_rim_light((255, 206, 78), rim_dir=(0.82, -0.35), strength=0.72, dual=True, rim_color_b=(255, 120, 52))
    c.apply_silhouette_outline(ink=(20, 10, 14), sel_out=True)
    return c


def draw_jinling_shengmu() -> PixelCanvas:
    """V4 New (Martial): 坎宫斗姆金灵圣母 — Commanding female Golden Immortal, Doumu Star-Crown, Four-Symbols Gold Pagoda, Dragon-Tiger Ruyi & Flying Gold Swords."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Starry Big-Dipper Midnight Indigo Cosmos + Astral Gold Star-Halo!
    c.fill_sky_gradient(hex_rgb("#07081C"), hex_rgb("#161C48"), hex_rgb("#3C2D52"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(49, 36, 48, (255, 216, 98), 0.54, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(49, 38, 40, 34, "gold", mat=MAT_BG_DHARMA, spokes=8, alpha=145)
    # Big Dipper Constellation stars shimmering in astral backdrop!
    dipper = [(10, 14), (20, 11), (31, 16), (68, 13), (78, 9), (86, 18), (74, 24)]
    for dx, dy in dipper:
        c.px(dx, dy, (255, 248, 195), MAT_BG_GLOW)
        c.px(dx + 1, dy, (255, 218, 112), MAT_BG_GLOW)

    c.set_fg(True)

    # 2. Gleaming Twin Flying Gold Sword Beams (飞金剑芒) Shooting Outward Toward Upper Corners!
    c.draw_blade(34, 52, 8, 12, 2.5, "gold", mat=MAT_WEAPON_GOLD, glow_edge=(255, 252, 195))
    c.draw_blade(64, 52, 90, 12, 2.5, "gold", mat=MAT_WEAPON_GOLD, glow_edge=(255, 252, 195))

    # 3. Flowing Obsidian Hair + Imperious Gilded-Indigo & Crimson Female Battle-Immortal Armor-Robes!
    c.draw_drapery_poly([(38, 30), (60, 30), (68, 58), (64, 78), (34, 78), (30, 58)], "dark_hair", (49, 32), fold_count=5.5, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_drapery_poly([(34, 79), (64, 79), (76, 113), (22, 113)], "indigo", (49, 79), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(35, 51), (45, 48), (54, 48), (63, 52), (59, 80), (39, 80)], "crimson", (49, 51), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH, trim_ramp="gold")
    # Sculpted gilded breastplate collar & flared gold warrior pauldrons
    c.fill_shaded_polygon([(37, 50), (61, 50), (57, 65), (49, 70), (41, 65)], "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True)
    c.fill_shaded_ellipse(49, 60, 3.4, 3.2, "jade", mat=MAT_CRYSTAL, outline=True)
    c.draw_dragon_pauldron(36, 52, -1, "gold", "pale_gold", MAT_GOLD, scale=0.96)
    c.draw_dragon_pauldron(62, 52, 1, "gold", "pale_gold", MAT_GOLD, scale=0.96)
    c.draw_drapery_poly([(36, 56), (17, 62), (20, 84), (39, 76)], "indigo", (28, 60), fold_count=4.0, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(62, 56), (80, 62), (77, 84), (59, 76)], "indigo", (70, 60), fold_count=4.0, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_capsule(37, 79, 61, 79, 2.4, 2.4, "gold", mat=MAT_GOLD, metallic=True)

    # 4. FOREGROUND LEFT: FLOATING FOUR-SYMBOLS GOLDEN PAGODA (悬浮四象金塔) ABOVE GRACEFUL PALM!
    c.fill_shaded_ellipse(20, 64, 3.0, 2.3, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(20, 44, 16, (255, 224, 108), 0.48, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_polygon([(13, 57), (27, 57), (24, 24), (16, 24)], "antique_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    for tw, ty in ((22, 56), (18, 47), (14, 38), (10, 30)):
        c.fill_shaded_polygon([(20 - tw // 2, ty), (20 + tw // 2, ty), (20 + tw // 2 - 2, ty - 6), (20 - tw // 2 + 2, ty - 6)], "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
        c.draw_capsule(20 - tw // 2 - 2, ty - 6, 20 + tw // 2 + 2, ty - 6, 1.2, 1.2, "pale_gold", mat=MAT_EMISSIVE)
    c.draw_blade(20, 24, 20, 12, 2.0, "pale_gold", mat=MAT_EMISSIVE)

    # 5. FOREGROUND RIGHT: CARVED DRAGON-TIGER JADE RUYI (龙虎玉如意) HELD BY RIGHT HAND!
    c.draw_bezier_ribbon((74, 78), (83, 60), (87, 42), (79, 26), 2.5, 3.0, "jade", mat=MAT_WEAPON_JADE, gold_edge=True)
    c.fill_shaded_ellipse(79, 24, 6.8, 5.0, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(79, 24, 3.2, 2.4, "jade", mat=MAT_EMISSIVE, outline=False)
    c.draw_hand_grip(74, 70, "skin_pale", MAT_SKIN, angle=-0.8, scale=0.92)

    # 6. V4 HEROIC IMPERIOUS FEMALE GOLDEN IMMORTAL HEAD + DOUMU STAR-CROWN (斗姆星冠)!
    hx, hy = 49, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(255, 214, 68), facing=-1, scale=1.02, forehead_mark="lotus_red", eye_emissive=True,
    )
    # Ornate Doumu Astral Star-Crown with radiating golden star-spires!
    c.draw_crown(hx, hy - 9, 19, 11, "gold", gem_col=(255, 244, 152), style="phoenix")
    for ang_r in (-2.2, -1.57, -0.94):
        rx1, ry1 = hx + math.cos(ang_r) * 14, hy - 14 + math.sin(ang_r) * 10
        rx2, ry2 = hx + math.cos(ang_r) * 23, hy - 14 + math.sin(ang_r) * 16
        c.line(int(rx1), int(ry1), int(rx2), int(ry2), (255, 240, 155), MAT_EMISSIVE)
        c.px(int(rx2), int(ry2), (255, 255, 240), MAT_EMISSIVE)

    c.draw_sparkle_stars([(20, 12, 2), (79, 20, 2), (49, 8, 2), (8, 24, 1)], (255, 244, 168))
    c.apply_elemental_rim_light((255, 218, 92), rim_dir=(-0.82, -0.35), strength=0.72, dual=True, rim_color_b=(132, 212, 255))
    c.apply_silhouette_outline(ink=(14, 12, 28), sel_out=True)
    return c


def draw_weihu() -> PixelCanvas:
    """V4 New (Martial): 降魔尊者韦护 — Sanctified Vajra youth monk-warrior, bronze-gold Zen armor, prayer beads & heavy Demon-Subduing Vajra Pestle."""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Warm golden-saffron temple dawn + Blazing Vajra Wheel Dharma Halo
    c.fill_sky_gradient(hex_rgb("#1E1008"), hex_rgb("#683610"), hex_rgb("#C48428"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 42, 48, (255, 214, 86), 0.58, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(48, 42, 40, 33, "gold", mat=MAT_BG_DHARMA, spokes=8, alpha=165)

    c.set_fg(True)

    # 2. Flowing Saffron-Vermilion Zen Sash & Martial Monk Robe Backdrop
    c.draw_bezier_ribbon((14, 78), (5, 50), (18, 30), (35, 50), 3.6, 2.0, "vermilion", mat=MAT_SILK, folds=0.14, gold_edge=True)
    c.draw_bezier_ribbon((82, 78), (91, 50), (78, 30), (61, 50), 3.6, 2.0, "vermilion", mat=MAT_SILK, folds=0.14, gold_edge=True)

    # 3. Gleaming Bronze-Gold Zen Battle Armor (金铜禅甲) over Saffron Martial Robe!
    c.draw_drapery_poly([(31, 80), (65, 80), (75, 113), (21, 113)], "vermilion", (48, 80), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    torso = [(29, 54), (42, 47), (54, 47), (67, 52), (61, 81), (35, 81)]
    c.fill_shaded_polygon(torso, "gold", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.04, dither=0.08)
    c.fill_shaded_polygon([(41, 46), (55, 46), (57, 53), (39, 53)], "crimson", mat=MAT_CLOTH, outline=True)
    # Sculpted golden Vajra chest emblem & diagonally slung brass Zen prayer beads!
    c.fill_shaded_ellipse(48, 63, 5.8, 5.4, "pale_gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(48, 63, 2.6, 2.6, "flame", mat=MAT_EMISSIVE, outline=False)
    for i in range(6):
        bx = 34 + i * 5.2
        by = 52 + i * 4.6
        c.fill_shaded_ellipse(bx, by, 2.6, 2.6, "bronze", mat=MAT_GOLD, outline=True, metallic=True)
    c.draw_dragon_pauldron(30, 54, -1, "gold", "crimson", MAT_GOLD, scale=1.06)
    c.draw_dragon_pauldron(66, 52, 1, "gold", "crimson", MAT_GOLD, scale=1.06)
    c.draw_capsule(33, 81, 63, 81, 2.8, 2.8, "crimson", mat=MAT_CLOTH)

    # 4. COLOSSAL HEAVY DEMON-SUBDUING VAJRA PESTLE (重若泰山降魔杵) GRIPPED TWO-HANDED ACROSS CHEST (A=248)!
    c.draw_capsule(29, 60, 26, 76, 4.6, 3.8, "skin", mat=MAT_SKIN, dither=0.02)
    c.draw_capsule(67, 58, 70, 70, 4.6, 3.8, "skin", mat=MAT_SKIN, dither=0.02)
    c.draw_capsule(12, 82, 84, 62, 3.8, 3.8, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 72, 5.8, 5.2, "pale_gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    for ex, ey, sx in ((10, 83, -1), (86, 61, 1)):
        c.draw_radial_glow(ex, ey, 13, (255, 224, 96), 0.48, mat=MAT_EMISSIVE, rings=3)
        c.fill_shaded_polygon(
            [(ex - sx * 4, ey - 8), (ex + sx * 8, ey - 5), (ex + sx * 11, ey), (ex + sx * 8, ey + 5), (ex - sx * 4, ey + 8)],
            "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True,
        )
        c.draw_blade(ex, ey, ex + sx * 11, ey - sx * 2, 2.8, "pale_gold", mat=MAT_WEAPON_GOLD, glow_edge=(255, 250, 185))
    c.draw_hand_grip(30, 77, "skin", MAT_SKIN, angle=-0.28, scale=1.08)
    c.draw_hand_grip(66, 67, "skin", MAT_SKIN, angle=-0.28, scale=1.08)

    # 5. V4 RIGHTEOUS YOUTHFUL VAJRA WARRIOR HEAD (Dynamic Swept Hair Topknot & Curved Vajra Circlet — ZERO flat cap!)
    hx, hy = 48, 36
    c.draw_drapery_poly([(hx - 10, hy - 8), (hx + 10, hy - 8), (hx + 13, hy + 12), (hx - 13, hy + 12)], "dark_hair", (hx, hy - 6), fold_count=4.5, fold_depth=0.16, mat=MAT_CLOTH)
    c.draw_hair_lock((hx, hy - 12), (hx - 7, hy - 22), (hx - 16, hy - 22), (hx - 22, hy - 15), 3.6, 1.0, "dark_hair", MAT_CLOTH)
    c.fill_shaded_ellipse(hx, hy - 14, 5.2, 4.8, "dark_hair", mat=MAT_CLOTH, outline=True, dither=0.04)
    c.draw_bezier_ribbon((hx - 5, hy - 12), (hx, hy - 15), (hx + 5, hy - 12), (hx + 6, hy - 10), 1.4, 1.2, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="youth_hero", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(255, 218, 62), facing=1, scale=1.03, forehead_mark="lotus_red", eye_emissive=True,
    )
    c.draw_bezier_ribbon((hx - 10, hy - 6), (hx - 3, hy - 9.5), (hx + 4, hy - 9.5), (hx + 10, hy - 6), 1.6, 1.6, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(hx + 2, hy - 8.5, 2.2, 2.0, "flame", mat=MAT_EYE_GLOW, outline=True)

    c.draw_sparkle_stars([(8, 83, 2), (88, 60, 2), (48, 12, 2)], (255, 240, 148))
    c.apply_elemental_rim_light((255, 208, 72), rim_dir=(0.82, -0.35), strength=0.72, dual=True, rim_color_b=(255, 145, 58))
    c.apply_silhouette_outline(ink=(22, 12, 10), sel_out=True)
    return c


def draw_deng_chanyu() -> PixelCanvas:
    """V4 New (Martial): 五光女将邓婵玉 — Spirited red-armored heroine, crossed back sabers, dynamic ponytail & mid-throw arc of Five-Color Glowing Stones!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Warm ochre-crimson battlefield dusk with swirling golden dust streaks!
    c.fill_sky_gradient(hex_rgb("#220B12"), hex_rgb("#682222"), hex_rgb("#B87434"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(52, 42, 46, (255, 198, 118), 0.50, mat=MAT_BG_GLOW, rings=6)

    c.set_fg(True)

    # 2. Twin Crossed Curved Sabers (双刀背负) Clearly Visible Behind Her Shoulders!
    c.draw_blade(26, 48, 8, 16, 3.6, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(255, 232, 175))
    c.draw_capsule(22, 43, 30, 50, 1.8, 1.8, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_blade(66, 48, 84, 16, 3.6, "silver", mat=MAT_WEAPON_SILVER, glow_edge=(255, 232, 175))
    c.draw_capsule(62, 50, 70, 43, 1.8, 1.8, "gold", mat=MAT_GOLD, metallic=True)

    # 3. Dynamic High Warrior Ponytail + Fluttering Crimson Ribbons Sweeping Left!
    c.draw_hair_lock((42, 26), (26, 20), (14, 34), (10, 52), 4.6, 1.6, "dark_hair", MAT_CLOTH)
    c.draw_bezier_ribbon((40, 26), (24, 15), (12, 22), (4, 34), 2.2, 0.8, "crimson", mat=MAT_CLOTH)

    # 4. Agile Fitted Crimson-Gold Female General Armor (巾帼红甲)!
    c.draw_drapery_poly([(32, 79), (60, 78), (70, 113), (22, 113)], "imperial_red", (46, 79), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    torso = [(32, 54), (43, 48), (53, 48), (62, 53), (57, 79), (35, 79)]
    c.fill_shaded_polygon(torso, "imperial_red", mat=MAT_GOLD, outline=True, lamellar=True, metallic=True, bias=0.08, dither=0.08)
    c.fill_shaded_polygon([(40, 47), (54, 47), (56, 54), (38, 54)], "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(47, 64, 4.6, 4.4, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.fill_shaded_ellipse(47, 64, 2.2, 2.2, "peach_pink", mat=MAT_CRYSTAL, outline=False)
    c.draw_dragon_pauldron(32, 54, -1, "crimson", "gold", MAT_GOLD, scale=0.92)
    c.draw_dragon_pauldron(61, 53, 1, "crimson", "gold", MAT_GOLD, scale=0.92)
    c.draw_capsule(34, 79, 58, 79, 2.4, 2.4, "gold", mat=MAT_GOLD, metallic=True)

    # 5. DYNAMIC MID-THROW ACTION: Agile Hand Whipping Sweeping Arc of Five-Color Glowing Stones (流光五色五光石)!
    c.draw_capsule(31, 60, 21, 72, 3.6, 2.8, "imperial_red", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(20, 73, 2.8, 2.4, "skin", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_capsule(60, 56, 76, 61, 3.6, 2.8, "imperial_red", mat=MAT_CLOTH)
    c.draw_capsule(74, 61, 80, 58, 1.8, 1.1, "skin", mat=MAT_SKIN, outline=True, dither=0.0)

    # Clean sweeping rainbow-gold comet motion arc streaking from her throwing hand across foreground!
    c.draw_bezier_ribbon((80, 58), (88, 72), (62, 92), (16, 88), 2.0, 0.7, "pale_gold", mat=MAT_EMISSIVE, outline=False, alpha=175)
    five_wuguang = [
        (86, 60, "crimson", (255, 118, 108)),
        (80, 74, "gold", (255, 236, 128)),
        (65, 85, "jade", (118, 255, 212)),
        (44, 91, "azure", (118, 224, 255)),
        (22, 88, "violet", (222, 152, 255)),
    ]
    for sx, sy, sramp, gcol in five_wuguang:
        c.draw_radial_glow(sx, sy, 8.5, gcol, 0.46, mat=MAT_EMISSIVE, rings=3)
        c.fill_shaded_ellipse(sx, sy, 3.9, 3.5, sramp, mat=MAT_CRYSTAL, outline=True, light_bias=0.28)
        c.px(sx - 1, sy - 1, (255, 255, 255), MAT_EMISSIVE)

    # 6. V4 SPIRITED HEROINE HEAD + GOLD FEATHER-PIN WARRIOR HAIRBAND!
    hx, hy = 46, 37
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(255, 178, 72), facing=1, scale=1.02, eye_emissive=True,
    )
    c.draw_capsule(hx - 9, hy - 8, hx + 9, hy - 8, 1.5, 1.5, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(hx + 2, hy - 8, 2.4, 2.2, "crimson", mat=MAT_EMISSIVE, outline=True)
    c.draw_bezier_ribbon((hx + 3, hy - 10), (hx + 10, hy - 18), (hx + 17, hy - 20), (hx + 20, hy - 14), 1.8, 0.7, "flame", mat=MAT_WEAPON_GOLD)

    c.draw_sparkle_stars([(86, 54, 2), (82, 42, 2), (40, 92, 2), (10, 18, 1)], (255, 242, 185))
    c.apply_elemental_rim_light((255, 168, 92), rim_dir=(0.82, -0.35), strength=0.70, dual=True, rim_color_b=(255, 224, 118))
    c.apply_silhouette_outline(ink=(22, 8, 14), sel_out=True)
    return c


def draw_luya() -> PixelCanvas:
    """V4 New (Immortal): 离火散仙陆压道君 — Red-haired free-spirited Daoist, fish-tail crest, crane-feather crimson cloak, White-Jade Gourd & winged Immortal-Slaying Flying Knife!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Mystical deep crimson-indigo dusk + Solar Three-Legged Crow Aura!
    c.fill_sky_gradient(hex_rgb("#140618"), hex_rgb("#480F24"), hex_rgb("#8C3218"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(49, 40, 48, (255, 142, 62), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(49, 42, 40, 34, "vermilion", mat=MAT_BG_DHARMA, spokes=8, alpha=135)

    c.set_fg(True)

    # 2. Wild Flowing Fiery-Crimson Hair Locks (飘逸红发 — sculpted flowing strands, ZERO orange trapezoid hood!)
    c.draw_hair_lock((41, 30), (34, 42), (31, 56), (34, 68), 4.0, 1.4, "crimson", MAT_CLOTH)
    c.draw_hair_lock((61, 30), (69, 42), (73, 56), (70, 70), 4.2, 1.4, "crimson", MAT_CLOTH)
    c.draw_hair_lock((62, 34), (74, 46), (80, 58), (82, 70), 2.8, 0.9, "vermilion", MAT_CLOTH)

    # 3. Imperial-Red & White Crane-Feather Mantle Daoist Cloak (鹤氅红袍 — V4 Drapery)
    c.draw_drapery_poly([(31, 79), (67, 79), (79, 113), (20, 113)], "imperial_red", (49, 79), fold_count=6.5, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(32, 52), (14, 62), (18, 86), (38, 77)], "crimson", (30, 55), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="white_robe")
    c.draw_drapery_poly([(66, 52), (84, 62), (80, 86), (60, 77)], "imperial_red", (68, 55), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="white_robe")
    c.draw_drapery_poly([(32, 52), (43, 47), (56, 47), (66, 52), (61, 80), (37, 80)], "crimson", (49, 50), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    # Lush Snowy-White Crane-Feather Shoulder Collar Mantle (鹤氅羽领)!
    c.draw_drapery_poly([(32, 49), (49, 46), (67, 49), (68, 60), (49, 63), (30, 60)], "white_robe", (49, 48), fold_count=7.0, fold_depth=0.20, mat=MAT_FUR, trim_ramp="gold")
    c.draw_capsule(35, 80, 63, 80, 2.4, 2.4, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(49, 80, 3.6, 2.8, "flame", mat=MAT_EMISSIVE, outline=True)

    # 4. FOREGROUND LEFT: EXQUISITE WHITE-JADE GOURD (白玉葫芦) UNLEASHING LUMINOUS WINGED IMMORTAL-SLAYING FLYING KNIFE!
    c.draw_hand_grip(22, 83, "skin_pale", MAT_SKIN, angle=0.2, scale=0.98)
    c.fill_shaded_ellipse(21, 77, 7.6, 7.2, "celadon", mat=MAT_CRYSTAL, outline=True, light_bias=0.28)
    c.fill_shaded_ellipse(21, 66, 5.4, 5.2, "white_robe", mat=MAT_CRYSTAL, outline=True, light_bias=0.24)
    c.draw_capsule(16, 71, 26, 71, 1.3, 1.3, "crimson", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(21, 60, 3.0, 1.8, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)

    # Soft translucent blinding white-gold light beam shooting out of open gourd (ZERO gray popsicle outline!)
    c.fill_shaded_polygon([(19, 59), (23, 59), (30, 26), (16, 26)], "pale_gold", mat=MAT_EMISSIVE, outline=False, alpha=145)
    c.draw_radial_glow(23, 25, 16, (255, 250, 220), 0.68, mat=MAT_EMISSIVE, rings=4)
    # Razor-Sharp Gleaming Winged Immortal-Slaying Flying Knife (眉目生辉的斩仙飞刀) framed cleanly inside top-left!
    c.fill_shaded_polygon([(23, 26), (6, 17), (12, 28), (21, 30)], "white_robe", mat=MAT_EMISSIVE, outline=True)
    c.fill_shaded_polygon([(23, 26), (40, 17), (34, 28), (25, 30)], "white_robe", mat=MAT_EMISSIVE, outline=True)
    c.draw_blade(23, 35, 23, 13, 3.6, "white_robe", mat=MAT_EMISSIVE, glow_edge=(255, 248, 175))
    # Iconic glowing fiery brow & eyes on the Flying Knife ("请宝贝转身"!)
    c.px(21, 24, (255, 86, 42), MAT_EMISSIVE)
    c.px(25, 24, (255, 86, 42), MAT_EMISSIVE)
    c.px(23, 21, (255, 255, 255), MAT_EMISSIVE)

    # Right hand raised in enigmatic Daoist Invocation Mudra ("请宝贝转身")!
    c.draw_sword_mudra(75, 62, "skin_pale", facing=1, scale=1.02, glow_col=(255, 218, 125))

    # 5. V4 MYSTERIOUS FIERY-HAIRED DAOIST HEAD + ICONIC GOLD FISH-TAIL CREST (鱼尾冠)!
    hx, hy = 51, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="noble_general", skin_ramp="skin_pale", hair_ramp="crimson",
        eye_color=(255, 210, 62), facing=-1, scale=1.03, eye_emissive=True,
    )
    # Bespoke Golden Fish-Tail Daoist Crest (鱼尾冠) with twin curved tail-fins!
    c.fill_shaded_polygon(
        [(hx - 7, hy - 8), (hx - 5, hy - 16), (hx - 12, hy - 23), (hx - 2, hy - 19), (hx, hy - 15), (hx + 2, hy - 19), (hx + 12, hy - 23), (hx + 5, hy - 16), (hx + 7, hy - 8)],
        "gold", mat=MAT_GOLD, outline=True, metallic=True,
    )
    c.draw_capsule(hx - 8, hy - 8, hx + 8, hy - 8, 1.5, 1.5, "gold", mat=MAT_GOLD, metallic=True)
    c.px(hx, hy - 12, (255, 86, 48), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(26, 12, 3), (12, 16, 2), (77, 50, 2), (21, 66, 1)], (255, 252, 224))
    c.apply_elemental_rim_light((255, 152, 68), rim_dir=(-0.82, -0.35), strength=0.72, dual=True, rim_color_b=(255, 244, 188))
    c.apply_silhouette_outline(ink=(22, 6, 14), sel_out=True)
    return c


def draw_hong_haier() -> PixelCanvas:
    """V4 New (Immortal): 圣婴大王红孩儿 — Rebellious fiery boy-king, crimson embroidered belly-apron, Fire Spear, Fire-Clouds & roaring Samadhi True Fire!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Blazing Fire-Cloud Cave inferno + Swirling Ring of Samadhi True Fire!
    c.fill_sky_gradient(hex_rgb("#220508"), hex_rgb("#7A160E"), hex_rgb("#D45614"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 46, 48, (255, 152, 36), 0.62, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(48, 46, 40, 34, "flame", mat=MAT_BG_DHARMA, spokes=6, alpha=145)

    c.set_fg(True)

    # 2. Translucent Swirling Samadhi True Fire Ring Behind Shoulders (cleanly separated from foreground flame!)
    c.draw_bezier_ribbon((8, 84), (4, 46), (22, 16), (54, 14), 3.4, 1.4, "vermilion", mat=MAT_BG_DHARMA, outline=False, alpha=165)
    c.draw_bezier_ribbon((88, 80), (92, 46), (74, 18), (44, 14), 3.4, 1.4, "flame", mat=MAT_BG_DHARMA, outline=False, alpha=165)

    # 3. Bare Youthful Athletic Shoulders + Iconic Embroidered Crimson Belly-Apron (红肚兜) & Gold Neck-Ring!
    # Lower billowing flame-sash & fiery crimson warrior breeches above fire-clouds
    c.draw_drapery_poly([(31, 78), (65, 78), (74, 108), (22, 108)], "vermilion", (48, 78), fold_count=5.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    # Bare toned youthful upper torso
    c.fill_shaded_polygon([(32, 52), (42, 47), (54, 47), (64, 52), (60, 79), (36, 79)], "skin", mat=MAT_SKIN, outline=True, dither=0.0)
    # Iconic diamond-shaped Embroidered Crimson Belly-Apron (红肚兜) tied with golden strings!
    dudou = [(48, 52), (61, 63), (57, 81), (39, 81), (35, 63)]
    c.fill_shaded_polygon(dudou, "crimson", mat=MAT_CLOTH, outline=True, bias=0.08, dither=0.06)
    c.draw_capsule(37, 63, 59, 63, 1.3, 1.3, "gold", mat=MAT_GOLD, outline=False)
    c.draw_cloud_scroll(48, 69, 1.1, "gold", MAT_GOLD, flip_x=1)
    # Gleaming Golden Neck Torque Ring (项圈) & Golden Fire-Bracelets!
    c.draw_bezier_ribbon((38, 49), (44, 55), (52, 55), (58, 49), 2.1, 2.1, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 55, 2.8, 2.2, "pale_gold", mat=MAT_EMISSIVE, outline=True)
    c.draw_capsule(35, 80, 61, 80, 2.4, 2.4, "gold", mat=MAT_GOLD, metallic=True)

    # 4. Bare Muscular Arms: Left arm unleashing Roaring Samadhi Fire Jet; Right arm thrusting Fire Spear!
    c.draw_capsule(33, 55, 20, 62, 3.8, 3.0, "skin", mat=MAT_SKIN, dither=0.0)
    c.draw_capsule(24, 60, 20, 62, 4.1, 3.6, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_hand_grip(19, 62, "skin", MAT_SKIN, angle=0.3, scale=0.92)
    # Roaring Solid Multi-Tongued Samadhi True Fire Blaze erupting off left palm (zero hollow oval!)
    c.draw_radial_glow(17, 45, 18, (255, 188, 48), 0.66, mat=MAT_EMISSIVE, rings=4)
    flame_body = [(19, 59), (9, 50), (7, 36), (13, 22), (16, 32), (20, 14), (24, 30), (29, 25), (27, 46)]
    c.fill_shaded_polygon(flame_body, "flame", mat=MAT_WEAPON_FIRE, outline=True, bias=0.14)
    flame_core = [(19, 56), (13, 47), (15, 34), (19, 24), (23, 38), (23, 50)]
    c.fill_shaded_polygon(flame_core, "pale_gold", mat=MAT_EMISSIVE, outline=False, bias=0.22)
    c.px(19, 44, (255, 255, 245), MAT_EMISSIVE)

    # Right arm thrusting crackling Fire-Tipped Spear (火尖枪) diagonally across right foreground!
    c.draw_capsule(63, 55, 74, 48, 3.8, 3.0, "skin", mat=MAT_SKIN, dither=0.0)
    c.draw_capsule(69, 51, 74, 48, 4.1, 3.6, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(38, 108, 82, 24, 2.2, 2.2, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((78, 29), (89, 34), (92, 46), (84, 56), 3.6, 0.9, "flame", mat=MAT_WEAPON_FIRE)
    c.draw_blade(79, 27, 94, 4, 4.8, "flame", mat=MAT_WEAPON_FIRE, glow_edge=(255, 255, 215))
    c.draw_hand_grip(74, 48, "skin", MAT_SKIN, angle=-1.05, scale=0.96)

    # 5. V4 DEFIANT FIERY BOY-DEMON HEAD + SINGLE SPIKY FIRE-TOPKNOT & FLAME HAIR-RING!
    hx, hy = 48, 36
    # Spiky rebellious single topknot bursting with red flame-locks!
    c.fill_shaded_polygon([(hx - 9, hy - 8), (hx - 6, hy - 19), (hx, hy - 25), (hx + 7, hy - 18), (hx + 9, hy - 8)], "dark_hair", mat=MAT_CLOTH, outline=True)
    c.draw_bezier_ribbon((hx, hy - 18), (hx - 5, hy - 25), (hx + 4, hy - 30), (hx + 8, hy - 24), 2.8, 0.8, "flame", mat=MAT_EMISSIVE, outline=False)
    c.draw_capsule(hx - 6, hy - 12, hx + 6, hy - 12, 1.5, 1.5, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="youth_hero", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(255, 224, 48), facing=1, scale=1.02, forehead_mark="lotus_red", eye_emissive=True,
    )

    # Swirling Fiery Red Clouds (脚踏赤焰云) rolling across bottom edge!
    c.draw_auspicious_cloud_bank(24, 106, scale=0.58, ramp_name="flame", flip_x=1, alpha=240)
    c.draw_auspicious_cloud_bank(74, 106, scale=0.56, ramp_name="vermilion", flip_x=-1, alpha=235)
    c.draw_sparkle_stars([(18, 30, 2), (91, 7, 2), (48, 10, 2), (12, 92, 1)], (255, 240, 138))
    c.apply_elemental_rim_light((255, 148, 42), rim_dir=(-0.78, -0.35), strength=0.74, dual=True, rim_color_b=(255, 224, 78))
    c.apply_silhouette_outline(ink=(24, 6, 10), sel_out=True)
    return c


def draw_tieshan() -> PixelCanvas:
    """V4 New (Immortal): 罗刹女铁扇公主 — Cold alluring emerald-obsidian immortal, ornate phoenix crown & HUGE Jade-Veined Taiyin Banana-Leaf Fan whipping gale winds!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Swirling emerald-teal hurricane gale sky + Spiraling Wind-Vortex Streaks!
    c.fill_sky_gradient(hex_rgb("#051614"), hex_rgb("#0E3C32"), hex_rgb("#1E6A50"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(44, 42, 48, (96, 245, 178), 0.54, mat=MAT_BG_GLOW, rings=6)
    # Swirling translucent hurricane wind-ribbons whipping across sky!
    c.draw_bezier_ribbon((4, 24), (26, 8), (64, 14), (92, 36), 2.4, 1.0, "silk_cyan", mat=MAT_BG_DHARMA, outline=False, alpha=165)
    c.draw_bezier_ribbon((92, 74), (66, 92), (24, 88), (4, 64), 2.6, 1.0, "jade", mat=MAT_BG_DHARMA, outline=False, alpha=155)

    c.set_fg(True)

    # 2. HUGE JADE-VEINED TAIYIN BANANA-LEAF FAN (巨大碧玉纹理太阴芭蕉扇 — Sculpted Organic Notched Leaf & Glowing Veins)!
    fan_leaf = [
        (54, 62), (55, 42), (61, 24), (66, 18), (69, 10), (81, 4), (92, 12), (94, 26), (90, 32), (93, 42), (85, 56), (68, 67),
    ]
    c.fill_shaded_polygon(fan_leaf, "emerald", mat=MAT_WEAPON_JADE, outline=True, bias=0.06, dither=0.08)
    # Inner jade highlight panel & curved gold-jade central midrib spine
    c.fill_shaded_polygon([(59, 54), (65, 25), (80, 10), (89, 26), (81, 50), (66, 61)], "jade", mat=MAT_WEAPON_JADE, outline=False, bias=0.14, alpha=175)
    c.draw_capsule(44, 78, 86, 11, 2.2, 1.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for vx0, vy0, vx1, vy1 in ((60, 50, 61, 26), (66, 40, 72, 12), (73, 30, 89, 17), (68, 46, 90, 38), (61, 56, 82, 52)):
        c.line(vx0, vy0, vx1, vy1, (168, 255, 222), MAT_CRYSTAL)
    # Spiraling translucent hurricane wind-ribbons arcing cleanly ABOVE her crown!
    c.draw_bezier_ribbon((84, 8), (64, 2), (38, 2), (10, 14), 2.4, 0.8, "silk_cyan", mat=MAT_CRYSTAL, outline=False, alpha=205)
    c.draw_bezier_ribbon((93, 34), (82, 48), (70, 58), (58, 66), 2.0, 0.8, "jade", mat=MAT_EMISSIVE, outline=False, alpha=175)

    # 3. Flowing Obsidian Hair + Cold Alluring Ink-Black, Emerald & Gold Rakshasa Silk Gown (翠绿黑金罗刹装)
    c.draw_drapery_poly([(32, 30), (54, 30), (60, 60), (24, 66), (22, 48)], "dark_hair", (42, 32), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_drapery_poly([(28, 78), (58, 78), (70, 113), (16, 113)], "ink_black", (43, 78), fold_count=6.5, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(30, 51), (55, 51), (52, 79), (33, 79)], "emerald", (43, 51), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_bezier_ribbon((32, 51), (39, 61), (45, 70), (50, 78), 2.4, 2.0, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((53, 51), (46, 61), (41, 68), (37, 74), 2.2, 1.8, "ink_black", mat=MAT_CLOTH, outline=False)
    # Dramatic wind-whipped wide emerald-black silk sleeves!
    c.draw_drapery_poly([(31, 52), (10, 60), (6, 86), (31, 76)], "emerald", (22, 56), fold_count=5.0, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(54, 52), (68, 60), (62, 82), (48, 75)], "ink_black", (56, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="emerald")
    c.draw_capsule(32, 79, 55, 79, 2.4, 2.4, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(43, 79, 3.6, 2.8, "emerald", mat=MAT_JADE, outline=True)

    # Both graceful pale hands sweeping the massive Banana-Leaf Fan handle!
    c.draw_hand_grip(47, 74, "skin_pale", MAT_SKIN, angle=-1.0, scale=0.92)
    c.draw_hand_grip(56, 60, "skin_pale", MAT_SKIN, angle=-1.0, scale=0.92)

    # 4. V4 COLD ALLURING RAKSHASA GODDESS HEAD + ORNATE BLACK-GOLD & EMERALD PHOENIX CROWN!
    hx, hy = 42, 37
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(88, 252, 168), facing=-1, scale=1.02, forehead_mark="goddess_jade", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 9, 19, 11, "gold", gem_col=(72, 255, 162), style="phoenix")
    for side in (-1, 1):
        c.line(hx + side * 11, hy - 7, hx + side * 13, hy + 2, RAMPS["gold"][3], MAT_GOLD)
        c.px(hx + side * 13, hy + 3, (96, 255, 178), MAT_CRYSTAL)

    c.draw_sparkle_stars([(82, 10, 3), (20, 16, 2), (62, 24, 2), (14, 72, 1)], (178, 255, 222))
    c.apply_elemental_rim_light((96, 255, 178), rim_dir=(0.82, -0.35), strength=0.72, dual=True, rim_color_b=(255, 224, 118))
    c.apply_silhouette_outline(ink=(8, 20, 18), sel_out=True)
    return c


def draw_taiyi() -> PixelCanvas:
    """V4 New (Immortal): 乾元金仙太乙真人 — Benevolent Daoist master, saffron-ivory robes, snowy horsetail whisk & glowing Nine-Dragon Divine Fire Hood!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Warm golden-vermilion Qianyuan Mountain clouds + Gentle Immortal Halo
    c.fill_sky_gradient(hex_rgb("#1C0C10"), hex_rgb("#5A2418"), hex_rgb("#B06E28"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(22, 32, 42, (255, 172, 62), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(98, "pale_gold", seed=4.8, count=4, mat=MAT_SKY, alpha=190)

    c.set_fg(True)

    # 2. Benevolent Broad-Shouldered Saffron-Gold & Ivory Qianyuan Daoist Robes (乾元道袍)
    c.draw_drapery_poly([(39, 30), (63, 30), (68, 56), (34, 56)], "silver", (51, 32), fold_count=4.5, fold_depth=0.16, mat=MAT_CLOTH)
    c.draw_drapery_poly([(33, 80), (69, 80), (80, 113), (22, 113)], "pale_gold", (51, 80), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="imperial_red")
    c.draw_drapery_poly([(34, 52), (16, 62), (20, 86), (40, 77)], "pale_gold", (32, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(68, 52), (86, 62), (82, 86), (62, 77)], "pale_gold", (70, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(34, 52), (45, 47), (58, 47), (68, 52), (64, 81), (38, 81)], "pale_gold", (51, 50), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH, bias=0.06)
    c.draw_bezier_ribbon((42, 49), (49, 60), (55, 69), (60, 80), 2.5, 2.0, "imperial_red", mat=MAT_CLOTH, gold_edge=True)
    c.draw_bezier_ribbon((60, 49), (53, 58), (48, 65), (44, 70), 2.3, 1.8, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_taiji_medallion(51, 72, 5.4, "pale_gold", "crimson", "gold", MAT_GOLD, MAT_CRYSTAL, MAT_EMISSIVE, MAT_EYE_GLOW)
    c.draw_capsule(36, 81, 66, 81, 2.6, 2.6, "crimson", mat=MAT_CLOTH)
    c.fill_shaded_ellipse(51, 81, 4.0, 3.0, "gold", mat=MAT_GOLD, outline=True, metallic=True)

    # 3. FOREGROUND LEFT-TOP: ORNATE NINE-DRAGON DIVINE FIRE HOOD (金红盘龙九龙神火罩 — Dragon-Ribbed Cage & Swirling Flames)!
    c.draw_sword_mudra(23, 66, "skin", facing=-1, scale=0.96, glow_col=(255, 158, 52))
    c.draw_radial_glow(21, 31, 19, (255, 138, 42), 0.58, mat=MAT_EMISSIVE, rings=4)
    hood_poly = [(6, 42), (8, 23), (15, 13), (21, 10), (27, 13), (34, 23), (36, 42), (29, 45), (13, 45)]
    c.fill_shaded_polygon(hood_poly, "crimson", mat=MAT_CRYSTAL, outline=True, bias=0.14, alpha=215)
    # Curved golden-lattice dragon dome ribs!
    for rx_rib in (13, 21, 29):
        c.draw_bezier_ribbon((21, 11), (rx_rib, 22), (rx_rib, 34), (rx_rib, 44), 1.3, 1.3, "gold", mat=MAT_WEAPON_GOLD, outline=False)
    c.draw_capsule(6, 42, 36, 42, 2.0, 2.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(21, 10, 3.4, 2.6, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    # Coiling golden fire-dragons & organic dancing flame tongues beneath hood rim!
    c.draw_bezier_ribbon((7, 36), (18, 29), (26, 33), (35, 25), 2.2, 1.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    for fx, foff in ((11, -2), (18, 1), (25, -1), (31, 2)):
        c.draw_bezier_ribbon((fx, 44), (fx + foff, 49), (fx - foff, 54), (fx, 57), 2.2, 0.7, "flame", mat=MAT_EMISSIVE, outline=False)

    # 4. FOREGROUND RIGHT: SOFT SILKY SNOWY DAOIST HORSETAIL WHISK (拂尘 — Flowing Downward Silky Strands!)
    c.draw_capsule(73, 86, 82, 56, 1.8, 1.6, "bronze", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(82, 56, 2.6, 2.2, "gold", mat=MAT_WEAPON_GOLD, outline=True, metallic=True)
    c.draw_hand_grip(76, 72, "skin", MAT_SKIN, angle=-1.35, scale=0.98)
    # Layered silky cascading white horsetail strands curving gracefully out & down (unmistakable 拂尘!)
    c.draw_bezier_ribbon((82, 55), (90, 46), (94, 58), (90, 78), 3.6, 1.4, "white_robe", mat=MAT_FG_SILK, folds=0.14)
    c.draw_bezier_ribbon((82, 55), (88, 52), (91, 68), (84, 88), 3.0, 1.0, "white_robe", mat=MAT_FG_SILK, outline=False)
    c.draw_bezier_ribbon((82, 55), (86, 48), (94, 50), (93, 66), 2.0, 0.7, "pale_gold", mat=MAT_FG_SILK, outline=False)

    # 5. V4 BENEVOLENT SILVER-BEARDED QIANYUAN DAOIST MASTER HEAD + LOTUS HAIRBUN & GOLD PIN!
    hx, hy = 51, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin", hair_ramp="silver",
        eye_color=(255, 224, 96), facing=1, scale=1.04, beard_style="sovereign", beard_ramp="silver", eye_emissive=True,
    )
    c.fill_shaded_ellipse(hx, hy - 15, 5.4, 4.8, "silver", mat=MAT_CLOTH, outline=True)
    c.draw_capsule(hx - 11, hy - 15, hx + 11, hy - 15, 1.1, 1.1, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(hx - 11, hy - 15, 1.8, 1.8, "jade", mat=MAT_JADE, outline=False)
    c.fill_shaded_ellipse(hx + 11, hy - 15, 1.8, 1.8, "jade", mat=MAT_JADE, outline=False)
    c.fill_shaded_ellipse(hx, hy - 12, 4.0, 2.2, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(hx, hy - 12, (255, 76, 48), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(21, 9, 2), (10, 26, 2), (82, 18, 2), (34, 42, 1)], (255, 236, 148))
    c.apply_elemental_rim_light((255, 178, 68), rim_dir=(-0.82, -0.35), strength=0.70, dual=True, rim_color_b=(255, 232, 142))
    c.apply_silhouette_outline(ink=(22, 10, 14), sel_out=True)
    return c


def draw_shen_gongbao() -> PixelCanvas:
    """V4 New (Immortal): 分水将军申公豹 — Sinister black-violet Daoist schemer, glowing panther slit-eyes, phantom leopard aura & eerie Sky-Opening Pearl!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Abyssal dark purple-black & ghost-teal mist + Sinister Phantom Panther Eyes in Shadow!
    c.fill_sky_gradient(hex_rgb("#070512"), hex_rgb("#1A0B2E"), hex_rgb("#0E2A38"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(50, 44, 46, (108, 175, 255), 0.44, mat=MAT_BG_GLOW, rings=6)
    # Sculpted Prowling Shadow Black-Panther Head Silhouette Looming Behind Left Shoulder (黑豹妖影)!
    c.fill_shaded_polygon([(4, 48), (8, 28), (18, 20), (30, 22), (33, 34), (24, 44), (10, 50)], "ink_black", mat=MAT_BG_DHARMA, outline=True, alpha=190)
    # Pointed swept panther ears + snarling feline snout silhouette!
    c.fill_shaded_polygon([(9, 27), (6, 13), (17, 21)], "obsidian", mat=MAT_BG_DHARMA, outline=True, alpha=195)
    c.fill_shaded_polygon([(22, 21), (26, 11), (30, 23)], "obsidian", mat=MAT_BG_DHARMA, outline=True, alpha=195)
    c.px(14, 28, (96, 255, 198), MAT_EMISSIVE)
    c.px(15, 28, (240, 255, 248), MAT_EMISSIVE)
    c.px(23, 28, (96, 255, 198), MAT_EMISSIVE)
    c.px(22, 28, (240, 255, 248), MAT_EMISSIVE)
    c.px(16, 37, (220, 240, 255), MAT_BG_GLOW)
    c.px(21, 37, (220, 240, 255), MAT_BG_GLOW)

    c.set_fg(True)

    # 2. Narrow Schemer Silhouette in Swirling Ink-Black & Dark-Violet Daoist Robes (黑紫道袍)
    c.draw_drapery_poly([(38, 30), (60, 30), (66, 56), (32, 56)], "dark_hair", (49, 32), fold_count=4.5, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_drapery_poly([(34, 79), (64, 79), (74, 113), (24, 113)], "ink_black", (49, 79), fold_count=6.0, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="violet")
    c.draw_drapery_poly([(35, 51), (18, 62), (22, 86), (40, 77)], "violet", (32, 55), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="silver", trim_mat=MAT_SILVER)
    c.draw_drapery_poly([(63, 51), (82, 60), (78, 86), (59, 76)], "ink_black", (66, 55), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="violet")
    c.draw_drapery_poly([(35, 51), (44, 47), (55, 47), (64, 52), (60, 80), (38, 80)], "ink_black", (49, 50), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
    # Sharp raised obsidian-violet Daoist collar & subtle dark leopard-spot silver brocade trim!
    c.fill_shaded_polygon([(38, 45), (44, 54), (34, 55)], "violet", mat=MAT_CLOTH, outline=True)
    c.fill_shaded_polygon([(60, 45), (54, 54), (64, 55)], "violet", mat=MAT_CLOTH, outline=True)
    c.draw_bezier_ribbon((41, 49), (47, 60), (53, 69), (58, 79), 2.3, 1.9, "violet", mat=MAT_CLOTH, gold_edge=True, edge_ramp="silver", edge_mat=MAT_SILVER)
    c.draw_capsule(36, 80, 62, 80, 2.4, 2.4, "silver", mat=MAT_SILVER, metallic=True)
    c.fill_shaded_ellipse(49, 80, 3.6, 2.8, "azure", mat=MAT_CRYSTAL, outline=True)

    # 3. FOREGROUND RIGHT: CLAWED PALE HAND TOYING WITH EERIE GHOST-BLUE SKY-OPENING PEARL (幽蓝诡水开天珠)!
    c.draw_hand_grip(75, 67, "skin_pale", MAT_SKIN, angle=-0.3, scale=0.96)
    c.draw_radial_glow(76, 52, 16, (76, 212, 255), 0.58, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(76, 52, 8.2, 8.2, "indigo", mat=MAT_CRYSTAL, outline=True, light_bias=-0.12)
    c.fill_shaded_ellipse(76, 52, 5.2, 5.2, "azure", mat=MAT_EMISSIVE, outline=False, light_bias=0.24)
    c.draw_bezier_ribbon((66, 56), (72, 44), (82, 44), (86, 54), 1.8, 0.9, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.draw_bezier_ribbon((76, 61), (86, 60), (88, 46), (80, 38), 1.4, 0.7, "silk_cyan", mat=MAT_CRYSTAL, outline=False)
    c.px(73, 49, (255, 255, 255), MAT_EMISSIVE)

    # Left hand forming crooked sly beckoning spell-seal!
    c.draw_sword_mudra(23, 64, "skin_pale", facing=-1, scale=0.96, glow_col=(148, 92, 255))

    # 4. V4 SINISTER BLACK-LEOPARD DAOIST HEAD (阴鸷黑豹妖瞳 + 尖须 + 黑紫道冠)!
    hx, hy = 49, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="demon_lord", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(102, 255, 178), facing=-1, scale=1.03, eye_emissive=True,
    )
    # Sharp sleek schemer goatee & thin upturned mustache
    c.fill_shaded_polygon([(hx - 4, hy + 7), (hx, hy + 7), (hx - 2, hy + 16)], "dark_hair", mat=MAT_CLOTH, outline=False)
    c.draw_bezier_ribbon((hx - 2, hy + 5), (hx - 6, hy + 5), (hx - 9, hy + 7), (hx - 10, hy + 9), 1.0, 0.5, "dark_hair", mat=MAT_CLOTH, outline=False)
    c.draw_bezier_ribbon((hx - 1, hy + 5), (hx + 3, hy + 5), (hx + 6, hy + 7), (hx + 7, hy + 9), 1.0, 0.5, "dark_hair", mat=MAT_CLOTH, outline=False)
    # Sleek Pointed Obsidian-Violet Schemer Daoist Crown (no flat wide bar!)
    c.fill_shaded_polygon([(hx - 9, hy - 8), (hx - 6, hy - 18), (hx, hy - 22), (hx + 6, hy - 18), (hx + 9, hy - 8)], "obsidian", mat=MAT_SILVER, outline=True, metallic=True)
    c.draw_capsule(hx - 9, hy - 8, hx + 9, hy - 8, 1.4, 1.4, "violet", mat=MAT_CRYSTAL)
    c.px(hx, hy - 14, (96, 245, 255), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(76, 42, 2), (86, 52, 2), (22, 52, 1)], (142, 238, 255))
    c.apply_elemental_rim_light((102, 224, 255), rim_dir=(0.82, -0.35), strength=0.72, dual=True, rim_color_b=(182, 108, 255))
    c.apply_silhouette_outline(ink=(10, 6, 20), sel_out=True)
    return c


def draw_longji() -> PixelCanvas:
    """V4 New (Immortal): 红鸾星君龙吉公主 — Gentle noble heavenly princess, gold hairpins, aqua-rose gauze ribbons, Four-Seas Jade Vase & crystalline Mist-Dew Net!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Dreamy celestial sky-blue & soft rose-peach twilight clouds + Dewdrop Starlight!
    c.fill_sky_gradient(hex_rgb("#0A1630"), hex_rgb("#1D436D"), hex_rgb("#684562"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 40, 46, (148, 226, 255), 0.52, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(98, "peach_pink", seed=3.7, count=4, mat=MAT_SKY, alpha=165)

    c.set_fg(True)

    # 2. Translucent Flowing Sky-Blue & Soft Peach-Rose Fairy Ribbons (碧纱飘带)!
    c.draw_bezier_ribbon((5, 96), (4, 44), (24, 22), (40, 48), 3.6, 1.8, "azure", mat=MAT_SILK, folds=0.14, gold_edge=True)
    c.draw_bezier_ribbon((91, 96), (92, 44), (72, 22), (56, 48), 3.6, 1.8, "peach_pink", mat=MAT_SILK, folds=0.14, gold_edge=True)

    # 3. Flowing Lustrous Dark Hair + Gentle Noble Water-Blue & White Celestial Princess Gown!
    c.draw_drapery_poly([(37, 30), (59, 30), (66, 58), (62, 76), (34, 76), (30, 58)], "dark_hair", (48, 32), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_drapery_poly([(36, 77), (60, 77), (73, 113), (23, 113)], "azure", (48, 77), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="white_robe")
    c.draw_drapery_poly([(37, 51), (59, 51), (55, 78), (41, 78)], "white_robe", (48, 51), fold_count=5.0, fold_depth=0.16, mat=MAT_CLOTH, bias=0.08)
    c.draw_bezier_ribbon((39, 51), (45, 61), (50, 69), (54, 76), 2.2, 1.8, "peach_pink", mat=MAT_SILK, outline=False)
    c.draw_bezier_ribbon((57, 51), (51, 61), (46, 69), (42, 76), 2.2, 1.8, "azure", mat=MAT_SILK, outline=False)
    c.draw_drapery_poly([(38, 52), (20, 58), (19, 80), (37, 74)], "silk_cyan", (26, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(58, 52), (76, 58), (74, 80), (57, 74)], "white_robe", (68, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="peach_pink")
    c.draw_capsule(39, 77, 57, 77, 2.2, 2.2, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 77, 3.4, 2.6, "peach_pink", mat=MAT_CRYSTAL, outline=True)

    # 4. FOREGROUND LEFT: FOUR-SEAS JADE VASE (四海玉瓶) CRADLED BY DELICATE HAND!
    c.fill_shaded_ellipse(23, 66, 2.8, 2.2, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(22, 52, 13, (128, 232, 255), 0.44, mat=MAT_EMISSIVE, rings=3)
    c.fill_shaded_ellipse(22, 57, 6.2, 7.6, "azure", mat=MAT_CRYSTAL, outline=True, light_bias=0.26)
    c.fill_shaded_polygon([(19, 50), (25, 50), (26, 42), (18, 42)], "silk_cyan", mat=MAT_CRYSTAL, outline=True)
    c.draw_capsule(18, 42, 26, 42, 1.3, 1.3, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.px(20, 54, (255, 255, 255), MAT_EMISSIVE)

    # 5. FOREGROUND RIGHT: SHIMMERING FLOWING CRYSTALLINE MIST-DEW WATER VEIL-NET (晶莹雾露水网)!
    c.fill_shaded_ellipse(72, 64, 2.8, 2.2, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    # Graceful flowing translucent water-mist veil curves studded with sparkling pearl dewdrops!
    c.draw_bezier_ribbon((72, 62), (82, 46), (92, 34), (82, 20), 2.2, 1.0, "thunder", mat=MAT_CRYSTAL, outline=False, alpha=190)
    c.draw_bezier_ribbon((72, 62), (72, 42), (78, 28), (92, 34), 1.8, 0.8, "silk_cyan", mat=MAT_CRYSTAL, outline=False, alpha=185)
    c.draw_bezier_ribbon((68, 50), (78, 46), (86, 52), (91, 64), 1.6, 0.8, "thunder", mat=MAT_EMISSIVE, outline=False, alpha=180)
    c.draw_bezier_ribbon((70, 36), (80, 38), (88, 44), (92, 52), 1.4, 0.7, "white_robe", mat=MAT_EMISSIVE, outline=False, alpha=170)
    for dx, dy in ((82, 22), (76, 36), (88, 36), (82, 48), (90, 56), (74, 54)):
        c.draw_radial_glow(dx, dy, 4.0, (168, 244, 255), 0.44, mat=MAT_EMISSIVE, rings=2)
        c.px(dx, dy, (255, 255, 255), MAT_EMISSIVE)

    # 6. V4 GENTLE NOBLE CELESTIAL PRINCESS HEAD + IMPERIAL COURT CHIGNON & GOLDEN HAIRPINS (金钗)!
    hx, hy = 48, 37
    # High court princess chignon bun + twin angled golden hairpins (金钗) with rose-pearl tips!
    c.fill_shaded_ellipse(hx, hy - 14, 6.2, 5.4, "dark_hair", mat=MAT_CLOTH, outline=True, dither=0.04)
    c.draw_capsule(hx - 15, hy - 16, hx + 15, hy - 11, 1.1, 1.1, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_capsule(hx - 14, hy - 10, hx + 14, hy - 17, 1.1, 1.1, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(hx - 15, hy - 16, 2.0, 2.0, "peach_pink", mat=MAT_EMISSIVE, outline=False)
    c.fill_shaded_ellipse(hx + 14, hy - 17, 2.0, 2.0, "azure", mat=MAT_EMISSIVE, outline=False)
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(122, 224, 255), facing=1, scale=1.02, forehead_mark="goddess_jade", eye_emissive=True,
    )
    c.fill_shaded_ellipse(hx, hy - 10, 3.6, 2.2, "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(hx, hy - 10, (255, 138, 178), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(22, 38, 2), (82, 26, 2), (77, 49, 2), (48, 16, 1)], (215, 248, 255))
    c.apply_elemental_rim_light((132, 234, 255), rim_dir=(0.78, -0.35), strength=0.68, dual=True, rim_color_b=(255, 178, 205))
    c.apply_silhouette_outline(ink=(12, 16, 32), sel_out=True)
    return c


def draw_laojun() -> PixelCanvas:
    """V4 New (Mystic): 太清道德天尊太上老君 — Supreme silver-bearded Patriarch, Nine-Turn Elixir Furnace aura, Ink-Wash Taiji Scroll & Green-Jade Flat Staff!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Sublime Taiqing twilight silver-jade cosmos + Radiant Nine-Turn Golden Elixir Furnace (九转金丹炉瑞光)!
    c.fill_sky_gradient(hex_rgb("#09111E"), hex_rgb("#1C2F40"), hex_rgb("#48554A"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(50, 38, 48, (255, 240, 178), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(50, 40, 41, 34, "silver", mat=MAT_BG_DHARMA, spokes=8, alpha=145)
    # Translucent glowing bronze-gold silhouette of Eight-Trigrams Nine-Turn Elixir Furnace (九转金丹炉瑞光) in upper-left/center backdrop!
    c.fill_shaded_ellipse(76, 36, 10.5, 8.2, "antique_gold", mat=MAT_BG_DHARMA, outline=False, alpha=145)
    c.fill_shaded_polygon([(69, 28), (83, 28), (80, 22), (72, 22)], "gold", mat=MAT_BG_DHARMA, outline=False, alpha=165)
    c.draw_capsule(70, 42, 68, 49, 1.4, 1.1, "antique_gold", mat=MAT_BG_DHARMA, outline=False)
    c.draw_capsule(82, 42, 84, 49, 1.4, 1.1, "antique_gold", mat=MAT_BG_DHARMA, outline=False)
    c.draw_radial_glow(76, 35, 14, (255, 224, 128), 0.36, mat=MAT_BG_GLOW, rings=3)

    c.set_fg(True)

    # 2. Flowing Snow-White Hair + Sublime Pearl-White & Celadon Taiqing Daoist Robes (太清道袍)
    c.draw_drapery_poly([(38, 30), (62, 30), (68, 58), (32, 58)], "white_robe", (50, 32), fold_count=5.0, fold_depth=0.16, mat=MAT_CLOTH)
    c.draw_drapery_poly([(33, 80), (67, 80), (79, 113), (21, 113)], "celadon", (50, 80), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(34, 52), (16, 62), (19, 86), (39, 77)], "white_robe", (32, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="celadon")
    c.draw_drapery_poly([(66, 52), (84, 62), (81, 86), (61, 77)], "white_robe", (68, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="antique_gold")
    c.draw_drapery_poly([(34, 52), (44, 47), (56, 47), (66, 52), (62, 81), (38, 81)], "white_robe", (50, 50), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH, bias=0.08)
    c.draw_bezier_ribbon((42, 49), (48, 60), (54, 69), (59, 80), 2.4, 2.0, "antique_gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((58, 49), (52, 58), (47, 65), (44, 70), 2.2, 1.8, "celadon", mat=MAT_CLOTH, outline=False)
    c.draw_capsule(36, 81, 64, 81, 2.5, 2.5, "antique_gold", mat=MAT_GOLD, metallic=True)

    # 3. FOREGROUND LEFT: UNFURLING LUMINOUS INK-WASH TAIJI SCROLL (展开水墨太极图)!
    c.draw_radial_glow(20, 52, 18, (235, 248, 255), 0.36, mat=MAT_EMISSIVE, rings=3)
    c.draw_drapery_poly([(4, 24), (36, 20), (38, 78), (6, 82)], "white_robe", (20, 22), fold_count=4.0, fold_depth=0.12, mat=MAT_CRYSTAL, trim_ramp="antique_gold", trim_mat=MAT_WEAPON_GOLD)
    c.draw_capsule(3, 24, 37, 20, 2.2, 2.2, "antique_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(5, 82, 39, 78, 2.2, 2.2, "antique_gold", mat=MAT_WEAPON_GOLD, metallic=True)
    # Crisp centered Yin-Yang Taiji Diagram painted onto the glowing scroll!
    c.draw_taiji_medallion(21, 51, 11.2, "white_robe", "ink_black", "antique_gold", MAT_WEAPON_GOLD, MAT_CRYSTAL, MAT_CLOTH, MAT_EMISSIVE)
    c.draw_hand_grip(22, 81, "skin_pale", MAT_SKIN, angle=-0.2, scale=0.96)

    # 4. FOREGROUND RIGHT: CURVED GREEN-JADE FLAT STAFF (青玉扁拐) HELD SERENELY!
    c.draw_bezier_ribbon((76, 108), (79, 78), (82, 46), (86, 18), 2.8, 2.6, "jade", mat=MAT_WEAPON_JADE, gold_edge=True)
    c.draw_bezier_ribbon((86, 18), (83, 10), (74, 8), (68, 14), 2.8, 1.8, "jade", mat=MAT_WEAPON_JADE, gold_edge=True)
    c.fill_shaded_ellipse(68, 14, 2.8, 2.6, "pale_gold", mat=MAT_EMISSIVE, outline=True)
    c.draw_hand_grip(79, 64, "skin_pale", MAT_SKIN, angle=-1.45, scale=0.98)

    # 5. V4 SUPREME TAIQING GRAND PATRIARCH HEAD (银白长须 + 银玉道冠)!
    hx, hy = 50, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin_pale", hair_ramp="white_robe",
        eye_color=(212, 248, 255), facing=-1, scale=1.04, beard_style="sage_silver", beard_ramp="white_robe", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 10, 18, 11, "silver", gem_col=(118, 255, 224), style="daoist")

    c.draw_sparkle_stars([(21, 51, 2), (68, 14, 2), (77, 16, 2), (50, 10, 2)], (232, 252, 255))
    c.apply_elemental_rim_light((222, 248, 255), rim_dir=(-0.80, -0.35), strength=0.68, dual=True, rim_color_b=(255, 232, 148))
    c.apply_silhouette_outline(ink=(12, 16, 24), sel_out=True)
    return c


def draw_fuxi() -> PixelCanvas:
    """V4 New (Mystic): 人皇八卦圣祖伏羲 — Ancient human sovereign, jade crown, long dark hair, colossal suspended Innate Bagua Star-Chart & Seven-String Guqin Zither!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Deep Primordial Star-River Cosmos + COLOSSAL INNATE BAGUA STAR-CHART (巨大悬浮先天八卦星图)!
    c.fill_sky_gradient(hex_rgb("#05091C"), hex_rgb("#10224A"), hex_rgb("#164054"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 42, 50, (112, 228, 255), 0.56, mat=MAT_BG_GLOW, rings=6)
    # Huge double-concentric glowing Bagua Star-Chart spanning nearly entire canvas!
    c.draw_bagua_halo(48, 42, 45, 34, "thunder", mat=MAT_BG_DHARMA, spokes=8, alpha=185)
    c.draw_bagua_halo(48, 42, 28, 23, "pale_gold", mat=MAT_BG_DHARMA, spokes=8, alpha=140)
    for i in range(8):
        ang = i * math.pi / 4.0
        sx, sy = int(48 + math.cos(ang) * 44), int(42 + math.sin(ang) * 44)
        c.px(sx, sy, (255, 252, 210), MAT_EMISSIVE)

    c.set_fg(True)

    # 2. Long Flowing Sovereign Obsidian Hair + Ancient Celadon-Jade & Bronze Human-Emperor Robes!
    c.draw_drapery_poly([(35, 29), (61, 29), (70, 58), (66, 78), (30, 78), (26, 58)], "dark_hair", (48, 31), fold_count=6.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_drapery_poly([(32, 80), (64, 80), (76, 113), (20, 113)], "celadon", (48, 80), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(33, 51), (15, 62), (18, 86), (38, 76)], "celadon", (30, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(63, 51), (81, 62), (78, 86), (58, 76)], "bronze", (66, 54), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(33, 51), (43, 47), (54, 47), (64, 51), (60, 81), (36, 81)], "celadon", (48, 50), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_bezier_ribbon((40, 49), (46, 59), (52, 68), (57, 79), 2.4, 2.0, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((56, 49), (50, 58), (45, 65), (42, 70), 2.2, 1.8, "bronze", mat=MAT_BRONZE, metallic=True)

    # 3. FOREGROUND: ANCIENT FUXI SEVEN-STRING GUQIN ZITHER (怀抱古朴伏羲七弦琴) HELD DIAGONALLY ACROSS CHEST!
    # Lacquered antique-bronze & gold carved Guqin soundboard spanning lower-left to mid-right!
    qin_poly = [(8, 72), (82, 54), (89, 64), (16, 88)]
    c.fill_shaded_polygon(qin_poly, "bronze", mat=MAT_WEAPON_GOLD, outline=True, bias=0.06, metallic=True)
    # Curved carved Phoenix-tail & Dragon-head wood trims on Guqin ends
    c.draw_capsule(7, 72, 15, 88, 2.2, 2.2, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_capsule(82, 54, 89, 64, 2.0, 2.0, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_radial_glow(52, 68, 12, (128, 242, 255), 0.48, mat=MAT_EMISSIVE, rings=3)
    c.px(52, 68, (255, 255, 255), MAT_EMISSIVE)

    # 4. V4 ANCIENT HUMAN-SOVEREIGN SAGE HEAD + REFINED CARVED EMERALD-JADE DIADEM CROWN (青玉冠)!
    hx, hy = 48, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="noble_general", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(122, 245, 255), facing=1, scale=1.04, eye_emissive=True,
    )
    c.fill_shaded_polygon([(hx - 9, hy - 8), (hx - 7, hy - 18), (hx, hy - 23), (hx + 7, hy - 18), (hx + 9, hy - 8)], "jade", mat=MAT_JADE, outline=True, metallic=True)
    c.draw_capsule(hx - 10, hy - 8, hx + 10, hy - 8, 1.6, 1.6, "gold", mat=MAT_GOLD, metallic=True)
    c.px(hx, hy - 14, (255, 248, 175), MAT_EYE_GLOW)
    c.px(hx, hy - 15, (255, 255, 245), MAT_EYE_GLOW)

    brocade.fuxi(c)
    c.draw_sparkle_stars([(52, 68, 2), (16, 16, 2), (80, 16, 2), (86, 58, 2)], (198, 248, 255))
    c.apply_elemental_rim_light((120, 236, 255), rim_dir=(0.82, -0.35), strength=0.72, dual=True, rim_color_b=(255, 232, 142))
    c.apply_silhouette_outline(ink=(10, 14, 28), sel_out=True)
    return c


def draw_guanyin() -> PixelCanvas:
    """V4 New (Mystic): 普陀落伽慈航道人/观音 — Sacred white-robed Bodhisattva, Golden-Lotus Head Halo, white silk veil, Jade Vase & Emerald Willow sprinkling Sweet Dew!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Tranquil Putuo ocean-mist dawn + RADIANT GOLDEN-LOTUS HEAD HALO (圣洁金莲头光)!
    c.fill_sky_gradient(hex_rgb("#071626"), hex_rgb("#164258"), hex_rgb("#3C6E6C"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 34, 46, (255, 236, 152), 0.56, mat=MAT_BG_GLOW, rings=6)
    # Luminous Golden-Lotus Circular Halo strictly centered behind head!
    c.draw_bagua_halo(48, 35, 30, 25, "pale_gold", mat=MAT_BG_DHARMA, spokes=8, alpha=190)
    for i in range(12):
        ang = i * (2 * math.pi / 12.0)
        px0, py0 = 48 + math.cos(ang) * 24, 35 + math.sin(ang) * 24
        px1, py1 = 48 + math.cos(ang) * 34, 35 + math.sin(ang) * 34
        nx_p, ny_p = -math.sin(ang) * 3.0, math.cos(ang) * 3.0
        c.fill_shaded_polygon([(px0, py0), ((px0 + px1) * 0.5 + nx_p, (py0 + py1) * 0.5 + ny_p), (px1, py1), ((px0 + px1) * 0.5 - nx_p, (py0 + py1) * 0.5 - ny_p)], "pale_gold", mat=MAT_BG_DHARMA, outline=False, alpha=160)

    c.set_fg(True)

    # 2. Translucent Snow-White Silk Hood/Veil (圣洁白衣披纱) Gracefully Curved Around Head & Shoulders!
    c.draw_drapery_poly([(36, 22), (48, 16), (60, 22), (69, 44), (68, 86), (28, 86), (27, 44)], "white_robe", (48, 20), fold_count=6.5, fold_depth=0.20, mat=MAT_SILK, trim_ramp="pale_gold")

    # 3. Pure Layered Snow-White & Pale-Gold Bodhisattva Robes + Golden Yingluo Bead Necklace!
    c.draw_drapery_poly([(34, 78), (62, 78), (74, 113), (22, 113)], "white_robe", (48, 78), fold_count=6.5, fold_depth=0.20, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(36, 51), (60, 51), (56, 79), (40, 79)], "white_robe", (48, 51), fold_count=5.0, fold_depth=0.16, mat=MAT_CLOTH, bias=0.10)
    c.draw_bezier_ribbon((39, 51), (45, 61), (50, 69), (54, 77), 2.2, 1.8, "silk_cyan", mat=MAT_SILK, outline=False)
    c.draw_bezier_ribbon((57, 51), (51, 61), (46, 69), (42, 77), 2.2, 1.8, "pale_gold", mat=MAT_GOLD, outline=False, metallic=True)
    # Delicate golden Yingluo (璎珞) necklace curve across chest
    c.draw_bezier_ribbon((39, 53), (44, 60), (52, 60), (57, 53), 1.4, 1.4, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(48, 60, 2.2, 2.2, "jade", mat=MAT_JADE, outline=False)
    # Graceful wide draped pure-white sleeves
    c.draw_drapery_poly([(37, 52), (18, 60), (18, 84), (36, 76)], "white_robe", (26, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold")
    c.draw_drapery_poly([(59, 52), (76, 58), (74, 82), (58, 76)], "white_robe", (68, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="pale_gold")

    # 4. FOREGROUND LEFT: CELADON-WHITE JADE CLEAN VASE (左手托青白玉净瓶)!
    c.fill_shaded_ellipse(24, 70, 3.0, 2.2, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(24, 57, 13, (158, 255, 232), 0.44, mat=MAT_EMISSIVE, rings=3)
    c.fill_shaded_ellipse(24, 61, 6.2, 7.6, "celadon", mat=MAT_WEAPON_JADE, outline=True, light_bias=0.26)
    c.fill_shaded_polygon([(21, 54), (27, 54), (26, 44), (22, 44)], "white_robe", mat=MAT_WEAPON_JADE, outline=True)
    c.draw_capsule(21, 44, 27, 44, 1.2, 1.2, "pale_gold", mat=MAT_GOLD, metallic=True)
    c.px(22, 58, (255, 255, 255), MAT_EMISSIVE)

    # 5. FOREGROUND RIGHT: GRACEFUL HAND LIFTING EMERALD WILLOW BRANCH SPRINKLING SWEET DEW (翠绿杨柳枝洒甘露)!
    c.fill_shaded_ellipse(72, 62, 2.8, 2.2, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_bezier_ribbon((72, 61), (78, 46), (86, 36), (90, 22), 1.6, 0.7, "emerald", mat=MAT_WEAPON_JADE, outline=False)
    for lx, ly in ((76, 50), (81, 43), (86, 36), (84, 28), (89, 24), (79, 55)):
        c.fill_shaded_ellipse(lx, ly, 3.0, 1.2, "emerald", mat=MAT_WEAPON_JADE, outline=False, light_bias=0.22)
    # Sparkling luminous Sweet Dew droplets arcing down from willow leaves!
    for dx, dy in ((86, 44), (82, 54), (90, 58), (85, 68), (78, 76)):
        c.draw_radial_glow(dx, dy, 4.5, (145, 255, 232), 0.42, mat=MAT_EMISSIVE, rings=2)
        c.px(dx, dy, (255, 255, 255), MAT_EMISSIVE)

    # 6. V4 SERENE COMPASSIONATE BODHISATTVA HEAD + TINY GOLDEN AMITABHA CROWN CREST INSIDE VEIL!
    hx, hy = 48, 37
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(112, 242, 224), facing=-1, scale=1.02, forehead_mark="lotus_red", eye_emissive=True,
    )
    c.fill_shaded_polygon([(hx - 6, hy - 9), (hx, hy - 17), (hx + 6, hy - 9)], "gold", mat=MAT_GOLD, outline=True, metallic=True)
    c.px(hx, hy - 13, (255, 252, 210), MAT_EYE_GLOW)

    c.draw_sparkle_stars([(48, 8, 2), (24, 42, 2), (88, 22, 2), (85, 68, 2)], (220, 255, 242))
    c.apply_elemental_rim_light((178, 255, 236), rim_dir=(-0.78, -0.35), strength=0.68, dual=True, rim_color_b=(255, 240, 165))
    c.apply_silhouette_outline(ink=(10, 20, 26), sel_out=True)
    return c


def draw_zhenyuan() -> PixelCanvas:
    """V4 New (Mystic): 地仙之祖镇元大仙 — Pine-emerald Daoist Patriarch, sweeping wide sleeve opening Universe-in-the-Sleeve Star-Vortex & luminous Ginseng Fruit!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Lush Wuzhuang Temple emerald-gold cloud sanctuary!
    c.fill_sky_gradient(hex_rgb("#071814"), hex_rgb("#134232"), hex_rgb("#48683C"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(50, 40, 48, (125, 245, 168), 0.50, mat=MAT_BG_GLOW, rings=6)
    c.draw_clouds(98, "celadon", seed=6.8, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)

    # 2. Dignified Pine-Emerald & Antique-Gold Earth-Immortal Robes (苍翠道袍)
    c.draw_drapery_poly([(38, 30), (62, 30), (68, 56), (32, 56)], "dark_hair", (50, 32), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_drapery_poly([(34, 80), (66, 80), (78, 113), (22, 113)], "emerald", (50, 80), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="antique_gold")
    c.draw_drapery_poly([(34, 52), (44, 47), (56, 47), (66, 52), (62, 81), (38, 81)], "emerald", (50, 50), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_bezier_ribbon((42, 49), (48, 60), (54, 69), (59, 80), 2.4, 2.0, "antique_gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((58, 49), (52, 58), (47, 65), (44, 70), 2.2, 1.8, "celadon", mat=MAT_CLOTH, outline=False)
    c.draw_capsule(36, 81, 64, 81, 2.5, 2.5, "antique_gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(50, 81, 3.8, 2.8, "jade", mat=MAT_JADE, outline=True)

    # 3. SHOWSTOPPER FOREGROUND LEFT: HUGE SWEEPING WIDE SLEEVE OPENING UNIVERSE-IN-THE-SLEEVE STAR-VORTEX (袖里乾坤星漩)!
    c.draw_drapery_poly([(36, 52), (14, 48), (4, 66), (10, 92), (38, 80)], "emerald", (24, 56), fold_count=5.5, fold_depth=0.24, mat=MAT_CLOTH, trim_ramp="gold")
    # Swirling cosmic indigo-gold galaxy whirlpool opening right out of sleeve mouth!
    c.draw_radial_glow(19, 71, 18, (132, 178, 255), 0.56, mat=MAT_EMISSIVE, rings=4)
    c.fill_shaded_ellipse(19, 71, 12.6, 15.0, "indigo", mat=MAT_CRYSTAL, outline=True, light_bias=-0.16)
    c.draw_bagua_halo(19, 71, 11.4, 6.2, "pale_gold", mat=MAT_EMISSIVE, spokes=8, squash_y=1.12)
    c.draw_bezier_ribbon((11, 65), (17, 62), (24, 68), (22, 77), 1.6, 0.8, "thunder", mat=MAT_EMISSIVE, outline=False)
    c.px(19, 71, (255, 255, 245), MAT_EMISSIVE)
    for sx, sy in ((14, 66), (24, 67), (16, 77), (23, 76)):
        c.px(sx, sy, (255, 248, 195), MAT_EMISSIVE)

    # 4. FOREGROUND RIGHT: PALM CRADLING LUMINOUS BABY-SHAPED GINSENG FRUIT (晶莹人形人参果)!
    c.draw_drapery_poly([(65, 52), (83, 60), (80, 84), (60, 76)], "celadon", (70, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="antique_gold")
    c.fill_shaded_ellipse(77, 68, 3.4, 2.6, "skin", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(77, 53, 15, (255, 232, 148), 0.52, mat=MAT_EMISSIVE, rings=4)
    # Adorable translucent jade-peach baby-shaped Ginseng Fruit silhouette with glowing emerald leaf crown!
    c.fill_shaded_ellipse(77, 48, 4.4, 4.2, "pale_gold", mat=MAT_CRYSTAL, outline=True, light_bias=0.28)  # fruit head
    c.fill_shaded_ellipse(77, 56, 4.8, 5.4, "peach_pink", mat=MAT_CRYSTAL, outline=True, light_bias=0.24)  # fruit body
    c.fill_shaded_ellipse(72, 54, 1.8, 1.5, "pale_gold", mat=MAT_CRYSTAL, outline=False)  # tiny arms
    c.fill_shaded_ellipse(82, 54, 1.8, 1.5, "pale_gold", mat=MAT_CRYSTAL, outline=False)
    c.px(76, 48, (92, 52, 42), MAT_CRYSTAL)  # tiny cute closed eyes
    c.px(78, 48, (92, 52, 42), MAT_CRYSTAL)
    c.fill_shaded_ellipse(75, 42, 3.0, 1.4, "emerald", mat=MAT_WEAPON_JADE, outline=False)  # twin emerald leaves
    c.fill_shaded_ellipse(80, 42, 3.0, 1.4, "emerald", mat=MAT_WEAPON_JADE, outline=False)

    # 5. V4 PATRIARCH OF EARTHLY IMMORTALS HEAD + JADE-BRONZE EARTH-IMMORTAL CROWN!
    hx, hy = 50, 36
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="sovereign_sage", skin_ramp="skin", hair_ramp="dark_hair",
        eye_color=(122, 255, 178), facing=1, scale=1.04, beard_style="sovereign", beard_ramp="dark_hair", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 10, 18, 11, "antique_gold", gem_col=(92, 255, 168), style="daoist")

    c.draw_sparkle_stars([(19, 57, 2), (77, 40, 2), (10, 72, 2), (86, 52, 1)], (208, 255, 212))
    c.apply_elemental_rim_light((118, 252, 172), rim_dir=(0.80, -0.35), strength=0.70, dual=True, rim_color_b=(255, 232, 138))
    c.apply_silhouette_outline(ink=(10, 20, 16), sel_out=True)
    return c


def draw_xiwangmu() -> PixelCanvas:
    """V4 New (Mystic): 昆仑瑶池西王母 — Regal Kunlun Empress, Nine-Tail Golden Phoenix Crown with dangling step-shakes, 3000-Year Immortal Peach & Plain Cloud-Boundary Banner!"""
    c = PixelCanvas(W, H)
    # 1. Backdrop (A=28..48): Opulent Kunlun Jade-Pool rosy-gold & emerald twilight + Auspicious Clouds!
    c.fill_sky_gradient(hex_rgb("#1C0A1C"), hex_rgb("#541D3E"), hex_rgb("#9E6242"), mat=MAT_SKY, mid_pos=0.58)
    c.draw_radial_glow(48, 36, 48, (255, 212, 138), 0.56, mat=MAT_BG_GLOW, rings=6)
    c.draw_bagua_halo(48, 38, 40, 34, "pale_gold", mat=MAT_BG_DHARMA, spokes=8, alpha=145)
    c.draw_clouds(98, "peach_pink", seed=2.9, count=4, mat=MAT_SKY, alpha=185)

    c.set_fg(True)

    # 2. FOREGROUND/MIDGROUND RIGHT: BILLOWING PLAIN CLOUD-BOUNDARY BANNER (素色云界旗) CLEAR OF CROWN!
    c.draw_capsule(85, 112, 87, 12, 2.1, 2.1, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.fill_shaded_ellipse(87, 12, 3.0, 3.0, "pale_gold", mat=MAT_EMISSIVE, outline=True)
    c.draw_drapery_poly([(87, 15), (69, 20), (70, 56), (80, 68), (86, 58)], "white_robe", (85, 18), fold_count=4.5, fold_depth=0.20, mat=MAT_CRYSTAL, trim_ramp="gold", trim_mat=MAT_WEAPON_GOLD)
    c.draw_cloud_scroll(78, 36, 0.95, "gold", MAT_EMISSIVE, flip_x=-1)

    # 3. Opulent Imperial-Gold, Peach-Rose & Emerald Empress Court Robes (雍容华贵昆仑女帝)!
    c.draw_drapery_poly([(35, 30), (59, 30), (66, 58), (62, 78), (32, 78), (28, 58)], "dark_hair", (47, 32), fold_count=5.0, fold_depth=0.18, mat=MAT_CLOTH)
    c.draw_bezier_ribbon((4, 96), (5, 44), (24, 24), (38, 48), 3.8, 2.0, "pale_gold", mat=MAT_SILK, folds=0.14, gold_edge=True)
    c.draw_drapery_poly([(33, 78), (61, 78), (74, 113), (20, 113)], "peach_pink", (47, 78), fold_count=6.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(35, 51), (59, 51), (55, 79), (39, 79)], "white_robe", (47, 51), fold_count=5.0, fold_depth=0.16, mat=MAT_CLOTH, bias=0.06)
    # Imperial phoenix-gold embroidered collar & waist sash
    c.draw_bezier_ribbon((37, 51), (44, 61), (49, 69), (53, 77), 2.6, 2.0, "gold", mat=MAT_GOLD, metallic=True)
    c.draw_bezier_ribbon((57, 51), (50, 61), (45, 69), (41, 77), 2.4, 1.9, "peach_pink", mat=MAT_SILK, outline=False)
    c.draw_drapery_poly([(36, 52), (16, 58), (16, 82), (36, 75)], "peach_pink", (24, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH, trim_ramp="gold")
    c.draw_drapery_poly([(58, 52), (74, 58), (72, 82), (56, 75)], "gold", (66, 56), fold_count=4.5, fold_depth=0.22, mat=MAT_GOLD, trim_ramp="peach_pink")
    c.draw_capsule(37, 78, 57, 78, 2.4, 2.4, "gold", mat=MAT_GOLD, metallic=True)
    c.fill_shaded_ellipse(47, 78, 3.8, 2.8, "emerald", mat=MAT_JADE, outline=True)

    # 4. FOREGROUND LEFT: REGAL PALM PRESENTING LUMINOUS 3000-YEAR IMMORTAL FLAT PEACH (三千年仙气蟠桃)!
    c.fill_shaded_ellipse(21, 66, 3.0, 2.2, "skin_pale", mat=MAT_SKIN, outline=True, dither=0.0)
    c.draw_radial_glow(20, 52, 16, (255, 162, 188), 0.56, mat=MAT_EMISSIVE, rings=4)
    # Lush heart-shaped pink-gold Immortal Flat Peach with emerald leaves & mist halo!
    c.fill_shaded_polygon([(20, 41), (27, 46), (29, 55), (20, 62), (11, 55), (13, 46)], "peach_pink", mat=MAT_CRYSTAL, outline=True, bias=0.20)
    c.fill_shaded_ellipse(17, 50, 3.0, 3.6, "pale_gold", mat=MAT_EMISSIVE, outline=False, alpha=165)
    c.fill_shaded_ellipse(14, 59, 4.2, 2.0, "emerald", mat=MAT_WEAPON_JADE, outline=True)
    c.fill_shaded_ellipse(26, 59, 4.2, 2.0, "emerald", mat=MAT_WEAPON_JADE, outline=True)
    c.px(18, 47, (255, 255, 250), MAT_EMISSIVE)

    # 5. V4 IMPERIAL EMPRESS HEAD + MAGNIFICENT NINE-TAIL PHOENIX CROWN & STEP-SHAKE HAIRPINS (九尾凤冠金步摇)!
    hx, hy = 47, 37
    c.draw_v4_head(
        cx=hx, cy=hy, archetype="goddess", skin_ramp="skin_pale", hair_ramp="dark_hair",
        eye_color=(255, 212, 86), facing=-1, scale=1.02, forehead_mark="goddess_jade", eye_emissive=True,
    )
    c.draw_crown(hx, hy - 9, 21, 12, "gold", gem_col=(255, 92, 142), style="phoenix")
    # Sweeping golden phoenix-tail crest plumes fanning wide across upper sky!
    c.draw_bezier_ribbon((hx - 6, hy - 18), (28, 7), (16, 6), (10, 15), 2.2, 0.8, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    c.draw_bezier_ribbon((hx + 6, hy - 18), (66, 7), (76, 6), (82, 13), 2.2, 0.8, "gold", mat=MAT_WEAPON_GOLD, metallic=True)
    # Ornate dangling golden step-shake hairpins (金步摇) framing cheeks!
    for side in (-1, 1):
        bx_s = hx + side * 12
        c.line(bx_s, hy - 8, bx_s + side * 2, hy + 4, RAMPS["gold"][3], MAT_GOLD)
        c.fill_shaded_ellipse(bx_s + side * 2, hy + 5, 1.8, 1.8, "peach_pink", mat=MAT_EMISSIVE, outline=False)

    brocade.xiwangmu(c)
    c.draw_sparkle_stars([(20, 39, 2), (82, 9, 2), (47, 11, 2), (12, 15, 1)], (255, 240, 198))
    c.apply_elemental_rim_light((255, 206, 138), rim_dir=(-0.78, -0.35), strength=0.70, dual=True, rim_color_b=(255, 148, 188))
    c.apply_silhouette_outline(ink=(20, 8, 20), sel_out=True)
    return c


ALL_CHARACTERS = [
    # --- 8 Core / Original Flagships ---
    ("sun_wukong", draw_sun_wukong),
    ("nezha", draw_nezha),
    ("yang_jian", draw_yang_jian),
    ("tongtian", draw_tongtian),
    ("yuanshi", draw_yuanshi),
    ("zhao_gongming", draw_zhao_gongming),
    ("nuwa", draw_nuwa),
    ("pangu", draw_pangu),
    # --- 8 Original Playable Deities (Upgraded V4) ---
    ("hou_yi", draw_hou_yi),
    ("jiang_ziya", draw_jiang_ziya),
    ("yunxiao", draw_yunxiao),
    ("zhu_bajie", draw_zhu_bajie),
    ("leizhenzi", draw_leizhenzi),
    ("sha_wujing", draw_sha_wujing),
    ("shiji", draw_shiji),
    ("baize", draw_baize),
    # --- 16 New V4 Playable Deities (Martial 5 / Immortal 6 / Mystic 5) ---
    ("xingtian", draw_xingtian),
    ("huang_feihu", draw_huang_feihu),
    ("jinling_shengmu", draw_jinling_shengmu),
    ("weihu", draw_weihu),
    ("deng_chanyu", draw_deng_chanyu),
    ("luya", draw_luya),
    ("hong_haier", draw_hong_haier),
    ("tieshan", draw_tieshan),
    ("taiyi", draw_taiyi),
    ("shen_gongbao", draw_shen_gongbao),
    ("longji", draw_longji),
    ("laojun", draw_laojun),
    ("fuxi", draw_fuxi),
    ("guanyin", draw_guanyin),
    ("zhenyuan", draw_zhenyuan),
    ("xiwangmu", draw_xiwangmu),
    # --- 5 Chapter Bosses (All V4) ---
    ("boss_aobing", draw_boss_aobing),
    ("boss_niumowang", draw_boss_niumowang),
    ("boss_lijing", draw_boss_lijing),
    ("boss_wenzhong", draw_boss_wenzhong),
    ("boss_luohou", draw_boss_luohou),
    # --- 6 Campaign Enemies ---
    ("enemy_yaksha", draw_enemy_yaksha),
    ("enemy_fire_demon", draw_enemy_fire_demon),
    ("enemy_sky_guard", draw_enemy_sky_guard),
    ("enemy_fox_spirit", draw_enemy_fox_spirit),
    ("enemy_thunder_warden", draw_enemy_thunder_warden),
    ("enemy_chaos_fiend", draw_enemy_chaos_fiend),
]


ILLUMINATED = {
    "enemy_fire_demon": faultlords.enemy_fire_demon,
    "enemy_chaos_fiend": faultlords.enemy_chaos_fiend,
    "boss_lijing": gate.boss_lijing,
    "enemy_sky_guard": gate.enemy_sky_guard,
    "tang_sanzang": sandalwood.tang_sanzang,
    "tang_sanzang_awakened": sandalwood.tang_sanzang_awakened,
    "tieshan": moonfan.tieshan,
    "tieshan_awakened": moonfan.tieshan_awakened,
    "hong_haier": sudhana.hong_haier,
    "hong_haier_awakened": sudhana.hong_haier_awakened,
    "zhu_bajie_awakened": pilgrims.zhu_bajie_awakened,
    "sha_wujing": pilgrims.sha_wujing,
    "sha_wujing_awakened": pilgrims.sha_wujing_awakened,
    "ao_bing": canopy.ao_bing,
    "ao_bing_awakened": canopy.ao_bing_awakened,
    "shen_gongbao": blacktide.shen_gongbao,
    "shen_gongbao_awakened": blacktide.shen_gongbao_awakened,
    "leizhenzi": thunderbird.leizhenzi,
    "leizhenzi_awakened": thunderbird.leizhenzi_awakened,
    "enemy_thunder_warden": thunderbird.enemy_thunder_warden,
    "jiang_ziya": investiture.jiang_ziya,
    "jiang_ziya_awakened": investiture.jiang_ziya_awakened,
    "xingtian": unbroken.xingtian,
    "xingtian_awakened": unbroken.xingtian_awakened,
    "yunxiao_awakened": river.yunxiao_awakened,
    "fuxi": reader.fuxi,
    "fuxi_awakened": reader.fuxi_awakened,
    "laojun": alchemy.laojun,
    "laojun_awakened": alchemy.laojun_awakened,
    "yuanshi": palace.yuanshi,
    "yuanshi_awakened": palace.yuanshi_awakened,
    "tongtian": sect.tongtian,
    "tongtian_awakened": sect.tongtian_awakened,
    "pangu": origin.pangu,
    "pangu_awakened": origin.pangu_awakened,
    "nuwa": earth.nuwa,
    "nuwa_awakened": earth.nuwa_awakened,
    "guanyin": mercy.guanyin,
    "guanyin_awakened": mercy.guanyin_awakened,
    "hou_yi": sunbow.hou_yi,
    "hou_yi_awakened": sunbow.hou_yi_awakened,
    "sun_wukong": sage.sun_wukong,
    "sun_wukong_awakened": sage.sun_wukong_awakened,
    "nezha": gongbi.nezha,
    "nezha_awakened": lotus.nezha_awakened,
    "yang_jian": marshals.yang_jian,
    "yang_jian_awakened": erlang.yang_jian_awakened,
    "yunxiao": celestials.yunxiao,
    "zhu_bajie": marshals.zhu_bajie,
    "baize": gongbi.baize,
    "baize_awakened": beasts.baize_awakened,
    "zhao_gongming": jie.zhao_gongming,
    "zhao_gongming_awakened": jie.zhao_gongming_awakened,
    "niu_mowang": bull.niu_mowang,
    "niu_mowang_awakened": bull.niu_mowang_awakened,
    "wen_zhong": jie.wen_zhong,
    "wen_zhong_awakened": jie.wen_zhong_awakened,
    "boss_aobing": foes.boss_aobing,
    "boss_niumowang": bull.boss_niumowang,
    "boss_wenzhong": jie.boss_wenzhong,
    "enemy_yaksha": foes.enemy_yaksha,
    "enemy_fox_spirit": foes.enemy_fox_spirit,
}

# The playable forms are different entries from their campaign adversaries.
NEW_HEROES = {
    "ao_bing": draw_boss_aobing,
    "wen_zhong": draw_boss_wenzhong,
    "niu_mowang": draw_boss_niumowang,
    "tang_sanzang": draw_guanyin,
}
ASCENSIONS = (
    "pangu", "nuwa", "fuxi", "xingtian", "hou_yi", "baize", "ao_bing",
    "laojun", "yuanshi", "nezha", "yang_jian", "jiang_ziya", "guanyin", "leizhenzi",
    "tongtian", "yunxiao", "zhao_gongming", "shen_gongbao", "wen_zhong",
    "sun_wukong", "zhu_bajie", "sha_wujing", "hong_haier", "tieshan", "niu_mowang", "tang_sanzang",
)


def build_all() -> None:
    OUT_ASSETS.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    models = dict(ALL_CHARACTERS) | NEW_HEROES
    adversaries = [cid for cid in models if cid.startswith(("boss_", "enemy_"))]
    roster = {key: models[key] for key in ASCENSIONS}
    roster.update({key + "_awakened": models[key] for key in ASCENSIONS})
    roster.update({key: models[key] for key in adversaries})
    cols = 8
    rows = math.ceil(len(roster) / cols)
    # Eight columns fit 63 full-resolution frames on a 2048 square texture.
    pad = 4
    width, height = 2 * W, 2 * H
    cell_w = width + pad
    cell_h = height + pad
    atlas_w = cols * cell_w + pad
    atlas_h = rows * cell_h + pad

    color_atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    mask_atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    meta_frames: dict[str, dict] = {}

    assert max(atlas_w, atlas_h) <= 2048
    for idx, (cid, fn) in enumerate(roster.items()):
        col_i = idx % cols
        row_i = idx // cols
        x = pad + col_i * cell_w
        y = pad + row_i * cell_h
        key = cid if cid in ILLUMINATED else cid.removesuffix("_awakened")
        if key in ILLUMINATED:
            im_col, im_mask = ILLUMINATED[key]()
        else:
            im_col, im_mask = [im.resize((width, height), Image.Resampling.NEAREST)
                               for im in fn().to_images()]
        assert im_col.size == im_mask.size == (width, height), cid
        color_atlas.paste(im_col, (x, y))
        mask_atlas.paste(im_mask, (x, y))
        meta_frames[cid] = {
            "x": x,
            "y": y,
            "w": width,
            "h": height,
            "u0": round(x / atlas_w, 6),
            "v0": round(y / atlas_h, 6),
            "u1": round((x + width) / atlas_w, 6),
            "v1": round((y + height) / atlas_h, 6),
        }

    color_atlas.save(OUT_ASSETS / "cards_atlas.png", optimize=True)
    mask_atlas.save(OUT_ASSETS / "cards_mask_atlas.png", optimize=True)
    # Indexed transparency makes the same-cut silhouette available to CSS
    # without canvas readback, material sampling or another frame manifest.
    silhouettes = mask_atlas.getchannel("A").point([int(a >= 89) for a in range(256)])
    silhouettes.putpalette((0, 0, 0, 255, 255, 255))
    silhouettes.save(OUT_ASSETS / "cards_figure_atlas.png", bits=1, transparency=0, optimize=True)
    with open(OUT_ASSETS / "cards_atlas.json", "w", encoding="utf-8") as f:
        json.dump({"width": atlas_w, "height": atlas_h, "frames": meta_frames}, f, indent=2)

    color_atlas.save(PREVIEW_DIR / "deities_all_sheet.png")
    color_atlas.save(PREVIEW_DIR / "deities_contact_sheet.png")
    mask_atlas.save(PREVIEW_DIR / "deities_mask_sheet.png")

    # Matched pairs always occupy adjacent slots on the inspection sheet.
    def proof(groups, columns, name):
        n = len(groups[0])
        stride = n*(width+6)+18
        sheet = Image.new("RGBA", (stride*columns+12,
                          (height+18)*math.ceil(len(groups)/columns)+12), (14, 18, 28, 255))
        for idx, group in enumerate(groups):
            for offset, key in enumerate(group):
                fr = meta_frames[key]
                cell = fr["x"], fr["y"], fr["x"]+width, fr["y"]+height
                dx = 12+idx%columns*stride+offset*(width+6)
                dy = 12+idx//columns*(height+18)
                sheet.paste(color_atlas.crop(cell), (dx,dy))
        sheet.save(PREVIEW_DIR / name)

    proof([(key,key+"_awakened") for key in ASCENSIONS], 4, "deities_ascensions.png")
    proof([(key,) for key in adversaries], 4, "deities_campaign.png")

    print(f"[OK] Regenerated {len(roster)} portrait slots + material masks ({atlas_w}x{atlas_h})")


if __name__ == "__main__":
    build_all()
