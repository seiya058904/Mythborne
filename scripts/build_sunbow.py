"""Hou Yi at full draw and the Lord of Sunset crowned with sun-crow feathers."""
import math

from build_gongbi import (
    CARMINE, FACE, FLAME, FUR, GILT, GOLD, INK, IVORY, MAIL, MINT, MOON,
    RAY, SABLE, SILK, SKY, WARM, Scroll, aureole, face,
    fist, plume, polar, ponytail, spark, tassel, tresses, tuft, vambrace,
)

SKIFF='0c1320 132533 19434c 2d6567 559089 91ceb2 e0ffff'.split()
LEATHER='1d0f1b 3e1620 62271c 9b4621 c46526 f0a447 ffd976'.split()
ASH='110f1c 211427 362539 534156 7e5464 b8684a ee9f4f'.split()
CINDER='1a1024 44142a 8f2220 c33514 f36916 ffb82a fff7ad'.split()


def flight(s,x,y,k=1,a=0,t=ASH,g=GOLD):
    """A single tail feather with an incomplete flag and a hot central shaft."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=FUR
        p(t[0],'0 4 C -17 -7 -4 -22 -1 -34 2 -29 Q 3 -45 18 -62 17 -47 15 -31 13 -15 11 -17 9 -7 5 -13 6 -4',g[2])
        p(t[2],'-6 -7 0 -29 0 -19 6 -36 14 -53 3 -17 -1 -13')
        p(t[3],'-4 -14 0 -24 -1 -13')
        p(t[2],'7 -18 17 -54 14 -39 13 -20 11 -24 9 -13')
        p(t[3],'13 -31 13 -24 11 -29 9 -20 10 -31')
        l(t[5],'-2 -26 -5 -14 -3 -18')
        l(t[4],'14 -41 13 -29')
        s.mat=GILT
        l(g[4],'-2 -2 17 -59')
        l(g[6],'7 -31 10 -42 16 -54')
        l(g[3],'3 -10 7 -14')
        l(g[5],'2 -20 -3 -8 -4 -4')


def band(s,x,y,k=1,a=0):
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=SILK
        p(CARMINE[1],'-57 0 Q -5 -16 22 -14 36 -9 39 4 Q 11 -1 -43 17 -63 12',INK,2)
        p(CARMINE[3],'-54 1 Q -13 -10 22 -11 35 -7 36 1 20 -3 -49 12')
        p(CARMINE[5],'-44 0 14 -11 -21 -3 -18 -4 -29 4 -12 -3 -23 5 -42 7')
        l(GOLD[4],'-49 9 -12 0 22 -5 36 1')
        for j in range(3):
            s.bead(-44+7*j,5-2*j,2)
        s.mat=GILT
        p(GOLD[3],'-7 -6 4 -8 11 -18 21 -11 29 -9 21 -3 15 6 7 -2',GOLD[0])
        p(GOLD[5],'-3 -6 7 -7 11 -15 17 -11 8 -5 14 3')
        l(GOLD[6],'4 -6 10 -12')
        s.bead(14,-7,6)
        s.bead(14,-7,4,CARMINE)


def hunter(s):
    """Hard-lit profile, sun tattoo, swept headcloth and quilled ear pendant."""
    p,l=s.p,s.l
    f=WARM
    s.mat=FACE
    p(f[1],'47 57 Q 72 18 112 38 132 52 134 70 131 75 145 89 143 92 133 94 135 104 125 116 110 116 86 110 78 127 47 110',INK,2)
    p(f[3],'59 60 Q 102 18 127 54 132 68 128 75 142 90 131 93 133 103 124 114 109 113 86 104 72 114 53 92')
    p(f[4],'81 58 111 41 129 55 128 71 124 78 140 90 130 94 131 102 122 111 112 111 98 102 100 95 91 90 83 78')
    p(f[5],'93 54 117 49 129 56 129 66 125 74 139 90 128 91 129 102 121 111 111 106 117 105 112 94 103 93 114 86 109 77 125 75')
    p(f[6],'126 81 141 90 136 91 132 89')
    p(f[6],'99 84 112 77 118 85 114 88 105 88')
    p(f[3],'118 73 124 79 130 89 121 92 115 91 121 89')
    l(f[0],'118 91 123 92 126 91')
    l(f[3],'129 92 131 95')
    p(f[3],'112 99 123 98 133 98 130 103 119 104')
    l(f[0],'109 96 115 99 123 98 133 98',2)
    l(f[6],'116 103 124 102')
    p(SABLE[1],'124 114 129 110 124 119 119 117 117 121 102 114 93 105 113 113 116 111')
    l(SABLE[4],'104 112 115 116')
    # Scorched slash below the visible eye.
    for j in range(3):
        with s.at(100+j*6,85+j*3,1,.17):
            p(CARMINE[2],'2 0 -6 9 -11 13 -1 1')
            l(CARMINE[4],'-1 3 -5 8')
    p(f[2],'91 66 115 68 124 75 105 77 95 74')
    p(INK,'89 58 Q 103 63 119 72 126 74 117 76 101 70 97 66')
    l(ASH[4],'95 62 106 68 115 71')
    p(INK,'94 72 Q 107 70 122 78 117 82 104 82')
    p(IVORY[6],'99 74 Q 108 74 120 78 115 81 106 80')
    s.o(INK,114,78,4,4)
    l(GOLD[5],'112 80 115 81 117 79')
    l(IVORY[6],'112 76 113 76')
    l(INK,'99 72 113 74 120 77')
    l(f[1],'103 82 110 84')
    s.mat=FUR
    p(ASH[0],'89 86 Q 82 76 75 82 79 96 61 110 66 103 48 108 53 95 36 74 Q 31 43 60 27 Q 93 9 115 35 129 48 132 61 106 50 97 57 103 52 90 65 86 74',INK)
    p(ASH[2],'40 60 Q 52 20 97 28 Q 80 30 73 42 99 32 63 58 67 46')
    p(ASH[1],'40 66 62 58 79 58 65 81 71 97 55 90 51 71')
    p(ASH[3],'43 53 Q 63 25 84 30 63 39 66 33 56 47')
    l(ASH[5],'54 40 Q 72 25 86 27')
    l(ASH[3],'113 38 Q 97 25 88 32')
    l(ASH[3],'56 68 59 82 55 91')
    l(ASH[2],'78 64 76 79 80 93')
    s.mat=FACE
    p(f[2],'83 82 Q 69 64 67 76 74 89 84 92',f[0],2)
    l(f[5],'69 74 Q 76 73 80 80',2)
    p(f[0],'71 78 76 79 80 86 75 84')
    s.bead(79,91,4)
    s.bead(75,98,3,MINT)
    p(IVORY[4],'75 100 77 108 69 115 71 110 71 103',INK)
    l(IVORY[6],'73 102 72 111')
    band(s,96,53,1,.04)
    for x,y,k,a in [(63,52,.91,-1.19),(61,55,.91,-.87),(68,52,.63,-.52)]:
        flight(s,x,y,k,a)
    s.bead(57,56,7)
    s.bead(57,56,4,MINT)


def draw_sun(s,x,y,r,c=FLAME):
    s.mat=SKY
    for rad,j in [(r,3),(r-2,5),(r-6,4),(r-9,5),(r-14,6)]:
        if rad>0:s.o(c[j],x,y,rad)
    s.o(None,x,y,r+3,edge=c[5])


def bow_arm(s,x,y,k=1,a=0,g=GOLD,t=CARMINE):
    """Symmetrical recurved bow. Nocks at (-41,+/-102) in bow coordinates."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        for q in (-1,1):
            with s.at(0,0,angle=(1-q)*math.pi*.5,sign=q):
                s.mat=MAIL
                p(t[1],'-5 0 Q 4 -54 -29 -71 -39 -89 -47 -86 -42 -106 -37 -113 -36 -100 -23 -83 Q 10 -52 6 2',INK,2)
                p(t[3],'-1 -3 Q 6 -59 -26 -73 -38 -93 -36 -97 -21 -82 Q 8 -50 4 -2')
                l(t[5],'3 -20 Q 3 -52 -22 -79 -37 -99',2)
                l(g[5],'5 -8 Q 11 -57 -23 -85 -36 -100 -37 -111')
                l(g[4],'-5 -1 Q 3 -49 -29 -70 -39 -87')
                s.mat=GILT
                p(g[2],'-6 -4 -9 -22 -7 -34 -15 -44 -9 -44 -3 -37 2 -45 10 -51 8 -34 11 -21 5 -11 6 0',g[0])
                p(g[4],'-6 -21 -9 -34 -2 -31 7 -47 4 -33 7 -24 2 -15')
                l(g[6],'8 -43 6 -35 9 -25 6 -19')
                s.rim((g[0],g[4]),'-20 -59 -11 -66',5)
                p(g[3],'-26 -70 -42 -69 -45 -79 -52 -87 -34 -82 -47 -99 -40 -104 -31 -91 -17 -81 -30 -80',g[0])
                p(g[5],'-46 -83 -33 -80 -43 -98 -37 -94 -29 -83 -21 -79 -28 -73 -42 -74')
                l(g[6],'-40 -99 -32 -88 -20 -81')
                p(g[2],'-7 -20 0 -31 6 -21 15 -20 6 -12 1 5 -4 -12 -12 -20',g[0])
                s.bead(-35,-85,6)
                s.bead(-35,-85,4,t)
                s.bead(-41,-102,4)
                s.bead(-1,-22,6)
                s.bead(-1,-22,4,t)


