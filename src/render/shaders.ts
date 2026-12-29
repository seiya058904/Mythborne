/**
 * All WebGL2 GLSL 300 es Shaders for Mythborne V2 (Flagship Elevation).
 * Credits & Provenance (documented in THIRD_PARTY_LICENSES.md):
 * - Screen-space Shockwave Spatial Refraction, Chromatic Fresnel Distortion & Radial Blur:
 *   ported & upgraded to GLSL 300 es from OpenDuelyst (CC0-1.0) ShockwaveFragment.glsl,
 *   Distortion.glsl, Refraction.glsl, Fresnel.glsl, RadialBlurFragment.glsl, VoronoiPrismaticFragment.glsl.
 * - 3D-Tilt Perspective Card Projection, Pixel-Quantized Glare/Lattice, 3-Stage Pack Tear &
 *   Hard-Pixel Instanced VFX concepts inspired by MythRip (principles re-engineered natively with
 *   4-channel physical Material Masks + 4-Tier Treasure Material System + Mythic Ink/Blade/Array FX).
 */

import { APOTHEOSIS_FILM_GLSL, CARD_MOUNT_GLSL } from './cardMount';
import { PORTRAIT_GLSL } from './portraitShader';

export const FULLSCREEN_VS = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 v_uv;
void main() {
  vec2 p = POS[gl_VertexID];
  v_uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

export const BACKDROP_ILLUMINATE_GLSL = `
vec3 illuminate(vec3 col, vec2 uv) {
  vec3 ink = texture(u_inkTex, uv).rgb;
  vec2 p = floor(uv * vec2(textureSize(u_farTex, 0)));
  float t = u_time;
  if (ink.r > 0.0) {
    float lane = fract(p.x * 0.618);
    float phase = p.y * 0.041 - t * (1.9 + lane) + lane * 18.4;
    float crest = max(0.0, 1.0 - 5.5 * abs(fract(phase) - 0.5));
    col += vec3(.32,.36,.38) * ink.r * crest;
  }
  if (ink.g > 0.0) {
    float pulse = 0.56 + 0.26 * sin(t * 2.34 + p.x * .17) + 0.18 * sin(t * 4.8);
    col += vec3(.31,.19,.08) * ink.g * pulse;
  }
  if (ink.b > 0.0) {
    float ray = .56 + .25 * cos(p.x * .032 + t * .63) + .19 * sin((p.x + p.y * .12) * .083 - t);
    vec3 tint = vec3(.32,.24,.13);
    col += tint * ink.b * ray;
  }
  return col;
}
`;

/**
 * 1. Native pixel landscape (Title/Sanctum boot shader). Battle realm and sky
 * shaders live in battleShaders.ts and swap in once battle assets load.
 */
export const BACKDROP_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_farTex;
uniform sampler2D u_midTex;
uniform sampler2D u_inkTex;
uniform vec4 u_farRect;
uniform vec4 u_midRect;
uniform float u_time;
uniform float u_exposure;
uniform bool u_dynamic;
uniform int u_realm;
out vec4 fragColor;

${BACKDROP_ILLUMINATE_GLSL}

void main() {
  vec2 screen = vec2(v_uv.x, 1.0 - v_uv.y);
  vec2 sky = u_farRect.xy + u_farRect.zw * screen;
  vec2 ground = u_midRect.xy + u_midRect.zw * screen;
  vec4 stage = texture(u_midTex, ground);
  vec3 col = vec3(0.);
  if (stage.a < 1.) {
    col = texture(u_farTex, sky).rgb;
    if (u_dynamic) col = illuminate(col, sky);
  }
  fragColor = vec4(mix(col, stage.rgb, stage.a) * u_exposure, 1.0);
}
`;

// These sprites share an atlas, blend mode and draw order. Fetch per-instance
// transforms only in the vertex stage, leaving the material shader for FX.
export const SCENERY_CAPACITY = 20;
export const SCENERY_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_quad;
uniform vec4 u_batch[${SCENERY_CAPACITY * 4}];
out vec2 v_uv;
flat out vec4 v_tint;
void main() {
  int i = gl_InstanceID * 4;
  vec4 view = u_batch[i], rect = u_batch[i+1], uv = u_batch[i+2];
  vec2 local = a_quad * rect.zw;
  float c = cos(view.z), s = sin(view.z);
  vec2 screen = rect.xy + vec2(local.x*c-local.y*s,local.x*s+local.y*c);
  vec2 ndc = (screen / view.xy) * 2.0 - 1.0;
  v_uv = mix(uv.xy,uv.zw,a_quad + .5);
  v_tint = u_batch[i+3];
  gl_Position = vec4(ndc.x,-ndc.y,0.,1.);
}
`;
export const SCENERY_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
flat in vec4 v_tint;
uniform sampler2D u_tex;
out vec4 fragColor;
void main() {
  vec4 c = texture(u_tex, v_uv);
  if (c.a < .01) discard;
  fragColor = c * v_tint;
}
`;

/** 2. Textured Crisp Nearest-Neighbor Sprite, Prop & Scene Layer Shader */
// drawSpriteTex reuses the same 8 vectors for every material. Keep the
// sparsely changing eye landmarks out of this per-draw block.
const SPRITE_UNIFORMS = `
uniform vec4 u_sprite[8];
#define u_res u_sprite[0].xy
#define u_rot u_sprite[0].z
#define u_flash u_sprite[0].w
#define u_pos u_sprite[1].xy
#define u_size u_sprite[1].zw
#define u_uvRect u_sprite[2]
#define u_tint u_sprite[3]
#define u_weather u_sprite[4].xy
#define u_plate u_sprite[5]
#define u_spline u_sprite[6]
#define u_lids u_sprite[7]
`;
export const SPRITE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_quad; // -0.5..0.5
${SPRITE_UNIFORMS}
out vec2 v_uv;
out vec2 v_local;
out vec2 v_screen;

void main() {
  vec2 local = a_quad * u_size;
  float c = cos(u_rot);
  float s = sin(u_rot);
  vec2 rotated = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
  vec2 screen = u_pos + rotated;
  if (u_plate.x == 6. || u_plate.x == 7.) {
    float t = a_quad.x + .5;
    vec2 h1=u_spline.xy, h2=u_spline.zw;
    vec2 middle=mix(h1,h2,t);
    vec2 lo=mix(t*h1,middle,t),hi=mix(middle,mix(h2,u_size,t),t);
    vec2 tangent=hi-lo;
    float rate=max(.001,length(tangent));
    vec2 side=vec2(-tangent.y,tangent.x)/rate;
    float wave=.93+.07*sin(t*12.-u_plate.w);
    float waist=u_plate.x==6.?wave:(.32+.73*smoothstep(.0,.73,t));
    // Limit width at a cusp so adjacent strips cannot invert.
    float width=min(u_rot*waist,rate*1.414);
    screen=u_pos+mix(lo,hi,t)+a_quad.y*side*width;
  }
  vec2 ndc = (screen / u_res) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  vec2 t = a_quad + 0.5;
  v_local = t;
  v_screen=screen/u_res;
  v_uv = mix(u_uvRect.xy, u_uvRect.zw, t);
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

export const SPRITE_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec2 v_local;
in vec2 v_screen;
${SPRITE_UNIFORMS}
uniform vec4 u_eyes[4]; // inner and outer canthi on the 200px study
uniform sampler2D u_tex;
out vec4 fragColor;

// The eye follows its own sloping lash line. Bring nearby skin down
// with the upper lid, keeping the brow, cheek edge and face still.
vec3 blinkInk(vec3 ink, vec2 uv, vec4 ends, float closed) {
  vec2 axis=ends.zw-ends.xy;
  float span=length(axis);
  if (span<1.7 || closed<.003) return ink;
  axis/=span;
  vec2 down=vec2(-axis.y,axis.x);
  vec2 local=uv*200.-ends.xy;
  float f=dot(local,axis)/span;
  if(f<-.055 || f>1.055) return ink;
  float arc=sqrt(max(0.,4.*f*(1.-f)));
  float depth=span*.205*u_lids.z;
  float y=dot(local,down);
  float border=depth*arc;
  if(abs(y)>border+.43)return ink;
  float upper=mix(-border-.3,.28*border,closed);
  float lower=mix(border+.32,.28*border,closed);
  float key=1.-smoothstep(0.,.19,abs(y-upper)-.126*depth);
  float shut=1.-smoothstep(0.,.073,1.-closed);
  float mask=max(shut,max(1.-smoothstep(upper-.06,upper+.08,y),smoothstep(lower-.11,lower+.12,y)));
  vec4 swatch=texture(u_tex,uv+down*(border+.52-y)*.005);
  vec3 tone=swatch.rgb/max(.05,swatch.a);
  vec3 paint=mix(tone*vec3(.92,.84,.76),vec3(.073,.033,.053),key);
  float edge=smoothstep(-.02,.113,f)*(1.-smoothstep(.91,1.024,f));
  return mix(ink,paint,mask*edge*(1.-smoothstep(border+.012,border+.36,abs(y)))*smoothstep(.0,.45,closed));
}

// Earlier Heaven, south at the top. From the centre to the rim,
// bit 0 is the inner line. Place the cuts in the rigid medallion's UVs.
vec3 trigrams(vec2 uv,vec3 ink) {
  vec2 q=uv*720.-vec2(489.,507.);
  if(length(q)<63. || length(q)>126.)return ink;
  float octant=round(atan(q.x,-q.y)*1.27323954);
  vec2 axis=vec2(sin(octant*.78539816),-cos(octant*.78539816));
  float radius=dot(q,axis);
  float x=abs(dot(q,vec2(-axis.y,axis.x)));
  if(x>35. || radius<67. || radius>123.)return ink;
  // Fingers obscure the edge of Dui and Gen. Leave hand pigment intact.
  if(q.x*q.y>0. && ink.r>ink.g*1.19 && ink.b>ink.g*.502 && ink.r>.49)return ink;
  const int pattern[8]=int[8](7,6,2,4,0,1,5,3);
  int slot=int(mod(octant+8.,8.));
  int row=clamp(int(round((radius-78.)/16.)),0,2);
  float y=radius-(78.+float(row)*16.);
  float box=max(x-28.5,abs(y)-5.);
  if((pattern[slot] & (1<<row))==0)box=max(box,3.6-x);
  float rim=1.-smoothstep(-.35,1.06,box);
  vec3 plate=vec3(.223,.074,.061)+.047*sin(dot(q,vec2(.008,.022)));
  vec3 gold=mix(vec3(.86,.45,.088),vec3(1.,.85,.39),smoothstep(-5.,4.,y));
  gold+=vec3(.19,.18,.23)*(1.-smoothstep(.0,1.6,abs(box+1.2)));
  return mix(ink,mix(plate,gold,rim),1.-smoothstep(31.,35.,x));
}

void main() {
  vec2 uv = v_uv;
  if (u_plate.x>0.) {
    vec2 p=v_local;
    float t=u_plate.w;
    if(u_plate.x==8.) {
      // Close-up. Camera and body are rigid. Only the hair behind the
      // temple, lit tips, the shoulder and the brocade hem catch the wind.
      // Evaluate the mask in original painting space, even in a mirror.
      vec2 eye=u_spline.xy;
      vec2 hand=u_spline.zw;
      vec2 offset=uv-eye;
      float contour=1.-smoothstep(.06,.29,length(offset*vec2(1.,1.08)));
      float grip=1.-smoothstep(.077,.209,length(uv-hand));
      float cloth=smoothstep(.34,.89,uv.y);
      float breeze=smoothstep(.16,.49,-offset.x)*(1.-smoothstep(.33,.72,offset.y));
      float loose=(1.-contour)*(1.-grip);
      vec2 slip=vec2(.0046*sin(t*6.12+uv.y*7.3),-.009*sin(t*6.721+uv.x*6.77));
      {
        // Hold the face. Breath lifts the shoulders, trailing silk follows
        // the gust later at its tips. Lock the face, grip and page boundary.
        float lift=sin(t*4.12+eye.y*5.+u_lids.w*2.);
        float counter=sin(t*3.71+u_lids.w*3.4-.55);
        float shoulder=smoothstep(.09,.34,offset.y)*(1.-smoothstep(.32,.58,offset.y));
        float gust=t*3.2+offset.x*6.9-uv.y*3.1;
        float page=smoothstep(.0,.065,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
        vec2 hair=vec2(.007*sin(gust),.015*sin(gust+.83)+.004*sin(t*6.7+uv.y*10.));
        vec2 clothFold=vec2(-.004*offset.x*lift,.006*lift)*shoulder+
                       vec2(.004*cos(t*2.2+uv.y*5.),.008*sin(gust+.55))*cloth;
        uv+=loose*page*(breeze*hair+clothFold);
        uv+=loose*slip*breeze*.61;
        float hem=smoothstep(.3,.84,abs(offset.x)*1.6+.28*uv.y);
        uv+=page*(1.-grip)*vec2(.0035*counter*(uv.y-eye.y),lift*.0036);
        uv+=page*loose*hem*vec2(.003*cos(gust+uv.y*5.),.0058*sin(gust-.63));
      }
      if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.))))discard;
      vec4 c=texture(u_tex,uv);
      if(c.a<.004)discard;
      vec3 ink=c.rgb/c.a;
      float fringe=sin(uv.y*46.17+uv.x*7.)*.012+sin(uv.y*109.)*.008;
      // Feather cut cloth at the boundary of the source art. Give the
      // gesture its own silhouette but never expose a square texture edge.
      float gesture=1.-smoothstep(.145,.263,length(uv-hand));
      float sides=smoothstep(.011,mix(.108,.041,gesture),min(uv.x,1.-uv.x)+fringe*.47);
      if(u_weather.x+u_weather.y>0.) {
        float edge=min(uv.x-u_weather.x,1.-uv.x-u_weather.y);
        float wash=smoothstep(.013,.107,edge+fringe*.68);
        sides*=mix(1.,wash,smoothstep(.37,.545,uv.y));
      }
      if(u_flash==2.)ink=trigrams(uv,ink);
      if(u_lids.x>.003||u_lids.y>.003){
        for(int i=0;i<4;i++)ink=blinkInk(ink,uv,u_eyes[i],i<2?u_lids.x:u_lids.y);
      }
      float skirt=1.-smoothstep(mix(.776,.906,gesture),.988,uv.y+fringe*(1.-gesture));
      // A complete free-standing axe and round shield need the painted
      // rim all the way to the edge. Only the loose robe fades at the foot.
      if(u_flash==1.) {
        sides=1.;
        skirt=1.-smoothstep(.92,1.,uv.y)*smoothstep(.4,.72,1.-uv.x);
      }
      float glint=1.-smoothstep(.021,.116,abs(uv.x+uv.y*.274-u_plate.y));
      float bead=1.-smoothstep(.031,.238,length(uv-hand));
      float metal=glint*(1.-contour)*(.277+.716*max(ink.r,ink.b));
      float gilded=smoothstep(.13,.43,ink.r-ink.b)*smoothstep(.32,.66,ink.g);
      float gleam=metal*(.11+.45*gilded)+bead*u_plate.z*.354;
      ink+=gleam*vec3(1.,.844,.631)*(1.-ink);
      fragColor=vec4(ink*u_tint.rgb,c.a*u_tint.a*sides*skirt);
      return;
    }
    if(u_plate.x==9.) {
      // Full bleed, also during the approach. Light the horizon but keep
      // the calligraphy clear, particularly under a portrait composition.
      float face=mix(1.-p.x,p.x,u_spline.x);
      float well=mix(smoothstep(.399,.615,face),smoothstep(.43,.633,p.y),u_spline.y);
      float band=1.-smoothstep(.118,.369,abs(p.y-mix(.5,.677,u_spline.y)));
      float ink=well*mix(.204+.435*band,.31+.485*band,u_spline.y);
      vec3 spark=vec3(0.);
      if(u_plate.y>.5) {
        // The ring belongs to the sky. The hand and its lights are in a separate pass.
        vec2 xy=(uv-vec2(.514,.238))*vec2(1.6,1.);
        vec2 dir=vec2(.991,-.134);
        vec2 disk=vec2(dot(xy,dir),dot(xy,vec2(-dir.y,dir.x))*3.9);
        float r=length(disk);
        float theta=atan(disk.y,disk.x+.00001);
        float lane=1.-smoothstep(.0,.037,abs(r-.514));
        float dust=pow(max(0.,cos(3.*theta-5.*t)),23.);
        float pulse=smoothstep(.22,.63,t)*(1.-smoothstep(.69,.98,t));
        spark+=vec3(1.,.721,.23)*(lane*dust*.58+exp(-length(xy)*11.)*.47*pulse);
        float skirt=smoothstep(.45,.9,uv.y);
        float mist=sin(uv.x*31.+sin(uv.y*21.)*2.2-t*1.8);
        spark+=skirt*(.5+.5*mist)*vec3(.074,.059,.12);
        ink*=.74;
      } else if(u_plate.z>.5) {
        // The storm passes behind the two faces of Kunpeng.
        float front=smoothstep(.01,.186,t)*(1.-smoothstep(.62,.92,t));
        float flash=1.-smoothstep(.0,.109,abs(uv.x+uv.y*.19-.15-t*1.18));
        spark+=vec3(.44,.72,1.)*flash*.18*front;
        ink*=.78;
      }
      vec3 tex=texture(u_tex,clamp(uv,.004,.996)).rgb+spark;
      float rim=1.-.49*smoothstep(.29,.74,length(p-.5));
      float shine=exp(-abs(t-.39)*11.)*smoothstep(.45,.94,max(tex.r,tex.b));
      tex=tex*(1.02-ink)*rim + tex*shine*.27;
      fragColor=vec4(tex*u_tint.rgb,u_tint.a);
      return;
    }
    if (u_plate.x==3.) {
      // Sky moves independently of the foreground. A dark skirt at the
      // horizon lets the original perspective floor show through.
      float sky=1.-smoothstep(.28,.79,p.y);
      p.x+=sky*sin(t*.76+p.y*3.)*.014;
      p.y+=.012*sky*cos(3.7*p.x+t*.58);
      vec3 ink=texture(u_tex,mix(u_uvRect.xy,u_uvRect.zw,clamp(p,.001,.999))).rgb;
      float rim=1.-.64*smoothstep(.19,.65,length((p-.5)*vec2(.83,1.)));
      float floorFade=1.-smoothstep(.51,.94,p.y);
      float grey=dot(ink,vec3(.294,.587,.119));
      ink=mix(ink,vec3(grey),1.-u_plate.y);
      fragColor=vec4(ink*u_tint.rgb*rim*(1.+u_plate.z*sky),u_tint.a*floorFade);
      return;
    }
    vec4 c=texture(u_tex,uv);
    if (u_plate.x==7.) {
      fragColor=c*u_tint;
      return;
    }
    if (u_plate.x==4.) {
      float front=u_plate.y*1.21;
      c.a*=1.-smoothstep(front-.203,front,p.x);
      fragColor=c*u_tint;
      return;
    }
    if(c.a<.005) discard;
    c.rgb/=c.a;
    if(u_plate.x==5.){
      c*=u_tint;
      c.rgb=mix(c.rgb,vec3(1.,.98,.9),u_flash);
      fragColor=c;
      return;
    }
    if (u_plate.x==1.) {
      // A narrow highlight follows a bevel without whitening the holes.
      float sheen=1.-smoothstep(.03,.146,abs(p.x+.34*p.y-u_plate.y));
      c.rgb+=sheen*u_plate.z*(.2+.8*c.rgb)*vec3(1.,.853,.65);
    }
    if (u_plate.x==2.) {
      float f=p.x*.27+.93-p.y*.92;
      float strand=floor(p.x*83.);
      float grain=fract(sin(strand*3.41)*183.39);
      float edge=u_plate.y*1.52-.16-f+(grain-.5)*.077;
      c.a*=smoothstep(-.05,.12,edge);
      float sheen=max(0.,1.-abs(p.y+.27*p.x-(.66+.83*sin(t*2.7)))*10.);
      float hot=(1.-smoothstep(.0,.13,abs(edge)))*.77+
        (.48*sheen+.53*max(c.r,c.b))*u_plate.z;
      c.rgb+=hot*vec3(1.,.74,.34)*(1.-c.rgb);
    }
    fragColor=c*u_tint;
    return;
  }
  float flame=0.;
  if (u_weather.x==1. && uv.y<.33 && uv.x<.23) {
    vec2 p = floor(uv*vec2(1152.,648.));
    float lamp=p.x<128. ? 75. : p.x<205. ? 176. : 238.;
    float t=u_weather.y;
    float a=sin(t*1.27+lamp*.11)*.048 + .013*sin(t*2.69-lamp*.05);
    float swing=1.-smoothstep(lamp==75. ? 31. : 14.,lamp==75. ? 43. : 22.,abs(p.x-lamp));
    float tassel=max(0.,p.y-(lamp==75. ? 97. : 72.));
    float dx=swing*(a*p.y+tassel*.056*sin(t*2.8-tassel*.031));
    uv.x+=round(dx)/1152.;
    flame=swing*(.064*sin(t*2.09+lamp*.04)+.028*cos(t*4.19));
  } else if (u_weather.x==2. && uv.y<.25 && uv.x>.91) {
    float height=max(0.,floor(uv.y*648.)-91.);
    float wind=sin(u_weather.y*2.86-height*.086);
    uv.x+=round(height*.14*wind)/1152.;
    flame=wind*.073;
  } else if (u_weather.x==3. && uv.x>.91 && uv.y<.24) {
    vec2 p=floor(uv*vec2(1152.,648.));
    float strand=max(0.,p.y-35.);
    float drift=sin(u_weather.y*1.73+1.)+.24*cos(u_weather.y*2.3-strand*.024);
    float bell=1.-smoothstep(21.,35.,abs(p.x-1084.));
    uv.x+=round(strand*.062*bell*drift)/1152.;
    flame=bell*.102*drift;
  } else if (u_weather.x==4. && uv.y<.3 && (uv.x<.145 || uv.x>.855)) {
    vec2 p=floor(uv*vec2(1152.,648.));
    float drop=max(0.,p.y-54.);
    float swing=sin(u_weather.y*2.72+sign(p.x-576.)*1.51-drop*.027);
    uv.x+=round(drop*.083*swing)/1152.;
    flame=.12*swing;
  } else if (u_weather.x==5. && uv.y<.186 && (uv.x<.115 || uv.x>.9)) {
    vec2 p=floor(uv*vec2(1152.,648.));
    float anchor=p.x<88. ? 69. : p.x<576. ? 107. : p.x<1092. ? 1063. : 1118.;
    float angle=sin(u_weather.y*1.43+anchor*.21);
    float damp=1.-smoothstep(91.,117.,p.y);
    uv.x+=round(p.y*.039*angle*damp)/1152.;
    flame=(.186*angle)*damp;
  }
  vec4 c = texture(u_tex, uv);
  if (c.a < 0.01) discard;
  c.rgb *= 1. + flame;
  c *= u_tint;
  c.rgb = mix(c.rgb, vec3(1.0, 0.98, 0.9), u_flash);
  fragColor = c;
}
`;

/**
 * 3. Flagship 3D-Tilting Collectible Card Shader (Deities + 4-Tier Treasures + Merit Badge)
 * - True 3-layer pixel parallax driven by mask.a (backdrop / body / foreground weapon)
 * - Strict 4-Tier Treasure visual architecture:
 *     cardMode 1 (后天灵宝 青铜古玉): matte #1E2E2D/#3E6A65/#8C7355/#9ECBC3/#C4A77D, NO glow, crisp cold flash on hover
 *     cardMode 2 (先天灵宝 紫霄玄光): #27113E/#4A2370/#9C5CE8/#E5D1FF/#F3E8FF, breathing violet cloud pattern + sparse 1-2px dust
 *     cardMode 3 (先天至宝 朱漆曜金): #470E0E/#7A1B1B/#D9A02E/#FFD166/#FFF3B0, carved vermilion-gold relief + ~3.5s platinum sweep + gold embers
 *     cardMode 4 (混沌至宝 归墟鸿蒙): #09070E/#0F0D18/#F5F7FF, 1px sharp prism (#7CE8FF/#D7AEFF/#FFE394) + corner 4-point star flares
 * - Independent Merit seal badge (#FCEBA6 warm gold-white / vermilion seal corner) via u_merit
 * - Array Anchor golden rune border pulse via u_anchorGlow
 */
// The first 15 vectors follow the portrait rig. Vectors 15-24 are the
// per-card fields packed by GlEngine.drawCards in the same upload.
const CARD_INSTANCE = `
uniform vec4 u_card[25];
#define u_pose u_card
#define u_cardMode u_card[23].x
#define u_merit u_card[23].y
#define u_engraving u_card[23].z
#define u_elementSeal int(u_card[23].w)
#define u_finish int(u_card[24].x)
#define u_pos u_card[15].xy
#define u_size u_card[15].zw
#define u_tilt u_card[16].xy
#define u_flip u_card[16].z
#define u_roll u_card[16].w
#define u_lift u_card[17].x
#define u_alpha u_card[17].y
#define u_noLight u_card[17].z
#define u_dissolve u_card[17].w
#define u_uvRect u_card[18].xyzw
#define u_frameColor u_card[19].xyz
#define u_seed u_card[19].w
#define u_elemColor u_card[20].xyz
#define u_rarity u_card[20].w
#define u_hitFlash u_card[21].x
#define u_activeGlow u_card[21].y
#define u_telegraph u_card[21].z
#define u_dim u_card[21].w
#define u_hover u_card[22].x
#define u_foilLight u_card[22].y
#define u_danger u_card[22].z
#define u_anchorGlow u_card[22].w
`;

export const CARD_VS = `#version 300 es
precision highp float;
${CARD_INSTANCE}
layout(location = 0) in vec2 a_quad; // -0.5..0.5
uniform vec2 u_res;
uniform vec4 u_stageLight; // reflected RGB, source x in screen pixels. Black off stage.
flat out vec2 v_extrude;
out vec2 v_localUv;     // 0..1 across full card
out float v_facing;     // >0 front, <0 back
out float v_spinEdge;   // abs(sin(u_flip)) peaks near 90-deg edge-on spin

void main() {
  float scale = 1.0 + u_lift * 0.08;
  // Extend only the silhouette away from the light. The original 108x136
  // image occupies the same physical area; the slab needs no extra draw.
  vec2 quad = a_quad;
  v_extrude = vec2(0.0);
  if (u_stageLight.r > 0.0 && u_noLight < 0.5 && u_alpha >= 0.8) {
    float away = clamp((u_pos.x - u_stageLight.w) * 2.5 / u_res.x + u_tilt.x * 1.5, -1.0, 1.0);
    v_extrude = vec2(away * 0.038, clamp(0.024 + u_tilt.y * 0.044, 0.005, 0.052));
    v_extrude *= 1.0 - smoothstep(0.0, 0.12, u_dissolve);
    quad += v_extrude * step(vec2(0.0), v_extrude * a_quad);
  }
  vec2 p2 = quad * u_size * scale;

  float cr = cos(u_roll);
  float sr = sin(u_roll);
  p2 = vec2(p2.x * cr - p2.y * sr, p2.x * sr + p2.y * cr);

  vec3 p = vec3(p2, 0.0);

  float ay = u_tilt.x + u_flip;
  float cy = cos(ay);
  float sy = sin(ay);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);

  float ax = u_tilt.y;
  float cx = cos(ax);
  float sx = sin(ax);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);

  float persp = max(780.0, u_size.x * 4.4);
  vec2 proj = p.xy * (persp / max(persp - p.z, 60.0));
  vec2 screen = u_pos + proj;
  vec2 ndc = (screen / u_res) * 2.0 - 1.0;
  ndc.y = -ndc.y;

  v_localUv = quad + 0.5;
  v_facing = cos(ay);
  v_spinEdge = abs(sin(u_flip));
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const CARD_NOISE_GLSL = `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm2(vec2 p) {
  return vnoise2(p) * 0.65 + vnoise2(p * 2.05 + vec2(4.7, 2.3)) * 0.35;
}
`;

const CARD_CRYSTAL_GLSL = `
vec2 hash22(vec2 p) {
  return fract(vec2(sin(p.x * 591.32 + p.y * 154.077), cos(p.x * 391.32 + p.y * 49.077)));
}

// Curated Honghuang Prism (imperial gold -> warm amber -> celestial jade -> dao cyan)
vec3 mythicPrism(float p) {
  float f = fract(p) * 4.0;
  vec3 c0 = vec3(0.98, 0.80, 0.36);
  vec3 c1 = vec3(0.94, 0.56, 0.22);
  vec3 c2 = vec3(0.24, 0.86, 0.68);
  vec3 c3 = vec3(0.34, 0.78, 0.96);
  if (f < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, f));
  if (f < 2.0) return mix(c1, c2, smoothstep(0.0, 1.0, f - 1.0));
  if (f < 3.0) return mix(c2, c3, smoothstep(0.0, 1.0, f - 2.0));
  return mix(c3, c0, smoothstep(0.0, 1.0, f - 3.0));
}

