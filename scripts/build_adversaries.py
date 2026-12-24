"""Campaign foes. Every silhouette addresses the opposing lane, to the left."""
import math
from build_gongbi import (
    CARMINE, FACE, FAIR, FLAME, FROST, FUR, GEM, GILT, GOLD, INK, IRIS, IVORY,
    LAPIS, MAIL, MINT, MOON, NIGHT, ONYX, RAY, ROSE, SILK, SKY, STEEL, W,
    Scroll, aureole, eclipse, face, fist, horn, lion, plume, polar, ponytail,
    spark, tassel, tint, tresses, tuft, vambrace,
)
from build_celestials import chrysanthemum, cloud_bun, open_hand, silk_robe

ICE = '172039 343a62 57588a 8f91be b7bce5 d5d9ef fff3ea'.split()
DEEP = '061831 0a2a3b 0f4750 146668 339374 5cc58e a7eeba'.split()


def turn(s):
    s.transform=(-1,0,0,1,W-1,0)


def scale_armor(s,t=LAPIS,edge=GOLD,stone=CARMINE):
    p,l=s.p,s.l
    s.mat=MAIL
    p(t[1], '11 220 22 153 39 127 94 104 140 117 167 150 181 231 7 231',INK,2)
    p(t[3], '44 134 84 118 123 130 153 143 161 194 103 177 39 192')
    for j in range(5):
        for i in range(5):
            with s.at(84+i*15-7*(j%2),153+j*13-abs(i-2)*5, .96, -.21):
                p(t[2], '-8 -7 8 -7 8 3 0 10 -8 4', t[0])
                p(t[4], '-5 -6 1 -5 -2 2 -6 1')
                l(t[5], '-6 3 0 8 5 5')
                l(t[1], '0 -4 5 -2 5 2')
    s.mat = GILT
    s.rim((edge[0],edge[3],edge[6]),'68 111 108 145 145 121',7)
    s.rim((edge[1],edge[4]),'83 113 108 136 136 114',4)
    s.rim((edge[0],edge[3],edge[5]),'64 210 Q 102 226 150 201',8)
    s.bead(109,145,9,edge)
    s.bead(109,145,6,stone)
    # Raised near shoulder, three articulated segments.
    s.mat=MAIL
    for j in range(3):
        with s.at(36+j*3,188-j*18,1,.20):
            p(t[2], '-36 9 -24 -13 13 -21 38 -10 49 6 19 15 -16 10',INK,2)
            p(t[4], '-33 6 -21 -12 7 -15 -16 -8 -2 -7 -14 2')
            p(t[3], '6 -12 25 -10 44 4 24 3')
            s.rim((edge[1],edge[3],edge[5]), '-33 6 16 11 47 4',5)
            for i in range(4):
                s.bead(-19+16*i,-5,3,edge)
    p(edge[2], '9 125 -5 90 23 107 18 84 46 105 Q 78 106 85 152 17 144',INK,2)
    p(edge[4], '10 122 0 97 33 113 22 92 53 116 36 116 60 128')
    l(edge[6], '2 100 28 111 32 115')
    lion(s,53,132,1.61,-.13,edge,stone)


def crest(s, t=CARMINE):
    p,l=s.p,s.l
    s.mat=FUR
    p(t[1], '90 68 Q 56 35 10 46 22 40 9 19 41 27 27 9 64 18 73 29 69 9 83 20 Q 109 21 118 36 127 17 144 15 139 36 154 29 151 63', t[0],2)
    for x,y,k,a in [(47,47,.85,-1.2),(63,43,.83,-.79),(82,50,1,-.19),(115,48,.77,.73)]:
        plume(s,x,y,k,a,ramp=t)
    p(t[3], '90 49 Q 54 43 17 24 36 30 31 16 67 35 61 25')
    p(t[5], '69 33 49 25 58 24 68 29')


