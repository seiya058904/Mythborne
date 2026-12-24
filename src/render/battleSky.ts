import { smooth, type MotionFrame, type RGB } from './battleMotion';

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

export function castSky(frame: MotionFrame, zoom: number, offsetX: number, offsetY: number): BattleSky | undefined {
  const { action: a, width, height, windup, launch, recover, actor, sweepTarget } = frame;
  if (!a.strong || frame.reduced || !windup || recover >= 1) return;
  const x = (x: number) => (x / width - 0.5) * zoom + 0.5 + offsetX / width;
  const y = (y: number) => (y / height - 0.5) * zoom + 0.5 + offsetY / height;
  return {
    tone: a.technique.color,
    weight: windup * (1 - recover),
    time: a.time, aspect: width / height, grade: 0, mode: 0,
    startX: x(actor.x), startY: y(actor.y), endX: x(sweepTarget.x), endY: y(sweepTarget.y),
    windup, launch, impact: a.phase === 'approach' ? 0 : 1 - smooth((a.time - a.contactAt) / 0.41), finish: 0,
  };
}

export const BATTLE_SKY_GLSL = `
uniform vec4 u_battleTone;
uniform vec4 u_battleCue;
uniform vec4 u_battleStrike;
uniform vec4 u_battleSigil;

vec3 battleSky(vec3 col, vec2 screen, vec2 sky, vec2 ground, float groundAlpha) {
  if (u_battleTone.a <= .001) return col;
  vec2 d = (screen - u_battleStrike.zw) * vec2(u_battleCue.y, 1.);
  float spot = 1. - smoothstep(.03,.45, length(d));
  vec3 shade = col * (.47 + .34 * spot);
  shade += u_battleTone.rgb * spot * u_battleSigil.z * .28;
  return mix(col, shade, u_battleTone.a);
}
`;
