import { protectCommit } from './confirmPress';
import { SECRET_SCROLLS } from '../data/scrolls';
import { scrollPairs } from './scrollPairs';
import { computeDeityStats } from '../engine/progression';
import { formationPower } from '../engine/power';
import { trialStatus } from '../engine/trials';
import { deityPowerAxes, partyPreview, POWER_AXES, powerMark, type PowerDisplay } from './powerDisplay';
import { assess } from '../engine/skillValue';
import { computeResonance } from '../data/treasures';
import { forecastGrowth, purchaseGrowth } from '../engine/growth';
import { applyLineup, propose, slotNames, slotsOf, type Collection } from '../engine/loadout';
import { saveSlot } from '../engine/saveManager';
import type { CardRenderItem, GlEngine } from '../render/glEngine';
import type { SaveSlotData } from '../types';
import { allIds, cardName, companionStage, entry, kindLabel, lineupSummary, portrait, sheet, wornLabel, type Capability, type Entry, type Sheet } from './catalogue';
import { growthPanel, cultivationButton, adjustGrowth, attributeMark } from './growthPanel';
import { GrowthEffect } from './growthEffect';
import { alertDot, fmt, icon, pedestal, seal } from './insignia';
import { astrolabe, cloud } from './ornament';
import { BookShelf } from './bookShelf';
import { destinyLink } from './ascension';
import { ArtRoom } from './artRoom';
import { formatSkillText } from './richText';
import './collection.css';

interface Host {
  gl: GlEngine;
  power:PowerDisplay;
  settings:{reducedMotion:boolean};
  save: SaveSlotData;
  renderUi(): void;
  refreshCourt(): boolean;
  watchShowcase(): void;
  showToast(message: string): void;
  seek(kind: 'deity' | 'treasure'): void;
  seekScroll(id:string): void;
  seekStage(id:string): void;
  showDestiny(id:string,mode:'preview',source:HTMLButtonElement):void;
  navigate(screen: 'campaign' | 'packs'): void;
  sound: { playPower(up:boolean,major:boolean,milestone:boolean):void; playGrowth(major: boolean): void; playCardLift(): void; playCardHover(): void };
}
type Page = 'detail' | 'grow' | 'compare';
type Picker = { slot: number; from: 'campaign' | 'library'; remove: boolean; original?:string; previous?:string };
const compact = () => matchMedia('(max-width: 900px), (max-height:555px) and (orientation:landscape)').matches;
const removal = { deity:'下阵', treasure:'卸下', scroll:'移出' };
const actions = { add:'选用', replace:'替换', swap:'互换', move:'移位', remove:'卸下' };
function ability(a: Capability) {
  return `<section class="capability"><h4><em>${a.title}</em>${a.name}<small>${a.extra || ''}</small></h4>
    <p>${formatSkillText(a.desc, { scaled: a.scaled !== false })}</p>${a.detail ? `<strong>${a.detail}</strong>` : ''}</section>`;
}

const peerCeilingCache = new Map<string, readonly [number, number, number, number, number, number]>();
function deityPeerCeilings(level: number, realm: number, stars: number) {
  const key = `${level}|${realm}|${stars}`;
  let ceilings = peerCeilingCache.get(key);
  if (!ceilings) {
    let hp = 0, atk = 0, def = 0, spd = 0, crit = 0, critDmg = 0;
    for (const id of allIds.deity) {
      const st = computeDeityStats({ id, level, realm, stars, skillLv: 1, xp: 0, shards: 0 });
      if (st.hp > hp) hp = st.hp;
      if (st.atk > atk) atk = st.atk;
      if (st.def > def) def = st.def;
      if (st.spd > spd) spd = st.spd;
      if (st.crit > crit) crit = st.crit;
      if (st.critDmg > critDmg) critDmg = st.critDmg;
    }
    ceilings = [hp, atk, def, spd, crit, critDmg] as const;
    if (peerCeilingCache.size >= 64) {
      const oldest = peerCeilingCache.keys().next().value;
      if (oldest) peerCeilingCache.delete(oldest);
    }
    peerCeilingCache.set(key, ceilings);
  }
  return ceilings;
}

/** The ruler for each stat is the best among all deities at the same
 * cultivation, so the six unrelated units never share one scale. */
function attributeRows(s:SaveSlotData, o:Entry, stats:Sheet['stats']) {
  const current=s.roster[o.id] ?? { level:1, realm:0, stars:1, skillLv:1, xp:0, shards:0 };
  const ceilings=o.kind==='deity' ? deityPeerCeilings(current.level, current.realm, current.stars) : null;
  const rows=stats.map(([name,value,formatted],i)=>{
    const scale=ceilings ? Math.max(value, ceilings[i]) : value;
    const bar=ceilings ? `<i aria-hidden="true" style="--length:${100*value/(scale||1)}%"></i>` : '';
    return `<span>${attributeMark(name)}${name}${bar}<b>${formatted||fmt(value)}</b></span>`;
  }).join('');
  return `<div class="stat-line ${o.kind}"${ceilings?' title="各项以同等修行的神将最高值为满格"':''}>${rows}</div>`;
}

