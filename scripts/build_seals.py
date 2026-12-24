"""Pixel inlays for the five formation plates and their tactical miniatures."""
from __future__ import annotations

import math

from PIL import Image, ImageDraw

from build_armory import (BLADE_INKS, BRONZE, COPPER, CORAL, FLARE, GOLD, ICE, INK,
                          JADE, LACQUER, OCHRE, PEARL, PINE, RED, SCARLET, SNOW,
                          STEEL, SUN, Sprite, WATER, WINE)
from pixel_lib import XIANTIAN

TAU = math.tau
COLD = "#88dfff"
INK_BLUE = "#101331"
SAPPHIRE = "#305bb9"
AZURE = "#449fe8"


def radial(theta: float, radius: float, offset: float = 0, *, x: int = 64,
           y: int = 64) -> tuple[int,int]:
    c,s = math.cos(theta),math.sin(theta)
    return round(x+radius*c-offset*s),round(y+radius*s+offset*c)


def jewel(d: ImageDraw.ImageDraw, x: int, y: int, r: int, shade: str, light: str) -> None:
    d.polygon([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],shade,outline=INK_BLUE)
    d.line((x-r+1,y,x,y-r+1,x+r-1,y),light)
    d.line((x-r+2,y+1,x,y+r-1,x+r-2,y+1),shade)
    d.point((x-1,y),light)
    d.point((x,y-1),SNOW)


def taiji(d: ImageDraw.ImageDraw, x: int, y: int, r: int, pale: str, dark: str) -> None:
    d.ellipse((x-r,y-r,x+r,y+r),dark)
    d.pieslice((x-r,y-r,x+r,y+r),90,270,pale)
    h, k = r//2,max(1,r//7)
    for sign,col,dot in ((-1,pale,dark),(1,dark,pale)):
        q = y+sign*h
        d.ellipse((x-h,q-h,x+h,q+h),col)
        d.ellipse((x-k,q-k,x+k,q+k),dot)


def plate(count: int, under: str, rim: str, edge: str, nodes: int = 0) -> tuple[Image.Image,ImageDraw.ImageDraw]:
    image = Image.new("RGBA",(128,128))
    d = ImageDraw.Draw(image)
    d.ellipse((7,7,121,121),fill=(8,11,28,32))
    for r,col,width in ((57,under,3),(56,rim,1),(53,under,2),(52,edge,1)):
        d.ellipse((64-r,64-r,64+r,64+r),outline=col,width=width)
    for i in range(count):
        a = TAU*i/count
        d.line([radial(a,53),radial(a,59 if i%3 else 61)],edge if i%3==0 else rim)
        d.line([radial(a+.055,58),radial(a+.081,58)],under)
    for i in range(nodes):
        a = TAU*i/nodes
        jewel(d,*radial(a,56),5,under,edge)
    return image,d


def array_bagua() -> Image.Image:
    """Eight gold houses. The innermost line is the first line of each trigram."""
    image,d = plate(48,COPPER,SUN,GOLD,8)
    for r,col in ((26,SUN),(29,COPPER),(46,OCHRE),(49,GOLD)):
        d.line([radial((i+.5)*TAU/8,r) for i in range(9)],col)
    for i,code in enumerate(XIANTIAN):
        a = i*TAU/8 - math.pi/2
        d.line([radial(a+math.pi/8,26),radial(a+math.pi/8,49)],OCHRE)
        for k in range(3):
            r = 31+k*5
            for l,h in (((-9,9),) if code&(1<<k) else ((-9,-3),(3,9))):
                d.line([radial(a,r,l),radial(a,r,h)],COPPER,width=4)
                d.line([radial(a,r,l),radial(a,r,h)],SUN,width=2)
                d.line([radial(a,r+1,l),radial(a,r+1,h)],GOLD)
    d.ellipse((41,41,87,87),outline=OCHRE,width=2)
    d.ellipse((43,43,85,85),outline=GOLD)
    taiji(d,64,64,19,GOLD,INK_BLUE)
    d.arc((45,45,83,83),91,260,fill=FLARE,width=3)
    d.arc((45,45,83,83),-62,75,fill=ICE)
    return image