// Adapted from OpenDuelyst CC0-1.0 VoronoiPrismaticFragment.glsl (Chebyshev crystal facets)
float voronoiCrystal(vec2 x) {
  vec2 p = floor(x);
  vec2 f = fract(x);
  vec2 res = vec2(8.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 b = vec2(float(i), float(j));
      vec2 r = b - f + hash22(p + b);
      float d = max(abs(r.x), abs(r.y));
      if (d < res.x) {
        res.y = res.x;
        res.x = d;
      } else if (d < res.y) {
        res.y = d;
      }
    }
  }
  return res.y - res.x;
}
`;

const CARD_EDGE_METAL_GLSL = `
vec3 edgeMetalTint(float rarity, float cardMode) {
  if (cardMode >= 0.5 && cardMode < 1.5) return vec3(0.769, 0.655, 0.490);
  if (cardMode >= 1.5 && cardMode < 2.5) return vec3(0.898, 0.820, 1.000);
  if (cardMode >= 2.5 && cardMode < 3.5) return vec3(1.000, 0.820, 0.400);
  if (cardMode >= 3.5) return vec3(0.961, 0.969, 1.000);
  if (rarity < 0.5) return vec3(0.76, 0.60, 0.44);
  if (rarity < 1.5) return vec3(0.58, 0.92, 0.82);
  if (rarity < 2.5) return vec3(0.84, 0.70, 1.00);
  if (rarity < 3.5) return vec3(0.96, 0.78, 0.38);
  return vec3(1.00, 0.80, 0.36);
}
`;

const CARD_SLAB_AND_DISSOLVE_GLSL = `
  vec2 corner = min(px, cardGrid - 1.0 - px);
  if (min(corner.x, corner.y) < 0.0) {
    vec2 lower = floor((v_localUv - v_extrude) * cardGrid);
    vec2 under = min(lower, cardGrid - 1.0 - lower);
    if (under.x + under.y < 2.0) discard;
    float seam = min(under.x, under.y);
    float shine = seam == 1.0 ? 0.31 : 0.10;
    vec3 metal = mix(bronze, u_stageLight.rgb, 0.39);
    vec3 base = vec3(0.043, 0.029, 0.049) + metal * (seam > 0.0 ? shine : 0.0);
    if (under.y < 13. || under.x < 13.) base += vec3(.155,.077,.016)*shine;
    fragColor = vec4(base * (1.0 - 0.5 * u_dim), cardAlpha);
    return;
  }
  if (!isTreasure && corner.x + corner.y < 2.0) discard;

  float scorchEdge = 0.0;
  if (u_dissolve > 0.005) {
    float n = fbm2(uv * vec2(3.2, 3.8) + vec2(u_seed * 1.73, u_seed * 0.91));
    float radial = 1.0 - clamp(length((uv - vec2(0.5, 0.44)) * vec2(1.0, 1.15)) * 0.85, 0.0, 1.0);
    float burnField = (1.0 - uv.y) * 0.58 + radial * 0.14 + n * 0.28;
    float thresh = u_dissolve * 1.12 - 0.04;
    if (burnField < thresh) discard;
    if (burnField < thresh + 0.042) {
      fragColor = vec4(vec3(1.0, 0.92, 0.56), cardAlpha);
      return;
    }
    if (burnField < thresh + 0.095) {
      vec3 emberCol = mix(vec3(0.92, 0.38, 0.12), u_frameColor, 0.30);
      fragColor = vec4(emberCol, cardAlpha);
      return;
    }
    if (burnField < thresh + 0.138) scorchEdge = 1.0;
  }
