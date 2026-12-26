import { MAX_HEROES } from '../engine/limits';
import { PACK_TIERS } from '../data/packs';
import { TREASURE_PACK_TIERS } from '../data/treasures';
import { accessibleStages } from '../engine/campaignPlan';
import { availableGrowth } from '../engine/growth';
import { cardPower,formationPower } from '../engine/power';
import { slotIssue,type ClaimedRewardSummary } from '../engine/saveManager';
import type { GlEngine } from '../render/glEngine';
import type { BattleSummaryReport, SaveSlotData, StageDef } from '../types';
import { cardName,portrait } from './catalogue';
import { alertDot,fmt,icon,jewel,seal } from './insignia';
import { powerMark } from './powerDisplay';
import { escapeHtml } from './ornament';
import { vistaStyle } from './landscapes';
import './settlement.css';

export type Result = {
  report: BattleSummaryReport;
  reward?: ClaimedRewardSummary;
  winner:'player'|'enemy';
  rounds:number;
};

const headings={dealt:'伤害',taken:'承伤',healed:'治疗',shielded:'施盾',assist:'增伤',guarded:'挡伤',control:'控场'};
const symbols={dealt:'campaign',taken:'roster',healed:'heart',shielded:'shield',assist:'spark',guarded:'treasures',control:'target'} as const;
type Metric=keyof typeof headings;
const keys=Object.keys(headings) as Metric[];
const notes:Record<Metric,string>={
  dealt:'计入打破的护盾，扣除溢出伤害。',taken:'包含护盾代为承受的伤害。',
  healed:'只统计实际恢复的气血。',shielded:'累计施加的护盾，扣除超出上限的部分。',
  assist:'使队友额外打出的估算伤害（已计入队友总伤害）。',
  guarded:'神将施加的护盾实际吸收的伤害。',
  control:'成功净化、驱散、控场与削怒的生效次数。',
};
type Figure=Pick<BattleSummaryReport['unitReports'][number],Metric>;
export function contributions(report:BattleSummaryReport) {
  const byCards:Figure={dealt:report.cardDamage??0,healed:report.cardHealing??0,shielded:report.cardShielding??0,taken:0};
  const rows=[...report.unitReports,byCards];
  // Older reports did not attribute support. Missing measurements are not zeroes.
  const metrics=keys.filter(k=>rows.some(row=>row[k]!==undefined));
  const totals:Figure={dealt:0,taken:0,healed:0,shielded:0};
  const peaks={...totals};
  for(const row of rows) for (const k of metrics) {
    const value=row[k]??0;
    totals[k]=(totals[k]??0)+value;
    peaks[k]=Math.max(value,peaks[k]??0);
  }
  return {rows,totals,peaks,metrics};
}

/** Round shares without labelling a nonzero contribution as zero, or a near-solo as 100%. */
export function contributionShare(value:number,total:number) {
  if (!value||!total) return '';
  if (value===total) return '100%';
  const share=value*100/total;
  if (share<1) return '<1%';
  return share>99?'>99%':Math.round(share)+'%';
}
export function followingStage(s:SaveSlotData,stage:StageDef) {
  const path=accessibleStages(s);
  if (stage.chapter===6) return path.at(-1)!;
  // On a replay of 5-3 continue at the active endless floor.
  const next=path[path.findIndex(v=>v.id===stage.id)+1];
  return !next||next.chapter===6 ? path.at(-1)! : next;
}

/** The shortcut and each ledger row must name the action actually available. */
type HeroLink = { action: string | undefined; label: string; dot: string; attrs: string };
function heroLink(s:SaveSlotData,id:string,cache?:Map<string,HeroLink>):HeroLink {
  const cached=cache?.get(id);
  if(cached) return cached;
  const action=availableGrowth(s,'deity',id)[0];
  const label=action?'可'+action:'查看成长';
  const entry={
    action,label,dot:action?alertDot(label):'',
    attrs:`data-result-hero="${id}"${action==='证道'?' data-result-rite':''}`,
  };
  cache?.set(id,entry);
  return entry;
}

