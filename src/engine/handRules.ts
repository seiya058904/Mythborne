import type { BattleState } from '../types';

export const HAND_LIMIT = 4;
export const PLAYS_PER_ROUND = 3;
export const BASE_SPIRIT = 4;

/** Spent cycle cards are physically in discard, but only become eligible next
 * round. The planner and UI can count options without reading any pile order. */
export function drawableCount(state: BattleState) {
  return state.drawPile.length + Math.max(0, state.discardPile.length - state.reusablePlayedUidsThisRound.length);
}
