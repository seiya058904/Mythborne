#!/usr/bin/env python3
"""
Artisanal 2.5D Pixel Art & Material Mask Authoring Toolkit for Mythborne (v3 — Flagship Craft).
Key techniques:
  - Clean cel-shaded pixel clusters with tunable Bayer 4x4 transition dithering (NO muddy skin speckle!)
  - Anisotropic metallic specular sheen bands for gold/silver/bronze armor & weapons
  - Sculpted 3/4 heroic faces with crisp brow/eye separation, specular catchlights, and locked eye depth
  - Colored elemental rim lighting + selective dark-ink outlines (sel-out)
  - Continuous swept Bezier ribbons (ZERO segmented caterpillar artifacts!)
  - Chinese lamellar scales (鱼鳞甲), diamond dragon/serpent scales, engraved cloud scrolls & Taiji medallions
  - Strict 4-channel physical Material Mask:
      R = Metallic (0 on skin/cloth; 220..255 on armor/gold/weapons)
      G = Holo/Jade/Crystal (0 on skin/cloth; 200..255 on jade/halos/pearls/crystals/bagua)
      B = Emissive (0 on skin/cloth; 220..255 on eyes/flames/runes/sword-edges)
      A = Parallax Depth (20..45 backdrop, 135..160 mid body, 225..255 foreground weapons/ribbons/artifacts)
"""
from __future__ import annotations

import math
from typing import Sequence
import numpy as np
from PIL import Image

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


RAMPS: dict[str, list[tuple[int, int, int]]] = {
    # Rich hue-shifted 5-stop pixel art ramps (cool deep shadows -> vibrant mids -> warm bright highlights)
    "gold": [hex_rgb("#3D1B09"), hex_rgb("#8C4814"), hex_rgb("#DE9B28"), hex_rgb("#FEDC6B"), hex_rgb("#FFFBE2")],
    "pale_gold": [hex_rgb("#45311A"), hex_rgb("#8E713D"), hex_rgb("#D7BC7A"), hex_rgb("#F5E7BC"), hex_rgb("#FFFDF2")],
    "crimson": [hex_rgb("#320716"), hex_rgb("#7C1224"), hex_rgb("#CF2832"), hex_rgb("#F86648"), hex_rgb("#FFC49A")],
    "vermilion": [hex_rgb("#420D12"), hex_rgb("#9B2219"), hex_rgb("#EB4A24"), hex_rgb("#FF8E38"), hex_rgb("#FFE28E")],
    "flame": [hex_rgb("#631018"), hex_rgb("#CC2E18"), hex_rgb("#FA791E"), hex_rgb("#FFDC4E"), hex_rgb("#FFFEE6")],
    "jade": [hex_rgb("#09282B"), hex_rgb("#165E56"), hex_rgb("#2FA68B"), hex_rgb("#78E4BC"), hex_rgb("#DAFFF0")],
    "azure": [hex_rgb("#091633"), hex_rgb("#163E76"), hex_rgb("#2C7CC9"), hex_rgb("#70C7FF"), hex_rgb("#DAF6FF")],
    "indigo": [hex_rgb("#0D0B22"), hex_rgb("#1E1D4E"), hex_rgb("#383E84"), hex_rgb("#6C7BC4"), hex_rgb("#B8C6FA")],
    "violet": [hex_rgb("#170828"), hex_rgb("#421968"), hex_rgb("#7C39AF"), hex_rgb("#BC7CF2"), hex_rgb("#EED8FF")],
    "silver": [hex_rgb("#1A2033"), hex_rgb("#45526E"), hex_rgb("#8597B4"), hex_rgb("#C9DAED"), hex_rgb("#F5FBFF")],
    "obsidian": [hex_rgb("#080912"), hex_rgb("#161A2B"), hex_rgb("#2B344D"), hex_rgb("#4E5C7C"), hex_rgb("#8698BC")],
    "bronze": [hex_rgb("#28140D"), hex_rgb("#5E351E"), hex_rgb("#9B6037"), hex_rgb("#CE9460"), hex_rgb("#F4D0A2")],
    "earth": [hex_rgb("#241510"), hex_rgb("#543423"), hex_rgb("#8E6140"), hex_rgb("#C59769"), hex_rgb("#EED4AC")],
    "skin": [hex_rgb("#5E292A"), hex_rgb("#AB5D4C"), hex_rgb("#E39B7C"), hex_rgb("#F9C8A8"), hex_rgb("#FFEAD8")],
    "skin_pale": [hex_rgb("#57364A"), hex_rgb("#9C6E7C"), hex_rgb("#D8B0B2"), hex_rgb("#F2D9D6"), hex_rgb("#FFF3F0")],
    "skin_dark": [hex_rgb("#1E0F0F"), hex_rgb("#42231E"), hex_rgb("#704032"), hex_rgb("#9E664E"), hex_rgb("#CFA082")],
    "monkey_fur": [hex_rgb("#3A160B"), hex_rgb("#7E3918"), hex_rgb("#C46C28"), hex_rgb("#F0A648"), hex_rgb("#FEE294")],
    "pig_skin": [hex_rgb("#56242E"), hex_rgb("#9E4C58"), hex_rgb("#DF8488"), hex_rgb("#F7B6B4"), hex_rgb("#FFE3DF")],
    "white_robe": [hex_rgb("#2D3852"), hex_rgb("#637492"), hex_rgb("#ACBBD2"), hex_rgb("#E3EDF6"), hex_rgb("#FFFFFF")],
    "dark_hair": [hex_rgb("#080712"), hex_rgb("#16192C"), hex_rgb("#2A314E"), hex_rgb("#4B577D"), hex_rgb("#8294BC")],
    "thunder": [hex_rgb("#18224C"), hex_rgb("#3760B6"), hex_rgb("#65B6FF"), hex_rgb("#C6F0FF"), hex_rgb("#FFFFFF")],
    "chaos": [hex_rgb("#130620"), hex_rgb("#44125E"), hex_rgb("#95288D"), hex_rgb("#F26094"), hex_rgb("#FFE0A0")],
    "stone": [hex_rgb("#1B1E26"), hex_rgb("#3F4554"), hex_rgb("#6E7788"), hex_rgb("#A7B2C4"), hex_rgb("#DCE4F0")],
    "emerald": [hex_rgb("#08281E"), hex_rgb("#145E3D"), hex_rgb("#2CA35E"), hex_rgb("#77E088"), hex_rgb("#D8FFCA")],
    "peach_pink": [hex_rgb("#58162C"), hex_rgb("#A63052"), hex_rgb("#E66382"), hex_rgb("#FFA2B8"), hex_rgb("#FFDFEA")],
    # Deep moody HD-2D battlefield floor & architectural palettes (keeps cards popping!)
    "dark_jade_slate": [hex_rgb("#051018"), hex_rgb("#0B202C"), hex_rgb("#133443"), hex_rgb("#1F4E5E"), hex_rgb("#347684")],
    "dark_volcanic": [hex_rgb("#090609"), hex_rgb("#181218"), hex_rgb("#292028"), hex_rgb("#40323B"), hex_rgb("#614C56")],
    "dark_lapis": [hex_rgb("#080C1C"), hex_rgb("#121B38"), hex_rgb("#1D2C56"), hex_rgb("#2D4278"), hex_rgb("#47629E")],
    "dark_violet_slate": [hex_rgb("#0A0716"), hex_rgb("#181130"), hex_rgb("#291D4D"), hex_rgb("#402E70"), hex_rgb("#614999")],
    "dark_chaos_stone": [hex_rgb("#07060F"), hex_rgb("#141024"), hex_rgb("#221C3A"), hex_rgb("#372E59"), hex_rgb("#554A7D")],
    "kelp": [hex_rgb("#041416"), hex_rgb("#0B2B2C"), hex_rgb("#154B44"), hex_rgb("#267565"), hex_rgb("#4AA88D")],
    "coral_dark": [hex_rgb("#220711"), hex_rgb("#521222"), hex_rgb("#8C2232"), hex_rgb("#C9444B"), hex_rgb("#F27C6E")],
}

