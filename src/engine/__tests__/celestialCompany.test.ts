import { describe, expect, it } from 'vitest';
import { deityAspect } from '../../data/apotheosis';
import { AWAKENING_GIFTS } from '../../data/ascendantSkills';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES, PLAYABLE_DEITY_IDS, SUMMON_DEITY_IDS } from '../../data/deities';
import type { BattleState, BattleUnit, StatusKind } from '../../types';
import { createBattleState, executeArenaRound, getEffectiveAtk, getShieldTotal, getStatus, playCard, previewCardPlay } from '../battleEngine';
import { createFreshSave } from '../saveManager';

function arena(id:string, foes=['enemy_yaksha'], seed=1, awakened=true, ally?:string) {
  const save=createFreshSave(0);
  save.formation=[id,ally??null,null,null,null,null];
  save.deckScrolls=[];
  save.equippedTreasures=[null,null,null,null];
  for(const hero of save.formation) if(hero) save.roster[hero]={id:hero,level:20,stars:3,realm:2,skillLv:1,awakened};
  const enemies=foes.map((deityId,i)=>({deityId,slot:(3+i)%6,level:1,hpMult:1000,atkMult:.1}));
  const {state,events}=createBattleState({...CAMPAIGN_STAGES[0],enemies},save,seed);
  const [hero]=state.units;
  if(id!=='kunpeng')hero.spd=900;
  return {state,hero,entry:events,allies:state.units.filter(u=>u.team==='player'),foes:state.units.filter(u=>u.team==='enemy')};
}

function grant(u:BattleUnit,kind:StatusKind,value:number){
  u.statuses.push({id:kind,kind,value,turns:2,sourceId:u.uid,stacks:1});
}

function play(state:BattleState) {
  const card=state.hand.find(c=>c.sourceId===state.units[0].deityId)!;
  const preview=previewCardPlay(state,card.uid);
  expect(playCard(state,card.uid).ok).toBe(true);
  return preview;
}

const invaders=Array<string>(6).fill('enemy_yaksha');

describe('三十二将',()=>{
  it('二圣合占一席，伏羲保留八卦，证道后恰好八太初、十八天曜、六神品',()=>{
    const tiers=PLAYABLE_DEITY_IDS.map(id=>deityAspect(id,true).tier);
    expect(['太初','天曜','神品'].map(name=>tiers.filter(t=>t===name).length)).toEqual([8,18,6]);
    expect(SUMMON_DEITY_IDS).toHaveLength(28);
    expect(DEITIES.xifang.rarity).toBe(4);
    expect(DEITIES.xifang.title).toBe('接引与准提');
    for(const id of ['donghuang','kunpeng','yuhuang','fuxi']) {
      expect(DEITIES[id].rarity).toBe(3);
      expect(deityAspect(id,true).tier).toBe('天曜');
    }
    const {state,hero}=arena('fuxi');
    play(state);
    const events=executeArenaRound(state);
    expect(events.find(e=>e.type==='array_deployed')?.array).toMatchObject({
      scrollId:'array_bagua',anchorUid:hero.uid,turnsLeft:2,
    });
    expect(DEITIES.guanyin.name).toBe('观音菩萨');
    const {spd,hp,def}=DEITIES.kunpeng.baseStats;
    for(const id of PLAYABLE_DEITY_IDS)if(id!=='kunpeng')expect(DEITIES[id].baseStats.spd).toBeLessThan(spd);
    expect(hp).toBeLessThan(DEITIES.donghuang.baseStats.hp);
    expect(def).toBeLessThan(DEITIES.donghuang.baseStats.def);
  });

  it.each(['hongjun','luohou','xifang','donghuang','yuhuang','kunpeng'])('%s 的专属牌只展示当前形态已生效的具体神通',id=>{
    const gift=AWAKENING_GIFTS[id];
    expect(arena(id).state.hand[0].desc).toContain(gift.desc);
    expect(arena(id,undefined,1,false).state.hand[0].desc).not.toContain(gift.name);
  });
});

