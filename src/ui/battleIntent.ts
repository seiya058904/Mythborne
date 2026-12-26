import type { EnemyIntent } from '../types';
import type { BattleLayout } from './battleLayout';
import { escapeHtml } from './ornament';

/** A lock on a unit follows its public position. A lock on the ground stays
 * put. Do not run the damage resolver or consult an upcoming round here. */
export function displayedIntent(intent:EnemyIntent|null,slotOf:(uid:string)=>number|undefined) {
  if (!intent || intent.lockType!=='lock_unit' || !intent.targetUids.length) return intent;
  const slot=slotOf(intent.targetUids[0]);
  return slot===undefined||slot===intent.targetSlots[0]?intent:{...intent,targetSlots:[slot]};
}
export const lockLabels = {lock_unit:'锁定神将',lock_slot:'锁定位置',lock_col:'锁定整列',lock_row:'锁定整排',all_allies:'全体',scatter:'随机连击'};
const SLOT_NAMES = ['前左','前中','前右','后左','后中','后右'] as const;
const LANE_NAMES = ['左列','中列','右列'] as const;

export function intentTargetLabel(intent:EnemyIntent): string {
  if (!intent.targetSlots.length) return '己方辅助';
  if (intent.lockType==='all_allies') return '全体';
  if (intent.lockType==='scatter') return '随机连击';
  const lead = intent.targetSlots[0];
  if (intent.lockType==='lock_row') return lead>2 ? '后排' : '前排';
  if (intent.lockType==='lock_col') return LANE_NAMES[lead%3] ?? '整列';
  return SLOT_NAMES[lead] ?? lockLabels[intent.lockType];
}

export function intentSummary(intent:EnemyIntent): string {
  if (!intent.targetSlots.length) return '己方辅助';
  const target = intentTargetLabel(intent);
  if (intent.lockType==='lock_unit') return `锁定神将 · ${target}`;
  if (intent.lockType==='lock_slot') return `锁定位置 · ${target}`;
  if (intent.lockType==='lock_col') return `锁定${target}`;
  if (intent.lockType==='lock_row') return `锁定${target}`;
  if (intent.lockType==='all_allies') return '全体攻击';
  return '随机连击';
}

export function intentDiagram(intent:EnemyIntent,source:number,board:BattleLayout) {
  const actor=board.coordinates('enemy',source);
  const paths=intent.targetSlots.map((slot,k)=>{
    const target=board.coordinates('player',slot);
    const x1=actor.x-(board.split?.36*board.unitW:0),y1=actor.y+(board.split?0:.25*board.unitH);
    const x=target.x+(board.split?.43*board.unitW:0),y=target.y-(board.split?0:.39*board.unitH);
    const midX=(x+x1)*.5-(board.split?0:board.lane*.27),midY=(y+y1)*.5-(board.split?.61*board.pitch:0);
    const length=board.unitW*.5;
    const angle=Math.atan2(y-midY,x-midX);
    const arrow=`translate(${x} ${y}) rotate(${angle*180/Math.PI})`;
    const w=Math.max(7,Math.min(18,length*.26));
    return `<g style="--order:${k}"><path d="M${x1} ${y1} Q${midX} ${midY} ${x} ${y}" pathLength="100"/>
      <g transform="${arrow}"><polygon points="${-w} ${-w*.55} ${.4*w} 0 ${-w} ${w*.55} ${-.63*w} 0"/></g>
      <rect x="${target.x-length-3}" y="${target.y-.5*board.unitH-3}" width="${length*2+6}" height="${board.unitH+6}" rx="5"/></g>`;
  }).join('');
  return `<div class="intent-guide${intent.isDanger?' urgent':''}" aria-hidden="true">
    <svg viewBox="0 0 ${board.width} ${board.height}">${paths}</svg>
    <div><small>敌方意图 · ${paths?intentSummary(intent):'己方辅助'}</small><b>${escapeHtml(intent.skillName)}</b></div>
  </div>`;
}
