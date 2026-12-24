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
