/** Hero-scale armoury. The physical weapon is still described by its original
 * pixel grid. Register the grip and edge there once, for both the flat sprite
 * and the perspective cut-in. An arbitrary texture box is never a contact. */
type Axis = [number, number, number, number];
type UV = [number, number, number, number];
type Size = [number, number];

export const armourySheets = ['pillars','axes','dawn','glaives','tempest','edicts','swords','poles','arsenal'] as const;
type Sheet = typeof armourySheets[number];

function mount(key: Sheet, [sw, sh]: Size, [x, y, w, h]: Axis, [a, b, c, d]: Axis,
               [width, height]: Size, [handleX, handleY, edgeX, edgeY]: Axis, depth = 1) {
  const turn = Math.atan2(edgeY - handleY, edgeX - handleX) - Math.atan2((d - b) * depth, c - a);
  const scale = Math.hypot(edgeX - handleX, edgeY - handleY) / Math.hypot(c - a, (d - b) * depth);
  const u = (x + w / 2 - a) * scale, v = (y + h / 2 - b) * depth * scale;
  const dx = (handleX + u * Math.cos(turn) - v * Math.sin(turn)) / width - .5;
  const dy = (handleY + v * Math.cos(turn) + u * Math.sin(turn)) / height - .5;
  const sx = scale * w / width, sy = scale * depth * h / height;
  const uv: UV = [x / sw, y / sh, (x + w) / sw, (y + h) / sh];
  const reflected: UV = [uv[2], uv[1], uv[0], uv[3]];
  const style = `left:${(dx + .5) * 100}%;top:${(dy + .5) * 100}%;width:${sx * 100}%;height:${sy * 100}%;`
    + `transform:translate(-50%,-50%) rotate(${turn}rad);background:var(--${key}) `
    + `${100 * x / Math.max(1, sw - w)}% ${100 * y / Math.max(1, sh - h)}% / ${100 * sw / w}% ${100 * sh / h}% no-repeat;`;
  return { key, turn, sx, sy, dx, dy, uv, reflected, style };
}

const mounts: Partial<Record<string, ReturnType<typeof mount>>> = {
  prop_ember_saber: mount('arsenal', [1024,896], [0,0,1024,224], [201,122,1014,43], [96,32], [15,16,93,16], 1.383),
  prop_cloud_halberd: mount('arsenal', [1024,896], [0,224,1024,224], [163,323,1014,322], [96,40], [9.6,20,94,20], 1.713),
  prop_khakkhara: mount('arsenal', [1024,896], [0,448,1024,224], [168,544,1015,544], [96,48], [9.6,24,93,24], 1.481),
  prop_vajra: mount('arsenal', [1024,896], [0,672,1024,224], [249,783,1015,783], [96,48], [9.6,24,93,24], 2.019),
  prop_iron_staff: mount('poles', [1024,1792], [0,0,1024,224], [150,119,1015,119], [96,32], [9.6,16,93,16], 1.616),
  prop_dragon_lance: mount('poles', [1024,1792], [0,224,1024,224], [161,327,1014,327], [96,40], [9.6,20,94,20], 1.631),
  prop_bajie_rake: mount('poles', [1024,1792], [0,448,1024,224], [165,561,995,628], [96,48], [9.6,24,93,24], 1.977),
  prop_moon_spade: mount('poles', [1024,1792], [0,672,1024,224], [156,780,1006,691], [96,48], [9.6,24,93,24], 1.619),
  prop_thunder_whip: mount('poles', [1024,1792], [0,896,1024,224], [91,1008,1011,1008], [96,48], [9.6,24,93,24], 2.294),
  prop_godslayer: mount('poles', [1024,1792], [0,1120,1024,224], [182,1203,1014,1181], [96,48], [9.6,24,93,24], 1.595),
  prop_sword_qingping: mount('poles', [1024,1792], [0,1344,1024,224], [134,1417,1016,1417], [96,32], [15,16,93,16], 1.614),
  prop_jingu_heaven: mount('poles', [1024,1792], [0,1568,1024,224], [157,1680,1016,1680], [96,32], [12,16,95,16], 2.148),
  prop_pangu_banner: mount('edicts', [1536,1024], [24,0,620,1024], [345,903,345,44], [72,112], [36,96,36,8]),
  prop_chaos_lotus: mount('edicts', [1536,1024], [646,126,890,720], [1089,445,1520,445], [96,80], [48,40,93,40], 1.08),
  prop_sword_zhuxian: mount('swords', [1672,941], [2,2,1668,265], [249,139,1648,139], [96,32], [15,16,93,16], 1.34),
  prop_sword_luxian: mount('swords', [1672,941], [2,270,1668,205], [249,368,1656,368], [96,32], [15,16,93,16], 1.48),
  prop_sword_xianxian: mount('swords', [1672,941], [2,478,1668,234], [249,596,1655,596], [96,32], [15,16,93,16], 1.46),
  prop_sword_juexian: mount('swords', [1672,941], [2,716,1668,216], [249,819,1655,819], [96,32], [15,16,93,16], 1.48),
  prop_banana_fan: mount('tempest', [1752,897], [0,0,748,897], [72,769,723,63], [80,64], [11,56,71,12], .83),
  prop_wind_thunder_wing: mount('tempest', [1752,897], [768,0,984,897], [1265,477,1664,16], [96,64], [48,35,85,6], .68),
  prop_fire_spear: mount('glaives', [1672,941], [39,53,1594,171], [307,131,1613,131], [96,48], [16,24,94,24], 2.65),
  prop_fire_spear_awakened: mount('glaives', [1672,941], [39,276,1594,171], [307,360,1613,360], [96,48], [16,24,94,24], 2.47),
  prop_tri_glaive: mount('glaives', [1672,941], [39,476,1594,183], [307,570,1613,570], [96,48], [16,24,94,24], 2.6),
  prop_tri_glaive_awakened: mount('glaives', [1672,941], [39,699,1594,188], [307,789,1613,789], [96,48], [16,24,94,24], 2.63),
  prop_houyi_bow: mount('dawn', [1254,1254], [270,0,781,1003], [427,111,427,889], [64,80], [18,11,18,69]),
  prop_sun_arrow: mount('dawn', [1254,1254], [44,1016,1172,213], [121,1116,1188,1116], [96,32], [8,16,93,16], 1.42),
  prop_pangu_axe: mount('axes', [1774,887], [1,0,888,885], [132,705,885,292], [96,80], [12,69,90,35]),
  prop_xingtian_axe: mount('axes', [1774,887], [891,0,883,885], [1009,699,1768,284], [80,72], [10,61,75,27]),
  prop_jingu_bang: mount('pillars', [2098,749], [4,87,2092,258], [274,221,2081,221], [96,32], [12,16,95,16], 1.87),
  prop_jingu_bang_awakened: mount('pillars', [2098,749], [4,400,2092,265], [274,538,2081,538], [96,32], [12,16,95,16], 1.68),
};

