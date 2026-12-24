"""The Four Swords. Broken watchtowers and a rain-filled obsidian pool."""
from __future__ import annotations

import math
from random import Random

import numpy as np
from PIL import Image, ImageDraw

from build_battlefields import (
    BLOOD, MOON_CLIFF, NIGHT_CLIFF, Layers, lightning,
    silk_standard, stele, suspended_seals,
)
from build_courts import (
    BRUSH, DUST, H, LONG, PRESSURE, SPECK, W, X, Y, bank, blank, cliff, focus_edge,
    mist, range_peaks, tile,
)
from build_landscapes import colors, glow, mix, paint, pavilion, pine, stepped


NIGHT = colors("050719 0b1026 151b39 282948 4b365e 813754 d5434e ff995e")
BREACH = colors("130b25 350d28 5c122e 911735 cb223e ec4653 ff8653 ffc976 fff4ca")
GLARE = colors("38102d 851738 e94550 ff9566 fff5bf")
RIM = colors("261330 4e1b39 6f2948 923e52 d0525b ff9068")
CLOUD = colors("08091c 141630 25203c 4f3457 8b4762 c76265")
GULF = colors("080b1a 11132b 201e3e 3b3057 5f4071 855783")
ROOF = colors("0d0e22 221b37 662739 202440 423f66 92504d e58054 ffbd6f")
ASH = colors("060817 0b1023 151934 272b4a 414366 615576 957680")
ONYX = colors("070919 101329 1b223b 2b3355 485582 7a84a4 b1acbe")
BLADE = colors("140f23 242445 583553 90576b b88384 f3ac90 ffe3aa")
LACQUER = colors("0e0a1c 260f27 5a1529 8f1e35 b23043 ef5760")
STORM = colors("24233a 282849 444678 696ca9 9997c9")
PINES = colors("070917 130d28 29132e 57304a")


def eclipse(sky: Image.Image, emission: Image.Image) -> None:
    """Lit crescent on a cratered disc, partial halo and tongues of corona."""
    rng=Random(771)
    x,y,r=576,111,67
    u,v=X-x,Y-y
    radius=np.hypot(u,v)
    theta=np.arctan2(v,u)
    limb=np.hypot(u+6,v+8)
    # Nested gas sheets. The projected polar field breaks the rim locally.
    ripple=np.sin(theta*63+radius*.19+BRUSH*2)+np.cos(theta*27-radius*.24+LONG*2.4)
    burst=BRUSH*.31+SPECK*.24+DUST*.1+.057*ripple+.19*LONG
    energy=np.exp(-np.abs(radius-r)/14)*np.exp(.37*ripple)
    corona=stepped((energy*.57+burst*.64-.22)*.96)
    red=paint(corona,BREACH,46)
    rgb=np.array(sky)[:,:,:3]
    outer=stepped(1.-(radius-r)/131)**2
    rgb=mix(rgb,GLARE[1],outer*.53)
    rgb=mix(rgb,red,stepped(energy*.84)*.85)
    surface=burst.copy()
    # Small basins scatter dark and bright chips in the crescent.
    for i in range(108):
        cx=x+rng.randint(-69,68)
        cy=y+rng.randint(-64,69)
        rr=rng.randint(2,9)
        area=np.s_[cy-rr-2:cy+rr+2,cx-rr-2:cx+rr+2]
        local=np.hypot(X[area]-cx,Y[area]-cy)
        texture=stepped((rr-local)*.71)-stepped((rr-local-1)*.83)
        surface[area]+=.096*texture-.092*(local<rr)
    occlusion=stepped((limb-r+5+surface*2)*.104)
    rim=stepped(1.-np.abs(radius-r)/3.5)
    intensity=.033+.63*occlusion+.18*surface+.21*rim+.032*SPECK
    intensity+=.052*np.cos(radius*.21+theta*7+LONG*3)*occlusion
    moon=paint(intensity,BREACH,44)
    rgb=mix(rgb,moon,(radius<=r).astype(np.float32))
    sky.paste(Image.fromarray(rgb))
    pen=ImageDraw.Draw(sky)
    glowmap=ImageDraw.Draw(emission)
    for start,length in ((5,73),(117,88),(217,62),(303,48)):
        for radius,tone in ((74,2),(76,1),(89,1),(91,1)):
            pen.arc((x-radius,y-radius,x+radius,y+radius),start,start+length,GLARE[tone])
    for j in range(96):
        phi=math.tau*j/96
        def mark(d:int) -> tuple[int,int]:
            return round(x+math.cos(phi)*d),round(y+math.sin(phi)*d)
        if j%24 in (3,4,16):
            continue
        length=96 if j%12==0 else (89 if j%3==0 else 84)
        tone=GLARE[2] if j%3==0 else GLARE[1]
        pen.line([mark(81),mark(length)],tone)
        if j%6==0:
            px,py=mark(90)
            pen.line((px,py-5,px+4,py,px,py+5,px-4,py,px,py-5),GLARE[2])
            pen.point((px,py),GLARE[4])
            glowmap.point((px,py),171)
    pen.arc((x-r,y-r,x+r,y+r),218,307,GLARE[2])
    pen.arc((x-r,y-r,x+r,y+r),-29,128,GLARE[3])
    pen.arc((x-r,y-r,x+r,y+r),11,86,GLARE[4])
    glowmap.arc((x-r,y-r,x+r,y+r),-39,128,139)
    glow(sky,614,158,97,81,GLARE[2],.36)
    glow(sky,635,140,35,44,GLARE[3],.52)


