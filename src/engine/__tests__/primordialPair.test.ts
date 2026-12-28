import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { deityAspect } from '../../data/apotheosis';
import { CHAMPIONS } from '../../data/ascendantSkills';
import { demonFury, DEITIES, SUMMON_DEITY_IDS } from '../../data/deities';
import type { BattleEvent, BattleState, BattleUnit, StatusKind } from '../../types';
import { recoveryFactor, thunderRatio } from '../limits';
import { canRevive } from '../battleSummaryHelpers';
import { resolveThunder, createBattleState, executeArenaRound, getEffectiveAtk, getStatus, playCard, previewCardPlay } from '../battleEngine';
import { createFreshSave } from '../saveManager';
import { computeDeityStats } from '../progression';
import { searchTurn } from '../autoPlanner';

function battle(ids: string[], awakened=false, slots=[3], enemy='enemy_yaksha') {
  const save=createFreshSave(0);
  save.formation=Array.from({length:6},(_,i)=>ids[i] ?? null);
  save.equippedTreasures=[null,null,null,null];
  save.deckScrolls=[];
  for (const id of ids) save.roster[id]={id,level:20,stars:3,realm:2,skillLv:1,awakened};
  const enemies=slots.map(slot=>({deityId:enemy,slot,level:1,hpMult:1000,atkMult:.1}));
  const {state,events}=createBattleState({...CAMPAIGN_STAGES[0],enemies},save,3141);
  const allies=state.units.filter(u=>u.team==='player');
  const foes=state.units.filter(u=>u.team==='enemy');
  const hero=allies[0];
  hero.spd=900;
  return {state,entry:events,hero,allies,foes,save};
}

function grant(u: BattleUnit,kind: StatusKind,value=1) {
  u.statuses.push({id:kind,sourceId:u.uid,kind,value,stacks:1,turns:2});
}

function exclusive(state: BattleState, hero: BattleUnit) {
  const card=state.hand.find(c=>c.ownerDeityUid===hero.uid)!;
  const preview=previewCardPlay(state,card.uid);
  expect(playCard(state,card.uid).ok).toBe(true);
  return preview;
}