def array_sword() -> Image.Image:
    image,d = plate(32,"#7e1d43","#df3f48","#ff935c")
    for j in (0,1):
        for i in range(4):
            a = j*TAU/8+i*TAU/4
            d.line([radial(a,51),radial(a+TAU/4,51)],"#cd2d49")
            d.line([radial(a,46),radial(a+TAU/4,46)],"#ab2544")
    for i,(dark,shade,edge,bright,lit) in enumerate(BLADE_INKS.values()):
        a = i*TAU/4-math.pi/2
        def pts(*p: int) -> list[tuple[int,int]]:
            return [radial(a,r,k) for r,k in zip(p[::2],p[1::2])]
        d.line(pts(12,0,25,0),dark,width=6)
        d.line(pts(13,0,25,0),OCHRE,width=2)
        d.polygon(pts(19,0,27,-5,46,-4,61,0,46,4,27,5),shade,outline=INK)
        d.polygon(pts(24,0,27,-4,46,-3,60,0),edge)
        d.line(pts(22,0,27,-5,46,-4,61,0),bright)
        d.line(pts(25,4,46,3,60,0),bright)
        d.line(pts(22,0,59,0),lit)
        d.polygon(pts(19,0,18,-11,25,-7,24,0,25,7,18,11),COPPER,outline=SUN)
        d.line(pts(19,-10,23,-6,21,-1,23,6,19,10),GOLD)
        jewel(d,*radial(a,22),5,edge,lit)
        jewel(d,*radial(a+TAU/8,49),4,"#c84245",SUN)
    for r,col in ((13,SCARLET),(11,GOLD),(9,OCHRE)):
        d.line([radial(i*TAU/8,r) for i in range(9)],col)
    jewel(d,64,64,8,SCARLET,FLARE)
    return image


def array_liangyi() -> Image.Image:
    """Moon phases revolve around opposing ink-and-porcelain fish."""
    image,d = plate(48,SAPPHIRE,COLD,SNOW)
    for j in range(2):
        base = j*math.pi
        for shift,rim in ((0,COLD),(4,AZURE),(8,ICE)):
            points = [radial(base+t*.037,26+shift+t*.19) for t in range(75)]
            d.line(points,rim,width=2 if shift==0 else 1)
        for i in range(3):
            a = base+.45+i*1.08
            x,y = radial(a,43)
            d.ellipse((x-6,y-6,x+6,y+6),SNOW,outline=COLD)
            if i!=1:
                off = (1-2*j)*(1 if i==0 else -1)*3
                d.ellipse((x-5+off,y-5,x+5+off,y+5),INK_BLUE)
                d.point((x-2,y-3),COLD)
            else:
                d.arc((x-5,y-5,x+5,y+5),17,137,fill=ICE,width=2)
        for i in range(4):
            a = base+i*math.pi/4
            jewel(d,*radial(a,55),4,AZURE,SNOW)
    taiji(d,64,64,25,"#ddfcff","#10162f")
    d.arc((39,39,89,89),-89,91,fill=AZURE,width=2)
    d.arc((39,39,89,89),90,270,fill=SNOW,width=2)
    d.arc((52,40,76,64),-91,90,fill=COLD)
    d.arc((52,64,76,88),90,270,fill=AZURE)
    d.arc((42,42,86,86),-35,83,fill=SAPPHIRE)
    d.arc((42,42,86,86),121,242,fill=COLD)
    return image


def array_five_elem() -> Image.Image:
    """Outer and crossing paths show the generating and restraining cycles."""
    image,d = plate(45,PINE,JADE,WATER)
    nodes = ((JADE,PEARL),(SCARLET,"#ffb174"),(OCHRE,GOLD),("#818bc5",SNOW),(SAPPHIRE,COLD))
    for k in (1,2):
        for i in range(5):
            a,b = i*TAU/5-math.pi/2,(i+k)*TAU/5-math.pi/2
            d.line([radial(a,45),radial(b,45)],WATER if k==1 else GOLD,width=2 if k==1 else 1)
            d.line([radial(a,40),radial(b,40)],PINE if k==1 else OCHRE)
    for i,(shade,rim) in enumerate(nodes):
        a = i*TAU/5-math.pi/2
        x,y = radial(a,44)
        d.ellipse((x-9,y-9,x+9,y+9),INK_BLUE,outline=GOLD,width=2)
        d.ellipse((x-7,y-7,x+7,y+7),shade,outline=OCHRE)
        d.arc((x-6,y-6,x+6,y+6),174,307,fill=rim,width=2)
        d.line((x-4,y,x,y-3,x+4,y,x,y+3,x-4,y),rim)
        d.point((x-2,y-3),SNOW)
        for r in (35,37):
            d.line([radial(a+.49,r),radial(a+.628,r+6),radial(a+.768,r)],WATER)
        jewel(d,*radial(a+.628,50),5,JADE,PEARL)
    for i in range(10):
        a = i*TAU/10-math.pi/2
        p = [radial(a,0),radial(a,11,-4),radial(a,25 if i%2==0 else 19),radial(a,11,4)]
        d.polygon(p,PINE,outline=WATER)
        d.line([radial(a,6),radial(a,15)],PEARL)
    jewel(d,64,64,8,SUN,SNOW)
    return image


