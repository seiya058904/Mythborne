import { DEITIES } from '../data/deities';
import { PACK_TIERS } from '../data/packs';
import { TREASURE_PACK_TIERS } from '../data/treasures';
import { accessibleStages } from '../engine/campaignPlan';
import { availableGrowth,growthOptions } from '../engine/growth';
import { getLevelCap } from '../engine/progression';
import type { ClaimedRewardSummary } from '../engine/saveManager';
import type { GlEngine } from '../render/glEngine';
import type { BattleSummaryReport, SaveSlotData, StageDef } from '../types';
import { prizeList } from './campaign';
import { portrait } from './catalogue';
import { alertDot,corners,fmt,icon,seal } from './insignia';
import { astrolabe,cloud } from './ornament';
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
export function followingStage(s:SaveSlotData,stage:StageDef) {
  const path=accessibleStages(s);
  if (stage.chapter===6) return path.at(-1)!;
  // On a replay of 5-3 continue at the active endless floor.
  const next=path[path.findIndex(v=>v.id===stage.id)+1];
  return !next||next.chapter===6 ? path.at(-1)! : next;
}

function advice(s:SaveSlotData,stage:StageDef,r:BattleSummaryReport) {
  const dead=r.unitReports.filter(u=>!u.alive);
  const capped=r.unitReports.find(u=>{
    const card=s.roster[u.deityId];
    return card && card.level>=getLevelCap(card.realm) && card.realm<4;
  });
  let hint=stage.tacticalTip;
  if(r.rounds>=25&&r.unitReports.some(u=>u.alive)) hint='战至回合上限，可用破甲和连携提高输出，换下一名守御或辅助神将。';
  else if(r.unitReports.length<5) hint='还有空余的上阵名额，补齐五名神将后再来挑战。';
  const items=dead.length?dead:r.unitReports;
  const growth=capped||items.find(u=>availableGrowth(s,'deity',u.deityId).length);
  const ability=growth && growthOptions(s,'deity',growth.deityId).find(o=>capped?o.key==='realm':!o.reason);
  return `<h3>整军再战</h3><p>${hint}</p>
    ${growth&&ability?`<button class="plain next-lesson" data-result-hero="${growth.deityId}" data-lesson-key="${ability.key}">
      ${ability.reason?'':alertDot('可成长')}${growth.name} · ${ability.title} ${ability.reason||'›'}</button>`:''}
    <button class="quiet" data-result-tab="deck">${icon('scroll')}调整战术牌库</button>`;
}

function prizeSummary(r:ClaimedRewardSummary,s:SaveSlotData) {
  if(r.alreadyClaimed) return '<p>奖励已领取</p>';
  return `<h3>${r.firstClear?'首通奖励':'战利品'}<small>已入库</small></h3>
    ${prizeList(r)}
    <div class="special-loot">
      ${r.bonusPack?`<button data-result-gift="deity">${icon('packs')}${PACK_TIERS[r.bonusPack].name} ×1　启封 ›</button>`:''}
      ${r.bonusTreasurePack?`<button data-result-gift="treasure">${icon('treasures')}${TREASURE_PACK_TIERS[r.bonusTreasurePack].name} ×1　启匣 ›</button>`:''}
      ${r.unlockedScrollNames?.length?`<button data-result-tab="deck">${icon('scroll')}解锁 ${r.unlockedScrollNames.join('、')}　查看牌库 ›</button>`:''}
      ${r.leveledUpIds?.length?`<p>${r.leveledUpIds.map(id=>`${DEITIES[id].name}升至 ${s.roster[id].level} 级`).join('、')}</p>`:''}
    </div>`;
}

export function settlement(s:SaveSlotData,gl:GlEngine,stage:StageDef,result:Result) {
  const {report:r,reward}=result;
  const won=r.winner==='player';
  const next=followingStage(s,stage);
  const {rows,totals,peaks}=contributions(r);
  const counts=[['出牌',r.cardsPlayed],['专属',r.exclusivesPlayed],['灵宝',r.treasuresActivated],['立阵',r.arraysDeployed],
    ['护法',r.guardiansTriggered],['连携',r.reactionsTriggered]];
  const label=stage.chapter===6?`无尽 ${stage.stageNum} 重`:stage.id;
  const journey=next.chapter===6?`无尽 ${next.stageNum} 重`:next.id;
  return `<main class="settlement interactive ${won?'won':'lost'}" data-score="dealt">
    <div class="outcome-frame" tabindex="-1" aria-label="本局战报">
      <section class="outcome-intro">
        <div class="war-verdict">
          ${astrolabe}
          <div>${cloud}<h1>${won?'大捷':'惜败'}</h1>${seal('封神')}${cloud}</div>
          <h2>${label} · ${stage.name}</h2>
          <span>第 ${r.rounds} 轮　·　${r.unitReports.filter(u=>u.alive).length} / ${r.unitReports.length} 名神将在阵</span>
        </div>
        <section class="outcome-rewards lacquer">${corners}
          ${won&&reward?prizeSummary(reward,s):advice(s,stage,r)}
        </section>
      </section>
      <section class="war-ledger lacquer">${corners}
        <header><h2>演武战报</h2><small>点选神将可查看成长</small></header>
        <div class="round-facts">${counts.map(([k,n])=>`<span>${k} <b>${n}</b></span>`).join('')}</div>
        <div class="metric-selector">${keys.map(k=>`<button class="measure ${k}" aria-pressed="${k==='dealt'}" data-measure="${k}">
          ${headings[k]}<strong>${fmt(totals[k])}</strong></button>`).join('')}</div>
        <div class="war-rows" data-scroll="results" tabindex="0">${rows.map((f,i)=>{
          const u=r.unitReports[i],id=u?.deityId;
          const hasAction=id&&availableGrowth(s,'deity',id).length;
          const item=id&&s.roster[id];
          const xp=id&&reward?.experience?.[id];
          const capped=item&&item.realm<4&&item.level>=getLevelCap(item.realm);
          const name=u?u.name:'战术牌';
          const bars=keys.map(k=>`<span class="measure score ${k}" data-value="${k}">
            <i><i style="--p:${peaks[k]?f[k]/peaks[k]:0}"></i></i>
            <strong>${fmt(f[k])}</strong></span>`).join('');
          const sub=u?`${u.alive?`余血 ${u.hpPct}%`:'离场'}${xp?` · 经验 +${fmt(xp)}`:capped?' · 待突破':''}`:'灵宝与秘卷';
          const row=`<span class="ledger-art">${id?portrait(gl,'deity',id):icon('scroll')}${hasAction?alertDot('可成长'):''}</span>
            <span class="unit-outcome"><b>${name}</b><small>${sub}</small></span>${bars}`;
          return u?`<button class="war-row" data-result-hero="${id}" data-lesson-key="${capped?'realm':''}">${row}</button>`:
            `<div class="war-row card-outcome">${row}</div>`;
        }).join('')}</div>
        <p class="ledger-note">${keys.map(k=>`<span data-value="${k}">${notes[k]}</span>`).join('')}</p>
      </section>
    </div>
    <footer>
      <button class="plain" data-result-tab="formation">返回布阵</button>
      <button class="${won?'plain':'imperial'}" id="btn-retry-battle">${icon('campaign')}原阵再战</button>
      ${won?`<button class="imperial" data-result-next="${next.id}">下一关　${journey}</button>`:''}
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
