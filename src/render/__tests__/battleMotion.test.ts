import { describe, expect, it } from 'vitest';
import atlas from '../../../public/assets/props_atlas.json';
import fxAtlas from '../../../public/assets/fx_atlas.json';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { CAMPAIGN_STAGES } from '../../data/campaign';
import { SECRET_SCROLLS } from '../../data/scrolls';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import { createFreshSave } from '../../engine/saveManager';
import { createBattleState, executeArenaRound, playCard } from '../../engine/battleEngine';
import { battleLayout } from '../../ui/battleLayout';
import { arenaProjection } from '../../ui/battlePresentation';
import type { BattleEvent, BattleState } from '../../types';
import { BattleChoreographer, calloutLifetime, calloutSpeed, type ChoreoCallbacks, type FloatingCallout, type UnitVisualState } from '../choreographer';
import { FxSystem } from '../fxSystem';
import { genesisPose } from '../battleHeavenfall';
import { formationCaption, SkillTrack, type Cast, type Damage } from '../battleMotion';
import { drawAction, drawChargedEdge, meleePose, playImpact } from '../battleActionFx';
import { paintOmen } from '../battleOmen';
import { landscapes } from '../../ui/landscapes';
import { castSky } from '../battleSky';
import { cudgelPose, palmSeal } from '../battleWukong';
import { erlangPose, houndPose } from '../battleErlang';
import { steedPose } from '../battleFamiliars';
import { dipperPose, godslayerPose, shoulder } from '../battleSpellFx';
import { imperialPose } from '../battleMandate';
import { sashPose, trinityPose } from '../battleNezha';
import { sunBowPose } from '../battleHouyi';
import { dewPose, dewStream } from '../battleDew';
import { avatarJoint, panguPose } from '../battleTitans';
import { chariotPose, samadhiPose } from '../battleSamadhi';
import { swordPose } from '../battleSwords';
import { fanPose, stormPose } from '../battleTempest';
import { RelicCast } from '../battleRelic';
import type { GlEngine, PropDrawItem } from '../glEngine';

function cast(id: string, tier: Cast['skillKind'] = 'ultimate'): Cast {
  const d = DEITIES[id];
  const skill = tier === 'exclusive' ? d.exclusive.skill : d[tier];
  return { type: 'cast', deityId: id, casterUid: 'actor', skillKind: tier,
    skillName: skill.name, vfx: skill.vfx, propId: skill.propId ?? d.signatureProp, targetUids: ['target'] };
}

function hit(targetUid = 'target'): Damage {
  return { type: 'damage', sourceUid: 'actor', targetUid, amount: 703, shieldAbsorbed: 0, crit: false, elementMod: 'neutral' };
}

function visual(x: number, y: number): UnitVisualState {
  return { x, y, baseX: x, baseY: y, offsetX: 0, offsetY: 0, roll: 0, lift: 0, hitFlash: 0, dissolve: 0,
    tiltX: 0, tiltY: 0, seed: 1, ghosts: [], ghostHpPct: 100, scalePulse: 0 };
}

function timeline(events: BattleEvent[], state?: BattleState) {
  const fallback = { units: [{ uid: 'actor', team: 'player' }, { uid: 'target', team: 'enemy' }] } as BattleState;
  const st = state ?? fallback;
  const visuals = new Map(st.units.map(u => [u.uid, visual(640 + ((u.slot ?? 1) % 3 - 1) * 206, u.team === 'player' ? 385 : 243)]));
  const FX = new FxSystem();
  const director = new BattleChoreographer();
  const dispatched: BattleEvent[] = [];
  const callouts: FloatingCallout[] = [];
  const log: Array<{ name: string; time: number }> = [];
  const alive = new Set(visuals.keys());
  let t = 0;
  const write = (name: string) => { log.push({ name, time: t }); };
  const callbacks: ChoreoCallbacks = {
    onAudioSfx: s => write('sfx:' + s), onFloatingText: c => { callouts.push(c); write(c.cls); }, onStateVisualDirty() {}, onAudioSkill() {}, onDuckBgm() {},
    onAudioCue: cue => write(cue), onBattleEnded: () => write('result'),
    onEventDispatched: ev => {
      dispatched.push(ev);
      write(ev.type);
    },
    onEventPresented: ev => {
      if (ev.type === 'death') alive.delete(ev.targetUid);
      if (ev.type === 'heal') alive.add(ev.targetUid);
    },
  };
  director.enqueue(events);
  const step = (speed: 1 | 2 | 3 = 1, skip = false, reduced = false, dt = 1 / 60) => {
    t += dt;
    director.update(dt, speed, reduced, skip, 1280, 720, st, visuals, FX, callbacks);
    director.advanceUnits(visuals, uid => alive.has(uid));
  };
  return { director, FX, dispatched, callbacks, log, callouts, visuals, step, state: st, time: () => t };
}

