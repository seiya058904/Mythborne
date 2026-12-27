import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { deityAspect } from '../../data/apotheosis';
import { CHAMPIONS } from '../../data/ascendantSkills';
import { demonFury, DEITIES, SUMMON_DEITY_IDS } from '../../data/deities';
import type { BattleState, BattleUnit, StatusKind } from '../../types';
import { createBattleState, executeArenaRound, getEffectiveAtk, getStatus, playCard, previewCardPlay } from '../battleEngine';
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
    expect(allies.map(u=>u.rage)).toEqual([45,30,45,45,45,30]);
    for(const [i,u] of allies.entries()) {
      expect(u.crit).toBeCloseTo(computeDeityStats(save.roster[u.deityId]).crit+(i<2?.10:0));
    }
    const short=battle(['hongjun','tongtian','yuanshi']);
    expect(short.allies[1].swordWill).toBe(1);
    expect(short.state.playerSynergies).toHaveLength(0);
    expect(short.allies.map(u=>u.rage)).toEqual([30,30,30]);
  });

  it.each([false,true])('天道按轮增长，最大气血与现量同帧，老君延寿独立加算，证道=%s',awakened=>{
    const {hero,state,entry,allies,save}=battle(['hongjun','laojun'],awakened);
    const opening=awakened?3:1;
    const max=computeDeityStats(save.roster.hongjun).hp;
    expect(hero.daoStacks).toBe(opening);
    expect(allies.map(u=>u.rage)).toEqual(awakened?[15,15]:[0,0]);
    expect(getEffectiveAtk(state,allies[1])).toBe(Math.round(allies[1].atk*(1+.06*opening)));
    expect(getEffectiveAtk(state,hero)).toBe(Math.round(hero.atk*(1+.1*opening)));
    expect(hero.maxHp).toBe(max+Math.round(max*.04*opening));
    expect(hero.hp).toBe(hero.maxHp);
    const frame=entry.find(e=>e.type==='status' && e.targetUid===hero.uid);
    expect(frame).toMatchObject({daoStacksAfter:opening,hpAfter:hero.hp,maxHpAfter:hero.maxHp});
    allies[1].rage=100;
    for (let round=1;round<=6;round++) executeArenaRound(state);
    expect(hero.daoStacks).toBe(5);
    expect(hero.maxHp).toBe(max+Math.round(max*.5)+Math.round(max*.20));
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

  it('紫霄一指只疗最低血比友方，天道从满层轮初起每轮回12怒',()=>{
    const {state,hero,allies:[,friend]}=battle(['hongjun','yang_jian'],true);
    friend.hp=300;
    const first=executeArenaRound(state);
    expect(first.filter(e=>e.type==='heal').filter(e=>e.sourceUid===hero.uid).map(e=>e.targetUid)).toEqual([friend.uid]);
    const received=(events:typeof first)=>events.filter(e=>e.type==='rage')
      .filter(e=>e.delta===12&&(e.targetUid===hero.uid||e.targetUid===friend.uid)).map(e=>e.targetUid);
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
    expect(DEITIES.hongjun.passive.desc).toContain('全队回12怒');
    expect(DEITIES.hongjun.ultimate.desc).toContain('回复10点怒气');
  });

  it.each([[true,5,0],[false,5,1],[true,4,1]] as const)('满层证道强技穿盾，证道=%s 层数=%i', (awakened,stacks,blocked)=>{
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

  it('罗睺借用自身名义反弹的荆棘伤害不算亲手击杀',()=>{
    const {hero,state,foes:[foe]}=battle(['luohou']);
    grant(hero,'stun');
    grant(hero,'thorns',.5);
    foe.hp=1;
    const events=executeArenaRound(state);
    expect(events).toContainEqual(expect.objectContaining({type:'damage',sourceUid:hero.uid,isCounter:true}));
    expect(events).toContainEqual(expect.objectContaining({type:'death',targetUid:foe.uid}));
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
    expect(getEffectiveAtk(state,hero)).toBe(1100);
    expect(getEffectiveAtk(state,demon)).toBe(1100);
    expect(getEffectiveAtk(state,foe)).toBe(1000);
    demon.alive=false;
    expect(getEffectiveAtk(state,hero)).toBe(1000);
    demon.alive=true;
    expect(getEffectiveAtk(state,hero)).toBe(1100);
    expect([1,2,3,6,31].map(demonFury)).toEqual([0,5,10,25,25]);
  });

  it('证道满血复生只触发一次，第三轮与五层魔威相加至285%，不叠乘',()=>{
    const {state,hero,foes:[foe]}=battle(['luohou'],true);
    hero.crit=0;
    foe.atk=1e6;
    state.round=2;
    const first=executeArenaRound(state);
    expect(hero.hp).toBe(hero.maxHp);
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
    expect(withAura.filter(e=>e.type==='heal').map(e=>e.amount)).toEqual([900,1000]);
    expect(without.filter(e=>e.type==='heal').map(e=>e.amount)).toEqual([1000]);
    const amount=without.filter(e=>e.type==='damage')[0].amount;
    expect(Math.abs(withAura.filter(e=>e.type==='damage')[0].amount-amount*1.10)).toBeLessThanOrEqual(2);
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
