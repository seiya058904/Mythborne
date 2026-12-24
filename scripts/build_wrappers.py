"""Six 64×92 native, tearable seals. The colour and material textures always
share the same lattice; the animated tear passes between rows 13 and 16.
"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image

from build_armory import Sprite
from pixel_lib import MAT_CLOTH, MAT_CRYSTAL, MAT_EMISSIVE, MAT_GOLD, MAT_JADE, MAT_WEAPON_GOLD, hex_rgb


INK = "#100f21"
GOLD = ("#351328", "#723421", "#b75c22", "#ef9d38", "#ffe481", "#fff7ce")
BRASS = ("#251522", "#63402f", "#9d6942", "#d59953", "#f4d486", "#fff6cc")
SILVER = ("#1d153a", "#4a3065", "#826299", "#a6a7ce", "#ffdfb0", "#fffdee")
SUN = ("#351522", "#642030", "#b32c24", "#f45d25", "#ffb43f", "#fff69c")
MINT = ("#09222e", "#18454b", "#217365", "#38b490", "#86ecc4", "#e0ffda")
AMETHYST = ("#1c1730", "#3c235b", "#6f34a0", "#9e56d8", "#e69bef", "#fff6ff")
LAKE = ("#101d3a", "#162f66", "#195397", "#388dd2", "#7de9ff", "#ddffff")
LACQUER = ("#210f22", "#431530", "#79152e", "#b61f29", "#ea4431", "#ff9961")
CEDAR = ("#221627", "#42232b", "#76352b", "#b35129", "#da8540", "#f8cc79")
IRIS = ("#171433", "#291845", "#452664", "#66369b", "#894ec6", "#bd88e7")
SHADOW = "#0c0d1a"
FIRE = "#fffcdf"

TIERS = ("bronze", "epic", "primordial")
METALS = (BRASS, SILVER, GOLD)
GEMS = (MINT, AMETHYST, LAKE)


class Cover(Sprite):
    def __init__(self, tier: int):
        super().__init__(64, 92)
        self.tier = tier
        self.trim = METALS[tier]
        self.gem = GEMS[tier]

    def rect(self, color: str, *xy: int) -> None:
        self.brush.rectangle(xy, fill=color)

    def pair(self, color: str, *xy: int, width: int = 1) -> None:
        """Mirror a path about the lock's centreline (x=32)."""
        self.line(color, *xy, width=width)
        self.line(color, *(64-v if i % 2 == 0 else v for i, v in enumerate(xy)), width=width)

    def rivet(self, x: int, y: int) -> None:
        c = self.trim
        self.oval(c[1], x-2, y-1, x+2, y+3, border=INK)
        self.oval(c[3], x-1, y-1, x+1, y+1)
        self.dot(c[5], x, y-1)
        self.dot(c[2], x+1, y)

    def strip(self, x1: int, x2: int, y: int, size: int = 4) -> None:
        c = self.trim
        self.rect(INK, x1-1, y-1, x2+1, y+size)
        self.rect(c[2], x1, y, x2, y+size-1)
        self.line(c[4], x1, y, x2-1, y)
        self.line(c[1], x1+1, y+size-1, x2, y+size-1)
        for x in range(x1+1, x2):
            if 1 <= (x+3) % 19 < 10:
                self.dot(c[3], x, y+1)
            if x % 19 < 5:
                self.dot(c[5], x, y)
            if x % 19 == 1:
                self.dot(c[4], x, y+1)
                self.dot(c[3], x-1, y+2)

    def tear(self) -> None:
        """Braided pull cord with two black cut-in notches."""
        c = self.trim
        self.strip(4, 60, 13, 3)
        self.line(c[2], 5, 13, 59, 13)
        for x in range(5, 58, 4):
            self.line(c[5], x, 14, x+1, 13, x+3, 13)
            self.dot(c[4], x+1, 14)
            self.dot(c[1], x+2, 14)
        for x, sign in ((3,1), (61,-1)):
            self.line(INK, x, 13, x+sign, 14, x, 15)
            self.dot(FIRE, x+2*sign, 14)
        self.shape(SHADOW, 25,11, 36,11, 39,14, 36,17, 25,17, 27,14)
        for x in (30, 34):
            self.line(c[3], x-2, 12, x, 14, x-2, 16)
            self.line(FIRE, x-1, 12, x+1, 14, x-1, 16)

    def diamonds(self, y: int) -> None:
        """The number of stones matches the number of draws."""
        for i in range(self.tier+3):
            x = 32 - (self.tier+2)*3 + i*6
            self.shape(INK, x, y-3, x+2, y, x, y+3, x-2, y)
            self.line(self.trim[3], x-1, y, x+1, y)
            self.line(self.trim[4], x, y-1, x, y+1)
            self.dot(FIRE, x, y)

    def materials(self) -> Image.Image:
        # Assign masks to pigment families, never to a guessed brightness
        # threshold. A bright silk thread stays matte; a dark inlay still turns.
        palette = {}
        for metal in METALS:
            for i, pigment in enumerate(metal):
                if i > 0:
                    palette[hex_rgb(pigment)] = MAT_WEAPON_GOLD if i >= 4 else MAT_GOLD
        for gem in GEMS:
            for i, pigment in enumerate(gem):
                if i > 1:
                    palette[hex_rgb(pigment)] = MAT_CRYSTAL if i >= 4 else MAT_JADE
        palette[hex_rgb(FIRE)] = MAT_EMISSIVE
        data = np.zeros((92,64,4), np.uint8)
        pixels = np.asarray(self.image)
        data[pixels[:,:,3] > 0] = MAT_CLOTH
        for pigment, material in palette.items():
            data[np.all(pixels[:,:,:3] == pigment, axis=2)] = material
        return Image.fromarray(data)