describe('Causal battle choreography', () => {
  const bolt=(targetUid:string):Damage=>({...hit(targetUid),sourceUid:'env',isTrue:true,isReaction:true,
    bonusLabel:'雷劫',amount:760,effective:437,hpAfter:0,shieldAfter:900});

  it('separates round-end lightning from the last strong attack and its tally',()=>{
    const events:BattleEvent[]=[cast('wen_zhong'), hit(), bolt('target'), bolt('actor'),
      {type:'round_start',round:32,spirit:4,maxSpirit:4}];
    const s=timeline(events);
    const contacts:string[]=[], sounds:number[]=[];
    s.callbacks.onEventPresented=e=>{
      if(e.type==='damage' && e.bonusLabel==='雷劫') {
        expect(s.director.brief).toBeNull();
        expect(s.FX.actionFrame).toBeNull();
        contacts.push(e.targetUid);
      }
    };
    s.callbacks.onAudioCue=(cue,id,_,index,__,sequence)=>{
      if(cue==='impact' && id==='thunder_judgment' && sequence==='bolt'){
        expect(s.director.hasEndBolt).toBe(true);
        sounds.push(index!);
      }
    };
    while(s.director.isBusy() && s.time()<14)s.step(1,true);
    expect(s.director.isBusy()).toBe(false);
    expect(s.director.hasEndBolt).toBe(false);
    expect(s.dispatched).toEqual(events);
    expect(contacts).toEqual(['target','actor']);
    expect(sounds).toEqual([0,1]);
    const notes=s.callouts.filter(c=>c.label==='雷劫');
    expect(notes).toHaveLength(2);
    for(const n of notes) {
      const target=s.visuals.get(n.targetUid!)!;
      expect(n.cls).toBe('ft-dot');
      expect(n.value).toBe('-437');
      expect(n.anchor?.x).toBe(target.baseX);
      expect(n.anchor!.y).toBeLessThan(target.baseY);
      expect(n.stroke).toBeUndefined();
    }
  });

  it.each([[390,844],[1280,720]])('pins each bolt to its own plate at %ix%i, including lethal hits', (w,h)=>{
    const arena=battleLayout(w,h,false);
    const units=Array.from({length:12},(_,i)=>({team:i<6?'player' as const:'enemy' as const,slot:i%6,uid:'u'+i}));
    const events=units.map(u=>bolt(u.uid));
    const s=timeline(events,{units} as BattleState);
    s.director.arena=arena;
    for(const u of units) {
      const {x,y}=arena.coordinates(u.team,u.slot);
      s.visuals.set(u.uid,visual(x,y));
    }
    const beams:Parameters<FxSystem['spawnBeam']>[]=[];
    s.FX.spawnBeam=(...args)=>{beams.push(args);};
    for(let i=0;i<150 && s.director.isBusy();++i) {
      s.director.update(1/60,1,false,false,w,h,s.state,s.visuals,s.FX,s.callbacks);
      expect(beams.length).toBe(s.dispatched.length*3);
      expect(s.callouts.length).toBe(s.dispatched.length);
    }
    expect(s.dispatched).toEqual(events);
    for(const [i,u] of units.entries()){
      const {x,y}=arena.coordinates(u.team,u.slot);
      const [,top,tx,ty]=beams[i*3];
      expect(top).toBeGreaterThan(arena.top);
      expect(top).toBeLessThan(y-arena.unitH*.45);
      expect(Math.abs(tx-x)).toBeLessThan(arena.unitW*.4);
      expect(Math.abs(ty-y)).toBeLessThan(arena.unitH*.25);
    }
  });

  it('does not animate a reduced or skipped storm, or borrow a named reaction',()=>{
    const s=timeline([bolt('target'),bolt('actor')]);
    let beams=0;
    s.FX.spawnBeam=()=>{beams++;};
    s.step(1,false,true);
    expect(s.callouts[0].revealAfter).toBe(0);
    expect(s.visuals.get('target')!.offsetY).toBe(0);
    s.director.flushRemaining(s.visuals,s.state,s.callbacks);
    expect(s.dispatched).toHaveLength(2);
    expect(s.director.isBusy()).toBe(false);
    expect(s.director.hasEndBolt).toBe(false);
    expect(beams).toBe(0);
    const reaction=timeline([{...bolt('target'),sourceUid:'actor'}]);
    reaction.step();
    expect(reaction.callouts[0].cls).toBe('ft-chain');
  });

  it.each([1,2] as const)('starts fracture only after the full gold trail has drained at %ix', speed=>{
    const s=timeline([{...hit(),amount:9400,effective:800,hpAfter:0,shieldAbsorbed:500},
      {type:'death',targetUid:'target',killerUid:'actor'}]);
    s.callbacks.lifeBefore=()=>({hp:800,maxHp:1000});
    s.step(speed);
    const trail=s.director.trails.get('target')!;
    expect(trail.value).toBe(.8);
    expect(s.callouts[0].wound).toBe(.8);
    while(s.time()*speed<1.15)s.step(speed);
    expect(trail.value).toBeGreaterThan(.4);
    expect(s.visuals.get('target')!.dissolve).toBeLessThan(.01);
    while(s.director.isBusy() && s.time()*speed<3)s.step(speed);
    expect(s.log.find(e=>e.name==='sfx:death')!.time*speed).toBeGreaterThan(1.83);
    expect(trail.value).toBe(0);
    expect(s.director.trails.size).toBe(0);
  });
  it('carries a chain from its moving edge and releases it on healing, skip, or reduced motion',()=>{
    for(const end of ['heal','skip','calm']){
      const s=timeline([{...hit(),amount:400,hpAfter:600}]);
      let hp=1000;
      s.callbacks.lifeBefore=()=>({hp,maxHp:1000});
      s.callbacks.onEventPresented=e=>{if(e.type==='damage')hp=e.hpAfter!;};
      while(s.time()<.9)s.step();
      const first=s.director.trails.get('target')!;
      expect(first.value).toBeLessThan(1);
      expect(first.value).toBeGreaterThan(.6);
      s.director.enqueue([{...hit(),amount:200,hpAfter:400}]);
      s.step();
      expect(s.director.trails.get('target')!.from).toBe(first.value);
      if(end==='heal')s.director.enqueue([{type:'heal',targetUid:'target',amount:50,sourceUid:'actor'}]);
      if(end==='skip')s.director.flushRemaining(s.visuals,s.state,s.callbacks);
      for(let i=0;i<18;i++)s.step(1,false,end==='calm');
      expect(s.director.trails.size).toBe(0);
    }
  });
  it('never trails pure absorption or a dodge',()=>{
    for(const extra of [{shieldAbsorbed:900},{dodged:true}]){
      const s=timeline([{...hit(),...extra,amount:0,hpAfter:340}]);
      s.callbacks.lifeBefore=()=>({hp:340,maxHp:900});
      s.step();
      expect(s.director.trails.size).toBe(0);
    }
  });
  it.each([[1,false],[2,false],[2,true],[3,false]] as const)(
    'binds the score to the illustration and actual contacts (%ix, skip %s)', (speed,skip) => {
      const s=timeline([cast('sun_wukong'),hit(),hit(),hit()]);
      const parts:Array<[string,number,number]>=[];
      s.callbacks.onScore=(beat,track)=>parts.push([beat,track.index,s.time()]);
      while(s.director.isBusy()&&s.time()<8)s.step(speed,skip,false,.093);
      const damage=s.log.filter(item=>item.name==='damage');
      expect(damage).toHaveLength(3);
      expect(parts.filter(([name])=>name==='contact')).toEqual(speed===3 ? [] :
        damage.map(({time},index)=>['contact',index,time]));
      expect(parts.map(([name])=>name)).toEqual(speed===3?[]:[
        ...(skip?[]:['portrait','inscription']),'lift','release','contact','release','contact','release','contact',
      ]);
    });

  it('resolves a capped protective rite once, even without numerical feedback',()=>{
    const s=timeline([cast('nuwa')]);
    const parts:string[]=[];
    s.callbacks.onScore=beat=>parts.push(beat);
    while(s.director.isBusy()&&s.time()<8)s.step();
    expect(parts.filter(beat=>beat==='contact')).toHaveLength(1);
  });

  it.each(['pangu','xingtian','wen_zhong','leizhenzi'])('articulates every %s contact without replaying the full drum', id => {
    const s = timeline([cast(id), hit(), hit(), hit()]);
    const notes: unknown[] = [];
    s.callbacks.onAudioCue = (cue, _fx, _tier, index, last, sequence) => {
      if (cue === 'impact') notes.push([s.time(),index,last,sequence]);
    };
    while (s.director.isBusy() && s.time() < 8) s.step(s.dispatched.length > 1 ? 2 : 1);
    const damage = s.log.filter(e => e.name === 'damage');
    expect(damage).toHaveLength(3);
    expect(notes).toEqual(damage.map(({time},i) => [time,i,i===2,['pangu','xingtian'].includes(id)?'cleave':'bolt']));
    expect(s.log.filter(e => e.name === 'sfx:hit').map(e => e.time)).toEqual([damage[2].time]);
  });

  it.each([
    [0, 12, 'block', '护盾吸收', '81'],
    [0, 0, 'shatter', '破盾', '81'],
    [27, 0, 'shatter', '破盾 81', '-27'],
  ] as const)('matches sound and shield state on contact for damage %i with shield %i left',
    (amount, shieldAfter, sound, label, value) => {
      const s = timeline([cast('wen_zhong'), { ...hit(), amount, shieldAfter, shieldAbsorbed:81 }]);
      const breaks: boolean[] = [];
      s.FX.impacts.intercept = (_uid, _p, _size, broken) => breaks.push(broken);
      while (s.director.isBusy() && s.time() < 8) s.step();
      expect(breaks).toEqual([shieldAfter === 0]);
      expect(s.callouts).toContainEqual(expect.objectContaining({ label, value }));
      const time = s.log.find(e => e.name === 'damage')!.time;
      for (const name of ['impact','sfx:'+sound]) expect(s.log).toContainEqual({name,time});
    });

  it.each([1,2] as const)('sounds each material once as a wave reaches its actual recipient at %i×', speed => {
    // Dispatch begins on the far side, while the visible fault begins at the boss.
    const ids=['far','near','boss','extra','last'];
    const events:BattleEvent[]=[{...cast('pangu'),targetUids:ids},
      {...hit('far'),shieldAbsorbed:13,shieldAfter:0},
      {...hit('near'),amount:0,shieldAbsorbed:23,shieldAfter:30},
      {...hit('boss'),crit:true},hit('extra'),{...hit('last'),shieldAbsorbed:7,shieldAfter:0}];
    const state={units:['actor',...ids].map((uid,i)=>({uid,isBoss:uid==='boss',team:i?'enemy':'player'}))} as BattleState;
    const s=timeline(events,state);
    ids.forEach((id,i)=>s.visuals.set(id,visual([1050,700,610,860,1180][i],212)));
    const shown=new Map<string,number>(), sounds:unknown[]=[], notes:unknown[]=[];
    s.callbacks.onEventPresented=ev=>{ if(ev.type==='damage') shown.set(ev.targetUid,s.time()); };
    s.callbacks.onAudioSfx=(kind,_layer,uid)=>sounds.push([kind,uid,s.time()]);
    s.callbacks.onReadout=(rank,_id,uid)=>{ if(rank>=0) notes.push([uid,s.time()]); };
    while (s.director.isBusy() && s.time()<12) s.step(speed);
    expect(s.dispatched).toEqual(events);
    expect([...shown.keys()]).toEqual(['boss','near','extra','far','last']);
    expect(sounds).toEqual([['crit','boss',shown.get('boss')],['block','near',shown.get('near')],
      ['shatter','far',shown.get('far')]]);
    expect(notes).toEqual([...shown]);
  });

  it.each([false,true])('omits damage notes for dodged targets without dropping shield receipts (all dodge: %s)',allDodge=>{
    const ids=['left','target','right'];
    const events:BattleEvent[]=[{...cast('pangu'),targetUids:ids},...ids.map(uid=>({
      ...hit(uid),amount:0,dodged:allDodge || uid!=='target',shieldAbsorbed:!allDodge && uid==='target'?45:0,
      shieldAfter:70,
    }))];
    const s=timeline(events);
    ids.forEach((id,i)=>s.visuals.set(id,visual(470+i*173,215)));
    const notes:string[]=[],contacts:string[]=[];
    s.callbacks.onReadout=(rank,_id,uid)=>notes.push(rank<0?'seal':uid!);
    s.callbacks.onScore=beat=>{ if(beat==='contact')contacts.push(beat); };
    while (s.director.isBusy() && s.time()<12) s.step(2);
    expect(s.dispatched).toEqual(events);
    expect(contacts).toEqual(allDodge?[]:['contact']);
    expect(notes).toEqual(allDodge?[]:['target','seal']);
  });

  it('combines paired bolts and discards pending shield sounds on skip after a speed change', () => {
    const ids=['left','target','right'];
    const hits=ids.flatMap(uid=>[{...hit(uid),amount:0,shieldAbsorbed:70,shieldAfter:30},
      {...hit(uid),shieldAbsorbed:30,shieldAfter:0}]);
    const s=timeline([{...cast('leizhenzi'),targetUids:ids},...hits]);
    ids.forEach((id,i)=>s.visuals.set(id,visual(470+i*173,215)));
    const sounds:unknown[]=[],shown:string[]=[];
    s.callbacks.onAudioSfx=(kind,_layer,uid)=>sounds.push([kind,uid]);
    s.callbacks.onEventPresented=ev=>{ if(ev.type==='damage') shown.push(ev.targetUid); };
    while (!shown.length && s.director.isBusy() && s.time()<8) s.step(s.dispatched.length>1?2:1);
    expect(shown).toEqual(['target','target']);
    expect(sounds).toEqual([['shatter','target']]);
    s.director.flushRemaining(s.visuals,s.state,s.callbacks);
    expect(shown).toHaveLength(6);
    expect(sounds).toHaveLength(1);
  });

  it('keeps a rescue distinct from a revival and merges the ordinary heals following it', () => {
    const events:BattleEvent[]=[
      {type:'death_intercept',targetUid:'actor',label:'保命',healAmount:52},
      {...cast('guanyin','exclusive'),targetUids:['actor','friend']},
      {type:'heal',targetUid:'fallen',sourceUid:'actor',amount:1367,revive:true},
      {type:'heal',targetUid:'actor',sourceUid:'actor',amount:761},
      {type:'heal',targetUid:'friend',sourceUid:'actor',amount:568},
    ];
    const s=timeline(events), sounds:unknown[]=[], shown:unknown[]=[];
    s.visuals.set('fallen',visual(200,471));
    s.visuals.set('friend',visual(480,471));
    s.callbacks.onAudioSfx=(kind,layer,uid)=>sounds.push([kind,layer,uid,s.time()]);
    s.callbacks.onEventPresented=ev=>{
      if(ev.type==='death_intercept'||ev.type==='heal'&&ev.revive)
        shown.push(['heal',ev.type==='death_intercept'?'rescue':'revive',ev.targetUid,s.time()]);
    };
    while (s.director.isBusy() && s.time()<8) s.step(2,true);
    expect(s.dispatched).toEqual(events);
    expect(shown).toHaveLength(2);
    expect(sounds).toEqual(shown);
  });

  it('shows only landed results in action briefs and separates consecutive identical casts', () => {
    const move = cast('sun_wukong');
    const direct = hit(), second = { ...hit(), crit:true }, follow = { ...hit(), isReaction:true };
    const defense = { type:'shield', targetUid:'actor', sourceUid:'actor', amount:91 } as const;
    const events = [move,direct,follow,second,defense,move,hit()];
    for (const speed of [1,2,3] as const) {
      const s = timeline(events);
      expect(s.director.brief).toBeNull();
      s.step(speed);
      const first = s.director.brief!;
      expect(first.index).toBe(0);
      expect(first.count).toBe(0);
      expect(first.cast).not.toHaveProperty('targetUids');
      expect(first.delivered).toEqual([]);
      expect(first.phase).toBe(speed === 3 ? 'windup' : 'cut');
      const ids = new Set<number>();
      // Two consecutive cinematic cuts, plus the recovery after each cast.
      while (s.director.isBusy() && s.time() < 14) {
        s.step(speed);
        const brief = s.director.brief;
        if (!brief) continue;
        ids.add(brief.id);
        const current = s.dispatched.slice(s.dispatched.lastIndexOf(move)+1);
        expect(brief.delivered).toEqual(current);
        expect(brief.count).toBe(current.filter(e => e.type === 'damage' && !e.isReaction).length);
        expect(brief.progress).toBeGreaterThanOrEqual(0);
        expect(brief.progress).toBeLessThanOrEqual(1);
      }
      expect(first.delivered).toEqual([]);
      expect(ids.size).toBe(2);
      expect(s.director.brief).toBeNull();
      expect(s.dispatched).toEqual(events);
    }
  });

  it('keeps a team caption between its HP track and the next row across both field orientations', () => {
    for (const [w, h] of [[320, 568], [568, 320], [667, 375], [844, 390], [1280, 720], [2560, 1440]]) {
      for (const boss of [true, false]) for (const team of ['enemy', 'player'] as const) {
        const field = battleLayout(w, h, boss);
        const center = formationCaption(field, team);
        const a = field.coordinates(team, 1), b = field.coordinates(team, 4);
        expect(center.x).toBe((a.x + b.x) / 2);
        expect(center.y - 5).toBeGreaterThan(Math.min(a.y, b.y) + field.unitH * .50 + 4);
        expect(center.y + 5).toBeLessThan(Math.max(a.y, b.y) - field.unitH * .50);
        const offWeapon = formationCaption(field, team, true);
        if (field.split || team === 'player') expect(offWeapon.y).toBeLessThan(Math.min(a.y, b.y) - field.unitH * .41);
        else expect(offWeapon.y).toBeGreaterThan(Math.max(a.y, b.y) + field.unitH * .60);
      }
    }
  });

  it('rotates all slot centers and a stopped cudgel without advancing time or triggering a second hit', () => {
    const sizes = [[844, 390], [390, 844], [2560, 1440], [320, 568], [568, 320], [1280, 720]];
    for (const boss of [false, true]) {
      let from = battleLayout(1280, 720, boss);
      for (const [w, h] of sizes) {
        const to = battleLayout(w, h, boss);
        const p = arenaProjection(from, to);
        for (const team of ['enemy', 'player'] as const) for (let i = 0; i < 6; i++) {
          const a = from.coordinates(team, i);
          expect(p.point(a.x, a.y)).toEqual(to.coordinates(team, i));
        }
        from = to;
      }
    }
    const s = timeline([cast('sun_wukong'), hit(), hit()]);
    const old = battleLayout(1280, 720, false), next = battleLayout(390, 844, false);
    for (const [uid, v] of s.visuals) {
      const pos = old.coordinates(uid === 'actor' ? 'player' : 'enemy', 1);
      v.x = v.baseX = pos.x;
      v.y = v.baseY = pos.y;
    }
    for (let i = 0; i < 60 * 5 && s.dispatched.length < 2; i++) s.step();
    const before = s.FX.actionFrame!.action.time;
    const stop = s.director.hitstopTimer;
    expect(stop).toBeGreaterThan(0);
    const p = arenaProjection(old, next);
    for (const v of s.visuals.values()) {
      const projected = p.point(v.baseX, v.baseY);
      v.baseX = projected.x;
      v.baseY = projected.y;
    }
    s.director.reflow(p, next.width, next.height, s.visuals, s.FX, false);
    const f = s.FX.actionFrame!;
    const v = s.visuals.get('target')!;
    expect(f.target).toEqual({ x: v.x, y: v.y });
    expect(f.action.time).toBe(before);
    expect(s.director.hitstopTimer).toBe(stop);
    expect(s.dispatched.map(e => e.type)).toEqual(['cast', 'damage']);
    expect(f.width).toBe(next.width);
    expect(f.height).toBe(next.height);
  });

  it('keeps the closing staff blow beside its splash without creating extra weapon strokes', () => {
    const move = cast('sun_wukong');
    const splash = { ...hit('other'), isReaction: true, isTrue: true, bonusLabel: '棒震山河' };
    const direct = [hit(), hit(), hit()];
    const track = new SkillTrack(move, [...direct, splash], true);
    expect(track.hits).toEqual(direct);
    expect(track.volley).toBe(false);
    expect([...track.damagedUids]).toEqual(['target']);
    const events = [move, ...direct, splash];
    const s = timeline(events);
    s.visuals.set('other', visual(846, 243));
    while (s.director.isBusy() && s.time() < 15) s.step();
    expect(s.dispatched).toEqual(events);
    const digits = s.callouts.filter(c => c.value?.startsWith('-'));
    expect(digits.map(c => c.anchor?.x)).toEqual([640, 640, 640, 846]);
    expect(digits.at(-1)?.cls).toBe('ft-chain');
    const isolated = new SkillTrack(move, [...direct, bolt('other'), move, splash], true);
    expect([...isolated.readoutTargets]).toEqual(['target']);
  });

  it('holds every actual cudgel contact before shifting HP, including crossed frames and a counter', () => {
    const counter = { ...hit('actor'), sourceUid: 'target', isCounter: true };
    const events = [cast('sun_wukong'), hit(), counter, hit(), hit()];
    const s = timeline(events);
    const contacts: number[] = [];
    const cue = s.callbacks.onAudioCue;
    const accents: [number | undefined, boolean | undefined][] = [];
    const swings: typeof accents = [];
    s.callbacks.onAudioCue = (...args) => {
      if (args[0] === 'impact') accents.push([args[3], args[4]]);
      if (args[0] === 'swing') swings.push([args[3], args[4]]);
      cue?.(...args);
    };
    let count = 0;
    for (let i = 0; i < 600 && s.director.isBusy(); i++) {
      s.step(1, false, false, i % 11 === 8 ? 0.091 : 1 / 72);
      if (!contacts.length && s.dispatched.length === 1) {
        expect(s.FX.shakeAmp).toBe(0);
        expect(s.visuals.get('target')!.hitFlash).toBe(0);
        expect(s.FX.shockwaves).toHaveLength(0);
      }
      for (const ev of s.dispatched.slice(count)) {
        if (ev.type !== 'damage' || ev.isCounter) continue;
        const f = s.FX.actionFrame!;
        const pose = cudgelPose(f, f.launch);
        const target = s.visuals.get(ev.targetUid)!;
        expect(pose.tip.x).toBeCloseTo(target.x, 4);
        expect(pose.tip.y).toBeCloseTo(target.y, 4);
        expect(target.hitFlash).toBeGreaterThan(0.45);
        expect(s.director.hitstopTimer).toBeGreaterThan(0);
        contacts.push(s.time());
      }
      count = s.dispatched.length;
    }
    expect(contacts).toHaveLength(3);
    expect(contacts[0]).toBeGreaterThan(1.97);
    expect(contacts[2] - contacts[1]).toBeGreaterThan(0.36);
    expect(s.log.filter(e => e.name === 'impact').map(e => e.time)).toEqual(contacts);
    expect(accents).toEqual([[0, false], [1, false], [2, true]]);
    expect(swings).toEqual(accents);
    const reflected = s.log.filter(e => e.name === 'damage')[1].time;
    expect(reflected - contacts[0]).toBeGreaterThan(0.19);
    expect(reflected).toBeLessThan(contacts[1]);
    expect(s.FX.rebound).toBeNull();
    expect(s.dispatched).toEqual(events);
    expect(s.FX.actionFrame).toBeNull();
    expect(s.director.isBusy()).toBe(false);
  });

  it('plants the Bull King’s iron cap, not the Monkey King’s staff tip, at the strike point', () => {
    for (const tier of ['basic','ultimate'] as const) {
      const track = new SkillTrack(cast('boss_niumowang',tier), [hit()], false);
      expect(track.technique.prop).toBe('prop_iron_staff');
      const goal = { x:192, y:271 };
      track.time=track.contactAt;
      const contact=meleePose(track.sample({ x:1033,y:156 },goal,1280,720,false),1);
      expect(contact.center.x+Math.cos(contact.angle)*contact.width*45/96).toBeCloseTo(goal.x,4);
      expect(contact.center.y+Math.sin(contact.angle)*contact.width*45/96).toBeCloseTo(goal.y,4);
    }
  });

  it('withdraws and rematerializes a weapon around each boss phase without skipping the rest of a combo', () => {
    const bosses = ['boss_aobing', 'boss_niumowang', 'boss_lijing', 'boss_wenzhong', 'boss_luohou'];
    for (const deityId of bosses) {
      const events: BattleEvent[] = [
        cast('sun_wukong'), hit(),
        { type: 'phase_transition', uid: 'target', deityId, phase: 2, label: '换相' },
        { type: 'shield', targetUid: 'target', sourceUid: 'target', amount: 120 },
        hit(), hit(),
      ];
      const s = timeline(events);
      let withdrew = false;
      let resumed = false;
      const poses = new Set<string>();
      const renderer = {
        width: 1280, height: 720, propFrames: atlas.frames, fxClips: fxAtlas.clips,
        beginFxBatch() {}, pushFxQuad() {}, flushFxBatch() {}, drawFxClips() {}, drawPlate() {}, drawStroke() {},
        drawProps(items: PropDrawItem[]) { items.forEach(p => poses.add(p.propId)); },
      } as unknown as GlEngine;
      while (s.director.isBusy() && s.time() < 7) {
        s.step(1, true);
        const f = s.FX.actionFrame;
        if (f && s.dispatched.length === 3 && !f.fade) {
          withdrew = true;
          s.FX.submitOverlayFx(renderer, s.time());
        }
        if (f?.action.index === 1 && f.fade > 0 && f.fade < 0.9) resumed = true;
      }
      expect(withdrew && resumed).toBe(true);
      expect(poses.size).toBeGreaterThan(0);
      expect(poses.has('prop_wukong_avatar')).toBe(false);
      for (const prop of poses) expect(prop in atlas.frames).toBe(true);
      expect(s.dispatched).toEqual(events);
      expect(s.log.filter(e => e.name === 'impact')).toHaveLength(3);
      expect(s.director.isBusy()).toBe(false);
    }
  });

  it('distinguishes anticipation, lunge and return, and never starts the next actor in the recovery pose', () => {
    const s = timeline([cast('nezha', 'basic'), hit(), cast('hou_yi', 'basic'), hit()]);
    const a = s.visuals.get('actor')!;
    let maxY = a.y;
    let minY = a.y;
    let hitTime = 0;
    while (s.director.isBusy() && s.time() < 4) {
      s.step();
      if (s.dispatched.length <= 1) {
        maxY = Math.max(a.y, maxY);
        minY = Math.min(a.y, minY);
      }
      if (!hitTime && s.dispatched.length === 2) {
        hitTime = s.time();
        const f = s.FX.actionFrame!;
        expect(meleePose(f, f.launch).tip.y).toBeCloseTo(243, 3);
      }
    }
    expect(maxY).toBeGreaterThan(a.baseY + 10);
    expect(minY).toBeLessThan(a.baseY - 43);
    expect(hitTime).toBeGreaterThan(0.51);
    expect(s.log.filter(x => x.name === 'cast')[1].time - hitTime).toBeGreaterThan(0.38);
    expect(a.y).toBeCloseTo(a.baseY, 2);
    expect(s.director.isBusy()).toBe(false);
  });

  it('traces a moving blade from earlier poses without modifying the combat clock or overshooting the contact', () => {
    for (const [w,h] of [[1280,720], [320,568], [844,390]]) {
      const board = battleLayout(w,h,false);
      const actor = board.coordinates('player',3), target = board.coordinates('enemy',2);
      for (const id of ['yang_jian','nezha','pangu','ao_bing','niu_mowang']) {
        const t = new SkillTrack(cast(id,'basic'), [hit()], false);
        for (const quiet of [false,true]) {
          const trail: Array<{x:number;y:number}> = [];
          const gl = {
            propFrames:atlas.frames, beginFxBatch() {}, flushFxBatch() {}, drawProps() {},
            pushFxQuad(x:number,y:number,_w:number,_h:number,_c:number[],_r:number,mode:number) {
              if (mode === 32) trail.push({x,y});
              if (mode === 33) throw Error('Contact stroke cannot fire before a landed hit');
            },
          } as unknown as GlEngine;
          t.time = t.launchAt + .741 * (t.contactAt - t.launchAt);
          const before = t.time;
          const f = t.sample(actor,target,w,h,false,board);
          drawAction(gl,t.time,f,quiet);
          drawChargedEdge(gl,f);
          expect(t.time).toBe(before);
          expect(t.phase).toBe('approach');
          expect(t.sample(actor,target,w,h,false,board).actor).toEqual(f.actor);
          if (quiet) expect(trail).toHaveLength(0);
          else {
            expect(trail.length).toBeGreaterThan(1);
            expect(trail[0]).not.toEqual(trail.at(-1));
          }
          t.time = t.contactAt;
          const p = meleePose(t.sample(actor,target,w,h,false,board),1);
          expect(p.tip.x).toBeCloseTo(target.x,4);
          expect(p.tip.y).toBeCloseTo(target.y,4);
        }
      }
    }
  });

  it('keeps the four signature strokes on the cast clock and suppresses new trails at reduced motion and turbo', () => {
    const field = battleLayout(1120,630,false);
    const home = field.coordinates('player',1), target = field.coordinates('enemy',4);
    const marks: number[][] = [];
    const renderer = {
      width:1120, height:630, propFrames:atlas.frames,
      beginFxBatch() {}, flushFxBatch() {}, drawAureole() {}, drawProps() {},
      pushFxQuad(x:number,y:number,w:number,h:number,rgba:number[],rot:number,mode:number,seed:number,size:number) {
        if (mode >= 45) marks.push([mode,x,y,w,h,...rgba,rot,seed,size]);
      }
    } as unknown as GlEngine;
    for (const [id,kind] of [['sun_wukong','ultimate'],['nezha','exclusive'],['nuwa','ultimate'],['tongtian','exclusive']] as const) {
      const track = new SkillTrack(cast(id,kind),[hit()],false,[],4,5,true);
      const time = track.time = track.launchAt + .83*(track.contactAt-track.launchAt);
      const draw = (reduced:boolean,quiet:boolean) => {
        const f = track.sample(home,target,1120,630,reduced,field);
        f.receivers.push(home);
        if (id==='nuwa') expect(castSky(f,1,0,0)?.mode).toBe(reduced ? undefined : 16);
        drawAction(renderer,time,f,quiet);
        return marks.splice(0);
      };
      const original = draw(false,false);
      expect(original.some(m=>m[0]===45),id).toBe(true);
      expect(original.every(m=>m.every(Number.isFinite)),id).toBe(true);
      expect(original.some(m=>m[0]===46),id).toBe(id==='sun_wukong');
      expect(draw(false,false)).toEqual(original);
      expect(draw(false,true)).toEqual([]);
      expect(draw(true,false)).toEqual([]);
      expect(track.time).toBe(time);
    }
  });

  it('keeps each strong skill and each evolved form visually distinct at equal rank, without delaying contact', () => {
    // Compare silhouettes and motion at identical charge and swing positions.
    // Deliberately ignore tint, alpha, UI text, absolute cut-in time and aura.
    const frame = battleLayout(1280, 720, false);
    const geometry: (number | string)[] = [];
    const camera = {
      width: 1280, height: 720, propFrames: atlas.frames,
      beginFxBatch() {}, flushFxBatch() {}, drawAureole() {},
      pushFxQuad(x: number, y: number, w: number, h: number, _rgba: unknown, rot: number, mode: number) {
        geometry.push(mode, Math.round(x), Math.round(y), Math.round(w), Math.round(h), Math.round(rot * 90));
      },
      drawProps(items: PropDrawItem[]) {
        for (const p of items) geometry.push(p.propId, Math.round(p.x), Math.round(p.y), Math.round(p.w), Math.round(p.rot * 90));
      },
    } as unknown as GlEngine;
    const collisions: string[] = [];
    const seen = new Map<string, string>();
    for (const id of PLAYABLE_DEITY_IDS) {
      for (const kind of ['ultimate', 'exclusive'] as const) {
        const ev = cast(id, kind);
        const due = new SkillTrack(ev, [hit()], false).firstContact;
        for (const evolved of [false, true]) {
          const track = new SkillTrack(ev, [hit()], false, [], 4, 5, evolved);
          expect(track.firstContact).toBe(due);
          geometry.length = 0;
          for (const k of [0, .347, .812, 1]) {
            track.time = track.launchAt + k * (track.contactAt - track.launchAt);
            const f = track.sample({ x: 203, y: 407 }, { x: 1024, y: 244 }, 1280, 720, false, frame);
            f.receivers.push({ x: 108, y: 421 }, { x: 293, y: 249 });
            drawAction(camera, track.time, f);
          }
          const key = id + '/' + kind + (evolved ? '/ascended' : '');
          const shape = geometry.join(',');
          if (seen.has(shape)) collisions.push(seen.get(shape) + ' = ' + key);
          seen.set(shape, key);
        }
      }
    }
    expect(collisions).toEqual([]);
  });

  it('keeps the live dragon mouth attached and the chariot horn on contact on both axes', () => {
    for (const [w, h] of [[1280, 720], [320, 568], [844, 390]]) {
      const arena = battleLayout(w, h, false);
      for (const side of ['player', 'enemy'] as const) {
        const home = arena.coordinates(side, 1);
        const target = arena.coordinates(side === 'player' ? 'enemy' : 'player', 2);
        for (const kind of ['ultimate', 'exclusive'] as const) {
          const track = new SkillTrack(cast('hong_haier', kind), [hit()], false, [], 4, 5, true);
          for (const k of [.127, .617, 1]) {
            track.time = track.launchAt + k * (track.contactAt - track.launchAt);
            const f = track.sample(home, target, w, h, false, arena);
            if (kind === 'ultimate') {
              const pose = samadhiPose(f, shoulder(f, 21));
              const lip = avatarJoint(pose.center, pose.w, pose.roll, pose.side, 128, 96, 123, 48);
              expect(lip.x).toBeCloseTo(pose.mouth.x, 4);
              expect(lip.y).toBeCloseTo(pose.mouth.y, 4);
              if (k === 1) {
                expect(pose.impact.x).toBeCloseTo(target.x, 4);
                expect(pose.impact.y).toBeCloseTo(target.y, 4);
              }
            } else {
              const pose = chariotPose(f, shoulder(f, 15));
              const horn = avatarJoint(pose.center, pose.w, pose.roll, pose.side, 80, 64, 77, 24);
              expect(horn.x).toBeCloseTo(pose.tip.x, 4);
              expect(horn.y).toBeCloseTo(pose.tip.y, 4);
              if (k === 1) {
                expect(horn.x).toBeCloseTo(target.x, 4);
                expect(horn.y).toBeCloseTo(target.y, 4);
              }
            }
          }
        }
      }
    }
  });

  it('launches one physical Godslayer on the last lotus petal and drives it through each column hit', () => {
    for (const [width, height] of [[320, 568], [844, 390], [1920, 1080]]) {
      const board = battleLayout(width, height, true);
      for (const kind of ['ultimate', 'exclusive'] as const) {
        const track = new SkillTrack(cast('boss_luohou', kind), [hit('one'), hit('two')], false);
        const home = board.coordinates('enemy', 4);
        const heart = { x: width * .5, y: height * .375 };
        for (const slot of [1, 4]) {
          const target = board.coordinates('player', slot);
          if (slot === 4) track.nextStroke(target);
          track.time = track.contactAt;
          const f = track.sample(home, target, width, height, false, board);
          const spear = godslayerPose(f, heart, 182);
          const point = avatarJoint(spear.center, spear.width, spear.angle, 1, 96, 48, 94, 24);
          const grip = avatarJoint(spear.center, spear.width, spear.angle, 1, 96, 48, 16, 24);
          expect(point.x).toBeCloseTo(target.x, 5);
          expect(point.y).toBeCloseTo(target.y, 5);
          expect(grip.x).toBeCloseTo(spear.hand.x, 5);
          expect(grip.y).toBeCloseTo(spear.hand.y, 5);
          const visible: string[] = [];
          drawAction({
            width, height, propFrames: atlas.frames, drawAureole() {}, beginFxBatch() {},
            flushFxBatch() {}, pushFxQuad() {},
            drawProps(items: PropDrawItem[]) {
              visible.push(...items.filter(it => it.tint.slice(0, 3).every(c => c === 1)).map(it => it.propId));
            },
          } as unknown as GlEngine, track.time, f);
          expect(visible).toContain('prop_chaos_lotus');
          expect(visible.filter(id => id === 'prop_godslayer')).toHaveLength(kind === 'exclusive' || track.last ? 1 : 0);
          track.land(target, f.actor);
        }
      }
    }
  });

  it('projects Pangu’s fist and cutting edge from two independent atlas anchors through every sweep', () => {
    for (const [w,h] of [[320,568],[844,390],[1280,720],[1920,1080]]) {
      const field = battleLayout(w,h,false);
      const home = field.coordinates('player',5);
      for (const kind of ['ultimate','exclusive'] as const) for (const slot of [0,1,2,3,4,5]) {
        const track = new SkillTrack(cast('pangu',kind),[hit()],false,[],4,5,true);
        const target = field.coordinates('enemy',slot);
        let liftedWidth = 0;
        for (const k of [0,.21,.65,.9,1]) {
          track.time = track.launchAt + (track.contactAt-track.launchAt)*k;
          const f = track.sample(home,target,w,h,false,field);
          const { center, posture, width, axe } = panguPose(f,k);
          liftedWidth ||= axe.width;
          // Shoulder travel, rather than stretching the shaft, follows
          // a sweep across three columns in a landscape battlefield.
          if (field.split) {
            expect(axe.width / liftedWidth).toBeGreaterThan(.717);
            expect(axe.width / liftedWidth).toBeLessThan(1.315);
          }
          const u = 41*width*f.side/192, v = -14*width/192;
          const dx = Math.cos(axe.angle)*axe.width/96, dy = Math.sin(axe.angle)*axe.width/96;
          expect(axe.center.x - 36*dx - 29*dy).toBeCloseTo(center.x+u*Math.cos(posture)-v*Math.sin(posture),5);
          expect(axe.center.y - 36*dy + 29*dx).toBeCloseTo(center.y+u*Math.sin(posture)+v*Math.cos(posture),5);
          if (k === 1) {
            expect(axe.center.x + 42*dx + 5*dy).toBeCloseTo(target.x,5);
            expect(axe.center.y + 42*dy - 5*dx).toBeCloseTo(target.y,5);
          }
        }
      }
    }
  });

  it('recalls each of the four swords from the previous victim while a different tip advances', () => {
    for (const [width,height] of [[320,568],[1280,720]]) for (const kind of ['ultimate','exclusive'] as const) {
      const board = battleLayout(width,height,false);
      const home = board.coordinates('player',1);
      const n = kind === 'exclusive' ? 4 : 2;
      const hits = Array.from({ length:6*n },(_,i) => hit('slot'+Math.floor(i/n)));
      const track = new SkillTrack(cast('tongtian',kind),hits,false,[],4,5,true);
      for (let i=0;i<hits.length;i++) {
        const target = board.coordinates('enemy',Math.floor(i/n));
        track.time = track.launchAt;
        const first = track.sample(home,target,width,height,false,board);
        if (i) {
          const old = swordPose(first,home,(i-1)%4);
          expect(old.returning).toBe(true);
          expect(old.tip.x).toBeCloseTo(track.previousPoint!.x,5);
          expect(old.tip.y).toBeCloseTo(track.previousPoint!.y,5);
        }
        track.time = track.contactAt;
        const contact = track.sample(home,target,width,height,false,board);
        const blade = swordPose(contact,home,i%4);
        expect(blade.active).toBe(true);
        expect(blade.center.x+Math.cos(blade.angle)*blade.length*45/96).toBeCloseTo(target.x,5);
        expect(blade.center.y+Math.sin(blade.angle)*blade.length*45/96).toBeCloseTo(target.y,5);
        track.land(target,contact.actor);
        if (i<hits.length-1) track.nextStroke();
      }
    }
  });

  it('occludes swords behind Tongtian’s eyes and releases all three Yuqing pearls into one contact', () => {
    const board = battleLayout(1280,720,false);
    const home = board.coordinates('player',1);
    const target = board.coordinates('enemy',1);
    const props: string[] = [];
    const pearls: { x: number, y: number }[] = [];
    const gl = {
      propFrames: atlas.frames, beginFxBatch() {}, flushFxBatch() {}, drawAureole() {},
      pushFxQuad(x: number, y: number, _w: number, _h: number, _rgba: unknown, _rot: number, mode: number) {
        if (mode === 34) pearls.push({x,y});
      },
      drawProps(items: PropDrawItem[]) { props.push(...items.map(p => p.propId)); },
    } as unknown as GlEngine;
    for (const kind of ['ultimate','exclusive'] as const) {
      const track = new SkillTrack(cast('tongtian',kind),[hit()],false,[],4,5,true);
      track.time = track.launchAt + .434 * (track.contactAt-track.launchAt);
      drawAction(gl,track.time,track.sample(home,target,1280,720,false,board));
      expect(props.some(id => id.startsWith('prop_sword_'))).toBe(true);
      expect(props.at(-1)).toBe('prop_tongtian_avatar_awakened');
      props.length = 0;
    }
    const track = new SkillTrack(cast('yuanshi','basic'),[hit()],false,[],4,5,true);
    for (const k of [.5,1]) {
      track.time = track.launchAt + k * (track.contactAt-track.launchAt);
      drawAction(gl,track.time,track.sample(home,target,1280,720,false,board));
      expect(pearls).toHaveLength(3);
      if (k === .5) expect(new Set(pearls.map(p=>Math.round(p.y))).size).toBeGreaterThan(1);
      else for (const p of pearls) {
        expect(p.x).toBeCloseTo(target.x,5);
        expect(p.y).toBeCloseTo(target.y,5);
      }
      pearls.length = 0;
    }
  });

  it('pivots the fan by its handle and changes the thunder source only after a confirmed contact', () => {
    for (const [w,h] of [[320,568],[844,390],[1280,720]]) for (const team of ['enemy','player'] as const) {
      const board = battleLayout(w,h,false);
      const home = board.coordinates(team,1);
      const targets = [0,1,2].map(i=>board.coordinates(team==='player'?'enemy':'player',i));
      for (const kind of ['ultimate','exclusive'] as const) {
        const fan = new SkillTrack(cast('tieshan',kind),[hit()],false,[],4,5,true);
        for (const k of [0,.342,.821,1]) {
          fan.time = fan.launchAt + k*(fan.contactAt-fan.launchAt);
          const f = fan.sample(home,targets[1],w,h,false,board);
          const p = fanPose(f,shoulder(f,23));
          const u = p.w/80;
          const co = Math.cos(p.roll), si = Math.sin(p.roll);
          expect(p.body.x+(-29*f.side*co-24*si)*u).toBeCloseTo(p.pivot.x,4);
          expect(p.body.y+(-29*f.side*si+24*co)*u).toBeCloseTo(p.pivot.y,4);
          expect(p.body.x+(31*f.side*co+20*si)*u).toBeCloseTo(p.leaf.x,4);
          expect(p.body.y+(31*f.side*si-20*co)*u).toBeCloseTo(p.leaf.y,4);
          if (!board.split) expect(Math.abs(p.center.y-targets[1].y)).toBeGreaterThan(board.unitH);
        }
        const wing = new SkillTrack(cast('leizhenzi',kind),targets.map((_,i)=>hit('slot'+i)),false,[],4,5,true);
        let lastRoll=0;
        for (const [i,target] of targets.entries()) {
          wing.time=wing.launchAt;
          const first=wing.sample(home,target,w,h,false,board);
          const firstPose=stormPose(first,shoulder(first,22));
          if (i) {
            expect(firstPose.roll).toBeCloseTo(lastRoll,5);
            if (kind==='exclusive') expect(firstPose.bolt).toEqual(targets[i-1]);
          }
          wing.time=wing.contactAt;
          const last=wing.sample(home,target,w,h,false,board);
          const p=stormPose(last,shoulder(last,22));
          expect(p.tip.x).toBeCloseTo(target.x,5);
          expect(p.tip.y).toBeCloseTo(target.y,5);
          if (kind==='ultimate') expect(p.bolt).toBe(p.wings[(i%2?-1:1)*last.side<0?0:1]);
          lastRoll=p.roll;
          wing.land(target,last.actor);
          if (i<2) wing.nextStroke();
        }
      }
    }
  });

  it('holds the thunder standard under Yuanshi’s fingers and channels its actual eyelet', () => {
    for (const [w,h] of [[320,568],[844,390],[1280,720],[1920,1080]]) {
      const field = battleLayout(w,h,false);
      const home = field.coordinates('player',1);
      for (const kind of ['ultimate','exclusive'] as const) for (const slot of [0,2,4]) {
        const track = new SkillTrack(cast('yuanshi',kind),[hit()],false,[],4,5,true);
        for (const k of [0,.21,.65,1]) {
          track.time = track.launchAt+(track.contactAt-track.launchAt)*k;
          const f = track.sample(home,field.coordinates('enemy',slot),w,h,false,field);
          const p = imperialPose(f,shoulder(f));
          const dx = Math.cos(p.angle)*p.size/72, dy = Math.sin(p.angle)*p.size/72;
          const u = Math.cos(p.roll)*p.w/168, v = Math.sin(p.roll)*p.w/168;
          expect(p.flag.x-40*dy).toBeCloseTo(p.center.x+40*u*f.side-12*v,5);
          expect(p.flag.y+40*dx).toBeCloseTo(p.center.y+40*v*f.side+12*u,5);
          expect(p.eyelet.x).toBeCloseTo(p.flag.x+48*dy,5);
          expect(p.eyelet.y).toBeCloseTo(p.flag.y-48*dx,5);
          expect(p.orb.x).toBeCloseTo(p.center.x-46*u*f.side+3*v,5);
          expect(p.orb.y).toBeCloseTo(p.center.y-46*v*f.side-3*u,5);
        }
      }
    }
  });

  it('keeps the raised staff in frame with a fixed grip in narrow and wide arenas', () => {
    for (const [w, h] of [[390, 844], [320, 568], [844, 390], [568, 320], [1280, 720], [1440, 900], [1920, 1080]]) {
      for (const col of [0.22, 0.5, 0.78]) {
        const t = new SkillTrack(cast('sun_wukong'), [hit()], true);
        const target = { x: w * col, y: h * 0.35 };
        for (let i = 0; i <= 40; i++) {
          t.time = t.launchAt + i / 40 * (t.contactAt - t.launchAt);
          const f = t.sample({ x: w / 2, y: h * 0.53 }, target, w, h, false);
          const p = cudgelPose(f, f.launch);
          expect(p.tip.y).toBeGreaterThan(0.094 * h);
          expect(p.avatar.x - p.avatarWidth * 0.5).toBeGreaterThan(0);
          expect(p.avatar.x + p.avatarWidth * 0.5).toBeLessThan(w);
          expect(p.width).toBeGreaterThan(0);
          expect(p.center.x - Math.cos(p.angle) * p.width * 36 / 96).toBeCloseTo(p.pivot.x, 3);
          expect(p.center.y - Math.sin(p.angle) * p.width * 36 / 96).toBeCloseTo(p.pivot.y, 3);
        }
      }
    }
  });

  it('lifts the low return stroke clear of the action scroll without missing front-rank targets', () => {
    for (const [w, h] of [[1920, 1080], [1280, 720], [844, 390], [568, 320], [320, 568]]) {
      const board = battleLayout(w, h, true);
      for (const slot of [3, 4, 5]) {
        const home = board.coordinates('player', 1);
        const target = board.coordinates('enemy', slot);
        const track = new SkillTrack(cast('sun_wukong'), [hit(), hit(), hit()], false);
        track.time = track.contactAt;
        track.land(target, track.sample(home, target, w, h, false, board).actor);
        track.nextStroke(target);
        for (let step = 0; step <= 32; step++) {
          track.time = track.launchAt + step / 32 * (track.contactAt - track.launchAt);
          const f = track.sample(home, target, w, h, false, board);
          const pose = cudgelPose(f, f.launch);
          expect(pose.tip.y + pose.width * .048).toBeLessThan(h * .778);
          if (step === 32) {
            expect(pose.tip.x).toBeCloseTo(target.x, 4);
            expect(pose.tip.y).toBeCloseTo(target.y, 4);
          }
        }
      }
    }
  });

  it('keeps the awakened apparition in frame when a finishing blow retargets across the board', () => {
    for (const [w,h] of [[320,568],[390,844],[844,390],[1280,720]]) {
      const board = battleLayout(w,h,false);
      const home = board.coordinates('player',1);
      for (const order of [[2,0,4],[0,2,5],[1,3,0]]) {
        const t = new SkillTrack(cast('sun_wukong'), order.map(i => hit(String(i))), false, [], 4, 5, true);
        for (const [i,slot] of order.entries()) {
          const target = board.coordinates('enemy',slot);
          if (i) t.nextStroke(target);
          for (let j=0; j<=20; j++) {
            t.time = t.launchAt + j/20*(t.contactAt-t.launchAt);
            const f = t.sample(home, target, w,h,false,board);
            const p = cudgelPose(f, f.launch);
            const seal = palmSeal(p, f.side);
            expect(p.avatar.x - .5*p.avatarWidth, [w,i,slot].join(':')).toBeGreaterThan(0);
            expect(p.avatar.x + .5*p.avatarWidth).toBeLessThan(w);
            expect(Math.hypot(seal.x-p.avatar.x,seal.y-p.avatar.y)).toBeCloseTo(p.avatarWidth*Math.hypot(44,2)/192,4);
            if (j === 20) {
              expect(p.tip.x).toBeCloseTo(target.x,4);
              expect(p.tip.y).toBeCloseTo(target.y,4);
              t.land(target,f.actor);
            }
          }
        }
      }
    }
  });

  it('sends the ray from the actual brow and both lunges from the nose of the celestial hound', () => {
    for (const [w,h] of [[320,568],[390,844],[844,390],[1280,720]]) {
      const board = battleLayout(w,h,false);
      const home = board.coordinates('player',1);
      for (const slot of [3,5]) for (const ascended of [false,true]) {
        const target = board.coordinates('enemy',slot);
        const t = new SkillTrack(cast('yang_jian','exclusive'),[hit(),hit()],false,[],4,5,ascended);
        for (let i=0; i<2; i++) {
          if (i) t.nextStroke(target);
          t.time = t.contactAt;
          const f = t.sample(home,target,w,h,false,board);
          const p = erlangPose(f,1);
          expect(p.eye.x).toBeCloseTo(p.avatar.x+p.w*40*Math.sin(p.roll)/168,5);
          expect(p.eye.y).toBeCloseTo(p.avatar.y-p.w*40*Math.cos(p.roll)/168,5);
          expect(p.grip.x).toBeCloseTo(p.avatar.x+p.w*(f.side*35*Math.cos(p.roll)-27*Math.sin(p.roll))/168,5);
          expect(p.grip.y).toBeCloseTo(p.avatar.y+p.w*(f.side*35*Math.sin(p.roll)+27*Math.cos(p.roll))/168,5);
          expect(p.end).toEqual({x:target.x,y:target.y});
          const {body,size,angle} = houndPose(f,p.kennel,p.w,1);
          expect(body.x+size*(37*f.side*Math.cos(angle)+11*Math.sin(angle))/80).toBeCloseTo(target.x,4);
          expect(body.y+size*(37*f.side*Math.sin(angle)-11*Math.cos(angle))/80).toBeCloseTo(target.y,4);
          t.land(target,f.actor);
        }
      }
    }
  });

  it('bridges the shoulders and horn of a steed under either facing and rotation', () => {
    for (const side of [-1,1]) for (const turn of [-.4,.12,.27]) {
      const tip = {x:406,y:289};
      const a = steedPose(tip,238,turn,side,true);
      const b = steedPose(a.shoulder,238,turn,side,false);
      for (const k of ['nose','center','fore','hind'] as const) {
        expect(a[k].x).toBeCloseTo(b[k].x,5);
        expect(a[k].y).toBeCloseTo(b[k].y,5);
      }
      expect(a.nose.x).toBeCloseTo(tip.x,5);
      expect(a.nose.y).toBeCloseTo(tip.y,5);
    }
  });

  it('separates an early rear-rank shockwave and pins a charging attacker’s own recovery to its slot', () => {
    const events: BattleEvent[] = [
      { ...cast('niu_mowang','exclusive'),targetUids:['target','rear'] },hit(),
      { ...hit('rear'), isReaction:true, bonusLabel:'余震', amount:132 },
      { type:'heal',sourceUid:'actor',targetUid:'actor',amount:48 },hit('rear'),
    ];
    const s=timeline(events);
    const field=s.director.arena=battleLayout(320,568,false);
    const home = field.coordinates('player',1);
    s.visuals.set('actor',visual(home.x,home.y));
    s.visuals.set('target',visual(160,168));
    s.visuals.set('rear',visual(160,86));
    let pinned=false, beforeDrain=false;
    while(s.director.isBusy() && s.time()<7) {
      s.step();
      if(s.director.pinSelfPlate('actor')) pinned=true;
      if(s.director.actingUid==='actor' && !s.director.hasResponded('actor') && s.director.pinSelfPlate('actor')) beforeDrain=true;
      expect(s.director.pinSelfPlate('rear')).toBe(false);
    }
    expect(beforeDrain).toBe(true);
    expect(pinned).toBe(true);
    expect(s.director.pinSelfPlate('actor')).toBe(false);
    const received=s.callouts.filter(n=>n.targetUid==='rear');
    expect(received.map(n=>n.value)).toEqual(['-132','-703']);
    expect(received[0].anchor).toEqual(received[1].anchor);
    expect(s.callouts.find(n=>n.targetUid==='actor')?.anchor?.x).toBe(home.x);
  });

  it('pours one uninterrupted stream from the inverted dipper onto every subsequent target', () => {
    for (const [w, h] of [[320, 568], [568, 320], [844, 390], [1280, 720]]) {
      const board = battleLayout(w, h, false);
      const home = board.coordinates('player', 1);
      for (const kind of ['ultimate', 'exclusive'] as const) {
        const slots = kind === 'ultimate' ? [4, 3, 5, 1, 0, 2] : [4, 1];
        const action = new SkillTrack(cast('yunxiao', kind), slots.map(i => hit(String(i))), false);
        let previous: ReturnType<typeof dipperPose> | undefined;
        for (const slot of slots) {
          const target = board.coordinates('enemy', slot);
          if (previous) {
            action.nextStroke(target);
            const bridge = dipperPose(action.sample(home, target, w, h, false, board));
            expect(bridge.center).toEqual(previous.center);
            expect(bridge.angle).toBe(previous.angle);
            expect(bridge.tip).toEqual(previous.tip);
          }
          action.advance(2);
          const f = action.sample(home, target, w, h, false, board);
          const pose = dipperPose(f);
          expect(pose.tip).toEqual(target);
          expect(pose.center.y - pose.size * .4).toBeGreaterThan(board.top);
          if (previous) expect(pose.center.y).toBe(previous.center.y);
          action.land(target, f.actor);
          previous = pose;
        }
      }
    }
  });

  it('times six wheel contacts or one column binding with the correct number of audio cues', () => {
    for (const kind of ['ultimate', 'exclusive'] as const) {
      const targets = kind === 'exclusive' ? ['target', 'target', 'left', 'left', 'right', 'right'] : ['target', 'rear'];
      const ev = [cast('nezha', kind), ...targets.map(hit)];
      const s = timeline(ev);
      const field = s.director.arena = battleLayout(1280, 720, false);
      for (const [n, id] of ['left', 'target', 'right', 'rear'].entries()) {
        const pos = field.coordinates('enemy', n === 3 ? 1 : n + 3);
        s.visuals.set(id, visual(pos.x, pos.y));
      }
      const p = field.coordinates('player', 1);
      s.visuals.set('actor', visual(p.x, p.y));
      const cues: string[] = [];
      s.callbacks.onAudioCue = (cue, _, tier, n, final) => {
        expect(tier).toBe(kind);
        if (cue !== 'charge') cues.push([cue, n, final].join(':'));
      };
      let index = 0;
      while (s.director.isBusy() && s.time() < 7) {
        s.step(1, false, false, index % 2 ? .053 : .017);
        if (s.dispatched.length <= 1 + index) continue;
        const f = s.FX.actionFrame!;
        if (f.action.volley) {
          expect(kind).toBe('ultimate');
          expect(f.receivers).toEqual(targets.map(id=>({x:s.visuals.get(id)!.baseX,y:s.visuals.get(id)!.baseY})));
          expect(s.dispatched).toEqual(ev);
          index=targets.length;
          continue;
        }
        const shot = kind === 'exclusive' ? trinityPose(f, f.launch) : sashPose(f);
        const victim = s.visuals.get(targets[index])!;
        expect(shot.tip.x).toBeCloseTo(victim.x, 5);
        expect(shot.tip.y).toBeCloseTo(victim.y, 5);
        if ('avatar' in shot) {
          const x = shot.w * 33 / 192, y = shot.w * 24 / 192;
          const rx = -54 * shot.w / 192, ry = 32 * shot.w / 192;
          expect(shot.ring.x).toBeCloseTo(shot.avatar.x + rx * Math.cos(shot.roll) - ry * Math.sin(shot.roll), 5);
          expect(shot.ring.y).toBeCloseTo(shot.avatar.y + rx * Math.sin(shot.roll) + ry * Math.cos(shot.roll), 5);
          expect(shot.pivot.x).toBeCloseTo(shot.avatar.x + x * Math.cos(shot.roll) - y * Math.sin(shot.roll), 5);
          expect(shot.pivot.y).toBeCloseTo(shot.avatar.y + x * Math.sin(shot.roll) + y * Math.cos(shot.roll), 5);
        }
        index++;
      }
      expect(cues).toEqual(kind==='ultimate'?['swing:0:true','impact:0:true']:
        targets.flatMap((_, i) => ['swing', 'impact'].map(c => [c, i, i === targets.length - 1].join(':'))));
      expect(s.dispatched).toEqual(ev);
    }
  });

  it('lights the actual spear point on contact only and merges consecutive critical blessings without dropping events', () => {
    const events: BattleEvent[] = [cast('nezha', 'exclusive')];
    for (let i = 0; i < 6; i++) {
      events.push({ ...hit(), crit: true });
      events.push({ type: 'status', targetUid: 'actor', kind: 'atk_up', applied: true, label: '攻+' });
      events.push({ type: 'status', targetUid: 'actor', kind: 'spd_up', applied: true, label: '速+' });
    }
    const s = timeline(events);
    s.director.arena = battleLayout(1280, 720, false);
    const gl = { pushFxQuad(x: number, y: number, _w: number, _h: number, _color: number[], _roll: number, mode: number) {
      if (mode === 20) {
        const f = s.FX.actionFrame!;
        expect(f.action.phase).not.toBe('approach');
        expect(s.dispatched.filter(e => e.type === 'damage')).toHaveLength(f.action.index + 1);
        expect(x).toBeCloseTo(f.target.x, 5);
        expect(y).toBeCloseTo(f.target.y, 5);
        strokes.add(f.action.index);
      }
    } } as unknown as GlEngine;
    const strokes = new Set<number>();
    let maxDim = 0;
    while (s.director.isBusy() && s.time() < 8) {
      s.step();
      const dim = s.director.dimFor('bystander');
      expect(dim).toBeGreaterThanOrEqual(0);
      expect(dim).toBeLessThanOrEqual(1);
      maxDim = Math.max(maxDim, dim);
      const f = s.FX.actionFrame;
      if (f) drawChargedEdge(gl, f);
    }
    expect(maxDim).toBeGreaterThan(.35);
    expect(maxDim).toBeLessThanOrEqual(.5);
    expect([...strokes]).toEqual([0, 1, 2, 3, 4, 5]);
    expect(s.dispatched).toEqual(events);
    expect(s.callouts.filter(n => n.targetUid === 'actor').map(n => n.text)).toEqual(['攻击↑ · 速度↑']);
  });

  it('draws one string for a three-arrow volley and carries it down a column even if either victim dies early', () => {
    for (const [w, h] of [[1280, 720], [320, 568], [568, 320]]) {
      const board = battleLayout(w, h, false);
      const home = board.coordinates('player', 1);
      const front = board.coordinates('enemy', 4);
      const rear = board.coordinates('enemy', 1);
      for (const pattern of ['AAA', 'AAABBB', 'ABBB', 'AAB']) {
        const victims = [...pattern].map(c => c === 'A' ? 'target' : 'rear');
        const t = new SkillTrack(cast('hou_yi'), victims.map(hit), false);
        t.time = t.launchAt;
        const nock = sunBowPose(t.sample(home, front, w, h, false, board));
        expect(nock.shafts).toHaveLength(3);
        for (const shaft of nock.shafts) {
          const tail = -shaft.w * 40 / 96;
          expect(shaft.center.x + tail * Math.cos(shaft.angle)).toBeCloseTo(nock.string.x, 5);
          expect(shaft.center.y + tail * Math.sin(shaft.angle)).toBeCloseTo(nock.string.y, 5);
        }
        t.advance(.061);
        const released = sunBowPose(t.sample(home, front, w, h, false, board));
        const arrow = released.shafts[0];
        const loose = (arrow.center.x - released.limb.x) * Math.cos(arrow.angle) +
          (arrow.center.y - released.limb.y) * Math.sin(arrow.angle) - arrow.w * 40 / 96;
        if (loose < 0) {
          expect(arrow.center.x - arrow.w * 40 / 96 * Math.cos(arrow.angle)).toBeCloseTo(released.string.x, 5);
          expect(arrow.center.y - arrow.w * 40 / 96 * Math.sin(arrow.angle)).toBeCloseTo(released.string.y, 5);
        }
        let previous = nock;
        for (const [i, v] of victims.entries()) {
          const target = v === 'rear' ? rear : front;
          if (i) {
            t.nextStroke(target);
            const bow = sunBowPose(t.sample(home, target, w, h, false, board));
            if (v !== victims[i - 1]) {
              for (const shaft of bow.shafts) {
                const prev = previous.shafts[shaft.index];
                expect(shaft.tip).toEqual(prev.tip);
                expect(shaft.angle).toBeCloseTo(prev.angle, 6);
                expect(shaft.w).toBeCloseTo(prev.w, 6);
              }
            }
          }
          t.advance(.6);
          const f = t.sample(home, target, w, h, false, board);
          const bow = sunBowPose(f);
          previous = bow;
          const tip = bow.shafts[bow.step].tip;
          expect(tip.x).toBeCloseTo(target.x, 5);
          expect(tip.y).toBeCloseTo(target.y, 5);
          t.land(target, f.actor);
        }
        const s = timeline([cast('hou_yi'), ...victims.map(hit)]);
        s.visuals.set('rear', visual(rear.x, rear.y));
        const cues: string[] = [];
        s.callbacks.onAudioCue = (cue, vfx, _, i, last) => {
          expect(vfx).toBe('houyi_arrows');
          if (cue !== 'charge') cues.push([cue, i, last].join(':'));
        };
        while (s.director.isBusy() && s.time() < 6) s.step();
        expect(cues).toEqual(victims.flatMap((_, i) => ['swing', 'impact'].map(c => [c, i, i === victims.length - 1].join(':'))));
      }
    }
  });

  it('waters the fallen slot before the living group without counting it toward the later party buff', () => {
    const events: BattleEvent[] = [
      { ...cast('guanyin', 'exclusive'), targetUids: ['actor', 'friend'] },
      { type: 'status', targetUid: 'fallen', kind: 'regen', label: '归阵', applied: true },
      { type: 'heal', targetUid: 'fallen', sourceUid: 'actor', amount: 2906, revive: true },
    ];
    for (const id of ['actor', 'friend']) {
      events.push({ type: 'heal', targetUid: id, sourceUid: 'actor', amount: 961 });
      events.push({ type: 'status', targetUid: id, kind: 'def_up', label: '护体', applied: true });
    }
    const s = timeline(events);
    const field = s.director.arena = battleLayout(1280, 720, false);
    s.visuals.set('fallen', visual(190, 470));
    s.visuals.set('friend', visual(475, 480));
    const blooms: string[] = [];
    s.FX.impacts.bloom = (id, _p, _size, revival) => {
      const e = s.dispatched.at(-1)!;
      expect(e.type === 'heal' && e.targetUid).toBe(id);
      blooms.push(id + (revival ? '*' : ''));
    };
    let emitted = false;
    while (s.director.isBusy() && s.time() < 5) {
      s.step();
      const f = s.FX.actionFrame;
      if (emitted || !f || f.launch !== 1) continue;
      expect(f.action.targetUid).toBe('fallen');
      expect(f.action.recipientUids).toEqual(['fallen', 'actor', 'friend']);
      const { tip, side } = dewPose(f);
      for (const end of f.receivers) {
        expect(dewStream(tip, end, 0, field.unitH, side)).toEqual(tip);
        expect(dewStream(tip, end, 1, field.unitH, side)).toEqual({ x: end.x, y: end.y });
      }
      emitted = true;
    }
    expect(emitted).toBe(true);
    expect(blooms).toEqual(['fallen*', 'actor', 'friend']);
    expect(s.dispatched).toEqual(events);
    expect(s.callouts.filter(n => n.targetUid === 'fallen').map(n => n.text)).toEqual(['复活归阵 +2906']);
    expect(s.callouts.filter(n => n.captionTeam).map(n => n.text)).toEqual(['2 人 · 护体']);
  });

  it('signals each resurrection once and keeps its recipient active through the following heal', () => {
    const fallen = ['left','middle','right'];
    const recipients = [...fallen, 'actor', 'friend'];
    const events: BattleEvent[] = [{ ...cast('nuwa', 'exclusive'), targetUids: recipients }];
    for (const targetUid of fallen) {
      events.push({ type:'status', targetUid, kind:'regen', label:'归阵', applied:true });
      events.push({ type:'heal', targetUid, sourceUid:'actor', amount:900, revive:true });
    }
    for (const targetUid of recipients) events.push({ type:'heal', targetUid, sourceUid:'actor', amount:271 });
    const s = timeline(events);
    s.director.arena = battleLayout(1280, 720, false);
    recipients.forEach((uid,i) => s.visuals.set(uid, visual(70 + i * 73, i < 3 ? 470 : 292)));
    const blooms: string[] = [];
    s.FX.impacts.bloom = (id, _p, _size, revived) => { if (revived) blooms.push(id); };
    while (s.director.isBusy() && s.time() < 5) s.step();
    expect(s.dispatched).toEqual(events);
    expect(blooms).toEqual(fallen);
    expect(s.callouts.filter(n => n.revive).map(n => n.targetUid)).toEqual(fallen);
    expect(s.callouts.filter(n => n.value === '+271').map(n => n.targetUid)).toEqual(recipients);
  });

  it('uses the phase strip when a delayed wave crosses the boss threshold mid-combo',()=>{
    const targets=['left','right','target'];
    const phase:BattleEvent={type:'phase_transition',uid:'target',deityId:'boss_luohou',phase:2,label:'魔祖真身'};
    const events=[{...cast('pangu'),targetUids:targets},...targets.map(hit),phase];
    const s=timeline(events);
    const board=s.director.arena=battleLayout(320,568,true);
    targets.forEach((id,i)=>{
      const point=board.coordinates('enemy',i+3);
      s.visuals.set(id,visual(point.x,point.y));
    });
    let delayed=false,shown=false;
    while(s.director.isBusy() && s.time()<8) {
      s.step();
      if(s.FX.actionFrame?.action.pendingPlates.get('target')?.includes(phase)) delayed=true;
      if(s.director.activeBanner?.title===phase.label) {
        expect(s.director.activeBanner).toMatchObject({tag:'phase',deityId:'boss_luohou'});
        shown=true;
      }
    }
    expect(delayed && shown).toBe(true);
    expect(s.dispatched).toEqual(events);
    expect(s.log.filter(e=>e.name==='sfx:phase')).toHaveLength(1);
  });
  it('lands one axe at the centroid and applies every hit and its rider on that frame', () => {
    const targets = ['target','left','right'];
    const castEvent = {...cast('pangu'),targetUids:targets};
    const hits = targets.flatMap(id => [hit(id), {...hit(id), isReaction:true, bonusLabel:'斧罡'}]);
    const events = [castEvent,...hits];
    for(const [w,h] of [[1280,720],[390,844]]){
      const s=timeline(events);
      const board=s.director.arena=battleLayout(w,h,false);
      const points=targets.map((id,i)=>{
        const p=board.coordinates('enemy',i+3);
        s.visuals.set(id,visual(p.x,p.y));
        return p;
      });
      const mid=(k:'x'|'y')=>points.reduce((n,p)=>n+p[k],0)/points.length;
      let at=0;
      while(s.director.isBusy() && s.time()<8){
        s.step();
        const frame=s.FX.actionFrame;
        if(!frame || frame.action.phase!=='recovery' || at)continue;
        at=s.time();
        const axe=genesisPose({...frame,width:w,height:h});
        expect(axe.edge.x).toBeCloseTo(mid('x'),4);
        expect(axe.edge.y).toBeCloseTo(mid('y'),4);
        expect(frame.receivers).toHaveLength(3);
        expect(s.director.brief!.delivered).toEqual(hits);
      }
      expect(at).toBeGreaterThan(0);
      expect(s.log.filter(l=>l.name==='damage').map(l=>l.time)).toEqual(hits.map(()=>at));
      expect(s.log.filter(l=>l.name==='impact')).toHaveLength(1);
      expect(s.dispatched).toEqual(events);
      expect(s.director.isBusy()).toBe(false);
    }
  });

  it.each([1,2] as const)('opens both direct hits at the actual HP change, never on dispatch at %i×',speed=>{
    const ids=['target','left','right'];
    const hits=ids.flatMap(uid=>[{...hit(uid),crit:true,amount:1281},hit(uid)]);
    const s=timeline([{...cast('leizhenzi'),targetUids:ids},...hits]);
    ids.forEach((id,i)=>s.visuals.set(id,visual(470+i*173,215)));
    const shown=new Map<string,number>();
    s.callbacks.onEventPresented=event=>{
      if(event.type==='damage')shown.set(event.targetUid,s.time());
    };
    const stamps=new Map<string,number>();
    s.callbacks.onFloatingText=c=>{
      if(!c.stroke)return;
      expect(c.strikes).toEqual([{amount:1281,crit:true},{amount:703,crit:false}]);
      expect(c.value).toBe('-1984');
      stamps.set(c.targetUid!,s.time());
    };
    while(s.director.isBusy() && s.time()<12)s.step(speed);
    expect(stamps.size).toBe(3);
    expect(stamps).toEqual(shown);
    expect(new Set(stamps.values()).size).toBeGreaterThan(1);
    expect(s.dispatched.filter(e=>e.type==='damage')).toEqual(hits);
  });

  it.each([1,2] as const)('reveals each victim and then the tally on the same clock at %i×',speed=>{
    const ids=['target','ll','cr','rr','lr','rl'];
    const events=[{...cast('pangu'),targetUids:ids},...ids.map(hit)];
    const s=timeline(events);
    ids.forEach((uid,i)=>s.visuals.set(uid,visual(700+(i%3)*148,175+Math.floor(i/3)*174)));
    const notes:number[]=[];
    s.callbacks.onReadout=rank=>notes.push(rank);
    const shown=new Set<number>();
    while(s.director.isBusy() && s.time()<11) {
      s.step(speed);
      const read=s.director.brief?.revealed;
      expect(s.director.hitstopTimer).toBeLessThan(.04);
      if(read)shown.add(read.length);
      if (read?.length===1) {
        expect(s.director.stageFocus).toBeGreaterThan(.85);
        expect(s.director.dimFor(read[0])).toBeLessThan(s.director.dimFor('rl'));
      }
    }
    const amounts=s.callouts.filter(c=>c.stroke==='ultimate');
    const arrivals=amounts.map(c=>c.waveAt!+c.revealAfter!);
    expect(arrivals[0]).toBeCloseTo(.054);
    for(let i=1;i<arrivals.length;i++)expect(arrivals[i]-arrivals[i-1]).toBeGreaterThan(.10);
    expect(Math.max(...amounts.map(c=>c.revealAfter!))).toBeLessThan(.3);
    const times=amounts.map(c=>c.waveAt!).sort((x,y)=>x-y);
    // Hit the central card, then the symmetric flanks, the opposite
    // centre, and both distant corners. No artificial turn per target.
    expect(times[0]).toBeCloseTo(.054);
    expect(times[1]).toBeCloseTo(times[2]);
    expect(times[4]).toBeCloseTo(times[5]);
    expect(times[1]).toBeGreaterThan(times[0]);
    expect(times[3]).toBeGreaterThan(times[2]);
    expect(times[4]).toBeGreaterThan(times[3]);
    expect(Math.min(...amounts.map(c=>c.waveAt!+c.readUntil!))).toBeGreaterThan(times[5]+2.7);
    expect([...shown]).toEqual([0,1,3,4,6]);
    expect(notes).toEqual([0,2,3,5,-1]);
    expect(s.dispatched).toEqual(events);
  });

  it('keeps unreached ailments out of the running totals even without a relay',()=>{
    const ids=['target','left','right'];
    const events:BattleEvent[]=[{...cast('pangu'),targetUids:ids}];
    for(const targetUid of ids) events.push(hit(targetUid),{type:'status',targetUid,kind:'spd_down',label:'缓速',applied:true});
    const s=timeline(events);
    ids.forEach((id,i)=>s.visuals.set(id,visual(420+220*i,220)));
    const statuses=new Set<number>();
    while(s.director.isBusy() && s.time()<10){
      s.step();
      const b=s.director.brief;
      if (!b?.revealed) continue;
      expect(s.director.brief?.landed).toBe(b.landed);
      for(const e of b.landed!) expect(b.revealed).toContain(e.targetUid);
      statuses.add(b.landed!.filter(e=>e.type==='status').length);
    }
    expect(statuses).toContain(1);
    expect(statuses).toContain(3);
    expect(s.dispatched).toEqual(events);
  });

  it('carries an explosion from the occupied boss slot at its visible radius',()=>{
    const points=[{id:'b',x:0,y:80},{id:'a',x:0,y:0},{id:'c',x:60,y:80}];
    const track=new SkillTrack({...cast('pangu'),targetUids:['b','a','c']},points.map(p=>hit(p.id)),true);
    track.planWave(points,'a');
    expect(track.waveOrder).toEqual(['a','b','c']);
    expect(track.waveRadius(track.waveAt(0))).toBe(0);
    expect(track.waveRadius(track.waveAt(1))).toBeCloseTo(.8);
    expect(track.waveRadius(track.waveAt(2))).toBeCloseTo(1);
    track.planWave(points,'c');
    expect(track.waveCenter).toBe('a');
  });

  it.each([1,2] as const)('drains a lethal wave by radius before fracture at %i×',speed=>{
    const ids=['target','b','c','d','e','f'];
    const state={units:['actor',...ids].map((uid,i)=>({uid,team:i?'enemy':'player'}))} as BattleState;
    const events:BattleEvent[]=[{...cast('pangu'),targetUids:ids},...ids.flatMap((targetUid):BattleEvent[]=>
      [hit(targetUid),{type:'death',targetUid,killerUid:'actor'}])];
    const s=timeline(events,state);
    ids.forEach((uid,i)=>s.visuals.set(uid,visual(1190-i*66,180)));
    s.visuals.set('actor',visual(300,200));
    const plate=s.callbacks.onEventPresented!;
    const drained=new Map<string,number>();
    s.callbacks.onEventPresented=ev=>{
      plate(ev);
      if(ev.type==='damage')drained.set(ev.targetUid,s.time());
    };
    while(s.director.isBusy() && s.time()<11){
      s.step(speed);
      for(const uid of ids) {
        const elapsed=(s.time()-(drained.get(uid)??Infinity))*speed;
        const card=s.visuals.get(uid)!;
        if (elapsed<0) expect(card.hitFlash).toBe(0);
        if (elapsed===0) expect(card.hitFlash).toBeGreaterThan(.2);
        if(elapsed<.53)expect(s.visuals.get(uid)!.dissolve).toBeLessThan(.01);
      }
    }
    expect([...drained.keys()]).toEqual(['c','b','d','target','e','f']);
    const times=[...drained.values()];
    expect(times[1]).toBe(times[2]);
    expect(times[3]).toBe(times[4]);
    expect((times.at(-1)!-times[0])*speed).toBeGreaterThan(1);
    expect((times.at(-1)!-times[0])*speed).toBeLessThan(1.16);
    const sounds=s.log.filter(e=>e.name==='sfx:death');
    expect(sounds).toHaveLength(6);
    sounds.forEach((sound,i)=>expect((sound.time-times[i])*speed).toBeGreaterThan(.53));
    expect(s.dispatched).toEqual(events);
  });

  it.each([1,2] as const)('keeps the last lethal trail after a rescue and a second hit in the same wave at %i×',speed=>{
    const ids=['boss','saved','rear','far'];
    const state={units:['actor',...ids].map(uid=>({uid,isBoss:uid==='boss',team:uid==='actor'?'player':'enemy'}))} as BattleState;
    const s=timeline([{...cast('pangu'),targetUids:ids},hit('boss'),hit('rear'),hit('far'),
      {...hit('saved'),hpAfter:0,effective:24},
      {type:'death_intercept',targetUid:'saved',label:'七十二变·毫毛替身',healAmount:380},
      {...hit('saved'),isReaction:true,hpAfter:0,effective:380},
      {type:'death',targetUid:'saved',killerUid:'actor'}],state);
    ids.forEach((id,i)=>s.visuals.set(id,visual(id==='saved'?1180:820+i*40,248)));
    let hp=24,landed=0,firstFade=0;
    const plate=s.callbacks.onEventPresented!;
    s.callbacks.lifeBefore=id=>id==='saved'?{hp,maxHp:1000}:undefined;
    s.callbacks.onEventPresented=ev=>{
      plate(ev);
      if(!('targetUid' in ev)||ev.targetUid!=='saved')return;
      if(ev.type==='death_intercept')hp=ev.healAmount;
      if(ev.type==='damage')hp=ev.hpAfter!;
      if(ev.type==='death')landed=s.time();
    };
    while(s.director.isBusy() && s.time()<12){
      s.step(speed);
      if(landed && s.visuals.get('saved')!.dissolve>.003 && !firstFade)firstFade=s.time();
    }
    expect(landed).toBeGreaterThan(0);
    expect((firstFade-landed)*speed).toBeGreaterThan(1.44);
    expect(s.log.filter(e=>e.name==='sfx:death')).toHaveLength(1);
  });

  it.each([1,2] as const)('opens exactly one ring per receiver with its plate, including reactions and saves at %i×', speed=>{
    const ids=['plain','boss','far','saved','right','back'];
    const events:BattleEvent[]=[{...cast('pangu'),targetUids:ids}];
    for (const targetUid of ids) {
      events.push(hit(targetUid));
      if (targetUid==='saved') events.push({type:'death_intercept',targetUid,label:'保命',healAmount:40});
      else if (targetUid!=='plain') events.push({type:'element_reaction',targetUid,sourceUid:'actor',
        kind:'earth_shatter',label:'震岳崩岩',bonusValue:52});
    }
    const state={units:['actor',...ids].map((uid,i)=>({uid,isBoss:uid==='boss',team:i?'enemy':'player'}))} as BattleState;
    const s=timeline(events,state);
    const rings:Array<[string,number]>=[], plates:Array<[string,number]>=[];
    ids.forEach((id,i)=>s.visuals.set(id,visual(784+i*68,248)));
    s.callbacks.onEventPresented=ev=>{
      if(ev.type==='damage')plates.push([ev.targetUid,s.time()]);
    };
    s.FX.spawnRing=(x,y)=>{
      if(y===248)rings.push([ids[(x-784)/68],s.time()]);
    };
    while(s.director.isBusy() && s.time()<12) s.step(speed);
    expect(plates).toHaveLength(6);
    expect(plates[0][0]).toBe('boss');
    expect(rings).toEqual(plates);
    expect(s.log.filter(e=>e.name==='sfx:heal').map(e=>e.time)).toEqual([plates.find(([uid])=>uid==='saved')![1]]);
    expect(s.log.filter(e=>e.name==='sfx:reaction').map(e=>e.time))
      .toEqual(plates.filter(([id])=>id!=='saved' && id!=='plain').map(([,time])=>time));
  });

  it('holds stronger blows longer without reading a future event',()=>{
    const a=new SkillTrack(cast('pangu'),[hit()],true);
    const b=new SkillTrack(cast('pangu'),[{...hit(),amount:100000}],true);
    expect(a.recovery).toBe(b.recovery);
    a.recordEffect(500);
    b.recordEffect(100000);
    expect(b.recovery-a.recovery).toBeGreaterThan(.6);
    expect(b.recovery).toBeLessThanOrEqual(3);
  });

  it.each([30,40,60,120])('waits for all six guard receipts before sealing the cast at %i Hz', hz => {
    const targets=['actor','b','c','d','e','f'];
    const events:BattleEvent[]=[{...cast('nuwa'),targetUids:targets}];
    for(const targetUid of targets) {
      events.push({type:'shield',sourceUid:'actor',targetUid,amount:8103});
      events.push({type:'status',targetUid,label:'免死',kind:'undying',applied:true});
    }
    const s=timeline(events);
    targets.forEach((id,i)=>s.visuals.set(id,visual(430+i%3*200,i<3?362:469)));
    let samples=0;
    while(s.director.isBusy() && s.time()<9) {
      s.step(1,false,false,1/hz);
      const b=s.director.brief;
      if(b?.finalProgress===undefined)continue;
      if(!samples)expect(b.finalProgress).toBe(0);
      samples++;
      expect(b.delivered).toHaveLength(12);
    }
    expect(samples).toBeGreaterThan(hz);
  });

  it('keeps every heal and shield snapshot while pairing the amounts and summarizing a shared buff once', () => {
    const targets = ['actor', 'b', 'c', 'd', 'e'];
    const ev: BattleEvent[] = [{ ...cast('nuwa'), targetUids: targets }];
    for (const targetUid of targets) {
      ev.push({ type: 'heal', sourceUid: 'actor', targetUid, amount: 375 });
      ev.push({ type: 'shield', sourceUid: 'actor', targetUid, amount: 228 });
      ev.push({ type: 'status', targetUid, label: '免死', kind: 'undying', applied: true });
    }
    const s = timeline(ev);
    targets.forEach((id, i) => s.visuals.set(id, visual(430 + i % 3 * 200, i < 3 ? 362 : 469)));
    while (s.director.isBusy() && s.time() < 5) s.step();
    expect(s.dispatched).toEqual(ev);
    expect(s.callouts.filter(c => c.pairedWithHeal).map(c => c.targetUid)).toEqual(targets);
    expect(s.callouts.filter(c => c.text.includes('免死')).map(c => c.text)).toEqual(['5 人 · 免死']);
    expect(s.log.filter(c => c.name === 'sfx:heal' || c.name === 'sfx:shield')).toHaveLength(2);
    expect(s.log.filter(c => c.name === 'heal').map(c => c.time)).toEqual(s.log.filter(c => c.name === 'shield').map(c => c.time));
  });

  it('retains the five-person summary through cleanse delays and slow frames without consuming the next cast', () => {
    const targets = ['actor', 'b', 'c', 'd', 'e'];
    const ev: BattleEvent[] = [{ ...cast('guanyin', 'exclusive'), targetUids: targets }];
    for (const targetUid of targets) {
      ev.push({ type: 'heal', sourceUid: 'actor', targetUid, amount: 132 });
      ev.push({ type: 'shield', sourceUid: 'actor', targetUid, amount: 85 });
      ev.push({ type: 'status', targetUid, label: '净化', kind: 'burn', applied: false });
      ev.push({ type: 'status', targetUid, label: '再生', kind: 'regen', applied: true });
    }
    ev.push({ type: 'rage', targetUid: 'actor', delta: -100, value: 0 }, cast('sun_wukong'), hit());
    for (const speed of [1, 2, 3] as const) {
      const s = timeline(ev);
      targets.forEach((id, i) => s.visuals.set(id, visual(430 + i % 3 * 200, i < 3 ? 362 : 469)));
      while (s.director.isBusy() && s.time() < 9) s.step(speed, false, false, 0.061);
      expect(s.dispatched).toEqual(ev);
      expect(s.callouts.filter(c => c.text.includes('再生')).map(c => c.text)).toEqual(['5 人 · 再生']);
      expect(s.callouts.filter(c => c.text.includes('净化')).map(c => c.text)).toEqual(['5 人 · 净化']);
      expect(s.log.filter(c => c.name === 'sfx:heal' || c.name === 'sfx:shield')).toHaveLength(2);
    }
  });

  it('separates enemy debuffs from the party ward and summary after a damaging attack', () => {
    const st = { units: [
      { uid: 'actor', team: 'player', slot: 0 }, { uid: 'ally', team: 'player', slot: 1 },
      { uid: 'target', team: 'enemy', slot: 4 },
    ] } as BattleState;
    const ev: BattleEvent[] = [
      cast('zhao_gongming', 'exclusive'), hit(),
      { type: 'status', targetUid: 'target', kind: 'stun', label: '眩晕', applied: true },
    ];
    for (const targetUid of ['actor', 'ally']) {
      ev.push({ type: 'shield', targetUid, sourceUid: 'actor', amount: 612 });
      ev.push({ type: 'status', targetUid, kind: 'atk_up', label: '攻+', applied: true });
    }
    const s = timeline(ev, st);
    while (s.director.isBusy() && s.time() < 5) s.step();
    expect(s.dispatched).toEqual(ev);
    expect(s.callouts.find(c => c.text === '眩晕')?.targetUid).toBe('target');
    expect(s.callouts.filter(c => c.text === '2 人 · 攻击提升')).toHaveLength(1);
    expect(s.callouts.filter(c => c.value === '+612').map(c => c.targetUid)).toEqual(['actor', 'ally']);
    expect(s.log.filter(c => c.name === 'sfx:shield')).toHaveLength(1);
  });

  it('maps batched crit, slow and attack-down status abbreviations to readable Chinese labels', () => {
    const foes = ['e1', 'e2', 'e3'];
    const st = { units: [
      { uid: 'actor', team: 'player', slot: 0 }, { uid: 'ally', team: 'player', slot: 1 },
      { uid: 'e1', team: 'enemy', slot: 3 }, { uid: 'e2', team: 'enemy', slot: 4 }, { uid: 'e3', team: 'enemy', slot: 5 },
    ] } as BattleState;
    const ev: BattleEvent[] = [{ ...cast('hong_haier'), targetUids: foes }];
    for (const targetUid of foes) {
      ev.push(hit(targetUid));
      ev.push({ type: 'status', targetUid, kind: 'spd_down', label: '缓速', applied: true });
      ev.push({ type: 'status', targetUid, kind: 'atk_down', label: '攻-', applied: true });
    }
    for (const targetUid of ['actor', 'ally']) {
      ev.push({ type: 'status', targetUid, kind: 'crit_up', label: '暴+', applied: true });
    }
    const s = timeline(ev, st);
    foes.forEach((id, i) => s.visuals.set(id, visual(420 + 220 * i, 220)));
    while (s.director.isBusy() && s.time() < 7) s.step();
    const captions = s.callouts.filter(c => c.captionTeam).map(c => c.text);
    expect(captions).toContain('2 人 · 暴击提升');
    expect(captions).toContain('3 人 · 减速');
    expect(captions).toContain('3 人 · 攻击降低');
    expect(captions.some(t => t.includes('暴+') || t.includes('攻-') || t.includes('缓速'))).toBe(false);
  });

  it('presents the child’s bonus fire after the last impact but before the cast closes',()=>{
    const targets=['left','target','right'];
    const extra={...hit('left'),isDot:true,bonusLabel:'余焰'};
    const natural={...hit('left'),isDot:true};
    const events=[{...cast('hong_haier'),targetUids:targets},...targets.map(hit),extra,natural];
    const s=timeline(events);
    targets.forEach((id,i)=>s.visuals.set(id,visual(420+220*i,220)));
    while(!s.dispatched.includes(extra)&&s.time()<8)s.step();
    expect(s.director.brief?.revealed).toHaveLength(3);
    expect(s.director.brief?.delivered).toContain(extra);
    while(s.director.isBusy()&&s.time()<10)s.step();
    expect(s.dispatched).toEqual(events);
  });

  it('summarizes a row-wide burn, but keeps individual stuns and partial debuffs over each recipient', () => {
    const targets = ['left', 'target', 'right'];
    const ev: BattleEvent[] = [{ ...cast('hong_haier'), targetUids: targets }];
    for (const targetUid of targets) {
      ev.push(hit(targetUid));
      ev.push({ type: 'status', targetUid, kind: 'burn', label: '灼烧', applied: true });
      ev.push({ type: 'status', targetUid, kind: 'stun', label: '眩晕', applied: true });
      if (targetUid !== 'target') ev.push({ type: 'status', targetUid, kind: 'def_down', label: '破甲', applied: true });
    }
    const s = timeline(ev);
    targets.forEach((id, i) => s.visuals.set(id, visual(420 + 220 * i, 220)));
    while (s.director.isBusy() && s.time() < 7) s.step();
    expect(s.dispatched).toEqual(ev);
    expect(s.callouts.filter(c => c.text.includes('灼烧')).map(c => c.text)).toEqual(['3 人 · 灼烧']);
    expect(s.callouts.filter(c => c.text === '眩晕').map(c => c.targetUid)).toEqual(targets);
    expect(s.callouts.filter(c => c.text === '破甲').map(c => c.targetUid)).toEqual(['left', 'right']);
  });

  it('anchors a detonated sword mark and its bonus on the same card without adding a weapon swing', () => {
    const targets = ['left', 'target', 'right'];
    const ev: BattleEvent[] = [{ ...cast('tongtian'), targetUids: targets }];
    for (const targetUid of targets) {
      ev.push(hit(targetUid), hit(targetUid));
      ev.push({ type: 'status', targetUid, kind: 'sword_mark', label: '剑印', applied: true });
      ev.push({ type: 'status', targetUid, kind: 'sword_mark', label: '', applied: false });
      ev.push({ ...hit(targetUid), amount: 317, isReaction: true, bonusLabel: targetUid === 'left' ? '余剑' : undefined });
    }
    const s = timeline(ev);
    targets.forEach((id, i) => s.visuals.set(id, visual(420 + 220 * i, 220)));
    s.step();
    expect(s.FX.actionFrame?.action.hits).toHaveLength(6);
    while (s.director.isBusy() && s.time() < 7) s.step();
    expect(s.dispatched).toEqual(ev);
    for (const id of targets) {
      const notes = s.callouts.filter(c => c.targetUid === id);
      expect(notes.map(n => n.value)).toEqual(['-703', '-703', '', '-317']);
      expect(notes.slice(2).map(n => n.cls)).toEqual(['ft-chain', 'ft-chain']);
      expect(notes.at(-1)?.label).toBe(id === 'left' ? '余剑' : '连携');
      expect(notes[0].anchor).toBeDefined();
      for (const n of notes) expect(n.anchor).toEqual(notes[0].anchor);
    }
  });

  it('preserves the returning pearl when a volley passes to the next projectile', () => {
    const t = new SkillTrack(cast('zhao_gongming'), [hit(), hit(), hit()], false);
    const points: PropDrawItem[] = [];
    const renderer = {
      propFrames: atlas.frames, beginFxBatch() {}, flushFxBatch() {}, pushFxQuad() {},
      drawProps(items: PropDrawItem[]) { points.push(...items); },
    } as unknown as GlEngine;
    const home = { x: 640, y: 383 }, target = { x: 876, y: 137 };
    const landed = () => points.find(p => p.propId === 'prop_sea_pearl_orb'
      && Math.hypot(p.x - target.x, p.y - target.y) < .01)!;
    for (let index = 0; index < 2; index++) {
      t.time = t.contactAt;
      const f = t.sample(home, target, 1280, 720, false);
      t.land(target, f.actor);
      drawAction(renderer, t.time, f);
      const pearl = landed();
      expect(pearl.x).toBeCloseTo(target.x);
      expect(pearl.y).toBeCloseTo(target.y);
      points.length = 0;
      t.nextStroke(target, f.actor);
      drawAction(renderer, t.time, t.sample(home, target, 1280, 720, false));
      const bridged = landed();
      expect(bridged.x).toBeCloseTo(pearl.x);
      expect(bridged.y).toBeCloseTo(pearl.y);
      expect(bridged.w).toBeCloseTo(pearl.w);
      points.length = 0;
    }
  });

  it('shows rank-specific rings on strong casts and relics only when allowed, without changing contact time', () => {
    const lit: boolean[] = [];
    const props = new Set<string>();
    const gl = {
      width:1280, height:720, propFrames:atlas.frames, beginFxBatch() {}, flushFxBatch() {}, pushFxQuad() {},
      drawProps(items:PropDrawItem[]) { items.forEach(p => props.add(p.propId)); },
      drawTreasureManifest() {}, drawPlate() {},
      drawAureole(...args:Parameters<GlEngine['drawAureole']>) {
        expect(args[7]).toBe(true);
        lit.push(!!args[6]);
      },
    } as unknown as GlEngine;
    const base = new SkillTrack(cast('sun_wukong'), [hit()], true);
    for (const stars of [1,2,3,4,5]) for (const quiet of [false,true]) {
      const a = new SkillTrack(base.cast, [hit()], true, [], stars-1, stars, stars === 5);
      expect(a.contactAt).toBe(base.contactAt);
      a.time = a.launchAt;
      props.clear();
      drawAction(gl, a.time, a.sample({x:185,y:421}, {x:942,y:363}, 1280, 720, false), quiet);
      expect(lit.splice(0)).toEqual(quiet || stars < 3 ? [] : stars === 5 ? [false,true] : [false]);
      expect(props.has('prop_wukong_avatar_awakened')).toBe(stars === 5);
      const relic = new RelicCast({ type:'treasure_cast', treasureId:'dinghai_pearls', treasureName:'定海神珠',
        tier:'innate', path:'mystic', targetUids:['target'], vfx:base.cast.vfx, summary:'' }, [],
        new Map(), 1280, 720, stars, false);
      relic.t = relic.contact * .4;
      relic.body(gl, quiet);
      expect(lit.splice(0)).toEqual(quiet || stars < 4 ? [] : stars === 5 ? [false,true] : [false]);
    }
  });

  it('plays all current deity, boss and enemy deliveries with atlas-backed props, finite geometry and visible impact', () => {
    const used = new Set<string>();
    let invalid = false;
    const fx = new FxSystem();
    const spawn = fx.spawnClip.bind(fx);
    fx.spawnClip = (id, ...args) => {
      expect(id in fxAtlas.clips, id).toBe(true);
      spawn(id, ...args);
    };
    const renderer = {
      width: 1280, height: 720, propFrames: atlas.frames, fxClips: fxAtlas.clips,
      drawPlate(...args:unknown[]){ if(args.flat().some(v=>typeof v==='number'&&!Number.isFinite(v))) invalid=true; },
      drawStroke(...args:unknown[]){ if(args.flat().some(v=>typeof v==='number'&&!Number.isFinite(v))) invalid=true; },
      beginFxBatch() {}, flushFxBatch() {}, drawFxClips() {}, drawAureole() {},
      pushFxQuad(...args: unknown[]) { if (args.flat().some(v => typeof v === 'number' && !Number.isFinite(v))) invalid = true; },
      drawProps(items: PropDrawItem[]) {
        for (const p of items) {
          used.add(p.propId);
          if (![p.x, p.y, p.w, p.h, p.rot, ...p.tint].every(Number.isFinite)) invalid = true;
        }
      },
    } as unknown as GlEngine;
    const variants = new Set<string>();
    for (const id of Object.keys(DEITIES)) for (const grown of [false, true]) {
      for (const kind of ['basic', 'ultimate', 'exclusive'] as const) {
        const ev = cast(id, kind);
        const t = new SkillTrack(ev, [hit()], true, [], grown ? 4 : 0, grown ? 5 : 1, grown);
        if (kind === 'ultimate') variants.add(t.technique.motif);
        expect(t.technique.prop in atlas.frames, id + ' ' + kind).toBe(true);
        for (const k of [0.2, 0.72, 1]) {
          t.time = t.launchAt + k * (t.contactAt - t.launchAt);
          const f = t.sample({ x: 612, y: 451 }, { x: 693, y: 214 }, 1280, 720, false);
          f.receivers.push(f.target);
          drawAction(renderer, t.time, f);
          if (k === 1) playImpact(fx, f);
        }
        fx.clear();
      }
    }
    for (const scroll of Object.values(SECRET_SCROLLS)) {
      if (!scroll.guardianSpec) continue;
      const face = 'prop_scroll_' + scroll.id;
      fx.playGuardianFlip(312, 414, { trigger: scroll.guardianSpec.trigger, scrollId: scroll.id }, [{ x: 634, y: 213 }]);
      fx.update(0.12);
      fx.submitOverlayFx(renderer, 0.12);
      expect(used.has(face)).toBe(false);
      expect(used.has('prop_guardian_seal')).toBe(true);
      fx.update(0.24);
      fx.submitOverlayFx(renderer, 0.36);
      expect(used.has(face)).toBe(true);
      fx.clear();
    }
    for (const scroll of Object.values(SECRET_SCROLLS)) {
      if (!scroll.arraySpec) continue;
      fx.submitGroundLayer(renderer, 1.2, [{
        cx: 640, cy: 446, anchorX: 400, anchorY: 368, scrollId: scroll.id,
        propId: scroll.arraySpec.propId, color: [1, 0.8, 0.4], isEnemy: false,
      }]);
    }
    expect(invalid).toBe(false);
    expect(variants.size).toBe(Object.keys(DEITIES).length);
    const props = Object.keys(atlas.frames);
    expect([...used].sort()).toEqual(props.filter(id => !/^prop_scroll_(art|array)_/.test(id)).sort());
    expect(props.filter(id => id.startsWith('prop_scroll_')).sort()).toEqual(
      Object.keys(SECRET_SCROLLS).map(id => 'prop_scroll_' + id).sort());
  });

  it('keeps formation seals on the floor in portrait, landscape and desktop views, with distinct deployment and break art', () => {
    for (const [width, height] of [[320, 568], [844, 390], [1280, 720]]) {
      const items: PropDrawItem[] = [];
      const tablets=new Set<number>();
      const renderer = {
        width, height, propFrames: atlas.frames, beginFxBatch() {}, flushFxBatch() {}, drawFxClips() {},
        drawPlate(key:string,index:number,...args:unknown[]) {
          if (args.flat().some(n => typeof n === 'number' && !Number.isFinite(n))) throw Error('Invalid tablet geometry');
          if (key==='tablets' && index>=16 && index<21) tablets.add(index);
        },
        pushFxQuad(...args: unknown[]) {
          if (args.flat().some(n => typeof n === 'number' && !Number.isFinite(n))) throw Error('Invalid formation geometry');
        },
        drawProps(props: PropDrawItem[]) { items.push(...props); },
      } as unknown as GlEngine;
      const crests = new Set<string>();
      for (const scroll of Object.values(SECRET_SCROLLS)) {
        if (!scroll.arraySpec) continue;
        for (const isEnemy of [false, true]) {
          const field = {
            cx: width * 0.5, cy: height * (isEnemy ? 0.29 : 0.62), anchorX: width * 0.29, anchorY: height * (isEnemy ? 0.35 : 0.57),
            scrollId: scroll.id, propId: scroll.arraySpec.propId, color: [1, 0.8, 0.4] as [number, number, number], isEnemy,
          };
          const fx = new FxSystem();
          fx.playArray(field, width, height, false);
          fx.update(0.22);
          items.length = 0;
          fx.submitOverlayFx(renderer, 0.22);
          expect(tablets.size).toBeGreaterThan(0);
          expect(items.length).toBeGreaterThan(0);
          crests.add(items[0].propId);
          items.length = 0;
          fx.submitGroundLayer(renderer, 0.22, [field]);
          const start = items[0].w;
          fx.update(0.75);
          items.length = 0;
          fx.submitGroundLayer(renderer, 0.97, [field]);
          expect(items[0].w).toBeGreaterThan(start);
          for (const p of items) {
            expect(p.propId in atlas.frames).toBe(true);
            expect(p.x - p.w / 2).toBeGreaterThan(0);
            expect(p.x + p.w / 2).toBeLessThan(width);
            expect(p.y - p.h / 2).toBeGreaterThan(0);
            expect(p.y + p.h / 2).toBeLessThan(height);
          }
          fx.reducedMotion = true;
          fx.playArray(field, width, height, true);
          fx.update(0.2);
          items.length = 0;
          fx.submitOverlayFx(renderer, 1.17);
          expect(items[0].flash).toBe(0);
          expect(fx.shakeAmp).toBe(0);
          expect(fx.screenFlash).toBe(0);
        }
      }
      expect(crests.size).toBe(5);
      expect(tablets.size).toBe(5);
    }
  });

  it('shows a complete final impact before the result at all speeds, with identical unmutated engine events', () => {
    const save = createFreshSave(0);
    save.formation = ['sun_wukong', null, null, null, null, null];
    save.roster.sun_wukong = { id: 'sun_wukong', level: 44, realm: 3, stars: 4, shards: 0, xp: 0, skillLv: 4 };
    const stage = { ...CAMPAIGN_STAGES[0], enemies: CAMPAIGN_STAGES[0].enemies.slice(0, 1) };
    const { state } = createBattleState(stage, save, 2719);
    state.units[0].rage = 100;
    const ev = executeArenaRound(state);
    expect(ev.at(-1)?.type).toBe('battle_end');
    const original = JSON.stringify([state, ev]);
    for (const speed of [1, 2, 3] as const) {
      const s = timeline(ev, state);
      let dissolved = 0;
      let release = 0;
      let faded = 0;
      let carry = false;
      while (s.director.isBusy() && s.time() < 9) {
        s.step(speed);
        const sky = s.FX.sky(1, 0, 0);
        if (sky?.finish) {
          release ||= s.time();
          faded = s.time();
          carry ||= !s.FX.actionFrame;
        }
        if (!dissolved && [...s.visuals.values()].some(v => v.dissolve >= 0.95)) dissolved = s.time();
      }
      expect(s.director.isBusy()).toBe(false);
      expect(s.dispatched).toEqual(ev);
      expect(s.log.filter(x => x.name === 'result')).toHaveLength(1);
      const hit = s.log.find(x => x.name === 'damage')!.time;
      const result = s.log.find(x => x.name === 'result')!.time;
      const death = s.log.find(x => x.name === 'death')!.time;
      if (speed !== 3) {
        expect(release).toBeGreaterThan(death);
        expect(release).toBeLessThan(dissolved);
        expect(carry).toBe(true);
        expect(result - faded).toBeLessThanOrEqual(.118);
      } else expect(release).toBe(0);
      expect(s.FX.sky(1, 0, 0)).toBeUndefined();
      expect(dissolved - death).toBeGreaterThan(0.52 / calloutSpeed(speed));
      expect(dissolved).toBeLessThan(result);
      const expected = calloutLifetime(true, false) * 0.9 / calloutSpeed(speed);
      expect(result - hit).toBeGreaterThanOrEqual(expected - 1e-6);
      // A regular-speed finisher carries the total through the last
      // recovery. The app bypasses this clock entirely at maximum speed.
      expect(result - hit).toBeLessThan(3.45 / (speed===3 ? calloutSpeed(speed) : speed));
      expect(JSON.stringify([state, ev])).toBe(original);
    }
  });

  it('never signals a finish for an ordinary kill, rescue or reduced motion', () => {
    const death: BattleEvent = { type: 'death', targetUid: 'target', killerUid: 'actor' };
    const rescue: BattleEvent = { type: 'death_intercept', targetUid: 'target', label: '金蝉脱壳', healAmount: 71 };
    for (const last of [death, rescue]) {
      const s = timeline([cast('sun_wukong'), hit(), last]);
      while (s.director.isBusy() && s.time() < 6) {
        s.step();
        expect(s.FX.sky(1, 0, 0)?.finish ?? 0).toBe(0);
      }
      expect(s.dispatched.at(-1)).toBe(last);
    }
    const s = timeline([cast('sun_wukong'), hit(), death]);
    while (s.director.isBusy() && s.time() < 6) {
      s.step(1, false, true);
      expect(s.FX.sky(1, 0, 0)).toBeUndefined();
    }
  });

  it('lands each relic ray on its ordered recipient without delaying a full-health ally or mutating card results', () => {
    for (const id of ALL_TREASURE_IDS) {
      const save = createFreshSave(0);
      save.equippedTreasures = [id, null, null];
      save.treasures[id] = { id, level: 20, refine: 5, shards: 0 };
      const enemies = Array.from({ length: 6 }, (_, slot) =>
        ({ deityId: 'enemy_yaksha', slot, level: 15, hpMult: 8, atkMult: .7 }));
      const { state } = createBattleState({ ...CAMPAIGN_STAGES[0], enemies }, save, 2719);
      for (const u of state.units) if (u.team === 'player' && u.slot > 0) u.hp = Math.ceil(u.maxHp * .54);
      const cards = [...state.drawPile, ...state.hand];
      const relic = cards.find(c => c.sourceId === id)!;
      state.hand = [relic];
      state.drawPile = cards.filter(c => c !== relic);
      state.spirit = 6;
      const { events, ok } = playCard(state, relic.uid);
      expect(ok, id).toBe(true);
      const original = JSON.stringify([state, events]);
      for (const speed of [1, 2, 3] as const) {
        const s = timeline(events, state);
        let castAt = 0;
        const firstHits: number[] = [];
        const seen = new Set<string>();
        while (s.director.isBusy() && s.time() < 6) {
          const before = s.dispatched.length;
          s.step(speed);
          for (const e of s.dispatched.slice(before)) {
            if (e.type === 'treasure_cast') castAt = s.time();
            if (!castAt || !('targetUid' in e) || !e.targetUid || seen.has(e.targetUid)) continue;
            if (e.type === 'damage' || e.type === 'shield' || e.type === 'heal') {
              firstHits.push(s.time());
              seen.add(e.targetUid);
            }
          }
        }
        expect(s.director.isBusy(), id).toBe(false);
        expect(s.dispatched, id).toEqual(events);
        expect(castAt).toBeGreaterThan(0);
        if (speed !== 3 && firstHits.length) expect(firstHits[0] - castAt).toBeGreaterThanOrEqual(.769 / speed);
        if (id === 'dinghai_pearls' && speed !== 3) {
          expect(firstHits).toHaveLength(6);
          for (let i = 1; i < firstHits.length; i++) expect(firstHits[i] - firstHits[i - 1]).toBeGreaterThan(.095 / speed);
        }
        expect(JSON.stringify([state, events])).toBe(original);
        s.FX.update(1);
        let lateRelic = false;
        s.FX.submitOverlayFx({
          fxClips: {}, propFrames: {}, drawFxClips() {}, drawProps() {}, drawTreasureManifest() { lateRelic = true; },
          drawPlate(key: string) { if (key === 'sacraments') lateRelic = true; },
          beginFxBatch() {}, pushFxQuad() {}, flushFxBatch() {},
        } as unknown as GlEngine, s.time());
        expect(lateRelic, id).toBe(false);
      }
    }
  });

  it('handles cut-in cancellation, reduced motion, turbo and a mid-swing flush without stale steps', () => {
    const ev = [cast('sun_wukong', 'exclusive'), hit(), hit()];
    const s = timeline(ev);
    s.step();
    expect(s.director.activeBanner?.tag).toBe('exclusive');
    s.step(1, true, true);
    expect(s.director.activeBanner).toBeNull();
    while (s.director.isBusy() && s.time() < 5) {
      s.step(s.time() > 0.91 ? 3 : 1, true, true);
      expect(s.FX.shakeAmp).toBe(0);
      expect(s.FX.screenFlash).toBe(0);
      expect(s.director.hitstopTimer).toBe(0);
      expect(s.director.camZoom).toBe(1);
    }
    expect(s.dispatched).toEqual(ev);
    expect(s.time()).toBeLessThan(1.47);
    const manual = timeline(ev);
    // Abort after the swing has begun and before the first impact, even
    // when the exclusive cut changes duration or the skill name expands.
    while ((manual.FX.actionFrame?.launch ?? 0) < .43 && manual.time() < 4) manual.step();
    expect(manual.log.some(x => x.name === 'swing')).toBe(true);
    expect(manual.FX.actionFrame!.launch).toBeLessThan(1);
    manual.director.flushRemaining(manual.visuals, manual.state, manual.callbacks);
    manual.step();
    expect(manual.dispatched).toEqual(ev);
    expect(manual.director.isBusy()).toBe(false);
    expect(manual.FX.actionFrame).toBeNull();
    expect(manual.log.some(x => x.name === 'impact')).toBe(false);
  });
});

