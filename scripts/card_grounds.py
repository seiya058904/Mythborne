"""Original pixel scenes shared by the hand, collection and treasure plates."""
from math import cos, pi, sin
from random import Random

import numpy as np
from PIL import Image, ImageDraw


def paint_ground(kind: str, w: int, h: int) -> Image.Image:
    """Work directly on the final pixel grid. Leave the middle for the cutout."""
    low, high = {
        "postnatal": ((5, 20, 23), (46, 89, 74)),
        "innate": ((14, 9, 34), (70, 45, 103)),
        "supreme": ((32, 5, 10), (111, 33, 18)),
        "chaos": ((1, 2, 6), (10, 12, 29)),
        "art": ((2, 14, 24), (13, 67, 83)),
        "array": ((25, 9, 6), (83, 28, 8)),
        "guardian": ((15, 8, 36), (65, 28, 84)),
    }[kind]
    yy, xx = np.mgrid[:h, :w]
    x, y = (xx + .5) / w - .5, (yy + .5) / h - .5
    light = np.clip(1 - 2.45 * x*x - 2.7 * (y - .08)**2, 0, 1)
    rgb = low + light[..., None] * np.subtract(high, low)
    rng = Random(kind)
    if kind == 'chaos':
        # An edge-on accretion disk. The far arc curves up over the dark core.
        u, v = x*.94 - y*.34, x*.34 + y*.94
        disk = np.hypot(u, (v - .04)*3.6)
        hole = np.hypot(u, v*1.17)
        sparks = np.array([rng.random() for _ in range(w*h)]).reshape(h, w)
        bands = .65 + .24*np.cos(disk*168) + .36*sparks
        far = np.exp(-((hole-.443)/.024)**2) * (v < .03)
        ring = np.exp(-((disk-.523)/.084)**2) * ((v > .04) | (hole > .432))
        dust = np.exp(-((disk-.58)/.29)**2) * np.clip((hole-.32)*7, 0, 1)
        cold = np.clip(.52 - x, 0, 1)[..., None]
        rgb += ((far*.42 + ring + dust*.27) * bands)[..., None] * (
            cold * (64, 104, 173) + (1-cold) * (99, 71, 141))
        rgb += np.exp(-((hole-.427)/.011)**2)[..., None] * (27, 53, 86)
    scene = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    p = ImageDraw.Draw(scene)

    def star(sx, sy, color):
        p.point((sx, sy), color)
        p.point([(sx-1, sy), (sx+1, sy), (sx, sy-1), (sx, sy+1)], "#605d71")

    if kind == "chaos":
        for _ in range(91):
            p.point((rng.randrange(w), rng.randrange(h)), rng.choice(("#384057","#706d8b","#263244","#2a3041")))
        for sx, sy in ((10, 22), (55, 9), (73, 61), (19, 85), (3, 47), (61, 79)):
            star(sx, sy, "#fbdb97")
        # Fine broken gold inlay inside the original prismatic rails.
        for left, top, dx, dy in ((0,0,1,1),(79,0,-1,1),(0,95,1,-1),(79,95,-1,-1)):
            for a,b in ((1,14),(14,1)):
                p.line((left+dx,top+dy,left+dx*a,top+dy*b), "#816344")
            p.line((left+dx,top+dy*7,left+dx*7,top+dy), "#b88c53")
            p.point((left+dx*6,top+dy*6), "#e2c68e")
    elif kind == "postnatal":
        # Distant peaks, ink cliffs and a small river reflection.
        p.ellipse((48, 11, 67, 30), fill="#8a9976")
        for i, ink in enumerate(("#305449", "#183e39", "#092220")):
            ridge = []
            for j in range(w):
                edge = 46 + i*13 + 22*sin(pi*j/w) - 9*abs(sin(j*.18+i*3)) + rng.randrange(4)
                ridge.append((j, int(edge)))
            p.polygon([*ridge, (w-1, 84), (0, 84)], fill=ink)
            p.line(ridge, fill=("#536f5c", "#487164", "#396253")[i])
        for i in range(21):
            sx,sy = rng.randrange(4,71),rng.randrange(85,95)
            p.line((sx,sy,sx+rng.randrange(2,9),sy), "#426356")
    elif kind == "innate":
        # A waning moon behind horizontal banks of auspicious clouds.
        p.ellipse((43, 5, 70, 32), fill="#b3a1db")
        p.ellipse((39, 2, 66, 29), fill="#26193f")
        for i in range(48):
            p.point((rng.randrange(w),rng.randrange(h)), "#8578b0")
        for sx,sy in ((2,23),(55,28),(2,68),(58,64),(14,84),(46,81)):
            p.arc((sx,sy,sx+15,sy+13),85,369,fill="#8368ad")
            p.arc((sx+5,sy+5,sx+15,sy+13),180,429,fill="#57417d")
            p.line((sx-14,sy+13,sx+8,sy+13),fill="#8f7ca3")
            p.line((sx,sy+16,sx+24,sy+16),fill="#554175")
    elif kind == "supreme":
        # A scarlet sun between two palace roofs.
        p.ellipse((4,12,75,83), fill="#541615",outline="#aa5528")
        p.ellipse((8,16,71,79), outline="#8b351b")
        for i in range(48):
            a = 2*pi*i/48
            r = 43 if i%3 == 0 else 39
            p.line((40+37*cos(a),48+37*sin(a),40+r*cos(a),48+r*sin(a)), "#b5602d")
        for edge,dx in ((0,1),(79,-1)):
            for by in (61,72,83):
                roof = [(edge+dx*i,by+j) for i,j in [(0,0),(8,5),(17,8),(24,7),(21,10),(0,10)]]
                p.polygon(roof, fill="#200810")
                p.line(roof[:4],fill="#b56b34")
                p.rectangle((min(edge,edge+dx*12),by+10,max(edge,edge+dx*12),by+12), fill="#1c0910")
    elif kind == "array":
        # Broken and solid trigram strokes around a seal.
        for r in (21,28):
            p.ellipse((30-r,30-r,30+r,30+r), outline="#9e5022")
        for i, bits in enumerate((7,6,2,4,0,1,5,3)):
            a = pi*i/4
            def stroke(t):
                return round(30+cos(a)*r-sin(a)*t), round(30+sin(a)*r+cos(a)*t)
            for j, r in enumerate((23,25,27)):
                gap = 0 if bits & (1<<j) else 2
                for sign in (-1,1):
                    p.line((stroke(sign*4),stroke(sign*gap)),fill="#b77638")
    elif kind == "guardian":
        for i in range(12):
            a = pi*i/6
            points = [(30+cos(a+d)*r,30+sin(a+d)*r) for r,d in ((14,0),(21,.20),(28,0),(21,-.20))]
            p.polygon(points,fill="#482052",outline="#926395")
        p.ellipse((5,5,55,55), outline="#ba885c")
    else:
        # A wind-blown wave crest with alternating ink and foam.
        for n in range(8):
            p.arc((-9+n,7+n,54+n,63-n),110,295,fill=("#22536c","#3b8a91")[n%2])
            p.arc((13-n,-3+n,57-n,47+n),-48,64,fill="#287181")
        for _ in range(26):
            p.point((rng.randrange(w), rng.randrange(h)), "#4a9391")
    return scene.convert('RGBA')
