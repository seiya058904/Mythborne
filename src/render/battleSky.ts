import { smooth, type MotionFrame, type RGB } from './battleMotion';

/** Additional shapes use the existing instanced pixel brush. A positive
 * signed angle sweeps clockwise from the previous pose to the current one.
 * The edge, split gold filaments and trailing ink share one fragment pass. */
export const BATTLE_STROKE_GLSL = `
  vec2 q = 2. * p / max(v_size, vec2(1.));
  float r = length(q);
  if (r > 1.) discard;
  float theta = atan(q.y, q.x + .00001);
  if (mode < 9.5) {
    float fraction = -theta / (abs(seed) < .001 ? .001 : seed);
    if (fraction < -.02 || fraction > 1.) discard;
    float taper = max(0., 1. - fraction);
    float thread = sin(theta * 27. - seed * 4.);
    float edge = .87 + .032 * sin(theta * 2. - seed) + .005 * thread;
    float blade = pW * taper * (.94 + .06 * thread);
    float d = edge - r;
    float stripe = d + .038 + .007 * sin(theta * 9.);
    float coverage = 1. - smoothstep(.25,1.,fraction);
    if (abs(stripe) < .011 * taper || abs(d) < .017 * taper) {
      rgb = mix(rgb, vec3(1.,.99,.82), .83);
      a = v_color.a * coverage;
    } else if (d >= 0. && d < blade) {
      float t = d / max(.001, blade);
      float ink = sin(t * 18. + sin(theta * 5. + .03 * p.x));
      if (t > .28 && ink > .45) discard;
      rgb = mix(rgb, vec3(1.,.92,.48), .74 * (1. - t));
      a = v_color.a * coverage * (1. - t * .81);
    }
  } else if (mode < 10.5) {
    // Stone fractures stay attached to the point of contact as the rim
    // travels out. Straight segments change direction at the same joints.
    float sector = theta * 1.750704 + pW;
    float spoke = floor(sector);
    float along = r * 6.;
    float joint = floor(along);
    float id = spoke * 19. + joint;
    float k = mix(hash1(id),hash1(id + 1.),fract(along));
    float bend = fract(sector) - .5 + (k - .5) * .33;
    float fracture = min(abs(bend), abs(bend + .28 * fract(along)) + .012);
    float reach = .59 + .38 * hash1(spoke + 8.);
    float rim = .32 + .62 * smoothstep(-.04,.46,seed);
    float w = .027 + .053 * (1. - r);
    float edge = abs(r - rim + .026 * (k - .5));
    bool rock = r < reach && r < rim && fracture < w;
    bool ring = edge < .028 * (1. - seed) && k > .25;
    if (rock || ring) {
      if (ring) {
        rgb = mix(rgb, vec3(1.,.98,.74), .46);
      } else if (fracture > w * .48) {
        rgb = vec3(.054,.025,.055);
      } else {
        rgb *= (1.42 - r * .6) * (1. - .67 * seed);
      }
      a = v_color.a;
    } else if (r < rim * .77) {
      rgb = vec3(.066,.016,.039);
      a = v_color.a * .58 * (1. - r);
    }
  } else if (mode < 11.5) {
    // One impact has a broad broken brush head and a counterstroke,
    // both printing into the same wedge. Keep the weapon face clear.
    float lane = theta * 2.705634 + .37;
    float nib = floor(lane);
    float grit = hash1(nib + 9.);
    float f = fract(lane) - .46 + .16 * (grit - .5);
    float extent = .4 + .6 * grit;
    float drive = smoothstep(-.07,.45,seed);
    float tip = extent * (.68 + .32 * drive);
    float root = .045 + seed * seed * .59;
    float cap = max(.0,(tip - r) / tip);
    float edge = abs(f + .08 * r) * r;
    float spread = (.042 + .085 * hash1(nib)) * cap;
    if (r < root || r > tip || edge > spread) discard;
    if (edge > spread * .8) {
      rgb = vec3(.078,.02,.053);
    } else if (edge < spread * .29 || r < root + .09) {
      rgb = mix(rgb, vec3(1.,1.,.9), .9);
    } else if (edge > spread * .45 && grit < .5) discard;
    a = v_color.a * smoothstep(-.02,.115,r - root);
  } else {
    // Split shards have a hot cut edge and a charcoal face.
    float plane = abs(q.x + .23 * q.y) + abs(q.y) * .61;
    if (plane > .85 || q.y < -.84) discard;
    if (plane < .62 && q.y > -.61) rgb = vec3(.084,.033,.056);
    else rgb = mix(rgb,vec3(1.,.86,.46),.28);
    a = v_color.a;
  }
`;

export interface BattleSkyUniforms {
  u_battleTone: WebGLUniformLocation | null;
  u_battleCue: WebGLUniformLocation | null;
  u_battleStrike: WebGLUniformLocation | null;
  u_battleSigil: WebGLUniformLocation | null;
}

