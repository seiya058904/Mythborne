import { describe, expect, it } from 'vitest';
import { deityAspect } from '../../data/apotheosis';
import { AWAKENING_GIFTS, BOSS_DRAIN_LIMIT, CHAMPIONS } from '../../data/ascendantSkills';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { awakeningGift, DEITIES, PLAYABLE_DEITY_IDS, getSkillDescription } from '../../data/deities';
import type { BattleEvent, BattleState, BattleUnit, StatusKind } from '../../types';
import { createBattleState, executeArenaRound, getEffectiveAtk, getShieldTotal, getStatus, planAutoTurn, playCard, previewCardPlay } from '../battleEngine';
import { createFreshSave } from '../saveManager';
import { searchTurn } from '../autoPlanner';
import { absorb, bank, creditBoost, DUEL, LINK } from '../battleLinks';

type EventOf<T extends BattleEvent['type']> = Extract<BattleEvent, { type: T }>;
function eventsOf<T extends BattleEvent['type']>(events: BattleEvent[], type: T) {
  return events.filter((event): event is EventOf<T> => event.type === type);
}

function stage(ids: (string | null)[], slots = [3], options: {
  basic?: boolean; relics?: string[]; scrolls?: string[]; enemy?: string;
} = {}) {
  const save = createFreshSave(0);
  save.formation = [null, null, null, null, null, null];
  for (const [slot, id] of ids.entries()) if (id) {
    save.formation[slot] = id;
    save.roster[id] = { id, level: 30, skillLv: 4, realm: 3, stars: 4, awakened: !options.basic };
  }
  save.equippedTreasures = [null, null, null];
  for (const [slot,id] of (options.relics ?? []).entries()) save.equippedTreasures[slot] = id;
  for (const id of save.equippedTreasures) if (id) save.treasures[id] = { id, level: 1, refine: 1 };
  save.deckScrolls = options.scrolls ?? [];
  // High-health practice enemies keep the full cast observable. No internal
  // combat helpers are mocked: cards, intents and deaths use the game queue.
  const enemies = slots.map(slot => ({
    deityId: options.enemy ?? 'enemy_yaksha', level: 1, slot, hpMult: 180, atkMult: .5,
  }));
  const {state, events: entry} = createBattleState({...CAMPAIGN_STAGES[0], enemies}, save, 74255);
  const allies = state.units.filter(u => u.team === 'player');
  const foes = state.units.filter(u => u.team === 'enemy');
  for (const u of state.units) u.crit = 0;
  allies[0].spd = 900;
  const hero = allies[0];
  return {state, entry, hero, allies, foes};
}

function add(unit: BattleUnit, kind: StatusKind, value = 1, turns = 2) {
  unit.statuses.push({id: kind, kind, turns, stacks: 1, value, sourceId: 'fixture'});
}

function draw(state: BattleState, id: string) {
  const cards = [...state.hand, ...state.drawPile];
  const card = cards.find(c => c.sourceId === id)!;
  expect(card, id).toBeDefined();
  state.hand = [card];
  state.drawPile = cards.filter(c => c !== card);
  return card;
}

function arm(state: BattleState, id: string) {
  const card = draw(state, id);
  const preview = previewCardPlay(state, card.uid);
  const result = playCard(state, card.uid);
  expect(result.ok, result.reason).toBe(true);
  return {preview, events: result.events};
}

function action(state: BattleState, hero: BattleUnit, kind: 'basic' | 'ultimate' | 'exclusive' = 'ultimate') {
  if (kind === 'ultimate') hero.rage = 100;
  if (kind === 'exclusive') arm(state, hero.deityId);
  const events = executeArenaRound(state);
  const start = events.findIndex(e => e.type === 'cast' && e.casterUid === hero.uid);
  expect(start, hero.deityId).toBeGreaterThanOrEqual(0);
  const cast = events[start] as EventOf<'cast'>;
  expect(cast.skillKind).toBe(kind);
  const end = events.findIndex((e,i) => i > start && (e.type === 'cast' || e.type === 'action_cancelled' || e.type === 'round_start'));
  const slice = events.slice(start, end < 0 ? undefined : end);
  const damage = eventsOf(slice, 'damage');
  return {events, cast, slice, damage, direct: damage.filter(e => !(e.isReaction || e.isCounter || e.isDot)),
    bonus: damage.filter(e => e.isReaction), status: eventsOf(slice, 'status'), rage: eventsOf(slice, 'rage')};
}

describe('借风火引与净衣戒印',()=>{
  it('spends one wind and one fuse across a three-hit cast, then keeps the capped layers for round end',()=>{
    const {state,hero,allies:[,child,monkey,mother],foes:[front,back]} =
      stage(['tieshan','hong_haier','sun_wukong','nuwa'],[3,0],{basic:true});
    front.isBoss=true;
    child.spd=800;
    monkey.spd=700;
    monkey.rage=100;
    monkey.atk=child.atk+100;
    mother.atk=monkey.atk*3;
    const {events}=action(state,hero,'basic');
    const statuses=eventsOf(events,'status');
    expect(statuses.filter(e=>e.kind==='tailwind'&&e.applied).map(e=>e.targetUid)).toEqual([monkey.uid]);
    expect(statuses.filter(e=>e.label==='借风·引火')).toHaveLength(1);
    const detonations=statuses.filter(e=>e.label==='火引·燎原');
    expect(detonations).toHaveLength(1);
    expect(detonations[0].statusesAfter?.some(s=>s.kind==='kindling')).toBe(false);
    expect(getStatus(back,'burn')?.sourceId).toBe(monkey.uid);
    const burn=getStatus(front,'burn')!;
    expect(burn.turns).toBe(1);
    expect(burn.burnLayers?.map(l=>l.sourceId)).toEqual([child.uid,monkey.uid]);
    const ticks=eventsOf(events,'damage').filter(e=>e.isDot&&e.targetUid===front.uid);
    expect(ticks).toHaveLength(2);
    expect(ticks[0].bonusLabel).toBe('燎原');
    expect(ticks[0].effective).toBe(ticks[1].effective);
    expect(ticks[0].effective).toBe(burn.burnLayers!.reduce((v,l)=>v+l.cap,0));
    expect(mother.statsDealt).toBe(0);
    const direct=eventsOf(events,'damage').filter(e=>e.sourceUid===child.uid&&!e.isDot);
    expect(child.statsDealt).toBe(direct.reduce((s,e)=>s+e.effective!,0)+2*burn.burnLayers![0].cap);
  });
  it('marks every burning enemy for another caster and refreshes instead of detonating its own mark',()=>{
    const {state,hero,foes}=stage(['hong_haier'],[3,4,0],{basic:true});
    for (let i=0;i<2;i++) {
      const {status,damage}=action(state,hero);
      expect(status.filter(e=>e.kind==='kindling'&&e.applied)).toHaveLength(3);
      expect(damage.some(e=>e.bonusLabel==='燎原')).toBe(false);
      for(const foe of foes) {
        expect(foe.statuses.filter(s=>s.kind==='kindling')).toHaveLength(1);
        expect(getStatus(foe,'kindling')).toMatchObject({turns:1,sourceId:hero.uid,stacks:1});
      }
    }
  });
  it('respects immunity and lets an isolated fan wielder use her own wind on the next attack',()=>{
    const {state,hero,foes:[lotus]}=stage(['tieshan','nuwa'],[3],{basic:true,enemy:'nezha'});
    const first=action(state,hero,'basic');
    expect(first.status.find(e=>e.kind==='tailwind')?.targetUid).toBe(hero.uid);
    expect(first.status.some(e=>e.label==='借风·引火')).toBe(false);
    const second=action(state,hero,'basic');
    expect(second.status.filter(e=>e.label==='借风·引火')).toHaveLength(1);
    expect(getStatus(lotus,'burn')).toBeUndefined();
  });
  it('protects full-health recipients too and lets the next ally collect a mark on the following turn',()=>{
    const {state,hero,allies:[,archer],foes:[foe]}=stage(['tang_sanzang','hou_yi'],[3],{basic:true,enemy:'hong_haier'});
    const first=action(state,hero);
    expect(first.status.filter(e=>e.kind==='sutra'&&e.applied)).toHaveLength(2);
    const wards=eventsOf(first.events,'status').filter(e=>e.label==='净衣·化厄');
    expect(wards).toHaveLength(1);
    expect(getStatus(foe,'penance')?.turns).toBe(1);
    expect(getStatus(hero,'kindling')??getStatus(archer,'kindling')).toBeUndefined();
    expect(getStatus(hero,'burn')??getStatus(archer,'burn')).toBeUndefined();
    add(foe,'atk_up',.2);
    foe.rage=50;
    archer.rage=100;
    const second=action(state,archer);
    expect(second.status.filter(e=>e.label==='戒印·夺气')).toHaveLength(1);
    expect(second.status.filter(e=>e.label==='驱散×1')).toHaveLength(1);
    expect(second.rage.filter(e=>e.delta===25&&e.targetUid===archer.uid)).toHaveLength(1);
    expect(second.rage.filter(e=>e.delta===-25&&e.targetUid===foe.uid)).toHaveLength(1);
  });
  it('never bounces a penance across opposing wards and preserves the opposing ward for the next debuff',()=>{
    const {state,hero,foes:[foe]}=stage(['hong_haier'],[3],{basic:true});
    add(hero,'sutra');
    add(foe,'sutra');
    const {status}=action(state,hero,'basic');
    expect(status.filter(e=>e.label==='净衣·化厄')).toHaveLength(1);
    const returned=status.find(e=>e.kind==='penance'&&e.applied)!;
    expect(returned.targetUid).toBe(hero.uid);
    expect(returned.statusesAfter?.some(s=>s.kind==='sutra')).toBe(true);
    expect(getStatus(foe,'burn')).toBeUndefined();
    expect(getStatus(foe,'kindling')).toBeUndefined();
  });
  it('cleanses both new marks, granting only one ward to each actually cleansed ally',()=>{
    const {state,hero,allies:[,friend]}=stage(['sha_wujing','hou_yi'],[3],{basic:true});
    add(friend,'kindling');
    add(friend,'penance',25);
    const {status}=action(state,hero,'ultimate');
    expect(status.find(e=>e.label==='净化×2')?.targetUid).toBe(friend.uid);
    expect(status.filter(e=>e.kind==='sutra'&&e.applied).map(e=>e.targetUid)).toEqual([friend.uid]);
    expect(getStatus(friend,'kindling')??getStatus(friend,'penance')).toBeUndefined();
  });
  it('limits the river shield to one cleanse per ally and still grants the ward',()=>{
    const {state,hero,allies:[,friend]}=stage(['sha_wujing','hou_yi'],[3],{basic:true});
    add(friend,'kindling');
    add(friend,'penance',25);
    const {status}=action(state,hero,'exclusive');
    expect(status.find(e=>e.label==='净化×1')?.targetUid).toBe(friend.uid);
    expect(status.filter(e=>e.kind==='sutra'&&e.applied).map(e=>e.targetUid)).toEqual([friend.uid]);
  });
  it('purges both new buffs before the first attack can use them',()=>{
    const {state,hero,foes:[foe]}=stage(['tieshan'],[3],{basic:true});
    add(foe,'tailwind');
    add(foe,'sutra');
    const {status,events}=action(state,hero);
    expect(status.find(e=>e.label==='驱散×2')?.targetUid).toBe(foe.uid);
    expect(eventsOf(events,'status').some(e=>e.label==='净衣·化厄'||e.label==='借风·引火')).toBe(false);
    expect(getStatus(foe,'atk_down')).toBeDefined();
  });
  it('limits theft to actual rage and the remaining boss budget, clamping overflow',()=>{
    const {state,hero,foes:[boss]}=stage(['tang_sanzang'],[3],{basic:true});
    boss.isBoss=true;
    boss.rage=100;
    add(boss,'penance',25);
    hero.rage=97;
    const {rage}=action(state,hero,'exclusive');
    expect(rage.filter(e=>e.targetUid===boss.uid&&e.delta<0).map(e=>e.delta)).toEqual([-35,-15]);
    expect(rage.filter(e=>e.targetUid===hero.uid).map(e=>e.delta)).toEqual([3]);
  });
});

