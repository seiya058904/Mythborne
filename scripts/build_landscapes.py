"""Original pixel landscapes for Mythborne.

Frames are painted at native resolution, back to front. Orthographic mist
is baked into the distant mountains; details that need to move at runtime
have a companion material mask (R flow, G emission, B light shafts).
"""
from __future__ import annotations

import math
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageDraw

from pixel_lib import XIANTIAN, hex_rgb, lerp_rgb

W, H = 768, 432
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "assets" / "scenes"
PROOF = ROOT / "output" / "art_preview"
Y, X = np.mgrid[:H, :W].astype(np.float32)

Color = tuple[int, int, int]
Palette = list[Color]


def colors(palette: str) -> Palette:
    return [hex_rgb(c) for c in palette.split()]


def noise(seed: int, sx: float, sy: float) -> np.ndarray:
    """Smooth value field with independent horizontal and vertical scales."""
    col, row = X / sx, Y / sy
    ix, iy = col.astype(int), row.astype(int)
    lattice = np.random.default_rng(seed).random((iy.max()+2, ix.max()+2), dtype=np.float32)
    dx, dy = col - ix, row - iy
    dx *= dx * (3 - 2 * dx)
    dy *= dy * (3 - 2 * dy)
    return ((lattice[iy, ix] * (1-dx) + lattice[iy, ix+1] * dx) * (1-dy) +
            (lattice[iy+1, ix] * (1-dx) + lattice[iy+1, ix+1] * dx) * dy)


def stepped(t: np.ndarray, n: int = 32) -> np.ndarray:
    return np.round(np.clip(t, 0, 1) * n) / n


def paint(field: np.ndarray, palette: Palette, steps: int = 48) -> np.ndarray:
    stops = np.linspace(0, 1, len(palette))
    return np.stack([np.interp(stepped(field, steps), stops, c) for c in zip(*palette)], axis=-1).astype(np.uint8)


def mix(rgb: np.ndarray, color: Color | np.ndarray, alpha: np.ndarray) -> np.ndarray:
    a = alpha[:, :, None]
    return (rgb * (1-a) + color * a).astype(np.uint8)


def glow(img: Image.Image, x: int, y: int, rx: int, ry: int, color: Color, opacity: float) -> None:
    """Short, quantized falloff, preserving alpha at cut-out edges."""
    box = (max(x-rx, 0), max(y-ry, 0), min(img.width, x+rx+1), min(img.height, y+ry+1))
    if box[2] <= box[0] or box[3] <= box[1]:
        return
    yy, xx = np.mgrid[box[1]:box[3], box[0]:box[2]]
    alpha = stepped((1 - np.minimum(1, np.hypot((xx-x)/rx, (yy-y)/ry)))**2, 20)
    rgb = np.array(img.crop(box))
    rgb[:, :, :3] = mix(rgb[:, :, :3], color, alpha * opacity)
    img.paste(Image.fromarray(rgb), box)


def haze(img: Image.Image, start: int, end: int, color: Color, opacity: float) -> None:
    rgb = np.array(img)
    rgb[:, :, :3] = mix(rgb[:, :, :3], color, stepped((Y-start)/(end-start)) * opacity)
    img.paste(Image.fromarray(rgb))


def sky_rays(field: np.ndarray, x: int, y: int, radius: int, slope: float = 0) -> np.ndarray:
    """Fan of sun shafts culled by the foreground relief."""
    beam = (X - x + slope*Y) / (1 + np.maximum(Y-y, 0)/100)
    bands = (.45 + .27 * np.sin(beam * .38) + .18 * np.cos(beam * .94) +
             .10 * np.sin(beam * 1.67))
    return stepped(field * np.exp(-((beam/radius)**2)) * np.clip(bands*1.65-.13, 0, 1), 16)


# Tileable offsets sample the same multi-scale brush grain without paying for
# a separate random field and interpolation on every puff in a cloud bank.
COARSE = noise(991, 15, 7)
FINE = noise(545, 4, 3)
STREAKS = noise(901, 17, 1.25)


