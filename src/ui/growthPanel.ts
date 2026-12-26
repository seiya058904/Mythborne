import { powerCompare } from './powerDisplay';
import { forecastGrowth, growthPath, milestoneLabel, type GrowthOption } from '../engine/growth';
import type { SaveSlotData } from '../types';
import { fmt, icon, percent, token } from './insignia';
import './growthPanel.css';

const signs: Record<string, Parameters<typeof icon>[0]> = {
  战力:'roster',气血:'heart',攻击:'campaign',防御:'shield',速度:'speed',暴击:'spark',暴伤:'spark',
  道法倍率:'scroll',道法威力:'scroll',技能倍率:'scroll',被动:'treasures',主动倍率:'campaign',宝术威力:'campaign',
};
const displayLabel: Record<string, string> = {
  战力:'单卡战力',道法倍率:'道法威力',主动倍率:'宝术威力',
};

function results(q:GrowthOption,balance:number) {
  if (q.level===q.cap) return '';
  const attributes=q.gains.map(g=>{
    const f=g.percent?percent:fmt;
    return `<li>${icon(signs[g.label]??'star')}<span>${displayLabel[g.label]??g.label}</span>
      <del>${f(g.before)}</del><i>→</i><b>${f(g.after)}</b><em>+${f(g.after-g.before)}</em></li>`;
  }).join('');
  const note=q.rewards.length?q.rewards.join(' · '):`${q.milestone} 级 · ${milestoneLabel(q.kind,q.milestone)}`;
  return `<p class="becomes ${q.major?'fated':''}">${icon(q.major?'star':'spark')}${note}
    ${q.shortfall?`<span class="negative">还差 ${fmt(q.shortfall)} 修为（出征或寻仙可得）</span>`:`<small>确认后余 ${fmt(balance-q.cost)} 修为</small>`}</p>
    ${powerCompare(q.party.before,q.party.after,'不变')}
    <ul class="growth-attributes">${attributes}</ul>`;
}
function cta(q:GrowthOption) {
  return q.level===q.cap?'已圆满':`<b>${q.shortfall?'修为不足':q.title}</b><span>${token('gold')}${fmt(q.cost)}</span>`;
}
export function cultivationButton(q:GrowthOption) {
  return `<button class="imperial invest" data-purchase="${q.target}" data-from="${q.level}" data-cost="${q.cost}"
    ${q.shortfall||q.level===q.cap?'disabled':''}>${cta(q)}</button>`;
}
function bridgeFill(q:GrowthOption) {
  const first=growthPath(q.kind)[0];
  return Math.max(0,100*(q.target-first)/(q.cap-first))+'%';
}
export function growthPanel(q:GrowthOption, balance:number, statusNote='') {
  const {kind,level,cap,target,reachable}=q;
  const maxed=level===cap;
  const progress=100*(target-level-1)/(cap-level-1||1);
  const masteredDesc = kind==='deity'
    ? (statusNote || '境界、星级与道法皆至圆满，可前往证道开启终极神相。')
    : '灵宝已臻 20 级 · 炼阶 5 阶圆满，宝术与被动皆达巅峰。';
  return `<div class="training">
    ${maxed?`<section class="mastered ${kind}"><div class="blessing" aria-hidden="true"></div><h3>${cap} 级 · 圆满</h3><p>${masteredDesc}</p></section>`:`
    <div class="progression">
      <button data-step="-1" aria-label="减少一级" ${target<=level+1?'disabled':''}>−</button>
      <div><span>${level}</span><i>→</i><strong data-level>${target}</strong><small>级</small></div>
      <button data-step="1" aria-label="增加一级" ${target>=cap?'disabled':''}>+</button>
    </div>
    <input class="level-range" type="range" aria-label="目标等级" min="${level+1}" max="${cap}" value="${target}" style="--progress:${progress}%">
    <div class="checkpoints" style="--first:${50/growthPath(kind).length}%;--span:${bridgeFill(q)}">${growthPath(kind).map(n=>`<button data-step-to="${n}" aria-pressed="${target===n}"
      class="${n<=target?'lit':''}" ${n<=level?'disabled':''}><i>${n<=level?icon('check'):n}</i><span>${milestoneLabel(kind,n)}</span></button>`).join('')}</div>
    <div class="cultivation-purse"><span>${token('gold')}修为 <b>${fmt(balance)}</b></span>
      <button data-step-to="${level+1}">升 1 级</button>
      <button data-step-to="${reachable}" ${reachable===level?'disabled':''}>${reachable===level?'修为不足':`可升至 ${reachable} 级`}</button></div>
    <div class="estimate">${results(q,balance)}</div>`}
    <p class="caption" ${maxed?'hidden':''}>${kind==='deity'
      ? `每 10 级突破（40 级满星、道法满级，50 级圆满）。修为来自出征与重复卡牌。${statusNote?' '+statusNote:''}`
      : '每 5 级提升 1 阶炼阶，20 级臻至 5 阶圆满（固定条件不随等级变化）。修为来自出征与重复卡牌。'}</p>
  </div>`;
}

/** Keep the physical range input and the gallery mounted through a drag. */
export function adjustGrowth(root:HTMLElement,s:SaveSlotData,base:GrowthOption,requested:number) {
  const q=forecastGrowth(s,base.kind,base.id,requested);
  if(!q || q.level!==base.level || q.level===q.cap)return base.target;
  const slider=root.querySelector<HTMLInputElement>('.level-range')!;
  root.querySelector<HTMLElement>('.checkpoints')!.style.setProperty('--span',bridgeFill(q));
  slider.value=String(q.target);
  slider.style.setProperty('--progress',`${100*(q.target-q.level-1)/(q.cap-q.level-1||1)}%`);
  root.querySelector('[data-level]')!.textContent=String(q.target);
  for(const b of root.querySelectorAll<HTMLButtonElement>('.checkpoints button')) {
    const n=Number(b.dataset.stepTo);
    b.classList.toggle('lit',q.target>=n);
    b.setAttribute('aria-pressed',String(q.target===n));
  }
  root.querySelector<HTMLButtonElement>('[data-step="-1"]')!.disabled=q.target===q.level+1;
  root.querySelector<HTMLButtonElement>('[data-step="1"]')!.disabled=q.target===q.cap;
  root.querySelector('.estimate')!.innerHTML=results(q,s.gold);
  const button=root.querySelector<HTMLButtonElement>('[data-purchase]')!;
  button.innerHTML=cta(q);
  button.dataset.purchase=String(q.target);
  button.dataset.cost=String(q.cost);
  button.disabled=q.shortfall>0;
  return q.target;
}