def fiend(s,t=DEEP,teeth=IVORY,flame=CARMINE):
    """Broad cheekbones, paired tusks and ears swept back above the pauldrons."""
    p,l,o=s.p,s.l,s.o
    s.mat=FACE
    p(t[1], '60 81 Q 59 35 101 31 133 36 147 60 151 79 145 88 151 102 145 119 120 130 83 118',INK,2)
    p(t[3], '75 94 78 51 118 44 139 52 145 78 139 88 146 101 144 117 121 126 99 114')
    p(t[4], '95 53 127 43 138 53 143 68 138 78 137 88 143 99 139 116 121 120 104 107 96 81')
    p(t[5], '99 48 126 43 133 54 127 68 120 58 110 61')
    p(t[4], '66 87 Q 49 45 18 48 Q 30 58 34 72 28 71 49 87 55 86 48 90 67 97 84 93 84 80',INK,2)
    p(t[2], '74 86 26 51 Q 49 57 47 71 43 68 50 84')
    p(t[5], '23 50 Q 53 57 77 83 64 80 54 72 70 87')
    l(t[6], '34 56 52 65 67 80')
    p(t[0], '88 56 113 68 122 68 119 74 112 76 95 69')
    p(t[0], '128 67 135 64 144 55 142 66 128 75')
    p(t[1], '91 74 112 79 119 76 113 84 103 84')
    p(t[5], '92 80 110 86 104 91 116 90 94 98')
    p(t[3], '123 73 129 76 133 80 141 87 136 90 130 88 126 93 117 86')
    p(t[6], '125 74 127 77 136 84 130 86 126 83')
    l(t[1], '120 87 124 90 127 89')
    l(t[1], '132 88 136 90 139 89')
    s.mat=GEM
    p(INK, '89 67 117 75 113 81 101 79 96 74')
    p(GOLD[4], '97 72 116 76 112 79 102 77')
    l(GOLD[6], '102 74 112 77',2)
    l(INK, '108 75 110 78')
    p(INK, '132 75 147 66 144 77 135 80')
    p(GOLD[5], '134 76 144 70 141 76')
    s.dot(INK,139,74)
    s.mat=FACE
    p(t[2], '100 94 127 96 145 94 138 108 123 112 100 104')
    p(INK, '96 95 114 98 126 97 141 99 146 96 143 106 118 109 101 103')
    p(teeth[4], '119 99 140 100 138 105 129 104 123 106')
    l(teeth[6], '121 100 137 101')
    l(t[1], '128 100 128 104')
    p(teeth[4], '114 109 Q 100 103 101 84 112 96 119 103',INK,2)
    p(teeth[6], '103 89 110 97 116 101 111 102')
    p(teeth[4], '140 105 151 88 150 103 146 110',INK)
    p(teeth[6], '142 103 149 93 146 103')
    p(t[5], '109 110 132 113 139 110 129 118 116 116')
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[6]), '66 68 88 52 116 49 138 47 149 54',7)
    s.bead(64,89,6)
    s.bead(123,49,10)
    s.bead(123,49,7,flame)
    o(None,55,94,8,10,edge=GOLD[0],w=5)
    o(None,55,94,7,9,edge=GOLD[5],w=3)
    l(GOLD[6], '49 89 49 98')


def spray(s, y=187, t=LAPIS):
    p,l=s.p,s.l
    s.mat=RAY
    for x,k in [(-7,.9),(169,.52)]:
        with s.at(x,y,k):
            p(t[2],'0 44 Q 53 14 33 -19 30 -5 Q 30 -16 1 -41 Q 10 -31 9 -19 2 -27 Q 6 -10 -5 1',t[1])
            p(t[4], '4 27 Q 26 13 24 -4 17 0 Q 25 -21 3 -35 Q 16 -20 8 -4 13 -9 4 7')
            p(t[5], '5 27 Q 30 14 31 -9 28 -2 26 -16 24 3 15 9 19 3')
            p(MOON[6], '17 5 13 -5 16 -16 11 -11 10 -24 3 -36 Q 22 -25 19 -4 23 -11')
            l(MOON[6], '41 -14 36 9 18 27')
    with s.at(0,y):
        p(t[1], '-4 14 Q 18 36 67 27 39 37 25 37 Q 121 34 162 45 120 37 108 30 Q 164 35 198 19 195 75 -2 75')
        p(t[3], '-4 13 Q 19 38 59 29 Q 16 46 -5 22')
        p(t[4], '30 39 Q 99 28 125 45 115 42 147 46 41 46')
        p(t[4], '171 32 191 19 171 35 180 33 165 44 140 45')
        l(t[5], '140 40 Q 173 36 180 30')
        l(MOON[6], '8 26 26 32 37 31')
    s.flecks([t[4], t[5], MOON[6]],52,(0,y-56,191,221),dx=0,dy=-3)