`;

const CARD_FOIL_AND_ENGRAVE_GLSL = `
  if (u_foilLight > .005 && !unlit && !isOuterInk && !isFooter && u_reducedMotion < .5) {
    float grade = isTreasure ? u_cardMode : u_rarity;
    vec2 q = uv - .5;
    vec2 lamp = vec2(L.x * .63, -L.y * .81);
    vec2 delta = q - lamp;
    float d = dot(delta, vec2(.82,.56));
    float arc = length(delta * vec2(.84,1.));
    float foil = max(mMetal, .93*mHolo);
    float mask = isFrame ? .68 : smoothstep(.09,.49,lum) * (.078 + .85*foil);
    float beam = (1. - smoothstep(.0,.14,abs(d))) * (1. - smoothstep(.12,.89,arc));
    vec3 reflectance = vec3(1.,.89,.61) * beam * .24;
    if (grade >= 2.) {
      float phaseFoil = .76*d + dot(q,vec2(.46,-.5)) + dot(lamp,vec2(.38,.74));
      vec3 tint = mythicPrism(phaseFoil);
      float body = 1.-smoothstep(.0,.37,abs(d));
      reflectance += tint * (.11 + .16*(grade-2.)) * body;
      if (grade >= 3.) {
        float grain = hash21(floor(px / 2.) + u_seed);
        float facet = 1.-smoothstep(.0,.086,abs(d + (grain-.5)*.41));
        float edge = 1.-smoothstep(.0,.021,abs(d+.091));
        reflectance += mix(tint,vec3(.81,.96,1.),.58) * (facet*grain*.21 + edge*.22);
      }
      if (grade >= 4.) {
        float ring = 1.-smoothstep(.0,.058,abs(arc-.315));
        float facets = .5+.5*cos(arc*114.+dot(lamp,vec2(4.,-2.)));
        vec3 blue = mix(vec3(.26,.68,1.),vec3(.8,.61,1.),facets);
        reflectance += blue * (ring*(.18+.38*facets)+.15*beam);
        vec2 cell = floor(px / 9.);
        float star = hash21(cell + u_seed);
        vec2 ray = abs(mod(px,9.) - vec2(4.));
        float glint = (1.-smoothstep(.0,.096,abs(d+star*.35-.21))) * step(.68,star);
        if (min(ray.x,ray.y) < .5) reflectance += vec3(.92,.97,1.) * glint * (1.-smoothstep(.0,3.4,length(ray)));
      }
    }
    col += reflectance * mask * u_foilLight * max(vec3(.0),1.-.78*col);
  }
`;

const CARD_FINISH_OVERLAYS_GLSL = `
  if (!unlit && u_reducedMotion < 0.5 && u_engraving > 0.0 && u_engraving < 1.0 && !isOuterInk) {
    float x = uv.x - 0.5;
    float arc = 1.17 - 1.40 * u_engraving + x * (0.22 * x + 0.055);
    float d = (uv.y - arc) * cardGrid.y;
    float metal = max(mMetal, isFrame ? 0.66 : 0.0);
    float jewel = max(mHolo, mEmissive * 0.66);
    float polish = max(metal, jewel);
    float response = 0.09 + 0.69 * polish + 0.22 * smoothstep(0.11, 0.58, lum);
    float line = 1.0 - smoothstep(0.15, 1.75, abs(d));
    float glint = 1.0 - smoothstep(0.0, 6.5, abs(d - 1.2));
    float tail = 1.0 - smoothstep(0.0, 11.0, abs(d - 6.0));
    float rim = 1.0 - smoothstep(0.0, 1.1, abs(d - 4.5));
    vec3 goldE = vec3(1.0, 0.63, 0.16);
    vec3 jade = vec3(0.23, 0.94, 0.83);
    vec3 foil = mix(goldE, jade, clamp(jewel - 0.35 * metal, 0.0, 1.0));
    vec3 reflection = foil * (0.69 * line + 0.34 * glint) + jade * (0.18 * rim + 0.12 * tail);
    reflection += vec3(1.0, 0.93, 0.67) * line * polish * 0.37;
    col += reflection * response * max(vec3(0.0), vec3(1.0) - col * 0.67);
    vec2 cell = floor(px / 10.0);
    float seed = hash21(cell + u_seed);
    vec2 star = cell * 10.0 + floor(vec2(seed, hash21(cell.yx + 2.3)) * 6.0) + 2.0;
    vec2 dist = abs(px - star);
    float pulse = 1.0 - smoothstep(0.0, 7.0, abs(star.y - arc * cardGrid.y - 3.0));
    if (seed > 0.51 && pulse > 0.0 && min(dist.x, dist.y) < 0.5) {
      float ray = 1.0 - smoothstep(0.0, 3.1, max(dist.x, dist.y));
      col += vec3(1.0, 0.94, 0.68) * ray * pulse * (0.52 + 0.41 * response);
    }
  }
  col = min(col, vec3(1.0));
  if (scorchEdge > 0.5) col *= 0.46;

  if (u_anchorGlow > 0.05 && isFrame) {
    float flowA = 0.5 + 0.5 * sin((px.x - px.y) * 0.24 - u_time * 4.5);
    col = mix(col, vec3(1.0, 0.86, 0.42), u_anchorGlow * (0.28 + 0.35 * flowA));
  }
  if (u_telegraph > 0.05 && isFrame) {
    float tp = 0.5 + 0.5 * sin(t * 10.0);
    col = mix(col, vec3(1.0, 0.22, 0.18), u_telegraph * (0.35 + 0.42 * tp));
  }
  if (!unlit && u_activeGlow > 0.05 && isFrame) {
    float ap = 0.5 + 0.5 * sin(t * 6.0);
    float glowAmt = (u_rarity >= 2.5 && u_rarity < 3.5) ? 0.16 : 0.24;
    col += vec3(1.0, 0.86, 0.40) * u_activeGlow * (glowAmt + glowAmt * 0.7 * ap);
  }
  if (u_danger > 0.05) {
    float dp = 0.5 + 0.5 * sin(u_time * 9.5);
    float scan = step(0.54, fract((px.x - px.y) * 0.085 - u_time * 1.4));
    vec3 hazardCol = mix(vec3(0.98, 0.15, 0.18), vec3(1.0, 0.80, 0.26), scan * 0.62);
    bool outerHazard = (corner.x < 2.0 || corner.y < 2.0);
    bool cornerBracket = (corner.x < 10.0 && corner.y < 10.0 && (corner.x < 3.0 || corner.y < 3.0));
    if (outerHazard || cornerBracket) col = mix(col, hazardCol, clamp(u_danger * (0.68 + 0.32 * dp), 0.0, 1.0));
    else if (isInnerTrim) col = mix(col, hazardCol, clamp(u_danger * (0.55 + 0.35 * dp), 0.0, 0.92));
    else if (isFrame) col = mix(col, vec3(0.95, 0.18, 0.16), u_danger * (0.18 + 0.18 * dp));
  }
  if (u_hitFlash > 0.01) {
    col = mix(col, vec3(1.0, 0.98, 0.94), u_hitFlash * (u_reducedMotion > 0.5 ? 0.45 : 0.9));
  }
  if (u_dim > 0.01) col *= (1.0 - vec3(.72,.691,.608) * u_dim);

  fragColor = vec4(min(col, vec3(1.0)), cardAlpha);
