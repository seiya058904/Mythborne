import { describe, expect, it } from 'vitest';
import { drawPrelude, realmFor } from '../battlePrelude';
import type { CinematicBanner } from '../choreographer';
import type { GlEngine } from '../glEngine';

describe('神将开场构图',()=>{
  it('stages only the current sky on the transparent opening, never on exit',()=>{
    const cells:unknown[]=[];
    const gl={warmBattleCell(...args:unknown[]){cells.push(args);}} as unknown as GlEngine;
    const b:CinematicBanner={deityId:'sun_wukong',awakened:true,tag:'ultimate',team:'player',
      kicker:'',title:'',accentHex:'#fff',timer:1,maxTimer:1};
    drawPrelude(gl,b,undefined,false);
    expect(cells).toEqual([['omens',3]]);
    b.timer=0;
    drawPrelude(gl,b,undefined,false);
    expect(cells).toHaveLength(1);
  });

  it('separates the gate, divination and fire groups in either form',()=>{
    for(const lit of [false,true]) {
      const stages=['sun_wukong','xingtian','niu_mowang','fuxi','yuanshi','zhao_gongming','nezha','hong_haier'];
      const cells=stages.map(id=>realmFor(id,lit).join('/'));
      expect(new Set(cells).size).toBe(stages.length);
      expect(realmFor('sun_wukong',lit)).toEqual(['omens',3]);
      expect(realmFor('fuxi',lit)).toEqual(['omens',2]);
      expect(realmFor('hong_haier',lit)).toEqual(['realms',3]);
      expect(realmFor('nezha',lit)).toEqual(['realms',2]);
    }
  });

  it('keeps the full sea and the hand-held cosmos independent of the card move',()=>{
    const lens=(id:string,t:number,tag:'exclusive'|'ultimate',reduced=false)=>{
      let size=0;
      const gl={width:390,height:844,openPainting(){},drawStroke(){},
        drawPlate(...args:unknown[]){size=Number(args[4]);}} as unknown as GlEngine;
      const b:CinematicBanner={deityId:id,awakened:true,tag,team:'player',
        kicker:'',title:'',accentHex:'#fff',timer:1-t,maxTimer:1};
      drawPrelude(gl,b,undefined,reduced);
      expect(size).toBeGreaterThan(0);
      return size;
    };
    for(const id of ['kunpeng','hongjun'])for(const t of [.25,.75])
      expect(lens(id,t,'exclusive')).toBe(lens(id,t,'ultimate'));
    expect(lens('nezha',.25,'exclusive')).toBeGreaterThan(lens('nezha',.75,'exclusive'));
    expect(lens('nezha',.25,'ultimate')).toBeLessThan(lens('nezha',.75,'ultimate'));
    expect(lens('nezha',.25,'exclusive',true)).toBe(lens('nezha',.75,'ultimate',true));
  });
});
