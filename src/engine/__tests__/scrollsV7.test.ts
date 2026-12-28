import { describe, expect, it } from 'vitest';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { SECRET_SCROLLS } from '../../data/scrolls';
import type { BattleEvent, BattleState, BattleUnit, StatusKind } from '../../types';
import { createBattleState, executeArenaRound, getEffectiveAtk, getShieldTotal, getStatus, playCard, previewCardPlay } from '../battleEngine';
import { createFreshSave } from '../saveManager';

function battle(scrolls:string[], opts:{
  party?:(string|null)[]; enemy?:string; count?:number; relic?:string;
}={}) {
  const save=createFreshSave(0);
  save.formation=[null,null,null,null,null,null];
  for(const [slot,id] of (opts.party??['hou_yi']).entries())if(id){
    save.formation[slot]=id;
    save.roster[id]={id,level:18,realm:0,stars:1,skillLv:1,xp:0,shards:0};
  }
  save.equippedTreasures=[opts.relic??null,null,null];
  if(opts.relic)save.treasures[opts.relic]={id:opts.relic,level:1,refine:1,shards:0};
  save.deckScrolls=scrolls;
  const enemies=[3,4,5,0,1,2].slice(0,opts.count??1).map(slot=>({
    slot,deityId:opts.enemy??'enemy_yaksha',level:5,hpMult:100,atkMult:.7,
  }));
  const {state}=createBattleState({...CAMPAIGN_STAGES[0],enemies},save,74255);
  state.spirit=8;
  const allies=state.units.filter(u=>u.team==='player');
  const foes=state.units.filter(u=>u.team==='enemy');
  for(const u of state.units){
    u.rage=u.crit=0;
    u.statuses=[];
    u.spd=u.team==='player'?250:50;
  }
  return {state,allies,foes};
}

function play(state:BattleState,id:string){
  const deck=[...state.hand,...state.drawPile];
  const card=deck.find(c=>c.sourceId===id)!;
  state.hand=[card];
  state.drawPile=deck.filter(c=>c!==card);
  const preview=previewCardPlay(state,card.uid);
  const result=playCard(state,card.uid);
  expect(result.ok,result.reason).toBe(true);
  return {preview,events:result.events};
}

function mark(u:BattleUnit,kind:StatusKind,value=1){
  u.statuses.push({id:kind,kind,stacks:1,value,sourceId:'fixture',turns:3});
}

function charge(foe:BattleUnit){
  foe.rage=100;
  foe.intent={...foe.intent!,actionKind:'ultimate',lockType:'lock_unit',targetUids:[],targetSlots:[]};
}

function damage(events:BattleEvent[]){
  return events.filter(e=>e.type==='damage');
}

