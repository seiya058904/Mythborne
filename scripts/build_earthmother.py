"""Nüwa, mender of the heavens. Snake joints use the same curve in both scales."""
import math

from build_celestials import open_hand, silk_robe
from build_gongbi import (
    FACE, FUR, GEM, GILT, GOLD, INK, LAPIS, MINT, RAY, SILK, SKY, Scroll,
    aureole, face, points, ponytail, spark, tresses,
)
from build_greatsage import clear_scroll
from build_lotus import PORCELAIN
from build_mercy import INKBLUE, PALE, sea_silk, tranquil

JADE='061728 082e39 055349 00875c 1cba77 6eee99 cdfec6'.split()
ECRU='2a1836 64434b a57360 d9a472 f6ce89 ffeed1 fffff0'.split()
TURQUOISE='06132b 0a2548 094477 116a99 2a9bc5 6fe0e2 defcec'.split()
ORCHID='230e2a 461436 7a1b46 b12b51 e24761 ff9581 ffc5ab'.split()
MOSS='102029 13383b 225c4c 3b885e 8ebd69 d1e190 fff6c5'.split()


def serpent(s,path,r=10,t=JADE,belly=ECRU,q=1,pattern=True):
    """Arc-length placement keeps imbricated scales tangent through the bends."""
    knots=points(path)
    s.mat=SILK
    s.rim((INK,t[0],t[1]),knots,2*r+4)
    for offset,ink in [(0,t[3]),(3,t[4])]:
        s.l(ink,knots,2*r-2-offset)
    length=0
    scales=[]
    for (x,y),(u,v) in zip(knots,knots[1:]):
        d=math.hypot(u-x,v-y)
        while length<d:
            scales.append((x+(u-x)*length/d,y+(v-y)*length/d,math.atan2(v-y,u-x)))
            length+=r*.71
        length-=d
    for i,(x,y,a) in enumerate(scales):
        with s.at(x,y,r*.1,a):
            p,l=s.p,s.l
            s.mat=GEM
            p(t[2],'-6 -8 3 -9 8 -2 7 8 -1 9 -7 5 -10 -2',t[1])
            p(t[3],'-5 -7 3 -8 6 0 3 6 -4 3 -9 -2')
            p(t[4],'-5 -7 3 -8 4 -5 -1 -1 -6 -4')
            p(t[5],'-6 -4 -5 -7 1 -8 -2 -6 0 -6 -5 -4')
            l(t[4],'-4 2 1 3 4 1')
            if pattern and i%4 in (0,1):
                with s.at(-2,-1):
                    z=TURQUOISE if i%4 else LAPIS
                    p(z[4],'0 -5 4 -2 1 2 -3 1 -4 -2',t[0])
                    l(z[6],'-2 -1 0 -3 2 -1')
            with s.at(0,0,angle=0 if q>0 else math.pi,sign=q):
                s.mat=SILK
                p(belly[3],'-5 5 -2 7 6 6 6 9 -4 10 -7 8',belly[1])
                l(belly[5],'-3 7 1 8 4 7')
                if pattern and i%4==1:
                    s.bead(-2,5,2,GOLD)


