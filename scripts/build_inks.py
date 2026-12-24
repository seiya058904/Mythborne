"""Bake the small, repeatedly used pigment fields. Dynamic light, portrait,
foil, stroke, masks and parallax are still independent layers at runtime."""
from pathlib import Path
import numpy as np
from PIL import Image
from build_enamel import X, Y, ramp

OUT = Path(__file__).resolve().parents[1]/'public'/'assets'/'ui'/'inks.png'


def paint(color, alpha):
    item = np.empty((*X.shape, 4), dtype='uint8')
    item[..., :3] = list(bytes.fromhex(color))
    item[..., 3] = np.rint(alpha.clip(0, 1)*255)
    return item


def cross_light():
    axial = np.maximum(1-np.hypot(X/.021, Y/.464), 1-np.hypot(X/.471, Y/.031))
    core = np.maximum(0, 1-np.hypot(X, Y)*2.32)**2
    lit = np.maximum(core, axial)
    color = paint('ffa521', lit**.8)
    color[..., 1] = 168+np.round(lit*87)
    color[..., 2] = 31+np.round(lit**2*224)
    return color


def dawn(rgb, base):
    hue = np.array(list(bytes.fromhex(base)))
    deep = np.round(hue*.47 + np.array([6,6,31])*.53).astype('uint8').tobytes().hex()
    color = ramp(90, f'10:{base} 55:{deep}')
    a = np.maximum(0,1-np.hypot((X+.27)/.435, Y/.695))[..., None]
    color[...,:3] = color[...,:3]*(1-a) + np.array(list(bytes.fromhex(rgb)))*a
    return color


def planes():
    foil = '0:ffe4b900 23:fdd667 33:fffdeb 45:87ffff 57:f6b34b 74:ffe67e 100:ffe4b900'
    return [
        # 0. Scroll and vertical shadows
        [
            paint('75edd7', 1-np.hypot(X*1.97,Y*1.97)),
            paint('ffa387', 1-np.hypot(X*1.97,Y*1.97)),
            ramp(90,'0:75edd700 76:75edd7 100:fffdd8'),
            ramp(90,'0:ffa38700 76:ffa387 100:fffdd8'),
            ramp(180,'0:01040e33 18:040611ad 48:070512df 85:030817bd 100:03061342'),
            ramp(90,'0:08121700 24:081217eb 76:081217eb 100:08121700'),
        ],
        # 1. Paper, outer stroke, foil aperture, figure, sides, avatar
        [
            ramp(175,'14:00000000 26:000000bb 39:000000 66:000000 85:00000000',3.38),
            ramp(180,'0:00000000 8:000000 18:00000000 84:00000000 96:000000 100:00000000'),
            ramp(180,'8:00000000 19:000000 41:00000000 60:00000000 81:000000 96:00000000'),
            ramp(175,'61:000000 80:000000bb 94:00000000',.82),
            ramp(90,'0:00000000 8:000000 92:000000 100:00000000'),
            ramp(175,'68:000000 83:000000dd 95:00000000',.88),
        ],
        # 2. Metal, wood, earth, water, fire, thunder
        [
            dawn('f3d06b','9e3821'), dawn('58d68d','126152'), dawn('d49a5a','8b4c19'),
            dawn('4db8ff','175895'), dawn('ff6b4a','b12619'), dawn('a5c8ff','492186')
        ],
        # 3. The grip flare, moving iridescence, word shadow, text gold, divider, leaf
        [
            cross_light(),
            ramp(119,'18:bb97ff00 35:9afff8 46:fffaac 49:c8aeff 79:ffcc9200',5),
            ramp(None,'4:180914c4 42:170b1166 70:170b1100'),
            ramp(162,'22:fff7ca 58:ffce62 66:fff0a2 90:ee9939',1),
            ramp(90,'0:f9b74d00 24:f9b74d 62:fff99d 100:fff99d00'),
            ramp(141,'0:ffb021 45:fffbd0 100:c88426',1)
        ],
        # 4. Second title, pearl, handheld reading and awakening divider
        [
            ramp(90,'0:13051200 22:130512db 78:140a15d1 100:140a1500'),
            paint('fff5ba',np.maximum(0,1-np.abs(np.hypot(X,Y)-.352)*58) +
                  (np.sin(9*np.arctan2(Y,X))>.89)*np.maximum(0,1-np.abs(np.hypot(X,Y)-.333)*10)),
            ramp(None,'18:120909ed 82:12090900'),
            ramp(100,'0:210d1300 14:210d13c4 63:230b11b8 93:230b1100'),
            ramp(180,'0:00000000 21:000000 78:000000 100:00000000'),
            ramp(118,foil,12)
        ],
        # 5. Repeated impact captions and mask for the travelling glint
        [
            ramp(90,'0:200c0b00 12:200c0bdb 88:200c0bdb 100:200c0b00'),
            ramp(90,'0:0a283f00 16:0a283fee 84:0a283fee 100:0a283f00'),
            ramp(90,'0:080e1900 10:080e19e6 90:080e19e6 100:080e1900'),
            ramp(90,'0:2d0c4400 12:2d0c44e6 88:2d0c44e6 100:2d0c4400'),
            ramp(90,'0:00000000 17:000000'),
            ramp(90,'0:ffef9800 50:ffef98 100:ffef9800'),
        ]
    ]


if __name__ == '__main__':
    rows = [np.concatenate([np.pad(tile, ((2,2),(4,4),(0,0)), mode='edge')
                            for tile in row], axis=1) for row in planes()]
    Image.fromarray(np.concatenate(rows, axis=0)).save(OUT,optimize=True)