`;

// Split the former 38.5 KB CARD_FS into four lean programs compiled in parallel:
// deity front, treasure front, card back, and figure-only showpiece.
export const CARD_FIGURE_FS = `#version 300 es
precision highp float;
${CARD_INSTANCE}
flat in vec2 v_extrude;
in vec2 v_localUv;
in float v_facing;
in float v_spinEdge;

uniform sampler2D u_atlasTex;
uniform sampler2D u_maskTex;
uniform float u_time;
uniform float u_reducedMotion;

out vec4 fragColor;

${APOTHEOSIS_FILM_GLSL}
${PORTRAIT_GLSL}

void main() {
  float cardAlpha = clamp(u_alpha, 0.0, 1.0);
  if (cardAlpha <= 0.005) discard;
  bool unlit = (u_noLight > 0.5);
  vec2 cardGrid = vec2(108.0, 136.0);
  vec2 footprint = fwidth(v_localUv * cardGrid);
  bool alive = !unlit && u_pose[0].z > 0.;

  ivec2 atlas = textureSize(u_maskTex,0);
  ivec2 origin = ivec2(round(u_uvRect.xy*vec2(atlas)));
  ivec2 size = ivec2(round((u_uvRect.zw-u_uvRect.xy)*vec2(atlas)));
  vec2 art=v_localUv*vec2(size);
  vec2 span=footprint*vec2(size)/cardGrid;
  if(alive)art=posePoint(art);
  ivec2 cell = ivec2(floor(art));
  if (any(lessThan(cell,ivec2(0))) || any(greaterThanEqual(cell,size))) discard;
  ivec2 sampleAt = origin + cell;
  vec4 material = texelFetch(u_maskTex,sampleAt,0);
  vec2 src=inkSample(art,span);
  vec2 off=src-vec2(.5);
  ivec2 start=ivec2(floor(off));
  vec2 f=fract(off);
  float coverage=0.;
  vec3 ink=vec3(0.);
  vec3 pigment=vec3(0.);
  for(int j=0;j<4;j++){
    ivec2 d=ivec2(j&1,j>>1);
    ivec2 at=origin+clamp(start+d,ivec2(0),size-1);
    vec4 m=portraitMaterial(texelFetch(u_maskTex,at,0),vec2(at-origin));
    vec2 k=mix(1.-f,f,vec2(d));
    float weight=step(.35,m.a)*k.x*k.y;
    ink+=texelFetch(u_atlasTex,at,0).rgb*weight;
    pigment+=m.rgb*weight;
    coverage+=weight;
  }
  if(coverage<.014)discard;
  ink/=coverage;
  material.rgb=pigment/coverage;
  vec2 point=art/vec2(size);
  if(alive)ink=liveInk(ink,src,material);
  if (!unlit) {
    vec2 tilt = clamp(u_tilt/.36,vec2(-1.),vec2(1.));
    float clock = u_reducedMotion>.5 ? 0. : u_time;
    if (u_finish!=0) {
      ink = apotheosisFilm(ink,floor(point*vec2(96.,112.)),point,tilt,clock,
                          false,material.r,material.g,0,false,false);
    }
    float rim = min(texelFetch(u_maskTex,origin+max(cell-ivec2(0,1),ivec2(0)),0).a,
                    texelFetch(u_maskTex,origin+clamp(cell+ivec2(cell.x<size.x/2 ? -1 : 1,0),ivec2(0),size-1),0).a);
    float glint = .5+.5*cos(6.28318*dot(point,vec2(.7,-.63))+clock*1.9);
    if (rim<.35) ink += (1.-ink)*vec3(1.,.67,.22)*(.11+.107*glint)*coverage;
    ink += (1.-ink)*material.b*(.11+.12*glint);
    ink += (1.-ink)*material.r*vec3(.28,.19,.08)*pow(glint,7.);
    if (u_hitFlash > .01 && u_reducedMotion < .5) {
      float impulse = clamp(u_hitFlash,0.,1.) * (.53 + material.r*.25 + material.b*.12);
      ink = mix(ink,vec3(1.,.968,.837),impulse);
    }
  }
  float hem = 1.-smoothstep(.865,1.,point.y);
  float ends = smoothstep(0.,.048,min(point.x,1.-point.x));
  fragColor = vec4(ink,cardAlpha*hem*ends*coverage);
}
`;

export const CARD_BACK_FS = `#version 300 es
precision highp float;
${CARD_INSTANCE}
flat in vec2 v_extrude;
in vec2 v_localUv;
in float v_facing;
in float v_spinEdge;

uniform sampler2D u_backTex;
uniform sampler2D u_backMaskTex;
uniform float u_time;
uniform float u_reducedMotion;
uniform vec4 u_stageLight;

out vec4 fragColor;

const vec3 bronze = vec3(.57, .285, .092);
${APOTHEOSIS_FILM_GLSL}
${CARD_NOISE_GLSL}
${CARD_EDGE_METAL_GLSL}

void main() {
  float cardAlpha = clamp(u_alpha, 0.0, 1.0);
  if (cardAlpha <= 0.005) discard;
  bool unlit = (u_noLight > 0.5);
  bool isTreasure = (u_cardMode >= 0.5);
  bool isPostnatal = (u_cardMode >= 0.5 && u_cardMode < 1.5);
  bool isInnate = (u_cardMode >= 1.5 && u_cardMode < 2.5);
  bool isSupreme = (u_cardMode >= 2.5 && u_cardMode < 3.5);
  bool isChaos = (u_cardMode >= 3.5);

  vec2 cardGrid = isTreasure ? vec2(96.0, 112.0) : vec2(108.0, 136.0);
  vec2 px = floor(v_localUv * cardGrid);
  vec2 uv = (px + 0.5) / cardGrid;
${CARD_SLAB_AND_DISSOLVE_GLSL}

  vec2 L = unlit ? vec2(0.0) : clamp(u_tilt / 0.36, vec2(-1.4), vec2(1.4));
  float t = unlit ? 0.0 : u_time * (u_reducedMotion > 0.5 ? 0.35 : 1.0);
  bool isOuterInk = (corner.x < 1.0 || corner.y < 1.0);
  float edgeHi = 0.0;
  if (!unlit && !isPostnatal) {
    float spin = v_spinEdge;
    float tL = clamp(-L.x, 0.0, 1.25);
    float tR = clamp( L.x, 0.0, 1.25);
    float tT = clamp(-L.y, 0.0, 1.25);
    float tB = clamp( L.y, 0.0, 1.25);
    if (px.x < 2.5) edgeHi = max(edgeHi, tR * 0.65 + spin * 0.90);
    if (px.x >= cardGrid.x - 2.5) edgeHi = max(edgeHi, tL * 0.65 + spin * 0.90);
    if (px.y < 2.5) edgeHi = max(edgeHi, tB * 0.58 + spin * 0.35);
    if (px.y >= cardGrid.y - 2.5) edgeHi = max(edgeHi, tT * 0.58 + spin * 0.35);
  }
  vec3 slabMetal = edgeMetalTint(u_rarity, u_cardMode);

  vec2 buv = vec2(1.0 - uv.x, uv.y);
  vec4 bc = texture(u_backTex, buv);
  vec4 bm = texture(u_backMaskTex, buv);
  float lumB = dot(bc.rgb, vec3(0.299, 0.587, 0.114));

  vec3 backPrimary = vec3(0.76, 0.56, 0.36);
  vec3 backAccent  = vec3(0.92, 0.78, 0.56);
  vec3 backBgTint  = vec3(0.08, 0.09, 0.12);
  if (isPostnatal) {
    backPrimary = vec3(0.549, 0.451, 0.333);
    backAccent  = vec3(0.620, 0.796, 0.765);
    backBgTint  = vec3(0.118, 0.180, 0.176);
  } else if (isInnate || (!isTreasure && u_rarity >= 1.5 && u_rarity < 2.5)) {
    backPrimary = vec3(0.612, 0.361, 0.910);
    backAccent  = vec3(0.953, 0.910, 1.000);
    backBgTint  = vec3(0.153, 0.067, 0.243);
  } else if (isSupreme || (!isTreasure && u_rarity >= 2.5 && u_rarity < 3.5)) {
    backPrimary = vec3(0.851, 0.627, 0.180);
    backAccent  = vec3(1.000, 0.953, 0.690);
    backBgTint  = vec3(0.278, 0.055, 0.055);
  } else if (isChaos || (!isTreasure && u_rarity >= 3.5)) {
    backPrimary = vec3(0.961, 0.969, 1.000);
    backAccent  = vec3(0.486, 0.910, 1.000);
    backBgTint  = vec3(0.035, 0.027, 0.055);
  } else if (!isTreasure && u_rarity >= 0.5 && u_rarity < 1.5) {
    backPrimary = vec3(0.32, 0.86, 0.72);
    backAccent  = vec3(0.72, 0.98, 0.92);
    backBgTint  = vec3(0.04, 0.12, 0.14);
  }

  vec3 col = bc.rgb;
  if (isOuterInk) {
    col = mix(vec3(0.05, 0.06, 0.10), slabMetal, clamp(edgeHi * 0.82, 0.0, 0.92));
  } else {
    float isBg = (1.0 - smoothstep(0.15, 0.4, bm.r)) * (1.0 - smoothstep(0.15, 0.4, bm.g)) * (1.0 - smoothstep(0.15, 0.4, bm.b));
    col = mix(col, mix(col, backBgTint * (0.75 + lumB * 1.4), 0.58), isBg);
    if (bm.r > 0.32) {
      vec3 tintedMetal = backPrimary * (0.36 + lumB * 1.24);
      col = mix(col, tintedMetal, 0.84);
      if (corner.x < 22.0 && corner.y < 22.0) col = mix(col, backAccent * (0.45 + lumB * 0.95), 0.38);
    }
    vec2 bd = (buv - 0.5) * vec2(1.0, 1.18);
    float br = length(bd);
    float bang = atan(bd.y, bd.x) + (unlit ? 0.0 : t * (0.28 + u_rarity * 0.12));
    if (abs(br - 0.325) < 0.022 && !isPostnatal) {
      float seg = step(0.24, cos(bang * 8.0));
      float runeGlow = seg * (0.16 + u_rarity * 0.12) * (unlit ? 0.55 : (0.78 + 0.22 * sin(t * 3.2 + bang * 2.0)));
      col += mix(backPrimary, backAccent, 0.5) * runeGlow;
    }
    if (!unlit && !isPostnatal) {
      float sheen = 1.0 - smoothstep(0.0, 0.12, abs(dot(buv - 0.5, vec2(0.65, 0.76)) - L.x * 0.42 + L.y * 0.35));
      sheen = floor(sheen * 3.0 + 0.5) / 3.0;
      col += mix(backAccent, vec3(1.0, 0.95, 0.80), 0.5) * sheen * (0.09 + 0.40 * bm.r);
    }
  }
  if (u_finish!=0 && !isTreasure) {
    col = apotheosisFilm(col,px,uv,L,t,unlit,bm.r,bm.g,0,min(corner.x,corner.y)<6.,true);
  }
  if (scorchEdge > 0.5) col *= 0.45;
  if (u_hitFlash > 0.01) col = mix(col, vec3(1.0, 0.96, 0.86), u_hitFlash * (u_reducedMotion > 0.5 ? 0.45 : 0.85));
  if (u_dim > 0.01) col *= (1.0 - vec3(.72,.691,.608) * u_dim);
  fragColor = vec4(min(col, vec3(1.0)), cardAlpha);
}
`;

export const CARD_TREASURE_FS = `#version 300 es
precision highp float;
${CARD_INSTANCE}
flat in vec2 v_extrude;
in vec2 v_localUv;
in float v_facing;
in float v_spinEdge;

uniform sampler2D u_atlasTex;
uniform sampler2D u_maskTex;
uniform float u_time;
uniform float u_reducedMotion;
uniform vec4 u_stageLight;

out vec4 fragColor;

const vec3 bronze = vec3(.57, .285, .092);
${CARD_NOISE_GLSL}
${CARD_CRYSTAL_GLSL}
${CARD_EDGE_METAL_GLSL}

vec3 chaosEdgePrism(float p) {
  float f = fract(p) * 3.0;
  vec3 c0 = vec3(0.486, 0.910, 1.000);
  vec3 c1 = vec3(0.843, 0.682, 1.000);
  vec3 c2 = vec3(1.000, 0.890, 0.580);
  if (f < 1.0) return mix(c0, c1, f);
  if (f < 2.0) return mix(c1, c2, f - 1.0);
  return mix(c2, c0, f - 2.0);
}

