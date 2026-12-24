"""Seven lotus leaves, two jade wheels and the white fire of Nezha's lotus form."""
import math

from build_gongbi import (
    CARMINE, FACE, FAIR, FUR, GILT, GOLD, INK, IVORY, MAIL, MINT, RAY, ROSE,
    SILK, SKY, Scroll, aureole, eye, fist, mudra, plume, spark, tassel, vambrace,
)
from build_greatsage import clear_scroll, lotus_petal, lotus_throne

PORCELAIN='071c30 0d4059 357581 77aeb1 a2e0d6 cdf6de fffcdb'.split()
WICK='100e2c 28355b 1b7f8c 1ab6be 48eca8 f6fdbe fffff5'.split()
LILY='31162c 792d4b b63e59 e56b75 ffb598 ffe2b8 fffcdf'.split()
BLUE='080e21 111933 1f2e43 314a65 477286 80b1aa c2eace'.split()


def lotus_face(s, expression='command'):
    """Turned forward with a high pearl circlet. The two side heads look away."""
    f=FAIR
    p,l,o=s.p,s.l,s.o
    s.mat=FUR
    # Windswept rear hair. The two flame buns break into separate silhouettes.
    for sign in [-1,1]:
        with s.at(0,0,sign=sign):
            p(BLUE[0],'17 -34 Q 39 -37 45 1 59 15 44 13 Q 49 24 68 28 51 32 61 39 26 35 20 21',INK)
            p(BLUE[2],'35 -20 44 4 49 10 37 6 49 21 54 23 36 19')
            p(BLUE[1],'52 31 39 29 45 27 32 21 34 30')
            l(BLUE[4],'41 -3 45 5 53 12')
            l(BLUE[3],'40 16 51 23 63 27')
            with s.at(35,-32,1,.39):
                p(INK,'-18 -2 Q -19 -16 -2 -18 Q 18 -20 20 -5 Q 25 12 8 19 -10 14')
                p(BLUE[1],'-16 -6 Q 2 -27 17 -7 17 3 8 12 8 -2 5 -6 2 6 -15 5')
                p(BLUE[3],'-13 -6 Q 0 -19 13 -10 7 -10 10 -7 3 -8 6 -6 0 -7 -6 -1')
                l(BLUE[4],'-14 -8 -8 -13 2 -15')
                l(BLUE[2],'12 -2 16 4 10 9',2)
                l(BLUE[6],'9 -14 17 -8 19 -4')
                l(GOLD[4],'-16 -10 -12 -15 -5 -17')
                l(ROSE[4],'13 14 19 7')
                for i in (-1,1):
                    lotus_petal(s,-5+4*i,10-i*3,.49,.76+i*.66,PORCELAIN)
                s.rim((GOLD[0],GOLD[4]),'-13 -6 Q 2 1 3 14',6)
                for j in range(4):
                    s.bead(-10+4*j,-3+j*4,3,LILY if j%2 else GOLD)
    s.mat=FACE
    p(f[1],'-38 -9 Q -38 -45 0 -46 Q 40 -45 38 2 32 20 22 30 5 40 0 41 -8 39 -27 26 -34 17',INK,2)
    p(f[3],'-34 -9 Q -33 -41 3 -37 Q 37 -37 37 1 Q 35 24 3 39 -1 39 -7 37 -25 24 -30 12')
    p(f[4],'-29 -2 -24 -19 Q 2 -43 30 -19 35 -3 33 13 24 26 2 38 -6 34 -23 21')
    p(f[5],'-26 -16 -8 -28 15 -26 32 -15 32 -4 25 0 31 10 30 19 19 28 2 36 -8 32 -20 20 -24 13 -19 4')
    p(f[6],'-16 -10 -9 -19 14 -21 26 -14 31 -4 17 -8 0 -5')
    p(f[6],'1 27 12 27 26 19 21 25 4 34 -1 33 -4 28')
    p(f[4],'-9 -4 -4 5 0 12 4 14 1 16 -3 12 -10 19 -19 16 -21 8')
    for sign in (-1,1):
        with s.at(0,0,sign=sign):
            s.mat=FACE
            p(f[3],'31 2 Q 43 -7 43 4 Q 41 14 33 16 31 14',f[0])
            p(f[1],'36 6 40 2 39 6 38 8 36 9 36 14 33 12')
            l(f[5],'34 4 39 1 42 2')
            s.bead(36,16,3)
            s.bead(36,21,3,MINT)
            s.mat=FACE
            p(f[3],'7 3 9 -6 31 -12 31 0 22 5')
            p(f[4],'9 4 19 -4 28 -6 26 4')
            p(f[6],'12 10 25 8 28 10 27 14 20 14')
            p(f[3],'16 14 25 11 21 15')
            l(ROSE[4],'23 14 27 11')
            l(f[3],'21 17 24 15')
            # Eyes share the jade reflection of the spear. Outward heads have
            # distinct expressions, so the three profiles still work at 100px.
            if expression=='serene':
                eye(s,17,3,1.07,-.075,-1,MINT,shut=True)
                p(BLUE[0],'6 -4 Q 14 -11 27 -9 19 -7 8 -1')
            else:
                p(BLUE[0],'7 5 Q 15 -2 25 -3 31 -5 24 6 17 9 10 8')
                p(IVORY[6],'9 5 Q 18 -1 25 0 23 5 18 8 12 7')
                o(MINT[0],16,4,5,4)
                o(INK,16,3,3,3)
                l(MINT[3],'13 6 16 7 19 6')
                l(MINT[5],'16 7 18 6')
                l(IVORY[6],'14 3 14 4',2)
                l(INK,'9 4 19 -1 26 -2',2)
                p(BLUE[0],'4 -3 Q 11 -3 19 -10 29 -12 24 -7 13 -2 7 -1')
                l(BLUE[2],'6 -2 17 -6')
                l(f[6],'13 8 20 8')
                l(GOLD[5],'18 6 20 5')
                l(INK,'23 0 29 -2 26 2')
    s.mat=FACE
    p(f[3],'-2 10 -4 15 -1 17 3 15 0 14')
    l(f[1],'-3 16 -1 17')
    l(f[6],'0 10 0 14 2 15')
    if expression=='wrath':
        p(f[1],'-9 25 -3 20 3 20 10 24 7 27 -6 27')
        l(f[6],'-5 22 1 21 6 22')
    else:
        p(f[4],'-8 22 -1 24 10 22 4 26 -3 27')
        l(f[0],'-9 22 -2 23 7 22 11 20',2)
        l(f[6],'-4 27 0 27 4 26')
    # A lotus brand replaces the single vermilion spark.
    p(CARMINE[3],'-8 -16 0 -11 8 -17 5 -8 0 -5 -5 -9',CARMINE[1])
    p(CARMINE[4],'-3 -15 0 -23 4 -14 0 -8',CARMINE[1])
    l(LILY[6],'0 -18 0 -12')
    s.dot(GOLD[6],0,-9)
    # Loose bangs and a carved gold crest.
    s.mat=FUR
    p(BLUE[0],'-36 12 -39 -13 Q -44 -44 -13 -48 Q 17 -55 33 -34 Q 47 -21 33 14 29 -7 24 -14 Q 8 -18 2 -29 Q -3 -20 -15 -14 -11 -24 Q -27 -18 -29 7 -34 0',INK,2)
    p(BLUE[1],'-34 -4 Q -43 -28 -15 -42 7 -44 21 -37 7 -36 -8 -27 -12 -18 -14 -27 -26 -13 -28 -6 -29 -11')
    p(BLUE[2],'-36 -17 -30 -28 -15 -36 -6 -36 -14 -32 -20 -24 -21 -28')
    p(BLUE[2],'9 -35 24 -32 35 -17 23 -23 22 -21')
    l(BLUE[4],'-31 -23 -25 -30 -17 -32')
    l(BLUE[3],'25 -29 Q 34 -16 34 -7')
    l(BLUE[3],'0 -34 Q -12 -31 -14 -19')
    l(INK,'-19 -24 Q -32 -10 -25 1')
    l(INK,'20 -28 Q 31 -18 25 -12')
    s.mat=GILT
    for sign in [-1,1]:
        with s.at(0,0,sign=sign):
            p(GOLD[3],'0 -34 19 -41 28 -52 27 -43 22 -36 35 -41 26 -33 8 -30',GOLD[0])
            p(GOLD[5],'4 -34 20 -40 27 -49 22 -37')
            l(GOLD[6],'8 -34 18 -38 27 -49')
            s.bead(16,-34,3)
            lotus_petal(s,3,-33,.61,.6,MINT)
    lotus_petal(s,0,-32,.83,0,LILY)
    s.bead(0,-31,8)
    s.bead(0,-31,5,MINT)
    spark(s,-2,-34,'fffdec',4)


