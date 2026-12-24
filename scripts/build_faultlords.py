"""The general of molten basalt and a stone spirit fallen through the void."""
import math

from build_adversaries import turn
from build_bullking import beast_cuirass
from build_dragonpair import HEAT
from build_gongbi import (
    FACE, FUR, GEM, GILT, INK, IVORY, MAIL, RAY, SKY,
    Scroll, aureole, fist, plume, polar, spark, vambrace,
)
from build_marshals_jie import BRONZE, lightning
from build_primordial import stone
from build_thunderbird import FLASH

OBSIDIAN='0b0b19 19101d 301629 522131 783434 ab4b36 d76c41'.split()
BLOOD='210c21 451023 731522 a71a1d dc3319 ff650e ffa425'.split()
CORE='200c20 4a171e 971516 e0370c ff7607 ffcb2b ffff9f'.split()
SHALE='0b0a1e 12142d 23233d 373756 4d4a70 756791 a294b9'.split()
SHADOW='120b27 1c1133 291846 3e2464 6335a1 9963c1 f8b9ff'.split()
STAR='140a29 35104b 661b89 a32ad2 e140eb f18ef9 fffaff'.split()


def magma(s,path,width=6,t=CORE):
    s.mat=RAY
    s.rim((t[1],t[3],t[5]),path,width)
    s.l(t[6],path)