def fork(s):
    with s.at(154,148, angle=.142):
        p,l=s.p,s.l
        s.mat=MAIL
        s.rim((INK,IVORY[2],IVORY[4]),'0 -84 0 100',8)
        l(GOLD[5],'2 -78 2 100')
        for i in range(4):
            s.rim((GOLD[2],GOLD[5]),[(-4,-66+9*i),(4,-66+9*i)],4)
        p(MOON[2], '-24 -107 -12 -95 -16 -92 -6 -84 -6 -106 -10 -104 0 -127 10 -104 6 -106 6 -84 15 -94 11 -96 24 -107 24 -94 18 -81 3 -69 -12 -75 -22 -87',INK,2)
        for sign in (-1,1):
            with s.at(0,0,sign=sign):
                p(MOON[5], '0 -125 8 -106 4 -108 3 -79 0 -74')
                p(MOON[5], '23 -103 20 -90 12 -79 6 -78 17 -93 15 -95')
                l(MOON[6], '6 -80 16 -87 20 -96')
        p(LAPIS[4], '0 -117 4 -108 2 -79 0 -86')
        l(MOON[6], '0 -123 0 -84')
        s.bead(0,-76,8)
        s.bead(0,-76,5,MINT)
        tassel(s,6,-56,.9,-.32)


def enemy_yaksha():
    s=Scroll(312, ['d6ffe3','31b5b7','166281','131d3c'],(108,83),122)
    turn(s)
    p,l=s.p,s.l
    s.mat=SKY
    for i in range(34):
        x,y,r=s.rng.randrange(192),s.rng.randrange(97),s.rng.randrange(1,6)
        s.o(None,x,y,r,edge=LAPIS[4])
        s.dot(MOON[6],x,y-r)
    s.mat=SILK
    p(CARMINE[2],'20 108 Q 44 92 107 131 5 224 -10 222 -2 120', INK)
    scale_armor(s,DEEP,GOLD,LAPIS)
    crest(s)
    fiend(s)
    # Matched coral hooks from the V2 silhouette.
    for x,y,k,sign in [(75,42,1,1),(129,40,.82,-1)]:
        with s.at(x,y,k,sign=sign):
            p(CARMINE[2], '8 0 Q -14 -20 -8 -37 Q -29 -24 -16 -2 -7 9',INK,2)
            p(CARMINE[4], '0 0 Q -13 -16 -10 -32 Q -22 -20 -10 -1')
            l(CARMINE[6], '-11 -31 Q -21 -18 -14 -6')
            l(CARMINE[5], '-16 -7 -10 -3 -5 -2')
            s.bead(-6,5,5)
    s.mat=MAIL
    for i in range(4):
        with s.at(61+i*13,44-i*2,.89,-.23+.21*i):
            p(GOLD[2],'-5 9 -4 1 -3 -7 0 -16 6 3 8 9',GOLD[0])
            p(GOLD[5],'-4 5 -1 -10 0 -1 4 4')
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[5]), '69 64 71 50 97 43 129 43',5)
    s.bead(73,51,6,MINT)
    s.rim((GOLD[1],GOLD[4]),'44 192 96 211 131 208',6)
    s.bead(79,204,6,LAPIS)
    p(DEEP[2], '53 205 66 216 77 220 41 219 13 192')
    s.relief=True
    vambrace(s,118,193,1.05,-.78,t=GOLD,inset=DEEP)
    fork(s)
    fist(s,154,151,1.13,-1.43,f=DEEP)
    spray(s)
    return s.finish(312)


