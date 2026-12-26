import { describe, expect, it } from 'vitest';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import { battleLayout } from '../../ui/battleLayout';
import { SkillTrack, type Cast, type Damage, type Point } from '../battleMotion';
import { incarnationOrder, apparitionPose, manifestation, hasVision } from '../battleVision';
import { relicPortraits } from '../battleRelic';
import { archerPose, martialActor, martialPose, volleyPose, eyePose, wheelPose } from '../battleMartial';
import { avatarJoint } from '../battleTitans';
import { huntPose } from '../cardHunt';
import { hasTechnique } from '../battleVision';

const actors=['sun_wukong','xingtian','nezha','zhu_bajie','niu_mowang','ao_bing','boss_niumowang',
  'enemy_yaksha','enemy_fire_demon','enemy_sky_guard'];
const sizes=[[320,568],[390,844],[568,320],[844,390],[1280,720],[1920,1080]];
function track(id:string,awakened:boolean,contacts=['b','b','c'],skillKind:'exclusive'|'ultimate'='ultimate'){
  const move=skillKind==='exclusive'?DEITIES[id].exclusive.skill:DEITIES[id].ultimate;
  const cast:Cast={type:'cast',casterUid:'a',deityId:id,skillKind,skillName:move.name,vfx:move.vfx,
    propId:move.propId,targetUids:['b','c']};
  const hit=(targetUid:string):Damage=>({type:'damage',sourceUid:'a',targetUid,amount:850,crit:false,
    shieldAbsorbed:0,elementMod:'neutral'});
  return new SkillTrack(cast,contacts.map(hit),true,[],4,5,awakened);
}
const error=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.y-q.y);
// Silhouette measured relative to the true grip and cutting edge in axes.png.
// A screen edge can catch either horn while the contact pixel is still safe.
function axeOutline(x:number,y:number,edgeX:number,edgeY:number,points:number[][]) {
  const u=edgeX-x,v=edgeY-y,mag=u*u+v*v;
  return points.map(([a,b])=>[((a-x)*u+(b-y)*v)/mag,((b-y)*u-(a-x)*v)/mag]);
}
const axeHead=axeOutline(1009,699,1768,284,[[1238,303],[1294,172],[1493,4],[1654,7],
  [1753,142],[1768,284],[1722,453],[1514,644],[1342,688],[1204,631]]);
