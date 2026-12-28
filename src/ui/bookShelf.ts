import type { Collection } from '../engine/loadout';
import type { GlEngine } from '../render/glEngine';
import { TREASURES } from '../data/treasures';
import { SECRET_SCROLLS } from '../data/scrolls';
import { assetUrl } from '../assets';
import grounds from './cardGrounds.json';
import { kindLabel, portrait, wornLabel, type Entry } from './catalogue';
import { alertDot, fmt, icon } from './insignia';
import { escapeHtml as esc } from './ornament';
import { powerMark } from './powerDisplay';
import './bookShelf.css';

const freshFilters = () => ({ status:'', group:'', tier:'', faction:'', element:'', role:'', order:'', query:'' });
type Filters = ReturnType<typeof freshFilters>;
type Facet = Exclude<keyof Filters,'query'|'order'>;
const value = (o: Entry, key: Exclude<Facet,'status'>) => key==='element' ? o.tags[2] : o[key];
const dimensions = ['tier','group','faction','role','element'] as const;

export function findCards(items: Entry[], k: Collection, f: Filters) {
  const query = f.query.trim().toLowerCase();
  return items.filter(o => {
    const status: Record<string,boolean> = { '':true, '已拥有':o.owned, ['已'+wornLabel[k]]:o.slot >= 0,
      '未选用':o.owned && o.slot < 0, '可成长':!!o.upgrades.length, '未解锁':!o.owned, '已证道':o.awakened };
    return (status[f.status] ?? o.upgrades.includes(f.status.slice(1))) &&
      dimensions.every(key=>!f[key] || value(o,key)===f[key]) &&
      (!query || [o.name,...o.tags,...o.keywords].some(v => v.toLowerCase().includes(query)));
  }).sort((a,b) => {
    if (f.order==='战力'||f.order==='战术指数') return b.power-a.power;
    if (f.order==='等级') return b.level-a.level;
    if (f.order==='灵力') return a.rank-b.rank;
    if (f.order==='品阶') return b.rank-a.rank;
    return Number(b.owned)-Number(a.owned) || Number(b.slot>=0)-Number(a.slot>=0) || b.rank-a.rank;
  });
}

function specimen(o: Entry, gl: GlEngine, current: string, pin: string) {
  const installed = o.slot>=0 ? esc(o.where) : !o.owned ? icon('lock')+'未解锁' : '';
  const ready = o.upgrades[0];
  const {width, height, scenes}=grounds;
  const g=o.kind==='treasure'?scenes[TREASURES[o.id].tier]:
    o.kind==='scroll'?scenes[SECRET_SCROLLS[o.id].category]:null;
  const sky=g?` style="background:url('${assetUrl('./assets/treasures_atlas.png')}') ${100*g.x/(width-g.w)}% ${100*g.y/(height-g.h)}% / ${100*width/g.w}% ${100*height/g.h}% no-repeat"`:'';
  const lv = o.level ? `${o.level}级` : o.kind==='scroll' ? o.tier.replace(' 灵力','') : '';
  const rating=o.kind==='deity'?'战力':'战术指数';
  return `<button class="specimen ${o.awakened?'enlightened '+o.tier:''} ${o.owned?'':'unowned'} ${pin===o.id?'anchored':''}" style="--tier:${o.color}"
      data-candidate="${o.id}" aria-pressed="${o.id===current}"
      aria-label="${o.name} · ${o.where||(o.owned?'已拥有':'未解锁')} ${o.tier} ${o.level?lv:''}${ready?' 可'+ready:''} · ${rating} ${fmt(o.power)}${pin===o.id?' · 已固定':''}">
      <div class="mini-art"><div class="cameo"${sky}>${portrait(gl,o.kind,o.id,'relic',o.awakened)}</div>
        ${lv?`<span class="ordinal">${lv}</span>`:''}
        ${installed?`<span class="installed">${installed}</span>`:''}
        ${ready?`<span class="ready-actions ${ready==='突破'||ready==='进阶'||ready==='证道'?'ascend':''}" title="可${ready}">${alertDot('可'+ready)}<i>${ready}</i></span>`:''}
        ${pin===o.id?'<span class="pin-mark">固定</span>':''}
      </div><b>${o.name}</b>${powerMark(o.power,rating)}
    </button>`;
}

