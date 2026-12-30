import './battleFxRuntime';
import { DEITIES, ELEMENT_INFO } from '../data/deities';
import type { BattleEvent, BattleState, BattleSummaryReport, SignatureVfxId, TreasureTier } from '../types';
import type { FxSystem } from './fxSystem';
import { clamp, formationCaption, SkillTrack, smooth, type ArenaProjection, type ArenaShape, type Cast, type Damage, type MotionFrame, type Point, type RGB } from './battleMotion';
import { playImpact } from './battleActionFx';
import { playBossPhase } from './battleResponseFx';
import { zenithCover } from './battleZenith';
import { RelicCast } from './battleRelic';
import { BattleRelay } from './battleRelay';
import type { Beat } from '../audio/battleScore';
import { changeText } from './battleReadout';
import { isBuff } from '../engine/status';
import { LifeTrail } from './lifeTrail';
import { impactReference, impactWeight } from './impactScale';

type ActionFeedback = Extract<BattleEvent, { type: 'damage' | 'heal' | 'shield' | 'status' | 'rage' }>;

function isEndBolt(ev:BattleEvent) {
  return ev.type==='damage' && ev.sourceUid==='env' && ev.bonusLabel==='雷劫' && ev.isTrue && ev.isReaction;
}

function hasImpactSound(hit:Damage) {
  return !hit.dodged && (hit.amount>0 || hit.shieldAbsorbed>0);
}

function startsNextAction(ev:BattleEvent,next:BattleEvent|undefined,caster:string) {
  return ev.type==='cast' || ev.type==='round_start' || ev.type==='battle_end' || ev.type==='action_cancelled' ||
    isEndBolt(ev) || ev.type==='damage' && ev.isDot && !ev.bonusLabel ||
    ev.type==='guardian_triggered' && !ev.savedUid && ev.triggerSourceUid!==caster ||
    ev.type==='rage' && ev.delta===-100 && !!next && ['cast','guardian_triggered','action_cancelled'].includes(next.type);
}

/** Public action ribbon. No queued events, future target list, final HP
 * or planned hit count can leak from a resolved simulation into this view. */
export interface ActionBrief {
  id: number;
  cast: Readonly<Omit<Cast, 'targetUids'>>;
  strong: boolean;
  awakened: boolean;
  currentTargetUid: string;
  index: number;
  count: number;
  /** Seconds on this cast's playback clock. Frozen on pause, scaled by speed. */
  time: number;
  /** Defined only once the last receipt and all transfers have landed. */
  finalProgress?: number;
  phase: 'cut' | 'windup' | 'swing' | 'between' | 'recovery';
  progress: number;
  /** Dispatched receipts retain the original engine order. */
  delivered: readonly ActionFeedback[];
  /** The subset already on screen while a shock wave is travelling. */
  landed?: readonly ActionFeedback[];
  /** Ordered recipients whose numbers have brightened so far. */
  revealed?: readonly string[];
}

export interface UnitVisualState {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  offsetX: number;
  offsetY: number;
  roll: number;
  lift: number;
  hitFlash: number;
  dissolve: number;
  tiltX: number;
  tiltY: number;
  seed: number;
  ghosts: Array<{ x: number; y: number; roll: number; alpha: number }>;
  ghostHpPct: number;
  scalePulse: number;
}

export interface CinematicBanner {
  kicker: string;     // e.g. "三坛海会大神 · 哪吒" or "混沌至宝 · 显形破印"
  title: string;      // e.g. "三头六臂 · 风火燎原"
  tag: 'ultimate' | 'exclusive' | 'treasure' | 'array' | 'array_break' | 'guardian' | 'phase' | 'art';
  accentHex: string;
  timer: number;
  maxTimer: number;
  deityId?: string;
  casterUid?: string;
  team?: 'player' | 'enemy';
  awakened?: boolean;
  bossPhase?: number;
  awakening?: string;
  motif?: string;
  propId?: string;
}

export interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  cls: string;
  targetUid?: string;
  label?: string;
  value?: string;
  emphasis?: 'minor' | 'normal' | 'major' | 'critical';
  /** World-space formation point for a multi-target number. */
  anchor?: { x: number; y: number };
  /** At maximum playback speed the last attack may still be visible.
   * The card centre gives other text a way around its attached badges. */
  turboSlot?: { x: number; y: number; midline?: number };
  driftX?: number;
  unitSlot?: { x: number; y: number; midline?: number };
  captionTeam?: 'player' | 'enemy';
  raiseOverWeapon?: 'trinity' | 'arrow' | 'cleave';
  pairedWithHeal?: boolean;
  revive?: boolean;
  stroke?: 'ultimate' | 'exclusive' | 'basic';
  beat?: number;
  closing?: boolean;
  terminal?: boolean;
  absorbed?: number;
  /** Fraction of a full bar actually removed, excluding shields and overkill. */
  wound?: number;
  relative?: number;
  reflected?: boolean;
  /** Absolute arrival on the skill's wave clock. */
  waveAt?: number;
  /** Simultaneous, unguarded blows on a single target. */
  strikes?: { amount:number; crit:boolean }[];
  openingImpact?: {relative:number; wound:number};
  trueDamage?: boolean;
  revealAfter?: number;
  readUntil?: number;
}

// Fast-forward still leaves enough time to read the number on the final hit.
// Keep the renderer's fade and the result gate on this same clock.
export const calloutLifetime = (major: boolean, minor: boolean) => major ? 1.95 : minor ? 1.05 : 1.46;
export const calloutSpeed = (speed: number) => speed === 3 ? 2.45 : speed;
const TURBO_ACTION_SPEED = 6.6;
const horizontalPan = (width: number) => Math.min(54, width * 0.05);
const verticalPan = (height: number) => Math.min(36, height * 0.055);

export interface ChoreoCallbacks {
  lifeBefore?: (uid: string) => { hp: number; maxHp: number } | undefined;
  onScore?: (beat:Beat,track:SkillTrack)=>void;
  onReadout?: (rank:number, id:string, targetUid?:string, critical?:boolean)=>void;
  readoutHold?: (events:readonly ActionFeedback[],caster:string)=>number;
  onFloatingText: (callout: FloatingCallout) => void;
  onAudioSkill: (vfx: string, tier: 'basic' | 'ultimate' | 'exclusive' | 'treasure') => void;
  onAudioCue?: (cue: 'charge' | 'swing' | 'impact', vfx: SignatureVfxId, tier: 'basic' | 'ultimate' | 'exclusive',
    index?: number, last?: boolean, sequence?: 'cleave' | 'bolt', track?: SkillTrack) => void;
  onAudioSfx: (kind: 'hit' | 'crit' | 'heal' | 'shield' | 'death' | 'block' | 'shatter' | 'final' | 'array' | 'array_break' | 'guardian' | 'reaction' | 'phase', extra?: string, targetUid?: string) => void;
  onDuckBgm: (durationSec: number, ratio?: number) => void;
  onBattleEnded: (winner: 'player' | 'enemy', rounds: number, report: BattleSummaryReport) => void;
  onStateVisualDirty: () => void;
  onEventDispatched?: (ev: BattleEvent) => void;
  onEventPresented?: (ev: BattleEvent) => void;
}

const TIER_LABEL: Record<TreasureTier, { name: string; hex: string }> = {
  postnatal: { name: '后天灵宝 · 显形', hex: '#9ECBC3' },
  innate: { name: '先天灵宝 · 破印', hex: '#D8B4FF' },
  supreme: { name: '先天至宝 · 降世', hex: '#FFD166' },
  chaos: { name: '混沌至宝 · 归墟显圣', hex: '#7CE8FF' },
};

/**
 * One clock drives the performer, the weapon, recoil, impact VFX and the event
 * snapshot. The game has already resolved the turn. This queue never edits it.
 */
export class BattleChoreographer {
  private queue: BattleEvent[] = [];
  // A volley may dispatch a counter between victims. Its physical return
  // and subsequent health snapshots must still wait for the source's hit.
  private readonly queuedReturns = new Set<BattleEvent>();
  private readonly normalHit = new Map<string,number>();
  readonly trails = new Map<string, LifeTrail>();
  private readonly falls = new Map<string, {final:boolean; wave:boolean; hold:number}>();
  private action: SkillTrack | null = null;
  private castingId = 0;
  private castHeader?: ActionBrief['cast'];
  private delivered: ActionFeedback[] = [];
  private waveBrief?: { source: ActionFeedback[]; visible: string[]; landed: ActionFeedback[] };
  private sealedAt?:number;
  private readUntil=0;
  public get brief(): ActionBrief | null {
    const a = this.action;
    if (!a || !this.castHeader) return null;
    const phase: ActionBrief['phase'] = a.phase !== 'approach' ? a.phase :
      a.time < a.windupAt ? 'cut' : a.time < a.launchAt && !a.index ? 'windup' : 'swing';
    const progress = phase === 'cut' ? a.time / a.windupAt :
      phase === 'windup' ? (a.time - a.windupAt) / (a.launchAt - a.windupAt) :
      phase === 'swing' ? (a.time - a.launchAt) / (a.contactAt - a.launchAt) :
      phase === 'recovery' ? (a.time - a.contactAt - a.sweepTime) / a.readingTime : 1;
    let revealed: string[] | undefined;
    let delivered=this.delivered;
    if (a.volley && phase==='recovery' && !this.effects?.turbo) {
      let count=0;
      while (count<a.waveOrder.length && a.time-a.contactAt>=a.waveAt(count)) count++;
      // Status and rage changes share the victim's impact clock. Cache
      // the public view between contacts so the ribbon never sees ahead.
      if (this.waveBrief?.source!==delivered || this.waveBrief.visible.length!==count) {
        const visible=a.waveOrder.slice(0,count);
        const landed=a.pendingPlates.size ?
          delivered.filter(e=>!a.pendingPlates.get(e.targetUid)?.includes(e)) : delivered;
        this.waveBrief={source:delivered,visible,landed};
      }
      revealed=this.waveBrief.visible;
      delivered=this.waveBrief.landed;
    }
    return {
      id: this.castingId, cast: this.castHeader, strong: a.strong, awakened: a.awakened,
      finalProgress:this.sealedAt===undefined ? undefined :
        clamp((a.time-this.sealedAt)/Math.max(.01,this.readUntil-this.sealedAt)),
      phase, time:a.time, progress: clamp(progress), currentTargetUid: revealed?.at(-1) ?? a.targetUid, index: a.index, revealed,
      count: a.index + (a.phase === 'approach' ? 0 : 1), delivered:this.delivered, landed:delivered,
    };
  }
  private relic?: RelicCast;
  private effects: FxSystem | null = null;
  private waitTimer = 0;
  private boltIndex = 0;
  private settleTimer = 0;
  private frameDt = 0;
  private elapsed = 0;
  private trailTime = 0;
  private screenW = 0;
  private screenH = 0;
  public arena?: ArenaShape;
  private readonly waveCaptions: FloatingCallout[] = [];
  private readonly waveText = new Map<string,FloatingCallout[]>();
  private floatLanes = new Map<string, { idx: number; last: number }>();
  private recentHeal?: Extract<BattleEvent, { type: 'heal' }>;
  public activeBanner: CinematicBanner | null = null;
  public get hasEndBolt(): boolean { return this.boltIndex>0; }
  public get actingUid(): string | null { return this.action?.cast.casterUid ?? null; }
  public get focusTargetUid(): string | null { return this.action?.targetUid ?? null; }
  public get focusCover() {
    const frame=this.effects?.actionFrame;
    if (!frame || frame.reduced || this.effects?.turbo) return;
    const a=frame.action;
    // The primary target of an area attack can be off-centre. Its old HP
    // must clear the incoming weapon even when the spell aims at the group.
    if (a.strong && frame.launch > .32 && a.time <= a.contactAt + .12) return 'flight';
    return zenithCover(frame);
  }
  public get highlighting(): boolean { return !!this.action?.strong && !this.effects?.turbo; }
  public get inContact(): boolean { return !!(this.action?.atContact || this.hitstopTimer > 0); }
  public hasResponded(uid: string): boolean { return this.action?.responded.has(uid) ?? false; }
  /** Keep the attacker's HP and self effects on its own rank for the
   * entire lunge, including the interval before a drain or counter. */
  public pinSelfPlate(uid: string): boolean {
    const a = this.action;
    return !!a?.close && a.cast.casterUid === uid && a.targetUid !== uid;
  }
  /** Fade planning cues back in as the weapon returns home. */
  public get stageFocus(): number {
    const f=this.effects?.actionFrame;
    if (!f || f.reduced || this.effects?.turbo || !f.action.strong) return 0;
    return f.windup*(1-f.recover);
  }
  /** Keep the engraved rim and its board reflection on the same exposure.
   * Ease out the current victim as the spear approaches it. */
  public dimFor(uid: string): number {
    const f = this.effects?.actionFrame;
    if (f?.reduced || this.effects?.turbo) return 0;
    const base = this.spotlightUid && this.spotlightUid !== uid ? this.spotlightDim : 0;
    if (!f) return base;
    if (!f.action.strong) {
      if (!f.action.close || uid === f.action.cast.casterUid || uid === f.action.targetUid) return base;
      return Math.max(base, .268 * f.windup * (1 - f.recover));
    }
    // Opaque cards remain the stage. Raise the active side and the current
    // recipient with local light, leaving the rest in shallow shadow.
    const a=f.action;
    const leader=uid===a.cast.casterUid;
    const struck=a.damagedUids.has(uid) || a.recipientUids.includes(uid);
    let exposure=leader ? .015 : struck ? .29-.246*smooth(f.launch) : .5;
    if (!leader && struck) {
      const rank=a.volley?a.waveOrder.indexOf(uid):-1;
      if (rank>=0) {
        // A narrow leading light travels with each projectile. Keep a
        // softer fill under landed receipts until the last one arrives.
        const age=a.time-a.contactAt-a.waveAt(rank);
        exposure=.45-.434*smooth((age+.225)/.225)+.206*smooth((age-.127)/.365);
      } else if (a.groupSupport && !a.responded.has(uid)) exposure=.37;
      else if (!a.volley && !a.support && a.targetUid && uid!==a.targetUid) exposure=.34;
    }
    return Math.max(base,exposure*f.windup*(1-f.recover));
  }
  public formationCenter(team: 'player' | 'enemy'): { cx: number; cy: number } {
    const l = this.arena;
    if (!l) return { cx: this.screenW * 0.5, cy: this.screenH * (team === 'enemy' ? 0.29 : 0.62) };
    const front = l.coordinates(team, 1), rear = l.coordinates(team, 4);
    return { cx: (front.x + rear.x) / 2, cy: (front.y + rear.y) / 2 + l.unitH * (l.split ? 0.28 : 0.14) };
  }
  public spotlightUid: string | null = null;
  public spotlightDim = 0;
  public hitstopTimer = 0;
  public camZoom = 1;
  public camOffX = 0;
  public camOffY = 0;
  private targetCamZoom = 1;
  private targetCamOffX = 0;
  private targetCamOffY = 0;
  private focusHoldTimer = 0;

