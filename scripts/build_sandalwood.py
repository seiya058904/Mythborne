"""A sutra, a pilgrim's staff, and the Buddha of Sandalwood Merit."""
import math

from build_celestials import open_hand
from build_gongbi import (
    CARMINE, FACE, FUR, GILT, GOLD, INK, IVORY, MAIL, MINT, RAY,
    SILK, SKY, Scroll, aureole, face, fist, spark, tassel,
)
from build_greatsage import dharma_wheel, lotus_petal, lotus_throne
from build_mercy import tranquil
from build_pilgrims import ENAMEL, POLISHED, TANGERINE, black_bead

VERMILION='301026 571125 881a20 b82720 e4432e f57740 ffd079'.split()
SANDAL='38152a 713043 984d49 c16c56 df9965 f8c184 ffe9ac'.split()
DAWN='2a1024 693140 ae4e49 cf7160 f0a578 ffce95 fff2c1'.split()
ULTRAMARINE='0e1025 151834 1c2752 273977 3d60a7 658fc9 abcfff'.split()
PARCHMENT='341c2d 704241 9a6955 b78b66 e1b777 fee7ab fffdd5'.split()


def staff(s,x,y,k=1,a=0,g=GOLD):
    """A central mani stone and nine separate bronze rings."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=GILT
        s.rim((INK,g[2],g[4]),'0 -57 0 189',12)
        l(g[6],'-3 -47 -3 189')
        l(g[3],'3 -34 3 186',2)
        s.rim((INK,g[3],g[6]),'0 -47 7 -38 5 -33 -4 -33 -7 -38 0 -47',6)
        s.o(None,0,0,21,34,edge=INK,w=8)
        s.o(None,0,0,21,34,edge=g[3],w=6)
        s.o(None,-1,0,21,34,edge=g[5],w=2)
        for xx,yy in [(-15,-23),(-22,-7),(-23,7),(-17,20),(15,-23),(22,-7),(23,7),(17,20),(8,32)]:
            s.o(None,xx,yy,9,5,edge=g[0],w=5)
            s.o(None,xx,yy,9,5,edge=g[4],w=3)
            l(g[6],[(xx-8,yy),(xx-3,yy-4),(xx+4,yy-4)])
        s.bead(0,0,16,g)
        s.bead(0,0,11,CARMINE)
        s.bead(0,0,5,g)
        s.bead(0,-56,6,g)
        s.bead(0,-56,3,CARMINE)
        for yy in [34,42,64,89,98,157,161]:
            s.rim((g[0],g[3],g[6]),[(-8,yy),(8,yy)],7)
        tassel(s,18,27,.951,-a-.13,VERMILION)


def crown(s,h=VERMILION,g=POLISHED):
    """Five Buddha tablets over a braided band, two white tails tied at the nape."""
    p,l=s.p,s.l
    s.mat=SILK
    p(h[1],'48 63 47 42 52 26 73 21 112 16 131 24 141 47 141 62 105 52 84 64 69 78',INK,2)
    p(h[3],'53 61 53 45 63 29 94 27 116 37 133 50 74 58')
    for i,(x,y,k,a) in enumerate([(57,51,.89,-.54),(77,40,.979,-.34),(100,35,1.108,-.11),(123,37,1,.11),(141,48,.86,.48)]):
        with s.at(x,y,k,a):
            s.mat=GILT
            p(g[2],'-12 6 -14 -9 -8 -16 -1 -31 6 -20 12 -12 14 1 8 7',INK,2)
            p(g[5],'-11 4 -12 -9 -6 -15 0 -26 11 -11 10 4')
            p(h[2],'-8 3 -9 -7 0 -21 9 -7 7 4')
            p(h[4],'-5 0 -6 -6 0 -17 5 -6 6 1')
            s.bead(0,-11,4,g)
            p(g[5],'-5 -1 -2 -7 2 -7 4 -3 7 -1 5 1 -7 1',g[1])
            l(g[6],'0 -6 -2 -3 2 -3')
            s.dot(g[6],0,-21)
    s.rim((g[0],g[3],g[5]),'48 67 74 53 95 45 121 45 143 55',11)
    for i in range(8):
        s.bead(55+i*12,62-17*math.sin(i*.37),3,GOLD)
    s.bead(105,46,10,GOLD)
    s.bead(105,46,6,ENAMEL)
    s.bead(64,64,8,g)
    s.bead(64,64,5,VERMILION)


def pilgrim(s,f=DAWN):
    p,l=s.p,s.l
    face(s,f,ENAMEL,ULTRAMARINE,smiles=False)
    s.mat=FACE
    p(f[5],'88 58 109 54 130 55 128 68 94 68')
    p(f[4],'84 63 90 56 97 52 103 52 95 57 90 68')
    p(f[6],'105 53 129 50 134 59 126 65 101 62')
    p(f[5],'129 61 135 56 139 65 132 69')
    p(f[4],'94 66 106 67 118 74 113 73 98 70')
    p(INK,'88 70 Q 99 57 117 71 114 72 104 68 97 67 91 71')
    p(INK,'129 70 136 64 141 64 139 67 134 67')
    p(f[5],'91 72 109 72 121 77 115 85 95 83')
    p(f[5],'126 73 137 69 139 78 133 81 129 83')
    p(f[4],'95 73 108 71 119 76 114 78 100 78')
    l(f[2],'105 75 116 77')
    p(INK,'91 73 101 76 115 77 117 78 104 81 98 79')
    l(f[4],'98 80 105 82 113 81')
    l(f[6],'101 83 111 82')
    p(INK,'129 77 136 75 140 72 136 77 132 79')
    p(f[5],'104 95 117 94 134 97 134 104 126 109 116 106')
    l(f[1],'110 98 116 100 122 99 131 100')
    l(f[3],'116 101 123 102 129 101')
    l(f[6],'119 105 126 105')
    s.o(CARMINE[3],122,63,3)
    s.o(CARMINE[5],121,62,1)
    p(f[3],'72 85 78 89 83 97 85 108 80 110 75 105',f[1])
    p(f[5],'75 96 79 97 83 104 79 107')
    s.mat=SILK
    p(IVORY[2],'47 54 67 60 71 103 53 146 32 170 10 168 28 148 39 106 53 77',INK,2)
    p(IVORY[4],'51 59 65 63 62 106 54 120 55 108 39 148 16 167 33 143 47 102 45 127 56 87')
    p(IVORY[6],'53 61 62 67 59 78 56 99 49 122 55 86')
    l(GOLD[2],'65 64 66 102 46 137')
    s.rim((GOLD[0],GOLD[4]),'51 89 64 97',5)
    crown(s)


def brocade(s,t=VERMILION,g=POLISHED):
    """Kāṣāya panels are joined by gold lines that follow the slope of the shoulder."""
    p,l=s.p,s.l
    s.mat=SILK
    p(TANGERINE[1],'9 224 35 152 70 110 118 114 166 135 183 189 202 231 96 225',INK,2)
    p(TANGERINE[3],'81 115 116 130 130 124 142 139 128 163 164 144 186 174 151 187 134 210 104 192')
    p(TANGERINE[5],'98 159 134 134 139 134 113 164 155 144 122 175')
    p(PARCHMENT[3],'68 101 98 112 118 107 136 123 114 163 96 174 63 115',INK,2)
    p(PARCHMENT[5],'71 106 98 114 125 119 99 156')
    p(PARCHMENT[6],'109 129 125 118 133 125 116 142')
    s.rim((INK,TANGERINE[3],TANGERINE[5]),'62 105 82 142 105 165 137 127',10)
    p(t[1],'-9 191 6 132 24 111 54 108 84 121 110 162 128 175 160 183 187 206 198 231 -11 231',INK,2)
    p(t[3],'1 197 14 132 32 117 59 115 83 135 101 167 134 195 163 201 181 222 99 215 65 192 74 209 8 222')
    p(t[4],'13 169 18 134 38 117 65 121 89 143 97 160 74 143 85 161 50 132 35 141 45 135 25 143')
    p(t[2],'18 198 28 169 43 158 50 165 43 168 82 197 116 216 68 204 88 216 51 206 33 178')
    s.rim((INK,g[3],g[6]),'-4 150 28 132 55 130 87 150 121 182 172 201',6)
    s.rim((INK,g[3],g[6]),'-5 183 29 170 60 169 84 182 99 202 126 225',6)
    for path in ['21 115 14 142 19 174 9 227','54 109 49 131 45 151 50 171 44 225','77 120 94 147 119 176 174 194','89 149 75 174 64 217 65 226','126 186 99 209 95 225']:
        s.rim((g[0],g[4]),path,4)
    for x,y in [(19,173),(49,131),(50,170),(85,151),(123,185),(15,139),(72,178)]:
        s.bead(x,y,4,g)
        s.bead(x,y,2,ENAMEL)


def scripture(s,x,y,k=1,a=0):
    """A tied scroll held close on the journey west."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        t=PARCHMENT
        s.mat=SILK
        p(t[3],'-41 -9 33 -10 41 -4 41 8 -40 9',INK,2)
        p(t[5],'-38 -7 35 -7 37 0 -38 5')
        l(t[6],'-35 -5 31 -5',2)
        s.o(t[5],38,-1,6,10,edge=INK)
        s.o(t[2],38,-1,3,6)
        for i in (-36,-30,-7,6,24):
            s.rim((INK,VERMILION[4]),[(i,-8),(i,9)],4)
        s.rim((GOLD[1],GOLD[5]),'-22 0 17 0',6)
        s.bead(0,0,6,GOLD)
        s.bead(0,0,4,CARMINE)


