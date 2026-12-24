"""The Great Sage and the Victorious Buddha.

Shared facial landmarks keep the two portraits recognisably the same person.
Neither pose is assembled from a flattened portrait or another image.
"""
import math

from build_gongbi import (
    CARMINE, FACE, FLAME, FUR, GEM, GILT, GOLD, INK, IVORY, LAPIS, MAIL, MINT,
    MOON, NIGHT, ONYX, RAY, SABLE, SILK, SKIN, SKY, WARM, Scroll, aureole, fist,
    lion, mudra, plume, polar, spark, tassel, tint, tuft, vambrace,
)

MANE = '240f22 43122a 68212a 923425 b45626 e28731 ffc64b'.split()
SAND = '3b1b20 793824 b35c28 c97b2c e8a248 f7c973 ffe4a5'.split()
LACQUER = '170e21 330d1e 5a0c1c 8c171e c22b20 df4825 ff8842'.split()


def simian(s,t=MANE,face=WARM,*,peace=False):
    """The brow, heart-shaped face and lower lip are the identity landmarks."""
    p,l,o=s.p,s.l,s.o
    s.mat=FUR
    # Bristled crown and tapered whiskers.
    p(t[0], '54 59 36 46 61 47 54 32 77 42 77 29 92 35 131 41 147 53 152 69 144 94 145 117 130 127 115 134 117 129 102 131 98 126 81 129 83 120 60 124 66 116 43 112 53 105 30 96 45 90 49 73 39 67', t[0], 2)
    p(t[2], '62 56 48 50 75 51 66 43 85 53 104 46 140 51 149 70 135 115 120 131 110 125 95 127 100 122 80 120 83 116 56 120 65 107 46 109 58 101 38 96 55 92 57 73 45 67')
    p(t[4], '61 67 50 65 68 64 60 57 95 50 107 56 82 62 73 79 78 94 87 114 63 106 75 107 62 96 47 96 66 91')
    p(t[3], '71 85 60 86 67 90 54 95 66 94 76 103 69 101 72 110 64 111 78 115 94 118 74 100')
    p(t[5], '72 96 80 106 75 105 88 115 69 109 81 111')
    l(t[5], '46 107 56 106 65 107')
    l(t[4], '65 120 79 116 89 118')
    l(t[3], '86 126 90 119 105 122')
    l(t[5], '48 84 45 91 40 94')
    s.mat=FACE
    # Ear and the fur line over the jaw.
    p(t[4], '77 74 Q 51 53 47 72 42 68 45 80 Q 51 101 72 94 79 88', INK,2)
    p(face[4], '70 76 Q 60 66 51 73 Q 42 86 63 93 72 91')
    p(t[2], '51 77 Q 55 68 65 77 70 83 67 89 61 90 57 87 61 86 61 81')
    p(t[3], '54 76 61 77 65 83 61 84 59 80')
    l(face[6], '52 86 55 90 61 91')
    p(t[3], '79 69 65 63 71 77 63 75 68 90 61 93 76 98')
    l(t[5], '72 85 71 93 76 95')
    # Red markings sweep around the eye sockets.
    p(face[2], '78 87 Q 68 64 91 54 116 58 135 51 Q 148 60 145 82 142 89 149 102 145 114 129 124 110 120 94 107 87 93', t[1], 2)
    p(face[3], '82 87 Q 67 61 95 57 116 67 135 55 144 64 137 92 144 110 125 121 107 115 101 99 91 94')
    p(face[4], '91 65 104 70 118 68 132 62 139 62 134 86 112 98 92 89')
    p(face[5], '103 67 Q 113 69 118 76 133 65 132 74 119 87 106 77')
    p(face[2], '85 71 99 74 113 83 111 89 99 95 88 84')
    p(face[2], '125 80 140 67 141 76 134 88 123 88')
    p(face[4], '85 74 95 78 92 83 98 91 91 88 88 84')
    l(face[5], '88 81 90 84 94 87')
    # Lower half of the face, including two distinct nostrils.
    p(face[4], '101 95 Q 113 88 130 84 142 86 151 95 146 101 150 108 144 117 133 123 115 120 104 110 96 99',t[1])
    p(face[5], '103 94 111 92 132 84 143 89 149 95 144 101 148 108 142 116 132 118 117 114 105 107 108 102')
    p(face[6], '117 95 128 92 143 90 148 95 143 98 126 99')
    p(face[5], '115 82 120 78 125 87 136 89 129 93 111 96')
    p(face[2], '116 91 120 84 123 89 127 87 136 88 139 92 135 95 127 93 117 96 114 94')
    p(t[1], '118 94 121 91 126 92 124 93')
    p(t[1], '131 91 134 89 138 91 137 93')
    l(face[5], '121 87 124 89 132 88')
    l(face[3], '129 94 132 97')
    p(face[4], '106 110 126 117 136 116 143 110 139 118 126 120')
    p(t[2], '94 94 103 98 110 112 120 121 135 123 122 128 107 123 112 125 96 117')
    p(t[4], '94 98 104 105 109 116 105 114 114 122 99 116 103 116')
    p(t[5], '111 118 120 123 129 124 120 126')
    s.mat=FUR
    p(t[1], '73 65 89 67 77 62 99 65 115 75 114 80 98 75 89 72 86 70')
    p(t[1], '124 79 139 63 149 62 142 67 148 66 135 77')
    p(t[4], '82 64 92 66 89 64 99 66 111 74 99 70')
    p(t[4], '132 70 140 63 145 63 136 70')
    l(t[6], '92 65 104 69')
    l(t[6], '136 68 141 64')
    l(face[1],'116 75 118 80')
    if peace:
        p(t[0],'88 76 Q 99 83 113 81 Q 102 89 94 83')
        p(t[0],'128 81 Q 137 80 141 75 138 81 130 84')
        l(t[2],'97 86 104 87 110 85')
        l(face[3],'130 86 136 83')
        p(t[2], '107 101 Q 123 105 145 101 139 105 131 104 118 106')
        l(face[6],'118 106 133 108')
    else:
        s.mat=GEM
        p(INK,'86 74 93 76 92 74 105 77 115 82 111 87 101 86 95 83')
        p(GOLD[4],'94 77 103 78 112 82 111 85 101 84')
        p('ffffbd','95 78 104 79 107 83 101 83')
        p(FLAME[2],'104 80 111 81 109 85 105 84')
        p(FLAME[1],'101 79 107 80 109 84 104 84')
        l(INK,'107 80 109 84',2)
        s.dot(GOLD[6],104,81)
        l(FLAME[5],'104 84 107 83')
        p(INK,'126 81 139 72 143 72 138 80 134 83 126 83')
        p(GOLD[5],'129 81 139 74 136 80 133 82')
        l('fffecd','134 80 136 77')
        l(INK,'132 79 131 81')
        s.mat=FACE
        l(face[1], '96 86 102 89 107 88')
        p(t[0], '104 97 Q 119 104 145 99 138 104 127 108 114 106')
        p(IVORY[6], '110 101 Q 129 103 141 100 134 103 120 105')
        p(IVORY[5], '111 101 116 107 116 102')
        l(face[3], '118 111 133 111')
        l(face[6], '122 114 130 115')
    # Cheek lines and bright edge of the muzzle.
    l(face[6],'147 110 141 116 135 119')
    l(t[4],'88 91 91 96 95 98')
    l(t[6],'76 96 89 111')
    l(t[4],'77 100 92 112 103 116')
    l(t[3],'87 110 88 117 94 120')
    p(t[4],'71 94 84 100 80 102 94 113 106 116 102 117 112 122 93 120 97 118 82 114')
    p(t[5],'70 95 78 99 85 107 87 108 81 108 95 118 85 115')
    l(t[6],'76 97 91 111')
    l(t[5],'65 110 78 115 85 114')
    l(t[4],'77 116 91 122 86 120')
    l(t[5],'102 120 111 123')
    l(t[6],'105 114 118 120')


