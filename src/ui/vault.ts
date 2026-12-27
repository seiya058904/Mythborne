import { cardPower } from '../engine/power';
import { powerMark } from './powerDisplay';
import { DEITIES, DEITY_PATH_INFO, RARITY_INFO } from '../data/deities';
import { HERO_PITY, PACK_TIERS, heroOdds } from '../data/packs';
import { TREASURES, TREASURE_PACK_TIERS, TREASURE_TIER_INFO, TREASURE_TIER_ORDER } from '../data/treasures';
import { sourceChance, openBoosterPack, openTreasureVault } from '../engine/saveManager';
import type { SaveSlotData } from '../types';
import type { MythborneApp } from './app';
import { alertDot, fmt, headline, pedestal, seal, token } from './insignia';
import './vault.css';

type GodPack = keyof typeof PACK_TIERS;
type RelicPack = keyof typeof TREASURE_PACK_TIERS;
type Draw = { kind:'treasure'|'deity'; id:string; name:string; subtitle:string; newCard:boolean;
  rank:number; color:string; growth:number; pityTarget?:boolean };
const gain = (item:Draw) => item.newCard ? '新收录' :
  `修为 +${fmt(item.growth)}`;
const seals = ['bronze','epic','primordial'] as const;
const boxSeals = ['postnatal','innate','chaos_vault'] as const;
export const vaultCover=(id:RelicPack)=>`vault_${seals[boxSeals.indexOf(id)]}` as const;
const shades = ['#c7e8cd','#dfb3ff','#ffd471'];

type HeroOdds = ReturnType<typeof heroOdds>;
const chanceDigits=new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:4});
const chanceText=(chance:number)=>chance>0&&chance<.000001?'&lt;0.0001%':chanceDigits.format(chance);

function heroRates({rates,targets}:HeroOdds) {
  const shares=targets.map(t=>`${DEITIES[t.id].name}占 ${chanceText(t.share)}`).join('，');
  const special=new Set<string>(targets.map(t=>t.id));
  return `<details class="hero-odds">
    <summary>各神将概率 <span>下一张</span></summary>
    <p>所选卷首张的实际概率，含当前保底。翻牌顺序与抽取顺序可能不同。</p>
    <p>自然抽到洪荒时，${shares}。普通保底和未收录优先均不提高这两位的概率。</p>
    <p>同品质的其他神将中，未收录者的抽取概率会略微提高。抽到重复神将会转为修为。</p>
    ${([4,3,2] as const).map(rank=>`<h4>${RARITY_INFO[rank].name}</h4>
      <dl>${rates.filter(r=>r.rarity===rank).sort((a,b)=>Number(special.has(b.id))-Number(special.has(a.id))).map(r=>
        `<div data-hero-odds="${r.id}"><dt>${DEITIES[r.id].name}</dt><dd>${chanceText(r.chance)}</dd></div>`
      ).join('')}</dl>`).join('')}
    <p>赠卷也计进度。两位都已达标且未收录时，先给罗睺，下一卷再给鸿钧。概率最多保留四位小数。</p>
  </details>`;
}

function targetProgress({progress,gain,targets,rates}:HeroOdds) {
  const step=Math.max(0,Math.min(gain,targets[targets.length-1].goal-progress));
  return `<section class="target-pity">
    <h4>定向保底 <span>进度 ${fmt(progress)} · ${step?`本卷 +${step}`:'已满'}</span></h4>
    ${targets.map(({id,goal,owned})=>{
      const due=rates.some(r=>r.id===id&&r.chance===1);
      const left=Math.max(2,Math.ceil((goal-progress)/gain));
      const note=owned?'已收录':due?'本卷必得':`至多 ${fmt(left)} 卷`;
      return `<p data-target="${id}"><span>${DEITIES[id].name} · ${fmt(goal)}</span><b class="${owned?'collected':''}">${note}</b></p>`;
    }).join('')}
    <small>赠卷同计，未收录时达标必得。</small>
  </section>`;
}

