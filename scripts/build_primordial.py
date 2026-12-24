"""Pangu. Crevices of warm light separate the celestial body from the void."""
import math

from build_gongbi import (
    FACE, FUR, GILT, GOLD, INK, IVORY, MAIL, MINT, RAY, SILK, SKY,
    Scroll, aureole, face, fist, plume, polar, ponytail, spark,
    tresses, tuft, vambrace,
)
from build_greatsage import clear_scroll
from build_marshals_jie import BRONZE, beard
from build_sunbow import ASH, CINDER, LEATHER

TRACE='1e1429 24344b 164d61 267183 4ea2aa 79e5d7 d2fff0'.split()
BASALT='110f21 231934 362739 503743 865250 c9855b ffb989'.split()
STRATA='180e25 322134 413853 625777 8384a2 b5bde1 fff0d6'.split()
MICA='19182d 3a3047 655568 928495 bcb0ad f3e0be fffce3'.split()
LIGHT='481626 922719 de4f14 f58c18 ffc634 ffe775 fffbd1'.split()
EMBER='221124 5f2428 8f382c bd5c3a ee9150 ffbf72 ffe1a7'.split()


def heaven_axe(s,x,y,k=1,a=0,t=TRACE,g=GOLD,hot=False):
    """The same edge geometry as the weapon that lands on the field."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=MAIL
        s.rim((INK,LEATHER[1],LEATHER[3]),'-165 156 5 -4',16)
        l(LEATHER[5],'-169 156 -8 2',2)
        with s.at(0,0,1,-.77):
            for i in range(14):
                with s.at(-20-i*14,0):
                    p(t[1],'-6 -8 3 -9 8 7 0 9',INK,2)
                    l(t[3],'-4 -6 1 -6 4 4',3)
                    l(t[5],'-3 -6 0 -6 1 0',2)
                    if i%3==0:
                        s.bead(0,0,4,g)
                        s.bead(0,0,2,CINDER if hot else MINT)
            for u in (-18,-31,-153,-211):
                with s.at(u,0):
                    s.rim((g[0],g[3],g[6]),'0 -10 0 10',7)
        p(t[1],'-12 -19 -22 -49 4 -37 16 -41 17 -50 44 -30 51 -8 54 20 39 41 18 36 8 29 -8 36 -10 13 -7 2',INK,2)
        p(t[2],'-11 -20 -17 -44 2 -34 15 -38 41 -28 48 -9 47 20 32 37 14 32 -4 28 -6 17')
        p(t[3],'-13 -23 -17 -44 5 -30 19 -35 31 -30 48 -7 28 2 38 -11 18 -5 -1 -2 -8 17')
        p(t[4],'-12 -23 -18 -42 -4 -35 21 -28 7 -26 -10 -31 4 -19')
        p(t[5],'-17 -44 -5 -38 7 -35 17 -39 12 -35 27 -31 18 -31 2 -32')
        p(t[4],'24 5 43 -8 31 3 28 18 25 9 12 15')
        p(t[3],'3 15 10 18 17 27 29 34 15 29 10 24 -2 30')
        l(t[6],'-17 -45 -4 -37 14 -35')
        s.mat=GILT
        p(g[2],'1 -53 Q 42 -49 56 -13 Q 69 34 0 58 20 34 Q 42 12 34 -18 26 -32',INK,2)
        p(g[4],'7 -50 Q 51 -42 55 -9 Q 62 28 6 54 29 30 Q 45 6 38 -17 30 -32')
        p(g[5],'13 -47 Q 42 -35 47 -14 42 -23 27 -34')
        p(g[6],'8 -51 Q 34 -47 47 -29 33 -40 35 -37')
        p(g[6],'44 16 52 -5 52 6 43 25 16 48 32 31')
        l(g[6],'0 58 Q 33 44 45 26 Q 66 0 48 -27',2)
        l(g[3],'19 37 Q 42 7 33 -18',3)
        for j in range(8):
            b=-.88+j*.248
            s.o(g[2],-4+46*math.cos(b),-2+46*math.sin(b),1)
        # Fissures and inlaid blade root are brighter than the haft.
        s.mat=RAY if hot else GILT
        for cut in ['0 -8 9 -15 21 -14 30 -27 36 -22','13 -15 6 -28 7 -35',
                    '11 4 18 9 20 6 28 7 32 14 39 9','16 10 20 25 28 28',
                    '-1 13 0 23 12 22 11 30','27 -18 21 -9 31 -8 39 -3']:
            s.rim((CINDER[3] if hot else t[2],LIGHT[4],LIGHT[6]),cut,5 if hot else 3)
        s.mat=GILT
        p(g[2],'-26 -26 -9 -19 1 -5 -17 0',INK,2)
        p(g[5],'-25 -25 -12 -17 -12 -14 -5 -10 -17 -8')
        l(g[6],'-24 -25 -12 -14')
        s.bead(0,0,16,g)
        s.bead(0,0,12,t)
        s.bead(0,0,9,CINDER if hot else MINT)
        s.mat=RAY
        spark(s,-2,-3,g[6],5)


def stone(s,x,y,k=1,a=0,t=BASALT,g=LIGHT):
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        p(t[1],'-12 -6 -3 -13 11 -7 6 8 0 13 -10 10',INK)
        p(t[3],'-10 -6 -3 -10 9 -6 3 1 -2 2 -7 1')
        p(t[4],'-9 -6 -3 -11 6 -7 -4 -5')
        p(t[2],'-7 0 1 3 -1 10 -9 9')
        l(g[5],'-11 -6 -3 -12 5 -10')
        l(g[3],'10 -6 5 0 7 1 4 7')
        l(g[3],'-4 -6 -2 -1 -8 -2')


def ridge(s,x,y,k,a,t=ASH):
    """An irregular crest crackling away from the brow."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=FUR
        p(t[1],'-23 7 -25 -6 -35 -10 -24 -15 -24 -28 -38 -43 -16 -33 -23 -42 -11 -38 -21 -60 -6 -53 4 -43 3 -52 23 -34 18 -29 31 -35 27 -23 37 -23 33 -9 37 -5 21 10',INK,2)
        p(t[3],'-18 3 -30 -10 -19 -12 -23 -24 -31 -38 -17 -29 -9 -13 -12 -31 -5 -22 -14 -48 -3 -40 -7 -51 12 -33 1 -45 15 -31 7 -24 -7 -22 0 -12')
        p(t[2],'15 -10 26 -32 25 -22 34 -22 26 -11 32 -13 26 -7 32 -4 10 3')
        p(t[4],'-16 -53 -2 -46 11 -33 2 -37')
        l(t[5],'-21 -60 -8 -53 -3 -50')
        l(t[4],'-24 -27 -16 -21 -11 -8')
        l(t[3],'15 -17 25 -28')
        l(t[4],'18 -6 23 -15 30 -20')