def plume_eye(s,x,y,k,a):
    with s.at(x,y,k,a):
        s.mat=GEM
        s.p(GOLD[4], '2 -1 -2 -4 -8 -2 -11 0 -6 3 0 3',GOLD[1])
        s.p(MINT[2], '0 0 -3 -3 -7 -1 -7 1 -4 2 -2 1')
        s.dot(MINT[5],-4,-1)


def pheasant(s,x,y,k,a):
    with s.at(x,y,k,a):
        s.mat=SILK
        p,l=s.p,s.l
        p(CARMINE[2], '0 0 C -30 -40 -101 -38 -119 29 C -92 -24 -44 -26 0 7',GOLD[0],2)
        p(CARMINE[4], '0 0 C -35 -39 -97 -33 -114 20 Q -93 -13 -73 -14 -85 -12 Q -41 -28 -8 4')
        l(GOLD[4],'0 1 C -29 -28 -96 -30 -117 23',2)
        l(GOLD[6],'-18 -11 Q -56 -30 -88 -11')
        for u,v,size,ang in [(-28,-11,1,.44),(-43,-16,.95,.22),(-59,-17,.9,-.07),(-74,-15,.85,-.26),
                             (-88,-9,.8,-.5),(-100,0,.65,-.82)]:
            plume_eye(s,u,v,size,ang)
        for j in range(3):
            l(GOLD[5],[(-7-j*4,-7-j*2),(-10-j*4,0-j*2)])
        l(CARMINE[4], '-101 3 Q -112 23 -128 25')


def phoenix_crown(s):
    p,l=s.p,s.l
    s.mat=GILT
    p(GOLD[1], '60 62 34 29 61 41 53 16 91 35 99 17 113 34 127 16 135 31 156 24 146 50 159 57 136 59 117 69 108 61 81 58 64 72', INK, 2)
    p(GOLD[3], '64 60 39 33 70 45 60 23 90 37 99 22 112 41 126 23 133 37 150 29 139 47 146 54 132 51 117 64 103 56')
    p(GOLD[5], '57 48 42 36 73 44 62 25 89 39 100 24 100 37 86 43 103 44 112 57 91 50')
    p(GOLD[4], '78 54 71 42 94 46 110 50 102 58')
    p(GOLD[5], '117 48 126 23 131 39 149 31 140 45 126 41 127 49')
    p(GOLD[2], '84 49 64 41 80 48 57 46 70 54 63 54 68 63')
    l(GOLD[6], '65 29 88 40 103 31')
    l(GOLD[6], '120 38 126 25 125 35')
    s.rim((GOLD[0],GOLD[3],GOLD[6]), '65 58 Q 84 47 114 59 138 50 147 52',6)
    p(GOLD[3],'102 42 117 27 128 40 123 55 114 64 101 53',GOLD[0])
    p(GOLD[5], '103 41 116 30 123 38 112 53 116 62 105 52')
    s.bead(115,46,11)
    s.bead(115,46,8,CARMINE)
    s.bead(71,53,8)
    s.bead(71,53,5,MINT)
    s.bead(95,52,3)
    s.bead(136,49,4)
    l(GOLD[6],'55 49 64 53 52 52')