describe('V7 • Independent triggers, seed 74255',()=>{
  it.each([true,false])('Wenzhong conducts through all six targets after Leizhenzi area=%s',area=>{
    const {state,allies:[water,first,second]}=stage(['yunxiao','leizhenzi','wen_zhong'],[0,1,2,3,4,5],{basic:true});
    water.rage=second.rage=100;
    first.spd=700;second.spd=500;first.rage=area?100:0;
    const reactions=eventsOf(executeArenaRound(state),'element_reaction');
    expect(reactions.filter(e=>e.sourceUid===second.uid&&e.kind==='electro_charge')).toHaveLength(6);
  });
  it.each([true,false])('a dry cleanse never spends the later lightning relay, wood first=%s',wood=>{
    const {state,allies:[water,wind,bolt]}=stage(['yunxiao','tieshan','leizhenzi'],[0],{basic:true});
    water.rage=100;wind.spd=wood?700:300;bolt.spd=500;
    const events=executeArenaRound(state);
    expect(eventsOf(events,'rage').filter(e=>e.targetUid===water.uid&&e.delta===12)).toHaveLength(1);
  });
  it('a dozen sword hits leave room for both relics without triggering each other',()=>{
    const {state,hero}=stage(['tongtian'],[0,1,2,3,4,5],{relics:['xuanyuan_sword','pangu_banner']});
    hero.crit=1;hero.rage=100;
    const events=executeArenaRound(state);
    const procs=eventsOf(events,'treasure_passive');
    expect(procs.filter(p=>p.treasureId==='xuanyuan_sword')).toHaveLength(6);
    expect(procs.filter(p=>p.treasureId==='pangu_banner')).toHaveLength(1);
    expect(eventsOf(events,'damage').filter(e=>e.sourceUid===hero.uid&&!e.isReaction)).toHaveLength(12);
  });
  it('Laojun grants permanent capacity once, before the group heal',()=>{
    const {state,hero,allies:[,friend]}=stage(['laojun','sun_wukong']);
    const cap=friend.maxHp;
    const {slice}=action(state,hero);
    const newCap=cap+Math.round(cap*.26);
    expect(friend.maxHp).toBe(newCap);
    expect(friend.hp).toBeGreaterThan(cap);
    const growth=slice.findIndex(e=>e.type==='status'&&e.targetUid===friend.uid&&e.maxHpAfter===newCap);
    expect(growth).toBeGreaterThanOrEqual(0);
    expect(slice.findIndex(e=>e.type==='heal'&&e.targetUid===friend.uid)).toBeGreaterThan(growth);
    action(state,hero);
    expect(friend.maxHp).toBe(newCap);
  });
});

describe('契约、斗痕与战场贡献',()=>{
  it('caps combined drains, converts boss seals once and credits interruptions only on commitment',()=>{
    const {state,hero,allies:[,monk],foes:[boss]}=stage(['yang_jian','tang_sanzang']);
    boss.isBoss=true;
    boss.intent!.actionKind='ultimate';
    boss.rage=100;
    monk.spd=800;
    arm(state,monk.deityId);
    const {events}=action(state,hero);
    const losses=eventsOf(events,'rage').filter(e=>e.targetUid===boss.uid&&e.delta<0);
    expect(losses.reduce((n,e)=>n-e.delta,0)).toBe(BOSS_DRAIN_LIMIT);
    expect(eventsOf(events,'status').filter(e=>e.pulse?.kind==='interrupt')).toHaveLength(1);
    expect(eventsOf(events,'cast').find(e=>e.casterUid===boss.uid)?.skillKind).toBe('basic');
    expect(getStatus(boss,'seal')).toBeUndefined();
    expect(getStatus(boss,'atk_down')?.sources?.map(p=>p.value).sort()).toEqual([.2,.24]);
    expect(getStatus(boss,'atk_down')?.value).toBeCloseTo(.44);
    expect(hero.statsControl).toBe(2);
    expect(monk.statsControl).toBe(1);
  });
  it('selects an attacker once, sustains the bond, and returns rage only at full health threshold',()=>{
    const {state,hero,entry,allies:[,mother,other]}=stage(['sun_wukong',null,null,'nuwa','tang_sanzang']);
    const open=eventsOf(entry,'status').find(e=>e.pulse?.kind==='bind')!;
    expect(open.targetUid).toBe(hero.uid);
    expect(getStatus(other,'heartlink')).toBeUndefined();
    const turn=action(state,hero,'basic');
    expect(getStatus(hero,'heartlink')?.stacks).toBe(2);
    expect(open.statusesAfter?.find(s=>s.kind==='heartlink')?.stacks).toBe(1);
    expect(eventsOf(turn.events,'cast').find(e=>e.casterUid===mother.uid)?.wardUid).toBe(hero.uid);
    hero.rage=0;
    const next=action(state,hero,'basic');
    expect(getStatus(hero,'heartlink')?.stacks).toBe(LINK.max);
    expect(eventsOf(next.events,'rage').some(e=>e.targetUid===hero.uid&&e.delta===LINK.rage)).toBe(true);
    expect(mother.statsDealt).toBe(0);
    expect(mother.statsAssist).toBeGreaterThan(0);
  });
  it('trades two layers for exactly one crisis response and never mistakes it for a resurrection',()=>{
    const {state,hero,allies:[,mother],foes}=stage(['sun_wukong',null,null,'nuwa']);
    getStatus(hero,'heartlink')!.stacks=3;
    hero.hp=Math.floor(hero.maxHp*.26);
    add(mother,'stun');
    foes[0].atk=300;
    const {events}=action(state,hero,'basic');
    const rescue=eventsOf(events,'status').filter(e=>e.pulse?.kind==='rescue');
    expect(rescue).toHaveLength(1);
    expect(rescue[0].statusesAfter?.find(s=>s.kind==='heartlink')?.stacks).toBe(1);
    const heal=eventsOf(events,'heal').find(e=>e.sourceUid===mother.uid);
    expect(heal?.amount).toBe(Math.round(hero.maxHp*LINK.rescue));
    expect(heal?.revive).toBeFalsy();
    expect(events.indexOf(heal!)).toBeGreaterThan(events.indexOf(rescue[0]));
    const afterHeal=events.slice(events.indexOf(heal!)+1);
    expect(eventsOf(afterHeal,'rage').filter(e=>e.targetUid===hero.uid && e.delta===LINK.rescueRage)).toHaveLength(1);
    expect(eventsOf(events,'status').some(e=>e.targetUid===hero.uid && e.pulse?.kind==='gather')).toBe(true);
  });
  it('commits one full contract to all three strikes, including transfers, without inserting another action',()=>{
    const {state,hero,allies:[,mother],foes}=stage(['sun_wukong',null,null,'nuwa'],[3,4]);
    getStatus(hero,'heartlink')!.stacks=LINK.max;
    bank(mother,hero,[]);
    for (const foe of foes) add(foe,'shield',50000);
    foes[1].hp=1;
    const {direct,status,events}=action(state,hero);
    expect(direct).toHaveLength(3);
    expect(new Set(direct.map(e=>e.targetUid)).size).toBe(2);
    expect(direct.every(e=>e.shieldAbsorbed===0 && e.effective!>0)).toBe(true);
    const payment=status.filter(e=>e.label==='补天·破界');
    expect(payment).toHaveLength(1);
    expect(payment[0].statusesAfter?.find(s=>s.kind==='heartlink')?.stacks).toBe(1);
    expect(eventsOf(events,'cast').filter(e=>e.casterUid===hero.uid)).toHaveLength(1);
    expect(mother.statsDealt).toBe(0);
    expect(mother.statsAssist).toBeGreaterThan(0);
  });
  it('replaces the bond multiplier on a reserved cast and keeps the ordinary bonus without either prerequisite',()=>{
    const hit=(stacks:number, reserved:boolean, awakened:boolean)=>{
      const {state,hero,allies:[,mother]}=stage(['sun_wukong',null,null,'nuwa']);
      mother.awakened=awakened;
      getStatus(hero,'heartlink')!.stacks=stacks;
      if (reserved) bank(mother,hero,[]);
      const {preview}=arm(state,hero.deityId);
      const enabled=reserved && awakened && stacks===LINK.max;
      expect(preview.summaryText.includes('满契穿盾')).toBe(enabled);
      const events=executeArenaRound(state);
      expect(eventsOf(events,'status').some(e=>e.label==='补天·破界')).toBe(enabled);
      return eventsOf(events,'damage').find(e=>e.sourceUid===hero.uid)!.amount;
    };
    const ready=hit(3,true,true);
    expect(ready/hit(3,true,false)).toBeCloseTo((1+LINK.release)/(1+3*LINK.bonus),2);
    expect(ready/hit(2,true,true)).toBeCloseTo((1+LINK.release)/(1+2*LINK.bonus),2);
    hit(3,false,true);
  });
  it('does not spend a reserve or contract on a cancelled attack',()=>{
    const {state,hero,allies:[,mother]}=stage(['sun_wukong',null,null,'nuwa']);
    getStatus(hero,'heartlink')!.stacks=3;
    bank(mother,hero,[]);
    hero.rage=100;
    add(hero,'stun',1,1);
    const events=executeArenaRound(state);
    expect(eventsOf(events,'action_cancelled').some(e=>e.uid===hero.uid)).toBe(true);
    expect(eventsOf(events,'status').some(e=>e.label==='补天·破界')).toBe(false);
    expect(getStatus(hero,'heartlink')?.stacks).toBe(3);
    expect(getStatus(hero,'reserve')).toBeDefined();
    expect(eventsOf(events,'status').some(e=>e.pulse?.kind==='vow')).toBe(false);
  });
  it('悟空先按上限燃血一次，再按缺血增伤，低血仍可出棒',()=>{
    const hit=(hp:number,kind:'basic'|'ultimate')=>{
      const {state,hero}=stage(['sun_wukong']);
      hero.maxHp=10000;
      hero.hp=hp;
      const {direct,cast}=action(state,hero,kind);
      expect(cast.fuel).toBe(kind==='ultimate'&&hp>2000 ? 2000 : undefined);
      return direct[0].amount;
    };
    expect(hit(5000,'basic')/hit(10000,'basic')).toBeCloseTo(2.25,2);
    const fromFull=hit(10000,'ultimate');
    expect(hit(7000,'ultimate')/fromFull).toBeCloseTo(2.25/1.5,2);
    expect(hit(2000,'ultimate')/fromFull).toBeCloseTo(3/1.5,2);
    expect(hit(2001,'ultimate')/fromFull).toBeCloseTo(3.49975/1.5,2);
  });
  it('pays once, then marks each surviving foe after contact, without triggering its own death save',()=>{
    const {state,hero,foes}=stage(['sun_wukong']);
    const price=Math.round(DUEL.price*hero.maxHp);
    const {direct,status,cast}=action(state,hero);
    expect(cast.fuel).toBe(price);
    expect(status.find(e=>e.pulse?.kind==='vow')?.hpAfter).toBe(hero.maxHp-price);
    expect(status.filter(e=>e.kind==='duel'&&e.applied).map(e=>e.pulse?.level)).toEqual([1,2,3]);
    expect(direct[1].amount/direct[0].amount).toBeGreaterThan(1.1);
    expect(direct[2].amount/direct[0].amount).toBeGreaterThan(1.2);
    const foeDef = foes[0].def;
    expect(direct[1].amount/direct[0].amount).toBeCloseTo(1.42*(260+foeDef)/(260+foeDef*.70), 2);
    expect(direct[2].amount/direct[0].amount).toBeCloseTo(1.84*(260+foeDef)/(260+foeDef*.40), 2);
    hero.hp=price;
    const second=action(state,hero);
    expect(second.cast.fuel).toBeUndefined();
    expect(second.status.filter(e=>e.pulse?.kind==='pursuit')).toHaveLength(2);
    expect(getStatus(foes[0],'duel')?.stacks).toBe(DUEL.max);
    expect(hero.passiveUsed).toBe(false);
  });
  it('retains a capped reserve on cancellation, spends it only once on a legal attack',()=>{
    const {state,hero,allies:[,friend]}=stage(['hou_yi','jiang_ziya']);
    const store:BattleEvent[]=[];
    for(let i=0;i<6;i++)bank(friend,hero,store);
    expect(store).toHaveLength(3);
    add(hero,'stun',1,1);
    hero.rage=100;
    const skipped=executeArenaRound(state);
    expect(eventsOf(skipped,'action_cancelled')).toHaveLength(1);
    expect(getStatus(hero,'reserve')?.stacks).toBe(3);
    const {status}=action(state,hero);
    expect(status.filter(e=>e.pulse?.kind==='release')).toHaveLength(1);
    expect(getStatus(hero,'reserve')).toBeUndefined();
    expect(friend.statsAssist).toBeGreaterThan(0);
  });
  it('attributes consumed shield in order, preserving the queued snapshot and excluding overkill',()=>{
    const {state,hero,allies:[,mother]}=stage(['pangu','nuwa']);
    const shield=getStatus(hero,'shield')!;
    const original=shield.value;
    const shared=Math.round(hero.maxHp*.05);
    expect(getStatus(mother,'shield')?.shares).toContainEqual({sourceId:hero.uid,amount:shared,turns:2});
    const fromMother=original-(hero.statsShielded-shared);
    shield.shares=[...shield.shares!,{sourceId:mother.uid,amount:40}];
    shield.value+=40;
    const frozen=shield.shares;
    absorb(state,shield,original+15);
    expect(frozen.at(-1)?.amount).toBe(40);
    expect(shield.shares).toEqual([{sourceId:mother.uid,amount:25}]);
    expect(hero.statsGuarded).toBe(hero.statsShielded-shared);
    expect(hero.statsGuarded).toBe(original-fromMother); // Nuwa also converts overheal when paired with Pangu.
    expect(mother.statsGuarded).toBe(15+fromMother);
    const boost=[{sourceId:mother.uid,factor:1.2}];
    creditBoost(state,boost,120,10,0,1,10);
    expect(mother.statsAssist??0).toBe(0);
    creditBoost(state,boost,120,115,0,1,115);
    expect(mother.statsAssist).toBe(15);
  });
  it('rewards only the first allied water primer for a multi-hit reaction',()=>{
    const {state,hero,allies:[,setter],foes}=stage(['wen_zhong','ao_bing']);
    add(foes[0],'wet');
    getStatus(foes[0],'wet')!.sourceId=setter.uid;
    const {status,rage}=action(state,hero);
    expect(status.filter(e=>e.pulse?.kind==='relay'&&e.targetUid===setter.uid)).toHaveLength(1);
    expect(rage.filter(e=>e.targetUid===setter.uid&&e.delta===12).length).toBeGreaterThanOrEqual(1);
  });
});

