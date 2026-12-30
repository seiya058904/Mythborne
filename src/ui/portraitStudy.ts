import { landscapes, vistaStyle } from './landscapes';
import { assetUrl } from '../assets';
import { DEITIES, ELEMENT_INFO } from '../data/deities';
import { deityAspect } from '../data/apotheosis';
import { closeUpPath } from '../render/battlePrelude';
import type { CinematicBanner } from '../render/choreographer';
import { escapeHtml } from './ornament';

export function nameplate(b: CinematicBanner): string {
  const d = b.deityId && DEITIES[b.deityId];
  if(d && b.tag==='phase' && landscapes[d.id]){
    const art=closeUpPath(d.id==='boss_luohou'?'boss_luohou_awakened':d.artId);
    return `<div class="phase-scroll" style="--phase:${ELEMENT_INFO[d.element].color}">
      <div class="phase-print" style="${vistaStyle(d.id)}"></div>
      <div class="phase-portrait" style="background-image:url('${assetUrl('./assets/'+art)}')"></div>
      <div><small>${d.name} · 第二相</small><strong>${escapeHtml(b.title)}</strong></div>
    </div>`;
  }
  if (!d || (b.tag !== 'ultimate' && b.tag !== 'exclusive')) {
    return `<div class="battle-edict" style="--accent:${b.accentHex}">
      <small>${escapeHtml(b.kicker)}</small><strong>${escapeHtml(b.title)}</strong>
    </div>`;
  }
  const enemy = b.team === 'enemy';
  const aspect = deityAspect(d.id, !!b.awakened);
  const title = b.title.replace(/[【】]/g, '').trim();
  const chars = [...title].map(c => `<span data-glyph="${escapeHtml(c)}">${escapeHtml(c)}</span>`).join('');
  const rage=b.tag==='ultimate';
  const blossom=['nuwa','guanyin','tang_sanzang','baize','laojun','nezha','hong_haier'].includes(d.id);
  const wrath=['sun_wukong','hou_yi','pangu','niu_mowang','xingtian','boss_niumowang'].includes(d.id);
  const flourish=blossom?1:wrath?2:d.element==='water'||d.element==='thunder'?3:0;
  const crest=enemy?3:blossom?0:wrath?1:2;
  const epithet=b.deityId==='boss_luohou' && (b.bossPhase??1)>1?'灭世魔祖':aspect.title;
  const legend=rage&&b.awakened&&b.awakening ? `<div class="cut-rule"><b>${escapeHtml(b.awakening)}</b></div>`:'';
  return `<div class="cut-in cinema ${enemy?'from-east':''} ${b.awakened?'is-awakened':''}"
      data-caster="${d.id}" data-strike="${b.tag}" data-element="${d.element}" data-finish="${aspect.finish}"
      style="--paper:${flourish*100/3}%;--crest:${crest*100/3}%;--prism:${aspect.color};--count:${Math.max(4, title.length)}">
    <div class="cut-name">
      <i class="cut-paper"></i>
      <i class="cut-crown"></i>
      <div class="cut-credit"><span>${escapeHtml(epithet)}</span><b>${escapeHtml(d.name)}</b><em>${rage?'满怒绝技':'神将专属'}</em></div>
      <div class="cut-title">${chars}</div>
      ${legend}
    </div>
  </div>`;
}

/** Keep the animation on the battle clock. A changing inherited progress
 * variable used to invalidate every glyph, shadow, credit and seal every frame. */
export function animateTitle(root: Element) {
  const style = (key: string) => root.querySelector<HTMLElement>(key)!.style;
  const plate = style('.cut-name'), paper = style('.cut-paper'), crown = style('.cut-crown');
  const seal = style('.cut-credit em'), rule = root.querySelector<HTMLElement>('.cut-rule')?.style;
  const letters = Array.from(root.querySelectorAll<HTMLElement>('[data-glyph]'), el => el.style);
  const dir = root.classList.contains('from-east') ? -1 : 1;
  let last = -1, calm = false;
  let pTf = '', pOp = '', paperTf = '', crownTf = '', sealTf = '', ruleOp = '';
  const gOp = new Array<string>(letters.length).fill('');
  const gTf = new Array<string>(letters.length).fill('');
  const gBg = new Array<string>(letters.length).fill('');
  const unit = (n: number) => Math.min(1, Math.max(0, n));
  return (time: number, reduced: boolean) => {
    if (time === last && calm === reduced) return;
    const reset = last < 0 || time < last || calm !== reduced;
    if (reset) root.classList.toggle('polished', !reduced);
    if (reset || last < .43 || time >= .82) {
      const swing = (1 - unit((time - .095) * 3)) ** 3;
      const exit = unit((time - .82) / .18) ** 2;
      const nextPTf = `translate(${(-50 + (swing * 38 - exit * 19) * dir).toFixed(2)}%,-50%)`;
      const nextPOp = unit(1.06 - swing * 1.24 - exit * 1.32).toFixed(3);
      if (pTf !== nextPTf) { pTf = nextPTf; plate.transform = nextPTf; }
      if (pOp !== nextPOp) { pOp = nextPOp; plate.opacity = nextPOp; }
      if (reset || last < .43) {
        const nextPaperTf = `scaleX(${(1 - swing * .51).toFixed(4)}) rotate(-2deg)`;
        const nextCrownTf = `translate(-50%,-98%) scale(${(1 - swing * .23).toFixed(4)})`;
        if (paperTf !== nextPaperTf) { paperTf = nextPaperTf; paper.transform = nextPaperTf; }
        if (crownTf !== nextCrownTf) { crownTf = nextCrownTf; crown.transform = nextCrownTf; }
      }
    }
    if (reset || last < .49) {
      const nextSealTf = `rotate(-3deg) scale(${(1 + (reduced ? 0 : unit(1 - Math.abs(time - .32) * 6) * .18)).toFixed(4)})`;
      if (sealTf !== nextSealTf) { sealTf = nextSealTf; seal.transform = nextSealTf; }
      if (rule) {
        const nextRuleOp = unit((time - .32) * 7).toFixed(3);
        if (ruleOp !== nextRuleOp) { ruleOp = nextRuleOp; rule.opacity = nextRuleOp; }
      }
    }
    for (let i = 0; i < letters.length; i++) {
      const glyph = letters[i];
      const start = .096 + i * .025;
      if (reset || (time >= start && last < start + 1 / 7.7)) {
        const ink = unit((time - start) * 7.7);
        const nextOp = ink.toFixed(3);
        // Retain the stacking context as each letter settles.
        const nextTf = ink === 1 ? 'translate(0)' :
          `translate(${((1 - ink) * .27).toFixed(3)}em,${((1 - ink) * -.32).toFixed(3)}em) scale(${(1.38 - ink * .38).toFixed(3)})`;
        if (gOp[i] !== nextOp) { gOp[i] = nextOp; glyph.opacity = nextOp; }
        if (gTf[i] !== nextTf) { gTf[i] = nextTf; glyph.transform = nextTf; }
      }
      // Only move the foil while it can cross this individual glyph.
      // Quantize to 0.5% steps to curb non-composited text repaints at high Hz.
      const offset = 1.89 + i * .104;
      if (!reduced && (reset || (offset - time * 3.23 <= 1.1 && offset - last * 3.23 >= -.1))) {
        const pct = Math.round(((offset - time * 3.23) * 100) * 2) * 0.5;
        const nextBg = `${pct.toFixed(2)}% 0`;
        if (gBg[i] !== nextBg) { gBg[i] = nextBg; glyph.backgroundPosition = nextBg; }
      }
    }
    last = time;
    calm = reduced;
  };
}