def naga(s,x,y,k=1,a=0,q=1):
    """Five stones on an ivory-browed emerald head, the centre stone is the anchor."""
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        s.mat=SILK
        for j in range(4):
            with s.at(-7,4+j*6,1-j*.07,-.16*j,-1):
                p(ORCHID[2],'0 0 Q 8 -8 20 -8 40 -17 Q 33 4 16 9 0 12',INK,2)
                p(ORCHID[4],'3 -1 19 -6 37 -14 27 -2 17 0 21 2 8 5')
                p(ORCHID[5],'7 -1 18 -5 24 -5 15 -2')
                s.rim((GOLD[1],GOLD[4],GOLD[6]),'1 11 18 7 31 -2 40 -16',4)
        s.mat=GEM
        p(JADE[1],'-16 1 -7 -1 6 -1 15 6 26 8 32 13 27 21 18 25 6 26 -12 31 -24 23 -17 16 -23 18',INK,2)
        p(JADE[3],'-15 4 -6 0 9 4 16 10 27 11 29 14 17 20 6 17 -10 24 -7 18 -17 20')
        p(JADE[5],'-7 3 6 3 9 7 19 11 9 13 5 20 -4 18 -11 15')
        p(JADE[4],'-20 3 -9 6 -11 13 -22 19 -15 11')
        p(ECRU[3],'-14 26 -8 20 10 19 28 14 31 19 23 26 2 27 -16 39',INK,2)
        p(ECRU[5],'-7 22 11 21 27 16 28 19 24 22 16 21 13 24 10 23 8 25 0 24 -11 31')
        l(ECRU[6],'-7 24 6 22 18 22 24 20')
        l(INK,'-5 18 5 20 19 18 29 15',2)
        p(ECRU[6],'15 18 20 17 18 23',INK)
        p(JADE[2],'9 10 17 7 25 7 32 11 31 15 26 16 21 15 10 18',JADE[1])
        p(JADE[4],'10 11 20 8 26 9 30 11 27 12 20 11 16 13')
        l(JADE[6],'17 9 22 8 27 9')
        l(INK,'23 13 25 11 27 12',2)
        p(INK,'-15 4 -4 5 11 10 5 16 0 17 -6 14')
        p(GOLD[5],'-8 7 7 11 2 15 -3 13')
        p(ORCHID[0],'-1 8 2 8 2 14 0 15 -2 11')
        s.dot(ECRU[6],0,10)
        p(ECRU[6],'-26 -5 -11 0 -7 4 10 7 6 10 -10 5 -19 4',INK)
        l(JADE[6],'-16 16 -9 11 -14 17')
        s.mat=GILT
        p(GOLD[2],'-7 3 -19 1 -24 -6 -15 -4 -19 -13 -8 -8 -7 -22 0 -14 4 -7 14 -14 11 -3 7 4 3 6',INK,2)
        p(GOLD[5],'-11 0 -17 -8 -6 -5 -6 -17 2 -5 11 -10 6 1')
        p(JADE[4],'-4 -4 -5 -13 0 -6',INK)
        l(GOLD[6],'-5 -20 -3 -14 0 -11')
        for u,v,c in [(-17,-2,TURQUOISE),(-11,-7,ORCHID),(-4,-12,MINT),(7,-6,ECRU)]:
            s.bead(u,v,4,c)
        s.bead(0,0,6,GOLD)
        s.bead(0,0,4,LAPIS)


def earth_serpent():
    s=clear_scroll()
    p,l=s.p,s.l
    p(JADE[1],'47 57 Q 0 61 7 32 Q 15 22 25 23 Q 11 30 18 40 38 40',INK,2)
    p(JADE[4],'43 55 Q -12 51 20 25 Q 3 48 33 46')
    l(JADE[6],'11 45 Q 4 31 24 24')
    serpent(s,'42 45 C 97 43 62 84 27 72 C 7 64 3 88 26 94 Q 67 109 85 80',8,q=-1)
    serpent(s,'86 76 C 80 48 5 40 20 68 Q 25 81 58 78',11,TURQUOISE)
    serpent(s,'40 82 C 106 113 135 75 83 63 Q 52 50 88 39',11)
    naga(s,94,25)
    return s.image.crop((0,0,128,112))


def sky_gem(s,x,y,r,t=JADE,a=0):
    """The cut crystal throws a secondary facet towards the shoulder."""
    with s.at(x,y,r/12,a):
        p,l=s.p,s.l
        s.mat=GEM
        p(t[2],'-10 1 -7 -6 1 -15 9 -4 11 3 -1 14 -9 8',INK,2)
        p(t[4],'-9 0 -6 -6 1 -13 8 -4 3 0 -1 10 -1 5 -7 3')
        p(t[5],'-9 1 1 -13 0 -5 -5 1 -3 9')
        p(t[6],'-8 0 0 -11 -5 -1 -4 2')
        p(t[3],'4 -1 8 -3 10 3 4 7')
        l(t[5],'8 -2 9 3 2 10')
        l(t[6],'-8 0 -1 5 6 -4')
        p(ECRU[6],'-4 -5 -2 -10 -2 -5 2 -4 -2 -3 -3 0 -3 -3 -7 -4')