def tang_sanzang():
    s=Scroll(920,['ffffdb','ffdfa4','e9a463','964130','441935','150f26'],(90,78),131)
    p,l=s.p,s.l
    s.mat=SKY
    aureole(s,88,80,70,[SANDAL[2],SANDAL[4],GOLD[5],GOLD[6]],16)
    s.flecks([GOLD[5],IVORY[6],VERMILION[4]],160,(0,0,192,154),2,-2)
    brocade(s)
    s.mat=FACE
    p(DAWN[3],'71 85 110 101 115 124 98 144 78 121',INK)
    p(DAWN[5],'79 98 105 111 111 121 99 135')
    with s.at(-15,6,.978,.018):
        pilgrim(s)
    for i in range(12):
        a=.25+i*.22
        x,y=97+34*math.cos(a),111+56*math.sin(a)
        black_bead(s,x,y,5)
    s.bead(95,168,8,GOLD)
    s.bead(95,168,5,ENAMEL)
    s.relief=True
    staff(s,159,76,.882,.14)
    fist(s,145,175,1.024,1.72,1,DAWN)
    s.mat=SILK
    p(VERMILION[1],'3 220 20 207 46 181 93 192 128 182 157 187 182 219 195 229 3 231',INK,2)
    p(VERMILION[4],'77 199 106 201 145 187 153 192 165 203 136 198 110 207 131 204 143 211 107 217')
    s.rim((INK,GOLD[3],GOLD[5]),'124 194 137 184 152 191 163 208 170 222',8)
    scripture(s,65,192,1.021,.16)
    fist(s,48,190,.931,.16,1,DAWN)
    s.mat=SILK
    p(VERMILION[3],'8 223 29 205 58 204 86 215 124 215 142 227')
    p(VERMILION[5],'19 222 35 206 56 208 69 217 56 215 47 220')
    s.rim((INK,GOLD[3],GOLD[6]),'23 224 38 201 57 203 68 217 71 227',7)
    s.rim((INK,GOLD[3],GOLD[5]),'91 213 123 206 159 204',5)
    s.bead(63,208,6,GOLD)
    s.bead(63,208,4,ENAMEL)
    s.rim((INK,GOLD[3]),'170 151 166 171 186 190 192 186',5)
    l(TANGERINE[5],'158 164 165 171 180 179',3)
    for x,y in [(165,24),(129,83),(68,57),(34,160),(113,192)]:
        spark(s,x,y,IVORY[6],4)
    return s.finish(920)


