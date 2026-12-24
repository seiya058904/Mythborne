"""Yang Jian opening the vertical eye, with the moon hound and crescent blade."""
import math

from build_gongbi import (
    CARMINE, FACE, FAIR, FUR, GILT, GOLD, INK, IVORY, LAPIS, MAIL,
    MOON, NIGHT, RAY, SILK, SKY, Scroll, aureole, face, fist,
    lion, mudra, spark, tassel, tresses, tuft, vambrace,
)
from build_greatsage import clear_scroll
from build_marshals import divining_eye, sky_crown

AZURITE='110e26 131538 18275a 2547a1 367cdf 6cc9ff e7ffff'.split()
SILVER='141329 373857 495a78 7298bb acdbef e9f3ff fffdf1'.split()
SUN='4b1223 8a201d d35917 ff9813 ffca4f fff698 ffffe9'.split()
WOLF='060e21 0d1632 172549 2d4272 445c8e 679fce b6e6ff'.split()


def open_eye(s,x,y,k=1,angle=0):
    """Pointed upper lid and a slit in a luminous amber iris. Local centre (0,0)."""
    p,l,o=s.p,s.l,s.o
    with s.at(x,y,k,angle):
        s.mat=GILT
        p(GOLD[2],'-6 -4 -4 -12 0 -18 5 -13 7 -6 12 -11 10 1 0 14 -11 0 -13 -11',GOLD[0])
        p(GOLD[4],'-3 -12 0 -16 4 -10 3 0 9 -6 0 11 -7 0 -10 -5 -4 -4')
        l(GOLD[6],'-10 -7 -9 -1 -2 9')
        p(INK,'-6 -3 0 -14 5 -5 7 0 0 10 -5 4')
        p(SILVER[6],'-5 -3 0 -11 4 -5 5 0 0 8 -4 3')
        o(SUN[1],0,0,5,6)
        o(SUN[4],0,0,4,5)
        p(SUN[6],'-2 4 0 0 3 -2 2 4 0 6')
        p(INK,'-1 -4 0 -7 1 0 0 6 -1 3')
        s.mat=RAY
        l(SUN[6],'-3 -2 -1 -4',2)
        s.dot(SUN[5],4,0)


def coronet(s):
    """Twin folded hawk wings with openwork gold combs."""
    p,l=s.p,s.l
    for q in [-1,1]:
        with s.at(0,0,sign=q):
            s.mat=MAIL
            p(AZURITE[1],'-2 -16 20 -29 30 -15 49 -19 42 5 54 5 40 19 31 15 23 1 9 -9',INK,2)
            p(AZURITE[3],'6 -15 20 -25 28 -13 42 -15 35 -1 44 7 34 12 23 -7')
            p(AZURITE[5],'12 -17 21 -24 19 -19 29 -10 14 -14')
            for i in range(3):
                with s.at(29+i*3,-10+i*7,1,.075*i):
                    p(SILVER[2],'-2 2 15 -12 27 -25 35 -43 30 -20 20 -3 0 7',INK,2)
                    p(SILVER[5],'0 3 21 -14 31 -34 28 -19 18 -4')
                    p(SILVER[6],'4 0 24 -18 11 -4')
                    l(SILVER[4],'3 6 18 -1 27 -11')
                    l(SILVER[5],'23 -16 28 -23 33 -38')
            s.mat=GILT
            p(GOLD[2],'3 -13 13 -22 18 -41 25 -30 25 -23 21 -11 35 -6 43 -8 37 0 44 3 37 12 29 8 20 -6',GOLD[0],2)
            p(GOLD[4],'4 -14 15 -21 19 -37 21 -28 21 -32 24 -25 18 -12 37 -4 33 0 28 -2')
            l(GOLD[6],'5 -15 15 -23 19 -37')
            l(GOLD[6],'17 -13 34 -5 38 -6')
            p(AZURITE[3],'11 -13 20 -26 16 -15',AZURITE[0])
            l(AZURITE[5],'12 -15 17 -21')
            s.bead(34,1,9)
            s.bead(34,1,6,LAPIS)
            s.rim((GOLD[0],GOLD[4],GOLD[6]),'38 8 42 9 39 26 45 22 36 37 33 32',5)
            s.bead(38,19,3,LAPIS)
            s.bead(22,-19,3)
    s.mat=MAIL
    p(SILVER[2], '-15 -17 -10 -29 0 -56 10 -27 14 -15 0 -6',INK,2)
    p(SILVER[5], '-12 -18 0 -51 0 -17 8 -23 11 -15 0 -11')
    p(AZURITE[4], '-6 -22 0 -41 6 -21 0 -13',AZURITE[0])
    p(AZURITE[6], '-4 -23 0 -36 0 -21')
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'-14 -17 0 -10 13 -17',5)
    s.bead(0,-17,5)
    s.bead(0,-17,3,SUN)


