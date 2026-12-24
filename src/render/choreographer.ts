import { DEITIES, ELEMENT_INFO } from '../data/deities';
import type { BattleEvent, BattleState, BattleSummaryReport, ElementReactionKind, TreasureTier } from '../types';
import type { FxSystem } from './fxSystem';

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
  title: string;      // e.g. "【三头六臂 · 风火燎原】"
  tag: 'ultimate' | 'exclusive' | 'treasure' | 'array' | 'array_break' | 'guardian' | 'phase';
  accentHex: string;
  timer: number;
  maxTimer: number;
}

export interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  cls: string;
}

export interface ChoreoCallbacks {
  onFloatingText: (callout: FloatingCallout) => void;
  onAudioSkill: (vfx: string, tier: 'basic' | 'ultimate' | 'exclusive' | 'treasure') => void;
  onAudioSfx: (kind: 'hit' | 'crit' | 'heal' | 'shield' | 'death' | 'array' | 'array_break' | 'guardian' | 'reaction' | 'phase', extra?: string) => void;
  onDuckBgm: (durationSec: number, ratio?: number) => void;
  onBattleEnded: (winner: 'player' | 'enemy', rounds: number, report: BattleSummaryReport) => void;
  onStateVisualDirty: () => void;
  onEventDispatched?: (ev: BattleEvent) => void;
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

const TIER_LABEL: Record<TreasureTier, { name: string; hex: string }> = {
  postnatal: { name: '后天灵宝 · 显形', hex: '#9ECBC3' },
  innate: { name: '先天灵宝 · 破印', hex: '#D8B4FF' },
  supreme: { name: '先天至宝 · 降世', hex: '#FFD166' },
  chaos: { name: '混沌至宝 · 归墟显圣', hex: '#7CE8FF' },
};

/** Maps every iconic deity to its dedicated collector pixel weapon/relic prop without mutating src/data/* */
const DEITY_PREFERRED_PROP: Record<string, string> = {
  pangu: 'prop_pangu_axe',
  sun_wukong: 'prop_jingu_bang',
  nezha: 'prop_fire_spear',
  yang_jian: 'prop_tri_glaive',
  xingtian: 'prop_xingtian_axe',
  hou_yi: 'prop_houyi_bow',
  luya: 'prop_luya_knife',
  hong_haier: 'prop_samadhi_lotus',
  taiyi: 'prop_fire_hood',
  tieshan: 'prop_banana_fan',
  laojun: 'prop_taiji_scroll',
  fuxi: 'prop_fuxi_guqin',
  guanyin: 'prop_willow_dew',
  zhenyuan: 'prop_cosmos_sleeve',
  zhao_gongming: 'prop_sea_pearl_orb',
  yunxiao: 'prop_golden_dipper',
  leizhenzi: 'prop_wind_thunder_wing',
  yuanshi: 'prop_talisman_seal',
  baize: 'prop_talisman_seal',
  jiang_ziya: 'prop_thunder_whip',
  weihu: 'prop_golden_bell',
  boss_lijing: 'prop_pagoda_tower',
  jinling_shengmu: 'prop_pagoda_tower',
  boss_wenzhong: 'prop_thunder_whip',
  boss_luohou: 'prop_chaos_lotus',
  nuwa: 'prop_five_stones',
  tongtian: 'prop_sword_zhuxian',
};

interface QueuedStep {
  delay: number;
  run: () => void;
}

/**
 * Decoupled Battle Choreography Engine:
 * - Translates deterministic BattleEvent[] causal chains into paced mythic spectacles!
 * - Default 1x speed gives crisp 0.65s regular moves and 1.8–2.5s cinematic Ultimates/Exclusives
 *   with charge-up, camera focus, calligraphy title banners, real pixel weapon/avatar props,
 *   hitstop frames, and strictly ordered causal impact/counter/break/death feedback.
 * - Speed changes (1x / 2x / 3x Turbo) ONLY scale presentation playback timing and NEVER alter logic.
 */
export class BattleChoreographer {
  private queue: BattleEvent[] = [];
  private subSteps: QueuedStep[] = [];
  private waitTimer = 0;

