import { assetUrl } from '../assets';
import type { AtlasFrame } from '../render/glEngine';

/** The art atlases carry normalized UVs, including the transparent gutters. */
export function sprite(frame: AtlasFrame | undefined, atlas = 'props'): string {
  if (!frame) return '';
  atlas = frame.sheet ?? atlas;
  const width = Math.round(frame.w / (frame.u1 - frame.u0));
  const height = Math.round(frame.h / (frame.v1 - frame.v0));
  return `background-image:url('${assetUrl(`./assets/${atlas}_atlas.png`)}');background-size:${100 * width / frame.w}% ${100 * height / frame.h}%;background-position:${100 * frame.x / Math.max(1, width - frame.w)}% ${100 * frame.y / Math.max(1, height - frame.h)}%;aspect-ratio:${frame.w}/${frame.h};`;
}

/** Retain the old unlock key, with the same red jade in the hand and collection. */
export function scrollIcon(id:string, frames:Record<string,AtlasFrame>) {
  if (id==='art_aegis_bell' && frames.prop_stone_red) {
    const ring=frames.prop_universe_ring;
    return {frame:frames.prop_stone_red, rim:ring?`<i aria-hidden="true" style="display:block;width:100%;background-repeat:no-repeat;${sprite(ring)}"></i>`:''};
  }
  return {frame:frames['prop_scroll_'+id],rim:''};
}

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// Eight trigrams read clockwise. The two interrupted lines and solid lines
// remain crisp when the orbit is scaled down to a small chapter seal.
const trigrams = [7, 6, 2, 4, 0, 1, 5, 3];
export const astrolabe = `<svg class="astrolabe" aria-hidden="true" viewBox="0 0 200 200" fill="none" stroke="currentColor">
  <circle cx="100" cy="100" r="97.5" stroke-width=".55"/>
  <circle cx="100" cy="100" r="94" stroke-width="3" pathLength="96" stroke-dasharray=".23 .77"/>
  <circle cx="100" cy="100" r="90.5"/><circle cx="100" cy="100" r="70" stroke-width=".7"/>
  <circle cx="100" cy="100" r="66" stroke-width="2" pathLength="48" stroke-dasharray=".1 .9"/>
  ${trigrams.map((v, i) => `<g transform="rotate(${i * 45} 100 100)">
    <path d="M99 9v-4h2v4l4 3 -5 4 -5 -4Z M72 19l-4 8 8-2M128 19l4 8-8-2" fill="currentColor" stroke="none"/>
    <path stroke-width="2.5" d="${[0, 1, 2].map(bit => `M89 ${18+bit*4.2}${v & (1<<bit) ? 'h22' : 'h9m4 0h9'}`).join('')}"/>
    <path d="M100 34 126 38 146 54 162 74 166 100 162 126 146 146 126 162 100 166 74 162 54 146 38 126 34 100 38 74 54 54 74 38Z" stroke-width=".12"/>
    <path d="M100 32 106 45 100 57 94 45Z M100 32v25 M76 41l24 16 24-16" stroke-width=".55"/>
  </g>`).join('')}
</svg>`;

export const cloud = `<svg class="cloud" viewBox="0 0 140 50" fill="currentColor" aria-hidden="true">
  <path d="M0 30h19l4-4h15q13 1 12-7c-1-6-11-6-11 1 1 4 6 2 5 0 0-2 3-2 3 0-2 8-12 4-10-4C39 7 50 8 54 14Q67-6 85 7q5 4 5 9c16-7 23 14 10 17-9 2-12-8-6-10 6-1 6 5 2 5 1 4 8 0 5-5-3-6-15-2-12 6q1 6 15 6h14l6 4h16l-25 4h-12q-5 0-10-2H76q-17 5-40 2l13-4h16q10-3 8-10c-3-7-12-7-13 0 0 5 6 4 6 1 0-1 3-2 3 1-3 9-17 4-11-7 4-8 20-5 20 5 2 2 3 1 4-1 10-19-19-28-25-11q-1 9-9 13H35l-6 4H14Z"/>
</svg>`;
