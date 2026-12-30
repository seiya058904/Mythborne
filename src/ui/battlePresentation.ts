import { landscapes } from './landscapes';
import { assetUrl, printedImage } from '../assets';
import { animateTitle, nameplate } from './portraitStudy';
import { closeUpId, closeUpPath, coversBattlefield, drawPrelude, preludeOpacity } from '../render/battlePrelude';
import { calloutLifetime, calloutSpeed, type BattleChoreographer, type CinematicBanner, type FloatingCallout, type UnitVisualState } from '../render/choreographer';
import { formationCaption, motionScale, smooth, type ArenaProjection, type Point } from '../render/battleMotion';
import type { FxSystem } from '../render/fxSystem';
import { battleLayout, type BattleLayout } from './battleLayout';
import { impactGrade, impactWeight } from '../render/impactScale';
import { drawArc, releaseArc } from './impactArc';
import type { GlEngine } from '../render/glEngine';
import type { SettingsData } from '../types';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));

/** The two teams are stacked in portrait and face each other in landscape.
 * Map each slot to its new center and preserve local recoil. A free particle
 * outside the formations follows the viewport edges instead. */
export function arenaProjection(from: BattleLayout, to: BattleLayout): ArenaProjection {
  const slots = (['player', 'enemy'] as const).flatMap(team => Array.from({ length: 6 }, (_, i) =>
    ({ a: from.coordinates(team, i), b: to.coordinates(team, i) })));
  const scale = motionScale(to.width, to.height) / motionScale(from.width, from.height);
  const point = (x: number, y: number, destination?: Point) => {
    const globalX = x * to.width / from.width, globalY = y * to.height / from.height;
    let nearest = Infinity, slot = slots[0];
    for (const s of slots) {
      const d = destination
        ? (destination.x - s.b.x) ** 2 + (destination.y - s.b.y) ** 2
        : ((x - s.a.x) / from.lane) ** 2 + ((y - s.a.y) / from.pitch) ** 2;
      if (d < nearest) { nearest = d; slot = s; }
    }
    const local = destination ? 1 : 1 - smooth((nearest - 0.12) / 0.64);
    return {
      x: local * (slot.b.x + (x - slot.a.x) * scale) + (1 - local) * globalX,
      y: local * (slot.b.y + (y - slot.a.y) * scale) + (1 - local) * globalY,
    };
  };
  return { point, scale, switched: from.split !== to.split };
}

interface FloatingNumber {
  element: HTMLElement;
  digits: HTMLElement;
  response?: HTMLElement;
  responseAge?: number;
  force?: number;
  wound?: number;
  burst?: boolean;
  charged?: boolean;
  band?: {top:number;bottom:number};
  follow?: HTMLElement;
  turboSlot?: FloatingCallout['turboSlot'];
  driftX?: number;
  unitSlot?: FloatingCallout['unitSlot'];
  captionTeam?: FloatingCallout['captionTeam'];
  captions?: { text:string; cls:string }[];
  pages?: { text:string; cls:string }[][];
  page?: number;
  compact?: boolean;
  raiseOverWeapon?: FloatingCallout['raiseOverWeapon'];
  rise?: number;
  pin?: { world: Point; offsetX: number; offsetY: number; left: number; top: number; maxLift: number };
  age: number;
  life: number;
  x: number;
  y: number;
  width: number;
  height: number;
  // Screen-space footprint of the moving text, independent of camera zoom.
  centerX: number;
  textScale: number;
  targetUid?: string;
  major: boolean;
  minor: boolean;
  blocked?: boolean;
  lift: number;
  gradeRank?: number;
  total?: number;
  lastTransform?: string;
  lastOpacity?: string;
  lastBurnish?: string;
  lastStrike?: string;
  wave?: boolean;
  pair?: {digits:HTMLElement; total:string; first:string; secondCrit:boolean; landed:boolean; landedAt?:number; grade:string};
  ward?: { el: HTMLElement; count: number; total: number; pending: boolean };
  lastFollow?: string;
  lastAnswer?: string;
  lastRespEntry?: string;
}

const CRITICAL_MINOR_TAGS = new Set([
  '陨落', '闪避', '眩晕', '沉默', '冰封', '封印', '石化', '禁疗', '嘲讽', '绝技受阻',
]);
const GRADE_RANK: Record<string, number> = { gold: 0, violet: 1, prism: 2, storm: 3 };

// A response may be a counter, a heal or a shield. Capture the actual
// first value before adding a status. A later subtotal can replace it,
// even while the row is showing a different page. No per-frame split.
const rowPages = new WeakMap<HTMLElement, string[]>();
function queuePage(n: FloatingNumber, row: HTMLElement, detail: string, period: number) {
  const pages = rowPages.get(row) ?? [row.textContent ?? ''];
  if (pages.includes(detail)) return;
  pages.push(detail);
  rowPages.set(row, pages);
  row.dataset.extra = pages.slice(1).join('|');
  n.life = Math.max(n.life, period * pages.length + .2);
}
function setSubtotal(row: HTMLElement, text: string) {
  const pages = rowPages.get(row);
  if (pages) pages[0] = text;
  row.textContent = text;
}
function showPage(row: HTMLElement, index: number) {
  const pages = rowPages.get(row);
  if (!pages) return;
  const text = pages[index % pages.length];
  if (text !== row.textContent) row.textContent = text;
}

type Lens = Pick<BattleChoreographer, 'camZoom' | 'camOffX' | 'camOffY'> & { hitstopTimer?:number };
const project = (p: Point, lens: Lens, width: number, height: number) => ({
  x: (p.x - width / 2) * lens.camZoom + width / 2 + lens.camOffX,
  y: (p.y - height / 2) * lens.camZoom + height / 2 + lens.camOffY,
});

// Cut-in animation progress comes entirely from the combat clock. Switching
// speed, pausing, and returning from a hidden tab preserve the current pose.
// The lane fits the larger of two contacts, but the foil and the local
// discharge must not announce a stronger second hit on the first one.
function applyImpact(el:HTMLElement,grade:string,wound:number) {
  if(grade!=='gold')el.dataset.grade=grade;
  else delete el.dataset.grade;
  if(grade==='prism'||grade==='storm')el.dataset.burst='1';
  else delete el.dataset.burst;
  if(wound>=.5)el.dataset.wound=wound>=1?'full':wound>=.8?'deep':'half';
  else delete el.dataset.wound;
}

export class BattlePresentation {
  // CSS rasterizes its own image resources independently of WebGL textures.
  // Keep active battle brushes plus a bounded LRU of oath Image elements so
  // repeated battles and stage switches avoid Blink MemoryCache GC stalls,
  // while decoded ImageBitmaps are still closed on clear(false).
  private brushes = new Map<string, HTMLImageElement>();
  private studies = new Map<string, ImageBitmap>();
  private oathCache = new Map<string, HTMLImageElement>();

  prepare(cast: readonly string[], settings: SettingsData) {
    const paths = new Set(['ui/enamel', 'ui/inks', 'ui/jewels', 'ui/writ', 'ui/aureoles', 'cards_atlas', 'ui/fanfare.webp', 'ui/impact-seals.webp']);
    if (settings.battleSpeed !== 3) {
      paths.add('ui/endpapers.webp');
      paths.add('ui/vestments.webp');
      for (const id of cast) {
        if (id.startsWith('boss_') && landscapes[id]) paths.add('ui/'+landscapes[id][0]);
        if (settings.skipUltCutscene && !id.startsWith('boss_')) continue;
        if (closeUpPath(id)) paths.add(closeUpPath(id));
        if (id==='boss_luohou' && closeUpPath(id+'_awakened')) paths.add(closeUpPath(id+'_awakened'));
      }
    }
    for (const path of this.brushes.keys()) if (!paths.has(path)) {
      this.brushes.delete(path);
      this.studies.get(path)?.close();
      this.studies.delete(path);
    }
    for (const path of paths) {
      if (this.brushes.has(path)) continue;
      const oath = path.startsWith('ui/oaths/');
      const fullPath = `./assets/${path}${path.includes('.') ? '' : '.png'}`;
      const cached = oath ? this.oathCache.get(path) : undefined;
      const img = cached ?? (oath ? new Image() : printedImage(fullPath));
      if (oath) {
        if (cached) {
          this.oathCache.delete(path);
          this.oathCache.set(path, cached);
        } else {
          img.decoding = 'async';
          img.src = assetUrl(fullPath);
          if (this.oathCache.size >= 28) {
            const oldest = this.oathCache.keys().next().value;
            if (oldest) this.oathCache.delete(oldest);
          }
          this.oathCache.set(path, img);
        }
      }
      this.brushes.set(path, img);
      void img.decode().then(async()=>{
        // ImageBitmaps bypass UNPACK_PREMULTIPLY_ALPHA_WEBGL. Decode
        // premultiplied here, with a plain image fallback on older devices.
        if(!oath || this.brushes.get(path)!==img ||
          typeof createImageBitmap!=='function')return;
        const bitmap=await createImageBitmap(img,{premultiplyAlpha:'premultiply'}).catch(()=>null);
        if(!bitmap)return;
        if(this.brushes.get(path)===img)this.studies.set(path,bitmap);
        else bitmap.close();
      }).catch(() => {
        if (this.brushes.get(path) === img) this.brushes.delete(path);
        if (this.oathCache.get(path) === img) this.oathCache.delete(path);
      });
    }
  }

  public getStudy(id: string): HTMLImageElement | ImageBitmap | undefined {
    const path = closeUpPath(id);
    if (!path) return undefined;
    const bmp = this.studies.get(path);
    if (bmp) return bmp;
    const img = this.brushes.get(path);
    return img && img.complete && img.naturalWidth ? img : undefined;
  }

  /** Space reserved by the fixed controls. Set with the board on resize. */
  headerBottom=58;
  layout?: BattleLayout;
  private banner: CinematicBanner | null = null;
  private titleMotion?: ReturnType<typeof animateTitle>;
  private host?: HTMLElement;
  private skirmish?: HTMLElement | null;
  private lastHostOpacity = '';
  private lastHostProgress = '';
  private lastHostIntro = '';
  private lastHostOutro = '';
  private lastUnfolding = false;
  private readonly coarsePointer = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
  private hits = new Map<string, { count: number; total: number; x: number; y: number; element: HTMLElement }>();
  private leadingBonus = new Map<string, FloatingNumber>();
  private leadingBoons = new Map<string, FloatingNumber>();
  private captions = new Map<string, FloatingNumber>();
  private readonly numbers = new Set<FloatingNumber>();

