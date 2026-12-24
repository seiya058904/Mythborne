import { computeResonance } from '../data/treasures';
import { growthOptions, ingredients, planGrowth, type Gain, type GrowthAction } from '../engine/growth';
import { propose, slotNames, slotsOf, type Collection } from '../engine/loadout';
import { saveSlot } from '../engine/saveManager';
import type { GlEngine } from '../render/glEngine';
import type { SaveSlotData } from '../types';
import { allIds, cardName, entry, kindLabel, lineupSummary, portrait, sheet, wornLabel, type Capability, type Entry } from './catalogue';
import { alertDot, corners, fmt, headline, icon, pedestal, percent, seal, token } from './insignia';
import { astrolabe, cloud, escapeHtml as esc } from './ornament';
import './collection.css';

interface Host {
  gl: GlEngine;
  save: SaveSlotData;
  renderUi(): void;
  showToast(message: string): void;
  seek(kind: 'deity' | 'treasure'): void;
  seekScroll(id:string): void;
  navigate(screen: 'campaign' | 'packs'): void;
  sound: { playGrowth(major: boolean): void; playCardLift(): void; playCardHover(): void };
}
type Page = 'detail' | 'grow' | 'compare';
type Picker = { slot: number; from: 'campaign' | 'library'; remove: boolean };
type Filter = 'status' | 'group' | 'tier' | 'faction' | 'role' | 'order';
const blank = () => ({ status:'', group:'', tier:'', faction:'', role:'', order:'', query:'' });
const removal = { deity:'下阵', treasure:'卸下', scroll:'移出' };
const actions = { add:'选用', replace:'替换', swap:'互换', move:'移位', remove:'卸下' };
const asOptions = (labels: string[], current: string) => labels.map((v,i) =>
  `<option value="${i ? esc(v) : ''}" ${v === current ? 'selected' : ''}>${esc(v)}</option>`).join('');
function gainList(gains: Gain[]) {
  return `<div class="gain-list">${gains.map(g => {
    const f = g.percent ? percent : fmt;
    return `<span>${g.label} <del>${f(g.before)}</del> → <strong>${f(g.after)}</strong></span>`;
  }).join('')}</div>`;
}

function ability(a: Capability) {
  return `<section class="capability"><h4><em>${a.title}</em>${a.name}<small>${a.extra || ''}</small></h4>
    <p>${a.desc}</p>${a.detail ? `<strong>${a.detail}</strong>` : ''}</section>`;
}

export class CollectionView {
  public kind: Collection = 'deity';
  public id = 'nezha';
  public picker: Picker | null = null;
  public flipped = false;
  public pixel = false;
  private page: Page = 'detail';
  private compactDetail = false;
  private pin = '';
  private filter = blank();
  private action: GrowthAction | null = null;
  private last: Partial<Record<Collection,string>> = {};

  public open(save: SaveSlotData, kind: Collection, options: { slot?: number; focus?: string; grow?: boolean; lesson?: GrowthAction } = {}) {
    this.kind = kind;
    this.pin = '';
    this.flipped = false;
    this.action = options.lesson??null;
    this.filter = blank();
    const slot = options.slot;
    this.picker = slot == null ? null : { slot, from:'campaign', remove:false };
    const slots = slotsOf(save, kind);
    this.id = options.focus || (slot != null ? slots[slot] : this.last[kind]) || slots.find(Boolean) ||
      allIds[kind].find(id => entry(save,kind,id).owned) || allIds[kind][0];
    this.compactDetail = !!options.focus;
    this.page = options.grow && kind!=='scroll' ? 'grow' : (slot!=null && slots[slot] && options.focus && this.id!==slots[slot] ? 'compare':'detail');
  }

