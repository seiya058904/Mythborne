"""Xingtian at Changyang. His neck opens into a plume, his chest looks back."""
from build_gongbi import (
    CARMINE, FACE, FLAME, GILT, GOLD, INK, IVORY, MAIL, RAY, SILK, SKY,
    Scroll, aureole, fist, plume, spark, vambrace,
)
from build_marshals_jie import BRONZE
from build_primordial import EMBER, STRATA, TRACE, stone, titan

COLD='09152e 132962 124889 0a8fab 14d4c3 8bffe9 f1ffff'.split()
OXIDE='1e1225 3c1e2a 692733 9f4032 c85a32 ec8d42 ffd984'.split()
RUST='200e1d 43101d 761521 b8241a e94318 ff8331 ffd958'.split()
STORM='0d1023 151936 262a47 374361 596e81 83adb6 fffbd7'.split()


def gan(s,x,y,k=1,a=0,t=OXIDE,g=BRONZE,f=FLAME):
    """The raised centre rib divides two confronting taotie scrolls."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=MAIL
        p(t[0],'-26 -25 -28 -37 -7 -35 0 -39 8 -35 27 -37 25 -25 34 -17 32 6 24 23 0 43 -16 33 -29 15 -33 -6 -33 -18',INK,2)
        p(t[2],'-22 -24 -25 -35 -7 -31 0 -35 8 -31 24 -34 22 -23 31 -15 30 10 18 27 0 39 -22 21 -29 5 -28 -17')
        p(t[1],'-22 -25 -10 -27 0 -22 13 -29 25 -24 24 6 19 22 0 34 -14 24 -25 10')
        for q in (-1,1):
            with s.at(0,0,sign=q):
                s.mat=GILT
                s.rim((g[0],g[4],g[6]),'0 40 17 28 27 15 31 -15 22 -23 25 -34 6 -31',6)
                s.rim((g[0],g[4],g[6]),'0 -15 8 -26 17 -26 21 -21 18 -15 13 -13 9 -17',7)
                p(g[3],'2 -5 11 -12 27 -12 22 -8 17 -9 3 0',INK)
                p(g[5],'5 -6 13 -11 24 -11 15 -10')
                s.mat=RAY
                p(f[3],'4 6 11 -3 22 -6 18 2 13 7',t[0])
                p(f[6],'9 5 15 -1 18 -2 16 3')
                s.mat=GILT
                s.rim((g[0],g[3],g[6]),'21 5 16 14 5 20 0 19',6)
                for xx,yy in [(24,-15),(27,1),(15,25)]:
                    s.bead(xx,yy,3,g)
        s.rim((g[0],g[4],g[6]),'0 -30 1 10',7)
        s.rim((g[0],g[3],g[6]),'-6 9 -2 12 5 10',6)
        p(f[1],'-16 14 -3 20 12 15 8 23 -1 27 -9 21',INK)
        p(g[5],'-8 20 -1 22 6 19 4 23 0 25 -5 23')
        s.bead(0,-31,8,g)
        s.bead(0,-31,5,f)


def qi(s,x,y,k=1,a=0,t=OXIDE,g=GOLD,f=FLAME):
    """Crescent battle-axe. The gilt cutting edge sits outside a bronze relief."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=MAIL
        s.rim((INK,t[1],t[3]),'-72 72 12 -12',15)
        s.rim((t[1],g[4]),'-70 66 1 -6',3)
        with s.at(-15,15,1,-.78):
            for j in range(8):
                with s.at(-10*j,0):
                    p(t[2],'-6 -6 -1 -6 2 6 -5 7',INK)
                    l(g[4],'-5 -5 -3 -3 -3 2')
            s.bead(-72,0,8)
            s.bead(-72,0,4,f)
        p(t[1],'-21 -30 -6 -21 0 -32 4 -20 20 -27 26 -41 46 -26 54 0 48 27 23 38 14 22 2 23 0 15 -13 -8 -31 -18 -14 -13',INK,2)
        p(t[3],'-19 -26 -7 -18 1 -28 5 -19 23 -19 29 -33 40 -23 47 4 36 28 23 32 19 15 4 18 -13 -10')
        p(t[1],'15 -19 28 -26 40 -16 44 4 33 22 18 21 26 13 24 7 33 9 37 3 30 -11')
        l(g[5],'-22 -19 -9 -13')
        l(g[5],'-17 -24 -10 -18')
        s.mat=GILT
        p(g[2],'12 -53 Q 68 -38 61 9 Q 56 39 15 52 33 34 45 12 42 -14 29 -37',INK,2)
        p(f[3],'18 -48 Q 63 -36 59 8 Q 55 35 22 47 37 29 46 8 45 -17 33 -37')
        p(f[5],'21 -48 Q 48 -38 54 -17 40 -35 36 -32')
        p(f[5],'21 48 42 25 51 3 49 21 56 9 50 26 36 38')
        l(f[6],'15 -52 Q 63 -36 60 6 Q 56 37 18 51',3)
        s.rim((g[0],g[3],g[6]),'-1 -9 10 -22 25 -24 32 -18 27 -13 20 -14',7)
        s.rim((g[0],g[3],g[6]),'6 1 Q 29 15 36 -8 30 -4 19 -7',8)
        s.rim((g[0],g[4],g[6]),'-3 -16 12 11 27 14 35 11',6)
        s.bead(0,0,14,g)
        s.bead(0,0,10,t)
        s.bead(0,0,7,f)


