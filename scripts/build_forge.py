"""The Furnace Pass. A bound bronze ox, ash-dark caldera and a forge floor."""
from __future__ import annotations

import math
from random import Random

import numpy as np
from PIL import Image, ImageChops, ImageDraw

from build_battlefields import (
    FLAME, FURNACE, IRON, PIT, Layers, brazier, bull_gate, chain, fire, magma, shackle,
)
from build_courts import (
    BRUSH, DUST, H, LONG, PRESSURE, SPECK, W, X, Y, bank, blank, cliff, focus_edge,
    mist, range_peaks, tile,
)
from build_landscapes import colors, glow, mix, paint, pavilion, stepped


SOOT = colors("0e101f 231528 492034 81333a b6432f da6b34 f49741 ffcd61 fff1a0")
CINDER = colors("160f20 32152a 6f2032 ac3628 ff5b1c ffa21f fff5a5")
FAR = colors("5d2035 752336 993430 d74025 fd6925 ffbb4b")
SPUR = colors("160d1b 291529 451e2a 773033 b03b29 ea5825 fd9f39")
ASH = colors("27122a 511731 852739 d04327 f47829 ffa746")
MAGMA = colors("391322 8e2119 d43716 ff5615 ff8819 ffc336 fff581")
RIND = colors("0d0c18 1d1221 33131e 501820 992817 d94318")
TARNISH = colors("0d0b14 231322 471e23 743326 ad5729 eb9032 ffc64a")
RUBBLE = colors("12101f 24172a 382234 512638 86362f d75529 f28627")


def cone(dst: Image.Image, flow: Image.Image, x: int, y: int, span: int, seed: int) -> None:
    """Hot, lobed lava lamp illuminates a column of billowing ash from below."""
    rng=Random(seed)
    z=np.maximum(y-Y,0)
    d=X-x-z*.52+22*(BRUSH-.5)+42*(LONG-.5)
    ash=1-np.abs(d)/(18+z*.51)+.32*BRUSH+.21*SPECK-.29
    a=stepped(ash*5)*stepped((y+3-Y)*.22)
    color=paint(.48+(BRUSH-.62)*.29+LONG*.46+SPECK*.21-DUST*.13-z*.007,ASH)
    data=np.array(dst)
    data[:,:,:3]=mix(data[:,:,:3],color,a*.9)
    dst.paste(Image.fromarray(data))
    profile=[(x-span,173),(x-36,y+10),(x-17,y+2),(x+14,y),(x+37,y+8),(x+span,169)]
    cliff(dst,profile,194,seed,FAR,-1,lean=.04)
    for i in range(-6,7):
        tx=x+rng.randint(-2,2)+i*2
        magma(dst,flow,[(tx,y),(tx+i*2,y+12),(tx+i*2+rng.randint(-6,7),y+24),
                        (tx+i*7,y+39),(tx+i*10,y+59)],rng.randrange(1,3),seed+23*i)
    fire(dst,flow,x-5,y,7,seed+19)
    fire(dst,flow,x+7,y+2,5,seed+13)
    glow(dst,x,y-2,124,91,PIT[1],.5)
    glow(dst,x,y,69,48,PIT[3],.67)
    glow(dst,x,y,21,11,PIT[-1],.83)
    d=ImageDraw.Draw(dst)
    for _ in range(148):
        px=x+rng.randrange(-20,55)
        py=y-rng.randint(1,53)
        if abs(px-x+(py-y)*.48)<-1.4*(py-y):
            d.line((px,py,px+1,py-rng.randrange(2)),rng.choice(PIT[1:]))


def temple(dst: Image.Image, lamps: Image.Image, x: int, y: int, r: int, n: int,
           tilt: int) -> None:
    """Silhouettes of the ruined watch on a subsiding ledge."""
    building=Image.new("RGBA",(230,206))
    light=Image.new("L",building.size)
    pavilion(building,115,181,r,n,FURNACE,x,light)
    for layer,src in ((dst,building),(lamps,light)):
        res=src.rotate(tilt,center=(115,181),resample=Image.Resampling.NEAREST)
        if layer.mode=="RGBA":
            layer.alpha_composite(res,(x-115,y-181))
        else:
            layer.paste(res,(x-115,y-181),res.point(lambda v: 255 if v else 0))


