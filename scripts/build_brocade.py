"""Small, native pixel details in the 96×112 portrait coordinate system.

The existing portraits define each pose, palette and lighting direction.
These strokes sit before the common rim-light and silhouette passes. A
foreground hand shares its instrument's depth, so turning a card cannot
separate fingertips from strings, haft or flag.
"""
from __future__ import annotations

import numpy as np

from build_armory import Sprite
from pixel_lib import (
    MAT_BRONZE, MAT_CLOTH, MAT_CRYSTAL, MAT_EMISSIVE, MAT_EYE_GLOW, MAT_FG_CLOTH,
    MAT_GOLD, MAT_JADE, MAT_SILVER, MAT_SKIN, MAT_WEAPON_GOLD, MAT_WEAPON_SILVER,
    PixelCanvas, RAMPS, hex_rgb,
)


def ramp(name: str) -> tuple[str,...]:
    return tuple("#%02x%02x%02x" % rgb for rgb in RAMPS[name])


INK, HAIR, SLATE, AZURE, MIST = ramp("obsidian")
TAN = ramp("skin")
DARK = ramp("skin_dark")
PALE = ramp("skin_pale")
TITAN = ramp("titan_skin")
GOLD, OLD, COPPER = ramp("gold"), ramp("antique_gold"), ramp("bronze")
SILVER = ramp("silver")
CELADON, JADE = ramp("celadon"), ramp("jade")
PINK, IVORY = ramp("peach_pink"), ramp("white_robe")
RED, EMBER = ramp("crimson"), ramp("flame")
INDIGO, VIOLET, SKY = ramp("indigo"), ramp("violet"), ramp("azure")
PIG, FUR, LACQUER = ramp("pig_skin"), ramp("monkey_fur"), ramp("imperial_red")
LAMP = "#fffbdc"
HEAT = "#fff198"


class Detail(Sprite):
    def __init__(self):
        super().__init__(96,112)

    def paint(self, canvas: PixelCanvas, *, front: bool = False) -> None:
        color = np.asarray(self.image)
        drawn = color[:,:,3] != 0
        canvas.rgb[drawn] = color[drawn]
        canvas.fg[drawn] = True
        canvas.mat[drawn] = MAT_FG_CLOTH if front else MAT_CLOTH
        for pigments, material in (
            (TAN+PALE+TITAN+PIG+FUR+DARK, MAT_FG_CLOTH if front else MAT_SKIN),
            (GOLD[1:]+OLD[1:], MAT_WEAPON_GOLD if front else MAT_GOLD),
            (COPPER[1:], MAT_WEAPON_GOLD if front else MAT_BRONZE),
            (SILVER[1:], MAT_WEAPON_SILVER if front else MAT_SILVER),
            (JADE[1:], MAT_CRYSTAL if front else MAT_JADE),
            ((LAMP,HEAT), MAT_EMISSIVE if front else MAT_EYE_GLOW),
        ):
            for tone in pigments:
                canvas.mat[np.all(color[:,:,:3] == hex_rgb(tone),axis=2)] = material

    def jewel(self, x: int, y: int, pigment: tuple[str,...] = JADE) -> None:
        self.shape(OLD[1],x-4,y,x,y-4,x+4,y,x,y+4)
        self.line(GOLD[3],x-3,y,x,y-3,x+3,y)
        self.shape(pigment[2],x-3,y,x,y-2,x+3,y,x,y+3)
        self.line(pigment[3],x-2,y,x,y-2,x+1,y-1)
        self.dot(pigment[4],x-1,y-1)
        self.dot(pigment[1],x+1,y+1)

    def bead(self, x: int, y: int, pigment: tuple[str,...] = GOLD) -> None:
        self.oval(pigment[1], x-1,y-1,x+1,y+1)
        self.line(pigment[3],x-1,y,x,y)
        self.dot(pigment[4],x,y-1)

    def grasp(self, x: int, y: int, skin: tuple[str,...], side: int = 1) -> None:
        """Bent thumb and three overlapping fingers around a vertical staff."""
        u=lambda dx:x+dx*side
        self.shape(skin[0],u(-6),y-2,u(-3),y-5,u(2),y-4,u(4),y-2,u(4),y+2,
                   u(2),y+5,u(-2),y+5,u(-6),y+2)
        self.shape(skin[2],u(-5),y-2,u(-2),y-4,u(2),y-3,u(3),y-1,
                   u(3),y+2,u(1),y+4,u(-2),y+4,u(-5),y+1)
        self.line(skin[1],u(-1),y-2,u(3),y-1)
        self.line(skin[1],u(-1),y,u(3),y+1)
        self.line(skin[1],u(-1),y+2,u(2),y+3)
        self.line(skin[3],u(0),y-3,u(2),y-3)
        self.line(skin[3],u(0),y-1,u(3),y)
        self.line(skin[3],u(0),y+1,u(2),y+2)
        self.line(skin[0],u(-3),y+1,u(-1),y-2,u(1),y-2)
        self.line(skin[3],u(-5),y,u(-3),y-3,u(0),y-3)
        self.line(skin[4],u(-3),y-3,u(-2),y-3)

    def support(self, x: int, y: int, skin: tuple[str,...], side: int = -1) -> None:
        """Open palm, thumb raised against the near lip of an object."""
        u=lambda dx:x+dx*side
        self.shape(skin[0],u(-5),y+2,u(-6),y-1,u(-3),y-4,u(-3),y-1,u(3),y-1,
                   u(6),y-3,u(7),y-1,u(5),y+1,u(1),y+3,u(-2),y+5,u(-5),y+4)
        self.shape(skin[2],u(-4),y+2,u(-5),y,u(-4),y-2,u(-3),y,u(3),y,
                   u(6),y-2,u(5),y,u(-1),y+3,u(-3),y+4,u(-4),y+4)
        self.line(skin[3],u(-2),y+1,u(2),y+1,u(5),y-1)
        self.line(skin[3],u(-5),y,u(-4),y-2)
        self.dot(skin[4],u(2),y)

    def grip(self,x: int,y: int,skin: tuple[str,...],side: int = 1) -> None:
        """A fist over a diagonal or nearly horizontal haft."""
        u=lambda dx:x+dx*side
        self.shape(skin[0],u(-6),y-1,u(-4),y-4,u(0),y-5,u(5),y-2,
                   u(4),y+3,u(1),y+5,u(-4),y+4)
        self.shape(skin[2],u(-5),y-1,u(-3),y-3,u(0),y-4,u(4),y-2,
                   u(3),y+2,u(0),y+4,u(-3),y+3)
        for i in (-2,0,2):
            self.line(skin[1],u(i),y,u(i-1),y+3)
            self.line(skin[3],u(i-1),y-1,u(i-2),y+1)
        self.line(skin[0],u(-3),y-2,u(0),y-1,u(3),y-2)
        self.line(skin[3],u(-3),y-3,u(0),y-2,u(3),y-3)
        self.dot(skin[4],u(-1),y-3)
        self.dot(skin[4],u(-3),y)

    def seal(self,x: int,y: int,skin: tuple[str,...],side: int = -1) -> None:
        """Sword mudra. Two raised fingers, two curled back, thumb across."""
        u=lambda dx:x+dx*side
        self.shape(skin[0],u(-5),y-2,u(-3),y-5,u(-1),y-4,u(0),y-10,
                   u(2),y-10,u(2),y-9,u(4),y-9,u(4),y,u(1),y+4,u(-3),y+4)
        self.shape(skin[2],u(-4),y-2,u(-3),y-4,u(0),y-2,u(0),y-4,
                   u(3),y-5,u(3),y,u(1),y+3,u(-2),y+3)
        self.line(skin[3],u(1),y-10,u(0),y-3)
        self.line(skin[3],u(3),y-9,u(3),y-3)
        self.line(skin[1],u(-3),y-2,u(0),y,u(2),y-2)
        self.line(skin[3],u(-3),y-3,u(-1),y-2,u(1),y-3)
        self.line(skin[3],u(-3),y,u(0),y+1,u(3),y-1)
        self.dot(skin[4],u(1),y-10)