def furious(s,t=EMBER,g=BRONZE,f=FLAME,cracked=False):
    """The chest and belly carry a single expression, above the bound skirt."""
    p,l=s.p,s.l
    titan(s,0,0,1,0,t,g)
    s.mat=FACE
    p(t[1],'-39 22 -25 14 -23 -2 -20 -8 21 -9 24 6 27 12 41 21 26 31 0 41 -21 32',INK,2)
    p(t[3],'-26 14 -22 0 20 -4 22 12 33 18 24 18 13 26 10 19 0 31 -10 21 -12 27 -20 18')
    p(t[4],'-17 1 -7 22 -11 6 -6 -3 5 17 14 0 16 14 18 6')
    s.mat=GILT
    s.o(t[1],0,-5,27,10,g[0],2)
    s.o(t[0],0,-5,25,8,g[4],3)
    s.o(f[3],0,-6,20,4)
    for q in (-1,1):
        with s.at(0,0,sign=q):
            s.mat=GILT
            s.rim((g[0],g[4],g[6]),'0 10 12 10 23 5 26 -4',7)
            s.bead(11,9,4,g)
            p(t[2],'6 51 3 42 10 27 32 15 51 14 55 10 58 17 50 26 34 36',INK,2)
            p(t[4],'5 43 15 28 39 17 50 18 25 28 30 28')
            p(t[5],'12 32 28 21 48 16 37 18')
            l(t[6],'11 32 24 22 34 18')
            p(t[0],'2 44 16 29 48 20 38 43 20 52 11 49',INK,2)
            s.mat=RAY
            p(f[2],'7 45 21 30 43 24 36 39 20 49')
            p(f[4],'12 43 24 31 42 25 29 38 33 37 19 47')
            p(f[6],'13 42 31 31 25 38 28 37 19 43')
            l(f[5],'35 29 43 23 38 32')
            s.mat=FACE
            p(t[3],'8 52 21 51 34 43 32 49 44 44 40 51 23 59 17 56 16 61')
            p(t[4],'12 53 25 51 34 46 31 51 23 54 17 54')
            l(t[1],'21 58 37 49')
            s.mat=GILT
            s.rim((g[0],g[3],g[5]),'43 53 48 44 51 30 61 18 71 26 76 37 73 46',7)
            s.bead(55,29,7,g)
            s.bead(55,29,4,f)
            if cracked:
                s.mat=RAY
                s.rim((f[2],f[5]),'24 46 37 51 39 57 35 59 42 66 53 63',4)
                s.rim((f[2],f[5]),'46 28 56 29 64 20 61 15 76 18 82 9',4)
                s.rim((f[2],f[5]),'47 67 43 78 54 80 49 90 27 97',5)
                l(f[5],'36 47 38 51 40 57')
    s.mat=FACE
    p(t[1],'-36 56 -25 65 -11 56 7 54 24 63 36 56 32 76 25 92 0 103 -27 89',INK,2)
    p(t[3],'-29 62 -18 67 -2 57 17 64 29 62 25 81 5 96 -11 92 -21 83')
    p(INK,'-32 62 -16 67 0 62 20 65 32 60 23 83 6 95 -9 92 -23 81',INK)
    p(CARMINE[1],'-17 75 10 70 21 78 7 90 -10 89')
    p(CARMINE[4],'-17 81 -6 78 2 81 9 78 16 81 5 88 -9 87')
    for j in range(-2,3):
        with s.at(j*6,64+abs(j)):
            p(IVORY[5],'-3 0 3 0 1 8 -1 6',t[0])
        with s.at(j*6,91-abs(j)*3):
            p(IVORY[5],'-3 1 0 -6 2 0',t[0])
    for q in (-1,1):
        with s.at(0,0,sign=q):
            p(IVORY[4],'16 63 26 63 26 70 19 81 20 72',INK,2)
            p(IVORY[6],'19 65 24 65 21 74')
    s.mat=GILT
    s.rim((g[0],g[4],g[6]),'-36 83 -21 96 1 104 20 97 37 82',8)
    s.bead(0,105,9,g)
    s.bead(0,105,6,f)


