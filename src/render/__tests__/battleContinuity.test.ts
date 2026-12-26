import { describe, expect, it } from 'vitest';
import { DEITIES } from '../../data/deities';
import { battleLayout } from '../../ui/battleLayout';
import { SkillTrack, type Damage } from '../battleMotion';
import { drawMartial, martialPose } from '../battleMartial';
import { drawGrace } from '../battleGrace';
import { drawMystery, executionerBlade } from '../battleMysteries';
import { drawWave } from '../battleHeavenfall';
import { drawStrikeArt } from '../battleStrikeArt';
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
  const gl={
    propFrames:Object.fromEntries(['jingu_bang','jingu_bang_awakened','wind_thunder_wing','thunder_whip','talisman_seal',
      'sea_pearl_orb','jade_ruyi','pangu_banner']
      .map(name=>['prop_'+name,{w:96,h:64}])),
    beginFxBatch(){},flushFxBatch(){},pushFxQuad(){},
    drawProps(list:PropDrawItem[]){props.push(...list);},
    drawPlate(...args:Parameters<GlEngine['drawPlate']>){
      if(args[7]>.004){plates.push(args[1]);layers.push(args);}
    },
    drawStroke(...args:Parameters<GlEngine['drawStroke']>){ends.push(args[5].x);},
  } as unknown as GlEngine;
  return {gl,props,plates,ends,layers};
}

describe.each([[390,844],[1280,720]])('strong attack continuity at %ix%i',(width,height)=>{
  const arena=battleLayout(width,height,false);
  const home=arena.coordinates('player',3),target=arena.coordinates('enemy',4);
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
        const {gl,props,ends}=observer();
        drawMystery(gl,f);
        const wing=props.find(p=>p.propId==='prop_wind_thunder_wing')!;
        const xs=[...ends,wing.x-wing.w/2,wing.x+wing.w/2];
        expect(Math.min(...xs)).toBeGreaterThan(width*.04);
        expect(Math.max(...xs)).toBeLessThan(width*.96);
        if(k>.51)expect(ends).toHaveLength(4);
        if(k>.73){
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