export class Vault {
  mode: 'deity'|'treasure'='deity';
  phase:'idle'|'ripping'|'revealing'|'summary'='idle';
  deityTierId:GodPack='primordial';
  treasureTierId:RelicPack='chaos_vault';
  ripProgress=0;
  dissolve=0;
  items: Draw[]=[];
  private source=0;
  revealIdx=0;
  flipped=false;
  cardFlip=Math.PI;
  private timer=0;
  private turnAt=0;
  private announced=false;
  private charge=0;
  private confirm=false;
  private rules=false;
  private releasing=false;
  displayTime=0;
  gallery?:{port:HTMLElement; places:HTMLElement[]; focus:number};
  get shown(){return this.announced;}
  get turnAge(){return this.flipped?Math.max(0,this.timer-this.turnAt):0;}

  reset() {
    this.phase='idle'; this.displayTime=0;
    this.ripProgress=this.dissolve=0;
    this.rules=this.confirm=this.releasing=false;
  }
  get tierNum() { return this.mode==='deity'?seals.indexOf(this.deityTierId):boxSeals.indexOf(this.treasureTierId); }
  cover(i=this.tierNum) { return this.mode==='deity'?`pack_${seals[i]}` as const:vaultCover(boxSeals[i]); }
  private choice(s: SaveSlotData) {
    const hero=this.mode==='deity';
    const pack=hero?PACK_TIERS[this.deityTierId]:TREASURE_PACK_TIERS[this.treasureTierId];
    const free=hero?s.freePacks[this.deityTierId]:s.freeTreasurePacks[this.treasureTierId];
    const count='cardsPerPack' in pack?pack.cardsPerPack:pack.itemsPerPack;
    const currency='jade';
    const currencyName='灵玉';
    const cost=pack.costJade;
    const missing=Math.max(0,cost-s[currency]);
    return { hero,pack,free,count,currency,currencyName,cost,missing } as const;
  }

  private open(host: MythborneApp) {
    if (this.phase!=='idle') return;
    // Widening the phone's rules view restores the desktop controls in place.
    if (this.rules && !document.getElementById('btn-rip-pack')?.getClientRects().length) return;
    this.rules=false;
    const { free, missing, currencyName }=this.choice(host.save);
    if (!free && missing) { host.showToast(`还差 ${fmt(missing)} ${currencyName}，通关战役或无尽试炼即可获得。`); this.ripProgress=0; return; }
    if (!free && !this.confirm) {
      this.confirm=true; this.ripProgress=0; host.renderUi(); return;
    }
    const items: Draw[]=[];
    this.source=0;
    const cancel=(message:string)=>{
      this.reset();
      host.renderUi();
      host.showToast(message);
    };
    if (this.mode==='deity') {
      const r=openBoosterPack(host.save,this.deityTierId);
      if (!r.ok || !r.pulls) return cancel(r.msg||'无法启封');
      if (r.msg) host.showToast(r.msg);
      this.source=r.source??0;
      for (const p of r.pulls) {
        const d=DEITIES[p.deityId], tier=RARITY_INFO[d.rarity];
        items.push({ kind:'deity',id:d.id,name:d.name,rank:d.rarity,color:tier.color,newCard:p.isNew,growth:p.growthGained,
          pityTarget:p.pityTarget,subtitle:`${tier.name} · ${DEITY_PATH_INFO[d.path].name} · ${d.title}` });
      }
    } else {
      const r=openTreasureVault(host.save,this.treasureTierId);
      if (!r.ok || !r.pulls) return cancel(r.msg||'无法启匣');
      if (r.msg) host.showToast(r.msg);
      for (const p of r.pulls) {
        const t=TREASURES[p.treasureId], tier=TREASURE_TIER_INFO[t.tier];
        items.push({ kind:'treasure',id:t.id,name:t.name,rank:tier.rank+1,color:tier.accentColor,newCard:p.isNew,
          growth:p.growthGained,subtitle:`${tier.name} · ${DEITY_PATH_INFO[t.path].name}${t.isMerit?' · 功德':''}` });
      }
    }
    this.items=items; this.phase='ripping'; this.confirm=false;
    this.dissolve=0;
    this.releasing=false;
    // Keep the same projected wrapper and its current seam position while
    // opening. Rebuilding the display here used to teleport it mid-gesture.
    const scene=document.querySelector<HTMLElement>('.vault');
    if(scene){
      scene.querySelector<HTMLDialogElement>('.payment')?.close();
      scene.inert=true;
      scene.classList.add('unsealing');
    }
  }

