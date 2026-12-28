import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES, PLAYABLE_DEITY_IDS, getSkillDescription, getSkillMultiplier } from '../../data/deities';
import { SECRET_SCROLLS } from '../../data/scrolls';
import { ALL_TREASURE_IDS, TREASURES, formatTreasurePassiveValue, getTreasureActiveDescription, getTreasureActiveMultiplier, getTreasurePassiveValue } from '../../data/treasures';
import type { BattleState, BattleUnit, StatusKind } from '../../types';
import { createBattleState, executeArenaRound, getEffectiveAtk, getFormationDetails, getGuardianDetails, getShieldTotal, getStatus, pickBestArrayAnchor, playCard, previewCardPlay } from '../battleEngine';
import { createFreshSave } from '../saveManager';

function fixture(ids: (string | null)[], options: {
  enemies?: number; relics?: string[]; scrolls?: string[]; skill?: number; seed?: number; enemyId?: string;
  treasureLevel?: number; refine?: number;
} = {}) {
  const save = createFreshSave(0);
  save.formation = [null, null, null, null, null, null];
  for (const [i, id] of ids.entries()) if (id) {
    save.formation[i] = id;
    save.roster[id] = { id, level: 8, skillLv: options.skill ?? 1, realm: 0, stars: 1, shards: 0, xp: 0 };
  }
  save.equippedTreasures = [null, null, null];
  for (const [i, id] of (options.relics ?? []).entries()) {
    save.equippedTreasures[i] = id;
    save.treasures[id] = { id, level: options.treasureLevel ?? 1, refine: options.refine ?? 1, shards: 0 };
  }
  save.deckScrolls = options.scrolls ?? [];
  const enemies = [3, 4, 5, 0, 1, 2].slice(0, options.enemies ?? 1).map((slot) => ({
    deityId: options.enemyId ?? 'enemy_yaksha', slot, level: 1, hpMult: 120, atkMult: 0.5,
  }));
  const { state } = createBattleState({ ...CAMPAIGN_STAGES[0], enemies }, save, options.seed ?? 9211);
  const allies = state.units.filter((u) => u.team === 'player');
  const foes = state.units.filter((u) => u.team === 'enemy');
  return { state, allies, foes };
}

function arm(state: BattleState, id: string) {
  const all = [...state.hand, ...state.drawPile];
  const card = all.find((c) => c.sourceId === id)!;
  state.hand = [card];
  state.drawPile = all.filter((c) => c !== card);
  const result = playCard(state, card.uid);
  expect(result.ok, result.reason).toBe(true);
  return result.events;
}

function mark(u: BattleUnit, kind: StatusKind, value = 1, turns = 2) {
  u.statuses.push({ id: kind, kind, turns, stacks: 1, value, sourceId: 'fixture' });
}