  // The label rectangles are cached by the HUD. Supply just the matching
  // foreground number, without a layout read or another per-frame DOM tree.
  receiptFor(uid: string) {
    for (const n of this.numbers) {
      if (!n.minor && n.age >= 0 && n.targetUid === uid) return n;
    }
  }

  captionFor(team: 'player' | 'enemy') {
    const label=this.captions.get(team);
    if (label && label.age>=0 && this.numbers.has(label)) return label;
  }

  reflow(previous: BattleLayout, board: BattleLayout, gl: GlEngine, settings: SettingsData,
    choreo: BattleChoreographer, visuals: Map<string, UnitVisualState>, fx: FxSystem): void {
    if (previous.width === board.width && previous.height === board.height) return;
    const p = arenaProjection(previous, board);
    choreo.reflow(p, board.width, board.height, visuals, fx, settings.reducedMotion);
    const reanchor = (n: { x: number; y: number; element: HTMLElement }) => {
      const v = visuals.get(n.element.dataset.target ?? '');
      Object.assign(n, p.point(n.x, n.y, v && { x: v.baseX, y: v.baseY }));
    };
    for (const h of this.hits.values()) reanchor(h);
    const visible = [...this.numbers];
    this.numbers.clear();
    for (const n of visible) {
      const v = visuals.get(n.element.dataset.target ?? '');
      const nextSlot = v ? {
        x:v.baseX, y:v.baseY, midline:board.split ? undefined :
          .5*(board.coordinates('enemy',4).y+board.coordinates('player',1).y),
      } : undefined;
      if (n.turboSlot && nextSlot) n.turboSlot = nextSlot;
      if (n.unitSlot && nextSlot) n.unitSlot = nextSlot;
      if (n.pin && n.captionTeam) {
        n.pin.world = formationCaption(board, n.captionTeam, !!n.raiseOverWeapon);
        Object.assign(n, project(n.pin.world, choreo, board.width, board.height));
      } else if (n.pin && v) {
        n.pin.world = { x: v.baseX, y: v.baseY - board.unitH * .19 };
        Object.assign(n, project(n.pin.world, choreo, board.width, board.height));
      } else reanchor(n);
      n.lift = 0;
      this.place(n, board.width, board.height);
      if (n.pages) this.paginate(n, board.width);
      for (const h of this.hits.values()) {
        if (h.element === n.element) { h.x = n.x; h.y = n.y; }
      }
    }
    this.sync(choreo.activeBanner, gl, settings, 0, choreo);
  }

  clear(keepCache = false): void {
    this.leadingBonus.clear();
    this.leadingBoons.clear();
    this.captions.clear();
    this.hits.clear();
    this.host?.replaceChildren();
    this.host?.classList.remove('unfolding-relic');
    this.skirmish?.classList.remove('has-cinema', 'has-phase-scroll', 'unfolding-relic');
    this.host = undefined;
    this.titleMotion = undefined;
    this.skirmish = undefined;
    this.banner = null;
    this.lastHostOpacity = this.lastHostProgress = this.lastHostIntro = this.lastHostOutro = '';
    this.lastUnfolding = false;
    this.numbers.forEach(n => { releaseArc(n.element); n.element.remove(); });
    this.numbers.clear();
    if (!keepCache) {
      for (const bmp of this.studies.values()) bmp.close();
      this.studies.clear();
      for (const path of [...this.brushes.keys()]) {
        if (path.startsWith('ui/oaths/')) this.brushes.delete(path);
      }
    }
  }

  beginAction(): void {
    this.leadingBonus.clear();
    this.leadingBoons.clear();
    this.captions.clear();
    this.hits.clear();
    // On narrow mobile screens, smoothly clear older multi-target readouts from
    // the previous action once they have been legible long enough, so back-to-back
    // AoE waves stay crisp and never stack 15+ simultaneous floating labels.
    if (this.numbers.size >= 5 && this.layout && (this.layout.width < 720 || this.layout.height <= 520)) {
      for (const n of this.numbers) {
        if (!n.captionTeam && n.age >= (n.minor ? .8 : 1.12)) {
          n.life = Math.min(n.life, n.age + .48);
        }
      }
    }
  }

  drawIfCovered(gl:GlEngine,settings:SettingsData) {
    if (!this.banner || !coversBattlefield(gl,this.banner)) return false;
    this.prelude(gl,settings);
    return true;
  }

  prelude(gl:GlEngine,settings:SettingsData) {
    const b=this.banner;
    if (!b || !b.deityId || (b.tag!=='ultimate' && b.tag!=='exclusive')) return;
    const path=closeUpPath(closeUpId(b));
    drawPrelude(gl,b,this.studies.get(path)??this.brushes.get(path),settings.reducedMotion);
  }

