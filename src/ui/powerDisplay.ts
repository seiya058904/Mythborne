import { joinGrowth, type GrowthRun } from './growthRun';
import { PowerDigits } from './powerDigits';
import { DEITIES } from '../data/deities';
import { SECRET_SCROLLS, SCROLL_CATEGORY_INFO } from '../data/scrolls';
import { computeSynergies } from '../engine/battleSummaryHelpers';
import { cardName, portrait } from './catalogue';
import type { GlEngine } from '../render/glEngine';
import { computeResonance, TREASURES } from '../data/treasures';
import type { GrowthOption } from '../engine/growth';
import { cardPower, formationPower } from '../engine/power';
import { assess } from '../engine/skillValue';
import type { SaveSlotData } from '../types';
import { fmt, jewel } from './insignia';
import { astrolabe, escapeHtml } from './ornament';
import { formatSkillText } from './richText';
import './powerDisplay.css';

export const POWER_AXES = [
  { key: 'strike', label: '攻势', color: '#ffa679', note: '直接伤害、暴击、灼烧与破盾' },
  { key: 'guard', label: '生存', color: '#f2c779', note: '气血、防御、自疗、自盾与嘲讽' },
  { key: 'aid', label: '援护', color: '#79eed2', note: '治疗、护盾、净化、复活与增益' },
  { key: 'control', label: '控场', color: '#dabaff', note: '眩晕、封法、破甲、驱散与削怒' },
  { key: 'cycle', label: '周转', color: '#84cfff', note: '回怒、提速与五行衔接' },
] as const;

export function deityPowerAxes(s: SaveSlotData, id: string) {
  const { profile, total } = assess(s.roster[id] ?? { id, level: 1, stars: 1, skillLv: 1, realm: 0 });
  const axes=POWER_AXES.map(axis=>{
    const value=profile[axis.key], pct=100*value/(total||1);
    const share=value && pct<1?'不足 1%':`占 ${Math.round(pct)}%`;
    let note:string=axis.note;
    if(axis.key==='strike'&&!value) note=id==='nuwa'
      ?'女娲不直接攻击，攻击力增强治疗与护盾。'
      :'招式不造成伤害，治疗与护盾计入援护。';
    if(axis.key==='aid'&&id==='nuwa')note='治疗、护盾、造化、补天契与复活';
    return {...axis,note,value,pct,share};
  });
  const active=profile.strike===0?axes[0]:axes.reduce((a,b)=>a.value>=b.value?a:b);
  return `<div class="contributions" role="group" aria-label="单将五维战力构成">
    <header>战力构成<small>点按各项查看</small></header>
    <div aria-hidden="true">${axes.map(a=>`<i style="width:${a.pct}%;--pigment:${a.color}"></i>`).join('')}</div>
    ${axes.map(a=>`<button data-axis="${a.key}" aria-pressed="${a===active}" style="--pigment:${a.color}">${a.label}<b>${fmt(a.value)}</b></button>`).join('')}
    <div class="axis-notes" aria-live="polite">${axes.map(a=>`<p class="axis-note" data-explain="${a.key}" style="--pigment:${a.color}" ${a===active?'':'hidden'}><strong>${a.label}${a.share}</strong>${a.note}</p>`).join('')}</div>
  </div>`;
}

function formatLinkName(name: string): string {
  if (name.startsWith('代吞 · ')) return '八戒同列净厄 · ' + name.slice('代吞 · '.length);
  if (name === '后排 · 神射') return '后羿后排神射';
  return name;
}

const signed=(v:number)=>v===0?'持平':(v>0?'+':'−')+fmt(Math.abs(v));

export function powerMark(value:number) {
  return `<span class="rating"><i class="dragon-gem" aria-hidden="true"></i><span class="sr-label">战力 </span>${fmt(value)}</span>`;
}

export function squadSeal(s:SaveSlotData) {
  const v=fmt(formationPower(s).total);
  return `<button class="squad-seal" data-open-modal="power" aria-label="全阵战力 ${v}，查看明细">
    <i class="dragon-gem" aria-hidden="true"></i><span>全阵战力</span><strong data-squad-total>${v}</strong></button>`;
}