describe('紫霄道魔',()=>{
  it('两位均可召唤，罗睺魔祖与首领的技能和证道相互独立',()=>{
    for (const [id,title] of [['hongjun','天道化身'],['luohou','无相魔祖']]) {
      expect(SUMMON_DEITY_IDS).toContain(id);
      expect(CHAMPIONS[id]).toBeUndefined();
      expect(DEITIES[id].rarity).toBe(4);
      expect(deityAspect(id,true).title).toBe(title);
    }
    expect(SUMMON_DEITY_IDS).not.toContain('boss_luohou');
    expect(DEITIES.boss_luohou.playable).toBe(false);
    expect(DEITIES.boss_luohou.exclusive.skill.id).not.toBe(DEITIES.luohou.exclusive.skill.id);
  });

  it('紫霄只给四人开局怒，双祖只提高彼此暴击',()=>{
    const {state,allies,save}=battle(['hongjun','luohou','tongtian','yuanshi','laojun','pangu']);
    expect(state.playerSynergies.map(b=>b.id).sort()).toEqual(['daomo','sanqing','zixiao']);
    expect(allies.map(u=>u.rage)).toEqual([51,36,51,51,51,36]);
    for(const [i,u] of allies.entries()) {
      expect(u.crit).toBeCloseTo(computeDeityStats(save.roster[u.deityId]).crit+(i<2?.10:0));
    }
    const short=battle(['hongjun','tongtian','yuanshi']);
    expect(short.allies[1].swordWill).toBe(1);
    expect(short.state.playerSynergies).toHaveLength(0);
    expect(short.allies.map(u=>u.rage)).toEqual([36,36,36]);
  });

  it.each([false,true])('天道按轮增长，最大气血与现量同帧，老君延寿独立加算，证道=%s',awakened=>{
    const {hero,state,entry,allies,save}=battle(['hongjun','laojun'],awakened);
    const opening=awakened?3:1;
    const max=Math.round(computeDeityStats(save.roster.hongjun).hp*1.2);
    expect(hero.daoStacks).toBe(opening);
    expect(allies.map(u=>u.rage)).toEqual(awakened?[25,25]:[0,0]);
    expect(getEffectiveAtk(state,allies[1])).toBe(Math.round(allies[1].atk*(1+.10*opening)));
    expect(getEffectiveAtk(state,hero)).toBe(Math.round(hero.atk*(awakened?1.25:1)));
    expect(hero.maxHp).toBe(max+Math.round(max*.08*opening));
    expect(hero.hp).toBe(hero.maxHp);
    const frame=entry.find(e=>e.type==='status' && e.targetUid===hero.uid);
    expect(frame).toMatchObject({daoStacksAfter:opening,hpAfter:hero.hp,maxHpAfter:hero.maxHp});
    allies[1].rage=100;
    grant(hero,'shield',1000000);
    hero.statuses[hero.statuses.length-1].turns=10;
    for (let round=1;round<=6;round++) executeArenaRound(state);
    expect(hero.daoStacks).toBe(5);
    expect(hero.maxHp).toBe(max+Math.round(max*.26)+Math.round(max*.40));
    expect(frame).toMatchObject({daoStacksAfter:opening});
  });

  it('造化玉碟预览命中敌方及友方，净化驱散、护盾与回怒均实际结算',()=>{
    const {state,hero,allies,foes}=battle(['hongjun','yang_jian'],false,[3,4]);
    for (const u of allies) grant(u,'atk_down',.1);
    for (const u of foes) grant(u,'atk_up',.1);
    const preview=exclusive(state,hero);
    expect(preview.targetUids).toEqual(foes.map(u=>u.uid));
    expect(preview.beneficiaryUids).toEqual(allies.map(u=>u.uid));
    const events=executeArenaRound(state);
    for (const u of allies) {
      expect(getStatus(u,'atk_down')).toBeUndefined();
      expect(events).toContainEqual(expect.objectContaining({type:'rage',targetUid:u.uid,delta:20}));
      expect(events).toContainEqual(expect.objectContaining({type:'shield',targetUid:u.uid,sourceUid:hero.uid}));
    }
    for (const u of foes) expect(getStatus(u,'atk_up')).toBeUndefined();
  });

  it('同轮连续扣血逐次跌境，全队同步回落，轮初重新晋升',()=>{
    const {state,hero,allies:[,friend]}=battle(['hongjun','laojun'],true,[3,4,5]);
    friend.slot=5;
    hero.daoStacks=5;
    const events=executeArenaRound(state);
    const tiers=events.flatMap(e=>e.type==='status' && e.targetUid===hero.uid && e.daoStacksAfter ? [e.daoStacksAfter] : []);
    expect(tiers).toEqual(expect.arrayContaining([4,3,2]));
    expect(hero.daoStacks).toBe(3);
    expect(friend.daoStacks).toBe(hero.daoStacks);
  });

  it('反震与灼烧分别掉层，达到一层后不再降低',()=>{
    const {state,hero}=battle(['hongjun'],true,[3],'donghuang');
    grant(hero,'burn');
    const events=executeArenaRound(state);
    const hits=events.filter(e=>e.type==='damage' && e.targetUid===hero.uid && (e.effective??0)>0);
    expect(hits).toEqual(expect.arrayContaining([expect.objectContaining({isCounter:true}),expect.objectContaining({isDot:true})]));
    const tiers=events.flatMap(e=>e.type==='status' && e.targetUid===hero.uid && e.label?.startsWith('跌境') ? [e.daoStacksAfter] : []);
    expect(tiers).toEqual([2,1]);
  });

  it('天雷扣血只掉一层，不因队友气血上限回落连锁跌境',()=>{
    const {state,hero,allies:[,friend]}=battle(['hongjun','laojun'],true);
    state.round=31;
    const cap=friend.maxHp;
    resolveThunder(state,[]);
    expect(hero.daoStacks).toBe(2);
    expect(friend.daoStacks).toBe(2);
    expect(friend.maxHp).toBeLessThan(cap);
    expect(friend.hp/friend.maxHp).toBeCloseTo(.9,3);
  });

  it.each(['basic','exclusive','ultimate'])('五重 %s 必中穿盾且为真伤',kind=>{
    const {state,hero,foes:[foe]}=battle(['hongjun'],true,[3],'kunpeng');
    grant(foe,'shield',999999);
    hero.daoStacks=5;
    if(kind==='ultimate')hero.rage=100;
    if(kind==='exclusive')exclusive(state,hero);
    const impact=executeArenaRound(state).find(e=>e.type==='damage' && e.sourceUid===hero.uid);
    expect(impact).toMatchObject({isTrue:true,shieldAbsorbed:0});
    expect(impact?.type==='damage' && impact.effective).toBeGreaterThan(0);
  });

  it('紫霄一指只疗最低血比友方，天道从满层轮初起每轮回20怒',()=>{
    const {state,hero,allies:[,friend]}=battle(['hongjun','yang_jian'],true);
    grant(hero,'shield',100000);
    hero.statuses[hero.statuses.length-1].turns=5;
    friend.hp=300;
    const first=executeArenaRound(state);
    expect(first.filter(e=>e.type==='heal').filter(e=>e.sourceUid===hero.uid).map(e=>e.targetUid)).toEqual([friend.uid]);
    const received=(events:typeof first)=>events.filter(e=>e.type==='rage')
      .filter(e=>e.delta===20&&(e.targetUid===hero.uid||e.targetUid===friend.uid)).map(e=>e.targetUid);
    expect(hero.daoStacks).toBe(4);
    expect(received(first)).toEqual([]);
    for (let i=0;i<2;i++) {
      hero.rage=friend.rage=0;
      const next=executeArenaRound(state);
      expect(hero.daoStacks).toBe(5);
      expect(received(next)).toEqual([hero.uid,friend.uid]);
    }
  });

  it.each([false,true])('天道无极按实际缺额给全队回复10怒，证道=%s',awakened=>{
    const {state,hero,allies:[,friend,full]}=battle(['hongjun','yang_jian','nezha'],awakened);
    hero.rage=100;
    friend.rage=95;
    full.rage=100;
    const round=executeArenaRound(state);
    const cast=round.findIndex(e=>e.type==='cast');
    const end=round.findIndex((e,i)=>i>cast&&e.type==='cast');
    const income=round.slice(cast,end).filter(e=>e.type==='rage'&&e.delta>0);
    expect(round[cast]).toMatchObject({casterUid:hero.uid,skillKind:'ultimate'});
    expect(income).toContainEqual(expect.objectContaining({targetUid:hero.uid,delta:10}));
    expect(income).toContainEqual(expect.objectContaining({targetUid:friend.uid,delta:5}));
    expect(income).not.toContainEqual(expect.objectContaining({targetUid:full.uid}));
    expect(DEITIES.hongjun.passive.desc).toContain('全队回20怒');
    expect(DEITIES.hongjun.ultimate.desc).toContain('回复10点怒气');
  });

  it.each([[true,5,0],[false,5,0],[true,4,1]] as const)('五重强技穿盾，证道=%s 层数=%i', (awakened,stacks,blocked)=>{
    const {state,hero,foes:[foe]}=battle(['hongjun'],awakened);
    hero.daoStacks=stacks;
    hero.rage=100;
    hero.hp=1000;
    grant(foe,'shield',100000);
    const events=executeArenaRound(state);
    const impact=events.find(e=>e.type==='damage' && e.sourceUid===hero.uid);
    expect(impact?.type==='damage' && impact.shieldAbsorbed>0).toBe(!!blocked);
    expect(events.find(e=>e.type==='cast')).toMatchObject({skillKind:'ultimate'});
    expect(events.some(e=>e.type==='heal' && e.sourceUid===hero.uid)).toBe(true);
    expect(getStatus(hero,'def_up')?.value).toBe(.20);
  });
});

