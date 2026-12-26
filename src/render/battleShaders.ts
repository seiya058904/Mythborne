import { BACKDROP_ILLUMINATE_GLSL, FX_BATCH_HEAD, FX_BATCH_TAIL } from './shaders';
import { BATTLE_SKY_GLSL, BATTLE_STROKE_GLSL, bindBattleSky } from './battleSky';
import { BATTLE_REALMS_GLSL } from './realmShaders';
import { armourySheets, ceremonialIcons, weaponMount } from './ceremonialWeapons';

export { bindBattleSky, armourySheets, ceremonialIcons, weaponMount };

export const BATTLE_BACKDROP_FS = `#version 300 es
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
${BATTLE_REALMS_GLSL}
${BACKDROP_ILLUMINATE_GLSL}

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
  if (u_realm == 2) {
    vec4 rim=furnaceStage(ground);
    vec3 ash=vec3(0.);
    if (rim.a<1.) ash=furnaceSky(sky);
    vec3 base=cinders(mix(ash,rim.rgb,rim.a),ground);
    fragColor=vec4(battleSky(base,screen,sky,ground,rim.a)*u_exposure,1.);
    return;
  }
  if (u_realm == 3) {
    vec4 stage=heavenlyStage(ground);
    vec3 cloud=vec3(0.);
    if (stage.a<1.) cloud=heavenlySky(sky);
    vec3 base=godbeam(mix(cloud,stage.rgb,stage.a),ground);
    fragColor=vec4(battleSky(base,screen,sky,ground,stage.a)*u_exposure,1.);
    return;
  }
  if (u_realm == 4) {
    vec4 stage=swordStone(ground);
    vec3 skyColor=vec3(0.);
    if (stage.a<1.) skyColor=eclipseSky(sky);
    vec3 base=rainAndSwords(mix(skyColor,stage.rgb,stage.a),sky,ground);
    fragColor=vec4(battleSky(base,screen,sky,ground,stage.a)*u_exposure,1.);
    return;
  }
  if (u_realm == 5) {
    vec4 stage=observatory(ground);
    vec3 universe=vec3(0.);
    if (stage.a<1.) universe=cosmosSky(sky);
    vec3 base=mix(universe,stage.rgb,stage.a);
    fragColor=vec4(battleSky(base,screen,sky,ground,stage.a)*u_exposure,1.);
    return;
  }
  vec4 stage = texture(u_midTex, ground);
  vec3 col = vec3(0.);
  if (stage.a < 1.) {
    col = texture(u_farTex, sky).rgb;
    if (u_dynamic) col = illuminate(col, sky);
  }
  vec3 lit = battleSky(mix(col, stage.rgb, stage.a), screen, sky, ground, stage.a);
  fragColor = vec4(lit * u_exposure, 1.0);
}
`;

export const BATTLE_FX_BATCH_FS = `${FX_BATCH_HEAD}if(mode>=8.5){\n${BATTLE_STROKE_GLSL}\n}else ${FX_BATCH_TAIL}`;
