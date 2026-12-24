// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Matched role substitutions, separate from the exhaustive interaction fixture. */
import { DEITIES, PLAYABLE_DEITY_IDS } from '../src/data/deities';
import { baseline, formation, live, loadBaseline, mean, output, play, roleSlots, round, squad, stage } from './v3_strategy_tools';

const historical = await loadBaseline();
const seeds = Array.from({ length: Number(process.env.V3_SWAPS ?? 32) }, (_, i) => 1103 + i * 937);
const contexts = [
  { encounter: '2-3', level: 3, stars: 1, skill: 1 },
  { encounter: '2-3', level: 5, stars: 1, skill: 1 },
  { encounter: '2-3', level: 11, stars: 1, skill: 1 },
  { encounter: '5-3', level: 18, stars: 1, skill: 1 },
  { encounter: '5-3', level: 20, stars: 1, skill: 1 },
  { encounter: '5-3', level: 33, stars: 1, skill: 1 },
  { encounter: 'endless-15', level: 34, stars: 2, skill: 2 },
  { encounter: 'endless-15', level: 38, stars: 2, skill: 2, treasureLevel: 8, refine: 2 },
];
const treasures = ['fantian_yin', 'dinghai_pearls', 'merit_golden_lotus'];
const scrolls = ['art_spirit_breath', 'art_aegis_bell', 'array_bagua', 'guard_dinghai'];

// Same training, relics, scrolls, lanes, four teammates, stage and seed for each within-role swap.
// Changes to resulting faction synergy are part of the actual value. V2's damage and shields
// included overkill/overflow and misattributed some cards, so only compare its outcomes.
const comparisons = PLAYABLE_DEITY_IDS.flatMap((id) => contexts.map((context) => {
  const save = squad({ formation: formation(id), ...context, treasures, scrolls });
  const encounter = stage(context.encounter);
  const data = seeds.map((seed) => {
    const old = play(historical, encounter, save, seed, historical.pickAutoCardUid);
    let controls = 0, casts = 0, charged = 0, chain = 0, maxChain = 0, ultimates = 0, skipped = 0;
    const current = play(live, encounter, save, seed, live.pickAutoCardUid, (events, state) => {
      let caster = '';
      for (const e of events) {
        if (e.type === 'round_start' || e.type === 'action_cancelled' || (e.type === 'damage' && e.isDot)) caster = '';
        if (e.type === 'action_cancelled' && e.uid === state.units.find((u) => u.deityId === id)?.uid) skipped++;
        if (e.type === 'cast') caster = e.deityId;
        if (caster !== id) continue;
        if (e.type === 'status' && e.applied && e.targetUid.startsWith('e_') && (e.kind === 'seal' || e.kind === 'stun')) controls++;
        if (e.type === 'cast') {
          casts++;
          if (e.skillKind === 'ultimate') {
            ultimates++;
            maxChain = Math.max(maxChain, ++chain);
          } else chain = 0;
        }
        if (e.type === 'rage' && e.delta > 0 && state.units.some((u) =>
          u.team === 'player' && u.deityId !== id && u.uid === e.targetUid)) charged += e.delta;
      }
    });
    const u = current.state.units.find((u) => u.deityId === id)!;
    return { seed, legacyWin: old.win, legacyHP: round(old.hp), legacyRounds: old.rounds,
      win: current.win, hp: round(current.hp), rounds: current.rounds, controls, casts, charged, maxChain, ultimates, skipped,
      damage: u.statsDealt, healing: u.statsHealed, shield: u.statsShielded, taken: u.statsTaken, exclusive: u.exclusiveCasts };
  });
  const avg = (key: keyof typeof data[number]) => round(mean(data.map((x) => x[key])));
  const summary = { ...context, role: DEITIES[id].role, id, name: DEITIES[id].name, wins: data.filter((x) => x.win).length,
    hp: avg('hp'), rounds: avg('rounds'), damage: avg('damage'), healing: avg('healing'), shield: avg('shield'), taken: avg('taken'),
    controlEvents: avg('controls'), alliedRageDuringAction: avg('charged'), casts: avg('casts'), exclusive: avg('exclusive'),
    ultimates: avg('ultimates'), maxUltimateStreak: Math.max(...data.map((x) => x.maxChain)), cancelled: avg('skipped'),
    legacyWins: data.filter((x) => x.legacyWin).length, legacyHP: avg('legacyHP'), legacyRounds: avg('legacyRounds') };
  return { summary, data };
}));
const roster = comparisons.map(({ summary }) => summary);
output('swaps', { baseline, seeds, treasures, scrolls, roleSlots, contexts, roster });
output('swaps-pairs', comparisons);
console.table(roster.map((r) => ({
  role: r.role, hero: r.id, map: r.encounter, lv: r.level, v2: r.legacyWins, v3: r.wins, hp: r.hp, turns: r.rounds,
  dmg: r.damage, heal: r.healing, shield: r.shield, control: r.controlEvents, ex: r.exclusive,
})));
