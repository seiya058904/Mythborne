import { vistaStyle } from './landscapes';
import { vaultCover } from './vault';
import { assetUrl } from '../assets';
import { CHAPTER_INFO } from '../data/campaign';
import { DEITIES, DEITY_PATH_INFO, ELEMENT_INFO } from '../data/deities';
import { battlePaintings } from '../render/battlePaintings';
import { PACK_TIERS } from '../data/packs';
import { SCROLL_CATEGORY_INFO, SECRET_SCROLLS } from '../data/scrolls';
import { computeResonance, TREASURES, TREASURE_PACK_TIERS } from '../data/treasures';
import { teamTraining, trainTeam } from '../engine/growth';
import { firstSource } from '../engine/saveManager';
import { accessibleStages, nextStage, stagePrizes } from '../engine/campaignPlan';
import { analyzeStage, buildOwnedRationale, extractSynergyBadges, recommendLineups, type AdoptScope, type LineupLoadout, type LineupRecommendation, type RecommendationMode } from '../data/recommendedLineups';
import { MAX_DECK, MAX_HEROES, MAX_RELICS, MAX_SCROLLS } from '../engine/limits';
import { computeSynergies, openingHandSize } from '../engine/battleSummaryHelpers';
import { bondProgress } from '../engine/bonds';
import { applyLineup, canUndoLineup, hasCard, propose, undoLineup, slotNames, slotsOf, type Collection } from '../engine/loadout';
import { partyPreview, powerMark, squadSeal } from './powerDisplay';
import { formationPower } from '../engine/power';
import { applyPreset, saveCurrentAsPreset, saveSlot } from '../engine/saveManager';
import type { GlEngine } from '../render/glEngine';
import type { SaveSlotData, StageDef } from '../types';
import type { MythborneApp } from './app';
import { kindLabel, cardName, deckCost, entry, portrait, roleName } from './catalogue';
import { scrollPairs } from './scrollPairs';
import { alertDot, corners, fmt, headline, icon, jewel, seal, token } from './insignia';
import { astrolabe, escapeHtml as esc } from './ornament';
import { formatSkillText } from './richText';
import { protectCommit, releaseCommitGuard } from './confirmPress';
import { bindDragClick } from './sealRipple';
import './campaign.css';
import './pavilion.css';
import './expedition.css';
import './expeditionPlans.css';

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
  private recommender: {
    mode: RecommendationMode;
    index: number;
    scope: AdoptScope;
    viewIdeal: boolean;
    memo?: { key: string; results: Partial<Record<RecommendationMode,LineupRecommendation[]>> };
  } | null = null;
  private presetName = '';
  private reserveOpen = false;
  private reserveId = '';
  private scrollSlot = -1;
  private scrollFilter = '';
  private scrollChoice = '';
  private boardResize?:ResizeObserver;
  private cancelDrag?:()=>void;

  /** The rendering context can pause while a pointer still owns a slot. */
  public cancelGesture() {
    this.cancelDrag?.();
  }

  unmount() {
    this.cancelGesture();
    this.boardResize?.disconnect();
    this.boardResize=undefined;
  }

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
    this.recommender=null;
    this.scout=-1;
  }
  select(id: string) {
    this.reserveOpen=false; this.reserveId='';
    this.closeScrollPicker();
    this.selection=id;
    this.scout=-1;
    this.pending=null;
    // Desktop stage-switching keeps the recommender open and refreshes for the newly selected stage.
    if (this.recommender && typeof window !== 'undefined' && window.innerWidth >= 960) {
      this.recommender = { ...this.recommender, index: 0, viewIdeal: false };
    } else {
      this.recommender = null;
    }
  }
  prepare(id:string,tab:Section) {
    this.select(id);
    this.recommender=null;
    this.tab=tab;
    this.pane='squad';
  }
  current(s:SaveSlotData) {
    return accessibleStages(s).find(st=>st.id===this.selection) ?? nextStage(s);
  }

  private route(s: SaveSlotData, stage: StageDef, gl:GlEngine) {
    const stages=accessibleStages(s);
    const inChapter=stages.filter(st=>st.chapter===stage.chapter);
    const endless=stage.chapter===6;
    const bosses=stage.enemies.filter(u=>u.isBoss).map(u=>DEITIES[u.deityId].name);
    const info=endless?{title:'混沌无尽试炼',subtitle:`${bosses.length>1?'双首领':'首领'} · ${bosses.join('、')}`}:CHAPTER_INFO[stage.chapter];
    const progress=endless?(s.endlessFloor>1?`已破 ${s.endlessFloor-1} 重`:'初入无尽')
      :`主线 ${s.clearedStages.filter(id=>!id.startsWith('endless')).length} / 15`;
    return `<aside class="route-map" style="--wash-x:${((stage.chapter-1)%3)*50}%;--wash-y:${stage.chapter>3?100:0}%">
      <div class="hanging-scroll" aria-hidden="true"></div>
      <div data-scroll="route" class="route-content">
        <header>${headline('山河志')}<span>${progress}</span></header>
        <div class="journey">
          ${['东海','火焰山','南天门','诛仙阵','太虚','无尽'].map((v,i)=>{
            const ch=stages.filter(st=>st.chapter===i+1);
            const complete=ch.length && ch.every(st=>s.clearedStages.includes(st.id));
            return `<button data-select-ch="${i+1}" aria-pressed="${i+1===stage.chapter}" ${ch.length?'':'disabled title="通关 5-3 解锁"'} ${complete?'aria-label="'+v+'，已通关" data-cleared':''}>
              ${!ch.length?icon('lock'):''}${v}</button>`;
          }).join('')}
        </div>
        <div class="itinerary${endless?' endless':''}">
          <div class="landscape-wash" aria-hidden="true"><i></i><i></i><i></i></div>
          <h3>${info.title}</h3><p>${info.subtitle}</p>
          <div class="trail">
          ${inChapter.length>1?`<svg viewBox="0 0 100 300" preserveAspectRatio="none" class="pilgrimage" aria-hidden="true">
            <path d="${endless?'M 17 75 C 112 83,-12 205,78 225':'M 19 50 C 94 83,94 117,40 150 S 0 215,26 250'}"/></svg>`:''}
          ${inChapter.map(st=>{
            const done=s.clearedStages.includes(st.id), leaders=st.enemies.filter(e=>e.isBoss);
            const boss=leaders[0];
            return `<button data-select-stage="${st.id}" aria-pressed="${stage.id===st.id}" ${done?'data-cleared':''}>
              <span class="pinpoint${boss?' map-boss':''}">${boss?portrait(gl,'deity',boss.deityId):st.stageNum}</span>
              <span><strong>${st.chapter===6?`第 ${st.stageNum} 重天`:st.name.split(' · ')[0]}</strong>
                <small>${mapLevel(st)}<span> · ${done?'已通关':'未首通'}</span></small></span>
              ${boss?seal(leaders.length>1?'双王':'首领'):done?icon('check'):icon('campaign')}
            </button>`;
          }).join('')}</div>
        </div>
        <div class="waymark"><h4>${jewel('scroll')} 行军要诀</h4><p>${formatSkillText(stage.tacticalTip, { scaled: false })}</p>
          ${stages.length===15?'<small>通关 5-3 开启无尽</small>':''}</div>
      </div>
    </aside>`;
  }

  private positions(s:SaveSlotData, selected:string) {
    const before=selected?formationPower(s).total:0;
    const active=selected?computeSynergies(s.formation):[];
    return s.formation.map((id,i)=>{
      const pos = slotNames.deity[i];
      const d=id?DEITIES[id]:null;
      const o=id?entry(s,'deity',id):null;
      const plan=selected && propose(s,'deity',i,selected);
      const delta=plan && plan.ok ? formationPower(plan.draft).total-before : null;
      const broken=id ? active.filter(b=>b.members.includes(id)) : [];
      const warning=broken.length ? broken.map(b=>b.name).join('、')+'失效' : '';
      const change=delta===null?'':`全阵 ${delta>0?'+':''}${fmt(delta)}`;
      const rating=delta===null ? (o?powerMark(o.power):'') :
        `<span class="rating ${delta>=0?'gain':'loss'}">${change}</span>`;
      const empty = '上阵';
      const title=o && d?`${pos} · ${o.role} · ${o.level}级 · ${ELEMENT_INFO[d.element].name}`:pos;
      const label=`${pos} ${d?.name||empty}${o?` · ${o.level}级 · ${o.role}`:''}${change?' · '+change:''}${warning?' · '+warning:''}`;
      const name=o?`<div class="hero-name"><b>${o.name}</b>${warning?`<small class="lost-bond" title="${warning}">${broken.length>1?broken.length+'组羁绊失效':warning}</small>`:`<small>${pos}·${o.role}</small>`}</div>`:
        selected?`<b>${pos}</b>`:`<b>${empty}</b><small>${pos}</small>`;
      return {o,d,title,label,caption:name+rating};
    });
  }

  private field(s: SaveSlotData, gl: GlEngine, draft=false) {
    const selected=!draft && this.reserveOpen ? this.reserveId : '';
    return `<div class="squad-field ${draft?'draft':''} ${selected?'choosing':''}">
      <div class="war-compass" aria-hidden="true">${astrolabe}</div>
      ${this.positions(s,selected).map(({o,d,title,label,caption},i)=>{
      return `<button data-form-slot="${i}" ${draft?'disabled':actionButton('deity',i)} class="fighter ${o?'':'vacant'}"
          style="--tier:${o?.color||'#c4a165'}" title="${title}" aria-label="${label}">
        ${o && d?`<div class="commander"><div class="war-portrait">${o.awakened?`<i class="fief" style="${vistaStyle(o.id)}"></i>`: ''}${portrait(gl,'deity',o.id,'card',o.awakened)}</div>
          <span class="level-mark">${o.level}级</span>
          <span class="element-mark" style="--element:${ELEMENT_INFO[d.element].color}">${ELEMENT_INFO[d.element].name}</span>
          ${o.upgrades.length && !draft?alertDot(`可${o.upgrades.join('、')}`):''}</div>` :
          `<div class="commander">${astrolabe}${icon('plus')}</div>`}${caption}
      </button>`;
    }).join('')}</div>`;
  }

  private reserveTip(available=true) {
    return this.reserveId ? `${cardName('deity',this.reserveId)} · 轻点阵位上阵，再点头像取消` :
      available ? '前中优先承伤。前排气血+20%，后排输出直伤+20%，其他职业+12%。有前排时后排减伤25%。前中坦克在场，后排输出直击破甲目标再穿防20%。' : '暂无候补，可在寻仙或首通时获得神将';
  }

  /** Preview only changes the decision text. Keep the board, portraits,
   * horizontal scroll and any open training plan in place. */
  private previewReserve(page:HTMLElement,s:SaveSlotData,button:HTMLButtonElement) {
    const previous=page.querySelector('[data-reserve][aria-pressed=true]');
    previous?.setAttribute('aria-pressed','false');
    this.reserveId=this.reserveId===button.dataset.reserve?'':button.dataset.reserve!;
    if(this.reserveId)button.setAttribute('aria-pressed','true');
    page.querySelector('.reserves .command-tip')!.textContent=this.reserveTip();
    const field=page.querySelector('.squad-field:not(.draft)')!;
    field.classList.toggle('choosing',!!this.reserveId);
    this.positions(s,this.reserveId).forEach(({label,caption},i)=>{
      const slot=field.querySelector(`[data-form-slot="${i}"]`)!;
      slot.setAttribute('aria-label',label);
      const portrait=slot.querySelector('.commander')!;
      while(portrait.nextSibling)portrait.nextSibling.remove();
      portrait.insertAdjacentHTML('afterend',caption);
    });
  }

  private reserves(s: SaveSlotData, gl: GlEngine) {
    const candidates=Object.keys(s.roster).filter(id=>!s.formation.includes(id))
      .map(id=>entry(s,'deity',id)).sort((a,b)=>b.power-a.power);
    return `<section class="reserves"><p class="command-tip" aria-live="polite">${this.reserveTip(!!candidates.length)}</p>
      <div class="reserve-list" data-scroll="reserves">${candidates.map(o=>
        `<button data-reserve="${o.id}" aria-pressed="${this.reserveId===o.id}" style="--tier:${o.color}">
          <i>${portrait(gl,'deity',o.id,'card',o.awakened)}</i>
          <span><b>${o.name}</b><small>${o.role} · ${o.level}级</small></span>
        </button>`).join('')}</div></section>`;
  }

  private activeRecommendation(s: SaveSlotData, stage: StageDef): { recs: LineupRecommendation[]; rec: LineupRecommendation; index: number } | null {
    if (!this.recommender) return null;
    // One search per mode per visit. Following a missing card to the
    // collection can change ownership or training before the next preview.
    const state=this.recommender;
    const key=JSON.stringify([stage.id,s.formation,s.equippedTreasures,s.deckScrolls,s.roster,s.treasures,s.unlockedScrolls]);
    if (state.memo?.key!==key) state.memo={key,results:{}};
    const recs=state.memo.results[state.mode] ??= recommendLineups(s, stage, state.mode);
    if (!recs.length) return null;
    const index = Math.min(this.recommender.index, recs.length - 1);
    return { recs, rec: recs[index], index };
  }

  private draft(s: SaveSlotData, rec: LineupRecommendation, scope: AdoptScope): LineupLoadout {
    const gear=scope==='formation_only'?s:rec.playable;
    const [a,b,c,d=null]=gear.equippedTreasures;
    return { formation:[...rec.playable.formation], equippedTreasures:[a,b,c,d], deckScrolls:[...gear.deckScrolls] };
  }

  private renderRecommender(s: SaveSlotData, gl: GlEngine, stage: StageDef) {
    const state = this.recommender!;
    const resolved = this.activeRecommendation(s, stage);
    if (!resolved) return '';
    const { recs, rec, index } = resolved;
    const hasMissing = rec.substitutions.length > 0;
    const viewingIdeal = state.mode === 'meta_top' && hasMissing && state.viewIdeal;
    const heroesOnly=state.scope==='formation_only';
    const draft=this.draft(s,rec,state.scope);
    const shown=viewingIdeal?rec.ideal:draft;
    const profile=heroesOnly?analyzeStage(stage):undefined;
    const badges=profile ? extractSynergyBadges(s, draft, profile) : rec.badges;
    const rationale=profile ? buildOwnedRationale(s,stage,draft,profile,
      state.mode==='stage_counter'?'stage_counter':'best_owned',badges) : rec.rationale;
    const stageTag = stage.chapter === 6 ? `无尽第${stage.stageNum}重` : `${stage.id} · ${stage.name.split(' · ')[0]}`;
    const curForm = slotsOf(s, 'deity');
    const curFormSet = new Set(curForm.filter((id): id is string => !!id));
    const curRelicSet = new Set(slotsOf(s, 'treasure').filter((id): id is string => !!id));
    const curScrollSet = new Set(s.deckScrolls);
    const subByKey = new Map(rec.substitutions.map(sub => [`${sub.kind}:${sub.slot}`, sub]));

    const res = computeResonance(shown.equippedTreasures);
    const deckInfo = deckCost({ ...s, formation: shown.formation, equippedTreasures: shown.equippedTreasures, deckScrolls: shown.deckScrolls });

    const adoptIdentical = state.scope === 'formation_only' ? rec.diff.heroesChanged === 0 : rec.diff.identical;
    const present=shown.formation.filter(Boolean).length;
    const changes = [
      rec.diff.heroesChanged ? `${rec.diff.heroesChanged} 个站位` : '',
      !heroesOnly && rec.diff.treasuresChanged ? `${rec.diff.treasuresChanged} 件灵宝` : '',
      !heroesOnly && rec.diff.scrollsChanged ? `${rec.diff.scrollsChanged} 张秘卷` : '',
    ].filter(Boolean).join(' · ');
    const adoptLabel = adoptIdentical ? '已在使用' : heroesOnly ? '只换神将' : hasMissing ? '采用可用阵容' : '使用此阵';
    const notice=viewingIdeal ? `原阵缺 ${rec.substitutions.length} 项，点未得卡牌看出处` :
      !present ? '还没有可上阵的神将' : adoptIdentical ? '与当前阵容一致' :
      `${present<MAX_HEROES?`上阵 ${present} 人 · `:''}调整 ${changes}`;
    const modes: Array<[RecommendationMode, string]> = [
      ['best_owned', '按练度推荐'],
      ['stage_counter', '针对本关'],
      ['meta_top', '巅峰与经典'],
    ];

    return `<div class="rec-panel">
      <h3 class="rec-header">推荐阵容 <small>${esc(stageTag)}</small></h3>
      <div class="rec-modes" role="group" aria-label="推荐方式">${modes.map(([k, label]) =>
        `<button data-rec-mode="${k}" aria-pressed="${state.mode === k}">${label}</button>`).join('')}
      </div>
      ${recs.length > 1 ? `<div class="rec-archetypes" data-scroll="choices-${state.mode}" aria-label="可选方案">${recs.map((item, i) =>
        `<button data-rec-idx="${i}" aria-pressed="${i === index}">${esc(item.shortTitle)}${state.mode==='meta_top'&&!item.substitutions.length?'<small>已集齐</small>':''}</button>`).join('')}</div>` : ''}
      <div class="rec-overview" aria-live="polite">
        ${viewingIdeal?'':partyPreview(s,{...s,...draft},'战力')}
        <div class="rec-status"><span>${esc(notice)}</span>
          ${hasMissing && !viewingIdeal ? `<button class="quiet" data-rec-view="ideal">原阵缺 ${rec.substitutions.length} 项 ›</button>`:''}
        </div>
        ${viewingIdeal ? `<p>${esc(rec.ownershipNote || '')}</p>` :
          present ? `<p class="rec-idea">${formatSkillText(rationale.core,{scaled:false})}</p>` : ''}
      </div>
      <section class="rec-section">
        <div class="rec-sec-head">
          <h4>${viewingIdeal?esc(rec.shortTitle)+' · 原阵':'上阵神将'}</h4>
          <div class="rec-scope" aria-label="采用范围" ${viewingIdeal?'hidden':''}>
            <button data-rec-scope="full" aria-pressed="${state.scope === 'full'}">采用全套</button>
            <button data-rec-scope="formation_only" aria-pressed="${state.scope === 'formation_only'}">仅调神将</button>
          </div>
        </div>
        <div class="squad-field draft rec-field">
          ${shown.formation.map((id, i) => {
            const pos = slotNames.deity[i];
            const sub = subByKey.get(`deity:${i}`);
            const owned = !!id && hasCard(s, 'deity', id);
            const missingIdeal = viewingIdeal && !!id && !owned;
            const d = id ? DEITIES[id] : null;
            const o = id ? entry(s, 'deity', id) : null;
            const changedTag = !viewingIdeal && id
              ? (!curFormSet.has(id) ? '换入' : curForm[i] !== id ? '移位' : '')
              : '';
            const inspectAttr = missingIdeal
              ? `data-inspect-missing="deity:${id}"`
              : (!id && sub ? `data-inspect-missing="deity:${sub.idealId}"` : 'disabled');
            const subLabel = missingIdeal
              ? (sub?.substituteId ? `换用${cardName('deity', sub.substituteId)}` : '暂时空缺')
              : '';
            return `<button class="fighter ${o ? '' : 'vacant'} ${missingIdeal ? 'is-missing' : ''} ${changedTag ? 'is-changed' : ''}"
                ${inspectAttr} style="--tier:${o?.color || '#c4a165'}" aria-label="${pos} ${d?.name || '空位'}${missingIdeal ? ' 未获得，点击查看图鉴' : ''}">
              ${i%3===0 ? `<span class="rec-rank">${i===0?'前排':'后排'}</span>` : ''}
              ${changedTag ? `<span class="rec-change-tag ${changedTag === '换入' ? 'is-new' : 'is-move'}">${changedTag}</span>` : ''}
              ${o && d ? `<div class="commander"><div class="war-portrait">${o.awakened ? `<i class="fief" style="${vistaStyle(o.id)}"></i>` : ''}${portrait(gl, 'deity', o.id, 'card', o.awakened)}</div>
                <span class="level-mark">${owned ? `${o.level}级` : '未得'}</span>
                <span class="element-mark" style="--element:${ELEMENT_INFO[d.element].color}">${ELEMENT_INFO[d.element].name}</span></div>
                <div class="hero-name"><b>${o.name}</b></div>
                ${subLabel ? `<span class="sub-pill">${esc(subLabel)}</span>` : ''}` :
                `<div class="commander">${astrolabe}${icon('plus')}</div><b>${sub ? `缺·${cardName('deity', sub.idealId)}` : '空位'}</b><small>${pos}</small>`}
            </button>`;
          }).join('')}
        </div>
      </section>

      <details class="rec-fold">
        <summary>灵宝与秘卷 <span>${!viewingIdeal && heroesOnly?'保留当前搭配':`${shown.equippedTreasures.filter(Boolean).length} 件 · ${shown.deckScrolls.length} 张`}</span></summary>
      <section class="rec-section">
        <div class="rec-sec-head">
          <h4>灵宝 ${shown.equippedTreasures.filter(Boolean).length} 件 <small>${esc(res.title.replace(/ \([0-4]-[0-4]-[0-4]\)$/, ''))}</small></h4>
        </div>
        <div class="rec-gear-grid relics">
          ${shown.equippedTreasures.map((tid, i) => {
            const sub = heroesOnly && !viewingIdeal ? undefined : subByKey.get(`treasure:${i}`);
            const owned = !!tid && hasCard(s, 'treasure', tid);
            const missingIdeal = viewingIdeal && !!tid && !owned;
            const t = tid ? TREASURES[tid] : null;
            const isNew = !viewingIdeal && !!tid && !curRelicSet.has(tid);
            const inspectAttr = missingIdeal ? `data-inspect-missing="treasure:${tid}"` : 'disabled';
            return `<button class="rec-gear-card ${missingIdeal ? 'is-missing' : ''} ${isNew ? 'is-changed' : ''}" ${inspectAttr}
                style="--tint:${t ? DEITY_PATH_INFO[t.path].color : '#9c8357'}">
              ${tid && t ? `<span class="rec-gear-art">${portrait(gl, 'treasure', tid, 'relic')}</span>
                <span class="rec-gear-info"><b>${esc(t.name)}</b><small>${missingIdeal
                  ? (sub?.substituteId ? `换用${cardName('treasure', sub.substituteId)}` : '未得')
                  : `${DEITY_PATH_INFO[t.path].short}·${s.treasures[tid]?.level ?? 1}级${sub ? ' · 替补' : isNew ? ' · 新' : ''}`}</small></span>` :
                `<span class="rec-gear-info"><b>空位</b><small>灵宝${i + 1}</small></span>`}
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="rec-section">
        <div class="rec-sec-head">
          <h4>秘卷 ${shown.deckScrolls.length} 张 <small>全牌库平均 ${deckInfo.average} 灵力 · 低费 ${deckInfo.cheap} 张</small></h4>
        </div>
        <div class="rec-gear-grid scrolls">
          ${Array.from({ length: MAX_SCROLLS }, (_, i) => {
            const sid = shown.deckScrolls[i] ?? null;
            const sub = viewingIdeal
              ? subByKey.get(`scroll:${i}`)
              : (sid && !heroesOnly ? rec.substitutions.find(x => x.kind === 'scroll' && x.substituteId === sid) : undefined);
            const owned = !!sid && hasCard(s, 'scroll', sid);
            const missingIdeal = viewingIdeal && !!sid && !owned;
            const sc = sid ? SECRET_SCROLLS[sid] : null;
            const isNew = !viewingIdeal && !!sid && !curScrollSet.has(sid);
            const inspectAttr = missingIdeal ? `data-inspect-missing="scroll:${sid}"` : 'disabled';
            return `<button class="rec-gear-card ${missingIdeal ? 'is-missing' : ''} ${isNew ? 'is-changed' : ''}" ${inspectAttr}
                style="--tint:${sc ? SCROLL_CATEGORY_INFO[sc.category].color : '#7c8b8d'}">
              ${sid && sc ? `<span class="rec-gear-art">${portrait(gl, 'scroll', sid)}</span>
                <span class="rec-gear-info"><b>${esc(sc.name)}</b><small>${missingIdeal
                  ? (sub?.substituteId ? `换用${cardName('scroll', sub.substituteId)}` : '未解锁')
                  : `${SCROLL_CATEGORY_INFO[sc.category].shortName}·${sc.cost}灵${sub ? ' · 替补' : isNew ? ' · 新' : ''}`}</small></span>` :
                `<span class="rec-gear-info"><b>空位</b><small>秘卷${i + 1}</small></span>`}
            </button>`;
          }).join('')}
        </div>
      </section>

      </details>
      ${hasMissing ? `<details class="rec-subs rec-fold">
        <summary>原阵缺卡与替补 <span>${rec.substitutions.length} 项</span></summary>
        <ul>${rec.substitutions.map(sub => `<li>
          <button class="quiet rec-missing-link" data-inspect-missing="${sub.kind}:${sub.idealId}">${esc(cardName(sub.kind, sub.idealId))}</button>
          <span>→ <b>${esc(sub.substituteId ? cardName(sub.kind, sub.substituteId) : '暂空')}</b> · ${esc(sub.reason)}</span>
        </li>`).join('')}</ul>
      </details>` : ''}

      ${!viewingIdeal && present ? `<details class="rec-fold">
        <summary>搭配与打法 <span>${esc(badges[0]?.label || '查看详情')}</span></summary>
        <section class="rec-rationale">
          <p class="rec-brief">${formatSkillText(rationale.core,{scaled:false})}</p>
          ${rec.tierTag && !heroesOnly?`<p>${esc(rec.tierTag)}</p>`:''}
          <div class="rec-badges">${badges.map(b=>`<span class="rec-badge tone-${b.tone}">${esc(b.label)}</span>`).join('')}
            ${rationale.strengths.filter(v=>!badges.some(b=>b.label===v)).map(v=>`<span class="rec-badge">${esc(v)}</span>`).join('')}</div>
          <p class="rec-caution">${formatSkillText(rationale.caution,{scaled:false})}</p>
        </section>
      </details>`:''}
      <div class="rec-footer">
        <div class="pair">
          <button class="plain" data-plan="cancel">返回布阵</button>
          ${viewingIdeal ? '<button class="imperial" data-rec-view="playable">看可用阵容</button>' :
            `<button class="imperial" data-plan="adopt" ${adoptIdentical || !present ? 'disabled' : ''}>${esc(adoptLabel)}</button>`}
        </div>
      </div>
    </div>`;
  }

  private formation(s: SaveSlotData, gl: GlEngine, stage: StageDef) {
    if (this.recommender) {
      return this.renderRecommender(s, gl, stage);
    }
    if(this.reserveId && s.formation.includes(this.reserveId)) this.reserveId='';
    const training=teamTraining(s);
    const count=s.formation.filter(Boolean).length;
    const res=computeResonance(s.equippedTreasures);
    const bonds=bondProgress(s.formation);
    const active=bonds.filter(b=>b.tier);
    const near=bonds.find(b=>b.count===b.members.length-1);
    const hint=active.length?active.map(b=>b.name).join('　·　'):
      near?`${near.name} 还差${DEITIES[near.members.find(id=>!s.formation.includes(id))!].name}`:'查看人物羁绊';
    return `<div class="arrange-heading party-tools"><h3>神将 <small>${count} / ${MAX_HEROES}</small></h3>
      ${squadSeal(s)}${this.undoButton(s)}
      <button class="plain" data-plan="reserves" aria-expanded="${this.reserveOpen}">${this.reserveOpen?'收起':'候补'}</button>
      <button class="plain" id="btn-auto-form" data-plan="suggest">推荐阵容</button></div>
      ${this.reserveOpen?this.reserves(s,gl):''}
      ${this.field(s,gl)}
      <div class="party-actions">
      ${training?`<details class="training-plan">
        <summary>${training.reserves?'候补修行':'全队修行'}<span>预览 · ${training.steps.length} 项</span></summary>
        <p>${training.reserves?'将其余神将与灵宝升至满级':'优先提升进度较低的上阵神将和灵宝'}，不消耗道源。</p>
        <div class="training-levels">${training.steps.map(x=>`<span>${cardName(x.kind,x.id)} ${x.level} → ${x.target}</span>`).join('')}</div>
        <p>修为 ${fmt(s.gold)} → ${fmt(s.gold-training.cost)}</p>
        <button class="imperial" data-plan="train" data-quote="${esc(JSON.stringify(training))}">确认消耗 ${fmt(training.cost)} 修为</button>
      </details>`:''}
      <button class="quiet bond-entry" data-camp-tab="synergy" data-bonds>
        <b>羁绊</b><span>${hint}</span><i aria-hidden="true">›</i></button>
      </div>
      <div class="party-relics">
      <div class="arrange-heading relic-tools"><h3>灵宝 <small>${s.equippedTreasures.filter(Boolean).length} / ${MAX_RELICS}</small></h3>
        <button class="quiet attunement" data-camp-tab="synergy">${res.title.split(' · ')[0]} ›</button></div>
      <div class="relic-rack">${slotsOf(s,'treasure').map((id,i)=>{
        const o=id?entry(s,'treasure',id):null;
        return `<button ${actionButton('treasure',i)} title="${o?`${o.group.slice(0,2)} · ${o.level}级 · 战术指数 ${fmt(o.power)} · 点击更换`:'装备灵宝'}" aria-label="灵宝${i+1} ${o?.name||'空位'}" style="--tier:${o?.color||'#b98452'}">
          ${o?`<div class="relic-stand">${portrait(gl,'treasure',o.id,'relic')}</div><div class="relic-caption"><b style="--letters:${o.name.length}">${o.name}</b>
            <small>${o.group.slice(0,2)} · ${o.level}级</small>${powerMark(o.power,'战术指数')}</div>${o.upgrades.length?alertDot(o.upgrades.join('、')):''}`:
            `<div class="relic-stand vacant">${icon('plus')}</div><b>装备灵宝</b>`}</button>`;
      }).join('')}</div>
      </div>`;
  }

  private deck(s: SaveSlotData, gl: GlEngine) {
    const deck=deckCost(s);
    if (this.scrollSlot >= 0) return this.scrollPicker(s,gl);
    return `<div class="arrange-heading"><h3>战术牌 <small>${deck.size} / ${MAX_DECK}</small></h3>${this.undoButton(s)}</div>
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
            <b>${title}</b><small>${source} · ${card.reusable?'循环':'消耗'}</small>
            </div><em aria-label="${card.cost} 灵力">${card.cost}</em></button>`;
        }).join('')}</div></section>`).join('')}
      <p class="command-tip">循环牌进入弃牌堆，消耗牌本场移出。专属牌取代本轮自动行动并保留怒气。</p>`;
  }

  private scrollPicker(s: SaveSlotData, gl: GlEngine) {
    const slot = this.scrollSlot;
    const slots = slotsOf(s,'scroll');
    return `<div class="scroll-picker">
      <div class="arrange-heading"><h3>更换秘卷</h3>
        <button class="quiet" ${actionButton('scroll',slot)}>查看全册 ›</button>
        <button class="plain" data-plan="close-scroll">返回牌库</button>
      </div>
      <div class="scroll-slots" aria-label="点选秘卷或拖动互换">${slots.map((id,i)=>`<button data-edit-scroll="${i}" aria-pressed="${i===slot}">
        ${id?portrait(gl,'scroll',id):icon('plus')}<b>${cardName('scroll',id)}</b></button>`).join('')}</div>
      <div class="scroll-filters">${['',...Object.keys(SCROLL_CATEGORY_INFO)].map(c=>
        `<button data-school="${c}" aria-pressed="${c===this.scrollFilter}">${c ? SCROLL_CATEGORY_INFO[c as keyof typeof SCROLL_CATEGORY_INFO].shortName : '全部'}</button>`).join('')}</div>
      <div class="scroll-rack" data-scroll="candidates-${this.scrollFilter}">${this.scrollCandidates(s,gl)}</div>
      <div class="scroll-confirm" aria-live="polite">${this.scrollConfirmation(s)}</div>
    </div>`;
  }

  private scrollPair(s:SaveSlotData,id:string) {
    return scrollPairs(id).find(p=>s.deckScrolls.some((v,i)=>v===p.id && i!==this.scrollSlot));
  }

  private scrollCandidates(s:SaveSlotData,gl:GlEngine) {
    return s.unlockedScrolls.filter(id=>!s.deckScrolls.includes(id) &&
      (!this.scrollFilter || SECRET_SCROLLS[id].category===this.scrollFilter)).map(id=>{
        const sc=SECRET_SCROLLS[id], cat=SCROLL_CATEGORY_INFO[sc.category];
        return `<button data-learn="${id}" aria-pressed="${id===this.scrollChoice}" style="--tint:${cat.color}">
          <span class="binding">${portrait(gl,'scroll',id)}</span>
          <span><b>${sc.name}</b><small>${cat.shortName} · ${sc.reusable?'循环':'消耗'}${this.scrollPair(s,id)?' · 可联动':''}</small></span>
          <em aria-label="${sc.cost} 灵力">${sc.cost}</em></button>`;
      }).join('')||'<p>暂无可换秘卷，可在全册查看解锁方式。</p>';
  }

  private scrollConfirmation(s:SaveSlotData) {
    const slot=this.scrollSlot, old=slotsOf(s,'scroll')[slot], choice=this.scrollChoice;
    const card=SECRET_SCROLLS[choice];
    const plan=card && propose(s,'scroll',slot,choice);
    const pair=card && this.scrollPair(s,choice);
    return `${card&&plan.ok?`<b>${cardName('scroll',old)} → ${card.name} · 均耗 ${deckCost(plan.draft).average} 灵力</b>
          <p>${card.shortTag}${pair?' · 配合'+SECRET_SCROLLS[pair.id].name:''}</p>${partyPreview(s,plan.draft)}`:
          `<p>${slotNames.scroll[slot]} · ${old?cardName('scroll',old):'空位'}，点选秘卷更换，拖动槽位互换。</p>`}
        <div class="pair">${old?'<button class="quiet" data-plan="remove-scroll">移出</button>':''}
          ${card?`<button class="plain" data-details="${choice}">效果详情</button>`:''}
          <button class="imperial" data-plan="commit-scroll" ${card&&plan.ok?'':'disabled'}>${old?'确认更换':'加入牌库'}</button>
        </div>`;
  }

  /** Swapping the target slot changes which other manuscripts can pair.
   * Choosing a candidate changes only the comparison and pressed state. */
  private previewScroll(picker:HTMLElement,host:MythborneApp,button:HTMLButtonElement) {
    const s=host.save, b=button.dataset;
    const rack=picker.querySelector<HTMLElement>('.scroll-rack')!;
    this.scrollChoice=b.learn||'';
    if(b.learn) {
      rack.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      button.setAttribute('aria-pressed','true');
    } else {
      if(b.editScroll!==undefined) {
        this.scrollSlot=Math.min(Number(b.editScroll),s.deckScrolls.length);
        picker.querySelector<HTMLElement>('[data-pick="scroll"]')!.dataset.pickSlot=String(this.scrollSlot);
        picker.querySelectorAll<HTMLElement>('[data-edit-scroll]').forEach(el=>{
          el.setAttribute('aria-pressed',String(Number(el.dataset.editScroll)===this.scrollSlot));
        });
      } else if(b.school!==undefined) {
        if(b.school!==this.scrollFilter)rack.scrollTop=0;
        this.scrollFilter=b.school;
        rack.dataset.scroll='candidates-'+b.school;
        picker.querySelector('.scroll-filters [aria-pressed=true]')?.setAttribute('aria-pressed','false');
        button.setAttribute('aria-pressed','true');
      }
      rack.innerHTML=this.scrollCandidates(s,host.gl);
    }
    picker.querySelector('.scroll-confirm')!.innerHTML=this.scrollConfirmation(s);
    if(b.learn) {
      // The comparison footer can grow. Scroll the candidates, never the board.
      const box=button.getBoundingClientRect(),bounds=rack.getBoundingClientRect();
      if(box.bottom>bounds.bottom)rack.scrollTop+=box.bottom-bounds.bottom+2;
      else if(box.top<bounds.top)rack.scrollTop-=bounds.top-box.top+2;
    }
  }

  private synergy(s: SaveSlotData,gl:GlEngine) {
    const res=computeResonance(s.equippedTreasures);
    const members=s.formation.filter((id):id is string=>!!id);
    const bonds=bondProgress(members).sort((a,b)=>b.tier-a.tier ||
      (a.members.length-a.count)-(b.members.length-b.count));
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
      <h3 class="bond-title">人物羁绊</h3>
      <p>同组齐上阵生效，换下任一人失效，换位不变。</p>
      ${bonds.map(b=>{
        const names=b.members.map(id=>DEITIES[id].name).join('、');
        const missing=b.members.filter(id=>!members.includes(id)).map(id=>DEITIES[id].name);
        return `<section class="character-bond" data-lit="${!!b.tier}" style="--line:${b.tier?'var(--jade)':'var(--brass)'}">
          <h4><b>${b.rank}</b> ${b.name} <small>${b.tier?'已激活':b.count+' / '+b.members.length+' 人'}</small></h4>
          <p class="bond-party">${b.tier?names:'还差 · '+missing.join('、')}</p>
          ${!b.tier && b.count?`<p>已上阵 · ${b.members.filter(id=>members.includes(id)).map(id=>DEITIES[id].name).join('、')}</p>`:''}
          <p>${b.bonusText}</p></section>`;
      }).join('')}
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
    const bosses=stage.enemies.filter(u=>u.isBoss);
    const boss=bosses[0] && DEITIES[bosses[0].deityId];
    const heading=boss ? bosses.map(u=>DEITIES[u.deityId].name).join('、') : place;
    const notes=stage.bossMechanicSummary || stage.tacticalTip;
    const [lead, ...rest]=notes.split(/(?<=。)/u);
    return `<aside class="scouting enemy-scroll">
      <div data-scroll="enemy-${stage.id}" class="scout-content">
        <div class="scout-banner"><div class="omen" style="--omen-x:${(stage.chapter-1)%2*100}%;--omen-y:${Math.floor((stage.chapter-1)/2)*50}%" aria-hidden="true"></div>
          ${boss?`<div class="scout-portrait" aria-hidden="true">${portrait(gl,'deity',boss.id)}</div>`:''}
          <h3 class="${heading.length>5?'long-name':''}">${boss?`<em>${bosses.length>1?'双首领':'首领'}</em>`:''}${esc(heading)}</h3>
          <small><span>${mapLevel(stage)}</span>${encounter?'<span>'+esc(encounter)+'</span>':''}</small></div>
        <h4>敌方站位 <button class="quiet" data-plan="suggest-counter">克制阵容 ›</button></h4>
        <div class="enemy-grid">${Array.from({length:6},(_,i)=>{
          const u=stage.enemies.find(v=>v.slot===i);
          if (!u) return '<span aria-hidden="true">◇</span>';
          const d=DEITIES[u.deityId];
          return `<button data-scout="${i}" aria-pressed="${i===this.scout}" class="${u.isBoss?'boss':''}" aria-label="${d.name} ${u.level}级" title="${u.level}级 · ${ELEMENT_INFO[d.element].name} · 查看招式">
            <div class="enemy-face">${portrait(gl,'deity',d.id)}</div><b>${u.isBoss?'<span>首领</span>':''}${d.name}</b><small>${u.level}</small>
            <em style="color:${ELEMENT_INFO[d.element].color}">${ELEMENT_INFO[d.element].name}</em></button>`;
        }).join('')}</div>
        ${detail?`<section class="enemy-detail">
          <h4>${detail.name} · ${target.level}级 · ${ELEMENT_INFO[detail.element].name} · ${roleName[detail.role]}<button class="quiet" data-scout="-1">收起</button></h4>
          ${[detail.passive,detail.basic,detail.ultimate].map(a=>`<p><b>${a.name}</b> · ${formatSkillText(a.desc, { scaled: false })}</p>`).join('')}</section>`:
          `<section class="enemy-note">
            <h4>敌阵提示 ${stage.enemyArrayId?`<small>${SECRET_SCROLLS[stage.enemyArrayId].name}</small>`:''}</h4>
            <p>${formatSkillText(lead, { scaled: false })}</p>
            ${rest.length?`<details><summary>更多</summary><p>${formatSkillText(rest.join(''),{scaled:false})}</p></details>`:''}
          </section>`}
        <h4>${prizes.firstClear?'首通奖励':'通关奖励'}</h4>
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
    // Preload the displayed formation, including changes made in the squad
    // editor. An explicit launch retries a failed speculative request.
    void gl.loadBattleAssets(true,stage.scene,battlePaintings(s,stage)).catch(()=>{});
    const compact = [['route','选关'],['squad','阵容'],['enemy','敌情']];
    const d=s.formation.filter(Boolean).length;
    return `<main class="workbench campaign interactive${this.recommender?' choosing':''}" data-pane="${this.pane}">
      <div class="campaign-mobile">${compact.map(([k,v])=>`<button data-pane-to="${k}" aria-pressed="${this.pane===k}">${v}</button>`).join('')}</div>
      ${this.route(s,stage,gl)}
      <section class="strategy-board ${this.tab==='formation'&&!this.recommender?'on-stage':'lacquer'}">${this.tab==='formation'&&!this.recommender?'':corners}
        <nav class="book-tabs">${(Object.keys(sectionName) as Section[]).map(k=>
          `<button data-camp-tab="${k}" aria-pressed="${this.tab===k}">${sectionName[k]}${k==='deck'&&deck.size<MAX_DECK?` <small>${deck.size}/${MAX_DECK}</small>`:''}</button>`).join('')}</nav>
        <div class="squad-content" data-tab="${this.tab}" data-scroll="board-${this.tab}${this.scrollSlot>=0?'-edit':''}${this.pending?.id??''}${this.recommender?'-rec-'+this.recommender.mode:''}" tabindex="0">
          ${this.tab==='formation'?this.formation(s,gl,stage):this.tab==='deck'?this.deck(s,gl):this.tab==='synergy'?this.synergy(s,gl):this.presets(s,gl)}
        </div>
      </section>
      ${this.enemy(gl,s,stage)}
      <div class="sortie">
        <div class="sortie-summary"><b>${stage.chapter===6?`无尽 ${stage.stageNum}`:stage.id+' · '+stage.name.split(' · ')[0]}</b>
          <small>${d?`${d} 名神将 · ${deck.size} 张牌`:'请先上阵神将'}</small></div>
        <button class="plain" data-plan="mode" aria-pressed="${!!settings.autoPlayCards}" aria-label="智能出牌"><span>${settings.autoPlayCards?'智能出牌':'手动出牌'}</span><i aria-hidden="true"></i></button>
        <button class="imperial" id="btn-launch-battle" data-plan="launch" ${d && !this.pending && !this.recommender && this.scrollSlot<0?'':'disabled'}>出征</button>
      </div>
    </main>`;
  }

  syncMode(root:HTMLElement,auto=false) {
    const mode=root.querySelector<HTMLButtonElement>('[data-plan="mode"]');
    if(!mode)return;
    mode.setAttribute('aria-pressed',String(auto));
    mode.querySelector('span')!.textContent=auto?'智能出牌':'手动出牌';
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
      } else if(e.key==='Escape' && this.recommender) {
        this.recommender=null;
        host.renderUi();
        document.querySelector<HTMLButtonElement>('#btn-auto-form')?.focus({preventScroll:true});
      }
    };
    let command=0;
    page.onclick=e=>{
      const button=(e.target as Element).closest('button');
      if (!button || button.disabled) return;
      const seq=++command;
      const b=button.dataset;
      if(b.learn || b.school!==undefined || b.editScroll!==undefined) {
        const picker=button.closest<HTMLElement>('.scroll-picker');
        if(picker) {
          host.power.settle();
          this.previewScroll(picker,host,button);
          host.sound.playCardHover();
          return;
        }
      }
      if(b.reserve) {
        // A different reserve choice starts a new command, even if the
        // player gives it exactly the same destination a moment later.
        releaseCommitGuard();
        host.power.settle();
        this.previewReserve(page,s,button);
        host.sound.playCardHover();
        return;
      }
      if(b.plan==='mode') {
        host.power.settle();
        host.setAutoPlay(!host.settings.autoPlayCards);
        this.syncMode(page,host.settings.autoPlayCards);
        host.showToast(host.settings.autoPlayCards?'已开启智能出牌，出征后自动战斗。':'已切到手动，每轮出好牌再点演武。');
        host.sound.playCardHover();
        return;
      }
      const before=formationPower(s).total;
      let update='';
      if (b.editScroll!==undefined) {
        this.scrollSlot=Math.min(Number(b.editScroll),s.deckScrolls.length);
        this.scrollChoice='';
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
        this.pending=null; this.recommender=null;
      } else if (b.paneTo) {
        this.reserveId='';
        this.closeScrollPicker();
        this.pane=b.paneTo as Pane;
        this.pending=null; this.recommender=null;
      } else if (b.recMode && this.recommender) {
        this.recommender={ ...this.recommender, mode:b.recMode as RecommendationMode, index:0, viewIdeal:false };
      } else if (b.recIdx!==undefined && this.recommender) {
        this.recommender={ ...this.recommender, index:Number(b.recIdx), viewIdeal:false };
      } else if (b.recScope && this.recommender) {
        this.recommender={ ...this.recommender, scope:b.recScope as AdoptScope };
      } else if (b.recView && this.recommender) {
        if(b.recView==='playable') protectCommit(e,'[data-plan="adopt"]');
        this.recommender={ ...this.recommender, viewIdeal:b.recView==='ideal' };
      } else if (b.inspectMissing) {
        const [kind, id] = b.inspectMissing.split(':') as [Collection, string];
        if (kind && id && screens[kind]) {
          host.navigate(screens[kind], { focus: id });
          return;
        }
      } else if (b.pick==='deity' && this.reserveId && this.tab==='formation') {
        const plan=propose(s,'deity',Number(b.pickSlot),this.reserveId);
        if (!plan.ok) { host.showToast(plan.reason); return; }
        protectCommit(e,'[data-form-slot]');
        applyLineup(s,plan.draft);
        saveSlot(s);
        update=cardName('deity',this.reserveId)+' · '+slotNames.deity[plan.destination];
        this.reserveId='';
      } else if (b.details || b.pick) {
        // Keep the preview usable until the first book loads. A later
        // command can change the slot while the same button stays mounted.
        const kind=b.details?'scroll':b.pick as Collection;
        const slot=b.details?this.scrollSlot:Number(b.pickSlot);
        host.navigate(screens[kind],{slot,focus:b.details},{
          current:()=>button.isConnected && seq===command,
          leave:()=>{this.reserveId='';this.closeScrollPicker();},
        });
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
        case 'train': {
          const quote=teamTraining(s);
          if(!quote || JSON.stringify(quote)!==b.quote || !trainTeam(s,quote,saveSlot)){
            host.showToast('修行未完成，请检查存档后重试'); return;
          }
          protectCommit(e,'[data-plan="train"], [data-plan="launch"], [data-form-slot]');
          update=quote.reserves?'候补修行完成':'全队修行完成';
          break;
        }
        case 'launch':
          protectCommit(e,'[data-plan="launch"], .skirmish');
          host.startBattle(this.current(s)); return;
        case 'suggest':
          this.reserveId=''; this.closeScrollPicker(); this.pending=null;
          this.recommender={ mode:'best_owned', index:0, scope:'full', viewIdeal:false }; break;
        case 'suggest-counter':
          this.reserveId=''; this.closeScrollPicker(); this.pending=null;
          this.tab='formation'; this.pane='squad';
          this.recommender={ mode:'stage_counter', index:0, scope:'full', viewIdeal:false }; break;
        case 'cancel': this.pending=null; this.recommender=null; break;
        case 'adopt': {
          const resolved=this.activeRecommendation(s,this.current(s));
          if (!resolved || !this.recommender) return;
          const { rec } = resolved;
          if (this.recommender.viewIdeal || !rec.playable.formation.some(Boolean)) return;
          const draft=this.draft(s,rec,this.recommender.scope);
          protectCommit(e,'[data-plan="launch"], [data-plan="mode"], [data-form-slot]');
          const label=this.recommender.scope==='formation_only'?'仅调整神将':rec.shortTitle;
          applyLineup(s,this.recommender.scope==='formation_only' ? {...s,formation:draft.formation} : draft);
          this.recommender=null;
          saveSlot(s);
          const after=formationPower(s).total;
          if (after===before) {
            host.showToast(`已调整 · ${label}，可撤销`);
          } else {
            update=`已调整 · ${label}`;
          }
          break;
        }
        case 'store': {
          const preset=saveCurrentAsPreset(s,this.presetName);
          if (preset) { protectCommit(e,'[data-plan="store"]'); this.presetName=''; host.showToast(`已保存「${preset.name}」`); }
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
      if (this.recommender && (b.plan==='suggest' || b.plan==='suggest-counter' || b.recMode || b.recIdx!==undefined || b.recScope || b.recView || b.selectStage || b.selectCh)) {
        const board=document.querySelector('.squad-content');
        if (board) board.scrollTop=0;
        const active=b.recIdx!==undefined?'[data-rec-idx][aria-pressed=true]':b.recScope?'[data-rec-scope][aria-pressed=true]':'[data-rec-mode][aria-pressed=true]';
        board?.querySelector<HTMLElement>(active)?.focus({preventScroll:true});
      } else if (b.plan==='cancel' || b.plan==='adopt') {
        document.querySelector<HTMLElement>('#btn-auto-form')?.focus({preventScroll:true});
      }
      if (b.bonds!==undefined) {
        document.querySelector('.squad-content .bond-title')?.scrollIntoView({block:'start'});
      }
      if (b.scout && this.scout>=0) {
        const at=document.querySelector<HTMLElement>('.scout-content');
        const block=at?.querySelector('.enemy-detail');
        if (at && block) {
          const bottom=block.getBoundingClientRect().bottom-at.getBoundingClientRect().bottom;
          const top=block.getBoundingClientRect().top-at.getBoundingClientRect().top;
          if (bottom>0) at.scrollBy({top:Math.min(bottom+8,top),behavior:host.reducedMotion?'instant':'smooth'});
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
    if(!scrolls) {
      const resize=this.boardResize=new ResizeObserver(()=>{
        field.classList.toggle('free-drag',scroller.scrollHeight<=scroller.clientHeight+1);
      });
      resize.observe(scroller);
      resize.observe(field);
      const training=page.querySelector('.training-plan');
      if(training)resize.observe(training);
    }
    page.querySelectorAll<HTMLButtonElement>(selector+', [data-reserve]').forEach(el=>{
      const suppressTap=bindDragClick(el);
      el.oncontextmenu=e=>{if((e as PointerEvent).pointerType==='touch') e.preventDefault();};
      el.onpointerdown=e=>{
        if (!e.isPrimary || e.button!==0 || this.cancelDrag) return;
        suppressTap(false);
        const reserve=el.dataset.reserve;
        if(e.pointerType==='touch') {
          const start=e.target as Element;
          // A pan can cross the drag threshold before the browser dispatches
          // pointercancel. Leave the native lanes alone, including their sound.
          if(reserve && !start.closest('[data-reserve]>i'))return;
          if(!reserve && !scrolls && !start.closest('.commander') && !field.classList.contains('free-drag'))return;
        }
        const source=reserve?-1:position(el);
        const list=slotsOf(host.save,kind);
        const id=reserve||list[source];
        if (!id) return;
        const x=e.clientX,y=e.clientY;
        let ghost:HTMLElement|undefined, target:HTMLElement|null=null;
        let radius=0;
        const hit=(v:PointerEvent)=>document.elementFromPoint(v.clientX,v.clientY)?.closest<HTMLElement>(selector)??null;
        const cleanup=(cancelled=false)=>{
          this.cancelDrag=undefined;
          suppressTap(cancelled || !!ghost);
          window.removeEventListener('blur',interrupt);
          window.removeEventListener('resize',interrupt);
          window.removeEventListener('pagehide',interrupt);
          window.removeEventListener('keydown',escape,{capture:true});
          document.removeEventListener('visibilitychange',interrupt);
          document.removeEventListener('lostpointercapture',lostCapture,{capture:true});
          target?.classList.remove('aimed');
          if(ghost) {
            ghost.remove();
            if(!scrolls)host.gl.gallery.prune();
          }
          el.classList.remove('moving');
          el.onpointercancel=el.onpointermove=el.onpointerup=null;
        };
        // A release in another tab need not send pointerup to this card.
        const interrupt=()=>{
          cleanup(true);
          if(el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
        };
        const escape=(key:KeyboardEvent)=>{
          if(key.key!=='Escape')return;
          key.preventDefault();
          key.stopPropagation();
          interrupt();
        };
        const lostCapture=(v:PointerEvent)=>{
          // If the original slot has been replaced, capture loss targets the document.
          if(v.pointerId===e.pointerId && (v.target===el || !el.isConnected)) cleanup(true);
        };
        el.setPointerCapture(e.pointerId);
        this.cancelDrag=interrupt;
        window.addEventListener('blur',interrupt);
        window.addEventListener('resize',interrupt);
        window.addEventListener('pagehide',interrupt);
        window.addEventListener('keydown',escape,{capture:true});
        document.addEventListener('visibilitychange',interrupt);
        document.addEventListener('lostpointercapture',lostCapture,{capture:true});
        el.onpointermove=v=>{
          if (v.pointerId!==e.pointerId) return;
          if (v.pointerType==='mouse' && !v.buttons) return interrupt();
          if (!ghost && Math.hypot(v.clientX-x,v.clientY-y)<10) return;
          const next=hit(v);
          if (!ghost) {
            ghost=document.createElement('div'); ghost.className='moving-card'; ghost.dataset.hint='松手取消';
            ghost.setAttribute('aria-hidden','true');
            const size=Math.min(115,Math.max(62,innerWidth*.09));
            ghost.style.width=size+'px';
            radius=Math.ceil(size*(scrolls?.56:.64));
            ghost.innerHTML=portrait(host.gl,kind,id,'card',host.save.roster[id]?.awakened); page.appendChild(ghost);
            if(!scrolls)host.gl.gallery.register(ghost);
            el.classList.add('moving'); host.sound.playCardLift();
          }
          // Lift clear of the finger while leaving room for the horizontal
          // power readout and the tilted portrait at all four viewport edges.
          const gx=Math.max(88,Math.min(innerWidth-88,v.clientX));
          const gy=Math.max(radius+42,Math.min(innerHeight-radius-12,v.clientY-radius-(e.pointerType==='touch'?25:16)));
          ghost.style.transform=`translate3d(${gx}px,${gy}px,0) translate(-50%,-50%)`;
          if (next===target) return;
          target?.classList.remove('aimed');
          target=next;
          delete ghost.dataset.change;
          if (target && el!==target) {
            const preview=propose(host.save,kind,position(target),id);
            if (!preview.ok) {
              ghost.dataset.hint=preview.reason;
              return;
            }
            target.classList.add('aimed');
            const action=reserve?'上阵':preview.action==='swap'?'交换':'移至';
            const diff=scrolls?0:formationPower(preview.draft).total-formationPower(host.save).total;
            ghost.dataset.change=diff<0?'loss':diff>0?'gain':'same';
            ghost.dataset.hint=action+' · '+slotNames[kind][preview.destination]+(diff?' '+(diff>0?'+':'−')+fmt(Math.abs(diff)):'');
          } else ghost.dataset.hint='松手取消';
        };
        el.onpointercancel=v=>{if(v.pointerId===e.pointerId)cleanup(true);};
        el.onpointerup=v=>{
          if (v.pointerId!==e.pointerId) return;
          const drop=ghost?hit(v):null;
          cleanup();
          if (!drop || drop===el || !field.contains(drop) || !page.isConnected) return;
          const destination=position(drop);
          const plan=propose(host.save,kind,destination,id);
          if (!plan.ok) { host.showToast(plan.reason); return; }
          const before=scrolls?0:formationPower(host.save).total;
          this.reserveId='';
          if(scrolls) this.closeScrollPicker();
          const a=el.getBoundingClientRect(), b=drop.getBoundingClientRect();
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
          if (host.reducedMotion) return;
          const moved=document.querySelector<HTMLElement>(`.squad-field [data-form-slot="${destination}"]`);
          moved?.animate([{translate:'0 -12px',scale:'.95',filter:'brightness(1.3)'},{translate:'0 1px',scale:'1.026',offset:.61},{translate:'0 0',scale:'1',filter:'none'}],225);
          if(plan.action==='swap') {
            const other=document.querySelector<HTMLElement>(`.squad-field [data-form-slot="${source}"]`);
            other?.animate([{translate:`${b.x-a.x}px ${b.y-a.y}px`,opacity:.65,zIndex:2},{translate:'0 0',opacity:1,zIndex:2}],
              {duration:210,easing:'cubic-bezier(.16,.85,.3,1)'});
          }
        };
      };
    });
  }
}
