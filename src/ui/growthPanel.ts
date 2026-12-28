import { forecastGrowth, growthPath, milestoneLabel, type GrowthOption } from '../engine/growth';
import { deityGrowthMultiplier } from '../engine/progression';
import type { SaveSlotData } from '../types';
import { fmt, icon, percent, token } from './insignia';
import './growthPanel.css';

// A shared set of etched glyphs for the record and its upgrade preview.
const attributes: Record<string,string> = {
  气血:'M12 21 3.2 12.4C-2.6 6.5 5.7.3 12 6.4 18.3.3 26.6 6.5 20.8 12.4ZM12 16 18 10C20.1 7.5 17.2 6 15.2 7.9L12 11 8.8 7.9C6.8 6 3.9 7.5 6 10Z',
  攻击:'M2 2 7 4 18.6 17 17 18.6 4 7ZM13.4 17.6 17.6 13.4 19 14.8 14.8 19ZM17 18.5 18.5 17 22 20.5 20.5 22ZM22 2 20 7 15.7 11 13 8.2 17 4ZM8.1 13 11 15.7 7 18.6 5.4 17ZM5 14.8 6.4 13.4 10.6 17.6 9.2 19ZM2 20.5 5.5 17 7 18.5 3.5 22Z',
  防御:'M12 1Q16 4 22 4V11Q22 17 12 23 2 17 2 11V4Q8 4 12 1ZM12 3.8Q8 6 4 6V11Q4 16 12 20.5 20 16 20 11V6Q16 6 12 3.8ZM12 5.5 18.5 7.4V11Q18.5 15 12 19 5.5 15 5.5 11V7.4Z',
  速度:'M1 21C6 19 6 12 9 7 12 3 17 5 23 1Q22 9 12 10L20 9Q18 14 10 15L16 14Q12 22 1 21Z',
  暴击:'M12 0 14 9 21 4 16 11 24 12 16 14 21 21 14 16 12 24 10 16 3 21 8 14 0 12 8 10 3 4 10 9Z',
  暴伤:'M12 1 15 7 22 5 18 11 24 14 17 15 18 23 12 18 6 23 7 15 0 14 6 11 2 5 9 7ZM12 7 10 11 7 13 11 14 12 17 13 14 17 13 14 11Z',
  灵力:'M12 1Q21 11 21 15A9 8 0 1 1 3 15Q3 11 12 1ZM12 10Q8 14 8 16A4 4 0 0 0 16 16Q16 14 12 10Z',
  等级:'M2 9 12 2 22 9 12 6ZM2 15 12 8 22 15 12 12ZM2 21 12 14 22 21 12 18Z',
  炼阶:'M1 9 6 4H18L23 9 12 22ZM5 9H10L12 6H7ZM14 9H19L17 6H12ZM6 11 12 19 18 11Z',
};
export function attributeMark(label:string) {
  const path=attributes[label];
  if(!path)return icon(label==='战力'?'roster':label==='被动'?'treasures':'scroll');
  return `<svg class="sigil" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${path}"/></svg>`;
}
const displayLabel: Record<string, string> = {
  道法倍率:'道法威力',主动倍率:'宝术威力',
};