def buddha(s,x,y,k=1,t=ULTRAMARINE,f=DAWN):
    """Rows of indigo curls and tall gold earrings frame the new, open gaze."""
    with s.at(x,y,k):
        p,l=s.p,s.l
        s.mat=FUR
        s.o(t[1],0,-11,42,42,INK,2)
        s.o(t[1],0,-43,24,22,INK,2)
        tranquil(s,f,shut=False,masculine=True)
        # A flatter, raised upper lid and the downward cast of the dark pupils.
        for q in (-1,1):
            with s.at(0,0,sign=q):
                s.mat=FACE
                p(f[5],'5 -13 15 -19 27 -15 26 -4 16 -8 10 -6')
                p(t[1],'5 -7 Q 17 -16 28 -10 19 -12 9 -6')
                l(t[2],'9 -7 16 -10 21 -10')
                p(f[4],'7 -1 16 -6 27 -2 23 1 10 2')
                p(t[0],'4 4 Q 16 -8 27 0 24 3 15 6 9 5')
                p(IVORY[6],'8 4 Q 12 -1 24 1 19 4 12 5')
                s.o(ENAMEL[0],15,2,3)
                s.o(ENAMEL[4],15,2,2)
                l(INK,'14 0 14 3')
                s.dot(IVORY[6],16,2)
                l(f[6],'9 7 18 7 21 6')
                s.mat=GILT
                p(GOLD[1],'33 10 38 20 36 31 31 35 26 32 25 22 29 19 30 26 33 29 35 25 32 17',INK)
                p(GOLD[4],'33 13 37 24 34 32 31 34 28 31 26 24 29 29 33 31 36 23')
                s.bead(34,15,6,GOLD)
                s.bead(34,15,4,ENAMEL)
                s.bead(31,35,4,GOLD)
        s.mat=FACE
        l(f[1],'-10 20 0 23 10 20')
        l(f[5],'-3 24 5 24')
        s.bead(0,-16,5,GOLD)
        s.bead(0,-16,3,CARMINE)
        s.mat=FUR
        for j,(y,n) in enumerate([(-57,3),(-50,4),(-42,6),(-35,8),(-28,9)]):
            for i in range(n):
                x=(i-(n-1)*.5)*9+math.sin(i+j)*.77
                with s.at(x,y+(x/12)**2*(1.22 if j>2 else .83)):
                    s.o(t[1],0,0,6,5,edge=INK)
                    s.o(t[3],-1,-1,4,3)
                    p(t[4],'-4 -2 -2 -4 1 -4 3 -2 -1 -2 -2 0 0 1')
                    l(t[5],'-4 -2 -2 -4 0 -4')
                    l(t[2],'3 -1 0 -1 0 1 2 1')
                    l(t[4],'-1 3 3 2')
        for q in [-1,1]:
            with s.at(0,0,sign=q):
                for i in range(3):
                    s.bead(37,-13+i*5,4,t)
        s.bead(0,-64,7,GOLD)
        s.bead(0,-64,4,ENAMEL)


