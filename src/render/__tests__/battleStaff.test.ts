import { expect, it } from 'vitest';
import { DEITIES } from '../../data/deities';
import { battleLayout } from '../../ui/battleLayout';
import { martialPose } from '../battleMartial';
import { SkillTrack, type Damage } from '../battleMotion';

it.each([[320,568],[390,844],[844,390],[1440,810]])(
  'keeps both staff caps between the HUD and the scroll on all three swings at %ix%i',
  (width,height)=>{
    const arena=battleLayout(width,height,false);
    const skill=DEITIES.sun_wukong.ultimate;
    for(const team of ['player','enemy'] as const) {
      const home=arena.coordinates(team,1);
      for(const order of [[4,4,4],[3,1,5],[0,2,4]]) {
        const targetUids=order.map(String);
        const hits=targetUids.map((targetUid):Damage=>({type:'damage',sourceUid:'a',targetUid,
          amount:800,crit:false,shieldAbsorbed:0,elementMod:'neutral'}));
        const track=new SkillTrack({type:'cast',deityId:'sun_wukong',skillKind:'ultimate',casterUid:'a',
          targetUids,skillName:skill.name,vfx:skill.vfx},hits,false,[],4,5,true);
        let top=height, bottom=0;
        for(const [index,slot] of order.entries()){
          const target=arena.coordinates(team==='player'?'enemy':'player',slot);
          if(index) track.nextStroke(target);
          for(let tick=0;tick<=48;tick++){
            track.time=track.launchAt+tick/48*(track.contactAt-track.launchAt);
            const frame=track.sample(home,target,width,height,false,arena);
            const {rod}=martialPose(frame);
            const tail=rod.center.y-Math.sin(rod.angle)*rod.width*.5;
            top=Math.min(top,rod.tip.y,tail);
            bottom=Math.max(bottom,rod.tip.y,tail);
            if(tick===48) {
              expect(rod.tip.x).toBeCloseTo(target.x,4);
              expect(rod.tip.y).toBeCloseTo(target.y,4);
              track.land(target,frame.actor);
            }
          }
        }
        expect(top).toBeGreaterThan(height*.10);
        expect(bottom).toBeLessThan(height*.78);
      }
    }
  },
);
