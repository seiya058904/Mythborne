import { WOODCUTS } from './woodcuts';
import { smooth, type MotionFrame, type RGB } from './battleMotion';

/** Additional shapes use the existing instanced pixel brush. A positive
 * signed angle sweeps clockwise from the previous pose to the current one.
 * The edge, split gold filaments and trailing ink share one fragment pass. */
export const BATTLE_STROKE_GLSL = `
  vec2 q = 2. * p / max(v_size, vec2(1.));
  // Thin brass inlays need a finer grid than the broad slash brush.
  if (mode > 39.5) q = 2. * (floor((v_local + .5) * v_size) + .5) / max(v_size, vec2(1.)) - 1.;
  float r = length(q);
  if (r > 1. && mode < 14.5) discard;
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
  } else if (mode < 12.5) {
    // Split shards have a hot cut edge and a charcoal face.
    float plane = abs(q.x + .23 * q.y) + abs(q.y) * .61;
    if (plane > .85 || q.y < -.84) discard;
    if (plane < .62 && q.y > -.61) rgb = vec3(.084,.033,.056);
    else rgb = mix(rgb,vec3(1.,.86,.46),.28);
    a = v_color.a;
  } else if (mode < 13.5) {
    // A translucent shell with a fine lattice near its rim. The lower edge
    // curls under the victim to expose the health plate and number.
    if (q.y > .54 + .23 * (1. - q.x * q.x)) discard;
    float hem = .54 + .23 * (1. - q.x * q.x) - q.y;
    float glint = abs(r - .86 - .032 * cos(theta * 8. + seed));
    float halo = pow(r, 5.) * max(.15, .68 - q.y * .42);
    vec2 diamond = abs(fract(vec2(q.x + q.y, q.x - q.y) * 4. + seed * .28) - .5);
    float tile = smoothstep(.39,.5,max(diamond.x,diamond.y));
    if (r > .964 || hem < .04 || glint < .021) {
      rgb = mix(rgb,vec3(1.,.99,.77),.75);
      a = v_color.a * (glint < .021 ? .63 : 1.);
    } else {
      a = v_color.a * (.043 + halo * (.42 + .46 * tile));
    }
  } else if (mode < 14.5) {
    // Broken vermilion borders and paired cloud meanders. The inner
    // register, four diamond terminals and outer plumes unlock in turn.
    float a0 = theta + seed * .56;
    float crest = abs(fract(a0 * .63661977 + .5) - .5);
    float period = fract(a0 * 3.8197186 + .5) - .5;
    float inner = abs(r - .727);
    float outer = abs(r - .831);
    float diamond = abs((r - .79) * 9.) + crest * 24.;
    bool border = inner < .008 && abs(period) < .41;
    bool trim = pW >= 2. && (outer < .009 || inner < .021 && abs(period) > .38);
    bool knot = pW >= 3. && abs(diamond - .92) < .12;
    float plume = .89 + .054 * abs(period * 2.);
    bool feathers = pW >= 4. && abs(r - plume) < .012 && abs(period) > .12;
    float fill = abs(r - .776);
    bool jade = pW >= 2. && fill < .026 && abs(period) < .3 && abs(period) > .12;
    if (diamond < .37 || knot || feathers) {
      rgb = mix(rgb,vec3(1.,.89,.49),.69);
      a = v_color.a;
    } else if (border || trim || jade) {
      a = v_color.a * (jade ? .46 : .75);
    }
  } else if (mode < 15.5) {
    // A bolted joint retains a narrow white core and a dark blue sheath.
    // The taper closes towards the branch tips; consecutive components meet.
    float s = clamp(q.x * .5 + .5,0.,1.);
    float extent = smoothstep(17.,173.,v_size.x);
    float n = clamp(v_size.x / 47., 1., 9.);
    float sway = abs(fract(s * n - seed * .591) - .5) - .25;
    float ripple = abs(fract(s * n * 2.418 + seed * .876 + .17) - .5) - .25;
    float serration = abs(fract(s * n * 4.361 - seed * 1.392) - .5) - .25;
    float wave = (1. - q.x*q.x) * (.048 + .815 * extent);
    float displacement = (sway * 1.373 + ripple * .716 + serration * .42) * wave;
    float local = q.y + displacement;
    float d = abs(local);
    float w = max(.084, pW * (.771 + .322 * (1. - s)) * (.875 - .533 * extent));
    float branch = abs(local * sign(sway + .035) + .013 + wave * .532 + .367 * ripple);
    if (extent > .096 && d > w && branch < .041 + w * .096) {
      rgb = mix(rgb,vec3(.956,.947,1.),.41);
      a = v_color.a * extent * (.267 + .563 * wave);
    } else {
    if (d > w) discard;
    if (d < max(w * .193,1.94 / v_size.y)) {
      rgb = vec3(.92,.98,1.);
    } else if (d < w * .454) {
      rgb = mix(rgb, vec3(.73,.789,1.),.46);
    } else {
      rgb *= vec3(.447,.371,.914);
    }
    a = v_color.a * (1. - smoothstep(w * .39,w,d));
    }
  } else if (mode < 16.5) {
    // Thin coiling light rides a weapon's axis without concealing
    // the engraving on the shaft or the hand holding it.
    float f = q.x * 8. - seed * 6.1;
    float stroke = sin(f) * .79;
    float d = abs(q.y - stroke);
    float gap = smoothstep(-.9,.17,cos(f));
    if (pW >= 3.) d = min(d,abs(q.y + stroke) + .027);
    if (d > .15) discard;
    rgb = mix(rgb,vec3(1.,.97,.77),.68 * (1. - d / .15));
    a = v_color.a * (.18 + gap * .82) * (1. - smoothstep(.74,1.,abs(q.x)));
  } else if (mode < 17.5) {
    // A stream unrolled from the golden dipper. Local X follows the
    // lip-to-target axis. A rounded front surface bends the nine coils
    // around the funnel, with white crests on the near side only.
    vec2 uv = (floor((v_local + .5) * v_size * .5) * 2. + 1.) / max(vec2(1.),v_size);
    float t = uv.x;
    bool funnel = abs(pW) > 1.5;
    float bell = max(0.,4. * t * (1. - t));
    float roll = t * 13. - seed * 6.4;
    float bend = funnel ? .27 * sin(roll * .385 - 1.24) :
      sign(pW) * (.435 * cos(3.14 * t - .32) + .079 * sin(roll));
    float y = 2. * uv.y - 1. - bend * bell;
    float width = funnel ? mix(.53,.106,t) + .214 * bell : mix(.133,.226,t) + .167 * bell;
    width *= 1. + (.07 * sin(roll) + .043 * sin(roll * 2.7)) * bell;
    float side = y / width;
    float d = abs(side);
    if (d > 1.67) discard;
    float z = sqrt(max(0., 1. - min(1.,side * side)));
    float coil = t * (funnel ? 9. : 4.) - seed * (funnel ? 1.16 : 1.68);
    float rim = fract(coil - z * (funnel ? .41 : .19) + side * (funnel ? .41 : .041) +
      .041 * sin(roll + side * 4.));
    float current = side * 2.1 + sin(roll * .82) * .29 + sin(roll * 1.53) * .081;
    float strand = fract(current - sin(coil * 2.) * .036);
    float foam = sin(t * 91. - seed * 13. + y * 12.) + sin(t * 35. + y * 41. - seed * 8.);
    float line = d - 1. - .07 * foam;
    float strandWidth = funnel ? .037 : .131;
    if (line > 0.) {
      float ribbon = abs(line - .27 - .18 * sin(roll + side)) - .091;
      if (ribbon > 0. || bell < .1 || rim > .76) discard;
      rgb = mix(rgb,vec3(.92,1.,.99),.58);
      a = v_color.a * bell * .86;
    } else {
      vec3 deep = vec3(.022,.115,.315);
      vec3 jade = mix(rgb,vec3(.024,.86,.81),.53);
      float light = .23 + .48 * z - side * .19;
      if (strand < .4) light -= .12;
      if (rim < .44 && funnel) light += .31;
      rgb = mix(deep,jade,clamp(light,0.,1.));
      if (strand < strandWidth || rim < .19 && funnel || line > -.24) rgb = vec3(.38,.89,1.);
      if (line > -.10 || rim < .094 && funnel && foam > -.86 || (!funnel && strand < .075 && foam > -.16)) {
        rgb = vec3(.91,1.,.97);
      } else if (rim > .91 && funnel && line < -.26) rgb = deep;
      a = v_color.a * (.71 + .19 * z);
    }
  } else if (mode < 19.5) {
    // Nezha's sash alternates between a fluttering length of brocade
    // and the visible front turns of a helix wrapped around the victim.
    // Both share the same two gold selvages and moving satin highlights.
    vec2 uv = (floor((v_local + .5) * v_size * .5) * 2. + 1.) / max(vec2(1.),v_size);
    float t = uv.x, y = 2. * uv.y - 1.;
    float sheen, edge, flow;
    if (mode < 18.5) {
      float wing = sin(3.141593 * t);
      flow = 7.4 * t + seed * 3.6;
      float whip = .52 * sin(flow) + .17 * sin(flow * 1.72 + seed * .6);
      float center = wing * whip * sign(pW);
      float fold = cos(flow * 1.58);
      float width = abs(pW) * (.102 + .137 * abs(fold)) * (1. - .21 * t);
      edge = abs(y - center) / max(.008,width);
      if (edge > 1.) discard;
      sheen = fold * .42 + .43 + .16 * (y - center) / width;
    } else {
      float x = t * 2. - 1.;
      float radius = 1. - .103 * pW + .044 * sin(y * 9. - seed * 3.);
      if (abs(x) >= radius) discard;
      float phi = asin(x / radius) / 3.141593;
      float turn = 3. * uv.y - .51 * phi + .046 * sin(seed * 5. + phi * 3.);
      if (turn < 0. || turn > 3.) discard;
      float bound = (floor(turn) + phi + .5) / 3.;
      if (bound > pW) discard;
      flow = 5. * phi - seed * 1.4;
      edge = abs(fract(turn) - .5) / (.207 + .031 * sin(flow));
      if (edge > 1.) discard;
      sheen = .42 + .22 * cos(flow) + .22 * cos(phi * 6.28);
    }
    float rim = max(.09, min(.31,6.7 / v_size.y));
    bool ivorySilk = v_color.g > .6;
    vec3 shade = ivorySilk ? mix(vec3(.014,.216,.279),vec3(.49,1.,.83),smoothstep(.1,.91,sheen)) :
      mix(vec3(.31,.015,.044),vec3(.98,.069,.066),smoothstep(.06,.68,sheen));
    if (edge > 1. - rim) shade = mix(vec3(.86,.35,.02),vec3(1.,.95,.49),sheen);
    else if (edge > 1. - rim * 1.43) shade *= .52;
    else if (sheen > .81) shade = ivorySilk ? vec3(.88,1.,.94) : vec3(1.,.31,.19);
    else if (abs(edge - .25) < .06 && cos(flow * 11.) > .35) shade = vec3(1.,.62,.15);
    rgb = shade;
    a = v_color.a * .968;
  } else if (mode < 20.5) {
    // A tapered ink silhouette behind the point, a gold foil edge and
    // a white core. The spear must already be in contact to draw it.
    float life = 1. - pW;
    float spike = pow(max(0.,cos(theta * 4.05 + .28)),9.);
    float tooth = pow(max(0.,cos(theta * 11. + seed)),13.);
    float spark = pow(max(0.,cos(theta * 7. - .56)),8.);
    float burst = .112 + spike * .694 + tooth * .275 + spark * .307;
    float polar = r / min(.98,burst * (.84 + pW * .5));
    if (polar > 1.31 || r < pW * .22) discard;
    if (polar > 1.) rgb = vec3(.103,.025,.035);
    else if (polar > .73) rgb = vec3(.99,.249,.018);
    else if (polar > .49) rgb = vec3(1.,.838,.211);
    else rgb = vec3(1.,.989,.815);
    a = v_color.a * life;
  } else if (mode < 21.5) {
    // The nine crows roost in red-gold discs before the string is loosed.
    // Reserve the white of each disc for the edge and engraved feathers.
    float corona = .786 + .146 * pow(max(0., cos(theta * 9. + seed)), 4.);
    if (r > corona) discard;
    if (r > .775) rgb = vec3(.885,.22,.027);
    else if (r > .705) rgb = vec3(.26,.031,.015);
    else if (r > .63) rgb = vec3(1.,.925,.504);
    else rgb = mix(vec3(1.,.791,.147),vec3(.98,.267,.017),smoothstep(.27,.65,r));
    a = v_color.a;
  } else if (mode < 22.5) {
    // A continuous two-tone cord, down to the ends of both nocks. A
    // tapered beam would leave a gap where the two halves meet.
    rgb = abs(v_local.y) < .23 ? vec3(1.,.955,.762) : vec3(.365,.119,.033);
    a = v_color.a;
  } else if (mode < 23.5) {
    // Pear-shaped dew. Its liquid meniscus leads the trajectory.
    vec2 uv = (floor(v_local * 18.) + .5) / 9.;
    float x = uv.x * .5 + .5;
    float edge = abs(uv.y) / max(.01, 2.29 * x * sqrt(max(0., 1. - x)));
    if (edge > 1.) discard;
    vec3 deep = mix(vec3(.021,.113,.235), rgb, .13);
    vec3 foam = vec3(.917,1.,.942);
    rgb = mix(deep, rgb, .45 + .48 * uv.y);
    if (edge > .8) rgb = mix(rgb,foam,.72);
    if (edge > .97) rgb = deep;
    if (length(uv - vec2(.46,-.28)) < .19 || length(uv - vec2(.19,-.41)) < .08) rgb = foam;
    a = v_color.a;
  } else if (mode < 24.5) {
    float stripe = abs(v_local.y);
    rgb = stripe > .412 ? vec3(.033,.217,.289) : stripe < .14 ? vec3(.845,1.,.932) : rgb;
    a = v_color.a;
  } else if (mode < 25.5) {
    // A lotus unfolds from the base of a healed card. Index each petal
    // by angle and trace its midrib and two edges without overdraw.
    // At phone scale a rib can be just one pixel wide. The three-pixel
    // grid of the surrounding scenery would merge the adjacent petals.
    vec2 lotus = 2. * (floor((v_local + .5) * v_size) + .5) / max(v_size, vec2(1.)) - 1.;
    vec2 bud = vec2(abs(lotus.x), (.83 - lotus.y) * .5);
    if (bud.y < 0.) discard;
    float open = smoothstep(.0,.43,seed);
    float stepA = .217 + .225 * open;
    float n = min(3.,floor(atan(bud.x,bud.y + .001) / stepA + .5));
    float phi = n * stepA;
    vec2 axis = vec2(sin(phi),cos(phi));
    float t = dot(axis, bud) / (.884 + .041 * open - n * .033);
    float fold = dot(vec2(axis.y,-axis.x),bud);
    float v = abs(fold) / max(.016, (.59 + .072 * t) * (1. - t) * t);
    if (t < .0 || t > 1. || v > 1.) discard;
    vec3 dark = pW > .5 ? vec3(.467,.086,.105) : vec3(.042,.219,.262);
    vec3 light = pW > .5 ? vec3(1.,.934,.511) : vec3(.787,.987,.856);
    rgb = mix(dark, v_color.rgb, .104 + .87 * t - .16 * step(.001,fold));
    if (v > .73 || t > .82 || (v < .11 && t > .31)) rgb = mix(rgb, light, .84);
    if (v > .922 || t < .14) rgb = dark;
    a = v_color.a;
  } else if (mode < 26.5) {
    // Paired dragon whips. Bamboo joints stay fixed to each moving rod.
    float t = v_local.x + .5;
    float d = abs(v_local.y);
    float joint = abs(fract(t * 8.) - .5);
    float width = mix(.164,.097,t) + (joint < .118 ? .096 : 0.);
    if (t < .104) width = t < .054 ? .281 : .122;
    if (t > .906) width = .413 * (1. - t) * 10.27;
    if (d > width) discard;
    vec3 ink = pW < 0. ? vec3(.361,.121,.021) : vec3(.071,.093,.261);
    if (d > width * .76 || t < .103) rgb = ink;
    else if (joint < .118) rgb = pW < 0. ? vec3(.91,.317,.073) : vec3(.497,.418,.844);
    else if (v_local.y < -.024) rgb = vec3(1.,.988,.837);
    else if (d > width * .3) rgb = mix(ink,rgb,.51);
    a = v_color.a;
  } else if (mode < 27.5) {
    vec2 uv = q * vec2(4.,4.78);
    uv.x += .5 * mod(floor(uv.y),2.);
    float edge = length(vec2(fract(uv.x) - .5, fract(uv.y) * .714)) - .525;
    float width = smoothstep(.39,.884,seed);
    if (r > width || abs(edge) > .08) discard;
    rgb = mix(rgb,vec3(.96,1.,1.),step(.92,r));
    a = v_color.a * (.25 + r * .596);
  } else if (mode < 28.5) {
    // Folded lotus petals, with the point growing outwards along +x.
    // Only detached healing petals use the finer grid of their parent.
    vec2 leaf = pW < 0. ? 2. * (floor((v_local + .5) * v_size) + .5) / max(v_size, vec2(1.)) - 1. : q;
    float u = clamp(leaf.x * .5 + .5, 0., 1.);
    float swell = sin(3.14159 * u) * (.76 + .18 * u);
    float vane = leaf.y + swell * (.18 - .29 * u);
    float edge = abs(vane) / max(.001,swell);
    if (edge > .98 || u >= 1.) discard;
    bool rim = edge > .77 || edge < .079;
    vec3 vein = mix(vec3(.88,.43,.12),vec3(1.,1.,.79),smoothstep(.13,.94,u));
    rgb = rim ? vein : mix(rgb,vec3(.993,.975,.835),.32 * step(.1,vane) + .31 * u);
    a = v_color.a * (rim ? 1. : .77 + .21 * u);
  } else if (mode < 29.5) {
    // A ring of small fire-shaped leaves and a second ring of studs.
    float blade = floor(theta * 1.90985932 + .5);
    float v = abs(theta - blade * .52359878);
    float leaf = (r - .51) / .47;
    float d = v / max(.0001,sin(3.14159 * clamp(leaf,0.,1.)) * .195);
    bool petal = d < 1. && r > .51 && r < .98;
    bool band = abs(r - .495) < .019 || abs(r - .855) < .008;
    bool bead = length(vec2(r - .408,v * .58)) < .035;
    if (!petal && !band && !bead) discard;
    if (band || bead || d < .15 || d > .77) rgb = mix(rgb,vec3(1.,.93,.59),.69);
    a = v_color.a * (band || bead || d < .15 || d > .77 ? 1. : .41);
  } else if (mode < 30.5) {
    // Erlang's gaze leaves the eye as a hairline and widens towards
    // the victim. The indigo outline keeps it legible over pale clouds.
    float u = clamp(v_local.x + .5, 0., 1.);
    float core = .087 + .243 * pow(u,1.31) + 1. / max(v_size.y,1.);
    float fillet = .094 * sin(u * 18. - seed * 7.4) * sin(u * 3.14159);
    float width = core * (1. + .17 * cos(u * 22. - seed * 11.));
    float d = abs(q.y);
    float side = abs(d - width * 1.93 - fillet);
    if (d > width && side > core * .233) discard;
    if (d < width * .31) rgb = vec3(1.,.998,.905);
    else if (d > width * .79 && d <= width) rgb *= .293;
    else if (d > width) rgb = mix(rgb,vec3(.96,.97,1.),.362);
    a = v_color.a * (d > width ? .774 : 1.);
  } else if (mode < 31.5) {
    // The brow opens around a dark vertical pupil. Refracted gold and
    // cobalt edges are carried by the same silhouette as the eye.
    float aperture = (1. - q.x * q.x) * (.079 + .737 * pW);
    float d = abs(q.y) / max(.01,aperture);
    if (d > 1. || abs(q.x) > 1.) discard;
    float iris = length(vec2(q.x * 3.14,q.y / max(.064,.841 * pW)));
    float slit = length(vec2(q.x * 18.,q.y / max(.064,.638 * pW)));
    vec3 gold = vec3(1.,.718,.293);
    if (d > .826 || abs(iris - .93) < .066) rgb = gold;
    else if (d > .77 || slit < 1.) rgb = vec3(.049,.027,.118);
    else if (iris < .91) rgb = mix(rgb,vec3(.431,.938,1.),.72 * iris);
    else rgb = mix(vec3(.386,.697,.985),vec3(.988,.998,.984),1. - d);
    if (length(vec2(q.x + .09, q.y * .59 + .13)) < .062) rgb = vec3(1.);
    a = v_color.a;
  } else if (mode < 32.5) {
    // The edge glides along five short line segments sampled from the
    // actual tip. It forks into smaller filaments at the rear.
    float k = clamp(seed + (v_local.x + .5) * .2,0.,1.);
    float w = .091 + .437 * k;
    float d = abs(q.y);
    float y = q.y * sign(pW);
    float trace = abs(y - w * 1.257 - .053 * sin(k * 8.74));
    if (d > w && trace > .039) discard;
    if (d > w) rgb = mix(rgb,vec3(.969,.938,.749),.414);
    else if (d > w * .76) rgb *= vec3(.23,.193,.27);
    else if (d < w * .181) rgb = mix(rgb,vec3(1.,.979,.742),.824);
    else rgb = mix(rgb,vec3(.368,.196,.177),.187);
    a = v_color.a * smoothstep(.0,.257,k);
  } else if (mode < 33.5) {
    // Two unequal chisel strokes frame the instant of a physical hit.
    float arc = pow(abs(cos(theta)),18.);
    float thorn = pow(max(.0,cos(5. * theta + seed + .31)),17.);
    float t = .098 + .553 * arc + .321 * thorn;
    float edge = r / max(.06,t * (.93 + pW * .53));
    if (edge > 1. || r < pW * .184) discard;
    if (edge > .837) rgb = vec3(.103,.045,.049);
    else if (edge < .397) rgb = vec3(1.,.984,.822);
    else if (edge < .521) rgb = mix(rgb,vec3(1.,.878,.403),.514);
    a = v_color.a * (1. - pW);
  } else if (mode < 34.5) {
    // Glazed pill, bound prayer bead, or hammered cymbal. The reflection
    // is directional rather than another additive light over the object.
    if (r > 1.) discard;
    float light = dot(vec3(q,sqrt(max(0.,1. - r*r))),vec3(-.54,-.62,.57));
    float band = abs(q.x + q.y * .22 + .31 * (1. - r*r));
    vec3 gold = vec3(1.,.677,.184);
    if (pW > 1.5) {
      light += step(.0,cos(theta * 12.)) * .25;
      if (abs(r - .487) < .046 || abs(r - .804) < .041) light -= .61;
      if (r < .276) rgb = vec3(.54,.13,.044);
    } else if (pW > .5 && (abs(band - .19) < .065 || r > .795)) rgb = gold;
    rgb = mix(rgb * .428,rgb,smoothstep(-.46,.69,light));
    if (light > .86) rgb = mix(rgb,vec3(1.,.977,.796),.823);
    else if (r > .878) rgb = vec3(.186,.071,.12);
    else if (r > .77) rgb = mix(rgb,vec3(1.,.873,.423),.46);
    a = v_color.a;
  } else if (mode < 35.5) {
    // Flying kasaya panel or a trailing command pennant. The hems are
    // evaluated on the warped surface, keeping both edges continuous.
    float u = v_local.x + .5;
    float phase = u * 8.38 + pW;
    float depth = sin(phase);
    float d = abs(q.y + .407 * u * depth) / (.388 + .191*u);
    if (d > 1. || u > .83 + d * .17) discard;
    float tile = abs(fract(u * 6.) - .5);
    bool hem = d > .78 || tile < .024 || abs(u - .788 - d*.17) < .01;
    bool gem = abs(tile + d * .282 - .22) < .036;
    rgb = hem || gem ? vec3(1.,.812,.311) : rgb;
    rgb *= .769 + .23 * cos(phase);
    if (d > .936) rgb *= .387;
    a = v_color.a;
  } else if (mode < 36.5) {
    // Yellow River Map. The central 5/10 rings and the four cardinal
    // pairs 1/6, 2/7, 3/8, 4/9 carry dark even and light odd stones.
    float n = r < .242 ? 5. : 10.;
    float unit = r < .242 ? .145 : .335;
    float angle = theta;
    float density = 6.2831853 / n;
    if (r > .446) {
      float arm = floor(theta / 1.5707963 + .5);
      float side = mod(arm + 4.,4.);
      n = side < .5 ? 4. : side < 1.5 ? 1. : side < 2.5 ? 3. : 2.;
      if (r > .697) n += 5.;
      unit = r > .697 ? .851 : .569;
      density = n < 5. ? .261 : .157;
      angle = theta - arm * 1.5707963 + (n - 1.) * density * .5;
      if (angle < -.092 || angle > (n - 1.) * density + .092) discard;
    }
    float d = length(vec2(r-unit,unit*(angle - floor(angle / density + .5) * density)));
    float gap = .041 + .28 / max(66.,v_size.x);
    if (d > gap && abs(r - unit) > .0067) discard;
    bool onyx = mod(n,2.) < .5;
    if (d > gap) rgb *= .722;
    else if (d < gap * .764) rgb = onyx ? vec3(.035,.061,.136) : vec3(.93,.988,1.);
    else rgb = vec3(1.,.82,.35);
    a = v_color.a;
  } else if (mode < 37.5) {
    // Diamond core, four faceted points and a shorter pair of diagonals.
    // Use a finer grid than broad strokes to keep rays at phone sizes.
    vec2 point = abs(v_local * 2.);
    float d = length(point);
    float x = max(point.x,point.y);
    float y = min(point.x,point.y);
    float ray = .302 * (1. - x) * (1. - x) + .042 * (1. - x);
    float spike = abs(x-y) + .341 * d;
    if (y > ray && spike > .187) discard;
    if (d < .191) rgb = vec3(1.,.981,.842);
    else if (y < ray * .366) rgb = mix(rgb,vec3(1.,.977,.83),.65);
    a = v_color.a * (1. - .32 * x);
  } else if (mode < 38.5) {
    // Silk tail: its root vanishes into separate strands as the head
    // concentrates around the arrival point. No blunt rectangular ends.
    float u = clamp(v_local.x + .5,0.,1.);
    float radius = sin(3.14159265*u);
    float blade = sqrt(max(.0,radius))* (.187 + .662*u);
    float d = abs(v_local.y * 2.);
    float side = abs(d - radius * .771);
    bool filament = side < .067 && u > .124 && u < .651;
    if (d > blade && !filament) discard;
    if (d < blade * .179) rgb = mix(rgb,vec3(1.,.971,.81),.833);
    a = v_color.a * (filament ? .396 : .42 + .486*u + .12*radius);
  } else if (mode < 39.5) {
    // A cut basalt slab glowing along the fault on its shaded side.
    float u = q.x * .5 + .5;
    float layer = floor(u * 17.);
    float stagger = .15 * sin(layer * 1.27 + pW);
    float rise = smoothstep(.49,.987,u);
    float width = .786 - .657 * rise;
    float x = q.y - stagger - .17 * rise;
    if (abs(x) > width) discard;
    float edge = abs(x)/width;
    float vein = abs(x - .116 - .194 * cos(layer * .827 + pW));
    vec3 stone = x > .05 ? vec3(.127,.058,.093) : vec3(.261,.128,.139);
    if (layer < 12. && fract(u * 17.) < .133) stone *= .463;
    if (vein < .082 || edge > .774) stone = mix(rgb,vec3(1.,.641,.13),rise);
    if (edge > .919 || vein < .035) stone = vec3(1.,.908,.459);
    rgb = stone;
    a = v_color.a * smoothstep(.0,.24,u);
  } else if (mode < 40.5) {
    // Obsidian petals with a jagged split and magenta enamel inside.
    float u = clamp(.5 + .5 * q.x,0.,1.);
    float blade = sin(u * 3.14159265);
    float full = sqrt(max(.0,blade)) * (1.16 - .81 * u);
    float seam = q.y - (.47 - .71 * u) * blade;
    float edge = abs(seam) / max(full,.001);
    if (edge > 1.) discard;
    float facet = floor(7. * edge - .41 * u);
    vec3 voidInk = seam > .0 ? vec3(.053,.031,.106) : vec3(.152,.073,.251);
    float d = abs(seam - .111 * cos(3.*u + pW) * blade);
    rgb = voidInk * (1.26 - .082 * facet);
    if (edge > .85 || d < .067) rgb = mix(vec3(.442,.096,.278),rgb,.24) + vec3(.547,.138,.417) * u;
    if (edge > .943 || d < .021 || u > .938) rgb = vec3(1.,.649,.921);
    a = v_color.a;
  } else if (mode < 41.5) {
    // Layered bronze guard tines. A silver bevel wraps the top and
    // recessed channels, leaving the central jade inlay much darker.
    float u = .5 + q.x * .5;
    float taper = 1. - smoothstep(.861,1.,u);
    float edge = abs(q.y) / max(.01,taper);
    if (edge > .998) discard;
    float ledge = abs(fract(u * 6.) - .5);
    vec3 bronze = vec3(.306,.104,.073);
    vec3 jade = vec3(.065,.344,.331);
    vec3 metal = q.y > .0 ? bronze : jade;
    if (edge > .687 || (u > .82 && edge > .25)) metal = rgb;
    if (edge > .838) metal = mix(rgb,vec3(.955,.958,.791),.55);
    if (u < .287 && ledge < .156) metal = bronze;
    if (abs(q.y) < .122 && abs(u-.524) < .256) metal = vec3(.196,.777,.663);
    if (abs(ledge-.237) < .056 && u > .809) metal = rgb;
    if (u > .961) metal = vec3(1.,.933,.649);
    rgb = metal;
    a = v_color.a;
  } else if (mode < 42.5) {
    // Taiyin disk, seen through a cold lacquer veil. The crescent and
    // outer brass rule share one circular mask. Nine studs chase its rim.
    if (r > 1.) discard;
    float shadow = length(q - vec2(.327,-.216));
    float lug = floor(theta * 1.43239449 + .5);
    float off = theta - lug * .6981317;
    float jewel = length(vec2(r - .923, off));
    float rib = abs(fract((theta + .074)*8.594367)-.5);
    bool tick = rib < .054 && r > .881 && r < .969;
    float clouds = sin(floor(q.y*42.)*.34) * cos(floor(q.x*42.)*.51);
    vec3 pearl = mix(vec3(.574,.842,.826),vec3(.982,.983,.717),.51 + .22*clouds);
    vec3 dusk = mix(vec3(.012,.036,.094),vec3(.081,.308,.319),.37+.49*r+.08*clouds);
    bool copper = (r>.862 && r<.879) || (r>.967 && r<.985) || tick;
    bool moon = r < .816 && shadow > .782;
    rgb = moon ? pearl : dusk;
    if (copper) rgb = vec3(.89,.61,.24);
    if (jewel < .037) rgb = jewel > .024 ? vec3(.43,.232,.108) : vec3(1.,.911,.613);
    if (moon && (r>.785 || shadow<.81)) rgb = vec3(.988,1.,.95);
    a = v_color.a * (copper || moon || jewel < .037 ? 1. : .81);
  } else if (mode < 43.5) {
    // A metal feather. The vane has comb cuts on both sides and a
    // brighter leading barb, drawn without additive white-out.
    float u = .5 + q.x * .5;
    float bend = sin(u * 3.14159265);
    float ridge = q.y - pW * .271 * bend;
    float vane = abs(ridge) / max(.001,pow(max(.0,bend),.65));
    float barb = fract(u*10. - .846*vane);
    if (vane > .737 || (barb < .11 && vane > .37)) discard;
    rgb *= ridge > 0. ? .496 : .924;
    if (vane < .081 || vane > .641 || u > .923) rgb = vec3(1.,.873,.468);
    else if (barb < .237) rgb = mix(rgb,vec3(.854,.93,.941),.46);
    a = v_color.a;
  } else if (mode < 44.5) {
    // Leizhenzi's gilded thunder rod discharges through the outer cap.
    float d = abs(q.x);
    float lathe = abs(q.y);
    float edge = d > .966 ? .651 : (d > .914 || abs(d - .639)<.061) ? .939 : d > .58 ? .706 : .499;
    if (lathe > edge) discard;
    float ridge = abs(fract(q.x * 12. + q.y * .52) - .5);
    vec3 band = d < .58 && ridge>.32 ? vec3(.281,.126,.13):rgb;
    if (d > .691 && d < .884) band = vec3(.12,.737,.848);
    if (lathe > edge - .132) band = vec3(.204,.063,.072);
    rgb = abs(q.y + .248) < .121 ? vec3(1.,.957,.684) : band * (.809 - q.y * .31);
    a = v_color.a;
  } else if (mode < 45.5) {
    // Dyed silk with gold selvage. The back of the stroke frays into
    // narrow threads, the front comes to a point at the weapon itself.
    float u = q.x * .5 + .5;
    float bow = max(0.,1. - q.x*q.x);
    float d = (q.y - seed * bow) / max(.0001,pW);
    float w = sqrt(bow) * (.36 + .62*u);
    float edge = abs(d) / max(.001,w);
    if (edge > 1.34) discard;
    float thread = sin((d + .096 * sin(u*11.)) * 37. + u*2.);
    float fleck = fract((d + .032 * sin(u*14.)) * 8.42 + u*.19);
    if (edge > 1. && (edge < 1.18 || fleck < .54)) discard;
    if (u < .54 && edge > .23 && fleck < (.54 - u)*1.36) discard;
    vec3 gold = vec3(1.,.724,.268);
    vec3 light = mix(vec3(1.,.98,.87),rgb,.13);
    vec3 body = mix(rgb*.31,rgb*1.22,step(-.15,d));
    if (thread > .72) body += rgb * .17;
    rgb = edge > .91 ? gold : edge > .76 ? rgb*.15 : edge < .126 ? light : body;
    a = v_color.a * smoothstep(.0,.38,u) * (edge > 1. ? .61 : .934);
  } else if (mode < 46.5) {
    // The setting sun behind the Great Sage. Cut the low cloud bank
    // and streamers out of the disc so the distant scene shows through.
    if (r > 1.) discard;
    vec2 px = floor(q*107.)/107.;
    float y = px.y;
    float edge = length(px);
    float drift = px.x + seed*.17;
    float hill = .56 + .06*sin(7.*drift) + .06*cos(17.*drift + y);
    float mist = sin(y*47. + .36*cos(drift*11.) + 1.1*sin(drift*3.));
    if (edge > .94) {
      if (edge < .985 || sin(theta*9. + seed*.72) < -.4) discard;
      rgb = vec3(1.,.847,.42);
    } else if (edge > .909) rgb = vec3(1.,.91,.58);
    else if (y > hill) {
      if (y > hill + .049 && mist < .45) discard;
      rgb = mix(rgb,vec3(1.,.72,.25),.28);
    } else {
      float band = floor(clamp(.44+.67*y,0.,1.)*8.)/8.;
      rgb = mix(vec3(1.,.87,.42),rgb,band);
      if (y > -.48 && mist > .81 && abs(drift) > .31) rgb *= vec3(.86,.56,.51);
      if (y > .23 && mist > .91) discard;
    }
    a = v_color.a;
  } else if (mode < 47.5) {
    // An inked impact fan. All splinters start behind the edge and
    // separate outwards, leaving a transparent window over the contact.
    float k = seed;
    float angle = theta * 4.615 + pW;
    float spoke = floor(angle);
    float grain = hash1(spoke + pW);
    float len = (.39 + grain*.56) * (.71 + .29*smoothstep(.0,.42,k));
    float t = r / len;
    float v = abs(fract(angle) - .5);
    float radius = (.22 + .78*grain) * (1.-t) * (1. - k);
    if (v > radius || t > 1. || t < .13 + .68*k || r > .97) discard;
    rgb = v > radius*.76 ? vec3(.117,.044,.082) :
          v < radius*.229 ? vec3(1.,.977,.864) : mix(rgb,vec3(1.,.78,.27),grain*.63);
    a = v_color.a;
  } else if (mode < 48.5) {
    // Bai Ze's folding bamboo screen. Two ranges painted across the
    // slips, a cinnabar sun, gold end stops and dark lacing.
    vec2 uv = floor(q*vec2(139.,59.))/vec2(139.,59.);
    float blade = floor((uv.x + 1.)*12.5);
    float centre = abs(fract((uv.x + 1.)*12.5)-.5);
    float top = abs(uv.y + .076*sin(blade*.57+seed));
    if (top>.893 || centre>.469) discard;
    vec3 blue = vec3(.041,.157,.184);
    vec3 gold = vec3(1.,.767,.287);
    vec3 silk = vec3(.979,.868,.59);
    float x = uv.x;
    float ridge = .09 - abs(.48*sin(x*6.2) + .08*cos(x*19.) + .033*sin(x*54.));
    float nearest = .467 - abs(.481*sin(x*7.41+.9) + .077*sin(x*26.) + .041*cos(x*67.));
    vec3 paper = mix(silk,rgb,.15+.17*uv.y);
    if (length((uv-vec2(.267,-.352))*vec2(2.35,1.))<.217) paper=vec3(.82,.219,.094);
    if (uv.y>ridge) paper=mix(rgb,blue,.421 + .29*(uv.y-ridge));
    if (uv.y>nearest) paper=blue;
    if (top>.774 || abs(top-.619)<.024) paper=gold;
    if (top>.824 || abs(top-.679)<.029) paper=blue;
    rgb = paper * (.89 + .11*sin(blade+seed) - .28*step(.391,centre));
    a = v_color.a;
  } else if (mode < 49.5) {
    // Raised, overlapping plates. The staggered rows taper to a
    // single keel. Keep the white edges thin against the icy body.
    float v = q.y*.5+.5;
    float width = .99 - .73*v*v;
    float edge = abs(q.x)/width;
    if (edge>1. || v > .989 - .097*edge) discard;
    vec2 cell = vec2(q.x*3.5,v*5.);
    float row = floor(cell.y);
    cell.x += .5*mod(row,2.);
    vec2 d = vec2(fract(cell.x)-.5,fract(cell.y));
    float rim = length(d*vec2(1.,.72));
    float tip = .684 - rim;
    vec3 jade = vec3(.037,.163,.321);
    vec3 pearl = vec3(.843,1.,.957);
    rgb = mix(jade,rgb,.22+.61*rim);
    if (tip<.0) rgb = jade;
    if (abs(tip)<.047 || edge>.941) rgb=pearl;
    if (edge>.978 || abs(q.x)<.018) rgb=vec3(1.,.715,.281);
    a = v_color.a;
  ${WOODCUTS}
  }
`;