def pull(s,x,y,k=1,a=0,f=WARM):
    """Arrow nocked between the thumb and bent index finger, other fingers curled."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        s.mat=FACE
        p(f[2],'-30 -1 -14 -11 -1 -13 10 -7 13 -1 6 1 2 -3 -9 -1 3 4 12 6 10 11 2 15 -13 15 -27 11',f[0],2)
        p(f[4],'-25 2 -18 -5 -3 -10 8 -7 12 -1 8 0 3 -5 -9 -4 -13 4 -3 2 -1 13 -24 9')
        p(f[5],'-14 -7 -5 -9 -11 -2 -9 2 -16 3')
        l(f[6],'-6 -11 3 -10 9 -5')
        for i in range(3):
            with s.at(6-6*i,9+i):
                p(f[3],'-1 5 -2 -1 1 -5 5 -3 5 0 2 3',f[0])
                l(f[5],'1 0 2 -3 3 -2')
        p(f[4],'-14 -1 -5 1 1 5 11 3 14 6 7 10 -4 10 -14 7',f[0])
        p(f[5],'-10 0 -4 3 2 6 11 4 9 7 1 8')
        l(f[6],'6 5 12 4')
        s.rim((GOLD[1],GOLD[4]),'-1 11 1 4 0 1',5)
        l(GOLD[6],'1 8 1 5')


def hou_yi():
    s=Scroll(211,['fff3b5','edbc63','916135','443448','122332'],(112,83),133)
    p,l=s.p,s.l
    s.mat=SKY
    draw_sun(s,107,68,55)
    aureole(s,106,68,62,['be733d','e99644','fff0a5','ffffcb'],9)
    s.flecks([GOLD[5],FLAME[4],MOON[5]],123,dx=4,dy=-2)
    for j in range(3):
        p(['984638','793237','481c36'][j],[(0,114+j*6),(46,88+21*j),(124,117+j*7),(170,64+24*j),(192,91+j*14),(198,230),(-3,230)])
    # Quiver, feathers and cloth of the mountain hunter.
    s.mat=MAIL
    for i in range(3):
        with s.at(14+i*12,84-8*i,angle=-.41):
            s.rim((INK,LEATHER[4]),'0 -16 0 110',4)
            p(GOLD[3],'0 -10 6 -21 7 -9 2 13 -3 19 -6 -6 -5 -22',INK)
            l(IVORY[6],'0 -15 0 10')
    ponytail(s,75,38,SABLE,.53,.86)
    s.mat=SILK
    p(CARMINE[1],'67 45 Q 39 73 -6 61 17 72 -8 79 25 78 16 87 46 80 61 72',INK,2)
    p(CARMINE[4],'58 58 Q 38 73 4 64 21 72 16 77 41 68 33 76 48 72')
    l(CARMINE[5],'8 65 30 67 44 64')
    # Left arm stretches toward the bow. The right elbow runs off the composition.
    s.mat=FACE
    p(WARM[2],'75 103 96 108 104 126 135 124 162 114 177 118 164 141 138 149 128 167 141 217 35 228 13 143 27 122 69 114',INK,2)
    p(WARM[4],'96 124 121 131 160 120 153 137 123 146 118 159 89 168 67 144')
    p(WARM[5],'70 129 98 140 86 142 114 147 89 153 71 148')
    l(WARM[1],'87 130 102 140 113 141')
    s.mat=MAIL
    p(SKIFF[1],'14 135 51 129 87 150 127 165 134 185 124 198 144 224 15 234',INK,2)
    p(SKIFF[2],'51 146 122 175 122 191 84 198 48 176')
    for y in (191,179):
        for j in range(5):
            with s.at(46+j*17,y+j*4):
                p(SKIFF[2],'-9 -8 10 -4 9 7 0 11 -8 6',SKIFF[0])
                p(SKIFF[3],'-7 -6 8 -3 4 4 -6 4')
                l(SKIFF[4],'-4 6 0 9 6 6')
                l(SKIFF[5],'-4 -4 3 -3')
    p(SKIFF[3],'39 147 74 149 87 166 122 171 116 178 54 170')
    p(SKIFF[4],'57 151 69 154 82 166 105 171 85 170')
    l(SKIFF[5],'77 157 83 162 105 169')
    p(SKIFF[2],'25 165 61 175 39 189 24 217')
    s.rim((LEATHER[0],LEATHER[2],LEATHER[3]),'52 128 92 222',21)
    l(GOLD[4],'60 126 101 224',2)
    l(LEATHER[5],'51 141 81 222')
    for i in range(5):s.bead(53+8*i,139+18*i,3)
    s.bead(81,194,12)
    s.bead(81,194,8,MINT)
    hunter(s)
    # Parting mantle of pale fur and a brass shoulder boss.
    s.mat=FUR
    for i in range(5):
        tuft(s,(52+i*8,117+i*5),(20+i*8,138+i*6),9,7,t=IVORY)
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'24 145 Q 53 138 78 163',6)
    s.bead(57,147,10)
    s.bead(57,147,7,MINT)
    for i in range(3):
        flight(s,56,150,.87-i*.03,math.pi+.43+i*.44,SKIFF)
    s.bead(55,151,7)
    s.bead(55,151,4,GOLD)
    p(LEATHER[1],'-8 147 24 151 48 169 25 214 31 225 -8 233',INK)
    p(LEATHER[3],'0 155 23 157 39 169 14 163 2 173 29 174 5 184')
    l(GOLD[4],'1 186 30 177 12 186 26 186')
    for i in range(3):
        with s.at(11+i*6,180+i*14):
            l(GOLD[3],'-19 8 -4 1 2 5 -2 7 -2 4')
            s.bead(-7,5,3)
    for i in range(4):
        flight(s,92+i*12,211,.8,-.78+i*.13,SKIFF)
    vambrace(s,120,142,1.07,-.33,1,GOLD,LEATHER)
    bow_arm(s,166,112,.954,-.06)
    s.relief=True
    s.mat=SILK
    s.rim((SABLE[1],GOLD[5]),'121 17 40 120 133 211',3)
    with s.at(40,120,angle=-.126):
        s.mat=MAIL
        s.rim((INK,LEATHER[3],GOLD[5]),'-49 0 150 0',5)
        for q in [-1,1]:
            p(IVORY[4],[(-47,q*8),(-18,q*8),(-9,q*2),(-40,q*2)],INK)
            l(IVORY[6],[(-41,q*6),(-23,q*6),(-11,q*2)])
        p(GOLD[3],'129 0 136 -8 152 0 134 8',INK)
        p(GOLD[5],'132 -1 137 -7 148 -1')
        l(GOLD[6],'137 -6 151 0')
        s.mat=RAY
        l(FLAME[6],'60 0 136 0')
    fist(s,165,120,1.02,-1.60,1,WARM)
    pull(s,40,120,1.09,-.12)
    vambrace(s,-28,145,1.07,-.49,1,GOLD,SKIFF)
    s.mat=RAY
    for x,y in [(136,108),(160,76),(30,119),(183,104)]:
        spark(s,x,y,GOLD[6],4)
    return s.finish(211)


def ember_head(s):
    """Crown sculpted as a diving sun crow. A single cheek retains the old scars."""
    p,l=s.p,s.l
    face(s,WARM,GOLD,ASH,bold=True,grim=True)
    tresses(s,ASH,knot=False,flowing=False)
    s.mat=FACE
    for i in range(3):
        p(CARMINE[2],[(91+6*i,99+3*i),(103+5*i,86+3*i),(99+5*i,87+3*i)])
        l(CARMINE[5],[(95+6*i,94+3*i),(99+5*i,88+3*i)])
    p(ASH[1],'93 103 109 112 122 113 129 109 126 116 130 122 122 119 116 123 117 120 110 118',ASH[0])
    l(ASH[4],'110 115 114 117 122 117')
    s.bead(76,95,6)
    s.bead(74,102,4,CARMINE)
    s.mat=GILT
    p(GOLD[1],'43 50 70 42 94 31 128 31 141 42 144 58 133 51 119 49 102 54 93 67 79 69 66 76 53 68',INK,2)
    p(GOLD[4],'48 52 74 44 94 34 119 34 135 42 142 53 118 45 94 53 85 66 60 66')
    l(GOLD[6],'65 50 104 33 119 34 129 38')
    for i in (-1,0,1):
        flight(s,77,55,1.18-i*.17,-1.11+i*.32,ASH,CINDER)
    p(ASH[1],'66 55 Q 86 27 94 28 Q 119 17 134 37 140 51 127 45 110 47 96 63',INK,2)
    p(ASH[3],'84 41 Q 111 18 130 36 124 36 128 39 112 34 93 52 99 42')
    p(ASH[4],'80 45 97 28 116 29 106 30 98 33 95 39')
    p(CINDER[3],'90 33 87 16 99 24 101 15 110 27 122 29 124 35 104 30 96 37',CINDER[0])
    p(CINDER[5],'94 31 90 20 99 28 102 24 102 20 107 28 99 29')
    p(GOLD[2],'126 36 133 33 Q 148 35 151 53 144 47 128 45',INK)
    p(GOLD[4],'128 38 136 35 145 43 136 42 132 45')
    l(GOLD[6],'131 36 136 35 143 38')
    p(SABLE[0],'109 35 126 39 122 42 115 41')
    l(GOLD[5],'114 37 122 39 118 40')
    l(GOLD[6],'119 39 121 39')
    s.bead(81,58,12)
    s.bead(81,58,8,CINDER)
    for x,y in [(97,52),(101,49),(110,48)]:
        s.bead(x,y,3)
    l(GOLD[4],'83 68 75 78 67 80')
    s.mat=RAY
    l(CINDER[6],'107 79 112 78',2)
    l(FLAME[4],'110 79 125 72 146 72')
    l(FLAME[6],'112 78 129 73')


def solar_arrow(s,x,y,k,a):
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=MAIL
        s.rim((INK,CINDER[2],GOLD[5]),'-110 0 40 0',7)
        l(CINDER[5],'-106 -2 34 -2')
        for i in [6,13,18]:
            s.rim((GOLD[0],GOLD[5]),[(i,-4),(i,4)],4)
        s.mat=GILT
        p(GOLD[3],'17 0 12 -13 29 -8 50 0 25 9 13 11',GOLD[0])
        p(GOLD[5],'16 -10 32 -5 47 0 24 -1')
        p(CINDER[4],'24 1 33 0 47 0 20 7')
        s.mat=RAY
        l(CINDER[6],'19 0 50 0',2)
        p(CINDER[6],'32 0 22 -4 19 0 24 4')
        s.bead(17,0,5,CARMINE)
        spark(s,29,0,IVORY[6],4)


def hou_yi_awakened():
    s=Scroll(212,['fffdda','fbad23','eb4b0e','911729','330f28'],(67,76),127)
    p,l=s.p,s.l
    s.mat=SKY
    draw_sun(s,79,65,65)
    for i in range(9):
        a=i*math.tau/9
        x,y=polar(78,84,a,78)
        draw_sun(s,x,y,10)
    aureole(s,78,84,90,['351120','b21a0f','ffbb33','fffa94'],9)
    s.flecks([FLAME[4],FLAME[5],GOLD[6]],138,dx=3,dy=-4)
    for u,v,k,a in [(161,88,1.15,-.46),(173,132,2,.24),(29,165,1.27,-.16),(19,110,1.55,.34)]:
        plume(s,u,v,k,a)
    # Three layers of black-and-gold tail feathers break the old archer's silhouette.
    s.mat=FUR
    for i in range(5):
        flight(s,141,115,1.62-i*.08,-.14+i*.27)
    for j in range(4):
        flight(s,55,128,1.39-j*.11,-.63-j*.31)
    s.mat=MAIL
    p(ASH[1],'16 229 28 149 34 113 115 82 162 109 185 136 175 226',INK,2)
    p(ASH[3],'27 176 48 126 127 114 169 158 151 196')
    for y in [178,165,152]:
        for j in range(6):
            with s.at(46+16*j,y-abs(j-3)*5):
                p(ASH[1],'-9 -5 10 -5 9 6 -1 14 -9 5',INK)
                p(ASH[3],'-8 0 7 -3 -1 9')
                l(GOLD[3],'-8 5 -1 12 6 7')
                l(CINDER[5],'-6 -2 1 -4')
    s.mat=FACE
    p(WARM[2],'67 72 123 68 129 123 90 138 73 121',INK,2)
    p(WARM[4],'80 89 116 86 113 112 87 132 80 115')
    s.mat=GILT
    for q in [-1,1]:
        with s.at(84,131,sign=q):
            p(GOLD[1],'0 -4 23 -16 32 -37 35 -30 34 -12 46 -16 28 10 6 18',INK)
            p(GOLD[4],'7 -4 27 -17 33 -31 31 -13 42 -13 19 8')
            l(GOLD[6],'7 -4 23 -15 32 -33')
            s.rim((GOLD[0],GOLD[3],GOLD[6]),'4 23 26 11 50 -7',5)
            for i in range(3):
                s.bead(19+i*7,19-6*i,3)
    s.bead(83,144,15)
    s.bead(83,144,11,CINDER)
    s.mat=FUR
    with s.at(127,57,sign=-1):
        ponytail(s,0,0,ASH,-.25,.89)
    # Reversed head, upturned by a quarter radian to watch the descending suns.
    with s.at(219,47,.978,.409,-1):
        ember_head(s)
    s.mat=GILT
    for i in range(5):
        flight(s,128,150,1.19-i*.05,.34+i*.36)
    p(GOLD[1],'103 146 119 141 130 119 134 125 148 119 171 118 157 139 143 141 155 156 135 151 125 165 121 156 107 161',INK,2)
    p(GOLD[4],'108 147 123 142 130 125 135 129 145 124 166 121 155 133 145 132 134 145 129 139 124 151')
    p(GOLD[6],'134 130 145 127 160 124 145 131 139 136')
    s.bead(129,145,13)
    s.bead(129,145,8,CINDER)
    tassel(s,154,141,1.39,.09,CARMINE)
    # A dark feather cape sweeps across the lower right, catching a hot rim.
    s.mat=FUR
    for i in range(5):
        flight(s,122+i*8,163-i*3,1.4-i*.08,3.36-i*.27,ASH,CINDER)
    s.relief=True
    s.mat=SILK
    p(CINDER[1],'50 120 Q 71 96 103 102 117 112 102 123 84 119 78 127 50 139',INK,2)
    p(CINDER[3],'59 121 Q 81 98 112 110 102 116 93 111 76 122 83 115')
    l(CINDER[5],'68 114 79 108 94 106')
    p(ASH[2],'19 205 46 157 112 179 131 217 108 225 27 227')
    for i in range(6):
        flight(s,30+11*i,174+i*4,1.03,math.pi+.21,ASH,CINDER)
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'34 196 68 210 88 208',6)
    s.bead(62,208,6)
    s.bead(62,208,3,CARMINE)
    p(CARMINE[2],'118 99 Q 175 69 200 103 172 100 165 111 157 116 138 111 140 120 110 132 93 140 85 135',INK,2)
    p(CARMINE[4],'120 103 Q 171 78 196 101 158 95 130 112 106 128')
    l(GOLD[4],'103 135 145 111 149 114 162 114 173 102')
    # Three nocked arrows in one grip, aimed at different depths.
    vambrace(s,152,210,1.32,-2.92,1,GOLD,ASH)
    for x,y,k,a in [(23,151,.76,-2.66),(33,132,.89,-2.41),(49,119,.88,-2.14)]:
        solar_arrow(s,x,y,k,a)
    # A sliver of the far hand braces the last shaft.
    pull(s,38,165,.75,.47,WARM)
    vambrace(s,-12,169,.76,-.03,1,GOLD,ASH)
    fist(s,86,181,1.29,.71,-1,WARM)
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'88 203 120 215 135 210',8)
    s.bead(115,211,7,CINDER)
    s.mat=RAY
    for x,y,k,a in [(150,229,1.69,.46),(183,220,1.12,-.21),(27,222,1.14,-.44)]:
        plume(s,x,y,k,a)
    for x,y,r in [(105,46,4),(117,141,6),(22,118,4),(93,161,5),(140,195,5),(144,217,7)]:
        spark(s,x,y,FLAME[6],r)
    return s.finish(212)
