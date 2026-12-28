import { describe, expect, it } from 'vitest';
import { DEITIES } from '../../data/deities';
import { battleLayout } from '../../ui/battleLayout';
import { SkillTrack, type Damage } from '../battleMotion';
import { drawMartial, martialPose } from '../battleMartial';
import { drawGrace } from '../battleGrace';
import { drawCardSkill } from '../battleCards';
import { dewPose } from '../battleDew';
import { drawMystery, executionerBlade } from '../battleMysteries';
import { drawWave } from '../battleHeavenfall';
import { branchFlight, Brush } from '../battleBrush';
import { drawDischarge } from '../battleThunder';
import { drawStrikeArt } from '../battleStrikeArt';
import { drawChargedEdge, meleePose, playImpact } from '../battleActionFx';
import { FxSystem } from '../fxSystem';
import '../battleFxRuntime';
import { apparitionPose, lightMaps } from '../battleVision';
import type { GlEngine, PropDrawItem } from '../glEngine';

function sequence(id:string, targets:string[], awakened:boolean) {
  const skill=DEITIES[id].ultimate;
  const hits=targets.map((targetUid):Damage=>({type:'damage',sourceUid:'a',targetUid,amount:800,
    crit:false,shieldAbsorbed:0,elementMod:'neutral'}));
  return new SkillTrack({type:'cast',deityId:id,skillKind:'ultimate',casterUid:'a',targetUids:targets,
    skillName:skill.name,vfx:skill.vfx},hits,false,[],0,1,awakened);
}

function observer() {
  const props:PropDrawItem[]=[], plates:number[]=[], ends:number[]=[];
  const layers:Parameters<GlEngine['drawPlate']>[]=[];
  const quads:Parameters<GlEngine['pushFxQuad']>[]=[];
  const strokes:Parameters<GlEngine['drawStroke']>[]=[];
  const gl={
    propFrames:Object.fromEntries(['jingu_bang','jingu_bang_awakened','wind_thunder_wing','thunder_whip','talisman_seal',
      'sea_pearl_orb','jade_ruyi','pangu_banner']
      .map(name=>['prop_'+name,{w:96,h:64}])),
    beginFxBatch(){},flushFxBatch(){},pushFxQuad(...args:Parameters<GlEngine['pushFxQuad']>){quads.push(args);},
    drawProps(list:PropDrawItem[]){props.push(...list);},
    drawPlate(...args:Parameters<GlEngine['drawPlate']>){
      if(args[7]>.004){plates.push(args[1]);layers.push(args);}
    },
    drawStroke(...args:Parameters<GlEngine['drawStroke']>){ends.push(args[5].x);strokes.push(args);},
  } as unknown as GlEngine;
  return {gl,props,plates,ends,layers,quads,strokes};
}

it.each([[320,568],[375,667],[390,844],[430,932]])('separates outer gifts and carries the rear pair through the gutters at %ix%i',(width,height)=>{
  const arena=battleLayout(width,height,false);
  const center=arena.coordinates('player',1);
  const ids=['a','b','c','d','e','f'];
  for(const id of ['nuwa','sha_wujing','jiang_ziya','guanyin','laojun','ao_bing']){
    const action=new SkillTrack({...sequence(id,ids,true).cast,skillKind:'exclusive'},[],false);
    action.time=action.launchAt+.78*(action.contactAt-action.launchAt);
    const f=action.sample(center,center,width,height,false,arena);
    f.receivers=ids.map((_,i)=>arena.coordinates('player',i));
    const {gl,strokes}=observer();
    drawCardSkill(gl,f);
    expect(strokes,id).toHaveLength(6);
    for(const slot of [0,2,3,5]){
      const tip=strokes[slot][5],card=f.receivers[slot];
      const direction=Math.sign(card.x-center.x);
      const clearance=direction*(tip.x-card.x)/arena.unitH;
      if(slot<3)expect(clearance,id).toBeGreaterThan(.16);
      else expect(clearance,id).toBeLessThan(-.16);
      expect(Math.min(tip.x,width-tip.x),id).toBeGreaterThan(arena.unitW*.29);
    }
  }
});

