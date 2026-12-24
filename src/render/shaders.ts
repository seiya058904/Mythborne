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

import { BATTLE_SKY_GLSL, BATTLE_STROKE_GLSL } from './battleSky';

/** Moon court: R and G on the sky, B and A on the stone quay.
 * Extra atlas rows hold a separate articulated dragon and drifting cloud. */
const TIDE_COURT_GLSL = `
const vec2 COURT_SIZE = vec2(1152.,648.);

ivec2 courtPoint(vec2 uv) {
  return ivec2(clamp(floor(uv*COURT_SIZE),vec2(0),COURT_SIZE-1.));
}

vec3 tidalSky(vec2 uv) {
  ivec2 pixel = courtPoint(uv);
  pixel.y = min(pixel.y,279);
  vec2 p = vec2(pixel);
  float t = u_dynamic ? u_time : 0.;
  vec3 col = texelFetch(u_farTex, pixel, 0).rgb;
  if (u_dynamic) {
    vec2 mask = texelFetch(u_inkTex, pixel, 0).rg;
    if (mask.r > .5) {
      // Crossfade two advected samples before the flow cycles. The
      // curling crest has inward velocity, the flanks break sideways.
      vec2 q = (p - vec2(580.,174.)) / vec2(148.,35.);
      float mid = 1.-smoothstep(.64,1.63,length(q));
      vec2 current = mix(vec2(4.,1.), vec2(-6.7*q.x+3.4*q.y,1.7-1.3*q.x),mid);
      current *= .54 + mask.x*.58;
      float lane = p.y*.013+sin(p.x*.038)*.046;
      float a = fract(t*.94+lane);
      float b = fract(a+.5);
      ivec2 pa = pixel-ivec2(round(current*(a-.5)*1.8));
      ivec2 pb = pixel-ivec2(round(current*(b-.5)*1.8));
      pa.x=clamp(pa.x,0,1151);
      pb.x=clamp(pb.x,0,1151);
      vec3 sea = mix(texelFetch(u_farTex,pa,0).rgb,texelFetch(u_farTex,pb,0).rgb,abs(a*2.-1.));
      col = mix(col,sea,.78);
      float glint = .5+.5*sin(t*4.8-p.y*.53 + 2.1*cos(p.x*.12+t));
      col += vec3(.24,.31,.31)*smoothstep(.3,.84,col.b)*glint*mask.r;
    } else if (mask.r>.0) {
      float lane = fract(p.x*.619);
      float phase = fract(p.y*.062-t*(1.+lane)+lane*7.);
      col += vec3(.58,.75,.96)*mask.r*max(0.,1.-abs(phase-.5)*4.6);
    }
    if (mask.g>0.) {
      float glow=.5+.3*sin(.097*p.x+t*1.67)+.2*cos(p.y*.12+t*3.63);
      col += (p.y<71. ? vec3(.36,.36,.41) : vec3(.32,.21,.098))*glow*mask.g;
    }
  }
  if (p.x>345. && p.x<915. && p.y<191.) {
    vec2 dragon = p - vec2(444.,13.);
    if (u_dynamic) {
      // Keep the muzzle and both antlers rigid; send a travelling wave
      // from the tail to the neck. The lower coil dives behind the cloud.
      float section = clamp(dragon.x,0.,247.);
      float tail = 1. - smoothstep(155.,247.,section);
      dragon.x -= 7.*sin(t*.48)+tail*3.3*sin(t*1.1-section*.034);
      dragon.y -= 3.*sin(t*.74) + (2.+tail*5.)*sin(t*1.27-section*.026);
    }
    if (all(greaterThanEqual(dragon,vec2(0))) && dragon.x<352. && dragon.y<138.) {
      vec4 beast=texelFetch(u_inkTex,ivec2(dragon)+ivec2(0,540),0);
      col=mix(col,beast.rgb,beast.a);
    }
    vec2 mist = p - vec2(376.,82.);
    if (u_dynamic) mist -= vec2(18.*sin(t*.23),3.6*sin(t*.47+p.x*.013));
    if (all(greaterThanEqual(mist,vec2(0))) && mist.x<512. && mist.y<93.) {
      vec4 fog=texelFetch(u_inkTex,ivec2(mist)+ivec2(352,540),0);
      col=mix(col,fog.rgb,fog.a);
    }
  }
  return col;
}

vec4 tidalStage(vec2 uv) {
  ivec2 pixel=courtPoint(uv);
  vec2 p=vec2(pixel);
  float t=u_time;
  if (u_dynamic && p.y>117. && p.y<183. && abs(abs(p.x-575.5)-354.5)<17.) {
    float drape=clamp((p.y-117.)/57.,0.,1.);
    float wind=1.93*sin(drape*4.7-t*2.31+sign(p.x-576.)) + .55*cos(t*4.6-drape*7.1);
    pixel.x+=int(round(wind*drape));
  }
  vec4 stage=texelFetch(u_midTex,pixel,0);
  if (!u_dynamic || stage.a<=0. || p.y>=540.) return stage;
  vec2 mask=texelFetch(u_inkTex,pixel,0).ba;
  if (mask.x>.75) {
    float pulse=.61+.29*sin(t*3.67+p.x*.021)+.1*cos(t*8.12);
    stage.rgb+=vec3(.26,.21,.098)*pulse;
  } else if (mask.x>0.) {
    float channel=fract(p.x*.618);
    float water=fract(p.y*.029-t*(1.57+channel*.76)+channel*7.);
    float crest=max(0.,1.-abs(water-.5)*4.);
    stage.rgb+=vec3(.55,.83,.92)*mask.x*crest;
  } else if (p.y>187. && p.y<528.) {
    // Animated reflected light follows the roughness of each inlaid tile.
    float z=p.y-187.;
    float dist=abs(p.x-575.5);
    float a=abs(dist-390.-z*.16);
    float b=abs(dist-418.-z*.19);
    float glint=(1.-smoothstep(1.,33.,min(a,b)))*(1.-smoothstep(67.,271.,z));
    float speck=.5+.5*sin(t*1.26+p.y*.075+cos(p.x*.21+t*1.78));
    float sheen=smoothstep(.72,.97,mask.y);
    stage.rgb+=vec3(.19,.134,.049)*speck*glint*sheen;
    float path=1.-smoothstep(17.,129.,abs(78.-(p.x-576.)-z*.121));
    stage.rgb+=vec3(.034,.062,.102)*sheen*speck*path*(1.-smoothstep(0.,325.,z));
  }
  return stage;
}
`;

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