  private list(items: Entry[], gl: GlEngine) {
    const f = this.filter, k = this.kind, label = kindLabel[k];
    const opts = (key: Filter, labels: string[]) => `<select aria-label="${labels[0]}" data-filter="${key}">${asOptions(labels,f[key])}</select>`;
    const values = (key: 'tier'|'role'|'group'|'faction') => [...new Set(items.map(it => it[key]))];
    const equipped = `已${wornLabel[k]}`;
    const decisions = k==='scroll'?[]:k==='deity'?['升级','升星','突破','研习']:['祭炼','精炼'];
    const states = ['全部状态','已拥有',equipped,'未选用',...(decisions.length?['可成长']:[]),
      ...decisions.map(v=>`可${v}`),'未解锁'];
    const query = f.query.trim().toLowerCase();
    const filtered = items.filter(o => {
      const status: Record<string,boolean> = { '':true, '已拥有':o.owned, [equipped]:o.slot >= 0,
        '未选用':o.owned && o.slot < 0, '可成长':!!o.upgrades.length, '未解锁':!o.owned };
      return (status[f.status] ?? o.upgrades.includes(f.status.slice(1))) &&
        (!f.tier || o.tier===f.tier) && (!f.role || o.role===f.role) && (!f.group || o.group===f.group) && (!f.faction || o.faction===f.faction) &&
        (!query || [o.name,...o.tags,...o.keywords].some(v => v.toLowerCase().includes(query)));
    });
    filtered.sort((a,b) => {
      if (f.order==='战力') return b.power-a.power;
      if (f.order==='等级') return b.level-a.level;
      if (f.order==='灵力') return a.rank-b.rank;
      if (f.order==='品阶') return b.rank-a.rank;
      return Number(b.owned)-Number(a.owned) || Number(b.slot>=0)-Number(a.slot>=0) || b.rank-a.rank;
    });
    const options = k==='scroll' ? ['默认排序','灵力'] : ['默认排序','品阶','战力','等级'];
    const hasFilters = Object.values(f).some(Boolean);
    return `<section class="lacquer catalogue">${corners}
      <div class="shelf-head">${headline(this.picker ? `选择${label}` : `${label}图鉴`)}
        ${this.picker ? `<button class="quiet editing-now" data-book="selected">${slotNames[k][this.picker.slot]} · 查看位置 ›</button>` :
        `<span>已获 <b>${items.filter(i=>i.owned).length}</b> / ${items.length}</span>`}</div>
      <div class="catalogue-filters">
        <label class="query">${icon('search')}<input id="book-search" type="search" maxlength="50" aria-label="搜索名称或技能" placeholder="名称或效果" value="${esc(f.query)}"></label>
        ${opts('status',states)}${opts('order',options)}
        ${opts('group',[k==='scroll'?'全部类别':'全部道途',...values('group')])}
        ${opts('tier',[k==='scroll'?'全部消耗':'全部品阶',...values('tier')])}
        ${k==='deity'?opts('faction',['全部阵营',...values('faction')])+opts('role',['全部定位',...values('role')]):''}
      </div>
      <div class="shelf" data-scroll="shelf-${k}" aria-label="${label}候选">
        ${filtered.map(o => `<button class="specimen ${o.owned?'':'unowned'}" style="--tier:${o.color}" data-candidate="${o.id}" aria-pressed="${o.id===this.id}" aria-label="${o.name} · ${o.where|| (o.owned?'已拥有':'未解锁')} ${o.upgrades.join('、')}">
          <div class="mini-art">${portrait(gl,k,o.id)}${o.slot>=0 ? `<span class="installed">${o.where}</span>` :
            !o.owned ? `<span class="installed">${icon('lock')}未解锁</span>` : ''}
          ${o.upgrades.length ? alertDot(`可${o.upgrades.join('、')}`) : ''}</div>
          <b>${o.name}</b><small>${o.level ? `${o.level}级 · ${o.grade}${k==='deity'?'星':'阶'}` : o.tier}</small>
          ${o.upgrades.length?`<span class="ready-actions">${o.upgrades.join(' ')}</span>`:''}
        </button>`).join('')}
        ${filtered.length?'':'<p class="empty-state">未找到符合条件的候选<br><button class="plain" data-book="reset">清空筛选</button></p>'}
      </div>
      <footer><span>${hasFilters?`匹配 ${filtered.length}`: k==='scroll'?'至多四张':`${alertDot('可成长')} 可成长 ${items.filter(i=>i.upgrades.length).length}`}</span>
        <button class="quiet" data-book="reset" ${hasFilters?'':'disabled'}>重置</button>
        ${this.picker?'<button class="plain" data-book="cancel">取消调整</button>':`<button class="quiet" data-book="selected">查看已选</button>`}</footer>
      </section>`;
  }