def feather_comb(s,x,y,k=1,a=0,q=1,t=JADE,stone=ECRU):
    """Kingfisher inlay on three open gold leaves."""
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        for j in range(3):
            with s.at(0,0,1-j*.1,-.57+j*.46):
                s.mat=GILT
                p(GOLD[2],'1 6 Q 0 -10 18 -12 30 -23 Q 30 -11 22 -9 26 -11 22 -3 18 -1 22 -1 12 2',INK,2)
                p(GOLD[5],'3 2 Q 4 -8 19 -11 28 -19 23 -9 17 -5 23 -7 19 -3')
                p(t[2],'4 1 Q 6 -8 20 -10 25 -15 Q 20 -4 10 -3')
                p(t[4],'7 -2 Q 9 -7 20 -9 16 -6')
                l(t[6],'8 -4 13 -6 18 -7')
                l(GOLD[6],'26 -17 16 -11 8 -10')
        s.bead(2,1,10)
        s.bead(2,1,7,stone)
        s.bead(-7,1,4,GOLD)
        s.bead(2,10,4,GOLD)
        s.bead(11,1,4,GOLD)


def sky_patch(s):
    """A rent in the cloud vault closes around five celestial minerals."""
    s.mat=SKY
    p,l=s.p,s.l
    s.o(MOSS[6],84,86,72)
    aureole(s,84,86,77,[MOSS[3],MOSS[4],MOSS[5],ECRU[6]],15)
    p('0b1b33','144 -5 116 19 155 28 135 51 149 47 132 76 177 51 178 72 197 53 199 -5')
    p('142546','153 -3 129 18 161 23 142 42 156 37 144 66 174 45 186 56 195 41 205 5')
    p(INKBLUE[0],'176 4 148 16 169 14 159 28 175 21 153 54 182 31 184 45 201 24')
    l(GOLD[5],'144 -5 116 19 155 28 135 51 149 47 132 76 177 51 178 72 197 53',2)
    l(GOLD[6],'113 1 124 13 119 24 123 41 120 48')
    l(GOLD[6],'149 48 174 18 170 29 184 20')
    for j in range(3):
        with s.at(-8,35+j*12):
            p([MOSS[4],MOSS[3],MOSS[2]][j],'0 -26 34 -2 26 -3 62 30 85 43 161 48 194 26 205 30 201 154 -3 152')
            l(MOSS[5],'0 -26 34 -2 26 -3 62 30')
    l(MOSS[4],'-5 39 4 40 11 45 11 49 8 49 7 46 16 47 21 50 18 52 8 52 6 55 2 55 -1 51 -1 47')
    l(MOSS[5],'-3 34 6 37 10 42 18 43 24 46')
    l(MOSS[3],'184 60 167 78 192 63')
    p(MOSS[2],'192 114 178 131 188 112 179 117 192 96')
    l(MOSS[4],'162 152 180 130 178 137 190 122')
    s.flecks([MOSS[5],ECRU[6],GOLD[4]],130,(0,0,192,126),-1,2)


