"""望海潮 · The Dragon King's court.

The moon, natural bridge, lighthouse and rush of water break the horizon
at different depths. The bottom of the material atlas is an animation
sheet, never additional external art.
"""
from __future__ import annotations

import math
from random import Random

import numpy as np
from PIL import Image, ImageDraw

from build_courts import (
    BRUSH, DUST, H, LONG, PRESSURE, SPECK, W, X, Y, bank, blank, cliff,
    balustrade, flowering_twigs, focus_edge, lamp, mist, paving, range_peaks,
    ribbon, standard, tile, tiled_eave, waterfall, wind_lantern,
)
from build_landscapes import (
    bridge, colors, glow, mix, paint, pavilion, pine, stepped,
)
from pixel_lib import hex_rgb as rgb, lerp_rgb


MOON = colors("162342 354668 5a72a4 93acde cddbf6 fcfaff fbfdda")
GROTTO = colors("080e21 101d36 162a48 253e60 395374 59759c 83b3d0 b8d8ed")
MOUNTAIN = colors("112239 1b3556 254669 305982 5283b3 72abd1")
COPSE = colors("091427 102637 163e40 23645c 599e87 92d1b1")
MIST = colors("193455 365689 5b82b2 8fb3d6 b8cde7 d9ecf8")
CLOUD = colors("121f42 253a61 425c8d 7696c7 adc3e6 f4f2ff")
FALL = colors("193d5f 255786 367caa 45acd4 98dfed defaf5")
PAGODA = colors("081225 492c39 85402a 172a45 30527a c58645 ffcc76 fff7bf")
DISTANT = colors("182e50 3d3e56 695151 2a4266 42698e a68575 f1c073 ffdf92")
BRIDGE = colors("0b213a 163353 254362 53759a aed5f1")


def firmament() -> tuple[Image.Image, Image.Image]:
    """A full moon painted with cool volcanic plains, and the first cloud shelf."""
    r=Random(687)
    moon_x,moon_y,radius=691,65,65
    lane=np.s_[:283,:]
    x,y=X[lane],Y[lane]
    dist=np.hypot(x-moon_x,y-moon_y)
    base=.035+.87*(y/162)**1.26 + .08*(PRESSURE[lane]-.52)+.066*(LONG[lane]-.5)
    base+=np.random.default_rng(35).uniform(-.009,.009,size=x.shape)
    sky=paint(base,colors("080e27 131e45 1e3264 334c87 527eb2 82abba 9acfd6"),62)
    light=np.exp(-np.maximum(0,dist-radius)/78)**1.24
    sky=mix(sky,rgb("778fe2"),stepped(light,48)*.6)
    sky=mix(sky,rgb("fafafa"),stepped(np.exp(-np.abs(dist-radius)/16),32)*.27)
    relief=.6*tile(29,15,8,W,283)+.28*tile(5,5,4,W,283)+.12*SPECK[lane]
    crater=stepped((relief-.51)*9,5)*(.33+.62*BRUSH[lane])
    silver=.88-.28*crater-.08*DUST[lane]-.125*(dist/radius)**3+.04*np.cos(y*.18)
    disk=paint(silver,MOON,17)
    sky[dist<radius]=disk[dist<radius]
    sky[(dist>=radius-1)&(dist<=radius)]=rgb("f9fafc")
    far=Image.new("RGBA",(W,H),rgb("10283b"))
    far.paste(Image.fromarray(sky),(0,0))
    d=ImageDraw.Draw(far)
    lights=Image.new("L",(W,H))
    m=ImageDraw.Draw(lights)
    for _ in range(598):
        px=r.randrange(W)
        py=round((r.random()**1.56)*139)
        if math.hypot(px-moon_x,py-moon_y)<radius+2:
            continue
        a=r.random()
        d.point((px,py),lerp_rgb(rgb("233e6b"),rgb("d7eafa"),a*.84))
        if a>.9:
            m.point((px,py),103)
        if a>.972:
            d.line((px-1,py,px+1,py),rgb("7296ce"))
            d.line((px,py-2,px,py+1),rgb("769bd1"))
            d.point((px,py),MOON[-1])
            glow(far,px,py,6,6,rgb("6689b5"),.61)
    shelf=bank(W,92,359,CLOUD,.94)
    far.alpha_composite(shelf,(0,64))
    mist(far,127,24,.55,rgb("8cadd2"))
    range_peaks(far,151,346,colors("365883 446e97 517fa2 84aed1"),71,64,557)
    mist(far,141,40,.71,rgb("8babcd"))
    return far,lights


