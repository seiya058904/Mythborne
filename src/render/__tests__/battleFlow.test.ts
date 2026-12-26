import { describe, expect, it } from 'vitest';
import { DEITIES, PLAYABLE_DEITY_IDS } from '../../data/deities';
import { SkillTrack, type Cast } from '../battleMotion';
import { paintingOpacity } from '../battlePrelude';
import { revealCast } from '../battleVision';
import { drawZenith } from '../battleZenith';
import type { GlEngine, PropDrawItem } from '../glEngine';

function route(id:string, kind:'ultimate'|'exclusive', show=true, awakened=false) {
  const d=DEITIES[id], sk=kind==='ultimate'?d.ultimate:d.exclusive.skill;
  const cast:Cast={type:'cast',deityId:id,casterUid:'a',skillKind:kind,skillName:sk.name,
    vfx:sk.vfx,propId:sk.propId,targetUids:['b']};
  return new SkillTrack(cast,[],show,[],4,5,awakened);
}

function frame(a:SkillTrack,t:number,reduced=false) {
  a.time=t;
  return a.sample({x:212,y:420},{x:990,y:250},1280,720,reduced);
}

describe('全屏特写与招式衔接',()=>{
  it('fades the painting to rest at both boundaries',()=>{
    expect(paintingOpacity(0)).toBe(0);
    expect(paintingOpacity(.5)).toBe(1);
    expect(paintingOpacity(1)).toBe(0);
    expect(paintingOpacity(.001)).toBeLessThan(.001);
    expect(paintingOpacity(.999)).toBeLessThan(.001);
  });
  it('reveals the moving prop progressively on every active route and is fully opaque at release',()=>{
    for(const id of PLAYABLE_DEITY_IDS) for(const skill of ['exclusive','ultimate'] as const) {
      for(const form of [false,true]){
        const a=route(id,skill,true,form);
        expect(revealCast(frame(a,a.windupAt))).toBe(0);
        expect(revealCast(frame(a,a.cutIn))).toBeLessThan(.4);
        expect(revealCast(frame(a,a.launchAt))).toBe(1);
        expect(revealCast(frame(a,a.contactAt))).toBe(1);
        let last=0;
        for(let t=a.windupAt;t<a.launchAt;t+=1/60){
          const opacity=revealCast(frame(a,t));
          if(opacity<last || opacity-last>.08)throw Error(id+' '+skill+' '+t);
          last=opacity;
        }
        expect(revealCast(frame(a,a.windupAt,true))).toBe(1);
      }
      expect(revealCast(frame(route(id,skill,false),0))).toBe(1);
    }
  });
  it('develops the first godslayer from its actual hilt instead of flashing in at full opacity',()=>{
    const a=route('luohou','exclusive');
    let alpha=0;
    const gl={propFrames:{prop_godslayer:{w:96,h:64}},beginFxBatch(){},flushFxBatch(){},pushFxQuad(){},
      drawProps(list:PropDrawItem[]){alpha=list[0].tint![3];}} as unknown as GlEngine;
    let last=0;
    for(let t=a.windupAt;t<a.contactAt-.31;t+=1/60){
      alpha=0;
      drawZenith(gl,frame(a,t));
      expect(alpha-last).toBeLessThan(.16);
      last=alpha;
    }
    expect(last).toBeGreaterThan(.98);
  });
});