/** Both profiles use one scale so the lengths remain comparable across rows. */
function compareAxes(s:SaveSlotData, a:string, b:string) {
  const profile=(id:string)=>{
    const {profile,total}=assess(s.roster[id] ?? {id,level:1,stars:1,realm:0,skillLv:1});
    return Object.fromEntries(POWER_AXES.map(({key})=>[key,100*profile[key]/total]));
  };
  const left=profile(a), right=profile(b);
  const ceiling=Math.max(1,...POWER_AXES.flatMap(({key})=>[left[key],right[key]]));
  const side=(value:number)=>`<b>${Math.round(value)}%</b><i aria-hidden="true" style="--length:${100*value/ceiling}%"></i>`;
  return `<div class="axis-duel" role="group" aria-label="技能倾向对比">${POWER_AXES.map(({key,label,color})=>
    `<div style="--pigment:${color}">${side(left[key])}<strong>${label}</strong>${side(right[key])}</div>`).join('')}</div>`;
}

export class CollectionView {
  public readonly growthEffect = new GrowthEffect();
  public kind: Collection = 'deity';
  public id = 'nezha';
  public picker: Picker | null = null;
  public flipped = false;
  public pixel = false;
  private page: Page = 'detail';
  private compactDetail = false;
  private pin = '';
  private shelf = new BookShelf();
  private ledgerResize?: ResizeObserver;
  public room?: ArtRoom;
  private targetLevel=0;
  private last: Partial<Record<Collection,string>> = {};

  get shelfOnly() {
    return !this.room && !this.compactDetail && compact();
  }

  public unmount() {
    this.ledgerResize?.disconnect();
    this.ledgerResize=undefined;
    this.shelf.disconnect();
    this.growthEffect.clear();
  }

  public open(save: SaveSlotData, kind: Collection, options: { slot?: number; focus?: string; grow?: boolean; equip?: boolean } = {}) {
    this.kind = kind;
    this.pin = '';
    this.flipped = false;
    this.targetLevel=0;
    this.shelf.reset();
    if(this.room)this.pixel=this.room.initialPixel;
    this.room=undefined;
    const slot = options.slot;
    this.picker = slot == null ? null : { slot, from:'campaign', remove:false };
    const slots = slotsOf(save, kind);
    this.id = options.focus || (slot != null ? slots[slot] : this.last[kind]) || slots.find(Boolean) ||
      allIds[kind].find(id => entry(save,kind,id).owned) || allIds[kind][0];
    this.compactDetail = !!options.focus;
    this.page = options.grow && kind!=='scroll' ? 'grow' : (slot!=null && slots[slot] && options.focus && this.id!==slots[slot] ? 'compare':'detail');
    if(options.equip && kind==='deity' && save.roster[this.id])this.equip(slots);
  }

  private equip(list:Array<string|null>) {
    const current=list.indexOf(this.id),empty=list.indexOf(null);
    const slot=current>=0?current:Math.max(0,empty);
    this.picker={slot,from:'library',remove:false,original:this.id};
    this.page=list[slot]&&list[slot]!==this.id?'compare':'detail';
  }

  private gallery(o: Entry, gl: GlEngine) {
    const scroll = this.kind==='scroll';
    return `<section class="display-stage">
      <div class="title-slip" aria-hidden="true">${o.kind==='deity'&&o.subtitle.length<=6&&!this.picker?o.subtitle:o.tags[0]}</div>
      <div class="exhibit">
        ${scroll?`<div class="halo">${astrolabe}</div>`:''}
        ${scroll ? `<div class="scroll-relic" data-scroll-type="${SECRET_SCROLLS[o.id].category}" style="color:${o.color}" aria-hidden="true">
          <i class="brocade"></i><i class="scroll-spool"></i><div class="mandala">${portrait(gl,'scroll',o.id)}</div>
          <i class="pole-star"></i><i class="pole-star"></i></div>` :
          `<button id="showpiece-slot" data-book="flip" aria-label="翻转卡面"></button>`}
        ${pedestal}
      </div>
      <div class="stage-caption">
        <span>${cloud}${o.subtitle}${cloud}</span>
        ${scroll ? '' : `<div class="pair"><button class="plain" id="btn-flip" data-book="flip">${icon('compare')} 翻面</button>
          <button class="plain" id="btn-pixel" data-book="pixel" aria-pressed="${this.pixel}">${this.pixel?'开启光效':'原画'}</button>
          <button class="plain" data-book="expand">${icon('expand')} 鉴赏</button></div>`}
      </div>
    </section>`;
  }

