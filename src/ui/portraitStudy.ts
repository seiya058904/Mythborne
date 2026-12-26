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
  const chars = [...title].map((c, i) => `<span style="--i:${i}" data-glyph="${escapeHtml(c)}">${escapeHtml(c)}</span>`).join('');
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
      <i class="cut-crown"></i>
      <div class="cut-credit"><span>${escapeHtml(epithet)}</span><b>${escapeHtml(d.name)}</b><em>${rage?'满怒绝技':'神将专属'}</em></div>
      <div class="cut-title">${chars}</div>
      ${legend}
    </div>
  </div>`;
}
