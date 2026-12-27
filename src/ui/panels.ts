import { formationPower, tacticPower } from '../engine/power';
import { HAND_LIMIT, PLAYS_PER_ROUND } from '../engine/handRules';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { deityAspect } from '../data/apotheosis';
import { powerLedger, powerMark } from './powerDisplay';
import { cardName, portrait } from './catalogue';
import { previousSlot, originalSlots, migrationReceipt, deleteSlot, listAllSlots, persistSettings, previewBackup, saveSlot, slotBackupText, slotIssue } from '../engine/saveManager';
import type { BattleState, SaveSlotData, SettingsData } from '../types';
import type { MythborneApp } from './app';
import { fmt, icon, jewel } from './insignia';
import { escapeHtml } from './ornament';
import { formatSkillText } from './richText';
import './panels.css';
import './preferences.css';

export type PanelKind = 'settings'|'slots'|'piles'|'power'|'retreat'|'orders'|'inspect';
type Confirmation = { slot:number; kind:'restore'|'reset'; save:SaveSlotData; scroll:number };
const titles = { settings:'设置', slots:'本地存档', piles:'战术牌库', power:'全阵战力', retreat:'撤退确认', orders:'战况 · 已暂停', inspect:'战阵详情 · 已暂停' };
const captions = { settings:'设置', slots:'存档', piles:'牌库', power:'战力', retreat:'撤退', orders:'战况', inspect:'详情' };
function paperHeader(tab:PanelKind) {
  const seal=`<svg aria-hidden="true" viewBox="0 0 16 24"><rect x="1" y="1" width="14" height="22" rx="4" fill="#ae291b"/><path stroke="#ffefd1" fill="none" d="M4 5h7M4 8h8M6 5v6h5M4 14h8M6 14v5M10 14v5M3 17l2 2M12 17v3"/></svg>`;
  return `<header><h2>${captions[tab]}${seal}</h2>
    <button class="pref-close" data-close-modal="1" aria-label="关闭${captions[tab]}">${icon('close')}</button></header>`;
}
const quality = { auto:'自动', high:'高', medium:'中', low:'低' };
const speeds = ['1×','2×','极速'];