  public present(gl:GlEngine,card:CardRenderItem,time:number,calm:boolean) {
    const t=calm?0:time;
    if(!card.disableLighting) {
      const room=!!this.room;
      const size=card.h*(room?1.44:1.19);
      const power=this.growthEffect.intensity();
      if(room) {
        gl.drawAureole('sky',card.x,card.y,size,-t*.065,.86);
        gl.drawAureole('lotus',card.x,card.y,size*1.09,t*.052,.29,true);
      } else {
        gl.drawAureole('sky',card.x,card.y,size,t*.042,.62+power*.23);
        if(power>0) {
          gl.drawAureole(this.kind==='deity'?'lotus':'tide',card.x,card.y,size*(1.02+power*.24),-power*.61,power*.87);
          gl.drawAureole('sky',card.x,card.y,size*1.13,-t*.49,power*.54,true);
        }
      }
    }
    if(!calm) {
      if(this.room)this.room.pose(card);
      else this.growthEffect.illuminate(card);
    }
    gl.drawCards([card],time);
  }

  private identity(o: Entry) {
    return `<div class="entry-title">
      <div class="item-title ${o.name.length>5?'long-name':o.name.length>3?'mid-name':''}"><h2>${o.name}</h2>${seal(o.owned ? (o.slot >= 0 ? wornLabel[this.kind] : '已获') : '未得')}
        </div>
      <span class="card-rating" title="${o.kind==='deity'?'满级证道后达到固定战力。实战表现会随站位和阵容变化。':'战术指数计入全阵战力，部分被动需要搭配对应牌组。'}"><span>${o.owned?'':'初始'}${o.kind==='deity'?'战力':'战术指数'}</span><b data-power>${fmt(o.power)}</b></span>
      <div class="rank-line"><span>${o.caption}</span>${o.grade ? `<span class="stars" aria-label="${this.kind==='deity'?`${o.grade}星`:`炼阶${o.grade}阶`}">${[1,2,3,4,5].map(n=>`<i class="${n<=o.grade?'lit':''}">${icon('star')}</i>`).join('')}</span>` : ''}</div>
    </div>`;
  }

  private companions(o: Entry, s: SaveSlotData, gl: GlEngine) {
    return `<section class="scroll-school"><h4>${cloud} 妙用相生 ${cloud}</h4>
      ${scrollPairs(o.id).map(({ id, note }) => {
        const partner = entry(s, 'scroll', id);
        return `<button data-scroll-pair="${id}" aria-label="查看${partner.name}">
          <i style="color:${partner.color}">${portrait(gl,'scroll',id)}</i>
          <b>${partner.name}<small>${partner.tier}</small><em>${partner.where || (partner.owned ? '已收录' : '未解锁')}</em></b>
          <span>${formatSkillText(note, { scaled: false })}</span>
        </button>`;
      }).join('')}
    </section>`;
  }

  private details(o: Entry, s: SaveSlotData, gl: GlEngine) {
    const k = this.kind, d = sheet(s,k,o.id);
    if (k==='scroll') {
      const [lead, ...rules] = d.skills;
      const sc = SECRET_SCROLLS[o.id];
      return `<header class="incantation"><b>${sc.cost}</b> 灵力 <strong style="color:${o.color}">${o.tags[0]}</strong>
          <span>${sc.reusable?'每轮限用一次':'本场限用一次'}</span></header>
        ${rules.length ? rules.map(ability).join('') + `<p class="caption">${formatSkillText(lead.desc, { scaled: false })}</p>` :
          `<p class="verse">${formatSkillText(lead.desc.replace(/(?:本场只能使用1次|每轮可用1次)。$/, ''))}</p>`}
        ${this.companions(o,s,gl)}`;
    }
    const skills = d.skills.map(ability).join('');
    const lv = k==='deity' ? s.roster[o.id]?.skillLv : o.level;
    return `<div class="tokens"><strong style="color:${o.color}">${o.tags[0]}</strong>${o.tags.slice(1).map(v=>`<span>${v}</span>`).join('')}</div>
      ${attributeRows(s,o,d.stats)}
      ${k==='deity'?deityPowerAxes(s,o.id):''}
      ${k==='deity'&&!this.picker?destinyLink(s,gl,o.id):''}
      ${o.owned ? '' : `<div class="notice">未解锁 · ${d.source}</div>`}
      <p class="caption">${k==='deity'?`道法 ${lv || 1} 级 · 10 / 20 / 30 / 40 级提升`:'宝术与被动'}</p>
      ${skills}${d.lore?`<blockquote>${d.lore}</blockquote>`:''}`;
  }