def dragon_halberd(s):
    p,l=s.p,s.l
    with s.at(123,173, angle=.425):
        s.mat=MAIL
        s.rim((INK,LAPIS[2],MOON[4]),'0 -109 0 116',11)
        l(MOON[6],'3 -98 3 108',2)
        l(LAPIS[5],'-2 -102 -2 98')
        for i in range(8):
            s.rim((GOLD[1],GOLD[4]),[(-4,i*11-75),(4,i*11-78)],4)
        p(LAPIS[2], '-5 -94 -10 -126 -5 -125 0 -158 13 -126 7 -127 5 -118 Q 24 -113 18 -146 Q 46 -97 16 -74 18 -85 6 -89',INK,2)
        p(MOON[6], '0 -155 10 -127 5 -131 3 -97 -1 -101 -3 -135')
        p(MOON[3], '0 -149 1 -123 -4 -114 -6 -127')
        p(LAPIS[4], '1 -139 4 -128 2 -123 0 -115')
        p(LAPIS[4], '7 -113 Q 24 -116 20 -134 Q 41 -102 19 -80 23 -95 6 -92')
        p(MOON[5], '24 -128 Q 29 -105 13 -104 Q 28 -103 22 -89 Q 36 -113 24 -128')
        l(MOON[6],'24 -123 Q 27 -111 16 -104')
        s.mat=GILT
        p(GOLD[2], '-9 -113 1 -124 8 -116 7 -106 18 -99 14 -90 4 -95 2 -81 -7 -86', GOLD[0])
        p(GOLD[5], '-6 -111 0 -121 4 -115 0 -114 -4 -97 0 -86 -6 -90')
        l(GOLD[6], '1 -119 6 -114 4 -107 14 -100')
        s.bead(2,-102,8)
        s.bead(2,-102,6,LAPIS)
        tassel(s,5,-76,1.07,-.56,LAPIS)
        spark(s,4,-92,MOON[6],5)


def boss_aobing():
    s=Scroll(314,['adc4ff','488edc','20447e','0e1330'],(95,75),121)
    turn(s)
    p,l=s.p,s.l
    eclipse(s,93,84,MOON,76)
    s.flecks([LAPIS[5],MOON[6],MOON[5]],126)
    s.mat=SILK
    p(LAPIS[2], '50 127 C 42 93 26 15 -10 35 -11 69 Q 12 79 14 115 0 214 41 147',NIGHT[0],2)
    p(LAPIS[3], '32 102 Q 24 42 -3 47 7 52 1 52 Q 14 80 19 110')
    l(LAPIS[6], '2 55 10 60 19 91')
    s.mat=FUR
    ponytail(s,80,52,MOON,-.22,1.18)
    p(MOON[3], '58 44 Q 77 76 1 95 -11 93 Q 20 105 45 91 -1 129 2 157 Q 71 144 78 100',NIGHT[0],2)
    p(MOON[5], '68 68 Q 55 111 0 120 26 120 0 129 Q 45 122 61 107 29 128 Q 76 107 68 68')
    l(MOON[6], '67 78 Q 44 115 8 115')
    l(MOON[5], '58 70 Q 21 112 -6 100')
    scale_armor(s,NIGHT,MOON,LAPIS)
    s.mat=MAIL
    for j in range(3):
        with s.at(72+j*9,142+j*17,.78,.21):
            p(MOON[4], '0 -16 31 2 65 -8 63 5 42 17 25 20 5 7',NIGHT[0],2)
            p(MOON[6], '4 -10 30 6 59 -2 26 10')
            l(LAPIS[5], '23 15 41 13 59 6')
    s.mat=FACE
    p(ICE[2],'87 77 132 93 134 116 113 138 85 121', INK,2)
    p(ICE[4],'95 93 123 109 118 127 100 117')
    s.mat=SILK
    p(LAPIS[1],'82 89 112 124 128 132 133 113 137 119 115 151 84 121',INK,2)
    p(LAPIS[3],'85 99 106 126 127 133 114 144 93 122')
    s.rim((GOLD[1],GOLD[5]),'83 99 112 131 126 136',4)
    s.bead(119,143,7,LAPIS)
    # The tips of both dragon horns are backlit by the moon.
    horn(s,123,46,.72,-.01,-1,MOON)
    with s.at(5,-.5,.97,.035):
        face(s,ICE,LAPIS,STEEL)
        tresses(s,MOON,flowing=False)
    s.mat=FUR
    p(MOON[4], '79 58 Q 105 23 119 35 134 40 141 60 151 70 Q 130 65 121 47 Q 97 91 61 76',MOON[1],2)
    p(MOON[6], '71 71 Q 83 74 96 48 83 54 Q 99 34 116 38 124 42 114 45 Q 99 72 71 71')
    p(MOON[5], '126 40 Q 139 49 143 61 134 53 147 68 Q 128 60 126 40')
    l(MOON[2], '116 39 Q 94 71 88 88')
    p(MOON[3], '90 61 C 68 93 104 124 67 153 Q 82 128 67 97 63 116 61 82', NIGHT[1])
    p(MOON[6], '89 59 Q 71 72 83 99 78 96 78 111 74 98 79 133 Q 62 76 89 59')
    l(MOON[6], '81 66 C 75 92 104 135 72 160')
    p(MOON[4],'85 74 Q 91 86 89 95 87 109 84 91')
    l(LAPIS[4], '92 88 104 91')
    l(LAPIS[4], '97 94 104 95')
    s.bead(76,95,5,LAPIS)
    horn(s,77,55,.97,-.15,1,MOON)
    s.mat=GILT
    s.rim((GOLD[0],GOLD[3],GOLD[6]), '74 56 102 40 122 37 140 49',5)
    p(GOLD[3], '100 42 104 17 114 26 124 6 133 27 146 24 132 46',GOLD[0],2)
    p(GOLD[5],'102 36 105 23 115 34 124 11 128 28 125 21 123 32 113 39')
    s.bead(122,36,10)
    s.bead(122,36,7,LAPIS)
    s.bead(122,52,4,LAPIS)
    s.mat=GEM
    p(LAPIS[3],'121 54 127 62 123 68 119 63',LAPIS[0])
    l(LAPIS[6], '122 57 121 62')
    s.relief=True
    vambrace(s,86,206,1.01,-.69,t=MOON,inset=LAPIS)
    dragon_halberd(s)
    fist(s,123,174,.97,-1.17,f=ICE)
    spray(s,179,LAPIS)
    s.mat=RAY
    for x,y in [(63,44),(44,122),(138,136),(115,37),(16,75)]:
        spark(s,x,y,MOON[6],5)
    return s.finish(314)