describe('V5 celestial stage',()=>{
  const castIds=[...PLAYABLE_DEITY_IDS,...Object.keys(DEITIES).filter(id=>id.startsWith('boss_'))];
  it('assigns one distinct landscape per hero and boss',()=>{
    expect(castIds).toHaveLength(37);
    expect(Object.keys(landscapes).sort()).toEqual([...castIds].sort());
    expect(new Set(Object.values(landscapes).map(x=>x.join(':'))).size).toBe(castIds.length);
  });
  it('keeps the ground pass finite, bounded and quiet when motion is reduced',()=>{
    for(const id of castIds)for(const tier of ['basic','exclusive','ultimate'] as const){
      const a=new SkillTrack(cast(id,tier),[hit()],false,[],4,5,!id.startsWith('boss_'));
      a.time=a.launchAt+.7*(a.contactAt-a.launchAt);
      const quads:number[][]=[];
      const gl={pushFxQuad:(...args:number[])=>quads.push(args)} as unknown as GlEngine;
      const sample=(reduced:boolean)=>a.sample({x:206,y:576},{x:206,y:197},412,892,reduced);
      paintOmen(gl,sample(true));
      expect(quads).toHaveLength(0);
      paintOmen(gl,sample(false));
      expect(quads.flat(2).every(x=>typeof x==='boolean'||Number.isFinite(x))).toBe(true);
      expect(quads.length).toBeLessThan(32);
      expect(quads.length).toBeGreaterThan(tier==='basic'?0:1);
    }
  });
});
