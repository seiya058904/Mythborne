import { FX_BATCH_HEAD } from './shaders';
import { BATTLE_SKY_GLSL, BATTLE_STROKE_GLSL, bindBattleSky } from './battleSky';
import { REALM_DEFS, REALM_HEAD_GLSL } from './realmShaders';
import { armourySheets, ceremonialIcons, weaponMount } from './ceremonialWeapons';

export { bindBattleSky, armourySheets, ceremonialIcons, weaponMount };

export type BattleRealmId = 1 | 2 | 3 | 4 | 5;
export const BATTLE_REALM_IDS: readonly BattleRealmId[] = [1, 2, 3, 4, 5];

const REALM_BODY: Record<BattleRealmId, string> = {
  1: `stage=tidalStage(ground);\n  if (stage.a<1.) col=tidalSky(sky);\n  base=mix(col,stage.rgb,stage.a);`,
  2: `stage=furnaceStage(ground);\n  if (stage.a<1.) col=furnaceSky(sky);\n  base=cinders(mix(col,stage.rgb,stage.a),ground);`,
  3: `stage=heavenlyStage(ground);\n  if (stage.a<1.) col=heavenlySky(sky);\n  base=godbeam(mix(col,stage.rgb,stage.a),ground);`,
  4: `stage=swordStone(ground);\n  if (stage.a<1.) col=eclipseSky(sky);\n  base=rainAndSwords(mix(col,stage.rgb,stage.a),sky,ground);`,
  5: `stage=observatory(ground);\n  if (stage.a<1.) col=cosmosSky(sky);\n  base=mix(col,stage.rgb,stage.a);`,
};

function buildRealmFs(realm: BattleRealmId, withSky: boolean): string {
  return `#version 300 es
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
const int u_realm = ${realm};
out vec4 fragColor;

${withSky ? BATTLE_SKY_GLSL : ''}
${REALM_HEAD_GLSL}
${REALM_DEFS[realm]}

void main() {
  vec2 screen = vec2(v_uv.x, 1.0 - v_uv.y);
  vec2 sky = u_farRect.xy + u_farRect.zw * screen;
  vec2 ground = u_midRect.xy + u_midRect.zw * screen;
  vec4 stage;
  vec3 col = vec3(0.);
  vec3 base;
  ${REALM_BODY[realm]}
  ${withSky ? 'vec3 lit = battleSky(base, screen, sky, ground, stage.a);' : 'vec3 lit = base;'}
  fragColor = vec4(lit * u_exposure, 1.0);
}
`;
}

// Compile each realm independently (and split sky-less normal frames from
// strong-skill sky overlays) so ANGLE compiles all shaders in parallel and
// ordinary battle frames execute with minimal VGPR pressure.
export const REALM_PLAIN_FS: Record<BattleRealmId, string> = {
  1: buildRealmFs(1, false),
  2: buildRealmFs(2, false),
  3: buildRealmFs(3, false),
  4: buildRealmFs(4, false),
  5: buildRealmFs(5, false),
};

export const REALM_SKY_FS: Record<BattleRealmId, string> = {
  1: buildRealmFs(1, true),
  2: buildRealmFs(2, true),
  3: buildRealmFs(3, true),
  4: buildRealmFs(4, true),
  5: buildRealmFs(5, true),
};

// Partition the 66 procedural battle stroke modes (9..75) across 6 lean
// parallel fragment programs. Modes < 8.5 stay on the boot FX_BATCH_FS.
// Band 1..3 use the coarse pixel grid (mode < 39.5); bands 4..6 use the
// fine inlay grid (mode > 39.5), matching BATTLE_STROKE_GLSL exactly.
const FX_STROKE_CUTS = [19.5, 30.5, 39.5, 50.5, 61.5] as const;

export function fxStrokeBand(mode: number): number {
  if (mode < 8.5) return 0;
  if (mode < 19.5) return 1;
  if (mode < 30.5) return 2;
  if (mode < 39.5) return 3;
  if (mode < 50.5) return 4;
  if (mode < 61.5) return 5;
  return 6;
}

export function splitStrokeBands(src: string = BATTLE_STROKE_GLSL): string[] {
  const firstRe = /if\s*\(\s*mode\s*<\s*([0-9.]+)\s*\)\s*\{/;
  const firstMatch = firstRe.exec(src);
  if (!firstMatch) throw new Error('FX stroke band split failed: missing opening mode branch');
  const branches: Array<{ maxMode: number; body: string }> = [];
  let maxMode = Number(firstMatch[1]);
  let bodyStart = firstMatch.index + firstMatch[0].length;
  let i = bodyStart;
  let depth = 1;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '/') {
      const nl = src.indexOf('\n', i + 2);
      i = nl < 0 ? n : nl + 1;
      continue;
    }
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end < 0 ? n : end + 2;
      continue;
    }
    if (ch === '{') {
      depth++;
      i++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        branches.push({ maxMode, body: src.slice(bodyStart, i) });
        const rest = src.slice(i + 1);
        const elseIf = /^\s*else\s+if\s*\(\s*mode\s*<\s*([0-9.]+)\s*\)\s*\{/.exec(rest);
        if (elseIf) {
          maxMode = Number(elseIf[1]);
          i = i + 1 + elseIf[0].length;
          bodyStart = i;
          depth = 1;
          continue;
        }
        const elseOnly = /^\s*else\s*\{/.exec(rest);
        if (elseOnly) {
          maxMode = Infinity;
          i = i + 1 + elseOnly[0].length;
          bodyStart = i;
          depth = 1;
          continue;
        }
        break;
      }
      i++;
    } else {
      i++;
    }
  }
  const bands: Array<Array<{ maxMode: number; body: string }>> = Array.from(
    { length: FX_STROKE_CUTS.length + 1 },
    () => [],
  );
  for (const br of branches) {
    let bandIdx: number = FX_STROKE_CUTS.length;
    for (let b = 0; b < FX_STROKE_CUTS.length; b++) {
      if (br.maxMode <= FX_STROKE_CUTS[b]) { bandIdx = b; break; }
    }
    bands[bandIdx].push(br);
  }
  return bands.map((list, idx) => {
    const fineGrid = idx >= 3; // mode >= 39.5
    const needClip = idx === 0; // mode < 14.5
    const qExpr = fineGrid
      ? '2. * (floor((v_local + .5) * v_size) + .5) / max(v_size, vec2(1.)) - 1.'
      : '2. * p / max(v_size, vec2(1.))';
    const chain = list.map((br, j) => {
      if (j === 0) return Number.isFinite(br.maxMode) ? `  if (mode < ${br.maxMode}) {${br.body}` : `  {${br.body}`;
      return Number.isFinite(br.maxMode)
        ? `  } else if (mode < ${br.maxMode}) {${br.body}`
        : `  } else {${br.body}`;
    }).join('') + '\n  }';
    return `${FX_BATCH_HEAD}
  vec2 q = ${qExpr};
  float r = length(q);
  ${needClip ? 'if (r > 1. && mode < 14.5) discard;' : ''}
  float theta = atan(q.y, q.x + .00001);
${chain}
  if (a <= 0.01) discard;
  fragColor = vec4(rgb * a, a);
}
`;
  });
}

export const FX_STROKE_BANDS: readonly string[] = splitStrokeBands();