  public activeBanner: CinematicBanner | null = null;
  public spotlightUid: string | null = null;
  public spotlightDim = 0; // 0..0.48 darkening of non-featured units during high-drama casts
  public hitstopTimer = 0;
  public camZoom = 1.0;
  public camOffX = 0;
  public camOffY = 0;
  private targetCamZoom = 1.0;
  private targetCamOffX = 0;
  private targetCamOffY = 0;
  private focusHoldTimer = 0;

  private floatLanes = new Map<string, { idx: number; lastMs: number }>();
  private lastCasterPos: { x: number; y: number } | null = null;
  private lastCastElemRgb: [number, number, number] = [1.0, 0.88, 0.46];
  private lastCastHighlight = false;

  public clear(): void {
    this.queue.length = 0;
    this.subSteps.length = 0;
    this.waitTimer = 0;
    this.activeBanner = null;
    this.spotlightUid = null;
    this.spotlightDim = 0;
    this.hitstopTimer = 0;
    this.camZoom = 1.0;
    this.camOffX = 0;
    this.camOffY = 0;
    this.targetCamZoom = 1.0;
    this.targetCamOffX = 0;
    this.targetCamOffY = 0;
    this.focusHoldTimer = 0;
    this.floatLanes.clear();
    this.lastCasterPos = null;
    this.lastCastHighlight = false;
  }

  public enqueue(events: BattleEvent[]): void {
    this.queue.push(...events);
  }

  public isBusy(): boolean {
    return this.queue.length > 0 || this.subSteps.length > 0 || this.waitTimer > 0.01;
  }

  /** Instant skip of remaining visual queue (e.g. player hits Turbo mid-round); logic is already resolved! */
  public flushRemaining(
    visuals: Map<string, UnitVisualState>,
    state: BattleState | null,
    cb: ChoreoCallbacks,
  ): void {
    while (this.subSteps.length > 0) {
      const s = this.subSteps.shift()!;
      s.run();
    }
    while (this.queue.length > 0) {
      const ev = this.queue.shift()!;
      cb.onEventDispatched?.(ev);
      if (ev.type === 'death') {
        const v = visuals.get(ev.targetUid);
        if (v) v.dissolve = 1.0;
      } else if (ev.type === 'battle_end') {
        cb.onBattleEnded(ev.winner, ev.rounds, ev.report);
      }
    }
    this.waitTimer = 0;
    this.activeBanner = null;
    this.spotlightUid = null;
    this.targetCamZoom = 1.0;
    this.targetCamOffX = 0;
    this.targetCamOffY = 0;
    if (state) cb.onStateVisualDirty();
  }

  private getSpeedMult(speed: 1 | 2 | 3): number {
    if (speed === 3) return 5.2;
    if (speed === 2) return 1.95;
    return 1.0;
  }

  private nextFloatOffset(targetUid: string, isStatus = false): { dx: number; dy: number } {
    const now = performance.now();
    const key = isStatus ? `${targetUid}:st` : targetUid;
    const prev = this.floatLanes.get(key);
    let idx = 0;
    if (prev && now - prev.lastMs <= 420) {
      idx = (prev.idx + 1) % 4;
    }
    this.floatLanes.set(key, { idx, lastMs: now });
    if (isStatus) {
      const side = idx % 2 === 0 ? -1 : 1;
      return { dx: side * 38, dy: 50 + Math.floor(idx / 2) * 20 };
    }
    const laneDx = idx === 0 ? 0 : idx === 1 ? 18 : idx === 2 ? -18 : 6;
    return { dx: laneDx, dy: 52 + idx * 23 };
  }

  private focusCameraOn(x: number, y: number, screenW: number, screenH: number, zoom: number, holdSec: number, reducedMotion: boolean): void {
    if (reducedMotion) return;
    this.targetCamZoom = zoom;
    this.targetCamOffX = Math.max(-56, Math.min(56, (screenW * 0.5 - x) * 0.14));
    this.targetCamOffY = Math.max(-36, Math.min(36, (screenH * 0.45 - y) * 0.14));
    this.focusHoldTimer = Math.max(this.focusHoldTimer, holdSec);
  }

