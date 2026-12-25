import { landscapes, vistaStyle } from './landscapes';
import { assetUrl } from '../assets';
import { DEITIES, ELEMENT_INFO } from '../data/deities';
import { deityAspect } from '../data/apotheosis';
import { weaponMount } from '../render/ceremonialWeapons';
import { ERLANG_MOUNTS } from '../render/battleErlang';
import { MANDATE_GRIP } from '../render/battleMandate';
import { TRINITY_MOUNTS } from '../render/battleNezha';
import { battlePropId, PATH_CREST } from '../render/battleBrush';
import { calloutLifetime, calloutSpeed, type BattleChoreographer, type CinematicBanner, type FloatingCallout, type UnitVisualState } from '../render/choreographer';
import { techniqueFor, formationCaption, motionScale, smooth, type ArenaProjection, type Point } from '../render/battleMotion';
import type { FxSystem } from '../render/fxSystem';
import { battleLayout, type BattleLayout } from './battleLayout';
import type { GlEngine } from '../render/glEngine';
import type { ElementType, SettingsData } from '../types';
import { astrolabe, cloud, escapeHtml, sprite } from './ornament';
import './battlePresentation.css';

const pigments: Record<ElementType, string> = {
  metal: '#9e3821', thunder: '#492186', fire: '#b12619',
  water: '#175895', earth: '#8b4c19', wood: '#126152',
};

// Follow the painted edge in source pixels. A separate prop would create
// a second weapon, sometimes crossing the hands or the title in portrait.
type Glint = [x:number, y:number, endX:number, endY:number, color:string];
const paintedArmaments: Record<string, Glint[]> = {
  wen_zhong: [[19,171,21,47,'#ffd364'],[175,166,171,40,'#9bdfff']],
  wen_zhong_awakened: [[93,202,22,157,'#66dfff'],[102,204,170,154,'#86adff']],
  baize_awakened: [[90,167,29,152,'#ffd578'],[101,168,169,148,'#ffd578']],
  fuxi: [[14,184,179,203,'#ffda89']],
  xingtian: [[23,74,37,11,'#ffad49']],
  xingtian_awakened: [[32,65,77,16,'#69ffff']],
  pangu: [[15,79,61,12,'#4affe4']],
  shen_gongbao_awakened: [[124,160,165,130,'#74cfff']],
  tieshan: [[115,209,187,119,'#b3f478']],
  tieshan_awakened: [[131,216,189,150,'#7bf5b9']],
  yunxiao: [[134,112,182,97,'#ffdb75']],
  yunxiao_awakened: [[79,173,167,156,'#ffdb75']],
  boss_lijing: [[38,121,36,42,'#ffbc34']],
  boss_luohou: [[57,149,58,109,'#f282ff']],
  enemy_sky_guard: [[116,182,160,115,'#ffe676']],
};

