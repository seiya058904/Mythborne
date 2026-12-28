import { describe, expect, it } from 'vitest';
import { buildEndlessStage, CAMPAIGN_STAGES } from '../../data/campaign';
import { DEITIES } from '../../data/deities';
import { createBattleState } from '../../engine/battleEngine';
import { createFreshSave } from '../../engine/saveManager';
import atlas from '../../../public/assets/props_atlas.json';
import { battlePaintings, castSheets } from '../battlePaintings';
import { getBattleFx } from '../battleFxBridge';
import '../battleFxRuntime';
import { SkillTrack, type Damage } from '../battleMotion';
import { weaponMount } from '../ceremonialWeapons';
import type { GlEngine, PropDrawItem } from '../glEngine';
import { realmFor } from '../battlePrelude';

const paintingsOnly=(keys:string[])=>keys.filter(key=>!Object.hasOwn(castSheets,key));

describe('cut-in loading follows the actual cast',()=>{
  it('selects only the possible paintings across the campaign, endless and both forms of every hero',()=>{
    const save = createFreshSave(0);
    const stages = [...CAMPAIGN_STAGES, ...[1,9,34,111].map(n=>buildEndlessStage(n))];
    const heroes = Object.keys(DEITIES).filter(id=>DEITIES[id].playable);
    const seen = new Set<string>();
    for (const awakened of [false,true]) {
      for (let i=0; i<Math.max(heroes.length,stages.length); i++) {
        const stage=stages[i%stages.length];
        const id=heroes[i%heroes.length];
        save.roster[id]={id,level:35,stars:4,realm:3,skillLv:4,awakened};
        save.formation=[null,id,null,null,null,'sun_wukong'];
        const {state}=createBattleState(stage,save,3201);
        const required=new Set(state.units.map(unit=>realmFor(unit.deityId,unit.awakened)[0]));
        const requested=paintingsOnly(battlePaintings(save,stage));
        expect(new Set(requested)).toEqual(required);
        expect(requested.length).toBe(required.size);
        requested.forEach(key=>seen.add(key));
      }
    }
    expect(seen.size).toBe(10);
  });

  it('keeps opposing portraits independent and respects empty slots and late swaps',()=>{
    const save=createFreshSave(0);
    save.roster.kunpeng={id:'kunpeng',awakened:true,level:30,stars:5,realm:4,skillLv:5};
    save.formation=[null,null,null,null,null,'kunpeng'];
    const stage={enemies:[{...CAMPAIGN_STAGES[0].enemies[0],deityId:'kunpeng'}]};
    expect(paintingsOnly(battlePaintings(save,stage))).toEqual(['north-sea','celestial-sky']);
    save.formation[5]=null;
    expect(paintingsOnly(battlePaintings(save,stage))).toEqual(['celestial-sky']);
    save.formation[1]='sun_wukong';
    expect(paintingsOnly(battlePaintings(save,stage))).toEqual(['omens','celestial-sky']);
  });

  it('prepares every selective weapon and plate requested by the actual action painters',()=>{
    const used=new Set<string>();
    const prop=(id:string)=>{
      const key=weaponMount(id)?.key;
      if (key) used.add(key);
    };
    const gl={
      width:390,height:844,propFrames:atlas.frames,
      beginFxBatch(){},flushFxBatch(){},pushFxQuad(){},drawStroke(){},drawAureole(){},
      drawProps(items:PropDrawItem[]){for (const item of items) prop(item.mount ?? item.propId);},
      drawVotive(){used.add('votives');},
      drawPlate(key:string){used.add(key);},
    } as unknown as GlEngine;
    const fx=getBattleFx()!;
    const save=createFreshSave(0);
    const home={x:195,y:462}, target={x:195,y:263};
    const receivers=[target,{x:86,y:265},{x:286,y:264}];
    const targetUids=['left','mid','right'];
    const hits=targetUids.map((targetUid):Damage=>({type:'damage',sourceUid:'caster',targetUid,
      amount:100,crit:false,shieldAbsorbed:0,elementMod:'neutral'}));
    for (const def of Object.values(DEITIES)) {
      const id=def.id;
      for (const awakened of def.playable?[false,true]:[false]) {
        save.formation=def.playable?[id]:[];
        save.roster[id]={id,level:30,stars:4,realm:3,skillLv:4,awakened};
        const stage={enemies:def.playable?[]:[{...CAMPAIGN_STAGES[0].enemies[0],deityId:id}]};
        const required=battlePaintings(save,stage);
        used.clear();
        for (const kind of ['basic','ultimate','exclusive'] as const) {
          const skill=kind==='exclusive'?def.exclusive.skill:def[kind];
          const a=new SkillTrack({type:'cast',deityId:id,casterUid:'caster',targetUids,skillKind:kind,
            skillName:skill.name,vfx:skill.vfx,propId:skill.propId ?? def.signatureProp},hits,false,[],0,4,awakened);
          prop(a.technique.prop);
          for (const at of [a.windupAt+.08,a.launchAt,a.launchAt*.54+a.contactAt*.46,a.contactAt,a.contactAt+.18]) {
            a.time=at;
            const f=a.sample(home,target,390,844,false);
            f.receivers=receivers;
            fx.submitActionOverlay(gl,f,false,false);
            fx.submitChargedEdge(gl,f,false);
          }
        }
        for (const key of used) {
          if (Object.hasOwn(castSheets,key)) expect(required,id+' needs '+key).toContain(key);
        }
      }
    }
  });
});
