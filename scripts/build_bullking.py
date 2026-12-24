"""Three silhouettes for the Great Sage of Mount Jilei."""
from build_bestiary import RIM, hooked_horn
from build_gongbi import (
    CARMINE, FACE, FLAME, FUR, GILT, GOLD, INK, IVORY, MAIL, MINT,
    RAY, SABLE, SILK, SKY, Scroll, aureole, face, fist, lion, plume,
    ponytail, spark, tresses, tuft, vambrace,
)
from build_marshals_jie import BRONZE, beard
from build_sunbow import LEATHER

OX='200f22 3a1222 682920 a04627 c2692b f1a247 ffde8e'.split()
EMERY='0e0c1b 1d1624 322533 4d3c46 77555a bb7367 ffb387'.split()
HIDE='1d1027 49232b 80372e a35a3d d88453 f8b66e ffd190'.split()
CHROME='110f1e 272634 48404b 676573 929bab c0cbdc fff8d6'.split()


def iron_club(s,x,y,k=1,a=0,t=CHROME,b=BRONZE,jewel=CARMINE):
    """Segmented iron staff. A central field of leather braid and square brass nails."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        s.rim((INK,t[1],t[3]),'-147 0 159 0',24)
        l(t[2],'-136 5 146 5',8)
        l(t[5],'-128 -8 134 -8',2)
        for j in range(-6,6):
            with s.at(j*11,0):
                p(t[1],'-6 9 -2 -9 4 -10 -1 8',INK)
                l(t[4],'-1 -9 1 -9 -4 8')
        for q in [-1,1]:
            with s.at(0,0,sign=q):
                p(t[2], '56 -10 81 -13 120 -13 130 -16 154 -15 161 -6 161 8 151 16 92 12 56 10',INK,2)
                p(t[3], '57 -7 86 -11 143 -11 157 -5 154 2 58 3')
                p(t[5], '76 -9 153 -10 155 -5 102 -8 95 -6 77 -7')
                l(t[6], '69 -8 112 -11 149 -11')
                p(t[1], '69 6 156 4 150 13 75 10')
                for j in range(4):
                    with s.at(72+j*13,0):
                        l(t[1],'-2 4 -2 -4 4 -4 4 2 1 2 0 -1',2)
                        l(t[4],'-4 2 -4 -6 2 -6')
                s.mat=GILT
                for u,v in [(59,11),(72,11),(110,14),(150,16)]:
                    with s.at(u,0):
                        p(b[2],[(-3,-v),(4,-v-2),(6,v-1),(-2,v+1)],b[0],2)
                        l(b[5],[(-1,-v),(0,v-2)],2)
                        l(b[4],[(2,-v),(3,0)],2)
                        l(b[6],[(-2,-v+2),(3,-v+2)])
                p(b[2],'116 6 121 -7 117 -25 127 -14 134 -12 143 -23 141 -6 147 6 135 12 131 17 126 9',INK,2)
                p(b[5],'120 2 124 -8 120 -18 129 -9 136 -11 141 -18 137 -4 141 3 133 8')
                s.bead(131,0,10,b)
                s.bead(131,0,6,jewel)


def battle_horn(s,x,y,k=1,a=0,q=1,t=CHROME,stone=CARMINE):
    """A heavy ox horn rising from a gilt socket."""
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        s.mat=FUR
        p(t[1],'-6 0 Q -2 -16 19 -16 34 -15 Q 46 -18 43 -46 Q 66 -30 56 -4 48 11 29 15 7 13',INK,2)
        p(t[2],'-3 2 5 -9 20 -13 Q 44 -8 46 -34 Q 59 -28 55 -10 Q 51 13 25 11 12 10')
        p(t[4],'2 -4 Q 16 -17 29 -11 40 -13 43 -17 39 -6 24 0 27 -5 14 1 8 0')
        p(t[4],'37 8 Q 52 1 48 -28 46 -39 Q 56 -30 54 -16 52 -19 51 -6')
        p(t[5],'45 -43 50 -34 50 -29 46 -34')
        l(t[6],'45 -44 Q 54 -34 54 -24')
        l(t[5],'6 -8 17 -11 25 -10 33 -11')
        l(t[3],'12 8 33 10 50 1')
        l(t[3],'28 1 40 -5')
        s.mat=GILT
        for j in range(2):
            with s.at(8+j*8,-1-j*2,1,-.26*j):
                s.rim((GOLD[0],GOLD[3],GOLD[6]),'7 15 Q -3 1 3 -13',8)
                l(GOLD[4],'-1 -8 -3 1 2 9')
        s.bead(8,4,8)
        s.bead(8,4,5,stone)


def beast_cuirass(s,t=EMERY,g=BRONZE,stone=CARMINE):
    p,l=s.p,s.l
    s.mat=MAIL
    p(t[0],'0 4 -78 -22 -102 25 -81 62 -62 90 64 97 101 31 78 -17',INK,2)
    p(t[2],'3 16 -64 -5 -91 20 -66 33 -57 49 -44 71 53 80 54 33 84 17 66 -5')
    for i in range(4):
        s.rim((t[0],t[2],t[3]),[(-62,31+13*i),(3,42+13*i),(61,27+13*i)],12)
    for q in [-1,1]:
        with s.at(0,0,sign=q):
            for i in range(3):
                with s.at(0,i*11):
                    s.mat=MAIL
                    p(t[1],'38 4 71 -6 89 8 109 10 97 22 79 31 49 22 40 12',INK,2)
                    p(t[3],'47 14 59 5 83 9 101 11 84 16 91 16 82 22 63 19')
                    l(t[4],'66 11 81 14 95 13')
                    s.mat=GILT
                    s.rim((g[0],g[3],g[5]),'53 21 81 26 98 20',5)
                    s.bead(64,17,3,g)
                    s.bead(77,20,3,g)
            s.mat=MAIL
            p(t[2],'22 -8 47 -23 75 -22 82 -15 101 -27 93 -6 102 -2 93 12 80 15 61 10 37 13',INK,2)
            p(t[4],'36 -5 49 -16 68 -17 57 -12 73 -16 86 -6 88 2 67 -4')
            l(t[6],'47 -16 53 -18 68 -19')
            s.mat=GILT
            p(g[2],'42 -15 53 -27 61 -31 68 -22 82 -16 102 -38 98 -14 88 0 71 -8 53 -4',g[0],2)
            p(g[4],'44 -16 55 -25 62 -27 66 -20 85 -13 99 -31 93 -16 86 -9 77 -12 64 -17')
            p(g[6],'54 -23 61 -25 68 -18 58 -20 49 -19')
            l(g[6],'91 -22 99 -31 95 -20')
            lion(s,51,1,1.38,.34,g,stone)
            s.rim((g[0],g[3],g[6]),'16 37 38 28 58 7',8)
            for j in range(3):
                s.bead(23+j*9,41-6*j,4,g)
    s.mat=GILT
    s.rim((g[0],g[3],g[6]),'-60 50 -22 69 0 76 18 67 57 47',10)
    s.bead(0,68,15,g)
    s.bead(0,68,10,stone)


def niu_mowang():
    """The human warrior with a pair of iron horns before his true form appears."""
    s=Scroll(888,['ffd779','d3893e','833626','3a1927','130d21'],(90,82),128)
    p,l=s.p,s.l
    s.mat=SKY
    for j in range(5):
        a=j*1.29
        with s.at(94,92,angle=a):
            p('d67636','-18 -50 -37 -89 -10 -70 15 -94 46 -68 14 -65')
            l(GOLD[4],'-25 -79 0 -63 15 -84')
    aureole(s,91,91,81,['813019','bd5b27','e79838','ffde99'])
    s.flecks([GOLD[4],LEATHER[4]],128,dx=-2,dy=2)
    for j in range(3):
        p(['8a2d25','52172a','24142c'][j],[(0,35+17*j),(21,69+10*j),(66,92+11*j),(118,98),(153,49+18*j),(192,21+27*j),(200,231),(-9,231)])
    s.mat=SILK
    p(CARMINE[2],'-8 58 Q 65 106 122 92 195 56 196 230 -3 228',INK,2)
    p(CARMINE[4],'2 71 22 80 62 97 42 111 18 92')
    p(CARMINE[5],'144 78 164 78 183 65 166 86 138 95')
    p(CARMINE[3],'191 72 172 85 157 89 162 93 146 114 172 99')
    p(CARMINE[1],'177 101 190 84 193 120 182 106 173 109')
    l(CARMINE[5],'171 96 181 90 183 85')
    l(GOLD[3],'192 65 188 72 178 77 180 71 175 75 172 80 155 85 162 88')
    with s.at(94,139,1.16,.023):
        beast_cuirass(s)
    s.mat=FACE
    p(HIDE[1],'54 83 111 81 151 137 92 168 62 122 41 118',INK,2)
    p(HIDE[3],'67 92 98 91 129 132 100 151 63 120')
    p(HIDE[4],'81 108 107 129 124 128 109 140')
    s.mat=SILK
    p(CARMINE[2],'41 98 75 118 97 125 139 106 157 125 134 147 104 155 78 144 81 136 53 130',INK,2)
    p(CARMINE[4],'58 112 93 128 144 115 139 130 113 146 80 134 105 137 121 131 92 133')
    l(CARMINE[6],'72 119 90 126 130 122')
    l(GOLD[4],'106 149 137 139 148 122')
    ponytail(s,74,42,SABLE,.38,.84)
    battle_horn(s,127,50,.98,-.07,1,CHROME)
    with s.at(-18,-6,1.115,.009):
        face(s,HIDE,GOLD,EMERY,bold=True,grim=True)
        tresses(s,EMERY,knot=True,flowing=False)
        beard(s,EMERY)
        # Broad jaw, amber eye, iron nose ring and bullish brows.
        s.mat=FACE
        p(EMERY[0],'85 61 94 57 105 64 111 63 121 74 99 68',INK)
        p(EMERY[2],'93 59 116 70 103 67')
        p(EMERY[1],'126 73 138 60 147 59 137 67')
        p(HIDE[3],'112 85 118 86 123 81 138 81 145 86 144 92 138 96 119 95 110 92',HIDE[0])
        p(HIDE[5],'117 87 130 84 140 86 137 89 125 90')
        s.o(HIDE[0],122,91,4,2)
        s.o(HIDE[0],138,90,3,3)
        s.mat=GILT
        s.o(None,132,97,7,8,GOLD[0],5)
        s.o(None,132,97,7,8,GOLD[4],3)
        l(GOLD[6],'127 101 130 104 135 103')
        p(IVORY[5],'102 101 111 104 104 95',INK)
        s.bead(79,95,7)
        s.bead(79,95,4,CARMINE)
        l(GOLD[5],'104 80 112 79')
        s.mat=MAIL
        p(CHROME[2],'66 39 114 33 141 46 141 51 111 44 76 56',INK,2)
        p(CHROME[4],'81 41 113 35 135 44 111 39')
        p(GOLD[3],'94 42 104 35 113 22 123 36 136 41 118 49 113 60',GOLD[0],2)
        p(GOLD[5],'98 42 113 25 116 36 130 42 116 42 112 55')
        s.bead(113,40,8,CARMINE)
    battle_horn(s,73,51,1.07,-.075,-1,CHROME)
    # A forearm comes up beneath the heavy bar. Its end breaks the frame.
    s.relief=True
    s.mat=FACE
    p(HIDE[2],'12 153 32 143 45 152 75 204 53 223 32 212 2 181',INK,2)
    p(HIDE[4],'12 155 27 145 24 155 39 161 47 177 41 172 44 183 25 170')
    p(HIDE[3],'9 172 17 166 36 175 49 185 42 187 21 180 27 185 9 182')
    p(HIDE[1],'9 189 23 193 51 195 33 208')
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[5]),'9 163 22 176 46 180',7)
    s.bead(24,177,6)
    s.bead(24,177,4,MINT)
    vambrace(s,44,213,1.22,-.69,1,GOLD,CHROME)
    iron_club(s,98,170,1.03,.272)
    fist(s,91,172,1.33,.27,-1,HIDE)
    s.mat=RAY
    for x,y in [(58,41),(144,48),(101,137),(146,171),(67,199),(25,162)]:
        spark(s,x,y,GOLD[6],4)
    return s.finish(888)


SABLEHIDE='130e23 2a142c 512033 853739 ba5551 e68362 fbc28a'.split()
SNOW='1f192c 4e4158 7e7181 ab9ca6 d6caca fff0e2 fffff0'.split()


def snow_visage(s,t=SNOW,horn=RIM,jewel=CARMINE):
    """The second great sage bows his forehead to charge. White curls sweep off both cheeks."""
    p,l=s.p,s.l
    s.mat=FUR
    for q in (-1,1):
        with s.at(0,0,sign=q):
            for i in range(6):
                tuft(s,(24,2+7*i),(66-i*2,2+i*12),10,8-i*3,t=t,shade=-1 if i%2 else 0)
            p(t[3],'28 14 Q 37 1 53 5 77 -1 63 23 42 23',INK,2)
            p(t[5],'31 12 48 8 56 9 71 3 59 18 42 18')
            p(SABLEHIDE[2],'40 13 60 9 65 7 59 13 50 18 40 20')
            l(SABLEHIDE[4],'42 12 48 12 51 15 57 13')
            s.o(None,52,21,5,7,GOLD[0],4)
            s.o(None,52,21,5,7,GOLD[5],2)
            s.bead(52,27,4,jewel)
            battle_horn(s,34,-6,1.09,-.13,1,horn,jewel)
    s.mat=FUR
    p(t[2],'-35 2 -30 -19 -9 -33 12 -34 34 -16 40 6 35 19 39 29 28 45 31 61 21 71 2 73 -18 70 -30 61 -27 45 -38 29 -33 17',INK,2)
    p(t[4],'-33 -4 -17 -27 18 -24 33 -11 31 0 36 8 31 24 22 47 11 51 0 48 -17 52 -22 43 -32 14')
    p(t[5],'-20 -18 6 -26 23 -14 18 11 5 30 17 46 -15 45 -5 29 -11 17')
    p(t[6],'-12 -19 3 -22 12 -17 2 1 -2 -4 -7 8')
    p(t[6],'0 15 6 32 4 33 9 44 -4 47 -9 42 -4 35')
    for q in (-1,1):
        with s.at(0,0,sign=q):
            s.mat=FUR
            tuft(s,(25,23),(42,34),5,4,t=t)
            tuft(s,(22,34),(32,46),5,-3,t=t)
            p(t[2],'6 17 19 -1 35 -5 33 11 29 20 20 25 15 39 11 34',t[1])
            p(t[4],'10 14 21 0 33 0 26 16 17 21 14 33')
            l(t[6],'11 10 18 1 33 -4')
            p(INK,'5 16 19 7 36 4 30 17 21 22 13 20 7 22')
            s.mat=RAY
            p(jewel[4],'10 16 18 11 32 7 26 16 19 19')
            p(GOLD[5],'13 16 22 11 26 11 22 17 16 18')
            l(INK,'19 11 17 18',3)
            s.dot(IVORY[6],20,13)
            s.mat=FUR
            p(t[5],'2 15 19 -1 34 -4 40 -1 27 2 21 7 24 4 7 15',t[1])
            p(t[6],'10 6 19 -4 32 -6 23 -3 27 -4 15 2')
            l(t[6],'27 26 21 30 24 33 26 27')
            l(t[1],'12 31 6 21')
            p(t[1],'9 59 21 57 25 47 29 58 21 65')
            p(IVORY[5],'21 58 27 53 32 43 34 55 29 61 22 63',INK)
            p(IVORY[6],'24 59 30 55 32 47 33 54 30 57')
    s.mat=FACE
    p(t[4],'-24 57 0 53 24 57 23 68 13 80 7 80 6 86 -5 81 -11 83 -11 79 -18 79 -24 71',INK,2)
    p(t[6],'-14 75 -6 72 16 74 11 77 4 78 5 81 -3 79 -8 80 -7 76')
    p(EMERY[1],'-26 60 3 54 25 59 18 67 0 73 -17 67',INK,2)
    p(CARMINE[2],'-16 63 18 62 11 68 0 70 -12 67')
    for q in (-1,1):
        with s.at(0,0,sign=q):
            p(IVORY[5],'12 59 22 58 17 66 14 63')
    p(EMERY[0],'-23 43 -12 38 2 40 18 37 24 43 28 51 21 59 9 61 -1 59 -10 61 -21 57 -26 50',INK,2)
    p(EMERY[3],'-22 43 -12 40 4 42 17 39 23 43 23 49 18 53 9 53 0 55 -14 53 -23 49')
    p(EMERY[5],'-20 43 -11 41 4 43 15 40 21 43 13 43 8 48 -4 48 -8 43')
    for q in (-1,1):
        with s.at(0,0,sign=q):
            p(INK,'8 50 13 45 20 44 20 48 12 53')
            l(SABLEHIDE[5],'13 44 18 43 20 44')
            l(t[1],'17 64 11 62 3 64')
    s.mat=GILT
    s.o(None,0,64,12,13,INK,7)
    s.o(None,0,64,12,13,GOLD[2],5)
    s.o(None,0,64,12,13,GOLD[5],3)
    l(GOLD[6],'-12 60 -11 70 -5 76')
    l(GOLD[1],'-4 51 4 51',6)
    s.bead(0,77,4,RIM)
    s.bead(0,77,2,jewel)
    # Flame-shaped centre tuft and three-edged blazon.
    s.mat=FUR
    tuft(s,(11,-21),(29,-38),9,-8,t=t)
    tuft(s,(-4,-19),(-18,-45),11,10,t=t)
    tuft(s,(0,-21),(9,-47),8,10,t=t)
    p(t[5],'-16 -22 -5 -31 16 -29 14 -19 -1 -11 -18 -14')
    s.mat=GILT
    p(horn[2],'-36 -16 -13 -12 -4 -25 0 -34 8 -19 14 -11 37 -19 27 -7 10 -4 0 11 -8 -4 -26 -8',INK,2)
    p(horn[5],'-31 -14 -12 -10 1 -30 4 -15 14 -9 31 -15 26 -10 9 -6 0 8 -6 -7')
    p(horn[6],'-11 -10 -1 -26 0 -18 -6 -10')
    s.bead(0,-11,9,horn)
    s.bead(0,-11,7,jewel)
    s.bead(0,0,3,horn)


def niu_mowang_awakened():
    s=Scroll(889,['ffffef','ffda99','ca3421','581027','2d0f24','0d1023'],(93,87),147)
    p,l=s.p,s.l
    s.mat=SKY
    for i in range(3):
        shift=i*19
        with s.at(2,shift):
            p(['f3893c','ab3423','5f1c30'][i],'-10 54 20 27 31 49 62 62 124 60 153 2 157 27 188 9 211 -1 211 216 -10 211')
    aureole(s,95,83,78,['ffb03e','ff8c3a','ffc655','ffefa2'],16)
    s.flecks([GOLD[5],IVORY[6]],110,dx=2,dy=-4)
    s.mat=SILK
    p(CARMINE[1],'-8 46 Q 45 116 99 108 173 84 216 27 213 216 -13 238',INK,2)
    p(CARMINE[4],'0 63 74 113 54 128 20 95 0 88')
    p(CARMINE[5],'196 61 164 95 143 103 165 112')
    with s.at(98,151,1.06):
        beast_cuirass(s,EMERY,GOLD,CARMINE)
    for q in (-1,1):
        with s.at(97,119,sign=q):
            s.mat=SILK
            p(CARMINE[2],'-9 18 33 -6 67 -8 86 -22 58 8 41 36 8 54 -2 52',INK,2)
            p(CARMINE[4],'7 36 50 7 64 1 41 23 45 22 19 48')
            l(CARMINE[6],'13 43 40 21 45 21')
            s.rim((GOLD[0],GOLD[4],GOLD[6]),'15 53 42 34 56 14',6)
            for i in range(4):
                s.bead(13+i*12,63-i*i*2,6,GOLD)
    s.bead(95,183,17,GOLD)
    s.bead(95,183,12,CARMINE)
    with s.at(96,72,.978,-.024):
        snow_visage(s)
    s.relief=True
    # A low diagonal, counter to the human form. The leading palm is visible.
    iron_club(s,103,202,1.32,-.277,EMERY,GOLD)
    fist(s,151,188,1.45,-.32,1,SNOW)
    s.mat=RAY
    for x,y in [(0,194),(37,205),(51,134),(110,145),(61,43),(157,56)]:
        spark(s,x,y,GOLD[6],6)
    return s.finish(889)


def boss_niumowang():
    """Under the furnace mountain, an obsidian buffalo turns its lowered head."""
    s=Scroll(892,['ffef98','ff6920','9a1120','2a1221','110c1e'],(87,73),131)
    t,h=EMERY,OX
    p,l=s.p,s.l
    s.mat=SKY
    for x,y,a,k in [(9,136,-.12,3.1),(187,92,.67,2.8),(144,60,-.02,1.55),(67,109,-.19,2.7)]:
        plume(s,x,y,k,a,1)
    s.mat=FUR
    p(t[0],'196 53 156 33 80 54 70 91 21 153 12 229 196 228')
    for j in range(5):
        tuft(s,(98,84+j*8),(183,35+21*j),19,-12,OX,-1)
    with s.at(113,170,1.23,-.24):
        beast_cuirass(s,t,h,FLAME)
    # A dark iron crown buried in the mane behind the charging horn.
    battle_horn(s,65,73,1.1,.15,-1,OX,FLAME)
    s.mat=FUR
    p(t[1],'61 50 78 31 96 26 138 32 164 64 149 81 150 125 128 151 92 161 65 149 44 153 28 128 34 95',INK,2)
    p(t[2],'38 117 47 85 55 69 73 49 96 43 119 51 143 82 121 124 96 142 59 133')
    p(t[3],'52 87 66 55 111 47 83 58 61 88 65 92 53 107')
    p(t[4],'40 116 57 79 65 77 57 90 57 94 69 104 53 123')
    for i in range(4):
        tuft(s,(101+i*7,87-i*7),(168+i*9,96-i*16),16,-20,t=t)
    p(t[2],'113 88 Q 122 60 145 66 173 51 Q 174 81 151 89 138 86 125 103',INK,2)
    p(CARMINE[2],'128 82 143 72 159 69 167 62 155 80 142 83')
    l(CARMINE[5],'143 77 152 75 158 71')
    s.o(None,143,92,7,11,GOLD[0],6)
    s.o(None,143,92,7,11,GOLD[4],3)
    s.bead(143,102,6,FLAME)
    for i in range(5):
        tuft(s,(97,103+i*6),(134-i*4,115+i*13),10,-1+i*3,t=t)
    p(INK,'60 99 78 77 106 65 116 66 95 91 84 99')
    s.mat=RAY
    p(FLAME[3],'65 95 79 82 105 69 88 94')
    p(FLAME[6],'70 94 86 80 98 76 84 92')
    l(CARMINE[1],'84 79 80 92',3)
    l(FLAME[6],'66 94 81 80 107 67')
    s.mat=FUR
    p(t[3],'51 94 69 69 101 59 128 63 94 68 81 76 97 67 72 82 64 93',INK,2)
    p(h[3],'56 74 61 70 66 53 85 47 69 62')
    l(h[5],'58 72 62 71 67 56')
    l(h[4],'72 75 98 64 113 63')
    p(h[2],'87 110 101 87 102 100 120 93 93 111 95 103')
    l(h[5],'97 95 91 107 109 98')
    p(t[1],'22 125 55 123 92 113 110 104 103 131 81 145 77 153 67 152 61 157 33 148',INK,2)
    p(t[4],'38 139 72 143 98 131 86 141 74 145 76 148 63 147 59 151 40 147')
    p(INK,'33 129 62 121 93 113 108 103 103 121 90 133 68 141 53 139')
    p(CARMINE[2],'62 135 74 131 101 115 92 129 72 137')
    for i in range(5):
        with s.at(65+i*8,128-i*4,angle=-.32):
            p(IVORY[5],'-3 -5 3 -4 1 1 -1 4',INK)
    p(IVORY[4],'74 137 80 129 79 116 76 108 89 112 94 124 89 131',INK,2)
    p(IVORY[6],'80 112 87 116 89 126 84 122')
    p(t[0],'48 101 57 100 70 106 78 120 64 132 36 137 17 134 10 126 12 113 25 104',INK,2)
    p(t[3],'13 121 17 113 30 108 53 103 66 112 68 119 45 123 25 127 16 125')
    p(t[4],'27 110 48 106 59 109 44 113 39 119 27 118')
    l(t[6],'18 112 30 109 53 103')
    for x,y in [(21,119),(54,118)]:
        s.o(INK,x,y,8,5)
        l(h[3],[(x-6,y+2),(x,y+4),(x+5,y+1)],2)
        plume(s,x,y-1,.52,-.45,1)
    s.mat=GILT
    s.o(None,37,134,15,14,INK,7)
    s.o(None,37,134,15,14,GOLD[3],5)
    s.o(None,37,134,15,14,GOLD[6],2)
    s.bead(37,148,6)
    s.bead(37,148,4,FLAME)
    # A forward swept scythe horn, cracked and glowing at the base.
    s.mat=MAIL
    p(t[0],'104 48 104 36 120 25 154 33 179 24 165 42 136 53 122 57',INK,2)
    p(t[3],'108 38 120 28 153 36 173 28 155 41 137 41 124 49')
    hooked_horn(s,121,47,1.78,.28,-1,t)
    l(h[5],'78 10 89 11 95 17 104 19 100 24 107 28',2)
    l(h[4],'89 11 109 15 119 23 123 19')
    s.relief=True
    iron_club(s,84,187,1.37,-.39,t,OX,FLAME)
    fist(s,153,162,1.62,-.39,1,OX)
    s.mat=RAY
    for x,y,a,k in [(175,161,.31,.92),(139,146,.49,.69),(55,202,.3,.89),(10,214,-.07,1.2)]:
        plume(s,x,y,k,a)
    s.flecks([FLAME[4],GOLD[5]],70,(0,137,192,224),1,-5)
    return s.finish(892)