function nameplate(b: CinematicBanner, gl: GlEngine): string {
  const d = b.deityId && DEITIES[b.deityId];
  if(d && b.tag==='phase' && landscapes[d.id]){
    const frame=gl.cardFrames[d.artId];
    return `<div class="phase-scroll" style="--phase:${ELEMENT_INFO[d.element].color}">
      <div class="phase-print" style="${vistaStyle(d.id)}"></div>
      <div class="phase-portrait" style="${sprite(frame,'cards')}${sprite(frame,'cards_figure').replaceAll('background-','mask-')}"></div>
      <div><small>${d.name} · 第二相</small><strong>${escapeHtml(b.title)}</strong></div>
    </div>`;
  }
  if (!d || (b.tag !== 'ultimate' && b.tag !== 'exclusive')) {
    return `<div class="battle-edict" style="--accent:${b.accentHex}">
      <small>${escapeHtml(b.kicker)}</small><strong>${escapeHtml(b.title)}</strong>
    </div>`;
  }
  const enemy = b.team === 'enemy';
  const ascended = !enemy && !!b.awakened;
  const aspect = deityAspect(d.id, ascended);
  const key = (id: string) => battlePropId(d.id, ascended, id, gl.propFrames);
  const prop = (id: string) => gl.propFrames[key(id)];
  const relicId = b.propId || d.signatureProp || '';
  const glints = relicId === 'prop_godslayer' ? undefined : paintedArmaments[aspect.artId];
  const inHand = glints || aspect.artId === 'hou_yi' || d.id === 'enemy_fire_demon' || d.id === 'enemy_chaos_fiend';
  const weapon = !inHand && prop(relicId);
  function illustration(id: string, tag: 'div' | 'i', cls = '', extra = '') {
    const mounted = weaponMount(key(id)), frame = prop(id);
    const style = mounted ? `aspect-ratio:${frame.w}/${frame.h}` : sprite(frame);
    return `<${tag} class="${cls}" style="${extra}${style}">${mounted ? `<b class="cut-metal" style="${mounted.style}"></b>` : ''}</${tag}>`;
  }
  const trinity = d.id === 'nezha' && b.tag === 'exclusive';
  const erlang = d.id === 'yang_jian';
  const origin = ascended && ['pangu','tongtian','yuanshi'].includes(d.id) ? d.id : '';
  const owner = trinity ? 'nezha' : erlang ? 'yangjian' : d.id === 'sun_wukong' ? 'wukong' : origin;
  const avatar = owner && prop('prop_' + owner + '_avatar');
  const handId = erlang ? 'prop_tri_glaive' : relicId;
  const arm = prop(handId);
  const grip = avatar && arm && prop('prop_' + owner + '_grip');
  const pupil = avatar && erlang && prop('prop_third_eye');
  const hound = avatar && erlang && b.tag === 'exclusive' && prop('prop_xiaotian_hound');
  const ring = avatar && trinity && prop('prop_universe_ring');
  const mount = ([x, y]: readonly [number, number]) => avatar
    ? `left:${x / avatar.w * 100}%;top:${y / avatar.h * 100}%;` : '';
  const handMount = trinity ? mount(TRINITY_MOUNTS.spear) : erlang ? mount(ERLANG_MOUNTS.grip)
    : owner === 'yuanshi' ? mount(MANDATE_GRIP) : '';
  const blades = avatar && d.id === 'tongtian' ? ['zhuxian','luxian','xianxian','juexian'].map((name,i) => {
    const id = 'prop_sword_' + name;
    return prop(id) ? illustration(id, 'i', 'cut-blade', `--station:${i};--edge:${i<2?-1:1};`) : '';
  }).join('') : '';
  const card = gl.cardFrames[aspect.artId] ?? gl.cardFrames[d.artId];
  // Keep mask URLs stable as --progress changes. Re-resolving a CSS variable
  // each frame can temporarily hide the figure in Chromium with caching off.
  const ink = `url('${assetUrl('./assets/ui/inks.png')}')`;
  const hero = avatar ? sprite(avatar) + `mask-image:${ink};`
    : sprite(card, 'cards') + sprite(card, 'cards_figure').replaceAll('background-', 'mask-');
  const crest = d.id === 'sun_wukong' || d.id === 'nezha' ? 'lotus' : PATH_CREST[d.path];
  const vision=landscapes[d.id];
  const title = b.title.replace(/[【】]/g, '').trim();
  const chars = [...title].map((c, i) => `<span style="--i:${i}" data-glyph="${escapeHtml(c)}">${escapeHtml(c)}</span>`).join('');
  const sweep = weapon && weapon.w > weapon.h * 1.45;
  const upright = weapon && weapon.h > weapon.w * 1.25;
  return `<div class="cut-in ${vision ? 'has-vision' : ''} ${enemy ? 'from-east' : ''} ${avatar ? 'is-avatar' : ''} ${trinity ? 'is-trinity' : ''} ${ascended ? 'is-awakened' : ''}"
    data-caster="${d.id}" data-strike="${b.tag}" data-element="${d.element}" data-finish="${aspect.finish}" data-crest="${crest}"
    style="--ink:${pigments[d.element]};--accent:${b.accentHex};--prism:${aspect.color};--count:${Math.max(5, title.length)}">
    <div class="cut-shadow"></div>
    ${vision ? `<div class="cut-landscape"><div style="${vistaStyle(d.id)}"></div></div>` : ''}
    <div class="cut-angle">
      <div class="cut-paper"><b></b><i></i></div>
      <div class="cut-stroke"></div>
      <div class="cut-wheel">${astrolabe}</div>
      <div class="cut-hero" style="${avatar ? '' : `mask-image:${ink},${ink};`}">
        ${blades}
        <div style="${hero}">${glints?.map(([x,y,u,v,color]) =>
          `<i class="cut-glint" style="left:${100*x/192}%;top:${100*y/224}%;--dx:${100*(u-x)/192}%;--dy:${100*(v-y)/224}%;color:${color}"></i>`
        ).join('') ?? ''}</div>
        ${ring ? `<i class="cut-ring" style="${mount(TRINITY_MOUNTS.ring)}${sprite(ring)}"></i>` : ''}
        ${grip ? `${illustration(handId, 'i', 'cut-staff', handMount)}<i class="cut-grip" style="${sprite(grip)}"></i>` : ''}
        ${pupil ? `<i class="cut-pupil" style="${mount(ERLANG_MOUNTS.eye)}${sprite(pupil)}"></i>` : ''}
        ${hound ? `<i class="cut-hound" style="${sprite(hound)}"></i>` : ''}
      </div>
      <div class="cut-name">
        <div class="cut-credit">${cloud}<span>${escapeHtml(aspect.title)}　<b>${escapeHtml(d.name)}</b></span></div>
        <div class="cut-title">${chars}<i>${b.tag === 'ultimate' ? '绝技' : '专属'}</i></div>
        <div class="cut-rule">${cloud}${ascended && b.awakening ? `<b>${escapeHtml(b.awakening)}</b>` : ''}</div>
      </div>
      ${weapon && !grip && !blades ? `<div class="cut-relic ${sweep ? 'long-arm' : upright ? 'upright' : ''}">${illustration(relicId, 'div')}</div>` : ''}
      <div class="cut-flare"></div>
      <div class="cut-motes">${Array.from({ length: 19 }, (_, i) => `<b style="left:${(17 * i) % 100}%;top:${i % 2 ? 12 + (17 * i) % 22 : 69 + (13 * i) % 23}%;--i:${i%5}"></b>`).join('')}</div>
    </div>
  </div>`;
}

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
  follow?: HTMLElement;
  turboSlot?: FloatingCallout['turboSlot'];
  captionTeam?: FloatingCallout['captionTeam'];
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
  major: boolean;
  minor: boolean;
  blocked?: boolean;
  lift: number;
}

