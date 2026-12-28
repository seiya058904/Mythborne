import type { Gain } from '../engine/growth';
import type { GrowthRun } from './growthRun';
import type { CardRenderItem } from '../render/glEngine';
import { fmt, headline, percent } from './insignia';
import { astrolabe } from './ornament';
import './growthEffect.css';

export function gainList(gains: Gain[]) {
  return `<div class="gain-list">${gains.map(g => {
    const f = g.percent ? percent : fmt;
    return `<span>${g.label} <del>${f(g.before)}</del> → <strong>${f(g.after)}</strong></span>`;
  }).join('')}</div>`;
}

// A struck five-point star. Each facet catches the light from a different
// direction, including the fine rim on the darker, lower edges.
const star = `<svg class="minted" viewBox="0 0 100 100" fill="none">
  <path d="M50 3 63 35 97 37 70 59 79 94 50 75 21 94 30 59 3 37 37 35Z" fill="#ee871b" stroke="#743009" stroke-width="5" stroke-linejoin="round"/>
  <path fill="#ffdb57" d="M50 53 3 37 37 35ZM50 53 50 3 63 35ZM50 53 97 37 70 59ZM50 53 79 94 50 75ZM50 53 21 94 30 59Z"/>
  <path fill="#fff8b1" d="M50 53 37 35 50 3ZM50 53 63 35 97 37Z"/>
  <path fill="#b9510c" d="M50 53 50 75 21 94ZM50 53 70 59 79 94Z"/>
  <path d="M50 5 62 36 95 38 69 59 77 91 50 74 23 91 31 59 5 38 38 36Z" stroke="#ffe780" stroke-width="3" stroke-linejoin="round"/>
  <path d="M50 32 55 47 72 51 55 55 50 72 45 55 28 51 45 47Z" fill="#fffde4"/>
</svg>`;

function celestialMarks(option:GrowthRun,rank:number) {
  if (!option.major) return '';
  const gate=option.kind==='deity'?`<div class="realm-gate">${astrolabe}${astrolabe}</div>`:'';
  return `${gate}<div class="rising-rank" aria-hidden="true">${Array.from({length:rank},(_,i)=>
    `<i style="--ordinal:${i};--arc:${Math.abs(i-(rank-1)/2)}">${option.kind==='deity'?star:'<b></b>'}</i>`).join('')}</div>`;
}

// Feedback is tied to the specific rendered transaction. Switching items, rerendering
// at another location or purchasing again invalidates only the old receipt.
export class GrowthEffect {
  private last?: {receipt:HTMLElement; at:number; major:boolean};
  private timer=0;

  clear() {
    if(this.timer) clearTimeout(this.timer);
    this.timer=0;
    this.last=undefined;
  }

  play(option:GrowthRun, rank:number, crossed:boolean) {
    const {gains}=option;
    const stage=document.querySelector('.exhibit');
    if(!stage) return;
    const major=option.major;
    const at=performance.now();
    const quiet=document.body.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
    const receipt=document.createElement('div');
    const power=gains.find(g=>g.label==='战力');
    const change=power?power.after-power.before:0;
    const delta=(change<0?'−':'+')+fmt(Math.abs(change));
    const chain=option.count>1;
    const levels=`${option.level} → ${option.target} 级`;
    const rankText=major?option.rewards[0]:'';
    const title=major?`${option.title} · ${rankText}`:`${option.title} · ${option.target} 级`;
    const single=option.party.before===option.party.after;
    const choose=option.kind==='deity'?['攻击','道法倍率','气血']:['主动倍率','被动'];
    const visible=choose.flatMap(label=>gains.filter(g=>g.label===label)).slice(0,2);
    const boost=visible.map(g=>{
      const v=g.after-g.before;
      return `<span>${g.label.replace('道法倍率','道法')} <b>+${g.percent?percent(v):fmt(v)}</b></span>`;
    }).join('');
    receipt.className=`growth-receipt ${major?'ascended':''} ${chain&&!crossed?'in-flow':''} rite-${option.kind==='deity'?'realm':'refine'}`;
    receipt.setAttribute('role','status');
    receipt.innerHTML=`${quiet?'':celestialMarks(option,rank)}
      <div class="reward-banner">
        ${headline(title)}
        <p>${single?`<span>${major?levels:'全阵不变'}</span>`:power?`${option.kind==='deity'?'单将':'战术指数'} <strong>${delta}</strong>`:''}</p>
        <div class="favor">${boost}</div>
      </div>
      ${quiet?'':Array.from({length:crossed?34:12},(_,i)=>
        `<i style="--angle:${i*137.51}deg;--reach:${.54+i%8*.06};--wait:${i%7*.027}s"></i>`).join('')}`;
    const detail=document.querySelector('.training');
    if(detail) {
      const line=document.createElement('details');
      line.className='growth-record';
      const result=option.party.after-option.party.before;
      line.innerHTML=`<summary>${chain?'连续'+option.count+'次':option.title} · ${levels}<strong>单卡 ${delta}</strong></summary>
        <p>${option.rewards.length?option.rewards.join(' · ')+'　':''}${result?'全阵 '+(result>0?'+':'')+fmt(result):'全阵不变'}</p>
        ${gainList(gains)}`;
      detail.querySelector('.caption')?.before(line);
    }
    // Both numbers are materialised now. Place them on the same local stage
    // so the short layout can stack intrinsic heights without a reflow read.
    const counter=stage.parentElement?.querySelector('.training-pulse');
    if(counter)receipt.prepend(counter);
    stage.append(receipt);
    this.last=quiet?undefined:{receipt,at,major:crossed};
    this.timer=window.setTimeout(()=>{ receipt.remove(); this.last=undefined; this.timer=0; },major?2860:2080);
  }

  intensity() {
    const last=this.last;
    if(!last?.receipt.isConnected)return 0;
    const t=(performance.now()-last.at)/(last.major?2040:870);
    return t<0||t>=1 ? 0 : Math.sin(t*Math.PI)**2*(last.major?1:.34);
  }

  illuminate(card: CardRenderItem) {
    const last=this.last;
    if (!last?.receipt.isConnected || card.disableLighting) return;
    const t=(performance.now()-last.at)/(last.major?1460:850);
    if(t<0 || t>=1) return;
    const pulse=Math.sin(t*Math.PI)**2;
    const up=pulse*(last.major?1:.46);
    const anticipation=Math.sin(Math.min(1,t*5)*Math.PI)**2;
    const scale=1+.068*up-.029*anticipation;
    card.w*=scale;
    card.h*=scale;
    card.y+=card.h*(.013*anticipation-.042*up);
    card.tiltX+=up*Math.sin(t*Math.PI*2)*.14;
    card.tiltY+=up*.08;
    card.activeGlow=up*.92;
    card.engraving=t;
  }
}
