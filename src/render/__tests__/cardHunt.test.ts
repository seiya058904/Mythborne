import { describe, expect, it } from 'vitest';
import { DEITIES } from '../../data/deities';
import { battleLayout } from '../../ui/battleLayout';
import { SkillTrack, type Cast, type Damage } from '../battleMotion';
import { huntPose } from '../cardHunt';

describe('莽牛踏阵',()=>{
  it('keeps the ox in the aisle, then sends the fissure to the actual card',()=>{
    const skill=DEITIES.niu_mowang.exclusive.skill;
    const cast:Cast={type:'cast',casterUid:'a',deityId:'niu_mowang',skillKind:'exclusive',
      skillName:skill.name,vfx:skill.vfx,propId:skill.propId,targetUids:['b']};
    const hit:Damage={type:'damage',sourceUid:'a',targetUid:'b',amount:850,crit:false,
      shieldAbsorbed:0,elementMod:'neutral'};
    for(const [width,height] of [[320,568],[390,844],[760,984],[844,390],[1280,720],[1440,810]]) {
      const arena=battleLayout(width,height,true);
      const p=arena.coordinates('player',2),e=arena.coordinates('enemy',3);
      for(const team of ['player','enemy'] as const)for(let slot=0;slot<6;slot++) {
        const t=new SkillTrack(cast,[hit],true,[],4,5,slot%2===1);
        const home=arena.coordinates(team,1);
        const target=arena.coordinates(team==='player'?'enemy':'player',slot);
        const sample=()=>huntPose(t.sample(home,target,width,height,false,arena));
        for(const k of [0,.1,.25,.42,.56,.73,.89,1]){
          t.time=t.launchAt+k*(t.contactAt-t.launchAt);
          const {moving,w,ox}=sample();
          // Atlas bounds of the running poses, including the low forehoof.
          if(arena.split) {
            expect(moving.x-w*.49).toBeGreaterThan(p.x+arena.unitW*.15);
            expect(moving.x+w*.49).toBeLessThan(e.x-arena.unitW*.15);
          } else {
            expect(moving.y-w*.32).toBeGreaterThan(e.y);
            expect(moving.y+w*.32).toBeLessThan(p.y-arena.unitH*.18);
          }
          if(k<.56)expect(ox?.front).toBe(0);
          if(k===.73)expect(ox?.front).toBeGreaterThan(0);
        }
        t.phase='recovery';
        const contact=sample();
        expect(contact.tip.x).toBeCloseTo(target.x,6);
        expect(contact.tip.y).toBeCloseTo(target.y,6);
        expect(contact.ox?.strength).toBeLessThan(.25);
        t.time+=.12;
        expect(sample().ox?.strength).toBe(0);
      }
    }
  });
});