describe('Impact order and actual battle contribution', () => {
  it('后羿站在后排时才压制敌方后排，每招只扣一次怒气，前排只受站位和后羿增伤', () => {
    const volley = (back:boolean) => {
      const { state, allies:[hero], foes } = fixture([null,null,null,'hou_yi'], { enemies:4 });
      hero.slot = back ? 3 : 0;
      hero.crit = 0;
      hero.critDmg = 1;
      hero.rage = 100;
      for (const foe of foes) { foe.rage = 80; foe.def = 650; }
      const events = executeArenaRound(state);
      const losses = events.filter(e => e.type === 'rage' && e.delta < 0 && e.targetUid !== hero.uid);
      const hits = events.filter(e => e.type === 'damage').filter(e => e.sourceUid === hero.uid);
      expect(hits).toHaveLength(6);
      return {front:hits[0].amount, rear:hits[3].amount, losses, rearUid:foes[3].uid};
    };
    const rear = volley(true), front = volley(false);
    expect(front.losses).toHaveLength(0);
    expect(rear.losses).toMatchObject([{targetUid:rear.rearUid, delta:-25}]);
    expect(rear.front / front.front).toBeCloseTo(1.20 * 1.14, 1);
    expect(rear.rear / front.rear).toBeCloseTo(1.20 * 1.14 * (260 + 650) / (260 + 650 * .4), 1);
  });

  it('悟空第三棒留下斗痕，第四棒起才无视80%防御', () => {
    const hit = (stacks:number) => {
      const {state, allies:[hero], foes:[foe]} = fixture(['sun_wukong']);
      hero.crit=0;
      foe.def=900;
      if(stacks) foe.statuses.push({id:'duel',kind:'duel',sourceId:hero.uid,turns:5,stacks,value:.42});
      return executeArenaRound(state).filter(e=>e.type==='damage')[0].amount;
    };
    const unmarked = hit(0);
    for (const [stacks,penetration] of [[2,.60],[3,.80],[5,.80]]) {
      expect(hit(stacks)/unmarked).toBeCloseTo((1 + stacks*.42)*(260+900)/(260+900*(1-penetration)),1);
    }
  });

  it('盘古幡补刀不能冒领弑神枪的击杀，诛仙剑图仍给另一名存活敌人挂印', () => {
    const {state, allies:[hero], foes:[first,second]} =
      fixture(['zhu_bajie'], {relics:['pangu_banner','zhuxian_sword_map','shi_shen_spear'], enemies:2});
    hero.crit=0;
    hero.rage=100;
    const prior = structuredClone(state);
    const hit = executeArenaRound(prior).filter(e => e.type === 'damage').find(e => e.targetUid === first.uid)!;
    first.hp=hit.amount+1;
    const events = executeArenaRound(state);
    expect(first.alive).toBe(false);
    expect(state.cardDamage).toBe(1);
    expect(hero.passiveStacks).toBe(0);
    expect(events.some(e=>e.type==='treasure_passive'&&e.treasureId==='shi_shen_spear')).toBe(false);
    expect(getStatus(second,'sword_mark')).toMatchObject({sourceId:'zhuxian_sword_map',stacks:1});
  });

  it.each(['basic', 'ultimate', 'exclusive'])('presents Nezha’s %s critical after contact, before the next strike', (action) => {
    const { state, allies: [hero] } = fixture(['nezha'], { enemies: 6 });
    hero.crit = 1;
    hero.rage = action === 'ultimate' ? 100 : 0;
    if (action === 'exclusive') arm(state, 'nezha');
    const events = executeArenaRound(state);
    let crits = 0;
    for (const [i, e] of events.entries()) {
      if (e.type !== 'damage' || e.sourceUid !== hero.uid || !e.crit) continue;
      crits++;
      expect(events[i + 1]).toMatchObject({ type: 'status', targetUid: hero.uid, kind: 'spd_up' });
      expect(events[i + 2]).toMatchObject({ type: 'status', targetUid: hero.uid, kind: 'atk_up' });
    }
    expect(crits).toBeGreaterThanOrEqual(action === 'exclusive' ? 2 : 1);
    expect(getStatus(hero, 'atk_up')?.value).toBeCloseTo(.12);
  });

  it('announces each reaction before the armor break or healing it creates', () => {
    for (const element of ['metal', 'wood'] as const) {
      const { state, allies: [hero], foes: [foe] } = fixture(['nezha']);
      hero.element = element;
      hero.hp = Math.round(hero.maxHp * 0.7);
      mark(foe, element === 'wood' ? 'wet' : 'burn');
      const events = executeArenaRound(state);
      const at = events.findIndex((e) => e.type === 'element_reaction');
      expect(at).toBeGreaterThan(events.findIndex((e) => e.type === 'damage'));
      expect(events[at + 1]).toMatchObject(element === 'wood' ? { type: 'heal', targetUid: hero.uid }
        : { type: 'status', kind: 'def_down', targetUid: foe.uid });
      expect(events[at + 2]).toMatchObject({ type: 'damage', isReaction: true, targetUid: foe.uid });
    }
  });

  it('presents a formation breaking after the blow and before its backlash', () => {
    const { state, foes } = fixture(['nezha'], { scrolls: ['art_break_array'] });
    state.enemyArray = {
      ...SECRET_SCROLLS.array_zhuxian.arraySpec!, team: 'enemy', name: '诛仙剑阵',
      anchorUid: foes[0].uid, turnsLeft: 3, scrollId: 'array_zhuxian',
    };
    foes[0].rage = 55;
    mark(foes[0], 'shield', foes[0].maxHp);
    const events = arm(state, 'art_break_array');
    const index = events.findIndex((e) => e.type === 'array_broken');
    expect(index).toBeGreaterThan(events.findIndex((e) => e.type === 'damage'));
    expect(foes[0].hp).toBeLessThan(foes[0].maxHp);
    expect(getShieldTotal(foes[0])).toBe(foes[0].maxHp);
    expect(events[index + 1]).toMatchObject({ type: 'rage', targetUid: foes[0].uid, delta: -25 });
    expect(getStatus(foes[0], 'burn')).toBeUndefined();
  });

  it('finishes a lethal first hit without a phase heal, extra hits, status or duplicate death', () => {
    const { state, allies: [hero], foes: [boss] } = fixture(['sun_wukong']);
    hero.rage = 100;
    Object.assign(boss, { isBoss: true, hp: 1, bossMaxPhases: 2 });
    const events = executeArenaRound(state);
    const damage = events.filter((event) => event.type === 'damage');
    expect(damage).toHaveLength(1);
    expect(damage[0]).toMatchObject({ effective: 1, hpAfter: 0, shieldAfter: 0, targetUid: boss.uid });
    expect(damage[0].amount).toBeGreaterThan(1);
    expect([hero.statsDealt, boss.statsTaken]).toEqual([1, 1]);
    expect(events.slice(events.indexOf(damage[0])).map((event) => event.type)).toEqual(['damage', 'death', 'battle_end']);
    expect(state.winner).toBe('player');
    expect(executeArenaRound(state)).toEqual([]);
  });

  it('emits the impact before each lethal intercept and surfaces the exact restored HP and shield', () => {
    for (const guardian of [true, false]) {
      const { state, allies: [hero] } = fixture(['sun_wukong'], { scrolls: ['guard_tishen'] });
      hero.hp = 1;
      if (guardian) arm(state, 'guard_tishen');
      const events = executeArenaRound(state);
      const impact = events.findIndex((e) => e.type === 'damage' && e.targetUid === hero.uid);
      expect(impact).toBeGreaterThan(-1);
      expect(events[impact]).toMatchObject({ effective: 1, hpAfter: 0 });
      expect(events[impact + 1]).toMatchObject(guardian
        ? { type: 'guardian_triggered', savedUid: hero.uid, savedHp: Math.round(hero.maxHp * 0.35) }
        : { type: 'death_intercept', targetUid: hero.uid, healAmount: Math.round(hero.maxHp * 0.50) });
      expect(hero.alive).toBe(true);
      expect(hero.passiveUsed).toBe(!guardian);
      if (guardian) {
        const shield = Math.round(hero.maxHp * 0.25);
        expect(events.find((event) => event.type === 'shield')).toMatchObject({ amount: shield, shieldAfter: shield });
        expect(state.cardShielding).toBe(shield);
      }
    }
  });

  it('stops multi-hit damage when a counter kills the attacker', () => {
    const { state, allies: [hero] } = fixture(['hou_yi'], { enemyId: 'zhu_bajie' });
    hero.hp = 1;
    hero.rage = 100;
    const events = executeArenaRound(state);
    const hits = events.filter((e) => e.type === 'damage');
    expect(hits).toHaveLength(2);
    expect(hits[1]).toMatchObject({ targetUid: hero.uid, isCounter: true, effective: 1 });
    expect(state.winner).toBe('enemy');
  });

  it('credits direct card damage separately even when a shield absorbs a hit and a later hit overkills', () => {
    const { state, allies, foes: [victim] } = fixture(['yang_jian', 'nezha'], { relics: ['jin_jiao_scissors'] });
    victim.hp = 1;
    mark(victim, 'shield', 1);
    const events = arm(state, 'jin_jiao_scissors');
    expect(events.find((e) => e.type === 'damage')).toMatchObject({
      sourceUid: 'treasure', effective: 1, hpAfter: 0, shieldAbsorbed: 1, shieldAfter: 0,
    });
    expect(events.at(-1)).toMatchObject({ type: 'battle_end', winner: 'player', report: { cardDamage: 2 } });
    expect(allies.map((u) => u.statsDealt)).toEqual([0, 0]);
    expect(victim.statsTaken).toBe(2);
  });

  it('records only actual shield and HP gains, and no borrowed personal damage passives', () => {
    const { state, allies: [hero] } = fixture(['pangu'], { relics: ['merit_golden_lotus'] });
    hero.hp -= 12;
    hero.statuses = [];
    const cap = hero.maxHp;
    mark(hero, 'shield', cap - 5);
    const events = arm(state, 'merit_golden_lotus');
    expect(events.find((e) => e.type === 'shield')).toMatchObject({ amount: 5, shieldAfter: cap });
    expect(state.cardHealing).toBe(12);
    expect(state.cardShielding).toBe(5);
    expect(getShieldTotal(hero)).toBe(cap);
  });
});