def carved_leaf(s,x,y,k=1,a=0,t=PORCELAIN,stone=MINT):
    """One carved petal pauldron, with the filigree set back from the edge."""
    with s.at(x,y,k,a):
        p,l=s.p,s.l
        s.mat=GILT
        p(GOLD[1], '0 3 Q -24 -9 -9 -30 Q -3 -40 -3 -49 Q 24 -22 11 -6 0 3',GOLD[0],2)
        p(GOLD[4], '0 0 Q -21 -14 -7 -31 -2 -47 Q 13 -26 12 -15 Q 12 -6 0 0')
        l(GOLD[6],'-10 -9 -13 -17 -9 -27 -6 -32 -3 -45',2)
        s.mat=MAIL
        p(t[2],'0 -2 Q -16 -16 -7 -28 -3 -42 Q 19 -19 0 -2',t[0])
        p(t[4],'-2 -4 Q -15 -18 -5 -28 -3 -39 Q 5 -23 0 -11')
        p(t[6],'-4 -9 -10 -17 -8 -24 -5 -29 -3 -36 -3 -24 -5 -21 -3 -19')
        p(t[3],'1 -11 4 -22 2 -29 9 -20 6 -13')
        s.mat=GILT
        l(GOLD[4],'-2 -34 0 -23 -1 -14 4 -18')
        l(GOLD[6],'-4 -23 -1 -18')
        s.bead(0,-9,5)
        s.bead(0,-9,3,stone)