def array_jiuqu() -> Image.Image:
    """Nine golden river curls rotate around the gathering blue current."""
    image,d = plate(54,COPPER,SUN,GOLD)
    for i in range(9):
        a = i*TAU/9-math.pi/2
        x,y = radial(a,39)
        def swirl(t: float) -> tuple[int,int]:
            return radial(a+t,12-t*1.2,x=x,y=y)
        path = [swirl(t*.19) for t in range(46)]
        d.line(path,PINE,width=5)
        d.line(path,SUN,width=3)
        d.line(path,GOLD)
        d.line([radial(a-.51,14),radial(a-.15,18),radial(a+.22,23),
                radial(a+.36,37),radial(a+.23,46)],AZURE,width=3)
        d.line([radial(a-.42,13),radial(a-.12,17),radial(a+.24,22),
                radial(a+.39,37),radial(a+.26,46)],COLD)
        jewel(d,*radial(a,56),5,OCHRE,FLARE)
        d.point((x+1,y-1),SNOW)
    for k in range(3):
        d.line([radial(t*.12+k*TAU/3,5+t*.28) for t in range(33)],GOLD,width=2)
        d.line([radial(t*.12+k*TAU/3,3+t*.29) for t in range(33)],SUN)
    jewel(d,64,64,6,AZURE,SNOW)
    return image


# Deck miniatures. The 128px plates would lose whole trigram bars on a small
# hand card. Each 48px design has a second, much bolder silhouette.
VIOLET, IRIS, LILAC, MIST = "#4a257a","#884acc","#d683ff","#ffe0ff"
CLOUD_BLUE, OBSIDIAN = "#6278af","#1c1b39"


def miniature() -> Sprite:
    return Sprite(48,48)


def art_spirit_breath() -> Image.Image:
    s = miniature()
    # A blue tongue of celestial qi floating over jade petals.
    s.shape(SAPPHIRE,26,2,32,11,32,17,37,13,39,21,36,28,29,33,18,34,
            11,27,9,19,15,22,13,14,19,8,19,14,24,10,border=INK_BLUE)
    s.shape(AZURE,26,3,31,13,30,21,36,16,37,23,34,27,28,32,17,29,12,24,
            17,25,15,15,20,20,20,15,25,9)
    s.shape(COLD,27,9,28,18,32,22,34,20,33,26,27,31,20,30,16,26,
            21,26,21,20,24,17)
    s.shape(SNOW,26,16,27,21,30,25,28,29,25,32,21,28,23,23)
    s.line(SAPPHIRE,16,20,17,13,20,11)
    s.line(COLD,23,12,25,7,27,5)
    s.line(PEARL,27,10,26,14,22,18,21,21)
    s.line(COLD,11,23,13,27,17,29)
    s.line(SNOW,33,24,35,21,35,18)
    s.line(PEARL,19,30,21,29,27,30,29,28)
    s.dot(SNOW,27,8,33,16,16,10)
    for side in (-1,1):
        def x(z: int) -> int:
            return 24+side*z
        s.shape(PINE,x(0),40,x(13),40,x(21),31,x(13),32,x(15),26,
                x(9),30,x(5),36,border=INK_BLUE)
        s.line(JADE,x(2),39,x(10),37,x(18),33,width=3)
        s.line(WATER,x(2),40,x(12),37,x(19),32)
        s.line(PEARL,x(3),37,x(10),32,x(14),28)
        s.line(JADE,x(8),36,x(13),34,x(15),32)
        s.line(PINE,x(3),39,x(7),38,x(12),34)
        s.line(COLD,x(14),23,x(21),21,x(19),24)
        s.line(GOLD,x(2),42,x(8),42,x(13),40)
    jewel(s.brush,24,38,5,JADE,PEARL)
    s.glint(8,13,COLD)
    s.glint(38,8)
    return s.finish()


def art_shift_formation() -> Image.Image:
    s = miniature()
    # Two turning fish carry the two teammates' bright and dark halves.
    for i in range(2):
        ink,shade,body,light,rim = ((INK_BLUE,SAPPHIRE,AZURE,COLD,SNOW) if i==0 else
                                   (WINE,RED,OCHRE,SUN,GOLD))
        layer = miniature()
        layer.shape(shade,3,33,4,21,9,14,17,9,12,8,24,4,30,6,32,3,
                    35,9,35,14,29,18,22,18,17,23,16,18,10,21,7,27,border=ink)
        layer.shape(body,4,29,6,20,12,15,23,10,30,8,30,13,17,17,10,20)
        layer.line(light,6,22,10,16,21,11,29,10,width=2)
        layer.line(rim,13,13,21,10,27,9)
        layer.line(shade,18,12,22,14,25,11)
        layer.dot(ink,29,11,30,11,29,12)
        layer.dot(rim,29,10)
        layer.shape(light,30,5,44,16,29,25,33,17,27,20,32,11,border=shade)
        layer.line(rim,32,8,42,16,33,21)
        layer.line(ink,32,18,37,15)
        s.image.alpha_composite(layer.image if i==0 else layer.image.transpose(Image.Transpose.ROTATE_180))
    jewel(s.brush,24,24,5,JADE,PEARL)
    return s.finish()


