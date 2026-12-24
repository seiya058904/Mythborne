"""The Taoist of the southern sea and the white-robed bodhisattva."""
import math

from build_gongbi import (
    CARMINE, FACE, FUR, GEM, GILT, GOLD, INK, IVORY, LAPIS, MINT, RAY, ROSE,
    SILK, SKY, Scroll, aureole, face, jade_vase, mudra, spark, tassel, tresses,
)
from build_celestials import chrysanthemum, open_hand, silk_robe
from build_greatsage import lotus_petal, lotus_throne

PEARL='241f38 47445d 786a76 af9895 dfc8ac fbe8c8 fffef4'.split()
SURF='111d32 133659 145c73 129793 37c697 8cefc5 e9ffe7'.split()
CLOUD='231935 383856 646985 94a7b9 bcd9df d9f0ec fffff2'.split()
INKBLUE='100f21 201b33 2d2840 544058 705776 b88684 e8b597'.split()
PALE='65293b 9e3d4a ce776f f0a58b ffc3a0 ffdfbf fff1da'.split()


def droplet(s,x,y,k=1):
    with s.at(x,y,k):
        p,l=s.p,s.l
        s.mat=GEM
        p(LAPIS[3], '0 -10 Q 3 -3 5 1 Q 6 6 1 8 Q -6 7 -5 1',LAPIS[0])
        p(SURF[4], '0 -8 Q 5 1 3 4 Q 1 8 -3 5 -3 1')
        p(SURF[5], '0 6 Q 4 3 3 1 5 4 2 6')
        l(SURF[6],'-1 -3 -3 1 -3 3',2)
        s.dot('ffffff',2,6)
        s.mat=RAY
        spark(s,-3,-1,CLOUD[6],3)


def sea_silk(s,x,y,k=1,a=0,q=1,t=SURF):
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        s.mat=SILK
        p(t[1],'0 0 C -19 40 51 6 66 47 Q 79 72 52 86 31 80 Q 60 72 46 61 10 43 -9 42 -13 22 -11 8',t[0],2)
        p(t[3],'-9 17 Q -11 38 26 37 Q 65 41 60 65 Q 78 47 45 30 23 25 17 29 7 24 -3 26')
        p(t[4],'11 31 Q 43 28 58 42 46 40 52 47 39 36 20 34')
        p(t[5],'51 77 61 68 56 61 55 69 43 77')
        l(t[6],'15 29 Q 44 28 56 37')
        l(GOLD[4],'-5 27 Q 13 42 29 39 44 43 53 51')
        l(t[4],'49 72 55 61 43 55')


