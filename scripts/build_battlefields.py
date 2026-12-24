"""Five chapter-specific playable stages. Coordinates are in native pixels."""
from __future__ import annotations

import math
from random import Random

import numpy as np
from PIL import Image, ImageDraw

from build_landscapes import (
    W, H, X, Y, COARSE, FINE, STREAKS, Palette, blank, bridge, colors, crag, glow,
    haze, mask, materials, mix, noise, paint, pavilion, sky_rays, stair, stepped,
)
from pixel_lib import hex_rgb, lerp_rgb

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