def qi_tian(s):
    """Scalloped gold cuirass, scarlet cape and the king's tiger pelt."""
    s.mat=SILK
    p,l=s.p,s.l
    p(LACQUER[1], '0 75 Q 69 63 128 128 Q 176 149 212 128 203 218 131 187 42 237 -11 228',INK,2)
    p(LACQUER[3], '-9 75 Q 42 61 75 97 36 92 0 105')
    p(LACQUER[4], '-10 88 C 6 120 15 130 6 177 36 140 14 178 5 211 -14 223')
    p(CARMINE[5], '-7 66 C 24 80 43 57 70 101 45 77 17 80 -7 77')
    p(LACQUER[4], '132 132 Q 170 146 206 113 195 141 163 164')
    l(CARMINE[6], '140 133 Q 179 145 210 102',2)
    p(LACQUER[2], '68 99 Q 42 126 -4 117 5 175 21 156 15 209 44 180')
    p(CARMINE[4], '56 120 Q 42 136 17 125 24 129 40 129 21 178 45 148')
    l(GOLD[4], '4 97 16 114 16 143 7 175')
    # Three flashes of the tiger skin below the armour.
    s.mat=FUR
    p(SAND[2], '21 204 61 167 118 185 144 215 162 227 14 228', INK,2)
    p(SAND[4], '24 217 50 179 124 203 150 226 36 225')
    for u in [28,47,77,106,119]:
        p(ONYX[0],[(u,207),(u+9,209),(u+18,225),(u+13,227)])
    s.mat=MAIL
    p(ONYX[1], '42 116 81 95 134 122 161 141 157 186 122 207 70 202 45 177', INK,2)
    p(ONYX[2], '95 146 114 136 153 150 133 183 100 190 70 173')
    for y in [188,174,160]:
        for i in range(5):
            with s.at(68+14*i,y+4-abs(3-i)*2,1,-.12):
                p(SAND[2], '-7 -6 7 -6 6 5 0 10 -6 4',INK)
                p(GOLD[3], '-5 -4 5 -3 4 3 0 6 -4 2')
                p(GOLD[5], '-5 -2 1 -3 -4 2')
                l(GOLD[5], '-3 5 0 8 4 4')
    s.mat=GILT
    s.rim((INK,GOLD[2],GOLD[4]), '49 187 Q 94 215 145 187',9)
    s.rim((GOLD[1],GOLD[4]),'61 192 98 212 116 207 142 196',5)
    s.bead(111,205,11)
    s.bead(111,205,7,CARMINE)
    # Twin scales over the near shoulder.
    for j in range(3):
        with s.at(39,162-j*12,1,-.08):
            p(GOLD[1], '-23 10 -27 -8 -7 -16 19 -17 45 2 41 12 15 0 -8 1',INK,2)
            p(GOLD[3], '-23 4 -24 -7 -9 -9 20 -11 35 0 21 -5 2 -4 -10 -3')
            p(GOLD[5], '-18 0 -13 -8 2 -9 5 -7 -12 -5')
            l(GOLD[4], '10 -1 27 3 41 11')
            for x in [-14,-4,6]:
                s.bead(x,-5,2)
    p(GOLD[1],'10 129 1 105 19 115 20 102 41 117 56 118 84 143 45 148 19 144',INK,2)
    p(GOLD[4],'14 131 4 111 18 119 28 120 24 109 41 121 69 136 15 138')
    p(GOLD[5],'7 113 27 128 14 125')
    l(GOLD[6],'9 113 18 118 30 118')
    lion(s,49,140,1.44,.17)
    s.mat=SILK
    p(LACQUER[2],'83 100 107 107 138 116 153 152 145 159 118 150 94 149 73 121 53 109 55 97',INK,2)
    p(CARMINE[3],'71 110 96 119 136 122 144 149 124 146 93 138')
    p(CARMINE[5],'87 115 137 129 143 138 114 130 132 143 101 127')
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'68 113 91 139 120 147 142 144',6)
    s.bead(109,147,9,MINT)
    return s


def as_you_wish(s,x,y,k,angle,*,lotus=False):
    with s.at(x,y,k,angle):
        p,l=s.p,s.l
        s.mat=MAIL
        s.rim((INK,CARMINE[1],CARMINE[2]),'-156 0 162 0',17)
        l(CARMINE[4],'-156 -2 163 -2',6)
        l(CARMINE[0],'-156 4 162 4',4)
        l(CARMINE[5],'-154 -5 160 -5')
        l(GOLD[5],'-153 -6 160 -6')
        for i in range(-6,7):
            x=i*13
            l(CARMINE[5],[(x,-4),(x+4,-2),(x+4,2),(x+10,2)])
            l(CARMINE[1],[(x+4,-4),(x+9,-2),(x+9,1)])
        s.mat=GILT
        for sign in [-1,1]:
            with s.at(0,0,sign=sign):
                p(GOLD[2], '72 -9 132 -9 148 -5 148 7 136 9 72 9',INK)
                p(GOLD[3], '72 -7 136 -7 144 -4 144 1 72 5')
                for u in range(86,134,11):
                    with s.at(u,0):
                        l(GOLD[1],'-4 3 -4 -3 2 -3 2 0 -1 0',2)
                        l(GOLD[6],'-5 1 -5 -4 2 -4')
                l(GOLD[5],'86 -6 144 -6')
                for u in [74,81,127,134,143]:
                    p(GOLD[3],[(u,-10),(u+4,-10),(u+4,9),(u,9)],GOLD[0],2)
                    l(GOLD[6],[(u+1,-8),(u+1,3)],2)
                    l(GOLD[2],[(u+1,6),(u+2,7)])
                if lotus:
                    for q in [-1,1]:
                        p(GOLD[5],[(49,0),(66,10*q),(75,7*q),(69,2*q),(74,0)],GOLD[1])
                    s.bead(66,0,6,MINT)