void main() {
  float cardAlpha = clamp(u_alpha, 0.0, 1.0);
  if (cardAlpha <= 0.005) discard;
  bool unlit = (u_noLight > 0.5);
  const bool isTreasure = true;
  bool isPostnatal = (u_cardMode < 1.5);
  bool isInnate = (u_cardMode >= 1.5 && u_cardMode < 2.5);
  bool isSupreme = (u_cardMode >= 2.5 && u_cardMode < 3.5);
  bool isChaos = (u_cardMode >= 3.5);

  vec2 cardGrid = vec2(96.0, 112.0);
  vec2 px = floor(v_localUv * cardGrid);
  vec2 uv = (px + 0.5) / cardGrid;
${CARD_SLAB_AND_DISSOLVE_GLSL}

  vec2 L = unlit ? vec2(0.0) : clamp(u_tilt / 0.36, vec2(-1.4), vec2(1.4));
  float t = unlit ? 0.0 : u_time * (u_reducedMotion > 0.5 ? 0.35 : 1.0);
  bool isOuterInk = (corner.x < 1.0 || corner.y < 1.0);
  float edgeHi = 0.0;
  if (!unlit && !isPostnatal) {
    float spin = v_spinEdge;
    float tL = clamp(-L.x, 0.0, 1.25);
    float tR = clamp( L.x, 0.0, 1.25);
    float tT = clamp(-L.y, 0.0, 1.25);
    float tB = clamp( L.y, 0.0, 1.25);
    if (px.x < 2.5) edgeHi = max(edgeHi, tR * 0.65 + spin * 0.90);
    if (px.x >= cardGrid.x - 2.5) edgeHi = max(edgeHi, tL * 0.65 + spin * 0.90);
    if (px.y < 2.5) edgeHi = max(edgeHi, tB * 0.58 + spin * 0.35);
    if (px.y >= cardGrid.y - 2.5) edgeHi = max(edgeHi, tT * 0.58 + spin * 0.35);
  }
  vec3 slabMetal = edgeMetalTint(u_rarity, u_cardMode);

  bool isFrame = (px.x < 7.0 || px.x >= cardGrid.x - 7.0 || px.y < 7.0 || px.y >= cardGrid.y - 7.0);
  const bool isFooter = false;
  const bool isInnerTrim = false;
  bool isMeritCorner = (u_merit > 0.5 && px.x >= 72.0 && px.y <= 22.0);
  vec2 sampleUv = uv;
  if (!isFrame && !isMeritCorner && !unlit) {
    vec2 rawAtlasUv = mix(u_uvRect.xy, u_uvRect.zw, clamp(uv, 0.002, 0.998));
    vec4 rawMask = texture(u_maskTex, rawAtlasUv);
    float relDepth = (rawMask.a - 0.52);
    vec2 parOff = vec2(-L.x, L.y) * relDepth * (0.028 + 0.014 * u_hover);
    vec2 minInner = vec2(8.0 / 96.0, 8.0 / 112.0);
    vec2 maxInner = vec2(88.0 / 96.0, 104.0 / 112.0);
    vec2 shifted = clamp(uv + parOff, minInner, maxInner);
    vec2 candUv = (floor(shifted * cardGrid) + 0.5) / cardGrid;
    vec4 candMask = texture(u_maskTex, mix(u_uvRect.xy, u_uvRect.zw, clamp(candUv, 0.002, 0.998)));
    if (abs(candMask.a - rawMask.a) < 0.36) {
      sampleUv = candUv;
    }
  }
  vec2 atlasUv = mix(u_uvRect.xy, u_uvRect.zw, clamp(sampleUv, 0.002, 0.998));
  vec4 colSample = texture(u_atlasTex, atlasUv);
  vec4 maskSample = texture(u_maskTex, atlasUv);
  if (colSample.a < 0.04) discard;

  vec3 baseCol = colSample.rgb;
  float mMetal = maskSample.r;
  float mHolo = maskSample.g;
  float mEmissive = isPostnatal ? 0.0 : maskSample.b;

  if (isOuterInk && !unlit && !isPostnatal && edgeHi > 0.01) {
    baseCol = mix(baseCol, slabMetal, clamp(edgeHi * 0.45, 0.0, 0.55));
  }

  float lum = dot(baseCol, vec3(0.299, 0.587, 0.114));
  vec3 col = baseCol;

  if (!unlit) {
    if (isPostnatal) {
      float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.16, -0.10, 0.10);
      col *= tiltShade;
      if (u_hover > 0.05) {
        float coldPos = mod(t * 1.45, 2.2) * 1.15 - 0.85;
        float coldBand = 1.0 - smoothstep(0.0, 0.065, abs(dot(uv - 0.5, vec2(0.75, 0.66)) - coldPos));
        coldBand = floor(coldBand * 2.0 + 0.5) / 2.0;
        col += vec3(0.620, 0.796, 0.765) * coldBand * u_hover * (0.20 + 0.24 * mMetal);
      }
    } else if (isInnate) {
      float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.20, -0.12, 0.13);
      col *= mix(tiltShade, 1.0, mEmissive);
      float breath = 0.5 + 0.5 * sin(t * 2.0 + u_seed);
      if (mHolo > 0.22 && mMetal < 0.35) {
        float jadeWrap = clamp(0.55 + dot(uv - 0.5, vec2(-L.x * 0.85, -L.y * 0.85)), 0.0, 1.0);
        col += vec3(0.86, 0.78, 0.98) * jadeWrap * mHolo * (0.09 + 0.06 * breath);
      }
      if (mMetal > 0.18 || mHolo > 0.25) {
        float glareD = dot(uv - 0.5, vec2(0.68, 0.73)) + L.x * 0.42 + L.y * 0.30;
        float gb = floor((1.0 - smoothstep(0.0, 0.09, abs(glareD))) * 3.0 + 0.5) / 3.0;
        float brushGrain = 0.5 + 0.5 * sin(dot(px, vec2(0.85, -0.52)) * 1.45 + L.x * 7.5 + u_seed * 6.0);
        col += vec3(0.898, 0.820, 1.000) * gb * (0.14 + 0.18 * mMetal + 0.16 * mHolo);
        col += vec3(0.92, 0.86, 1.00) * brushGrain * mMetal * (0.045 + 0.045 * u_hover);
      }
      float dustCell = hash21(floor(px * 0.5) + vec2(0.0, floor(t * 1.5)));
      if (dustCell > 0.992 && (isFrame || mHolo > 0.35)) {
        col = mix(col, vec3(0.953, 0.910, 1.000), 0.55 * breath);
      }
      if (mEmissive > 0.10) col += baseCol * mEmissive * (0.18 + 0.10 * breath);
    } else if (isSupreme) {
      float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.22, -0.13, 0.14);
      col *= mix(tiltShade, 1.0, mEmissive);
      if (mHolo > 0.22 && mMetal < 0.35) {
        float jadeWrap = clamp(0.55 + dot(uv - 0.5, vec2(-L.x * 0.85, -L.y * 0.85)), 0.0, 1.0);
        col += vec3(0.98, 0.92, 0.76) * jadeWrap * mHolo * 0.11;
      }
      if (mMetal > 0.24) {
        float brushGrain = floor((0.5 + 0.5 * sin(dot(px, vec2(0.82, -0.57)) * 1.55 + L.x * 8.5 + u_seed * 5.0)) * 3.0) / 3.0;
        col += vec3(1.000, 0.880, 0.520) * brushGrain * mMetal * (0.055 + 0.055 * u_hover);
      }
      float cyc = fract(t / 3.5 + u_seed * 0.31);
      float sweepX = -0.85 + cyc * 2.6;
      float sweepBand = 1.0 - smoothstep(0.0, 0.075, abs(dot(uv - 0.5, vec2(0.72, 0.69)) - sweepX + L.x * 0.25));
      sweepBand = floor(sweepBand * 3.0 + 0.5) / 3.0;
      float swW = (isFrame ? 0.34 : (0.06 + 0.36 * mMetal));
      col += vec3(1.000, 0.965, 0.820) * sweepBand * swW;
      float emb = hash21(px + vec2(floor(u_seed * 13.0), floor(t * 2.5)));
      if (emb > 0.992 && (isFrame || mMetal > 0.65)) {
        col += vec3(1.000, 0.820, 0.400) * 0.72;
      }
      if (mEmissive > 0.12) col += baseCol * mEmissive * 0.26;
    } else if (isChaos) {
      float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.18, -0.11, 0.12);
      col *= mix(tiltShade, 1.0, mEmissive);
      if (mHolo > 0.24 && mMetal < 0.35) {
        float jadeWrap = clamp(0.55 + dot(uv - 0.5, vec2(-L.x * 0.8, -L.y * 0.8)), 0.0, 1.0);
        col += vec3(0.78, 0.92, 1.00) * jadeWrap * mHolo * 0.10;
      }
      float holoMask = smoothstep(0.45, 0.78, mHolo);
      if (holoMask > 0.01) {
        vec3 pCol = chaosEdgePrism(dot(uv - 0.5, vec2(0.7, 0.5)) + L.x * 0.55 + t * 0.14 + u_seed);
        float vc = voronoiCrystal(uv * 3.8 + L * 0.45 + vec2(t * 0.04, -t * 0.03));
        float spark = pow(1.0 - smoothstep(0.0, 0.14, vc), 3.4) * 0.55;
        col += pCol * (0.14 + spark) * holoMask;
      }
      if (mMetal > 0.22) {
        float glD = dot(uv - 0.5, vec2(0.65, 0.76)) + L.x * 0.45;
        float gb = floor((1.0 - smoothstep(0.0, 0.06, abs(glD))) * 3.0 + 0.5) / 3.0;
        float brushGrain = 0.5 + 0.5 * sin(dot(px, vec2(0.88, -0.48)) * 1.6 + L.x * 9.0 + u_seed * 4.0);
        col += vec3(0.961, 0.969, 1.000) * (gb * 0.35 + brushGrain * (0.05 + 0.04 * u_hover)) * mMetal;
      }
      if (corner.x < 11.0 && corner.y < 11.0) {
        vec2 sc = abs(corner - vec2(4.0, 4.0));
        float starArm = min(max(sc.x, sc.y * 2.8), max(sc.y, sc.x * 2.8));
        if (starArm <= 4.5) {
          float cornerId = (px.x > cardGrid.x * 0.5 ? 1.7 : 0.0) + (px.y > cardGrid.y * 0.5 ? 3.1 : 0.0);
          float s0 = 0.5 + 0.5 * sin(t * 2.5 + u_seed * 3.0 + cornerId);
          float pulseStar = 0.42 + 0.58 * (s0 * s0);
          float starCore = clamp(1.0 - starArm / 4.5, 0.0, 1.0);
          vec3 starCol = mix(chaosEdgePrism(t * 0.22 + cornerId * 0.19 + u_seed), vec3(0.97, 0.98, 1.00), smoothstep(0.25, 0.85, starCore));
          col += starCol * starCore * pulseStar * 0.62;
        }
      }
      float hs = hash21(px + floor(u_seed * 19.0));
      if (hs > 0.986 && (isFrame || mHolo > 0.45 || mEmissive > 0.45)) {
        float tw = pow(max(0.0, sin(t * 3.4 + hs * 50.0)), 8.0);
        col += vec3(0.961, 0.969, 1.000) * tw * 0.92;
      }
      if (mEmissive > 0.12) col += baseCol * mEmissive * 0.30;
    }
  }
${CARD_FOIL_AND_ENGRAVE_GLSL}
${CARD_FINISH_OVERLAYS_GLSL}
}
`;

export const CARD_DEITY_FS = `#version 300 es
precision highp float;
${CARD_INSTANCE}
flat in vec2 v_extrude;
in vec2 v_localUv;
in float v_facing;
in float v_spinEdge;

uniform sampler2D u_atlasTex;
uniform sampler2D u_maskTex;
uniform float u_time;
uniform float u_reducedMotion;
uniform vec4 u_stageLight;

out vec4 fragColor;

${CARD_MOUNT_GLSL}
${PORTRAIT_GLSL}
${CARD_NOISE_GLSL}
${CARD_CRYSTAL_GLSL}

