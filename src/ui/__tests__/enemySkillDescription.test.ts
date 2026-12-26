import { expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES, getSkillDescription } from '../../data/deities';
import { createBattleState, executeArenaRound } from '../../engine/battleEngine';
import { createFreshSave } from '../../engine/saveManager';
import type { GlEngine } from '../../render/glEngine';
import { battleDossier } from '../battleHud';

it('敌方女娲的意图和档案只展示在场队友能获得的绝技效果', () => {
  const save = createFreshSave(0);
  save.formation = ['guanyin', null, null, null, null, null];
  save.roster.guanyin = { id:'guanyin', level:50, skillLv:5, stars:5, realm:4, awakened:false };
  const enemies = ['nuwa','enemy_yaksha'].map((deityId, slot) => ({ deityId, slot, level:1 }));
  const { state } = createBattleState({ ...CAMPAIGN_STAGES[0], enemies }, save, 193);
  const [mother, fallen] = state.units.filter(u => u.team === 'enemy');
  mother.rage = 100;
  fallen.hp = 0;
  fallen.alive = false;
  executeArenaRound(state);
  expect(mother.intent?.actionKind).toBe('ultimate');
  const expected = '全队获攻击力210%的治疗、攻击力125%的护盾，净化2个减益、造化+1，并增攻22%、暴击提升16%（2轮）。2轮内获得不屈，抵挡1次致命伤并恢复24%气血。';
  expect(mother.intent?.desc).toBe(expected);
  const html = battleDossier(mother, { ...mother, shield:0 }, { cardFrames:{} } as GlEngine);
  expect(html.replace(/<[^>]+>/g, '')).toContain(expected);
  expect(html).not.toContain('复活');
  const events = executeArenaRound(state);
  expect(events.some(e => e.type==='cast' && e.casterUid===mother.uid && e.skillKind==='ultimate')).toBe(true);
  expect(events.some(e => e.type==='heal' && e.revive)).toBe(false);
  expect(fallen.alive).toBe(false);
});

it('玩家女娲和观音的复活范围、比例和牌面说明保持原样', () => {
  expect(getSkillDescription(DEITIES.nuwa.ultimate)).toContain('复活1名队友至55%气血，回35怒并解封专属牌。');
  expect(getSkillDescription(DEITIES.nuwa.ultimate, 5, true)).toContain('复活全部阵亡队友至60%气血，回35怒并解封专属牌。');
  expect(getSkillDescription(DEITIES.nuwa.exclusive.skill, 5, true)).toContain('复活1名队友至55%气血');
  expect(getSkillDescription(DEITIES.guanyin.exclusive.skill, 5, true)).toContain('复活1名队友至50%气血');
});
