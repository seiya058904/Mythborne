/**
 * All WebGL2 GLSL 300 es Shaders for Mythborne.
 * Credits & Provenance (documented in THIRD_PARTY_LICENSES.md):
 * - Screen-space Shockwave Spatial Refraction, Chromatic Fresnel Distortion & Radial Blur:
 *   ported & upgraded to GLSL 300 es from OpenDuelyst (CC0-1.0) ShockwaveFragment.glsl,
 *   Distortion.glsl, Refraction.glsl, Fresnel.glsl, RadialBlurFragment.glsl, VoronoiPrismaticFragment.glsl.
 * - 3D-Tilt Perspective Card Projection, Pixel-Quantized Glare/Lattice, 3-Stage Pack Tear &
 *   Hard-Pixel Instanced VFX concepts inspired by MythRip (principles re-engineered natively with
 *   4-channel physical Material Masks for selective metallic/holo/emissive/parallax separation).
 */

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

/** 1. Bayer-Dithered Mythic Ink / Celestial Aurora Backdrop (Title, Pack Altar, Collection) */
export const BACKDROP_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_glowPos;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_glowCol;
uniform float u_glowAmt;
uniform vec2 u_parallax;
uniform float u_detail;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    s += a * vnoise(p);
    p = p * 2.02 + vec2(3.1, 1.7);
    a *= 0.5;
  }
  return s;
}

float bayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  int idx = int(q.x) + int(q.y) * 4;
  const float M[16] = float[16](
    0.0, 8.0, 2.0, 10.0,
    12.0, 4.0, 14.0, 6.0,
    3.0, 11.0, 1.0, 9.0,
    15.0, 7.0, 13.0, 5.0
  );
  return (M[idx] + 0.5) / 16.0;
}

void main() {
  float pxScale = max(2.0, floor(u_res.y / 320.0));
  vec2 px = floor((v_uv * u_res) / pxScale);
  vec2 gridRes = u_res / pxScale;
  vec2 uv = (px + u_parallax * 14.0) / gridRes.y;
  float t = u_time;

  float v;
  if (u_detail > 0.5) {
    vec2 p = uv * 1.75;
    vec2 q = vec2(fbm(p + vec2(0.0, t * 0.025)), fbm(p + vec2(5.2, 1.3) - vec2(t * 0.02, 0.0)));
    v = fbm(p + 2.1 * q + vec2(t * 0.015, -t * 0.01));
    v = smoothstep(0.22, 0.86, v);
  } else {
    v = vnoise(uv * 2.4 + t * 0.03);
  }

  vec2 uvTop = vec2(v_uv.x, 1.0 - v_uv.y);
  vec2 g = (uvTop - u_glowPos) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
  float light = exp(-dot(g, g) * 3.0) * u_glowAmt;

  vec2 vc = v_uv - 0.5;
  float vig = smoothstep(0.92, 0.22, length(vc * vec2(1.0, 1.18)));
  float lum = clamp(v * 0.58 * vig + light * 0.65, 0.0, 1.0);
  float q = floor(lum * 6.0 + bayer4(px)) / 6.0;
  vec3 col = q < 0.5 ? mix(u_c0, u_c1, q * 2.0) : mix(u_c1, u_c2, (q - 0.5) * 2.0);
  float lq = floor(light * 5.0 + bayer4(px + 2.0)) / 5.0;
  col += u_glowCol * lq * 0.24;

  // Subtle drifting golden dust specks in dark ink sky
  float starHash = hash(floor(px * 0.5));
  if (starHash > 0.9965) {
    float tw = pow(max(0.0, sin(t * 2.1 + starHash * 90.0)), 6.0);
    col += u_glowCol * tw * 0.65 * vig;
  }

  fragColor = vec4(col, 1.0);
}
`;

/** 2. Textured Crisp Nearest-Neighbor Sprite & Scene Layer Shader */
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
out vec4 fragColor;

void main() {
  vec4 c = texture(u_tex, v_uv);
  if (c.a < 0.01) discard;
  c *= u_tint;
  c.rgb = mix(c.rgb, vec3(1.0, 0.98, 0.9), u_flash);
  fragColor = c;
}
`;