void main() {
  float cardAlpha = clamp(u_alpha, 0.0, 1.0);
  if (cardAlpha <= 0.005) discard;
  bool unlit = (u_noLight > 0.5);
  bool isTreasure = (u_cardMode >= 0.5);
  vec2 cardGrid = isTreasure ? vec2(96.0, 112.0) : vec2(108.0, 136.0);
  vec2 px = floor(v_localUv * cardGrid);
  vec2 uv = (px + 0.5) / cardGrid;
  vec2 footprint = fwidth(v_localUv * cardGrid);
  // Keep fwidth() in uniform control flow before per-pixel frame/interior branching
  // so ANGLE/FXC cannot sink it into the portrait else-branch (2x2 helper-lane edge).
  if (u_size.x < 0.0) { fragColor = vec4(footprint, 0.0, 1.0); return; }
  bool alive = !unlit && u_pose[0].z > 0.;
${CARD_SLAB_AND_DISSOLVE_GLSL}

  vec2 L = unlit ? vec2(0.0) : clamp(u_tilt / 0.36, vec2(-1.4), vec2(1.4));
  float t = unlit ? 0.0 : u_time * (u_reducedMotion > 0.5 ? 0.35 : 1.0);
  float phase = u_seed + t * 0.22 + L.x * 1.45 - L.y * 0.95;

  bool isOuterInk = (corner.x < 1.0 || corner.y < 1.0);
  float edgeHi = 0.0;
  float edgeLo = 0.0;
  if (!unlit) {
    float spin = v_spinEdge;
    float tL = clamp(-L.x, 0.0, 1.25);
    float tR = clamp( L.x, 0.0, 1.25);
    float tT = clamp(-L.y, 0.0, 1.25);
    float tB = clamp( L.y, 0.0, 1.25);
    if (px.x < 2.5) { edgeHi = max(edgeHi, tR * 0.65 + spin * 0.90); edgeLo = max(edgeLo, tL * 0.26); }
    if (px.x >= cardGrid.x - 2.5) { edgeHi = max(edgeHi, tL * 0.65 + spin * 0.90); edgeLo = max(edgeLo, tR * 0.26); }
    if (px.y < 2.5) { edgeHi = max(edgeHi, tB * 0.58 + spin * 0.35); edgeLo = max(edgeLo, tT * 0.22); }
    if (px.y >= cardGrid.y - 2.5) { edgeHi = max(edgeHi, tT * 0.58 + spin * 0.35); edgeLo = max(edgeLo, tB * 0.22); }
  }

  float borderPx = 6.0;
  bool isFrame = (px.x < borderPx || px.x >= cardGrid.x - borderPx || px.y < borderPx || px.y >= cardGrid.y - borderPx);
  bool isFooter = (!isFrame && px.y >= 118.0);
  bool isInnerTrim = (!isFrame && (px.x == borderPx || px.x == cardGrid.x - borderPx - 1.0 || px.y == borderPx || px.y == 117.0));
  vec2 clampCorner = corner;
  if (u_stageLight.r > 0. && px.y >= 68.) {
    float base = clamp(floor(136. - 3240./max(1.,u_size.y)), 99., 110.);
    clampCorner.y = base - px.y;
  }
  int mount = cornerEnamel(clampCorner);

  vec3 baseCol = vec3(0.07, 0.08, 0.12);
  float mMetal = 0.0;
  float mHolo = 0.0;
  float mEmissive = 0.0;

  if (mount != 0 || isFrame) {
    isFrame = true;
    baseCol = mount != 0 ? inlayColor(mount,px,phase,unlit) : deityRail(px,corner,phase,unlit);
    mMetal = (mount == 1 || mount == 2 || isOuterInk) ? 0.0 : .28;
    if (!unlit && isOuterInk && edgeHi > 0.01) {
      baseCol = mix(baseCol, bronze, min(.7,edgeHi*.58));
    }
    if (!unlit && isOuterInk && u_activeGlow > 0.05) {
      baseCol = mix(baseCol, gold, u_activeGlow*.7);
    }
  } else if (isInnerTrim) {
    baseCol = deepInk;
  } else if (isFooter) {
    baseCol = deityPredella(px);
    mMetal = .08;
  } else {
    const vec2 imageGrid = vec2(96.0, 112.0);
    vec2 atlasSize = vec2(textureSize(u_atlasTex, 0));
    vec2 size = round((u_uvRect.zw-u_uvRect.xy)*atlasSize);
    vec2 density = size/imageGrid;
    vec2 position = (v_localUv*cardGrid-borderPx)*density;
    if(alive) position=posePoint(position);
    vec2 p = floor(position);
    vec2 atlasUv = mix(u_uvRect.xy, u_uvRect.zw, (p + 0.5) / size);
    vec2 delta = floor(vec2(-L.x, L.y) * size * (0.022 + 0.010 * u_hover) + 0.5);
    if (!unlit && any(notEqual(delta, vec2(0.0)))) {
      vec2 nearPixel = clamp(p + delta, vec2(0.0), size - 1.0);
      vec2 nearUv = mix(u_uvRect.xy, u_uvRect.zw, (nearPixel + 0.5) / size);
      float front = texture(u_maskTex, nearUv).a;
      float body = texture(u_maskTex, atlasUv).a;
      if (front >= 0.80 || body >= 0.80) {
        atlasUv = nearUv;
      } else if (body < 0.35) {
        vec2 farPixel = clamp(p - delta, vec2(0.0), size - 1.0);
        vec2 farUv = mix(u_uvRect.xy, u_uvRect.zw, (farPixel + 0.5) / size);
        if (texture(u_maskTex, farUv).a < 0.35) atlasUv = farUv;
      }
    }
    vec4 maskSample = texture(u_maskTex, atlasUv);
    vec2 span = footprint*density;
    float detail = max(span.x, span.y);
    if (alive && detail <= 1.78) {
      vec2 sub=inkSample(position,span)-p-.5;
      baseCol=textureLod(u_atlasTex,atlasUv+sub/atlasSize,0.).rgb;
    } else if (detail < 1.02) {
      baseCol = texelFetch(u_atlasTex, ivec2(atlasUv*atlasSize), 0).rgb;
    } else {
      vec2 sub = (fract(position)-0.5)*smoothstep(1.0, 1.53, span);
      vec2 sampleUv = atlasUv + sub/atlasSize;
      if (detail > 1.78) {
        vec2 r = clamp((span-1.78)*0.51, vec2(0.0), vec2(1.20))/atlasSize;
        vec2 d = vec2(r.x, -r.y);
        baseCol = 0.25*(textureLod(u_atlasTex,sampleUv+r,0.0).rgb+
                        textureLod(u_atlasTex,sampleUv-r,0.0).rgb+
                        textureLod(u_atlasTex,sampleUv+d,0.0).rgb+
                        textureLod(u_atlasTex,sampleUv-d,0.0).rgb);
      } else {
        baseCol = textureLod(u_atlasTex,sampleUv,0.0).rgb;
      }
    }
    vec2 sampled = atlasUv*atlasSize-round(u_uvRect.xy*atlasSize)-.5;
    maskSample = portraitMaterial(maskSample,sampled);
    mMetal = maskSample.r;
    mHolo = maskSample.g;
    mEmissive = maskSample.b;

    if(alive)baseCol=liveInk(baseCol,sampled+fract(position),maskSample);
    if (!unlit && (px.y < borderPx + 3.0 || px.x < borderPx + 2.0)) {
      baseCol *= 0.86;
    }

    if (u_merit > 0.5 && px.x >= 87.0 && px.x <= 100.0 && px.y >= 8.0 && px.y <= 21.0) {
      vec2 mp = px - vec2(87.0, 8.0);
      bool sealBorder = (mp.x <= 1.0 || mp.x >= 12.0 || mp.y <= 1.0 || mp.y >= 12.0);
      bool innerStamp = (mp.x == 4.0 || mp.x == 9.0) && (mp.y >= 4.0 && mp.y <= 9.0)
                     || (mp.y == 4.0 || mp.y == 9.0) && (mp.x >= 4.0 && mp.x <= 9.0)
                     || (mp.x == 6.0 && mp.y >= 3.0 && mp.y <= 10.0)
                     || (mp.y == 6.0 && mp.x >= 3.0 && mp.x <= 10.0);
      if (sealBorder) {
        baseCol = vec3(0.988, 0.922, 0.651);
        mEmissive = unlit ? 0.0 : 0.45;
      } else if (innerStamp) {
        baseCol = vec3(0.988, 0.922, 0.651);
        mEmissive = unlit ? 0.0 : 0.35;
      } else {
        baseCol = vec3(0.68, 0.14, 0.14);
        mEmissive = 0.0;
      }
      mMetal = 0.25; mHolo = 0.0;
    }
  }

  float lum = dot(baseCol, vec3(0.299, 0.587, 0.114));
  vec3 col = baseCol;

  if (!unlit) {
    float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.22, -0.14, 0.15);
    col *= mix(tiltShade, 1.0, mEmissive);

    if (mHolo > 0.25 && mMetal < 0.35 && u_rarity >= 1.0) {
      float jadeWrap = clamp(0.52 + dot(uv - 0.5, vec2(-L.x * 0.85, -L.y * 0.85)), 0.0, 1.0);
      col += mix(vec3(0.84, 0.96, 0.92), u_elemColor, 0.28) * jadeWrap * mHolo * (0.07 + 0.02 * u_rarity);
    }

    float glareDist = dot(uv - 0.5, vec2(0.64, 0.77)) + L.x * 0.44 + L.y * 0.34 - sin(t * 0.55 + u_seed) * 0.08;
    float glareBand = 1.0 - smoothstep(0.0, 0.082 + 0.032 * u_hover, abs(glareDist));
    glareBand = floor(glareBand * 3.0 + 0.5) / 3.0;
    float glareWeight = isFrame ? .023 + mMetal*.12 : 0.025 + mMetal * 0.24;
    col += vec3(1.0, 0.95, 0.82) * glareBand * glareWeight;

    if (mMetal > 0.12 && u_rarity >= 1.0) {
      vec2 mq = (uv - 0.5 + L * 0.22) * vec2(0.8, 1.0);
      float rings = floor(smoothstep(0.64, 1.0, sin(length(mq) * 42.0 - phase * 4.4) * 0.5 + 0.5) * 3.0) / 3.0;
      float brush = floor(smoothstep(0.68, 1.0, sin(dot(mq, vec2(11.0, -15.0)) + phase * 3.0) * 0.5 + 0.5) * 2.0) / 2.0;
      float microBrush = u_rarity >= 2.0 ? (0.5 + 0.5 * sin(dot(px, vec2(0.84, -0.54)) * 1.5 + L.x * 8.0 + u_seed * 4.0)) * 0.16 : 0.0;
      vec3 foilTint = mix(vec3(0.75, 0.88, 1.0), vec3(0.98, 0.80, 0.38), clamp((u_rarity - 1.0) / 2.0, 0.0, 1.0));
      float metalStr = mMetal * (0.16 + 0.055 * u_rarity + 0.12 * u_hover) * (isFrame ? 0.62 : 1.0);
      col += foilTint * (rings * 0.30 + brush * 0.18 + microBrush) * metalStr;
    }

    float holoMask = smoothstep(0.38, 0.72, mHolo);
    if (holoMask > 0.01 && u_rarity >= 2.0) {
      float lumGuard = isFrame ? 1.0 : smoothstep(0.10, 0.42, lum);
      float prismAngle = dot(uv - 0.5, vec2(0.68, 0.52)) + L.x * 0.48 - L.y * 0.34 + t * 0.09 + u_seed * 0.17;
      vec3 prismCol = mythicPrism(prismAngle);
      if (u_rarity < 2.5) prismCol = mix(prismCol, vec3(0.76, 0.54, 1.0), 0.38);
      float lattice = (mod(px.x + px.y, 7.0) < 1.0 || mod(px.x - px.y, 7.0) < 1.0) ? 1.0 : 0.0;
      float vSpark = 0.0;
      // Leave the colour film and portrait intact. Taper only the secondary
      // moving crystal highlights on cards outside the action.
      float sparkle = u_stageLight.r > 0.0 ? 1.0-smoothstep(.16,.365,u_dim) : 1.0;
      if (u_rarity >= 3.0 && sparkle > .001) {
        float vc = voronoiCrystal(uv * 3.6 + L * 0.45 + vec2(t * 0.035, -t * 0.025));
        vSpark = sparkle * pow(1.0 - smoothstep(0.0, 0.15, vc), 3.2) * (u_rarity >= 4.0 ? 0.52 : 0.28);
      }
      float holoStr = holoMask * lumGuard * (0.18 + (u_rarity - 2.0) * 0.11 + 0.14 * u_hover);
      col = mix(col, col * 0.76 + prismCol * (0.42 + lum * 0.42), holoStr * 0.52);
      col += prismCol * (lattice * 0.12 + vSpark) * holoStr;
    }

    if (mEmissive > 0.12) {
      float pulse = 0.72 + 0.28 * sin(t * 3.6 + uv.y * 7.5 + u_seed);
      col += baseCol * mEmissive * 0.24 * pulse + vec3(0.12, 0.10, 0.05) * mEmissive * pulse;
    }

    if (isFrame && !isOuterInk) {
      if (edgeHi > 0.01) {
        float rimSweep = 0.56 + 0.44 * sin((uv.x + uv.y) * 5.0 + L.x * 3.0 - L.y * 2.5);
        col += brightInlay * edgeHi * rimSweep * 0.094;
      }
      if (edgeLo > 0.01) col *= (1.0 - edgeLo * 0.24);
    }

    if (isFrame && u_rarity >= 2.5 && u_rarity < 3.5) {
      vec3 knee = vec3(0.84, 0.70, 0.40);
      vec3 over = max(col - knee, vec3(0.0));
      col = min(col, knee) + over / (1.0 + over * 2.6);
    }

    if (u_rarity >= 3.0 && ((isFrame && mMetal > 0.0) || holoMask > 0.45 || mMetal > 0.72)) {
      float hs = hash21(px + floor(u_seed * 17.0));
      float thresh = u_rarity >= 4.0 ? 0.974 : 0.988;
      if (hs > thresh) {
        float tw = pow(max(0.0, sin(t * 3.0 + hs * 64.0 + L.x * 3.2)), 8.0);
        col += vec3(1.0, 0.94, 0.74) * tw * (isFrame ? .18 : .85);
      }
    }
  }