def cheeks(dst: Image.Image, flow: Image.Image, lamps: Image.Image) -> None:
    """Tapered temple guards, keyed flutes, cheek bosses and an aureole of flame."""
    pen=ImageDraw.Draw(dst)
    flood=ImageDraw.Draw(flow)
    gleam=ImageDraw.Draw(lamps)
    iron,shade,ground,divot,light,gold,hot=TARNISH
    for side in (-1,1):
        def line(*v: int) -> list[tuple[int,int]]:
            return [(576+side*x,y) for x,y in zip(v[::2],v[1::2])]
        for x,y,h in ((157,104,7),(138,93,10),(108,103,7),(86,94,9),(63,81,11)):
            fire(dst,lamps,576+side*x,y,h,x)
        outline=line(45,82,79,81,96,74,122,88,156,87,176,77,151,113,122,123,
                     121,148,135,162,94,171,82,134,66,111)
        pen.polygon(outline,shade,outline=iron,width=3)
        flood.polygon(outline,0)
        gleam.polygon(outline,0)
        pen.line(outline[3:8],light,width=2)
        pen.line(line(89,78,118,93,153,93,166,86,143,102,114,104,98,96),ground,width=4)
        pen.line(line(95,80,122,92,152,92,163,88),gold)
        pen.line(line(122,102,138,102,159,91),light)
        pen.line(line(128,97,148,97),iron,width=2)
        pen.line(line(122,114,143,110,154,102),gold)
        pen.line(line(131,111,143,110,150,104),hot)
        pen.line(line(75,104,83,116,95,144,101,163,123,157,112,146,110,120),divot,width=3)
        pen.line(line(95,128,103,155,113,153,106,143,106,126),gold)
        pen.line(line(71,107,84,114,90,130,93,145),gold)
        pen.line(line(115,119,117,149,128,160),light)
        pen.line(line(127,162,103,168),hot)
        for x,y in ((105,88),(114,100),(106,117),(91,107),(88,91)):
            pen.line(line(x,y-5,x+4,y,x,y+5,x-4,y,x,y-5),divot,width=3)
            pen.line(line(x,y-4,x+3,y,x,y+4),gold)
        pen.polygon(line(103,84,117,94,112,117,99,129,88,116,86,96),iron)
        pen.line(line(103,86,116,94,111,115,99,126,89,115,87,96,103,86),light)
        pen.line(line(102,91,111,98,108,113,99,122,93,113,91,98,102,91),ground,width=3)
        pen.line(line(102,91,109,98,106,111,99,117,95,110,93,98),gold)
        pen.polygon(line(103,97,106,104,99,113,97,104),FLAME[0])
        pen.line(line(102,101,100,109),hot,width=3)
        gleam.line(line(102,101,100,109),190,width=3)
        shackle(dst,576+side*99,125,8)