def guanyin():
    s=Scroll(413,['fffdd4','b4e2b6','437c7c','224562','130f30'],(87,80),131)
    p,l=s.p,s.l
    aureole(s,88,76,69,['113545','176680','8ec6b0','ffffd0'])
    s.flecks([SURF[6],MINT[5],GOLD[6]],99,dx=0,dy=2)
    s.mat=SKY
    for i in range(4):
        with s.at(20,80+i*24,angle=-.37):
            p(SURF[i%3+1],'-50 -10 Q -10 6 10 0 86 42 118 28 174 54 170 90 -40 83')
            l(SURF[4],'-24 -6 11 0 19 -2 28 0')
            l(SURF[5],'-4 1 8 2 21 0')
    # The first mantle is kingfisher blue. Two loose gauze panels trail
    # behind the shoulders, attached to a high, uncovered chignon.
    s.mat=SILK
    p(SURF[1],'78 24 Q 115 24 140 78 Q 152 116 209 92 Q 198 117 138 126 135 174 51 160 21 124 Q 57 92 54 54',INK,2)
    p(SURF[3],'106 37 Q 139 58 140 91 Q 157 113 197 103 Q 158 126 133 115')
    p(SURF[5],'121 60 Q 136 108 183 109 Q 146 119 139 105')
    l(GOLD[5],'136 113 Q 171 121 201 100')
    sea_silk(s,131,72,.94,-.17,1,CLOUD)
    s.mat=FUR
    p(INKBLUE[1],'85 42 135 57 127 81 151 128 162 170 127 136 124 156 96 137 59 126',INK)
    with s.at(190,6,.97,0,-1):
        silk_robe(s,SURF,CLOUD)
    s.mat=FACE
    p(PALE[2],'78 85 118 93 122 105 91 136 75 128',INK)
    p(PALE[4],'86 90 114 96 112 106 91 128 81 125')
    p(PALE[5],'88 96 112 104 96 119 90 117')
    s.mat=GILT
    s.rim((GOLD[0],GOLD[4],GOLD[6]),'74 107 Q 92 157 122 105',5)
    for i in range(-3,4):
        s.bead(96+i*7,134-i*i*2,3,CLOUD if i%2 else GOLD)
    s.bead(97,134,7,GOLD)
    s.bead(97,134,5,MINT)
    # Hair pin, pearl net and the small red urna remain visible at 77px.
    s.mat=FUR
    s.o(INKBLUE[0],93,33,22,25,INK,2)
    s.o(INKBLUE[1],95,30,17,19)
    s.o(INKBLUE[2],99,26,11,15)
    p(INKBLUE[3],'88 11 78 24 84 31 83 23 92 14')
    l(INKBLUE[4],'80 20 90 12 103 16')
    with s.at(185,8,.94,.009,-1):
        face(s,PALE,MINT,INKBLUE,fine=True,smiles=True)
        tresses(s,INKBLUE,flowing=False)
        p(ROSE[2],'120 57 122 53 125 57 123 64',ROSE[0])
        l(ROSE[5],'122 57 122 60')
        l(INK,'135 79 143 74')
        p(INKBLUE[1], '77 55 Q 57 113 92 123 Q 65 101 87 56')
        l(INKBLUE[3],'71 64 Q 60 111 89 120')
        l(INKBLUE[4],'80 76 77 97')
        s.bead(75,94,4,GOLD)
        tassel(s,74,99,.69,-.23,SURF)
        s.mat=GILT
        s.rim((GOLD[1],GOLD[3],GOLD[6]),'54 32 89 28 107 35 128 30',6)
        s.rim((GOLD[1],GOLD[4]),'83 58 Q 90 41 123 40 140 50',4)
        for i in range(7):
            s.bead(86+i*7,54-i*2-(3 if i>2 else 0),3,CLOUD)
        s.bead(55,32,6,LAPIS)
        chrysanthemum(s,74,45,1.02,GOLD,MINT,8)
        lotus_petal(s,97,34,.72,-.73,CLOUD)
        lotus_petal(s,99,34,.93,-.0,SURF)
        lotus_petal(s,101,35,.65,.71,CLOUD)
        s.bead(100,32,7,MINT)
        s.bead(122,40,5)
        s.bead(122,46,3,CARMINE)
        for j,x in enumerate([59,68]):
            for i in range(6-j):
                s.bead(x-i,50+6*i,3,GOLD if i%2 else SURF)
            droplet(s,x-5,86-6*j,.6)
        s.mat=FUR
        p(INKBLUE[0],'69 80 Q 50 74 47 61 49 81 Q 41 112 20 103 Q 43 125 55 101 62 128 80 129 63 107')
        l(INKBLUE[3],'53 80 Q 54 112 30 107')
        l(INKBLUE[4],'50 102 45 108 38 110')
    s.mat=SILK
    p(SURF[2],'125 87 C 148 122 158 116 171 134 182 154 Q 164 145 142 135 136 122 125 119 131 108',SURF[0])
    p(SURF[4],'133 106 Q 153 118 167 131 151 123 161 136 145 129')
    l(GOLD[5],'132 99 140 113 160 123 171 136')
    # The branch on the bottle points inward toward the raised blessing hand.
    s.relief=True
    s.mat=SILK
    p(CLOUD[3],'-4 126 Q 17 153 55 129 77 138 62 160 60 184 100 213 83 224 -4 230',INK,2)
    p(CLOUD[5],'1 137 Q 47 154 70 135 57 165 61 191 77 216 49 201 48 173 29 189 31 164 8 158')
    p(CLOUD[6],'8 145 33 155 17 151 21 160 13 153')
    p(SURF[3],'-7 161 Q 35 148 55 192 73 224 -5 225')
    p(SURF[5],'1 166 Q 40 167 56 208 40 193 30 175')
    mudra(s,130,140,1.09,-.17,1,PALE)
    s.rim((GOLD[1],GOLD[4],GOLD[6]),'123 152 136 151 142 143',6)
    s.bead(133,151,5,MINT)
    sea_silk(s,119,154,.89,.5,1,CLOUD)
    with s.at(76,80,1.23,.045,-1):
        jade_vase(s)
    open_hand(s,43,183,.99,.26,-1,PALE)
    s.mat=SILK
    p(SURF[1],'45 198 67 180 93 203 112 222 100 229 32 224',INK,2)
    p(SURF[4],'51 201 67 188 94 216 76 208 82 215')
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'45 199 62 190 70 180',6)
    for i in range(3):
        s.bead(48+8*i,203-i*7,4,CLOUD)
    s.rim((GOLD[0],GOLD[4],GOLD[6]),'26 216 17 205 1 204',6)
    s.rim((SURF[1],SURF[5]),'3 209 16 212 27 226',6)
    l(SURF[6],'5 182 12 184 22 198')
    s.bead(9,203,5)
    s.bead(9,203,3,SURF)
    droplet(s,10,142,.69)
    droplet(s,126,104,.68)
    s.mat=RAY
    for x,y in [(94,29),(119,60),(144,138),(153,187),(36,145),(49,35)]:
        spark(s,x,y,CLOUD[6],5)
    return s.finish(413)


