import { describe, expect, it } from 'vitest';
import { buildEndlessStage } from '../../data/campaign';
import { createBattleState, executeArenaRound, getStatus, playCard } from '../battleEngine';
import { applyGrowthRank } from '../progression';
import { createFreshSave } from '../saveManager';

describe('轮末再生与跨单位护盾', () => {
  for (const ids of [['pangu','nuwa','yang_jian'], ['yang_jian','nuwa','pangu']]) {
    it(ids.join(' / ') + ' 同一笔溢疗只跨越一次轮末，护盾来源与战报一致', () => {
      const save = createFreshSave(0);
      save.formation = [...ids,null,null,null];
      save.equippedTreasures = [null,null,null,null];
      save.deckScrolls = [];
      for (const id of ids) {
        save.roster[id] = {id,level:id==='nuwa'?10:50,realm:0,stars:1,skillLv:1,awakened:false};
        applyGrowthRank(save.roster[id]);
      }
      const {state} = createBattleState(buildEndlessStage(10),save,100);
      const ally = (id:string) => state.units.find(u => u.team==='player' && u.deityId===id)!;
      const pangu = ally('pangu'), nuwa = ally('nuwa');
      const card = state.hand.find(c => c.sourceId==='nuwa')!;
      expect(playCard(state,card.uid).ok).toBe(true);
      const before = nuwa.statsShielded;
      const events = executeArenaRound(state);
      // At 8% regeneration the hit on the first slot now consumes part
      // of the heal before the remaining 90% share reaches Pangu.
      const converted = ids[0]==='pangu' ? 1526 : 1504;
      const tick = events.findIndex(e => e.type==='shield' && e.targetUid===pangu.uid &&
        e.sourceUid===nuwa.uid && e.amount===converted);
      const aged = events.findIndex(e => e.type==='status' && e.targetUid===pangu.uid &&
        e.kind==='regen' && !e.applied && !e.label);
      expect(tick).toBeGreaterThan(-1);
      expect(aged).toBeGreaterThan(tick);
      expect(aged).toBeLessThan(events.findIndex(e => e.type==='round_start' && e.round===2));
      const share = {sourceId:nuwa.uid,amount:converted,turns:1};
      expect(getStatus(pangu,'shield')?.shares).toContainEqual(share);
      const expired = events[aged];
      if (expired.type!=='status') throw Error('Missing status snapshot');
      expect(expired.statusesAfter?.find(s=>s.kind==='shield')?.shares).toContainEqual(share);
      expect(nuwa.statsShielded-before).toBe(events.reduce((sum,e) =>
        e.type==='shield' && e.sourceUid===nuwa.uid ? sum+e.amount : sum,0));
      // A second boundary must not leave the original contribution in play.
      const yang = ally('yang_jian');
      yang.statuses = yang.statuses.filter(s=>s.kind!=='regen');
      executeArenaRound(state);
      expect(getStatus(pangu,'shield')?.shares?.filter(s=>s.sourceId===nuwa.uid && s.amount===converted) ?? []).toHaveLength(0);
      // Read the real final report, even when the enemy survives this round.
      let end;
      for (let i = 0; !end && i < 100; i++) {
        end = executeArenaRound(state).find(e=>e.type==='battle_end');
      }
      expect(end?.report.unitReports.find(u=>u.uid===nuwa.uid)?.shielded).toBe(nuwa.statsShielded);
    });
  }
});