function advice(s:SaveSlotData,stage:StageDef,r:BattleSummaryReport,links:Map<string,HeroLink>,reserves:number,timeout:boolean) {
  const dead=r.unitReports.filter(u=>!u.alive);
  let hint=stage.tacticalTip;
  if(timeout) {
    const tower=stage.chapter===6 && stage.enemies.some(v=>v.isBoss && v.deityId==='boss_lijing');
    const combo=['array_wuxing','art_divine_focus'];
    if(tower && !combo.every(id=>s.unlockedScrolls.includes(id))) {
      hint='用破阵玄光锥先破阵，再以多段攻击削去护盾。通关 3-3 和 5-3 可得增伤秘卷。';
    } else if(tower && combo.every(id=>s.deckScrolls.includes(id))) {
      hint='五行造化阵与兵主加持已在牌库，可减少守御神将，让强攻和五行连携破盾。';
    }
    hint='已达 25 轮演武上限。'+hint;
  } else if(reserves>0) hint=`点下方「补充阵容」，可从候补再选 ${reserves} 名神将上阵。`;
  const growth=[...dead,...r.unitReports.filter(u=>u.alive)]
    .map(u=>({name:u.name,...heroLink(s,u.deityId,links)})).find(g=>g.action);
  return `<h3>${timeout?'演武时尽':reserves?'增援前线':'整军再战'}</h3><p>${hint}</p>
    <div class="regroup">${growth?`<button ${growth.attrs}>
      ${growth.dot}${growth.action} · ${growth.name} <b>›</b></button>`:''}
      <button data-result-tab="deck">${jewel('scroll')}调整牌库 <b>›</b></button></div>`;
}

function prizeSummary(s:SaveSlotData,gl:GlEngine,r:ClaimedRewardSummary) {
  if(r.alreadyClaimed) return '<p>奖励已领取</p>';
  const warning=slotIssue(s.slotIndex);
  const coin=(id:'gold'|'jade',name:string)=>{
    const gain='+'+fmt(r[id]),owned=fmt(s[id]);
    return `<div class="bounty ${id}">
      ${jewel(id)}<span>${name}</span>
      <div class="loot-value"><strong style="--digits:${gain.length}">${gain}</strong></div>
      <small>现有 <bdi style="--digits:${owned.length}">${owned}</bdi></small></div>`;
  };
  const id=r.companion;
  const heading=id?`<button data-result-companion="${id}">
      ${portrait(gl,'deity',id,'card',s.roster[id]?.awakened)}
      <span><strong>${cardName('deity',id)}</strong>
        <small>${r.duplicate?`重复 · ${fmt(r.duplicate)} <span>修为已计入</span>`:'首通新获神将'}</small></span>
      <b>${r.duplicate?'详情':'查看并上阵'} ›</b></button>`:
    `<h3>${r.firstClear?'首通奖励':'战利品'}${!warning?`<small>${icon('check')}已入库</small>`:''}</h3>`;
  return `${heading}
    <div class="spoils">${coin('gold','修为')}${coin('jade','灵玉')}</div>
    <div class="special-loot">
      ${r.source?`<button data-result-source><i class="dao-gem"></i><span>鸿蒙道源 ×${r.source}</span><b>证道 ›</b></button>`:''}
      ${r.bonusPack?`<button data-result-gift="deity">${jewel('packs')}<span>${PACK_TIERS[r.bonusPack].name} ×1</span><b>启封 ›</b></button>`:''}
      ${r.bonusTreasurePack?`<button data-result-gift="treasure">${jewel('treasures')}<span>${TREASURE_PACK_TIERS[r.bonusTreasurePack].name} ×1</span><b>启匣 ›</b></button>`:''}
      ${(r.unlockedScrollIds??[]).map(id=>`<button data-result-scroll="${id}">${portrait(gl,'scroll',id)}
        <span>解锁 ${cardName('scroll',id)}</span><b>查看 ›</b></button>`).join('')}
    </div>`;
}