  private burst(host:MythborneApp, hex:string, rare:boolean) {
    if (host.settings.reducedMotion) return;
    const rect=document.getElementById('showpiece-slot')?.getBoundingClientRect();
    if (!rect) return;
    const x=rect.x+rect.width/2, y=rect.y+rect.height/2;
    const col=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    host.fx.addShockwave(x,y,rare ? .74 : .52);
    host.fx.spawnSparks(x,y,rare?42:24,[col[0],col[1],col[2],1],Math.min(320,rect.height*.84),8,rare ? .86 : .56,56,'star',true);
  }

  private reveal(host:MythborneApp, idx:number, turn=false) {
    this.displayTime=0;
    this.revealIdx=idx; this.timer=0; this.announced=false;
    this.turnAt=0; this.charge=0;
    this.phase=idx>=this.items.length?'summary':'revealing';
    this.flipped=turn && this.phase==='revealing';
    this.cardFlip=Math.PI;
    if(this.phase==='summary' && this.source)host.sound.playGrowth(true);
    host.renderUi();
  }
  advance(host: MythborneApp) {
    if (this.phase!=='revealing') return;
    if (!this.flipped) {
      this.flipped=true;
      this.turnAt=this.timer;
    } else if (this.announced && this.timer-this.turnAt>.32) {
      // One tap turns the next card. Its name and grade stay hidden until
      // the same edge-on moment as the first card.
      this.reveal(host,this.revealIdx+1,true);
    }
  }
  update(dt:number,host:MythborneApp) {
    this.displayTime+=dt;
    if (this.phase==='ripping') {
      if (this.ripProgress<1) {
        this.ripProgress=Math.min(1,this.ripProgress+dt*(host.settings.reducedMotion?12:2.29));
        host.sound.playRipScratch(this.ripProgress);
        return;
      }
      if(!this.dissolve) {
        host.sound.play('pack_explode',.66);
        this.burst(host,'#ffdb8b',false);
      }
      this.dissolve+=dt*(host.settings.reducedMotion?5:1.81);
      if (this.dissolve>=1) this.reveal(host,0);
    } else if (this.phase==='revealing') {
      this.timer+=dt;
      const item=this.items[this.revealIdx];
      if (!this.flipped) {
        if (host.settings.fastReveal && this.timer>.19) this.advance(host);
        if (this.charge<2 && this.timer>.084+this.charge*.19) host.sound.playRevealChargeStep(++this.charge,item.rank);
        return;
      }
      const elapsed=this.timer-this.turnAt;
      const t=Math.min(1,elapsed/(host.settings.reducedMotion ? .1 : item.rank>=4 ? .57 : .426));
      this.cardFlip=Math.PI*(.5+.5*Math.cos(Math.PI*t));
      if (!this.announced && t>=.5) {
        this.announced=true;
        if (item.kind==='deity') host.sound.play(`reveal_${item.rank}` as 'reveal_0',.78);
        else { const d=TREASURES[item.id]; host.sound.playTreasureReveal(d.tier,!!d.isMerit); }
        this.burst(host,item.color,item.rank>=3);
        host.renderUi();
      }
      if (host.settings.fastReveal && elapsed>(item.rank>=4?1.51:item.rank>=3?1.24:.96)) this.reveal(host,this.revealIdx+1);
    }
    if (this.releasing) {
      this.ripProgress*=Math.exp(-dt*18);
      if (this.ripProgress<.001) { this.ripProgress=0; this.releasing=false; }
    }
  }