PETAL = '43182f 722345 994266 b86281 de8f9c ffc6b3 fff5dc'.split()


def fox_ear(s,x,y,k,sign):
    with s.at(x,y,k,sign=sign):
        p,l=s.p,s.l
        s.mat=FUR
        p(PETAL[4], '2 5 Q -20 -4 -22 -50 Q 4 -42 15 -13 18 -15 15 -2',PETAL[0],2)
        p(PETAL[6], '-11 -18 Q -17 -27 -20 -48 -5 -37 12 -12 4 -17')
        p(ROSE[1], '-9 -7 Q -18 -27 -17 -40 Q -3 -31 7 -11 -4 -20 0 -12')
        p(ROSE[4], '-10 -9 -15 -32 -7 -21 -9 -22 -5 -9')
        p(PETAL[5], '-7 -1 -10 -13 -4 -10 -5 -18 0 -13 -1 -19 3 -15 0 -22 12 -10 14 0')
        l(PETAL[6], '-10 -33 -2 -26 7 -13')
        s.bead(-15,-22,3)
        s.bead(-14,-16,2)


def enemy_fox_spirit():
    s=Scroll(315, ['fdad94','a0436a','53264b','20122d'],(108,81),119)
    turn(s)
    p,l=s.p,s.l
    aureole(s,100,89,77,['7a1834','aa4228','efa76e','fffac3'])
    s.flecks([GOLD[6],ROSE[4],ROSE[5]],120,dx=0,dy=-2)
    # The turning tail fans are painted in warm ivory with a pink inner core.
    s.mat=FUR
    for a,b,r,c in [((84,153),(5,19),35,-68),((106,154),(190,30),21,61),
                    ((78,182),(-11,88),35,64),((115,177),(188,80),22,-46)]:
        tuft(s,a,b,r,c,PETAL)
    s.mat=FUR
    ponytail(s,68,52,ONYX,-.36)
    p(ONYX[0], '54 67 Q 91 97 137 62 Q 132 120 158 128 145 162 32 156 Q 56 105 13 122 Q 53 99 54 67')
    p(ONYX[2], '51 97 Q 68 121 48 141 Q 50 108 26 115')
    l(ROSE[2],'47 99 Q 28 131 8 101')
    l(ROSE[2],'141 98 Q 163 141 175 125')
    silk_robe(s,IRIS,CARMINE)
    s.mat=FACE
    p(FAIR[2], '73 76 104 91 102 132 93 128 69 102', INK)
    p(FAIR[4], '80 99 99 110 100 125 92 120 74 102')
    l(FAIR[5], '76 105 88 116 99 122',3)
    s.mat=GILT
    s.rim((GOLD[1],GOLD[3],GOLD[6]), '71 100 88 114 104 117',5)
    s.bead(92,117,4,ROSE)
    fox_ear(s,130,60,.88,-1)
    with s.at(-21,19,1,-.21):
        face(s,FAIR,ROSE,ONYX,fine=True,smiles=True)
        tresses(s,ONYX,flowing=False)
        s.mat=FACE
        p(ROSE[3], '92 73 96 79 87 75 91 79 103 83')
        l(ROSE[3],'90 82 93 85 100 87')
        l(ROSE[4],'91 87 98 90')
        p(ROSE[3], '116 100 128 100 124 104 119 104')
        l(ROSE[0],'113 98 119 100 127 100')
        l(ROSE[6],'120 103 123 103')
        s.mat=GILT
        p(GOLD[3],'112 39 120 47 137 31 132 48 122 55 116 55 91 49 84 37 103 46',GOLD[0],2)
        p(GOLD[5],'119 48 134 36 130 46 121 52 112 48 102 47')
        l(GOLD[6],'105 46 119 50 130 41')
        s.bead(119,52,6,ROSE)
        s.bead(121,61,3,ROSE)
        s.bead(79,94,4,GOLD)
        tassel(s,78,97,.64,.32,ROSE)
    fox_ear(s,67,65,1.12,1)
    s.mat=FUR
    p(ONYX[1],'84 49 Q 56 61 78 93 Q 64 65 98 50')
    l(ONYX[3],'57 60 Q 73 68 75 95')
    p(ONYX[1],'59 65 Q 92 96 55 127 Q 81 102 45 86')
    l(ONYX[3],'53 74 Q 84 109 35 117')
    l(ROSE[3],'47 75 Q 87 99 59 124')
    chrysanthemum(s,54,61,1.16,ROSE,GOLD)
    chrysanthemum(s,38,65,.67,GOLD,ROSE)
    tassel(s,38,76,.68,.78,ROSE)
    # Fox-fire held over her raised palm.
    s.relief=True
    s.mat=SILK
    p(ROSE[2], '24 207 Q 82 163 127 170 151 155 Q 168 171 176 211 100 234 8 228', INK,2)
    p(ROSE[3], '36 205 Q 81 178 126 172 141 182 112 189 127 195 72 195 104 195')
    p(ROSE[4], '51 206 Q 93 181 128 175 121 184 118 182 93 188')
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'137 163 Q 176 190 159 225',7)
    open_hand(s,155,152,.85,-.16)
    s.mat=RAY
    p(IRIS[2], '139 136 C 119 129 150 121 146 110 C 143 94 175 96 166 72 C 189 89 163 97 173 110 180 101 Q 187 123 166 137',ROSE[0],2)
    plume(s,157,135,1.21,.08,1,IRIS)
    s.o(IRIS[5],155,127,11,10,IRIS[4])
    s.o('fffbe2',155,126,7,7)
    spark(s,155,126,'fff7bd',13)
    s.mat=FUR
    tuft(s, (8,175),(39,112),19,-27,PETAL)
    tuft(s, (33,225),(-1,139),23,24,PETAL)
    tuft(s, (96,220),(34,145),26,-31,PETAL)
    tuft(s, (165,215),(193,159),19,-27,PETAL)
    tuft(s, (31,217),(138,184),21,-17,PETAL)
    p(PETAL[5], '151 222 189 184 181 201 190 195 176 217')
    p(PETAL[6], '54 218 91 196 65 209 88 206 116 194 102 203 126 198')
    p(PETAL[3], '24 172 43 185 48 201 40 193 42 197')
    l(PETAL[5], '10 147 Q 27 152 35 178')
    l(PETAL[6], '72 211 Q 102 193 131 190')
    s.mat=RAY
    for x,y in [(43,64),(82,115),(117,181),(137,127),(155,139)]:
        spark(s,x,y,GOLD[6],4)
    s.flecks([ROSE[5],GOLD[6],IRIS[5]],42,(2,143,192,218))
    return s.finish(315)
