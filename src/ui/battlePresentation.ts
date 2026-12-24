import { DEITIES } from '../data/deities';
import { calloutLifetime, calloutSpeed, type CinematicBanner, type FloatingCallout } from '../render/choreographer';
import type { GlEngine } from '../render/glEngine';
import type { ElementType, SettingsData } from '../types';
import { astrolabe, cloud, escapeHtml, sprite } from './ornament';
import './battlePresentation.css';

const pigments: Record<ElementType, string> = {
  metal: '#9e3821', thunder: '#492186', fire: '#b12619',
  water: '#175895', earth: '#8b4c19', wood: '#126152',
};

function nameplate(b: CinematicBanner, gl: GlEngine): string {
  const d = b.deityId && DEITIES[b.deityId];
  if (!d || (b.tag !== 'ultimate' && b.tag !== 'exclusive')) {
    return `<div class="battle-edict" style="--accent:${b.accentHex}">
      <small>${escapeHtml(b.kicker)}</small><strong>${escapeHtml(b.title)}</strong>
    </div>`;
  }
  const enemy = b.team === 'enemy';
  const propId = b.propId || d.signatureProp;
  const weapon = gl.propFrames[propId ?? ''];
  const avatar = d.id === 'sun_wukong' && gl.propFrames.prop_wukong_avatar;
  const hero = avatar ? sprite(avatar) : sprite(gl.cardFrames[d.artId], 'cards');
  const title = b.title.replace(/[【】]/g, '').trim();
  const chars = [...title].map((c, i) => `<span style="--i:${i}">${escapeHtml(c)}</span>`).join('');
  const sweep = weapon && weapon.w > weapon.h * 1.45;
  return `<div class="cut-in ${enemy ? 'from-east' : ''} ${avatar ? 'is-avatar' : ''}"
    data-caster="${d.id}" data-element="${d.element}" style="--ink:${pigments[d.element]};--accent:${b.accentHex};--count:${Math.max(5, title.length)}">
    <div class="cut-shadow"></div>
    <div class="cut-angle">
      <div class="cut-paper"><b></b></div>
      <div class="cut-stroke"></div>
      <div class="cut-wheel">${astrolabe}</div>
      <div class="cut-hero"><div style="${hero}"></div></div>
      <div class="cut-name">
        <div class="cut-credit">${cloud}<span>${escapeHtml(d.title)}　<b>${escapeHtml(d.name)}</b></span></div>
        <div class="cut-title">${chars}<i>${b.tag === 'ultimate' ? '绝技' : '专属'}</i></div>
        <div class="cut-rule">${cloud}</div>
      </div>
      ${weapon ? `<div class="cut-relic ${sweep ? 'long-arm' : ''}"><div style="${sprite(weapon)}"></div></div>` : ''}
      <div class="cut-flare"></div>
      <div class="cut-motes">${Array.from({ length: 19 }, (_, i) => `<b style="left:${(17 * i) % 100}%;top:${9 + (43 * i) % 83}%;--i:${i%5}"></b>`).join('')}</div>
    </div>
  </div>`;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));

// Cut-in animation progress comes entirely from the combat clock. Switching
// speed, pausing, and returning from a hidden tab preserve the current pose.
export class BattlePresentation {
  private banner: CinematicBanner | null = null;
  private host?: HTMLElement;
  private hits = new Map<string, { count: number; total: number; x: number; y: number; element: HTMLElement }>();
  private lastHealing?: HTMLElement;
  private readonly numbers = new Set<{
    element: HTMLElement; age: number; life: number; x: number; y: number; width: number; height: number;
    major: boolean;
  }>();

  clear(): void {
    this.lastHealing = undefined;
    this.hits.clear();
    this.host?.replaceChildren();
    this.host = undefined;
    this.banner = null;
    this.numbers.forEach(n => n.element.remove());
    this.numbers.clear();
  }

  beginAction(): void {
    this.lastHealing = undefined;
    this.hits.clear();
  }

