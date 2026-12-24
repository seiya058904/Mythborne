"""Hand-pixelled silhouettes with explicit contact points for combat animation.

Imported by build_props.py. Work in native sprite coordinates, with no
supersampling or post-process. Silhouette ink is shared with the card art.
"""
from __future__ import annotations

import math

import numpy as np
from PIL import Image, ImageDraw

from pixel_lib import PixelCanvas, hex_rgb


# Cool, almost purple shadows under the hot edge of the bronze.
INK, VIOLET, SLATE, STEEL, ICE, SNOW = (
    "#211528", "#322031", "#433555", "#755e7f", "#c5c9e5", "#f3fbff")
BRONZE, COPPER, OCHRE, SUN, GOLD, FLARE = (
    "#542035", "#974024", "#d97a26", "#f9b936", "#ffe684", "#fffad9")
WINE, LACQUER, RED, SCARLET, CORAL = (
    "#54172e", "#8d172b", "#c52225", "#f04c2f", "#ff9261")
PINE, JADE, WATER, PEARL = "#154752", "#13978b", "#71efca", "#d6ffdf"


class Sprite:
    """Small shapes drawn edge to edge; all coordinates include end pixels."""

    def __init__(self, width: int, height: int):
        self.image = Image.new("RGBA", (width, height))
        self.brush = ImageDraw.Draw(self.image)

    def dot(self, color: str, *xy: int) -> None:
        self.brush.point(xy, fill=color)

    def line(self, color: str, *xy: int, width: int = 1) -> None:
        self.brush.line(xy, fill=color, width=width)

    def shape(self, color: str, *xy: int, border: str | None = None) -> None:
        self.brush.polygon(xy, fill=color, outline=border)

    def oval(self, color: str, *xy: int, border: str | None = None) -> None:
        self.brush.ellipse(xy, fill=color, outline=border)

    def glint(self, x: int, y: int, col: str = GOLD) -> None:
        self.line(col, x - 2, y, x + 2, y)
        self.line(col, x, y - 2, x, y + 2)
        self.dot(SNOW, x, y)

    def finish(self, ink: str = INK) -> Image.Image:
        c = PixelCanvas(*self.image.size)
        c.rgb[:] = np.asarray(self.image)
        c.fg[:] = c.rgb[:, :, 3] > 170
        c.apply_silhouette_outline(ink=hex_rgb(ink), transparent_mode=True)
        return c.to_images()[0]


def jingu_bang() -> Image.Image:
    """如意金箍棒. Longitudinal lacquer reflections, separate gold collars.

    The outer rims (x=1 and 94) share y=16. The wide wind-up exaggerates
    thickness on screen, so reserve a long, thin red middle between the caps.
    """
    s = Sprite(96, 32)
    for y, c in enumerate((WINE, SCARLET, CORAL, RED, RED, LACQUER, LACQUER,
                           WINE, BRONZE, SCARLET, WINE), 11):
        s.line(c, 13, y, 82, y)
    s.line(GOLD, 33, 13, 41, 13)
    s.line("#ff7660", 45, 13, 54, 13)
    s.line(GOLD, 59, 12, 68, 12)
    # The centre inscription is incised into the lacquer, not printed on top.
    for x in range(38, 59, 5):
        s.line(BRONZE, x - 1, 17, x, 15, x + 1, 17, x, 19, x - 1, 17)
        s.line(OCHRE, x - 1, 16, x, 14, x + 1, 16, x, 18, x - 1, 16)
        s.dot(GOLD, x, 14)
    for end, side in ((0, 1), (95, -1)):
        def X(t: int) -> int:
            return end + side * t

        # The cylinder has a raised upper highlight and a thin bounced rim.
        for y, c in enumerate((BRONZE, OCHRE, SUN, GOLD, FLARE, SUN, OCHRE, COPPER,
                               OCHRE, COPPER, BRONZE, COPPER, SUN, OCHRE, BRONZE), 9):
            s.line(c, X(4), y, X(23), y)
        # Paired hooked cloud scrolls chase the cap from either direction.
        path = [(6, 18), (9, 18), (9, 14), (13, 14), (13, 17), (11, 17),
                (11, 16), (14, 16), (14, 13), (18, 13), (18, 17), (16, 17), (16, 15)]
        for dy, col in ((1, BRONZE), (0, GOLD)):
            s.line(col, *[a for x, y in path for a in (X(x), y + dy)])
        for start, r in ((1, 7), (5, 7), (20, 8), (24, 6), (28, 5)):
            for dx, c in enumerate((BRONZE, SUN, OCHRE, COPPER)):
                x = X(start + dx)
                top = 16 - r + (dx in (0, 3))
                s.line(c, x, top, x, 32 - top)
                s.line((COPPER, FLARE, GOLD, OCHRE)[dx], x, top + 2, x, top + 4)
                s.dot(SUN if dx == 1 else COPPER, x, 14 + r)
        s.line(FLARE, X(2), 11, X(2), 17)
        s.dot(SUN, X(2), 21)
        s.dot(GOLD, X(32), 14, X(34), 14)
        s.glint(X(21), 10)
    return s.finish("#2a0b1b")