def art_aegis_bell() -> Image.Image:
    s = miniature()
    s.oval(BRONZE,16,2,32,15,border=OCHRE)
    s.oval(INK,20,5,28,13,border=GOLD)
    s.line(GOLD,17,8,19,4,24,3,28,4)
    s.shape(COPPER,15,10,33,10,37,15,38,27,44,35,42,39,34,41,
            15,41,6,39,4,35,10,27,11,15,border=BRONZE)
    s.shape(OCHRE,14,13,30,12,34,15,34,26,38,33,9,35,13,28,border=COPPER)
    s.shape(SUN,16,12,23,12,20,25,16,33,10,34,14,25)
    s.line(GOLD,13,15,18,12,23,12,21,17,18,23,width=2)
    s.line(FLARE,12,22,15,14,20,13)
    for y in (16,29,34):
        w = 11+(y-16)//3
        s.line(BRONZE,24-w,y,24+w,y,width=3)
        s.line(GOLD,24-w,y-1,24+w,y-1)
        s.line(SUN,24-w+2,y+1,24+w-2,y+1)
    for x in (14,18,30,34):
        s.line(BRONZE,x,19,x,25,width=2)
        s.line(GOLD,x,19,x,22)
    s.oval(BRONZE,6,35,42,41,border=GOLD)
    s.oval(INK,10,37,38,40)
    s.oval(OCHRE,20,36,28,45,border=BRONZE)
    s.oval(GOLD,21,37,26,42)
    jewel(s.brush,24,22,7,JADE,PEARL)
    s.glint(13,14)
    s.line(COLD,6,19,3,25,3,29)
    s.line(ICE,40,14,44,21,44,25)
    return s.finish()


def art_golden_elixir() -> Image.Image:
    s = miniature()
    # A corked medicine gourd, cinnabar pill and two young leaves.
    s.shape(PINE,22,10,30,4,37,3,32,9,26,12,border=INK_BLUE)
    s.line(WATER,24,10,30,6,35,4)
    s.shape(JADE,27,13,35,9,43,11,38,15,32,16,border=PINE)
    s.line(WATER,30,12,34,11,39,12)
    s.line(BRONZE,17,10,13,5,width=8)
    s.line(SUN,16,9,13,4,width=5)
    s.line(GOLD,14,8,12,5)
    s.line(COPPER,11,14,22,8,width=5)
    s.line(GOLD,10,13,22,7,width=2)
    s.oval(PINE,10,11,28,27,border=INK_BLUE)
    s.oval(JADE,11,12,26,26)
    s.oval(COLD,13,13,19,19)
    s.oval(PINE,9,21,36,44,border=INK_BLUE)
    s.oval(JADE,10,21,34,41)
    s.oval(WATER,11,23,26,39)
    s.line(PEARL,12,33,13,28,17,25,width=2)
    s.line(JADE,14,32,17,29,21,29,22,31,20,33,18,32)
    s.line(PEARL,15,33,18,34,21,34,23,32)
    s.line(PINE,12,35,15,38,22,39)
    s.line(SUN,11,32,14,36,20,38,24,37)
    s.line(RED,14,24,27,20,31,22,40,19,width=4)
    s.line(CORAL,12,23,28,19,31,21,37,20)
    s.line(RED,17,23,9,20,4,22,7,25,4,30,width=2)
    s.oval(COPPER,24,24,45,44,border=BRONZE)
    s.oval(RED,26,26,43,42,border=SUN)
    s.oval(SCARLET,27,27,40,39)
    s.oval(CORAL,28,28,36,34)
    s.line(FLARE,29,32,31,29,35,29)
    s.brush.arc((23,27,45,41),0,184,fill=GOLD,width=2)
    s.glint(32,29)
    return s.finish()