def titan(s,x,y,k=1,a=0,f=EMBER,accent=GOLD,belt=True):
    """Foreshortened deltoids and the planes of a stone torso."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=FACE
        lower='51 109 -43 114' if belt else '51 89 23 102 0 106 -27 104 -43 95'
        facets='47 110 -41 110' if belt else '7 102 -31 98 -44 89'
        p(f[1],f'-47 17 -16 -9 12 -11 37 14 57 18 78 27 87 41 75 75 {lower} -76 74 -77 34',INK,2)
        p(f[2],f'-44 16 -18 -6 11 -7 33 14 68 27 79 45 58 83 43 91 {facets} -70 62 -72 36')
        for q in (-1,1):
            with s.at(0,0,sign=q):
                p(f[3],'3 48 Q 34 20 57 23 70 34 73 49 54 68 31 69 13 65 6 57')
                p(f[4],'3 50 Q 35 17 58 26 36 34 42 35 21 40 41 38 14 49 29 53 13 52 17 59 6 57')
                p(f[5],'11 43 28 31 48 27 34 31 40 30 31 34 23 35')
                p(f[1],'1 60 21 64 45 64 58 60 51 68 39 69 34 74 10 67 5 65')
                l(f[4],'8 61 21 63 41 61')
                p(f[3],'9 69 28 75 31 83 21 88 4 84 3 75')
                p(f[4],'5 77 10 71 27 78 16 77 6 83')
                p(f[3],'7 88 19 91 27 95 26 103 4 103')
                l(f[1],'0 83 3 106')
                p(f[1],'32 76 50 69 33 82 55 74 49 81 35 87 49 84 38 94 31 91')
                # Near deltoid overlaps the breast and extends into the upper arm.
                p(f[1],'40 29 52 18 68 19 81 27 90 44 93 60 89 74 74 88 62 97 51 92 47 83 51 69 62 54 49 52',INK,2)
                p(f[3],'47 26 53 20 68 21 83 34 88 47 84 58 89 64 79 81 61 90 49 80 58 71 66 55 50 48')
                p(f[4],'51 24 69 23 81 36 79 46 71 51 76 46 54 49 45 34')
                p(f[5],'52 24 66 23 78 34 70 32 73 37 63 32 55 37 59 31 51 34')
                p(f[4],'69 58 83 51 75 64 79 60 65 79 54 81 57 75 68 63')
                p(f[5],'69 58 80 54 73 58 73 62 68 66')
                l(f[1],'55 52 68 52 81 47')
                l(f[6],'51 23 66 22 75 28')
                l(f[2],'81 39 76 46 69 47')
                l(f[5],'66 71 63 76 59 77')
                l(f[1],'54 68 49 70 47 78')
                s.mat=GILT
                s.rim((accent[0],accent[3],accent[5]),'87 48 91 53 75 53 60 48 49 41',8)
                s.bead(74,51,8,accent)
                s.bead(74,51,5,TRACE)
                s.mat=FACE
        if not belt:
            return
        s.mat=SILK
        p(LEATHER[1],'-55 88 -3 99 50 86 51 103 74 124 37 142 -23 151 -64 129',INK,2)
        p(LEATHER[3],'-50 94 1 104 44 93 47 103 36 123 19 118 -9 126 -31 119 -47 124')
        for j in range(-4,5):
            with s.at(j*11,103-abs(j)*3):
                p(LEATHER[4],'-6 -5 3 -3 5 3 -4 12 -1 2',LEATHER[0])
        s.mat=GILT
        s.rim((accent[0],accent[3],accent[5]),'-49 84 2 99 51 86',8)
        s.bead(0,101,14,accent)
        s.bead(0,101,10,TRACE)


def ancestral_face(s):
    """Craggy brow, horizontal sun scar and a long unruly beard."""
    p,l=s.p,s.l
    t=STRATA
    face(s,EMBER,MINT,t,bold=True,grim=True,wrinkles=True)
    tresses(s,t,knot=False,flowing=True)
    beard(s,t,long=True)
    s.mat=FUR
    for x,y,u,v,r,b in [(91,107,101,146,9,12),(102,113,116,158,8,9),(122,111,149,151,12,9),(140,107,155,138,7,4)]:
        tuft(s,(x,y),(u,v),r,b,t,-2)
    p(t[0],'84 61 91 60 120 72 127 67 120 77 105 72 95 66')
    p(t[3],'89 62 97 62 111 70')
    p(t[0],'129 74 138 60 149 58 141 66 142 65')
    p(t[4],'139 60 148 58 140 63')
    p(t[2],'84 84 82 69 76 81 77 98 95 126 86 106 103 122 94 105')
    l(t[4],'82 97 92 113 88 108')
    s.mat=FACE
    p(EMBER[3],'101 90 111 92 112 96 104 93 104 95 96 91')
    l(EMBER[5],'102 89 115 93')
    l(EMBER[2],'101 58 114 62 127 62')
    l(EMBER[3],'107 56 117 60 124 58')
    l(EMBER[6],'107 87 117 87')
    l(EMBER[2],'117 76 123 77 119 84')
    l(TRACE[5],'105 81 110 81',2)
    l(TRACE[5],'133 80 136 79')
    s.mat=GILT
    s.o(None,76,98,6,8,INK,5)
    s.o(None,76,98,6,8,GOLD[4],3)
    s.bead(78,106,5,TRACE)
    # Gold staple over the original crack in the rock.
    s.rim((BRONZE[0],BRONZE[3],BRONZE[5]),'111 44 120 52 126 50 131 62',5)
    l(GOLD[6],'121 54 127 52 130 59')


def pangu():
    s=Scroll(1312,['fffba7','ffba58','af642f','472134','231428','0b0c1a'],(86,52),124)
    p,l=s.p,s.l
    s.mat=SKY
    # Chaos separates around the outline of the egg and blade.
    s.o(GOLD[5],93,93,74,92,IVORY[6],2)
    s.o(GOLD[4],93,93,72,89)
    s.o(GOLD[3],93,93,70,86)
    p(LEATHER[3],'12 99 17 47 38 32 53 29 44 18 90 4 68 -4 85 -6 28 -5')
    l(GOLD[5],'23 60 52 24 48 17 67 15 77 -5',2)
    l(GOLD[4],'114 -4 135 20 145 19 157 43 158 20 169 38')
    l(GOLD[6],'137 12 151 17 159 30 174 29 193 48')
    for xx,yy,k,a in [(164,24,.86,.65),(14,33,.9,-.67),(129,24,.4,.51),(29,56,.61,.56),(185,62,1.2,.48),(38,13,.45,.28)]:
        stone(s,xx,yy,k,a)
    s.flecks([LIGHT[5],LIGHT[6]],107,(0,0,192,147),2,-3)
    with s.at(-15,-2,.945,.033):
        for j in range(4):
            ponytail(s,73,49+j*9,STRATA,.43-j*.22,1.14)
        ridge(s,99,52,.78,-.19,STRATA)
    titan(s,92,94,1.05,-.067)
    s.mat=GILT
    s.rim((LEATHER[0],LEATHER[2],LEATHER[4]),'33 103 31 115 50 142 84 173 139 185',14)
    for i in range(6):
        s.bead(36+i*12,122+i*10,5,BRONZE)
    with s.at(-18,1,.95,.012):
        ancestral_face(s)
    s.relief=True
    heaven_axe(s,147,112,.963,.09)
    # Two hands clench the stone shaft, one above the other.
    vambrace(s,15,191,1.12,-.25,1,BRONZE,TRACE)
    vambrace(s,154,184,1.11,-2.31,1,BRONZE,TRACE)
    fist(s,72,173,1.23,-.66,1,EMBER)
    fist(s,111,141,1.05,-.66,-1,EMBER)
    s.mat=GILT
    for x,y in [(71,193),(78,195),(116,195),(125,193)]:
        s.bead(x,y,3)
    l(BRONZE[5],'70 202 82 214 92 218 105 218 119 207 119 203')
    l(LEATHER[1],'110 211 119 203 132 198 124 200 114 211')
    l(LEATHER[5],'132 205 141 198 139 210 130 217')
    s.mat=RAY
    for x,y in [(65,102),(92,145),(153,105),(172,67),(180,140),(44,194)]:
        spark(s,x,y,IVORY[6],4)
    return s.finish(1312)


def fault(s,cut,w=5):
    s.mat=RAY
    s.rim((CINDER[1],CINDER[4],LIGHT[6]),cut,w)


def giant_visage(s,t=MICA,f=BASALT,g=LIGHT):
    """Rocks of the first mountain, set in the planes of a giant's face."""
    p,l=s.p,s.l
    s.mat=FACE
    p(f[0],'-41 13 -38 -18 -24 -33 2 -38 27 -32 39 -17 41 9 29 31 13 43 -14 43 -34 30',INK,2)
    p(f[2],'-38 6 -36 -20 -21 -31 5 -36 28 -28 39 -8 36 10 25 28 16 39 -11 39 -29 27')
    p(f[3],'-31 -9 -25 -27 4 -36 23 -29 28 -15 20 2 -11 3')
    p(f[4],'-21 -18 -14 -29 0 -32 17 -25 21 -19 4 -21 -6 -15')
    for q in (-1,1):
        with s.at(0,0,sign=q):
            p(f[1],'7 4 19 -7 33 -5 31 8 34 16 14 33')
            p(f[3],'8 9 31 4 30 14 17 21 14 24')
            p(f[4],'8 7 25 4 29 5 26 11 15 14')
            p(f[5],'12 8 23 5 29 5 23 8 23 7')
            p(f[0],'3 3 12 -7 29 -7 37 -13 31 -3 22 5 10 6')
            p(g[2],'6 1 15 -4 31 -6 21 4 12 4')
            s.mat=RAY
            p(g[4],'5 2 15 -2 30 -5 20 3 11 4')
            p('ffffd0','8 2 21 -2 24 -1 18 3 13 3')
            l(g[6],'15 0 30 -4')
            s.mat=FUR
            p(t[1],'6 -1 0 -7 8 -7 24 -18 29 -17 31 -21 45 -29 41 -17 49 -21 42 -12 36 -9 40 -9 20 -5',INK,2)
            p(t[4],'5 -5 17 -9 26 -17 25 -14 40 -22 36 -15 44 -18 34 -11 14 -7')
            p(t[6],'9 -5 17 -11 24 -14 21 -11 31 -14 28 -12')
            l(t[5],'28 -9 38 -12 42 -16')
            s.mat=FACE
            p(f[2],'32 3 39 -6 43 -8 47 -1 44 14 39 18 33 16',INK,2)
            p(f[3],'37 3 44 -5 44 7 38 13')
            l(f[5],'38 2 43 -4 45 -1')
            fault(s,'30 5 25 11 19 10 21 17 17 20 18 27',4)
            l(g[3],'18 11 15 13 12 9')
            s.mat=GILT
            s.o(None,40,17,5,7,g[0],5)
            s.o(None,40,17,5,7,g[4],3)
            s.bead(40,24,5,TRACE)
            s.mat=FUR
            tuft(s,(32,18),(53,44),10,9,t,-2)
            tuft(s,(27,27),(37,54),9,4,t,-1)
            tuft(s,(24,32),(28,61),10,-5,t,-1)
            tuft(s,(13,34),(17,65),13,4,t)
            p(t[2],'24 19 31 4 30 25 39 33 30 30 32 37 22 33',INK)
            p(t[4],'25 21 30 9 27 21 32 27 26 24')
    s.mat=FUR
    tuft(s,(0,36),(-6,77),15,-8,t,0)
    p(t[2],'-21 30 0 28 20 30 24 39 16 36 19 47 10 42 8 54 0 48 -10 56 -8 42 -19 46')
    p(t[5],'-13 33 2 31 18 34 8 40 11 37 3 39 1 48 -5 40 -10 41')
    s.mat=FACE
    p(f[1],'-7 -2 0 -5 8 -1 6 3 11 14 5 18 -7 18 -13 14 -6 9')
    p(f[3],'-2 0 1 -6 5 -4 4 4 8 12 1 16 -7 13')
    p(f[5],'2 -2 4 8 7 11 1 11')
    l(f[5],'-5 12 1 14 5 12')
    p(INK,'-20 24 -6 18 8 18 19 25 13 33 -1 36 -14 32')
    p(f[5],'-11 25 7 23 13 26 5 30 -8 29')
    p(g[6],'-10 24 8 23 12 25 2 27 -6 27')
    l(f[2],'-4 26 5 26')
    l(f[3],'-5 31 0 30 5 31')
    l(f[4],'-3 31 3 31')
    for q in (-1,1):
        with s.at(0,0,sign=q):
            s.mat=FUR
            p(t[1],'0 18 10 13 21 17 28 23 42 28 49 24 44 33 34 37 23 32 16 27 6 24 0 24',INK,2)
            p(t[4],'1 19 10 15 18 18 29 26 40 30 45 28 39 33 32 32 17 24 10 21 4 22')
            p(t[6],'5 19 11 16 20 21 25 26 14 20')
            l(t[5],'16 24 28 31 36 33')
            p(t[3],'3 34 7 39 4 42 14 35 22 40 18 43 12 40 14 43 2 53 5 44')
            p(t[5],'7 47 12 42 14 45 21 43 14 55 17 47')
            l(t[2],'20 44 23 48 22 52')
            l(t[6],'20 44 17 55')
            l(t[6],'6 57 4 62 -1 65')
            l(t[5],'36 6 40 0 44 -2')
            l(f[4],'32 5 36 0 39 5 38 14')
            fault(s,'6 -8 8 -17 18 -18 21 -29 29 -28 34 -36',4)
    s.mat=GILT
    p(BRONZE[2],'-14 -18 -8 -25 0 -42 9 -26 16 -18 5 -15 0 -4 -5 -15',INK,2)
    p(GOLD[5],'-11 -19 -5 -24 0 -36 6 -25 12 -20 2 -15 0 -9 -2 -15')
    s.bead(0,-22,9,LIGHT)
    s.bead(0,-22,6,TRACE)
    spark(s,0,-22,MINT[6],4)