/** Filters and scrolling survive dossier redraws. Text input is never replaced mid-composition. */
export class BookShelf {
  private filters = freshFilters();
  private expanded = false;
  private top = 0;
  private resize?: ResizeObserver;
  private items: Entry[] = [];
  private updateList?: (rewind:boolean,changed?:Set<string>)=>void;

  disconnect() {
    this.resize?.disconnect();
    this.resize=undefined;
    this.updateList=undefined;
  }

  /** Spending can hide other cards' upgrade actions and change a filtered
   * list. Re-evaluate the full list but replace only changed specimens. */
  reprice(items:Entry[]) {
    const changed=new Set<string>();
    items.forEach((o,i)=>{
      const old=this.items[i];
      if(old?.id!==o.id || old.level!==o.level || old.power!==o.power || old.upgrades[0]!==o.upgrades[0])changed.add(o.id);
    });
    this.items=items;
    this.updateList?.(false,changed);
  }

  reset() {
    this.disconnect();
    this.filters = freshFilters();
    this.expanded = false;
    this.top=0;
  }

  private controls(k: Collection) {
    const f=this.filters;
    const order = k==='scroll' ? ['排序','灵力','战术指数'] : ['排序','品阶',k==='deity'?'战力':'战术指数','等级'];
    const equipped = '已'+wornLabel[k];
    const quick = ['全部','已拥有',equipped,k==='scroll'?'未选用':'可成长','未解锁'];
    const extended = ['全部','已拥有',equipped,'未选用',...(k==='scroll'?[]:['可成长',k==='deity'?'可突破':'可进阶']),...(k==='deity'?['可证道','已证道']:[]),'未解锁'];
    const buttons = (key:Facet, labels:string[]) => labels.map((v,i) =>
      `<button data-facet="${key}" data-pick="${i?esc(v):''}" aria-pressed="${(i?v:'')===f[key]}">${esc(v)}</button>`).join('');
    const group = (key:Facet, title:string) => {
      const labels=key==='status' ? extended : ['全部',...new Set(this.items.map(o=>value(o,key)))];
      return `<section><h4>${title}</h4><div class="facets">${buttons(key,labels)}</div></section>`;
    };
    return `<div class="catalogue-filters">
      <label class="query">${icon('search')}<input id="book-search" type="search" maxlength="50" aria-label="搜索名称、技能或效果" placeholder="搜名称或技能" value="${esc(f.query)}"></label>
      <select aria-label="排序方式" data-filter="order">${order.map((v,i)=>`<option value="${i?v:''}" ${v===f.order?'selected':''}>${v}</option>`).join('')}</select>
      <button data-book="filters" aria-expanded="${this.expanded}" aria-controls="facet-list">${icon('filters')}筛选<i></i></button>
    </div>
    <div class="quick-picks facets" aria-label="常用状态" ${this.expanded?'hidden':''}>${buttons('status',quick)}</div>
    <div class="fine-filters" id="facet-list" data-scroll="facets-${k}" ${this.expanded?'':'hidden'}>
      ${group('status','状态')}${group('group',k==='scroll'?'类别':'道途')}${group('tier',k==='scroll'?'消耗':'品阶')}
      ${k==='deity'?group('faction','阵营')+group('role','定位')+group('element','五行'):''}
    </div>`;
  }