  sync(b: CinematicBanner | null, gl: GlEngine, settings: SettingsData, dt: number): void {
    if (this.banner !== b || (b && !this.host?.isConnected)) {
      this.banner = b;
      this.host = document.getElementById('cinematic-banner-host') ?? undefined;
      if (this.host) this.host.innerHTML = b ? nameplate(b, gl) : '';
    }
    const cinematic = b && (b.tag === 'ultimate' || b.tag === 'exclusive');
    if (b && this.host) {
      const age = clamp(1 - b.timer / b.maxTimer, 0, 1);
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
      const lift = settings.reducedMotion ? 0 : (n.major ? 46 : 26) * (1 - (1 - t) ** 2);
      const size = settings.reducedMotion ? 1 :
        t < 0.07 ? 0.64 + 8 * t : 1 + 0.2 * Math.exp(-(t - 0.07) * 14) * Math.cos((t - 0.07) * 23);
      n.element.style.transform = `translate3d(-50%,calc(-50% - ${lift.toFixed(1)}px),0) scale(${size.toFixed(3)})`;
      n.element.style.opacity = (cinematic ? 0 : Math.min(1, (1 - t) * 4)).toFixed(2);
    }
  }

  callout(layer: HTMLElement, c: FloatingCallout, width: number, height: number): void {
    if (c.pairedWithHeal && c.targetUid && this.lastHealing?.dataset.target === c.targetUid) {
      const ward = document.createElement('small');
      ward.textContent = `护盾 ${c.value}`;
      this.lastHealing.append(ward);
      for (const n of this.numbers) if (n.element === this.lastHealing) n.height += width < 700 ? 19 : 26;
      this.lastHealing = undefined;
      return;
    }
    const el = document.createElement('div');
    this.lastHealing = c.cls === 'ft-heal' ? el : undefined;
    const major = c.emphasis === 'major' || c.emphasis === 'critical' || c.cls.includes('ft-heavy');
    const minor = c.emphasis === 'minor' || (!c.value && !/[+-]\d/.test(c.text));
    el.className = `float-text ${c.cls} ${major ? 'ft-major' : minor ? 'ft-minor' : ''}`;
    if (c.targetUid) el.dataset.target = c.targetUid;
    const hit = c.targetUid && c.value?.startsWith('-') && !['ft-chain', 'ft-dot'].includes(c.cls)
      && !c.label?.startsWith('反震') ? c.targetUid : undefined;
    const previous = hit && this.hits.get(hit);
    const count = previous ? previous.count + 1 : 1;
    const total = (previous ? previous.total : 0) - Number(c.value || 0);
    if (previous) {
      for (const n of this.numbers) {
        if (n.element === previous.element) {
          n.element.remove();
          this.numbers.delete(n);
          break;
        }
      }
    }
    if ((c.label || previous) && c.value) {
      const label = document.createElement('span');
      label.textContent = previous ? `${count} 连击 · 共 ${total}${c.label ? ' ' + c.label : ''}` : c.label!;
      el.append(label);
    }
    const text = document.createElement('b');
    text.textContent = c.value || c.text;
    el.append(text);
    const narrow = width < 700;
    // Repeated blows update one cluster at the same target, leaving room
    // for separate reaction, shield and status messages.
    const w = Math.min(width - 12, Math.max(52,
      Math.max((c.label || '').length * 15, (c.value || c.text).length *
        (minor ? 15 : major ? (narrow ? 17 : 28) : narrow ? 12 : 18)) + 12));
    const h = minor ? 22 : (narrow ? 26 : 36) + (major ? 14 : 0) + (c.label ? 12 : 0);
    const x = clamp(previous ? previous.x : c.x, w / 2 + 5, width - w / 2 - 5);
    const floor = Math.min(height * 0.22, 60 + h / 2);
    let y = clamp(previous ? previous.y : c.y, floor, height * 0.87);
    const candidates = [0, -1, 1, -2, 2, -3, 3];
    for (const offset of candidates) {
      const vy = y + offset * (h + 5);
      if (vy < floor || vy > height * 0.87) continue;
      let intersects = false;
      for (const n of this.numbers) {
        if (n.age > n.life * 0.84) continue;
        if (Math.abs(n.x - x) < (n.width + w) * 0.46 && Math.abs(n.y - vy) < (n.height + h) * 0.48) {
          intersects = true;
          break;
        }
      }
      if (!intersects) { y = vy; break; }
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    layer.append(el);
    if (hit) this.hits.set(hit, { count, total, x, y, element: el });
    this.numbers.add({ element: el, x, y, width: w, height: h, age: 0, major,
      life: calloutLifetime(major, minor) });
  }
}