def giant_mane(s,t=MICA):
    s.mat=FUR
    p=s.p
    for q in (-1,1):
        with s.at(0,0,sign=q):
            for i in range(8):
                a=-.96+i*.235
                d=65 if i<4 else 72
                tuft(s,polar(0,0,a,27),polar(0,-9 if i<5 else 0,a,d),13,-18+5*i,t,-1 if i%3 else -2)
            p(t[2],'4 -34 11 -46 22 -53 20 -42 30 -47 39 -38 51 -40 39 -21 33 -28 35 -18 26 -27 14 -28')
            p(t[4],'8 -27 14 -45 24 -53 22 -41 41 -50 35 -36 42 -35 31 -31 27 -40 19 -32 16 -39')
            p(t[6],'20 -50 24 -52 17 -36 31 -45 21 -35 12 -32')
            l=s.l
            l(t[5],'25 -33 38 -42 36 -36 49 -39')
    tuft(s,(3,-30),(-16,-61),11,-3,t)
    tuft(s,(-11,-32),(12,-65),11,5,t)
    tuft(s,(1,-25),(6,-67),10,-9,t)


def earth_splitting(s,x,y,k=1,a=0,belt=True):
    with s.at(x,y,k,a):
        titan(s,0,36,1.02,0,BASALT,BRONZE,belt=belt)
        for q in (-1,1):
            with s.at(0,36,sign=q):
                fault(s,'4 52 26 55 31 65 41 64 43 72 56 69 66 58',6)
                fault(s,'30 65 34 82 25 78',4)
                fault(s,'49 37 62 33 65 24 73 28 79 17',4)
                fault(s,'60 33 71 37 69 46',3)
                fault(s,'45 75 40 79 48 86 43 92 38 104',4)
        giant_mane(s)
        giant_visage(s)


