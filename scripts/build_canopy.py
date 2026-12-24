"""Ao Bing. The young guardian steadies a spear, then calls the ice dragon."""
from build_blacktide import BRINE
from build_dragonpair import ICE, SNOW, dragon, frost_horn
from build_earthmother import sky_gem
from build_gongbi import (
    FACE, FUR, GEM, GILT, GOLD, INK, IVORY, MAIL, RAY, SILK, SKY,
    Scroll, aureole, face, fist, mudra, ponytail, spark, tresses, vambrace,
)
from build_marshals_jie import scales
from build_mercy import sea_silk, tranquil
from build_river import waves

SAPPHIRE='0a1330 0f2049 163369 155ba0 228aba 59d4e0 bdf3e4'.split()
SKIN='35182f 73304d aa515f dc8480 f2b399 ffddbe fff7df'.split()
MOREL='120d2b 221938 423262 695092 9773bd e6b9fc fff3ff'.split()
SEASHELL='131b3b 2c4470 5679a3 8ab7c4 c0dfd4 f8ffe5 ffffff'.split()
EMERALD='0b1634 103955 106670 169674 41bea0 88efd1 efffff'.split()
NIGHT='080e22 0b173d 1c214c 203777 325997 5a9dbf 99d5da'.split()


def prince(s,t=SAPPHIRE,h=BRINE,f=SKIN):
    p,l=s.p,s.l
    face(s,f,h,t,smiles=True)
    tresses(s,t,knot=False,flowing=False)
    s.mat=FACE
    p(f[4],'90 64 101 60 120 67 119 73 101 69')
    p(f[5],'97 62 112 62 119 70 111 70 100 68')
    p(f[4],'127 67 132 65 138 63 139 70 131 72')
    p(NIGHT[0],'89 61 102 65 120 70 118 72 101 69 95 67')
    p(NIGHT[0],'126 71 137 64 141 64 139 67 128 74')
    p(NIGHT[0],'92 71 108 73 119 77 119 79 109 78 104 83 98 81 96 77')
    p(IVORY[6],'98 76 107 76 113 78 115 81 107 84 102 83')
    p(NIGHT[0],'104 76 113 78 113 82 110 84 106 84 104 81')
    p(h[4],'106 77 111 78 111 82 108 83 105 80')
    l(INK,'109 78 109 81',2)
    s.o(IVORY[6],107,78,1)
    l(h[6],'107 82 110 82')
    l(f[2],'95 82 100 85 104 86')
    l(f[6],'98 87 109 88')
    p(t[1],'129 79 134 74 140 73 138 80 133 78')
    p(h[3],'133 77 137 76 136 81 133 82')
    l(INK,'135 76 135 79')
    s.dot(h[6],133,78)
    p(f[5],'107 95 121 95 133 98 131 105 118 105 111 101')
    l(f[1],'110 98 116 100 126 100 130 99')
    l(f[4],'116 102 123 103')
    p(f[6],'120 104 126 104 124 105 120 105')
    # A trinity of small cheek scales repeats along the cheek guard.
    for i in range(3):
        with s.at(91+i*4,87+i*3):
            p(h[3],'-2 -2 2 0 1 3 -2 1')
            l(h[6],'-1 -2 2 0')
    s.mat=FUR
    p(t[1],'72 61 89 36 122 40 Q 127 61 102 65 112 58 97 63 103 55 92 59 78 78',INK)
    p(t[2],'89 59 91 45 108 37 121 42 117 52 108 61 110 53 101 60 106 52')
    p(t[4],'99 43 111 39 113 46 102 53 103 48 93 56')
    l(t[5],'82 54 96 46 100 42 111 39')
    l(t[4],'116 40 117 51 111 57')
    p(t[1],'117 39 131 43 145 54 142 72 138 58 135 65 131 55 128 57')
    p(t[3],'122 44 134 47 141 55 134 52 130 54')
    l(t[5],'128 46 136 49')
    p(t[3],'74 73 Q 80 52 96 49 87 72 85 87 81 79 77 85')
    p(t[4],'79 62 90 54 84 64 82 73')
    s.mat=GEM
    p(h[1],'85 83 61 62 43 58 54 69 50 76 61 79 67 91 82 97',INK,2)
    p(h[3],'79 85 62 74 56 67 49 62 67 68 73 77')
    p(h[5],'67 73 54 68 57 76 69 79 66 80 73 89 79 90')
    l(h[6],'45 59 63 67 77 81')
    l(h[6],'65 83 72 84')
    s.bead(79,93,6,GOLD)
    s.bead(79,93,4,h)
    for i in range(3):
        s.bead(76-i,100+i*5,2,SEASHELL)
    # Two horns are intentionally much smaller than the crowned silhouette.
    frost_horn(s,141,46,.65,-.19,-1,SNOW)
    frost_horn(s,83,49,.911,.071,1,SNOW)
    s.mat=GILT
    s.rim((INK,GOLD[4],GOLD[6]),'71 53 78 45 85 47 95 40',8)
    s.bead(82,48,7,GOLD)
    s.bead(82,48,4,h)
    sky_gem(s,123,58,6,h)