  public update(
    rawDt: number,
    speed: 1 | 2 | 3,
    reducedMotion: boolean,
    skipUltCutscene: boolean,
    screenW: number,
    screenH: number,
    state: BattleState | null,
    visuals: Map<string, UnitVisualState>,
    fx: FxSystem,
    cb: ChoreoCallbacks,
  ): void {
    const speedMult = this.getSpeedMult(speed);
    const dt = rawDt * speedMult;

    // Hitstop freeze-frame (brief impactful pause on crits/highlights)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      return;
    }

    // Smooth banner timer
    if (this.activeBanner) {
      this.activeBanner.timer -= rawDt * (speed === 3 ? 3.5 : speed === 2 ? 1.55 : 1.0);
      if (this.activeBanner.timer <= 0) this.activeBanner = null;
    }

    // Smooth camera focus & return
    if (this.focusHoldTimer > 0) {
      this.focusHoldTimer -= dt;
      if (this.focusHoldTimer <= 0) {
        this.targetCamZoom = 1.0;
        this.targetCamOffX = 0;
        this.targetCamOffY = 0;
        this.spotlightUid = null;
      }
    }
    const camLerp = Math.min(1, rawDt * 7.5);
    this.camZoom += (this.targetCamZoom - this.camZoom) * camLerp;
    this.camOffX += (this.targetCamOffX - this.camOffX) * camLerp;
    this.camOffY += (this.targetCamOffY - this.camOffY) * camLerp;
    const wantDim = this.spotlightUid ? 0.42 : 0;
    this.spotlightDim += (wantDim - this.spotlightDim) * Math.min(1, rawDt * 8.5);

    // Process scheduled sub-steps of active choreography first!
    if (this.subSteps.length > 0) {
      this.subSteps[0].delay -= dt;
      while (this.subSteps.length > 0 && this.subSteps[0].delay <= 0) {
        const step = this.subSteps.shift()!;
        step.run();
      }
    }

    if (this.waitTimer > 0) {
      this.waitTimer = Math.max(0, this.waitTimer - dt);
      return;
    }

    if (this.queue.length === 0 || !state) return;
    const ev = this.queue.shift()!;
    this.dispatchEvent(ev, speed, reducedMotion, skipUltCutscene, screenW, screenH, state, visuals, fx, cb);
  }

