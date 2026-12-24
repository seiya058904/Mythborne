"""Birth of the cosmos: a broken armillary above a luminous vortex."""
from __future__ import annotations

import math
from random import Random

import numpy as np
from PIL import Image, ImageDraw

from build_battlefields import CELESTIAL, Layers, arc_orbit
from build_courts import (
    BRUSH, DUST, H, LONG, PRESSURE, SPECK, W, X, Y, blank, cliff, focus_edge,
    tile,
)
from build_landscapes import colors, glow, mix, paint, stepped


LAPIS = colors("05051a 0a0f30 10235b 164986 2a77a5 41a6c7 7ecac7 d9f1cf fffff1")
NEBULA = colors("060517 120b28 311647 562460 8d3578 be507f e98790 ffcc97 ffffee")
STARS = colors("51509a 676eaa 977ec2 b486ac ae91e0 cebaee eac688 ffe5b4 e5ffff")
METAL = colors("251433 4a233c 743249 b65a41 dc8135 f6b759 ffe098 fffed4")
AZURITE = colors("120f2a 1e1940 2c326a 525791 7a90b4 c19fc5 fcd89c")
TRACES = colors("101128 263061 376080 58959d 86cfd2 e3ffd9")
WISP = colors("151237 2a327b 613d8b be6ac4 f39bab ffd18d fffccc")
TORUS = colors("501754 923763 cf5462 f47457 fba859 ffc675 fff7ad fffff7")
INK = colors("060518 110f2c 1a1b3b 2d3152 42416a 605681 897598")
RUIN = colors("120c22 201535 37224b 483967 574984 805887 b37793 e49b82")


def universe() -> tuple[Image.Image, Image.Image]:
    """Two spectral nebulae, a wake of bright flecks and three star paths."""
    dx,dy=X-574,Y-132
    distance=np.hypot(dx,dy)
    theta=np.arctan2(dy,dx)
    narrow=tile(479,4,7)
    curve=dx*.21+dy+28*np.sin(dx*.018)+34*(PRESSURE-.5)
    belt=stepped(1.-np.abs(curve)/166)
    wind=tile(813,66,20)
    knots=.45*wind+.27*LONG+.15*BRUSH+.17*narrow+.12*SPECK+.08*DUST
    dust=stepped((knots-.26)*1.6)
    swirl=stepped(.54+.45*np.sin(3*theta+distance*.031+knots*9))
    lanes=stepped(.5+.5*np.sin(curve*.081+wind*2.8+knots*.92))
    value=.027+.1*dust+belt*(.032+.58*dust+.2*swirl+.084*lanes)
    value+=.058*stepped((SPECK+DUST-1.35)*2)
    rgb=mix(paint(value,LAPIS,52),paint(value,NEBULA,54),
            stepped((dx+103)/376+.39*(swirl-.43)+.14*dust))
    sky=Image.fromarray(rgb).convert("RGBA")
    stars=Image.new("L",(W,H))
    d,m=ImageDraw.Draw(sky),ImageDraw.Draw(stars)
    # Bright stars have four rays, the rest are single-scale pin pricks.
    rng=Random(9684)
    for i in range(4231):
        x,y=rng.randrange(W),rng.randrange(H)
        power=rng.randrange(91,247)
        tone=rng.choice(STARS)
        d.point((x,y),tone)
        if i%3==0:
            m.point((x,y),power)
        if i%39==0:
            rx,ry=rng.randrange(1,4),rng.randrange(2,5)
            d.line((x-rx,y,x+rx,y),tone)
            d.line((x,y-ry,x,y+ry),tone)
            d.point((x,y),STARS[-1])
            m.line((x-rx,y,x+rx,y),230)
            m.line((x,y-ry,x,y+ry),230)
            glow(sky,x,y,rx*6,ry*5,tone,.36)
    for path in (
        [(180,43),(237,69),(269,60),(301,60),(340,99),(361,88),(394,112)],
        [(917,35),(956,69),(1029,59),(1074,93),(1058,124),(984,106),(1029,59)],
        [(61,451),(126,419),(183,464),(250,411),(287,467)],
        [(869,559),(987,544),(1021,570),(1109,535),(1084,509)],
    ):
        d.line(path,STARS[0])
        for x,y in path:
            d.line((x-2,y,x+2,y),STARS[4])
            d.line((x,y-2,x,y+2),STARS[4])
            d.point((x,y),STARS[-1])
            m.line((x-2,y,x+2,y),230)
            m.line((x,y-2,x,y+2),230)
    return sky,stars