def foil(s: Cover) -> None:
    """Alternating embossed and recessed teeth, a silk body and curled lips."""
    silk = (CEDAR, IRIS, LACQUER)[s.tier]
    c = s.trim
    s.rect(INK, 3, 3, 61, 88)
    for x in range(4, 61):
        for y in range(5, 87):
            u = x + y // 4
            shade = 2 + int(x < 32) + int(u % 27 < 7) - int(x > 55 or x < 6)
            if (x + y) % 13 == 0 and x % 3:
                shade += 1
            s.dot(silk[shade], x, y)
    for x, bias in ((5, 0), (58, -1)):
        s.line(silk[4+bias], x, 9, x, 81)
        s.line(silk[1], x+1, 9, x+1, 82)
        s.line(c[3+bias], x+2, 17, x+2, 79)
    for y, sign in ((2,1), (89,-1)):
        for x in range(4,61):
            index = (x-4) % 4
            dy = 1 if index in (0,3) else 0
            s.line(INK, x, y+sign*(dy-1), x, y+sign*6)
            for k in range(dy,6):
                strength = (1, 3, 4, 2)[index]
                strength += int(k in (1, 5) and sign > 0) - int(k == 4 or x > 56)
                s.dot(c[max(0, strength)], x, y+sign*k)
        s.line(silk[4], 5, y+sign*7, 57, y+sign*7)
    s.rect(INK, 8, 18, 56, 79)
    s.rect(c[2], 9, 19, 55, 77)
    s.line(c[4], 9, 72, 9, 19, 50, 19)
    s.rect(silk[1], 10, 20, 54, 76)
    for tx in (11, 53):
        s.line(c[1], tx, 25, tx, 71)
    s.tear()


def corner_curls(s: Cover) -> None:
    c = s.trim
    for y, sign in ((21,1), (75,-1)):
        def scroll(col: str, *xy: int) -> None:
            s.pair(col, *(y+v*sign if i%2 else v for i,v in enumerate(xy)))
        scroll(c[2], 11, 11, 11, 0, 23, 0)
        scroll(c[3], 11, 8, 13, 6, 13, 2, 18, 2, 21, 0)
        scroll(c[4], 11, 3, 11, 0, 16, 0)
        scroll(c[3], 15, 4, 17, 4, 17, 6, 15, 6, 15, 5)
        scroll(c[4], 15, 4, 16, 4)
    s.diamonds(72)


def nimbus(s: Cover, cx: int, cy: int, radius: int) -> None:
    c = s.trim
    s.oval(c[2], cx-radius, cy-radius, cx+radius, cy+radius)
    s.oval(INK, cx-radius+1, cy-radius+1, cx+radius-1, cy+radius-1)
    s.oval(c[3], cx-radius+2, cy-radius+2, cx+radius-2, cy+radius-2)
    s.oval((CEDAR[1],IRIS[1],LACQUER[1])[s.tier], cx-radius+3, cy-radius+3, cx+radius-3, cy+radius-3)
    for i in range(24):
        a = math.pi*i/12
        x, y = round(cx+radius*math.cos(a)), round(cy+radius*math.sin(a))
        if i % 6 == 0:
            s.glint(x, y, c[3])
        else:
            s.dot(c[4], x, y)