type Lens = Pick<BattleChoreographer, 'camZoom' | 'camOffX' | 'camOffY'>;
const project = (p: Point, lens: Lens, width: number, height: number) => ({
  x: (p.x - width / 2) * lens.camZoom + width / 2 + lens.camOffX,
  y: (p.y - height / 2) * lens.camZoom + height / 2 + lens.camOffY,
});

// Cut-in animation progress comes entirely from the combat clock. Switching
// speed, pausing, and returning from a hidden tab preserve the current pose.
export class BattlePresentation {
  // CSS rasterizes its own image resources independently of WebGL textures.
  // Decode the shared plates on the way into planning. Keep only the props
  // that can be raised by the two line-ups, including the boss forms.
  private brushes = new Map<string, HTMLImageElement>();

  prepare(cast: readonly string[], settings: SettingsData) {
    const paths = new Set(['ui/enamel', 'ui/inks', 'ui/jewels', 'ui/writ', 'ui/aureoles', 'cards_atlas']);
    if (settings.battleSpeed !== 3 && !settings.skipUltCutscene) {
      for(const id of cast)if(landscapes[id])paths.add('ui/'+landscapes[id][0]);
      for (const name of ['ui/cinnabar','ui/washes','cards_figure_atlas','props_atlas']) paths.add(name);
      for (const deityId of cast) {
        const d = DEITIES[deityId];
        if (!d) continue;
        for (const skillKind of ['ultimate','exclusive'] as const) {
          const skill = skillKind === 'ultimate' ? d.ultimate : d.exclusive.skill;
          const technique = techniqueFor({ type:'cast', casterUid:'', targetUids:[], deityId,
            skillKind, skillName:skill.name, vfx:skill.vfx });
          const item = weaponMount(deityId === 'yang_jian' ? 'prop_tri_glaive' : technique.prop);
          if (item) paths.add('ui/' + item.key);
        }
      }
    }
    for (const path of this.brushes.keys()) if (!paths.has(path)) this.brushes.delete(path);
    for (const path of paths) {
      if (this.brushes.has(path)) continue;
      const img = new Image();
      img.decoding = 'async';
      img.src = assetUrl(`./assets/${path}${path.includes(".")?"":".png"}`);
      this.brushes.set(path, img);
      void img.decode().catch(() => {
        if (this.brushes.get(path) === img) this.brushes.delete(path);
      });
    }
  }