def sun_wukong():
    s=Scroll(385,['ffed9e','fba443','c3411d','651326','230f23'],(92,86),131)
    p,l=s.p,s.l
    aureole(s,105,91,78,['9e321f','c86c2d','ffa132','fffbb5'])
    s.flecks([GOLD[6],GOLD[4],CARMINE[5]],133,dx=2,dy=-1)
    s.mat=SKY
    for x,y,k,a in [(191,119,1.5,-.09),(32,186,.9,-.6),(155,139,.83,.32)]:
        plume(s,x,y,k,a)
    # The Nimbus sweeps behind the scarlet cloak.
    for x,y,k in [(165,61,1),(177,84,.72),(175,121,.8)]:
        with s.at(x,y,k,-.28):
            p(SAND[4],'-21 1 Q -11 -6 -4 -2 4 -5 Q 16 -18 29 -7 33 -3 59 1 1 5')
            p(SAND[5],'-8 0 3 -3 Q 19 -18 29 -5 21 -8 13 -6 9 -3 25 -5 11 1')
            l(SAND[6], '6 -7 16 -10 21 -11 27 -9')
    qi_tian(s)
    # Raised feathers and a miniature scroll running along the outermost
    # plate. Lower sections belong behind the mane and the foreground arm.
    s.mat=GILT
    p(GOLD[2], '7 115 29 131 25 142 15 141 17 133')
    p(GOLD[5], '8 116 21 127 25 129 16 128')
    p(GOLD[4], '13 127 22 131 22 136 25 138 15 136')
    l(GOLD[6], '15 128 21 130 23 134')
    s.rim((GOLD[0],GOLD[4]), '13 146 21 154 27 148 26 144 22 143 19 146 21 149 23 147',3)
    s.bead(19,137,3)
    for u in [0,1,2]:
        with s.at(18+5*u,154+4*u):
            l(GOLD[6], '0 0 2 2 4 0')
    s.mat=SILK
    p(CARMINE[2], '0 158 Q 5 167 12 154 5 192 8 182 9 192 16 181 11 207 -2 219')
    p(CARMINE[5], '1 189 8 162 5 180 0 200')
    p(CARMINE[2], '144 130 Q 161 141 193 124 193 150 173 161 179 142 165 148')
    p(CARMINE[3], '148 132 Q 169 141 192 125 180 139 185 137 170 145 178 136 163 140')
    l(GOLD[4], '157 137 Q 175 138 188 130 184 141 179 142 180 138 185 136')
    l(GOLD[5], '164 137 174 135 178 134')
    simian(s)
    s.mat=FUR
    p(MANE[3], '35 96 57 100 48 101 66 104 58 105 39 101')
    l(MANE[5], '41 97 53 99 57 101')
    l(MANE[4], '63 99 91 116')
    l(MANE[6], '76 104 83 109')
    l(MANE[3], '80 91 90 99 90 103 97 110')
    l(MANE[5], '62 76 67 80')
    pheasant(s,108,29,.98,-.07)
    pheasant(s,87,39,.82,-.42)
    phoenix_crown(s)
    s.mat=GILT
    for x,y,angle in [(62,25,.55),(99,23,1.53),(126,23,1.84),(149,30,2.52)]:
        with s.at(x,y,angle=angle):
            p(GOLD[3], '0 0 15 -2 10 2 14 4 8 4')
            l(GOLD[5], '2 0 9 3 12 3')
            l(GOLD[6], '4 -1 12 -2')
    l(GOLD[2], '80 48 86 43 95 43 98 47 91 48 89 46 92 45')
    l(GOLD[6], '81 49 87 44 95 44')
    l(GOLD[2], '129 47 130 42 136 39 140 40 137 43 133 42')
    l(GOLD[6], '134 45 137 44 140 42')
    s.relief=True
    s.mat=FUR
    p(MANE[2], '33 147 22 168 13 206 46 227 77 222 81 208 43 190 62 169', INK,2)
    p(MANE[4], '38 154 32 177 41 184 38 196 45 189 56 197 52 216 23 205')
    p(MANE[5], '33 167 38 180 35 179 32 196 26 194 30 167')
    p(MANE[3], '35 156 36 165 42 159 44 164 44 161 49 166 55 169 42 183 47 173 39 181 42 171')
    p(MANE[4], '36 160 45 166 44 163 53 168 44 179 48 170 41 175 42 169')
    p(MANE[5], '34 160 38 168 41 170 39 165 47 171 43 169 43 173 36 170 33 178')
    l(MANE[6], '25 182 32 166 30 176 33 171')
    l(MANE[5], '27 177 22 188 24 186 23 191')
    p(GOLD[1], '22 177 26 174 44 185 56 180 50 188 41 192',GOLD[0])
    p(GOLD[4], '24 176 32 179 42 185 48 185 40 188')
    l(GOLD[6], '24 175 39 183 45 185')
    s.bead(33,182,3)
    vambrace(s,34,202,1.16,.14)
    # Rear fist grips the shaft at the shoulder. The near hand beckons.
    s.mat=FUR
    p(MANE[2],'149 163 153 208 162 220 188 213 185 167',INK,2)
    vambrace(s,173,206,1.19,-1.89)
    as_you_wish(s,87,129,.94,.404)
    fist(s,150,156,1.12,.404,f=SKIN)
    mudra(s,94,183,1.06,.78,1,SKIN)
    s.rim((GOLD[0],GOLD[3],GOLD[5]),'71 192 86 197 94 213',8)
    s.bead(82,201,6,MINT)
    s.mat=RAY
    for x,y in [(41,121),(111,40),(160,170),(52,188),(132,64),(31,95)]:
        spark(s,x,y,'fffacc',4)
    s.flecks([GOLD[6],FLAME[5],GOLD[4]],52,(8,131,191,223),dx=2,dy=-2)
    return s.finish(385)


BODHI = '20172a 4c2230 83432b b06a29 da9d43 ffc566 fff2a7'.split()
SAFFRON = '4b1232 822824 a73f21 d86323 f4902a ffb64b ffe791'.split()
ASH = '181329 2b1b32 563245 875052 bb7362 e7a36c ffd17f'.split()
AQUA = '101734 12314d 104862 116b80 239aa9 58dac6 ccf9de'.split()
FOIL = (134, 211, 41, 152)
HALO = (91, 171, 87, 65)


def lotus_petal(s, x, y, k, a, t=GOLD):
    """A carved petal with a dark cleft for the inner leaf."""
    p,l=s.p,s.l
    with s.at(x,y,k,a):
        p(t[2], '0 0 Q 13 -6 7 -18 Q 0 -26 0 -33 Q -2 -24 -7 -18 Q -14 -7 0 0',t[0])
        p(t[4], '0 -2 Q -12 -10 -6 -16 0 -28 2 -22 8 -14 7 -9')
        p(t[5], '0 -5 Q -10 -13 -3 -18 0 -28 3 -19')
        p(t[3], '1 -6 -3 -12 1 -22 4 -13')
        l(t[6], '-2 -4 Q -12 -11 -2 -22')
        l(t[5], '2 -5 6 -11 5 -17')
        l(t[6], '-2 -15 0 -21')
        s.dot(t[6],1,-3)


def dharma_wheel(s,x,y,r):
    with s.at(x,y,r/82):
        p,l=s.p,s.l
        s.mat=HALO
        for rad,width,c in [(82,8,BODHI[1]),(81,4,BODHI[3]),(76,2,AQUA[2]),
                            (74,1,BODHI[6]),(63,4,BODHI[2]),(61,2,BODHI[4]),(55,3,AQUA[3])]:
            s.o(None,0,0,rad,edge=c,w=width)
        for i in range(24):
            with s.at(0,0,angle=i*math.tau/24):
                p(BODHI[3], '0 -44 -4 -54 0 -69 4 -54', BODHI[1])
                p(BODHI[5], '0 -48 -3 -54 0 -66')
                l(BODHI[6],'-2 -53 0 -62')
                if i%3:
                    l(BODHI[5], '-2 -67 0 -70 2 -67')
                    l(BODHI[3], '-3 -72 3 -72')
                    l(AQUA[6], '-1 -76 0 -79')
                else:
                    p(BODHI[3], '-5 -76 0 -91 6 -76 0 -56',BODHI[1])
                    p(BODHI[6], '-4 -76 0 -89 -1 -67')
                    p(AQUA[4], '-2 -77 0 -85 4 -78 1 -67',AQUA[0])
                    l(AQUA[6], '0 -80 1 -76')
                l(BODHI[6], '3 -80 7 -80')
                l(AQUA[4], '5 -62 8 -69')
                l(BODHI[5], '8 -64 11 -70')
        for i in range(12):
            a=i*math.tau/12
            lotus_petal(s,*polar(0,0,a,25),.93,a+math.pi/2,IVORY)