RAMP_ARRAYS: dict[str, np.ndarray] = {k: np.array(v, dtype=np.uint8) for k, v in RAMPS.items()}

# ==============================================================================
# STRICT 4-CHANNEL PHYSICAL MATERIAL MASK PRESETS (R=Metal, G=Holo, B=Emissive, A=Depth)
# Skin & Cloth: STRICTLY R=0, G=0, B=0 (clean matte painterly pixel art!)
# Depth A tiers: Backdrop 20..45 | Mid Body 135..160 | Foreground Weapons/Ribbons 225..255
# ==============================================================================
MAT_SKY = (0, 0, 0, 24)
MAT_BG_GLOW = (0, 140, 65, 38)
MAT_AURA_HOLO = (0, 225, 115, 42)

MAT_SKIN = (0, 0, 0, 150)
MAT_CLOTH = (0, 0, 0, 144)
MAT_FUR = (0, 0, 0, 148)
MAT_SILK = (0, 0, 0, 152)  # Matte painterly cloth on body (no plastic sheen!)
MAT_EYE_GLOW = (0, 60, 245, 152)  # Eyes locked to face depth so they NEVER detach on 3D tilt!

MAT_GOLD = (244, 30, 0, 156)
MAT_SILVER = (230, 40, 0, 156)
MAT_BRONZE = (222, 16, 0, 154)
MAT_JADE = (32, 232, 24, 158)

MAT_FG_CLOTH = (0, 0, 0, 230)
MAT_FG_SILK = (0, 185, 0, 234)  # Enchanted foreground ribbons (e.g. Huntian Silk, Fairy Ribbons)
MAT_CRYSTAL = (55, 250, 95, 238)
MAT_EMISSIVE = (18, 85, 255, 248)
MAT_WEAPON_GOLD = (255, 52, 24, 244)
MAT_WEAPON_SILVER = (242, 60, 18, 242)
MAT_WEAPON_JADE = (88, 245, 118, 246)
MAT_WEAPON_FIRE = (42, 95, 255, 250)