def cloud(dst: Image.Image, x: int, y: int, radius: int, h: int, palette: Palette,
          seed: int, *, flat: bool = False) -> None:
    """Carved cloud banks. Lobes share a contour but have separate rim light."""
    rng = Random(seed)
    sx = radius + 2*h
    left, top = max(0,x-sx), max(0,y-2*h-3)
    right, bottom = min(W,x+sx+1),min(H,y+h+3)
    if left >= right or top >= bottom:
        return
    yy, xx = np.mgrid[top:bottom,left:right]
    ix, iy = (xx+seed)%W,(yy+seed)%H
    n0, n1, n2 = COARSE[iy,ix]-.5,FINE[iy,ix]-.5,STREAKS[iy,ix]-.5
    dx, dy = xx-x, yy-y
    # Elliptical distance on the large lobes, broken by two scales of wind.
    u = dx + h*(.27*n0+.14*n1)
    v = dy + h*(.25*n0+.14*n1+.035*n2)
    density = np.full(dy.shape, -100.)
    count = max(7, int(radius*2/max(3,h)))
    for i in range(count+1):
        f = i/count*2 - 1
        size = (1 - abs(f)**1.7)**.72
        ry = max(1.,h*size*rng.uniform(.54,1.04))
        rx = max(2., ry*rng.uniform(1.35, 2.4) if flat else ry*rng.uniform(.9, 1.6))
        center = h * rng.uniform(-.25, .06)*size
        d = 1 - ((u-f*radius)/rx)**2 - ((v-center)/ry)**2
        density = np.maximum(density, d)
    density = np.minimum(density, .52 - 2*(dy/h) + n2*1.16 + n0*.6)
    edge = np.roll(density, 1, axis=0)
    edge[0] = -1
    sun = np.maximum(0,density-edge)*h
    # Warm glints and a cool, streaked base. Keep the innermost folds
    # darker than the outer gold rim to preserve a strong group silhouette.
    level = .42 - (v/h)*.49 + n0*.38 + n1*.18 + n2*.096
    level += np.maximum(0, 1-density*1.85)*.28*np.clip(sun,0,1)
    level = np.where((edge < 0) & (dy < 0), 1, level)
    shade = paint(level,palette,11)
    present = density > 0
    img = np.array(dst.crop((left,top,right,bottom)))
    img[present,:3] = shade[present]
    img[present,3] = 255
    dst.paste(Image.fromarray(img),(left,top))
    d = ImageDraw.Draw(dst)
    for _ in range(max(3, radius//6)):
        ax = rng.randrange(x-radius, x+radius)
        ay = rng.randrange(y-max(1,h//4), y+max(3,h//3))
        w = rng.randint(3,max(4,radius//4))
        d.line((ax,ay,ax+w,ay),rng.choice(palette[1:4]))


def pine(dst: Image.Image, x: int, y: int, h: int, palette: Palette, seed: int,
         lean: float = 0) -> None:
    """Pinus tabuliformis with broken, horizontal plates of needles."""
    rng = Random(seed)
    d = ImageDraw.Draw(dst)
    ink, shade, leaf, sun = palette
    x0, y0 = x, y
    for i in range(1, 6):
        f = i / 5
        side = (-1 if i % 2 == 0 else 1)
        cx = round(x + f*h*lean + h*.07*side)
        cy = round(y - f*h)
        t = max(1, round(h*.09*(1-f)))
        d.line((x0, y0, cx, cy), ink, width=t)
        if t > 2:
            d.line((x0+t//2, y0, cx+t//2, cy), shade)
            d.line((x0+t//2, y0-3, cx+t//2, cy+4), leaf)
            d.line((x0, y0, cx, cy+2), shade)
        for sign in (side, -side):
            span = round(h*(1.1-f*.65)*rng.uniform(.19, .48))
            tx, ty = cx+sign*span, cy-rng.randint(0, max(1, h//8))
            joint = ((cx+tx)//2,cy+round(h*.026))
            d.line([(cx,cy),joint,(tx,ty)],ink,width=max(1,t//2))
            if t > 2:
                d.line((joint[0],joint[1]-1,tx,ty-1),shade)
            for j in range(5):
                r = max(1, round(h*rng.uniform(.04, .085)))
                px = tx+round((j-2)*r*1.36)
                py = ty+rng.randint(-2*r, -r)
                d.line((tx,ty,px,py),ink)
                d.polygon([(px-r*2,py),(px-r,py-r),(px+r,py-r),(px+r*2,py),
                           (px+r,py+r//2),(px-r,py+r//2)], shade)
                for k in range(r*4):
                    dx = rng.randint(-r*2, r*2)
                    dy = rng.randint(-r-1, 2)
                    ay = py+dy+abs(dx)//3
                    color = rng.choice((leaf, shade, shade, ink)) if dy < 0 else ink
                    d.line((px+dx,ay,px+dx+rng.randint(1,3),ay-1), color)
                    if dy <= -r:
                        d.point((px+dx+1,ay-2), sun if k%3 == 0 else leaf)
                    if dy > 0:
                        d.line((px+dx,ay,px+dx+1,ay+1), ink)
        x0, y0 = cx, cy


def crag(dst: Image.Image, x: int, top: int, width: int, height: int, palette: Palette,
         seed: int, *, flat: float = .12, light: int = 1, drift: float = 0,
         floating: bool = False, trees: Palette | None = None) -> None:
    """Ink-wash cliffs built from irregular, fractured columns of stone.

    Each buttress has a vertical plane, a shadow plane, a rim and a broken
    outline. The silhouette can taper below a floating shrine as well.
    """
    d = ImageDraw.Draw(dst)
    rng = Random(seed)
    ink, shadow, side, lit, ridge, glint = palette
    lo, hi = x-width//2, x+width//2
    columns = []
    tx = lo
    while tx < hi:
        w = rng.randint(max(2, width//25), max(4, width//9))
        v = abs((tx+w/2-x)*2/width)
        incline = max(0, v-flat) / (1-flat)
        depth = height*(.13 if floating else .76)
        y0 = top + round(incline**1.7*depth + rng.uniform(-.02, .055)*height)
        y1 = top + height
        if floating:
            y1 -= round((.74 * min(1,v**1.12) + rng.uniform(.0, .15))*height)
        tx += w
        if y1 <= y0+2:
            continue
        columns.append((tx-w, y0, w, y1))
    if not columns:
        return
    # A continuous core under the projecting stone facets.
    silhouette = [(a, b+1) for a,b,_,_ in columns]
    silhouette += [(a+w+round((end-top)*drift), end) for a,_,w,end in reversed(columns)]
    d.polygon(silhouette, ink)
    for a, b, w, end in columns:
        dx = round((end-b)*drift)
        cut = rng.randint(1, max(1, w//2))
        mid = (b+end)//2 + rng.randint(-(end-b)//4, (end-b)//4)
        side_lit = light*(a-x) > -width*.15
        col = rng.choice((side, lit, side, shadow) if side_lit else (shadow, shadow, ink, side))
        bevel = rng.choice((lit, ridge, ridge) if side_lit else (side, shadow, lit))
        bump = rng.randint(1, max(2,w//2))
        d.polygon([(a-2,b+cut), (a,b), (a+cut,b-bump), (a+w,b+1), (a+w+dx//2+2,mid),
                   (a+w+dx,end-w//2), (a+dx+cut,end), (a-2+dx,end-2)], col)
        edge = a+w if light > 0 else a
        d.polygon([(edge,b+1), (edge-light*cut,b+2), (edge-light*cut+dx//2,mid),
                   (edge+dx,end-1), (edge+dx//2+light*2,mid)], bevel)
        d.polygon([(a,b+1),(a+cut,b-bump),(a+w,b),(a+w-cut,b+bump//2)],bevel)
        d.line((a,b+1, a+cut,b-bump, a+w-1,b), glint if side_lit else lit)
        if side_lit and rng.random() > .48:
            d.line((edge,b+1,edge+dx//5,b+(end-b)//5), ridge)
        # Short facets and streaks provide scale without full-field noise.
        for _ in range(max(4, w+(end-b)//10)):
            y0 = rng.randint(b, end-2)
            x0 = a+rng.randint(0,w)+round((y0-b)*drift)
            y1 = min(end-1, y0+rng.randint(1,max(3,(end-b)//6)))
            tone = rng.choice((col, bevel, shadow, side, ink, col, bevel))
            delta = rng.randint(1, max(2, w//4))
            x1 = x0 + round((y1-y0)*drift) + rng.randint(-2,2)
            d.polygon([(x0,y0), (x0+delta,y0-delta), (x1+1,y1-delta), (x1-1,y1)], tone)
            if rng.random() < .35:
                d.line((x0,y0,x0+light*rng.randint(1,max(2,cut)),y0-1), bevel)
        # Stacks of ledges and vegetation break up the vertical rhythm.
        for i in range((end-b)//30+1):
            by = rng.randint(b,end-1)
            bx = a+round((by-b)*drift)+rng.randint(0,w)
            length = rng.randint(2, max(4,w//2))
            d.polygon([(bx,by+2), (bx+length,by-1), (bx+length+1,by+3),
                       (bx+length-1,by+length+3), (bx+length//2,by+4)], shadow)
            d.line((bx,by+1,bx+length//2,by-1,bx+length,by), side)
            if side_lit:
                d.line((bx+length//2,by-1,bx+length,by), ridge)
                d.point((bx+length,by), glint)
            if trees and rng.random() > .45:
                for _ in range(length+4):
                    xx = bx + rng.randint(-1,length+1)
                    yy = by + rng.randint(-3,1)
                    d.line((xx,yy,xx+2,yy+1), rng.choice(trees[:3]))
                    if yy < by - 1:
                        d.point((xx,yy),trees[3])
        if trees and rng.random() > .44:
            pine(dst, a+w//2, b+1, rng.randint(4, max(6,width//7)), trees, seed+a, rng.uniform(-.55,.55))
        if floating and rng.random() < .35:
            d.line((a+dx+cut,end,a+dx+cut,end+rng.randint(1, height//5)), shadow)


def cascade(dst: Image.Image, flow: Image.Image, x: int, y: int, w: int,
            h: int, palette: Palette, seed: int) -> None:
    rng = Random(seed)
    d, m = ImageDraw.Draw(dst), ImageDraw.Draw(flow)
    base, dark, mid, light, lip = palette
    for tx in range(x, x+w):
        height = round(h*rng.uniform(.66,1.0))
        tone = rng.choice((dark,mid,light,mid,base))
        taper = (tx-x)/max(1, w-1)
        q = min(1, 2 * min(taper,1-taper)+.3)
        bottom = y+round(height*q)
        d.line((tx,y,tx,bottom), tone)
        m.line((tx,y,tx,bottom), rng.randint(120,255))
        d.line((tx,y,tx,y+rng.randint(1,max(2,h//7))), light)
        d.line((tx,y,tx,y+rng.randint(0,3)), lip)
        for _ in range(3):
            ty = rng.randint(y+1,bottom)
            d.line((tx,ty,tx,min(bottom,ty+rng.randint(1,5))), rng.choice(palette[:4]))
    for _ in range(w):
        tx, ty = x+rng.randint(-2,w+2), y+rng.randint(0,max(1,h//2))
        d.point((tx,ty), lip)
        m.point((tx,ty), 175)
    d.line((x-3,y,x+w+2,y), light)


def pavilion(dst: Image.Image, x: int, bottom: int, radius: int, tiers: int,
             palette: Palette, seed: int, lamps: Image.Image | None = None) -> None:
    """Glazed concave roofs with upturned hip ridges, dougong and lattice lights."""
    rng = Random(seed)
    d = ImageDraw.Draw(dst)
    ink, wall, frame, tile, glaze, trim, gold, light = palette
    m = ImageDraw.Draw(lamps) if lamps else None
    y = bottom
    d.rectangle((x-radius*2//3, y-2, x+radius*2//3, y), ink)
    d.line((x-radius*2//3, y-2, x+radius*2//3, y-2), trim)
    for tier in range(tiers):
        r = round(radius * (1-.5*tier/tiers))
        a = round(r*.56)
        h = max(3, round(r*(.405 if tier == 0 else .315)))
        top = y-h-1
        d.rectangle((x-a,top,x+a,y-1), wall)
        gap = max(3, round(r/5))
        for p in range(x-a+1, x+a-1, gap):
            if rng.random() < .75 or abs(x-p) < gap:
                box = (p,top+1, min(x+a-1,p+gap-2), max(top+1,y-3))
                d.rectangle(box, light if abs(x-p) < gap else lerp_rgb(frame,gold,.77))
                if m:
                    m.rectangle(box, rng.randint(145,255))
                if gap > 5:
                    for tx in range(p+2, min(x+a-1, p+gap-1), 2):
                        d.line((tx,top+1,tx,y-3), frame)
                    d.line((p,top+4,p+gap-1,top+4), frame)
                    d.line((p,y-5,p+gap-1,y-5), frame)
            d.line((p-1,top,p-1,y-1), ink)
            if gap > 4:
                d.line((p,top,p,y-1), frame)
                d.line((p-1,top+1,p+3,top+1), trim)
        if h > 5:
            d.line((x-a,top+2,x+a,top+2), ink)
            d.line((x-a,y-3,x+a,y-3), frame)
        if r > 24:
            # Tall open doors with a stepped lintel, rail and gilded columns.
            if tier == 0:
                d.rectangle((x-gap,top+2,x+gap,y-1),ink)
                d.rectangle((x-gap+2,top+5,x+gap-2,y-1),light)
                if m:
                    m.rectangle((x-gap+2,top+5,x+gap-2,y-1),253)
            d.line((x-a-4,top+3,x+a+4,top+3),trim,width=2)
            for sign in (-1,1):
                for k in (gap, a):
                    tx = x+sign*k
                    d.line((tx,top,tx,y-2),frame,width=3)
                    d.line((tx+1,top+2,tx+1,y-3),gold)
                    d.line((tx-2,y-2,tx+2,y-2),ink,width=2)
                    d.line((tx-2,y-3,tx+2,y-3),trim)
                tx = x+sign*(a+5)
                d.line((tx,top,tx,top+9),ink)
                d.ellipse((tx-1,top+4,tx+1,top+7),gold)
                d.point((tx,top+5),light)
            d.rectangle((x-gap+2,top+1,x+gap-2,top+4),wall,outline=ink)
            for i in (-1,0,1):
                d.point((x+i*3,top+3),gold)
        # Sweep the eaves up at the corners; glaze glints on the ridged tiles.
        reach = r*(.40 if tier == 0 else .23)
        ridge = top-round(max(3, r*.45))
        for i in range(-r,r+1):
            f = abs(i/r)
            edge = top-round(f**5*r*.17)
            g = max(0, (abs(i)-reach)/(r-reach))
            crown = min(edge-1, round(ridge+(top-ridge)*.87*(1-(1-g)**1.92)))
            d.line((x+i, crown, x+i, edge), tile)
            if (i+r) % max(2, r//12) == 0 and edge-crown > 2:
                d.line((x+i, crown+1, x+i, edge-1), glaze)
            if r > 22:
                d.line((x+i,edge-2, x+i,edge-1),glaze)
                if (abs(i) + 1) % 3 == 0:
                    d.point((x+i,edge-1),gold)
                if f < .73:
                    d.point((x+i,crown+1),glaze)
            d.point((x+i,crown), trim if i < 0 else gold)
            d.point((x+i,edge), trim)
            d.line((x+i,edge+1,x+i,edge+max(1,r//15)), ink)
            if h > 4 and i % 3 == 0:
                d.point((x+i,edge+1), gold)
        for sign in (-1,1):
            px = x+sign*r
            py = top-round(r*.17)
            d.line((px,py,px+sign*2,py-max(1,r//9)), trim)
            d.point((px+sign*2,py-max(1,r//9)), light)
            tx = x + sign*round(reach)
            d.line((tx,ridge,tx+sign*2,ridge-max(1,r//11)), gold)
            if r > 14:
                d.line((px-sign*3,py+2,px-sign*3,py+max(3,r//6)), ink)
                d.point((px-sign*3,py+max(3,r//6)), light)
                d.line((tx,ridge,tx+sign*max(1,r//12),ridge-1), gold)
            if r > 23:
                d.line((tx,ridge,tx+sign*3,ridge-3,tx+sign*4,ridge-2),trim)
                d.line((tx,ridge+1,x+sign*round(r*.61),top-5,px,py),gold)
                d.line((px-sign*7,py+3,px-sign*3,py+5),trim)
                for i in range(3):
                    d.line((px-sign*(4+i*3),py+i,px-sign*(4+i*3),py+i-2),gold)
        if r > 23:
            d.line((x-round(reach),ridge-1,x+round(reach),ridge-1),gold)
            d.line((x-round(reach*.5),ridge-1,x+round(reach*.5),ridge-1),light)
        y = ridge
    d.line((x,y,x,y-max(2,radius//4)), trim)
    d.point((x,y-max(2,radius//4)), light)
    if radius > 16:
        d.line((x-2,y-1,x+2,y-1), gold)
        d.line((x-1,y-3,x+1,y-3), gold)


def bridge(dst: Image.Image, x0: int, x1: int, y: int, arches: int, palette: Palette) -> None:
    d = ImageDraw.Draw(dst)
    ink, shadow, stone, lit, cap = palette
    span = (x1-x0)/arches
    h = int(span*.55)
    for x in range(x0, x1+1):
        t = ((x-x0)/span)%1
        arch = math.sqrt(max(0,1-(2*t-1)**2))
        base = y+round(h*(1-arch*.76))
        d.line((x,y,x,base), shadow if t < .5 else stone)
        d.line((x,base-2,x,base), ink)
        d.point((x,base-3), lit)
        if t < .07 or t > .92:
            d.line((x,y+3,x,y+h+10), ink)
        if (x-x0)%max(4,round(span/6)) == 0:
            d.line((x,y+1,x,y-4), stone, width=2)
            d.point((x,y-4), cap)
    d.line((x0,y-2,x1,y-2), lit)
    d.line((x0,y,x1,y), cap)
    d.line((x0,y+2,x1,y+2), ink)


def stair(dst: Image.Image, x: int, y: int, narrow: int, wide: int, height: int,
          palette: Palette) -> None:
    d = ImageDraw.Draw(dst)
    dark, shadow, tread, lit, edge = palette
    d.polygon(((x-narrow,y), (x+narrow,y), (x+wide,y+height), (x-wide,y+height)), shadow)
    for i in range(0,height,2):
        r = narrow+round((wide-narrow)*i/height)
        d.line((x-r,y+i,x+r,y+i), tread if i%10 else lit)
        d.line((x-r//3,y+i,x+r//3,y+i), lit)
    for sign in (-1,1):
        d.line((x+sign*narrow,y,x+sign*wide,y+height), dark, width=4)
        d.line((x+sign*narrow,y-2,x+sign*wide,y+height-2), edge)
        for i in range(0,height+1,max(3,height//6)):
            px = x+sign*(narrow+round((wide-narrow)*i/height))
            d.line((px,y+i,px,y+i-5), dark, width=2)
            d.point((px,y+i-5), edge)


def blank() -> Image.Image:
    return Image.new("RGBA", (W, H))


def mask() -> Image.Image:
    return Image.new("L", (W, H))


def materials(flow: Image.Image, lamps: Image.Image, rays: np.ndarray) -> Image.Image:
    return Image.merge("RGB", (flow, lamps, Image.fromarray((stepped(rays)*255).astype(np.uint8))))


PINES = colors("101b2c 183742 2a5955 69977c")
GILT = colors("1c1d30 652d30 b45437 24304a 4c5368 b2794a f7af50 fff4ab")
QUARTZ = colors("1d263d 504457 83718a e99f77 ffd581")
SHAN = colors("131b2c 1d2c41 2a465e 446280 94737a e9ab79")
FALL = colors("314a6a 486989 7398b2 c0d9e1 fff4c0")
CLOUD_LIGHT = colors("b58187 dba58d f8c086 fedd9b fff6ce")
CLOUD_HAZE = colors("796886 998097 c99a95 ecbb90 ffd996")


def mountain_sea(far: Image.Image, palette: Palette, seed: int, center: int,
                 bottom: int, max_height: int) -> None:
    rng = Random(seed)
    for i in range(31):
        x = rng.randrange(-32,W+32)
        ht = round(rng.uniform(.48, 1) * max_height * (.61+.39*min(1,abs(x-center)/235)))
        crag(far,x,bottom-ht,rng.randrange(42,100),ht+50,palette,seed+i,
             light=1 if x < center else -1,drift=rng.uniform(-.15,.18))


def distant_sun(far: Image.Image, x: int, y: int, radius: int, palette: Palette) -> None:
    d = ImageDraw.Draw(far)
    ring, orange, gold, white = palette
    glow(far,x,y,radius*5,radius*4,ring,.63)
    glow(far,x,y,radius*2,radius*2,gold,.52)
    d.ellipse((x-radius,y-radius,x+radius,y+radius), gold, outline=white)
    for dy in range(-radius+2,radius-1):
        dx = round(math.sqrt((radius-1)**2-dy*dy))
        c = lerp_rgb(white,orange,round((dy/radius+1)*4)*.125)
        d.line((x-dx,y+dy,x+dx,y+dy), c)
    rng = Random(x+y)
    for _ in range(radius):
        dx,dy = rng.randint(-radius*2,radius*2),rng.randint(-radius,radius)
        if abs(dx) > radius:
            d.line((x+dx, y+dy, x+dx+rng.randrange(2,16), y+dy), gold)


def front_pines(fg: Image.Image, seed: int) -> None:
    dark = colors("090f1b 101a28 152438 25354b 3c4a56 b46e58")
    pine_colors = colors("07121f 101e2a 24403f 775255")
    for x, y, w, h, tilt in ((-5,126,212,370,.9), (71,250,158,290,-.65),
                             (150,350,146,196,.58), (774,205,129,307,-.7),
                             (713,325,120,178,-.9), (650,388,130,166,.85)):
        crag(fg,x,y,w,h,dark,x+seed,light=(1 if x < W/2 else -1),trees=pine_colors)
        pine(fg,x,y+3,round(w*.51),pine_colors,seed+y,tilt)
    for x,y,w,ht in ((218,394,85,23), (492,429,132,30), (559,406,136,19), (727,337,66,12)):
        cloud(fg,x,y,w,ht,colors("1a2337 273148 584557 915754 c48264"),x+seed)


def sanctum() -> tuple[Image.Image, Image.Image, Image.Image, Image.Image]:
    """A warm sunset over a suspended palace, laid out for a title at left."""
    flow, lamps = mask(), mask()
    # Late light grazes a broken canopy, then passes into a blue mountain sea.
    v = Y/208 + .085*(1-np.abs(X-447)/250)
    v += .032*(noise(11,86,12)-.5) + .018*(noise(12,11,3)-.5)
    rgb = paint(v,colors("272340 443458 7d506b c16b6c fda36c f9c58e ebb294 b78087"))
    rgb = mix(rgb, hex_rgb("2d304e"), stepped((Y-167)/155)*.75)
    far = Image.fromarray(rgb).convert("RGBA")
    d = ImageDraw.Draw(far)
    rng = Random(881)
    for _ in range(98):
        x,y = rng.randrange(0,W), rng.randrange(0,66)
        d.point((x,y),rng.choice(colors("9a6379 b76771 ffdb90")))
    distant_sun(far,517,86,30,colors("ffa968 ffb45d ffed9c fffff1"))
    shades = colors("60455e 764961 945965 cb796b e99e74")
    for x,y,r,h in ((214,9,163,32), (328,29,88,19), (665,24,110,22),
                    (652,55,61,18), (384,33,22,5), (582,12,53,14)):
        cloud(far,x,y,r,h,shades,x*7,flat=True)
    for x,y,r,h in ((335,71,79,9), (336,55,45,3), (610,105,98,8),
                    (560,94,48,5), (482,76,54,4), (550,69,30,2),
                    (319,99,67,5), (425,110,50,5), (656,87,92,8)):
        cloud(far,x,y,r,h,CLOUD_LIGHT,y*13,flat=True)
    # Aerial perspective in three passes: pale peaks, darker crags, then temple.
    mountain_sea(far, colors("795773 88627b 986e86 b3797e f19d7e ffd480"),40,451,230,151)
    haze(far,105,223,hex_rgb("ffcb91"),.85)
    mountain_sea(far, colors("423956 513d5c 5f4c69 775977 c88073 fdb776"),72,438,255,173)
    haze(far,118,262,hex_rgb("ffcf9d"),.76)
    for x,y,w,h in ((237,70,102,213),(279,106,99,162),(295,133,98,132),
                    (375,117,60,127),(630,88,77,185),(602,129,75,151),
                    (538,154,57,132),(689,84,122,220)):
        crag(far,x,y,w,h,SHAN,x,light=(1 if x < 500 else -1),drift=.13 if x < 500 else -.08,trees=PINES)
    for x,y,r,h in ((316,145,85,13), (373,157,63,7), (556,160,100,11), (593,139,48,6)):
        cloud(far,x,y,r,h,CLOUD_HAZE,x,flat=True)
    haze(far,132,268,hex_rgb("ffbe88"),.76)
    # Broken celestial causeway joining the smaller terraces.
    bridge(far,277,335,172,2,QUARTZ)
    bridge(far,346,418,178,2,QUARTZ)
    bridge(far,463,576,171,3,QUARTZ)
    for x,y,w,h,r in ((307,157,83,152,19),(346,177,56,141,13),
                      (570,170,70,110,15),(600,156,42,141,10)):
        crag(far,x,y,w,h,SHAN,x,flat=.54,drift=.05,trees=PINES,light=1 if x<500 else -1)
        pavilion(far,x,y,r,1,GILT,x,lamps)
    crag(far,367,203,72,118,SHAN,71,flat=.4,trees=PINES)
    crag(far,522,215,64,138,SHAN,426,light=-1,trees=PINES)
    cascade(far,flow,316,163,10,120,FALL,19)
    cascade(far,flow,578,173,5,91,FALL,21)
    # The suspended island and its gold-roofed mountain court.
    crag(far,441,149,135,117,SHAN,92,flat=.69,floating=True,trees=PINES)
    crag(far,435,139,83,110,SHAN,327,flat=.74,floating=True)
    cascade(far,flow,399,158,8,121,FALL,13)
    cascade(far,flow,463,154,12,138,FALL,32)
    cascade(far,flow,481,165,4,76,FALL,45)
    for x,y,r,tiers in ((409,148,19,1), (474,148,19,1), (445,138,46,2)):
        pavilion(far,x,y,r,tiers,GILT,x,lamps)
    stair(far,445,138,8,17,33,QUARTZ)
    bridge(far,409,481,172,3,QUARTZ)
    pavilion(far,445,173,16,1,GILT,9,lamps)
    glow(far,445,132,49,36,hex_rgb("ffb54d"),.36)
    glow(far,445,128,12,19,hex_rgb("fffeb9"),.72)
    haze(far,168,292,hex_rgb("ffce9c"),.92)
    haze(far,266,386,hex_rgb("92748d"),.95)
    for x,y,w,h in ((309,238,83,154),(359,285,128,168),(423,333,85,168),
                    (478,286,63,182),(519,266,69,167),(571,218,78,191)):
        crag(far,x,y,w,h,colors("6f5e77 836f83 927285 ab7f84 d39689 f1b282"),x,light=1 if x<430 else -1)
    haze(far,249,342,hex_rgb("c89591"),.77)
    haze(far,313,431,hex_rgb("46395b"),.87)
    # Directional illumination survives low mode and reduced motion.
    rays = sky_rays(stepped((303-Y)/181),422,-22,25,.12)
    rays += sky_rays(stepped((250-Y)/160),482,27,6,-.13)*.62
    lit = mix(np.asarray(far)[:,:,:3], hex_rgb("ffec92"), stepped(rays)*.29)
    far = Image.fromarray(lit).convert("RGBA")

    mid = blank()
    for x,y,r,h in ((165,234,120,45),(237,227,82,29),(336,242,93,22),
                    (458,283,170,34),(538,239,74,17),(659,232,139,39)):
        cloud(mid,x,y,r,h,CLOUD_LIGHT,x)
    crag(mid,178,161,161,292,SHAN,120,trees=PINES)
    crag(mid,664,193,139,283,SHAN,712,light=-1,trees=PINES)
    crag(mid,283,280,141,225,SHAN,219,flat=.5,trees=PINES)
    crag(mid,518,314,96,172,SHAN,234,light=-1,trees=PINES)
    pavilion(mid,270,280,29,1,GILT,4)
    pavilion(mid,512,313,17,1,GILT,8)
    bridge(mid,278,381,316,2,QUARTZ)
    crag(mid,382,312,58,139,SHAN,123,flat=.55,trees=PINES)
    haze(mid,235,368,hex_rgb("aa7c7e"),.67)
    # A column of haze grows cooler where the mist drops below the ridge.
    for x,y,r,h in ((64,347,160,44),(251,344,122,29),(306,381,142,24),
                    (437,358,97,21),(559,372,101,22),(673,327,126,33)):
        cloud(mid,x,y,r,h,CLOUD_HAZE,x)
    haze(mid,295,390,hex_rgb("604659"),.53)
    crag(mid,287,359,148,204,SHAN,456,trees=PINES)
    crag(mid,371,397,117,135,SHAN,24,trees=PINES)
    crag(mid,593,327,176,217,SHAN,657,light=-1,trees=PINES)
    crag(mid,145,235,208,368,SHAN,512,trees=PINES)
    crag(mid,694,288,214,269,SHAN,44,light=-1,trees=PINES)
    haze(mid,346,430,hex_rgb("141428"),.77)
    fg = blank()
    front_pines(fg,34)
    return far,mid,fg,materials(flow,lamps,rays)


def save(name: str, layers: tuple[Image.Image, Image.Image, Image.Image, Image.Image],
         composite: Image.Image | None = None) -> Image.Image:
    OUT.mkdir(parents=True, exist_ok=True)
    PROOF.mkdir(parents=True, exist_ok=True)
    far, mid, fg, ink = layers
    assert far.getchannel("A").getextrema() == (255,255)
    assert mid.size == fg.size
    assert far.width == mid.width == ink.width and far.height <= mid.height
    assert composite is not None or mid.size == far.size == ink.size
    for img, key in zip((far.convert("RGB"),mid,fg,ink), ("far", "mid", "fg", "ink")):
        img.save(OUT / f"{name}_{key}.png", optimize=True)
    comp = composite
    if comp is None:
        comp = far.copy()
        comp.alpha_composite(mid)
        comp.alpha_composite(fg)
    comp.resize((comp.width*2,comp.height*2), Image.Resampling.NEAREST).save(PROOF / f"scene_{name}.png")
    return comp


def crane(frame: int, white: bool) -> Image.Image:
    """Red-crowned crane: overlapping primaries and a long outstretched neck."""
    img = Image.new("RGBA",(64,48))
    d = ImageDraw.Draw(img)
    shadow, body, light = colors("2c2839 dfbcaa fff4d8" if white else "242036 363047 49364e")
    t = frame*math.pi/4
    y = 24+round(math.sin(t)*1.5)
    for side in (-1,1):
        a = t + side*.36
        elbow = (30 + side*3, y-round(math.cos(a)*10)-3)
        tip = (15 + side*7, y-round(16*math.cos(a-.53)))
        if side == 1:
            d.line((24,y,5,y+2),shadow)
            d.line((24,y,8,y+4),shadow)
            d.polygon(((14,y),(23,y-3),(35,y-2),(41,y),(28,y+3)),body)
            d.line((28,y+3,38,y,48,y-3,53,y-3),shadow,width=2)
            d.line((39,y-1,48,y-4,54,y-4),light)
            d.line((52,y-3,62,y-2),shadow)
            d.ellipse((50,y-6,55,y-2),shadow)
            d.line((51,y-6,54,y-6),hex_rgb("da5943") if white else body)
        ex,ey = elbow
        tx,ty = tip
        d.polygon(((24,y),(ex-7,ey+2),(tx,ty),elbow,(34,y)),light if side>0 else body)
        for j in range(4):
            d.line((ex-j-2,ey+2,tx-j,ty+j*2),shadow,width=2)
        d.line((ex,ey,tx+3,ty),light)
    return img


def cloud_scroll() -> Image.Image:
    """Two-tone floating ruyi cloud. The gold edge is one native pixel."""
    img = Image.new("RGBA",(128,48))
    d = ImageDraw.Draw(img)
    deep, amber, gold, rim = colors("b26746 e99951 fcc476 ffe5a3")
    for shift,col in ((3,deep),(1,amber),(0,gold)):
        pts = [(2,28),(21,27),(32,24),(63,23),(78,26),(89,23),(99,20),(119,21),
               (101,22),(94,24),(84,30),(59,32),(47,29),(26,30)]
        d.polygon([(x,y+shift) for x,y in pts],col)
    for x,y,r in ((34,24,7),(44,19,12),(57,21,9),(68,26,6),(99,20,4)):
        d.ellipse((x-r-1,y-r+1,x+r+1,y+r),amber)
        d.ellipse((x-r,y-r,x+r,y+r-2),gold)
        d.arc((x-r,y-r,x+r,y+r),172,330,rim,width=2)
        spiral = []
        for i in range(34):
            radius = r*(1-i/36)*.9
            a = .23*i
            spiral.append((x+round(radius*math.cos(a)),y+round(radius*math.sin(a))))
        d.line(spiral,amber)
        d.line([(px,py-1) for px,py in spiral],rim)
    d.line((5,28,20,27,31,24),rim)
    d.line((75,26,87,24,96,20),rim)
    d.line((109,20,123,19),gold)
    d.line((28,34,48,33,56,35,78,35),gold)
    d.line((64,38,76,38,83,36),amber)
    return img


def koi(frame: int, gold: bool) -> Image.Image:
    """Eight individually bent tails and fin poses on a shared body line."""
    img = Image.new("RGBA",(64,48))
    d = ImageDraw.Draw(img)
    dark, tail, scale, gleam = colors("6e3131 cb6233 f3b050 fbe3ad" if gold else
                                     "0a3e57 327479 68a79d 95d1af")
    a = frame*math.pi/4
    dy = round(math.sin(a)*6)
    dx = round((1-math.cos(a*2))*4)
    d.polygon([(27,24),(10+dx,13+dy),(13+dx,23+dy),(6+dx,35+dy),(21,28)],tail)
    d.line((9+dx,33+dy,22,24,12+dx,16+dy),scale)
    d.polygon([(29,23),(22,12),(40,17),(44,22)],tail)
    d.polygon([(18,25),(33,17),(45,16),(56,21),(60,26),(42,32),(35,32),(26,27)],dark)
    d.polygon([(19,25),(35,18),(44,17),(54,21),(59,26),(42,30),(35,30),(25,26)],scale)
    d.line((34,19,43,17,50,19),gleam,width=2)
    d.line((31,27,38,30,46,28),gleam)
    d.polygon([(47,24),(41,30),(32,34-dy//2),(38,27)],tail)
    d.line((42,25,36,31-dy//2),scale)
    d.ellipse((49,20,54,25),dark)
    d.point((51,21),gleam)
    d.line((58,25,62,25),dark)
    d.point((36,21),gleam)
    return img


def build_life() -> None:
    atlas = Image.new("RGBA",(512,240))
    for frame in range(8):
        atlas.paste(crane(frame,False),(64*frame,0))
        atlas.paste(crane(frame,True),(64*frame,48))
        atlas.paste(koi(frame,False),(64*frame,96))
        atlas.paste(koi(frame,True),(64*frame,144))
    atlas.paste(cloud_scroll(), (0,192))
    # Peach blossoms turn edge-on before showing the pale underside.
    for i in range(6):
        cell = Image.new("RGBA",(16,16))
        d = ImageDraw.Draw(cell)
        k = (2,1,0,1,2,3)[i]
        dark, rose, blush, rim = colors("942e54 d54964 f67789 ffc1bc" if i<3 else
                                      "a63d62 e35a77 ff92a1 fff2d3")
        d.polygon([(3,12),(4,8-k),(10,6-k),(13,7-k),(11,9),(13,9+k),
                   (9,11+k),(5,12)],rose,outline=dark)
        d.line((3,12,6,8-k,11,6-k,13,7-k),rim)
        d.line((4,12,9,9,11,9+k),blush)
        atlas.paste(cell,(128+i*16,192))
    # Chunks of the broken observatory, each with a different light-catching
    # fracture. Packed alongside the petals in the last strip.
    for i in range(6):
        cell = Image.new("RGBA",(48,48))
        d = ImageDraw.Draw(cell)
        rng = Random(i+1479)
        pts = [(24+round((rng.randint(14,21))*math.cos(a*math.pi/4)),
                23+round((rng.randint(11,20))*math.sin(a*math.pi/4))) for a in range(8)]
        ramp = colors("0c0b20 1e193f 373469 674885 ba779d ffce8c")
        d.polygon(pts,ramp[0])
        for j in range(8):
            p,q = pts[j],pts[(j+1)%8]
            color = rng.choice((2,3,3,4)) if j>3 else rng.choice((0,0,1,2))
            d.polygon([p,q,(21+i,18+i)],ramp[color])
            d.line((p,q),ramp[color+1])
            if j>3:
                d.point(p,ramp[-1])
        for _ in range(5):
            tx,ty = rng.randint(11,34),rng.randint(13,30)
            d.line((tx,ty,tx+2,ty-3),rng.choice(ramp[:4]))
        atlas.paste(cell,(224+i*48,192))
    atlas.save(OUT / "life.png",optimize=True)


def altar() -> Image.Image:
    """Hanging bronze dais for the collection. Top centre (144, 26), 250 × 46.

    Cylindrical coordinates keep the fretwork continuous around the front.
    The card and its moving light ring are separate layers in the game.
    """
    bronze = colors("100f1b 1b1a20 33262a 523327 7d4d30 b67835 e7a94b fbd670 fff69b fffff1")
    jade = colors("111826 14282d 223c3c 39615a 75845f c9b471 f7e697")
    y,x = np.mgrid[0:90,0:288]
    q = (x-144)/125
    front = np.sqrt(np.maximum(0,1-q*q))
    depth = np.round(y-26-front*23)
    phi = np.arcsin(np.clip(q,-1,1))
    lit = .87+.11*np.cos(phi*4)+.05*np.sin(phi*17)
    grain = (COARSE[:90,:288]-.5)*.12 + (FINE[:90,:288]-.5)*.11
    speck = (np.random.default_rng(106).random(x.shape)-.5)*.08
    plate = np.interp(depth,
        [-1,0,1,2,3,4,5,6,8,10,17,18,19,22,23,24,26,27,29,32],
        [.8,.84,.99,.72,.59,.36,.25,.51,.26,.13,.20,.47,.34,.19,.09,.47,.24,.11,.31,.06])
    phase = (phi/np.pi*16+.5) % 1
    width = abs(phase-.5)
    deep = (depth>6)&(depth<23)
    plate += grain + speck
    plate[deep] += (np.sin(phi*48)[deep]+1)*.026
    # Meander relief and deep, bevelled column seams.
    u = np.round(width*22)
    v = depth-7
    def fret(z: np.ndarray) -> np.ndarray:
        return (((u<=8)&(z==2)) | ((u==8)&(z>=2)&(z<=12)) | ((u>=2)&(u<=8)&(z==12)) |
                ((u==2)&(z>=6)&(z<=12)) | ((u>=2)&(u<=5)&(z==6)) | ((u==5)&(z>=6)&(z<=9)))

    plate[fret(v-1)] = .34
    plate[fret(v)] = .57
    plate[width>.456] *= .33
    plate[(width>.37)&(width<.414)] += .17
    plate[(width>.41)&(depth<4)] += .10
    plate[(width>.42)&(depth>24)] += .23
    base = paint(plate*lit,bronze,35)
    rim = ((np.abs(q)<=1)&(depth>=-1)&(depth<=29+2*front))
    rim &= (np.abs(q)<.98)|(depth<23)
    rim &= (np.abs(q)<.94)|(depth<26)
    rgba = np.dstack((base,rim.astype(np.uint8)*255))
    # Eight enamel panels and a gilt trigram ring on the sloping top.
    py = (y-26)/23
    radius = np.hypot(q,py)
    face = radius<=1
    angle = np.arctan2(py,q)
    bands = np.interp(radius,
        [0,.17,.19,.21,.25,.27,.30,.38,.40,.43,.49,.51,.56,.61,.62,.70,.73,.75,
         .79,.81,.83,.90,.92,.94,.96,.99,1],
        [1,.73,.98,.72,.9,.57,.76,.61,1,.62,.75,.92,.62,.49,.88,.71,.94,.43,
         .38,.8,.45,.31,.32,.79,.62,.26,.76])
    t = np.floor(angle*4/np.pi+.5).astype(int)%8
    seg = np.abs(np.mod(angle*4/np.pi+.5,1)-.5)
    trigram = np.take(XIANTIAN,t)
    for k in range(3):
        ring = (np.abs(radius-(.54+k*.065))<.021)&(seg<.32)
        bands[ring&(((trigram >> k)&1==1)|(seg>.06))]=.92
    bands[(radius>.42)&(radius<.78)&(seg>.477)] = .24
    bands[(radius>.44)&(radius<.78)&(seg>.423)&(seg<=.46)] = .85
    bands[(radius>.84)&(np.abs(np.sin(angle*24))<.14)] = .24
    enamel = (radius>.77)&(radius<.925)&(seg<.406)
    value = bands + grain + speck + np.maximum(0,1-radius*2)*.07
    value -= np.where((radius>.45)&(radius<.75)&(bands<.85), .21, 0)
    metal = paint(value,bronze,42)
    tint = paint(value,jade,26)
    metal[enamel] = tint[enamel]
    rgba[face,:3] = metal[face]
    rgba[face,3] = 255
    rgba[rgba[:,:,3]==0] = 0
    img = Image.fromarray(rgba)
    d = ImageDraw.Draw(img)
    ink, deep, rust, brass, gold, light, white = [bronze[i] for i in (0,2,4,5,6,7,9)]
    # Symmetrical taotie clasp suspended from the front rail.
    for side in (-1,1):
        def p(*xy: int) -> list[tuple[int,int]]:
            return [(144+side*dx,dy) for dx,dy in zip(xy[::2],xy[1::2])]
        d.polygon(p(0,48,39,47,40,59,34,64,33,78,16,78,10,84,0,86),deep,outline=ink)
        d.line(p(0,49,37,48,38,58,32,63,31,76,13,76,9,82,0,83),brass,width=3)
        d.line(p(0,48,37,47,39,57,34,61),gold)
        d.line(p(0,52,32,51,32,58,27,63,11,63,6,58,6,52),rust,width=3)
        d.line(p(6,52,33,51,32,58,27,62,13,62,8,58),gold)
        d.line(p(10,54,28,54,25,58,16,58,14,56,19,56),brass,width=2)
        d.line(p(11,54,28,53),light)
        d.line(p(11,60,16,60,17,61),light)
        d.line(p(9,66,17,70,26,70,26,65,21,65,21,68),rust,width=2)
        d.line(p(8,64,17,69,25,69,25,64,22,64),gold)
        d.line(p(29,64,28,73,12,73,9,69,7,71,8,75,0,79),brass,width=2)
        d.line(p(11,74,6,70,0,70),light)
        d.line(p(6,52,6,60,1,68,1,76),rust,width=3)
        d.line(p(5,53,5,60,0,67,0,74),gold)
        d.line(p(36,45,36,50,39,51),light)
        d.line(p(7,50,11,50,15,49,32,49),light)
        d.line(p(12,51,25,51),white)
        d.line(p(16,55,25,55,23,57),gold)
        d.line(p(12,54,17,59,24,59),light)
        d.line(p(10,63,19,63,25,65),ink)
        d.line(p(32,62,32,72,23,73),gold)
        d.line(p(38,50,37,57,33,60),white)
        d.line(p(7,68,8,75,4,81,1,81),gold,width=2)
        d.line(p(12,68,13,75,10,78),rust)
        d.line(p(7,69,7,74,4,78),light)
        d.line(p(14,76,30,76),rust)
        # Pair of carved dragon handles. Keep their inside edges clear of the card.
        d.polygon(p(114,19,107,10,115,13,116,6,121,11,130,9,140,15,142,22,
                    135,24,132,19,128,20,130,25,134,31,133,39,122,45,117,35),
                  deep,outline=ink)
        d.line(p(119,34,124,30,127,30,131,35,127,40,124,35,126,34),brass,width=2)
        d.line(p(120,33,124,29,128,30,131,33),light)
        d.line(p(113,14,120,17,127,12,134,13,140,18,139,21,135,20),gold,width=2)
        d.line(p(114,10,122,14,129,10,135,13),light)
        d.line(p(116,7,122,17,123,21,120,25,125,27),brass,width=2)
        d.line(p(118,17,122,18,132,15,137,18),rust,width=2)
        d.line(p(124,18,128,16),white)
        d.line(p(126,19,129,24,135,24),gold)
        d.line(p(118,17,117,24,124,28,127,26),gold)
        d.line(p(120,17,120,21,122,23,125,22),rust)
        d.line(p(119,28,124,26,130,29,132,35),brass)
        d.line(p(126,18,130,18,134,16),gold)
        d.line(p(127,35,126,37,124,36),light)
    d.polygon([(144,48),(150,55),(144,64),(138,55)],brass,outline=gold)
    d.polygon([(144,51),(147,55),(144,60),(141,55)],jade[3],outline=ink)
    d.line((142,55,144,52,146,55),hex_rgb("7bf8c8"))
    d.point((143,54),white)
    # Upper rim light and lower cast shadow on the projecting clasp.
    pixels = np.array(img)
    relief = np.abs(x-144) < np.interp(y,[47,55,66,76,79,85],[35,38,34,32,12,5])
    relief &= (y>=47)&(y<=85)&(pixels[:,:,3]>0)
    relief_shade = np.interp(y,[47,51,56,58,64,69,77,85],[1.18,1.46,1.22,.97,1.03,.84,.68,.58])
    relief_shade += .15*np.cos((x-144)*.25)+grain+speck
    pixels[relief,:3] = np.clip(pixels[relief,:3]*relief_shade[relief,None],0,255)
    img = Image.fromarray(pixels)
    return img