function figures(q:GrowthOption,balance:number) {
  const gains=q.gains.filter(g=>g.label!=='战力').map(g=>{
    const f=g.percent?percent:fmt;
    return {label:g.label,before:f(g.before),after:f(g.after),delta:'+'+f(g.after-g.before)};
  });
  const next=q.kind==='deity'?'突破':'进阶';
  const note=q.rewards.length?q.rewards.join(' · '):q.major?`升至 ${q.target} 级`
    :`${q.milestone} 级${next} · ${milestoneLabel(q.kind,q.milestone)}`;
  return {gains,note,large:balance>=100000||q.cost>=10000,balance:fmt(balance),
    cost:q.shortfall?`共需 ${fmt(q.cost)} 修为`:fmt(q.cost),remaining:fmt(q.shortfall||balance-q.cost)};
}
function results(q:GrowthOption,v:ReturnType<typeof figures>) {
  const multiplier=q.kind==='deity'?deityGrowthMultiplier(q.id):1;
  const attributes=v.gains.map(g=>`<li data-gain="${g.label}">${attributeMark(g.label)}<span>${displayLabel[g.label]??g.label}</span>
      <del>${g.before}</del><i>→</i><b>${g.after}</b><em>${g.delta}</em></li>`).join('');
  return `<p class="becomes ${q.major?'fated':''}">${icon(q.major?'star':'spark')}${v.note}</p>
    ${multiplier>1?`<p class="training-rate">每级消耗 <b>${multiplier} 倍</b>修为，已计入总额。</p>`:''}
    <p class="growth-cost${v.large?' large':''}" role="status" aria-atomic="true">
      <span>${token('gold')}修为 <b>${v.balance}</b></span>
      ${q.shortfall?`<span>${v.cost}</span><span class="short">还差 <b>${v.remaining}</b></span>`
        :`<span>消耗 <b>${v.cost}</b></span><span>升后余 <b>${v.remaining}</b></span>`}
    </p>
    <ul class="growth-attributes">${attributes}</ul>`;
}
function powerChange(label:string, values?:GrowthOption['party'], note='') {
  const delta=values?values.after-values.before:0;
  const change=delta>0?'+'+fmt(delta):delta<0?'−'+fmt(-delta):'不变';
  return {label,change,style:delta>0?'gain':delta<0?'short':'steady',note,
    before:values?fmt(values.before):'',after:values&&!note?fmt(values.after):''};
}
function preview(q:GrowthOption, s:SaveSlotData) {
  const deployed=(q.kind==='deity'?s.formation:s.equippedTreasures).includes(q.id);
  const note=deployed?'':q.kind==='deity'?'未上阵':'未装备';
  return [powerChange(q.kind==='deity'?'单将战力':'战术指数',q.gains.find(g=>g.label==='战力')),powerChange('全阵战力',q.party,note)];
}
function estimates(rows:ReturnType<typeof preview>) {
  return rows.map(r=>`<div class="growth-power">
    <span>${r.label}</span><strong class="${r.style}">${r.change}</strong>
    <div>${r.after?`${r.before} <i>→</i> <b>${r.after}</b>`:r.note}</div>
  </div>`).join('');
}
function cta(q:GrowthOption) {
  return q.level===q.cap?'已圆满':`<b>${q.shortfall?'修为还差':q.title}</b><span>${token('gold')}${fmt(q.shortfall||q.cost)}</span>`;
}
function purchaseLabel(q:GrowthOption) {
  if(q.level===q.cap)return '已圆满';
  return q.shortfall?`修为还差 ${fmt(q.shortfall)}`:`${q.title}至 ${q.target} 级，消耗 ${fmt(q.cost)} 修为`;
}
export function cultivationButton(q:GrowthOption) {
  return `<button class="imperial invest" data-purchase="${q.target}" data-from="${q.level}" data-cost="${q.cost}"
    aria-label="${purchaseLabel(q)}" ${q.shortfall||q.level===q.cap?'disabled':''}>${cta(q)}</button>`;
}
function progress(q:GrowthOption) {
  return q.cap<=q.level+1?'100%':100*(q.target-q.level-1)/(q.cap-q.level-1)+'%';
}
export function growthPanel(q:GrowthOption, s:SaveSlotData, statusNote='') {
  const balance=s.gold;
  const {kind,level,cap,target,reachable}=q;
  const maxed=level===cap;
  const masteredDesc = kind==='deity'
    ? (statusNote || '境界、星级与道法已满，可前往证道。')
    : '炼阶 5 阶，宝术与被动已满。';
  return `<div class="training">
    ${maxed?`<section class="mastered ${kind}"><div class="blessing" aria-hidden="true"></div><h3>${cap} 级 · 圆满</h3><p>${masteredDesc}</p></section>`:`
    <div class="estimate" role="status" aria-atomic="true">${estimates(preview(q,s))}</div>
    <div class="growth-controls">
      <div class="progression">
        <button data-step="-1" aria-label="减少一级" ${target<=level+1?'disabled':''}>−</button>
        <div><span>${level}</span><i>→</i><strong data-level>${target}</strong><small>级</small></div>
        <button data-step="1" aria-label="增加一级" ${target>=cap?'disabled':''}>+</button>
      </div>
      ${level+1===cap?'':`<div class="growth-presets">
        <button data-step-to="${level+1}" aria-pressed="${target===level+1}">升1级</button>
        ${reachable>level+1?`<button data-step-to="${reachable}" aria-pressed="${target===reachable}">最多${reachable}级</button>`:''}
      </div>`}
    </div>
    <input class="level-range" type="range" aria-label="目标等级" min="${level+1}" max="${cap}" value="${target}" style="--progress:${progress(q)}" ${level+1===cap?'disabled':''}>
    <div class="checkpoints">${growthPath(kind).map(n=>`<button data-step-to="${n}" aria-pressed="${target===n}"
      ${n<=level?'disabled':''}><i>${n<=level?icon('check'):n+' 级'}</i><span>${milestoneLabel(kind,n)}</span></button>`).join('')}</div>
    <div class="growth-details">${results(q,figures(q,balance))}</div>`}
    <p class="caption" ${maxed?'hidden':''}>${kind==='deity'
      ? `每 10 级突破，40 级满星、道法满级，50 级圆满。${statusNote?'<br>'+statusNote:''}`
      : '每 5 级进阶，20 级满 5 阶。'}修为来自出征与重复卡牌。</p>
  </div>`;
}