def illuminated(s):
    """Frontal stance with chin raised. Coordinates are relative to the eye."""
    p,l=s.p,s.l
    f=FAIR
    s.mat=FUR
    p(INK,'-45 0 Q -54 -46 -12 -44 Q 45 -52 48 -7 39 13 35 51 2 33 -38 56 -39 23')
    for q in [-1,1]:
        with s.at(0,0,sign=q):
            p(WOLF[1],'31 6 Q 53 25 87 3 85 10 76 17 Q 96 13 106 -12 97 19 65 28 93 25 73 35 52 36 91 56 62 53 69 62 36 57 26 37')
            p(WOLF[2],'37 8 Q 52 21 78 10 65 19 44 18 56 23 75 20 63 29 50 25 70 33 46 29 64 41 46 37')
            p(WOLF[3],'60 46 88 54 77 56 69 52')
            l(WOLF[4],'56 14 Q 76 13 86 4')
            l(WOLF[3],'70 25 86 22 97 14')
            l(WOLF[5],'46 17 54 19 66 17')
            l(WOLF[3],'49 23 69 33')
            p(WOLF[2],'9 -27 Q 16 -43 30 -35 27 -31 35 -27 34 -23 27 -26 14 -23')
            p(WOLF[3],'13 -36 21 -39 29 -36 21 -37 17 -32')
            l(WOLF[5],'12 -39 20 -41 27 -38')
    s.mat=FACE
    p(f[1],'-34 -10 -16 -26 17 -23 34 -11 37 14 30 39 14 54 5 60 -8 60 -26 44 -33 39 -36 14',INK,2)
    p(f[3],'-30 -14 -14 -24 27 -15 34 0 31 36 9 57 -5 59 -30 38')
    p(f[4],'-24 -11 8 -19 29 -12 33 5 25 13 32 20 28 36 8 55 -3 57 -21 40 -25 30')
    p(f[5],'-16 -11 23 -15 30 -5 29 6 15 13 31 18 25 33 7 53 1 55 -16 40 -19 28 -10 20 -18 13')
    p(f[6],'5 -12 25 -9 28 -2 15 0 19 4 12 7')
    p(f[6],'14 21 29 18 22 26 19 31 4 32 11 29 10 26')
    p(f[4],'-14 15 -5 16 0 22 -5 32 -1 34 -7 36 -23 33 -18 27 -22 26')
    p(f[3],'-2 13 0 18 1 29 -4 32 -6 30 -3 28')
    p(f[6],'2 13 7 27 3 31 0 26')
    l(f[1],'-6 30 -3 31')
    l(f[2],'-1 32 1 32 6 29')
    p(f[3],'-9 40 -1 38 10 38 5 41 -1 42 -6 41')
    l(f[0],'-11 39 -3 40 6 39 10 37')
    l(f[6],'-5 44 1 45 5 44')
    p(f[6],'-9 47 1 46 16 42 8 53 1 54')
    for q in [-1,1]:
        with s.at(0,0,sign=q):
            s.mat=FACE
            p(f[2],'3 10 16 3 35 3 24 15')
            p(f[3],'8 9 22 5 29 7 20 14')
            p(INK,'4 17 Q 14 8 24 9 31 6 29 12 21 17 13 18')
            p(SILVER[6],'7 16 Q 20 8 26 12 21 15 12 17')
            s.o(AZURITE[1],15,14,4,4)
            s.o(INK,15,13,2,3)
            l(AZURITE[5],'13 16 15 17 18 15')
            l(SILVER[6],'13 13 14 12')
            l(INK,'6 15 19 10 29 8',2)
            p(WOLF[0],'3 8 10 6 23 -5 35 -9 31 -4 29 -4 26 1 16 7 7 11')
            l(WOLF[2],'9 8 26 -3 30 -4')
            l(f[2],'20 19 29 16')
            l(f[1],'8 12 5 17')
            l(f[6],'7 19 16 20')
            # Azure tear and an open hair lock, asymmetric at the forehead.
            l(AZURITE[2],'29 17 26 21 22 22')
            l(AZURITE[4],'29 20 25 24')
            s.mat=FUR
            p(WOLF[0],'26 -23 34 -4 32 8 33 26 30 38 38 31 34 44 44 33 41 4')
            p(WOLF[2],'35 18 37 4 39 18 36 28')
            l(WOLF[4],'36 12 36 20')
    coronet(s)
    open_eye(s,0,0,.96)
    s.mat=RAY
    spark(s,-3,-3,IVORY[6],4)


