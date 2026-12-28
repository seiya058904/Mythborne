import { expect, it } from 'vitest';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../../data/campaign';
import { createBattleState, executeArenaRound } from '../battleEngine';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { openingHp, reposition, rowStrike } from '../battleSummaryHelpers';
import { computeDeityStats } from '../progression';
import { trialStage } from '../trials';
import { createFreshSave } from '../saveManager';

for (const fraction of [1,.15])
it.each([61,66,71,76])(`无尽第%d层通天两段群攻共享单轮反伤上限，起始血量 ${fraction}`, floor => {
  const save = createFreshSave(0);
  save.formation = ['tongtian',null,null,null,null,null];
  save.equippedTreasures = [null,null,null,null];
  save.deckScrolls = [];
  save.roster.tongtian = {id:'tongtian',level:50,stars:5,realm:4,skillLv:5,awakened:true};
  const {state} = createBattleState(buildEndlessStage(floor),save,4);
  const hero = state.units[0];
  const initial = Math.floor(hero.maxHp*fraction);
  hero.hp = initial;
  hero.rage = 100;
  const hits = executeArenaRound(state).filter(e=>e.type==='damage');
  const echoes = hits.filter(e=>e.targetUid===hero.uid && e.isCounter && e.isTrue);
  const total = echoes.reduce((sum,e)=>sum+e.amount+e.shieldAbsorbed,0);
  expect(echoes.length).toBeGreaterThan(1);
  expect(total).toBe(Math.min(initial-1,Math.floor(hero.maxHp*.15)));
});

it('无尽双方反伤同限，残血敌人也至少留一点气血', () => {
  const save = createFreshSave(0);
  save.formation = ['yang_jian',null,null,null,null,null];
  save.equippedTreasures = [null,null,null,null];
  save.deckScrolls = [];
  save.roster.yang_jian = {id:'yang_jian',level:50,stars:5,realm:4,skillLv:5,awakened:true};
  for (const hp of [1000,100]) {
    const stage = buildEndlessStage(70);
    stage.enemies = [{deityId:'enemy_yaksha',slot:3,level:100,atkMult:10}];
    const {state} = createBattleState(stage,save,4);
    const [hero,foe] = state.units;
    hero.atk = 1;
    hero.rage = 0;
    hero.statuses = [{id:'thorns',kind:'thorns',turns:2,value:.35,sourceId:hero.uid,stacks:1}];
    foe.maxHp = 1000;
    foe.hp = hp;
    const events = executeArenaRound(state);

    const echo = events.find(e=>e.type==='damage' && e.targetUid===foe.uid && e.isCounter && e.isTrue);
    expect(echo).toMatchObject(hp===1000 ? {amount:150} : {hpAfter:1});
  }
});

it('主线、证道和无尽首领气血不超过最薄随从四倍或随从平均的三倍', () => {
  const save = createFreshSave(0);
  const stages = [...CAMPAIGN_STAGES, ...PLAYABLE_DEITY_IDS.map(trialStage),
    ...Array.from({length:100},(_,i)=>buildEndlessStage(i+1))];
  for (const stage of stages) {
    const {state} = createBattleState(stage,save,4);
    const enemies = state.units.filter(u=>u.team==='enemy');
    const adds = enemies.filter(u=>!u.isBoss).map(u=>u.maxHp);
    if (!adds.length || !enemies.some(u=>u.isBoss)) continue;
    const boss = enemies.find(u=>u.isBoss)!.maxHp;
    // Opening vitality bonuses round each unit separately.
    expect(boss).toBeLessThanOrEqual(4*Math.min(...adds)+2);
    expect(boss).toBeLessThanOrEqual(3*adds.reduce((a,b)=>a+b,0)/adds.length+2);
  }
});

it('三职业满级证道平均气血约为100:55:20', () => {
  expect(DEITIES.luohou.role).toBe('damage');
  expect(DEITIES.sun_wukong.role).toBe('damage');
  const mean = (role:'tank'|'support'|'damage') => {
    const ids = PLAYABLE_DEITY_IDS.filter(id=>DEITIES[id].role===role);
    return ids.reduce((sum,id)=>sum+computeDeityStats({id,level:50,stars:5,realm:4,skillLv:5,awakened:true}).hp,0)/ids.length;
  };
  expect(openingHp(mean('tank'),true)).toBeGreaterThan(100000);
  expect(Math.abs(mean('support')/mean('tank')-.55)).toBeLessThan(.05);
  expect(Math.abs(mean('damage')/mean('tank')-.20)).toBeLessThan(.03);
});