def tranquil(s,f=PALE,*,shut=True,masculine=False):
    """The long ear and low lids of a meditating figure. (0,0) bridges the eyes."""
    p,l=s.p,s.l
    s.mat=FACE
    width=37 if masculine else 33
    p(f[1],f'-{width} 0 Q -36 -48 -2 -47 Q 39 -48 {width} 2 Q 32 21 9 38 Q 0 44 -9 39 Q -34 26 -{width} 0',INK,2)
    p(f[3],'-32 -4 Q -30 -47 0 -45 Q 34 -44 33 -2 Q 31 20 6 38 -4 39 Q -27 25 -32 -4')
    p(f[4],'-26 -18 -21 -30 -2 -42 Q 32 -35 30 1 25 19 Q 11 39 1 39 Q -13 34 -26 13')
    p(f[5],'-20 -21 Q -6 -42 12 -34 30 -15 28 5 23 21 6 36 Q -2 37 -14 27 -21 18 -20 9 -9 6 -17 -6')
    p(f[6],'-14 -28 -3 -37 24 -23 25 -13 14 -16 0 -11 -18 -14')
    p(f[6],'4 14 22 9 27 5 22 19 10 27 3 23')
    p(f[4],'-27 5 -19 7 -14 14 -16 22 -11 25 -10 28 -23 19')
    p(f[3],'-3 0 -3 9 -7 13 -3 15 -2 12')
    p(f[6],'0 4 4 10 4 12 0 15 -2 12')
    l(f[2],'-4 14 -2 14 0 15 3 14 5 13')
    for q in (-1,1):
        with s.at(0,0,sign=q):
            p(f[3],'30 -5 Q 38 -12 38 -1 36 16 31 25 26 21',f[0],1)
            p(f[4],'33 2 36 -3 35 13 31 21 28 21')
            p(f[2],'32 0 36 -5 33 5')
            l(f[5],'31 14 29 19 32 19')
            p(f[4],'6 0 Q 14 -9 25 -5 28 1 24 5 14 1')
            p(f[3],'8 1 Q 19 -5 27 -4 22 1 12 4')
            l(f[2],'7 0 Q 17 -7 26 -4')
            if masculine:
                p(INKBLUE[0],'5 -8 15 -14 26 -13 30 -10 18 -11 9 -7')
            else:
                p(INKBLUE[1],'5 -9 Q 21 -20 30 -11 Q 19 -15 9 -7')
            if shut:
                p(INKBLUE[0],'6 3 Q 17 4 26 -1 24 2 29 1 Q 17 8 6 3')
                l(INKBLUE[1],'6 3 9 5 17 5')
                l(f[6],'7 6 13 7 18 7')
            else:
                p(INKBLUE[1],'6 2 Q 14 -4 26 -1 24 3 17 5 11 5')
                p(PEARL[6],'8 2 Q 13 -1 24 0 20 3 13 4')
                s.o(INKBLUE[0],15,2,3,3)
                l(GOLD[5],'14 4 16 4')
                s.dot(PEARL[6],14,1)
                l(INKBLUE[0],'12 -1 21 -2 27 -3')
            l(f[4],'17 10 21 8 25 8')
            l(f[3],'19 10 23 9')
            l(f[5],'14 8 17 7')
    p(f[3],'-9 20 1 21 9 19 4 25 -5 25')
    l(f[1],'-10 20 -5 22 0 21 6 21 9 20')
    if not masculine:
        p(ROSE[3],'-10 20 -5 21 -1 20 2 21 4 20 9 20 5 22 1 25 -4 24')
        l(ROSE[5],'-2 23 2 23')
    l(f[6],'-4 27 3 27 6 26')
    l(f[4],'-4 33 0 35 5 33')
    p(CARMINE[3],'-2 -14 0 -21 3 -13 1 -9 -1 -10',CARMINE[1])
    l(ROSE[5],'-1 -14 0 -17')