/**
 * 1. Native pixel landscape. The far and stage paintings have independent
 * cameras. Ink channels are authored in the coordinate system of the painting,
 * so falling water, glowing windows and light rays cannot slide off the art.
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

${BATTLE_SKY_GLSL}
${TIDE_COURT_GLSL}

vec3 illuminate(vec3 col, vec2 uv) {
  vec3 ink = texture(u_inkTex, uv).rgb;
  vec2 p = floor(uv * vec2(textureSize(u_farTex, 0)));
  float t = u_time;
  if (u_realm == 2 && ink.r > 0.0) {
    float run = sin(p.y * .31 - t * 5.7 + cos(p.x * .63 + t * 2.2));
    float core = smoothstep(-.9, .94, run);
    col += vec3(.27,.35,.067) * ink.r * core;
  } else if (u_realm == 5 && ink.r > 0.0) {
    vec2 d = p - vec2(384.,85.);
    float tangle = sin(length(d)*.16 - t*1.85 + d.y*.097);
    float run = .48 + .32*cos(d.x*.116 + d.y*.22 - t*2.7) + .2*tangle;
    col += vec3(.24,.13,.05) * ink.r * run;
  } else if (ink.r > 0.0) {
    float lane = fract(p.x * 0.618);
    float phase = p.y * 0.041 - t * (1.9 + lane) + lane * 18.4;
    float crest = max(0.0, 1.0 - 5.5 * abs(fract(phase) - 0.5));
    col += vec3(.32,.36,.38) * ink.r * crest;
  }
  if (u_realm == 4 && ink.g > 0.0) {
    // Local fork illumination with a long rise and fall, no screen flash.
    float front = sin(t*1.39 + (p.x < 384. ? .12 : 2.4));
    col += vec3(.35,.39,.59) * ink.g * smoothstep(.18,1.,front);
  } else if (u_realm == 5 && ink.g > 0.0) {
    float star = .5 + .5*sin(t*1.93 + p.x*.28 + p.y*.36);
    col += vec3(.42,.53,.68)*ink.g * star;
  } else if (ink.g > 0.0) {
    float pulse = 0.56 + 0.26 * sin(t * 2.34 + p.x * .17) + 0.18 * sin(t * 4.8);
    col += vec3(.31,.19,.08) * ink.g * pulse;
  }
  if (ink.b > 0.0) {
    float ray = .56 + .25 * cos(p.x * .032 + t * .63) + .19 * sin((p.x + p.y * .12) * .083 - t);
    vec3 tint = u_realm == 1 ? vec3(.14,.34,.32) : vec3(.32,.24,.13);
    if (u_realm == 2) tint = vec3(.53,.18,.033);
    if (u_realm == 4) tint = vec3(.42,.076,.18);
    if (u_realm == 5) tint = vec3(.13,.073,.26);
    col += tint * ink.b * ray;
  }
  if (u_realm == 2 && p.y < 189.) {
    // Cinders in a crosswind, fixed to the native pixel grid. Different
    // columns rise at different rates so adjacent trails do not march.
    float lane = p.x + floor(p.y*.33 + 3.*sin(t*.94 + p.y*.041));
    float rate = 17. + 19.*fract(floor(lane/43.)*.618);
    vec2 air = vec2(lane, p.y + floor(t * rate));
    vec2 id = floor(air / 43.);
    vec2 rnd = fract(id * vec2(.3231,.436) + id.yx * vec2(.4271,.7983));
    vec2 d = mod(air,43.) - floor(4. + rnd * 35.);
    if (abs(d.x)<.5 && abs(d.y)<2.) {
      col += vec3(.64,.35,.054) * (1. - abs(d.y)*.49) * rnd.y;
    }
  }
  return col;
}

void main() {
  vec2 screen = vec2(v_uv.x, 1.0 - v_uv.y);
  vec2 sky = u_farRect.xy + u_farRect.zw * screen;
  vec2 ground = u_midRect.xy + u_midRect.zw * screen;
  if (u_realm == 1) {
    vec4 quay=tidalStage(ground);
    vec3 ocean=vec3(0.);
    if (quay.a<1.) ocean=tidalSky(sky);
    vec3 lit=battleSky(mix(ocean,quay.rgb,quay.a),screen,sky,ground,quay.a);
    fragColor=vec4(lit*u_exposure,1.);
    return;
  }
  if (u_dynamic && u_realm == 3 && ground.y < .41) {
    // Two pairs of standards on the jade terraces. Keep the brass finials
    // and rods still, letting the flutter grow towards the silk tassels.
    vec2 p = floor(ground * vec2(768.,432.));
    float x = abs(p.x - 384.);
    bool close = x > 275. && x < 304.;
    if (close || (x > 219. && x < 244.)) {
      float z = (p.y - (close ? 88. : 75.)) / (close ? 82. : 66.);
      if (z > 0. && z < 1.07) {
        float fold = sin(z * 4.1 - u_time * 2.1 + (close ? 1.72 : 0.));
        float shift = .4 + .6 * fold + .22*sin(z * 7. - u_time * 3.2);
        ground.x += floor(z * 2.56 * shift + .5) / 768.;
      }
    }
  }
  vec4 stage = texture(u_midTex, ground);
  vec3 col = vec3(0.);
  if (stage.a < 1.) {
    col = texture(u_farTex, sky).rgb;
    if (u_dynamic) col = illuminate(col, sky);
  }
  if (u_dynamic && u_realm == 2 && stage.r > stage.b * 1.7) {
    vec2 p = floor(ground * vec2(768.,432.));
    float pulse = .48 + .29*sin(p.x*.081 - u_time*1.52) + .23*cos(p.y*.114 - u_time*2.8);
    stage.rgb += vec3(.32,.14,.04) * pulse * smoothstep(.23,.67,stage.r);
  } else if (u_dynamic && u_realm == 4 && stage.r > stage.b * 1.25) {
    vec2 d = floor(ground * vec2(768.,432.)) - vec2(384.,251.);
    float focus = sin(length(d*vec2(1.,3.25)) * .057 + u_time * 3.5);
    stage.rgb += vec3(.36,.13,.14) * smoothstep(.25,1.,focus) * stage.r;
  } else if (u_dynamic && u_realm == 5 && stage.r > stage.b) {
    vec2 d = floor(ground * vec2(768.,432.)) - vec2(384.,242.);
    float arc = sin(u_time*.84 + d.x*.018 + d.y*.036);
    stage.rgb += vec3(.33,.21,.085)*stage.r*smoothstep(.35,1.,arc);
  }
  vec3 lit = battleSky(mix(col, stage.rgb, stage.a), screen, sky, ground, stage.a);
  fragColor = vec4(lit * u_exposure, 1.0);
}
`;

/** 2. Textured Crisp Nearest-Neighbor Sprite, Prop & Scene Layer Shader */
export const SPRITE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_quad; // -0.5..0.5
uniform vec2 u_res;
uniform vec2 u_pos;
uniform vec2 u_size;
uniform float u_rot;
uniform vec4 u_uvRect; // u0, v0, u1, v1
out vec2 v_uv;