def art_break_array() -> Image.Image:
    s = miniature()
    for r,a,b in ((18,61,131),(18,163,275),(18,299,344),(18,0,49),
                  (13,72,134),(13,175,264),(13,310,360),(13,1,41)):
        box = (24-r,24-r,24+r,24+r)
        s.brush.arc(box,a,b,fill=IRIS,width=4)
        s.brush.arc(box,a,b,fill=LILAC)
    for x,y in ((5,22),(15,41),(26,6),(38,36)):
        s.shape(IRIS,x-3,y-3,x+2,y-1,x+3,y+3,x-1,y+1,border=LILAC)
    s.line(BRONZE,6,41,21,26,width=9)
    s.line(OCHRE,5,40,19,26,width=6)
    s.line(GOLD,4,39,18,25,width=2)
    s.shape(COPPER,11,22,45,3,25,37,20,32,15,35,16,27,border=BRONZE)
    s.shape(SUN,14,22,44,4,20,29)
    s.shape(GOLD,18,27,43,4,24,31)
    s.line(FLARE,14,22,29,14,42,6)
    s.line(FLARE,21,27,45,3)
    s.line(BRONZE,9,23,15,26,21,33,25,39,width=4)
    s.line(SUN,8,22,16,26,23,34,25,39,width=2)
    jewel(s.brush,17,31,5,RED,GOLD)
    s.glint(34,11)
    s.glint(43,5,ICE)
    return s.finish()


def art_battle_drum() -> Image.Image:
    s = miniature()
    s.oval(WINE,3,9,35,41,border=BRONZE)
    s.shape(RED,4,22,9,16,23,10,41,16,42,38,27,44,15,42,8,37,4,31,border=WINE)
    for i in range(4):
        x,y = 4+i*4,23+i*4
        s.line(BRONZE,x,y,x+1,y+6,x+4,y+6,x+4,y+4,width=2)
        s.line(GOLD,x,y,x+1,y+4,x+4,y+4)
    s.oval(COPPER,10,6,45,41,border=WINE)
    s.oval(RED,12,7,44,39,border=GOLD)
    for i in range(16):
        x,y = radial(i*TAU/16,14,x=28,y=23)
        s.oval(SUN,x-1,y-1,x+1,y+1)
        s.dot(FLARE,x,y-1)
    s.oval(OCHRE,16,11,40,35,border=WINE)
    s.oval("#ffcc7e",17,12,38,33,border=GOLD)
    s.oval(RED,22,17,34,29)
    s.line(CORAL,24,22,26,19,30,19)
    # Ivory-headed mallets meet at the drum skin.
    for x,y,u,v in ((10,8,23,20),(40,6,33,17)):
        s.line(BRONZE,x,y,u,v,width=5)
        s.line(SUN,x-1,y,u-1,v,width=2)
        s.oval(OCHRE,x-4,y-4,x+4,y+4,border=BRONZE)
        s.oval(FLARE,x-3,y-3,x+2,y+2)
    s.line(SCARLET,6,12,3,18,6,21,3,28,width=2)
    s.glint(16,13)
    return s.finish()


def art_weak_curse() -> Image.Image:
    s = miniature()
    s.shape(VIOLET,5,26,2,17,10,21,9,12,15,4,17,13,20,17,
            28,9,27,2,35,9,37,19,43,13,43,26,39,32,32,39,18,41,9,35,border=INK_BLUE)
    s.line(IRIS,5,23,11,28,12,18,17,22,27,15,33,10,35,22,42,18,40,27,34,34,width=4)
    s.line(LILAC,10,26,10,14,14,8,15,14,19,18,30,9,30,7)
    s.line(MIST,33,13,35,20,40,20)
    # An empty, weeping spirit mask.
    s.shape(INK_BLUE,11,27,14,19,21,15,31,17,37,22,37,29,32,34,
            30,41,20,44,17,37,12,33,border=IRIS)
    s.shape(ICE,13,27,15,20,23,17,30,18,35,23,35,28,31,33,27,35,
            26,40,21,39,20,34,14,31)
    s.shape(MIST,15,22,21,18,28,18,32,22,26,22,21,24)
    s.shape(INK_BLUE,13,24,22,27,22,31,17,30,14,28)
    s.shape(INK_BLUE,26,27,35,23,32,29,27,31)
    s.line(IRIS,15,26,20,28)
    s.line(IRIS,28,28,33,25)
    s.dot(LILAC,18,27,30,27)
    s.shape(VIOLET,23,29,26,33,22,33)
    s.line(IRIS,20,35,27,36)
    s.line(VIOLET,23,36,23,42)
    s.line(LILAC,30,31,33,36,32,41,37,37)
    s.glint(39,28,LILAC)
    return s.finish()