def new_dawn(s):
    p,l=s.p,s.l
    s.mat=SKY
    s.o(LIGHT[4],94,88,83,74)
    aureole(s,95,83,77,[LIGHT[3],LIGHT[4],LIGHT[5],LIGHT[6]],13)
    for j in range(14):
        a=j*math.tau/14-.12
        with s.at(96,82,1,a):
            p(LIGHT[5],'-16 -40 0 -105 14 -40')
            l(LIGHT[6],'0 -65 0 -98')
            s.mat=SKY
            stone(s,-8,-90,1,.52)
    s.flecks([LIGHT[5],MINT[6]],126,(0,0,192,160),-2,2)


def pangu_awakened():
    s=Scroll(1319,['fff7ba','fea434','c43f1d','56203b','21162f','0c0d1d'],(93,83),147)
    new_dawn(s)
    earth_splitting(s,85,78,1.04,-.042)
    s.relief=True
    heaven_axe(s,145,151,1.15,.35,BASALT,LIGHT,True)
    vambrace(s,12,219,1.19,-.33,1,BRONZE,TRACE)
    fist(s,69,184,1.43,-.42,1,BASALT)
    fault(s,'59 176 65 180 66 187 73 185',4)
    fault(s,'85 207 95 211 102 202 106 202 110 198',4)
    s.mat=RAY
    for x,y in [(29,157),(79,51),(89,176),(150,145),(177,116),(38,205)]:
        spark(s,x,y,LIGHT[6],5)
    return s.finish(1319)


