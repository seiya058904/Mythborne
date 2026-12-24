"""The green clouds of Cuiyun and their mistress beneath the moon."""
import math

from build_celestials import chrysanthemum, cloud_bun, silk_robe
from build_earthmother import sky_gem
from build_gongbi import (
    FACE, FUR, GEM, GILT, GOLD, INK, IVORY, RAY, SILK, SKY,
    Scroll, aureole, face, ponytail, spark, tassel, tresses,
)
from build_lotus import ribbon
from build_mercy import PALE, PEARL, sea_silk

JADE='08142c 0b2939 0c514c 11755b 36a96c 8be18e e0ffb6'.split()
VIOLET='190d27 301237 55214b 83325e bb5275 e7909b fff2dc'.split()
NIGHT='0a0c26 131330 23214b 36346a 5e518a 9782be c1b1f6'.split()
CYAN='0b1b3c 123c57 08676c 0a9296 3bccbf 8eecce edffdb'.split()
SILVER='111730 353a5b 656a9e 8f9fcc c2d9eb e3fae6 fffff4'.split()
CRIMSON='2e122b 561134 8c173f c42545 ea4046 ff8674 fff1ba'.split()


def palm(s,x,y,k=1,a=0,q=1,t=JADE,lit=False):
    """A palm leaf folded around a gilded rib. A drawn split separates each vein."""
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        s.mat=SILK
        p(t[1],'0 0 -9 7 -29 2 -43 9 -37 -14 -28 -18 -38 -22 -34 -39 -30 -36 -34 -48 -26 -63 -18 -65 -22 -69 -10 -77 0 -93 6 -82 23 -74 17 -69 28 -65 34 -51 31 -41 35 -45 38 -32 32 -19 41 -23 37 -6 25 -2 34 4 17 7 13 4',INK,2)
        p(t[3],'-4 0 -11 3 -24 -2 -39 5 -32 -13 -15 -17 -33 -20 -33 -34 -23 -32 -32 -47 -25 -60 -9 -62 -18 -67 -6 -78 0 -88 6 -76 19 -73 12 -68 26 -62 31 -50 24 -41 33 -42 35 -31 27 -14 37 -20 33 -7 22 -5 19 4')
        p(t[4],'-4 -1 -30 -8 -18 -12 -3 -11 -29 -21 -31 -29 -23 -26 -5 -23 -26 -37 -27 -45 -20 -44 -27 -54 -13 -53 -16 -65 -4 -76 0 -83 0 -5')
        p(t[4],'3 -59 14 -72 7 -66 20 -64 25 -59 11 -55 10 -46 28 -50 24 -44 14 -37 31 -38 24 -29 12 -25 20 -18 6 -16')
        p(t[5],'-20 -50 -8 -54 -4 -70 -2 -18 -15 -31 -8 -33 -22 -39 -19 -45')
        p(t[6],'-16 -50 -8 -50 -5 -62 -3 -48 -12 -38 -8 -46')
        for u in [-1,1]:
            with s.at(0,0,sign=u):
                for i in range(4):
                    y0=-5-14*i
                    x0=31-i*3
                    p(t[2],[(1,y0),(x0,y0-15),(x0-9,y0-7),(4,y0+4)])
                    l(t[5 if u==1 else 6],[(3,y0-2),(x0-5,y0-13)])
                    l(t[4],[(8,y0),(x0-10,y0-6)])
        s.rim((t[2],t[5]),'-27 -59 -12 -67 -3 -78',4)
        l(t[6],'-31 -32 -31 -24 -27 -22')
        s.mat=GILT
        p(GOLD[2],'-5 32 -4 -10 -2 -62 0 -83 5 -12 6 38 -4 39',INK,2)
        p(GOLD[5],'-3 27 -2 -48 1 -75 1 6 4 33 -1 35')
        l(GOLD[6],'-1 -62 -2 -5')
        s.rim((GOLD[0],GOLD[4],GOLD[6]),'-13 -8 -4 1 7 0 13 -9',7)
        s.bead(0,0,9,GOLD)
        s.bead(0,0,6,t)
        s.bead(0,36,6,GOLD)
        s.bead(0,36,4,CRIMSON)
        tassel(s,0,46,.67,-a+.3,CRIMSON)
        if lit:
            s.mat=RAY
            for px,py in [(-20,-37),(25,-54),(8,-64),(14,-21),(-2,-17)]:
                spark(s,px,py,IVORY[6],4)