  /** Space reserved by the fixed controls. Set with the board on resize. */
  headerBottom=58;
  private banner: CinematicBanner | null = null;
  private host?: HTMLElement;
  private hits = new Map<string, { count: number; total: number; x: number; y: number; element: HTMLElement }>();
  private leadingBonus = new Map<string, FloatingNumber>();
  private lastHealing?: HTMLElement;
  private captions = new Map<string, FloatingNumber>();
  private readonly numbers = new Set<FloatingNumber>();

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
      if (n.turboSlot && v) n.turboSlot = {
        x:v.baseX, y:v.baseY, midline:board.split ? undefined :
          .5*(board.coordinates('enemy',4).y+board.coordinates('player',1).y),
      };
      if (n.pin && n.captionTeam) {
        n.pin.world = formationCaption(board, n.captionTeam, !!n.raiseOverWeapon);
        Object.assign(n, project(n.pin.world, choreo, board.width, board.height));
      } else if (n.pin && v) {
        n.pin.world = { x: v.baseX, y: v.baseY - board.unitH * .19 };
        Object.assign(n, project(n.pin.world, choreo, board.width, board.height));
      } else reanchor(n);
      n.lift = 0;
      this.place(n, board.width, board.height);
      for (const h of this.hits.values()) {
        if (h.element === n.element) { h.x = n.x; h.y = n.y; }
      }
    }
    this.sync(choreo.activeBanner, gl, settings, 0, choreo);
  }

  clear(): void {
    this.leadingBonus.clear();
    this.captions.clear();
    this.lastHealing = undefined;
    this.hits.clear();
    this.host?.replaceChildren();
    this.host?.classList.remove('unfolding-relic');
    this.host = undefined;
    this.banner = null;
    this.numbers.forEach(n => n.element.remove());
    this.numbers.clear();
  }

  beginAction(): void {
    this.leadingBonus.clear();
    this.captions.clear();
    this.lastHealing = undefined;
    this.hits.clear();
  }

  sync(b: CinematicBanner | null, gl: GlEngine, settings: SettingsData, dt: number, lens?: Lens): void {
    if (this.banner !== b || (b && !this.host?.isConnected)) {
      this.banner = b;
      this.host = document.getElementById('cinematic-banner-host') ?? undefined;
      this.host?.classList.remove('unfolding-relic');
      if (this.host) this.host.innerHTML = b ? nameplate(b, gl) : '';
    }
    const cinematic = b && (b.tag === 'ultimate' || b.tag === 'exclusive');
    if (b && this.host) {
      const age = clamp(1 - b.timer / b.maxTimer, 0, 1);
      if (b.tag === 'treasure') this.host.classList.toggle('unfolding-relic', !settings.reducedMotion && age < .456);
      const fade = Math.min(1, age * 15, (1 - age) * 9);
      const t = settings.reducedMotion ? 0.5 : age;
      const style = this.host.style;
      style.opacity = fade.toFixed(3);
      style.setProperty('--progress', t.toFixed(4));
      style.setProperty('--intro', Math.pow(1 - Math.min(t * 4.25, 1), 3).toFixed(4));
      style.setProperty('--outro', Math.pow(Math.max(0, (t - 0.82) / 0.18), 2).toFixed(4));
      style.setProperty('--swing', Math.pow(1 - clamp((t - 0.095) * 3, 0, 1), 3).toFixed(4));
      style.setProperty('--flare', settings.reducedMotion ? '0' : Math.max(0, 1 - Math.abs(t - 0.32) * 6).toFixed(2));
    }
    for (const n of this.numbers) {
      n.age += dt * calloutSpeed(settings.battleSpeed);
      const t = n.age / n.life;
      if (t >= 1) {
        n.element.remove();
        this.numbers.delete(n);
        continue;
      }
      let dx = 0, dy = 0;
      if (n.pin && lens) {
        const p = project(n.pin.world, lens, gl.width, gl.height);
        n.x = clamp(p.x + n.pin.offsetX, n.width / 2 + 5, gl.width - n.width / 2 - 5);
        n.y = clamp(p.y + n.pin.offsetY, this.headerBottom + n.height / 2 + 5, gl.height - n.height / 2 - 5);
        dx = n.x - n.pin.left;
        dy = n.y - n.pin.top;
      }
      const distance=n.pin ? n.pin.maxLift * (n.follow ? .28 : 1) : n.turboSlot ? gl.height <= 520 ? 8 : 14 :
        gl.height<=520?(n.major?17:11):(n.major?46:26);
      const rise = n.rise ? n.rise * (.76 + .24 * smooth(n.age / .15)) : 0;
      const lift = n.lift = settings.reducedMotion ? 0 : Math.min(
        Math.max(0,n.y-this.headerBottom-n.height/2-5), rise + distance*(1-(1-t)**2));
      const enter = n.major && !n.pin ? .79 : .64;
      const size = settings.reducedMotion ? 1 :
        t < 0.07 ? enter + (1.2 - enter) * t / .07 : 1 + 0.2 * Math.exp(-(t - 0.07) * 14) * Math.cos((t - 0.07) * 23);
      // Earlier recipients settle quietly while the most recent number
      // takes focus. Keep all amounts readable through the health sweep.
      const settle = n.pin && n.major ? smooth((n.age - .15) / .33) : 0;
      const quiet = n.compact ? .09 : .18;
      const scale = Math.min(n.compact || n.turboSlot ? 1.065 : 1.2, size) * (settings.reducedMotion ? 1 : 1 - quiet * settle);
      n.element.style.transform = `translate3d(calc(-50% + ${dx.toFixed(1)}px),calc(-50% + ${(dy-lift).toFixed(1)}px),0) scale(${scale.toFixed(3)})`;
      n.element.style.opacity = (cinematic ? 0 : Math.min(1 - .10 * settle, (1 - t) * 4)).toFixed(2);
    }
  }

  callout(layer: HTMLElement, c: FloatingCallout, width: number, height: number): void {
    const caption = c.captionTeam;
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
      const body = existing.element.querySelector('b')!;
      const prefix = c.text.split(' · ')[0] + ' · ';
      const next = body.textContent?.startsWith(prefix) ? c.text.slice(prefix.length) : c.text;
      if (!body.textContent?.split(' · ').includes(next)) {
        const item = document.createElement('i');
        item.className = c.cls;
        item.textContent = next;
        body.append(' · ', item);
      }
      existing.age = Math.min(.1, existing.age);
      return;
    }
    // A row-wide flurry can produce six direct totals and six follow-ups.
    // Keep the bonus on the card that actually received it. The subtotal
    // above the main number always refers to weapon hits alone.
    const condition = c.cls === 'ft-status' && !c.value && c.label !== '陨落' ? c.label : undefined;
    if (c.targetUid && (condition || (c.anchor || c.turboSlot) && c.cls === 'ft-chain')) {
      const cluster = this.hits.get('hit-' + c.targetUid);
      if (cluster) for (const number of this.numbers) {
        if (number.element !== cluster.element || (!number.pin && !c.turboSlot)) continue;
        const row = number.follow ?? document.createElement('small');
        if (condition && (row.dataset.effect || (row.textContent?.length ?? 0) + condition.length > 5)) break;
        if (!condition && row.textContent && !row.dataset.effect) {
          // Never replace a stun or silence with an unrelated bonus.
          c = { ...c, anchor: undefined };
          break;
        }
        if (!row.parentNode) {
          number.follow = row;
          row.className = 'ft-follow';
          number.element.append(row);
          number.height += c.turboSlot ? 21 : 14;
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
        row.dataset.amount = String(amount);
        row.textContent = row.dataset.effect + (amount ? ' -' + amount : '');
        number.age = Math.min(number.age, .35);
        this.fitFollow(number, width, height);
        return;
      }
    }
    if (c.pairedWithHeal && c.targetUid && this.lastHealing?.dataset.target === c.targetUid) {
      const ward = document.createElement('small');
      ward.textContent = `护盾 ${c.value}`;
      this.lastHealing.append(ward);
      for (const n of this.numbers) if (n.element === this.lastHealing) {
        n.height += width <= 470 || height <= 415 ? 3 : width < 700 ? 19 : 26;
        n.width = Math.max(n.width, (width <= 470 || height <= 415 ? 11 : 14) * ward.textContent.length * .83);
      }
      this.lastHealing = undefined;
      return;
    }
    const el = document.createElement('div');
    this.lastHealing = c.cls === 'ft-heal' ? el : undefined;
    const major = c.emphasis === 'major' || c.emphasis === 'critical' || c.cls.includes('ft-heavy');
    const minor = c.emphasis === 'minor' || (!c.value && !/[+-]\d/.test(c.text));
    el.className = `float-text ${c.cls} ${major ? 'ft-major' : minor ? 'ft-minor' : ''}`;
    if (c.targetUid) el.dataset.target = c.targetUid;
    const aid=(c.cls==='ft-heal'||c.cls==='ft-shield') && c.value?.startsWith('+') && !c.pairedWithHeal;
    const hit = c.targetUid && (aid || c.value?.startsWith('-') && !['ft-chain', 'ft-dot'].includes(c.cls)
      && !c.label?.startsWith('反震')) ? `${aid?c.cls:'hit'}-${c.targetUid}` : undefined;
    const previous = hit && this.hits.get(hit);
    const revived = c.revive || previous && previous.element.dataset.revive;
    if (revived) el.dataset.revive = '1';
    const count = previous ? previous.count + 1 : 1;
    const total = (previous ? previous.total : 0) + Math.abs(Number(c.value || 0));
    let follow: HTMLElement | undefined;
    // A shockwave from the front rank can strike a rear enemy *before*
    // the weapon gets there. Keep the bonus visible immediately and hand
    // it off to the later, larger callout without adding it to the combo.
    const ahead = c.targetUid && this.leadingBonus.get(c.targetUid);
    if (c.targetUid && ahead && c.anchor && !aid && hit && this.numbers.has(ahead)) {
      this.leadingBonus.delete(c.targetUid);
      this.numbers.delete(ahead);
      ahead.element.remove();
      follow = document.createElement('small');
      follow.className = 'ft-follow';
      follow.dataset.effect = ahead.element.querySelector('span')?.textContent || '连携';
      follow.dataset.amount = String(Math.abs(Number(ahead.element.querySelector('b')?.textContent || 0)));
      follow.textContent = follow.dataset.effect + ' -' + follow.dataset.amount;
    }
    if (previous) {
      for (const n of this.numbers) {
        if (n.element === previous.element) {
          if (c.anchor) follow = n.follow;
          n.element.remove();
          this.numbers.delete(n);
          break;
        }
      }
    }
    if ((c.label || previous) && c.value) {
      const label = document.createElement('span');
      label.textContent = revived ? '复活归阵' : previous ? aid ? `${c.cls==='ft-shield'?'护盾':'治疗'} ×${count}` :
        `${count} 连击 · 共 ${total}${c.label ? ' ' + c.label : ''}` : c.label!;
      if (previous && !aid) {
        label.dataset.full = label.textContent;
        label.dataset.brief = `${count}击共${total}`;
        label.dataset.accent = c.cls === 'ft-crit' ? '暴击' : c.label?.slice(0, 2) || '';
      }
      el.append(label);
    }
    const text = document.createElement('b');
    text.textContent = aid&&previous?`+${total}`:c.value || c.text;
    el.append(text);
    if (follow) el.append(follow);
    const number: FloatingNumber = { element: el, x: previous && !c.anchor ? previous.x : c.x, y: previous && !c.anchor ? previous.y : c.y,
      captionTeam: c.captionTeam, follow, raiseOverWeapon: c.raiseOverWeapon, turboSlot: c.turboSlot,
      pin: c.anchor && { world: c.anchor, left: 0, top: 0, offsetX: 0, offsetY: 0, maxLift: 0 },
      width: 0, height: 0, age: 0, major, minor, lift: 0, life: calloutLifetime(major, minor),
      blocked: c.cls==='ft-shield' && !c.value?.startsWith('+') };
    this.place(number, width, height);
    if (c.targetUid && c.cls === 'ft-chain' && c.value && c.anchor) this.leadingBonus.set(c.targetUid,number);
    if (caption) this.captions.set(caption, number);
    layer.append(el);
    if (hit) this.hits.set(hit, { count, total, x: number.x, y: number.y, element: el });
  }

  private fitFollow(n: FloatingNumber, width: number, height: number) {
    if (!n.turboSlot) return;
    this.numbers.delete(n);
    this.place(n, width, height);
  }

  private place(number: FloatingNumber, width: number, height: number): void {
    const { element: el, major, minor } = number;
    const digits = el.querySelector('b')!;
    const text = digits.textContent || '';
    const narrow = width<=height;
    // Repeated blows update one cluster at the same target, leaving room
    // for separate reaction, shield and status messages.
    let px=height<=520 ? (major?clamp(.073*height,23,34):clamp(.054*height,17,25)):
      narrow?(major?clamp(.08*width,24,40):clamp(.056*width,18,27)):
      (major?clamp(.048*width,39,84):clamp(.028*width,26,46));
    let lane = width;
    if (number.pin) {
      const board = battleLayout(width, height, false);
      lane = board.lane;
      number.pin.maxLift = number.captionTeam ? 0 : Math.min(31, board.unitH * .105);
      const spear = number.raiseOverWeapon === 'trinity';
      const axe = number.raiseOverWeapon === 'cleave';
      const rise = board.split ? (spear ? .46 : axe ? .39 : .21) : (spear || axe ? .18 : .08);
      number.rise = number.raiseOverWeapon && !number.captionTeam ? board.unitH * rise : 0;
      number.compact = lane < 101;
      el.classList.toggle('ft-compact', number.compact);
      el.classList.toggle('ft-caption', !!number.captionTeam);
      const title = el.querySelector('span');
      if (title?.dataset.full && title.dataset.brief) {
        const brief = lane < 146;
        title.textContent = brief ? title.dataset.brief : title.dataset.full;
        title.classList.toggle('ft-brief', brief);
        if (brief && title.dataset.accent) digits.dataset.accent = title.dataset.accent;
        else delete digits.dataset.accent;
      }
      const room = lane - (digits.dataset.accent ? 12 : 0);
      px = Math.min(px, Math.max(17, Math.min(lane * .343, room * 1.53 / text.length)));
      el.style.setProperty('--number', px.toFixed(2) + 'px');
    }
    const slot=number.turboSlot;
    const cover=slot && battleLayout(width,height,false);
    const labelPx=clamp(.0116*width,13,20);
    const caption=el.querySelector('span')?.textContent||'';
    const detail=slot && number.follow ? (number.follow.textContent?.length ?? 0)*labelPx*.931+17 : 0;
    const w=Math.min(number.pin&&!number.captionTeam ? lane : width-14,Math.max(44,detail,caption.length*labelPx*.93+6,
      text.length*(minor?labelPx:px*.61)+9));
    const ward = detail ? 22 : el.querySelector('small') ? (width <= 470 || height <= 415 ? 3 : width < 700 ? 19 : 26) : 0;
    const h=minor?labelPx*1.3:px+(caption?labelPx*1.2:0)+3+ward;
    const line=slot?.midline;
    const floor=Math.max(this.headerBottom+h/2+5,line&&slot.y>=line ? line+h/2+10 : 0);
    const bottom=Math.max(floor,line ? (slot.y<line?line:height*.804)-h/2-6 : height-h/2-5);
    const x0=clamp(number.x,w/2+6,width-w/2-6);
    const y0=clamp(number.y,floor,bottom);
    // A fully absorbed blow has no HP loss. Leave it on its own line when
    // the next swing shatters the shield, outside the weapon combo total.
    const target=el.dataset.target;
    const blockPair=(n:FloatingNumber)=>target && (number.blocked || n.blocked) &&
      n.element.dataset.target===target && n.age<n.life*.88;
    let split=false;
    if (!slot && target) for(const n of this.numbers) {
      if (blockPair(n)) {split=true; break;}
    }
    let x=x0,y=y0,best=Infinity;
    // Score short horizontal as well as vertical moves against where the
    // other labels are now. Crossing a rank to avoid a tiny tag is costly.
    const dx=Math.min(w+5,width*.18), dy=h+5;
    const sign=x0>width/2?-1:1;
    const choices=[[0,0],[0,-1],[0,1],[1,0],[-1,0],[.65,.72],[-.65,.72],[.65,-.72],[-.65,-.72],[0,1.75],[0,-1.75]];
    if (split) choices.push([0,-1.36],[0,1.36],[-1.73,0],[1.73,0],[0,.29],[0,.44],[0,.61]);
    if (slot) {
      choices.push([1.5,-.05],[-1.5,-.05],[1.6,-1.09],[-1.6,-1.09],[0,-2.35],[2.1,0],[-2.1,0]);
      for (const offset of [1.14,1.97]) {
        for (const shift of [-1.28,1.28,-2.17,2.17]) choices.push([offset, shift],[-offset, shift]);
      }
    }
    for(const [ox,oy] of choices) {
      if (number.pin && !split && (ox || oy)) break;
      if (number.pin && ox) continue;
      const vx=clamp(x0+ox*dx*sign,w/2+6,width-w/2-6);
      const vy=clamp(y0+oy*dy,floor,bottom);
      let score=Math.hypot(vx-x0,(vy-y0)*(height<520?1.6:1.1));
      // The bottom of a pinned card already carries its HP strip.
      if (number.pin && split && oy>0) score+=128;
      if (slot && cover) {
        // Reserve the actual side strip and HP plate geometrically. Reading
        // DOM dimensions here forces layout during mass strikes.
        const side=slot.x+cover.unitW*.49;
        const beside=vx+w*.59>side-14 && vx-w*.59<side+(width<700?37:52);
        if (beside && Math.abs(vy-slot.y)<cover.unitH*.492+h*.677) score+=211;
        const overBar=Math.abs(vx-slot.x)<(cover.unitW+w)*.6;
        if (overBar && Math.abs(vy-slot.y-cover.unitH*.421)<h*.61+19) score+=296;
      }
      for (const n of this.numbers) {
        if(n.age>n.life*.88) continue;
        const together=slot || split && blockPair(n);
        const ix=(n.width+w)*(together ? .598 : .51)-Math.abs(n.x-vx);
        const iy=(n.height+h)*(slot ? .687 : together ? .63 : .52)-Math.abs(n.y-n.lift-vy);
        if(ix>0&&iy>0) score+=together ? 245 + 7*Math.min(ix,iy) : (Math.min(ix,iy)+7)*(n.minor&&major?1.15:5);
      }
      if(score<best){best=score;x=vx;y=vy;}
      if(best===0)break;
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    if (number.pin) Object.assign(number.pin, { left: x, top: y, offsetX: x - number.x, offsetY: y - number.y });
    number.x = x;
    number.y = y;
    number.width = w;
    number.height = h;
    this.numbers.add(number);
  }
}
