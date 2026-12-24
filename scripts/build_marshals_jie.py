"""The General of the Dark Altar and the Grand Preceptor of the Shang court."""
import math

from build_gongbi import (
    CARMINE, FACE, FAIR, FLAME, FROST, FUR, GEM, GILT, GOLD, INK, IVORY, LAPIS,
    MAIL, MINT, MOON, NIGHT, ONYX, RAY, SABLE, SILK, SKY, STEEL, TAN, WARM,
    Scroll, aureole, face, fist, lion, mudra, plume, polar, spark, tassel,
    tresses, tuft, vambrace,
)
from build_celestials import open_hand
from build_bestiary import LAC, STORM, TIGER, qilin_head, tiger_head

BRONZE='220f20 471c1e 7b351e ac581b d99329 ffce58 fff9bf'.split()
SKYBLUE='12192b 162141 194679 2887b2 66c1d8 b1f2ed ffffea'.split()
OBSIDIAN='100e1c 1f1729 392437 533043 834650 a76554 d79662'.split()
IRONGREY='0c1021 171d2e 303644 4d5665 878e94 c7d0c7 fff7d9'.split()
NIMBUS='100c21 1e1b38 3d325a 62577e a9abd5 dee8ee fffceb'.split()


def beard(s,t=ONYX,*,long=False):
    """Swept goatee with two separate whiskers over a three-quarter portrait."""
    p,l=s.p,s.l
    s.mat=FUR
    p(t[0],'81 86 Q 93 109 109 108 118 106 128 107 139 103 134 114 140 131 133 124 125 147 118 139 118 153 106 142 97 149 102 140 91 141 95 129 85 132 89 115 79 108',INK,2)
    p(t[1],'85 101 Q 94 115 116 110 124 112 132 109 127 115 135 127 126 124 120 139 115 134 111 142 103 131 96 135 100 123 93 130 91 114')
    p(t[2],'89 106 104 113 121 111 104 117 106 125 99 119 100 126')
    p(t[3],'108 115 119 111 114 119 117 123 117 130 105 119')
    p(t[3],'127 114 125 123 121 130 122 120')
    l(t[4],'88 103 94 111 100 113')
    l(t[3],'92 115 100 121 97 126')
    l(t[4],'129 111 129 119 134 124')
    if long:
        p(t[0],'98 126 C 102 153 88 161 71 164 78 168 58 172 82 177 75 183 91 181 89 193 107 182 111 186 123 170 131 159 125 130',INK)
        p(t[2],'104 133 Q 109 157 78 170 85 171 74 174 87 174 86 179 Q 110 174 111 154 112 167 119 157 127 143 122 129 119 140')
        p(t[3],'99 156 Q 116 144 114 134 121 146 118 152 114 152 112 147 107 164 90 169')
        p(t[1],'100 172 122 155 116 169 119 164 109 181 105 177 95 184')
        l(t[4],'110 148 98 166 88 172')
        l(t[3],'127 144 Q 128 171 109 179')
        l(t[3],'121 154 111 174 106 176')
    p(t[0],'119 95 Q 109 91 102 99 Q 92 103 84 92 90 107 100 109 99 115 113 106 116 100 121 101',INK)
    p(t[2],'117 96 110 97 103 104 95 104 103 107 116 99')
    l(t[4],'106 99 111 96 116 96')
    p(t[0],'123 96 Q 129 93 136 99 Q 144 103 151 93 149 100 140 105 144 109 128 104',INK)
    l(t[3],'129 98 138 103 145 101')


def marshal_cap(s,t=ONYX,g=GOLD,jewel=LAPIS):
    """A black military court hat with two swept, pierced wings."""
    p,l=s.p,s.l
    s.mat=SILK
    p(t[1],'52 67 57 28 71 8 97 6 113 12 121 33 137 41 141 54 128 50 105 52 70 74',INK,2)
    p(t[2],'58 59 62 29 72 13 90 10 100 17 102 39 77 52')
    p(t[3],'68 23 81 15 93 17 84 21 77 38 69 42')
    l(t[4],'65 32 74 17 85 13')
    p(t[2],'108 24 114 34 129 40 130 45 107 42')
    s.mat=GILT
    s.rim((g[0],g[3],g[6]),'55 57 87 43 109 37 137 45',7)
    s.rim((g[0],g[4]),'70 69 107 51 128 48 142 54',5)
    p(g[2],'73 46 57 35 43 16 42 24 22 16 28 32 43 45 42 48 12 45 4 39 12 57 35 66 55 64 61 73 77 64',g[0],2)
    p(g[4],'62 50 47 41 29 24 37 34 29 32 44 43 60 54 40 58 13 51 28 60 49 61 58 59 62 69 71 61')
    p(t[2],'54 53 30 58 15 51 38 53')
    l(g[6],'7 43 15 50 46 53')
    l(g[5],'25 19 37 26 46 37 47 29 58 42')
    s.bead(65,56,11,g)
    s.bead(65,56,8,jewel)
    p(g[3],'95 40 105 36 113 21 117 31 131 38 133 42 121 51 111 52 93 56 98 50',g[0])
    p(g[5],'104 40 115 29 125 39 122 43 113 41 103 50')
    l(g[6],'97 42 106 38 113 25')
    s.bead(113,41,9,g)
    s.bead(113,41,6,jewel)
    s.bead(115,53,4,g)
    for j in range(3):
        s.bead(88,14+j*9,4,g)


