import type { BattleUnit } from '../types';
export const MAX_HEROES = 6;
export const MAX_RELICS = 4;
export const MAX_SCROLLS = 4;
export const MAX_DECK = MAX_HEROES + MAX_RELICS + MAX_SCROLLS;

/** Round-end lightning bypasses armor and shields. Both sides resolve together. */
export const THUNDER_START_ROUND = 31;
export function enemyAttackBonus(round: number): number {
  return round < THUNDER_START_ROUND ? 0 : 2 ** Math.min(9, round - THUNDER_START_ROUND) / 10;
}
const THUNDER = [10,15,20,25,35,45,60,80,100,150];
export const FINAL_ROUND = 50;
export function recoveryFactor(round:number) {
  return round < THUNDER_START_ROUND ? 1 : Math.max(0,39-round)/10;
}
export function thunderRatio(round: number): number {
  return round < THUNDER_START_ROUND ? 0 : THUNDER[Math.min(9,round-THUNDER_START_ROUND)] / 100;
}

/** Batch simulation watchdog only. Reaching it is not a battle outcome. */
export const SIMULATION_ROUND_GUARD = 1000;

// Only direct strikes gain pressure. Keep enemy healing, shields and secondary damage unchanged.
export function directAttack(actor: BattleUnit, atk: number, basic: boolean) {
  if (actor.team !== 'enemy') return atk;
  const pressure = Math.min(1, actor.level / 154, 214 / actor.level);
  const boost = basic ? (actor.isBoss ? .6 : 2.5) : .25;
  return atk + pressure * Math.min(30000, atk * boost);
}