${CARD_FOIL_AND_ENGRAVE_GLSL}
  if (u_stageLight.r > 0.0 && !unlit && !isTreasure && !isOuterInk) {
    vec3 light = u_stageLight.rgb;
    float side = clamp(-v_extrude.x * 26.3, -1.0, 1.0);
    float facing = (uv.x * 2.0 - 1.0) * side;
    float top = 1.0 - uv.y;
    float foot = smoothstep(0.72, 1.0, uv.y);
    if (isFrame) {
      float bevel = min(corner.x, corner.y);
      float key = corner.y <= corner.x ? top : 0.38 + 0.62 * facing;
      float ridge = bevel <= 2.0 ? 0.13 : (bevel == 5.0 ? 0.08 : 0.02);
      col *= 1.0 - 0.29 * max(-key, 0.0) - 0.18 * foot;
      col += light * (ridge * max(key, 0.0) + foot * (bevel == 2.0 ? 0.19 : 0.04));
    } else if (!isFooter) {
      float spec = max(mMetal, mHolo * 0.45) * (1.0 - mEmissive);
      col += light * spec * (0.065 * top * (1.0 + facing) + foot * 0.16);
    }
  }
  if (u_finish != 0 && !isTreasure) {
    col = apotheosisFilm(col,px,uv,L,t,unlit,mMetal,mHolo,mount,isFrame,false);
  }
${CARD_FINISH_OVERLAYS_GLSL}
}
`;

/**
 * 5. Instanced Hard-Pixel Mythic VFX Batch Shader (2,048 Effects in 1 Draw Call!)
 * Modes:
 *   0: Hard-pixel spark / 4-point star / card shading (-1 book, -2 contact, -3 projected, -4 ambient)
 *   1: Stepped pixel radial ground light pool
 *   2: Hard-pixel Shock Ring / Bagua Rune Ring (seed>=10)
 *   3: Forked Lightning (<10) / Piercing Laser (10..19) / Flowing Silk Ribbon (20..29) / Dark Void Rift (>=30)
 *   4: 5-Band Hard-Pixel Mythic Flame Burst
 *   5: Calligraphic Ink-Wash Brush Slash / Feibai Stroke (水墨飞白)
 *   6: Razor Crescent Sword-Qi Arc (剑气月牙斩)
 *   7: Ground Mythic Formation Array Sigil (八卦/剑阵/五行大阵符纹)
 *   8: Diamond Fracture / Shatter Shard (碎裂棱片)
 */
export const FX_BATCH_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_quad;
layout(location = 1) in vec4 a_instPosSize;
layout(location = 2) in vec4 a_instColor;
layout(location = 3) in vec4 a_instParams;

uniform vec2 u_res;
out vec2 v_local;
out vec2 v_size;
out vec4 v_color;
out vec4 v_params;

void main() {
  vec2 size = a_instPosSize.zw;
  vec2 local = a_quad * size;
  float rot = a_instParams.x;
  float c = cos(rot);
  float s = sin(rot);
  vec2 p = vec2(local.x * c - local.y * s, local.x * s + local.y * c) + a_instPosSize.xy;
  vec2 ndc = (p / u_res) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  v_local = a_quad;
  v_size = size;
  v_color = a_instColor;
  v_params = a_instParams;
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

/**
 * Short reflected card silhouettes. They share the quad instance buffer
 * with contact shadows; the colour atlas is sampled upside down and the
 * reflection is broken at the actual stone joints in the ground material.
 */
export const CARD_REFLECTION_FS = `#version 300 es
precision highp float;
in vec2 v_local;
in vec2 v_size;
in vec4 v_color;
in vec4 v_params;
uniform sampler2D u_portraits;
uniform sampler2D u_primePortraits;
uniform vec2 u_artSize;
uniform sampler2D u_surface;
uniform vec4 u_groundRect;
uniform vec2 u_fbo;
uniform float u_time;
out vec4 fragColor;

void main() {
  vec2 screen=gl_FragCoord.xy/u_fbo;
  screen.y=1.-screen.y;
  ivec2 ground=ivec2(floor((u_groundRect.xy+screen*u_groundRect.zw)*vec2(1152.,648.)));
  if (ground.x<0 || ground.x>=1152 || ground.y<187 || ground.y>=532) discard;
  vec4 stone=texelFetch(u_surface,ground,0);
  float gloss=clamp(stone.a*2.-1.,0.,1.);
  if (gloss<.025 || stone.b>.012) discard;
  vec2 uv=v_local+.5;
  vec2 p=vec2(ground);
  vec3 noise=fract(p.xyx*vec3(.1031,.11369,.13787));
  noise+=dot(noise,noise.yzx+19.19);
  float grain=fract((noise.x+noise.y)*noise.z);
  float line=sin(p.y*1.61+u_time*1.32+sin(p.x*.13+u_time*.86));
  float warp=(line+grain*.85-.42)*(.49+uv.y*1.83);
  uv.x+=warp/max(28.,v_size.x)+v_params.y*uv.y*.05;
  float distance=abs(uv.x-.5);
  if (distance>.5) discard;
  float fade=(1.-uv.y)*(1.-uv.y*.51)*(1.-smoothstep(.43,.5,distance));
  // The foot blocks light right at the contact. Preserve a dark sliver
  // between the card slab and its first bright reflected pixels.
  fade*=smoothstep(.035,.137,uv.y);
  float y=clamp(1.-uv.y*.88+(grain-.5)*.14,.0,.99);
  ivec2 origin=ivec2(abs(v_params.zw)+.5);
  ivec2 sampleAt=ivec2(floor(vec2(uv.x,y)*u_artSize));
  vec3 portrait=v_params.z<0. ? texelFetch(u_primePortraits,origin+sampleAt,0).rgb
                              : texelFetch(u_portraits,origin+sampleAt,0).rgb;
  float edge=smoothstep(.415,.475,distance);
  float core=1.-smoothstep(.12,.26,uv.y);
  float fleck=smoothstep(.78,1.,grain)*smoothstep(.66,.85,gloss);
  float strength=fade*v_color.a*gloss*(.78+grain*.43+.15*line);
  vec3 tint=v_color.rgb*(.57+.57*edge+core*.15)+portrait*.81;
  tint+=mix(v_color.rgb,vec3(1.),.38)*fleck*.8;
  fragColor=vec4(tint*strength,strength*.24);
}
`;

export const FX_BATCH_HEAD = `#version 300 es
precision highp float;
in vec2 v_local;
in vec2 v_size;
in vec4 v_color;
in vec4 v_params;
uniform float u_time;
out vec4 fragColor;

float hash1(float n) {
  return fract(sin(n * 127.1 + 311.7) * 43758.5453);
}

float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  float mode = v_params.y;
  float seed = v_params.z;
  float pW = v_params.w;
  vec3 rgb = v_color.rgb;
  float a = 0.0;

  vec2 p = floor((v_local + 0.5) * v_size / 3.0) * 3.0 + 1.5 - v_size * 0.5;