def sky() -> tuple[Image.Image,Image.Image,Image.Image]:
    rng=Random(7342)
    flow=Image.new("L",(W,H))
    lamp=flow.copy()
    d=np.hypot((X-561)/433,(Y-93)/144)
    billows=.15*(SPECK-.5)+.2*(BRUSH-.5)+.42*(LONG-.5)+.36*(PRESSURE-.55)
    light=.45+.42*(Y/212)-.21*np.abs(X-565)/520+.43*np.exp(-d*d*2)
    light+=billows*np.clip((118-Y)/116,.15,1)+.038*(DUST-.5)
    far=Image.fromarray(paint(light,SOOT,57)).convert("RGBA")
    broken=bank(W,168,76,ASH,.64,-.32).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    far.alpha_composite(broken,(0,-67))
    glow(far,574,92,375,212,SOOT[-1],.55)
    # An immense hot disc behind the furnace. Rings through thin volcanic ash.
    pen=ImageDraw.Draw(far)
    for r,tone in ((100,SOOT[5]),(99,SOOT[6]),(78,SOOT[7]),(76,SOOT[6]),(62,SOOT[7])):
        pen.arc((571-r,105-r,571+r,105+r),161,382,tone)
    pen.ellipse((524,53,620,149),SOOT[-1])
    mist(far,83,27,.47,SOOT[5],-91)
    range_peaks(far,174,54,FAR,115,103,548)
    cone(far,flow,842,85,149,112)
    mist(far,135,39,.7,SOOT[5],26)
    # Staggered towers give the silhouette a direction, and a sense of scale.
    cliff(far,[(44,98),(123,102),(167,65),(183,34),(208,35),(233,88),(248,94),
               (318,100),(361,141),(406,94),(469,89),(503,112)],223,287,SPUR,lean=.07)
    cliff(far,[(636,125),(708,86),(724,55),(751,69),(771,114),(802,134),
               (838,144),(876,117),(915,90),(996,72),(1067,122),(1151,54)],220,210,SPUR,-1)
    for x,y,r,n,tilt in ((249,105,23,2,-5),(318,108,34,3,-13),(925,109,17,2,-12),
                         (972,98,22,2,0),(1024,97,33,3,1)):
        temple(far,lamp,x,y,r,n,tilt)
    mist(far,171,53,.71,SOOT[4])
    cliff(far,[(0,5),(62,0),(134,74),(162,157),(207,94),(242,149),
               (264,130),(293,161),(340,153),(368,119),(426,91),(470,109),
               (494,88),(522,96),(554,120),(612,103),(637,76),(702,103),
               (727,117),(752,144),(797,150),(869,127),(896,112),(952,103),
               (995,116),(1058,45),(1087,64),(1106,0),(1151,2)],272,2133,RUBBLE)
    # Curving conduits from the buried caldera, partly hidden by buttresses.
    for x,y,w,step in ((107,78,2,1),(144,135,7,1),(189,109,5,1),(216,117,3,1),
                       (388,114,6,-1),(433,94,9,-1),(717,118,5,1),(754,149,2,1),
                       (934,112,4,-1),(961,107,6,-1),(1066,52,3,1),(1090,76,8,1)):
        path=[(x,y),(x-3*step,y+14),(x+6*step,y+29),(x+4*step,y+41),
              (x+18*step,y+62),(x+22*step,214)]
        magma(far,flow,path,w,5*x)
        for u,v in path[:5]:
            glow(far,u,v,27,35,PIT[2],.4)
    for x in (149,358,453,675,812,1017):
        glow(far,x,193,144,91,PIT[1],.72)
        glow(far,x,203,73,67,PIT[3],.63)
    # Towering door with a mask carved in the profile of a wild ox.
    for side in (-1,1):
        def pt(dx: int,y: int) -> tuple[int,int]:
            return 576+side*dx,y
        for rise,dx,tone in ((5,121,SPUR[1]),(2,91,SPUR[2]),(11,72,SPUR[3])):
            path=[pt(dx,193),pt(dx-20,126-rise),pt(63,90-rise),pt(19,111-rise),
                  pt(21,190)]
            pen.polygon(path,tone,outline=IRON[0])
            pen.line(path[:3],IRON[3])
            for i in range(11):
                tx,ty=pt(dx-2*i,188-i*6-rise)
                pen.line((tx,ty,tx-5*side,ty),IRON[1])
                pen.point((tx-side,ty+1),FURNACE[-2])
        for dx,y,dest,h in ((95,89,178,112),(104,74,364,93),(87,79,241,140)):
            chain(far,pt(dx,y),pt(dest,h),32,6.5)
        for dx in (74,82,91,93):
            magma(far,flow,[pt(dx,111),pt(dx,119),pt(dx+7,141),pt(dx+10,186)],3,14*dx)
            glow(far,*pt(dx,147),17,63,PIT[1],.41)
    cheeks(far,flow,lamp)
    door=Image.new("RGBA",(768,163))
    glowmap=Image.new("L",door.size)
    bull_gate(door,glowmap)
    for x in (364,404):
        glow(door,x,92,21,13,FLAME[2],.37)
    far.alpha_composite(door,(192,13))
    lamp.paste(glowmap,(192,13),door)
    flow.paste(0,(192,13,960,176),door)
    # Four pillars of liquid metal anchor the mouth to the lake.
    for dx in (-19,-13,10,15):
        x=576+dx
        magma(far,flow,[(x,158),(x,165),(x+dx,178),(x+dx*2,195)],4,x)
    for x in (553,604):
        glow(far,x,175,68,46,FLAME[0],.64)
    for x in (538,548,577,602,608):
        fire(far,lamp,x,rng.randint(175,183),rng.randint(5,8),x)
    for x,y in ((454,62),(696,62)):
        shackle(far,x,y,6)
        chain(far,(x,y+4),(x,y+42),0,4)
    mist(far,181,22,.45,PIT[2])
    return far,flow,lamp