  private gallery(o: Entry, gl: GlEngine) {
    const scroll = this.kind==='scroll';
    return `<section class="display-stage">
      <div class="exhibit">
        <div class="halo">${astrolabe}</div>
        ${scroll ? `<div class="scroll-relic" style="color:${o.color}">${portrait(gl,'scroll',o.id)}</div>` :
          `<button id="showpiece-slot" data-book="flip" aria-label="翻转卡面"></button>`}
        ${pedestal}
      </div>
      <div class="stage-caption">
        <span>${cloud}${o.subtitle}${cloud}</span>
        ${scroll ? '' : `<div class="pair"><button class="plain" id="btn-flip" data-book="flip">${icon('compare')} 翻面</button>
          <button class="plain" id="btn-pixel" data-book="pixel" aria-pressed="${this.pixel}">${this.pixel?'恢复光效':'原画鉴赏'}</button></div>`}
      </div>
    </section>`;
  }

  private identity(o: Entry) {
    return `<div class="entry-title">
      <div class="item-title"><h2>${o.name}</h2>${seal(o.owned ? (o.slot >= 0 ? wornLabel[this.kind] : '已获') : '未得')}
        ${o.power ? `<span>战力 <b data-power>${fmt(o.power)}</b></span>` : ''}</div>
      <div class="tokens"><strong style="color:${o.color}">${o.tags[0]}</strong>${o.tags.slice(1).map(v=>`<span>${v}</span>`).join('')}</div>
      <div class="rank-line"><span>${o.caption}</span>${o.grade ? `<span class="stars" aria-label="${o.grade}${this.kind==='deity'?'星':'阶'}">${[1,2,3,4,5].map(n=>`<i class="${n<=o.grade?'lit':''}">${icon('star')}</i>`).join('')}</span>` : ''}</div>
    </div>`;
  }

  private details(o: Entry, s: SaveSlotData) {
    const k = this.kind, d = sheet(s,k,o.id);
    const skills = d.skills.map(ability).join('');
    const lv = k==='deity' ? s.roster[o.id]?.skillLv : o.level;
    return `<div class="stat-line">${d.stats.map(([name,v,formatted])=>`<span>${name}<b>${formatted || fmt(v)}</b></span>`).join('')}</div>
      ${o.owned ? '' : `<div class="notice">未解锁 · ${d.source}</div>`}
      ${k==='scroll'?'':`<p class="caption">${k==='deity'?`道法 ${lv || 1} 级`:'宝术'} · 青字为当前数值</p>`}
      ${skills}${d.lore?`<blockquote>${d.lore}</blockquote>`:''}`;
  }

  private comparison(s: SaveSlotData, a: string, b: string, gl: GlEngine) {
    const k = this.kind;
    if (!a || a===b) return `<div class="notice">已固定「${cardName(k,b)}」。选择另一件以对比。</div>`;
    const left = sheet(s,k,a), right = sheet(s,k,b);
    const row = (l: string,r: string) => `<div class="duet"><div>${l}</div><div>${r}</div></div>`;
    const hero = (id: string) => {
      const o = entry(s,k,id);
      return `${portrait(gl,k,id)}<div><strong>${o.name}</strong><p>${o.where || (o.owned?'已拥有':'未解锁')}</p></div>`;
    };
    const summary = (id: string) => {
      const o = entry(s,k,id);
      return `<p>${o.caption}${o.power?` · 战力 ${fmt(o.power)}`:''}</p>${o.tags.join(' · ')}`;
    };
    const stats = right.stats.map(([label,n,formatted],i) => {
      const [,v,display] = left.stats[i];
      const inc = label==='灵力' ? v-n : n-v;
      return row(`${label} <b>${display||fmt(v)}</b>`,
        `${label} <b class="${!inc?'':inc>0?'positive':'negative'}">${formatted||fmt(n)} ${!inc?'':n>v?'↑':'↓'}</b>`);
    }).join('');
    const skills = Array.from({ length: Math.max(left.skills.length,right.skills.length) },(_,i) =>
      row(left.skills[i]?ability(left.skills[i]):'—', right.skills[i]?ability(right.skills[i]):'—')).join('');
    return `<div class="compare-list"><div class="duet-header">${row(hero(a),hero(b))}</div>
      ${row(summary(a),summary(b))}${stats}${skills}</div>`;
  }

