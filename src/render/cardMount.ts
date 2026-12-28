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

export const CARD_MOUNT_BASE_GLSL = `
#ifndef u_elementSeal
uniform int u_elementSeal;
#endif
// u_size comes from the shared card instance.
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
  if (v >= 4. && v < 5.) {
    if (g == 20. || g == 23.) return bronze;
    return u_frameColor * (litSide ? .99 : .89);
  }
  int ink = v < 2. ? (litSide ? 5 : 3) : v < 3. ? (litSide ? 4 : 5) : v < 4. ? 3 : 2;
  vec3 c = inlayColor(ink, px, phase, unlit);
  return v >= 3. && v < 4. ? mix(c, u_frameColor*.76, .73) : c;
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

export const APOTHEOSIS_FILM_GLSL = `
#ifndef u_finish
uniform int u_finish;
#endif
const vec3 brightInlay = vec3(1., .868, .459);

// Two independent foils, a scalloped interference film and cinnabar-over-
// gold lacquer. Their registration is authored in each portrait's material
// atlas. Matte cloth and faces are outside both masks.
vec3 apotheosisFilm(vec3 c, vec2 px, vec2 uv, vec2 tilt, float clock, bool unlit,
                    float metal, float foil, int mount, bool frame, bool back) {
  bool iridescent = u_finish == 1;
  vec2 edge = min(px, vec2(107.,135.)-px);
  float bevel = min(edge.x, edge.y);
  bool pin = px.y>=119. && abs(px.x-84.)*.69+abs(px.y-124.)<=4.;
  bool setting = frame || pin || back;
  if (!setting && (unlit || max(metal,foil)<.26)) return c;
  vec2 q = uv-vec2(.5,.414);
  float t = (unlit || u_reducedMotion>.5) ? 0. : clock;
  float a = (tilt.x+tilt.y*.83) * .71 + t*.096;
  float f = dot(q,vec2(1.12,-.59))+.29*length(q)+a;
  // Dispersion travels along raised engraving. The varnish is darker
  // between the cuts, avoiding additive white washout over the gold.
  vec3 prism = .65+.32*cos(6.28318*(f+vec3(.03,.67,.36)));
  // Hammered electrum with jade cloisons on the first ascended tier.
  // Only metal, foil and the outer frame respond, never faces or text.
  if (u_finish==3) {
    float grain=fract(dot(floor(px),vec2(.382,.679)));
    float cut=abs(fract((px.x+px.y)*.08333)-.5);
    float shine=unlit?0.:smoothstep(.922,1.,cos(6.283*f+grain*.3));
    vec3 brass=mix(vec3(.79,.374,.063),vec3(1.,.883,.44),grain);
    if(pin||mount==7||frame&&bevel>=3.&&bevel<5.)
      return mix(brass,vec3(.072,.47,.396),step(.3,cut))+.19*shine;
    float spec=setting?.54:smoothstep(.27,.81,max(metal,foil))*.44;
    return mix(c,c*.71+brass*(.425+.27*shine),spec);
  }
  vec3 glaze = iridescent ? prism : vec3(.74,.082,.114);
  float lit = unlit ? 0. : pow(max(0.,cos(f*6.28318)),14.);
  if (setting) {
    if (mount==7 || (bevel>=3. && bevel<5. && mount==0) || pin) {
      float cut = pin ? (px.y<=124. ? 1.12 : .76) : (bevel<4. ? .76 : 1.);
      vec3 resin = mix(glaze, brightInlay, iridescent ? .09 : .018);
      return mix(c, resin*cut, .92) + lit*vec3(.10,.092,.057);
    }
    if (bevel<1.) return c;
    if (back && !frame && max(metal,foil)<.26) return c;
    float bright = smoothstep(.19,.45,max(c.r,max(c.g,c.b)));
    vec3 goldFilm = iridescent ? mix(prism,vec3(1.,.91,.67),.24) : vec3(1.,.69,.19);
    float comb = step(.5,fract((px.x+px.y)*.0625+a));
    c = mix(c,c*.52+goldFilm*.52,bright*(.49+comb*.24));
    // Opposed chevrons in enamel, a travelling split reflection on prism.
    float lane=abs(fract((px.x-px.y)*.0625)-.5);
    float crest=iridescent?smoothstep(.92,1.,cos(12.566*f+.8*lane)):
      step(.37,lane)*step(1.5,bevel)*step(bevel,4.);
    return c+bright*goldFilm*(lit*.16+.15*crest);
  }
  float gloss = max(smoothstep(.3,.75,foil),smoothstep(.36,.79,metal)*.74);
  float guard = smoothstep(.065,.31,dot(c,vec3(.30,.56,.14)));
  if (gloss*guard<.02) return c;
  // Hand-sized overlapping scallops reveal a moving spectral rim. The
  // moving band is broad, fully deterministic and never a full-card flash.
  vec2 v = px/vec2(13.,9.);
  v.x+=.5*mod(floor(v.y),2.);
  vec2 cell = fract(v)-vec2(.5,.90);
  float shell = 1.-smoothstep(.02,.11,abs(length(cell*vec2(1.38,1.))-.61));
  float brush = .5+.5*cos((f+cell.x*.09)*12.56636);
  float weight = gloss*guard;
  vec3 ink = iridescent ? prism : mix(vec3(.80,.11,.08),brightInlay,shell*.53+lit*.47);
  c = mix(c,c*.75+ink*.38,weight*(.32+.42*brush));
  c += weight*(shell*brush*.16+lit*.23)*mix(ink,brightInlay,.27)*max(vec3(0.),vec3(1.)-c*.72);
  return c;
}
`;

export const CARD_MOUNT_GLSL = `${APOTHEOSIS_FILM_GLSL}\n${CARD_MOUNT_BASE_GLSL}`;