def veil(s,x,y,k=1):
    with s.at(x,y,k):
        p,l=s.p,s.l
        for sign in [-1,1]:
            with s.at(0,0,sign=sign):
                s.mat=SILK
                p(CLOUD[2],'-6 -59 Q 33 -76 52 -25 Q 64 4 61 26 Q 51 57 93 85 73 135 36 133 29 92 36 48 27 22 33 -15 5 -32',INK,2)
                p(CLOUD[4],'4 -57 Q 35 -61 51 -23 56 15 49 39 61 69 51 68 51 87 42 105 41 75 34 62 42 11 32 1 22 -37')
                p(CLOUD[5],'8 -58 Q 41 -58 53 -19 55 5 47 29 50 40 49 55 64 82 52 75 46 63 39 56 42 39 42 -16')
                p(CLOUD[6],'23 -49 Q 37 -49 47 -23 Q 55 -9 46 18 Q 49 -24 31 -27')
                p(CLOUD[6],'47 39 Q 56 67 72 77 53 78 42 63 43 54')
                l(CLOUD[6],'11 -55 28 -51 34 -46')
                l(CLOUD[5],'57 32 58 48 66 60')
                l(CLOUD[3],'37 43 38 22 42 14')
                s.mat=GILT
                s.rim((GOLD[1],GOLD[4],GOLD[6]),'0 -54 Q 49 -44 41 8 41 34 38 54 43 68 35 83',5)
                s.rim((GOLD[1],GOLD[4]),'42 51 53 73 64 79 82 88',4)
                l(PEARL[5],'52 76 64 83 77 88')
                for i in range(5):
                    s.bead(43+i*6,61+i*6,3)
        s.mat=FUR
        p(INKBLUE[0],'-35 8 Q -52 -41 -10 -55 0 -49 19 -51 Q 52 -29 34 8 29 -18 18 -27 Q 4 -27 0 -34 -16 -24 -28 -20',INK,2)
        p(INKBLUE[2],'-37 -11 Q -35 -34 -22 -39 -25 -32 -19 -33 -28 -18 -24 -26')
        p(INKBLUE[2],'9 -40 24 -39 36 -20 24 -27 16 -26')
        l(INKBLUE[3],'-31 -19 -27 -28 -13 -39')
        l(INKBLUE[3],'8 -34 23 -32 31 -23')
        s.mat=GILT
        for q in [-1,1]:
            with s.at(0,0,sign=q):
                s.rim((GOLD[1],GOLD[3],GOLD[6]),'0 -36 8 -33 29 -34 40 -45 38 -30 30 -26 17 -28',6)
                s.bead(25,-29,6)
                s.bead(25,-29,3,SURF)
                s.bead(36,-24,4)
                for j in range(5):
                    s.bead(36+j,-19+7*j,3,PEARL if j%2 else GOLD)
                chrysanthemum(s,39,11,.56,GOLD,CARMINE,6)
                droplet(s,38,27,.82)
                s.bead(38,36,3)
                lotus_petal(s,4,-36,.91,.73,PEARL)
        lotus_petal(s,0,-35,1.03,0,SURF)
        s.bead(0,-34,9)
        s.bead(0,-34,6,CARMINE)
        spark(s,-3,-37,IVORY[6],5)