def fuxi(c: PixelCanvas) -> None:
    """伏羲. Press a string with one hand and pluck with the other."""
    s = Detail()
    # Carved jade headpiece, gilt setting and newly visible locks of hair.
    s.line(JADE[1], 40,25, 46,20, 48,17, 54,21, 55,25)
    s.line(GOLD[3], 38,25, 42,24, 45,21, 48,15, 52,20, 54,24, 58,25)
    s.line(GOLD[2], 41,26, 46,24, 51,24, 55,26)
    s.jewel(48,23)
    s.line(JADE[3], 40,21, 44,17, 47,15)
    s.line(GOLD[4], 47,14, 49,14)
    for x,d in ((36,-1),(60,1)):
        s.line(HAIR,x,31, x+d*2,41, x+d*7,51)
        s.line(AZURE,x,34, x+d,42, x+d*4,48)
        s.line(SLATE,x+d*2,40, x+d*5,45, x+d*5,49)
        s.line(OLD[3],x,28,x+d,30,x+d,36)
        s.bead(x+d,37)
    s.line(CELADON[0], 42,47, 48,53, 55,47)
    s.line(OLD[3], 40,49, 46,56, 49,58, 54,53)
    s.line(CELADON[4], 43,48, 48,54, 53,49)
    s.line(JADE[1], 47,59, 54,52, 59,48)
    for x,y,d in ((26,55,-1),(67,53,1)):
        s.line(OLD[1],x,y,x+6*d,y+4,x+8*d,y+7)
        s.line(OLD[3],x,y-1,x+6*d,y+3,x+8*d,y+6)
        s.bead(x,y+2)
    # The braided sash and paired jade pendants pick up the colours of
    # the astronomical wheel. Leave broad areas of celadon between them.
    s.shape(CELADON[0], 31,85, 44,80, 60,77, 66,81, 57,86, 43,88)
    s.line(OLD[3],33,84,44,81,59,79,64,80)
    s.line(OLD[1],36,87,47,87,58,85,65,81)
    s.shape(CELADON[1],44,86,53,85,60,111,34,111)
    s.shape(CELADON[2],46,87,50,86,55,111,38,111)
    s.line(OLD[3],43,87,38,103,34,111)
    s.line(OLD[2],54,86,56,98,60,111)
    for i in range(3):
        s.line(CELADON[3],42-i,102+i*3,51+i,102+i*3)
        s.dot(CELADON[0],46,102+i*3)
    s.line(OLD[2],34,88,29,99,28,105,32,103,33,105)
    s.line(OLD[3],33,86,28,98,27,104)
    s.line(CELADON[3],61,87,69,101,68,107)
    s.line(JADE[0],58,84,62,94,66,97,68,104)
    s.line(OLD[3],47,87,51,96,56,98,60,96,60,91)
    s.line(OLD[1],51,86,54,93,56,94)
    s.jewel(48,85)
    s.jewel(57,98)
    s.line(JADE[2],56,102,56,107,59,111)
    s.line(JADE[3],58,103,59,107,61,109)
    s.paint(c)
    # Lacquered soundboard, exactly seven silken strings. Two long nails on
    # the right hand meet the top strings; the left fingers rest on the bass.
    s = Detail()
    s.shape(COPPER[1],10,73,82,55,87,64,16,86)
    s.shape(COPPER[0],12,74,81,55,86,63,16,84)
    s.line(OLD[3],12,72,80,55)
    s.line(OLD[2],17,86,87,64)
    s.line(OLD[1],16,87,87,65)
    for i in range(7):
        x1,y1 = 12+i, 73+2*i
        x2,y2 = 81+i, 55+round(1.5*i)
        s.line((OLD[3], CELADON[3], OLD[4], SILVER[2])[i%4],x1,y1,x2,y2)
    for x,y in ((16,72),(77,57)):
        s.line(COPPER[1],x-1,y,x+3,y+10,width=2)
        s.line(GOLD[3],x,y,x+4,y+10)
        s.line(GOLD[4],x,y,x+1,y+2)
    for x,y in ((31,68),(39,66),(45,65),(53,63),(61,61),(69,59)):
        s.dot(GOLD[4],x,y)
    s.line(JADE[4],42,71,50,69,58,66)
    s.line(LAMP,46,70,51,69)
    # Relaxed wrist and staggered fingers over the lower strings.
    s.shape(CELADON[0],14,67,18,60,25,57,31,63,30,71,20,73)
    s.shape(CELADON[2],15,67,18,61,25,58,27,62,24,68)
    s.line(CELADON[3],17,66,21,61,24,60)
    s.line(OLD[3],22,70,25,63,29,61)
    s.line(OLD[1],24,70,26,64,30,62)
    s.shape(TAN[0],25,68,29,63,35,65,39,69,39,71,36,71,37,73,35,75,
            32,75,31,77,29,76,29,73)
    s.shape(TAN[2],26,68,29,64,35,66,38,69,36,70,35,69,35,73,
            32,71,32,74,30,75,30,72)
    s.line(TAN[3],27,67,30,65,35,66,38,69)
    s.line(TAN[4],31,65,34,66)
    s.line(TAN[3],31,68,35,70,36,73)
    s.line(TAN[3],30,69,33,71,33,74)
    s.line(TAN[3],29,70,30,73,30,75)
    s.dot(TAN[4],34,69)
    # Opposing fingers strike across the treble strings.
    s.shape(COPPER[0],61,55,66,51,76,56,78,61,72,64,65,62)
    s.shape(COPPER[2],62,55,66,52,73,56,75,60,70,60)
    s.line(OLD[3],67,52,72,55,74,59)
    s.line(OLD[2],62,54,67,55,70,59)
    s.shape(TAN[0],57,58,64,54,70,56,72,61,68,65,65,64,64,61,62,65,
            59,64,59,61,56,63,54,62)
    s.shape(TAN[2],57,59,64,55,69,56,71,60,68,64,66,63,65,59,61,61,60,64,
            59,61,56,62)
    s.line(TAN[3],56,61,60,58,65,56,68,56)
    s.line(TAN[3],60,63,62,59,65,58)
    s.line(TAN[3],66,59,68,61,68,63)
    s.line(TAN[4],60,58,64,56)
    s.dot(TAN[4],56,61)
    s.dot(LAMP,60,64)
    s.paint(c,front=True)