export function weaponMount(id: string) {
  return mounts[id];
}

// Square, individually cropped plates. An offset in units of the old
// sprite's width keeps a beast's bite or horn aligned with the hit rig.
type Icon = [sheet:'offerings'|'companions'|'tablets'|'instruments', index:number, size?:number, dx?:number, dy?:number];
export const ceremonialIcons:Partial<Record<string,Icon>>={
  prop_fuxi_guqin:['instruments',0],
  prop_taiji_scroll:['instruments',1],
  prop_fire_chariot:['instruments',4,1.1,-.054,.054],
  prop_celestial_book:['instruments',11],
  prop_universe_ring:['offerings',0],
  prop_wind_fire_wheel:['offerings',1],
  prop_wind_fire_wheel_awakened:['offerings',2],
  prop_xingtian_shield:['offerings',3,1.062],
  prop_cinnabar_furnace:['offerings',4,1.113],
  prop_willow_dew:['offerings',5,1.14],
  prop_golden_bowl:['offerings',6],
  prop_golden_dipper:['offerings',7],
  prop_sun_crow:['offerings',8],
  prop_sea_pearl_orb:['offerings',9],
  prop_third_eye:['offerings',10,1,0,.046],
  prop_third_eye_awakened:['offerings',11,1,0,.021],
  prop_black_tiger:['offerings',12,1.057,-.026,-.213],
  prop_black_panther:['offerings',13,1.029,.038,-.124],
  prop_snow_bull:['offerings',14,1.035,.028,-.136],
  prop_earth_serpent:['offerings',15,1,-.088,-.056],
  prop_samadhi_dragon:['companions',0,1.085,.066,.137],
  prop_ice_dragon:['companions',10,1.066,.028,.168],
  prop_mo_qilin:['companions',2,1.044,-.021,.034],
  prop_xiaotian_hound:['companions',3,1.04,-.028,.024],
  prop_xiaotian_hound_awakened:['companions',3,1.04,-.028,.024],
  prop_pagoda_tower:['companions',5,1.188],
  prop_samadhi_lotus:['companions',11],
  prop_guardian_seal:['tablets',13],
  prop_talisman_seal:['tablets',14],
  prop_apricot_banner:['tablets',23],
  prop_array_sword:['tablets',16],
  prop_array_bagua:['tablets',17],
  prop_array_liangyi:['tablets',18],
  prop_array_five_elem:['tablets',19],
  prop_array_jiuqu:['tablets',20],
  prop_five_stones:['tablets',19],
  prop_stone_red:['tablets',24],
  prop_stone_gold:['tablets',25],
  prop_stone_jade:['tablets',26],
  prop_stone_azure:['tablets',27],
  prop_stone_violet:['tablets',28],
};

export const tabletKeys = [
  'art_spirit_breath','art_shift_formation','art_aegis_bell','art_golden_elixir',
  'art_break_array','art_battle_drum','art_weak_curse','art_divine_focus',
  'guard_jinguang','guard_dinghai','guard_qimen','guard_qingxin',
  'guard_tishen','guardian_seal','talisman_seal','edict',
  'array_zhuxian','array_bagua','array_liangyi','array_wuxing','array_jiuqu',
  'doors','lion','apricot_banner',
] as const;

export function tabletIndex(id:string) {
  // The original bell keeps its save key, but the new art uses the red stone.
  if(id==='art_aegis_bell')return ceremonialIcons.prop_stone_red![1];
  return (tabletKeys as readonly string[]).indexOf(id);
}
tabletKeys.forEach(id=>{
  if(/^(art_|array_|guard_)/.test(id))ceremonialIcons['prop_scroll_'+id]=['tablets',tabletIndex(id)];
});