def sea_pike(s,x,y,k=1,a=0,t=EMERALD):
    """A hooked lower blade, faceted upper edge and gold cheek plates."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        g=GOLD
        s.mat=MAIL
        s.rim((INK,SAPPHIRE[2],t[4]),'-128 0 40 0',12)
        l(t[6],'-111 -4 41 -4')
        for z in [-69,-23,17,23]:
            s.rim((g[0],g[4],g[6]),[(z,-7),(z,6)],7)
        p(t[1],'28 -4 11 -17 24 -17 6 -40 32 -29 52 -11 66 -10 80 -14 114 0 79 14 67 14 45 22 37 18 9 30 -4 38 7 24 -9 20 18 12 22 7',INK,2)
        p(t[3],'33 -3 22 -16 23 -13 16 -34 37 -23 55 -7 70 -7 79 -11 101 0 60 10 46 17 36 15 8 30 12 21 -2 20 23 14')
        p(t[5],'28 -2 50 -7 73 -4 103 -1 80 6 48 8 45 14 26 13 10 23 19 12')
        p(t[3],'51 2 94 2 82 5 54 7')
        l(t[6],'14 24 41 10 55 3')
        p(SNOW[3],'48 -7 66 -7 79 -14 113 0 102 3 70 1',INK)
        p(SNOW[6],'53 -7 68 -8 78 -12 107 -1 77 -2')
        p(t[6],'69 -4 85 -6 100 -2 87 -2')
        s.mat=GILT
        p(g[2],'42 10 24 -2 22 -10 8 -15 21 -15 9 -36 35 -19 57 -11 60 -2',INK,2)
        p(g[4],'41 6 27 -6 26 -10 18 -13 27 -12 15 -30 39 -13 57 -7')
        l(g[6],'17 -28 36 -16 51 -11')
        s.bead(42,0,12,g)
        s.bead(42,0,8,SAPPHIRE)
        s.bead(42,0,4,t)
        spark(s,39,-5,t[6],3)


def shell(s,x,y,k=1,a=0,q=1,t=EMERALD,h=SNOW):
    p,l=s.p,s.l
    with s.at(x,y,k,a,q):
        s.mat=MAIL
        for i in range(3):
            with s.at(0,24-i*14,1-i*.025):
                p(t[1],'-28 2 -7 -15 10 -20 31 -14 39 2 15 11 3 16 -12 12 -31 17',INK,2)
                p(t[3],'-25 2 0 -13 25 -13 34 1 15 3 -4 11 -22 6')
                p(t[4],'-21 1 -5 -8 14 -11 5 -6 17 -6 4 0 -3 5')
                s.rim((h[0],h[3],h[6]),'-29 8 -13 3 2 10 16 5 32 -2',6)
                for xx,yy in [(-24,6),(1,8),(18,3)]:
                    s.bead(xx,yy,4,GOLD)
        p(h[2],'-30 -1 -42 -29 -29 -26 -20 -13 -26 -43 -8 -23 -6 -31 6 -19 21 -15 35 -1 19 -4 5 9 -11 -1 -17 4',INK,2)
        p(h[4],'-33 -8 -39 -26 -24 -14 -14 -9 -23 -36 -2 -16 19 -11 27 -5 16 -6 5 4 -5 -1 -24 -1')
        p(h[6],'-39 -25 -32 -23 -20 -10 -13 -6 -22 -30 -12 -17 -1 -11 20 -11 25 -7 -2 -7 -9 -2 -17 -7')
        s.bead(3,-5,13,GOLD)
        s.bead(3,-5,9,t)
        sky_gem(s,3,-5,7,ICE)


def ao_bing():
    s=Scroll(880,['defff1','aae8dd','42abc5','1f518a','122653','091332'],(110,76),130)
    p,l=s.p,s.l
    s.mat=SKY
    aureole(s,98,75,67,[SAPPHIRE[2],ICE[3],ICE[6],GOLD[5]],15)
    s.flecks([ICE[6],SAPPHIRE[5],IVORY[6]],147,(0,0,192,210),4,-1)
    ponytail(s,83,61,SAPPHIRE,.17,1.18)
    ponytail(s,78,55,SAPPHIRE,.63,1.05)
    sea_silk(s,77,54,1,-.11,-1,EMERALD)
    scales(s,102,147,1.04,-.11,EMERALD,GOLD)
    shell(s,145,145,.872,.131,-1,SAPPHIRE)
    s.mat=SILK
    p(NIGHT[1],'67 79 92 102 117 106 136 133 107 152 55 125',INK,2)
    p(NIGHT[4],'73 99 87 110 116 116 126 135 104 127 79 117')
    s.rim((INK,SEASHELL[3],SNOW[6]),'66 111 103 146 137 116',9)
    s.bead(108,142,8,GOLD)
    s.bead(108,142,6,ICE)
    with s.at(0,-5,1.05,.05):
        prince(s)
    shell(s,42,139,1.13,-.17,1)
    s.relief=True
    sea_silk(s,66,186,.953,.25,-1,SAPPHIRE)
    vambrace(s,11,212,1.21,-.13,1,GOLD,SAPPHIRE)
    sea_pike(s,79,194,1.028,-.367)
    fist(s,79,195,1.196,-.367,1,SKIN)
    s.mat=RAY
    for x,y in [(37,130),(122,49),(87,20),(121,158),(75,105),(153,116)]:
        spark(s,x,y,SNOW[6],4)
    return s.finish(880)


def silvery_hair(s,x,y,t=SEASHELL):
    p,l=s.p,s.l
    with s.at(x,y):
        s.mat=FUR
        p(t[2],'-41 45 Q -62 5 -31 -35 -17 -44 5 -49 28 -39 Q 64 -4 39 48 35 62 10 75 -28 77',INK,2)
        for q in (-1,1):
            with s.at(0,0,1,0,q):
                p(t[3],'19 -28 Q 47 -19 39 11 Q 29 37 53 55 47 52 81 78 60 75 69 87 Q 21 69 21 22')
                p(t[4],'26 -25 Q 41 -11 32 19 35 32 36 27 Q 40 51 69 71 57 64 61 72 Q 25 51 29 24 26 28 26 9')
                p(t[6],'31 0 33 26 29 20 Q 32 47 51 55 37 48 41 52 Q 20 21 31 0')
                l(t[5],'39 -1 43 6 40 27 43 38 50 44')
                l(t[6],'32 39 36 50 51 62 66 66')


def star_prince(s,x,y,k=1,t=SEASHELL,f=SKIN,h=EMERALD,g=GOLD):
    """A colder gaze, widening cheek fins and an antler crown tipped with gold."""
    p,l=s.p,s.l
    with s.at(x,y,k):
        tranquil(s,f,shut=False,masculine=True)
        for q in (-1,1):
            with s.at(0,0,1,0,q):
                s.mat=FACE
                p(f[5],'4 -16 25 -18 30 -14 29 -1 14 -7 10 -4 2 -8')
                p(f[4],'4 -9 22 -13 28 -6 17 -2 9 -3 4 -1')
                p(NIGHT[1],'4 -4 12 -12 24 -13 28 -18 26 -10 19 -9 8 -4')
                l(h[3],'9 -7 17 -11 21 -11')
                p(t[0],'5 1 12 -2 21 -3 29 -7 27 0 21 5 10 5')
                p(IVORY[6],'7 2 13 -1 23 -1 20 4 12 5')
                s.o(h[0],15,1,5,4)
                s.o(h[4],15,1,3,3)
                l(INK,'15 -2 15 3',2)
                l(h[6],'13 4 16 4 17 3')
                s.dot(h[6],13,0)
                l(NIGHT[1],'8 1 12 -1 25 -3',2)
                l(f[3],'15 7 21 6 25 3')
                for i in range(3):
                    with s.at(19+i*4,15-i*3,.836):
                        p(h[3],'-2 0 2 -2 2 1 -2 3')
                        l(h[5],'-2 0 2 -2')
                s.mat=GEM
                p(h[2],'29 -4 41 -12 58 -18 51 -5 41 -1 45 1 36 5 41 8 29 16',INK,2)
                p(h[4],'34 -1 55 -15 48 -5 41 -4 43 -7')
                p(h[5],'33 1 42 -1 37 6 34 3 31 8')
                l(h[6],'35 -6 48 -14 56 -17')
                s.mat=FUR
                p(t[2],'0 -25 12 -39 32 -30 38 -12 Q 31 -20 33 1 29 24 35 35 Q 24 25 27 8 26 -5 29 -21 23 -18 16 -19 10 -13 7 -16',INK)
                p(t[4],'1 -25 12 -36 27 -31 34 -19 29 -20 27 -27 13 -20 9 -20 7 -16')
                p(t[5],'3 -25 13 -34 18 -27 28 -26 16 -24 7 -20')
                p(t[6],'24 -18 30 -23 31 -14 29 6 27 1')
                l(t[5],'27 -24 31 -29 38 -14')
                l(t[6],'28 13 30 23 33 28')
                s.mat=GILT
                s.bead(36,12,6,g)
                s.bead(36,12,4,h)
                for i in range(5):
                    s.bead(38+i,20+i*5,3,SNOW)
                sky_gem(s,42,45,6,ICE)
        s.mat=GEM
        p(h[1],'-6 -17 -1 -27 6 -19 0 -9',INK)
        p(h[4],'-4 -17 0 -24 1 -18 0 -12')
        l(h[6],'-2 -19 -1 -22')
        s.mat=FACE
        p(f[5],'-11 19 8 18 11 21 5 26 -9 25')
        l(f[1],'-9 20 -3 22 6 22 10 19')
        l(f[4],'-3 23 4 23')
        for q in [-1,1]:
            with s.at(0,0,1,0,q):
                frost_horn(s,34,-31,.786,.132,-1,SNOW)
                s.mat=GILT
                p(g[2],'-1 -27 10 -38 21 -50 22 -37 34 -47 31 -37 46 -36 39 -32 42 -25 29 -20 17 -22 14 -26',INK,2)
                p(g[4],'4 -29 11 -35 20 -47 20 -35 31 -44 25 -32 44 -35 30 -29 38 -26 27 -24 20 -30')
                l(g[6],'10 -31 17 -38 17 -33 30 -42')
                s.bead(29,-28,8,g)
                s.bead(29,-28,5,ICE)
        s.mat=GILT
        p(g[2],'-15 -33 -6 -46 0 -64 6 -47 15 -32 0 -26',INK,2)
        p(g[4],'-13 -33 -2 -44 0 -54 2 -40 12 -33 0 -29')
        p(g[6],'-10 -33 0 -47 -2 -34')
        sky_gem(s,0,-35,10,h)


def canopy(s,x,y,t=MOREL,g=GOLD):
    """An arched constellation canopy. Four pendant strings terminate in stars."""
    with s.at(x,y):
        p,l=s.p,s.l
        s.mat=SKY
        for q in (-1,1):
            with s.at(0,0,1,0,q):
                s.rim((t[1],t[3],t[5]),'0 0 23 5 51 17 78 21 89 17',5)
                p(t[2],'-2 2 Q 52 18 86 19 74 28 63 24 50 30 26 20 2 22',t[0],2)
                p(t[3],'3 5 56 18 82 20 73 23 50 20 44 24 21 16')
                p(t[4],'10 6 44 17 69 19 46 21 34 18 37 15')
                l(t[5],'7 6 39 15 65 19')
                l(t[5],'41 19 49 24 61 19')
                s.rim((g[1],g[4]),'0 11 23 18 47 26 65 20 79 26 86 18',4)
                for i in range(3):
                    with s.at(52+14*i,24-3*(i==1)):
                        s.bead(0,0,4,g)
                        s.l(ICE[5],'0 0 0 55')
                        n=4+2*i
                        for j in range(n):
                            s.bead(0,j*6+6,2,g if j%2 else ICE)
                        s.bead(0,n*6+9,5,g)
                        spark(s,0,n*6+9,IVORY[6],9)
                spark(s,32,12,ICE[6],4)
        s.bead(0,3,8,g)
        s.bead(0,2,5,ICE)
        spark(s,0,3,ICE[6],12)


def ao_bing_awakened():
    s=Scroll(881,['d1ffff','8adced','5976de','332778','130e37','090e25'],(91,88),129)
    p,l=s.p,s.l
    s.mat=SKY
    aureole(s,94,90,76,[ICE[2],MOREL[4],MOREL[5],SNOW[6]],21)
    s.flecks([SNOW[6],ICE[5],GOLD[5]],181,(0,0,192,200),3,-2)
    canopy(s,92,8)
    silvery_hair(s,89,84)
    scales(s,92,151,.997,.06,SAPPHIRE,GOLD)
    shell(s,147,155,.95,.031,-1,EMERALD)
    shell(s,32,151,.84,-.10,1,EMERALD)
    s.mat=SILK
    p(SAPPHIRE[2],'42 119 63 100 112 96 139 118 136 140 93 160 63 143',INK,2)
    p(SAPPHIRE[4],'52 120 76 112 107 117 122 110 128 135 94 154 104 139 86 147 67 140')
    p(ICE[5],'57 123 85 134 76 135 90 143 67 133')
    s.rim((INK,GOLD[4],GOLD[6]),'47 127 65 135 90 156 106 142 135 134',8)
    s.bead(89,153,9,GOLD)
    s.bead(89,153,6,ICE)
    star_prince(s,89,87,1.029)
    s.relief=True
    s.mat=SILK
    p(SAPPHIRE[1],'19 225 22 180 41 170 61 177 76 211 108 226',INK,2)
    p(SAPPHIRE[4],'30 209 22 196 30 185 54 185 66 207 55 203 42 193')
    vambrace(s,44,219,.905,-1.62,1,SNOW,SAPPHIRE)
    mudra(s,41,155,1.275,-.15,1,SKIN)
    s.bead(42,173,9,GOLD)
    s.bead(42,173,6,ICE)
    s.mat=SILK
    p(NIGHT[1],'102 151 135 139 172 160 191 190 197 228 101 229 84 200',INK,2)
    p(NIGHT[3],'111 178 160 186 180 222 155 209 172 223 149 218 137 211 150 225 109 222')
    l(SAPPHIRE[5],'141 216 152 219 167 218 184 213')
    s.rim((GOLD[0],GOLD[3],GOLD[5]),'129 211 142 209 163 212 177 204',6)
    dragon(s,75,132,.874,-.047,1)
    waves(s,99,207,.768,-.036,-1,ICE)
    s.mat=RAY
    for x,y in [(69,53),(74,105),(139,139),(166,115),(172,161),(47,176)]:
        spark(s,x,y,SNOW[6],4)
    return s.finish(881)
