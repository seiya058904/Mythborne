// node scripts/v7_planner/fork.mjs NAME [reverse]
// Fork an actual pilot battle after two old-policy rounds. No card, stat,
// status, RNG or formation edits. This illustration is outside the holdout.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, buildSave, resolveStage } from '../v61_sim/helpers.mjs';

const [name, mode = 'finish'] = process.argv.slice(2);
if (!/^[a-z0-9_-]+$/.test(name ?? '') || !['finish', 'reverse'].includes(mode)) throw Error('Invalid arguments');
const dir = resolve(REPO_ROOT, 'output/v7/planner', name);
const old = await import(pathToFileURL(resolve(dir, 'old.mjs')));
const current = await import(pathToFileURL(resolve(dir, 'new.mjs')));
const fixture = mode === 'reverse' ? {
  stageSpec: 42, seed: 42705146,
  saveSpec: { heroLevel: 50, treasureLevel: 20, awakenedMode: 'all',
    formation: ['ao_bing', 'pangu', 'yang_jian', 'laojun', 'guanyin', 'shen_gongbao'],
    treasures: ['huang_jin_rope', 'chaos_bell', 'chaos_green_lotus', 'feng_huo_banner'],
    scrolls: ['array_wuxing', 'art_break_array', 'guard_tishen', 'guard_qimen'] },
} : {
  stageSpec: '4-3', seed: 150417893,
  saveSpec: { heroLevel: 16, treasureLevel: 6, awakenedMode: 'eligible',
    formation: ['sun_wukong', 'wen_zhong', 'tongtian', 'fuxi', 'hong_haier'],
    treasures: ['annihilation_mill', 'ren_shen_branch', 'shi_shen_spear'],
    scrolls: ['art_weak_curse', 'art_shift_formation', 'art_break_array', 'guard_tishen'] },
};
const { state } = old.createBattleState(resolveStage(old, fixture.stageSpec),
  buildSave(old, fixture.saveSpec), fixture.seed);
function turn(engine, s, changeThird = false) {
  const enemies = () => s.units.filter(u => u.team === 'enemy' && u.alive)
    .map(u => ({ id: u.deityId, hp: u.hp, maxHp: u.maxHp }));
  const round = s.round, before = enemies(), spirit = s.spirit, hand = s.hand.map(c => c.name), cards = [];
  for (let i = 0; i < 8 && !s.winner; i++) {
    const uid = changeThird && round === 3 && i === 2
      ? s.hand.find(c => c.sourceId === 'ao_bing').uid : engine.pickAutoCardUid(s);
    if (!uid) break;
    cards.push(s.hand.find(c => c.uid === uid).name);
    if (!engine.playCard(s, uid).ok) throw Error('Invalid card');
  }
  if (!s.winner) engine.executeArenaRound(s);
  return { round, before, spirit, hand, cards, after: enemies(), winner: s.winner };
}
if (mode === 'finish') {
  const opening = [turn(old, state), turn(old, state)];
  const report = { fixture, opening, old: turn(old, structuredClone(state)), current: turn(current, structuredClone(state)) };
  writeFileSync(resolve(dir, 'fork.json'), JSON.stringify(report, null, 2), { flag: 'wx' });
  console.log(report.old, report.current);
} else {
  // Held-out case #12. Compare full fights, then change just one legal play
  // to test whether the first differing exclusive alone explains the loss.
  function fight(engine, changeThird = false) {
    const s = structuredClone(state), turns = [];
    while (!s.winner) turns.push(turn(engine, s, changeThird));
    const allies = s.units.filter(u => u.team === 'player' && u.alive).length;
    console.log(s.winner, s.round, allies, turns[2].cards, turns.at(-1).after);
    return { winner: s.winner, rounds: s.round, allies, turns };
  }
  const report = { fixture, old: fight(old), current: fight(current), swapOnePlay: fight(current, true) };
  writeFileSync(resolve(dir, 'reverse.json'), JSON.stringify(report, null, 2), { flag: 'wx' });
}