  private choices(s:SaveSlotData) {
    const {hero,pack,currencyName}=this.choice(s);
    const levels=hero?Object.values(PACK_TIERS):Object.values(TREASURE_PACK_TIERS);
    return `<div class="offerings">
      <div class="book-tabs" role="group" aria-label="寻仙方式">${(['deity','treasure'] as const).map(k=>{
        const hasGift=Object.values(k==='deity'?s.freePacks:s.freeTreasurePacks).some(n=>n>0);
        return `<button data-pack-mode="${k}" aria-pressed="${k===this.mode}">${k==='deity'?'寻神将':'启灵宝'}${hasGift&&k!==this.mode?alertDot('可免费开启'):''}</button>`;
      }).join('')}</div>
      <div class="tiers" role="group" aria-label="${hero?'选择灵卷':'选择宝匣'}" data-scroll="packs-${this.mode}">${levels.map((v,i)=>{
        const free='cardsPerPack' in v?s.freePacks[v.id]:s.freeTreasurePacks[v.id];
        const amount='cardsPerPack' in v?`${v.cardsPerPack}张`:`${v.itemsPerPack}件`;
        return `<button data-select-${this.mode}-pack="${v.id}" style="--tone:${shades[i]}" aria-pressed="${v.id===pack.id}"
          aria-label="${v.name}，${v.subtitle}，${free?`可免费开启 ${free} 次`:`消耗 ${v.costJade} ${currencyName}`}">
          <i class="small-vessel ${hero?'compact-scroll':'compact-box'} item-${i}" aria-hidden="true"></i><div><b>${v.name}</b><p>${v.subtitle}</p>
            <span class="tier-price ${free?'gift':''}"><em>${amount}</em>${free?`免费 ×${free}`:token('jade')+v.costJade}</span></div>
          ${v.id===pack.id?seal('已选'):''}</button>`;
      }).join('')}</div>
    </div>`;
  }

  private odds(s:SaveSlotData) {
    const {hero,pack}=this.choice(s);
    const rates='cardsPerPack' in pack ? pack.weights.map((v,i)=>[Object.values(RARITY_INFO)[i].name,v,Object.values(RARITY_INFO)[i].color] as const):
      TREASURE_TIER_ORDER.map(t=>[TREASURE_TIER_INFO[t].name,pack.weights[t],TREASURE_TIER_INFO[t].accentColor] as const);
    const odds=hero?heroOdds(s,this.deityTierId):null;
    const pity=odds?[['神品及以上',s.pityEpic,HERO_PITY.gold],['洪荒',s.pityLegend,HERO_PITY.red]] as const:
      [['先天至宝及以上',s.treasurePitySupreme,6],['混沌至宝',s.treasurePityChaos,20]] as const;
    return `<aside class="vault-odds" aria-label="概率与保底">
      <h2>机缘</h2>
      <div data-scroll="rates-${this.mode}" tabindex="0">
        <p class="pack-summary"><strong>${pack.name}</strong> ${pack.subtitle}</p>
        <section class="rate-block">
        <h4>单${hero?'张':'件'}基础概率</h4>
        ${rates.filter(([,rate])=>rate>0).map(([name,rate,color])=>`<div class="odds-line" style="--tone:${color}"><span>${name}</span>
          <i style="--amount:${rate}%"><em></em></i><b>${rate}%</b></div>`).join('')}
        ${hero?`<p class="source-chance"><i class="dao-gem"></i><span>每卷另有 <b>${Math.round(sourceChance[this.deityTierId]*100)}%</b> 概率<span class="dao-reward">赠鸿蒙道源 ×1</span><span class="dao-reward">（持有 ${fmt(s.daoSource)}）</span></span></p>`:''}
        ${odds?heroRates(odds):''}
        </section>
        <section class="pity-block">
        <h4>${hero?'普通保底':'保底进度'}</h4>
        ${pity.map(([name,n,goal])=>{
          const left=Math.max(1,goal-n);
          return `<div class="pity"><p>${name}<strong>${n} / ${goal}</strong></p>
          <span>${hero?left===1?'下张必得':`至多 <b>${left}</b> 张`:
            left===1?'下 1 件必触发保底':`距保底至多还需 <b>${left}</b> 件`}</span>
          <i style="--filled:${100*n/goal}%;--steps:${goal}"></i></div>`;
        }).join('')}
        ${odds?`<small>三卷共享，抽到同品及以上重置。</small>
          ${targetProgress(odds)}`:''}
        </section>
        ${hero?'':`<small>三种宝匣共享保底。抽到该品阶或更高品阶后重置。</small>
        <p class="caption">定下品阶后，若还有未收录的灵宝，72% 的机会只从新品里抽，其余从该品阶全部灵宝里抽。重复灵宝转为修为。</p>`}
      </div>
      <button class="plain" data-rules>返回${hero?'启卷':'启匣'}</button>
    </aside>`;
  }

