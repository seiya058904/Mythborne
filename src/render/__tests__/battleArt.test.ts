import { describe, expect, it } from 'vitest';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { ALL_TREASURE_IDS } from '../../data/treasures';
import { battleLayout } from '../../ui/battleLayout';
import { SkillTrack, type Cast, type Damage, type Point } from '../battleMotion';
import { incarnationOrder, apparitionPose, manifestation, hasVision } from '../battleVision';
import { relicPortraits } from '../battleRelic';
import { archerPose, martialActor, martialPose, volleyPose, axeHeads } from '../battleMartial';
import { strikeJoints } from '../strikeJoints';
import { avatarJoint } from '../battleTitans';
import { huntPose } from '../cardHunt';
import { hasTechnique } from '../battleVision';

const actors=['sun_wukong','pangu','xingtian','yang_jian','nezha','zhu_bajie','niu_mowang','ao_bing','boss_niumowang'];
const sizes=[[320,568],[390,844],[568,320],[844,390],[1280,720],[1920,1080]];
function track(id:string,awakened:boolean,contacts=['b','b','c']){
  const move=DEITIES[id].ultimate;
  const cast:Cast={type:'cast',casterUid:'a',deityId:id,skillKind:'ultimate',skillName:move.name,vfx:move.vfx,
    propId:move.propId,targetUids:['b','c']};
  const hit=(targetUid:string):Damage=>({type:'damage',sourceUid:'a',targetUid,amount:850,crit:false,
    shieldAbsorbed:0,elementMod:'neutral'});
  return new SkillTrack(cast,contacts.map(hit),true,[],4,5,awakened);
}
const error=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.y-q.y);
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
    expect(new Set(addresses).size).toBe(57);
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

  it('keeps real knuckles, handles and cutting edges together through recoil and a new victim',()=>{
    let worst=0;
    for(const [width,height] of sizes)for(const id of actors)for(const enemy of [true,false]){
      const arena=battleLayout(width,height,false);
      const source=enemy?'enemy':'player', victim=enemy?'player':'enemy';
      const home=arena.coordinates(source,4);
      const first=arena.coordinates(victim,0), last=arena.coordinates(victim,5);
      const t=track(id,enemy);
      let previous:Point|undefined;
      for(const target of [first,first,last]) {
        if(previous)t.nextStroke(target);
        for(const k of [0,.224,.25,.504,.692,.94,.999,1]){
          t.time=t.launchAt+k*(t.contactAt-t.launchAt);
          const f=t.sample(home,target,width,height,false,arena,k);
          const {w,joint,side,cell,rod}=martialPose(f);
          const [,,gx,gy,top]=strikeJoints[cell];
          const finger=avatarJoint(joint.forearm,w*.5,joint.armTurn,side,180,180,gx-180,gy-top);
          worst=Math.max(worst,error(rod.pivot,finger));
          if(k===0&&previous)worst=Math.max(worst,error(previous,rod.tip));
          if(k===1) {
            worst=Math.max(worst,error(target,rod.tip));
            t.land(target,f.actor);
            previous=rod.tip;
          }
          if(!Number.isFinite(rod.width)||!Number.isFinite(worst))
            throw Error([id,width,height,t.index,k,rod.width].join(' '));
        }
      }
    }
    expect(worst).toBeLessThan(1e-5);
  });

  it('fits the upraised blade inside the scene without trimming the contact pose',()=>{
    let top=1;
    for(const [width,height] of sizes)for(const id of ['pangu','xingtian'] as const){
      const arena=battleLayout(width,height,false);
      for(const team of ['player','enemy'] as const)for(let slot=0;slot<6;slot++){
        const home=arena.coordinates(team,4), target=arena.coordinates(team==='player'?'enemy':'player',slot);
        const t=track(id,true);
        for(let frame=14;frame<43;frame++){
          const k=frame/60;
          t.time=t.launchAt+k*(t.contactAt-t.launchAt);
          const {rod,angle}=martialPose(t.sample(home,target,width,height,false,arena,k));
          const length=error(rod.pivot,rod.tip);
          for(const [x,y] of axeHeads[id]) top=Math.min(top,(rod.pivot.y+length*(x*Math.sin(angle)+y*Math.cos(angle)))/height);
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

  it('ties the string to the index finger until release and the riser to the forward hand',()=>{
    for(const [width,height] of sizes)for(const side of ['player','enemy'] as const) {
      const arena=battleLayout(width,height,false);
      const t=track('hou_yi',true);
      for(const k of [0,.19,.28,.47,1]){
        t.time=t.launchAt+k*(t.contactAt-t.launchAt);
        const f=t.sample(arena.coordinates(side,4),arena.coordinates(side==='player'?'enemy':'player',1),
          width,height,false,arena,k);
        expect(martialActor(f)?.[1]).toBe('bow');
        const {center,angle,d,grip,string,hand,cell}=archerPose(f);
        expect(error(avatarJoint(center,d,angle,1,64,80,56,40),grip)).toBeLessThan(1e-5);
        if(k<.22)expect(error(string,hand)).toBeLessThan(1e-5);
        expect(cell).toBe(k<.238?20:21);
      }
    }
  });
});