  public clear(): void {
    this.queue.length = 0;
    this.queuedReturns.clear();
    this.normalHit.clear();
    this.trails.clear();
    this.falls.clear();
    this.action = null;
    this.castHeader = undefined;
    this.delivered = [];
    this.waveBrief = undefined;
    this.relic = undefined;
    if (this.effects) {
      this.effects.actionFrame = null;
      this.effects.rebound = null;
    }
    this.effects = null;
    this.waitTimer = this.settleTimer = this.hitstopTimer = 0;
    this.boltIndex = 0;
    this.elapsed = this.trailTime = this.frameDt = 0;
    this.activeBanner = null;
    this.spotlightUid = null;
    this.spotlightDim = 0;
    this.camZoom = this.targetCamZoom = 1;
    this.camOffX = this.targetCamOffX = 0;
    this.camOffY = this.targetCamOffY = 0;
    this.focusHoldTimer = 0;
    this.recentHeal = undefined;
    this.floatLanes.clear();
    this.waveText.clear();
    this.waveCaptions.length=0;
  }

  public enqueue(events: BattleEvent[]): void {
    this.queue.push(...events);
  }

  public isBusy(): boolean {
    return !!this.action || this.queue.length > 0 || this.waitTimer > 0 || this.hitstopTimer > 0 || this.falls.size > 0;
  }

  /** Rotation can happen during hitstop, an inspection or an interrupted
   * stroke. Sample the exact same instant at the new slot coordinates. */
  public reflow(p: ArenaProjection, width: number, height: number,
    visuals: Map<string, UnitVisualState>, fx: FxSystem, reduced: boolean): void {
    const dx = horizontalPan(width) / horizontalPan(this.screenW || width);
    const dy = verticalPan(height) / verticalPan(this.screenH || height);
    this.camOffX *= dx;
    this.camOffY *= dy;
    this.targetCamOffX *= dx;
    this.targetCamOffY *= dy;
    this.screenW = width;
    this.screenH = height;
    for (const v of visuals.values()) {
      Object.assign(v, p.point(v.x, v.y, { x: v.baseX, y: v.baseY }));
      v.offsetX *= p.scale;
      v.offsetY *= p.scale;
      for (const g of v.ghosts) {
        Object.assign(g, p.point(g.x, g.y));
      }
    }
    // A rotation between the first and last ring changes the location of
    // unstruck cards too. Their callouts are still in world coordinates.
    for (const [uid, receipts] of this.waveText) {
      const v = visuals.get(uid);
      if (!v) continue;
      for (const c of receipts) {
        if (c.unitSlot) {
          c.unitSlot = {x:v.baseX,y:v.baseY,midline:this.arena && !this.arena.split
            ? .5*(this.arena.coordinates('enemy',4).y+this.arena.coordinates('player',1).y) : undefined};
        }
        if (c.anchor) {
          c.anchor = {x:v.baseX,y:v.baseY-(this.arena?.unitH??104)*.19};
          Object.assign(c,c.anchor);
        } else Object.assign(c,p.point(c.x,c.y,{x:v.baseX,y:v.baseY}));
      }
    }
    fx.reflow(p, width, height);
    if (this.action) {
      const center = (id?: string) => {
        const v = id && visuals.get(id);
        return v ? { x: v.baseX, y: v.baseY } : undefined;
      };
      this.action.reflow(p, center(this.action.targetUid), center(this.action.hits[this.action.index - 1]?.targetUid));
      this.samplePose(this.action, visuals, fx, reduced);
      const v = visuals.get(this.action.cast.casterUid);
      if (v && fx.actionFrame) {
        v.x = fx.actionFrame.actor.x + v.offsetX;
        v.y = fx.actionFrame.actor.y + v.offsetY;
      }
    }
  }

  /** An explicit skip applies remaining state events once, without replaying sound or deferred attacks. */
  public flushRemaining(visuals: Map<string, UnitVisualState>, state: BattleState | null, cb: ChoreoCallbacks): void {
    if (this.action) this.presentWave(this.action, cb, true);
    for (const item of this.action?.relay?.pending ?? []) cb.onEventPresented?.(item.ev);
    while (this.queue.length > 0) {
      const ev = this.queue.shift()!;
      if (!this.queuedReturns.delete(ev)) cb.onEventDispatched?.(ev);
      cb.onEventPresented?.(ev);
      if (ev.type === 'battle_end') cb.onBattleEnded(ev.winner, ev.rounds, ev.report);
    }
    this.effects?.clear();
    this.clear();
    if (!state) return;
    cb.onStateVisualDirty();
    for (const u of state.units) {
      const v = visuals.get(u.uid);
      if (!v) continue;
      v.x = v.baseX;
      v.y = v.baseY;
      v.offsetX = v.offsetY = v.tiltX = v.tiltY = v.lift = v.roll = v.hitFlash = v.scalePulse = 0;
      v.ghosts.length = 0;
      v.dissolve = u.alive ? 0 : 1;
    }
  }

  /** A controlled pose is sampled exactly. Only free recoil and reformation use springs. */
  public advanceUnits(visuals: Map<string, UnitVisualState>, alive: (uid: string) => boolean): void {
    const dt = this.frameDt;
    const ease = 1 - Math.exp(-21 * dt);
    const recoil = Math.exp(-8 * dt);
    const settle = Math.exp(-8.6 * dt);
    // At turbo the action advances faster than HP echoes and floating text.
    // Leave a defeated card on their clock until the last sliver has drained.
    const dissolveDt = this.effects?.turbo && this.isBusy() ? dt * calloutSpeed(3) / TURBO_ACTION_SPEED : dt;
    const frame = this.effects?.actionFrame;
    // Keep map insertion order without allocating an entry pair per actor.
    visuals.forEach((v, uid) => {
      if (frame && this.actingUid === uid) {
        const p = frame.actor;
        if (frame.action.close && !frame.reduced && !this.effects?.turbo && this.elapsed >= this.trailTime &&
            frame.launch > 0.14 && frame.launch < 0.82 && Math.hypot(p.x - v.x, p.y - v.y) > 0.2) {
          v.ghosts.push({ x: v.x, y: v.y, roll: v.roll, alpha: 0.37 });
          this.trailTime = this.elapsed + 0.042;
        }
        v.x = p.x + v.offsetX;
        v.y = p.y + v.offsetY;
        v.roll = p.roll;
        v.tiltX = p.tiltX;
        v.tiltY = p.tiltY;
        v.lift = p.lift;
        v.scalePulse = p.pulse;
      } else if (dt > 0) {
        v.x += (v.baseX + v.offsetX - v.x) * ease;
        v.y += (v.baseY + v.offsetY - v.y) * ease;
        v.roll *= settle;
        v.lift *= settle;
        v.tiltX *= settle;
        v.tiltY *= settle;
        v.scalePulse *= settle;
      }
      if (!dt) return;
      v.offsetX *= recoil;
      v.offsetY *= recoil;
      v.hitFlash = Math.max(0, v.hitFlash - dt * 4.7);
      // The plate drains before the card fractures. A fallen card must not
      // count as a standing recipient of another ward during that pause.
      v.dissolve = alive(uid) ? Math.max(0, v.dissolve - dt * 2.5) :
        this.falls.has(uid) ? Math.max(v.dissolve,.001) : Math.min(1, v.dissolve + dissolveDt * 1.65);
      for (let i = v.ghosts.length - 1; i >= 0; i--) {
        v.ghosts[i].alpha -= dt * 2.35;
        if (v.ghosts[i].alpha <= 0.02) v.ghosts.splice(i, 1);
      }
    });
  }

  private focusCameraOn(x: number, y: number, screenW: number, screenH: number, zoom: number, hold: number, reduced: boolean): void {
    if (reduced) return;
    const field = this.arena;
    const group = this.action && (this.action.damagedUids.size > 1 || this.action.groupSupport);
    if (group) zoom = Math.min(zoom, field?.split ? 1.063 : 1.043);
    this.targetCamZoom = zoom;
    const deltaX = (screenW * 0.5 - x) * (group ? .071 : .17);
    const deltaY = (screenH * 0.45 - y) * (group ? .083 : .17);
    const limitX = horizontalPan(screenW), limitY = verticalPan(screenH);
    this.targetCamOffX = Math.max(-limitX, Math.min(limitX, deltaX));
    this.targetCamOffY = Math.max(-limitY, Math.min(limitY, deltaY));
    if (field && field.top !== undefined) {
      // Leave enough room for the engraved frame, even when the top rank
      // sits just below the controls in a short portrait viewport.
      const top = Math.min(field.coordinates('enemy', 0).y, field.coordinates('enemy', 3).y);
      const edge = (top - field.unitH * .54 - screenH / 2) * zoom + screenH / 2;
      this.targetCamOffY = Math.min(limitY, Math.max(this.targetCamOffY, field.top + 2 - edge));
    }
    this.focusHoldTimer = hold;
  }

  private advanceCamera(dt: number, fixed: boolean): void {
    this.focusHoldTimer = Math.max(0, this.focusHoldTimer - dt);
    if (fixed || !this.focusHoldTimer) {
      this.targetCamZoom = 1;
      this.targetCamOffX = this.targetCamOffY = 0;
      this.spotlightUid = null;
    }
    const ease = fixed ? 1 : 1 - Math.exp(-10 * dt);
    this.camZoom += (this.targetCamZoom - this.camZoom) * ease;
    this.camOffX += (this.targetCamOffX - this.camOffX) * ease;
    this.camOffY += (this.targetCamOffY - this.camOffY) * ease;
    this.spotlightDim += ((this.spotlightUid ? 0.49 : 0) - this.spotlightDim) * ease;
  }