def art_divine_focus() -> Image.Image:
    s = miniature()
    # Chiyou's tiger helm and two bronze horns.
    s.shape(WINE,19,13,21,4,27,2,32,5,40,3,37,8,28,12,29,17)
    s.line(SCARLET,22,8,27,4,32,6,37,5,width=2)
    s.line(CORAL,21,10,22,6,27,3)
    s.oval(COPPER,9,12,39,40,border=BRONZE)
    s.oval(SUN,12,12,36,35,border=OCHRE)
    s.oval(WINE,12,20,36,42,border=BRONZE)
    for side in (-1,1):
        def x(k: int) -> int:
            return 24+side*k
        s.shape(COPPER,x(10),22,x(17),19,x(21),8,x(22),18,x(18),24,
                x(11),27,border=BRONZE)
        s.line(GOLD,x(12),22,x(18),19,x(21),10)
        s.line(SUN,x(17),22,x(20),18)
        s.shape(OCHRE,x(7),24,x(17),27,x(15),39,x(8),44,x(8),35,x(5),33)
        s.line(GOLD,x(13),27,x(13),38,x(8),42)
        s.line(INK,x(3),26,x(13),23,x(10),31,x(4),33,width=3)
        s.line(SCARLET,x(4),30,x(11),27,width=2)
        s.line(FLARE,x(4),29,x(10),27)
        s.line(SUN,x(4),22,x(11),19,x(14),24,width=2)
        s.line(GOLD,x(5),23,x(13),23)
        s.line(RED,x(7),34,x(11),31,x(9),37)
    s.shape(OCHRE,24,10,30,17,27,26,26,34,24,37,21,32,18,18,border=BRONZE)
    s.line(GOLD,24,10,24,35,width=2)
    jewel(s.brush,24,19,6,RED,FLARE)
    s.line(GOLD,19,38,24,40,29,38)
    s.glint(13,17)
    return s.finish()


def guard_jinguang() -> Image.Image:
    s = miniature()
    for i in range(16):
        a = i*TAU/16
        s.brush.line((radial(a,16,x=24,y=24),radial(a,22,x=24,y=24)),SUN,width=2)
        s.brush.point(radial(a,22,x=24,y=24),FLARE)
    s.oval("#6d2a2e",6,6,42,42,border=OCHRE)
    s.oval("#bd5821",9,9,39,39,border=SUN)
    s.oval("#df771e",12,12,36,36,border=GOLD)
    # An unfolded yellow talisman with a vermilion seal-script ligature.
    s.shape(COPPER,13,6,35,5,32,24,36,44,18,41,12,44,15,22,border=WINE)
    s.shape(SUN,14,7,34,6,30,23,34,42,17,39,14,41,17,21)
    s.shape(GOLD,16,8,28,7,26,19,26,38,16,37,18,23)
    s.line(FLARE,15,8,32,6)
    s.line(LACQUER,17,11,31,10,25,8,19,11,22,14,27,14,30,11,width=2)
    s.line(RED,19,16,28,16,28,21,20,21,22,18,26,18)
    s.line(RED,24,12,24,26,20,30,27,28,23,33,28,35,width=2)
    s.line(WINE,18,24,29,24,29,27,26,26)
    s.line(RED,19,32,18,35,22,35)
    s.line(RED,28,31,30,34,29,37)
    s.glint(11,18)
    s.glint(37,30)
    return s.finish()


def guard_dinghai() -> Image.Image:
    s = miniature()
    # A bronze dragon seal on a breaking wave.
    s.shape(SAPPHIRE,3,25,9,32,14,30,19,34,31,33,38,28,36,21,42,24,
            43,32,40,36,46,35,40,42,29,44,14,43,5,39,border=INK_BLUE)
    s.line(AZURE,4,31,11,39,20,40,29,38,35,33,39,26,width=4)
    s.line(COLD,5,35,12,39,23,41,34,37,38,33,40,26)
    s.line(SNOW,3,32,6,37,10,37,13,34)
    s.line(PEARL,36,37,41,34,43,25,39,22)
    s.shape(COPPER,9,23,20,18,36,21,39,31,21,37,8,33,border=BRONZE)
    s.shape(SUN,9,23,20,19,35,21,22,27)
    s.shape(OCHRE,10,24,22,28,22,34,10,31)
    s.line(GOLD,10,23,22,27,35,22)
    s.line(CORAL,10,32,21,35,37,30)
    for x in (12,16,20,25,29,33):
        y = 26 if x<17 or x>30 else 28
        s.line(GOLD,x,y,x,y+3)
    s.shape(PINE,11,19,16,14,12,10,9,13,9,7,18,7,20,3,22,8,
            27,7,26,11,36,12,33,16,28,15,23,17,28,19,30,22,
            23,24,17,22,14,24,border=INK_BLUE)
    s.line(JADE,11,9,17,10,22,12,29,12,33,14,width=3)
    s.line(WATER,14,8,16,11,22,10,22,13,27,12,31,13)
    s.line(GOLD,18,8,20,4,21,8,26,7,25,10)
    s.line(WATER,14,16,16,14,18,14)
    s.line(JADE,21,17,25,18,28,21,25,22)
    s.line(PEARL,29,12,34,13,33,15)
    s.line(SUN,7,10,10,7,13,7)
    s.line(GOLD,15,19,19,15,24,14,21,18,24,21,17,21)
    s.line(PEARL,12,19,17,14,22,13)
    s.dot(FLARE,25,11,26,11)
    s.glint(34,22)
    return s.finish()