def peaceful_visage(s):
    """Another pose, looking forward with both eyes closed. The cheek marks
    meet in a heart at the brow as on the warrior portrait.
    """
    p,l,o=s.p,s.l,s.o
    s.mat=FUR
    p(ASH[2], '56 91 Q 37 79 54 58 57 37 76 24 99 17 120 30 137 50 143 69 139 88 130 95 138 105 125 103 129 115 115 113 94 130 80 118 61 115 67 105 51 109 58 100 44 96',INK,2)
    for side in [-1,1]:
        with s.at(96,0,sign=side):
            p(ASH[4], '33 68 40 60 38 74 43 72 39 88 31 81 43 99 30 93 34 111 21 100')
            p(ASH[5], '31 84 42 89 37 94 42 98 28 93 33 108 23 97')
            p(ASH[3], '23 110 31 110 30 113 22 113 13 118 2 116')
            l(BODHI[6], '32 84 39 90 35 89')
            l(ASH[6], '30 103 24 97 24 102 19 105')
            l(ASH[4], '22 107 27 109 23 112')
            o(ASH[3],38,76,13,14,ASH[0],2)
            o(WARM[4],40,75,9,10)
            p(ASH[2],'35 71 Q 48 63 47 77 43 74 39 82 38 76')
            l(ASH[5], '36 75 39 71 45 70')
            l(WARM[6], '45 80 41 83 37 82')
            s.mat=GILT
            o(None,42,90,5,8,edge=GOLD[1],w=4)
            o(None,42,90,5,8,edge=GOLD[5],w=2)
            s.bead(42,98,3,MINT)
            s.mat=FUR
    # Remove the crown. Dark curls radiate under a single narrow circlet.
    for j in range(4):
        for i in range(4+j*2):
            x=96+(i-(3+j*2)/2)*8
            y=24+j*8+round((x-96)**2*.005)
            o(ASH[2],x,y,6,6,ASH[0])
            with s.at(x,y):
                p(ASH[3],'-5 1 Q -5 -6 3 -4 5 1 1 4 2 0 -1 -1 -3 4')
                l(ASH[5],'-4 -1 -2 -4 1 -4')
                l(ASH[1],'2 -2 3 0 1 2')
    s.mat=FACE
    for side in [-1,1]:
        with s.at(96,0,sign=side):
            p(ASH[3],'0 52 21 48 35 54 41 66 36 80 29 87 28 99 17 113 0 114')
            p(WARM[3],'0 68 Q 13 47 29 56 Q 43 67 26 87 24 97 15 108 0 113')
            p(WARM[4],'0 69 Q 10 54 26 58 Q 34 61 31 77 22 87 14 96 0 102')
            p(WARM[5],'0 74 12 62 20 60 20 66 5 74 5 84 0 86')
            p(WARM[2],'2 79 8 72 20 66 29 67 19 72 25 80 18 87 11 84')
            p(WARM[4],'7 79 14 73 25 72 26 80 18 84')
            p(WARM[5],'26 77 24 82 17 85 11 82')
            l(ASH[3],'9 83 17 85 21 84')
            p(ASH[0],'4 71 9 66 18 64 29 67 18 67 12 68')
            p(ASH[3],'5 70 11 66 22 65 17 67')
            l(BODHI[5], '6 68 10 66 21 64')
            p(ASH[0],'6 78 Q 17 81 27 76 23 80 17 82 12 82')
            l(WARM[5], '9 77 18 77 22 76')
            l(WARM[5], '11 82 18 83 23 81')
            p(WARM[3],'1 78 8 88 0 92')
            p(ASH[2],'10 104 23 95 26 85 30 103 27 99 21 111 26 107 20 115 0 126')
            p(ASH[5],'12 109 23 103 20 111 25 109 18 115 9 118 11 116 0 123 2 116')
            l(BODHI[6],'10 113 19 110 15 114')
    o(WARM[3],96,98,22,15)
    o(WARM[5],96,98,21,13)
    p(WARM[6],'78 93 Q 98 81 115 95 Q 97 91 78 95')
    p(WARM[4],'87 106 Q 96 111 105 106 100 111 92 111')
    p(WARM[2],'83 88 89 85 96 87 103 85 109 88 103 92 96 91 89 92')
    p(ASH[1],'86 89 90 87 94 90 91 90 90 91')
    p(ASH[1],'99 90 103 87 106 89 102 91')
    l(WARM[6],'92 85 96 86 100 85')
    l(WARM[3], '95 91 95 97')
    p(ASH[1],'79 96 Q 96 102 113 96 Q 96 105 79 96')
    l(WARM[6],'90 103 101 103')
    s.mat=FOIL
    l(GOLD[3], '57 56 Q 96 35 135 56',5)
    l(GOLD[6], '57 54 Q 96 34 135 54')
    for side in [-1,1]:
        with s.at(96,0,sign=side):
            s.rim((GOLD[1],GOLD[4],GOLD[6]),'2 49 Q 8 39 15 46 Q 20 54 11 53 8 50 10 47',5)
    s.bead(96,50,7)
    s.bead(96,50,5,LAPIS)
    s.bead(96,62,3,GOLD)
    s.dot('fffad0',96,68)