void main() {
  vec2 local = a_quad * u_size;
  float c = cos(u_rot);
  float s = sin(u_rot);
  vec2 rotated = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
  vec2 screen = u_pos + rotated;
  vec2 ndc = (screen / u_res) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  vec2 t = a_quad + 0.5;
  v_uv = mix(u_uvRect.xy, u_uvRect.zw, t);
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

export const SPRITE_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform vec4 u_tint;
uniform float u_flash;
uniform vec2 u_weather;
out vec4 fragColor;

void main() {
  vec2 uv = v_uv;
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
export const CARD_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_quad; // -0.5..0.5
uniform vec2 u_res;
uniform vec2 u_pos;
uniform vec2 u_size;
uniform vec2 u_tilt;    // radians (rotY, rotX)
uniform float u_flip;   // radians around Y (0=front, PI=back)
uniform float u_roll;   // Z rotation in radians
uniform float u_lift;   // extra hover elevation scale
uniform vec4 u_stageLight; // reflected RGB, source x in screen pixels. Black off stage.
uniform float u_dissolve;
uniform float u_noLight;
uniform float u_alpha;
uniform bool u_vault;
flat out vec2 v_extrude;
out vec2 v_localUv;     // 0..1 across full card
out float v_facing;     // >0 front, <0 back
out float v_spinEdge;   // abs(sin(u_flip)) peaks near 90-deg edge-on spin

void main() {
  float scale = 1.0 + u_lift * 0.08;
  // Extend only the silhouette away from the light. The original 108x136
  // image occupies the same physical area; the slab needs no extra draw.
  vec2 quad = a_quad;
  // Spare space above a treasure case keeps its entire lid in view at full lift.
  if (u_vault && a_quad.y < 0.0) quad.y -= 7.0 / 92.0;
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

export const CARD_FS = `#version 300 es
precision highp float;
flat in vec2 v_extrude;
in vec2 v_localUv;
in float v_facing;
in float v_spinEdge;

uniform sampler2D u_atlasTex;
uniform sampler2D u_maskTex;
uniform sampler2D u_backTex;
uniform sampler2D u_backMaskTex;

uniform vec4 u_uvRect;
uniform float u_rarity;       // 0..4
uniform float u_cardMode;     // 0=Deity, 1=Postnatal, 2=Innate, 3=Supreme, 4=Chaos Treasure
uniform float u_merit;        // >0.5 renders independent 功德 seal corner (#FCEBA6)
uniform float u_anchorGlow;   // >0.05 renders golden Array Anchor frame flow
uniform float u_time;
uniform vec2 u_tilt;
uniform float u_hover;
uniform float u_seed;
uniform float u_hitFlash;
uniform float u_activeGlow;
uniform float u_telegraph;
uniform float u_dim;
uniform float u_dissolve;
uniform float u_reducedMotion;
uniform vec3 u_frameColor;
uniform vec3 u_elemColor;
uniform float u_noLight;
uniform vec4 u_stageLight;
uniform float u_engraving;
uniform float u_alpha;
uniform float u_danger;

out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  return fract(vec2(sin(p.x * 591.32 + p.y * 154.077), cos(p.x * 391.32 + p.y * 49.077)));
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

// Chaos Treasure 1px sharp iridescent cycle (#7CE8FF, #D7AEFF, #FFE394)
vec3 chaosEdgePrism(float p) {
  float f = fract(p) * 3.0;
  vec3 c0 = vec3(0.486, 0.910, 1.000); // #7CE8FF
  vec3 c1 = vec3(0.843, 0.682, 1.000); // #D7AEFF
  vec3 c2 = vec3(1.000, 0.890, 0.580); // #FFE394
  if (f < 1.0) return mix(c0, c1, f);
  if (f < 2.0) return mix(c1, c2, f - 1.0);
  return mix(c2, c0, f - 2.0);
}

vec3 edgeMetalTint(float rarity, float cardMode) {
  if (cardMode >= 0.5 && cardMode < 1.5) return vec3(0.769, 0.655, 0.490); // #C4A77D bronze sheen
  if (cardMode >= 1.5 && cardMode < 2.5) return vec3(0.898, 0.820, 1.000); // #E5D1FF violet crystal
  if (cardMode >= 2.5 && cardMode < 3.5) return vec3(1.000, 0.820, 0.400); // #FFD166 supreme gold
  if (cardMode >= 3.5) return vec3(0.961, 0.969, 1.000);                   // #F5F7FF star white
  if (rarity < 0.5) return vec3(0.76, 0.60, 0.44);
  if (rarity < 1.5) return vec3(0.58, 0.92, 0.82);
  if (rarity < 2.5) return vec3(0.84, 0.70, 1.00);
  if (rarity < 3.5) return vec3(0.96, 0.78, 0.38);
  return vec3(1.00, 0.80, 0.36);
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

  vec2 corner = min(px, cardGrid - 1.0 - px);
  if (min(corner.x, corner.y) < 0.0) {
    // Laminated bronze edges. Clip the outer corners independently of the
    // portrait and leave the last pixel as ink against bright floors.
    vec2 lower = floor((v_localUv - v_extrude) * cardGrid);
    vec2 under = min(lower, cardGrid - 1.0 - lower);
    if (under.x + under.y < 2.0) discard;
    float seam = min(under.x, under.y);
    float shine = seam == 1.0 ? 0.29 : 0.10;
    vec3 metal = mix(u_frameColor, u_stageLight.rgb, 0.42);
    vec3 base = vec3(0.034, 0.029, 0.056) + metal * (seam > 0.0 ? shine : 0.0);
    fragColor = vec4(base * (1.0 - 0.5 * u_dim), cardAlpha);
    return;
  }
  if (!isTreasure && corner.x + corner.y < 2.0) discard;

  // Smooth organic burn-wipe dissolve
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

  vec2 L = unlit ? vec2(0.0) : clamp(u_tilt / 0.36, vec2(-1.4), vec2(1.4));
  float t = unlit ? 0.0 : u_time * (u_reducedMotion > 0.5 ? 0.35 : 1.0);
  float phase = u_seed + t * 0.22 + L.x * 1.45 - L.y * 0.95;

  bool isOuterInk = (corner.x < 1.0 || corner.y < 1.0);
  float edgeHi = 0.0;
  float edgeLo = 0.0;
  if (!unlit && !isPostnatal) {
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
  vec3 slabMetal = edgeMetalTint(u_rarity, u_cardMode);

  // ================= RARITY-REACTIVE CARD BACK =================
  if (v_facing < 0.0) {
    vec2 buv = vec2(1.0 - uv.x, uv.y);
    vec4 bc = texture(u_backTex, buv);
    vec4 bm = texture(u_backMaskTex, buv);
    float lumB = dot(bc.rgb, vec3(0.299, 0.587, 0.114));

    vec3 backPrimary = vec3(0.76, 0.56, 0.36);
    vec3 backAccent  = vec3(0.92, 0.78, 0.56);
    vec3 backBgTint  = vec3(0.08, 0.09, 0.12);
    if (isPostnatal) {
      backPrimary = vec3(0.549, 0.451, 0.333); // #8C7355
      backAccent  = vec3(0.620, 0.796, 0.765); // #9ECBC3
      backBgTint  = vec3(0.118, 0.180, 0.176); // #1E2E2D
    } else if (isInnate || (!isTreasure && u_rarity >= 1.5 && u_rarity < 2.5)) {
      backPrimary = vec3(0.612, 0.361, 0.910); // #9C5CE8
      backAccent  = vec3(0.953, 0.910, 1.000); // #F3E8FF
      backBgTint  = vec3(0.153, 0.067, 0.243); // #27113E
    } else if (isSupreme || (!isTreasure && u_rarity >= 2.5 && u_rarity < 3.5)) {
      backPrimary = vec3(0.851, 0.627, 0.180); // #D9A02E
      backAccent  = vec3(1.000, 0.953, 0.690); // #FFF3B0
      backBgTint  = vec3(0.278, 0.055, 0.055); // #470E0E
    } else if (isChaos || (!isTreasure && u_rarity >= 3.5)) {
      backPrimary = vec3(0.961, 0.969, 1.000); // #F5F7FF
      backAccent  = vec3(0.486, 0.910, 1.000); // #7CE8FF
      backBgTint  = vec3(0.035, 0.027, 0.055); // #09070E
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
    if (scorchEdge > 0.5) col *= 0.45;
    if (u_hitFlash > 0.01) col = mix(col, vec3(1.0, 0.96, 0.86), u_hitFlash * (u_reducedMotion > 0.5 ? 0.45 : 0.85));
    if (u_dim > 0.01) col *= (1.0 - 0.52 * u_dim);
    fragColor = vec4(min(col, vec3(1.0)), cardAlpha);
    return;
  }

  // ================= CARD FRONT: TREASURE NATIVE 96x112 ART vs DEITY FRAME =================
  float borderPx = 6.0;
  bool isFrame = isTreasure
    ? (px.x < 7.0 || px.x >= cardGrid.x - 7.0 || px.y < 7.0 || px.y >= cardGrid.y - 7.0)
    : (px.x < borderPx || px.x >= cardGrid.x - borderPx || px.y < borderPx || px.y >= cardGrid.y - borderPx);
  bool isFooter = (!isTreasure && !isFrame && px.y >= 118.0);
  bool isInnerTrim = (!isTreasure && !isFrame && (px.x == borderPx || px.x == cardGrid.x - borderPx - 1.0 || px.y == borderPx || px.y == 117.0));

  vec3 baseCol = vec3(0.07, 0.08, 0.12);
  float mMetal = 0.0;
  float mHolo = 0.0;
  float mEmissive = 0.0;

  if (isTreasure) {
    // Treasures already carry bespoke handcrafted museum pixel frames + Merit seal in treasures_atlas.png!
    // Sample frame & Merit seal 1:1 with zero distortion, and apply clean interior depth-only parallax!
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
      // Guard sharp silhouette depth jumps so thin foreground edges never bleed 1px stray stripes
      if (abs(candMask.a - rawMask.a) < 0.36) {
        sampleUv = candUv;
      }
    }
    vec2 atlasUv = mix(u_uvRect.xy, u_uvRect.zw, clamp(sampleUv, 0.002, 0.998));
    vec4 colSample = texture(u_atlasTex, atlasUv);
    vec4 maskSample = texture(u_maskTex, atlasUv);
    if (colSample.a < 0.04) discard;

    baseCol = colSample.rgb;
    mMetal = maskSample.r;
    mHolo = maskSample.g;
    mEmissive = isPostnatal ? 0.0 : maskSample.b;

    // Subtle specular bevel on outer 1px edge when tilting non-postnatal treasures
    if (isOuterInk && !unlit && !isPostnatal && edgeHi > 0.01) {
      baseCol = mix(baseCol, slabMetal, clamp(edgeHi * 0.45, 0.0, 0.55));
    }
  } else if (isOuterInk) {
    if (isPostnatal) {
      baseCol = vec3(0.118, 0.180, 0.176); // #1E2E2D dark bronze-jade outline
    } else if (isInnate) {
      baseCol = vec3(0.153, 0.067, 0.243); // #27113E
    } else if (isSupreme) {
      baseCol = vec3(0.278, 0.055, 0.055); // #470E0E
    } else if (isChaos) {
      baseCol = vec3(0.035, 0.027, 0.055); // #09070E
    } else {
      baseCol = vec3(0.05, 0.06, 0.10);
    }
    if (!unlit && edgeHi > 0.01) baseCol = mix(baseCol, slabMetal, clamp(edgeHi * 0.88, 0.0, 0.94));
    if (!unlit && u_activeGlow > 0.05) baseCol = mix(baseCol, vec3(0.98, 0.84, 0.42), u_activeGlow * 0.85);
    else if (u_telegraph > 0.05) baseCol = mix(baseCol, vec3(1.0, 0.28, 0.25), u_telegraph * (0.65 + 0.35 * sin(t * 9.0)));
  } else if (isFrame) {
    bool isInnerLip = (px.x == 5.0 || px.x == cardGrid.x - 6.0 || px.y == 5.0 || px.y == cardGrid.y - 6.0);
    bool isTopLeft = (px.x < 2.5 || px.y < 2.5);
    bool isBotRight = (px.x > cardGrid.x - 3.0 || px.y > cardGrid.y - 3.0);
    bool isClasp = (corner.x < 6.0 && corner.y < 6.0);

    if (isPostnatal) {
      // TIER 1: 后天灵宝 (青铜古玉) — Matte antique bronze & stone-jade, ZERO outer glow
      vec3 cDark = vec3(0.118, 0.180, 0.176);   // #1E2E2D
      vec3 cJade = vec3(0.243, 0.416, 0.396);   // #3E6A65
      vec3 cBronze = vec3(0.549, 0.451, 0.333); // #8C7355
      vec3 cPale = vec3(0.620, 0.796, 0.765);   // #9ECBC3
      vec3 cSheen = vec3(0.769, 0.655, 0.490);  // #C4A77D
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) baseCol = cDark;
        else if (corner.x == 2.0 && corner.y == 2.0) baseCol = cSheen;
        else baseCol = cBronze;
      } else if (isInnerLip) {
        baseCol = cPale; // Crisp stone-jade inner hairline
      } else {
        baseCol = isTopLeft ? mix(cBronze, cSheen, 0.45) : (isBotRight ? mix(cDark, cJade, 0.55) : cJade);
        // Engraved antique bronze cloud-fret pattern (回纹)
        if (mod(px.x + px.y, 4.0) < 1.0) baseCol = mix(baseCol, cBronze, 0.42);
      }
      mMetal = 0.25; mHolo = 0.0; mEmissive = 0.0;
    } else if (isInnate) {
      // TIER 2: 先天灵宝 (紫霄玄光) — Carved royal violet & silver-lavender cloud relief
      vec3 cDeep = vec3(0.153, 0.067, 0.243);   // #27113E
      vec3 cMid = vec3(0.290, 0.137, 0.439);    // #4A2370
      vec3 cMain = vec3(0.612, 0.361, 0.910);   // #9C5CE8
      vec3 cSoft = vec3(0.898, 0.820, 1.000);   // #E5D1FF
      vec3 cPeak = vec3(0.953, 0.910, 1.000);   // #F3E8FF
      float breathe = unlit ? 0.5 : (0.5 + 0.5 * sin(t * 1.9 + (uv.x + uv.y) * 4.5 + u_seed));
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) baseCol = cDeep;
        else if (corner.x >= 2.0 && corner.x <= 3.0 && corner.y >= 2.0 && corner.y <= 3.0) baseCol = cPeak;
        else baseCol = mix(cMid, cMain, 0.65);
      } else if (isInnerLip) {
        baseCol = mix(cMain, cSoft, 0.55);
      } else {
        baseCol = isTopLeft ? mix(cMain, cSoft, 0.35) : (isBotRight ? cMid : mix(cMid, cMain, 0.6));
        if (mod(px.x * 2.0 + px.y, 6.0) < 1.5) baseCol = mix(baseCol, cSoft, 0.28 + 0.22 * breathe);
      }
      mMetal = 0.55; mHolo = 0.45; mEmissive = unlit ? 0.0 : 0.14 * breathe;
    } else if (isSupreme) {
      // TIER 3: 先天至宝 (朱漆曜金) — Heavy vermilion lacquer relief + radiant gold clasps
      vec3 cLac0 = vec3(0.278, 0.055, 0.055);   // #470E0E
      vec3 cLac1 = vec3(0.478, 0.106, 0.106);   // #7A1B1B
      vec3 cGold0 = vec3(0.851, 0.627, 0.180);  // #D9A02E
      vec3 cGold1 = vec3(1.000, 0.820, 0.400);  // #FFD166
      vec3 cPeak = vec3(1.000, 0.953, 0.690);   // #FFF3B0
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) baseCol = cLac0;
        else if (corner.x >= 2.0 && corner.x <= 3.0 && corner.y >= 2.0 && corner.y <= 3.0) baseCol = cPeak;
        else baseCol = cGold1;
      } else if (isInnerLip) {
        baseCol = cGold0;
      } else if (corner.x == 1.0 || corner.y == 1.0) {
        baseCol = isTopLeft ? cGold1 : cGold0;
      } else {
        // Thick vermilion lacquer channel with embossed gold studs
        baseCol = isTopLeft ? cLac1 : cLac0;
        if (mod(px.x + px.y, 8.0) < 2.0 && (px.x == 3.0 || px.x == cardGrid.x - 4.0 || px.y == 3.0 || px.y == cardGrid.y - 4.0)) {
          baseCol = cGold1;
        }
      }
      mMetal = 0.86; mHolo = 0.0; mEmissive = 0.0;
    } else if (isChaos) {
      // TIER 4: 混沌至宝 (归墟鸿蒙) — Abyssal obsidian + sharp star-white hairline + 1px prism rim!
      vec3 cAbyss = vec3(0.035, 0.027, 0.055); // #09070E
      vec3 cVoid  = vec3(0.059, 0.051, 0.094); // #0F0D18
      vec3 cStar  = vec3(0.961, 0.969, 1.000); // #F5F7FF
      float rimPhase = (uv.x * 1.4 - uv.y * 1.1) + (unlit ? 0.15 : t * 0.24) + u_seed;
      vec3 prism1px = chaosEdgePrism(rimPhase);
      if (isInnerLip) {
        // Exact 1px sharp rainbow prism line (never washing the whole card!)
        baseCol = prism1px;
        mEmissive = unlit ? 0.0 : 0.42;
      } else if (isClasp) {
        // Four-point star corner flare breaking the frame visually!
        bool starCross = (corner.x == 2.0 && corner.y <= 4.0) || (corner.y == 2.0 && corner.x <= 4.0);
        if (starCross) {
          baseCol = cStar;
          mEmissive = unlit ? 0.0 : 0.65;
        } else if (corner.x == 3.0 && corner.y == 3.0) {
          baseCol = prism1px;
          mEmissive = unlit ? 0.0 : 0.45;
        } else {
          baseCol = cAbyss;
        }
      } else if (corner.x == 1.0 || corner.y == 1.0) {
        baseCol = mix(cStar, prism1px, 0.35);
      } else {
        baseCol = (mod(px.x + px.y, 5.0) < 1.0) ? cVoid : cAbyss;
      }
      mMetal = 0.45; mHolo = 0.0;
    } else if (u_rarity >= 2.5 && u_rarity < 3.5) {
      // Deity SSR: Burnished antique gold + carved bronze clasps
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) { baseCol = vec3(0.24, 0.14, 0.06); mMetal = 0.55; }
        else if (corner.x >= 2.0 && corner.x <= 3.0 && corner.y >= 2.0 && corner.y <= 3.0) { baseCol = vec3(0.92, 0.75, 0.36); mMetal = 0.85; }
        else { baseCol = vec3(0.52, 0.32, 0.12); mMetal = 0.72; }
      } else if (isInnerLip) { baseCol = vec3(0.28, 0.16, 0.06); mMetal = 0.5; }
      else if (isTopLeft) { baseCol = vec3(0.90, 0.71, 0.31); mMetal = 0.76; }
      else if (isBotRight) { baseCol = vec3(0.40, 0.24, 0.09); mMetal = 0.68; }
      else { baseCol = mix(vec3(0.74, 0.51, 0.18), u_frameColor * 0.76, 0.35); mMetal = 0.76; }
      if (!isClasp && mod(px.x + px.y, 6.0) < 1.0) baseCol *= 0.84;
    } else if (u_rarity >= 3.5) {
      // Deity UR: Primordial obsidian-lacquer inlaid with molten gold
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) { baseCol = vec3(0.14, 0.09, 0.16); mMetal = 0.5; }
        else if (corner.x >= 2.0 && corner.x <= 3.0 && corner.y >= 2.0 && corner.y <= 3.0) { baseCol = vec3(0.96, 0.78, 0.36); mMetal = 0.92; }
        else { baseCol = vec3(0.36, 0.21, 0.14); mMetal = 0.78; }
      } else if (isInnerLip) { baseCol = vec3(0.20, 0.12, 0.16); mMetal = 0.55; }
      else {
        float flow = fract((uv.x + uv.y) * 1.10 - (unlit ? 0.0 : t * 0.24) + u_seed);
        float runeBand = smoothstep(0.42, 0.92, sin(flow * 6.28318 * 2.5) * 0.5 + 0.5);
        vec3 obsidian = vec3(0.13, 0.10, 0.19);
        vec3 moltenGold = isTopLeft ? vec3(0.94, 0.76, 0.34) : (isBotRight ? vec3(0.48, 0.28, 0.11) : vec3(0.84, 0.60, 0.22));
        baseCol = mix(obsidian, moltenGold, 0.42 + 0.58 * runeBand);
        if (mod(px.x + px.y, 6.0) < 1.0) baseCol *= 0.82;
        mMetal = 0.82; mHolo = 0.68 * runeBand; mEmissive = unlit ? 0.0 : 0.24 * runeBand;
      }
    } else {
      // Deity N / R / SR
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) { baseCol = u_frameColor * 0.34; mMetal = 0.5; }
        else if (corner.x >= 2.0 && corner.x <= 3.0 && corner.y >= 2.0 && corner.y <= 3.0) { baseCol = mix(u_frameColor, vec3(1.0, 0.94, 0.78), 0.42); mMetal = 0.92; }
        else { baseCol = u_frameColor * 0.68; mMetal = 0.76; }
      } else if (isInnerLip) { baseCol = u_frameColor * 0.42; mMetal = 0.45; }
      else {
        float bevel = isTopLeft ? 1.16 : (isBotRight ? 0.64 : 0.96);
        baseCol = u_frameColor * bevel;
        if (u_rarity >= 2.0 && mod(px.x + px.y, 6.0) < 1.0) baseCol *= 0.84;
        mMetal = 0.62 + u_rarity * 0.08;
        if (u_rarity >= 2.0) mHolo = 0.54;
      }
    }
  } else if (isInnerTrim) {
    baseCol = isChaos ? vec3(0.04, 0.03, 0.07) : vec3(0.06, 0.07, 0.11);
    mMetal = 0.35;
  } else if (isFooter) {
    float grad = (px.y - 118.0) / 12.0;
    baseCol = isPostnatal
      ? mix(vec3(0.11, 0.16, 0.16), vec3(0.07, 0.10, 0.10), grad)
      : mix(vec3(0.09, 0.11, 0.17), vec3(0.05, 0.06, 0.10), grad);
    if (px.x >= 9.0 && px.x <= 15.0 && px.y >= 121.0 && px.y <= 127.0) {
      baseCol = u_elemColor;
      mEmissive = (unlit || isPostnatal) ? 0.0 : 0.58;
    }
    int maxPips = isTreasure ? 4 : 5;
    for (int i = 0; i < 5; i++) {
      if (i < maxPips && float(i) <= u_rarity) {
        float rx = 98.0 - float(i) * 5.0;
        if (abs(px.x - rx) <= 1.1 && abs(px.y - 124.0) <= 1.1) {
          baseCol = isChaos ? vec3(0.96, 0.97, 1.0) : min(u_frameColor * 1.12, vec3(0.98, 0.86, 0.48));
          mEmissive = (unlit || isPostnatal) ? 0.0 : 0.48;
        }
      }
    }
    mMetal = isPostnatal ? 0.08 : 0.16;
  } else {
    // ================= PORTRAIT INTERIOR WITH 3-LAYER PIXEL RELIEF PARALLAX =================
    const vec2 size = vec2(96.0, 112.0);
    vec2 p = px - borderPx;
    vec2 atlasUv = mix(u_uvRect.xy, u_uvRect.zw, (p + 0.5) / size);
    // Inverse-map the three authored depth bands from nearest to farthest.
    // The old per-pixel displacement split a thin shaft when the same shaft
    // passed in front of a shoulder and the sky. The body stays registered.
    vec2 delta = floor(vec2(-L.x, L.y) * size * (0.022 + 0.010 * u_hover) + 0.5);
    if (!unlit && any(notEqual(delta, vec2(0.0)))) {
      vec2 nearPixel = clamp(p + delta, vec2(0.0), size - 1.0);
      vec2 nearUv = mix(u_uvRect.xy, u_uvRect.zw, (nearPixel + 0.5) / size);
      float front = texture(u_maskTex, nearUv).a;
      float body = texture(u_maskTex, atlasUv).a;
      if (front >= 0.80 || body >= 0.80) {
        // A newly uncovered sliver uses the adjacent non-weapon pixel.
        atlasUv = nearUv;
      } else if (body < 0.35) {
        vec2 farPixel = clamp(p - delta, vec2(0.0), size - 1.0);
        vec2 farUv = mix(u_uvRect.xy, u_uvRect.zw, (farPixel + 0.5) / size);
        if (texture(u_maskTex, farUv).a < 0.35) atlasUv = farUv;
      }
    }
    vec4 colSample = texture(u_atlasTex, atlasUv);
    vec4 maskSample = texture(u_maskTex, atlasUv);

    baseCol = colSample.rgb;
    mMetal = maskSample.r;
    mHolo = maskSample.g;
    mEmissive = isPostnatal ? 0.0 : maskSample.b;

    if (!unlit && (px.y < borderPx + 3.0 || px.x < borderPx + 2.0)) {
      baseCol *= 0.86;
    }

    // Independent 功德 (Merit) corner seal badge (#FCEBA6 warm gold-white + vermilion seal stamp)
    // Clearly visible even when lighting/effects are OFF!
    if (u_merit > 0.5 && px.x >= 87.0 && px.x <= 100.0 && px.y >= 8.0 && px.y <= 21.0) {
      vec2 mp = px - vec2(87.0, 8.0);
      bool sealBorder = (mp.x <= 1.0 || mp.x >= 12.0 || mp.y <= 1.0 || mp.y >= 12.0);
      bool innerStamp = (mp.x == 4.0 || mp.x == 9.0) && (mp.y >= 4.0 && mp.y <= 9.0)
                     || (mp.y == 4.0 || mp.y == 9.0) && (mp.x >= 4.0 && mp.x <= 9.0)
                     || (mp.x == 6.0 && mp.y >= 3.0 && mp.y <= 10.0)
                     || (mp.y == 6.0 && mp.x >= 3.0 && mp.x <= 10.0);
      if (sealBorder) {
        baseCol = vec3(0.988, 0.922, 0.651); // #FCEBA6玄黄瑞气外框
        mEmissive = unlit ? 0.0 : 0.45;
      } else if (innerStamp) {
        baseCol = vec3(0.988, 0.922, 0.651); // #FCEBA6 篆印纹
        mEmissive = unlit ? 0.0 : 0.35;
      } else {
        baseCol = vec3(0.68, 0.14, 0.14); // 朱砂印底
        mEmissive = 0.0;
      }
      mMetal = 0.25; mHolo = 0.0;
    }
  }

  // ================= PHYSICAL MULTI-CHANNEL DYNAMIC LIGHTING =================
  float lum = dot(baseCol, vec3(0.299, 0.587, 0.114));
  vec3 col = baseCol;

  if (!unlit) {
    if (isPostnatal) {
      // 后天灵宝: Matte antique patina, NO ambient glow; crisp brief cold-jade flash ONLY on hover/select!
      float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.16, -0.10, 0.10);
      col *= tiltShade;
      if (u_hover > 0.05) {
        float coldPos = mod(t * 1.45, 2.2) * 1.15 - 0.85;
        float coldBand = 1.0 - smoothstep(0.0, 0.065, abs(dot(uv - 0.5, vec2(0.75, 0.66)) - coldPos));
        coldBand = floor(coldBand * 2.0 + 0.5) / 2.0;
        col += vec3(0.620, 0.796, 0.765) * coldBand * u_hover * (0.20 + 0.24 * mMetal);
      }
    } else if (isInnate) {
      // 先天灵宝: Breathing silver-violet cloud aura + brushed metallic micro-grain + warm jade diffuse + sparse 1-2px mystic dust
      float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.20, -0.12, 0.13);
      col *= mix(tiltShade, 1.0, mEmissive);
      float breath = 0.5 + 0.5 * sin(t * 2.0 + u_seed);
      // Warm translucent jade-amethyst subsurface wrap diffuse on holo/jade zones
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
      // Sparse 1-2px silver-violet dust motes drifting upward
      float dustCell = hash21(floor(px * 0.5) + vec2(0.0, floor(t * 1.5)));
      if (dustCell > 0.992 && (isFrame || mHolo > 0.35)) {
        col = mix(col, vec3(0.953, 0.910, 1.000), 0.55 * breath);
      }
      if (mEmissive > 0.10) col += baseCol * mEmissive * (0.18 + 0.10 * breath);
    } else if (isSupreme) {
      // 先天至宝: Sculpted relief + brushed gold micro-grain + warm jade diffuse + ~3.5s periodic platinum sweep + gold embers!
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
      // 3.5-second rhythmic platinum-white diagonal sheen sweep
      float cyc = fract(t / 3.5 + u_seed * 0.31);
      float sweepX = -0.85 + cyc * 2.6;
      float sweepBand = 1.0 - smoothstep(0.0, 0.075, abs(dot(uv - 0.5, vec2(0.72, 0.69)) - sweepX + L.x * 0.25));
      sweepBand = floor(sweepBand * 3.0 + 0.5) / 3.0;
      float swW = (isFrame ? 0.34 : (0.06 + 0.36 * mMetal));
      col += vec3(1.000, 0.965, 0.820) * sweepBand * swW;
      // Sparse gold embers on metal/frame
      float emb = hash21(px + vec2(floor(u_seed * 13.0), floor(t * 2.5)));
      if (emb > 0.992 && (isFrame || mMetal > 0.65)) {
        col += vec3(1.000, 0.820, 0.400) * 0.72;
      }
      if (mEmissive > 0.12) col += baseCol * mEmissive * 0.26;
    } else if (isChaos) {
      // 混沌至宝: Crisp abyssal contrast + star-white brushed glint + selective 1px prism + 4-corner breathing star flares!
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
      // Four-corner breaking-frame breathing 4-point star flares (混沌至宝四角破框星芒呼吸星闪)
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
      // Sparse sharp star-white micro-twinkles
      float hs = hash21(px + floor(u_seed * 19.0));
      if (hs > 0.986 && (isFrame || mHolo > 0.45 || mEmissive > 0.45)) {
        float tw = pow(max(0.0, sin(t * 3.4 + hs * 50.0)), 8.0);
        col += vec3(0.961, 0.969, 1.000) * tw * 0.92;
      }
      if (mEmissive > 0.12) col += baseCol * mEmissive * 0.30;
    } else {
      // Deity Cards (Refined metallic micro-grain + warm jade diffuse + holo crystal)
      float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.22, -0.14, 0.15);
      col *= mix(tiltShade, 1.0, mEmissive);

      // Warm translucent jade diffuse wrap on jade/pearl/dharma regions (skin/cloth stays 0!)
      if (mHolo > 0.25 && mMetal < 0.35 && u_rarity >= 1.0) {
        float jadeWrap = clamp(0.52 + dot(uv - 0.5, vec2(-L.x * 0.85, -L.y * 0.85)), 0.0, 1.0);
        col += mix(vec3(0.84, 0.96, 0.92), u_elemColor, 0.28) * jadeWrap * mHolo * (0.07 + 0.02 * u_rarity);
      }

      float glareDist = dot(uv - 0.5, vec2(0.64, 0.77)) + L.x * 0.44 + L.y * 0.34 - sin(t * 0.55 + u_seed) * 0.08;
      float glareBand = 1.0 - smoothstep(0.0, 0.082 + 0.032 * u_hover, abs(glareDist));
      glareBand = floor(glareBand * 3.0 + 0.5) / 3.0;
      float glareWeight = 0.025 + mMetal * 0.24 + (isFrame ? 0.12 : 0.0);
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
        if (u_rarity >= 3.0) {
          float vc = voronoiCrystal(uv * 3.6 + L * 0.45 + vec2(t * 0.035, -t * 0.025));
          vSpark = pow(1.0 - smoothstep(0.0, 0.15, vc), 3.2) * (u_rarity >= 4.0 ? 0.52 : 0.28);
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
          col += slabMetal * edgeHi * rimSweep * 0.34;
        }
        if (edgeLo > 0.01) col *= (1.0 - edgeLo * 0.24);
      }

      if (isFrame && u_rarity >= 2.5 && u_rarity < 3.5) {
        vec3 knee = vec3(0.84, 0.70, 0.40);
        vec3 over = max(col - knee, vec3(0.0));
        col = min(col, knee) + over / (1.0 + over * 2.6);
      }

      if (u_rarity >= 3.0 && (isFrame || holoMask > 0.45 || mMetal > 0.72)) {
        float hs = hash21(px + floor(u_seed * 17.0));
        float thresh = u_rarity >= 4.0 ? 0.974 : 0.988;
        if (hs > thresh) {
          float tw = pow(max(0.0, sin(t * 3.0 + hs * 64.0 + L.x * 3.2)), 8.0);
          col += vec3(1.0, 0.94, 0.74) * tw * 0.85;
        }
      }
    }
  }

  if (u_stageLight.r > 0.0 && !unlit && !isTreasure && !isOuterInk) {
    vec3 light = u_stageLight.rgb;
    float side = clamp(-v_extrude.x * 26.3, -1.0, 1.0);
    float facing = (uv.x * 2.0 - 1.0) * side;
    float top = 1.0 - uv.y;
    float foot = smoothstep(0.72, 1.0, uv.y);
    if (isFrame) {
      float bevel = min(corner.x, corner.y);
      float key = corner.y <= corner.x ? top : 0.38 + 0.62 * facing;
      float ridge = bevel <= 2.0 ? 0.54 : (bevel == 5.0 ? 0.20 : 0.04);
      col *= 1.0 - 0.29 * max(-key, 0.0) - 0.18 * foot;
      col += light * (ridge * max(key, 0.0) + foot * (bevel == 2.0 ? 0.42 : 0.12));
    } else if (!isFooter) {
      // Sparse sky and floor bounce on engraved metal. Cloth, skin and the
      // portrait background retain their authored colour.
      float spec = max(mMetal, mHolo * 0.45) * (1.0 - mEmissive);
      col += light * spec * (0.065 * top * (1.0 + facing) + foot * 0.16);
    }
  }
  if (!unlit && u_reducedMotion < 0.5 && u_engraving > 0.0 && u_engraving < 1.0 && !isOuterInk) {
    // The crest is measured in portrait texels. A jade reflection follows
    // the gold edge. Dark ink and skin receive almost no added light.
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
    vec3 gold = vec3(1.0, 0.63, 0.16);
    vec3 jade = vec3(0.23, 0.94, 0.83);
    vec3 foil = mix(gold, jade, clamp(jewel - 0.35 * metal, 0.0, 1.0));
    vec3 reflection = foil * (0.69 * line + 0.34 * glint) + jade * (0.18 * rim + 0.12 * tail);
    reflection += vec3(1.0, 0.93, 0.67) * line * polish * 0.37;
    col += reflection * response * max(vec3(0.0), vec3(1.0) - col * 0.67);
    // A fixed sparse star lattice follows the leading edge, without
    // frame-dependent flicker or particles over the rest of the portrait.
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

  // Array Anchor golden celestial rune border flow!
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
  if (u_dim > 0.01) col *= (1.0 - 0.52 * u_dim);

  fragColor = vec4(min(col, vec3(1.0)), cardAlpha);
}
`;

/** 4. Foil Booster Pack / Treasure Reliquary 3-Stage Tear Shader */
export const PACK_FS = `#version 300 es
precision highp float;
in vec2 v_localUv;
in float v_facing;
in float v_spinEdge;

uniform sampler2D u_packTex;
uniform sampler2D u_packMaskTex;
uniform float u_time;
uniform float u_tier;
uniform bool u_vault;
uniform bool u_reducedMotion;
uniform float u_rip;
uniform float u_dissolve;
uniform vec2 u_tilt;
uniform vec3 u_glowCol;
out vec4 fragColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoiseP(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

vec3 hueRot(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  float ca = cos(a);
  return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
}

void main() {
  vec2 grid = vec2(64.0, 92.0);
  vec2 px = floor(v_localUv * grid);
  vec2 uv = (px + 0.5) / grid;

  float tearY = u_vault ? 14.5 : 14.5 + sin(px.x * 0.45) * 1.1;
  // Carry the last 24-pixel curl beyond the right edge on release.
  float ripX = u_rip * 72.0 + 17.0 * smoothstep(0.72, 1.0, u_rip);
  vec2 sampleUv = uv;
  bool gap = false;
  if (u_vault && px.y < tearY) {
    // Unlock the braid, then lift the rigid lid as one solid piece.
    float lift = smoothstep(0.46, 0.97, u_rip);
    sampleUv.y += floor(lift * (u_reducedMotion ? 2.0 : 7.0)) / grid.y;
    if (sampleUv.y < 0.0) discard;
    gap = sampleUv.y > 15.0 / grid.y;
    if (gap && (px.x < 4.0 || px.x > 60.0)) discard;
  } else if (!u_vault && px.y < tearY && px.x < ripX) {
    float peel = clamp((ripX - px.x) / 28.0, 0.0, 1.0);
    sampleUv.y += peel * 0.14;
    sampleUv.x -= peel * 0.05;
    if (sampleUv.y > tearY / grid.y || peel > 0.85) discard;
  }

  vec4 c = texture(u_packTex, sampleUv);
  if (gap) c = vec4(u_glowCol * (0.2 + 0.7 * smoothstep(7.0,14.0,px.y)), 1.0);
  if (c.a < 0.05) discard;
  vec4 m = texture(u_packMaskTex, sampleUv);

  float t = u_reducedMotion ? 0.0 : u_time;
  float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  if (!u_reducedMotion) {
    vec2 L = u_tilt / 0.35;
    float period = 4.6 - u_tier * 0.8;
    float sweepPos = mod(t, period) / period * 164.0 - 26.0 + L.x * 27.0 - L.y * 12.0;
    float dist = abs(px.x + px.y * 0.55 - sweepPos);
    float glint = 1.0 - smoothstep(0.4, 2.3 + u_tier * 0.5, dist);
    float band = 1.0 - smoothstep(0.0, 10.0, dist);
    float spec = (glint * 0.33 + band * 0.25) * (0.08 + 0.92 * m.r + 0.52 * m.g);
    c.rgb = mix(c.rgb, vec3(1.0, 0.98, 0.9), spec);
    if (m.g > 0.28) {
      float angle = (px.x + px.y) * 0.09 + t * 1.45 + L.x * 3.0;
      vec3 prism = hueRot(c.rgb, angle);
      c.rgb = mix(c.rgb, prism, (0.1 + u_tier * 0.15) * m.g * smoothstep(0.25, 0.75, lum));
      c.rgb += m.g * vec3(0.17, 0.11, 0.08) * max(0.0, sin(angle * 1.7));
    }
    if (u_tier >= 1.5) {
      float seed = hash(px);
      if (seed > 0.979 && (m.r > 0.4 || m.g > 0.4)) {
        float tw = pow(max(0.0,sin(t * 3.2 + 700.0 * seed)), 9.0);
        c.rgb = mix(c.rgb, vec3(1.0, 0.98, 0.86), tw);
      }
    }
    c.rgb += vec3(0.28, 0.22, 0.1) * m.b * max(0.0, sin(t * 2.14 - px.x * 0.17));
  }

  float seamDist = abs(px.y - tearY);
  if (u_rip > 0.02 && px.x < ripX + 6.0 && seamDist < 3.5 + u_rip * 6.0) {
    float k = 1.0 - seamDist / (3.5 + u_rip * 6.0);
    float open = clamp(k * (0.65 + u_rip * 0.55), 0.0, 1.0);
    if (u_vault) open *= 0.75 + 0.25 * max(0.0, 1.0 - abs(px.x-32.0)/25.0);
    c.rgb = mix(c.rgb, mix(u_glowCol, vec3(1.0), k * 0.7), open * (u_reducedMotion ? 0.42 : 1.0));
  }

  if (u_rip > 0.55) {
    float burst = (u_rip - 0.55) / 0.45;
    float dCenter = length((uv - vec2(0.5, u_vault ? 0.5 : 0.42)) * vec2(1.0, 1.3));
    float crack = 1.0 - smoothstep(0.0, max(0.001, 0.45 * burst), dCenter);
    c.rgb = mix(c.rgb, vec3(1.0, 0.96, 0.8), crack * (u_reducedMotion ? 0.25 : 0.78));
  }

  if (u_dissolve > 0.01) {
    float n = vnoiseP(uv * 3.8 + vec2(u_tier * 3.1, 1.7));
    float radial = length((uv - vec2(0.5, 0.42)) * vec2(1.0, 1.25));
    float field = radial * 0.65 + n * 0.35;
    float cut = u_dissolve * 1.12 - 0.04;
    if (field < cut) discard;
    if (field < cut + 0.055) c.rgb = vec3(1.0, 0.96, 0.78);
    else if (field < cut + 0.115) c.rgb = mix(u_glowCol, vec3(1.0, 0.65, 0.25), 0.5);
  }

  fragColor = vec4(c.rgb, c.a * (1.0 - 0.0 * v_spinEdge));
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
  ivec2 origin=ivec2(v_params.zw+.5);
  ivec2 sampleAt=ivec2(floor(vec2(uv.x,y)*vec2(96.,112.)));
  vec3 portrait=texelFetch(u_portraits,origin+sampleAt,0).rgb;
  float edge=smoothstep(.415,.475,distance);
  float core=1.-smoothstep(.12,.26,uv.y);
  float fleck=smoothstep(.78,1.,grain)*smoothstep(.66,.85,gloss);
  float strength=fade*v_color.a*gloss*(.78+grain*.43+.15*line);
  vec3 tint=v_color.rgb*(.57+.57*edge+core*.15)+portrait*.81;
  tint+=mix(v_color.rgb,vec3(1.),.38)*fleck*.8;
  fragColor=vec4(tint*strength,strength*.24);
}
`;

export const FX_BATCH_FS = `#version 300 es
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

  if (mode >= 8.5) {
    ${BATTLE_STROKE_GLSL}
  } else if (mode < 0.5) {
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