def guard_qimen() -> Image.Image:
    s = miniature()
    # A gate turned side-on, lit from within. A blade crosses the opening.
    s.shape(VIOLET,7,12,24,6,41,11,41,38,24,45,7,38,border=INK_BLUE)
    s.shape(IRIS,10,13,24,8,39,13,38,37,24,43,10,36)
    s.shape(INK_BLUE,14,13,24,10,33,15,33,34,24,41,14,33)
    for side in (-1,1):
        def x(k: int) -> int:
            return 24+side*k
        s.line(GOLD,x(5),13,x(7),37,x(1),40)
        s.line(LILAC,x(12),14,x(11),35,x(17),38,x(15),19,width=2)
        s.line(MIST,x(15),26,x(15),34)
        s.line(OCHRE,x(15),13,x(16),37,x(21),39,width=2)
        s.line(GOLD,x(16),25,x(16),35)
    s.shape(COPPER,3,15,15,11,24,3,33,11,44,14,41,18,23,12,7,18,border=BRONZE)
    s.line(GOLD,4,15,15,12,24,4,33,12,43,14,width=2)
    s.line(FLARE,19,9,24,4,29,9)
    jewel(s.brush,24,12,5,IRIS,MIST)
    s.line(SAPPHIRE,3,39,18,26,40,12,width=5)
    s.line(COLD,2,40,18,26,39,13,width=3)
    s.line(SNOW,8,34,18,27,43,12)
    s.line(LILAC,5,43,23,32,36,18)
    s.glint(17,27)
    return s.finish()


def guard_qingxin() -> Image.Image:
    s = miniature()
    # A jade-backed mirror with a knotted handle.
    s.line(COPPER,9,41,20,30,width=8)
    s.line(GOLD,8,39,17,30,width=3)
    s.line(RED,14,37,7,33,3,35,6,39,12,38,13,45,17,42,15,38,width=2)
    s.line(CORAL,13,36,6,33,4,35)
    s.oval(COPPER,10,3,44,37,border=BRONZE)
    s.oval(SUN,11,4,43,36,border=GOLD)
    s.oval(PINE,13,6,41,34,border=BRONZE)
    s.oval(JADE,15,8,39,32,border=WATER)
    s.oval(WATER,17,9,37,29)
    s.oval("#b5f6ee",19,10,34,26)
    s.shape(JADE,18,27,36,12,37,16,23,30)
    s.line(PEARL,17,24,32,10,width=3)
    s.line(SNOW,22,28,37,14)
    s.line(PEARL,26,30,38,17)
    s.line(COLD,18,22,19,17,25,13)
    for a in (0,math.pi,math.pi/2,-math.pi/2):
        jewel(s.brush,*radial(a,16,x=27,y=20),4,JADE,FLARE)
    s.glint(15,11)
    s.glint(40,29,PEARL)
    s.glint(24,16,SNOW)
    return s.finish()


def guard_tishen() -> Image.Image:
    s = miniature()
    # Bound straw silhouette, with the life cord uncoiling from its waist.
    for side in (-1,1):
        def x(k: int) -> int:
            return 24+side*k
        s.line(COPPER,x(2),29,x(11),43,width=9)
        s.line(OCHRE,x(2),28,x(12),42,width=6)
        s.line(GOLD,x(2),29,x(10),43)
        s.line(SUN,x(5),29,x(15),42)
        s.line(WINE,x(6),39,x(12),34,width=3)
        s.line(RED,x(6),38,x(12),34)
        s.line(COPPER,x(2),22,x(20),16,width=8)
        s.line(SUN,x(6),20,x(20),15,width=3)
        s.line(GOLD,x(7),23,x(20),17)
        s.line(OCHRE,x(4),20,x(20),14)
        s.line(RED,x(14),14,x(16),20,width=3)
        s.line(CORAL,x(13),14,x(15),20)
    s.shape(OCHRE,17,18,20,15,28,15,31,21,29,30,25,36,19,31,border=BRONZE)
    s.line(GOLD,20,18,22,32)
    s.line(SUN,23,18,25,32)
    s.line(COPPER,27,18,26,32)
    s.oval(COPPER,15,4,33,19,border=BRONZE)
    s.oval(SUN,16,5,31,17)
    for x in range(19,29,3):
        s.line(OCHRE,x,6,x-1,14)
        s.line(GOLD,x+1,5,x+1,10)
    s.line(RED,14,10,32,8,width=3)
    s.line(CORAL,14,9,32,7)
    s.line(INK,19,11,21,13,21,14)
    s.line(INK,28,11,26,13,26,14)
    s.line(RED,16,23,30,27,18,28,30,23,width=2)
    s.line(SCARLET,27,25,36,26,39,31,44,29,width=2)
    jewel(s.brush,24,25,5,RED,FLARE)
    return s.finish()