  render(host:MythborneApp) {
    const s=host.save;
    const {pack,hero,free,count,currency,cost,missing,currencyName}=this.choice(s);
    if (this.phase==='summary') {
      const total=this.items.filter(o=>o.newCard).length;
      const growth=this.items.reduce((sum,o)=>sum+o.growth,0);
      return `<main class="workbench harvest interactive" data-count="${this.items.length}">
        <div class="sum-heading">
          ${this.source?`<div class="source-drop"><i class="dao-gem"></i>
            <div><b>鸿蒙道源 <em>+1</em></b><small>证道珍宝 · 持有 ${fmt(s.daoSource)}</small></div></div>`:headline(hero?'群英入卷':'宝光归藏')}
          <p>新收录 ${total} ${hero?'名':'件'}${growth?` · 重复转化修为 +${fmt(growth)}`:' · 已收入图鉴'}</p>
        </div>
        <div class="prizes" data-scroll="prizes" tabindex="0">${this.items.map((item,i)=>`<button data-reward="${item.id}"
          style="--tone:${item.color};--delay:${i*.09}s" class="prize-card ${item.rank===4?'keystone':''}">
          ${item.newCard?seal(item.pityTarget?'定向':'新获'):''}
          <i aria-hidden="true" class="prize-slot ${item.kind}"></i>
          <div class="prize-note"><strong>${item.name}</strong>${powerMark(cardPower(s,item.kind,item.id).total)}<small>${item.subtitle}</small></div>
          ${item.newCard?'':`<span class="duplicate">${gain(item)}</span>`}</button>`).join('')}</div>
        <div class="pair"><button class="plain" id="btn-pack-again">${hero?'返回启卷':'返回启匣'}</button>
          <button class="imperial" data-nav="${hero?'roster':'treasures'}">前往${hero?'神将':'灵宝'}图鉴</button></div>
      </main>`;
    }
    const idle=this.phase==='idle';
    const it=this.phase==='revealing' && this.items[this.revealIdx];
    const current=it && this.announced;
    const next=this.revealIdx===this.items.length-1;
    const turnLabel=current?(next?'查看总览':hero?'下一张':'下一件'):'翻牌';
    const contents=`可得 ${count} ${hero?'张神将':'件灵宝'}`;
    const blocked=!free && missing>0;
    const gesture=blocked?`持有 ${fmt(s[currency])} ${currencyName}`:'点击或右滑启封';
    const costText=free?`免费 × ${free}`:`${token(currency)} ${fmt(cost)}`;
    const idleCaption=blocked
      ? `还差 ${fmt(missing)} ${currencyName}（出征与无尽可得）`
      : free
        ? `<span class="pack-count">${contents}</span>`
        : `持有 ${token(currency)} ${fmt(s[currency])}<span class="pack-count"> · 可得 ${count} ${hero?'张':'件'}</span>`;
    return `<main data-box="${hero?'scroll':'vault'}" class="workbench vault interactive ${idle?'sealed-vault':'revealing'} ${this.rules?'view-odds':''}"
        style="--tone:${it&&current?it.color:shades[this.tierNum]}">
      ${current&&it.rank===4?`<aside class="reveal-proclamation" aria-hidden="true">
        <div><i>${it.kind==='deity'?'洪荒':'混沌'}</i><b>${it.name}</b></div><strong>${it.kind==='deity'?'天命昭昭':'鸿蒙初开'}</strong>
      </aside>`:''}
      ${idle?this.choices(s):''}
      <section class="vessel" data-revealed="${current?it.rank:-1}">
        <div class="exhibit">
          <button id="showpiece-slot" class="${idle&&!blocked?'rip-target':''}" aria-label="${idle?gesture:turnLabel}"
            ${this.phase==='ripping'||this.confirm||(idle&&blocked)?'disabled':''}></button>
          ${pedestal}
        </div>
        <div class="vessel-caption${it&&current?' face-name':''}">
          ${it ? `<div class="reveal-title ${current?'spirit-born':''}">
            <h2>${current?it.name:'静候显形'}${current&&it.newCard?seal('新获'):''}</h2>
            <p>${current?it.subtitle+(hero?'':' · '+TREASURES[it.id].activeName):'翻开卡牌'}</p>
            <div class="reveal-gain">${current?powerMark(cardPower(s,it.kind,it.id).total)+(it.pityTarget?'<b>定向保底</b>':it.newCard?'':`<b>${gain(it)}</b>`):''}</div></div>` :
            `<h2>${pack.name}</h2><span class="seal-gesture">${idle?gesture:'封印已开'}</span>`}
        </div>
      </section>
      ${idle?this.odds(s):''}
      <footer class="open-controls">
        ${idle? `<div class="price-caption">
          <b><span class="pack-summary">${pack.subtitle}</span>${idleCaption}</b>
          <button class="quiet" data-rules>概率与保底</button></div>
          <div class="open-pair">
          <button class="summon" ${this.confirm?'':'id="btn-rip-pack"'} ${blocked?'disabled':''}>
            <b>${hero?'召神启卷':'开匣寻宝'}</b> <span>${costText}</span></button></div>` :
          it ? `<div class="progress-beads" aria-label="第 ${this.revealIdx+1} ${hero?'张':'件'}，共 ${this.items.length} ${hero?'张':'件'}">
             <b aria-hidden="true">${this.revealIdx+1} / ${this.items.length}</b>
             ${this.items.map((o,i)=>`<i style="--hue:${i<this.revealIdx||i===this.revealIdx&&current?o.color:'#66736b'}" class="${i===this.revealIdx?'now':''}"></i>`).join('')}</div>
            <div class="open-pair"><button class="plain" id="btn-reveal-skip">全部翻开</button>
            <button class="imperial" id="btn-reveal-next">${turnLabel}</button></div>`:''}
      </footer>
      ${idle&&this.confirm?`<dialog class="payment" aria-labelledby="payment-heading" aria-describedby="payment-terms">
        <h2 id="payment-heading">${hero?'启卷':'启匣'}</h2>
        <div id="payment-terms">
          <h3>${pack.name}</h3><p>${pack.subtitle}</p>
          <p class="price-due">消耗${token(currency)}<strong>${fmt(cost)}</strong>${currencyName}</p>
          <p class="price-held">持有 ${fmt(s[currency])} <span aria-hidden="true">→</span> 启后余 ${fmt(s[currency]-cost)}</p>
        </div>
        <div class="open-pair"><button data-vault-cancel autofocus>取消</button>
          <button id="btn-rip-pack">确认消耗</button></div>
      </dialog>`:''}
    </main>`;
  }

