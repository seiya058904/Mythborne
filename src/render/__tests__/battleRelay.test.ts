import { describe, expect, it } from 'vitest';
import { DEITIES } from '../../data/deities';
import type { BattleEvent, BattleState } from '../../types';
import { BattleChoreographer, type ChoreoCallbacks, type UnitVisualState } from '../choreographer';
import { type Cast, type Damage } from '../battleMotion';
import { drawRelay } from '../battleRelay';
import { FxSystem } from '../fxSystem';
import type { GlEngine } from '../glEngine';

const foes = ['rear','front','center'];
const friends = ['actor','medic'];
const array = {name:'八卦',team:'player',anchorUid:'medic',scrollId:'array_bagua',effectKey:'bagua_iron_array',
  turnsLeft:2,propId:'bagua',backlashDesc:'',teamBonusDesc:'',anchorBonusDesc:''} as const;
function cast(id: string, skillKind: 'ultimate' | 'exclusive' = 'ultimate'): Cast {
  const d = DEITIES[id], skill = skillKind === 'exclusive' ? d.exclusive.skill : d.ultimate;
  return {type:'cast',casterUid:'actor',deityId:id,skillKind,vfx:skill.vfx,
    targetUids:id==='laojun'?friends:foes,skillName:skill.name,propId:skill.propId ?? d.signatureProp};
}
function hit(targetUid:string): Damage {
  return {type:'damage',sourceUid:'actor',targetUid,amount:310,shieldAbsorbed:0,crit:false,elementMod:'neutral'};
}
function run(events: BattleEvent[]) {
  const units=[...friends,...foes].map((uid,i)=>({uid,team:i<2?'player':'enemy',alive:true,awakened:true}));
  const state={units} as BattleState;
  const visuals=new Map(units.map(({uid},i)=>{
    const x=[190,330,1130,793,946][i], y=300;
    const v:UnitVisualState={x,y,baseX:x,baseY:y,offsetX:0,offsetY:0,roll:0,lift:0,hitFlash:0,
      dissolve:0,tiltX:0,tiltY:0,seed:1,ghosts:[],ghostHpPct:100,scalePulse:0};
    return [uid,v];
  }));
  let t=0;
  const director=new BattleChoreographer(), fx=new FxSystem();
  const raw: BattleEvent[]=[], shown: BattleEvent[]=[], text: [number,string][]=[];
  const at=new Map<BattleEvent,number>();
  const cb:ChoreoCallbacks={
    onEventDispatched:e=>raw.push(e),onEventPresented:e=>{ shown.push(e); at.set(e,t); },
    onFloatingText:c=>text.push([t,c.text]),onStateVisualDirty(){},onAudioSfx(){},onAudioSkill(){},onDuckBgm(){},onBattleEnded(){},
  };
  director.enqueue(events);
  function step(speed:1|2|3=1, quiet=false) {
    if ((t+=1/60)>12) throw Error('Action did not finish');
    director.update(1/60,speed,quiet,true,1280,720,state,visuals,fx,cb);
    director.advanceUnits(visuals,()=>true);
  }
  const finish=(speed:1|2|3=1)=>{while(director.isBusy()) step(speed)};
  const flush=()=>director.flushRemaining(visuals,state,cb);
  return {director,fx,raw,shown,text,at,step,finish,flush,visuals};
}

function siphon(): BattleEvent[] {
  const events:BattleEvent[]=[cast('yunxiao')];
  for (const [i,targetUid] of foes.entries()) events.push(hit(targetUid),
    {type:'rage',targetUid,delta:-20,value:5},
    {type:'shield',sourceUid:'actor',targetUid:'medic',amount:90,shieldAfter:90*(i+1)},
    {type:'rage',targetUid:'actor',delta:10,value:10*(i+1)},
    {type:'status',targetUid,kind:'wet',applied:true,label:'潮湿'});
  return events;
}