def grasp(s,x,y,k=1,a=0,q=1,t=PALE):
    """The fan handle passes inside the thumb and the nearest three fingers."""
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        s.mat=FACE
        p(t[3],'-23 44 -20 26 -24 14 -22 11 -19 12 -14 21 -5 14 8 12 13 15 11 20 14 22 10 29 -3 35 -9 46',t[0],2)
        p(t[5],'-20 38 -17 26 -21 14 -15 22 -3 17 7 13 9 20 1 29 -4 29 -12 44')
        for i in range(3):
            with s.at(-7+i*2,13+i*6):
                p(t[4],'0 1 9 -3 17 -1 18 3 16 7 10 6 9 4 3 6',t[1])
                p(t[6],'3 1 10 -1 15 1 9 2 5 4')
                l(CRIMSON[3],'11 2 14 3 13 5')
        s.mat=GILT
        s.rim((INK,GOLD[4],GOLD[6]),'-20 33 -15 41 -6 43',8)
        s.bead(-17,38,6,GOLD)
        s.bead(-17,38,4,JADE)


def rakshasi(s,h=NIGHT,eye=JADE,*,moon=False):
    p,l=s.p,s.l
    face(s,PALE,eye,h,fine=True,smiles=not moon)
    tresses(s,h,flowing=False)
    s.mat=FACE
    p(VIOLET[3],'92 65 98 63 106 65 115 70 102 66 95 68')
    p(CRIMSON[3],'85 69 99 70 107 73 103 76 95 73')
    p(CRIMSON[4],'86 70 95 71 99 76 99 78')
    p(NIGHT[0],'83 71 100 73 112 74 118 79 112 78 100 77 96 76 99 79 91 76')
    p(NIGHT[0],'126 78 133 74 146 66 142 73 139 73 140 78')
    l(CRIMSON[4],'134 82 139 79')
    l(PALE[4],'96 84 105 86 111 85')
    s.o(CRIMSON[1],101,87,1)
    p(CRIMSON[2],'111 99 120 98 124 99 127 98 131 99 125 104 119 103')
    p(CRIMSON[4],'114 99 121 99 127 100 123 103 119 102')
    l(CRIMSON[5],'120 101 125 101')
    s.mat=FUR
    p(h[2],'74 51 80 41 112 36 Q 128 54 118 69 117 60 110 50 Q 105 63 82 67 92 55 90 69 83 87 75 73',INK)
    p(h[4],'83 50 105 40 110 44 98 57 87 62 78 63')
    p(h[5],'84 51 102 42 94 51 102 49 84 60')
    p(h[4],'110 39 116 45 119 59 112 49')
    l(h[6],'98 47 92 53 81 59')
    l(h[6],'114 42 118 47 120 56')
    p(h[2],'78 56 Q 94 78 84 95 85 81 80 77 71 74')
    l(h[5],'82 63 85 77 84 86')
    l(h[1],'117 48 113 56 105 62')
    s.mat=GILT
    p(GOLD[3],'62 72 36 53 53 56 48 41 68 63 79 65 69 69 62 83',INK,2)
    p(GOLD[5],'63 70 41 55 53 60 50 47 65 65 74 65 64 69 60 75')
    s.bead(72,93,6,GOLD)
    s.bead(72,93,4,eye)
    for i in range(3):
        s.bead(69-i,101+i*4,2,GOLD)
    sky_gem(s,64,117,8,eye,.15)
    s.mat=GEM
    p(CRIMSON[2],'121 60 124 53 127 59 124 65',CRIMSON[0])
    l(CRIMSON[5],'123 58 124 56')


def leaves(s,x,y,k=1,a=0,q=1,t=JADE):
    with s.at(x,y,k,a,q):
        s.mat=SILK
        s.p(t[2],'0 0 Q 18 -21 42 -8 56 -13 Q 31 15 0 0',INK)
        s.p(t[4],'5 -2 15 -10 41 -10 50 -11 26 -1 34 -6 17 -3')
        s.l(t[6],'3 0 21 -7 45 -8')
        s.l(t[4],'19 3 29 -2 32 -1')


