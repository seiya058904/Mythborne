import { afterEach, describe, expect, it, vi } from 'vitest';
import { assetUrl, retainLoadedUiArt, retainedArtCount } from '../../assets';
import { DEITIES } from '../../data/deities';
import { SkillTrack, type MotionFrame } from '../../render/battleMotion';
import type { BattleEvent } from '../../types';
import { drawArc, releaseArc } from '../impactArc';

type CastEvent = Extract<BattleEvent, { type: 'cast' }>;
type DamageEvent = Extract<BattleEvent, { type: 'damage' }>;

function makeCast(deityId = 'sun_wukong', skillKind: CastEvent['skillKind'] = 'ultimate'): CastEvent {
  const d = DEITIES[deityId];
  const skill = skillKind === 'exclusive' ? d.exclusive.skill : d[skillKind];
  return {
    type: 'cast',
    casterUid: 'p1',
    deityId,
    skillName: skill.name,
    skillKind,
    vfx: skill.vfx,
    propId: skill.propId ?? d.signatureProp,
    targetUids: ['e1', 'e2'],
  };
}

function makeHit(targetUid: string, amount = 1200): DamageEvent {
  return {
    type: 'damage',
    sourceUid: 'p1',
    targetUid,
    amount,
    effective: amount,
    hpAfter: 2000,
    shieldAfter: 0,
    shieldAbsorbed: 0,
    crit: false,
    dodged: false,
    isTrue: false,
    isCounter: false,
    isReaction: false,
    elementMod: 'neutral',
  };
}

