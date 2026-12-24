import { formationPower, tacticPower } from '../engine/power';
import { powerLedger } from './powerDisplay';
import { legacySlotBackupText, migrationReceipt, deleteSlot, listAllSlots, persistSettings, previewBackup, saveSlot, slotBackupText, slotIssue } from '../engine/saveManager';
import type { BattleState, SaveSlotData, SettingsData } from '../types';
import type { MythborneApp } from './app';
import { corners, fmt, headline, icon, seal } from './insignia';
import { escapeHtml } from './ornament';
import './panels.css';

export type PanelKind = 'settings'|'slots'|'piles'|'power'|'retreat'|'orders'|'inspect';
type Confirmation = { slot:number; kind:'restore'|'reset'; save:SaveSlotData; replacing:boolean };
const titles = { settings:'设置', slots:'本地存档', piles:'战术牌库', power:'全阵战力', retreat:'撤离战场', orders:'战况 · 已暂停', inspect:'神将 · 已暂停' };
const quality = { auto:'自动', high:'高', medium:'中', low:'低' };
const speeds = ['1×','2×','极速'];

function settingsPanel(s: SettingsData, perf:boolean) {
  const toggles = [
    ['autoPlayCards','auto','智能出牌','自动组合手牌。关闭后由你每轮出牌。'],
    ['skipUltCutscene','skip-ult','跳过特写','绝技与专属技直接进入战场动作。'],
    ['reducedMotion','reduced','减少动态与闪光','减弱位移，关闭强震与白闪。'],
    ['fastReveal','fast','自动翻牌','启匣后依次翻开，自动进入总览。'],
    ['muted','muted','静音',''],
  ] as const;
  const row=(i:number)=>{
    const [key,id,label,info]=toggles[i];
    return `<label class="setting-check"><span>${label}${info?`<small>${info}</small>`:''}</span>
      <input type="checkbox" id="set-${id}" data-setting="${key}" ${s[key]?'checked':''}></label>`;
  };
  const slider=(key:'masterVol'|'bgmVol'|'sfxVol',id:string,title:string)=>`<label class="sound-slider">${title}
    <input type="range" data-volume="${key}" id="set-${id}" min="0" max="1" step=".01" value="${s[key]}">
    <output for="set-${id}">${Math.round(s[key]*100)}%</output></label>`;
  return `<div class="preferences">
    <div><h3>${icon('campaign')} 演武</h3>${row(0)}
      <div class="setting-choice">战斗速度<div>${speeds.map((v,i)=>`<button data-pref-speed="${i+1}" aria-pressed="${s.battleSpeed===i+1}">${v}</button>`).join('')}</div></div>
      <small>极速会省去特写与顿帧。</small>${row(1)}${row(3)}
      <h3>${icon('treasures')} 画面</h3>
      <div class="setting-choice">画质<div>${Object.entries(quality).map(([id,name])=>`<button data-set-qual="${id}"
        aria-pressed="${s.quality===id}">${name}</button>`).join('')}</div></div>
      ${row(2)}
    </div>
    <div><h3>${icon('sound')} 声音</h3>${row(4)}
      ${slider('masterVol','master','总音量')}${slider('bgmVol','bgm','音乐')}${slider('sfxVol','sfx','音效')}
      <h3>${icon('speed')} 性能</h3>
      <button id="btn-toggle-perf" class="plain" aria-pressed="${perf}">${perf?'隐藏帧率':'显示帧率'} · F3</button>
      <p class="hint">设置即时生效，三个存档共用。战斗中打开此页可暂停演武。</p>
    </div>
  </div>`;
}

function saveSummary(s:SaveSlotData) {
  return `<b>${escapeHtml(s.playerName)}</b>
    <p>神将 ${Object.keys(s.roster).length} · 灵宝 ${Object.keys(s.treasures).length} · 破关 ${s.clearedStages.length}</p>
    <small>${new Date(s.updatedAt).toLocaleString('zh-CN')}　修为 ${fmt(s.gold)} · 灵玉 ${fmt(s.jade)}</small>`;
}

