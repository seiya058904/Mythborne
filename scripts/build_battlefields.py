"""Five chapter-specific playable stages. Coordinates are in native pixels."""
from __future__ import annotations

import math
from random import Random

import numpy as np
from PIL import Image, ImageDraw

from build_landscapes import (
    W, H, X, Y, COARSE, FINE, STREAKS, Palette, blank, bridge, cascade, cloud,
    colors, crag, glow, haze, mask, materials, mix, mountain_sea, noise, paint,
    pavilion, sky_rays, stair, stepped,
)
from pixel_lib import XIANTIAN, hex_rgb, lerp_rgb

Layers = tuple[Image.Image, Image.Image, Image.Image, Image.Image]
SEA_ROCK = colors("051827 081f34 0b2e42 104256 186179 469796")
SEA_TILES = colors("070f20 0c1a2c 152a3d 1a3747 265262 48918c")
SEA_ROOF = colors("081c2c 15313e 684240 126276 16858a c68f50 ffb761 fff5bc")
SEA_TRIM = colors("0a1729 193744 255060 487678 d19455")
CORAL = colors("300e27 691830 9a2640 d14949 ff8066")
SEAWEED = colors("031523 073334 0e5751 188476 52a08e")


def polyline(start: tuple[int,int], end: tuple[int,int], steps: int) -> list[tuple[int,int]]:
    x0,y0 = start
    x1,y1 = end
    return [(round(x0+(x1-x0)*i/steps),round(y0+(y1-y0)*i/steps)) for i in range(steps+1)]


def coral(layer: Image.Image, x: int, y: int, length: float, tilt: float, palette: Palette,
          seed: int, branches: int = 4) -> None:
    """Tree coral branches taper and kink as they reach toward the current."""
    rng = Random(seed)
    d = ImageDraw.Draw(layer)
    dark,shadow,bright,sun,tip = palette

    def fork(x0: int, y0: int, angle: float, ln: float, level: int) -> None:
        bend = rng.uniform(-.42,.42)
        x1,y1 = round(x0+ln*math.sin(angle)),round(y0-ln*math.cos(angle))
        points = [(x0,y0),(round(x0+ln*math.sin(angle+bend)*.66),
                           round(y0-ln*math.cos(angle+bend)*.66)),(x1,y1)]
        d.line(points, dark, width=4+level*2)
        d.line(points, shadow if level>2 else bright, width=2+level*2)
        d.line([(px+1,py) for px,py in points], bright if level>1 else sun)
        if level > 0:
            for j in range(level*2):
                dx,dy = points[j%3]
                u,v = dx+rng.randint(-level,level), dy+rng.randint(-level,level)
                d.point((u,v),sun if j%3==0 else shadow)
        if level > 0:
            for j in (-1,1):
                new = angle*.77+j*rng.uniform(.28,.83)
                fork(x1,y1,new,ln*rng.uniform(.48,.8),level-1)
            if level >= 2:
                fork(*points[1],angle+rng.choice((-1,1))*1.3,ln*.71,level-2)
        else:
            d.ellipse((x1-1,y1-2,x1+1,y1), sun)
            d.point((x1,y1-2),tip)

    fork(x,y,tilt,length,branches)


def kelp(layer: Image.Image, x: int, y: int, reach: int, height: int, seed: int) -> None:
    rng = Random(seed)
    d = ImageDraw.Draw(layer)
    ink, shade, top, rim, tip = SEAWEED
    for _ in range(12):
        side = rng.uniform(-1,1)
        h = round(height*rng.uniform(.42,1))
        u = rng.random()*4
        def stem(k: int, side_offset: float) -> tuple[int,int]:
            t = k/h
            w = 1.5 + math.sin(t*math.pi)*height*.065
            return round(x+side*reach*t + math.sin(t*8+u)*height*.065 + side_offset*w),y-k

        back = [stem(k,-.6) for k in range(h)]
        front = [stem(k,.6) for k in range(h)]
        d.polygon(back+front[::-1], rng.choice((ink,shade,top)))
        d.line(front, rng.choice((top,rim)))
        d.line(back, ink)
        d.point(front[-1],tip)