def cauldron() -> Image.Image:
    """Chased taotie mask on the central octagonal ingot, drawn in plan."""
    mold=Image.new("L",(449,449))
    d=ImageDraw.Draw(mold)
    c=224
    def point(a: float,r: float) -> tuple[int,int]:
        return round(c+r*math.cos(a)),round(c+r*math.sin(a))
    def ring(r: int) -> list[tuple[int,int]]:
        return [point(math.pi*(i+.5)/4,r) for i in range(8)]
    d.polygon(ring(212),54,outline=22,width=4)
    d.polygon(ring(207),78,outline=92)
    d.polygon(ring(202),44,outline=30,width=3)
    d.polygon(ring(198),79,outline=166)
    d.polygon(ring(195),46,outline=84)
    d.polygon(ring(176),71,outline=136)
    d.polygon(ring(172),38,outline=19,width=3)
    d.polygon(ring(167),52,outline=153)
    # Embossed meanders, fire keyholes and pin heads around eight flat faces.
    corners=ring(182)
    for i,(a,b) in enumerate(zip(corners,corners[1:]+corners[:1])):
        theta=math.atan2(b[1]-a[1],b[0]-a[0])
        def at(u: int,v: int) -> tuple[int,int]:
            return (round(a[0]+u*math.cos(theta)-v*math.sin(theta)),
                    round(a[1]+u*math.sin(theta)+v*math.cos(theta)))
        for dx in range(17,130,22):
            d.line([at(dx+u,v) for u,v in ((0,2),(0,-7),(12,-7),(12,0),
                                            (5,0),(5,-3),(8,-3))],106,width=2)
        d.line([at(70+u,v) for u,v in ((-11,-6),(0,-11),(11,-6),(0,3),(-11,-6))],119,width=3)
        x,y=at(0,-3)
        d.ellipse((x-6,y-6,x+6,y+6),24,outline=121)
        d.ellipse((x-4,y-4,x+4,y+4),82,outline=33)
        d.arc((x-4,y-4,x+4,y+4),210,356,180,width=2)
    d.ellipse((83,83,365,365),42,outline=100,width=3)
    d.ellipse((87,87,361,361),45,outline=19,width=2)
    for i in range(48):
        a=math.tau*i/48
        d.line([point(a,r) for r in (146,151)],94,width=2)
    # Four flames point towards the riveted lip in the corners.
    for i in range(4):
        a=math.pi*(i+.5)/2
        d.polygon([point(a+da,r) for da,r in ((0,148),(.086,154),(.019,151),
                 (0,163),(-.022,158),(-.061,161),(-.057,154),(-.09,154))],121,outline=75)
    for k in (-1,1):
        def path(*v: int) -> list[tuple[int,int]]:
            return [(c+k*x,c+y) for x,y in zip(v[::2],v[1::2])]
        def draw(value: int,n: int,*v: int) -> None:
            d.line(path(*v),value,width=n,joint="curve")
        # Incurved horns with incised ridges that fold back behind the eyes.
        shape=path(25,-40,53,-58,69,-61,72,-81,62,-85,49,-78,41,-116,
                   64,-99,82,-101,104,-77,111,-51,89,-32,73,-35,63,-19)
        d.polygon(shape,98,outline=28,width=3)
        draw(146,2,28,-41,55,-56,74,-58,79,-82,61,-91,50,-87,47,-108)
        draw(40,4,50,-104,64,-97,84,-91,94,-71,86,-48,63,-44,54,-35)
        draw(57,3,91,-90,98,-67,94,-58)
        draw(38,3,97,-48,105,-52,100,-66)
        # Square forehead plates, comma brows, stepped spiral eyes.
        draw(86,7,52,-64,34,-77,25,-96,12,-85,19,-73)
        draw(137,2,47,-63,35,-70,25,-91)
        d.polygon(path(7,-55,28,-64,41,-56,42,-40,75,-37,67,-24,38,-28,
                       14,-9,23,-35),104,outline=32,width=3)
        draw(136,3,10,-55,27,-60,34,-55,34,-46,27,-44,27,-50)
        draw(43,4,19,-25,36,-36,62,-29)
        draw(112,4,17,-8,37,-19,81,-18,91,-27,84,-36)
        draw(116,5,19,4,23,26,58,32,77,16,80,-10)
        draw(65,4,30,4,36,16,55,21,68,13,70,-4)
        d.ellipse((c+46*k-13,c-13,c+46*k+13,c+13),169,outline=21,width=3)
        d.ellipse((c+46*k-7,c-7,c+46*k+7,c+7),34,outline=101,width=2)
        # Ears, cheek volutes and the fangs.
        draw(117,5,81,4,113,-11,122,-35,103,-26,98,-9)
        draw(78,4,78,17,98,7,115,7,113,22,100,28,95,23,104,16)
        draw(101,5,47,44,66,41,83,24,98,36,108,39,94,56,81,56,82,44)
        draw(123,2,53,49,74,44,83,32,88,38)
        draw(80,7,31,37,58,64,70,60,66,77,45,89,48,99)
        d.polygon(path(33,44,58,66,40,78,31,101,29,67),107,outline=42)
        draw(134,2,36,51,46,66,36,86)
        draw(110,4,22,21,31,40,24,57)
        draw(77,5,4,74,19,73,25,87,17,98,9,91)
    d.polygon([(224,96),(244,122),(224,151),(204,122)],76,outline=122,width=3)
    d.polygon([(224,112),(230,122),(224,132),(218,122)],148)
    d.rectangle((220,163,228,250),78,outline=42)
    d.rectangle((222,182,226,241),113)
    d.ellipse((192,249,256,289),94,outline=22,width=3)
    d.arc((199,254,249,289),182,352,129,width=3)
    for x in (210,238):
        d.ellipse((x-8,265,x+8,279),15,outline=133,width=2)
    d.ellipse((201,279,247,342),outline=26,width=10)
    d.ellipse((203,279,245,340),outline=103,width=6)
    d.arc((203,279,245,340),37,149,160,width=2)
    return mold


