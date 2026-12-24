import { PowerDigits } from './powerDigits';
import { DEITIES } from '../data/deities';
import { SECRET_SCROLLS } from '../data/scrolls';
import { TREASURES } from '../data/treasures';
import type { GrowthOption } from '../engine/growth';
import { cardPower, formationPower } from '../engine/power';
import type { SaveSlotData } from '../types';
import { fmt, icon } from './insignia';
import { astrolabe, escapeHtml } from './ornament';
import './powerDisplay.css';

const signed=(v:number)=>v===0?'持平':(v>0?'+':'−')+fmt(Math.abs(v));

export function powerMark(value:number) {
  return `<span class="rating"><i class="dragon-gem" aria-hidden="true"></i><span class="sr-label">战力 </span>${fmt(value)}</span>`;
}

export function squadSeal(s:SaveSlotData) {
  const v=fmt(formationPower(s).total);
  return `<button class="squad-seal" data-open-modal="power" aria-label="全阵战力 ${v}，查看明细">
    <i class="dragon-gem" aria-hidden="true"></i><span>全阵战力</span><strong data-squad-total>${v}</strong></button>`;
}

export function powerCompare(before:number,after:number,unchanged='持平') {
  const delta=after-before;
  return `<div class="power-compare">
    <span>全阵</span><del>${fmt(before)}</del><i>→</i><b>${fmt(after)}</b>
    <em class="${delta===0?'':delta>0?'positive':'negative'}">${delta?signed(delta):unchanged}</em>
  </div>`;
}

export function partyPreview(current:SaveSlotData,draft:SaveSlotData) {
  return powerCompare(formationPower(current).total,formationPower(draft).total);
}

export function powerLedger(s:SaveSlotData) {
  const p=formationPower(s);
  const contributions:[string,number][]=[
    ['神将本体',p.deities],['灵宝被动',p.treasures],['战术牌库',p.deck],['阵营羁绊',p.bonds],['道统共鸣',p.resonance],
  ];
  const deck=[
    ...s.formation.flatMap(id=>id?[{id,name:DEITIES[id].exclusive.skill.name,category:'deity' as const}]:[]),
    ...s.equippedTreasures.flatMap(id=>id?[{id,name:TREASURES[id].activeName,category:'treasure' as const}]:[]),
    ...s.deckScrolls.map(id=>({id,name:SECRET_SCROLLS[id].name,category:'scroll' as const})),
  ];
  const idle=s.equippedTreasures.flatMap(id=>{
    if(!id)return [];
    const def=TREASURES[id];
    const group=def.passiveKey==='array_fortify'?'array':def.passiveKey==='guardian_empower'?'guardian':null;
    return group && !s.deckScrolls.some(sc=>SECRET_SCROLLS[sc].category===group)
      ? [`${def.name} · 未携带${group==='array'?'阵法':'护法'}，被动未计入。`]:[];
  });
  return `<div class="power-ledger">
    <div class="power-overview"><div class="dragon-gem"></div><strong>${fmt(p.total)}</strong></div>
    <div class="rating-parts">${contributions.map(([name,value],i)=>`<div style="--share:${100*value/(p.total||1)}%">
      ${icon((['roster','treasures','scroll','spark','star'] as const)[i])}${name}<b>${fmt(value)}</b><i></i></div>`).join('')}</div>
    <h3>战术牌库 · ${deck.length} 张 <b>${fmt(p.deck)}</b></h3>
    <div class="power-deck">${deck.map(c=>`<div><small>${{deity:'专属',treasure:'宝术',scroll:'秘卷'}[c.category]}</small>${c.name}<b>${fmt(cardPower(s,c.category,c.id).tactic)}</b></div>`).join('')}</div>
    ${idle.map(v=>`<p class="notice">${v}</p>`).join('')}
    <p>神将与灵宝的单卡战力含随身牌。全阵按本体、被动与牌库分开计入，每张牌只算一次。</p>
    <p>战力供构筑参考。站位、克制与出牌时机都能扭转战局。</p></div>`;
}

type Track={key:string;at:number;value:number;target:number;origin:number;end:number};
interface Context {
  save:SaveSlotData;
  settings:{reducedMotion:boolean};
  sound:{playPower(up:boolean,major:boolean,milestone:boolean):void};
  showToast(message:string):void;
}

/** A burst always belongs to an accepted edit. No effects for previews, page
 * mounts or loading a save. A second buy retargets the live counter, so the
 * number never snaps forward, scrolls back or queues blocking reveals. */
export class PowerDisplay {
  private totals=new WeakMap<SaveSlotData,number>();
  private last?:Track;
  private card?:Track;
  private pulse?:HTMLElement;
  private frame=0;
  private timeout=0;

