"""Small atlas of battle enamels for the HUD and results view.

The browser composites the original ramps at their layout size. Drawing them as
textures avoids a series of costly cold gradient pipelines when the full party
first appears. Rows correspond to the background positions in battleHud.css.
"""
from __future__ import annotations

from pathlib import Path
import math

import numpy as np
from PIL import Image

OUT=Path(__file__).resolve().parents[1]/'public'/'assets'/'ui'/'enamel.png'
WIDTH,HEIGHT=192,96
X,Y=np.meshgrid((np.arange(WIDTH)+.5)/WIDTH-.5,(np.arange(HEIGHT)+.5)/HEIGHT-.5)


def ramp(angle, stops, aspect=2.0):
    """Premultiplied sRGB stops. Angles follow CSS, None is a centered halo."""
    if angle is None:
        t=np.hypot(X,Y)*math.sqrt(2)
    else:
        dx=math.sin(math.radians(angle))*aspect
        dy=-math.cos(math.radians(angle))
        t=(X*dx+Y*dy)/(abs(dx)+abs(dy))+.5
    offsets=[]
    colors=[]
    for pair in stops.split():
        p,hexcolor=pair.split(':')
        offsets.append(float(p)/100)
        raw=bytes.fromhex(hexcolor+('ff' if len(hexcolor)==6 else ''))
        colors.append([*raw])
    rgba=np.array(colors,dtype=float)
    rgba[:,:3]*=rgba[:,3:]/255
    result=np.stack([np.interp(t,offsets,v) for v in rgba.T],axis=-1)
    result[:,:,:3]*=255/np.maximum(1,result[:,:,3:])
    return result.round().clip(0,255).astype('uint8')


def tile():
    return [
        # HP, rage, boss, second boss and full rage glint
        [
            ramp(180,'0:cbfff2 22:46e7b7 75:149a7e 100:095d52'),
            ramp(180,'0:ffdbc0 22:ff7157 72:cc332c 100:792520'),
            ramp(180,'0:fff6b9 54:ffb832 100:cf6f0f'),
            ramp(180,'0:ffa564 39:ed5843 78:c13634 100:862b26'),
            ramp(180,'0:ffabbc 38:ea4f6d 100:91213c'),
            ramp(105,'25:fffefa00 50:fffefa 65:fffefa00',20),
        ],
        # Unit plate and chase, warning chase, visible enemy intent, anchor and side plate
        [
            ramp(180,'0:0d2424ed 55:041213'),
            ramp(135,'0:7e441a 13:ffe28c 23:885324 56:b18242 90:ffe28c 100:714214',3.1),
            ramp(135,'0:7e441a 13:ff7856 23:885324 56:b18242 90:ff7856 100:714214',3.1),
            ramp(180,'0:5d2922 100:3a1714'),
            ramp(180,'0:ffe6a8 100:edb953'),
            ramp(90,'0:050f15e8 100:061921c9'),
        ],
        # Speed, auto, pressed speed, opening seal
        [
            ramp(180,'0:153132 100:0b191c'),
            ramp(128,'0:916331 16:ffeeb0 45:a3814d 82:eac676 100:855120',1.65),
            ramp(180,'0:306652 100:143934'),
            ramp(130,'0:e4cf8b 50:4bb8a0 100:f6d492'),
            ramp(178,'0:fff8bb 43:ffd382 100:ca853c'),
            ramp(None,'0:8c1e09 19:8e260d9e 57:8e260d00'),
        ],
        # Wings, deck counters, short-screen captions
        [
            ramp(96,'0:041316d9 69:102526da 100:03181ac2',2.8),
            ramp(-96,'0:1b0e11e6 69:331c20d3 100:0b1518d9',2.8),
            ramp(90,'0:05131300 8:051313ed 92:051313ed 100:05131300'),
            ramp(90,'0:040f1500 12:040f15e3 88:040f15e3 100:040f1500'),
            ramp(180,'0:133232e8 100:061617f7'),
            ramp(180,'0:4f2420eb 100:240f15fa'),
        ],
        # Vignette, top and bottom shades, card highlights in three grades
        [
            ramp(180,'0:06131a73 14:06131a00 81:06101200 100:06101238'),
            ramp(180,'0:07151df2 75:0f2024ab 100:0f202400'),
            ramp(180,'0:030f1600 71:030f16b8 100:061216dd'),
            ramp(111,'31:ffeca400 44:ffeca434 49:fff3d498 53:fff5cd26 67:fff5cd00',.74),
            ramp(116,'25:ffe5ac00 43:ffe5ac1c 48:fff5c04a 62:fff5c000 68:fffdcc14 72:fffdcc00',.74),
            ramp(116,'21:e5eff300 31:e5eff322 38:e697fd36 43:a8fff144 47:fff9cd60 50:ffdb9e37 56:fa9dcb1e 64:fa9dcb00',.74),
        ],
        # Target and card controls, result title, metallic meter, celebration light
        [
            ramp(90,'0:190e0900 18:190e09ed 82:190e09ed 100:190e0900'),
            ramp(130,'0:fff9b9 50:f8c662 100:b46d2e',1),
            ramp(90,'0:be712e 20:ffeb9a 49:fff0b9 84:f4c571 100:ba641c'),
            ramp(108,'0:562116 33:a2381c 89:62201b',6),
            ramp(180,'0:ffffff82 45:ffffff00 100:22150480'),
            ramp(110,'18:ffd78000 45:ffd78061 50:fff4be8a 75:fff4be00',4),
        ],
    ]


