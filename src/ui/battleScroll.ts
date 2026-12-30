import type { ActionBrief } from '../render/choreographer';
import type { GlEngine } from '../render/glEngine';
import type { BattleUnit } from '../types';
import { DEITIES } from '../data/deities';
import { portrait } from './catalogue';
import { fmt } from './insignia';
import { escapeHtml as esc } from './ornament';
import { changeText } from '../render/battleReadout';
import { impactGrade, impactReference, impactWeight } from '../render/impactScale';
import { drawArc } from './impactArc';
import './battleScroll.css';

type Identity = Pick<BattleUnit,'uid'|'deityId'|'team'|'awakened'|'atk'|'skillLv'|'def'|'level'>;
type Receipts = ActionBrief['delivered'];
type Hue = 'blood'|'gold'|'jade'|'ice'|'pearl';

const kindName = { basic:'普攻', exclusive:'专属', ultimate:'绝技' } as const;

/** Read only dispatched receipts. The engine has already played the entire
 * round, so even a glance at a unit's health here would reveal the future. */
export function tally(events: Receipts) {
  const recipients = new Set<string>();
  let blood = 0, guard = 0, absorb = 0, heal = 0, crits = 0, impacts = 0;
  let revival = false, status = '', rage = 0, broken = 0;
  for (const e of events) {
    switch (e.type) {
      case 'damage':
        if(e.dodged)continue;
        if(!e.isDot && !e.isReaction)impacts++;
        blood += e.amount;
        absorb += e.shieldAbsorbed;
        if(e.shieldAbsorbed && e.shieldAfter===0)broken++;
        if (e.crit) crits++;
        break;
      case 'heal':
        heal += e.amount;
        revival ||= !!e.revive;
        break;
      case 'shield': guard += e.amount; break;
      case 'rage': rage += e.delta; continue;
      case 'status':
        if (!status && e.applied) status = e.label;
        continue;
    }
    recipients.add(e.targetUid);
  }
  let figure = '', word = '', extra = '', hue: Hue = 'pearl';
  if (blood > 0) {
    figure = fmt(blood);
    word = impacts > 1 ? `${impacts}击${crits ? ' · 暴击' : ''}` : crits ? '暴击' : '伤害';
    extra = absorb ? '抵御 ' + fmt(absorb) : heal ? '回复 ' + fmt(heal) : '';
    hue = crits ? 'gold' : 'blood';
  } else if (absorb > 0) {
    figure = fmt(absorb);
    word = '护盾抵御';
    hue = 'ice';
  } else if (heal > 0) {
    figure = '+' + fmt(heal);
    word = revival ? '复苏' : '治疗';
    extra = guard ? '护盾 +' + fmt(guard) : '';
    hue = 'jade';
  } else if (guard > 0) {
    figure = '+' + fmt(guard);
    word = '护盾';
    hue = 'ice';
  } else if (status) {
    word = status;
  } else if (rage) {
    figure = (rage > 0 ? '+' : '−') + Math.abs(rage);
    word = '怒气';
  }
  return { hue, word, figure, extra, impacts, broken, recipients: [...recipients] };
}

function cameo(gl:GlEngine, unit:Identity) {
  return `<i class="action-face">${portrait(gl,'deity',unit.deityId,'card',!!unit.awakened)}</i>`;
}

/** This is a breakdown, not another damage source. Never add absorbed HP
 * to direct damage, or count a passive rider as a second swing. */