def grotto(far: Image.Image, flow: Image.Image) -> None:
    """Sea arch with an eroded underside. Negative space opens onto distant water."""
    cliff(far,[(63,88),(198,73),(210,34),(241,25),(259,34),(271,73),
               (301,65),(317,75),(339,114),(359,128)],188,12,MOUNTAIN,lean=.12)
    cliff(far,[(502,147),(512,96),(533,98),(552,124),(567,156)],184,
          897,MOUNTAIN,lean=.09)
    mist(far,141,48,.52,rgb("447aab"))
    # Keep the moonlit sea visible through the arch.
    cave=blank()
    profile=[(273,124),(313,92),(338,102),(350,62),(365,62),(378,53),
             (396,44),(407,33),(422,33),(445,29),(456,34),(461,15),
             (477,15),(483,41),(487,55),(499,46),(501,86),(517,112),(521,151)]
    cliff(cave,profile,175,934,GROTTO,side=-1,moss=COPSE,lean=-.085)
    rng=Random(841)
    d=ImageDraw.Draw(cave)
    arch=[]
    for x in range(389,473):
        z=(x-431)/42
        y=147-62*math.sqrt(max(0.,1-z*z))
        y+=2*math.cos(x*.67)+3*math.cos(x*.24)+rng.randrange(-2,2)
        arch.append((x,round(y)))
    d.polygon(arch+[(473,185),(389,185)],(0,0,0,0))
    for x,y in arch:
        penumbra=round(22*(1-((x-432)/42)**2))
        if x<393 or x>468:
            continue
        d.line((x,y,x,y-penumbra//2),GROTTO[0])
        d.line((x,y-penumbra//2,x,y-penumbra),rng.choice(GROTTO[1:3]))
        if x%3==1:
            d.line((x,y-1,x,y+2),GROTTO[2])
            d.point((x,y+2),GROTTO[4])
        if x%7==2:
            d.line((x,y-penumbra,x+4,y-penumbra-4),GROTTO[3])
    for x,y,h in ((359,64,10),(379,51,15),(400,40,13),(455,31,14),
                  (478,22,9),(505,81,12)):
        pine(cave,x,y,h,COPSE[:4],x,.08)
    far.alpha_composite(cave)
    mist(far,131,34,.44,rgb("3b79ab"))
    cliff(far,[(73,91),(143,44),(187,73),(197,52),(234,63),(246,43),
               (268,42),(284,62),(310,65),(320,76),(327,73),(353,88),
               (371,101),(375,143),(412,151)],191,
          337,GROTTO,moss=COPSE,lean=.073)
    for x,y,h in ((162,61,23),(227,61,15),(247,46,12),(260,43,10),
                  (290,65,11),(335,86,7),(354,96,11)):
        pine(far,x,y,h,COPSE[:4],x,.26)
    for x,y,h,w in ((305,66,149,3),(315,72,151,8),(327,76,148,2),
                    (349,87,153,3),(258,52,157,2)):
        waterfall(far,flow,x,y,h,w,FALL,x,4)
    mist(far,143,27,.60,rgb("578bb7"))
    cliff(far,[(0,118),(60,86),(112,103),(162,115),(197,137),
               (217,114),(222,136),(239,148),(265,147),(279,127),
               (315,139),(340,163),(380,154),(410,177)],213,468,GROTTO,
          moss=COPSE,lean=-.08)
    mist(far,169,33,.48,rgb("6297c0"))


def lantern_city(far: Image.Image, flow: Image.Image, lights: Image.Image) -> None:
    """A ridge of courtyards leads up to the three eaves of the beacon."""
    cliff(far,[(676,159),(702,142),(714,106),(733,195),(776,99),(790,128),
               (873,119),(888,84),(904,111),(979,97),(1021,62),(1039,98),
               (1072,100),(1096,87),(1127,64),(1151,22)],199,387,
          MOUNTAIN,side=-1,lean=.11)
    for x,y,r,tiers in ((707,141,14,1),(734,140,17,2),(752,128,11,2),
                        (793,114,18,2),(881,114,16,2),(960,115,19,1),
                        (1001,108,17,1),(1064,117,17,2),(1103,112,25,1)):
        pavilion(far,x,y,r,tiers,DISTANT,x,lights)
    mist(far,141,51,.38,rgb("476995"))
    bridge(far,701,844,135,7,BRIDGE)
    bridge(far,895,1082,118,6,BRIDGE)
    cliff(far,[(663,174),(695,151),(711,151),(727,142),(748,143),
               (767,132),(784,137),(810,114),(857,118),(869,142),
               (898,128),(920,121),(966,136),(977,131),(1011,135),
               (1049,123),(1075,139),(1104,124),(1151,121)],
          194,558,GROTTO,side=-1,moss=COPSE,lean=-.10)
    bridge(far,750,802,130,3,BRIDGE)
    bridge(far,864,915,122,3,BRIDGE)
    for x,y,r,tiers in ((727,145,11,1),(744,141,17,1),(761,134,11,2),
                        (784,128,20,2),(803,119,14,1),(866,122,16,2),
                        (887,127,14,1),(914,120,28,2),(953,128,22,1),
                        (985,123,16,2),(1022,120,26,1),(1061,129,19,2),
                        (838,115,37,3)):
        pavilion(far,x,y,r,tiers,PAGODA,x+521,lights)
        glow(far,x,y-r//4,r+5,r,rgb("e38b40"),.34 if r>22 else .29)
    d=ImageDraw.Draw(far)
    m=ImageDraw.Draw(lights)
    # A luminous pearl is the only high white note besides the moon.
    d.ellipse((833,34,843,44),rgb("edc887"),outline=rgb("6488c6"))
    d.ellipse((835,35,841,42),rgb("fff8da"))
    d.line((838,22,838,52),rgb("fff6de"))
    d.line((830,38,846,38),rgb("fff2b2"))
    m.ellipse((834,34,842,42),246)
    glow(far,838,38,34,35,rgb("f2cc83"),.46)
    glow(far,839,98,73,48,rgb("e9a546"),.27)
    for x,y,h,w in ((793,134,159,3),(801,129,158,5),(854,120,166,4),(965,139,164,4)):
        waterfall(far,flow,x,y,h,w,FALL,x,-3)
    mist(far,156,32,.60,rgb("5886b4"))
    # One nearer terrace cuts into the mist in front of the larger palaces.
    cliff(far,[(847,165),(872,144),(889,143),(909,138),(922,146),
               (933,167)],196,36,MOUNTAIN,side=-1)
    pavilion(far,890,143,24,1,PAGODA,819,lights)
    glow(far,891,137,29,19,rgb("d18143"),.42)
    mist(far,170,26,.58,rgb("719ec2"))


def far_layers() -> tuple[Image.Image, Image.Image, Image.Image]:
    far,lights=firmament()
    flow=Image.new("L",(W,H))
    grotto(far,flow)
    lantern_city(far,flow,lights)
    return far,flow,lights



DRAGON = colors("0e1740 192655 233769 344e84 4f71a2 81a1d0 b9d7f7 e4f3fd")


def moon_dragon() -> Image.Image:
    """A horned river dragon drawn on a spline. Body, whiskers and mane
    share a contour so subpixel camera movement cannot split the details.
    """
    p=DRAGON
    im=Image.new("RGBA",(352,138))
    d=ImageDraw.Draw(im)
    r=Random(518)
    # Each knot controls the centre and half-girth, from tail to nape.
    knots=np.array([
        (3,69,.5),(25,83,2),(36,100,3.5),(44,134,6),(79,113,9),
        (102,86,11),(138,72,13),(165,77,14),(204,98,15),
        (228,104,14),(240,92,13),(216,78,13),(209,61,12),
        (220,44,11),(246,37,10),(264,41,9),(277,48,9),
    ],float)
    points=[knots[0]]
    for i in range(len(knots)-1):
        a,b,c,e=knots[np.clip([i-1,i,i+1,i+2],0,len(knots)-1)]
        for t in np.arange(.015,1.001,.015):
            at=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*(b-c)+e-a)*t**3)
            if np.linalg.norm(at[:2]-points[-1][:2])>.7:
                points.append(at)
    ring=np.array(points)
    direction=np.gradient(ring[:,:2],axis=0)
    norm=np.column_stack((-direction[:,1],direction[:,0]))
    norm/=np.maximum(.00001,np.linalg.norm(norm,axis=1))[:,None]

    def offset(i: int, side: float, shift: float = 0.) -> tuple[int,int]:
        return tuple(np.rint(ring[i,:2]+norm[i]*side*ring[i,2]+direction[i]*shift).astype(int))
    # Sweep overlapping sections in path order to give the neck its weight.
    for i in range(1,len(ring)):
        d.line((offset(i,-1),offset(i,1)),p[1],width=3)
    for i in range(1,len(ring)):
        u=i/len(ring)
        # Goldfish-like back spines point away from the direction of travel.
        if i%6==0 and u>.08:
            length=r.uniform(.20,.66)
            d.polygon([offset(i,-.89,-4),offset(i,-1-length,-7),offset(i,-.95,2)],p[2])
            d.line((offset(i,-1-length,-7),offset(i,-.94,1)),p[4])
        for j,k,tone in ((-1,-.66,2),(-.66,-.31,3),(-.31,.32,2),
                         (.32,.57,3),(.57,.95,4),(.95,1,2)):
            d.line((offset(i,j),offset(i,k)),p[tone],width=2)
        if i%5==0 and u>.07:
            d.line((offset(i,.53,1),offset(i,.91,-1)),p[2])
            d.line((offset(i,.52,2),offset(i,.94)),p[5])
            for a in (-.76,-.37,.04):
                j=2 if a==-.37 else 0
                d.line((offset(i,a,j),offset(i,a+.14,j-1),
                        offset(i,a+.32,j)),p[4 if r.random()<.73 else 3])
        if i%3==0:
            d.point(offset(i,-.88),p[5])
    # Foreclaw emerges from the underside of the lower loop.
    d.polygon([(212,80),(207,95),(220,100),(216,112),(223,117),
               (225,111),(236,110),(231,103),(229,96)],p[2])
    d.line((210,85,214,93,224,99,223,107),p[4],width=2)
    for k in range(3):
        x,y=216+6*k,108+k
        d.line((x,y,x+4,y+5,x+1,y+9),p[2],width=3)
        d.line((x+3,y+3,x+4,y+5,x+1,y+10),p[5])

    # Wind streamers behind the head, with long tapered highlights.
    for j,trail in enumerate((
            (268,42,250,30,229,27,217,19,233,33,255,39),
            (259,41,242,32,226,36,203,32,193,36,212,37,222,43,243,42),
            (265,47,246,44,230,51,217,51,209,56,229,55,250,49),
            (270,51,254,48,238,57,224,60,236,61,259,53),
            (267,54,248,61,237,71,249,65,259,65,274,58),
            (271,55,266,65,249,73,262,70,276,62))):
        tone=p[1+j%2]
        d.polygon(trail,tone)
        d.line(trail[:8],p[4])
        d.line(trail[2:6],p[5])
    # Swept antlers split into uneven tines.
    for x,y,flip in ((263,39,-1),(281,44,1)):
        base=(x-15,y-21)
        bx,by=base
        d.line((x,y,x-5,y-10,bx,by),p[1],width=4)
        d.line((bx,by,bx-10,by-3,bx-19,by-11),p[1],width=3)
        d.line((bx-10,by-3,bx-16,by-4,bx-25,by-8),p[1])
        d.line((bx,by,bx-5,by-13),p[1],width=2)
        d.line((x-4,y-11,x-4+flip*3,y-22),p[1],width=2)
        d.line((x-3,y-10,bx+1,by,bx-4,by-14),p[4])
        d.line((x,y,x-6,y-9,bx,by+1,bx-13,by-3),p[3])
        d.point((bx-18,by-11),p[6])
    # Open muzzle, ridged brow, tongue, three pairs of fangs.
    d.polygon([(251,38),(262,33),(273,37),(278,34),(280,39),(288,39),
               (293,44),(299,43),(304,39),(309,42),(311,47),(309,50),
               (288,50),(286,54),(299,58),(304,57),(307,60),(301,64),
               (289,64),(282,60),(272,61),(259,54),(254,47)],p[0])
    d.polygon([(258,40),(271,38),(282,45),(296,46),(303,42),
               (308,43),(309,47),(294,48),(285,47),(280,51),(270,48)],p[2])
    d.polygon([(262,47),(272,48),(280,55),(292,61),(301,60),
               (295,63),(285,60),(270,57)],p[3])
    d.line((264,37,277,39,285,42),p[5])
    d.line((267,42,274,43,281,45),p[0],width=3)
    d.line((272,45,279,46,287,42),p[4])
    d.line((271,42,278,44),rgb("fc7d25"),width=2)
    d.line((273,43,276,43),rgb("fffbe7"))
    d.point((274,42),rgb("fffedd"))
    d.line((289,44,300,45,304,42),p[5])
    d.line((301,45,304,44,304,46),p[0])
    d.point((308,42),p[5])
    for x in (290,294,299,305):
        d.polygon([(x,49),(x+1,52+(x%3)),(x+2,49)],p[1])
    for x in (289,294,299):
        d.line((x,58,x+1,55+(x%4)),p[1])
    d.line((291,55,298,54,304,55,310,54),p[3])
    d.line((282,56,290,59,301,61),p[4])
    d.polygon([(272,58),(276,64),(272,71),(284,62),(286,67),
               (285,73),(293,63),(288,60)],p[2])
    # Two curling barbels and a fine beard cut out against the moon.
    for points in ((298,48,311,52,321,50,326,45,326,38,322,34,315,34,
                    312,37,313,40,317,41),
                   (293,49,307,57,318,57,323,62,323,68,320,71,316,70),
                   (276,60,269,67,257,70,250,77,247,76)):
        d.line(points,p[2])
    d.line((267,58,257,64,247,63,239,70),p[4])
    d.line((298,47,309,50,316,50),p[2])
    d.line((318,50,322,47),p[4])
    # Aerial perspective: tail and lower coils pass through the same cloud.
    a=np.array(im)
    y,x=np.mgrid[:im.height,:im.width]
    fog=stepped(.65*(y-53)/73 + .16*BRUSH[:im.height,:im.width]-.05)
    a[:,:,:3]=mix(a[:,:,:3],rgb("739acc"),fog)
    a[:,:,3]=np.uint8(a[:,:,3]*stepped((132-y)/32))
    return Image.fromarray(a)



SURF = colors("061c39 09294c 0e3f68 115882 227b9c 479ebb 8bc3db d1ebf8 f4ffff")


def swell(far: Image.Image, flow: Image.Image) -> None:
    """A vortex beyond the rear balustrade. The mask below 120 belongs to
    falling water. Values above it describe the velocity of the sea surface.
    """
    y0,y1=114,282
    lane=np.s_[y0:y1]
    x,y=X[lane],Y[lane]
    fine,brush,speck=DUST[lane],BRUSH[lane],SPECK[lane]
    grain=tile(411,15,2.5,W,y1-y0)
    ripple=.33*tile(539,9,1.2,W,y1-y0)+.25*grain+.24*speck+.18*fine
    q=(x-580)/148
    p=(y-175)/35
    r=np.hypot(q,p)
    a=np.arctan2(p,q)
    roll=r+.041*brush+.087*(speck-.5)+.07*(ripple-.5)
    potential=roll*9.6+2*a+.46*np.cos(roll*14)+.31*np.sin(q*9)
    wave=np.sin(potential)
    surge=stepped((1.7-r)*1.24)*stepped((y-133)/16)
    energy=stepped((y-133)/60)
    shoulder=stepped(.42+.63*wave)
    rim=stepped((wave-.67)*3.2)
    white=stepped((wave-.64+(ripple-.62)*1.5+(brush-.59)*.64)*4.1)
    furrow=.13*np.cos(.05*x+.82*y+grain*5) + .14*np.sin(.17*x+.12*y+grain*6)
    agitation=(ripple-.55)*1.62+(grain-.49)*.31
    light=.42+.05*np.cos(.31*y)+furrow*.41+.18*agitation-.10*energy
    core=.19+.24*shoulder+.09*rim+.36*white+.29*agitation
    core+=.041*np.cos(potential*6+a)+.06*np.cos(roll*65-a*3)
    light=core*surge+light*(1-surge)
    light+=stepped((.32-r)*3.12)*.23
    light+=stepped((agitation-.23)*2.1)*(1-surge)*.42
    light+=.14*np.exp(-((x-690)/89)**2)
    # Shoreline silhouette: the sea comes furthest forward at the sides.
    shore=137 + 28*stepped((np.abs(x-551)-92)/205)
    shore+=4*(speck-.5)+9*(LONG[lane]-.5)
    coverage=stepped((y-shore+2)/8)
    sea=paint(light,SURF,25)
    sea=mix(sea,rgb("99bfdd"),stepped((158-y)/26)*.68)
    old=np.asarray(far)[lane][:,:,:3]
    far.paste(Image.fromarray(mix(old,sea,coverage)),(0,y0))
    m=np.array(flow)
    m[lane]=np.uint8((m[lane]/255*115)*(1-coverage)+
                     coverage*(135+np.clip(.3*energy+surge*.84,0,1)*120))
    m[:y0]=np.uint8(m[:y0]/255*115)
    flow.paste(Image.fromarray(m))
    # Hairline combs on the leeward side of each curling crest.
    d=ImageDraw.Draw(far)
    rng=Random(339)
    for _ in range(549):
        theta=rng.uniform(-math.pi,math.pi)
        base=rng.choice((.53,1.16,1.79))
        r0=base-theta*.198+rng.uniform(-.10,.17)
        if not .05<r0<.82:
            continue
        py=175+35*r0*math.sin(theta)
        if py<140:
            continue
        k=rng.uniform(.018,.25)
        path=[]
        shade=rng.choice((3,4,5,5,6,6,7))
        for j in range(5):
            q=theta-k*j/5
            rr=r0+.198*k*j/5
            x1=580+148*rr*math.cos(q)
            hy=175+35*rr*math.sin(q)+rng.uniform(-.82,.82)
            path.append((round(x1),round(hy)))
        d.line(path,SURF[shade])
        if rng.random()<.54:
            d.point(path[0],SURF[-1])
    mist(far,137,13,.31,rgb("99b9d8"))

    def crest(control: tuple[tuple[int,int], ...], depth: int, side: int) -> None:
        p0,p1,p2,p3=np.asarray(control,float)

        def path(t: float) -> np.ndarray:
            return (1-t)**3*p0+3*t*(1-t)**2*p1+3*t*t*(1-t)*p2+t**3*p3
        foam=[]
        for t in np.linspace(.02,.99,275):
            width=math.sin(t*math.pi)**.59
            x,y=path(t)
            y+=.84*math.sin(t*52)+.46*math.cos(t*97)
            high=depth*width
            tone=rng.random()
            tracks=[]
            for j in range(10):
                h=j/9
                xx=x+side*high*(.61*math.sin(3.4*h)-h*.26)
                yy=y+high*h
                tracks.append((round(xx),round(yy)))
            if t<.93:
                d.line(tracks,SURF[2 if tone<.83 else 3],width=2)
                if tone<.71:
                    d.line(tracks[:rng.randrange(4,10)],SURF[3 if tone<.53 else 4])
                if tone<.13:
                    d.line(tracks[1:8],SURF[5])
                d.line(tracks[:rng.randrange(1,5)],SURF[rng.choice((4,4,4,5,6))])
            foam.append((round(x),round(y),width))
        for x,y,width in foam:
            if rng.random()<.09:
                continue
            x+=rng.randint(-1,1)
            y+=rng.randint(-1,1)
            d.line((x,y,x+rng.randrange(-1,2),y+1),SURF[rng.choice((5,6,6,7,7,8))])
            if rng.random()<width*.38:
                d.point((x+rng.randint(-2,2),y-rng.randint(2,6)),SURF[rng.choice((5,6,7,8))])
            if rng.random()<width*.66:
                d.line((x,y,x+side*2,y+1,x+side*3,y+3),SURF[rng.choice((6,7,8))])
    crest(((365,182),(429,167),(454,135),(492,168)),17,1)
    crest(((743,185),(691,150),(635,135),(609,162)),15,-1)
    crest(((438,169),(487,155),(503,129),(560,162)),26,-1)
    crest(((474,179),(515,147),(529,131),(588,145)),29,-1)
    crest(((712,182),(672,151),(604,130),(577,169)),25,-1)
    crest(((610,163),(589,157),(567,157),(571,186)),17,1)
    crest(((709,181),(652,144),(619,167),(591,193)),27,1)
    crest(((467,190),(480,171),(499,169),(575,187)),16,-1)


def cloud_veil() -> Image.Image:
    shelf=bank(512,93,76,MIST,.76,.46)
    a=np.array(shelf)
    dist=np.abs(np.arange(512)-207)
    taper=stepped((161-dist)/53)
    a[:,:,3]=np.uint8(a[:,:,3]*taper)
    return Image.fromarray(a)



PAVEMENT = colors("070e23 10192e 1b2944 293953 395279 5373a1 7398c4 9dc0de")
QUAY = colors("070f24 141e35 1d2b42 2e4463 516988 7b95b4 b7d0e7")
WAVE = colors("162339 1b5069 997d50 d4c890")
GILT = colors("151b31 5e533e 9f8351 d4bd81 fde2a4")
CHINA = colors("15213b 26415e 476a8a 98aeb6 cde9f2")


def windrose() -> Image.Image:
    """The compass and current are embedded in the floor, in perspective."""
    stage=blank()
    d=ImageDraw.Draw(stage)
    x,y=576,343
    def lathe(r: float,t: float) -> tuple[int,int]:
        return round(x+math.cos(t)*r), round(y+math.sin(t)*r*.47)
    for sign in (-1,1):
        for off,tone in ((-3,GILT[1]),(-2,GILT[4]),(1,GILT[0]),(3,WAVE[1]),
                         (6,GILT[3]),(8,GILT[0])):
            d.line((x+sign*390+sign*off,193,x+sign*539+sign*off,480),tone)
        for yy,outer,w in ((213,387,2),(269,412,3),(472,510,3)):
            local=x+sign*outer
            d.line((local,yy,x+sign*57,yy,x+sign*57,yy+4,
                   x+sign*21,yy+4,x+sign*21,yy-2,x,yy-2),GILT[2],width=w)
            d.line((local,yy-1,x+sign*57,yy-1),GILT[4])
            d.line((local,yy+2,x+sign*57,yy+2),GILT[0])
        for yy,offset in ((343,106),(343,455)):
            at=lambda i:x+sign*(i+offset)
            d.line((at(0),yy-14,at(18),yy-14,at(18),yy-9,at(35),yy-9,
                    at(35),yy-4,at(62),yy-4),GILT[3],width=2)
            d.line((at(0),yy+14,at(18),yy+14,at(18),yy+9,at(35),yy+9,
                    at(35),yy+4,at(62),yy+4),GILT[2],width=2)
            d.line((at(0),yy,at(65),yy),GILT[0],width=3)
            d.line((at(0),yy-1,at(65),yy-1),GILT[4])
        path=[(x+sign*k,v) for k,v in ((454,345),(476,332),(494,342),
                (467,353),(482,372),(519,373),(552,354),(524,329),(500,331))]
        ribbon(stage,path,[1,3,4,5,7,7,6,3,0],WAVE)
    # A single winding silver river joins the north gate and the hand.
    ribbon(stage,[(581,305),(606,286),(570,272),(538,261),(544,253),(561,255),
                  (551,259),(599,258),(565,236),(578,221)],
           [4,7,5,4,2,2,1,4,3,1],WAVE)
    ribbon(stage,[(578,301),(590,288),(564,276),(545,268)],
           [1,2,1,0],CHINA)
    ribbon(stage,[(553,467),(588,448),(638,433),(626,411),(596,409),
                  (580,418),(600,425),(623,416),(673,422),(695,444),(677,453),
                  (658,450),(663,444)],
           [1,9,12,6,5,4,5,5,7,4,3,1,0],WAVE)
    ribbon(stage,[(586,383),(569,399),(527,396),(507,382),(469,383),
                  (451,398),(468,413),(496,409),(500,400),(480,400),
                  (483,408),(460,420),(423,417),(413,405),(431,407)],
           [5,8,4,4,6,7,5,3,2,2,1,4,7,3,1],WAVE)
    ribbon(stage,[(529,468),(563,446),(607,438),(625,429)],
           [1,6,4,0],CHINA)
    ribbon(stage,[(628,409),(598,396),(574,401),(559,418),(574,425),
                  (594,421),(609,412)],
           [0,4,6,7,6,2,0],WAVE)
    for r,tone,w in ((121,GILT[0],2),(119,GILT[3],1),(116,GILT[1],2),(113,GILT[3],1),
                     (97,GILT[2],2),(93,GILT[4],1),(86,GILT[1],1),(64,GILT[1],1)):
        d.ellipse((x-r,y-round(r*.47),x+r,y+round(r*.47)),outline=tone,width=w)
    for i in range(64):
        theta=i*math.pi/32
        d.line((lathe(111,theta),lathe(100 if i%2==0 else 106,theta)),
               GILT[3 if i%2 else 4])
        if i%8==0:
            d.polygon([lathe(122,theta),lathe(105,theta+.08),lathe(92,theta),
                       lathe(105,theta-.08)],WAVE[1],outline=GILT[4])
            d.line((lathe(114,theta),lathe(98,theta)),GILT[2])
    for i in range(16):
        theta=i*math.pi/8
        radius=90 if i%4==0 else 70 if i%2==0 else 49
        if i%2:
            d.line((lathe(21,theta),lathe(radius,theta)),CHINA[3],width=2)
            d.line((lathe(55,theta),lathe(67,theta)),GILT[3])
            continue
        tip=lathe(radius,theta)
        d.polygon([tip,lathe(10,theta),lathe(27,theta+.47)],GILT[2],outline=GILT[3])
        d.polygon([tip,lathe(10,theta),lathe(27,theta-.47)],GILT[4],outline=GILT[2])
        d.line((tip,lathe(10,theta)),GILT[1],width=2)
    d.ellipse((x-17,y-8,x+17,y+8),CHINA[1],outline=GILT[3],width=2)
    d.ellipse((x-9,y-4,x+9,y+4),WAVE[1],outline=CHINA[4])
    d.line((x-4,y-2,x+5,y-2),CHINA[4])
    for yy,scale in ((224,1),(469,2)):
        b=scale*13
        d.rectangle((x-b,yy-b//2,x+b,yy+b//2),WAVE[1],outline=GILT[4],width=2)
        d.line((x-b+4,yy,x-b//3,yy,x-b//3,yy+b//3,x+b//3,yy+b//3,
                x+b//3,yy-b//4,x,yy-b//4,x,yy+1),GILT[3],width=scale)
    return stage


def terrace() -> tuple[Image.Image,Image.Image]:
    stone,glaze=paving(PAVEMENT,193)
    inlay=np.asarray(windrose())
    weight=inlay[:,:,3]/255*(.40+.41*glaze)
    stone=mix(stone,inlay[:,:,:3],weight)
    x,y=X-W*.5,Y-187
    rnd=tile(831,3,1.4)*.51+tile(393,5,3)*.28+DUST*.21
    # Reflections are vertically stretched, shear with the view ray and break
    # at wet joints. Distinct warm columns pick up the two tiers of lamps.
    wet=stepped((rnd-.44)*3.3)
    glint=stepped((rnd-.56)*6.2)
    lum=.36+.28*wet+.74*glint
    moon=np.exp(-((x-95+y*.13)/57)**2)*np.exp(-(y/227)**2)
    moon+=.45*np.exp(-((x-76)/195)**2-(y/263)**2)
    stone=mix(stone,rgb("a6c6fb"),stepped(moon*.25*lum*glaze))
    stone=mix(stone,rgb("8ce7ff"),stepped(
        np.exp(-(x/114)**2-(y/69)**2)*lum*glaze*.45))
    for side in (-1,1):
        a=np.exp(-((x*side-(387+y*.15+9*(BRUSH-.5)))/(9+y*.04))**2)
        b=np.exp(-((x*side-(418+y*.19+12*(SPECK-.5)))/(13+y*.066))**2)
        b*=stepped((y-36)/34)
        intensity=(a+b)*np.exp(-(y/189)**2)
        edge=np.exp(-((x*side-(402+y*.23))/61)**2-(y/170)**2)
        stone=mix(stone,rgb("d8994e"),stepped((edge+intensity)*.34*glaze))
        stone=mix(stone,rgb("fff1b6"),stepped((wet*.21+glint)*glaze*(a+b)*.86*np.exp(-(y/259)**2)))
    # Dappled moonlight on the wet court. Keep a low-value plane beneath
    # the cards so the high-value impacts have space to breathe.
    shadow=.24*stepped((y-224)/100)+.34*stepped((np.abs(x)-471)/98)
    shadow+=.16*stepped((-x-y*.24-215)/154)*(.44+PRESSURE)
    stone=mix(stone,rgb("070f23"),stepped(shadow))
    # Raised stone lip splays toward the lens.
    edge=390+.58*y
    alpha=((Y>=187)&(np.abs(x)<edge)).astype(np.uint8)*255
    stone[alpha==0,:]=0
    stage=Image.fromarray(np.dstack((stone,alpha)))
    reflectivity=np.uint8(128+np.round(glaze*7)*18)
    # Keep nonzero mask alpha so RGB survives browser PNG decoding.
    reflectivity[(alpha==0)|(Y>532)]=255
    return stage,Image.fromarray(reflectivity)



ORICHALCUM = colors("100f20 2f1b1e 5b2e1b 87471c b2712c d99836 efbd5d fddd88 fff9c9")


def dragon_post() -> Image.Image:
    """The two guardians are cast in warm bronze and stand in cold water."""
    im=Image.new("RGBA",(94,114))
    d=ImageDraw.Draw(im)
    a=ORICHALCUM
    # An S-shaped tail coiled around a wave, and the deep silhouette behind
    # the polished breast. Individual ribs change direction over the curve.
    d.polygon([(21,99),(12,97),(6,90),(6,77),(11,68),(23,63),(38,66),
               (29,46),(32,27),(43,17),(57,14),(66,23),(57,35),(53,41),
               (62,49),(69,62),(68,76),(59,89),(48,94),(35,97)],a[1],outline=a[0])
    d.line((22,95,11,92,8,85,9,76,15,69,26,67,34,71,38,81,35,87,30,90,
            21,88,18,83,21,78,26,78,28,81),a[4],width=6)
    d.line((24,95,12,92,9,85,10,76,17,69,25,69,33,72,36,79,33,85,
            26,87,21,84,21,81,25,79),a[7],width=2)
    d.line((22,88,32,89,38,83,37,75,32,68,24,66),a[3],width=2)
    d.line((7,76,11,70,19,66,27,66,35,70,40,77),a[6])
    d.line((12,75,16,71,22,70),a[8])
    d.line((22,82,25,80,28,82),a[8])
    d.polygon([(31,91),(40,83),(43,73),(41,61),(35,51),(32,40),(37,30),
               (47,24),(55,27),(50,38),(53,47),(62,53),(68,64),(66,74),
               (57,86),(47,92)],a[4],outline=a[1])
    d.polygon([(36,90),(46,77),(45,62),(39,49),(38,39),(42,33),(47,30),
               (48,42),(55,53),(63,63),(60,76),(50,85)],a[3])
    d.polygon([(38,89),(46,79),(50,64),(43,50),(42,39),(50,32),(51,45),
               (57,50),(67,61),(67,70),(62,80),(52,86)],a[6])
    d.polygon([(53,53),(63,58),(68,65),(64,77),(57,80),(60,68)],a[7])
    d.line((47,87,58,81,65,75,68,66,64,56,57,50),a[4],width=2)
    # Breast plates and chased edges.
    for x,y,w,h in ((44,42,7,-3),(45,48,8,-3),(47,54,10,-4),
                      (49,61,14,-6),(50,69,17,-7),(48,75,18,-5),
                      (45,81,16,-3),(40,86,15,-2),(35,90,12,0)):
        d.line((x,y,x+w//2,y+h//2+1,x+w,y+h),a[2])
        d.line((x+2,y-1,x+w//2,y+h//2,x+w,y+h-1),a[8])
        d.line((x+4,y+1,x+w//2,y+h//2+2),a[4])
    for x,y in ((33,37),(32,46),(35,54),(39,61),(41,69),(40,76),(37,83)):
        d.polygon([(x+1,y-4),(x-9,y-6),(x-5,y-2),(x-7,y+2),
                   (x-3,y+4),(x+3,y+2),(x+6,y-3)],a[3],outline=a[1])
        d.line((x-8,y-5,x-4,y-2,x+1,y-2,x+5,y-4),a[6])
        d.line((x-2,y+1,x+1,y,x+4,y-2),a[5])
        d.point((x+3,y-3),a[8])
    # Tall antlers with tips rising above the roofline.
    for points in ((43,19,36,14,31,13,22,5),(56,19,50,11,47,3),
                   (42,18,40,12,40,6),(58,18,57,9,61,5)):
        d.line(points,a[0],width=6)
        d.line(points,a[5],width=4)
        d.line(points,a[7],width=2)
        d.line(points[-4:],a[8])
    # Mane and wide ears picked out by the distant amber lanterns.
    d.polygon([(44,27),(34,30),(25,29),(15,35),(21,27),(27,24),
               (22,20),(17,13),(33,16),(42,23)],a[2],outline=a[0])
    d.line((18,33,24,28,35,25,39,21),a[5],width=2)
    d.line((18,32,27,26,33,26),a[7])
    d.line((21,16,30,22,39,24),a[5],width=3)
    d.line((20,15,32,18,36,22),a[7])
    # Long horse muzzle, socket, bridle, nostrils, small pair of fangs.
    d.polygon([(34,25),(43,16),(54,15),(64,19),(70,26),(82,30),
               (85,35),(82,40),(74,39),(68,36),(61,35),(53,32),
               (49,37),(45,36),(39,40),(36,36)],a[2],outline=a[0])
    d.polygon([(39,28),(46,19),(54,17),(62,20),(68,27),(81,31),(84,35),
               (81,38),(74,36),(66,32),(54,30),(45,36)],a[5])
    d.polygon([(52,17),(61,20),(69,28),(80,31),(83,34),(76,34),
               (68,31),(58,26)],a[7])
    d.line((47,18,53,16,61,18,67,24,72,28,81,31),a[8])
    d.line((50,28,57,27,61,25,68,28),a[1],width=3)
    d.line((51,26,57,24,60,22),a[7])
    d.ellipse((55,23,64,29),a[0],outline=a[2])
    d.line((55,27,62,24,64,26),a[7])
    d.line((59,27,61,26),SURF[6])
    d.point((60,26),a[8])
    d.line((67,32,72,35,79,37),a[2])
    d.line((64,33,70,37,74,37),a[7])
    d.line((75,33,79,32),a[0],width=2)
    d.line((77,32,79,32),a[6])
    d.line((81,35,82,34),a[8])
    d.line((41,32,38,28,42,23,48,22,51,25,47,29,44,27,47,25),a[3],width=2)
    d.line((39,28,43,24,47,23),a[7])
    d.line((51,32,46,38,45,42),a[6])
    d.line((60,34,65,39,72,41),a[4])
    # A celadon cloud terminal carries the weight of the casting.
    d.polygon([(6,106),(9,98),(23,99),(32,94),(48,94),(60,86),
               (73,87),(78,94),(88,96),(85,105)],BRIDGE[0],outline=a[4])
    for x,y,side in ((23,101,1),(53,97,-1),(65,94,1)):
        d.line((x-11*side,y+4,x-4*side,y,x,y-6,x+6*side,y-6,
                x+9*side,y-1,x+5*side,y+3,x+2*side,y+1),SURF[3],width=5)
        d.line((x-11*side,y+4,x-4*side,y,x,y-6,x+6*side,y-6,
                x+9*side,y-1,x+5*side,y+3,x+2*side,y+1),a[6])
        d.line((x,y-5,x+5*side,y-5,x+7*side,y-3),SURF[5])
    d.line((72,97,81,95,85,98,82,101,78,100,77,98),a[5])
    d.line((70,103,75,100,81,102),SURF[4])
    d.rectangle((4,105,87,110),a[2],outline=a[0])
    d.line((3,105,87,105),a[7],width=2)
    d.line((8,107,81,107),a[4])
    d.line((11,105,32,105),a[8])
    return im



def spillway(stage: Image.Image, local: Image.Image, right: bool) -> None:
    """The dock discharges under the shrine, all the way to the near corner."""
    left,tall=169,488
    yy,xx=np.mgrid[:tall,:left].astype(np.float32)
    rng=Random(471+right)
    y=yy+126
    top=272-xx*.10
    t=(y-top)/113
    field=tile(81,4,28,left,tall)
    flow=tile(82,1.2,42,left,tall)
    foam=tile(74,4,4,left,tall)
    grain=tile(55,1,1,left,tall)
    slant=xx+t*23+field*7
    streak=np.cos(slant*1.27)*.38+.38*flow+.32*field
    depth=.16+.29*field+.27*streak+.21*(foam-.43)
    depth+=.26*stepped((.1-t)*14)+.42*np.exp(-(t/.028)**2)
    depth-=.31*stepped((t-.67)*1.1)
    current=paint(depth,colors("071629 09243e 0d475b 146581 2096af 4ebfc5 b1e5e5 f1feef"))
    lip=(xx<153)&(y>top-11)
    alpha=lip.astype(np.uint8)*255
    fall=Image.fromarray(np.dstack((current,alpha)))
    ink=Image.fromarray((np.where(lip& (t>=0),np.clip(41+depth*121,0,164),0)).astype(np.uint8))
    d=ImageDraw.Draw(fall)
    m=ImageDraw.Draw(ink)
    for k in range(1260):
        phase=rng.random()**1.63
        x=rng.randint(0,145)-int(phase*41)
        yy=round(145-x*.1+phase*122)
        length=rng.randint(1,7)
        if k%5==0 or grain[yy,x]>.71:
            d.line((x,yy,x-1,yy+length),FALL[rng.choice((3,4,4,5))])
            m.point((x,yy),156)
        if k%8==0:
            d.point((x,yy),SURF[7])
    for i in range(11):
        x=i*13
        y=round(145-x*.10)
        d.line((x,y-9,x+7,y-7,x+9,y-4,x+10,y+1),FALL[2],width=3)
        d.line((x+2,y-8,x+7,y-6,x+8,y-3,x+9,y+5),FALL[5])
    if right:
        fall=fall.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        ink=ink.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    at=(W-left if right else 0,126)
    # The near stone lip occludes the waterfall. The same clipping applies
    # to the shader's flow mask, otherwise bright streaks leak onto the quay.
    front=stage.crop((*at,at[0]+left,at[1]+tall))
    visible=np.array(fall.getchannel("A"))
    visible[np.array(front.getchannel("A"))>0]=0
    local.paste(ink,at,Image.fromarray(visible))
    fall.alpha_composite(front)
    stage.paste(fall,at)


def dock(stage: Image.Image, local: Image.Image, right: bool) -> None:
    a=QUAY
    d=ImageDraw.Draw(stage)
    x=lambda i:W-1-i if right else i
    def box(l: int,t: int,r: int,b: int,tone: int,outline: int | None = None) -> None:
        d.rectangle((x(r if right else l),t,x(l if right else r),b),a[tone],
                    outline=None if outline is None else a[outline])
    spillway(stage,local,right)
    balustrade(stage,(x(128),187),(x(490),187),6,15,a)
    balustrade(stage,(x(125),186),(x(3),229),4,21,a)
    balustrade(stage,(x(5),230),(x(90),244),2,20,a)
    # Side of the loading quay, catching blue rebound from below.
    d.polygon([(x(167),195),(x(189),189),(x(-8),529),(x(-8),474)],a[1])
    for i in range(15):
        v=i/15
        xx=161-round(172*v)
        y=232+round(285*v)
        d.line((x(xx),y,x(xx-14),y+23),a[3],width=12)
        d.line((x(xx+2),y,x(xx-14),y+23),a[1],width=2)
        d.line((x(xx-4),y,x(xx-19),y+23),a[4])
        d.line((x(xx-11),y+6,x(xx-18),y+16),a[3],width=2)
        d.line((x(xx-12),y+18,x(xx-21),y+18),a[0])
        d.point((x(xx-8),y+8),a[6])
    for off,tone,width in ((0,0,5),(-7,5,2),(-12,2,4),(-15,3,3)):
        d.line((x(187+off),188,x(-4+off),519),a[tone],width=width)
    # Two tiers of corbels and an engraved front face carry the figure.
    box(66,214,155,254,1,0)
    box(62,218,153,238,4,0)
    box(63,225,151,255,2,0)
    box(56,221,156,227,3,0)
    box(57,221,155,223,5)
    box(61,246,153,251,1,0)
    box(64,250,152,252,5,0)
    for i in range(6):
        at=68+i*14
        box(at,230,at+10,244,3,1)
        d.line((x(at+2),240,x(at+4),234,x(at+8),234,x(at+8),240,
                x(at+5),240,x(at+5),237),a[4])
        d.line((x(at+3),241,x(at+9),241),a[0])
        d.line((x(at),231,x(at+8),231),a[4])
        d.line((x(at+2),253,x(at+2),259),a[1],width=4)
        d.line((x(at+1),254,x(at+1),258),a[3])
    figure=dragon_post()
    if right:
        figure=figure.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    stage.alpha_composite(figure,(x(157 if right else 64),114))
    standard(stage,x(221),189,85,BRIDGE)
    lamp(stage,x(189),190,local,10)
    lamp(stage,x(154),223,local,13)
    glow(stage,x(156),202,49,45,rgb("ffb849"),.49)
    glow(stage,x(190),176,36,39,rgb("ffaf47"),.49)
    glow(stage,x(107),258,67,31,rgb("06b8d2"),.23)


def court() -> tuple[Image.Image,Image.Image, Image.Image]:
    stage,glaze=terrace()
    local=Image.new("L",(W,H))
    dock(stage,local,False)
    dock(stage,local,True)
    return stage,local,glaze



def eaves() -> Image.Image:
    fg=blank()
    bark=colors("050919 121224 352234")
    plum=colors("280e27 53182b 79233c b84a5d e48985 f6cdac")
    leaf=colors("061222 0b1e2b 10323b 415438 7d8a42")
    r=Random(375)
    d=ImageDraw.Draw(fg)
    for side in (-1,1):
        x=lambda i:i if side<0 else W-1-i
        extra=-5 if side<0 else -20
        flowering_twigs(fg,(x(-4),661),(x(112),573-extra),bark,plum,124+side,10)
        flowering_twigs(fg,(x(2),592),(x(80),548-extra),bark,plum,312+side,7)
        # A few long, dark leaves create near silhouettes against the spray.
        for i in range(30):
            py=r.randint(344+extra,646)
            px=r.randrange(-17,43)
            l=r.randint(25,51)
            h=r.randrange(4,63)
            d.polygon([(x(px),py),(x(px+l//2),py-h//2-7),
                       (x(px+l),py-h),(x(px+l//2),py-h//2+7)],
                      leaf[r.choice((0,0,1,2))])
            d.line((x(px),py,x(px+l//2),py-h//2-5,x(px+l),py-h),
                   leaf[r.choice((1,1,2,2,3))],width=2)
            if i%4==0:
                d.line((x(px+l-4),py-h+2,x(px+l),py-h),leaf[4])
    tiled_eave(fg,0,109,328)
    wind_lantern(fg,176,65,12)
    wind_lantern(fg,238,38,8)
    wind_lantern(fg,75,55,26)
    glow(fg,75,53,91,91,rgb("ff9821"),.25)
    d.line((219,0,219,62),rgb("402633"),width=2)
    for x,y in ((219,28),(219,43),(219,59)):
        d.ellipse((x-3,y-3,x+3,y+3),rgb("583323"))
        d.line((x-1,y-2,x+2,y),rgb("fac277"),width=3)
        d.point((x,y-2),rgb("fff2cc"))
    return focus_edge(fg,2)


def east_sea() -> tuple[Image.Image, Image.Image, Image.Image, Image.Image]:
    far,flow,lights=far_layers()
    swell(far,flow)
    stage,local,glaze=court()
    fg=eaves()
    # Upper material map in source coordinates. This atlas keeps the same
    # three texture bindings as the other realms, even with animated cutouts.
    # The quay and spillways cover everything below row 260. Store an
    # overscanned sea and only the material rows the renderer addresses.
    assert stage.getchannel("A").crop((0,261,W,H)).getextrema()==(255,255)
    ink=Image.new("RGBA",(W,684))
    ink.paste(Image.merge("RGBA",(flow,lights,local,glaze)).crop((0,0,W,540)),(0,0))
    ink.paste(moon_dragon(),(0,540))
    ink.paste(cloud_veil(),(352,540))
    return far.crop((0,0,W,282)),stage,fg,ink


def preview(far: Image.Image, stage: Image.Image, fg: Image.Image,
            ink: Image.Image) -> Image.Image:
    comp=blank()
    comp.paste(far,(0,0))
    comp.alpha_composite(ink.crop((0,540,352,678)),(444,13))
    comp.alpha_composite(ink.crop((352,540,864,633)),(376,82))
    comp.alpha_composite(stage)
    comp.alpha_composite(fg)
    return comp
