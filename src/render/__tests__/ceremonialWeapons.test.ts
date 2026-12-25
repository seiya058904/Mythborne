import { describe, expect, it } from 'vitest';
import { weaponMount } from '../ceremonialWeapons';

describe('gilded armoury', () => {
  it('uses finite source windows, even when the item occupies a complete row or column', () => {
    for (const prop of ['jingu_bang','jingu_bang_awakened','pangu_axe','xingtian_axe','houyi_bow',
      'sun_arrow','pangu_banner','chaos_lotus','sword_zhuxian','sword_luxian','sword_xianxian','sword_juexian',
      'banana_fan','wind_thunder_wing','tri_glaive','fire_spear','tri_glaive_awakened','fire_spear_awakened',
      'iron_staff','dragon_lance','bajie_rake','moon_spade','thunder_whip','godslayer','sword_qingping','jingu_heaven']) {
      const skin = weaponMount('prop_'+prop)!;
      expect(skin.style, prop).not.toMatch(/NaN|Infinity/);
      expect(skin.uv.every(u => u>=0 && u<=1)).toBe(true);
      const [x,y,u,v] = skin.uv;
      expect(skin.reflected).toEqual([u,y,x,v]);
      expect([skin.sx,skin.sy].every(x=>x>0)).toBe(true);
    }
    expect(weaponMount('prop_unmounted')).toBeUndefined();
  });

  it('pins the staff, three-pointed blade, victory axe and golden arrow to the physical strike', () => {
    for (const [prop, box, pixel, expected] of [
      ['jingu_bang',[96,32],[2081,221,2098,749],[95,16]],
      ['jingu_bang_awakened',[96,32],[2081,538,2098,749],[95,16]],
      ['tri_glaive_awakened',[96,48],[1613,789,1672,941],[94,24]],
      ['pangu_banner',[72,112],[345,44,1536,1024],[36,8]],
      ['pangu_banner',[72,112],[345,903,1536,1024],[36,96]],
      ['pangu_axe',[96,80],[885,292,1774,887],[90,35]],
      ['pangu_axe',[96,80],[132,705,1774,887],[12,69]],
      ['houyi_bow',[64,80],[427,111,1254,1254],[18,11]],
      ['houyi_bow',[64,80],[427,889,1254,1254],[18,69]],
      ['sun_arrow',[96,32],[1188,1116,1254,1254],[93,16]],
      ['iron_staff',[96,32],[1015,119,1024,1792],[93,16]],
      ['dragon_lance',[96,40],[1014,327,1024,1792],[94,20]],
      ['bajie_rake',[96,48],[995,628,1024,1792],[93,24]],
      ['bajie_rake',[96,48],[165,561,1024,1792],[9.6,24]],
      ['moon_spade',[96,48],[1006,691,1024,1792],[93,24]],
      ['jingu_heaven',[96,32],[1016,1680,1024,1792],[95,16]],
    ] as const) {
      const {dx,dy,sx,sy,turn,uv:[s,t,u,v]} = weaponMount('prop_'+prop)!;
      const px = ((pixel[0]/pixel[2]-s)/(u-s)-.5)*sx*box[0];
      const py = ((pixel[1]/pixel[3]-t)/(v-t)-.5)*sy*box[1];
      expect((.5+dx)*box[0] + px*Math.cos(turn)-py*Math.sin(turn)).toBeCloseTo(expected[0],5);
      expect((.5+dy)*box[1] + px*Math.sin(turn)+py*Math.cos(turn)).toBeCloseTo(expected[1],5);
    }
  });
});