  private beginCast(ev: Cast, state: BattleState, visuals: Map<string, UnitVisualState>, fx: FxSystem,
    cb: ChoreoCallbacks, speed: number, reduced: boolean, skip: boolean): void {
    const caster = state.units.find(u => u.uid === ev.casterUid);
    const team = caster?.team;
    const allies = state.units.filter(u => u.team === team && visuals.get(u.uid)?.dissolve === 0).map(u => u.uid);
    const grade = caster?.team === 'player' ? Math.max(0, Math.min(4, caster.realm || 0)) : caster?.isBoss ? 2 : 0;
    const stars = team === 'player' ? Math.max(1, Math.min(5, caster?.stars || 1)) : 1;
    const awakened = !!caster?.awakened;
    const a = this.action = new SkillTrack(ev, this.queue, !fx.turbo && !skip, allies, grade, stars, awakened);
    this.normalHit.clear();
    for(const u of state.units) if(u.team!==team)
      this.normalHit.set(u.uid,impactReference(caster,ev.skillKind,u.def));
    if (a.volley) {
      const boss = state.units.find(u=>u.isBoss && a.damagedUids.has(u.uid));
      a.planWave(Array.from(a.damagedUids, id=>{
        const p=visuals.get(id);
        return {id,x:p?.baseX ?? this.screenW*.5,y:p?.baseY ?? this.screenH*.5};
      }),boss?.uid,visuals.get(ev.casterUid));
    }
    if (!fx.turbo && BattleRelay.needed(a)) {
      a.relay = new BattleRelay(a, this.queue, allies, state.units.filter(u=>u.team!==team).map(u=>u.uid));
    }
    const { targetUids: _targets, ...header } = ev;
    this.castHeader = header;
    this.castingId++;
    this.sealedAt=undefined;
    this.readUntil=0;
    this.delivered = [];
    this.waveBrief = undefined;
    const v = visuals.get(ev.casterUid);
    const def = DEITIES[ev.deityId];
    this.trailTime = this.elapsed;
    if (a.cutIn) {
      this.activeBanner = {
        kicker: def ? def.title + ' · ' + def.name : '',
        title: ev.skillName,
        tag: ev.skillKind === 'exclusive' ? 'exclusive' : 'ultimate',
        accentHex: ev.skillKind === 'exclusive' ? '#FFD166' : def ? ELEMENT_INFO[def.element].color : '#7CE8FF',
        timer: a.cutIn, maxTimer: a.cutIn, deityId: ev.deityId, casterUid: ev.casterUid,
        team, motif: a.technique.motif, propId: a.technique.prop, awakened, bossPhase:ev.bossPhase,
        awakening: awakened ? ev.awakening : undefined,
      };
      if (!reduced) this.spotlightUid = ev.casterUid;
    } else this.activeBanner = null;
    if (!fx.turbo && a.strong) cb.onDuckBgm((a.firstContact + 0.6) / speed, ev.skillKind==='ultimate'?.18:.33);
    if (v && a.strong && !fx.turbo) {
      this.focusCameraOn(v.x, v.y, this.screenW, this.screenH, 1.083, a.firstContact, reduced);
    }
    if (!fx.turbo) cb.onAudioCue?.('charge', ev.vfx, ev.skillKind);
    this.samplePose(a, visuals, fx, reduced);
  }

  private readonly sampleHome: Point = { x: 0, y: 0 };
  private readonly sampleTarget: Point = { x: 0, y: 0 };
  private readonly sampleAreaPool: Point[] = Array.from({ length: 6 }, () => ({ x: 0, y: 0 }));
  private readonly sampleFrame: MotionFrame = {
    action: null as unknown as SkillTrack,
    actor: { x: 0, y: 0, roll: 0, tiltX: 0, tiltY: 0, lift: 0, pulse: 0 },
    target: { x: 0, y: 0 },
    sweepTarget: { x: 0, y: 0 },
    home: { x: 0, y: 0 },
    chargeY: 0,
    receivers: [],
    windup: 0, launch: 0, travel: 0, recover: 0, fade: 0,
    width: 0, height: 0, scale: 1, side: 1, hand: 1, reduced: false,
  };

  private samplePose(a: SkillTrack, visuals: Map<string, UnitVisualState>, fx: FxSystem, reduced: boolean): void {
    const v = visuals.get(a.cast.casterUid);
    const home = this.sampleHome;
    home.x = v?.baseX ?? this.screenW * 0.5;
    home.y = v?.baseY ?? this.screenH * 0.5;
    const t = visuals.get(a.targetUid);
    let target: Point;
    if (a.volley) {
      const order = a.waveOrder;
      while (this.sampleAreaPool.length < order.length) this.sampleAreaPool.push({ x: 0, y: 0 });
      for (let i = 0; i < order.length; i++) {
        const r = visuals.get(order[i]);
        const pt = this.sampleAreaPool[i];
        pt.x = r?.baseX ?? this.screenW * .5;
        pt.y = r?.baseY ?? this.screenH * .5;
      }
      target = order.length > 0 ? this.sampleAreaPool[0] : (a.impactPoint ?? home);
    } else if (a.impactPoint) {
      target = a.impactPoint;
    } else if (t && t !== v) {
      this.sampleTarget.x = t.x;
      this.sampleTarget.y = t.y;
      target = this.sampleTarget;
    } else {
      target = home;
    }
    const frame = fx.actionFrame = a.sample(home, target, this.screenW, this.screenH, reduced, this.arena, undefined, this.sampleFrame);
    if (a.relay && !fx.turbo && !reduced) {
      frame.relaySites = visuals;
      if (a.relay.elixir && a.phase === 'recovery') {
        // Keep the painted furnace in place until it sends the second volley.
        frame.fade = a.relay.launch === undefined ? 1 :
          1-smooth((a.time-a.contactAt-a.relay.launch-.12)/.34);
      }
    }
    if (a.volley) {
      const order = a.waveOrder;
      for (let i = 0; i < order.length; i++) frame.receivers.push(this.sampleAreaPool[i]);
      return;
    }
    for (const uid of a.recipientUids) {
      const receiver = visuals.get(uid);
      if (receiver) frame.receivers.push(receiver);
    }
  }

  private present(ev: BattleEvent, cb: ChoreoCallbacks, laterDeath = false) {
    if (ev.type === 'damage' && !this.effects?.turbo && !this.effects?.reducedMotion && !ev.dodged) {
      const life = cb.lifeBefore?.(ev.targetUid);
      if (life && life.maxHp > 0) {
        const after = Math.max(0, ev.hpAfter ?? life.hp - ev.amount);
        if (after < life.hp) {
          // Subsequent blows pick up where the previous gold edge is now.
          const from = Math.max(life.hp / life.maxHp, this.trails.get(ev.targetUid)?.value ?? 0);
          this.trails.set(ev.targetUid, new LifeTrail(clamp(from), clamp(after / life.maxHp)));
        }
      }
    } else if (ev.type === 'heal' && (ev.amount > 0 || ev.revive) || ev.type === 'death_intercept' ||
        ev.type === 'status' && ev.maxHpAfter != null && ev.maxHpAfter !== cb.lifeBefore?.(ev.targetUid)?.maxHp) {
      this.trails.delete(ev.targetUid);
      if (ev.type !== 'status' && !laterDeath) this.falls.delete(ev.targetUid);
    }
    cb.onEventPresented?.(ev);
  }

  private advanceLife(dt:number, visuals:Map<string,UnitVisualState>, fx:FxSystem, cb:ChoreoCallbacks) {
    const skip = fx.turbo || fx.reducedMotion;
    for (const [uid,trail] of this.trails) {
      if (skip || trail.advance(dt)) this.trails.delete(uid);
    }
    for (const [uid,fall] of this.falls) {
      // A volley dispatches ahead of its moving front. The hold begins only
      // when the wave reaches this particular plate, even on a short cast.
      if (this.action?.pendingPlates.has(uid)) continue;
      fall.hold -= dt;
      if (!skip && (fall.hold > 0 || this.trails.has(uid) || fall.final && this.falls.size > 1)) continue;
      this.falls.delete(uid);
      const v = visuals.get(uid);
      if (v && !fx.turbo) {
        if (fall.final) {
          this.settleTimer = Math.max(this.settleTimer, .72);
          if (!fx.reducedMotion) fx.impacts.finish(v.x,v.y,this.screenW,this.screenH,fx.actionFrame,this.settleTimer);
        }
        fx.playDeathShatter(v.x,v.y,fall.wave);
        cb.onAudioSfx(fall.final ? 'final' : 'death', undefined, uid);
      }
      cb.onStateVisualDirty();
    }
  }

  private deliver(ev: BattleEvent, cb: ChoreoCallbacks): void {
    if (!this.queuedReturns.delete(ev)) cb.onEventDispatched?.(ev);
    const a=this.action;
    if (a?.volley && !this.effects?.turbo && (a.atContact || a.phase==='recovery')) {
      const uid='targetUid' in ev ? ev.targetUid : ev.type==='guardian_triggered' ? ev.savedUid :
        ev.type==='phase_transition' ? ev.uid : ev.type==='array_deployed' ? ev.array.anchorUid : undefined;
      const rank=uid ? a.waveOrder.indexOf(uid) : -1;
      if (uid && rank>=0 && a.time-a.contactAt<a.waveAt(rank)) {
        const pending=a.pendingPlates.get(uid) ?? [];
        pending.push(ev);
        a.pendingPlates.set(uid,pending);
        return;
      }
    }
    this.present(ev,cb);
  }

  private presentWave(a: SkillTrack, cb: ChoreoCallbacks, flush: boolean, visuals?: Map<string,UnitVisualState>): void {
    if (!a.pendingPlates.size && !this.waveText.size) return;
    for (const [rank,uid] of a.waveOrder.entries()) {
      if (!flush && a.time-a.contactAt<a.waveAt(rank)) break;
      const receipts=this.waveText.get(uid);
      if (receipts) {
        this.waveText.delete(uid);
        if (!flush) this.showWaveText(cb, receipts);
      }
      const pending=a.pendingPlates.get(uid);
      if (!pending) continue;
      a.pendingPlates.delete(uid);
      // Dispatch may already have scheduled this card's final fracture.
      // A rescue earlier in this same wave cancels only a previous death,
      // never the next lethal hit (e.g. Wukong's decoy and an earth burst).
      const lastDeath=pending.map(e=>e.type).lastIndexOf('death');
      pending.forEach((ev,i)=>this.present(ev,cb,i<lastDeath));
      const victim=visuals?.get(uid);
      if (flush || !visuals || !victim || !this.effects) continue;
      // A paired discharge can break the shield with one bolt and hit
      // the card with the other. Resolve both materials in one recoil.
      let impact: Damage | undefined, shield: Damage | undefined, critical: Damage | undefined;
      for (const ev of pending) {
        if (ev.type!=='damage' || !a.hits.includes(ev)) continue;
        if (!impact || impact.dodged || !impact.amount && ev.amount) impact=ev;
        if (ev.shieldAbsorbed) shield=ev;
        if (ev.crit && ev.amount && !ev.dodged) critical=ev;
      }
      if (impact) {
        this.recoil(impact,victim,visuals,this.effects,true,true,cb,shield);
        this.contactSound(critical ?? impact,cb,a,shield);
      }
      // Delayed plates also own their riders. A reaction ring played at
      // dispatch would mark some cards a full second ahead of the wave.
      let healed=false,shielded=false;
      for (const ev of pending) {
        if ((ev.type==='heal' || ev.type==='shield') && ev.amount>0) {
          this.supportImpact(ev,victim,this.effects,ev.type==='heal'?healed:shielded,cb,a.supportCues);
          if (ev.type==='heal') healed=true;
          else shielded=true;
        } else if (ev.type==='damage' && !a.hits.includes(ev) &&
          (!impact || ev.shieldAbsorbed || ev.isCounter || ev.isDot)) {
          this.contactSound(ev,cb);
        } else if (ev.type==='element_reaction') {
          this.effects.playElementReaction(ev.kind,victim.baseX,victim.baseY,true);
          cb.onAudioSfx('reaction',ev.kind,uid);
        } else if (ev.type==='death_intercept') {
          this.effects.spawnSparks(victim.baseX,victim.baseY,10,[.46,1,.75,1],156,5,.45,-54,'star');
          cb.onAudioSfx('heal','rescue',uid);
        }
      }
      const phase=pending.find(e=>e.type==='phase_transition');
      const formation=pending.find(e=>e.type==='array_deployed');
      if (phase || formation) {
        if (phase) cb.onAudioSfx('phase', phase.deityId);
        else cb.onAudioSfx('array');
        this.activeBanner = {
          tag:phase ? 'phase' : 'array', deityId:phase?.deityId,
          kicker:phase ? DEITIES[phase.deityId].name+' · 第二相' : '敌方展开',
          title:formation?.array.name ?? phase!.label, accentHex:'#ffad94',
          timer:1.62,maxTimer:1.62,
        };
      }
    }
  }