def nuwa():
    s=Scroll(1211,['fffebc','cbdfa3','528965','165445','10273c','15172c'],(86,73),120)
    p,l=s.p,s.l
    sky_patch(s)
    # Long hair stands in silhouette against the shattered heavens.
    h=INKBLUE
    s.mat=FUR
    p(h[0],'130 81 132 129 175 177 20 223 28 130 13 142 Q 3 124 31 109 3 119 Q 32 84 46 52 Q 61 28 124 46')
    p(h[2],'56 54 51 91 Q 41 120 14 129 38 103 29 104')
    p(h[3],'44 96 51 77 50 92 35 110')
    p(h[1],'106 56 128 78 129 109 148 134 123 111 119 123')
    l(h[2],'119 93 123 114 157 150')
    l(GOLD[4],'42 70 Q 10 116 -4 112')
    s.mat=FACE
    p(PALE[2],'74 70 102 87 105 111 119 124 92 154 63 109',INK,2)
    p(PALE[4],'78 99 96 102 108 118 112 124 97 138 88 113')
    with s.at(-1,2,1.01):
        silk_robe(s,JADE,PORCELAIN)
    sea_silk(s,45,124,.89,-.5,-1,MOSS)
    with s.at(-16,22,.964,-.115):
        face(s,PALE,JADE,h,fine=True,smiles=True)
        tresses(s,h,knot=False,flowing=False)
        s.mat=FACE
        p(h[0],'142 86 146 88 147 92 140 94 143 91')
        p(PALE[4],'139 88 143 90 140 93 138 92')
        p(PALE[6],'137 87 141 90 140 91 136 91')
        l(PALE[2],'135 93 139 93')
        p(ORCHID[3],'119 59 122 53 126 59 124 63 122 65')
        p(GOLD[6],'121 57 123 56 124 59 123 61')
        l(ORCHID[3],'91 76 94 78 96 82')
        l(ORCHID[3],'94 88 99 90 104 88')
        p(h[1],'96 51 Q 91 67 84 72 Q 83 97 97 103 Q 81 97 81 74 83 52')
        l(h[3],'84 65 Q 75 95 99 105')
        # Flat diadem of pierced jade. Matched pearl chains end with a central drop.
        s.mat=GILT
        p(GOLD[2],'69 47 84 28 107 24 115 15 124 27 137 34 140 50 113 42 96 46 84 52',INK,2)
        p(GOLD[5],'72 44 88 31 101 30 111 27 116 19 123 32 133 36 139 47 119 38 99 42 83 48')
        p(JADE[2],'81 43 88 33 103 30 117 24 134 39 108 39')
        s.rim((GOLD[1],GOLD[5],GOLD[6]),'91 36 113 35 133 42',5)
        sky_gem(s,115,33,12,JADE)
        for j in range(7):
            s.bead(88+j*6,47-3*math.sin(math.pi*j/8),3,ECRU)
        feather_comb(s,73,58,1,.42,-1,JADE,MINT)
        s.bead(78,96,5,GOLD)
        s.bead(78,96,3,JADE)
        for i in range(4):
            s.bead(77-i,103+i*4,2,ECRU)
        sky_gem(s,74,121,6,JADE)
    s.mat=SILK
    p(JADE[1],'45 158 Q 75 168 93 164 120 152 140 155 160 200 102 225 34 224 31 204',INK,2)
    p(JADE[3],'48 165 84 172 120 157 139 207 93 193 62 218 23 219')
    p(JADE[4],'77 171 108 165 67 189 87 184 50 210')
    l(JADE[5],'58 182 78 176 83 177 75 182')
    l(JADE[1],'46 177 70 177 65 178')
    l(JADE[5],'85 177 95 170 100 169')
    s.rim((GOLD[0],GOLD[3],GOLD[5]),'91 174 119 152 136 189 104 202 97 187 107 175 114 182 109 191',7)
    s.relief=True
    open_hand(s,144,147,1.21,-.098,1,PALE)
    s.mat=GILT
    p(JADE[2],'118 174 134 173 144 178 144 187 137 188 126 185')
    s.rim((GOLD[0],GOLD[4],GOLD[6]),'117 164 130 174 145 179 148 172',7)
    s.bead(126,170,6)
    s.bead(126,170,4,JADE)
    s.bead(120,161,4,ECRU)
    s.bead(136,175,4,ECRU)
    # Five stones in climbing order. A bright void sits between wrist and ore.
    for x,y,r,t,a in [(172,32,8,ORCHID,.28),(154,54,8,TURQUOISE,.12),(171,69,7,ECRU,.25),(147,77,8,GOLD,-.1),(154,108,16,JADE,.18)]:
        s.mat=RAY
        with s.at(x,y,r/12):
            s.rim((GOLD[3],GOLD[5]),'-10 5 Q -15 3 -11 -7',3)
            s.rim((GOLD[3],GOLD[5]),'13 -8 Q 17 0 11 6',3)
        sky_gem(s,x,y,r,t,a)
    s.mat=RAY
    spark(s,144,103,ECRU[6],6)
    spark(s,168,97,GOLD[6],4)
    # Extension of the scaled tail, curling under her hand.
    serpent(s,'-9 147 C 5 190 118 228 174 193 Q 191 179 201 163',12,JADE,q=1)
    s.mat=RAY
    for x,y in [(63,54),(97,37),(38,168),(117,203),(175,192)]:
        spark(s,x,y,ECRU[6],4)
    return s.finish(1211)


WHITE='27213c 73637d c0afbb ead7c7 f6dfc9 f8f9e9 ffffe8'.split()