def feather(s,x,y,k,a,t=SILVER):
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        p(t[1],'0 0 Q 12 -22 44 -15 65 -32 59 -17 43 -6 50 -7 28 2 21 1 25 3 10 5',INK,2)
        p(t[3],'1 1 Q 17 -15 41 -12 61 -25 54 -15 43 -9 29 -4 31 -2 14 -1')
        p(t[5],'8 -5 Q 15 -16 41 -13 60 -25 48 -15 35 -10 18 -8 23 -10')
        l(t[6],'2 -1 18 -9 42 -14 62 -28')
        l(t[4],'16 -2 36 -8 29 -3')
        s.mat=GILT
        l(GOLD[4],'32 0 44 -6 41 -6 57 -14')
        l(GOLD[6],'50 -10 58 -16')


def pinion(s,x,y,k=1,a=0,q=1):
    """Gold lion with a silver fan of falcon feathers."""
    with s.at(x,y,k,a,q):
        s.mat=MAIL
        s.p(AZURITE[1],'-19 -9 8 -19 26 -16 38 7 35 16 40 25 29 32 3 26 -12 15',INK,2)
        s.p(AZURITE[3],'-9 3 12 -12 25 -8 31 20 22 14 24 25 1 19')
        for i in range(3):
            feather(s,2+i*3,11-i*10,.82,.43-i*.25)
        s.mat=GILT
        s.rim((GOLD[0],GOLD[3],GOLD[6]),'-14 1 7 16 33 17 41 11',6)
        s.bead(10,18,5,LAPIS)
        lion(s,1,-3,1.04,-.37,GOLD,LAPIS)
        s.bead(22,14,3)


def breastplate(s):
    """Gorget, black and deep blue scales, and a central solar eye."""
    p,l=s.p,s.l
    s.mat=MAIL
    p(WOLF[1],'-60 -20 0 -17 59 -24 49 14 56 32 39 45 34 61 8 72 0 86 -12 73 -36 64 -43 42 -57 30 -48 15',INK,2)
    p(AZURITE[2],'-41 8 -18 2 31 -3 47 4 38 28 5 45 -24 40')
    for y in (46,35,24,13):
        for i in range(-2,3):
            with s.at(14*i,y-abs(i)*3,1,i*.1):
                p(AZURITE[1],'-7 -5 7 -4 7 2 1 9 -7 3',INK)
                p(AZURITE[3],'-6 -3 6 -3 6 1 0 6 -4 2')
                l(AZURITE[5],'-5 -2 4 -3 0 -1')
                l(SILVER[5],'-4 5 1 8 6 4')
    for sign in [-1,1]:
        with s.at(0,0,sign=sign):
            s.mat=SILK
            p(WOLF[1],'-1 -36 36 -42 30 -23 46 -11 0 17')
            p(WOLF[3],'2 -23 29 -37 24 -24 27 -16 8 -6')
            l(WOLF[5],'10 -23 30 -35')
            s.mat=GILT
            s.rim((GOLD[0],GOLD[3],GOLD[6]),'0 6 22 -14 25 -32',6)
            p(GOLD[1],'-2 19 10 14 15 6 24 8 30 -2 49 -3 35 16 29 15 31 21 13 17 7 29',GOLD[0])
            p(GOLD[4],'2 19 16 8 21 11 34 0 45 -2 35 5 39 5 29 9 33 12 15 14 8 21')
            l(GOLD[6],'21 11 32 0 42 -1')
            s.rim((GOLD[0],GOLD[3],GOLD[6]),'0 74 33 55 47 34 13 45',6)
            s.rim((GOLD[1],GOLD[4]),'9 63 33 48 28 46 23 49',4)
            for i in range(4):
                s.bead(12+7*i,39-2*i,3)
    s.bead(0,4,9)
    s.bead(0,4,6,LAPIS)
    open_eye(s,0,24,.8)
    s.bead(0,54,14)
    s.bead(0,54,10,LAPIS)
    tassel(s,0,68,.61,-.07,NIGHT)


