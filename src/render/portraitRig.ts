/**
 * Bind-pose landmarks in source pixels (192 × 224), independent of the card
 * rail, the crop in the UI and the size of the projected actor. Each edition
 * is painted from a different angle. Do not mirror the initial pose for it.
 */
type Head = [eyeLineX:number, eyeLineY:number, radius:number];
type Joint = [x:number, y:number, rx:number, ry:number, travelX:number, travelY:number];
type Brace = [x:number, y:number, endX:number, endY:number];
type Lamp = [x:number, y:number, radius:number, kind:keyof typeof light];

const light = {
  sun:[1,.64,.15], pearl:[.64,1,.91], sea:[.16,.84,1], jade:[.36,1,.56],
  ember:[1,.28,.067], storm:[.59,.59,1], lotus:[1,.34,.57], void:[.86,.35,1],
} as const;

// The first joint trails the skull (plume, veil or mane). The second
// belongs to the body, accessory or something afloat in the hand. A brace
// keeps both ends of a weapon and the fingers holding it on one rigid line.
function bind(head:Head, cycle:number, plume:Joint, train:Joint, lamp:Lamp, brace?:Brace) {
  return { head, cycle, plume, train, lamp, brace };
}
export const portraits:Record<string,ReturnType<typeof bind>> = {
  hongjun: bind([92,72,46],5.96,[29,94,39,53,-1.7,3.4],[148,122,55,41,1.8,-3.5],[161,182,38,'sun']),
  hongjun_awakened: bind([126,56,43],6.31,[42,64,54,54,-3.6,-5.8],[155,124,36,48,3.4,2.1],[117,169,42,'void']),
  xifang: bind([136,44,34],5.61,[91,102,19,36,1.2,2.3],[171,79,24,60,2.3,-2.7],[55,166,31,'sun']),
  xifang_awakened: bind([145,52,34],6.14,[25,113,38,44,-2.4,2.6],[171,113,27,51,-1.8,3.4],[84,190,49,'sun']),
  donghuang: bind([116,91,40],4.64,[30,114,48,45,-3.1,4.2],[167,187,40,40,1.7,-1.8],[68,201,31,'sun']),
  donghuang_awakened: bind([113,88,42],4.29,[39,109,55,39,-3.7,-4.4],[165,191,41,42,1.4,-1.2],[123,201,40,'sun']),
  yuhuang: bind([103,74,39],5.89,[21,54,21,43,-1.1,1.1],[118,155,26,43,1.5,-2.2],[155,177,28,'jade'],[135,220,166,143]),
  yuhuang_awakened: bind([104,58,38],5.24,[24,55,29,38,1.3,1.3],[163,127,50,31,2.1,-3.8],[136,182,36,'jade'],[149,212,132,154]),
  kunpeng: bind([72,96,40],4.93,[134,75,49,44,2.9,-3.9],[152,135,55,40,1.6,-3.3],[95,172,24,'pearl']),
  kunpeng_awakened: bind([89,118,39],4.52,[30,92,49,38,-2.7,-5.2],[124,33,54,30,-2.7,3.8],[144,46,15,'sun']),
  luohou: bind([81,81,45],4.37,[157,88,54,47,-2.6,-4.7],[54,109,32,47,2.8,-1.5],[64,51,25,'void'],[6,156,30,24]),
  luohou_awakened: bind([96,81,47],4.92,[32,103,46,50,-2.7,4.9],[159,98,49,45,2.5,-4.2],[96,205,39,'ember']),
  pangu: bind([152,62,44],4.9,[99,33,54,52,-2.1,3.5],[165,115,38,31,1.3,1.9],[49,57,41,'jade'],[48,78,143,212]),
  nuwa: bind([103,79,43],5.2,[19,91,32,65,3.7,.5],[156,105,32,38,.8,-2.5],[157,105,32,'pearl']),
  fuxi: bind([102,85,35],5.8,[156,96,41,33,2.4,-3.5],[71,183,48,24,-.6,1.1],[139,147,19,'jade'],[5,194,188,205]),
  xingtian: bind([96,103,66],3.38,[133,25,52,36,-4.4,3.8],[45,189,52,41,-2.9,1.8],[95,104,45,'ember'],[35,32,5,154]),
  hou_yi: bind([110,86,37],3.85,[44,26,56,44,-2.4,4.2],[27,83,44,36,1.1,3.5],[165,110,31,'sun'],[62,128,191,107]),
  baize: bind([131,72,49],4.74,[44,101,57,64,-1.2,3.8],[143,195,38,32,3.1,.7],[143,178,29,'jade']),
  ao_bing: bind([130,80,43],4.6,[32,92,61,64,.6,-5.2],[44,48,47,31,1.2,2.7],[145,70,20,'sea'],[86,220,190,130]),
  laojun: bind([118,61,48],4.98,[32,66,43,62,1.1,-3.2],[147,151,34,53,4.5,1],[66,140,27,'sun'],[66,138,128,222]),
  yuanshi: bind([128,66,42],5.5,[34,96,47,62,1.5,-4],[137,139,38,57,2.9,-.8],[55,134,26,'jade'],[49,129,132,221]),
  nezha: bind([136,88,42],3.03,[34,39,59,51,2.2,5.4],[171,134,30,31,-1,-4.2],[157,209,39,'ember'],[6,190,183,218]),
  yang_jian: bind([104,76,43],4.2,[155,59,52,51,2.8,-3.9],[58,114,42,44,-2.1,2.6],[104,64,21,'sun'],[30,14,34,221]),
  jiang_ziya: bind([89,66,38],5.13,[144,105,35,50,2.6,-2],[86,137,35,50,-3.6,.7],[14,88,16,'ember'],[12,12,82,222]),
  guanyin: bind([84,92,40],5.92,[161,82,38,61,2.4,3.5],[25,147,32,34,-2.1,2.4],[28,195,25,'pearl']),
  leizhenzi: bind([129,79,42],3.22,[59,36,61,65,2.7,5.4],[23,86,42,46,3.7,-4.3],[141,58,27,'sea'],[23,221,187,128]),
  tongtian: bind([146,76,39],4.71,[42,104,63,70,-1.9,-5.3],[139,135,33,40,2.9,1.5],[90,196,25,'jade'],[53,221,190,136]),
  yunxiao: bind([106,77,41],5.36,[28,86,36,55,3.8,1.4],[157,114,39,27,-.6,-3.7],[157,113,36,'sun']),
  zhao_gongming: bind([104,58,43],4.05,[55,113,51,54,-2.3,4.1],[102,138,55,43,2.3,-3.2],[104,139,44,'sea']),
  shen_gongbao: bind([125,92,40],4.39,[61,24,38,36,-1.6,2.8],[87,135,33,50,3.1,1.4],[96,31,22,'void'],[135,122,129,189]),
  wen_zhong: bind([128,76,45],4.3,[51,88,42,41,-1.2,3.2],[117,126,38,41,1.8,1.1],[133,63,24,'sun'],[173,56,178,221]),
  sun_wukong: bind([64,73,44],3.42,[133,41,69,46,4.2,-4.2],[154,114,62,44,-1.7,5.6],[70,69,22,'ember'],[12,223,190,153]),
  zhu_bajie: bind([96,83,52],3.76,[28,115,47,44,1,3.9],[162,96,36,53,-1.5,3.2],[82,46,25,'sun'],[130,9,178,222]),
  sha_wujing: bind([119,84,39],4.18,[37,43,49,55,-1.2,5.4],[116,132,30,41,-2.8,1.4],[161,36,44,'sea'],[180,50,144,221]),
  hong_haier: bind([132,97,41],2.96,[52,47,66,62,1.7,5.5],[34,110,44,46,3,-3.6],[142,87,18,'ember'],[4,193,190,215]),
  tieshan: bind([121,84,40],4.66,[37,93,37,41,4.7,.9],[157,157,59,61,1.8,-1.3],[61,39,32,'lotus'],[115,218,189,111]),
  niu_mowang: bind([113,70,58],4.36,[48,106,49,39,-1.4,3.4],[128,115,33,30,1.8,.7],[144,160,32,'ember'],[14,112,130,222]),
  tang_sanzang: bind([83,74,43],6.22,[27,115,40,57,-3,3.7],[163,158,27,54,3.9,1.1],[152,54,37,'sun'],[155,7,116,222]),

  pangu_awakened: bind([139,48,42],5.18,[89,68,43,50,-2.7,-3.4],[138,116,42,40,3.1,1.5],[142,141,51,'ember'],[18,67,109,221]),
  nuwa_awakened: bind([97,77,41],5.44,[35,71,22,37,3.2,.3],[157,71,23,35,3.7,.5],[97,166,42,'pearl']),
  fuxi_awakened: bind([124,55,43],5.1,[35,78,72,53,-2.4,4.4],[151,104,37,30,3.2,-2.4],[136,171,42,'sun'],[129,130,129,220]),
  xingtian_awakened: bind([101,126,67],3.26,[128,43,48,63,5,3.8],[36,152,43,49,-1.5,3.1],[102,118,54,'sea'],[55,28,4,165]),
  hou_yi_awakened: bind([65,61,40],3.68,[142,46,62,53,2.1,-5.4],[66,138,56,38,-1.1,2.7],[73,35,31,'sun'],[89,222,190,130]),
  baize_awakened: bind([99,75,49],4.94,[27,88,46,50,-2.2,4.7],[163,96,43,44,2.4,-3.9],[99,53,26,'sea'],[27,150,164,150]),
  ao_bing_awakened: bind([127,62,42],4.67,[35,110,65,65,-1.8,6.4],[144,129,41,42,-2.6,2.8],[137,128,35,'sea']),
  laojun_awakened: bind([105,57,40],5.51,[42,101,58,46,-1.8,4.2],[99,134,47,53,4.4,1.1],[161,67,22,'ember'],[135,158,135,222]),
  yuanshi_awakened: bind([97,71,42],5.65,[37,72,28,43,1.3,2.1],[97,141,44,40,-1.7,1.4],[54,169,40,'void'],[111,175,181,155]),
  nezha_awakened: bind([98,82,39],3.35,[30,52,43,58,2.4,5.2],[164,54,39,67,-2.5,-4.6],[97,201,45,'lotus']),
  yang_jian_awakened: bind([121,76,42],4.05,[34,65,68,49,-2.7,4.9],[146,144,51,44,1,-1.8],[134,64,23,'sun']),
  jiang_ziya_awakened: bind([101,61,43],5.44,[42,99,46,44,-2.2,3.7],[118,117,35,52,2.9,1.4],[156,106,40,'sun'],[180,44,109,222]),
  guanyin_awakened: bind([99,72,43],6.34,[31,113,37,55,-2.3,-2.8],[163,126,41,44,2.1,2.9],[101,205,42,'lotus']),
  leizhenzi_awakened: bind([79,73,42],3.3,[141,42,52,58,2.8,-4.5],[26,75,42,65,-2.3,5.6],[95,71,39,'storm'],[183,122,130,223]),
  tongtian_awakened: bind([96,80,42],4.84,[36,58,34,59,-.6,2.9],[155,57,32,58,.6,-2.9],[96,31,29,'void']),
  yunxiao_awakened: bind([110,74,40],5.27,[36,70,58,62,-2.1,4.5],[151,131,39,47,-2.7,-3.6],[129,161,48,'sea'],[82,177,168,177]),
  zhao_gongming_awakened: bind([113,53,39],4.68,[46,103,51,50,-2.3,4.3],[136,109,39,53,3.4,-2.1],[80,157,39,'sun'],[164,13,185,222]),
  shen_gongbao_awakened: bind([110,62,38],4.31,[28,96,49,57,1.5,4.1],[153,60,30,36,-1.8,2.2],[148,142,36,'sea']),
  wen_zhong_awakened: bind([100,73,43],4.88,[32,84,39,33,-1.6,3.7],[101,145,36,42,-3.5,1.4],[101,58,30,'sun'],[23,162,143,222]),
  sun_wukong_awakened: bind([115,66,44],4.91,[36,66,51,57,-2.1,3.9],[157,156,36,51,1.7,2.1],[58,149,45,'jade'],[58,131,54,215]),
  zhu_bajie_awakened: bind([103,59,50],4.1,[25,80,39,38,2.6,3.4],[162,58,38,37,-1.7,-3.4],[125,189,37,'sun'],[73,177,181,175]),
  sha_wujing_awakened: bind([116,50,44],5.44,[23,82,43,60,-2.9,4.3],[86,158,27,35,2.7,.8],[144,125,37,'sun'],[147,134,147,221]),
  hong_haier_awakened: bind([124,80,41],3.93,[36,39,47,37,-1.8,4.7],[42,134,46,52,-3,3.6],[135,155,41,'lotus']),
  tieshan_awakened: bind([134,51,43],4.82,[47,90,26,48,4.2,.4],[111,108,19,47,2.8,.6],[142,179,42,'jade'],[116,211,184,143]),
  niu_mowang_awakened: bind([125,62,47],4.57,[37,79,45,48,-1.3,4.1],[139,103,36,33,2.4,1.5],[139,157,41,'sun'],[3,176,190,219]),
  tang_sanzang_awakened: bind([116,59,44],6.12,[61,86,21,28,1.9,.6],[152,140,34,32,2.8,-.8],[51,154,34,'sun'],[48,111,54,217]),

  boss_aobing: bind([50,89,42],3.31,[155,65,69,45,2.1,-6.1],[146,112,48,43,-2.5,4.7],[154,159,39,'sea'],[84,221,168,138]),
  boss_niumowang: bind([61,96,50],3.86,[151,34,61,44,-3.1,5.1],[31,37,35,55,2.5,-2.9],[113,33,33,'ember'],[9,221,190,150]),
  boss_lijing: bind([100,77,40],4.97,[152,27,46,44,-3.4,4.7],[35,82,42,57,.5,-2.1],[36,89,44,'sun']),
  boss_wenzhong: bind([74,77,42],4.12,[142,48,57,45,1.7,4.6],[149,92,46,39,1.5,-4.1],[69,61,22,'void'],[11,130,90,223]),
  boss_luohou: bind([86,65,40],5.16,[159,76,52,60,-1.6,-5.4],[58,133,31,38,.4,-2.7],[58,134,42,'void']),
  enemy_yaksha: bind([91,47,43],3.13,[33,44,49,55,-2.6,3.8],[169,187,35,54,-3.3,4.1],[152,94,25,'sea'],[99,211,181,17]),
  enemy_fire_demon: bind([118,56,45],3.65,[32,27,48,50,-1.9,4.7],[160,109,52,35,2.2,4.8],[99,49,24,'ember'],[55,204,188,142]),
  enemy_sky_guard: bind([93,72,39],4.66,[151,22,50,31,-3.4,4.8],[65,123,58,38,-2.2,2.4],[148,152,49,'sun'],[26,6,25,222]),
  enemy_fox_spirit: bind([97,85,41],4.9,[155,100,45,62,-.7,4.6],[28,84,29,42,3.2,-3.4],[30,90,32,'void']),
  enemy_thunder_warden: bind([82,81,40],3.51,[128,88,43,45,1.6,-4.5],[90,29,68,25,-2.2,1.9],[87,16,31,'storm'],[100,222,179,161]),
  enemy_chaos_fiend: bind([111,59,41],5.41,[165,85,63,60,-1.1,5.8],[34,116,31,42,1.2,-3.6],[34,116,40,'void']),
};

