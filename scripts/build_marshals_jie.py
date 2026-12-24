"""The General of the Dark Altar and the Grand Preceptor of the Shang court."""
import math

from build_gongbi import (
    CARMINE, FACE, FUR, GEM, GILT, GOLD, INK, IVORY, LAPIS,
    MAIL, MINT, MOON, NIGHT, ONYX, RAY, SILK, SKY, STEEL, TAN,
    Scroll, aureole, face, fist, lion, plume, polar, spark, tassel,
    tresses, tuft, vambrace,
)
from build_celestials import open_hand
from build_bestiary import LAC, STORM, TIGER, qilin_head, tiger_head

BRONZE='220f20 471c1e 7b351e ac581b d99329 ffce58 fff9bf'.split()
SKYBLUE='12192b 162141 194679 2887b2 66c1d8 b1f2ed ffffea'.split()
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


SILVER='171423 342b43 55546a 898a97 bdc1be e9e5d4 fffae0'.split()
SENIOR='171421 3b3749 6b6370 aeadac d4d3c8 eeeede ffffe5'.split()
AGE='331327 692431 a4453d c76849 e8885f f9c687 ffebaf'.split()


def preceptor_helm(s,t=SILVER,g=GOLD,stone=LAPIS):
    """A bronze crest with two cloud hooks and a stacked thunder tablet."""
    p,l=s.p,s.l
    s.mat=MAIL
    p(t[1],'-50 -12 -49 -24 -40 -34 -36 -48 -24 -55 16 -59 26 -52 37 -44 44 -29 51 -19 45 -11 27 -18 13 -21 0 -18 -25 -18',INK,2)
    p(t[3],'-44 -26 -37 -36 -28 -51 -12 -54 18 -55 28 -48 35 -39 44 -29 47 -17 24 -23 4 -23 -18 -24 -32 -21')
    p(t[4],'-37 -34 -27 -46 -18 -48 -29 -39 -15 -45 -17 -31 10 -30')
    p(t[5],'-32 -38 -26 -45 -12 -49 -21 -43 -19 -38')
    l(t[6],'-20 -52 -6 -55 16 -55')
    p(t[2],'13 -47 29 -43 33 -36 28 -40 36 -29 27 -34')
    for q in (-1,1):
        with s.at(0,0,sign=q):
            s.mat=GILT
            p(g[2],'16 -34 31 -44 32 -49 26 -47 26 -52 41 -51 48 -47 42 -39 36 -31 46 -29 54 -38 55 -28 49 -20 43 -17 27 -27',g[0],2)
            p(g[4],'18 -32 35 -43 33 -50 43 -47 42 -42 35 -37 33 -29 50 -29 53 -34 52 -26 42 -22 27 -29')
            l(g[6],'29 -49 39 -49 44 -47 46 -43')
            l(g[6],'20 -31 36 -42 35 -45')
            l(g[1],'32 -33 40 -42 37 -46')
            s.rim((g[0],g[3],g[6]),'7 -26 39 -17 46 -9 43 2',6)
            s.bead(31,-21,6,g)
            s.bead(31,-21,4,stone)
    s.mat=GILT
    p(g[2],'-11 -27 -21 -43 -7 -50 -7 -57 -15 -59 -4 -65 4 -65 14 -57 6 -58 8 -50 22 -42 9 -29',g[0])
    p(g[4],'-14 -43 -6 -49 -2 -60 3 -58 3 -48 18 -42 8 -32')
    l(g[6],'-19 -42 -6 -50 0 -63 10 -57')
    s.bead(0,-39,12,g)
    s.bead(0,-39,8,stone)
    s.bead(0,-39,4,t)