def crescent_edge(s,x,y,k=1,a=0):
    """Central blade and a separate return edge on either side."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        for q in (-1,1):
            with s.at(0,0,angle=(1-q)*math.pi*.5,sign=q):
                p(AZURITE[1],'-6 0 0 -11 16 -13 25 -21 39 -21 30 -18 22 -9 10 -6 4 0',INK)
                p(SILVER[4],'-3 -3 0 -10 17 -12 29 -20 38 -21 25 -15 18 -10')
                p(SILVER[6],'6 -10 19 -14 25 -19 37 -21 24 -16 17 -12')
                l(AZURITE[5],'4 -5 22 -10 31 -18')
                l(SILVER[6],'20 -12 30 -18')
        p(AZURITE[1],'-3 -6 13 -6 18 -8 42 0 18 8 12 6 -3 6',INK)
        p(SILVER[4],'3 -4 14 -5 18 -7 42 0 18 2 5 1')
        p(SILVER[6],'4 -2 13 -3 18 -6 42 0 21 -2 13 0')
        p(AZURITE[4],'5 3 18 2 39 0 18 6')
        l(SILVER[5],'16 6 42 0')
        l(SILVER[6],'23 -2 42 0')
        s.mat=GILT
        p(GOLD[2],'-12 0 -8 -3 -4 -3 3 -15 2 -6 13 0 2 6 4 15 -3 4 -11 3',GOLD[0])
        p(GOLD[5],'-10 0 -3 -2 1 -11 0 -4 10 0 -2 1')
        s.bead(0,0,6)
        s.bead(0,0,4,LAPIS)
        s.mat=RAY
        p(SILVER[6],'7 0 12 -2 16 0 12 2')
        l(SUN[6],'7 0 22 0')


def tri_glaive_awakened():
    s=clear_scroll()
    s.rim((INK,AZURITE[2],SILVER[4]),'3 24 56 24',7)
    s.l(SILVER[6],'2 22 48 22')
    s.l(AZURITE[1],'5 25 53 25')
    for x in [4,9,28,36,42]:
        s.rim((GOLD[0],GOLD[3]),[(x,20),(x,28)],5)
        s.l(GOLD[6],[(x-1,21),(x-1,24)])
    s.bead(4,24,3,LAPIS)
    s.p(AZURITE[1],'45 24 39 31 24 33 11 44 19 41 22 44 24 40 36 38 44 32',INK)
    s.p(AZURITE[4],'41 30 36 34 24 35 16 41 24 38 35 37')
    s.l(AZURITE[6],'36 34 23 35 19 38')
    crescent_edge(s,52,24)
    return s.image.crop((0,0,96,48))


def third_eye_awakened():
    s=clear_scroll()
    p,l=s.p,s.l
    for q in (-1,1):
        with s.at(48,32,sign=q):
            p(AZURITE[1],'0 -12 16 -24 31 -24 20 -17 33 -18 44 -13 34 -13 43 -7 34 -7 46 0 31 7 22 10 35 11 21 17 10 17 0 22',INK)
            p(AZURITE[4],'11 -14 27 -22 18 -15 36 -13 23 -11 37 -7 14 -9')
            p(AZURITE[3],'2 9 18 8 33 4 24 9 15 12 27 11 18 15 1 17')
            l(AZURITE[6],'11 16 19 15 28 11')
            p(GOLD[2],'3 -13 13 -19 37 -28 28 -17 14 -13 34 -9 42 0 35 -3 20 5 13 12 0 15',GOLD[0])
            p(GOLD[5],'7 -12 14 -18 35 -26 26 -18 10 -11 23 -11 16 -7 9 -8')
            p(INK,'2 -9 21 -8 35 -3 13 8 2 12')
            p(SILVER[5],'7 -6 19 -7 31 -3 10 7')
            p(SILVER[6],'10 -4 16 -5 26 -3 8 6')
            l(GOLD[6],'0 14 12 11 20 4 33 -3')
            l(SUN[6],'18 -18 35 -25')
            p(GOLD[4],'25 10 33 6 45 7 36 9 29 13 19 11',GOLD[0])
            l(GOLD[6],'25 10 40 7')
            s.bead(22,-16,3,LAPIS)
    s.o(AZURITE[0],48,32,15,17,edge=GOLD[3],w=3)
    s.o(None,48,32,12,14,edge=AZURITE[4])
    open_eye(s,48,32,1.48)
    spark(s,41,28,SUN[6],6)
    return s.image.crop((0,0,96,64))


def howl(s,x,y,k=1,a=0):
    """Open jaws, two canines and the crescent on the collar define the hound."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=FUR
        p(INK,'-32 -1 -40 -37 -33 -35 -14 -17 2 -38 8 -15 19 -13 29 -3 49 2 54 10 42 15 33 14 11 9 7 16 21 27 47 26 44 35 26 37 8 31 0 28 -11 37 -31 47 -26 37 -43 42 -37 28 -57 31 -35 10 -48 7',INK,2)
        p(WOLF[2],'-30 0 -36 -30 -18 -12 1 -33 6 -11 19 -11 27 0 44 4 47 8 29 7 23 4 12 9 -1 15 -13 23 -9 17 -37 25 -24 11 -36 6')
        p(WOLF[1],'-30 -25 -17 -10 -29 -5')
        p(AZURITE[4],'-33 -27 -27 -18 -25 -10 -30 -15')
        p(WOLF[3],'-25 -11 -16 -9 -9 -12 2 -16 13 -12 22 -6 8 -7 0 -5 -9 -6 -15 0')
        p(WOLF[4],'-11 -12 1 -23 3 -16 11 -14 19 -8 3 -12 3 -16')
        p(WOLF[4],'-2 13 9 7 19 5 14 3 25 4 34 8 22 7 24 9 13 7 7 10')
        p(WOLF[3],'-15 -1 -30 7 -24 7 -32 17 -9 10 -18 12 -19 7')
        p(WOLF[1],'-12 4 -19 7 -16 3 -27 4 -10 -6 6 -4 5 7')
        p(WOLF[3],'26 1 44 4 39 6 31 4 34 7 22 1')
        p(WOLF[5],'11 -12 20 -9 28 0 38 2 30 2 22 -2')
        l(SILVER[5],'-14 -17 1 -35 6 -15 19 -12 27 -4')
        l(SILVER[5],'-38 -35 -26 -26 -19 -18')
        l(SILVER[5],'27 -3 30 0 48 2')
        p(INK,'40 4 49 1 54 4 50 12 43 8')
        p(WOLF[4],'42 4 50 2 51 5 46 4')
        s.dot(SILVER[6],49,3)
        p(INK,'-5 -4 14 1 19 5 -1 7 -10 2')
        p(SUN[3],'-5 -1 12 2 13 4 0 4')
        l(SUN[6],'-1 1 10 3')
        l(INK,'6 1 6 4')
        p(AZURITE[4],'-12 -2 -6 -3 4 3 -10 2 -22 -8')
        p(AZURITE[6],'-19 -5 -10 -1 -4 0 -6 1')
        p(INK,'8 10 38 10 43 16 33 25 46 26 21 32 8 23')
        p(CARMINE[1],'12 12 20 12 25 22 38 26 21 29 12 21')
        p(CARMINE[4],'16 22 21 20 29 25 38 26 21 27')
        p(WOLF[3],'6 24 26 31 45 27 38 34 24 34')
        l(WOLF[5],'2 28 26 36 41 34')
        for u,v,r in [(17,12,5),(25,13,4),(33,12,10),(40,13,5),(36,27,-6),(25,27,-4)]:
            p(IVORY[6],[(u-3,v),(u+2,v),(u-1,v+r)])
        # Bright forked streaks read as motion even on the small projectile.
        p(AZURITE[3],'-15 5 -29 11 -43 20 -36 12 -56 21 -48 15 -68 10 -42 8 -25 10')
        p(AZURITE[5],'-13 6 -30 13 -39 14 -35 11 -55 12 -43 10 -26 10')
        p(WOLF[4],'-12 21 -26 29 -34 36 -29 27 -44 27 -38 21 -49 23 -33 15 -34 21 -24 16 -30 24')
        s.mat=GILT
        s.rim((GOLD[0],GOLD[4],GOLD[6]),'-34 21 Q -13 38 9 30',6)
        s.bead(-12,32,8)
        s.bead(-12,32,5,LAPIS)
        s.mat=RAY
        spark(s,0,2,SUN[6],4)


