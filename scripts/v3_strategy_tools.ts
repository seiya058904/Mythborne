// Historical progression study at 5bac559. For reproduction use that revision. See docs/v3-strategy.md.
/** Test-only history loader and fixed-condition battle harness. Never imported by the client. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as live from '../src/engine/battleEngine';
import { createFreshSave } from '../src/engine/saveManager';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../src/data/campaign';
import { DEITIES } from '../src/data/deities';
import type { BattleEvent, BattleState, RoleType, SaveSlotData, StageDef } from '../src/types';

export const baseline = '1dac05db60080d56e0f853a471c115ae479285b1';
export const firstCandidate = '0c5dc33f54640c7b91add6f2745a0ce3728b11cf';
export const root = fileURLToPath(new URL('..', import.meta.url));
export const out = resolve(root, 'output/v3/tactics');
mkdirSync(out, { recursive: true });
export type Rules = Pick<typeof live, 'createBattleState' | 'executeArenaRound' | 'pickAutoCardUid' | 'playCard'>;
export { live };

/** Load historical policies without switching the worktree or carrying old logic in production. */
export async function loadBaseline(version: typeof baseline | typeof firstCandidate = baseline): Promise<Rules> {
  const sources = ['engine/battleEngine', 'engine/progression', 'data/deities', 'data/treasures', 'data/scrolls', 'types'];
  if (version === firstCandidate) sources.push('engine/autoPlanner', 'data/scaledText');
  for (const src of sources) {
    const path = resolve(out, version, src + '.ts');
    const body = execFileSync('git', ['show', version + ':src/' + src + '.ts'], { cwd: root });
    mkdirSync(dirname(path), { recursive: true });
    if (!existsSync(path) || !body.equals(readFileSync(path))) writeFileSync(path, body);
  }
  const entry = pathToFileURL(resolve(out, version, 'engine/battleEngine.ts')).href;
  return import(/* @vite-ignore */ entry);
}

/** Cap search only. Real costs, hand and the live eight-card limit stay unchanged. */
export function onePly(state: BattleState) {
  const view: BattleState = Object.create(state, { cardsPlayedThisRound: { value: 7 } });
  const plan = live.planAutoTurn(view);
  if (plan.sequence.length > 1) throw new Error('Invalid single-card control');
  return plan;
}

export const output = (name: string, value: unknown) =>
  writeFileSync(resolve(out, name + '.json'), JSON.stringify(value, null, 2) + '\n');
export const mean = (xs: number[]) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;
export const round = (x: number) => Math.round(x * 100) / 100;
export const percentile = (xs: number[], p: number) =>
  xs.length ? [...xs].sort((a, b) => a - b)[Math.ceil(xs.length * p) - 1] : 0;
export const stage = (id: string): StageDef => id.startsWith('endless-')
  ? buildEndlessStage(Number(id.slice(8)))
  : CAMPAIGN_STAGES.find((s) => s.id === id)!;

export interface Squad {
  formation: SaveSlotData['formation'];
  level: number;
  stars?: number;
  skill?: number;
  treasures?: string[];
  scrolls?: string[];
  treasureLevel?: number;
  refine?: number;
}

export function squad(opts: Squad): SaveSlotData {
  const s = createFreshSave(0);
  s.formation = [...opts.formation];
  s.roster = {};
  for (const id of s.formation) if (id) {
    s.roster[id] = { id, level: opts.level, xp: 0, stars: opts.stars ?? 1, shards: 0,
      realm: Math.min(4, Math.floor((opts.level - 1) / 10)), skillLv: opts.skill ?? 1 };
  }
  s.treasures = {};
  s.equippedTreasures = [null, null, null];
  (opts.treasures ?? []).forEach((id, index) => {
    s.equippedTreasures[index] = id;
    s.treasures[id] = { id, level: opts.treasureLevel ?? 1, refine: opts.refine ?? 1, shards: 0 };
  });
  s.deckScrolls = opts.scrolls ?? [];
  s.unlockedScrolls = [...s.deckScrolls];
  return s;
}

export type Policy = (state: BattleState) => string | null;
export const roleSlots: Record<RoleType, number> = { tank: 0, warrior: 1, assassin: 3, mage: 4, support: 5 };
export function formation(id: string): SaveSlotData['formation'] {
  const team: SaveSlotData['formation'] = ['zhu_bajie', 'nezha', null, 'yang_jian', 'yunxiao', 'baize'];
  team[roleSlots[DEITIES[id].role]] = id;
  if (new Set(team.filter(Boolean)).size !== 5) throw new Error('Duplicate ' + id);
  return team;
}

export function play(rules: Rules, encounter: StageDef, save: SaveSlotData, seed: number, pick: Policy,
  observe?: (events: BattleEvent[], state: BattleState) => void) {
  const { state, events } = rules.createBattleState(encounter, save, seed);
  observe?.(events, state);
  let maxRoundCards = 0;
  while (!state.winner && state.round <= 25) {
    while (!state.winner && state.cardsPlayedThisRound < 8) {
      const uid = pick(state);
      if (!uid) break;
      const result = rules.playCard(state, uid);
      if (!result.ok) throw new Error('Illegal play ' + uid + ': ' + result.reason);
      observe?.(result.events, state);
    }
    maxRoundCards = Math.max(maxRoundCards, state.cardsPlayedThisRound);
    if (!state.winner) {
      const round = rules.executeArenaRound(state);
      observe?.(round, state);
    }
  }
  if (!state.winner) throw new Error('Unsettled battle');
  const players = state.units.filter((u) => u.team === 'player');
  return {
    win: Number(state.winner === 'player'), rounds: state.round, cards: state.totalCardsPlayed,
    spent: state.exhaustPile.length, maxRoundCards, hp: 100 * mean(players.map((u) => u.hp / u.maxHp)),
    enemies: state.units.filter((u) => u.team === 'enemy' && u.alive).length, state,
  };
}