def abhaya(s, x, y, k=1, angle=0):
    """Raised hand, outward palm, a miniature wheel incised into the gold."""
    p,l=s.p,s.l
    with s.at(x,y,k,angle):
        s.mat=FACE
        p(SKIN[3],'-12 21 -18 9 -19 -21 -17 -27 -14 -26 -11 -22 -12 -32 -10 -36 -6 -35 -4 -29 -5 -36 -2 -40 2 -39 4 -35 4 -30 6 -34 9 -35 12 -32 13 -10 20 -17 24 -16 24 -10 19 -2 16 10 10 19 9 32 -12 31',SKIN[0],2)
        p(SKIN[4],'-10 26 -14 12 -16 -22 -12 -20 -10 -5 -9 -33 -6 -30 -5 -11 -2 -37 1 -34 3 -12 8 -32 10 -30 8 2 20 -13 16 3 10 14 6 18 5 25')
        for x,y in [(-17,-22),(-10,-30),(-2,-34),(7,-29)]:
            l(SKIN[5],[(x,y),(x+1,-10)],2)
            l(SKIN[2],[(x+4,y+3),(x+5,-7)])
            l(SKIN[6],[(x,y+1),(x+1,y-2)])
            l(SKIN[2],[(x,-16),(x+2,-16)])
        p(SKIN[5],'-13 -7 8 -10 10 -3 22 -14 13 1 13 7 6 14 -6 14')
        l(SKIN[3],'-12 -4 -3 -7 9 -6')
        l(SKIN[3],'-12 2 1 0 12 7')
        l(SKIN[2],'5 11 5 4 12 -1')
        l(SKIN[6],'12 -5 21 -15')
        s.mat=GEM
        s.o(GOLD[4],-2,3,9,9,GOLD[1])
        s.o(GOLD[6],-2,3,6,6,GOLD[3])
        for i in range(8):
            l(GOLD[3],[(-2,3),polar(-2,3,i*math.pi/4,7)])
        s.bead(-2,3,3,LAPIS)
        s.rim((GOLD[1],GOLD[4],GOLD[6]),'-13 21 10 21',5)
        for i in range(5):
            s.bead(-13+i*6,22+(2 if i in (1,2,3) else 0),4,MINT)


def sutra_robe(s):
    p,l=s.p,s.l
    s.mat=SILK
    p(AQUA[0], '0 224 7 152 44 120 74 105 120 105 162 124 189 166 196 224', INK,2)
    p(SAFFRON[3], '62 115 104 113 145 124 135 152 128 200 53 164',BODHI[0])
    p(SAFFRON[5], '77 118 Q 86 147 131 134 113 143 125 143 105 152')
    p(SAFFRON[4], '85 110 106 125 126 114 134 125 102 136')
    p(SAFFRON[1], '66 108 106 152 99 158 53 115')
    p(SAFFRON[5], '68 112 90 135 68 123 85 140 109 158 98 161 69 132')
    p(AQUA[3], '13 148 Q 46 104 63 116 86 145 127 186 115 221 15 226')
    p(AQUA[2], '40 125 76 141 68 137 78 149 59 146 80 160 54 152 73 176 6 166')
    p(AQUA[4], '46 117 68 119 108 160 102 158 73 135 84 149 64 138')
    l(AQUA[5],'44 119 64 125 82 139')
    # Folded ochre robe over the left shoulder, couched with gold thread.
    p(LACQUER[1], '43 199 Q 120 162 127 110 Q 190 105 200 221 86 232 12 226',INK,2)
    p(LACQUER[3], '51 200 Q 135 152 132 111 156 123 126 174 152 150 138 177 116 189 142 180 107 214 75 224 34 224')
    p(CARMINE[3], '150 122 175 136 188 180 181 225 136 225 158 194 126 212 147 191 111 192')
    p(CARMINE[4], '144 128 Q 143 166 93 179 118 161 134 139 99 171 118 151 132 118')
    p(LACQUER[4], '114 194 162 148 175 151 165 184 169 168')
    p(CARMINE[5], '137 120 146 126 134 141 142 141 112 163 130 145')
    s.mat=FOIL
    s.rim((GOLD[0],GOLD[3],GOLD[5]), '33 207 Q 114 166 128 110',7)
    s.rim((GOLD[1],GOLD[5]), '59 211 Q 143 169 147 118',4)
    s.rim((GOLD[1],GOLD[4]), '74 230 Q 135 192 161 127',4)
    s.rim((GOLD[1],GOLD[4]), '86 235 Q 153 200 176 141',3)
    for u,v,a in [(125,119,.38),(117,137,.5),(104,155,.69),(93,166,.88),(79,180,.97),(60,194,1.04)]:
        with s.at(u,v,angle=a):
            s.rim((GOLD[1],GOLD[4]),'2 0 42 0',3)
            s.bead(12,0,3)
            l(GOLD[6],'14 0 23 0')
            p(GOLD[4],'24 -6 28 -10 32 -6 28 -3')
            p(GOLD[2],'26 -6 28 -9 30 -6')
            s.dot(GOLD[6],28,-5)
    for j in range(4):
        lotus_petal(s,149+5*j,132,.63,-.6+j*.47,BODHI)


def mala(s):
    """Obsidian rosary, gold dividers and two tones of jade."""
    s.mat=GEM
    for side in [-1,1]:
        for i,(x,y,r) in enumerate([(37,111,6),(42,122,7),(42,134,7),(39,146,7),(33,158,8),
                                     (25,169,8),(14,177,8)]):
            x=96+side*x
            s.o(ONYX[0],x,y,r,r,edge=GOLD[1])
            s.o(AQUA[1],x,y-1,r-2)
            s.o(AQUA[2],x-2,y-2,r-3)
            s.l(AQUA[5],[(x-4,y-2),(x-1,y-4)])
            s.dot('fff4bd',x-3,y-3)
            s.l(AQUA[4],[(x+1,y+r-2),(x+4,y+r-4)])
            if i%3==1:
                s.bead(x,y,r,GOLD)
                s.bead(x,y,r-2,MINT)
    s.bead(96,181,12)
    s.bead(96,181,9,MINT)
    tassel(s,96,197,.76,-.09,AQUA)


def lotus_throne(s,x,y,k=1,t=GOLD):
    with s.at(x,y,k):
        for i in [3,-3,2,-2,1,-1,0]:
            lotus_petal(s,i*8,5-abs(i),.95,i*.50,t)


