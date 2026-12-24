"""Painted headdresses, brocades, ritual vessels and court immortals."""
import math
from build_gongbi import (
    FACE, FAIR, FUR, GEM, GILT, GOLD, INK, LAPIS, MINT, MOON, NIGHT, ONYX,
    RAY, ROSE, SILK, Scroll, aureole, eclipse, face, polar, spark, tassel, tresses,
)


def cloud_bun(s, t=ONYX, jewel=LAPIS):
    p,l=s.p,s.l
    s.mat=FUR
    p(t[1], '61 65 Q 26 44 45 23 C 72 3 90 32 91 49 79 69', t[0],2)
    p(t[2], '47 54 Q 34 24 60 21 Q 84 18 87 44 Q 80 24 60 28 Q 45 32 52 46 56 32 65 29 Q 55 44 62 54')
    l(t[3],'50 27 Q 76 15 84 42')
    p(t[1], '57 43 C 52 -2 110 -10 116 36 98 42', t[0],2)
    p(t[2], '64 32 C 59 10 90 3 105 20 88 15 Q 67 18 67 29 70 19 84 17 Q 75 23 72 32')
    l(t[3],'61 31 Q 68 5 95 12')
    l(t[4],'72 15 80 12 89 13')
    l(t[2],'79 29 Q 99 11 111 30')
    s.mat=GILT
    s.rim((GOLD[0], GOLD[3], GOLD[5]), '35 15 60 37 92 51',6)
    s.bead(35,15,6,jewel)
    s.rim((GOLD[0], GOLD[3], GOLD[5]), '29 37 63 45',4)
    s.bead(29,37,4)
    tassel(s,31,42,.68,.48,jewel)


def chrysanthemum(s, x, y, k=1, t=GOLD, jewel=ROSE, n=10):
    with s.at(x,y,k):
        s.mat=GILT
        for i in range(n):
            with s.at(0,0,angle=math.tau*i/n):
                s.p(t[3], '0 0 -4 -10 0 -16 4 -11 4 -5',t[0])
                s.p(t[5], '-1 -5 -3 -10 0 -15 2 -11')
                s.l(t[6], '-1 -10 0 -13')
                s.l(t[2], '2 -10 1 -4')
        s.bead(0,0,7,t)
        s.bead(0,0,5,jewel)


def open_hand(s,x,y,k=1,angle=0,sign=1,f=FAIR):
    """A raised palm below an offering, with a turned wrist and bent fingers."""
    p,l=s.p,s.l
    with s.at(x,y,k,angle,sign):
        s.mat=FACE
        p(f[2], '-13 9 -20 0 -23 -6 -27 -9 -29 -14 -24 -13 -15 -5 -7 -6 -2 -10 9 -10 15 -16 18 -15 17 -10 22 -13 24 -11 19 -6 24 -6 27 -9 30 -7 26 -2 17 2 10 9 -3 15 -12 28 -22 27',f[0],2)
        p(f[3], '-17 5 -25 -9 -16 -4 -4 -5 12 -8 16 -14 15 -9 6 -6 13 -5 21 -10 19 -7 8 -3 22 -5 28 -7 25 -3 6 2 -4 8 -14 22 -18 19')
        p(f[5], '-24 -10 -16 -4 -4 -8 8 -8 13 -12 10 -7 0 -5 13 -4 4 -1 -12 4 -10 2')
        p(f[4], '-7 6 15 1 7 8 -2 13 -12 23 -14 18')
        l(f[6], '-13 0 -7 -4 7 -6')
        l(f[6], '2 1 19 -3')
        l(f[2], '-7 8 -4 4 2 4')
        l(f[4], '-23 -8 -14 2')
        l(f[2], '14 -7 7 -4 1 -4')
        l(f[2], '18 -3 13 -2 5 -1')
        l(f[3], '9 1 3 1')
        l(f[2], '-18 -3 -8 2 -15 2')
        l(f[6], '-10 1 -3 2')
        p(f[4], '-13 5 -6 9 0 4 10 1 8 5 2 10 -4 14')
        s.mat=GILT
        s.rim((GOLD[1],GOLD[3],GOLD[6]),'-17 9 0 21',6)
        s.bead(-7,18,4,LAPIS)