  private growth(s: SaveSlotData) {
    const opts = growthOptions(s,this.kind,this.id);
    const active = opts.find(o=>o.key===this.action) || opts.find(o=>!o.reason) || opts[0];
    if (!active) return '';
    const preview = planGrowth(s,this.kind,this.id,active.key);
    return `<div class="training">
      <div class="lessons">${opts.map(o=>`<button class="lesson" data-lesson="${o.key}" aria-pressed="${active===o}">
        <b>${o.title}</b>${o.reason?'':alertDot('可执行')}</button>`).join('')}</div>
      <div class="estimate">
        <h4>${active.title} ${active.next}<small>${active.costs.length?'持有 / 消耗':''}</small></h4>
        ${active.costs.length ? `
          ${active.costs.map(c => `<p>${token(c.currency)}${ingredients[c.currency]} <b class="${c.held<c.total?'negative':''}">${fmt(c.held)} / ${fmt(c.total)}</b></p>`).join('')}`:''}
        ${preview?`<h4>${active.title}收益</h4>${gainList(preview.gains)}`:`<p class="notice">${active.reason}</p>`}
      </div>
      <p class="caption">${this.kind==='deity'?'战役可得丹药、灵石与残卷。重复寻得同名神将可得碎片。':'战役可得精粹。重复获得相同灵宝可得碎片。'}</p>
    </div>`;
  }

  private editing(s: SaveSlotData, p: Picker) {
    const k = this.kind, target = slotsOf(s,k)[p.slot];
    const plan = propose(s,k,p.slot,p.remove?null:this.id);
    const change = plan.ok && plan.action !== 'swap' && plan.action !== 'move';
    const preview = change ? lineupSummary(plan.draft,k) : '';
    const old = lineupSummary(s,k);
    const label = plan.ok ? plan.action==='remove'?removal[k] : plan.action==='add'?wornLabel[k]:actions[plan.action] : '';
    const describe = plan.ok ?
      `${slotNames[k][plan.destination]} · ${cardName(k,target)} ${plan.action==='swap'?'⇄':'→'} ${cardName(k,p.remove?null:this.id)}` : plan.reason;
    const benefits = change && k==='treasure' ? computeResonance(plan.draft.equippedTreasures).summary : '';
    return {
      info: `<div class="proposal"><b>${describe}</b>
        ${preview && old!==preview ? `<p>原 · ${old}</p><strong>新 · ${preview}</strong>` : ''}
        ${benefits ? `<p>${benefits}</p>` : ''}</div>`,
      footer: `<button class="plain" data-book="cancel">取消</button>
        ${target ? `<button class="plain danger" data-book="remove">${p.remove?'保留':removal[k]}</button>`:''}
        <button class="imperial" data-book="commit" ${plan.ok?'':'disabled'}>${plan.ok?`确认${label}`:target===this.id?'当前选用':'请选择'}</button>`,
    };
  }

  private destinations(s: SaveSlotData, gl: GlEngine) {
    const p = this.picker, k=this.kind;
    if (!p) return '';
    return `<div class="destinations" aria-label="调整位置">
      ${slotsOf(s,k).map((id,i) => `<button data-slot-to="${i}" aria-pressed="${p.slot===i}" aria-label="${slotNames[k][i]} ${cardName(k,id)}">
        ${id?portrait(gl,k,id):icon('plus')}<span>${slotNames[k][i]}</span></button>`).join('')}</div>`;
  }