def wish(s,x,y,k=1,a=0,q=1):
    """Raised palm, thumb touching the third finger in a ring."""
    with s.at(x,y,k,a,q):
        f=PALE
        s.mat=FACE
        p,l=s.p,s.l
        p(f[2],'-8 16 -11 6 -9 -4 -12 -17 -10 -21 -7 -18 -6 -10 -5 -26 -2 -28 0 -25 0 -10 2 -19 6 -22 10 -21 13 -17 11 -15 7 -16 5 -11 6 -6 9 -6 13 -13 17 -14 19 -11 13 -2 13 5 7 13 7 22 -6 22',f[0],2)
        p(f[4],'-6 17 -9 7 -6 -1 -9 -17 -7 -10 -4 -8 -4 -25 -2 -26 -1 -8 2 -7 4 -17 7 -20 11 -18 6 -18 3 -12 4 -4 8 -2 14 -12 17 -11 12 -3 12 4 4 13 6 19')
        p(f[5],'-4 10 -6 4 -7 -5 -4 -3 1 -7 4 1 9 -2 8 3 4 7 7 6 2 14 4 18 -2 17')
        l(f[6],'-3 -25 -2 -12 -4 -3')
        l(f[1],'-5 -6 -3 -1 -5 1')
        l(f[2],'1 -6 2 -2 6 2')
        l(f[1],'4 3 0 6 1 11')
        l(f[6],'5 8 10 4 11 1')
        s.mat=GILT
        s.rim((GOLD[0],GOLD[3],GOLD[6]),'-8 15 9 17',6)
        s.bead(2,17,4,MINT)
        s.bead(14,-14,3,GOLD)


