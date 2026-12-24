/** A shared brush mark lives just beyond the pressed button, across page turns. */
const ring = `<svg viewBox="-40 -40 80 80" width="100%" height="100%" fill="none" stroke="currentColor" stroke-linecap="round">
  <g stroke-width="1.2">
    <circle r="26" stroke-dasharray="33 7.84" stroke-dashoffset="16.5"/>
    <path d="M-28 2Q-27 25 -4 28M28 -2Q27 -25 4 -28M-29 -7l3 -1 1 -4M29 7l-3 1 -1 4"/>
  </g>
  <g fill="currentColor" stroke="none">
    <path d="M-34 0L-24 -2 -19 0 -24 2ZM34 0L24 2 19 0 24 -2ZM0 -38L2 -28 0 -21 -2 -28ZM0 38L-2 28 0 21 2 28Z"/>
    <path d="M-27 -28L-22 -25 -21 -21 -26 -23ZM27 28L22 25 21 21 26 23Z"/>
    <circle cx="-32" cy="15" r="1.4"/><circle cx="30" cy="-19" r="1.15"/>
    <circle cx="20" cy="-28" r="1.4"/><circle cx="-20" cy="28" r="1.15"/>
  </g>
</svg>`;

export function touchSeal(event: MouseEvent) {
  if (!event.detail || event.button !== 0 || !(event.target instanceof Element)) return;
  const key = event.target.closest('button:enabled');
  if (!key || key.matches('.hand-card,#showpiece-slot,.battle-unit-ov,[data-step]')) return;
  if (document.body.classList.contains('calm') || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const stamp=document.createElement('span');
  const major=key.matches('.imperial,.enter-world,[data-show],[data-nav]');
  const edge=major ? 90 : 64;
  stamp.setAttribute('aria-hidden','true');
  stamp.style.cssText=`position:fixed;pointer-events:none;z-index:120;left:${event.clientX-edge/2}px;top:${event.clientY-edge/2}px;
    width:${edge}px;height:${edge}px;color:${major?'#ffdc75':'#fff1af'};filter:drop-shadow(0 0 3px #f78e2e);`;
  stamp.innerHTML=ring;
  (key.closest('dialog[open]') || document.body).append(stamp);
  const effect=stamp.animate([
    { transform:'scale(.19) rotate(-21deg)', opacity:0 },
    { transform:'scale(.55) rotate(-8deg)', opacity:.99, offset:.18 },
    { transform:'scale(.88) rotate(2deg)', opacity:.72, offset:.55 },
    { transform:'scale(1.09) rotate(9deg)', opacity:0 },
  ],{duration:major?415:314, easing:'ease-out',fill:'both'});
  effect.onfinish=effect.oncancel=()=>stamp.remove();
}