def segmented_whip(s,x,y,k=1,a=0,t=STEEL,b=GOLD,stone=CARMINE):
    """A rigid, bamboo-jointed iron whip, with a carved guard and hanging cord."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        s.rim((INK,t[1],t[4]),'0 -135 0 40',13)
        p(t[2],'-5 -127 0 -151 5 -127',INK,2)
        p(t[5],'-4 -127 0 -149 1 -127')
        for i in range(8):
            with s.at(0,-132+i*13):
                p(t[1],'-3 -7 4 -7 7 5 5 6 -5 6 -7 5',INK)
                p(t[3],'-2 -6 1 -6 6 4 -4 4')
                p(t[5],'-2 -6 0 -6 0 4 -4 3')
                l(t[6],'-3 2 2 2')
                l(b[4],'-5 5 5 5')
        s.mat=GILT
        p(b[2],'-7 -13 -18 -27 -19 -43 -10 -32 0 -34 10 -28 19 -43 17 -29 6 -16',b[0],2)
        p(b[4],'-6 -18 -16 -28 -18 -38 -12 -30 -3 -30 8 -24 17 -37 16 -30 3 -18')
        l(b[6],'-15 -28 -9 -28 -1 -24')
        for y in [-17,-12,14,22,26]:
            s.rim((b[0],b[4]),[(-7,y),(7,y)],5)
            l(b[6],'-6 -14 -3 -14')
        s.bead(0,-26,10,b)
        s.bead(0,-26,6,stone)
        s.bead(0,33,8,b)
        s.bead(0,33,5,stone)
        tassel(s,0,43,1.1,-a-.06,stone)


def sea_pearl(s,x,y,r):
    p,l,o=s.p,s.l,s.o
    t=SKYBLUE
    with s.at(x,y,r/10):
        s.mat=GEM
        o(t[0],0,0,10)
        o(t[2],0,0,9)
        o(t[3],-1,-1,8)
        o(t[4],-2,-2,6)
        p(t[5],'-7 -4 0 -7 4 -5 0 -6 -3 -1 -6 1')
        p(MINT[5],'-4 7 1 5 6 3 5 6 2 8')
        l(SKYBLUE[6],'-7 -1 -5 -5 0 -7',2)
        o('fffed7',-2,-2,2)
        s.dot('fffdc5',6,2)


def scales(s,x,y,k=1,a=0,t=NIGHT,g=GOLD):
    """Laced court lamellae, crested collar and a gilt lion buckle."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        p(t[1],'-76 20 -70 -15 -41 -31 0 -32 41 -34 71 -22 80 11 57 31 48 75 56 107 -63 110 -52 63',INK,2)
        p(t[2],'-67 -8 -33 -22 53 -25 74 4 52 22 42 73 -40 64')
        for i in range(5):
            for j in range(-3,4):
                with s.at(14*j+3*(i%2),15+14*i-abs(j)*2):
                    p(t[2],'-7 -8 6 -8 7 3 0 9 -7 3',INK)
                    p(t[3],'-4 -6 6 -6 4 2 -1 5 -5 3')
                    l(t[4],'-5 -3 -1 -4 3 -4')
                    l(t[5],'-5 3 1 7 6 2')
                    s.bead(-1,-3,2,g)
        s.mat=GILT
        s.rim((g[0],g[3],g[6]),'-58 -20 -24 12 0 21 36 2 53 -25',11)
        s.rim((g[0],g[4]),'-54 -11 -29 20 1 30 35 10 57 -17',6)
        s.rim((g[0],g[3],g[6]),'-56 60 3 77 53 57',13)
        for q in (-1,1):
            with s.at(0,0,sign=q):
                p(g[2],'28 -12 45 -35 74 -32 68 -23 88 -26 73 -10 74 4 58 15 44 11 50 6 35 -2',INK,2)
                p(g[4],'34 -12 49 -32 72 -31 56 -19 80 -23 68 -12 69 -5 57 4 41 0')
                p(g[5],'36 -14 49 -31 65 -30 47 -15 63 -19 59 -16 68 -15 63 -11 46 -9')
                l(g[6],'50 -30 69 -31 56 -20')
                s.rim((g[0],g[3],g[6]),'41 8 Q 61 25 78 6',7)
                s.rim((g[1],g[4]),'40 18 Q 60 34 77 16',6)
                s.bead(66,17,5,LAPIS)
                lion(s,48,-9,1.09,.21,g,CARMINE)
        lion(s,1,74,1.08,.09,g,LAPIS)