describe('Two forms, one public combat queue', () => {
  it('defines exactly the playable gifts and independent champion identities', () => {
    expect(PLAYABLE_DEITY_IDS).toHaveLength(32);
    expect(Object.keys(AWAKENING_GIFTS).sort()).toEqual([...PLAYABLE_DEITY_IDS].sort());
    expect(new Set(Object.values(AWAKENING_GIFTS).map(g => g.name)).size).toBe(32);
    expect(Object.keys(CHAMPIONS).sort()).toEqual(['ao_bing', 'niu_mowang', 'tang_sanzang', 'wen_zhong']);
    for (const d of Object.values(CHAMPIONS)) for (const skill of [d.basic, d.ultimate, d.exclusive.skill]) {
      expect(DEITIES[d.id]).toBe(d);
      expect(getSkillDescription(skill, 4)).not.toContain('{');
      expect(skill.propId).toBeTruthy();
    }
  });

  it.each(PLAYABLE_DEITY_IDS)('%s reads ownership for the player, never the opposing template', id => {
    for (const basic of [true, false]) {
      const {state, hero, foes} = stage([id], [3], {basic, enemy: id});
      const card = draw(state, id);
      expect(hero.awakened).toBe(!basic);
      expect(card.awakened).toBe(!basic);
      expect(!!foes[0].awakened).toBe(false);
      expect(card.artId).toBe(deityAspect(id, !basic).artId);
      expect(card.desc.includes(AWAKENING_GIFTS[id].name)).toBe(!basic);
      const pristine = structuredClone(state);
      const current = action(state, hero, 'exclusive');
      const repeat = action(pristine, pristine.units[0], 'exclusive');
      expect(current.events).toEqual(repeat.events);
      if (basic) expect(current.cast.awakening).toBeUndefined();
      expect(eventsOf(current.events, 'cast').find(c => c.casterUid === foes[0].uid)?.awakening).toBeUndefined();
    }
  });

  it('plans from public information without spending passives, cards or randomness', () => {
    const {state} = stage(['jiang_ziya','sun_wukong','yang_jian','laojun','wen_zhong'], [3,4,1], {
      scrolls: ['art_divine_focus','array_bagua'], relics: ['fantian_yin'],
    });
    const before = structuredClone(state);
    const first = planAutoTurn(state);
    expect(state).toEqual(before);
    const reversed = structuredClone(before);
    reversed.drawPile.reverse();
    expect(planAutoTurn(reversed)).toEqual(first);
  });

  it('saves a lethal pearl only when the visible staff pursuit can finish all three foes', () => {
    const {state, hero, foes} = stage(['sun_wukong'], [3,4,5], {relics:['dinghai_pearls']});
    const pearl = draw(state, 'dinghai_pearls');
    state.spirit = pearl.cost;
    hero.rage = 100;
    for (const foe of foes) foe.hp = 1;
    expect(previewCardPlay(state, pearl.uid).playable).toBe(true);
    // Keep stats, level, deck and RNG identical. Only the public gift differs.
    for (const awakened of [false,true]) {
      hero.awakened = awakened;
      const before = structuredClone(state);
      const plan = planAutoTurn(state);
      expect(state).toEqual(before);
      expect(plan.sequence).toEqual(awakened ? [] : [pearl.uid]);
      executeArenaRound(before);
      expect(before.winner === 'player').toBe(awakened);
    }
  });
});

describe('The three signature transformations', () => {
  it('grants the upgraded opening rage only after awakening',()=>{
    for(const basic of [true,false]){
      const {allies}=stage(['yuanshi','baize'],[3],{basic});
      expect(allies.map(u=>u.rage)).toEqual(basic?[36,36]:[50,50]);
    }
  });
  it('splashes only the other living targets on the final staff impact',()=>{
    const {state,hero,foes}=stage(['sun_wukong'],[3,4,5]);
    const {direct,bonus}=action(state,hero);
    const splash=bonus.filter(e=>e.bonusLabel==='棒震山河');
    expect(direct).toHaveLength(3);
    expect(splash.map(e=>e.targetUid)).toEqual(foes.filter(f=>f.uid!==direct[2].targetUid).map(f=>f.uid));
    expect(splash.every(e=>e.isTrue)).toBe(true);
  });
  it('carries unused staff blows across deaths and shields only after the third real impact', () => {
    const {state, hero, foes} = stage(['sun_wukong'], [3,4,5]);
    foes[0].hp = foes[1].hp = 1;
    const atk = getEffectiveAtk(state, hero);
    const {cast, direct, slice} = action(state, hero);
    expect(cast.awakening).toBe('余势追山');
    expect(cast.targetUids).toEqual([foes[1],foes[0],foes[2]].map(f => f.uid));
    expect(direct.map(d => d.targetUid)).toEqual(cast.targetUids);
    const shield = eventsOf(slice,'shield').find(e => e.targetUid === hero.uid)!;
    expect(slice.indexOf(shield)).toBeGreaterThan(slice.indexOf(direct[2]));
    expect(shield.amount).toBe(Math.round(atk * 1.65));
    const solo = stage(['sun_wukong']);
    solo.foes[0].hp = 1;
    expect(action(solo.state, solo.hero).direct).toHaveLength(1);
    expect(getShieldTotal(solo.hero)).toBe(0);
    const base = stage(['sun_wukong'], [3,4], {basic:true});
    base.foes[1].hp = 1;
    expect(action(base.state, base.hero).direct).toHaveLength(1);
  });

  it('accepts new and earlier burns, cleanses once and chooses the lowest ratio even on a two-target strike', () => {
    const virgin = stage(['nezha']);
    expect(action(virgin.state, virgin.hero).cast.awakening).toBe('莲火渡厄');
    const immune = stage(['nezha'],[3],{enemy:'nezha'});
    expect(action(immune.state, immune.hero).cast.awakening).toBeUndefined();
    const {state, hero, allies:[,friend], foes} = stage(['nezha','zhao_gongming'], [3,0]);
    for (const f of foes) add(f,'burn');
    for (const a of [hero,friend]) add(a,'def_down',.1);
    friend.hp = Math.round(friend.maxHp * .3);
    const {status, cast, slice} = action(state, hero);
    expect(cast.awakening).toBe('莲火渡厄');
    expect(status.filter(s => s.label === '净化×1')).toHaveLength(2);
    const shields = eventsOf(slice,'shield');
    expect(shields).toHaveLength(1);
    expect(shields[0].targetUid).toBe(friend.uid);
    expect(shields[0].amount).toBe(Math.round(friend.maxHp*.4));
    expect(getStatus(friend, 'def_down')).toBeUndefined();
  });

  it('quotes the same column strike in the dossier, card and live damage', () => {
    const {state,hero} = stage(['yang_jian'], [3,0]);
    expect(awakeningGift('yang_jian',1).desc).toContain('220%');
    expect(awakeningGift('yang_jian',5).desc).toContain('290.4%');
    expect(awakeningGift('yang_jian',hero.skillLv).desc).toContain('272.8%');
    expect(draw(state,'yang_jian').desc).toContain('272.8%');
    const attack=getEffectiveAtk(state,hero);
    const extra=action(state,hero,'exclusive').bonus.find(e=>e.bonusLabel==='天眼贯列');
    expect(extra?.amount).toBe(Math.round(attack*2.728));
  });

  it('uses a public, still viable ultimate intent in both preview and execution', () => {
    const {state, foes} = stage(['yang_jian'], [3,0,1,2]);
    for (const f of foes) { f.intent!.actionKind = 'ultimate'; f.rage = 100; }
    foes[0].atk *= 2;
    add(foes[1], 'seal');
    foes[2].rage = 99;
    const {preview} = arm(state,'yang_jian');
    expect(preview.targetUids).toEqual([foes[3].uid]);
    const events = executeArenaRound(state);
    const cast = eventsOf(events,'cast')[0];
    expect(cast.targetUids).toEqual(preview.targetUids);
    expect(cast.awakening).toBe('天眼截命');
    expect(eventsOf(events,'rage').some(e => e.targetUid === foes[3].uid && e.delta === -45)).toBe(true);
    expect(eventsOf(events,'status').some(e => e.targetUid === foes[3].uid && e.kind === 'seal' && e.applied)).toBe(true);
    expect(eventsOf(events,'cast').find(c => c.casterUid === foes[3].uid)?.skillKind).toBe('basic');
  });
});

describe('Awakened formation protection', () => {
  it('pierces the column partner and suppresses it without double draining a lone target',()=>{
    for(const slots of [[3,0],[3]]){
      const {state,hero,foes}=stage(['yang_jian'],slots);
      for(const foe of foes){
        foe.rage=70;
        add(foe,'shield',50000);
      }
      const {bonus,rage}=action(state,hero);
      const beam=bonus.find(e=>e.bonusLabel==='天眼贯列')!;
      expect(beam.shieldAbsorbed).toBe(0);
      expect(rage.filter(e=>e.delta<0).map(e=>e.delta).sort()).toEqual(slots.length===2?[-20,-25]:[-20]);
    }
  });
  it('earns rage only on actual awakened counters within the two-counter limit',()=>{
    const {state,hero,foes}=stage(['xingtian'],[3,4,5]);
    // Keep lifesteal from moving the warrior above the guaranteed counter threshold.
    for(const foe of foes) add(foe,'shield',100000);
    hero.hp=Math.floor(hero.maxHp*.45);
    hero.passiveUsed=true;
    const {events}=action(state,hero);
    expect(eventsOf(events,'damage').filter(e=>e.sourceUid===hero.uid&&e.isCounter)).toHaveLength(2);
    expect(eventsOf(events,'rage').filter(e=>e.targetUid===hero.uid&&e.delta===23)).toHaveLength(2);
  });
  it('shares only two overflowing drains, capped per hit, without paying a second relic shield', () => {
    const {state,hero,allies:[,friend]}=stage(['luohou','hou_yi'],[3,4,5],{relics:['yu_jing_bottle']});
    friend.hp=Math.round(friend.maxHp*.2);
    hero.atk=20000;
    const {slice}=action(state,hero);
    const shields=eventsOf(slice,'shield').filter(e=>e.sourceUid===hero.uid);
    expect(shields.map(e=>e.targetUid)).toEqual([friend.uid,friend.uid]);
    expect(eventsOf(slice,'rage').filter(e=>e.targetUid===friend.uid&&e.delta===18)).toHaveLength(2);
    // Only the third hit is available to the bottle.
    expect(eventsOf(slice,'shield').filter(e=>e.sourceUid==='treasure')).toHaveLength(1);
    expect(shields[0].amount).toBe(Math.round(hero.maxHp*.4));
    expect(shields[1].shieldAfter).toBeLessThanOrEqual(friend.maxHp);
  });
  it('protects the party once even against three separate hits', () => {
    const {state,hero,allies:[,friend],foes}=stage(['pangu',null,null,'hou_yi'],[3,4,5]);
    friend.maxHp = friend.hp = hero.maxHp;
    for(const foe of foes)foe.atk=100;
    const events=action(state,hero,'basic').events;
    const shields=eventsOf(events,'shield').filter(e=>e.sourceUid===hero.uid&&e.targetUid===friend.uid);
    expect(shields.map(e=>e.amount)).toEqual([Math.round(hero.maxHp*.09)]);
  });
  it('uses a new burn for lotus protection and the original target for a lone eye beam', () => {
    const lotus=stage(['nezha','baize']);
    lotus.allies[1].hp=100;
    expect(eventsOf(action(lotus.state,lotus.hero).slice,'shield').some(e=>e.targetUid===lotus.allies[1].uid)).toBe(true);
    const eye=stage(['yang_jian']);
    const hit=action(eye.state,eye.hero).bonus.find(e=>e.bonusLabel==='天眼贯列');
    expect(hit?.targetUid).toBe(eye.foes[0].uid);
  });
});

