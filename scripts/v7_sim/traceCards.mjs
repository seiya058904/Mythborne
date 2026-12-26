import assert from 'node:assert/strict';

// Mirror the tactical simulation. Pre-exchange snapshots only expose a card
// picker, while a current turn may exchange once before committing a play.
export function traceCards(engine, state) {
  const used = new Set();
  const limit = engine.PLAYS_PER_ROUND ?? 8;
  let exchanged = false;
  while (state.phase === 'player_planning' && used.size < limit) {
    const { tuckUid, sequence: [uid] } = engine.planAutoTurn(state);
    if (tuckUid) {
      assert(!exchanged && engine.tuckCard?.(state, tuckUid).ok, 'Invalid exchange or missing exchange API');
      exchanged = true;
      continue;
    }
    if (!uid) break;
    assert(!used.has(uid), 'Card replayed in same round');
    used.add(uid);
    assert(engine.playCard(state, uid).ok);
  }
  return used.size;
}
