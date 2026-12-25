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
import './settlement.css';

export type Result = {
  report: BattleSummaryReport;
  reward?: ClaimedRewardSummary;
  winner:'player'|'enemy';
  rounds:number;
};

const headings={dealt:'伤害',taken:'承伤',healed:'治疗',shielded:'护盾'};
type Metric=keyof typeof headings;
const keys=Object.keys(headings) as Metric[];
const notes:Record<Metric,string>={
  dealt:'计入打破的护盾，扣除溢出伤害。',taken:'包含护盾代为承受的伤害。',
  healed:'只统计实际恢复的气血。',shielded:'统计实际获得的护盾，不含超出上限的部分。',
};
type Figure=Pick<BattleSummaryReport['unitReports'][number],'dealt'|'taken'|'healed'|'shielded'>;
export function contributions(report:BattleSummaryReport) {
  const byCards:Figure={dealt:report.cardDamage??0,healed:report.cardHealing??0,shielded:report.cardShielding??0,taken:0};
  const rows=[...report.unitReports,byCards];
  const totals={dealt:0,taken:0,healed:0,shielded:0};
  const peaks={...totals};
  for(const row of rows) for (const k of keys) {
    totals[k]+=row[k];
    peaks[k]=Math.max(row[k],peaks[k]);
  }
  return {rows,totals,peaks};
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
function heroLink(s:SaveSlotData,id:string) {
  const action=availableGrowth(s,'deity',id)[0];
  const label=action?'可'+action:'查看成长';
  return {
    action,label,dot:action?alertDot(label):'',
    attrs:`data-result-hero="${id}"${action==='证道'?' data-result-rite':''}`,
  };
}

function advice(s:SaveSlotData,stage:StageDef,r:BattleSummaryReport) {
  const dead=r.unitReports.filter(u=>!u.alive);
  const timeout=r.rounds>=25&&r.unitReports.some(u=>u.alive);
  let hint=stage.tacticalTip;
  if(timeout) {
    const tower=stage.chapter===6 && stage.enemies.some(v=>v.isBoss && v.deityId==='boss_lijing');
    const combo=['array_wuxing','art_divine_focus'];
    if(tower && !combo.every(id=>s.unlockedScrolls.includes(id))) {
      hint='用破阵玄光锥先破阵，再以多段攻击削去护盾。通关 3-3 和 5-3 可得增伤秘卷。';
    } else if(tower && combo.every(id=>s.deckScrolls.includes(id))) {
      hint='五行造化阵与兵主加持已在牌库，可减少守御神将，让强攻和五行连携破盾。';
    }
    hint='战至回合上限。'+hint;
  } else if(r.unitReports.length<MAX_HEROES) hint='阵中还有空位，可上阵更多神将再战。';
  const growth=[...dead,...r.unitReports.filter(u=>u.alive)]
    .map(u=>({name:u.name,...heroLink(s,u.deityId)})).find(g=>g.action);
  return `<h3>整军再战</h3><p>${hint}</p>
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

function ledger(s:SaveSlotData,gl:GlEngine,r:BattleSummaryReport) {
  const {rows,totals,peaks}=contributions(r);
  const counts=[['出牌',r.cardsPlayed],['专属',r.exclusivesPlayed],['灵宝',r.treasuresActivated],['立阵',r.arraysDeployed],
    ['护法',r.guardiansTriggered],['连携',r.reactionsTriggered]];
  return `<section class="war-ledger" aria-label="演武战报">
    <i class="war-binding" aria-hidden="true"><i></i></i>
    <header><h2>演武战报</h2><span>全阵战力 ${powerMark(formationPower(s).total)}</span></header>
    <div class="war-sheet">
      <div class="round-facts">${counts.map(([k,n])=>`<span>${k} <b>${n}</b></span>`).join('')}</div>
      <div class="metric-selector" role="group" aria-label="切换统计">${keys.map(k=>`<button class="measure ${k}" aria-pressed="${k==='dealt'}" data-measure="${k}"${totals[k]>=100000?' data-wide':''}>
        <i aria-hidden="true"></i>${headings[k]}<strong>${fmt(totals[k])}</strong></button>`).join('')}</div>
      <div class="war-rows" data-scroll="results">${rows.map((f,i)=>{
        const u=r.unitReports[i],id=u?.deityId;
        const bars=keys.map(k=>{
          const value=f[k], total=totals[k];
          const lead=value>0&&value===peaks[k];
          return `<span class="measure score ${k}" data-value="${k}"${lead?' data-peak':''}${value>=100000?' data-wide':''}>
            <i aria-hidden="true"><i style="--p:${total?value/total:0}"></i></i><strong>${fmt(value)}</strong>
            ${value?`<em>${lead?'<span>最高</span>':''}占 ${escapeHtml(contributionShare(value,total))}</em>`:''}</span>`;
        }).join('');
        if(!u)return `<div class="war-row card-outcome">
          <span class="ledger-art">${jewel('scroll')}</span><span class="unit-outcome"><b>战术牌</b><small>灵宝与秘卷</small></span>${bars}</div>`;
        const health=u.alive?`余血 ${u.hpPct?u.hpPct+'%':'&lt;1%'}`:'离场';
        const link=heroLink(s,id);
        return `<button class="war-row" ${link.attrs} title="${u.name} · ${link.label}">
          <span class="ledger-art">${portrait(gl,'deity',id,'card',s.roster[id]?.awakened)}${link.dot}</span>
          <span class="unit-outcome"><b>${u.name}</b><small>${health}</small>${powerMark(cardPower(s,'deity',id).total)}</span>
          ${bars}<span class="row-chevron" aria-hidden="true">›</span></button>`;
      }).join('')}</div>
      <p class="ledger-note">${keys.map(k=>`<span data-value="${k}">${notes[k]}</span>`).join('')}<span>点选神将查看成长</span></p>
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
  const verdict=won?'大捷':'惜败';
  return `<main class="settlement interactive ${won?'won':'lost'}" data-score="dealt">
    <div class="outcome-frame" tabindex="-1" aria-label="${stage.name} · ${verdict} · 本局战报">
      <section class="outcome-intro">
        <div class="war-verdict">
          <div class="verdict-crown" aria-hidden="true"><i></i>${Array.from({length:10},(_,i)=>`<b style="--ray:${(i*36)-18}deg;--wait:${285+i%3*61}ms"></b>`).join('')}</div>
          <h1>${verdict}${seal(won&&reward?.firstClear?'首胜':'封神')}</h1>
          <h2>${label}</h2>
          <span>第 ${r.rounds} 轮　·　${survived} / ${r.unitReports.length} 名神将在阵</span>
          <button data-result-jump="ledger" aria-label="查看演武战报">看战报 ↓</button>
        </div>
        <section class="outcome-rewards" style="--land-x:${((stage.chapter-1)%3)*50}%;--land-y:${stage.chapter>3?100:0}%">
          ${won&&reward?prizeSummary(s,gl,reward):advice(s,stage,r)}
        </section>
      </section>
      ${ledger(s,gl,r)}
    </div>
    <footer>
      <button class="plain" data-result-tab="formation">${icon('roster')}返回布阵</button>
      <button class="${won?'plain':'imperial'}" id="btn-retry-battle">${won?icon('campaign'):''}原阵再战</button>
      ${won?`<button class="imperial" data-result-next="${next.id}">下一关 ${journey}</button>`:''}
    </footer>
  </main>`;
}

export function selectMetric(root:HTMLElement,key:string) {
  if(!keys.includes(key as Metric))return;
  root.dataset.score=key;
  for(const b of root.querySelectorAll<HTMLElement>('[data-measure]')){
    b.setAttribute('aria-pressed',String(b.dataset.measure===key));
  }
}