  private dispatchEvent(
    ev: BattleEvent,
    speed: 1 | 2 | 3,
    reducedMotion: boolean,
    skipUltCutscene: boolean,
    screenW: number,
    screenH: number,
    state: BattleState,
    visuals: Map<string, UnitVisualState>,
    fx: FxSystem,
    cb: ChoreoCallbacks,
  ): void {
    const turbo = speed === 3;
    const cx = screenW * 0.5;
    const cy = screenH * 0.44;
    cb.onEventDispatched?.(ev);

    switch (ev.type) {
      case 'round_start':
      case 'enemy_intents_declared':
      case 'card_drawn':
      case 'card_played':
      case 'card_sealed':
        cb.onStateVisualDirty();
        this.waitTimer = 0.04;
        return;

      case 'exclusive_armed': {
        const v = visuals.get(ev.uid);
        if (v) {
          v.lift = 0.9;
          v.scalePulse = 0.25;
          fx.spawnRing(v.x, v.y, 18, 86, [1.0, 0.84, 0.35, 0.96], 0.52, 6, true, true);
          fx.spawnSparks(v.x, v.y, 14, [1.0, 0.90, 0.48, 0.95], 140, 7, 0.45, -40, 'star', true);
          cb.onFloatingText({ text: `专属就绪·${ev.cardName}`, x: v.x, y: v.y - 54, cls: 'ft-buff' });
        }
        cb.onStateVisualDirty();
        this.waitTimer = 0.14;
        return;
      }

      case 'reposition': {
        const vA = visuals.get(ev.uidA);
        if (vA) {
          fx.spawnRing(vA.x, vA.y, 14, 62, [0.46, 0.88, 1.0, 0.85], 0.38, 4, false, true);
          cb.onFloatingText({ text: ev.reason, x: vA.x, y: vA.y - 46, cls: 'ft-buff' });
        }
        cb.onStateVisualDirty();
        this.waitTimer = 0.22;
        return;
      }

      case 'treasure_cast': {
        const tierMeta = TIER_LABEL[ev.tier];
        const targets = ev.targetUids
          .map((uid) => visuals.get(uid))
          .filter((v): v is UnitVisualState => !!v)
          .map((v) => ({ x: v.x, y: v.y }));
        if (!turbo) {
          this.activeBanner = {
            kicker: `${tierMeta.name}${ev.isMerit ? ' · 功德加持' : ''}`,
            title: `【${ev.treasureName}】`,
            tag: 'treasure',
            accentHex: tierMeta.hex,
            timer: 1.35,
            maxTimer: 1.35,
          };
          cb.onDuckBgm(1.5, ev.tier === 'chaos' ? 0.30 : 0.40);
          this.focusCameraOn(cx, cy, screenW, screenH, ev.tier === 'chaos' ? 1.07 : 1.04, 1.05, reducedMotion);
        }
        cb.onAudioSkill(ev.vfx, 'treasure');
        fx.playTreasureManifest(ev.treasureId, ev.tier, cx, screenH * 0.465, targets);
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.22 : 1.18;
        return;
      }

      case 'treasure_passive': {
        const v = ev.targetUid ? visuals.get(ev.targetUid) : null;
        const tx = v ? v.x : cx;
        const ty = v ? v.y - 54 : cy + 60;
        fx.spawnRing(tx, ty + 30, 12, 58, [1.0, 0.86, 0.44, 0.78], 0.42, 4, true, true);
        cb.onFloatingText({ text: `灵宝·${ev.label}`, x: tx, y: ty, cls: 'ft-buff' });
        this.waitTimer = 0.14;
        return;
      }

      case 'array_deployed': {
        const isEnemy = ev.array.team === 'enemy';
        const anchorV = visuals.get(ev.array.anchorUid);
        const ax = anchorV ? anchorV.x : cx;
        const ay = anchorV ? anchorV.y : (isEnemy ? screenH * 0.27 : screenH * 0.62);
        const arrCy = isEnemy ? screenH * 0.28 : screenH * 0.60;
        if (!turbo) {
          this.activeBanner = {
            kicker: isEnemy ? '敌方大阵展开' : '主阵成势 · 阵眼定鼎',
            title: `【${ev.array.name}】`,
            tag: 'array',
            accentHex: isEnemy ? '#FF6B78' : '#FFD166',
            timer: 1.2,
            maxTimer: 1.2,
          };
        }
        cb.onAudioSfx('array');
        fx.playArrayDeployed(cx, arrCy, ax, ay, isEnemy ? [0.96, 0.34, 0.48] : [1.0, 0.84, 0.38]);
        if (anchorV) {
          cb.onFloatingText({ text: `阵眼绑定！`, x: anchorV.x, y: anchorV.y - 56, cls: 'ft-crit' });
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.18 : 0.88;
        return;
      }

      case 'array_broken': {
        const isEnemy = ev.array.team === 'enemy';
        const anchorV = visuals.get(ev.array.anchorUid);
        const ax = anchorV ? anchorV.x : cx;
        const ay = anchorV ? anchorV.y : (isEnemy ? screenH * 0.27 : screenH * 0.62);
        const arrCy = isEnemy ? screenH * 0.28 : screenH * 0.60;
        if (!turbo) {
          this.activeBanner = {
            kicker: `破阵反噬 · ${ev.reason}`,
            title: `【${ev.array.name} 崩解！】`,
            tag: 'array_break',
            accentHex: '#FF5E6C',
            timer: 1.35,
            maxTimer: 1.35,
          };
          cb.onDuckBgm(1.2, 0.38);
          this.hitstopTimer = reducedMotion ? 0 : 0.08;
        }
        cb.onAudioSfx('array_break');
        fx.playArrayBroken(cx, arrCy, ax, ay);
        cb.onFloatingText({ text: ev.backlashText, x: cx, y: arrCy - 26, cls: 'ft-crit' });
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.20 : 1.05;
        return;
      }

      case 'array_expired': {
        cb.onFloatingText({ text: `${ev.array.name} 自然散去`, x: cx, y: cy, cls: 'ft-status' });
        cb.onStateVisualDirty();
        this.waitTimer = 0.22;
        return;
      }

      case 'guardian_set': {
        const gx = ev.guardian.team === 'player' ? screenW * 0.14 : screenW * 0.86;
        const gy = ev.guardian.team === 'player' ? screenH * 0.60 : screenH * 0.28;
        fx.spawnRing(gx, gy, 12, 64, [0.76, 0.56, 1.0, 0.9], 0.45, 5, true, true);
        cb.onFloatingText({ text: `伏置护法·${ev.guardian.name}`, x: gx, y: gy - 32, cls: 'ft-buff' });
        cb.onStateVisualDirty();
        this.waitTimer = 0.26;
        return;
      }

      case 'guardian_triggered': {
        const srcV = visuals.get(ev.triggerSourceUid);
        const gx = ev.guardian.team === 'player' ? screenW * 0.22 : screenW * 0.78;
        const gy = ev.guardian.team === 'player' ? screenH * 0.56 : screenH * 0.30;
        const tx = srcV ? srcV.x : cx;
        const ty = srcV ? srcV.y : cy;
        if (!turbo) {
          this.activeBanner = {
            kicker: ev.bossFallback ? '护法翻牌 · Boss霸体替代反制' : '伏置护法 · 翻牌反制！',
            title: `【${ev.guardian.name}】`,
            tag: 'guardian',
            accentHex: '#D8B4FF',
            timer: 1.35,
            maxTimer: 1.35,
          };
          cb.onDuckBgm(1.3, 0.35);
          this.hitstopTimer = reducedMotion ? 0 : 0.08;
        }
        cb.onAudioSfx('guardian');
        fx.playGuardianFlip(gx, gy, tx, ty);
        cb.onFloatingText({ text: ev.effectText, x: cx, y: cy - 30, cls: 'ft-crit' });
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.22 : 1.08;
        return;
      }

      case 'phase_transition': {
        const v = visuals.get(ev.uid);
        const def = DEITIES[ev.deityId];
        if (!turbo) {
          this.activeBanner = {
            kicker: `${def?.title || ''} · ${def?.name || ''} 形态蜕变`,
            title: `【${ev.label}】`,
            tag: 'phase',
            accentHex: '#FF6B78',
            timer: 1.6,
            maxTimer: 1.6,
          };
          cb.onDuckBgm(1.6, 0.32);
          if (v) this.focusCameraOn(v.x, v.y, screenW, screenH, 1.08, 1.2, reducedMotion);
        }
        cb.onAudioSfx('phase');
        if (v) {
          fx.addShake(11);
          fx.addShockwave(v.x, v.y, 0.92);
          fx.spawnRing(v.x, v.y, 20, 165, [1.0, 0.30, 0.42, 0.95], 0.72, 7, true, true);
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.25 : 1.25;
        return;
      }

      case 'action_cancelled': {
        const v = visuals.get(ev.uid);
        if (v) {
          cb.onFloatingText({
            text: `${ev.wasExclusive ? '专属技取消·' : ''}${ev.reason}`,
            x: v.x,
            y: v.y - 46,
            cls: 'ft-status',
          });
        }
        this.waitTimer = turbo ? 0.1 : 0.42;
        return;
      }

      case 'cast': {
        const casterV = visuals.get(ev.casterUid);
        const casterUnit = state.units.find((u) => u.uid === ev.casterUid);
        const def = DEITIES[ev.deityId];
        const elemRgb = def ? hexToRgb01(ELEMENT_INFO[def.element].color) : ([1, 0.85, 0.4] as [number, number, number]);
        const targetPos = ev.targetUids
          .map((uid) => visuals.get(uid))
          .filter((v): v is UnitVisualState => !!v)
          .map((v) => ({ x: v.x, y: v.y }));

        const isHighlight = ev.skillKind === 'ultimate' || ev.skillKind === 'exclusive';
        const isExclusive = ev.skillKind === 'exclusive';
        const resolvedProp = ev.propId || DEITY_PREFERRED_PROP[ev.deityId] || def?.signatureProp;

        this.lastCasterPos = casterV ? { x: casterV.x, y: casterV.y } : { x: cx, y: cy };
        this.lastCastElemRgb = elemRgb;
        this.lastCastHighlight = isHighlight;

        if (isHighlight && !turbo && !skipUltCutscene) {
          // BEAT 1 (0.00-0.40s): Charge-Up (Ground Bagua Rune Ring + Colored GroundLight Pool + Windup Recoil + Camera Focus + Calligraphy Banner)
          this.spotlightUid = ev.casterUid;
          if (casterV) {
            const dirY = casterUnit?.team === 'player' ? -1 : 1;
            casterV.offsetY = -dirY * 9;
            casterV.lift = 1.12;
            casterV.scalePulse = 0.22;
            fx.playChargeAura(casterV.x, casterV.y, elemRgb, isExclusive);
            this.focusCameraOn(casterV.x, casterV.y, screenW, screenH, 1.07, 1.48, reducedMotion);
          }
          cb.onDuckBgm(2.1, 0.34);
          this.activeBanner = {
            kicker: `${def?.title || ''} · ${def?.name || ''}${isExclusive ? ' 【专属强技】' : ' 【能量绝技】'}`,
            title: `【${ev.skillName}】`,
            tag: isExclusive ? 'exclusive' : 'ultimate',
            accentHex: isExclusive ? '#FFD166' : (def ? ELEMENT_INFO[def.element].color : '#7CE8FF'),
            timer: 1.78,
            maxTimer: 1.78,
          };

          // BEAT 2 (0.40s): Lunge with Afterimages + Pixel Weapon/Avatar Manifest + Crisp Micro-Hitstop!
          this.subSteps.push({
            delay: 0.40,
            run: () => {
              if (casterV) {
                const dirY = casterUnit?.team === 'player' ? -1 : 1;
                const lungeDist = 54;
                for (let g = 0; g < 3; g++) {
                  const frac = g / 3;
                  casterV.ghosts.push({
                    x: casterV.x,
                    y: casterV.y + dirY * lungeDist * frac * 0.72,
                    roll: dirY * 0.14 * frac,
                    alpha: 0.56 - g * 0.15,
                  });
                }
                casterV.offsetY = dirY * lungeDist;
                casterV.roll = dirY * 0.14;
                casterV.lift = 1.25;
              }
              cb.onAudioSkill(ev.vfx, ev.skillKind);
              fx.playSignatureVfx(
                ev.vfx,
                casterV ? { x: casterV.x, y: casterV.y } : { x: cx, y: cy },
                targetPos.length ? targetPos : [{ x: cx, y: cy }],
                ev.skillKind,
                resolvedProp,
              );
              // Crisp micro-hitstop (0.056-0.066s, auto-scaled cleanly under reducedMotion)
              const isEpicTier = (def?.rarity ?? 0) >= 4 || casterUnit?.isBoss;
              this.hitstopTimer = Math.max(
                this.hitstopTimer,
                reducedMotion ? 0.016 : (isEpicTier ? 0.066 : 0.056),
              );
            },
          });

          // Total hold before Beat 3 damage/impact cascade & Beat 4 smooth aftermath
          this.waitTimer = 0.94;
        } else {
          // Crisp, snappy Regular Skill (0.58-0.75s total) OR Turbo mode (100% decoupled from logic)
          if (casterV) {
            const dirY = casterUnit?.team === 'player' ? -1 : 1;
            casterV.offsetY = dirY * (isHighlight ? 42 : 28);
            casterV.roll = dirY * 0.08;
            casterV.lift = isHighlight ? 0.9 : 0.55;
            casterV.ghosts.push({ x: casterV.x, y: casterV.y, roll: 0, alpha: 0.35 });
          }
          cb.onAudioSkill(ev.vfx, ev.skillKind);
          fx.playSignatureVfx(
            ev.vfx,
            casterV ? { x: casterV.x, y: casterV.y } : { x: cx, y: cy },
            targetPos.length ? targetPos : [{ x: cx, y: cy }],
            isHighlight ? ev.skillKind : 'basic',
            resolvedProp,
          );
          this.waitTimer = turbo ? 0.14 : (isHighlight ? 0.56 : 0.32);
        }
        return;
      }

      case 'damage': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          const tUnit = state.units.find((u) => u.uid === ev.targetUid);
          // BEAT 3: Layered Directional Recoil + Brief White-Gold Flash + Impact Afterimage + Spark/Light Feedback!
          tv.hitFlash = ev.crit ? 1.0 : 0.86;
          let dirX = 0;
          let dirY = tUnit?.team === 'enemy' ? -1 : 1;
          if (this.lastCasterPos && !ev.isDot) {
            const dx = tv.x - this.lastCasterPos.x;
            const dy = tv.y - this.lastCasterPos.y;
            const dLen = Math.hypot(dx, dy);
            if (dLen > 8) {
              dirX = dx / dLen;
              dirY = dy / dLen;
            }
          }
          const impulse = ev.isDot ? 10 : (ev.crit ? 30 : this.lastCastHighlight ? 24 : 18);
          // Leave crisp impact recoil afterimage on critical strikes or heavy highlight blows!
          if (!turbo && !ev.isDot && (ev.crit || this.lastCastHighlight)) {
            tv.ghosts.push({ x: tv.x, y: tv.y, roll: tv.roll, alpha: ev.crit ? 0.50 : 0.34 });
          }
          tv.offsetX += dirX * impulse * 0.65 + (Math.random() - 0.5) * 8;
          tv.offsetY += dirY * impulse;
          tv.roll = (dirX >= 0 ? 1 : -1) * (ev.crit ? 0.24 : 0.15);
          if (ev.crit) tv.scalePulse = -0.08;

          // Targeted impact sparks & colored tile GroundLight flash
          if (!ev.isDot) {
            const ic = ev.crit ? ([1.0, 0.90, 0.44] as [number, number, number]) : this.lastCastElemRgb;
            fx.spawnLight(tv.x, tv.y + 16, ev.crit ? 110 : 74, [ic[0], ic[1], ic[2], ev.crit ? 0.48 : 0.30], 0.36, true);
            if (ev.crit) {
              fx.spawnSparks(tv.x, tv.y, 12, [1.0, 0.92, 0.54, 1.0], 250, 8, 0.42, 120, 'shard', true);
              fx.spawnRing(tv.x, tv.y, 12, 68, [1.0, 0.90, 0.46, 0.92], 0.34, 5, false, true);
            }
          }

          let txt = `-${ev.amount}`;
          let cls = 'ft-dmg';
          if (ev.isReaction) {
            txt = `连携 -${ev.amount}`;
            cls = 'ft-crit';
          } else if (ev.crit) {
            txt = `暴击 -${ev.amount}!`;
            cls = 'ft-crit';
            if (!turbo) {
              this.hitstopTimer = Math.max(this.hitstopTimer, reducedMotion ? 0.014 : 0.048);
            }
          } else if (ev.elementMod === 'advantage') {
            txt = `克制 -${ev.amount}`;
            cls = 'ft-adv';
          } else if (ev.isDot) {
            txt = `灼烧 -${ev.amount}`;
            cls = 'ft-dot';
          } else if (ev.isCounter) {
            txt = `反震 -${ev.amount}`;
            cls = 'ft-adv';
          }
          if (ev.shieldAbsorbed > 0 && ev.amount === 0) {
            txt = `护盾吸收 ${ev.shieldAbsorbed}`;
            cls = 'ft-shield';
          } else if (ev.shieldAbsorbed > 0) {
            txt += ` (盾-${ev.shieldAbsorbed})`;
            if (tUnit && !tUnit.statuses.some((s) => s.kind === 'shield' && s.value > 0)) {
              fx.playShieldBreak(tv.x, tv.y);
            }
          }
          const fo = this.nextFloatOffset(ev.targetUid, false);
          cb.onFloatingText({ text: txt, x: tv.x + fo.dx, y: tv.y - fo.dy, cls });
          cb.onAudioSfx(ev.crit ? 'crit' : 'hit');
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.04 : 0.14;
        return;
      }

      case 'element_reaction': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          fx.playElementReaction(ev.kind as ElementReactionKind, tv.x, tv.y);
          const fo = this.nextFloatOffset(ev.targetUid, false);
          cb.onFloatingText({ text: `✦ ${ev.label} +${ev.bonusValue}`, x: tv.x + fo.dx, y: tv.y - fo.dy - 14, cls: 'ft-crit' });
          cb.onAudioSfx('reaction', ev.kind);
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.06 : 0.24;
        return;
      }

      case 'heal': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          fx.spawnSparks(tv.x, tv.y, 8, [0.35, 0.96, 0.62, 0.95], 95, 6, 0.45, -55, 'star', true);
          const fo = this.nextFloatOffset(ev.targetUid, false);
          cb.onFloatingText({ text: `+${ev.amount}`, x: tv.x + fo.dx, y: tv.y - fo.dy, cls: 'ft-heal' });
          cb.onAudioSfx('heal');
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.04 : 0.12;
        return;
      }

      case 'shield': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          fx.spawnRing(tv.x, tv.y, 16, 66, [0.46, 0.86, 1.0, 0.85], 0.42, 4, true, true);
          const fo = this.nextFloatOffset(ev.targetUid, true);
          cb.onFloatingText({ text: `护盾 +${ev.amount}`, x: tv.x + fo.dx, y: tv.y - fo.dy, cls: 'ft-shield' });
          cb.onAudioSfx('shield');
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.04 : 0.12;
        return;
      }