def xiaotian_hound_awakened():
    """Paws extended on a diving gallop. Tail and back feet are distinct."""
    s=clear_scroll()
    p,l=s.p,s.l
    p(WOLF[1],'8 22 0 19 9 16 4 8 14 12 16 18 25 24 41 20 58 15 62 25 55 36 62 38 74 37 79 42 61 44 48 37 40 39 36 44 22 38 16 49 11 52 0 61 4 50 12 43 14 32',INK)
    p(WOLF[3],'15 29 21 25 35 24 49 21 54 23 48 31 39 29 31 30 27 29 16 42')
    p(WOLF[2],'16 31 Q -4 18 1 8 8 1 5 9 9 17 26 23 19 24')
    p(AZURITE[4],'6 3 4 10 8 18 16 22 20 27 14 26 15 23 4 18 2 10')
    l(AZURITE[6],'7 1 4 12 8 18')
    l(WOLF[5],'10 15 15 19 20 20')
    p(AZURITE[4],'14 30 26 23 43 22 52 19 39 25 24 25 19 29')
    p(WOLF[3],'48 31 58 36 63 40 72 39 75 41 60 41 51 37')
    p(WOLF[1],'40 29 50 32 63 50 74 51 76 55 61 55 47 43 39 40',INK)
    p(WOLF[3],'42 33 62 52 72 52 65 53 56 50 49 42')
    p(WOLF[2],'29 36 30 42 14 56 11 55 22 40 17 34',INK)
    l(AZURITE[4],'21 35 27 39 14 54')
    l(AZURITE[5],'4 55 15 43 19 36')
    l(SILVER[5],'45 34 62 50 72 51')
    l(SILVER[4],'54 36 62 40 73 39')
    p(WOLF[3],'1 60 3 53 12 48 6 56 6 59')
    l(SILVER[5],'11 50 4 54 1 59')
    s.rim((GOLD[1],GOLD[4]),'49 45 55 41',3)
    howl(s,59,18,.371,.099)
    l(SUN[6],'58 18 62 19',2)
    return s.image.crop((0,0,80,64))


