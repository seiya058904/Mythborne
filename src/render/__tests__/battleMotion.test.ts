import { describe, expect, it } from 'vitest';
import atlas from '../../../public/assets/props_atlas.json';
import fxAtlas from '../../../public/assets/fx_atlas.json';
import { DEITIES } from '../../data/deities';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { createFreshSave } from '../../engine/saveManager';
import { createBattleState, executeArenaRound } from '../../engine/battleEngine';
import type { BattleEvent, BattleState } from '../../types';
import { BattleChoreographer, calloutLifetime, calloutSpeed, type ChoreoCallbacks, type FloatingCallout, type UnitVisualState } from '../choreographer';
import { FxSystem } from '../fxSystem';
import { SkillTrack, type Cast, type Damage } from '../battleMotion';
import { cudgelPose, drawAction, meleePose, playImpact } from '../battleActionFx';
import type { GlEngine, PropDrawItem } from '../glEngine';

function cast(id: string, tier: Cast['skillKind'] = 'ultimate'): Cast {
  const d = DEITIES[id];
  const skill = tier === 'exclusive' ? d.exclusive.skill : d[tier];
  return { type: 'cast', deityId: id, casterUid: 'actor', skillKind: tier,
    skillName: skill.name, vfx: skill.vfx, propId: skill.propId ?? d.signatureProp, targetUids: ['target'] };
}

function hit(targetUid = 'target'): Damage {
  return { type: 'damage', sourceUid: 'actor', targetUid, amount: 703, shieldAbsorbed: 0, crit: false, elementMod: 'neutral' };
}

function visual(x: number, y: number): UnitVisualState {
  return { x, y, baseX: x, baseY: y, offsetX: 0, offsetY: 0, roll: 0, lift: 0, hitFlash: 0, dissolve: 0,
    tiltX: 0, tiltY: 0, seed: 1, ghosts: [], ghostHpPct: 100, scalePulse: 0 };
}

function timeline(events: BattleEvent[], state?: BattleState) {
  const fallback = { units: [{ uid: 'actor', team: 'player' }, { uid: 'target', team: 'enemy' }] } as BattleState;
  const st = state ?? fallback;
  const visuals = new Map(st.units.map(u => [u.uid, visual(640 + ((u.slot ?? 1) % 3 - 1) * 206, u.team === 'player' ? 385 : 243)]));
  const FX = new FxSystem();
  const director = new BattleChoreographer();
  const dispatched: BattleEvent[] = [];
  const callouts: FloatingCallout[] = [];
  const log: Array<{ name: string; time: number }> = [];
  const alive = new Set(visuals.keys());
  let t = 0;
  const write = (name: string) => { log.push({ name, time: t }); };
  const callbacks: ChoreoCallbacks = {
    onAudioSfx: s => write('sfx:' + s), onFloatingText: c => { callouts.push(c); write(c.cls); }, onStateVisualDirty() {}, onAudioSkill() {}, onDuckBgm() {},
    onAudioCue: cue => write(cue), onBattleEnded: () => write('result'),
    onEventDispatched: ev => {
      dispatched.push(ev);
      if (ev.type === 'death') alive.delete(ev.targetUid);
      if (ev.type === 'heal') alive.add(ev.targetUid);
      write(ev.type);
    },
  };
  director.enqueue(events);
  const step = (speed: 1 | 2 | 3 = 1, skip = false, reduced = false, dt = 1 / 60) => {
    t += dt;
    director.update(dt, speed, reduced, skip, 1280, 720, st, visuals, FX, callbacks);
    director.advanceUnits(visuals, uid => alive.has(uid));
  };
  return { director, FX, dispatched, callbacks, log, callouts, visuals, step, state: st, time: () => t };
}

