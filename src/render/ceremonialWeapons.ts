/** Hero-scale armoury. The physical weapon is still described by its original
 * pixel grid. Register the grip and edge there once, for both the flat sprite
 * and the perspective cut-in. An arbitrary texture box is never a contact. */
type Axis = [number, number, number, number];
type UV = [number, number, number, number];
type Size = [number, number];

export const armourySheets = ['pillars','axes','dawn','glaives','tempest','edicts','swords'] as const;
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