export function powerCompare(before:number,after:number,unchanged='持平',changeLabel='') {
  const delta=after-before;
  return `<div class="power-compare">
    ${changeLabel?`<span>预计全阵战力</span><small>${changeLabel}</small>`:'<span>全阵</span>'}
    <div class="power-pair"><del>${fmt(before)}</del><i>→</i><b>${fmt(after)}</b></div>
    <em class="${delta===0?'':delta>0?'positive':'negative'}">${delta?signed(delta):unchanged}</em>
  </div>`;
}

export function partyPreview(current:SaveSlotData,draft:SaveSlotData) {
  return powerCompare(formationPower(current).total,formationPower(draft).total);
}

export function powerLedger(s:SaveSlotData,gl:GlEngine) {
  const p=formationPower(s);
  const contributions:[string,number,string][]=[
    ['神将本体',p.deities,'上阵神将的基础属性、被动与普攻/绝技实力（不含专属牌）'],
    ['灵宝被动',p.treasures,'已装备灵宝的常驻被动加成（阵法/护法专精需带对应秘卷）'],
    ['战术牌库',p.deck,'专属牌、宝术牌与秘卷合计的出牌战术价值'],
    ['羁绊联动',p.bonds,'阵营羁绊、前后排站位配合与五行反应联动'],
    ['道统共鸣',p.resonance,'灵宝道途搭配带来的全队共鸣属性加成'],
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
      ? [`${def.name} · 未携带${group==='array'?'阵法':'护法'}秘卷，其被动暂未计入（可在出征页调整秘卷）。`]:[];
  });
  const tags=computeSynergies(s.formation.filter((c):c is string=>!!c)).filter(v=>v.tier);
  const columns=['#eaaa3b','#69dfc3','#c792e8','#fe7864','#66b5fc'];
  const parts=contributions.map(([name,v,tip],i)=>({
    name,v,tip,color:columns[i],share:(100*v/(p.total||1)),
  }));
  let start=0;
  const segments=!p.total?'#907a4d 0% 100%':parts.map(({share,color})=>{
    const previous=start;
    start+=share;
    return `${color} ${previous}% ${start}%`;
  }).join(',');
  const resonance=computeResonance(s.equippedTreasures);
  const linkRows=[...(p.faction?[{name:'阵营羁绊',score:p.faction}]:[]),...p.links];
  return `<div class="power-ledger">
    <section class="power-source">
      <div class="power-overview">
        <div class="power-wheel" style="--segments:${segments}"><i class="dragon-gem"></i></div>
        <div><small>全阵预估</small><strong>${fmt(p.total)}</strong></div>
      </div>
      <div class="rating-parts">${parts.map(({name,v,tip,color,share},i)=>`<div style="--share:${share}%;--key:${color}" title="${tip}">
        ${i<3?jewel((['roster','treasures','scroll'] as const)[i]):'<i class="miniature"></i>'}
        <span>${name}</span><b>${fmt(v)}</b><i class="balance-line"></i></div>`).join('')}</div>
      <details class="link-ledger"><summary>查看全阵战力来源与占比</summary>
        ${parts.map(({name,tip,share})=>`<div><span>${name}</span><b>${share>0&&share<.1?'不足 0.1%':fmt(Math.round(share*10)/10)+'%'}</b></div>
          <small>${tip}</small>`).join('')}
        <p class="power-axis-note">在神将详情中点按攻势、生存、援护、控场或周转，可查看各项占比。</p>
      </details>
      ${p.bonds?`<details class="link-ledger"><summary>查看站位与招式联动（${linkRows.length} 项生效）</summary>
        ${linkRows.map(link=>
          `<div><span>${escapeHtml(formatLinkName(link.name))}</span><b>+${fmt(link.score)}</b></div>`).join('')}
        <small>${formatSkillText('同类五行联动仅计最强组合，实战效果取决于前后排站位与出手顺序。', { scaled: false })}</small></details>`:''}
      <div class="graces"><p>${tags.map(v=>`<b>${v.name} · ${v.count} 人</b>`).join('')||'尚未结成阵营羁绊'}</p>
        <p>${formatSkillText(resonance.summary, { scaled: false })}</p></div>
      ${idle.map(v=>`<p class="notice">${v}</p>`).join('')}
    </section>
    <section class="tactics-account">
      <h3>战术牌库 <small>${deck.length} 张</small> <b>${fmt(p.deck)}</b></h3>
      <div class="power-deck">${deck.map(({id,name,category})=>{
        const owner=category==='scroll'?SCROLL_CATEGORY_INFO[SECRET_SCROLLS[id].category].name:cardName(category,id);
        return `<div class="from-${category}">
          <span class="source-face">${portrait(gl,category,id,'relic',category==='deity'&&s.roster[id]?.awakened)}</span>
          <span><small>${owner}${category==='deity'?' · 专属牌':category==='treasure'?' · 宝术牌':''}</small>${name}</span>
          <b>${fmt(cardPower(s,category,id).tactic)}</b></div>`;
      }).join('')}</div>
      <p>神将专属牌与灵宝主动牌计入单卡战力。汇总全阵时统一归入「战术牌库」，不会重复计算。</p>
    </section>
  </div>`;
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
  private receipt?:GrowthRun;
  private badge=0;
  private frame=0;
  private timeout=0;

  clear(){
    cancelAnimationFrame(this.frame);
    clearTimeout(this.timeout);
    this.pulse?.remove();
    this.last=this.card=this.pulse=undefined;
    this.receipt=undefined;
    this.badge=0;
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
    const now=performance.now();
    const prior=this.card&&now<this.card.end+130?this.receipt:undefined;
    const run=quote?joinGrowth(quote,prior):undefined;
    const combined=!!run && run.count>1;
    const reached=threshold>previousBest;
    const badge=reached?threshold:combined?this.badge:0;
    const milestone=!!badge;
    const major=!!run?.major||milestone||Math.abs(b-a)>.15*Math.max(a,1);
    const up=b>a;
    const quiet=host.settings.reducedMotion||matchMedia('(prefers-reduced-motion:reduce)').matches;
    const landing=major?810:450;
    const track=this.next(single?key:'party/'+key,a,b,now,landing,!quote||combined?this.last:undefined);
    const detail=card?this.next(key,card.before,card.after,now,landing,combined?this.card:undefined):undefined;
    this.clear();
    this.last=track;
    this.card=detail;
    this.receipt=run;
    this.badge=badge;
    const delta=b-track.origin;
    const caption=milestone?`全阵突破 ${badge/10000} 万`:single?'单卡战力':'全阵战力';
    const title=single?(quote?.kind==='deity'?'未上阵':'未装备')+' · 全阵不变':
      run?.major&&quote&&!quote.major?reason.replace(quote.title,run.title):reason;
    const el=document.createElement('aside');
    el.className=`power-rise ${up?'up':'down'}${major?' high':''}${milestone?' summit':''}${quiet?' still':''}${quote?' training-pulse':''}${combined&&!reached&&!quote?.major?' continuous':''}`;
    el.style.setProperty('--land',landing+'ms');
    el.setAttribute('role','status');
    el.innerHTML=`<span class="sr-label">${escapeHtml(title)} · ${caption} ${fmt(b)}，${signed(delta)}</span>
      <div class="power-veil" aria-hidden="true">
        <div class="power-emblem">${major&&!quiet?astrolabe:''}<i class="dragon-gem"></i></div>
        <div class="power-ink">
          <header>${milestone?`全阵突破 <span>${badge/10000} 万</span>`:caption}<small>${escapeHtml(title)}</small></header>
          <div class="power-digits"><strong></strong><em>${signed(delta)}</em></div>
        </div>
      </div>
      ${quiet?'':`<i class="power-lens"></i><div class="power-dust">${Array.from({length:major?24:10},(_,i)=>
        `<i style="--x:${((i%2?1:-1)*(.25+i%11*.065)).toFixed(2)};--y:${((i*179%121)-60)/100};--d:${i%6*24}ms"></i>`).join('')}</div>`}`;
    const parent=document.querySelector(quote?'.collection .display-stage':'#ui-layer');
    if(!parent)return;
    this.pulse=el;
    parent.append(el);
    if (!quiet) host.sound.playPower(up,!!quote?.major||reached||(!quote&&major),reached);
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
    return run;
  }
}