const detailLevels = {
  high:'完整光影与粒子',
  medium:'兼顾细节和流畅度',
  low:'简化特效，更流畅',
};
function qualityNote(s:SettingsData, tier:MythborneApp['gl']['qualityTier']) {
  if (s.quality!=='auto') return detailLevels[s.quality];
  return `当前${quality[tier]}画质 · 随帧率调整`;
}
function speedNote(s:SettingsData) {
  if (s.battleSpeed===3) return '跳过演出，快速结算';
  if (s.skipUltCutscene) return '略过特写，保留招式和伤害';
  return s.battleSpeed===2?'加快战斗，保留特写':'完整演出，逐次显示伤害';
}
function listeningNote(s:SettingsData) {
  if (s.muted) return '取消静音即可试听';
  if (!s.masterVol) return '调高总音量即可试听';
  if (!s.sfxVol) return '调高音效即可试听';
  return '松开音效滑块即可试听';
}
function playHint(automatic:boolean | undefined) {
  return automatic?'自动选牌并出战':'选好牌后，点「开始演武」';
}
function settingsPanel(app: MythborneApp) {
  const s=app.settings;
  const toggle=(key:'autoPlayCards'|'skipUltCutscene'|'reducedMotion'|'fastReveal'|'muted',id:string,label:string)=>
    `<label class="pref-row"><span>${label}</span>
      <input type="checkbox" role="switch" class="pref-toggle" aria-label="${label}" id="set-${id}"
        data-setting="${key}" ${s[key]?'checked':''} ${key==='autoPlayCards'?'aria-describedby="hint-auto"':''}></label>`;
  const slider=(key:'masterVol'|'bgmVol'|'sfxVol',id:string,title:string)=>`<label class="pref-track">
    <span>${icon(key==='masterVol'?'sound':key==='bgmVol'?'chime':'pulse')}${title}</span>
    <input type="range" data-volume="${key}" id="set-${id}" min="0" max="1" step=".01" value="${s[key]}"
      style="--filled:${s[key]*100}%" aria-label="${title}" aria-valuetext="${Math.round(s[key]*100)}%">
    <output for="set-${id}">${Math.round(s[key]*100)}%</output></label>`;
  const symbols={
    war:'M6 19c5-2 5-4 3-5s-5 2-7-.5c-1-2 1-4 4-4-.4-4 4-6 7-4 1-4 9-4 10 1 1 4-3 6-6 4 3 3 1 6-2 6-4 0-4-2-5-1 0 3-2 4-4 4Z',
    sound:'M9 5 22 2v14a5 3 157 1 1-2-3V7l-9 2v10a5 3 157 1 1-2-3Z',
    picture:'M0 20 7 7l2 4L14 2l10 18-10-9-5 6-2-2ZM6 20l8-7 7 7Z',
  };
  const mark=(id:keyof typeof symbols)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="${symbols[id]}"/></svg>`;
  const heading=(id:keyof typeof symbols,title:string)=>`<h3>${mark(id)}${title}<svg class="pref-cloud" aria-hidden="true" viewBox="0 0 320 25" fill="none">
    <path stroke="#d19b47" stroke-width="1.6" d="M9 7c-15 1-8 17 29 13-21-1-27-7-16-9 13-1 10-9 3-8-6 1-5 6 0 5M2 12c4 4 15 4 25 2"/>
    <path fill="#567061" d="M16 19C72 8 147 28 191 19S277 12 320 17c-66-4-77-1-121 4S74 13 16 19Z"/>
  </svg></h3>`;
  return `<div class="sheet-settings paper-frame preference-scroll">
    ${paperHeader('settings')}
    <div class="paper-content pref-layout" data-pane="war" data-scroll="panel-settings">
      <nav aria-label="设置分类">
        <button data-pref-pane="war" aria-pressed="true">${mark('war')}战斗</button>
        <button data-pref-pane="sound" aria-pressed="false">${mark('sound')}声音</button>
        <button data-pref-pane="picture" aria-pressed="false">${mark('picture')}画面</button>
      </nav>
      <section class="pref-battle">
        ${heading('war','战斗与寻仙')}
        <div class="pref-row">战斗速度<div role="group" aria-label="战斗速度" aria-describedby="pref-speed">
          ${speeds.map((v,i)=>`<button data-pref-speed="${i+1}" aria-pressed="${s.battleSpeed===i+1}">${v}</button>`).join('')}</div></div>
        ${toggle('autoPlayCards','auto','智能出牌')}
        ${toggle('skipUltCutscene','skip-ult','跳过招式特写')}
        ${toggle('fastReveal','fast','自动翻牌')}
      </section>
      <section class="pref-audio">
        ${heading('sound','声音')}
        <button class="pref-listen" data-listen aria-describedby="pref-sound" ${s.muted||!s.masterVol||!s.sfxVol?'disabled':''}>${icon('play')}试听</button>
        ${toggle('muted','muted','全局静音')}
        ${slider('masterVol','master','总音量')}${slider('bgmVol','bgm','音乐')}${slider('sfxVol','sfx','音效')}
      </section>
      <section class="pref-display">
        ${heading('picture','画面')}
        <div class="pref-row">画质<div role="group" aria-label="画质" aria-describedby="pref-quality">
          ${Object.entries(quality).map(([id,name])=>`<button data-set-qual="${id}" aria-pressed="${s.quality===id}">${name}</button>`).join('')}</div></div>
        ${toggle('reducedMotion','reduced','减少动态与闪光')}
        <label class="pref-row"><span>显示帧率</span><input type="checkbox" class="pref-toggle" role="switch"
          id="btn-toggle-perf" aria-label="显示帧率" aria-keyshortcuts="F3" title="显示帧率 · F3" ${app.showPerfHud?'checked':''}></label>
      </section>
      <div class="pref-assist">
        <span data-speed-note id="pref-speed">${speedNote(s)}</span>
        <span data-quality-note id="pref-quality">${qualityNote(s,app.gl.qualityTier)}</span>
        <span data-sound-note id="pref-sound">${listeningNote(s)}</span>
        <span id="hint-auto">${playHint(s.autoPlayCards)}</span>
      </div>
    </div>
    <footer><span role="status" aria-live="polite">自动保存</span>
      ${app.screen==='battle'?'<button data-snapshot title="导出存档（不含本场）">导出存档</button>':'<button data-manage>管理存档</button>'}
      <button class="pref-done" data-close-modal="1">完成</button>
    </footer>
  </div>`;
}

function saveSummary(s:SaveSlotData,gl:MythborneApp['gl']) {
  const crew=s.formation.filter((v):v is string=>!!v).map(id=>{
    const owned=s.roster[id], awakened=!!owned?.awakened;
    const aspect=deityAspect(id,awakened);
    const title=`${cardName('deity',id)}${awakened?' · '+aspect.title:''} ${owned?.level??1} 级`;
    return { id, awakened, title, color:aspect.color };
  });
  const relics=s.equippedTreasures.filter((v):v is string=>!!v);
  const stamp=new Date(s.updatedAt);
  const at=Number.isNaN(stamp.getTime())?'时间未知':stamp.toLocaleString('zh-CN',{hour12:false});
  const cleared=CAMPAIGN_STAGES.filter(stage=>s.clearedStages.includes(stage.id)).length;
  const floor=s.endlessFloor-1;
  const progress=`战役 ${cleared}/${CAMPAIGN_STAGES.length}`;
  return `<div class="profile-info">
    <h3>${escapeHtml(s.playerName)}</h3>
    <time>${at}</time>
    <div class="profile-cast">
      <div class="profile-crew" role="img" aria-label="上阵神将 ${crew.map(c=>c.title).join('、')||'无'}">
        ${crew.map(c=>`<span title="${c.title}" style="--tint:${c.color}" class="${c.awakened?'consecrated':''}">${portrait(gl,'deity',c.id,'card',c.awakened)}</span>`).join('')||'尚未上阵神将'}</div>
      <div class="profile-relics" role="img" aria-label="装备灵宝 ${relics.map(id=>cardName('treasure',id)).join('、')||'无'}">
        ${relics.map(id=>`<span title="${cardName('treasure',id)}">${portrait(gl,'treasure',id,'relic')}</span>`).join('')||'尚未装备灵宝'}</div>
    </div>
    <div class="profile-rank">全阵战力 ${powerMark(formationPower(s).total)}</div>
    <div class="profile-stat"><span>神将 ${Object.keys(s.roster).length}</span><span>灵宝 ${Object.keys(s.treasures).length}</span>
      <span>${progress}</span>${floor>0?`<span>无尽 ${fmt(floor)} 重</span>`:''}</div>
    <div class="profile-funds"><span>${jewel('gold')}修为 ${fmt(s.gold)}</span><span>${jewel('jade')}灵玉 ${fmt(s.jade)}</span><span>道源 ${s.daoSource}</span></div>
  </div>`;
}

function importWarning(old:SaveSlotData, next:SaveSlotData) {
  const absent=Object.keys(old.roster).filter(id=>!next.roster[id]).length;
  const relics=Object.keys(old.treasures).filter(id=>!next.treasures[id]).length;
  const forms=Object.keys(old.roster).filter(id=>old.roster[id].awakened && !next.roster[id]?.awakened).length;
  const stages=CAMPAIGN_STAGES.filter(({id})=>old.clearedStages.includes(id) && !next.clearedStages.includes(id)).length;
  const missing=[old.daoSource>next.daoSource&&`${fmt(old.daoSource-next.daoSource)} 枚道源`,absent&&`${absent} 名神将`,relics&&`${relics} 件灵宝`,forms&&`${forms} 个证道形态`,
    stages&&`${stages} 关进度`,old.endlessFloor>next.endlessFloor&&`无尽 ${fmt(old.endlessFloor-next.endlessFloor)} 重进度`].filter(Boolean);
  return missing.length
    ? `导入将覆盖原档，会减少 ${missing.join('、')}。会保留一份原档，可导出。`
    : '导入将覆盖原档（未检测到进度回退）。系统会自动保留覆盖前的原档副本，可随时导出找回。';
}

function slotsPanel(app:MythborneApp, slots:(SaveSlotData|null)[], intent?:Confirmation) {
  const {save:live,gl}=app;
  if (intent) {
    const {slot,save,kind}=intent, restore=kind==='restore', prior=slots[slot];
    const warning=restore
      ? (prior?importWarning(prior,save):`确认后将载入这份备份至空白存档 ${slot+1}，不会影响其他存档位的进度。`)
      : `将清空存档 ${slot+1} 的收藏、阵容与战役进度，其他存档不受影响。会自动保留重置前副本，也可先下载原档。`;
    return `<section class="restore">
      <div class="restore-note"><div><h3>${restore?'确认导入至':'确认重置'}存档 ${slot+1}</h3>
      <p id="slot-warning" class="${prior?'negative':''}">${warning}</p></div>
      ${prior?`<button data-export="${slot}">备份原档</button>`:''}</div>
      <div class="compare-saves">
      ${prior?`<article class="profile"><h4>原存档</h4>${saveSummary(prior,gl)}</article>`:''}
      ${restore?`<article class="profile current"><h4>备份档</h4>${saveSummary(save,gl)}</article>`:''}
      </div>
    </section>`;
  }
  const old=migrationReceipt(live);
  return `${old?`<p class="notice">旧版材料与经验已自动折算为 ${fmt(old.converted)} 修为，原有神将境界、星级与道法均完整保留。</p>`:''}
    <p class="hint">当前使用存档 ${live.slotIndex+1}。进度保存在本机浏览器，换设备前请先导出。</p>
    <div class="profiles">${slots.map((s,i)=>{
      const here=live.slotIndex===i, issue=slotIssue(i);
      const protectedSlot=!!issue && !s;
      return `<article class="profile ${here?'current':''}" aria-label="存档 ${i+1}">
        <h4>存档 ${i+1}</h4>
        ${s?saveSummary(s,gl):`<div class="empty-slot">
          ${protectedSlot?icon('lock'):'<i aria-hidden="true"></i>'}
          <b>${protectedSlot?'原档已保护':'空白存档'}</b>
          ${protectedSlot?'<span>旧档已锁定，可导出备份</span>':''}</div>`}
        ${issue?`<p class="negative">${escapeHtml(issue)}</p>`:''}
        <div class="profile-actions">
          ${protectedSlot?'':`<button data-switch-slot="${i}" ${here&&!issue?'disabled':''}>${here?(issue?'重新载入':'使用中'):s?'载入':'新建'}</button>`}
          <div>
          ${s||protectedSlot?`<button class="quiet" data-export="${i}" aria-label="导出存档 ${i+1}">导出</button>`:''}
          ${!issue?`<button class="quiet" data-import="${i}" aria-label="导入至存档 ${i+1}">导入</button>`:''}
          ${s&&!issue?`<button class="quiet erase" data-reset-slot="${i}" aria-label="重置存档 ${i+1}">重置</button>`:''}
          ${here && issue?`<button class="quiet" data-snapshot>备份本次进度</button>`:''}
          ${previousSlot(i)?`<button class="quiet" data-previous="${i}">导出覆盖前备份</button>`:''}
          ${([5,4,3] as const).map(v=>originalSlots(i,v).map((_,j,list)=>
            `<button class="quiet" data-original="${i}" data-before="${v}" data-copy="${j}">导出${v===5?' V4 原档':v===4?' V3 原档':'旧档'}${list.length>1?' '+(j+1):''}</button>`
          ).reverse().join('')).join('')}
          </div>
        </div></article>`;
    }).join('')}</div><input type="file" id="backup-file" accept="application/json,.json" hidden>`;
}

export function pileContent(st:BattleState,s:SaveSlotData) {
  // The draw pile is a visible multiset. Never expose the seeded draw order.
  return `<p class="hint"><strong>牌库战力 ${fmt(formationPower(s).deck)}</strong>每轮留牌补至 ${HAND_LIMIT} 张，最多打 ${PLAYS_PER_ROUND} 张，免费换 1 张。满手时抽牌等本轮腾出位置。循环牌下轮起可洗回。</p>
    ${([['手牌',st.hand],['待抽',st.drawPile],['弃牌',st.discardPile],['消耗',st.exhaustPile],['封存',st.sealedPile]] as const).map(([label,cards])=>
      `<section class="pile"><h3>${label} · ${cards.length}</h3>
       ${[...cards].sort((a,b)=>a.cost-b.cost||a.name.localeCompare(b.name,'zh-CN')).map(c=>
        `<details><summary><span class="pile-cost">${c.cost} 灵力</span><b>${c.name}</b><small>${c.sealed?'复活后回到牌库顶':c.reusable?'可循环':'本场消耗'}</small></summary>
          <p>单牌战力 ${fmt(tacticPower(s,c.category,c.sourceId))} · ${formatSkillText(c.desc)}</p></details>`).join('')}</section>`).join('')}`;
}

function download(data:string,index:number,suffix='') {
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  a.href=url;
  a.download=`Mythborne-${index+1}-${new Date().toISOString().slice(0,19).replaceAll(':','')}${suffix}.json`;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}

/** Use a native modal outside the screen root so opening it cannot rebuild
 * the hand, lose document focus, restart an animation or change a target. */
export class GamePanel {
  private dialog=document.createElement('dialog');
  private intent?:Confirmation;
  private tab: PanelKind='settings';
  private slots: (SaveSlotData|null)[]=[];
  private generation=0;

  public show(tab:PanelKind, app:MythborneApp) {
    this.tab=tab;
    this.intent=undefined;
    this.dialog.className='paper-modal';
    this.dialog.setAttribute('aria-label',titles[tab]);
    this.dialog.oncancel=e=>{
      e.preventDefault();
      if(this.intent) this.abandon(app);
      else app.dismissPanel();
    };
    this.dialog.onclick=e=>{
      if (e.target===this.dialog && !this.intent) app.dismissPanel();
    };
    if (!this.dialog.isConnected) document.body.append(this.dialog);
    this.refresh(app);
    if (!this.dialog.open) this.dialog.showModal();
  }
  public hide() {
    this.generation++;
    this.dialog.close();
    this.dialog.replaceChildren();
  }
  private abandon(app:MythborneApp) {
    if (!this.intent) return;
    const {slot,kind,scroll}=this.intent;
    this.intent=undefined;
    this.refresh(app);
    this.dialog.querySelector<HTMLElement>('.paper-content')!.scrollTop=scroll;
    const button=this.dialog.querySelector<HTMLElement>(`[data-${kind==='restore'?'import':'reset-slot'}="${slot}"]`);
    button?.focus({preventScroll:true});
    button?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  public refresh(app:MythborneApp) {
    const id=++this.generation, tab=this.tab, d=this.dialog;
    const scroll=d.querySelector(`.sheet-${tab} .paper-content`)?.scrollTop||0;
    const active=d.contains(document.activeElement)?document.activeElement as HTMLElement:null;
    const restore=this.intent?.kind==='restore';
    const paused=tab==='orders'||tab==='inspect';
    const close=this.intent?`<button data-abandon>取消</button>
      <button data-accept aria-describedby="slot-warning">${restore?'确认导入':'确认重置'}</button>`:
      `${tab==='inspect'?'<button data-view-orders>查看战况</button>':''}
      <button data-close-modal="1">${paused?'继续演武':'返回'}</button>
      ${tab==='power' && app.screen!=='battle'?'<button data-arrange>调整阵容</button>':''}`;
    if (tab==='slots' && !this.intent) this.slots=listAllSlots();
    const inside=tab==='settings'?settingsPanel(app):tab==='slots'?slotsPanel(app,this.slots,this.intent):
      tab==='power'?powerLedger(app.save,app.gl):tab==='piles'?pileContent(app.battleState!,app.save):tab==='orders'||tab==='inspect'?app.readBattle():
      '<div class="retreat-note"><h3>要结束本次演武吗？</h3><p>撤退后无法领取本场奖励。</p><p>存档进度、神将与秘卷配置都会保留，可随时再战。</p></div>';
    d.innerHTML=tab==='settings'?inside:`<div class="paper-frame paper-card sheet-${tab}">
        ${paperHeader(tab)}
        <div class="paper-content" data-scroll="panel-${tab}" tabindex="0">${inside}</div>
        <footer><span role="status">${paused?'已暂停':''}</span>${close}${tab==='retreat'?'<button data-retreat>确认撤退</button>':''}</footer>
      </div>`;
    app.gl.gallery.register(d);
    const el=d.firstElementChild as HTMLElement;
    const status=el.querySelector<HTMLElement>('[role=status]')!;
    const file=el.querySelector<HTMLInputElement>('#backup-file');
    const opts=app.settings;
    const qualityHint=el.querySelector('[data-quality-note]');
    // The renderer can step down while the menu stays open. Keep the input
    // nodes intact so range drags and keyboard focus never lose capture.
    if (qualityHint) {
      const syncTier=()=>{
        if (id!==this.generation || !d.open) return;
        const note=qualityNote(opts,app.gl.qualityTier);
        if (qualityHint.textContent!==note) qualityHint.textContent=note;
        window.setTimeout(syncTier,700);
      };
      window.setTimeout(syncTier,700);
    }
    let noteTimer=0;
    const feedback=(message:string, saved=true)=>{
      window.clearTimeout(noteTimer);
      status.textContent=saved?(message||'已保存'):'仅本次有效，未能保存';
      status.classList.toggle('is-note',!saved||!!message);
      if (saved&&message) noteTimer=window.setTimeout(()=>{
        if(id!==this.generation)return;
        status.classList.remove('is-note');
        status.textContent='已保存';
      },2100);
    };
    const savePreferences=(note='')=>{
      feedback(note,persistSettings(opts));
      const listen=el.querySelector<HTMLButtonElement>('[data-listen]')!;
      listen.disabled=opts.muted||!opts.masterVol||!opts.sfxVol;
      el.querySelector('#hint-auto')!.textContent=playHint(opts.autoPlayCards);
      el.querySelector('[data-speed-note]')!.textContent=speedNote(opts);
      el.querySelector('[data-sound-note]')!.textContent=listeningNote(opts);
      qualityHint!.textContent=qualityNote(opts,app.gl.qualityTier);
    };
    el.querySelector<HTMLElement>('.paper-content')!.scrollTop=this.intent?0:scroll;
    if (this.intent) {
      el.querySelector<HTMLElement>('[data-abandon]')!.focus({preventScroll:true});
    } else if (active) {
      const selector=active.id?'#'+CSS.escape(active.id):[...active.attributes].filter(a=>a.name.startsWith('data-'))
        .map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join('');
      (selector && el.querySelector<HTMLElement>(selector) || el.querySelector<HTMLElement>('[data-abandon],.paper-content'))?.focus({preventScroll:true});
    }
    el.oninput=e=>{
      const input=e.target as HTMLInputElement;
      if (input.type!=='range') return;
      const key=input.dataset.volume as 'masterVol'|'bgmVol'|'sfxVol';
      opts[key]=input.valueAsNumber;
      input.style.setProperty('--filled',`${opts[key]*100}%`);
      input.setAttribute('aria-valuetext',`${Math.round(opts[key]*100)}%`);
      input.parentElement!.querySelector('output')!.textContent=`${Math.round(opts[key]*100)}%`;
      app.sound.applySettings(opts);
      savePreferences();
    };

    el.onchange=e=>{
      const input=e.target as HTMLInputElement;
      if (input.type==='range') {
        if(input.dataset.volume!=='bgmVol') app.sound.playCardCastReady();
        return;
      }
      if (input.type!=='checkbox') return;
      if(input.id==='btn-toggle-perf'){
        app.togglePerf();
        app.sound.play('ui_select',.29,app.showPerfHud?1.1:.92);
        return;
      }
      const key=input.dataset.setting as 'autoPlayCards'|'fastReveal'|'reducedMotion'|'muted'|'skipUltCutscene';
      opts[key]=input.checked;
      if (key==='autoPlayCards') app.setAutoPlay(input.checked);
      if (key==='muted') app.sound.applySettings(opts);
      if (key==='reducedMotion') {
        app.fx.reducedMotion=input.checked;
        app.gl.applySettings(opts);
        app.sound.applySettings(opts);
        app.handFan?.setReducedMotion(input.checked);
        document.body.classList.toggle('calm',input.checked);
      }
      app.sound.play('ui_select',.31,input.checked?1.10:.92);
      savePreferences(key==='autoPlayCards'?playHint(input.checked):
        key==='skipUltCutscene'?speedNote(opts):
        key==='muted'&&opts.muted?'已静音，保留音量':
        key==='fastReveal'&&input.checked?'开卷、开匣后自动翻牌':
        key==='reducedMotion'&&input.checked?'减弱晃动，关闭强震和白闪':'');
    };
    el.onclick=e=>{
      const button=(e.target as Element).closest('button');
      if (!button) return;
      const b=button.dataset;
      if (b.closeModal!=null) { app.dismissPanel(); return; }
      if (tab==='power' && b.arrange!=null) { app.dismissPanel(); app.rearrange(); return; }
      if (b.viewUnit!=null || b.viewOrders!=null) { app.inspectBattle(b.viewUnit); return; }
      if (b.snapshot!=null) { download(JSON.stringify(app.save),app.save.slotIndex); return; }
      if (b.retreat!=null) { app.dismissPanel(); app.navigate('campaign'); return; }
      if (tab==='settings') {
        if (b.prefPane) {
          const group=el.querySelector<HTMLElement>('.pref-layout')!;
          group.dataset.pane=b.prefPane;
          group.querySelectorAll<HTMLButtonElement>('[data-pref-pane]').forEach(n=>
            n.setAttribute('aria-pressed',String(n===button)));
          el.querySelector<HTMLElement>('.paper-content')!.scrollTop=0;
          app.sound.play('ui_select',.26,1.12);
          return;
        }
        if(b.manage!=null){app.openPanel('slots');return;}
        if (b.listen!=null) { app.sound.playCardCastReady(); return; }
        const active=button.getAttribute('aria-pressed')==='true';
        if (b.setQual) {
          opts.quality=b.setQual as SettingsData['quality'];
          app.gl.applySettings(opts);
        } else if (b.prefSpeed) {
          opts.battleSpeed=Number(b.prefSpeed) as 1|2|3;
          app.sound.applySettings(opts);
        }
        else return;
        if (!active) app.sound.play('ui_select',.31,1.06);
        for (const sibling of button.parentElement!.querySelectorAll('button')) sibling.setAttribute('aria-pressed',String(sibling===button));
        savePreferences(b.setQual?qualityNote(opts,app.gl.qualityTier):speedNote(opts));
        return;
      }
      if (b.switchSlot) { app.switchSave(Number(b.switchSlot)); return; }
      if(b.previous!=null){
        const slot=Number(b.previous), raw=previousSlot(slot);
        if(raw)download(raw,slot,'_previous');
        else status.textContent='未找到备份';
        return;
      }
      if (b.original!=null) {
        const slot=Number(b.original), v=b.before==='5'?5:b.before==='4'?4:3;
        const raw=originalSlots(slot,v)[Number(b.copy)];
        if(raw!=null) download(raw,slot,`_before_v${v}_${Number(b.copy)+1}`);
        else status.textContent='未找到旧档';
        return;
      }
      if (b.export!=null) {
        const bytes=slotBackupText(Number(b.export));
        if (bytes!=null) download(bytes,Number(b.export));
        else status.textContent='未能读取此存档';
        return;
      }
      if (b.import!=null && file) {
        const slot=Number(b.import);
        const seen=this.slots[slot];
        file.value='';
        file.onchange=async()=>{
          const f=file.files?.[0];
          if (!f || id!==this.generation) return;
          if (f.size>2_000_000) { status.textContent='文件过大，请选择有效存档。'; return; }
          try {
            const text=await f.text();
            if (id!==this.generation) return;
            const save=previewBackup(text,slot,seen);
            this.intent={kind:'restore',slot,save,scroll:el.querySelector<HTMLElement>('.paper-content')!.scrollTop};
            this.refresh(app);
          } catch (err) { status.textContent=err instanceof Error?err.message:'读取备份失败'; }
        };
        file.click(); return;
      }
      if (b.resetSlot!=null) {
        const slot=Number(b.resetSlot);
        const save=this.slots[slot];
        if (save) this.intent={kind:'reset',slot,save,scroll:el.querySelector<HTMLElement>('.paper-content')!.scrollTop};
      } else if (b.abandon!=null) {
        this.abandon(app); return;
      } else if (b.accept!=null && this.intent) {
        const {slot,save,kind}=this.intent;
        const ok=kind==='reset'?deleteSlot(slot,save):saveSlot(save);
        this.intent=undefined;
        if (!ok) {
          this.refresh(app);
          d.querySelector<HTMLElement>('[role=status]')!.textContent='操作未完成，请重新查看存档状态。';
          return;
        }
        if (kind==='restore' || slot===app.save.slotIndex) {
          app.switchSave(slot); return;
        }
      } else return;
      this.refresh(app);
    };
  }
}