def sun_wukong_awakened():
    s=Scroll(386,['fffabd','9deac5','2b7995','101938'],(96,77),125)
    p,l=s.p,s.l
    s.mat=SKY
    s.flecks([AQUA[5],AQUA[6],GOLD[4]],146,dx=0,dy=-2)
    dharma_wheel(s,96,88,79)
    for x,y,sign in [(12,87,1),(178,83,-1),(-1,42,1),(177,49,-1)]:
        with s.at(x,y,.8,sign=sign):
            p(AQUA[3],'-23 2 Q -19 -9 -9 -5 0 -6 Q 6 -18 20 -6 26 -5 42 0 12 0 16 3 3 1')
            p(AQUA[5],'-17 -4 0 -4 Q 7 -17 18 -7 13 -8 11 -8 3 -5 24 -2')
            l(GOLD[5],'1 -7 11 -10 19 -7')
    sutra_robe(s)
    # The heavy kasaya falls across the lighter robe. Small lotus knots
    # mark two of its stitched panels. Keep the chest below the seal quiet.
    s.mat=SILK
    p(AQUA[1], '51 139 Q 68 142 81 152 72 145 84 151 94 153 84 164 74 160 79 158')
    p(AQUA[3], '48 137 66 142 78 149 89 155 83 160 71 156 76 155 62 147 70 153 53 149')
    p(AQUA[4], '60 146 Q 68 149 82 157 73 154 67 153')
    p(AQUA[1], '59 156 Q 72 157 84 162 77 169 63 166 72 165')
    l(AQUA[4], '61 159 69 162 73 162')
    p(SAFFRON[2], '76 122 100 134 113 132 104 137 114 135 104 143 97 140')
    p(SAFFRON[5], '84 128 96 135 109 135 98 138')
    p(SAFFRON[6], '101 140 104 141 115 134 108 141 104 144')
    s.mat=FOIL
    p(AQUA[2], '58 116 65 115 102 149 95 156')
    s.rim((AQUA[1],GOLD[3]), '60 116 Q 76 137 95 150',3)
    l(AQUA[5], '60 119 Q 78 140 92 150')
    l(GOLD[5], '72 129 78 136 84 140')
    with s.at(67,139,.85,-.49):
        p(AQUA[4], '0 6 -9 -4 -3 -2 0 -10 3 -2 8 -3')
        p(AQUA[2], '0 5 -2 -2 0 -8 2 -2')
        l(AQUA[5], '-5 1 -9 -4 -3 -2 0 -9 2 -3')
        l(BODHI[4], '-9 2 -4 5 1 7 8 2 5 2')
        s.dot(GOLD[6],-1,4)
    for x,y,a in [(118,146,.5),(132,157,.6),(108,163,.68),(122,172,.75)]:
        with s.at(x,y,angle=a):
            p(CARMINE[2], '-4 0 0 -4 4 0 0 4')
            l(BODHI[4], '-3 0 0 -4 4 0 0 4 -3 0')
            l(BODHI[5], '-3 0 -1 -2')
            s.dot(GOLD[5],0,0)
    l(GOLD[4], '157 126 168 141 173 157 169 152 166 139')
    l(BODHI[5], '166 140 166 146 162 145 162 142')
    peaceful_visage(s)
    s.mat=FACE
    for side in [-1,1]:
        with s.at(96,0,sign=side):
            l(WARM[5], '22 59 29 61 31 64')
            l(WARM[5], '27 72 23 74 13 75')
            l(WARM[3], '27 79 24 83 19 85')
            l(WARM[6], '10 91 16 93 18 95')
            l(WARM[4], '19 98 17 102 12 104')
            l(ASH[4], '25 101 21 109 28 105')
            l(BODHI[5], '16 114 11 115 7 118')
            l(GOLD[4], '22 48 26 48 32 53 36 54 34 50')
            s.bead(23,49,2)
    p(WARM[6], '92 105 101 105 98 107')
    mala(s)
    # A single upright staff hovers above the open palm, with its
    # own rotating lotus nimbus. The other hand holds the wheel seal.
    s.relief=True
    s.mat=SILK
    p(AQUA[1], '4 183 Q 17 173 55 178 78 193 88 224 -10 226',INK,2)
    p(AQUA[3], '15 187 37 189 59 186 69 200 51 201 55 199 9 197')
    p(AQUA[5], '4 197 27 198 41 208 10 202')
    s.mat=GILT
    s.rim((GOLD[1],GOLD[3],GOLD[6]), '5 177 Q 39 186 61 174',7)
    abhaya(s,35,148,1,-.05)
    with s.at(164,86,angle=-1.51):
        s.mat=HALO
        s.o(None,10,0,24,edge=GOLD[5])
        s.o(None,10,0,21,edge=AQUA[5],w=2)
        as_you_wish(s,0,0,.444,0,lotus=True)
        s.bead(1,0,6)
        s.bead(1,0,4,MINT)
        s.bead(67,0,3)
    from build_celestials import open_hand
    open_hand(s,154,168,.88,-.07,1,SKIN)
    s.mat=FOIL
    s.rim((GOLD[0],GOLD[3],GOLD[6]), '121 187 141 199 164 198',8)
    s.mat=SILK
    p(LACQUER[2],'139 190 170 169 159 189 177 178 165 201 185 193 176 219 163 211 145 211')
    p(LACQUER[4],'153 196 173 181 158 200 180 190 166 204 173 201 157 219')
    p(AQUA[2],'2 208 29 192 58 201 69 210 44 198 34 188')
    p(AQUA[4],'0 200 29 192 14 191 2 194')
    s.mat=FOIL
    s.rim((GOLD[1],GOLD[4]),'58 178 Q 70 193 79 210',5)
    s.rim((GOLD[1],GOLD[4]),'141 181 Q 174 185 184 165',4)
    s.rim((GOLD[0],GOLD[3],GOLD[6]),'126 182 Q 141 204 178 198',7)
    for x,y in [(128,181),(133,189),(141,195),(150,198),(159,198),(168,196)]:
        s.bead(x,y,4)
    s.bead(141,191,5,MINT)
    for i in range(5):
        with s.at(16+i*9,187+i%2*4,.56,.12):
            lotus_petal(s,0,13,.61,.18,AQUA)
    for x,y in [(10,63),(96,47),(132,63),(176,49),(33,151),(108,164),(162,104)]:
        spark(s,x,y,'fffcc6',5)
    s.mat=GEM
    lotus_throne(s,37,225,1.11,AQUA)
    lotus_throne(s,154,225,1.12,AQUA)
    lotus_throne(s,96,225,1.29,GOLD)
    return s.finish(386)


def clear_scroll():
    """Full resolution transparent layer for moving weapons and apparitions."""
    s=Scroll(0,[INK,INK])
    s.image.paste((0,0,0,0),(0,0,192,224))
    return s


def wukong_grip(blessed=False):
    s=clear_scroll()
    fist(s,138,100,1.13,-1.30,f=SAND if blessed else SKIN)
    return s.image