def judge(s,t=SILVER,f=AGE,*,fulminate=False,twilight=False):
    """Commanding older face and full beard, anchored by the eyes at (0,0)."""
    p,l=s.p,s.l
    s.mat=FACE
    p(f[1],'-40 -8 Q -42 -41 -8 -48 Q 37 -54 41 -12 39 15 29 35 17 48 -10 50 -33 36 -41 4',INK,2)
    p(f[3],'-34 -14 -25 -37 12 -40 32 -28 38 9 27 32 16 43 -11 45 -31 29')
    p(f[4],'-25 -23 -10 -33 19 -32 34 -18 35 3 28 16 24 28 11 40 -4 38 -21 30 -27 12')
    p(f[5],'-16 -24 7 -31 31 -20 26 -5 32 4 25 21 17 31 -7 24 -18 13 -17 1')
    for q in (-1,1):
        with s.at(0,0,sign=q):
            s.mat=FACE
            p(f[2],'5 -1 16 -10 33 -9 31 -3 19 6 11 7')
            p(f[3],'9 2 28 -6 33 -3 25 5 13 7')
            p(f[6],'12 8 22 7 29 3 29 6 24 15 17 14')
            p(f[2],'9 14 13 13 24 22 14 32 16 26 19 24')
            p(f[4],'14 14 19 14 25 23 23 23')
            p(f[3],'35 2 Q 46 -11 47 4 42 16 32 21 31 13',f[0])
            l(f[5],'38 3 42 1 45 5')
            l(f[1],'40 6 41 10 36 15')
            p(INK,'5 3 16 -1 24 -6 33 -5 26 4 15 6')
            p(IVORY[6],'8 3 18 -1 28 -3 23 3 17 5')
            s.o(INK,16,2,4,4)
            l(GOLD[4],'14 4 17 5 20 3')
            s.dot(f[6],14,1)
            l(INK,'9 0 18 -2 28 -5',2)
            l(f[1],'6 2 12 6 19 8')
            l(f[2],'20 8 26 5 30 4')
            l(f[1],'21 9 30 7')
            l(f[2],'28 2 35 -2')
            l(f[3],'16 12 24 12')
            # Moth-white eyebrows divided into three distinct points.
            s.mat=FUR
            p(t[1],'2 -4 9 -8 19 -15 27 -14 41 -21 36 -12 44 -11 34 -6 19 -5 9 -1',t[0],2)
            p(t[4],'4 -4 18 -12 29 -12 39 -18 34 -11 40 -10 21 -7 16 -8')
            p(t[6],'5 -4 20 -12 24 -11 20 -9 36 -12 30 -10 18 -9')
            l(t[4],'31 -13 40 -18 38 -16')
            l(t[1],'5 -6 9 -11')
            if fulminate:
                s.mat=RAY
                p(LAPIS[5],'8 3 26 -3 22 2 15 4')
                l(LAPIS[6],'9 2 23 0 34 0',2)
            if twilight:
                l(t[3],'18 -9 30 -10')
    s.mat=FACE
    p(f[3],'-5 -3 -3 5 -9 13 -4 17 4 18 11 12 6 10 5 -2',f[1])
    p(f[4],'-3 0 2 0 8 11 1 16 -3 14 -2 7')
    p(f[6],'0 2 3 5 5 12 0 14 -2 12')
    l(f[0],'-10 14 -6 13 -3 15')
    l(f[0],'4 15 7 13 10 14')
    if not fulminate:
        l(f[2],'-26 -18 -11 -16 21 -19')
        l(f[2],'-24 -23 -3 -21 24 -23')
    # Chin shadow and split lower beard. The moustache parts above the mouth.
    s.mat=FUR
    p(t[0],'-39 -7 -31 10 -19 23 -10 31 13 29 34 9 38 -6 45 25 42 22 47 34 40 31 39 51 32 48 31 60 26 55 23 77 16 71 7 86 0 79 -6 87 -18 72 -26 77 -24 58 -39 64 -35 45 -48 46 -39 36 -48 37',INK,2)
    for q in [-1,1]:
        with s.at(0,0,sign=q):
            p(t[2],'0 38 29 21 37 7 43 28 36 24 40 38 33 33 36 47 26 40 29 56 22 50 19 61 16 55 17 68 10 62 3 75')
            p(t[4],'8 37 28 29 37 12 37 25 33 21 30 34 28 30 31 43 27 36 23 44 19 41 21 56 15 48 13 55 11 46')
            p(t[5],'14 40 27 28 31 22 30 31 26 29 21 37 17 35')
            l(t[6],'34 12 31 25 27 27')
            l(t[4],'8 63 6 72 6 81')
            l(t[3],'18 51 16 60 18 72')
            p(t[0],'-1 22 5 17 15 18 25 25 39 31 50 27 45 36 31 38 37 42 23 39 9 28 -1 27',INK)
            p(t[3],'2 21 13 19 26 27 35 32 47 30 41 35 27 35 21 32 25 36 12 26 6 25')
            p(t[5],'5 21 13 20 25 29 20 27 24 32 13 24')
            l(t[6],'14 20 27 29 34 32 39 32')
    p(t[2],'-14 33 0 36 11 31 6 47 12 46 2 65 -7 52 -9 54 -8 45')
    p(t[5],'-10 34 1 39 7 35 2 47 6 45 0 56 -4 48 -3 43')
    p(f[1],'-10 28 0 25 12 27 9 33 -6 33')
    l(f[4],'-6 30 1 28 8 29')
    l(f[6],'-4 31 3 31')
    if fulminate:
        p(INK,'-11 29 -6 25 0 24 10 27 13 34 9 38 -7 36')
        p(CARMINE[4],'-5 34 0 31 7 34 9 37 -3 35')
        l(IVORY[6],'-8 28 0 26 8 28',2)


