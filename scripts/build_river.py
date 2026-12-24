"""Nine bends of the Milky Way over Yunxiao's golden measure."""
import math

from build_bestiary import CRYSTAL
from build_celestials import chrysanthemum, funnel, silk_robe
from build_earthmother import TURQUOISE, sky_gem
from build_gongbi import (
    FACE, FUR, GILT, GOLD, INK, IVORY,
    RAY, SILK, SKY, Scroll, aureole, face, mudra, polar,
    ponytail, spark, tresses,
)
from build_mercy import PALE, PEARL, sea_silk

SEA='0a122f 0e1b46 133369 105c97 199fb2 77e8ea d3fffc'.split()
SILVER='171737 374471 697eaf 9fb1c9 cadddc fcf7dc fffff6'.split()
LILAC='170e32 30205d 554390 8659b8 b584c9 ecb7dd fff3e9'.split()


def waves(s,x,y,k=1,a=0,q=1,t=SEA):
    """Long pale foam rolls back over the dark inside curve of the water."""
    with s.at(x,y,k,a,q):
        p,l=s.p,s.l
        s.mat=SILK
        p(t[1],'0 17 Q 24 6 65 6 C 97 6 104 -31 76 -31 Q 94 -37 82 -49 Q 104 -49 108 -32 113 -37 Q 117 -16 107 -10 117 -14 99 -2 Q 81 13 66 10 46 13 26 27 6 27',INK,2)
        p(t[3],'2 19 Q 22 9 64 8 C 97 8 106 -27 81 -32 91 -36 87 -46 Q 103 -41 101 -31 109 -27 113 -31 Q 111 -15 96 -8 104 -9 93 -2 Q 76 8 49 9 31 14 13 26')
        p(t[4],'6 17 Q 30 5 67 8 76 5 75 7 Q 93 -3 96 -20 99 -8 101 -21 106 -23 Q 101 -6 84 0 90 -1 Q 82 6 67 8 44 10 29 17')
        p(t[5],'64 7 Q 88 4 89 -16 C 89 -38 63 -30 69 -21 56 -31 74 -36 67 -39 Q 84 -48 89 -37 Q 92 -54 102 -37 97 -41 96 -36 106 -29 102 -22 98 -21 96 -15 95 -25 90 -30 Q 101 -3 64 7')
        p(t[6],'68 -23 Q 66 -31 80 -31 74 -35 83 -35 88 -30 87 -26 91 -27 C 84 -36 69 -31 73 -25')
        p(t[6],'78 -43 Q 86 -42 95 -35 92 -41 96 -42 97 -38 101 -37 100 -31 96 -34 90 -31 82 -36')
        l(t[6],'11 15 Q 43 3 61 8 Q 77 9 85 -3')
        l(t[6],'80 -25 Q 95 -11 73 0 63 1')
        l(t[5],'24 16 Q 41 12 56 11')
        l(t[4],'34 18 53 14 66 15')
        l(t[5],'108 -23 114 -30 111 -18 105 -14')
        s.mat=RAY
        for xx,yy in [(61,-17),(68,-13),(89,-49),(111,-38),(112,-31),(71,-36)]:
            s.o(t[6],xx,yy,1)


def river_face(s):
    """A lifted chin, far-looking gaze and the silver river as a hairpin."""
    p,l=s.p,s.l
    t=SILVER
    face(s,PALE,TURQUOISE,SEA,fine=True)
    tresses(s,t,flowing=False)
    s.mat=FACE
    p(PALE[4],'106 55 124 52 133 60 129 72 116 70')
    p(PALE[5],'108 54 122 56 130 60 123 67')
    p(LILAC[2],'87 69 98 64 105 65 115 69 105 64 98 66')
    p(LILAC[3],'85 72 100 70 109 71 116 76 101 73 96 75')
    p(SEA[0],'86 69 95 73 106 72 116 75 119 81 115 78 103 78 96 77 91 76')
    p(SEA[4],'106 77 113 78 112 83 108 84 104 81')
    s.o(SEA[0],109,78,2)
    s.dot(SILVER[6],107,77)
    l(CRYSTAL[5],'105 81 108 83 110 82')
    l(SILVER[6],'103 79 104 78')
    p(SEA[0],'127 79 131 73 136 72 142 70 137 75 131 76')
    l(TURQUOISE[4],'133 78 134 81')
    s.dot(SILVER[6],133,78)
    l(LILAC[4],'93 84 98 87 101 87')
    l(GOLD[5],'94 85 99 87 101 86')
    l(PALE[3],'124 92 127 94 130 94')
    p('a63442','112 99 120 98 123 99 126 98 131 99 125 103 120 103')
    l('ee9791','118 101 126 101')
    p(SEA[2],'119 62 122 55 125 60 123 65 121 65',INK)
    l(CRYSTAL[6],'121 62 122 58')
    s.mat=FUR
    p(t[2],'69 55 Q 79 75 74 88 67 89 55 113 Q 85 109 84 90 81 77 94 54')
    p(t[4],'75 63 Q 80 77 74 93 70 105 78 99 74 104 79 80 88 60')
    p(t[6],'79 59 84 62 80 68 77 89')
    p(t[1],'84 54 Q 114 71 132 55 118 62 104 49')
    p(t[4],'89 55 Q 102 67 127 55 Q 106 60 96 48')
    l(t[6],'96 54 109 58 116 57')
    l(t[6],'131 47 Q 142 58 141 69')
    s.mat=GILT
    # Nine tapered rays angle clockwise like a celestial comb.
    for i in range(9):
        with s.at(93,40,.78-(i%2)*.175,-1.18+i*.271):
            p(GOLD[2],'-8 -4 0 -37 5 -17 8 -10 4 -2',INK,2)
            p(GOLD[5],'-7 -7 0 -33 0 -15 5 -11 4 -5')
            p(SEA[3],'-4 -10 0 -27 3 -12 -1 -8')
            l(SEA[6],'0 -22 0 -15')
    s.rim((GOLD[1],GOLD[4],GOLD[6]),'59 43 77 45 90 34 101 42 125 32 140 48',7)
    s.bead(90,38,11)
    s.bead(90,38,8,TURQUOISE)
    s.bead(120,40,7)
    s.bead(120,40,5,TURQUOISE)
    for i in range(9):
        s.bead(77+i*6,50-4*math.sin(i*.31),3,PEARL)
    chrysanthemum(s,66,48,1.16,SILVER,SEA)
    s.bead(73,91,6)
    s.bead(73,91,4,SEA)
    for i in range(4):
        s.bead(66-i*3,96+i*4,2,SILVER)
    sky_gem(s,53,115,7,TURQUOISE,-.4)