def patra(s,x,y,k=1,t=ULTRAMARINE):
    p,l=s.p,s.l
    with s.at(x,y,k):
        s.mat=MAIL
        p(t[0],'-28 -11 -26 -3 -22 12 -13 20 14 20 24 9 27 -4 28 -11',INK,2)
        p(t[2],'-26 -9 -24 5 -17 12 -5 17 12 16 20 8 26 -9')
        p(t[4],'-24 -4 -19 6 -9 13 4 14 10 7 14 8 23 -3')
        p(t[5],'-14 -3 -20 0 -17 5 -10 8 -9 1')
        s.mat=GILT
        s.o(GOLD[3],0,-10,29,9,edge=INK,w=2)
        s.o(t[0],0,-11,25,6)
        s.o(ENAMEL[3],0,-10,23,4)
        s.o(ENAMEL[5],-3,-9,18,2)
        l(GOLD[6],'-22 -7 -13 -5 8 -4 20 -6',2)
        s.rim((GOLD[1],GOLD[4]),'-15 18 0 20 13 18',5)
        s.bead(1,7,7,GOLD)
        s.bead(1,7,4,ENAMEL)
        s.mat=RAY
        for i in range(-1,2):
            with s.at(i*11,-11,.81,.22*i):
                p(ENAMEL[4],'-1 -5 Q -5 -12 0 -29 4 -14 3 -9')
                l(IVORY[6],'1 -22 -1 -12 1 -7')
        spark(s,0,-14,IVORY[6],9)


