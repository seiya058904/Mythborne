import { vistaStyle } from './landscapes';
import { vaultCover } from './vault';
import { assetUrl } from '../assets';
import { CHAPTER_INFO } from '../data/campaign';
import { DEITIES, DEITY_PATH_INFO, ELEMENT_INFO, FACTION_INFO } from '../data/deities';
import { PACK_TIERS } from '../data/packs';
import { SCROLL_CATEGORY_INFO, SECRET_SCROLLS } from '../data/scrolls';
import { computeResonance, TREASURES, TREASURE_PACK_TIERS } from '../data/treasures';
import { firstSource } from '../engine/saveManager';
import { accessibleStages, nextStage, stagePrizes, suggestFormation } from '../engine/campaignPlan';
import { MAX_DECK, MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from '../engine/limits';
import { computeSynergies, openingHandSize } from '../engine/battleEngine';
import { applyLineup, canUndoLineup, propose, undoLineup, slotNames, slotsOf, type Collection } from '../engine/loadout';
import { partyPreview, powerMark, squadSeal } from './powerDisplay';
import { cardPower, formationPower } from '../engine/power';
import { applyPreset, saveCurrentAsPreset, saveSlot } from '../engine/saveManager';
import type { GlEngine } from '../render/glEngine';
import type { SaveSlotData, StageDef } from '../types';
import type { MythborneApp } from './app';
import { kindLabel, cardName, deckCost, entry, lineupSummary, portrait, roleName } from './catalogue';
import { scrollPairs } from './scrollPairs';
import { alertDot, corners, fmt, headline, icon, jewel, seal, token } from './insignia';
import { astrolabe, escapeHtml as esc } from './ornament';
import './campaign.css';
import './pavilion.css';

type Pane = 'route'|'squad'|'enemy';
type Section = 'formation'|'deck'|'synergy'|'presets';
const sectionName = { formation:'布阵', deck:'牌库', synergy:'共鸣', presets:'预设' };
const screens = { deity:'roster', treasure:'treasures', scroll:'scrolls' } as const;
export const prizeValues = { gold:'修为', jade:'灵玉' };
export function prizeList(r: Record<keyof typeof prizeValues,number>) {
  return `<div class="spoils">${(Object.keys(prizeValues) as (keyof typeof prizeValues)[]).map(k=>
    `<span title="${prizeValues[k]}">${token(k)}<em>${prizeValues[k]}</em><b>${fmt(r[k])}</b></span>`).join('')}</div>`;
}
export function chapterBackdrop(stage: StageDef) {
  const base = `./assets/scenes/${stage.scene}`;
  return `--vista:url('${assetUrl(base+'_mid.png')}'),url('${assetUrl(base+'_far.png')}')`;
}
function actionButton(k: Collection, slot: number) {
  return `data-pick="${k}" data-pick-slot="${slot}"`;
}
function mapLevel(stage: StageDef) {
  const values=stage.enemies.map(v=>v.level);
  const lo=Math.min(...values),hi=Math.max(...values);
  return lo===hi ? `敌军 ${lo} 级` : `敌军 ${lo}–${hi} 级`;
}

export class CampaignView {
  public backdrop: StageDef['scene']='east_sea';
  private selection = '';
  public tab: Section = 'formation';
  private pane: Pane = 'squad';
  private scout = -1;
  private pending: { id:string; overwrite:boolean }|null = null;
  private proposal: Array<string|null>|null = null;
  private presetName = '';
  private reserveOpen = false;
  private reserveId = '';
  private scrollSlot = -1;
  private scrollFilter = '';
  private scrollChoice = '';

  private closeScrollPicker() {
    this.scrollSlot = -1;
    this.scrollFilter = this.scrollChoice = '';
  }

  private undoButton(s: SaveSlotData) {
    return canUndoLineup(s) ? '<button class="quiet undo-lineup" data-plan="undo" aria-label="撤销上次调整">撤销</button>' : '';
  }

  reset(s: SaveSlotData) {
    this.reserveOpen=false; this.reserveId='';
    this.closeScrollPicker();
    this.selection = nextStage(s).id;
    this.tab='formation';
    this.pane='squad';
    this.pending=null;
    this.presetName='';
    this.proposal=null;
    this.scout=-1;
  }
  select(id: string) {
    this.reserveOpen=false; this.reserveId='';
    this.closeScrollPicker();
    this.selection=id;
    this.scout=-1;
    this.pending=null;
    this.proposal=null;
  }
  prepare(id:string,tab:Section) {
    this.select(id);
    this.tab=tab;
    this.pane='squad';
  }
  current(s:SaveSlotData) {
    return accessibleStages(s).find(st=>st.id===this.selection) ?? nextStage(s);
  }

  private route(s: SaveSlotData, stage: StageDef) {
    const stages=accessibleStages(s);
    const inChapter=stages.filter(st=>st.chapter===stage.chapter);
    const info=CHAPTER_INFO[stage.chapter] || { title:'混沌无尽试炼', subtitle:'周而复始 · 五境轮转' };
    return `<aside class="route-map" style="--wash-x:${((stage.chapter-1)%3)*50}%;--wash-y:${stage.chapter>3?100:0}%">
      <div class="hanging-scroll" aria-hidden="true"></div>
      <div data-scroll="route" class="route-content">
        <header>${headline('山河志')}<span>${s.clearedStages.filter(id=>!id.startsWith('endless')).length} / 15</span></header>
        <div class="journey">
          ${['东海','火焰山','南天门','诛仙阵','太虚','无尽'].map((v,i)=>{
            const ch=stages.filter(st=>st.chapter===i+1);
            const complete=ch.length && ch.every(st=>s.clearedStages.includes(st.id));
            return `<button data-select-ch="${i+1}" aria-pressed="${i+1===stage.chapter}" ${ch.length?'':'disabled title="通关 5-3 解锁"'}>
              ${!ch.length?icon('lock'):complete?icon('check'):''}${v}</button>`;
          }).join('')}
        </div>
        <div class="itinerary">
          <div class="landscape-wash" aria-hidden="true"><i></i><i></i><i></i></div>
          <h3>${info.title}</h3><p>${info.subtitle}</p>
          <div class="trail">
          ${inChapter.length>1?`<svg viewBox="0 0 100 300" preserveAspectRatio="none" class="pilgrimage" aria-hidden="true">
            <path d="M 25 50 C 94 83,94 117,40 150 S 0 215,25 250"/></svg>`:''}
          ${inChapter.map(st=>{
            const done = s.clearedStages.includes(st.id), boss=st.enemies.some(e=>e.isBoss);
            return `<button data-select-stage="${st.id}" aria-pressed="${stage.id===st.id}">
              <span class="pinpoint">${stage.id===st.id?jewel('campaign'):''}${done?icon('check'):boss?icon('campaign'):st.stageNum}</span>
              <span><strong>${st.chapter===6?`第 ${st.stageNum} 重天`:st.name.split(' · ')[0]}</strong>
                <small>${mapLevel(st)} · ${done?'已通关':'未首通'}</small></span>
              ${boss?seal('首领'):''}
            </button>`;
          }).join('')}</div>
        </div>
        <div class="waymark"><h4>${jewel('scroll')} 行军要诀</h4><p>${stage.tacticalTip}</p>
          ${stages.length===15?'<small>通关 5-3 开启无尽</small>':''}</div>
      </div>
    </aside>`;
  }

  private field(s: SaveSlotData, gl: GlEngine, draft=false) {
    const selected=!draft && this.reserveOpen && this.reserveId;
    const before=selected?formationPower(s).total:0;
    return `<div class="squad-field ${draft?'draft':''} ${selected?'choosing':''}">
      <div class="war-compass" aria-hidden="true">${astrolabe}</div>
      ${s.formation.map((id,i)=>{
      const pos = slotNames.deity[i];
      const d=id?DEITIES[id]:null;
      const o=id?entry(s,'deity',id):null;
      const plan=selected && propose(s,'deity',i,selected);
      const delta=plan && plan.ok ? formationPower(plan.draft).total-before : null;
      const rating=delta===null ? (o?powerMark(o.power):'') :
        `<span class="rating ${delta>=0?'gain':'loss'}">全阵 ${delta>0?'+':''}${fmt(delta)}</span>`;
      const empty = '上阵';
      return `<button data-form-slot="${i}" ${draft?'disabled':actionButton('deity',i)} class="fighter ${o?'':'vacant'}"
          style="--tier:${o?.color||'#c4a165'}" aria-label="${pos} ${d?.name||empty}">
        ${o && d?`<div class="commander"><div class="war-portrait">${o.awakened?`<i class="fief" style="${vistaStyle(o.id)}"></i>`: ''}${portrait(gl,'deity',o.id,'card',o.awakened)}</div>
          <span class="level-mark">${o.level}级</span>
          <span class="element-mark" style="--element:${ELEMENT_INFO[d.element].color}">${ELEMENT_INFO[d.element].name}</span>
          ${o.upgrades.length && !draft?alertDot(`可${o.upgrades.join('、')}`):''}</div>
          <div class="hero-name"><b>${o.name}</b><small>${pos}·${o.role}</small></div>${rating}` :
          `<div class="commander">${astrolabe}${icon('plus')}</div>${selected?`<b>${pos}</b>`:`<b>${empty}</b><small>${pos}</small>`}${rating}`}
      </button>`;
    }).join('')}</div>`;
  }

  private reserves(s: SaveSlotData, gl: GlEngine) {
    const candidates=Object.keys(s.roster).filter(id=>!s.formation.includes(id))
      .map(id=>entry(s,'deity',id)).sort((a,b)=>b.power-a.power);
    const tip=this.reserveId ? `${cardName('deity',this.reserveId)} · 轻点阵位上阵，再点头像取消` :
      candidates.length ? '拖入阵位，或点选候补查看战力变化' : '暂无候补，可在寻仙或首通时获得神将';
    return `<section class="reserves"><p class="command-tip" aria-live="polite">${tip}</p>
      <div class="reserve-list" data-scroll="reserves">${candidates.map(o=>
        `<button data-reserve="${o.id}" aria-pressed="${this.reserveId===o.id}" style="--tier:${o.color}">
          <i>${portrait(gl,'deity',o.id,'card',o.awakened)}</i>
          <span><b>${o.name}</b><small>${o.role} · ${o.level}级</small></span>
        </button>`).join('')}</div></section>`;
  }

  private formation(s: SaveSlotData, gl: GlEngine) {
    if (this.proposal) {
      const draft = {...s,formation:this.proposal};
      return `<div class="arrange-heading"><h3>推荐站位</h3><span>仅调整神将</span></div>
        ${this.field(draft,gl,true)}
        <div class="proposal">${partyPreview(s,draft)}<p>原 · ${lineupSummary(s,'deity')}</p><strong>新 · ${lineupSummary(draft,'deity')}</strong>
          <p>前排优先抵挡敌方主力，后排保留辅助与输出。</p></div>
        <div class="pair"><button class="plain" data-plan="cancel">取消</button><button class="imperial" data-plan="adopt">采用阵容</button></div>`;
    }
    if(this.reserveId && s.formation.includes(this.reserveId)) this.reserveId='';
    const count=s.formation.filter(Boolean).length;
    const res=computeResonance(s.equippedTreasures);
    return `<div class="arrange-heading"><h3>神将 <small>${count} / ${MAX_HEROES}</small></h3>
      ${squadSeal(s)}${this.undoButton(s)}
      <button class="plain" data-plan="reserves" aria-expanded="${this.reserveOpen}">${this.reserveOpen?'收起':'候补'}</button>
      <button class="plain" id="btn-auto-form" data-plan="suggest">推荐阵容</button></div>
      ${this.reserveOpen?this.reserves(s,gl):''}
      ${this.field(s,gl)}
      <div class="arrange-heading"><h3>灵宝 <small>${s.equippedTreasures.filter(Boolean).length} / ${MAX_RELICS}</small></h3>
        <span class="command-tip">点按更换 · 拖动换位</span>
        <button class="quiet attunement" data-camp-tab="synergy">${res.title.split(' · ')[0]} ›</button></div>
      <div class="relic-rack">${slotsOf(s,'treasure').map((id,i)=>{
        const o=id?entry(s,'treasure',id):null;
        return `<button ${actionButton('treasure',i)} aria-label="灵宝${i+1} ${o?.name||'空位'}" style="--tier:${o?.color||'#b98452'}">
          ${o?`<div class="relic-stand">${portrait(gl,'treasure',o.id,'relic')}</div><div class="relic-caption"><b style="--letters:${o.name.length}">${o.name}</b>
            <small>${o.group.slice(0,2)} · ${o.level}级</small>${powerMark(o.power)}</div>${o.upgrades.length?alertDot(o.upgrades.join('、')):''}`:
            `<div class="relic-stand vacant">${icon('plus')}</div><b>装备灵宝</b>`}</button>`;
      }).join('')}</div>`;
  }

  private deck(s: SaveSlotData, gl: GlEngine) {
    const deck=deckCost(s);
    if (this.scrollSlot >= 0) return this.scrollPicker(s,gl);
    return `<div class="arrange-heading"><h3>战术牌 <small>${deck.size} / ${MAX_DECK}</small></h3><span>牌库战力 <strong>${fmt(formationPower(s).deck)}</strong></span>${this.undoButton(s)}</div>
      <p class="command-tip">起手 ${Math.min(deck.size,openingHandSize(deck.size))} 张 · 均耗 ${deck.average} 灵力 · 低费 ${deck.cheap} 张</p>
      ${(['scroll','deity','treasure'] as const).map((k,i)=>`<section class="card-row" data-kind="${k}">
        <h4>${['自选秘卷','神将专属','灵宝主动'][i]}${k==='scroll'?`<small>${s.deckScrolls.length} / ${MAX_SCROLLS}</small><button class="plain" data-edit-scroll="${s.deckScrolls.length<MAX_SCROLLS?s.deckScrolls.length:0}">更换秘卷</button>`:'<small>随'+kindLabel[k]+'入库</small>'}</h4>
        <div class="scroll-rack">${slotsOf(s,k).map((id,slot)=>{
          if (!id) return k==='scroll'?`<button data-edit-scroll="${slot}">${icon('plus')} 选择秘卷</button>`:'';
          const d=DEITIES[id], t=TREASURES[id], sc=SECRET_SCROLLS[id];
          const tint=k==='scroll'?SCROLL_CATEGORY_INFO[sc.category].color:k==='deity'?ELEMENT_INFO[d.element].color:DEITY_PATH_INFO[t.path].color;
          const card=k==='deity'?d.exclusive:k==='treasure'?t.active:sc;
          const title=k==='deity'?d.exclusive.skill.name:k==='treasure'?t.activeName:sc.name;
          const source=k==='scroll'?SCROLL_CATEGORY_INFO[sc.category].shortName:cardName(k,id);
          return `<button ${actionButton(k,slot)} style="--tint:${tint}">
            <span class="binding">${portrait(gl,k,id,'relic',s.roster[id]?.awakened)}</span><div>
            <b>${title}</b><small>${source} · ${card.reusable?'循环':'消耗'}</small>${powerMark(cardPower(s,k,id).tactic)}
            </div><em aria-label="${card.cost} 灵力">${card.cost}</em></button>`;
        }).join('')}</div></section>`).join('')}
      <p class="command-tip">循环牌进入弃牌堆，消耗牌本场移出。专属牌取代本轮自动行动并保留怒气。</p>`;
  }

  private scrollPicker(s: SaveSlotData, gl: GlEngine) {
    const slot = this.scrollSlot;
    const slots = slotsOf(s,'scroll');
    const old = slots[slot];
    const choice = this.scrollChoice;
    const plan = propose(s,'scroll',slot,choice || null);
    const card = SECRET_SCROLLS[choice];
    const paired = (id:string) => scrollPairs(id).find(p=>slots.some((v,i)=>v===p.id && i!==slot));
    const cards = s.unlockedScrolls.filter(id=>!slots.includes(id) &&
      (!this.scrollFilter || SECRET_SCROLLS[id].category===this.scrollFilter));
    const summary = plan.ok ? deckCost(plan.draft) : deckCost(s);
    const pair = card && paired(choice);
    return `<div class="scroll-picker">
      <div class="arrange-heading"><h3>更换秘卷</h3>
        <button class="quiet" ${actionButton('scroll',slot)}>查看全册 ›</button>
        <button class="plain" data-plan="close-scroll">返回牌库</button>
      </div>
      <div class="scroll-slots" aria-label="点选秘卷或拖动互换">${slots.map((id,i)=>`<button data-edit-scroll="${i}" aria-pressed="${i===slot}">
        ${id?portrait(gl,'scroll',id):icon('plus')}<b>${cardName('scroll',id)}</b></button>`).join('')}</div>
      <div class="scroll-filters">${['',...Object.keys(SCROLL_CATEGORY_INFO)].map(c=>
        `<button data-school="${c}" aria-pressed="${c===this.scrollFilter}">${c ? SCROLL_CATEGORY_INFO[c as keyof typeof SCROLL_CATEGORY_INFO].shortName : '全部'}</button>`).join('')}</div>
      <div class="scroll-rack" data-scroll="candidates-${this.scrollFilter}">${cards.map(id=>{
        const sc=SECRET_SCROLLS[id], cat=SCROLL_CATEGORY_INFO[sc.category];
        return `<button data-learn="${id}" aria-pressed="${id===choice}" style="--tint:${cat.color}">
          <span class="binding">${portrait(gl,'scroll',id)}</span>
          <span><b>${sc.name}</b><small>${cat.shortName} · ${sc.reusable?'循环':'消耗'}${paired(id)?' · 可联动':''}</small></span>
          <em aria-label="${sc.cost} 灵力">${sc.cost}</em></button>`;
      }).join('')||'<p>暂无可换秘卷，可在全册查看解锁方式。</p>'}</div>
      <div class="scroll-confirm" aria-live="polite">
        ${card&&plan.ok?`<b>${cardName('scroll',old)} → ${card.name} · 均耗 ${summary.average} 灵力</b>
          <p>${card.shortTag}${pair?' · 配合'+SECRET_SCROLLS[pair.id].name:''}</p>${partyPreview(s,plan.draft)}`:
          `<p>${slotNames.scroll[slot]} · ${old?cardName('scroll',old):'空位'}，点选下方秘卷替换，拖动上方秘卷互换。</p>`}
        <div class="pair">${old?'<button class="quiet" data-plan="remove-scroll">移出</button>':''}
          ${card?`<button class="plain" data-details="${choice}">效果详情</button>`:''}
          <button class="imperial" data-plan="commit-scroll" ${card&&plan.ok?'':'disabled'}>${old?'确认更换':'加入牌库'}</button>
        </div>
      </div>
    </div>`;
  }

  private synergy(s: SaveSlotData,gl:GlEngine) {
    const res=computeResonance(s.equippedTreasures);
    const members=s.formation.filter((id):id is string=>!!id);
    const factions=computeSynergies(members);
    const portraits=(ids:string[])=>ids.map(id=>`<button ${actionButton('deity',s.formation.indexOf(id))} title="${DEITIES[id].name}">
      <i>${portrait(gl,'deity',id,'card',s.roster[id]?.awakened)}</i><span>${DEITIES[id].name}</span></button>`).join('');
    return `<div class="bond-list">
      <div class="resonance-crest">
        ${astrolabe}${s.equippedTreasures.map((id,i)=>
          `<button ${actionButton('treasure',i)} aria-label="${id?TREASURES[id].name:'选择灵宝'}">${id?portrait(gl,'treasure',id,'relic'):icon('plus')}</button>`).join('')}
        <h3>${res.title.replace(/ \([0-4]-[0-4]-[0-4]\)$/,'')}</h3>
      </div><p>${res.summary}</p>
      ${(['martial','immortal','mystic'] as const).map(k=>{
        const info=DEITY_PATH_INFO[k];
        const party=members.filter(id=>DEITIES[id].path===k);
        const active=res.counts[k]>0;
        return `<section style="--line:${info.color}">
          <h4>${info.name} <small>${res.counts[k]} 件灵宝</small></h4>
          <div class="companions">${portraits(party) || '<small>暂无本系神将上阵</small>'}</div>
          <p class="${active && party.length?'positive':''}">${active?res.perPathBonus[k].label:'未装备本系灵宝'}</p></section>`;
      }).join('')}
      <h3>阵营羁绊</h3>
      ${factions.map(f=>{
        const info=FACTION_INFO[f.faction];
        return `<section style="--line:${info.color}"><h4>${info.name} <small>${f.count} 人</small></h4>
          <div class="companions">${portraits(members.filter(id=>DEITIES[id].faction===f.faction))}</div>
          <p class="${f.tier?'positive':''}">${f.tier?icon('check'):''}${info.tier1Need} 人 · ${info.tier1Desc}</p>
          <p class="${f.tier>1?'positive':''}">${f.tier>1?icon('check'):''}${info.tier2Need} 人 · ${info.tier2Desc}</p></section>`;
      }).join('') || '<p>神将上阵后可触发同阵营羁绊。</p>'}
    </div>`;
  }

  private presets(s: SaveSlotData, gl:GlEngine) {
    const n=s.presets.length;
    const p=s.presets.find(v=>v.id===this.pending?.id);
    const overwriting=this.pending?.overwrite;
    if (p) {
      const draft={ ...s, formation:p.formation, deckScrolls:p.deckScrolls, equippedTreasures:p.treasures };
      return `<div class="preset-preview">
        <h3>${overwriting?'将覆盖':'将载入'} · ${esc(p.name)}</h3>
        ${overwriting?'':partyPreview(s,draft)}
        <p>${overwriting?'以下旧配置将被当前阵容替换。':'将一同替换站位、灵宝和秘卷。'}</p>
        ${this.field(draft,gl,true)}
        <p>灵宝 · ${p.treasures.map(id=>cardName('treasure',id)).join('、')}</p>
        <p>秘卷 · ${p.deckScrolls.map(id=>cardName('scroll',id)).join('、')||'无'}</p>
        <div class="pair"><button class="plain" data-plan="cancel">取消</button>
          <button class="imperial" data-plan="preset">${overwriting?'确认覆盖':'确认载入'}</button></div>
      </div>`;
    }
    return `<div class="presets">
      <h3>阵容预设 · ${n} / 5</h3><p>保存当前站位、灵宝和秘卷。成长进度由所有预设共享。</p>
      <div class="preset-form"><input type="text" id="preset-name" aria-label="预设名称" maxlength="14" placeholder="预设名称" value="${esc(this.presetName)}">
        <button class="plain" id="btn-save-preset" data-plan="store" ${n>=5?'disabled':''}>保存为新预设</button></div>
      ${n>=5?'<p class="notice">预设已满，选中下方一套可覆盖。</p>':''}
      ${s.presets.map(v=>`<section><h4>${esc(v.name)}${powerMark(formationPower({...s,formation:v.formation,equippedTreasures:v.treasures,deckScrolls:v.deckScrolls}).total)}</h4>
        <div class="miniature">${v.formation.map(id=>`<span>${id?portrait(gl,'deity',id):'<i>空</i>'}<small>${cardName('deity',id)}</small></span>`).join('')}</div>
        <small>${v.treasures.map(id=>cardName('treasure',id)).join(' · ')}　<span class="preset-size">秘卷 ${v.deckScrolls.length} 张</span></small>
        <div class="pair"><button class="quiet" data-overwrite="${esc(v.id)}">覆盖</button>
          <button class="plain" data-load-preset="${esc(v.id)}">查看并载入</button></div>
      </section>`).join('')}
    </div>`;
  }

  private enemy(gl:GlEngine,s:SaveSlotData,stage:StageDef) {
    const prizes=stagePrizes(s,stage);
    const companion=prizes.companion;
    const source=prizes.firstClear?firstSource(stage.id):0;
    const extra=[source?`鸿蒙道源 ×${source}`:'',companion && DEITIES[companion].name+(prizes.duplicate?' · 重复转修为':'入册'),prizes.bonusPack && PACK_TIERS[prizes.bonusPack].name,prizes.bonusTreasurePack && TREASURE_PACK_TIERS[prizes.bonusTreasurePack].name,
      ...prizes.unlocks.map(v=>v.name)].filter(Boolean).join(' · ');
    const target=stage.enemies.find(v=>v.slot===this.scout);
    const detail=target && DEITIES[target.deityId];
    const [place, encounter] = stage.name.split(' · ');
    return `<aside class="scouting lacquer">${corners}
      <div data-scroll="enemy-${stage.id}" class="scout-content">
        <div class="scout-banner"><div class="omen" style="--omen-x:${(stage.chapter-1)%2*100}%;--omen-y:${Math.floor((stage.chapter-1)/2)*50}%" aria-hidden="true"></div>
          <h3>${esc(place)}${encounter?`<em>${esc(encounter)}</em>`:''}</h3>
          <small>${mapLevel(stage)}${stage.enemies.some(e=>e.isBoss)?' · 首领战':''}</small></div>
        <h4>敌方站位 <small>点选查看招式</small></h4>
        <div class="enemy-grid">${Array.from({length:6},(_,i)=>{
          const u=stage.enemies.find(v=>v.slot===i);
          if (!u) return '<span aria-hidden="true">◇</span>';
          const d=DEITIES[u.deityId];
          return `<button data-scout="${i}" aria-pressed="${i===this.scout}" class="${u.isBoss?'boss':''}" aria-label="${d.name} ${u.level}级">
            <div class="enemy-face">${portrait(gl,'deity',d.id)}</div><b>${d.name}</b><small>${u.level}</small>
            <em style="color:${ELEMENT_INFO[d.element].color}">${ELEMENT_INFO[d.element].name}</em></button>`;
        }).join('')}</div>
        ${detail?`<section class="enemy-detail">
          <h4>${detail.name} · ${roleName[detail.role]}<button class="quiet" data-scout="-1">收起</button></h4>
          ${[detail.passive,detail.basic,detail.ultimate].map(a=>`<p><b>${a.name}</b> · ${a.desc}</p>`).join('')}</section>`:
          `<p>${stage.bossMechanicSummary || stage.tacticalTip}</p>`}
        ${stage.enemyArrayId?`<p class="negative">敌方阵法 · ${SECRET_SCROLLS[stage.enemyArrayId].name}</p>`:''}
        <h4>${prizes.firstClear?'首通所得':'重挑战利品'} <small>胜利后自动领取</small></h4>
        ${prizeList(prizes)}${extra?`<div class="first-prizes">
          ${companion?portrait(gl,'deity',companion):''}
          ${prizes.bonusPack?`<img alt="" src="${assetUrl(`./assets/pack_${prizes.bonusPack}.png`)}">`:''}
          ${prizes.bonusTreasurePack?`<img alt="" src="${assetUrl(`./assets/${vaultCover(prizes.bonusTreasurePack)}.png`)}">`:''}
          ${prizes.unlocks.map(u=>portrait(gl,'scroll',u.id)).join('')}<p>${extra}</p></div>`:''}
      </div></aside>`;
  }

  public render(host:MythborneApp) {
    const {save:s,gl,settings}=host;
    const stage=this.current(s), deck=deckCost(s);
    this.backdrop=stage.scene;
    const compact = [['route','选关'],['squad','阵容'],['enemy','敌情']];
    const d=s.formation.filter(Boolean).length;
    return `<main class="workbench campaign interactive" data-pane="${this.pane}">
      <div class="campaign-mobile">${compact.map(([k,v])=>`<button data-pane-to="${k}" aria-pressed="${this.pane===k}">${v}</button>`).join('')}</div>
      ${this.route(s,stage)}
      <section class="strategy-board ${this.tab==='formation'&&!this.proposal?'on-stage':'lacquer'}">${this.tab==='formation'&&!this.proposal?'':corners}
        <nav class="book-tabs">${(Object.keys(sectionName) as Section[]).map(k=>
          `<button data-camp-tab="${k}" aria-pressed="${this.tab===k}">${sectionName[k]}${k==='deck'?` ${deck.size}/${MAX_DECK}`:''}</button>`).join('')}</nav>
        <div class="squad-content" data-tab="${this.tab}" data-scroll="board-${this.tab}${this.scrollSlot>=0?'-edit':''}${this.pending?.id??''}${!!this.proposal}" tabindex="0">
          ${this.tab==='formation'?this.formation(s,gl):this.tab==='deck'?this.deck(s,gl):this.tab==='synergy'?this.synergy(s,gl):this.presets(s,gl)}
        </div>
      </section>
      ${this.enemy(gl,s,stage)}
      <div class="sortie">
        <div class="sortie-summary"><b>${stage.chapter===6?`无尽 ${stage.stageNum}`:stage.id+' · '+stage.name.split(' · ')[0]}</b>
          <small>${d?`${d} 名神将 · ${deck.size} 张牌`:'请先上阵神将'}</small></div>
        <button class="plain" data-plan="mode" aria-pressed="${settings.autoPlayCards}" aria-label="智能出牌"><span>${settings.autoPlayCards?'智能出牌':'手动出牌'}</span><i aria-hidden="true"></i></button>
        <button class="imperial" id="btn-launch-battle" data-plan="launch" ${d && !this.pending && !this.proposal && this.scrollSlot<0?'':'disabled'}>出征</button>
      </div>
    </main>`;
  }

  bind(host: MythborneApp) {
    const page = document.querySelector<HTMLElement>('.campaign.workbench');
    if (!page) return;
    const s = host.save;
    const nameInput=page.querySelector<HTMLInputElement>('#preset-name');
    if (nameInput) nameInput.oninput=()=>{this.presetName=nameInput.value;};
    page.onkeydown=e=>{
      if(e.key==='Escape' && this.scrollSlot>=0) {
        this.closeScrollPicker();
        host.renderUi();
        document.querySelector<HTMLButtonElement>('.card-row [data-edit-scroll]')?.focus({preventScroll:true});
      }
    };
    page.onclick=e=>{
      const button=(e.target as Element).closest('button');
      if (!button || button.disabled) return;
      const b=button.dataset;
      const before=formationPower(s).total;
      let update='';
      if (b.reserve) {
        this.reserveId=this.reserveId===b.reserve?'':b.reserve;
      } else if (b.editScroll!==undefined) {
        this.scrollSlot=Math.min(Number(b.editScroll),s.deckScrolls.length);
        this.scrollChoice='';
      } else if (b.school!==undefined) {
        this.scrollFilter=b.school;
        this.scrollChoice='';
      } else if (b.learn) {
        this.scrollChoice=b.learn;
      } else if (b.details) {
        host.navigate('scrolls',{slot:this.scrollSlot,focus:b.details});
        this.closeScrollPicker();
        return;
      } else if (b.selectCh) {
        const stages=accessibleStages(s).filter(st=>st.chapter===Number(b.selectCh));
        this.select((stages.find(st=>!s.clearedStages.includes(st.id)) || stages[0]).id);
      } else if (b.selectStage) {
        this.select(b.selectStage);
      } else if (b.scout) {
        this.scout=Number(b.scout)===this.scout?-1:Number(b.scout);
      } else if (b.campTab) {
        this.reserveId='';
        this.closeScrollPicker();
        this.tab=b.campTab as Section;
        this.pending=null; this.proposal=null;
      } else if (b.paneTo) {
        this.reserveId='';
        this.closeScrollPicker();
        this.pane=b.paneTo as Pane;
        this.pending=null; this.proposal=null;
      } else if (b.pick==='deity' && this.reserveId && this.tab==='formation') {
        const plan=propose(s,'deity',Number(b.pickSlot),this.reserveId);
        if (!plan.ok) { host.showToast(plan.reason); return; }
        applyLineup(s,plan.draft);
        saveSlot(s);
        update=cardName('deity',this.reserveId)+' · '+slotNames.deity[plan.destination];
        this.reserveId='';
      } else if (b.pick) {
        this.reserveId='';
        this.closeScrollPicker();
        host.navigate(screens[b.pick as Collection],{slot:Number(b.pickSlot)});
        return;
      } else if (b.loadPreset || b.overwrite) {
        this.pending={ id:(b.loadPreset || b.overwrite)!,overwrite:!!b.overwrite };
      } else switch(b.plan) {
        case 'reserves':
          this.reserveOpen=!this.reserveOpen;
          this.reserveId='';
          break;
        case 'undo':
          this.reserveId='';
          if(!undoLineup(s)) return;
          saveSlot(s);
          update='已撤销上次调整'; break;
        case 'close-scroll': this.closeScrollPicker(); break;
        case 'remove-scroll':
        case 'commit-scroll': {
          const selected=b.plan==='remove-scroll' ? null : this.scrollChoice;
          const change=propose(s,'scroll',this.scrollSlot,selected);
          if(!change.ok) { host.showToast(change.reason); return; }
          applyLineup(s,change.draft);
          saveSlot(s);
          this.closeScrollPicker();
          update=selected ? cardName('scroll',selected)+' · 已入库' : '已移出秘卷';
          break;
        }
        case 'launch':
          host.startBattle(this.current(s)); return;
        case 'mode':
          host.setAutoPlay(!host.settings.autoPlayCards);
          host.showToast(host.settings.autoPlayCards?'自动组合出牌，布阵后可直接观战。':'每轮由你先出牌，再开始演武。'); break;
        case 'suggest': this.reserveId=''; this.proposal=suggestFormation(s,this.current(s)); break;
        case 'cancel': this.pending=null; this.proposal=null; break;
        case 'adopt':
          if (!this.proposal) return;
          applyLineup(s,{...s,formation:this.proposal}); this.proposal=null; saveSlot(s);
          update='已采用推荐阵容'; break;
        case 'store': {
          const preset=saveCurrentAsPreset(s,this.presetName);
          if (preset) { this.presetName=''; host.showToast(`已保存「${preset.name}」`); }
          break;
        }
        case 'preset': {
          if (!this.pending) return;
          const p=s.presets.find(v=>v.id===this.pending!.id);
          if (!p) return;
          if (this.pending.overwrite) {
            saveCurrentAsPreset(s,this.presetName.trim()||p.name,p.id);
            host.showToast(`已更新「${p.name}」`);
          } else if (applyPreset(s,p.id)) {
            this.tab='formation'; update=`已载入「${p.name}」`;
          }
          this.pending=null; this.presetName='';
          break;
        }
        default:return;
      }
      host.sound.playCardHover();
      host.renderUi();
      // The comparison footer grows on selection. Keep the chosen card in
      // view without moving the outer formation panel or hiding the filters.
      if (b.learn) {
        const item=document.querySelector<HTMLElement>('.scroll-picker [data-learn][aria-pressed=true]');
        const rack=item?.parentElement;
        if (rack && item) {
          const box=item.getBoundingClientRect(), bounds=rack.getBoundingClientRect();
          if(box.bottom>bounds.bottom) rack.scrollTop+=box.bottom-bounds.bottom+2;
          else if(box.top<bounds.top) rack.scrollTop-=bounds.top-box.top+2;
        }
      }
      if (b.scout && this.scout>=0) {
        const at=document.querySelector<HTMLElement>('.scout-content');
        const block=at?.querySelector('.enemy-detail');
        if (at && block) {
          const bottom=block.getBoundingClientRect().bottom-at.getBoundingClientRect().bottom;
          const top=block.getBoundingClientRect().top-at.getBoundingClientRect().top;
          if (bottom>0) at.scrollBy({top:Math.min(bottom+8,top),behavior:host.settings.reducedMotion?'instant':'smooth'});
        }
      }
      if(update)host.power.change(host,before,formationPower(s).total,update);
    };
    // A second drag can suppress the browser's next synthetic click. Handle
    // stationary touch releases here and cancel only that compatibility click.
    const undo=page.querySelector<HTMLButtonElement>('[data-plan="undo"]');
    if (undo) {
      let tap: Touch | undefined;
      undo.ontouchstart=e=>{ tap=e.touches.length===1 ? e.touches[0] : undefined; };
      undo.addEventListener('touchend',e=>{
        const end=e.changedTouches[0];
        if (!tap || !e.cancelable || end.identifier!==tap.identifier || Math.hypot(end.clientX-tap.clientX,end.clientY-tap.clientY)>9) return;
        e.preventDefault();
        undo.click();
      },{passive:false});
    }
    this.bindFormationDrag(page,host);
  }

  /** The same pointer path handles board moves, reserves and the four manuscript slots. */
  private bindFormationDrag(page: HTMLElement, host: MythborneApp) {
    const scrolls=!!page.querySelector('.scroll-slots');
    const kind=scrolls?'scroll':'deity';
    const selector=scrolls?'.scroll-slots [data-edit-scroll]':'[data-form-slot]:enabled';
    const position=(el:HTMLElement)=>Number(scrolls?el.dataset.editScroll:el.dataset.formSlot);
    const field = page.querySelector<HTMLElement>(scrolls?'.scroll-slots':'.squad-field:not(.draft)');
    const scroller = field?.closest<HTMLElement>('.squad-content');
    if (!scroller || !field) return;
    // With no vertical overflow the entire card can lift. Otherwise keep
    // native scrolling on names and stats, with a two-axis portrait grip.
    field.classList.toggle('free-drag',scroller.scrollHeight<=scroller.clientHeight+1);
    page.querySelectorAll<HTMLButtonElement>(selector+', [data-reserve]').forEach(el=>{
      el.oncontextmenu=e=>{if((e as PointerEvent).pointerType==='touch') e.preventDefault();};
      el.onpointerdown=e=>{
        if (!e.isPrimary || e.button!==0 || page.querySelector('.moving-card')) return;
        const reserve=el.dataset.reserve;
        const source=reserve?-1:position(el);
        const list=slotsOf(host.save,kind);
        const id=reserve||list[source];
        if (!id) return;
        const x=e.clientX,y=e.clientY;
        let ghost:HTMLElement|undefined, target:HTMLElement|null=null;
        const hit=(v:PointerEvent)=>document.elementFromPoint(v.clientX,v.clientY)?.closest<HTMLElement>(selector)??null;
        const cleanup=()=>{
          target?.classList.remove('aimed');
          ghost?.remove(); el.classList.remove('moving');
          el.onpointercancel=el.onpointermove=el.onpointerup=el.onlostpointercapture=null;
        };
        el.setPointerCapture(e.pointerId);
        el.onpointermove=v=>{
          if (v.pointerId!==e.pointerId || !ghost && Math.hypot(v.clientX-x,v.clientY-y)<10) return;
          if (!ghost) {
            ghost=document.createElement('div'); ghost.className='moving-card'; ghost.dataset.hint='松手取消';
            ghost.innerHTML=portrait(host.gl,kind,id,'card',host.save.roster[id]?.awakened); page.appendChild(ghost);
            el.classList.add('moving'); host.sound.playCardLift();
          }
          const gx=Math.max(80,Math.min(innerWidth-80,v.clientX));
          const gy=Math.max(94,Math.min(innerHeight-32,v.clientY));
          ghost.style.transform=`translate3d(${gx}px,${gy}px,0) translate(-50%,-50%) rotate(-5deg)`;
          const next=hit(v);
          if (next===target) return;
          target?.classList.remove('aimed');
          target=next;
          if (target && el!==target) {
            const preview=propose(host.save,kind,position(target),id);
            if (!preview.ok) {
              ghost.dataset.hint=preview.reason;
              return;
            }
            target.classList.add('aimed');
            const action=reserve?'上阵':preview.action==='swap'?'交换':'移至';
            const diff=scrolls?0:formationPower(preview.draft).total-formationPower(host.save).total;
            ghost.dataset.hint=diff?slotNames[kind][preview.destination]+' '+(diff>0?'+':'')+fmt(diff):
              action+' · '+slotNames[kind][preview.destination];
          } else ghost.dataset.hint='松手取消';
        };
        el.onpointercancel=el.onlostpointercapture=cleanup;
        el.onpointerup=v=>{
          if (v.pointerId!==e.pointerId) return;
          cleanup();
          target=hit(v);
          if (!ghost) return;
          const block=(ev:MouseEvent)=>{ev.stopPropagation(); ev.preventDefault();};
          el.addEventListener('click',block,{once:true,capture:true});
          setTimeout(()=>el.removeEventListener('click',block,true),100);
          if (!target || target===el || !field.contains(target) || !page.isConnected) return;
          const destination=position(target);
          const plan=propose(host.save,kind,destination,id);
          if (!plan.ok) { host.showToast(plan.reason); return; }
          const before=scrolls?0:formationPower(host.save).total;
          this.reserveId='';
          if(scrolls) this.closeScrollPicker();
          const a=el.getBoundingClientRect(), b=target.getBoundingClientRect();
          applyLineup(host.save,plan.draft);
          saveSlot(host.save);
          host.sound.playCardHover();
          host.renderUi();
          if (scrolls) {
            host.showToast(cardName(kind,id)+' · '+slotNames.scroll[plan.destination]);
            return;
          }
          const after=formationPower(host.save).total;
          if (reserve||before!==after) host.power.change(host,before,after,cardName(kind,id)+' · '+slotNames.deity[destination]);
          if (host.settings.reducedMotion) return;
          const moved=document.querySelector<HTMLElement>(`.squad-field [data-form-slot="${destination}"]`);
          moved?.animate([{scale:'.92',filter:'brightness(1.6)'},{scale:'1.04',offset:.54},{scale:'1',filter:'none'}],220);
          if(plan.action==='swap') {
            const other=document.querySelector<HTMLElement>(`.squad-field [data-form-slot="${source}"] .commander`);
            other?.animate([{translate:`${b.x-a.x}px ${b.y-a.y}px`,opacity:.65},{translate:'0 0',opacity:1}],
              {duration:210,easing:'cubic-bezier(.16,.85,.3,1)'});
          }
        };
      };
    });
  }
}