def silk_robe(s, t=LAPIS, trim=MOON, gold=GOLD):
    p,l=s.p,s.l
    s.mat=SILK
    p(t[1], '64 110 106 97 130 124 152 159 145 187 134 203 142 234 19 235 26 199 34 132',INK,2)
    p(t[3], '75 111 119 122 144 149 134 161 143 158 141 193 91 205 68 175')
    p(t[4], '77 116 111 123 137 143 123 159 138 151 113 173 81 186')
    p(t[2], '63 120 95 171 112 177 71 202 92 201 132 187 119 204 87 206 120 212 83 215 63 223')
    p(t[5], '103 131 Q 99 150 116 157 132 143 108 136')
    p(trim[3], '66 106 81 99 114 126 108 155 94 157 74 137',trim[0])
    p(trim[5], '70 106 84 107 111 131 107 148 93 133')
    p(trim[6], '74 107 92 128 77 119 97 144')
    p(trim[3], '119 113 124 127 114 154 84 185 71 183 103 150',trim[0])
    p(trim[6], '120 120 Q 113 155 79 178 108 144')
    s.mat=GILT
    s.rim((gold[1],gold[3],gold[5]),'67 107 91 143 106 153',5)
    s.rim((gold[1],gold[3],gold[5]),'125 126 Q 118 158 71 186',5)
    s.rim((gold[1],gold[3],gold[5]),'33 191 Q 100 215 145 187',8)
    s.bead(100,201,12,gold)
    s.bead(100,201,9,t)
    s.mat=SILK
    p(trim[3], '66 113 Q 32 109 27 141 21 175 -4 216 47 227 Q 68 205 74 175 83 154 75 131',trim[0],2)
    p(trim[5], '62 120 Q 37 117 30 152 5 214 Q 33 196 48 149 29 205 Q 68 154 63 126')
    p(trim[6], '67 115 Q 39 121 35 148 47 127 38 151 54 133 50 149')
    p(trim[4], '56 167 67 143 70 165 64 194 47 212')
    p(t[2], '46 124 55 118 76 152 58 193 28 225 5 225 41 187 57 155',t[0])
    p(t[4], '52 124 59 134 61 160 44 195 18 220 43 183 58 151')
    s.rim((gold[1],gold[4],gold[6]), '51 119 Q 68 154 10 222',5)
    s.rim((gold[1],gold[4]),'66 128 72 152 50 201',4)
    for x,y in [(60,152),(51,180),(39,201)]:
        s.bead(x,y,4,gold)
    chrysanthemum(s,55,127,1.15,gold,t)


def funnel(s, x, y, k=1):
    """Hunyuan Jindou: square, flared ritual measure, not a round cauldron."""
    with s.at(x,y,k):
        p,l=s.p,s.l
        s.mat=GILT
        p(GOLD[2], '-32 -32 -8 -42 29 -35 22 -8 2 0 -26 -10',GOLD[0],2)
        p(GOLD[3], '-31 -31 3 -20 2 0 -24 -11')
        p(GOLD[4], '-28 -29 2 -19 1 -7 -26 -15')
        p(GOLD[1], '-29 -32 -9 -40 26 -34 3 -23')
        p('f47f24','-23 -29 -9 -34 16 -31 3 -23')
        p(GOLD[2],'7 -23 26 -34 19 -10 5 -5')
        p(GOLD[4],'9 -21 24 -30 14 -13 6 -10')
        s.rim((GOLD[1],GOLD[4],GOLD[6]),'-31 -31 -8 -41 27 -35 4 -22 -31 -31',5)
        s.rim((GOLD[1],GOLD[4],GOLD[6]),'-26 -10 2 -2 20 -10',5)
        l(GOLD[6],'-28 -28 -2 -19')
        l(GOLD[5],'5 -22 4 -3')
        for x,y in [(-23,-21),(-17,-19),(-11,-17),(-5,-15),(9,-15),(14,-18),(19,-21)]:
            s.bead(x,y,2)
        s.bead(4,-13,5,GOLD)
        s.bead(4,-13,3,LAPIS)
        s.mat=RAY
        spark(s,5,-29,'fffcca',8)
        spark(s,-25,-11,'fffcca',4)