class PixelCanvas:
    def __init__(self, w: int, h: int) -> None:
        self.w = w
        self.h = h
        self.rgb = np.zeros((h, w, 4), dtype=np.uint8)
        self.mat = np.zeros((h, w, 4), dtype=np.uint8)
        self.fg = np.zeros((h, w), dtype=np.bool_)
        self.recording_fg = False
        # Precomputed Bayer tile for blazing-fast vectorized shading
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

    def sample_ramp(self, ramp_name: str, v: float, x: int, y: int, dither: float = 0.35) -> tuple[int, int, int]:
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
        dither: float = 0.35,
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
                rgb_sub[blend_write, 3] = np.minimum(255, (alpha + cur_a[blend_write].astype(np.float32) * inv).astype(np.int32)).astype(np.uint8)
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
        tt = np.clip(ys + (self._bayer - 0.5) * 0.08, 0.0, 1.0)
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
    ) -> None:
        x0 = max(0, int(cx - r_outer - 2))
        x1 = min(self.w - 1, int(cx + r_outer + 2))
        y0 = max(0, int(cy - r_outer - 2))
        y1 = min(self.h - 1, int(cy + r_outer + 2))
        ramp = RAMPS[ramp_name]
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                dx, dy = x - cx, y - cy
                d = math.hypot(dx, dy)
                ang = math.atan2(dy, dx)
                if abs(d - r_outer) <= 0.78 or abs(d - r_inner) <= 0.78:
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
                            col = ramp[2]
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
    ) -> None:
        """TRUE smooth S-curve Taiji Yin-Yang medallion (ZERO triangle artifacts!)."""
        x0 = max(0, int(cx - radius - 2))
        x1 = min(self.w - 1, int(cx + radius + 2))
        y0 = max(0, int(cy - radius - 2))
        y1 = min(self.h - 1, int(cy + radius + 2))
        yang_c = RAMPS[yang_ramp]
        yin_c = RAMPS[yin_ramp]
        rim_c = RAMPS[rim_ramp]
        half_r = radius * 0.5
        dot_r = max(1.3, radius * 0.16)

        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                dx = x - cx
                dy = y - cy
                d = math.hypot(dx, dy)
                if d > radius + 1.1:
                    continue
                if d > radius - 1.1:
                    col = rim_c[3] if (dx + dy) < 0 else rim_c[1]
                    self.px(x, y, col, mat_rim)
                    continue
                # True S-curve boundary: upper small circle at (0, -half_r), lower at (0, +half_r)
                d_top = math.hypot(dx, dy + half_r)
                d_bot = math.hypot(dx, dy - half_r)
                if d_top <= dot_r:
                    # Bright Yang dot inside Yin head
                    self.px(x, y, yang_c[4], mat_dots)
                elif d_bot <= dot_r:
                    # Deep Yin dot inside Yang head
                    self.px(x, y, yin_c[0], mat_rim)
                elif d_top <= half_r:
                    # Upper Yin lobe
                    val = 0.45 - (dx * 0.3 + dy * 0.3) / max(1.0, radius)
                    self.px(x, y, self.sample_ramp(yin_ramp, val, x, y, dither=0.2), mat_yin)
                elif d_bot <= half_r:
                    # Lower Yang lobe
                    val = 0.62 - (dx * 0.3 + dy * 0.3) / max(1.0, radius)
                    self.px(x, y, self.sample_ramp(yang_ramp, val, x, y, dither=0.2), mat_yang)
                elif dx < 0:
                    val = 0.68 - (dx * 0.25 + dy * 0.25) / max(1.0, radius)
                    self.px(x, y, self.sample_ramp(yang_ramp, val, x, y, dither=0.2), mat_yang)
                else:
                    val = 0.38 - (dx * 0.25 + dy * 0.25) / max(1.0, radius)
                    self.px(x, y, self.sample_ramp(yin_ramp, val, x, y, dither=0.2), mat_yin)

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
            self.fill_shaded_ellipse(cx, cy, rx, ry, ramp_name, mat=mat, outline=False, alpha=alpha, rim=0.18, dither=0.45)
            self.fill_shaded_ellipse(cx - rx * 0.42, cy - 2.4 * scale, rx * 0.48, ry * 0.78, ramp_name, mat=mat, outline=False, alpha=alpha, rim=0.18, dither=0.45)
            self.fill_shaded_ellipse(cx + rx * 0.36, cy - 1.9 * scale, rx * 0.42, ry * 0.72, ramp_name, mat=mat, outline=False, alpha=alpha, rim=0.18, dither=0.45)

    def draw_cloud_scroll(
        self,
        cx: float,
        cy: float,
        scale: float = 1.0,
        ramp_name: str = "gold",
        mat: tuple[int, int, int, int] = MAT_GOLD,
        flip_x: int = 1,
    ) -> None:
        """Engraved Chinese auspicious cloud scroll (祥云纹) pixel accent."""
        ramp = RAMPS[ramp_name]
        # Crisp spiral cloud curl
        pts = [
            (0, 0), (1, -1), (2, -1), (3, 0), (3, 1), (2, 2), (1, 2),
            (0, 1), (-1, 1), (-2, 0), (-3, 0), (-4, 1),
        ]
        for px_o, py_o in pts:
            x = int(round(cx + px_o * flip_x * scale))
            y = int(round(cy + py_o * scale))
            col = ramp[3] if py_o <= 0 else ramp[2]
            self.px(x, y, col, mat)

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
        dither: float = 0.32,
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
        dither: float = 0.32,
        metallic: bool = False,
        grad_strength: float = 0.30,
        alpha: int = 255,
    ) -> None:
        if len(pts) < 3:
            return
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        x0 = max(0, int(math.floor(min(xs))) - 1)
        x1 = min(self.w - 1, int(math.ceil(max(xs))) + 1)
        y0 = max(0, int(math.floor(min(ys))) - 1)
        y1 = min(self.h - 1, int(math.ceil(max(ys))) + 1)
        if x0 > x1 or y0 > y1:
            return
        cx = sum(xs) / len(xs)
        cy = sum(ys) / len(ys)
        sx = max(1.0, (max(xs) - min(xs)) * 0.5)
        sy = max(1.0, (max(ys) - min(ys)) * 0.5)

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

        if not np.any(mask):
            return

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
            row = yy % 4
            col_m = (xx + ((yy // 4) % 2) * 2) % 4
            val = np.where(row == 3, val - 0.22, val)
            val = np.where((row == 0) & ((col_m == 1) | (col_m == 2)), val + 0.18, val)
        if scales:
            sx_i = (xx + ((yy // 3) % 2) * 2) % 4
            sy_i = yy % 3
            val = np.where((sy_i == 2) | (sx_i == 0), val - 0.24, val)
            val = np.where((sy_i == 0) & (sx_i == 2), val + 0.22, val)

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
        dither: float = 0.28,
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
            val = val + 0.26 * np.exp(-((ndotl - 0.52) / 0.24) ** 2)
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
        steps: int = 24,
        outline: bool = True,
        wave_amp: float = 0.0,
        scales: bool = False,
        folds: float = 0.12,
        bias: float = 0.05,
        dither: float = 0.30,
        metallic: bool = False,
        alpha: int = 255,
    ) -> None:
        """TRUE continuous swept Bezier ribbon polygon — ZERO caterpillar rings!"""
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

        # Crisp specular silk highlight thread running smoothly down the lit side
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
                hx = int(round(cx + nx * widths[i] * 0.34 * sign))
                hy = int(round(cy + ny * widths[i] * 0.34 * sign))
                self.px(hx, hy, ramp[3], mat)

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
    ) -> None:
        dx = x1 - x0
        dy = y1 - y0
        ln = max(1.0, math.hypot(dx, dy))
        ux, uy = dx / ln, dy / ln
        nx, ny = -uy, ux
        tip_base = 0.74
        mx = x0 + dx * tip_base
        my = y0 + dy * tip_base
        # Split blade into light facet & shadow facet along spine for crisp razor 3D steel!
        left_facet = [
            (x0, y0),
            (x0 + nx * width * 0.80, y0 + ny * width * 0.80),
            (mx + nx * width, my + ny * width),
            (x1, y1),
        ]
        right_facet = [
            (x0, y0),
            (x1, y1),
            (mx - nx * width, my - ny * width),
            (x0 - nx * width * 0.80, y0 - ny * width * 0.80),
        ]
        self.fill_shaded_polygon(left_facet, ramp_name, mat=mat, outline=True, bias=0.18, dither=0.18, metallic=True)
        self.fill_shaded_polygon(right_facet, ramp_name, mat=mat, outline=True, bias=-0.08, dither=0.18, metallic=True)
        ramp = RAMPS[ramp_name]
        steps = int(ln * 1.6)
        for i in range(steps):
            t = i / max(1, steps)
            px = int(round(x0 + dx * t))
            py = int(round(y0 + dy * t))
            self.px(px, py, ramp[4] if t > 0.14 else ramp[3], mat)
            if glow_edge is not None and t > 0.10:
                ew = width * (1.0 if t < tip_base else (1.0 - t) / (1.0 - tip_base))
                gx = int(round(x0 + dx * t + nx * ew))
                gy = int(round(y0 + dy * t + ny * ew))
                self.px(gx, gy, glow_edge, MAT_EMISSIVE)

    # ==========================================================================
    # FLAGSHIP HEROIC PORTRAIT ANATOMY (v3 — Expressive Larger-Scale 3/4 Craft)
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
        """
        Commanding 3/4 heroic anime/eastern-fantasy portrait head (~25% bolder!):
        - Sculpted asymmetric 3/4 jawline + cheekbone shading + visible ear
        - Clean cel-shaded skin (NO muddy checkerboard speckle, strictly R=0 G=0 B=0!)
        - Crisp brow/lash/iris/sclera/catchlight separation (eye depth locked to face!)
        - Expressive expressions: 'fierce', 'cold', 'serene', 'mischievous', 'wrathful'
        """
        s = scale
        facing = 1 if look_dx > 0 else (-1 if look_dx < 0 else 0)
        expr = expression or ("serene" if (female and not fierce) else ("fierce" if fierce else "serene"))

        # Strong anatomical neck with cast shadow under chin
        neck_w = (4.0 if female else 5.2) * s
        self.fill_shaded_polygon(
            [
                (cx - neck_w, cy + 6 * s),
                (cx + neck_w, cy + 6 * s),
                (cx + neck_w * 1.25, cy + 15 * s),
                (cx - neck_w * 1.25, cy + 15 * s),
            ],
            skin_ramp,
            mat=MAT_SKIN,
            outline=True,
            bias=-0.26,
            dither=0.10,
        )

        # Back hair volume framing head & temples
        hw = 12.2 * s
        self.fill_shaded_polygon(
            [
                (cx - hw, cy - 3 * s),
                (cx - hw * 0.85, cy - 13 * s),
                (cx + hw * 0.85, cy - 13 * s),
                (cx + hw, cy - 3 * s),
                (cx + hw * 0.92, cy + 9 * s),
                (cx - hw * 0.92, cy + 9 * s),
            ],
            hair_ramp,
            mat=MAT_CLOTH,
            outline=True,
            dither=0.22,
        )

        # Visible sculpted ear on the near side in 3/4 view (or both sides in front view)
        if facing >= 0:
            self.fill_shaded_ellipse(cx - 8.8 * s, cy + 1.2 * s, 2.2 * s, 3.4 * s, skin_ramp, mat=MAT_SKIN, outline=True, light_bias=-0.08, dither=0.05)
        if facing <= 0:
            self.fill_shaded_ellipse(cx + 8.8 * s, cy + 1.2 * s, 2.2 * s, 3.4 * s, skin_ramp, mat=MAT_SKIN, outline=True, light_bias=-0.12, dither=0.05)

        # Sculpted 3/4 jawline polygon (~18-20px wide, tapered noble chin!)
        jaw_near = (8.2 if female else 9.0) * s
        jaw_far = (7.2 if female else 8.0) * s
        l_w = jaw_near if facing >= 0 else jaw_far
        r_w = jaw_far if facing >= 0 else jaw_near
        chin_x = cx + facing * 1.6 * s
        chin_y = cy + (9.6 if female else 10.6) * s
        face_pts = [
            (cx - l_w, cy - 7.5 * s),
            (cx + r_w, cy - 7.5 * s),
            (cx + r_w + 0.4 * s, cy + 0.8 * s),
            (cx + r_w * 0.66, cy + 6.6 * s),
            (chin_x, chin_y),
            (cx - l_w * 0.66, cy + 6.6 * s),
            (cx - l_w - 0.4 * s, cy + 0.8 * s),
        ]
        self.fill_shaded_polygon(
            face_pts,
            skin_ramp,
            mat=MAT_SKIN,
            outline=True,
            bias=0.07,
            dither=0.08,
            grad_strength=0.26,
        )

        skin = RAMPS[skin_ramp]
        lash = RAMPS[hair_ramp][0]
        if hair_ramp == "white_robe":
            lash = (38, 42, 62)

        # Clean sculpted nose bridge & shadow (shifted cleanly in 3/4 view)
        nx = int(round(cx + facing * 1.6 * s))
        self.px(nx, int(round(cy + 1.0 * s)), skin[3], MAT_SKIN)
        self.px(nx, int(round(cy + 2.0 * s)), skin[3], MAT_SKIN)
        self.px(nx - (1 if facing >= 0 else -1), int(round(cy + 2.5 * s)), skin[1], MAT_SKIN)
        self.px(nx, int(round(cy + 3.0 * s)), skin[1], MAT_SKIN)

        # Expressive mouth
        my = int(round(cy + 6.0 * s))
        if female and expr != "wrathful":
            self.px(nx - 1, my, (212, 68, 86), MAT_SKIN)
            self.px(nx, my, (242, 102, 118), MAT_SKIN)
            self.px(nx + 1, my, (212, 68, 86), MAT_SKIN)
            self.px(nx, my + 1, skin[1], MAT_SKIN)
        elif expr == "mischievous":
            self.px(nx - 2, my, skin[0], MAT_SKIN)
            self.px(nx - 1, my, (250, 245, 232), MAT_SKIN)
            self.px(nx, my, (250, 245, 232), MAT_SKIN)
            self.px(nx + 1, my, skin[0], MAT_SKIN)
            self.px(nx + 2, my - 1, skin[0], MAT_SKIN)
        elif expr == "wrathful":
            for mx in range(nx - 2, nx + 3):
                self.px(mx, my, (70, 14, 22), MAT_SKIN)
                self.px(mx, my + 1, (110, 22, 30), MAT_SKIN)
            self.px(nx - 2, my, (252, 248, 238), MAT_SKIN)
            self.px(nx + 2, my, (252, 248, 238), MAT_SKIN)
        else:
            self.px(nx - 2, my, skin[0], MAT_SKIN)
            self.px(nx - 1, my, skin[0], MAT_SKIN)
            self.px(nx, my, skin[0], MAT_SKIN)
            self.px(nx + 1, my, skin[0], MAT_SKIN)
            self.px(nx, my + 1, skin[1], MAT_SKIN)

        # CRISP HEROIC PIXEL EYES (clean brow/lash/iris/sclera/catchlight, depth locked to face!)
        eye_mat = MAT_EYE_GLOW if eye_emissive else MAT_SKIN
        ey = int(round(cy - 1.0 * s))
        iris_dark = tuple(max(12, int(c * 0.55)) for c in eye_color)
        sclera = (242, 246, 252)

        for side in (-1, 1):
            # In 3/4 view, shift both eyes subtly toward facing direction
            ex = int(round(cx + facing * 1.4 * s + side * (3.6 if side * facing > 0 else 4.0) * s))
            # Upper curved dark lash (3-4px wide)
            self.px(ex - side, ey - 1, lash, MAT_SKIN)
            self.px(ex, ey - 1, lash, MAT_SKIN)
            self.px(ex + side, ey - 1, lash, MAT_SKIN)
            if female or expr in ("fierce", "cold"):
                self.px(ex + side * 2, ey - 2 if expr == "fierce" else ey - 1, lash, MAT_SKIN)

            # Row ey: crisp sclera outer + iris center + bright 1px white catchlight inner-top!
            self.px(ex + side, ey, sclera, MAT_SKIN)
            self.px(ex, ey, iris_dark, eye_mat)
            self.px(ex - side, ey, (255, 255, 252), eye_mat)
            # Row ey+1: luminous iris core (NO blue smudge under outer corner!)
            self.px(ex + side, ey + 1, skin[2], MAT_SKIN)  # clean lower lid
            self.px(ex, ey + 1, eye_color, eye_mat)
            self.px(ex - side, ey + 1, eye_color, eye_mat)

            # Distinct, expressive eyebrows cleanly separated above upper lash!
            brow_col = RAMPS[hair_ramp][1] if hair_ramp == "white_robe" else lash
            if expr in ("fierce", "wrathful"):
                self.px(ex - side, ey - 3, brow_col, MAT_SKIN)
                self.px(ex, ey - 4, brow_col, MAT_SKIN)
                self.px(ex + side, ey - 4, brow_col, MAT_SKIN)
                self.px(ex + side * 2, ey - 5 if expr == "wrathful" else ey - 4, brow_col, MAT_SKIN)
            elif expr == "cold":
                self.px(ex - side, ey - 3, brow_col, MAT_SKIN)
                self.px(ex, ey - 3, brow_col, MAT_SKIN)
                self.px(ex + side, ey - 4, brow_col, MAT_SKIN)
            elif expr == "mischievous":
                dy_b = -4 if side > 0 else -3
                self.px(ex - side, ey + dy_b, brow_col, MAT_SKIN)
                self.px(ex, ey + dy_b - 1, brow_col, MAT_SKIN)
                self.px(ex + side, ey + dy_b, brow_col, MAT_SKIN)
            else:  # serene
                self.px(ex - side, ey - 4, brow_col, MAT_SKIN)
                self.px(ex, ey - 4, brow_col, MAT_SKIN)
                self.px(ex + side, ey - 3, brow_col, MAT_SKIN)

        # Gleaming vertical crimson-gold Third Eye (天眼) on forehead!
        if third_eye:
            ty = int(round(cy - 5.2 * s))
            self.px(nx, ty - 2, (165, 16, 28), MAT_GOLD)
            self.px(nx, ty + 2, (165, 16, 28), MAT_GOLD)
            self.px(nx - 1, ty - 1, (225, 42, 42), MAT_EYE_GLOW)
            self.px(nx + 1, ty - 1, (225, 42, 42), MAT_EYE_GLOW)
            self.px(nx - 1, ty, (245, 185, 58), MAT_GOLD)
            self.px(nx + 1, ty, (245, 185, 58), MAT_GOLD)
            self.px(nx - 1, ty + 1, (215, 38, 42), MAT_EYE_GLOW)
            self.px(nx + 1, ty + 1, (215, 38, 42), MAT_EYE_GLOW)
            self.px(nx, ty - 1, (255, 62, 44), MAT_EYE_GLOW)
            self.px(nx, ty, (255, 248, 175), MAT_EYE_GLOW)
            self.px(nx, ty + 1, (255, 72, 48), MAT_EYE_GLOW)

        # Sculpted front hair bangs parting cleanly above brows (or wild spiky mane!)
        hair_hi = RAMPS[hair_ramp][3]
        if bang_style == "wild_spiky":
            self.fill_shaded_polygon(
                [
                    (cx - l_w - 3.0 * s, cy - 10.0 * s),
                    (cx - l_w + 1.0 * s, cy - 16.5 * s),
                    (cx - 4.0 * s, cy - 12.5 * s),
                    (cx, cy - 18.0 * s),
                    (cx + 4.5 * s, cy - 12.5 * s),
                    (cx + r_w - 0.5 * s, cy - 16.0 * s),
                    (cx + r_w + 3.0 * s, cy - 9.5 * s),
                    (cx + r_w + 1.2 * s, cy - 5.5 * s),
                    (cx + 5.0 * s, cy - 8.2 * s),
                    (nx, cy - 5.8 * s),
                    (cx - 5.0 * s, cy - 8.2 * s),
                    (cx - l_w - 1.2 * s, cy - 5.5 * s),
                ],
                hair_ramp,
                mat=MAT_CLOTH,
                outline=True,
                dither=0.18,
            )
        else:
            bang_mid_y = cy - (9.2 if third_eye else 7.0) * s
            self.fill_shaded_polygon(
                [
                    (cx - l_w - 1.5 * s, cy - 11.2 * s),
                    (cx + r_w + 1.5 * s, cy - 11.2 * s),
                    (cx + r_w + 1.5 * s, cy - 6.0 * s),
                    (cx + 4.5 * s, cy - 7.8 * s),
                    (nx, bang_mid_y),
                    (cx - 4.5 * s, cy - 7.8 * s),
                    (cx - l_w - 1.5 * s, cy - 6.0 * s),
                ],
                hair_ramp,
                mat=MAT_CLOTH,
                outline=False,
                dither=0.18,
            )
            for hx_off in range(-5, 6):
                if abs(hx_off) > 1:
                    self.px(int(round(cx + hx_off * s)), int(round(cy - 9.2 * s)), hair_hi, MAT_CLOTH)

        # Tapered curved side hair strands hugging temples
        self.fill_shaded_polygon(
            [
                (cx - l_w - 2.0 * s, cy - 7.0 * s),
                (cx - l_w + 0.6 * s, cy - 5.5 * s),
                (cx - l_w + 0.4 * s, cy + 3.0 * s),
                (cx - l_w - 1.2 * s, cy + 8.5 * s),
                (cx - l_w - 2.6 * s, cy + 3.0 * s),
            ],
            hair_ramp,
            mat=MAT_CLOTH,
            outline=True,
            dither=0.18,
        )
        self.fill_shaded_polygon(
            [
                (cx + r_w - 0.6 * s, cy - 5.5 * s),
                (cx + r_w + 2.0 * s, cy - 7.0 * s),
                (cx + r_w + 2.6 * s, cy + 3.0 * s),
                (cx + r_w + 1.2 * s, cy + 8.5 * s),
                (cx + r_w - 0.4 * s, cy + 3.0 * s),
            ],
            hair_ramp,
            mat=MAT_CLOTH,
            outline=True,
            dither=0.18,
        )

        # Flowing sculpted beard (distinct styles: 'sage', 'marshal', 'wild')
        if beard_ramp:
            if beard_style == "wild":
                bpts = [
                    (cx - 7.5 * s, cy + 5.0 * s),
                    (cx + 7.5 * s, cy + 5.0 * s),
                    (cx + 9.2 * s, cy + 14.0 * s),
                    (cx + 5.5 * s, cy + 23.0 * s),
                    (nx, cy + 27.5 * s),
                    (cx - 5.5 * s, cy + 23.0 * s),
                    (cx - 9.2 * s, cy + 14.0 * s),
                ]
            elif beard_style == "marshal":
                bpts = [
                    (cx - 6.8 * s, cy + 5.2 * s),
                    (cx + 6.8 * s, cy + 5.2 * s),
                    (cx + 7.8 * s, cy + 15.0 * s),
                    (cx + 4.5 * s, cy + 24.0 * s),
                    (nx, cy + 29.0 * s),
                    (cx - 4.5 * s, cy + 24.0 * s),
                    (cx - 7.8 * s, cy + 15.0 * s),
                ]
            else:  # 'sage' — long graceful immortal beard
                bpts = [
                    (cx - 5.5 * s, cy + 6.0 * s),
                    (cx + 5.5 * s, cy + 6.0 * s),
                    (cx + 6.6 * s, cy + 16.0 * s),
                    (cx + 3.8 * s, cy + 27.0 * s),
                    (nx, cy + 33.5 * s),
                    (cx - 3.8 * s, cy + 27.0 * s),
                    (cx - 6.6 * s, cy + 16.0 * s),
                ]
            self.fill_shaded_polygon(bpts, beard_ramp, mat=MAT_CLOTH, outline=True, folds=0.22, dither=0.22)
            # Keep mouth/lips clean above beard with sweeping mustache!
            self.draw_bezier_ribbon(
                (nx - 1, my - 1),
                (nx - 5 * s, my - 2 * s),
                (nx - 8 * s, my + 1 * s),
                (nx - 10 * s, my + 5 * s),
                1.6 * s,
                0.8 * s,
                beard_ramp,
                mat=MAT_CLOTH,
                steps=10,
                outline=False,
                dither=0.15,
            )
            self.draw_bezier_ribbon(
                (nx + 1, my - 1),
                (nx + 5 * s, my - 2 * s),
                (nx + 8 * s, my + 1 * s),
                (nx + 10 * s, my + 5 * s),
                1.6 * s,
                0.8 * s,
                beard_ramp,
                mat=MAT_CLOTH,
                steps=10,
                outline=False,
                dither=0.15,
            )

        if crown_style:
            self.draw_crown(
                cx,
                int(round(cy - 8.5 * s)),
                int(round(19 * s)),
                int(round(11 * s)),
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
            self.fill_shaded_polygon(pts, ramp_name, mat=mat, outline=True, bias=0.12, metallic=True, dither=0.2)
            # Ornate horizontal Daoist jade/gold hairpin (道簪)
            self.draw_capsule(cx - hw - 6, cy - h * 0.55, cx + hw + 6, cy - h * 0.55, 1.2, 1.2, "pale_gold", mat=MAT_GOLD, metallic=True)
            self.fill_shaded_ellipse(cx - hw - 6, cy - h * 0.55, 1.8, 1.8, "jade", mat=MAT_JADE, outline=False)
            self.fill_shaded_ellipse(cx + hw + 6, cy - h * 0.55, 1.8, 1.8, "jade", mat=MAT_JADE, outline=False)
        elif style == "phoenix":
            # Swept winged battle crown (凤翅紫金冠)
            pts = [
                (cx - hw - 1, cy + 2),
                (cx - hw - 5, cy - h),
                (cx - 5, cy - h + 2),
                (cx, cy - h - 5),
                (cx + 5, cy - h + 2),
                (cx + hw + 5, cy - h),
                (cx + hw + 1, cy + 2),
            ]
            self.fill_shaded_polygon(pts, ramp_name, mat=mat, outline=True, bias=0.14, metallic=True, dither=0.2)
        elif style == "tiara":
            # Multi-spire Goddess Phoenix Tiara with delicate wings
            pts = [
                (cx - hw - 3, cy + 2),
                (cx - hw - 1, cy - h + 3),
                (cx - 5, cy - h - 1),
                (cx, cy - h - 7),
                (cx + 5, cy - h - 1),
                (cx + hw + 1, cy - h + 3),
                (cx + hw + 3, cy + 2),
            ]
            self.fill_shaded_polygon(pts, ramp_name, mat=mat, outline=True, bias=0.16, metallic=True, dither=0.2)
        else:
            # Three-Pointed Celestial Helmet (三山飞凤冠)
            pts = [
                (cx - hw - 2, cy + 2),
                (cx - hw - 2, cy - h + 2),
                (cx - 5, cy - h - 1),
                (cx, cy - h - 6),
                (cx + 5, cy - h - 1),
                (cx + hw + 2, cy - h + 2),
                (cx + hw + 2, cy + 2),
            ]
            self.fill_shaded_polygon(pts, ramp_name, mat=mat, outline=True, bias=0.10, metallic=True, dither=0.2)
        # Crown forehead band with engraved filigree & central glowing gem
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
        """Sculpted flared Chinese dragon-mouth shoulder armor (吞兽披膊肩甲)."""
        pauldron = [
            (sx - side * 5 * scale, sy - 2 * scale),
            (sx + side * 7 * scale, sy - 4 * scale),
            (sx + side * 12 * scale, sy + 5 * scale),
            (sx + side * 6 * scale, sy + 13 * scale),
            (sx - side * 4 * scale, sy + 9 * scale),
        ]
        self.fill_shaded_polygon(pauldron, armor_ramp, mat=mat_armor, outline=True, bias=0.10, lamellar=True, metallic=True, dither=0.22)
        # Sculpted upper gold rim & cloud crest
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
        """
        Commanding 3/4 Bust-to-Thigh Heroic Upper Body with dynamic shoulder tilt (tilt_y)!
        Left shoulder at (cx - shoulder_w, top_y - tilt_y), right at (cx + shoulder_w, top_y + tilt_y).
        Bleeds cinematically to the bottom of the 96x112 frame (full-art collectible framing!).
        """
        wx = cx + lean_x * 0.5
        bx = cx + lean_x * 1.1
        waist_y = top_y + torso_h
        ls_y = top_y - tilt_y
        rs_y = top_y + tilt_y

        # Flowing hip/thigh battle robe bleeding dynamically to bottom of portrait!
        hip_pts = [
            (wx - waist_w - 3, waist_y - 3),
            (wx + waist_w + 3, waist_y - 3),
            (bx + waist_w + 20, 114),
            (bx - waist_w - 18, 114),
        ]
        self.fill_shaded_polygon(hip_pts, robe_ramp, mat=MAT_CLOTH, outline=True, folds=0.20, dither=0.30)

        # Broad athletic V-tapered upper torso with genuine 3/4 diagonal shoulder tilt!
        torso_pts = [
            (cx - shoulder_w, ls_y + 2),
            (cx - 7, top_y - 3),
            (cx + 7, top_y - 3),
            (cx + shoulder_w, rs_y + 2),
            (wx + waist_w, waist_y),
            (wx - waist_w, waist_y),
        ]

        if style == "daoist":
            self.fill_shaded_polygon(torso_pts, robe_ramp, mat=MAT_CLOTH, outline=True, folds=0.18, dither=0.28)
            # Imperial high layered Daoist collar + wide gold embroidered lapels (交领右衽)
            self.fill_shaded_polygon(
                [(cx - 9, top_y - 4), (cx + 9, top_y - 4), (cx + 11, top_y + 5), (cx - 11, top_y + 5)],
                trim_ramp,
                mat=MAT_GOLD,
                outline=True,
                metallic=True,
                dither=0.2,
            )
            self.draw_bezier_ribbon(
                (cx - 9, top_y),
                (cx - 2, top_y + 11),
                (wx + 3, top_y + 20),
                (wx + 7, waist_y + 2),
                2.5,
                2.2,
                trim_ramp,
                mat=MAT_GOLD,
                steps=12,
                metallic=True,
            )
            self.draw_bezier_ribbon(
                (cx + 9, top_y),
                (cx + 4, top_y + 9),
                (wx, top_y + 16),
                (wx - 3, top_y + 21),
                2.2,
                1.8,
                trim_ramp,
                mat=MAT_GOLD,
                steps=12,
                metallic=True,
            )
            # Cloud scroll embroidery on Daoist chest
            self.draw_cloud_scroll(cx - 10, top_y + 15, 0.9, trim_ramp, MAT_GOLD, flip_x=1)
            self.draw_cloud_scroll(cx + 10, top_y + 15, 0.9, trim_ramp, MAT_GOLD, flip_x=-1)
            # Sweeping asymmetrical wide Daoist sleeves
            self.fill_shaded_polygon(
                [(cx - shoulder_w + 2, ls_y + 2), (cx - shoulder_w - 15, ls_y + 18), (cx - shoulder_w - 7, ls_y + 36), (wx - waist_w, top_y + 18)],
                robe_ramp,
                mat=MAT_CLOTH,
                outline=True,
                folds=0.20,
            )
            self.fill_shaded_polygon(
                [(cx + shoulder_w - 2, rs_y + 2), (cx + shoulder_w + 15, rs_y + 18), (cx + shoulder_w + 7, rs_y + 36), (wx + waist_w, top_y + 18)],
                robe_ramp,
                mat=MAT_CLOTH,
                outline=True,
                folds=0.20,
            )
        elif style == "lotus":
            # Nezha-style sculpted Crimson-Gold Lotus Petal Cuirass & 3-Petal Mantle!
            self.fill_shaded_polygon(torso_pts, armor_ramp, mat=mat_armor, outline=True, bias=0.06, metallic=True, dither=0.22)
            # Clean 3 sculpted gold-rimmed lotus petals framing shoulders (NOT crowded clutter!)
            for px_o, py_o, w_p, h_p in ((-13, 2, 8, 10), (0, 5, 9, 11), (13, 2, 8, 10)):
                px, py = cx + px_o, top_y + py_o
                self.fill_shaded_polygon(
                    [(px - w_p, py - 5), (px + w_p, py - 5), (px + w_p * 0.65, py + h_p * 0.4), (px, py + h_p), (px - w_p * 0.65, py + h_p * 0.4)],
                    "crimson",
                    mat=MAT_CLOTH,
                    outline=True,
                    dither=0.2,
                )
                self.draw_capsule(px - w_p * 0.7, py + h_p * 0.35, px, py + h_p, 1.0, 0.9, "gold", mat=MAT_GOLD, outline=False)
                self.draw_capsule(px + w_p * 0.7, py + h_p * 0.35, px, py + h_p, 1.0, 0.9, "gold", mat=MAT_GOLD, outline=False)
            self.fill_shaded_ellipse(cx + lean_x * 0.2, top_y + torso_h * 0.50, 6.2, 6.0, trim_ramp, mat=MAT_GOLD, outline=True, metallic=True)
            self.fill_shaded_ellipse(cx + lean_x * 0.2, top_y + torso_h * 0.50, 3.2, 3.0, "jade", mat=MAT_JADE, outline=False, light_bias=0.22)
        else:
            # Imperial Chinese Lamellar Scale Cuirass (鱼鳞明光铠)
            self.fill_shaded_polygon(torso_pts, armor_ramp, mat=mat_armor, outline=True, bias=0.05, lamellar=True, metallic=True, dither=0.24)
            # High armored collar gorget (护颈领)
            self.fill_shaded_polygon(
                [(cx - 9, top_y - 4), (cx + 9, top_y - 4), (cx + 12, top_y + 5), (cx - 12, top_y + 5)],
                trim_ramp,
                mat=MAT_GOLD,
                outline=True,
                bias=0.10,
                metallic=True,
                dither=0.2,
            )
            # Sculpted central Breastplate Mirror (明光护心镜)
            mx = cx + lean_x * 0.2
            my = top_y + torso_h * 0.44
            if emblem == "ingot":
                # Unmistakable upturned Golden Yuanbao Ingot (金元宝) Wealth Emblem!
                self.fill_shaded_ellipse(mx, my - 2, 5.2, 4.0, "gold", mat=MAT_GOLD, outline=True, metallic=True, light_bias=0.18)
                self.fill_shaded_polygon(
                    [(mx - 10, my - 3), (mx - 5, my), (mx + 5, my), (mx + 10, my - 3), (mx + 7, my + 5), (mx - 7, my + 5)],
                    "gold",
                    mat=MAT_GOLD,
                    outline=True,
                    metallic=True,
                )
            else:
                self.fill_shaded_ellipse(mx, my, 6.8, 6.5, trim_ramp, mat=MAT_GOLD, outline=True, light_bias=0.14, metallic=True)
                if emblem == "taiji":
                    self.draw_taiji_medallion(mx, my, 4.4, "pale_gold", "obsidian", trim_ramp, MAT_GOLD, MAT_JADE, MAT_GOLD, MAT_EYE_GLOW)
                else:
                    self.fill_shaded_ellipse(mx, my, 3.6, 3.4, emblem, mat=MAT_JADE if emblem == "jade" else MAT_CRYSTAL, outline=False, light_bias=0.22)
            # Flared Sculpted Dragon-Mouth Pauldrons following shoulder tilt!
            self.draw_dragon_pauldron(cx - shoulder_w + 1, ls_y + 1, -1, armor_ramp, trim_ramp, mat_armor, scale=1.08)
            self.draw_dragon_pauldron(cx + shoulder_w - 1, rs_y + 1, 1, armor_ramp, trim_ramp, mat_armor, scale=1.08)

        # Heavy gilded waist belt (玉带) + varied bespoke hip/apron styling (ZERO copy-paste stamps!)
        self.draw_capsule(wx - waist_w - 3, waist_y, wx + waist_w + 3, waist_y, 2.8, 2.8, trim_ramp, mat=MAT_GOLD, metallic=True)
        self.fill_shaded_ellipse(wx, waist_y, 4.2, 3.2, "jade", mat=MAT_JADE, outline=True, light_bias=0.2)
        if apron_style == "imperial":
            apron = [
                (wx - 6, waist_y + 3),
                (wx + 6, waist_y + 3),
                (bx + 8, min(114, waist_y + 30)),
                (bx - 8, min(114, waist_y + 30)),
            ]
            self.fill_shaded_polygon(apron, trim_ramp, mat=MAT_GOLD, outline=True, folds=0.14, metallic=True)
            self.draw_capsule(wx, waist_y + 6, bx, min(113, waist_y + 26), 1.1, 1.1, armor_ramp, mat=MAT_GOLD, outline=False)
        elif apron_style == "split_tassets":
            # Layered split armor thigh tassets (分片腿甲)
            for side in (-1, 1):
                tasset = [
                    (wx + side * 2, waist_y + 3),
                    (wx + side * 14, waist_y + 3),
                    (bx + side * 18, min(114, waist_y + 30)),
                    (bx + side * 3, min(114, waist_y + 30)),
                ]
                self.fill_shaded_polygon(tasset, armor_ramp, mat=mat_armor, outline=True, lamellar=True, metallic=True)
                self.draw_capsule(wx + side * 14, waist_y + 4, bx + side * 18, min(113, waist_y + 29), 1.2, 1.2, trim_ramp, mat=MAT_GOLD)
        elif apron_style == "brocade":
            # Flowing Daoist silk sash ribbons cascading asymmetrically
            self.draw_bezier_ribbon((wx - 2, waist_y + 2), (wx - 8, waist_y + 12), (bx - 12, waist_y + 22), (bx - 10, 114), 3.4, 2.6, trim_ramp, mat=MAT_GOLD, folds=0.12)
            self.draw_bezier_ribbon((wx + 2, waist_y + 2), (wx + 6, waist_y + 12), (bx + 10, waist_y + 22), (bx + 13, 114), 3.0, 2.2, trim_ramp, mat=MAT_GOLD, folds=0.12)
        elif apron_style == "sash":
            # Dramatic diagonal hip war-sash
            self.draw_bezier_ribbon((wx - waist_w, waist_y + 2), (wx - 4, waist_y + 8), (wx + 8, waist_y + 6), (wx + waist_w + 4, waist_y + 18), 4.0, 3.2, trim_ramp, mat=MAT_CLOTH, folds=0.16)
        # "none": leaves lower skirt/tiger-pelt/serpent-tail clean!

    # Alias for backward compatibility
    draw_hero_body = draw_hero_bust

    def draw_jagged_crack(
        self,
        pts: Sequence[tuple[float, float]],
        width: float,
        ramp_name: str,
        glow_col: tuple[int, int, int] | None = None,
    ) -> None:
        """Organic zigzag jagged magma/chaos fissure (NOT a straight neon stick!)."""
        for i in range(len(pts) - 1):
            x0, y0 = pts[i]
            x1, y1 = pts[i + 1]
            t = i / max(1, len(pts) - 1)
            r = max(0.7, width * (1.0 - t * 0.45))
            if glow_col:
                self.draw_radial_glow((x0 + x1) * 0.5, (y0 + y1) * 0.5, r * 6.5, glow_col, 0.25, mat=None, rings=3)
            self.draw_capsule(x0, y0, x1, y1, r, max(0.6, r * 0.85), ramp_name, outline=False, dither=0.18)

    def draw_chain_curve(
        self,
        p0: tuple[float, float],
        p1: tuple[float, float],
        p2: tuple[float, float],
        p3: tuple[float, float],
        links: int = 12,
        ramp_name: str = "obsidian",
    ) -> None:
        """Authentic interlocking oval pixel iron seal-chains."""
        for i in range(links + 1):
            t = i / max(1, links)
            u = 1.0 - t
            x = (u**3) * p0[0] + 3 * (u**2) * t * p1[0] + 3 * u * (t**2) * p2[0] + (t**3) * p3[0]
            y = (u**3) * p0[1] + 3 * (u**2) * t * p1[1] + 3 * u * (t**2) * p2[1] + (t**3) * p3[1]
            rx = 3.8 if i % 2 == 0 else 2.2
            ry = 2.4 if i % 2 == 0 else 4.0
            self.fill_shaded_ellipse(x, y, rx, ry, ramp_name, outline=True, metallic=True, dither=0.15)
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
        """Layered Chinese scrolling auspicious cloud cluster (祥云团) — NOT pancake ovals!"""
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
                dither=0.42,
                light_bias=0.05 if oy < 2 else -0.08,
            )
        # Delicate curled golden scroll tail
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
        """
        Painterly colored elemental rim lighting hugging the foreground silhouette!
        Applied strictly to RGB (never corrupting skin/cloth R=0, G=0, B=0 material masks!).
        """
        fg = self.fg
        if not np.any(fg):
            return
        # 1px inner edge of foreground silhouette
        padded = np.pad(fg, 1, mode="constant", constant_values=False)
        interior = padded[1:-1, 1:-1] & padded[:-2, 1:-1] & padded[2:, 1:-1] & padded[1:-1, :-2] & padded[1:-1, 2:]
        inner_edge = fg & ~interior
        if not np.any(inner_edge):
            return

        # Compute outward silhouette normal via smoothed finite differences of ~fg
        f = fg.astype(np.float32)
        fp = np.pad(f, 1, mode="constant", constant_values=0.0)
        # Outward normal points from fg (1) toward bg (0)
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
            self.rgb[m, :3] = np.clip(cur * (1.0 - ww * 0.55) + rc * (ww * 0.85), 0, 255).astype(np.uint8)

        if dual:
            rc2 = np.array(rim_color_b if rim_color_b is not None else rim_color, dtype=np.float32)
            dot2 = nx * (-lx) + ny * ly
            w2 = np.where(inner_edge & (dot2 > 0.18), np.clip(dot2 * (strength * 0.9), 0.0, 0.85), 0.0)
            if np.any(w2 > 0.02):
                m2 = w2 > 0.02
                cur2 = self.rgb[m2, :3].astype(np.float32)
                ww2 = w2[m2, None]
                self.rgb[m2, :3] = np.clip(cur2 * (1.0 - ww2 * 0.55) + rc2 * (ww2 * 0.85), 0, 255).astype(np.uint8)

    def apply_silhouette_outline(self, ink: tuple[int, int, int] = (14, 10, 24)) -> None:
        fg = self.fg
        border = np.zeros_like(fg)
        border[1:, :] |= fg[:-1, :]
        border[:-1, :] |= fg[1:, :]
        border[:, 1:] |= fg[:, :-1]
        border[:, :-1] |= fg[:, 1:]
        border &= ~fg
        self.rgb[border] = (ink[0], ink[1], ink[2], 255)
        self.mat[border, 3] = np.maximum(self.mat[border, 3], 140)

    def to_images(self) -> tuple[Image.Image, Image.Image]:
        return Image.fromarray(self.rgb, "RGBA"), Image.fromarray(self.mat, "RGBA")