def shoulder(s,x,y,k=1,angle=0,sign=1):
    with s.at(x,y,k,angle,sign):
        s.mat=MAIL
        s.p(MINT[1], '-18 -2 Q -11 -23 5 -19 23 -5 25 10 13 19 -4 16 -24 10',INK,2)
        for j in range(-1,2):
            carved_leaf(s,j*7,4,.81,.80+j*.65,MINT if j==0 else PORCELAIN,LILY if j==0 else MINT)
        s.mat=GILT
        s.rim((GOLD[0],GOLD[3],GOLD[6]),'-17 3 Q 1 22 29 0',7)
        s.bead(1,11,8)
        s.bead(1,11,5,LILY)
        for j in range(3):
            s.bead(9+j*6,11-j*3,3,MINT)


def lotus_cuirass(s):
    p,l=s.p,s.l
    s.mat=MAIL
    p(BLUE[1],'39 116 98 104 153 114 138 202 158 235 34 227 55 188',INK,2)
    p(MINT[2],'66 155 126 156 135 187 94 205 54 187')
    for i in range(4):
        s.rim((MINT[0],MINT[3],PORCELAIN[4]),[(59,146+12*i),(92,166+11*i),(133,146+12*i)],8)
    s.mat=FACE
    p(FAIR[3],'78 81 113 84 114 107 143 118 103 148 59 118 77 103',INK,2)
    p(FAIR[5],'84 102 107 101 112 115 125 118 100 132')
    s.mat=SILK
    p(ROSE[2],'61 104 99 123 135 103 141 112 123 133 87 140 52 118',ROSE[0])
    p(ROSE[4],'64 110 94 125 119 118 131 111 117 127 93 135')
    p(ROSE[5],'97 129 128 115 117 122')
    for sign in [-1,1]:
        with s.at(96,132,sign=sign):
            s.mat=MAIL
            p(PORCELAIN[3],'2 -4 18 -11 43 -35 33 -2 8 24',INK,2)
            p(PORCELAIN[5],'7 0 35 -23 29 -5 20 1 16 6 28 3 9 21')
            l(PORCELAIN[6],'12 0 29 -11 26 -5 17 3')
            s.mat=GILT
            s.rim((GOLD[0],GOLD[3],GOLD[6]),'2 -6 Q 21 -11 43 -34',5)
            s.rim((GOLD[0],GOLD[4]),'6 21 33 0 36 -10',4)
            for j in range(3):
                s.bead(19+5*j,7-5*j,3)
    for i in (-2,-1,0,1,2):
        carved_leaf(s,96+9*i,177-abs(i)*4,.95,math.pi-i*.43,LILY if i==0 else PORCELAIN)
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'52 167 Q 96 197 140 167',9)
    s.bead(96,180,13)
    s.bead(96,180,9,MINT)
    s.bead(96,152,11)
    s.bead(96,152,7,ROSE)
    lotus_petal(s,96,148,.64,0,PORCELAIN)