def forged_plate() -> tuple[Image.Image,Image.Image]:
    """Foreshortened basalt with sparse soft, deep, incandescent cracks."""
    z=np.maximum(0,Y-189)
    taper=1+z/328
    grit=.38*DUST+.35*SPECK+.27*BRUSH
    u=(X-576)/(47*taper)+(grit-.5)*.062+(LONG-.5)*.084
    v=z/(22*taper)+(grit-.5)*.05+(BRUSH-.5)*.037
    ix,iy=np.floor(u).astype(int),np.floor(v).astype(int)
    points=np.random.default_rng(1952).random((64,64,4),dtype=np.float32)
    d0,d1=np.full_like(u,12),np.full_like(u,12)
    value=np.zeros_like(u)
    lit=value.copy()
    for j in range(-1,2):
        for i in range(-1,2):
            a,b=ix+i,iy+j
            pt=points[b%64,a%64]
            ab=a+pt[:,:,0]*.91+.045-u
            cd=b+pt[:,:,1]*.91+.045-v
            d=ab*ab+cd*cd
            value=np.where(d<d0,pt[:,:,2]+cd*.55+ab*.2,value)
            lit=np.where(d<d0,pt[:,:,3],lit)
            d1=np.minimum(d1,np.maximum(d0,d))
            d0=np.minimum(d0,d)
    edge=(np.sqrt(d1)-np.sqrt(d0))*22.*taper
    side=np.abs(X-576)
    rear=np.exp(-z/40)
    bound=418+z*.47
    rim=np.exp(-np.abs(bound-side)/64)
    # Preserve cold facets facing the camera, set the furnace side ablaze.
    warm=.26*rim+.38*rear+.21*PRESSURE+.13*LONG+.05*BRUSH
    luma=.12+.14*value+.115*grit+.07*BRUSH+.048*LONG+.068*PRESSURE
    luma+=.095*((edge>1.6)&(edge<2.8))-.22*(edge<1.6)-z/2700
    color=paint(luma,RUBBLE,38)
    color=mix(color,TARNISH[4],stepped((warm-.23)*.49))
    cold=stepped(.17*(.54-.46*value)+.095*(BRUSH-.5)-rear*.35-rim*.28)
    color=mix(color,(47,65,94),cold)
    flow=stepped((.78*warm+.24*lit+.24*SPECK+.51*rim+.28*rear-.35)*1.11)
    splits=flow*stepped(2.1-edge)
    color=mix(color,paint(.17+.85*flow,MAGMA),stepped(splits*1.61))
    color=mix(color,PIT[1],stepped(np.exp(-edge/9)*flow*.42))
    # The ingot has its own coordinates. Each pin sits in a dark recess,
    # with a narrow bevel tracing the edge facing the distant light.
    plan=np.array(cauldron())
    scale=1+(Y-342)/795
    a=(X-576)/(.879*scale)
    b=(Y-342)/(.48*scale)
    px=np.clip(np.rint(a+224).astype(int),0,448)
    py=np.clip(np.rint(b+224).astype(int),0,448)
    die=plan[py,px].astype(np.float32)
    hot=np.clip((die-112)/77,0,1)
    shine=stepped((die-np.roll(die,1,axis=0))/69)
    dark=stepped((np.roll(die,1,axis=0)-die)/47)
    pattern=.043+.61*(die/144)+.105*grit+.041*LONG+.09*shine-.069*dark
    pattern+=.083*(LONG-.5)+.058*(DUST-.49)+.09*rear
    etched=paint(pattern,TARNISH,38)
    blend=stepped((die>0)*(.85+.27*(BRUSH-.55)+.15*(PRESSURE-.55)))
    color=mix(color,etched,blend)
    mask=stepped(splits*(1-blend)+hot*.52)
    # Subsidiary iron ties go under the central plate to either rail.
    tie=(np.abs(b)>141)&(np.abs(b)<158)&(die==0)
    wobble=np.minimum(np.abs(b)-141,158-np.abs(b))
    ground=paint(.14+.085*grit+.084*LONG+.135*(wobble<3)+.12*(wobble<1.2),TARNISH)
    color=mix(color,ground,tie*.83)
    studs=(np.mod(np.abs(a)+19,38)-19)**2+(np.abs(b)-149)**2
    color=mix(color,TARNISH[4],stepped((tie&(studs<20))*.64))
    color=mix(color,TARNISH[0],stepped((tie&(studs<8))*.74))
    alpha=((side<bound)&(Y>=189)).astype(np.uint8)*255
    base=Image.fromarray(np.dstack((color,alpha)))
    local=Image.fromarray((mask*131).astype(np.uint8))
    local.paste(0,(0,0,W,H),Image.fromarray(255-alpha))
    return base,local


