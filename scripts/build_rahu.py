"""Rahu in the mouth of the eclipse, holding the twelve-petalled black lotus."""
import math

from build_adversaries import turn
from build_celestials import open_hand
from build_faultlords import STAR, magma
from build_gongbi import (
    FACE, FUR, GEM, GILT, INK, IVORY, MAIL, RAY, SILK, SKY,
    Scroll, aureole, fist, spark, tuft,
)
from build_greatsage import clear_scroll
from build_primordial import stone

ONYX='080719 0d0e23 181631 29264d 423669 6b568f a98fcc'.split()
BLOOM='0b071e 17102d 301448 572468 913778 d75fbd ff95e0'.split()
ASH='130d23 2d1837 553251 81495f ac7187 e5a0b3 ffd4cf'.split()
BRIGHT='160d25 371335 6f3644 9a544e d28171 feb392 fff1c7'.split()
FANG='1d0d28 3a213f 5e4c6c 9087aa c6bfcd ffeff0 fffff7'.split()
EMBER='230920 550f30 9a173a e01d4a ff3a5d ff8898 fffbd9'.split()


def abyss_petal(s,x,y,k=1,a=0,t=ONYX,v=STAR):
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=MAIL
        p(t[1],'-1 5 -11 -5 Q -17 -19 -7 -28 -1 -42 Q 4 -33 11 -28 Q 19 -6 -1 5',INK,2)
        p(t[3],'-2 1 -10 -9 -10 -19 -4 -26 0 -38 4 -27 9 -25 10 -14 4 -8')
        p(t[4],'-9 -11 -6 -18 -7 -22 -2 -27 0 -36 0 -25 4 -21 -1 -19 -4 -11')
        p(t[2],'1 0 4 -18 2 -24 9 -19 8 -9')
        l(t[5],'-11 -13 -9 -22 -5 -26 0 -38')
        s.mat=RAY
        p(v[3],'-5 -2 -1 -19 0 -27 2 -17 1 -9')
        l(v[5],'-3 -3 0 -15')


def black_lotus(s,x,y,k=1,a=0):
    """An eclipse is trapped between two whorls of six petals each."""
    with s.at(x,y,k,a):
        for i in range(6):
            with s.at(0,-3,angle=(i-2.5)*.363):
                abyss_petal(s,0,-4,.962,0,ONYX,BLOOM)
                spark(s,0,-45,STAR[6],4)
        s.mat=RAY
        s.o(EMBER[4],0,-22,15,edge=INK)
        s.o(EMBER[6],0,-22,13)
        s.o(ONYX[1],3,-18,12)
        spark(s,-10,-21,EMBER[6],6)
        for i in [-2.5,2.5,-1.5,1.5,-.5,.5]:
            with s.at(i*8,5-abs(i)*2,angle=i*.49):
                abyss_petal(s,0,0,.67-abs(i)*.022,.11,ONYX,EMBER)
        s.bead(0,3,6,ONYX)
        s.bead(0,2,4,EMBER)