  private summary(k:Collection, count:number, editing:boolean) {
    const active = Object.values(this.filters).some(Boolean);
    const canGrow = this.items.filter(i=>i.upgrades.length).length;
    const summary = this.expanded||active ? `筛选结果 ${count} / ${this.items.length}` :
      k==='scroll' ? '至多入库 4 张秘卷' : canGrow ? alertDot('可成长')+` 可成长 ${canGrow} ${k==='deity'?'名':'件'}` : '暂无可成长';
    const action=editing?'<button class="quiet" data-book="cancel">取消调整</button>':
      `<button class="quiet" data-book="selected">${icon('target')} 定位已选</button>`;
    return `<span aria-live="polite">${summary}</span>
      ${active?'<button class="quiet" data-book="reset">重置</button>':''}
      ${this.expanded?'<button class="plain" data-book="apply">查看结果</button>':action}`;
  }

  private empty(k:Collection) {
    return `<p class="empty-state">未找到符合条件的${kindLabel[k]}<br><button class="plain" data-book="reset">清空筛选</button></p>`;
  }

  render(items: Entry[], gl: GlEngine, k: Collection, id: string, pin: string, daoSource:number, position?:string) {
    this.items=items;
    const list=findCards(items,k,this.filters);
    return `<section class="catalogue" data-register="${k}">
      <div class="shelf-head">
        <h2>${position?'选择'+kindLabel[k]:kindLabel[k]+'图鉴'}</h2>
        ${position?`<button class="editing-now" data-book="selected">${position} · 查看已选 ›</button>`:
          `<span>已收录 ${items.filter(i=>i.owned).length} / ${items.length}${k==='deity'?`<b class="dao-stock" title="鸿蒙道源 · 用于神将证道（寻仙或首通 4-3 / 5-3 / 无尽每 3 重可得）"><i class="dao-gem"></i>道源 ${daoSource}</b>`:''}</span>`}
      </div>
      <div class="book-leaf">${this.controls(k)}
        <div class="shelf" role="group" aria-label="${kindLabel[k]}列表" ${this.expanded?'hidden':''}>
          ${list.length?list.map(o=>specimen(o,gl,id,pin)).join(''):this.empty(k)}
        </div><footer>${this.summary(k,list.length,!!position)}</footer>
      </div>
    </section>`;
  }

  sequence(k:Collection,id:string) {
    const list=findCards(this.items,k,this.filters);
    const active=this.items.find(o=>o.id===id);
    if(active && !list.includes(active))list.unshift(active);
    return list;
  }

  collapse(root:HTMLElement) {
    if(!this.expanded)return false;
    root.querySelector<HTMLButtonElement>('[data-book=filters]')?.click();
    return true;
  }

