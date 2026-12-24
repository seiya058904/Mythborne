#!/usr/bin/env python3
"""
Artisanal 2.5D Pixel Art & Material Mask Authoring Toolkit for Mythborne (V4 — Collector Grade).
Key techniques:
  - Crisp painter-clustered cel shading (zero muddy skin speckle, rich hue-shifted ramps)
  - V4 3/4 expressive portrait head engine (6 mythic archetypes, double-eyelid eyes, brow shadow,
    specular hair-ribbon clusters, sculpted nose/lips, selective ink outlines)
  - Directional drapery fold shaders, articulated fish-scale armor (鱼鳞甲), Taotie cloud-thunder
    relief (饕餮云雷纹), sculpted gripping hands & Daoist sword-mudras
  - Four-Tier Spirit Treasure Palettes (后天青铜古玉 / 先天紫霄玄光 / 先天朱漆曜金 / 混沌归墟鸿蒙 + 功德印)
  - True foreshortened perspective arena rituals (Bagua/Five-Elem/Sword arrays) & Xuanmo ink palettes
  - Strict 4-channel physical Material Mask calibration:
      R = Metallic (0 on skin/cloth; 220..255 on armor/gold/bronze/weapons)
      G = Holo/Jade/Dharma/Pearls (0 on skin/cloth; 200..255 on jade/halos/pearls/dharma)
      B = Emissive (0 on skin/cloth & Houtian treasures; 220..255 on eyes/flames/sword-edges)
      A = 3-Tier Parallax Depth (Backdrop 25..50 | Subject 140..165 | Foreground 230..255)
"""
from __future__ import annotations

import math
from typing import Sequence
import numpy as np
from PIL import Image

# 先天八卦. Clockwise from Qian, first line at the inside. 1 denotes yang.
XIANTIAN = (7, 6, 2, 4, 0, 1, 5, 3)

BAYER4 = np.array(
    [
        [0, 8, 2, 10],
        [12, 4, 14, 6],
        [3, 11, 1, 9],
        [15, 7, 13, 5],
    ],
    dtype=np.float32,
) / 16.0