def stars(s):
    """Three interrupted crescents and the seven stars of the ladle."""
    p,l=s.p,s.l
    s.mat=SKY
    for i in range(3):
        with s.at(100,83,angle=i*math.tau/3):
            p(AZURITE[3],'0 -82 Q 55 -83 80 -25 84 -17 88 -33 Q 92 30 36 69 Q 92 -14 35 -59 44 -55')
            p(AZURITE[5],'7 -81 Q 61 -77 80 -20 75 -22 72 -28 71 -25 Q 58 -67 7 -81')
            p(SILVER[6],'49 -64 Q 65 -55 75 -28 66 -43 63 -41')
            l(SILVER[5],'85 -24 Q 88 12 62 44')
    pts=[(15,37),(32,31),(42,15),(43,5),(68,10),(75,26),(93,19)]
    l(AZURITE[4],pts)
    for x,y in pts:
        spark(s,x,y,SILVER[5],3)
    for y in (36,113,152):
        with s.at(10,y,angle=.21):
            s.rim((AZURITE[1],AZURITE[4],SILVER[5]),'-19 -28 9 -7 2 -7 19 16 8 12 15 29 57 60',5)
    for x,y in [(125,11),(168,93),(185,23)]:
        with s.at(x,y):
            s.rim((AZURITE[2],AZURITE[4],SILVER[5]),'-28 68 -11 8 0 0 -6 21 19 -11 15 5 34 -17',5)


