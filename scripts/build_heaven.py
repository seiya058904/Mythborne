"""Southern Gate. Three celestial courts above the sea of clouds."""
from __future__ import annotations

import math
from random import Random

import numpy as np
from PIL import Image, ImageDraw

from build_battlefields import (
    IVORY, LACQUER, Layers, huabiao, peach_limb, ridge_cap, silk_standard,
)
from build_courts import (
    BRUSH, DUST, H, LONG, PRESSURE, SPECK, W, X, Y, balustrade, bank, blank, cliff,
    flowering_twigs, focus_edge, mist, range_peaks, waterfall,
)
from build_landscapes import bridge, colors, glow, mix, paint, pavilion, pine, stair, stepped

ZENITH = colors("09255a 224d90 277fbc 69bdda 8ddbe0 e2f4d9 fffbd6 fff1ac")
HELIOS = colors("8692b5 b2bcd0 d3dbd8 f6f4d5 fff4b4 fffff2")
STRATUS = colors("4966a3 829fd1 b2cdd7 e0eadd fff5ca fffce9")
LUMINOUS = colors("627498 859eb6 99bec9 cde3cd f2f1c4")
ISLAND = colors("293b63 38537c 557693 659694 a3bca6 d8deab ffe59f")
CASCADE = colors("4c90b0 6dacc5 87c9cf ddefda fff7d9")
LIMESTONE = colors("22395a 435274 677390 8c9dac b4c8c0 e2e4c7 fffff0")
CERULEAN = colors("0e2843 154151 1c6064 388084 7bb4aa a1d8ba d5f4ca")
JADE = colors("16223c 233752 304d62 406679 548591 7da6a0 a7c7b3 cddcb3")
GOLD = colors("351e30 773834 9c5430 be7333 eb9e32 fbc357 ffea88 fffad4")
DUSK = colors("373a67 784765 a96867 59517c 837193 b3836a f5c67b fffcca")
CROWN = colors("262640 893645 af4e31 9c4129 cc7423 e49a29 ffcd50 fff7cd")
PINE = colors("19374b 225366 478471 9eb873")
LEAF = colors("4a6864 648169 a0a861 bed17d")
PINK = colors("773157 b84d70 e8778b ffaba4 ffcbbc fff6d4")
BARK = colors("261e32 5d343f 965548 b4654f")