describe('V7 秘卷与旧卡位',()=>{
  it('保留18个旧键、各自费用与两张可循环神通',()=>{
    const cards=Object.values(SECRET_SCROLLS);
    expect(Object.fromEntries(cards.map(c=>[c.id,c.cost]))).toEqual({
      art_spirit_breath:0,art_shift_formation:1,art_aegis_bell:1,art_golden_elixir:2,
      art_break_array:2,art_battle_drum:2,art_weak_curse:1,art_divine_focus:1,
      array_zhuxian:2,array_bagua:2,array_liangyi:2,array_wuxing:2,array_jiuqu:3,
      guard_jinguang:1,guard_dinghai:2,guard_qimen:1,guard_qingxin:1,guard_tishen:1,
    });
    expect(cards.filter(c=>c.reusable).map(c=>c.id).sort()).toEqual(['art_divine_focus','art_shift_formation']);
    expect(SECRET_SCROLLS.art_aegis_bell.name).toBe('噬血诀');
  });

  it('兵主自动加持主力输出，增攻和天鼓独立相加，五行仍按面板攻击选阵眼',()=>{
    const {state,allies:[leader,other,support]}=battle(['art_battle_drum','art_divine_focus','array_wuxing'],
      {party:['hou_yi','yunxiao','nuwa']});
    leader.atk=other.atk*2;
    support.atk=leader.atk*2;
    play(state,'art_battle_drum');
    expect([leader.rage,other.rage]).toEqual([30,30]);
    expect(play(state,'art_divine_focus').preview.beneficiaryUids).toEqual([leader.uid]);
    expect(getStatus(leader,'atk_up')).toMatchObject({value:.55,turns:2});
    expect(getStatus(leader,'crit_up')).toMatchObject({value:.35,turns:2});
    expect(getStatus(other,'atk_up')?.value).toBe(.25);
    expect(getStatus(support,'crit_up')).toBeUndefined();
    expect(play(state,'array_wuxing').preview.anchorUid).toBe(support.uid);
    expect(state.playerArray?.anchorUid).toBe(support.uid);
  });

  it('移形给实际移动者20%盾，还魂丹全队各回25%并清空多种减益',()=>{
    const {state,allies}=battle(['art_shift_formation','art_golden_elixir'],{party:['hou_yi','yunxiao']});
    const before=allies.map(u=>u.slot);
    const {preview}=play(state,'art_shift_formation');
    const moved=allies.filter((u,i)=>before[i]!==u.slot);
    expect(moved.map(u=>u.uid)).toEqual(preview.beneficiaryUids);
    expect(moved.length).toBeGreaterThan(0);
    for(const u of moved)expect(getShieldTotal(u)).toBe(Math.round(.2*u.maxHp));
    for(const u of allies){
      u.hp=10;
      mark(u,'burn');mark(u,'wet');mark(u,'atk_down',.25);
    }
    play(state,'art_golden_elixir');
    for(const u of allies){
      expect(u.hp).toBe(10+Math.round(u.maxHp*.25));
      expect(u.statuses.every(s=>s.kind==='shield')).toBe(true);
    }
  });

  it.each(['hou_yi','xingtian'])('%s 过量伤害只按实际失血吸血，与招式吸血相加',id=>{
    const {state,allies:[hero],foes:[foe]}=battle(['art_aegis_bell'],{party:[id]});
    hero.hp-=500;
    foe.hp=80;
    play(state,'art_aegis_bell');
    expect(getStatus(hero,'lifesteal')).toMatchObject({value:.25,turns:2});
    const events=executeArenaRound(state);
    expect(damage(events)[0].effective).toBe(80);
    expect(hero.statsHealed).toBe(id==='xingtian'?36:20);
  });

  it('盾吸收、灼烧与反震均不为噬血诀提供治疗',()=>{
    const {state,allies:[hero],foes:[foe]}=battle(['art_aegis_bell','array_bagua']);
    hero.hp-=500;
    mark(foe,'shield',foe.maxHp);
    mark(foe,'burn',50);
    foe.statuses[1].sourceId=hero.uid;
    play(state,'art_aegis_bell');
    play(state,'array_bagua');
    hero.statuses=hero.statuses.filter(s=>s.kind!=='shield');
    const hits=damage(executeArenaRound(state));
    expect(hits.some(e=>e.shieldAbsorbed>0)).toBe(true);
    const received=hits.find(e=>e.targetUid===hero.uid)!;
    expect(hits.filter(e=>e.bonusLabel==='玄甲反震').map(e=>e.amount+e.shieldAbsorbed)).toEqual([Math.round(received.effective!*.30)]);
    expect(hero.statsHealed).toBe(0);
  });

  it('落魂咒与九曲分别降低攻防，九曲轮末单独扣怒',()=>{
    const {state,foes}=battle(['art_weak_curse','array_jiuqu'],{count:2});
    play(state,'art_weak_curse');
    play(state,'array_jiuqu');
    for(const foe of foes){
      expect(getStatus(foe,'atk_down')).toMatchObject({turns:2,value:.25});
      expect(getStatus(foe,'def_down')).toMatchObject({turns:2,value:.25});
      expect(getEffectiveAtk(state,foe)).toBe(Math.round(foe.atk*.5));
    }
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='rage'&&e.delta===-20)).toHaveLength(2);
  });
});