export interface BattleSkyUniforms {
  u_battleTone: WebGLUniformLocation | null;
  u_battleCue: WebGLUniformLocation | null;
  u_battleStrike: WebGLUniformLocation | null;
  u_battleSigil: WebGLUniformLocation | null;
  u_reflection: WebGLUniformLocation | null;
}

export interface BattleSky {
  card?: boolean;
  tone: RGB;
  weight: number;
  time: number;
  aspect: number;
  grade: number;
  mode: number;
  reflection?: number;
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
  gl.uniform1i(u.u_reflection,sky.reflection??0);
  gl.uniform4f(u.u_battleTone, ...sky.tone, sky.weight);
  gl.uniform4f(u.u_battleCue, sky.time, sky.aspect, sky.card ? -1-sky.grade : sky.grade, sky.mode);
  gl.uniform4f(u.u_battleStrike, sky.startX, sky.startY, sky.endX, sky.endY);
  gl.uniform4f(u.u_battleSigil, sky.windup, sky.launch, sky.impact, sky.finish);
}

/** Each world is lit by the ability's own clock. The sky continues to
 * unfold between strokes while the contact light follows the actual target. */
const SUN = 0, RIFT = 1, STORM = 2, TIDE = 3, LOTUS = 4, ECLIPSE = 5, FLAME = 6, SAMADHI = 7, DUSK = 8;