describe('Protection, cleansing and return to the field', () => {
  it.each([
    ['nuwa','exclusive',false,1,.55], ['nuwa','ultimate',false,2,.60], ['nuwa','ultimate',true,1,.55],
    ['nuwa','exclusive',true,1,.55], ['guanyin','exclusive',false,1,.50],
  ] as const)('%s %s, base form %s revives %s before the group heal', (id, kind, basic, count, ratio) => {
    const {state, hero, allies} = stage([id,'yang_jian','zhao_gongming'], [3], {basic});
    const fallen = allies.slice(1);
    for (const u of fallen) {
      u.alive = false;
      u.hp = 0;
      add(u,'stun');
      const card=draw(state,u.deityId);
      card.sealed=true;
      state.hand=[];
      state.sealedPile.push(card);
    }
    const {cast, slice, events} = action(state, hero, kind);
    const revivals = eventsOf(slice,'heal').filter(e => e.revive);
    expect(revivals).toHaveLength(count);
    expect(eventsOf(slice,'card_sealed').filter(e => !e.sealed)).toHaveLength(count);
    for (const [i,u] of fallen.entries()) {
      expect(u.alive).toBe(i < count);
      expect(cast.targetUids.includes(u.uid)).toBe(i < count);
      if (i >= count) continue;
      expect(revivals[i].amount).toBe(Math.round(u.maxHp * ratio));
      const heals = eventsOf(slice,'heal').filter(e => e.targetUid === u.uid);
      expect(heals).toHaveLength(2);
      expect(heals[0].revive).toBe(true);
      expect(heals[1].revive).toBeUndefined();
      expect(eventsOf(events,'cast').some(c => c.casterUid === u.uid)).toBe(false);
    }
    expect(hero.statsHealed).toBeGreaterThanOrEqual(eventsOf(slice,'heal').reduce((s,e)=>s+e.amount,0));
  });

  it('restores 22% of the remaining deficit only once for a multi-debuff cleanse', () => {
    const {state, hero, allies:[,friend]} = stage(['guanyin','zhao_gongming']);
    friend.hp = 1;
    add(friend,'def_down',.15);
    add(friend,'spd_down',.15);
    const {status, slice, cast} = action(state, hero);
    expect(cast.awakening).toBe('观自在');
    expect(status.filter(e=>e.label==='净化×2')).toHaveLength(1);
    const heals = eventsOf(slice,'heal').filter(e=>e.targetUid === friend.uid);
    expect(heals).toHaveLength(2);
    expect(heals[1].amount).toBe(Math.round((friend.maxHp - 1 - heals[0].amount) * .22));
  });

  it('labels a cleanse that grants reserve at full HP without crediting ordinary overflow', () => {
    const target = () => stage(['guanyin','zhao_gongming']);
    const baseline = target();
    baseline.allies[1].hp = 1;
    const output = eventsOf(action(baseline.state, baseline.hero).slice, 'heal')
      .find(e=>e.targetUid === baseline.allies[1].uid)!.amount;
    for (const missing of [output, 0]) {
      const {state, hero, allies:[,friend]} = target();
      friend.hp = friend.maxHp - missing;
      add(friend, 'def_down', .15);
      const {cast, status, slice} = action(state, hero);
      expect(status.filter(e=>e.kind==='reserve' && e.targetUid===friend.uid)).toHaveLength(1);
      expect(eventsOf(slice,'shield').some(e=>e.targetUid===friend.uid)).toBe(missing===0);
      expect(cast.awakening).toBe(missing===0 ? undefined : '观自在');
    }
  });

  it('copies the merged shield to another ally and records both sources at round start', () => {
    const {hero, allies:[,friend], entry} = stage(['sha_wujing','niu_mowang']);
    const shields = eventsOf(entry, 'shield').filter(e=>e.sourceUid === hero.uid);
    expect(shields.map(e=>e.targetUid)).toEqual([hero.uid,friend.uid]);
    expect(shields[1].amount).toBe(Math.round(shields[0].shieldAfter!*.39));
    expect(hero.statsShielded).toBe(shields[0].amount+shields[1].amount);
    expect(getShieldTotal(friend)).toBe(shields[1].amount);
  });

  it('waits for a nonlethal HP loss before Xingtian purges, fills rage and gains one undying charge', () => {
    const {state, hero, foes} = stage(['xingtian']);
    hero.hp = Math.round(hero.maxHp * .30);
    foes[0].atk = 150;
    add(hero,'atk_down',.1);
    const first = action(state, hero, 'basic').events;
    const trigger = first.findIndex(e => e.type === 'status' && e.label === '断首犹战');
    expect(trigger).toBeGreaterThan(first.findIndex(e=>e.type==='damage' && e.targetUid===hero.uid));
    expect(hero.rage).toBe(100);
    expect(getStatus(hero,'atk_down')).toBeUndefined();
    expect(getStatus(hero,'undying')).toBeDefined();
    foes[0].atk = hero.maxHp * 20;
    hero.rage = 0;
    const second = executeArenaRound(state);
    expect(eventsOf(second,'death_intercept')[0].healAmount).toBe(Math.round(hero.maxHp*.24));
    expect(getStatus(hero,'undying')).toBeUndefined();
    expect(hero.passiveUsed).toBe(true);
  });

  it('gives Bajie one counter before eating two curses, including the right heal and rage', () => {
    const {state, hero} = stage(['zhu_bajie']);
    hero.hp = Math.round(hero.maxHp * .35);
    add(hero,'def_down',.2);
    add(hero,'atk_down',.2);
    const {events} = action(state, hero, 'basic');
    const strike = events.findIndex(e => e.type === 'damage' && e.isCounter && e.sourceUid === hero.uid);
    const cleanse = events.findIndex(e => e.type === 'status' && e.label === '净化×2');
    expect(strike).toBeGreaterThan(0);
    expect(cleanse).toBeGreaterThan(strike);
    expect(eventsOf(events.slice(cleanse),'heal')[0].amount).toBe(Math.round(hero.maxHp * .18));
    expect(eventsOf(events.slice(cleanse),'rage').some(e=>e.delta===20)).toBe(true);
  });

  it('protects the other column member, then returns three of four broken shields with def_down', () => {
    const {state, hero, allies, foes, entry} = stage(['ao_bing','zhao_gongming','shen_gongbao','yuanshi'], [3,4,5,0]);
    expect(eventsOf(entry,'shield').find(e => e.sourceUid===hero.uid)?.targetUid).toBe(allies[3].uid);
    // Give 4th foe a backline-piercing attack + fresh 1-HP shields on all 4 allies so all 4 shields break in one round
    foes[3].deityId = 'enemy_thunder_warden';
    foes[3].intent = { ...foes[3].intent!, lockType: 'lock_slot', targetSlots: [allies[3].slot], targetUids: [allies[3].uid] };
    for (const [i,foe] of foes.entries()) foe.intent = {...foe.intent!,lockType:"lock_slot",targetSlots:[i],targetUids:[allies[i].uid]};
    for (const u of allies) { u.statuses = []; add(u,'shield',1); }
    for (const f of foes) f.atk = 500;
    const {events} = action(state, hero, 'basic');
    const ripostes = eventsOf(events,'damage').filter(d=>d.sourceUid===hero.uid && d.isReaction);
    expect(ripostes).toHaveLength(3);
    expect(eventsOf(events,'damage').filter(d=>d.shieldAbsorbed===1)).toHaveLength(4);
    for (const hit of ripostes) {
      const index = events.indexOf(hit);
      expect(events.slice(0,index).some(e=>e.type==='damage' && e.sourceUid===hit.targetUid && e.shieldAbsorbed===1)).toBe(true);
      expect(events.slice(index+1).some(e=>e.type==='status' && e.targetUid===hit.targetUid && e.kind==='wet')).toBe(true);
      expect(events.slice(index+1).some(e=>e.type==='status' && e.targetUid===hit.targetUid && e.kind==='def_down')).toBe(true);
    }
  });

  it('spends Tang’s rescue after Wukong and undying, then allows the next lethal hit', () => {
    const {state, hero, allies:[,monk], foes} = stage(['sun_wukong',null,null,'tang_sanzang'], [3,4,5,0]);
    add(hero,'undying');
    add(hero,'def_down',.2);
    for (const f of foes) f.atk = 100000;
    const {events} = action(state, hero, 'basic');
    const rescues = eventsOf(events,'death_intercept');
    expect(rescues.map(e=>e.label)).toEqual(['七十二变·毫毛替身','补天不屈','慈航渡生']);
    expect(rescues[2].healAmount).toBe(Math.round(hero.maxHp*.35));
    expect(monk.statsHealed).toBeGreaterThanOrEqual(rescues[2].healAmount);
    expect(monk.passiveUsed).toBe(true);
    expect(hero.alive).toBe(false);
  });

  it('reserves the one control purge for an obstructed action, even without awakening', () => {
    const {state, allies:[first,second,monk]} = stage(['zhao_gongming','yang_jian','tang_sanzang'], [3], {basic:true});
    first.spd = 500;
    second.spd = 400;
    add(first, 'seal');
    add(second,'seal');
    add(second,'stun');
    add(monk,'stun');
    arm(state,second.deityId);
    const events = executeArenaRound(state);
    expect(eventsOf(events,'status').filter(e=>e.label.includes('解控')).map(e=>e.targetUid)).toEqual([second.uid]);
    expect(eventsOf(events,'cast').find(c=>c.casterUid===second.uid)?.skillKind).toBe('exclusive');
    expect(eventsOf(events,'action_cancelled').map(e=>e.uid)).toEqual([monk.uid]);
  });
});