def falchion(s,x,y,k=1,a=0,t=OBSIDIAN,g=BRONZE):
    """An outsize curved blade with a molten spine and three forged teeth."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        s.rim((INK,t[2],g[3]),'0 54 0 -49',14)
        for i in range(8):
            l(g[1],[(-6,-25+i*7),(6,-20+i*7)],3)
            l(g[4],[(-5,-24+i*7),(6,-20+i*7)])
        p(t[1],'-13 -37 -27 -53 -15 -52 -23 -72 -14 -67 -18 -90 -13 -87 -9 -123 4 -157 6 -139 19 -125 22 -91 15 -51 8 -32',INK,2)
        p(t[3],'-19 -48 -14 -53 -17 -64 -11 -59 -14 -83 -10 -81 -6 -116 4 -149 6 -132 16 -125 16 -90 9 -54 -5 -37')
        p(t[2],'-11 -67 -4 -115 3 -126 0 -98 6 -108 4 -82 -5 -68 3 -76 -5 -50')
        p(CORE[3],'6 -139 14 -126 20 -119 21 -97 17 -68 9 -36 5 -38 10 -77 6 -67 15 -107')
        p(CORE[5],'10 -128 18 -117 19 -100 12 -69 8 -51 8 -45 14 -66 20 -92 20 -119 6 -138')
        l(CORE[6],'5 -144 20 -123 22 -99 13 -57 8 -37')
        magma(s,'-7 -43 -10 -68 0 -61 -3 -85 5 -93 4 -109 -1 -120 2 -145')
        s.mat=RAY
        for u,v,k in [(-9,-68,.96),(-12,-91,.88),(-2,-114,1.1)]:
            plume(s,u,v,k,-.304,-1,HEAT)
        s.mat=GILT
        p(g[2],'-5 -21 -15 -34 -23 -33 -30 -52 -14 -43 -6 -47 7 -47 14 -42 27 -53 24 -38 10 -31 8 -22',INK,2)
        p(g[4],'-11 -32 -24 -41 -23 -44 -11 -39 -1 -44 14 -37 25 -49 21 -40 7 -33 -1 -28')
        s.bead(0,-33,12,g)
        s.bead(0,-33,8,CORE)
        s.bead(0,34,9,g)


def demon(s,x,y,k=1,a=0,t=OBSIDIAN):
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=FUR
        for xx,yy,k,a in [(-39,-2,1.47,-.51),(-26,-22,1.32,-.53),(-18,-33,1.18,-.1),(8,-26,1.27,.05),(22,-16,1.21,.32),(38,-4,1,.42)]:
            plume(s,xx,yy,k,a,1,HEAT)
        s.mat=MAIL
        p(t[1],'-38 -2 -28 -35 -13 -41 0 -57 17 -40 35 -26 39 -12 44 4 35 16 37 28 29 42 7 60 -13 43 -29 37 -36 22 -45 11',INK,2)
        p(t[2],'-33 -5 -19 -34 -5 -30 0 -47 14 -36 32 -27 36 -4 41 1 30 11 34 22 25 34 10 49 -8 38 -20 40 -17 35 -33 15')
        p(t[3],'-32 0 -18 -30 -3 -26 2 -42 18 -28 32 -24 28 -10 14 -21 -1 -22 -11 -16 -18 -6')
        p(t[4],'-26 -8 -22 -23 -11 -20 -18 -15 -2 -21 9 -27 10 -38 26 -23 10 -25 12 -19 -6 -14 -16 -14')
        # One full horn and one shattered stump distinguish him from the Bull King.
        p(t[1],'-17 -16 -34 -11 -53 -21 -65 -38 -70 -59 -62 -76 -60 -59 -51 -44 -44 -41 -30 -43 -21 -31',INK,2)
        p(t[3],'-25 -20 -35 -17 -57 -34 -64 -53 -64 -66 -60 -49 -53 -41 -33 -39 -31 -30')
        p(t[4],'-40 -23 -54 -31 -65 -58 -57 -44 -50 -38 -36 -36 -48 -36')
        p(t[1],'17 -29 34 -43 43 -39 51 -43 56 -37 51 -33 56 -32 51 -25 39 -13 26 -20',INK,2)
        p(t[3],'24 -28 32 -36 45 -37 44 -32 51 -31 47 -27 30 -23')
        magma(s,'-55 -35 -45 -36 -43 -24 -29 -29 -37 -14')
        magma(s,'-63 -66 -69 -54 -59 -45 -61 -40',5)
        magma(s,'27 -29 34 -37 47 -35 52 -42')
        magma(s,'-18 -35 -8 -33 -10 -39 1 -32 2 -24 12 -32 14 -27 9 -12')
        s.mat=FACE
        for xx,yy,k,q in [(-7,-4,1,1),(30,-6,.687,-1)]:
            with s.at(xx,yy,k,0,q):
                p(t[0],'-26 -10 -6 -15 16 -3 13 10 -5 13 -20 7',INK,2)
                p(t[3],'-27 -9 -35 -21 -6 -19 13 -7 17 -2 -4 -9 -19 -8')
                p(t[5],'-28 -18 -13 -17 1 -11 -14 -14 -19 -12')
                p(CORE[3],'-20 -5 -7 -3 15 2 8 9 -4 10 -12 4')
                p(CORE[5],'-15 -4 -5 -2 12 3 6 7 -6 6')
                p(CORE[6],'-10 -1 7 3 3 6 -4 4')
                l(CORE[4],'-16 9 -3 13 7 12')
        p(t[4],'13 -4 18 -1 23 11 17 13 15 11 8 15')
        p(t[2],'17 0 21 8 20 11 18 6 15 10')
        p(INK,'-23 12 -8 20 15 17 35 13 27 33 15 39 -1 35')
        p(CORE[2],'-12 18 7 25 17 19 31 17 24 31 2 33')
        p(CORE[5],'1 26 15 25 21 28 13 33 8 31')
        for i in range(5):
            with s.at(-7+i*8,20-i):
                p(IVORY[4],'-2 -1 5 -1 4 6 2 4',INK)
                l(IVORY[6],'0 1 3 1')
        for xx,yy,q in [(-7,31,1),(31,24,-1)]:
            with s.at(xx,yy,.9,0,q):
                p(BRONZE[4],'-7 0 -13 -22 -5 -11 7 -2 5 5',INK,2)
                p(IVORY[5],'-7 -3 -10 -16 4 0')
                l(IVORY[6],'-10 -13 -5 -6')
        magma(s,'-27 7 -36 11 -31 20 -38 22 -29 24 -19 36')
        magma(s,'-13 35 1 42 2 37 8 47 19 40 28 41 29 33')
        s.bead(-42,-4,9,BRONZE)
        s.bead(-42,-4,5,CORE)


def enemy_fire_demon():
    s=Scroll(940,['ffe6a1','f4792c','ac151b','530d22','160e21'],(75,68),131)
    turn(s)
    s.mat=SKY
    aureole(s,94,99,89,[BLOOD[1],BLOOD[3],CORE[4],CORE[5]],12)
    s.flecks([CORE[6],CORE[3],CORE[4]],192,(0,0,192,206),3,-4)
    with s.at(88,135,1.06,.14):
        beast_cuirass(s,OBSIDIAN,BRONZE,CORE)
    for x,y,k,a in [(23,132,2.031,-.48),(35,175,1.37,-.31),(133,156,1.45,.08),(70,178,1.23,.8)]:
        stone(s,x,y,k,a,OBSIDIAN,CORE)
    demon(s,78,89,1.015,-.08)
    magma(s,'7 120 24 132 22 148 35 143 50 168 39 162 59 182')
    magma(s,'71 183 68 161 82 165 87 157 102 169 97 174 110 179')
    s.relief=True
    magma(s,'8 181 25 190 19 188 28 200 32 215',4)
    magma(s,'158 190 177 194 181 207 188 215',4)
    vambrace(s,49,213,1.305,-.267,1,BRONZE,BLOOD)
    falchion(s,136,186,1.046,.168)
    fist(s,136,185,1.374,1.73,1,OBSIDIAN)
    magma(s,'125 170 133 176 127 184 137 183 135 197',4)
    for x,y in [(32,96),(144,142),(116,170),(122,30),(7,108),(159,60)]:
        spark(s,x,y,CORE[6],4)
    return s.finish(940)


def void_eye(s,x,y,k=1,a=0,t=STAR):
    """Several tilted orbits pass behind the rhomboid slit."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=GEM
        s.o(INK,0,0,29,27,edge=t[1],w=2)
        s.o(None,0,0,25,edge=t[3],w=3)
        s.o(None,0,1,20,edge=t[1],w=3)
        for i in range(12):
            with s.at(0,0,angle=i*math.pi/6):
                p(t[4],'-2 -19 0 -25 2 -21')
        s.mat=RAY
        p(t[2],'-33 1 Q -1 -28 35 0 Q 0 31 -33 1',INK,2)
        p(t[4],'-30 1 Q -3 -22 31 -1 Q 5 26 -30 1')
        p(t[6],'-25 0 Q -6 -17 27 0 Q 4 21 -25 0')
        s.o(t[4],1,0,14,14)
        s.o(t[2],0,0,11,13)
        p(INK,'-6 2 0 -19 6 -1 0 17')
        l(t[5],'-6 -4 -9 0 -5 8')
        s.o(t[6],-5,-5,3)
        s.dot(t[6],3,5)
        spark(s,-18,-7,t[6],3)
        spark(s,17,5,t[6],3)