// Corners of the upper lid, left to right, followed by the depth of the
// aperture. Hidden far eyes, the third eye, meditating or smiling figures
// and empty sockets do not receive a simulated eyelid.
type Eye=[left:number,top:number,right:number,end:number,depth:number];
export const eyes:Record<string,[number,Eye,Eye?]> = {
  hongjun:[0xe09062,[77,70,95,69,3.8],[105,73,111,77,3.1]],
  hongjun_awakened:[0xe99069,[117,55,135,54,4.1]],
  xifang:[0xeb9062,[125,43,138,44,3.6],[145,44,151,46,2.8]],
  xifang_awakened:[0xf0956b,[134,50,150,52,3.8],[158,53,165,56,3]],
  donghuang:[0xea8963,[99,87,115,92,3.6],[128,94,134,96,2.9]],
  donghuang_awakened:[0xee9065,[97,84,112,88,3.6],[126,91,132,94,2.9]],
  yuhuang:[0xe19466,[85,70,104,74,3.5],[117,77,123,79,2.9]],
  yuhuang_awakened:[0xe19466,[87,56,103,59,3.6],[116,61,123,63,3]],
  kunpeng:[0xe78a7c,[52,97,61,101,3],[74,96,91,90,4.5]],
  kunpeng_awakened:[0xf19585,[74,113,90,118,4.6],[98,121,104,123,2.8]],
  luohou:[0xc1745d,[58,88,64,86,3.2],[74,80,90,74,4.1]],
  luohou_awakened:[0xd58a69,[75,81,92,79,3.7],[100,79,117,81,3.7]],
  pangu:[0xaa4e2a,[144,58,159,64,4.6]],
  pangu_awakened:[0x572f45,[120,45,131,47,4.6],[142,48,151,47,4.4]],
  sun_wukong:[0xda763c,[49,80,55,80,4],[68,72,78,65,4.8]],
  leizhenzi:[0x344c92,[122,72,140,80,12]],
  leizhenzi_awakened:[0x394e9d,[73,74,86,67,7]],
  wen_zhong:[0xea986f,[111,71,126,75,5.1],[139,80,147,81,3.1]],
  wen_zhong_awakened:[0xde7649,[80,70,93,73,3.5],[109,73,121,70,3.5]],
  niu_mowang:[0x39213d,[100.5,64,115,71,4.7],[136,77,143,76,3.2]],
  niu_mowang_awakened:[0xc19191,[102,54,117,61,6],[138,67,146,64,4]],
  nuwa:[0xffb389,[89,72,107,81,7],[114,86,118,80,3]],
  hou_yi:[0xf6946c,[96,85,114,86,3.4],[119,86,126,85,2.7]],
  enemy_fire_demon:[0xe38653,[108,51,122,57,4.1],[135,60,138,61,2]],
  enemy_chaos_fiend:[0xe69dbc,[94,57,112,59,3.6],[123,58,129,60,3]],
  baize:[0xf2d4c5,[115,67,142,75,7.8]],
  ao_bing:[0xf39978,[114,74,135,81,5.8],[145,85.5,156,87.5,4.9]],
  yuanshi:[0xf29973,[111,63,126,66,4]],
  nezha:[0xf69867,[110,88,136,90,5.7],[145,87,155,76,5.5]],
  yang_jian:[0xeb976a,[80,74,100,78,6.6],[110,78,129,74,6.6]],
  jiang_ziya:[0xe3996e,[68,65,78,63,3.2],[91,65,104,68,3.6]],
  guanyin:[0xf9ac8a,[63,98,74,96,4.2],[83,91,104,84,4.4]],
  tongtian:[0xe38c68,[138,71,155,79,5.2]],
  yunxiao:[0xf4ad89,[89,69,109,76,5.3],[118,80,125,82,3.3]],
  zhao_gongming:[0xc56546,[90,54,108,56,4],[117,55,124,54,3.6]],
  shen_gongbao:[0xe68766,[112,83,129,94,6.2],[139,100,144,102,3.9]],
  zhu_bajie:[0xef957e,[72,83,93,80,4.6],[114,74,125,73,3.1]],
  sha_wujing:[0xe68261,[105,78,122,84,6],[133,87,139,88,3.2]],
  hong_haier:[0xfaa377,[108,93,137,100,9.4],[147,102,162,90,6.5]],
  tieshan:[0xf48c79,[102,73,123,84,6],[131.5,89,140,91,4.2]],
  nuwa_awakened:[0xffab82,[75,73,92,76,5.7],[104,76,120,73,5.7]],
  fuxi_awakened:[0xe38c67,[111,54,124,56,3.6]],
  hou_yi_awakened:[0xe38357,[66,60,82,54,3.9]],
  baize_awakened:[0xcdcee9,[73,71,90,79,5.7],[106,79,124,71,5.7]],
  ao_bing_awakened:[0xf6a37e,[110,54,127,61,4.3],[137,64,144,68,3.3]],
  laojun_awakened:[0xe78f6d,[87,58,100,55,2.9],[111,55,120,56,2.6]],
  yuanshi_awakened:[0xe99367,[77,70,94,73,4.4],[105,73,120,70,4.4]],
  nezha_awakened:[0xf4a177,[76,79,95,83,6],[105,83,120,79,6]],
  yang_jian_awakened:[0xeb855e,[105,68,127,76,5.1],[133,79,140,77,3.8]],
  jiang_ziya_awakened:[0xe1966b,[82,61,97,60,3.1]],
  tongtian_awakened:[0xda865f,[80,79,94,81,3.3],[101,81,115,79,3.3]],
  yunxiao_awakened:[0xef9e86,[94,65,112,72,6.6],[120,77,131,80,4.4]],
  zhao_gongming_awakened:[0xc96447,[104,53,118,56,3.9]],
  shen_gongbao_awakened:[0xe08a73,[94,59,110,62,3.7],[122,64,127,62,3.1]],
  hong_haier_awakened:[0xf09668,[99,72,122,77,8.3],[135,84,147,86,7.8]],
  tieshan_awakened:[0xee8c73,[118,51,143,51,4]],
  tang_sanzang_awakened:[0xee986b,[92,51,112,58,4.5],[124,63,135,68,3.8]],
  boss_aobing:[0x9196dd,[37,96.3,43,94.8,3.8],[50,92,68,85,5.3]],
  boss_lijing:[0xd5754b,[101,77,116,71,4]],
  boss_luohou:[0xc17669,[72,69,78,70,3.1],[89,64,100,58,4.3]],
  enemy_sky_guard:[0xc47450,[72,69.5,82,71.8,3.1],[91,71,104,66,4]],
  enemy_fox_spirit:[0xe48383,[82,90,90,87,6.5],[101,80,119,71,4.9]],
};