  bind(host: MythborneApp) {
    const root=document.querySelector<HTMLElement>('.vault, .harvest');
    if (!root) return;
    this.gallery=undefined;
    const odds=root.querySelector<HTMLDetailsElement>('.hero-odds');
    if(odds) odds.ontoggle=()=>{
      if(odds.open) odds.scrollIntoView({block:'start'});
      else odds.closest<HTMLElement>('[data-scroll]')!.scrollTop=0;
    };
    const payment=root.querySelector<HTMLDialogElement>('.payment');
    if(payment){
      payment.oncancel=e=>{
        e.preventDefault();
        payment.querySelector<HTMLButtonElement>('[data-vault-cancel]')?.click();
      };
      payment.showModal();
    }
    const port=root.querySelector<HTMLElement>('.prizes');
    if(port){
      const gallery=this.gallery={port,places:[...port.querySelectorAll<HTMLElement>('.prize-slot')],focus:-1};
      port.querySelectorAll<HTMLButtonElement>('.prize-card').forEach((b,i)=>{
        b.onpointerenter=b.onfocus=()=>{gallery.focus=i;};
        b.onpointerleave=b.onblur=()=>{if(gallery.focus===i)gallery.focus=-1;};
      });
    }
    root.onclick=e=>{
      const btn=(e.target as Element).closest('button');
      if (!btn || btn.disabled) return;
      const b=btn.dataset;
      if (b.nav) return;
      if (b.reward) {
        host.navigate(this.mode==='deity'?'roster':'treasures',{focus:b.reward});
        return;
      }
      if (b.packMode || b.selectDeityPack || b.selectTreasurePack) {
        if (b.packMode) this.mode=b.packMode as Vault['mode'];
        if (b.selectDeityPack) this.deityTierId=b.selectDeityPack as GodPack;
        if (b.selectTreasurePack) this.treasureTierId=b.selectTreasurePack as RelicPack;
        host.sound.play('ui_tab',.55);
        this.reset();
      } else if (b.rules!=null) this.rules=!this.rules;
      else if (b.vaultCancel!=null) this.confirm=false;
      else switch(btn.id) {
        case 'btn-rip-pack': this.open(host); return;
        case 'btn-reveal-next': this.advance(host); return;
        case 'showpiece-slot':
          if (this.phase==='revealing') this.advance(host);
          else if (e.detail===0 && !this.confirm) this.open(host);
          return;
        case 'btn-reveal-skip': this.reveal(host,this.items.length); return;
        case 'btn-pack-again': this.reset(); break;
        default:return;
      }
      host.renderUi();
      // The two rules buttons share a data attribute; only one is visible at a time.
      if(e.detail===0 && b.rules!=null) {
        const panel=this.rules?'.vault-odds':'.price-caption';
        document.querySelector<HTMLButtonElement>(`.vault ${panel} [data-rules]`)?.focus({preventScroll:true});
      } else if(e.detail===0 && b.vaultCancel!=null) {
        document.getElementById('btn-rip-pack')?.focus({preventScroll:true});
      }
    };
    const hit=root.querySelector<HTMLButtonElement>('.rip-target');
    if (!hit || this.confirm) return;
    const cue=root.querySelector<HTMLElement>('.seal-gesture')!;
    // Keep a fast unsealing swipe from suppressing the next tap as a fling stop.
    hit.addEventListener('touchmove',e=>{
      if(e.cancelable && e.touches.length===1)e.preventDefault();
    },{passive:false});
    hit.onpointerdown=e=>{
      if (this.phase!=='idle' || !e.isPrimary || e.button!==0) return;
      hit.setPointerCapture(e.pointerId);
      this.releasing=false;
      const distance=Math.max(82,Math.min(235,hit.clientWidth*.82));
      const threshold=distance*.6;
      let dragged=false;
      const hint=cue.textContent;
      const stop=()=>{
        hit.onpointermove=hit.onpointerup=hit.onpointercancel=hit.onlostpointercapture=null;
        cue.textContent=hint;
        cue.style.removeProperty('--opened');
        this.releasing=true;
      };
      hit.onpointermove=v=>{
        if(v.pointerId!==e.pointerId) return;
        const dx=v.clientX-e.clientX;
        dragged ||= Math.hypot(dx,v.clientY-e.clientY)>=6;
        const progress=Math.min(1,Math.max(0,dx)/distance);
        const opened=Math.min(1,Math.max(0,dx)/threshold);
        cue.style.setProperty('--opened',String(opened));
        const label=opened===1?'松手启封':hint;
        if(cue.textContent!==label)cue.textContent=label;
        if (progress>this.ripProgress) {
          host.sound.playRipScratch(progress);
          if (!host.settings.reducedMotion) host.fx.spawnPackTearSparks(v.clientX,v.clientY,[1,.75,.34]);
        }
        this.ripProgress=progress;
      };
      hit.onpointercancel=hit.onlostpointercapture=v=>{ if(v.pointerId===e.pointerId)stop(); };
      hit.onpointerup=v=>{
        if(v.pointerId!==e.pointerId) return;
        stop();
        // Returning a drag to its origin is a cancellation, never a new tap.
        if (v.clientX-e.clientX>=threshold || (!dragged && Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)<6)) {
          this.releasing=false;
          this.open(host);
        }
      };
    };
  }
}