def basalt_finger(s,x,y,k=1,a=0,q=1,t=SHALE,h=STAR):
    """The phalanges float apart above the glowing joints."""
    p,l=s.p,s.l
    with s.at(x,y,k,a,q):
        s.mat=MAIL
        p(t[1],'-14 12 -23 -4 -17 -19 -4 -23 16 -9 18 11 0 27',INK,2)
        p(t[3],'-17 -4 -12 -14 -1 -16 13 -4 11 4 -3 16 -14 6')
        p(t[4],'-14 -4 -1 -14 11 -3 -2 2 -6 10')
        l(h[5],'-15 -4 -5 3 10 -4')
        for i in range(4):
            with s.at(-15+i*10,-11-i*(3-i)*3,1-.038*i,-.451+i*.31):
                s.mat=RAY
                s.o(h[4],0,0,4)
                s.o(h[5],1,-19,5)
                s.mat=MAIL
                p(t[1],'-4 -3 -6 -9 -3 -17 4 -17 6 -5 0 -1',INK,2)
                p(t[3],'-4 -10 -2 -16 3 -13 0 -5')
                p(t[4],'1 -4 4 -8 3 -14 0 -12')
                p(t[2],'-5 -21 -3 -32 7 -40 4 -28 6 -25 0 -20',INK)
                p(t[4],'-3 -23 -2 -31 5 -38 2 -30 -1 -24')
                l(h[5],'-3 -21 3 -24 5 -30')
        s.mat=RAY
        s.o(h[4],16,-2,4)
        s.mat=MAIL
        p(t[2],'15 10 29 -19 31 -24 38 -27 35 -21 34 -11 24 8',INK,2)
        p(t[4],'25 0 34 -23 31 -11')
        l(h[6],'22 -3 26 -15 38 -27')
        void_eye(s,0,0,.51,.11,FLASH)