def wukong_avatar(blessed=False):
    """An independent hand and the moving staff share the same local pivot."""
    s=clear_scroll()
    p,l=s.p,s.l
    if blessed:
        dharma_wheel(s,91,88,77)
        for q in [-1,1]:
            with s.at(90,89,sign=q):
                p(AQUA[2],'21 6 C 115 -41 34 96 94 39 Q 64 80 40 36 11 20',INK)
                p(AQUA[4],'38 4 Q 54 1 59 27 51 14 59 37 38 5')
                l(GOLD[6],'38 4 Q 55 0 61 27 Q 68 59 90 43')
        with s.at(22,11,.65):
            sutra_robe(s)
            peaceful_visage(s)
            mala(s)
        p(AQUA[1],'28 162 22 136 28 118 38 102 91 142 114 134 121 107 155 105 168 130 164 156 156 166 101 180 57 172',INK,2)
        p(AQUA[3],'33 163 24 135 37 109 70 137 56 160 77 155 90 169 126 147 127 115 150 115 166 130 157 122 162 143 135 168')
        p(AQUA[5],'36 131 43 129 64 138 44 135 51 145 29 134')
        p(AQUA[5],'139 152 141 133 136 126 161 132 153 135 158 150 149 142 146 165')
        for x,y in [(49,122),(138,119)]:
            s.rim((GOLD[0],GOLD[3],GOLD[6]),[(x-16,y-3),(x,y+6),(x+15,y-3)],7)
            for j in range(-2,3):
                s.bead(x+j*7,y+7-abs(j)*3,5,AQUA)
        abhaya(s,49,103,.88,-.18)
        for x,y,r in [(108,151,4),(100,157,5),(92,161,5),(84,157,4),(76,152,4)]:
            s.bead(x,y,r)
        for x,y,k in [(42,171,.66),(141,172,.66),(92,176,1.02)]:
            lotus_throne(s,x,y,k,IVORY)
        lotus_throne(s,92,189,1.52,GOLD)
        for i in range(-3,4):
            lotus_petal(s,92+i*12,184-abs(i)*3,.95,math.pi-i*.42,AQUA)
        s.bead(92,188,11)
        s.bead(92,188,8,AQUA)
        for x,y,k,a in [(8,49,.5,-.3),(176,68,.6,.42),(20,169,.7,-.79),(147,201,.66,.4),(35,212,.58,-.2)]:
            lotus_petal(s,x,y,k,a,IVORY)
    else:
        for x,y,k,a in [(85,100,2.3,-.77),(47,90,1.3,-.65),(67,88,1.34,-.47),(130,105,1.7,.61),(120,89,1.56,.18),(152,143,1.38,.34)]:
            plume(s,x,y,k,a)
        p(CARMINE[1], '76 77 C 44 71 35 40 0 68 Q 29 57 9 109 Q 27 102 15 146 38 122 60 135',INK)
        p(CARMINE[3],'56 73 Q 27 47 10 65 Q 30 58 14 100 35 80 29 94')
        l(GOLD[5],'8 65 Q 30 58 15 103 30 94')
        with s.at(15,12,.685):
            qi_tian(s)
            simian(s)
            pheasant(s,108,29,.98,-.07)
            pheasant(s,87,39,.82,-.42)
            phoenix_crown(s)
        p(CARMINE[3],'21 80 11 119 7 108 2 134 4 154 15 147 5 169 29 160 44 137',INK)
        p(CARMINE[5],'13 117 11 135 19 116 9 151 5 132 8 120 9 130')
        l(GOLD[5],'8 157 16 128 15 148 26 127')
        p(MANE[1],'32 112 14 134 22 164 54 190 85 181 95 153 49 153 51 127',INK)
        p(MANE[4],'30 127 28 142 44 146 38 146 50 160 24 153')
        vambrace(s,34,159,.95,.33)
        mudra(s,81,152,.86,.35,f=SKIN)
        p(MANE[2],'116 98 137 121 145 104 155 133 144 146 119 134')
        vambrace(s,145,150,.94,-1.71)
        for x,y,k,a in [(51,183,1.34,-1.02),(94,199,1.45,1.4),(144,177,1.6,.64),(111,180,1.06,.11)]:
            plume(s,x,y,k,a)
        p(SAND[2],'6 132 Q 42 180 83 162 Q 125 154 160 171 Q 172 172 180 150 Q 161 197 147 186 122 186 158 204 103 193 86 219 78 196 30 195 42 187 22 184 53 177 Q 15 170 6 132',INK)
        p(SAND[4],'21 154 Q 49 177 89 164 Q 108 159 132 166 Q 103 166 122 176 90 171 76 187 79 183 Q 67 173 50 183 64 174 Q 36 174 21 154')
        p(SAND[5],'34 165 Q 63 175 84 166 74 173 91 170 Q 66 185 68 176')
        l(SAND[6],'43 169 Q 68 175 84 166')
        p(GOLD[5],'139 173 Q 164 184 174 163 Q 166 182 143 183 148 180 115 178')
        p(SAND[3],'42 183 65 179 90 171 112 169 128 176 110 176 143 199 109 190 116 187 85 212 76 189 64 193 66 184')
        p(SAND[5],'84 203 81 180 108 171 126 175 97 176 121 188 102 184')
        p(SAND[6],'84 196 82 181 95 179 85 183 94 184')
        for x,y,q in [(59,181,1),(120,178,-1)]:
            with s.at(x,y,sign=q):
                s.rim((SAND[1],GOLD[4]),'-19 7 C -13 10 -1 -2 8 -2 C 24 -2 17 13 10 8 Q 6 5 12 3',4)
                l(GOLD[6],'-14 7 2 0 10 -3 15 -2')
                l(GOLD[6],'9 5 13 4')
        s.bead(87,184,7)
        s.bead(87,184,5,CARMINE)
        for x,y,r in [(36,168,4),(117,177,7),(84,167,3),(176,140,7),(152,52,4),(56,31,4)]:
            spark(s,x,y,GOLD[6],r)
    s.image.alpha_composite(wukong_grip(blessed))
    return s.image


def jingu_bang_awakened():
    s=clear_scroll()
    as_you_wish(s,48,16,.3,0,lotus=True)
    for sign in [-1,1]:
        with s.at(48,16,sign=sign):
            for x in (16,38):
                for q in (-1,1):
                    s.p(GOLD[4],[(x-6,0),(x-8,6*q),(x+1,5*q),(x+5,0)],GOLD[0])
                    s.l(GOLD[6],[(x-7,5*q),(x,4*q),(x+3,0)])
            s.bead(18,0,4,MINT)
            s.bead(37,0,4)
            s.bead(37,0,2,MINT)
            s.rim((GOLD[0],GOLD[3],GOLD[6]),'44 -5 44 5',7)
            s.l(MINT[5],'1 -1 14 -1')
            s.dot(GOLD[6],47,0)
    return s.image.crop((0,0,96,32))