describe('V7 阵法联动',()=>{
  it('主动换阵不反噬，两仪轮末给全队补足气血，净瓶不重复转换溢疗，最后一轮仍结算',()=>{
    const {state,allies:[first,second],foes:[foe]}=battle(['array_bagua','array_liangyi'],
      {party:['hou_yi','yunxiao'],relic:'yu_jing_bottle'});
    play(state,'array_bagua');
    const {events}=play(state,'array_liangyi');
    expect(events.some(e=>e.type==='array_broken')).toBe(false);
    expect(state.playerArray?.turnsLeft).toBe(3);
    mark(foe,'stun');
    first.hp-=50;
    for(let turn=1;turn<=3;turn++){
      const tick=executeArenaRound(state);
      const wards=tick.filter(e=>e.type==='shield').filter(e=>e.sourceUid==='array_liangyi');
      expect(wards.map(e=>e.amount)).toEqual([
        Math.round(first.maxHp*.12)-(turn===1?50:0),Math.round(second.maxHp*.12),
      ]);
      expect(tick.some(e=>e.type==='shield'&&e.sourceUid==='treasure')).toBe(false);
      expect(tick.some(e=>e.type==='array_broken')).toBe(false);
      expect(tick.some(e=>e.type==='array_expired')).toBe(turn===3);
    }
    expect(state.cardHealing).toBe(50);
    expect(state.playerArray).toBeNull();
  });

  it('五行给六个目标分别增伤，回怒全队共享每轮三次',()=>{
    const {state,allies:[hero,ally],foes}=battle(['array_wuxing'],{party:['yuanshi','hou_yi'],count:6});
    hero.spd=500;
    hero.rage=100;
    for(const foe of foes)mark(foe,'wet');
    play(state,'array_wuxing');
    const expected=Math.round(getEffectiveAtk(state,hero)*.36*1.6);
    const events=executeArenaRound(state);
    const reactions=events.filter(e=>e.type==='element_reaction').filter(e=>e.sourceUid===hero.uid);
    expect(reactions.map(e=>e.bonusValue)).toEqual(Array(6).fill(expected));
    const gains=events.filter(e=>e.type==='rage').filter(e=>e.delta===8);
    for(const u of [hero,ally])expect(gains.filter(e=>e.targetUid===u.uid)).toHaveLength(3);
  });

  it('诛仙剑气与轩辕剑各自最多六次，追加均不重复吸血',()=>{
    const {state,allies}=battle(['array_zhuxian','art_aegis_bell'],
      {party:['yuanshi','tongtian'],count:6,relic:'xuanyuan_sword'});
    for(const u of allies){u.rage=100;u.crit=1;u.maxHp*=12;u.hp=Math.round(u.maxHp*.25);}
    play(state,'array_zhuxian');
    play(state,'art_aegis_bell');
    const events=executeArenaRound(state);
    const hits=damage(events);
    expect(hits.filter(e=>e.crit&&!e.isReaction)).toHaveLength(18);
    expect(hits.filter(e=>e.bonusLabel==='诛仙剑气')).toHaveLength(6);
    expect(events.filter(e=>e.type==='treasure_passive'&&e.treasureId==='xuanyuan_sword')).toHaveLength(6);
    for(const u of allies){
      const direct=hits.filter(e=>e.sourceUid===u.uid&&!e.isReaction&&!e.isDot&&!e.isCounter);
      expect(u.statsHealed).toBe(direct.reduce((n,e)=>n+Math.round(e.effective!*.25),0));
    }
  });
});