def tang_sanzang_awakened():
    s=Scroll(921,['ffffda','ffd66a','d58c42','703728','221335','0e1025'],(94,70),132)
    p,l=s.p,s.l
    s.mat=SKY
    dharma_wheel(s,96,91,84)
    s.flecks([GOLD[6],SANDAL[6],ENAMEL[5]],171,(0,0,192,198),1,-4)
    for angle in range(18):
        with s.at(96,83,1,angle*math.tau/18):
            p(POLISHED[5],'-7 -49 0 -68 6 -50 0 -57')
            l(IVORY[6],'0 -63 0 -49')
    brocade(s,TANGERINE,GOLD)
    s.mat=SILK
    p(VERMILION[1],'12 222 63 171 107 134 157 113 175 125 199 178 199 229',INK,2)
    p(VERMILION[3],'27 212 105 157 152 119 166 124 191 165 173 166 187 177 148 175 116 196 138 195 95 224')
    p(VERMILION[4],'55 213 116 159 153 120 169 132 182 151 156 139 131 158 152 149 112 179')
    p(GOLD[5],'72 137 105 144 136 122 126 106 68 105',INK,2)
    p(PARCHMENT[6],'77 116 106 124 134 117 105 138 86 130')
    for path in ['38 221 99 169 161 123','91 228 149 174 187 151','136 125 162 172 175 221','91 152 122 199 135 225','56 190 76 220']:
        s.rim((INK,GOLD[3],GOLD[5]),path,6)
    s.rim((INK,GOLD[3],GOLD[6]),'19 207 64 157 110 130 142 108 166 117 189 144',10)
    buddha(s,96,87,1.083)
    for i in range(15):
        a=.12+i*.208
        black_bead(s,96+46*math.cos(a),118+54*math.sin(a),5,ENAMEL)
    s.bead(95,170,8,GOLD)
    s.bead(95,170,6,CARMINE)
    s.relief=True
    s.mat=SILK
    p(ENAMEL[1],'54 224 121 185 154 176 184 192 195 229',INK,2)
    p(ENAMEL[3],'79 219 129 186 163 186 147 196 178 194 173 211 196 221 141 215 155 205 130 208')
    s.rim((INK,GOLD[3],GOLD[6]),'93 212 142 186 164 183 192 201',8)
    open_hand(s,126,184,.965,.008,-1,SANDAL)
    patra(s,124,153,.911)
    s.rim((INK,GOLD[3],GOLD[5]),'150 203 144 205 128 216',8)
    s.bead(139,211,7,GOLD)
    s.bead(139,211,4,ENAMEL)
    lotus_throne(s,37,198,.985,GOLD)
    lotus_petal(s,41,196,.988,-.34,PARCHMENT)
    lotus_petal(s,41,196,.916,.36,PARCHMENT)
    lotus_petal(s,41,197,.841,.018,GOLD)
    s.bead(41,198,9,GOLD)
    s.bead(41,198,6,MINT)
    tassel(s,41,205,.781,-.06,CARMINE)
    for x,y in [(94,17),(120,117),(68,58),(44,180),(146,188),(77,155)]:
        spark(s,x,y,IVORY[6],4)
    return s.finish(921)