/**
 * 3. Flagship 3D-Tilting Collectible Deity Card Shader
 * Features:
 * - Real 3D perspective vertex projection (tiltX, tiltY, 180-deg flip, depth pop-out)
 * - 3D metallic edge thickness / bevel highlight catching light along tilted & mid-flip perimeter
 * - Per-pixel 4-channel physical material separation:
 *     R = Metallic Gold/Silver Foil (anisotropic brushed rings + sharp directional specular)
 *     G = Smooth Mythic Prism Iridescence (gold/amber/jade-cyan) + Voronoi Crystal (strict G-mask)
 *     B = Self-luminous Emissive Runes / Divine Eyes / Flame Aura (unaffected by dark shadow)
 *     A = Relief Height Map -> true interior UV parallax shift as card tilts!
 * - 5 Distinct Rarity Frame Treatments (Bronze -> Cold Jade -> Violet Immortal -> Burnished Antique Gold -> Primordial Obsidian-Gold)
 * - Rarity-reactive Card Back (rotating Bagua rune ring, Taiji shimmer, corner filigree)
 * - Smooth cohesive low-frequency organic burn-wipe dissolve (zero TV-snow speckles)
 * - Clean u_noLight pixel-inspection switch preserving u_rarity, u_alpha ghosts, u_danger hazard rim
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
out vec2 v_localUv;     // 0..1 across full card
out float v_facing;     // >0 front, <0 back
out float v_spinEdge;   // abs(sin(u_flip)) peaks near 90-deg edge-on spin

void main() {
  float scale = 1.0 + u_lift * 0.08;
  vec2 p2 = a_quad * u_size * scale;

  // Z roll (card drag inertia / attack lunge swing)
  float cr = cos(u_roll);
  float sr = sin(u_roll);
  p2 = vec2(p2.x * cr - p2.y * sr, p2.x * sr + p2.y * cr);

  vec3 p = vec3(p2, 0.0);

  // Rotate around Y (tilt.x + flip)
  float ay = u_tilt.x + u_flip;
  float cy = cos(ay);
  float sy = sin(ay);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);

  // Rotate around X (tilt.y)
  float ax = u_tilt.y;
  float cx = cos(ax);
  float sx = sin(ax);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);

  float persp = max(780.0, u_size.x * 4.4);
  vec2 proj = p.xy * (persp / max(persp - p.z, 60.0));
  vec2 screen = u_pos + proj;
  vec2 ndc = (screen / u_res) * 2.0 - 1.0;
  ndc.y = -ndc.y;

  v_localUv = a_quad + 0.5;
  v_facing = cos(ay);
  v_spinEdge = abs(sin(u_flip));
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

export const CARD_FS = `#version 300 es
precision highp float;
in vec2 v_localUv;
in float v_facing;
in float v_spinEdge;

uniform sampler2D u_atlasTex;
uniform sampler2D u_maskTex;
uniform sampler2D u_backTex;
uniform sampler2D u_backMaskTex;

uniform vec4 u_uvRect;       // Portrait rect in cards_atlas
uniform float u_rarity;      // 0..4
uniform float u_time;
uniform vec2 u_tilt;
uniform float u_hover;
uniform float u_seed;
uniform float u_hitFlash;
uniform float u_activeGlow;
uniform float u_telegraph;
uniform float u_dim;
uniform float u_dissolve;    // 0..1 vanish dissolve
uniform float u_reducedMotion;
uniform vec3 u_frameColor;   // Primary rarity border hue
uniform vec3 u_elemColor;    // Five-element corner jewel hue
uniform float u_noLight;     // 1.0 disables holo/glare/sparkle/animated runes while preserving u_rarity
uniform float u_alpha;       // 0..1 translucency for afterimage dash ghosts
uniform float u_danger;      // 0..1 pulsing crimson-gold hazard warning rim for boss-telegraphed slot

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

// Curated Mythic Honghuang Prism: imperial gold -> warm amber -> celestial jade -> dao cyan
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

// Physical 3D metallic edge tint per rarity tier
vec3 edgeMetalTint(float rarity) {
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

  // Snap UV to crisp logical card pixel grid (108 x 136) for authentic pixel-art texture!
  vec2 cardGrid = vec2(108.0, 136.0);
  vec2 px = floor(v_localUv * cardGrid);
  vec2 uv = (px + 0.5) / cardGrid;

  // Rounded pixel corners (cut 2px diagonal notch)
  vec2 corner = min(px, cardGrid - 1.0 - px);
  if (corner.x + corner.y < 2.0) discard;

  // Smooth cohesive low-frequency organic burn-wipe (bottom-to-top + soft radial contour, zero confetti!)
  float scorchEdge = 0.0;
  if (u_dissolve > 0.005) {
    float n = fbm2(uv * vec2(3.2, 3.8) + vec2(u_seed * 1.73, u_seed * 0.91));
    float radial = 1.0 - clamp(length((uv - vec2(0.5, 0.44)) * vec2(1.0, 1.15)) * 0.85, 0.0, 1.0);
    float burnField = (1.0 - uv.y) * 0.58 + radial * 0.14 + n * 0.28;
    float thresh = u_dissolve * 1.12 - 0.04;
    if (burnField < thresh) discard;
    if (burnField < thresh + 0.042) {
      // Crisp molten-gold leading ember edge
      fragColor = vec4(vec3(1.0, 0.92, 0.56), cardAlpha);
      return;
    }
    if (burnField < thresh + 0.095) {
      // Secondary burnt-amber ember glow band
      vec3 emberCol = mix(vec3(0.92, 0.38, 0.12), u_frameColor, 0.30);
      fragColor = vec4(emberCol, cardAlpha);
      return;
    }
    if (burnField < thresh + 0.138) {
      scorchEdge = 1.0;
    }
  }

  bool unlit = (u_noLight > 0.5);
  vec2 L = unlit ? vec2(0.0) : clamp(u_tilt / 0.36, vec2(-1.4), vec2(1.4));
  float t = unlit ? 0.0 : u_time * (u_reducedMotion > 0.5 ? 0.35 : 1.0);
  float phase = u_seed + t * 0.22 + L.x * 1.45 - L.y * 0.95;

  // Precompute physical 3D metallic edge thickness / bevel highlight from tilt + mid-flip spin
  bool isOuterInk = (corner.x < 1.0 || corner.y < 1.0);
  float edgeHi = 0.0;
  float edgeLo = 0.0;
  if (!unlit) {
    float spin = v_spinEdge;
    float tL = clamp(-L.x, 0.0, 1.25);
    float tR = clamp( L.x, 0.0, 1.25);
    float tT = clamp(-L.y, 0.0, 1.25);
    float tB = clamp( L.y, 0.0, 1.25);
    if (px.x < 2.5) {
      edgeHi = max(edgeHi, tR * 0.65 + spin * 0.90);
      edgeLo = max(edgeLo, tL * 0.26);
    }
    if (px.x >= cardGrid.x - 2.5) {
      edgeHi = max(edgeHi, tL * 0.65 + spin * 0.90);
      edgeLo = max(edgeLo, tR * 0.26);
    }
    if (px.y < 2.5) {
      edgeHi = max(edgeHi, tB * 0.58 + spin * 0.35);
      edgeLo = max(edgeLo, tT * 0.22);
    }
    if (px.y >= cardGrid.y - 2.5) {
      edgeHi = max(edgeHi, tT * 0.58 + spin * 0.35);
      edgeLo = max(edgeLo, tB * 0.22);
    }
  }
  vec3 slabMetal = edgeMetalTint(u_rarity);

  // ================= RARITY-REACTIVE CARD BACK (flipped past 90 deg) =================
  if (v_facing < 0.0) {
    vec2 buv = vec2(1.0 - uv.x, uv.y);
    vec4 bc = texture(u_backTex, buv);
    vec4 bm = texture(u_backMaskTex, buv);
    float lumB = dot(bc.rgb, vec3(0.299, 0.587, 0.114));

    // Rarity tier palettes: Bronze / Cold Jade / Violet Immortal / Antique Gold / Primordial Chaos-Gold
    vec3 backPrimary = vec3(0.76, 0.56, 0.36);
    vec3 backAccent  = vec3(0.92, 0.78, 0.56);
    vec3 backBgTint  = vec3(0.08, 0.09, 0.12);
    if (u_rarity >= 0.5 && u_rarity < 1.5) {
      backPrimary = vec3(0.32, 0.86, 0.72);
      backAccent  = vec3(0.72, 0.98, 0.92);
      backBgTint  = vec3(0.04, 0.12, 0.14);
    } else if (u_rarity >= 1.5 && u_rarity < 2.5) {
      backPrimary = vec3(0.74, 0.48, 0.98);
      backAccent  = vec3(0.94, 0.80, 1.00);
      backBgTint  = vec3(0.11, 0.06, 0.18);
    } else if (u_rarity >= 2.5 && u_rarity < 3.5) {
      backPrimary = vec3(0.90, 0.68, 0.26);
      backAccent  = vec3(1.00, 0.88, 0.50);
      backBgTint  = vec3(0.12, 0.09, 0.05);
    } else if (u_rarity >= 3.5) {
      backPrimary = vec3(0.96, 0.72, 0.26);
      backAccent  = vec3(1.00, 0.46, 0.38);
      backBgTint  = vec3(0.14, 0.05, 0.10);
    }

    vec3 col = bc.rgb;
    if (isOuterInk) {
      col = mix(vec3(0.05, 0.06, 0.10), slabMetal, clamp(edgeHi * 0.82, 0.0, 0.92));
    } else {
      // Subtle atmospheric lacquer shift by rarity tier
      float isBg = (1.0 - smoothstep(0.15, 0.4, bm.r)) * (1.0 - smoothstep(0.15, 0.4, bm.g)) * (1.0 - smoothstep(0.15, 0.4, bm.b));
      col = mix(col, mix(col, backBgTint * (0.75 + lumB * 1.4), 0.55), isBg);

      // Re-color bronze/gold outer filigree, corner diamonds & Bagua astrolabe to rarity tier
      if (bm.r > 0.32) {
        vec3 tintedMetal = backPrimary * (0.36 + lumB * 1.24);
        col = mix(col, tintedMetal, 0.82);
        // Corner filigree highlights
        if (corner.x < 22.0 && corner.y < 22.0) {
          col = mix(col, backAccent * (0.45 + lumB * 0.95), 0.38);
        }
      }

      // Rotating procedural Bagua rune ring around central astrolabe
      vec2 bd = (buv - 0.5) * vec2(1.0, 1.18);
      float br = length(bd);
      float bang = atan(bd.y, bd.x) + (unlit ? 0.0 : t * (0.28 + u_rarity * 0.12));
      if (abs(br - 0.325) < 0.022) {
        float seg = step(0.24, cos(bang * 8.0));
        float runeGlow = seg * (0.16 + u_rarity * 0.13) * (unlit ? 0.55 : (0.78 + 0.22 * sin(t * 3.2 + bang * 2.0)));
        col += mix(backPrimary, backAccent, 0.5) * runeGlow;
      }

      // Central Taiji shimmer reactive to rarity
      if (bm.g > 0.35 || bm.b > 0.25) {
        float taijiWave = unlit ? 0.5 : (0.5 + 0.5 * sin(t * 2.8 + buv.y * 6.5 + L.x * 2.5));
        vec3 taijiCol = mix(backPrimary, backAccent, taijiWave);
        col = mix(col, col * 0.48 + taijiCol * (0.52 + lumB * 0.55), 0.55 + u_rarity * 0.06);
        if (!unlit && u_rarity >= 3.0) {
          float vc = voronoiCrystal(buv * 4.2 + L * 0.4 + vec2(t * 0.04, -t * 0.03));
          float spark = pow(1.0 - smoothstep(0.0, 0.16, vc), 3.0) * (u_rarity >= 4.0 ? 0.48 : 0.26);
          col += backAccent * spark;
        }
      }

      if (!unlit) {
        // Directional metallic foil sheen across card back
        float sheen = 1.0 - smoothstep(0.0, 0.12, abs(dot(buv - 0.5, vec2(0.65, 0.76)) - L.x * 0.42 + L.y * 0.35));
        sheen = floor(sheen * 3.0 + 0.5) / 3.0;
        col += mix(backAccent, vec3(1.0, 0.95, 0.80), 0.5) * sheen * (0.09 + 0.42 * bm.r);

        // Primordial Chaos-Gold flowing rim aura on UR back
        if (u_rarity >= 3.5 && (px.x < 7.0 || px.x >= cardGrid.x - 7.0 || px.y < 7.0 || px.y >= cardGrid.y - 7.0)) {
          float flow = fract((buv.x + buv.y) * 1.15 - t * 0.28 + u_seed);
          float band = smoothstep(0.45, 0.92, sin(flow * 6.28318 * 2.0) * 0.5 + 0.5);
          col += mix(backPrimary, backAccent, band) * band * 0.26;
        }

        // 3D metallic edge bevel thickness catchlight on back perimeter
        if (edgeHi > 0.01) {
          float rimSpec = 0.58 + 0.42 * sin((buv.x + buv.y) * 5.0 - L.x * 3.0);
          col += slabMetal * edgeHi * rimSpec * 0.36;
        }
        if (edgeLo > 0.01) {
          col *= (1.0 - edgeLo * 0.24);
        }
      }
    }

    if (scorchEdge > 0.5) col *= 0.45;
    if (u_hitFlash > 0.01) {
      col = mix(col, vec3(1.0, 0.96, 0.86), u_hitFlash * (u_reducedMotion > 0.5 ? 0.45 : 0.85));
    }
    if (u_dim > 0.01) col *= (1.0 - 0.52 * u_dim);
    fragColor = vec4(min(col, vec3(1.0)), cardAlpha);
    return;
  }

  // ================= CARD FRONT: BORDER vs PORTRAIT WINDOW =================
  float borderPx = 6.0;
  bool isFrame = (px.x < borderPx || px.x >= cardGrid.x - borderPx || px.y < borderPx || px.y >= cardGrid.y - borderPx);

  // Portrait interior occupies x: [6..102] (96px), y: [6..118] (112px); bottom footer bar: y: [118..130] (12px)
  bool isFooter = (!isFrame && px.y >= 118.0);
  bool isInnerTrim = (!isFrame && (px.x == borderPx || px.x == cardGrid.x - borderPx - 1.0 || px.y == borderPx || px.y == 117.0));

  vec3 baseCol = vec3(0.08, 0.1, 0.16);
  float mMetal = 0.0;
  float mHolo = 0.0;
  float mEmissive = 0.0;

  if (isOuterInk) {
    baseCol = vec3(0.05, 0.06, 0.10);
    if (!unlit && edgeHi > 0.01) {
      baseCol = mix(baseCol, slabMetal, clamp(edgeHi * 0.88, 0.0, 0.94));
    }
    if (!unlit && u_activeGlow > 0.05) {
      baseCol = mix(baseCol, vec3(0.98, 0.84, 0.42), u_activeGlow * 0.85);
    } else if (u_telegraph > 0.05) {
      baseCol = mix(baseCol, vec3(1.0, 0.28, 0.25), u_telegraph * (0.65 + 0.35 * sin(t * 9.0)));
    }
  } else if (isFrame) {
    bool isInnerLip = (px.x == 5.0 || px.x == cardGrid.x - 6.0 || px.y == 5.0 || px.y == cardGrid.y - 6.0);
    bool isTopLeft = (px.x < 2.5 || px.y < 2.5);
    bool isBotRight = (px.x > cardGrid.x - 3.0 || px.y > cardGrid.y - 3.0);
    bool isClasp = (corner.x < 6.0 && corner.y < 6.0);

    if (u_rarity >= 2.5 && u_rarity < 3.5) {
      // SSR (rarity 3): Warm burnished antique gold + carved dark bronze corner shading (ZERO lemon-yellow blowout!)
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) {
          baseCol = vec3(0.24, 0.14, 0.06); // Carved bronze recessed clasp groove
          mMetal = 0.55;
        } else if (corner.x >= 2.0 && corner.x <= 3.0 && corner.y >= 2.0 && corner.y <= 3.0) {
          baseCol = vec3(0.92, 0.75, 0.36); // Sharp antique champagne-gold rivet highlight
          mMetal = 0.85;
        } else {
          baseCol = vec3(0.52, 0.32, 0.12); // Carved burnished bronze clasp body
          mMetal = 0.72;
        }
      } else if (isInnerLip) {
        baseCol = vec3(0.28, 0.16, 0.06);
        mMetal = 0.5;
      } else if (isTopLeft) {
        baseCol = vec3(0.90, 0.71, 0.31);
        mMetal = 0.76;
      } else if (isBotRight) {
        baseCol = vec3(0.40, 0.24, 0.09);
        mMetal = 0.68;
      } else {
        baseCol = mix(vec3(0.74, 0.51, 0.18), u_frameColor * 0.76, 0.35);
        mMetal = 0.76;
      }
      if (!isClasp && mod(px.x + px.y, 6.0) < 1.0) {
        baseCol *= 0.84;
      }
      // Keep SSR frame pure antique gold/bronze (zero rainbow holo wash!)
      mHolo = 0.0;
    } else if (u_rarity >= 3.5) {
      // UR (rarity 4): Primordial obsidian-lacquer inlaid with burnished molten gold & subtle Dao prism rim
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) {
          baseCol = vec3(0.14, 0.09, 0.16);
          mMetal = 0.5;
        } else if (corner.x >= 2.0 && corner.x <= 3.0 && corner.y >= 2.0 && corner.y <= 3.0) {
          baseCol = vec3(0.96, 0.78, 0.36);
          mMetal = 0.92;
        } else {
          baseCol = vec3(0.36, 0.21, 0.14);
          mMetal = 0.78;
        }
      } else if (isInnerLip) {
        baseCol = vec3(0.20, 0.12, 0.16);
        mMetal = 0.55;
      } else {
        float flow = fract((uv.x + uv.y) * 1.10 - (unlit ? 0.0 : t * 0.24) + u_seed);
        float runeBand = smoothstep(0.42, 0.92, sin(flow * 6.28318 * 2.5) * 0.5 + 0.5);
        vec3 obsidian = vec3(0.13, 0.10, 0.19);
        vec3 moltenGold = isTopLeft ? vec3(0.94, 0.76, 0.34) : (isBotRight ? vec3(0.48, 0.28, 0.11) : vec3(0.84, 0.60, 0.22));
        baseCol = mix(obsidian, moltenGold, 0.42 + 0.58 * runeBand);
        if (mod(px.x + px.y, 6.0) < 1.0) baseCol *= 0.82;
        mMetal = 0.82;
        mHolo = 0.68 * runeBand;
        mEmissive = unlit ? 0.0 : 0.24 * runeBand;
      }
    } else {
      // N (0), R (1), SR (2): Sculpted metallic bevel + carved corner clasps
      if (isClasp) {
        if (corner.x >= 5.0 || corner.y >= 5.0) {
          baseCol = u_frameColor * 0.34;
          mMetal = 0.5;
        } else if (corner.x >= 2.0 && corner.x <= 3.0 && corner.y >= 2.0 && corner.y <= 3.0) {
          baseCol = mix(u_frameColor, vec3(1.0, 0.94, 0.78), 0.42);
          mMetal = 0.92;
        } else {
          baseCol = u_frameColor * 0.68;
          mMetal = 0.76;
        }
      } else if (isInnerLip) {
        baseCol = u_frameColor * 0.42;
        mMetal = 0.45;
      } else {
        float bevel = isTopLeft ? 1.16 : (isBotRight ? 0.64 : 0.96);
        baseCol = u_frameColor * bevel;
        if (u_rarity >= 2.0 && mod(px.x + px.y, 6.0) < 1.0) {
          baseCol *= 0.84;
        }
        mMetal = 0.62 + u_rarity * 0.08;
        if (u_rarity >= 2.0) mHolo = 0.54;
      }
    }
  } else if (isInnerTrim) {
    baseCol = vec3(0.06, 0.07, 0.11);
    mMetal = 0.35;
  } else if (isFooter) {
    // Deep lacquer nameplate footer backing
    float grad = (px.y - 118.0) / 12.0;
    baseCol = mix(vec3(0.09, 0.12, 0.19), vec3(0.05, 0.07, 0.12), grad);
    // Element jewel pip on left of footer
    if (px.x >= 9.0 && px.x <= 15.0 && px.y >= 121.0 && px.y <= 127.0) {
      baseCol = u_elemColor;
      mEmissive = unlit ? 0.0 : 0.60;
    }
    // Rarity pips on right of footer
    for (int i = 0; i < 5; i++) {
      if (float(i) <= u_rarity) {
        float rx = 98.0 - float(i) * 5.0;
        if (abs(px.x - rx) <= 1.1 && abs(px.y - 124.0) <= 1.1) {
          baseCol = min(u_frameColor * 1.12, vec3(0.98, 0.86, 0.48));
          mEmissive = unlit ? 0.0 : 0.48;
        }
      }
    }
    mMetal = 0.16;
  } else {
    // ================= PORTRAIT INTERIOR WITH 3D RELIEF PARALLAX =================
    vec2 pUv = vec2((px.x - borderPx) / 96.0, (px.y - borderPx) / 112.0);

    vec2 baseAtlasUv = mix(u_uvRect.xy, u_uvRect.zw, clamp(pUv, 0.002, 0.998));
    vec4 rawMask = texture(u_maskTex, baseAtlasUv);
    float relDepth = rawMask.a - 0.5;

    // True interior 2.5D parallax offset driven by card 3D tilt (zero when unlit!)
    vec2 parOff = unlit ? vec2(0.0) : vec2(-L.x, L.y) * relDepth * (0.046 + 0.020 * u_hover);
    vec2 shiftedPUv = clamp(pUv + parOff, 0.004, 0.996);
    shiftedPUv = (floor(shiftedPUv * vec2(96.0, 112.0)) + 0.5) / vec2(96.0, 112.0);

    vec2 atlasUv = mix(u_uvRect.xy, u_uvRect.zw, shiftedPUv);
    vec4 colSample = texture(u_atlasTex, atlasUv);
    vec4 maskSample = texture(u_maskTex, atlasUv);

    baseCol = colSample.rgb;
    mMetal = maskSample.r;
    mHolo = maskSample.g;
    mEmissive = maskSample.b;

    // Subtle interior frame vignette drop-shadow along top/left edges of portrait window
    if (!unlit && (px.y < borderPx + 3.0 || px.x < borderPx + 2.0)) {
      baseCol *= 0.84;
    }
  }

  // ================= PHYSICAL MULTI-CHANNEL DYNAMIC LIGHTING =================
  float lum = dot(baseCol, vec3(0.299, 0.587, 0.114));
  vec3 col = baseCol;

  if (!unlit) {
    // 1. Directional tilt lighting (gentle physical darkening on tilted-away side, brighter on lit side)
    float tiltShade = 1.0 + clamp(dot(uv - 0.5, vec2(-L.x, -L.y)) * 0.22, -0.14, 0.15);
    col *= mix(tiltShade, 1.0, mEmissive);

    // 2. Crisp pixel-quantized top-coat specular glare sweep (controlled bloom)
    float glareDist = dot(uv - 0.5, vec2(0.64, 0.77)) + L.x * 0.44 + L.y * 0.34 - sin(t * 0.55 + u_seed) * 0.08;
    float glareBand = 1.0 - smoothstep(0.0, 0.082 + 0.032 * u_hover, abs(glareDist));
    glareBand = floor(glareBand * 3.0 + 0.5) / 3.0;
    float glareWeight = 0.025 + mMetal * 0.24 + (isFrame ? 0.12 : 0.0);
    col += vec3(1.0, 0.95, 0.82) * glareBand * glareWeight;

    // 3. CHANNEL R — METALLIC GOLD/SILVER FOIL (anisotropic brushed rings on armor, crowns, blades, trim)
    if (mMetal > 0.12 && u_rarity >= 1.0) {
      vec2 mq = (uv - 0.5 + L * 0.22) * vec2(0.8, 1.0);
      float rings = sin(length(mq) * 42.0 - phase * 4.4) * 0.5 + 0.5;
      rings = floor(smoothstep(0.64, 1.0, rings) * 3.0) / 3.0;
      float brush = floor(smoothstep(0.68, 1.0, sin(dot(mq, vec2(11.0, -15.0)) + phase * 3.0) * 0.5 + 0.5) * 2.0) / 2.0;
      vec3 foilTint = mix(vec3(0.75, 0.88, 1.0), vec3(0.98, 0.80, 0.38), clamp((u_rarity - 1.0) / 2.0, 0.0, 1.0));
      float metalStr = mMetal * (0.16 + 0.055 * u_rarity + 0.12 * u_hover) * (isFrame ? 0.62 : 1.0);
      col += foilTint * (rings * 0.30 + brush * 0.18) * metalStr;
    }

    // 4. CHANNEL G — STRICT-MASK MYTHIC PRISM IRIDESCENCE + REFINED VORONOI CRYSTAL
    // Strict smoothstep(0.38, 0.72, mHolo) keeps skin/cloth/armor/eyes 100% clean!
    float holoMask = smoothstep(0.38, 0.72, mHolo);
    if (holoMask > 0.01 && u_rarity >= 2.0) {
      float lumGuard = isFrame ? 1.0 : smoothstep(0.10, 0.42, lum);
      float prismAngle = dot(uv - 0.5, vec2(0.68, 0.52)) + L.x * 0.48 - L.y * 0.34 + t * 0.09 + u_seed * 0.17;
      vec3 prismCol = mythicPrism(prismAngle);
      if (u_rarity < 2.5) {
        prismCol = mix(prismCol, vec3(0.76, 0.54, 1.0), 0.38);
      }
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

    // 5. CHANNEL B — SELF-LUMINOUS PULSING DIVINE RUNES / EYES / WEAPON FIRE
    if (mEmissive > 0.12) {
      float pulse = 0.72 + 0.28 * sin(t * 3.6 + uv.y * 7.5 + u_seed);
      col += baseCol * mEmissive * 0.24 * pulse + vec3(0.12, 0.10, 0.05) * mEmissive * pulse;
    }

    // 6. 3D metallic edge bevel catchlight along outer tilted/spinning perimeter
    if (isFrame && !isOuterInk) {
      if (edgeHi > 0.01) {
        float rimSweep = 0.56 + 0.44 * sin((uv.x + uv.y) * 5.0 + L.x * 3.0 - L.y * 2.5);
        col += slabMetal * edgeHi * rimSweep * 0.34;
      }
      if (edgeLo > 0.01) {
        col *= (1.0 - edgeLo * 0.24);
      }
    }

    // 7. Gentle highlight shoulder on SSR antique gold frame so corner clasps stay sharp (no #ffff80 clip!)
    if (isFrame && u_rarity >= 2.5 && u_rarity < 3.5) {
      vec3 knee = vec3(0.84, 0.70, 0.40);
      vec3 over = max(col - knee, vec3(0.0));
      col = min(col, knee) + over / (1.0 + over * 2.6);
    }

    // 8. Twinkling celestial gold stardust on SSR/UR frame & strict holo/metal accents ONLY
    if (u_rarity >= 3.0 && (isFrame || holoMask > 0.45 || mMetal > 0.72)) {
      float hs = hash21(px + floor(u_seed * 17.0));
      float thresh = u_rarity >= 4.0 ? 0.974 : 0.988;
      if (hs > thresh) {
        float tw = pow(max(0.0, sin(t * 3.0 + hs * 64.0 + L.x * 3.2)), 8.0);
        col += vec3(1.0, 0.94, 0.74) * tw * 0.85;
      }
    }
  }

  col = min(col, vec3(1.0));

  // 9. Scorch darkening behind retreating burn-wipe edge
  if (scorchEdge > 0.5) {
    col *= 0.46;
  }

  // 10. Combat / Telegraph / Danger Warning Rim / Active Selection / Hit Flash overlays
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
    if (outerHazard || cornerBracket) {
      col = mix(col, hazardCol, clamp(u_danger * (0.68 + 0.32 * dp), 0.0, 1.0));
    } else if (isInnerTrim) {
      col = mix(col, hazardCol, clamp(u_danger * (0.55 + 0.35 * dp), 0.0, 0.92));
    } else if (isFrame) {
      col = mix(col, vec3(0.95, 0.18, 0.16), u_danger * (0.18 + 0.18 * dp));
    }
  }
  if (u_hitFlash > 0.01) {
    col = mix(col, vec3(1.0, 0.98, 0.94), u_hitFlash * (u_reducedMotion > 0.5 ? 0.45 : 0.9));
  }
  if (u_dim > 0.01) {
    col *= (1.0 - 0.52 * u_dim);
  }

  fragColor = vec4(min(col, vec3(1.0)), cardAlpha);
}
`;

/** 4. Foil Booster Pack 3-Stage Procedural Tear & Sheen Shader (MythRip-inspired) */
export const PACK_FS = `#version 300 es
precision highp float;
in vec2 v_localUv;
in float v_facing;
in float v_spinEdge;

uniform sampler2D u_packTex;
uniform sampler2D u_packMaskTex;
uniform float u_time;
uniform float u_tier;        // 0=bronze, 1=epic, 2=primordial
uniform float u_rip;         // 0..1 tear progress along seal + crack opening
uniform float u_dissolve;    // 0..1 burst dissolve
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

  // Separate top tear-strip flying upward/right once rip > 0.25!
  float tearY = 14.5 + sin(px.x * 0.45) * 1.1;
  float ripX = u_rip * 72.0;
  vec2 sampleUv = uv;
  if (px.y < tearY && px.x < ripX) {
    float peel = clamp((ripX - px.x) / 28.0, 0.0, 1.0);
    sampleUv.y += peel * 0.14;
    sampleUv.x -= peel * 0.05;
    if (sampleUv.y > tearY / grid.y || peel > 0.85) discard;
  }

  vec4 c = texture(u_packTex, sampleUv);
  if (c.a < 0.05) discard;
  vec4 m = texture(u_packMaskTex, sampleUv);

  float t = u_time;
  float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  vec2 L = u_tilt / 0.35;

  // Periodic diagonal foil specular sweep + tier prismatic shimmer
  float period = u_tier > 1.5 ? 2.1 : (u_tier > 0.5 ? 2.8 : 4.2);
  float sweepPos = mod(t, period) / period * 130.0 - 25.0 + L.x * 28.0;
  float band = step(abs(px.x + px.y * 0.55 - sweepPos), u_tier > 0.5 ? 3.2 : 1.6);
  c.rgb = mix(c.rgb, vec3(1.0, 0.98, 0.9), band * (0.24 + 0.36 * m.r));

  if (u_tier >= 1.5) {
    float ang = (px.x + px.y) * 0.09 + t * 1.5 + L.x * 3.0;
    vec3 prism = hueRot(c.rgb, ang);
    c.rgb = mix(c.rgb, prism, 0.55 * m.g * smoothstep(0.25, 0.75, lum));
    float tw = hash(px + floor(t * 4.0));
    if (tw > 0.982 && (m.r > 0.4 || m.g > 0.4)) {
      c.rgb = vec3(1.0, 0.98, 0.86);
    }
  }

  // Radiant light leaking fiercely from the torn golden seal seam!
  float seamDist = abs(px.y - tearY);
  if (u_rip > 0.02 && px.x < ripX + 6.0 && seamDist < 3.5 + u_rip * 6.0) {
    float k = 1.0 - seamDist / (3.5 + u_rip * 6.0);
    c.rgb = mix(c.rgb, mix(u_glowCol, vec3(1.0), k * 0.7), clamp(k * (0.65 + u_rip * 0.55), 0.0, 1.0));
  }

  // Center energy fracture glow when rip nears completion
  if (u_rip > 0.55) {
    float burst = (u_rip - 0.55) / 0.45;
    float dCenter = length((uv - vec2(0.5, 0.42)) * vec2(1.0, 1.3));
    float crack = smoothstep(0.45 * burst, 0.0, dCenter);
    c.rgb = mix(c.rgb, vec3(1.0, 0.96, 0.8), crack * 0.78);
  }

  // Smooth cohesive organic burn-wipe on pack burst (zero confetti speckles!)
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
 * 5. Instanced Hard-Pixel VFX Batch Shader (1 Draw Call for 2,048 Effects!)
 * Combines OpenDuelyst BatchLights + MythRip px_ring / px_lightning / px_flame / px_ground_light!
 * Instance attributes:
 *   a_instPosSize = (cx, cy, w, h)
 *   a_instColor   = (r, g, b, a)
 *   a_instParams  = (rot, mode, phaseOrSeed, paramW)
 *     mode 0: Hard-pixel spark / diamond star (pW >= 1.5) / rounded card shadow (pW <= -0.5) / square shard
 *     mode 1: Stepped radial ground light pool (OpenDuelyst light + MythRip px_ground_light)
 *     mode 2: Hard-pixel Ring / Bagua Rune Ring / Water Caustic Ripple
 *     mode 3: Forked Lightning (<10) / Piercing Laser (10..19) / Flowing Silk Ribbon (20..29) / Dark Void Rift Sheath (>=30)
 *     mode 4: 5-band Hard-Pixel Fireball / Phoenix Ring!
 */
export const FX_BATCH_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_quad; // -0.5..0.5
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

void main() {
  float mode = v_params.y;
  float seed = v_params.z;
  float pW = v_params.w;
  vec3 rgb = v_color.rgb;
  float a = 0.0;

  // Quantize to crisp 3px pixel grid!
  vec2 p = floor((v_local + 0.5) * v_size / 3.0) * 3.0 + 1.5 - v_size * 0.5;

  if (mode < 0.5) {
    // Mode 0: Crisp Pixel Spark / 4-point Star / Rounded Card Shadow
    if (pW >= 1.5) {
      vec2 ap = abs(v_local * 2.0);
      float star = min(max(ap.x, ap.y * 3.2), max(ap.y, ap.x * 3.2));
      if (star <= 1.0) {
        a = v_color.a;
        if (length(ap) < 0.38) rgb = mix(rgb, vec3(1.0, 0.99, 0.92), 0.75);
      }
    } else if (pW <= -0.5) {
      // Rounded-corner grounded card drop shadow silhouette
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
    // Mode 1: Stepped Pixel Radial Ground Light Pool (zero blur!)
    float rMax = max(v_size.x * 0.5, 3.0);
    float f = clamp(1.0 - length(p) / rMax, 0.0, 1.0);
    float bands = max(pW, 4.0);
    float q = floor(f * bands) / bands;
    a = q * q * v_color.a;
  } else if (mode < 2.5) {
    // Mode 2: Hard-Pixel Shock Ring / Bagua Ring / Water Caustic Ripple
    float rMax = max(v_size.x * 0.5 - 6.0, 3.0);
    float d = length(p);
    float thick = max(pW, 4.0);
    float halfT = thick * 0.5;
    float ang = atan(p.y, p.x);
    if (seed >= 10.0) {
      // Bagua / Ancient Bronze Rune Ring!
      float rotAng = ang + (seed - 10.0);
      float d1 = abs(d - rMax);
      float d2 = abs(d - rMax * 0.76);
      float tick = step(0.84, abs(cos(rotAng * 4.0))) * step(rMax * 0.74, d) * step(d, rMax);
      if (d1 <= halfT) {
        rgb = mix(rgb, vec3(1.0, 0.96, 0.75), 0.36);
        a = v_color.a;
      } else if (d2 <= max(2.0, halfT * 0.65) || tick > 0.5) {
        a = v_color.a * 0.82;
      }
    } else {
      float distR = abs(d - rMax);
      if (distR <= halfT) {
        a = v_color.a;
        if (distR <= halfT * 0.45) rgb = mix(rgb, vec3(1.0), 0.42);
      }
    }
  } else if (mode < 3.5) {
    // Mode 3: Beam / Forked Lightning / Piercing Laser / Flowing Silk Ribbon / Dark Void Rift Sheath
    float pxX = floor((v_local.x + 0.5) * v_size.x / 3.0) * 3.0 + 1.5;
    float pxY = floor(v_local.y * v_size.y / 3.0) * 3.0 + 1.5;
    float u = clamp(pxX / max(v_size.x, 1.0), 0.0, 1.0);
    float env = sin(u * 3.14159265);
    if (pW < 10.0) {
      float seg1 = floor(u * 8.0);
      float seg2 = floor(u * 16.0);
      float n1 = (hash1(seg1 + seed * 19.0) - 0.5) * v_size.y * 0.55;
      float n2 = (hash1(seg2 + seed * 37.0 + floor(u_time * 22.0)) - 0.5) * v_size.y * 0.25;
      float cy = floor(((n1 + n2) * env) / 3.0) * 3.0;
      float dy = abs(pxY - cy);
      float cw = max(3.0, pW);
      if (dy <= cw * 0.52) {
        rgb = mix(rgb, vec3(1.0, 0.98, 0.92), 0.78);
        a = v_color.a;
      } else if (dy <= cw * 1.55) {
        a = v_color.a * 0.68;
      }
    } else if (pW < 20.0) {
      // Piercing Yang Jian Third-Eye / Sword Beam / Pangu Dao Core
      float cw = max(3.0, (pW - 10.0) * 2.1) * mix(0.60, 1.10, env);
      float dy = abs(pxY);
      if (dy <= cw * 0.42) {
        rgb = mix(rgb, vec3(1.0, 0.97, 0.86), 0.75);
        a = v_color.a;
      } else if (dy <= cw * 1.2) {
        a = v_color.a * 0.68;
      }
    } else if (pW < 30.0) {
      // Flowing Huntian Silk Ribbon / Tsunami Wave Wall (undulating pixel ribbon!)
      float cw = max(6.0, (pW - 20.0) * 2.5) * mix(0.55, 1.0, env);
      float wave = floor(sin(u * 12.566 - u_time * 13.0 + seed * 5.0) * (v_size.y * 0.24) / 3.0) * 3.0;
      float dy = abs(pxY - wave);
      if (dy <= cw * 0.42) {
        rgb = mix(rgb, vec3(1.0, 0.88, 0.54), step(cw * 0.26, dy) * 0.55);
        a = v_color.a;
      } else if (dy <= cw * 0.75) {
        rgb *= 0.58;
        a = v_color.a * 0.88;
      }
    } else {
      // Dark Void / Bronze Contrast Rift Sheath (no forced white core — frames bright Dao fissure cleanly!)
      float cw = max(6.0, (pW - 30.0) * 2.6) * mix(0.45, 1.12, env);
      float jitter = (hash1(floor(u * 12.0) + seed * 13.0) - 0.5) * 6.0 * env;
      float dy = abs(pxY - jitter);
      if (dy <= cw * 0.55) {
        a = v_color.a;
      } else if (dy <= cw * 1.15) {
        rgb *= 0.78;
        a = v_color.a * 0.62;
      }
    }
  } else {
    // Mode 4: 5-Band Hard-Pixel Mythic Flame Burst!
    float rMax = max(v_size.x * 0.5 - 3.0, 6.0);
    vec2 q = p + vec2(0.0, pW * 20.0);
    float d = length(q) / rMax;
    float wob = 0.16 * sin(p.x * 0.22 + p.y * 0.16 + seed * 9.0 + pW * 10.0);
    float heat = clamp(1.0 - (d + wob + pW * 0.35), 0.0, 1.0);
    if (heat > 0.76) { rgb = vec3(1.0, 0.98, 0.85); a = v_color.a; }
    else if (heat > 0.56) { rgb = vec3(1.0, 0.82, 0.32); a = v_color.a * 0.95; }
    else if (heat > 0.36) { a = v_color.a * 0.85; }
    else if (heat > 0.18) { rgb *= 0.6; a = v_color.a * 0.55; }
  }

  if (a <= 0.01) discard;
  fragColor = vec4(rgb * a, a);
}
`;

