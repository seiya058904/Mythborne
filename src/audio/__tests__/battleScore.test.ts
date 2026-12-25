import { describe,expect,it } from 'vitest';
import { DEITIES } from '../../data/deities';
import { SkillTrack } from '../../render/battleMotion';
import { partAt,phrase, type Timbre } from '../battleScore';
import clips from '../legendCues.json';

describe('battle recordings',()=>{
  it('keeps pitch changes, rising samples and their release tails within the reviewed cuts',()=>{
    let end=0;
    for(const [name,[lo,span]] of Object.entries(clips)){
      expect(lo-end).toBeGreaterThan(.045);
      for (const rate of [.53,1,1.48,1.9]) for(const lead of [0,.324,.76]){
        const {seconds,pitch,start}=phrase(name as Timbre,rate,2,lead);
        expect(start).toBeGreaterThanOrEqual(lo-1e-8);
        expect(start+seconds*pitch).toBeCloseTo(lo+(lead?span:Math.min(2*pitch,span)),6);
        expect(seconds).toBeLessThanOrEqual(lead||2);
      }
      end=lo+span;
    }
  });

  it('voices every cast on its own timeline, without leaking the bank into turbo',()=>{
    const used=new Set();
    for(const [id,def] of Object.entries(DEITIES)){
      const score=new SkillTrack({type:'cast',casterUid:'actor',targetUids:['target'],deityId:id,
        skillKind:'ultimate',skillName:def.ultimate.name,vfx:def.ultimate.vfx},[],true);
      for(const beat of ['portrait','inscription','lift','release','contact'] as const){
        const cue=partAt(beat,score,2);
        if(beat==='portrait'||beat==='contact') expect(cue,id).toBeDefined();
        if(cue)used.add(cue.clip);
        expect(partAt(beat,score,3)).toBeUndefined();
      }
    }
    const dog=DEITIES.yang_jian.exclusive.skill;
    const track=new SkillTrack({type:'cast',casterUid:'actor',targetUids:['target'],deityId:'yang_jian',
      skillKind:'exclusive',skillName:dog.name,vfx:dog.vfx},[],true);
    const call=partAt('release',track,1);
    expect(call?.clip).toBe('hound');
    used.add(call?.clip);
    expect([...used].sort()).toEqual(Object.keys(clips).sort());
  });
});