def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def lerp_rgb(c0: tuple[int, int, int], c1: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    t = max(0.0, min(1.0, t))
    return (
        int(round(c0[0] + (c1[0] - c0[0]) * t)),
        int(round(c0[1] + (c1[1] - c0[1]) * t)),
        int(round(c0[2] + (c1[2] - c0[2]) * t)),
    )


# 1px Iridescent accents for Chaos Treasures (混沌至宝归墟鸿蒙)
CHAOS_IRID_CYAN = hex_rgb("#7CE8FF")
CHAOS_IRID_VIOLET = hex_rgb("#D7AEFF")
CHAOS_IRID_GOLD = hex_rgb("#FFE394")
CHAOS_STAR_WHITE = hex_rgb("#F5F7FF")

# Merit badge palette (功德角标: 朱砂印 / 玄黄暖白瑞气)
MERIT_GOLD = hex_rgb("#FCEBA6")
MERIT_GOLD_DEEP = hex_rgb("#C99A3B")
MERIT_CINNABAR = hex_rgb("#C82824")
MERIT_CINNABAR_HI = hex_rgb("#F05A48")
MERIT_CINNABAR_DARK = hex_rgb("#5C0C10")

RAMPS: dict[str, list[tuple[int, int, int]]] = {
    # Rich hue-shifted 5-stop pixel art ramps (cool deep shadows -> vibrant mids -> warm highlights)
    "gold": [hex_rgb("#3A180A"), hex_rgb("#8A4714"), hex_rgb("#DF9A26"), hex_rgb("#FEDB68"), hex_rgb("#FFFBE2")],
    "antique_gold": [hex_rgb("#30180C"), hex_rgb("#70441B"), hex_rgb("#B87F32"), hex_rgb("#E8BE62"), hex_rgb("#FCF0BE")],
    "pale_gold": [hex_rgb("#422E1A"), hex_rgb("#8B6E3D"), hex_rgb("#D5BA7A"), hex_rgb("#F5E7BC"), hex_rgb("#FFFDF2")],
    "crimson": [hex_rgb("#2C0613"), hex_rgb("#751022"), hex_rgb("#CA2430"), hex_rgb("#F66246"), hex_rgb("#FFC298")],
    "imperial_red": [hex_rgb("#26050D"), hex_rgb("#620D1A"), hex_rgb("#B21D27"), hex_rgb("#E84F3E"), hex_rgb("#FFB68A")],
    "vermilion": [hex_rgb("#3F0B10"), hex_rgb("#962018"), hex_rgb("#E84822"), hex_rgb("#FF8C36"), hex_rgb("#FFE18C")],
    "flame": [hex_rgb("#5E0E18"), hex_rgb("#CA2C18"), hex_rgb("#FA781E"), hex_rgb("#FFDB4C"), hex_rgb("#FFFEE8")],
    "jade": [hex_rgb("#082428"), hex_rgb("#145952"), hex_rgb("#2CA388"), hex_rgb("#76E2BA"), hex_rgb("#D8FFF0")],
    "celadon": [hex_rgb("#132625"), hex_rgb("#2B524C"), hex_rgb("#50857B"), hex_rgb("#8EC0B4"), hex_rgb("#D2EFE7")],
    "silk_cyan": [hex_rgb("#0A262D"), hex_rgb("#19565E"), hex_rgb("#3BA199"), hex_rgb("#8AE2CE"), hex_rgb("#E0FFF6")],
    "azure": [hex_rgb("#081430"), hex_rgb("#153C74"), hex_rgb("#2A79C8"), hex_rgb("#6EC5FF"), hex_rgb("#D8F5FF")],
    "indigo": [hex_rgb("#0C0A20"), hex_rgb("#1D1B4A"), hex_rgb("#363C82"), hex_rgb("#6A79C2"), hex_rgb("#B8C6FA")],
    "violet": [hex_rgb("#160828"), hex_rgb("#401868"), hex_rgb("#7B38B0"), hex_rgb("#BC7AF2"), hex_rgb("#EED8FF")],
    "silver": [hex_rgb("#181E32"), hex_rgb("#42506E"), hex_rgb("#8497B6"), hex_rgb("#C9DAEE"), hex_rgb("#F5FBFF")],
    "obsidian": [hex_rgb("#080912"), hex_rgb("#161A2B"), hex_rgb("#2B344D"), hex_rgb("#4E5C7C"), hex_rgb("#8698BC")],
    "ink_black": [hex_rgb("#07060D"), hex_rgb("#121120"), hex_rgb("#232238"), hex_rgb("#3F3E5E"), hex_rgb("#6D6D94")],
    "bronze": [hex_rgb("#26120B"), hex_rgb("#5C331D"), hex_rgb("#995E36"), hex_rgb("#CE935E"), hex_rgb("#F4CFA0")],
    "earth": [hex_rgb("#22140F"), hex_rgb("#523222"), hex_rgb("#8B5F3E"), hex_rgb("#C49668"), hex_rgb("#EED3AA")],
    "skin": [hex_rgb("#5C2528"), hex_rgb("#A65649"), hex_rgb("#E09678"), hex_rgb("#F8C6A6"), hex_rgb("#FFEAD8")],
    "skin_pale": [hex_rgb("#563042"), hex_rgb("#9A6776"), hex_rgb("#D8ACAE"), hex_rgb("#F3D7D4"), hex_rgb("#FFF4F0")],
    "skin_dark": [hex_rgb("#1E0F0F"), hex_rgb("#42231E"), hex_rgb("#704032"), hex_rgb("#9E664E"), hex_rgb("#CFA082")],
    "titan_skin": [hex_rgb("#3A1912"), hex_rgb("#743A24"), hex_rgb("#AE643F"), hex_rgb("#DC9364"), hex_rgb("#F7CAA2")],
    "monkey_fur": [hex_rgb("#3A150A"), hex_rgb("#7E3816"), hex_rgb("#C66C26"), hex_rgb("#F0A646"), hex_rgb("#FEE294")],
    "pig_skin": [hex_rgb("#56242E"), hex_rgb("#9E4C58"), hex_rgb("#DF8488"), hex_rgb("#F7B6B4"), hex_rgb("#FFE3DF")],
    "white_robe": [hex_rgb("#2B3650"), hex_rgb("#617290"), hex_rgb("#AAB9D2"), hex_rgb("#E2ECF6"), hex_rgb("#FFFFFF")],
    "dark_hair": [hex_rgb("#080712"), hex_rgb("#15182C"), hex_rgb("#2A3252"), hex_rgb("#4C5A82"), hex_rgb("#8498C4")],
    "thunder": [hex_rgb("#16204A"), hex_rgb("#355EB4"), hex_rgb("#62B4FF"), hex_rgb("#C4EEFF"), hex_rgb("#FFFFFF")],
    "chaos": [hex_rgb("#130620"), hex_rgb("#44125E"), hex_rgb("#95288D"), hex_rgb("#F26094"), hex_rgb("#FFE0A0")],
    "stone": [hex_rgb("#1A1D26"), hex_rgb("#3E4454"), hex_rgb("#6D7688"), hex_rgb("#A6B1C4"), hex_rgb("#DCE4F0")],
    "emerald": [hex_rgb("#07261C"), hex_rgb("#135C3B"), hex_rgb("#2BA25C"), hex_rgb("#76DF86"), hex_rgb("#D6FFC8")],
    "peach_pink": [hex_rgb("#56142A"), hex_rgb("#A42E50"), hex_rgb("#E46180"), hex_rgb("#FFA0B6"), hex_rgb("#FFDFEA")],
    "lotus_pink": [hex_rgb("#451028"), hex_rgb("#8C224C"), hex_rgb("#D44A74"), hex_rgb("#FA92B2"), hex_rgb("#FFE0EA")],
    # === FOUR-TIER SPIRIT TREASURE PALETTES (STRICT SPEC) ===
    # 1. 后天灵宝（青铜古玉）: #1E2E2D, #3E6A65, #8C7355, #9ECBC3, #C4A77D
    "houtian_jade": [hex_rgb("#142020"), hex_rgb("#1E2E2D"), hex_rgb("#3E6A65"), hex_rgb("#6E9E96"), hex_rgb("#9ECBC3")],
    "houtian_bronze": [hex_rgb("#1E2E2D"), hex_rgb("#574634"), hex_rgb("#8C7355"), hex_rgb("#AC906B"), hex_rgb("#C4A77D")],
    # 2. 先天灵宝（紫霄玄光）: #27113E, #4A2370, #9C5CE8, #E5D1FF, #F3E8FF
    "xiantian_violet": [hex_rgb("#27113E"), hex_rgb("#4A2370"), hex_rgb("#9C5CE8"), hex_rgb("#E5D1FF"), hex_rgb("#F3E8FF")],
    "xiantian_silver": [hex_rgb("#1C1030"), hex_rgb("#46356A"), hex_rgb("#8274B0"), hex_rgb("#CEC4ED"), hex_rgb("#F3E8FF")],
    # 3. 先天至宝（朱漆曜金）: #470E0E, #7A1B1B, #D9A02E, #FFD166, #FFF3B0
    "zhibao_lacquer": [hex_rgb("#2B0708"), hex_rgb("#470E0E"), hex_rgb("#7A1B1B"), hex_rgb("#B23426"), hex_rgb("#E06644")],
    "zhibao_gold": [hex_rgb("#470E0E"), hex_rgb("#925718"), hex_rgb("#D9A02E"), hex_rgb("#FFD166"), hex_rgb("#FFF3B0")],
    # 4. 混沌至宝（归墟鸿蒙）: #09070E, #0F0D18, #F5F7FF + 1px irid #7CE8FF/#D7AEFF/#FFE394
    "chaos_void": [hex_rgb("#09070E"), hex_rgb("#0F0D18"), hex_rgb("#242138"), hex_rgb("#6E7499"), hex_rgb("#F5F7FF")],
    "chaos_bell": [hex_rgb("#09070E"), hex_rgb("#191729"), hex_rgb("#3D405E"), hex_rgb("#96A0C4"), hex_rgb("#F5F7FF")],
    # === DEEP XUANMO HD-2D BATTLEFIELD PALETTES (#12131A - #1B1822 foundation) ===
    "xuanmo_slate": [hex_rgb("#090A10"), hex_rgb("#12131A"), hex_rgb("#1B1822"), hex_rgb("#2B2838"), hex_rgb("#49445D")],
    "xuanmo_teal": [hex_rgb("#070B10"), hex_rgb("#10161D"), hex_rgb("#17222B"), hex_rgb("#243744"), hex_rgb("#3E5F70")],
    "xuanmo_basalt": [hex_rgb("#0B080B"), hex_rgb("#151115"), hex_rgb("#20181D"), hex_rgb("#33252C"), hex_rgb("#523C43")],
    "xuanmo_lapis": [hex_rgb("#080B14"), hex_rgb("#121520"), hex_rgb("#1B1F30"), hex_rgb("#2A324D"), hex_rgb("#46537C")],
    "xuanmo_abyss": [hex_rgb("#07060E"), hex_rgb("#12101B"), hex_rgb("#1C1728"), hex_rgb("#2D2542"), hex_rgb("#4C406B")],
    # Legacy scene ramps (retained for compatibility)
    "dark_jade_slate": [hex_rgb("#060D14"), hex_rgb("#0E1A24"), hex_rgb("#162834"), hex_rgb("#223F4E"), hex_rgb("#386575")],
    "dark_volcanic": [hex_rgb("#0A070A"), hex_rgb("#161116"), hex_rgb("#221A20"), hex_rgb("#362830"), hex_rgb("#554049")],
    "dark_lapis": [hex_rgb("#080B16"), hex_rgb("#121728"), hex_rgb("#1B233C"), hex_rgb("#2A365A"), hex_rgb("#455785")],
    "dark_violet_slate": [hex_rgb("#090713"), hex_rgb("#141022"), hex_rgb("#1F1933"), hex_rgb("#31274E"), hex_rgb("#4E3E78")],
    "dark_chaos_stone": [hex_rgb("#07060E"), hex_rgb("#12101D"), hex_rgb("#1C172B"), hex_rgb("#2D2544"), hex_rgb("#4C406E")],
    "kelp": [hex_rgb("#041416"), hex_rgb("#0B2B2C"), hex_rgb("#154B44"), hex_rgb("#267565"), hex_rgb("#4AA88D")],
    "coral_dark": [hex_rgb("#220711"), hex_rgb("#521222"), hex_rgb("#8C2232"), hex_rgb("#C9444B"), hex_rgb("#F27C6E")],
}

RAMP_ARRAYS: dict[str, np.ndarray] = {k: np.array(v, dtype=np.uint8) for k, v in RAMPS.items()}

# ==============================================================================
# STRICT 4-CHANNEL PHYSICAL MATERIAL MASK PRESETS (V4 Calibrated)
#   R = Metallic: 0 on skin/cloth; 220..255 on armor/gold/bronze/weapons
#   G = Jade / Dharma Avatar / Pearls / Holo: 0 on skin/cloth; 200..255
#   B = Emissive: 0 on skin/cloth & Houtian treasures; 220..255 on eyes/flames/edges
#   A = 3-Tier Parallax Depth: Backdrop 25..50 | Body 140..165 | Foreground 230..255
# ==============================================================================
MAT_SKY = (0, 0, 0, 28)
MAT_BG_GLOW = (0, 155, 60, 38)
MAT_AURA_HOLO = (0, 225, 95, 44)
MAT_BG_DHARMA = (0, 220, 75, 48)

MAT_SKIN = (0, 0, 0, 152)
MAT_CLOTH = (0, 0, 0, 146)
MAT_FUR = (0, 0, 0, 150)
MAT_SILK = (0, 0, 0, 154)
MAT_EYE_GLOW = (0, 45, 245, 154)  # Eyes locked to face depth (A=154) so they NEVER detach!

MAT_GOLD = (246, 20, 0, 158)
MAT_SILVER = (234, 28, 0, 158)
MAT_BRONZE = (226, 10, 0, 156)
MAT_JADE = (18, 232, 16, 160)

# Houtian Treasure strict matte patina presets (B=0 ALWAYS!)
MAT_HOUTIAN_BRONZE = (232, 0, 0, 158)
MAT_HOUTIAN_JADE = (0, 220, 0, 156)
MAT_HOUTIAN_FG_BRONZE = (240, 0, 0, 236)
MAT_HOUTIAN_FG_JADE = (0, 226, 0, 234)

MAT_FG_CLOTH = (0, 0, 0, 232)
MAT_FG_SILK = (0, 0, 0, 236)
MAT_FG_DHARMA = (0, 228, 120, 238)
MAT_CRYSTAL = (40, 248, 85, 242)
MAT_EMISSIVE = (10, 70, 252, 248)
MAT_WEAPON_GOLD = (252, 36, 0, 244)
MAT_WEAPON_SILVER = (242, 40, 0, 244)
MAT_WEAPON_JADE = (45, 244, 88, 246)
MAT_WEAPON_FIRE = (28, 78, 252, 250)
MAT_WEAPON_EDGE = (110, 88, 250, 252)


class PixelCanvas:
    def __init__(self, w: int, h: int) -> None:
        self.w = w
        self.h = h
        self.rgb = np.zeros((h, w, 4), dtype=np.uint8)
        self.mat = np.zeros((h, w, 4), dtype=np.uint8)
        self.fg = np.zeros((h, w), dtype=np.bool_)
        self.recording_fg = False
        self._bayer = np.tile(BAYER4, ((h + 3) // 4, (w + 3) // 4))[:h, :w]

    def set_fg(self, flag: bool) -> None:
        self.recording_fg = flag

    def px(
        self,
        x: int,
        y: int,
        color: tuple[int, int, int] | tuple[int, int, int, int],
        mat: tuple[int, int, int, int] | None = None,
    ) -> None:
        if x < 0 or y < 0 or x >= self.w or y >= self.h:
            return
        if len(color) == 3:
            r, g, b = color
            a = 255
        else:
            r, g, b, a = color
        if a <= 0:
            return
        if a >= 255 or self.rgb[y, x, 3] == 0:
            self.rgb[y, x] = (r, g, b, a)
        else:
            fa = a / 255.0
            inv = 1.0 - fa
            self.rgb[y, x, 0] = int(r * fa + self.rgb[y, x, 0] * inv)
            self.rgb[y, x, 1] = int(g * fa + self.rgb[y, x, 1] * inv)
            self.rgb[y, x, 2] = int(b * fa + self.rgb[y, x, 2] * inv)
            self.rgb[y, x, 3] = min(255, int(a + self.rgb[y, x, 3] * inv))
        if mat is not None:
            if a >= 200:
                self.mat[y, x] = mat
            else:
                fa = a / 255.0
                for c in range(4):
                    self.mat[y, x, c] = max(int(self.mat[y, x, c]), int(mat[c] * fa))
        if self.recording_fg and a >= 180:
            self.fg[y, x] = True

    def line(
        self,
        x0: int,
        y0: int,
        x1: int,
        y1: int,
        color: tuple[int, int, int] | tuple[int, int, int, int],
        mat: tuple[int, int, int, int] | None = None,
    ) -> None:
        """Crisp 1px Bresenham pixel line."""
        dx = abs(x1 - x0)
        dy = -abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx + dy
        x, y = x0, y0
        while True:
            self.px(x, y, color, mat)
            if x == x1 and y == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x += sx
            if e2 <= dx:
                err += dx
                y += sy

    def rect_frame(
        self,
        x0: int,
        y0: int,
        x1: int,
        y1: int,
        color: tuple[int, int, int] | tuple[int, int, int, int],
        mat: tuple[int, int, int, int] | None = None,
    ) -> None:
        for x in range(x0, x1 + 1):
            self.px(x, y0, color, mat)
            self.px(x, y1, color, mat)
        for y in range(y0 + 1, y1):
            self.px(x0, y, color, mat)
            self.px(x1, y, color, mat)

    def sample_ramp(self, ramp_name: str, v: float, x: int, y: int, dither: float = 0.25) -> tuple[int, int, int]:
        ramp = RAMPS[ramp_name]
        n = len(ramp) - 1
        t = max(0.0, min(1.0, v)) * n
        lo = int(math.floor(t))
        hi = min(n, lo + 1)
        frac = t - lo
        if dither <= 0.0:
            return ramp[hi] if frac >= 0.5 else ramp[lo]
        thresh = 0.5 + (float(BAYER4[y & 3, x & 3]) - 0.5) * dither
        return ramp[hi] if frac > thresh else ramp[lo]

    def _sample_ramp_grid(
        self,
        ramp_name: str,
        val: np.ndarray,
        y0: int,
        y1: int,
        x0: int,
        x1: int,
        dither: float = 0.25,
    ) -> np.ndarray:
        ramp = RAMP_ARRAYS[ramp_name]
        n = len(ramp) - 1
        t = np.clip(val, 0.0, 1.0) * n
        lo = np.floor(t).astype(np.int32)
        hi = np.minimum(n, lo + 1)
        frac = t - lo
        if dither <= 0.0:
            idx = np.where(frac >= 0.5, hi, lo)
        else:
            b = self._bayer[y0 : y1 + 1, x0 : x1 + 1]
            thresh = 0.5 + (b - 0.5) * dither
            idx = np.where(frac > thresh, hi, lo)
        return ramp[idx]

    def _write_masked_region(
        self,
        y0: int,
        y1: int,
        x0: int,
        x1: int,
        mask: np.ndarray,
        cols: np.ndarray,
        alpha: int,
        mat: tuple[int, int, int, int] | None,
    ) -> None:
        if not np.any(mask) or alpha <= 0:
            return
        rgb_sub = self.rgb[y0 : y1 + 1, x0 : x1 + 1]
        if alpha >= 255:
            rgb_sub[mask, :3] = cols[mask]
            rgb_sub[mask, 3] = 255
        else:
            fa = alpha / 255.0
            inv = 1.0 - fa
            cur_a = rgb_sub[:, :, 3]
            opaque_write = mask & (cur_a == 0)
            blend_write = mask & (cur_a > 0)
            if np.any(opaque_write):
                rgb_sub[opaque_write, :3] = cols[opaque_write]
                rgb_sub[opaque_write, 3] = alpha
            if np.any(blend_write):
                src = cols[blend_write].astype(np.float32)
                dst = rgb_sub[blend_write, :3].astype(np.float32)
                rgb_sub[blend_write, :3] = np.clip(src * fa + dst * inv, 0, 255).astype(np.uint8)
                rgb_sub[blend_write, 3] = np.minimum(
                    255, (alpha + cur_a[blend_write].astype(np.float32) * inv).astype(np.int32)
                ).astype(np.uint8)
        if mat is not None:
            mat_sub = self.mat[y0 : y1 + 1, x0 : x1 + 1]
            if alpha >= 200:
                mat_sub[mask] = mat
            else:
                fa = alpha / 255.0
                m_scaled = np.array([int(c * fa) for c in mat], dtype=np.uint8)
                mat_sub[mask] = np.maximum(mat_sub[mask], m_scaled)
        if self.recording_fg and alpha >= 180:
            self.fg[y0 : y1 + 1, x0 : x1 + 1][mask] = True

    def fill_sky_gradient(
        self,
        top_col: tuple[int, int, int],
        mid_col: tuple[int, int, int],
        bot_col: tuple[int, int, int],
        mat: tuple[int, int, int, int] = MAT_SKY,
        mid_pos: float = 0.5,
    ) -> None:
        ys = np.linspace(0.0, 1.0, self.h, dtype=np.float32)[:, None]
        tt = np.clip(ys + (self._bayer - 0.5) * 0.06, 0.0, 1.0)
        c0 = np.array(top_col, dtype=np.float32)
        c1 = np.array(mid_col, dtype=np.float32)
        c2 = np.array(bot_col, dtype=np.float32)
        k1 = np.clip(tt / max(0.05, mid_pos), 0.0, 1.0)[:, :, None]
        k2 = np.clip((tt - mid_pos) / max(0.05, 1.0 - mid_pos), 0.0, 1.0)[:, :, None]
        upper = c0 * (1.0 - k1) + c1 * k1
        lower = c1 * (1.0 - k2) + c2 * k2
        rgb = np.where((tt < mid_pos)[:, :, None], upper, lower)
        self.rgb[:, :, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
        self.rgb[:, :, 3] = 255
        self.mat[:, :] = mat

    def draw_radial_glow(
        self,
        cx: float,
        cy: float,
        radius: float,
        color: tuple[int, int, int],
        strength: float = 0.6,
        mat: tuple[int, int, int, int] | None = MAT_BG_GLOW,
        rings: int = 6,
    ) -> None:
        x0 = max(0, int(cx - radius - 1))
        x1 = min(self.w - 1, int(cx + radius + 1))
        y0 = max(0, int(cy - radius - 1))
        y1 = min(self.h - 1, int(cy + radius + 1))
        if x0 > x1 or y0 > y1:
            return
        yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
        d = np.hypot(xx - cx, yy - cy) / max(1.0, radius)
        inside = d < 1.0
        if not np.any(inside):
            return
        f = np.where(inside, np.power(np.maximum(0.0, 1.0 - d), 1.65), 0.0)
        b = self._bayer[y0 : y1 + 1, x0 : x1 + 1]
        q = np.floor(f * rings + b * 0.65) / rings
        a = np.clip(q * strength, 0.0, 1.0)
        active = a > 0.02
        if not np.any(active):
            return
        rgb_sub = self.rgb[y0 : y1 + 1, x0 : x1 + 1]
        col_arr = np.array(color, dtype=np.float32)
        added = rgb_sub[active, :3].astype(np.float32) + col_arr * a[active, None]
        rgb_sub[active, :3] = np.clip(added, 0, 255).astype(np.uint8)
        rgb_sub[active, 3] = np.maximum(rgb_sub[active, 3], (a[active] * 255).astype(np.uint8))
        if mat is not None:
            mat_act = a > 0.22
            if np.any(mat_act):
                mat_sub = self.mat[y0 : y1 + 1, x0 : x1 + 1]
                for ch in range(3):
                    if mat[ch] > 0:
                        mat_sub[mat_act, ch] = np.maximum(mat_sub[mat_act, ch], (mat[ch] * a[mat_act]).astype(np.uint8))

    def draw_bagua_halo(
        self,
        cx: float,
        cy: float,
        r_outer: float,
        r_inner: float,
        ramp_name: str = "gold",
        mat: tuple[int, int, int, int] = MAT_AURA_HOLO,
        spokes: int = 8,
        alpha: int = 255,
        squash_y: float = 1.0,
    ) -> None:
        """Draws a circular or foreshortened perspective (squash_y < 1) Bagua trigram halo."""
        sy = max(0.15, squash_y)
        x0 = max(0, int(cx - r_outer - 2))
        x1 = min(self.w - 1, int(cx + r_outer + 2))
        y0 = max(0, int(cy - r_outer * sy - 2))
        y1 = min(self.h - 1, int(cy + r_outer * sy + 2))
        ramp = RAMPS[ramp_name]
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                dx = x - cx
                dy = (y - cy) / sy
                d = math.hypot(dx, dy)
                ang = math.atan2(dy, dx)
                tol = 0.78 if sy >= 0.85 else 1.05
                if abs(d - r_outer) <= tol or abs(d - r_inner) <= tol:
                    col = ramp[3] if (dx + dy) < 0 else ramp[2]
                    self.px(x, y, (col[0], col[1], col[2], alpha), mat)
                elif r_inner + 1.3 < d < r_outer - 1.3:
                    sector = ((ang + math.pi) / (2 * math.pi)) * spokes
                    sf = sector - math.floor(sector)
                    si = int(math.floor(sector)) % spokes
                    if 0.18 < sf < 0.82:
                        rf = (d - r_inner) / max(1.0, r_outer - r_inner)
                        is_bar = (0.18 < rf < 0.32) or (0.45 < rf < 0.58) or (0.70 < rf < 0.84)
                        gap = ((si + int(rf * 3)) % 2 == 1) and (0.43 < sf < 0.57)
                        if is_bar and not gap:
                            col = ramp[2] if (dx + dy) >= 0 else ramp[3]
                            self.px(x, y, (col[0], col[1], col[2], alpha), mat)

    def draw_taiji_medallion(
        self,
        cx: float,
        cy: float,
        radius: float,
        yang_ramp: str = "pale_gold",
        yin_ramp: str = "obsidian",
        rim_ramp: str = "gold",
        mat_rim: tuple[int, int, int, int] = MAT_GOLD,
        mat_yang: tuple[int, int, int, int] = MAT_CRYSTAL,
        mat_yin: tuple[int, int, int, int] = MAT_JADE,
        mat_dots: tuple[int, int, int, int] = MAT_EMISSIVE,
        squash_y: float = 1.0,
        alpha: int = 255,
    ) -> None:
        sy = max(0.2, squash_y)
        x0 = max(0, int(cx - radius - 2))
        x1 = min(self.w - 1, int(cx + radius + 2))
        y0 = max(0, int(cy - radius * sy - 2))
        y1 = min(self.h - 1, int(cy + radius * sy + 2))
        yang_c = RAMPS[yang_ramp]
        yin_c = RAMPS[yin_ramp]
        rim_c = RAMPS[rim_ramp]
        half_r = radius * 0.5
        dot_r = max(1.3, radius * 0.16)

        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                dx = x - cx
                dy = (y - cy) / sy
                d = math.hypot(dx, dy)
                if d > radius + 1.1:
                    continue
                if d > radius - 1.1:
                    col = rim_c[3] if (dx + dy) < 0 else rim_c[1]
                    self.px(x, y, (col[0], col[1], col[2], alpha), mat_rim)
                    continue
                d_top = math.hypot(dx, dy + half_r)
                d_bot = math.hypot(dx, dy - half_r)
                if d_top <= dot_r:
                    col = yang_c[4]
                    self.px(x, y, (col[0], col[1], col[2], alpha), mat_dots)
                elif d_bot <= dot_r:
                    col = yin_c[0]
                    self.px(x, y, (col[0], col[1], col[2], alpha), mat_rim)
                elif d_top <= half_r:
                    val = 0.45 - (dx * 0.3 + dy * 0.3) / max(1.0, radius)
                    col = self.sample_ramp(yin_ramp, val, x, y, dither=0.14)
                    self.px(x, y, (col[0], col[1], col[2], alpha), mat_yin)
                elif d_bot <= half_r:
                    val = 0.62 - (dx * 0.3 + dy * 0.3) / max(1.0, radius)
                    col = self.sample_ramp(yang_ramp, val, x, y, dither=0.14)
                    self.px(x, y, (col[0], col[1], col[2], alpha), mat_yang)
                elif dx < 0:
                    val = 0.68 - (dx * 0.25 + dy * 0.25) / max(1.0, radius)
                    col = self.sample_ramp(yang_ramp, val, x, y, dither=0.14)
                    self.px(x, y, (col[0], col[1], col[2], alpha), mat_yang)
                else:
                    val = 0.38 - (dx * 0.25 + dy * 0.25) / max(1.0, radius)
                    col = self.sample_ramp(yin_ramp, val, x, y, dither=0.14)
                    self.px(x, y, (col[0], col[1], col[2], alpha), mat_yin)

    def draw_clouds(
        self,
        y_base: int,
        ramp_name: str,
        seed: float = 0.0,
        count: int = 4,
        mat: tuple[int, int, int, int] = MAT_SKY,
        alpha: int = 215,
        scale: float = 1.0,
    ) -> None:
        for i in range(count):
            cx = (i + 0.5) * (self.w / count) + math.sin(seed + i * 2.3) * 8.0 * scale
            cy = y_base + math.cos(seed + i * 1.7) * 3.5 * scale
            rx = (13.0 + (i % 3) * 4.5) * scale
            ry = (4.5 + (i % 2) * 1.8) * scale
            self.fill_shaded_ellipse(cx, cy, rx, ry, ramp_name, mat=mat, outline=False, alpha=alpha, rim=0.16, dither=0.35)
            self.fill_shaded_ellipse(
                cx - rx * 0.42, cy - 2.4 * scale, rx * 0.48, ry * 0.78, ramp_name, mat=mat, outline=False, alpha=alpha, rim=0.16, dither=0.35
            )
            self.fill_shaded_ellipse(
                cx + rx * 0.36, cy - 1.9 * scale, rx * 0.42, ry * 0.72, ramp_name, mat=mat, outline=False, alpha=alpha, rim=0.16, dither=0.35
            )

    def draw_cloud_scroll(
        self,
        cx: float,
        cy: float,
        scale: float = 1.0,
        ramp_name: str = "gold",
        mat: tuple[int, int, int, int] = MAT_GOLD,
        flip_x: int = 1,
    ) -> None:
        ramp = RAMPS[ramp_name]
        pts = [
            (0, 0), (1, -1), (2, -1), (3, 0), (3, 1), (2, 2), (1, 2),
            (0, 1), (-1, 1), (-2, 0), (-3, 0), (-4, 1),
        ]
        for px_o, py_o in pts:
            x = int(round(cx + px_o * flip_x * scale))
            y = int(round(cy + py_o * scale))
            col = ramp[3] if py_o <= 0 else ramp[2]
            self.px(x, y, col, mat)

    def draw_taotie_band(
        self,
        x0: int,
        y0: int,
        w: int,
        h: int,
        ramp_name: str = "houtian_bronze",
        mat: tuple[int, int, int, int] = MAT_HOUTIAN_BRONZE,
        alpha: int = 255,
    ) -> None:
        """Crisp engraved Chinese cloud-thunder fretwork (云雷纹 / 饕餮回纹) pixel pattern."""
        ramp = RAMPS[ramp_name]
        # 6x5 classic Chinese Yunlei key-fret motif
        motif = [
            "111110",
            "100010",
            "101110",
            "101000",
            "111110",
        ]
        mh, mw = len(motif), len(motif[0])
        for yy in range(h):
            for xx in range(w):
                ch = motif[yy % mh][xx % mw]
                col = ramp[3] if ch == "1" else ramp[1]
                if ch == "1" and (yy % mh == 0):
                    col = ramp[4]
                self.px(x0 + xx, y0 + yy, (col[0], col[1], col[2], alpha), mat)

    def fill_shaded_ellipse(
        self,
        cx: float,
        cy: float,
        rx: float,
        ry: float,
        ramp_name: str,
        mat: tuple[int, int, int, int] = MAT_CLOTH,
        outline: bool = True,
        rim: float = 0.24,
        light_bias: float = 0.0,
        alpha: int = 255,
        dither: float = 0.20,
        metallic: bool = False,
    ) -> None:
        x0 = max(0, int(cx - rx - 2))
        x1 = min(self.w - 1, int(cx + rx + 2))
        y0 = max(0, int(cy - ry - 2))
        y1 = min(self.h - 1, int(cy + ry + 2))
        if x0 > x1 or y0 > y1:
            return
        yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
        nx = (xx - cx) / max(0.5, rx)
        ny = (yy - cy) / max(0.5, ry)
        r2 = nx * nx + ny * ny
        mask = r2 <= 1.0
        if not np.any(mask):
            return
        nz = np.sqrt(np.maximum(0.0, 1.0 - r2))
        ndotl = nx * -0.52 + ny * -0.68 + nz * 0.52
        val = 0.47 + ndotl * 0.46 + light_bias
        if metallic:
            val = val + 0.30 * np.exp(-((ndotl - 0.55) / 0.24) ** 2) - 0.14 * np.exp(-((ndotl + 0.05) / 0.25) ** 2)
        rim_mask = (r2 > 0.62) & ((nx * 0.5 + ny * 0.5) > 0.25)
        val = np.where(rim_mask, val + rim * (r2 - 0.62), val)
        cols = self._sample_ramp_grid(ramp_name, val, y0, y1, x0, x1, dither=dither)
        if outline:
            edge = mask & (r2 > 0.84)
            cols[edge] = RAMP_ARRAYS[ramp_name][0]
        self._write_masked_region(y0, y1, x0, x1, mask, cols, alpha, mat)

    def _rasterize_polygon(self, pts: Sequence[tuple[float, float]]) -> tuple[int, int, int, int, np.ndarray]:
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        x0 = max(0, int(math.floor(min(xs))) - 1)
        x1 = min(self.w - 1, int(math.ceil(max(xs))) + 1)
        y0 = max(0, int(math.floor(min(ys))) - 1)
        y1 = min(self.h - 1, int(math.ceil(max(ys))) + 1)
        if x0 > x1 or y0 > y1:
            return x0, x1, y0, y1, np.zeros((0, 0), dtype=np.bool_)
        h_m = y1 - y0 + 1
        w_m = x1 - x0 + 1
        mask = np.zeros((h_m, w_m), dtype=np.bool_)
        n = len(pts)
        for py in range(y0, y1 + 1):
            fy = py + 0.5
            inter: list[float] = []
            for i in range(n):
                ax, ay = pts[i]
                bx, by = pts[(i + 1) % n]
                if (ay <= fy < by) or (by <= fy < ay):
                    t = (fy - ay) / (by - ay)
                    inter.append(ax + t * (bx - ax))
            if len(inter) >= 2:
                inter.sort()
                for i in range(0, len(inter) - 1, 2):
                    lx = max(x0, int(math.floor(inter[i])))
                    rx = min(x1, int(math.ceil(inter[i + 1])))
                    if lx <= rx:
                        mask[py - y0, lx - x0 : rx - x0 + 1] = True
        return x0, x1, y0, y1, mask

    def fill_shaded_polygon(
        self,
        pts: Sequence[tuple[float, float]],
        ramp_name: str,
        mat: tuple[int, int, int, int] = MAT_CLOTH,
        outline: bool = True,
        light_dir: tuple[float, float] = (-0.55, -0.75),
        bias: float = 0.0,
        folds: float = 0.0,
        scales: bool = False,
        lamellar: bool = False,
        dither: float = 0.22,
        metallic: bool = False,
        grad_strength: float = 0.30,
        alpha: int = 255,
    ) -> None:
        if len(pts) < 3:
            return
        x0, x1, y0, y1, mask = self._rasterize_polygon(pts)
        if mask.size == 0 or not np.any(mask):
            return
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        cx = sum(xs) / len(xs)
        cy = sum(ys) / len(ys)
        sx = max(1.0, (max(xs) - min(xs)) * 0.5)
        sy = max(1.0, (max(ys) - min(ys)) * 0.5)

        yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
        nx = (xx - cx) / sx
        ny = (yy - cy) / sy
        dot = nx * light_dir[0] + ny * light_dir[1]
        val = 0.50 + dot * grad_strength + bias
        if metallic:
            val = val + 0.28 * np.exp(-((dot - 0.35) / 0.28) ** 2) - 0.14 * np.exp(-((dot + 0.22) / 0.30) ** 2)
        if folds > 0.0:
            val = val + np.sin(nx * 4.6 + ny * 1.8) * folds
        if lamellar:
            # V4 sleek Chinese fish-scale lamellar (鱼鳞明光铠): subtle curved highlights, ZERO brick-grid harshness!
            row = yy % 4
            col_m = (xx + ((yy // 4) % 2) * 2) % 4
            is_seam = (row == 3) & (col_m != 2)
            is_crest = (row == 1) & ((col_m == 1) | (col_m == 2))
            val = np.where(is_seam, val - 0.13, val)
            val = np.where(is_crest, val + 0.13, val)
        if scales:
            # Diamond serpent/dragon scales with curved specular rim
            sx_i = (xx + ((yy // 3) % 2) * 2) % 4
            sy_i = yy % 3
            val = np.where((sy_i == 2) | (sx_i == 0), val - 0.25, val)
            val = np.where((sy_i == 0) & (sx_i == 2), val + 0.24, val)

        cols = self._sample_ramp_grid(ramp_name, val, y0, y1, x0, x1, dither=dither)

        if outline:
            padded = np.pad(mask, 1, mode="constant", constant_values=False)
            interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
            is_edge = mask & ~interior
            ramp = RAMP_ARRAYS[ramp_name]
            bright_edge = is_edge & (dot > 0.42)
            dark_edge = is_edge & ~bright_edge
            cols[dark_edge] = ramp[0]
            cols[bright_edge] = ramp[1]

        self._write_masked_region(y0, y1, x0, x1, mask, cols, alpha, mat)

    def draw_drapery_poly(
        self,
        pts: Sequence[tuple[float, float]],
        ramp_name: str,
        fold_origin: tuple[float, float],
        fold_count: float = 5.0,
        fold_depth: float = 0.24,
        mat: tuple[int, int, int, int] = MAT_CLOTH,
        light_dir: tuple[float, float] = (-0.58, -0.72),
        bias: float = 0.0,
        outline: bool = True,
        trim_ramp: str | None = None,
        trim_mat: tuple[int, int, int, int] = MAT_GOLD,
        alpha: int = 255,
    ) -> None:
        """
        V4 Painterly Drapery Shader: radiates natural fabric tension folds from `fold_origin`
        (e.g. shoulder clasp or waist knot) with crisp shadow troughs, lit ridges, and zero muddy dither!
        """
        if len(pts) < 3:
            return
        x0, x1, y0, y1, mask = self._rasterize_polygon(pts)
        if mask.size == 0 or not np.any(mask):
            return
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        cx = sum(xs) / len(xs)
        cy = sum(ys) / len(ys)
        sx = max(1.0, (max(xs) - min(xs)) * 0.5)
        sy = max(1.0, (max(ys) - min(ys)) * 0.5)

        yy, xx = np.mgrid[y0 : y1 + 1, x0 : x1 + 1]
        nx = (xx - cx) / sx
        ny = (yy - cy) / sy
        dot = nx * light_dir[0] + ny * light_dir[1]

        # Fan-shaped directional fabric tension ripples radiating from fold_origin
        fx = xx - fold_origin[0]
        fy = yy - fold_origin[1]
        ang = np.arctan2(fy, fx)
        dist = np.hypot(fx, fy)
        ripple = np.sin(ang * fold_count + dist * 0.045)
        # Sharpen ridge/trough contrast (fabric pleats!)
        pleat = np.sign(ripple) * np.power(np.abs(ripple), 0.72)
        val = 0.50 + dot * 0.28 + pleat * fold_depth + bias

        cols = self._sample_ramp_grid(ramp_name, val, y0, y1, x0, x1, dither=0.08)

        padded = np.pad(mask, 1, mode="constant", constant_values=False)
        interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
        is_edge = mask & ~interior
        if outline:
            ramp = RAMP_ARRAYS[ramp_name]
            cols[is_edge & (dot <= 0.35)] = ramp[0]
            cols[is_edge & (dot > 0.35)] = ramp[1]

        self._write_masked_region(y0, y1, x0, x1, mask, cols, alpha, mat)

        if trim_ramp is not None:
            # Embroidered 1px trim just inside the bottom/outer silhouette edge
            pad2 = np.pad(interior, 1, mode="constant", constant_values=False)
            inner2 = pad2[1:-1, 1:-1] & pad2[:-2, 1:-1] & pad2[2:, 1:-1] & pad2[1:-1, :-2] & pad2[1:-1, 2:]
            trim_ring = interior & ~inner2 & (ny > 0.15)
            if np.any(trim_ring):
                tcols = self._sample_ramp_grid(trim_ramp, 0.58 + dot * 0.25, y0, y1, x0, x1, dither=0.0)
                self._write_masked_region(y0, y1, x0, x1, trim_ring, tcols, alpha, trim_mat)

    def draw_capsule(
        self,
        x0: float,
        y0: float,
        x1: float,
        y1: float,
        r0: float,
        r1: float,
        ramp_name: str,
        mat: tuple[int, int, int, int] = MAT_CLOTH,
        outline: bool = True,
        bias: float = 0.0,
        dither: float = 0.18,
        metallic: bool = False,
        alpha: int = 255,
    ) -> None:
        rmax = max(r0, r1) + 2
        bx0 = max(0, int(min(x0, x1) - rmax))
        bx1 = min(self.w - 1, int(max(x0, x1) + rmax))
        by0 = max(0, int(min(y0, y1) - rmax))
        by1 = min(self.h - 1, int(max(y0, y1) + rmax))
        if bx0 > bx1 or by0 > by1:
            return
        dx = x1 - x0
        dy = y1 - y0
        len2 = max(1e-5, dx * dx + dy * dy)
        inv_len = 1.0 / math.sqrt(len2)
        perp_x = -dy * inv_len
        perp_y = dx * inv_len

        yy, xx = np.mgrid[by0 : by1 + 1, bx0 : bx1 + 1]
        t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / len2, 0.0, 1.0)
        px = x0 + dx * t
        py = y0 + dy * t
        rr = r0 + (r1 - r0) * t
        dist = np.hypot(xx - px, yy - py)
        mask = dist <= rr
        if not np.any(mask):
            return
        safe_rr = np.maximum(0.5, rr)
        side = ((xx - px) * perp_x + (yy - py) * perp_y) / safe_rr
        z = np.sqrt(np.maximum(0.0, 1.0 - np.minimum(1.0, (dist / safe_rr) ** 2)))
        ndotl = side * -0.58 + z * 0.62 - 0.14 * (t - 0.5)
        val = 0.48 + ndotl * 0.48 + bias
        if metallic:
            val = val + 0.28 * np.exp(-((ndotl - 0.52) / 0.22) ** 2)
        cols = self._sample_ramp_grid(ramp_name, val, by0, by1, bx0, bx1, dither=dither)
        if outline:
            edge = mask & (dist > rr - 1.0) & (rr >= 1.55)
            cols[edge] = RAMP_ARRAYS[ramp_name][0]
        self._write_masked_region(by0, by1, bx0, bx1, mask, cols, alpha, mat)

    def draw_bezier_ribbon(
        self,
        p0: tuple[float, float],
        p1: tuple[float, float],
        p2: tuple[float, float],
        p3: tuple[float, float],
        w_start: float,
        w_end: float,
        ramp_name: str,
        mat: tuple[int, int, int, int] = MAT_SILK,
        steps: int = 26,
        outline: bool = True,
        wave_amp: float = 0.0,
        scales: bool = False,
        folds: float = 0.12,
        bias: float = 0.05,
        dither: float = 0.16,
        metallic: bool = False,
        alpha: int = 255,
        gold_edge: bool = False,
        edge_ramp: str = "gold",
        edge_mat: tuple[int, int, int, int] = MAT_GOLD,
    ) -> None:
        center: list[tuple[float, float]] = []
        widths: list[float] = []
        for i in range(steps + 1):
            t = i / steps
            u = 1.0 - t
            x = (u**3) * p0[0] + 3 * (u**2) * t * p1[0] + 3 * u * (t**2) * p2[0] + (t**3) * p3[0]
            y = (u**3) * p0[1] + 3 * (u**2) * t * p1[1] + 3 * u * (t**2) * p2[1] + (t**3) * p3[1]
            if wave_amp != 0.0:
                y += math.sin(t * math.pi * 2.5) * wave_amp
            center.append((x, y))
            widths.append(max(0.85, w_start + (w_end - w_start) * t))

        left_rail: list[tuple[float, float]] = []
        right_rail: list[tuple[float, float]] = []
        for i in range(steps + 1):
            prev_p = center[max(0, i - 1)]
            next_p = center[min(steps, i + 1)]
            tx = next_p[0] - prev_p[0]
            ty = next_p[1] - prev_p[1]
            ln = max(1e-4, math.hypot(tx, ty))
            nx, ny = -ty / ln, tx / ln
            w = widths[i]
            cx, cy = center[i]
            left_rail.append((cx + nx * w, cy + ny * w))
            right_rail.append((cx - nx * w, cy - ny * w))

        poly = left_rail + list(reversed(right_rail))
        self.fill_shaded_polygon(
            poly,
            ramp_name,
            mat=mat,
            outline=outline,
            bias=bias,
            folds=folds,
            scales=scales,
            dither=dither,
            metallic=metallic,
            alpha=alpha,
        )

        # Crisp specular highlight thread on lit side
        if max(w_start, w_end) >= 2.0 and not scales and alpha >= 200:
            ramp = RAMPS[ramp_name]
            for i in range(1, steps):
                cx, cy = center[i]
                prev_p = center[i - 1]
                next_p = center[i + 1]
                tx, ty = next_p[0] - prev_p[0], next_p[1] - prev_p[1]
                ln = max(1e-4, math.hypot(tx, ty))
                nx, ny = -ty / ln, tx / ln
                sign = 1.0 if (nx * -0.55 + ny * -0.75) >= 0 else -1.0
                hx = int(round(cx + nx * widths[i] * 0.32 * sign))
                hy = int(round(cy + ny * widths[i] * 0.32 * sign))
                self.px(hx, hy, ramp[3], mat)

        # Optional shimmering gold brocade trim along ribbon borders!
        if gold_edge and alpha >= 200:
            er = RAMPS[edge_ramp]
            for i in range(0, steps, 1):
                lx, ly = left_rail[i]
                rx, ry = right_rail[i]
                self.px(int(round(lx)), int(round(ly)), er[3], edge_mat)
                self.px(int(round(rx)), int(round(ry)), er[2], edge_mat)

    def draw_blade(
        self,
        x0: float,
        y0: float,
        x1: float,
        y1: float,
        width: float,
        ramp_name: str = "silver",
        mat: tuple[int, int, int, int] = MAT_WEAPON_SILVER,
        glow_edge: tuple[int, int, int] | None = None,
        fuller: bool = True,
    ) -> None:
        dx = x1 - x0
        dy = y1 - y0
        ln = max(1.0, math.hypot(dx, dy))
        ux, uy = dx / ln, dy / ln
        nx, ny = -uy, ux
        tip_base = 0.76
        mx = x0 + dx * tip_base
        my = y0 + dy * tip_base
        left_facet = [
            (x0, y0),
            (x0 + nx * width * 0.85, y0 + ny * width * 0.85),
            (mx + nx * width, my + ny * width),
            (x1, y1),
        ]
        right_facet = [
            (x0, y0),
            (x1, y1),
            (mx - nx * width, my - ny * width),
            (x0 - nx * width * 0.85, y0 - ny * width * 0.85),
        ]
        self.fill_shaded_polygon(left_facet, ramp_name, mat=mat, outline=True, bias=0.22, dither=0.10, metallic=True)
        self.fill_shaded_polygon(right_facet, ramp_name, mat=mat, outline=True, bias=-0.12, dither=0.10, metallic=True)
        ramp = RAMPS[ramp_name]
        steps = int(ln * 1.8)
        for i in range(steps):
            t = i / max(1, steps)
            px = int(round(x0 + dx * t))
            py = int(round(y0 + dy * t))
            if fuller and 0.08 < t < 0.72:
                self.px(px, py, ramp[4] if (i % 5 != 0) else ramp[3], mat)
            elif t >= 0.72:
                self.px(px, py, ramp[4], mat)
            if glow_edge is not None and t > 0.08:
                ew = width * (1.0 if t < tip_base else (1.0 - t) / (1.0 - tip_base))
                gx = int(round(x0 + dx * t + nx * ew))
                gy = int(round(y0 + dy * t + ny * ew))
                self.px(gx, gy, glow_edge, MAT_WEAPON_EDGE)

    # ==========================================================================
    # V4 SCULPTED HANDS, HAIR LOCKS & DHARMA AVATAR PRIMITIVES
    # ==========================================================================

    def draw_hand_grip(
        self,
        cx: float,
        cy: float,
        skin_ramp: str = "skin",
        mat: tuple[int, int, int, int] = MAT_SKIN,
        angle: float = 0.0,
        scale: float = 1.0,
        gauntlet_ramp: str | None = None,
        gauntlet_mat: tuple[int, int, int, int] = MAT_GOLD,
    ) -> None:
        """Articulated pixel hand gripping a weapon shaft (knuckles + curled fingers + thumb)."""
        r_ramp = gauntlet_ramp or skin_ramp
        r_mat = gauntlet_mat if gauntlet_ramp else mat
        is_metal = gauntlet_ramp is not None
        ca, sa = math.cos(angle), math.sin(angle)
        # Palm & curled fingers mass
        self.fill_shaded_ellipse(cx, cy, 3.3 * scale, 2.7 * scale, r_ramp, mat=r_mat, outline=True, dither=0.05, metallic=is_metal)
        # Three distinct finger knuckle highlights along grip edge
        ramp = RAMPS[r_ramp]
        for off in (-1.6, 0.0, 1.6):
            fx = int(round(cx + ca * off * scale - sa * 1.1 * scale))
            fy = int(round(cy + sa * off * scale + ca * 1.1 * scale))
            self.px(fx, fy, ramp[3], r_mat)
            self.px(int(round(fx - sa)), int(round(fy + ca)), ramp[0], r_mat)
        # Opposing thumb wrapping across top
        tx = cx + sa * 2.2 * scale + ca * 1.2 * scale
        ty = cy - ca * 2.2 * scale + sa * 1.2 * scale
        self.fill_shaded_ellipse(tx, ty, 1.7 * scale, 1.3 * scale, r_ramp, mat=r_mat, outline=True, dither=0.0, metallic=is_metal)

    def draw_sword_mudra(
        self,
        cx: float,
        cy: float,
        skin_ramp: str = "skin",
        facing: int = -1,
        scale: float = 1.0,
        glow_col: tuple[int, int, int] | None = None,
    ) -> None:
        """Crisp Daoist two-finger Sword-Seal Mudra (剑指): index+middle raised, others curled."""
        s = scale
        # Palm & curled ring/pinky knuckles
        self.fill_shaded_ellipse(cx, cy, 3.2 * s, 3.0 * s, skin_ramp, mat=MAT_SKIN, outline=True, dither=0.04)
        # Twin extended sword-fingers pointing diagonally skyward
        tip_x = cx + facing * 2.2 * s
        tip_y = cy - 9.2 * s
        self.draw_capsule(cx + facing * 0.5 * s, cy - 2.0 * s, tip_x, tip_y, 1.45 * s, 0.95 * s, skin_ramp, mat=MAT_SKIN, outline=True, dither=0.0)
        # Subtle finger cleft line between index & middle finger
        skin = RAMPS[skin_ramp]
        self.px(int(round((cx + tip_x) * 0.5)), int(round((cy - 2 + tip_y) * 0.5)), skin[1], MAT_SKIN)
        # Curled thumb pressing across palm
        self.fill_shaded_ellipse(cx - facing * 1.4 * s, cy - 0.3 * s, 1.5 * s, 1.2 * s, skin_ramp, mat=MAT_SKIN, outline=True, dither=0.0)
        if glow_col is not None:
            self.draw_radial_glow(tip_x, tip_y - 1, 9.0 * s, glow_col, 0.52, mat=MAT_EMISSIVE, rings=4)
            self.px(int(round(tip_x)), int(round(tip_y - 1)), (255, 255, 255), MAT_EMISSIVE)

    def draw_hair_lock(
        self,
        p0: tuple[float, float],
        p1: tuple[float, float],
        p2: tuple[float, float],
        p3: tuple[float, float],
        w0: float,
        w1: float,
        hair_ramp: str = "dark_hair",
        mat: tuple[int, int, int, int] = MAT_CLOTH,
        highlight: bool = True,
    ) -> None:
        """Tapered painterly hair lock with crisp specular ribbon streak."""
        self.draw_bezier_ribbon(
            p0, p1, p2, p3, w0, w1, hair_ramp, mat=mat, steps=18, outline=True, folds=0.06, dither=0.08, bias=0.02
        )
        if highlight:
            hr = RAMPS[hair_ramp]
            # Crisp 3-4px specular cluster along upper-mid curve
            for t in (0.28, 0.34, 0.40, 0.46):
                u = 1.0 - t
                hx = (u**3) * p0[0] + 3 * (u**2) * t * p1[0] + 3 * u * (t**2) * p2[0] + (t**3) * p3[0]
                hy = (u**3) * p0[1] + 3 * (u**2) * t * p1[1] + 3 * u * (t**2) * p2[1] + (t**3) * p3[1]
                self.px(int(round(hx)), int(round(hy)), hr[3] if t != 0.34 else hr[4], mat)

    # ==========================================================================
    # V4 COLLECTOR-GRADE EXPRESSIVE PORTRAIT HEAD ENGINE
    # ==========================================================================

    def draw_v4_head(
        self,
        cx: float,
        cy: float,
        archetype: str = "noble_general",
        skin_ramp: str = "skin",
        hair_ramp: str = "dark_hair",
        eye_color: tuple[int, int, int] = (120, 225, 255),
        eye_color_r: tuple[int, int, int] | None = None,
        facing: int = 1,
        scale: float = 1.0,
        third_eye: bool = False,
        forehead_mark: str | None = None,
        beard_style: str | None = None,
        beard_ramp: str | None = None,
        eye_emissive: bool = True,
        head_tilt: float = 0.0,
    ) -> None:
        """
        Collector-Grade Pixel Art Portrait Face (V4):
          Archetypes:
            - 'youth_hero'    : 清秀英气少年 (哪吒 — sculpted V-chin, fierce upturned phoenix eyes, confident smirk)
            - 'noble_general' : 清冷俊逸战神 (杨戬 — chiseled 3/4 jaw, cool narrow eyes, regal nose, composed mouth)
            - 'goddess'       : 端庄圣洁神女 (女娲 — delicate oval-V chin, luminous almond eyes, rosy lips, blush)
            - 'sovereign_sage': 威严傲世天尊 (通天/闻仲 — commanding brow, piercing gaze, sculpted multi-lock beard)
            - 'monkey_king'   : 霸气桀骜大圣 (孙悟空 — Peking opera peach-heart mask, fiery eyes, fanged grin, fur mane)
            - 'primeval_titan': 沧桑雄浑古神 (盘古 — strong square-chiseled jaw, deep brow furrow, wild beard & hair)
            - 'demon_lord'    : 邪魅霸烈魔祖 (罗睺 — sharp angular cheekbones, glowing slit-eyes, sinister sneer)
        """
        s = scale
        f = 1 if facing > 0 else (-1 if facing < 0 else 0)
        skin = RAMPS[skin_ramp]
        hair = RAMPS[hair_ramp]
        lash = hair[0] if hair_ramp != "white_robe" else (32, 36, 56)
        brow_col = hair[1] if hair_ramp == "white_robe" else hair[0]

        # 1. Anatomical neck tucked cleanly into collar (zero giraffe-neck!)
        neck_w = {"goddess": 3.0, "youth_hero": 3.8, "noble_general": 4.4, "primeval_titan": 6.2}.get(archetype, 4.6) * s
        neck_pts = [
            (cx - neck_w - f * 0.4 * s, cy + 5.5 * s),
            (cx + neck_w - f * 0.3 * s, cy + 5.5 * s),
            (cx + neck_w * 1.25 - f * 0.4 * s, cy + 12.8 * s),
            (cx - neck_w * 1.25 - f * 0.6 * s, cy + 12.8 * s),
        ]
        self.fill_shaded_polygon(neck_pts, skin_ramp, mat=MAT_SKIN, outline=True, bias=-0.20, dither=0.0, grad_strength=0.20)
        # Cast shadow directly under chin
        self.fill_shaded_polygon(
            [
                (cx - neck_w * 0.9, cy + 6.8 * s),
                (cx + neck_w * 0.9, cy + 6.8 * s),
                (cx + f * 1.0 * s, cy + 11.2 * s),
            ],
            skin_ramp,
            mat=MAT_SKIN,
            outline=False,
            bias=-0.46,
            dither=0.0,
        )

        # 2. Visible sculpted ear on near side
        ear_sides = [-f] if f != 0 else [-1, 1]
        for es in ear_sides:
            ex_e = cx + es * (8.4 if archetype != "primeval_titan" else 9.6) * s
            ey_e = cy + 0.8 * s
            self.fill_shaded_ellipse(ex_e, ey_e, 1.8 * s, 2.9 * s, skin_ramp, mat=MAT_SKIN, outline=True, light_bias=-0.10, dither=0.0)
            self.px(int(round(ex_e)), int(round(ey_e)), skin[1], MAT_SKIN)

        # 3. Sculpted Organic 3/4 Face Contour (generous balanced noble proportions!)
        if archetype == "goddess":
            rx_near, rx_far, chin_y_off, jaw_taper = 8.0, 6.8, 9.2, 0.50
        elif archetype == "youth_hero":
            rx_near, rx_far, chin_y_off, jaw_taper = 8.4, 7.2, 9.4, 0.56
        elif archetype == "primeval_titan":
            rx_near, rx_far, chin_y_off, jaw_taper = 9.6, 8.4, 10.4, 0.76
        elif archetype == "monkey_king":
            rx_near, rx_far, chin_y_off, jaw_taper = 8.8, 7.6, 9.6, 0.62
        else:
            rx_near, rx_far, chin_y_off, jaw_taper = 8.8, 7.4, 9.8, 0.60

        rx_l = (rx_near if f >= 0 else rx_far) * s
        rx_r = (rx_far if f >= 0 else rx_near) * s
        ry_top = 9.0 * s
        ry_bot = chin_y_off * s
        chin_dx = f * 1.8 * s

        bx0 = max(0, int(cx - max(rx_l, rx_r) - 3))
        bx1 = min(self.w - 1, int(cx + max(rx_l, rx_r) + 3))
        by0 = max(0, int(cy - ry_top - 3))
        by1 = min(self.h - 1, int(cy + ry_bot + 3))

        yy, xx = np.mgrid[by0 : by1 + 1, bx0 : bx1 + 1]
        dx = xx - cx
        dy = yy - cy
        t_bot = np.clip((dy - 0.5 * s) / max(1.0, ry_bot), 0.0, 1.0)
        dx_shifted = dx - chin_dx * np.power(t_bot, 1.35)
        rx_side = np.where(dx_shifted < 0, rx_l, rx_r)
        cheek_bulge = 1.0 + 0.06 * np.exp(-((dy - 1.5 * s) / (2.4 * s)) ** 2)
        taper = 1.0 - (1.0 - jaw_taper) * np.power(t_bot, 1.55)
        eff_rx = np.maximum(1.5, rx_side * cheek_bulge * taper)
        eff_ry = np.where(dy < 0, ry_top, ry_bot)

        r2 = (dx_shifted / eff_rx) ** 2 + (dy / eff_ry) ** 2
        face_mask = r2 <= 1.0

        # Painterly directional lighting (clean bright frontal plane, rich warm shadow along far jaw)
        lx = -0.58 if f >= 0 else 0.58
        ly = -0.54
        nx_f = dx_shifted / eff_rx
        ny_f = dy / eff_ry
        nz_f = np.sqrt(np.maximum(0.0, 1.0 - np.minimum(1.0, r2)))
        ndotl = nx_f * lx + ny_f * ly + nz_f * 0.62
        val = 0.56 + ndotl * 0.34
        chin_hi = np.exp(-(((dx - chin_dx) / (2.6 * s)) ** 2 + ((dy - (ry_bot - 2.6 * s)) / (2.0 * s)) ** 2)) * 0.08
        val = val + chin_hi

        if archetype == "monkey_king":
            mane_mask = (dx / (rx_l + 3.0 * s)) ** 2 + ((dy + 0.5 * s) / (ry_top + 2.4 * s)) ** 2 <= 1.0
            mane_cols = self._sample_ramp_grid("monkey_fur", 0.48 + ndotl * 0.34, by0, by1, bx0, bx1, dither=0.10)
            self._write_masked_region(by0, by1, bx0, bx1, mane_mask, mane_cols, 255, MAT_FUR)
            heart_dip = 2.6 * s * np.exp(-((dx - f * 1.4 * s) / (2.2 * s)) ** 2)
            face_mask = face_mask & (dy >= -5.6 * s + heart_dip) & (r2 <= 0.86)

        cols = self._sample_ramp_grid(skin_ramp, val, by0, by1, bx0, bx1, dither=0.0)

        padded = np.pad(face_mask, 1, mode="constant", constant_values=False)
        interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
        edge = face_mask & ~interior
        shadow_edge = edge & ((nx_f * lx + ny_f * ly) < 0.08)
        lit_edge = edge & ~shadow_edge
        cols[shadow_edge] = RAMP_ARRAYS[skin_ramp][0]
        cols[lit_edge] = RAMP_ARRAYS[skin_ramp][1]

        self._write_masked_region(by0, by1, bx0, bx1, face_mask, cols, 255, MAT_SKIN)

        # Warm rosy cheek blush for Goddess & Youthful Hero
        if archetype in ("goddess", "youth_hero"):
            blush = (240, 128, 138, 95) if archetype == "goddess" else (234, 118, 98, 65)
            for side in (-1, 1):
                bx_c = int(round(cx + f * 1.6 * s + side * (4.2 if side * f <= 0 else 3.4) * s))
                by_c = int(round(cy + 2.5 * s))
                self.px(bx_c, by_c, blush, MAT_SKIN)
                self.px(bx_c + side, by_c, blush, MAT_SKIN)

        # 4. CONSISTENT-GAZE HEROIC PIXEL EYES (ZERO cross-eye! Both pupils track `gaze_dir`, both catchlights top-left!)
        ey = int(round(cy - 0.5 * s))
        eye_mat = MAT_EYE_GLOW if eye_emissive else MAT_SKIN
        sclera = (244, 248, 255)
        gaze = f if f != 0 else 1  # consistent pupil tracking direction

        for side in (-1, 1):
            is_far = (f != 0) and (side * f > 0)
            e_col = eye_color_r if (side > 0 and eye_color_r is not None) else eye_color
            iris_deep = tuple(max(14, int(c * 0.48)) for c in e_col)
            iris_bright = tuple(min(255, int(c * 1.15 + 24)) for c in e_col)

            if f != 0:
                ex = int(round(cx + f * 1.7 * s + side * (3.2 if is_far else 4.5) * s))
            else:
                ex = int(round(cx + side * 4.0 * s))

            # Subtle double-eyelid shadow above upper lash
            self.px(ex, ey - 2, skin[1], MAT_SKIN)

            # Expressive curved dark upper lash (winged out on outer corner)
            self.px(ex - 1, ey - 1, lash, MAT_SKIN)
            self.px(ex, ey - 1, lash, MAT_SKIN)
            self.px(ex + 1, ey - 1, lash, MAT_SKIN)
            if not is_far:
                if archetype in ("youth_hero", "monkey_king", "demon_lord"):
                    self.px(ex + side * 2, ey - 2, lash, MAT_SKIN)
                else:
                    self.px(ex + side * 2, ey - 1, lash, MAT_SKIN)

            # Peking-Opera crimson eye-wings for Monkey King
            if archetype == "monkey_king":
                self.px(ex + side * 2, ey - 1, (208, 32, 34), MAT_SKIN)
                self.px(ex + side * 2, ey, (186, 26, 32), MAT_SKIN)
                if not is_far:
                    self.px(ex + side * 3, ey - 2, (224, 48, 38), MAT_SKIN)

            # Consistent gaze layout: sclera on trail side (-gaze), 2px iris on gaze side, catchlight ALWAYS top-left of iris!
            if is_far:
                # 3px clean foreshortened far eye: [trail sclera] [iris] [iris] (or reversed by gaze)
                trail_x = ex - gaze
                iris_a = ex
                iris_b = ex + gaze
                self.px(trail_x, ey, sclera, MAT_SKIN)
                self.px(trail_x, ey + 1, skin[2], MAT_SKIN)
                self.px(iris_a, ey, (255, 255, 250) if gaze > 0 else iris_deep, eye_mat)
                self.px(iris_b, ey, iris_deep if gaze > 0 else (255, 255, 250), eye_mat)
                self.px(iris_a, ey + 1, iris_bright, eye_mat)
                self.px(iris_b, ey + 1, e_col, eye_mat)
            else:
                # 4px expressive near eye: outer/inner sclera flanking crisp 2x2 shaded iris!
                # Center iris shifted 0.5px toward `gaze`
                ix0 = ex if gaze > 0 else ex - 1
                ix1 = ix0 + 1
                sc_l = ix0 - 1
                sc_r = ix1 + 1
                # Row ey: sclera + upper iris with crisp top-left white catchlight!
                self.px(sc_l, ey, sclera, MAT_SKIN)
                self.px(sc_r, ey, sclera, MAT_SKIN)
                self.px(ix0, ey, (255, 255, 252), eye_mat)  # consistent top-left catchlight!
                self.px(ix1, ey, iris_deep, eye_mat)
                # Row ey+1: clean lower lid + glowing lower iris core
                self.px(sc_l, ey + 1, skin[3], MAT_SKIN)
                self.px(sc_r, ey + 1, skin[2], MAT_SKIN)
                self.px(ix0, ey + 1, iris_bright, eye_mat)
                self.px(ix1, ey + 1, e_col, eye_mat)
                if archetype == "goddess":
                    self.px(ix0, ey + 2, skin[1], MAT_SKIN)

            # Expressive sculpted eyebrows cleanly separated above eye (ey - 3 / ey - 4)!
            if archetype in ("youth_hero", "monkey_king", "demon_lord"):
                self.px(ex - side, ey - 3, brow_col, MAT_SKIN)
                self.px(ex, ey - 4, brow_col, MAT_SKIN)
                self.px(ex + side, ey - 4, brow_col, MAT_SKIN)
                if not is_far:
                    self.px(ex + side * 2, ey - 5, brow_col, MAT_SKIN)
            elif archetype == "primeval_titan":
                self.px(ex - side, ey - 3, brow_col, MAT_SKIN)
                self.px(ex, ey - 3, brow_col, MAT_SKIN)
                self.px(ex + side, ey - 4, brow_col, MAT_SKIN)
                self.px(ex + side * 2, ey - 4, brow_col, MAT_SKIN)
            elif archetype == "goddess":
                self.px(ex - side, ey - 4, (74, 38, 56), MAT_SKIN)
                self.px(ex, ey - 4, (54, 26, 44), MAT_SKIN)
                self.px(ex + side, ey - 3, (74, 38, 56), MAT_SKIN)
            else:
                self.px(ex - side, ey - 3, brow_col, MAT_SKIN)
                self.px(ex, ey - 3, brow_col, MAT_SKIN)
                self.px(ex + side, ey - 4, brow_col, MAT_SKIN)
                if not is_far:
                    self.px(ex + side * 2, ey - 4, brow_col, MAT_SKIN)

        # 5. Sculpted Nose Bridge & Delicate Tip Shadow
        nx = int(round(cx + f * 1.9 * s))
        ny = int(round(cy + 1.5 * s))
        self.px(nx, ny - 1, skin[4], MAT_SKIN)
        self.px(nx, ny, skin[4], MAT_SKIN)
        self.px(nx, ny + 1, skin[3], MAT_SKIN)
        sh_side = -1 if f >= 0 else 1
        self.px(nx + sh_side, ny + 1, skin[1], MAT_SKIN)
        self.px(nx, ny + 2, skin[1], MAT_SKIN)

        # 6. Expressive Sculpted Mouth / Lips
        my = int(round(cy + 5.8 * s))
        if archetype == "goddess":
            self.px(nx - 1, my, (206, 62, 84), MAT_SKIN)
            self.px(nx, my, (240, 96, 118), MAT_SKIN)
            self.px(nx + 1, my, (206, 62, 84), MAT_SKIN)
            self.px(nx, my + 1, (248, 156, 166), MAT_SKIN)
            self.px(nx, my + 2, skin[1], MAT_SKIN)
        elif archetype == "youth_hero":
            self.px(nx - 2, my, skin[0], MAT_SKIN)
            self.px(nx - 1, my, skin[0], MAT_SKIN)
            self.px(nx, my, skin[0], MAT_SKIN)
            self.px(nx + 1, my - 1, skin[1], MAT_SKIN)
            self.px(nx - 1, my + 1, skin[3], MAT_SKIN)
        elif archetype == "monkey_king":
            for mx in range(nx - 3, nx + 4):
                self.px(mx, my, (148, 22, 32), MAT_SKIN)
            self.px(nx - 2, my, (255, 252, 236), MAT_SKIN)
            self.px(nx + 2, my, (255, 252, 236), MAT_SKIN)
            self.px(nx - 3, my - 1, (82, 16, 20), MAT_SKIN)
            self.px(nx + 3, my - 1, (82, 16, 20), MAT_SKIN)
        elif archetype == "demon_lord":
            self.px(nx - 2, my, (64, 14, 28), MAT_SKIN)
            self.px(nx - 1, my, (92, 18, 36), MAT_SKIN)
            self.px(nx, my, (92, 18, 36), MAT_SKIN)
            self.px(nx + 1, my - 1, (64, 14, 28), MAT_SKIN)
            self.px(nx + 2, my - 1, (195, 55, 110), MAT_SKIN)
        elif archetype == "primeval_titan":
            for mx in range(nx - 2, nx + 3):
                self.px(mx, my, skin[0], MAT_SKIN)
            self.px(nx - 1, my + 1, skin[1], MAT_SKIN)
            self.px(nx, my + 1, skin[1], MAT_SKIN)
            self.px(nx + 1, my + 1, skin[1], MAT_SKIN)
        else:
            self.px(nx - 1, my, skin[0], MAT_SKIN)
            self.px(nx, my, skin[0], MAT_SKIN)
            self.px(nx + 1, my, skin[0], MAT_SKIN)
            self.px(nx, my + 1, skin[1], MAT_SKIN)

        # 7. Forehead Marks & Vertical Third Eye
        if third_eye:
            ty = int(round(cy - 4.7 * s))
            tx = int(round(cx + f * 1.9 * s))
            self.px(tx, ty - 2, (165, 20, 26), MAT_GOLD)
            self.px(tx, ty + 2, (165, 20, 26), MAT_GOLD)
            self.px(tx - 1, ty, (235, 178, 52), MAT_GOLD)
            self.px(tx + 1, ty, (235, 178, 52), MAT_GOLD)
            self.px(tx, ty - 1, (255, 86, 42), MAT_EYE_GLOW)
            self.px(tx, ty, (255, 250, 188), MAT_EYE_GLOW)
            self.px(tx, ty + 1, (255, 125, 48), MAT_EYE_GLOW)
        elif forehead_mark == "lotus_red":
            ty = int(round(cy - 4.5 * s))
            tx = int(round(cx + f * 1.8 * s))
            self.px(tx, ty - 1, (255, 212, 85), MAT_EYE_GLOW)
            self.px(tx, ty, (240, 44, 42), MAT_EYE_GLOW)
            self.px(tx - 1, ty, (186, 26, 30), MAT_SKIN)
            self.px(tx + 1, ty, (186, 26, 30), MAT_SKIN)
            self.px(tx, ty + 1, (198, 28, 34), MAT_SKIN)
        elif forehead_mark == "goddess_jade":
            ty = int(round(cy - 4.5 * s))
            tx = int(round(cx + f * 1.8 * s))
            self.px(tx, ty - 1, (255, 232, 240), MAT_EYE_GLOW)
            self.px(tx, ty, (255, 92, 132), MAT_EYE_GLOW)
            self.px(tx - 1, ty, (145, 255, 220), MAT_JADE)
            self.px(tx + 1, ty, (145, 255, 220), MAT_JADE)

        # 8. Sculpted Cohesive Flowing Beard & Mustache (unified layered volume, NOT 3 separate black sausages!)
        if beard_style:
            br = beard_ramp or hair_ramp
            if beard_style == "sovereign":
                b_poly = [
                    (nx - 6.2 * s, my + 0.5 * s),
                    (nx + 5.8 * s, my + 0.5 * s),
                    (nx + 7.0 * s, my + 10.5 * s),
                    (nx + 4.0 * s, my + 20.0 * s),
                    (nx - f * 1.2 * s, my + 27.0 * s),
                    (nx - 4.2 * s, my + 20.0 * s),
                    (nx - 7.0 * s, my + 10.5 * s),
                ]
                self.draw_drapery_poly(b_poly, br, (nx, my), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH, bias=0.04)
            elif beard_style == "wild":
                b_poly = [
                    (nx - 7.5 * s, my + 0.5 * s),
                    (nx + 7.0 * s, my + 0.5 * s),
                    (nx + 8.5 * s, my + 10.0 * s),
                    (nx + 5.2 * s, my + 19.0 * s),
                    (nx + 2.0 * s, my + 16.0 * s),
                    (nx - f * 1.0 * s, my + 24.0 * s),
                    (nx - 4.5 * s, my + 17.5 * s),
                    (nx - 8.2 * s, my + 12.0 * s),
                ]
                self.draw_drapery_poly(b_poly, br, (nx, my), fold_count=7.0, fold_depth=0.26, mat=MAT_CLOTH, bias=0.02)
            elif beard_style == "sage_silver":
                b_poly = [
                    (nx - 6.0 * s, my + 0.5 * s),
                    (nx + 5.5 * s, my + 0.5 * s),
                    (nx + 6.5 * s, my + 13.0 * s),
                    (nx + 3.5 * s, my + 25.0 * s),
                    (nx - f * 1.0 * s, my + 34.0 * s),
                    (nx - 3.8 * s, my + 25.0 * s),
                    (nx - 6.6 * s, my + 13.0 * s),
                ]
                self.draw_drapery_poly(b_poly, br, (nx, my), fold_count=6.5, fold_depth=0.20, mat=MAT_CLOTH, bias=0.06)

            self.draw_bezier_ribbon(
                (nx - 0.5, my - 1.2 * s), (nx - 4.0 * s, my - 2.0 * s), (nx - 6.8 * s, my + 0.4 * s), (nx - 8.2 * s, my + 3.8 * s),
                1.3 * s, 0.55 * s, br, mat=MAT_CLOTH, steps=10, outline=False, dither=0.04,
            )
            self.draw_bezier_ribbon(
                (nx + 0.5, my - 1.2 * s), (nx + 4.0 * s, my - 2.0 * s), (nx + 6.8 * s, my + 0.4 * s), (nx + 8.2 * s, my + 3.8 * s),
                1.3 * s, 0.55 * s, br, mat=MAT_CLOTH, steps=10, outline=False, dither=0.04,
            )

        # 9. Sculpted Parted Bangs & Delicate Un-Outlined Cheek Wisps (ZERO chunky black noodles squeezing the cheeks!)
        if archetype != "monkey_king":
            bang_y = cy - (8.8 if (third_eye or forehead_mark) else 6.6) * s
            cap_pts = [
                (cx - rx_l - 1.6 * s, cy - 4.8 * s),
                (cx - rx_l - 0.6 * s, cy - 11.4 * s),
                (cx, cy - 12.8 * s),
                (cx + rx_r + 0.6 * s, cy - 11.4 * s),
                (cx + rx_r + 1.6 * s, cy - 4.8 * s),
                (cx + rx_r * 0.82, cy - 6.8 * s),
                (cx + f * 1.5 * s + 3.4 * s, cy - 8.0 * s),
                (cx + f * 1.5 * s, bang_y),
                (cx + f * 1.5 * s - 3.4 * s, cy - 8.0 * s),
                (cx - rx_l * 0.82, cy - 6.8 * s),
            ]
            self.fill_shaded_polygon(cap_pts, hair_ramp, mat=MAT_CLOTH, outline=False, dither=0.06, bias=0.04)
            # Crisp curved specular hair-highlight crown ribbon!
            for hx_off in range(-6, 7):
                if abs(hx_off) in (2, 3, 4, 5):
                    hy_c = int(round(cy - 9.4 * s + (hx_off * hx_off) * 0.04 * s))
                    self.px(int(round(cx + hx_off * s)), hy_c, hair[3], MAT_CLOTH)
                    if abs(hx_off) in (3, 4):
                        self.px(int(round(cx + hx_off * s)), hy_c - 1, hair[4], MAT_CLOTH)
            # Delicate tapered temple-side hair wisps (thin, un-outlined, hugging outside jaw cleanly!)
            self.draw_bezier_ribbon(
                (cx - rx_l - 1.2 * s, cy - 5.8 * s),
                (cx - rx_l - 1.6 * s, cy - 0.5 * s),
                (cx - rx_l - 0.8 * s, cy + 4.5 * s),
                (cx - rx_l + 0.8 * s, cy + 8.5 * s),
                1.45 * s, 0.45 * s, hair_ramp, mat=MAT_CLOTH, outline=False, dither=0.04,
            )
            self.draw_bezier_ribbon(
                (cx + rx_r + 1.2 * s, cy - 5.8 * s),
                (cx + rx_r + 1.6 * s, cy - 0.5 * s),
                (cx + rx_r + 0.8 * s, cy + 4.5 * s),
                (cx + rx_r - 0.8 * s, cy + 8.5 * s),
                1.45 * s, 0.45 * s, hair_ramp, mat=MAT_CLOTH, outline=False, dither=0.04,
            )

    # ==========================================================================
    # LEGACY / COMPATIBLE PORTRAIT HELPERS (upgraded cleanly for all 27 deities!)
    # ==========================================================================

    def draw_hero_head(
        self,
        cx: int,
        cy: int,
        skin_ramp: str = "skin",
        hair_ramp: str = "dark_hair",
        eye_color: tuple[int, int, int] = (255, 224, 96),
        eye_emissive: bool = True,
        beard_ramp: str | None = None,
        beard_style: str = "sage",
        third_eye: bool = False,
        fierce: bool = True,
        expression: str | None = None,
        look_dx: int = 0,
        female: bool = False,
        crown_style: str | None = None,
        crown_ramp: str = "gold",
        gem_col: tuple[int, int, int] = (255, 72, 64),
        scale: float = 1.0,
        bang_style: str = "parted",
    ) -> None:
        """Upgraded V4-backed head wrapper keeping full backward compatibility with all characters."""
        facing = 1 if look_dx > 0 else (-1 if look_dx < 0 else 0)
        expr = expression or ("serene" if (female and not fierce) else ("fierce" if fierce else "serene"))
        if female:
            arch = "goddess"
        elif expr == "wrathful":
            arch = "primeval_titan" if beard_ramp else "demon_lord"
        elif beard_ramp:
            arch = "sovereign_sage"
        elif expr == "cold":
            arch = "noble_general"
        else:
            arch = "youth_hero"

        # Back hair mass
        hw = 11.5 * scale
        self.fill_shaded_polygon(
            [
                (cx - hw, cy - 3 * scale),
                (cx - hw * 0.85, cy - 12.5 * scale),
                (cx + hw * 0.85, cy - 12.5 * scale),
                (cx + hw, cy - 3 * scale),
                (cx + hw * 0.88, cy + 8.5 * scale),
                (cx - hw * 0.88, cy + 8.5 * scale),
            ],
            hair_ramp,
            mat=MAT_CLOTH,
            outline=True,
            dither=0.10,
        )

        b_style = None
        if beard_ramp:
            if beard_style == "wild":
                b_style = "wild"
            elif beard_ramp == "white_robe":
                b_style = "sage_silver"
            else:
                b_style = "sovereign"

        self.draw_v4_head(
            cx=cx,
            cy=cy,
            archetype=arch,
            skin_ramp=skin_ramp,
            hair_ramp=hair_ramp,
            eye_color=eye_color,
            facing=facing,
            scale=scale,
            third_eye=third_eye,
            beard_style=b_style,
            beard_ramp=beard_ramp,
            eye_emissive=eye_emissive,
        )
        if crown_style:
            self.draw_crown(
                cx,
                int(round(cy - 8.8 * scale)),
                int(round(18 * scale)),
                int(round(10.5 * scale)),
                crown_ramp,
                gem_col=gem_col,
                style=crown_style,
            )

    def draw_crown(
        self,
        cx: int,
        cy: int,
        w: int = 18,
        h: int = 11,
        ramp_name: str = "gold",
        gem_col: tuple[int, int, int] = (255, 72, 64),
        style: str = "daoist",
    ) -> None:
        hw = w // 2
        mat = MAT_SILVER if ramp_name == "silver" else MAT_GOLD
        if style == "daoist":
            pts = [
                (cx - hw, cy + 1),
                (cx - hw + 1, cy - h + 2),
                (cx - 4, cy - h - 1),
                (cx, cy - h - 5),
                (cx + 4, cy - h - 1),
                (cx + hw - 1, cy - h + 2),
                (cx + hw, cy + 1),
            ]
            self.fill_shaded_polygon(pts, ramp_name, mat=mat, outline=True, bias=0.14, metallic=True, dither=0.10)
            self.draw_capsule(cx - hw - 6, cy - h * 0.55, cx + hw + 6, cy - h * 0.55, 1.2, 1.2, "pale_gold", mat=MAT_GOLD, metallic=True)
            self.fill_shaded_ellipse(cx - hw - 6, cy - h * 0.55, 1.8, 1.8, "jade", mat=MAT_JADE, outline=False)
            self.fill_shaded_ellipse(cx + hw + 6, cy - h * 0.55, 1.8, 1.8, "jade", mat=MAT_JADE, outline=False)
        elif style == "phoenix":
            pts = [
                (cx - hw - 1, cy + 2),
                (cx - hw - 5, cy - h),
                (cx - 5, cy - h + 2),
                (cx, cy - h - 5),
                (cx + 5, cy - h + 2),
                (cx + hw + 5, cy - h),
                (cx + hw + 1, cy + 2),
            ]
            self.fill_shaded_polygon(pts, ramp_name, mat=mat, outline=True, bias=0.14, metallic=True, dither=0.10)
        elif style == "tiara":
            pts = [
                (cx - hw - 3, cy + 2),
                (cx - hw - 1, cy - h + 3),
                (cx - 5, cy - h - 1),
                (cx, cy - h - 7),
                (cx + 5, cy - h - 1),
                (cx + hw + 1, cy - h + 3),
                (cx + hw + 3, cy + 2),
            ]
            self.fill_shaded_polygon(pts, ramp_name, mat=mat, outline=True, bias=0.16, metallic=True, dither=0.10)
        else:
            pts = [
                (cx - hw - 2, cy + 2),
                (cx - hw - 2, cy - h + 2),
                (cx - 5, cy - h - 1),
                (cx, cy - h - 6),
                (cx + 5, cy - h - 1),
                (cx + hw + 2, cy - h + 2),
                (cx + hw + 2, cy + 2),
            ]
            self.fill_shaded_polygon(pts, ramp_name, mat=mat, outline=True, bias=0.10, metallic=True, dither=0.10)
        self.draw_capsule(cx - hw - 1, cy + 1, cx + hw + 1, cy + 1, 1.6, 1.6, ramp_name, mat=mat, metallic=True)
        self.px(cx, cy - h // 2, gem_col, MAT_EYE_GLOW)
        self.px(cx, cy - h // 2 - 1, (255, 252, 236), MAT_EYE_GLOW)
        self.px(cx - 1, cy - h // 2, gem_col, MAT_EYE_GLOW)
        self.px(cx + 1, cy - h // 2, gem_col, MAT_EYE_GLOW)

    def draw_dragon_pauldron(
        self,
        sx: float,
        sy: float,
        side: int,
        armor_ramp: str = "gold",
        trim_ramp: str = "gold",
        mat_armor: tuple[int, int, int, int] = MAT_GOLD,
        scale: float = 1.0,
    ) -> None:
        pauldron = [
            (sx - side * 5 * scale, sy - 2 * scale),
            (sx + side * 7 * scale, sy - 4 * scale),
            (sx + side * 12 * scale, sy + 5 * scale),
            (sx + side * 6 * scale, sy + 13 * scale),
            (sx - side * 4 * scale, sy + 9 * scale),
        ]
        self.fill_shaded_polygon(pauldron, armor_ramp, mat=mat_armor, outline=True, bias=0.10, lamellar=True, metallic=True, dither=0.12)
        self.draw_bezier_ribbon(
            (sx - side * 4 * scale, sy - 1 * scale),
            (sx + side * 3 * scale, sy - 3 * scale),
            (sx + side * 9 * scale, sy + 1 * scale),
            (sx + side * 11 * scale, sy + 6 * scale),
            1.6 * scale,
            1.1 * scale,
            trim_ramp,
            mat=MAT_GOLD,
            steps=10,
            outline=True,
            metallic=True,
        )
        self.fill_shaded_ellipse(sx + side * 4 * scale, sy + 4 * scale, 2.2 * scale, 2.2 * scale, trim_ramp, mat=MAT_GOLD, outline=True, metallic=True)

    def draw_hero_bust(
        self,
        cx: int,
        top_y: int,
        lean_x: float = 0.0,
        tilt_y: float = 0.0,
        shoulder_w: int = 22,
        waist_w: int = 14,
        torso_h: int = 30,
        robe_ramp: str = "azure",
        armor_ramp: str = "gold",
        trim_ramp: str = "gold",
        mat_armor: tuple[int, int, int, int] = MAT_GOLD,
        style: str = "general",
        emblem: str = "jade",
        apron_style: str = "imperial",
    ) -> None:
        wx = cx + lean_x * 0.5
        bx = cx + lean_x * 1.1
        waist_y = top_y + torso_h
        ls_y = top_y - tilt_y
        rs_y = top_y + tilt_y

        hip_pts = [
            (wx - waist_w - 3, waist_y - 3),
            (wx + waist_w + 3, waist_y - 3),
            (bx + waist_w + 20, 114),
            (bx - waist_w - 18, 114),
        ]
        self.draw_drapery_poly(hip_pts, robe_ramp, (wx, waist_y), fold_count=6.0, fold_depth=0.22, mat=MAT_CLOTH)

        torso_pts = [
            (cx - shoulder_w, ls_y + 2),
            (cx - 7, top_y - 3),
            (cx + 7, top_y - 3),
            (cx + shoulder_w, rs_y + 2),
            (wx + waist_w, waist_y),
            (wx - waist_w, waist_y),
        ]

        if style == "daoist":
            self.draw_drapery_poly(torso_pts, robe_ramp, (cx, top_y), fold_count=5.0, fold_depth=0.20, mat=MAT_CLOTH)
            self.fill_shaded_polygon(
                [(cx - 9, top_y - 4), (cx + 9, top_y - 4), (cx + 11, top_y + 5), (cx - 11, top_y + 5)],
                trim_ramp,
                mat=MAT_GOLD,
                outline=True,
                metallic=True,
                dither=0.10,
            )
            self.draw_bezier_ribbon(
                (cx - 9, top_y), (cx - 2, top_y + 11), (wx + 3, top_y + 20), (wx + 7, waist_y + 2),
                2.5, 2.2, trim_ramp, mat=MAT_GOLD, steps=12, metallic=True,
            )
            self.draw_bezier_ribbon(
                (cx + 9, top_y), (cx + 4, top_y + 9), (wx, top_y + 16), (wx - 3, top_y + 21),
                2.2, 1.8, trim_ramp, mat=MAT_GOLD, steps=12, metallic=True,
            )
            self.draw_cloud_scroll(cx - 10, top_y + 15, 0.9, trim_ramp, MAT_GOLD, flip_x=1)
            self.draw_cloud_scroll(cx + 10, top_y + 15, 0.9, trim_ramp, MAT_GOLD, flip_x=-1)
            self.draw_drapery_poly(
                [(cx - shoulder_w + 2, ls_y + 2), (cx - shoulder_w - 15, ls_y + 18), (cx - shoulder_w - 7, ls_y + 36), (wx - waist_w, top_y + 18)],
                robe_ramp, (cx - shoulder_w, ls_y + 4), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH,
            )
            self.draw_drapery_poly(
                [(cx + shoulder_w - 2, rs_y + 2), (cx + shoulder_w + 15, rs_y + 18), (cx + shoulder_w + 7, rs_y + 36), (wx + waist_w, top_y + 18)],
                robe_ramp, (cx + shoulder_w, rs_y + 4), fold_count=4.5, fold_depth=0.22, mat=MAT_CLOTH,
            )
        elif style == "lotus":
            self.fill_shaded_polygon(torso_pts, armor_ramp, mat=mat_armor, outline=True, bias=0.06, metallic=True, dither=0.14)
            for px_o, py_o, w_p, h_p in ((-13, 2, 8, 10), (0, 5, 9, 11), (13, 2, 8, 10)):
                px, py = cx + px_o, top_y + py_o
                self.fill_shaded_polygon(
                    [(px - w_p, py - 5), (px + w_p, py - 5), (px + w_p * 0.65, py + h_p * 0.4), (px, py + h_p), (px - w_p * 0.65, py + h_p * 0.4)],
                    "crimson", mat=MAT_CLOTH, outline=True, dither=0.12,
                )
                self.draw_capsule(px - w_p * 0.7, py + h_p * 0.35, px, py + h_p, 1.0, 0.9, "gold", mat=MAT_GOLD, outline=False)
                self.draw_capsule(px + w_p * 0.7, py + h_p * 0.35, px, py + h_p, 1.0, 0.9, "gold", mat=MAT_GOLD, outline=False)
            self.fill_shaded_ellipse(cx + lean_x * 0.2, top_y + torso_h * 0.50, 6.2, 6.0, trim_ramp, mat=MAT_GOLD, outline=True, metallic=True)
            self.fill_shaded_ellipse(cx + lean_x * 0.2, top_y + torso_h * 0.50, 3.2, 3.0, "jade", mat=MAT_JADE, outline=False, light_bias=0.22)
        else:
            self.fill_shaded_polygon(torso_pts, armor_ramp, mat=mat_armor, outline=True, bias=0.05, lamellar=True, metallic=True, dither=0.14)
            self.fill_shaded_polygon(
                [(cx - 9, top_y - 4), (cx + 9, top_y - 4), (cx + 12, top_y + 5), (cx - 12, top_y + 5)],
                trim_ramp, mat=MAT_GOLD, outline=True, bias=0.10, metallic=True, dither=0.10,
            )
            mx = cx + lean_x * 0.2
            my = top_y + torso_h * 0.44
            if emblem == "ingot":
                self.fill_shaded_ellipse(mx, my - 2, 5.2, 4.0, "gold", mat=MAT_GOLD, outline=True, metallic=True, light_bias=0.18)
                self.fill_shaded_polygon(
                    [(mx - 10, my - 3), (mx - 5, my), (mx + 5, my), (mx + 10, my - 3), (mx + 7, my + 5), (mx - 7, my + 5)],
                    "gold", mat=MAT_GOLD, outline=True, metallic=True,
                )
            else:
                self.fill_shaded_ellipse(mx, my, 6.8, 6.5, trim_ramp, mat=MAT_GOLD, outline=True, light_bias=0.14, metallic=True)
                if emblem == "taiji":
                    self.draw_taiji_medallion(mx, my, 4.4, "pale_gold", "obsidian", trim_ramp, MAT_GOLD, MAT_JADE, MAT_GOLD, MAT_EYE_GLOW)
                else:
                    self.fill_shaded_ellipse(mx, my, 3.6, 3.4, emblem, mat=MAT_JADE if emblem == "jade" else MAT_CRYSTAL, outline=False, light_bias=0.22)
            self.draw_dragon_pauldron(cx - shoulder_w + 1, ls_y + 1, -1, armor_ramp, trim_ramp, mat_armor, scale=1.08)
            self.draw_dragon_pauldron(cx + shoulder_w - 1, rs_y + 1, 1, armor_ramp, trim_ramp, mat_armor, scale=1.08)

        self.draw_capsule(wx - waist_w - 3, waist_y, wx + waist_w + 3, waist_y, 2.8, 2.8, trim_ramp, mat=MAT_GOLD, metallic=True)
        self.fill_shaded_ellipse(wx, waist_y, 4.2, 3.2, "jade", mat=MAT_JADE, outline=True, light_bias=0.2)
        if apron_style == "imperial":
            apron = [(wx - 6, waist_y + 3), (wx + 6, waist_y + 3), (bx + 8, min(114, waist_y + 30)), (bx - 8, min(114, waist_y + 30))]
            self.fill_shaded_polygon(apron, trim_ramp, mat=MAT_GOLD, outline=True, folds=0.14, metallic=True)
            self.draw_capsule(wx, waist_y + 6, bx, min(113, waist_y + 26), 1.1, 1.1, armor_ramp, mat=MAT_GOLD, outline=False)
        elif apron_style == "split_tassets":
            for side in (-1, 1):
                tasset = [
                    (wx + side * 2, waist_y + 3), (wx + side * 14, waist_y + 3),
                    (bx + side * 18, min(114, waist_y + 30)), (bx + side * 3, min(114, waist_y + 30)),
                ]
                self.fill_shaded_polygon(tasset, armor_ramp, mat=mat_armor, outline=True, lamellar=True, metallic=True)
                self.draw_capsule(wx + side * 14, waist_y + 4, bx + side * 18, min(113, waist_y + 29), 1.2, 1.2, trim_ramp, mat=MAT_GOLD)
        elif apron_style == "brocade":
            self.draw_bezier_ribbon((wx - 2, waist_y + 2), (wx - 8, waist_y + 12), (bx - 12, waist_y + 22), (bx - 10, 114), 3.4, 2.6, trim_ramp, mat=MAT_GOLD, folds=0.12)
            self.draw_bezier_ribbon((wx + 2, waist_y + 2), (wx + 6, waist_y + 12), (bx + 10, waist_y + 22), (bx + 13, 114), 3.0, 2.2, trim_ramp, mat=MAT_GOLD, folds=0.12)
        elif apron_style == "sash":
            self.draw_bezier_ribbon((wx - waist_w, waist_y + 2), (wx - 4, waist_y + 8), (wx + 8, waist_y + 6), (wx + waist_w + 4, waist_y + 18), 4.0, 3.2, trim_ramp, mat=MAT_CLOTH, folds=0.16)

    draw_hero_body = draw_hero_bust

    def draw_jagged_crack(
        self,
        pts: Sequence[tuple[float, float]],
        width: float,
        ramp_name: str,
        glow_col: tuple[int, int, int] | None = None,
        mat: tuple[int, int, int, int] = MAT_EMISSIVE,
    ) -> None:
        for i in range(len(pts) - 1):
            x0, y0 = pts[i]
            x1, y1 = pts[i + 1]
            t = i / max(1, len(pts) - 1)
            r = max(0.7, width * (1.0 - t * 0.45))
            if glow_col:
                self.draw_radial_glow((x0 + x1) * 0.5, (y0 + y1) * 0.5, r * 6.5, glow_col, 0.25, mat=None, rings=3)
            self.draw_capsule(x0, y0, x1, y1, r, max(0.6, r * 0.85), ramp_name, mat=mat, outline=False, dither=0.12)

    def draw_chain_curve(
        self,
        p0: tuple[float, float],
        p1: tuple[float, float],
        p2: tuple[float, float],
        p3: tuple[float, float],
        links: int = 12,
        ramp_name: str = "obsidian",
    ) -> None:
        for i in range(links + 1):
            t = i / max(1, links)
            u = 1.0 - t
            x = (u**3) * p0[0] + 3 * (u**2) * t * p1[0] + 3 * u * (t**2) * p2[0] + (t**3) * p3[0]
            y = (u**3) * p0[1] + 3 * (u**2) * t * p1[1] + 3 * u * (t**2) * p2[1] + (t**3) * p3[1]
            rx = 3.6 if i % 2 == 0 else 2.0
            ry = 2.2 if i % 2 == 0 else 3.8
            self.fill_shaded_ellipse(x, y, rx, ry, ramp_name, outline=True, metallic=True, dither=0.10)
            if i % 2 == 0:
                self.px(int(round(x)), int(round(y)), (0, 0, 0, 0))

    def draw_auspicious_cloud_bank(
        self,
        cx: float,
        cy: float,
        scale: float = 1.0,
        ramp_name: str = "pale_gold",
        flip_x: int = 1,
        alpha: int = 210,
    ) -> None:
        puffs = [
            (-24, 8, 16, 7),
            (-8, 4, 18, 9),
            (10, 8, 15, 7),
            (26, 12, 12, 5),
            (-14, -2, 11, 6),
            (4, -1, 13, 6),
        ]
        for ox, oy, rx, ry in puffs:
            self.fill_shaded_ellipse(
                cx + ox * flip_x * scale,
                cy + oy * scale,
                rx * scale,
                ry * scale,
                ramp_name,
                outline=False,
                alpha=alpha,
                dither=0.32,
                light_bias=0.05 if oy < 2 else -0.08,
            )
        self.draw_bezier_ribbon(
            (cx - 28 * flip_x * scale, cy + 11 * scale),
            (cx - 12 * flip_x * scale, cy + 16 * scale),
            (cx + 12 * flip_x * scale, cy + 15 * scale),
            (cx + 32 * flip_x * scale, cy + 9 * scale),
            2.2 * scale,
            0.9 * scale,
            "gold",
            outline=False,
            alpha=min(255, alpha),
        )

    def draw_sparkle_stars(
        self,
        points: Sequence[tuple[int, int, int]],
        color: tuple[int, int, int] = (255, 250, 210),
        mat: tuple[int, int, int, int] = MAT_EMISSIVE,
    ) -> None:
        for sx, sy, rad in points:
            self.px(sx, sy, (255, 255, 255), mat)
            for d in range(1, rad + 1):
                c = color if d == 1 else tuple(max(0, ch - 42) for ch in color)
                self.px(sx - d, sy, c, mat)
                self.px(sx + d, sy, c, mat)
                self.px(sx, sy - d, c, mat)
                self.px(sx, sy + d, c, mat)

    def apply_elemental_rim_light(
        self,
        rim_color: tuple[int, int, int],
        rim_dir: tuple[float, float] = (0.85, -0.35),
        strength: float = 0.72,
        dual: bool = False,
        rim_color_b: tuple[int, int, int] | None = None,
    ) -> None:
        fg = self.fg
        if not np.any(fg):
            return
        padded = np.pad(fg, 1, mode="constant", constant_values=False)
        interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
        inner_edge = fg & ~interior
        if not np.any(inner_edge):
            return

        f = fg.astype(np.float32)
        fp = np.pad(f, 1, mode="constant", constant_values=0.0)
        gx = (fp[1:-1, :-2] - fp[1:-1, 2:]) * 2.0 + (fp[:-2, :-2] - fp[:-2, 2:]) + (fp[2:, :-2] - fp[2:, 2:])
        gy = (fp[:-2, 1:-1] - fp[2:, 1:-1]) * 2.0 + (fp[:-2, :-2] - fp[2:, :-2]) + (fp[:-2, 2:] - fp[2:, 2:])
        mag = np.maximum(1e-4, np.hypot(gx, gy))
        nx = gx / mag
        ny = gy / mag

        ld_len = max(1e-4, math.hypot(rim_dir[0], rim_dir[1]))
        lx, ly = rim_dir[0] / ld_len, rim_dir[1] / ld_len
        dot1 = nx * lx + ny * ly
        w1 = np.where(inner_edge & (dot1 > 0.18), np.clip(dot1 * strength, 0.0, 0.88), 0.0)
        if np.any(w1 > 0.02):
            m = w1 > 0.02
            rc = np.array(rim_color, dtype=np.float32)
            cur = self.rgb[m, :3].astype(np.float32)
            ww = w1[m, None]
            self.rgb[m, :3] = np.clip(cur * (1.0 - ww * 0.52) + rc * (ww * 0.82), 0, 255).astype(np.uint8)

        if dual:
            rc2 = np.array(rim_color_b if rim_color_b is not None else rim_color, dtype=np.float32)
            dot2 = nx * (-lx) + ny * ly
            w2 = np.where(inner_edge & (dot2 > 0.18), np.clip(dot2 * (strength * 0.9), 0.0, 0.85), 0.0)
            if np.any(w2 > 0.02):
                m2 = w2 > 0.02
                cur2 = self.rgb[m2, :3].astype(np.float32)
                ww2 = w2[m2, None]
                self.rgb[m2, :3] = np.clip(cur2 * (1.0 - ww2 * 0.52) + rc2 * (ww2 * 0.82), 0, 255).astype(np.uint8)

    def apply_silhouette_outline(
        self,
        ink: tuple[int, int, int] = (14, 10, 24),
        sel_out: bool = True,
        transparent_mode: bool = False,
    ) -> None:
        """
        Selective-color dark ink silhouette outline (sel-out):
        Harmonizes outer ink with adjacent foreground color so sprites feel hand-pixeled, never stamped!
        """
        fg = self.fg
        border = np.zeros_like(fg)
        border[1:, :] |= fg[:-1, :]
        border[:-1, :] |= fg[1:, :]
        border[:, 1:] |= fg[:, :-1]
        border[:, :-1] |= fg[:, 1:]
        border &= ~fg
        if not np.any(border):
            return
        if sel_out:
            # Sample neighboring fg color to tint the dark ink organically
            rgb_f = self.rgb[:, :, :3].astype(np.float32)
            acc = np.zeros_like(rgb_f)
            cnt = np.zeros((self.h, self.w, 1), dtype=np.float32)
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                src_y0, src_y1 = max(0, -dy), self.h - max(0, dy)
                dst_y0, dst_y1 = max(0, dy), self.h - max(0, -dy)
                src_x0, src_x1 = max(0, -dx), self.w - max(0, dx)
                dst_x0, dst_x1 = max(0, dx), self.w - max(0, -dx)
                m = fg[src_y0:src_y1, src_x0:src_x1]
                acc[dst_y0:dst_y1, dst_x0:dst_x1][m] += rgb_f[src_y0:src_y1, src_x0:src_x1][m]
                cnt[dst_y0:dst_y1, dst_x0:dst_x1][m] += 1.0
            avg = acc / np.maximum(1.0, cnt)
            ink_arr = np.array(ink, dtype=np.float32)
            sel = np.clip(ink_arr * 0.72 + avg * 0.16, 6, 48).astype(np.uint8)
            self.rgb[border, :3] = sel[border]
            self.rgb[border, 3] = 255
        else:
            self.rgb[border] = (ink[0], ink[1], ink[2], 255)
        if not transparent_mode:
            self.mat[border, 3] = np.maximum(self.mat[border, 3], 142)

    def to_images(self) -> tuple[Image.Image, Image.Image]:
        return Image.fromarray(self.rgb, "RGBA"), Image.fromarray(self.mat, "RGBA")