def island(dst: Image.Image, flow: Image.Image, x: int, y: int, r: int,
           h: int, seed: int, large: bool=False) -> None:
    """Torn roots of a suspended mountain with thin, hanging waterfalls."""
    rng=Random(seed)
    col=ISLAND if large else LUMINOUS
    src=blank()
    profile=[(x-r,y+3),(x-r//2,y-3),(x+r//2,y-2),(x+r,y+5)]
    cliff(src,profile,y+h,seed,col,side=-1 if x<576 else 1,lean=.02)
    region=np.s_[y-14:y+h,x-r-12:x+r+12]
    u=(X[region]-x)/r
    v=(Y[region]-y)/h
    strata=(BRUSH[region]-.5)*.23+(SPECK[region]-.5)*.13+(LONG[region]-.5)*.32
    torn=1.-np.abs(u)**1.22-v+strata+.06*np.sin(u*16)
    fragment=np.asarray(src)[region].copy()
    fragment[torn<0,3]=0
    shadow=stepped((.31+.36*v+.18*u+strata)*(v>.1))
    fragment[:,:,:3]=mix(fragment[:,:,:3],col[0],shadow*.79)
    dst.alpha_composite(Image.fromarray(fragment),(x-r-12,y-14))
    for _ in range(r//3):
        px=x+rng.randint(-r,r)
        top=y+rng.randint(-5,2)
        pine(dst,px,top,rng.randint(6,18) if large else rng.randint(3,7),
             PINE if large else LEAF,seed+px)
    for j in range(2 if large else 1):
        a=rng.choice((-1,1))
        px=x+a*rng.randint(r//3,r*2//3)
        waterfall(dst,flow,px,y,202,max(2,r//17),CASCADE,seed+j,bend=4+a*3)
        if large:
            waterfall(dst,flow,px-7*a,y+4,188,2,CASCADE,seed+j+127,bend=5)


def sky() -> tuple[Image.Image, Image.Image, Image.Image]:
    flow=Image.new("L",(W,H))
    gold=flow.copy()
    distance=(X-577)/H
    path=np.hypot(distance*1.63,(Y-118)/185)
    shimmer=(DUST-.5)*.025+(SPECK-.5)*.021+(BRUSH-.5)*.047+(LONG-.5)*.083
    light=.13+.52*Y/215+np.exp(-path*path*1.54)*.43+shimmer
    far=Image.fromarray(paint(light,ZENITH,64)).convert("RGBA")
    d=ImageDraw.Draw(far)
    for y,r in ((3,151),(12,92),(-29,73)):
        c=bank(W,r,933+y,STRATUS,.91,-.97)
        sheet=np.array(c)
        sheet[:,:,3]=np.uint8(sheet[:,:,3]*np.clip(1.14-1.27*np.exp(-distance[:r]**2*7),0,1))
        far.alpha_composite(Image.fromarray(sheet),(0,y))
    for r,tone in ((194,ZENITH[5]),(172,HELIOS[3]),(149,HELIOS[4]),(146,HELIOS[5])):
        d.arc((524-r,152-r,524+r,152+r),145,368,tone)
    range_peaks(far,156,712,LUMINOUS,101,101,540)
    mist(far,108,43,.74,HELIOS[3],67)
    # A broken constellation of floating halls, distant aqueducts and islands.
    bridge(far,85,422,117,8,LUMINOUS)
    bridge(far,734,1022,98,9,LUMINOUS)
    for x,y,r,h,roof,n in ((77,94,48,76,36,2),(214,82,34,45,18,3),
                            (891,73,32,56,15,4),(1019,100,42,79,26,2)):
        island(far,flow,x,y,r,h,x)
        pavilion(far,x,y,roof,n,DUSK,x,gold)
    mist(far,112,76,.63,HELIOS[3],-12)
    far.alpha_composite(bank(W,124,89,STRATUS,.58,-.22),(0,89))
    # A broad cantilevered platform emerges on the left. A waterfall drops
    # from the hanging counterpart on the right. The gate will sit between.
    for x,y,r,h in ((328,104,66,79),(817,105,38,55),(951,123,59,63)):
        island(far,flow,x,y,r,h,x,True)
    for x,y,r,n in ((328,103,36,2),(292,109,21,2),(364,99,16,1),
                    (817,104,25,4),(951,119,36,2),(986,122,16,1)):
        pavilion(far,x,y,r,n,CROWN,x,gold)
    for x,y,r in ((339,95,77),(817,98,45),(911,119,63)):
        glow(far,x,y,r,r,HELIOS[4],.31)
    mist(far,159,39,.69,HELIOS[3],-31)
    far.alpha_composite(bank(W,130,34,HELIOS,.66,.57),(0,129))
    far.alpha_composite(bank(W,149,74,STRATUS,.74,.06),(0,147))
    # Broad shafts cross the temple roofs, then narrow into the lintel.
    slope=X+.52*Y
    rays=(np.cos(slope*.097)+np.cos(slope*.058)+np.sin(slope*.192))
    trace=stepped(.1+.34*rays)*stepped(np.exp(-((slope-470)/353)**2)*1.2)
    trace*=stepped((221-Y)/187)
    bright=np.array(far)
    bright[:,:,:3]=mix(bright[:,:,:3],(255,248,202),trace*.28)
    far=Image.fromarray(bright)
    glow(far,559,104,271,182,HELIOS[3],.81)
    glow(far,579,123,189,107,(255,220,95),.67)
    glow(far,578,115,99,91,(255,255,214),.92)
    # A final palace is visible through the gate. The lit mist breaks up the
    # stair behind the landing, making this an independent, more distant plane.
    bridge(far,446,707,134,15,LUMINOUS)
    stair(far,576,134,11,31,24,LUMINOUS)
    for x,y,r,n in ((555,133,10,1),(598,134,10,1),(576,133,18,3)):
        pavilion(far,x,y,r,n,DUSK,x,gold)
    mist(far,131,21,.81,HELIOS[4])
    glow(far,579,117,48,61,(255,235,167),.64)
    for x in (0,576):
        far.alpha_composite(bank(576,182,45+x,STRATUS,1.,.46),(x,188))
    return far,flow,gold


def plaque(dst: Image.Image, x: int, y: int) -> None:
    """Ten-pixel inscription running from the right, set in blue enamel."""
    d=ImageDraw.Draw(dst)
    for w,h,tone in ((31,12,GOLD[0]),(30,11,GOLD[6]),(29,10,GOLD[3]),
                     (28,9,GOLD[2]),(26,8,CERULEAN[0]),(25,7,CERULEAN[1])):
        d.rectangle((x-w,y-h,x+w,y+h),tone)
    for side in (-1,1):
        d.line((x+29*side,y-9,x+29*side,y+9),GOLD[4])
        d.line((x+28*side,y-6,x+28*side,y+6),GOLD[-1])
        for dy in (-6,0,6):
            d.point((x+28*side,y+dy),GOLD[0])
    # Traditional 門 / 天 / 南
    glyphs=(
        ("11111011111","10001010001","11111011111","10001010001","11111011111",
         "10000000001","10000000001","10000000001","10000000001","10000000111"),
        ("01111111110","00000100000","00000100000","11111111111","00000100000",
         "00001010000","00001010000","00010001000","01100000110","10000000001"),
        ("00000100000","11111111111","00000100000","11111111111","10010001001",
         "10111111101","10000100001","10111111101","10000100001","10000100111"),
    )
    for i,rows in enumerate(glyphs):
        for j,row in enumerate(rows):
            for k,bit in enumerate(row):
                u=x+(i-1)*16+k-5
                v=y-5+j
                if bit=="1":
                    d.point((u+1,v+1),GOLD[0])
                    d.point((u,v),GOLD[6] if j>6 else GOLD[7])
    for dy in (-8,8):
        d.line((x-23,y+dy,x+23,y+dy),GOLD[5])


def chime(dst: Image.Image, x: int, y: int, r: int, long: bool=False) -> None:
    d=ImageDraw.Draw(dst)
    s=5 if long else 2
    rope=47 if long else 15
    d.line((x,y-rope,x,y),GOLD[0],width=s)
    d.line((x-1,y-rope,x-1,y),GOLD[5])
    d.ellipse((x-r//2,y-r//2,x+r//2,y+r//2),outline=GOLD[1],width=s)
    d.arc((x-r//2,y-r//2,x+r//2,y+r//2),188,317,GOLD[6],width=s//2)
    v=y+r*2
    for i in range(r*2):
        a=max(0,min(1,i/r*.83))
        b=a**3
        w=round(r*(.5+.5*b))
        d.line((x-w,y+i,x+w,y+i),GOLD[1])
        d.line((x-w+1,y+i,x+w//2,y+i),GOLD[4])
        d.line((x-w//2,y+i,x-w//5,y+i),GOLD[6])
        d.point((x+w-1,y+i),GOLD[5])
        d.point((x-w,y+i),GOLD[0])
        if i%max(4,r//3)==0 and i<r*1.53:
            d.line((x-w+1,y+i,x+w-1,y+i),GOLD[2])
            for t in range(x-w+3,x+w-2,4):
                d.line((t,y+i,t,y+i+1),GOLD[5])
    for offset,tone in ((0,GOLD[0]),(-1,GOLD[4]),(-2,GOLD[-2])):
        d.line((x-r-1,v+offset,x+r+1,v+offset),tone)
    d.line((x,v,x,v+r),GOLD[1],width=s)
    d.ellipse((x-r//3,v+r//3,x+r//3,v+r),GOLD[3],outline=GOLD[0])
    d.point((x,v+r//2),GOLD[5])
    if long:
        for i in range(-6,7):
            d.line((x,v+r,x+i,v+r*2,x+i-3,v+r*3-abs(i)+i%5),
                   LACQUER[(i+19)%4+1])
        d.line((x-s,v+r+2,x+s,v+r+2),GOLD[6],width=3)


def lintel(dst: Image.Image, x: int, y: int, r: int, width: int) -> None:
    d=ImageDraw.Draw(dst)
    d.rectangle((x-r,y,x+r,y+17),LACQUER[2],outline=GOLD[0])
    d.rectangle((x-r+4,y+10,x+r-4,y+15),CERULEAN[0],outline=GOLD[5])
    d.line((x-r+1,y+17,x+r-1,y+17),GOLD[6])
    for tx in range(x-r+4,x+r-6,6):
        d.rectangle((tx-2,y,tx+2,y+6),GOLD[1],outline=GOLD[0])
        d.line((tx-2,y+4,tx+2,y+4),GOLD[5])
        d.line((tx,y+3,tx,y+7),GOLD[6])
        d.line((tx,y+7,tx+5,y+7),GOLD[3])
        d.line((tx,y+12,tx+2,y+14,tx+4,y+12),GOLD[5])
    for side in (-1,1):
        for j,(dx,h) in enumerate(((6,3),(8,3),(12,5),(16,8),(18,6))):
            u=x+side*width
            v=y+18+2*j
            tone=GOLD[1] if j%2 else GOLD[5]
            d.line((u-dx,v,u+dx,v),tone,width=h)
            d.line((u-dx+2,v-h//2,u+dx-2,v-h//2),GOLD[6])
            d.line((u+dx-3,v-h//2,u+dx-3,v+h//2),LACQUER[1])
        d.polygon([(u,y+25),(u-side*9,y+32),(u-side*26,y+18),(u,y+18)],
                  CERULEAN[1],outline=GOLD[0])
        d.line((u-side*9,y+29,u-side*21,y+20,u-side*14,y+20,u-side*14,y+23),GOLD[5])
        d.line((u-side*9,y+25,u-side*16,y+19,u-side*9,y+19),GOLD[3])
        d.point((u-side*9,y+28),GOLD[-1])


def arch() -> tuple[Image.Image,Image.Image]:
    gate=blank()
    light=Image.new("L",gate.size)
    d=ImageDraw.Draw(gate)
    m=ImageDraw.Draw(light)
    # Inner landing and stair dwarf the more distant pair of arches.
    bridge(gate,-21,W+18,156,27,IVORY)
    for side in (-1,1):
        x=576+side*110
        for i in (141,92):
            huabiao(gate,576+side*i,157,58,6,side)
        stair(gate,x,154,24,46,30,IVORY)
        lintel(gate,x,87,48,30)
        ridge_cap(gate,x,88,68)
        chime(gate,x+side*52,93,5)
        chime(gate,x+side*3,114,5)
        # A lowered strip of silk hangs from the wing of each side roof.
        silk_standard(gate,x+side*49,90,side,8,50)
    # Three planes of support. A beam passes behind the central pillars.
    for side in (-1,1):
        cx=576+side*59
        huabiao(gate,cx+side*5,150,64,8,side)
        huabiao(gate,cx,155,87,11,side)
        for v in (116,140):
            d.line((cx-10,v,cx+10,v),LACQUER[1])
            d.line((cx-11,v-1,cx+11,v-1),GOLD[3])
            d.line((cx-10,v-2,cx+10,v-2),GOLD[6])
        d.line((cx-13,152,cx+13,152),GOLD[1],width=4)
        d.line((cx-13,151,cx+13,151),GOLD[6],width=2)
        d.line((cx-14,155,cx+14,155),GOLD[0],width=2)
    stair(gate,576,151,47,103,39,IVORY)
    for side in (-1,1):
        x=576+side*58
        u=576+side*114
        balustrade(gate,(x,155),(u,186),5,13,LIMESTONE)
        for t in (1,3,5):
            tx=round(x+(u-x)*t/5)
            ty=round(139+31*t/5)
            d.rectangle((tx-3,ty,tx+3,ty+2),GOLD[2])
            d.line((tx-3,ty,tx+3,ty),GOLD[6])
            d.polygon([(tx-3,ty),(tx,ty-5),(tx+3,ty)],GOLD[3],outline=GOLD[1])
            d.line((tx,ty-4,tx+1,ty),GOLD[6])
    lintel(gate,576,60,76,58)
    ridge_cap(gate,576,60,110)
    for side in (-1,1):
        chime(gate,576+side*91,66,5)
        chime(gate,576+side*41,92,4)
        # Gilded flying rafters on the second tier.
        d.line((576+side*84,47,576+side*74,56,576+side*50,61),GOLD[0],width=5)
        d.line((576+side*83,46,576+side*73,54,576+side*50,59),GOLD[4],width=2)
        d.line((576+side*83,45,576+side*72,53,576+side*56,56),GOLD[7])
        m.line((576+side*83,45,576+side*72,53,576+side*56,56),191)
    plaque(gate,576,73)
    glow(gate,565,129,94,91,GOLD[-1],.54)
    glow(gate,542,32,101,76,GOLD[-1],.51)
    return gate,light


def marble() -> tuple[np.ndarray,np.ndarray]:
    """Long, honed jade slabs. Inclusions are cut discontinuously by the joints."""
    z=np.maximum(0,Y-188)
    taper=1+z*.0026
    u=(X-576.)/taper
    v=z/taper
    row=np.floor(v/23).astype(np.int32)
    col=np.floor(u/63+.5).astype(np.int32)
    stone=np.random.default_rng(28).random((32,32,3),dtype=np.float32)[row,col]
    a,b=np.abs(np.mod(u+31.5,63)-31.5),v%23
    dist=np.minimum((31.5-a)*taper,np.minimum(b,23-b)*taper*taper)
    chip=stepped((SPECK*.45+DUST*.55-.68)*3)
    edge=stepped((1.2-dist+chip*.9)*1.67)
    rim=stepped(1.45-np.abs((b-1.2)*taper*taper))
    # The folds are cut on a diagonal and broken at the seams of the stone.
    pressure=stone[:,:,1]*4+np.sin(u*.022)+np.sin(v*.041)+PRESSURE*2.5
    drift=u*.04+v*.12+pressure+1.42*LONG+.87*BRUSH+.27*SPECK
    folds=np.sin(drift)-.11*(BRUSH-.5)+.18*np.sin(drift*1.38)
    mineral=stepped(.22-np.abs(folds-1.15))*2.37
    vein=stepped((.056-np.abs(folds-.74))*18)*(LONG>.4)
    flakes=stepped((.25-np.abs(np.sin(drift*1.2)))*4)*mineral
    grain=.18*(DUST-.5)+.32*(SPECK-.5)+.29*(BRUSH-.5)
    tone=.44+.13*(stone[:,:,0]-.43)+.1*grain+.037*folds
    tone+=.104*mineral+.062*vein+.04*flakes+.072*rim-.29*edge
    tone+=.07*(LONG-.5)+.08*(PRESSURE-.5)
    aperture=np.exp(-((u*.007)**2+(v/108)**2))
    tone+=.053*aperture-z/3280
    base=paint(tone,JADE,43)
    frost=stepped(.86+.082*stone[:,:,2]+grain-.24*mineral-.91*edge-.09*vein)
    # Shadow of the upper flights and side pavilions. The centre remains bright.
    bands=np.mod(np.abs(u)+1.5*v,202)
    shade=stepped(.68-2*np.cos(bands*.031)-2*np.cos(v*.11+u*.024))
    antumbra=stepped(1-np.abs(np.abs(u)-266+.48*v)/103)
    cast=antumbra*(.16+.48*shade)*np.exp(-(Y-188)**2/76074)
    base=mix(base,(11,29,47),stepped(cast*.54))
    base=mix(base,(236,226,161),stepped(aperture*frost*(.19+.31*np.exp(-z/44))))
    return base,frost


def phoenixes(surface: np.ndarray, gloss: np.ndarray) -> np.ndarray:
    """A pair of chased phoenixes pass a pearl between their beaks."""
    die=Image.new("L",(W,H))
    d=ImageDraw.Draw(die)
    x0,y0=576,340
    for r,w,col in ((151,2,53),(144,1,84),(132,1,75)):
        h=round(r*.53)
        d.ellipse((x0-r,y0-h,x0+r,y0+h),outline=col,width=w)
    for i in range(88):
        a=math.tau*i/88
        x=round(x0+139*math.cos(a))
        y=round(y0+72*math.sin(a))
        if i%2==0:
            d.line((x-1,y,x+1,y),78 if i%4==0 else 48)
    for r,w,col in ((29,1,66),(24,2,88),(21,1,40),(18,2,128),(16,1,42),
                    (12,2,102),(10,1,39),(4,3,117)):
        d.ellipse((x0-r,y0-r//2,x0+r,y0+r//2),outline=col,width=w)
    for k in (-1,1):
        def pt(*v:int) -> list[tuple[int,int]]:
            return [(x0+k*x,y0+y) for x,y in zip(v[::2],v[1::2])]
        def shape(col:int,*v:int) -> None:
            d.polygon(pt(*v),col,outline=19)
        def trim(col:int,size:int,*v:int) -> None:
            d.line(pt(*v),col,width=size,joint="curve")
        # A high, swept crest curves into the bronze brow.
        shape(85,24,-9,29,-16,37,-18,46,-16,43,-12,34,-12,29,-8)
        shape(105,30,-15,34,-23,41,-25,49,-21,55,-22,43,-15,39,-18)
        trim(127,2,36,-23,42,-23,43,-21)
        trim(62,2,29,-14,20,-10,24,-15,30,-16)
        trim(25,2,34,-20,37,-20)
        trim(139,1,35,-21,37,-21)
        shape(67,43,-23,50,-33,59,-36,76,-34,61,-33,52,-28,63,-30,50,-22)
        trim(116,1,45,-24,53,-32,66,-34)
        trim(103,2,38,-25,39,-31,45,-37,53,-40,63,-39)
        trim(87,2,44,-36,42,-42,36,-43,33,-40,37,-39)
        trim(78,1,33,-31,25,-27,13,-25,19,-29,29,-31,31,-36,29,-41)
        # The neck first recedes, then rolls forward into the breast.
        shape(87,42,-15,51,-18,64,-16,69,-9,68,-3,57,3,53,9,57,14,56,19,
              44,18,39,13,39,8,46,2,57,-3,59,-8,55,-13)
        trim(122,2,45,-16,58,-15,65,-11,64,-5,59,-2,49,5,46,10,49,14)
        trim(43,2,62,-11,61,-8,55,-3,43,4,41,9)
        trim(132,1,52,6,50,10,53,15)
        shape(62,50,11,66,1,76,4,93,12,88,17,95,21,82,22,72,18,65,22,49,18)
        trim(96,2,54,15,66,17,79,15,83,11)
        trim(129,2,61,8,65,6,71,9,68,12,65,10)
        trim(112,2,58,17,54,23,60,26,67,24)
        # Extended wing is built from separated, serrated primaries.
        shape(79,63,2,77,-11,94,-17,121,-19,144,-26,169,-42,167,-31,
              152,-22,172,-28,156,-15,139,-9,146,-8,123,2,94,9,75,6)
        shape(88,70,-8,78,-22,92,-26,108,-26,128,-31,145,-38,136,-27,119,-23,92,-20)
        trim(123,1,78,-18,91,-23,111,-25,126,-29)
        trim(125,2,72,1,82,-9,98,-14,122,-16,145,-24,163,-36)
        trim(32,2,103,-14,125,-12,146,-18,158,-22)
        trim(102,2,82,1,102,-9,130,-10,154,-19)
        trim(43,2,85,4,104,-5,130,-8)
        trim(133,1,102,-1,131,-7,112,-1,95,3)
        for j in range(3):
            tx=81+j*7
            trim(46,2,tx,-10,tx-3,-6,tx-2,-3,tx+3,-3)
            trim(134,1,tx,-10,tx-1,-6,tx+3,-5)
        # Long, forked tail tip rolls into a cloud beneath the central jewel.
        shape(71,64,21,80,19,107,21,119,15,116,20,124,18,117,24,93,29,
              74,25,59,32,51,31,54,27)
        trim(114,1,62,25,73,22,99,25,109,23)
        trim(77,2,88,30,107,32,121,30,139,21,143,13,137,12,134,15,137,17)
        trim(81,2,81,31,96,39,115,40,121,35,118,32)
        shape(87,65,28,61,37,50,42,31,45,18,43,12,40,12,33,18,29,
              27,26,24,32,28,36,39,36,50,33)
        trim(132,1,58,34,50,39,32,41,23,40,19,36)
        trim(51,2,16,36,22,32)
        trim(84,2,26,26,38,24,44,29,41,32,36,29)
        trim(87,2,52,39,68,44,76,42,73,38,68,39)
        trim(101,2,77,34,83,39,80,46,72,49,56,48,50,51,52,54,59,52)
        trim(79,2,50,47,35,52,19,50,13,46)
        # Cloud-stops beyond the wing and a small flame above the pearl.
        trim(78,2,127,10,155,4,176,-5,187,-4,192,0,186,6,179,4,183,1)
        trim(55,1,161,10,173,13,185,11,191,8)
        trim(96,2,26,-46,41,-50,54,-51,68,-46,70,-43,65,-42)
        trim(123,1,14,-12,6,-22,7,-27,4,-33)
        trim(98,1,8,13,12,18,23,20,30,17,29,14,25,14)
    d.polygon([(576,300),(581,314),(576,321),(571,314)],109,outline=34)
    raw=np.array(die,dtype=np.float32)
    halo=np.hypot(X-576.,(Y-y0)*1.89)
    shade=stepped(1.12-np.maximum(0,halo-116)/35)
    color=mix(surface,paint(.29+.14*LONG+.09*DUST,CERULEAN),shade*.44)
    warm=.047+.74*raw/151+.13*DUST+.12*BRUSH+.11*(LONG-.5)
    bronze=paint(warm,GOLD,39)
    return mix(color,bronze,(raw>0)*stepped(.46+.16*gloss+.16*LONG))

def palace_floor(archway: Image.Image) -> tuple[Image.Image, Image.Image]:
    base,gloss=marble()
    color=phoenixes(base,gloss)
    z=np.maximum(0,Y-188)
    taper=1+z/393
    u=np.abs(X-576)/taper
    v=z/taper
    # Border made of gilt cloud keys with a darker ultramarine enamel bed.
    core=stepped(10-np.abs(u-272))
    key=stepped(1.63-np.abs(np.abs(u-272)-13))
    edge=stepped(1.2-np.abs(np.abs(u-272)-18))
    inner=np.abs(u-272)+np.abs(v%17-8.5)
    motif=(np.abs(inner-6.8)<1.1)|(inner<2.2)
    bronze=paint(.41+.1*DUST+.15*LONG+.033*SPECK,GOLD)
    color=mix(color,paint(.18+.21*BRUSH,CERULEAN),core*.71)
    color=mix(color,bronze,stepped(key+edge+motif*core*.81)*(.43+.21*gloss))
    # Reflected columns stretch down the centre, softly broken by the joints.
    film=np.array(archway)
    y=(187-z*.70+3*BRUSH+2*SPECK).astype(int)
    x=np.clip(576+(X-576)/(1+z/640)+3.6*(LONG-.5)+2.7*(SPECK-.5),0,W-1).astype(int)
    reflected=film[np.clip(y,0,H-1),x]
    coverage=reflected[:,:,3]/255*stepped((219-z)/137)
    color=mix(color,reflected[:,:,:3],coverage*gloss*.23)
    rays=stepped((1.12+np.cos((X+.65*z)*.033)+.21*np.cos(X*.067))*.32)
    glitter=stepped((DUST+SPECK-1.71)*4)
    color=mix(color,(255,236,177),stepped((.14*gloss+.12*glitter)*rays*np.exp(-z/231)))
    color=mix(color,(246,217,122),stepped(glitter*.19*np.exp(-np.abs(X-575.)/182)))
    alpha=((Y>=188)&(np.abs(X-576)<426+z*.91)).astype(np.uint8)*255
    stage=Image.fromarray(np.dstack((color,alpha)))
    gloss=Image.fromarray((128+np.rint(gloss*10)*12*(alpha==255)).astype(np.uint8))
    return stage,gloss


def crane(dst: Image.Image, cx: int, y: int, side: int) -> None:
    """A gilt red-crowned crane censer. The beak supports a small bronze lamp."""
    d=ImageDraw.Draw(dst)
    def pts(*coords: int) -> list[tuple[int,int]]:
        return [(cx+side*x,y-v) for x,v in zip(coords[::2],coords[1::2])]
    def stroke(tone: int,size: int,*coords: int) -> None:
        d.line(pts(*coords),GOLD[tone],width=size,joint="curve")
    def shape(tone: int,*coords: int) -> None:
        d.polygon(pts(*coords),GOLD[tone],outline=GOLD[0])
    def circle(tone: int,x: int,v: int,r: int,b: int) -> None:
        u,w=pts(x,v)[0]
        d.ellipse((u-r,w-b,u+r,w+b),GOLD[tone],outline=GOLD[0])
    for offset in (-7,3):
        knee=-6+offset
        stroke(0,5,offset+4,40,knee,19,offset,3)
        stroke(3,3,offset+4,40,knee,19,offset,3)
        stroke(6,1,offset+5,40,knee+1,18,offset+1,3)
        circle(4,knee,19,3,3)
        stroke(0,3,offset,5,offset+3,2,offset+12,2)
        stroke(5,1,offset,5,offset+3,3,offset+11,3)
        stroke(0,2,offset,5,offset-5,2)
        stroke(6,1,offset-1,5,offset-4,2)
    # S-curve, tapering gradually towards a scarlet crown.
    shape(4,-26,55,-8,61,8,57,19,56,23,63,16,72,15,81,20,89,30,92,37,86,
          37,83,26,84,22,80,23,74,31,63,30,53,21,44,10,37,-5,36,-19,42)
    stroke(6,3,-11,55,3,53,15,52,23,54,27,61,19,74,19,82,26,88,31,88)
    stroke(7,1,19,74,19,82,26,88,31,88)
    stroke(2,3,-8,40,11,41,22,47,28,54,30,61)
    stroke(1,2,27,54,28,59,26,64)
    stroke(2,1,16,68,18,73,17,81)
    stroke(6,2,-6,45,10,43,21,48,26,57)
    shape(2,-1,53,-16,62,-28,60,-46,64,-36,55,-29,48,-41,39,-20,42,-6,36,8,42,15,51)
    # Raised coverts and seven sculpted primaries.
    shape(4,12,51,5,59,-11,63,-22,60,-32,61,-22,52,-37,43,-20,46,-13,43,0,44)
    stroke(6,2,10,55,3,59,-11,61,-20,58,-25,59)
    stroke(7,1,6,58,-10,62,-19,59)
    for k in range(5):
        stroke(1,2,-18+3*k,58,-24+4*k,54,-35+5*k,45+k//2)
        stroke(5,1,-17+3*k,58,-24+4*k,53,-34+5*k,44+k//2)
    for i in range(4):
        x=-12+5*i
        stroke(2,2,x,55,x+1,51,x+5,49,x+8,53)
        stroke(6,1,x+1,56,x+2,52,x+4,52)
        stroke(4,1,x+2,47,x+4,46,x+7,48)
    # Scooped head, fillet at the eye and two-tone blade of the beak.
    shape(4,28,87,34,87,60,79,35,83,30,83)
    stroke(6,1,35,86,51,81)
    stroke(1,1,34,85,54,80)
    d.polygon(pts(21,90,27,94,32,93,35,90),LACQUER[3],outline=GOLD[0])
    d.line(pts(24,91,29,93,31,92),LACQUER[-1])
    circle(0,31,87,2,2)
    stroke(7,1,31,88,31,88)
    stroke(0,1,52,80,52,66)
    chime(dst,cx+side*52,y-65,4)


def cornice(stage: Image.Image, light: Image.Image) -> None:
    d=ImageDraw.Draw(stage)
    m=ImageDraw.Draw(light)
    for side in (-1,1):
        def at(x: int,y: int) -> tuple[int,int]:
            return (576+side*x,y)
        # Slim rail with lotus finials, doubled for the front stone lip.
        balustrade(stage,at(111,188),at(421,188),10,17,LIMESTONE)
        balustrade(stage,at(421,188),at(623,403),5,22,LIMESTONE)
        for j in range(1,10,2):
            x,y=at(111+31*j,165)
            d.rectangle((x-2,y+2,x+2,y+4),GOLD[2])
            d.polygon([(x-4,y+3),(x-4,y-1),(x-2,y),(x,y-5),(x+2,y),(x+4,y-1),
                       (x+4,y+2),(x,y+4)],GOLD[4],outline=GOLD[1])
            d.line((x,y-3,x,y+2),GOLD[7])
            m.line((x,y-2,x,y+2),179)
        # Wind standards and huabiao stand on the far side of the rail.
        huabiao(stage,*at(344,192),125,11,side,open_top=True)
        shadow=blank()
        ImageDraw.Draw(shadow).polygon([at(334,190),at(360,190),at(552,242),
                                       at(572,251),at(531,251)],(7,20,41,81))
        limit=np.minimum(np.array(shadow)[:,:,3],np.array(stage)[:,:,3])
        shadow.putalpha(Image.fromarray(limit))
        stage.alpha_composite(shadow)
        for j,tone in enumerate((GOLD[0],GOLD[3],GOLD[6])):
            d.line([at(344,77-j),at(300,77-j)],tone,width=3-j)
        silk_standard(stage,*at(317,78),-side,11,80)
        x,y=at(314,119)
        d.line((x-4,y-3,x,y-8,x+4,y-3,x,y+5,x-4,y-3),GOLD[6])
        d.line((x-5,y+9,x-1,y+5,x+8,y+9,x+5,y+13),GOLD[4])
        # A pair of small lamps mark the edge of the processional steps.
        for u,h in ((129,182),(261,184)):
            x,y=at(u,h)
            d.rectangle((x-3,y-17,x+3,y+5),GOLD[3],outline=GOLD[0])
            d.rectangle((x-5,y-15,x+5,y-9),GOLD[7],outline=GOLD[1])
            d.rectangle((x-6,y-8,x+6,y-6),GOLD[3],outline=GOLD[1])
            d.line((x-6,y-8,x+6,y-8),GOLD[6])
            d.polygon([(x-7,y-15),(x-1,y-18),(x,y-21),(x+2,y-18),(x+6,y-15)],
                      GOLD[4],outline=GOLD[1])
            d.line((x-3,y-16,x,y-19,x+3,y-16),GOLD[6])
            m.rectangle((x-4,y-14,x+4,y-10),255)
        cx,cy=at(488,269)
        # Stone brackets tie the projecting crane plinth to the sloping rail.
        for q,tone in ((26,0),(22,2),(17,1),(14,3),(10,2)):
            d.line((cx+side*21,cy+2,cx-side*18,cy+35),LIMESTONE[tone],width=q)
        d.line((cx+side*27,cy+1,cx-side*10,cy+31),LIMESTONE[4],width=2)
        d.line((cx+side*26,cy+5,cx-side*19,cy+44),LIMESTONE[0],width=2)
        for j,(tone,w) in enumerate(((0,53),(2,52),(3,51),(0,43),(1,44),(2,45),
                                     (0,47),(2,48),(4,51),(5,50),(2,48))):
            d.line((cx-w,cy-j,cx+w,cy-j),LIMESTONE[tone])
        d.rectangle((cx-41,cy-24,cx+41,cy-11),LIMESTONE[2],outline=LIMESTONE[0])
        for x in range(cx-35,cx+41,10):
            d.line((x-4,cy-20,x-4,cy-15,x+4,cy-15,x+4,cy-21,x,cy-21,x,cy-18),LIMESTONE[0])
            d.line((x-3,cy-19,x-3,cy-16,x+2,cy-16,x+2,cy-20),LIMESTONE[4])
        d.rectangle((cx-47,cy-29,cx+47,cy-24),LIMESTONE[3],outline=LIMESTONE[0])
        d.line((cx-45,cy-28,cx+45,cy-28),LIMESTONE[6])
        crane(stage,cx,cy-28,-side)
        for dx,dy in ((345,74),(474,135),(456,173),(132,167)):
            glow(stage,*at(dx,dy),38,51,HELIOS[-2],.26)


def court() -> tuple[Image.Image,Image.Image,Image.Image]:
    stage,local=arch()
    floor,gloss=palace_floor(stage)
    stage.alpha_composite(floor)
    cornice(stage,local)
    # Scatter a few petals on the polished stone; the sprite pass carries
    # their falling counterparts across the sunbeams.
    d=ImageDraw.Draw(stage)
    rng=Random(3982)
    for _ in range(197):
        side=rng.choice((-1,1))
        x=576+side*round(551-rng.random()**2*354)
        y=rng.randint(242,525)
        if stage.getpixel((x,y))[3]<245:
            continue
        w=1+(y>384)
        d.line((x-w,y+2,x+w,y+2),JADE[1])
        d.line((x-w,y,x+w,y-1),rng.choice(PINK[1:4]),width=w)
        d.point((x-w,y-1),rng.choice(PINK[3:]))
    return stage,local,gloss


def foreground() -> Image.Image:
    """Pink upper bough and a chime. At the near edge a second branch rises."""
    twigs=blank()
    flowering_twigs(twigs,(-48,-4),(95,28),BARK,PINK,237,22)
    flowering_twigs(twigs,(2,-3),(40,62),BARK,PINK,749,11)
    flowering_twigs(twigs,(1228,-41),(1108,25),BARK,PINK,737,17)
    flowering_twigs(twigs,(1167,-19),(1120,57),BARK,PINK,209,12)
    chime(twigs,1084,58,16,True)
    flowering_twigs(twigs,(1214,-18),(1061,16),BARK,PINK,299,17)
    frame=blank()
    peach_limb(frame,-64,563,1,169,.08,61)
    peach_limb(frame,W+111,552,-1,159,.13,79)
    flowering_twigs(frame,(-22,488),(34,419),BARK,PINK,62,11)
    flowering_twigs(frame,(1188,602),(1054,570),BARK,PINK,931,17)
    flowering_twigs(frame,(-37,655),(64,585),BARK,PINK,801,19)
    flowering_twigs(frame,(1236,541),(1104,500),BARK,PINK,219,16)
    # The hanging bell stays on the sky. The bottom branches are foreground
    # silhouettes and remain deliberately darker than the distant blossoms.
    a=np.array(frame)
    a[:,:,:3]=np.rint(a[:,:,:3]*.76).astype(np.uint8)
    twigs.alpha_composite(Image.fromarray(a))
    return focus_edge(twigs,2)


def heaven_gate() -> Layers:
    far,flow,lights=sky()
    stage,local,gloss=court()
    bottom=394
    assert stage.crop((0,bottom-24,W,H)).getchannel("A").getextrema()==(255,255)
    ink=Image.new("RGBA",(W,661))
    ink.paste(Image.merge("RGBA",(flow,lights,local,gloss)).crop((0,0,W,536)),(0,0))
    ink.paste(bank(W,125,479,HELIOS,.72,.16),(0,536))
    return far.crop((0,0,W,bottom)),stage,foreground(),ink


def preview(far: Image.Image, stage: Image.Image, fg: Image.Image, ink: Image.Image) -> Image.Image:
    comp=blank()
    comp.paste(far,(0,0))
    fog=ink.crop((0,536,W,661))
    comp.alpha_composite(fog,(0,93))
    comp.alpha_composite(stage)
    comp.alpha_composite(fg)
    return comp