def empress(s,t=WHITE):
    """The mother looks directly ahead. Her brow jewel is cut in the shape of an eye."""
    p,l=s.p,s.l
    s.mat=FUR
    p(t[1],'-36 29 Q -51 5 -40 -23 -30 -39 -16 -46 13 -46 33 -34 43 -9 38 23 26 30 -13 21',INK,2)
    with s.at(0,0,1):
        tranquil(s,PALE,shut=False)
    for q in (-1,1):
        with s.at(0,0,sign=q):
            # Kohl hooks are wider than the jewel-like irises. Two dark red
            # cheek strokes echo the base figure without lifting the silhouette.
            s.mat=FACE
            p(ORCHID[3],'5 0 12 -5 19 -6 26 -5 33 -10 27 0 22 3 13 -1')
            p(PALE[4],'7 0 15 -5 20 -4 26 -2 22 2 13 2')
            p(INK,'6 3 Q 9 -3 23 -3 28 -5 25 -1 31 -2 22 5 15 6')
            p(ECRU[6],'8 3 13 0 23 -1 20 3 15 5')
            s.o(INK,15,2,4,4)
            s.o(JADE[3],15,2,3,3)
            l(JADE[5],'12 3 15 5 18 3')
            l(INK,'15 0 15 3',2)
            s.dot(ECRU[6],13,1)
            l(PALE[2],'14 7 20 6 24 4')
            p(ORCHID[3],'19 11 28 6 25 11 18 13 22 11')
            l(GOLD[5],'22 15 26 12')
            l(INK,'7 -7 15 -10 24 -11')
            s.mat=FUR
            p(t[2],'0 -43 13 -48 28 -45 Q 52 -33 43 -4 41 15 45 28 33 23 26 33 Q 32 14 31 -5 Q 20 -8 11 -21 1 -29',t[0],2)
            p(t[4],'3 -39 15 -46 26 -43 36 -35 39 -20 36 10 36 -2 33 -7 Q 12 -20 3 -39')
            p(t[6],'8 -37 20 -41 29 -34 34 -23 26 -30 32 -17 Q 19 -22 12 -34')
            l(t[5],'11 -25 Q 27 -9 30 -11')
            l(t[6],'39 -23 36 -18 38 6')
            p(t[1],'26 -12 Q 36 -6 32 11 31 17 38 29 34 27 Q 28 20 29 9')
            l(t[6],'29 -9 31 -3 30 9')
            s.mat=GILT
            s.rim((GOLD[1],GOLD[4],GOLD[6]),'1 -31 17 -27 27 -20 39 -17 51 -21',7)
            feather_comb(s,40,-16,.96,-.08,1,JADE,ECRU)
            for i in range(6):
                s.bead(42-2*math.sin(i*.6),-6+i*6,4,GOLD if i in (0,4) else ECRU)
            s.bead(42,29,6,GOLD)
            sky_gem(s,44,38,8,JADE,.06)
            s.rim((GOLD[0],GOLD[4],GOLD[6]),'6 -37 17 -31 25 -41 34 -56 33 -39 28 -28 44 -38 38 -25 24 -21',8)
            p(JADE[3],'13 -33 24 -43 30 -50 26 -38 21 -32 31 -36 25 -29',INK)
            l(JADE[6],'17 -35 24 -41 28 -47')
            s.bead(22,-30,4,GOLD)
    s.mat=GILT
    p(GOLD[2],'-27 -33 -19 -45 0 -66 16 -47 24 -33 9 -29 0 -9 -11 -28',INK,2)
    p(GOLD[5],'-22 -35 -17 -42 0 -62 13 -47 21 -34 7 -31 0 -14 -7 -31')
    p(GOLD[6],'-17 -39 0 -59 -8 -39 -7 -33')
    sky_gem(s,0,-40,15,JADE)
    s.bead(0,-19,6,GOLD)
    s.bead(0,-19,4,ORCHID)
    for q in (-1,1):
        for x,y in [(9,-24),(15,-22),(21,-20),(27,-18)]:
            s.bead(q*x,y,3,ECRU)


