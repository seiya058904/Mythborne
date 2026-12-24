"""Hand-authored combat silhouettes. All tips meet the director's impact anchors."""
from build_gongbi import CARMINE, GOLD, INK, IVORY, LAPIS, MINT, MOON, ONYX, STEEL, WARM
from build_greatsage import clear_scroll, lotus_petal


def dragon_lance():
    s=clear_scroll()
    p,l=s.p,s.l
    s.rim((INK,LAPIS[1],LAPIS[3]),'2 20 68 20',5)
    l(MINT[5],'2 19 62 19')
    for x in [3,11,44,49,56]:
        s.rim((INK,GOLD[3]),[(x,17),(x,23)],4)
        l(GOLD[6],[(x,17),(x,20)])
    # Horsehair streamers flow backward from a gilded dragon's mouth.
    p(LAPIS[2],'58 21 50 32 35 30 27 33 34 27 26 26 42 24 49 19',INK)
    p(MINT[4],'55 22 43 29 31 30 40 26 36 26 45 24')
    l(MINT[6],'47 24 40 26 39 27')
    p(STEEL[2],'46 8 59 11 71 11 85 17 94 20 70 28 65 26 52 30 61 20 58 17',INK)
    p(MOON[5],'48 9 66 14 72 12 93 20 63 19')
    p(MINT[5],'69 20 92 20 70 23')
    p(LAPIS[3],'75 23 65 23 58 27 66 21')
    l(MOON[6],'67 15 72 13 91 20')
    l(MOON[4],'58 18 91 20')
    # Split jade antlers and a bright prong.
    p(GOLD[2],'36 6 48 11 45 3 55 12 64 12 74 19 63 18 59 23 52 20 49 14',INK)
    p(GOLD[5],'42 9 51 12 47 7 54 14 61 13 67 16 56 16 51 14')
    p(MINT[4],'53 12 51 6 59 12 65 14 58 13')
    s.bead(60,18,4)
    s.bead(60,18,2,MINT)
    l(GOLD[6],'63 17 72 19')
    l(MOON[6],'79 16 94 20')
    return s.image.crop((0,0,96,40))


def iron_staff():
    s=clear_scroll()
    p,l=s.p,s.l
    s.rim((INK,STEEL[1],STEEL[3]),'5 16 88 16',9)
    l(ONYX[3],'8 18 88 18',3)
    l(STEEL[5],'5 13 88 13')
    for x in range(29,71,6):
        l(INK,[(x,12),(x-4,19)],2)
        l(WARM[3],[(x+1,13),(x,15)])
    for sign in [-1,1]:
        with s.at(47,16,sign=sign):
            p(STEEL[1],'15 -5 31 -6 31 -9 44 -9 46 -5 46 5 42 10 31 9 29 7 15 6',INK)
            p(STEEL[3],'18 -4 39 -8 45 -5 45 2 19 3')
            p(STEEL[4],'19 -4 37 -7 43 -6 43 -4 29 -4 25 -3')
            for x,r in [(17,5),(29,7),(43,8)]:
                p(WARM[1],[(x-2,-r),(x+1,-r-1),(x+2,r),(x-2,r)],INK)
                l(GOLD[4],[(x,-r),(x,r)])
                l(GOLD[6],[(x-1,-r),(x-1,-r+3)])
            p(WARM[2],'30 -7 32 -13 35 -7 39 -8 42 -12 42 -2 36 4 31 2',INK)
            p(GOLD[4],'31 -4 33 -9 36 -6 39 -6 41 -9 40 -4 36 1')
            s.bead(36,0,3,CARMINE)
            l(STEEL[5],'21 -3 24 -3 24 -1')
            l(WARM[4],'34 6 41 6')
    return s.image.crop((0,0,96,32))


def single_ring(s,x,y,r,h):
    for t,j in [(GOLD[0],0),(GOLD[4],1),(GOLD[2],2)]:
        s.o(None,x,y,r-j,h-j,edge=t)
    s.l(GOLD[6],[(x-2,y-h+1),(x+1,y-h+1)])
    s.dot(IVORY[6],x+r-1,y)


def khakkhara():
    s=clear_scroll()
    p,l=s.p,s.l
    s.rim((GOLD[0],GOLD[2],GOLD[4]),'3 24 93 24',7)
    l(GOLD[6],'4 22 93 22')
    for i in [4,9,36,45,50,55,82,87]:
        s.rim((GOLD[0],GOLD[3]),[(i,20),(i,28)],4)
        l(GOLD[6],[(i,20),(i,24)])
    for sign in [-1,1]:
        with s.at(71,24,angle=(1-sign)*1.570796):
            s.rim((GOLD[0],GOLD[3],GOLD[6]),'-15 0 -16 -6 Q -11 -24 6 -14 Q 12 -11 12 -6 13 0',5)
            l(GOLD[5],'-11 -4 Q -8 -12 0 -9 -6 -7 -6 -4')
    for x,y in [(59,12),(66,9),(73,9),(80,12),(59,36),(66,39),(73,39),(80,36),(88,24)]:
        single_ring(s,x,y,4,6)
    for q in [-1,1]:
        lotus_petal(s,55,24,.38,q*.72+1.57)
    s.bead(70,24,8)
    s.bead(70,24,5,CARMINE)
    p(GOLD[4],'89 21 94 24 89 27',GOLD[1])
    l(GOLD[6],'88 22 94 24')
    l(CARMINE[2],'51 27 40 36 20 33 15 35',4)
    l(CARMINE[5],'51 26 40 35 23 32')
    return s.image.crop((0,0,96,48))


def golden_bowl():
    s=clear_scroll()
    p,l,o=s.p,s.l,s.o
    o(GOLD[1],32,39,13,4,INK,2)
    o(GOLD[4],32,37,12,4,GOLD[1])
    p(GOLD[2],'5 14 Q 9 39 32 38 Q 55 38 59 14',GOLD[0],2)
    p(GOLD[3],'8 14 Q 11 35 31 36 Q 48 35 53 17')
    p(GOLD[4],'10 14 Q 15 30 26 33 Q 40 33 44 18')
    for x,a in [(13,-.88),(21,-.46),(43,.46),(51,.88)]:
        lotus_petal(s,x+(4 if a<0 else -4),32,.35,a,GOLD)
    o(GOLD[2],32,14,28,9,INK,2)
    o(GOLD[5],32,13,27,8,GOLD[3])
    o(GOLD[1],32,13,23,6,GOLD[6])
    o(GOLD[2],32,14,19,4)
    o(GOLD[4],32,15,17,3)
    l(GOLD[6],'18 15 31 13 39 14 32 15 43 15')
    s.bead(32,27,7)
    s.bead(32,27,4,MINT)
    l(GOLD[6],'7 18 15 22 21 23')
    l(GOLD[5],'42 36 48 33 53 27')
    return s.image.crop((0,0,64,48))