export interface BattleSky {
  tone: RGB;
  weight: number;
  time: number;
  aspect: number;
  grade: number;
  mode: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  windup: number;
  launch: number;
  impact: number;
  finish: number;
}

export function bindBattleSky(gl: WebGL2RenderingContext, u: BattleSkyUniforms, sky?: BattleSky): void {
  if (!sky) {
    gl.uniform4f(u.u_battleTone, 0, 0, 0, 0);
    return;
  }
  gl.uniform4f(u.u_battleTone, ...sky.tone, sky.weight);
  gl.uniform4f(u.u_battleCue, sky.time, sky.aspect, sky.grade, sky.mode);
  gl.uniform4f(u.u_battleStrike, sky.startX, sky.startY, sky.endX, sky.endY);
  gl.uniform4f(u.u_battleSigil, sky.windup, sky.launch, sky.impact, sky.finish);
}

/** Each world is lit by the ability's own clock. The sky continues to
 * unfold between strokes while the contact light follows the actual target. */
const SUN = 0, RIFT = 1, STORM = 2, TIDE = 3, LOTUS = 4, ECLIPSE = 5, FLAME = 6;

function aspectOf(f: MotionFrame): number {
  switch (f.action.technique.delivery) {
    case 'avatar': case 'arrow': return SUN;
    case 'cleave': case 'blade': case 'eye': return RIFT;
    case 'bolt': return STORM;
    case 'orb': case 'wind': case 'water': return TIDE;
    case 'heal': case 'ward': case 'music': case 'mirror': return LOTUS;
    case 'seal': case 'tower': case 'void': return ECLIPSE;
    case 'fire': return FLAME;
    default: return f.action.technique.motif === 'windfire' ? FLAME : SUN;
  }
}

export function castSky(frame: MotionFrame, zoom: number, offsetX: number, offsetY: number): BattleSky | undefined {
  const { action: a, width, height, windup, launch, recover, home, sweepTarget } = frame;
  if (!a.strong || frame.reduced || !windup || recover >= 1) return;
  const x = (x: number) => (x / width - 0.5) * zoom + 0.5 + offsetX / width;
  const y = (y: number) => (y / height - 0.5) * zoom + 0.5 + offsetY / height;
  // Only the first and last beats carry a wide light pulse. The others
  // retain the floor mark and a small pool immediately below the weapon.
  const strike = a.phase === 'approach' ? 0 : 1 - smooth((a.time - a.contactAt) / 0.46);
  const weight = windup * (1 - recover) * (a.phase === 'recovery' ?
    0.47 + 0.53 * Math.max(frame.fade, 1 - recover) : 0.34 + 0.66 * frame.fade);
  return {
    tone: a.technique.color, weight,
    time: a.time - a.windupAt, aspect: width / height, grade: a.grade * 0.25, mode: aspectOf(frame),
    startX: x(home.x), startY: y(home.y), endX: x(sweepTarget.x), endY: y(sweepTarget.y),
    windup, launch: a.index ? 1 : launch, impact: strike * (a.last ? 1 : a.index ? 0.38 : 0.74), finish: 0,
  };
}