// Single packed uniform update per performer. Poses are in local texels,
// so a cutout and a small cameo use the same joints. No frame history.
export const POSE_FLOATS = 15*4;
// Mark only the paintings with special lighting. The same
// character can carry a different weapon or hold it at a different angle.
const accents:Record<string,number> = {
  wen_zhong_awakened:1, boss_wenzhong:-1,
  hou_yi:2, enemy_fire_demon:3, enemy_chaos_fiend:4,
  nuwa:5, nuwa_awakened:5, yuanshi_awakened:5,
  yang_jian:6, yang_jian_awakened:6, shen_gongbao_awakened:6,
  tongtian_awakened:7, boss_luohou:8, nezha_awakened:9, hong_haier_awakened:9,
  guanyin_awakened:9, pangu_awakened:10, xingtian_awakened:10,
  guanyin:11, kunpeng:11,
};
const atRest=new Float32Array(POSE_FLOATS);
const matte:Record<string,Float32Array>=Object.create(null);
const seeds:Record<string,number> = {};
for(const id of Object.keys(portraits)) {
  let n=0;
  for(const c of id)n=(n*31+c.charCodeAt(0))%997;
  seeds[id]=n/997;
  if(accents[id]===11) {
    // Keep the jaw's material correction in static cards too. Head
    // radius stays zero, so posePoint and liveInk remain switched off.
    const pose=matte[id]=new Float32Array(POSE_FLOATS);
    const [x,y]=portraits[id].head;
    pose[0]=x;pose[1]=y;pose[42]=accents[id];
  }
}