def _pheasant_feather(s: Sprite, left: bool) -> None:
    """Long opera crown plume. The black 'eyes' taper as it trails off."""
    if left:
        spine = [(41, 29), (30, 13), (3, 7), (2, 35)]
    else:
        spine = [(50, 28), (47, -2), (15, -5), (6, 15)]
    samples = []
    for i in range(41):
        t = i / 40
        weights = ((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3)
        samples.append(tuple(round(sum(p[k] * w for p, w in zip(spine, weights))) for k in (0, 1)))
    for i, (x, y) in enumerate(samples):
        r = round(3.1 * math.sin(math.pi * i / 45))
        s.oval(WINE, x - r, y - r, x + r, y + r)
    for i, (x, y) in enumerate(samples):
        r = round(2.6 * math.sin(math.pi * i / 42))
        s.oval(SCARLET if i % 8 > 4 else OCHRE, x - r, y - r, x + r, y + r)
    for i in (9, 14, 19, 24, 29, 34):
        x, y = samples[i]
        s.line(COPPER, x+1, y-1, x-1, y+1, x-1, y+2)
        s.line(SUN, x, y-2, x-2, y+1)
    for i in (11, 21, 31):
        x, y = samples[i]
        s.oval(BRONZE, x - 2, y - 1, x + 1, y + 2)
        s.dot(JADE, x-1, y+1)
        s.dot(WATER, x, y)
    s.brush.line([(x, y - 2) for x, y in samples[:-6]], GOLD)
    s.brush.line(samples[0:8], FLARE)


def _sage_mask(s: Sprite) -> None:
    # Windswept mane, rounded ear and pointed golden cheek tufts.
    s.shape(BRONZE, 51, 29, 45, 26, 29, 29, 34, 33, 23, 34, 30, 38, 18, 40,
            30, 44, 22, 48, 32, 49, 29, 55, 39, 51, 48, 58, 57, 51, 58, 38)
    s.shape(COPPER, 29, 34, 39, 33, 33, 32, 44, 30, 55, 39, 53, 52, 44, 52,
            36, 48, 32, 51, 34, 46, 26, 47, 33, 43, 23, 40, 34, 40)
    s.line(SUN, 20, 40, 32, 39, 26, 35, 35, 34)
    s.line(OCHRE, 30, 44, 34, 43, 30, 41)
    s.oval(OCHRE, 30, 39, 38, 47, border=BRONZE)
    s.line(GOLD, 31, 42, 32, 40, 35, 40)
    s.line(BRONZE, 33, 43, 35, 42, 36, 44, 35, 45)
    s.shape(OCHRE, 37, 34, 54, 31, 58, 36, 57, 43, 59, 48, 55, 51, 54, 54,
            47, 56, 45, 53, 39, 52, 41, 50, 35, 48, 39, 47, 36, 44)
    s.line(SUN, 36, 45, 39, 47, 37, 48, 43, 50, 41, 52, 47, 53)
    # Asymmetric peach-heart opera mask. The eye whites sit under dark brows.
    s.shape(LACQUER, 38, 37, 44, 35, 50, 38, 54, 35, 57, 36, 57, 43, 59, 47,
            55, 51, 53, 54, 47, 54, 43, 50, 41, 44, 38, 42)
    s.shape(CORAL, 39, 37, 44, 36, 50, 39, 55, 36, 57, 37, 56, 42, 55, 44,
            58, 47, 54, 52, 47, 53, 45, 49, 44, 45, 39, 42)
    s.shape("#ffbf70", 45, 46, 50, 44, 54, 44, 57, 47, 55, 50, 53, 52,
            49, 52, 49, 50, 46, 49)
    s.line(LACQUER, 39, 40, 44, 42, 48, 44, 46, 45, 43, 44)
    s.line(INK, 37, 37, 41, 39, 45, 39, 50, 42, 49, 43, 48, 42)
    s.line(INK, 52, 42, 55, 39, 58, 37)
    s.line(INK, 40, 40, 46, 40, 49, 42)
    s.line(GOLD, 41, 41, 47, 43)
    s.line(FLARE, 43, 41, 47, 42)
    s.line(FLARE, 53, 42, 56, 40)
    s.dot(INK, 46, 42, 55, 41)
    s.line(SUN, 48, 41, 50, 40, 53, 38)
    s.line(BRONZE, 51, 43, 53, 45, 51, 46, 49, 45)
    s.dot(FLARE, 52, 44, 56, 46)
    s.shape(INK, 46, 47, 50, 48, 56, 47, 54, 52, 49, 52)
    s.line(FLARE, 48, 48, 50, 49, 54, 48)
    s.dot(FLARE, 48, 49, 54, 49)
    s.line(SCARLET, 50, 51, 53, 51)
    s.line(FLARE, 49, 53, 53, 53)
    # Phoenix wings, flame finial and the rolled ends of the golden circlet.
    _pheasant_feather(s, True)
    _pheasant_feather(s, False)
    s.shape(COPPER, 39, 33, 27, 24, 34, 25, 32, 20, 41, 25, 43, 19, 46, 22,
            49, 14, 53, 23, 59, 18, 58, 25, 63, 21, 55, 33, border=BRONZE)
    s.shape(SUN, 46, 31, 45, 23, 48, 26, 49, 17, 52, 24, 51, 30)
    s.line(GOLD, 34, 22, 42, 27, 42, 30, 30, 25, 38, 31)
    s.line(GOLD, 54, 25, 58, 22, 55, 29, 61, 24)
    s.oval(SUN, 44, 24, 54, 33, border=BRONZE)
    s.oval(RED, 47, 25, 51, 31, border=LACQUER)
    s.dot(FLARE, 49, 26, 48, 27)
    s.line(BRONZE, 33, 36, 40, 33, 51, 34, 58, 31, width=5)
    s.line(SUN, 33, 36, 39, 33, 50, 34, 58, 31, width=3)
    s.line(GOLD, 33, 35, 39, 32, 50, 33, 58, 30)
    s.line(FLARE, 36, 34, 40, 32, 43, 32)
    s.line(COPPER, 47, 34, 49, 36, 50, 34, 53, 36, 54, 33)
    s.dot(GOLD, 49, 35, 53, 35)
    s.glint(39, 32)


def _fingers(s: Sprite) -> None:
    for i in range(4):
        x, y = 63 + i * 3, (46, 44, 44, 45)[i]
        s.shape("#df7c41", x, y+2, x+2, y, x+2, y+6, x, y+5)
        s.line(BRONZE, x, y + 4, x, y, x + 2, y - 1)
        s.line(GOLD, x + 1, y, x + 2, y)
        s.line(CORAL, x + 1, y + 1, x + 2, y + 4)
    s.shape(CORAL, 62, 52, 64, 48, 70, 49, 70, 51, 66, 51, 65, 54, border=BRONZE)
    s.dot(GOLD, 64, 49, 65, 49)


def wukong_grip() -> Image.Image:
    """Foreground fingers rendered over the staff, aligned with the avatar."""
    s = Sprite(96, 112)
    _fingers(s)
    return s.finish("#2a0b1b")


def wukong_avatar() -> Image.Image:
    """齐天大圣. Forward fist at (69, 50); the staff is an independent actor."""
    s = Sprite(96, 112)
    # Gold cloak swept back into four torn, tapering ends. Crimson lining.
    s.shape(COPPER, 47, 54, 30, 56, 15, 52, 3, 43, 4, 50, 12, 61, 2, 56,
            4, 65, 17, 76, 9, 77, 1, 73, 9, 85, 25, 88, 10, 98, 38, 94, 53, 67)
    s.shape(SUN, 43, 57, 24, 57, 13, 53, 3, 43, 5, 53, 27, 68, 13, 67, 2, 56,
            5, 65, 16, 72, 25, 72, 17, 77, 1, 73, 10, 80, 29, 83, 18, 89, 35, 86)
    s.shape(RED, 41, 63, 28, 65, 12, 60, 24, 72, 35, 74, 7, 80, 16, 86,
            24, 86, 18, 94, 35, 88, 50, 67)
    s.line(GOLD, 4, 45, 15, 56, 34, 60)
    s.line(FLARE, 3, 59, 11, 68, 20, 70)
    s.line(GOLD, 4, 77, 11, 81, 22, 82)
    s.line(SCARLET, 17, 64, 34, 72, 29, 72)
    # Back elbow and raised, foreshortened bronze gauntlet.
    s.shape(WINE, 51, 57, 58, 54, 69, 62, 70, 53, 80, 52, 79, 69, 74, 74,
            66, 76, 54, 69, border=INK)
    s.shape(COPPER, 62, 63, 65, 55, 75, 53, 81, 57, 83, 67, 75, 73, 68, 71,
            border=BRONZE)
    s.shape(SUN, 68, 60, 77, 56, 80, 63, 77, 68, 71, 70, border=BRONZE)
    s.line(GOLD, 77, 57, 80, 65, 77, 67)
    s.line(COPPER, 68, 62, 72, 61, 76, 66, 77, 63)
    s.line(BRONZE, 63, 56, 69, 59, 80, 54, width=3)
    s.line(GOLD, 64, 55, 69, 58, 80, 53)
    s.shape("#df7c41", 63, 55, 61, 50, 64, 44, 73, 43, 77, 47, 76, 53,
            71, 57, border=BRONZE)
    _fingers(s)
    # Lamellar armour with a jade mirror, diagonal across the twisting trunk.
    s.shape(BRONZE, 29, 57, 44, 52, 58, 55, 68, 66, 63, 79, 56, 89, 26, 84, 35, 74)
    s.shape(OCHRE, 35, 61, 57, 58, 65, 65, 56, 84, 28, 82, 37, 74)
    for row in range(4):
        for i in range(5):
            x, y = 38 + i * 5 - row * 2, 65 + row * 4 - i
            s.shape(SUN, x, y, x+4, y-1, x+4, y+2, x+2, y+4, x, y+3, border=COPPER)
            s.line(GOLD, x+1, y+1, x+3, y)
    s.line(GOLD, 39, 59, 64, 74, width=5)
    s.line(RED, 39, 59, 64, 74, width=3)
    for r, c in ((8, BRONZE), (7, SUN), (5, OCHRE), (4, PINE), (3, JADE)):
        s.oval(c, 55-r, 68-r, 55+r, 68+r)
    s.line(GOLD, 49, 66, 53, 62, 57, 62)
    s.line(WATER, 54, 66, 57, 66, 58, 68)
    s.dot(PEARL, 55, 66)
    # Tiger kilt, belt and long free sash.
    s.shape(OCHRE, 30, 78, 57, 83, 62, 99, 46, 105, 14, 97)
    for x in (24, 32, 40, 49):
        s.shape(SLATE, x, 89, x+4, 94, x+5, 98, x+8, 99, x+10, 103, x+5, 100, x, 95)
    s.shape(WINE, 29, 77, 57, 82, 60, 89, 24, 85, border=INK)
    s.line(RED, 29, 80, 55, 84, width=2)
    s.line(GOLD, 26, 84, 57, 88)
    s.oval(SUN, 43, 80, 54, 90, border=BRONZE)
    s.oval(COPPER, 45, 82, 52, 88)
    s.line(GOLD, 45, 85, 49, 83, 51, 86, 48, 88)
    s.shape(RED, 56, 83, 70, 80, 81, 72, 93, 74, 85, 76, 78, 84,
            68, 88, 58, 87, border=LACQUER)
    s.line(CORAL, 62, 83, 72, 81, 82, 74, 87, 74)
    # Swept-back arm with scalloped pauldrons and a carved beast mask.
    s.shape(WINE, 31, 61, 36, 73, 19, 85, 8, 83, 9, 74, border=INK)
    s.shape(CORAL, 4, 74, 10, 72, 17, 78, 11, 82, 4, 81, 2, 79, border=BRONZE)
    s.line(SUN, 4, 75, 8, 74, 11, 75)
    s.line(BRONZE, 3, 77, 9, 77, 10, 78, 6, 79)
    s.line(COPPER, 4, 80, 9, 81)
    s.shape(OCHRE, 11, 71, 24, 65, 28, 74, 18, 82, 12, 80, border=BRONZE)
    for x, y in ((13, 71), (16, 69), (20, 67)):
        s.line(BRONZE, x, y, x+5, y+10, width=2)
        s.line(GOLD, x, y, x+4, y+7)
    s.shape(SUN, 17, 56, 26, 59, 32, 54, 40, 56, 45, 65, 42, 71, 29, 75,
            19, 72, 26, 68, 19, 68, 22, 63, border=BRONZE)
    s.shape(COPPER, 22, 60, 28, 62, 34, 56, 41, 64, 38, 70, 32, 68, 24, 69, 28, 65)
    s.line(FLARE, 18, 57, 25, 60, 32, 55, 39, 57)
    s.line(SUN, 25, 62, 29, 65, 35, 64, 40, 59)
    s.line(BRONZE, 28, 62, 32, 63, 37, 60)
    s.line(WATER, 30, 63, 31, 64, 34, 64, 36, 62)
    s.line(GOLD, 38, 64, 34, 67, 36, 69, 42, 67)
    s.line(OCHRE, 40, 69, 34, 72, 27, 72)
    s.line(GOLD, 22, 72, 29, 74, 34, 73)
    s.line(SUN, 41, 67, 42, 64, 40, 62)
    s.glint(26, 60)
    # Scarf loops behind the cheek and then sweeps out past the cloak.
    s.shape(RED, 55, 53, 55, 60, 45, 62, 31, 55, 12, 46, 2, 47, 11, 41,
            28, 44, 43, 53, border=LACQUER)
    s.line(CORAL, 7, 44, 14, 42, 27, 46)
    s.line(WINE, 18, 48, 37, 55, 42, 58, 51, 59)
    s.line(SCARLET, 35, 54, 46, 57, 54, 56)
    _sage_mask(s)
    # Swirling cloud bank underneath the bust. Hollow negative space lets
    # the illuminated particles from the battle pass through the silhouette.
    for x, y, r in ((24, 95, 8), (53, 98, 9), (37, 99, 9), (67, 93, 7), (13, 100, 5)):
        s.oval(COPPER, x-r, y-r, x+r, y+r)
        s.oval(SUN, x-r, y-r, x+r, y+r-3)
        s.oval(GOLD, x-r+1, y-r, x+r-2, y+2)
        arc = [(x + round(math.cos(a*.24)*(r-a*.24)), y + round(math.sin(a*.24)*(r-a*.24)*.75))
               for a in range(round(r*3.8))]
        s.brush.line(arc, OCHRE)
        s.line(FLARE, x-r+2, y-3, x-2, y-r+1, x+2, y-r+1)
    s.line(GOLD, 10, 102, 20, 102, 32, 105, 55, 104, 66, 101, 79, 99, width=2)
    s.line(SUN, 45, 109, 62, 106, 73, 105)
    s.glint(76, 91)
    return s.finish("#280f25")


def pangu_banner() -> Image.Image:
    """盘古幡. Twin streamers, black-and-gold brocade and a split sky."""
    s = Sprite(72, 112)
    s.line(BRONZE, 36, 11, 36, 107, width=5)
    s.line(SUN, 35, 11, 35, 107, width=2)
    s.line(COPPER, 37, 83, 37, 109)
    for y in (86, 93, 96, 106):
        s.line(BRONZE, 33, y, 39, y, width=3)
        s.line(GOLD, 33, y-1, 38, y-1)
    s.shape(GOLD, 33, 106, 36, 110, 39, 106)
    for side in (-1, 1):
        def X(n: int) -> int:
            return 36 + side*n

        # Split swallowtail streamers, unequal in length in the wind.
        h = 5 * side
        s.shape(RED, X(22), 22, X(31), 20, X(27), 42, X(33), 60+h, X(31), 78+h,
                X(28), 71+h, X(23), 88+h, X(26), 61+h, X(21), 46, border=WINE)
        s.line(CORAL, X(28), 23, X(26), 42, X(31), 60+h, X(30), 69+h)
        s.line(SUN, X(25), 69+h, X(29), 57+h)
        s.line(GOLD, X(31), 59+h, X(30), 63+h)
        s.line(GOLD, X(29), 26, X(27), 35)
        s.line(BRONZE, X(5), 21, X(27), 21, X(33), 16, width=4)
        s.line(SUN, X(3), 20, X(27), 20, X(33), 15, width=2)
        s.line(FLARE, X(18), 19, X(28), 19, X(33), 14)
        s.oval(OCHRE, min(X(25), X(31)), 17, max(X(25), X(31)), 23, border=BRONZE)
        s.dot(GOLD, X(28), 18, X(29), 18)
    s.shape("#1a1a36", 16, 22, 56, 22, 52, 43, 57, 65, 55, 75, 47, 73, 42, 86,
            34, 78, 22, 89, 24, 76, 12, 80, 18, 64, 13, 46, border=OCHRE)
    s.shape("#392655", 23, 25, 40, 24, 30, 42, 31, 55, 37, 69, 24, 84, 28, 72, 21, 68)
    s.shape("#574176", 28, 26, 36, 25, 28, 43, 29, 58, 26, 62, 24, 49)
    s.shape("#35294f", 50, 24, 46, 40, 54, 66, 53, 73, 49, 69, 43, 72, 40, 51)
    s.line(SUN, 18, 23, 15, 45, 20, 64, 15, 78, 27, 73, 24, 86, 34, 76,
           42, 83, 46, 71, 54, 74, 55, 67, 50, 44, 54, 23)
    # Golden rivets hold the brocade to the shaft.
    for x in range(17, 57, 6):
        s.line(COPPER, x, 19, x, 29, width=3)
        s.line(GOLD, x, 19, x, 22)
        s.line(SUN, x, 26, x, 28)
    # The dark and bright halves spiral towards the tear.
    s.oval("#a55537", 18, 33, 50, 65)
    s.oval("#21182e", 19, 34, 49, 64)
    s.brush.arc((18, 33, 50, 65), 184, 312, fill=GOLD)
    s.brush.arc((18, 33, 50, 65), 32, 108, fill=SUN)
    s.shape(SUN, 34, 36, 40, 38, 44, 43, 46, 49, 43, 55, 39, 59, 41, 53, 38, 50,
            30, 49, 26, 45, 28, 39)
    s.oval(GOLD, 28, 38, 39, 48)
    s.oval("#2d2047", 32, 40, 36, 44)
    s.oval(FLARE, 33, 54, 36, 57)
    s.line("#b87ffd", 25, 29, 25, 34, 31, 37, 31, 45, 42, 51, 39, 56, 47, 62, 49, 69, width=3)
    s.line(SNOW, 24, 28, 25, 34, 31, 37, 31, 45, 42, 51, 39, 56, 47, 62, 49, 69)
    s.line(ICE, 31, 45, 25, 50, 24, 55)
    s.line(GOLD, 42, 51, 45, 45, 51, 42)
    s.glint(41, 51)
    s.line(SUN, 25, 68, 32, 67, 35, 69, 40, 67, 43, 69)
    s.line(GOLD, 31, 71, 36, 72, 38, 71)
    # Lotus spear at top of the dragon-headed crossbar.
    s.shape(SUN, 36, 1, 42, 12, 41, 17, 50, 12, 47, 19, 38, 22,
            31, 22, 25, 18, 22, 12, 32, 17, 30, 12, border=BRONZE)
    s.shape(FLARE, 36, 2, 36, 16, 32, 12)
    s.line(COPPER, 32, 13, 36, 18, 41, 13)
    s.oval(OCHRE, 30, 15, 42, 26, border=BRONZE)
    s.oval("#8d68fc", 32, 17, 40, 24, border="#3c2758")
    s.line(SNOW, 34, 19, 36, 18)
    s.glint(36, 4)
    return s.finish()


def _haft(s: Sprite, x1: int, x2: int, colors: tuple[str, str, str]) -> None:
    """Lacquered horizontal handle. All longarms have their axis at y=24."""
    shadow, mid, light = colors
    for y, c in enumerate((shadow, light, mid, mid, shadow, INK), 21):
        s.line(c, x1, y, x2, y)
    for x in (x1, x1+4, x2-9, x2-4):
        s.line(COPPER, x, 21, x, 27, width=3)
        s.line(SUN, x, 21, x, 25)
        s.dot(GOLD, x, 22)
    for x in range(x1+8, x2-14, 5):
        s.line(shadow, x, 22, x+2, 25)
        s.dot(light, x+1, 23)


def bajie_rake() -> Image.Image:
    """九齿钉耙. All nine inward-hooked silver teeth are separated at 1×."""
    s = Sprite(96, 48)
    _haft(s, 3, 69, (PINE, JADE, WATER))
    # Forked bronze cheek and the curved iron shoulder behind the teeth.
    s.shape(SLATE, 61, 24, 68, 19, 72, 5, 78, 3, 77, 24, 79, 45, 72, 43,
            68, 29, border=INK)
    s.line(STEEL, 64, 23, 70, 20, 74, 4, width=2)
    s.line(SUN, 63, 23, 69, 18, 71, 11)
    s.line(OCHRE, 64, 27, 68, 29, 72, 41, 77, 43)
    for index in range(9):
        d = abs(index - 4)
        y = 4 + 5 * index
        x = 93 - d
        spine = 75 + d // 2
        s.shape(STEEL, spine-1, y-1, spine+3, y-2, x-3, y-2, x, y, x-5, y+1,
                spine+2, y+1, spine+1, y+2, spine, y+2)
        s.line(ICE, spine+1, y-1, x-4, y-2, x, y)
        s.line(SNOW, spine+4, y-1, x-5, y-1)
        s.line(SLATE, spine+1, y+1, x-5, y+1)
        s.dot(WATER, x-1, y, spine, y-1)
        s.dot(INK, spine+3, y)
    s.line("#688ea8", 74, 9, 72, 24, 74, 39)
    s.oval(SUN, 60, 17, 73, 30, border=BRONZE)
    s.oval(PINE, 62, 19, 71, 28, border=OCHRE)
    s.line(WATER, 64, 23, 66, 21, 69, 24, 66, 26, 64, 24)
    s.glint(66, 22, WATER)
    s.glint(86, 12, ICE)
    return s.finish()


def vajra() -> Image.Image:
    """降魔杵. Two lotus flowers support five-pronged thunderbolt points."""
    s = Sprite(96, 48)
    _haft(s, 35, 60, (SLATE, STEEL, ICE))
    for side in (-1, 1):
        def X(n: int) -> int:
            return 48 + n * side

        s.shape(OCHRE, X(11), 22, X(28), 18, X(45), 24, X(28), 30, X(11), 26, border=BRONZE)
        s.shape(GOLD, X(16), 23, X(28), 20, X(45), 24, X(30), 24)
        s.line(FLARE, X(20), 23, X(30), 21)
        for up in (-1, 1):
            def Y(n: int) -> int:
                return 24 + up*n

            s.shape(SUN, X(14), Y(5), X(21), Y(11), X(19), Y(16), X(29), Y(14),
                    X(36), Y(9), X(42), Y(0), X(35), Y(5), X(29), Y(9),
                    X(22), Y(7), X(20), Y(2), border=COPPER)
            s.line(GOLD, X(20), Y(15), X(27), Y(13), X(34), Y(9), X(40), Y(3))
            s.line(BRONZE, X(20), Y(5), X(23), Y(9), X(29), Y(10))
            s.dot(FLARE, X(30), Y(11))
            s.shape("#5c4e92", X(13), Y(6), X(26), Y(5), X(31), Y(2), X(18), Y(1))
            s.line("#999afa", X(13), Y(4), X(24), Y(4), X(30), Y(2))
            s.shape(RED, X(7), Y(1), X(13), Y(10), X(16), Y(13), X(16), Y(4),
                    X(22), Y(3), X(14), Y(0), border=BRONZE)
            s.line(CORAL, X(9), Y(1), X(15), Y(9))
        s.line(OCHRE, X(11), 17, X(11), 31, width=3)
        s.line(GOLD, X(11), 17, X(11), 23)
    s.oval(SUN, 39, 15, 57, 33, border=BRONZE)
    s.oval("#372b6c", 41, 17, 55, 31, border=COPPER)
    s.shape("#7365e0", 42, 24, 48, 18, 54, 24, 48, 30)
    s.shape(ICE, 44, 22, 48, 18, 48, 24, 46, 26)
    s.glint(46, 21, ICE)
    s.glint(78, 13)
    return s.finish()


def feihu_lance() -> Image.Image:
    """提芦枪. Long water-blue spear with a tiger jaw and streaming tassels."""
    s = Sprite(96, 48)
    _haft(s, 2, 53, (SLATE, STEEL, ICE))
    s.shape(PINE, 49, 21, 39, 8, 25, 6, 31, 9, 14, 14, 32, 13, 40, 16, 46, 22)
    s.shape(JADE, 47, 20, 37, 9, 26, 7, 33, 10, 20, 13, 34, 12, 39, 14)
    s.line(WATER, 40, 11, 33, 9, 30, 10)
    s.shape(PINE, 51, 25, 40, 35, 25, 32, 8, 37, 23, 36, 16, 40, 40, 39, 52, 31)
    s.shape(JADE, 51, 26, 40, 35, 23, 34, 16, 36, 22, 35, 30, 38, 39, 38)
    s.line(WATER, 46, 30, 39, 36, 25, 34)
    s.line(GOLD, 46, 34, 39, 40, 24, 41)
    s.shape(STEEL, 59, 20, 68, 17, 84, 20, 93, 24, 68, 31, 58, 26, border=SLATE)
    s.shape(ICE, 61, 23, 69, 18, 86, 21, 93, 24)
    s.line(SNOW, 61, 23, 89, 23, 93, 24)
    s.line(WATER, 68, 30, 86, 26, 93, 24)
    s.line(PINE, 64, 25, 77, 26, 86, 24)
    s.shape(SUN, 48, 24, 44, 12, 53, 15, 58, 13, 63, 19, 69, 21, 64, 24,
            68, 28, 61, 28, 56, 34, 50, 30, 44, 34, border=BRONZE)
    s.line(COPPER, 48, 16, 54, 21, 60, 21, 68, 23)
    s.line(FLARE, 54, 16, 58, 15, 61, 18)
    s.line(BRONZE, 48, 20, 55, 23, 63, 21, 65, 23)
    s.line(BRONZE, 53, 27, 60, 24, 67, 26)
    s.line(BRONZE, 50, 31, 55, 28, 61, 28)
    s.dot(SNOW, 57, 22, 62, 25)
    s.line(JADE, 47, 23, 50, 26, 52, 26)
    s.glint(73, 19, ICE)
    return s.finish()


def moon_spade() -> Image.Image:
    """降妖宝杖. Crescent, spade and seven prayer beads."""
    s = Sprite(96, 48)
    _haft(s, 24, 68, (VIOLET, "#5f4a91", "#c8abf1"))
    s.shape(STEEL, 4, 14, 16, 16, 25, 21, 25, 27, 16, 32, 4, 34, 2, 24, border=SLATE)
    s.shape(ICE, 4, 15, 16, 18, 24, 23, 4, 23)
    s.line(SNOW, 4, 15, 2, 24, 4, 33)
    s.line(SLATE, 6, 24, 22, 24)
    s.line(SUN, 14, 21, 20, 24, 14, 27)
    # A central piercing spike reaches x=93 on the axis for the contact solver.
    s.shape(STEEL, 74, 1, 84, 6, 89, 15, 89, 33, 84, 42, 74, 46, 80, 38,
            81, 31, 78, 26, 78, 22, 81, 17, 80, 10, border=SLATE)
    s.shape(ICE, 75, 2, 83, 6, 88, 15, 88, 22, 84, 21, 83, 11)
    s.line(SNOW, 75, 2, 84, 7, 89, 16, 89, 32, 84, 41, 75, 46)
    s.line("#baacff", 75, 3, 82, 11, 82, 17, 79, 22)
    s.line("#baacff", 75, 44, 82, 37, 82, 30, 78, 26)
    s.line(GOLD, 64, 25, 70, 35, 81, 35)
    for i in range(7):
        x = 62 + i*3
        y = (28, 32, 35, 36, 36, 35, 33)[i]
        s.oval("#a2573a", x-1, y-1, x+1, y+1, border=BRONZE)
        s.dot(SUN, x, y-1)
    s.shape(OCHRE, 60, 24, 70, 18, 77, 21, 87, 20, 93, 24, 87, 28, 77, 27,
            70, 30, border=BRONZE)
    s.line(GOLD, 68, 21, 77, 23, 87, 22, 93, 24)
    s.oval(SUN, 64, 18, 76, 30, border=BRONZE)
    s.oval("#6956be", 66, 20, 74, 28, border=SLATE)
    s.glint(69, 22, ICE)
    s.glint(85, 10, ICE)
    return s.finish()


def peach() -> Image.Image:
    """蟠桃. Pink skin with a creamy base, green leaves and a cluster of dew."""
    s = Sprite(64, 64)
    s.shape(WINE, 35, 7, 38, 13, 50, 21, 55, 30, 54, 40, 47, 48, 37, 52,
            23, 52, 13, 46, 8, 36, 10, 26, 17, 19, 30, 15)
    s.shape("#cd4667", 35, 9, 39, 15, 49, 22, 54, 31, 51, 42, 42, 48, 25, 51,
            16, 47, 10, 38, 11, 28, 19, 19, 30, 16)
    s.shape("#fc7b91", 37, 16, 49, 23, 52, 30, 50, 39, 44, 46, 26, 50, 15, 44,
            11, 37, 14, 27, 27, 20, 34, 15)
    s.shape("#ffac94", 13, 32, 22, 25, 35, 23, 43, 29, 46, 36, 50, 31, 47, 40,
            43, 45, 29, 48, 17, 43, 13, 39)
    s.shape("#ffdb9d", 15, 35, 24, 29, 36, 29, 41, 36, 43, 42, 36, 47, 24, 48,
            16, 43)
    s.line("#ed607b", 37, 16, 42, 22, 44, 29, 43, 34, width=2)
    s.line("#ffd6b2", 41, 23, 43, 31, 40, 36)
    s.line("#fff0d6", 16, 34, 19, 28, 27, 24, width=2)
    s.dot(FLARE, 22, 30, 23, 29, 26, 26, 32, 19, 29, 21)
    for points, vein in (
        ((34, 53, 24, 40, 13, 39, 2, 34, 8, 48, 19, 54, 31, 55), (5, 37, 15, 46, 30, 52)),
        ((35, 54, 43, 44, 54, 40, 61, 32, 59, 44, 51, 51, 42, 54), (39, 52, 52, 46, 58, 38)),
        ((32, 53, 22, 53, 10, 60, 24, 60, 34, 55), (17, 58, 23, 55, 29, 55)),
    ):
        s.shape(PINE, *points, border=INK)
        s.shape(JADE, *[v+(-1 if i%2 else 0) for i,v in enumerate(points)])
        s.line(WATER, *vein)
    s.line(BRONZE, 34, 52, 35, 56, 40, 59, width=3)
    s.line(SUN, 35, 53, 36, 56, 40, 58)
    s.oval(PEARL, 16, 41, 20, 45, border=PINE)
    s.dot(SNOW, 17, 42)
    s.glint(14, 13, "#ffb1ce")
    s.glint(53, 16)
    return s.finish()


# The blades appear both in Tongtian's hands and suspended above chapter four.
BLADE_INKS = {
    "zhuxian": (WINE,LACQUER,SCARLET,CORAL,"#ffdd9d"),
    "luxian": ("#113045",PINE,JADE,WATER,PEARL),
    "xianxian": ("#29194f","#502888","#9552d7","#e990ff","#ffe6ff"),
    "juexian": ("#253152","#52638d","#82a9dc","#bcecff",SNOW),
}


def immortal_blade(name: str) -> Image.Image:
    """Four ancient jian. All use the same pivot, right-facing tip at (93,16)."""
    dark,shade,edge,bright,lit = BLADE_INKS[name]
    s = Sprite(96,32)
    # Knotted sword cords and a lacquer grip bound in alternating strands.
    s.line(dark,6,16,6,20,2,25,8,24,10,29,14,29,width=2)
    s.line(edge,6,18,3,24,8,23,11,28,14,28)
    s.line(bright,7,18,4,23,7,22)
    s.line(bright,11,29,14,27)
    s.dot(GOLD,11,28)
    s.line(INK,6,16,23,16,width=7)
    s.line(shade,6,16,24,16,width=5)
    s.line(bright,6,15,21,15)
    for x in range(9,22,4):
        s.line(INK,x+1,14,x,18)
        s.line(COPPER,x+2,14,x+1,18)
        s.line(GOLD,x+2,14,x+2,16)
    s.shape(BRONZE,2,16,5,11,10,14,10,18,5,21,border=INK)
    s.line(GOLD,3,16,5,12,9,14)
    s.line(SUN,4,18,6,19,9,18)
    s.oval(edge,4,14,8,18,border=dark)
    s.dot(lit,6,15)
    # Distinct profiles are readable even when movement blurs the jewels.
    if name=="zhuxian":
        upper = [(27,11),(38,8),(41,11),(72,11),(89,14),(93,16)]
        lower = [(89,18),(73,21),(42,21),(38,24),(27,21)]
    elif name=="luxian":
        upper = [(26,10),(38,12),(45,11),(57,13),(68,12),(78,12),(93,16)]
        lower = [(78,20),(68,20),(57,19),(45,21),(38,20),(26,22)]
    elif name=="xianxian":
        upper = [(25,10),(36,9),(42,12),(65,12),(69,10),(78,11),(93,16)]
        lower = [(78,21),(69,22),(65,20),(42,20),(36,23),(25,22)]
    else:
        upper = [(25,12),(38,12),(42,10),(70,10),(83,12),(93,16)]
        lower = [(83,20),(70,22),(42,22),(38,20),(25,20)]
    d = s.brush
    d.polygon(upper+lower,shade)
    d.polygon(upper+[(31,16)],edge)
    d.line(upper,lit,width=2)
    d.line([(x,y+1) for x,y in upper[:-1]],bright)
    d.line([upper[-1]]+lower,bright)
    d.line([(x,y-1) for x,y in lower[1:]],edge)
    d.polygon([(28,16),(37,13),(71,15),(88,16),(71,17),(37,19)],dark)
    d.line((34,16,91,16),lit)
    d.line((39,17,78,17),edge)
    for x in (43,50,57,64):
        s.line(shade,x-1,16,x+1,14,x+3,16,x+1,18,x-1,16)
        s.dot(bright,x,15)
        s.dot(lit,x+1,16)
    s.line(lit,79,19,93,16)
    # A traveling bevel glint breaks the long uninterrupted edge.
    s.line(lit,51,12,56,12)
    s.line(lit,64,13,65,12,68,12)
    if name=="luxian":
        s.line(bright,45,20,53,18)
        s.line(lit,67,13,72,13)
    s.dot(SNOW,92,16)
    # The two guard halves mirror their outlines but use different highlights.
    for side in (-1,1):
        def mirror(*coords: int) -> list[tuple[int,int]]:
            return [(x,16+side*y) for x,y in zip(coords[::2],coords[1::2])]
        light = GOLD if side<0 else SUN
        if name=="zhuxian":
            # Dragon-fang quillon, a pair of curved fangs and raised brows.
            d.polygon(mirror(20,0,22,6,20,10,15,14,24,13,30,9,37,11,
                             34,6,42,5,33,0),COPPER,outline=BRONZE)
            d.polygon(mirror(20,12,24,8,26,3,30,3,27,8),SUN)
            d.line(mirror(16,14,24,12,31,8,36,10),light)
            d.line(mirror(22,13,29,9,33,6,31,4),OCHRE)
            d.line(mirror(25,7,30,5,37,6),GOLD)
            d.line(mirror(28,3,38,4,41,5),FLARE)
            d.polygon(mirror(32,1,38,5,44,4,39,2,44,0),shade)
            d.line(mirror(36,0,41,2,47,2),bright)
        elif name=="luxian":
            # Jade ruyi scrolls turn inwards around a small openwork spiral.
            d.polygon(mirror(21,1,16,6,16,9,20,11,22,14,29,12,34,6,
                             39,7,34,2,26,1),PINE,outline=dark)
            d.line(mirror(22,2,17,6,17,9,20,10,22,13,28,11,32,6,38,6),light)
            d.line(mirror(23,5,19,8,22,10,28,9,29,6,25,5,22,8,26,7),bright,width=2)
            d.line(mirror(25,5,22,7,24,8),lit)
            d.line(mirror(29,5,32,2,35,3,40,6),GOLD)
            d.line(mirror(35,0,42,4,46,3,51,1),lit)
        elif name=="xianxian":
            # Two purple moons held by the tips of a silver crescent.
            d.polygon(mirror(20,1,26,10,35,13,30,7,31,4,40,3,34,1),STEEL,outline=dark)
            d.line(mirror(22,2,27,9,34,12,30,8,31,5),ICE)
            d.line(mirror(29,3,36,4,40,3),lit)
            py = 16+side*9
            d.ellipse((16,py-5,26,py+5),dark,outline=ICE)
            d.ellipse((17,py-4,25,py+4),shade,outline=edge)
            d.arc((18,py-3,24,py+3),60,290,fill=lit,width=2)
            d.point((23,py),bright)
            d.line(mirror(32,1,34,4,39,6,43,2),bright)
        else:
            # Fanned lotus petals, white enamel between the raised gold veins.
            for dx,dy in ((19,13),(28,14),(35,12),(40,7)):
                d.polygon(mirror(22,1,dx-4,dy-4,dx,dy,dx+2,dy-6,30,0),edge,outline=dark)
                d.line(mirror(22,1,dx-4,dy-4,dx,dy,dx+2,dy-5),light)
                d.line(mirror(26,1,dx,dy-2),SNOW)
            d.line(mirror(29,1,38,6,43,3,49,2),lit)
    s.shape(COPPER,19,16,26,9,36,16,26,23,border=BRONZE)
    s.line(GOLD,20,16,26,10,35,16,26,22,20,16)
    s.shape(shade,22,16,26,11,33,16,26,21,border=dark)
    s.shape(edge,23,16,26,13,31,16,26,19)
    s.line(bright,24,16,26,14,29,16)
    s.dot(lit,26,15)
    s.dot(lit,31,16)
    s.glint(22,13,GOLD)
    return s.finish("#120e25")


def _war_flag(silver: bool) -> Image.Image:
    """The two sacred banners fly from a side staff, unlike Pangu's hanging silk."""
    s = Sprite(72,112)
    dark,shade,body,light,rim = (("#2d3265","#5c73ac","#a1cbe5","#d6f7fc",SNOW)
                                  if silver else ("#91321d","#cc5019","#ed9223","#ffcb3d","#fff293"))
    edge,trim = (PINE,JADE) if silver else (WINE,RED)
    # Long streamers turn back on themselves behind the cloth.
    for x,y,tail in ((18,69,11),(10,47,4),(17,9,2)):
        s.shape(edge,x,y,x+15,y+5,x+28,y+4,x+38,y+9,x+49,y+9,
                x+41,y+15,x+33,y+14+tail,x+20,y+11,x,y+10)
        s.line(trim,x+2,y+3,x+17,y+7,x+29,y+6,x+40,y+11,x+46,y+10,width=3)
        s.line(light,x+3,y+2,x+17,y+6,x+29,y+5,x+41,y+10)
        s.line(body,x+24,y+11,x+33,y+12+tail,x+37,y+13)
    # An embroidered border follows the three folds across the fabric.
    d = s.brush
    edge_by_row = {}
    for x in range(18,68):
        f = (x-18)/50
        a = 5.8*f+.4
        curl = round(math.sin(a)*4 - f*4)
        top = 21+curl
        bottom = 76+curl-round(8*f) + (round(3*math.sin(f*11)) if silver else 0)
        shade_id = min(4,max(1,round(2.4+math.sin(a+1.3)*.92+math.cos(a*2.3)*.32)))
        hue = (dark,shade,body,light,rim)[shade_id]
        for y in range(top,bottom+1):
            bend = round(f*math.sin((y-top)*.14)*2)
            tx = x+bend
            c = hue
            if x in (18,19,66,67) or y in (top,bottom):
                c = edge
            elif x in (20,65) or y in (top+1,bottom-1):
                c = GOLD
            elif y in (top+3,bottom-3):
                c = dark
            elif (y==top+5 or y==bottom-5) and x%5<=1:
                c = rim
            prior = edge_by_row.get(y,tx-1)
            if tx>prior+1:
                d.line((prior+1,y,tx-1,y),hue)
            d.point((tx,y),c)
            edge_by_row[y] = tx
        if x%6==2:
            s.line(edge,x,bottom,x+1,bottom+3)
            s.line(trim,x+1,bottom+3,x+1,bottom+6,width=2)
            s.dot(GOLD,x+1,bottom+3)
    # Fine brocade interrupted by specular folds.
    s.line(rim,24,29,25,41,27,54,24,69)
    s.line(body,32,30,32,49,34,68)
    s.line(rim,55,20,58,29,55,40,56,55,58,61)
    s.line(light,59,19,61,30,60,47,61,60)
    if silver:
        # An ascending moon bird with independent crest and trailing feathers.
        s.oval("#6573b6",36,24,60,48,border=edge)
        s.oval("#bbe9eb",39,25,60,46,border="#9ed1df")
        s.line(GOLD,44,26,48,25,53,26)
        s.shape(PINE,27,34,36,42,32,31,42,39,40,30,49,40,
                49,35,55,33,61,35,55,36,55,42,49,49,37,53,31,48)
        s.line(JADE,30,39,39,45,35,36,44,43,43,35,47,42,49,46,width=2)
        s.line(WATER,37,46,42,48,50,45,52,39,51,36,56,35)
        s.line(GOLD,53,35,54,33,51,31,49,32,47,29)
        s.dot(SNOW,54,35)
        s.line(edge,39,51,30,55,27,60,31,63,37,61,49,53,58,53,60,56,57,58,53,57,width=2)
        s.line(trim,40,52,34,56,28,59,31,62,37,60,48,53,53,51,60,54)
        s.line("#5961a6",44,54,38,61,42,64,49,62,52,59,48,58,46,60)
        s.glint(59,29)
    else:
        # The yellow silk bears a nine-petal lotus and a vermilion seed.
        s.oval("#a53722",28,32,60,64,border=dark)
        s.oval("#e66019",30,34,58,62,border=light)
        for i in range(9):
            a = i*math.tau/9-math.pi/2
            def point(r: int,k: int) -> tuple[int,int]:
                return round(44+r*math.cos(a)-k*math.sin(a)),round(48+r*math.sin(a)+k*math.cos(a))
            p = [point(0,0),point(9,-4),point(19 if i%3==0 else 15,0),point(9,4)]
            d.polygon(p,SUN,outline=WINE)
            d.line(p[:3],FLARE)
            d.line([point(4,0),point(12,0)],OCHRE)
        s.oval(RED,38,42,50,54,border=WINE)
        s.oval(SCARLET,40,44,47,50,border=CORAL)
        s.line(FLARE,41,46,43,45,45,45)
        s.glint(40,44)
        s.glint(56,33)
    # Carved pole and a spearhead above three gilt ties.
    s.line(INK,13,14,13,106,width=7)
    s.line(edge,13,14,13,105,width=5)
    s.line(COPPER,13,17,13,106,width=3)
    s.line(GOLD,12,17,12,106)
    s.line(SUN,14,32,14,102)
    for y in (21,44,69,79,84,103):
        x = 21 if y<70 else 17
        s.line(BRONZE,9,y,x,y,width=5)
        s.line(OCHRE,9,y,x,y,width=3)
        s.line(GOLD,10,y-1,x,y-1)
        s.dot(FLARE,11,y-1)
    s.shape(SUN,13,1,20,13,17,18,22,15,21,20,13,23,6,20,4,14,
            9,18,6,13,border=BRONZE)
    s.shape(FLARE,13,2,13,15,8,12)
    s.shape(OCHRE,13,5,18,13,13,17)
    s.oval(edge,9,15,17,23,border=BRONZE)
    s.oval(trim,11,16,16,21)
    s.glint(12,17)
    s.shape(SUN,10,105,13,110,16,105,border=BRONZE)
    s.line(GOLD,11,105,13,108)
    return s.finish()


def apricot_banner() -> Image.Image:
    return _war_flag(False)


def silver_banner() -> Image.Image:
    return _war_flag(True)


def seven_scroll() -> Image.Image:
    """钉头七箭书. Seven haft seals radiate from parchment bound with cinnabar."""
    s = Sprite(96,64)
    d = s.brush
    for i in range(-3,4):
        a = i*.261
        def at(radius: float, w: float) -> tuple[int,int]:
            return round(48+radius*math.sin(a)+w*math.cos(a)),round(48-radius*math.cos(a)+w*math.sin(a))
        d.line([at(13,0),at(41,0)],BRONZE,width=4)
        d.line([at(17,0),at(41,0)],SUN,width=2)
        d.line([at(32,0),at(38,0)],FLARE)
        p = [at(33,-4),at(46,0),at(33,4),at(37,0)]
        d.polygon(p,RED,outline=WINE)
        d.line(p[:3],SUN)
        d.line([at(35,-2),at(45,0),at(38,1)],GOLD)
        d.line([at(30,-2),at(30,2)],SCARLET,width=2)
        d.line([at(29,-2),at(29,2)],GOLD)
    # Uneven vellum and two slightly raised roller ends.
    s.shape(COPPER,14,27,35,26,57,28,81,24,81,55,59,57,39,55,14,57,border=BRONZE)
    s.shape("#db8e48",15,28,31,27,53,29,81,25,81,52,64,55,36,53,15,56)
    s.shape("#f6c977",18,28,35,27,55,29,79,26,79,51,65,54,43,52,16,55)
    s.line(FLARE,19,28,32,27,56,30,78,26)
    for side in (-1,1):
        def x(u: int) -> int:
            return 48+side*u
        s.line(BRONZE,x(35),22,x(35),59,width=8)
        s.line(SUN,x(35),22,x(35),59,width=5)
        s.line(FLARE,x(34),23,x(34),57)
        s.line(OCHRE,x(37),23,x(37),59)
        for y in (24,55):
            s.line(WINE,x(30),y,x(40),y,width=4)
            s.line(RED,x(31),y,x(39),y,width=2)
            s.line(GOLD,x(32),y-1,x(39),y-1)
        for j in range(2):
            u = 22+6*j
            s.line(RED,x(u),31,x(u),49)
            s.line(WINE,x(u-2),32,x(u+2),33,x(u-1),35,x(u+2),37,x(u-2),38)
            s.line(RED,x(u-2),41,x(u+2),41,x(u-2),45,x(u+1),47)
            s.dot(WINE,x(u+2),49)
        s.line(RED,x(33),30,x(43),24,x(45),26,x(42),29,x(37),29,x(44),36,x(47),37)
        s.line(RED,x(37),31,x(42),43,x(40),50,x(43),58,width=2)
        s.line(CORAL,x(40),37,x(43),43,x(41),51,x(43),56)
    s.oval(SCARLET,31,23,65,57,border=WINE)
    s.oval("#221325",33,25,63,55,border=GOLD)
    s.oval("#5d2634",37,29,59,51,border=OCHRE)
    # The three-legged sun crow.
    s.shape(GOLD,35,34,45,37,47,33,51,31,55,34,51,34,52,38,
            60,33,57,40,52,43,50,47,44,47,40,42,border=COPPER)
    s.line(SUN,37,37,43,39,45,42,49,42,52,40,56,39,width=2)
    s.line(FLARE,38,35,45,38,48,34,51,33)
    s.dot(INK,49,34)
    for i in (-1,0,1):
        x = 48+i*3
        s.line(SUN,x,46,x+i,49,x+1+i,50)
    s.glint(37,30)
    s.glint(58,49)
    return s.finish()


def feihu_mount() -> Image.Image:
    """五色神牛. Lowered head, rear legs in extension, near horn at (125,31)."""
    s = Sprite(128,96)
    dark,shadow,fur,lit,frost = ("#121328","#1c213f","#313967","#505593","#8a9cd0")
    blue,azure,cloud = "#184799","#338adb","#99e0ff"
    # Tail and opposite legs recede into the shadow under the saddle.
    s.line(shadow,29,33,19,29,9,32,2,26,2,18,9,11,width=5)
    s.line(lit,25,30,19,28,9,30,3,25,3,18,9,12)
    s.shape(PINE,4,18,3,11,8,6,18,5,23,2,21,8,16,12,10,12,5,17)
    s.line(JADE,5,16,7,11,14,8,20,7,width=3)
    s.line(WATER,5,12,10,7,18,6,21,4)
    s.line(PEARL,9,7,13,6)
    s.shape(shadow,32,43,47,51,40,68,31,72,47,77,46,85,
            40,84,37,81,23,76,22,70,29,63)
    s.line(fur,35,61,31,69,26,72,39,79,width=2)
    s.shape(COPPER,40,76,46,76,52,82,46,85,42,80,border=BRONZE)
    s.line(SUN,41,77,46,78,50,81)
    s.shape(dark,64,54,80,46,83,53,79,68,69,77,66,88,56,89,60,79,
            62,72,70,63,border=shadow)
    s.line(fur,80,63,65,75,62,84,width=3)
    s.shape(OCHRE,59,81,66,84,64,90,54,91,56,86,border=BRONZE)
    s.line(SUN,58,83,64,85,64,89)
    # Broad chest, high shoulder and long flexed back.
    s.shape(shadow,17,39,24,29,34,26,55,25,67,19,82,25,92,37,
            89,53,81,62,71,64,63,62,51,64,40,62,30,67,23,59,18,57,border=dark)
    s.shape(fur,18,39,25,31,33,28,62,27,69,21,81,26,85,34,80,49,76,54,
            68,58,56,59,45,57,42,49,37,48,26,56,18,51)
    s.shape(lit,19,40,25,32,32,30,45,30,36,33,29,39,23,50,19,47)
    s.line(frost,19,38,26,31,33,29,38,30)
    s.line(blue,42,52,48,57,60,57,66,54,width=2)
    # Near hind leg kicks back with its hock stretched.
    s.shape(shadow,36,36,27,42,24,52,10,60,9,65,10,70,3,80,9,85,
            18,72,19,66,29,61,40,55,41,44,border=dark)
    s.shape(fur,35,36,28,41,26,52,12,61,12,66,17,66,32,57,39,51)
    s.line(lit,34,37,28,45,28,50,26,54,14,62,width=3)
    s.line(fur,25,42,27,40,29,38)
    s.line(shadow,32,48,33,45,35,42)
    s.line(shadow,16,64,27,57,30,53)
    s.line(blue,21,58,27,54)
    s.line(frost,32,38,30,41)
    s.line(frost,26,48,23,53,15,58)
    s.line(fur,16,65,14,71,8,80,width=3)
    s.line(lit,13,68,8,76)
    s.shape(SUN,8,71,13,77,13,80,5,74,border=BRONZE)
    s.shape(COPPER,5,75,11,80,7,88,1,84,2,80,border=BRONZE)
    s.line(GOLD,5,76,9,80,6,85)
    s.line(SUN,3,79,2,83,6,86)
    s.line(BRONZE,2,83,4,82,5,81)
    # Leading foreleg reaches ahead of the lowering shoulder.
    s.shape(shadow,66,46,75,39,83,43,84,54,80,61,86,69,95,75,
            99,81,95,87,88,83,73,73,68,71,67,59,64,52,border=dark)
    s.shape(fur,69,47,76,42,80,48,77,58,77,63,90,75,91,80,
            82,74,73,69,70,60)
    s.line(lit,71,54,73,64,77,69,90,78,width=2)
    s.line(frost,76,67,82,73,87,75)
    s.shape(OCHRE,85,77,91,72,94,75,88,81,border=BRONZE)
    s.line(GOLD,86,77,91,73,93,75)
    s.shape(COPPER,89,81,96,77,106,81,103,87,95,88,border=BRONZE)
    s.line(SUN,91,81,96,78,104,81,102,84,width=2)
    s.line(GOLD,93,81,96,79,101,80)
    s.line(BRONZE,102,87,101,83)
    s.line(GOLD,101,85,100,82)
    # Crimson saddle cloth with gilt embroidered hems and a jade buckle.
    s.shape(WINE,31,27,44,23,67,23,64,34,59,51,47,59,32,55,39,47,35,38,
            25,35,border=BRONZE)
    s.shape(RED,36,27,62,25,56,49,48,55,36,53,41,47,37,33,29,34)
    s.shape(SCARLET,43,26,51,25,48,36,50,47,47,52,42,49,44,37)
    s.line(SUN,29,34,39,34,42,47,37,53,48,56,58,49,64,28,width=2)
    s.line(GOLD,33,33,38,33,40,38)
    s.line(COPPER,31,22,46,24,57,22,62,18,67,24,56,29,38,29,29,26,31,22,width=4)
    s.line(SUN,29,24,36,27,51,27,58,25,63,21,width=2)
    s.line(GOLD,30,22,35,24,46,25,56,23,61,19)
    s.line(BRONZE,48,27,48,52,width=5)
    s.line(OCHRE,47,28,47,51,width=2)
    s.oval(OCHRE,40,32,56,48,border=BRONZE)
    s.oval(SUN,41,33,55,47,border=GOLD)
    s.oval(PINE,43,35,53,45,border=BRONZE)
    s.oval(JADE,44,36,51,42)
    s.line(WATER,45,40,47,37,50,37,width=2)
    s.glint(46,37,PEARL)
    s.line(GOLD,29,26,19,24,10,28,7,27)
    s.line(RED,28,24,22,21,16,22,8,25,4,22,width=4)
    s.line(CORAL,23,20,18,20,10,23)
    # Five coloured locks above a shoulder guard of overlapping scales.
    for i,(shade,color,light) in enumerate(((PINE,JADE,WATER),(blue,azure,cloud),
                                           (WINE,SCARLET,CORAL),(COPPER,SUN,GOLD),(STEEL,ICE,SNOW))):
        u,v = 61+i*7,20+i*2
        s.shape(shade,u-3,v+7,u-5,v+1,u-16,v-5,u-18,v-11,u-9,v-7,
                u-3,v-9,u+4,v-5,u+8,v+2,u+7,v+8)
        s.line(color,u-16,v-9,u-10,v-5,u-4,v-6,u+3,v-2,u+6,v+6,width=4)
        s.line(light,u-16,v-10,u-9,v-6,u-2,v-8,u+4,v-4,u+5,v)
        s.dot(light,u+3,v+3)
    s.shape(BRONZE,57,32,65,25,75,24,85,29,90,43,81,55,70,57,62,51,border=dark)
    for row in range(4):
        for j in range(4-row//2):
            u = 60+j*6+(row%2)*3+row
            v = 35+row*5
            s.shape(COPPER,u,v-4,u+6,v-4,u+6,v,u+3,v+4,u,v,border=BRONZE)
            s.line(SUN,u+1,v-2,u+1,v,u+3,v+2,u+5,v)
            s.dot(GOLD,u+2,v)
    s.line(GOLD,58,35,65,27,75,26,81,29,86,37,width=2)
    s.line(SUN,59,39,63,49,71,55,81,52,86,45,width=2)
    s.line(BRONZE,63,32,71,30,78,32,81,39,78,46,71,51,65,45,63,39,63,32,width=2)
    s.line(OCHRE,64,32,71,31,78,33,80,39,77,45,71,50,66,45,64,39,64,32)
    s.shape(SUN,65,34,69,37,72,34,76,37,79,35,76,41,72,47,68,41,border=BRONZE)
    s.line(GOLD,66,35,70,38,72,36,76,38,78,36)
    s.line(BRONZE,68,39,71,41,73,41,76,39)
    s.dot(FLARE,69,39,75,39)
    s.line(RED,71,44,73,44)
    s.dot(GOLD,72,42)
    s.glint(68,27)
    # Far azure horn and a raised ear frame the forehead.
    s.shape(blue,94,36,107,30,114,23,118,10,119,22,115,31,106,39,100,41,border=dark)
    s.line(azure,99,35,112,28,117,20,118,13,width=3)
    s.line(cloud,98,35,110,29,116,21,118,11)
    s.shape(fur,88,37,82,30,72,30,77,37,87,43,border=dark)
    s.line(lit,86,36,79,32,74,31)
    s.line(RED,86,39,80,35)
    # Muzzle, beard, eye and nose ring.
    s.shape(shadow,81,38,90,30,100,33,107,40,113,52,118,57,116,66,
            107,70,98,67,91,64,84,59,81,51,border=dark)
    s.shape(fur,91,32,102,37,105,43,108,49,114,57,114,63,
            103,64,98,59,96,53,86,51,84,44)
    s.shape(lit,101,36,105,41,108,50,115,56,108,55,104,48,97,44)
    s.line(frost,103,38,108,49,113,54)
    s.shape(dark,83,50,88,58,97,58,99,64,92,61,94,68,89,66,85,70,82,62,79,64)
    s.line(fur,85,58,88,64,90,62)
    s.line(lit,84,56,89,61)
    s.shape("#734752",99,57,109,53,117,55,119,62,113,67,103,66,98,62,border=dark)
    s.shape("#a26969",103,58,110,54,116,56,117,60,112,62,102,61)
    s.oval(INK,111,56,116,59)
    s.line("#d2997a",109,56,113,55,116,57)
    s.line(INK,99,61,107,64,116,62)
    s.brush.arc((109,57,121,69),-77,215,fill=SUN,width=2)
    s.line(GOLD,119,60,120,63,118,66,116,67)
    s.line(OCHRE,89,41,95,54,101,58,109,53,width=3)
    s.line(GOLD,93,49,96,54,101,57,107,53)
    s.shape(dark,93,39,104,45,102,50,96,49,91,43)
    s.line(RED,94,44,97,47,102,47,width=2)
    s.line(GOLD,96,45,99,47,102,47)
    s.dot(FLARE,98,46)
    s.line(lit,99,50,103,49,101,52)
    s.line(blue,87,46,91,51,92,54)
    s.line(fur,87,50,89,55,96,59)
    s.line(COPPER,101,40,105,45)
    s.line(GOLD,104,43,106,47)
    s.line(SUN,94,40,98,42,104,45)
    # Large jade horn catches a gold rim. Its actual point drives the impact.
    s.shape(PINE,87,35,94,30,102,36,112,37,121,34,125,31,
            123,37,114,43,104,44,94,42,85,41,border=dark)
    s.shape(JADE,90,35,94,32,104,38,115,39,124,32,121,37,113,41,100,41)
    s.line(WATER,92,33,102,37,114,38,121,35,125,31,width=2)
    s.line(PEARL,95,34,104,37,114,37,122,33,125,31)
    s.line(GOLD,88,35,95,35,97,40,95,43,width=2)
    s.line(SUN,99,36,101,40,100,43)
    s.oval(SUN,82,31,95,45,border=BRONZE)
    s.oval(RED,84,33,93,43,border=BRONZE)
    s.oval(SCARLET,85,34,91,40)
    s.glint(87,35)
    return s.finish()


def jade_ruyi() -> Image.Image:
    """三宝玉如意. A lobed cloud head, pierced white jade stem and silk knots."""
    s = Sprite(80,48)
    frost, jadeite, deep, pear, sea = "#fff9e3","#a3edc1","#256c64","#d3fbce","#6acba3"
    # Hanging knot and tassel at the bent pommel.
    s.line(WINE, 17,28, 11,32, 10,36, 4,43, width=3)
    s.line(SCARLET, 16,28, 12,32, 10,36)
    s.shape(LACQUER, 10,34, 14,37, 11,43, 9,45, 3,44, 2,41)
    s.line(RED, 9,37, 6,43, 3,44, width=2)
    s.line(SCARLET, 10,37, 7,42)
    s.line(CORAL, 11,38, 8,43)
    s.line(SUN, 8,35, 13,37, width=2)
    s.line(GOLD, 8,34, 12,36)
    s.oval(COPPER, 9,30,14,35, border=INK)
    s.oval(RED, 10,31,13,34)
    s.dot(CORAL,11,31)
    # The stem is gently reverse-curved. Carve a pale vein into the dark edge.
    s.shape(PINE, 10,27, 15,21, 22,20, 28,24, 32,26, 39,27, 45,25,
            50,19, 56,25, 48,32, 42,34, 36,34, 23,29, 18,29, 16,32, 12,31)
    s.shape(deep, 11,27, 16,22, 22,21, 28,25, 36,28, 44,27, 48,24,
            53,25, 48,31, 38,33, 29,31, 20,27, 15,30, 12,30)
    s.shape(sea, 14,24, 19,21, 24,22, 32,27, 38,28, 45,26, 49,23,
            52,26, 46,30, 40,32, 31,30, 22,26, 15,26)
    s.line(pear, 14,25, 19,22, 22,22, 32,27, 40,29, 44,27, 48,23, width=2)
    s.line(frost, 16,23, 20,21, 24,23)
    s.line(jadeite, 29,27, 38,31, 42,31)
    s.line(frost, 33,28, 40,28)
    s.line(jadeite, 14,30, 19,27, 23,27)
    for x,y in ((15,26),(31,29),(46,28)):
        s.oval(COPPER, x-4,y-4,x+4,y+4,border=BRONZE)
        s.oval(GOLD, x-3,y-3,x+3,y+2)
        s.oval(deep, x-2,y-2,x+2,y+2)
        s.dot(WATER,x,y)
        s.dot(frost,x-1,y-1)
    # Cloud head. Three dark undercuts preserve the lobes when foreshortened.
    s.shape(OCHRE, 43,17, 46,13, 54,11, 56,6, 62,3, 69,4, 75,9, 77,16, 74,22,
            69,24, 70,29, 67,33, 61,35, 54,32, 49,27, 46,24, border=BRONZE)
    s.line(GOLD, 45,17, 48,13, 54,12, 60,6, 64,4, 70,5, 75,10)
    s.line(SUN, 76,13, 77,19, 74,22)
    s.line(GOLD, 77,16, 77,20)
    s.dot(FLARE,77,20)
    s.line(SUN, 54,31, 61,34, 66,33, 69,29)
    s.shape(deep, 46,17, 49,14, 55,14, 59,8, 64,6, 69,7, 74,12, 74,18, 71,21,
            66,22, 68,27, 66,31, 62,33, 55,30, 50,25)
    s.shape(sea, 48,17, 52,15, 56,16, 59,10, 65,7, 70,9, 73,12, 72,18,
            68,21, 64,21, 66,27, 63,31, 56,29, 50,23)
    s.line(pear, 48,19, 50,16, 55,16, 56,18, 56,20, 53,22, 51,20, width=2)
    s.line(frost, 49,17, 50,16, 54,16)
    s.line(jadeite, 57,15, 60,10, 64,8, 69,9, 72,13, 71,17, 68,19, 65,18, 64,15, width=3)
    s.line(frost, 58,14, 61,10, 65,8, 68,8, 71,11)
    s.line(PINE, 68,15, 66,14, 64,16, 61,16, 60,20, 64,24, 63,28, 58,29)
    s.line(pear, 60,15, 63,12, 67,12, 69,14, 68,16)
    s.line(jadeite, 58,23, 61,25, 60,27, 57,26, 54,24)
    s.glint(66,8,frost)
    s.glint(55,18,pear)
    for x,y in ((62,11),(70,16),(55,25),(62,30)):
        s.dot(frost,x,y)
    return s.finish()


def fire_chariot() -> Image.Image:
    """火云车. A flame chariot with snarling beast-face bosses."""
    s = Sprite(80,64)
    # Tangled tongues are intentionally separated at their tips. The
    # trailing plume and wheel trails are added with the actor's velocity.
    s.shape(LACQUER, 5,12, 14,18, 12,6, 24,17, 24,10, 27,3, 28,9, 35,16, 42,9, 45,19,
            54,14, 57,25, 48,33, 14,35, 3,27, 12,27)
    s.shape(SCARLET, 9,16, 22,23, 16,11, 26,18, 28,5, 34,18, 42,12, 42,21,
            51,17, 55,25, 49,30, 15,33, 7,28, 15,28)
    s.shape(SUN, 14,22, 21,25, 24,21, 28,22, 29,12, 34,22, 39,18, 37,25,
            44,22, 44,26, 52,23, 45,31, 19,30)
    s.shape(FLARE, 24,28, 30,23, 30,18, 35,27, 43,25, 40,30)
    s.line(CORAL, 21,12, 23,14)
    s.line(SCARLET, 38,6, 36,11)
    s.line(SUN, 4,19, 7,22)
    s.line(CORAL, 49,10, 48,13)
    s.line(SCARLET, 16,11, 18,15, 18,20, 22,24)
    s.line(SUN, 18,17, 21,21, 24,22)
    s.shape(SUN, 26,21, 25,13, 27,7, 27,12, 33,18, 34,23)
    s.line(FLARE, 31,23, 28,19, 27,16)
    s.line(SCARLET, 39,16, 41,13, 42,9)
    s.line(SUN, 38,20, 42,16, 42,14)
    # Angled lacquer carriage, riveted rails and the protruding ram.
    s.shape(BRONZE, 6,29, 48,27, 55,19, 62,17, 68,20, 72,25, 64,33, 60,46, 18,47, 12,40)
    s.shape(LACQUER, 8,31, 47,30, 54,25, 61,32, 57,42, 17,42)
    s.line(COPPER, 8,29, 44,28, 49,26, 54,18, width=4)
    s.line(SUN, 7,27, 44,26, 49,24, 54,17)
    s.line(GOLD, 13,28, 42,27)
    s.line(RED, 12,32, 49,31)
    s.line(SCARLET, 14,34, 48,33)
    s.line(INK, 19,37, 51,36, width=3)
    s.line(SUN, 19,37, 49,36)
    for x in range(16,49,6):
        s.dot(GOLD,x,31)
        s.line(COPPER,x,32,x+2,34,x+4,32)
    s.line(BRONZE, 17,41, 65,41, 71,36, width=6)
    s.line(GOLD, 36,40, 63,40, 69,36)
    s.line(SUN, 63,44, 70,39)
    s.shape(OCHRE, 50,29, 49,18, 44,11, 56,16, 58,9, 63,16, 69,17, 71,21,
            77,24, 74,28, 68,29, 69,33, 65,36, 58,37, 53,33)
    s.shape(COPPER, 51,29, 54,20, 61,17, 68,19, 70,22, 76,24, 73,27, 66,28, 63,34, 57,33)
    s.line(GOLD, 45,12, 53,16, 57,21, 58,15)
    s.line(SUN, 58,10, 63,16, 67,17, 71,21, 77,24)
    s.line(GOLD, 55,22, 61,19, 67,19)
    s.line(INK, 58,21, 65,24, 68,21, width=3)
    s.line(SCARLET, 60,21, 64,22, 66,21)
    s.line(FLARE, 63,22, 65,22)
    s.line(INK, 70,24, 72,24)
    s.line(GOLD, 73,24, 76,24)
    s.line(INK, 74,27, 68,28, 63,27, 61,29, width=2)
    s.line(GOLD, 70,28, 68,31, 67,28)
    s.line(GOLD, 61,27, 58,30, 61,32, 63,30)
    s.line(SUN, 52,27, 56,31, 56,34)
    s.line(RED, 55,25, 52,22, 51,18, 46,15)
    s.glint(59,18,GOLD)
    for cx,cy in ((24,49),(53,48)):
        s.shape(RED, cx-12,cy-8, cx-21,cy-11, cx-17,cy-5, cx-21,cy-3, cx-14,cy+2,
                cx-17,cy+8, cx-7,cy+6)
        s.line(SUN, cx-17,cy-6, cx-10,cy-3)
        s.line(SCARLET, cx-20,cy, cx-15,cy+2)
        s.oval(WINE,cx-13,cy-13,cx+13,cy+13,border=INK)
        s.oval(SCARLET,cx-12,cy-12,cx+12,cy+12)
        s.oval(SUN,cx-11,cy-11,cx+11,cy+11)
        s.oval(BRONZE,cx-10,cy-10,cx+10,cy+10)
        for i in range(8):
            a = i*math.pi/4
            x,y = cx+round(10*math.cos(a)),cy+round(10*math.sin(a))
            s.line(COPPER,cx,cy,x,y,width=3)
            s.line(SUN,cx,cy,x,y)
            s.dot(GOLD,x,y)
        s.oval(INK,cx-7,cy-7,cx+7,cy+7)
        s.shape(OCHRE,cx-5,cy, cx-5,cy-3, cx-3,cy-5, cx+3,cy-5,cx+5,cy-3,cx+5,cy+1,
                cx+3,cy+2,cx+2,cy+5,cx-2,cy+5,cx-3,cy+2)
        s.line(GOLD,cx-4,cy-3,cx-2,cy-5,cx+2,cy-5,cx+4,cy-3)
        for side in (-1,1):
            s.line(INK,cx+4*side,cy-2,cx+side,cy,width=2)
            s.dot(CORAL,cx+3*side,cy-1)
            s.line(GOLD,cx+3*side,cy+2,cx+2*side,cy+4)
        s.dot(INK,cx,cy+1)
        s.line(INK,cx-1,cy+3,cx+1,cy+3)
        s.line(FLARE,cx-10,cy-5,cx-7,cy-9,cx-4,cy-10)
        s.glint(cx+7,cy+8,GOLD)
    return s.finish()


def dragon_rope() -> Image.Image:
    """缚龙索. Gold wire over vermilion silk, wound from the inside out."""
    s = Sprite(64,64)
    # The two-ply braid follows arc length, not angle. Both turns therefore
    # keep the same spacing between ridges as the loop grows in radius.
    previous = None
    travel = 0.0
    knots = []
    for i in range(541):
        u = i / 540
        a = math.pi*(-3.15 + 4*u)
        radius = 11+15*u
        x,y = 31+math.cos(a)*radius,30+math.sin(a)*radius*.95
        if previous:
            travel += math.hypot(x-previous[0],y-previous[1])
        previous=(x,y)
        knots.append((x,y,math.cos(a),math.sin(a),travel))
    for x,y,_,_,_ in knots:
        s.oval(INK, round(x)-3,round(y)-3,round(x)+3,round(y)+3)
    weave = (BRONZE, COPPER, OCHRE, SUN, GOLD, SUN, OCHRE, SUN, GOLD, FLARE)
    for x,y,nx,ny,t in knots:
        for step in range(-5,6):
            u = step / 2
            shade = int(t + 0.85*u)%len(weave)
            col = weave[shade]
            if abs(u)>2:
                col = COPPER if shade < 6 else OCHRE
            if .1 < -u*ny < 1.6 and shade>7:
                col = FLARE
            s.dot(col,round(x+nx*u),round(y+ny*u))
    # Loose strand from the inner coil to a carved dragon head at the rim.
    s.line(INK, 19,34, 23,23, 30,19, 38,18, 46,12, width=8)
    s.line(COPPER, 19,34, 23,23, 30,19, 38,18, 46,12, width=6)
    s.line(SUN, 19,34, 23,23, 30,19, 38,18, 46,12, width=4)
    s.dot(INK,23,34)
    s.line(GOLD, 18,32, 22,22, 29,18, 36,17, 44,13, width=2)
    for x,y in ((20,28),(22,23),(27,20),(33,18),(38,17)):
        s.line(COPPER,x-2,y-1,x+1,y+2)
        s.line(FLARE,x,y-1,x+1,y)
    s.shape(BRONZE, 34,11, 41,14, 38,7, 44,9, 42,2, 50,7, 56,9, 58,14,
            62,15, 61,21, 56,22, 57,25, 51,27, 44,23, 38,23, border=INK)
    s.shape(OCHRE, 36,13, 43,15, 40,9, 46,12, 44,4, 50,9, 54,10, 57,15,
            61,16, 60,19, 55,20, 54,24, 48,24, 42,20)
    s.line(GOLD, 40,8, 45,10, 48,13)
    s.line(GOLD, 44,4, 50,9, 54,10, 57,15)
    s.line(SUN, 41,13, 45,15, 39,16, 45,19)
    s.line(INK, 45,12, 51,16, 55,14, width=3)
    s.line(RED, 46,12, 51,15, 54,14)
    s.line(FLARE, 50,14, 52,14)
    s.line(GOLD, 55,16, 61,16)
    s.dot(INK, 58,17)
    s.line(INK, 50,18, 53,20, 59,20)
    s.line(FLARE, 53,19, 55,22, 56,19)
    s.line(SUN, 50,18, 46,19, 47,21, 51,21)
    s.line(COPPER, 43,21, 46,25, 52,26, 56,24)
    s.line(GOLD, 48,23, 53,24, 55,23)
    s.line(SCARLET, 39,20, 34,16, 33,12)
    s.glint(48,10,GOLD)
    # Red silk knot and loose crimson tassel.
    s.line(RED, 9,40, 14,45, 13,50, 6,55, width=5)
    s.shape(LACQUER, 5,50, 12,47, 16,51, 9,59, 2,60, 4,55)
    s.line(SCARLET, 1,57, 7,54, 11,49, width=2)
    s.line(RED, 5,59, 10,56, 14,50, width=2)
    s.line(CORAL, 5,55, 11,50)
    s.line(SCARLET, 16,50, 13,57, 9,61)
    s.line(COPPER, 9,48, 15,52, width=3)
    s.line(SUN, 9,47, 16,51)
    s.oval(INK, 7,38,17,48)
    s.oval(OCHRE, 8,39,16,47)
    s.oval(LACQUER, 9,40,15,46)
    s.oval(RED, 10,41,14,45)
    s.dot(FLARE,11,41)
    s.glint(17,14)
    s.glint(46,46)
    return s.finish()


def _axe_haft(s: Sprite, x: int, y: int, reach: int, ember: bool) -> None:
    """Half-turn leather bindings and stepped gilded collars."""
    shades = (WINE, LACQUER, SCARLET, RED, LACQUER, WINE, BRONZE) if ember else (
        SLATE, ICE, WATER, JADE, PINE, PINE, VIOLET)
    s.line(INK,x,y,x+reach,y-reach,width=11)
    for i,col in enumerate(shades):
        dy = i-3
        s.line(col,x,y+dy,x+reach,y-reach+dy)
    for j in range(8,reach-6,5):
        k,l = x+j,y-j
        s.line(BRONZE,k-3,l-2,k+1,l+3,width=3)
        s.line(COPPER,k-3,l-2,k+1,l+3)
        s.line(OCHRE,k-2,l-3,k,l)
        s.dot(GOLD,k-2,l-3)
    for j in (3,5,reach-8,reach-4):
        k,l = x+j, y-j
        s.line(BRONZE,k-3,l-4,k+4,l+3,width=3)
        s.line(OCHRE,k-3,l-4,k+4,l+3)
        s.line(SUN,k-3,l-4,k,l-1)
        s.line(GOLD,k-2,l-3,k-1,l-2)
    s.oval(INK,x-5,y-5,x+5,y+5)
    s.oval(COPPER,x-4,y-4,x+4,y+4)
    s.oval(SUN,x-4,y-4,x+3,y+3)
    s.oval(WINE if ember else PINE,x-2,y-2,x+2,y+2)
    s.dot(SCARLET if ember else WATER,x,y)
    s.dot(FLARE,x-1,y-1)


def pangu_axe() -> Image.Image:
    """盘古开天斧. Golden edge contact (90,35), grip (12,69)."""
    s = Sprite(96,80)
    dark, night, rain, mirror, day = "#142337","#1e3a50","#28617a","#5fbece","#bdffe5"
    _axe_haft(s,8,73,43,False)
    # A fluted counterweight, forked rear hook and a long dark bronze tongue.
    s.shape(BRONZE, 27,13, 40,17, 47,25, 42,24, 51,31, 44,39, 40,35, 40,42, 34,32,
            35,24, border=INK)
    s.shape(OCHRE, 29,15, 40,20, 46,30, 44,34, 39,23)
    s.shape(SUN, 28,14, 39,18, 44,22, 39,21)
    s.line(GOLD,29,14,37,17)
    s.line(OCHRE,36,25,36,32,40,38)
    s.line(SUN,37,28,38,32)
    s.shape(dark, 43,29, 50,14, 47,5, 59,11, 69,8, 61,3, 74,4, 84,12, 89,23,
            91,34, 90,44, 87,54, 80,64, 70,70, 57,73, 68,64, 59,58, 53,61,
            47,57, 48,48, 39,37, border=INK)
    s.shape(night, 46,33, 54,19, 50,9, 61,16, 71,11, 78,16, 84,29, 83,41,
            78,54, 70,62, 58,56, 55,59, 50,54, 52,44)
    s.shape(rain, 52,10, 61,15, 71,9, 74,15, 67,23, 61,24, 53,32, 47,33, 54,19)
    s.shape(mirror, 51,10, 61,14, 71,9, 66,15, 59,18)
    s.shape(rain, 58,34, 70,24, 78,20, 80,31, 71,30)
    s.shape(rain, 54,38, 72,41, 77,49, 68,46)
    s.shape(SLATE, 56,46, 63,53, 73,57, 69,61, 56,55)
    s.line(mirror,52,11,56,18,52,24)
    s.line(day,54,11,59,13)
    s.line(COPPER,48,6, 59,11, 69,8)
    s.line(SUN,50,8,56,10)
    s.line(OCHRE,50,56, 54,59, 59,56, 66,60)
    s.line(GOLD,51,56,54,58)
    s.line(rain,50,53,54,51,57,53)
    s.line(mirror,51,50,55,47)
    s.line(mirror,58,17,64,20,70,16)
    s.line(mirror,63,29,74,23)
    s.line(day,71,24,76,21)
    s.line(rain,58,43,65,51,70,53)
    # Stylised star paths cut through the obsidian body.
    for pts in ((53,29,59,20,62,23,67,17,73,19,77,13),
                (58,33,67,31,71,35,73,30,81,29),
                (57,38,65,43,68,42,71,49,78,52),
                (53,43,57,50,60,48,62,53,70,57)):
        s.line(dark,*pts,width=3)
        s.line(SUN,*pts)
        for x,y in zip(pts[2::4],pts[3::4]):
            s.dot(FLARE,x,y)
    for x,y in ((67,17),(73,30),(71,49),(60,48)):
        s.glint(x,y,GOLD)
    # A double gold lip with geometric cloud engraving. The bright edge is
    # a continuous arc even at the strike point.
    s.shape(COPPER, 62,3, 74,4, 84,12, 90,24, 91,35, 90,45, 86,56, 78,66,
            69,70, 58,73, 72,61, 79,51, 82,39, 81,28, 76,17)
    s.shape(OCHRE, 63,3, 74,5, 83,12, 88,23, 90,34, 89,45, 85,56, 77,65,
            69,69, 61,72, 75,61, 82,49, 85,39, 83,25, 79,17)
    s.line(GOLD,63,3,73,5,82,12,88,23,90,32,90,38,88,48,84,57,75,66,64,71,width=2)
    s.line(FLARE,64,3,74,5,81,11,86,20)
    s.line(FLARE,89,26,90,32,90,39,89,43)
    s.line(SUN,87,51,82,61,74,67)
    s.line(BRONZE,72,10,78,18,83,28,84,39,80,52,74,60)
    s.line(SUN,70,9,77,18,82,28,83,39,79,52,73,60)
    for x,y in ((78,12),(83,21),(86,31),(86,40),(83,50),(79,58),(70,66)):
        s.line(COPPER,x-1,y-1,x+1,y,x,y+2)
        s.dot(GOLD,x,y)
    s.glint(86,18,FLARE)
    s.glint(84,56,GOLD)
    # Eight-point, jewel-set sun boss.
    for i in range(8):
        a=math.pi*i/4
        x,y=round(52+14*math.cos(a)),round(34+14*math.sin(a))
        s.line(BRONZE,52,34,x,y,width=4)
        s.line(OCHRE,52,33,x,y,width=2)
        s.dot(GOLD,x,y)
    s.oval(INK,41,23,63,45)
    s.oval(COPPER,42,24,62,44)
    s.oval(GOLD,42,24,61,43)
    s.oval(BRONZE,43,25,60,42)
    s.oval(OCHRE,44,26,60,42)
    s.oval(SUN,46,28,58,40)
    s.oval(dark,47,29,57,39)
    s.oval(JADE,48,30,56,38)
    s.oval(WATER,49,31,54,36)
    s.line(FLARE,52,30,52,36)
    s.line(FLARE,50,33,54,33)
    for x,y in ((45,31),(46,38),(56,28),(58,38)):
        s.dot(GOLD,x,y)
    s.glint(46,26,FLARE)
    return s.finish()


def xingtian_axe() -> Image.Image:
    """刑天戚. A flaming, pierced ritual blade. Edge (75,27), grip (10,61)."""
    s = Sprite(80,72)
    ash, iron = "#29172a","#463044"
    s.shape(WINE, 8,60, 14,63, 19,64, 27,61, 24,66, 15,69, 9,67)
    s.line(RED, 11,65, 17,67, 24,64,width=2)
    s.line(SCARLET, 14,65, 20,65)
    s.line(CORAL, 14,65, 16,65)
    _axe_haft(s,10,61,40,True)
    # Rear spur, weathered blade and short flared lower hook.
    s.shape(BRONZE, 45,26, 34,21, 28,12, 37,15, 38,9, 43,13, 49,23)
    s.line(SUN, 28,12, 36,15, 41,20)
    s.line(OCHRE, 38,10, 42,14, 45,22)
    s.line(COPPER, 31,16, 39,22)
    s.shape(ash, 40,27, 44,15, 52,12, 49,4, 58,5, 68,10, 74,17, 76,26, 75,36,
            70,49, 62,55, 49,60, 52,52, 44,52, 46,44, 41,38)
    s.shape(iron, 44,27, 47,17, 55,14, 55,7, 64,12, 69,23, 64,37, 55,46,
            52,51, 48,49, 49,42, 44,38)
    s.shape(BRONZE, 46,19, 58,11, 66,23, 59,44, 50,48, 44,37)
    s.shape(COPPER, 48,20, 56,15, 64,21, 60,36, 51,43, 46,36)
    # Bifurcating hot fissures and serrated, white-hot edge.
    s.shape(LACQUER, 50,4, 58,5, 68,10, 74,17, 76,25, 75,36, 70,49,
            62,55, 49,60, 58,50, 58,47, 63,44, 64,39, 69,32, 66,27, 64,17)
    s.shape(SCARLET, 50,4, 63,8, 73,16, 76,25, 74,37, 69,48, 60,56, 50,59, 63,49,
            67,40, 71,35, 69,29, 71,23, 66,15)
    s.line(SUN, 52,5, 62,8, 72,15, 75,24, 74,34, 70,45, 62,54, 50,59,width=2)
    s.line(FLARE, 54,5, 62,8, 71,14, 75,24, 75,29)
    s.line(GOLD, 73,36, 70,45, 64,53, 53,58)
    s.line(CORAL, 67,21, 69,27, 67,32)
    s.line(RED, 68,17, 62,16, 59,19, 51,19)
    s.line(SUN, 65,16, 61,16, 59,18)
    s.line(SCARLET, 67,41, 61,41, 60,46, 55,48, 52,53)
    s.line(SUN, 65,40, 61,42, 60,46)
    s.line(SUN, 47,18, 52,13, 57,13, 59,11)
    s.line(COPPER, 53,11, 58,10, 61,12)
    s.line(SCARLET, 53,8, 58,9)
    s.line(SCARLET, 47,49, 51,47, 55,49, 58,47)
    s.line(GOLD, 49,47, 52,47)
    s.line(OCHRE, 45,48, 47,44, 46,40)
    s.line(COPPER, 49,47, 54,44)
    # One massive bronze eye in profile. The same brow and stepped cheek
    # are repeated in the frontal shield.
    s.shape(INK, 38,29, 41,22, 47,17, 54,17, 61,22, 64,21, 62,32, 55,42, 48,41,
            42,36)
    s.shape(OCHRE, 39,29, 43,22, 47,18, 54,18, 60,23, 63,22, 60,29, 54,31, 47,27,
            45,31, 47,37, 43,34)
    s.line(GOLD, 40,27, 43,21, 48,18, 53,18, 59,22)
    s.line(BRONZE, 45,26, 48,21, 52,20, 57,23, 54,25, 52,23, 50,24, width=2)
    s.line(SUN, 47,25, 51,26, 56,29, 60,28)
    s.line(GOLD, 48,27, 56,30, 61,27)
    s.line(COPPER, 49,31, 54,34, 60,31)
    s.shape(RED, 47,28, 51,31, 57,32, 52,34, 48,33)
    s.line(SUN, 48,30, 51,33, 54,33)
    s.line(FLARE, 50,31, 52,32)
    s.line(OCHRE, 47,36, 51,38, 56,35, 60,33, 59,36, 55,40, 51,40)
    s.line(GOLD, 48,36, 51,37, 55,35)
    s.line(COPPER, 43,32, 45,37, 49,40)
    s.line(SUN, 42,28, 46,23)
    s.oval(INK, 39,26,48,35)
    s.oval(SUN, 40,27,47,34)
    s.oval(BRONZE, 41,28,46,33)
    s.oval(RED, 42,29,45,32)
    s.dot(GOLD,43,29)
    s.glint(45,21,GOLD)
    s.glint(71,15,FLARE)
    s.glint(68,49,SUN)
    return s.finish()


def xingtian_shield() -> Image.Image:
    """刑天干. Raised flanges, mirrored thunder scrolls and an ember-lit maw."""
    s = Sprite(64,72)
    dark, bronze, ochre, gleam = "#282335","#725045","#bc7c41","#ffe09a"

    def pair(col: str, *xy: int, width: int=1) -> None:
        s.line(col,*xy,width=width)
        s.line(col,*(64-v if i%2==0 else v for i,v in enumerate(xy)),width=width)

    def half(col: str, *xy: int) -> None:
        s.shape(col,*xy)
        s.shape(col,*(64-v if i%2==0 else v for i,v in enumerate(xy)))

    half(BRONZE,32,3, 19,6, 8,5, 10,13, 5,19, 6,39, 9,50, 17,62, 32,69)
    half(ochre,32,4, 20,7, 9,6, 12,13, 7,20, 7,37, 10,49, 17,60, 32,67)
    half(bronze,32,7, 19,10, 13,9, 15,15, 10,21, 9,37, 12,47, 19,59, 32,64)
    half(INK,32,10, 21,12, 10,21, 12,39, 15,49, 21,57, 32,61)
    half(dark,32,11, 21,13, 12,22, 13,37, 17,48, 21,55, 32,60)
    pair(gleam,32,4, 22,6, 17,7, 9,6, 11,10)
    pair(SUN,13,12, 7,20, 7,34)
    pair(GOLD,8,21, 8,25)
    pair(SUN,10,46, 14,54, 20,61, 32,66)
    pair(COPPER,13,46, 21,58, 32,63)
    # Raised curling horns turn inward around the brow.
    half(BRONZE,29,29, 23,24, 15,23, 12,19, 13,14, 19,9, 24,9, 29,13, 32,19)
    half(ochre,30,25, 22,20, 17,21, 14,18, 15,14, 19,11, 24,11, 29,15)
    pair(INK,25,23, 20,22, 17,18, 19,14, 23,14, 25,17, 21,17,width=2)
    pair(SUN,30,22, 27,15, 24,12, 19,12, 15,15, 15,18, 18,21)
    pair(GOLD,19,11, 23,11, 26,13)
    pair(gleam,18,17, 19,15, 22,15)
    half(BRONZE,9,24, 19,25, 27,28, 32,32, 26,36, 20,32, 14,31)
    half(OCHRE,11,25, 20,26, 26,28, 30,32, 26,34, 20,30, 14,29)
    pair(GOLD,10,24, 19,25, 26,28, 29,31)
    pair(SUN,14,28, 19,28, 24,31)
    half(INK,13,31, 21,31, 28,36, 23,41, 16,39)
    half(LACQUER,14,32, 20,32, 27,36, 23,39, 16,38)
    half(SCARLET,15,32, 21,33, 26,36, 23,38, 17,36)
    pair(SUN,16,33, 20,34, 23,36, 21,37)
    pair(FLARE,18,34, 21,35, 22,36)
    pair(BRONZE,13,39, 19,43, 24,43, 28,40, width=3)
    pair(OCHRE,13,38, 19,42, 24,42, 28,39)
    pair(SUN,15,39, 18,41)
    # Central nose cap and serrated jaw.
    half(BRONZE,32,12, 28,18, 30,35, 27,44, 32,48)
    half(ochre,32,13, 29,19, 31,36, 28,43, 32,45)
    pair(GOLD,32,14, 30,19, 31,26)
    pair(INK,32,21, 30,19)
    s.line(SUN,32,24,32,39)
    s.line(gleam,32,27,32,32)
    pair(INK,29,42, 31,43)
    half(INK,32,45, 23,45, 18,43, 20,50, 25,56, 32,57)
    half(LACQUER,32,47, 24,47, 20,45, 22,50, 26,54, 32,55)
    pair(SCARLET,22,48, 26,50, 32,49)
    pair(SUN,23,51, 29,52, 32,51)
    pair(OCHRE,17,43, 22,46, 28,46)
    pair(GOLD,18,43, 22,45, 25,45)
    half(gleam,21,46, 25,47, 24,51)
    half(ochre,28,47, 30,47, 29,50)
    pair(FLARE,21,46, 23,48)
    half(ochre,32,59, 25,58, 21,53, 28,55, 32,54)
    pair(SUN,22,54, 27,56, 32,55)
    pair(bronze,16,47, 18,51, 20,52)
    for x,y in ((11,21),(10,35),(16,53),(25,61)):
        for px in (x,64-x):
            s.oval(BRONZE,px-2,y-2,px+2,y+2,border=INK)
            s.oval(SUN,px-1,y-1,px+1,y+1)
            s.dot(FLARE,px-1,y-1)
    s.shape(INK,32,2, 37,9, 32,16, 27,9)
    s.shape(OCHRE,32,4, 36,9, 32,14, 28,9)
    s.shape(RED,32,6, 34,9, 32,12, 30,9)
    s.dot(FLARE,32,8)
    s.glint(16,12,GOLD)
    s.glint(47,57,SUN)
    return s.finish()