  sync(b: CinematicBanner | null, gl: GlEngine, settings: SettingsData, dt: number, lens?: Lens): void {
    if (this.banner !== b || (b && !this.host?.isConnected)) {
      this.banner = b;
      this.host = document.getElementById('cinematic-banner-host') ?? undefined;
      this.skirmish = this.host?.closest<HTMLElement>('.skirmish') ?? null;
      this.host?.classList.remove('unfolding-relic');
      this.skirmish?.classList.remove('unfolding-relic');
      if (this.host) this.host.innerHTML = b ? nameplate(b) : '';
      const child = this.host?.firstElementChild;
      this.titleMotion = child?.classList.contains('cinema') ? animateTitle(child) : undefined;
      this.skirmish?.classList.toggle('has-cinema', !!this.titleMotion);
      this.skirmish?.classList.toggle('has-phase-scroll', !!child?.classList.contains('phase-scroll'));
      this.lastHostOpacity = this.lastHostProgress = this.lastHostIntro = this.lastHostOutro = '';
      this.lastUnfolding = false;
    }
    const cinematic = b && (b.tag === 'ultimate' || b.tag === 'exclusive');
    if (b && this.host) {
      const age = clamp(1 - b.timer / b.maxTimer, 0, 1);
      if (b.tag === 'treasure') {
        const unfolding = !settings.reducedMotion && age < .456;
        if (this.lastUnfolding !== unfolding) {
          this.lastUnfolding = unfolding;
          this.host.classList.toggle('unfolding-relic', unfolding);
          this.skirmish?.classList.toggle('unfolding-relic', unfolding);
        }
      }
      const fade = preludeOpacity(age);
      const t = settings.reducedMotion ? 0.5 : age;
      const style = this.host.style;
      const opStr = fade >= 0.999 ? '1' : fade <= 0.001 ? '0' : fade.toFixed(3);
      if (this.lastHostOpacity !== opStr) {
        this.lastHostOpacity = opStr;
        style.opacity = opStr;
      }
      if (this.titleMotion) this.titleMotion(t, settings.reducedMotion);
      else if (b.tag === 'phase') {
        const prog = t.toFixed(3);
        const intro = Math.pow(1 - Math.min(t * 4.25, 1), 3).toFixed(3);
        const outro = Math.pow(Math.max(0, (t - 0.82) / 0.18), 2).toFixed(3);
        if (this.lastHostProgress !== prog) { this.lastHostProgress = prog; style.setProperty('--progress', prog); }
        if (this.lastHostIntro !== intro) { this.lastHostIntro = intro; style.setProperty('--intro', intro); }
        if (this.lastHostOutro !== outro) { this.lastHostOutro = outro; style.setProperty('--outro', outro); }
      }
    }
    for (const n of this.numbers) {
      // The entrance follows the attack clock. Give the settled value
      // extra reading time at 2x without extending the cast or the round.
      const pace=settings.battleSpeed===2 && n.age>.52 && !n.wave ? 1.72 : calloutSpeed(settings.battleSpeed);
      if(!(n.age<0 && lens?.hitstopTimer)) n.age += dt * pace;
      if (n.age < 0) continue;
      // A speed change after contact must not rewind the return stroke.
      const secondAt=n.pair?.landedAt ?? (settings.battleSpeed===2 ? .36 : .28);
      if (n.pair && !n.pair.landed && (n.age>=secondAt || settings.reducedMotion)) {
        const {digits,total}=n.pair;
        if(digits.firstChild?.nodeType===3)digits.firstChild.textContent=total;
        else digits.textContent=total;
        digits.dataset.face=total;
        n.element.dataset.pair='sum';
        applyImpact(n.element,n.pair.grade,n.wound??0);
        if(n.pair.secondCrit)n.element.className=n.element.className.replace('ft-heavy','ft-crit');
        n.pair.landed=true;
        n.pair.landedAt=Math.min(n.age,secondAt);
      }
      if(n.ward?.pending && n.age>=.22) {
        n.ward.el.style.opacity='1';
        n.ward.pending=false;
      }
      if (n.pages?.length) {
        const page=Math.floor(n.age/.97)%n.pages.length;
        if(n.page!==page)this.paintCaption(n,page);
      }
      if (n.response) showPage(n.response, Math.floor(n.age / .88));
      if (n.follow) showPage(n.follow, Math.floor(n.age / .75));
      const t = n.age / n.life;
      if (t >= 1) {
        releaseArc(n.element);
        n.element.remove();
        this.numbers.delete(n);
        continue;
      }
      let dx = 0, dy = 0;
      if (n.pin && lens && !(n.captionTeam && this.layout?.split)) {
        const p = project(n.pin.world, lens, gl.width, gl.height);
        n.x = clamp(p.x + n.pin.offsetX, n.width / 2 + 5, gl.width - n.width / 2 - 5);
        n.y = clamp(p.y + n.pin.offsetY, this.headerBottom + n.height / 2 + 5, gl.height - n.height / 2 - 5);
        dx = n.x - n.pin.left;
        dy = n.y - n.pin.top;
      }
      if (n.driftX && !settings.reducedMotion && !n.compact && !n.turboSlot) {
        // Settle sideways before the eye moves down to a second receipt.
        const push = smooth(n.age/.106) * (1-smooth((n.age-.106)/.41)) * (n.response ? .38 : .83);
        dx += clamp(n.driftX*push, n.width/2+4-n.x, gl.width-n.width/2-4-n.x);
      }
      if (n.response && n.responseAge != null) {
        n.responseAge += dt * calloutSpeed(settings.battleSpeed);
        const arrival = settings.reducedMotion || n.turboSlot ? 1 : smooth(n.responseAge / .155);
        const entry = arrival.toFixed(2);
        if (n.lastRespEntry !== entry) {
          n.response.style.setProperty('--entry', entry);
          n.lastRespEntry = entry;
        }
        if (arrival>=1) n.responseAge=undefined;
      }
      const distance=n.pin ? n.pin.maxLift * (n.follow ? .28 : 1) : n.compact && n.minor ? 3 : n.turboSlot ? gl.height <= 520 ? 8 : 14 :
        gl.height<=520?(n.major?17:11):(n.major?46:26);
      const wound=n.turboSlot?0:n.wound??0;
      // Drop to the safe rest line and rebound above it. Never displace the
      // number down into a health plate, even when the camera pauses mid-hit.
      const landing=.077+.038*wound;
      const rebound=smooth((n.age-landing)/.097)*(1-smooth((n.age-landing-.097)/.185));
      const drop=wound>=.5 ? wound*(n.compact?4:n.pin?7:14)*(1-smooth(n.age/landing)+.42*rebound) : 0;
      const rise = (n.rise ? n.rise * (.76 + .24 * smooth(n.age / .15)) : 0)+drop;
      const lift = n.lift = settings.reducedMotion ? 0 : Math.min(
        Math.max(0,n.y-this.headerBottom-n.height/2-5), rise + distance*(1-(1-t)**2));
      const force=n.force??0;
      if(n.charged)drawArc(n.element,n.pair?.landed ? n.age-secondAt : n.age,settings.reducedMotion || settings.battleSpeed===3,gl.width);
      const enter = wound>=.5 ? .64 : n.major && !n.pin ? .83 : .69;
      const peak=n.minor ? 1.034 : 1.08+.176*force+.125*wound;
      // A plate struck first can stay up twice as long as a last hit.
      // Time the attack in seconds so every blow still lands on the beat.
      const attack = wound>=.5 ? landing : n.major ? .084 + .026 * force : .086;
      const fall = Math.max(0,n.age-attack);
      const echo=n.pair?.landed && !settings.reducedMotion ? Math.max(0,n.age-secondAt) : 0;
      const size = settings.reducedMotion ? 1 : echo>0 ? 1+.083*smooth(echo/.072)*(1-smooth((echo-.072)/.19)) :
        n.age < attack ? enter + (peak - enter) * smooth(n.age/attack) :
          1 + (peak-1)*Math.exp(-fall*13)*Math.cos(fall*(wound>=.5?27:14));
      const limit=n.compact || n.turboSlot ? 1.065 : n.pin ? 1.15 : 1.274+.066*wound;
      const center=(n.pin?n.pin.left:n.x)+dx;
      const rim=n.charged && !n.pin ? n.width*(n.burst?.105:.076) : 0;
      const space=(Math.min(center,gl.width-center)-3)*2/Math.max(1,n.width+2*rim);
      const vertical=n.band ? (n.band.bottom-n.band.top)/n.height : Infinity;
      const scale = n.captionTeam ? 1 : Math.min(limit,Math.max(1,space),Math.max(1,vertical),size);
      n.centerX=center;
      n.textScale=scale;
      if(n.band){
        const half=n.height*scale*.5;
        const at=clamp(n.y-lift,n.band.top+half,n.band.bottom-half);
        dy+=at-n.y+lift;
        n.lift=n.y-at;
      }
      // Include the step crossing the end so a late frame cannot leave
      // an auxiliary row half revealed.
      if(n.age - dt * pace < .91 && (force || n.follow || n.response || n.element.dataset.mote)) {
        const motion = !settings.reducedMotion && !n.turboSlot;
        const skipBurnish = this.coarsePointer || gl.width <= 720;
        const burnish = !skipBurnish && motion && force && n.age<.42 && (wound<.5 || n.pair) ? (force*(1-smooth(n.age/.42))).toFixed(2) : '0';
        const beat=n.pair?.landed ? n.age-secondAt : n.age;
        const strike = motion && beat<.315 && (n.element.dataset.force || n.element.dataset.mote)
          ? (smooth(beat/.048)*(1-smooth((beat-.065)/.25))).toFixed(2) : '0';
        // On short cards the follow-up and the recoiling HP number share
        // the same few pixels. Let the plate settle before revealing the row.
        const followAt = n.pair ? secondAt+.125 : n.pin && n.follow?.dataset.effect ? .206 : .14;
        // Limit inherited animation values to the glyph or line using them.
        if (!skipBurnish && n.lastBurnish !== burnish) { n.digits.style.setProperty('--burnish', burnish); n.lastBurnish = burnish; }
        if (n.lastStrike !== strike) { n.element.style.setProperty('--strike-ray', strike); n.lastStrike = strike; }
        if (n.follow) {
          const flw = motion?smooth((n.age-followAt)/.178).toFixed(2):'1';
          if (n.lastFollow !== flw) { n.follow.style.setProperty('--follow', flw); n.lastFollow = flw; }
        }
        if (n.response) {
          const answerAt = n.pair ? secondAt + .285 : n.follow?.dataset.effect ? .36 : .265;
          const ans = motion?smooth((n.age-answerAt)/.184).toFixed(2):'1';
          if (n.lastAnswer !== ans) { n.response.style.setProperty('--answer', ans); n.lastAnswer = ans; }
        }
      }
      const dpr = gl.dpr || 1;
      const snapped = (v:number) => Math.round(v*dpr)/dpr;
      // Keep floating text on its GPU compositor layer (translate3d) while
      // omitting scale() once settled so resting glyphs stay crisp at 1:1.
      const tf = `translate3d(calc(-50% + ${snapped(dx)}px),calc(-50% + ${snapped(dy-lift)}px),0)` +
        (settings.reducedMotion || n.age>(n.pair?secondAt+.27:.403) ? '' : ` scale(${scale.toFixed(3)})`);
      if (n.lastTransform !== tf) {
        n.element.style.transform = tf;
        n.lastTransform = tf;
      }
      const fade=Math.min(.45,n.life*.235);
      const op = (cinematic ? 0 : 1-smooth((n.age-n.life+fade)/fade)).toFixed(2);
      if (n.lastOpacity !== op) {
        n.element.style.opacity = op;
        n.lastOpacity = op;
      }
    }
  }

  private paintCaption(n:FloatingNumber,page:number) {
    const rows=n.pages![page];
    const body=n.digits;
    n.page=page;
    body.textContent='';
    rows.forEach(({text,cls},i)=>{
      const item=document.createElement('i');
      item.className=cls;
      item.textContent=text;
      if(i)body.append(' · ');
      body.append(item);
    });
  }

  private paginate(n:FloatingNumber,width:number) {
    const em=clamp(width*.0115,12,23);
    const limit=(this.layout?.split ? width*.5 : width)-18;
    let used=0,longest=0,head='';
    const pages:NonNullable<FloatingNumber['pages']>=[[]];
    for(const part of n.captions!){
      // Only omit an identical headcount within the same visible row.
      const prefix=part.text.match(/^\d+ 人 · /)?.[0]??'';
      let text=head&&head===prefix?part.text.slice(head.length):part.text;
      const cost=(s:string)=>em*(s.replace(/[ -~]/g,'').length*.42+s.length*.64+1.42);
      if(used&&used+cost(text)>limit){
        pages.push([]);
        text=part.text;
        used=0;
      }
      used+=cost(text);
      longest=Math.max(longest,used);
      pages[pages.length-1].push({...part,text});
      head=prefix;
    }
    n.pages=pages;
    n.width=Math.min(limit,longest);
    n.life=Math.max(n.life,.97*pages.length+.34);
    this.paintCaption(n,0);
  }

