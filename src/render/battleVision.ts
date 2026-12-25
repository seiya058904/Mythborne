import type { GlEngine } from './glEngine';
import { bearing, extend, span, WHITE } from './battleBrush';
import { mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';

// Slots in incarnations.webp, including the independent poses on the last row.
// The caster and the victim need not be on opposite teams (heals, intercepts).
export const incarnationOrder = [
  'sun_wukong','nezha','pangu','nuwa','yang_jian','tongtian',
  'hou_yi','boss_luohou','fuxi','laojun','yuanshi','xingtian',
  'baize','yunxiao','hong_haier','tieshan','zhao_gongming','guanyin',
  'niu_mowang','wen_zhong','tang_sanzang','ao_bing','jiang_ziya','leizhenzi',
  'shen_gongbao','zhu_bajie','sha_wujing','boss_aobing','boss_niumowang','boss_lijing',
  'boss_wenzhong',
] as const;
export const retinueOrder=[
  'enemy_yaksha','enemy_fire_demon','enemy_sky_guard',
  'enemy_fox_spirit','enemy_thunder_warden','enemy_chaos_fiend',
] as const;
export const poses = new Map<string,number>(incarnationOrder.map((id,i)=>[id,i]));
retinueOrder.forEach((id,i)=>poses.set(id,i+32));
const secondEdition = new Map<string,number>([
  'sun_wukong','nuwa','yang_jian','tongtian','fuxi','laojun','yuanshi','xingtian',
  'baize','yunxiao','hong_haier','tieshan','zhao_gongming','guanyin','niu_mowang',
  'wen_zhong','tang_sanzang','ao_bing','jiang_ziya','leizhenzi','shen_gongbao',
  'zhu_bajie','sha_wujing','hou_yi',
].map((id,i)=>[id,i]));

export function manifestation(id:string,awakened:boolean){
  // The white bull, frost prince and ice-blue eagle were painted first.
  const reverse=id==='niu_mowang'||id==='ao_bing'||id==='leizhenzi';
  const retinue=poses.get(id)!-32;
  if(retinue>=0)return {sheet:'epiphanies',pose:retinue+24} as const;
  const other=awakened!==reverse?secondEdition.get(id):undefined;
  if(other!==undefined)return {sheet:'epiphanies',pose:other} as const;
  const pose=awakened&&id==='pangu'?31:awakened&&id==='nezha'?32:poses.get(id)!;
  return {sheet:'incarnations',pose} as const;
}
export const panoramaSheets=['heavens','origins','immortality','abyss','firmament'] as const;
export const lightMaps = {
  gold:0, scarlet:1, frost:2, shock:3, fireLotus:4, splinters:5, fault:6, tide:7, void:8,
  bolt:9, heaven:10, blade:11, arrow:12, fire:13, rainbow:14, jade:15, wheel:16, nightLotus:17,
} as const;
export type LightMap = keyof typeof lightMaps;
const currents={gold:0,ice:1,storm:2,sea:3,prism:4,bolt:5,flame:6,jade:7,
  music:8,void:9,rock:10,swords:11} as const;
export type Current=keyof typeof currents;

/** Through is a point on the trail, not the Bezier control point. */
export function flow(gl:GlEngine,id:Current,from:Point,through:Point,tip:Point,
  width:number,opacity:number,phase:number,tint:RGB=WHITE) {
  if(opacity<.008||span(from,tip)<3)return;
  const dx=tip.x-from.x,dy=tip.y-from.y;
  const x=(through.x-(from.x+tip.x)*.5)*4/3;
  const y=(through.y-(from.y+tip.y)*.5)*4/3;
  const first={x:from.x+dx/3+x,y:from.y+dy/3+y};
  const last={x:tip.x-dx/3+x,y:tip.y-dy/3+y};
  gl.drawStroke('streaks',currents[id],from,first,last,tip,width,opacity,phase,tint);
}
const spirits = {
  fireDragon:0,seaDragon:1,qilin:2,hound:3,cranes:4,pagoda:5,
  blackLotus:6,phoenix:7,crystal:8,pearls:9,iceDragon:10,lotus:11,
} as const;

export function familiar(gl:GlEngine,key:keyof typeof spirits,p:Point,w:number,turn:number,alpha:number,
  tint:RGB=WHITE,glint=0) {
  gl.drawPlate('companions',spirits[key],p.x,p.y,w,Math.abs(w),turn,alpha,tint,glint*1.62-.14,.391);
}

export function lightMap(gl:GlEngine, id:LightMap, at:Point, w:number, h:number, turn:number,
  opacity:number, tint:RGB=WHITE, front=1) {
  gl.drawPlate('brushfire', lightMaps[id], at.x,at.y,w,h,turn,opacity,tint,front);
}

// Keep both points pinned when the camera pans or changes orientation. The
// bright head of an arrow/jet is 4% in from its right edge in the light map.
export function jet(gl:GlEngine, id:LightMap, from:Point, tip:Point, width:number,
  opacity:number, tint:RGB=WHITE) {
  const length=span(from,tip);
  if(length<4) return;
  const turn=bearing(from,tip);
  const center=extend(tip,turn,-length*.5);
  if(id==='bolt'||id==='blade'||id==='heaven')
    lightMap(gl,id,center,width,length/.92,turn-Math.PI/2,opacity,tint);
  else lightMap(gl,id,center,length/.92,width,turn,opacity,tint);
}

export function hasVision(f:MotionFrame) {
  return !f.reduced && f.action.cast.skillKind==='ultimate' && poses.has(f.action.cast.deityId);
}

const armedCards = new Set(['sun_wukong','pangu','xingtian','hou_yi','nezha']);
export function hasTechnique(f:MotionFrame) {
  const {skillKind,deityId}=f.action.cast;
  return !f.reduced && skillKind==='exclusive' && poses.has(deityId)
    && !deityId.startsWith('enemy_') && !deityId.startsWith('boss_');
}

export function hasArmament(f:MotionFrame) {
  return !f.reduced && f.action.cast.skillKind==='exclusive' && armedCards.has(f.action.cast.deityId);
}

/** Overlap title exit, the painted invocation, and the physical weapon.
 * The same calculation is used by the foreground pass and the card pass. */
export function invocation(f:MotionFrame) {
  const a=f.action;
  const age=a.time-a.windupAt;
  const rise=smooth(age/(a.firstContact-a.windupAt)*2.34);
  const release=a.index ? 1 : smooth((f.launch-.037)/.381);
  return {age,rise,release};
}

export function paintHeaven(gl:GlEngine,f:MotionFrame) {
  if(!hasVision(f))return;
  const a=f.action, id=a.cast.deityId;
  const i=poses.get(id);
  if(i===undefined)return;
  const {width:w,height:h}=f;
  const {age,rise,release}=invocation(f);
  const root=smooth(age/.31);
  const active=root*(1-f.recover);
  if(active<=.004)return;
  const crack=i===2, eclipse=i===7;
  const abyss=eclipse && (a.cast.bossPhase??1)>1;
  const fade=smooth((a.time-a.firstContact)/.38);
  const panorama=f.arena?.split;
  const zoom=1.02+.073*rise+(crack?.116:.034)*release+.028*Math.sin(age*1.32);
  const width=Math.max(w,h*(panorama?1.37:1.02))*zoom;
  const height=panorama?h*1.026:h*.834;
  const through=crack?fade*.44:eclipse?fade*.7:.46*release;
  const power=(1-through*.53)*(.77+.19*rise);
  const hue:RGB=eclipse?[.84,.74,1]:[.92,.901,.947];
  gl.drawPlate(abyss?'firmament':panoramaSheets[i>>3],abyss?6:i%8,w*.5+f.side*(width-w)*(.058-.13*release),
    height*(.53-.025*rise),width,height*1.104,0,active*power,hue,
    eclipse?1-.84*release:1, (crack?.7:.3)*Math.sin(release*Math.PI),age);
  if(abyss && release>0){
    // The red horizon collapses into the lotus. The eclipse persists
    // through the lance so the hit can land in the newly opened sky.
    const spread=1.281-.221*smooth(release);
    gl.drawPlate('firmament',7,w*.5,height*(.539-.039*release),
      width*spread,height*spread*1.081,0,active*release*.938,[.952,.814,1],
      .087+.741*fade,.531*Math.sin(release*Math.PI),age);
  }
}

type Gesture = 'raise'|'ride'|'pray'|'aim'|'command'|'reap'|'coil';
type Blocking = [style:Gesture, lean:number, altitude:number, reach:number, size:number];
// Staging in fractions of the figure. Set the centre of gravity, then
// carry the shoulders in the direction of the actual attack.
const blocking:Record<string,Blocking>={
  sun_wukong:['raise',-.16,.085,.38,1.03], nezha:['ride',-.105,.071,.414,.984],
  pangu:['raise',-.159,.067,.239,1.12], nuwa:['pray',.041,.096,.018,1.027],
  yang_jian:['aim',-.11,.027,.29,1], tongtian:['command',-.083,.063,.142,1.078],
  hou_yi:['aim',-.065,.025,.079,1.01], boss_luohou:['coil',-.03,.067,.113,1.072],
  fuxi:['command',-.073,.023,.087,.971], laojun:['pray',-.042,.034,.018,.968],
  yuanshi:['raise',-.13,.074,.158,.969], xingtian:['reap',-.21,.036,.346,.983],
  baize:['ride',-.154,.086,.32,1.061], yunxiao:['coil',-.069,.09,.082,1.025],
  hong_haier:['coil',-.095,.05,.219,.969], tieshan:['reap',-.246,.068,.297,1],
  zhao_gongming:['ride',-.086,.039,.247,1.056], guanyin:['pray',.036,.074,0,.962],
  niu_mowang:['ride',.145,-.024,.397,1.07], wen_zhong:['reap',-.147,.027,.298,1.02],
  tang_sanzang:['pray',.021,.047,.012,.941], ao_bing:['aim',-.081,.046,.414,1.09],
  jiang_ziya:['command',-.077,.031,.136,.98], leizhenzi:['ride',-.221,.134,.37,1.05],
  shen_gongbao:['ride',-.049,.061,.107,1.02], zhu_bajie:['reap',-.177,.023,.321,1],
  sha_wujing:['reap',.14,.016,.18,1.013], boss_aobing:['command',-.115,.089,.164,1.03],
  boss_niumowang:['ride',-.156,.012,.32,1.146], boss_lijing:['command',-.062,.046,.144,1],
  boss_wenzhong:['reap',-.127,.041,.234,1.045],
  enemy_yaksha:['aim',-.112,.053,.294,.93],enemy_fire_demon:['reap',-.196,.022,.228,.961],
  enemy_sky_guard:['raise',-.146,.039,.211,.916],enemy_fox_spirit:['pray',.018,.089,.014,.908],
  enemy_thunder_warden:['command',-.131,.042,.174,.944],enemy_chaos_fiend:['coil',-.046,.109,.106,.941],
};

/** A single rigid source transform for eyes, fingers and weapons.
 * In a stacked arena the apparition rises in the gap between the ranks. */
export interface MatchPose {body:Point; w:number; turn:number}

export function apparitionPose(f:MotionFrame, match?:MatchPose) {
  const a=f.action, id=a.cast.deityId;
  const [style,lean,altitude,reach,size]=blocking[id];
  const {age,rise,release}=invocation(f);
  const wide=!!f.arena?.split;
  const teamSide=f.home.x<f.width*.5?1:-1;
  const side=wide ? teamSide*(a.support?-1:1) : a.support?f.home.y>f.height*.5?1:-1:f.side;
  const unit=Math.min(f.width*(wide?.45:.91),f.height*(wide?.625:.414))*size;
  const draw=Math.sin(Math.PI*rise), push=smooth(release);
  const scale=.857+.143*rise+.063*push;
  let w=unit*scale;
  let x=f.width*(wide?.5-.083*side:.5)+side*unit*((1-rise)*-.166-.054*draw+reach*push);
  let y=f.height*(wide?.468:.465)+unit*((1-rise)*.189-altitude*rise+
    (style==='raise'?.247:style==='ride'?.106:style==='pray'?-.057:.043)*push);
  let turn=side*(lean*(.41+.59*rise)+(style==='raise'?.684:style==='reap'?.431:style==='pray'?-.027:.15)*push);
  if(match){
    const step=.57*rise+.43*smooth(release*1.72);
    x=mix(x,match.body.x,step);
    y=mix(y,match.body.y,step*.845);
    w=mix(w,match.w,.813*smooth(release*1.6));
    turn=mix(turn,match.turn,step*.664);
    if(!wide) {
      w=Math.min(f.width*.887,w);
      const inset=w*.548;
      x=Math.min(f.width-inset,Math.max(inset,x));
    }
  }else{
    // Ranged deities maintain their place in the scene while a spell
    // travels. Aim the working hand, giving each new hit just one accent.
    const casting=smooth((f.launch-.071)/.794);
    const gathered=a.index?1:casting;
    const beat=Math.sin(Math.PI*casting);
    const leanOut=a.support?-.056:style==='reap'?.172:style==='command'?.069:.037;
    const follow=a.support?.062:style==='ride'?.123:.041;
    const settle=1-.107*gathered-.109*f.recover;
    w=unit*(.817+.183*rise)*settle*(wide?1:a.support?.799:.917);
    x=f.width*(wide?.5-.106*side:.5)+unit*side*((1-rise)*-.116-.056*draw+
      (follow-(wide?.013:.075))*gathered+.028*beat);
    if(!wide&&a.support)x-=side*unit*(id==='sha_wujing'?.002:.087)*rise;
    const alt=wide?.494:a.support?f.home.y>f.height*.5?.361:.55:f.home.y>f.height*.5?.55:.418;
    y=f.height*alt+unit*((1-rise)*.125-altitude*rise-.024*beat+.019*gathered);
    turn=side*(lean*(.387+.613*rise)+leanOut*gathered+.033*beat);
  }
  const anchor=(u:number,v:number)=>{
    const dx=side*(u-.5)*w, dy=(v-.5)*w;
    return {x:x+dx*Math.cos(turn)-dy*Math.sin(turn),y:y+dx*Math.sin(turn)+dy*Math.cos(turn)};
  };
  const {sheet,pose}=manifestation(id,a.awakened);
  return {sheet,pose,x,y,turn,w,side,style,anchor,age,rise,release};
}

/** Character-specific light anchored to the actual hand, blade or petal.
 * It precedes the gameplay stroke. No play state is inferred from the art. */
export function drawApparition(gl:GlEngine,f:MotionFrame,match?:MatchPose) {
  if(!hasVision(f))return;
  const a=f.action, id=a.cast.deityId;
  const {sheet,pose,x,y,turn,w,side,anchor,age,rise,release}=apparitionPose(f,match);
  const alpha=smooth(age/.26)*(match?1-smooth((release-.598)/.114):1)*f.fade;
  if(alpha<=.006)return;
  const glow=alpha*rise*(match?1:1-.384*release);
  const spark=(key:LightMap,u:number,v:number,r:number,k:number,angle=0,depth=r,tint:RGB=WHITE)=>{
    lightMap(gl,key,anchor(u,v),side*r*w,w*depth,turn+side*angle,k*glow,tint);
  };
  const arc=Math.sin(Math.PI*release);
  // Large silhouette effects stay behind the face.
  switch(id){
    case 'nuwa':
      spark('rainbow',.37,.45,1.47,.536,-.365,.591);
      spark('jade',.454,.78,1.307,.612,0,.684);break;
    case 'nezha':
      for (const dir of [-1,1])spark('wheel',.484+dir*.24,.798,.422+.161*rise,.87,dir*age*4.7);
      spark('fireLotus',.48,.807,1.134,.83,0,.588);break;
    case 'boss_luohou':
      spark('void',.501,.413,1.595-.28*rise,.89,-1.3*age);
      spark('nightLotus',.51,.66,1.473,.98,0,.92);break;
    case 'pangu':case 'xingtian':
      spark('fault',.5,.88,1.65,.881,.046,.41);
      spark('splinters',.546,.209,1.41,.59,-age*.27);break;
    case 'tang_sanzang':case 'guanyin':case 'jiang_ziya':
      spark('heaven',.483,.409,.927,.95,0,1.51);break;
    case 'ao_bing':case 'boss_aobing':case 'yunxiao':case 'sha_wujing':case 'enemy_yaksha':
      spark('tide',.35,.573,1.538,.83,-.261*rise,.937);break;
    case 'leizhenzi':case 'wen_zhong':case 'boss_wenzhong':case 'enemy_thunder_warden':
      for(const dir of [-1,1])spark('bolt',.51+dir*.34,.35,.78,.86,dir*(.63+.05*rise),1.379);break;
    case 'hong_haier':case 'boss_niumowang':case 'enemy_fire_demon':
      spark('fireLotus',.47,.547,1.52,.838,0,1.105);break;
  }
  gl.drawPlate(sheet,pose,x,y,w*side,w,turn,alpha,WHITE,
    smooth(age/.495),.212*rise+.71*arc,age);
  const focus=.68+.32*Math.sin(age*7.1);
  const aw=a.awakened;
  switch(id){
    case 'sun_wukong':
      if(aw){
        spark('jade',.907,.385,.429,.828,-.357);
        spark('gold',.261,.397,.334,focus,-1.506,.731);
        break;
      }
      spark('gold',.418,.164,.389,.61,-1.364,.821);
      spark('splinters',.921,.249,.262+arc*.332,focus);break;
    case 'nezha':
      if(pose===32)spark('wheel',.1,.372,.222,.93,age*5);
      spark('fire',.842,pose===32?.368:.181,.368,.94,-.504,.183);break;
    case 'pangu':
      spark('gold',.813,.19,.436,1,-.163-.16*rise,.408);
      spark('splinters',.933,.214,.193+.18*rise,focus);break;
    case 'nuwa':
      spark('splinters',aw?.875:.897,aw?.244:.185,.242,.42,age*.61);break;
    case 'yang_jian':
      spark('splinters',aw?.612:.452,aw?.325:.33,.127+.12*rise,focus);
      spark('frost',aw?.867:.833,aw?.452:.211,.336,.75,aw?-.237:-1.086);break;
    case 'tongtian':spark('splinters',.952,.297,.254,focus);break;
    case 'hou_yi':
      spark('arrow',.644,.37,.769,.941,-.071,.336);
      spark('splinters',.748,.299,.315,focus);break;
    case 'boss_luohou':
      spark('void',.839,.345,.186+.351*rise,.996,-age*2.7);
      spark('nightLotus',.508,.821,1.067,.572,0,.51);break;
    case 'fuxi':spark('rainbow',.598,.498,.839,.641,-.129,.26);break;
    case 'laojun':spark('fire',aw?.837:.826,aw?.227:.385,aw?.173:.361,.8,-1.83,.283);break;
    case 'yuanshi':spark('bolt',aw?.898:.766,aw?.218:.339,.539,.782,-.453,.925);break;
    case 'xingtian':spark(aw?'frost':'scarlet',.741,.552,.556,.811,turn);break;
    case 'baize':spark('jade',.416,.763,1.094,.797,-.074,.427);break;
    case 'yunxiao':spark('tide',.839,aw?.318:.622,-.485,.749,-.268,.626);break;
    case 'hong_haier':spark('fire',aw?.741:.697,.319,.591,.822,-.18,.416);break;
    case 'tieshan':spark('jade',.763,aw?.669:.417,.789,.582,-.141+rise*.23,.396);break;
    case 'zhao_gongming':spark('splinters',.881,.223,.497,focus,age*.52);break;
    case 'guanyin':spark('jade',aw?.898:.706,aw?.321:.494,.458,.88,-.426,.247);break;
    case 'niu_mowang':spark('scarlet',aw?.712:.283,.757,.341,.939,.317,.541);break;
    case 'wen_zhong':spark('bolt',aw?.762:.874,aw?.243:.521,.446,.71,-.312,.626);break;
    case 'tang_sanzang':spark('splinters',aw?.799:.743,aw?.421:.223,.521,focus,age*.613);break;
    case 'ao_bing':spark('frost',.864,aw?.316:.114,.281,.824,-.56);break;
    case 'jiang_ziya':spark('gold',.432,.145,.241,.887,-1.21,.497);break;
    case 'leizhenzi':spark('bolt',.861,aw?.67:.801,.418,.932,-.861,.859);break;
    case 'shen_gongbao':spark('void',.784,.312,.372,.91,age*2.28);break;
    case 'zhu_bajie':spark('tide',.741,.731,.693,.781,0,.421);break;
    case 'sha_wujing':spark('gold',aw?.283:.839,aw?.19:.379,.382,.884,-.06);break;
    case 'boss_aobing':spark('frost',.764,.233,.537,.697,-.95);break;
    case 'boss_niumowang':spark('fire',.215,.337,-.665,.832,-.585,.356);break;
    case 'boss_lijing':spark('heaven',.868,.245,.41,.856,0,.619);break;
    case 'boss_wenzhong':spark('bolt',.829,.387,.417,.776,-.613,.636);break;
  }
}