def lightning(s,x,y,k=1,a=0,t=STORM):
    with s.at(x,y,k,a):
        s.rim((t[1],t[3],t[5]),'-10 -36 -8 -24 -5 -28 0 -11 -6 -15 8 11 7 0 17 31 8 18 13 34',6)
        s.l(t[6],'-10 -36 -8 -24 -5 -28 0 -11 -6 -15 8 11 7 0 17 31 8 18 13 34')


def thunder_eye(s,x=0,y=-17,k=1,*,open_=False):
    with s.at(x,y,k):
        p,l=s.p,s.l
        s.mat=GILT
        p(GOLD[2],'-12 -7 -7 -4 0 -17 6 -6 12 -8 6 3 0 13 -9 0',GOLD[0])
        p(GOLD[5],'-10 -5 -4 -3 0 -14 3 -6 6 -1 0 10')
        p(INK,'0 -11 4 -2 0 8 -5 -1')
        if open_:
            s.mat=RAY
            p(LAPIS[5],'0 -9 3 -2 0 6 -4 -1')
            l('ffffff','0 -7 0 3',2)
            spark(s,0,0,LAPIS[6],5)
        else:
            l(CARMINE[4],'0 -6 0 4')
            s.dot(IVORY[5],0,0)


def wen_zhong():
    s=Scroll(909,['e3fcf5','72d4d5','386991','262749','13132a'],(110,83),124)
    p,l=s.p,s.l
    aureole(s,113,82,73,['002643','2c6769','82d6db','fff9cf'],8)
    s.flecks([GOLD[4],STORM[6]],94,dx=-2,dy=1)
    s.mat=SKY
    for x,y,k,a in [(25,51,1.43,.9),(164,63,1.7,.79),(19,109,1.03,.5)]:
        lightning(s,x,y,k,a)
    s.mat=SILK
    p(NIGHT[1],'0 71 Q 45 107 105 77 139 112 190 95 205 231 -9 232',INK,2)
    p(NIGHT[3],'2 88 Q 43 107 79 90 20 135 39 115 3 126')
    p(NIGHT[5],'1 79 25 91 57 96 29 99 11 94')
    scales(s,98,145,1.03,-.11,STEEL,GOLD)
    s.mat=FACE
    p(AGE[2],'71 80 123 85 113 126 78 131 57 103',INK)
    with s.at(3,5,.945,.03):
        face(s,AGE,STORM,SILVER,bold=True,grim=True,wrinkles=True)
        tresses(s,SENIOR,knot=False,flowing=False)
        beard(s,SENIOR,long=True)
        s.mat=FUR
        p(SILVER[3],'84 56 97 60 112 67 120 73 109 71 97 68 88 66 93 65',INK)
        p(SILVER[6],'86 58 115 70 101 67 94 63 97 64')
        p(SILVER[5],'128 72 136 64 145 60 143 66 134 69',INK)
        l(SILVER[2],'100 88 109 87')
        for i in range(3):
            tuft(s,(75,43+i*13),(11-i*7,26+i*28),11,-14+i*6,t=SILVER)
        tuft(s,(73,79),(54,123),11,-9,t=SILVER)
        tuft(s,(89,103),(66,124),9,-6,t=SILVER)
        p(SILVER[4],'85 108 Q 98 121 110 125 102 126 115 141 109 136 99 129 102 137 88 122')
        p(SILVER[6],'90 113 100 120 95 119 99 128 93 125')
        p(SILVER[4],'124 111 129 123 121 146 125 126 119 132')
        p(SILVER[5],'117 127 Q 128 152 99 169 108 164 96 169 114 150')
        l(SILVER[6],'116 139 117 147 112 157 104 164')
        l(SILVER[5],'87 96 98 103 109 98 116 97',2)
        l(SILVER[6],'129 98 135 103 142 102')
        with s.at(94,65,.92,-.06):
            preceptor_helm(s,IRONGREY,BRONZE,LAPIS)
        thunder_eye(s,121,60,.74)
        s.bead(78,95,4)
    s.mat=SILK
    p(NIGHT[1],'91 144 Q 134 177 191 132 193 156 182 173 107 181',INK,2)
    p(NIGHT[3],'121 163 168 148 185 141 169 164 179 157 178 164 135 166')
    p(NIGHT[2],'102 139 129 142 123 153 137 149 119 166 92 165')
    l(NIGHT[5],'132 152 155 147 169 139')
    s.rim((GOLD[1],GOLD[4]),'113 168 147 160 162 155 182 137',4)
    s.bead(119,152,7)
    s.bead(119,152,4,STORM)
    s.mat=FUR
    p(SENIOR[2],'89 127 Q 108 152 97 168 89 184 94 161 79 176 92 154')
    p(SENIOR[4],'95 140 103 147 96 163 97 153 89 163')
    l(SENIOR[5],'95 141 99 147 96 155')
    s.relief=True
    # Overlapping paired metal whips with distinct cords.
    p(NIGHT[2],'138 188 166 170 192 160 194 215 177 224 145 206',INK,2)
    p(NIGHT[4],'179 176 197 167 183 190 185 184 191 193 171 191')
    vambrace(s,176,207,.962,-2.68,1,MOON,IRONGREY)
    with s.at(127,181,1):
        segmented_whip(s,0,0,1,.54,MOON,BRONZE,CARMINE)
        fist(s,0,0,1,-1.03,1,AGE)
    vambrace(s,12,198,1.19,-.28,1,GOLD,LAC)
    segmented_whip(s,72,181,1.19,-.435,IRONGREY,GOLD,STORM)
    fist(s,72,181,1.05,-2.006,1,AGE)
    s.mat=RAY
    for x,y,k,a in [(40,107,.92,-.07),(164,141,.82,.83),(46,202,.66,1.79)]:
        lightning(s,x,y,k,a)
    for x,y in [(112,75),(96,23),(59,152),(146,162),(19,63)]:
        spark(s,x,y,STORM[6],4)
    return s.finish(909)


