// Deterministic, lightweight O(hand) tactical card policy running directly on the REAL combat engine.
// Used ONLY for ultra-wide evolutionary pre-screening; all final ratings, LOO, Top-20, and held-out
// validations run on 100% authentic simulateFullBattle (real autoPlanner.ts beam search).

export function simulateFastBattle(engine, stage, save, seed) {
  const {
    createBattleState,
    playCard,
    previewCardPlay,
    executeArenaRound,
    earnsDuoRefund,
    DEITIES,
    TREASURES,
    SECRET_SCROLLS,
  } = engine;

  const { state } = createBattleState(stage, save, seed);
  // Frozen engines finish at ROUND_LIMIT. Modern engines have only a watchdog.
  const limit = engine.SIMULATION_ROUND_GUARD ?? engine.ROUND_LIMIT;
  let guard = 0;

  while (state.phase !== 'finished' && guard < limit) {
    guard += 1;
    let cardGuard = 0;
    while (cardGuard < 8 && state.phase === 'player_planning') {
      if (state.hand.length === 0) break;

      let alivePlayers = 0;
      let deadPlayers = 0;
      let minHpRatio = 1;
      let sumHpRatio = 0;
      let debuffCount = 0;
      let hasAwakenedZiya = false;
      let hasBossNextPhase = false;
      let enemyUlts = 0;

      for (let i = 0; i < state.units.length; i++) {
        const u = state.units[i];
        if (u.team === 'player') {
          if (u.alive) {
            alivePlayers++;
            const r = u.hp / u.maxHp;
            if (r < minHpRatio) minHpRatio = r;
            sumHpRatio += r;
            if (u.deityId === 'jiang_ziya' && u.awakened) hasAwakenedZiya = true;
            for (let j = 0; j < u.statuses.length; j++) {
              const k = u.statuses[j].kind;
              if (k === 'burn' || k === 'stun' || k === 'seal' || k === 'atk_down' || k === 'def_down' || k === 'weak_spot' || k === 'spd_down') {
                debuffCount++;
              }
            }
          } else {
            deadPlayers++;
          }
        } else if (u.alive) {
          if (u.isBoss && u.bossPhase < u.bossMaxPhases) hasBossNextPhase = true;
          if (u.intent?.actionKind === 'ultimate') enemyUlts++;
        }
      }

      const avgHp = alivePlayers ? sumHpRatio / alivePlayers : 0;
      const ziyaReady = hasAwakenedZiya && !state.roundProcs?.investiture;
      const urgency = state.round >= 14 ? 1 : 0;

      let bestUid = null;
      let bestScore = 0;

      for (let i = 0; i < state.hand.length; i++) {
        const card = state.hand[i];
        if (card.sealed || card.cost > state.spirit) continue;

        let score = 0;
        const duo = earnsDuoRefund(state, card);

        if (card.category === 'art') {
          const sdef = SECRET_SCROLLS[card.sourceId];
          const kind = sdef?.artEffect?.kind;
          if (kind === 'spirit_draw') {
            score = state.spirit <= state.maxSpirit + 1 ? 110 : 15;
          } else if (kind === 'break_array_strike') {
            if (state.enemyArray) score = 58;
            else if (hasBossNextPhase && state.round < 18) score = -12;
            else score = 14 + urgency * 14;
          } else if (kind === 'rage_surge') {
            score = 44;
          } else if (kind === 'weaken_curse') {
            score = 36 + enemyUlts * 10;
          } else if (kind === 'focus_buff') {
            score = 32;
          } else if (kind === 'team_shield') {
            score = minHpRatio < 0.72 || enemyUlts > 0 ? 36 : 12;
          } else if (kind === 'heal_cleanse') {
            score = minHpRatio < 0.65 || debuffCount >= 3 ? 46 : (avgHp < 0.85 ? 18 : -8);
          } else if (kind === 'swap_protect') {
            score = minHpRatio < 0.55 || enemyUlts > 0 ? 12 : -5;
          }
        } else if (card.category === 'array') {
          if (!state.playerArray) score = 48;
          else if (state.playerArray.turnsLeft <= 1) score = 20;
          else score = -40;
        } else if (card.category === 'guardian') {
          if (!state.playerGuardian) score = 38 + enemyUlts * 6;
          else score = -40;
        } else if (card.category === 'treasure') {
          const tdef = TREASURES[card.sourceId];
          const act = tdef?.active;
          score = 30;
          if (act?.spiritGain || act?.drawCards) score += 26;
          if (act?.breakArray) score += state.enemyArray ? 32 : (hasBossNextPhase && state.round < 16 ? -8 : 4);
          if (act?.rageGrant) score += 16;
          if (act?.healMaxHpRatio) score += minHpRatio < 0.7 ? 24 : 4;
          if (act?.shieldMaxHpRatio) score += minHpRatio < 0.75 || enemyUlts > 0 ? 18 : 6;
          if (act?.power) score += act.power * 7 + (act.target === 'all_enemies' ? 10 : 0);
          if (card.reusable) score += 8;
        } else if (card.category === 'deity') {
          const owner = state.units.find((u) => u.uid === card.ownerDeityUid);
          if (!owner || !owner.alive || owner.exclusiveOverride) continue;
          const cc = owner.statuses.some((s) => s.kind === 'stun' || s.kind === 'seal');
          if (cc) {
            score = -80;
          } else {
            const sk = DEITIES[card.sourceId]?.exclusive?.skill;
            score = 26 + (sk?.power ?? 0) * 6;
            if (sk?.id === 'nuwa_ex' || sk?.id === 'guanyin_ex') {
              if (deadPlayers > 0) score = 88;
              else if (minHpRatio < 0.45) score = 34;
              else score = -10 + urgency * 12;
            } else {
              if (sk?.breakArray && state.enemyArray) score += 28;
              if (sk?.healRatio && minHpRatio < 0.7) score += 18;
              if (sk?.shieldRatio && (minHpRatio < 0.75 || enemyUlts > 0)) score += 14;
              if (sk?.rageGrant) score += 12;
              if (owner.plannedAction === 'ultimate') score -= 20;
              if (ziyaReady) score += 34;
            }
            if (card.reusable) score += 7;
          }
        }

        if (duo && score > 0) score += 18;
        // Slight tie-breaker favoring cheaper cost when close so we maximize actions per turn
        score -= card.cost * 1.5;

        if (score > bestScore) {
          const pv = previewCardPlay(state, card.uid);
          if (pv.playable) {
            bestScore = score;
            bestUid = card.uid;
          }
        }
      }

      if (!bestUid) break;
      const res = playCard(state, bestUid);
      if (!res.ok) break;
      cardGuard += 1;
    }

    if (state.phase === 'player_planning') {
      executeArenaRound(state);
    }
  }

  if (state.phase !== 'finished' || !state.winner) {
    throw new Error('Unresolved fast simulation ' + stage.id + ' at round ' + state.round + ', seed ' + seed);
  }
  const pUnits = state.units.filter((u) => u.team === 'player');
  const avgHpPct = pUnits.length
    ? Math.round((pUnits.reduce((s, u) => s + (u.alive ? u.hp / u.maxHp : 0), 0) / pUnits.length) * 1000) / 10
    : 0;
  return { winner: state.winner, rounds: state.round, avgHpPct, state };
}