def lakes() -> tuple[Image.Image, Image.Image]:
    """Ropes of lava around islands of burnt crust, seen across a steep bank."""
    depth=Y-183
    roll=tile(783,25,4)
    streak=tile(551,11,1.6)
    eddy=.15*np.cos((Y+BRUSH*9+X*.12)*.37+LONG*2)
    heat=.6*roll+.32*streak+.11*DUST+.43*LONG+.095*BRUSH-.13*PRESSURE+eddy
    light=.48+.14*roll+.15*streak+.15*BRUSH+.083*DUST+.05*LONG
    light-=.00135*depth+.14*(1-np.exp(-np.abs(X-576)/314))
    dark=stepped((heat-.68)*8)
    lip=stepped((heat-.57)*8)-dark
    color=paint(light+.17*lip,MAGMA,30)
    crust=paint(.09+.22*DUST+.12*BRUSH+.14*roll+.26*np.maximum(0,heat-.81),RIND)
    color=mix(color,crust,dark)
    opacity=stepped(.09*depth+.6*roll+.17*DUST+.16*LONG-.17)
    heatmap=np.where(opacity>.26,(1-dark)*78+157,0)
    return (Image.fromarray(np.dstack((color,(opacity*255).astype(np.uint8)))),
            Image.fromarray(heatmap.astype(np.uint8)))