function ledger(s:SaveSlotData,gl:GlEngine,r:BattleSummaryReport,links:Map<string,HeroLink>) {
  const {rows,totals,peaks,metrics}=contributions(r);
  const party=formationPower(s);
  const heroPowers=new Map<string,number>();
  const getHeroPower=(id:string)=>{
    let v=heroPowers.get(id);
    if(v===undefined){ v=cardPower(s,'deity',id).total; heroPowers.set(id,v); }
    return v;
  };
  const counts=[['出牌',r.cardsPlayed],['专属',r.exclusivesPlayed],['灵宝',r.treasuresActivated],['立阵',r.arraysDeployed],
    ['护法',r.guardiansTriggered],['连携',r.reactionsTriggered]];
  const leadText=(key:Metric)=>{
    const peak=peaks[key]??0;
    if(!peak) return `本局无${headings[key]}`;
    const leaders=rows.flatMap((row,i)=>row[key]===peak?[r.unitReports[i]?.name??'战术牌']:[]);
    const name=leaders.length>2?`${leaders[0]}等`:leaders.join('、');
    const share=contributionShare(peak,totals[key]??0);
    return `${escapeHtml(name)}${leaders.length>1?'并列 · 各':' · '}占 ${escapeHtml(share)}`;
  };
  return `<section class="war-ledger" aria-label="演武战报">
    <i class="war-binding" aria-hidden="true"><i></i></i>
    <header><h2>演武战报</h2><span>全阵战力 ${powerMark(party.total)}</span></header>
    <div class="war-sheet">
      <div class="round-facts">${counts.map(([k,n])=>`<span>${k} <b>${n}</b></span>`).join('')}</div>
      <div class="metric-selector" role="group" aria-label="切换统计" style="--metrics:${metrics.length}">${metrics.map(k=>{
        const value=fmt(totals[k]??0);
        return `<button class="measure ${k}" aria-pressed="${k==='dealt'}" data-measure="${k}" title="${notes[k]}"${value.length>=7?' data-wide':''}>
          <span>${icon(symbols[k])}${headings[k]}</span><strong style="--digits:${value.length}">${value}</strong></button>`;
      }).join('')}</div>
      <div class="ledger-note" aria-live="polite">${metrics.map(k=>`<div class="measure ${k}" data-value="${k}"><strong>${leadText(k)}</strong><span>${notes[k]}</span></div>`).join('')}</div>
      <div class="war-rows" data-scroll="results">${rows.map((f,i)=>{
        const u=r.unitReports[i],id=u?.deityId;
        const bars=metrics.map(k=>{
          if(!u&&f[k]===undefined)return `<span class="hero-metric" data-value="${k}">仅统计神将</span>`;
          const value=f[k]??0, total=totals[k]??0;
          const lead=value>0&&value===peaks[k];
          return `<span class="measure score ${k}" data-value="${k}"${lead?' data-peak':''}${value>=100000?' data-wide':''}>
            <i aria-hidden="true"><i style="--p:${total?value/total:0}"></i></i><strong>${fmt(value)}</strong>
            ${value?`<em>${lead?'<span>最高</span>':''}占 ${escapeHtml(contributionShare(value,total))}</em>`:''}</span>`;
        }).join('');
        if(!u)return `<div class="war-row card-outcome">
          <span class="ledger-art">${jewel('scroll')}</span><span class="unit-outcome"><b>战术牌</b><small>灵宝与秘卷</small></span>${bars}</div>`;
        const health=u.alive?`余血 ${u.hpPct?u.hpPct+'%':'&lt;1%'}`:'离场';
        const link=heroLink(s,id,links);
        return `<button class="war-row" ${link.attrs} title="${u.name} · ${link.label}">
          <span class="ledger-art">${portrait(gl,'deity',id,'card',s.roster[id]?.awakened)}${link.dot}</span>
          <span class="unit-outcome"><b>${u.name}</b><small>${health}</small>${powerMark(getHeroPower(id))}</span>
          ${bars}<span class="row-chevron" aria-hidden="true">›</span></button>`;
      }).join('')}</div>
    </div>
  </section>`;
}

