import type { BattleEvent, StatusKind } from '../types';

type Change = Extract<BattleEvent, {type:'status'}>;
const attributes:Partial<Record<StatusKind,string>> = {
  atk_up:'攻击+', atk_down:'攻击−', def_up:'减伤', def_down:'防御−',
  spd_up:'速度+', spd_down:'速度−', crit_up:'暴击+', weak_spot:'易伤+',
};

/** The visible strength of the effect after application, never a sum of
 * successive refreshes or the unit's stats at the end of the round. */
export function changeText(e: Change) {
  const prefix = attributes[e.kind];
  if (!prefix || !e.applied) return e.label;
  const effect = e.statusesAfter?.find(s=>s.kind===e.kind);
  if (!effect?.value) return e.label;
  const cap = e.kind==='def_up' ? .45 : e.kind==='def_down' ? .55 : 1;
  return prefix + Math.round(Math.min(cap, Math.abs(effect.value)) * 1000) / 10 + '%';
}
