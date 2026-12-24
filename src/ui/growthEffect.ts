import type { Gain, GrowthOption } from '../engine/growth';
import type { CardRenderItem } from '../render/glEngine';
import { fmt, headline, icon, percent } from './insignia';
import { astrolabe } from './ornament';
import './growthEffect.css';

export function gainList(gains: Gain[]) {
  return `<div class="gain-list">${gains.map(g => {
    const f = g.percent ? percent : fmt;
    return `<span>${g.label} <del>${f(g.before)}</del> → <strong>${f(g.after)}</strong></span>`;
  }).join('')}</div>`;
}

function celestialMarks(option:GrowthOption,rank:number) {
  if (!option.major) return '';
  const gate=option.kind==='deity'?`<div class="realm-gate">${astrolabe}${astrolabe}</div>`:'';
  return `${gate}<div class="rising-rank" aria-hidden="true">${Array.from({length:rank},(_,i)=>
    `<i style="--ordinal:${i};--arc:${Math.abs(i-(rank-1)/2)}">${option.kind==='deity'?icon('star'):'<b></b>'}</i>`).join('')}</div>`;
}

// Feedback is tied to the specific rendered transaction. Switching items, rerendering
// at another location or purchasing again invalidates only the old receipt.
export class GrowthEffect {
  private last?: {receipt:HTMLElement; at:number; major:boolean};
  play(option:GrowthOption, rank:number, gains:Gain[]) {
    const stage=document.querySelector('.exhibit');
    if(!stage) return;
    const major=option.major;
    const at=performance.now();
    const quiet=document.body.classList.contains('calm');
    const receipt=document.createElement('div');
    const power=gains.find(g=>g.label==='战力');
    const delta=power?fmt(power.after-power.before):'';
    receipt.className=`growth-receipt ${major?'ascended':''} rite-${option.kind==='deity'?'realm':'refine'}`;
    receipt.setAttribute('role','status');
    const title=`${option.title} · ${major&&option.rewards.length?option.rewards[0]:option.target+' 级'}`;
    receipt.innerHTML=`${quiet?'':celestialMarks(option,rank)}
      <div class="reward-banner">
        ${headline(title)}
        ${power?`<p>战力 <strong>+${delta}</strong></p>`:''}
        ${gainList(gains.filter(g=>g!==power))}
      </div>
      ${quiet?'':Array.from({length:major?34:12},(_,i)=>
        `<i style="--angle:${i*137.51}deg;--reach:${.54+i%8*.06};--wait:${i%7*.027}s"></i>`).join('')}`;
    const detail=document.querySelector('.training');
    if(detail) {
      const line=document.createElement('section');
      line.className='growth-record';
      line.innerHTML=`<h4>本次${option.title} · 已生效</h4>${gainList(gains)}`;
      detail.querySelector('.estimate')?.after(line);
    }
    stage.append(receipt);
    this.last=quiet?undefined:{receipt,at,major};
    const count=document.querySelector<HTMLElement>('[data-power]');
    if (count && power && !quiet) {
      const tick = (now: number) => {
        if (!count.isConnected || !receipt.isConnected) return;
        const remaining=Math.min(1,Math.max(0,1-(now-at-(major?190:35))/(major?770:435)));
        count.textContent=fmt(Math.round(power.after-(power.after-power.before)*remaining**3));
        if (remaining>0) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    setTimeout(()=>receipt.remove(),major?2860:2080);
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