def enemy_chaos_fiend():
    s=Scroll(941,['f7badb','914792','41236e','1d103a','0e0b25'],(103,77),135)
    turn(s)
    p,l=s.p,s.l
    t=SHALE
    s.mat=SKY
    aureole(s,98,90,77,[SHADOW[1],STAR[2],STAR[4],FLASH[6]],18)
    s.flecks([IVORY[6],STAR[5],FLASH[5]],202,(0,0,192,185),-2,-3)
    for i in range(12):
        a=i*math.pi/6
        stone(s,*polar(94,92,a,86),.53+.45*(i%3),a,t,STAR)
    for a in (.438,-.602):
        with s.at(96,88,1,a):
            s.o(None,0,0,110,26,edge=STAR[4],w=3)
            s.o(None,0,0,107,29,edge=FLASH[6])
    s.mat=MAIL
    p(t[0],'5 203 8 139 51 119 126 112 172 135 195 218 182 231 20 231',INK,2)
    p(t[2],'6 166 38 138 78 152 103 121 158 140 173 167 150 196 169 209 148 222 117 218 93 229 62 193')
    for x,y,k,a in [(22,142,1.99,.7),(60,135,1.76,-.38),(79,166,1.77,.69),(101,189,2.001,-.48),(131,170,1.886,.23),(151,149,2,.17),(182,199,1.8,.4)]:
        stone(s,x,y,k,a,t,FLASH)
    s.mat=RAY
    s.o(SHADOW[1],95,85,52)
    s.o(None,95,85,47,edge=STAR[2],w=4)
    s.o(None,95,85,38,edge=STAR[3])
    for q in [-1,1]:
        with s.at(91,87,1,.047,q):
            s.mat=MAIL
            p(t[1],'3 -56 25 -70 15 -52 29 -59 47 -46 61 -52 58 -29 48 -20 56 -4 49 13 31 9 37 1 21 -10 11 -25 4 -15',INK,2)
            p(t[3],'6 -53 18 -63 10 -46 26 -51 44 -40 57 -47 54 -31 41 -22 48 -5 41 7 36 5 42 -2 22 -16 25 -27 16 -32 9 -27')
            p(t[4],'16 -45 29 -51 48 -43 32 -39 40 -35 26 -34 25 -29 18 -38')
            p(t[2],'28 -25 36 -31 51 -35 42 -22 49 -10 39 -16 39 -9')
            l(t[5],'7 -53 19 -61 14 -49 30 -54 45 -42')
            l(t[5],'22 -43 32 -45 39 -42')
            l(t[3],'24 -48 31 -46 28 -36 35 -39')
            s.rim((SHADOW[0],STAR[3]),'40 -32 46 -34 48 -27 43 -24 36 -30',4)
            s.bead(44,-30,4,STAR)
            magma(s,'8 -23 13 -37 24 -26 33 -28 42 -17 53 -18',5,STAR)
            s.mat=MAIL
            p(t[1],'4 46 19 31 29 16 40 7 53 12 62 0 59 23 47 41 38 38 39 49 17 61 2 57',INK,2)
            p(t[3],'7 45 26 24 32 15 42 14 47 21 39 26 47 25 33 38 19 38 12 51')
            p(t[4],'19 35 36 12 42 14 31 23 29 20')
            l(t[5],'22 29 33 14 42 11')
            l(t[5],'34 32 47 24 42 21')
            magma(s,'14 58 18 46 39 36 48 19 55 17',5,FLASH)
            s.mat=MAIL
            stone(s,56,-15,.94,.16,t,STAR)
            stone(s,63,10,.66,.01,t,FLASH)
    s.mat=MAIL
    p(t[1],'81 45 95 17 102 41 99 55 91 61 85 54',INK,2)
    p(STAR[3],'83 45 94 22 94 57')
    p(STAR[6],'90 41 94 31 92 46')
    void_eye(s,96,87,1.382,-.13)
    magma(s,'91 118 74 129 81 136 62 143 46 137',5,STAR)
    magma(s,'102 118 111 130 96 155 106 148 107 164 93 183',6,FLASH)
    s.mat=RAY
    lightning(s,128,157,1.004,-.149,FLASH)
    s.relief=True
    basalt_finger(s,40,187,1.042,-.121,1,t,STAR)
    basalt_finger(s,154,183,1.102,.165,-1,t,STAR)
    for i in range(5):
        s.mat=MAIL
        stone(s,24+37*i,218-(i%2)*11,.98+.32*(i%3),.67*i,t,STAR)
    for x,y in [(94,22),(161,78),(43,79),(27,122),(115,193),(60,151)]:
        spark(s,x,y,IVORY[6],4)
    return s.finish(941)