def yang_jian_awakened():
    s=Scroll(824,['fffdd0','ffc774','9d6758','2b3779','080e26'],(97,71),117)
    p,l=s.p,s.l
    s.mat=SKY
    aureole(s,99,82,78,['232448','89594a','ffdd98','fffed0'])
    s.flecks([GOLD[5],SILVER[6],AZURITE[4]],141,dx=-1,dy=2)
    stars(s)
    # White ribbons and indigo cloak are separate from the long hair.
    s.mat=SILK
    p(AZURITE[1],'0 126 Q 27 106 38 84 65 94 151 75 169 95 193 83 199 226 -4 229',INK,2)
    p(AZURITE[3],'0 136 42 97 56 122 1 205 10 175 -3 192')
    p(AZURITE[5],'1 127 41 99 12 138 28 130 -2 158')
    p(AZURITE[2],'121 125 186 106 196 92 174 134 197 121 184 161 192 155 184 190')
    p(SILVER[4],'145 111 Q 182 101 201 72 188 97 197 91 176 109 179 114 141 122')
    l(SILVER[6],'142 113 Q 181 104 194 83',2)
    for x,y,j in [(172,95,.21),(181,118,.09),(12,128,.24)]:
        with s.at(x,y,angle=j):
            l(GOLD[4],'-6 8 13 -15 11 4 -5 19 1 16')
    # Falcon armour and radiating black-and-white collar.
    with s.at(92,140,1.25,-.14):
        breastplate(s)
    pinion(s,137,124,1.07,-.17)
    pinion(s,43,141,1.1,.13,-1)
    s.mat=FUR
    for q in [-1,1]:
        with s.at(91,105,angle=-.1,sign=q):
            for i in range(3):
                tuft(s,(18,-4),(65+i*5,-23+i*15),9+i,-9,t=SILVER)
    s.mat=SILK
    p(AZURITE[0],'48 102 69 80 114 93 142 92 120 131 97 150 76 123 55 113',INK)
    p(AZURITE[2],'61 110 101 110 129 103 115 122 94 136')
    l(AZURITE[4],'67 112 93 129 102 126 123 114')
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'62 110 96 141 119 124',5)
    s.bead(96,140,7)
    s.bead(96,140,5,LAPIS)
    # The third eye tilts with the brow. The blade lies on the other side
    # compared with the young marshal's portrait.
    with s.at(93,63,1.055,-.111):
        illuminated(s)
    s.mat=RAY
    for x,y in [(114,36),(154,70),(27,32),(95,143)]:
        spark(s,x,y,SUN[6],4)
    s.relief=True
    s.mat=MAIL
    with s.at(41,170,angle=-1.789):
        s.rim((INK,AZURITE[2],SILVER[4]),'-68 0 82 0',10)
        l(SILVER[6],'-68 -3 82 -3',2)
        l(AZURITE[4],'-68 1 82 1')
        for i in [-51,-23,24,32,59,68]:
            s.rim((GOLD[0],GOLD[3],GOLD[6]),[(i,-4),(i,5)],5)
        crescent_edge(s,66,0,1.395)
    s.mat=SILK
    p(WOLF[1],'39 211 46 185 76 182 110 159 162 161 173 227',INK)
    p(AZURITE[3],'47 207 77 186 91 188 117 173 86 201')
    vambrace(s,90,218,1.21,-2.428,1,SILVER,AZURITE)
    fist(s,41,170,1.083,-1.789)
    # The hound throws its head back into a crescent, jaw separate from the blade.
    s.mat=FUR
    p(WOLF[1],'66 216 54 202 64 196 74 187 101 172 133 170 169 181 193 197 204 227 39 228',INK)
    p(WOLF[3],'54 207 102 187 84 206 98 203 76 222 78 211 54 217')
    p(WOLF[4],'117 187 169 194 190 213 167 202 171 213 135 203')
    howl(s,127,168,1.09,-.48)
    s.mat=RAY
    for u,v,q in [(37,85,-1),(4,147,1),(171,193,-1)]:
        with s.at(u,v,sign=q):
            s.rim((AZURITE[3],AZURITE[5],SILVER[6]),'-9 34 6 6 2 11 11 -18 10 2 17 -3 4 23',4)
    for i in [(-1,82),(16,116),(31,93),(48,140),(109,188),(147,202),(76,178),(176,110)]:
        spark(s,*i,SILVER[6],4)
    return s.finish(824)


def yangjian_grip(blessed=False):
    s=clear_scroll()
    fist(s,125,118,.892,-1.04,f=FAIR)
    if blessed:
        s.bead(126,111,3,LAPIS)
        s.l(GOLD[6],'124 108 127 110')
    return s.image.crop((0,0,168,188))


def flying_sash(s,x,y,k=1,a=0,q=1,t=SILVER):
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        p(t[1],'0 0 Q 35 23 67 -6 59 9 80 4 Q 54 26 36 24 55 30 42 38 71 40 58 50 48 53 61 69 28 61 37 73 16 70 26 103 7 80',INK,2)
        p(t[3],'7 4 Q 43 20 65 -3 54 8 63 9 31 14 51 20 25 20 27 30 24 34 46 42 25 43')
        p(t[4],'20 38 48 42 63 43 40 49 23 42')
        p(t[5],'19 66 20 53 28 66')
        l(t[6],'15 12 Q 37 19 57 6')
        l(GOLD[4],'30 55 35 49 54 48 44 51 50 58 43 57 38 61')


