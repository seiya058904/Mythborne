"""Tools shared by the layered 1152 × 648 pixel battle paintings.

Artist coordinates include the camera's overscan. The ledge ends at y=188,
the tableau is centred at (576,337) and the hand starts around y=498.
"""
from __future__ import annotations

import math
from random import Random

import numpy as np
from PIL import Image, ImageDraw

from build_landscapes import Color, Palette, mix, paint, stepped
from pixel_lib import lerp_rgb

W, H = 1152, 648
Y, X = np.mgrid[:H,:W].astype(np.float32)


def tile(seed: int, sx: float, sy: float, width: int = W, height: int = H) -> np.ndarray:
    """Smooth noise, exactly periodic in x. Used by the scrolling mist banks."""
    cells = max(1,round(width/sx))
    x = np.arange(width,dtype=np.float32)[None,:] * (cells/width)
    y = np.arange(height,dtype=np.float32)[:,None] / sy
    ix, iy = x.astype(np.int32), y.astype(np.int32)
    u,v = x-ix,y-iy
    u,v = u*u*(3-2*u),v*v*(3-2*v)
    lattice = np.random.default_rng(seed).random((int(iy[-1,0])+2,cells), dtype=np.float32)
    jx = (ix+1) % cells
    return (((1-u)*lattice[iy,ix]+u*lattice[iy,jx])*(1-v) +
            ((1-u)*lattice[iy+1,ix]+u*lattice[iy+1,jx])*v).astype(np.float32)


# Broken brush strokes for stone, cloud and tile. Combine different octaves
# instead of scattering unrelated bright pixels over the painting.
DUST = tile(701,1,1)
SPECK = tile(719,3,2)
BRUSH = tile(7191,9,5)
LONG = tile(42,32,16)
PRESSURE = tile(244,77,53)


def blank() -> Image.Image:
    return Image.new("RGBA",(W,H))


def mist(dst: Image.Image, y: int, radius: int, opacity: float, tone: Color,
         tilt: float = 0.) -> None:
    """A noisy horizontal wedge crossing a sequence of occluding silhouettes."""
    y0 = max(0,y-radius-int(abs(tilt))-3)
    y1 = min(H,y+radius+int(abs(tilt))+3,dst.height)
    lane = np.s_[y0:y1]
    arr = np.array(dst.crop((0,y0,W,y1)))
    height = (Y[lane] - y - (X[lane]/W-.5)*tilt)/radius
    detail = (.49*LONG[lane]+.33*BRUSH[lane]+.18*SPECK[lane])-.5
    a = stepped((1-np.abs(height) + detail*1.58)*opacity)
    arr[:,:,:3] = mix(arr[:,:,:3],tone,a)
    dst.paste(Image.fromarray(arr),(0,y0))