/**
 * 6. Post-Process Screen-Space Spatial Refraction Shockwave + Radial Zoom Blur + Vignette
 * Ported directly from OpenDuelyst (CC0-1.0) ShockwaveFragment.glsl, Distortion.glsl,
 * Refraction.glsl, Fresnel.glsl, and RadialBlurFragment.glsl — tuned for crisp card readability!
 */
export const POST_PROCESS_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_sceneTex;
uniform vec2 u_res;
// Up to 4 simultaneous shockwaves: xy = screen UV origin, z = progress (0..1), w = strength
uniform vec4 u_waves[4];
uniform vec2 u_radialOrigin;
uniform float u_radialStrength;
uniform float u_screenFlash;
uniform vec3 u_flashCol;
uniform float u_reducedMotion;
uniform float u_noPost; // 1.0 when zero post effects active -> bit-exact texelFetch crispness!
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

    // 1. Tamed Multi-Wave Spatial Refraction + Subtle Chromatic Split (bystander cards stay crisp!)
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

    // 2. Focal-Protected Radial Zoom Blur (caster & primary target stay sharp inside dist < 0.18!)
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

    // 3. Subtle warm impact flash (strictly capped under reducedMotion!)
    if (u_screenFlash > 0.005) {
      col = mix(col, u_flashCol, u_screenFlash * (u_reducedMotion > 0.5 ? 0.14 : 0.36));
    }
  }

  // 4. Crisp subtle mythic vignette
  vec2 vc = uv - 0.5;
  float vig = smoothstep(0.96, 0.36, length(vc * vec2(0.95, 1.15)));
  col *= mix(0.84, 1.0, vig);

  fragColor = vec4(col, 1.0);
}
`;