def tieshan():
    s=Scroll(910,['ffecb7','afe887','52b575','145667','132240','0c1125'],(78,68),128)
    p,l=s.p,s.l
    t=JADE
    s.mat=SKY
    aureole(s,97,80,75,[t[2],t[3],t[6],GOLD[5]],16)
    s.flecks([t[5],GOLD[6],t[6]],159,(0,0,192,194),5,-1)
    ponytail(s,79,60,NIGHT,-.01,1.14)
    ponytail(s,81,52,NIGHT,-.37,.974)
    ribbon(s,70,51,.96,-.11,-1,CRIMSON)
    s.mat=SILK
    p(t[1],'0 226 29 129 98 118 138 125 183 177 194 228',INK,2)
    p(t[3],'42 127 143 136 165 166 181 211 121 204')
    silk_robe(s,t,PEARL,GOLD)
    s.mat=FACE
    p(PALE[2],'83 82 103 91 118 117 116 138 87 121',INK)
    p(PALE[4],'87 102 109 113 115 134 89 119')
    with s.at(-20,3,1,.024):
        cloud_bun(s,NIGHT,JADE)
        rakshasi(s)
        s.mat=GILT
        s.rim((INK,GOLD[3],GOLD[6]),'61 49 81 43 91 26 105 37 119 22 133 34 151 30 138 48',8)
        for x,y in [(83,40),(95,29),(117,32),(138,39)]:
            s.bead(x,y,6,GOLD)
            s.bead(x,y,4,t)
        chrysanthemum(s,67,56,1.29,CRIMSON,GOLD)
    s.rim((INK,GOLD[3],GOLD[6]),'55 108 73 135 97 146 115 127',7)
    s.bead(94,143,9,GOLD)
    s.bead(94,143,6,t)
    sea_silk(s,68,137,.951,.068,-1,CRIMSON)
    s.relief=True
    s.mat=SILK
    p(t[2],'15 224 76 187 131 145 166 163 147 208 186 224',INK,2)
    p(t[4],'37 221 87 187 123 158 98 192 107 191 86 204')
    p(t[3],'104 207 118 177 145 165 130 204 147 221 101 222')
    s.rim((INK,GOLD[4],GOLD[6]),'33 223 87 196 121 165 146 173 159 190 145 201 72 229',8)
    p(t[4],'161 193 163 207 183 218 165 210 157 209')
    l(t[5],'142 209 160 218 182 219')
    palm(s,146,134,.895,.264)
    grasp(s,146,134,.895,.264)
    leaves(s,60,185,.793,-.202,-1)
    leaves(s,19,203,.491,.452)
    for x,y in [(63,44),(117,43),(47,63),(159,95),(75,128),(112,164)]:
        spark(s,x,y,GOLD[6],3)
    return s.finish(910)


def moon(s,x,y,r):
    with s.at(x,y,r/74):
        s.mat=SKY
        s.o(SILVER[4],0,0,74,edge=IVORY[6],w=3)
        s.o(SILVER[5],-3,-2,71)
        s.o(None,0,0,79,edge=CYAN[4],w=1)
        s.o(None,0,0,82,edge=SILVER[6],w=1)
        s.o(NIGHT[3],-20,11,67)
        s.o(NIGHT[2],-22,13,66)
        for x,y,r in [(30,-47,8),(48,-30,5),(57,-12,9),(10,-59,6),(-2,-64,3),(45,-45,4)]:
            s.o(SILVER[4],x,y,r)
        for i in range(24):
            with s.at(0,0,1,math.tau*i/24):
                s.p(CYAN[5],'0 -75 -2 -78 0 -82 1 -79')
                s.dot(IVORY[6],0,-79)


