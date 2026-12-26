import type { ActionBrief } from '../render/choreographer';
import type { GlEngine } from '../render/glEngine';
import type { BattleUnit } from '../types';
import { DEITIES } from '../data/deities';
import { portrait } from './catalogue';
import { fmt } from './insignia';
import { escapeHtml as esc } from './ornament';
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

export class BattleScroll {
  private host?: HTMLElement;
  private current?: number;
  private accounted?: Receipts;
  private aim = '';
  private lastReach = '';
  private lastRise = '';
  private lastStrike = '';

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
      this.lastReach = this.lastRise = this.lastStrike = '';
    }
    if (fresh || this.accounted !== delivered || this.aim !== currentTargetUid) {
      this.aim = currentTargetUid;
      this.accounted = delivered;
      const stats = tally(delivered);
      // A strike may also shield the caster's friends. Keep the face and
      // headcount beside damage limited to actual victims of this strike.
      const victims=stats.impacts ? new Set(delivered.filter(e=>e.type==='damage').map(e=>e.targetUid)) : null;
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
      badge.textContent=stats.impacts>1?String(stats.impacts):'';
      badge.hidden=stats.impacts<2;
      mark.innerHTML = stats.word ?
        `<b>${esc(stats.word)}</b><strong>${esc(stats.figure)}</strong>${stats.extra ? `<small>${stats.broken?'破盾 · ':''}${esc(stats.extra)}</small>` : ''}` : '';
      el.querySelector('.action-victims')!.innerHTML =
        `<div>${targets.slice(-3).map(u=>cameo(gl,u)).join('')}</div><b>${esc(targetLabel)}</b>`;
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