  private comparison(s: SaveSlotData, a: string, b: string, gl: GlEngine, edit?: {info:string, action:string}) {
    const k = this.kind;
    const unit = k==='deity'?'名神将':k==='treasure'?'件灵宝':'卷秘卷';
    if (!a || a===b) return `<div class="notice">已固定「${cardName(k,b)}」。再选一${unit}对比。</div>`;
    const leftCard=entry(s,k,a),rightCard=entry(s,k,b);
    const delta=rightCard.power-leftCard.power;
    const difference=`<div class="card-difference"><span>${k==='treasure'?'单件':k==='deity'?'单将':'单卷'}差值</span><b class="${!delta?'':delta>0?'positive':'negative'}">${!delta?'持平':(delta>0?'+':'−')+fmt(Math.abs(delta))}</b></div>`;
    const swap=edit?.action==='swap';
    const direction=edit?.action?`<span class="duet-arrow" role="img" aria-label="${swap?'互换':'替换'}">
      <svg viewBox="0 0 40 36" aria-hidden="true" fill="currentColor">${swap?
        '<path d="M2 18Q6 8 27 9L24 3L37 12L23 17L27 12Q10 12 2 18M38 18Q34 28 13 27L16 33L3 24L17 19L13 24Q30 24 38 18"/>':
        '<path d="M1 18L25 16L21 8L39 18L21 28L25 20Z"/>'}</svg></span>`:'';
    const left = sheet(s,k,a), right = sheet(s,k,b);
    const row = (l: string,r: string) => `<div class="duet"><div>${l}</div><div>${r}</div></div>`;
    const hero = (o:Entry,side:string) => `<div class="duet-face" style="--tier:${o.color}">${portrait(gl,k,o.id,'relic',o.awakened)}</div>
      <div class="face-label"><small>${side} · ${o.where || (o.owned?'已拥有':'未解锁')}</small><strong>${o.name}</strong>${powerMark(o.power,o.kind==='deity'?'战力':'战术指数')}</div>`;
    const summary = (o:Entry) => `<p>${o.caption}</p>${o.tags.join(' · ')}`;
    const stats = right.stats.map(([label,n,formatted],i) => {
      const [,v,display] = left.stats[i];
      const inc = label==='灵力' ? v-n : n-v;
      const scale=Math.max(v,n,Number.EPSILON);
      return `<div class="paired-stat"><b>${display||fmt(v)}</b><i aria-hidden="true" style="--length:${100*v/scale}%"></i>
        <strong>${label}</strong><i aria-hidden="true" style="--length:${100*n/scale}%"></i>
        <b class="${!inc?'':inc>0?'positive':'negative'}">${formatted||fmt(n)}${!inc?'':n>v?'↑':'↓'}</b></div>`;
    }).join('');
    const skills = Array.from({ length: Math.max(left.skills.length,right.skills.length) },(_,i) =>
      row(left.skills[i]?ability(left.skills[i]):'—', right.skills[i]?ability(right.skills[i]):'—')).join('');
    return `<div class="compare-list"><div class="duet-header">${row(hero(leftCard,this.picker?'当前':'固定'),hero(rightCard,'候选'))}${direction}</div>
      <div class="proposal duet-power${swap?' swapping':''}">${edit?.info||''}${difference}</div>${k==='deity'?compareAxes(s,a,b):''}
      ${row(summary(leftCard),summary(rightCard))}${stats}${skills}</div>`;
  }

