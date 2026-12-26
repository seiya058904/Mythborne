import type { GlEngine } from './glEngine';
import type { BattleSky } from './battleSky';
import type { BattleImpact } from './battleImpact';
import type { FormationField } from './battleArrayFx';
import type { ScrollCast } from './battleScroll';
import type { MotionFrame, Point } from './battleMotion';
import type { FxSystem } from './fxSystem';
import type { SignatureVfxId } from '../types';

export interface BattleFxHooks {
  createImpact(): BattleImpact;
  castSky(frame: MotionFrame, zoom: number, offsetX: number, offsetY: number): BattleSky | undefined;
  createScroll(
    kind: 'art' | 'array' | 'guardian',
    id: string,
    targets: Point[],
    width: number,
    height: number,
    quiet: boolean,
  ): ScrollCast;
  unfoldFormation(fx: FxSystem, field: FormationField, width: number, height: number, broken: boolean): void;
  playSignatureVfx(
    fx: FxSystem,
    vfx: SignatureVfxId,
    origin: Point,
    targets: Point[],
    tier: 'basic' | 'ultimate' | 'exclusive' | 'treasure' | boolean,
    propId?: string,
  ): void;
  submitGround(
    engine: GlEngine,
    frame: MotionFrame | null,
    turbo: boolean,
    reducedMotion: boolean,
    activeArrays: FormationField[],
    deployment: number[],
    time: number,
  ): void;
  submitActionOverlay(engine: GlEngine, frame: MotionFrame, turbo: boolean, reducedMotion: boolean): void;
  submitChargedEdge(engine: GlEngine, frame: MotionFrame, turbo: boolean): void;
  drawIntercession(
    engine: GlEngine,
    face: string,
    targets: Point[],
    origin: Point,
    height: number,
    progress: number,
  ): void;
  isPaintedFrame(frame: MotionFrame): boolean;
}

let hooks: BattleFxHooks | null = null;

export function registerBattleFx(next: BattleFxHooks): void {
  hooks = next;
}

export function getBattleFx(): BattleFxHooks | null {
  return hooks;
}
