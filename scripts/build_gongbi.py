"""Original 192 x 224 pixel portraits: opaque pigment and a four-channel material map.

Bézier centerlines are walked directly on the final pixel grid. No resampling,
font, antialiasing, external illustrations or raster reference is an input.
"""
import math
import random
from contextlib import contextmanager
from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw

W, H = 192, 224
Y, X = np.indices((H, W))
INK = '120f1e'
ONYX = '0d0e18 191725 282331 403443 635262 8e7372 d59471'.split()
SABLE = '100e18 201a22 32242a 513234 774747 a75d45 e68c51'.split()
SKIN = '43202f 8b3938 c36047 e9895a ffb878 ffdb9d fff0c1'.split()
FAIR = '562134 9f3e44 cd6659 e99478 ffb79a ffdbb4 fff0cc'.split()
CARMINE = '250f21 510e23 890f22 b61b20 e73327 ff6231 ffa445'.split()
GOLD = '311623 662919 a6571f da8d2b ffb940 ffdb69 fff4b2'.split()
STEEL = '111327 202237 303750 495975 778bb0 adc7e5 ecffff'.split()
MOON = '1b1d38 30375e 4a628a 708eab 9ebdd5 d1e4f0 fff9dc'.split()
IVORY = '29172b 5e3642 936159 c88f68 eab684 ffdea8 fff6d6'.split()
FLAME = '590820 a41015 e5250c ff570b ff990e ffd242 fffbad'.split()
MINT = '09202c 073441 07535b 0a7775 12b799 4ee7b6 b7ffdb'.split()

# Red = metallic, green = foil, blue = emissive. A >= 204 on the nearest
# weapon layer, A <= 89 in the landscape. Adjacent depth cuts matter at tilt.
PAPER = (0, 0, 0, 24)
SKY = (0, 18, 22, 38)
GLOW = (0, 45, 126, 42)
SILK = (0, 34, 0, 144)
FUR = (0, 0, 0, 149)
FACE = (0, 0, 0, 167)
MAIL = (111, 29, 0, 158)
GILT = (171, 28, 16, 168)
GEM = (65, 170, 72, 169)
RAY = (12, 95, 191, 153)


@lru_cache(maxsize=4096)
def rgb(c):
    return tuple(bytes.fromhex(c)) if isinstance(c, str) else c


def tint(a, b, t):
    return tuple(round(x + (y-x)*t) for x, y in zip(rgb(a), rgb(b)))


def polar(x, y, a, r):
    return round(x+math.cos(a)*r), round(y+math.sin(a)*r)


def points(path):
    """Point pairs, Q control end, C control control end. No implicit smoothing."""
    if not isinstance(path, str):
        return path
    stream = iter(path.split())
    out = []
    for token in stream:
        if token not in ['Q', 'C']:
            out.append((float(token), float(next(stream))))
            continue
        a, b = out[-1]
        c, d = float(next(stream)), float(next(stream))
        e, f = float(next(stream)), float(next(stream))
        g, h = (float(next(stream)), float(next(stream))) if token == 'C' else (e, f)
        dist = abs(a-c) + abs(b-d) + abs(c-e) + abs(d-f) + abs(e-g) + abs(f-h)
        steps = max(4, min(48, int(3*math.sqrt(dist))))
        for j in range(1, steps+1):
            t = j/steps
            s = 1-t
            if token == 'Q':
                out.append((s*s*a+2*t*s*c+t*t*e, s*s*b+2*t*s*d+t*t*f))
            else:
                out.append((s**3*a+3*t*s*s*c+3*s*t*t*e+t**3*g,
                            s**3*b+3*t*s*s*d+3*s*t*t*f+t**3*h))
    return out