  private advanceCast(dt: number, visuals: Map<string, UnitVisualState>, fx: FxSystem, cb: ChoreoCallbacks,
    reduced: boolean, skip: boolean, speed: 1 | 2 | 3, state: BattleState): void {
    const a = this.action;
    if (!a) return;
    if (skip || fx.turbo) {
      if (this.activeBanner?.casterUid) this.activeBanner = null;
      a.skipCut();
    }
    if (fx.rebound) return;
    const previousTime=a.time;
    a.advance(dt);
    this.presentWave(a,cb,fx.turbo,visuals);
    const age=a.time-a.contactAt;
    if (this.waveCaptions.length && (fx.turbo || age>=a.waveAt(a.waveOrder.length-1))) {
      for (const caption of this.waveCaptions) {
        if (this.arena && caption.captionTeam) {
          caption.anchor = formationCaption(this.arena,caption.captionTeam,!!caption.raiseOverWeapon);
          Object.assign(caption,caption.anchor);
        }
        this.callout(cb,caption);
      }
      this.waveCaptions.length = 0;
    }
    if (a.relay) {
      const pending = a.relay.pending;
      if (pending.length && (fx.turbo || age >= pending[0].at)) {
        const wait = this.waitTimer;
        while (pending.length && (fx.turbo || age >= pending[0].at)) {
          const {ev,next} = pending.shift()!;
          this.present(ev,cb);
          this.dispatchEvent(ev,speed,reduced,skip,state,visuals,fx,cb,next);
        }
        this.waitTimer = wait;
        cb.onStateVisualDirty();
      }
      if (fx.turbo) a.relay = undefined;
    }
    if(a.phase==='recovery' && a.volley && !fx.turbo && !reduced){
      for(let i=a.waveOrder.length-1;i>=0;--i) {
        const mark=a.contactAt+a.waveAt(i);
        if(previousTime<mark && a.time>=mark) {
          const uid=a.waveOrder[i];
          // A dodge still has a visible receipt. Only actual damage or a
          // shield absorption gets the rising numeric chime.
          if (!a.hits.some(h=>h.targetUid===uid && hasImpactSound(h))) continue;
          const critical=i>0 && a.hits.some(h=>h.targetUid===uid && h.crit && h.amount>0 && !h.dodged);
          cb.onReadout?.(i,a.cast.deityId,uid,critical);
          break;
        }
      }
    }
    // The clock gives a minimum reading beat. The actual end of the cast
    // depends on the last shield, purge, counter and redirected healing.
    if (a.strong && a.phase==='recovery' && this.sealedAt===undefined &&
        a.time>=a.contactAt+a.sweepTime+a.readingTime*.18 &&
        !a.pendingPlates.size && !a.relay?.pending.length && !this.queuedReturns.size &&
        (!this.queue.length || startsNextAction(this.queue[0],this.queue[1],a.cast.casterUid))) {
      this.sealedAt=a.time;
      const hold=fx.turbo ? 0 : cb.readoutHold?.(this.delivered,a.cast.casterUid)??0;
      this.readUntil=Math.max(a.contactAt+a.recovery,a.time+hold);
      if(a.volley && !fx.turbo && !reduced && a.hits.some(hasImpactSound))cb.onReadout?.(-1,a.cast.deityId);
    }
    if (a.cutIn && !fx.turbo && !skip) {
      // These thresholds belong to the actual illustration, not a wall-clock
      // timer. A skipped intro cannot trigger late notes over the next strike.
      if (previousTime<a.cutIn*.185 && a.time>=a.cutIn*.185) cb.onScore?.('portrait',a);
      if (previousTime<a.cutIn*.604 && a.time>=a.cutIn*.604) cb.onScore?.('inscription',a);
    }
    // Slow frames, cleansing and stacked shields can outlive the actor's
    // recovery. Preserve cue deduplication until this spell's last event.
    if (a.done && (fx.turbo || a.time>=this.readUntil) && !a.supportEvents?.has(this.queue[0]) && !a.relay?.handles(this.queue[0]) && !a.relay?.pending.length) {
      const v = visuals.get(a.cast.casterUid);
      if (v) {
        v.x = v.baseX + v.offsetX;
        v.y = v.baseY + v.offsetY;
        v.roll = v.lift = v.tiltX = v.tiltY = v.scalePulse = 0;
      }
      this.action = null;
      fx.actionFrame = null;
      this.spotlightUid = null;
      return;
    }
    this.samplePose(a, visuals, fx, reduced);
    const f = fx.actionFrame!;
    if (!a.started && a.time >= a.windupAt) {
      a.started = true;
      if (a.strong && !fx.turbo) cb.onScore?.('lift',a);
      if (a.strong && !fx.turbo) fx.playChargeAura(f.home.x, f.chargeY, a.technique.color,
        a.cast.skillKind === 'exclusive', f.arena?.unitH ?? 126 * f.scale);
      else fx.spawnLight(f.home.x, f.home.y + 28, 64, [...a.technique.color, 0.41], 0.4);
    }
    if (!a.swung && a.time >= a.launchAt) {
      a.swung = true;
      this.spotlightUid = null;
      if (!fx.turbo && a.accentedStroke) {
        cb.onScore?.('release',a);
        if (cb.onAudioCue) cb.onAudioCue('swing', a.cast.vfx, a.cast.skillKind, a.index, a.last, undefined, a);
        else if (!a.index) cb.onAudioSkill(a.cast.vfx, a.cast.skillKind);
      }
      if (a.strong && !fx.turbo) {
        // Keep the ensemble in frame through a group action. During a
        // long volley track the line of fire instead of snapping between
        // victims or zooming back out on every pause between columns.
        const group = a.damagedUids.size > 1 || a.groupSupport;
        const lead = a.groupSupport ? .12 : group ? .48 : .91;
        const push = a.technique.delivery === 'avatar' ? a.last ? 1.124 : 1.071 :
          a.technique.delivery === 'blade' ? 1.057 :
          a.technique.delivery === 'arrow' ? a.last?1.137:1.055 :
          a.technique.delivery === 'cleave' ? 1.118 :
          a.cast.deityId.startsWith('boss_') ? 1.068 : 1.096;
        this.focusCameraOn(f.width*.5 + (f.target.x-f.width*.5)*lead,
          f.height*.45 + (f.target.y-f.height*.45)*lead, f.width, f.height, a.support ? 1.034 : push,
          a.contactAt - a.time + (a.last ? .21 : .335), reduced);
      } else if (!fx.turbo && a.close && f.arena?.split && f.height > 470) {
        // A small push, centred between the footsteps and the contact.
        const lead = .064;
        this.focusCameraOn(f.width * .5 + (f.target.x - f.width * .5) * lead,
          f.height * .45 + (f.target.y - f.height * .45) * lead, f.width, f.height,
          a.technique.delivery === 'cleave' ? 1.052 : 1.033, a.contactAt - a.time + .11, reduced);
      }
    }
    if (a.atContact && !a.hits.length) {
      // A capped heal or ward may produce no numeric event. Its animation must still return home.
      if (a.support) {
        playImpact(fx, f);
        if (!fx.turbo && a.strong) cb.onScore?.('contact',a);
        if (!fx.turbo) cb.onAudioCue?.('impact', a.cast.vfx, a.cast.skillKind);
      }
      a.land(f.target, f.actor);
    }
  }

