"""Pixel inlays for the five formation plates and their tactical miniatures."""
from __future__ import annotations

import math

from PIL import Image, ImageDraw

from build_armory import (BLADE_INKS, BRONZE, COPPER, FLARE, GOLD, ICE, INK, JADE,
                          OCHRE, PEARL, PINE, SCARLET, SNOW, SUN, WATER)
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