function slotsPanel(live:SaveSlotData, slots:(SaveSlotData|null)[], intent?:Confirmation) {
  if (intent) {
    const restore=intent.kind==='restore';
    return `<section class="restore">
      <h3>${restore?'导入至':'重置'}存档 ${intent.slot+1}</h3>
      ${saveSummary(intent.save)}
      <p class="notice">${restore?(intent.replacing?'导入后会覆盖此位置的原存档。':'确认后将载入备份。'):'将清空这份存档的全部收藏、阵容和战役进度。'}</p>
      <div class="pair"><button class="plain" data-abandon>取消</button>
        <button class="plain ${restore?'':'danger'}" data-accept>${restore?'确认导入':'确认重置'}</button></div></section>`;
  }
  const old=migrationReceipt(live);
  return `${old?`<p class="notice">已将旧版材料与经验折为 ${fmt(old.converted)} 修为。已获得的境界、星级与道法保留。</p>`:''}
    <p class="hint">存档保存在当前浏览器。更换设备或清除浏览数据前，请导出备份。</p>
    ${slots.map((s,i)=>{
      const here=live.slotIndex===i, issue=slotIssue(i);
      const protectedSlot=!!issue && !s;
      return `<article class="profile ${here?'current':''}">
        <div class="profile-info">${seal(`存档${i+1}`)}<div>
          ${s?saveSummary(s):protectedSlot?'原档已保护':'空白存档'}${issue?`<p class="negative">${issue}</p>`:''}</div></div>
        <div class="profile-actions">
          ${here && issue?`<button class="quiet" data-snapshot>备份本次进度</button>`:''}
          ${legacySlotBackupText(i)?`<button class="quiet" data-legacy="${i}">导出旧档</button>`:''}
          ${s&&!issue?`<button class="quiet erase" data-reset-slot="${i}">重置</button>`:''}
          ${s||protectedSlot?`<button class="quiet" data-export="${i}">导出</button>`:''}
          ${!issue?`<button class="quiet" data-import="${i}">导入</button>`:''}
          ${protectedSlot?'':`<button class="plain" data-switch-slot="${i}" ${here&&!issue?'disabled':''}>${here?(issue?'重新载入':'使用中'):s?'载入':'新建'}</button>`}
        </div></article>`;
    }).join('')}<input type="file" id="backup-file" accept="application/json,.json" hidden>`;
}