  public update(rawDt: number, speed: 1 | 2 | 3, reducedMotion: boolean, skipUltCutscene: boolean,
    screenW: number, screenH: number, state: BattleState | null, visuals: Map<string, UnitVisualState>,
    fx: FxSystem, cb: ChoreoCallbacks): void {
    this.screenW = screenW;
    this.screenH = screenH;
    this.effects = fx;
    fx.reducedMotion = reducedMotion;
    fx.turbo = speed === 3;
    const dt = rawDt * (fx.turbo ? TURBO_ACTION_SPEED : speed);
    this.frameDt = 0;
    this.settleTimer = Math.max(0, this.settleTimer - rawDt * calloutSpeed(speed));
    this.advanceLife(dt, visuals, fx, cb);
    if (this.hitstopTimer > 0 && !reducedMotion && !fx.turbo) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }
    this.hitstopTimer = 0;
    this.frameDt = this.isBusy() ? dt : rawDt;
    this.elapsed += dt;
    this.waitTimer = Math.max(0, this.waitTimer - dt);
    fx.update(this.frameDt);
    if (this.activeBanner) {
      this.activeBanner.timer -= dt;
      if (fx.turbo || this.activeBanner.timer <= 0) this.activeBanner = null;
    }
    this.advanceCamera(dt, reducedMotion || fx.turbo);
    if (!state) return;
    this.advanceCast(dt, visuals, fx, cb, reducedMotion, skipUltCutscene, speed, state);
    let changed = false;
    // Drain zero-time metadata together, but never cross the next physical stroke in this frame.
    for (let count = 0; count < 48 && this.queue.length && !this.waitTimer && !this.hitstopTimer; count++) {
      const ev = this.queue[0];
      const a = this.action;
      // The round-end storm has no caster. Let the previous weapon, tally
      // and any returning support leave the board before the first bolt.
      if (isEndBolt(ev) && (a || !this.boltIndex && !fx.turbo && this.settleTimer > .22)) break;
      if (a) {
        if (a.phase === 'approach' && !a.atContact) break;
        if (a.phase === 'between' && ev === a.hits[a.index + 1]) {
          a.nextStroke(visuals.get(ev.targetUid), fx.actionFrame?.actor);
          this.samplePose(a, visuals, fx, reducedMotion);
          break;
        }
        if (a.phase === 'recovery') {
          // The collapse and its rage penalty belong behind the blow that
          // shattered the formation, even if its anchor was struck last.
          if (a.volley && !fx.turbo && ev.type === 'array_broken' &&
              a.time-a.contactAt < a.waveAt(a.waveOrder.length-1)) break;
          if (a.volley && !fx.turbo && (this.queuedReturns.has(ev)||ev.type==='damage'&&ev.isCounter) &&
              a.time-a.contactAt < a.waveAt(a.waveOrder.length-1)+.066) break;
          if (!this.queuedReturns.has(ev) && a.relay?.isTransfer(ev) && a.relay.hold(ev,this.queue[1],a.time-a.contactAt)) {
            // Do not block the final victim's own debuff behind a return.
            this.queue.shift();
            cb.onEventDispatched?.(ev);
            changed = true;
            continue;
          }
          if (a.relay?.waitFor(ev,a.time-a.contactAt)) break;
          // Return shields and heals after the attack has read across the
          // enemy formation. Keep the damage and rescue events in order.
          if (a.volley && !fx.turbo && !a.relay?.handles(ev) && a.time-a.contactAt<a.sweepTime &&
              (ev.type==='shield'||ev.type==='heal' && !ev.revive) &&
              ev.sourceUid===a.cast.casterUid && !a.damagedUids.has(ev.targetUid)) break;
          if (startsNextAction(ev,this.queue[1],a.cast.casterUid)) break;
          // Named ignitions are part of the current cast. Natural end-of-round
          // burns still wait until the stage and its tally have closed.
          if (ev.type === 'damage' && ev.isDot) {
            if (!fx.turbo && ev.bonusLabel==='余焰' &&
                a.time-a.contactAt < (a.volley ? a.waveAt(a.waveOrder.length-1) : 0)+.33) break;
          }
        }
        if (ev.type === 'cast' || ev.type === 'round_start' || ev.type === 'battle_end' || ev.type === 'action_cancelled') break;
      }
      if (ev.type === 'battle_end' && (this.settleTimer > 0 || this.falls.size)) break;
      if (this.relic?.pending.has(ev)) {
        const delay = this.relic.waitFor(ev, fx.turbo || reducedMotion);
        if (delay > .0001) {
          this.waitTimer = delay;
          break;
        }
        const impact = this.relic.arrive(ev);
        if (impact) fx.spawnRing(impact.x, impact.y, 12, 64, [...this.relic.color, .83], .39, 4);
      }
      // The return strike is a consequence of the hit. Keep the damage event
      // queued until the counter has physically traversed the gap.
      if (ev.type === 'damage' && ev.isCounter && !fx.rebound && !fx.turbo && !reducedMotion) {
        const source = visuals.get(ev.sourceUid), target = visuals.get(ev.targetUid);
        if (source && target) {
          const duration = this.waitTimer = 0.14;
          fx.rebound = { source, target, duration, age: 0 };
          fx.spawnRing(source.x, source.y, 11, 64, [0.55, 0.93, 1, 0.86], 0.31, 4);
          break;
        }
      }
      this.queue.shift();
      this.deliver(ev,cb);
      this.dispatchEvent(ev, speed, reducedMotion, skipUltCutscene, state, visuals, fx, cb);
      // Resolve the simultaneous wave on this frame. Preserve the engine's order,
      // including reaction, death and shield receipts between its direct hits.
      // Never reach into the next cast or cross a new round.
      if (a?.volley && ev === a.hits[0]) {
        let end = this.queue.indexOf(a.hits[a.hits.length - 1]);
        // The final victim can also take a guaranteed secondary (e.g. 斧罡).
        // Give that rider exactly the same frame as the others.
        while (end >= 0) {
          const tail=this.queue[end+1];
          if (!tail || !(tail.type==='rage' && tail.delta>0 || tail.type==='damage' &&
              tail.isReaction && tail.sourceUid===a.cast.casterUid)) break;
          end++;
        }
        const returns:BattleEvent[]=[];
        const blocked=new Set<string>();
        // Keep healing before the counter in engine order, but never
        // recover blood before the enemy whose blood it was has been hit.
        if(!fx.turbo)for(let i=0;i<=end;i++){
          const e=this.queue[i];
          if(e.type==='damage'&&e.isCounter)blocked.add(e.targetUid);
          // The last defender's counter can also be *after* the batch.
          // In that case the relay deliberately opted out of the whole
          // caster track. Deliver its receipts only after the last impact.
          if((e.type==='heal'||e.type==='shield') && e.targetUid===a.cast.casterUid &&
              !a.relay?.handles(e))blocked.add(e.targetUid);
        }
        for (let i = 0; i <= end; ++i) {
          const next = this.queue.shift()!;
          if (blocked.size && ('targetUid' in next && next.targetUid && blocked.has(next.targetUid) ||
              next.type==='guardian_triggered' && next.savedUid && blocked.has(next.savedUid))) {
            this.queuedReturns.add(next);
            returns.push(next);
            cb.onEventDispatched?.(next);
            continue;
          }
          if (a.relay?.hold(next,this.queue[0],a.time-a.contactAt)) {
            cb.onEventDispatched?.(next);
            continue;
          }
          this.deliver(next,cb);
          this.dispatchEvent(next,speed,reducedMotion,skipUltCutscene,state,visuals,fx,cb);
        }
        if(returns.length)this.queue.unshift(...returns);
        // The blade already eases into a held contact pose. Long full-scene
        // pauses here freeze the fault before it can reach a single card.
        if (!reducedMotion && !fx.turbo) this.hitstopTimer = a.cast.skillKind === 'ultimate' ? .021 : .012;
      }
      changed = true;
    }
    if (changed) cb.onStateVisualDirty();
  }

  private callout(cb: ChoreoCallbacks, c: FloatingCallout): void {
    const a=this.action;
    if(a?.volley && a.phase==='recovery' && c.targetUid && !this.effects?.turbo) {
      const rank=a.waveOrder.indexOf(c.targetUid);
      if(rank>=0) {
        const elapsed=a.time-a.contactAt;
        const frame=this.effects?.actionFrame;
        const site=frame?.receivers[rank];
        if(frame && site) {
          const dx=site.x-frame.target.x, dy=site.y-frame.target.y;
          c.driftX=dx/Math.max(1,Math.hypot(dx,dy))*Math.min(11,(this.arena?.unitW??80)*.072);
        }
        c.waveAt=a.waveAt(rank);
        c.revealAfter=Math.max(0,c.waveAt+a.readoutDelay(rank)-Math.max(c.waveAt,elapsed));
        // Let the next wind-up start while the full spread is still legible.
        c.readUntil=a.waveAt(a.damagedUids.size-1)+2.77-Math.max(c.waveAt,elapsed);
        // Dispatch and impact are different clocks. Hold the whole receipt,
        // including counters and reactions, until the HP plate changes.
        if (elapsed<c.waveAt) {
          const row=this.waveText.get(c.targetUid);
          if (row) row.push(c);
          else this.waveText.set(c.targetUid,[c]);
          return;
        }
      }
    }
    this.showText(cb,c);
  }

  private showWaveText(cb: ChoreoCallbacks, row: FloatingCallout[]): void {
    // One simultaneous contact has one main number. Preserve the actual
    // operands and crit marks. Different strokes, returns and shields keep
    // their own clocks and accounting.
    const hits = row.filter(c=>c.stroke && !c.reflected && c.value?.startsWith('-')
      && (c.cls==='ft-heavy'||c.cls==='ft-crit'||c.cls==='ft-dmg'));
    if (hits.length!==2 || hits.some(c=>c.absorbed) ||
        row.some(c=>c.cls==='ft-shield' || c.label==='陨落' || c.revive)) {
      for (const c of row) this.showText(cb,c);
      return;
    }
    const strikes=hits.map(c=>({amount:Math.abs(Number(c.value)),crit:c.cls==='ft-crit'}));
    const critical=strikes.filter(s=>s.crit).length;
    const value='-'+(strikes[0].amount+strikes[1].amount);
    const label=strikes.map(s=>(s.crit?'暴':'')+s.amount).join('+');
    for (const c of row) {
      if (c===hits[1]) continue;
      if (c!==hits[0]) { this.showText(cb,c); continue; }
      this.showText(cb,{...c,strikes,value,label,text:label+' '+value,
        cls:critical?'ft-crit':c.cls,emphasis:critical?'critical':c.emphasis,
        openingImpact:{relative:c.relative??0,wound:c.wound??0},
        relative:Math.max(c.relative??0,hits[1].relative??0),
        wound:Math.max(c.wound??0,hits[1].wound??0)});
    }
  }

  private showText(cb: ChoreoCallbacks,c: FloatingCallout): void {
    if (c.captionTeam && !this.effects?.turbo) {
      // The inscription follows the plate, leaving the hit and its echo
      // their own beat. No waiting is added to the event queue.
      c.revealAfter = this.action?.volley ? .42 : .16;
    }
    const x = (c.x - this.screenW * 0.5) * this.camZoom + this.screenW * 0.5 + this.camOffX;
    const y = (c.y - this.screenH * 0.5) * this.camZoom + this.screenH * 0.5 + this.camOffY;
    cb.onFloatingText({ ...c, x, y });
  }

  private rescue(cb: ChoreoCallbacks, v: UnitVisualState, targetUid: string, label: string, hp: number): void {
    const value = '+' + hp;
    const side = v.x <= this.screenW * 0.5 ? 1 : -1;
    this.callout(cb, {
      x: v.x + side * Math.min(114, this.screenW * 0.17), y: v.y + 15,
      cls: 'ft-heal', emphasis: 'major', targetUid, label, value, text: label + ' ' + value,
    });
  }

  private unitCallout(cb: ChoreoCallbacks, v: UnitVisualState, targetUid: string, cls: string,
    label: string, value: string, emphasis: FloatingCallout['emphasis'], pairedWithHeal?: boolean, revive?: boolean,
    accent?: Pick<FloatingCallout,'stroke'|'beat'|'closing'|'terminal'|'absorbed'|'reflected'|'wound'|'relative'|'trueDamage'|'revealAfter'>): void {
    const minor = emphasis === 'minor';
    const chain = cls === 'ft-chain' && !!value;
    const key = targetUid + (minor ? ':status' : chain ? ':chain' : '');
    const previous = this.floatLanes.get(key);
    const lane = previous && this.elapsed - previous.last < 0.79 ? (previous.idx + 1) % 3 : 0;
    this.floatLanes.set(key, { idx: lane, last: this.elapsed });
    const mobile = this.screenW < 700 || this.screenH < 520;
    const group = this.action && value.startsWith('+') && (this.pinSelfPlate(targetUid) ||
      this.action.hits.length > 1 || this.action.groupSupport && this.action.recipientUids.includes(targetUid));
    const area = this.action && this.action.readoutTargets.size > 1 && this.action.readoutTargets.has(targetUid) ||
      this.relic && this.relic.targets.size > 1 && this.relic.targets.has(targetUid);
    const side = v.x > this.screenW * 0.5 ? -1 : 1;
    const space = Math.min(v.x, this.screenW - v.x);
    const wing = mobile ? Math.min(66, this.screenW * 0.19) : 89;
    // Split reaction names and their eventual bonus onto opposite shoulders.
    // A whole-row attack stays close to each victim, away from the row behind.
    const cluster = !!(group || area || chain && this.action?.strong && !this.action.damagedUids.has(targetUid))
      && (!minor || cls === 'ft-chain');
    const dx = cluster ? 0 : chain ? (space < wing + 31 ? side : -side) * wing :
      minor ? side * (area ? wing * 0.56 : wing) : [0, 16, -16][lane];
    const dy = cluster ? (this.arena?.unitH ?? 104) * .19 : chain ? (mobile ? 13 : 32) :
      minor ? 20 + lane * 20 : (mobile ? 42 : 54) + lane * (mobile ? 21 : 29);
    const text = label && value ? label + ' ' + value : label || value;
    // A counter can be completely absorbed. Its owner is still the attacker
    // even if the number is blue and the attacker currently spans both teams.
    const anchor = accent?.reflected ? {x:v.baseX,y:v.baseY-(this.arena?.unitH??104)*.19} :
      cluster ? { x: v.baseX, y: v.baseY - dy } : undefined;
    const delivery = this.action?.technique.delivery;
    const raiseOverWeapon = !this.action?.volley && (delivery === 'trinity' || delivery === 'arrow' || delivery === 'cleave' && this.action?.strong)
      && !chain && !accent?.reflected && value.startsWith('-')
      ? delivery : undefined;
    // Returning melee actors can still be standing over the victim. Leave
    // personal gains on their own rank, where the new stack will be spent.
    const selfGain = minor && cls === 'ft-buff' && this.action?.cast.casterUid === targetUid;
    const slotBox = {
      x: v.baseX,
      y: v.baseY,
      midline: this.arena && !this.arena.split
        ? 0.5 * (this.arena.coordinates('enemy', 4).y + this.arena.coordinates('player', 1).y)
        : undefined,
    };
    this.callout(cb, { x: anchor?.x ?? (selfGain ? v.baseX : v.x + dx),
      y: anchor?.y ?? (selfGain ? v.baseY : v.y) - dy,
      turboSlot: this.effects?.turbo && !anchor ? slotBox : undefined,
      unitSlot: slotBox,
      text, cls, targetUid, label, value, emphasis, pairedWithHeal, anchor, raiseOverWeapon, revive, ...accent });
  }

  private wound(ev:Damage, cb:ChoreoCallbacks) {
    const maximum=cb.lifeBefore?.(ev.targetUid)?.maxHp;
    return maximum && maximum>0 ? clamp((ev.effective ?? ev.amount)/maximum) : 0;
  }

  private relative(ev:Damage) {
    if(ev.isReaction || ev.isDot || ev.isCounter || ev.sourceUid!==this.action?.cast.casterUid)return 0;
    return (ev.effective ?? ev.amount)/(this.normalHit.get(ev.targetUid) || Infinity);
  }

  private recoil(ev:Damage, tv:UnitVisualState, visuals:Map<string,UnitVisualState>, fx:FxSystem, direct:boolean, strong:boolean, cb:ChoreoCallbacks, shield=ev) {
    if (ev.dodged) {
      if (!fx.turbo && !fx.reducedMotion) {
        const side=tv.baseX<this.screenW*.5?1:-1;
        if(tv.ghosts.length<3)tv.ghosts.push({x:tv.x,y:tv.y,roll:tv.roll,alpha:.42});
        tv.offsetX=side*Math.min(43,(this.arena?.unitW??99)*.46);
        tv.offsetY=-13;
        tv.roll=side*.132;
        tv.tiltX=-side*.24;
        tv.lift=.33;
        fx.spawnSparks(tv.x,tv.y,6,[.5,.84,1,.87],116,4,.27,-43,'shard');
      }
      return;
    }
    const a = this.action;
    const secondary = ev.isDot || ev.isReaction || ev.isCounter;
    const major = strong || ev.crit;
    const col: RGB = ev.crit ? [1, 0.88, 0.39] : direct ? a!.technique.color : [0.65, 0.85, 1];
    const src = visuals.get(ev.sourceUid);
    const radial = a?.route==='fault'||a?.route==='tide';
    const origin = a?.volley && direct ? (radial ? fx.actionFrame?.target : fx.actionFrame?.home) : undefined;
    const center = origin && a?.waveCenter===ev.targetUid;
    const drop=origin && (a?.route==='drops'||a?.route==='bolts');
    const sweep=origin && (a?.route==='gust'||a?.route==='sweep') && a.cast.skillKind==='ultimate';
    const dx = drop ? 0 : sweep ? 1 : origin && !center ? tv.baseX - origin.x : src ? tv.x - src.x : 0;
    const dy = drop ? 1 : sweep ? -.19 : origin && !center ? tv.baseY - origin.y : src ? tv.y - src.y : (tv.y < this.screenH * 0.5 ? -1 : 1);
    const len = Math.max(1, Math.hypot(dx, dy));
    if (shield.shieldAbsorbed>0) {
      if (!fx.reducedMotion && !fx.turbo) {
        fx.impacts.intercept(ev.targetUid, tv, this.arena?.unitH ?? 111, shield.shieldAfter===0, Math.atan2(dy,dx));
      }
      if (!ev.amount) {
        // The shell takes the force. Brace the card without a wound
        // flash, ghost, critical ring or a second, unrelated explosion.
        const kick=fx.reducedMotion ? 2 : 6;
        tv.offsetX=kick*dx/len;
        tv.offsetY=kick*dy/len;
        tv.roll=(dx>=0 ? 1 : -1)*(fx.reducedMotion ? .012 : .035);
        tv.hitFlash=fx.turbo || fx.reducedMotion ? .16 : .08;
        tv.scalePulse=fx.reducedMotion ? 0 : -.017;
        return;
      }
    }
    // Keep the leading edge on the victim. A small radial kick displaces
    // the card without throwing a distant rank through its neighbour.
    const kick = fx.reducedMotion ? 3 : origin ? Math.min(39,(this.arena?.unitH ?? 111)*(center?.271:.193)) : secondary ? 9 :
      strong && !a?.last ? 14 : major ? 33 : 23;
    const intensity=impactWeight(this.relative(ev),this.wound(ev,cb));
    const weight = fx.reducedMotion || fx.turbo || secondary ? 0 : smooth((intensity-.44)/.56);
    const impulse = kick * (1 + weight * (origin ? .14 : .22));
    if (weight > .06) {
      // Let sparks fly out of the far edge of the struck card. A sweep gets
      // one camera accent, never six independent full-screen shakes.
      const size = Math.min(134,this.arena?.unitW ?? 98);
      const x = tv.x + size * .26 * dx / len, y = tv.y + size * .18 * dy / len;
      fx.spawnSparks(x,y,Math.round(2+weight*(origin ? 4 : 6)),[1,.72,.26,.96],
        size*(1.32+weight),4+weight*2,.29+.14*weight,183,'streak',true,Math.atan2(dy,dx));
      if (!origin || center) fx.addShake((strong ? 5 : 2.2) + (strong ? 6 : 4.6)*weight);
    }
    if (!fx.turbo && !fx.reducedMotion && major && !origin && tv.ghosts.length < 3) {
      tv.ghosts.push({ x: tv.x, y: tv.y, roll: tv.roll, alpha: 0.38 });
    }
    tv.offsetX = dx / len * impulse;
    tv.offsetY = dy / len * impulse;
    tv.roll = (dx >= 0 ? 1 : -1) * (fx.reducedMotion ? 0.025 : origin ? (center?.124:.094) : major ? 0.22 : 0.135);
    if (origin && !fx.reducedMotion) {
      tv.tiltX = -dx / len * .186;
      tv.tiltY = dy / len * .153;
    }
    tv.hitFlash = fx.reducedMotion ? 0.21 : ev.crit ? 0.59 : ev.isDot ? 0.31 : major ? 0.54 : 0.46;
    tv.scalePulse = fx.reducedMotion ? 0 : (major ? -.094 : -.042) - .038*weight;
    if (origin && a?.route==='fault' && !fx.turbo && !fx.reducedMotion) {
      const span=this.arena?.unitW ?? 96;
      const tint=a!.technique.motif==='genesis' ? [1,.78,.32] as const : a!.technique.color;
      fx.spawnRing(tv.baseX,tv.baseY,span*.14,span*.74,[...tint,.87],.317,Math.max(3,span*.036));
    }
    if (!direct && !ev.isDot && !a?.volley) {
      fx.spawnLight(tv.x, tv.y + 16, 85, [...col, 0.36], 0.34);
      fx.spawnSparks(tv.x, tv.y, 7, [...col, 0.96], 151, 6, 0.34, 52, 'shard');
    } else if (ev.isDot) fx.spawnFlame(tv.x, tv.y + 19, 26, [1, 0.46, 0.16, 0.8], 0.34);
    if (ev.crit && !origin) fx.spawnRing(tv.x, tv.y, 12, 71, [1, 0.87, 0.36, 0.87], 0.37, 4);
  }

  private endBolt(ev: Damage, v: UnitVisualState, fx: FxSystem, cb: ChoreoCallbacks): void {
    const index=this.boltIndex++, last=!this.queue.some(isEndBolt);
    const {baseX:x,baseY:y}=v;
    const w=this.arena?.unitW??84, h=this.arena?.unitH??106;
    const quiet=fx.reducedMotion || fx.turbo;
    if (!fx.turbo) {
      if (cb.onAudioCue) cb.onAudioCue('impact','thunder_judgment','basic',index,last,'bolt');
      else if (last) cb.onAudioSkill('thunder_judgment','basic');
      v.hitFlash=quiet ? .12 : .33;
    }
    if (!quiet) {
      // Confine the flash to one shoulder. Only the uppermost row in a
      // wide arena has open sky above it, the rest have another HP plate.
      const hand=index%2 ? -1 : 1;
      const high=this.arena?.split && y<this.arena.coordinates('player',1).y-h*.5;
      const top=Math.max((this.arena?.top??0)+8,y-h*(high?1.27:.74));
      const tip=x+w*.21*hand, foot=y+h*.13;
      const elbow=x+w*.32*hand, bend=y-h*.23;
      fx.spawnBeam(x+w*.43*hand,top,tip,foot,w*.38,[.64,.32,1,.97],.295,5.4,false);
      fx.spawnBeam(elbow,bend,x+w*.06*hand,foot,w*.19,[1,.65,.18,.94],.175,3.5);
      fx.spawnLight(tip,foot,w*.42,[.61,.24,.98,.46],.285);
      fx.spawnRing(tip,foot,w*.03,w*.29,[1,.74,.29,.9],.315,Math.max(2,w*.031),false,true,.38);
      // A gold seal closes over the violet channel as the bolt lands.
      fx.spawnRing(tip,foot,w*.47,w*.08,[1,.86,.54,.73],.24,Math.max(1,w*.019),false,true,.65);
      fx.spawnBeam(tip,top,tip,foot,w*.08,[1,.96,.78,.91],.135,1.3);
      v.offsetY=Math.min(9,h*.069);
      v.scalePulse=-.042;
    }
    // Pinned chain labels attach to the preceding attack. Use the independent
    // periodic-damage lane, with the actual HP removed even on a lethal tick.
    const anchor={x,y:y-h*.16}, value='-'+(ev.effective??ev.amount);
    this.callout(cb,{...anchor,anchor,unitSlot:{x,y},targetUid:ev.targetUid,cls:'ft-dot',
      label:'雷劫',value,text:'雷劫 '+value,emphasis:'normal',revealAfter:quiet?0:.085});
    this.settleTimer=Math.max(this.settleTimer,calloutLifetime(false,false)*.9);
    this.waitTimer=fx.turbo ? 0 : last ? .96 : quiet ? .066 : .145;
  }

  private damage(ev: Damage, visuals: Map<string, UnitVisualState>, fx: FxSystem, cb: ChoreoCallbacks): void {
    if (isEndBolt(ev)) {
      const target=visuals.get(ev.targetUid);
      if (target) this.endBolt(ev,target,fx,cb);
      return;
    }
    const a = this.action;
    a?.responded.add(ev.targetUid);
    const simultaneous = !!a?.volley && ev !== a.hits[0] && a.hits.includes(ev);
    const direct = a && (simultaneous || ev === a.hits[a.index] && a.atContact);
    const strong = !!(direct && a.strong);
    const secondary = ev.isDot || ev.isReaction || ev.isCounter;
    const major = strong || ev.crit;
    const tv = visuals.get(ev.targetUid);
    const delivery = a?.technique.delivery;
    // One swing can cross several targets. Give each contact its own
    // articulation, but reserve the low drum and decay for the final one.
    const sequence = strong && a.hits.length > 1 && (delivery === 'cleave' || delivery === 'bolt')
      && !fx.turbo && fx.actionFrame && cb.onAudioCue ? delivery : undefined;
    if (a && direct && fx.actionFrame && !simultaneous) {
      if(!ev.dodged)playImpact(fx, fx.actionFrame);
      if (!fx.turbo && a.strong && (a.volley?a.hits.some(hasImpactSound):hasImpactSound(ev))) cb.onScore?.('contact',a);
      if (!fx.turbo && !ev.dodged && (a.accentedStroke || sequence)) {
        cb.onAudioCue?.('impact', a.cast.vfx, a.cast.skillKind, a.index, a.last, sequence);
      }
      a.land(fx.actionFrame.target, fx.actionFrame.actor);
      this.frameDt = 0;
    }
    if (!fx.turbo && !fx.reducedMotion && !secondary && !ev.dodged) {
      const heavy = strong && (!a?.index || a.last);
      const heavyPause=a?.technique.delivery==='cleave'?.124:a?.technique.delivery==='arrow'?.078:.097;
      this.hitstopTimer = heavy ? (a?.last ? heavyPause : 0.059) : ev.crit ? 0.051 : strong ? 0.022 : 0.029;
      this.frameDt = 0;
    }
    this.settleTimer = Math.max(this.settleTimer, calloutLifetime(major, false) * 0.9);
    if (ev.isCounter) fx.rebound = null;
    if (!tv) return;
    const pending=a?.pendingPlates.get(ev.targetUid)?.includes(ev);
    if (!pending)
      this.recoil(ev,tv,visuals,fx,!!direct,!!strong,cb);
    if(ev.dodged) {
      this.unitCallout(cb,tv,ev.targetUid,'ft-buff','闪避','',strong?'major':'normal');
      if(!simultaneous)this.waitTimer=fx.turbo?.008:.088;
      return;
    }
    const stopped=ev.shieldAbsorbed>0 && ev.amount===0;
    const shattered=ev.shieldAbsorbed>0 && ev.shieldAfter===0;
    const name = stopped ? shattered ? '破盾' : ev.isCounter ? '反震 · 盾抵' : '护盾吸收' : ev.isCounter ? ev.bonusLabel || '反震' : ev.isDot ? ev.bonusLabel || '灼烧' : ev.isReaction ? ev.bonusLabel || '连携' :
      ev.crit ? '暴击' : ev.elementMod === 'advantage' ? '克制' : '';
    const label = !stopped && ev.shieldAbsorbed ? (name ? name + ' · ' : '') + (shattered?'破盾 ':'吸收 ') + ev.shieldAbsorbed : name;
    const value = stopped ? String(ev.shieldAbsorbed) : '-' + ev.amount;
    const cls = stopped ? 'ft-shield' : ev.isDot && !ev.bonusLabel ? 'ft-dot' : ev.isReaction || ev.isDot ? 'ft-chain' :
      ev.crit ? 'ft-crit' : strong ? 'ft-heavy' : ev.elementMod === 'advantage' || ev.isCounter ? 'ft-adv' : 'ft-dmg';
    this.unitCallout(cb, tv, ev.targetUid, cls, label, value, ev.crit ? 'critical' : major ? 'major' : 'normal',
      undefined,undefined,{ absorbed:ev.shieldAbsorbed, reflected:ev.isCounter, trueDamage:ev.isTrue && !stopped,
        wound:this.wound(ev,cb), relative:this.relative(ev),
        ...(direct && a ? {stroke:a.cast.skillKind,beat:a.index+1,closing:a.strong && a.last} : {}) });
    if (!pending && (!simultaneous || !fx.turbo))
      this.contactSound(ev,cb,strong&&!fx.turbo?a:undefined,ev,!!sequence);
    if (simultaneous) return;
    const outgoing = ev.sourceUid === 'treasure' && this.relic?.pending.size;
    this.waitTimer = fx.turbo ? 0.008 : secondary ? 0.065 : direct || outgoing ? 0.024 : 0.098;
  }

  /** Sound the material when the corresponding HP plate actually changes.
   * Paired bolts share a contact. One wave gets at most one cue per material. */
  private contactSound(ev:Damage, cb:ChoreoCallbacks, strike?:SkillTrack, shield=ev, sequence=false) {
    if (ev.dodged) return;
    const fracture=shield.shieldAbsorbed>0 && shield.shieldAfter===0;
    const block=shield.shieldAbsorbed>0 && !shield.amount;
    const cue=fracture?'shatter':block?'block':'strike';
    const played=strike?.volley ? strike.supportCues : undefined;
    if (played?.has(cue)) return;
    played?.add(cue);
    if (cue!=='strike') cb.onAudioSfx(cue,undefined,ev.targetUid);
    else if (!sequence || strike?.last) cb.onAudioSfx(ev.crit?'crit':'hit',ev.isCounter?'counter':ev.isDot?'dot':
      strike ? strike.last?'resolve':'pass' : undefined,ev.targetUid);
  }

  private supportImpact(ev: Extract<BattleEvent,{type:'heal'|'shield'}>, tv:UnitVisualState, fx:FxSystem, repeat:boolean,
    cb:ChoreoCallbacks, cues?:Set<string>) {
    const a=this.action, heal=ev.type==='heal', revival=heal && !!ev.revive;
    const {turbo,reducedMotion}=fx;
    // A resurrection has its own accent even when a prior heal has sounded.
    const cue=revival && !turbo ? 'revive' : ev.type;
    if (!cues?.has(cue)) {
      cb.onAudioSfx(ev.type,cue==='revive'?'revive':a?.support&&a.strong&&!turbo?'ward':undefined,ev.targetUid);
      cues?.add(cue);
      cues?.add(ev.type);
    }
    if (heal) {
      const flower=!turbo&&!reducedMotion&&
        (revival || !repeat && (a?.technique.motif==='dew' || a?.technique.motif==='stones'));
      if (flower) fx.impacts.bloom(ev.targetUid, tv, this.arena?.unitH ?? 111, revival);
      fx.spawnSparks(tv.x,tv.y,flower?4:repeat?3:8,revival?[1,.79,.43,.94]:[.35,.96,.62,.95],95,6,.45,-55,'star');
      fx.spawnLight(tv.x,tv.y,82,revival?[1,.72,.33,.35]:[.32,.97,.6,repeat?.24:flower?.29:.47],.45);
    } else {
      if (!turbo && !reducedMotion && !repeat) {
        fx.impacts.guard(ev.targetUid, tv, this.arena?.unitH ?? 111,
          a?.technique.delivery === 'ward' ? a.technique.color : undefined);
      } else {
        fx.spawnRing(tv.x, tv.y, 16, repeat ? 44 : 63, [0.46, 0.86, 1, repeat ? 0.52 : 0.81], repeat ? 0.29 : 0.42, 4, !repeat);
      }
    }
  }

  private dispatchEvent(ev: BattleEvent, speed: 1 | 2 | 3, reducedMotion: boolean, skipUltCutscene: boolean,
    state: BattleState, visuals: Map<string, UnitVisualState>, fx: FxSystem, cb: ChoreoCallbacks,
    following = this.queue[0]): void {
    const turbo = speed === 3;
    const screenW = this.screenW;
    const screenH = this.screenH;
    const cx = screenW * 0.5;
    const cy = screenH * 0.44;
    const previousHeal = this.recentHeal;
    this.recentHeal = ev.type === 'heal' && ev.amount > 0 ? ev : undefined;
    const action = this.action;
    if (action) {
      if (ev.type === 'damage' || ev.type === 'heal' || ev.type === 'shield') {
        if (ev.sourceUid === action.cast.casterUid && (ev.type !== 'damage' || (!ev.isDot || ev.bonusLabel) && !ev.isCounter)) {
          action.recordEffect(ev.amount + (ev.type === 'damage' ? ev.shieldAbsorbed : 0));
          this.delivered = [...this.delivered, ev];
        }
      } else if ((ev.type === 'rage' || ev.type === 'status' && ev.label) &&
          (action.phase !== 'approach' || action.responded.has(ev.targetUid))) {
        this.delivered = [...this.delivered, ev];
      }
    }
    if (ev.type === 'card_played' || ev.type === 'cast' || ev.type === 'round_start' || ev.type === 'battle_end') {
      this.relic = undefined;
    }
    // A boss can awaken and open a formation on the same blow. Its
    // response belongs on that receipt, without a second camera cut.
    if ((ev.type==='phase_transition' && action?.pendingPlates.get(ev.uid)?.includes(ev)) ||
        (ev.type==='array_deployed' && action?.pendingPlates.get(ev.array.anchorUid)?.includes(ev))) return;
    if (ev.type === 'array_deployed' || ev.type === 'array_broken' || ev.type === 'guardian_triggered' ||
        ev.type === 'phase_transition' || (ev.type === 'death_intercept' &&
          !action?.pendingPlates.get(ev.targetUid)?.includes(ev))) this.action?.yieldToReaction();
    switch (ev.type) {
      case 'round_start':
        this.boltIndex=0;
        return;
      case 'enemy_intents_declared':
      case 'card_drawn':
      case 'card_sealed':
      case 'rage':
        return;
      case 'card_played': {
        if(ev.card.category!=='art')return;
        const targets=(ev.artTargets??[]).flatMap(id=>{
          const actor=visuals.get(id);
          return actor ? [{x:actor.x,y:actor.y}] : [];
        });
        if(ev.card.sourceId==='art_shift_formation' && this.arena){
          const move=this.queue.find(item=>item.type==='reposition');
          if(move)targets.splice(0,targets.length,this.arena.coordinates('player',move.slotB),
            this.arena.coordinates('player',move.slotA));
        }
        this.waitTimer=fx.playScroll('art',ev.card.sourceId,targets,screenW,screenH);
        const detail=['神通'];
        if(ev.spiritGain)detail.push('灵力 +'+ev.spiritGain);
        if(ev.card.sourceId==='art_spirit_breath') {
          const drawn=this.queue.find(item=>item.type==='card_drawn');
          if(drawn)detail.push('抽牌 +'+drawn.cards.length);
        }
        if(!turbo)this.activeBanner={tag:'art',kicker:detail.join(' · '),title:ev.card.name,
          accentHex:'#83E6DA',timer:.957,maxTimer:.957};
        return;
      }
      case 'cast':
        this.beginCast(ev, state, visuals, fx, cb, speed, reducedMotion, skipUltCutscene);
        return;
      case 'damage':
        this.damage(ev, visuals, fx, cb);
        return;
      case 'exclusive_armed': {
        const v = visuals.get(ev.uid);
        if (v) {
          v.lift = 0.9;
          v.scalePulse = 0.25;
          fx.spawnRing(v.x, v.y, 18, 86, [1.0, 0.84, 0.35, 0.96], 0.52, 6, true, true);
          fx.spawnSparks(v.x, v.y, 14, [1.0, 0.90, 0.48, 0.95], 140, 7, 0.45, -40, 'star', true);
          this.callout(cb, { text: `专属就绪·${ev.cardName}`, x: v.x, y: v.y - 54, cls: 'ft-buff' });
        }
        this.waitTimer = 0.14;
        return;
      }

      case 'reposition': {
        const vA = visuals.get(ev.uidA);
        if (vA) {
          fx.spawnRing(vA.x, vA.y, 14, 62, [0.46, 0.88, 1.0, 0.85], 0.38, 4, false, true);
          this.callout(cb, { text: ev.reason, x: vA.x, y: vA.y - 46, cls: 'ft-buff' });
        }
        this.waitTimer = 0.22;
        return;
      }

      case 'treasure_cast': {
        const tierMeta = TIER_LABEL[ev.tier];
        const refine = state.equippedTreasureLevels?.[ev.treasureId]?.refine ?? 1;
        this.relic = new RelicCast(ev, this.queue, visuals, screenW, screenH, refine, turbo);
        if (!turbo) {
          this.activeBanner = {
            kicker: `${tierMeta.name}${ev.isMerit ? ' · 功德加持' : ''}`,
            title: `【${ev.treasureName}】`,
            tag: 'treasure',
            accentHex: tierMeta.hex,
            timer: 1.35,
            maxTimer: 1.35,
          };
          cb.onDuckBgm(1.5 / speed, ev.tier === 'chaos' ? 0.30 : 0.40);
          this.focusCameraOn(cx, cy, screenW, screenH, ev.tier === 'chaos' ? 1.07 : 1.04, 1.05, reducedMotion);
        }
        cb.onAudioSkill(ev.vfx, 'treasure');
        fx.playTreasureManifest(this.relic);
        this.waitTimer = this.relic.contact;
        return;
      }

      case 'treasure_passive': {
        const v = ev.targetUid ? visuals.get(ev.targetUid) : null;
        const field = this.formationCenter('player');
        const tx = v ? v.x : field.cx;
        const ty = v ? v.y - 54 : field.cy + (this.arena?.unitH ?? 117) * .99;
        fx.spawnRing(tx, ty + 30, 12, 58, [1.0, 0.86, 0.44, 0.78], 0.42, 4, true, true);
        this.callout(cb, { text: `灵宝·${ev.label}`, x: tx, y: ty, cls: 'ft-buff', emphasis: 'minor' });
        this.waitTimer = 0.14;
        return;
      }

      case 'array_deployed':
      case 'array_broken': {
        const isEnemy = ev.array.team === 'enemy';
        const anchor = visuals.get(ev.array.anchorUid);
        const { cx: arrCx, cy: arrCy } = this.formationCenter(ev.array.team);
        const broken = ev.type === 'array_broken';
        const duration = broken ? 1.35 : 1.2;
        if (!turbo) {
          this.activeBanner = {
            kicker: broken ? '破阵反噬 · ' + ev.reason : isEnemy ? '敌方大阵展开' : '主阵成势 · 阵眼定鼎',
            title: ev.array.name + (broken ? ' · 崩解' : ''),
            tag: broken ? 'array_break' : 'array',
            accentHex: broken || isEnemy ? '#FF6B78' : '#FFD166',
            timer: duration,
            maxTimer: duration,
          };
          if (broken) {
            cb.onDuckBgm(1.2 / speed, 0.38);
            this.hitstopTimer = reducedMotion ? 0 : 0.054;
          }
        }
        cb.onAudioSfx(broken ? 'array_break' : 'array');
        fx.playArray({
          cx: arrCx, cy: arrCy, anchorX: anchor?.x ?? arrCx, anchorY: anchor?.y ?? arrCy,
          scrollId: ev.array.scrollId, propId: ev.array.propId, isEnemy,
          color: isEnemy ? [0.96, 0.32, 0.44] : [1, 0.84, 0.36],
        }, screenW, screenH, broken);
        if (broken) {
          this.callout(cb, { text: ev.backlashText, x: arrCx, y: arrCy - 26, cls: 'ft-status', emphasis: 'minor' });
        } else if (anchor) {
          this.callout(cb, { text: '阵眼', x: anchor.x, y: anchor.y - 48, cls: 'ft-buff', emphasis: 'minor' });
        }
        // The array and its actual anchor ward are the same entry beat.
        const ward = !broken && action?.relay?.handles(ev) && following?.type === 'shield' &&
          following.targetUid === ev.array.anchorUid;
        this.waitTimer = turbo ? 0.26 : broken ? 0.7 : ward ? 0 : 0.63;
        return;
      }

      case 'array_expired': {
        this.callout(cb, { text: `${ev.array.name} 自然散去`, x: cx, y: cy, cls: 'ft-status' });
        this.waitTimer = 0.22;
        return;
      }

      case 'guardian_set': {
        const gx = ev.guardian.team === 'player' ? screenW * 0.22 : screenW * 0.78;
        const gy = ev.guardian.team === 'player' ? screenH * 0.56 : screenH * 0.30;
        fx.spawnRing(gx, gy, 12, 64, [0.76, 0.56, 1.0, 0.9], 0.45, 5, true, true);
        this.callout(cb, { text: `伏置护法·${ev.guardian.name}`, x: gx, y: gy - 32, cls: 'ft-buff' });
        this.waitTimer=fx.playScroll('guardian',ev.guardian.scrollId,[{x:gx,y:gy}],screenW,screenH);
        return;
      }

      case 'guardian_triggered': {
        const srcV = visuals.get(ev.savedUid ?? ev.triggerSourceUid);
        const gx = ev.guardian.team === 'player' ? screenW * 0.22 : screenW * 0.78;
        const gy = ev.guardian.team === 'player' ? screenH * 0.56 : screenH * 0.30;
        const trigger = ev.guardian.trigger;
        const recipients: string[] = [];
        if (trigger === 'on_enemy_debuff' || trigger === 'on_enemy_aoe') {
          // Team identity is stable. Alive/dead must be read from the presented
          // pose because the simulation has already resolved the entire turn.
          for (const u of state.units) {
            if (u.team === ev.guardian.team && visuals.get(u.uid)?.dissolve === 0) recipients.push(u.uid);
          }
        } else if (trigger === 'on_backline_hit') {
          const next = this.queue[0];
          if (next?.type === 'damage' && next.isCounter) recipients.push(next.sourceUid);
          else for (const e of this.queue) {
            if (e.type !== 'shield' || e.sourceUid !== 'guardian') break;
            recipients.push(e.targetUid);
          }
        } else recipients.push(ev.savedUid ?? ev.triggerSourceUid);
        const targets = recipients.flatMap(id => {
          const v = visuals.get(id);
          return v ? [{ x: v.x, y: v.y }] : [];
        });
        if (!turbo) {
          this.activeBanner = {
            kicker: ev.bossFallback ? '护法反制 · 首领绝技削弱' : ev.savedUid ? '护法现身 · 代受一劫' : '伏置护法 · 翻牌反制',
            title: ev.guardian.name,
            tag: 'guardian',
            accentHex: '#D8B4FF',
            timer: 1.35,
            maxTimer: 1.35,
          };
          cb.onDuckBgm(1.3 / speed, 0.35);
          this.hitstopTimer = reducedMotion ? 0 : 0.054;
        }
        cb.onAudioSfx('guardian');
        fx.playGuardianFlip(gx, gy, ev.guardian, targets, Math.min(1,screenW/483,screenH/526));
        if (ev.savedUid && ev.savedHp && srcV) {
          this.rescue(cb, srcV, ev.savedUid, '替死净化', ev.savedHp);
        } else {
          this.callout(cb, { text: ev.effectText, x: cx, y: cy - 30, cls: 'ft-buff', emphasis: 'minor' });
        }
        this.waitTimer = turbo ? 0.3 : 0.72;
        return;
      }

      case 'phase_transition': {
        const v = visuals.get(ev.uid);
        const def = DEITIES[ev.deityId];
        if (!turbo) {
          this.activeBanner = {
            kicker: `${def?.title || ''} · ${def?.name || ''} 形态蜕变`,
            title: ev.label,
            tag: 'phase', deityId:ev.deityId,
            accentHex: '#FF6B78',
            timer: 1.6,
            maxTimer: 1.6,
          };
          cb.onDuckBgm(1.6 / speed, 0.32);
          if (v && !reducedMotion) {
            this.spotlightUid = ev.uid;
            this.focusCameraOn(v.x, v.y, screenW, screenH, 1.08, 0.95, false);
          }
        }
        cb.onAudioSfx('phase',ev.deityId);
        if (v) playBossPhase(fx, ev.deityId, v, screenW, screenH);
        this.waitTimer = turbo ? 0.36 : 0.96;
        return;
      }

      case 'action_cancelled': {
        const v = visuals.get(ev.uid);
        if (v) {
          this.callout(cb, {
            text: `${ev.wasExclusive ? '专属技取消·' : ''}${ev.reason}`,
            x: v.x,
            y: v.y - 46,
            cls: 'ft-status',
          });
        }
        this.waitTimer = turbo ? 0.1 : 0.42;
        return;
      }

      case 'element_reaction': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          if (!action?.pendingPlates.get(ev.targetUid)?.includes(ev)) {
            fx.playElementReaction(ev.kind, tv.x, tv.y, !!action?.volley);
            cb.onAudioSfx('reaction', ev.kind, ev.targetUid);
          }
          // Its damage event follows later. Do not display the raw bonus as a heal.
          this.unitCallout(cb, tv, ev.targetUid, 'ft-chain', ev.label, '', 'minor');
        }
        this.waitTimer = turbo ? 0.02 : 0.108;
        return;
      }

      case 'heal':
      case 'shield': {
        const tv = visuals.get(ev.targetUid);
        if (!tv || ev.amount <= 0) return;
        const heal = ev.type === 'heal';
        const a = this.action;
        const paired = !heal && previousHeal?.targetUid === ev.targetUid &&
          (previousHeal.sourceUid === ev.sourceUid || ev.sourceUid === 'treasure');
        a?.responded.add(ev.targetUid);
        const group = a && a.supportEvents?.has(ev) && a.recipientUids.includes(ev.targetUid);
        const cues = a && (group || ev.sourceUid === a.cast.casterUid) ? a.supportCues :
          ev.sourceUid === 'treasure' ? this.relic?.cues : undefined;
        const key = ev.type + ':' + ev.targetUid;
        const repeat = cues?.has(key);
        const revival = heal && !!ev.revive;
        const major = revival || a?.support && a.strong && !paired && !group;
        if (!a?.pendingPlates.get(ev.targetUid)?.includes(ev))
          this.supportImpact(ev,tv,fx,!!repeat,cb,cues);
        // Group aid already lands in event order. Widen that short
        // cadence only for the text, never for a relay or an engine tick.
        let revealAfter=0;
        if (a && group && !turbo && !a.relay?.handles(ev) && !repeat && !paired) {
          // A passive ward can precede that ally's heal by just one
          // event. Reserve its row without flashing a stand-alone number.
          const other=(heal?'shield:':'heal:')+ev.targetUid;
          if (!a.supportCues.has(other)) revealAfter=Math.min(.23,a.supportRank++*(speed===2?.051:.038));
          if (!heal) for (let i=0;i<2;i++) {
            const next=this.queue[i];
            if (!next || !a.supportEvents?.has(next)) break;
            if (next.type==='heal' && next.targetUid===ev.targetUid && next.amount>0) revealAfter=.22;
          }
        }
        this.unitCallout(cb, tv, ev.targetUid, heal ? 'ft-heal' : 'ft-shield',
          revival ? '复活归阵' : heal ? '治疗' : '护盾', '+' + ev.amount, major ? 'major' : 'normal',
          paired || undefined, revival || undefined, revealAfter ? {revealAfter} : undefined);
        cues?.add(key);
        const next = following;
        // Staggered return flights already own the next beat. A second
        // timer would accumulate a frame of error per recipient at 2x.
        if (a?.relay?.handles(ev) && a.relay.handles(next)) return;
        if (!heal || next?.type !== 'shield' || next.targetUid !== ev.targetUid) {
          this.waitTimer = turbo ? 0.012 : repeat ? 0.018 : group ? 0.068 : 0.054;
        }
        return;
      }

      case 'status': {
        const tv = visuals.get(ev.targetUid);
        if (tv && ev.label) {
          const a = this.action;
          if (a?.revivalStatuses.has(ev)) return; // The heal displays the joint caption and actual restored amount.
          if (a && a.cast.deityId === 'nezha' && a.cast.casterUid === ev.targetUid && ev.applied &&
              (ev.kind === 'atk_up' || ev.kind === 'spd_up')) {
            // A critical strike refreshes two boons, sometimes six times in
            // the same attack. Keep all snapshots but show one caption.
            if (a.selfBoosts.has(ev.kind)) return;
            a.selfBoosts.add(ev.kind);
            const next = following;
            if (next?.type === 'status' && next.applied && next.targetUid === ev.targetUid &&
                (next.kind === 'atk_up' || next.kind === 'spd_up') && !a.selfBoosts.has(next.kind)) return;
            const text = a.selfBoosts.size === 2 ? '攻击↑ · 速度↑' : ev.kind === 'atk_up' ? '攻击↑' : '速度↑';
            this.callout(cb, { text, cls: 'ft-buff', emphasis: 'minor', targetUid: ev.targetUid,
              x: tv.baseX, y: tv.baseY + (this.arena?.unitH ?? 116) * .42 });
            return;
          }
          const buff = isBuff(ev.kind) || ev.kind==='heartlink';
          const groupSize = this.action?.statusSummary.get(ev) ?? this.relic?.statusSummary.get(ev);
          if (groupSize === 0) return;
          if (groupSize) {
            const team = state.units.find(u => u.uid === ev.targetUid)?.team ?? 'player';
            const delivery = a?.technique.delivery;
            const raiseOverWeapon = delivery === 'trinity' || delivery === 'cleave' ? delivery : undefined;
            const anchor = this.arena ? formationCaption(this.arena, team, !!raiseOverWeapon) : { x: cx, y: tv.baseY + 51 };
            const batchStatusLabels: Record<string, string> = {
              '攻+': '攻击提升',
              '攻-': '攻击降低',
              '防+': '护体',
              '护体': '护体',
              '速+': '速度提升',
              '速-': '减速',
              '缓速': '减速',
              '暴+': '暴击提升',
              '破甲': '破甲',
              '破绽': '破绽',
              '不屈': '不屈',
              '免死': '免死',
              '灼烧': '灼烧',
              '潮湿': '潮湿',
              '感电': '感电',
              '眩晕': '眩晕',
              '封法': '封法',
              '嘲讽': '嘲讽',
              '再生': '再生',
              '荆棘': '荆棘',
            };
            const detail = changeText(ev);
            const label = detail !== ev.label ? detail : batchStatusLabels[ev.label] ?? ev.label;
            const caption: FloatingCallout = { text: groupSize + ' 人 · ' + label, ...anchor, anchor, captionTeam: team, raiseOverWeapon,
              cls: buff ? 'ft-buff' : 'ft-status', emphasis: 'minor' };
            if (a?.volley && a.pendingPlates.size && !buff) this.waveCaptions.push(caption);
            else this.callout(cb,caption);
          } else {
            const mark = ev.kind === 'sword_mark' && ev.applied && this.action?.strong &&
              this.action.cast.deityId === 'tongtian';
            this.unitCallout(cb, tv, ev.targetUid, mark ? 'ft-chain' : buff ? 'ft-buff' : 'ft-status', changeText(ev), '', 'minor');
          }
          this.waitTimer = turbo ? 0 : 0.034;
        }
        return;
      }

      case 'death_intercept': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          if (!action?.pendingPlates.get(ev.targetUid)?.includes(ev)) {
            if (!action?.volley) fx.spawnRing(tv.x, tv.y, 18, 128, [1, 0.88, 0.36, 0.98], 0.68, 7, true);
            fx.spawnSparks(tv.x, tv.y, 24, [1, 0.90, 0.42, 1], 210, 8, 0.62, -30, 'star');
            cb.onAudioSfx('heal',turbo?undefined:'rescue',ev.targetUid);
          }
          this.rescue(cb, tv, ev.targetUid, ev.label, ev.healAmount);
        }
        this.waitTimer = turbo ? 0.08 : 0.45;
        return;
      }

      case 'death': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          // Intercepts and revivals never enter the finishing pose. Wait for
          // the last dispatched death even if several units fall in a sweep.
          const final = this.queue.at(-1)?.type === 'battle_end' &&
            !this.queue.some(step => step.type === 'damage' || step.type === 'death' || step.type === 'cast');
          if (final && !turbo && !reducedMotion && action?.strong) this.settleTimer = Math.max(this.settleTimer,
            action.contactAt + action.recovery - action.time + .23);
          const rank=action?.volley && !turbo ? action.waveOrder.indexOf(ev.targetUid) : -1;
          if (!turbo && !reducedMotion && (rank>=0 || this.trails.has(ev.targetUid))) {
            this.falls.set(ev.targetUid,{final, wave:rank>=0, hold:.58});
          } else {
            if (final && !turbo && !reducedMotion) fx.impacts.finish(tv.x,tv.y,screenW,screenH,fx.actionFrame,this.settleTimer);
            fx.playDeathShatter(tv.x,tv.y);
            cb.onAudioSfx(final&&!turbo?'final':'death',undefined,ev.targetUid);
          }
          this.unitCallout(cb, tv, ev.targetUid, 'ft-status', '陨落', '', 'minor',undefined,undefined,{terminal:final});
        }
        this.settleTimer = Math.max(this.settleTimer, 0.83);
        this.waitTimer = turbo ? 0.055 : 0.165;
        return;
      }

      case 'battle_end':
        this.boltIndex=0;
        this.activeBanner = null;
        this.spotlightUid = null;
        this.targetCamZoom = 1;
        this.targetCamOffX = this.targetCamOffY = 0;
        cb.onBattleEnded(ev.winner, ev.rounds, ev.report);
        return;
    }
  }
}
