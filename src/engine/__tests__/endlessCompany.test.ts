import { describe, it, expect } from 'vitest';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { buildEndlessStage } from '../../data/campaign';
import { createBattleState, executeArenaRound, getEffectiveAtk, getShieldTotal } from '../battleEngine';
import { createFreshSave } from '../saveManager';

function duel(heroes:string[], invaders=heroes) {
  const s=createFreshSave(0);
  s.formation=heroes;
  s.equippedTreasures=[null,null,null];
  s.deckScrolls=[];
  for(const id of heroes)s.roster[id]={id,level:50,stars:5,realm:4,skillLv:5};
  const stage=buildEndlessStage(23);
  stage.enemyArrayId=undefined;
  stage.enemies=invaders.map((deityId,i)=>({deityId,slot:(i+3)%6,level:95,hpMult:7,atkMult:.36}));
  return createBattleState(stage,s,3201).state;
}

describe('混沌无尽 · 双方神将',()=>{
  it('keeps a full cycle deterministic, distinct and legal, including all 32 characters',()=>{
    const deployed=new Set<string>();
    let prior:string[]=[];
    let overlap=0;
    for(let n=1;n<=480;n++){
      const stage=buildEndlessStage(n);
      const ids=stage.enemies.map(e=>e.deityId);
      expect(stage).toEqual(buildEndlessStage(n));
      expect(stage.enemies.filter(e=>e.isBoss)).toMatchObject([{slot:4,bossPhases:2}]);
      expect(new Set(ids).size).toBe(ids.length);
      expect(new Set(stage.enemies.map(e=>e.slot)).size).toBe(ids.length);
      expect(ids.length).toBe(n>=19 || [9,12,15,17].includes(n)?6:5);
      for(const id of ids) {
        expect(DEITIES[id]).toBeDefined();
        if(DEITIES[id].playable && n<=32)deployed.add(id);
      }
      for(const [boss,avatar] of [['boss_aobing','ao_bing'],['boss_wenzhong','wen_zhong'],['boss_niumowang','niu_mowang'],['boss_luohou','luohou']]){
        if(ids.includes(boss))expect(ids).not.toContain(avatar);
      }
      overlap+=ids.filter(id=>prior.includes(id)).length;
      prior=ids;
    }
    expect(overlap/479).toBeLessThan(1);
    expect([...deployed].sort()).toEqual([...PLAYABLE_DEITY_IDS].sort());
  });

  it('gives both teams a real contract and a shield without crossing the centre line',()=>{
    const state=duel(['pangu','ao_bing','nuwa','tongtian','hou_yi']);
    for(const team of ['enemy','player'] as const) {
      const allies=state.units.filter(u=>u.team===team);
      const mother=allies.find(a=>a.deityId==='nuwa')!;
      const hearts=allies.flatMap(u=>u.statuses.filter(s=>s.kind==='heartlink'));
      expect(hearts).toMatchObject([{sourceId:mother.uid}]);
      expect(allies.some(u=>u.creationStacks===1)).toBe(true);
      expect(getShieldTotal(allies[0])).toBeGreaterThan(0);
      expect(allies[4].statuses.find(s=>s.kind==='shield')?.shares).toContainEqual(
        expect.objectContaining({sourceId:allies[1].uid}));
    }
  });

  it('draws four pearls only on commitment and never pays wealth to the other side',()=>{
    const s=duel(['pangu','xingtian','sha_wujing'],['zhao_gongming']);
    const zhao=s.units.find(u=>u.team==='enemy')!;
    const old=getEffectiveAtk(s,zhao);
    zhao.rage=100;
    executeArenaRound(s);
    expect(zhao.intent?.lockType).toBe('scatter');
    expect(zhao.intent?.targetUids).toEqual([]);
    const cast=executeArenaRound(s).find(e=>e.type==='cast'&&e.casterUid===zhao.uid);
    expect(cast).toMatchObject({skillKind:'ultimate'});
    if(cast?.type!=='cast')throw Error('missing cast');
    expect(cast.targetUids).toHaveLength(4);
    for(const uid of cast.targetUids)expect(s.units.find(u=>u.uid===uid)?.team).toBe('player');
    expect(s.zhaoWealthStacks).toBe(0);
    expect(s.enemyWealthStacks).toBe(2);
    expect(getEffectiveAtk(s,zhao)).toBeGreaterThan(old);
  });

  it('keeps the player’s awakened bond and shield relics out of enemy casts', () => {
    const state = duel(['pangu','nuwa','ao_bing']);
    state.equippedTreasureIds = ['kaiti_axe','qian_kun_ding'];
    for (const unit of state.units) {
      if (unit.team === 'player') unit.awakened = true;
      if (unit.team === 'enemy') {
        unit.rage = 100;
        if (unit.intent) unit.intent.actionKind = 'ultimate';
        const link = unit.statuses.find(s=>s.kind==='heartlink');
        if (link) {
          link.stacks = 3;
          unit.statuses.push({id:'reserve',kind:'reserve',sourceId:unit.uid,turns:2,stacks:1,value:.08});
        }
      }
    }
    const enemies = state.units.filter(u=>u.team==='enemy').map(u=>u.uid);
    const events = executeArenaRound(state);
    expect(events.some(e=>e.type==='cast' && e.deityId==='pangu' && e.skillKind==='ultimate' && enemies.includes(e.casterUid))).toBe(true);
    expect(events.some(e=>e.type==='status' && enemies.includes(e.targetUid) && ['补天·破界','化盾开天'].includes(e.label))).toBe(false);
    expect(events.some(e=>e.type==='treasure_passive' && e.treasureId==='qian_kun_ding' && enemies.includes(e.targetUid!))).toBe(false);
  });

  it('executes the actual basic and rage skills on the correct side for every visitor',()=>{
    for(const id of PLAYABLE_DEITY_IDS) {
      const s=duel(['zhu_bajie','xingtian','ao_bing','hou_yi'],[id]);
      const guest=s.units.find(u=>u.team==='enemy')!;
      for(const kind of ['basic','ultimate'] as const){
        guest.rage=100;
        guest.statuses=guest.statuses.filter(st=>st.kind!=='stun' && st.kind!=='seal');
        const e=executeArenaRound(s).find(ev=>ev.type==='cast'&&ev.casterUid===guest.uid);
        if(e?.type!=='cast')throw Error(id+' '+kind);
        const skill=DEITIES[id][kind];
        expect(e.skillName,id).toBe(skill.name);
        expect(e.vfx).toBe(skill.vfx);
        expect(e.targetUids.length,id).toBeGreaterThan(0);
        for(const uid of e.targetUids)expect(s.units.find(u=>u.uid===uid)?.team,id).toBe(skill.power?'player':'enemy');
      }
    }
  });
});