describe('Card timing, formations and resources', () => {
  it('only the first paid art or relic earns Lao Jun’s refund, including with the three-path opening refund', () => {
    for (const id of ['art_aegis_bell','fantian_yin']) {
      const {state} = stage(['laojun'], [3], {
        scrolls:['art_spirit_breath','art_aegis_bell','art_divine_focus'],
        relics:['fantian_yin','dinghai_pearls','merit_golden_lotus'],
      });
      expect(state.resonance.triSynergyBonus?.firstCardSpiritRefund).toBe(true);
      const free = arm(state, 'art_spirit_breath');
      expect(free.preview.summaryText).not.toContain('九转还丹');
      const before = state.spirit;
      const paid = arm(state, id);
      const event = eventsOf(paid.events, 'card_played')[0];
      expect(paid.preview.summaryText).toContain('九转还丹');
      expect(state.spirit).toBe(before - event.card.cost + 2);
      expect(event.spiritLeft).toBe(state.spirit);
      const again = arm(state, 'art_divine_focus');
      expect(again.preview.summaryText).not.toContain('九转还丹');
      expect(state.spirit).toBe(event.spiritLeft - 1);
    }
  });

  it('arms a full-rage undying owner once, in agreement with Jiang Ziya’s preview', () => {
    const {state, hero, allies:[,second]} = stage(['yang_jian','zhu_bajie','jiang_ziya']);
    state.spirit = 5;
    const first = arm(state, hero.deityId);
    expect(first.preview.overrideInfo?.keepsRage).toBe(100);
    expect(eventsOf(first.events,'exclusive_armed')[0].keepsRage).toBe(100);
    expect(getStatus(hero, 'undying')?.turns).toBe(2);
    expect(hero.rage).toBe(100);
    const other = arm(state, second.deityId);
    expect(other.preview.overrideInfo?.keepsRage).not.toBe(100);
    expect(getStatus(second, 'undying')).toBeUndefined();
    const events = executeArenaRound(state);
    expect(eventsOf(events,'cast')[0].skillKind).toBe('exclusive');
    expect(hero.rage).toBe(100);
  });

  it('creates the full Bagua array without a scroll and strengthens its anchor without replacing it', () => {
    const {state, hero} = stage(['fuxi']);
    const first = action(state, hero);
    const opening = eventsOf(first.slice,'array_deployed')[0].array;
    expect(opening).toMatchObject({scrollId:'array_bagua', turnsLeft:2, anchorUid:hero.uid});
    expect(opening.teamBonusDesc).toContain('减伤20%');
    expect(opening.teamBonusDesc).toContain('30%');
    expect(getStatus(hero,'taunt')).toBeUndefined();
    expect(getStatus(hero,'thorns')).toBeUndefined();
    expect(state.totalArraysDeployed).toBe(1);
    expect(state.totalCardsPlayed).toBe(0);
    expect(state.cardShielding ?? 0).toBe(0);
    expect(hero.statsShielded).toBe(Math.round(hero.maxHp*.14));
    hero.rage = 0;
    const next = action(state, hero, 'exclusive');
    expect(eventsOf(next.slice,'array_deployed')).toHaveLength(0);
    expect(next.rage.some(e=>e.delta===35 && e.targetUid===hero.uid)).toBe(true);
    expect(eventsOf(next.slice,'shield').some(e=>e.amount===Math.round(hero.maxHp*.2))).toBe(true);
    expect(state.playerArray?.turnsLeft).toBe(1);
  });

  it('counts Zhao’s four pearls as one stack and awards bonus spirit at 2, 4 and 6 only', () => {
    for (const before of [0,1,2,3,4,5,6]) {
      const {state,hero} = stage(['zhao_gongming']);
      state.zhaoWealthStacks = before;
      const {direct,rage,cast} = action(state,hero);
      expect(direct).toHaveLength(4);
      expect(state.zhaoWealthStacks).toBe(Math.min(before+1,6));
      const earned = before % 2 === 1;
      expect(!!cast.awakening).toBe(earned);
      expect(rage.some(e=>e.delta===15)).toBe(earned);
      expect(state.spirit).toBe(state.maxSpirit + Number(earned));
    }
  });

  it('distributes a third of the rage actually removed to the fullest eligible ally', () => {
    const {state, hero, allies:[,full,ready,other], foes:[foe]} = stage(['yunxiao','ao_bing','zhu_bajie','pangu']);
    full.rage = 100;
    ready.rage = 80;
    other.rage = 50;
    foe.rage = 1;
    const {rage} = action(state,hero);
    const removed = rage.find(e=>e.targetUid===foe.uid && e.delta<0)!.delta;
    expect(-removed).toBeLessThan(22);
    expect(rage.find(e=>e.targetUid===ready.uid)?.delta).toBe(Math.floor(-removed/3));
    expect(rage.some(e=>e.delta > 0 && (e.targetUid===full.uid || e.targetUid===other.uid))).toBe(false);
  });

  it('caps Yuan Shi’s dispel dividend and otherwise strengthens only the primary mark', () => {
    for (const n of [0,1,4]) {
      const {state, hero, foes} = stage(['yuanshi'], [3,4]);
      for (let i=0;i<n;i++) add(foes[i%2], i<2?'atk_up':'spd_up',.15);
      const {status, rage, cast} = action(state,hero);
      expect(cast.awakening).toBe('万炁归宗');
      expect(foes.map(u=>getStatus(u,'weak_spot')?.value).sort()).toEqual(n?[.22,.22]:[.22,.4]);
      const exposed = status.filter(e=>e.kind==='weak_spot' && e.statusesAfter?.some(s=>s.kind==='weak_spot'&&s.value===.4));
      expect(exposed).toHaveLength(n ? 0 : 1);
      if (n) expect(rage.find(e=>e.targetUid===hero.uid)?.delta).toBe(Math.min(3,n)*12);
      else {
        expect(exposed[0].targetUid).toBe(cast.targetUids[0]);
        expect(exposed[0].statusesAfter?.find(s=>s.kind==='weak_spot')?.value).toBe(.4);
      }
    }
  });
});

describe('Additional hits, projected elements and public marks', () => {
  it('uses Pangu’s opening shield value once per living enemy and keeps that shield', () => {
    const {state, hero, foes} = stage(['pangu'], [3,4,5]);
    const opening = getShieldTotal(hero);
    expect(hero.bastion).toBe(2);
    expect(opening).toBeGreaterThan(0);
    foes[0].hp = 1;
    const {bonus, slice, direct} = action(state,hero);
    expect(direct).toHaveLength(3);
    expect(bonus.map(e=>[e.targetUid,e.amount])).toEqual(foes.slice(1).map(f=>[f.uid,Math.round(opening*.295)]));
    expect(bonus.every(e=>e.isTrue)).toBe(true);
    const shield = eventsOf(slice,'shield')[0];
    expect(shield.shieldAfter!-shield.amount).toBe(opening);
  });

  it.each(['ultimate','exclusive'] as const)('spends the opening shield once on Pangu’s %s, then grants only the new shield', kind=>{
    const {state,hero,foes}=stage(['pangu'],[3,4,5],{relics:['kaiti_axe']});
    const before=getShieldTotal(hero);
    for(const foe of foes) add(foe,'shield',50000);
    const {bonus,status,slice}=action(state,hero,kind);
    const spent=status.filter(e=>e.label==='化盾开天');
    expect(spent).toHaveLength(1);
    expect(spent[0].statusesAfter?.some(s=>s.kind==='shield')).toBe(false);
    expect(bonus.length).toBe(3);
    expect(bonus.every(e=>e.amount===Math.round(before*.525) && e.shieldAbsorbed===0 && e.isTrue)).toBe(true);
    const shield=eventsOf(slice,'shield').find(e=>e.targetUid===hero.uid)!;
    expect(shield.shieldAfter).toBe(shield.amount);
    expect(hero.statsGuarded??0).toBeLessThan(before);
  });

  it('never converts a basic attack, an unawakened axe or a cancelled turn into a shield detonation',()=>{
    for(const variant of ['basic','unawakened','cancelled']) {
      const {state,hero}=stage(['pangu'],[3],{relics:['kaiti_axe'],basic:variant==='unawakened'});
      if (variant!=='basic') hero.rage=100;
      if (variant==='cancelled') add(hero,'stun',1,1);
      const events=executeArenaRound(state);
      expect(eventsOf(events,'status').some(e=>e.label==='化盾开天')).toBe(false);
      expect(eventsOf(events,'damage').some(e=>e.bonusLabel==='开天')).toBe(false);
    }
  });

  it('rewards repeated shield reflections only once per defender per round',()=>{
    const {state,hero}=stage(['pangu'],[3,4,5],{relics:['qian_kun_ding']});
    add(hero,'stun',1,2);
    for (let i=0;i<2;i++) {
      if (!getShieldTotal(hero)) add(hero,'shield',hero.maxHp*.3);
      const events=executeArenaRound(state);
      const counters=eventsOf(events,'damage').filter(e=>e.isCounter);
      expect(counters.length).toBeGreaterThan(1);
      expect(counters.every(e=>e.sourceUid===hero.uid && e.isTrue)).toBe(true);
      expect(eventsOf(events,'treasure_passive').filter(e=>e.treasureId==='qian_kun_ding')).toHaveLength(1);
      expect(eventsOf(events,'rage').filter(e=>e.targetUid===hero.uid && e.delta===15)).toHaveLength(1);
    }
  });

  it.each(['ultimate','exclusive'] as const)('bypasses the third-arrow shield and caps Hou Yi’s %s finishing damage', kind => {
    const {state,hero,foes} = stage(['hou_yi'], [3,0]);
    const atk = getEffectiveAtk(state,hero);
    for (const f of foes) {
      add(f,'shield',50000);
      f.hp = Math.round(f.maxHp*.5);
    }
    const {direct, bonus} = action(state, hero, kind);
    const n = kind === 'ultimate' ? 2 : 1;
    expect(bonus).toHaveLength(n);
    expect(bonus.every(e=>e.isTrue && e.shieldAbsorbed===0 && e.amount===Math.round(Math.round(atk*6.5)*(e.targetUid===foes[1].uid?.75:1)))).toBe(true);
    if (kind === 'ultimate') expect(direct.map(e=>e.shieldAbsorbed>0)).toEqual([true,true,false,true,true,false]);
    else expect(direct[0].shieldAbsorbed).toBe(0);
  });

  it('credits Baize for extra damage even on an already certain critical',()=>{
    const hit=(awake:boolean)=>{
      const {state,hero,allies:[,sage],foes:[foe]}=stage(['nezha','baize']);
      sage.awakened=awake;
      hero.crit=1;
      add(foe,'weak_spot',.2);
      const amount=action(state,hero,'basic').direct[0].amount;
      return {amount,assist:sage.statsAssist??0};
    };
    const plain=hit(false),boosted=hit(true);
    expect(Math.abs(boosted.amount-1.35*plain.amount)).toBeLessThanOrEqual(2);
    expect(boosted.assist).toBeGreaterThan(plain.assist);
  });
  it('guarantees only the first direct hit on each weak spot and does not spend it on a card', () => {
    const {state,hero,foes} = stage(['nezha','baize'], [3,4,5], {relics:['fantian_yin']});
    for (const f of foes) add(f,'weak_spot',.2);
    state.spirit = 6;
    arm(state,'fantian_yin');
    const {direct,status} = action(state,hero,'exclusive');
    expect(direct.map(d=>d.crit)).toEqual([true,false,true,false,true,false]);
    expect(status.filter(e=>e.label==='万妖尽录')).toHaveLength(3);
  });

  it('chains only from existing conductors, then hits and shocks the other targets', () => {
    const {state,hero,foes} = stage(['leizhenzi'], [3,4,5]);
    add(foes[0],'shock',.22);
    const {bonus, status, cast} = action(state, hero);
    expect(cast.awakening).toBe('风雷成网');
    expect(bonus.map(d=>d.targetUid)).toEqual(foes.slice(1).map(f=>f.uid));
    for (const f of foes.slice(1)) expect(status.some(e=>e.kind==='shock' && e.targetUid===f.uid)).toBe(true);
    const cap = stage(['leizhenzi'], [3,4,5]);
    for (const f of cap.foes) add(f,'shock',.2);
    expect(action(cap.state, cap.hero).bonus).toHaveLength(4);
  });

  it('passes the actual sword mark burst through the column, never to a neighbouring lane', () => {
    const {state,hero,foes} = stage(['tongtian'], [3,0,4]);
    // Cleanse the second target's opening mark so the two detonations differ.
    foes[1].statuses=foes[1].statuses.filter(s=>s.kind!=='sword_mark');
    const {bonus} = action(state,hero);
    expect(bonus.filter(d=>d.targetUid===foes[2].uid)).toHaveLength(1);
    const [heavy, light] = foes.slice(0,2).map(f=>bonus.filter(d=>d.targetUid===f.uid).map(d=>d.amount));
    expect(light).toHaveLength(heavy.length);
    heavy.forEach((amount,i)=>expect(Math.abs(light[i]-amount*.75)).toBeLessThanOrEqual(1));
    expect(heavy[0]).toBeGreaterThan(heavy[1]);
    expect(bonus.every(d=>d.isTrue)).toBe(true);
  });

  it('shares Shen Gongbao’s three named curses, for one turn within the same row and excluding other statuses', () => {
    const {state,hero,foes:[primary,other]} = stage(['shen_gongbao'], [3,4,2]);
    add(primary,'seal',1,3);
    add(primary,'shock',.4,4);
    const {cast,status} = action(state,hero);
    expect(cast.awakening).toBe('北海牵魂');
    const shared = status.filter(e=>e.targetUid===other.uid && e.applied);
    expect(shared.map(e=>e.kind).sort()).toEqual(['atk_down','def_down','seal']);
    expect(shared.at(-1)?.statusesAfter?.find(s=>s.kind==='seal')?.turns).toBe(1);
    expect(status.some(e=>e.targetUid===state.units.find(u=>u.team==='enemy'&&u.slot===2)?.uid && e.kind==='seal')).toBe(false);
    expect(getStatus(other,'shock')).toBeUndefined();
  });

  it('grants one allied water-thunder charge, then separately seals only previously shocked foes', () => {
    const {state,hero,allies:[,ally],foes} = stage(['wen_zhong','baize'], [3,4,5]);
    for (const f of foes) add(f,'wet');
    add(foes[1],'shock',.25);
    const {status,rage,slice,cast} = action(state,hero);
    expect(cast.awakening).toBe('雷狱问罪');
    expect(eventsOf(slice,'element_reaction').filter(e=>e.kind==='electro_charge')).toHaveLength(3);
    expect(status.filter(e=>e.label==='雷部点将')).toHaveLength(1);
    expect(status.filter(e=>e.kind==='seal').map(e=>e.targetUid)).toEqual([foes[1].uid]);
    expect(rage.filter(e=>e.targetUid===hero.uid).map(e=>e.delta)).toEqual([8,6]);
    expect(rage.filter(e=>e.targetUid===ally.uid).map(e=>e.delta)).toEqual([8]);
  });

  it('gives Hong Haier an immediate burn without aging layers or duplicating end-of-round rage', () => {
    const {state,hero,foes:[foe]} = stage(['hong_haier']);
    const {events,slice,cast} = action(state,hero);
    expect(cast.awakening).toBe('薪火不灭');
    const ticks = eventsOf(events,'damage').filter(d=>d.isDot);
    expect(ticks).toHaveLength(2);
    expect(ticks[0].amount).toBe(Math.round(ticks[1].amount * 1.65));
    expect(slice).toContain(ticks[0]);
    expect(slice).not.toContain(ticks[1]);
    expect(getStatus(foe,'burn')?.turns).toBe(1);
    expect(eventsOf(slice,'rage').some(e=>e.targetUid===hero.uid && e.delta===6)).toBe(false);
    expect(eventsOf(events.slice(events.indexOf(ticks[1])),'rage').filter(e=>e.targetUid===hero.uid && e.delta===6)).toHaveLength(1);
    expect(hero.statsDealt).toBe(eventsOf(events,'damage').filter(d=>d.targetUid===foe.uid).reduce((s,e)=>s+e.effective!,0));
  });

  it('grants only the strongest stripped wind of each kind and never copies regen or untouched buffs', () => {
    const {state, hero, foes, allies} = stage(['tieshan','zhao_gongming'], [3,4]);
    add(foes[0],'crit_up',.4);
    add(foes[0],'atk_up',.16);
    add(foes[0],'regen',.1);
    add(foes[1],'atk_up',.3);
    add(foes[1],'spd_up',.2);
    const {status,cast} = action(state,hero);
    expect(cast.awakening).toBe('太阴借风');
    for (const u of allies) {
      const transfers = status.filter(e=>e.targetUid===u.uid && e.applied);
      expect(transfers.map(e=>e.kind).sort()).toEqual(u===hero?['atk_up','spd_up']:['atk_up','spd_up','tailwind']);
      expect(transfers.at(-1)?.statusesAfter?.find(s=>s.kind==='atk_up')?.value).toBe(.3);
    }
  });

  it('breaks a shield once for Niu, then reaches the same-column back line or rebounds on the front', () => {
    const {state, hero, foes} = stage(['niu_mowang'], [3,4,0]);
    for (const f of foes.slice(0,2)) add(f,'shield',1);
    const {bonus,rage,direct} = action(state,hero);
    expect(direct.map(e=>e.targetUid)).toEqual([foes[0].uid,foes[1].uid]);
    expect(bonus.map(e=>e.targetUid)).toEqual([foes[0].uid,foes[2].uid,foes[1].uid]);
    expect(bonus.map(e=>e.bonusLabel)).toEqual(['破盾','余震','余震']);
    expect(bonus.every(d=>d.isTrue)).toBe(true);
    expect(rage.filter(e=>e.targetUid===hero.uid && e.delta===20)).toHaveLength(1);
  });
});