export function closeOfCast(events:Receipts, caster:string) {
  const contacts=new Set<string>(), aided=new Set<string>();
  const traits=new Map<string,Set<string>>(), riders=new Map<string,number>();
  let hits=0, critical=0, revived=0, shield=0, absorbed=0, healed=0, damage=0;
  let broken=0, rageGain=0, rageLoss=0;
  const own=(uid:string)=>uid.slice(0,2)===caster.slice(0,2);
  for (const e of events) {
    switch(e.type){
      case 'damage':
        if(e.dodged || e.sourceUid!==caster || e.isDot && !e.bonusLabel || e.isCounter)break;
        contacts.add(e.targetUid);
        if(e.isReaction || e.isDot){
          const label=e.bonusLabel||'连携';
          if(e.amount) riders.set(label,(riders.get(label)||0)+e.amount);
        } else hits++;
        damage+=e.amount;
        absorbed+=e.shieldAbsorbed;
        critical+=Number(e.crit);
        if(e.shieldAbsorbed && e.shieldAfter===0)broken++;
        break;
      case 'heal':
      case 'shield':
        if(e.sourceUid!==caster)break;
        aided.add(e.targetUid);
        if(e.type==='heal'){ healed+=e.amount; revived+=Number(!!e.revive); }
        else shield+=e.amount;
        break;
      case 'status': {
        if(!e.label || !(e.applied || e.label.startsWith('造化·')))break;
        // Avoid credit for an enemy's counter or a separately triggered relic.
        const active=e.statusesAfter?.find(s=>s.kind===e.kind);
        if(e.applied && active && active.sourceId!==caster)break;
        const label=e.label.startsWith('造化·')?'造化':changeText(e);
        if(!traits.has(label))traits.set(label,new Set());
        traits.get(label)!.add(e.targetUid);
        break;
      }
      case 'rage':
        // A victim's ordinary on-hit rage and the next cast's cost are
        // bookkeeping, not bonuses awarded by the current skill.
        if (e.delta>0 && own(e.targetUid))rageGain+=e.delta;
        if (e.delta<0 && !own(e.targetUid) && e.delta>-100)rageLoss-=e.delta;
        break;
    }
  }
  const notes:{name:string,hue:Hue}[]=[];
  const push=(name:string,hue:Hue='pearl')=>notes.push({name,hue});
  if(revived)push('复活 '+revived+'人','jade');
  if(broken)push('破盾 ×'+broken,'gold');
  if(critical)push('暴击 ×'+critical,'gold');
  if(absorbed && damage)push('抵御 '+fmt(absorbed),'ice');
  if(healed && (damage||absorbed))push('治疗 +'+fmt(healed),'jade');
  if(shield && (damage||absorbed||healed))push('护盾 +'+fmt(shield),'ice');
  for(const [name,amount] of riders)push(name+' '+fmt(amount),'gold');
  if(rageLoss)push('削怒 '+rageLoss,'blood');
  if(rageGain)push('回怒 +'+rageGain,'jade');
  for(const [name,set] of traits)push(name+(set.size>1?' ×'+set.size:''),own(set.values().next().value!)?'jade':'blood');
  const value=damage||absorbed||healed||shield;
  const label=damage?'总伤害':absorbed?'总抵御':healed?'总治疗':shield?'总护盾':'';
  const hue:Hue=damage?'gold':absorbed?'ice':healed?'jade':'ice';
  const people=contacts.size||aided.size;
  const focus=(contacts.size?'命中':'守护')+people+'人'+(hits>contacts.size?' · '+hits+'击':'');
  return {value,label,hue,focus,notes,people,hits};
}

type Total = ReturnType<typeof closeOfCast>;

// A new receipt can arrive while the preceding increment is still moving.
// Pick up the displayed value, never the preceding destination or a future hit.
export class CastCounter {
  private from=0;
  private target=0;
  private start=0;
  private label='';

  sample(time:number, finish=false) {
    const t=finish ? 1 : Math.max(0,Math.min(1,(time-this.start)/.156));
    return Math.round(this.target-(this.target-this.from)*(1-t)**3);
  }

  receive(label:string,value:number,time:number) {
    if(this.label===label && value===this.target)return;
    // The first hit lands at its true value. Never roll from protection to HP.
    this.from=this.label===label ? Math.min(value,this.sample(time)) : value;
    this.target=value;
    this.label=label;
    this.start=time;
  }

  impulse(time:number) {
    const t=Math.min(1,Math.max(0,(time-this.start)/.209));
    return 6.75*t*(1-t)**2;
  }
}

/** Plan complete lines in the same order as the receipts. 320px cannot hold
 * three long notes, even if all three are individually short enough. */