def singularity() -> tuple[Image.Image,Image.Image,Image.Image]:
    """A nearly edge-on torus folds over a dark core. Both the narrow ring
    and the gas streams are registered with the moving light tracks in ink.
    """
    sky,stars=universe()
    # A ruined armillary at a high inclination, with a second red orbit.
    for a,b,tilt,w,t0,t1 in (
        (348,94,-.336,4,2.14,3.91),(348,94,-.336,5,4.13,6.28),
        (355,99,-.336,1,2.87,3.88),(355,99,-.336,1,4.2,6.32),
        (288,79,.464,8,1.59,3.10),(288,79,.464,8,3.37,6.26),
        (294,91,.464,2,1.59,3.10),(294,91,.464,2,3.37,6.26),
    ):
        arc_orbit(sky,576,116,a,b,tilt,w,t0,t1,decorated=w>1)
    rgb=np.asarray(sky)[:,:,:3]
    dx,dy=X-576.,Y-128.
    radius=np.hypot(dx,dy)
    theta=np.arctan2(dy,dx)
    angle=-.227
    u=dx*math.cos(angle)+dy*math.sin(angle)
    v=-dx*math.sin(angle)+dy*math.cos(angle)
    grain=.12*DUST+.23*SPECK+.28*BRUSH+.24*LONG+.13*PRESSURE
    # Gas strands get finer near the horizon. A darker blue wake surrounds
    # the incandescent rim, with a handful of almost white highlights.
    coil=radius+1.2*np.sin(theta*7+radius*.071+grain*3.7)
    dust=.46+.22*np.sin(coil*.89+theta*7+grain)+.23*np.sin(coil*.42+theta*12+grain)
    arc=np.exp(-((radius-72)/39)**2)
    narrow=np.exp(-((radius-71)/12)**2)
    tone=stepped(.051+arc*(dust*.44+.2)+narrow*.38)
    rgb=mix(rgb,paint(tone,NEBULA),stepped(arc*.9))
    filament=stepped((dust+.14)*arc)
    rgb=mix(rgb,TORUS[4],stepped(filament*.62+narrow*.26))
    # Interior is transparent to neither stars nor the back of the disc.
    rgb=mix(rgb,(7,4,20),stepped((68.-radius)/4))
    inner=stepped(1.-np.abs(radius-68.)/2.36)
    rgb=mix(rgb,TORUS[5],inner)
    rgb=mix(rgb,TORUS[7],stepped(1.-np.abs(radius-68.)/1.14))
    # Upper loop is the lensed reverse of the same disc; outer arms
    # flare gently, then combine with the brighter lower lip at the sides.
    bend=1.1*np.exp(-(u/87)**2)
    far=v+60*bend+3*np.sin(u*.012)
    near=v-19*bend+3.6*np.sin(u*.031)
    taper=1.+np.abs(u)/205
    gas=tile(321,22,2.2)
    sparkle=.67*DUST+.19*BRUSH+.14*gas
    current=np.zeros_like(radius)
    for i,path in enumerate((far,near)):
        z=path/taper
        field=.46+.23*np.sin(z*1.27+u*.023)+.17*np.cos(z*2.78+grain*5+u*.06)
        energy=stepped(field*.76+.32*gas+.19*sparkle-.06)
        coverage=np.exp(-(u/(268 if i else 215))**2)*np.exp(-(z/(28 if i else 23))**2)
        strip=stepped((coverage*energy-.025)*1.71)
        thread=stepped(1.-np.abs(z)/6.)*stepped((374-np.abs(u))/155)
        mixin=stepped(.75*energy+.35*coverage+.21*thread-.16*np.abs(z)/29)
        if not i:
            strip*=stepped((radius-68)/4)*.89
            thread*=stepped((radius-69)/4)*.85
        rgb=mix(rgb,paint(mixin,TORUS),strip)
        rgb=mix(rgb,TORUS[6],thread*.78)
        rgb=mix(rgb,TORUS[7],stepped(1.-np.abs(z)/2)*coverage*(thread>.1))
        current=np.maximum(current,stepped(strip+thread*.36))
    img=Image.fromarray(rgb).convert("RGBA")
    glow(img,642,131,147,95,TORUS[4],.34)
    glow(img,512,154,111,102,TORUS[3],.26)
    # A few broken, exceptionally thin photon arcs following the horizon.
    d=ImageDraw.Draw(img)
    for angle,n,r in ((203,44,64),(281,48,63),(312,17,60),(69,70,63)):
        d.arc((576-r,128-r,576+r,128+r),angle,angle+n,TORUS[3])
    travel=stepped(np.maximum(current,arc*dust*.83*stepped((radius-61)/8)))
    flow=Image.fromarray((travel*254).astype(np.uint8))
    stars=Image.fromarray(np.uint8(np.asarray(stars)*stepped(1-travel*1.3)*stepped((radius-74)/35)))
    return img,flow,stars


