import type { ActionBrief } from '../render/choreographer';
import type { GlEngine } from '../render/glEngine';
import type { BattleUnit } from '../types';
import { DEITIES } from '../data/deities';
import { portrait } from './catalogue';
import { fmt } from './insignia';
import { escapeHtml as esc } from './ornament';
import { changeText } from '../render/battleReadout';
import './battleScroll.css';

type Identity = Pick<BattleUnit,'uid'|'deityId'|'team'|'awakened'>;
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
        impacts++;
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
        if(e.sourceUid!==caster || e.isDot || e.isCounter)break;
        contacts.add(e.targetUid);
        if(e.isReaction){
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

export class BattleScroll {
  private host?: HTMLElement;
  private revealed = -1;
  private current?: number;
  private accounted?: Receipts;
  private aim = '';
  private lastReach = '';
  private lastRise = '';
  private lastStrike = '';
  private shown?: Receipts;

  sync(gl: GlEngine, units: readonly Identity[], brief: ActionBrief | null, visible: boolean, reduced: boolean) {
    if (!this.host?.isConnected) {
      this.host = document.getElementById('action-scroll') ?? undefined;
      this.current = undefined;
      this.lastReach = this.lastRise = this.lastStrike = '';
    }
    const el = this.host;
    if (!el) return;
    if (!visible || brief?.phase === 'cut') {
      if (!el.hidden) el.hidden = true;
      this.current = undefined;
      return;
    }
    // Keep the last words through recoil and the short tail of a final strike.
    if (!brief) return;
    const { cast, delivered, currentTargetUid, phase, progress } = brief;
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
      el.hidden = false;
      this.current = brief.id;
      this.shown = undefined;
      this.lastReach = this.lastRise = this.lastStrike = '';
    }
    const visibleCount=brief.revealed?.length??-1;
    if (fresh || this.accounted !== delivered || this.aim !== currentTargetUid || this.revealed!==visibleCount) {
      this.revealed=visibleCount;
      this.aim = currentTargetUid;
      this.accounted = delivered;
      const read=brief.revealed && !el.classList.contains('has-total')
        ? delivered.filter(e=>e.type==='damage' && brief.revealed!.includes(e.targetUid)) : delivered;
      const stats = tally(read);
      // A strike may also shield the caster's friends. Keep the face and
      // headcount beside damage limited to actual victims of this strike.
      const victims=stats.impacts ? new Set(read.filter(e=>e.type==='damage').map(e=>e.targetUid)) : null;
      const targets = stats.recipients.filter(id=>!victims||victims.has(id))
        .map(id => units.find(u => u.uid === id)).filter((u):u is Identity => !!u);
      const focus = units.find(u => u.uid === currentTargetUid);
      if (!targets.length && focus) targets.push(focus);
      const first = targets[0];
      const targetLabel = !first ? '' : targets.length > 1 ? `${targets.length}人` :
        first.uid === cast.casterUid ? '自身' : DEITIES[first.deityId].name;
      const mark = el.querySelector<HTMLElement>('.action-outcome')!;
      mark.dataset.hue = stats.hue;
      el.dataset.medal=stats.broken?'break':stats.hue==='jade'?'heal':stats.hue==='gold'?'critical':
        stats.impacts>=2?'chain':cast.skillKind==='ultimate'?'dragon':'crane';
      el.style.setProperty('--chain',String(Math.min(1,Math.max(0,stats.impacts-1)*.18)));
      const badge=el.querySelector<HTMLElement>('.action-path u')!;
      const blows=read.filter(e=>e.type==='damage' && !e.isReaction).length;
      const chain=!!victims && blows>victims.size;
      badge.textContent=chain?String(blows):'';
      badge.hidden=!chain;
      const latest = brief.revealed?.length && focus ? focus : undefined;
      const word=victims && victims.size>1 ? '命中 '+victims.size+'人' : stats.word;
      mark.innerHTML = stats.word ?
        `<b>${esc(word)}</b><strong>${esc(stats.figure)}</strong>${stats.extra ? `<small>${stats.broken?'破盾 · ':''}${esc(stats.extra)}</small>` : ''}` : '';
      const receivers = el.querySelector<HTMLElement>('.action-victims')!;
      receivers.classList.toggle('wave-contact',!!latest);
      receivers.innerHTML = latest ?
        `<div>${cameo(gl,latest)}</div><b>${esc(DEITIES[latest.deityId].name)}</b>` :
        `<div>${targets.slice(-3).map(u=>cameo(gl,u)).join('')}</div><b>${esc(targetLabel)}</b>`;
    }
    if(brief.strong && phase==='recovery' && progress>=.18 && delivered.length){
      if(this.shown!==delivered){
        const total=closeOfCast(delivered,cast.casterUid);
        this.shown=delivered;
        if(total.value){
          el.classList.add('has-total');
          let summary=el.querySelector<HTMLElement>('.action-sum');
          if(!summary){
            summary=document.createElement('div');
            summary.className='action-sum';
            el.querySelector('.action-spool')!.append(summary);
          }
          summary.dataset.hue=total.hue;
          const signature=DEITIES[cast.deityId].name;
          summary.innerHTML=`<div class="sum-name"><b>${esc(signature)} ·</b> ${esc(total.focus)}</div>
            <div class="sum-value"><b>${total.label}</b><strong data-amount="${fmt(total.value)}">${fmt(total.value)}</strong></div>
            <div class="sum-notes">${total.notes.map(({name,hue})=>`<span data-hue="${hue}">${esc(name)}</span>`).join('')}</div>`;
          if(total.value>=40000)summary.classList.add('resonant');
        }
      }
      if(el.classList.contains('has-total')){
        const beat=reduced?1:Math.min(1,(progress-.18)*6);
        el.style.setProperty('--seal',beat.toFixed(3));
        // On a crowded phone rotate groups on the cast clock. Pausing or
        // changing speed freezes or accelerates all of the text together.
        const capacity=gl.width<560 ? 3 : gl.height<530 || gl.width<960 ? 2 : 4;
        const notes=el.querySelector('.sum-notes')!.children;
        const pages=Math.ceil(notes.length/capacity);
        const page=Math.min(pages-1,Math.floor((progress-.18)/.82*pages));
        for(let i=0;i<notes.length;i++){
          const n=notes[i] as HTMLElement;
          const hidden= Math.floor(i/capacity)!==page;
          if(hidden!==n.hidden)n.hidden=hidden;
        }
      }
    }
    const travel = reduced ? 1 : phase === 'windup' ? progress * .27 :
      phase === 'swing' ? .27 + .73 * progress : 1;
    const rise = phase === 'windup' && !reduced ? Math.min(1, .32 + progress * 2) : 1;
    const hit = !reduced && (phase === 'recovery'||phase==='between') ? (1 - progress) ** 4 : 0;
    const reachStr = travel.toFixed(3);
    const riseStr = rise.toFixed(3);
    const strikeStr = hit.toFixed(3);
    if (reachStr !== this.lastReach) { this.lastReach = reachStr; el.style.setProperty('--reach', reachStr); }
    if (riseStr !== this.lastRise) { this.lastRise = riseStr; el.style.setProperty('--rise', riseStr); }
    if (strikeStr !== this.lastStrike) { this.lastStrike = strikeStr; el.style.setProperty('--strike', strikeStr); }
  }
}
