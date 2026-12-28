import {expect, it} from 'vitest';
import {CAMPAIGN_STAGES} from '../../data/campaign';
import {DEITIES} from '../../data/deities';
import {createFreshSave} from '../saveManager';
import {createBattleState, executeArenaRound, getEffectiveAtk, playCard} from '../battleEngine';
import type {BattleUnit} from '../../types';

function fixture(foe='enemy_yaksha', ally?:string) {
  const save=createFreshSave(0);
  save.formation=['hongjun',ally??null,null,null,null,null];
  save.equippedTreasures=[null,null,null,null];
  save.deckScrolls=[];
  for (const id of save.formation) if(id)
    save.roster[id]={id,level:20,stars:3,realm:2,skillLv:1,awakened:true};
  const enemies=[{deityId:foe,slot:3,level:1,hpMult:1000,atkMult:.1}];
  const {state}=createBattleState({...CAMPAIGN_STAGES[0],enemies},save,3141);
  const hero=state.units[0];
  hero.spd=900;
  hero.crit=hero.rage=0;
  return {state,hero,enemy:state.units.find(u=>u.team==='enemy')!};
}

function shield(u:BattleUnit, value:number) {
  u.statuses.push({id:'ward',sourceId:u.uid,kind:'shield',value,stacks:1,turns:5});
}

it.each(['basic','ultimate','exclusive'])('东皇反震使三层跌至两层，%s 后续治疗和护盾必须采用两层攻击',kind=>{
  const {state,hero}=fixture('donghuang');
  hero.hp=Math.round(hero.maxHp*.5);
  if(kind==='ultimate')hero.rage=100;
  if(kind==='exclusive')expect(playCard(state,state.hand.find(c=>c.ownerDeityUid===hero.uid)!.uid).ok).toBe(true);
  const events=executeArenaRound(state);
  const loss=events.findIndex(e=>e.type==='status'&&e.targetUid===hero.uid&&e.daoStacksAfter===2);
  expect(loss).toBeGreaterThan(0);
  const attack=Math.round(hero.atk*1.1);
  const amount=kind==='exclusive'?attack:Math.round(Math.round(attack*(kind==='basic'?.68:1.8))*1.1);
  expect(events.slice(loss+1)).toContainEqual(expect.objectContaining({
    type:kind==='exclusive'?'shield':'heal',sourceUid:hero.uid,targetUid:hero.uid,amount,
  }));
});

it('五层普攻只计一次增伤，穿盾无视防御，四层折半防御',()=>{
  function hit(stacks:number,def:number,ward=false){
    const {state,hero,enemy}=fixture();
    hero.daoStacks=stacks;
    hero.atk=10000;
    enemy.def=def;
    if(ward)shield(enemy,999999);
    const hits=executeArenaRound(state).filter(e=>e.type==='damage'&&e.sourceUid===hero.uid&&e.targetUid===enemy.uid);
    expect(hits).toHaveLength(1);
    return hits[0].type==='damage'?hits[0].effective!:0;
  }
  const peak=Math.round(15000*DEITIES.hongjun.basic.power*1.25);
  expect(hit(5,0)).toBe(peak);
  expect(hit(5,1000000,true)).toBe(peak);
  // 520 defense at half penetration has the same mitigation as 260 at tier three.
  expect(Math.abs(hit(4,520)-hit(3,260)*1.4*1.2/(1.25*1.1))).toBeLessThanOrEqual(2);
});

it('普通队友气血不足时反复跌升不刷血，双方盾全挡不掉层',()=>{
  const {state,hero}=fixture('enemy_yaksha','yang_jian');
  const friend=state.units[1];
  friend.slot=4;
  friend.hp=Math.floor(friend.maxHp*.6);
  hero.hp=Math.floor(hero.maxHp*.2);
  const start=friend.hp;
  const cap=friend.maxHp;
  const first=executeArenaRound(state);
  expect(first.some(e=>e.type==='status'&&e.targetUid===hero.uid&&e.daoStacksAfter===2)).toBe(true);
  expect(friend.daoStacks).toBe(3);
  expect(friend.maxHp).toBe(cap);
  expect(friend.hp).toBeLessThanOrEqual(start);
  shield(hero,100000);
  const second=executeArenaRound(state);
  expect(second.some(e=>e.type==='damage'&&e.targetUid===hero.uid&&e.effective===0&&e.shieldAbsorbed>0)).toBe(true);
  expect(friend.daoStacks).toBe(4);
  expect(getEffectiveAtk(state,friend)).toBe(Math.round(friend.atk*1.4));
});

it('鸿钧阵亡后暂停升层，女娲复活后只恢复一次正常升层',()=>{
  const {state,hero,enemy}=fixture('enemy_yaksha','nuwa');
  const mother=state.units[1];
  mother.slot=4;
  mother.rage=0;
  enemy.atk=1e6;
  const first=executeArenaRound(state);
  expect(first.filter(e=>e.type==='death'&&e.targetUid===hero.uid)).toHaveLength(1);
  expect(hero.daoStacks).toBe(2);
  expect(mother.daoStacks).toBe(2);
  enemy.atk=1;
  mother.rage=100;
  mother.plannedAction='ultimate';
  mother.spd=1000;
  shield(hero,100000);
  const second=executeArenaRound(state);
  expect(second.filter(e=>e.type==='heal'&&e.targetUid===hero.uid&&e.revive)).toHaveLength(1);
  expect(hero.alive).toBe(true);
  expect(hero.daoStacks).toBe(3);
  expect(mother.daoStacks).toBe(3);
});