def xingtian():
    s=Scroll(535,['ffffa2','ff9936','d14619','7d1422','2d1125','130d1e'],(86,64),127)
    p,l=s.p,s.l
    s.mat=SKY
    aureole(s,86,80,74,['702432','c35125','ffbb62','fff39e'],12)
    s.flecks([GOLD[5],FLAME[4]],171,(0,0,192,179),2,-3)
    s.mat=SILK
    p(CARMINE[1],'-11 48 40 77 154 57 192 19 207 225 -7 235',INK,2)
    p(CARMINE[4],'0 56 53 86 51 98 29 91 14 78')
    with s.at(85,58,1.123,.069):
        furious(s)
    s.mat=SILK
    p(CARMINE[1],'36 183 86 181 146 164 160 182 191 197 201 224 33 224',INK,2)
    p(CARMINE[3],'54 192 128 178 153 190 182 202 168 201 183 211 133 202 110 197 158 225 44 225')
    p(CARMINE[4],'120 182 174 200 157 197 169 202 136 193')
    p(CARMINE[4],'111 210 129 218 100 213 87 214 66 201 67 191')
    s.mat=GILT
    s.rim((BRONZE[0],BRONZE[4],BRONZE[6]),'38 178 81 185 126 172 153 157',8)
    s.bead(83,185,15,BRONZE)
    s.bead(83,185,11,OXIDE)
    s.bead(83,185,7,FLAME)
    for j in range(3):
        s.bead(101+j*9,181-j*3,4,BRONZE)
    s.rim((BRONZE[0],BRONZE[3],BRONZE[6]),'47 184 59 194 104 202 130 215 151 217',7)
    s.rim((BRONZE[1],BRONZE[4]),'47 193 57 201 103 210 120 220',4)
    p(CARMINE[2],'40 210 72 210 98 225 38 224')
    l(CARMINE[6],'60 213 70 213 88 221')
    s.bead(63,197,5)
    s.bead(99,202,4)
    s.mat=RAY
    plume(s,86,57,1.01,.02)
    plume(s,73,54,.71,-.16,-1)
    plume(s,101,53,.76,.33,1)
    s.relief=True
    vambrace(s,169,168,1.018,-2.11,1,BRONZE,OXIDE)
    qi(s,154,66,.886,-.664,OXIDE,GOLD,FLAME)
    fist(s,147,130,1.08,-1.45,1,EMBER)
    gan(s,30,163,1.12,-.15,OXIDE,GOLD,FLAME)
    s.mat=RAY
    for x,y in [(68,47),(158,89),(34,102),(58,151),(80,186)]:
        spark(s,x,y,GOLD[6],4)
    return s.finish(535)