  bind(main: HTMLElement, gl:GlEngine, k:Collection, current:()=>string, pin:string, editing:boolean, select:()=>void) {
    const book=main.querySelector<HTMLElement>('.catalogue')!;
    const toggle=book.querySelector<HTMLButtonElement>('[data-book=filters]')!;
    const query=book.querySelector<HTMLInputElement>('#book-search')!;
    const sort=book.querySelector<HTMLSelectElement>('[data-filter=order]')!;
    const fine=book.querySelector<HTMLElement>('.fine-filters')!;
    const quick=book.querySelector<HTMLElement>('.quick-picks')!;
    const shelf=book.querySelector<HTMLElement>('.shelf')!;
    let rewind=false;
    const syncEdges=()=>{
      if(!shelf.clientHeight)return;
      // scrollTop writes are ignored while detailed filters hide the list.
      // Rewind on its first real layout, before drawing the newly matched cards.
      if(rewind) { rewind=false; shelf.scrollTop=0; }
      this.top=shelf.scrollTop;
      shelf.classList.toggle('has-above',this.top>1);
      shelf.classList.toggle('has-below',this.top+shelf.clientHeight<shelf.scrollHeight-1);
    };
    shelf.onscroll=syncEdges;
    const resize=this.resize=new ResizeObserver(syncEdges);
    const refreshList=()=>{
      resize.disconnect();
      resize.observe(shelf);
      // ResizeObserver delivers the initial geometry before paint. Avoid a
      // synchronous layout while the rest of the collection is being built.
      const n=dimensions.filter(key=>this.filters[key]).length+
        Number(!!this.filters.status && ![...quick.querySelectorAll<HTMLElement>('[data-pick]')].some(b=>b.dataset.pick===this.filters.status));
      toggle.querySelector('i')!.textContent=n?String(n):'';
    };
    const update=this.updateList=(clearScroll=true,changed?:Set<string>)=>{
      if(clearScroll) { rewind=true; this.top=0; }
      const list=findCards(this.items,k,this.filters);
      // Keep matching portraits mounted, including their current animation pose.
      // DOM order is also keyboard order, so sorting moves the buttons themselves.
      const keep=new Set(list.map(o=>o.id));
      const cards=new Map<string,HTMLButtonElement>();
      for(const button of shelf.querySelectorAll<HTMLButtonElement>('[data-candidate]')) {
        const id=button.dataset.candidate!;
        if(keep.has(id) && !changed?.has(id))cards.set(id,button);
        else button.remove();
      }
      if(!list.length)shelf.innerHTML=this.empty(k);
      else {
        shelf.querySelector('.empty-state')?.remove();
        const missing=list.filter(o=>!cards.has(o.id));
        if(missing.length) {
          const area=document.createElement('template');
          area.innerHTML=missing.map(o=>specimen(o,gl,current(),pin)).join('');
          for(const card of area.content.querySelectorAll<HTMLButtonElement>('[data-candidate]'))cards.set(card.dataset.candidate!,card);
        }
        list.forEach((o,i)=>{
          const node=cards.get(o.id)!;
          if(shelf.children[i]!==node)shelf.insertBefore(node,shelf.children[i]??null);
        });
      }
      if(k==='deity')gl.gallery.register(shelf);
      book.querySelector('footer')!.innerHTML=this.summary(k,list.length,editing);
      shelf.hidden=this.expanded;
      fine.hidden=!this.expanded;
      quick.hidden=this.expanded;
      toggle.setAttribute('aria-expanded',String(this.expanded));
      book.querySelectorAll<HTMLButtonElement>('[data-facet]').forEach(b=>{
        const active=String(this.filters[b.dataset.facet as Facet]===b.dataset.pick);
        if(b.getAttribute('aria-pressed')!==active)b.setAttribute('aria-pressed',active);
      });
      refreshList();
    };
    const clear=()=>{
      this.filters=freshFilters();
      query.value=sort.value='';
      update();
    };
    const type=()=>{
      if(this.filters.query===query.value)return;
      this.filters.query=query.value;
      update();
    };
    query.addEventListener('input',e=>{if(!(e as InputEvent).isComposing)type();});
    query.addEventListener('compositionend',type);
    query.addEventListener('keydown',e=>{
      // Escape belongs to the IME, then to the search, before page navigation.
      if(e.key!=='Escape' || (!e.isComposing && !query.value))return;
      e.stopPropagation();
      if(e.isComposing)return;
      e.preventDefault();
      query.value='';
      type();
    });
    sort.onchange=()=>{this.filters.order=sort.value; update();};
    book.onclick=e=>{
      const button=(e.target as Element).closest('button');
      if(!button)return;
      const b=button.dataset;
      if(b.facet) {
        this.filters[b.facet as Facet]=b.pick!;
        update();
      } else if(b.book==='reset') {
        clear();
        (this.expanded?toggle:query).focus({preventScroll:true});
      } else if(b.book==='filters'||b.book==='apply') {
        this.expanded=!this.expanded;
        update(false);
        if(!this.expanded)toggle.focus({preventScroll:true});
      } else if(b.book==='selected') {
        const lookup=()=>book.querySelector<HTMLButtonElement>(`[data-candidate="${current()}"]`);
        this.expanded=false;
        if(!lookup())clear();
        else update(false);
        rewind=false;
        lookup()?.scrollIntoView({block:'center',inline:'nearest'});
        this.top=shelf.scrollTop;
        select();
      } else return;
      e.stopPropagation();
    };
    if(this.top)shelf.scrollTop=this.top;
    refreshList();
  }
}