it('前中优先，前中阵亡后普通攻击转向前排两翼', () => {
  const save = createFreshSave(0);
  const {state} = createBattleState(CAMPAIGN_STAGES[0],save,4);
  const foes = state.units.filter(u=>u.team==='enemy');
  const [left,center] = state.units;
  expect(center.slot).toBe(1);
  for (const foe of foes) {
    expect(foe.intent?.targetUids).toEqual([center.uid]);
    foe.hp = foe.maxHp = 100000;
    foe.crit = 0;
  }
  center.alive = false;
  center.hp = 0;
  const hits = executeArenaRound(state).filter(e=>e.type==='damage').filter(e=>foes.some(u=>u.uid===e.sourceUid));
  expect(hits.length).toBeGreaterThan(0);
  expect(hits.every(e=>e.targetUid===left.uid)).toBe(true);
});

it('全体直伤由前排分担，最后一个前排倒下后后排恢复全额承伤', () => {
  const hit = (slots:number[]) => {
    const save = createFreshSave(0);
    save.formation = ['tongtian',null,null,null,null,null];
    save.roster.tongtian = {id:'tongtian',level:30,stars:4,realm:3,skillLv:4};
    save.equippedTreasures = [null,null,null,null];
    save.deckScrolls = [];
    const enemies = slots.map(slot=>({deityId:'enemy_yaksha',slot,level:1,hpMult:1000}));
    const {state} = createBattleState({...CAMPAIGN_STAGES[0],enemies},save,4);
    const hero = state.units[0];
    hero.crit = 0;
    hero.rage = 100;
    const hits = executeArenaRound(state).filter(e=>e.type==='damage').filter(e=>e.sourceUid===hero.uid && !e.isTrue && !e.isReaction);
    return slots.map((_,i)=>hits.find(e=>e.targetUid===state.units[i+1].uid)!.amount);
  };
  const [front,rear] = hit([3,0]);
  const [open] = hit([0]);
  expect(Math.abs(front-open*1.6)).toBeLessThanOrEqual(2);
  expect(Math.abs(rear-open*.4*.75)).toBeLessThanOrEqual(1);
});

it('跨排换位按比例更新气血与增益，阵亡者不会复活', () => {
  const hero = {slot:4,alive:true,maxHp:15000,hp:6000,daoVitality:2000,vitalityBonus:3000};
  const initial = {...hero};
  reposition(hero,1);
  expect(hero).toMatchObject({maxHp:18000,hp:7200,daoVitality:2400,vitalityBonus:3600});
  reposition(hero,4);
  expect(hero).toEqual(initial);
  hero.hp=0;
  hero.alive=false;
  reposition(hero,0);
  expect(hero.hp).toBe(0);
});

it('主线、证道和无尽采用相同的前排气血加成', () => {
  const save = createFreshSave(0);
  save.equippedTreasures=[null,null,null,null];
  save.deckScrolls=[];
  for(const stage of [CAMPAIGN_STAGES[0],trialStage('sun_wukong'),buildEndlessStage(73)]) {
    const hp = (slot:number) => {
      save.formation=Array(6).fill(null);
      save.formation[slot]='yang_jian';
      return createBattleState(stage,save,1).state.units[0].maxHp;
    };
    expect(hp(1)).toBe(Math.round(hp(4)*1.2));
  }
});

it('后排输出提高直伤，输出型辅助保持原加成',()=>{
  const save=createFreshSave(0);
  save.formation=['zhu_bajie',null,null,'hongjun','yang_jian','guanyin'];
  const heroes=createBattleState(CAMPAIGN_STAGES[0],save,7).state.units.filter(u=>u.team==='player');
  expect(heroes.map(rowStrike)).toEqual([1,1.12,1.20,1.12]);
});
it('高层血量增长放缓，攻击和等级仍按原曲线增长',()=>{
  for(const floor of [60,61,160,300,400]){
    const boss=buildEndlessStage(floor).enemies.find(e=>e.isBoss)!;
    const multiplier=1.05+floor*.085;
    expect(boss.atkMult).toBeCloseTo(multiplier*.946,6);
    expect(boss.level).toBe(35+2*floor);
    if(floor===60)expect(boss.hpMult).toBeCloseTo(multiplier*.921,6);
    if(floor>=300)expect(boss.hpMult!).toBeLessThan(multiplier*.4);
  }
});