def yunxiao():
    s=Scroll(93,['98eccf','367e9c','153469','07142d'],(77,88),134)
    p,l=s.p,s.l
    eclipse(s,88,98,LAPIS,63)
    aureole(s,88,98,78,['115673','157085','68bcc5','fcffda'])
    s.flecks([GOLD[4],MINT[5],MOON[5]],150)
    # Blue-green gauze sails behind the black hair.
    s.mat=SILK
    p(LAPIS[3], '0 81 C 64 110 137 -5 204 33 193 50 Q 138 40 123 85 Q 46 144 -9 94', LAPIS[1])
    p(LAPIS[5], '8 91 Q 81 115 140 50 Q 165 12 204 42 Q 159 34 143 64 Q 62 127 8 91')
    p(LAPIS[4], '124 101 Q 186 133 213 25 Q 207 115 160 115 C 187 110 197 150 209 155 Q 183 140 145 138', LAPIS[1])
    p(LAPIS[4], '143 45 Q 160 20 195 35 187 32 199 41 Q 175 30 149 46 155 38')
    p(LAPIS[6], '143 44 Q 159 22 190 31 170 28 163 33 168 34 157 35')
    l(GOLD[5], '143 50 Q 166 25 197 43')
    l(LAPIS[6], '3 90 Q 20 100 35 93')
    l(MOON[6],'129 105 Q 180 130 196 62',2)
    l(LAPIS[5],'133 122 Q 170 103 199 147')
    s.mat=FUR
    p(NIGHT[0], '56 52 132 68 111 114 92 129 Q 37 133 -9 197 -9 170 17 136 Q 7 142 -4 130 40 91',INK)
    p(NIGHT[2], '64 89 Q 65 135 5 162 49 105 10 128 36 110')
    l(NIGHT[4], '54 98 Q 30 135 5 131')
    l(NIGHT[3], '61 90 Q 49 141 0 152')
    silk_robe(s,LAPIS,MOON)
    # The same coiling current as in the square measure runs along
    # the falling sleeve in silver thread.
    s.mat=SILK
    p(MOON[4], '17 179 24 174 34 149 32 172 41 153 30 185 15 206')
    p(MOON[6], '22 172 34 144 31 161 35 157 24 179 26 169')
    l(MOON[6], '14 192 Q 20 182 24 173')
    l(MOON[3], '15 199 Q 26 176 43 171 47 165 46 162 42 161 37 168 39 173 43 174')
    l(LAPIS[3], '23 185 32 178 29 173 23 175 22 181 26 179')
    l(LAPIS[4], '37 168 40 165 43 166 40 170')
    l(LAPIS[5], '41 147 34 161 33 167 37 171')
    p(LAPIS[3], '114 154 132 151 120 164 129 160 111 172 94 172 105 167 98 168')
    p(LAPIS[4], '123 152 119 160 106 167 119 162 114 165 104 168 107 162')
    p(LAPIS[5], '121 148 126 148 110 162 111 157')
    l(LAPIS[5], '89 170 95 160 88 154 97 158')
    l(MOON[5], '123 151 116 157 114 157')
    l(LAPIS[4], '107 184 Q 119 181 129 174 124 178 116 182')
    s.mat=GILT
    for x,y,k in [(33,179,.64),(51,168,.56),(75,161,.62),(104,176,.72)]:
        with s.at(x,y,k,.48):
            p(GOLD[3], '0 -7 4 0 0 6 -4 0')
            p(GOLD[6], '0 -6 0 5 -3 0')
            s.dot(LAPIS[5],1,0)
    s.rim((LAPIS[1],LAPIS[5]), '25 200 42 192 51 172 57 160 63 160',3)
    l(GOLD[5], '43 190 49 180 49 174')
    l(MOON[6], '61 139 65 148 64 156')
    s.mat=FACE
    p(FAIR[2], '84 82 112 91 112 121 106 139 77 110', INK,2)
    p(FAIR[4], '86 90 109 100 111 121 104 132 85 110')
    p(FAIR[5], '86 102 97 113 107 117 109 122 104 129 87 109')
    s.mat=GILT
    l(GOLD[2],'85 104 94 116 108 123 113 119',4)
    l(GOLD[6],'85 104 94 115 108 122 113 118',2)
    s.bead(103,123,5,LAPIS)
    with s.at(-2, -4, 1, .045):
        cloud_bun(s,NIGHT)
        face(s,FAIR,LAPIS,NIGHT,fine=True,smiles=True)
        tresses(s,NIGHT,flowing=False)
        p(NIGHT[1], '67 60 Q 79 112 26 120 Q 72 117 74 78 69 66')
        l(NIGHT[0],'71 54 Q 97 132 17 128',2)
        l(NIGHT[2],'69 65 Q 79 111 43 115')
        l(NIGHT[3],'65 66 Q 71 98 47 111')
        l(NIGHT[4], '52 51 Q 54 83 41 94 50 87')
        l(NIGHT[3], '46 71 45 81 39 91')
        l(NIGHT[4], '63 74 62 96 55 103')
        l(NIGHT[3], '19 132 Q 45 127 57 114')
        # Gold cloud coronet and two dangling blue-jade beads.
        s.mat=GILT
        p(GOLD[2], '55 52 75 24 100 30 115 17 133 35 150 31 140 52 116 45 71 57', GOLD[0],2)
        p(GOLD[4], '60 48 75 28 100 36 116 21 128 38 147 33 135 49 112 42 75 53')
        p(GOLD[5], '63 47 77 29 87 35 81 33 75 41 105 36 116 23 125 38 113 32 106 41 84 46')
        l(GOLD[6], '76 27 102 33 114 19 128 35 147 31')
        l(GOLD[2], '72 45 96 37 114 39 124 33 133 42')
        l(GOLD[2], '126 35 132 43 138 39 136 37 133 40')
        l(GOLD[6], '128 39 131 45 140 39')
        l(GOLD[3], '79 31 89 36 95 34 100 35')
        s.bead(137,44,3,LAPIS)
        for j in range(3):
            s.bead(86+8*j,42-2*j,3)
        s.bead(116,39,10)
        s.bead(116,39,7,LAPIS)
        s.bead(120,55,4,LAPIS)
        chrysanthemum(s,68,47,1.24,GOLD,LAPIS)
        for i in range(7):
            s.bead(55-i,54+4*i,2,MOON)
        tassel(s,47,81,.69,.22,LAPIS)
        tassel(s,74,92,.60,.02,GOLD)
        s.bead(76,94,5,LAPIS)
    # A square sacred vessel floats above the hand. Its rising stream
    # brushes the pale moon but never crosses the eyes.
    s.relief=True
    s.mat=SILK
    p(LAPIS[2], '180 172 Q 141 173 61 207 28 232 170 230 181 202', INK,2)
    p(LAPIS[4], '152 178 Q 99 202 58 209 119 204 93 218 113 215 139 220 166 193')
    p(MOON[5],'144 176 168 188 161 208 133 195')
    p(LAPIS[3], '151 201 162 189 177 172 173 187 167 207')
    p(MOON[4], '145 180 165 186 152 189 155 193 136 193')
    l(GOLD[4], '168 188 168 183 164 182 164 185 170 191 177 184')
    s.rim((GOLD[1],GOLD[3],GOLD[6]), '139 177 Q 157 211 165 230',8)
    tassel(s,155,205,.9,.28)
    open_hand(s,151,164,.92,-.25)
    funnel(s,159,141,.92)
    s.bead(145,196,5,LAPIS)
    l(LAPIS[6], '138 192 Q 104 202 50 201')
    s.mat=RAY
    p(LAPIS[4], '155 114 Q 164 109 161 101 C 139 79 191 81 178 60 Q 191 79 165 83 Q 154 90 167 100 168 107', LAPIS[1])
    l(MOON[6],'156 115 Q 168 112 162 101 C 146 78 192 84 179 60')
    l(LAPIS[5], '170 102 Q 158 96 171 87 Q 194 78 180 50')
    for i in range(9):
        x,y=polar(166,91,i*.85,15+i)
        s.bead(x,y,2 if i%2 else 1,LAPIS)
    p(MINT[3], '37 229 Q 169 222 207 164 Q 187 211 133 225', MINT[1])
    p(MINT[5], '83 222 Q 159 218 190 186 Q 169 214 130 217')
    l(MOON[6], '122 222 Q 171 211 197 185')
    s.flecks([MINT[5],LAPIS[5],GOLD[5]],22,(19,183,190,222))
    for x,y in [(27,32),(56,50),(100,132),(116,38),(55,120),(145,176)]:
        spark(s,x,y,'fff5c7',5)
    return s.finish(93)