export function stillPose(id:string):Float32Array {
  return matte[id]??atRest;
}

function ease(x:number) {
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
}
function lid(t:number) {
  return ease(t/.075)*(1-ease((t-.128)/.135));
}

export function poseAt(out:Float32Array,id:string,time:number,lookX=0,lookY=0,effort=0,hit=0):Float32Array {
  const rig=portraits[id];
  if(!rig)return out.fill(0);
  const {head,cycle,plume,train,lamp,brace}=rig;
  const s=seeds[id],tau=2*Math.PI;
  const phase=tau*(time/cycle+s);
  // Shorter inhale and a moment at the end of the exhale. The throat
  // follows the sternum. A second, slower nod breaks the breathing loop.
  const inhale=Math.sin(phase+.216*Math.sin(phase));
  const nod=Math.sin(.463*phase+.72*s);
  const breath=Math.sin(phase-.4+.17*Math.sin(phase));
  const swing=Math.sin(phase*.71+2*s);
  const tilt=.019*nod+.011*breath+.022*lookX;
  const wind=phase*(cycle*.294)+s*6;
  const rush=1.14+.29*Math.sin(phase*.42)+.46*effort;
  const follow=rush*(.72*Math.sin(wind-.56)+.28*Math.sin(1.84*wind+.83))-.85*effort;
  const fall=rush*(.79*Math.sin(wind*.79-1.16)+.21*Math.cos(1.76*wind))+.36*hit;
  const gaze=eyes[id];
  // Independent of the breathing loop. A brief second blink follows one
  // in four cycles. Everything stays deterministic when the clock pauses.
  const period=6.4+s*3.11;
  const clock=time+period*(.084+s*.827);
  const t=clock%period;
  const repeat=Math.floor(clock/period)%4===2 ? lid((t-.386)*1.23)*.87 : 0;
  const closure=Math.max((1-effort)*(lid(t)+repeat+lid(t-period*(.41+.13*s))),.68*hit);
  const blink=gaze?closure:0;
  out[0]=head[0];out[1]=head[1];out[2]=head[2];out[3]=blink;
  out[4]=1.32*swing+lookX*2.12;
  out[5]=-2.03*breath+.76*nod+lookY*1.4+2.28*hit-1.36*effort+.34*blink;
  out[6]=tilt-.014*effort+.023*hit;
  out[7]=inhale+effort*.9-.85*hit;
  for(let i=0;i<4;i++){
    out[8+i]=plume[i];
    out[12+i]=train[i];
    out[28+i]=brace?.[i]??0;
    out[32+i]=gaze?.[1][i]??0;
    out[36+i]=gaze?.[2]?.[i]??0;
  }
  out[16]=plume[4]*follow;out[17]=plume[5]*follow;
  out[18]=train[4]*fall;out[19]=train[5]*fall;
  out[20]=lamp[0];out[21]=lamp[1];out[22]=lamp[2];
  out[23]=.38+.36*Math.sin(phase*1.31+.4)+.14*inhale+.56*effort+.25*hit;
  const color=light[lamp[3]];
  out[24]=color[0];out[25]=color[1];out[26]=color[2];
  out[27]=((time/(2.8+s*2.41)+s)%1)*2.82-1.41;
  out[40]=gaze?.[1][4]??0;
  out[41]=gaze?.[2]?.[4]??0;
  out[42]=accents[id]??0;
  out[43]=Math.sin(phase*1.61);
  const tint=gaze?.[0]??0;
  out[44]=(tint>>16)/255;
  out[45]=((tint>>8)&255)/255;
  out[46]=(tint&255)/255;
  out[47]=effort;
  // The extremities lag the roots of the silk. Evaluate the quadrature
  // component analytically so pausing and seeking never depend on FPS.
  const plumeLag=.235*rush*(.72*Math.cos(wind-.56)+.28*Math.cos(1.84*wind+.83));
  const trainLag=.186*rush*(.79*Math.cos(wind*.79-1.16)-.21*Math.sin(1.76*wind));
  out[48]=plume[4]*plumeLag;out[49]=plume[5]*plumeLag;
  out[50]=train[4]*trainLag;out[51]=train[5]*trainLag;
  // Eyes settle before the head turns. The brow follows the lid with
  // less travel, and relaxes independently of the fabric.
  const focus=Math.sin(phase*.63+2*s);
  out[52]=(.46*focus+.54*lookX)*(1-blink);
  out[53]=(.21*nod+.29*lookY)*(1-blink);
  out[54]=.48*focus-.25*inhale+.58*blink+.7*effort;
  out[55]=Math.sin(phase*1.19-.83)*.39+.45*blink;
  // Jieyin smiles with his eyes closed. Give his head and beard their
  // own breathing rhythm without driving them from Zhunti's blink.
  const pair=id==='xifang'||id==='xifang_awakened';
  out[56]=pair?(id==='xifang'?62:50):0;
  out[57]=pair?(id==='xifang'?73:52):0;
  out[58]=pair?Math.cos(phase*.56+.9)*1.12:0;
  out[59]=pair?-Math.sin(phase*.83+1.73)*1.84+.36*nod:0;
  // A negative centre marks Xingtian's luminous chest sockets. Narrow
  // the fire itself rather than painting human eyelids across the mask.
  if(id==='xingtian'||id==='xingtian_awakened'){
    const blue=id==='xingtian_awakened';
    out[56]=blue?-103:-96;out[57]=blue?126:104;
    out[58]=blue?31:27;out[59]=closure;
  }
  return out;
}
