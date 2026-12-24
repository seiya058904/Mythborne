/**
 * Enamel corner plates and tiny inlaid icons. Code-point rows are packed once
 * per shader build. They never need a texture unit, readback or extra pass.
 */
const keyFret = [
  '  ##################',
  ' #******************',
  '#*!ooooooooooooooooo',
  '#*o*********oxxxxooo',
  '#*o*xxxxxx!*oxxxxeee',
  '#*o*xxee#x!*ox######',
  '#*o*#eee#x!*ox*****#',
  '#*oo#*o*#x!*ox*xx*o#',
  '#*ox#*o*#x**ox*xx*o#',
  '#*ox#######*ox***oo#',
  '#*oxxxxxxxx*oxxxxx##',
  '#*o**********###### ',
  '#*ooooooo****#      ',
  '#oxxxxxxxxxx##      ',
  '#oxx#*ooo*ox#       ',
  '#oxx#*oxx*ox#       ',
  '#oxx#*ox##xx#       ',
  '#ooe#*o***ox#       ',
  '#ooe#*ooooox#       ',
  '#ooe#########       ',
];

// Rows in elemental order. A plain jewel is used when no element was supplied.
const seals = [
  ['...x...', '..xxx..', '.xxxxx.', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
  ['...x...', '..xxx..', '.xx.xx.', 'xx.x.xx', '.xx.xx.', '..xxx..', '...x...'],
  ['.....xx', '...xxxx', '..xxx.x', '.xxx.xx', '.xx.xx.', '..xxx..', '.x.....'],
  ['...x...', '...xx..', '..xxx..', '.xxxxx.', 'xx.xxx.', 'xx..xx.', '.xxxx..'],
  ['...x...', '..xx...', '..xxx.x', 'x.xxxxx', 'xxx.xxx', 'xx..xx.', '.xxxx..'],
  ['...x...', '..xxx..', '..xxx..', '.xx.xx.', 'xx...xx', 'xxxxxxx', '.......'],
  ['...xxx.', '..xxx..', '.xxx...', 'xxxxxxx', '...xxx.', '..xxx..', '.xx....'],
];

const cloud = [
  '          #####     ',
  '        ##     ##   ',
  '   #####    ##   #  ',
  '  #    #   #  #   # ',
  ' #  ##  #   ##    # ',
  '#  # #   ##     ##  ',
  ' ##   ##   #####    ',
  '      ######        ',
  '        ###         ',
];

// Ten three-bit pigments per uint, leftmost lower bit first.
function wireCode(row: string) {
  if (row.length !== 20) throw new Error('Broken key fret');
  const group = (start: number) => Array.from(row.slice(start, start + 10)).reduce(
    (bits, c, i) => bits | (' #x+o*!e'.indexOf(c) << (3 * i)), 0);
  return `uvec2(${group(0)}u,${group(10)}u)`;
}

function rowCode(row: string) {
  return Array.from(row).reduce((bits, c, i) => bits | (c === 'x' || c === '#' ? 1 << i : 0), 0) + 'u';
}

export const CARD_MOUNT_GLSL = `
uniform int u_elementSeal;
uniform vec2 u_size;
const highp uvec2 clasp[20] = uvec2[20](${keyFret.map(wireCode).join(',')});
const highp uint seal[49] = uint[49](${seals.flat().map(rowCode).join(',')});
const highp uint scrollCloud[9] = uint[9](${cloud.map(rowCode).join(',')});

int cornerEnamel(vec2 p) {
  if (max(p.x,p.y)>=20.0 || min(p.x,p.y)<0.0) return 0;
  highp uvec2 row = clasp[int(p.y)];
  highp uint bits = (p.x < 10.0 ? row.x : row.y);
  return int((bits >> uint((int(p.x)%10)*3)) & 7u);
}

const vec3 deepInk = vec3(.063, .037, .074);
const vec3 brightInlay = vec3(1., .868, .459);
const vec3 bronze = vec3(.57, .285, .092);
const vec3 gold = vec3(.885, .56, .145);

// A hard burnished edge with a narrow travelling highlight. The glare
// on the painted and metallic regions is controlled independently.
vec3 inlayColor(int ink, vec2 px, float phase, bool unlit) {
  float light = .55 + .30 * sin(px.x*.149+px.y*.075) + .15 * cos(dot(px, vec2(.071,.14)));
  float stripe = sin(dot(px, vec2(.085,.073)) + phase*1.65);
  float gloss = unlit ? 0.0 : smoothstep(.9,.99,stripe);
  if (ink == 1) return deepInk;
  if (ink == 2) return mix(vec3(.11,.052,.05), u_frameColor*.23, .34);
  if (ink == 3) return mix(vec3(.29,.119,.047),bronze,.35+light*.55);
  if (ink == 4) return mix(bronze,gold,.28+.57*light+.12*gloss);
  if (ink == 5) return mix(gold, brightInlay,.24+light*.60+gloss*.16);
  if (ink == 7) return u_frameColor*(.74+.25*light);
  return vec3(1., .93, .665);
}

vec3 deityRail(vec2 px, vec2 edge, float phase, bool unlit) {
  float v = min(edge.x,edge.y);
  float g = max(edge.x,edge.y);
  bool litSide = edge.x<edge.y ? px.x<54. : px.y<68.;
  if (v < 1.) return deepInk;
  if (v < 2.) return inlayColor(litSide ? 5 : 3, px, phase, unlit);
  if (v < 3.) return inlayColor(litSide ? 4 : 5, px, phase, unlit);
  if (v < 4.) return mix(inlayColor(3,px,phase,unlit), u_frameColor*.76, .73);
  if (v < 5.) {
    if (g == 20. || g == 23.) return bronze;
    return u_frameColor * (litSide ? .99 : .89);
  }
  return inlayColor(2,px,phase,unlit);
}

vec3 deityPredella(vec2 px) {
  float y = px.y - 124.;
  float edge = min(px.x,107.-px.x);
  vec3 bed = mix(vec3(.032,.05,.082),u_frameColor*.19,.66-.04*y);
  if (abs(y)>=5.5 || edge<8.) return deepInk;
  if (edge<14.) return abs(y)==1. ? bronze : bed;
  if (edge>49.) {
    float d=abs(y)+53.-edge;
    if (d<2.) return y<0. ? brightInlay : gold;
    if (d<3.) return bronze;
    return bed;
  }
  float dx = px.x<54. ? px.x-23. : px.x-84.;
  vec2 a = abs(vec2(dx,y));
  if (px.x<54. && max(a.x,a.y)<=5.) {
    if (max(a.x,a.y)==5.) return (a.x+a.y < 9.) ? bronze : bed;
    if (max(a.x,a.y)==4.) return (a.x+a.y<8.) ? deepInk : gold;
    int row = u_elementSeal*7 + int(y)+3;
    bool marked = ((seal[row] >> uint(int(dx)+3))&1u) != 0u;
    return marked ? min(vec3(1.),u_elemColor*(1.08-.055*y)) : bed;
  }
  if (px.x>=54. && a.x<8.) {
    // A single ranked gemstone, never a line of growth stars.
    float d = a.x*.69 + a.y;
    if (d > 5.1) return bed;
    if (d > 4.) return y>0. ? bronze : brightInlay;
    if (d > 3.4) return deepInk;
    float plane = sign(dx)*.19+sign(y)*.22;
    vec3 gem = u_frameColor*(.845-plane);
    if (u_rarity>=3. && a.x<2. && a.y<2.) gem=brightInlay;
    if (u_rarity>=4. && a.x<1. && y<-1.) gem=vec3(1.,.96,.84);
    return max(gem,vec3(.08));
  }
  int x=int(edge)-30, j=int(y)+4;
  if (x>=0&&x<20&&j>=0&&j<9) {
    if (((scrollCloud[j] >> uint(x))&1u) != 0u) return mix(bronze,brightInlay,.55-y*.085);
  }
  return bed;
}
`;