def thunder_aegis(s,x,y,k=1,a=0,t=STORM,g=GOLD):
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        p(t[1],'-68 11 -62 -18 -26 -31 5 -11 47 -29 64 -14 76 1 69 51 57 82 -63 97 -71 60',INK,2)
        for i in range(4):
            s.rim((t[0],t[2],t[4]),[(-55,25+i*12),(-18,30+i*12),(0,38+i*12),(44,28+i*12),(55,20+i*12)],10)
        for q in [-1,1]:
            with s.at(0,0,sign=q):
                s.mat=MAIL
                p(t[2],'21 -22 49 -44 71 -41 79 -50 85 -14 74 -2 80 5 68 11 76 18 60 27 40 15',INK,2)
                p(t[3],'24 -18 52 -40 75 -40 80 -24 71 -15 56 -6 48 1')
                p(t[4],'31 -19 53 -37 67 -37 55 -34 59 -33 41 -20')
                l(t[6],'41 -27 52 -36 65 -38 75 -43')
                s.mat=GILT
                p(g[2],'34 -21 44 -36 52 -35 54 -52 64 -36 87 -53 78 -24 70 -21 77 -24 67 -10 64 -13 63 -5 52 -17',g[0],2)
                p(g[4],'40 -23 44 -31 53 -34 54 -47 63 -29 80 -46 74 -28 65 -24 61 -15')
                l(g[6],'45 -34 52 -35 56 -43 60 -35')
                l(g[6],'69 -37 84 -50 82 -44')
                s.rim((g[0],g[3],g[6]),'22 -23 54 9 78 -1',7)
                s.rim((g[1],g[4]),'28 -4 54 15 78 4',5)
                s.rim((g[1],g[4]),'31 4 56 24 76 16',4)
                lion(s,42,-11,1.35,-.19,g,t)
                s.bead(65,14,6,SKYBLUE)
                for i in range(3):
                    s.bead(18+i*7,28-i*4,4,g)
        s.rim((g[0],g[3],g[6]),'-54 35 -23 51 0 58 35 48 57 32',10)
        lion(s,0,59,1.21,.04,g,t)