def pangu_grip_awakened():
    """The wrist stays in the body pass. Fingers cross an independently rotated haft."""
    s=clear_scroll()
    fist(s,137,98,1.18,-.93,1,BASALT)
    fault(s,'127 95 131 99 138 96 137 101',4)
    return s.image


def pangu_avatar_awakened():
    s=clear_scroll()
    p,l=s.p,s.l
    for q in (-1,1):
        with s.at(93,73,1,0,q):
            s.mat=RAY
            p(CINDER[1],'28 18 64 -50 53 -22 79 -30 48 16 52 21 94 -4 77 40 60 44')
            p(CINDER[4],'37 17 57 -39 51 -20 70 -25 47 11 57 -12 46 -4 42 23')
            p(LIGHT[6],'47 -6 50 -21 55 -28 51 -16 62 -18')
            p(CINDER[4],'60 27 88 4 76 24 80 14')
            p(LIGHT[5],'65 25 81 12 75 21')
            stone(s,74,-36,.53,-.31)
            stone(s,85,-14,.44,.21)
            stone(s,55,-56,.47,.61)
            stone(s,33,-61,.31,-.15)
    earth_splitting(s,89,71,.861,.018,belt=False)
    # The near hand gathers strength over the heart. The rear arm is bent
    # at the elbow, leaving the hand free to turn a heavy weapon.
    s.mat=FACE
    p(BASALT[1],'135 102 157 95 166 112 179 126 176 147 158 160 146 139 131 122',INK,2)
    p(BASALT[3],'137 105 156 99 159 113 170 126 166 148 157 151 130 118')
    p(BASALT[4],'148 104 156 103 153 114 162 129 147 115')
    p(BASALT[2],'15 116 21 107 41 108 52 129 67 145 56 162 35 163 20 154',INK,2)
    p(BASALT[4],'20 129 27 121 40 120 44 138 24 145')
    fault(s,'21 122 24 127 30 125 30 133 44 131',4)
    vambrace(s,30,153,.94,-.201,1,BRONZE,TRACE)
    vambrace(s,161,145,.93,-2.07,1,BRONZE,TRACE)
    fist(s,82,143,1.11,-.21,-1,BASALT)
    fault(s,'72 137 78 139 82 136 88 139',4)
    for q in (-1,1):
        with s.at(89,166,1,0,q):
            p(BASALT[1],'0 14 44 4 66 -10 55 11 42 8 37 14 38 26 26 21 18 31 10 28 0 43',INK,2)
            p(BASALT[3],'2 18 27 14 44 8 58 -3 47 6 38 5 31 15 10 18 2 34')
            p(BASALT[2],'9 15 35 13 36 24 25 19 16 28 9 22')
            fault(s,'7 17 25 15 30 8 41 9 49 1',4)
            l(CINDER[4],'8 20 13 26 19 21 24 23')
            stone(s,64,9,.56,.48)
            stone(s,50,29,.47,-.78)
            stone(s,30,37,.37,.27)
            stone(s,16,44,.23,-.2)
    s.bead(89,176,15)
    s.bead(89,176,12,TRACE)
    s.bead(89,176,8,LIGHT)
    s.mat=RAY
    plume(s,87,197,.51,math.pi)
    s.image.alpha_composite(pangu_grip_awakened())
    # Leave channels around the stone fragments and reserve a clear halo.
    return s.image