def spear_tip(s,x,y,k=1,angle=0):
    p,l=s.p,s.l
    with s.at(x,y,k,angle):
        s.mat=MAIL
        p(PORCELAIN[1], '0 -8 18 -10 42 0 19 9 0 8 -4 4 1 0 -5 -6', INK,2)
        p(PORCELAIN[5], '0 -6 18 -9 40 0 19 0 3 4')
        p(PORCELAIN[6], '0 -6 18 -8 37 0 17 -4')
        p(MINT[3], '4 2 18 0 36 0 18 7 2 6')
        p(MINT[1], '6 2 21 0 10 5 3 4')
        l(PORCELAIN[6], '17 -9 42 0')
        l(PORCELAIN[6], '24 4 31 2')
        # Two scalloped side blades create the seed-pod silhouette.
        s.mat=GILT
        p(GOLD[2],'-8 0 0 -7 11 -12 16 -17 13 -11 6 -5 1 0 10 6 16 12 17 16 11 12 2 9',GOLD[0])
        l(GOLD[6],'-2 -3 10 -10 14 -12')
        l(GOLD[5],'-3 2 8 9 15 13')
        for q in (-1,1):
            lotus_petal(s,-4,q,.53,1.57+q*.64,PORCELAIN)
        s.bead(1,0,7)
        s.bead(1,0,5,LILY)
        s.mat=RAY
        l(WICK[6], '7 -1 14 -3 21 -2 31 0 42 0')
        l(WICK[5], '14 2 18 3 23 2')


def fire_spear_awakened():
    s=clear_scroll()
    s.rim((INK,MINT[1],MINT[3]), '3 24 59 24',7)
    s.l(WICK[6],'2 22 47 22')
    for x in [3,9,31,35,43]:
        s.rim((INK,GOLD[3]),[(x,20),(x,28)],4)
        s.l(GOLD[6],[(x-1,20),(x-1,24)])
    with s.at(47,26):
        for i in [-1,1]:
            plume(s,0,i*4,.83,-1.57-i*.48,i,WICK)
        s.p(ROSE[2],'0 0 -4 9 -20 10 -27 17 -18 13 -4 14 1 6',ROSE[0])
        s.l(ROSE[5],'-1 4 -6 10 -14 10 -23 14')
    spear_tip(s,52,24,1,0)
    return s.image.crop((0,0,96,48))


def wheel(s,x,y,k=1):
    with s.at(x,y,k):
        for i in range(7):
            with s.at(0,0,angle=i*math.tau/7):
                s.mat=RAY
                plume(s,0,-20,.433,1.19,1,WICK)
        s.mat=GILT
        for radius,width,c in [(23,7,GOLD[0]),(22,5,GOLD[4]),(21,3,MINT[4]),(19,1,MINT[1]),(16,1,WICK[6])]:
            s.o(None,0,0,radius,edge=c,w=width)
        for i in range(7):
            with s.at(0,0,angle=i*math.tau/7):
                lotus_petal(s,0,-20,.43,math.pi,LILY)
                s.bead(0,-20,3)
                s.l(GOLD[6],'2 -22 8 -21 12 -18')
        for u,v in [(17,16),(-16,-15)]:
            spark(s,u,v,WICK[6],4)


def wind_fire_wheel_awakened():
    s=clear_scroll()
    wheel(s,32,32)
    return s.image.crop((0,0,64,64))