def crane(s: Cover) -> None:
    """玄黄灵囊. A cinnabar sun over folded hills, one white crane."""
    c = s.trim
    nimbus(s,32,45,19)
    s.oval(SUN[3], 19, 31, 45, 57)
    s.oval(SUN[4], 20, 31, 44, 53)
    s.oval(SUN[5], 22, 31, 42, 49)
    s.oval(FIRE, 24, 32, 40, 47)
    s.line(SUN[4], 14, 39, 28, 39)
    s.line(SUN[4], 32, 45, 49, 45)
    s.shape(c[1], 12, 51, 20, 46, 25, 50, 29, 48, 39, 54, 45, 49, 52, 51, 52, 63, 12, 63)
    s.line(c[3], 13, 51, 20, 46, 25, 50, 29, 48, 39, 54, 45, 49, 51, 51)
    s.shape(MINT[0], 12, 63, 22, 54, 27, 57, 34, 52, 40, 58, 45, 55, 52, 62, 52, 67, 12, 67)
    s.line(MINT[2], 13, 62, 22, 54, 27, 57, 34, 52, 40, 58, 45, 55, 52, 62)
    for i in range(3):
        s.line(c[2+i%2], 22+i*4, 63+i*2, 40-i*2, 63+i*2)
    # Rear wing, extended tail and black pinions.
    s.shape(INK, 31, 42, 19, 26, 26, 29, 34, 36, 35, 42)
    s.line(c[4], 25, 31, 32, 38)
    s.line(INK, 28, 46, 13, 49)
    s.line(INK, 28, 47, 16, 51)
    s.shape(INK, 19, 47, 27, 42, 34, 41, 41, 36, 46, 37, 52, 41, 42, 40,
            36, 45, 33, 49, 42, 58, 29, 52, 26, 48)
    s.shape("#f8dba6", 22, 46, 30, 42, 35, 42, 41, 37, 44, 38, 41, 39,
            34, 45, 32, 48, 40, 56, 29, 50, 26, 47)
    s.line("#fffefd", 27, 45, 35, 43, 41, 38, 44, 38)
    s.line(LACQUER[4], 41, 37, 44, 37)
    s.dot(INK, 43, 38)
    s.line(c[3], 46, 39, 52, 41)
    s.shape(INK, 33, 43, 27, 43, 20, 39, 13, 32, 21, 34, 17, 30, 26, 33, 33, 39)
    s.shape("#fffefd", 33, 43, 28, 43, 22, 39, 20, 36, 26, 38, 23, 34, 30, 37)
    s.line("#cbac95", 24, 38, 30, 42)
    s.line("#c48565", 30, 51, 38, 55)
    s.line("#fffefd", 32, 49, 37, 53)
    s.line(c[2], 15, 32, 23, 35)
    s.line(c[3], 18, 27, 23, 29)
    s.line(c[3], 14, 58, 18, 58, 20, 56)
    s.line(MINT[1], 32, 56, 34, 53, 34, 57, 36, 59)
    s.line(MINT[2], 14, 63, 17, 63, 19, 61, 22, 61)
    s.line(c[2], 36, 62, 40, 62, 43, 59, 48, 59)
    s.line(c[3], 44, 61, 50, 61)
    s.line(c[4], 45, 59, 47, 59)


def palace(s: Cover) -> None:
    """紫霄仙匣. A gold gate, amethyst clouds and the seven stars."""
    c = s.trim
    nimbus(s,32,45,20)
    s.oval(LAKE[1], 15, 28, 49, 62)
    s.oval(LAKE[2], 18, 30, 46, 57)
    s.oval(LAKE[3], 20, 32, 44, 54)
    s.oval(LAKE[4], 22, 34, 42, 51)
    s.oval(LAKE[5], 23, 35, 41, 49)
    for x, y in ((23, 24), (17, 33), (25, 35), (44, 34), (48, 37), (24, 29), (39, 25)):
        s.dot(c[5], x, y)
    stars = (22, 30, 26, 27, 30, 28, 35, 26, 40, 27, 41, 30, 35, 31, 35, 26)
    s.line(AMETHYST[3], *stars)
    for x, y in zip(stars[::2],stars[1::2]):
        s.dot(FIRE, x, y)
    s.glint(26, 27, AMETHYST[4])
    s.glint(41, 30, AMETHYST[4])
    s.line(GOLD[4], 32, 30, 32, 38)
    s.dot(FIRE, 32, 32)
    s.rect(INK, 19, 56, 45, 63)
    for i, (y,w,h) in enumerate(((41,11,7), (50,17,9))):
        s.rect(INK, 35-w, y, 29+w, y+h)
        s.rect(LACQUER[1], 36-w, y+3, 28+w, y+h)
        s.rect(GOLD[3], 29, y+3, 35, y+h)
        s.rect(FIRE, 31, y+4, 33,y+h)
        for x in range(32-w+4,33+w-4,7):
            s.line(SUN[3], x, y+3, x, y+h)
            s.line(GOLD[4], x, y+3, x, y+5)
        s.shape(INK, 32, y-7, 25, y-2, 35-w, y, 32-w, y-3, 33-w, y+1, 36-w, y+3,
                28+w, y+3, 31+w, y+1, 32+w, y-3, 29+w, y, 39, y-2)
        s.shape(GOLD[2], 32, y-6, 26, y-1, 34-w, y+1, 30+w, y+1, 38, y-1)
        for f in (-1,1):
            s.line(GOLD[4], 32, y-6, 32+f*6, y-2, 32+f*(w-2), y, 32+f*w, y-3)
        s.line(GOLD[3], 34-w, y+2, 30+w, y+2)
        s.line(FIRE, 29, y+2, 35, y+2)
        for x in range(37-w,29+w,3):
            s.line(GOLD[4], x, y, x, y+1)
        s.dot(GOLD[4], 32, y-3)
        s.dot(GOLD[5], 32, y-4)
    s.shape(IRIS[2], 29, 59, 35, 59, 41, 67, 23, 67)
    for i in range(4):
        w = 3+i
        s.line(c[3], 32-w, 59+i*2, 32+w, 59+i*2)
    s.pair(c[4], 29, 59, 23, 67)
    s.pair(c[2], 13, 65, 19, 65, 23, 63)
    for x, y, f in ((13,56,1),(52,57,-1),(13,62,1),(50,64,-1)):
        s.shape(IRIS[3], x,y, x+f*5,y-4, x+f*9,y-1, x+f*13,y, x+f*8,y+3, x,y+3)
        s.line(AMETHYST[3], x,y+2, x+f*8,y+2, x+f*10,y)
        s.line(c[3], x,y, x+f*2,y, x+f*4,y-3, x+f*6,y-3, x+f*8,y-1, x+f*7,y, x+f*5,y)
        s.line(c[4], x+f*5,y-3, x+f*6,y-3)
        s.line(c[2], x+f*7,y+1, x+f*13,y)
    s.pair(c[4], 15, 42, 18, 42, 20, 40)
    s.pair(GOLD[4], 18, 53, 16, 50)
    s.pair(c[3], 15, 45, 17, 45, 20, 43)
    s.pair(c[2], 15, 36, 16, 38, 20, 38)
    s.pair(GOLD[2], 26, 58, 26, 55)
    s.pair(GOLD[4], 26, 55, 26, 56)
    s.line(GOLD[5], 31, 38, 33, 38)