def glyph_array_zhuxian() -> Image.Image:
    s = miniature()
    s.oval(WINE,4,4,44,44,border=SCARLET)
    s.oval(INK_BLUE,7,7,41,41,border=SUN)
    s.line(RED,9,9,39,9,39,39,9,39,9,9,width=2)
    for i,(_,shade,edge,bright,rim) in enumerate(BLADE_INKS.values()):
        a = TAU*i/4-math.pi/2
        def pt(r: int,k: int=0) -> tuple[int,int]:
            return radial(a,r,k,x=24,y=24)
        s.brush.polygon([pt(5),pt(12,-3),pt(22),pt(12,3)],edge,outline=shade)
        s.brush.line([pt(7,-1),pt(12,-2),pt(22)],rim)
        s.brush.line([pt(7),pt(14)],bright)
        s.brush.line([pt(6,-5),pt(9),pt(6,5)],SUN,width=2)
    jewel(s.brush,24,24,6,SCARLET,GOLD)
    return s.finish()


def glyph_array_bagua() -> Image.Image:
    s = miniature()
    p = [radial((i+.5)*TAU/8,22,x=24,y=24) for i in range(9)]
    s.brush.polygon(p,INK_BLUE,outline=OCHRE)
    s.brush.line(p,SUN,width=2)
    for i,code in enumerate(XIANTIAN):
        a = i*TAU/8-math.pi/2
        for k in range(3):
            r = 12+k*3
            for l,h in (((-4,4),) if code&(1<<k) else ((-4,-2),(2,4))):
                s.brush.line([radial(a,r,l,x=24,y=24),radial(a,r,h,x=24,y=24)],GOLD,width=2)
    s.oval(COPPER,14,14,34,34,border=SUN)
    taiji(s.brush,24,24,8,FLARE,INK_BLUE)
    return s.finish()


def glyph_array_liangyi() -> Image.Image:
    s = miniature()
    s.oval(SAPPHIRE,3,3,45,45,border=AZURE)
    s.oval(INK_BLUE,5,5,43,43,border=COLD)
    taiji(s.brush,24,24,14,SNOW,"#2c3670")
    s.brush.arc((10,10,38,38),-90,90,fill=COLD,width=2)
    s.brush.arc((10,10,38,38),90,270,fill=ICE,width=2)
    for i in range(4):
        jewel(s.brush,*radial(i*TAU/4,19,x=24,y=24),4,AZURE,SNOW)
    s.glint(11,11,SNOW)
    s.glint(37,36)
    return s.finish()


def glyph_array_wuxing() -> Image.Image:
    s = miniature()
    s.oval(INK_BLUE,4,4,44,44,border=JADE)
    pts = [radial(i*TAU/5-math.pi/2,17,x=24,y=24) for i in range(5)]
    s.brush.line(pts+pts[:1],WATER,width=2)
    s.brush.line([pts[k%5] for k in range(0,11,2)],GOLD,width=2)
    for i,(x,y) in enumerate(pts):
        color = (JADE,RED,SUN,ICE,AZURE)[i]
        s.oval(color,x-5,y-5,x+5,y+5,border=SUN)
        s.brush.arc((x-4,y-4,x+3,y+3),153,296,fill=SNOW)
        s.dot(FLARE,x-1,y-1)
    jewel(s.brush,24,24,5,JADE,PEARL)
    return s.finish()


def glyph_array_jiuqu() -> Image.Image:
    s = miniature()
    s.oval(INK_BLUE,3,3,45,45,border=GOLD)
    s.oval(PINE,5,5,43,43,border=OCHRE)
    for i in range(9):
        a = i*TAU/9-math.pi/2
        x,y = radial(a,15,x=24,y=24)
        s.brush.line([radial(a+t*.3,5.2-t*.175,x=x,y=y) for t in range(23)],SUN,width=2)
        s.brush.line([radial(a+t*.3,4.7-t*.175,x=x,y=y) for t in range(19)],GOLD)
        s.brush.line([radial(a-.48,5,x=24,y=24),radial(a,9,x=24,y=24),
                      radial(a+.31,12,x=24,y=24)],COLD,width=2)
    jewel(s.brush,24,24,6,AZURE,FLARE)
    return s.finish()


SCROLLS = (
    art_spirit_breath, art_shift_formation, art_aegis_bell, art_golden_elixir,
    art_break_array, art_battle_drum, art_weak_curse, art_divine_focus,
    glyph_array_zhuxian, glyph_array_bagua, glyph_array_liangyi, glyph_array_wuxing, glyph_array_jiuqu,
    guard_jinguang, guard_dinghai, guard_qimen, guard_qingxin, guard_tishen,
)