def wen_zhong_awakened():
    s=Scroll(910,['ffffca','53b5dc','2341a0','262257','0a0c1d'],(98,65),124)
    p,l=s.p,s.l
    s.mat=SKY
    for x,y,k,a in [(60,54,1.6,-1.6),(29,101,2.4,.83),(165,60,1.69,.16),(116,78,.99,1.5)]:
        lightning(s,x,y,k,a)
    for j in range(4):
        s.o(None,97,72,60+j*5,edge=[STORM[6],GOLD[5],STORM[4],STORM[6]][j])
    s.flecks([STORM[6],LAPIS[5],GOLD[4]],118,dx=2,dy=-2)
    # Thunder drum constellation, seven seals struck at once.
    for i in range(7):
        x,y=polar(96,75,i*math.tau/7,68)
        s.o(LAC[1],x,y,16,edge=GOLD[3],w=3)
        s.o(LAC[4],x,y,12,edge=LAPIS[5],w=2)
        with s.at(x,y,.3,i*.75):
            lightning(s,0,0)
    s.mat=SILK
    p(LAC[1],'0 61 47 87 123 85 178 60 206 42 187 226 -4 233',INK)
    p(LAC[3],'71 86 13 74 47 103 0 81 7 117')
    p(LAC[4],'144 82 193 43 175 79 127 103')
    thunder_aegis(s,98,142,1,.01,LAC,GOLD)
    # Hair in the wind stretches out behind the silver-bearded thunder judge.
    for q in [-1,1]:
        with s.at(96,88,sign=q):
            for j in range(4):
                tuft(s,(32,-34+j*12),(91-j*3,-56+20*j),13-j,-18+j*3,t=SILVER)
            s.mat=FUR
            p(SILVER[5],'25 -18 Q 71 -22 93 -41 85 -18 67 -19 78 -16 53 -10 36 1')
            p(SILVER[6],'48 -14 73 -21 64 -17 74 -16')
            s.rim((GOLD[0],GOLD[3],GOLD[6]),'32 -23 53 -33 60 -25 44 -11',5)
    with s.at(92,73,1.00,-.086):
        judge(s,SILVER,AGE,fulminate=True)
        # The slate cap splits into an open crown bearing a storm jewel.
        for q in [-1,1]:
            with s.at(0,0,sign=q):
                s.mat=FUR
                p(SILVER[2],'0 -20 16 -49 35 -30 46 -22 31 -22 15 -22')
                p(SILVER[5],'11 -24 18 -46 25 -33 21 -41 33 -25')
                p(SILVER[6],'10 -24 19 -42 20 -31 17 -36')
                s.mat=GILT
                p(GOLD[2],'7 -19 15 -31 32 -49 41 -64 38 -42 65 -52 44 -33 55 -34 31 -18 28 -24 25 -20 14 -24',INK,2)
                p(GOLD[4],'13 -21 22 -33 35 -52 39 -58 34 -38 58 -47 39 -33 41 -28 34 -30 27 -23')
                p(GOLD[5],'18 -25 31 -44 26 -32 35 -35 31 -29')
                l(GOLD[6],'27 -42 40 -60 37 -47')
                l(GOLD[6],'39 -40 59 -49')
                s.bead(32,-32,7,GOLD)
                s.bead(32,-32,5,LAPIS)
        p(GOLD[2],'-11 -24 -16 -39 -8 -53 -15 -51 -2 -68 0 -52 8 -63 7 -43 15 -49 16 -35 7 -24',GOLD[0],2)
        p(GOLD[5],'-8 -29 -14 -39 -4 -55 0 -47 6 -59 3 -38 14 -45 6 -27')
        s.bead(0,-36,11)
        s.bead(0,-36,7,LAPIS)
        thunder_eye(s,0,-14,1,open_=True)
    s.relief=True
    # Both whips flash on the two outer rails. The black qilin emerges below.
    for q in [-1,1]:
        with s.at(96,170,sign=q):
            s.mat=MAIL
            p(LAC[1],'39 -17 64 -24 79 -15 83 42 64 56 41 22',INK)
            vambrace(s,69,35,.85,-1.95,1,GOLD,LAC)
            segmented_whip(s,54,-3,.94,.249,STORM if q>0 else LAPIS,GOLD,LAPIS)
            fist(s,54,-3,.95,-1.32,1,AGE)
            s.mat=RAY
            lightning(s,76,-55,.88,-.23)
            lightning(s,78,21,.63,-.22)
    s.mat=FUR
    p(LAC[1],'26 203 64 162 112 143 128 163 104 225 44 225',INK)
    for j in range(3):
        tuft(s,(72+j*8,169+j*8),(5+j*16,216+j*3),12,-17,t=LAC)
    qilin_head(s,116,190,1.56,-.04)
    s.mat=GILT
    s.rim((GOLD[1],GOLD[4],GOLD[6]),'56 190 61 204 81 223',8)
    s.bead(66,210,8,LAPIS)
    s.mat=RAY
    for x,y,r in [(84,60,3),(106,112,5),(68,172,6),(166,80,7),(23,99,5)]:
        spark(s,x,y,STORM[6],r)
    return s.finish(910)