export function pileContent(st:BattleState,s:SaveSlotData) {
  // The draw pile is a visible multiset. Never expose the seeded draw order.
  return `<p class="hint">牌库战力 ${fmt(formationPower(s).deck)} · 依灵力消耗排列。消耗牌在下一场战斗恢复。</p>
    ${([['手牌',st.hand],['待抽',st.drawPile],['弃牌',st.discardPile],['消耗',st.exhaustPile]] as const).map(([label,cards])=>
      `<section class="pile"><h3>${label} · ${cards.length}</h3>
       ${[...cards].sort((a,b)=>a.cost-b.cost||a.name.localeCompare(b.name,'zh-CN')).map(c=>
        `<details><summary><b>${c.cost} 灵力 · ${c.name}</b><small>${c.sealed?'封存':c.reusable?'可循环':'本场消耗'}</small></summary>
          <p>战力 ${fmt(tacticPower(s,c.category,c.sourceId))} · ${c.desc}</p></details>`).join('')}</section>`).join('')}`;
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
    this.dialog.oncancel=e=>{e.preventDefault();app.dismissPanel();};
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
  public refresh(app:MythborneApp) {
    const id=++this.generation, tab=this.tab, d=this.dialog;
    const scroll=d.querySelector(`.sheet-${tab} .paper-content`)?.scrollTop||0;
    const active=d.contains(document.activeElement)?document.activeElement as HTMLElement:null;
    const close=`${tab==='inspect'?'<button class="quiet" data-view-orders>查看战况</button>':''}
      <button class="plain" data-close-modal="1">${tab==='settings'?'完成':tab==='orders'||tab==='inspect'?'继续演武':'返回'}</button>`;
    if (tab==='slots' && !this.intent) this.slots=listAllSlots();
    const inside=tab==='settings'?settingsPanel(app.settings,app.showPerfHud):tab==='slots'?slotsPanel(app.save,this.slots,this.intent):
      tab==='power'?powerLedger(app.save):tab==='piles'?pileContent(app.battleState!,app.save):tab==='orders'||tab==='inspect'?app.readBattle():
      '<p>撤退将结束本次演武，无法领取本场奖励。</p>';
    d.innerHTML=`<div class="lacquer paper-card sheet-${tab}">${corners}
        <header>${headline(titles[tab])}<button data-close-modal="1" class="quiet" aria-label="关闭">${icon('close')}</button></header>
        <div class="paper-content" data-scroll="panel-${tab}" tabindex="0">${inside}</div>
        <footer><span role="status"></span>${close}${tab==='retreat'?'<button class="plain danger" data-retreat>确认撤退</button>':''}</footer>
      </div>`;
    const el=d.querySelector<HTMLElement>('.paper-card')!;
    const status=el.querySelector<HTMLElement>('[role=status]')!;
    const file=el.querySelector<HTMLInputElement>('#backup-file');
    const opts=app.settings;
    const savePreferences=()=>{
      status.textContent=persistSettings(opts)?'已保存':'本次设置仅在当前页面有效';
    };
    el.querySelector<HTMLElement>('.paper-content')!.scrollTop=this.intent?0:scroll;
    if (active) {
      const selector=active.id?'#'+CSS.escape(active.id):[...active.attributes].filter(a=>a.name.startsWith('data-'))
        .map(a=>`[${a.name}="${CSS.escape(a.value)}"]`).join('');
      (selector && el.querySelector<HTMLElement>(selector) || el.querySelector<HTMLElement>('[data-abandon],.paper-content'))?.focus({preventScroll:true});
    }
    el.oninput=e=>{
      const input=e.target as HTMLInputElement;
      if (input.type!=='range') return;
      const key=input.dataset.volume as 'masterVol'|'bgmVol'|'sfxVol';
      opts[key]=input.valueAsNumber;
      input.parentElement!.querySelector('output')!.textContent=`${Math.round(opts[key]*100)}%`;
      app.sound.applySettings(opts);
      savePreferences();
    };

    el.onchange=e=>{
      const input=e.target as HTMLInputElement;
      if (input.type!=='checkbox') return;
      const key=input.dataset.setting as 'autoPlayCards'|'fastReveal'|'reducedMotion'|'muted'|'skipUltCutscene';
      opts[key]=input.checked;
      if (key==='autoPlayCards') app.setAutoPlay(input.checked);
      if (key==='muted') app.sound.applySettings(opts);
      if (key==='reducedMotion') {
        app.fx.reducedMotion=input.checked;
        app.handFan.setReducedMotion(input.checked);
        document.body.classList.toggle('calm',input.checked);
      }
      savePreferences();
    };
    el.onclick=e=>{
      const button=(e.target as Element).closest('button');
      if (!button) return;
      const b=button.dataset;
      if (b.closeModal!=null) { app.dismissPanel(); return; }
      if (b.viewUnit!=null || b.viewOrders!=null) { app.inspectBattle(b.viewUnit); return; }
      if (b.retreat!=null) { app.dismissPanel(); app.navigate('campaign'); return; }
      if (tab==='settings') {
        if (b.setQual) {
          opts.quality=b.setQual as SettingsData['quality'];
          app.gl.applySettings(opts);
        } else if (b.prefSpeed) opts.battleSpeed=Number(b.prefSpeed) as 1|2|3;
        else if (button.id==='btn-toggle-perf') {
          app.togglePerf();
          button.setAttribute('aria-pressed',String(app.showPerfHud));
          button.textContent=`${app.showPerfHud?'隐藏':'显示'}帧率 · F3`;
          return;
        } else return;
        for (const sibling of button.parentElement!.querySelectorAll('button')) sibling.setAttribute('aria-pressed',String(sibling===button));
        savePreferences();
        return;
      }
      if (b.switchSlot) { app.switchSave(Number(b.switchSlot)); return; }
      if (b.snapshot!=null) { download(JSON.stringify(app.save),app.save.slotIndex); return; }
      if (b.legacy!=null) {
        const raw=legacySlotBackupText(Number(b.legacy));
        if(raw!=null) download(raw,Number(b.legacy),'_before_v3');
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
            this.intent={kind:'restore',slot,save,replacing:!!seen};
            this.refresh(app);
          } catch (err) { status.textContent=err instanceof Error?err.message:'读取备份失败'; }
        };
        file.click(); return;
      }
      if (b.resetSlot!=null) {
        const slot=Number(b.resetSlot);
        const save=this.slots[slot];
        if (save) this.intent={kind:'reset',slot,save,replacing:true};
      } else if (b.abandon!=null) {
        this.intent=undefined;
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
