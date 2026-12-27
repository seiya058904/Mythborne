import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import type { BattleState, StatusEffect } from '../../types';
import { searchTurn } from '../autoPlanner';
import { createBattleState, executeArenaRound, getShieldTotal, getStatus, playCard } from '../battleEngine';
import { createFreshSave } from '../saveManager';
import { ageStat, grantStat } from '../status';

function battle(id: string, relic: string | null, guard = false) {
  const save = createFreshSave(0);
  save.formation = [id, null, null, guard ? 'guanyin' : null, null, null];
  for (const hero of save.formation) if (hero) {
    save.roster[hero] = { id: hero, level: 30, stars: 4, realm: 3, skillLv: 4, awakened: true };
  }
  save.equippedTreasures = [relic, null, null, null];
  if (relic) save.treasures[relic] = { id: relic, level: 1, refine: 1 };
  save.deckScrolls = guard ? ['guard_qimen'] : [];
  const enemy = guard ? 'enemy_thunder_warden' : 'enemy_yaksha';
  const { state } = createBattleState({
    ...CAMPAIGN_STAGES[0], enemies: [{ deityId: enemy, slot: 3, level: 20, hpMult: 150 }],
  }, save, 721);
  for (const u of state.units) u.crit = 0;
  return state;
}

function play(s: BattleState, id: string) {
  const card = s.hand.find(c => c.sourceId === id)!;
  const result = playCard(s, card.uid);
  expect(result.ok, result.reason).toBe(true);
}

describe('来源独立结算', () => {
  it('预演能结算暴击加成与胜负，只有实际出招生成演出快照及战报', () => {
    const s = battle('nezha','fantian_yin');
    const [hero,foe] = s.units;
    hero.crit=1;
    foe.hp=1;
    const search = searchTurn(s, playCard, projection=>{
      const events=executeArenaRound(projection);
      expect(events).toHaveLength(0);
      expect(projection.winner).toBe('player');
      expect(getStatus(projection.units[0],'spd_up')?.value).toBe(.18);
    });
    search.next();
    expect(s.winner).toBeNull();
    const events=executeArenaRound(s);
    expect(events.some(e=>e.type==='status'&&e.statusesAfter?.some(x=>x.kind==='spd_up'))).toBe(true);
    expect(events.at(-1)).toMatchObject({type:'battle_end',winner:'player',report:{cardDamage:0}});
  });

  it('同源刷新，三源叠加，短增益到期只扣本源且不改旧帧', () => {
    const buff: StatusEffect = { id: 'a', kind: 'atk_up', sourceId: 'a', value: .2, turns: 2, stacks: 1 };
    grantStat(buff, 'b', .3, 1);
    grantStat(buff, 'c', .25, 2);
    grantStat(buff, 'c', .25, 2);
    const frame = { ...buff };
    expect(buff.value).toBeCloseTo(.75);
    ageStat(buff);
    expect(buff.value).toBeCloseTo(.45);
    expect(buff.sources?.map(s => s.sourceId)).toEqual(['a', 'c']);
    expect(frame.sources?.map(s => s.turns)).toEqual([2, 1, 2]);
    ageStat(buff);
    expect(buff.turns).toBe(0);
  });

  function recover(hp: number) {
    const state = battle('guanyin', 'ren_shen_branch');
    const [hero, foe] = state.units;
    hero.maxHp = 10000;
    hero.hp = hp;
    hero.atk = 100;
    hero.rage = 100;
    foe.atk = 10;
    play(state, 'ren_shen_branch');
    const cardHealing = state.cardHealing ?? 0;
    const events = executeArenaRound(state);
    return { state, hero, events, fromCards: (state.cardHealing ?? 0) - cardHealing };
  }

  it('观音再生与人参果灵枝分别计入神将和灵宝的实际治疗', () => {
    const { hero, events, fromCards } = recover(1000);
    expect(events).toContainEqual(expect.objectContaining({ type: 'heal', sourceUid: hero.uid, amount: 1000 }));
    expect(events).toContainEqual(expect.objectContaining({ type: 'heal', amount: 800 }));
    // 8% 再生，另有次轮开始时的 6% 被动。出牌时立刻回复的 20% 已排除。
    expect(fromCards).toBe(1400);
  });

  it('满血时只将观音自己的 10% 再生按 65% 转盾', () => {
    const { hero, events } = recover(10000);
    const shields = events.filter(e => e.type === 'shield').filter(e => e.sourceUid === hero.uid);
    expect(shields.at(-1)?.amount).toBe(650);
  });

  it.each(['jin_gang_zhuo', 'guard_qimen'])('女娲受援反击，伤害归到 %s', id => {
    const s = battle('nuwa', id === 'jin_gang_zhuo' ? id : null, id === 'guard_qimen');
    if (id === 'guard_qimen') play(s, id);
    const hits = executeArenaRound(s).filter(e => e.type === 'damage').filter(e => e.isCounter);
    expect(hits).toHaveLength(1);
    expect(hits[0].effective).toBeGreaterThan(0);
    expect(s.units[0].statsDealt).toBe(0);
    expect(s.cardDamage).toBe(hits[0].effective! + hits[0].shieldAbsorbed);
  });

  it('刑天和乾坤鼎各贡献 35% 荆棘，合计只计一次有效反伤', () => {
    const s = battle('xingtian', 'qian_kun_ding');
    const [hero, foe] = s.units;
    hero.maxHp = hero.hp = 10000;
    hero.def = 0;
    foe.atk = 7800; // 打穿两层盾，避免触发乾坤鼎持盾反震。
    play(s, 'qian_kun_ding');
    play(s, 'xingtian');
    const hits = executeArenaRound(s).filter(e => e.type === 'damage');
    const received = hits.find(e => e.targetUid === hero.uid)!.effective!;
    const thorn = hits.filter(e => e.targetUid === foe.uid && e.isCounter && e.isTrue)
      .reduce((n, e) => n + e.effective!, 0);
    expect(thorn).toBe(Math.round(received * .70));
    expect(thorn).toBeGreaterThan(0);
    expect(Math.abs((s.cardDamage ?? 0) - thorn / 2)).toBeLessThanOrEqual(.5);
    expect(hero.statsDealt + (s.cardDamage ?? 0)).toBe(foe.statsTaken);
  });

  it('智能预测保留真实的剩余护盾，每次预测均独立于活局与上次预测', () => {
    const s = battle('hou_yi', 'ren_shen_branch');
    play(s, 'ren_shen_branch');
    const before = structuredClone(s);
    const shield = getStatus(s.units[0], 'shield')!;
    const live = structuredClone(s);
    const impact = executeArenaRound(live).find(e => e.type === 'damage' && e.targetUid === live.units[0].uid);
    expect(impact).toMatchObject({ shieldAfter: getShieldTotal(live.units[0]) });
    expect(getShieldTotal(live.units[0])).toBeGreaterThan(0);
    expect(getShieldTotal(live.units[0])).toBeLessThan(shield.value);
    for (let i = 0; i < 2; i++) {
      let remaining: number | undefined;
      const search = searchTurn(s, playCard, projection => {
        executeArenaRound(projection);
        remaining = getShieldTotal(projection.units[0]);
      });
      search.next(); // 首次让出前仅评估不出牌的分支。
      expect(remaining).toBe(getShieldTotal(live.units[0]));
      expect(s).toEqual(before);
    }
  });
});