function aspectOf(f: MotionFrame): number {
  if (f.action.cast.deityId === 'nuwa') return 16;
  if (f.action.awakened) {
    if (f.action.cast.deityId === 'sun_wukong') return 9;
    if (f.action.cast.deityId === 'nezha') return 10;
    if (f.action.cast.deityId === 'yang_jian') return 11;
    if (f.action.cast.deityId === 'pangu') return 12;
    if (f.action.cast.deityId === 'xingtian') return 13;
    if (f.action.cast.deityId === 'yuanshi') return 14;
    if (f.action.cast.deityId === 'tongtian') return 15;
  }
  if (f.action.cast.deityId === 'ao_bing') return TIDE;
  if (f.action.cast.deityId === 'niu_mowang') return RIFT;
  if (f.action.cast.deityId === 'tang_sanzang') return LOTUS;
  switch (f.action.technique.delivery) {
    case 'avatar': return SUN;
    case 'arrow': return DUSK;
    case 'cleave': case 'blade': case 'eye': return RIFT;
    case 'bolt': return STORM;
    case 'orb': case 'wind': case 'water': return TIDE;
    case 'heal': case 'ward': case 'music': case 'mirror': return LOTUS;
    case 'seal': case 'tower': case 'void': return ECLIPSE;
    case 'fire': return FLAME;
    case 'trinity': case 'silk': return SAMADHI;
    default: return f.action.technique.motif === 'windfire' ? FLAME : SUN;
  }
}