  callout(layer: HTMLElement, c: FloatingCallout, width: number, height: number): void {
    const caption = c.captionTeam;
    const compactBoard=width<720 || height<=520;
    // Keep a separate running subtotal for fully guarded blows. When the
    // guard fails, hand its subtotal to the life-loss caption. Never report
    // absorbed points as damage to health or as an allied shield grant.
    const wardHit = c.cls==='ft-shield' && !!c.value && !c.value.startsWith('+');
    const wardKey = 'ward-' + c.targetUid;
    const pierce = c.targetUid && c.value?.startsWith('-') && !c.reflected && c.cls!=='ft-dot';
    if (pierce) {
      const ward = this.hits.get(wardKey);
      if (ward) {
        this.hits.delete(wardKey);
        for(const n of this.numbers) if(n.element===ward.element) {
          this.numbers.delete(n);
          n.element.remove();
          break;
        }
        const covered = ward.total + (c.absorbed ?? 0);
        const prefix = c.label?.replace(/( · )?(破盾|吸收) \d+$/, '') ?? '';
        c={...c,label:(prefix?prefix+' · ':'')+(c.label?.includes('破盾')?'破盾 · 抵':'盾抵')+covered};
      }
    }
    if (c.turboSlot && c.targetUid) {
      // Adjacent attackers can strike the same card before the last number
      // fades. Preserve their individual amounts. Never total across casts.
      for (const n of this.numbers) {
        if (n.pin || n.element.dataset.target !== c.targetUid) continue;
        const title = n.element.querySelector('span');
        if (n.minor && !c.value && n.element.textContent === c.text) {
          n.age = Math.min(n.age, .13);
          return;
        }
        if (!c.value || !c.label || !title || title.textContent !== c.label) continue;
        if (['克制','暴击','护盾吸收','护盾','治疗'].includes(c.label)) {
          title.remove();
          if (n.age > .27) n.life = Math.min(n.life,n.age+.461);
        }
      }
    }
    const existing = caption && this.captions.get(caption);
    if (existing && this.numbers.has(existing) && existing.age < .45) {
      if(existing.captions&&!existing.captions.some(row=>row.text===c.text)){
        existing.captions.push({text:c.text,cls:c.cls});
        this.paginate(existing,width);
      }
      existing.age = Math.min(.1, existing.age);
      existing.life = Math.max(existing.life,1.6);
      return;
    }
    // A row-wide flurry can produce six direct totals and six follow-ups.
    // Keep the bonus on the card that actually received it. The subtotal
    // above the main number always refers to weapon hits alone.
    // Control conversion and the two exact changes arrive in one packet.
    // Put them on the same target's rotating line, even on wide screens.
    const condition = (c.cls==='ft-status'|| c.cls==='ft-buff') && !c.value && c.label !== '陨落'
      ? c.label === '霸体·转降攻破甲' ? (this.layout?.lane ?? width) < 95 ? '霸体·攻防↓' : '霸体·降攻破甲' : c.label
      : undefined;
    // Return a reactive heal to the same strike, in a separate colour and
    // ledger. A free-floating heal above the back rank looks like it healed
    // the person in front, especially on a narrow six-on-six board.
    if(c.targetUid && (c.label==='陨落' || c.value?.startsWith('+') && !c.revive &&
        (c.cls==='ft-heal'||c.cls==='ft-shield'))) {
      const cluster=this.hits.get('hit-'+c.targetUid);
      if(cluster) for(const n of this.numbers) {
        if(n.element!==cluster.element)continue;
        if(c.label==='陨落') {
          n.element.dataset.loss=c.terminal?'终结':'击破';
          n.age=Math.min(n.age,.214);
          return;
        }
        // A single basic strike can also trigger an ally's reactive heal.
        // Keep damage and recovery on the same card even without a volley pin.
        if(!n.pin && (!n.unitSlot || n.turboSlot))break;
        const tag=n.response??document.createElement('em');
        if(!n.response) {
          n.response=tag;
          tag.className='ft-response';
          n.element.append(tag);
          n.height+=n.compact?17:width<700?19:22;
        }
        const key=c.cls==='ft-heal'?'heal':'guard';
        // Relay is immediately followed by its own heal. Move the name
        // into the heal row so the next sword-mark hit keeps a free line.
        if (key==='heal' && n.follow?.textContent==='流沙渡厄') {
          tag.dataset.relay='1';
          n.follow.remove();
          n.follow=undefined;
          n.height-=14;
        }
        tag.dataset[key]=String(Number(tag.dataset[key]||0)+Number(c.value));
        const {heal,guard}=tag.dataset;
        setSubtotal(tag,(heal?(tag.dataset.relay?'流沙渡厄 +':'疗 +')+heal:'')+(guard?(heal?'  ':'')+'盾 +'+guard:''));
        n.responseAge=0;
        n.age=Math.min(n.age,.24);
        this.fitFollow(n,width,height);
        return;
      }
    }
    if (c.targetUid && (condition || (c.anchor || c.turboSlot || compactBoard) && c.cls === 'ft-chain')) {
      // A boon on the caster's own heal belongs with that receipt, not
      // at the former screen coordinates of the departing card.
      const aid = condition && c.cls==='ft-buff' ?
        this.hits.get('ft-heal-'+c.targetUid) ?? this.hits.get('ft-shield-'+c.targetUid) : undefined;
      const cluster = this.hits.get('hit-' + c.targetUid) ?? this.hits.get(wardKey) ?? aid;
      if (cluster) for (const number of this.numbers) {
        if (number.element !== cluster.element || (!number.pin && !c.turboSlot && !condition && !(compactBoard && c.cls === 'ft-chain'))) continue;
        // A reactive heal can grant multiple boons to the same recipient.
        // Rotate that card's response line instead of spilling into the HP
        // plate of its neighbour. The permanent counters stay on the rim.
        if(number.response && c.cls==='ft-buff' && condition && !c.turboSlot) {
          queuePage(number,number.response,condition,.88);
          if (number.element.classList.contains('ft-side-by-side')) this.fitFollow(number, width, height);
          return;
        }
        const row = number.follow ?? document.createElement('small');
        if (condition && (row.dataset.effect || row.dataset.extra || (row.textContent?.length ?? 0) + condition.length > 7)) {
          // On narrow mobile screens, keep secondary non-critical status tags
          // out of the floating crowd once the unit already shows a reaction
          // subtotal or a full follow line (the unit's status bar still updates).
          if ((compactBoard || number.pin) && number.follow && !c.turboSlot && !CRITICAL_MINOR_TAGS.has(condition) && condition.length <= 7) {
            if (!row.dataset.effect?.includes(condition)) {
              queuePage(number,row,condition,.75);
              delete row.dataset.brief;
              if (number.element.classList.contains('ft-side-by-side')) this.fitFollow(number, width, height);
            }
            return;
          }
          break;
        }
        const ignition=c.label==='余焰' && row.textContent==='火引';
        if (!condition && !ignition && row.textContent && !row.dataset.effect && row.textContent!==c.label) {
          // Never replace a stun or silence with an unrelated bonus.
          c = { ...c, anchor: undefined };
          break;
        }
        if (!row.parentNode) {
          number.follow = row;
          number.lastFollow = undefined;
          row.className = 'ft-follow';
          if(c.cls==='ft-buff')row.dataset.positive='1';
          number.element.append(row);
          number.height += c.turboSlot ? 21 : (number.compact ? 16 : 19);
        }
        if (condition) {
          if (!row.textContent?.split('·').includes(condition)) row.append((row.textContent ? '·' : '') + condition);
          number.age = Math.min(number.age, .35);
          this.fitFollow(number, width, height);
          return;
        }
        const before = Number(row.dataset.amount || 0);
        const amount = before + Math.abs(Number(c.value || 0));
        if (!row.dataset.effect || !c.value && !before) row.dataset.effect = c.label || '连携';
        else if (!c.value && row.dataset.effect !== c.label) row.dataset.effect = '连携';
        if (c.trueDamage) row.dataset.true='1';
        row.dataset.amount = String(amount);
        setSubtotal(row,row.dataset.effect + (amount ? ' -' + amount : ''));
        number.age = Math.min(number.age, .35);
        this.fitFollow(number, width, height);
        return;
      }
    }
    // VIS-002: Consolidate simultaneous same-unit short status/buff pills
    // (e.g., 攻- · 破甲) into one compact badge instead of stacking collisions.
    const shortTag = (c.cls === 'ft-status' || c.cls === 'ft-buff') && !c.value && c.label !== '陨落'
      ? (c.label || c.text) : undefined;
    if (c.targetUid && shortTag && !caption && shortTag.length <= 7) {
      for (const n of this.numbers) {
        if (!n.minor || n.captionTeam || n.element.dataset.target !== c.targetUid || n.age > 0.45) continue;
        if (!(n.element.className || '').split(/\s+/).includes(c.cls)) continue;
        const body = n.digits;
        const prev = body?.textContent ?? '';
        if (!body || !prev || prev.length > 9) continue;
        const parts = prev.split(' · ');
        if (parts.includes(shortTag)) {
          n.age = Math.min(n.age, 0.14);
          return;
        }
        if (parts.length < 3 && prev.length + shortTag.length + 3 <= 14) {
          body.textContent = prev + ' · ' + shortTag;
          n.age = Math.min(n.age, 0.14);
          this.numbers.delete(n);
          this.place(n, width, height);
          return;
        }
      }
    }
    // On narrow mobile screens during dense AoE waves, keep stale minor pills
    // clearing briskly and avoid stacking redundant 9th+ non-critical status tags
    // over active damage clusters (statuses remain immediately visible on unit bars).
    if (compactBoard && this.numbers.size >= 6) {
      for (const n of this.numbers) {
        if (n.minor && !n.captionTeam && n.age > 0.35) {
          n.life = Math.min(n.life, n.age + 0.32);
        }
      }
    }
    if (compactBoard && shortTag && c.targetUid && !caption && this.numbers.size >= 8 && !CRITICAL_MINOR_TAGS.has(shortTag)) {
      const cluster = this.hits.get('hit-' + c.targetUid);
      if (cluster) {
        for (const n of this.numbers) {
          if (n.element === cluster.element && n.follow) {
            if (n.response && c.cls === 'ft-buff') {
              queuePage(n,n.response,shortTag,.88);
              if (n.element.classList.contains('ft-side-by-side')) this.fitFollow(n, width, height);
            }
            return;
          }
        }
      }
    }
    // Group wards and heals can be separated by a different hero's
    // passive. Keep one receipt per beneficiary, within this action only.
    const aid=(c.cls==='ft-heal'||c.cls==='ft-shield') && c.value?.startsWith('+');
    let earlierWard: { count: number; total: number } | undefined;
    if (aid && c.targetUid && (c.anchor || c.pairedWithHeal)) {
      const shield=c.cls==='ft-shield';
      const key=(shield?'ft-heal-':'ft-shield-')+c.targetUid;
      const other=this.hits.get(key);
      if (other) for (const n of this.numbers) {
        if (n.element!==other.element || !c.pairedWithHeal && !n.pin) continue;
        if (shield) {
          this.addWard(n,Number(c.value),1,width,height);
          return;
        }
        // Don't discard a counter or a status attached to an earlier ward.
        if (n.response || n.follow) break;
        earlierWard=other;
        this.hits.delete(key);
        this.numbers.delete(n);
        n.element.remove?.();
        break;
      }
    }
    const el = document.createElement('div');
    // Only direct life loss drives the impact. A broken guard can carry a
    // much larger absorbed value, and the displayed amount may include overkill.
    const damage=c.value?.startsWith('-') && !['ft-dot','ft-chain','ft-shield'].includes(c.cls);
    const wound=damage ? clamp(c.wound??0,0,1) : 0;
    const relative=damage ? c.relative??0 : 0;
    const grade=damage && !c.turboSlot ? impactGrade(relative,wound) : 'gold';
    const charged=grade!=='gold';
    const burst=grade==='prism' || grade==='storm';
    const major = charged || wound>=.5 || c.emphasis === 'major' || c.emphasis === 'critical' || c.cls.includes('ft-heavy');
    const minor = c.emphasis === 'minor' || (!c.value && !/[+-]\d/.test(c.text));
    el.className = `float-text ${c.cls} ${major ? 'ft-major' : minor ? 'ft-minor' : ''}`;
    if(!c.turboSlot && (aid || c.cls==='ft-buff' || c.cls==='ft-status' || c.cls==='ft-crit'))
      el.dataset.mote='1';
    const weight=impactWeight(relative,0);
    const accent=(c.stroke==='ultimate'?.16:c.stroke==='exclusive'?.08:0)
      +(c.cls==='ft-crit'?.21:0)+Math.min(.09,((c.beat??1)-1)*.03)+(c.closing?.12:0);
    const force=damage?Math.min(1,weight*.38+accent+wound*.63+(burst?.16:charged?.06:0)):0;
    applyImpact(el,grade,wound);
    if(c.stroke)el.dataset.stroke=c.stroke;
    if(c.trueDamage)el.dataset.true='1';
    if(c.reflected){
      const name=c.label?.split(' · ')[0]||'反震';
      el.dataset.reflected=wardHit?'反震 · 盾抵'+c.value:name+' '+c.value;
    }
    if(c.closing)el.dataset.close='1';
    if(c.label?.includes('破盾'))el.dataset.fracture='1';
    if(c.label==='陨落')el.dataset.loss=c.terminal?'终结':'击破';
    if(c.anchor)el.dataset.pinned='1';
    if(damage && (force>.55 || wound>=.5))el.dataset.force='1';
    if (c.targetUid) el.dataset.target = c.targetUid;
    const hit = wardHit && !c.reflected ? wardKey : c.targetUid && (aid || c.value?.startsWith('-') && !['ft-chain', 'ft-dot'].includes(c.cls)
      && !c.label?.startsWith('反震')) ? `${aid?c.cls:'hit'}-${c.targetUid}` : undefined;
    const previous = hit && this.hits.get(hit);
    const revived = c.revive || previous && previous.element.dataset.revive;
    if (revived) el.dataset.revive = '1';
    const count = (previous ? previous.count : 0) + (c.strikes?.length ?? 1);
    const total = (previous ? previous.total : 0) + Math.abs(Number(c.value || 0));
    let follow: HTMLElement | undefined;
    let response: HTMLElement | undefined;
    if(c.reflected && c.targetUid) {
      // When a steal shows first, keep its counter on the same card.
      // Otherwise the collision solver can lift the damage onto the next rank.
      for(const n of this.numbers){
        if(!n.pin||n.element.dataset.target!==c.targetUid||
           !(n.element.classList.contains('ft-heal')||n.element.classList.contains('ft-shield')&&!n.blocked))continue;
        const tag=n.response??document.createElement('em');
        if(!n.response){
          n.response=tag;
          tag.className='ft-response';
          n.element.append(tag);
        }
        const compact=width<470||height<440;
        const kind=wardHit?'guard':'counter';
        tag.dataset[kind]=String(Number(tag.dataset[kind]||0)+Number(c.value));
        const label=c.label||'反震';
        const short=label.includes('破盾')?'破盾'+(c.absorbed||''):label.includes('吸收')?'抵'+(c.absorbed||''):'反击';
        setSubtotal(tag,wardHit?'反击盾抵 '+tag.dataset.guard:(compact?short:label)+' '+tag.dataset.counter);
        tag.dataset.return='1';
        n.responseAge=0;
        n.age=Math.min(n.age,.14);
        this.fitFollow(n,width,height);
        return;
      }
    }
    if(aid && c.anchor && c.targetUid){
      // A counter can resolve mid-sweep, just before the caster grants
      // a formation-wide shield. Keep both amounts on their shared card.
      for(const n of this.numbers) {
        if(n.element.dataset.target!==c.targetUid || !n.element.dataset.reflected)continue;
        follow=document.createElement('small');
        follow.className='ft-follow';
        follow.textContent=n.element.dataset.reflected;
        this.numbers.delete(n);
        n.element.remove();
        break;
      }
    }
    // A boon can precede the caster's own heal in a revival wave, or a
    // counter on the next pearl. Keep it attached to this actor and cast.
    if (!follow && c.targetUid && (c.reflected || (aid && c.anchor && !previous))) {
      const boon = this.leadingBoons.get(c.targetUid);
      if (boon && this.numbers.delete(boon)) {
        this.leadingBoons.delete(c.targetUid);
        follow = document.createElement('small');
        follow.className = 'ft-follow';
        follow.dataset.positive = '1';
        follow.textContent = boon.digits.textContent;
        boon.element.remove();
      }
    }
    // A shockwave from the front rank can strike a rear enemy *before*
    // the weapon gets there. Keep the bonus visible immediately and hand
    // it off to the later, larger callout without adding it to the combo.
    const ahead = c.targetUid && this.leadingBonus.get(c.targetUid);
    if (c.targetUid && ahead && c.cls==='ft-chain' && c.value && this.numbers.has(ahead)
        && !!ahead.element.dataset.true === !!c.trueDamage) {
      const digits=ahead.digits;
      digits.textContent=String(Number(digits.textContent)+Number(c.value));
      if(digits.dataset.face)digits.dataset.face=digits.textContent;
      const title=ahead.element.querySelector('span');
      if(title && title.textContent!==c.label)title.textContent='连携';
      ahead.age=Math.min(ahead.age,.16);
      this.fitFollow(ahead,width,height);
      return;
    }
    if (c.targetUid && ahead && (c.anchor || compactBoard) && !aid && hit && this.numbers.has(ahead)) {
      this.leadingBonus.delete(c.targetUid);
      this.numbers.delete(ahead);
      ahead.element.remove?.();
      follow = document.createElement('small');
      follow.className = 'ft-follow';
      if(ahead.element.dataset.true)follow.dataset.true='1';
      follow.dataset.effect = ahead.element.querySelector('span')?.textContent || '连携';
      follow.dataset.amount = String(Math.abs(Number(ahead.digits.textContent || 0)));
      follow.textContent = follow.dataset.effect + ' -' + follow.dataset.amount;
    }
    // Absorb a leading non-critical status pill (e.g. 感电) on the same target
    // when the main hit arrives on narrow mobile screens so cards stay single-cluster.
    if (compactBoard && c.targetUid && !aid && hit && !wardHit) {
      for (const n of [...this.numbers]) {
        if (!n.minor || n.captionTeam || n.element.dataset.target !== c.targetUid || n.age > 0.5) continue;
        if (!(n.element.className || '').split(/\s+/).includes('ft-status')) continue;
        const txt = (n.digits.textContent || '').trim();
        if (!txt || txt.length > 7 || CRITICAL_MINOR_TAGS.has(txt)) continue;
        this.numbers.delete(n);
        n.element.remove?.();
        if (!follow) {
          follow = document.createElement('small');
          follow.className = 'ft-follow';
          follow.textContent = txt;
        }
      }
    }
    let prevNum: FloatingNumber | undefined;
    if (previous) {
      for (const n of this.numbers) {
        if (n.element === previous.element) {
          prevNum = n;
          if (c.anchor || n.response) { follow = n.follow ?? follow; response=n.response; }
          break;
        }
      }
    }
    const labelText = (c.label || previous) && c.value
      ? (revived ? '复活归阵' : previous ? wardHit ? `${count}击 · ${c.label==='破盾'?'破盾':'盾抵'}` :
        aid ? `${c.cls==='ft-shield'?'护盾':'治疗'} ×${count}` :
        `${count} 连击 · 共 ${total}${c.label ? ' ' + c.label : ''}` : c.label!)
      : '';
    const valueText = wardHit && previous ? String(total) : aid && previous ? `+${total}` : c.value || c.text;
    const gradeRank = GRADE_RANK[grade] ?? 0;
    // Cap simultaneous CPU-rastered lightning arcs to 2 on narrow mobile AoEs,
    // prioritizing highest grade/damage so neighboring columns stay crisp and fast.
    let showArc = charged;
    if (showArc && (compactBoard || height <= 520) && c.anchor) {
      const activeArcs: FloatingNumber[] = [];
      for (const n of this.numbers) {
        if (n !== prevNum && n.charged && n.pin && n.age < n.life * .85) activeArcs.push(n);
      }
      if (activeArcs.length >= 2) {
        activeArcs.sort((a, b) => (a.gradeRank ?? 0) - (b.gradeRank ?? 0) || (a.total ?? 0) - (b.total ?? 0));
        const weakest = activeArcs[0];
        if (gradeRank > (weakest.gradeRank ?? 0) || (gradeRank === (weakest.gradeRank ?? 0) && total > (weakest.total ?? 0))) {
          weakest.charged = false;
          drawArc(weakest.element, -1, true);
        } else {
          showArc = false;
        }
      }
    }
    const life = Math.max(c.readUntil??0, !c.turboSlot && c.closing && (c.stroke==='ultimate' || c.stroke==='exclusive') ? 2.02 : calloutLifetime(major, minor))
      + (grade==='storm' ? .48 : burst ? .28 : !c.turboSlot && wound>=.5 ? .28*wound : 0);

    // Multi-hit combos update their existing DOM cluster in-place instead of
    // destroying and recreating nodes & 2D canvases on every hit.
    const canReuse = !!(prevNum && !revived && !caption && !!prevNum.pin === !!c.anchor && prevNum.blocked === wardHit);
    if (canReuse && prevNum) {
      const reuseEl = prevNum.element;
      reuseEl.className = `float-text ${c.cls} ${major ? 'ft-major' : minor ? 'ft-minor' : ''}`;
      applyImpact(reuseEl,grade,wound);
      if(!c.stroke)delete reuseEl.dataset.stroke;
      if(!c.closing)delete reuseEl.dataset.close;
      if(!c.label?.includes('破盾'))delete reuseEl.dataset.fracture;
      if(!el.dataset.force)delete reuseEl.dataset.force;
      if(el.dataset.mote)reuseEl.dataset.mote='1';
      else delete reuseEl.dataset.mote;
      if(c.stroke)reuseEl.dataset.stroke=c.stroke;
      if(c.closing)reuseEl.dataset.close='1';
      if(c.label?.includes('破盾'))reuseEl.dataset.fracture='1';
      if(damage && (force>.55 || wound>=.5))reuseEl.dataset.force='1';
      let labelEl = reuseEl.querySelector<HTMLElement>('span');
      if (labelText) {
        if (!labelEl) {
          labelEl = document.createElement('span');
          if (typeof reuseEl.insertBefore === 'function') reuseEl.insertBefore(labelEl, reuseEl.firstChild);
          else reuseEl.append(labelEl);
        }
        labelEl.textContent = labelText;
        delete labelEl.dataset.guard;
        labelEl.classList.toggle('ft-ward-line',false);
        if(aid && (previous || c.label==='治疗' || c.label==='护盾')) {
          labelEl.dataset.repeat = previous ? '×'+count : c.cls==='ft-shield' ? '盾' : '疗';
        }
        if (previous && !aid && !wardHit) {
          labelEl.dataset.full = labelText;
          labelEl.dataset.brief = `${count}击共${total}`;
          labelEl.dataset.accent = c.cls === 'ft-crit' ? '暴击' : c.label?.slice(0, 2) || '';
        }
      }
      const digitsEl = prevNum.digits;
      const existingArc = digitsEl.querySelector('.damage-arc');
      if (digitsEl.firstChild?.nodeType === 3) {
        digitsEl.firstChild.textContent = valueText;
      } else {
        digitsEl.textContent = valueText;
        if (existingArc) digitsEl.append(existingArc);
      }
      if (c.value && !minor) digitsEl.dataset.face = valueText;
      if (showArc && !existingArc) {
        const arc = document.createElement('i');
        arc.className = 'damage-arc';
        digitsEl.append(arc);
      }
      if (follow && follow !== prevNum.follow) { prevNum.follow = follow; reuseEl.append(follow); }
      if (response && response !== prevNum.response) { prevNum.response = response; reuseEl.append(response); }
      prevNum.age = Math.min(prevNum.age,-(c.revealAfter??0));
      if(prevNum.age<0)reuseEl.style.opacity='0';
      prevNum.pair=undefined;
      delete reuseEl.dataset.pair;
      prevNum.life = Math.max(prevNum.life, life);
      prevNum.major = prevNum.major || major;
      prevNum.force = force;
      prevNum.wound = wound;
      prevNum.burst = burst;
      if (prevNum.charged && !showArc) drawArc(reuseEl,-1,true);
      prevNum.charged = showArc;
      prevNum.gradeRank = gradeRank;
      prevNum.total = total;
      if(earlierWard)this.addWard(prevNum,earlierWard.total,earlierWard.count,width,height);
      prevNum.lastTransform = prevNum.lastOpacity = prevNum.lastBurnish = prevNum.lastStrike = undefined;
      prevNum.lastAnswer = prevNum.lastFollow = prevNum.lastRespEntry = undefined;
      if (prevNum.pin && !prevNum.turboSlot) {
        prevNum.x = prevNum.pin.left - prevNum.pin.offsetX;
        prevNum.y = prevNum.pin.top - prevNum.pin.offsetY;
      }
      this.numbers.delete(prevNum);
      this.place(prevNum, width, height);
      if (hit) this.hits.set(hit, { count, total, x: prevNum.x, y: prevNum.y, element: reuseEl });
      return;
    }

    if (prevNum) {
      prevNum.element.remove();
      this.numbers.delete(prevNum);
    }
    if (labelText) {
      const label = document.createElement('span');
      label.textContent = labelText;
      if(aid && (revived || previous || c.label==='治疗' || c.label==='护盾')) {
        label.dataset.repeat=revived?'复苏':previous?'×'+count:c.cls==='ft-shield'?'盾':'疗';
      }
      if (previous && !aid && !wardHit) {
        label.dataset.full = labelText;
        label.dataset.brief = `${count}击共${total}`;
        label.dataset.accent = c.cls === 'ft-crit' ? '暴击' : c.label?.slice(0, 2) || '';
      }
      el.append(label);
    }
    const text = document.createElement('b');
    text.textContent = valueText;
    if(c.value && !minor)text.dataset.face=valueText;
    if(showArc){
      const arc=document.createElement('i');
      arc.className='damage-arc';
      text.append(arc);
    }
    el.append(text);
    if (follow) el.append(follow);
    if (response) el.append(response);
    // Show the contact silhouette before the amount. Reserve its lane now
    // so same-tick true damage and shield breaks stay attached to the hit.
    const afterContact = c.revealAfter ?? (!previous && !c.turboSlot && (c.stroke==='ultimate' || c.stroke==='exclusive') ? .106 : 0);
    if(afterContact) el.style.opacity = '0';
    const number: FloatingNumber = { element: el, digits: text, wave:!!c.readUntil, x: previous && !c.anchor ? previous.x : c.x, y: previous && !c.anchor ? previous.y : c.y,
      captionTeam: c.captionTeam, follow, response, force, wound, burst, charged: showArc, gradeRank, total,
      driftX:c.driftX, raiseOverWeapon: c.raiseOverWeapon, turboSlot: c.turboSlot, unitSlot: c.unitSlot,
      pin: c.anchor && { world: c.anchor, left: 0, top: 0, offsetX: 0, offsetY: 0, maxLift: 0 },
      width: 0, height: 0, centerX:c.x, textScale:1, targetUid:c.targetUid,
      age: -afterContact, major, minor, lift: 0, life,
      blocked: c.cls==='ft-shield' && !c.value?.startsWith('+') };
    if(c.strikes && !previous) {
      // Allocate for the full amount once. The second blow changes just
      // the text node, preserving any running lightning canvas.
      el.dataset.pair='first';
      if(!c.strikes[0].crit && c.strikes[1].crit)el.className=el.className.replace('ft-crit','ft-heavy');
      number.pair={digits:text,total:valueText,first:'-'+c.strikes[0].amount,secondCrit:c.strikes[1].crit,landed:false,grade};
    }
    if (prevNum?.ward && aid) this.addWard(number,prevNum.ward.total,prevNum.ward.count,width,height);
    if (earlierWard) this.addWard(number,earlierWard.total,earlierWard.count,width,height);
    this.place(number, width, height);
    if(number.pair) {
      if(text.firstChild?.nodeType===3) text.firstChild.textContent=number.pair.first;
      else text.textContent=number.pair.first;
      text.dataset.face=number.pair.first;
      if(c.openingImpact && !c.turboSlot) {
        const first=c.openingImpact;
        applyImpact(el,impactGrade(first.relative,first.wound),first.wound);
      }
    }
    if (c.targetUid && c.cls === 'ft-chain' && c.value && (c.anchor || compactBoard)) this.leadingBonus.set(c.targetUid,number);
    if (c.targetUid && c.cls === 'ft-buff' && minor && !caption) this.leadingBoons.set(c.targetUid,number);
    if (caption) {
      this.captions.set(caption, number);
      number.captions=[{text:c.text,cls:c.cls}];
    }
    layer.append(el);
    if (hit) this.hits.set(hit, { count, total, x: number.x, y: number.y, element: el });
  }