def xiwangmu(c: PixelCanvas) -> None:
    """西王母. Phoenix diadem, lotus silk, flat peach and cloud-banner grasp."""
    s = Detail()
    # The diadem spreads along the surviving crest. Leave the face clear.
    for side in (-1,1):
        x=lambda u:47+side*u
        s.line(OLD[1],x(1),21,x(6),23,x(10),21,x(13),16)
        s.line(GOLD[3],x(4),22,x(8),21,x(12),17,x(14),14)
        s.line(OLD[1],x(2),24,x(9),25,x(13),22,x(15),19)
        s.line(GOLD[3],x(2),23,x(9),24,x(13),21,x(16),18)
        s.line(GOLD[2],x(2),20,x(7),19,x(11),15,x(14),9)
        s.line(GOLD[4],x(6),18,x(9),16,x(13),10)
        s.line(GOLD[2],x(6),24,x(16),24,x(17),22,x(14),22)
        s.line(OLD[3],x(13),24,x(14),33)
        s.line(OLD[2],x(16),24,x(16),31)
        s.bead(x(16),32,PINK)
        s.bead(x(13),35,JADE)
        s.bead(x(7),25,GOLD)
        s.bead(x(12),15,RED)
        s.bead(x(21),8,PINK)
        s.line(PINK[3],x(11),32,x(12),38)
        s.dot(LAMP,x(12),39)
        s.line(AZURE,x(10),40,x(11),46,x(15),49)
    s.line(OLD[1],37,27,57,27)
    s.line(GOLD[3],38,26,56,26)
    s.jewel(47,24,RED)
    s.line(GOLD[2],45,21,47,15,49,21)
    s.line(OLD[4],46,18,48,18)
    s.shape(PINK[2],42,8,46,11,47,6,49,11,52,9,50,13,47,14,44,13)
    s.bead(47,12)
    # Neck cord, seed pearls and a small pendant.
    s.line(PINK[1],39,50,46,54,53,51)
    s.line(OLD[2],41,51,46,56,54,51)
    s.line(PINK[3],39,53,45,61)
    s.line(PINK[1],56,50,46,66,44,67)
    s.line(OLD[3],57,53,46,70)
    s.bead(47,57,JADE)
    for x,y in ((37,54),(40,58),(53,60),(56,56),(50,64),(47,69)):
        s.dot(IVORY[4],x,y)
    # Folded apricot overgown and embroidered phoenix tails.
    s.shape(PINK[1],36,79,59,79,63,85,56,83,45,88,35,86,31,83)
    s.shape(PINK[2],36,80,57,80,61,83,53,82,44,86,35,84)
    s.line(GOLD[3],33,83,43,87,55,83,60,83)
    s.line(OLD[1],36,77,42,79,54,79,58,77)
    s.jewel(47,79)
    s.line(OLD[3],44,82,42,87,44,92,49,94,54,91,54,86)
    s.bead(48,94,JADE)
    s.line(PINK[1],46,95,44,102,45,110)
    s.line(GOLD[3],48,96,47,100,48,107)
    s.line(PINK[3],50,96,52,101,56,107)
    s.line(PINK[4],50,97,51,101,53,103)
    for side in (-1,1):
        x=lambda u:47+u*side
        s.line(PINK[1],x(10),85,x(14),97,x(21),111)
        s.line(OLD[3],x(11),85,x(15),97,x(23),111)
        s.line(GOLD[2],x(14),88,x(19),100,x(24),106)
        s.line(PINK[4],x(8),88,x(10),95,x(15),102)
        s.line(GOLD[3],x(7),92,x(8),98,x(13),104,x(14),110)
        s.line(PINK[3],x(8),101,x(10),104,x(10),108,x(8),106)
        s.dot(GOLD[4],x(17),98)
        s.bead(x(14),94,OLD)
    s.line(PINK[1],32,57,34,72,31,75,19,79)
    s.line(OLD[3],31,61,32,72,24,76,19,77)
    s.line(GOLD[2],58,57,62,60,62,73,68,76)
    s.line(GOLD[1],60,59,65,66,65,74,70,78)
    s.line(GOLD[3],62,72,64,74,69,76)
    s.line(OLD[3],57,56,60,59,60,70,63,74)
    s.paint(c)
    # Pearl-white cloud boundary flag. The same two spirals and side cords
    # appear on the full-size weapon.
    s = Detail()
    s.line(SILVER[1],71,24,84,20)
    s.line(GOLD[3],71,25,84,21)
    s.line(IVORY[4],71,27,83,23)
    s.line(SILVER[1],72,41,76,39,78,37,82,37,84,39)
    s.line(IVORY[4],71,40,74,39,78,36,82,36,84,38)
    s.line(OLD[2],72,38,75,37,77,33,80,32,82,34,80,36,78,35)
    s.line(GOLD[4],74,36,76,32,80,31)
    s.line(IVORY[4],73,51,78,54,84,53)
    s.line(OLD[2],72,53,80,60,84,55)
    s.line(OLD[3],74,52,80,58,84,54)
    s.line(OLD[1],85,15,85,54)
    s.line(GOLD[3],86,19,86,49)
    s.line(OLD[1],84,69,84,111)
    s.line(GOLD[3],85,74,85,109)
    for y in (17,48,78,96):
        s.line(OLD[1],83,y,88,y)
        s.line(GOLD[3],84,y-1,88,y-1)
    # Forearm under the wand.
    s.shape(GOLD[0],63,58,73,59,82,64,81,71,74,77,72,81,65,72)
    s.shape(GOLD[2],64,58,74,60,81,65,79,70,71,78,66,71)
    s.shape(GOLD[3],65,60,72,61,75,64,68,70)
    s.line(GOLD[4],67,60,74,61,78,63)
    s.line(PINK[1],72,73,76,66,78,62)
    s.line(PINK[3],73,74,77,66,79,63)
    s.shape(PALE[0],78,65,83,61,86,62,89,64,88,69,85,71,82,69,78,69)
    s.shape(PALE[2],79,65,83,62,86,63,88,65,87,69,84,70,82,68,79,68)
    s.line(PALE[4],80,65,84,63,86,64)
    s.line(PALE[1],84,66,88,65)
    s.line(PALE[4],84,67,87,66)
    s.line(PALE[1],85,68,87,68)
    # Broad velvety peach, two lobes cupped in a palm.
    s.shape(PINK[1],10,50,13,45,19,43,21,40,24,44,28,46,31,52,29,58,24,61,19,62,13,59)
    s.shape(PINK[2],11,50,14,46,19,44,21,41,24,45,28,47,30,51,28,57,22,60,15,58,12,55)
    s.shape(PINK[3],12,51,15,46,20,44,21,42,23,46,20,54,16,57,13,55)
    s.shape("#ffe5b5",13,52,15,48,19,45,17,53,15,56)
    s.line(PINK[1],22,46,24,50,23,55,20,59)
    s.line(PINK[3],24,47,27,50,27,54)
    s.line(PINK[4],14,51,16,47,19,46)
    s.dot(LAMP,15,48)
    s.shape(JADE[1],7,55,15,58,20,61,28,57,33,54,31,60,27,62,18,63,13,61)
    s.line(JADE[3],10,57,16,59,19,61)
    s.line(JADE[3],22,61,28,60,31,57)
    s.line(JADE[2],14,61,23,62)
    s.shape(PALE[0],11,62,19,64,26,63,29,61,30,63,27,66,26,72,21,72,20,68,14,66)
    s.shape(PALE[2],12,63,20,65,25,64,29,62,27,65,25,67,25,71,22,71,21,67,15,65)
    s.line(PALE[4],13,63,18,65,23,65,28,63)
    s.line(PALE[0],23,65,25,64,26,62)
    s.line(PALE[3],23,64,24,63,25,62)
    s.line(PALE[2],15,65,18,66)
    s.line(PALE[3],22,67,23,70)
    s.line(GOLD[1],20,70,27,70)
    s.line(GOLD[3],20,69,27,69)
    s.bead(23,70,JADE)
    s.paint(c,front=True)