def shoring(dst: Image.Image,light: Image.Image) -> None:
    """Rear drain sluices and wrought iron retaining brackets at the sides."""
    d=ImageDraw.Draw(dst)
    m=ImageDraw.Draw(light)
    for y,width,tone in ((185,5,IRON[0]),(186,1,IRON[4]),(188,6,IRON[1]),
                         (185,1,TARNISH[4]),(187,1,IRON[2]),(191,1,IRON[0]),
                         (192,2,TARNISH[4]),(194,2,IRON[1]),(196,1,IRON[0])):
        d.line((154,y,998,y),tone,width=width)
    for x in range(161,993,11):
        d.rectangle((x,188,x+7,190),TARNISH[0])
        d.line((x+1,188,x+6,188),TARNISH[3])
        d.point((x+8,189),TARNISH[4])
        d.point((x+9,190),TARNISH[1])
        if 515<x<634:
            d.line((x+2,190,x+5,190),FLAME[1])
            m.line((x+2,190,x+5,190),94)
    for side in (-1,1):
        def at(dx: float,z: float) -> tuple[int,int]:
            return round(576+side*(418+z*.47+dx)),round(189+z)
        for i,tone in ((22,IRON[0]),(19,IRON[2]),(15,IRON[0]),(13,TARNISH[3]),
                     (10,IRON[1]),(7,TARNISH[5]),(5,IRON[1]),(2,IRON[3]),
                     (0,IRON[0]),(-3,IRON[2]),(-6,IRON[0])):
            d.line((at(i,0),at(i,327)),tone,width=5)
        for a,b in zip([0,20,47,84,137,213],[20,47,84,137,213,322]):
            d.polygon([at(1,a),at(19,a),at(19,b-3),at(1,b-3)],IRON[1],outline=IRON[0])
            d.line((at(3,a),at(18,a),at(18,b-4)),TARNISH[4])
            d.line((at(2,a+1),at(16,a+1),at(16,b-4)),TARNISH[3])
            d.line((at(3,a+1),at(3,b-4)),TARNISH[3])
            for t in (a+5,b-7):
                x,y=at(10,t)
                d.ellipse((x-3,y-2,x+2,y+2),TARNISH[2],outline=TARNISH[0])
                d.line((x-1,y-1,x+1,y-1),TARNISH[4])
            if b-a>37:
                z=(a+b)*.5
                d.line([at(10,z-9),at(15,z-1),at(10,z+8),at(5,z-1),at(10,z-9)],TARNISH[4])
        # The high bridge is kept low enough to leave the mask's fangs clear.
        for dx in (263,343):
            x,_=at(-dx,0)
            chain(dst,(x,174),(x+side*79,174),9,4.2)
        for dx in (74,155,235,324,419):
            x,_=at(dx-418,0)
            d.rectangle((x-4,172,x+4,186),IRON[1],outline=IRON[0])
            d.line((x+side*3,171,x+side*3,185),TARNISH[5])
            d.rectangle((x-5,172,x+5,174),IRON[3],outline=IRON[0])
            d.line((x-5,172,x+5,172),TARNISH[5])
            d.polygon([(x-3,171),(x,164),(x+3,171)],IRON[2],outline=IRON[0])
            d.line((x,164,x+3*side,171),TARNISH[6])
            if dx in (74,235,419):
                fire(dst,light,x,167,4,x)
        for p,q,sag,size in ((at(0,0),at(0,80),27,6),(at(0,80),at(2,182),35,9.1)):
            chain(dst,(p[0],p[1]-24),(q[0],q[1]-31),sag,size)
        for offset,z,w in ((-4,2,13),(10,95,19),(17,210,25)):
            x,y=at(offset,z)
            brazier(dst,x,y,w,light)
            glow(dst,x,y-2*w,3*w,4*w,PIT[2],.42)