def yangjian_avatar(blessed=False):
    """Shared hand (125,118) and eye (80,48) for the moving spear and beam."""
    s=clear_scroll()
    p,l=s.p,s.l
    if blessed:
        for r,w,c in [(68,4,AZURITE[2]),(66,2,AZURITE[5]),(64,1,SUN[5]),(60,2,SILVER[5]),(54,1,GOLD[4])]:
            s.o(None,81,72,r,edge=c,w=w)
        for i in range(15):
            with s.at(81,72,angle=i*math.tau/15):
                p(GOLD[4],'-3 -61 0 -68 3 -61 0 -54',GOLD[0])
                l(SUN[6],'-1 -61 0 -67')
                l(SILVER[6],'3 -65 10 -64')
        for q in [-1,1]:
            flying_sash(s,81,76,.96,-.27,q,AZURITE)
            with s.at(81,75,sign=q):
                l(AZURITE[4],'41 9 77 -32 72 -16 79 -26',3)
                l(SILVER[6],'41 9 77 -32 72 -16 79 -26')
        with s.at(82,111,.869):
            breastplate(s)
        pinion(s,44,103,.75,.13,-1)
        pinion(s,119,99,.78,-.25,1)
        with s.at(80,48,.832):
            illuminated(s)
    else:
        flying_sash(s,72,83,.91,.051,-1,NIGHT)
        flying_sash(s,74,85,.98,-.19,1,SILVER)
        p(AZURITE[1],'47 71 78 68 106 77 124 102 106 146 99 142 80 171 52 151 48 165 45 145 18 132 25 126 9 106 53 89',INK,2)
        p(AZURITE[3],'37 97 65 80 101 83 119 103 105 121 43 132 23 120')
        for i in (131,119,107):
            p(MOON[2],[(36,i-11),(83,i+10),(114,i-12),(109,i+2),(85,i+21),(37,i+4)],INK)
            p(SILVER[3],[(42,i-6),(70,i+7),(52,i+5),(60,i+12),(43,i+5)])
            p(SILVER[4],[(57,i+2),(78,i+12),(63,i+7)])
            l(SILVER[5],[(39,i-8),(83,i+11),(112,i-10)],4)
            l(SILVER[6],[(41,i-9),(83,i+9),(104,i-5)])
            l(AZURITE[2],[(58,i+6),(77,i+14)])
            l(GOLD[4],[(74,i+15),(83,i+18),(97,i+8)])
            s.bead(82,i+12,4,LAPIS)
        for q in [-1,1]:
            with s.at(81,142,sign=q):
                p(AZURITE[2],'17 -1 34 -7 26 0 28 5 23 4 28 22 16 11',INK)
                l(SILVER[5],'25 -1 22 6 23 11')
                l(AZURITE[5],'23 -5 18 -1 18 5')
        lion(s,42,98,.93,-.24)
        lion(s,115,95,.82,.12)
        p(SILVER[1],'77 148 104 134 98 157 90 162 82 178 69 166 71 159 59 149',INK,2)
        p(SILVER[4],'70 149 83 152 98 138 95 153 84 164')
        l(GOLD[6],'98 140 87 161 81 167')
        s.bead(80,151,7)
        s.bead(80,151,4,LAPIS)
        # The fur collar breaks the boundary between the head and upper mail.
        for i in range(4):
            tuft(s,(54,83),(6+i*7,66+i*10),9+i,-12,t=MOON)
        s.rim((GOLD[0],GOLD[3],GOLD[6]),'58 82 83 103 105 85',6)
        s.bead(84,101,6,LAPIS)
        with s.at(-10,6,.75):
            face(s,t=LAPIS,hair=NIGHT,grim=True)
            tresses(s,NIGHT,knot=True,flowing=False)
            sky_crown(s)
            divining_eye(s,120,60)
        l(SILVER[6],'79 46 80 50',2)
    # Separate vambraces stay behind the front hand and flying glaive.
    trim=GOLD if blessed else SILVER
    cuff=AZURITE if blessed else NIGHT
    for q in [-1,1]:
        with s.at(81,102,sign=q):
            p(WOLF[1],'19 5 43 -2 63 17 69 31 57 42 29 26',INK,2)
            p(cuff[3],'37 4 46 4 59 17 49 23 41 19 53 32 35 27')
            s.rim((trim[1],trim[4],trim[6]),'57 12 43 21 38 21',5)
            s.bead(49,18,5,LAPIS)
    vambrace(s,22,136,.86,-1.25,1,trim,cuff)
    s.bead(38,103,6)
    mudra(s,38,88,.893,.32)
    vambrace(s,143,135,.542,-2.58,1,trim,cuff)
    s.image.alpha_composite(yangjian_grip(blessed))
    if blessed:
        for x,y,q in [(15,164,1),(136,177,-1)]:
            with s.at(x,y,.83,sign=q):
                s.rim((AZURITE[2],AZURITE[5],SILVER[6]),'-8 -37 11 -14 1 -17 33 -4 24 -5 48 3',5)
        spark(s,78,46,SUN[6],4)
    for x,y in [(36,108),(111,138),(67,164),(46,76)]:
        spark(s,x,y,SILVER[6],4)
    return s.image.crop((0,0,168,188))