it('stages the compact lance and club clear of the wielder, without moving contact',()=>{
  for(const [width,height] of [[480,390],[768,640]]) for(const id of ['ao_bing','niu_mowang']){
    const arena=battleLayout(width,height,false),h=arena.unitH;
    const from=arena.coordinates('player',1),target=arena.coordinates('enemy',id==='ao_bing'?4:3);
    const a=sequence(id,['b'],true);
    for(let i=0;i<=24;i++){
      a.time=a.launchAt+i/24*(a.contactAt-a.launchAt);
      const f=a.sample(from,target,width,height,false,arena);
      const {pivot,tip}=martialPose(f).rod;
      const dx=tip.x-pivot.x,dy=tip.y-pivot.y;
      const x=f.actor.x+.09*h-pivot.x,y=f.actor.y-.19*h-pivot.y;
      const u=Math.max(-.1,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy)));
      expect(Math.hypot(x-u*dx,y-u*dy)/h,id+' '+i+' '+width).toBeGreaterThan(.12);
      if(i===24){
        expect(tip.x).toBeCloseTo(target.x,5);
        expect(tip.y).toBeCloseTo(target.y,5);
      }
    }
  }
});

describe.each([[390,844],[1280,720]])('strong attack continuity at %ix%i',(width,height)=>{
  const arena=battleLayout(width,height,false);
  const home=arena.coordinates('player',3),target=arena.coordinates('enemy',4);
  it('keeps body flashes and craters off dodged and fully intercepted strokes, even on resample',()=>{
    const track=sequence('sun_wukong',['b','b','b'],true);
    Object.assign(track.hits[0],{amount:0,dodged:true});
    Object.assign(track.hits[1],{amount:0,shieldAbsorbed:800,shieldAfter:50});
    Object.assign(track.hits[2],{amount:750,shieldAbsorbed:50,shieldAfter:0});
    const basic={...track.cast,skillKind:'basic' as const};
    for (const [i,hit] of track.hits.entries()) {
      const a=new SkillTrack(basic,[hit],false);
      for (const action of [a,track]) {
        action.advance(4);
        const f=action.sample(home,target,width,height,false,arena),fx=new FxSystem();
        if(action===a) {
          const {tip}=meleePose(f,1);
          const distance=Math.hypot(tip.x-target.x,(tip.y-target.y)/1.09);
          expect(distance/arena.unitH).toBeCloseTo(i===1?.523:0,4);
          expect(f.target).toEqual(target);
        }
        playImpact(fx,f);
        action.land(target,f.actor);
        const {gl,quads,plates}=observer();
        for (let j=0;j<2;j++) {
          const frame=action.sample(home,target,width,height,false,arena);
          drawStrikeArt(gl,frame,1);
          drawChargedEdge(gl,frame);
          fx.impacts.overlay(gl);
        }
        expect(plates.includes(lightMaps.splinters)).toBe(i===2);
        expect(quads.some(q=>q[6]===11||q[6]===33||q[6]===47)).toBe(i===2);
        if(action===track&&!action.last)action.nextStroke(target);
      }
    }
  });
  it('keeps the isolated signature preview visible without inventing a damage event',()=>{
    const fx=new FxSystem();
    const {gl,quads}=observer();
    fx.playSignatureVfx(DEITIES.sun_wukong.basic.vfx,home,[target],'basic');
    fx.impacts.overlay(gl);
    expect(quads.some(([x,y])=>x===target.x&&y===target.y)).toBe(true);
  });
  it('opens the struck side of a broken shell, leaving blocks intact on either side of the angle seam',()=>{
    for (const incoming of [-Math.PI,-Math.PI*.5,0,Math.PI*.5,Math.PI]) {
      const fx=new FxSystem();
      for (const broken of [false,true]) {
        fx.impacts.intercept('b',target,arena.unitH,broken,incoming);
        fx.impacts.update(.063);
        const {gl,quads}=observer();
        fx.impacts.overlay(gl);
        const rim=quads.filter(q=>q[6]===62);
        expect(rim).toHaveLength(1);
        const cut=rim[0][8];
        expect(cut>.5).toBe(broken);
        expect(cut).toBeCloseTo(broken?4+incoming:0);
        const flash=quads.find(q=>q[6]===70)!;
        expect((flash[0]-target.x)/arena.unitH).toBeCloseTo(-.533*Math.cos(incoming));
        expect((flash[1]-target.y)/arena.unitH).toBeCloseTo(-.577*Math.sin(incoming));
      }
    }
  });
  it('turns the staff without parking the tip, and hits the actual card after a transfer',()=>{
    for(const form of [false,true]) {
      const action=sequence('sun_wukong',['b','b','c'],form);
      let last=target;
      for(const next of [target,arena.coordinates('enemy',0)]) {
        action.advance(4);
        action.land(last,action.sample(home,last,width,height,false,arena).actor);
        action.nextStroke(next);
        const sample=(k:number)=>{
          action.time=action.launchAt+k*(action.contactAt-action.launchAt);
          return martialPose(action.sample(home,next,width,height,false,arena));
        };
        const start=sample(0).rod.tip;
        expect(start.x).toBeCloseTo(last.x,4);
        expect(start.y).toBeCloseTo(last.y,4);
        expect(sample(.55).drive).toBeGreaterThan(.11);
        expect(sample(.8).drive).toBeGreaterThan(.5);
        expect(sample(.95).drive).toBeLessThan(.95);
        const end=sample(1).rod.tip;
        expect(end.x).toBeCloseTo(next.x,4);
        expect(end.y).toBeCloseTo(next.y,4);
        last=next;
      }
    }
  });
  it('withdraws the spear after the near card before reaching the far card',()=>{
    for(const id of ['ao_bing','nezha'])for(const team of ['player','enemy'] as const){
      const source=arena.coordinates(team==='player'?'enemy':'player',3);
      for(let slot=0;slot<3;slot++){
        const action=sequence(id,['b','c'],true);
        const cards=[slot,slot+3].map((n,i)=>({...arena.coordinates(team,n),id:i?'b':'c'}));
        action.planWave(cards,'b',source);
        const ordered=action.waveOrder.map(key=>cards.find(p=>p.id===key)!);
        const distance=(p:typeof source)=>Math.hypot(p.x-source.x,p.y-source.y);
        expect(distance(ordered[0])).toBeLessThan(distance(ordered[1]));
        const sample=(k:number)=>{
          action.time=action.contactAt+action.waveAt(0)+k*(action.waveAt(1)-action.waveAt(0));
          const f=action.sample(source,ordered[0],width,height,false,arena);
          f.receivers=ordered;
          return martialPose(f).rod.tip;
        };
        action.time=action.contactAt;
        action.land(ordered[0],action.sample(source,ordered[0],width,height,false,arena).actor);
        expect(distance(sample(.25))).toBeLessThan(distance(sample(0)));
        for(const i of [0,1]){
          expect(sample(i).x).toBeCloseTo(ordered[i].x,6);
          expect(sample(i).y).toBeCloseTo(ordered[i].y,6);
        }
      }
    }
  });
  it('leaves room under the court for a front caster without displacing the aim or neighbour',()=>{
    const a=sequence('luohou',['b'],true);
    const center=arena.coordinates('player',1),outer=arena.coordinates('player',0);
    const sample=(p:typeof center,reduced=false)=>a.sample(p,target,width,height,reduced,arena);
    a.time=a.launchAt;
    const frame=sample(center);
    expect(frame.home).toEqual(center);
    expect(frame.target).toEqual(target);
    expect(frame.actor.y>center.y).toBe(!arena.split);
    expect(frame.chargeY>center.y).toBe(!arena.split);
    expect(sample(center,true).chargeY).toBe(center.y);
    expect(sample(outer).chargeY).toBe(outer.y);
    expect(sample(outer).actor.y).toBeLessThan(outer.y);
    expect(sample(center,true).actor.y).toBeLessThanOrEqual(center.y);
    a.advance(2);
    a.land(target,sample(center).actor);
    a.advance(a.recovery);
    expect(sample(center).actor).toMatchObject(center);
  });
  it('keeps an attacking shaft rigid and its first contact exact in the centre column',()=>{
    for(const id of ['ao_bing','nezha','xingtian','niu_mowang']){
      const a=sequence(id,['b'],true);
      const from=arena.coordinates('player',1);
      a.time=a.launchAt;
      let length=0;
      for(const step of [0,.21,.5,.74,.9,1]){
        a.time=a.launchAt+step*(a.contactAt-a.launchAt);
        const f=a.sample(from,target,width,height,false,arena);
        const {tip,pivot}=martialPose(f).rod;
        const reach=Math.hypot(tip.x-pivot.x,tip.y-pivot.y);
        if(!step)length=reach;
        expect(reach,id).toBeCloseTo(length,5);
        if(step===1){
          expect(tip.x,id).toBeCloseTo(target.x,5);
          expect(tip.y,id).toBeCloseTo(target.y,5);
        }
      }
    }
  });
  it('clears the altar on the wind-up and meets each ward below the recipient’s face',()=>{
    for(const id of ['ao_bing','guanyin','laojun']){
      const cast={...sequence(id,['a','b','c'],true).cast,skillKind:'exclusive' as const};
      const a=new SkillTrack(cast,[],false);
      const center=arena.coordinates('player',1);
      a.time=a.launchAt;
      const ready=a.sample(center,center,width,height,false,arena);
      expect(ready.actor.y>center.y,id).toBe(!arena.split);
      a.advance(1);
      const hit=a.sample(center,center,width,height,false,arena);
      expect(hit.actor.y,id).toBeLessThan(center.y);
      hit.receivers=[hit.actor,arena.coordinates('player',0),arena.coordinates('player',4)];
      const {gl,strokes}=observer();
      drawCardSkill(gl,hit);
      expect(strokes).toHaveLength(hit.receivers.length);
      strokes.forEach((stroke,i)=>{
        expect(stroke[5].x).toBeCloseTo(hit.receivers[i].x,5);
        expect(stroke[5].y).toBeGreaterThan(hit.receivers[i].y);
      });
      if (!arena.split) {
        // Centre-column strands pass the card on opposite sides.
        const bend=([,,start,p,q,end]:typeof strokes[number])=>
          (start.x+3*p.x+3*q.x+end.x)/8-(start.x+end.x)*.5;
        expect(bend(strokes[0])).toBeLessThan(-arena.unitH*.4);
        expect(bend(strokes[2])).toBeGreaterThan(arena.unitH*.4);
      }
    }
  });
  it('keeps the small willow bottle by the shoulder in both outer columns',()=>{
    const a=new SkillTrack({...sequence('guanyin',['b'],true).cast,skillKind:'basic'},[],false);
    a.advance(1);
    for(const slot of [0,1,2]){
      const f=a.sample(arena.coordinates('player',slot),target,width,height,false,arena);
      const {center,w}=dewPose(f);
      expect(Math.abs(center.x-f.actor.x)).toBeGreaterThan(w*.89);
      expect(center.x-w*.5).toBeGreaterThan(0);
      expect(center.x+w*.5).toBeLessThan(width);
    }
  });
  it('loads the heavy axe beside the painted head and lands its edge exactly',()=>{
    const {cast,hits}=sequence('pangu',['b'],true);
    const a=new SkillTrack({...cast,skillKind:'basic'},hits,false);
    const from=arena.coordinates('player',1);
    a.time=a.launchAt+.8*(a.contactAt-a.launchAt);
    const lifted=a.sample(from,target,width,height,false,arena);
    if(!arena.split){
      const {pivot,tip}=meleePose(lifted,lifted.launch);
      expect(pivot.x).toBeLessThan(lifted.actor.x);
      expect(tip.x).toBeLessThan(lifted.actor.x);
    }
    a.advance(1);
    const {tip}=meleePose(a.sample(from,target,width,height,false,arena),1);
    expect(tip.x).toBeCloseTo(target.x,5);
    expect(tip.y).toBeCloseTo(target.y,5);
  });
  it('sends one chord or dew drop per card and keeps lotus blossoms below faces',()=>{
    for(const id of ['fuxi','guanyin']){
      const heal=id==='guanyin';
      const action=sequence(id,['b','c','d','e','f'],true);
      action.time=action.contactAt;
      const f=action.sample(home,target,width,height,false,arena);
      f.receivers=[0,2,3,4,5].map(i=>arena.coordinates(heal?'player':'enemy',i));
      const {gl,layers}=observer();
      if(heal)drawGrace(gl,f);else drawMystery(gl,f);
      const selected=(sheet:string,index:number)=>layers.filter(([key,i])=>key===sheet&&index===i);
      const head=heal?selected('companions',9):selected('brushfire',lightMaps.rainbow);
      expect(head).toHaveLength(f.receivers.length);
      head.forEach(([,,x,y],i)=>{
        expect(x).toBeCloseTo(f.receivers[i].x,6);
        expect(y).toBeCloseTo(f.receivers[i].y,6);
      });
      expect(heal?selected('offerings',5):selected('instruments',0)).toHaveLength(1);
      if(heal){
        const lotus=selected('companions',11);
        expect(lotus).toHaveLength(f.receivers.length);
        lotus.forEach(([,,,y,,h],i)=>expect(y-h*.5).toBeGreaterThan(f.receivers[i].y));
      }
    }
  });
  it('lands lightning once per card, only as the wave reaches that card',()=>{
    for(const id of ['leizhenzi','wen_zhong','yuanshi']){
      const cards=[0,1,2,3,4,5].map(i=>({...arena.coordinates('enemy',i),id:String(i)}));
      const action=sequence(id,cards.map(c=>c.id),true);
      action.planWave(cards,'1');
      const points=action.waveOrder.map(key=>cards[Number(key)]);
      const texture=id==='yuanshi'?lightMaps.heaven:lightMaps.bolt;
      for(const time of [0,...points.map((_,i)=>action.waveAt(i)),action.sweepTime]){
        action.time=action.contactAt+time;
        const f=action.sample(home,points[0],width,height,false,arena);
        f.receivers=points;
        const {gl,layers}=observer();
        drawMystery(gl,f);
        drawWave(gl,f);
        const bolts=layers.filter(([key,i])=>key==='brushfire'&&i===texture);
        points.forEach((point,i)=>{
          const landed=bolts.filter(([,,x,y,,h,turn])=>
            Math.hypot(x-h*.46*Math.sin(turn)-point.x,y+h*.46*Math.cos(turn)-point.y)<1e-5);
          const delta=time-action.waveAt(i);
          if(delta<0||delta>.29)expect(landed,id).toHaveLength(0);
          if(delta===0)expect(landed,id).toHaveLength(1);
          if(landed.length){
            const [,,x,y,,h,turn]=landed[0];
            const start={x:x+h*.46*Math.sin(turn),y:y-h*.46*Math.cos(turn)};
            for(const other of points)if(other!==point)
              expect(Math.hypot(start.x-other.x,start.y-other.y),id).toBeGreaterThan(arena.unitH*.51);
          }
        });
      }
    }
  });
  it('keeps an advancing leader above its card and split discharge off fully protected recipients',()=>{
    const cards=[0,1,2,3,4,5].map(i=>({...arena.coordinates('enemy',i),id:String(i)}));
    const action=sequence('leizhenzi',cards.map(p=>p.id),true);
    action.planWave(cards,'1');
    const i=2, point=cards[Number(action.waveOrder[i])];
    const f=action.sample(home,point,width,height,false,arena);
    f.receivers=action.waveOrder.map(key=>cards[Number(key)]);
    const paint=(age:number,low=false)=>{
      const trace=observer();
      if (low) Object.assign(trace.gl,{qualityTier:'low'});
      drawDischarge(new Brush(trace.gl,f),point,arena.unitH,i,age);
      return trace;
    };
    const first=paint(-.26);
    expect(first.quads.length).toBeGreaterThan(1);
    expect(first.quads.every(([,y])=>y<point.y-arena.unitH*.35)).toBe(true);
    expect(first.quads).toEqual(paint(-.26).quads);
    expect(first.layers).toHaveLength(0);
    expect(paint(-.26,true).quads).toHaveLength(0);
    expect(paint(.19).quads.filter(q=>q[6]===43)).toHaveLength(2);
    expect(paint(.32).quads).toHaveLength(0);
    const hit=action.hits.find(h=>h.targetUid===point.id)!;
    Object.assign(hit,{amount:0,shieldAbsorbed:800,shieldAfter:200});
    expect(paint(.09).quads).toHaveLength(0);
    expect(paint(.09).layers).toHaveLength(0);
  });
  it('supplies live shader phases to fire, tidal crests and seal impacts',()=>{
    const cards=[0,1,2,3,4,5].map(i=>({...arena.coordinates('enemy',i),id:String(i)}));
    for(const [id,mode,age] of [['hong_haier',68,-.05],['zhu_bajie',66,.237],['baize',70,.108]] as const) {
      const action=sequence(id,cards.map(p=>p.id),true);
      action.planWave(cards,'1');
      const points=action.waveOrder.map(key=>cards[Number(key)]);
      const phases=(time:number)=>{
        action.time=action.contactAt+time;
        const f=action.sample(home,points[0],width,height,false,arena);
        f.receivers=points;
        const {gl,quads}=observer();
        drawWave(gl,f);
        return quads.filter(q=>q[6]===mode).map(q=>q[7]);
      };
      const active=phases(age);
      expect(active.length,id).toBeGreaterThan(0);
      expect(active.every(t=>t>0&&t<1),id).toBe(true);
      expect(phases(age),id).toEqual(active);
      expect(phases(age+.02)[0],id).not.toBe(active[0]);
    }
  });
  it('lets the last embers, spray and foot strikes decay before the wave closes',()=>{
    const cards=[0,1,2,3,4,5].map(i=>({...arena.coordinates('enemy',i),id:String(i)}));
    for(const [id,mode] of [['hong_haier',68],['pangu',69],['zhu_bajie',69],['baize',64]] as const){
      const a=sequence(id,cards.map(c=>c.id),true);
      a.planWave(cards,'1');
      const points=a.waveOrder.map(uid=>cards[Number(uid)]);
      const paint=(age:number)=>{
        a.time=a.contactAt+age;
        const f=a.sample(home,points[0],width,height,false,arena);
        f.receivers=points;
        const {gl,quads}=observer();
        drawWave(gl,f);
        return quads;
      };
      expect(paint(a.sweepTime-.11).some(q=>q[6]===mode && q[4][3]>.35),id).toBe(true);
      expect(paint(a.sweepTime-.012).every(q=>q[4][3]<.05),id).toBe(true);
      expect(paint(a.sweepTime),id).toHaveLength(0);
      if(mode===69){
        // The first column can finish its own spray while the front is
        // still moving. Isolate it with fully shielded outer recipients.
        for(const hit of a.hits)if(hit.targetUid!==points[0].id)Object.assign(hit,{amount:0,shieldAbsorbed:800});
        const early=paint(a.waveAt(0)+.39),late=paint(a.waveAt(0)+.518);
        expect(early.some(q=>q[6]===64 && q[4][3]>.4)).toBe(true);
        expect(late.every(q=>q[6]!==64 || q[4][3]<.05)).toBe(true);
      }
    }
  });
  it('lets the last coal leave a lit muzzle and opens its wake through a single ink pass',()=>{
    const cards=[0,1,2,3,4,5].map(i=>({...arena.coordinates('enemy',i),id:String(i)}));
    const a=sequence('hong_haier',cards.map(p=>p.id),true);
    a.planWave(cards);
    const receivers=a.waveOrder.map(key=>cards[Number(key)]);
    a.time=a.contactAt+a.waveAt(5)-.384;
    const f=a.sample(home,receivers[0],width,height,false,arena);
    f.receivers=receivers;
    const cast=observer();
    drawMystery(cast.gl,f);
    expect(cast.strokes.some(stroke=>stroke[7]>.05)).toBe(true);
    const wave=observer();
    drawWave(wave.gl,f);
    expect(wave.quads.some(q=>q[6]===68&&q[7]<.83)).toBe(true);
    expect(wave.quads.some(q=>q[6]===63)).toBe(true);
    expect(wave.quads.every(q=>q[6]>61.5&&q[9]===false)).toBe(true);
    if (!arena.split) {
      a.time=a.contactAt+a.waveAt(0)-branchFlight(0)*.58;
      const crossing=a.sample(home,receivers[0],width,height,false,arena);
      crossing.receivers=receivers;
      const view=observer();
      drawWave(view.gl,crossing);
      const leading=view.quads.find(q=>q[6]===68)!;
      for (const card of cards) expect(Math.abs(card.x-leading[0])).toBeGreaterThan(arena.unitW*.54);
    }
  });
  it('promotes a pending heal to one resurrection and keeps petals clear of the number',()=>{
    const fx=new FxSystem();
    const paint=()=>{
      const {gl,quads}=observer();
      fx.impacts.overlay(gl);
      return quads;
    };
    fx.impacts.bloom('fallen',home,arena.unitH,false);
    fx.impacts.update(.19);
    expect(paint().filter(q=>q[6]===25&&q[8]===0)).toHaveLength(1);
    fx.impacts.bloom('fallen',target,arena.unitH,true);
    fx.impacts.update(.31);
    fx.impacts.bloom('fallen',home,arena.unitH,false);
    fx.impacts.bloom('fallen',home,arena.unitH,true);
    const q=paint(), flowers=q.filter(q=>q[6]===25);
    expect(flowers).toHaveLength(1);
    expect(flowers[0][0]).toBe(target.x);
    expect(flowers[0][7]).toBeGreaterThan(.25);
    expect(flowers[0][8]).toBe(1);
    const petals=q.filter(q=>q[6]===28);
    expect(petals.length).toBeGreaterThanOrEqual(4);
    expect(petals.every(q=>q[8]<0&&Math.abs(q[0]-target.x)>arena.unitH*.245)).toBe(true);
    expect(paint()).toEqual(q);
    fx.impacts.update(.725);
    expect(paint()).toHaveLength(0);
  });
  it('holds the restored face above the first ripple',()=>{
    const fx=new FxSystem();
    const clips:Parameters<FxSystem['spawnClip']>[]=[];
    fx.spawnClip=(...args)=>{clips.push(args);};
    const a=new SkillTrack(sequence('guanyin',['fallen'],true).cast,[
      { type:'heal',targetUid:'fallen',sourceUid:'a',amount:1234,revive:true }
    ],false,['fallen']);
    a.time=a.contactAt;
    playImpact(fx,a.sample(home,target,width,height,false,arena));
    const [,,y,w,h]=clips.find(clip=>clip[0]==='cleanse_wave')!;
    expect(y-h*.5).toBeGreaterThanOrEqual(target.y);
    expect(w).toBeLessThan(arena.unitH*1.33);
  });
  it('keeps one staff through a boss reaction, then clears the weapon and ring on recovery',()=>{
    const action=sequence('sun_wukong',['a1','a1','a1'],true);
    const sample=()=>action.sample(home,target,width,height,false,arena);
    const paint=()=>{
      const {gl,props,plates}=observer(),f=sample();
      drawStrikeArt(gl,f,1);
      drawMartial(gl,f,f.fade);
      return {props,plates};
    };
    for(let i=0;i<2;i++){
      action.advance(4);
      action.land(target,sample().actor);
      if(i===0)action.nextStroke(target);
    }
    action.yieldToReaction();
    action.advance(.53);
    expect(sample().fade).toBe(0);
    const held=paint();
    expect(held.plates).toContain(lightMaps.shock);
    expect(held.plates).not.toContain(lightMaps.splinters);
    expect(held.props).toHaveLength(1);
    expect(held.props[0].propId).toBe('prop_jingu_bang_awakened');
    action.nextStroke(target);
    expect(paint().props).toEqual(held.props);
    action.advance(1);
    action.land(target,sample().actor);
    action.advance(.83);
    expect(action.index).toBe(2);
    expect(paint()).toEqual({props:[],plates:[]});
  });

  it('keeps the wings inside both margins and gathers both trails over the first target',()=>{
    for(const team of ['enemy','player'] as const)for(const awakened of [false,true]){
      const action=sequence('leizhenzi',['u','v','w','x','y','z'],awakened);
      const cards=Array.from({length:6},(_,i)=>arena.coordinates(team,i));
      const source=arena.coordinates(team==='enemy'?'player':'enemy',4);
      for(const aim of cards)for(const k of [0,.37,.66,.78]){
        action.time=action.launchAt+k*(action.contactAt-action.launchAt);
        const f=action.sample(source,aim,width,height,false,arena);
        f.receivers=cards;
        const {gl,props,ends,strokes}=observer();
        drawMystery(gl,f);
        const wing=props.find(p=>p.propId==='prop_wind_thunder_wing')!;
        const xs=[...ends,wing.x-wing.w/2,wing.x+wing.w/2];
        expect(Math.min(...xs)).toBeGreaterThan(width*.04);
        expect(Math.max(...xs)).toBeLessThan(width*.96);
        if(k>.51)expect(ends).toHaveLength(4);
        if(k>.73){
          expect(wing.tint[3]).toBeGreaterThan(.48);
          expect(strokes[0][5]).toEqual(strokes[2][2]);
          expect(strokes[1][5]).toEqual(strokes[3][2]);
          expect(ends[2]).toBeCloseTo(ends[3],5);
          expect(Math.abs(ends[2]-aim.x)).toBeLessThan(arena.unitW*.5);
        }
        expect(action.index).toBe(0);
      }
    }
  });
  it('calls the thunder decree with both whips for either form',()=>{
    for(const awakened of [false,true]){
      const action=sequence('wen_zhong',['b','c'],awakened);
      action.time=action.launchAt;
      const {gl,props}=observer();
      drawMystery(gl,action.sample(home,target,width,height,false,arena));
      expect(props.map(p=>p.propId)).toEqual(['prop_thunder_whip','prop_thunder_whip','prop_talisman_seal']);
    }
  });
  it('frames both editions of the scroll, cranes, dragon, banner and pearl orbit',()=>{
    for(const id of ['baize','hong_haier','yuanshi','zhao_gongming'])for(const awake of [false,true]){
      const action=sequence(id,['a','b','c'],awake);
      for(const k of [0,.45,1]){
        action.time=action.launchAt+k*(action.contactAt-action.launchAt);
        const {gl,props,layers}=observer();
        drawMystery(gl,action.sample(home,target,width,height,false,arena));
        const edges:number[]=[];
        for(const [key,,x,,w] of layers){
          if(key==='companions'||key==='sacraments')edges.push(x-w*.5,x+w*.5);
        }
        for(const p of props)edges.push(p.x-p.w*.5,p.x+p.w*.5);
        expect(edges.length,id).toBeGreaterThan(0);
        expect(Math.min(...edges),id).toBeGreaterThan(width*.04);
        expect(Math.max(...edges),id).toBeLessThan(width*.96);
      }
    }
  });
  it('shows all four hilts at rest and lands each moving tip on its exact victim',()=>{
    for(const team of ['player','enemy'] as const){
      const action=sequence('tongtian',['a','b','c','d'],true);
      const source=arena.coordinates(team,4);
      for(const slot of [0,2,3,5]){
        const aim=arena.coordinates(team==='player'?'enemy':'player',slot);
        if(action.phase==='between')action.nextStroke(aim);
        action.advance(action.launchAt-action.time);
        const f=action.sample(source,aim,width,height,false,arena);
        if(!action.index)for(let i=0;i<4;i++){
          const blade=executionerBlade(f,apparitionPose(f),i);
          const y=blade.center.y-blade.length*.5*Math.sin(blade.aim);
          expect(y).toBeGreaterThan(height*.09);
          expect(y).toBeLessThan(height*.79);
        }
        action.advance(2);
        const hit=action.sample(source,aim,width,height,false,arena);
        const {tip:p,center,length,aim:angle}=executionerBlade(hit,apparitionPose(hit),action.index);
        expect(p.x).toBeCloseTo(aim.x,6);
        expect(p.y).toBeCloseTo(aim.y,6);
        const hiltX=center.x-length*.46*Math.cos(angle);
        const hiltY=center.y-length*.46*Math.sin(angle);
        expect(hiltX).toBeGreaterThan(width*.04);
        expect(hiltX).toBeLessThan(width*.96);
        expect(hiltY).toBeGreaterThan(height*.08);
        expect(hiltY).toBeLessThan(height*.808);
        action.land(aim,hit.actor);
      }
    }
  });
});