  clear(){
    cancelAnimationFrame(this.frame);
    clearTimeout(this.timeout);
    this.pulse?.remove();
    this.last=this.card=this.pulse=undefined;
  }

  private next(key:string,a:number,b:number,time:number,duration:number,old?:Track):Track {
    const contiguous=old && old.key===key && old.target===a && time<old.end+130 &&
      Math.sign(b-a)===Math.sign(old.target-old.origin);
    return {key,at:time,value:contiguous?old.value:a,origin:contiguous?old.origin:a,target:b,end:time+duration};
  }

  change(host:Context,before:number,after:number,reason:string,quote?:GrowthOption) {
    const single=before===after;
    const card=quote?.gains.find(g=>g.label==='战力');
    if(single&&!card){
      this.clear();
      host.showToast(reason+' · 全阵战力持平');
      return;
    }
    const a=single?card!.before:before,b=single?card!.after:after;
    const key=quote?quote.kind+'/'+quote.id:'party';
    const previousBest=Math.max(this.totals.get(host.save)??0,before);
    this.totals.set(host.save,Math.max(previousBest,after));
    const threshold=Math.floor(after/10000)*10000;
    const milestone=threshold>previousBest;
    const major=!!quote?.major||milestone||Math.abs(b-a)>.15*Math.max(a,1);
    const up=b>a;
    const quiet=host.settings.reducedMotion||matchMedia('(prefers-reduced-motion:reduce)').matches;
    const landing=major?810:450;
    const now=performance.now();
    const track=this.next(single?key:'party',a,b,now,landing,this.last);
    const detail=card?this.next(key,card.before,card.after,now,landing,this.card):undefined;
    this.clear();
    this.last=track;
    this.card=detail;
    const delta=b-track.origin;
    const caption=milestone?`全阵突破 ${threshold/10000} 万`:single?'单卡战力':'全阵战力';
    const title=single?reason+' · 全阵不变':reason;
    const el=document.createElement('aside');
    el.className=`power-rise ${up?'up':'down'}${major?' high':''}${milestone?' summit':''}${quiet?' still':''}${quote?' training-pulse':''}`;
    el.style.setProperty('--land',landing+'ms');
    el.setAttribute('role','status');
    el.innerHTML=`<span class="sr-label">${escapeHtml(title)} · ${caption} ${fmt(b)}，${signed(delta)}</span>
      <div class="power-veil" aria-hidden="true">
        <div class="power-emblem">${major&&!quiet?astrolabe:''}<i class="dragon-gem"></i></div>
        <div class="power-ink">
          <header>${caption}<small>${escapeHtml(title)}</small></header>
          <div class="power-digits"><strong></strong><em>${signed(delta)}</em></div>
        </div>
      </div>
      ${quiet?'':`<i class="power-lens"></i><div class="power-dust">${Array.from({length:major?24:10},(_,i)=>
        `<i style="--x:${((i%2?1:-1)*(.25+i%11*.065)).toFixed(2)};--y:${((i*179%121)-60)/100};--d:${i%6*24}ms"></i>`).join('')}</div>`}`;
    const parent=document.querySelector(quote?'.collection .display-stage':'#ui-layer');
    if(!parent)return;
    this.pulse=el;
    parent.append(el);
    if (!quiet) host.sound.playPower(up,major,milestone);
    const counter=el.querySelector('strong')!;
    const all=Array.from(document.querySelectorAll<HTMLElement>('[data-squad-total]'));
    const personal=Array.from(document.querySelectorAll<HTMLElement>('[data-power]'));
    const start=track.value;
    const local=detail?.value??0;
    const drums=quiet?null:new PowerDigits(counter,start,b);
    const roll=(t:number)=>{
      if(!el.isConnected||this.pulse!==el)return;
      const progress=quiet?1:Math.max(0,Math.min(1,(t-now)/(track.end-track.at)));
      const f=1-(1-progress)**3*(1+2.3*progress);
      const n=Math.round(start+(b-start)*f);
      const label=drums?.at(f)??fmt(n);
      if(!drums)counter.textContent=label;
      if(n!==track.value||progress===0||quiet){
        if(!single)for(const h of all)h.textContent=label;
        track.value=n;
      }
      if(detail) {
        const next=Math.round(local+(detail.target-local)*f);
        if(detail.value!==next||!progress)for(const h of personal)h.textContent=fmt(next);
        detail.value=next;
      }
      if(progress<1)this.frame=requestAnimationFrame(roll);
    };
    roll(now);
    this.timeout=window.setTimeout(()=>el.remove(),quiet?1430:major?2240:1510);
  }
}