def peak(s,x,y,k,a,q,t=STORM):
    p,l=s.p,s.l
    with s.at(x,y,k,a,q):
        s.mat=MAIL
        p(t[1],'-15 14 -14 -22 -8 -27 -6 -39 -1 -34 9 -65 12 -48 16 -55 17 -38 28 -46 24 -21 29 -25 20 13',INK,2)
        p(t[3],'-10 6 -11 -22 -6 -29 -4 -35 -3 -27 5 -51 10 -60 9 -44 14 -49 13 -28 6 -16 5 -2')
        p(t[4],'-9 -14 -6 -27 -4 -21 5 -43 4 -34 10 -39 1 -12')
        p(t[2],'8 9 19 -37 26 -43 20 -24 13 -15 21 -23 14 4')
        p(COLD[3],'-4 -23 3 -48 9 -63 6 -37')
        p(COLD[4],'3 -41 9 -61 5 -43 6 -41 1 -34')
        l(COLD[6],'9 -61 8 -52 4 -42')
        l(COLD[5],'14 -45 16 -53 14 -37')
        l(COLD[3],'9 -32 6 -20 10 -23 12 -16 3 -11')
        s.mat=RAY
        s.rim((COLD[3],COLD[6]),'-3 -12 10 -14 8 -7 15 -10 14 4',4)


def xingtian_awakened():
    s=Scroll(541,['ffffcc','f38454','b12c41','582140','1f1b35','0b0b1b'],(97,84),122)
    p,l=s.p,s.l
    s.mat=SKY
    s.o(FLAME[4],90,81,70)
    s.o(RUST[1],90,81,66,edge=FLAME[5],w=2)
    aureole(s,92,81,73,[RUST[1],RUST[3],RUST[5],GOLD[6]],20)
    for x,y,k,a in [(30,38,.91,-.62),(10,68,.46,-.51),(117,16,.8,.51),(175,35,.96,.61),(161,12,.46,-.11)]:
        stone(s,x,y,k,a,STORM,COLD)
    s.flecks([GOLD[5],COLD[5]],120,(0,0,192,154),2,-4)
    for x,y,k,a,q in [(21,113,.98,.11,-1),(51,90,1.114,-.18,-1),(135,89,1.08,.15,1),(153,107,1.12,.28,1)]:
        peak(s,x,y,k,a,q)
    with s.at(86,63,1.00,-.183):
        furious(s,STORM,TRACE,COLD,True)
    s.mat=RAY
    for x,y,k,a,q in [(67,66,.95,-.44,-1),(97,60,.91,.58,1),(86,61,1.30,-.14,1)]:
        plume(s,x,y,k,a,q,COLD)
    s.mat=SILK
    p(STORM[1],'14 148 99 177 181 138 197 216 194 230 8 234',INK,2)
    p(STORM[3],'31 167 67 167 98 186 143 167 165 203 139 194 159 220 78 198 45 216 23 202')
    p(TRACE[2],'70 180 103 185 143 164 129 199 148 221 94 214 68 222 78 205')
    p(TRACE[4],'81 185 97 190 119 182 124 187 95 198 112 194 92 207 105 211 78 218')
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'31 155 56 171 88 179 114 177 153 151',10)
    for j in range(4):
        s.bead(57+8*j,176+3*j,5)
        s.bead(120+8*j,178-6*j,5)
    s.bead(100,185,16)
    s.bead(100,185,12,STORM)
    s.bead(100,185,8,COLD)
    s.relief=True
    # The mountains split apart as his axe comes up from the other side.
    with s.at(26,121,1,.876,-1):
        qi(s,0,0,.919,0,STORM,GOLD,COLD)
    vambrace(s,69,211,1.129,-2.62,1,GOLD,STORM)
    fist(s,21,178,1.223,-1.48,-1,STRATA)
    gan(s,162,166,1.367,.26,STORM,GOLD,COLD)
    s.mat=RAY
    s.rim((COLD[2],COLD[5],COLD[6]),'57 203 72 189 69 201 82 200 78 216 98 219 104 210 111 212 120 204',6)
    for x,y in [(43,102),(60,181),(163,113),(125,177),(77,65),(100,182),(51,80)]:
        spark(s,x,y,COLD[6],5)
    return s.finish(541)