export function notePages(notes:Total['notes'],width:number,height:number) {
  const row=width<680 && height>=440;
  const capacity=row ? 3 : height<530 || width<960 ? 2 : 3;
  const budget=row ? width*.78/Math.max(12,Math.min(16,width*.031)) : Infinity;
  const starts:number[]=[];
  let used=0;
  for(const [i,{name}] of notes.entries()){
    const em=Array.from(name).reduce((n,c)=>n+(/[\x00-\x7f]/.test(c)?.66:1),0);
    if(!i || i-starts[starts.length-1]===capacity || used+em>budget){
      starts.push(i);
      used=0;
    }
    used+=em+1;
  }
  return starts;
}

class CastInscription {
  private readonly amount:HTMLElement;
  private readonly caption:HTMLElement;
  private readonly reach:HTMLElement;
  private readonly notes:HTMLElement;
  private readonly counter=new CastCounter();
  private readonly root=document.createElement('div');
  private settled=false;
  private pages:number[]=[];
  private page=-1;
  private layout='';
  private amountShown=-1;
  private lastCount=-1;
  private notesKey='';
  private total?:Total;
  private lastPulse='';
  private lastSeal='';

  constructor(host:HTMLElement,name:string,skill:string) {
    const title=skill.replace(/[【】]/g,'').split('·').at(-1)!.trim();
    const signature=title.length<=8 ? name+' · '+title : name;
    this.root.className='cast-total';
    this.root.innerHTML=`<div class="sum-name"><b>${esc(signature)}</b><span></span></div>
      <div class="sum-value"><b></b><strong></strong></div>
      <div class="sum-notes"></div>`;
    this.amount=this.root.querySelector('strong')!;
    this.caption=this.root.querySelector('.sum-value b')!;
    this.reach=this.root.querySelector('.sum-name span')!;
    this.notes=this.root.querySelector('.sum-notes')!;
    host.classList.add('has-total');
    host.querySelector('.action-spool')!.append(this.root);
  }

  receive(total:Total,time:number,ratio:number) {
    this.counter.receive(total.label,total.value,time);
    this.total=total;
    if(this.root.dataset.hue!==total.hue)this.root.dataset.hue=total.hue;
    const grade=total.label==='总伤害' ? impactGrade(ratio,0) : 'gold';
    if(this.root.dataset.grade!==grade)this.root.dataset.grade=grade;
    this.root.classList.toggle('resonant',grade!=='gold');
    if(total.label==='总伤害') {
      // Give above-par attacks a firmer landing. The type stays in
      // its measured column and the icon and receipts remain stationary.
      const weight=impactWeight(ratio,0);
      this.amount.style.setProperty('--impact',weight.toFixed(2));
    } else this.amount.style.removeProperty('--impact');
    const caption=this.settled ? total.label : total.label.slice(1);
    if(this.caption.textContent!==caption)this.caption.textContent=caption;
    if(this.reach.textContent!==total.focus)this.reach.textContent=total.focus;
    this.lastCount=-1;
    const key=total.notes.map(n=>n.hue+n.name).join('|');
    if(this.notesKey!==key) {
      this.notesKey=key;
      this.notes.innerHTML=total.notes.map(({name,hue})=>`<span data-hue="${hue}">${esc(name)}</span>`).join('');
      this.layout='';
    }
  }