class Scroll:
    def __init__(self, seed, bg, focus=(106, 81), radius=138):
        self.rng = random.Random(seed)
        self.relief = False
        self.transform = 1, 0, 0, 1, 0, 0
        self.mat = PAPER
        d = np.hypot(X-focus[0], Y-focus[1]) / radius
        v = np.clip(d, 0, .9999)*(len(bg)-1)
        v = np.floor(v*10)/10
        axis = np.arange(len(bg))
        c = np.array([rgb(p) for p in bg])
        col = np.stack([np.interp(v, axis, u) for u in c.T], axis=2)
        self.image = Image.fromarray(col.astype('uint8')).convert('RGBA')
        self.mask = Image.new('RGBA', (W, H), PAPER)
        self.color = ImageDraw.Draw(self.image)
        self.depth = ImageDraw.Draw(self.mask)

    @contextmanager
    def at(self, x, y, k=1, angle=0, sign=1):
        """Stack a local joint transform. The source coordinates stay editable."""
        a, b, c, d, u, v = before = self.transform
        co, si = k*math.cos(angle), k*math.sin(angle)
        self.transform = (a*co*sign+b*si*sign, b*co-a*si,
                          c*co*sign+d*si*sign, d*co-c*si, u+a*x+b*y, v+c*x+d*y)
        try:
            yield
        finally:
            self.transform = before

    def xy(self, x, y):
        a, b, c, d, u, v = self.transform
        return round(a*x+b*y+u), round(c*x+d*y+v)

    def width(self, w):
        return max(1, round(w*math.hypot(*self.transform[:2])))

    def layer(self, ink):
        return (*ink[:3], 235) if self.relief else ink

    def p(self, c, path, edge=None, w=1):
        pts = [self.xy(*pt) for pt in points(path)]
        self.color.polygon(pts, rgb(c))
        self.depth.polygon(pts, self.layer(self.mat))
        if edge:
            self.color.line(pts+[pts[0]], rgb(edge), self.width(w), joint='curve')
            self.depth.line(pts+[pts[0]], self.layer(self.mat
                            if self.mat[0] < 20 else (12, 0, 0, self.mat[3])), self.width(w), joint='curve')

    def l(self, c, path, w=1):
        pts = [self.xy(*pt) for pt in points(path)]
        self.color.line(pts, rgb(c), self.width(w), joint='curve')
        self.depth.line(pts, self.layer(self.mat), self.width(w), joint='curve')

    def o(self, c, x, y, r, h=None, edge=None, w=1):
        """Axis-aligned roundels, even in rotated spaces."""
        x, y = self.xy(x, y)
        r, h = self.width(r), self.width(r if h is None else h)
        bb = x-r, y-h, x+r, y+h
        self.color.ellipse(bb, rgb(c), rgb(edge), self.width(w))
        m = self.layer(self.mat)
        self.depth.ellipse(bb, m if c else None, m if edge else None, self.width(w))

    def dot(self, c, x, y):
        pt = self.xy(x, y)
        self.color.point(pt, rgb(c))
        self.depth.point(pt, self.layer(self.mat))

    def rim(self, inks, path, w=4):
        for i, ink in enumerate(inks):
            self.l(ink, path, max(1, w-i*2))

    def bead(self, x, y, r=3, tones=GOLD):
        m = self.mat
        self.mat = GILT if tones is GOLD else GEM
        self.o(tones[2], x, y, r, r, tones[0])
        self.o(tones[4], x, y, max(1, r-1))
        if r > 2:
            self.o(tones[5], x, y-r*.25, r*.61)
        self.l(tones[6], [(x-r//2, y), (x, y-r//2)], 1 if r <= 3 else 2)
        self.dot('fff8db', x-r//3, y-r//3)
        self.mat = m

    def flecks(self, colors, n, rect=(0, 0, W, H), dx=1, dy=-2):
        x0, y0, x1, y1 = rect
        for _ in range(n):
            x = self.rng.randrange(x0, x1)
            y = self.rng.randrange(y0, y1)
            c = self.rng.choice(colors)
            if self.rng.random() < .7:
                self.dot(c, x, y)
            else:
                self.l(c, [(x, y), (x+dx, y+dy)])

    def finish(self, seed=42, shade=(9, 6, 6)):
        # Subtle paper fibres in landscape and plain silk. Leave edges, eyes
        # and the flat-shaded facets of jewels on their chosen palette steps.
        col = np.array(self.image, dtype=float)[:, :, :3]
        mask = np.asarray(self.mask)
        noise = np.random.default_rng(seed).normal(0, 1.8, (H, W))
        noise *= np.where(mask[:, :, 3] < 90, 1, .39)
        noise = np.round(noise)
        border = np.minimum(np.minimum(X, W-X), np.minimum(Y, H-Y))
        shade_weight = np.clip(1-border/21, 0, 1)
        col = col + noise[:, :, None] - shade_weight[:, :, None]*np.array(shade)
        return Image.fromarray(np.clip(col, 0, 255).astype('uint8')).convert('RGBA'), self.mask


def aureole(s, x, y, r, tones, segments=12):
    """Concentric seal with alternating short strokes and petal-shaped stops."""
    s.mat = SKY
    for offset, i in [(0, 1), (-3, 3), (-4, 2), (-13, 3), (-15, 2)]:
        s.o(None, x, y, r+offset, edge=tones[i])
    for j in range(segments*10):
        a = math.tau*j/(segments*10)
        start = r-6
        if j % 10 == 0:
            with s.at(x, y, 1, a):
                s.p(tones[1], [(r-20, 0), (r-8, 3), (r+5, 0), (r-8, -3)], tones[3])
                s.dot(tones[3], r-7, 0)
        elif j % 10 not in (1, 9):
            s.l(tones[2], [polar(x, y, a, start), polar(x, y, a, start-(5 if j % 5 == 0 else 2))])


def spark(s, x, y, c, r=4, sign=1):
    with s.at(x, y, r/5, .21*sign):
        s.p(c, '0 -7 1 -1 5 0 1 1 0 7 -1 1 -5 0 -1 -1')


def plume(s, x, y, k=1, angle=0, sign=1, ramp=FLAME):
    """Tapered double tongues of fire. The open forks leave slivers of sky."""
    with s.at(x, y, k, angle, sign):
        s.p(ramp[2], '-2 3 Q -18 -2 -10 -17 Q -8 -10 -5 -10 C -8 -32 10 -28 6 -45 C 19 -31 1 -24 7 -17 Q 12 -16 13 -25 Q 19 -14 10 -6 5 1')
        s.p(ramp[3], '-3 2 Q -13 -1 -11 -12 Q -8 -6 -3 -8 C -7 -15 6 -26 8 -34 Q 8 -26 4 -23 Q -1 -16 7 -12 12 -16 Q 12 -5 4 0')
        s.p(ramp[4], '-3 1 Q -10 -5 -8 -7 Q -5 -3 -1 -6 Q -5 -12 4 -20 Q 0 -11 6 -10 Q 8 -8 7 -6 10 -9 Q 9 -2 3 1')
        s.p(ramp[5], '-2 0 Q -6 -1 -6 -5 Q -2 -1 -1 -6 1 -12 Q 1 -8 4 -7 Q 6 1 1 1')
        s.p(ramp[6], '-3 2 Q 1 1 1 -6 Q 5 1 3 2')
        s.l(ramp[4], '9 -32 4 -26 1 -25')
        s.l(ramp[3], '-7 -18 -7 -23 -3 -26')


def youthful_face(s):
    """Rightward three-quarter view. Eye corners, cheek and chin share a tilt."""
    p, l, o, f = s.p, s.l, s.o, FAIR
    s.mat = FACE
    p(f[2], '67 59 Q 70 21 115 30 Q 140 29 144 57 142 76 Q 145 85 140 91 127 104 Q 124 107 117 105 94 97 84 94 73 85', INK, 2)
    p(f[3], '73 67 80 44 Q 120 30 141 55 140 73 143 83 139 91 125 104 108 98 86 86')
    p(f[4], '91 56 105 44 131 45 140 58 140 77 143 81 141 88 128 101 104 95 94 85')
    p(f[5], '106 52 120 37 135 47 140 61 139 72 142 82 139 90 128 99 114 96 101 84 98 75')
    p(f[4], '115 72 127 72 130 82 123 87 114 86 117 82')
    p(f[6], '120 47 136 53 137 58 131 61 128 66 121 60 107 56')
    p(f[6], '132 78 139 77 141 83 137 87 131 85 129 81')
    p(f[3], '125 73 130 77 133 83 129 85 127 83 129 82')
    l(f[2], '129 84 131 84')
    l(f[6], '131 78 133 82 132 83')
    p(f[3], '93 59 104 59 122 69 113 68 102 67 96 71')
    p(f[3], '131 69 135 63 141 59 140 67')
    # Near eye. The deep upper lash stays connected at 1:2 reduction.
    p(f[2], '97 67 104 66 119 72 121 77 114 81 104 79 98 73')
    p('fff7de', '99 69 109 69 119 74 119 78 113 79 106 78 103 76')
    o('3b1826', 112, 74, 5, 5)
    p('b92d16', '109 75 116 74 115 78 112 79 110 78')
    o(INK, 113, 73, 2, 3)
    l('ffd24c', '112 78 114 77')
    l('fffde7', '110 71 110 72', 2)
    p(INK, '95 65 100 67 97 63 103 66 Q 109 65 120 73 118 75 111 70 103 69 102 75')
    l(INK, '117 74 119 76')
    p(INK, '92 56 Q 100 56 109 59 Q 117 64 123 67 122 70 111 65 103 61')
    p(INK, '131 67 Q 134 62 143 57 143 61 132 70')
    p(INK, '132 74 137 67 142 64 140 69 140 71 138 77 133 77')
    p('fffae2', '133 74 137 70 139 72 137 76 134 76')
    o('381321', 138, 72, 2, 4)
    l('de4b21', '137 75 138 75')
    s.dot('fffde0', 137, 71)
    # Chin and expression, subtle warm underlight in the right cheek.
    l(f[6], '140 84 138 89 129 98')
    p(f[3], '115 88 121 90 128 90 131 89 128 93 122 93')
    l('621b27', '115 88 119 90 Q 125 89 129 91', 2)
    l(f[6], '120 93 124 94')
    l(f[6], '127 101 131 98')
    p(f[2], '104 82 112 82 108 84')
    l(f[3], '103 85 109 88')
    # Ear, helix, lobe.
    p(f[3], '86 79 Q 77 68 73 75 Q 70 80 79 88 85 90 89 86', f[0])
    l(f[5], '75 76 Q 78 74 83 79')
    p(f[1], '77 78 Q 82 78 85 86 81 84 79 84 81 81')
    s.bead(83, 90, 3)


def twin_knots(s):
    p, l, o = s.p, s.l, s.o
    s.mat = FUR
    for x, y, k in [(137, 31, .78), (61, 33, 1)]:
        with s.at(x, y, k):
            p(ONYX[0], '-20 2 Q -19 -16 -7 -18 Q 8 -23 17 -10 Q 26 4 16 15 Q 7 24 -9 20 Q -21 14 -20 2', '220e1a', 2)
            p(ONYX[1], '-18 1 Q -16 -18 -5 -17 Q 8 -19 16 -9 Q 4 -13 1 -5 Q -4 11 -16 10')
            p(ONYX[2], '-16 4 Q -16 -15 0 -16 3 -15 Q -8 -12 -11 1 -7 -3 Q -9 4 -16 7')
            l(ONYX[3], '-14 0 Q -10 -18 5 -14', 2)
            l(SABLE[5], '-13 -6 -10 -10 -6 -12')
            l(SABLE[4], '-11 -6 -8 -9')
            l(ONYX[3], '-9 10 Q 3 6 0 -8')
            l(ONYX[2], '-6 14 Q 11 10 6 -9', 2)
            l(SABLE[4], '8 -13 Q 17 -7 16 0')
            l(GOLD[3], '7 -17 13 -14 17 -8')
            l(SABLE[5], '-18 8 -15 12 -10 15')
            l(ONYX[0], '-20 4 Q -23 -5 -17 -12')
            l(ONYX[2], '-14 -12 -8 -17 1 -19')
            l(ONYX[0], '-3 -16 Q 7 -27 14 -14')
    p(ONYX[0], '91 80 Q 99 65 108 47 118 37 Q 124 45 139 54 145 70 Q 152 55 145 38 Q 135 19 110 20 Q 99 15 81 27 Q 62 39 63 56 58 64 Q 60 72 51 77 60 79 49 85 Q 52 92 35 91 Q 47 100 65 92 61 98 75 93 80 91 71 83 Q 67 74 74 72 Q 79 71 84 79 85 73 89 82', INK, 2)
    p(ONYX[1], '72 68 Q 68 36 91 26 Q 106 19 118 24 Q 107 24 99 34 Q 94 49 80 59 85 50 Q 78 60 77 69')
    p(ONYX[2], '72 56 Q 75 27 102 25 Q 92 31 90 40 87 36 Q 85 44 72 56')
    p(ONYX[2], '90 60 Q 107 33 112 32 Q 102 49 90 60')
    p(ONYX[2], '119 27 Q 140 23 143 49 Q 139 38 132 38')
    p(ONYX[1], '53 87 Q 65 79 66 68 71 85 Q 70 89 57 91 64 86')
    for path in ['88 68 Q 98 51 112 37','77 59 Q 94 44 98 31','61 72 Q 65 63 67 53','52 92 Q 64 91 68 83','75 45 Q 85 29 92 29']:
        l(ONYX[3], path)
    p(ONYX[0], '117 32 Q 113 55 96 61 Q 108 52 109 41 97 50')
    p(ONYX[0], '116 27 Q 124 48 141 47 Q 155 48 146 63 Q 148 54 138 51 130 49')
    l(ONYX[2], '115 28 Q 127 44 149 44')
    l(ONYX[0], '95 53 Q 92 68 97 74')
    l(ONYX[0], '138 45 Q 143 55 135 59')
    p(ONYX[1], '130 46 138 48 141 52 137 60 Q 138 51 130 46')
    l(ONYX[0], '90 56 86 72 89 88 85 77')
    l(ONYX[3], '86 59 84 70')
    l(ONYX[0], '114 24 Q 127 12 136 26')
    l(ONYX[3], '113 20 Q 101 12 91 20')
    l(SABLE[4], '124 25 132 26 136 29')
    l(SABLE[5], '75 52 78 46 86 39 83 44 91 36')
    l(GOLD[3], '128 21 Q 143 24 148 39')
    l(GOLD[4], '141 30 145 36')
    p(CARMINE[3], '60 52 Q 67 34 83 23 88 26 Q 69 40 69 55', CARMINE[1])
    p(CARMINE[5], '60 48 67 35 73 31 79 34 68 41')
    for x, y in [(62,49), (68,40), (75,32), (83,27)]:
        s.bead(x, y, 4)
        s.bead(x, y, 2, CARMINE)
    s.mat = GEM
    p('b01018', '122 48 Q 125 54 127 56 125 62 120 58 Q 119 54 122 48', CARMINE[1])
    p('fa511f', '122 52 125 57 124 60 121 56')
    l(GOLD[6], '123 55 124 57')


def lion(s, x, y, k=1, angle=0, t=GOLD, stone=CARMINE):
    p, l = s.p, s.l
    with s.at(x, y, k, angle):
        s.mat = GILT
        p(t[1], '0 -17 9 -12 19 -13 14 -2 17 7 10 7 7 14 0 17 -7 14 -10 7 -17 7 -14 -2 -19 -13 -9 -12', INK, 2)
        for sign in [-1, 1]:
            with s.at(0, 0, sign=sign):
                p(t[3], '1 -9 11 -9 17 -12 15 -7 6 -3 2 2')
                p(t[5], '4 -5 8 -8 12 -8 17 -12 14 -8 9 -6')
                p(t[6], '5 -6 7 -9 13 -10 10 -8')
                p(t[0], '3 1 10 -4 14 -4 10 1 5 4')
                p(stone[4], '5 2 8 -1 12 -2 9 0')
                l(stone[6], '7 0 10 -1')
                p(t[3], '8 3 12 0 16 5 10 4 13 8 9 6')
                l(t[6], '11 1 12 1 14 4')
                p(t[0], '0 8 4 6 9 7 7 12 3 13 0 12')
                p(t[5], '4 7 7 7 5 12')
                p(t[4], '0 12 3 13 7 12 5 15 0 16')
                l(t[6], '1 12 4 13')
        p(t[4], '0 -17 7 -12 0 -4 -7 -12')
        p(t[3], '-2 -6 2 -6 4 1 7 4 4 6 0 4 -4 6 -7 4 -3 1')
        p(t[6], '0 -5 1 1 -2 2 -5 4 -2 -2')
        l(t[5], '1 2 3 3 6 3')
        s.bead(0, -11, 4, stone)


def fist(s, x, y, k=1, angle=0, sign=1, f=FAIR, thumb=True):
    """Hand wrapped around a staff aligned with local X."""
    p, l = s.p, s.l
    with s.at(x, y, k, angle, sign):
        s.mat = FACE
        p(f[2], '-13 3 -11 -9 -6 -12 5 -14 11 -12 14 -7 13 5 7 8 -10 9', f[0], 2)
        p(f[4], '-10 0 -9 -8 -5 -10 6 -13 11 -11 11 3 8 5 -6 6')
        for i, (u, v) in enumerate([(-12, 0), (-6, -2), (0, -3), (6, -4)]):
            with s.at(u, v):
                p(f[3], '0 0 -1 -5 2 -8 5 -7 7 -4 6 7 3 10 0 8', f[0])
                p(f[5], '1 -1 1 -5 3 -7 5 -5 5 1 3 3 1 3')
                p(f[4], '1 4 4 3 5 6 3 8 1 7')
                l(f[6], '2 -5 4 -5')
                l(f[2], '2 6 4 5')
        if thumb:
            p(f[3], '11 -6 15 -4 17 4 15 8 6 11 1 8 1 5 9 2', f[0])
            p(f[5], '12 -4 14 -3 15 5 12 7 5 9 2 7 6 5 11 4')
            l(f[2], '6 6 7 8')


def vambrace(s, x, y, k=1, angle=0, sign=1, t=GOLD, inset=STEEL):
    """From elbow at local 0,0 to wrist at 44,0."""
    p, l = s.p, s.l
    with s.at(x, y, k, angle, sign):
        s.mat = MAIL
        p(inset[1], '-3 -13 37 -10 45 -7 45 8 10 14 -8 14 1 0', INK, 2)
        p(inset[3], '2 -12 39 -8 43 0 7 6 1 1')
        p(inset[2], '1 1 42 -5 42 5 8 10')
        p(inset[4], '2 -10 24 -10 8 -7 27 -7 5 -4')
        s.mat = GILT
        p(t[2], '3 -9 16 -11 42 -10 43 -7 29 -4 37 -2 16 3 26 5 -6 12 6 1', t[0])
        p(t[4], '4 -7 15 -10 42 -9 24 -6 33 -4 14 0 19 3 -3 11 10 0')
        l(t[6], '6 -8 13 -10 35 -9')
        l(t[6], '1 7 13 1 8 -4')
        p(t[2], '37 -11 45 -11 48 -6 47 9 39 11 41 0', t[0])
        p(t[5], '38 -10 44 -10 47 -6 45 3 42 1')
        l(t[6], '41 -9 43 -9 45 -5')
        s.bead(13, -4, 4, CARMINE)
        for i in range(3):
            s.bead(24+5*i, 7-i, 2)


def lotus_mail(s, t=GOLD, cloth=CARMINE, inset=STEEL):
    p, l = s.p, s.l
    # Collar and breastplate.
    s.mat = SILK
    p(cloth[1], '32 145 54 117 86 103 117 114 137 139 145 169 119 201 129 226 28 226', INK, 2)
    p(cloth[4], '80 114 101 118 139 142 145 166 117 174 97 163 58 176')
    p(cloth[3], '44 165 111 176 134 189 108 196 87 209 117 208 127 218 80 213 60 224 12 226')
    p(cloth[5], '92 152 Q 111 168 130 164 122 171 93 167 80 147')
    s.mat = MAIL
    p(inset[1], '38 200 116 190 126 202 142 226 52 225 25 211', INK, 2)
    p(inset[3], '53 200 121 194 124 205 86 211 103 217 48 226')
    p(inset[2], '65 208 119 198 122 203 78 216')
    p(inset[3], '70 117 86 108 116 115 124 127 119 154 100 164 80 158')
    p(inset[1], '77 125 98 133 113 144 121 133 118 153 100 162')
    p(inset[4], '82 114 94 116 113 135 90 126')
    s.mat = GILT
    s.rim((INK, t[2], t[5]), '75 109 102 126 116 139 123 122', 6)
    l(t[6], '83 113 97 122')
    p(t[2], '54 200 102 192 98 197 75 206 59 205 40 215', t[0])
    p(t[5], '51 203 92 195 75 201 64 201 46 210')
    lion(s, 111, 200, 1.03, -.22, t)
    # Scalloped shoulder plates and lion head.
    s.mat = MAIL
    p(inset[1], '26 139 29 119 Q 60 94 78 111 96 139 87 156 66 169 31 158', INK, 2)
    for i in range(3):
        with s.at(29-i*3, 145-i*9, .99):
            p(inset[2], '0 -7 11 -14 56 -5 48 5 18 12 -2 7', INK)
            p(inset[4], '2 -6 23 -11 10 -5 19 -6 5 2')
            s.mat = GILT
            s.rim((t[1], t[3], t[5]), '0 5 14 9 35 6 48 3', 4)
            s.bead(9, 1, 3)
            s.mat = MAIL
    s.mat = GILT
    p(t[1], '28 122 11 97 Q 37 110 49 105 Q 73 91 93 111 101 130 87 125 74 144', INK, 2)
    p(t[3], '23 114 16 102 Q 48 113 54 105 72 105 52 116 30 120 52 125 29 127')
    p(t[5], '15 101 Q 29 109 47 107 36 112 24 110 33 117 24 115')
    l(t[6], '17 102 32 106 42 107')
    for i in range(4):
        s.bead(30+i*6, 124-i, 3)
    lion(s, 68, 124, 1.32, -.34, t)


def flame_wheel(s, x, y, k=1):
    with s.at(x, y, k):
        for i in range(10):
            a = i*math.tau/10
            s.mat = RAY
            plume(s, *polar(0, 0, a, 26), .47+.25*(i%2), a+2.45)
        s.mat = GILT
        for r, w, c in [(32, 8, FLAME[1]), (31, 7, GOLD[3]), (29, 4, GOLD[5]), (26, 3, FLAME[3]), (22, 2, FLAME[1])]:
            s.o(None, 0, 0, r, edge=c, w=w)
        for i in range(8):
            a = i*math.tau/8
            with s.at(0, 0, angle=a):
                s.p(GOLD[5], '21 -4 24 0 20 6 19 3 21 0')
                s.bead(28, 0, 2, CARMINE)
                s.l(GOLD[6], '25 6 22 13')
                s.l(FLAME[6], '30 0 29 6 27 10')
        s.mat = RAY
        for x, y in [(-25,-14), (30,3), (6,25)]:
            spark(s, x, y, 'fffddd', 6)


def nezha():
    s = Scroll(41, ['fff49c', 'ffba56', 'dc6439', '772838', '361729', '171526'], (109, 82), 138)
    p, l = s.p, s.l
    aureole(s, 102, 78, 73, ['982610','bf4620','ffbf59','fff7be'])
    s.flecks(['fff797','ffbb68','ab432f'], 172, dx=1, dy=-2)
    for x, y, k, a in [(16,201,1.65,.3), (0, 143, 1.22,.12), (172,186,1.91,.01), (174,126,.8,.31)]:
        plume(s, x, y, k, a)
    s.mat = SILK
    # The far end passes behind the spear, in front of the fire.
    p(CARMINE[2], '99 126 C 157 69 179 74 209 44 194 74 Q 188 84 169 83 151 92 Q 120 107 129 136', CARMINE[0], 2)
    p(CARMINE[4], '106 119 Q 121 99 188 64 193 73 Q 139 80 123 122')
    l(CARMINE[6], '140 92 171 78 183 77')
    p(CARMINE[1], '81 109 Q 24 120 5 154 Q -8 185 11 221 44 226 Q 23 166 113 146', INK)
    p(CARMINE[3], '18 144 Q 60 106 68 115 Q 0 167 12 200')
    p(CARMINE[3], '80 112 C 63 84 -3 105 -9 60 Q -9 37 30 39 C 54 38 41 51 77 38 77 48 C 34 65 48 48 21 56 Q 3 63 26 70 Q 98 75 109 100', CARMINE[0], 2)
    p(CARMINE[1], '6 46 Q 25 39 41 46 21 59 Q 13 57 23 67 Q 4 67 6 46')
    p(CARMINE[5], '-5 50 Q 11 27 54 43 Q 37 51 32 58 25 52 Q 17 34 -4 56')
    p(CARMINE[4], '4 51 Q 21 32 24 48 Q 24 57 49 44 42 54 30 62 18 51 Q 16 44 2 53')
    p(CARMINE[4], '-3 59 Q 9 79 45 74 68 78 55 88 16 82 Q 1 74 -3 59')
    l(CARMINE[6], '-4 54 Q 9 30 50 43')
    l(GOLD[4], '1 71 Q 10 78 45 81 58 85')
    p(CARMINE[5], '70 31 Q 21 26 2 6 Q 6 22 27 30 38 29 31 24 Q 58 40 67 39', CARMINE[1])
    l(CARMINE[6], '8 14 27 26 36 27')
    p(CARMINE[3], '76 43 C 54 37 44 72 16 61 Q 32 73 43 61 Q 50 53 76 49', CARMINE[1])
    l(CARMINE[6], '37 65 53 53 67 47')
    # Rear fist swings into the frame. The kite-shaped plate finishes at
    # the wrist so the free-standing version has no sheared-off gauntlet.
    s.mat = MAIL
    p(STEEL[1], '110 116 131 110 150 121 155 143 145 162 116 147', INK, 2)
    p(STEEL[3], '142 142 151 142 146 157 137 154')
    vambrace(s, 143, 153, .67, -.21)
    fist(s, 178, 145, .61, 1.22, -1)
    lion(s, 131, 124, .81, -.4)
    lotus_mail(s)
    s.mat = MAIL
    for x, y in [(30,140),(36,142),(42,143),(48,142),(54,141),
                 (34,150),(40,151),(46,152),(52,151),(58,150)]:
        with s.at(x,y):
            p(STEEL[3], '-3 -2 2 -2 2 0 0 2 -2 1', STEEL[1])
            l(STEEL[5], '-2 -1 0 0')
    l(STEEL[4], '86 130 91 135 87 145 96 139')
    l(GOLD[3], '94 157 105 151 97 149 108 144 102 143 103 146')
    s.mat = SILK
    p(CARMINE[2], '43 191 69 188 92 182 81 181 57 184')
    p(CARMINE[4], '42 193 59 188 81 188 70 186 88 184 77 190 54 191')
    s.mat = FACE
    p(FAIR[1], '82 87 99 75 119 94 112 109 113 122 86 110 74 109', INK, 2)
    p(FAIR[3], '85 97 112 103 108 114 92 111')
    p(FAIR[4], '87 98 103 105 107 115 91 108')
    p(FAIR[3], '81 99 109 106 119 106 117 109 92 108')
    youthful_face(s)
    twin_knots(s)
    s.mat = FUR
    p(ONYX[3], '73 59 Q 84 33 104 29 95 35 91 40 93 34 85 43 87 41 84 48')
    l(SABLE[5], '95 35 100 30 104 29')
    l(ONYX[3], '66 80 Q 64 89 48 90')
    l(ONYX[4], '122 29 Q 132 28 139 41')
    l(ONYX[5], '128 30 132 32')
    l(SABLE[4], '52 22 Q 62 18 64 27 64 32 60 35')
    l(ONYX[3], '53 49 Q 58 36 51 30 49 35')
    l(ONYX[4], '140 21 Q 151 24 149 37')
    # Celestial silk wraps behind the near shoulder rather than covering the face.
    s.mat = SILK
    p(CARMINE[2], '73 94 Q 93 104 117 105 119 111 115 121 Q 84 117 68 103 54 106 57 99', CARMINE[0], 2)
    p(CARMINE[4], '74 96 Q 88 104 117 108  114 113 Q 96 114 78 104 105 115 Q 80 108 66 99')
    l(CARMINE[5], '75 97 91 104 114 108')
    l(GOLD[4], '73 101 Q 89 112 115 116')
    s.bead(114, 118, 6)
    s.bead(114, 118, 4, MINT)
    s.mat = FACE
    p(FAIR[2], '32 149 20 173 Q 14 185 22 195 38 197 65 159 57 151', INK, 2)
    p(FAIR[4], '35 152 24 169 25 182 43 182 53 158')
    p(FAIR[5], '35 154 28 169 36 167 44 158')
    p(FAIR[3], '41 159 39 167 50 160')
    s.mat = GILT
    l(GOLD[2], '26 155 40 164 50 164', 5)
    l(GOLD[5], '26 153 40 163 53 161', 2)
    # Foreground left arm, grasp and spear share a single relief plane.
    s.relief = True
    vambrace(s, 26, 183, 1.07, -.22)
    with s.at(63, 179, angle=-.529):
        s.mat = MAIL
        s.rim((INK, ONYX[2], ONYX[4]), '-125 0 121 0', 9)
        l(ONYX[1], '-125 2 121 2', 3)
        l(GOLD[5], '-125 -2 121 -2')
        s.mat = GILT
        for j in (-54, -46, -38, -30, -21, 21, 29, 37, 45, 65, 73):
            l(GOLD[2], [(j-1, -3), (j+1, 3)], 3)
            l(GOLD[5], [(j-2, -3), (j, 2)])
        p(GOLD[2], '55 -6 67 -6 66 -11 90 -5 94 -9 115 -4 118 1 94 8 88 4 65 11 68 5 56 5', GOLD[0], 2)
        p(GOLD[4], '55 -5 70 -4 67 -10 89 -4 94 -8 102 -4 108 0 98 1 92 0 85 3 68 8 73 3 86 0 64 -1 55 3')
        l(GOLD[6], '69 -9 87 -4 77 -4 73 -5')
        l(GOLD[6], '63 -3 81 -2 90 0')
        p(MOON[3], '97 0 112 -9 125 -7 145 0 124 8 112 7', INK, 2)
        p(MOON[6], '99 0 112 -7 143 0 112 0')
        p(MOON[1], '106 1 119 5 141 1 116 2')
        l(GOLD[6], '110 -1 117 -3 127 -2 125 -1')
        s.bead(98, 0, 8)
        s.bead(98, 0, 5, CARMINE)
    s.mat = SILK
    p(CARMINE[3], '149 133 Q 144 153 95 171 112 171 86 182 Q 123 181 144 156 140 165 130 172 Q 157 161 157 135', CARMINE[1])
    p(CARMINE[5], '151 136 Q 138 153 115 164 Q 137 157 143 150 127 166 Q 149 158 151 136')
    l(CARMINE[6], '151 138 Q 135 154 114 164')
    l(CARMINE[1], '127 165 Q 120 171 105 174')
    s.mat = RAY
    plume(s, 167, 109, .75, .38)
    s.bead(149, 130, 6)
    s.bead(149, 130, 4, CARMINE)
    fist(s, 80, 169, 1.09, -.529)
    flame_wheel(s, 154, 193, .81)
    s.mat = RAY
    s.flecks([GOLD[5], FLAME[4], 'fff8c1'], 56, rect=(0, 111, W, H), dx=1, dy=-1)
    spark(s, 174, 112, GOLD[6], 6)
    spark(s, 48, 114, GOLD[6], 5)
    spark(s, 57, 41, GOLD[6], 4)
    spark(s, 55, 191, GOLD[6], 5)
    return s.finish(41)


FROST = '102035 1e3b54 376474 72a0a3 a9cbcb cde4df fffdef'.split()


def tuft(s, a, b, r, curl=0, t=FROST, shade=0):
    """One clump of fur. A lit convex side, ink taper and two loose hairs."""
    x,y = a
    u,v = b
    d = math.hypot(u-x,v-y)
    def c(i):
        return t[max(0, min(len(t)-1, i+shade))]
    with s.at(x, y, angle=math.atan2(v-y,u-x)):
        s.p(c(3), f'0 {-r} Q {d*.5} {curl-r} {d} 0 Q {d*.5} {curl+r*1.25} 0 {r}', c(1))
        s.p(c(5), f'0 {-r+1} Q {d*.4} {curl-r+2} {d-3} 0 Q {d*.5} {curl+r*.46} 2 {r*.7}')
        s.p(c(6), f'0 {-r*.8} Q {d*.38} {curl-r+1} {d-5} -1 {d*.55} {curl*.54-r*.28} {d*.31} {curl*.43} 0 {r*.23}')
        s.l(c(4), f'2 {r*.24} Q {d*.7} {curl+r} {d+1} 1')
        s.l(c(6), f'0 {-r} Q {d*.5} {curl-r-6} {d*.92} -2')


def horn(s, x, y, k, a=0, sign=1, t=MINT):
    p, l = s.p, s.l
    with s.at(x, y, k, a, sign):
        s.mat = GEM
        p(t[1], '10 -3 Q 2 -27 -23 -36 -28 -39 Q -44 -41 -48 -58 Q -47 -41 -42 -37 Q -65 -39 -70 -53 Q -65 -34 -49 -31 -57 -28 Q -42 -30 -28 -26 Q -21 -21 -19 -12 Q -33 -6 -39 -21 Q -38 -6 -29 -3 -13 -2 -9 10', INK, 2)
        p(t[2], '-12 6 Q -15 -11 -24 -18 -16 -16 C -26 -37 -57 -23 -64 -44 Q -54 -35 -35 -35 Q -10 -34 7 -4')
        p(t[3], '-12 -5 Q -10 -20 -33 -32 Q -5 -28 5 -3 -5 1 -1 -5 -9 -10')
        p(t[4], '-41 -33 Q -32 -30 -21 -32 Q -8 -30 6 -5 Q -10 -26 -20 -25')
        p(t[2], '-30 -30 Q -22 -40 -29 -53 Q -14 -41 -18 -26')
        p(t[4], '-26 -49 Q -17 -41 -19 -30 -22 -29 -21 -35')
        l(t[6], '-66 -46 Q -62 -37 -46 -36 -35 -36')
        l(t[6], '-46 -49 Q -44 -38 -34 -36')
        l(t[5], '-26 -45 Q -22 -42 -20 -35')
        l(t[6], '-19 -31 Q -5 -25 0 -13')
        l(t[5], '-36 -14 Q -30 -4 -20 -9')
        l(t[4], '-36 -11 Q -31 -4 -22 -6')
        s.mat = GILT
        for i in range(3):
            with s.at(-i*3, -i*5, .97-.11*i):
                s.rim((GOLD[0], GOLD[3], GOLD[5]), '-12 7 Q -9 -4 10 -6', 5)
                l(GOLD[6], '-11 4 -7 0')
        s.bead(-3, -7, 5, MINT)


def emerald_eye(s, x, y, k=1, angle=0, sign=1, t=MINT):
    p, l, o = s.p, s.l, s.o
    with s.at(x, y, k, angle, sign):
        s.mat = FUR
        p(t[3], '-28 -18 Q -20 -8 -6 -9 16 -4 10 5 -8 10 -20 -1', t[1])
        p(t[5], '-24 -13 -15 -8 -3 -7 6 -5 -14 -5')
        p(INK, '-25 -13 Q -13 -8 0 -8 Q 11 -9 15 -1 9 9 -6 9 -14 4')
        p('fffbdb', '-12 -2 -3 -5 8 -5 13 0 6 6 -6 6')
        s.mat = GEM
        o(t[1], 1, 0, 8, 8, INK)
        p(t[4], '-6 -1 6 0 6 3 3 6 -3 6 -5 4')
        o(INK, 3, -1, 3, 6)
        p(t[6], '-5 2 -2 3 1 6 -3 5')
        o('ffffee', -1, -3, 2)
        s.dot('ffffee', 6, 4)
        s.mat = FUR
        l(INK, '-18 -7 Q -2 -10 7 -6', 2)
        l(t[2], '-10 10 -1 12 6 10')
        l(t[4], '-11 12 -5 14 -1 13')


def baize():
    s = Scroll(63, ['d0fce0','4ec9ac','086466','052e40','101836'], (80, 91), 123)
    p, l, o = s.p, s.l, s.o
    aureole(s, 91, 131, 89, ['0c4446','256b59','5bbd87','eeffae'])
    s.flecks(['3da8ac','39c19f','e1fcad'], 196, dx=1, dy=-1)
    s.mat = SKY
    for x,y,k in [(179, 94, 4), (77, 16, 4), (110, 34, 5), (22, 104, 3), (42, 142, 6)]:
        spark(s, x, y, 'e3ffd3', k)
    s.mat = FUR
    p(FROST[2], '66 97 Q 19 136 15 224 128 226 Q 163 197 149 139 134 98', INK)
    for u,v,r,c in [((121,124),(170,168),14,21), ((120,136),(153,208),18,-8),
                    ((86,122),(25,229),26,24), ((78,121),(-8,185),16,-41), ((86,101),(8,136),15,25),
                    ((84,102),(2,102),14,-22), ((81,86),(19,92),11,12)]:
        tuft(s, u, v, r, c, shade=-1)
    # Sacred cords crossing the chest and holding a deep emerald.
    s.mat = SILK
    p(MINT[1], '37 149 Q 91 187 152 146 Q 173 166 139 207 107 223 65 203 13 183', INK, 2)
    p(MINT[3], '48 164 Q 86 185 141 154 150 170 Q 110 190 68 190')
    p(MINT[2], '16 171 Q 94 199 130 181 122 209 54 194 31 180')
    for j in range(2):
        s.mat = GILT
        with s.at(0, j*13):
            s.rim((GOLD[0], GOLD[2], GOLD[5]), '27 164 Q 104 217 157 156', 5)
            l(GOLD[6], '41 173 Q 55 182 78 186')
    s.mat = FUR
    for u,v,r,c in [((51,121),(19,209),24,22), ((51,129),(59,216),28,29), ((80,131),(99,192),21,24),
                    ((103,119),(131,178),23,19), ((125,110),(165,155),19,21)]:
        tuft(s,u,v,r,c)
    # Far antler, far ear and cranial silhouette.
    horn(s, 134, 65, .74, -.18, -1)
    s.mat = FUR
    p(FROST[5], '139 70 Q 162 51 190 49 183 55 188 57 Q 170 81 145 80', FROST[0], 2)
    p('bd6975', '148 74 Q 164 57 183 54 Q 167 70 147 77')
    l(FROST[3], '153 68 Q 164 54 183 54')
    p(FROST[3], '49 95 Q 56 48 103 46 Q 139 37 151 74 146 88 Q 162 106 160 119 Q 153 135 130 143 109 151 83 134 68 110', FROST[0], 2)
    p(FROST[5], '73 91 Q 73 45 125 50 Q 147 51 149 80 145 89 157 105 148 123 126 135 80 119')
    p(FROST[6], '93 64 Q 117 50 133 60 141 76 141 90 146 103 126 110 111 106 114 98 98 94 75 83')
    for x,y,k,c in [(80,65,(-1,58),-31), (72,76,(12,85),-13), (86,97,(19,124),-6),
                    (81,100,(35,165),12), (98,116,(82,165),26), (96,121,(127,160),29)]:
        tuft(s,(x,y),k,16,c)
    # Redistribute the mane in overlapping pale and deep cool shapes.
    s.mat = FUR
    p(FROST[4], '77 71 Q 48 57 22 75 34 76 13 89 Q 55 82 75 95')
    p(FROST[6], '76 68 Q 48 63 35 76 Q 66 68 57 73 33 80 60 77 72 88')
    p(FROST[5], '71 81 Q 85 96 112 108 111 132 Q 73 135 56 108')
    p(FROST[6], '69 87 Q 93 107 107 102 111 116 102 113 94 116 78 110 83 117 68 108')
    p(FROST[4], '75 102 Q 64 135 20 140 44 126 Q 37 139 75 102')
    p(FROST[6], '96 121 Q 81 150 35 155 56 149 49 149 81 130 57 144 69 128')
    p(FROST[4], '101 126 Q 118 154 84 174 93 154 82 161 91 149 80 157 85 147')
    p(FROST[6], '100 123 Q 110 147 89 165 98 146 90 150')
    s.mat = SILK
    p(MINT[4], '74 92 Q 80 101 91 105 83 106 94 111 83 109 72 99 64 94')
    l(MINT[3], '64 105 73 104 83 112')
    # Muzzle. Dark lip and ink nose sit clear of the emerald irises at 80px.
    s.mat = FUR
    p(FROST[2], '96 117 145 108 146 128 136 140 121 143 106 136', FROST[0], 2)
    p(FROST[5], '110 129 138 128 133 137 120 139')
    p(FROST[4], '121 88 Q 113 107 101 110 88 116 Q 89 133 118 134 132 128 148 132 Q 164 130 161 113 146 103 136 93')
    p(FROST[6], '128 90 Q 128 104 113 107 Q 87 117 100 125 Q 116 135 135 124 Q 155 136 160 119 Q 154 107 142 104 137 92')
    p(FROST[5], '129 97 131 111 141 113 148 107 137 100')
    p(FROST[1], '126 111 Q 142 105 154 110 149 118 139 124 130 121 126 117', INK, 2)
    p(FROST[0], '127 114 135 117 141 122 148 115 152 113 149 119 140 124 130 119')
    p(FROST[3], '128 112 Q 140 107 151 111 146 113 138 115')
    l(FROST[6], '131 111 138 110 142 110')
    l(FROST[0], '112 125 Q 122 134 139 124 Q 151 131 158 124', 2)
    l(MINT[2], '91 118 Q 90 130 107 134')
    for x, y in [(108, 118), (115,116), (120,119), (112,122)]:
        s.dot(FROST[2], x, y)
    # Arching brow, painted tear, mirrored horn sockets.
    emerald_eye(s, 103, 88, .95, .07)
    emerald_eye(s, 143, 86, .65, -.07, -1)
    s.mat = FUR
    p(FROST[5], '73 70 Q 91 55 102 72 117 83 Q 97 70 73 70', FROST[2])
    p(FROST[6], '77 68 Q 91 59 105 75 Q 89 66 92 70')
    l(FROST[0], '97 73 102 74 115 82')
    p(FROST[5], '134 78 Q 145 58 162 67 147 71', FROST[2])
    p(FROST[6], '137 75 Q 146 61 159 66 147 69')
    tuft(s, (103,58), (51,43), 12, -7)
    tuft(s, (126,56), (74,27), 13, -18)
    tuft(s, (112,49), (88,4), 9, -22)
    horn(s, 82, 63, 1, -.17)
    s.mat = GILT
    l(GOLD[5], '18 23 20 32 24 35 31 31')
    l(GOLD[5], '41 14 44 23 50 29')
    l(MINT[5], '35 31 48 29 56 31 50 32')
    l(GOLD[4], '149 34 155 27 160 21')
    s.bead(44,29,3)
    s.bead(44,29,2,MINT)
    s.mat = FUR
    p(FROST[5], '80 85 C 54 51 35 64 10 48 Q 17 73 34 80 29 81 54 90 69 87', FROST[0], 2)
    p('904464', '70 83 Q 52 66 19 58 Q 35 79 55 80')
    p('f0ad99', '55 78 40 75 25 62')
    p(FROST[6], '20 55 Q 45 60 67 74 48 67 48 70 39 64')
    p(FROST[4], '68 82 50 73 56 80 43 77 49 84')
    p(FROST[6], '63 76 68 86 83 84 77 81 84 78 67 78')
    s.mat = GILT
    s.o(None, 41, 85, 5, 8, edge=GOLD[1], w=4)
    s.o(None, 41, 85, 5, 8, edge=GOLD[5], w=2)
    s.bead(41, 95, 4, MINT)
    s.bead(41, 101, 2)
    p(GOLD[2], '110 51 126 62 138 48 133 67 126 79 115 65', GOLD[0])
    p(GOLD[5], '111 53 124 64 128 74 119 67 117 61')
    l(GOLD[6], '137 51 133 65 129 71')
    s.bead(125, 63, 8)
    s.bead(125, 63, 6, MINT)
    s.mat = RAY
    for y in [51,47,44]:
        s.dot(GOLD[5], 124, y)
    for path in ['116 121 Q 69 110 14 138','114 124 Q 67 121 26 151','151 119 Q 168 106 200 111']:
        l(FROST[6], path)
    # Foreground collar and two loose strands against the jade shadows.
    s.relief = True
    s.mat = GILT
    for j in range(6):
        s.bead(36+j*10, 181+j*2, 4, GOLD if j%2 else MINT)
    p(GOLD[2], '105 167 Q 122 187 151 170 130 199 128 213 105 231 88 208 84 196 56 181 Q 93 184 105 167', GOLD[0], 2)
    p(GOLD[4], '105 169 Q 112 187 144 174 117 195 118 213 103 223 94 208 87 195 68 183 Q 91 187 105 169')
    l(GOLD[6], '70 183 93 184 104 171 111 180 123 183 139 178', 2)
    p(MINT[1], '105 174 123 193 121 208 105 225 88 206 87 195', GOLD[1], 2)
    p(MINT[3], '105 179 117 193 118 205 106 218 93 205 92 195')
    p(MINT[4], '105 179 105 204 92 195')
    p(MINT[5], '106 180 116 193 106 202 96 196')
    p(MINT[6], '104 183 103 196 98 193')
    l(MINT[6], '106 217 116 204 117 197')
    p(MINT[2], '93 199 104 204 106 215 100 211')
    p(MINT[4], '106 205 117 195 116 201 109 212')
    l(MINT[5], '96 201 102 206 104 214')
    l(MINT[6], '101 198 106 201 112 193')
    l(GOLD[4], '94 212 105 222 117 212')
    for x,y,sign in [(86,188,1),(123,185,-1)]:
        with s.at(x,y,angle=-.07,sign=sign):
            l(GOLD[1], '0 1 -4 1 -4 -2 -1 -2 0 0 -1 5 -7 4 -11 -1')
            l(GOLD[6], '-1 4 -6 3 -8 0')
            s.bead(-2, 8, 3)
    s.mat = FUR
    tuft(s, (23, 166), (-5, 222), 13, -28)
    tuft(s, (139, 177), (193, 220), 11, 26, shade=-1)
    s.mat = RAY
    for x,y,k,a in [(174,146,.85,-.91), (13,155,.8,.1), (18,32,.58,1.9), (174,169,.62,-.2), (30,210,.8,-.35)]:
        with s.at(x,y,k,a):
            p(MINT[4], '-14 3 Q -7 -9 11 -4 Q 5 6 -14 3', MINT[1])
            p(MINT[5], '-12 1 Q -2 -6 11 -4 -1 -1')
            l(MINT[6], '-7 0 2 -2')
    s.flecks([GOLD[5],MINT[5],FROST[6]], 50, rect=(0, 134, W, H), dx=1, dy=-1)
    for x,y in [(41,87),(66,52),(125,62),(101,189),(159,41),(48,180)]:
        spark(s, x, y, 'fffdd0', 5)
    return s.finish(63)


def mudra(s, x, y, k=1, angle=0, sign=1, f=FAIR):
    """Sword-seal fingers. Palm lies at the origin."""
    with s.at(x, y, k, angle, sign):
        s.mat = FACE
        s.p(f[3], '-8 6 -10 -2 -7 -9 -4 -8 -6 -20 -4 -23 -2 -21 0 -11 0 -23 2 -25 4 -22 4 -6 9 -11 11 -8 8 1 4 7 3 13 -5 13', f[0], 2)
        s.p(f[5], '-5 -21 -2 -10 -2 0 -5 -4')
        s.p(f[5], '1 -21 3 -22 3 -4 8 -9 9 -7 4 2 -2 4 0 -5')
        s.l(f[1], '-7 -8 -3 -2 -5 0 -8 -4')
        s.l(f[1], '-5 -7 -1 -5 2 -1 6 -4')
        s.l(f[5], '-3 6 2 5 1 12 -3 12')


def nezha_grip():
    """Same origin as the avatar. Two grips close around the ring and spear."""
    s = Scroll(1, [INK, INK])
    s.image.paste((0, 0, 0, 0), (0, 0, W, H))
    fist(s, 140, 109, .72, -.72)
    fist(s, 43, 97, .72, .49)
    return s.image.crop((0, 0, 192, 168))


def nezha_avatar():
    """Six-armed lotus prince. Weapon, ring, silk anchors at (140,109),
    (43,97) and (161,68) respectively; both upper hands form a sword seal.
    """
    s = Scroll(1, [INK, INK])
    s.image.paste((0, 0, 0, 0), (0, 0, W, H))
    p,l = s.p,s.l
    for sgn in [-1,1]:
        with s.at(96, 0, sign=sgn):
            # Rear hands: matching sword seals and stacked gilt cuffs.
            p(FAIR[3], '21 83 42 68 70 65 69 56 80 51 86 66 83 75 47 92 21 106', INK, 2)
            p(FAIR[5], '47 71 70 67 78 58 83 66 80 72 53 79')
            p(FAIR[2], '36 88 76 70 85 67 82 74 48 90')
            vambrace(s, 76, 65, .75, -1.61)
            mudra(s, 75, 20, .76, .12, -1)
            s.bead(77, 30, 4)
            plume(s, 79, 56, .52, .55)
            # Two lower silk ends and a scalloped mantle form the silhouette.
            p(CARMINE[2], '21 63 Q 50 79 48 106 53 97 Q 79 113 91 96 Q 85 125 54 111 Q 58 124 85 136 C 42 153 36 127 11 138', CARMINE[0], 2)
            p(CARMINE[4], '39 99 Q 48 117 60 118 48 117 Q 49 128 78 136 Q 51 139 34 126')
            p(CARMINE[5], '60 105 Q 84 111 89 101 Q 84 115 65 111')
            l(GOLD[4], '47 136 63 138 71 136')
            p(FAIR[3], '17 90 40 81 61 97 67 103 64 114 29 100 15 114', INK, 2)
    vambrace(s, 145, 98, .69, -1.06)
    fist(s, 161, 68, .62, -.91)
    # Independent side faces, both looking outwards.
    for x,y,sign in [(52,47,-1), (138,45,1)]:
        with s.at(x,y,.412,sign*.03,sign):
            with s.at(-108,-67):
                youthful_face(s)
                twin_knots(s)
                l(CARMINE[1], '115 91 123 88 128 90', 3)
                l(GOLD[6], '110 72 112 73', 2)
        p(CARMINE[2], [(x-10,y+14),(x+8,y+14),(x+19,y+29),(x-18,y+26)], INK)
        l(CARMINE[5], [(x-11,y+18),(x+6,y+19),(x+19,y+28)], 2)
    # Lower breastplate tapers into detached golden petals, no flat crop.
    p(STEEL[1], '61 102 125 98 132 137 115 132 121 146 101 145 96 159 79 146 65 155 69 140 50 141', INK, 2)
    for sign in [-1,1]:
        with s.at(96, 111, sign=sign):
            p(CARMINE[4], '0 0 31 -11 24 15 40 22 20 22 5 31', CARMINE[0])
            l(CARMINE[6], '10 4 22 2 23 13')
            p(GOLD[2], '1 23 9 28 31 19 25 32 37 30 22 47 14 36 13 45', GOLD[0])
            p(GOLD[4], '29 21 17 32 33 31 22 41 20 34 15 33')
            l(GOLD[6], '31 32 22 38')
            p(GOLD[4], '0 28 5 38 0 54', GOLD[1])
    lion(s, 95,130,1.0)
    s.rim((INK,GOLD[3],GOLD[6]), '71 84 99 112 119 81', 6)
    p(FAIR[3], '73 69 108 62 114 79 102 97 74 86', INK)
    p(CARMINE[3], '74 69 89 77 115 72 119 87 115 95 103 95 93 87 75 88', INK, 2)
    l(CARMINE[5], '75 71 95 82 112 76', 2)
    l(GOLD[4], '78 83 110 91')
    s.bead(100,96,6,MINT)
    with s.at(31, 8, .614):
        youthful_face(s)
        twin_knots(s)
    # Forward arm pair, one closed fist at the spear and one mudra.
    for u,v,w,sign in [(63,90,1,-1),(125,89,.92,1)]:
        with s.at(u,v,w,0,sign):
            p(FAIR[3], '1 -2 18 8 25 26 23 35 6 32 -10 9', INK, 2)
            p(FAIR[5], '0 3 13 5 20 16 10 23')
            p(STEEL[1], '-21 6 -17 -15 4 -21 23 -16 15 -7 22 3 12 16 -6 7', INK, 2)
            s.rim((GOLD[0], GOLD[3], GOLD[6]), '-15 3 13 11 21 5', 5)
            lion(s, 0, -4, .92, -.08)
    vambrace(s, 33, 120, .57, -1.16)
    fist(s, 43, 97, .72, .49)
    vambrace(s, 51, 122, .78, -.28)
    mudra(s, 89, 108, .76, .36)
    vambrace(s, 157, 120, .54, .67, -1)
    s.image.alpha_composite(nezha_grip(), (0, 0))
    for x,y in [(32,140),(51,135),(61,146),(134,146),(143,138),(71,43),(70,77),(131,86)]:
        spark(s, x, y, GOLD[5], 4)
    return s.image.crop((0, 0, 192, 168))


NIGHT = '090f24 121c3c 1e3057 31528c 467aca 88bcfc c9f4ff'.split()
IRIS = '1b122a 372044 572567 963e90 c476dc e8acfb fff1fa'.split()
LAPIS = '0b142b 102644 124869 157599 25a9cb 73e2ee e5f6ff'.split()
ROSE = '2d0e21 60152c 9a254c d84062 ef6f89 ffadb0 ffe5c8'.split()
WARM = '3c1829 823232 b64f40 db7551 f19b65 ffc482 ffe7ab'.split()
TAN = '260f26 552132 793535 a24738 d6784f f7a462 ffd287'.split()


def eye(s, x, y, k=1, angle=0., sign=1, t=GOLD, fine=False, shut=False):
    p,l,o = s.p,s.l,s.o
    with s.at(x, y, k, angle, sign):
        s.mat = FACE
        if shut:
            p(INK,'-14 -3 Q -7 3 9 1 Q 1 5 -9 3')
            if fine:
                l(INK,'-13 -1 -8 2 -12 1')
            return
        if fine:
            p(INK,'-16 -5 -10 -5 Q 0 -9 9 -1 10 1 6 4 -4 4')
            p('fffce1','-8 -2 Q 1 -6 8 0 6 3 -3 3')
            l(INK,'-13 -7 -7 -4 -15 -3')
        else:
            p(INK,'-13 -5 Q -4 -5 10 -1 6 3 -3 4 -9 1')
            p('fffce1','-8 -2 Q 1 -3 8 0 6 2 -1 3')
        o(t[1], 2*sign, 0, 4, 4)
        o(INK, 2*sign, -1, 2, 3)
        l(t[4], [(2*sign-2,2),(2*sign,3),(2*sign+1,3)])
        s.dot(t[6], 2*sign+1, 2)
        if fine:
            l(INK,'-11 -3 Q -3 -8 7 -2',2)
            l('fff8ba',[(2*sign-2,-2),(2*sign-1,-1)])
        else:
            p(INK,'-13 -5 -6 -6 10 -1 9 0 -2 -3 -7 -2')
            s.dot('fffee2',2*sign-2,-1)


def face(s, f=FAIR, t=GOLD, hair=ONYX, *, bold=False, fine=False, shut=False,
         smiles=False, grim=False, wrinkles=False):
    """Face template joint. Near eye at (106,78), ear (75,88), jaw (126,118).
    Artists can pose the whole joint or expose it behind masks and beards.
    """
    p,l,o = s.p,s.l,s.o
    s.mat = FACE
    jaw, cheek = (130,141) if bold else (124,137)
    p(f[1], f'64 72 Q 69 34 107 39 Q 135 36 141 63 139 82 146 91 141 94 {cheek} 104 {jaw} 117 Q {jaw-3} 121 114 117 88 105 74 88', INK, 2)
    p(f[3], f'70 70 88 46 132 47 140 64 138 83 144 91 138 94 {cheek-1} 103 {jaw} 116 116 114 94 103 84 91')
    p(f[4], f'84 60 105 39 131 51 138 61 137 83 143 91 139 94 {cheek-3} 103 {jaw-2} 116 114 111 96 96 91 83')
    p(f[5], f'95 57 129 48 137 61 133 71 136 79 136 85 140 91 134 95 133 104 {jaw-2} 112 109 105 113 104 98 93 96 83 116 87 123 77 104 70')
    p(f[6], '110 55 131 54 135 63 125 71 114 64 100 59')
    p(f[4], '98 69 113 69 122 75 117 80 113 76 94 74 89 72')
    p(f[4], '127 76 136 70 139 71 137 78')
    p(f[4], '124 75 128 84 134 91 125 95 120 92 125 92 127 90')
    p(f[6], '130 80 137 87 140 91 135 92 134 90')
    p(f[6], '101 86 114 86 111 91 101 90')
    p(f[3], '111 99 123 100 130 101 126 106 120 105')
    l(f[1], '114 100 124 100 130 101')
    if smiles and not fine:
        p(f[2], '109 96 Q 117 101 131 99 126 104 118 103')
        l(f[0], '111 98 116 100 130 100')
        l('ffe6cf', '117 101 125 101')
    else:
        l(f[2], '114 100 118 99 128 100')
        l(f[1], '118 100 128 100')
    l(f[6], '120 104 124 105')
    l(f[1], '124 92 127 93')
    l(f[2], '132 92 130 94')
    l(f[6], f'135 101 {jaw-1} 113')
    p(f[2], f'88 94 114 113 {jaw-2} 117 115 117 92 104')
    p(f[3], '85 88 Q 76 70 69 78 C 63 84 74 98 84 97', f[0])
    l(f[5],'69 82 Q 72 75 80 84',2)
    p(f[1],'70 84 73 82 79 86 81 91 74 89 76 86')
    l(f[4],'74 91 79 94 83 94')
    if fine:
        p(f[4], '92 74 Q 98 66 113 72 120 80 102 77 98 76')
        l(f[2],'90 70 Q 103 63 118 75')
        p(hair[0],'89 68 Q 99 60 116 68 117 70 108 67 95 66')
        p(hair[0],'129 70 Q 132 65 140 64 139 65 130 72')
        eye(s,107,79,.998,.1,t=t,fine=True,shut=shut)
        eye(s,134,78,.71,-.05,-1,t,fine=True,shut=shut)
        l(f[3],'96 85 99 86 107 86')
        l(f[4],'97 89 100 90 104 90')
        l(f[6],'101 87 105 87')
        l('af3240','114 100 120 99 128 100',2)
        p('c94444','115 101 127 101 123 104 119 103')
        l('ffb69a','118 102 122 102')
        if smiles:
            l('97313a','112 98 117 100 124 100')
            l(f[6], '120 102 124 102')
    else:
        eye(s,106,79,1,.12,t=t)
        eye(s,134,78,.65,-.1,-1,t)
        p(hair[0],'84 61 Q 93 62 104 68 118 73 122 73 118 76 104 73 98 69 93 68')
        p(hair[0],'127 73 134 67 142 64 139 69 128 76')
        if grim or bold:
            p(hair[0],'87 58 104 65 112 71 120 73 109 73 98 68')
            l(hair[2],'96 65 105 69')
            l(f[2],'120 72 121 75 119 79')
            l(f[3],'91 83 101 88 108 89')
            l(f[2],'112 99 119 100 128 101')
        if bold:
            p(f[3],'96 92 102 93 108 99 109 108')
            l(f[2],'109 95 105 95 111 101')
            p(f[4],'123 108 130 106 133 108 129 112 118 112')
        if wrinkles:
            l(f[2],'93 84 102 87 112 85')
            l(f[2],'94 57 Q 112 61 129 57')
            l(f[3],'96 53 111 56 126 53')
            l(f[2],'120 92 114 96 111 104')
            l(f[3],'104 90 108 91 113 88')


def tresses(s, t=ONYX, *, knot=False, flowing=True, side=True):
    """Dark rooted hair, swept back by the wind."""
    s.mat = FUR
    p,l = s.p,s.l
    if knot:
        p(t[1],'73 39 Q 45 14 70 5 86 6 Q 100 16 92 31', t[0],2)
        p(t[2],'65 25 Q 61 8 80 9 71 14 84 10 Q 72 15 73 24')
        l(t[4],'67 21 Q 70 12 78 10')
        l(t[3],'77 19 Q 87 8 91 23')
    p(t[0], '85 91 80 79 68 76 69 85 76 90 68 103 58 92 55 70 Q 45 40 76 29 Q 95 21 116 31 Q 143 29 144 62 139 73 136 62 129 50 116 47 Q 105 57 89 60')
    p(t[1], '61 74 Q 45 47 70 36 Q 94 21 113 36 Q 98 39 88 56 68 64 66 75')
    p(t[2], '59 58 Q 54 38 97 31 72 47 86 41 Q 76 56 59 60')
    p(t[2], '91 51 Q 105 28 122 33 Q 107 36 95 51')
    p(t[3], '60 52 Q 66 39 85 35 69 46 80 42 67 51')
    p(t[2], '119 36 Q 138 31 141 54 130 44 133 50')
    l(t[4], '66 45 74 41 81 36')
    l(t[4], '58 64 66 63 77 56')
    l(t[3], '103 40 Q 97 49 83 59')
    l(t[2], '80 70 84 61 83 80')
    l(t[4], '125 36 136 41')
    l(t[1], '119 29 Q 91 10 78 32')
    l(t[0], '114 40 Q 137 48 147 61')
    if side:
        p(t[0],'98 49 Q 80 65 81 77 Q 81 95 94 104 85 83 89 58')
        p(t[1],'79 71 Q 84 60 88 59 84 68 86 85')
        l(t[3],'85 66 85 76')
        l(t[0],'86 60 Q 76 74 81 88')
    if flowing:
        p(t[0],'115 37 Q 120 56 101 67 Q 108 60 109 54 Q 101 63 87 61 101 51 94 56 99 45')
        l(t[1],'104 49 99 56 94 58')
        l(t[0],'106 51 Q 94 77 78 73')
        p(t[0],'131 43 Q 151 64 128 78 Q 139 64 130 53')
        l(t[0],'138 54 Q 148 57 144 74')
        l(t[2],'113 45 Q 110 59 97 60')


def ponytail(s, x=75, y=39, t=ONYX, angle=0, k=1):
    with s.at(x,y,k,angle):
        s.mat = FUR
        p,l = s.p,s.l
        p(t[0], '5 12 C -20 20 -29 60 -97 46 Q -75 46 -67 42 C -82 47 -100 32 -112 44 Q -109 34 -95 31 C -32 37 -50 -52 4 -11 Q 16 1 5 12')
        p(t[1], '5 3 Q -17 -19 -49 30 Q -59 42 -81 40 Q -52 49 -37 33 Q -10 7 0 9')
        p(t[2], '-74 34 Q -54 32 -40 5 Q -25 -27 -5 -11 Q -20 -15 -38 15 Q -51 36 -74 34')
        p(t[3], '-42 13 Q -25 -20 -7 -14 -17 -12 -22 -8 -29 -4')
        p(t[2], '-55 43 Q -44 40 -26 24 Q -21 16 -4 12 Q -14 13 -32 35')
        l(t[3], '2 0 Q -25 -13 -48 32')
        l(t[4], '-10 -16 -20 -12 -32 0')
        l(t[3], '-34 26 -50 40 -59 41')
        l(t[1], '-47 32 Q -59 59 -101 56',2)
        l(t[0], '-12 -4 Q -36 -28 -56 15 Q -78 36 -99 26')
        l(t[1], '5 5 Q -17 32 -55 53')
        l(t[2], '-31 35 Q -72 66 -86 52')


def tassel(s,x,y,k=1,angle=0,t=CARMINE):
    with s.at(x,y,k,angle):
        s.mat = SILK
        s.p(t[1], '0 -4 5 3 4 17 7 35 2 30 2 35 -2 31 -4 34 -6 27 -3 10 -5 2', t[0])
        s.p(t[3], '0 2 3 7 2 19 4 30 1 27 -1 32 -3 22')
        s.l(t[5], '-1 7 -1 26')
        s.bead(0,0,5)
        s.l(GOLD[5], '-4 5 3 5',2)


def eclipse(s, x, y, t=NIGHT, r=73):
    """Moonlit clouds under the portrait."""
    s.mat = SKY
    s.o(t[1],x,y,r,r)
    s.o(t[4],x,y,r-1,r-1)
    s.o(t[5],x,y,r-3,r-3)
    s.o(t[6],x,y,r-7,r-7)
    for j in range(42):
        a, u = s.rng.random()*math.tau, s.rng.uniform(.6,.96)*r
        px,py=polar(x,y,a,u)
        if px>0 and py>0:
            s.o(tint(t[5],t[6],s.rng.choice([.37,.68,.88])),px,py,s.rng.uniform(1,.065*r))
    for i in range(5):
        yy=s.rng.randint(30,150)
        side=i%2
        u=0 if side else 192
        with s.at(u,yy,1, -.07 if side else .04,1 if side else -1):
            s.p(t[3],'0 3 Q 16 -4 27 1 Q 42 1 48 -3 118 4 64 6 76 9 0 8')
            s.p(t[4],'0 5 44 4 73 6 40 5 52 6')
            s.l(t[5],'0 1 32 1 49 -1 83 1')


def sun_crow():
    """Three-legged crow seen in profile, against the separate GPU sun."""
    s=Scroll(11, [INK,INK])
    s.image.paste((0,0,0,0), (0,0,W,H))
    p,l=s.p,s.l
    # Far wing, held higher, and long black tail streamers.
    p(ONYX[0], '33 32 38 9 45 2 44 13 49 6 47 16 52 11 47 25 44 32', GOLD[3])
    p(ONYX[2], '35 28 41 10 41 25 45 19 41 27')
    l(GOLD[5], '39 17 41 11')
    p(ONYX[0], '29 27 12 32 2 28 7 34 1 36 8 38 1 45 13 44 6 50 24 45 33 36', GOLD[4])
    p(ONYX[2], '26 32 8 36 17 38 6 43 18 40 14 45 23 40')
    l(GOLD[4], '16 42 23 37')
    # Three separated knees, shins and curled claws.
    for x,y,k in [(23,40,-4),(32,42,0),(40,39,3)]:
        with s.at(x,y):
            p(GOLD[3],[(0,0),(4,1),(1,6),(3+k,11),(8+k,9),(9+k,14),(6+k,12),(4+k,14),(1+k,12),(-2,7)],GOLD[0])
            l(GOLD[5],[(2,1),(-1,6),(2+k,11),(8+k,11)])
            l(GOLD[4],[(3+k,13),(1+k,15),(3+k,17)])
            s.dot(GOLD[6],7+k,11)
    # Breast and head.
    p(ONYX[1], '22 32 C 34 29 38 24 44 21 52 20 Q 56 22 57 26 51 30 Q 47 43 41 44 42 47 34 45 31 48 24 44 18 46',GOLD[5])
    p(ONYX[2], '40 30 48 23 53 23 46 30 42 40 30 44 35 39')
    p(ONYX[0], '39 35 43 27 49 24 47 30 44 38 33 44')
    p(GOLD[4], '53 24 Q 61 25 62 31 53 28 49 28', GOLD[1])
    l(GOLD[6],'54 25 59 27')
    p(GOLD[2],'59 29 55 31 50 29')
    l(GOLD[5], '54 27 60 29')
    p(FLAME[3],'43 24 39 15 46 20 45 16 52 21')
    l(GOLD[6],'43 23 51 20 55 22')
    p(INK,'45 23 52 23 48 27')
    l(FLAME[4], '46 24 49 24')
    s.dot(GOLD[6],49,24)
    l(GOLD[4],'44 28 49 30 41 40')
    l(GOLD[6],'45 35 43 38')
    l(GOLD[2], '34 40 42 33')
    l(GOLD[4], '38 41 41 37')
    l(GOLD[3], '18 41 29 37')
    l(GOLD[3], '9 34 18 36')
    l(GOLD[2], '45 15 39 24')
    # Near wing carries the gilded shafts and separated primaries.
    p(ONYX[0], '29 37 19 26 5 18 14 19 2 8 16 14 8 1 25 11 22 5 35 16 39 29 34 34', GOLD[5])
    p(ONYX[2], '12 5 28 15 27 11 35 19 36 29 24 23 11 14 24 19')
    p(ONYX[1], '16 9 27 16 27 13 33 20 37 30 31 29 30 24 20 15')
    p(GOLD[3], '13 7 27 15 33 21 36 27 32 24 30 20 24 20 16 15 26 18')
    p(GOLD[5], '21 12 26 14 34 24 29 21')
    l(GOLD[3], '11 21 20 23 30 31')
    l(GOLD[5], '22 29 28 34')
    s.bead(35,32,4)
    s.bead(35,32,2,CARMINE)
    spark(s,31,27,GOLD[6],3)
    return s.image.crop((0,0,64,64))


def vermilion_bow():
    """Recurve limbs. The string and solar arrow are drawn by the animator."""
    s=Scroll(65,[INK,INK])
    s.image.paste((0,0,0,0), (0,0,W,H))
    p,l=s.p,s.l
    for flip in (-1,1):
        with s.at(0,40,angle=math.pi if flip<0 else 0,sign=flip):
            p(CARMINE[2], '41 0 Q 51 17 18 28 18 34 Q 54 26 51 0', INK,2)
            p(CARMINE[4], '45 4 Q 50 20 24 28 28 29 Q 47 22 49 10')
            l(GOLD[4], '43 4 Q 45 19 28 24')
            l(GOLD[5], '50 3 Q 49 23 26 32')
            s.rim((GOLD[1],GOLD[5]),'37 19 42 25',4)
            p(GOLD[2], '41 16 45 18 49 14 53 8 54 20 49 24 47 22 40 27 44 20', GOLD[0])
            p(GOLD[4], '43 23 48 17 53 11 51 19 47 20')
            l(GOLD[6], '43 25 46 20 50 18')
            p(GOLD[2], '11 25 21 29 28 25 34 27 28 31 32 34 24 33 19 37 8 35 4 27',GOLD[0])
            p(GOLD[4], '6 29 18 32 27 27 32 27 26 30 28 33 22 32 19 35 9 34')
            l(GOLD[6], '8 31 12 34 19 35')
            p(FLAME[3],'9 32 3 28 3 19 8 26 10 24 15 29',FLAME[1])
            l(FLAME[5],'5 23 7 28 12 30')
            s.bead(18,29,4)
            s.bead(27,29,2,CARMINE)
            l(GOLD[6], '31 22 34 23')
    with s.at(46,40):
        p(GOLD[3], '-6 -12 5 -7 14 -10 10 -4 16 0 10 4 14 10 5 7 -6 12 -8 0',GOLD[0])
        p(GOLD[5], '-6 -10 2 -4 11 -8 7 -2 14 0 7 2 9 6 1 4 -5 9 -3 0')
        s.bead(0,0,7)
        s.bead(0,0,5,CARMINE)
        l(GOLD[6], '0 -3 2 0 0 3 -2 0 0 -3')
        spark(s,0,0,'ffffdc',3)
    return s.image.crop((0,0,64,80))


def jade_vase(s):
    """Yangliu purification vase. Leave the space below (52,47) transparent
    for the first falling drop; the same carving appears on Cihang's card.
    """
    p,l,o = s.p,s.l,s.o
    s.mat=GILT
    p(GOLD[2],'14 73 17 69 24 64 32 69 35 73', GOLD[0],2)
    l(GOLD[5],'15 72 33 72',2)
    s.mat=GEM
    p(FROST[3], '19 33 29 33 29 40 C 33 45 43 53 32 65 27 69 19 68 C 5 57 12 46 19 41',FROST[0],2)
    p(FROST[5], '20 33 26 34 26 42 C 37 47 34 61 25 65 17 63 C 12 56 12 49 20 42')
    p(FROST[6], '21 34 25 35 24 43 C 36 50 28 57 24 61 17 57 Q 15 48 21 43')
    l(FROST[6], '18 46 15 50 15 54')
    p(MINT[3], '13 55 Q 15 60 22 60 15 55 20 56 23 60 23 50 27 56 26 61 32 55 36 54 Q 31 66 22 67 Q 17 66 13 55')
    p(MINT[5], '15 58 21 63 17 62 24 66 24 54 26 62 32 60 27 64 24 66 20 66')
    l(MINT[6], '18 60 21 64')
    s.mat=GILT
    for y,r in [(69,6),(40,6),(33,5),(29,8)]:
        s.rim((GOLD[0],GOLD[3],GOLD[6]),[(24-r,y),(24+r,y)],5)
    s.bead(23,44,3,MINT)
    s.mat=SILK
    s.rim((MINT[0],MINT[3]), '24 27 C 29 9 55 1 52 42',3)
    l(GOLD[5],'25 26 Q 32 13 40 12')
    s.rim((MINT[1],MINT[4]),'39 11 Q 59 3 61 23',3)
    for x,y,k,a in [(31,16,.69,1.2),(36,13,.86,.5),(42,11,.83,.18),
                    (48,14,1,.54),(50,17,1,-.61),(51,23,.69,.52),
                    (52,28,.73,-.65),(52,34,.8,-.13),(58,14,.46,.38)]:
        with s.at(x,y,k,a):
            p(MINT[2], '0 0 Q 8 7 -2 17 Q -4 8 0 0', MINT[0])
            p(MINT[4], '0 1 Q 3 6 -1 14 Q -2 8 0 1')
            l(MINT[6], '0 4 -1 9')
    spark(s,18,49,'ffffff',3)
    spark(s,29,30,GOLD[6],3)


def willow_dew():
    s=Scroll(71,[INK,INK])
    s.image.paste((0,0,0,0), (0,0,W,H))
    jade_vase(s)
    return s.image.crop((0,0,64,80))