describe('V4 • Consecutive exclusive refunds', () => {
  const martial = ['fantian_yin','jin_jiao_scissors','xuanyuan_sword','jin_gang_zhuo'];
  const split = [...martial.slice(0,2),'feng_huo_banner','zi_jin_gourd'];
  const leading = [...martial.slice(0,3),'feng_huo_banner'];
  const squad = ['hou_yi','zhu_bajie','leizhenzi','shen_gongbao','tang_sanzang'];
  it.each([
    ['4-0-0',martial,'hou_yi','zhu_bajie',true],
    ['4-0-0',martial,'hou_yi','leizhenzi',false],
    ['3-1-0',leading,'hou_yi','leizhenzi',true],
    ['3-1-0',leading,'leizhenzi','hou_yi',false],
    ['2-2-0',split,'leizhenzi','hou_yi',true],
    ['2-2-0',split,'hou_yi','leizhenzi',true],
    ['2-2-0',split,'hou_yi','tang_sanzang',false],
    ['2-2-0',split,'hou_yi','zhu_bajie',false],
    ['2-1-1',[...martial.slice(0,2),'feng_huo_banner','yu_jing_bottle'],'hou_yi','leizhenzi',false],
    ['3-0-0',martial.slice(0,3),'hou_yi','zhu_bajie',false],
  ] as const)('%s checks %s with %s followed by %s', (pattern,relics,a,b,refund) => {
    const {state} = stage(squad,[3],{relics:[...relics]});
    expect(state.resonance.pattern).toBe(pattern);
    arm(state,a);
    const before = state.spirit;
    const next = draw(state,b);
    const snapshot = structuredClone(state);
    expect(previewCardPlay(state,next.uid).summaryText.includes('共鸣回灵1点')).toBe(refund);
    expect(state).toEqual(snapshot);
    const played = playCard(state,next.uid);
    expect(played.ok).toBe(true);
    expect(state.spirit).toBe(before-next.cost+Number(refund));
    expect(eventsOf(played.events,'card_played')[0].spiritLeft).toBe(state.spirit);
  });

  it('preserves a denied pair, rejects borrowed payment, caps once, and resets between rounds', () => {
    const {state} = stage(squad,[3],{relics:split});
    state.spirit = 1;
    arm(state,'hou_yi');
    const second = draw(state,'leizhenzi');
    expect(playCard(state,second.uid).ok).toBe(false);
    expect(state.previousExclusivePath).toBe('martial');
    state.spirit = 2;
    expect(playCard(state,second.uid).ok).toBe(true);
    expect(state.spirit).toBe(2);
    expect(arm(state,'zhu_bajie').preview.summaryText).not.toContain('共鸣回灵');
    const fourth = draw(state,'shen_gongbao');
    expect(playCard(state,fourth.uid)).toMatchObject({ok:false,reason:expect.stringContaining('已出 3 张')});
    expect(state.roundProcs?.duoRefund).toBe(1);
    expect(state.spirit).toBe(1);
    executeArenaRound(state);
    expect(state.roundProcs?.duoRefund).toBeUndefined();
    expect(state.previousExclusivePath).toBeUndefined();
  });

  it('breaks the sequence after an intervening art and starts a new qualifying pair', () => {
    const {state} = stage(squad,[3],{relics:split,scrolls:['art_divine_focus']});
    const paired = structuredClone(state);
    arm(state,'hou_yi');
    arm(state,'art_divine_focus');
    expect(arm(state,'leizhenzi').preview.summaryText).not.toContain('共鸣回灵');
    expect(state.roundProcs?.duoRefund).toBeUndefined();
    arm(paired,'art_divine_focus');
    arm(paired,'leizhenzi');
    expect(arm(paired,'zhu_bajie').preview.summaryText).toContain('共鸣回灵');
  });

  it('the public planner evaluates a legal third play only reachable through a refund', () => {
    const {state} = stage(['hou_yi','leizhenzi','shen_gongbao'],[3,4,5],{basic:true,relics:leading});
    const pool = [...state.hand,...state.drawPile];
    state.hand = pool.filter(c=>c.category==='deity').sort((a,b)=>Number(a.path==='martial')-Number(b.path==='martial'));
    state.drawPile = pool.filter(c=>c.category!=='deity');
    state.spirit = 2;
    const snapshot = structuredClone(state);
    const plan = planAutoTurn(state);
    // Observe the real projections, keeping both the evaluator and game rules intact.
    // A legal third play need not be worth spending a one-shot finisher.
    const projected: string[][] = [];
    const iterator = searchTurn(state,playCard,position=>{
      if (position.cardsPlayedThisRound === 3) {
        expect(position.roundProcs?.duoRefund).toBe(1);
        expect(position.spirit).toBe(0);
        projected.push(position.units.filter(u=>u.exclusiveOverride).map(u=>u.deityId));
      }
      executeArenaRound(position);
    });
    let result = iterator.next();
    while (!result.done) result = iterator.next();
    expect(result.value).toEqual(plan);
    expect(projected).toContainEqual(['hou_yi','leizhenzi','shen_gongbao']);
    expect(state).toEqual(snapshot);
    for (const id of projected[0]) arm(state,id);
    expect(state.spirit).toBe(0);
    expect(state.roundProcs?.duoRefund).toBe(1);
  });
});


describe('V4 • Read the board before committing the exclusive', () => {
  it.each([
    ['sun_wukong',[0,1,2]],['nezha',[1]],['niu_mowang',[2]],['hou_yi',[1]],
    ['yunxiao',[2]],['shen_gongbao',[2]],
  ] as const)('%s uses the same conditional target pool in preview and execution', (id,indices) => {
    const {state,hero,foes} = stage([id], [3,0,4], {basic:true});
    if (id==='sun_wukong') hero.passiveUsed = true;
    if (id==='nezha') add(foes[1],'burn');
    if (id==='niu_mowang') add(foes[2],'shield',5000);
    if (id==='yunxiao') foes[2].rage = 90;
    if (id==='shen_gongbao') add(foes[2],'def_down',.15);
    const before = structuredClone(state);
    const {preview} = arm(state,id);
    const targets = indices.map(i=>foes[i].uid);
    expect(preview.targetUids).toEqual(targets);
    expect(state.rngState).toBe(before.rngState);
    const events = executeArenaRound(state);
    expect(eventsOf(events,'cast')[0].targetUids).toEqual(targets);
    expect(new Set(eventsOf(events,'damage').filter(d=>d.sourceUid===hero.uid&&!d.isReaction&&!d.isDot)
      .map(d=>d.targetUid))).toEqual(new Set(targets));
  });

  it('holds the clones until an actual lethal hit, then opens all lanes', () => {
    const {state,hero,foes} = stage(['sun_wukong'], [3,4,5], {basic:true});
    const card = draw(state,'sun_wukong');
    expect(previewCardPlay(state,card.uid).targetUids).toEqual([foes[0].uid]);
    hero.hp = 1;
    const events = executeArenaRound(state);
    expect(eventsOf(events,'death_intercept')[0]?.targetUid).toBe(hero.uid);
    expect(previewCardPlay(state,card.uid).targetUids).toEqual(foes.map(f=>f.uid));
  });

  it('tracks a wounded backliner even when a healthy healer is present', () => {
    const {state,foes} = stage(['hou_yi'], [3,0,1]);
    foes[1].deityId = 'enemy_fox_spirit';
    foes[2].hp -= 2500;
    const {preview} = arm(state,'hou_yi');
    expect(preview.targetUids).toEqual([foes[2].uid]);
    expect(eventsOf(executeArenaRound(state),'cast')[0].targetUids).toEqual(preview.targetUids);
  });

  it('uses rage before the drain to choose the sole target of Yunxiao’s seal', () => {
    const {state,hero,foes} = stage(['yunxiao'], [3,4,5]);
    foes[2].rage = 100;
    const {cast,status} = action(state,hero);
    expect(cast.targetUids[0]).toBe(foes[2].uid);
    expect(status.filter(e=>e.kind==='seal').map(e=>e.targetUid)).toEqual([foes[2].uid]);
  });

  it('protects only one single strike on the same column behind a shielded Pangu', () => {
    const {state,hero,allies:[,protectedAlly]} = stage(['pangu',null,null,'baize'], [3,4], {enemy:'enemy_thunder_warden'});
    const events = executeArenaRound(state);
    const hits = eventsOf(events,'damage').filter(e=>e.sourceUid.startsWith('e_') && !e.isReaction && !e.isCounter);
    expect(hits.map(e=>e.targetUid)).toEqual([hero.uid,protectedAlly.uid]);
    expect(eventsOf(events,'status').filter(e=>e.label==='盘古·擎天代受')).toHaveLength(1);
    const apart = stage(['pangu',null,null,null,'baize'], [3], {enemy:'enemy_thunder_warden'});
    expect(eventsOf(executeArenaRound(apart.state),'status').some(e=>e.label==='盘古·擎天代受')).toBe(false);
  });

  it('makes Xingtian’s counter reliable below half but always respects the once-per-round limit', () => {
    const {state,hero} = stage(['xingtian'], [3,4,5], {basic:true});
    hero.hp = Math.round(hero.maxHp*.30);
    const events = executeArenaRound(state);
    expect(eventsOf(events,'damage').filter(e=>e.sourceUid===hero.uid && e.isCounter)).toHaveLength(1);
  });

  it('turns up to two of the other column occupant’s burdens into Bajie’s rage', () => {
    const {state,hero,allies:[,partner]} = stage(['zhu_bajie',null,null,'baize'], [3], {basic:true});
    add(partner,'atk_down',.12); add(partner,'spd_down',.15); add(partner,'stun');
    const {status,rage,events} = action(state,hero,'exclusive');
    expect(status.find(e=>e.label==='净化×2')?.targetUid).toBe(partner.uid);
    expect(rage.some(e=>e.targetUid===hero.uid && e.delta===30)).toBe(true);
    expect(eventsOf(events,'cast').some(e=>e.casterUid===partner.uid)).toBe(true);
  });
});