describe('以杀证道',()=>{
  it.each([['basic',.4],['exclusive',.5],['ultimate',.6]] as const)('%s 只用实际扣血吸血，排除护盾与溢杀',(kind,ratio)=>{
    const {state,hero,foes:[foe]}=battle(['luohou']);
    hero.hp=123;
    foe.hp=100;
    grant(foe,'shield',45);
    if(kind==='exclusive') exclusive(state,hero);
    if(kind==='ultimate') hero.rage=100;
    const events=executeArenaRound(state);
    expect(events.find(e=>e.type==='damage')).toMatchObject({effective:100,shieldAbsorbed:kind==='exclusive'?0:45});
    expect(hero.hp).toBe(123+100*ratio);
    expect(hero.statsHealed).toBe(100*ratio);
    expect(hero.demonSouls).toEqual([foe.uid]);
  });

  it('同次群攻共用出招倍率，六杀封顶五层，历史帧不回写',()=>{
    const {state,hero,foes}=battle(['luohou'],false,[3,4,5,0,1,2]);
    hero.crit=0;
    hero.rage=100;
    for (const foe of foes) foe.hp=1;
    const events=executeArenaRound(state);
    const hits=events.filter(e=>e.type==='damage');
    expect(new Set(hits.slice(0,3).map(e=>e.amount)).size).toBe(1);
    expect(hero.demonSouls).toEqual(foes.slice(0,5).map(u=>u.uid));
    expect(events.filter(e=>e.type==='status' && e.demonSoulsAfter).map(e=>e.type==='status' && e.demonSoulsAfter)).toEqual([1,2,3,4,5]);
  });

  it('队友阵亡、女娲复活、同一人再次阵亡只计一层',()=>{
    const {state,allies:[ally,mother,demon],foes:[foe]}=battle(['leizhenzi','nuwa','luohou']);
    mother.slot=4;
    demon.slot=5;
    foe.atk=1e6;
    expect(executeArenaRound(state).filter(e=>e.type==='death').map(e=>e.targetUid)).toEqual([ally.uid]);
    expect(demon.demonSouls).toEqual([ally.uid]);
    exclusive(state,mother);
    const second=executeArenaRound(state);
    expect(second).toContainEqual(expect.objectContaining({type:'heal',targetUid:ally.uid,revive:true}));
    expect(second).toContainEqual(expect.objectContaining({type:'death',targetUid:ally.uid}));
    expect(demon.demonSouls).toEqual([ally.uid]);
  });

  it.each(['nuwa','guanyin'])('%s 跳过已复活三次的队友，预览与真实目标一致', id=>{
    const {state,allies:[spent,last,caster],foes:[foe]}=battle(['yang_jian','hou_yi',id]);
    foe.maxHp=foe.hp=1e7;
    for(const u of [spent,last]) {u.alive=false;u.hp=0;}
    spent.revivals=3;
    last.revivals=2;
    const preview=exclusive(state,caster);
    expect(preview.beneficiaryUids).not.toContain(spent.uid);
    expect(preview.beneficiaryUids).toContain(last.uid);
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='heal'&&e.revive).map(e=>e.type==='heal'&&e.targetUid)).toEqual([last.uid]);
    expect(spent.alive).toBe(false);
    expect(last.revivals).toBe(3);
    const fresh=battle(['yang_jian','hou_yi',id]);
    expect(fresh.allies[1].revivals??0).toBe(0);
  });

  it('证道女娲复活全队时仍按每位阵亡者独立计数',()=>{
    const {state,allies:[spent,last,first,mother],foes:[foe]}=battle(['yang_jian','hou_yi','baize','nuwa'],true);
    foe.maxHp=foe.hp=1e7;
    for(const u of [spent,last,first]) {u.alive=false;u.hp=0;}
    spent.revivals=3;
    last.revivals=2;
    mother.rage=100;
    mother.plannedAction='ultimate';
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='heal'&&e.revive)).toHaveLength(2);
    expect([spent.revivals,last.revivals,first.revivals]).toEqual([3,3,1]);
    expect(spent.alive).toBe(false);
  });

  it('雷劫从31轮开始逐轮压制恢复，双方同伤，雷亡不能复活',()=>{
    const rounds=Array.from({length:11},(_,i)=>i+30);
    expect(rounds.map(thunderRatio)).toEqual([0,.1,.15,.2,.25,.35,.45,.6,.8,1,1.5]);
    expect(rounds.map(recoveryFactor)).toEqual([1,.8,.7,.6,.5,.4,.3,.2,.1,0,0]);
    const {state,hero,foes:[foe]}=battle(['luohou','nuwa','sun_wukong'],true,[3],'nezha');
    state.round=31;
    for(const u of [hero,foe]){
      u.hp=1;
      grant(u,'undying');
      grant(u,'shield',u.maxHp);
      grant(u,'def_up');
      u.creationStacks=99;
    }
    foe.isBoss=true;
    resolveThunder(state,[]);
    for(const u of [hero,foe]){
      expect(u.hp).toBe(0);
      expect(u.thunderFallen).toBe(true);
      expect(getStatus(u,'shield')).toBeUndefined();
      expect(canRevive(u)).toBe(false);
    }
  });

  it('女娲证道群体复活只救普通阵亡者，雷劫亡者不在目标中',()=>{
    const {state,allies:[mother,lost,ordinary]}=battle(['nuwa','sun_wukong','nezha'],true);
    state.round=31;
    lost.hp=1;
    resolveThunder(state,[]);
    ordinary.alive=false;
    ordinary.hp=0;
    mother.rage=100;
    mother.plannedAction='ultimate';
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='heal' && e.revive)).toEqual([
      expect.objectContaining({targetUid:ordinary.uid,amount:Math.round(ordinary.maxHp*.6*.8)})]);
    expect(lost.alive).toBe(false);
  });

  it.each([30,31,38,39,40])('第 %i 轮再生和新增盾遵循当轮压制',round=>{
    const {state,hero,foes:[foe]}=battle(['yang_jian']);
    state.round=round;
    hero.maxHp=100000;
    hero.hp=70000;
    foe.atk=1;
    grant(hero,'regen',.1);
    const events=executeArenaRound(state);
    const restored=events.filter(e=>e.type==='heal'&&e.targetUid===hero.uid);
    if(round>=39)expect(restored).toHaveLength(0);
    else expect(restored).toContainEqual(expect.objectContaining({amount:10000*recoveryFactor(round)}));
    const guard=battle(['pangu']);
    guard.state.round=round;
    guard.hero.maxHp=guard.hero.hp=100000;
    guard.foes[0].atk=1;
    const shields=executeArenaRound(guard.state).filter(e=>e.type==='shield'&&e.targetUid===guard.hero.uid);
    if(round>=39)expect(shields).toHaveLength(0);
    else expect(shields).toContainEqual(expect.objectContaining({amount:Math.round(16000*recoveryFactor(round))}));
  });

  it('双方同时阵亡不受遍历顺序、首领上限影响，完全平局可重放',()=>{
    for(const round of [39,40,50])for(const reverse of [true,false])for(const seed of [12,13]){
      const {state,hero,foes:[foe]}=battle(['sun_wukong'],true);
      state.seed=seed;
      state.round=round;
      if(reverse)state.units.reverse();
      foe.hp=foe.maxHp;
      hero.hp=round===39?1:hero.maxHp;
      resolveThunder(state,[]);
      expect(state.phase).toBe('finished');
      expect(state.winner).toBe(round===39||seed===13?'enemy':'player');
      expect(state.judgment).toBe(round===39?'health':'lot');
    }
  });

  it('第40轮常规致死也无法触发替身、造化或不屈',()=>{
    const {state,hero,foes:[foe]}=battle(['sun_wukong'],true);
    state.round=40;
    grant(hero,'undying');
    hero.creationStacks=99;
    hero.hp=1;
    foe.atk=1e8;
    const events=executeArenaRound(state);
    expect(events.some(e=>e.type==='death_intercept')).toBe(false);
    expect(hero.thunderFallen).toBeFalsy();
    expect(state.winner).toBe('enemy');
  });

  it('异常超额气血未被雷劫击穿时，第50轮仍裁决且仅结算一次',()=>{
    const {state,hero,foes:[foe]}=battle(['yang_jian']);
    state.round=50;
    hero.hp=hero.maxHp*3;
    foe.hp=foe.maxHp*2;
    const events:BattleEvent[]=[];
    resolveThunder(state,events);
    expect(state.phase).toBe('finished');
    expect(state.winner).toBe('player');
    expect(events.filter(e=>e.type==='battle_end')).toHaveLength(1);
    expect(executeArenaRound(state)).toHaveLength(0);
  });

  it('三清只加基础属性，元始不再布印，老君不再额外加盾',()=>{
    const {state,hero,allies,foes,entry}=battle(['tongtian','yuanshi','laojun'],true,[3,4]);
    expect(entry.some(e=>e.type==='shield')).toBe(false);
    for(const foe of foes) {
      expect(getStatus(foe,'sword_mark')?.sourceId).toBe(hero.uid);
      foe.rage=80;
    }
    hero.rage=100;
    hero.plannedAction='ultimate';
    const events=executeArenaRound(state);
    expect(events.some(e=>e.type==='shield' && e.sourceUid===allies[2].uid)).toBe(false);
    expect(hero.statsControl).toBeGreaterThan(0);
    for(const foe of foes)expect(getStatus(foe,'sword_mark')?.sourceId).not.toBe(allies[1].uid);
  });

  it('雷劫按气血上限扣血，不吃防御或护盾',()=>{
    const {state,allies:[hero],foes:[foe]}=battle(['yang_jian']);
    foe.maxHp=foe.hp=1e7;
    hero.def=1e7;
    state.round=31;
    hero.statuses.push({kind:'shield',id:'ward',sourceId:hero.uid,value:hero.maxHp,turns:4,stacks:1});
    const events=executeArenaRound(state);
    expect(events).toContainEqual(expect.objectContaining({type:'damage',targetUid:hero.uid,
      sourceUid:'env',amount:Math.round(hero.maxHp*.1),shieldAbsorbed:0,isTrue:true,bonusLabel:'雷劫'}));
  });

  it('敌方保命与其他人补刀不算罗睺亲杀',()=>{
    const {hero,state,foes:[foe]}=battle(['luohou','yang_jian'],false,[3],'nezha');
    foe.hp=foe.maxHp=10;
    const events=executeArenaRound(state);
    expect(events.some(e=>e.type==='death_intercept')).toBe(true);
    expect(events.some(e=>e.type==='death' && e.killerUid!==hero.uid)).toBe(true);
    expect(hero.demonSouls).toBeUndefined();
  });

  it('罗睺借用自身名义反弹的荆棘伤害保留敌人最后一点气血',()=>{
    const {hero,state,foes:[foe]}=battle(['luohou']);
    grant(hero,'stun');
    grant(hero,'thorns',.5);
    foe.hp=1;
    const events=executeArenaRound(state);
    expect(events).not.toContainEqual(expect.objectContaining({type:'damage',sourceUid:hero.uid,isCounter:true}));
    expect(events).not.toContainEqual(expect.objectContaining({type:'death',targetUid:foe.uid}));
    expect(hero.demonSouls).toBeUndefined();
  });

  it('弑神破军打同一排并破敌阵，三招无视75%防御',()=>{
    const {hero,state,foes}=battle(['luohou'],false,[3,4,0]);
    hero.crit=0;
    for (const u of foes) u.def=1040;
    // At 75% penetration an enemy with 1040 defence retains 260, reducing
    // damage by exactly half compared with the same unarmoured formation.
    for (const kind of ['basic','exclusive','ultimate']) {
      const compare=(unarmoured:boolean)=>{
        const variant=structuredClone(state);
        const actor=variant.units[0];
        if (unarmoured) for (const foe of variant.units.slice(1)) foe.def=0;
        if (kind==='ultimate') actor.rage=100;
        if (kind==='exclusive') {
          variant.enemyArray={name:'八卦',team:'enemy',scrollId:'array_bagua',anchorUid:foes[0].uid,
            effectKey:'bagua_iron_array',turnsLeft:2,propId:'bagua',teamBonusDesc:'',anchorBonusDesc:'',backlashDesc:''};
          const preview=exclusive(variant,actor);
          expect(preview.targetUids).toEqual(foes.slice(0,2).map(u=>u.uid));
        }
        const events=executeArenaRound(variant);
        if (kind==='exclusive') expect(events.some(e=>e.type==='array_broken')).toBe(true);
        return events.filter(e=>e.type==='damage')[0].amount;
      };
      expect(Math.abs(compare(false)*2-compare(true))).toBeLessThanOrEqual(1);
    }
  });

  it('同阵增攻随生死即时生效，敌我分离，首领不带光环，逐轮增伤封顶',()=>{
    const {state,hero,allies:[,demon],foes:[foe]}=battle(['yang_jian','luohou'],false,[3],'boss_luohou');
    for(const u of [hero,demon,foe]) u.atk=1000;
    expect(getEffectiveAtk(state,hero)).toBe(1200);
    expect(getEffectiveAtk(state,demon)).toBe(1200);
    expect(getEffectiveAtk(state,foe)).toBe(1000);
    demon.alive=false;
    expect(getEffectiveAtk(state,hero)).toBe(1000);
    demon.alive=true;
    expect(getEffectiveAtk(state,hero)).toBe(1200);
    expect([1,2,3,6,31].map(demonFury)).toEqual([0,5,10,25,25]);
  });

  it('证道满血复生只触发一次，第三轮与五层魔威相加至285%，不叠乘',()=>{
    const {state,hero,foes:[foe]}=battle(['luohou'],true);
    hero.crit=0;
    foe.atk=1e6;
    state.round=2;
    const first=executeArenaRound(state);
    expect(hero.hp).toBe(hero.maxHp);
    expect(hero.rage).toBe(100);
    expect(first).toContainEqual(expect.objectContaining({type:'death_intercept',targetUid:hero.uid,healAmount:hero.maxHp}));
    expect(first).toContainEqual(expect.objectContaining({type:'status',targetUid:hero.uid,demonRebornAfter:true}));
    expect(first.some(e=>e.type==='death')).toBe(false);
    const normal=first.filter(e=>e.type==='damage')[0].amount;
    hero.demonSouls=['a','b','c','d','e'];
    hero.rage=0;
    const next=executeArenaRound(state);
    expect(next.some(e=>e.type==='death_intercept')).toBe(false);
    expect(next.some(e=>e.type==='death' && e.targetUid===hero.uid)).toBe(true);
    expect(Math.abs(next.filter(e=>e.type==='damage')[0].amount-normal*2.85/1.05)).toBeLessThanOrEqual(2);
  });

  it('在场时队友受疗和护体效果降低，离场时原有增益恢复，自身无代价',()=>{
    const {state,hero,allies:[,demon],foes:[foe]}=battle(['yang_jian','luohou']);
    foe.intent = {...foe.intent!,targetUids:[hero.uid],targetSlots:[hero.slot]};
    foe.crit=0;
    foe.atk=1500;
    for (const u of [hero,demon]) {
      u.maxHp=10000;
      u.hp=5000;
      grant(u,'regen',.1);
      grant(u,'def_up',.5);
      grant(u,'stun');
    }
    const absent=structuredClone(state);
    absent.units[1].alive=false;
    const withAura=executeArenaRound(state);
    const without=executeArenaRound(absent);
    expect(withAura.filter(e=>e.type==='heal').map(e=>e.amount)).toEqual([950,1000]);
    expect(without.filter(e=>e.type==='heal').map(e=>e.amount)).toEqual([1000]);
    const amount=without.filter(e=>e.type==='damage')[0].amount;
    expect(Math.abs(withAura.filter(e=>e.type==='damage')[0].amount-amount*1.05)).toBeLessThanOrEqual(2);
    expect(getStatus(hero,'def_up')?.value).toBe(.5);
  });

  it('预测携带既有天道和魔威，模拟击杀不写回实战',()=>{
    const {state,hero,allies:[,sage],foes:[foe]}=battle(['luohou','hongjun'],true);
    hero.demonSouls=['old'];
    foe.hp=1;
    const old=structuredClone(state);
    const branch=searchTurn(state,playCard,shadow=>{
      const [mirror,scholar]=shadow.units;
      expect(scholar.daoStacks).toBe(sage.daoStacks);
      expect(mirror.daoVitality).toBe(hero.daoVitality);
      executeArenaRound(shadow);
      expect(mirror.demonSouls).toEqual(['old',foe.uid]);
    });
    branch.next();
    expect(state).toEqual(old);
  });
});
