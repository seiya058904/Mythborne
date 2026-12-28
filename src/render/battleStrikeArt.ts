import { add, bearing, extend, span, WHITE } from './battleBrush';
import { meleePose } from './battleActionFx';
import { sunBowPose } from './battleHouyi';
import { trinityPose } from './battleNezha';
import { shoulder } from './battleSpellFx';
import { swordPose } from './battleSwords';
import { cudgelPose } from './battleWukong';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { hasTechnique, hasVision, jet, lightMap, type LightMap } from './battleVision';
import type { GlEngine } from './glEngine';

function landing(gl:GlEngine,f:MotionFrame,unit:number,age:number) {
  const {action:a,target:p,side}=f;
  // A single pressure ring recedes through the boss's reaction. Stop as
  // soon as the next backswing starts, even if it has a different target.
  if(a.cast.deityId==='sun_wukong' && a.strong && a.phase==='between' && age>.1 && age<1.18) {
    const drift=smooth((age-.1)/1.08);
    lightMap(gl,'shock',add(p,0,unit*.39),unit*(1.87+drift*2.17),unit*(.66+drift),
      0,.48*(1-f.fade)*(1-drift));
  }
  // Never paint the crater or splitting shield before the engine's hit.
  if(a.phase==='approach'||age<0||age>.623)return;
  const heavy=a.cast.skillKind==='ultimate', end=a.last&&heavy;
  const t=smooth(age/(end?.51:.308)),k=1-t;
  const solid=['sun_wukong','ao_bing','niu_mowang','boss_niumowang','xingtian','nezha'].includes(a.cast.deityId);
  const d=unit*(end?2.48:heavy?1.734:a.strong?1.216:.688)*(solid?.72:1);
  const foot=add(p,0,unit*.39);
  const {delivery,color}=a.technique;
  const id=a.cast.deityId;
  const strength=a.strong?1:.59;
  if (a.support) {
    for(const r of f.receivers){
      const at=add(r,0,.31*unit);
      lightMap(gl,id==='nuwa'||id==='guanyin'?'jade':'heaven',at,unit*(1+t),unit*1.284,0,k*(heavy?.48:.864)*strength);
    }
    return;
  }
  const angle=bearing(f.home,p);
  if(delivery==='avatar'||delivery==='cleave'||['niu_mowang','boss_niumowang','boss_lijing'].includes(id)){
    const crack=smooth((age+.037)/.152);
    lightMap(gl,'fault',foot,d*(.63+crack),d*(.18+.67*crack),side*.04,k);
    if(!solid)lightMap(gl,'shock',foot,d*(.692+1.152*t),d*(.29+.628*t),0,k);
    if(end&&!solid){
      const upper=add(p,0,-.138*d);
      lightMap(gl,'heaven',upper,d*(.296+.47*t),d*1.83,0,.783*k);
    }
  }else if(id==='nezha'||id==='hong_haier'){
    lightMap(gl,'fireLotus',p,d*(.71+.62*t),d*(.672+.56*t),0,k*strength);
  }else if(id==='boss_luohou'||id==='shen_gongbao'){
    lightMap(gl,'nightLotus',p,d*(.739+.56*t),d*(.77+.33*t),0,k);
  }else if(delivery==='bolt'||delivery==='eye'){
    lightMap(gl,'bolt',add(p,0,-d*.42),d*(.623+.48*t),d*1.051,side*.111,k);
  }else if(delivery==='water'||id==='ao_bing'){
    lightMap(gl,'tide',p,side*d*(.77+.36*t),d*(.653+.33*t),0,k);
  }else if(delivery==='blade'||delivery==='arrow'){
    lightMap(gl,delivery==='arrow'?'gold':'frost',p,d*.93,d*(.851+.158*t),angle-1.27,k*.91);
  }
  const flash=d*(.49+.49*smooth(age/.144));
  lightMap(gl,'splinters',p,flash,flash*.843,angle+side*a.index*.73,k*strength*(solid?.54:1),
    heavy&&!solid?WHITE:color);
}

/** Direct the light from the same grip, tip and launch sample that move
 * the prop. A deflected blow starts at the previous victim, not the slot. */