describe('Two-sided receipts',()=>{
  it('distinguishes a clean block, a dodge, and a second bolt piercing a ward in the same wave',()=>{
    const block={...hit('rear'),crit:true,amount:0,shieldAbsorbed:310,shieldAfter:50};
    const miss={...hit('center'),dodged:true,amount:0};
    const first={...block,targetUid:'front'};
    const second={...hit('front'),amount:260,shieldAbsorbed:50,shieldAfter:0};
    const events=[cast('leizhenzi'),block,first,second,miss];
    const s=run(events), intercepted=new Map<string,boolean>();
    s.fx.impacts.intercept=(uid,_p,_size,broken)=>{intercepted.set(uid,broken);};
    const atContact=new Map<string,number>();
    while (s.director.isBusy()) {
      s.step();
      for (const uid of foes) {
        const target=s.visuals.get(uid)!;
        if (!atContact.has(uid) && s.shown.some(e=>e.type==='damage'&&e.targetUid===uid)) {
          atContact.set(uid,target.hitFlash);
          if (uid==='rear') {
            expect(target.ghosts).toHaveLength(0);
            expect(Math.abs(target.scalePulse)).toBeLessThan(.03);
          }
        }
      }
    }
    expect(intercepted).toEqual(new Map([['rear',false],['front',true]]));
    expect(atContact.get('front')).toBeGreaterThan(.4);
    expect(atContact.get('rear')).toBeLessThan(.2);
    expect(atContact.get('center')).toBe(0);
    expect(s.raw).toEqual(events);
    expect(s.shown.filter(e=>e.type==='damage'&&e.targetUid==='front')).toEqual([first,second]);
  });
  it.each(['ultimate','exclusive'] as const)('sends %s elixirs from the lit furnace only to actual enemies',kind=>{
    const events:BattleEvent[]=[cast('laojun',kind),
      {type:'heal',sourceUid:'actor',targetUid:'medic',amount:12},
      {type:'status',targetUid:'actor',kind:'atk_up',applied:true,label:'攻+'},
      {type:'rage',targetUid:'front',delta:-10,value:0},
      {type:'status',targetUid:'rear',kind:'atk_down',applied:true,label:'攻-'},
      {type:'status',targetUid:'rear',kind:'stun',applied:true,label:'眩晕'}];
    const s=run(events);
    while (!s.fx.actionFrame?.action.relay?.flights.length) s.step();
    const relay=s.fx.actionFrame.action.relay;
    expect(s.shown).toEqual(events.slice(0,3));
    expect(relay.flights.map(f=>f.target)).toEqual(['front','rear']);
    expect(s.fx.actionFrame.action.recipientUids).toEqual(friends);
    const coords:number[][]=[];
    const gl={beginFxBatch(){},flushFxBatch(){},pushFxQuad(x:number,y:number){coords.push([x,y])}} as unknown as GlEngine;
    while (!s.at.has(events[3])) {
      s.step();
      drawRelay(gl,s.fx.actionFrame!);
    }
    expect(coords.every(p=>p.every(Number.isFinite))).toBe(true);
    expect(coords).toContainEqual([793,300]);
    expect(coords).toContainEqual([1130,300]);
    s.finish();
    expect([...relay.locks.keys()]).toEqual(['rear']);
    expect(s.at.get(events[3])!-s.at.get(events[2])!).toBeGreaterThan(.55);
    expect(s.shown).toEqual(events);
  });

  it.each([1,2] as const)('keeps %ix siphons and captions behind a reversed impact wave',speed=>{
    const events=siphon(), s=run(events);
    s.step(speed);
    const relay=s.fx.actionFrame!.action.relay!;
    expect(relay.flights.map(f=>[f.source,f.target])).toEqual(foes.flatMap(id=>[[id,'medic'],[id,'actor']]));
    s.finish(speed);
    expect(s.raw).toEqual(events);
    const last=Math.max(...events.filter(e=>e.type==='damage').map(e=>s.at.get(e)!));
    const returns=(e:BattleEvent)=>e.type==='shield'||e.type==='rage'&&e.delta>0;
    expect(s.shown.filter(returns)).toEqual(events.filter(returns));
    for (const e of events.filter(returns)) expect(s.at.get(e)).toBeGreaterThan(last);
    expect(s.text.filter(([,text])=>text.includes('3 人'))).toEqual([[last,'3 人 · 潮湿']]);
    expect(s.shown).toHaveLength(events.length);
  });

  it.each(['skip','turbo'] as const)('drains mid-flight receipts once on %s',mode=>{
    const events=siphon(),s=run(events);
    while(!s.fx.actionFrame?.action.relay?.pending.length) s.step();
    if (mode==='skip') s.flush(); else s.finish(3);
    expect(s.raw).toEqual(events);
    for (const ev of events) expect(s.shown.filter(x=>x===ev)).toHaveLength(1);
    expect(s.director.isBusy()).toBe(false);
    expect(s.fx.actionFrame).toBeNull();
  });

  it('keeps the Fuxi deployment and anchor ward on the returning chord',()=>{
    const events:BattleEvent[]=[cast('fuxi','exclusive'),...foes.map(hit),
      {type:'rage',targetUid:'medic',delta:20,value:28},{type:'array_deployed',array},
      {type:'shield',sourceUid:'actor',targetUid:'medic',amount:32}];
    const s=run(events);
    s.finish();
    expect(s.at.get(events[4])).toBeGreaterThan(Math.max(...events.slice(1,4).map(e=>s.at.get(e)!)));
    expect(s.at.get(events[4])).toBe(s.at.get(events[5]));
    expect(s.at.get(events[5])).toBe(s.at.get(events[6]));
  });

  it('holds array collapse until the wave, then applies its backlash',()=>{
    const events:BattleEvent[]=[cast('niu_mowang'),...foes.map(hit),
      {type:'array_broken',array:{...array,team:'enemy',anchorUid:'rear'},reason:'破阵',backlashText:'反噬'},
      {type:'rage',targetUid:'rear',delta:-15,value:0}];
    const s=run(events);
    s.finish();
    expect(s.at.get(events[4])).toBeGreaterThanOrEqual(Math.max(...events.slice(1,4).map(e=>s.at.get(e)!)));
    expect(s.at.get(events[5])).toBeGreaterThan(s.at.get(events[4])!);
  });

  it('lands each ward on its card even after a trailing axe reaction at 2x',()=>{
    const events:BattleEvent[]=[cast('pangu'),...foes.map(hit),{...hit('center'),isReaction:true},
      ...friends.map(targetUid=>({type:'shield' as const,sourceUid:'actor',targetUid,amount:80}))];
    const s=run(events);
    s.step(2);
    const a=s.fx.actionFrame!.action;
    expect(a.relay!.flights.map(f=>f.target)).toEqual(friends);
    for (const [i,p] of a.relay!.flights.entries()) {
      while (a.time-a.contactAt < p.end) s.step(2);
      expect(s.shown).toContain(events[5+i]);
    }
    s.finish(2);
  });

  it('does not add a flight in turbo or draw trails in reduced motion',()=>{
    const events=siphon(), s=run(events), quiet=run(events);
    s.step(3);
    expect(s.fx.actionFrame!.action.relay).toBeUndefined();
    s.finish(3);
    expect(s.shown).toEqual(events);
    while (!quiet.fx.actionFrame?.action.relay?.pending.length) quiet.step(1,true);
    while (quiet.fx.actionFrame) {
      if (quiet.fx.actionFrame) drawRelay({} as GlEngine,quiet.fx.actionFrame);
      quiet.step(1,true);
    }
    expect(quiet.raw).toEqual(events);
  });

  it.each(['normal','skip','turbo'] as const)('defers a dodge counter and following receipts on %s',mode=>{
    const miss={...hit('rear'),amount:0,dodged:true};
    const echo={...hit('actor'),sourceUid:'rear',isCounter:true,bonusLabel:'扶摇反击'};
    const heal:BattleEvent={type:'heal',targetUid:'actor',sourceUid:'actor',amount:77};
    const events:BattleEvent[]=[cast('pangu'),miss,echo,heal,hit('center'),hit('front')];
    const s=run(events);
    while(!s.raw.includes(echo))s.step();
    expect(s.shown).not.toContain(echo);
    if(mode==='skip')s.flush();
    else s.finish(mode==='turbo'?3:1);
    expect(s.raw).toEqual(events);
    expect(s.shown).toHaveLength(events.length);
    expect(s.shown.indexOf(echo)).toBeGreaterThan(s.shown.indexOf(miss));
    expect(s.shown.indexOf(heal)).toBeGreaterThan(s.shown.indexOf(echo));
    if(mode==='normal')expect(s.at.get(echo)!-s.at.get(miss)!).toBeGreaterThan(.14);
  });

  it('shows the last defender before the interrupted life-steal and counter',()=>{
    const heal:BattleEvent={type:'heal',sourceUid:'actor',targetUid:'actor',amount:75};
    const counter={...hit('actor'),sourceUid:'front',isCounter:true};
    const events:BattleEvent[]=[cast('luohou'),hit('rear'),heal,hit('center'),hit('front'),counter];
    const s=run(events);
    s.finish();
    expect(s.raw).toEqual(events);
    expect(s.at.get(heal)).toBeGreaterThanOrEqual(s.at.get(events[1])!);
    expect(s.at.get(counter)).toBeGreaterThan(s.at.get(heal)!);
  });

  it('never revives the attacker with a delayed heal from before a counter',()=>{
    const heal:BattleEvent={type:'heal',sourceUid:'actor',targetUid:'actor',amount:77};
    const counter={...hit('actor'),sourceUid:'rear',isCounter:true,hpAfter:0};
    const events:BattleEvent[]=[cast('xingtian'),hit('rear'),heal,counter,
      {type:'death',targetUid:'actor',killerUid:'rear'},hit('front')];
    const s=run(events);
    s.finish();
    expect(s.raw).toEqual(events);
    expect(s.shown.indexOf(heal)).toBeLessThan(s.shown.indexOf(counter));
    expect(s.at.get(heal)).toBeGreaterThanOrEqual(s.at.get(events[1])!);
  });
});