def godslayer(s,x,y,k=1,a=0,t=ONYX,h=EMBER):
    """Aligned with local X. Handle (16,24), point (94,24), both on the same shaft."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        s.rim((INK,t[3],BLOOM[4]),'4 24 68 24',9)
        l(FANG[4],'4 22 56 22')
        for i in range(8):
            l(t[1],[(9+i*5,26),(11+i*5,21)])
            l(h[4],[(10+i*5,26),(12+i*5,21)])
        for i in (-1,1):
            with s.at(0,24,angle=0):
                p(t[1],[(38,-2*i),(45,-8*i),(50,-17*i),(38,-21*i),(58,-19*i),
                        (66,-10*i),(74,-12*i),(66,-5*i),(55,0)],INK,2)
                p(t[4],[(46,-5*i),(51,-18*i),(45,-21*i),(58,-17*i),
                        (62,-10*i),(58,-12*i),(57,-7*i)])
                p(h[4],[(46,-20*i),(54,-17*i),(60,-8*i),(51,-13*i)])
                l(h[6],[(42,-20*i),(58,-17*i),(63,-10*i)])
                l(t[5],[(42,-4*i),(46,-9*i),(47,-14*i)])
                l(t[4],[(64,-6*i),(68,-9*i),(72,-10*i)])
        p(t[2],'50 24 59 15 74 17 94 24 72 32 60 31',INK,2)
        p(t[5],'56 24 60 18 75 18 94 24 74 22 65 24')
        p(t[4],'58 24 78 24 89 25 65 30')
        p(h[2],'59 24 71 20 77 22 94 24 73 26 67 28')
        l(h[5],'64 24 72 22 93 24')
        l(h[6],'70 23 94 24')
        s.bead(53,24,9,t)
        s.bead(53,24,6,h)
        s.bead(52,23,3,BLOOM)
        s.bead(5,24,4,t)
        s.bead(5,24,2,h)
        for x in [7,31,38]:
            s.rim((t[0],t[4]),[(x,19),(x,28)],5)
            l(FANG[5],[(x,19),(x,22)])
        s.mat=RAY
        spark(s,52,24,h[6],4)


def spear():
    s=clear_scroll()
    godslayer(s,0,0)
    return s.image.crop((0,0,96,48))


def jaw(s,x,y,k=1,a=0,f=ASH,t=ONYX):
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=FUR
        p(t[0],'-40 28 -55 -6 -36 -31 -23 -43 6 -53 18 -44 36 -41 48 -28 54 -12 47 31 37 43 24 50 -22 49',INK,2)
        for q in (-1,1):
            with s.at(0,0,sign=q):
                p(t[2],'15 -19 37 -29 48 -25 52 -4 62 6 45 0 57 14 51 14 Q 58 28 68 31 51 35 65 42 46 40 50 58 30 36')
                p(t[4],'39 -28 47 -14 43 -18 44 -4 58 4 42 -1 38 11 50 15 45 19 52 30 45 23 41 27 35 14')
                l(t[5],'44 -7 52 3 58 3')
                l(t[4],'38 21 47 34 59 36')
        s.mat=FACE
        p(f[1],'-36 2 -28 -29 -5 -39 27 -32 35 -17 33 9 27 27 8 41 -2 45 -18 33 -31 24',INK,2)
        p(f[3],'-29 1 -21 -20 7 -34 28 -24 31 -5 26 20 16 28 4 38 -13 30 -19 17')
        p(f[4],'-17 -19 -4 -24 13 -27 23 -24 16 -12 4 -15 0 -4 -5 -12')
        p(f[4],'0 -4 13 -6 12 3 21 8 14 12 6 20 14 23 7 34 -3 38 -11 29 -10 23 -4 20 -2 10')
        p(f[5],'1 3 6 11 5 13 2 12')
        p(f[2],'-2 0 -2 7 -7 12 0 15 -2 10')
        l(INK,'-7 12 -3 13 -1 15 4 13 8 12')
        for q in (-1,1):
            with s.at(0,0,1,0,q):
                s.mat=FACE
                p(f[1],'29 2 42 -6 60 -9 52 2 36 11 34 16 29 12',INK,2)
                p(f[4],'33 2 57 -7 40 3 35 10 30 11')
                p(f[2],'37 3 50 -1 35 8')
                s.mat=GILT
                s.bead(38,10,5,BRIGHT)
                s.bead(38,10,3,EMBER)
                for i in range(3):
                    s.bead(40+2*i,17+i*5,3,ONYX)
                s.bead(46,33,7,ONYX)
                s.bead(46,33,4,EMBER)
                s.mat=FACE
                p(f[2],'2 -5 19 -17 29 -20 29 -2 22 7 9 12 8 4')
                p(f[4],'8 5 25 -1 20 7 11 11')
                p(f[5],'11 8 25 1 22 6 16 6')
                p(t[0],'0 -4 12 -12 24 -13 35 -21 31 -12 20 -8 9 -6')
                p(t[3],'6 -7 15 -13 26 -14 16 -10')
                p(INK,'4 1 15 -5 33 -10 26 2 18 5 8 5')
                s.mat=RAY
                p(EMBER[3],'6 2 17 -3 28 -6 22 1 16 4 8 3')
                p(EMBER[6],'9 1 24 -4 19 1 14 2')
                l(EMBER[5],'12 4 18 4 23 2')
                l(f[1],'7 6 11 7 26 1')
                p(t[1],'28 2 25 9 22 14 10 13 16 11 22 7')
                p(EMBER[3],'25 3 22 9 17 10')
                p(t[0],'27 7 25 20 17 29 22 19 20 21 17 19 20 16')
                s.mat=FUR
                p(t[0],'30 -17 38 -22 32 -7 32 10 26 23 29 5 26 11')
                l(t[5],'30 -3 29 7')
        s.mat=FACE
        p(t[0],'-19 15 -9 19 7 19 17 16 12 23 0 28 -12 24')
        p(FANG[6],'-14 18 -6 20 8 20 13 18 8 23 -8 22')
        p(EMBER[3],'-6 24 4 23 8 25 0 27')
        for q in (-1,1):
            with s.at(0,0,sign=q):
                p(FANG[5],'8 20 13 18 10 27')
                l(INK,'8 22 10 26')
        s.mat=FUR
        p(t[1],'-25 25 -10 33 -1 29 9 32 19 29 28 22 19 39 13 41 12 50 8 47 0 61 -8 44 -13 51 -14 42 -24 36',INK,2)
        p(t[3],'-17 33 -5 35 1 31 6 35 20 30 12 39 6 37 0 51 -4 40 -10 43')
        l(t[4],'-8 37 -5 35 0 37 4 35 1 42')
        l(t[5],'10 35 19 30')


def eclipse_crown(s,x,y,k=1,a=0,t=ONYX,g=BRIGHT):
    """Broken ecliptic horns, a narrow wound of light and the crescent of the eclipse."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        for q in (-1,1):
            with s.at(0,0,1,0,q):
                s.mat=MAIL
                p(t[1],'12 -26 21 -41 35 -49 47 -47 56 -51 66 -66 72 -39 67 -24 56 -10 46 -7 44 -11 33 -13 36 -24 30 -29 28 -21',INK,2)
                p(t[3],'26 -29 33 -42 46 -42 60 -49 66 -60 67 -39 56 -29 62 -29 54 -17 43 -15 39 -21 44 -21 49 -28 35 -30')
                p(t[4],'28 -33 36 -43 40 -40 53 -41 62 -50 62 -42 56 -36 45 -36 45 -31 38 -34')
                l(t[5],'39 -44 53 -44 65 -56')
                l(EMBER[5],'66 -63 69 -45 64 -35 60 -24 55 -19')
                magma(s,'43 -17 51 -27 46 -27 55 -36 61 -37',4,EMBER)
                s.mat=GILT
                s.rim((INK,g[3],g[5]),'31 -49 42 -38 45 -22 39 -14',7)
                s.rim((INK,g[3],g[5]),'23 -41 36 -36 39 -21 32 -16',6)
                s.bead(39,-33,9,t)
                s.bead(39,-33,5,STAR)
                p(t[1],'0 -23 13 -38 23 -60 28 -49 21 -32 37 -37 28 -21 14 -16',INK,2)
                p(t[3],'7 -24 22 -54 23 -45 15 -29 31 -33 19 -22')
                l(t[5],'10 -25 22 -49 23 -44')
                s.rim((INK,g[3],g[5]),'0 -16 20 -21 33 -33',6)
        s.mat=GILT
        p(t[1],'-13 -25 -18 -47 -11 -43 -4 -58 0 -75 7 -54 18 -45 12 -28 0 -12',INK,2)
        p(t[4],'-10 -28 -14 -41 -7 -38 0 -65 6 -40 15 -44 9 -28 0 -21')
        p(t[2],'-7 -29 -5 -37 0 -47 6 -34 3 -28 0 -19')
        p(EMBER[3],'-5 -32 0 -47 6 -31 0 -21',INK)
        p(EMBER[5],'-3 -29 0 -42 1 -32 0 -25')
        l(IVORY[6],'-2 -32 0 -38')
        p(EMBER[2],'-2 -18 0 -12 3 -17 0 -6')
        spark(s,1,-34,IVORY[6],3)