def zhao_gongming():
    s=Scroll(609,['a3ffe2','fabe52','80502f','263c3d','0b1628'],(105,71),131)
    p,l=s.p,s.l
    aureole(s,100,83,79,['292019','b97822','ffcf76','fff9d6'])
    s.flecks([LAPIS[5],GOLD[6]],91,dx=2,dy=-1)
    s.mat=SKY
    for j in range(3):
        with s.at(154,43+31*j,1,.04):
            p(NIGHT[1],'-12 18 0 3 10 8 30 -14 41 -1 44 22')
            l(LAPIS[5],'-2 8 0 4 10 7 30 -14')
    # Twenty-four beads rise in an arc above the outstretched hand.
    for i in range(15):
        a=i*.22+.35
        x,y=polar(94,112,math.pi+a,101)
        sea_pearl(s,x,y,6.7)
    s.mat=SILK
    p(CARMINE[1],'66 79 Q 97 102 204 56 196 224 -4 229 -5 83 10 98 37 92',INK,2)
    p(CARMINE[4],'122 116 191 72 170 108 184 97 146 137')
    p(CARMINE[4],'6 96 48 105 1 113')
    with s.at(-3,8,.99):
        scales(s,99,141,1,-.08,NIGHT)
    s.mat=FACE
    p(TAN[2],'68 83 116 88 118 139 48 138',INK)
    with s.at(-6,3,.997,.023):
        face(s,TAN,GOLD,ONYX,bold=True,grim=True,wrinkles=True)
        tresses(s,ONYX,flowing=False)
        beard(s)
        marshal_cap(s,IRONGREY,GOLD,LAPIS)
        s.bead(77,95,4)
        l(GOLD[6],'108 79 110 79')
        l(TAN[5],'113 99 123 100')
        l(TAN[1],'97 88 102 89 114 87')
    # The rigid iron whip rests against one shoulder, angled clear of the eye.
    s.relief=True
    s.mat=MAIL
    p(NIGHT[1],'4 132 45 155 62 193 75 205 60 223 7 196',INK,2)
    p(NIGHT[3],'10 151 41 162 56 189 15 180')
    vambrace(s,13,201,1.17,-.58,1,BRONZE,NIGHT)
    segmented_whip(s,64,165,.96,-.37,IRONGREY,GOLD,LAPIS)
    fist(s,64,165,1.04,-1.94,1,TAN)
    s.mat=MAIL
    p(NIGHT[2],'131 200 155 177 185 158 196 182 169 230 134 220',INK,2)
    p(NIGHT[4],'155 187 176 169 172 193 147 209')
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'132 197 157 208 168 221',9)
    open_hand(s,152,175,1.19,.02,1,TAN)
    sea_pearl(s,151,141,22)
    for j,(x,y) in enumerate([(119,148),(128,167),(148,180),(169,178),(184,162),(183,130),(169,109),(154,96)]):
        sea_pearl(s,x,y,6+j%3)
    s.mat=RAY
    for x,y in [(125,154),(143,131),(47,140),(82,62),(31,80),(166,209)]:
        spark(s,x,y,GOLD[6],5)
    return s.finish(609)