def sea_dragon(layer: Image.Image) -> None:
    """A single ribbon-bodied dragon above the palace, behind the light shafts."""
    d = ImageDraw.Draw(layer)
    shadow, core, mane, rim, horn = colors("0a314a 123d57 19556b 268390 62afaa")
    centers = []
    for x in range(46,301):
        t = (x-46)/254
        y = 62 + 19*math.sin(11*t-1.4) + 8*math.cos(15*t) - 11*math.sin(t*math.pi)
        centers.append((x,round(y)))
    for i, (x,y) in enumerate(centers):
        r = 1+round(7.5*i/254)
        if i%5 == 0:
            d.polygon([(x-3,y-r+1),(x-r-5,y-r*2-1),(x+3,y-r)],core)
        d.ellipse((x-r,y-r,x+r,y+r),core)
    for i,(x,y) in enumerate(centers):
        r = 1+round(7.5*i/254)
        d.line((x,y-r+1,x,y+r-2),shadow)
        d.point((x,y+r-1),mane)
        if i%8 == 0:
            d.line((x-2,y-1,x+1,y+1,x+3,y-2),core)
        if i%5 == 1:
            d.line((x-1,y+r-2,x+1,y+r),rim)
    x,y = centers[-1]
    def points(coords: list[tuple[int,int]]) -> list[tuple[int,int]]:
        return [(x+a,y+b) for a,b in coords]
    d.polygon(points([(-16,-4),(-23,-15),(-5,-9),(-10,-18),(2,-11),(14,-11),
                      (22,-4),(31,-3),(33,1),(25,5),(21,4),(25,9),(15,9),
                      (10,12),(6,8),(3,15),(-6,10),(-20,12),(-10,5)]),shadow)
    for k in (0,8):
        d.line(points([(11+k,-6),(4+k,-14),(-2+k,-16),(-13+k,-23)]),core,width=2)
        d.line(points([(-4+k,-17),(-3+k,-24)]),mane)
        d.line(points([(-8+k,-20),(-14+k,-19)]),mane)
        d.line(points([(11+k,-7),(6+k,-14),(1+k,-16)]),rim)
    d.line(points([(-11,-13),(7,-8),(15,-8),(22,-3),(31,-3),(33,0)]),rim)
    d.line(points([(9,-4),(16,-2),(20,-4)]),horn,width=2)
    d.line(points([(3,-7),(15,-5),(19,-6)]),mane)
    d.point((16+x,y-3),hex_rgb("f4d688"))
    d.line(points([(18,1),(24,3),(31,1)]),mane)
    d.line(points([(31,0),(34,5),(32,11),(24,18),(23,27)]),core)
    d.line(points([(29,1),(39,4),(47,3),(53,-2)]),rim)
    # Clawed forefeet and streamers along the mane.
    for i in (106,214):
        px,py = centers[i]
        d.line([(px,py),(px+6,py+10),(px+2,py+19),(px+8,py+23)],shadow,width=3)
        for k in range(3):
            d.line([(px+6,py+22),(px+8+k*3,py+20+k),(px+9+k*3,py+23+k)],core)
    for i in (5,11,14):
        d.line(points([(-1,i//2),(-14,i),(-23,i-2),(-30,i+3)]),mane)


def pearl_post(layer: Image.Image, x: int, y: int, size: int, palette: Palette = SEA_TRIM) -> None:
    d = ImageDraw.Draw(layer)
    dark, stone, edge, bright, gold = palette
    a = size
    for j,(radius,top,bottom) in enumerate(((a+4,-3,0),(a+1,-7,-4),(a-1,-19,-8),
                                           (a+2,-22,-20),(a+4,-24,-23))):
        d.rectangle((x-radius,y+top,x+radius,y+bottom), stone, outline=dark)
        d.line((x-radius+1,y+top,x+radius-1,y+top),gold if j in (1,3) else bright)
        d.line((x-radius+2,y+top+1,x-radius+2,y+bottom),edge)
    d.line((x-a+3,y-18,x,y-13,x+a-3,y-18),edge)
    d.line((x,y-15,x,y-10),bright)
    r = max(2, round(size*.69))
    cy = y-24-r
    d.ellipse((x-r,cy-r,x+r,cy+r),hex_rgb("08afa8"),outline=dark)
    d.ellipse((x-r+1,cy-r+1,x+r-2,cy+r-2),hex_rgb("47cbb3"))
    d.ellipse((x-r+2,cy-r+1,x+r-3,cy+r-4),hex_rgb("89f0cc"))
    d.line((x-r+2,cy,x-r+3,cy-r+2,x,cy-r+1),hex_rgb("e4fff0"))
    glow(layer,x,cy,4*r,4*r,hex_rgb("46ffe3"),.36)
    for sign in (-1,1):
        d.line((x+sign*r,y-23,x+sign*(r+4),cy-1,x+sign*(r+2),cy-3),gold,width=2)
        d.point((x+sign*(r+2),cy-3),hex_rgb("ffd477"))


def crystal_reef(layer: Image.Image, x: int, y: int, h: int, seed: int) -> None:
    """Clustered rock crystal prisms with suspended gold fragments."""
    colorset = colors("070f25 0d3055 155375 147678 67c7b1 b6f2c6")
    rng = Random(seed)
    d = ImageDraw.Draw(layer)
    for i in (3,-3,0,-1,2,-2,1):
        angle = i*.27+rng.uniform(-.08,.08)
        a = (math.sin(angle),-math.cos(angle))
        b = (-a[1],a[0])
        ox,oy = x+i*h*.1,y+rng.uniform(-1,6)
        length = h*max(.3,1-abs(i)*.155)*rng.uniform(.84,1.06)
        def p(f: float, n: float) -> tuple[int,int]:
            return round(ox+length*(f*a[0]+n*b[0])), round(oy+length*(f*a[1]+n*b[1]))
        d.polygon([p(0,-.09),p(.73,-.09),p(1,0),p(.83,.1),p(0,.1)],colorset[1],outline=colorset[0])
        d.polygon([p(.03,-.09),p(.73,-.09),p(.85,.01),p(.03,.01)],colorset[2])
        d.polygon([p(.73,-.09),p(1,0),p(.85,.01)],colorset[4])
        d.polygon([p(1,0),p(.85,.01),p(.83,.1)],colorset[3])
        d.line([p(.15,-.09),p(.73,-.09),p(1,0)],colorset[4])
        d.line([p(.87,0),p(.43,0)],colorset[3])
        d.point(p(1,0),colorset[5])
        d.point(p(.61,.05),hex_rgb("e8b678"))


def sea_scales(stage: Image.Image) -> None:
    # Inset bands of gilt overlapping scales on the flanks. A second, quieter
    # pattern runs across the marble in a physically different orientation.
    z = np.maximum(0,Y-151)
    u = (X-384) / (1+z/181)
    v = z/(1+z/181)
    distance = np.abs(u)
    bands = (distance>=139) & (distance<=172)
    transverse = (v%12)-6
    riser = ((distance-138)%14)-3
    r = np.hypot(riser,transverse*1.12)
    scale = ((r<8.2)&(r>6.8) | (r<5.2)&(r>4)) & (riser>1)
    edge = (np.abs(distance-134)<.6) | (np.abs(distance-138)<1.2) | (np.abs(distance-173)<1.1)
    plate = np.asarray(stage)
    t = mix(plate[:,:,:3],hex_rgb("0b2532"),bands*.43)
    t = mix(t,hex_rgb("377072"),(scale&bands)*.62)
    t = mix(t,hex_rgb("a17c58"),edge*.49)
    # Sloping arcs of refracted light visible even without the moving shader.
    caustic = np.sin(.091*u+1.42*np.sin(.27*v+.8*COARSE)) + np.cos(.19*v+np.cos(.13*u)*.92)
    t = mix(t,hex_rgb("379dad"),stepped((.08-np.abs(caustic))/.08,4)*.17)
    rgb = np.array(stage)
    rgb[:,:,:3] = t
    rgb[plate[:,:,3]==0] = 0
    stage.paste(Image.fromarray(rgb))


def stage_grid(seed: int, palette: Palette, *, y0: int = 151, rear: int = 205,
               taper: float = .89) -> Image.Image:
    """A shallow board with weathered lapis courses and foreshortened joints."""
    z = np.maximum(0,Y-y0)
    u = (X-W/2) / (1+z/181)
    v = z/(1+z/181)
    rows = np.floor(v / 11)
    slabs = u/35 + (rows%2)*.5
    sy, sx = v%11, slabs%1
    key = (rows*71 + np.floor(slabs)*53 + seed) % 157
    patina = np.sin(u*.13 + np.sin(v*.15)*4 + COARSE*1.8)
    luma = .51 + .065*patina + .105*COARSE + .052*FINE + (key/157-.5)*.063
    luma += .088*np.maximum(0,1-np.abs(X-384)/283) - z/1300
    luma -= .19*(sy < .58) + .13*(sx < .026)
    luma += .12*((sy > .58)&(sy < 1.15)) + .082*((sx > .026)&(sx < .05))
    luma += .022*(STREAKS-.5)
    rgb = paint(luma,palette,28)
    edge = rear + np.minimum(z,65)*1.8 + np.maximum(0,z-65)*taper
    border = edge - np.abs(X-384)
    footprint = (Y >= y0) & (border >= 0)
    rgb = mix(rgb,palette[0],stepped((23-border)/23)*.62)
    rgba = np.dstack((rgb,footprint.astype(np.uint8)*255))
    rgba[~footprint,:] = 0
    return Image.fromarray(rgba)


def shell_inlay(stage: Image.Image) -> None:
    """Carved scallops and a pearl at the centre of a foreshortened rosette."""
    line, glow_line, gold = colors("296574 699985 b78f53")
    temp = blank()
    d = ImageDraw.Draw(temp)
    cx, cy = 384,217
    def point(r: float, a: float) -> tuple[int,int]:
        return round(cx+math.cos(a)*r),round(cy+math.sin(a)*r*.38)

    for r in (35,89,105,110):
        d.ellipse((cx-r,cy-round(r*.38),cx+r,cy+round(r*.38)), outline=(*line,170))
    for i in range(16):
        a = math.pi*i/8
        d.line([point(35,a-.1), point(56,a-.16), point(88,a), point(56,a+.16),
                point(35,a+.1)],(*line,144))
        d.line([point(58,a),point(84,a)],(*glow_line,94))
        d.polygon([point(91,a),point(96,a-.07),point(101,a),point(96,a+.07)],(*gold,128))
        d.line([point(112,a),point(122 if i%2 else 133,a)],(*glow_line,92))
    for i in range(3):
        r = 26-i*6
        d.arc((cx-r,cy-r//2,cx+r,cy+r//2),15+65*i,254+i*65,fill=(*glow_line,140))
    d.ellipse((cx-7,cy-3,cx+7,cy+3),(*glow_line,195))
    for side in (-1,1):
        def wave(*xy: int) -> list[tuple[int,int]]:
            return [(cx+side*dx,cy+dy) for dx,dy in zip(xy[::2],xy[1::2])]
        d.line(wave(111,1,128,-2,134,-8,141,-10,150,-8,153,-3,147,0,138,-1,141,-5,146,-5),
               (*glow_line,125))
        d.line(wave(113,7,128,2,148,3,164,-3,179,-2,198,4),(*line,149),width=2)
        d.line(wave(115,10,130,6,169,6,189,9,196,15,186,17,178,13,183,10),
               (*glow_line,129))
        d.line(wave(129,-11,142,-14,155,-10,170,-11,184,-16),(*gold,126))
        d.line(wave(138,7,155,10,176,18,177,24),(*line,136))
        d.line(wave(119,-3,111,-12,92,-15,78,-24,68,-29),(*line,160))
    stage.alpha_composite(temp)


def east_sea() -> Layers:
    """东海龙宫. The tide arches above a sunken palace and a shell-inlaid quay."""
    water = noise(155,44,4) + .5*noise(83,12,2) + .32*noise(531,4,1)
    light = np.exp(-((X-417)/262)**2-((Y-17)/113)**2)
    base = (.1 + .72*light + .12*COARSE + .03*FINE - .16*Y/H)
    base += (.28 * (water-.69) + .08*STREAKS) * stepped(1-Y/49)
    rgb = paint(base, colors("030e1b 061a2d 0a2940 0b3e59 105775 188791 43b59f 95dacc"), 56)
    far = Image.fromarray(rgb).convert("RGBA")
    lamps = mask()
    d = ImageDraw.Draw(far)
    rng = Random(430)
    for _ in range(145):
        x,y = rng.randrange(0,W),rng.randrange(0,189)
        d.point((x,y),rng.choice(colors("145161 125364 2c6d77 418489")))
    sea_dragon(far)
    # Distant courts merge into a turquoise haze.
    for x,y,w,h in ((56,29,160,312),(183,79,88,144),(551,63,114,150),
                    (128,82,122,186),(619,29,114,206),(746,58,155,223)):
        crag(far,x,y,w,h,SEA_ROCK,x,light=1 if x<380 else -1,drift=.08)
    for x,b,r in ((148,110,27),(214,122,23),(289,119,16),(473,111,17),
                  (556,103,31),(634,102,21)):
        pavilion(far,x,b,r,2,SEA_ROOF,b)
    haze(far,48,160,hex_rgb("207e83"),.74)
    # Jade bridges behind the main gate.
    bridge(far,178,340,127,4,SEA_TRIM)
    bridge(far,428,589,130,4,SEA_TRIM)
    for x,y,w,h in ((188,124,135,177),(559,124,150,168),(384,108,164,169),
                    (102,115,134,190),(720,101,167,225)):
        crag(far,x,y,w,h,SEA_ROCK,x,flat=.62,light=1 if x<380 else -1)
    for x,y,h in ((182,128,53),(338,115,56),(430,114,62),(579,128,48),
                  (283,135,40),(480,135,38)):
        crystal_reef(far,x,y,h,x)
    for x,b,r,n in ((196,125,35,2),(567,125,38,2),(323,121,28,1),
                    (445,121,28,1),(384,107,47,2)):
        pavilion(far,x,b,r,n,SEA_ROOF,x,lamps)
    # A pearl cradled in coral branches crowns the Dragon King's audience hall.
    d.ellipse((379,31,389,41),hex_rgb("0c5373"),outline=hex_rgb("d09f6b"))
    d.ellipse((380,32,388,40),hex_rgb("79e8d3"))
    d.ellipse((381,33,385,36),hex_rgb("dcffed"))
    d.line((372,30,378,41,384,44,390,41,396,30),hex_rgb("c68f50"),width=2)
    d.line((372,29,375,35,378,36),hex_rgb("ffdc93"))
    d.line((396,29,393,35,390,36),hex_rgb("ffdc93"))
    glow(far,384,36,30,24,hex_rgb("4ff0da"),.38)
    stair(far,384,107,10,39,49,SEA_TRIM)
    bridge(far,270,348,144,2,SEA_TRIM)
    bridge(far,420,506,144,2,SEA_TRIM)
    for x,y in ((181,123),(557,120),(322,115),(444,115),(384,100)):
        glow(far,x,y,45,38,hex_rgb("ffbe62"),.34)
    haze(far,61,165,hex_rgb("0c2636"),.66)
    haze(far,152,244,hex_rgb("061422"),.87)
    # Iridescent reef shelves and kelp frame both sides of the board.
    for x,y,side in ((19,61,1),(75,123,1),(712,116,-1),(752,53,-1)):
        crag(far,x,y,171,298,SEA_ROCK,x,light=side,drift=-side*.18)
        kelp(far,x,y+26,51,103,x)
        coral(far,x+side*13,y+11,18,side*.48,colors("092235 0d3544 185060 257584 358a8e"),x)
        crystal_reef(far,x+side*17,y+77,76,x)
    haze(far,184,329,hex_rgb("051321"),.92)
    rays = sky_rays(stepped((186-Y)/147),432,-10,55,.41)
    rays += sky_rays(stepped((176-Y)/145),299,11,14,.63)*.67
    rays += sky_rays(stepped((142-Y)/110),602,-2,24,.51)*.68
    rgb = mix(np.asarray(far)[:,:,:3],hex_rgb("7cf8dc"),stepped(rays)*.18)
    far = Image.fromarray(rgb).convert("RGBA")
    currents = Image.fromarray((stepped(water*.82) * stepped((49-Y)/45)*255).astype(np.uint8))

    stage = stage_grid(13,SEA_TILES)
    sea_scales(stage)
    shell_inlay(stage)
    d = ImageDraw.Draw(stage)
    d.rectangle((163,151,605,164),SEA_TRIM[0])
    for y,col in ((152,SEA_TRIM[3]),(154,SEA_TRIM[2]),(162,SEA_TRIM[1]),
                  (165,SEA_TRIM[2]),(168,SEA_TRIM[1])):
        d.line((166,y,602,y),col)
    for x in range(168,594,12):
        d.line((x,160,x+5,156,x+10,160,x+12,159),SEA_TRIM[2])
        d.line((x+5,156,x+7,157),SEA_TRIM[3])
    for x in range(172,601,42):
        d.line((x-2,157,x,145,x+2,157),SEA_TRIM[1],width=3)
        d.line((x-2,149,x,144,x+2,149),SEA_TRIM[3])
        d.point((x,144),SEA_TRIM[-1])
    for side in (-1,1):
        def at(n: int) -> int:
            return 384 + side*n

        path = [(at(202),151),(at(312),218),(at(403),330)]
        d.line(path, SEA_TRIM[0], width=18)
        d.line(path, SEA_TRIM[2], width=10)
        d.line([(tx,ty-4) for tx,ty in path], SEA_TRIM[3], width=2)
        d.line([(tx,ty-5) for tx,ty in path], SEA_TRIM[4])
        for j in range(2):
            for px,py in polyline(path[j],path[j+1],12):
                d.line((px,py-3,px,py+4),SEA_TRIM[0])
                d.point((px+side,py-2),SEA_TRIM[4])
        for x,y,h in ((272,203,32),(295,215,40)):
            crystal_reef(stage,at(x),y-22,h,x)
        pearl_post(stage,at(225),168,10)
        pearl_post(stage,at(318),226,12)
        glow(stage,at(310),228,46,23,hex_rgb("259f9a"),.31)
        glow(stage,at(213),168,40,22,hex_rgb("259f9a"),.27)
    fg = blank()
    for side,x in ((1,0),(-1,W-1)):
        kelp(fg,x+side*9,267,45,169,x+21)
        kelp(fg,x+side*58,435,76,148,x+55)
        coral(fg,x+side*70,324,28,side*.65,colors("250e2a 521430 801833 b93447 ea5a50"),x+71,3)
        coral(fg,x+side*6,312,44,side*.45,CORAL,x+3)
        coral(fg,x+side*28,389,48,side*.53,CORAL,x+27)
        crystal_reef(fg,x+side*9,368,87,x+45)
        kelp(fg,x+side*43,444,107,124,x+7)
        crag(fg,x+side*7,365,143,144,SEA_ROCK,x+352,light=side)
        kelp(fg,x+side*59,445,88,60,x+284)
    return far,stage,fg,materials(currents,lamps,rays)


BASALT = colors("100f18 211727 2c1d2a 4c2630 822f31 d84a29")
FURNACE = colors("130e19 2e1824 6c2326 291826 603039 a2432a f98d39 ffc662")
PIT = colors("731724 c72b1a f96318 ffad32 fff6a3")
IRON = colors("0d0c16 2d1a2a 5a2732 a9422b f98738")
FLAME = colors("e62e14 f9721a ffab2e fff6a0")


def chain(layer: Image.Image, p: tuple[int,int], q: tuple[int,int], sag: int,
          link: float, palette: Palette = IRON) -> None:
    """Alternately face-on and edge-on forged links along a slack cable."""
    d = ImageDraw.Draw(layer)
    ink, back, iron, lit, rim = palette
    n = max(1,round((math.dist(p,q) + abs(sag)*.65)/link))
    for i in range(n):
        t = (i+.5)/n
        x = p[0] + (q[0]-p[0])*t
        y = p[1] + (q[1]-p[1])*t + 4*sag*t*(1-t)
        tilt = math.atan2(q[1]-p[1] + 4*sag*(1-2*t), q[0]-p[0])
        cs,sn = math.cos(tilt),math.sin(tilt)

        def pt(u: float,v: float) -> tuple[int,int]:
            return round(x+link*(u*cs-v*sn)),round(y+link*(u*sn+v*cs))

        if i%2:
            d.line([pt(-.69,0),pt(.69,0)],ink,width=max(3,round(link*.53)))
            d.line([pt(-.61,0),pt(.61,0)],iron,width=max(1,round(link*.24)))
            d.line([pt(-.5,-.11),pt(.2,-.11)],lit)
        else:
            u = [pt(-.72,0),pt(-.44,-.34),pt(.42,-.34),pt(.72,0),
                 pt(.43,.34),pt(-.43,.34),pt(-.72,0)]
            d.line(u,ink,width=max(3,round(link*.42)))
            d.line(u,back,width=max(1,round(link*.24)))
            d.line(u[:4],iron,width=max(1,round(link*.18)))
            d.line(u[1:3],lit)
            d.point(u[2],rim)
            d.line(u[4:6],iron)


def fire(layer: Image.Image, lamps: Image.Image | None, x: int, y: int,
         radius: int, seed: int) -> None:
    rng = Random(seed)
    d = ImageDraw.Draw(layer)
    m = ImageDraw.Draw(lamps) if lamps else None
    for i,color in enumerate(FLAME):
        r = max(1,round(radius*(1-i*.21)))
        for _ in range(r+1):
            dx = rng.randrange(-r,r)
            h = round(r*rng.uniform(1.25,3.45)*(1-abs(dx/r)*.6))
            a = rng.choice((-1,1))
            k = max(1,r//2)
            tx = x+dx
            points = [(tx-k,y), (tx-k+a*k,y-h//2), (tx,y-h*2//3),
                      (tx+a*k,y-h), (tx+2,y-h//2), (tx+k,y)]
            d.polygon(points,color)
            if m:
                m.polygon(points,rng.randint(75,216))
        y += 1
    for _ in range(radius):
        ax = x+rng.randint(-radius,radius)
        ay = y-rng.randint(radius*2,radius*5)
        d.line((ax,ay,ax+1,ay-2),rng.choice(FLAME[1:3]))
        if m:
            m.point((ax,ay),211)
    glow(layer,x,y-radius,5*radius,6*radius,FLAME[1],.32)


def brazier(layer: Image.Image, x: int, base: int, r: int,
            lamps: Image.Image | None = None) -> None:
    """Votive tripod with a fire bowl and horned handles."""
    ink, main, iron, lit, rim = IRON
    d = ImageDraw.Draw(layer)
    y = base-round(1.55*r)
    for side in (-1,1):
        u = x+round(.59*side*r)
        v = x+round(.86*side*r)
        d.polygon([(u-2,y),(u+2,y),(v+3,base),(v-3,base)],main,outline=ink)
        d.line((u,y,v,base),lit)
        d.line((v-3,base,v+3,base),ink,width=3)
        d.line((v-3,base-1,v+3,base-1),lit)
        d.line((u,y-1,u+side*r//2,y-r//2,u+side*r//2,y-r),main,width=3)
        d.line((u,y-1,u+side*r//2,y-r//2,u+side*r//2,y-r),lit)
    fire(layer,lamps,x,y-r//3,r*2//3,x)
    d.polygon([(x-r,y),(x+r,y),(x+r//2,y+r*2//3),(x-r//2,y+r*2//3)],main,outline=ink)
    d.line((x-r-1,y,x+r+1,y),lit,width=2)
    d.line((x-r+2,y-1,x+r-2,y-1),rim)
    d.line((x-r//2,y+r//2,x+r//2,y+r//2),iron)
    for z in range(x-r//2,x+r//2,max(2,r//4)):
        d.line((z,y+1,z,y+r//3),ink)
        d.point((z+1,y+2),lit)
    glow(layer,x,y,4*r,3*r,FLAME[1],.27)


def shackle(layer: Image.Image, x: int, y: int, r: int) -> None:
    d = ImageDraw.Draw(layer)
    for width,col in ((r+2,IRON[0]),(r,IRON[2]),(r-2,IRON[1])):
        d.ellipse((x-width,y-width,x+width,y+width),outline=col,width=3)
    d.arc((x-r,y-r,x+r,y+r),220,325,fill=IRON[4])
    d.line((x-r,y,x,y+2,x+r,y),IRON[0],width=4)
    d.line((x-r,y-1,x,y+1,x+r,y-1),IRON[3])
    d.line((x,y+r-2,x,y+r+6),IRON[3],width=2)
    d.polygon([(x,y+r+4),(x-4,y+r+11),(x,y+r+19),(x+4,y+r+11)],IRON[1],outline=IRON[3])
    d.line((x,y+r+8,x,y+r+13),FLAME[1])
    d.point((x,y+r+11),FLAME[-1])


def fractured_stone(seed: int, palette: Palette, y0: int, cell: int = 29) -> tuple[np.ndarray,np.ndarray]:
    """Jittered basalt joints projected into a tilted plane. The two nearest
    stone distances yield a continuous fissure map for molten or astral light.
    """
    z = np.maximum(0,Y-y0)
    falloff = 1+z/200
    u = (X-384)/(cell*falloff) + (FINE-.5)*.045
    v = z/(cell*falloff*.48) + (COARSE-.5)*.086
    x0,y1 = np.floor(u).astype(int), np.floor(v).astype(int)
    rng = np.random.default_rng(seed)
    centers = rng.random((64,64,3), dtype=np.float32)
    d0 = np.full_like(X,10)
    d1 = np.full_like(X,10)
    value = np.zeros_like(X)
    for row in range(-1,2):
        for col in range(-1,2):
            ix,iy = x0+col, y1+row
            pt = centers[iy%64,ix%64]
            a,b = ix+pt[:,:,0]*.76+.12-u, iy+pt[:,:,1]*.76+.12-v
            d = a*a + b*b
            value = np.where(d<d0,pt[:,:,2]+b*.23+a*.07,value)
            d1 = np.minimum(d1,np.maximum(d,d0))
            d0 = np.minimum(d0,d)
    dist = (np.sqrt(d1)-np.sqrt(d0))*cell*.52
    face = .32 + .103*value + .13*COARSE + .053*FINE + .027*STREAKS
    face += .075*np.maximum(0,1-np.abs(X-384)/275) - z/1100
    face -= .23*(dist < .74)
    face += .097*((dist > .74)&(dist < 1.35))
    return paint(face,palette,34),dist


def bull_gate(layer: Image.Image, lamps: Image.Image) -> None:
    """A taotie-faced mountain gate. Incurved horns, ringed brow, hot throat."""
    d,m = ImageDraw.Draw(layer), ImageDraw.Draw(lamps)
    ink, dark, plane, ridge, copper, gold, hot = colors("180f1c 281626 41202c 6d3032 ab4b2d e57d31 ffc85b")
    x = W//2
    rng = Random(715)
    for side in (-1,1):
        def pts(*v: int) -> list[tuple[int,int]]:
            return [(x+side*dx,y) for dx,y in zip(v[::2],v[1::2])]
        # The octagonal gate carries the weight of the iron brow.
        d.polygon(pts(0,62,38,65,64,84,80,152,0,152),dark)
        d.polygon(pts(35,91,61,97,69,146,48,148),plane)
        d.polygon(pts(40,103,55,92,55,129,41,144),ink)
        # Canted buttress, studded bronze column and furnace grille.
        d.line(pts(61,100,71,146,50,147,49,136,44,136,60,140,55,101),ridge,width=2)
        d.line(pts(59,104,63,121,63,131,67,144),copper)
        d.line(pts(41,103,36,126,37,128,33,136,22,137),gold)
        d.line(pts(37,102,33,117,30,117,25,137),copper)
        d.line(pts(0,134,21,134,29,124,32,109),ridge,width=2)
        d.polygon(pts(0,136,21,136,27,130,29,151,0,151),ink)
        d.polygon(pts(1,139,20,139,24,135,24,151,1,151),ridge)
        for u in range(0,26,4):
            d.line(pts(u,138,u,151),ink,width=2)
            d.line(pts(u+2,144,u+2,150),FLAME[1])
            m.line(pts(u+2,143,u+2,150),195)
        for j in range(5):
            u,v = 46,108+j*5
            d.line(pts(u,v-1,u+1,v,u,v+1,u-1,v),copper)
            d.point((x+side*u,v),gold)
        for u,v in ((57,108),(62,128)):
            d.line(pts(u,v-3,u+3,v,u,v+3,u-3,v,u,v-3),ridge)
            d.line(pts(u,v-3,u+3,v,u,v+2),gold)
        d.line(pts(61,100,73,148,82,148),ink,width=2)
        d.line(pts(65,98,75,140,81,138),copper)
        d.line(pts(20,150,81,150),ridge,width=3)
        d.line(pts(28,149,76,149),copper)
        d.polygon(pts(1,54,11,47,27,52,56,71,34,98,28,117,15,133,0,135),dark,outline=ink)
        d.polygon(pts(0,55,15,52,39,72,26,88,12,95,0,113),plane)
        # Sculpted horns rise in a continuous curve before tapering to a point.
        horn = pts(38,79,51,70,77,69,96,62,108,50,115,37,116,18,120,28,119,48,
                   112,65,100,77,81,86,53,92,30,84)
        d.polygon(horn,ink)
        d.polygon(pts(47,77,78,70,98,62,111,47,116,27,114,50,105,67,87,78,45,86),plane)
        d.polygon(pts(49,75,75,70,94,63,108,49,114,39,106,59,89,72,56,80),ridge)
        d.line(horn[1:8],hot)
        d.line(horn[9:14],copper)
        d.line(pts(54,73,70,72,94,64,106,55),gold)
        d.line(pts(55,84,79,79,95,72,109,58),dark)
        for j in range(3):
            u,y = 56+8*j,70-round(j*.6)
            d.line(pts(u,y,u+3,y+7,u+3,87-j),ink,width=4)
            d.line(pts(u+1,y,u+4,y+6,u+4,86-j),copper,width=2)
            d.line(pts(u+2,y,u+5,y+5),gold)
            d.point((x+side*(u+2),y),hot)
        # Swept ears and fluted temple guards.
        d.polygon(pts(35,86,60,92,86,91,70,101,48,99,38,105),ink)
        d.line(pts(43,89,60,93,82,92,67,98),copper)
        d.line(pts(39,90,53,96,75,95),plane,width=2)
        d.polygon(pts(34,79,46,65,55,77,53,91,42,103,35,95),plane,outline=ink)
        d.line(pts(34,81,45,67,53,79,44,94,46,83,40,83),copper)
        d.line(pts(36,85,46,73,50,79,46,83),gold)
        d.line(pts(44,91,40,104,31,113),copper,width=2)
        # Mythic beast brow and slanted incandescent eye.
        d.polygon(pts(4,81,13,76,40,79,29,98,12,104,7,97),ink)
        d.polygon(pts(8,90,17,91,37,84,26,96,15,97),FLAME[0])
        eye = pts(11,91,21,91,33,87,24,94,16,95)
        d.polygon(eye,FLAME[2])
        m.polygon(eye,255)
        d.line(pts(14,92,21,92,29,89),FLAME[3])
        d.line(pts(22,91,21,94),dark)
        d.polygon(pts(2,70,13,65,33,68,41,61,37,72,16,79,10,89),ridge,outline=ink)
        d.line(pts(5,71,15,68,29,70,37,66),gold)
        d.line(pts(9,88,14,83,40,76,34,83,16,89),copper,width=2)
        d.line(pts(17,85,30,81,38,77),hot)
        d.line(pts(13,102,27,99,35,94,30,103,21,111),ridge,width=2)
        d.line(pts(36,97,31,104,19,110),gold)
        d.polygon(pts(1,94,9,100,13,109,20,112,21,117,14,124,0,124),plane,outline=ink)
        d.line(pts(0,105,7,108,11,112,18,113,17,117),copper,width=2)
        d.polygon(pts(7,117,12,113,16,115,11,119,7,120),ink)
        d.line(pts(2,120,6,122,15,121,21,115),gold)
        d.polygon(pts(18,120,25,113,26,123,20,133),gold,outline=ink)
        d.line(pts(20,121,23,117,21,128),hot)
        for _ in range(38):
            u,v = rng.randint(2,45), rng.choice((rng.randint(68,78),rng.randint(97,111)))
            px = (x+side*u,v)
            if layer.getpixel(px)[:3] in (dark,plane,ridge):
                d.point(px,rng.choice((ink,plane,ridge)))
    # Bronze forehead plaque and a hot diamond in its centre.
    d.polygon([(x,36),(x+16,61),(x,96),(x-16,61)],ink)
    for h,w,col in ((24,12,copper),(19,10,plane),(14,7,gold),(10,5,FLAME[0]),(8,3,hot)):
        d.polygon([(x,62-h),(x+w,61),(x,62+h),(x-w,61)],col)
    d.line((384,57,384,67),FLAME[3])
    m.line((384,55,384,69),255,width=3)
    d.ellipse((375,117,393,132),outline=ink,width=4)
    d.arc((376,117,392,131),-28,205,fill=gold,width=2)
    d.arc((376,117,392,131),55,139,fill=hot)
    for px in (363,405):
        glow(layer,px,92,32,17,FLAME[0],.56)
    glow(layer,384,62,24,32,FLAME[1],.34)


def magma(delta: Image.Image, flow: Image.Image, path: list[tuple[int,int]], w: int, seed: int) -> None:
    rng = Random(seed)
    d,m = ImageDraw.Draw(delta), ImageDraw.Draw(flow)
    bank = []
    for a,b in zip(path,path[1:]):
        for x,y in polyline(a,b,max(1,round(math.dist(a,b)/3))):
            bank.append((x+rng.randint(-1,1),y))
    d.line(bank,PIT[0],width=w+4)
    d.line(bank,PIT[1],width=w+1)
    d.line(bank,PIT[2],width=w)
    d.line(bank,PIT[3],width=max(1,w//2))
    m.line(bank,rng.randint(97,195),width=w)
    for x,y in bank:
        dx = rng.randint(-w//2,w//2)
        tx = x+dx
        d.line((tx,y,tx,y+rng.randint(1,3)),PIT[rng.choice((1,2,3,4))])
        d.point((tx-1,y+1),PIT[2])
        m.point((tx,y),250)


def lava_floor() -> Image.Image:
    stone = colors("0f0e1a 1b1723 26202b 3a2933 523139 8a4339")
    rgb,dist = fractured_stone(155,stone,152)
    z = np.maximum(0,Y-151)
    border = 194 + np.minimum(82,z)*1.47 + np.maximum(0,z-82)*.61 - np.abs(X-384)
    footprint = (border > 7*COARSE) & (Y>=151+2*FINE)
    cooled = stepped(1-border/173) * stepped(1-(z-93)/298)
    crest = stepped(noise(123,44,20)*1.19-.34 + cooled*.63)
    rgb = mix(rgb,PIT[0],stepped(1-dist/3)*.5*crest)
    rgb = mix(rgb,PIT[1],stepped(1-dist/.87)*.74*crest)
    rgb = mix(rgb,PIT[2],stepped(1-dist/.46)*cooled*crest)
    rgb = mix(rgb,FLAME[0],stepped(1-border/64)*.4)
    rgb = mix(rgb,FLAME[2],stepped(1-border/14)*.49)
    rgb = mix(rgb,FLAME[1],stepped(1-z/31)*.29)
    rgba = np.dstack((rgb,footprint.astype(np.uint8)*255))
    rgba[~footprint,:] = 0
    stage = Image.fromarray(rgba)
    # A wheel of cast bronze inlaid with eight tongues of fire.
    wheel = blank()
    d = ImageDraw.Draw(wheel)
    dark, shadow, metal, _, _ = IRON
    cx,cy = 384,224
    def polar(r: float, a: float) -> tuple[int,int]:
        return round(cx+r*math.cos(a)),round(cy+.365*r*math.sin(a))

    for r,col in ((28,metal),(47,dark),(50,metal),(126,shadow),(130,metal),(140,dark),(143,metal)):
        b = round(r*.365)
        d.ellipse((cx-r,cy-b,cx+r,cy+b),outline=(*col,139),width=2 if col==dark else 1)
    for i in range(8):
        a = math.pi*i/4
        d.line([polar(124,a-.03),polar(111,a-.04),polar(98,a+.05),polar(80,a+.09),
                polar(61,a+.19),polar(52,a+.32),polar(56,a+.43),polar(71,a+.49),
                polar(89,a+.43),polar(97,a+.31),polar(110,a+.26),polar(91,a+.24),
                polar(73,a+.29),polar(86,a+.2),polar(102,a+.18),polar(124,a-.03)],
               (*IRON[3],114))
        d.line([polar(114,a),polar(103,a+.025),polar(93,a+.14),polar(79,a+.14),
                polar(64,a+.22),polar(60,a+.36)],(*IRON[3],86))
        d.polygon([polar(131,a),polar(136,a+.12),polar(150,a),
                   polar(136,a-.12)],(*IRON[3],134))
        d.line([polar(137,a+.14),polar(137,a+.49),polar(132,a+.49),
                polar(132,a+.24),polar(134,a+.25)],(*IRON[3],74))
        d.line([polar(20,a),polar(37,a),polar(47,a-.15)],(*IRON[3],144))
    stage.alpha_composite(wheel)
    for sign in (-1,1):
        def pos(r: int, y: int) -> tuple[int,int]:
            return 384+sign*r,y
        chain(stage,pos(187,150),pos(278,202),18,6)
        chain(stage,pos(278,202),pos(339,286),13,8)
        for r,y,s in ((181,163,9),(272,219,12),(330,311,15)):
            brazier(stage,*pos(r,y),s)
    glow(stage,384,154,100,19,FLAME[1],.31)
    return stage


def flame_mountain() -> Layers:
    """火焰妖山. Wind carries cinders past a horned bronze furnace."""
    rng = Random(166)
    smoke = .47*noise(948,65,24) + .31*noise(181,27,11) + .13*FINE + .09*STREAKS
    heart = np.exp(-((X-375)/241)**2-((Y-63)/73)**2)
    luma = .076 + smoke*.29 + .51*heart + .12*np.sin(X*.03-Y*.07)
    sky = colors("1a1020 3f1625 7a202a b33525 e9581e fe9231 ffd25a fff5bc")
    far = Image.fromarray(paint(luma,sky)).convert("RGBA")
    flow,lamps = mask(),mask()
    d = ImageDraw.Draw(far)
    for i in range(12):
        x = rng.randint(0,766)
        y = rng.randrange(-1,37)
        if 266 < x < 527:
            continue
        cloud(far,x,y,rng.randint(52,128),rng.randint(7,15),sky[1:6],i*51,flat=True)
    glow(far,384,61,227,109,hex_rgb("ffae3f"),.76)
    # Streamers of incandescent ejecta and slow pillars of furnace smoke.
    for x,y,h in ((375,76,49),(393,68,42),(358,88,37),(418,95,41)):
        fire(far,None,x,y,h//2,x+5)
    for x,y,r,h in ((298,14,89,21),(451,17,94,26),(382,6,114,30),(321,28,53,8),
                    (485,29,67,7),(370,26,24,11),(437,32,28,6)):
        cloud(far,x,y,r,h,colors("e75420 b63321 761e23 481825 291324"),x,flat=True)
    glow(far,384,44,86,62,hex_rgb("ffec87"),.62)
    mountain_sea(far,colors("461426 61202d 7f2429 9e3026 da5020 fba440"),184,384,141,132)
    haze(far,33,155,hex_rgb("f45a25"),.64)
    for x,y,w,h in ((23,53,146,213),(143,89,73,123),(216,83,126,130),(501,76,96,143),
                    (614,57,113,133),(725,47,197,204)):
        crag(far,x,y,w,h,BASALT,x,flat=.28,light=1 if x<384 else -1,drift=.04)
    for x,b,r in ((136,94,25),(241,105,22),(493,87,15),(609,64,23),(683,114,29)):
        crag(far,x,b,r*2,86,BASALT,b,flat=.46,light=1 if x<384 else -1)
        pavilion(far,x,b,r,3,FURNACE,x,lamps)
    for x,y in ((155,96),(269,106),(555,99),(589,73),(694,109)):
        magma(far,flow,[(x,y),(x+2,y+8),(x-8,y+15),(x-7,y+24),(x+1,y+34),(x-1,y+67)],3,x)
    haze(far,56,138,hex_rgb("af3525"),.57)
    # Near basalt walls split around hot channels that pool below the board.
    for x,y,w,h,side,drift in (
        (266,124,167,152,1,-.23),(496,126,186,165,-1,.19),(384,85,160,213,-1,0),
        (106,127,137,154,1,-.15),(665,118,153,165,-1,.1),
        (43,64,115,223,1,-.07),(741,39,139,253,-1,.06),
    ):
        crag(far,x,y,w,h,BASALT,x,light=side,flat=.33,drift=drift)
    for x,y,w in ((88,122,4),(157,129,7),(172,128,4),(298,121,7),
                  (469,120,8),(597,126,9),(611,125,4),(692,113,5)):
        side = -1 if x<384 else 1
        magma(far,flow,[(x,y),(x+6*side,y+5),(x+5*side,y+16),(x+11*side,y+21),
                         (x+12*side,y+31),(x+17*side,y+38),(x+15*side,y+97)],w,x)
        glow(far,x+10*side,y+38,46,96,FLAME[0],.43)
    bull_gate(far, lamps)
    fire(far,lamps,384,153,10,371)
    for x in (350,418):
        fire(far,lamps,x,154,7,x)
    for x in (154,614):
        fire(far,lamps,x,121,7,x)
        glow(far,x,121,66,51,FLAME[0],.47)
    for x in (53,715):
        glow(far,x,175,104,104,FLAME[1],.2)
    # The bottom of the gorge is a sheet of slowly cooling magma.
    cooled = .07 + .2*COARSE + .39*STREAKS + .13*FINE + .23*noise(534,57,9)
    pool = paint(cooled,colors("100b1a 4a1724 982023 bf2919 ed4316 ff8d24 fffe94"),19)
    alpha = stepped((Y-201+9*COARSE)/9)
    rgb = mix(np.asarray(far)[:,:,:3],pool,alpha)
    far = Image.fromarray(rgb).convert("RGBA")
    for i in range(156):
        x = rng.randrange(W)
        y = rng.randrange(194)
        if abs(x-384) > 70:
            d = ImageDraw.Draw(far)
            d.line((x,y,x+1,y-rng.randrange(3)),rng.choice(PIT[1:]))
    haze(far,169,365,hex_rgb("100c18"),.79)
    haze(far,138,181,hex_rgb("431527"),.14)
    # Haze shares the geometry of the pit and large columns of smoke.
    shimmer = stepped((Y-153)/39)*stepped((318-Y)/70)*(.23+STREAKS*.43)
    shimmer += stepped((148-Y)/50)*heart*stepped((smoke-.2)*1.15)*.63

    stage = lava_floor()
    fg = blank()
    for x,side in ((0,1),(W-1,-1)):
        def pos(u: int, y: int) -> tuple[int,int]:
            return x+side*u,y
        crag(fg,*pos(77,170),51,170,BASALT,x+33,light=side,drift=-side*.49)
        crag(fg,*pos(89,162),19,91,BASALT,x+297,light=side,drift=-side*.33)
        chain(fg,pos(5,-15),pos(91,180),33,10)
        chain(fg,pos(91,180),pos(-28,268),32,10)
        shackle(fg,*pos(91,180),8)
        crag(fg,*pos(12,161),123,327,BASALT,x+189,light=side,drift=-side*.09)
        crag(fg,*pos(57,286),109,198,BASALT,x+713,light=side)
        brazier(fg,*pos(58,297),19)
        chain(fg,pos(18,244),pos(135,440),47,17)
        crag(fg,*pos(92,350),145,131,BASALT,x+87,light=side,flat=.18)
        chain(fg,pos(-6,302),pos(125,371),16,13)
        glow(fg,*pos(55,282),69,81,PIT[1],.26)
    haze(fg,254,431,hex_rgb("0c0a14"),.55)
    return far,stage,fg,materials(flow,lamps,shimmer)


IVORY = colors("233246 465778 829ba8 c6d2b6 ffda83")
CLOUD = colors("7085a5 a2b8c3 c9dcd9 e8e8d0 fff5c1")
SKY_CLIFF = colors("354668 47678a 638198 8ba0af b8c5c9 fff3cb")
GOLDEN_COURT = colors("2d2843 873741 a94b35 b55924 e79b35 ebaf49 fbd567 fffad2")
GILT_METAL = colors("392139 7b3838 b56732 e8a348 ffe087 fffed1")
LACQUER = colors("2c1e34 671e35 982b36 c94135 ef6642")
TERRACE = colors("12182c 1f2844 2d3b55 43586c 637886 92afa8")
WHITE_JADE = colors("293751 50647e 93a7b2 c9d3ca fff4c0")


def ridge_cap(dst: Image.Image, x: int, y: int, r: int) -> None:
    """Gilded double-eave canopy with ridge beasts and carved bracket sets."""
    d = ImageDraw.Draw(dst)
    ink, red, brass, ochre, gold, ivory = GILT_METAL
    peak = y-round(.32*r)
    half = round(.41*r)
    for dx in range(-r,r+1):
        a = abs(dx)
        q = min(1,max(0,(a-half)/(r-half)))
        low = y-round(.17*r*(a/r)**4.7)
        high = peak+round(.157*r*(1-(1-q)**2.7))
        d.line((x+dx,high,x+dx,low),ochre if dx<0 else brass)
        if high+5<low:
            d.line((x+dx,high+1,x+dx,high+3),gold)
            d.line((x+dx,low-2,x+dx,low),brass)
        d.point((x+dx,low),gold)
        d.line((x+dx,low+1,x+dx,low+2),ink)
        if dx%3 == 0:
            d.point((x+dx,low+1),ivory)
    for side in (-1,1):
        for i in range(0,r-4,3):
            u = x+side*i
            a = i/r
            v = y-round(.17*r*a**4.7)
            topx = x+side*round(i*.48)
            topy = peak+round(.08*r*max(0,a-.85)/.15)
            d.line((topx,topy,u,v-2),brass)
            d.line((topx+1,topy,u+1,v-2),gold if i%2==0 else ochre)
            d.point((u,v),ivory)
        u = x+side*r
        v = y-round(.17*r)
        h = x+side*half
        d.line((h,peak-2,h+4*side,peak+1,u-13*side,v+1,u,v),ink,width=3)
        d.line((h,peak-2,h+4*side,peak,u-13*side,v,u,v-1),gold,width=2)
        d.line((u-10*side,v,u-4*side,v-2,u+2*side,v-7,u+2*side,v-2,u,v),ochre,width=2)
        d.line((u-10*side,v-1,u-4*side,v-3,u+2*side,v-8),ivory)
        d.line((h,peak,h+side*6,peak-4,h+side*6,peak-8,h+side*8,peak-9),brass,width=2)
        d.line((h,peak-2,h+side*5,peak-5,h+side*6,peak-9),gold)
        for j in range(max(1,r//13)):
            tx = u-side*(8+4*j)
            ty = v-round(4*j*.24)-2
            d.line((tx,ty,tx,ty-2,tx+side,ty-3),brass,width=2)
            d.line((tx-side,ty-2,tx+side,ty-3),gold)
    d.rectangle((x-half,peak-2,x+half,peak),brass)
    d.line((x-half,peak-2,x+half,peak-2),ivory)
    d.line((x-half,peak,x+half,peak),gold)
    d.line((x,peak,x,peak-max(4,r//6)),ochre)
    for j in range(3):
        width = max(1,round(r/23)-j)
        d.line((x-width,peak-j*3-2,x+width,peak-j*3-2),gold,width=2)
        d.point((x,peak-j*3-3),ivory)


def huabiao(dst: Image.Image, x: int, foot: int, height: int, radius: int, side: int,
            *, open_top: bool = False) -> None:
    """Carved cloud pillars. A gilt dragon winds around each vermilion shaft."""
    d = ImageDraw.Draw(dst)
    ink, red, brass, ochre, gold, ivory = GILT_METAL
    u = foot-height
    r = radius
    for t in range(-r,r+1):
        v = t/r
        shade = min(4,max(0,round((1-abs(v+.33*side)**1.5)*3.7)))
        d.line((x+t,u,x+t,foot), LACQUER[shade])
    d.line((x-r,u,x-r,foot),ink)
    d.line((x+r,u,x+r,foot),ink)
    d.line((x-r+1,u,x-r+1,foot),gold)
    # Curved scales wrap onto the far side of the cylinder.
    for y in range(u+r*2,foot-r,r*2+4):
        band = [(x+side*(i-r),y+r-round(i/2)-round(1.7*math.sin(i/r*math.pi))) for i in range(2*r+1)]
        d.line(band,ink,width=6)
        d.line(band,brass,width=4)
        d.line([(tx,ty-2) for tx,ty in band],gold)
        for i in range(0,2*r,3):
            tx,ty = band[i]
            d.line((tx,ty-1,tx+side,ty,tx+2*side,ty-2),ochre)
            d.point((tx,ty+1),gold)
        if r>=8:
            d.line((x-3,y+6,x-1,y+10,x+4,y+10,x+4,y+13,x,y+13),brass,width=2)
            d.line((x-2,y+7,x-1,y+10,x+4,y+10,x+4,y+13,x,y+13),gold)
            d.line((x,y+13,x-3,y+14,x-5,y+12),ochre)
    for base,sign in ((u,1),(foot,-1)):
        for j,(delta,col) in enumerate(((4,ink),(4,brass),(4,ivory),(3,ochre),(2,ink),
                                        (2,gold),(1,brass),(0,red),(1,gold))):
            d.line((x-r-delta,base+j*sign,x+r+delta,base+j*sign),col)
    if not open_top:
        return
    # A cloud board pierces the upper shaft and carries a beast finial.
    p = [(x+side*a*r//5,u+round(b*r/5)) for a,b in (
        (-15,6),(-17,0),(-14,0),(-13,-3),(-9,-2),(-6,0),(-1,1),
        (7,-1),(11,-4),(15,-2),(13,1),(11,3),(8,4),(7,7),
        (5,6),(5,5),(-7,4),(-11,5))]
    d.polygon(p,WHITE_JADE[2],outline=WHITE_JADE[0])
    d.line(p[1:9],ivory)
    d.line(p[9:],WHITE_JADE[1],width=2)
    if r>=8:
        for sign in (-1,1):
            tx = x+sign*r*2
            d.line((tx-4,u+3,tx+3,u+3,tx+3,u-1,tx-2,u-1,tx-2,u+1,tx,u+1),WHITE_JADE[0])
            d.line((tx-4,u+4,tx+4,u+4,tx+4,u-2,tx-2,u-2),WHITE_JADE[3])
        d.line((x-r,u+2,x+r,u+2),WHITE_JADE[0],width=5)
        for z in range(-r+2,r,3):
            d.point((x+z,u+1),gold)
    d.line((x-r*2,u+2,x+r*2,u+1),gold)
    d.rectangle((x-r+1,u-r,x+r-1,u-1),brass,outline=ink)
    d.line((x-r,u-r,x+r,u-r),gold,width=2)
    d.line((x-r,u-2,x+r,u-2),red,width=2)
    d.line((x-r,u-1,x+r,u-1),gold)
    for tx in range(x-r+1,x+r,3):
        d.line((tx,u-r+1,tx,u-3),ochre)
        d.point((tx,u-r+1),ivory)
    d.polygon([(x-r,u-r),(x-r//2,u-2*r),(x,u-2*r-3),(x+r//2,u-r-2),
               (x+r+2,u-r-5),(x+r,u-r)],ochre,outline=red)
    d.line((x-r//2,u-2*r,x,u-2*r-3,x+2,u-2*r),gold)
    d.point((x-side*2,u-2*r),ivory)
    if r>=8:
        # Reclining guardian, turned inward towards the vaulted gate.
        def shape(*p: int) -> list[tuple[int,int]]:
            return [(x-side*round(dx*r/10),u-round(dy*r/10)) for dx,dy in zip(p[::2],p[1::2])]
        d.polygon(shape(-7,11,-6,16,-1,20,0,24,6,21,8,24,10,20,14,17,
                        14,16,8,16,10,14,7,13,5,14,3,11),ochre,outline=red)
        d.line(shape(-7,11,-6,16,-1,20,0,24,6,21,8,24,10,20,14,17),gold)
        d.line(shape(-5,12,-4,16,0,18,2,17,2,14,-3,13),brass)
        d.line(shape(0,12,5,13,7,17,5,20,11,17),brass)
        d.point(*shape(8,19),fill=ink)
        d.point(*shape(6,20),fill=ivory)
        d.line(shape(-6,13,-12,12,-13,16,-10,18,-9,15),brass,width=2)
        d.line(shape(-12,13,-13,16,-10,18,-9,15),gold)
        d.line(shape(-8,11,8,11),gold)


def heaven_arch(dst: Image.Image, lamps: Image.Image) -> None:
    d = ImageDraw.Draw(dst)
    ink, red, brass, ochre, gold, ivory = GILT_METAL
    # Twin outer aisles and a broad, open central bay.
    for side in (-1,1):
        x = 384+side*68
        huabiao(dst,384+side*89,135,62,4,side)
        huabiao(dst,384+side*57,131,65,4,side)
        d.rectangle((x-22,67,x+22,77),LACQUER[2],outline=ink)
        d.rectangle((x-17,71,x+17,75),ink,outline=ochre)
        for j in range(-15,16,3):
            d.point((x+j,73),ivory)
            d.point((x+j+1,74),ochre)
        ridge_cap(dst,x,66,37)
        huabiao(dst,384+side*38,126,71,7,side)
        d.line((x-18,79,x+18,79),gold)
        # Gilded cloud brackets and suspended chimes.
        for u in (x+side*28,x-side*3):
            d.line((u,65,u,88),brass)
            d.polygon([(u,78),(u-3,83),(u-3,87),(u+3,87),(u+3,83)],ochre,outline=red)
            d.line((u-2,85,u+2,85),gold)
            d.line((u,88,u,92),red)
        d.line((384+side*29,59,384+side*29,68,384+side*19,68,384+side*13,62),ink,width=3)
        d.line((384+side*29,59,384+side*29,68,384+side*19,68,384+side*13,62),gold)
    d.rectangle((332,45,436,60),red,outline=ink)
    for tx in range(333,437,6):
        d.polygon([(tx-3,49),(tx+3,49),(tx,55)],ochre,outline=ink)
        d.line((tx,50,tx,53),gold)
        d.rectangle((tx-2,55,tx+2,59),LACQUER[3],outline=ink)
        d.line((tx-2,56,tx+2,56),ochre)
        d.line((tx-1,58,tx+1,58),gold)
    d.line((333,60,435,60),ivory,width=2)
    d.line((336,62,432,62),brass)
    ridge_cap(dst,384,48,70)
    d.rectangle((370,50,398,61),brass,outline=ink)
    d.rectangle((371,51,397,60),hex_rgb("16374a"),outline=gold)
    # Three bespoke 7-pixel seal characters on the plaque, right-to-left.
    glyphs = (("1110111","1010101","1110111","1010101","1110111","1000001","1000011"),
              ("1111111","0001000","0001000","1111111","0010100","0100010","1000001"),
              ("0001000","1111111","0001000","1111111","1010101","1111101","1001011"))
    for index,glyph in enumerate(glyphs):
        for py,row in enumerate(glyph):
            for px,bit in enumerate(row):
                if bit=="1":
                    d.point((373+index*8+px,52+py),ivory)
    stair(dst,384,123,37,78,41,IVORY)
    # Direct light through the open doors.
    glow(dst,384,92,50,57,hex_rgb("ffecaa"),.43)
    ImageDraw.Draw(lamps).line((358,46,410,46),93)


def silk_standard(dst: Image.Image, x: int, y: int, side: int, w: int, h: int,
                  palette: Palette = LACQUER, *, torn: bool = False) -> None:
    d = ImageDraw.Draw(dst)
    rng = Random(881+x)
    ink,red,brass,ochre,gold,ivory = GILT_METAL
    for i in range(-w,w+1):
        t = i/w
        bottom = y+h-round(abs(t)*w*.72)
        if torn:
            bottom -= rng.randint(0,h//7)+(i//3%3)*4
        shade = round(1.85+1.23*math.sin(i*.66)+.61*math.cos(i*.34))
        if abs(i)>=w-2:
            shade = 1
        d.line((x+i,y,x+i,bottom),palette[max(0,shade)])
        d.point((x+i,bottom-2),brass)
        if not torn:
            d.point((x+i,bottom-3),gold)
    for tx in (x-w+1,x+w-1):
        d.line((tx,y+2,tx,y+h-w),ochre)
        d.line((tx,y+3,tx,y+h//3),gold)
    d.line((x-w-3,y,x+w+3,y),ink,width=3)
    d.line((x-w-3,y-1,x+w+3,y-1),gold)
    d.line((x,y+3,x,y+11),gold)
    for j in range(2):
        v = y+11+j*10
        d.line((x,v,x+side*5,v+5,x,v+12,x-side*5,v+5,x,v),gold)
        d.line((x,v+4,x,v+8),ochre)
        d.point((x,v+6),ivory)
    if not torn:
        d.line((x,y+35,x,y+h-9),ochre)
        d.line((x-3,y+h-13,x,y+h-9,x+3,y+h-13),gold)
        d.line((x,y+h,x,y+h+4),gold)
        d.line((x,y+h+4,x,y+h+11),palette[2],width=3)
        d.line((x,y+h+4,x,y+h+8),palette[4])


def peach_limb(layer: Image.Image, x: int, y: int, side: int, height: int, tilt: float,
               seed: int) -> None:
    """An old peach tree in flower. Forks are angular and the buds face the light."""
    d = ImageDraw.Draw(layer)
    rng = Random(seed)
    ink, wood, bark, light = colors("20162b 352038 6b3848 a25b52")
    petal = colors("752449 973655 c54c6a ee7892 ffa5ac ffd5bc fff0c7")
    leaf = colors("1d293d 264452 417064 729967")

    def branch(ox: int, oy: int, length: float, angle: float, n: int) -> None:
        tip = (round(ox+length*math.sin(angle)*side),round(oy-length*math.cos(angle)))
        joint = (round((ox+tip[0])*.5 + length*rng.uniform(-.2,.18)),
                 round((oy+tip[1])*.5 + length*rng.uniform(-.13,.11)))
        d.line([(ox,oy),joint,tip],ink,width=1+n*n)
        if n>0:
            d.line([(ox,oy-1),joint,(tip[0],tip[1]-2)],wood,width=max(1,n*n-3))
            d.line([joint,(tip[0],tip[1]-2)],bark,width=max(1,n-1))
            d.line((joint[0],joint[1]-2,tip[0],tip[1]-2),light)
            branch(*joint,length*rng.uniform(.44,.61),angle-rng.uniform(.23,1.13),n-1)
            branch(*tip,length*rng.uniform(.47,.79),angle+rng.uniform(-.65,.58),n-1)
            if n>1:
                branch(*tip,length*rng.uniform(.36,.65),angle+rng.uniform(.72,1.23),n-1)
        if n>1:
            return
        # Broad maroon shadow planes hold clusters of light pink blossoms.
        for _ in range(3):
            tx = tip[0]+rng.randint(-6,6)
            ty = tip[1]+rng.randint(-5,5)
            d.line((tip[0],tip[1],tx,ty),bark)
            u = rng.choice((-1,1))
            d.polygon([(tx,ty),(tx+u*2,ty-4),(tx+u*9,ty-6),(tx+u*7,ty-2)],leaf[0])
            d.line((tx+u*2,ty-3,tx+u*9,ty-6),rng.choice(leaf[1:]))
            q = rng.randint(0,1)
            d.ellipse((tx-3,ty-3,tx+3,ty+2),petal[q])
            for _ in range(rng.randint(4,8)):
                dx,dy = rng.randint(-5,4),rng.randint(-5,3)
                ax,ay = tx+dx,ty+dy
                k = max(0,min(4,rng.randint(0,2)+q-dy//2))
                d.line((ax,ay,ax+2,ay+1),petal[k],width=2)
                d.line((ax-1,ay,ax+1,ay-1),petal[k+1])
                if k>=3:
                    d.point((ax,ay),petal[-1])
    branch(x,y,height,tilt,3)


def railing(dst: Image.Image, a: tuple[int,int], b: tuple[int,int], n: int, h: int) -> None:
    d = ImageDraw.Draw(dst)
    ink, shade, wall, lit, edge = WHITE_JADE
    # A low pierced stone balustrade with gold lotus finals.
    for t,w,col in ((0,5,ink),(-1,3,shade),(-3,1,lit),(2-h,3,ink),(1-h,2,wall),(-h,1,edge)):
        d.line((a[0],a[1]+t,b[0],b[1]+t),col,width=w)
    for i,(x,y) in enumerate(polyline(a,b,n)):
        r = 2 if i%3 else 3
        d.rectangle((x-r,y-h-3,x+r,y+2),shade,outline=ink)
        d.line((x-r+1,y-h,x-r+1,y),lit)
        d.line((x+r-1,y-h,x+r-1,y),wall)
        d.line((x-r,y-h-2,x+r,y-h-2),wall,width=2)
        d.line((x-r-1,y-h-3,x+r+1,y-h-3),edge)
        if i%3==0:
            d.polygon([(x-r,y-h-5),(x,y-h-10),(x+r,y-h-5),(x,y-h-3)],GILT_METAL[2])
            d.line((x-r+1,y-h-6,x,y-h-9,x+1,y-h-7),GILT_METAL[4])
            d.point((x,y-h-8),GILT_METAL[-1])


def heaven_floor() -> Image.Image:
    stage = stage_grid(124,TERRACE,y0=158,rear=204)
    inlay = blank()
    d = ImageDraw.Draw(inlay)
    brass,gold,ivory = colors("926644 ce9a5f f3d99e")
    cx,cy = 384,224
    def polar(r: float, a: float) -> tuple[int,int]:
        return round(cx+r*math.cos(a)),round(cy+r*.362*math.sin(a))

    for r,col in ((22,brass),(57,gold),(61,ivory),(119,gold),(138,brass),(144,ivory)):
        pts = [polar(r,i*math.tau/8+math.pi/8) for i in range(9)]
        d.line(pts,(*col,106))
    # Xiantian trigrams. Each trigram reads from the inside outward.
    for i,code in enumerate(XIANTIAN):
        a = i*math.pi/4-math.pi/2
        d.line([polar(19,a),polar(53,a-.24),polar(44,a),polar(53,a+.24),
                polar(19,a)],(*gold,116))
        d.line([polar(60,a+.39),polar(120,a+.39)],(*brass,117))
        for j in range(3):
            r = 72+11*j
            def bar(u: float,v: float) -> tuple[int,int]:
                return round(cx+v*math.cos(a)-u*math.sin(a)),round(cy+.362*(v*math.sin(a)+u*math.cos(a)))
            strokes = ((-21,21),) if code&(1<<j) else ((-21,-5),(5,21))
            for left,right in strokes:
                d.polygon([bar(left,r),bar(right,r),bar(right,r+5),bar(left,r+5)],(*gold,114))
                d.line([bar(left,r),bar(right,r)],(*ivory,91))
        d.polygon([polar(111,a),polar(118,a-.12),polar(131,a),polar(118,a+.12)],(*brass,160))
        d.line([polar(112,a),polar(119,a-.09),polar(129,a)],(*ivory,114))
    for side in (-1,1):
        def path(points: list[tuple[int,int]]) -> list[tuple[int,int]]:
            return [(cx+x*side,y) for x,y in points]
        for offset in (0,6,10,45,48):
            p = path([(164+offset,161),(277+offset,253),(370+offset,431)])
            d.line(p,(*brass,117),width=2)
            d.line([(x,y-1) for x,y in p],(*ivory,93))
        for z in range(12):
            u,v = 187+8*z, 163+round(z*6.4)
            d.line(path([(u,v),(u+9,v),(u+17,v+6),(u+7,v+6),(u+2,v+2),(u+8,v+2)]),(*gold,106))
        # Ruled scrolls at the edge of the central seal.
        d.line(path([(126,204),(153,202),(166,211),(156,217),(141,216),
                     (144,210),(156,212),(151,214)]),(*gold,138))
        d.line(path([(160,215),(184,217),(195,223),(190,228),(175,229),
                     (170,224),(181,222),(185,225)]),(*gold,136))
        d.line(path([(141,223),(162,222),(172,231),(198,232),(216,241)]),(*gold,117))
        d.line(path([(137,229),(180,239),(188,248),(181,251),(164,248),
                     (161,243),(171,244)]),(*ivory,91))
        # Gold cloud scrolls on a pair of ruyi-shaped corner stones.
        for x,y,s in ((269,288,1),(315,360,2),(151,181,.5)):
            def relief(*uv: int) -> list[tuple[int,int]]:
                return path([(x+round(u*s),y+round(v*s)) for u,v in zip(uv[::2],uv[1::2])])
            d.line(relief(29,13,16,3,7,-8,-18,-11,-30,-7,-28,0,-20,3,-10,3,
                          -7,-2,-10,-5,-16,-5,-19,-3,-16,0),(*gold,99),width=2)
            d.line(relief(21,15,7,14,-2,8,3,3,12,4,12,9,7,8),(*ivory,71))
            d.line(relief(-26,-8,-39,-14,-55,-11,-65,-5,-55,-2,-49,-6,-51,-8),(*ivory,90))
            d.line(relief(-37,-10,-29,-12,-17,-10,0,-9,13,-6,20,2,24,3),(*gold,68))
    # Long trapezoidal shadows anchor the pillars to the causeway.
    for side in (-1,1):
        def shadow_path(*uv: int) -> list[tuple[int,int]]:
            return [(384+side*u,v) for u,v in zip(uv[::2],uv[1::2])]
        d.polygon(shadow_path(187,164,221,164,369,259,316,257), (13,20,40,85))
        d.polygon(shadow_path(300,225,329,225,430,317,402,327), (13,20,40,73))
    inlay.putalpha(Image.fromarray(np.minimum(np.asarray(inlay)[:,:,3],np.asarray(stage)[:,:,3])))
    stage.alpha_composite(inlay)
    d = ImageDraw.Draw(stage)
    for j,col in enumerate((IVORY[1],IVORY[2],IVORY[4],IVORY[3],IVORY[1],IVORY[0])):
        d.line((177,157+j,591,157+j),col)
    for side in (-1,1):
        def pos(u: int, v: int) -> tuple[int,int]:
            return 384+u*side,v
        railing(stage,pos(75,158),pos(205,158),9,8)
        railing(stage,pos(205,158),pos(319,225),6,11)
        railing(stage,pos(319,225),pos(405,326),4,15)
        huabiao(stage,*pos(212,169),106,9,side,open_top=True)
        huabiao(stage,*pos(314,228),156,12,side,open_top=True)
        for col,w in ((GILT_METAL[0],3),(GILT_METAL[2],2),(GILT_METAL[4],1)):
            d.line([pos(208,72),pos(245,72)],col,width=w)
            d.line([pos(312,85),pos(273,85)],col,width=w)
        silk_standard(stage,*pos(231,74),side,8,57)
        silk_standard(stage,*pos(289,87),-side,10,74)
    return stage


def heaven_gate() -> Layers:
    """南天金阙. Ivory cloud terraces rise to a seven-tier watchtower."""
    sky = colors("172c57 226096 439bb7 87cacc e6e7cb fff2bf")
    glow_path = np.exp(-((X-375)/123)**2-((Y-71)/113)**2)
    val = .18 + .47*stepped(Y/127)+.37*glow_path + .06*COARSE + .023*STREAKS
    far = Image.fromarray(paint(val,sky)).convert("RGBA")
    flow,lamps = mask(),mask()
    rng = Random(234)
    # High cirrus and a lower ledge of mist hide the bases of the peaks.
    for i in range(12):
        x = rng.randrange(768)
        cloud(far,x,rng.randrange(12,83),rng.randrange(34,128),rng.randrange(3,12),
              colors("619fb4 77aec0 97c4c1 b8d1c6 e1ead0"),i*89,flat=True)
    mountain_sea(far,SKY_CLIFF,19,384,151,101)
    haze(far,48,139,hex_rgb("e8e6b0"),.84)
    for i in range(10):
        cloud(far,i*87,126+rng.randint(-16,15),rng.randint(79,136),rng.randint(17,39),CLOUD,i)
    # The pagoda seen through the main gate is deliberately smaller.
    for x,y,w,n in ((75,90,33,2),(135,106,19,2),(269,86,25,3),
                    (499,99,27,2),(618,90,33,2),(707,112,25,2)):
        crag(far,x,y,w*3,97,SKY_CLIFF,x+78,light=1 if x<384 else -1,flat=.48,floating=True)
        pavilion(far,x,y,w,n,GOLDEN_COURT,x)
        offset = w if x<384 else -w
        cascade(far,flow,x+offset,y+5,5,81,WHITE_JADE,x+3)
    haze(far,32,121,hex_rgb("dcdcae"),.62)
    for i in range(12):
        cloud(far,i*71,157+rng.randint(-9,21),rng.randint(76,122),rng.randint(16,38),
              CLOUD,i*47+15)
    bridge(far,90,341,132,8,IVORY)
    bridge(far,429,669,132,8,IVORY)
    for x,y,side in ((294,137,1),(384,133,1),(474,137,-1)):
        crag(far,x,y,163,135,SKY_CLIFF,x,light=side,flat=.72)
    for i in range(7):
        w = 15-i
        y = 121-i*9-i//3
        pavilion(far,384,y,w,1,GOLDEN_COURT,28+3*i,lamps)
    stair(far,384,121,12,22,16,WHITE_JADE)
    for side in (-1,1):
        x = 384+99*side
        huabiao(far,x,137,72,4,side,open_top=True)
        railing(far,(x-48,136),(x+48,136),9,6)
        stair(far,x,139,13,25,27,IVORY)
    heaven_arch(far,lamps)
    haze(far,107,201,hex_rgb("b1c5bc"),.46)
    for x,y,w,h in ((43,159,111,47),(169,188,96,52),(712,154,137,41),(617,191,74,23),
                    (26,221,89,34),(736,249,106,46)):
        cloud(far,x,y,w,h,CLOUD,x*7)
    haze(far,158,308,hex_rgb("13233c"),.95)
    beam = sky_rays(stepped((133-Y)/96),353,-45,21,.47)
    beam += sky_rays(stepped((148-Y)/97),521,-7,29,.54)
    beam += sky_rays(stepped((165-Y)/112),211,-6,14,.52)*.64
    rgb = mix(np.asarray(far)[:,:,:3],hex_rgb("fff3be"),stepped(beam)*.32)
    far = Image.fromarray(rgb).convert("RGBA")
    stage = heaven_floor()
    fg = blank()
    for side,x in ((1,0),(-1,W-1)):
        peach_limb(fg,x,417,side,98,.35,43+x)
        peach_limb(fg,x,382,side,64,.98,71+x)
        peach_limb(fg,x,221,side,44,1.05,129+x)
    haze(fg,241,416,hex_rgb("231531"),.43)
    return far,stage,fg,materials(flow,lamps,beam)


NIGHT_CLIFF = colors("070a18 10162c 171f3a 2c335a 495584 877ca1")
MOON_CLIFF = colors("1b1127 34192f 53253f 743049 a54451 e77c6b")
NIGHT_RAIL = colors("080d21 161b36 262955 655787 ac8092")
BLOOD = colors("351123 671635 993047 e74c57 ff9274")
BOLT = colors("432c58 53509a 6e70c3 a5b2ef f0e5ff")


def lightning(layer: Image.Image, emission: Image.Image, x: int, y: int,
              span: int, depth: int, seed: int) -> None:
    """Thin forked discharges, held to their own mask for a soft pulse."""
    rng = Random(seed)
    d,m = ImageDraw.Draw(layer),ImageDraw.Draw(emission)
    path = []
    for tx,ty in polyline((x,y),(x+span,y+depth),max(2,depth//7)):
        factor = min(1,depth/117)
        p = tx+round(rng.uniform(-9,9)*factor),ty+rng.randint(-2,2)
        path.append(p)
        if depth>48 and rng.random()<.29:
            lightning(layer,emission,*p,rng.choice((-1,1))*rng.randint(6,24),rng.randint(17,42),rng.randrange(784))
    if depth>48:
        d.line(path,BOLT[1],width=3)
        d.line(path,BOLT[3])
        m.line(path,235,width=3)
        for tx,ty in path[::3]:
            glow(layer,tx,ty,36,43,BOLT[2],.31)
    else:
        d.line(path,BOLT[2])
        m.line(path,120)


def eclipse(far: Image.Image, x: int, y: int, r: int) -> None:
    """A red moon, partially occluded. Two engraved circles mark its orbit."""
    radius = np.hypot(X-x,Y-y)
    rim = np.hypot(X-x+7,Y-y+13)
    albedo = .74*COARSE + .23*FINE + .24*STREAKS
    rgb = np.asarray(far)[:,:,:3]
    rgb = mix(rgb,hex_rgb("dc303f"),stepped(1-radius/(r*3.1))**2*.76)
    rgb = mix(rgb,BLOOD[2],stepped(1-np.abs(radius-r)/29)*.64)
    shadow = stepped((r-rim+albedo*4)/15)
    surface = .64+albedo*.23-.74*shadow+.23*stepped((radius-r+5)/5)
    value = paint(surface,colors("3d1430 6d173a af2446 db3748 ff6953 ffce8d"),19)
    rgb = np.where((radius<=r)[:,:,None],value,rgb)
    far.paste(Image.fromarray(rgb).convert("RGBA"))
    d = ImageDraw.Draw(far)
    for dr,col in ((0,"ff9870"),(4,"e25c5a"),(6,"92314b"),(18,"9e465c"),(21,"993151")):
        delta = dr+r
        d.ellipse((x-delta,y-delta,x+delta,y+delta),outline=hex_rgb(col))
    for j in range(32):
        a = j*math.pi/16
        cs,sn = math.cos(a),math.sin(a)
        u,v = x+round(cs*(r+9)),y+round(sn*(r+9))
        d.line((u,v,u+round(cs*4),v+round(sn*4)),BLOOD[3])
        if j%4==0:
            d.line((u,v,u+round(cs*16),v+round(sn*16)),BLOOD[4])
            d.polygon([(u-3,v),(u,v-3),(u+3,v),(u,v+3)],BLOOD[3])
            d.point((u,v),BLOOD[4])
    d.arc((x-r,y-r,x+r,y+r),13,123,fill=hex_rgb("ffd991"),width=2)
    glow(far,x+18,y+32,36,27,BLOOD[4],.4)


def stele(layer: Image.Image, x: int, y: int, height: int, r: int, seed: int,
          palette: Palette = NIGHT_CLIFF, *, runes: bool = True) -> None:
    d = ImageDraw.Draw(layer)
    rng = Random(seed)
    ink,dark,shade,blue,lit,sun = palette
    v = y-height
    d.polygon([(x-r,y),(x-r,v+5),(x-r//2,v),(x+r//3,v-2),
               (x+r,v+5),(x+r,y)],shade,outline=ink)
    d.polygon([(x-r,v+5),(x-2,v+1),(x+1,v+1),(x+1,y),(x-r,y)],dark)
    d.line((x-r,v+5,x-r//2,v,x+r//3,v-2,x+r,v+5),lit)
    d.line((x+r,v+6,x+r,y-3),blue)
    d.line((x+r//3,v,x+r//3,y-1),ink)
    d.line((x-r+2,v+6,x-r+2,y-2),blue)
    d.line((x-r+4,v+6,x-r+4,y-2),ink)
    for _ in range(height//3):
        tx = rng.randint(x-r+1,x+r-1)
        ty = rng.randint(v+3,y-1)
        d.line((tx,ty,tx+1,ty+rng.randint(-3,3)),rng.choice((dark,shade,ink)))
    for w,dz,col in ((r+3,1,ink),(r+2,3,blue),(r+2,4,dark),(r+1,6,lit)):
        d.line((x-w,y-dz,x+w,y-dz),col,width=2)
    if not runes:
        return
    d.line((x,v+6,x+4,v+10,x,v+14,x-4,v+10,x,v+6),BLOOD[3])
    d.point((x,v+10),BLOOD[-1])
    d.line((x,v+17,x,y-12),BLOOD[2])
    for k in range(v+19,y-13,8):
        d.line((x-3,k,x+3,k+2,x-2,k+4),BLOOD[3])
        d.point((x+2,k+3),BLOOD[-1])
    d.line((x-3,y-15,x,y-9,x+3,y-15),BLOOD[2])
    glow(layer,x,v+12,2*r,2*r,BLOOD[2],.33)


def suspended_seals(stage: Image.Image, a: tuple[int,int], b: tuple[int,int],
                    sag: int, link: int, seed: int) -> None:
    """Ink-stamped, weathered talismans on a bowing chain."""
    rng = Random(seed)
    d = ImageDraw.Draw(stage)
    chain(stage,a,b,sag,link,NIGHT_RAIL)
    ochre, pale, red, seal = colors("a25752 d89d66 87283b 541d35")
    count = max(3,int(math.dist(a,b)/49))
    for j in range(1,count):
        f = j/count
        x = round(a[0]+(b[0]-a[0])*f)
        y = round(a[1]+(b[1]-a[1])*f + 4*sag*f*(1-f))
        tilt = rng.randint(-6,8)
        h = rng.randint(12,23)
        d.line((x,y,x+1,y+3),BLOOD[3])
        d.polygon([(x-3,y+1),(x+3,y+1),(x+tilt+3,y+h),
                   (x+tilt,y+h-2),(x+tilt-3,y+h)],ochre,outline=seal)
        d.line((x-2,y+2,x+2,y+2),pale)
        d.line((x+1,y+5,x+tilt+1,y+h-4),red)
        d.line((x-1,y+4,x+1,y+4),seal)
        for i in range(6,h-3,4):
            u = x+round(tilt*i/h)
            d.line((u-1,y+i,u+2,y+i+1,u,y+i+2),red)
            d.point((u-1,y+i+2),pale)


def sword_dais() -> Image.Image:
    cx,cy = 384,251
    radius,ry = 365,112
    # Splintered concentric slate courses on a floating octagonal altar.
    p,q = X-cx,(Y-cy)*radius/ry
    angle = np.arctan2(q,p)
    sector = np.mod(angle+math.pi/8,math.pi/4)-math.pi/8
    r = np.hypot(p,q)*np.cos(sector)
    ring = np.floor(r/61)
    phase = angle*4/math.pi + (ring%2)*.5
    radius_light = .46 + .13*COARSE + .064*FINE + .039*STREAKS
    radius_light += (Y<194)*.04 - .09*stepped((Y-252)/120)
    radius_light += .07*np.cos(angle*5 + ring*7) + .023*np.sin(r*.091+COARSE*11)
    ridge = r%61
    radius_light -= .21*(ridge<4) + .16*(phase%1 < .019)
    radius_light += .11*((ridge>=4)&(ridge<7))
    palette = colors("090917 111329 1b1e35 24253d 37334b 67304f")
    rgb = paint(radius_light,palette,32)
    outer = r + COARSE*6 + FINE*3
    rgb = mix(rgb,BLOOD[1],stepped(1-(radius-outer)/19)*.8)
    rgb = mix(rgb,BLOOD[3],stepped(1-(radius-outer)/6)*.79)
    face = outer<radius
    base = blank()
    for i in range(64):
        theta = math.tau*i/64
        x,y = cx+round((radius-8)*math.cos(theta)),cy+round((ry-5)*math.sin(theta))
        if y<cy:
            continue
        stele(base,x,y+59,63,19,543+i,runes=False)
    rgba = np.dstack((rgb,face.astype(np.uint8)*255))
    rgba[~face,:] = 0
    base.alpha_composite(Image.fromarray(rgba))
    haze(base,341,416,hex_rgb("090b19"),.92)
    tracery = blank()
    d = ImageDraw.Draw(tracery)
    def at(r: float, a: float) -> tuple[int,int]:
        return round(cx+r*math.cos(a)),round(cy+r*math.sin(a)*ry/radius)
    for size,col,width in ((56,2,1),(61,3,1),(113,2,2),(121,2,1),(235,1,2),
                           (298,1,4),(305,3,1),(330,2,2),(348,3,1)):
        d.line([at(size,math.tau*(j+.5)/8) for j in range(9)],(*BLOOD[col],135),width=width)
    for i in range(4):
        a = math.pi*i/2 + math.pi/4
        def align(u: int, v: int) -> tuple[int,int]:
            px = math.cos(a)*u - math.sin(a)*v
            py = math.sin(a)*u + math.cos(a)*v
            return round(cx+px),round(cy+py*ry/radius)
        shape = [align(u,v) for u,v in ((31,0),(86,-9),(243,-6),(251,-25),(267,-32),
                  (261,-7),(306,0),(261,7),(267,32),(251,25),(243,6),(86,9),(31,0))]
        d.polygon(shape,(*BLOOD[1],84),outline=(*BLOOD[3],168))
        d.line([align(51,0),align(268,0)],(*BLOOD[3],174),width=2)
        d.line([align(221,-9),align(239,-33),align(269,-47),align(275,-38)],(*BLOOD[2],205))
        d.line([align(221,9),align(239,33),align(269,47),align(275,38)],(*BLOOD[2],205))
        d.polygon([align(246,0),align(254,-9),align(262,0),align(254,9)],(*BLOOD[4],154))
    for i in range(64):
        a = math.tau*i/64
        d.line([at(314,a),at(318,a+.018),at(325,a-.016),at(329,a+.013)],(*BLOOD[3],119))
        if i%2==1:
            d.line([at(72,a),at(96,a+.01)],(*BLOOD[2],158))
    for i in range(8):
        a = math.tau*i/8
        d.line([at(133,a),at(152,a-.11),at(174,a),at(152,a+.11),at(133,a)],(*BLOOD[2],121))
        d.line([at(149,a),at(191,a)],(*BLOOD[3],110))
        for j in range(1,4):
            r0 = 104+34*j
            d.line([at(r0,a+.24),at(r0+15,a+.29),at(r0,a+.34)],(*BLOOD[2],101))
        d.line([at(20,a),at(31,a-.26),at(54,a),at(31,a+.26),at(20,a)],(*BLOOD[3],146))
        d.line([at(245,a),at(256,a+.04),at(284,a+.04),at(294,a)],(*BLOOD[2],135))
        d.line([at(245,a),at(256,a-.04),at(284,a-.04),at(294,a)],(*BLOOD[2],135))
    d.ellipse((cx-11,cy-3,cx+11,cy+3),outline=(*BLOOD[4],164))
    d.line((cx-2,cy,cx+2,cy),(*BLOOD[4],173))
    base.alpha_composite(tracery)
    glow(base,cx,cy,76,25,BLOOD[2],.21)
    for side in (-1,1):
        def vertex(u: int,v: int) -> tuple[int,int]:
            return cx+side*u,v
        for x,y,h,w in ((199,163,29,6),(259,185,44,9),(332,220,61,12)):
            stele(base,*vertex(x,y),h,w,x)
        suspended_seals(base,vertex(199,145),vertex(259,159),9,5,side+77)
        suspended_seals(base,vertex(259,160),vertex(332,181),16,6,side+182)
    return base


def sword_array() -> Layers:
    """诛仙古阵. A gibbous blood moon, suspended seals and a storm-lit gorge.
    The four moving jian are drawn from the weapon atlas in drawLandscape.
    """
    rng = Random(473)
    dark = colors("080b1d 10162e 1c274d 343661 4b3962 915273")
    cloud_palette = colors("13152d 1e2342 303454 454a71 866884")
    wind = .52*noise(472,75,16)+.28*COARSE+.2*FINE
    light = np.exp(-((X-381)/220)**2-((Y-115)/83)**2)
    val = .016 + .21*wind + .32*stepped(Y/138) + .25*light
    far = Image.fromarray(paint(val,dark)).convert("RGBA")
    flow,discharge = mask(),mask()
    for x in (76,178,236,507,578,708):
        cloud(far,x,rng.randint(17,75),rng.randint(75,139),rng.randint(26,57),
              cloud_palette,x+8)
    for x,y,span,h in ((97,47,48,87),(202,-5,67,138),(545,-2,-52,120),(681,29,-35,120)):
        lightning(far,discharge,x,y,span,h,x)
    mountain_sea(far,NIGHT_CLIFF,447,384,169,85)
    haze(far,61,148,hex_rgb("684070"),.66)
    eclipse(far,384,74,44)
    for x,y,k in ((263,84,96),(509,72,105),(444,111,78),(324,124,64)):
        cloud(far,x,y,k,8,colors("4d2647 592348 6e274d 8f374b be5055"),x,flat=True)
    for x,y,w,h in ((112,106,93,153),(195,110,126,168),(242,114,64,180),
                    (321,139,106,143),(415,124,99,176),(563,107,111,164),
                    (633,87,82,161),(727,96,122,151)):
        crag(far,x,y,w,h,MOON_CLIFF if 281<x<486 else NIGHT_CLIFF,x,
             light=1 if x<384 else -1,drift=(x-384)*.00055)
    for x,y,w,h in ((52,47,117,256),(146,133,112,164),(227,124,127,151),
                    (509,134,143,167),(666,127,92,184),(725,49,176,226)):
        crag(far,x,y,w,h,NIGHT_CLIFF,x,flat=.19,light=1 if x<384 else -1)
    for x,y,h in ((64,115,94),(212,135,53),(237,154,72),(531,145,74),
                  (562,143,66),(635,130,46),(704,134,113)):
        crag(far,x,y-1,42,112,NIGHT_CLIFF,x,flat=.54,light=1 if x<384 else -1)
        stele(far,x,y,h,max(5,h//12),x)
    haze(far,68,184,hex_rgb("373363"),.67)
    for side in (-1,1):
        def pos(u: int,v: int) -> tuple[int,int]:
            return 384+u*side,v
        chain(far,pos(318,43),pos(147,108),39,5,NIGHT_RAIL)
        chain(far,pos(319,26),pos(148,108),28,6,NIGHT_RAIL)
        suspended_seals(far,pos(298,-5),pos(47,151),42,6,347+side)
        d = ImageDraw.Draw(far)
        d.line([pos(321,53),pos(281,53)],NIGHT_RAIL[0],width=4)
        d.line([pos(321,51),pos(279,51)],NIGHT_RAIL[3])
        d.line([pos(318,72),pos(297,53)],NIGHT_RAIL[2],width=3)
        silk_standard(far,*pos(292,53),side,12,103,colors("231128 3b142f 57173a 80173e aa2d40"),torn=True)
        for u,v in ((82,140),(218,150)):
            x = 384+side*u
            # Distinctive pools of light catch the point of each moving sword.
            hue = ("50d8cd" if side<0 else "a56ded") if u==218 else ("db3843" if side<0 else "9aa3e7")
            glow(far,x,v,57,47,hex_rgb(hue),.63)
            m = ImageDraw.Draw(flow)
            m.line((x,42,x,v),189,width=2)
            for j in range(10):
                dx = rng.randint(-14,14)
                dy = rng.randint(28,v)
                m.line((x+dx,dy,x+dx,dy+5),rng.randint(100,216))
    haze(far,151,312,hex_rgb("0a0d20"),.94)
    fg = blank()
    for x,side in ((0,1),(767,-1)):
        def pt(u: int, v: int) -> tuple[int,int]:
            return x+side*u,v
        crag(fg,*pt(25,202),139,276,NIGHT_CLIFF,x,light=side,drift=-side*.1)
        stele(fg,*pt(61,369),146,24,x+37)
        crag(fg,*pt(72,313),156,162,NIGHT_CLIFF,x+75,light=side)
        stele(fg,*pt(117,428),140,19,x+101)
        suspended_seals(fg,pt(-8,114),pt(65,229),46,10,x+973)
        suspended_seals(fg,pt(62,245),pt(120,302),24,9,x+869)
        suspended_seals(fg,pt(-20,280),pt(124,351),27,13,x+374)
    shafts = stepped((167-Y)/86)*light*stepped(wind-.12)
    return far,sword_dais(),fg,materials(flow,discharge,shafts)


VOID = colors("06081a 111330 21234d 403569 724c91 e588ac")
CELESTIAL = colors("182039 283758 445079 685896 987583 ffbd77")
ORBIT = colors("30213e 73394c ac5e48 e19a52 ffe790 fffcd2")


def arc_orbit(dst: Image.Image, x: int, y: int, a: int, b: int, tilt: float, width: int,
              start: float, end: float, palette: Palette = ORBIT, *, decorated: bool = True) -> None:
    """Foreshortened circular armillary with separate inner and outer bevels."""
    d = ImageDraw.Draw(dst)
    cs,sn = math.cos(tilt),math.sin(tilt)
    ink, dark, bronze, rim, gold, light = palette
    n = max(8,round(abs(end-start)*a))
    def point(u: float, f: float = 0) -> tuple[int,int]:
        px,py = (a+f)*math.cos(u),(b+f*b/a)*math.sin(u)
        return x+round(px*cs-py*sn),y+round(px*sn+py*cs)
    for j in range(n):
        t,u = start+(end-start)*j/n,start+(end-start)*(j+1)/n
        glint = (t*13.86)%1
        p,q = point(t),point(u)
        if p==q:
            continue
        d.line((p,q),ink,width=width+2)
        d.line((p,q),dark if math.cos(t)<-.1 else bronze,width=width)
        d.line((p,q),rim if glint<.19 else bronze,width=max(1,width-3))
    for h,col in ((-width//2,bronze),(width//2,rim)):
        d.line([point(start+(end-start)*j/n,h) for j in range(n+1)],col)
    if width>=8:
        for h,col in ((-width//3,ink),(-width//4,bronze),(width//4,rim),(width//3,gold)):
            d.line([point(start+(end-start)*j/n,h) for j in range(n+1)],col)
        for j in range(96):
            t = j*math.tau/96
            if t<start or t+.042>end:
                continue
            d.line([point(t,-1),point(t+.024,2),point(t+.044,-1)],dark)
            d.point(point(t+.027,0),gold)
    if not decorated:
        return
    for j in range(144):
        t = j*math.tau/144
        if t<start or t>end:
            continue
        p,q = point(t,width//2),point(t,width//2+(5 if j%3==0 else 2))
        d.line((p,q),gold if j%3==0 else rim)
        if j%12==0:
            px,py = point(t)
            d.ellipse((px-5,py-5,px+5,py+5),dark,outline=ink)
            d.ellipse((px-3,py-3,px+3,py+3),bronze,outline=gold)
            d.polygon([(px,py-3),(px+2,py),(px,py+3),(px-2,py)],CELESTIAL[2])
            d.point((px-1,py-1),light)


def cosmos() -> tuple[Image.Image, Image.Image, Image.Image,np.ndarray]:
    """Airbrushed nebula, broken armillary orbits and a torus of hot dust."""
    dx,dy = X-384,Y-85
    cs,sn = math.cos(-.215),math.sin(-.215)
    u,v = dx*cs+dy*sn,-dx*sn+dy*cs
    radius = np.hypot(dx,dy)
    theta = np.arctan2(dy,dx)
    dust = noise(399,51,25)*.42 + COARSE*.25 + FINE*.17 + noise(744,3,2)*.16
    bend = v+29*np.sin(u*.022)+57*(noise(474,76,44)-.5)
    band = np.exp(-((bend/72)**2)) * (.33+dust*.68)
    swirl = .5 + .5*np.sin(theta*4 + radius*.049 + dust*6)
    level = .032 + .12*dust + band*(.07 + .72*dust + swirl*.18)
    blue = colors("04061a 080d29 1a2653 254979 3978a4 71b5b7 92dccc dce5cf")
    pink = colors("060717 0e0c25 231742 45235f 6e3177 974590 db7198 ffca9a")
    rgb = mix(paint(level,blue),paint(level,pink),stepped((u+278)/418 + swirl*.22 + dust*.25))
    far = Image.fromarray(rgb).convert("RGBA")
    glow(far,416,84,193,131,hex_rgb("bb487c"),.37)
    rng = Random(361)
    stars = mask()
    d,m = ImageDraw.Draw(far),ImageDraw.Draw(stars)
    # A few hand-placed lunar mansions surrounded by much fainter stars.
    for points in (
        [(62,48),(91,61),(134,47),(165,74),(184,71),(216,98)],
        [(562,22),(587,39),(644,34),(682,70),(665,111),(612,84),(644,34)],
        [(114,248),(143,234),(213,253),(260,231),(272,256)],
    ):
        d.line(points,hex_rgb("46537d"))
        for x,y in points:
            d.line((x-2,y,x+2,y),hex_rgb("afabd3"))
            d.line((x,y-2,x,y+2),hex_rgb("afabd3"))
            d.point((x,y),hex_rgb("fff7c8"))
            m.line((x-1,y,x+1,y),220)
            m.line((x,y-1,x,y+1),220)
    for i in range(2360):
        x,y = rng.randrange(W),rng.randrange(H)
        color = rng.choice(colors("39395e 513970 4d6292 8a74a6 6f689c 9198ba b28aa5 847a9f"))
        d.point((x,y),color)
        if i%4==0:
            m.point((x,y),rng.randint(121,249))
        if i%29==0:
            k = rng.randint(2,4)
            d.line((x-k+1,y,x+k-1,y),color)
            d.line((x,y-k,x,y+k),color)
            d.point((x,y),hex_rgb("f7ecbf"))
            glow(far,x,y,8,8,hex_rgb("9d75d6"),.42)
            m.line((x-1,y,x+1,y),193)
            m.line((x,y-2,x,y+2),193)
    # Broken metallic orbit, mostly behind the whirlpool.
    for x,y,a,b,tilt,w,t0,t1 in (
        (383,94,231,69,-.33,3,2.65,4.41),(383,94,231,69,-.33,3,4.66,6.23),
        (383,94,235,73,-.33,1,2.92,4.38),(383,94,237,71,-.33,1,4.62,6.21),
        (384,84,167,53,.41,3,2.14,3.09),(384,84,167,53,.41,3,3.26,6.27),
        (384,84,167,53,.41,3,.16,1.04),
    ):
        arc_orbit(far,x,y,a,b,tilt,w,t0,t1,decorated=w>1)

    # A bright accretion torus crosses the dark centre, viewed nearly edge-on.
    rgb = np.asarray(far)[:,:,:3]
    arc = np.exp(-((radius-44)/24)**2)
    lobe = np.exp(-((radius-44)/8)**2)
    halo = .5 + .33*np.sin(radius*.9+theta*6+dust*3) + .29*swirl
    rgb = mix(rgb,hex_rgb("f46da2"),stepped(arc*halo)*.83)
    rgb = mix(rgb,hex_rgb("ffcb95"),stepped(lobe*halo)*.81)
    rgb = mix(rgb,hex_rgb("06041a"),stepped((45-radius)/4))
    ring = stepped(1-np.abs(radius-41)/4)
    rgb = mix(rgb,hex_rgb("fc906b"),ring)
    rgb = mix(rgb,hex_rgb("fff9ac"),stepped(1-np.abs(radius-41)/1.7))
    # The lower lip is pulled towards the centre under the disc.
    bow = np.exp(-((u/49)**2))*12
    d = v-bow
    swath = np.exp(-((u/170)**2)) * stepped(1-np.abs(d)/(26+np.abs(u)*.13))
    streak = .51+.24*np.cos(d*.84+u*.03) + .15*np.sin(d*3.5+dust*4) + .27*dust
    covering = stepped((swath*streak-.018)*1.47)
    temper = stepped(.72*streak + .55*swath - .09*np.abs(d)/22)
    palette = colors("3d1b56 733052 b14c5f d96755 f88d52 ffc765 fffcc3")
    rgb = mix(rgb,paint(temper,palette),covering)
    stream = stepped((1-np.abs(d)/4.8))*stepped((306-np.abs(u))/139)
    rgb = mix(rgb,hex_rgb("ffe39c"),stream*.89)
    rgb = mix(rgb,hex_rgb("fffcef"),stepped(1-np.abs(d)/1.65)*swath)
    far = Image.fromarray(rgb).convert("RGBA")
    # The mask shares the exact native coordinates of the spiral edge.
    flow = stepped(arc*halo*.81 + swath*streak + stream*.37)
    stars = Image.fromarray((np.asarray(stars)*stepped((radius-51)/19)).astype(np.uint8))
    nebula = stepped(band*.67 + .15*swirl*stepped((radius-51)/32))
    return far,Image.fromarray((flow*255).astype(np.uint8)),stars,nebula


def observatory_floor() -> Image.Image:
    """A cracked, twelve-petal astronomical disc inlaid with orbit grooves."""
    cx,cy = 384,242
    dx = X-cx
    dy = (Y-cy)*3.12
    r = np.hypot(dx,dy)
    theta = np.arctan2(dy,dx)
    # Layered gold and dark enamel inlaid between pale stone leaves.
    field = .33 + .17*COARSE + .06*FINE + .025*STREAKS
    field += (.048+.04*np.sin(r*.043))*np.cos(theta*12)
    field += .079*stepped(1-r/225)
    field -= .097*stepped((Y-260)/100)
    field += .085*np.cos(theta*6-r*.04 + COARSE*1.15)
    field -= .13*stepped(1-abs(np.sin(theta*12 + r*.006))*r*.056)
    field -= .127*stepped(1-(r%62)/4)
    field += .044*stepped(1-np.abs((r%62)-4)/3)
    rgb = paint(field,colors("0a0b1e 131532 222247 343162 453e72 704d85"),39)
    sheen = .15*np.cos(theta*17) + .12*np.cos(theta*9-r*.092) + .14*COARSE
    metal = colors("25223b 52415c 755573 946062 d79864 f3be76")
    cast = .43+sheen
    trace = np.zeros_like(X)
    for radius,w in ((25,2),(39,2),(75,3),(113,2),(164,4),(182,3),(239,4),
                     (248,3),(289,3),(307,2),(314,3),(337,4),(349,3)):
        trace = np.maximum(trace,stepped(1-np.abs(r-radius)/(w+.86)))
    angle = np.mod(theta+math.pi/12,math.pi/6)-math.pi/12
    reach = r*np.sin(angle)
    span = r*np.cos(angle)
    # The contour of each lotus petal bends back towards its tip.
    petal = np.maximum(0,np.sin(stepped((span-46)/179)*math.pi))**.74
    vein = stepped(1-abs(np.abs(reach)-petal*27)/2.3)*stepped((span-42)/26)*stepped((230-span)/22)
    veins = stepped(1-abs(np.abs(reach)-petal*23)/1.8)*stepped((span-71)/31)*stepped((202-span)/22)
    trace = np.maximum(trace,vein)
    trace = np.maximum(trace,.64*veins)
    ticks = (r>251)&(r<282)&(np.abs(np.sin(theta*72))<.25)
    trace = np.where(ticks,.53,trace)
    rgb = mix(rgb,paint(cast,metal,23),trace*.74)
    rgb = mix(rgb,hex_rgb("ffaa6b"),stepped(1-abs(r-313)/3)*.56)
    rgb = mix(rgb,hex_rgb("b458d2"),stepped(1-abs(r-243)/4)*.42)
    # Broken outer segments expose the sky and the separate gilded rim.
    wedge = (r>303)&(r<351)&(np.abs(reach)>7+4*FINE)
    disk = (r<=297) | wedge
    dx_edge = (1-stepped(np.abs(reach)/7))*stepped((r-164)/45)
    rgb = mix(rgb,hex_rgb("121325"),dx_edge*.74)
    rgb = mix(rgb,hex_rgb("ad92ee"),stepped(1-abs(r-297)/2.5)*.56)
    rgba = np.dstack((rgb,disk.astype(np.uint8)*255))
    rgba[~disk,:] = 0
    top = Image.fromarray(rgba)
    stage = blank()
    # Deep bronze sides receive narrow, cool reflections from the rift.
    for step in range(34,0,-1):
        c = lerp_rgb(hex_rgb("08091d"),hex_rgb("312548"),1-step/34)
        if step in (3,12,29):
            c = hex_rgb("7a4862")
        if step==13:
            c = hex_rgb("b5735e")
        stage.paste(c,(0,step,W,H+step),top.getchannel("A"))
    stage.alpha_composite(top)
    line = blank()
    d = ImageDraw.Draw(line)
    for i in range(12):
        a = math.tau*i/12
        def point(u: float,v: float = 0) -> tuple[int,int]:
            x = u*math.cos(a)-v*math.sin(a)
            y = u*math.sin(a)+v*math.cos(a)
            return cx+round(x),cy+round(y/3.12)
        d.line([point(63),point(133),point(149,7),point(153),point(147,-6),point(131)],
               (*ORBIT[2],142))
        d.line([point(199,11),point(224),point(201,-11)],(*ORBIT[3],144))
        d.polygon([point(252),point(268,14),point(283),point(268,-14)],
                  (*ORBIT[1],167),outline=(*ORBIT[3],191))
        d.line([point(256),point(269,9),point(277),point(269,-9),point(256)],(*ORBIT[4],125))
        d.polygon([point(262),point(268,4),point(274),point(268,-4)],(*VOID[-1],145))
        d.line([point(302,26),point(323,49),point(329,55)],(*ORBIT[3],175))
        for s in (-1,1):
            d.line([point(315,s*28),point(335,s*28),point(340,s*34),
                    point(332,s*45),point(327,s*38)],(*ORBIT[3],135))
    stage.alpha_composite(line)
    glow(stage,cx,cy,49,14,ORBIT[3],.47)
    return stage


def primordial_chaos() -> Layers:
    """混沌太虚. A broken armillary, twelve dark petals and an open rift."""
    far,flow,stars,nebula = cosmos()
    debris = blank()
    for x,y,w,h in ((61,74,125,122),(182,128,77,76),(274,111,52,89),
                    (471,118,68,71),(572,90,82,107),(689,65,118,163)):
        side = 1 if x<384 else -1
        crag(debris,x,y,w,h,CELESTIAL,x,light=side,drift=side*.11,flat=.6,floating=True)
        # One continuous broken plinth supports the former temple stones.
        d = ImageDraw.Draw(debris)
        z = w//3
        d.polygon([(x-z,y+2),(x+z,y),(x+z-3,y+6),(x+z//3,y+11),
                   (x-z+2,y+6)],CELESTIAL[1])
        d.line((x-z,y+1,x+z,y),CELESTIAL[4],width=2)
        d.line((x-z+2,y+2,x+z-3,y+2),CELESTIAL[0])
        if w>70:
            if w>90:
                pavilion(debris,x,y,w//5,2,colors("161432 31203c 642c52 2c2750 543c76 8e5269 ce835f f5c87a"),x)
            else:
                stele(debris,x,y,47,8,x,CELESTIAL)
        for sign in (-1,1):
            stele(debris,x+sign*w//4,y+3,w//4+(8 if side==sign else 0),max(3,w//17),
                  x+sign,CELESTIAL,runes=False)
    for obj in (flow,stars):
        obj.paste(0,(0,0,W,H),debris.getchannel("A"))
    nebula *= (1-np.asarray(debris)[:,:,3]/255)
    far.alpha_composite(debris)
    haze(far,107,227,hex_rgb("181637"),.63)
    for side in (-1,1):
        x = 384+side*299
        crag(far,x,207,94,108,VOID,x,light=-side,drift=side*.05,flat=.39,floating=True)
    stage = observatory_floor()
    fg = blank()
    for x,side in ((0,1),(W-1,-1)):
        def pos(u: int,v: int) -> tuple[int,int]:
            return x+side*u,v
        crag(fg,*pos(25,260),149,245,VOID,x+31,light=side,drift=side*.14)
        crag(fg,*pos(87,353),112,136,VOID,x+551,light=side,drift=side*.08)
        if side>0:
            arc_orbit(fg,-26,319,153,98,-.37,11,0,1.93)
            arc_orbit(fg,-26,319,153,98,-.37,11,4.44,6.16)
            arc_orbit(fg,-26,319,141,90,-.37,2,4.28,6.19,decorated=False)
        else:
            arc_orbit(fg,W+26,319,153,98,.37,11,1.25,2.99)
            arc_orbit(fg,W+26,319,153,98,.37,11,3.14,4.92)
            arc_orbit(fg,W+26,319,141,90,.37,2,3.24,4.82,decorated=False)
    haze(fg,303,428,hex_rgb("0b0b20"),.61)
    return far,stage,fg,materials(flow,stars,nebula)