describe('V4 • Build around the team', () => {
  it.each(['ultimate','exclusive'] as const)('通天单人未证道也能布印、引爆并削怒 · %s',kind=>{
    const {state,hero,foes}=stage(['tongtian'],[3,4],{basic:true});
    for(const foe of foes){
      expect(getStatus(foe,'sword_mark')).toMatchObject({stacks:1,sourceId:hero.uid});
      foe.rage=90;
    }
    const atk=getEffectiveAtk(state,hero);
    const {bonus,rage}=action(state,hero,kind);
    for(const foe of foes){
      expect(bonus.filter(d=>d.targetUid===foe.uid && d.bonusLabel==='剑印')).toEqual([
        expect.objectContaining({amount:Math.round(atk*.90*3),isTrue:true})]);
      expect(rage.filter(e=>e.targetUid===foe.uid && e.delta<0).map(e=>e.delta)).toEqual([-40]);
      expect(getStatus(foe,'sword_mark')).toMatchObject({stacks:1,sourceId:hero.uid});
    }
  });

  it('普攻叠印不削怒，通天倒下后停止布印',()=>{
    const {state,hero,foes}=stage(['tongtian','laojun'],[3,4],{basic:true});
    for(const foe of foes)foe.rage=90;
    const {rage,status}=action(state,hero,'basic');
    expect(status.some(e=>e.kind==='sword_mark')).toBe(true);
    expect(rage.some(e=>e.delta<0)).toBe(false);
    hero.hp=0;
    hero.alive=false;
    for(const foe of foes)foe.statuses=foe.statuses.filter(s=>s.kind!=='sword_mark');
    executeArenaRound(state);
    expect(foes.every(f=>!getStatus(f,'sword_mark'))).toBe(true);
  });

  it('敌方通天也会布印，已证道的同列余剑不额外削怒',()=>{
    const rival=stage(['pangu'],[3],{enemy:'tongtian'});
    expect(getStatus(rival.hero,'sword_mark')?.sourceId).toBe(rival.foes[0].uid);
    const {state,hero,foes}=stage(['tongtian'],[3,0]);
    for(const foe of foes)foe.rage=100;
    const {bonus,rage}=action(state,hero);
    expect(bonus.filter(d=>d.bonusLabel==='余剑')).toHaveLength(2);
    for(const foe of foes)
      expect(rage.filter(e=>e.targetUid===foe.uid && e.delta<0).map(e=>e.delta)).toEqual([-40]);
  });

  it('剑印免疫或未达两层时不削怒，首领共享削怒上限',()=>{
    const {state,hero,foes}=stage(['tongtian'],[3,4,5],{basic:true});
    for(const foe of foes)foe.rage=90;
    foes[0].statuses=[];
    add(foes[0],'debuff_immunity');
    add(foes[1],'debuff_immunity');
    foes[2].isBoss=true;
    state.roundProcs!['drain:'+foes[2].uid]=BOSS_DRAIN_LIMIT-7;
    const {bonus,rage}=action(state,hero);
    expect(bonus.map(e=>e.targetUid)).toEqual([foes[1].uid,foes[2].uid]);
    expect(rage.filter(e=>e.targetUid!==hero.uid && e.delta<0).map(e=>e.delta)).toEqual([-7]);
  });

  it('only lets the first other metal attacker advance a sword mark on the same enemy', () => {
    const {state,hero,foes:[foe]} = stage(['tongtian','hou_yi','jiang_ziya'], [3], {basic:true});
    const events = executeArenaRound(state);
    expect(eventsOf(events,'status').filter(e=>e.label==='金鸣·续印')).toHaveLength(1);
    expect(getStatus(foe,'sword_mark')?.stacks).toBe(3);
    hero.spd = 999;
    const before=getEffectiveAtk(state,hero);
    const {bonus} = action(state,hero);
    expect(bonus.find(d=>d.bonusLabel==='剑印')?.amount).toBe(Math.round(before*.90*3));
    expect(getEffectiveAtk(state,hero)).toBeGreaterThan(before);
  });

  it('kindles a second opponent once when allied fire fills the third layer', () => {
    const {state,hero,foes} = stage(['hong_haier','nezha','sun_wukong'], [3,0,4], {basic:true});
    // Put all three strikes on the lone frontliner.
    foes[2].slot = 1;
    const first = executeArenaRound(state);
    expect(eventsOf(first,'status').some(e=>e.label==='三昧·引火')).toBe(false);
    const second = executeArenaRound(state);
    expect(eventsOf(second,'status').filter(e=>e.label==='三昧·引火')).toHaveLength(1);
    expect(getStatus(foes[1],'burn')?.sourceId).toBe(hero.uid);
    expect(getStatus(foes[2],'burn')).toBeUndefined();
  });

  it('fans out allied fires and sends one flame to the mirrored opposing slot only', () => {
    const {state,hero,allies,foes} = stage(['tieshan',null,null,null,'zhao_gongming'], [3,4,1], {basic:true});
    for (const u of allies) add(u,'burn',.2);
    const {status} = action(state,hero);
    expect(status.filter(e=>e.label==='芭蕉·熄火')).toHaveLength(2);
    // The mirror fires land before Zhao's subsequent tailwind can ignite a column.
    expect(status.filter(e=>e.applied&&e.kind==='burn').map(e=>e.targetUid)).toEqual([foes[0].uid,foes[2].uid]);
    expect(getStatus(foes[1],'burn')?.sourceId).toBe(allies[1].uid);
    expect(allies.every(u=>!getStatus(u,'burn'))).toBe(true);
  });

  it('reclaims a turn for Fuxi’s existing formation when the enemy array breaks', () => {
    const {state,hero,foes} = stage(['fuxi','niu_mowang'], [3,4], {basic:true,scrolls:['array_bagua','art_break_array']});
    state.spirit = 8;
    arm(state,'array_bagua');
    state.enemyArray = {...state.playerArray!, team:'enemy',anchorUid:foes[1].uid};
    const before = state.playerArray!.turnsLeft;
    const {events} = arm(state,'art_break_array');
    expect(state.playerArray!.turnsLeft).toBe(before+1);
    expect(eventsOf(events,'status').find(e=>e.label==='河图·续阵1轮')?.targetUid).toBe(hero.uid);
    expect(state.enemyArray).toBeNull();
  });

  it.each([1,2,6])('spends only banked wealth (%i), then earns one stack from Zhao’s exclusive', n => {
    const {state,hero,allies:[,friend]} = stage(['zhao_gongming','baize'], [3], {basic:true});
    state.zhaoWealthStacks = n;
    friend.hp = Math.round(friend.maxHp*.4);
    const {preview} = arm(state,hero.deityId);
    expect(preview.summaryText.includes('耗2财气')).toBe(n>=2);
    expect(state.zhaoWealthStacks).toBe(n);
    const events = executeArenaRound(state);
    expect(eventsOf(events,'status').filter(e=>e.kind==='undying' && e.targetUid===friend.uid)).toHaveLength(n>=2 ? 1 : 0);
    expect(state.zhaoWealthStacks).toBe(n+1-(n>=2 ? 2 : 0));
  });

  it('lets Guanyin free a controlled ally before tending an injured but unbound ally', () => {
    const {state,hero,allies:[,injured,bound]} = stage(['guanyin','nezha','baize'], [3], {basic:true});
    injured.hp = 2;
    add(bound,'stun');
    add(bound,'def_down',.2);
    const {events,cast} = action(state,hero,'basic');
    expect(cast.targetUids).toEqual([bound.uid]);
    expect(eventsOf(events,'cast').some(c=>c.casterUid===bound.uid)).toBe(true);
    expect(getStatus(bound,'def_down')).toBeDefined();
  });

  it('never redirects an offensive treasure onto a controlled ally when Guanyin leads', () => {
    const {state,allies:[,bound],foes} = stage(['guanyin','nezha'], [3], {relics:['fantian_yin']});
    add(bound,'stun');
    const {preview,events} = arm(state,'fantian_yin');
    expect(preview.targetUids).toEqual([foes[0].uid]);
    expect(eventsOf(events,'damage').map(d=>d.targetUid)).toEqual([foes[0].uid]);
  });

  it('excludes Jiang’s newly protected owner from Zhao’s immediate rescue preview', () => {
    const {state,hero,allies:[,other]} = stage(['zhao_gongming','jiang_ziya']);
    state.zhaoWealthStacks = 2;
    hero.hp = 1;
    const {preview} = arm(state,'zhao_gongming');
    expect(preview.beneficiaryUids).toContain(other.uid);
    expect(preview.summaryText).toContain('耗2财气护姜子牙');
    expect(getStatus(hero,'undying')).toBeDefined();
    expect(eventsOf(executeArenaRound(state),'status').some(e=>e.kind==='undying' && e.targetUid===other.uid)).toBe(true);
  });

  it.each([true,false])('brews exactly one elixir a round in the declared order (art first %s)', artFirst => {
    const {state,hero} = stage(['laojun','nezha'], [3], {basic:true,scrolls:['art_divine_focus','art_aegis_bell'],
      relics:['fantian_yin','jin_jiao_scissors']});
    add(hero,'def_down',.2);
    state.spirit = 9;
    const openingRage = hero.rage;
    const first = arm(state,artFirst ? 'art_divine_focus' : 'fantian_yin');
    expect(first.preview.summaryText).not.toContain('丹成');
    const next = arm(state,artFirst ? 'fantian_yin' : 'art_divine_focus');
    const expected = artFirst ? '丹成·全队净化1' : '丹成·全队回怒12';
    expect(next.preview.summaryText).toContain(expected);
    expect(eventsOf(next.events,'status').some(e=>e.label===expected)).toBe(true);
    expect(hero.rage-openingRage).toBe(artFirst ? 0 : 12);
    expect(!!getStatus(hero,'def_down')).toBe(!artFirst);
    const other = structuredClone(state);
    expect(arm(state,'jin_jiao_scissors').preview.summaryText).not.toContain('丹成');
    expect(arm(other,'art_aegis_bell').preview.summaryText).not.toContain('丹成');
  });

  it('lets Baize strip one buff after the third distinct curse, not before or twice', () => {
    const {state,foes:[foe]} = stage(['baize','nezha','hong_haier'], [3], {basic:true});
    add(foe,'wet'); add(foe,'crit_up',.4); add(foe,'atk_up',.25);
    const events = executeArenaRound(state);
    const seal = events.findIndex(e=>e.type==='status' && e.label==='万妖图·破法');
    expect(seal).toBeGreaterThan(events.findIndex(e=>e.type==='status' && e.kind==='burn' && e.targetUid===foe.uid));
    expect(eventsOf(events,'status').filter(e=>e.label==='万妖图·破法')).toHaveLength(1);
    expect(getStatus(foe,'atk_up')).toBeUndefined();
    expect(getStatus(foe,'crit_up')).toBeDefined();
  });

  it('skips full rage to bring a second ally to its ultimate before that ally acts', () => {
    const {state,hero,allies:[,full,ready]} = stage(['jiang_ziya','hou_yi','baize'], [3], {basic:true});
    full.rage = 100; ready.rage = 91;
    const {events,rage} = action(state,hero,'basic');
    expect(rage.find(e=>e.targetUid===ready.uid)?.value).toBe(100);
    expect(eventsOf(events,'cast').find(e=>e.casterUid===ready.uid)?.skillKind).toBe('ultimate');
  });
});