def earth_mantle(s,t=ORCHID):
    """Temple bells hang on an embroidered belt of five colours."""
    p,l=s.p,s.l
    s.mat=FACE
    p(PALE[1],'-22 5 18 -5 20 26 40 39 0 66 -33 44',INK,2)
    p(PALE[3],'-14 16 14 14 14 26 26 39 -1 58 -25 36')
    p(PALE[5],'0 25 10 23 11 29 21 38 5 40 2 45 -14 33')
    s.mat=SILK
    p(t[1],'-87 59 -52 28 -24 24 -2 49 26 24 53 31 86 54 95 136 -78 143',INK,2)
    for q in (-1,1):
        with s.at(0,0,sign=q):
            p(t[3],'0 51 31 25 66 40 80 76 53 124 0 125')
            p(t[5],'0 56 32 29 47 41 30 40 24 46 46 49 24 59 16 68')
            p(t[4],'0 80 38 61 52 73 38 77 20 86 4 87 27 78 43 68 22 76')
            l(t[6],'2 53 16 43 28 40')
            p(JADE[2],'16 26 24 11 42 10 75 32 88 63 77 116 33 135 39 87 43 47 30 31 6 48',INK,2)
            p(JADE[4],'21 20 38 13 72 34 78 52 59 82 76 43 48 30 36 17 34 21 23 25')
            p(JADE[5],'24 19 38 15 54 26 39 21 46 24 33 20')
            p(JADE[1],'42 36 52 65 46 98 79 51 71 94 52 119 31 128 40 91')
            p(JADE[3],'78 87 64 112 47 121 50 110 59 98 55 114')
            l(JADE[4],'75 89 66 112 53 121')
            s.rim((GOLD[1],GOLD[4],GOLD[6]),'76 92 63 114 42 133',6)
            s.mat=GILT
            s.rim((GOLD[0],GOLD[3],GOLD[6]),'1 52 25 26 31 22 55 33 73 53',8)
            s.rim((GOLD[0],GOLD[4],GOLD[5]),'18 116 45 63 47 48 44 33',8)
            for j in range(3):
                with s.at(44,33+j*11,angle=j*.14):
                    p(ECRU[3],'1 -5 18 0 35 -3 20 9 5 11',INK,2)
                    p(ECRU[6],'4 -3 18 3 30 0 16 6')
                    l(GOLD[3],'4 3 11 7 22 5')
            feather_comb(s,39,30,.74,-.01,1,GOLD,JADE)
            for j in range(6):
                s.bead(5+j*6,67-j*j*.61,4,ECRU)
                s.bead(6+j*5,81-j*j*.57,3,GOLD)
            s.bead(33,63,5,GOLD)
            s.bead(33,63,3,MINT)
    p(GOLD[2],'-22 62 -13 48 0 42 10 51 23 61 14 70 1 88 -12 72',INK,2)
    p(GOLD[5],'-19 61 -6 47 0 45 7 54 20 61 6 70 1 84 -10 68')
    sky_gem(s,0,61,14,TURQUOISE)
    s.bead(0,83,6)
    s.bead(0,83,4,MINT)


def nuwa_awakened():
    s=Scroll(1221,['fffbd5','ffba67','eb5d46','b93250','3a1234','100f29'],(90,85),131)
    p,l=s.p,s.l
    s.mat=SKY
    aureole(s,91,87,79,['d24934','e98535','ffd163','fffac9'],20)
    for i in range(20):
        with s.at(90,87,1,math.pi*i/10):
            p('ffb869','-8 -61 -3 -73 0 -82 4 -72 6 -61 0 -68')
            l(ECRU[6],'-4 -61 0 -77 3 -63')
            spark(s,0,-84,GOLD[6],3)
    s.flecks([ECRU[6],GOLD[5],ORCHID[5]],123,(0,0,192,156),-2,2)
    # The pearly hair spreads beyond the old shoulder line. Several broad
    # strands carry the contour above the bright, small-scale gold work.
    for q in (-1,1):
        with s.at(89,79,1,0,q):
            ponytail(s,22,-8,WHITE,-1.95,.82)
            ponytail(s,28,-5,WHITE,-1.72,.84)
            ponytail(s,31,-15,WHITE,-1.59,.75)
            sea_silk(s,46,53,.85,.24,1,ORCHID)
    with s.at(90,94,1.085,-.03):
        earth_mantle(s)
    with s.at(88,78,1.06,.032):
        empress(s)
    s.relief=True
    serpent(s,'4 150 Q 77 235 149 200 C 206 172 119 165 149 136',15,JADE)
    naga(s,151,116,.943,-.32)
    s.mat=RAY
    for x,y in [(12,62),(98,28),(33,88),(46,139),(163,108),(70,200),(92,157)]:
        spark(s,x,y,ECRU[6],5)
    return s.finish(1221)