describe('Turn economy, status lifetimes and reactions', () => {
  it('lets a charged enemy declare an ultimate through the mill, but keeps its active drain tactical', () => {
    const { state, foes: [boss, normal] } = fixture(['nezha'], { relics: ['annihilation_mill'], enemies: 2 });
    boss.isBoss = true;
    boss.rage = 100;
    normal.rage = 99;
    for (const u of state.units) mark(u, 'stun', 1, 1);
    mark(boss, 'shield', 100, 3);
    executeArenaRound(state);
    expect(getShieldTotal(boss)).toBe(80);
    expect(normal.rage).toBe(89);
    expect(boss.rage).toBe(100);
    expect(boss.intent?.actionKind).toBe('ultimate');
    expect(TREASURES.annihilation_mill.passiveDesc).toContain('未满怒');
    state.spirit = 3;
    arm(state, 'annihilation_mill');
    expect(boss.rage).toBe(65);
  });

  it('carries a killing exclusive refund into the next planning phase instead of a spent phase', () => {
    const { state, allies: [hero], foes } = fixture(['yang_jian'], { enemies: 2 });
    foes[0].hp = 1;
    arm(state, hero.deityId);
    executeArenaRound(state);
    expect(foes[0].alive).toBe(false);
    expect(state.spirit).toBe(state.maxSpirit + 1);
    executeArenaRound(state);
    expect(state.spirit).toBe(state.maxSpirit);
  });

  it('shares the first paid refund between tri-path and bell while leaving zero-cost cards harmless', () => {
    const { state } = fixture(['sun_wukong'], {
      relics: ['chaos_bell', 'dinghai_pearls', 'merit_golden_lotus'], scrolls: ['art_spirit_breath'],
    });
    expect(state.resonance.pattern).toBe('1-1-1');
    arm(state, 'art_spirit_breath');
    expect(state.spirit).toBe(6);
    const events = arm(state, 'dinghai_pearls');
    expect(events.find((e) => e.type === 'card_played')).toMatchObject({ spiritLeft: 5 });
    arm(state, 'chaos_bell');
    expect(state.spirit).toBe(2);
    expect(state.roundTriggerCounts.spiritRefunded).toBe(1);
    executeArenaRound(state);
    arm(state, 'merit_golden_lotus');
    expect(state.spirit).toBe(3);
  });

  it('caps burn by each source at application, splits contribution and expires layers independently', () => {
    const { state, allies: [hero], foes: [target] } = fixture(['nezha'], { relics: ['feng_huo_banner'] });
    const cardDirect = arm(state, 'feng_huo_banner');
    const cardHP = cardDirect.filter((e) => e.type === 'damage').reduce((sum, e) => sum + e.effective!, 0);
    const first = executeArenaRound(state);
    const dot = first.find((e) => e.type === 'damage' && e.isDot)!;
    const layers = getStatus(target, 'burn')!.burnLayers!;
    expect(layers).toHaveLength(2);
    expect(dot).toMatchObject({ amount: layers.reduce((sum, layer) => sum + Math.round(layer.cap * 1.16), 0) });
    expect(state.cardDamage).toBe(cardHP + Math.round(layers[0].cap * 1.16));
    expect(hero.statsDealt + state.cardDamage!).toBe(target.statsTaken);
    const snapshot = first.find((e) => e.type === 'status' && e.kind === 'burn');
    expect(snapshot).toMatchObject({ statusesAfter: [expect.objectContaining({ stacks: 2, turns: 2 })] });
    executeArenaRound(state);
    const fresh = getStatus(target, 'burn')!;
    expect(fresh.stacks).toBe(1);
    expect(fresh.burnLayers?.[0]).toMatchObject({ sourceId: hero.uid, turns: 1 });
    mark(hero, 'stun');
    executeArenaRound(state);
    expect(getStatus(target, 'burn')).toBeUndefined();
    expect(snapshot).toMatchObject({ statusesAfter: [expect.objectContaining({ stacks: 2, turns: 2 })] });
  });

  it('directs the main bolt at the array anchor and keeps the stronger primary without duplicating splash', () => {
    const { state, allies: [hero], foes } = fixture(['yuanshi'], { enemies: 5 });
    hero.rage = 100;
    hero.crit = 0;
    foes[1].isBoss = true;
    state.enemyArray = {
      ...SECRET_SCROLLS.array_wuxing.arraySpec!, scrollId: 'array_wuxing', name: '五行造化阵',
      team: 'enemy', anchorUid: foes[2].uid, turnsLeft: 3,
    };
    for (const foe of foes) mark(foe, 'wet');
    const events = executeArenaRound(state);
    const cast = events.find((e) => e.type === 'cast');
    expect(cast).toMatchObject({ skillKind: 'ultimate', targetUids: [foes[2].uid, foes[1].uid, foes[3].uid, foes[4].uid, foes[0].uid] });
    const hits = events.filter((e) => e.type === 'damage').filter((e) => e.sourceUid === hero.uid);
    expect(hits.filter((e) => e.isReaction)).toHaveLength(5);
    const direct = hits.filter((e) => !e.isReaction);
    expect(direct).toHaveLength(5);
    expect(direct[0].amount / direct[4].amount).toBeCloseTo(3.95 / 3.22, 2);
  });

  it('allows only one reaction per attacker and target, but a single bolt can arc to another target', () => {
    for (const charged of [false, true]) {
      const { state, allies: [hero], foes } = fixture(['leizhenzi'], { enemies: 3 });
      hero.rage = charged ? 100 : 0;
      for (const foe of foes) mark(foe, 'wet');
      const events = executeArenaRound(state);
      const reactions = events.filter((e) => e.type === 'element_reaction');
      const bolts = events.filter((e) => e.type === 'damage' && e.isReaction && e.isTrue);
      expect(reactions).toHaveLength(charged ? 3 : 1);
      expect(bolts).toHaveLength(charged ? 3 : 2);
    }
    const fresh = fixture(['leizhenzi'], { enemies: 2 });
    expect(executeArenaRound(fresh.state).some((e) => e.type === 'damage' && e.isReaction)).toBe(false);
  });

  it('a multi-pearl cast earns one wealth stack and steals only the printed amount per hit', () => {
    const { state, allies: [hero], foes } = fixture(['zhao_gongming'], { enemies: 4 });
    hero.rage = 100;
    foes.forEach((foe) => { foe.rage = 85; mark(foe, 'stun'); });
    const events = executeArenaRound(state);
    expect(state.zhaoWealthStacks).toBe(1);
    expect(hero.rage).toBe(40);
    expect(events.filter((e) => e.type === 'rage' && e.delta === -10)).toHaveLength(4);
  });

  it('deduplicates edited legacy slots, predicts the same anchor and applies the 14% deployment ward', () => {
    const { state, allies } = fixture(['nezha', 'nezha', null, 'pangu', 'yunxiao'], {
      relics: ['dinghai_pearls', 'dinghai_pearls', 'luo_shu_hetu'], scrolls: ['array_bagua', 'array_bagua'],
    });
    expect(state.equippedTreasureIds).toEqual(['dinghai_pearls', 'luo_shu_hetu']);
    expect(state.resonance.pattern).toBe('none');
    expect(allies).toHaveLength(3);
    const all = [...state.hand, ...state.drawPile];
    expect(new Set(all.map((c) => c.sourceId)).size).toBe(all.length);
    const anchor = pickBestArrayAnchor(state, 'player', 'martial')!;
    expect(anchor.deityId).toBe('nezha');
    state.hand = all;
    state.drawPile = [];
    expect(previewCardPlay(state, all.find((c) => c.sourceId === 'array_bagua')!.uid).anchorUid).toBe(anchor.uid);
    arm(state, 'array_bagua');
    expect(state.playerArray).toMatchObject({ anchorUid: anchor.uid, turnsLeft: 4 });
    expect(getShieldTotal(anchor)).toBe(Math.round(anchor.maxHp * 0.14));
  });
});