def yunxiao_awakened():
    s=Scroll(841,['ffecd9','d3bdee','8260bb','493486','14183d','090d29'],(104,77),121)
    p,l=s.p,s.l
    s.mat=SKY
    aureole(s,105,82,78,[LILAC[2],LILAC[3],LILAC[5],SILVER[6]],18)
    for j in range(9):
        a=j*math.tau/9
        p(SEA[4],[polar(100,80,a,71),polar(100,80,a+.016,92),polar(100,80,a+.11,74)])
        spark(s,*polar(100,80,a,78),GOLD[6],5)
    s.flecks([IVORY[6],LILAC[5],SEA[4]],135,(0,0,192,143),2,-1)
    for i in range(3):
        ponytail(s,119,50+i*11,SILVER,-2.55+i*.15,1.21)
    sea_silk(s,70,95,1.19,-.23,-1,SEA)
    s.mat=SILK
    p(SEA[1],'-8 155 36 120 80 91 139 103 176 136 201 202 201 230 -6 232',INK)
    silk_robe(s,SEA,SILVER)
    s.mat=FACE
    p(PALE[2],'78 71 113 87 112 119 99 135 78 114',INK)
    p(PALE[4],'79 84 104 87 105 120 98 129 83 111')
    with s.at(185,-8,1.073,.083,-1):
        river_face(s)
    s.mat=GILT
    s.rim((GOLD[1],GOLD[4],GOLD[6]),'68 104 91 127 118 117',7)
    s.bead(92,125,10)
    s.bead(92,125,7,TURQUOISE)
    waves(s,111,112,.818,-.29,1)
    s.relief=True
    s.mat=SILK
    p(SEA[2],'114 130 142 129 160 134 204 197 204 229 115 214 104 181',INK,2)
    p(SEA[3],'123 145 143 138 153 141 189 188 165 182 130 163 154 182 125 172')
    p(SEA[5],'151 149 176 182 146 157')
    s.rim((GOLD[1],GOLD[4],GOLD[6]),'119 146 161 147 187 187',7)
    mudra(s,144,125,1.251,.33,1,PALE)
    s.bead(136,142,9,GOLD)
    s.bead(136,142,5,SEA)
    s.mat=SILK
    p(SEA[3],'0 138 23 148 82 196 108 219 59 226 11 219',INK)
    p(SEA[2],'0 149 35 165 62 189 47 182 73 207 12 216')
    p(SEA[1],'0 161 14 178 25 209 53 194 42 211 60 216 13 218')
    p(SEA[4],'0 141 24 151 53 176 28 160 46 176 26 164')
    s.rim((SILVER[2],SILVER[5]),'4 146 Q 51 171 81 204',4)
    waves(s,-18,194,1,-.35,1)
    funnel(s,87,185,1.212)
    s.rim((SEA[3],SEA[5]),'51 218 Q 62 196 89 196 Q 139 202 160 166',4)
    l(SEA[4],'60 216 Q 69 204 83 203 75 207 103 204 127 193')
    l(SILVER[5],'82 191 112 187 122 182')
    for x,y in [(121,179),(57,210),(109,192),(66,198),(21,201),(25,197)]:
        s.o(SILVER[6],x,y,1)
    waves(s,65,195,1.139,.089,1)
    s.mat=RAY
    for x,y in [(70,32),(136,52),(78,154),(163,90),(34,189),(142,213)]:
        spark(s,x,y,SILVER[6],4)
    return s.finish(841)