  private editing(s: SaveSlotData, p: Picker, comparing:boolean) {
    const k = this.kind, target = slotsOf(s,k)[p.slot];
    const plan = propose(s,k,p.slot,p.remove?null:this.id);
    const change = plan.ok && plan.action !== 'swap' && plan.action !== 'move';
    const preview = change ? lineupSummary(plan.draft,k) : '';
    const old = lineupSummary(s,k);
    const label = plan.ok ? plan.action==='remove'?removal[k] : plan.action==='add'?wornLabel[k]:actions[plan.action] : '';
    const describe = plan.ok ?
      `${slotNames[k][plan.destination]} · ${cardName(k,target)} ${plan.action==='swap'?'⇄':'→'} ${cardName(k,p.remove?null:this.id)}` : plan.reason;
    const from = change && k!=='scroll' ? lineupSummary(s,'scroll') : '';
    const to = change && k!=='scroll' ? lineupSummary(plan.draft,'scroll') : '';
    const benefits = change && k==='treasure' ? computeResonance(plan.draft.equippedTreasures).summary : '';
    return {
      action:plan.ok?plan.action:'',
      info: `${comparing&&plan.ok?'':`<b>${describe}</b>`}${plan.ok?partyPreview(s,plan.draft):''}
        ${k!=='deity' && preview && old!==preview ? `<p>原 · ${old}</p><strong>新 · ${preview}</strong>` : ''}
        ${from!==to ? `<p>牌库 · ${from} → ${to}</p>` : ''}
        ${benefits ? `<p>${benefits}</p>` : ''}`,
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
        ${id?portrait(gl,k,id,'relic',s.roster[id]?.awakened):icon('plus')}<span>${slotNames[k][i]}</span></button>`).join('')}</div>`;
  }

  public render(gl: GlEngine, s: SaveSlotData) {
    if(this.room)return this.room.render(gl,this.pixel);
    const k=this.kind, p=this.picker;
    const items = allIds[k].map(id=>entry(s,k,id));
    const o = items.find(e=>e.id === this.id)!;
    const {classes,body}=this.spread(gl,s,o);
    return `<main class="${classes}">
      ${this.shelf.render(items,gl,k,this.id,p?'':this.pin,s.daoSource,p?slotNames[k][p.slot]:undefined)}
      ${body}
    </main>`;
  }

  private spread(gl:GlEngine,s:SaveSlotData,o:Entry,keepStage=false) {
    const k=this.kind, p=this.picker;
    const current = p ? slotsOf(s,k)[p.slot] : this.pin;
    const canCompare = !!current && current!==o.id;
    const comparison = this.page==='compare' && canCompare;
    const edit = p && this.editing(s,p,comparison);
    const tab = (key: Page, name: string, more = '') => `<button data-book-tab="${key}" aria-pressed="${key===this.page}">${name}${more}</button>`;
    const growth = this.page === 'grow' && o.owned && !p && k!=='scroll';
    const active=growth?forecastGrowth(s,k,o.id,this.targetLevel):null;
    let growNote = '';
    if (active && k === 'deity') {
      const gate = trialStatus(s, o.id);
      if (gate.state === 'complete') growNote = '已证道，神通常驻。';
      else if (gate.state === 'ready') growNote = '可证道，解锁终极神相。';
      else if (gate.state === 'source' && active.level >= gate.level) growNote = `已到 ${gate.level} 级，证道还差 ${gate.cost - s.daoSource} 枚鸿蒙道源。`;
      else if (gate.state === 'train') growNote = `${gate.level} 级可证道，需 ${gate.cost} 枚鸿蒙道源。`;
    }
    const assign = o.slot>=0 ? '调整位置' : k==='deity' ? '上阵' : k==='scroll'?'加入牌库':'装备';
    const classes=`workbench collection interactive ${this.compactDetail?'view-detail':''} ${p?'picking':''} ${growth?'growing':''} ${comparison?'comparing':''}`;
    const body=`${comparison||keepStage?'':this.gallery(o,gl)}
      <section class="dossier ${p||comparison?'':'unbound'}">
        <div class="folio" data-scroll="folio-${k}-${o.id}-${this.page}-${p?.slot}${p?.remove?'x':''}">
        <div class="book-back"><button class="quiet" data-book="back" aria-label="返回列表">${icon('back')}<span>返回</span></button>
          <b>${p ? `调整${slotNames[k][p.slot]}` : `${kindLabel[k]}详情`}</b>
          <span></span></div>
        ${this.destinations(s,gl)}${p||comparison?'':this.identity(o)}
        <div class="book-tabs">
          ${tab('detail','详情')}
          ${p?'':o.owned && k!=='scroll'?tab('grow',k==='deity'?'修行':'强化',o.upgrades.length?alertDot(`可${o.upgrades.join('、')}`):''):''}
          ${canCompare ? tab('compare','对比') : ''}
          ${!p?`<button data-book="pin" aria-pressed="${!!this.pin}">${this.pin?'取消固定':'固定对比'}</button>`:''}
        </div>
        <div class="reading" data-scroll="read-${k}-${o.id}-${this.page}-${p?.slot}${p?.remove?'x':''}" tabindex="0">
          ${comparison?this.comparison(s,current!,o.id,gl,edit||undefined):
            (edit?`<div class="proposal">${edit.info}</div>${this.identity(o)}`:'')+(active?growthPanel(active,s,growNote):this.details(o,s,gl))}
          ${active&&k==='deity'?destinyLink(s,gl,o.id):''}
        </div>
        </div>
        <footer class="ledger-buttons">
          <button class="ledger-more" data-book="more" aria-label="向下查看更多" hidden>更多<i></i></button>
          ${edit ? edit.footer : active ?
            `<button class="plain" data-book="equip">${assign}</button>${active.level===active.cap?
              k==='deity'?`<button class="imperial invest" data-destiny="${o.id}"><b>${o.awakened?'证道圆满':o.upgrades.includes('证道')?'前往证道':'证道之路'}</b></button>`:
              '<button class="imperial invest" data-book-tab="detail"><b>查看宝术</b></button>':cultivationButton(active)}` :
            k==='scroll' ? `<button class="plain" data-book="campaign">返回出征</button><button class="imperial" data-book="${o.owned?'equip':'seek'}">${o.owned?assign:'前往解锁'}</button>` :
            o.owned ? `<button class="plain" data-book="equip">${assign}</button><button class="imperial" data-book-tab="grow">${k==='deity'?'修行':'强化'}</button>` :
            `<button class="imperial" data-book="seek">${k==='deity'?(companionStage(o.id)?'前往首通':'前往启卷'):'前往启匣'}</button>`}
        </footer>
      </section>`;
    return {classes,body};
  }

  /** A new purchase continues the running counter. A page change lands it. */
  private refresh(root:HTMLElement,main:HTMLElement,host:Host,purchased?:Entry) {
    if(!purchased)host.power.settle();
    this.growthEffect.clear();
    const o = purchased ?? entry(host.save, this.kind, this.id);
    const existingStage = main.querySelector<HTMLElement>('.display-stage');
    const p = this.picker;
    const current = p ? slotsOf(host.save, this.kind)[p.slot] : this.pin;
    const comparing = this.page === 'compare' && !!current && current !== o.id;
    const reuseStage = !!purchased || (!!existingStage && !comparing && this.kind !== 'scroll');
    const {classes,body}=this.spread(host.gl,host.save,o,reuseStage);
    const selected=main.querySelector<HTMLButtonElement>('.specimen[aria-pressed=true]');
    if(selected?.dataset.candidate!==this.id) {
      selected?.setAttribute('aria-pressed','false');
      main.querySelector(`[data-candidate="${this.id}"]`)?.setAttribute('aria-pressed','true');
    }
    this.ledgerResize?.disconnect();
    // Removing a focused tab can flush layout. Detach its old dossier before
    // resizing the stage so only the incoming page uses the new grid.
    main.querySelector('.dossier')!.remove();
    // Keep the stage and #showpiece-slot mounted across upgrades and single-card
    // switches so switching deities avoids DOM teardown and forced layout reads.
    if (reuseStage && existingStage) {
      existingStage.querySelector('.growth-receipt')?.remove();
      if (!purchased) {
        const slip = existingStage.querySelector('.title-slip');
        const nextSlip = o.kind==='deity'&&o.subtitle.length<=6&&!this.picker?o.subtitle:o.tags[0];
        if (slip && slip.textContent !== nextSlip) slip.textContent = nextSlip;
        const caption = existingStage.querySelector('.stage-caption > span');
        if (caption) caption.innerHTML = `${cloud}${o.subtitle}${cloud}`;
        const pixelBtn = existingStage.querySelector<HTMLButtonElement>('#btn-pixel');
        if (pixelBtn) {
          pixelBtn.setAttribute('aria-pressed', String(this.pixel));
          pixelBtn.textContent = this.pixel ? '开启光效' : '原画';
        }
      }
    } else existingStage?.remove();
    main.className=classes;
    main.insertAdjacentHTML('beforeend',body);
    host.gl.gallery.register(main.querySelector<HTMLElement>('.dossier')!);
    this.bindDossier(root,main,host);
    if(!reuseStage)host.watchShowcase();
  }

  private restoreCandidate(p:Picker, restore=true) {
    if(p.remove && p.previous && restore) this.id=p.previous;
    p.remove=false;
    p.previous=undefined;
  }

  private showShelf(main:HTMLElement,host:Host) {
    this.compactDetail=false;
    main.classList.remove('view-detail');
    host.watchShowcase();
    // The last upgrade may have removed this card from an affordability filter.
    const card=main.querySelector<HTMLButtonElement>(`.shelf:not([hidden]) [data-candidate="${this.id}"]`);
    const target=card??main.querySelector<HTMLButtonElement>('.catalogue [data-book=selected]')
      ??main.querySelector<HTMLButtonElement>('.catalogue [data-book=filters]');
    if (target) requestAnimationFrame(() => { if (target.isConnected) target.focus({preventScroll:true}); });
  }

  public back(host: Host, committed=false): boolean {
    if(this.room) {
      const original=this.room;
      this.flipped=original.initialFlip;
      this.pixel=original.initialPixel;
      this.room=undefined;
      host.renderUi();
      original.restore(document.body);
      return true;
    }
    if (!committed && this.shelf.collapse(document.body)) return true;
    if (this.picker?.from==='campaign') { host.navigate('campaign'); return true; }
    if (this.picker) {
      if(!committed && this.picker.original) this.id=this.picker.original;
      this.last[this.kind]=this.id;
      this.picker = null;
      this.page='detail';
      this.compactDetail=true;
    }
    else if (this.compactDetail && compact()) {
      const main=document.querySelector<HTMLElement>('.workbench.collection');
      if(main) {
        this.showShelf(main,host);
        return true;
      }
      this.compactDetail=false;
    }
    else if (this.pin) { this.pin = ''; this.page='detail'; }
    else return false;
    host.renderUi();
    return true;
  }

  public bind(root: HTMLElement, host: Host) {
    this.ledgerResize?.disconnect();
    const room=root.querySelector<HTMLElement>('.art-room');
    if(room && this.room) {
      this.room.bind(room,{
        exit:()=>this.back(host),
        flip:()=>{ this.flipped=!this.flipped; host.sound.playCardLift(); },
        lighting:()=>{ this.pixel=!this.pixel; host.sound.playCardHover(); host.renderUi(); },
        turn:()=>{ this.flipped=false; host.sound.playCardLift(); host.renderUi(); },
      });
      return;
    }
    const main = root.querySelector<HTMLElement>('.collection');
    if (!main) return;
    this.shelf.bind(main,host.gl,this.kind,()=>this.id,this.picker?'':this.pin,!!this.picker,()=>{
      this.compactDetail=true;
      main.classList.add('view-detail');
      host.watchShowcase();
      const target = compact() ? '.book-tabs [aria-pressed=true]' : `[data-candidate="${this.id}"]`;
      const btn = main.querySelector<HTMLButtonElement>(target);
      if (btn) requestAnimationFrame(() => { if (btn.isConnected) btn.focus({preventScroll:true}); });
    });
    this.bindDossier(root,main,host);
  }

  private bindDossier(root:HTMLElement,main:HTMLElement,host:Host) {
    const s = host.save, k=this.kind;
    // Short screens scroll the entire folio, taller ones only the text.
    const dossier=main.querySelector<HTMLElement>('.dossier')!;
    const folio=main.querySelector<HTMLElement>('.folio')!;
    const reading=main.querySelector<HTMLElement>('.reading')!;
    const more=main.querySelector<HTMLButtonElement>('.ledger-more')!;
    const reader=()=>folio.clientHeight ? folio : reading;
    const updateHint=()=>{
      const el=reader();
      const hide=!el.clientHeight || el.scrollTop+el.clientHeight>=el.scrollHeight-2;
      if (more.hidden !== hide) {
        more.hidden = hide;
        dossier.classList.toggle('has-more', !hide);
      }
    };
    folio.onscroll=reading.onscroll=updateHint;
    this.ledgerResize=new ResizeObserver(updateHint);
    this.ledgerResize.observe(folio);
    this.ledgerResize.observe(reading);
    const exhibit = main.querySelector<HTMLElement>('.exhibit');
    const silk = exhibit?.querySelector<HTMLElement>('.scroll-relic');
    if (exhibit && silk && !host.settings.reducedMotion && matchMedia('(prefers-reduced-motion:no-preference)').matches) {
      exhibit.onpointermove = event => {
        if (event.pointerType === 'touch') return;
        const box = exhibit.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - .5;
        const y = (event.clientY - box.top) / box.height - .5;
        silk.style.setProperty('--tilt-x', (-y * 13).toFixed(2) + 'deg');
        silk.style.setProperty('--tilt-y', (x * 24).toFixed(2) + 'deg');
      };
      exhibit.onpointerleave = () => {
        silk.style.removeProperty('--tilt-x');
        silk.style.removeProperty('--tilt-y');
      };
    }
    const growth=main.querySelector<HTMLInputElement>('.level-range');
    const choose=(level:number)=>{
      if(!growth || k==='scroll')return;
      this.targetLevel=adjustGrowth(main,s,k,this.id,level);
    };
    if(growth) {
      // A cost or reward row may wrap while the range is being scrubbed.
      // Measure the scroll hint after layout, not inside every pointer event.
      this.ledgerResize.observe(main.querySelector('.training')!);
      growth.oninput=()=>choose(growth.valueAsNumber);
    }
    main.onclick = e => {
      const button = (e.target as Element).closest('button');
      if (!button) return;
      const b=button.dataset, p=this.picker, list=slotsOf(s,k);
      if(b.book==='more'){
        const el=reader();
        // Leave a full line of overlap below the pinned portraits.
        const header=el.querySelector<HTMLElement>('.duet-header');
        const pinned=header && getComputedStyle(header).position==='sticky' ? header.offsetHeight : 0;
        const step=header ? Math.max(1,el.clientHeight-pinned-27) : Math.round(el.clientHeight*.74);
        el.scrollBy(0,step);
        return;
      }
      if(b.axis){
        const reset=button.getAttribute('aria-pressed')==='true';
        for(const command of main.querySelectorAll<HTMLButtonElement>('[data-axis]'))
          command.setAttribute('aria-pressed',String(!reset&&command===button));
        for(const note of main.querySelectorAll<HTMLElement>('[data-explain]'))
          note.hidden=note.dataset.explain!==(reset?'play':b.axis);
        updateHint();
        return;
      }
      if(b.destiny){host.showDestiny(b.destiny,'preview',button);return;}
      const candidate = b.candidate || b.scrollPair;
      if (candidate) {
        this.id=candidate;
        this.last[k]=this.id;
        this.flipped=false;
        this.compactDetail=true;
        this.targetLevel=0;
        if (p) this.restoreCandidate(p,false);
        const comparing = p?list[p.slot]:this.pin;
        if (comparing && comparing!==this.id && !b.scrollPair) this.page='compare';
        else if (this.page!=='grow'|| !entry(s,k,this.id).owned) this.page='detail';
        host.sound.playCardLift();
      } else if (b.bookTab) {
        if(this.page===b.bookTab) { host.sound.playCardHover(); return; }
        this.page=b.bookTab as Page;
      } else if ((b.step||b.stepTo) && growth) {
        choose(b.stepTo?Number(b.stepTo):growth.valueAsNumber+Number(b.step));
        host.sound.playCardHover();
        return;
      } else if (b.purchase) {
        const planned=forecastGrowth(s,k,this.id,Number(b.purchase));
        if(!planned || planned.level!==Number(b.from) || planned.cost!==Number(b.cost) || !purchaseGrowth(s,planned)) {
          host.showToast('修为或等级有变化，请重新确认。');
          host.renderUi();
          return;
        }
        protectCommit(e,'[data-purchase],[data-destiny],.invest');
        const saved=saveSlot(s);
        this.targetLevel=0;
        this.flipped=false;
        if(saved && host.refreshCourt()) {
          const items=allIds[k].map(id=>entry(s,k,id));
          this.shelf.reprice(items);
          this.refresh(root,main,host,items.find(o=>o.id===this.id)!);
        } else {
          host.renderUi();
          root.querySelector('.reading')?.scrollTo(0,0);
          root.querySelector('.folio')?.scrollTo(0,0);
        }
        const rank=k==='deity'?s.roster[this.id].stars:s.treasures[this.id].refine;
        host.sound.playGrowth(planned.major);
        const run=host.power.change(host,planned.party.before,planned.party.after,cardName(k,this.id)+' · '+planned.title,planned);
        if(run)this.growthEffect.play(run,rank,planned.major);
        return;
      } else if (b.slotTo && p) {
        this.restoreCandidate(p);
        p.slot=Number(b.slotTo);
        this.page=list[p.slot] && list[p.slot]!==this.id ? 'compare' : 'detail';
      } else switch(b.book) {
        case 'back':
          this.showShelf(main,host);
          host.sound.playCardHover();
          return;
        case 'campaign': host.navigate('campaign'); return;
        case 'cancel': protectCommit(e,'.campaign, .collection'); this.back(host); return;
        case 'flip': this.flipped=!this.flipped; host.sound.playCardLift(); return;
        case 'pixel':
          this.pixel=!this.pixel;
          button.setAttribute('aria-pressed',String(this.pixel));
          button.textContent=this.pixel?'开启光效':'原画';
          host.sound.playCardHover();
          return;
        case 'expand':
          this.room=new ArtRoom(this.shelf.sequence(k,this.id),this.id,this.flipped,this.pixel,main);
          break;
        case 'pin':
          this.pin=this.pin?'':this.id;
          this.page='detail';
          if (this.pin) {
            this.compactDetail=false;
            const unit=k==='deity'?'名神将':k==='treasure'?'件灵宝':'卷秘卷';
            host.showToast(`已固定「${cardName(k,this.id)}」，再选一${unit}即可对比`);
          }
          break;
        case 'seek':
          if(k==='scroll') host.seekScroll(this.id);
          else if(k==='deity' && companionStage(this.id))host.seekStage(companionStage(this.id)!);
          else host.seek(k);
          return;
        case 'equip': this.equip(list); break;
        case 'remove':
          if(p && list[p.slot]) {
            if(p.remove) {
              this.restoreCandidate(p);
              this.page=list[p.slot]!==this.id?'compare':'detail';
            } else {
              p.previous=this.id;
              p.remove=true;
              this.id=list[p.slot]!;
              this.page='detail';
            }
          }
          break;
        case 'commit': {
          if (!p) return;
          const result = propose(s,k,p.slot,p.remove?null:this.id);
          if (!result.ok) { host.showToast(result.reason); return; }
          const name = cardName(k,p.remove?list[p.slot]:this.id);
          const before=formationPower(s).total;
          protectCommit(e,'.campaign, .collection');
          applyLineup(s,result.draft);
          saveSlot(s);
          this.back(host,true);
          host.power.change(host,before,formationPower(s).total,`${name} · ${p.remove?`已${removal[k]}`:slotNames[k][result.destination]}`);
          return;
        }
        default: return;
      }
      host.sound.playCardHover();
      if(candidate || b.bookTab) {
        this.refresh(root,main,host);
        if(b.bookTab) {
          const btn = root.querySelector<HTMLButtonElement>('.book-tabs [aria-pressed=true]');
          if (btn) requestAnimationFrame(() => { if (btn.isConnected) btn.focus({preventScroll:true}); });
        }
      } else host.renderUi();
      if (b.scrollPair) {
        const updated = root.querySelector('.collection')!;
        const reader = updated.querySelector('.reading')!;
        const folio = updated.querySelector('.folio')!;
        reader.scrollTo(0,0);
        folio.scrollTo(0,0);
        if (p) {
          // In a picker, land on the partner, past the already visible swap forecast.
          const title = reader.querySelector('.entry-title');
          const parent = folio.clientHeight > 0 ? folio : reader;
          if (title) parent.scrollBy(0, title.getBoundingClientRect().top - parent.getBoundingClientRect().top - 4);
        }
        updated.querySelector<HTMLButtonElement>('.book-tabs [aria-pressed=true]')?.focus({ preventScroll:true });
      } else if(compact()) {
        const target=b.candidate ? '.book-tabs [aria-pressed=true]' :
          b.book==='pin' ? `[data-candidate="${this.id}"]` : '';
        if(target) {
          const btn = root.querySelector<HTMLButtonElement>(target);
          if (btn) requestAnimationFrame(() => { if (btn.isConnected) btn.focus({preventScroll:true}); });
        }
      }
    };
  }
}