// The value is always a trailing text node, sometimes following an icon.
function write(el:Element,text:string) {
  const value=el.lastChild!;
  if(value.nodeValue!==text)value.nodeValue=text;
}

/** Dragging changes numbers on every tick, but only occasionally changes
 * a row, milestone glyph or affordability message. Keep the etchings and
 * screen-reader regions mounted between those structural changes. */
function refreshFigures(root:HTMLElement,q:GrowthOption,s:SaveSlotData) {
  const details=root.querySelector('.growth-details')!;
  const note=details.querySelector('.becomes')!;
  const cost=details.querySelector('.growth-cost')!;
  const rows=details.querySelectorAll<HTMLElement>('[data-gain]');
  const v=figures(q,s.gold);
  if(note.classList.contains('fated')!==q.major || !!cost.querySelector('.short')!==!!q.shortfall ||
     rows.length!==v.gains.length || v.gains.some((g,i)=>rows[i].dataset.gain!==g.label)) {
    details.innerHTML=results(q,v);
  } else {
    write(note,v.note);
    cost.classList.toggle('large',v.large);
    write(cost.children[0].querySelector('b')!,v.balance);
    write(q.shortfall?cost.children[1]:cost.children[1].querySelector('b')!,v.cost);
    write(cost.children[2].querySelector('b')!,v.remaining);
    v.gains.forEach((g,i)=>{
      write(rows[i].querySelector('b')!,g.after);
      write(rows[i].querySelector('em')!,g.delta);
    });
  }
  const estimate=root.querySelector('.estimate')!;
  const powers=preview(q,s);
  for(const [i,r] of powers.entries()) {
    const el=estimate.children[i];
    const value=el.querySelector('b');
    if(!!value!==!!r.after) {
      estimate.innerHTML=estimates(powers);
      break;
    }
    const change=el.querySelector('strong')!;
    if(change.className!==r.style)change.className=r.style;
    write(change,r.change);
    if(value)write(value,r.after);
  }
}

/** Keep the physical range input and the gallery mounted through a drag. */
export function adjustGrowth(root:HTMLElement,s:SaveSlotData,kind:GrowthOption['kind'],id:string,requested:number) {
  const button=root.querySelector<HTMLButtonElement>('[data-purchase]')!;
  const previous=Number(button.dataset.purchase);
  const q=forecastGrowth(s,kind,id,requested);
  const slider=root.querySelector<HTMLInputElement>('.level-range')!;
  if(!q || q.level!==Number(button.dataset.from) || q.level===q.cap) {
    slider.value=String(previous);
    return previous;
  }
  if(slider.valueAsNumber!==q.target)slider.value=String(q.target);
  slider.style.setProperty('--progress',progress(q));
  write(root.querySelector('[data-level]')!,String(q.target));
  for(const b of root.querySelectorAll<HTMLButtonElement>('.training [data-step-to]')) {
    const n=Number(b.dataset.stepTo);
    if(n===q.target || n===previous)b.setAttribute('aria-pressed',String(q.target===n));
  }
  const decrement=root.querySelector<HTMLButtonElement>('[data-step="-1"]')!;
  const increment=root.querySelector<HTMLButtonElement>('[data-step="1"]')!;
  if(q.target===q.level+1 || previous===q.level+1)decrement.disabled=q.target===q.level+1;
  if(q.target===q.cap || previous===q.cap)increment.disabled=q.target===q.cap;
  refreshFigures(root,q,s);
  write(button.querySelector('b')!,q.shortfall?'修为还差':q.title);
  write(button.querySelector('span')!,fmt(q.shortfall||q.cost));
  button.setAttribute('aria-label',purchaseLabel(q));
  button.dataset.purchase=String(q.target);
  button.dataset.cost=String(q.cost);
  if(button.disabled!==(q.shortfall>0))button.disabled=q.shortfall>0;
  return q.target;
}