def xingtian(c: PixelCanvas) -> None:
    """刑天. The face belongs to the chest. Its flame-lit contours follow
    the two pectorals and taper inward to a fanged mouth above the belt.
    """
    s = Detail()
    # A collar of battered bronze, set against rising neck fire.
    s.shape(COPPER[0],32,31,41,34,50,35,58,33,66,31,62,37,50,41,35,37)
    s.line(OLD[2],33,31,43,35,52,36,60,34,65,31,width=2)
    s.line(OLD[4],35,32,46,35,55,35,63,32)
    s.line(OLD[3],38,37,49,40,59,37)
    s.jewel(49,38,EMBER)
    for sign in (-1,1):
        x=lambda u:49+u*sign
        s.line(EMBER[1],x(13),32,x(14),27,x(17),23,x(15),18)
        s.line(EMBER[2],x(12),32,x(11),28,x(15),24)
        s.dot(EMBER[3],x(14),20)
        s.dot(HEAT,x(16),15)
        s.line(TITAN[1],x(22),39,x(15),38,x(10),40,x(4),44)
        s.line(TITAN[4],x(20),37,x(16),37,x(12),38)
        s.line(TITAN[2],x(2),45,x(3),55,x(1),60)
        s.line(TITAN[1],x(17),57,x(10),59,x(4),57,x(1),59)
        s.line(TITAN[3],x(15),58,x(10),60,x(5),58)
        s.line(TITAN[0],x(18),60,x(15),66,x(17),73)
        s.line(TITAN[2],x(16),61,x(13),63,x(8),62)
        s.line(TITAN[2],x(15),77,x(11),80,x(8),81)
        s.line(TITAN[1],x(18),40,x(14),43,x(7),44)
        s.shape(RED[1],x(19),41,x(15),47,x(6),50,x(10),46,x(15),44)
        s.line(EMBER[2],x(16),44,x(14),46,x(7),48)
        s.line(EMBER[3],x(12),46,x(6),48)
        s.shape(INK,x(18),47,x(11),48,x(4),52,x(9),55,x(15),53)
        s.shape(EMBER[1],x(17),48,x(11),49,x(5),52,x(10),54,x(15),52)
        s.line(EMBER[2],x(16),48,x(12),50,x(7),52,x(10),53)
        s.line(EMBER[3],x(13),50,x(10),51,x(8),52)
        s.dot(LAMP,x(10),51)
        s.line(TITAN[1],x(18),53,x(14),56,x(8),56)
        s.line(EMBER[2],x(3),58,x(6),62,x(8),61)
        # Shoulder straps wrap around the deltoids instead of extending
        # the apparent width of the face on the chest.
        s.shape(COPPER[0],x(22),32,x(29),36,x(24),42,x(21),52,x(18),47,x(19),38)
        s.shape(COPPER[2],x(22),33,x(27),36,x(22),43,x(20),48,x(20),39)
        s.line(OLD[3],x(22),33,x(20),37,x(20),43)
        s.bead(x(23),37,OLD)
        s.line(TITAN[1],x(14),60,x(10),64,x(6),63)
        s.line(TITAN[3],x(16),63,x(15),69,x(13),73)
        s.line(TITAN[1],x(14),67,x(18),63)
        s.line(TITAN[1],x(12),78,x(17),73)
        s.line(TITAN[2],x(10),81,x(16),78)
    # Teeth project inward from the contours of the mouth.
    s.shape(TITAN[0],34,67,40,63,49,66,57,63,64,66,61,74,57,79,50,81,40,79)
    s.shape(INK,35,68,41,65,49,67,57,65,63,67,58,78,49,80,41,77)
    s.shape(RED[1],39,72,44,69,49,70,55,68,60,70,56,76,50,78,42,76)
    s.shape(RED[2],41,76,45,72,52,72,57,75,51,77,45,77)
    s.line(EMBER[2],44,75,49,74,55,75)
    s.line(EMBER[3],47,75,51,75)
    for x,y,size in ((37,67,5),(41,66,4),(45,67,2),(50,68,2),(54,66,4),(59,66,5)):
        s.shape(OLD[3],x-1,y,x+2,y,x+(1 if x<48 else 0),y+size)
        s.line(IVORY[4],x,y,x,y+size-2)
    for x in (42,46,53,56):
        s.line(OLD[3],x,77,x+(1 if x<48 else -1),74)
        s.dot(IVORY[4],x,75)
    s.line(TITAN[3],37,65,41,63,46,64)
    s.line(TITAN[2],52,64,56,63,60,64)
    # Kilt, broad belt, and a lightning-cracked waist plate.
    s.shape(RED[1],36,89,59,89,66,111,58,109,57,111,48,110,43,111,39,108,32,111)
    s.shape(RED[2],40,91,52,91,58,108,49,104,46,109,41,102,36,105)
    s.line(COPPER[0],32,83,40,84,57,84,65,82,width=3)
    s.line(OLD[3],31,83,42,84,58,84,66,82)
    s.line(COPPER[0],28,89,43,90,60,90,68,88,width=2)
    for x in (32,39,59,66):
        s.shape(COPPER[1],x-3,84,x+3,84,x+2,90,x-2,90)
        s.bead(x,86,OLD)
    for i in range(3):
        y=94+i*5
        s.line(RED[0],41-i,y,47,y+3,55+i,y)
        s.line(EMBER[2],42-i,y,47,y+2,54+i,y)
        s.line(COPPER[1],62+i,y+3,69+i,y)
        s.line(OLD[2],62+i,y+2,68+i,y)
        s.dot(GOLD[3],64+i,y+1)
    s.oval(COPPER[0],42,81,56,94)
    s.oval(OLD[2],43,82,55,92)
    s.oval(COPPER[1],45,83,53,91)
    s.jewel(49,87,EMBER)
    s.paint(c)
    # Foreground shield, the same taotie brow as on the battle prop.
    s = Detail()
    s.line(COPPER[0],4,47,25,44,27,86,16,101,5,92,4,47,width=2)
    s.line(OLD[3],5,47,24,45,25,61)
    s.line(OLD[2],5,48,6,89,16,99,26,85,26,74)
    s.shape(HAIR,7,62,24,60,25,84,17,95,8,87)
    s.shape(COPPER[1],7,62,15,64,23,60,22,69,16,72,9,69)
    s.line(OLD[3],7,62,15,65,23,61)
    s.line(COPPER[2],9,65,15,68,22,64)
    for x in (12,20):
        s.line(RED[2],x-2,71,x+2,72,width=2)
        s.dot(HEAT,x,71)
    s.line(OLD[2],15,64,16,77,width=3)
    s.line(GOLD[3],15,66,16,75)
    s.line(OLD[2],9,74,13,77,16,76,19,77,23,73)
    s.line(COPPER[1],9,77,13,82,20,81,23,76,width=2)
    s.line(OLD[3],10,78,14,80,20,80,22,77)
    s.line(IVORY[3],12,79,13,83)
    s.line(IVORY[3],20,79,19,83)
    s.line(OLD[2],12,85,16,90,22,83)
    s.line(GOLD[3],15,86,16,87,19,85)
    for x,y in ((7,48),(21,46),(7,58),(25,58),(7,85),(25,83),(16,98)):
        s.bead(x,y,OLD)
    # Burning axe, hand and opposing thumb on the shaft.
    s.line(OLD[1],67,9,77,12,83,9,90,17)
    s.line(EMBER[2],72,9,81,12,83,18,88,23)
    s.line(EMBER[3],83,14,84,18,87,20)
    s.line(EMBER[2],76,37,82,33,85,36,89,33)
    s.line(EMBER[3],77,37,81,34)
    s.line(COPPER[1],81,46,86,40,90,24,87,14,width=2)
    s.line(EMBER[2],82,45,87,38,89,31)
    s.oval(COPPER[0],74,20,85,30)
    s.oval(OLD[2],75,21,84,29)
    s.jewel(79,25,EMBER)
    s.line(OLD[1],75,42,73,83,71,107)
    s.line(GOLD[3],76,44,74,80)
    for y in (50,54,75,79,97,100):
        x=76 if y<80 else 74
        s.line(COPPER[0],x-3,y,x+4,y+2,width=3)
        s.line(OLD[2],x-3,y-1,x+3,y+1)
        s.dot(GOLD[3],x-2,y-1)
    s.shape(TITAN[0],72,61,77,57,82,59,85,65,81,72,75,72,72,69)
    s.shape(TITAN[2],74,61,78,58,82,60,83,66,80,71,76,71,73,67)
    for x,y in ((74,61),(74,64),(74,67)):
        s.line(TITAN[1],x,y+1,x+5,y+2)
        s.line(TITAN[3],x,y,x+5,y+1)
        s.dot(TITAN[4],x+1,y)
    s.line(TITAN[0],83,62,81,60,77,63,79,66,82,65)
    s.line(TITAN[3],82,61,78,63,80,65)
    s.paint(c,front=True)