  private addWard(n: FloatingNumber, amount: number, count: number, width: number, height: number) {
    const small=width<=470 || height<=415;
    if (!n.ward) {
      const el=document.createElement('small');
      el.className='ft-ward';
      n.ward={el,count:0,total:0,pending:n.age<.22};
      if(n.ward.pending) el.style.opacity='0';
      n.element.append(el);
      n.height+=small?3:width<700?19:26;
    }
    const w=n.ward;
    w.count+=count;
    w.total+=amount;
    w.el.textContent=(w.count===1?'护盾':'盾×'+w.count)+' +'+w.total;
    n.width=Math.max(n.width,(small?11:14)*w.el.textContent.length*.83);
    // Let the last instalment settle without restarting the heal animation.
    n.life=Math.max(n.life,n.age+1.06);
  }

  private fitFollow(n: FloatingNumber, width: number, height: number) {
    if (!n.turboSlot && !n.unitSlot) return;
    if (n.pin && !n.turboSlot) {
      // Restore base anchor coordinates before re-evaluating safe placement above the HP plate.
      n.x = n.pin.left - n.pin.offsetX;
      n.y = n.pin.top - n.pin.offsetY;
    }
    this.numbers.delete(n);
    this.place(n, width, height);
  }

  private place(number: FloatingNumber, width: number, height: number): void {
    const { element: el, digits, major, minor } = number;
    const text = number.pair?.total || digits.textContent || '';
    const narrow = width<=height;
    const isChain = (el.className || '').includes('ft-chain') && !minor;
    // Repeated blows update one cluster at the same target, leaving room
    // for separate reaction, shield and status messages.
    let px=height<=520 ? (major?clamp(.073*height,23,34):clamp(.054*height,17,25)):
      narrow?(major?clamp(.08*width,24,40):clamp(.056*width,18,27)):
      (major?clamp(.048*width,39,84):clamp(.028*width,26,46));
    // Give heavy closing hits a larger engraving while reserving both
    // adjacent portrait lanes, even on a six-digit critical.
    const force=number.force??0;
    if(force && !number.turboSlot) {
      const wound=number.wound??0;
      px*=.84+force*(narrow?.236:.305)+wound*(narrow?.165:.245)
        +(el.dataset.grade==='storm'?.31:number.burst?.16:number.charged?.055:0);
      if(!number.pin)px=Math.min(px,(width-18)/Math.max(1,text.length*.72));
      el.style.setProperty('--number',px.toFixed(2)+'px');
    }
    const geomSlot = number.turboSlot ?? number.unitSlot;
    const board = (number.pin || geomSlot) ? this.layout ?? battleLayout(width, height, false) : undefined;
    const shortRank = board?.stack && board.pitch < 72;
    const closeRanks = board && !board.split && !board.stack && board.pitch < 145;
    let lane = width;
    if (number.pin && board) {
      lane = board.lane;
      number.pin.maxLift = number.captionTeam ? 0 : Math.min(31, board.unitH * (number.pair ? .055 : .105));
      const spear = number.raiseOverWeapon === 'trinity';
      const axe = number.raiseOverWeapon === 'cleave';
      const rise = board.split ? (spear ? .46 : axe ? .39 : .21) : (spear || axe ? .18 : .08);
      number.rise = number.raiseOverWeapon && !number.captionTeam ? board.unitH * rise : 0;
      number.compact = lane < 101 || !!closeRanks || (isChain && (width < 900 || height <= 520));
      el.classList.toggle('ft-compact', number.compact);
      el.classList.toggle('ft-caption', !!number.captionTeam);
      const title = el.querySelector('span');
      // A critical hit may also shatter a shield. Keep its absorbed
      // subtotal on the victim's own column, including after rotation.
      if (title && !title.dataset.full) {
        const original=title.dataset.guard ?? title.textContent ?? '';
        const shield=original.match(/^((?:暴击|克制) · )?(破盾(?: · 抵| )|吸收 |盾抵)(\d+)$/);
        const repeated=/^\d+击 · (盾抵|破盾)$/.test(original);
        if (shield || repeated) {
          title.dataset.guard=original;
          const tight=lane<(shield?153:100);
          const abridged=shield ? (shield[1]?shield[1][0]+'·':'')+(shield[2].startsWith('破盾')?'破盾':'盾抵')+shield[3]
            : original.replace(' · ','');
          title.textContent=tight ? abridged : original;
          const units=abridged.replace(/[0-9·]/g,'').length*.39+abridged.length*.61+.4;
          const fit=(lane*.857-3)/units;
          title.style.setProperty('--guard-size',clamp(fit,11,16).toFixed(1)+'px');
          title.style.setProperty('--guard-fit',Math.min(1,fit/11).toFixed(3));
          title.classList.toggle('ft-ward-line',tight);
        }
      }
      if(title && number.pair) {
        // Latin digits, full-width crit seals and padding share the same
        // lane, including the second impact pulse and lateral drift.
        const units=(title.textContent||'').replace(/暴/g,'00').length;
        const fit=(lane*(board.split?.83:.89)-4)/(.625*units+.76);
        const font=clamp(fit,11.5,17);
        title.style.setProperty('--part-size',font.toFixed(1)+'px');
        title.style.setProperty('--part-fit',Math.min(1,fit/font).toFixed(3));
      }
      if (title?.dataset.full && title.dataset.brief) {
        const brief = lane < 146;
        title.textContent = brief ? title.dataset.brief : lane < 185
          ? title.dataset.full.replace(' 连击 · 共 ', '连击·共') : title.dataset.full;
        // Adjacent totals can peak on the same frame. Include the crit or
        // advantage label and leave room for the entrance scale on both.
        let units = brief ? .45 : 1.1;
        for (const glyph of title.textContent)
          units += glyph === ' ' ? .31 : glyph === '·' ? .48 : glyph >= '0' && glyph <= '9' ? .62 : 1.01;
        const fit = lane * (brief ? .83 : .77) / units;
        title.style.setProperty('--combo-limit', Math.max(11.5, fit).toFixed(1) + 'px');
        title.style.setProperty('--combo-fit', Math.min(1, fit / 11.5).toFixed(3));
        title.classList.toggle('ft-brief', brief);
        if (brief && title.dataset.accent) digits.dataset.accent = title.dataset.accent;
        else delete digits.dataset.accent;
      }
      // On portrait cards a vertical nameplate occupies the left edge.
      // Keep the numeral and the second-hit pulse clear of that strip.
      const room = lane - (digits.dataset.accent ? 12 : 0) - (board.stack && lane<135 && force ? 10 : 0);
      let activePinned = 0;
      if ((width < 570 || height <= 520) && !number.captionTeam) {
        for (const other of this.numbers) {
          if (other.pin && !other.captionTeam && other.age < other.life * .85) activePinned++;
        }
      }
      // The first two receipts in a wave also need to fit the same lane
      // budget as the later arrivals. Use the known layout of this cast.
      const crowdedAoe = activePinned >= 2 || !!(number.pin && !number.captionTeam &&
        (width < 570 || height <= 520) && number.wave);
      el.classList.toggle('ft-aoe', crowdedAoe);
      const roomy=number.charged && !number.follow && !number.response && board.unitH>73 && !crowdedAoe;
      const cap=(roomy ? el.dataset.grade==='storm'?.47:number.burst?.39:.349 : number.burst ? .36 : el.classList.contains('ft-crit') ? .335 : force ? .295 : .336) * (crowdedAoe ? .89 : 1);
      const span=(roomy ? el.dataset.grade==='storm'?1.655:number.burst?1.49:1.35 : number.burst ? 1.39 : force && !el.classList.contains('ft-crit') ? 1.24 : 1.365) * (crowdedAoe ? .93 : 1);
      px = Math.min(px, Math.max(16, Math.min(lane * cap, room * span / text.length)));
      if (lane < 80 && digits.dataset.accent)
        px = Math.min(px, Math.max(13, (lane * .88 - 14) / (text.length * .62)));
      if(number.pair && board.unitH<76)px=Math.min(px,Math.max(17,board.unitH*.281));
      if (closeRanks && !minor)
        px = Math.min(px,board.unitH*(number.follow || number.response ? .325 : .412));
      // The plus sign of a full-row grant is wider than a minus, and
      // rear-rank cards stand closer together than the nominal lane width.
      if (lane < 80 && text.startsWith('+')) px = Math.min(px, Math.max(14, lane * .86 / (text.length * .64)));
      el.style.setProperty('--number', px.toFixed(2) + 'px');
    } else if (isChain && board && (width < 900 || height <= 520)) {
      lane = board.lane;
      number.compact = true;
      el.classList.toggle('ft-compact', true);
      px = Math.min(px, Math.max(16, lane * .26));
      el.style.setProperty('--number', px.toFixed(2) + 'px');
    }
    const slot = number.turboSlot;
    const cover = board;
    const pinned = number.pin && !slot && !number.captionTeam && cover;
    const slim = pinned && lane < 118;
    const title = el.querySelector('span');
    // A wave can put the same school name on five separate cards. Keep
    // its full text in the markup and show the true-damage seal inline
    // beside each amount. The scroll names the school once for the group.
    const seal = !!(slim && isChain && el.dataset.true && title && !number.pair &&
      !title.dataset.full && text.length <= 6 && !number.follow && !number.response);
    el.classList.toggle('ft-inline-true', seal);
    el.classList.toggle('ft-tight', !!(slim && lane < 80));
    if (seal && lane >= 80) {
      px = Math.min(px, Math.max(16, (lane * .95 - 16) / (text.length * .59)));
      el.style.setProperty('--number', px.toFixed(2) + 'px');
    }
    const row = number.follow;
    if (row) {
      const { amount, effect, extra } = row.dataset;
      // An attached bonus can itself exceed a whole column. Shorten the
      // duplicate name only, never a number or a separate rotating status.
      if (pinned && lane<153 && amount && !extra && row.textContent === effect + ' -' + amount &&
          (row.textContent.length + (row.dataset.true ? 1 : 0)) * 9 + 10 > lane * .94) {
        row.dataset.brief = (row.dataset.true ? '-' : '追 -') + amount;
      } else delete row.dataset.brief;
    }
    const heal = number.response?.dataset.heal;
    const inPair = !!(pinned && cover.unitH < 73 && row && !row.dataset.extra && !row.dataset.effect &&
      row.textContent && row.textContent.length <= 2 && heal && heal.length <= 6 &&
      !number.response?.dataset.extra && number.response?.textContent === '疗 +' + heal);
    el.classList.toggle('ft-side-by-side', inPair);
    // A three-line return on the shortest formation would cover the status
    // seals or the HP readout. Keep the gain and its repeat count side by side.
    const tight = cover?.stack && cover.unitH < 72 && number.pin && !slot && !number.captionTeam;
    const inlineGain = !!(tight && title?.dataset.repeat != null);
    el.classList.toggle('ft-inline-gain',inlineGain);
    if (inlineGain) {
      px=Math.min(px,17);
      el.style.setProperty('--number',px+'px');
    }
    // Three lines and an extra critical header do not fit between ranks.
    // Use the same side seal as a repeated critical on the shortest cards.
    const stamp=!!(pinned && cover.unitH<73 && row && number.response && !number.pair &&
      title?.textContent==='暴击' && !title.dataset.full);
    if (stamp) {
      digits.dataset.accent='暴击';
      px=Math.min(px,Math.max(15,(lane*.94-15)/(text.length*.6)));
      el.style.setProperty('--number',px.toFixed(2)+'px');
    } else if (!title?.dataset.full) delete digits.dataset.accent;
    el.classList.toggle('ft-side-crit',stamp);
    const labelPx = clamp(.0116*width,13,20);
    const caption = stamp || seal && lane >= 80 ? '' : title?.textContent || '';
    const followLen = row?.dataset.brief?.length ?? row?.textContent?.length ?? 0;
    const responseLen = number.response?.textContent?.length ?? 0;
    // A high, single-target blow can otherwise straddle the preceding
    // rank's HP strip. Reserve the whole path, including the rebound.
    number.band=undefined;
    if (shortRank && pinned && !minor) {
      px=Math.min(px,18);
      el.style.setProperty('--number',px+'px');
    }
    if((number.blocked || (!minor && el.dataset.stroke) || (number.wound??0)>=.5 ||
        number.burst || force && (cover?.stack || number.response || number.follow)) &&
        !number.pin && !slot && cover && geomSlot){
      const foot=geomSlot.y+cover.unitH*.5;
      // In short landscape, a follow-up below a critical hit needs a
      // little more of the gap above its card to clear the HP strip.
      const gap = cover.split && height <= 360 && number.follow && major ? 3 : 9;
      const top=Math.max(this.headerBottom+4,foot-cover.pitch+gap);
      const bottom=foot-(shortRank?17:cover.short?24:cover.stack?25:Math.max(34,cover.unitH*.23));
      const room=bottom-top;
      if(room>=42 || shortRank && room>=24) {
        number.band={top,bottom};
        const extra=(number.follow ? 18 : 0)+(number.response ? 19 : 0);
        px=Math.min(px,Math.max(shortRank?15:17,room/1.15-(caption?labelPx*1.2:0)-extra-4));
        el.style.setProperty('--number',px.toFixed(2)+'px');
      }
      // The next card's vertical name starts well before its centre.
      // A single blocked strike has no pin and cannot borrow that space.
      if(cover.split && cover.lane<115 && number.blocked) {
        px=Math.min(px,Math.max(16,cover.lane*1.03/(text.length*.65)));
        el.style.setProperty('--number',px.toFixed(2)+'px');
      }
    }
    const detail = followLen ? followLen * (number.compact ? 11 : labelPx * .92) + 14 : 0;
    const respW = responseLen ? responseLen * (number.compact ? 11 : labelPx * .88) + 14 : 0;
    const maxW = number.pin && !number.captionTeam ? lane : width - 14;
    const minorWrap = minor && !number.captionTeam && text.length > 10 ? Math.min(width * 0.78, labelPx * 13) : maxW;
    const inlineWidth = inlineGain ? text.length*px*.65+24 : 0;
    const w = Math.min(maxW, Math.max(44, inlineWidth, detail, respW, caption.length*labelPx*.93+6,
      Math.min(minorWrap, text.length*(minor?labelPx:px*.61)+9)));
    const minorLines = minor && !number.captionTeam ? Math.max(1, Math.ceil((text.length * labelPx) / Math.max(1, w))) : 1;
    const followH = number.follow ? (slot ? 22 : number.compact ? 16 : width < 700 ? 18 : 22)
      : el.querySelector('small') ? (width <= 470 || height <= 415 ? 3 : width < 700 ? 19 : 26) : 0;
    const responseH = number.response && !inPair ? (inlineGain?14:number.compact ? 17 : width < 700 ? 19 : 22) : 0;
    const h = minor ? labelPx * 1.35 * minorLines : inPair ?
      Math.max(px, 21) + (caption ? 13 : 0) + 14 :
      px + (caption && !inlineGain ? labelPx * 1.2 : 0) + 3 + followH + responseH;
    const line = geomSlot?.midline;
    const scrollReserve = !slot && height <= 520 ? 66 : 0;
    const floor = Math.max(this.headerBottom+h/2+5, line && geomSlot && geomSlot.y >= line ? line + h/2 + 8 : 0);
    const bottom = Math.max(floor, Math.min(height - scrollReserve - h/2 - 5,
      line && geomSlot ? (geomSlot.y < line ? line : height*.804) - h/2 - 6 : height - h/2 - 5));
    // A back-line boon placed on a shoulder can float across a different
    // hero's HP bar. Keep short tags inside the owner's column instead.
    const ownTag = minor && el.classList.contains('ft-buff') && !slot && !number.pin && geomSlot && cover?.stack && w < cover.lane*.95;
    // Reserve the coronas outside the printed digits on a flank strike.
    const margin=number.charged && !number.pin ? Math.min((width-w)/2, px*(number.burst?.94:.66)+6) : 6;
    const inset=number.pin && force && cover?.stack && lane<135 && !slot && !number.captionTeam
      ? Math.min(7,lane*.06) : 0;
    const x0 = clamp(ownTag ? geomSlot.x : number.x+inset,w/2+margin,width-w/2-margin);
    // Compact hits grow to 106.5% while their follow-up rises 4px into
    // place. Keep the stack above the HP strip even during that entrance.
    // Use board coordinates for both anchors so a zoom cannot lift a stack
    // by an entire row. The compact plate occupies the last 14px of a card.
    const followLift = number.follow && !inPair && number.compact && number.pin && !slot &&
      !number.captionTeam && cover && geomSlot
      ? clamp(h*.533 + 7.5 - (geomSlot.y + cover.unitH*.5 - 14 - number.pin.world.y), 0, followH)
      : 0;
    const y0 = clamp(ownTag ? Math.max(geomSlot.y-cover.unitH*.21,number.y) : number.y-followLift,floor,bottom);
    // A card can simultaneously take a blow, receive a reactive heal and
    // gain a shield. Keep each on its own line and out of the weapon total.
    const target = el.dataset.target;
    const blockPair = (n:FloatingNumber)=>target && (number.blocked || n.blocked || number.pin && n.pin) &&
      n.element.dataset.target===target && n.age<n.life*.88;
    let split = false;
    if (!slot && target) for(const n of this.numbers) {
      if (blockPair(n)) {split=true; break;}
    }
    const narrowPlate = !!(cover && (cover.lane * .953 - 4) <= 114);
    // A camera projection can move a front-rank hit near the original HP
    // strip. Never move that hit an entire row up to dodge its *old* strip.
    const pinCanShift = !!(number.pin && !number.captionTeam &&
      (split || geomSlot && number.pin.world.y >= geomSlot.y));
    let x=x0,y=y0,best=Infinity;
    // Score short horizontal as well as vertical moves against where the
    // other labels are now. Crossing a rank to avoid a tiny tag is costly.
    const dx=Math.min(w+5,width*.18), dy=h+5;
    const sign=x0>width/2?-1:1;
    const choices=[[0,0],[0,-1],[0,1],[1,0],[-1,0],[.65,.72],[-.65,.72],[.65,-.72],[-.65,-.72],[0,1.75],[0,-1.75]];
    if (split) choices.push([0,-1.36],[0,1.36],[-1.73,0],[1.73,0],[0,.29],[0,.44],[0,.61]);
    if (pinCanShift && !split) choices.push([0,-.32],[0,-.58],[0,-.85],[0,-1.28],[0,-1.65]);
    if (geomSlot && !slot && !number.pin) {
      choices.push([0,-.45],[0,-.85],[0,-1.35],[.55,-.9],[-.55,-.9],[1.2,-.5],[-1.2,-.5],[0,-2.15]);
    }
    if (slot) {
      choices.push([1.5,-.05],[-1.5,-.05],[1.6,-1.09],[-1.6,-1.09],[0,-2.35],[2.1,0],[-2.1,0]);
      for (const offset of [1.14,1.97]) {
        for (const shift of [-1.28,1.28,-2.17,2.17]) choices.push([offset, shift],[-offset, shift]);
      }
    }
    for(const [ox,oy] of choices) {
      if (number.pin && !pinCanShift && (ox || oy)) break;
      if (number.pin && ox) continue;
      if (ownTag && ox) continue;
      const vx=clamp(x0+ox*dx*sign,w/2+margin,width-w/2-margin);
      const vy=clamp(y0+oy*dy,floor,bottom);
      let score=Math.hypot(vx-x0,(vy-y0)*(height<520?1.6:1.1));
      if (ownTag && vy < geomSlot.y-cover.unitH*.34) score+=390;
      // The bottom of a pinned card already carries its HP strip.
      if (number.pin && (split || geomSlot) && oy>0) score+=240;
      if (minor && target && !slot && oy>0) score+=194;
      if (geomSlot && !slot && !number.pin && oy>0) score+=135;
      if (geomSlot && cover && !number.captionTeam) {
        // VIS-001: Reserve the HP plate, right status badges, and left vertical
        // name strip geometrically across ALL battle speeds (1x, 2x, 3x).
        // Bottom HP plate across the target's row band (prevents sliding onto neighbor HP bars too)
        const rowBand = Math.abs(vx - geomSlot.x) < (slot ? (cover.unitW + w) * .6 : Math.max((cover.unitW + w) * .62, cover.lane * 1.4));
        const plateCenterY = geomSlot.y + cover.unitH * .421;
        if (rowBand && Math.abs(vy - plateCenterY) < h * .56 + 19) score += 360;
        // Right status badge strip
        const rightSide = geomSlot.x + cover.unitW * .49;
        const besideRight = !number.pin && vx + w * .56 > rightSide - 12 && vx - w * .56 < rightSide + (width < 700 ? 37 : 52);
        if (besideRight && Math.abs(vy - geomSlot.y) < cover.unitH * .492 + h * .64) score += 211;
        // Left vertical name tag on narrow plates (<= 111px container)
        if (narrowPlate && !number.pin) {
          const leftSide = geomSlot.x - cover.unitW * .5 - 10;
          const besideLeft = vx - w * .55 < leftSide + 14 && vx + w * .55 > leftSide - 24;
          if (besideLeft && Math.abs(vy - geomSlot.y) < cover.unitH * .5 + h * .56) score += 224;
        }
      }
      for (const n of this.numbers) {
        if(n.age>n.life*.88) continue;
        const together=slot || split && blockPair(n);
        const ix=(n.width+w)*(together ? .598 : .54)-Math.abs(n.x-vx);
        const iy=(n.height+h)*(slot ? .687 : together ? .63 : .56)-Math.abs(n.y-n.lift-vy);
        if(ix>0&&iy>0) {
          const ov = Math.min(ix, iy);
          score += together ? 245 + 7 * ov : (n.minor && major ? 120 + 6 * ov : 185 + 8 * ov);
        }
      }
      if(score<best){best=score;x=vx;y=vy;}
      if(best===0)break;
    }
    // Leave the centre seal readable when an array collapses. The
    // unanchored penalty is a formation-wide message, not a unit tag.
    if (minor && !number.pin && !target && narrow && width <= 800 && text.length >= 10 &&
        el.classList.contains('ft-status')) {
      y = Math.max(floor, y - Math.min(21, height * .023));
    } else if(number.captionTeam && number.pin && cover?.split) {
      // In landscape the space between ranks belongs to the lower status
      // seals. The open sky above each side stays clear during camera motion.
      x=number.pin.world.x;
      // On short fields the first row's healing label rises into this band.
      const low = height <= 360;
      y=Math.max(cover.top+h*.5+(low?1:4),(cover.top+cover.arenaTop)*.5-(low?8:0));
    } else if(number.captionTeam==='enemy' && number.pin && cover && !number.raiseOverWeapon) {
      const row=cover.coordinates('enemy',4);
      const middle=(row.y+cover.coordinates('player',1).y)/2;
      // Leave the narrow strip between enemy rows for their own status seals.
      y=middle+Math.min(6,cover.unitH*.045);
    } else if(number.captionTeam==='player' && number.pin && cover && !number.raiseOverWeapon) {
      // The inter-rank gap belongs to the HP row and the rear status seals.
      // The compact hand leaves a free strip below both ranks during a cast.
      const edge=cover.coordinates('player',4).y+cover.unitH*.5;
      y=cover.stack ? Math.min(height*.78,edge+18) : Math.min(height*.83,edge+21);
    } else if (minor && !number.pin && !slot && geomSlot?.midline && cover?.stack && cover.unitH<72 &&
        geomSlot.y > geomSlot.midline + cover.pitch && w<=cover.lane && el.classList.contains('ft-status')) {
      x=geomSlot.x;
      y=geomSlot.y+cover.unitH*.5+16;
      number.compact=true;
    } else if(number.response && !inlineGain && pinned && number.pin && geomSlot && cover.unitH < 73 && !split) {
      // The health strip is taller than the tiny portrait's lower border.
      // Reserve it in board space, even if the camera is still in flight.
      number.pin.maxLift = 0;
      y = Math.min(y,number.y + (geomSlot.y + cover.unitH * .5 - 24 - h * .5 - number.pin.world.y));
    } else if(inlineGain && number.pin && geomSlot && cover && !split) {
      // Use the slot centre rather than the recoiling card's moving edge.
      number.pin.maxLift=1;
      y=geomSlot.y-10;
    } else if(number.response?.dataset.return&&number.pin&&geomSlot&&cover&&width<370)
      y=Math.min(y,geomSlot.y+cover.unitH*.5-25-h*.54);
    if ((shortRank || closeRanks) && pinned && number.pin && geomSlot && !split) {
      const foot=geomSlot.y+cover.unitH*.5;
      const low=foot-cover.pitch+9+h*.5, high=foot-(shortRank?16:29)-h*.5;
      const safe=low<=high?clamp(number.pin.world.y,low,high):(low+high)*.5;
      number.pin.maxLift=Math.min(number.pin.maxLift,Math.max(0,safe-low));
      number.rise=0;
      y=number.y+safe-number.pin.world.y;
    }
    if(number.band) {
      y=clamp(y,number.band.top+h*.5,number.band.bottom-h*.5);
      if(geomSlot && cover?.stack && !split) x=clamp(geomSlot.x,w/2+margin,width-w/2-margin);
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    if (number.pin) Object.assign(number.pin, { left: x, top: y, offsetX: x - number.x, offsetY: y - number.y });
    number.x = x;
    number.y = y;
    number.centerX = x;
    number.width = w;
    number.height = h;
    this.numbers.add(number);
  }
}