  draw(gl:GlEngine,brief:ActionBrief,reduced:boolean) {
    if(!this.total)return;
    const {time,finalProgress}=brief;
    if(!this.settled && finalProgress!==undefined){
      this.settled=true;
      this.root.classList.add('action-sum');
      this.caption.textContent=this.total.label;
    }
    const amount=this.counter.sample(time,reduced||this.settled);
    // Reflow only the changing figure. Never delay a new receipt, the
    // terminal amount or a reduced-motion frame on a high-refresh display.
    if(amount!==this.amountShown && (amount===this.total.value || time-this.lastCount>=1/60)){
      this.lastCount=time;
      const figure=fmt(amount);
      if(figure.length!==this.amount.textContent?.length)
        this.amount.style.setProperty('--places',String(figure.length));
      // Preserve the arc canvas and its cached drawing state across sums.
      if(this.amount.firstChild?.nodeType===3)this.amount.firstChild.textContent=figure;
      else this.amount.prepend(figure);
      this.amount.dataset.amount=figure;
      this.amountShown=amount;
    }
    if(this.settled && this.root.classList.contains('resonant')){
      if(!this.amount.firstElementChild){
        const arc=document.createElement('i');
        arc.className='damage-arc';
        this.amount.append(arc);
      }
      drawArc(this.amount,(finalProgress??0)*2.36,reduced,gl.width);
    }
    const beat=this.settled && !reduced ? Math.max(0,Math.min(1,(finalProgress??0)/.28)) : 1;
    // Quantize non-composited background-position sheen (--seal) and --pulse to curb high-Hz repaints.
    const seal=(Math.round(beat*50)/50).toFixed(2);
    const pulse=(reduced ? 0 : this.settled ? Math.sin(Math.PI*beat)*(1-beat)*1.7 : this.counter.impulse(time)*.54).toFixed(2);
    if(this.lastPulse!==pulse){
      this.lastPulse=pulse;
      this.reach.parentElement!.style.setProperty('--pulse',pulse);
      this.amount.style.setProperty('--pulse',pulse);
    }
    if(this.lastSeal!==seal){ this.lastSeal=seal; this.amount.style.setProperty('--seal',seal); }
    const layout=gl.width+'x'+gl.height;
    if(this.layout!==layout){
      this.pages=notePages(this.total.notes,gl.width,gl.height);
      this.page=-1;
      this.layout=layout;
    }
    const pages=this.pages.length;
    if(!pages)return;
    const page=this.settled ? Math.min(pages-1,Math.max(0,Math.floor((finalProgress??0)*pages))) : 0;
    if(page===this.page)return;
    this.page=page;
    const children=this.notes.children;
    for(let i=0;i<children.length;i++){
      (children[i] as HTMLElement).hidden=i<this.pages[page] || i>=(this.pages[page+1]??children.length);
    }
  }
}

export class BattleScroll {
  private host?: HTMLElement;
  private skirmish?: HTMLElement | null;
  private parts?: { caster: HTMLElement; word: HTMLElement; path: HTMLElement; outcome: HTMLElement; badge: HTMLElement; victims: HTMLElement };
  private revealed = -1;
  private current?: number;
  private accounted?: Receipts;
  private aim = '';
  private lastReach = '';
  private lastRise = '';
  private lastStrike = '';
  private inscription?:CastInscription;
  private final=false;
  private scrollHasTotal = false;

  reset() {
    this.skirmish?.classList.remove('scroll-has-total');
    this.host = undefined;
    this.skirmish = undefined;
    this.parts = undefined;
    this.current = undefined;
    this.inscription = undefined;
    this.accounted = undefined;
    this.aim = this.lastReach = this.lastRise = this.lastStrike = '';
    this.revealed = -1;
    this.final = false;
    this.scrollHasTotal = false;
  }

  private setSkirmishTotal(on: boolean) {
    if (this.scrollHasTotal !== on) {
      this.scrollHasTotal = on;
      this.skirmish?.classList.toggle('scroll-has-total', on);
    }
  }

  // Let the notes finish on the battle clock. A two-page buff summary needs
  // more room than one strike, especially after a late party-wide transfer.
  readingTime(events:Receipts,caster:string,gl:Pick<GlEngine,'width'|'height'>) {
    const {notes,value}=closeOfCast(events,caster);
    return value ? Math.min(4.2,Math.max(1.32,notePages(notes,gl.width,gl.height).length*.98)) : 0;
  }