def mantle(s,x,y,k=1,a=0,t=ONYX,g=BRIGHT):
    """Two crossed pauldrons of black lotus scales grow from the ribs."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=MAIL
        p(t[1],'-86 33 -63 -4 -20 -18 26 -18 64 -10 93 43 120 91 -130 92',INK,2)
        for i in range(4):
            s.rim((INK,t[3],t[4]),[(-48,14+i*13),(-15,21+i*13),(2,28+i*13),(45,11+i*13)],12)
        for q in (-1,1):
            with s.at(0,0,1,0,q):
                for i in range(3):
                    with s.at(55,38-16*i,1,.24):
                        p(t[1],'-22 -2 -7 -21 18 -14 32 -24 27 0 21 7 2 13 -14 10',INK,2)
                        p(t[3],'-20 -4 -8 -16 15 -11 30 -21 18 -4 22 0 5 -4 -11 -3')
                        p(t[5],'-4 -14 14 -10 23 -13 14 -8')
                        s.rim((t[0],g[3],g[5]),'-12 5 9 9 23 2',6)
                p(t[1],'15 -3 25 -21 46 -11 66 -33 65 -20 85 -39 80 -4 59 19 50 30 27 13',INK,2)
                p(t[3],'21 -5 26 -17 46 -7 63 -27 61 -14 80 -33 74 -5 56 6 50 21 29 11')
                p(t[4],'25 -8 44 -4 60 -21 53 -2 79 -27 68 -4 41 14')
                s.rim((INK,t[3],t[5]),'16 0 42 13 68 4 80 -14',7)
                s.rim((INK,EMBER[3]),'28 2 46 9 63 1 55 7 63 6',5)
                s.bead(44,5,12,t)
                s.bead(44,5,7,STAR)
                s.bead(44,5,4,EMBER)
                s.rim((t[0],g[3],g[5]),'30 14 24 24 41 46 24 66 0 71',6)
                s.rim((t[0],t[3],t[5]),'7 18 15 42 0 52',7)
        s.mat=GEM
        p(EMBER[1],'-12 45 0 30 11 46 0 67',INK,2)
        p(EMBER[4],'-9 44 0 35 8 45 1 63')
        p(EMBER[6],'-5 45 0 36 0 53')


def boss_luohou():
    s=Scroll(942,['f7eaff','ed9afe','9b30bb','580d72','270a35','110821'],(99,62),117)
    turn(s)
    p,l=s.p,s.l
    t=ONYX
    s.mat=SKY
    aureole(s,100,79,71,[BLOOM[2],STAR[3],STAR[5],FANG[6]],16)
    for i in range(15):
        a=i*math.tau/15
        with s.at(100,79,1,a):
            p(STAR[4],'-3 -62 -1 -70 0 -92 2 -69 5 -65')
            l(FANG[6],'0 -75 2 -65')
    s.o(STAR[5],100,79,62,edge=FANG[6],w=2)
    s.o(ONYX[0],106,89,60)
    s.flecks([FANG[5],EMBER[5],STAR[5]],180,(0,0,192,200),3,-4)
    for i in (-1,1):
        for j in range(3):
            with s.at(89+i*(63+j*7),66+j*20,sign=i):
                stone(s,0,0,.61+.16*j,.31*j,t,STAR)
        s.mat=SILK
        with s.at(93,83,sign=i):
            p(BLOOM[1],'20 -4 41 -35 59 -16 70 3 96 6 86 8 106 24 95 22 80 28 108 36 80 44 102 54 55 54 33 11',INK,2)
            p(BLOOM[3],'37 -24 Q 58 -15 63 6 79 5 94 18 81 14 71 18 90 31 64 23 86 41 55 33')
            l(BLOOM[4],'55 -11 67 8 84 10')
            l(BLOOM[5],'47 -17 55 0 76 20')
        s.mat=FUR
        for j in range(4):
            tuft(s,(90+i*35,70+j*12),(97+i*(72+j*10),46+j*33),11,-12,FANG,j%2-2)
    mantle(s,88,136,1.09,-.04)
    jaw(s,91,87,1.071,.046)
    eclipse_crown(s,91,87,1.071,.046)
    s.relief=True
    s.mat=MAIL
    p(t[2],'-7 226 22 175 62 196 92 217 141 173 177 184 193 200 201 230',INK,2)
    s.rim((INK,t[4],STAR[5]),'14 186 32 206 53 207 87 222 121 202 173 189',9)
    s.rim((INK,t[4],EMBER[4]),'18 200 31 215 55 218 73 227',6)
    p(t[3],'142 184 153 181 162 189 172 182 180 188 189 194 170 202 162 197 148 204')
    s.rim((INK,t[3],BRIGHT[5]),'156 182 151 209 171 204 192 206',8)
    s.rim((t[0],STAR[3]),'138 216 151 207 160 220 167 216 181 217',4)
    s.bead(155,203,8,t)
    s.bead(155,203,5,EMBER)
    with s.at(117,238,1.946,-1.33):
        godslayer(s,0,-24)
    fist(s,131,188,1.29,1.791,1,ASH)
    open_hand(s,59,190,.922,.18,-1,ASH)
    s.rim((INK,BRIGHT[3],BRIGHT[5]),'59 212 72 201 83 196 86 213',7)
    s.bead(76,204,9,t)
    s.bead(76,204,5,STAR)
    black_lotus(s,45,158,.952,-.046)
    for x,y in [(122,41),(77,83),(143,66),(159,119),(21,167),(67,135)]:
        spark(s,x,y,FANG[6],4)
    return s.finish(942)
