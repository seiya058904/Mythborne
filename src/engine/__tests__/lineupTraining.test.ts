import { expect, it } from 'vitest';
import { buildEndlessStage } from '../../data/campaign';
import { PLAYABLE_DEITY_IDS } from '../../data/deities';
import { recommendLineups } from '../../data/recommendedLineups';
import { createFreshSave } from '../saveManager';

it.each(['best_owned', 'stage_counter'] as const)('%s keeps a trained six and still fills a missing slot', mode => {
  const s = createFreshSave(0);
  const trained = ['pangu', 'sun_wukong', 'nezha', 'yang_jian', 'xingtian', 'hou_yi'];
  for (const id of PLAYABLE_DEITY_IDS) {
    s.roster[id] = trained.includes(id)
      ? { id, level: 50, stars: 5, skillLv: 5, realm: 4, awakened: true }
      : { id, level: 1, stars: 1, skillLv: 1, realm: 0 };
  }
  const stage = buildEndlessStage(13);
  const picks = () => recommendLineups(s, stage, mode).map(r => r.playable.formation);
  expect(picks()[0]).toEqual(expect.arrayContaining(trained));
  for (const team of picks()) expect(team).toEqual(expect.arrayContaining(trained));
  delete s.roster[trained.pop()!];
  const team = picks()[0];
  expect(team).toEqual(expect.arrayContaining(trained));
  expect(new Set(team.filter(Boolean)).size).toBe(6);
});
