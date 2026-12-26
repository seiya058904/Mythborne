import { DEITIES } from '../data/deities';
import { paintOmen } from './battleOmen';
import { drawAction, drawChargedEdge, playImpact } from './battleActionFx';
import { castSky } from './battleSky';
import { BattleImpact } from './battleImpact';
import { drawFormations, unfoldFormation } from './battleArrayFx';
import { ScrollCast, drawIntercession } from './battleScroll';
import { SkillTrack, smooth } from './battleMotion';
import { drawApparition, hasTechnique, hasVision, invocation, paintHeaven } from './battleVision';
import { drawCardSkill } from './battleCards';
import { drawMartial, martialActor, martialPose } from './battleMartial';
import { drawGrace } from './battleGrace';
import { drawMystery } from './battleMysteries';
import { drawStrikeArt } from './battleStrikeArt';
import { cardScenery } from './cardStage';
import { registerBattleFx } from './battleFxBridge';

registerBattleFx({
  createImpact: () => new BattleImpact(),
  castSky: (frame, zoom, offsetX, offsetY) => castSky(frame, zoom, offsetX, offsetY),
  createScroll: (kind, id, targets, width, height, quiet) => new ScrollCast(kind, id, targets, width, height, quiet),
  unfoldFormation: (fx, field, width, height, broken) => unfoldFormation(fx, field, width, height, broken),
  playSignatureVfx(fx, vfx, origin, targets, tier, propId) {
    const kind = tier === 'basic' || tier === false ? 'basic' : tier === 'exclusive' ? 'exclusive' : 'ultimate';
    const def = Object.values(DEITIES).find((d) => (kind === 'exclusive' ? d.exclusive.skill : d[kind]).vfx === vfx);
    const a = new SkillTrack(
      {
        type: 'cast',
        deityId: def?.id ?? '',
        casterUid: '',
        targetUids: [],
        vfx,
        propId,
        skillName: '',
        skillKind: kind,
      },
      [],
      false,
    );
    a.advance(a.contactAt);
    for (const dest of targets.length ? targets : [origin]) {
      playImpact(fx, a.sample(origin, dest, 1280, 720, fx.reducedMotion));
    }
  },
  submitGround(engine, frame, turbo, reducedMotion, activeArrays, deployment, time) {
    if (frame && !turbo) paintHeaven(engine, frame);
    if (frame && !turbo) cardScenery(engine, frame);
    engine.beginFxBatch();
    if (activeArrays.length) {
      drawFormations(engine, activeArrays, deployment, time, reducedMotion, !!frame?.action.strong);
    }
    if (frame && !turbo && !hasVision(frame) && !hasTechnique(frame)) {
      paintOmen(engine, frame);
    }
  },
  submitActionOverlay(engine, f, turbo, reducedMotion) {
    // Weapon shaders follow the same stopped clock as the physical pose.
    const clock = f.action.time * (reducedMotion ? 0.28 : 1);
    const actor = !turbo && martialActor(f);
    const archer = actor && actor[1] === 'bow';
    if (!turbo && !archer && hasVision(f) && (!actor || !f.action.index)) {
      drawApparition(engine, f, actor ? martialPose(f, 0.257) : undefined);
    }
    const handoff = actor && !archer && hasVision(f) ? smooth((invocation(f).release - 0.526) / 0.105) : 1;
    if (!turbo && !f.reduced) drawStrikeArt(engine, f, handoff);
    if (actor) drawMartial(engine, f, handoff * smooth(f.windup * 1.72) * f.fade);
    else if (!turbo && hasTechnique(f)) drawCardSkill(engine, f);
    else if (turbo || !hasVision(f) || !(f.action.support ? drawGrace(engine, f) : drawMystery(engine, f))) {
      drawAction(engine, clock, f, turbo);
    }
  },
  submitChargedEdge(engine, frame, turbo) {
    if (!turbo && !hasVision(frame) && !hasTechnique(frame)) {
      drawChargedEdge(engine, frame);
    }
  },
  drawIntercession(engine, face, targets, origin, height, progress) {
    drawIntercession(engine, face, targets, origin, height, progress);
  },
  isPaintedFrame(frame) {
    return hasVision(frame) || hasTechnique(frame);
  },
});