describe('P0/P1 performance regressions & structural guards', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('retainLoadedUiArt retains only already-loaded non-oath UI assets (including offline blob URLs) idempotently', () => {
    const created: string[] = [];
    class FakeImage {
      decoding = '';
      onerror: (() => void) | null = null;
      private _src = '';
      set src(v: string) {
        this._src = v;
        created.push(v);
      }
      get src() {
        return this._src;
      }
    }

    vi.stubGlobal('Image', FakeImage);
    vi.stubGlobal('window', {
      __MYTHBORNE_ASSETS__: {
        './assets/ui/test-sheet-retain.png': 'blob:mythborne-test/ui-sheet',
        './assets/ui/oaths/test-oath.webp': 'blob:mythborne-test/oath',
      },
    });
    const uiBlob = assetUrl('./assets/ui/test-sheet-retain.png');
    const oathBlob = assetUrl('./assets/ui/oaths/test-oath.webp');

    vi.stubGlobal('performance', {
      getEntriesByType: () => [
        { initiatorType: 'css', name: uiBlob },
        { initiatorType: 'img', name: oathBlob },
        { initiatorType: 'css', name: 'http://127.0.0.1/assets/ui/test-enamel-retain.webp' },
        { initiatorType: 'img', name: 'http://127.0.0.1/assets/ui/oaths/boss_luohou.webp' },
        { initiatorType: 'script', name: 'http://127.0.0.1/assets/index.js' },
        { initiatorType: 'fetch', name: 'http://127.0.0.1/assets/cards_atlas.json' },
      ],
    });

    const beforeCount = retainedArtCount();
    const addedFirst = retainLoadedUiArt();
    const addedSecond = retainLoadedUiArt();

    expect(addedFirst).toBe(2);
    expect(addedSecond).toBe(0);
    expect(retainedArtCount()).toBe(beforeCount + 2);
    expect(created).toContain(uiBlob);
    expect(created).toContain('http://127.0.0.1/assets/ui/test-enamel-retain.webp');
    expect(created).not.toContain(oathBlob);
    expect(created).not.toContain('http://127.0.0.1/assets/ui/oaths/boss_luohou.webp');
    expect(created).not.toContain('http://127.0.0.1/assets/index.js');
  });

  it('SkillTrack.sample with reusable scratch MotionFrame matches allocating frames and preserves snapshot isolation across strokes', () => {
    const hits = [makeHit('e1', 1500), makeHit('e2', 1800)];
    const trackAlloc = new SkillTrack(makeCast('sun_wukong', 'ultimate'), hits, false);
    const trackReuse = new SkillTrack(makeCast('sun_wukong', 'ultimate'), hits, false);

    const home = { x: 220, y: 260 };
    const target1 = { x: 610, y: 180 };
    const target2 = { x: 640, y: 280 };
    const scratch: MotionFrame = {
      action: trackReuse,
      actor: { x: 0, y: 0, roll: 0, lift: 0, pulse: 0, tiltX: 0, tiltY: 0 },
      target: { x: 0, y: 0 },
      sweepTarget: { x: 0, y: 0 },
      home: { x: 0, y: 0 },
      chargeY: 0,
      receivers: [],
      windup: 0,
      launch: 0,
      travel: 0,
      recover: 0,
      fade: 0,
      side: 1,
      hand: 1,
      width: 844,
      height: 390,
      scale: 1,
      reduced: false,
    };

    const stepAndAssert = (dt: number, target: { x: number; y: number }) => {
      trackAlloc.time += dt;
      trackReuse.time += dt;
      const expected = trackAlloc.sample(home, target, 844, 390, false);
      const actual = trackReuse.sample(home, target, 844, 390, false, undefined, undefined, scratch);
      expect(actual).toBe(scratch);
      expect(actual.actor.x).toBeCloseTo(expected.actor.x, 6);
      expect(actual.actor.y).toBeCloseTo(expected.actor.y, 6);
      expect(actual.actor.lift).toBeCloseTo(expected.actor.lift, 6);
      expect(actual.actor.roll).toBeCloseTo(expected.actor.roll, 6);
      expect(actual.actor.tiltX).toBeCloseTo(expected.actor.tiltX, 6);
      expect(actual.windup).toBeCloseTo(expected.windup, 6);
      expect(actual.launch).toBeCloseTo(expected.launch, 6);
      expect(actual.travel).toBeCloseTo(expected.travel, 6);
      expect(actual.fade).toBeCloseTo(expected.fade, 6);
      expect(actual.sweepTarget.x).toBeCloseTo(expected.sweepTarget.x, 6);
      expect(actual.sweepTarget.y).toBeCloseTo(expected.sweepTarget.y, 6);
      return { expected, actual };
    };

    // Walk stroke 1 through windup -> lunge -> land -> nextStroke -> stroke 2 -> recover
    for (let i = 0; i < 6; i++) stepAndAssert(0.05, target1);
    const hit1 = stepAndAssert(0.04, target1);
    trackAlloc.land(target1, hit1.expected.actor);
    trackReuse.land(target1, hit1.actual.actor);

    // Advance to stroke 2 while mutating scratch on every call
    trackAlloc.nextStroke(target2, hit1.expected.actor);
    trackReuse.nextStroke(target2, hit1.actual.actor);
    for (let i = 0; i < 6; i++) stepAndAssert(0.04, target2);
    const hit2 = stepAndAssert(0.04, target2);
    trackAlloc.land(target2, hit2.expected.actor);
    trackReuse.land(target2, hit2.actual.actor);
    for (let i = 0; i < 6; i++) stepAndAssert(0.05, target2);
  });

  it('releaseArc recycles impact arc canvases cleanly within bounded pool', () => {
    const createdCanvases: unknown[] = [];
    const makeCtx = (canvas: FakeCanvas) => ({
      canvas,
      setTransform() {},
      clearRect() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      quadraticCurveTo() {},
      closePath() {},
      stroke() {},
      fillRect() {},
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      arc() {},
      fill() {},
      globalCompositeOperation: 'source-over',
      globalAlpha: 1,
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      lineJoin: 'miter',
      shadowColor: '',
      shadowBlur: 0,
    });
    class FakeCanvas {
      width = 0;
      height = 0;
      attrs: Record<string, string> = {};
      parent: FakeArcHost | null = null;
      ctx = makeCtx(this);
      setAttribute(k: string, v: string) {
        this.attrs[k] = v;
      }
      getContext() {
        return this.ctx;
      }
      remove() {
        if (this.parent) {
          this.parent.children = this.parent.children.filter(c => c !== this);
          this.parent = null;
        }
      }
    }
    class FakeArcHost {
      children: FakeCanvas[] = [];
      props: Record<string, string> = {};
      style = { setProperty: (k: string, v: string) => { this.props[k] = v; } };
      constructor(public parentElement: FakeFloat) {}
      append(c: FakeCanvas) {
        c.parent = this;
        this.children.push(c);
      }
    }
    class FakeFloat {
      dataset: Record<string, string> = { grade: 'prism' };
      arcHost = new FakeArcHost(this);
      querySelector(sel: string) {
        return sel === '.damage-arc' ? this.arcHost : null;
      }
    }
    vi.stubGlobal('document', {
      createElement(tag: string) {
        if (tag === 'canvas') {
          const c = new FakeCanvas();
          createdCanvases.push(c);
          return c;
        }
        return new FakeFloat();
      },
    });

    const h1 = new FakeFloat();
    drawArc(h1 as unknown as HTMLElement, 0.05, false, 844);
    const firstCanvas = h1.arcHost.children[0];
    expect(firstCanvas).toBeDefined();
    expect(createdCanvases.length).toBe(1);

    releaseArc(h1 as unknown as HTMLElement);
    expect(h1.arcHost.children.length).toBe(0);

    const h2 = new FakeFloat();
    drawArc(h2 as unknown as HTMLElement, 0.05, false, 844);
    const recycledCanvas = h2.arcHost.children[0];
    expect(recycledCanvas).toBe(firstCanvas);
    expect(createdCanvases.length).toBe(1);
    releaseArc(h2 as unknown as HTMLElement);
  });

  it('guards CSS containment, non-inherited cut-in hiding, zero combat :has(), and hand dock inert detection', async () => {
    const fsSpec = 'node:' + 'fs';
    const fs = (await import(/* @vite-ignore */ fsSpec)) as { readFileSync(url: URL, enc: 'utf8'): string };
    const read = (rel: string) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    const stylesCss = read('../styles.css');
    const presCss = read('../battlePresentation.css');
    const hudCss = read('../battleHud.css');
    const scrollCss = read('../battleScroll.css');
    const galleryTs = read('../../render/portraitGallery.ts');

    // Viewport containers isolate battle/collection layout from #document
    expect(stylesCss).toMatch(/#game-shell\s*\{[^}]*contain:\s*size layout style/);
    expect(stylesCss).toMatch(/#ui-layer\s*\{[^}]*contain:\s*size layout style/);

    // Cut-in & focus hiding must not use inherited visibility/interactivity/pointer-events
    expect(presCss).not.toMatch(/interactivity:\s*inert/);
    expect(presCss).not.toMatch(/\.skirmish\.has-cinema[^}]*visibility:\s*hidden/);
    expect(presCss).not.toMatch(/\.out-of-focus[^}]*visibility:\s*hidden/);

    // Hot combat ancestor/HUD stylesheets must stay free of :has() selectors
    expect(hudCss).not.toContain(':has(');
    expect(scrollCss).not.toContain(':has(');
    expect(presCss).not.toMatch(/\.skirmish[^,{]*:has\(/);

    // Portrait gallery prioritizes .battle-hand-dock (which receives inert/arena-executing)
    expect(galleryTs).toContain("closest<HTMLElement>('.battle-hand-dock')");
    expect(galleryTs).toContain("classList.contains('arena-executing')");
  });
});
