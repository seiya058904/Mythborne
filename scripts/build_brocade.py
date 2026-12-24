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
PALE = ramp("skin_pale")
TITAN = ramp("titan_skin")
GOLD, OLD, COPPER = ramp("gold"), ramp("antique_gold"), ramp("bronze")
SILVER = ramp("silver")
CELADON, JADE = ramp("celadon"), ramp("jade")
PINK, IVORY = ramp("peach_pink"), ramp("white_robe")
RED, EMBER = ramp("crimson"), ramp("flame")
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
            (TAN+PALE+TITAN, MAT_FG_CLOTH if front else MAT_SKIN),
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