def watchtower(dst: Image.Image, lamps: Image.Image, x: int,y: int,r: int,n: int,slant: int) -> None:
    """Fractured pagodas lean into the gulf. Scattered objects form a passage."""
    seed=Random(472+x)
    tower=Image.new("RGBA",(228,203))
    lit=Image.new("L",tower.size)
    pavilion(tower,114,184,r,n,ROOF,x,lit)
    # Irregular missing tiles and a column broken away from the eaves.
    pen,m=ImageDraw.Draw(tower),ImageDraw.Draw(lit)
    for _ in range(r//2):
        tx=114+seed.randint(-r,r)
        ty=182-seed.randrange(5,r*2)
        size=seed.randrange(1,5)
        pen.line((tx,ty,tx-size//2,ty+size),(0,0,0,0),width=2)
        m.line((tx,ty,tx-size//2,ty+size),0,width=2)
    for layer,sprite in ((dst,tower),(lamps,lit)):
        tilted=sprite.rotate(slant,center=(114,184),resample=Image.Resampling.NEAREST)
        if layer.mode=="RGBA":
            layer.alpha_composite(tilted,(x-114,y-184))
        else:
            layer.paste(tilted,(x-114,y-184),tilted.point(lambda v: 255 if v else 0))


def gorge() -> tuple[Image.Image,Image.Image,Image.Image]:
    emit=Image.new("L",(W,H))
    storm=emit.copy()
    u,v=X-576,Y-157
    field=tile(301,28,7)
    cloud=.24*(SPECK-.5)+.38*(BRUSH-.5)+.43*(field-.5)+.12*(DUST-.5)+.51*(LONG-.5)
    light=.21+.39*np.exp(-((u/414)**2+(v/103)**2))+.64*np.exp(-((u/194)**2+(v/42)**2))
    sky=Image.fromarray(paint(light+cloud*.61,NIGHT,49)).convert("RGBA")
    sky.alpha_composite(bank(W,161,371,CLOUD,.85,-.96),(0,-31))
    for x,y,span,depth in ((53,5,78,133),(227,-11,86,128),(399,-4,-47,151),
                            (804,17,-36,126),(858,-12,83,148),(1010,-4,-32,111)):
        lightning(sky,storm,x,y,span,depth,x)
    range_peaks(sky,172,895,RIM,124,76,574)
    mist(sky,127,38,.78,RIM[3],-57)
    eclipse(sky,emit)
    # Stair silhouettes recede into a drowned valley beneath the moon.
    cliff(sky,[(198,104),(299,128),(355,80),(374,93),(386,77),(415,127),
               (453,99),(492,138),(533,173)],239,213,NIGHT_CLIFF,-1)
    cliff(sky,[(642,164),(663,133),(697,100),(738,92),(762,144),(810,95),
               (835,129),(855,105),(900,98),(922,113),(970,98)],232,335,MOON_CLIFF)
    for x,y,r,n,tilt in ((431,147,22,2,8),(480,157,29,3,-6),
                         (665,158,21,1,-10),(739,124,26,3,-5),(832,128,22,1,9)):
        watchtower(sky,emit,x,y,r,n,tilt)
    mist(sky,166,41,.64,RIM[4],38)
    # Deeper buttresses and a rake of gravestones form a jagged silhouette
    # on either side. The sword points remain clear of the tallest pieces.
    for i in (0,1):
        side=1 if i==0 else -1
        profile=[(0,7),(87,57),(128,35),(165,116),(203,99),(291,117),(312,138)]
        ridge=sorted((x if side==1 else W-1-x,y) for x,y in profile)
        cliff(sky,ridge,251,109+i,GULF,side,lean=.079)
    for x,y,w,n,tilt in ((181,107,31,3,-15),(301,158,28,2,-4),(865,164,29,2,6),
                         (993,105,36,3,-2)):
        watchtower(sky,emit,x,y,w,n,tilt)
    for x,y,h in ((77,167,125),(113,167,103),(221,177,58),(310,193,61),
                  (394,208,48),(751,207,54),(803,194,93),(859,202,68),
                  (958,192,124),(1033,187,109),(1083,155,119)):
        stele(sky,x,y,h,max(6,h//9),x)
    for x in (117,224,753,811,987,1066):
        pine(sky,x,168,54,PINES,x,lean=.13)
    mist(sky,186,43,.41,GULF[3])
    # The four moving swords carry their own pool of projected light.
    for x in (183,287,432,479,674,729,981):
        glow(sky,x,130,56,74,(255,103,64),.19)
    return sky,emit,storm


def rainstone() -> tuple[Image.Image,Image.Image,Image.Image]:
    """Concentric shell courses of an excavated altar. Red glass veins run
    into a flooded channel where the crescent breaks across the surface.
    """
    z=np.maximum(0,Y-187)
    taper=1+(Y-343)/838
    u=(X-576.)/taper
    v=(Y-343.)/(.573*taper)
    x=np.abs(u)
    y=np.abs(v)
    a=np.arctan2(u,-v)
    theta=(a*4/math.pi+.5)%1-.5
    radius=np.hypot(u,v)
    octagon=radius*np.cos(theta*math.pi/4)
    # Hand-cut shell courses. Each stone has a shallow, chipped double bevel.
    radial=octagon+(DUST-.5)*1.33+(BRUSH-.5)*1.5
    row=np.floor(radial/31).astype(int)
    n=np.maximum(8,row*4+8)
    arc=(a/math.tau+.5)*n+.28*np.sin(row*4.75)+(SPECK-.5)*.032
    stones=np.random.default_rng(101).random((64,256,2),dtype=np.float32)
    blocks=stones[row%64,np.floor(arc).astype(int)%256]
    ring=np.minimum(radial%31,31-radial%31)
    edge=(.5-np.abs(arc%1-.5))*radius*math.tau/n
    joint=np.minimum(ring,edge)
    gravel=stepped((SPECK+DUST+BRUSH-1.97)*2)
    rough=.34*(DUST-.5)+.27*(SPECK-.5)+.19*(BRUSH-.5)
    seam=stepped(2.1-joint+gravel*1.7)
    facet=stepped(1.4-np.abs(joint-2.)*1.7)
    value=.23+.13*blocks[:,:,0]+.08*PRESSURE+.067*LONG+rough*.14
    value+=.06*facet-.23*seam+.01*gravel-.00021*z
    value+=.037*np.cos(a*5+radius*.059)
    # Rain gloss is separate from the quiet, dry basalt between the puddles.
    film=tile(781,22,2.3)
    wet=stepped(3.7*(.34*LONG+.53*PRESSURE+.21*BRUSH+.12*film+.055*SPECK-.48))
    wet*=stepped(.8+.89*rough+.26*film-1.12*seam)
    base=paint(value-.059*wet,ONYX,47)
    # Dark lacquer channels, iron bands, and split pin heads in four rings.
    channels=[51.,93.,126.,189.,278.,403.]
    tones=np.zeros_like(radius)
    molten=np.zeros_like(radius)
    bronze=np.zeros_like(radius)
    for i,r in enumerate(channels):
        k=radius if i<3 else octagon
        w=3 if i%2 else 5
        border=stepped(w+2-np.abs(k-r))
        base=mix(base,ASH[1],border*.74)
        cut=stepped(1.55-np.abs(np.abs(k-r)-w))
        bronze=np.maximum(bronze,cut)
        tones+=cut*(.44+.08*np.cos(a*8))
        strip=stepped(2.-np.abs(k-r)*1.33)
        molten=np.maximum(molten,strip*(.21+.15*np.sin(a*3)+i*.019))
        dots=(np.abs(k-r)<1.7)&(np.abs(np.sin(a*24))<.21)
        bronze[dots]=1
        tones[dots]=.82
    # Four ceremonial blades meet at the rim. They do not form a second
    # playable array or repeat the artwork of any equipped formation.
    for j in range(4):
        phi=math.pi*(.25+j*.5)
        d=u*math.cos(phi)+v*math.sin(phi)
        w=np.abs(v*math.cos(phi)-u*math.sin(phi))
        blade=stepped((d-63)*.063)*stepped((321-d)*.13)
        width=stepped((d-61)/52)*np.maximum(7.,11.-.017*(d-133))
        ridge=stepped(1.8-np.abs(w-width))*blade
        root=stepped((width-w)*1.1)*blade
        base=mix(base,(21,15,41),root*.69)
        groove=stepped(2.3-w)*blade
        molten=np.maximum(molten,groove*(.45+.29*LONG+.18*BRUSH))
        bronze=np.maximum(bronze,ridge)
        tones+=ridge*.71
        guard0=stepped(1.87-np.abs(d-285+w*.53))*stepped((28-w)*1.25)
        guard1=stepped(1.77-np.abs(d-274+w*.23))*stepped((36-w)*1.5)
        guard=np.maximum(guard0,guard1)
        bronze=np.maximum(bronze,guard)
        tones+=guard*.68
    # A circular stone boss and tiny radial tines.
    coil=np.abs(np.sin(a*32))
    trim=(radius>99)&(radius<112)&(coil<.23)
    nib=(radius>107)&(radius<119)&(np.abs(np.sin(a*8))<.061)
    bronze[nib|trim]=1
    tones[nib|trim]=.69
    corona=np.abs((radius-73)+18*np.sin(theta*math.pi))
    inlay=(corona<2.46)&(radius<91)&(theta<.45)
    bronze[inlay]=1
    tones[inlay]=.53
    metal=paint(.14+.52*tones+rough*.27,BLADE,40)
    base=mix(base,metal,stepped(bronze*.62))
    base=mix(base,paint(.17+.79*molten+rough*.29,BREACH),stepped(molten*.87))
    # Elongated moon reflection. A ripple at the surface breaks it into
    # isolated lozenges which become shorter towards the rear.
    lane=X-576.+(film-.5)*64+21*(LONG-.5)+12*(SPECK-.5)
    reflection=stepped(1.-np.abs(lane)/(93+z*.21))
    disk=np.hypot(lane*.78,(z-65)*.41)
    mirror=stepped(1.-np.abs(disk-44+BRUSH*5)/16)
    light=np.exp(-z/182)*wet
    base=mix(base,BREACH[4],stepped((reflection*.43+mirror*.38)*light))
    base=mix(base,GLARE[3],stepped(mirror*light*stepped(2.1*film-.78)*.53))
    # Cold rakes illuminate transverse bevels. Puddles under the outer
    # shoulders pick up the residual light of the storm.
    storm=stepped(1.-np.abs(x-314)/106)*light
    base=mix(base,STORM[4],stepped((.19+.34*film)*storm))
    rim=stepped(1.-np.abs(x-324)/153)*stepped((215-z)/180)
    base=mix(base,STORM[3],stepped(facet*rim*.31))
    mask=((Y>=187)&(np.abs(X-576)<391+np.minimum(z*1.45,133)+z*.27))
    img=Image.fromarray(np.dstack((base,mask.astype(np.uint8)*255)))
    veins=Image.fromarray((stepped(molten*(1.-.6*seam))*206*mask).astype(np.uint8))
    gloss=Image.fromarray((128+np.rint((.23+.72*wet)*10)*12*mask).astype(np.uint8))
    return img,veins,gloss


def carved_seal(dst: Image.Image,x:int,y:int,height:int,r:int,side:int) -> None:
    """A sword-keeper's tall black tablet, split and inset with cinnabar."""
    stele(dst,x,y,height,r,41+x,runes=False)
    rng=Random(117+x)
    d=ImageDraw.Draw(dst)
    top=y-height
    # Fluting, chipped enamelled corners and an angular crossguard.
    for z,tone in ((6,ASH[0]),(5,ASH[3]),(3,ASH[1]),(2,ASH[2])):
        d.line((x-side*(r-z),top+7,x-side*(r-z),y-11),tone)
    for k,tone in ((1,ASH[0]),(3,ASH[4]),(4,ASH[1])):
        path=[(x-r+k,top+7),(x,top+k-2),(x+r-k,top+7),(x+r-k,top+26),
              (x-r+k,top+26),(x-r+k,top+7)]
        d.line(path,tone,width=2)
    d.polygon([(x-r-5,top+8),(x-r-1,top+12),(x+r+1,top+12),(x+r+6,top+7),
               (x+r+4,top+15),(x+r,top+17),(x-r,top+17),(x-r-4,top+16)],ASH[3],outline=ASH[0])
    d.line((x-r-4,top+9,x-r,top+13,x+r,top+13,x+r+5,top+9),ASH[6])
    d.line((x-r,top+15,x+r,top+15),ASH[1])
    d.rectangle((x-r-2,top+23,x+r+2,top+27),ASH[4],outline=ASH[0])
    d.line((x-r,top+25,x+r,top+25),ASH[2])
    for side2 in (-1,1):
        d.line((x+side2*(r-6),top+31,x+side2*2,top+36,
                x+side2*4,top+40,x+side2*(r-6),top+34),BLOOD[3])
        d.line((x+side2*(r-4),top+48,x+side2*(r-4),y-20,x,y-12),ASH[0],width=2)
        d.line((x+side2*(r-3),top+51,x+side2*(r-3),y-20,x,y-11),ASH[4])
    d.line((x,top+5,x+7,top+14,x,top+23,x-7,top+14,x,top+5),ASH[0],width=3)
    d.line((x,top+6,x+6,top+14,x,top+22,x-6,top+14,x,top+6),BLOOD[3])
    d.line((x,top+9,x,top+19),GLARE[3],width=2)
    d.line((x,top+44,x,y-20),BLOOD[2],width=2)
    for j,v in enumerate(range(top+42,y-22,13)):
        k=1 if j%2==0 else -1
        d.line((x-k*8,v,x+k*5,v+3,x-k*5,v+7,x-k*3,v+10,x+k*3,v+6),
               BLOOD[3],width=2 if r>=15 else 1)
        d.line((x-3,v+1,x+7,v+3),GLARE[3])
        d.line((x+5*k,v+7,x+7*k,v+10),BLOOD[3])
        d.point((x-k*4,v+6),GLARE[4])
        if j%3==2:
            d.line((x-side*r,v,x-side*3,v+4,x-side*7,v+9,x,v+17),ASH[0],width=2)
        v+=rng.randrange(5)
        d.point((x+side*r,v),ASH[6])
    glow(dst,x,top+14,r*3,r*3,BLOOD[2],.34)


def remnants(dst: Image.Image, x: int, y: int, side:int) -> None:
    """Broken beams and a tattered command banner carried by a canted pillar."""
    d=ImageDraw.Draw(dst)
    def path(*v:int) -> list[tuple[int,int]]:
        return [(x+side*u,y-z) for u,z in zip(v[::2],v[1::2])]
    d.polygon(path(-15,0,-16,96,-9,106,-8,98,-4,112,1,104,3,114,9,103,14,107,13,0),
              ASH[3],outline=ASH[0])
    d.line(path(-13,5,-13,94,-9,101,-10,82,-4,86,-4,104),ASH[1],width=3)
    d.line(path(0,7,2,86,-2,79,2,98,5,92,8,97,11,5),ASH[4],width=3)
    d.line(path(0,4,0,71,-4,73,-1,77),ASH[0],width=2)
    for k in (4,16,66,73,88):
        d.line(path(-18,k,16,k),ASH[0],width=7)
        d.line(path(-17,k+2,16,k+2),ASH[4])
        d.line(path(-14,k,7,k),ASH[2],width=3)
        d.line(path(0,k-1,11,k-1),LACQUER[2])
    d.line(path(-23,91,59,91),ASH[0],width=8)
    d.line(path(-24,94,61,94),BLADE[3])
    d.line(path(-18,92,58,92),BLADE[2],width=2)
    d.line(path(-18,91,58,91),ASH[1],width=2)
    d.line(path(9,66,24,91),ASH[0],width=5)
    d.line(path(10,66,25,91),BLADE[2])
    silk_standard(dst,x+side*38,y-88,side,14,100,LACQUER[:5],torn=True)
    # Incised sword emblem on the banner.
    d.line(path(34,45,38,51,42,44,38,11,34,45),BLOOD[3])
    d.line(path(38,50,38,17),BLADE[4])
    d.line(path(30,49,37,46,46,49),BLADE[4])


def rear(stage: Image.Image) -> None:
    """The pool is cut into a plateau. Low parapets keep the moon visible."""
    d=ImageDraw.Draw(stage)
    for k in (-1,1):
        def point(x:int,y:int) -> tuple[int,int]:
            return (576+k*x,y)
        for h,tone in ((9,ASH[0]),(7,ASH[3]),(4,ASH[2]),(0,ASH[0]),(-2,ASH[5])):
            d.line((point(390,188+h),point(548,279+h),point(596,467+h)),tone,width=4)
        # The broken lintel on each bank settles into a partially flooded pier.
        for h,tone in ((16,ASH[1]),(5,ASH[2]),(2,ASH[4]),(0,ASH[0])):
            d.line((point(371,182+h),point(455,182+h)),tone,width=4)
        for u in range(377,451,7):
            d.line((point(u,190),point(u,197)),ASH[0],width=6)
            d.line((point(u-3,189),point(u-3,196)),ASH[3])
        d.line((point(446,201),point(390,201)),BLOOD[1])
        d.line((point(447,199),point(423,199)),BLOOD[3])
        d.line((point(559,95),point(564,168)),ASH[0],width=6)
        for dx,y,h,r in ((374,196,107,13),(486,269,139,17)):
            carved_seal(stage,*point(dx,y),h,r,k)
        suspended_seals(stage,point(375,94),point(487,148),39,7,21+k)
        suspended_seals(stage,point(481,162),point(561,104),58,8,27+k)
        remnants(stage,*point(429,181),-k)
        d.line((point(396,188),point(235,187)),ASH[0],width=8)
        d.line((point(396,185),point(235,184)),BLADE[3])
        for dx in range(182,373,29):
            x,y=point(dx,184)
            d.rectangle((x-4,y-6,x+4,y+3),ASH[3],outline=ASH[0])
            d.line((x-4,y-6,x+4,y-6),ASH[4])
            d.line((x,y-4,x,y-1),BLOOD[2])
        d.line((point(216,187),point(66,187)),ASH[1],width=6)
        d.line((point(216,185),point(66,185)),BLOOD[1])
        for i in (65,189,319):
            x,y=point(i,183)
            d.polygon([(x-5,y+4),(x-3,y-9),(x,y-14),(x+4,y-9),(x+5,y+4)],
                      ASH[1],outline=ASH[0])
            d.line((x-2,y-9,x,y-13,x+2,y-7),BLADE[4])
            d.line((x,y-8,x,y-4),BLOOD[3])
        for dx,z in ((188,0),(132,3),(66,3)):
            x,y=point(dx,187)
            d.line((x-19,y-z,x+16,y-z),BLOOD[2])
            glow(stage,x,y,33,18,BLOOD[3],.28)
    for i in range(7):
        d.line((514+i*5,181+i,638-i*5,181+i),ASH[2+i%2] if i%3 else BLOOD[1])


def foreground() -> Image.Image:
    """Near silhouettes of broken swords, prayer rope and paper streamers."""
    rng=Random(781)
    edge=blank()
    d=ImageDraw.Draw(edge)
    for k in (-1,1):
        def pt(u:int,y:int) -> tuple[int,int]:
            return (u if k==-1 else W-u-1),y
        profile=sorted(pt(u,v) for u,v in ((0,317),(36,348),(69,420),(86,484),
                        (108,457),(139,522),(191,562),(208,638)))
        cliff(edge,profile,H,82+k,GULF,k,lean=.062)
        carved_seal(edge,*pt(63,523),192,27,k)
        suspended_seals(edge,pt(-12,287),pt(71,365),36,14,661+k)
        suspended_seals(edge,pt(52,378),pt(164,524),53,14,823+k)
        for u,z,tilt in ((124,537,-32),(167,591,4),(215,630,37),(57,364,-43)):
            d.polygon([pt(u,z),pt(u+tilt-7,z-65),pt(u+tilt+7,z-65)],ASH[1],outline=ASH[0])
            d.line((pt(u,z),pt(u+tilt+6,z-65)),ASH[4],width=2)
            d.line((pt(u+tilt-18,z-64),pt(u+tilt+17,z-69)),ASH[0],width=8)
            d.line((pt(u+tilt-18,z-66),pt(u+tilt+17,z-71)),BLADE[3],width=3)
            d.line((pt(u+tilt,z-67),pt(u+round(tilt*1.37),z-92)),ASH[1],width=9)
            d.line((pt(u+tilt+3,z-68),pt(u+round(tilt*1.37)+3,z-92)),ASH[3],width=2)
        # Ragged vermilion prayers flutter around a rope under a broken eave.
        d.line([pt(-32,44),pt(54,58),pt(129,46),pt(193,-27)],ASH[0],width=8)
        d.line([pt(-32,42),pt(54,56),pt(129,44),pt(193,-29)],BLADE[3],width=2)
        for i,u in enumerate((39,63,107,128,151)):
            y=55 if i<2 else 49 if i<4 else 19
            w=rng.randint(4,12)
            h=121 if i==2 else rng.randint(27,93)
            dx=rng.randint(-19,12)
            d.polygon([pt(u-w,y),pt(u+w,y),pt(u+w+dx,y+h),pt(u+dx+1,y+h-8),
                      pt(u+dx-w,y+h+1)],LACQUER[2] if i!=2 else BLADE[3],outline=ASH[1])
            d.line([pt(u-w+2,y+4),pt(u+w-2,y+4)],BLADE[5])
            for v in range(9,h-18,9):
                mid=u+round(dx*v/h)
                d.line((pt(mid-w//2,y+v),pt(mid+w//2,y+v+2),pt(mid-2,y+v+6)),
                       LACQUER[4] if i!=2 else LACQUER[1],width=2)
            d.line((pt(u+1,y+12),pt(u+1+dx,y+h-18)),LACQUER[1],width=3)
    return focus_edge(edge,2)


def sword_array() -> Layers:
    far,emit,storm=gorge()
    stage,veins,gloss=rainstone()
    rear(stage)
    # Water and the plateau together close the back of the ravine. The
    # weather atlas also carries a low scudding cloud and a distant veil.
    water=blank()
    ripples=tile(51,17,1.65)
    streaks=tile(375,47,5)
    rgb=paint(.22+.32*ripples+.04*DUST+.24*streaks-.14*stepped((Y-172)/130),GULF)
    shore=np.maximum(0,Y-186)
    ridge=np.abs(np.abs(X-576)-483-.11*shore+5*ripples+2*BRUSH)
    glint=stepped(1.-ridge/64)
    rgb=mix(rgb,BLOOD[2],stepped((.23+.64*streaks)*glint))
    rgb=mix(rgb,GLARE[3],stepped((ripples+streaks-1.59)*3)*glint*.68)
    water.paste(Image.fromarray(rgb[178:]),(0,178))
    water.alpha_composite(stage)
    ink=Image.new("RGBA",(W,634))
    ink.paste(Image.merge("RGBA",(emit,storm,veins,gloss)).crop((0,0,W,536)),(0,0))
    fog=bank(464,69,322,RIM,.67,.24)
    cover=np.array(fog)
    across=np.minimum(np.arange(464),np.arange(463,-1,-1))
    cover[:,:,3]=(cover[:,:,3]*stepped(across/95.)[None,:]).astype(np.uint8)
    ink.paste(Image.fromarray(cover),(0,536))
    ink.paste(bank(688,98,292,CLOUD,.57,-.45),(464,536))
    return far.crop((0,0,W,251)),water,foreground(),ink


def preview(far: Image.Image, stage: Image.Image, fg: Image.Image, ink: Image.Image) -> Image.Image:
    comp=blank()
    comp.paste(far,(0,0))
    comp.alpha_composite(ink.crop((0,536,464,605)),(178,79))
    for x in (-127,561):
        comp.alpha_composite(ink.crop((464,536,W,634)),(x,140))
    comp.alpha_composite(stage)
    comp.alpha_composite(fg)
    return comp