export const BATTLE_SKY_GLSL = `
uniform vec4 u_battleTone;
uniform vec4 u_battleCue;
uniform vec4 u_battleStrike;
uniform vec4 u_battleSigil;

float battleLine(float d, float w) {
  return 1. - smoothstep(w * .35, w, abs(d));
}

vec3 battleSky(vec3 col, vec2 screen, vec2 sky, vec2 ground, float groundAlpha) {
  float weight = u_battleTone.a;
  if (weight <= .001) return col;
  vec3 tone = u_battleTone.rgb;
  float t = u_battleCue.x;
  float grade = u_battleCue.z;
  int mode = int(u_battleCue.w + .5);
  vec2 ratio = vec2(u_battleCue.y, 1.);
  float up = u_battleSigil.x;
  float throwK = u_battleSigil.y;
  float pulse = u_battleSigil.z;
  float release = u_battleSigil.w;
  vec2 start = u_battleStrike.xy, hit = u_battleStrike.zw;

  // Keep the pixels on the terrain visible under the temporary palette.
  // Black points and the original scene's brightest details survive the wash.
  float light = dot(col, vec3(.232,.686,.082));
  float crown = 1. - smoothstep(.08,.61, screen.y);
  float limb = dot(screen-.5, screen-.5);
  vec3 wash = tone;
  if (mode == 0) wash = vec3(1.,.22,.065);
  else if (mode == 1) wash = mix(vec3(.82,.215,.109), tone, .33);
  else if (mode == 2) wash = vec3(.38,.34,1.);
  else if (mode == 3) wash = vec3(.085,.59,.91);
  else if (mode == 4) wash = mix(vec3(.31,.84,.61), tone, .57);
  else if (mode == 5) wash = vec3(.455,.19,.76);
  vec3 shade = col * (.36 - .28 * limb) + light * (.18 + wash * (.52 + .21 * crown));
  shade += wash * (.035 + .085 * crown) * (1. - groundAlpha * .6);

  // A seal rises over the actual far plane. Its stepped penumbra and
  // cut-out spokes stay behind palace roofs, clouds and the battle floor.
  if (screen.y < .6 && groundAlpha < .995) {
    vec2 zenith = vec2(.5, .204);
    vec2 d = (floor(screen * ratio * 432.) + .5) / 432. - zenith * ratio;
    float r = length(d);
    float size = (.055 + .043 * up + .014 * grade + .02 * pulse) * min(1.,ratio.x * 1.42);
    float arc = r / size;
    float sun = 1. - smoothstep(.978,1.022,arc);
    float halo = max(0.,1. - arc * .28);
    vec3 skyInk = wash * halo * (.22 + .13 * grade);
    if (mode == 0 || mode == 4 || mode == 5) {
      float phi = atan(d.y, d.x + .0001);
      float tip = cos(phi * (mode == 4 ? 8. : 12.) - t * .54);
      float petals = 1.16 + .24 * abs(tip) + .06 * grade;
      float cog = battleLine(arc - petals,.037) * smoothstep(.07,.8,abs(tip));
      float ray = smoothstep(.72,1.,tip) * smoothstep(1.16,1.29,arc) * halo * halo;
      vec3 rim = mode == 0 ? vec3(1.,.65,.18) : tone;
      vec3 core = mode == 5 ? vec3(.028,.012,.06) : mix(wash,vec3(1.,.96,.62), .21 + .27 * up);
      // Carve the same scene texture back into the illuminated disc.
      core *= .76 + floor(light * 6.) * .066;
      if (mode == 4) core *= .52 + .38 * abs(cos(phi * 4. + t * .4));
      skyInk += rim * (.41 * cog + .21 * ray + .71 * battleLine(arc - 1., .054));
      if (grade > .43) {
        float ext = 1.57 + .07 * sin(t * 2.);
        skyInk += rim * battleLine(arc - ext, .025) * smoothstep(-.5,.2,cos(phi * 6. + t * .63)) * .65;
      }
      shade = mix(shade, core, sun * (1. - groundAlpha) * .96);
    } else {
      vec2 uv = floor(sky*vec2(768.,432.));
      float wave = sin(uv.x * .034 + uv.y * .011 - t * .97);
      float phase = sin(uv.y * .087 + wave * 1.4 - t * 1.42);
      float crest = smoothstep(.7,.98,phase) * (1. - smoothstep(.47,.61,screen.y));
      skyInk += (wash * .25 + tone * .15) * crest * (.35 + grade * .33);
    }
    shade += skyInk * (1. - groundAlpha);
  }

  // The combatants use screen-projected world coordinates, including the
  // camera kick. Draw a narrow seam first and let it open on contact.
  vec2 p = floor(screen * ratio * 432. + .5) / 432.;
  vec2 local = p - hit * ratio;
  vec2 floorPos = local * vec2(1., 2.55);
  float distanceToHit = length(floorPos);
  if (mode == 1 || mode == 2) {
    float ramp = smoothstep(.14,.97,throwK);
    float heightK = max(-local.y,0.);
    float path = mode == 1 ? .67 * local.y * sign(hit.x - start.x) :
      min(.23,heightK) * sin(39. * p.y + 1.2 * sin(88. * p.y)) * .21;
    float delta = local.x - path;
    float h = smoothstep(-.03,.15, heightK) + (1. - smoothstep(.15,.33,abs(local.y))) * pulse;
    float opacity = min(1.,h) * ramp * (.24 + .74 * pulse);
    shade *= 1. - battleLine(delta,.089) * opacity * .82;
    shade += (tone * battleLine(delta,.036) * .61 + vec3(.96,.85,.71) * battleLine(delta,.006)) * opacity;
  }
  if (mode == 3 || mode == 4) {
    float lane = length((p-start*ratio)*vec2(1.,2.2));
    float ripple = lane * 20. - t * 6. + .35 * sin(lane*17. - t);
    float shine = smoothstep(.73,.97,sin(ripple));
    shade += tone * shine * (.14 + grade*.09) * groundAlpha * (1. - smoothstep(.4,1.85,lane));
  }
  if (mode == 6) {
    float phase = dot(floor(ground * vec2(768.,432.)), vec2(.12,-.043));
    float lava = abs(sin(phase + t * 1.81 + sin(phase * 1.6 - t)));
    shade += vec3(1.,.31,.035) * smoothstep(.79,1.,lava) * light * (.36 + .41 * grade);
  }
  float field = 1. - smoothstep(.03,.43 + .12*grade,distanceToHit);
  shade += tone * field * field * (.044 + .095 * throwK + .45 * pulse);
  if (release > .001) {
    float echo = length(local);
    float rim = battleLine(echo - .18 - release * .7,.025 + release * .044);
    shade += (tone * .68 + .32) * rim * .43 * (1. - release);
    shade += tone * battleLine(local.x,.14 + .18 * release) * crown * .34;
  }
  return mix(col, max(vec3(0.),shade), weight);
}
`;