describe('西方二圣与玉皇大帝',()=>{
  it('同心愿开场给两名满血友军加盾，各回复24怒',()=>{
    const {state,hero,allies,entry}=arena('xifang',undefined,1,false,'yang_jian');
    expect(allies.map(getShieldTotal)).toEqual(Array(2).fill(Math.round(getEffectiveAtk(state,hero)*1.5)));
    expect(entry.filter(e=>e.type==='rage'&&e.delta===24)).toHaveLength(2);
  });

  it('七宝拂尘出手攻击，另一人给最低血比友方护盾',()=>{
    const {state,hero,allies:[,ally],foes:[foe]}=arena('xifang',undefined,1,false,'yang_jian');
    expect(getShieldTotal(hero)).toBe(Math.round(getEffectiveAtk(state,hero)*1.5));
    ally.hp=1;
    const events=executeArenaRound(state);
    const hit=events.findIndex(e=>e.type==='damage'&&e.sourceUid===hero.uid&&e.targetUid===foe.uid);
    const ward=events.findIndex(e=>e.type==='shield'&&e.sourceUid===hero.uid&&e.targetUid===ally.uid);
    expect(hit).toBeGreaterThan(-1);
    expect(ward).toBeGreaterThan(hit);
    expect(events[ward]).toMatchObject({amount:getEffectiveAtk(state,hero)});
  });

  it.each([true,false])('金莲接引同时驱散敌方和净化我方，证道=%s',awakened=>{
    const {state,hero,allies,foes}=arena('xifang',invaders.slice(0,2),1,awakened,'yang_jian');
    for(const u of allies){grant(u,'atk_down',.1);grant(u,'spd_down',.1);}
    for(const u of foes)grant(u,'atk_up',.1);
    const preview=play(state);
    expect(preview.targetUids).toEqual(foes.map(u=>u.uid));
    expect(preview.beneficiaryUids).toEqual(allies.map(u=>u.uid));
    const events=executeArenaRound(state);
    for(const u of allies) {
      expect(getStatus(u,'atk_down')||getStatus(u,'spd_down')).toBeUndefined();
      expect(!!getStatus(u,'sutra')).toBe(awakened);
      expect(events.some(e=>e.type==='rage'&&e.targetUid===u.uid&&e.delta===20)).toBe(awakened);
      expect(events.some(e=>e.type==='shield'&&e.sourceUid===hero.uid&&e.targetUid===u.uid)).toBe(true);
    }
    for(const u of foes)expect(getStatus(u,'atk_up')).toBeUndefined();
  });

  it('敌方初相二圣攻击并护住己方，与我方证道净衣相互独立',()=>{
    const {hero,state,foes:[foe]}=arena('xifang',['xifang']);
    hero.rage=foe.rage=100;
    foe.intent!.actionKind='ultimate';
    const events=executeArenaRound(state);
    for(const u of [hero,foe]) {
      expect(getStatus(u,'def_up')?.sourceId).toBe(u.uid);
      expect(events.some(e=>e.type==='shield'&&e.sourceUid===u.uid&&e.targetUid===u.uid)).toBe(true);
    }
    expect(getStatus(hero,'sutra')?.sourceId).toBe(hero.uid);
    expect(getStatus(foe,'sutra')).toBeUndefined();
  });

  it('玉皇统御不跨队，强技增攻、减攻、蓄势均有实际目标',()=>{
    const {state,hero,allies,foes}=arena('yuhuang',['enemy_yaksha','luohou'],1,true,'yang_jian');
    expect(allies.map(u=>u.rage)).toEqual([7,7]);
    expect(getStatus(foes[1],'atk_down')?.sourceId).toBe(hero.uid);
    expect(getStatus(foes[0],'atk_down')).toBeUndefined();
    expect(play(state).beneficiaryUids).toEqual(allies.map(u=>u.uid));
    const events=executeArenaRound(state);
    for(const u of allies) {
      expect(getStatus(u,'atk_up')?.value).toBe(.25);
      expect(getStatus(u,'reserve')?.sourceId).toBe(hero.uid);
      expect(events.some(e=>e.type==='rage'&&e.targetUid===u.uid&&e.delta===16)).toBe(true);
    }
    for(const u of foes)expect(getStatus(u,'atk_down')?.sourceId).toBe(hero.uid);
  });

  it('凌霄天罚对敌削怒，给己方提速蓄势',()=>{
    const {state,hero,foes}=arena('yuhuang',invaders.slice(0,2));
    hero.rage=100;
    for(const u of foes)u.rage=50;
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='rage'&&e.delta===-32)).toHaveLength(2);
    expect(getStatus(hero,'spd_up')?.value).toBe(.25);
    expect(getStatus(hero,'reserve')?.stacks).toBe(1);
  });
});