def zhao_gongming_awakened():
    s=Scroll(610,['ffebae','ee981b','d13a21','681729','1b1429'],(113,99),132)
    p,l=s.p,s.l
    aureole(s,87,97,87,['893c26','e59435','ffd65e','ffffc9'])
    s.flecks([GOLD[4],GOLD[6],CARMINE[4]],111,dx=-1,dy=3)
    for i in range(17):
        a=i*.32
        x,y=polar(93,112,a,101)
        with s.at(x,y,.8,a):
            s.mat=SKY
            s.o(GOLD[2],0,0,12,edge=GOLD[0],w=2)
            s.o(GOLD[5],0,0,10,edge=GOLD[3])
            p(GOLD[0],'-4 -4 4 -4 4 4 -4 4',GOLD[1])
            l(GOLD[6],'-9 -3 -6 -7 1 -9')
            l(GOLD[3],'-5 5 5 5 5 -2')
    for x,y,k,a in [(12,133,1.62,.25),(1,87,1.51,.28),(164,105,1.12,.23),(165,70,1.93,.19)]:
        plume(s,x,y,k,a)
    s.mat=SILK
    p(CARMINE[2],'-6 64 45 108 97 86 158 94 193 73 194 232 -5 231',INK,2)
    p(CARMINE[5],'2 77 48 122 4 106')
    scales(s,103,129,1.18,.13,IRONGREY,BRONZE)
    # A black-plumed gilt war helm replaces the civil cap. The old court
    # beard and amber eyes remain visible beneath the new double cheek guard.
    with s.at(197,21,.984,.151,-1):
        face(s,TAN,GOLD,ONYX,bold=True,grim=True,wrinkles=True)
        tresses(s,IRONGREY,flowing=False)
        beard(s,IRONGREY,long=True)
        s.mat=MAIL
        p(BRONZE[1],'49 82 39 51 51 31 72 15 98 10 124 17 141 41 147 46 138 60 127 53 111 55 90 65 80 81',INK,2)
        p(BRONZE[3],'42 53 56 28 84 14 111 16 132 26 141 46 127 41 104 49 61 77')
        p(BRONZE[4],'53 50 61 32 91 15 103 19 94 23 110 24 77 33 96 34 66 49')
        p(BRONZE[6],'66 28 91 16 95 18 84 22 93 23 75 25 66 35 74 29')
        for i in range(3):
            s.rim((GOLD[0],GOLD[2],GOLD[6]),[(36,55+i*10),(52,79+i*9),(41,101+i*5),(58,115+i*5)],6)
        s.rim((INK,GOLD[2],GOLD[5]),'54 63 Q 101 32 140 48',9)
        s.rim((GOLD[0],GOLD[4],GOLD[6]),'49 53 44 74 65 100 57 95 76 118',7)
        s.bead(65,91,6,LAPIS)
        p(GOLD[2],'78 52 104 39 113 24 119 16 127 12 121 29 126 33 149 36 136 48 129 46 119 64 100 50',INK,2)
        p(GOLD[5],'85 50 105 41 119 20 119 35 141 38 134 43 122 41 117 59 108 47')
        l(IVORY[6],'105 40 117 23 115 36')
        s.bead(118,42,10)
        s.bead(118,42,7,CARMINE)
        s.bead(119,57,4,GOLD)
        p(IRONGREY[1],'90 22 71 30 4 5 27 27 -6 24 20 42 -9 47 34 55 22 77 52 66 53 77 73 67',INK,2)
        p(IRONGREY[4],'62 30 10 9 39 31 24 28 46 41 28 44 45 49 36 59 64 50')
        l(GOLD[5],'11 12 37 34 12 29 31 41 20 47 43 47 32 63')
        p(GOLD[3],'27 44 49 37 68 6 69 29 83 44 70 63 61 75 54 59',GOLD[0],2)
        p(GOLD[5],'37 45 52 40 66 15 64 33 74 40 61 64')
        lion(s,61,44,1.18,-.15,GOLD,CARMINE)
        s.mat=RAY
        l(GOLD[6],'102 79 111 79',2)
        l(GOLD[6],'130 78 136 78',2)
    s.relief=True
    # The golden whip crosses a new silhouette of the charging tiger.
    vambrace(s,119,214,1.14,-.69,1,GOLD,NIGHT)
    segmented_whip(s,161,166,1.14,.13,GOLD,BRONZE,CARMINE)
    fist(s,161,166,1.09,-1.44,1,TAN)
    s.mat=FUR
    p(TIGER[1],'-2 135 19 145 68 156 102 185 138 224 -5 230',INK)
    for i in range(5):
        tuft(s,(45+i*10,169+i*4),(i*15-12,228),13,-19,t=TIGER)
    tiger_head(s,71,175,1.61,-.15)
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'-4 157 Q 2 188 34 222',7)
    for i in range(5):
        sea_pearl(s,9+i*8,181+i*9,6)
    s.mat=RAY
    for x,y,r in [(56,107,3),(141,64,5),(106,29,4),(158,143,6),(19,189,4),(133,196,5)]:
        spark(s,x,y,GOLD[6],r)
    return s.finish(610)