      case 'status': {
        const tv = visuals.get(ev.targetUid);
        if (tv && ev.label) {
          const isBuff = ['攻+', '速+', '免死', '护体', '暴+', '再生', '复活', '荆棘', '嘲讽'].some((k) => ev.label.includes(k));
          const fo = this.nextFloatOffset(ev.targetUid, true);
          cb.onFloatingText({ text: ev.label, x: tv.x + fo.dx, y: tv.y - fo.dy, cls: isBuff ? 'ft-buff' : 'ft-status' });
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.03 : 0.09;
        return;
      }

      case 'rage': {
        cb.onStateVisualDirty();
        this.waitTimer = 0.02;
        return;
      }

      case 'death_intercept': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          fx.spawnRing(tv.x, tv.y, 18, 128, [1.0, 0.88, 0.36, 0.98], 0.68, 7, true, true);
          fx.spawnSparks(tv.x, tv.y, 24, [1.0, 0.90, 0.42, 1], 210, 8, 0.62, -30, 'star', true);
          const fo = this.nextFloatOffset(ev.targetUid, false);
          cb.onFloatingText({ text: `${ev.label} +${ev.healAmount}`, x: tv.x + fo.dx, y: tv.y - fo.dy - 8, cls: 'ft-crit' });
          cb.onAudioSfx('heal');
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.10 : 0.48;
        return;
      }

      case 'death': {
        const tv = visuals.get(ev.targetUid);
        if (tv) {
          fx.playDeathShatter(tv.x, tv.y);
          const fo = this.nextFloatOffset(ev.targetUid, false);
          cb.onFloatingText({ text: '陨落', x: tv.x + fo.dx, y: tv.y - fo.dy, cls: 'ft-status' });
          cb.onAudioSfx('death');
        }
        cb.onStateVisualDirty();
        this.waitTimer = turbo ? 0.12 : 0.42;
        return;
      }

      case 'battle_end': {
        this.spotlightUid = null;
        this.targetCamZoom = 1.0;
        this.targetCamOffX = 0;
        this.targetCamOffY = 0;
        cb.onBattleEnded(ev.winner, ev.rounds, ev.report);
        this.waitTimer = 0.25;
        return;
      }
    }
  }
}