def yuanshi(c: PixelCanvas) -> None:
    """元始天尊. Three jade beads, a cloud sceptre and the Pangu pennant."""
    s = Detail()
    # Veined crown with a trinity of set stones above the original brow.
    s.line(OLD[1],38,25,43,24,49,17,56,24,60,25)
    s.line(GOLD[3],38,24,43,23,49,16,55,23,60,24)
    s.line(OLD[1],40,26,58,26)
    s.line(GOLD[3],42,25,56,25)
    s.line(GOLD[4],46,19,49,14,52,19)
    s.jewel(49,22)
    for sign in (-1,1):
        x=lambda u:49+u*sign
        s.bead(x(8),23,JADE)
        s.line(OLD[3],x(10),25,x(12),27,x(13),36)
        s.line(GOLD[2],x(12),24,x(15),22,x(14),20)
        s.bead(x(13),36)
        s.line(IVORY[3],x(10),33,x(11),41,x(14),46,x(15),52)
        s.line(IVORY[1],x(10),39,x(11),45,x(14),51)
        s.line(IVORY[4],x(12),44,x(15),48)
        s.line(IVORY[1],x(6),49,x(7),58,x(10),65,x(9),70)
        s.line(IVORY[3],x(5),49,x(6),58,x(8),64,x(8),66)
        s.line(OLD[2],x(17),56,x(21),61,x(21),70)
        s.line(IVORY[3],x(15),54,x(20),59,x(20),64)
    # Give the centre of the beard a silver edge, away from the jade.
    s.line(IVORY[1],46,56,47,63,50,70,51,75)
    s.line(IVORY[3],47,52,49,60,54,68,54,70)
    s.line(IVORY[4],48,50,49,57)
    s.line(IVORY[2],52,56,54,63,58,68)
    # Long, asymmetrical water-and-cloud brocade.
    s.shape(INDIGO[1],37,79,59,79,64,83,52,86,41,85,34,83)
    s.line(OLD[3],34,79,43,81,58,81,64,79)
    s.line(OLD[2],35,83,48,85,60,84,65,82)
    s.jewel(49,82)
    s.line(OLD[3],45,85,42,94,43,98,48,101,55,97,56,90)
    s.line(CELADON[2],55,84,60,97,65,101,69,109)
    s.line(JADE[1],56,84,62,96,68,102,71,109)
    s.line(JADE[3],57,84,63,96)
    s.line(IVORY[4],34,86,30,97,29,104)
    s.line(IVORY[1],38,86,35,98,32,104)
    s.line(OLD[2],27,105,31,103,35,103,39,100)
    s.line(OLD[3],31,104,37,105,38,107,35,108)
    s.bead(48,101,JADE)
    s.line(OLD[3],48,103,51,108,51,111)
    s.line(IVORY[3],46,103,45,109)
    s.paint(c)
    s = Detail()
    # The pennant carries a sharp axial rift between two opposed arcs.
    s.shape(INDIGO[1],17,15,32,19,31,49,24,66,18,56)
    s.line(OLD[3],17,16,32,20,31,50,24,64)
    s.line(INDIGO[3],19,19,20,54,23,60)
    s.line(OLD[2],21,21,29,23)
    s.line(OLD[3],21,24,28,26)
    s.line(OLD[3],25,28,22,31,20,37,21,42,24,45)
    s.line(JADE[3],27,30,30,33,30,39,27,43)
    s.line(JADE[2],26,29,25,34,24,38,25,44)
    s.line(GOLD[4],25,33,23,36,27,39,25,41)
    s.line(OLD[3],22,48,28,50)
    s.line(OLD[2],22,51,26,53)
    s.bead(24,56)
    s.dot(LAMP,24,35)
    for y in (10,57,73,85,100):
        s.line(OLD[0],11,y+1,16,y+1)
        s.line(OLD[3],11,y,16,y)
        s.dot(GOLD[4],12,y)
    s.shape(CELADON[1],14,70,19,66,25,73,31,63,31,74,17,81)
    s.line(CELADON[2],17,74,21,70,24,75,30,69)
    s.line(OLD[3],17,76,21,72,21,69)
    s.line(OLD[2],16,74,20,71,20,68)
    s.grasp(14,66,TAN,-1)
    # Lobed, translucent head of the ruyi and a pierced setting.
    s.shape(JADE[0],71,17,75,15,76,11,81,10,84,13,89,13,91,16,90,21,86,24,78,23,74,23)
    s.shape(JADE[2],72,18,76,16,77,12,81,11,85,15,88,14,90,17,89,20,
            85,23,80,21,76,22)
    s.line(JADE[4],73,17,76,17,78,13,81,12,84,15,88,15)
    s.line(JADE[3],73,19,76,20,78,18,76,17)
    s.line(JADE[3],83,18,85,20,88,19,88,17,86,17)
    s.line(GOLD[3],76,22,81,21,85,23,88,22)
    s.bead(81,17,OLD)
    s.line(JADE[3],83,24,85,33,84,47,82,54)
    s.line(JADE[0],87,26,89,34,88,45)
    s.bead(86,30)
    s.bead(84,48)
    s.bead(79,62)
    s.grasp(76,70,TAN)
    s.line(OLD[2],68,68,70,75,72,77)
    s.line(OLD[3],67,69,69,75)
    s.paint(c,front=True)