def ribbon(s,x,y,k=1,a=0,q=1,t=ROSE):
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        s.mat=SILK
        p(t[1],'0 0 C 48 -38 65 24 96 -16 Q 92 3 79 6 Q 106 -4 109 21 Q 112 41 82 58 Q 100 47 97 24 Q 93 14 74 19 C 42 28 28 -6 0 25',t[0],2)
        p(t[3],'2 3 C 34 -30 69 20 91 -7 Q 83 9 61 7 Q 16 -6 2 21')
        p(t[4],'13 -1 Q 26 -13 55 2 44 -1 39 1 51 7 29 2 13 6')
        p(t[3],'66 13 Q 107 0 107 22 Q 106 33 99 42 105 21 92 17 79 15')
        p(t[5],'73 12 Q 95 1 105 17 99 13 98 19 95 12 87 13')
        l(t[5],'4 1 Q 27 -17 57 1')
        l(GOLD[5],'49 12 Q 74 22 88 9 100 10 106 17')
        l(GOLD[5],'27 -5 39 -3 56 4')
        l(t[4],'45 10 64 11 79 8')


def ring(s,x,y,k=1,a=0):
    with s.at(x,y,k,a):
        s.mat=GILT
        for r,w,c in [(27,7,GOLD[0]),(26,5,GOLD[3]),(26,2,GOLD[5]),(22,1,GOLD[6])]:
            s.o(None,0,0,r,edge=c,w=w)
        for i in range(8):
            with s.at(0,0,angle=i*math.tau/8):
                s.bead(0,24,4)
                s.bead(0,24,2,MINT)
                s.l(GOLD[6],'4 25 8 24 11 22')
                s.l(GOLD[2],'4 24 10 22')