def near_frame() -> Image.Image:
    """Half-buried iron hoops fasten massive cables in the very near plane."""
    rng=Random(75)
    edge=blank()
    d=ImageDraw.Draw(edge)
    restrain=colors("090818 211125 40202f 86252a d04821")
    for k in (-1,1):
        def at(u: int,v: int) -> tuple[int,int]:
            return ((W-1-u if k==1 else u),v)
        silhouette=[(0,227),(38,238),(65,345),(79,421),(98,394),
                    (112,442),(131,488),(174,520),(183,541),(241,599)]
        outline=sorted(at(x,y) for x,y in silhouette)
        cliff(edge,outline,H,134+61*k,SPUR,k,lean=.05)
        chain(edge,at(-44,57),at(63,360),-35,27,restrain)
        chain(edge,at(63,360),at(227,596),23,32,restrain)
        chain(edge,at(68,349),at(112,527),13,11,restrain)
        chain(edge,at(74,338),at(138,526),21,14,restrain)
        shackle(edge,*at(64,362),22)
        for _ in range(85):
            x=rng.randrange(2,130)
            y=rng.randrange(190,551)
            if x < 40 + (y-280)*.31:
                d.line((at(x,y),at(x+1,y-rng.randrange(1,7))),rng.choice(PIT[1:4]),width=2)
    # A broken cable above the right-hand ruin carries charred strips of silk.
    chain(edge,(961,-28),(1166,75),58,19,restrain)
    for x,y,width in ((1068,82,7),(1106,90,11)):
        d.polygon([(x-width,y),(x+width,y),(x-1,y+19),(x+8,y+37),(x-5,y+54),
                   (x-2,y+38),(x-10,y+46),(x-5,y+29),(x-13,y+15)],(92,19,22))
        d.line((x+width-1,y,x-5,y+24,x+6,y+37,x-5,y+54),PIT[1],width=2)
        d.line((x+3,y,x-9,y+17,x-3,y+31),IRON[0],width=3)
    chain(edge,(42,-53),(112,106),25,17,restrain)
    chain(edge,(117,110),(-13,171),24,22,restrain)
    shackle(edge,111,105,18)
    return focus_edge(edge,2)


def flame_mountain() -> Layers:
    far,flow,lights=sky()
    stage,local=lakes()
    ingot,mask=forged_plate()
    stage.alpha_composite(ingot)
    local.paste(mask,(0,0),ingot)
    firemap=Image.new("L",stage.size)
    shoring(stage,firemap)
    # Layer material codes. R is far magma, G eyes, B either local fire
    # or a split in the stage. A separates moving liquid from incandescent rock.
    burn=firemap.point(lambda v: 176+v*79//255 if v else 0)
    grade=local.point(lambda v: 255 if v>140 else 145)
    local=ImageChops.lighter(local,burn)
    grade.paste(145,(0,0,W,H),burn.point(lambda v: 255 if v else 0))
    mat=Image.merge("RGBA",(flow,lights,local,grade))
    ink=Image.new("RGBA",(W,672))
    ink.paste(mat.crop((0,0,W,536)),(0,0))
    plume=bank(576,124,101,ASH,.56,-.54)
    ink.paste(plume,(0,536))
    ink.paste(bank(576,113,18,ASH,.51,-.19),(576,536))
    assert stage.crop((0,211,W,H)).getchannel("A").getextrema()==(255,255)
    return far.crop((0,0,W,258)),stage,near_frame(),ink


def preview(far: Image.Image, stage: Image.Image, fg: Image.Image, ink: Image.Image) -> Image.Image:
    comp=blank()
    comp.paste(far,(0,0))
    for x,y,dx in ((-148,97,0),(775,100,576)):
        comp.alpha_composite(ink.crop((dx,536,dx+576,649)),(x,y))
    comp.alpha_composite(stage)
    comp.alpha_composite(fg)
    return comp