def dragon(s: Cover) -> None:
    """洪荒圣卷. A gilt dragon curls around a suspended yin-yang pearl."""
    nimbus(s,32,46,20)
    s.oval(INK, 17, 32, 47, 63)
    # Mane, spine and the long curve of the body.
    s.shape(GOLD[2], 35,29, 46,25, 43,31, 50,28, 47,35, 53,33, 49,41, 53,46,
            50,56, 45,55, 46,61, 37,59, 34,65, 28,62, 23,66, 21,58, 16,59, 19,49)
    s.oval(SUN[3], 15, 32, 50, 64)
    s.oval(GOLD[3], 16, 33, 48, 62)
    s.oval(GOLD[5], 19, 34, 47, 59)
    s.oval(GOLD[1], 19, 34, 45, 58)
    s.oval(INK, 20, 34, 44, 57)
    s.shape(LACQUER[1], 12,24, 23,28, 32,24, 27,37, 21,45, 13,52)
    s.shape(GOLD[3], 16,48, 13,43, 16,37, 16,41, 21,37, 18,45, 20,50, 24,54)
    s.line(GOLD[4], 14,42, 16,44, 16,47, 19,50)
    for i in range(-5, 20):
        a = i * math.pi / 21
        x,y = round(32+16*math.cos(a)),round(47+15*math.sin(a))
        s.line(GOLD[1], x-1,y, x,y+1, x+1,y)
        s.dot(GOLD[4], x,y-1)
    # The pupil and muzzle read even when the seal is the size of a thumb.
    s.shape(INK, 33,26, 41,31, 44,38, 39,36, 41,40, 34,36, 32,34,
            21,39, 17,37, 19,33, 24,31, 26,28, 22,25, 28,26)
    s.shape(GOLD[3], 33,26, 39,30, 42,36, 36,34, 38,37, 31,33, 23,36,
            18,35, 20,33, 25,32, 27,28, 25,26, 29,27)
    s.line(GOLD[5], 19,34, 25,32, 27,29, 32,27)
    s.line(GOLD[4], 30,30, 36,26, 38,22)
    s.line(GOLD[5], 31,28, 34,27, 36,23)
    s.line(GOLD[4], 33,29, 40,25, 45,24)
    s.line(GOLD[2], 32,31, 36,30, 39,31)
    s.line(INK, 26,31, 28,32, 32,29, width=2)
    s.line(FIRE, 27,31, 28,31, 29,30)
    s.dot(INK, 21,34)
    s.line(GOLD[4], 20,36, 17,36, 15,34, 16,32)
    s.line(GOLD[3], 28,36, 24,40, 21,40)
    s.dot(GOLD[5], 23,37)
    s.dot(GOLD[5], 25,36)
    s.line(GOLD[5], 19,36, 20,37)
    s.line(SUN[3], 19,38, 24,38, 26,36)
    s.line(SUN[4], 30,33, 33,34, 36,37)
    s.line(SUN[1], 31,32, 35,32, 38,35, 44,37)
    s.line(GOLD[5], 32,31, 35,31, 39,34)
    s.line(GOLD[4], 44,30, 42,33, 47,32)
    s.line(GOLD[0], 43,36, 46,34, 48,30)
    s.line(GOLD[3], 44,36, 47,35, 50,32)
    s.line(GOLD[4], 46,36, 52,34)
    s.line(SUN[2], 48,39, 52,38, 51,41)
    s.line(GOLD[4], 47,39, 50,39)
    s.line(SUN[2], 22,27, 27,28)
    s.line(GOLD[4], 25,25, 29,27)
    s.line(GOLD[4], 40,37, 44,40, 45,43)
    s.line(GOLD[4], 42,55, 45,52, 46,48)
    # Twin jade drops with an independent mask.
    s.oval(GOLD[4], 23, 38, 41, 56, border=GOLD[2])
    s.oval(LAKE[0], 24, 39, 40, 55)
    s.brush.pieslice((24,39,40,55),270,90,fill=GOLD[5])
    s.oval(GOLD[5], 28, 39, 36, 47)
    s.oval(LAKE[0], 28, 47, 36, 55)
    s.oval(LAKE[2], 30, 41, 34, 45, border=INK)
    s.dot(LAKE[5], 32, 42)
    s.oval(FIRE, 31, 50, 33, 52)
    s.line(LAKE[3], 25,47, 26,51, 29,53)
    s.glint(37,54,FIRE)
    s.glint(43,33,GOLD[4])