def sun_wukong(c: PixelCanvas) -> None:
    """金箍棒. Match both rings and the red lacquer of the battle prop."""
    s = Detail()
    s.line(GOLD[1],36,24,39,27,44,26,46,22,49,20,52,24,56,26,59,24)
    s.line(GOLD[3],36,23,39,25,43,24,46,21,48,19,52,22,56,24,59,23)
    s.line(GOLD[2],43,23,47,17,49,17,53,23)
    s.line(GOLD[4],41,23,45,20,47,17)
    s.jewel(48,24,LACQUER)
    s.line(GOLD[3],34,21,37,23,37,26)
    s.line(GOLD[3],61,21,59,24,59,26)
    s.line(FUR[1],32,36,34,39,33,41,37,40)
    s.line(FUR[3],35,35,37,39,37,42,40,43)
    s.line(FUR[3],57,39,59,37,60,34)
    s.line(RED[0],32,56,40,64,47,69,56,78)
    s.line(RED[3],35,57,43,65,53,73,57,77)
    s.line(OLD[2],27,81,36,82,57,82,63,81)
    s.line(GOLD[3],33,79,43,80,54,80,62,79)
    s.jewel(47,81,LACQUER)
    s.paint(c)

    s = Detail()
    s.line(RED[0],19,45,77,62,width=8)
    for i,col in enumerate((RED[2],LACQUER[4],RED[3],RED[2],RED[2],RED[1]),-3):
        s.line(col,19,45+i,76,61+i)
    for x,y in ((37,50),(41,51),(46,53),(51,54),(56,55)):
        s.line(RED[1],x-1,y,x+1,y+1,x,y+2)
        s.dot(GOLD[2],x,y+1)
    for x,y in ((4,41),(8,42),(13,44),(24,47),(29,48),
                (64,58),(69,59),(81,63),(87,64),(92,66)):
        s.line(GOLD[0],x,y+4,x+2,y-4,width=3)
        s.line(GOLD[2],x,y+4,x+2,y-4,width=2)
        s.line(GOLD[3],x,y+1,x+2,y-4)
        s.dot(GOLD[4],x+1,y-2)
    s.line(GOLD[2],10,42,11,44,13,42)
    s.line(GOLD[2],83,64,85,65,86,63)
    # Raised vambraces tuck beneath the two hands.
    s.line(OLD[0],21,54,28,49,31,50,31,54,25,58)
    s.line(GOLD[3],21,52,28,48,31,50)
    s.line(OLD[2],23,54,28,51,30,52)
    s.line(GOLD[3],24,55,28,52)
    s.line(OLD[0],63,61,65,66,70,67,74,64)
    s.line(GOLD[2],65,61,67,65,71,65)
    s.line(GOLD[3],67,61,69,64,72,64)
    s.grip(19,45,FUR,-1)
    s.grip(75,61,FUR)
    s.paint(c,front=True)


def nezha(c: PixelCanvas) -> None:
    s = Detail()
    for x,side in ((35,-1),(57,1)):
        s.line(RED[0],x+side*4,25,x+side,26,x,30)
        s.line(RED[3],x+side*4,24,x+side,25,x,28)
        s.bead(x+side,26)
        s.line(LACQUER[4],x+side,28,x+side*3,29,x+side*3,32)
    s.line(RED[0],36,75,41,78,49,77,52,74)
    s.line(RED[3],37,74,42,77,48,76,52,73)
    s.paint(c)

    s = Detail()
    # Groove in the spear blade carries the red tassel up to the tip.
    s.line(SILVER[1],78,23,84,15,90,9)
    s.line(SILVER[4],80,23,85,16,91,9)
    s.line(EMBER[3],82,21,84,18)
    s.line(GOLD[1],74,25,80,29)
    s.line(GOLD[3],75,24,81,28)
    s.bead(79,28,LACQUER)
    s.line(RED[1],79,28,83,33,84,39,82,43)
    s.line(RED[3],80,28,84,33,85,37)
    s.line(HEAT,83,30,86,35)
    s.line(GOLD[2],30,110,64,52)
    s.line(GOLD[3],43,85,51,71)
    s.line(OLD[1],71,31,76,34)
    s.line(GOLD[3],72,30,76,33)
    s.line(GOLD[2],59,53,64,56)
    s.line(OLD[1],59,54,63,57)
    # Let the rim of the ring pass behind the knuckles.
    s.line(GOLD[3],6,43,10,39,15,38,20,39,22,41)
    s.line(GOLD[4],6,45,8,42,12,40)
    s.line(OLD[1],5,49,9,53,12,53)
    s.line(GOLD[3],6,49,9,52,13,52)
    s.grip(18,54,TAN,-1)
    s.grasp(67,45,TAN)
    s.line(OLD[2],23,50,25,55,24,58)
    s.line(GOLD[3],24,50,26,54,26,57)
    s.paint(c,front=True)