describe('Displayed values and their combat sources', () => {
  it.each(ALL_TREASURE_IDS)('%s 的出牌预览同时标明受益队友和被攻击敌人', id => {
    const {state, allies}=fixture(['nezha','baize','nuwa'], { relics:[id], enemies:6 });
    allies[1].hp=0;
    allies[1].alive=false;
    allies[0].hp--;
    allies[2].hp--;
    mark(allies[0],'atk_down',.2);
    mark(allies[2],'atk_down',.2);
    const preview=previewCardPlay(state,state.hand.find(c=>c.sourceId===id)!.uid);
    const events=arm(state,id);
    const seen=new Set(events.flatMap(e=>{
      if ((e.type==='status'||e.type==='heal'||e.type==='shield'||e.type==='rage') && allies.some(a=>a.uid===e.targetUid)) {
        return [e.targetUid];
      }
      return [];
    }));
    expect(new Set(preview.beneficiaryUids)).toEqual(seen);
    const cast=events.find(e=>e.type==='treasure_cast')!;
    const attack=events.filter(e=>e.type==='damage');
    if (attack.length) expect(cast.targetUids).toEqual(preview.targetUids);
    if (id==='jade_disc_fate') {
      expect(TREASURES[id].activeDesc).toContain('持续2轮');
      expect(getStatus(allies[0],'shield')?.turns).toBe(2);
      expect(getStatus(allies[0],'def_up')?.turns).toBe(1);
    }
  });

  it('retains the distinct axe silhouettes on fallback portraits', () => {
    expect(DEITIES.xingtian.signatureProp).toBe('prop_xingtian_axe');
    expect(DEITIES.pangu.signatureProp).toBe('prop_pangu_axe');
  });

  it('quotes each empowered guardian consistently on the card and in the armed slot, including caps', () => {
    for (const [id, expected] of [
      ['guard_dinghai', '80%'], ['guard_jinguang', '33.75%'], ['guard_qimen', '114.75%'],
      ['guard_qingxin', '8%'], ['guard_tishen', '45%'],
    ]) {
      const { state } = fixture(['nezha'], { relics: ['taiji_scroll'], scrolls: [id] });
      const details = getGuardianDetails(state, id)!;
      expect(details.desc).toContain(expected);
      expect([...state.hand, ...state.drawPile].find((c) => c.sourceId === id)?.desc).toEqual(details.desc);
      arm(state, id);
      expect(state.playerGuardian?.effectDesc).toEqual(details.effectDesc);
      expect(state.playerGuardian?.bossFallbackDesc).toEqual(details.bossFallbackDesc);
    }
    const { state } = fixture(['nezha'], { relics: ['taiji_scroll'], treasureLevel: 20, refine: 5 });
    expect(getGuardianDetails(state, 'guard_dinghai')!.desc).toContain('80%');
    expect(getGuardianDetails(fixture(['nezha']).state, 'guard_dinghai')!.desc).toContain('60%');
  });

  it('shows the equipped Hetu bonus on cards and active formations without gifting it to the opponent', () => {
    const { state, allies: [hero] } = fixture(['yunxiao'], { relics: ['luo_shu_hetu'], scrolls: ['array_zhuxian'] });
    const info = getFormationDetails(state, 'array_zhuxian')!;
    expect(info.desc).toContain('32.5%');
    expect(info.anchorBonusDesc).toContain('14%');
    expect(info.teamBonusDesc).toContain('45%');
    expect(info.teamBonusDesc).toContain('6次');
    expect(info.duration).toBe(4);
    expect([...state.hand, ...state.drawPile].find((c) => c.sourceId === 'array_zhuxian')?.desc).toEqual(info.desc);
    arm(state, 'array_zhuxian');
    expect(state.playerArray?.anchorBonusDesc).toBe(info.anchorBonusDesc);
    expect(getEffectiveAtk(state, hero)).toEqual(Math.round(hero.atk * 1.325));
    const enemy = getFormationDetails(state, 'array_zhuxian', 'enemy')!;
    expect(enemy.duration).toBe(3);
    expect(enemy.teamBonusDesc).toContain('25%');
    expect(enemy.anchorBonusDesc).not.toContain('护盾');
    expect(getFormationDetails(state, 'array_liangyi', 'enemy')!.teamBonusDesc).toContain('护盾');
    expect(getFormationDetails(state, 'array_bagua', 'enemy')!.anchorBonusDesc).not.toContain('嘲讽');
    expect(getFormationDetails(state, 'array_wuxing', 'enemy')!.backlashDesc).toMatch(/^敌方.*至多25点怒气/);
    expect(getFormationDetails(state, 'array_wuxing', 'player')!.backlashDesc).toMatch(/^我方.*至多25点怒气/);
  });

  it('keeps five distinct formation plates from card inspection through battlefield deployment', () => {
    const arrays = Object.values(SECRET_SCROLLS).filter((s) => s.arraySpec);
    expect(new Set(arrays.map((s) => s.propId)).size).toBe(5);
    for (const s of arrays) {
      expect(s.propId).toBe(s.arraySpec!.propId);
      const { state } = fixture(['nezha'], { scrolls: [s.id] });
      arm(state, s.id);
      expect(state.playerArray?.propId).toBe(s.propId);
    }
  });

  it('updates the real hand at the actual level, separating scalable and fixed coefficients with identical values', () => {
    const { state } = fixture(['xingtian', 'yuanshi'], { relics: ['taiji_scroll'], treasureLevel: 20, refine: 5, skill: 5 });
    const hand = [...state.hand, ...state.drawPile];
    const desc = (id: string) => hand.find((c) => c.sourceId === id)!.desc;
    expect(desc('xingtian')).toContain('气血上限29.04%的护盾');
    expect(desc('xingtian')).toContain('22%攻击加成');
    expect(desc('yuanshi')).toContain('283.8%雷伤');
    expect(desc('yuanshi')).toContain('204.6%雷伤');
    expect(desc('taiji_scroll')).toContain('恢复34.02%气血');
    expect(desc('taiji_scroll')).toContain('气血上限34.02%的护盾');
    expect(desc('taiji_scroll')).toContain('减伤18%');
  });

  it('uses each actual level-scaled ATK ratio for party healing/shielding and maximum HP for personal effects', () => {
    const { state, allies: [hero, ally] } = fixture(['pangu', 'zhu_bajie'], { skill: 4 });
    hero.rage = 100;
    const before = getShieldTotal(hero);
    const expected = Math.round(getEffectiveAtk(state, hero) * 2.45 * getSkillMultiplier(4));
    const events = executeArenaRound(state);
    expect(events.filter((e) => e.type === 'shield' && e.sourceUid === hero.uid)).toMatchObject([
      { amount: expected, shieldAfter: before + expected },
      { amount: expected, targetUid: ally.uid },
    ]);
    const other = fixture(['zhu_bajie'], { skill: 4 });
    const own = other.allies[0];
    const shield = executeArenaRound(other.state).find((e) => e.type === 'shield');
    expect(shield).toMatchObject({ amount: Math.round(own.maxHp * 0.12 * getSkillMultiplier(4)) });
  });

  it('keeps printed percentages, control chances and drain amounts in sync for the full playable set', () => {
    for (const id of PLAYABLE_DEITY_IDS) {
      const d = DEITIES[id];
      for (const skill of [d.basic, d.ultimate, d.exclusive.skill]) {
        const printed = [...skill.desc.matchAll(/(\d+(?:\.\d+)?)%/gu)].map((match) => Number(match[1]));
        const statuses = [...(skill.statuses ?? []), ...(skill.allyStatuses ?? [])];
        const leveled = getSkillDescription(skill, 5);
        expect(leveled, skill.id).not.toMatch(/[{}]|NaN/);
        for (const ratio of [skill.power, skill.secondaryPower, skill.healRatio, skill.shieldRatio,
          skill.selfHealMaxHpRatio, skill.selfShieldMaxHpRatio]) {
          if (ratio) expect(leveled, skill.id).toContain(Math.round(10000 * ratio * getSkillMultiplier(5)) / 100 + '%');
        }
        for (const value of [skill.power, skill.secondaryPower, skill.healRatio, skill.shieldRatio, skill.selfShieldMaxHpRatio,
          skill.selfHealMaxHpRatio, skill.executeThreshold, skill.lifesteal, skill.bonusPerStatus?.mult,
          ...statuses.map((s) => s.chance).filter((chance) => chance !== 1)]) {
          if (value) expect(printed, skill.id).toContain(Math.round(value * 100));
        }
        if (skill.rageDrain) expect(skill.desc, skill.id).toContain(skill.rageDrain + '点怒气');
        if (skill.rageGrant) expect(skill.desc, skill.id).toContain(skill.rageGrant + '点怒气');
        if (skill.shieldRatio) {
          const amt = Math.round(100 * skill.shieldRatio) + '%';
          expect(skill.desc, skill.id).toMatch(new RegExp('(攻击力' + amt + '|' + amt + '攻击力)的护盾'));
        }
      }
    }
  });

  it('covers each active treasure and correctly labels capped combat benefits', () => {
    for (const id of ALL_TREASURE_IDS) {
      const t = TREASURES[id];
      const a = t.active;
      expect(formatTreasurePassiveValue(t, 20, 5).length).toBeGreaterThan(1);
      const active = getTreasureActiveDescription(t, 20, 5);
      expect(active, id).not.toMatch(/[{}]|NaN/);
      for (const value of [a.power, a.shieldMaxHpRatio, a.healMaxHpRatio]) {
        if (value) expect(t.activeDesc, id).toContain(Math.round(100 * value) + '%');
        if (value) expect(active, id).toContain(Math.round(10000 * value * getTreasureActiveMultiplier(20, 5)) / 100 + '%');
      }
      if (a.power) expect(a.element, id).toBeTruthy();
    }
    expect(getTreasurePassiveValue(TREASURES.shi_shen_spear, 20, 5)).toBe(0.36);
    expect(getTreasurePassiveValue(TREASURES.merit_golden_lotus, 20, 5)).toBe(0.32);
    expect(formatTreasurePassiveValue(TREASURES.chaos_bell, 20, 5)).toBe('返还 1 灵力');
  });
});