describe('东皇钟与鲲鹏反击',()=>{
  it.each([false,true])('东皇只在承受招式后存活时反震，证道=%s',awakened=>{
    const {state,hero}=arena('donghuang',['enemy_yaksha'],4,awakened);
    hero.hp=1;
    const events=executeArenaRound(state);
    expect(events.some(e=>e.type==='death'&&e.targetUid===hero.uid)).toBe(true);
    expect(events.some(e=>e.type==='damage'&&e.sourceUid===hero.uid&&e.isCounter)).toBe(false);
    expect(DEITIES.donghuang.passive.desc).toContain('仍存活');
  });

  it.each([false,true])('以承伤含护盾为基数反震，至多四次，证道=%s',awakened=>{
    const {state,hero}=arena('donghuang',invaders,4,awakened);
    play(state);
    const impacts=executeArenaRound(state).filter(e=>e.type==='damage');
    const hits=impacts.filter(e=>e.targetUid===hero.uid);
    const echoes=impacts.filter(e=>e.isCounter);
    expect(hits).toHaveLength(6);
    expect(echoes).toHaveLength(4);
    for (const [i,echo] of echoes.entries()){
      expect(hits[i].amount).toBe(0);
      const attacker = state.units.find(u=>u.uid===echo.targetUid)!;
      const reflected = Math.round(hits[i].shieldAbsorbed*(awakened?.80:.50));
      expect(echo).toMatchObject({sourceUid:hero.uid,targetUid:hits[i].sourceUid,isTrue:true,
        amount:Math.max(1,Math.round(reflected*(attacker.slot<3?.75:1)))});
    }
    expect(hero.rage).toBe(awakened ? 64 : 0);
  });

  it.each([false,true])('仅证道东皇在首次反震时护住同列后排，证道=%s',awakened=>{
    const {state,hero,allies:[,ally]}=arena('donghuang',invaders,4,awakened,'yang_jian');
    ally.slot=3;
    play(state);
    const events=executeArenaRound(state);
    const wards=events.filter(e=>e.type==='shield'&&e.sourceUid===hero.uid&&e.targetUid===ally.uid);
    expect(wards).toHaveLength(awakened?1:0);
    if(awakened)expect(wards[0]).toMatchObject({amount:Math.round(hero.maxHp*.20)});
    const reserves=events.filter(e=>e.type==='status' && e.applied && e.kind==='reserve' && e.targetUid===ally.uid);
    expect(reserves).toHaveLength(awakened?1:0);
    const breaks=events.filter(e=>e.type==='status' && e.applied && e.kind==='def_down');
    expect(breaks).toHaveLength(awakened?1:0);
  });

  it('开天劲已满仍可受击回怒，多次承伤只触发一次',()=>{
    const {state,hero}=arena('pangu',invaders);
    hero.bastion=4;
    const events=executeArenaRound(state);
    expect(hero.bastion).toBe(4);
    expect(events.filter(e=>e.type==='rage'&&e.targetUid===hero.uid&&e.delta===20)).toHaveLength(1);
  });

  it('鲲鹏同人数先收残血后排，护盾足够就优先追击辅助',()=>{
    const foes=[...invaders];
    foes[3]='guanyin';
    const {state,foes:units}=arena('kunpeng',foes);
    const low=units[4];
    low.hp=1;
    const targets=()=>previewCardPlay(state,state.hand[0].uid).targetUids;
    expect(targets()).toContain(low.uid);
    grant(low,'shield',low.maxHp);
    expect(targets()).toContain(units[3].uid);
  });

  it('东皇钟群体封法削怒，首领按霸体规则转为减益',()=>{
    const {state,hero,foes}=arena('donghuang',invaders.slice(0,2));
    hero.rage=100;
    foes[1].isBoss=true;
    for(const foe of foes)foe.rage=50;
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='rage'&&e.delta===-25)).toHaveLength(2);
    expect(events.some(e=>e.type==='status'&&e.targetUid===foes[0].uid&&e.kind==='seal')).toBe(true);
    expect(getStatus(foes[1],'def_down')?.value).toBe(.15);
  });

  it('鲲鹏闪避按实时速度判定，超过250速仍有半数命中空间',()=>{
    function dodged(spd:number,seed:number){
      const {state,hero}=arena('kunpeng',undefined,seed);
      hero.spd=spd;
      play(state);
      return executeArenaRound(state).some(e=>e.type==='damage'&&e.dodged);
    }
    expect(dodged(170,3)).toBe(false);
    expect(dodged(250,3)).toBe(true);
    expect(dodged(1000,1)).toBe(false);
  });

  it('敌方鲲鹏闪开悟空头两棒，第三棒照常扣盾，斗痕只叠一层',()=>{
    const {state,hero,foes:[foe]}=arena('sun_wukong',['kunpeng'],8);
    hero.rage=100;
    grant(foe,'shield',100000);
    const hits=executeArenaRound(state).filter(e=>e.type==='damage');
    const strikes=hits.filter(e=>e.sourceUid===hero.uid&&!e.isCounter);
    expect(strikes.map(e=>!!e.dodged)).toEqual([true,true,false]);
    for(const miss of strikes.slice(0,2))expect(miss).toMatchObject({amount:0,effective:0,shieldAbsorbed:0,shieldAfter:100000});
    expect(strikes[2].shieldAbsorbed).toBeGreaterThan(0);
    expect(getStatus(foe,'duel')?.stacks).toBe(1);
    expect(hits.filter(e=>e.isCounter&&e.sourceUid===foe.uid)).toHaveLength(2);
  });

  it('专属两击全部闪空不加斗痕、不挂灼烧、不触发搭档追击',()=>{
    const {state,foes:[foe]}=arena('sun_wukong',['kunpeng'],3,true,'yang_jian');
    play(state);
    const events=executeArenaRound(state);
    const first=events.slice(0,events.findIndex(e=>e.type==='cast'&&e.deityId==='yang_jian'));
    expect(first.filter(e=>e.type==='damage'&&e.dodged)).toHaveLength(2);
    expect(first.some(e=>e.type==='damage'&&e.bonusLabel==='斗法·追击')).toBe(false);
    expect(getStatus(foe,'duel')||getStatus(foe,'burn')).toBeUndefined();
  });

  it('证道反击只打来袭者，不重发普攻加速或回怒，不再触发反震',()=>{
    const {hero,state,foes:[foe]}=arena('kunpeng',['donghuang'],8);
    play(state);
    hero.spd=250;
    hero.rage=35;
    hero.crit=0;
    const hits=executeArenaRound(state).filter(e=>e.type==='damage');
    const miss=hits.findIndex(e=>e.dodged);
    expect(miss).toBeGreaterThanOrEqual(0);
    expect(hits.slice(miss+1).map(e=>[e.sourceUid,e.targetUid,e.isCounter])).toEqual([[hero.uid,foe.uid,true],[hero.uid,foe.uid,true]]);
    expect(Math.abs(hits[miss+2].amount-2.1*hits[miss+1].amount)).toBeLessThanOrEqual(2);
    expect(getStatus(hero,'spd_up')).toBeUndefined();
    expect(hero.rage).toBe(35+6-12);
  });
});