describe('V4 • 六将四宝', () => {
  const ids = ['pangu','zhu_bajie','xingtian','nuwa','yunxiao','yang_jian'];
  const relics = ['fantian_yin','jin_jiao_scissors','feng_huo_banner','yu_jing_bottle'];
  const scrolls = ['art_spirit_breath','art_shift_formation','array_bagua','guard_dinghai'];
  it.each([12,13,14])('derives the opening hand from the %i cards actually deployed', total => {
    const {state,allies,entry} = stage(ids, [3], {relics,scrolls:scrolls.slice(0,total-10)});
    const cards = [...state.hand,...state.drawPile];
    expect(cards).toHaveLength(total);
    expect(allies.map(a=>a.deityId)).toEqual(ids);
    expect(cards.filter(c=>c.category==='deity').map(c=>c.ownerDeityUid).sort()).toEqual(allies.map(a=>a.uid).sort());
    expect(state.equippedTreasureIds).toEqual(relics);
    expect(state.resonance.pattern).toBe('2-1-1');
    expect(state.hand).toHaveLength(4);
    expect(eventsOf(entry,'card_drawn')[0].cards).toEqual(state.hand);
    const before = structuredClone(state);
    const plan = planAutoTurn(state);
    expect(state).toEqual(before);
    before.drawPile.reverse();
    expect(planAutoTurn(before)).toEqual(plan);
    const next = executeArenaRound(state);
    expect(state.hand).toEqual(before.hand);
    expect(eventsOf(next,'card_drawn')).toHaveLength(0);
  });

  it('plays the fourth relic with exactly one tri-path refund and the sixth exclusive at full cost', () => {
    const {state,allies} = stage(ids, [3], {relics,scrolls});
    arm(state,relics[3]);
    expect(state.spirit).toBe(state.maxSpirit);
    arm(state,ids[5]);
    expect(state.spirit).toBe(state.maxSpirit - DEITIES.yang_jian.exclusive.cost);
    const casts = eventsOf(executeArenaRound(state),'cast');
    expect(casts.filter(c=>allies.some(u=>u.uid===c.casterUid))).toHaveLength(6);
    expect(casts.find(c=>c.casterUid===allies[5].uid)?.skillKind).toBe('exclusive');
  });

  it('does not reward duplicate heroes or relics with a larger draw', () => {
    const {state} = stage([...ids.slice(0,5),ids[0]], [3], {relics:[...relics.slice(0,3),relics[0]],scrolls});
    expect(state.hand).toHaveLength(4);
    expect(state.drawPile).toHaveLength(8);
    expect(state.units.filter(u=>u.team==='player')).toHaveLength(5);
  });
});

describe('V4 • 五色造化', () => {
  it('seeds the lowest ally, advances on casts and snapshots each stage independently', () => {
    const {state,entry,hero,allies:[,friend]} = stage(['nuwa','baize']);
    expect(hero.creationStacks).toBe(1);
    expect(friend.creationStacks).toBeUndefined();
    friend.hp = 1;
    const first = action(state,hero,'basic');
    const snapshots = eventsOf(first.events,'status').filter(e=>e.targetUid===friend.uid && e.label.startsWith('造化'));
    expect(snapshots.map(e=>e.creationStacksAfter)).toEqual([1,2]);
    expect(friend.creationStacks).toBe(2);
    const second = action(state,hero,'ultimate');
    expect(eventsOf(second.slice,'status').find(e=>e.targetUid===friend.uid && e.label==='造化·回春')?.creationStacksAfter).toBe(3);
    expect(eventsOf(entry,'status').find(e=>e.targetUid===hero.uid && e.label==='造化·护身')?.creationStacksAfter).toBe(1);
    expect(hero.creationStacks).toBe(2);
  });

  it('reduces direct damage at one stone and restores HP from three, even after the caster falls', () => {
    const strikes:number[] = [];
    for (const n of [0,1,2,3,4]) {
      const {state,hero,allies:[,nuwa]} = stage(['hou_yi',null,null,'nuwa']);
      nuwa.alive = false;
      nuwa.hp = 0;
      hero.creationStacks = n;
      hero.hp = Math.round(hero.maxHp*.5);
      const events = executeArenaRound(state);
      strikes.push(eventsOf(events,'damage').find(e=>e.targetUid===hero.uid)!.effective!);
      const regen = eventsOf(events,'heal').filter(e=>e.targetUid===hero.uid && e.sourceUid===nuwa.uid);
      expect(regen.map(e=>e.amount)).toEqual(n>=3 ? [Math.round(hero.maxHp*.06)] : []);
    }
    expect(Math.abs(strikes[1]-strikes[0]*.94)).toBeLessThanOrEqual(1);
    expect(new Set(strikes.slice(1)).size).toBe(1);
  });

  it.each([true,false])('spends five stones before Tang and only an awakened gift crosses the column (base %s)', basic => {
    const {state,hero,allies:[,nuwa,partner,monk],foes} = stage(
      ['hou_yi',null,'nuwa','baize',null,'tang_sanzang'], [3], {basic});
    hero.creationStacks = 5;
    add(nuwa,'stun');
    if (!basic) add(monk,'stun');
    foes[0].atk = 1000000;
    const events = executeArenaRound(state);
    const saves = eventsOf(events,'death_intercept');
    expect(saves).toHaveLength(1);
    expect(saves[0]).toMatchObject({targetUid:hero.uid,label:'造化·补天续命',healAmount:Math.round(hero.maxHp*.3)});
    const reset = events[events.indexOf(saves[0])+1];
    expect(reset).toMatchObject({type:'status',targetUid:hero.uid,creationStacksAfter:0});
    expect(partner.creationStacks ?? 0).toBe(basic ? 0 : 2);
    expect(monk.passiveUsed).toBe(false);
    expect(eventsOf(events,'death').some(e=>e.targetUid===hero.uid)).toBe(false);
  });

  it('spends a timed guard first, caps transmission and never chains a single lethal strike', () => {
    const {state,hero,allies:[,partner],foes} = stage(['hou_yi',null,null,'nuwa'], [3,4]);
    hero.creationStacks = 5;
    partner.creationStacks = 4;
    add(hero,'undying');
    add(partner,'stun');
    for (const f of foes) f.atk = 1000000;
    const events = executeArenaRound(state);
    expect(eventsOf(events,'death_intercept').map(e=>e.label)).toEqual(['补天不屈','造化·补天续命']);
    expect(partner.creationStacks).toBe(5);
    expect(eventsOf(events,'status').filter(e=>e.label==='造化·补天' && e.targetUid===partner.uid)).toHaveLength(1);
  });

  it('previews the same fallen allies who are actually restored and blessed', () => {
    const {state,hero,allies} = stage(['nuwa','nezha','yang_jian']);
    for (const u of allies.slice(1)) { u.alive = false; u.hp = 0; }
    const {preview} = arm(state,'nuwa');
    expect(preview.summaryText).toContain('复活1人');
    expect(preview.beneficiaryUids).toEqual(allies.slice(0,2).map(u=>u.uid));
    const events = executeArenaRound(state);
    expect(eventsOf(events,'cast').find(c=>c.casterUid===hero.uid)?.targetUids).toEqual(preview.beneficiaryUids);
    expect(allies[1].creationStacks).toBeGreaterThanOrEqual(1);
    expect(allies[2].alive).toBe(false);
  });
});

describe('证道输出追击', () => {
  it.each(['shield','burn'] as const)('哪吒命中已有 %s 的目标只触发一次莲火', kind=>{
    const {state,hero,foes:[foe]}=stage(['nezha']);
    add(foe,kind,kind==='shield'?50000:.1);
    const hits=action(state,hero).bonus.filter(e=>e.bonusLabel==='莲火破障');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({isTrue:true,shieldAbsorbed:0});
  });
  it('哪吒本次点燃不提前结算，鲲鹏不靠闪避就能追击', ()=>{
    const fire=stage(['nezha']);
    expect(action(fire.state,fire.hero).bonus.some(e=>e.bonusLabel==='莲火破障')).toBe(false);
    const wind=stage(['kunpeng'],[3,0,1]);
    expect(action(wind.state,wind.hero).bonus.filter(e=>e.bonusLabel==='扶摇追击')).toHaveLength(1);
  });
  it('天眼对空怒或首领追加破军，普通有怒目标仍只贯列', ()=>{
    for(const [boss,rage] of [[true,60],[false,0],[false,60]] as const){
      const {state,hero,foes:[foe]}=stage(['yang_jian']);
      foe.rage=rage;
      foe.isBoss=boss;
      const hits=action(state,hero).bonus;
      expect(hits.filter(e=>e.bonusLabel==='天眼贯列')).toHaveLength(1);
      expect(hits.filter(e=>e.bonusLabel==='天眼破军')).toHaveLength(boss||!rage?1:0);
    }
  });
});

describe('证道坦克与同列联动',()=>{
  it('牛魔王每轮只反击一次，给同列后排一面盾',()=>{
    const {state,hero,allies:[,friend]}=stage(['niu_mowang',null,null,'yang_jian'],[3,4,5]);
    const {events}=action(state,hero,'basic');
    const hits=eventsOf(events,'damage').filter(e=>e.bonusLabel==='撼山反击');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({sourceUid:hero.uid,isCounter:true});
    expect(eventsOf(events,'shield').filter(e=>e.sourceUid===hero.uid&&e.targetUid===friend.uid)).toHaveLength(1);
    expect(eventsOf(events,'rage').some(e=>e.targetUid===hero.uid&&e.delta===14)).toBe(true);
  });
  it('龙鳞护心分给同列主攻和另一名队友，不给同一人重复加盾',()=>{
    const {entry,hero,allies:[,wing,carry]}=stage(['ao_bing','nezha',null,'yang_jian']);
    const wards=eventsOf(entry,'shield').filter(e=>e.sourceUid===hero.uid);
    expect(wards.map(e=>[e.targetUid,e.amount])).toEqual([
      [carry.uid,Math.min(carry.maxHp,Math.round(hero.maxHp*.23))],[wing.uid,Math.round(hero.maxHp*.06)]
    ]);
  });
  it('申公豹只在成功扩散时给另一名队友加一次盾和怒气',()=>{
    for(const slots of [[3],[3,4,5]]){
      const {state,hero,allies:[,friend]}=stage(['shen_gongbao','yang_jian'],slots);
      const {slice,rage}=action(state,hero);
      expect(eventsOf(slice,'shield').filter(e=>e.targetUid===friend.uid)).toHaveLength(slots.length>1?1:0);
      expect(rage.filter(e=>e.targetUid===friend.uid&&e.delta===12)).toHaveLength(slots.length>1?1:0);
    }
  });
  it('哪吒以命中前灼烧层数结算追击，上限三层',()=>{
    for(const stacks of [1,2,3,4]){
      const {state,hero,foes:[foe]}=stage(['nezha']);
      add(foe,'burn',.1);
      getStatus(foe,'burn')!.stacks=stacks;
      const atk=getEffectiveAtk(state,hero);
      const extra=action(state,hero).bonus.find(e=>e.bonusLabel==='莲火破障');
      expect(extra?.amount).toBe(Math.round(atk*(1.1+.15*Math.min(stacks,3))));
    }
  });
});