describe('V7 护法，一次伏置一次触发',()=>{
  it('金光在群攻前给全队各25%护盾，第二次群攻不再触发',()=>{
    const {state,allies,foes}=battle(['guard_jinguang'],{enemy:'boss_wenzhong',count:2,party:['hou_yi','nezha']});
    foes.forEach(charge);
    play(state,'guard_jinguang');
    const events=executeArenaRound(state);
    const firstHit=events.findIndex(e=>e.type==='damage'&&foes.some(u=>u.uid===e.sourceUid));
    expect(firstHit).toBeGreaterThan(0);
    expect(events.slice(0,firstHit).filter(e=>e.type==='shield').filter(e=>e.sourceUid==='guardian').map(e=>e.amount)).toEqual(allies.map(u=>Math.round(u.maxHp*.25)));
    expect(events.filter(e=>e.type==='guardian_triggered')).toHaveLength(1);
    expect(events.filter(e=>e.type==='cast'&&e.skillKind==='ultimate')).toHaveLength(2);
    expect(damage(events).some(e=>e.isCounter)).toBe(false);
  });

  it('定海打断普通绝技，首领改减本次直伤60%，太极图最多减80%',()=>{
    function run(boss:boolean,armed:boolean,boost=false){
      const {state,foes:[foe]}=battle(['guard_dinghai'],{relic:boost?'taiji_scroll':undefined});
      foe.isBoss=boss;
      charge(foe);
      if(armed)play(state,'guard_dinghai');
      const events=executeArenaRound(state);
      if(armed)expect(events.find(e=>e.type==='guardian_triggered')).toMatchObject({bossFallback:boss,cancelledAction:!boss});
      return damage(events).find(e=>e.sourceUid===foe.uid)?.amount;
    }
    expect(run(false,true)).toBeUndefined();
    const baseline=run(true,false)!;
    expect(Math.abs(run(true,true)!-baseline*.4)).toBeLessThanOrEqual(1);
    expect(Math.abs(run(true,true,true)!-baseline*.2)).toBeLessThanOrEqual(1);
  });

  it('清心挡住首次和随后所有减益，并在本轮末到期',()=>{
    const {state,allies,foes:[foe]}=battle(['guard_qingxin'],{enemy:'boss_wenzhong',party:['hou_yi','nezha']});
    for(const ally of allies)mark(ally,'atk_down',.25);
    charge(foe);
    play(state,'guard_qingxin');
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='guardian_triggered')).toHaveLength(1);
    expect(events.filter(e=>e.type==='status'&&e.kind==='debuff_immunity'&&e.applied)).toHaveLength(2);
    for(const ally of allies){
      for(const kind of ['atk_down','def_down','shock','debuff_immunity'] as const)expect(getStatus(ally,kind)).toBeUndefined();
    }
    charge(foe);
    const next=executeArenaRound(state);
    expect(next.some(e=>e.type==='cast'&&e.casterUid===foe.uid&&e.skillKind==='ultimate')).toBe(true);
    for(const ally of allies)expect(getStatus(ally,'shock')).toBeDefined();
  });

  it('奇门由前排代受后排锁将攻击并反击一次',()=>{
    const {state,allies:[front,back],foes:[foe]}=battle(['guard_qimen'],{enemy:'hou_yi',party:['hou_yi',null,null,'yunxiao']});
    foe.intent={...foe.intent!,actionKind:'basic',lockType:'lock_unit',targetUids:[back.uid],targetSlots:[back.slot]};
    play(state,'guard_qimen');
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='guardian_triggered')).toHaveLength(1);
    const hits=damage(events);
    expect(hits.filter(e=>e.isCounter).map(e=>e.sourceUid)).toEqual([front.uid]);
    expect(hits.filter(e=>e.sourceUid===foe.uid).map(e=>e.targetUid)).toEqual([front.uid]);
  });

  it('草人接住致命伤、净化并给25%盾，不重复触发',()=>{
    const {state,allies:[hero]}=battle(['guard_tishen']);
    mark(hero,'atk_down',.25);
    hero.hp=1;
    play(state,'guard_tishen');
    const events=executeArenaRound(state);
    expect(events.filter(e=>e.type==='guardian_triggered')).toHaveLength(1);
    expect(hero.hp).toBe(Math.round(hero.maxHp*.35));
    expect(getShieldTotal(hero)).toBe(Math.round(hero.maxHp*.25));
    expect(getStatus(hero,'atk_down')).toBeUndefined();
    expect(state.playerGuardian).toBeNull();
  });
});
