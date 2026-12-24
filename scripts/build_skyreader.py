"""Fu Xi, the seven silk strings and the circles of the River Diagram."""
import math

from build_gongbi import (
    FACE, FAIR, FUR, GILT, GOLD, INK, MAIL, MOON, RAY, SILK, SKY,
    Scroll, face, polar, ponytail, spark, tassel, tresses,
)
from build_marshals_jie import beard
from build_mercy import PALE, PEARL
from build_earthmother import JADE, ECRU, sky_gem
from build_celestials import silk_robe, open_hand

TEAL='0c192f 0e2c42 1f5258 417b6c 6ca88b a4dba9 e7f8c4'.split()
EBONY='0c0f1d 11172c 1c2841 2d435b 456a7e 79acb0 b0cabe'.split()
CLAY='1e172b 52222f 782c2a 9f3d26 d06831 f19941 ffda94'.split()
BRASS='251724 5e2921 9c5124 cf923e faba57 ffdc76 fffbb7'.split()
RIVER='081128 121f43 1a3c6c 23688b 3da6b4 89dfcc d8ffe8'.split()


def soundboard(s,x,y,k=1,a=0):
    """Two ivory bridges, thirteen inlays and seven separate strings."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        t=CLAY
        s.mat=SILK
        p(t[1],'-88 -17 -61 -14 -50 -17 22 -18 42 -24 73 -24 88 -20 93 16 89 24 73 28 47 27 27 21 -47 19 -59 13 -84 15 -92 10 -95 -9',INK,2)
        p(t[2],'-90 -15 -61 -13 -49 -15 29 -15 41 -22 74 -21 86 -18 92 13 86 20 71 24 48 23 25 18 -50 16 -60 12 -86 13')
        p(t[0],'-84 -11 73 -15 81 15 -82 12')
        p(t[4],'44 -17 69 -15 55 -11 15 -13 -29 -10')
        p(t[3],'-67 10 27 13 63 10 77 15 34 17')
        l(t[5],'-90 -14 -64 -11 -48 -15 21 -16 37 -21 73 -21')
        # The pitch inlays are spaced to frame the left-hand stops.
        s.mat=GILT
        for i in range(13):
            px=-67+i*11
            y0=-13 if px<34 else -18
            s.o(BRASS[5],px,y0,2 if i==6 else 1)
        for u,v in [(-83,10),(75,16)]:
            with s.at(u,0):
                p(BRASS[2],f'-4 {-v-5} 3 {-v-5} 4 {v+6} -3 {v+5}',INK,2)
                l(BRASS[5],[(-2,-v-3),(-1,v+1)],3)
                l(ECRU[6],[(-2,-v),(0,v)])
        for i in range(7):
            y0=(i-3)*3
            y1=(i-3)*4
            c=[ECRU[6],TEAL[5],GOLD[5],MOON[6],BRASS[5],TEAL[5],ECRU[5]][i]
            l(c,[(-83,y0),(76,y1)])
            s.dot(GOLD[5],79,y1)
        s.mat=GILT
        s.rim((BRASS[0],BRASS[4],BRASS[6]),'-83 14 -62 13 -50 18 27 20 44 25 71 26 90 22',5)
        s.bead(-89,1,5,BRASS)
        s.bead(-89,1,3,JADE)
        s.bead(86,0,7,BRASS)
        s.bead(86,0,4,TEAL)
        tassel(s,76,25,.58,.14,CLAY)


def press(s,x,y,k=1,a=0,f=PALE):
    """The fingertips stop three strings independently."""
    with s.at(x,y,k,a):
        s.mat=FACE
        p,l=s.p,s.l
        p(f[2],'-18 -10 -14 -24 0 -20 12 -22 26 -15 32 -9 32 -5 28 -5 25 -8 27 -2 25 2 21 1 19 -4 19 4 17 7 13 6 11 1 9 10 6 13 3 13 -1 6 -2 -3 -7 2 -8 8 -12 9 -16 4 -13 -2 -15 -5',f[0],2)
        p(f[4],'-15 -12 -12 -20 1 -17 10 -20 23 -15 30 -10 29 -6 20 -12 25 -2 22 0 15 -11 17 3 14 5 10 -7 8 11 4 10 2 -5 -10 -2 -12 6 -14 3 -11 -5')
        p(f[5],'-14 -13 3 -16 11 -19 23 -15 15 -15 17 -10 10 -14 7 -10 10 -16 4 -13 2 -7 -6 -8 -11 -5')
        p(f[5],'4 -7 7 -11 7 6 5 6')
        l(f[6],'3 -15 9 -17 20 -15')
        l(f[1],'1 -7 2 4 4 10')
        l(f[1],'9 -10 11 -5 11 -3')
        l(f[1],'15 -13 17 -8')
        l(f[2],'24 -12 26 -11')
        l(f[6],'5 8 6 11')
        l(f[6],'15 2 16 4')
        l(f[6],'23 -3 24 -1')
        s.mat=GILT
        s.rim((BRASS[0],BRASS[4],BRASS[6]),'-19 -22 -11 -14 -21 -7',6)
        s.bead(-15,-12,4)
        s.bead(-15,-12,3,JADE)


def pluck(s,x,y,k=1,a=0,f=PALE):
    """A hooked forefinger draws one of the upper strings."""
    with s.at(x,y,k,a):
        s.mat=FACE
        p,l=s.p,s.l
        p(f[2],'12 -22 25 -23 26 -14 14 -8 9 -5 6 1 -1 7 -6 7 -7 4 0 -1 0 -4 -9 -2 -18 -4 -22 -1 -22 4 -26 4 -29 -2 -26 -9 -17 -12 -22 -15 -27 -15 -26 -19 -18 -21 -13 -18 -17 -24 -13 -25 -4 -18 4 -21',f[0],2)
        p(f[4],'19 -21 24 -18 9 -9 2 1 -3 5 -5 5 3 -2 1 -6 -17 -6 -24 -4 -24 1 -27 -2 -24 -8 -11 -11 -20 -17 -26 -16 -25 -18 -18 -19 -8 -14 -14 -23 -7 -19 -4 -14 4 -17')
        p(f[5],'12 -19 18 -18 10 -14 3 -13 1 -9 -13 -7 -20 -7 -8 -11 -12 -13 -5 -11 -6 -15 0 -13')
        l(f[6],'-21 -9 -8 -11 -3 -11')
        l(f[6],'1 -2 8 -9 13 -10')
        l(f[6],'-25 0 -24 2')
        l(f[3],'5 -15 7 -10 3 -8')
        s.mat=GILT
        s.rim((BRASS[0],BRASS[4],BRASS[6]),'17 -23 16 -15 22 -12',6)
        s.bead(17,-16,4)
        s.bead(17,-16,3,JADE)


def cosmogram(s,x,y,k=1,t=RIVER,g=BRASS):
    """Mirror of the battlefield diagram. The line nearest the centre is read first."""
    from pixel_lib import XIANTIAN
    with s.at(x,y,k):
        s.o(t[1],0,0,70,edge=t[0],w=2)
        s.o(t[2],0,0,68,edge=g[4])
        s.o(t[1],0,0,65,edge=t[4],w=2)
        for j,v in enumerate(XIANTIAN):
            with s.at(0,0,1,math.pi/4*j):
                s.p(t[2],'-24 -58 -20 -61 20 -61 24 -58 15 -38 -15 -38',g[2])
                s.l(g[5],'-19 -61 19 -61')
                for i in range(3):
                    r=-44-i*6
                    for u,w in ([(-10,10)] if v&(1<<i) else [(-10,-3),(3,10)]):
                        s.l(g[1],[(u,r),(w,r)],5)
                        s.l(g[4],[(u,r),(w,r)],3)
                        s.l(g[6],[(u,r-1),(w,r-1)])
                s.l(t[4],'15 -44 18 -51 17 -55')
                s.l(t[5],'-22 -56 -20 -52 -17 -39')
        for r in [37,39,71]:
            s.o(None,0,0,r,edge=g[4])
        for j in range(64):
            a=j*math.tau/64
            s.l(t[4],[polar(0,0,a,67),polar(0,0,a,70)])


def river(s,x,y,k=1):
    """Odd groups in light and even groups in dark, on the five-point chart."""
    with s.at(x,y,k):
        def chain(coords,white):
            s.l(RIVER[4],coords)
            for x1,y1 in coords:
                s.o(ECRU[6] if white else EBONY[0],x1,y1,1.7,edge=GOLD[5])
                if white:
                    s.dot(ECRU[6],x1,y1)
        def row(n,y1,d=6):
            chain([((i-(n-1)*.5)*d,y1) for i in range(n)],n%2==1)
        row(7,-27,6)
        row(2,-20)
        row(6,27,5.8)
        s.o(ECRU[6],0,19,2,edge=GOLD[3])
        with s.at(0,0,angle=-math.pi/2):
            row(8,-28,5)
            row(3,-20)
            row(9,28,4.5)
            row(4,20)
        chain([(-6,0),(0,0),(6,0)],True)
        chain([(0,-6),(0,0),(0,6)],True)
        for v in (-12,12):
            chain([(u,v) for u in range(-12,13,6)],False)


def brow_comb(s,t=TEAL,g=BRASS):
    p,l=s.p,s.l
    s.mat=GILT
    p(t[1],'57 59 64 31 78 39 87 19 95 26 103 23 112 8 125 26 140 28 138 54 128 49 112 47 94 49 68 65',INK,2)
    p(t[3],'64 57 68 39 79 45 88 25 96 30 104 26 113 14 124 32 136 30 135 49 104 42 90 45')
    p(t[5],'72 50 80 46 89 28 95 31 87 42 99 36 89 45')
    s.rim((g[0],g[4],g[6]),'61 60 89 45 109 41 126 44 138 52',7)
    s.rim((g[0],g[4],g[6]),'78 47 85 32 94 37 111 14 128 37 137 31',5)
    p(g[2],'98 40 113 17 130 39 114 56',INK,2)
    p(g[5],'101 40 113 21 127 39 114 53')
    sky_gem(s,113,38,10,JADE)
    s.bead(86,45,4,PEARL)
    s.bead(94,42,4,PEARL)
    s.bead(128,42,4,PEARL)
    s.bead(69,54,8,g)
    s.bead(69,54,5,JADE)
    tassel(s,66,66,.72,-.22,t)


def fur_sleeve(s,x,y,k=1,a=0,q=1,t=TEAL):
    p,l=s.p,s.l
    with s.at(x,y,k,a,q):
        s.mat=SILK
        p(t[1],'-16 21 -30 -2 -35 -33 -26 -52 -13 -41 10 -20 24 6 9 21 -1 31',INK,2)
        p(t[3],'-14 18 -25 -12 -28 -33 -20 -27 -25 -39 -15 -40 7 -18 21 3 9 14 -3 24')
        p(t[5],'-16 -35 2 -13 -2 -11 -17 -19 -11 -8 -7 5 -19 -9 -20 -24')
        l(t[6],'-20 -37 -12 -27 2 -12')
        l(t[4],'-25 -11 -18 -6 -11 6')
        p(EBONY[1],'-4 15 -2 0 12 -11 27 4 21 11 11 12 4 21',INK,2)
        s.rim((BRASS[0],BRASS[4],BRASS[6]),'-7 19 -5 5 5 -13 23 -6',8)
        s.rim((BRASS[0],BRASS[4]),'-16 11 -13 2 1 -17 11 -19',5)
        s.bead(-6,5,6)
        s.bead(-6,5,4,JADE)
        s.bead(4,-12,4,PEARL)


def fuxi():
    s=Scroll(414,['e3f5b3','8ad6bf','358c97','255575','141a37','0b1122'],(99,80),132)
    p,l=s.p,s.l
    s.mat=SKY
    cosmogram(s,96,93,1.21,EBONY,TEAL)
    s.flecks([TEAL[5],ECRU[6]],115,(0,0,192,161),1,-2)
    # He inclines his head towards the bass strings.
    for i in range(3):
        ponytail(s,117,53+i*15,EBONY,-2.61+i*.19,.86)
    with s.at(189,0,1.033,0,-1):
        silk_robe(s,TEAL,ECRU)
    s.mat=FACE
    p(PALE[2],'95 76 126 76 112 112 81 140 66 102',INK)
    p(PALE[4],'75 94 104 105 82 129')
    with s.at(200,-14,1.038,-.18,-1):
        face(s,PALE,TEAL,EBONY,wrinkles=True)
        tresses(s,EBONY,flowing=False)
        beard(s,EBONY,long=True)
        brow_comb(s)
        s.mat=FACE
        p(PALE[4],'91 72 110 73 122 81 111 86 97 85')
        p(PALE[5],'94 74 108 74 116 81 108 80 99 77')
        p(INK,'94 76 111 79 116 80 112 82 102 81')
        l(PALE[2],'100 83 107 84 114 83')
        p(PALE[4],'127 76 139 69 139 82 130 82')
        p(INK,'127 80 133 78 140 74 138 78 134 80')
        l(PALE[2],'129 81 133 81')
        l(PALE[2],'121 70 127 65 133 62')
        s.bead(76,96,5)
        s.bead(76,96,3,JADE)
        s.mat=FUR
        p(EBONY[1],'118 42 Q 124 66 134 72 Q 126 62 125 48')
        l(EBONY[4],'92 48 Q 74 49 84 79')
    s.mat=SILK
    p(TEAL[1],'-12 166 31 161 72 183 157 145 215 113 206 223 -12 233')
    p(TEAL[3],'39 199 80 181 95 176 127 176 156 223 51 225')
    p(ECRU[4],'38 205 66 193 53 223 16 225')
    p(TEAL[4],'84 191 97 178 106 191 131 212 96 193 103 216 71 220')
    s.rim((BRASS[0],BRASS[3],BRASS[5]),'51 197 43 214 41 225',7)
    s.rim((BRASS[0],BRASS[4],BRASS[6]),'55 197 89 204 135 191 155 209',6)
    p(TEAL[2],'-4 201 9 197 38 206 23 202 10 218 21 215 5 226')
    p(TEAL[2],'151 187 170 178 162 199 169 192 188 176 183 202 174 215 165 217 179 202')
    l(TEAL[4],'154 190 168 183 156 199')
    l(TEAL[5],'159 186 163 186')
    s.bead(90,204,12,BRASS)
    s.bead(90,204,9,JADE)
    fur_sleeve(s,25,160,1.04,.02,-1)
    fur_sleeve(s,163,124,1.05,.47,1)
    s.relief=True
    soundboard(s,94,166,1,-.217)
    s.mat=FACE
    p(PALE[2],'19 148 32 147 41 159 30 171 21 168 18 162',INK)
    p(PALE[5],'22 152 30 150 37 160 32 163')
    p(PALE[3],'21 163 29 160 35 167 33 171 27 169')
    p(PALE[2],'153 120 166 117 171 127 162 138 154 134',INK)
    p(PALE[4],'156 122 164 121 167 126 159 131')
    press(s,49,175,1,-.232)
    pluck(s,143,148,1,-.217)
    s.mat=GILT
    s.rim((BRASS[0],BRASS[4],BRASS[6]),'5 164 13 151 25 148 29 143',7)
    s.bead(22,149,5)
    s.bead(22,149,3,JADE)
    s.rim((BRASS[0],BRASS[4],BRASS[6]),'148 118 157 117 168 121 174 129',7)
    s.bead(163,120,5)
    s.bead(163,120,3,JADE)
    s.mat=RAY
    l(TEAL[5],'113 150 120 144 128 142 142 141')
    l(TEAL[4],'106 149 109 145 116 141 122 140')
    s.mat=RAY
    for x,y in [(97,43),(85,160),(115,157),(52,173),(154,140)]:
        spark(s,x,y,ECRU[6],4)
    return s.finish(414)


POLAR='0c1021 0e2340 1c4969 357799 6da3c2 a4d9dd ffefd3'.split()
RUST='2d1122 5c1d29 973321 c85b26 f58b30 ffc153 fff1ad'.split()
DRIFT='211d37 4d4157 a27b72 d39f6c f0c58a fce7b7 ffffe9'.split()


def luminous_crown(s,t=RIVER):
    """Twin horn-shaped gold wings and a jade gnomon aimed at the North Star."""
    p,l=s.p,s.l
    s.mat=GILT
    for x,y,k,a,q in [(77,46,1,.22,-1),(133,37,.64,-.12,1)]:
        with s.at(x,y,k,a,q):
            p(BRASS[2],'0 5 3 -9 22 -22 21 -16 30 -21 51 -36 Q 50 -25 40 -17 54 -22 47 -10 31 0 19 4 24 10 15 17 5 20',INK,2)
            p(BRASS[4],'3 4 9 -7 19 -18 16 -8 30 -18 48 -31 38 -17 45 -20 41 -15 48 -18 33 -5 17 -2 11 7')
            p(BRASS[6],'15 -6 36 -21 44 -26 26 -10')
            p(t[2],'6 2 19 -9 17 -5 31 -14 23 -6 34 -9 22 0 10 5',INK)
            p(t[5],'16 -5 26 -10 24 -6 9 2')
            s.rim((BRASS[0],BRASS[3],BRASS[6]),'13 4 25 2 32 8 28 15 23 14',7)
            s.bead(14,3,8)
            s.bead(14,3,5,TEAL)
    p(BRASS[2],'62 57 86 26 107 28 121 13 134 30 144 46 125 44 120 55 107 46 83 52',INK,2)
    p(BRASS[4],'70 53 88 30 109 34 120 20 130 34 141 44 125 41 119 49 107 41 88 47')
    p(t[2],'76 48 89 32 108 36 122 28 133 38 105 39 91 44')
    l(t[6],'79 47 90 36 102 36')
    p(BRASS[2],'104 36 115 21 119 6 127 30 137 34 133 43 119 60 112 46',INK,2)
    p(BRASS[4],'107 35 118 18 120 10 124 29 134 36 119 55 115 41')
    p(BRASS[6],'108 34 118 21 120 20 117 30 111 40')
    sky_gem(s,120,37,13,TEAL,.069)
    sky_gem(s,118,53,5,RUST)
    for j in range(5):
        s.bead(72+j*6,51-j*1.4,3,ECRU)
    for i in range(4):
        s.bead(65-i*2,58+i*6,4,ECRU)
    s.bead(58,85,6)
    s.bead(58,85,4,TEAL)


def star_robe(s,t=POLAR):
    p,l=s.p,s.l
    s.mat=SILK
    p(t[0],'24 108 67 90 114 104 149 108 181 130 205 163 184 224 30 222 -7 177',INK,2)
    p(t[2],'22 126 55 97 117 117 156 123 182 154 173 210 44 214 0 173')
    p(t[3],'72 119 103 135 137 121 160 138 129 156 121 167 104 152')
    p(RUST[2],'58 99 92 118 123 95 154 154 95 193 48 135',INK,2)
    p(RUST[4],'64 103 88 128 120 113 142 137 121 177 87 172')
    p(ECRU[4],'57 94 114 151 139 105 157 133 102 194 49 141',INK,2)
    p(ECRU[6],'59 96 107 151 131 115 144 120 122 139 109 166 96 170 46 123')
    p(t[2],'47 102 68 113 93 167 118 151 116 189 59 219 30 213 -6 153',INK,2)
    p(t[3],'26 127 52 114 68 133 45 145 71 163 59 184 15 170')
    p(t[4],'34 133 58 123 43 141 48 142 16 137')
    s.rim((BRASS[0],BRASS[4],BRASS[6]),'48 90 63 113 94 171 141 128',8)
    s.rim((BRASS[0],BRASS[3],BRASS[5]),'54 111 74 150 87 181',6)
    for i in range(3):
        with s.at(40,125+i*12,.98,-.12):
            s.mat=MAIL
            p(t[1],'-36 14 -30 -3 -15 -12 10 -17 24 -8 20 4 -7 4 -23 10',INK,2)
            p(t[3],'-31 9 -26 -2 -8 -12 7 -15 18 -8 -6 -5')
            l(t[5],'-18 -6 -14 -10 0 -11')
            s.mat=GILT
            s.rim((BRASS[0],BRASS[4],BRASS[6]),'-36 15 -18 7 2 3 14 6 23 2',6)
            s.bead(-11,0,4,BRASS)
            s.bead(3,-2,4,BRASS)
    s.bead(45,114,11,BRASS)
    s.bead(45,114,8,EBONY)
    s.bead(45,114,6,TEAL)
    s.mat=GILT
    s.rim((BRASS[1],BRASS[4],BRASS[6]),'18 105 26 122 38 124 33 118 41 112',6)
    s.rim((BRASS[1],BRASS[4],BRASS[6]),'28 98 36 113 45 107 40 104',5)


def fuxi_awakened():
    s=Scroll(415,['fff2a0','ffcd58','dc7727','803224','482638','191737'],(92,86),118)
    p,l=s.p,s.l
    s.mat=SKY
    cosmogram(s,95,89,1.2,RUST,BRASS)
    s.flecks([BRASS[5],ECRU[6]],110,(0,0,192,127),3,-5)
    for j in range(4):
        ponytail(s,61,49+j*17,POLAR,.31-j*.1,.92)
    star_robe(s)
    with s.at(-9,7,.957,-.051):
        face(s,FAIR,BRASS,POLAR,bold=True,grim=True)
        tresses(s,POLAR,knot=False,flowing=False)
        beard(s,POLAR,long=True)
        s.mat=FUR
        p(DRIFT[2],'61 58 Q 88 44 103 46 90 52 89 57 76 60 67 71 68 64')
        p(DRIFT[5],'73 58 86 50 99 46 90 50 89 54 84 53')
        l(DRIFT[6],'76 55 91 48')
        l(DRIFT[5],'88 104 102 118 97 112 106 115')
        l(DRIFT[5],'116 126 116 145 104 160')
        p(POLAR[3],'97 103 113 97 102 107 97 106')
        p(POLAR[4],'108 117 114 121 112 134 110 121')
        s.mat=RAY
        l(BRASS[6],'103 78 115 80',3)
        l(BRASS[6],'135 78 140 76',2)
        l(TEAL[4],'90 87 99 91 103 97 110 94')
        l(TEAL[5],'95 92 98 93 101 98')
        s.bead(78,96,7)
        s.bead(78,96,4,JADE)
        luminous_crown(s)
    s.mat=SILK
    p(EBONY[1],'130 101 153 107 165 119 182 130 195 147 195 235 72 227 82 163',INK,2)
    p(POLAR[2],'147 116 168 130 190 168 181 161 188 190 171 216 160 223 150 204')
    p(POLAR[3],'148 120 165 129 184 154 171 150 172 158')
    s.rim((BRASS[1],BRASS[4],BRASS[6]),'135 104 161 120 177 141 182 167 171 196 167 200 176 200 182 196 182 190',5)
    # The circular path is broken by the observer's hand.
    s.mat=GILT
    s.relief=True
    s.o(RIVER[0],123,161,52,edge=INK,w=3)
    s.o(RIVER[1],123,161,49,edge=BRASS[4],w=3)
    s.o(RIVER[2],123,161,44,edge=TEAL[5])
    s.o(EBONY[1],123,161,42,edge=BRASS[5])
    for j in range(24):
        a=j*math.pi/12
        s.l(BRASS[6],[polar(123,161,a,45),polar(123,161,a,48)])
        if j%3==0:
            s.bead(*polar(123,161,a,47),3,BRASS)
        if j%6==3:
            s.bead(*polar(123,161,a,47),2,TEAL)
    river(s,123,161,1.208)
    s.mat=SILK
    p(TEAL[1],'55 173 86 197 118 211 91 230 28 233 -9 223 3 180',INK,2)
    p(TEAL[3],'53 180 84 201 100 213 82 206 80 211 94 228 42 211 50 218 4 200')
    p(TEAL[4],'41 196 67 196 58 202 75 220 46 204 25 205')
    l(TEAL[5],'21 199 37 193 52 195')
    s.rim((BRASS[0],BRASS[4],BRASS[6]),'12 179 27 200 56 212 82 216 106 226',7)
    s.rim((BRASS[0],BRASS[3]),'12 189 20 204 43 218 63 221',4)
    s.bead(28,199,5)
    s.bead(28,199,3,TEAL)
    open_hand(s,48,169,1.031,-.094,1,FAIR)
    s.mat=GILT
    p(TEAL[1],'20 192 26 182 42 191 55 187 68 200 50 211 24 206',INK)
    p(TEAL[3],'25 196 30 189 46 194 51 191 61 199 43 195 50 204')
    s.rim((BRASS[0],BRASS[4],BRASS[6]),'21 183 33 190 45 192 52 189',7)
    s.bead(37,191,5)
    s.bead(37,191,3,TEAL)
    s.mat=RAY
    s.o(EBONY[0],49,142,14,edge=TEAL[1])
    s.o(None,49,142,11,edge=TEAL[5])
    s.o(None,49,142,7,edge=TEAL[3])
    l(GOLD[5],'29 144 39 137 43 151 49 142 59 144 69 134')
    for x,y in [(29,144),(39,137),(43,151),(49,142),(59,144),(69,134)]:
        s.bead(x,y,2,TEAL)
    for x,y in [(49,142),(115,31),(97,198),(159,130),(132,205)]:
        spark(s,x,y,ECRU[6],4)
    return s.finish(415)