  public render(gl: GlEngine, s: SaveSlotData) {
    const k=this.kind, p=this.picker;
    const items = allIds[k].map(id=>entry(s,k,id));
    const o = items.find(e=>e.id === this.id)!;
    const current = p ? slotsOf(s,k)[p.slot] : this.pin;
    const canCompare = !!current && current!==o.id;
    const edit = p && this.editing(s,p);
    const tab = (key: Page, name: string, more = '') => `<button data-book-tab="${key}" aria-pressed="${key===this.page}">${name}${more}</button>`;
    const growth = this.page === 'grow' && o.owned && !p && k!=='scroll';
    const available = growthOptions(s,k,o.id);
    const active = available.find(o=>o.key===this.action) || available.find(o=>!o.reason) || available[0];
    const comparison = this.page==='compare' && canCompare;
    const assign = o.slot>=0 ? '调整位置' : k==='deity' ? '上阵' : k==='scroll'?'加入牌库':'装备';
    const bill = growth && !active.reason ? `<span class="bill">${active.costs.map(c=>`<span>${token(c.currency)}${fmt(c.total)}</span>`).join('')}</span>` : '';
    return `<main class="workbench collection interactive ${this.compactDetail?'view-detail':''} ${p?'picking':''} ${growth?'growing':''}">
      ${this.list(items,gl)}
      ${this.gallery(o,gl)}
      <section class="dossier lacquer">${corners}
        <div class="book-back"><button class="quiet" data-book="back">${icon('back')} 候选</button>
          <b>${p ? `调整${slotNames[k][p.slot]}` : `${kindLabel[k]}详情`}</b>
          ${p?'<button data-book="cancel" class="quiet">取消</button>':'<span></span>'}</div>
        ${this.destinations(s,gl)}
        <div class="book-tabs">
          ${tab('detail','详情')}
          ${p?'':o.owned && k!=='scroll'?tab('grow','成长',o.upgrades.length?alertDot(`可${o.upgrades.join('、')}`):''):''}
          ${canCompare ? tab('compare','对比') : ''}
          ${!p?`<button data-book="pin" aria-pressed="${!!this.pin}">${this.pin?'取消固定':'固定对比'}</button>`:''}
        </div>
        <div class="reading" data-scroll="read-${k}-${o.id}-${this.page}-${p?.slot}${p?.remove?'x':''}" tabindex="0">
          ${edit?.info || ''}
          ${comparison?this.comparison(s,current!,o.id,gl):
            this.identity(o)+(growth ? this.growth(s) : this.details(o,s))}
        </div>
        <footer class="ledger-buttons">
          ${edit ? edit.footer : growth ?
            `<button class="plain" data-book="equip">${assign}</button><button class="imperial" data-purchase="${active.key}" ${active.reason?'disabled':''}>${active.reason?'暂不可用':`确认${active.title}`}${bill}</button>` :
            k==='scroll' ? `<button class="plain" data-nav="campaign">返回出征</button><button class="imperial" data-book="${o.owned?'equip':'seek'}">${o.owned?assign:'前往解锁'}</button>` :
            o.owned ? `<button class="plain" data-book="equip">${assign}</button><button class="imperial" data-book-tab="grow">成长修行</button>` :
            `<button class="imperial" data-book="seek">${k==='deity'?'前往寻仙':'前往启匣'}</button>`}
        </footer>
      </section>
    </main>`;
  }

  public back(host: Host): boolean {
    if (this.picker?.from==='campaign') { host.navigate('campaign'); return true; }
    if (this.picker) { this.picker = null; this.page='detail'; }
    else if (this.compactDetail && matchMedia('(max-width: 900px), (max-height:555px) and (orientation:landscape)').matches) this.compactDetail = false;
    else if (this.pin) { this.pin = ''; this.page='detail'; }
    else return false;
    host.renderUi();
    return true;
  }