def nezha_awakened():
    s=Scroll(777,['fffad9','ade3c2','2d9485','0d475f','17112c'],(94,78),128)
    p,l=s.p,s.l
    aureole(s,93,84,80,[MINT[2],MINT[4],MINT[5],GOLD[6]],14)
    s.flecks([PORCELAIN[6],GOLD[4],ROSE[4]],114,dx=-2,dy=1)
    for i in range(-3,4):
        a=i*.51
        with s.at(96,85,angle=a):
            s.mat=SKY
            lotus_petal(s,0,-39,1.33,0,PORCELAIN)
    # Seven jade flames on the outer circle.
    s.mat=SKY
    for x,y,k,a in [(14,125,1.5,.14),(179,143,1.98,-.21),(164,66,1.05,.35),(28,85,1.25,-.34)]:
        plume(s,x,y,k,a,1,WICK)
    for x,y,k,a in [(27,199,1.89,-.57),(166,199,1.86,.46)]:
        wheel(s,x,y,k)
    ribbon(s,90,119,1.12,.18,1)
    ribbon(s,78,86,.94,.56,-1)
    # Receding hands grip the wheel of heaven and raise a white lotus fire.
    with s.at(92,143):
        p(BLUE[1], '-37 -29 -65 -3 -74 -12 -65 19 -42 7 46 14 77 20 83 8 76 -8 53 -11 37 -22',INK)
        p(MINT[2],'-46 8 -72 17 -70 2 -61 4 -37 -12 53 -11 73 6 74 15')
    vambrace(s,39,149,.81,-2.06,1,IVORY,MINT)
    ring(s,28,105,1.01,-.19)
    fist(s,23,128,.81,.19,-1)
    vambrace(s,145,155,.84,-.95,1,IVORY,MINT)
    mudra(s,171,111,.78,-.14,-1)
    s.mat=RAY
    plume(s,171,86,.79,-.09,1,WICK)
    # Mantle of overlapping lotus plates. The previous gold mail is gone.
    with s.at(1,-3,1,.018):
        lotus_cuirass(s)
    shoulder(s,45,136,1.02,-.19,-1)
    shoulder(s,149,133,1.00,.23,1)
    # Three-quarter bow with the jade and vermilion knots.
    with s.at(94,69,1.095,-.086):
        lotus_face(s)
    s.mat=RAY
    for x,y in [(51,33),(127,37),(94,52),(24,102),(159,122)]:
        spark(s,x,y,IVORY[6],3)
    # Foreground arm crops a circle out of the opposite side of the painting.
    s.relief=True
    s.mat=SILK
    p(MINT[2],'123 163 141 146 157 145 165 162 146 182 127 188 139 214 105 228 85 192',INK,2)
    p(MINT[4],'154 157 148 166 133 173 124 184 132 201 144 195 138 187 160 174')
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'152 141 146 157 122 170',6)
    vambrace(s,146,166,.75,2.54,1,GOLD,PORCELAIN)
    # A pearl-white spear points down the opposite diagonal to the first pose.
    ribbon(s,98,219,1.03,-.13,1)
    with s.at(81,165,angle=.85):
        s.mat=MAIL
        s.rim((INK,MINT[1],PORCELAIN[5]), '-83 0 146 0',11)
        l(MINT[3],'-80 2 142 2',4)
        l(WICK[6],'-80 -3 140 -3',2)
        for x in (-71,-52,-46,8,19,69,74,94):
            s.rim((GOLD[0],GOLD[3]),[(x,-8),(x,8)],5)
            l(GOLD[6],[(x,-6),(x,-1)])
        spear_tip(s,-62,0,1.46,math.pi)
    fist(s,111,199,1.08,.85)
    # Left hand seals the heart, with a second ring rotating around the wrist.
    s.mat=FACE
    p(FAIR[2],'37 148 25 171 38 201 61 215 72 185 55 159',INK,2)
    p(FAIR[4],'31 169 36 155 50 159 52 183 36 181')
    p(FAIR[5],'34 173 36 163 43 156 49 166 37 175')
    s.rim((GOLD[0],GOLD[4]),'29 161 43 155 50 156 56 161',5)
    s.bead(40,158,4,MINT)
    s.l(FAIR[1],'27 171 34 180 46 185')
    s.mat=GILT
    vambrace(s,44,191,.96,-.65,1,GOLD,MINT)
    mudra(s,86,152,1.19,.15)
    s.bead(83,166,5)
    s.bead(83,166,3,LILY)
    s.mat=RAY
    spark(s,90,118,WICK[6],5)
    l(WICK[5],'93 101 94 107 91 115')
    lotus_throne(s,32,228,.85,PORCELAIN)
    lotus_throne(s,157,234,.83,LILY)
    for x,y,k,a in [(18,52,.65,-.5),(136,85,.33,.52),(170,188,.84,1.18),(58,184,.42,.55),(119,132,.36,-.35)]:
        lotus_petal(s,x,y,k,a,LILY)
    s.mat=RAY
    for x,y in [(17,127),(121,111),(67,175),(123,200),(98,153)]:
        spark(s,x,y,PORCELAIN[6],4)
    return s.finish(777)


def nezha_grip_awakened():
    s=clear_scroll()
    fist(s,140,109,.8,-.72)
    fist(s,43,97,.78,.49)
    # The two new lotus rings keep the grip legible over the emissive blade.
    for x,y,k in [(146,112,.7),(41,104,.62)]:
        s.bead(x,y,3*k,MINT)
    return s.image.crop((0,0,192,168))