def yang_jian(c: PixelCanvas) -> None:
    s = Detail()
    s.line(SILVER[1],43,24,49,23,53,17,57,23,61,24)
    s.line(SILVER[3],44,23,49,22,52,18,53,14)
    s.line(SILVER[2],54,16,56,20,60,22)
    s.bead(53,22,LACQUER)
    s.line(SILVER[3],30,66,31,69,38,72,44,72)
    s.line(SILVER[1],31,71,36,74,42,75)
    s.line(SILVER[3],57,72,62,70,65,67)
    s.paint(c)
    s = Detail()
    # The hound's fur is dark. Keep the single white fang above the collar.
    s.line(SLATE,15,70,16,77,14,72,14,80,10,77)
    s.line(AZURE,17,74,22,78,25,80,29,80,33,82)
    s.line(SLATE,22,81,30,83,32,85)
    s.line(SLATE,18,81,14,85,14,90,11,88,12,93)
    s.line(HAIR,28,87,32,86,34,85)
    s.line(SILVER[3],37,86,37,88)
    s.line(RED[2],25,79,28,79)
    s.dot(HEAT,27,79)
    s.bead(18,96,JADE)
    s.line(SILVER[1],80,31,80,23,82,19,84,24,83,32)
    s.line(SILVER[4],81,26,81,24,82,21,83,24)
    s.line(SKY[2],81,29,82,26,83,29,82,33)
    s.line(OLD[2],74,36,80,38,88,36)
    s.line(GOLD[4],74,35,80,37,87,35)
    s.jewel(81,37,SKY)
    for x,y in ((81,44),(80,58),(79,89),(79,96)):
        s.line(OLD[0],x-3,y+1,x+3,y+1)
        s.line(GOLD[3],x-3,y,x+3,y)
        s.dot(GOLD[4],x-1,y)
    s.line(OLD[1],70,52,73,60,76,60)
    s.line(GOLD[3],71,51,74,58,77,58)
    s.grasp(80,51,SILVER)
    s.paint(c,front=True)



def pangu(c: PixelCanvas) -> None:
    """Both arms now bear the axe. Its blade shares the combat star paths."""
    s = Detail()
    s.line(TITAN[1],15,61,15,68,18,71)
    s.line(TITAN[3],18,56,18,62,16,67)
    s.line(TITAN[1],33,59,30,66,26,69)
    s.line(TITAN[3],29,63,33,57)
    s.line(TITAN[4],18,57,18,60)
    s.line(TITAN[4],22,75,17,72,15,73)
    s.line(OLD[1],26,89,37,88,62,88)
    s.line(GOLD[3],36,87,49,87,61,86)
    s.line(OLD[1],31,92,42,93,56,92,65,90)
    s.jewel(46,89,LACQUER)
    s.line(SLATE,11,46,17,39,24,39,30,35)
    s.line(AZURE,15,38,23,35,29,31)
    s.line(SLATE,16,49,23,47,26,42)
    s.line(SLATE,37,44,40,45,43,52,43,58)
    s.line(AZURE,46,45,49,52,48,60)
    s.paint(c)

    s = Detail()
    night, rain, mirror = "#1e3a50","#28617a","#5fbece"
    s.shape(night,62,26,69,17,80,13,89,10,91,29,85,45,76,48,67,40)
    s.shape(rain,64,25,74,14,88,7,84,14,71,22)
    s.shape(mirror,71,15,78,11,88,6,82,13,77,12)
    s.shape(rain,73,26,85,17,89,15,87,28,80,23)
    s.shape(rain,65,31,83,32,89,37,80,36,75,43)
    s.line(JADE[3],69,17,73,13,85,8)
    s.line(CELADON[1],80,14,73,23,81,19)
    s.line(mirror,70,27,76,21,78,23,84,18,88,19)
    s.line(mirror,72,31,79,36,82,35,85,40)
    s.line(mirror,71,34,72,39,76,39,81,44)
    s.line(HEAT,73,26,76,22,78,24,81,21)
    s.line(GOLD[3],72,31,79,36,82,35)
    s.line(GOLD[3],89,9,91,24,89,35,84,46)
    s.line(OLD[2],63,25,68,24,76,28,73,34,65,36,61,31,63,25)
    s.jewel(69,30,JADE)
    # Keep the central shaft contiguous where it crosses the beard.
    s.line(OLD[0],31,79,64,37,width=7)
    s.line(COPPER[2],31,79,64,37,width=5)
    s.line(OLD[1],7,110,63,38)
    s.line(GOLD[3],6,108,59,41)
    for x,y in ((12,103),(18,95),(36,72),(40,67),(52,52),(63,37)):
        s.line(OLD[0],x-3,y-2,x+3,y+2,width=3)
        s.line(OLD[2],x-3,y-2,x+3,y+2)
        s.line(GOLD[3],x-3,y-3,x,y-1)
    # Upper hand is 11 pixels nearer the shaft than in the original pose.
    s.shape(TITAN[0],59,40,69,42,75,45,76,51,73,54,67,51,59,49)
    s.shape(TITAN[2],60,41,69,43,74,46,75,51,72,52,67,49,60,48)
    s.line(TITAN[3],62,42,69,44,72,46)
    s.line(OLD[0],69,43,65,50,width=3)
    s.line(OLD[2],69,43,65,50)
    s.line(GOLD[3],68,43,66,46)
    s.grasp(59,43,TITAN,-1)
    s.line(OLD[0],20,84,24,76,width=3)
    s.line(OLD[2],20,84,24,76)
    s.line(GOLD[3],20,81,23,76)
    s.grasp(29,81,TITAN)
    s.paint(c,front=True)


def hou_yi(c: PixelCanvas) -> None:
    """Sun bow with a thumb draw and one continuous string at the nock."""
    s = Detail()
    s.line(LACQUER[2],23,56,33,50,37,49)
    s.line(RED[3],19,54,23,51,29,49)
    s.line(RED[0],19,62,13,71,11,80)
    s.line(RED[2],22,64,19,72,10,84,6,96)
    s.line(RED[3],9,85,6,95,6,102)
    s.line(OLD[1],30,72,40,74,53,71)
    s.line(OLD[3],30,73,39,75,53,72)
    s.paint(c)

    s = Detail()
    for x,y,side in ((67,18,1),(74,29,1),(77,37,1),
                     (77,72,-1),(74,80,-1),(68,89,-1)):
        s.line(OLD[0],x-3,y+side*2,x+3,y-side*2,width=3)
        s.line(OLD[2],x-3,y+side*2,x+3,y-side*2)
        s.line(GOLD[3],x,y-side,x+3,y-side*3)
    s.line(GOLD[3],65,14,73,23,78,34,81,43)
    s.line(RED[3],73,82,68,90,59,100)
    s.line(GOLD[2],70,81,65,88,58,95)
    s.line(HEAT,44,49,41,58,58,101)
    s.line(GOLD[3],39,57,72,50)
    s.line(OLD[1],72,51,73,58,70,60)
    s.line(GOLD[3],71,51,72,58)
    s.grasp(80,55,TAN)
    # The nock rests between a bent thumb and forefinger, not inside a fist.
    s.shape(TAN[0],35,56,40,53,44,52,47,55,46,58,44,59,43,63,37,64,33,62)
    s.shape(TAN[2],35,57,40,54,44,53,46,55,44,57,42,58,42,62,38,63,34,62)
    s.line(TAN[3],36,57,40,54,44,54,45,55)
    s.line(TAN[1],39,57,42,57,42,56,45,56)
    s.line(TAN[0],36,60,40,58,43,59)
    s.line(TAN[3],35,59,39,58,42,58,44,56)
    s.line(GOLD[3],43,58,44,55)
    s.line(TAN[1],38,62,40,60,42,61)
    s.line(OLD[0],31,54,32,61,34,64,width=3)
    s.line(GOLD[3],31,54,32,61,34,64)
    s.line(RED[1],85,49,89,47,92,46)
    s.line(HEAT,84,48,94,45)
    s.paint(c,front=True)