export function drawStrikeArt(gl:GlEngine,f:MotionFrame,handoff:number) {
  const {action:a,launch:k,windup,fade,side,sweepTarget:p}=f;
  const {delivery,color}=a.technique;
  const id=a.cast.deityId, ultimate=a.cast.skillKind==='ultimate';
  const age=a.time-a.contactAt;
  const unit=f.arena?.unitH??128*f.scale;
  if(windup<.001)return;
  if(handoff<=.001)return;
  if(a.phase!=='approach' && !a.support && !a.strikesUnit())return;
  landing(gl,f,unit,age);
  if(hasVision(f)||hasTechnique(f))return;
  const trail=smooth((k-.091)/.448)*(1-smooth(age/.221));
  const alpha=handoff*windup*fade*(ultimate?1:a.strong?.744:.42);
  const d=unit*(ultimate?a.last?2.128:1.675:a.strong?1.42:.934);
  if(alpha<=.008)return;
  const light=(key:LightMap,point:Point,w:number,h:number,angle:number,power=1,tint:RGB=WHITE)=>
    lightMap(gl,key,point,d*w,d*h,angle,alpha*power,tint);
  if(delivery==='avatar'||delivery==='trinity'||a.close&&delivery!=='shield'){
    const rod=delivery==='avatar'?cudgelPose(f,k):delivery==='trinity'?trinityPose(f,k):meleePose(f,k);
    const angle=bearing(rod.pivot,rod.tip);
    const edge=extend(rod.tip,angle,-Math.min(d*.238,span(rod.pivot,rod.tip)*.324));
    const blade=id==='nezha'||id==='xingtian'||id==='boss_niumowang'?'scarlet':
      id==='yang_jian'||id==='ao_bing'||id==='sha_wujing'?'frost':'gold';
    light(blade,edge,.88,1.133,angle,trail*.93);
    if(delivery==='avatar' && a.index && !a.last){
      const s=smooth(k*4)*(1-smooth((k-.44)/.31));
      const copy=add(rod.pivot,-side*d*.587,-d*.192);
      gl.drawPlate('incarnations',33,copy.x,copy.y,side*d,d,side*-.17,alpha*s*.938,WHITE,1,.68,k);
    }
    if(a.strong&&delivery==='cleave') {
      const sky=add(rod.tip,0,-d*.54);
      light('heaven',sky,.45,1.379,0,trail*.655);
    }
    if (delivery==='thrust'||delivery==='trinity')
      jet(gl,blade==='scarlet'?'fire':'arrow',rod.pivot,rod.tip,d*.352,trail*alpha,color);
  }else if(delivery==='hound'){
    if(!a.index){
      const center=lerpPoint(f.home,p,.345*k);
      gl.drawPlate('incarnations',34,center.x,center.y,d*side,d,0,alpha*.818*(1-smooth(k)),WHITE,windup,.38,k);
    }
  }else if(delivery==='arrow'){
    const bow=sunBowPose(f);
    for(const s of bow.shafts){
      const tail=extend(s.tip,s.angle,-s.w*(.54+1.5*s.flight));
      jet(gl,'arrow',tail,s.tip,s.w*.535,alpha*s.alpha*.927);
    }
  }else if(delivery==='blade'){
    const sword=swordPose(f,shoulder(f),a.index%(a.strong?4:1));
    light('blade',sword.center,.531,1.144,sword.angle-Math.PI/2,.871);
    jet(gl,'arrow',sword.origin,sword.tip,d*.31,alpha*trail,[.457,.548,1]);
  }else if(delivery==='void'){
    const c={x:f.width*.5,y:f.height*.423};
    light('void',c,1.63,1.63,-a.time*1.551,.881);
    light('nightLotus',add(c,0,d*.219),1.358,1.047,0,.892);
    jet(gl,'fire',c,p,d*.327,alpha*trail,[.782,.311,1]);
  }else if(a.support){
    const source=shoulder(f,31);
    for(const [i,r] of f.receivers.entries()){
      const flight=smooth(k*(1.47-.078*i));
      const end=lerpPoint(source,r,flight);
      end.y-=Math.sin(flight*Math.PI)*unit*.577;
      if(id==='nuwa')jet(gl,'rainbow',source,end,unit*.737,alpha*.82);
      else light('jade',end,.498,.498,side*.248,.637*flight);
    }
  }else if(delivery==='bolt'){
    const height=Math.max(unit,p.y-f.height*.085);
    lightMap(gl,'bolt',add(p,0,-height*.495),d*.673,height*1.032,0,alpha*trail);
  }else if(a.strong){
    const from=a.previousPoint??shoulder(f);
    const end=lerpPoint(from,p,smooth(k));
    const angle=bearing(from,p);
    const key=delivery==='water'?'tide':delivery==='fire'?'fireLotus':delivery==='wind'?'jade':
      delivery==='music'?'rainbow':delivery==='mirror'?'frost':'gold';
    light(key,end,.827,.684,angle,trail*.918);
  }
}