def nezha_avatar_awakened():
    s=clear_scroll()
    p,l=s.p,s.l
    # Seven giant leaves replace the crimson crossed streamers of the first form.
    for i in [-3,3,-2,2,-1,1,0]:
        with s.at(96,103,angle=i*.352):
            carved_leaf(s,0,-23,1.6,0,MINT if i%2 else PORCELAIN)
            s.bead(0,-85,5)
            s.bead(0,-85,3,LILY)
    for q in [-1,1]:
        with s.at(96,0,sign=q):
            # Outermost hand raises a white flame over a ring-tipped bracer.
            p(PORCELAIN[2],'29 74 57 61 72 50 85 58 83 73 68 75 22 99',INK,2)
            p(PORCELAIN[4],'40 74 72 57 79 68 58 73 73 63')
            p(PORCELAIN[5],'47 71 68 62 76 63 57 73')
            vambrace(s,76,62,.74,-1.37,1,GOLD,MINT)
            fist(s,84,26,.61,.24,1)
            plume(s,82,17,.39,.22,1,WICK)
            for x,y in [(78,33),(82,34),(86,34)]:
                s.bead(x,y,2,GOLD)
            # The lower arms are silhouetted against a scalloped sea-green sash.
            p(MINT[2],'12 43 42 64 38 80 53 79 59 96 Q 77 116 93 103 87 122 70 128 57 121 40 122 52 149 18 136',INK,2)
            p(MINT[4],'34 79 Q 54 91 51 104 61 104 58 111 74 121 87 112 73 126 58 116 46 118')
            p(ROSE[3],'17 93 41 119 51 126 63 128 82 139 61 144 52 134 30 130',ROSE[0])
            p(ROSE[5],'35 119 67 130 75 136 48 128')
            p(ROSE[4],'49 127 64 130 75 136 68 135 75 139 66 138')
            l(GOLD[5],'51 132 60 138 65 141')
            l(MINT[5],'54 113 73 123 80 120')
            l(GOLD[6],'51 118 69 124 86 114')
            p(FAIR[3],'13 75 37 73 58 88 64 99 62 104 37 99 7 93',INK,2)
            p(FAIR[5],'38 80 52 86 56 93 46 90')
    for x,y,a,expression in [(51,52,-.24,'serene'),(141,51,.24,'wrath')]:
        with s.at(x,y,.43,a):
            lotus_face(s,expression)
        s.rim((GOLD[0],MINT[3],GOLD[6]),[(x-13,y+19),(x+1,y+24),(x+12,y+17)],6)
    p(BLUE[1],'66 86 96 75 118 82 135 124 108 151 96 162 67 140 53 115',INK,2)
    for sign in [-1,1]:
        with s.at(96,113,sign=sign):
            p(MINT[2],'1 -29 28 -41 27 -7 7 14 24 18 1 42',INK)
            p(PORCELAIN[4],'1 -17 21 -26 13 -6 1 12')
            s.rim((GOLD[1],GOLD[3],GOLD[6]),'1 13 25 -12',5)
            s.rim((GOLD[1],GOLD[3],GOLD[6]),'1 21 21 6',5)
            for j in range(2):
                lotus_petal(s,7+11*j,14,.91,math.pi-.39-j*.52,PORCELAIN if j else LILY)
    carved_leaf(s,96,134,.63,math.pi,MINT)
    s.bead(96,132,11)
    s.bead(96,132,8,LILY)
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'64 65 96 93 128 65',7)
    s.bead(96,90,9)
    s.bead(96,90,6,LILY)
    for q in (-1,1):
        with s.at(96,95,sign=q):
            s.rim((MINT[1],MINT[4]),'7 18 20 2 9 7',5)
            l(GOLD[6],'8 11 18 4 14 4')
            l(GOLD[4],'30 25 37 35 51 41')
            for x,y in [(7,-7),(14,-11),(18,-18),(22,-21)]:
                s.bead(x,y,3)
            tassel(s,33,27,.85,-.74,ROSE)
    with s.at(96,53,.677,-.06):
        lotus_face(s)
    # The sash-bearing fist remains aligned with the old silk emitter.
    vambrace(s,149,96,.66,-1.12,1,GOLD,MINT)
    fist(s,161,68,.73,-.91)
    # Forward arms, shoulder plates and two opposing hand seals.
    for x,y,k,q in [(62,88,.72,-1),(129,87,.66,1)]:
        with s.at(x,y,sign=q):
            p(FAIR[2],'-9 5 21 1 33 28 30 35 11 34',INK,2)
            p(FAIR[5],'9 8 22 11 29 26 17 25')
            shoulder(s,0,0,k,.02)
    vambrace(s,34,118,.53,-1.13,1,GOLD,MINT)
    vambrace(s,52,122,.79,-.31,1,GOLD,PORCELAIN)
    mudra(s,91,111,.83,.21)
    vambrace(s,159,121,.51,.63,-1,GOLD,MINT)
    s.image.alpha_composite(nezha_grip_awakened(),(0,0))
    for x,y in [(29,39),(56,93),(97,38),(93,84),(118,127),(153,35),(147,89)]:
        spark(s,x,y,IVORY[6],4)
    return s.image.crop((0,0,192,168))