def tongtian(c: PixelCanvas) -> None:
    s = Detail()
    s.line(INDIGO[0],35,55,31,66,32,74)
    s.line(VIOLET[3],33,57,30,67,30,70)
    s.line(OLD[2],18,81,27,77,33,71)
    s.line(OLD[3],19,82,26,79)
    s.line(VIOLET[3],69,52,75,65,78,72)
    s.line(INDIGO[3],67,56,72,66,74,73)
    s.line(OLD[2],38,22,45,21,49,16,53,21,60,22)
    s.line(GOLD[3],40,23,46,22,49,18,52,22,59,23)
    s.line(GOLD[3],42,17,46,19,49,15,53,19,57,17)
    s.jewel(49,22,VIOLET)
    s.paint(c)

    s = Detail()
    s.line(IVORY[1],20,66,23,60,30,60,33,65)
    s.line(OLD[3],21,67,23,62,30,62)
    s.line(OLD[2],22,68,24,64,30,64)
    s.seal(26,58,PALE)
    s.line(VIOLET[3],24,43,25,46)
    s.dot(LAMP,25,47)
    s.line(JADE[0],17,108,62,79)
    s.line(JADE[4],18,107,57,81)
    s.line(OLD[2],54,71,56,76,61,80,66,85,71,86)
    s.line(GOLD[3],54,71,57,75,61,78,67,84,71,85)
    s.line(OLD[0],66,77,75,70,width=3)
    s.line(OLD[2],67,76,75,70)
    s.grip(67,76,PALE)
    s.bead(76,69,JADE)
    s.jewel(60,79,JADE)
    s.paint(c,front=True)



def nuwa(c: PixelCanvas) -> None:
    """女娲. Suspended pearls and a hand weaving the first stone."""
    s = Detail()
    for d in (-1,1):
        x=lambda n:48+d*n
        s.line(OLD[2],x(1),24,x(5),20,x(11),21,x(14),19,x(13),23,x(9),27)
        s.line(GOLD[3],x(2),24,x(7),22,x(11),23,x(13),21)
        s.line(GOLD[3],x(4),27,x(10),26,x(13),24)
        s.line(OLD[2],x(11),27,x(13),33,x(13),37)
        s.bead(x(13),38,JADE)
        s.line(OLD[3],x(11),27,x(15),30,x(15),33)
        s.bead(x(15),35,OLD)
        s.line(SLATE,x(9),33,x(10),40,x(13),47,x(15),49)
    s.jewel(48,25,JADE)
    s.line(IVORY[3],67,53,71,59,72,66,70,71)
    s.line(OLD[3],56,65,59,74,61,74)
    s.line(JADE[2],27,47,34,50,40,58)
    s.line(JADE[3],27,49,33,52,38,57)
    s.paint(c)

    s = Detail()
    s.line(OLD[1],20,46,24,42,28,43)
    s.line(GOLD[3],21,47,25,43,28,44)
    s.shape(PALE[0],15,35,18,35,21,38,24,37,25,40,23,44,18,44,15,42,13,39)
    s.shape(PALE[2],15,39,19,40,17,36,21,39,24,38,23,42,20,44,17,42)
    s.line(PALE[3],15,35,16,34,20,39,21,41)
    s.line(PALE[3],14,38,17,40,20,41)
    s.line(PALE[3],23,40,25,37)
    s.dot(LAMP,16,34)
    s.support(63,66,PALE,1)
    s.oval(JADE[1],59,56,67,64)
    s.oval(JADE[2],60,56,66,63)
    s.oval(JADE[3],60,57,65,61)
    s.line(JADE[4],60,60,61,58,63,57)
    s.dot(LAMP,62,58)
    s.paint(c,front=True)


def zhao_gongming(c: PixelCanvas) -> None:
    """Reflect the pearl on the dark gauntlet and near edge of the face."""
    s = Detail()
    s.line(OLD[1],35,21,43,22,49,16,54,22,62,21)
    s.line(GOLD[3],34,18,38,20,42,19,46,16,49,12,53,17,57,20,61,18)
    s.line(GOLD[4],37,21,42,21,47,17)
    s.line(OLD[3],39,24,46,23,49,21,54,24,60,23)
    s.line(GOLD[3],44,24,42,25,41,25)
    s.line(GOLD[3],54,24,56,25,57,25)
    s.jewel(49,21,SKY)
    s.line(SKY[1],36,34,35,40,32,46)
    s.line(SKY[2],35,39,34,43)
    s.line(SLATE,39,47,43,50,43,56,46,62)
    s.line(AZURE,48,44,47,48,49,58)
    s.line(SLATE,57,45,59,50,62,54)
    s.line(SLATE,36,66,43,72,55,72,61,67)
    s.line(AZURE,34,68,43,75,56,75,62,69)
    s.paint(c)

    s = Detail()
    s.line(OLD[2],24,60,26,63,26,67)
    s.line(OLD[3],23,60,25,64,25,67)
    s.line(SKY[3],22,58,25,62)
    s.support(17,63,DARK)
    s.line(SKY[3],11,61,14,63,17,63)
    s.line(SKY[2],21,60,22,62)
    s.line(IVORY[3],10,55,14,58,20,56)
    s.line(SKY[1],12,59,18,59,22,55)
    s.dot(LAMP,21,55)
    s.line(OLD[1],71,61,71,66,75,69)
    s.line(GOLD[3],72,60,72,64,75,67)
    s.grasp(78,66,DARK)
    s.line(OLD[3],76,62,80,63)
    s.line(OLD[2],73,67,76,70,80,71)
    for i in range(5):
        x,y = 79+2*i, 56-10*i
        s.line(OLD[2],x,y+3,x+1,y-2)
        s.line(GOLD[3],x-2,y-3,x+2,y-2)
    s.paint(c,front=True)