  sync(gl: GlEngine, units: readonly Identity[], brief: ActionBrief | null, visible: boolean, reduced: boolean) {
    if (!this.host?.isConnected) {
      this.reset();
      this.host = document.getElementById('action-scroll') ?? undefined;
      this.skirmish = this.host?.closest<HTMLElement>('.skirmish') ?? null;
    }
    const el = this.host;
    if (!el) return;
    // Lay out the next ribbon once under the middle of the opaque cut-in.
    // Keep it hidden until windup. A skipped intro takes the normal path.
    const preparing=brief?.phase==='cut' && brief.progress>=.32 && brief.strong;
    if (!preparing && (!visible || brief?.phase === 'cut')) {
      if (!el.hidden) el.hidden = true;
      if(this.current!==undefined)el.classList.remove('preparing');
      this.current = undefined;
      this.setSkirmishTotal(false);
      return;
    }
    // Keep the last words through recoil and the short tail of a final strike.
    if (!preparing && el.classList.contains('preparing')) {
      el.classList.remove('preparing');
      el.hidden=false;
    }
    if (!brief) return;
    if (preparing && this.current===brief.id) return;
    const { cast, currentTargetUid, phase, progress } = brief;
    const read=brief.landed ?? brief.delivered;
    const fresh = brief.id !== this.current;
    if (fresh) {
      const unit = units.find(u => u.uid === cast.casterUid);
      if (!unit) return;
      const label = cast.skillName.replace(/[【】]/g, '').trim();
      const own = unit.team === 'player';
      el.className = `action-scroll ${cast.skillKind} ${own?'own':'rival'}${brief.strong?' major':''}`;
      el.innerHTML = `<div class="action-spool">
        <div class="action-caster">${cameo(gl,unit)}</div>
        <div class="action-word" style="--length:${Math.max(4,[...label].length)}">
          <div><em>${own?'我':'敌'}</em><b>${esc(DEITIES[cast.deityId].name)}</b><span>${kindName[cast.skillKind]}</span></div>
          <strong>${esc(label)}</strong>
        </div>
        <i class="action-path"><i></i><u></u></i>
        <div class="action-outcome"></div>
        <div class="action-victims"></div>
      </div>`;
      this.parts = {
        caster: el.querySelector<HTMLElement>('.action-caster')!,
        word: el.querySelector<HTMLElement>('.action-word strong')!,
        path: el.querySelector<HTMLElement>('.action-path')!,
        outcome: el.querySelector<HTMLElement>('.action-outcome')!,
        badge: el.querySelector<HTMLElement>('.action-path u')!,
        victims: el.querySelector<HTMLElement>('.action-victims')!,
      };
      el.hidden = preparing;
      if(preparing)el.classList.add('preparing');
      this.current = brief.id;
      this.inscription=undefined;
      this.final=false;
      this.lastReach = this.lastRise = this.lastStrike = '';
      this.setSkirmishTotal(false);
    }
    const visibleCount=brief.revealed?.length??-1;
    const final=brief.finalProgress!==undefined;
    if (fresh || this.accounted !== read || this.aim !== currentTargetUid || this.revealed!==visibleCount || this.final!==final) {
      this.final=final;
      this.revealed=visibleCount;
      this.aim = currentTargetUid;
      this.accounted = read;
      if(brief.strong && read.length) {
        const total=closeOfCast(read,cast.casterUid);
        if(total.value){
          this.inscription??=new CastInscription(el,DEITIES[cast.deityId].name,cast.skillName);
          // Compare with the same number of delivered contacts, never a
          // fixed total. A six-target wave must not win by head count alone.
          const actor=units.find(u=>u.uid===cast.casterUid);
          let actual=0,usual=0;
          for(const e of read)if(e.type==='damage' && !e.dodged && !e.isCounter && (!e.isDot || e.bonusLabel)){
            actual+=e.effective??e.amount;
            if(!e.isDot && !e.isReaction)usual+=impactReference(actor,cast.skillKind,
              units.find(u=>u.uid===e.targetUid)?.def??0);
          }
          this.inscription.receive(total,brief.time,usual ? actual/usual : 0);
        }
      }
      const stats = tally(read);
      // A strike may also shield the caster's friends. Keep the face and
      // headcount beside damage limited to actual victims of this strike.
      const victims=stats.impacts ? new Set(read.filter(e=>e.type==='damage'&&!e.dodged).map(e=>e.targetUid)) : null;
      const targets = stats.recipients.filter(id=>!victims||victims.has(id))
        .map(id => units.find(u => u.uid === id)).filter((u):u is Identity => !!u);
      const focus = units.find(u => u.uid === currentTargetUid);
      if (!targets.length && focus) targets.push(focus);
      const first = targets[0];
      const targetLabel = !first ? '' : targets.length > 1 ? `${targets.length}人` :
        first.uid === cast.casterUid ? '自身' : DEITIES[first.deityId].name;
      const mark = this.parts!.outcome;
      const medal=stats.broken?'break':stats.hue==='jade'?'heal':stats.hue==='gold'?'critical':
        stats.impacts>=2?'chain':cast.skillKind==='ultimate'?'dragon':'crane';
      if(el.dataset.medal!==medal)el.dataset.medal=medal;
      if(!this.inscription){
        mark.dataset.hue = stats.hue;
        const chainScale=String(Math.min(1,Math.max(0,stats.impacts-1)*.18));
        mark.style.setProperty('--chain',chainScale);
        this.parts!.path.style.setProperty('--chain',chainScale);
        const badge=this.parts!.badge;
        const blows=stats.impacts;
        const chain=!!victims && blows>victims.size;
        badge.textContent=chain?String(blows):'';
        badge.hidden=!chain;
        this.parts!.path.classList.toggle('has-chain',chain);
        const latest = brief.revealed?.length && focus ? focus : undefined;
        const word=victims && victims.size>1 ? '命中 '+victims.size+'人' : stats.word;
        mark.innerHTML = stats.word ?
          `<b>${esc(word)}</b><strong>${esc(stats.figure)}</strong>${stats.extra ? `<small>${stats.broken?'破盾 · ':''}${esc(stats.extra)}</small>` : ''}` : '';
        const receivers = this.parts!.victims;
        receivers.classList.toggle('wave-contact',!!latest);
        el.classList.toggle('has-wave-contact',!!latest);
        receivers.innerHTML = latest ?
          `<div>${cameo(gl,latest)}</div><b>${esc(DEITIES[latest.deityId].name)}</b>` :
          `<div>${targets.slice(-3).map(u=>cameo(gl,u)).join('')}</div><b>${esc(targetLabel)}</b>`;
      }
    }
    this.setSkirmishTotal(!!this.inscription && !el.hidden);
    this.inscription?.draw(gl,brief,reduced);
    // Windup will set the initial transform when the scroll is revealed.
    if(preparing)return;
    const travel = reduced ? 1 : phase === 'windup' ? progress * .27 :
      phase === 'swing' ? .27 + .73 * progress : 1;
    const rise = phase === 'windup' && !reduced ? Math.min(1, .32 + progress * 2) : 1;
    const hit = !reduced && (phase === 'recovery'||phase==='between') ? (1 - progress) ** 4 : 0;
    const reachStr = (Math.round(travel * 200) / 200).toFixed(3);
    const riseStr = (Math.round(rise * 200) / 200).toFixed(3);
    const strikeStr = (Math.round(hit * 200) / 200).toFixed(3);
    // Animate only the parts that still move. Once the total opens the
    // path and victim panel are hidden for the rest of this action.
    const {caster, word, path, outcome} = this.parts!;
    if (reachStr !== this.lastReach) {
      this.lastReach = reachStr;
      caster.style.setProperty('--reach', reachStr);
      if(!this.inscription) path.style.setProperty('--reach', reachStr);
    }
    if (riseStr !== this.lastRise) {
      this.lastRise = riseStr;
      el.style.opacity = rise >= 0.998 ? '1' : riseStr;
      el.style.transform = `translate(-50%,${((1-rise)*16).toFixed(2)}%)`;
      caster.style.transform = `rotate(${((1-rise)*-8).toFixed(2)}deg) scale(${(.88+.12*rise).toFixed(3)})`;
      word.style.transform = `translateX(${(-.32*(1-rise)).toFixed(3)}em)`;
    }
    if (strikeStr !== this.lastStrike) {
      this.lastStrike = strikeStr;
      if(brief.strong) caster.style.setProperty('--strike', strikeStr);
      if(!this.inscription) {
        path.style.setProperty('--strike', strikeStr);
        outcome.style.setProperty('--strike', strikeStr);
      }
    }
  }
}
