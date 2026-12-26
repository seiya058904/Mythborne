import { describe, expect, it } from 'vitest';
import { simulateFastBattle } from './fast_policy.mjs';
import { summarizeBattle } from './helpers.mjs';

function fixture(limits, onRound) {
  return {
    ...limits,
    createBattleState: () => ({ state: {
      phase: 'player_planning', round: 1, hand: [],
      units: [{ team: 'player', deityId: 'nezha', alive: true, hp: 1, maxHp: 1, statuses: [] }],
    } }),
    executeArenaRound: onRound,
  };
}
const run = engine => simulateFastBattle(engine, { id: 'test' }, {}, 17);

describe('研究模拟器的回合保护', () => {
  it('keeps the timeout recorded by a frozen engine on its last legal round', () => {
    const legacy = fixture({ ROUND_LIMIT: 25 }, s => {
      if (s.round === 25) { s.phase = 'finished'; s.winner = 'enemy'; }
      else s.round++;
    });
    expect(summarizeBattle(legacy, run(legacy))).toMatchObject({ rounds: 25, won: 0, timeout: 1 });
  });

  it('accepts a real result on the last simulated round after round 30', () => {
    const current = fixture({ ROUND_LIMIT: 31, SIMULATION_ROUND_GUARD: 31 }, s => {
      if (s.round === 31) { s.phase = 'finished'; s.winner = 'player'; }
      else s.round++;
    });
    expect(summarizeBattle(current, run(current))).toMatchObject({ rounds: 31, won: 1, timeout: 0 });
  });

  it('stops a stalled engine without creating a loss', () => {
    let attempts = 0;
    const stalled = fixture({ ROUND_LIMIT: 3, SIMULATION_ROUND_GUARD: 3 }, () => attempts++);
    expect(() => run(stalled)).toThrow(/Unresolved fast simulation/);
    expect(attempts).toBe(3);
  });
});