def island(dst: Image.Image,x:int,y:int,r:int,h:int,seed:int) -> None:
    """A fractured chunk of the observatory. Deep shadow under the sheared
    underside is separated from the pillars' warm sky-facing edges.
    """
    rng=Random(seed)
    top=y-13
    fragment=blank()
    side=1 if x<576 else -1
    cliff(fragment,[(x-r,y+4),(x-r//2,y+1),(x+r//2,y-2),(x+r,y+4)],
          y+h,seed,RUIN,side,lean=.032)
    x0,x1=max(0,x-r-18),min(W,x+r+18)
    region=np.s_[top:y+h,x0:x1]
    u=(X[region]-x)/r
    v=(Y[region]-y)/h
    chip=(LONG[region]-.5)*.23+(BRUSH[region]-.5)*.15+(SPECK[region]-.5)*.09
    spike=.923-np.abs(u-.27*side*v)*.74+.08*np.sin(u*14+.23)-v+chip
    shade=stepped(1.09-1.87*spike+.16*(side*u))
    cut=stepped(.64+chip+.18*DUST[region]-.29*shade)
    data=np.asarray(fragment)[region].copy()
    data[spike<0,3]=0
    low=paint(.024+.34*cut+.19*(1-shade),INK)
    data[:,:,:3]=mix(data[:,:,:3],low,shade)
    dst.alpha_composite(Image.fromarray(data),(x0,top))
    d=ImageDraw.Draw(dst)
    # Zigzag shafts of metal catch the light under the capital.
    for j in range(max(3,r//7)):
        off=rng.randint(-r+5,r-4)
        extent=rng.randint(7,max(8,round(h*.31)))
        glow_x=x+off
        if abs(off)>r*.68:
            extent//=2
        trail=[(glow_x,y),(glow_x,y+extent//3),(glow_x-3*side,y+extent//3+2),
               (glow_x-3*side,y+extent)]
        d.line(trail,RUIN[5])
        d.line(trail[:2],rng.choice(METAL[3:6]))
        d.point(trail[-1],WISP[-2])
    # The top is a stone bearing race capped at its inner and outer edges.
    for dy,width,tone in ((6,r-3,INK[0]),(5,r-2,RUIN[3]),(3,r,RUIN[2]),
                          (1,r+4,METAL[3]),(0,r+4,METAL[5]),(-1,r+2,INK[1]),
                          (-3,r-2,RUIN[4]),(-5,r-4,INK[0]),(-6,r-5,METAL[5])):
        d.line((x-width,y+dy,x+width,y+dy),tone,width=2)
    for u in range(-r+4,r-4,6):
        d.line((x+u,y+1,x+u,y+4),INK[0],width=2)
        d.point((x+u-1,y+1),METAL[5])


def instrument(dst: Image.Image,lights:Image.Image,x:int,y:int,r:int,tilt:float) -> None:
    """A smaller brass armillary with jade axles and a suspended crystal."""
    d=ImageDraw.Draw(dst)
    m=ImageDraw.Draw(lights)
    gap=max(3,round(r*.17))
    v=y-r-16
    w=max(2,r//11)
    arc_orbit(dst,x,v,r,r,tilt,w,0,math.tau,decorated=r>=48)
    arc_orbit(dst,x,v,r+5,r//4,tilt-.7,w,math.pi,math.tau,decorated=False)
    arc_orbit(dst,x,v,r+6,r//3,tilt+.84,w,math.pi,math.tau,decorated=False)
    for k in (-1,1):
        # A gilded fork cups the sphere above a stepped bearing.
        a=x+k*(r+4)
        d.line((a,v,a,v+r//2,x+k*(r//3),y-17,x+k*gap,y-17),INK[0],width=6)
        d.line((a,v,a,v+r//2,x+k*(r//3),y-17,x+k*gap,y-17),METAL[3],width=3)
        d.line((a-k,v,a-k,v+r//2,x+k*(r//3),y-18),METAL[6])
        d.ellipse((a-3,v-3,a+3,v+3),METAL[2],outline=METAL[5])
        d.point((a,v),CELESTIAL[3])
    core=round(r*.35)
    d.ellipse((x-core,v-core,x+core,v+core),TRACES[2],outline=METAL[4])
    d.polygon([(x,v-core),(x+core//2,v),(x,v+core),(x-core//2,v)],TRACES[4])
    d.line((x,v-core+1,x,v+core-1),METAL[-1])
    m.line((x,v-core+1,x,v+core-1),225)
    arc_orbit(dst,x,v,r+5,r//4,tilt-.7,w,0,math.pi,decorated=False)
    arc_orbit(dst,x,v,r+6,r//3,tilt+.84,w,0,math.pi,decorated=False)
    d.line((x,v+r,x,y-5),INK[0],width=gap+3)
    d.line((x,v+r,x,y-5),METAL[4],width=gap)
    d.line((x,v+r,x,y-5),METAL[6],width=2)
    for i,c in enumerate((0,2,4,2,0,5)):
        width=round(r*.5)-i
        d.line((x-width,y-6-i,x+width,y-6-i),METAL[c])
    glow(dst,x,v,r,r,TRACES[4],.21)


def needle(dst: Image.Image, lights:Image.Image,x:int,y:int,h:int,w:int,side:int) -> None:
    """Polished crystal needles held by square bronze clamps."""
    d=ImageDraw.Draw(dst)
    m=ImageDraw.Draw(lights)
    def pt(u:int,v:int) -> tuple[int,int]:
        return x+u*side,y-v
    def path(*coords:int) -> list[tuple[int,int]]:
        return [pt(a,b) for a,b in zip(coords[::2],coords[1::2])]
    d.polygon(path(-w,3,-w,h-2*w,0,h,w,h-2*w,w,3),INK[1],outline=INK[0])
    d.polygon(path(0,h-1,w,h-w*2,w,6,2,4),AZURITE[3])
    d.polygon(path(-w+2,h-w*2,0,h-2,0,7,-w+2,5),AZURITE[1])
    d.line(path(0,h-2,w-1,h-w*2,w-1,7),METAL[4])
    d.line(path(-w+1,h-2*w,0,h-2,1,6),AZURITE[-1])
    d.line(path(-w+2,h-2*w,0,h-3*w,w-1,h-2*w),AZURITE[4])
    m.line(path(0,h-1,w-1,h-w*2),225)
    for band in (7,11,h//3):
        d.line(path(-w-2,band,w+2,band),METAL[0],width=4)
        d.line(path(-w-1,band,w+1,band),METAL[4],width=2)
        d.line(path(0,band,w+1,band),METAL[6])
    for v in range(h//3+6,h-2*w-6,12):
        d.line(path(-3,v,0,v+5,4,v,0,v-4,-3,v),WISP[2])
        m.point(pt(0,v),218)
        d.point(pt(0,v),WISP[5])


def sky() -> tuple[Image.Image,Image.Image,Image.Image]:
    sky,flow,stars=singularity()
    chunks=blank()
    lamp=Image.new("L",(W,H))
    for x,y,r,h in ((49,208,78,169),(135,147,45,81),(204,117,19,53),
                    (762,151,29,57),(1031,109,36,89),(1102,226,76,204)):
        island(chunks,x,y,r,h,x)
    for x,y,r,a in ((135,147,19,.24),(1031,109,22,-.76)):
        instrument(chunks,lamp,x,y,r,a)
    for x,y,h,w in ((18,203,112,11),(54,201,67,9),(204,112,44,6),(759,146,54,7),
                    (773,146,26,4),(1103,222,102,12),(1145,220,159,14)):
        needle(chunks,lamp,x,y,h,w,1 if x<576 else -1)
    # Airborne crumbs trace the detachment of the far platforms.
    rng=Random(147)
    d=ImageDraw.Draw(chunks)
    for x,y,r in ((71,196,91),(135,145,48),(762,157,41),(1031,110,57)):
        for i in range(45):
            px=x+rng.randint(-r-6,r+6)
            py=y+rng.randint(9,r*2)
            size=rng.randint(1,5)
            d.polygon([(px,py),(px+size,py-1),(px+size+1,py+2),
                       (px+size//2,py+size+1)],RUIN[1])
            d.line((px,py,px+size,py-1),RUIN[4])
            if i%3:
                d.point((px,py),RUIN[6])
    sky.alpha_composite(chunks)
    stars.paste(lamp,(0,0),chunks)
    flow.paste(0,(0,0,W,H),chunks)
    return sky,flow,stars


def celestial_hart() -> tuple[Image.Image,Image.Image]:
    """A celestial deer traced in jade, its body a living star chart. One
    foreleg is raised as it turns towards the opening in the sky."""
    img=Image.new("RGBA",(170,149))
    lamp=Image.new("L",img.size)
    d,m=ImageDraw.Draw(img),ImageDraw.Draw(lamp)
    azure=colors("0b1027 17203d 21345c 27567a 35829a 66b6bc aae9d4 fffbc5")
    def path(coords: tuple[int,...]) -> list[tuple[int,int]]:
        return list(zip(coords[::2],coords[1::2]))
    def body(t:int,*coords:int) -> None:
        d.polygon(path(coords),azure[t],outline=azure[0])
    def trim(t:int,w:int,*coords:int) -> None:
        d.line(path(coords),azure[t],width=w,joint="curve")
    def copper(t:int,w:int,*coords:int) -> None:
        d.line(path(coords),METAL[t],width=w,joint="curve")
    # Rear legs and cloven hooves. Far side is colder, almost translucent.
    body(1,49,78,67,76,60,96,51,100,58,111,55,128,59,133,48,133,51,114,40,101)
    trim(3,2,57,86,46,101,55,111,53,129)
    body(2,93,67,102,66,104,87,95,101,92,124,99,131,85,131,87,100,93,89)
    trim(4,2,99,75,99,87,91,101,90,123)
    copper(4,2,86,128,95,128,95,130)
    # Wind lifts the tail into an auspicious-cloud tip.
    body(3,51,75,40,64,34,65,28,71,21,67,14,57,15,53,9,47,13,40,25,38,30,44,
         23,46,22,51,27,56,37,52,42,59,50,58,55,67)
    trim(6,1,47,68,36,60,26,63,19,56,18,48,26,43,23,40,15,43)
    trim(5,1,38,67,33,72,25,73,18,69,16,62)
    trim(4,1,45,62,37,56,30,59,24,55,27,51)
    copper(5,1,13,54,5,49,6,39,15,34,21,36,17,31,8,29)
    copper(6,1,31,57,39,52,42,55)
    # Hindquarters, barrel and arched neck.
    body(2,37,77,41,65,51,58,61,56,73,59,84,58,95,50,104,38,111,32,123,34,
         122,49,115,56,117,72,112,82,100,85,77,86,65,91,57,102,46,115,41,128,
         44,134,30,134,34,129,41,109,44,98,38,91)
    body(3,39,83,43,67,54,60,78,64,93,57,112,37,118,43,109,56,110,67,
         98,78,75,80,62,85,57,92,48,95)
    trim(4,3,41,77,43,68,53,62,64,61,76,64,87,61,99,52,108,40)
    trim(6,1,39,72,44,63,52,59,62,58,74,61,87,58,95,52,101,44)
    trim(4,2,43,84,51,88,60,85,66,77,64,70,59,68)
    trim(5,1,55,88,51,96,49,105,44,111,38,127)
    trim(6,1,47,96,42,90,40,84)
    trim(1,2,66,82,75,85,94,82,105,77,110,68)
    trim(5,2,116,55,115,66,112,72,104,77)
    trim(6,1,117,62,115,72,111,79,100,83)
    copper(4,2,35,127,42,127,42,132,33,132)
    copper(6,1,35,126,41,126)
    # Raised foreleg is tucked under a bronze ankle collar.
    body(3,100,69,112,71,127,65,137,68,138,73,131,87,136,94,126,94,
         125,86,130,75,128,72,112,82,106,82)
    trim(6,1,108,73,125,67,133,67,136,69,136,74,130,85)
    trim(4,2,112,78,125,72,131,71)
    copper(4,2,126,86,132,87,133,92,127,92)
    copper(6,1,126,86,132,87)
    # A braided collar, rings and three small pendants.
    copper(0,4,91,57,98,65,107,68,116,65)
    copper(4,3,92,56,100,64,109,66,115,63)
    copper(6,1,94,57,102,63,108,64,113,63)
    for x,y in ((96,62),(107,66),(114,64)):
        copper(5,1,x,y,x,y+7)
        d.ellipse((x-2,y+6,x+2,y+10),METAL[3],outline=METAL[1])
        d.point((x-1,y+7),METAL[7])
    # Mane flows back along the shoulders in ribbons of cloud.
    for i in range(5):
        x,y=103-i*4,34+i*4
        trim(1,4,x,y,x-10,y+2,x-14,y-2,x-22,y-2,x-28,y+3)
        trim(4,2,x,y,x-10,y+2,x-14,y-2,x-22,y-2,x-28,y+3)
        trim(6,1,x-1,y-1,x-9,y,x-14,y-3,x-22,y-3)
    trim(7,1,85,33,77,30,74,24,81,23,82,26,79,27)
    trim(6,1,83,45,70,40,62,42,56,50,51,51)
    # A stag's branching antlers rendered in bronze and starlight.
    for offset,k in ((5,2),(-4,5)):
        def horn(*coords:int) -> None:
            pins=tuple(v+offset if j%2==0 else v for j,v in enumerate(coords))
            copper(0,4,*pins)
            copper(k,2,*pins)
            if offset<0:
                copper(7,1,*[v-1 if j%2 else v for j,v in enumerate(pins)])
        horn(116,35,104,27,95,18,78,17,70,13,67,7)
        horn(95,18,91,12,90,7)
        horn(106,29,103,19,106,12)
        horn(108,29,115,22,115,14,120,9)
        horn(77,16,76,9,79,4)
    body(3,108,37,98,35,92,28,102,28,111,31,119,29,127,32,131,38,143,42,
         150,42,150,48,140,51,129,49,119,50,114,55,107,52)
    trim(6,1,95,29,103,30,110,34)
    trim(5,2,114,37,121,33,126,35,134,41,145,44)
    trim(6,1,117,30,125,31,132,38,143,42,149,42)
    trim(5,2,117,50,125,46,131,47,139,49,144,49)
    trim(0,2,124,38,129,40)
    trim(7,1,126,39,127,39)
    trim(0,2,146,44,148,44)
    trim(1,1,136,45,142,47,149,46)
    copper(5,1,114,30,118,36,116,45,112,48)
    copper(7,1,117,34,119,36,117,41)
    trim(5,1,124,51,127,57,137,58,142,55,147,57)
    trim(7,1,119,57,124,59,131,60,133,64,129,65)
    # The celestial map is visible under the translucent body.
    stars=[(48,72),(57,67),(66,70),(73,77),(81,74),(85,68),(93,72)]
    d.line(stars,azure[4])
    for x,y in stars+[(127,39),(105,17),(75,4),(41,118)]:
        d.line((x-1,y,x+1,y),azure[6])
        d.line((x,y-1,x,y+1),azure[6])
        d.point((x,y),azure[7])
        m.line((x-1,y,x+1,y),206)
        m.point((x,y),255)
    return img,lamp


def mount(stage: Image.Image,lights: Image.Image) -> None:
    """The broken celestial instrument and its mythic observer."""
    island(stage,302,182,82,121,62)
    island(stage,893,163,84,106,14)
    hart,lights_hart=celestial_hart()
    stage.alpha_composite(hart,(199,43))
    lights.paste(lights_hart,(199,43),hart)
    instrument(stage,lights,891,163,54,-.26)
    needle(stage,lights,824,156,37,6,1)
    needle(stage,lights,957,157,59,7,-1)
    glow(stage,340,99,95,107,TRACES[4],.26)
    glow(stage,859,81,105,116,METAL[6],.27)
    glow(stage,326,82,22,22,TRACES[5],.31)
    glow(stage,902,117,46,39,WISP[4],.37)


def star_wheel() -> Image.Image:
    """A cut-out brass sight with articulated arms, packed below the ink."""
    img=Image.new("RGBA",(256,256))
    d=ImageDraw.Draw(img)
    def pin(r:float,t:float) -> tuple[int,int]:
        return (128+round(r*math.cos(t)),128+round(r*math.sin(t)))
    def ring(r:int,tone:int,w:int) -> None:
        d.ellipse((128-r,128-r,128+r,128+r),outline=METAL[tone],width=w)
    for r,tone,w in ((116,0,9),(114,4,5),(112,2,2),(110,5,1),
                     (94,2,4),(93,6,1),(89,4,2),(49,2,4),(47,6,1)):
        ring(r,tone,w)
    for j in range(96):
        phi=j*math.tau/96
        p,q=pin(97 if j%3==0 else 102,phi),pin(108,phi)
        d.line((p,q),METAL[5 if j%3==0 else 4],width=2)
    for j in range(6):
        phi=j*math.tau/6
        # Arcing braces join the hub and the rim, leaving the star maps visible.
        brace=[pin(31+t*64,phi+.47-.31*t*t) for t in np.linspace(0,1,35)]
        d.line(brace,METAL[0],width=11)
        d.line(brace,METAL[4],width=8)
        d.line([(x,y+2) for x,y in brace],METAL[2],width=4)
        d.line([(x,y-2) for x,y in brace],METAL[6],width=2)
        for r,s in ((51,4),(63,3),(76,5)):
            x,y=brace[int(34*(r-31)/64)]
            d.ellipse((x-s,y-s,x+s,y+s),METAL[1],outline=METAL[5])
            d.point((x-1,y-1),METAL[7])
        # Counterweight with an inset enamelled jade piece.
        diamond=[pin(119,phi),pin(101,phi+.139),pin(82,phi),pin(101,phi-.139)]
        d.polygon(diamond,METAL[4],outline=METAL[0],width=3)
        d.line(diamond[:3],METAL[6],width=3)
        stone=[pin(111,phi),pin(101,phi+.066),pin(90,phi),pin(101,phi-.066)]
        d.polygon(stone,TRACES[2] if j%2 else WISP[2],outline=METAL[0])
        d.line(stone[:3],TRACES[4] if j%2 else WISP[4],width=3)
    ring(38,0,9)
    ring(36,4,5)
    ring(35,6,2)
    ring(26,4,3)
    for i in range(16):
        d.line((pin(19,i*math.pi/8),pin(23,i*math.pi/8)),METAL[5],width=2)
    d.ellipse((113,113,143,143),WISP[1],outline=METAL[5],width=2)
    d.polygon([(128,114),(138,128),(128,141),(119,128)],TRACES[3],outline=METAL[6])
    d.line((128,116,128,139),METAL[7],width=3)
    return img


def dials() -> tuple[Image.Image, Image.Image, Image.Image]:
    """Twelve independently bevelled slabs with broken retaining rings and
    a star chart set inside a moving mechanical sight.
    """
    depth=Y-345
    perspective=1+depth/966
    u=(X-576.)/perspective
    v=depth/(.326*perspective)
    a=np.arctan2(v,u)
    r=np.hypot(u,v)
    theta=np.mod(a+math.pi/12,math.pi/6)-math.pi/12
    radial=r*np.sin(theta)
    outer=r*np.cos(theta)
    drift=(.12*(DUST-.5)+.25*(SPECK-.5)+.33*(BRUSH-.5)+.19*(LONG-.5))
    # Fine slate rays and midnight enamel between petals of the lotus.
    ridges=.08*np.cos(12*a+.24)+.023*np.sin(a*144+2*BRUSH)
    accretion=.073*np.sin(r*.073+LONG*3+BRUSH)+.04*np.sin(r*.034+a*9)
    tile_noise=tile(1002,14,5)
    core=.33+.114*LONG+.083*tile_noise+.13*drift+accretion+ridges*.65
    core+=.072*stepped(1-r/225)-.133*stepped((Y-346)/271)
    grain=stepped(.18+1.2*(tile_noise+.52*LONG-.66))
    groove=np.minimum(np.abs(radial),np.minimum(r%73,73-r%73))
    core-=.17*stepped(4.1-groove)
    core+=.093*stepped(1.4-np.abs(groove-4.8))
    rock=paint(core,INK,38)
    # Arc bands and concentric incisions. Vary bevel brightness continuously
    # across each segment but keep visible breaks on the outermost ring.
    metal=(.26+.21*drift+.084*np.cos(a*14)+.12*np.cos(a*5+r*.056)+.11*grain)
    tone=metal.copy()
    cover=np.zeros_like(r)
    shine=np.zeros_like(r)
    for i,(ring,w) in enumerate(((36,4),(46,2),(81,3),(122,3),(156,4),
                                 (165,5),(178,2),(278,3),(374,2),(402,6),(418,3),
                                 (471,3),(485,4),(501,6),(547,3),(561,4))):
        distance=r-ring
        band=stepped(w+1.-np.abs(distance))
        cover=np.maximum(cover,band)
        tone+=band*(.087+np.sign(-distance)*.13+.078*(i%3))
        shine+=band*stepped(1.2-np.abs(distance+1.8))*.72
    # Enamelled lotus leaves pointed towards each celestial station.
    position=stepped((outer-169)/196,512)
    leaf=np.maximum(0,np.sin(position*math.pi))**.72
    body=stepped((leaf*49-np.abs(radial))*.54)*stepped((outer-176)/16)*stepped((373-outer)/24)
    side=stepped(.43+.23*np.sign(radial)+.19*LONG+.12*tile_noise)
    rock=mix(rock,paint(.13+.17*side+.19*position+drift*.26,AZURITE),body*.65)
    for width,weight in ((51,.83),(43,.61)):
        rim=stepped(1.65-np.abs(np.abs(radial)-leaf*width))
        rim*=stepped((outer-171)/12)*stepped((373-outer)/12)
        cover=np.maximum(cover,rim*weight)
        tone+=rim*.25
        shine+=rim*.49
    central=body*stepped(2.7-np.abs(radial))
    cover=np.maximum(cover,central)
    tone+=central*.18
    # Staggered grooves on the outer register and a knurled escape wheel.
    tooth=np.abs(np.sin(a*96))
    teeth=(tooth<.21)&(r>433)&(r<465)
    diamond=np.abs(radial)*.84+np.abs(r-445)
    cabochon=(diamond<33)
    cover=np.maximum(cover,teeth*.74)
    tone+=teeth*.17
    cover[cabochon]=1
    tone[cabochon]+=.22
    tone[np.abs(diamond-24)<2.6]+=.26
    shine+=stepped(1.27-np.abs(diamond-28))*.81
    edge=((r>501)&(r<545)&(np.abs(radial)>37))
    form=np.sin(19*theta+.06*r)
    sweep=np.abs(r-522+11*form)
    cover[edge&(sweep<2.1)]=1
    tone[edge&(sweep<2.1)]+=.17
    glint=stepped((1.-r/518)*.33+.43*grain+.31*tile_noise)
    rock=mix(rock,paint(tone,METAL,45),cover*.77)
    rock=mix(rock,paint(.13+.56*(diamond/21)+.18*glint,TRACES),stepped(17.-diamond))
    # The central crystal aperture shows a second sky at a greater depth.
    nexus=stepped(161.-r)
    field=tile(1009,10,7)
    nebula=paint(.071+.28*field+.17*LONG+.041*np.cos(r*.114+a*3),NEBULA)
    cold=paint(.042+.24*field+.21*LONG+.04*np.cos(r*.271+a*2),LAPIS)
    nebula=mix(nebula,cold,stepped(1.-r/153))
    rock=mix(rock,nebula,nexus)
    spark=stepped((DUST+.31*tile_noise-1.173)*14)*nexus
    rock=mix(rock,TRACES[-1],spark*.82)
    shine=stepped(shine+spark*.7)
    lit=np.exp(-(np.abs(u)/142)**2-(depth+129)**2/5774)
    rock=mix(rock,METAL[5],stepped(lit*grain*.42))
    # Broken leaves reveal the background in the interstices. The lower
    # arris is extruded: lit bands, darker grooves and a cold underside.
    gap=8.+4*BRUSH+1.2*SPECK
    # The rear meridian carries a separate gem clasp across its break.
    clasp=(np.abs(u)<25)&(v<0)
    wedge=(r>489)&(r<568)&((np.abs(radial)>gap)|clasp)
    plateau=(r<485)|wedge
    rim=np.full((H,W,4),0,dtype=np.uint8)
    rim[:,:,:3]=rock
    rim[:,:,3]=plateau.astype(np.uint8)*255
    top=Image.fromarray(rim)
    ledge=blank()
    cover=Image.fromarray(rim[:,:,3])
    rimg=Image.fromarray(np.uint8((.59+.31*np.sin(a*13)+.064*LONG)*255))
    for h,tone in ((48,INK[0]),(46,INK[1]),(37,METAL[1]),(34,METAL[3]),
                   (32,INK[0]),(27,INK[2]),(22,INK[1]),(15,METAL[1]),
                   (12,METAL[3]),(10,METAL[2]),(7,INK[0]),(4,METAL[4])):
        ledge.paste(tone+(255,),(0,h,W,h+H),cover)
    side=np.array(ledge)
    side[:,:,:3]=np.uint8(side[:,:,:3]*(np.array(rimg)[:,:,None]/255.))
    ledge=Image.fromarray(side)
    ledge.alpha_composite(top)
    d=ImageDraw.Draw(ledge)
    for width,dy,tone in ((20,0,0),(18,1,4),(14,3,2),(11,4,6),(9,5,0)):
        d.polygon([(576,190+dy),(576-width,196),(576-width+2,205),
                   (576,213-dy),(576+width-2,205),(576+width,196)],METAL[tone])
    d.polygon([(576,196),(583,202),(576,208),(569,202)],TRACES[2])
    d.line((570,202,576,197,582,202),TRACES[5])
    d.line((576,198,576,204),TRACES[4])
    shine[(np.abs(X-576)<7)&(Y>197)&(Y<202)]=.81
    return (ledge,Image.fromarray(np.uint8(shine*228*plateau)),
           Image.fromarray(np.uint8(128+np.rint((.37+.46*glint)*9)*14*plateau)))


def pendulum(dst: Image.Image,x:int,y:int,r:int) -> None:
    """A faceted jade weight suspended below the bronze index."""
    d=ImageDraw.Draw(dst)
    d.line((x,0,x,y-2*r),INK[0],width=4)
    d.line((x,0,x,y-2*r),METAL[4])
    for h in range(y-3*r,0,-42):
        d.ellipse((x-4,h-4,x+4,h+4),METAL[2],outline=METAL[5])
        d.point((x,h),METAL[7])
    cap=y-2*r
    d.ellipse((x-6,cap-9,x+6,cap+5),outline=METAL[3],width=3)
    d.arc((x-6,cap-9,x+6,cap+5),200,351,METAL[6])
    corners=[(x,cap),(x+r,y),(x,y+r*2),(x-r,y)]
    d.polygon(corners,TRACES[0],outline=METAL[0],width=3)
    d.polygon([(x,y-2*r+6),(x+r-3,y),(x,y+r*2-5)],TRACES[3])
    d.polygon([(x,y-2*r+7),(x-r+4,y),(x,y+r*2-5)],TRACES[1])
    d.line(corners[:3],METAL[5],width=2)
    d.line((x,y-2*r+5,x,y+r*2-3),TRACES[5],width=2)
    d.line((x-r+2,y,x,y-3,x+r-3,y,x,y+9,x-r+3,y),METAL[4],width=2)
    d.line((x-r+3,y,x,y-3,x+r-2,y),METAL[7],width=2)
    d.line((x,y+r*2-2,x,y+r*2+12),METAL[2],width=3)
    d.ellipse((x-4,y+r*2+7,x+4,y+r*2+15),METAL[4],outline=METAL[0])


def foreground() -> Image.Image:
    """The observer stands between two enormous broken circles."""
    item=blank()
    d=ImageDraw.Draw(item)
    for side in (-1,1):
        def edge(u:int,y:int) -> tuple[int,int]:
            return (u if side==-1 else W-u),y
        profile=sorted(edge(u,v) for u,v in ((0,256),(31,318),(58,393),(86,438),
                                             (93,498),(114,482),(167,537),(207,622)))
        cliff(item,profile,H,742+side,RUIN,side,lean=.096)
        x,y=edge(-49,365 if side==-1 else 406)
        radius=119 if side==-1 else 108
        for shift,width in ((0,22),(22,5)):
            arc_orbit(item,x,y,radius+shift,246+shift,side*.131,width,
                      0,math.tau,decorated=True)
        x,y=edge(92,491)
        needle(item,Image.new("L",(W,H)),x,y,87,14,-side)
        for i in range(14):
            tx,ty=edge(12+(i*34)%140,429+(i*53)%176)
            r=3+(i*7)%11
            d.polygon([(tx-r,ty),(tx,ty-r),(tx+r,ty-2),(tx+r//2,ty+r),(tx-r//2,ty+r)],
                      RUIN[2],outline=RUIN[0])
            d.polygon([(tx-r,ty),(tx,ty-r),(tx+1,ty-1)],RUIN[4])
            d.line((tx-r,ty,tx,ty-r,tx+r,ty-2),RUIN[7],width=2)
    for x,y,r in ((69,66,15),(107,28,10),(1063,42,12),(1118,76,13)):
        pendulum(item,x,y,r)
    return focus_edge(item,2)


def primordial_chaos() -> Layers:
    far,flow,stars=sky()
    stage=blank()
    lights=Image.new("L",stage.size)
    mount(stage,lights)
    floor,etch,gloss=dials()
    stage.alpha_composite(floor)
    lights.paste(etch,(0,0),floor)
    # Four strips of the 256x256 sight run side by side below the material
    # mask. This avoids allocating a 256x1152 strip for just one square.
    ink=Image.new("RGBA",(W,660))
    ink.paste(Image.merge("RGBA",(flow,stars,lights,gloss)).crop((0,0,W,596)),(0,0))
    wheel=star_wheel()
    for i in range(4):
        ink.paste(wheel.crop((0,i*64,256,i*64+64)),(i*256,596))
    return far,stage,foreground(),ink


def preview(far: Image.Image, stage: Image.Image, fg: Image.Image, ink: Image.Image) -> Image.Image:
    comp=far.copy()
    comp.alpha_composite(stage)
    rotor=Image.new("RGBA",(256,256))
    for i in range(4):
        rotor.paste(ink.crop((i*256,596,i*256+256,660)),(0,i*64))
    perspective=1+(Y-345)/966
    u=np.rint((X-576)/perspective*.79+128).astype(int)
    v=np.rint((Y-345)/(.326*perspective)*.79+128).astype(int)
    entry=np.array(rotor)[np.clip(v,0,255),np.clip(u,0,255)]
    entry[:,:,3]=np.rint(entry[:,:,3]*.69).astype(np.uint8)
    comp.alpha_composite(Image.fromarray(entry))
    comp.alpha_composite(fg)
    return comp