def dew_flask(s,x,y,k=1,a=0):
    """A gilded porcelain gourd with a pear-shaped body and lotus stopper."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=GEM
        p(CLOUD[2],'-5 -36 6 -36 6 -23 C 10 -17 26 -11 18 9 Q 13 17 4 18 -9 18 Q -24 11 -17 -6 -6 -22',CLOUD[0],2)
        p(CLOUD[4],'-3 -35 4 -35 3 -21 Q 25 -8 13 9 4 16 -9 13 Q -20 7 -14 -6 -3 -21')
        p(CLOUD[5],'-3 -35 0 -36 1 -22 Q 20 -6 5 6 4 12 -8 11 -14 2 -12 -8 -3 -20')
        p(CLOUD[6],'-11 -7 -3 -19 4 -14 11 -3 5 2 0 -2 -9 4 -12 0')
        p(SURF[2],'-18 -3 -11 -9 -7 -8 -5 -3 0 -3 2 -8 9 -7 13 -2 17 -3 16 7 Q -2 22 -17 6',SURF[0])
        p(SURF[4],'-14 0 -11 -7 -7 -7 -6 0 -2 0 3 -7 10 -5 14 1 13 7 9 5 5 7 3 3 1 7 -5 8 -8 4 -10 6')
        l(SURF[6],'-12 2 -9 -5 -5 3 -3 2 3 -5 7 1 13 1')
        s.mat=GILT
        for y,r in [(-36,9),(-31,6),(-20,7),(13,13),(18,8),(20,12)]:
            s.rim((GOLD[0],GOLD[4],GOLD[6]),[(-r,y),(r,y)],5)
        s.bead(0,-12,4)
        s.bead(0,-12,2,CARMINE)
        s.bead(-5,0,4,CLOUD)
        s.mat=SILK
        s.rim((MINT[0],MINT[3]),'1 -37 Q 26 -69 31 -31',3)
        for x,y,a in [(7,-43,-.39),(15,-48,.25),(22,-47,-.67),(27,-45,.4),(29,-41,-.52),(31,-35,-.41)]:
            with s.at(x,y,.75,a):
                p(SURF[3], '0 0 3 4 1 12 -2 17 -2 4',MINT[1])
                l(SURF[6],'0 4 -1 12')
        droplet(s,32,-23,.53)
        spark(s,-8,-8,PEARL[6],5)


def guanyin_awakened():
    s=Scroll(414,['fffad9','f9cc81','bb776b','52426f','112140'],(96,71),134)
    p,l=s.p,s.l
    s.mat=SKY
    # A moon reflection and nine pointed leaves distinguish the white form.
    for i in range(18):
        angle=i*math.tau/18
        with s.at(96,80,angle=angle):
            p('953d43','0 -53 -11 -69 -5 -73 0 -89 9 -75 10 -72 10 -57',GOLD[5])
            p('e28f52','0 -62 -9 -67 0 -86 1 -75 6 -68')
            l('ffebb9','-5 -73 0 -84 4 -76')
    for r,c in [(67,'f7b149'),(65,'fff4af'),(62,'f7aa4d'),(57,'fff5ae'),(50,'ffffde')]:
        s.o(c,96,80,r)
    aureole(s,96,80,71,['8c4b40','ea7f37','ffe5ad','fffedb'],18)
    s.flecks([CLOUD[5],GOLD[6],ROSE[3]],93,dy=-3)
    for x,y,q in [(12,127,1),(179,117,-1)]:
        with s.at(x,y,sign=q):
            p('784269','-25 -16 15 -1 34 -9 63 -6 31 0 23 9 -21 4')
            p('f18e6a','-16 -10 26 1 15 4 1 0 -16 -2')
            l('fff1b7','-14 -15 17 -3 30 -6')
    s.mat=SILK
    p(CLOUD[2],'47 60 140 62 160 132 188 167 198 221 7 226 0 176 20 148 34 132',CLOUD[0],2)
    p(CLOUD[5],'31 113 92 101 144 116 176 155 189 206 7 211 34 154')
    p(PEARL[3],'61 92 119 103 130 148 105 192 79 197 54 156')
    s.mat=FACE
    p(PALE[3],'81 84 108 84 113 112 127 132 124 146 97 162 62 135 79 114',INK,2)
    p(PALE[4],'84 103 106 102 113 127 122 133 97 147 75 132 85 119')
    p(PALE[5],'94 106 104 106 113 128 91 126 89 119')
    for q in [-1,1]:
        with s.at(96,143,sign=q):
            s.mat=SILK
            p(CLOUD[3],'0 13 Q 28 -3 31 -45 49 -24 40 7 46 46 0 55 -4 53',CLOUD[0])
            p(CLOUD[5],'1 18 Q 28 5 35 -31 Q 44 -18 33 12 40 25 7 49 24 15 4 44')
            p(CLOUD[6],'9 22 Q 30 -6 33 -21 35 -14 32 -2 31 -5 20 21 34 8 24 32')
            s.rim((GOLD[0],GOLD[4],GOLD[6]),'-4 10 Q 28 -8 32 -42',6)
            s.rim((SURF[0],SURF[3]),'0 19 26 -5 33 -20',5)
            for i in range(8):
                a=i*math.pi/17
                s.bead(31*math.sin(a),7-28*(1-math.cos(a)),3,IVORY if i%2 else GOLD)
                s.bead(24*math.sin(a),-3-22*(1-math.cos(a)),3,SURF if i%3 else GOLD)
    s.bead(96,147,10)
    s.bead(96,147,7,CARMINE)
    tassel(s,96,160,.76,.02,ROSE)
    with s.at(96,74,1.035,.021):
        tranquil(s)
        veil(s,0,0)
    # Enfolding sleeves and vermilion silk stop short of the face.
    for q in [-1,1]:
        with s.at(96,154,sign=q):
            s.mat=SILK
            p(CLOUD[3],'32 3 Q 49 -21 69 -6 Q 94 9 101 55 78 68 8 55 22 22',INK,2)
            p(CLOUD[5],'37 0 Q 50 -14 73 -2 89 19 96 57 72 55 48 44 21 50')
            p(CLOUD[6],'52 -5 Q 80 -6 91 45 77 16 69 8 83 31 53 17 42 23')
            p(CLOUD[4],'56 21 74 40 86 44 78 53 46 37')
            s.rim((GOLD[1],GOLD[4],GOLD[6]),'55 -6 Q 79 8 84 36',6)
            l(CLOUD[6],'41 27 69 35 62 35')
    s.relief=True
    # The two hands never overlap the outline of the urn.
    wish(s,59,139,1.1,-.13)
    s.mat=SILK
    p(CLOUD[3],'49 159 Q 63 168 74 157 87 190 71 217 39 211 47 189 40 178',INK,2)
    p(CLOUD[6],'49 164 66 170 71 164 78 188 71 201 67 178 52 203')
    s.rim((GOLD[0],GOLD[4],GOLD[6]),'45 166 61 174 78 168',6)
    open_hand(s,139,185,.88,-.06,1,PALE)
    dew_flask(s,141,154,1.14,.05)
    s.mat=SILK
    sea_silk(s,59,183,1.31,-.28,1,ROSE)
    for x,y,k,a in [(23,114,.54,.18),(172,63,.81,.36),(29,91,.79,-.21),(177,172,.87,.48)]:
        lotus_petal(s,x,y,k,a,ROSE)
    s.mat=GEM
    for x,y,k,t in [(5,226,.95,CLOUD),(189,222,.9,CLOUD),(42,231,1.3,ROSE),(149,238,1.38,ROSE),(96,231,1.36,PEARL)]:
        lotus_throne(s,x,y,k,t)
    s.mat=RAY
    for x,y,r in [(32,94,5),(153,107,6),(48,162,4),(119,198,5),(33,197,5),(100,56,3),(110,205,7)]:
        spark(s,x,y,CLOUD[6],r)
    return s.finish(414)