def box(s: Cover) -> None:
    """Tall lacquer reliquary with projecting lid, corner armour and feet."""
    c, gem = s.trim, s.gem
    woods = (
        ("#0c1725", "#0b2931", "#103b40", "#155756", "#266d60", "#479a80"),
        ("#100e22", "#1c1137", "#29164c", "#48266b", "#743778", "#a45894"),
        ("#080c18", "#120f21", "#271327", "#401529", "#702232", "#c03b24"),
    )
    wood = woods[s.tier]
    s.shape(INK, 4,80, 20,80, 17,89, 7,89)
    s.shape(INK, 60,80, 44,80, 47,89, 57,89)
    for x in (8,48):
        s.rect(c[2], x,85, x+8,88)
        s.line(c[4], x,87, x+3,87)
        s.line(c[1], x+5,85, x+4,87, x+7,87)
    s.rect(INK, 3,6, 61,81)
    for x in range(5,60):
        for y in range(8,79):
            edge = min(x-5,59-x)
            hue = 3 if y < 32 else 2
            hue -= int(edge<4)
            hue += int(y%10==0 or x in (10,11,16,47))
            if (x//3-y*21) % 13 <= 3 and y % 5 == 1:
                hue += 1
            if y%10 == 9:
                hue -= 1
            s.dot(wood[hue], x, y)
    # Side ribs and horizontal inlaid seams.
    s.pair(c[2], 5,16, 5,78)
    s.pair(c[3], 6,17, 6,77)
    s.pair(INK, 7,17, 7,77)
    s.pair(c[1], 10,17, 10,77)
    for y in (26,53,70):
        s.strip(4,60,y,4)
        s.line(INK, 5, y+5, 59, y+5)
        for x in (7,57):
            s.rivet(x,y+1)
    s.strip(3,61,79,6)
    for x in range(7,59,6):
        s.line(c[1], x-2,83, x-2,81, x+2,81, x+2,83)
        s.line(c[3], x,82, x+1,82)
    s.line(c[4], 4,84, 21,84)
    s.line(c[4], 33,84, 36,84)
    s.line(c[3], 42,84, 57,84)
    # Short cast corner brackets, with clipped outrigger ears.
    for y, f in ((19,1), (78,-1)):
        def corner(col: str, *xy: int) -> None:
            s.pair(col, *(y+f*v if i%2 else v for i,v in enumerate(xy)))
        corner(c[1], 4,16, 7,15, 13,11, 14,7, 21,2, 22,0)
        corner(c[2], 5,13, 6,1, 19,1)
        corner(c[3], 6,13, 11,11, 13,6, 19,3)
        corner(c[4], 5,13, 5,2, 16,2)
        corner(c[3], 8,9, 8,4, 14,4)
        corner(c[5], 5,6, 5,3, 11,3)
        corner(c[2], 9,10, 11,8, 12,5)
        corner(c[4], 11,11, 12,8)
    s.pair(c[3], 6,36, 6,47, 8,49)
    s.pair(c[4], 6,37, 6,41)
    s.pair(c[4], 6,46, 8,48)
    # Overhanging lid. Facets pick up distinct warm and cool reflections.
    s.shape(INK, 1,15, 1,8, 7,2, 57,2, 63,8, 63,15)
    s.shape(c[2], 3,12, 3,8, 8,3, 56,3, 61,8, 61,12)
    s.shape(c[4], 3,8, 8,3, 56,3, 59,6, 55,5, 9,5)
    s.shape(wood[3], 8,8, 11,4, 53,4, 56,8)
    s.line(wood[5], 11,6, 51,6)
    s.pair(c[4], 11,7, 15,3, 19,3)
    s.pair(c[1], 14,7, 18,4)
    s.strip(2,62,8,4)
    s.pair(c[5], 4,7, 5,6)
    for x in (8,15,49,56):
        s.rivet(x,9)
    s.shape(INK, 22,9, 28,3, 36,3, 42,9, 38,13, 26,13)
    s.shape(c[3], 24,9, 29,4, 35,4, 40,9, 37,11, 27,11)
    s.pair(c[5], 24,9, 29,4, 32,4)
    s.shape(gem[2], 26,9, 30,5, 34,5, 38,9, 35,11, 29,11)
    s.line(gem[4], 28,9, 32,5, 36,9)
    s.glint(32,8,gem[4])
    s.tear()
    for x in (5,59):
        s.rivet(x,15)
    s.shape(INK, 16,75, 20,72, 44,72, 48,75, 44,78, 20,78)
    s.diamonds(75)


def taotie(s: Cover) -> None:
    """后天秘匣. Cast bronze taotie mask and ring handle with a jade stud."""
    c = s.trim
    # Patinated horns curl back upon themselves.
    s.pair(INK, 30,34, 26,28, 23,22, 16,18, 11,18, 8,21, 8,26, 14,30, 23,30, width=5)
    s.pair(c[2], 31,35, 23,23, 18,19, 12,19, 9,22, 9,25, 14,29, 21,29, 21,25, 17,23, 15,24, width=3)
    s.pair(c[4], 31,34, 23,22, 18,19, 12,19, 9,22, 9,25)
    s.pair(c[3], 10,25, 14,28, 20,28, 20,25, 17,23, 15,24)
    s.pair(c[5], 12,19, 15,19)
    s.pair(c[4], 18,23, 20,25, 19,26, 16,26)
    s.pair(MINT[2], 12,22, 15,21, 17,21)
    s.pair(MINT[3], 24,26, 25,28)
    # Heavy brow and inset eyes.
    s.shape(INK, 7,31, 23,30, 32,35, 41,30, 57,31, 52,41, 54,47, 48,53,
            43,53, 40,57, 24,57, 21,53, 16,53, 10,47, 12,41)
    s.pair(c[2], 29,39, 21,33, 9,32, 14,39, 21,39, width=3)
    s.pair(c[4], 29,38, 21,32, 9,32, 14,38, 21,38)
    s.pair(c[3], 20,34, 25,38, 20,38, 16,36)
    s.pair(c[5], 10,32, 15,32)
    s.pair(c[3], 26,40, 21,48, 16,46, 14,42)
    s.pair(MINT[2], 26,40, 21,46, 16,43, 16,40, 23,40, width=2)
    s.pair(MINT[4], 24,40, 21,45, 18,42)
    s.pair(INK, 20,39, 21,41, 21,43)
    s.pair(FIRE, 19,40, 20,41)
    s.pair(c[2], 14,46, 19,50, 24,49, 28,41, width=2)
    s.pair(c[4], 14,47, 18,50, 24,50)
    s.pair(c[3], 27,51, 24,53, 21,53)
    s.pair(c[4], 25,50, 22,53, 23,56)
    s.shape(c[2], 27,31, 32,24, 37,31, 34,40, 35,47, 29,47, 30,40)
    s.pair(c[4], 28,31, 32,24, 32,39)
    s.pair(c[3], 28,34, 30,40, 30,45)
    s.pair(INK, 29,34, 32,30)
    s.glint(32,25,c[5])
    s.oval(INK, 20,43,44,68)
    s.oval(c[3], 21,44,43,66)
    s.oval(c[1], 22,46,42,66)
    s.oval(MINT[0], 24,47,40,63, border=INK)
    s.oval(MINT[1], 26,49,38,62)
    s.pair(c[4], 21,55, 22,51, 26,47)
    s.pair(c[2], 24,58, 28,63, 32,64)
    s.line(c[4], 25,62, 29,65, 35,65, 38,63)
    s.shape(c[2], 27,44, 32,41, 37,44, 37,49, 32,54, 27,49, border=INK)
    s.shape(MINT[2], 28,46, 32,42, 36,46, 32,51)
    s.line(MINT[4], 28,46, 32,42, 35,45)
    s.line(MINT[3], 32,44, 32,49)
    s.glint(31,45,MINT[5])
    s.glint(22,52,c[4])
    s.pair(c[2], 28,59, 32,55, 32,60)
    s.line(c[3], 30,59, 34,59)
    s.dot(c[4], 32,56)
    s.pair(MINT[2], 12,63, 16,64, 19,67, 21,67)
    s.pair(MINT[2], 14,61, 16,60, 18,61, 17,62)


def lotus(s: Cover) -> None:
    """先天宝匣. Moon silver on sandalwood with a lotus and pendant lock."""
    c = s.trim
    s.oval(INK, 11, 20, 53, 63)
    s.oval(c[2], 12, 21, 52, 62)
    s.oval(IRIS[0], 13, 22, 51, 61)
    s.oval(IRIS[1], 15, 24, 49, 59)
    s.oval(IRIS[2], 18, 27, 46, 56)
    s.oval(AMETHYST[2], 21, 30, 43, 53)
    s.pair(c[3], 21,25, 27,22, 31,22)
    s.pair(c[4], 18,28, 20,26)
    for x,y in ((13,29),(21,56),(9,42),(25,24),(28,21)):
        s.dot(FIRE, x,y)
        s.dot(FIRE, 64-x,y)
    # Five main petals and their reflected tips.
    for i in (-2,2,-1,1,0):
        f = 1 if i > 0 else -1
        a = abs(i)
        dx,dy = ((0,-21), (13,-14), (22,-4))[a]
        x,y = 32+dx*f, 43+dy
        ox,oy = ((6,1),(5,5),(0,5))[a]
        cx,cy = 32+round(dx*f*.55),43+round(dy*.53)
        s.shape(c[3], 32,48, cx-f*ox,cy-oy, x,y, cx+f*ox,cy+oy, 32+8*f,49, border=INK)
        s.shape(c[5], 32,45, cx-f*ox+f,cy-oy+1, x-f,y+2, cx+f*ox-f,cy+oy-1)
        s.shape(AMETHYST[3], 32,46, cx-f*ox+2*f,cy-oy+1, x-3*f,y+5,
                cx+f*ox-f,cy+oy, 32,49)
        s.line(AMETHYST[4], 32+f*3,43, cx,cy, x-2*f,y+4)
    s.pair(c[5], 12,44, 18,48, 23,49, 28,49)
    s.pair(AMETHYST[2], 11,47, 18,51, 22,51, 28,48, width=2)
    s.pair(c[3], 15,51, 20,53, 25,52, 28,50)
    s.pair(c[5], 23,53, 24,52)
    s.pair(AMETHYST[4], 23,47, 16,44)
    s.pair(c[4], 25,37, 22,31)
    s.line(c[5], 32,24, 32,37)
    s.line(AMETHYST[3], 32,31, 32,35)
    s.glint(32,20,FIRE)
    # A convex opal with a gold outer rim and a tapered silk braid.
    s.shape(INK, 25,43, 32,32, 39,43, 36,50, 32,55, 27,50)
    s.shape(GOLD[2], 26,43, 32,34, 38,43, 35,50, 32,53, 28,49)
    s.pair(GOLD[4], 27,46, 26,43, 32,34)
    s.shape(AMETHYST[1], 28,43, 32,36, 36,43, 32,50)
    s.shape(AMETHYST[3], 28,43, 32,37, 35,44, 32,48)
    s.shape(AMETHYST[4], 28,43, 31,39, 32,43, 32,47)
    s.line(LAKE[4], 33,46, 35,43, 33,40)
    s.glint(31,41,FIRE)
    s.line(GOLD[3], 32,53, 32,61)
    s.oval(GOLD[4], 29,52,35,58, border=INK)
    s.oval(LACQUER[4], 31,54,33,56)
    s.shape(LACQUER[3], 30,59, 34,59, 38,68, 27,68, border=INK)
    for x in range(28,37,2):
        s.line(LACQUER[4], 32+(x-32)//2,60, x,67)
    s.line(GOLD[4], 30,59, 34,59)
    s.pair(c[3], 13,63, 18,63, 20,61, 23,61, 25,63, 24,65, 21,65)
    s.pair(c[4], 21,61, 22,61)
    s.pair(c[2], 12,67, 20,67, 23,65)


def dragons(s: Cover) -> None:
    """鸿蒙混沌匣. Two gilt dragons guard a star sapphire in a celestial dial."""
    c = s.trim
    s.shape(LACQUER[1], 8,20, 20,19, 29,22, 29,30, 12,30, 8,26)
    s.shape(LACQUER[1], 56,20, 44,19, 35,22, 35,30, 52,30, 56,26)
    s.oval(INK, 10,25,54,69)
    s.oval(c[2], 11,26,53,68)
    s.oval(c[0], 12,27,52,67)
    s.oval(LACQUER[1], 14,29,50,65)
    # Paired imperial dragons. The whiskers are cut in silhouette against
    # the dark red field; the hooked claws sit just outside the dial.
    s.pair(SHADOW, 31,39, 24,32, 17,29, 10,34, 10,45, 15,57, 24,64, 30,64, width=7)
    s.pair(c[2], 29,38, 22,30, 15,30, 9,36, 10,46, 16,58, 23,63, 29,64, width=5)
    s.pair(c[3], 28,37, 22,30, 16,30, 11,36, 11,45, 17,56, 23,61, 29,63, width=3)
    s.pair(c[4], 9,43, 9,37, 12,32)
    s.pair(c[4], 10,47, 14,55, 18,60, 25,64, 29,64)
    s.pair(c[5], 15,57, 18,60, 19,60)
    for x,y in ((11,39),(11,43),(12,47),(14,51),(16,55),(19,58),(23,61),(27,63)):
        s.pair(c[1], x-2,y, x,y-2, x+1,y)
        s.pair(c[4], x,y-1, x+1,y)
    s.pair(c[3], 15,42, 18,45, 16,48)
    s.pair(c[5], 16,44, 20,44, 21,46)
    s.pair(c[4], 17,49, 20,52, 21,50)
    s.pair(c[4], 19,56, 22,55, 23,57)
    s.pair(c[2], 10,33, 8,31, 7,25, 13,28, 17,26, 23,27, 28,33, 26,35, 22,33,
           18,32, 13,36, 10,36, width=3)
    s.pair(c[4], 11,33, 8,28, 15,30, 18,27, 23,28, 25,30)
    s.pair(c[4], 14,28, 12,23, 9,21)
    s.pair(c[5], 18,27, 16,21, 14,19)
    s.pair(c[3], 18,25, 20,21, 19,19)
    s.pair(c[1], 14,32, 18,29, 22,31, 27,31)
    s.pair(INK, 18,30, 23,32, width=2)
    s.pair(FIRE, 19,30, 22,31)
    s.pair(c[4], 22,34, 28,33, 29,35, 26,36, 24,36)
    s.pair(INK, 26,34, 27,34)
    s.pair(SUN[3], 24,36, 28,37)
    s.pair(c[3], 25,37, 20,39, 17,38, 18,36)
    s.pair(c[4], 12,36, 15,33, 19,33)
    s.pair(c[5], 23,35, 23,36)
    s.pair(c[4], 6,40, 8,44, 5,49)
    s.pair(SUN[3], 7,46, 8,50, 11,52)
    s.shape(SHADOW, 25,24, 32,17, 39,24, 32,36)
    s.shape(c[3], 27,24, 32,18, 37,24, 32,33)
    s.shape(SUN[2], 28,24, 32,20, 36,24, 32,31)
    s.shape(SUN[4], 30,23, 32,20, 33,24, 32,27)
    s.glint(32,23,FIRE)
    # Astrolabe hub. Concentric facets turn with the physical mask.
    s.oval(INK, 19,36,45,62)
    s.oval(c[2], 20,37,44,61)
    s.oval(c[4], 21,38,43,60)
    s.oval(c[1], 22,39,42,59)
    s.oval(INK, 23,40,41,58)
    for i in range(16):
        angle = i*math.pi/8
        x,y = round(32+11*math.cos(angle)), round(49+11*math.sin(angle))
        if i%4:
            s.dot(c[5],x,y)
        else:
            s.oval(c[4],x-1,y-1,x+1,y+1)
            s.dot(SUN[3],x,y)
    s.shape(LAKE[1], 32,40, 39,44, 40,52, 32,58, 24,52, 25,44)
    s.shape(LAKE[3], 32,40, 39,44, 33,51, 27,51, 25,44)
    s.shape(AMETHYST[3], 33,51, 40,46, 39,52, 32,57)
    s.shape(LAKE[4], 32,40, 33,48, 26,44)
    s.line(LAKE[5], 26,45, 31,41, 36,43)
    s.line(LAKE[2], 26,52, 31,55)
    s.line(LAKE[4], 34,54, 38,51)
    s.glint(29,45,FIRE)
    s.glint(36,47,LAKE[4])
    s.shape(GOLD[3], 26,63, 32,60, 38,63, 32,70, border=INK)
    s.line(GOLD[5], 28,63, 32,67, 36,63)
    s.dot(SUN[2],32,64)
    s.glint(16,59,c[4])


def build(output: Path) -> list[Image.Image]:
    """Generate each pair together so a colour change cannot leave a stale mask."""
    previews = []
    for kind, family in (("pack", (crane,palace,dragon)), ("vault", (taotie,lotus,dragons))):
        for tier, draw in enumerate(family):
            s = Cover(tier)
            if kind == "pack":
                foil(s)
                draw(s)
                corner_curls(s)
            else:
                box(s)
                draw(s)
            key = f"{kind}_{TIERS[tier]}"
            s.image.save(output / f"{key}.png", optimize=True)
            s.materials().save(output / f"{key}_mask.png", optimize=True)
            previews.append(s.image)
    return previews
