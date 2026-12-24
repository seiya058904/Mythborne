import { vaultCover } from './vault';
import { assetUrl } from '../assets';
import { CHAPTER_INFO } from '../data/campaign';
import { DEITIES, DEITY_PATH_INFO, ELEMENT_INFO, FACTION_INFO } from '../data/deities';
import { PACK_TIERS } from '../data/packs';
import { SCROLL_CATEGORY_INFO, SECRET_SCROLLS } from '../data/scrolls';
import { computeResonance, TREASURES, TREASURE_PACK_TIERS } from '../data/treasures';
import { accessibleStages, nextStage, stagePrizes, suggestFormation } from '../engine/campaignPlan';
import { computeSynergies } from '../engine/battleEngine';
import { slotNames, slotsOf, type Collection } from '../engine/loadout';
import { partyPreview, powerMark, squadSeal } from './powerDisplay';
import { cardPower, formationPower } from '../engine/power';
import { applyPreset, saveCurrentAsPreset, saveSlot } from '../engine/saveManager';
import type { GlEngine } from '../render/glEngine';
import type { SaveSlotData, StageDef } from '../types';
import type { MythborneApp } from './app';
import { cardName, deckCost, entry, lineupSummary, portrait, roleName } from './catalogue';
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

  reset(s: SaveSlotData) {
    this.selection = nextStage(s).id;
    this.tab='formation';
    this.pane='squad';
    this.pending=null;
    this.presetName='';
    this.proposal=null;
    this.scout=-1;
  }
  select(id: string) {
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
    return `<div class="squad-field ${draft?'draft':''}">
      <div class="war-compass" aria-hidden="true">${astrolabe}</div>
      ${s.formation.map((id,i)=>{
      const pos = slotNames.deity[i];
      const d=id?DEITIES[id]:null;
      const o=id?entry(s,'deity',id):null;
      const empty = s.formation.filter(Boolean).length===5?'可移位':'上阵';
      return `<button data-form-slot="${i}" ${draft?'disabled':actionButton('deity',i)} class="fighter ${o?'':'vacant'}"
          style="--tier:${o?.color||'#c4a165'}" aria-label="${pos} ${d?.name||empty}">
        ${o && d?`<div class="commander"><div class="war-portrait">${portrait(gl,'deity',o.id,'card',o.awakened)}</div>
          <span class="level-mark">${o.level}级</span>
          <span class="element-mark" style="--element:${ELEMENT_INFO[d.element].color}">${ELEMENT_INFO[d.element].name}</span>
          ${o.upgrades.length && !draft?alertDot(`可${o.upgrades.join('、')}`):''}</div>
          <div class="hero-name"><b>${o.name}</b><small>${pos}·${o.role}</small></div>${powerMark(o.power)}` :
          `<div class="commander">${astrolabe}${icon('plus')}</div><b>${empty}</b><small>${pos}</small>`}
      </button>`;
    }).join('')}</div>`;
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
    const count=s.formation.filter(Boolean).length;
    const res=computeResonance(s.equippedTreasures);
    return `<div class="arrange-heading"><h3>神将 <small>${count} / 5</small></h3>
      ${squadSeal(s)}
      <button class="plain" id="btn-auto-form" data-plan="suggest">推荐阵容</button></div>
      ${this.field(s,gl)}
      <div class="arrange-heading"><h3>灵宝</h3><button class="quiet attunement" data-camp-tab="synergy">${res.title.split(' · ')[0]} ›</button></div>
      <div class="relic-rack">${s.equippedTreasures.map((id,i)=>{
        const o=id?entry(s,'treasure',id):null;
        return `<button ${actionButton('treasure',i)} aria-label="灵宝${i+1} ${o?.name||'空位'}" style="--tier:${o?.color||'#b98452'}">
          ${o?`<div class="relic-stand">${portrait(gl,'treasure',o.id,'relic')}</div><div><b>${o.name}</b>
            <small>${o.group.slice(0,2)} · ${o.level}级</small>${powerMark(o.power)}</div>${o.upgrades.length?alertDot(o.upgrades.join('、')):''}`:
            `${icon('plus')}灵宝${i+1}`}</button>`;
      }).join('')}</div>
      <p class="command-tip">点选换将或灵宝，拖动神将可调整站位。</p>`;
  }

  private deck(s: SaveSlotData, gl: GlEngine) {
    const deck=deckCost(s);
    return `<div class="arrange-heading"><h3>战术牌 <small>${deck.size} / 12</small></h3><span>牌库战力 <strong>${fmt(formationPower(s).deck)}</strong> · 均耗 ${deck.average}</span></div>
      <p class="command-tip">点击卡牌可替换对应神将、灵宝或秘卷。</p>
      ${(['scroll','deity','treasure'] as const).map((k,i)=>`<section class="card-row" data-kind="${k}">
        <h4>${['自选秘卷','神将专属','灵宝主动'][i]}</h4>
        <div class="scroll-rack">${slotsOf(s,k).map((id,slot)=>{
          if (!id) return k==='scroll'?`<button ${actionButton(k,slot)}>${icon('plus')} 选择秘卷</button>`:'';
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
        <h3>${res.title.replace(/ \([0-3]-[0-3]-[0-3]\)$/,'')}</h3>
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
    const extra=[companion && DEITIES[companion].name+(prizes.duplicate?' · 重复转修为':'入册'),prizes.bonusPack && PACK_TIERS[prizes.bonusPack].name,prizes.bonusTreasurePack && TREASURE_PACK_TIERS[prizes.bonusTreasurePack].name,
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
          `<button data-camp-tab="${k}" aria-pressed="${this.tab===k}">${sectionName[k]}${k==='deck'?` ${deck.size}/12`:''}</button>`).join('')}</nav>
        <div class="squad-content" data-tab="${this.tab}" data-scroll="board-${this.tab}${this.pending?.id??''}${!!this.proposal}" tabindex="0">
          ${this.tab==='formation'?this.formation(s,gl):this.tab==='deck'?this.deck(s,gl):this.tab==='synergy'?this.synergy(s,gl):this.presets(s,gl)}
        </div>
      </section>
      ${this.enemy(gl,s,stage)}
      <div class="sortie">
        <div class="sortie-summary"><b>${stage.chapter===6?`无尽 ${stage.stageNum}`:stage.id+' · '+stage.name.split(' · ')[0]}</b>
          <small>${d?`${d} 名神将 · ${deck.size} 张牌`:'请先上阵神将'}</small></div>
        <button class="plain" data-plan="mode" aria-pressed="${settings.autoPlayCards}" aria-label="智能出牌"><span>${settings.autoPlayCards?'智能出牌':'手动出牌'}</span><i aria-hidden="true"></i></button>
        <button class="imperial" id="btn-launch-battle" data-plan="launch" ${d && !this.pending && !this.proposal?'':'disabled'}>出征</button>
      </div>
    </main>`;
  }

  bind(host: MythborneApp) {
    const page = document.querySelector<HTMLElement>('.campaign.workbench');
    if (!page) return;
    const s = host.save;
    const nameInput=page.querySelector<HTMLInputElement>('#preset-name');
    if (nameInput) nameInput.oninput=()=>{this.presetName=nameInput.value;};
    page.onclick=e=>{
      const button=(e.target as Element).closest('button');
      if (!button || button.disabled) return;
      const b=button.dataset;
      const before=formationPower(s).total;
      let update='';
      if (b.selectCh) {
        const stages=accessibleStages(s).filter(st=>st.chapter===Number(b.selectCh));
        this.select((stages.find(st=>!s.clearedStages.includes(st.id)) || stages[0]).id);
      } else if (b.selectStage) {
        this.select(b.selectStage);
      } else if (b.scout) {
        this.scout=Number(b.scout)===this.scout?-1:Number(b.scout);
      } else if (b.campTab) {
        this.tab=b.campTab as Section;
        this.pending=null; this.proposal=null;
      } else if (b.paneTo) {
        this.pane=b.paneTo as Pane;
        this.pending=null; this.proposal=null;
      } else if (b.pick) {
        host.navigate(screens[b.pick as Collection],{slot:Number(b.pickSlot)});
        return;
      } else if (b.loadPreset || b.overwrite) {
        this.pending={ id:(b.loadPreset || b.overwrite)!,overwrite:!!b.overwrite };
      } else switch(b.plan) {
        case 'launch':
          host.startBattle(this.current(s)); return;
        case 'mode':
          host.setAutoPlay(!host.settings.autoPlayCards);
          host.showToast(host.settings.autoPlayCards?'自动组合出牌，布阵后可直接观战。':'每轮由你先出牌，再开始演武。'); break;
        case 'suggest': this.proposal=suggestFormation(s,this.current(s)); break;
        case 'cancel': this.pending=null; this.proposal=null; break;
        case 'adopt':
          if (!this.proposal) return;
          s.formation=[...this.proposal]; this.proposal=null; saveSlot(s);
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
    this.bindDragPreview(page,host);
  }

  /** A drag between two formation slots opens the same review as a tap. */
  private bindDragPreview(page: HTMLElement, host: MythborneApp) {
    const field = page.querySelector<HTMLElement>('.squad-field:not(.draft)');
    const scroller = field?.closest<HTMLElement>('.squad-content');
    if (!scroller || !field) return;
    // With no vertical overflow the entire card can lift. Otherwise keep
    // native scrolling on names and stats, with a two-axis portrait grip.
    field.classList.toggle('free-drag',scroller.scrollHeight<=scroller.clientHeight+1);
    field.querySelectorAll<HTMLButtonElement>('[data-form-slot]:enabled').forEach(el=>{
      el.oncontextmenu=e=>{if((e as PointerEvent).pointerType==='touch') e.preventDefault();};
      el.onpointerdown=e=>{
        if (!e.isPrimary || e.button!==0 || page.querySelector('.moving-card')) return;
        const id=host.save.formation[Number(el.dataset.formSlot)];
        if (!id) return;
        const x=e.clientX,y=e.clientY;
        let ghost:HTMLElement|undefined, target:HTMLElement|null=null;
        const cleanup=()=>{
          target?.classList.remove('aimed');
          ghost?.remove(); el.classList.remove('moving');
          el.onpointercancel=el.onpointermove=el.onpointerup=el.onlostpointercapture=null;
        };
        el.setPointerCapture(e.pointerId);
        el.onpointermove=v=>{
          if (v.pointerId!==e.pointerId || !ghost && Math.hypot(v.clientX-x,v.clientY-y)<10) return;
          if (!ghost) {
            ghost=document.createElement('div'); ghost.className='moving-card';
            ghost.innerHTML=portrait(host.gl,'deity',id,'card',host.save.roster[id]?.awakened); page.appendChild(ghost);
            el.classList.add('moving'); host.sound.playCardLift();
          }
          ghost.style.transform=`translate3d(${v.clientX}px,${v.clientY}px,0) translate(-50%,-50%) rotate(-5deg)`;
          target?.classList.remove('aimed');
          target=document.elementFromPoint(v.clientX,v.clientY)?.closest<HTMLElement>('[data-form-slot]:enabled')??null;
          if (target && el!==target) target.classList.add('aimed');
        };
        el.onpointercancel=el.onlostpointercapture=cleanup;
        el.onpointerup=()=>{
          cleanup();
          if (!ghost) return;
          const block=(ev:MouseEvent)=>{ev.stopPropagation(); ev.preventDefault();};
          el.addEventListener('click',block,{once:true,capture:true});
          setTimeout(()=>el.removeEventListener('click',block,true),100);
          if (target && target!==el) host.navigate('roster',{slot:Number(target.dataset.formSlot),focus:id});
        };
      };
    });
  }
}