  private celebrate(gains: Gain[], message: string, major: boolean, host: Host) {
    host.sound.playGrowth(major);
    const receipt = document.createElement('div');
    receipt.className = `growth-receipt ${major?'ascended':''}`;
    receipt.setAttribute('role','status');
    receipt.innerHTML = `${astrolabe}<div class="reward-banner">${headline(message)}${gainList(gains)}</div>
      ${Array.from({length:major?34:16},(_,i)=>`<i style="--angle:${i*137.51}deg;--reach:${33+i%8*6}%;--wait:${i%7*.025}s"></i>`).join('')}`;
    document.querySelector('.exhibit')?.appendChild(receipt);
    const count = document.querySelector<HTMLElement>('[data-power]');
    const power = gains.find(g=>g.label==='战力');
    if (count && power && !document.body.classList.contains('calm')) {
      const at = performance.now();
      const tick = (now: number) => {
        if (!count.isConnected) return;
        const remaining = Math.max(0,1-(now-at)/540);
        count.textContent = fmt(Math.round(power.after - (power.after-power.before) * remaining ** 3));
        if (remaining>0) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    setTimeout(()=>receipt.remove(), major?2300:1700);
  }

  public bind(root: HTMLElement, host: Host) {
    const main = root.querySelector<HTMLElement>('.collection');
    if (!main) return;
    const s = host.save, k=this.kind;
    const refresh = () => {
      const markup = this.list(allIds[k].map(id=>entry(s,k,id)),host.gl);
      const el = document.createElement('template');
      el.innerHTML = markup;
      for (const name of ['.shelf','footer']) {
        main.querySelector(`.catalogue ${name}`)!.replaceWith(el.content.querySelector(name)!);
      }
    };
    main.querySelector<HTMLInputElement>('#book-search')!.oninput = e => {
      this.filter.query = (e.target as HTMLInputElement).value;
      refresh();
    };
    main.querySelectorAll<HTMLSelectElement>('[data-filter]').forEach(sel => sel.onchange=()=>{
      this.filter[sel.dataset.filter as Filter] = sel.value;
      refresh();
    });
    main.onclick = e => {
      const button = (e.target as Element).closest('button');
      if (!button) return;
      const b=button.dataset, p=this.picker, list=slotsOf(s,k);
      if (b.candidate) {
        this.id=b.candidate;
        this.last[k]=this.id;
        this.flipped=false;
        this.compactDetail=true;
        this.action=null;
        if (p) p.remove=false;
        const comparing = p?list[p.slot]:this.pin;
        if (comparing && comparing!==this.id) this.page='compare';
        else if (this.page!=='grow'|| !entry(s,k,this.id).owned) this.page='detail';
        host.sound.playCardLift();
      } else if (b.bookTab) {
        this.page=b.bookTab as Page;
      } else if (b.lesson) {
        this.action=b.lesson as GrowthAction;
      } else if (b.purchase) {
        const planned=planGrowth(s,k,this.id,b.purchase as GrowthAction);
        if (!planned) return;
        Object.assign(s,planned.draft);
        saveSlot(s);
        this.action=planned.option.key;
        host.renderUi();
        this.celebrate(planned.gains,`${planned.option.title} · ${planned.option.next.split('→').pop()!.trim()}`,planned.option.major,host);
        return;
      } else if (b.slotTo && p) {
        p.slot=Number(b.slotTo);
        p.remove=false;
        this.page=list[p.slot] && list[p.slot]!==this.id ? 'compare' : 'detail';
      } else switch(b.book) {
        case 'reset': this.filter=blank(); break;
        case 'selected': this.compactDetail=true; main.querySelector(`[data-candidate="${this.id}"]`)?.scrollIntoView({block:'nearest'}); break;
        case 'back': this.compactDetail=false; break;
        case 'cancel': this.back(host); return;
        case 'flip': this.flipped=!this.flipped; host.sound.playCardLift(); return;
        case 'pixel': this.pixel=!this.pixel; break;
        case 'pin':
          this.pin=this.pin?'':this.id;
          this.page='detail';
          if (this.pin) { this.compactDetail=false; host.showToast(`已固定${cardName(k,this.id)}，再选一件对比`); }
          break;
        case 'seek':
          if(k==='scroll') host.seekScroll(this.id);
          else host.seek(k);
          return;
        case 'equip': {
          const current=list.indexOf(this.id), empty=list.indexOf(null);
          const slot=current>=0 ? current : k==='deity' && list.filter(Boolean).length>=5 ? 0 : Math.max(0,empty);
          this.picker = { slot, from:'library', remove:false };
          this.page = list[slot] && list[slot]!==this.id ? 'compare' : 'detail';
          break;
        }
        case 'remove':
          if (p) { p.remove=!p.remove; this.page='detail'; if (p.remove) this.id=list[p.slot]!; }
          break;
        case 'commit': {
          if (!p) return;
          const result = propose(s,k,p.slot,p.remove?null:this.id);
          if (!result.ok) { host.showToast(result.reason); return; }
          const name = cardName(k,p.remove?list[p.slot]:this.id);
          Object.assign(s,result.draft);
          saveSlot(s);
          this.back(host);
          host.showToast(`${name} · ${p.remove?`已${removal[k]}`:slotNames[k][result.destination]}`);
          return;
        }
        default: return;
      }
      host.sound.playCardHover();
      host.renderUi();
      if (b.lesson) root.querySelector('.estimate')?.scrollIntoView({block:'nearest'});
      if (b.book==='reset') root.querySelector('.shelf')?.scrollTo(0,0);
    };
  }
}