def bank(width: int, height: int, seed: int, palette: Palette,
         density: float = 1., slope: float = .25) -> Image.Image:
    """Lit cloud bank with a short bright rim and an open underside."""
    rng = Random(seed)
    yy,xx = np.mgrid[:height,:width].astype(np.float32)
    body = np.zeros_like(xx)-1
    for _ in range(width//4):
        rx = rng.uniform(.026,.28)*height
        ry = rx*rng.uniform(.49,1.14)
        px = rng.random()*width
        py = height*(.48 + .10*math.sin(px*.034) + .062*math.sin(px*.013) +
                     rng.uniform(-.042,.042) - .08*rx/height)
        for cx in (px,px+width,px-width):
            x0,x1 = max(0,int(cx-rx*2)),min(width,int(cx+rx*2+2))
            if x1 <= x0:
                continue
            roi=np.s_[:,x0:x1]
            dy=(yy[roi]-py)/ry
            dx=(xx[roi]-cx)/rx
            h=1-(dx-slope*dy)**2-dy**2
            body[roi]=np.maximum(body[roi],h*rx/height)
    fine = tile(seed+1,2,1.4,width,height)
    middle = tile(seed+2,6,4,width,height)
    broad = tile(seed+3,21,11,width,height)
    body += .061*(fine-.5)+.1*(middle-.5)+.13*(broad-.5)
    rim = np.clip(body - np.roll(body,2,axis=0),-.18,.19)*3.4
    light = .39 + rim + (fine-.5)*.13 + (middle-.5)*.31 + (broad-.5)*.35 - .5*(yy/height-.3)
    rgb = paint(light,palette,21)
    a = stepped((body+.02)*14) * stepped((.85-yy/height)*2.1) * density
    return Image.fromarray(np.dstack((rgb,(a*255).astype(np.uint8))))


def range_peaks(dst: Image.Image, y: int, seed: int, palette: Palette,
                span: float = 90., relief: int = 72, open_x: int = 540) -> None:
    """Eroded ridges. Flat edges give way to talus at the waterline."""
    rng = Random(seed)
    d=ImageDraw.Draw(dst)
    profile: list[int] = []
    ridge=tile(seed,span,5,W,1)[0]
    ribs=tile(seed+1,span*.24,5,W,1)[0]
    for x in range(W):
        coast=1-math.exp(-((x-open_x)/126)**2)
        h=relief*(.7*ridge[x]+.52*ribs[x]-.13)*coast
        hf=rng.randrange(3)+5*(SPECK[seed%H,x]-.5)
        profile.append(int(y-h+hf))
    for x,top in enumerate(profile):
        slope=profile[x]-profile[max(0,x-3)]
        tone=palette[0] if slope>1 else palette[1] if slope>=-2 else palette[2]
        d.line((x,y,x,top),tone)
        if slope<-1:
            d.line((x,top,x,max(top,y-12)),palette[2])
            d.point((x,top),palette[3])
        if x%7<3 and y>top+12:
            d.line((x,top+4,x,top+10),palette[1])


def cliff(dst: Image.Image, profile: list[tuple[int,int]], foot: int, seed: int,
          palette: Palette, side: int = 1, moss: Palette | None = None,
          lean: float = .13) -> None:
    """Carve an irregular karst face with several scales of vertical beds."""
    x0,x1=profile[0][0],profile[-1][0]
    width=x1-x0
    rng=Random(seed)
    # The profile is the contact between the treeline and moonlit rock.
    h=np.interp(np.arange(x0,x1+1),*[np.array(a) for a in zip(*profile)])
    detail=tile(seed,13,4,width+1,1)[0]*10+tile(seed+4,4,2,width+1,1)[0]*6
    heights=np.rint(h+detail-8).astype(int)
    y0=max(0,int(np.min(heights))-7)
    x0a=max(x0-30,0)
    x1a=min(x1+30,W)
    roi=np.s_[y0:foot,x0a:x1a]
    shear=(Y[roi]-foot)*lean+BRUSH[roi]*2.2+LONG[roi]*6-4
    local=np.rint(X[roi]-x0+shear*side).astype(int)
    inside=(local>=0)&(local<=width)
    local=np.clip(local,0,width)
    top=heights[local]
    cover=inside&(Y[roi]>=top)
    z=np.maximum(0,Y[roi]-top)
    vertical=tile(seed+8,6,32,width+1,foot-y0)
    lines=tile(seed+7,1.6,22,width+1,foot-y0)
    sheet=tile(seed+28,16,56,width+1,foot-y0)
    ix=np.arange(foot-y0)[:,None]
    vein=vertical[ix,local]
    layer=sheet[ix,local]
    grit=lines[ix,local]
    rim=np.maximum(0,vein-vertical[ix,np.clip(local+side*2,0,width)])
    edge=np.maximum(0,grit-lines[ix,np.clip(local+side,0,width)])
    light=.12+.27*layer+.18*grit-.20*vein+.88*rim+.37*edge
    light+=.17*(BRUSH[roi]-.45)+.14*(SPECK[roi]-.5)+.11*(DUST[roi]-.51)
    light+=.35*np.exp(-z/7)-.085*np.minimum(z/55,1)
    raw=np.array(dst.crop((x0a,y0,x1a,foot)))
    color=paint(light,palette,19)
    raw[cover,:3]=color[cover]
    raw[cover,3]=255
    dst.paste(Image.fromarray(raw),(x0a,y0))
    d=ImageDraw.Draw(dst)
    if moss:
        for i,y in enumerate(heights):
            x=round(x0+i+side*(foot-y)*lean)
            if rng.random()<.17:
                continue
            l=rng.randint(2,6)
            c=rng.choice(moss[:2])
            d.line((x,y-l,x,y+2),c,width=3)
            d.line((x-1,y-l,x+1,y-l),rng.choice(moss[1:]))
            if rng.random()<.19:
                d.point((x,y-l-1),moss[-1])
    for _ in range(width//2):
        i=rng.randrange(width)
        y=int(heights[i])+rng.randrange(2,15)
        if y>foot-3:
            continue
        x=round(x0+i+side*(foot-y)*lean)
        d.line((x,y,x-side,y+1,x-side,y+rng.randrange(3,13)),
               rng.choice((palette[1],palette[2],palette[3])))
        if rng.random()<.19:
            d.point((x+side,y-1),palette[-2])


def waterfall(dst: Image.Image, mask: Image.Image, x: int, top: int, foot: int,
              width: int, palette: Palette, seed: int, bend: int = 6) -> None:
    """Rope streams, broken scattering highlights and a physical plunge pool."""
    rng=Random(seed)
    d,m=ImageDraw.Draw(dst),ImageDraw.Draw(mask)
    for col in range(width):
        off=round(1.4*math.cos(col*.92))
        weight=.30+rng.random()*.64
        for y in range(top+off,foot):
            t=(y-top)/(foot-top)
            dx=round(bend*(1-math.exp(-t*5))+(.38*col-width*.15)*t**5)
            px=x+dx+col
            val=weight-rng.random()*.28-.35*t+.12*math.cos(t*12+col*2)
            d.point((px,y),palette[max(0,min(len(palette)-1,round(val*(len(palette)-1))))])
            m.point((px,y),round(min(255,weight*294)))
    for _ in range(width*9):
        px=x+bend+width//2+rng.randint(-width*2,width*2)
        py=foot+rng.randint(-width//2,width//2+1)
        d.line((px,py,px+rng.randint(1,5),py),rng.choice(palette[1:4]))
        m.point((px,py),rng.randint(80,189))
    for _ in range(width//2):
        px=x+rng.randint(-2,width)
        d.line((px,top-2,px+2,top+1),lerp_rgb(palette[-1],palette[2],rng.random()))



def paving(palette: Palette, seed: int, rear: int = 187,
           block: int = 30, course: int = 10) -> tuple[np.ndarray,np.ndarray]:
    """Weathered coursed stone in one-point perspective.

    The layer returns a separate reflectivity field, keeping glossy
    reflections out of mortar lines, chipped edges and dry stone.
    """
    # More of each brick is visible near the camera.
    z=np.maximum(0,Y-rear)
    taper=1+z*.0031
    wx=(X-W*.5)/taper
    wy=z/taper
    crag=(SPECK-.5)*.44+(DUST-.5)*.22
    grain=(SPECK-.5)*.44+(DUST-.5)*.76+(BRUSH-.51)*.81
    course_y=wy+crag
    row=np.floor(course_y/course).astype(np.int32)
    along=wx+row%2*block*.5+crag*1.5
    col=np.floor(along/block).astype(np.int32)
    rng=np.random.default_rng(seed)
    lattice=rng.random((128,128),dtype=np.float32)
    mass=lattice[row,col]
    v=course_y%course
    u=along%block
    sx=np.minimum(u,block-u)*taper
    sy=np.minimum(v,course-v)*taper*taper
    # Broken glints exactly along the near bevel. Keep the thin side seam
    # discontinuous on the far plane to avoid a graphic grid.
    edge=stepped(1.26-np.minimum(sx+.24,sy)+grain*.74,5)
    bright=stepped(1.35-np.minimum(
        np.abs((u-1.4/taper)*taper),
        np.abs((v-1.26/taper**2)*taper**2)),4)
    surface=PRESSURE*.14+LONG*.19+BRUSH*.16
    chips=stepped(2.7*(SPECK+DUST-1.54))*stepped(2.6-np.minimum(sx,sy))
    slope=.42+.18*(mass-.44)+surface-.26+grain*.18
    slope+=-.24*edge+.134*bright-.14*chips
    # Flecks of pyrite and quartz break up the larger planes.
    slope+=stepped((DUST+SPECK-1.68)*4)*.165
    slope-=stepped((1.82-DUST-BRUSH)*.41)*.095
    stone=paint(slope,palette,32)
    glaze=stepped(.72+.34*(mass-.46)+.29*grain-.1*chips-.84*edge)
    return stone,glaze


def curve(segments: list[tuple[int,int]]) -> list[tuple[int,int]]:
    """Cubic interpolant for a hand-placed calligraphic line."""
    knots=np.asarray(segments,float)
    result=[segments[0]]
    for i in range(len(knots)-1):
        a,b,c,e=knots[np.clip([i-1,i,i+1,i+2],0,len(knots)-1)]
        steps=int(2*np.linalg.norm(c-b))+1
        for t in np.linspace(0,1,steps+1)[1:]:
            p=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-e)*t*t+(3*(b-c)+e-a)*t**3)
            px,py=np.rint(p).astype(int)
            if (px,py)!=result[-1]:
                result.append((px,py))
    return result


def ribbon(dst: Image.Image, path: list[tuple[int,int]], widths: list[float],
           palette: Palette) -> None:
    """Tapering precious-metal inlay resting in a darker channel."""
    knots=np.asarray(curve(path),float)
    partial=np.cumsum(np.linalg.norm(np.diff(knots,axis=0),axis=1))
    total=partial[-1]
    markers=np.concatenate(([0.],partial))
    nearest=np.array([np.argmin(np.linalg.norm(knots-np.asarray(p),axis=1)) for p in path])
    thickness=np.interp(markers,markers[nearest],widths)
    tangent=np.gradient(knots,axis=0)
    norm=np.column_stack((-tangent[:,1],tangent[:,0]))
    norm/=np.maximum(.01,np.linalg.norm(norm,axis=1))[:,None]
    pen=norm*thickness[:,None]
    d=ImageDraw.Draw(dst)
    for dx,k,tone in ((1,1.1,palette[0]),(0,1.,palette[2]),(0,.78,palette[1])):
        outer=np.rint(knots+pen*k+(0,dx)).astype(int)
        inner=np.rint(knots-pen*k+(0,dx)).astype(int)
        d.polygon([tuple(pt) for pt in np.vstack((outer,inner[::-1]))],tone)
    glint=np.rint(knots+pen*(.84+.15*np.sin(markers[:,None]/total*math.pi*2))).astype(int)
    d.line([tuple(pt) for pt in glint],palette[-1])



def balustrade(dst: Image.Image, p0: tuple[int,int], p1: tuple[int,int], spans: int,
               height: int, palette: Palette) -> None:
    """Stone piers with a rail and plinth following the scene perspective."""
    d=ImageDraw.Draw(dst)
    xa,ya=p0
    xb,yb=p1
    strip=[(round(xa+(xb-xa)*u),round(ya+(yb-ya)*u)) for u in np.linspace(0,1,spans+1)]
    ink,wall,base,side,stone,lit,rim=palette
    for off,w,tone in ((2,6,ink),(0,5,wall),(-2,2,side),(-3,1,lit),
                       (-height+7,6,ink),(-height+6,4,base),(-height+5,2,stone),
                       (-height+4,1,lit)):
        d.line((xa,ya+off,xb,yb+off),tone,width=w)
    width=max(3,height//5)
    for i,(x,y) in enumerate(strip):
        h=height+(1 if i%2 else 3)
        d.rectangle((x-width,y-h,x+width,y+1),wall,outline=ink)
        d.rectangle((x-width+1,y-h+3,x,y-1),base)
        d.line((x-1,y-h+4,x-1,y-2),side)
        d.line((x+width-1,y-h+3,x+width-1,y-2),stone)
        d.rectangle((x-width-2,y-4,x+width+2,y+2),base,outline=ink)
        d.line((x-width-1,y-3,x+width+1,y-3),side)
        d.line((x+width,y-2,x+width,y+1),stone)
        d.rectangle((x-width-1,y-h-2,x+width+1,y-h+3),side,outline=ink)
        d.line((x-width,y-h-1,x+width-1,y-h-1),lit)
        d.line((x-width,y-h,x+width-1,y-h),stone)
        d.line((x-1,y-h-1,x+1,y-h-1),rim)
        d.point((x+width,y-h+1),lit)
        if i%2==0:
            d.line((x,y-h+5,x,y-h+7),stone)


LACQUER = [(21,13,21),(61,28,23),(110,53,18),(174,85,23),(214,131,33),
           (245,183,58),(255,219,110),(255,243,169),(255,255,235)]


def lamp(dst: Image.Image, x: int, floor: int, light_mask: Image.Image,
         size: int = 13) -> None:
    """Standing, bronze-clad palace lantern with a flared pagoda hood."""
    d=ImageDraw.Draw(dst)
    m=ImageDraw.Draw(light_mask)
    a=LACQUER
    def at(k: int) -> int:
        return round(k*size/13)
    for j,k,tone in ((0,9,0),(1,9,3),(2,7,1),(3,5,0),(4,4,3),(5,5,0),
                     (6,8,1),(7,10,2),(8,12,0),(9,12,4),(10,10,1)):
        d.line((x-at(k),floor-at(j),x+at(k),floor-at(j)),a[tone],width=max(1,at(1)))
    x0,y0=x-at(9),floor-at(31)
    d.rectangle((x0,y0,x+at(9),floor-at(10)),a[4],outline=a[0])
    d.rectangle((x-at(7),y0+2,x+at(7),floor-at(11)),a[6])
    d.rectangle((x-at(5),y0+at(4),x+at(5),floor-at(12)),a[7])
    d.ellipse((x-at(3),y0+at(6),x+at(3),floor-at(12)),a[8])
    m.rectangle((x-at(7),y0+2,x+at(7),floor-at(11)),221)
    for sign in (-1,1):
        xx=x+sign*at(5)
        d.line((xx,y0,xx,floor-at(11)),a[3])
        xx=x+sign*at(9)
        d.line((xx,y0,xx,floor-at(11)),a[1],width=max(1,at(2)))
        d.line((xx+sign,y0,xx+sign,floor-at(12)),a[5])
        d.line((x,y0-at(7),x+sign*at(10),y0,x+sign*at(14),y0-2),a[0],width=4)
        d.line((x,y0-at(7),x+sign*at(10),y0,x+sign*at(14),y0-2),a[4])
        d.line((x,y0-at(4),x+sign*at(8),y0),a[3])
        d.point((x+sign*at(14),y0-3),a[7])
    d.line((x-at(8),y0+at(5),x+at(8),y0+at(5)),a[5])
    d.line((x-at(9),y0+1,x+at(9),y0+1),a[6])
    d.line((x,y0-at(12),x,y0-at(6)),a[0],width=3)
    d.line((x,y0-at(11),x,y0-at(6)),a[5])
    d.point((x,y0-at(12)),a[7])


def standard(dst: Image.Image, x: int, bottom: int, size: int, palette: Palette) -> None:
    """A pierced silk pennant with nested waves below the bronze finial."""
    d=ImageDraw.Draw(dst)
    d.line((x,bottom,x,bottom-size),palette[0],width=5)
    d.line((x+1,bottom,x+1,bottom-size),palette[3])
    top=bottom-size
    for k in (0,8,10):
        d.polygon([(x-3,top+k),(x,top+k-7),(x+3,top+k),(x,top+k+4)],
                  LACQUER[3],outline=LACQUER[0])
        d.point((x,top+k-3),LACQUER[6])
    left,right=x-13,x+13
    y0=top+12
    foot=bottom-19
    d.polygon([(left,y0),(left,foot+5),(x-7,foot),(x,foot+8),
               (x+7,foot),(right,foot+4),(right,y0)],palette[1],outline=palette[0])
    d.rectangle((left+2,y0,right-2,foot-4),palette[2])
    for i in range(3):
        px=x-9+i*8
        d.line((px,y0,px-1,foot-6),palette[3],width=2)
        d.line((px+3,y0,px+4,foot-5),palette[1])
    for px in (x-10,x-3,x+4,x+12):
        d.line((px,foot-4,px,foot+9),LACQUER[2],width=2)
        d.line((px,foot-4,px,foot+6),LACQUER[5])
        d.point((px,foot+7),LACQUER[6])
    for sign in (-1,1):
        px=x+sign*12
        d.line((px,y0+1,px,foot),LACQUER[4])
        d.line((x,top+3,x+sign*17,y0),palette[0])
        d.line((x+sign*12,top+9,x+sign*18,y0+1),LACQUER[4])
        d.ellipse((x+sign*19-2,y0-2,x+sign*19+2,y0+2),
                  LACQUER[4],outline=LACQUER[0])
    d.line((left-4,y0,right+4,y0),LACQUER[0],width=4)
    d.line((left-4,y0-1,right+4,y0-1),LACQUER[5])
    d.line((x-2,y0+2,x,y0+6,x+2,y0+2),LACQUER[5])
    for h,k in ((22,1),(31,-1),(38,1),(46,1)):
        y=y0+h
        if y>foot-5:
            continue
        d.line((x-9*k,y+2,x-5*k,y-2,x+k,y-3,x+6*k,y+1,
                x+6*k,y+4,x+2*k,y+5,x,y+3,x+2*k,y+1),LACQUER[5])
        d.line((x-6*k,y+5,x-4*k,y+1,x-2*k,y+1),LACQUER[6])



def focus_edge(dst: Image.Image, radius: int = 2) -> Image.Image:
    """Defocus only the very near occluders. Work in premultiplied colour to
    avoid a black halo where an edge crosses the bright sky.
    """
    a=np.array(dst,dtype=np.float32)
    a[:,:,:3]*=a[:,:,3:]/255.
    for axis in (0,1):
        p=np.pad(a,((radius,radius) if axis==0 else (0,0),
                    (radius,radius) if axis else (0,0),(0,0)),mode="edge")
        a=np.zeros_like(a)
        for i in range(radius*2+1):
            part=p[i:i+H,:,:] if axis==0 else p[:,i:i+W,:]
            a+=part*np.float32(radius+1-abs(i-radius))
        a/=(radius+1)**2
    a[:,:,:3]*=255./np.maximum(1.,a[:,:,3:])
    a[:,:,:3]=np.round(a[:,:,:3]/3)*3
    return Image.fromarray(np.uint8(np.clip(a,0,255)))


def flowering_twigs(dst: Image.Image, origin: tuple[int,int], end: tuple[int,int],
                    bark: Palette, blossom: Palette, seed: int, girth: int = 8) -> None:
    """Forked twigs inset with small clusters of plum blossom."""
    r=Random(seed)
    d=ImageDraw.Draw(dst)
    def branch(x: int,y: int,u: int,v: int,w: int,order: int) -> None:
        dx,dy=u-x,v-y
        span=math.hypot(dx,dy)
        bow=r.uniform(-.19,.19)
        mx=round(x+dx*.57-dy*bow)
        my=round(y+dy*.57+dx*bow)
        d.line((x,y,mx,my,u,v),bark[0],width=w+2)
        d.line((x,y-w//4,mx,my-w//4,u,v-1),bark[1],width=w)
        d.line((x,y-w//2,mx,my-w//2,u,v-1),bark[2],width=max(1,w//4))
        if order>0:
            for sign in (-1,1):
                tx,ty=(mx,my) if sign>0 else (u,v)
                angle=math.atan2(dy,dx)+sign*r.uniform(.27,1.1)
                reach=span*r.uniform(.29,.65)
                branch(tx,ty,round(tx+reach*math.cos(angle)),round(ty+reach*math.sin(angle)),
                       max(1,w//2),order-1)
        if order<=1:
            for _ in range(r.randint(4,8)):
                px=r.randint(u-8,u+8)
                py=r.randint(v-9,v+4)
                size=r.randint(3,6)
                d.ellipse((px-size-1,py-size,px+size+1,py+size+2),blossom[0])
                for j in range(5):
                    phi=math.pi*.4*j
                    cx,cy=round(px+math.cos(phi)*size*.7),round(py+math.sin(phi)*size*.7)
                    b=max(1,round(size*.64))
                    tone=blossom[r.choice((2,2,3,4))] if j>2 else blossom[r.choice((1,2))]
                    d.ellipse((cx-b,cy-b,cx+b,cy+b),tone)
                d.point((px,py-2),blossom[-1])
    branch(*origin,*end,girth,3)


def wind_lantern(dst: Image.Image, x: int, y: int, radius: int) -> None:
    """The nearest eave lantern. Curved bamboo ribs, bronze rings and a tassel."""
    d=ImageDraw.Draw(dst)
    a=LACQUER
    h=round(radius*1.45)
    d.line((x,y-h*2,x,y),a[0],width=max(2,radius//4))
    d.line((x+1,y-h*2,x+1,y),a[3])
    for dy in range(-h,h+1):
        w=round(radius*(1-.21*(dy/h)**4))
        for dx in range(-w,w+1):
            l=.90-.31*(dx/w)**2-.15*(dy/h)**2+.045*math.cos(dy*.46)
            tone=round(8*l)
            d.point((x+dx,y+dy),a[tone])
    for i in range(7):
        dy=round(h*(i/3-1))
        w=round(radius*(1-.21*(dy/h)**4))
        d.arc((x-w-1,y+dy-radius//4,x+w+1,y+dy+radius//5),0,180,
              a[4],width=max(1,radius//12))
    for i in (-1,-.67,.17,.78,1):
        points=[]
        for j in range(12):
            q=2*j/11-1
            u=round(radius*i*(1-.21*q**4))
            points.append((x+u,y+round(h*q)))
        d.line(points,a[2],width=max(1,radius//10))
    for side in (-1,1):
        dy=y+side*h
        w=round(radius*.8)
        d.rectangle((x-w,dy-3,x+w,dy+3),a[1],outline=a[0])
        d.line((x-w,dy,x+w,dy),a[4],width=max(1,radius//17))
        d.line((x-w//3,dy,x+w//3,dy),a[6])
    dy=y+h+5
    d.polygon([(x-radius//2,dy),(x+radius//2,dy),(x+2,dy+radius//3),
               (x-2,dy+radius//3)],a[3],outline=a[1])
    for k in range(2):
        yy=dy+radius//3+round(k*radius*.38)
        z=round(radius*(.26-.10*k))
        d.ellipse((x-z,yy-z,x+z,yy+z),a[3],outline=a[1])
        d.ellipse((x-z//2,yy-z//2,x+z//2,yy+z//2),a[5])
        d.point((x-1,yy-z//2),a[7])
    for i in range(-radius//4,radius//4):
        d.line((x+i//3,dy+radius-1,x+i-3,dy+radius*3-abs(i)*2),
               a[1+(i*3%4)])
    d.line((x-2,dy+radius,x-4,dy+radius*2),a[5],width=2)


def tiled_eave(dst: Image.Image, x: int, y: int, length: int) -> None:
    d=ImageDraw.Draw(dst)
    d.polygon([(x,0),(x+length,0),(x+length,17),(x+31,y),(x,y+26)],(8,11,24))
    d.line((x,y+26,x+length,16),(25,20,31),width=15)
    d.line((x,y+20,x+length,13),(68,39,30),width=5)
    d.line((x,y+29,x+length,20),(130,71,34),width=2)
    for i in range(2,17):
        px=x+round(i*length/16)
        py=round(y+21-(y+8)*i/16)
        d.line((px,py,px+18,py+14),(12,8,19),width=11)
        d.line((px,py+4,px+16,py+17),(55,32,33),width=4)
        d.line((px+18,py+11,px+15,py+15),(142,70,34),width=2)
        d.point((px+18,py+12),(208,149,78))