describe('painted battle layers',()=>{
  it('pins every hunting companion to the card it strikes on either team',()=>{
    let worst=0;
    for(const [width,height] of sizes)for(const id of ['zhao_gongming','yang_jian','shen_gongbao','niu_mowang']){
      const arena=battleLayout(width,height,false);
      for(const team of ['player','enemy'] as const)for(let slot=0;slot<6;slot++){
        const t=track(id,slot%2===1);
        t.cast.skillKind='exclusive';
        const home=arena.coordinates(team,4);
        const target=arena.coordinates(team==='player'?'enemy':'player',slot);
        t.time=t.contactAt;
        const f=t.sample(home,target,width,height,false,arena,1);
        expect(hasTechnique(f)).toBe(true);
        worst=Math.max(worst,error(huntPose(f).tip,target));
      }
    }
    expect(worst).toBeLessThan(1e-5);
  });

  it('registers every playable form, boss and relic on a non-overlapping sheet address',()=>{
    const roster=[...PLAYABLE_DEITY_IDS,...Object.keys(DEITIES).filter(id=>id.startsWith('boss_'))];
    const addresses=roster.flatMap(id=>(id.startsWith('boss_')?[false]:[true,false]).map(aw=>{
      const {sheet,pose}=manifestation(id,aw);
      return sheet+'/'+pose;
    }));
    expect(new Set(addresses).size).toBe(69);
    expect(new Set(incarnationOrder).size).toBe(incarnationOrder.length);
    expect([...incarnationOrder].sort()).toEqual(roster.sort());
    expect(Object.keys(relicPortraits).sort()).toEqual([...ALL_TREASURE_IDS].sort());
    expect(Object.values(relicPortraits).map(v=>v[0]).sort((a,b)=>a-b)).toEqual(ALL_TREASURE_IDS.map((_,i)=>i));
    for(const id of roster)for(const grown of [false,true]){
      const t=track(id,grown);
      t.time=t.launchAt;
      const home={x:199,y:222},target={x:832,y:407};
      const f=t.sample(home,target,1024,640,false);
      expect(hasVision(f)).toBe(true);
      expect(hasVision(t.sample(home,target,1024,640,true))).toBe(false);
      const {w,x,y,anchor,pose}=apparitionPose(f);
      expect(anchor(.5,.5)).toEqual({x,y});
      expect(w).toBeGreaterThan(120);
      expect(pose).toBeLessThan(35);
    }
  });

  it('keeps both ends of every rigid weapon continuous through recoil and a new victim',()=>{
    let worst=0;
    for(const [width,height] of sizes)for(const id of actors)for(const enemy of [true,false]){
      const arena=battleLayout(width,height,false);
      const source=enemy?'enemy':'player', victim=enemy?'player':'enemy';
      const home=arena.coordinates(source,4);
      const first=arena.coordinates(victim,0), last=arena.coordinates(victim,5);
      for(const awakened of [true,false]) {
        const t=track(id,awakened);
        let previous:ReturnType<typeof martialPose>|undefined, length=0;
        for(const target of [first,first,last]) {
          if(previous)t.nextStroke(target);
          for(let step=0;step<=30;step++){
            const k=step/30;
            t.time=t.launchAt+k*(t.contactAt-t.launchAt);
            const f=t.sample(home,target,width,height,false,arena,k);
            const p=martialPose(f),{rod}=p;
            length||=rod.width;
            if(id!=='sun_wukong')worst=Math.max(worst,Math.abs(length-rod.width));
            if(k===0&&previous)worst=Math.max(worst,error(previous.rod.tip,rod.tip),error(previous.rod.pivot,rod.pivot));
            if(k===1) {
              worst=Math.max(worst,error(target,rod.tip));
              t.land(target,f.actor);
              previous=p;
            }
          }
        }
      }
    }
    expect(worst).toBeLessThan(1e-5);
  });

  it('lands the actual weapon on each area target on its own receipt frame',()=>{
    let miss=0;
    for(const [width,height] of sizes)for(const side of ['player','enemy'] as const){
      const arena=battleLayout(width,height,false);
      const home=arena.coordinates(side,4);
      for(const id of ['nezha','ao_bing','xingtian','niu_mowang']){
        const slots=id==='nezha'||id==='ao_bing'?[1,4]:[3,4,5];
        const points=slots.map(slot=>({...arena.coordinates(side==='player'?'enemy':'player',slot),id:String(slot)}));
        const t=track(id,true,slots.map(String));
        t.planWave(points,undefined,home);
        const ordered=t.waveOrder.map(key=>points.find(p=>p.id===key)!);
        expect(ordered).toHaveLength(points.length);
        t.time=t.contactAt;
        t.land(ordered[0],t.sample(home,ordered[0],width,height,false,arena).actor);
        for(const [rank,point] of ordered.entries()){
          t.time=t.contactAt+t.waveAt(rank);
          const f=t.sample(home,ordered[0],width,height,false,arena);
          f.receivers=ordered;
          miss=Math.max(miss,error(martialPose(f).rod.tip,point));
        }
      }
    }
    expect(miss).toBeLessThan(1e-5);
  });

  it('casts from the iris and alternates the wheels without resetting either between hits',()=>{
    let miss=0;
    for(const [width,height] of sizes)for(const team of ['player','enemy'] as const)for(const aw of [false,true]){
      const arena=battleLayout(width,height,false);
      const home=arena.coordinates(team,4);
      const at=(n:number)=>arena.coordinates(team==='player'?'enemy':'player',n);
      const gaze=track('yang_jian',aw,['b']);
      for(const k of [0,.52,1]){
        gaze.time=gaze.launchAt+k*(gaze.contactAt-gaze.launchAt);
        const f=gaze.sample(home,at(1),width,height,false,arena,k);
        expect(martialActor(f)?.[0]).toBe('eye');
        const {tip,eye}=eyePose(f);
        miss=Math.max(miss,error(tip,k===1?f.target:eye));
      }
      const t=track('nezha',aw,['b','b','c','c'],'exclusive');
      let last:ReturnType<typeof wheelPose>|undefined;
      for(const dest of [at(3),at(3),at(5),at(5)]){
        if(last)t.nextStroke(dest);
        for(const k of [0,1]){
          t.time=t.launchAt+k*(t.contactAt-t.launchAt);
          const f=t.sample(home,dest,width,height,false,arena,k);
          expect(martialActor(f)?.[0]).toBe('wheels');
          const wheels=wheelPose(f);
          if(last&&!k)for(const [i,item] of wheels.pair.entries()){
            // The two wheel centres can orbit until the next launch.
            if(!item.active)miss=Math.max(miss,error(item.hub,last.pair[i].hub));
          }
          if(k===1){
            miss=Math.max(miss,error(wheels.pair[t.index%2].hub,dest));
            last=wheels;
            t.land(dest,f.actor);
          }
        }
      }
    }
    expect(miss).toBeLessThan(1e-5);
  });

  it('fits the upraised blade inside the scene without trimming the contact pose',()=>{
    let top=1;
    for(const [width,height] of sizes)for(const skill of ['exclusive','ultimate'] as const){
      const arena=battleLayout(width,height,false);
      for(const team of ['player','enemy'] as const)for(let slot=0;slot<6;slot++){
        const home=arena.coordinates(team,4), target=arena.coordinates(team==='player'?'enemy':'player',slot);
        const t=track('xingtian',true,['b'],skill);
        for(let frame=0;frame<43;frame++){
          const k=frame/60;
          t.time=t.launchAt+k*(t.contactAt-t.launchAt);
          const {rod,angle}=martialPose(t.sample(home,target,width,height,false,arena,k));
          const length=error(rod.pivot,rod.tip);
          for(const [x,y] of axeHead) top=Math.min(top,(rod.pivot.y+length*(x*Math.sin(angle)+y*Math.cos(angle)))/height);
        }
      }
    }
    expect(top).toBeGreaterThan(.049);
  });

  it('keeps one visible arrow at the true hit through a kill and a shortened second volley',()=>{
    let miss=0, launchError=0;
    for(const [width,height] of sizes)for(const first of [1,2,3])for(const second of [1,2,3]){
      const arena=battleLayout(width,height,false);
      const home=arena.coordinates('player',2);
      const targets=[...Array(first).fill('b'),...Array(second).fill('c')];
      const t=track('hou_yi',true,targets);
      let last:ReturnType<typeof volleyPose>|undefined;
      for(const uid of targets) {
        const target=arena.coordinates('enemy',uid==='b'?0:3);
        if(last)t.nextStroke(target);
        for(const k of [0,.22,1]){
          t.time=t.launchAt+k*(t.contactAt-t.launchAt);
          const f=t.sample(home,target,width,height,false,arena,k);
          const arrows=volleyPose(f);
          if(!last&&k<=.22)for(const shot of arrows)launchError=Math.max(launchError,error(shot.tail,archerPose(f).string));
          if(last&&k===0)for(const shot of arrows)launchError=Math.max(launchError,error(shot.tip,last.find(prev=>prev.index===shot.index)!.tip));
          if(k===1){
            const current=arrows.find(s=>s.step===s.index&&s.opacity>.5)!;
            miss=Math.max(miss,error(current.tip,target));
            last=arrows;
            t.land(target,f.actor);
          }
        }
      }
    }
    expect(miss).toBeLessThan(1e-5);
    expect(launchError).toBeLessThan(1e-5);
  });

  it('anchors the bowstring at both painted nocks and draws the arrow back until release',()=>{
    for(const [width,height] of sizes)for(const side of ['player','enemy'] as const) {
      const arena=battleLayout(width,height,false);
      const t=track('hou_yi',true);
      for(const k of [0,.19,.28,.47,1]){
        t.time=t.launchAt+k*(t.contactAt-t.launchAt);
        const f=t.sample(arena.coordinates(side,4),arena.coordinates(side==='player'?'enemy':'player',1),
          width,height,false,arena,k);
        expect(martialActor(f)?.[0]).toBe('bow');
        const {center,angle,d,grip,string,tail,nocks}=archerPose(f);
        expect(error(avatarJoint(center,d,angle,1,64,80,56,40),grip)).toBeLessThan(1e-5);
        if(k<.22)expect(error(string,tail)).toBeLessThan(1e-5);
        for(const [i,nock] of nocks.entries())
          expect(error(avatarJoint(center,d,angle,1,64,80,18,i?69:11),nock)).toBeLessThan(1e-5);
      }
    }
  });
});