describe('Causal battle choreography', () => {
  it('holds every actual cudgel contact before shifting HP, including crossed frames and a counter', () => {
    const counter = { ...hit('actor'), sourceUid: 'target', isCounter: true };
    const events = [cast('sun_wukong'), hit(), counter, hit(), hit()];
    const s = timeline(events);
    const contacts: number[] = [];
    let count = 0;
    for (let i = 0; i < 600 && s.director.isBusy(); i++) {
      s.step(1, false, false, i % 11 === 8 ? 0.091 : 1 / 72);
      if (!contacts.length && s.dispatched.length === 1) {
        expect(s.FX.shakeAmp).toBe(0);
        expect(s.visuals.get('target')!.hitFlash).toBe(0);
        expect(s.FX.shockwaves).toHaveLength(0);
      }
      for (const ev of s.dispatched.slice(count)) {
        if (ev.type !== 'damage' || ev.isCounter) continue;
        const f = s.FX.actionFrame!;
        const pose = cudgelPose(f, f.launch);
        const target = s.visuals.get(ev.targetUid)!;
        expect(pose.tip.x).toBeCloseTo(target.x, 4);
        expect(pose.tip.y).toBeCloseTo(target.y, 4);
        expect(target.hitFlash).toBeGreaterThan(0.45);
        expect(s.director.hitstopTimer).toBeGreaterThan(0);
        contacts.push(s.time());
      }
      count = s.dispatched.length;
    }
    expect(contacts).toHaveLength(3);
    expect(contacts[0]).toBeGreaterThan(1.97);
    expect(contacts[2] - contacts[1]).toBeGreaterThan(0.36);
    expect(s.log.filter(e => e.name === 'impact').map(e => e.time)).toEqual(contacts);
    expect(s.dispatched).toEqual(events);
    expect(s.FX.actionFrame).toBeNull();
    expect(s.director.isBusy()).toBe(false);
  });

  it('distinguishes anticipation, lunge and return, and never starts the next actor in the recovery pose', () => {
    const s = timeline([cast('nezha', 'basic'), hit(), cast('hou_yi', 'basic'), hit()]);
    const a = s.visuals.get('actor')!;
    let maxY = a.y;
    let minY = a.y;
    let hitTime = 0;
    while (s.director.isBusy() && s.time() < 4) {
      s.step();
      if (s.dispatched.length <= 1) {
        maxY = Math.max(a.y, maxY);
        minY = Math.min(a.y, minY);
      }
      if (!hitTime && s.dispatched.length === 2) {
        hitTime = s.time();
        const f = s.FX.actionFrame!;
        expect(meleePose(f, f.launch).tip.y).toBeCloseTo(243, 3);
      }
    }
    expect(maxY).toBeGreaterThan(a.baseY + 10);
    expect(minY).toBeLessThan(a.baseY - 43);
    expect(hitTime).toBeGreaterThan(0.51);
    expect(s.log.filter(x => x.name === 'cast')[1].time - hitTime).toBeGreaterThan(0.38);
    expect(a.y).toBeCloseTo(a.baseY, 2);
    expect(s.director.isBusy()).toBe(false);
  });

  it('keeps the raised staff in frame with a fixed grip in narrow and wide arenas', () => {
    for (const [w, h] of [[390, 844], [320, 640], [1280, 720], [1440, 900], [1920, 1080]]) {
      for (const col of [0.22, 0.5, 0.78]) {
        const t = new SkillTrack(cast('sun_wukong'), [hit()], true);
        const target = { x: w * col, y: h * 0.35 };
        for (let i = 0; i <= 40; i++) {
          t.time = t.launchAt + i / 40 * (t.contactAt - t.launchAt);
          const f = t.sample({ x: w / 2, y: h * 0.53 }, target, w, h, false);
          const p = cudgelPose(f, f.launch);
          expect(p.tip.y).toBeGreaterThan(0.094 * h);
          expect(p.avatar.x - p.avatarWidth * 0.5).toBeGreaterThan(0);
          expect(p.avatar.x + p.avatarWidth * 0.5).toBeLessThan(w);
          expect(p.center.x - Math.cos(p.angle) * p.width * 0.295).toBeCloseTo(p.pivot.x, 3);
        }
      }
    }
  });

  it('bridges column changes from the previous contact without mirroring or moving the handle across the board', () => {
    const targets = ['target', 'left', 'right'];
    const ev = [{ ...cast('pangu'), targetUids: targets }, ...targets.map(hit)];
    const s = timeline(ev);
    s.visuals.set('left', visual(408, 243));
    s.visuals.set('right', visual(872, 243));
    let previous: { x: number; y: number; index: number; handle: { x: number; y: number } } | undefined;
    let changes = 0;
    while (s.director.isBusy() && s.time() < 8) {
      s.step();
      const frame = s.FX.actionFrame;
      if (!frame) continue;
      const { actor, action, launch } = frame;
      const axe = meleePose(frame, launch);
      const handle = axe.center;
      if (previous) {
        const travel = Math.hypot(previous.x - actor.x, previous.y - actor.y);
        expect(travel).toBeLessThan(50);
        if (previous.index !== action.index) {
          expect(travel).toBeCloseTo(0, 4);
          expect(Math.hypot(handle.x - previous.handle.x, handle.y - previous.handle.y)).toBeLessThan(1);
          changes++;
        }
      }
      if (launch === 1 && !frame.recover) {
        const c = Math.cos(axe.angle) * axe.width / 96, d = Math.sin(axe.angle) * axe.width / 96;
        expect(handle.x + 42 * c + 5 * d).toBeCloseTo(frame.target.x, 4);
        expect(handle.y + 42 * d - 5 * c).toBeCloseTo(frame.target.y, 4);
      }
      previous = { x: actor.x, y: actor.y, index: action.index, handle };
    }
    expect(changes).toBe(2);
    expect(s.dispatched).toEqual(ev);
    expect(s.director.isBusy()).toBe(false);
  });

  it('keeps every heal and shield snapshot while pairing the amounts and summarizing a shared buff once', () => {
    const targets = ['actor', 'b', 'c', 'd', 'e'];
    const ev: BattleEvent[] = [{ ...cast('nuwa'), targetUids: targets }];
    for (const targetUid of targets) {
      ev.push({ type: 'heal', sourceUid: 'actor', targetUid, amount: 375 });
      ev.push({ type: 'shield', sourceUid: 'actor', targetUid, amount: 228 });
      ev.push({ type: 'status', targetUid, label: '免死', kind: 'undying', applied: true });
    }
    const s = timeline(ev);
    targets.forEach((id, i) => s.visuals.set(id, visual(430 + i % 3 * 200, i < 3 ? 362 : 469)));
    while (s.director.isBusy() && s.time() < 5) s.step();
    expect(s.dispatched).toEqual(ev);
    expect(s.callouts.filter(c => c.pairedWithHeal).map(c => c.targetUid)).toEqual(targets);
    expect(s.callouts.filter(c => c.text.includes('免死')).map(c => c.text)).toEqual(['5 人 · 免死']);
    expect(s.log.filter(c => c.name === 'sfx:heal' || c.name === 'sfx:shield')).toHaveLength(2);
    expect(s.log.filter(c => c.name === 'heal').map(c => c.time)).toEqual(s.log.filter(c => c.name === 'shield').map(c => c.time));
  });

  it('plays all current deity, boss and enemy deliveries with atlas-backed props, finite geometry and visible impact', () => {
    const used = new Set<string>();
    let invalid = false;
    const fx = new FxSystem();
    const spawn = fx.spawnClip.bind(fx);
    fx.spawnClip = (id, ...args) => {
      expect(id in fxAtlas.clips, id).toBe(true);
      spawn(id, ...args);
    };
    const renderer = {
      propFrames: atlas.frames, fxClips: fxAtlas.clips,
      beginFxBatch() {}, flushFxBatch() {}, drawFxClips() {},
      pushFxQuad(...args: unknown[]) { if (args.flat().some(v => typeof v === 'number' && !Number.isFinite(v))) invalid = true; },
      drawProps(items: PropDrawItem[]) {
        for (const p of items) {
          used.add(p.propId);
          if (![p.x, p.y, p.w, p.h, p.rot, ...p.tint].every(Number.isFinite)) invalid = true;
        }
      },
    } as unknown as GlEngine;
    const variants = new Set<string>();
    for (const id of Object.keys(DEITIES)) {
      for (const kind of ['basic', 'ultimate', 'exclusive'] as const) {
        const ev = cast(id, kind);
        const t = new SkillTrack(ev, [hit()], true);
        if (kind === 'ultimate') variants.add(t.technique.motif);
        expect(t.technique.prop in atlas.frames, id + ' ' + kind).toBe(true);
        for (const k of [0.2, 0.72, 1]) {
          t.time = t.launchAt + k * (t.contactAt - t.launchAt);
          const f = t.sample({ x: 612, y: 451 }, { x: 693, y: 214 }, 1280, 720, false);
          f.receivers.push(f.target);
          drawAction(renderer, t.time, f);
          if (k === 1) playImpact(fx, f);
        }
        fx.clear();
      }
    }
    fx.playGuardianFlip(312, 414, 634, 213);
    fx.update(0.24);
    fx.submitOverlayFx(renderer, 0.24);
    expect(invalid).toBe(false);
    expect(variants.size).toBe(Object.keys(DEITIES).length);
    expect([...used].sort()).toEqual(Object.keys(atlas.frames).sort());
  });

  it('shows a complete final impact before the result at all speeds, with identical unmutated engine events', () => {
    const save = createFreshSave(0);
    save.formation = ['sun_wukong', null, null, null, null, null];
    save.roster.sun_wukong = { id: 'sun_wukong', level: 44, realm: 3, stars: 4, shards: 0, xp: 0, skillLv: 4 };
    const stage = { ...CAMPAIGN_STAGES[0], enemies: CAMPAIGN_STAGES[0].enemies.slice(0, 1) };
    const { state } = createBattleState(stage, save, 2719);
    state.units[0].rage = 100;
    const ev = executeArenaRound(state);
    expect(ev.at(-1)?.type).toBe('battle_end');
    const original = JSON.stringify([state, ev]);
    for (const speed of [1, 2, 3] as const) {
      const s = timeline(ev, state);
      while (s.director.isBusy() && s.time() < 9) s.step(speed);
      expect(s.director.isBusy()).toBe(false);
      expect(s.dispatched).toEqual(ev);
      expect(s.log.filter(x => x.name === 'result')).toHaveLength(1);
      const hit = s.log.find(x => x.name === 'damage')!.time;
      const result = s.log.find(x => x.name === 'result')!.time;
      const expected = calloutLifetime(true, false) * 0.9 / calloutSpeed(speed);
      expect(result - hit).toBeGreaterThanOrEqual(expected - 1e-6);
      expect(result - hit).toBeLessThan(expected + 0.03);
      expect(JSON.stringify([state, ev])).toBe(original);
    }
  });

  it('handles cut-in cancellation, reduced motion, turbo and a mid-swing flush without stale steps', () => {
    const ev = [cast('sun_wukong', 'exclusive'), hit(), hit()];
    const s = timeline(ev);
    s.step();
    expect(s.director.activeBanner?.tag).toBe('exclusive');
    s.step(1, true, true);
    expect(s.director.activeBanner).toBeNull();
    while (s.director.isBusy() && s.time() < 5) {
      s.step(s.time() > 0.91 ? 3 : 1, true, true);
      expect(s.FX.shakeAmp).toBe(0);
      expect(s.FX.screenFlash).toBe(0);
      expect(s.director.hitstopTimer).toBe(0);
      expect(s.director.camZoom).toBe(1);
    }
    expect(s.dispatched).toEqual(ev);
    expect(s.time()).toBeLessThan(1.47);
    const manual = timeline(ev);
    for (let i = 0; i < 116; i++) manual.step();
    manual.director.flushRemaining(manual.visuals, manual.state, manual.callbacks);
    manual.step();
    expect(manual.dispatched).toEqual(ev);
    expect(manual.director.isBusy()).toBe(false);
    expect(manual.FX.actionFrame).toBeNull();
    expect(manual.log.some(x => x.name === 'impact')).toBe(false);
  });
});