def victory_light():
    """Phoenix and lotus coronas. The sparks stay separate animated elements."""
    sheet=Image.new('RGBA',(1024,512))
    y,x=np.mgrid[-512:512,-512:512]+.5
    r=np.hypot(x,y)*math.sqrt(2)/1024
    angle=np.arctan2(x,-y)
    # Twenty-six regular rays, each with a narrow highlight and a softer side.
    t=(angle*26/math.tau-.71+.5)%1-.5
    shafts=(1-np.abs(t)/np.where(t<0,.08,.16)).clip(0,1)
    shafts*=.88+.12*np.cos(angle*5)
    glint=(1-np.abs(t-.37)/.028).clip(0,1)*.34
    top=np.maximum(shafts,glint)
    core=(1-r/.58).clip(0,1)
    alpha=top+core*(1-top)
    falloff=(1-r/.68).clip(0,1)
    def coverage(channel):
        layer=Image.fromarray(channel.astype('float32'))
        return np.asarray(layer.resize((512,512),Image.Resampling.LANCZOS)).clip(0,1)
    # Preserve smooth transparency but avoid encoding near-invisible colour
    # noise in the antialiased edges of the spokes.
    mask=coverage(alpha*falloff)
    ratio=coverage(top*falloff)/np.maximum(1e-6,mask)
    weight=(np.minimum(1,ratio)*12).round()[:,:,None]/12
    for i,(light,glow) in enumerate([('ffdf74','f26c19'),('d6ffff','49b9fb')]):
        bright,deep=(np.array(list(bytes.fromhex(c))) for c in (light,glow))
        data=np.empty((*mask.shape,4),dtype='uint8')
        data[:,:,:3]=(bright*weight+deep*(1-weight)).round()
        # Display opacity is .45, so 128 alpha steps stay under one code
        # value per step even over a full-contrast backdrop.
        data[:,:,3]=(mask*127).round()*2
        data[data[:,:,3]==0]=0
        sheet.paste(Image.fromarray(data),(512*i,0))
    return sheet


if __name__=='__main__':
    # Each 200 x 100 cell is 96% paint plus a 2% extruded edge on all sides.
    # Thus the CSS size is 625% and the positions are (2 + 100*n) / 504.
    rows=[[np.pad(a,((2,2),(4,4),(0,0)),mode='edge') for a in row] for row in tile()]
    result=np.concatenate([np.concatenate(row,axis=1) for row in rows],axis=0)
    Image.fromarray(result).save(OUT,optimize=True)
    victory_light().save(OUT.with_name('crest.png'),optimize=True)