def lunar_hairpin(s,t=SILVER,g=GOLD,eye=CYAN):
    p,l=s.p,s.l
    for i in range(4):
        leaves(s,75,53,.818-i*.064,.233*i+.223,-1,t)
    s.mat=GILT
    p(g[1],'49 49 39 33 65 44 55 19 71 27 80 12 87 25 115 28 123 13 133 34 147 23 144 44 131 53 121 45 100 46 83 58',INK,2)
    p(g[4],'51 46 45 37 67 49 60 26 70 33 79 16 84 32 116 31 123 17 130 37 145 27 140 43 121 42 82 54')
    p(g[6],'74 36 80 19 82 37 116 32 124 21 124 39 87 46')
    p(t[1],'53 25 C 76 44 110 30 97 5 Q 129 39 91 56 Q 60 60 53 25',INK,2)
    p(t[4],'55 28 C 81 52 110 23 101 13 107 21 104 40 89 51 73 52 60 42')
    p(t[6],'60 33 Q 93 46 103 23 102 32 94 40 81 46 72 44')
    sky_gem(s,85,29,11,eye)
    chrysanthemum(s,60,52,1.06,t,eye)
    s.bead(105,43,7,g)
    s.bead(105,43,4,eye)
    s.bead(124,39,8,g)
    s.bead(124,39,5,eye)
    for i in range(5):
        s.bead(46-i*3,56+i*4,2,t)
    sky_gem(s,30,79,7,eye,.42)


def tieshan_awakened():
    s=Scroll(911,['bbeff7','25819b','314986','21244e','100f31','070b25'],(92,83),120)
    p,l=s.p,s.l
    t=CYAN
    g=GOLD
    s.mat=SKY
    with s.at(74,85,1,.223,-1):
        moon(s,0,0,69)
    s.flecks([IVORY[6],SILVER[6],t[5]],148,(0,0,192,207),6,-2)
    for i in range(3):
        ponytail(s,112,53+i*14,SILVER,-2.58+i*.165,1.27)
    sea_silk(s,90,76,1.28,-.225,1,NIGHT)
    s.mat=SILK
    p(NIGHT[1],'-4 220 17 149 82 111 132 94 170 122 199 164 199 229',INK,2)
    p(NIGHT[3],'4 217 34 150 69 129 146 119 172 133 192 177 162 158 174 194 157 183 164 211')
    with s.at(194,11,.987,.021,-1):
        silk_robe(s,JADE,NIGHT,g)
    p(PEARL[3],'72 127 130 112 111 147 80 166 70 146',INK,2)
    p(PEARL[5],'75 131 122 117 103 142 95 145 101 139 83 155 78 159')
    p(PALE[2],'75 85 113 93 117 121 84 147 67 129',INK,2)
    p(PALE[4],'71 99 103 98 108 119 84 141 75 131')
    with s.at(192,6,1.024,.021,-1):
        rakshasi(s,SILVER,CYAN,moon=True)
        lunar_hairpin(s)
    s.rim((INK,g[4],g[6]),'65 130 80 136 106 124 124 112',7)
    s.bead(82,135,9,GOLD)
    s.bead(82,135,6,JADE)
    for i in range(4):
        leaves(s,127,132,.889,.088-i*.36,1,CYAN)
    chrysanthemum(s,134,132,1.284,PEARL,CYAN)
    s.relief=True
    s.mat=SILK
    p(NIGHT[1],'10 225 35 172 60 162 71 170 127 144 172 165 197 211 200 227',INK,2)
    p(NIGHT[4],'73 192 96 163 125 147 161 161 174 185 140 168 158 182 133 184 105 202 127 166')
    p(NIGHT[3],'48 224 66 189 93 171 87 179 64 215')
    p(t[3],'101 211 134 174 162 182 184 211 155 217 151 204 125 212')
    p(t[4],'114 206 141 177 160 188 144 191')
    s.rim((INK,g[3],g[6]),'165 156 186 182 188 193 174 198 169 189 181 188',8)
    s.rim((INK,PEARL[3],PEARL[6]),'71 224 126 197 166 156',10)
    s.rim((INK,g[3],g[6]),'144 146 139 172 107 174 100 188 120 194 143 184',7)
    s.bead(142,167,7,g)
    s.bead(142,167,4,JADE)
    palm(s,85,173,.927,-1.048,-1,CYAN,True)
    grasp(s,85,173,.927,-1.048,-1,PALE)
    sea_silk(s,129,187,.965,-.065,1,SILVER)
    leaves(s,23,193,.858,-.533)
    leaves(s,73,214,.675,.01,-1,SILVER)
    s.rim((t[2],t[5]),'4 219 Q 53 204 103 219 95 221 141 216',5)
    leaves(s,40,202,.495,-.433,1,CYAN)
    for x,y in [(31,59),(145,34),(117,43),(162,85),(68,161),(111,119)]:
        spark(s,x,y,IVORY[6],4)
    return s.finish(911)