// A second exposure for the ascended company. The brightest terrain detail
// catches it first. Each family has a different direction and decay.
const reflections:Record<string,number>={
  ao_bing:1, yunxiao:1, sha_wujing:1, zhao_gongming:1, zhu_bajie:1, boss_aobing:1,
  wen_zhong:2, leizhenzi:2, boss_wenzhong:2,
  niu_mowang:3, hong_haier:3, boss_niumowang:3,
  fuxi:4, laojun:4, tang_sanzang:4, guanyin:4,
  hou_yi:5, tieshan:5, jiang_ziya:5,
  baize:6, shen_gongbao:6, boss_luohou:6, boss_lijing:6,
};

export function castSky(frame: MotionFrame, zoom: number, offsetX: number, offsetY: number): BattleSky | undefined {
  const { action: a, width, height, windup, launch, recover, home, sweepTarget } = frame;
  if (!a.strong || frame.reduced || !windup || recover >= 1) return;
  const x = (x: number) => (x / width - 0.5) * zoom + 0.5 + offsetX / width;
  const y = (y: number) => (y / height - 0.5) * zoom + 0.5 + offsetY / height;
  // Only the first and last beats carry a wide light pulse. The others
  // retain the floor mark and a small pool immediately below the weapon.
  const strike = a.phase === 'approach' ? 0 : 1 - smooth((a.time - a.contactAt) / 0.46);
  const weight = .158 * windup * (1 - recover) * (a.phase === 'recovery' ?
    0.47 + 0.53 * Math.max(frame.fade, 1 - recover) : 0.34 + 0.66 * frame.fade);
  return {
    tone: a.technique.color, weight, card:a.cast.skillKind==='exclusive',
    reflection:a.awakened||a.cast.deityId.startsWith('boss_')?reflections[a.cast.deityId]:undefined,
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
uniform int u_reflection;

// Angular interpolation at three scales gives a fork an irregular contour.
// The root stays pinned to its cloud, even between consecutive strikes.
float cleft(float x) {
  vec2 n = fract((floor(x)+vec2(0.,1.))*.1031);
  n *= n+33.33;
  return mix(fract(n.x*(n.x+n.x)),fract(n.y*(n.y+n.y)),fract(x))-.5;
}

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
  if(grade<0.) {
    vec2 space = vec2(min(1.72,ratio.x), 1.);
    vec2 q = (screen - mix(start,hit,throwK)) * space;
    float rim = 1.-smoothstep(.025,.436,length(q));
    vec3 field=col*(.346-.324*limb)+tone*(.039+.297*light)*(.5+rim);
    field += tone*rim*(.049+.074*pulse)+light*(1.-groundAlpha)*.068;
    return mix(col,field,weight);
  }
  vec3 wash = tone;
  if (mode == 0) wash = vec3(1.,.22,.065);
  else if (mode == 1) wash = mix(vec3(.82,.215,.109), tone, .33);
  else if (mode == 2) wash = vec3(.38,.34,1.);
  else if (mode == 3) wash = vec3(.085,.59,.91);
  else if (mode == 4) wash = mix(vec3(.31,.84,.61), tone, .57);
  else if (mode == 5) wash = vec3(.455,.19,.76);
  else if (mode == 9) wash = vec3(.11,.33,.34);
  else if (mode == 10) wash = vec3(.18,.62,.55);
  else if (mode == 11) wash = vec3(.19,.22,.55);
  else if (mode == 12) wash = vec3(.128,.543,.523);
  else if (mode == 13) wash = vec3(.807,.171,.081);
  else if (mode == 14) wash = vec3(.117,.379,.635);
  else if (mode == 15) wash = vec3(.488,.147,.337);
  else if (mode == 16) wash = vec3(.096,.317,.486);
  vec3 shade = col * (.36 - .28 * limb) + light * (.18 + wash * (.52 + .21 * crown));
  shade += wash * (.035 + .085 * crown) * (1. - groundAlpha * .6);

  // A seal rises over the actual far plane. Its stepped penumbra and
  // cut-out spokes stay behind palace roofs, clouds and the battle floor.
  if (screen.y < .6 && groundAlpha < .995) {
    vec2 zenith = vec2(.5, mode == 4 ? .161 : .204);
    vec2 d = (floor(screen * ratio * 432.) + .5) / 432. - zenith * ratio;
    float size = (.055 + .043 * up + .014 * grade + .02 * pulse) * min(1.,ratio.x * 1.42);
    // The sky textures omit rows already hidden by the stage.
    float nativeWidth = float(textureSize(u_farTex, 0).x);
    vec2 native = vec2(nativeWidth, nativeWidth * .5625);
    vec2 pixel = floor(sky * native) + .5;
    bool etched = u_realm == 4 || u_realm == 5;
    if (etched) {
      // The blood moon and the dark star are painted into the background.
      // Follow the source pixels through zoom, recoil and parallax.
      d = (pixel - native * vec2(.5, (u_realm == 4 ? 74. : 85.) / 432.)) / native.y;
      size = (u_realm == 4 ? .103 : .107) * (1. + pulse * .075);
    } else if (u_realm == 3) {
      // Light passes through the actual opening in the gate.
      d = (ground - vec2(.5,.184)) * vec2(1.7778,1.);
      size = .048 + .009 * up + .012 * pulse;
    }
    float r = length(d);
    float arc = r / size;
    float sun = 1. - smoothstep(.978,1.022,arc);
    float halo = max(0.,1. - arc * .28);
    vec3 skyInk = wash * halo * (.22 + .13 * grade);
    if (u_realm == 2) {
      // Light the two eyes of the bronze furnace mask, leaving its face
      // intact. The source artwork registers its eyes at (555/597, 105).
      vec2 eye = vec2(abs(pixel.x - 576.) - 21.,pixel.y - 105.);
      float gap = abs(eye.y + eye.x * .25);
      float pupil = battleLine(gap,3.1) * battleLine(eye.x,16.);
      float flare = battleLine(gap,1.62) * battleLine(eye.x,67.);
      float fire = 1. - smoothstep(1.,38.,length(eye * vec2(.78,1.44)));
      vec3 flame = mode == 0 ? vec3(1.,.56,.07) : tone;
      skyInk = flame * (fire * (.54 + .32 * grade) + flare * (.22 + .73 * pulse));
      skyInk += (.46 + flame * .51) * pupil * (.78 + .61 * pulse);
      float wisp = .5 + .5 * cos(pixel.y * .084 + t * 2.48 + eye.x * .052);
      float embers = smoothstep(.79,.97,wisp) * smoothstep(57.,177.,eye.x);
      skyInk += flame * embers * light * (.36 + .42 * up);
    } else if (mode == 0 || mode == 4 || mode == 5) {
      float phi = atan(d.y, d.x + .0001);
      float tip = cos(phi * (mode == 4 ? 8. : 12.) - t * .54);
      float petals = 1.16 + .24 * abs(tip) + .06 * grade;
      float cog = battleLine(arc - petals,.037) * smoothstep(.07,.8,abs(tip));
      float ray = smoothstep(.72,1.,tip) * smoothstep(1.16,1.29,arc) * halo * halo;
      vec3 rim = mode == 0 ? vec3(1.,.65,.18) : tone;
      vec3 core = mode == 5 ? vec3(.028,.012,.06) : mix(wash,vec3(1.,.96,.62), .21 + .27 * up);
      // Carve the same scene texture back into the illuminated disc.
      core *= .76 + floor(light * 6.) * .066;
      if (mode == 4) {
        float curl = .5 + .5 * cos(phi * 8. - t * .54);
        float petals = .54 + .38 * curl;
        float sepals = .3 + .26 * (1. - curl);
        float leaf = battleLine(arc - petals,.041) + battleLine(arc - sepals,.047);
        float pearl = 1. - smoothstep(.12,.35,arc);
        core = mix(vec3(.041,.11,.17),core,.18 + .55 * (1. - smoothstep(petals - .27,petals,arc)));
        core += mix(tone,vec3(1.,.93,.53),.65) * (pearl + .73 * leaf);
      }
      skyInk += rim * (.41 * cog + .21 * ray + .71 * battleLine(arc - 1., .054));
      if (grade > .43) {
        float ext = 1.57 + .07 * sin(t * 2.);
        skyInk += rim * battleLine(arc - ext, .025) * smoothstep(-.5,.2,cos(phi * 6. + t * .63)) * .65;
      }
      float fill = etched ? .17 + .34 * light : u_realm == 3 ? .46 : .96;
      shade = mix(shade, core, sun * (1. - groundAlpha) * fill);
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
  // Lower the horizon contrast before introducing the foreground light.
  // The centre aisle stays dark enough to frame the moving outline.
  float centre = smoothstep(.0,.33,screen.y) * (1. - smoothstep(.71,1.,screen.y));
  shade *= .81 - .27 * centre;
  if (mode == 16) {
    // A rent in the firmament. Colour floods into the broken edges
    // as the five fragments separate. The seam knits from left to right.
    vec2 cloth = p / ratio;
    float x = cloth.x;
    float crack = abs(fract(3.71*x)-.5) + .35*abs(fract(x*9.1)-.5) +
                  .15*abs(fract(x*19.2)-.5);
    float dy = cloth.y - .075 - crack*.148;
    float lip = abs(dy);
    if (lip < .26) {
      float join = smoothstep(x-.21,x+.21,throwK*1.5-.25);
      float breadth = (.071+.024*sin(x*23.))*(1.-join) + .004;
      vec3 gold = vec3(1.,.77,.34);
      vec3 glass = .54 + .454*cos(vec3(.0,4.19,2.09) + x*6.283 + .26*t);
      float thread = battleLine(lip-breadth,.0046);
      float seam = 1. - smoothstep(.0,.073,abs(lip-breadth));
      vec3 mosaic = mix(vec3(.012,.016,.074),glass,.37*floor(crack*8.)*.125);
      if (lip < breadth) shade = mix(shade,mosaic,.883);
      shade += (.61 + .12*join) * (mix(glass,gold,join) * seam + gold * thread);
      float fall = 1. - smoothstep(.0,.25,max(.0,dy-breadth));
      float ray = pow(abs(cos((x+.18*dy)*61. + t*.65)),10.);
      if (dy > breadth) shade += glass * ray * fall * (.08+.21*join);
    }
  } else if (mode == 1) {
    float ramp = smoothstep(.14,.97,throwK);
    float heightK = max(-local.y,0.);
    float path = .67 * local.y * sign(hit.x - start.x);
    float delta = local.x - path;
    float h = smoothstep(-.03,.15, heightK) + (1. - smoothstep(.15,.33,abs(local.y))) * pulse;
    float opacity = min(1.,h) * ramp * (.24 + .74 * pulse);
    shade *= 1. - battleLine(delta,.089) * opacity * .82;
    shade += (tone * battleLine(delta,.036) * .61 + vec3(.96,.85,.71) * battleLine(delta,.006)) * opacity;
  } else if (mode == 2 || mode == 14) {
    // The storm gathers on the horizon. Lightning descending onto a unit
    // belongs to the physical spell, not the sky behind the other rank.
    float leader = floor(max(0.,t)*5.);
    float u = local.x * .96;
    float spine = .098*cleft(u*7.+21.) + .045*cleft(u*31.+13.+leader) + .021*cleft(u*107.+leader*7.);
    float delta = p.y - .116 - .082*abs(u) - spine;
    float slot = fract(u*4.8+.71);
    float tail = slot-.26;
    float fork = delta + tail*(u<0.?.19:-.16) + .02*cleft(u*83.+leader)*tail;
    float branch = battleLine(fork,.0026)*(1.-smoothstep(.08,.52,tail))*step(0.,tail);
    float power = pulse + .23 * throwK + .24 * grade;
    float extent = 1. - smoothstep(.12,.53 + grade * .16,abs(local.x));
    vec3 bolt = tone * battleLine(delta,.035) * .47 + vec3(.91,.97,1.) * (battleLine(delta,.0038)+.75*branch);
    shade += bolt * (.39 + .43 * power) * extent * (1. - groundAlpha);
    shade += tone * battleLine(local.x,.073) * pulse * .37 * crown;
    if (mode == 14) {
      // The two branches chase each other along the storm front before
      // the standard delivers the energy to a single selected file.
      float strand = delta + .038 * cos(p.x*43. - 5.*t);
      shade *= .644 + .204 * crown;
      shade += vec3(.36,.998,.952) * battleLine(strand,.0073) * (.39+.53*up) * extent * (1.-groundAlpha);
      float ring = length(local*vec2(.65,2.164));
      shade += tone * battleLine(ring-.153,.027) * .62 * pulse * groundAlpha;
    }
  } else if (mode == 15) {
    // A second pair of crossed blades lights only the ground, leaving
    // the existing moon and four suspended swords visible in the sky.
    float axis = abs(abs(local.x) - abs(local.y)*1.017);
    float reach = 1. - smoothstep(.037,.59,length(local));
    float steel = battleLine(axis,.0062) + .48 * battleLine(axis,.036);
    vec3 hard = local.x*local.y > .0 ? vec3(.289,.793,1.) : vec3(.961,.321,.144);
    shade *= .694 + .19 * crown;
    shade += hard * steel * pulse * groundAlpha * reach;
  } else if (mode == 3 || mode == 4) {
    float lane = length((p-start*ratio)*vec2(1.,2.2));
    float ripple = lane * 20. - t * 6. + .35 * sin(lane*17. - t);
    float shine = smoothstep(.73,.97,sin(ripple));
    shade += tone * shine * (.14 + grade*.09) * groundAlpha * (1. - smoothstep(.4,1.85,lane));
  } else if (mode == 6) {
    float phase = dot(floor(ground * vec2(768.,432.)), vec2(.12,-.043));
    float lava = abs(sin(phase + t * 1.81 + sin(phase * 1.6 - t)));
    shade += vec3(1.,.31,.035) * smoothstep(.79,1.,lava) * light * (.36 + .41 * grade);
  } else if (mode == 7) {
    // Keep the gold points of the hero and spear brighter than the moon,
    // banners and fire. The red light only catches the floor near the hit.
    float far = smoothstep(.088,.72, length(local * vec2(.66,1.)));
    float ink = (.36 + .17 * throwK + .22 * far) * (.77 + .23 * up);
    shade = mix(shade, shade * vec3(.28,.17,.29), ink);
    float ray = local.y - local.x * .168;
    float dash = battleLine(ray, .028) + battleLine(ray, .092) * .43;
    shade += tone * dash * pulse * .4 * (1. - smoothstep(.046,.53,abs(local.x)));
  } else if (mode == 8) {
    vec3 ink = mix(vec3(.089,.076,.178), vec3(.356,.103,.037), crown);
    float dawn = smoothstep(.08,.76,light) * crown;
    shade = shade * (.41 + .11 * pulse) + ink * (.23 + .48 * light);
    shade += dawn * vec3(.68,.218,.047) * (.47 + .38 * up);
    float wake = battleLine(local.y + .053 * local.x,.043);
    shade += tone * wake * .41 * pulse * (1. - smoothstep(.03,.37,abs(local.x)));
  } else if (mode == 9 || mode == 10 || mode == 11) {
    vec2 dome = (floor(screen * ratio * 432. + .5) / 432.) - vec2(.5 * ratio.x, .18);
    vec3 top = mode == 9 ? vec3(1.,.586,.165) : mode == 10 ? vec3(.61,1.,.83) : vec3(.647,.748,1.);
    float axis = dome.x / (.18 + max(.0,dome.y));
    float shafts = cos(axis * 13. + sin(axis * 7. - t)) * .62 + .45 * cos(30. * axis + .63 * t);
    float horizon = 1. - smoothstep(.035,.383,abs(dome.y));
    float gleam = (.29 + .71 * smoothstep(.14,1.,shafts)) * (.29 + .71 * horizon);
    shade *= (mode == 10 ? .44 : .61) + .24 * crown;
    shade += top * (light * .6 + .142 * gleam) * crown * (1. - groundAlpha);
    float under = length(local * vec2(1.,2.49));
    float wave = battleLine(under - .085 - (1. - pulse) * .267,.019);
    shade += top * wave * pulse * (.393 + .186 * up) * groundAlpha;
  } else if (mode == 12 || mode == 13) {
    // Split the sky behind the performer. The seam meets this strike's
    // actual contact; secondary impacts drag it across the existing sky.
    bool genesis = mode == 12;
    vec2 grid = floor(local * 283.) / 283.;
    float band = floor(grid.y * 49.);
    float bend = sin(band * 1.57) * .013 + sin(band * .89) * .014;
    float axis = grid.x + .368 * grid.y + bend;
    float aperture = .037 * pulse + .074 * throwK * abs(grid.y);
    float seam = abs(axis) - aperture;
    float face = 1. - smoothstep(.0,.018,seam);
    float edge = battleLine(seam,.016);
    float reach = smoothstep(-.09,.013,up * .662+grid.y) * (1. - smoothstep(.084,.294,grid.y));
    float web = battleLine(axis + .277*abs(sin(grid.y*3.)),.005);
    vec3 amber = vec3(1.,.561,.122), pearl = vec3(.431,1.,.934);
    vec3 border = genesis ? pearl : amber;
    vec3 gap = genesis ? vec3(.097,.049,.134) : vec3(.497,.077,.032);
    shade *= .646 + .227 * crown;
    shade = mix(shade,gap,reach * face * .841);
    shade += reach * border * (.684 * edge + .417 * web) * (.473+.527*throwK);
    shade += reach * amber * battleLine(seam,.047) * (.417 + .491 * pulse);
  }
  if (u_reflection > 0 && groundAlpha>.025 && release<.001) {
    // Foreshorten the same ripples in landscape and portrait. The locus
    // travels with the weapon. The floor itself stays under the camera.
    vec2 foot = (p-mix(start,hit,throwK)*ratio)*vec2(1.,2.45);
    vec2 pattern = floor(ground*vec2(768.,432.));
    float ink = smoothstep(.05,.47,light) * groundAlpha;
    float spread = length(foot);
    float pool = 1.-smoothstep(.06,.53+.21*pulse,spread);
    float glow = 0.;
    vec3 rim = tone;
    if (u_reflection==1) {
      float shift = cleft(.43*pattern.y+floor(t*5.));
      float sheet = length(foot+vec2(.067*shift,.019*shift));
      float tide = sin(sheet*54.-6.5*t+5.*shift);
      glow = smoothstep(.63,1.,tide)*pool + .38*battleLine(foot.x+.038*shift,.053)*crown;
      rim = mix(tone,vec3(.27,.98,.91),.54);
    } else if (u_reflection==2) {
      float fork = foot.x+.042*cleft(pattern.y*.24)+.093*cleft(pattern.y*.063);
      glow = battleLine(fork,.067)*.67 + battleLine(abs(fork)-.093,.01)*pool;
      rim = vec3(.6,.72,1.);
    } else if (u_reflection==3) {
      float seam = abs(foot.x+.16*cleft(pattern.y*.04)) + abs(foot.y-.015)*.51;
      glow = battleLine(seam-.39*throwK,.022)+smoothstep(.63,1.,sin(seam*87.-3.*t))*pool;
      rim = vec3(1.,.354,.066);
    } else if (u_reflection==4) {
      float pillar=foot.x+.091*foot.y;
      float silk=sin(pillar*29.+.91*t)+sin(pillar*103.-t)*.37;
      glow=pool*(.5+.5*silk)+.5*battleLine(abs(pillar)-.127,.022);
      rim=mix(tone,vec3(1.,.89,.49),.49);
    } else if (u_reflection==5) {
      float shaft=foot.x*.7+foot.y*.28;
      glow=pool*smoothstep(.26,.84,sin(shaft*46.+6.*t))+.56*battleLine(shaft,.113);
    } else {
      float ring=length(floorPos);
      float phi=atan(floorPos.y,floorPos.x+.0001);
      float fan=pow(max(0.,cos(phi*12.+t)),5.);
      glow=battleLine(ring-.28-.125*throwK,.017)+fan*pool;
    }
    shade += rim*(.27+.34*pulse)*glow*ink;
  }
  float field = 1. - smoothstep(.03,.43 + .12*grade,distanceToHit);
  shade += tone * field * field * (.044 + .095 * throwK + .52 * pulse);
  if (release > .001) {
    float echo = length(local);
    float rise = smoothstep(0.,.18,release) * (1. - smoothstep(.17,.65,release));
    float phi = atan(local.y,local.x + .0001);
    float sunburst = .38 + .44 * sin(phi * 57.) + .29 * cos(phi * 91.);
    float rim = battleLine(echo - .18 - release * .7,.018 + release * .034);
    float reach = smoothstep(.047,.17,echo) * (1. - smoothstep(.21,.52,echo));
    float rays = (smoothstep(.53,1.,sunburst) + .48 * rim) * reach * rise;
    float shaft = local.x / (.08 + .25 * echo);
    float silk = max(0.,cos(shaft * 23.) * .61 + .31 * cos(shaft * 37.));
    float veil = battleLine(shaft,.95) * smoothstep(-.04,.15,-local.y) * (.35 + silk);
    vec3 gold = mix(tone,vec3(1.,.82,.32),.48);
    // The last line runs from the attacker through the defeated unit.
    // Darken the distant plate for a beat, keeping damage and HUD untouched.
    vec2 axis=(hit-start)*ratio;
    axis=length(axis)>.001?normalize(axis):vec2(.79,-.613);
    float along=dot(local,axis);
    float across=dot(local,vec2(-axis.y,axis.x));
    float widthK=.005+.066*rise*max(0.,1.-1.83*abs(along));
    float edge=across+.012*cleft(along*34.);
    float tip=1.-smoothstep(.18,.66,abs(along));
    float stroke=battleLine(edge,widthK)*tip;
    float nib=battleLine(edge-widthK*.87,.0041)*tip*smoothstep(.15,.78,rise);
    float streak=step(.18,fract((across+.045*cleft(along*5.))*64.+along*1.2));
    vec3 paper=vec3(.028,.015,.061)+vec3(.28,.113,.064)*smoothstep(.19,.79,light);
    shade=mix(shade,paper,rise*.91);
    shade += gold * (rays * .53 + rise * veil * .57 + .27 * rim * (1. - release));
    shade += rise*(vec3(1.,.94,.72)*nib*.74+gold*stroke*(.19+.65*streak));
  }
  return mix(col, max(vec3(0.),shade), weight);
}
`;