`;

export const FX_BATCH_TAIL = `if (mode < 0.5) {
    if (pW >= 1.5) {
      vec2 ap = abs(v_local * 2.0);
      float star = min(max(ap.x, ap.y * 3.4), max(ap.y, ap.x * 3.4));
      float coreDiam = (ap.x + ap.y) * 1.45;
      if (star <= 1.0 || coreDiam <= 0.62) {
        float tw = 0.84 + 0.16 * sin(u_time * 16.0 + seed * 19.0);
        a = v_color.a * tw;
        if (length(ap) < 0.42) rgb = mix(rgb, vec3(1.0, 0.99, 0.94), 0.82);
      }
    } else if (pW <= -3.5) {
      float fade = max(0.0, 1.0 - 4.0 * dot(v_local, v_local));
      a = v_color.a * fade * fade;
    } else if (pW <= -2.5) {
      // Soft projected rectangle, anchored to the base and spreading out
      // away from it. seed encodes signed shear as a fraction of width.
      vec2 q = v_local * 2.0;
      float progress = q.y * 0.5 + 0.5;
      float side = abs(q.x - q.y * seed) / max(0.01, 1.0 - abs(seed));
      float softness = 0.1 + progress * 0.24;
      float crossFade = 1.0 - smoothstep(0.79 - softness, min(1.0, 0.79 + softness), side);
      a = v_color.a * crossFade * smoothstep(0.0, 0.11, progress) * (1.0 - smoothstep(0.08, 1.0, progress));
    } else if (pW <= -1.5) {
      vec2 q = v_local * 2.0;
      a = v_color.a * (1.0 - smoothstep(0.06, 1.0, dot(q, q)));
    } else if (pW <= -0.5) {
      vec2 halfS = max(v_size * 0.5, vec2(4.0));
      vec2 edgeDist = halfS - abs(v_local * v_size);
      float notch = min(halfS.x * 0.25, 5.0);
      if (edgeDist.x + edgeDist.y >= notch) {
        float softEdge = smoothstep(0.0, 4.0, min(edgeDist.x, edgeDist.y));
        a = v_color.a * mix(0.65, 1.0, softEdge);
      }
    } else {
      a = v_color.a;
    }
  } else if (mode < 1.5) {
    float rMax = max(v_size.x * 0.5, 3.0);
    vec2 ep = vec2(p.x, p.y * (v_size.x / max(v_size.y, 1.0)));
    float f = clamp(1.0 - length(ep) / rMax, 0.0, 1.0);
    float bands = max(pW, 4.0);
    float q = floor(f * bands) / bands;
    a = q * q * v_color.a;
  } else if (mode < 2.5) {
    float rMax = max(v_size.x * 0.5 - 6.0, 3.0);
    vec2 ep = vec2(p.x, p.y * (v_size.x / max(v_size.y, 1.0)));
    float d = length(ep);
    float thick = max(pW, 4.0);
    float halfT = thick * 0.5;
    float ang = atan(ep.y, ep.x);
    if (seed >= 10.0) {
      float rotAng = ang + (seed - 10.0);
      float d1 = abs(d - rMax);
      float d2 = abs(d - rMax * 0.74);
      float dMid = abs(d - rMax * 0.87);
      float trigramSeg = step(0.18, abs(sin(rotAng * 8.0)));
      float tick = step(0.88, abs(cos(rotAng * 4.0))) * step(rMax * 0.72, d) * step(d, rMax);
      if (d1 <= halfT) {
        rgb = mix(rgb, vec3(1.0, 0.97, 0.82), d1 <= halfT * 0.45 ? 0.58 : 0.30);
        a = v_color.a;
      } else if (d2 <= max(2.0, halfT * 0.65) || tick > 0.5) {
        a = v_color.a * 0.84;
      } else if (dMid <= max(1.8, halfT * 0.45) && trigramSeg > 0.5) {
        rgb = mix(rgb, vec3(1.0, 0.95, 0.78), 0.28);
        a = v_color.a * 0.72;
      }
    } else {
      float distR = abs(d - rMax);
      if (distR <= halfT) {
        a = v_color.a;
        if (distR <= halfT * 0.45) rgb = mix(rgb, vec3(1.0), 0.48);
      }
    }
  } else if (mode < 3.5) {
    // Mode 3: Tapered Energy Beams, Forked Lightning, Silk Ribbons & Void Rifts (ZERO boxy end cut-offs!)
    float pxX = floor((v_local.x + 0.5) * v_size.x / 3.0) * 3.0 + 1.5;
    float pxY = floor(v_local.y * v_size.y / 3.0) * 3.0 + 1.5;
    float u = clamp(pxX / max(v_size.x, 1.0), 0.0, 1.0);
    float env = max(0.0, sin(u * 3.14159265));
    float tipTaper = smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.78, 1.0, u));
    float sharpEnv = tipTaper > 0.0001 ? pow(tipTaper, 0.68) : 0.0;
    float du0 = (u - 0.075) / 0.06;
    float originOrb = exp(-(du0 * du0));
    float du1 = (u - 0.90) / 0.065;
    float tipSpear = exp(-(du1 * du1));
    float flowPulse = 0.78 + 0.22 * sin(u * 24.0 - u_time * 22.0 + seed * 7.0);

    if (pW < 10.0) {
      float seg1 = floor(u * 8.0);
      float seg2 = floor(u * 16.0);
      float n1 = (hash1(seg1 + seed * 19.0) - 0.5) * v_size.y * 0.54;
      float n2 = (hash1(seg2 + seed * 37.0 + floor(u_time * 22.0)) - 0.5) * v_size.y * 0.24;
      float cy = floor(((n1 + n2) * env) / 3.0) * 3.0;
      float dy = abs(pxY - cy);
      float cw = max(1.5, pW * (0.28 + 0.85 * sharpEnv));
      if (dy <= cw * 0.52) { rgb = mix(rgb, vec3(1.0, 0.99, 0.94), 0.82); a = v_color.a * clamp(sharpEnv * 1.45, 0.0, 1.0); }
      else if (dy <= cw * 1.55) { a = v_color.a * 0.66 * sharpEnv; }
    } else if (pW < 20.0) {
      // Piercing tapered laser beam with origin energy convergence + needle-sharp tip!
      float baseCw = max(3.0, (pW - 10.0) * 2.15);
      float cw = baseCw * (sharpEnv * (0.72 + 0.36 * env) + originOrb * 0.42 + tipSpear * 0.20);
      float dy = abs(pxY);
      if (cw > 1.0) {
        if (dy <= cw * 0.40) {
          rgb = mix(rgb, vec3(1.0, 0.98, 0.90), 0.78 + 0.16 * (originOrb + tipSpear));
          a = v_color.a * clamp(sharpEnv * 1.65 + originOrb * 0.6, 0.0, 1.0);
        } else if (dy <= cw * 1.12) {
          a = v_color.a * 0.66 * flowPulse * clamp(sharpEnv * 1.2 + originOrb * 0.45, 0.0, 1.0);
        }
      }
    } else if (pW < 30.0) {
      // Tapered flowing silk / wind ribbon with gilded brocade edges & pointed fluttering tails!
      float cw = max(3.0, (pW - 20.0) * 2.45) * (0.12 + 0.92 * sharpEnv);
      float wave = floor(sin(u * 12.566 - u_time * 13.0 + seed * 5.0) * (v_size.y * 0.24) * env / 3.0) * 3.0;
      float dy = abs(pxY - wave);
      if (dy <= cw * 0.44) {
        rgb = mix(rgb, vec3(1.0, 0.92, 0.60), step(cw * 0.26, dy) * 0.60);
        a = v_color.a * clamp(sharpEnv * 1.5, 0.0, 1.0);
      } else if (dy <= cw * 0.78) {
        rgb *= 0.62;
        a = v_color.a * 0.82 * sharpEnv;
      }
    } else {
      // Razor-pointed Void Rift tear with crackling rim & zero square ends!
      float cw = max(3.0, (pW - 30.0) * 2.55) * sharpEnv * (0.65 + 0.45 * env);
      float jitter = (hash1(floor(u * 14.0) + seed * 13.0) - 0.5) * 6.0 * env;
      float dy = abs(pxY - jitter);
      if (cw > 1.2) {
        if (dy <= cw * 0.52) { a = v_color.a * clamp(sharpEnv * 1.5, 0.0, 1.0); }
        else if (dy <= cw * 1.08) { rgb = mix(rgb * 0.78, vec3(0.92, 0.52, 1.0), 0.35); a = v_color.a * 0.64 * sharpEnv; }
      }
    }
  } else if (mode < 4.5) {
    float rMax = max(v_size.x * 0.5 - 3.0, 6.0);
    vec2 q = p + vec2(0.0, pW * 20.0);
    float d = length(q) / rMax;
    float wob = 0.16 * sin(p.x * 0.22 + p.y * 0.16 + seed * 9.0 + pW * 10.0);
    float heat = clamp(1.0 - (d + wob + pW * 0.35), 0.0, 1.0);
    if (heat > 0.76) { rgb = vec3(1.0, 0.98, 0.85); a = v_color.a; }
    else if (heat > 0.56) { rgb = vec3(1.0, 0.82, 0.32); a = v_color.a * 0.95; }
    else if (heat > 0.36) { a = v_color.a * 0.85; }
    else if (heat > 0.18) { rgb *= 0.6; a = v_color.a * 0.55; }
  } else if (mode < 5.5) {
    // Mode 5: Calligraphic Ink-Wash Brush Slash with stretched Xuan-paper Feibai dry-brush fibers (水墨飞白)
    vec2 q = p / max(v_size * 0.5, vec2(4.0));
    float u = clamp((q.x + 1.0) * 0.5, 0.0, 1.0);
    float sU = max(0.0, sin(u * 3.14159265));
    float taper = (sU > 0.0001 ? pow(sU, 0.78) : 0.0) * (1.0 - smoothstep(0.82, 1.0, u));
    float curve = q.y - sin(q.x * 2.2 + seed) * 0.22;
    float fiber = hash2(vec2(floor(q.x * 7.0), floor(q.y * 26.0 + seed * 7.0)));
    float fineSpeck = hash2(vec2(floor(q.x * 22.0 + seed), floor(q.y * 18.0)));
    float width = taper * (0.50 + 0.18 * pW);
    if (abs(curve) < width) {
      float coreDist = abs(curve) / max(0.05, width);
      float dryBias = mix(0.18, 0.44, smoothstep(0.45, 0.95, u));
      float feibai = step(dryBias, fiber * 0.85 + (1.0 - coreDist) * 0.72);
      if (feibai > 0.5) {
        float rim = smoothstep(0.52, 1.0, coreDist);
        rgb = mix(rgb, rgb * 0.35 + vec3(0.98, 0.88, 0.56) * 0.42, rim * 0.58);
        a = v_color.a * (0.72 + 0.28 * (1.0 - rim));
      }
    } else if (u > 0.58 && abs(curve) < width * 1.65 && fineSpeck > 0.935) {
      // Delicate calligraphic dry-ink micro-splatter trailing off the brush tip!
      a = v_color.a * 0.62 * (1.0 - u);
    }
  } else if (mode < 6.5) {
    // Mode 6: Razor Crescent Sword-Qi Arc (锋利月牙剑气)
    vec2 q = p / max(v_size * 0.5, vec2(4.0));
    float dOuter = length(q - vec2(-0.18, 0.0));
    float dInner = length(q - vec2(-0.52, 0.0));
    if (dOuter <= 0.96 && dInner >= 0.68 && q.x > -0.35) {
      float core = smoothstep(0.72, 0.92, dOuter) * smoothstep(0.66, 0.82, dInner);
      rgb = mix(rgb, vec3(1.0, 0.99, 0.94), core * 0.85);
      a = v_color.a;
    }
  } else if (mode < 7.5) {
    // Mode 7: Ground Mythic Formation Array Sigil (八卦/剑阵/五行大阵)
    vec2 q = p / max(v_size * 0.5, vec2(6.0));
    float r = length(q);
    float ang = atan(q.y, q.x) + u_time * 0.35 * (pW > 0.0 ? 1.0 : -1.0) + seed;
    float oct = cos(ang * 8.0);
    float tri = cos(ang * 4.0);
    bool outerR = abs(r - 0.92) < 0.045;
    bool midR = abs(r - 0.68) < 0.035;
    bool innerR = abs(r - 0.36) < 0.035;
    bool spokes = (r > 0.36 && r < 0.92 && abs(oct) > 0.955);
    bool runes = (r > 0.72 && r < 0.88 && step(0.15, sin(ang * 16.0)) > 0.5 && step(0.35, abs(tri)) > 0.5);
    if (outerR || innerR || spokes) {
      rgb = mix(rgb, vec3(1.0, 0.95, 0.78), 0.38);
      a = v_color.a;
    } else if (midR || runes) {
      a = v_color.a * 0.72;
    }
  } else {
    // Mode 8: Razor Faceted Crystal Shatter Shard with sparkling highlight glint (碎晶棱片高光闪烁)
    vec2 q = abs(p / max(v_size * 0.5, vec2(3.0)));
    float diam = q.x * 1.25 + q.y * 0.68;
    if (diam <= 1.0) {
      float facet = step(0.42, q.x + (p.y > 0.0 ? 0.22 : -0.05));
      float gSin = max(0.0, sin(u_time * 15.0 + seed * 23.0 + q.x * 5.0));
      float g2 = gSin * gSin;
      float glint = g2 * g2;
      vec3 baseFacet = mix(rgb * 0.66, mix(rgb, vec3(1.0, 0.98, 0.92), 0.56), facet);
      rgb = mix(baseFacet, vec3(1.0, 0.99, 0.95), glint * 0.72 * step(0.25, 1.0 - diam));
      a = v_color.a;
    }
  }

  if (a <= 0.01) discard;
  fragColor = vec4(rgb * a, a);
}
`;

export const FX_BATCH_FS = `${FX_BATCH_HEAD}if(mode>=8.5){a=0.;}else ${FX_BATCH_TAIL}`;

/** 6. Post-Process Screen-Space Spatial Refraction Shockwave + Radial Zoom Blur + Vignette */
export const POST_PROCESS_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_sceneTex;
uniform vec2 u_res;
uniform vec4 u_waves[4];
uniform vec2 u_radialOrigin;
uniform float u_radialStrength;
uniform float u_screenFlash;
uniform vec3 u_flashCol;
uniform float u_reducedMotion;
uniform float u_noPost;
out vec4 fragColor;

float getFresnel(float ndoti, float bias, float power) {
  return max(bias + (1.0 - bias) * pow(1.0 - clamp(ndoti, 0.0, 1.0), power), 0.0);
}

void main() {
  vec2 uv = v_uv;
  vec3 col;

  if (u_noPost > 0.5) {
    ivec2 texSz = textureSize(u_sceneTex, 0);
    ivec2 tc = clamp(ivec2(gl_FragCoord.xy), ivec2(0), texSz - ivec2(1));
    col = texelFetch(u_sceneTex, tc, 0).rgb;
  } else {
    float aspect = u_res.x / max(1.0, u_res.y);
    col = texture(u_sceneTex, uv).rgb;
    float motionScale = u_reducedMotion > 0.5 ? 0.2 : 1.0;

    vec2 totalRefract = vec2(0.0);
    float totalChroma = 0.0;
    float totalRim = 0.0;

    for (int i = 0; i < 4; i++) {
      vec4 w = u_waves[i];
      if (w.w <= 0.001 || w.z <= 0.0 || w.z >= 1.0) continue;
      float t = w.z;
      float startR = (-t * (t - 2.0)) * 0.56;
      float tr = t - 1.0;
      float stopR = (-(tr * tr * tr * tr - 1.0)) * 0.585;

      vec2 diff = (uv - w.xy) * vec2(aspect, 1.0);
      float dist = length(diff);
      if (dist > startR && dist < stopR && dist > 0.0005) {
        vec2 dir = diff / dist;
        float startMod = max(dist - startR, 0.0);
        float falloff = max(stopR - dist, 0.0);
        float ringWidth = max(0.016, stopR - startR);
        float normFall = clamp(falloff / ringWidth, 0.0, 1.0);
        float alpha = clamp((startMod / ringWidth) * normFall * 3.6 * w.w * (1.0 - t * 0.72), 0.0, 0.52) * motionScale;

        float normalZ = pow(normFall, 0.35);
        vec3 refractNormal = normalize(vec3(dir.x * 0.14, dir.y * 0.14, normalZ));
        float ndoti = dot(refractNormal, normalize(vec3(0.5)));
        float fresnel = getFresnel(ndoti, 0.12, 4.0);

        totalRefract += dir * alpha * 0.017 * (1.0 - fresnel * 0.45);
        totalChroma += alpha * 0.0036;
        totalRim += alpha * (0.28 + fresnel * 0.45);
      }
    }

    if (length(totalRefract) > 0.0001) {
      vec2 rUv = clamp(uv + totalRefract * 1.12 + vec2(totalChroma, 0.0), 0.001, 0.999);
      vec2 gUv = clamp(uv + totalRefract, 0.001, 0.999);
      vec2 bUv = clamp(uv + totalRefract * 0.88 - vec2(totalChroma, 0.0), 0.001, 0.999);
      col = vec3(
        texture(u_sceneTex, rUv).r,
        texture(u_sceneTex, gUv).g,
        texture(u_sceneTex, bUv).b
      );
      col += vec3(0.95, 0.90, 0.78) * totalRim * 0.22;
    }

    float rStr = u_radialStrength * motionScale;
    if (rStr > 0.005) {
      vec2 delta = uv - u_radialOrigin;
      float dist = length(delta * vec2(aspect, 1.0));
      float focalMask = smoothstep(0.18, 0.55, dist);
      if (focalMask > 0.005) {
        vec2 stepUv = delta * focalMask * 0.019 * rStr;
        vec3 blurSum = vec3(0.0);
        float weight = 1.0 / 6.0;
        vec2 curUv = uv;
        for (int i = 0; i < 6; i++) {
          curUv = clamp(curUv - stepUv, 0.001, 0.999);
          blurSum += texture(u_sceneTex, curUv).rgb * weight;
        }
        float blendAmt = min(0.32, rStr * 0.42 * focalMask);
        col = mix(col, blurSum, blendAmt);
      }
    }

    if (u_screenFlash > 0.005) {
      col = mix(col, u_flashCol, u_screenFlash * (u_reducedMotion > 0.5 ? 0.14 : 0.34));
    }
  }

  vec2 vc = uv - 0.5;
  float vig = smoothstep(0.96, 0.36, length(vc * vec2(0.95, 1.15)));
  col *= mix(0.84, 1.0, vig);

  fragColor = vec4(col, 1.0);
}
`;