def boss_wenzhong():
    """The campaign guardian bars the pass with a crossed pair of gold whips."""
    s=Scroll(1241,['c5a7ee','685ecb','1a255c','0a0d21'],(91,71),123)
    p,l=s.p,s.l
    aureole(s,91,85,77,['39264d','643293','a583e7','fad3ff'])
    # Heavy rain cuts through the ring-shaped thundercloud.
    s.mat=SKY
    s.flecks([STORM[4],STORM[5],NIMBUS[3]],119,dx=-3,dy=4)
    for i in range(3):
        with s.at(93,85,.98,i*math.tau/3):
            s.rim((STORM[2],STORM[4],STORM[6]),'-89 12 -67 -49 -66 -25 -44 -67 12 -84 5 -89 32 -74',5)
    s.mat=SILK
    p(NIMBUS[1],'-8 90 53 101 118 65 Q 148 123 205 77 195 230 -7 230',INK)
    p(NIMBUS[3],'116 126 139 97 163 109 204 88 172 119 173 107 147 128')
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'143 99 177 106 193 92',5)
    thunder_aegis(s,101,147,1.08,.27,STORM,SILVER)
    # Swept, pointed silver helmet and a long side lock. The brows and
    # violet mantle are darker than either recruitable form.
    with s.at(195,23,1.081,.168,-1):
        face(s,AGE,STORM,NIMBUS,bold=True,grim=True,wrinkles=True)
        tresses(s,NIMBUS,flowing=False)
        beard(s,SENIOR,long=True)
        for i in range(3):
            tuft(s,(77,64+i*6),(17+i*4,26+i*31),11,-6+i*5,t=SILVER)
        p(NIMBUS[4],'87 57 103 64 117 73 106 72 97 66 92 67',INK)
        p(NIMBUS[6],'87 58 104 65 109 69 98 65')
        l(NIMBUS[6],'129 73 138 66 143 65',3)
        s.mat=MAIL
        p(STORM[1],'46 60 54 29 85 7 119 11 139 43 141 54 131 53 122 48 89 59 76 78',INK,2)
        p(STORM[2],'53 54 58 27 86 11 116 13 132 36 111 34 106 38 97 27 91 32 91 38')
        p(STORM[3],'65 28 86 14 102 16 91 19 82 27 81 22 62 42')
        l(STORM[5],'63 35 69 23 90 10 106 11')
        s.rim((INK,SILVER[3],SILVER[6]),'47 66 92 47 126 39 141 53',9)
        p(SILVER[2],'65 67 31 49 14 31 27 36 7 9 33 19 40 28 34 13 48 17 59 33 73 41 89 45',INK,2)
        p(SILVER[5],'23 37 43 40 13 13 31 21 51 34 43 21 63 38 52 30 72 45 74 54 63 52 78 61 52 52 56 63')
        l(SILVER[6],'20 17 34 25 43 36')
        l(SILVER[6],'42 36 33 39 53 45')
        p(LAC[2],'51 73 72 64 69 79 67 99 89 114 75 119 51 106 64 106 43 91',INK,2)
        p(LAC[4],'62 78 65 92 75 105 67 104 70 112 53 98 61 99 56 93')
        s.rim((GOLD[0],GOLD[3],GOLD[6]),'66 61 58 78 49 85 62 84 62 89 85 111',6)
        lion(s,67,57,1.06,-.27,SILVER,STORM)
        s.bead(69,79,6,STORM)
        p(GOLD[2],'108 40 104 20 112 8 117 21 132 4 130 25 143 12 138 37 130 45',GOLD[0])
        p(GOLD[5],'112 36 108 21 112 13 116 25 129 11 127 29 138 18 132 36')
        s.bead(123,34,10)
        s.bead(123,34,7,STORM)
        thunder_eye(s,122,58,.86,open_=True)
        s.mat=RAY
        l(STORM[5],'97 77 113 80 117 79',3)
        l(STORM[6],'98 77 114 79')
        l(STORM[6],'134 79 146 77',2)
        s.rim((LAC[2],STORM[4],STORM[6]),'134 79 153 76 166 66 156 76 181 74',5)
    s.mat=MAIL
    p(STORM[2],'76 144 109 128 129 131 145 154 129 178 93 181 68 160',INK,2)
    p(STORM[3],'83 144 111 134 121 133 125 138 112 137 106 153 99 145 87 151')
    s.rim((GOLD[1],GOLD[4],GOLD[6]),'71 144 99 157 143 136',6)
    s.rim((SILVER[1],SILVER[4],SILVER[6]),'75 166 101 172 142 151',5)
    lion(s,98,154,1.2,-.16,SILVER,STORM)
    s.bead(99,174,7,LAPIS)
    s.relief=True
    for q in [-1,1]:
        with s.at(96,192,sign=q):
            vambrace(s,72,25,.76,-2.53,1,SILVER,LAC)
            segmented_whip(s,35,-2,1.02,.46,BRONZE,SILVER,STORM)
            fist(s,35,-2,.995,-1.11,1,AGE)
            s.mat=RAY
            lightning(s,71,-76,.82,.46,STORM)
            lightning(s,28,18,.74,-1.12,LAC)
    return s.finish(1241)
