import { deityAspect } from '../data/apotheosis';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../data/deities';
import { ALL_TREASURE_IDS, TREASURES, TREASURE_TIER_INFO } from '../data/treasures';
import { availableGrowth } from '../engine/growth';
import type { SaveSlotData, StageDef } from '../types';
import { cardPower } from '../engine/power';
import { squadSeal } from './powerDisplay';
import { fmt, jewel, icon, seal, alertDot, pedestal } from './insignia';
import { astrolabe, cloud, escapeHtml } from './ornament';
import './sanctum.css';

export type Showcase = { kind: 'deity' | 'treasure'; id: string };

export function showcaseLabel(show: Showcase,s:SaveSlotData) {
  const obj=show.kind==='treasure'?TREASURES[show.id]:DEITIES[show.id];
  const type='tier' in obj?TREASURE_TIER_INFO[obj.tier].name:deityAspect(obj.id,s.roster[obj.id]?.awakened).tier+'神将';
  return `<span>${type} · 战力 ${fmt(cardPower(s,show.kind,show.id).total)}</span><strong>${obj.name}</strong>`;
}

export function sanctum(s: SaveSlotData, stage: StageDef, show: Showcase) {
  const free=[...Object.values(s.freePacks),...Object.values(s.freeTreasurePacks)].reduce((a,b)=>a+b,0);
  const gods=Object.keys(s.roster);
  const treasures=Object.keys(s.treasures);
  const canGrow=gods.some(id=>availableGrowth(s,'deity',id).length);
  const canForge=treasures.some(id=>availableGrowth(s,'treasure',id).length);
  const first=s.totalBattles===0;
  return `<main class="title-stage interactive">
    <header>
      <button class="player-sign" data-open-modal="slots" aria-label="切换存档"><i>${icon('slots')}</i>
        <span>${escapeHtml(s.playerName)}<small>本地存档 ${s.slotIndex+1}</small></span></button>
      ${squadSeal(s)}
      <button class="quiet" data-open-modal="settings">${jewel('settings')}设置</button>
    </header>
    <section class="home-column">
      <div class="inscription">
        <div>${cloud}<span>洪荒神话</span>${cloud}</div>
        <h1 aria-label="封神录"><span>封</span><span>神</span><span>录</span>${seal('天命')}</h1>
      </div>
      <div class="home-commands">
        <button class="imperial enter-world" data-nav="campaign">
          <span>${icon('campaign')}${first?'踏入洪荒':'继续征战'}</span>
          <small>${stage.chapter===6?`无尽 · 第 ${stage.stageNum} 重`:`${stage.id} · ${stage.name.split(' · ')[0]}`}</small>
        </button>
        <div class="home-links">
          <button data-nav="packs">${jewel('packs')}<b>寻仙</b><small>${free?`赠 ${free} 匣`:'启匣'}</small>${free ?alertDot('有赠礼'):''}</button>
          <button data-nav="roster">${jewel('roster')}<b>神将</b><small>${gods.length} / ${PLAYABLE_DEITY_IDS.length}</small>${canGrow?alertDot('可成长'):''}</button>
          <button data-nav="treasures">${jewel('treasures')}<b>灵宝</b><small>${treasures.length} / ${ALL_TREASURE_IDS.length}</small>${canForge?alertDot('可成长'):''}</button>
        </div>
        <p>${first?'初阵已备，布阵后即可观战。':`已破关 ${s.clearedStages.filter(id=>!id.startsWith('endless')).length} / 15　·　演武 ${s.totalBattles} 场`}</p>
      </div>
    </section>
    <section class="home-relic">
      <div class="exhibit">
        <div class="halo">${astrolabe}</div>
        <button id="showpiece-slot" data-show="open" title="查看图鉴" aria-label="查看展示卡详情"></button>
        ${pedestal}
      </div>
      <div class="showpiece-switch">
        <button class="quiet" data-show="previous" aria-label="上一件">${icon('back')}</button>
        <button id="title-showcase-label" data-show="open">${showcaseLabel(show,s)}</button>
        <button class="quiet" data-show="next" aria-label="下一件">${icon('back')}</button>
      </div>
    </section>
  </main>`;
}