export function settlement(s:SaveSlotData,gl:GlEngine,stage:StageDef,result:Result) {
  const {report:r,reward}=result;
  const won=r.winner==='player';
  const next=followingStage(s,stage);
  const label=stage.chapter===6?stage.name:`${stage.id} · ${stage.name}`;
  const journey=next.chapter===6?`无尽 ${next.stageNum} 重`:next.id;
  const survived=r.unitReports.filter(u=>u.alive).length;
  const reserves=Math.max(0,Math.min(MAX_HEROES,Object.keys(s.roster).length)-r.unitReports.length);
  const timeout=r.rounds>=25&&survived>0;
  const reinforce=!won&&reserves>0&&!timeout;
  const verdict=won?'大捷':'惜败';
  const links=new Map<string,HeroLink>();
  return `<main class="settlement interactive ${won?'won':'lost'}" data-score="dealt">
    <i class="verdict-vista" aria-hidden="true" style="${vistaStyle(won?'boss_lijing':'boss_aobing')}"></i>
    <div class="outcome-frame" tabindex="-1" aria-label="${stage.name} · ${verdict} · 本局战报">
      <section class="outcome-intro">
        <div class="war-verdict">
          <div class="verdict-crown" aria-hidden="true"><i></i>${Array.from({length:10},(_,i)=>`<b style="--ray:${(i*36)-18}deg;--wait:${285+i%3*61}ms"></b>`).join('')}</div>
          <h1>
            <svg class="verdict-plaque" aria-hidden="true" viewBox="0 0 460 112" fill="none" stroke="currentColor">
              <path fill="var(--lacquer-ink)" stroke-width="2" d="M3 56 41 22H75L93 8H367L385 22H419L457 56 419 90H385L367 104H93L75 90H41Z"/>
              <path d="M17 56 46 28H80L97 14H363L380 28H414L443 56 414 84H380L363 98H97L80 84H46Z"/>
              ${['','translate(460 0) scale(-1 1)'].map(t=>`<g transform="${t}" stroke-width="2">
                <path d="M31 56H51C72 56 66 36 56 42 51 45 56 51 59 47M45 63H76C92 63 85 43 74 49 67 53 72 60 77 56M70 70H84L94 60H112"/>
                <path fill="currentColor" d="M91 52l5-5 5 5-5 5z"/>
              </g>`).join('')}
            </svg>${verdict}${seal(won&&reward?.firstClear?'首胜':'封神')}</h1>
          <h2>${label}</h2>
          <span>第 ${r.rounds} 轮　·　${survived} / ${r.unitReports.length} 名神将在阵</span>
          <button data-result-jump="ledger" aria-label="查看演武战报">看战报 ↓</button>
        </div>
        <section class="outcome-rewards" style="--land-x:${((stage.chapter-1)%3)*50}%;--land-y:${stage.chapter>3?100:0}%">
          ${won&&reward?prizeSummary(s,gl,reward):advice(s,stage,r,links,reserves,timeout)}
        </section>
      </section>
      ${ledger(s,gl,r,links)}
    </div>
    <footer>
      <button class="${reinforce?'imperial':'plain'}" data-result-tab="formation">${reinforce?'补充阵容':icon('roster')+'返回布阵'}</button>
      <button class="${won||reinforce?'plain':'imperial'}" id="btn-retry-battle">${won?icon('campaign'):''}原阵再战</button>
      ${won?`<button class="imperial" data-result-next="${next.id}">下一关 ${journey}</button>`:''}
    </footer>
  </main>`;
}

export function selectMetric(root:HTMLElement,key:string) {
  if(!keys.includes(key as Metric)||!root.querySelector(`[data-measure="${key}"]`))return;
  root.dataset.score=key;
  for(const b of root.querySelectorAll<HTMLElement>('[data-measure]')){
    b.setAttribute('aria-pressed',String(b.dataset.measure===key));
  }
}
