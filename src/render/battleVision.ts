import type { GlEngine } from './glEngine';
import { bearing, extend, span, WHITE } from './battleBrush';
import { smooth, type MotionFrame, type Point, type RGB } from './battleMotion';

// Slots in incarnations.webp, including the independent poses on the last row.
// The caster and the victim need not be on opposite teams (heals, intercepts).
export const incarnationOrder = [
  'sun_wukong','nezha','pangu','nuwa','yang_jian','tongtian',
  'hou_yi','boss_luohou','fuxi','laojun','yuanshi','xingtian',
  'baize','yunxiao','hong_haier','tieshan','zhao_gongming','guanyin',
  'niu_mowang','wen_zhong','tang_sanzang','ao_bing','jiang_ziya','leizhenzi',
  'shen_gongbao','zhu_bajie','sha_wujing','boss_aobing','boss_niumowang','boss_lijing',
  'boss_wenzhong','hongjun','luohou','xifang','donghuang','yuhuang','kunpeng',
] as const;
export const retinueOrder=[
  'enemy_yaksha','enemy_fire_demon','enemy_sky_guard',
  'enemy_fox_spirit','enemy_thunder_warden','enemy_chaos_fiend',
] as const;
export const poses = new Map<string,number>(incarnationOrder.map((id,i)=>[id,i]));
retinueOrder.forEach((id,i)=>poses.set(id,i+40));
const secondEdition = new Map<string,number>([
  'sun_wukong','nuwa','yang_jian','tongtian','fuxi','laojun','yuanshi','xingtian',
  'baize','yunxiao','hong_haier','tieshan','zhao_gongming','guanyin','niu_mowang',
  'wen_zhong','tang_sanzang','ao_bing','jiang_ziya','leizhenzi','shen_gongbao',
  'zhu_bajie','sha_wujing','hou_yi',
].map((id,i)=>[id,i]));

const celestials=['xifang','donghuang','yuhuang','kunpeng','guanyin'];
export function manifestation(id:string,awakened:boolean){
  const pair=celestials.indexOf(id);
  if(pair>=0)return {sheet:'celestials',pose:2*pair+Number(awakened)} as const;
  // The white bull, frost prince and ice-blue eagle were painted first.
  const reverse=id==='niu_mowang'||id==='ao_bing'||id==='leizhenzi';
  if(id==='hongjun'||id==='luohou')return {sheet:'zenith',pose:(id==='hongjun'?0:2)+Number(awakened)} as const;
  const retinue=poses.get(id)!-40;
  if(retinue>=0)return {sheet:'epiphanies',pose:retinue+24} as const;
  const other=awakened!==reverse?secondEdition.get(id):undefined;
  if(other!==undefined)return {sheet:'epiphanies',pose:other} as const;
  const pose=awakened&&id==='pangu'?31:awakened&&id==='nezha'?32:poses.get(id)!;
  return {sheet:'incarnations',pose} as const;
}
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

const armedCards = new Set(['sun_wukong','pangu','xingtian','hou_yi','nezha','zhu_bajie']);
export function hasTechnique(f:MotionFrame) {
  const {skillKind,deityId}=f.action.cast;
  return !f.reduced && skillKind==='exclusive' && poses.has(deityId)
    && !deityId.startsWith('enemy_') && !deityId.startsWith('boss_');
}

export function hasArmament(f:MotionFrame) {
  return !f.reduced && f.action.cast.skillKind==='exclusive' && armedCards.has(f.action.cast.deityId);
}

/** The weapon is already moving under the last 230 ms of the portrait.
 * Keep it translucent during that overlap, fully painted before release.
 * Never gate a second strike, a skipped title, or reduced-motion playback. */
export function revealCast(f:MotionFrame) {
  const a=f.action;
  if(!a.cutIn || a.index || f.reduced || a.time>=a.launchAt)return 1;
  return smooth((a.time-a.cutIn+.125)/Math.min(.345,a.launchAt-a.cutIn+.125));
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

type Gesture = 'raise'|'ride'|'pray'|'aim'|'command'|'reap'|'coil';
type Blocking = [style:Gesture, lean:number, altitude:number, reach:number, size:number];
// Staging in fractions of the figure. Set the centre of gravity, then
// carry the shoulders in the direction of the actual attack.
const blocking:Record<string,Blocking>={
  xifang:['pray',-.02,.036,.09,1.06],donghuang:['raise',-.08,.05,.15,1.04],
  yuhuang:['command',-.04,.06,.12,1.03],kunpeng:['ride',-.16,.092,.17,1.06],
  hongjun:['command',-.06,.057,.14,1.04],luohou:['coil',-.09,.041,.19,1.08],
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

/** World-space anchors for the spell sources. These map the original
 * grip and gesture landmarks without drawing the character a second time. */
export function apparitionPose(f:MotionFrame) {
  const a=f.action, id=a.cast.deityId;
  const [style,lean,altitude,,size]=blocking[id];
  const {age,rise,release}=invocation(f);
  const wide=!!f.arena?.split;
  const teamSide=f.home.x<f.width*.5?1:-1;
  const side=wide ? teamSide*(a.support?-1:1) : a.support?f.home.y>f.height*.5?1:-1:f.side;
  const unit=Math.min(f.width*(wide?.45:.91),f.height*(wide?.625:.414))*size;
  const draw=Math.sin(Math.PI*rise);
  // Ranged deities maintain their place in the scene while a spell
  // travels. Aim the working hand, giving each new hit just one accent.
  const casting=smooth((f.launch-.071)/.794);
  const gathered=a.index?1:casting;
  const beat=Math.sin(Math.PI*casting);
  const leanOut=a.support?-.056:style==='reap'?.172:style==='command'?.069:.037;
  const follow=a.support?.062:style==='ride'?.123:.041;
  const settle=1-.107*gathered-.109*f.recover;
  const w=unit*(.817+.183*rise)*settle*(wide?1:a.support?.799:.917);
  let x=f.width*(wide?.5-.106*side:.5)+unit*side*((1-rise)*-.116-.056*draw+
    (follow-(wide?.013:.075))*gathered+.028*beat);
  if(!wide&&a.support)x-=side*unit*(id==='sha_wujing'?.002:.087)*rise;
  const alt=wide?.494:a.support?f.home.y>f.height*.5?.361:.55:f.home.y>f.height*.5?.55:.418;
  const y=f.height*alt+unit*((1-rise)*.125-altitude*rise-.024*beat+.019*gathered);
  const turn=side*(lean*(.387+.613*rise)+leanOut*gathered+.033*beat);
  const anchor=(u:number,v:number)=>{
    const dx=side*(u-.5)*w, dy=(v-.5)*w;
    return {x:x+dx*Math.cos(turn)-dy*Math.sin(turn),y:y+dx*Math.sin(turn)+dy*Math.cos(turn)};
  };
  const {sheet,pose}=manifestation(id,a.awakened);
  return {sheet,pose,x,y,turn,w,side,style,anchor,age,rise,release};
}
