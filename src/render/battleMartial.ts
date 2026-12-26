import { Brush, GOLD, INK, IVORY, WHITE, add, bearing, extend, span, weapon } from './battleBrush';
import { clamp, lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { diagonalAxe } from './battleTitans';
import { flow, hasArmament, invocation, jet, lightMap, type Current, type LightMap } from './battleVision';
import type { GlEngine } from './glEngine';

type Stroke = 'staff' | 'axe' | 'eye' | 'pike' | 'mace' | 'rake' | 'silk' | 'bow' | 'wheels';
type Weapon = [move:Stroke, prop:string, edge:Current, glint:LightMap];
const weapons: Record<string,Weapon> = {
  sun_wukong:['staff','prop_jingu_bang','gold','gold'],
  xingtian:['axe','prop_xingtian_axe','flame','scarlet'],
  yang_jian:['eye','prop_third_eye','bolt','frost'],
  ao_bing:['pike','prop_dragon_lance','ice','frost'],
  niu_mowang:['mace','prop_iron_staff','rock','gold'],
  boss_niumowang:['mace','prop_iron_staff','flame','scarlet'],
  zhu_bajie:['rake','prop_bajie_rake','sea','tide'],
  nezha:['silk','prop_fire_spear','flame','scarlet'],
  hou_yi:['bow','prop_houyi_bow','gold','gold'],
  enemy_yaksha:['pike','prop_tri_glaive','sea','frost'],
  enemy_fire_demon:['mace','prop_sword_zhuxian','flame','scarlet'],
  enemy_sky_guard:['pike','prop_dragon_lance','gold','gold'],
};
const wheels:Weapon=['wheels','prop_wind_fire_wheel','flame','wheel'];

export function martialActor(f:MotionFrame) {
  const {skillKind,deityId}=f.action.cast;
  if(f.reduced || (skillKind!=='ultimate' && !hasArmament(f)))return;
  return skillKind==='exclusive'&&deityId==='nezha'?wheels:weapons[deityId];
}

const between=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const blue:RGB=[.412,.838,1];
const jade:RGB=[.45,1,.864];

function stage(f:MotionFrame) {
  const {width,height,home,arena}=f;
  const wide=arena?.split??width>height*1.25;
  const side=wide?home.x<width*.5?1:-1:f.side;
  const vertical=home.y>height*.5?-1:1;
  const w=Math.min(width*(wide?.446:.812),height*(wide?.711:.431))*(hasArmament(f)?.847:1);
  const center={x:width*(wide?.5-side*.112:.5),y:height*(wide?.448:.449-vertical*.072)};
  const {age,rise}=invocation(f);
  return {wide,side,vertical,w,center,age,rise};
}

// Axes, spears and the rake have a fixed cutting length. Wukong alone
// draws the staff back on the return stroke and calls out a longer pillar
// on the last blow. Keep the body of the shaft independent of its reach.
export function martialPose(f:MotionFrame,k=f.launch) {
  const a=f.action,id=a.cast.deityId;
  const [move,prop,edge,glint]=martialActor(f)!;
  const {wide,side,vertical,w,center,rise,age}=stage(f);
  const staff=move==='staff', axe=move==='axe', thrust=move==='silk'||move==='pike';
  const follow=!!a.index,final=staff&&follow&&a.last,reverse=staff&&follow&&!final&&a.index%2===1;
  const elapsed=a.time-a.contactAt;
  const recover=a.phase==='recovery'?smooth((elapsed-.092)/.351):0;
  const weight=follow?smooth(k/.419):rise;
  const cast=follow?clamp((k-.413)/.587):clamp((k-(thrust?.341:.277))/(thrust?.659:.723));
  const drive=cast**(thrust?1.873:2.514);
  const backswing=weight*(1-drive);
  const ready=follow?Math.sin(Math.PI*k):1-drive;
  const advance=follow?(a.index-1+smooth(k))/Math.max(1,a.hits.length-1):0;
  // A two-card column has an empty centre. Seat the actual spear in a
  // card, then let the fire or frost carried by it reach the other one.
  // In portrait the blade can pass through both in a single thrust.
  const direction=wide?1:vertical;
  const lead=a.volley&&thrust&&f.receivers.length
    ?f.receivers.reduce((p,q)=>direction*(q.y-p.y)>0?q:p)
    :f.target;
  const aim=a.previousPoint?lerpPoint(a.previousPoint,lead,smooth(k)):lead;

  // Describe the angle in caster space. Starting from the centre of the
  // opposing half keeps it continuous when the target jumps to another lane.
  const heading=wide?side>0?0:Math.PI:vertical*Math.PI*.5;
  const face=wide?side:-side*vertical;
  const key=wide?aim.y/f.height-.46:side*(aim.x/f.width-.5);
  const strike=heading+face*(key*(wide?.733:1.046)+(thrust?.042:.33));
  const draw=axe?1.79:staff?reverse?-.725:final?1.971:1.469:thrust?.511:move==='rake'?-.81:1.413;
  const arc=wide?draw:thrust?.271:move==='rake'?-.394:reverse?-.513:.723;
  const suspension=Math.sin(age*4.67)*backswing;
  const angle=strike-face*(arc*backswing+.262*recover+(follow?0:.318*(1-rise))+.079*suspension);
  const length=w*(axe?.689:move==='rake'?.802:staff?.832:thrust?.871:.787);
  const reach=staff?length*(.955+.459*advance-.135*backswing-.104*recover):length;
  const hub=add(center,side*w*(wide?-.141*(1-rise):-.05*ready),
    w*((1-rise)*.134-.019*ready+.038*suspension));
  const resting=extend(hub,angle,reach*(axe?.316:.417));
  // Fit the full tail during the reveal. The final thrust can leave frame,
  // but its length must never change just to fit a short or narrow screen.
  const toTail=extend({x:0,y:0},angle,-reach*(thrust?1.21:1.16));
  const inset=(value:number,extent:number,min:number,max:number)=>{
    const lo=min-Math.min(0,extent),hi=max-Math.max(0,extent);
    return lo>hi?(lo+hi)*.5:between(value,lo,hi);
  };
  resting.x=inset(resting.x,toTail.x,.078*f.width,.922*f.width);
  resting.y=inset(resting.y,toTail.y,.137*f.height,.765*f.height);
  const tip=lerpPoint(resting,aim,1-(follow?backswing:1-drive));
  const flight=Math.sin(Math.PI*drive);
  tip.x+=w*side*(wide?.033:.114)*flight;
  tip.y+=w*(reverse?.116:move==='rake'?.061:-.142)*flight;
  if(recover) {
    tip.x-=side*w*(wide?.097:.033)*recover;
    tip.y-=w*(wide?.082:vertical*.112)*recover;
  }
  const pivot=extend(tip,angle,-reach);
  const rod=axe?diagonalAxe(pivot,angle,reach,false):
    staff?weapon(pivot,angle,reach,12/96,95/96):
    move==='silk'||id==='enemy_yaksha'?weapon(pivot,angle,reach,16/96,94/96):
    id==='enemy_fire_demon'?weapon(pivot,angle,reach,15/96,93/96):
    weapon(pivot,angle,reach,.1,(move==='pike'?94:93)/96);
  return {w,side,angle,rod,prop,move,edge,glint,advance,drive,backswing,center};
}
type Pose=ReturnType<typeof martialPose>;

// Fork on the final stroke. Each spark comes from the same leading edge
// and arrives on its own card on precisely the frame of the combat event.
export function strikeFront(f:MotionFrame,p:Pose) {
  if(!f.action.volley)return [p.rod.tip];
  const spread=smooth((p.drive-.179)/.821);
  return f.receivers.map(to=>lerpPoint(p.rod.tip,to,spread));
}

// The sky eye opens in place, gathers the lightning into its pupil, then
// burns a narrow core through the wider light. Gold corresponds to the
// ascended eye, silver-blue to the original one.
export function eyePose(f:MotionFrame) {
  const {wide,side,vertical,w,age,rise}=stage(f);
  const {action:a,width,height,launch:k}=f;
  const open=smooth((age-.053)/.537);
  const pulse=a.index?0:Math.sin(k*Math.PI);
  const diameter=w*(wide?.824:.842)*(.76+.24*rise+.106*pulse);
  const eye={
    x:width*(wide?.5-.179*side:.5)-w*(wide?.066*side*pulse:0),
    y:height*(wide?.44:.454-.132*vertical)+w*.083*(1-rise),
  };
  const release=a.index?k:clamp((k-.544)/.456);
  const tip=lerpPoint(a.previousPoint??eye,f.target,release**1.67);
  return {eye,w,tip,open,diameter,age,release};
}

function drawEye(b:Brush,alpha:number) {
  const f=b.frame,a=f.action,gl=b.gl;
  const {eye,w,tip,open,diameter:d,age,release}=eyePose(f);
  const time=a.time, hue=a.awakened?GOLD:blue;
  const shine=alpha*open;
  const turn=Math.sin(age*5.12)*.034;
  const h=d*(.127+.873*open);
  const center=add(eye,0,h*(a.awakened?.021:.046));
  const index=a.awakened?11:10;
  const beam=shine*(1-smooth((a.time-a.contactAt-.097)/.262));
  const focus=beam*(1-smooth(release));
  gl.beginFxBatch();
  b.quad(eye,d*1.89,d*1.41,INK,shine*.611,0,1,8,false);
  gl.flushFxBatch(time,false);
  gl.flushFxBatch(time,true);
  for(const dir of [-1,1]) {
    const at=add(eye,dir*d*.683,0);
    for(const sign of [-1,1]){
      const up=add(eye,dir*d*.267,sign*d*(.374+.039*Math.sin(5.13*age)));
      flow(gl,'bolt',at,up,eye,d*.116,focus*.914,sign*age*6.1,hue);
    }
  }
  gl.drawPlate('offerings',index,center.x,center.y,d,h,turn,alpha,WHITE,1,.23+release*.43,age);
  lightMap(gl,'splinters',eye,d*.289,d*.223,age,focus*(.48+.37*Math.sin(age*8.727)));
  if(release<=0)return;
  const radius=w*(.14+.183*release);
  jet(gl,'bolt',eye,tip,radius*1.613,beam*.881);
  jet(gl,'arrow',eye,tip,radius*.981,beam);
  flow(gl,'gold',eye,lerpPoint(eye,tip,.5),tip,w*.134,beam,time*9.431);
  lightMap(gl,'splinters',eye,d*.41,d*.327,turn,beam*release);
  lightMap(gl,'splinters',tip,radius,radius,turn,beam);
}

// Alternate the two wheels, keeping the outgoing one visible as it banks
// away. Their centres never jump when a shield falls or the victim changes.
export function wheelPose(f:MotionFrame) {
  const {side,vertical,wide,w,age,rise}=stage(f);
  const {action:a,width,height,launch:k}=f;
  const progress=a.index?1:smooth((k-.109)/.734);
  const x=width*(wide?.5+side*(-.111+.183*progress):.5);
  const y=height*(wide?.461:.453+vertical*(-.109+.097*progress));
  const spread=w*(.104+.187*rise-.083*progress);
  const diameter=w*(.444+.078*rise-.104*progress);
  const travel=a.index?k**1.421:clamp((k-.228)/.772)**1.847;
  const pair=[0,1].map(i=>{
    const sign=i===0?-1:1;
    const rotation=(wide?Math.PI*.5:0)+side*(.947*(1-rise)-.174+.214*Math.sin(age*5.13));
    const source=extend({x,y},rotation,spread*sign);
    const active=i===a.index%2;
    const goal=active?f.target:a.previousPoint??source;
    const t=active?travel:a.index?1-smooth(k/.883):0;
    const hub=lerpPoint(source,goal,t);
    const bend=w*(wide?.162:.124)*sign*Math.sin(Math.PI*t);
    hub.x+=wide?0:bend;
    hub.y+=wide?bend:0;
    const d=diameter*(1+.169*Math.sin(Math.PI*t)-.233*t);
    return {hub,d,source,spin:sign*age*(7.221+2.46*rise),sign,t,active};
  });
  return {pair,w,age};
}

function drawWheels(b:Brush,alpha:number) {
  const {pair,w,age}=wheelPose(b.frame);
  const {gl}=b;
  for(const {hub,d,source,spin,t,sign} of pair) {
    const hinge=add(lerpPoint(source,hub,.5),0,sign*w*.084);
    flow(gl,'flame',source,hinge,hub,d*.747,alpha,spin);
    const flare=extend(hub,spin+sign*.52,d*.377);
    const end=extend(hub,spin-sign*1.23,d*.559);
    flow(gl,'gold',end,extend(hub,spin-sign*.463,d*.531),flare,d*.223,alpha,age*4);
    b.sprite('prop_wind_fire_wheel',add(hub,0,d*.061),d*1.023,spin,alpha*.714,false,false,INK);
    b.sprite('prop_wind_fire_wheel',hub,d,spin,alpha);
    lightMap(gl,'wheel',hub,d*1.528,d*1.528,spin,alpha*(.62+.333*t));
  }
  gl.drawProps(b.sprites);
}

// The silk reaches the column ahead of the spear. Only the final tongue of
// flame traverses the gap between the shaft and both bound targets.
function binding(b:Brush,p:Pose,alpha:number) {
  const {w,side,rod,angle}=p;
  const f=b.frame,gl=b.gl,time=f.action.time;
  const fly=smooth((f.launch-.137)/.577);
  const wind=1-fly;
  const anchor=lerpPoint(rod.pivot,rod.tip,.69);
  const half=Math.min(f.width*.392,w*.581);
  const hub=lerpPoint(extend(anchor,angle,-w*.193),f.target,fly);
  const high=between(hub.y-w*(.327+.073*Math.cos(time*6.73)),f.height*.176,f.height*.567);
  const left=between(hub.x-side*half*.159,half*.961,f.width-half*.961);
  const knot={x:left,y:high};
  const start=add(knot,-side*half*.694,w*.087*Math.sin(time*5.17));
  const next=add(knot,knot.x-start.x,knot.y-start.y);
  const ring=add(hub,side*half*(.763-.874*fly),w*(.173*Math.sin(time*6.59)-.073));
  ring.x=between(ring.x,f.width*.146,f.width*.854);
  const width=w*.134;
  // Join the two silk cubics with a shared tangent. The trailing loop
  // closes up on the shaft when the individual bindings take its place.
  const slack=alpha*(1-.869*smooth((fly-.746)/.254));
  const corner=add(knot,-side*half*1.36,w*(.451+.166*Math.sin(time*6.11)));
  const fold=add(next,side*half*.356,w*(.056+.192*Math.cos(time*7.44)));
  gl.drawStroke('brocade',0,anchor,corner,start,lerpPoint(knot,next,.058),width,slack,time*7.33,WHITE);
  gl.drawStroke('brocade',0,lerpPoint(knot,start,.058),next,fold,ring,width,slack,time*7.33,WHITE);
  b.sprite('prop_universe_ring',ring,w*(.213+.196*wind),time*3.755,alpha*wind);
  const targets=f.action.volley?f.receivers:[f.target];
  const coil=smooth((f.launch-.47)/.379);
  const silk=alpha*coil*(1-.87*smooth((f.launch-.897)/.103));
  const size=(f.arena?.unitW??w*.32)*.763;
  for(const at of targets) {
    const spread=size*(1.181-.267*coil);
    const left=add(at,-spread,size*.339);
    const right=add(at,spread,-size*.339);
    const bow=size*(.619+.127*Math.sin(time*7.139));
    const overlap=bow*.086;
    gl.drawStroke('brocade',1,add(right,0,overlap),add(right,-size*.187,-bow),add(left,-size*.121,-bow),add(left,0,overlap),
      size*.317,silk,time*8.121,WHITE);
    gl.drawStroke('brocade',1,add(left,0,-overlap),add(left,size*.121,bow),add(right,size*.187,bow),add(right,0,-overlap),
      size*.317,silk,time*8.121,WHITE);
  }
}

function wake(b:Brush,p:Pose,alpha:number) {
  const {rod,w,move,edge,glint,angle}=p;
  const {frame:f,gl}=b,a=f.action;
  const time=a.time;
  const glow=alpha*(1-smooth((time-a.contactAt-.072)/.218));
  const sweep=move==='staff'||move==='axe';
  const step=sweep?.348:.286;
  const shade=a.awakened&&move==='staff'?jade:glint==='frost'?blue:WHITE;
  if(f.launch>.02) {
    const from=martialPose(f,Math.max(0,f.launch-step)).rod.tip;
    const mid=martialPose(f,Math.max(0,f.launch-.476*step)).rod.tip;
    const opacity=glow*smooth((span(from,mid)+span(mid,rod.tip))/(w*.439));
    flow(gl,edge,from,mid,rod.tip,w*(sweep?.431:.245),opacity,time*5.71);
    lightMap(gl,glint,extend(rod.tip,angle,-w*.159),w*.641,w*(sweep?.947:.659),angle,opacity*(a.volley?.54:1),shade);
  }
  if(a.volley) {
    const tips=strikeFront(f,p);
    for(const tip of tips) {
      const distance=span(rod.tip,tip);
      if(distance<3)continue;
      const fade=glow*smooth((p.drive-.179)/.676);
      const through=extend(lerpPoint(rod.tip,tip,.5),bearing(rod.tip,tip)+Math.PI*.5,distance*.158);
      flow(gl,edge,rod.tip,through,tip,w*.143,fade,time*5.328);
      lightMap(gl,glint,tip,w*.189,w*.244,angle,fade*.764,shade);
    }
  }
}

function drawWeapon(b:Brush,p:Pose,alpha:number,resist:number) {
  const {w,rod,side,angle,move,prop,center,advance,backswing}=p;
  const {frame:f,gl}=b,a=f.action;
  const {age,rise}=invocation(f);
  const card=hasArmament(f);
  const charge=backswing*alpha;
  const edge=lerpPoint(rod.pivot,rod.tip,move==='axe'?.69:.87);
  const place=lerpPoint(rod.pivot,rod.tip,move==='axe'?.601:.442);
  gl.beginFxBatch();
  b.quad(place,w*1.791,w*.949,INK,alpha*.73,angle,1,14,false);
  if(move!=='axe')b.crest(place,w*.828,a.technique.color,charge*(move==='staff'?.698:.443));
  gl.flushFxBatch(a.time,false);
  gl.flushFxBatch(a.time,true);

  if(move==='silk')binding(b,p,alpha);
  if(move==='axe') {
    const shield=add(center,-side*w*(f.arena?.split?.253:.144),-w*.031);
    const d=w*(.528+.197*rise);
    lightMap(gl,'scarlet',shield,d*1.41,d*1.527,-.26,charge);
    b.sprite('prop_xingtian_shield',shield,d,-side*(1-rise)*.713,charge);
  }
  if(move==='staff'&&card) {
    for(const sign of [-1,1]){
      const spacing=w*sign*(.226+.046*Math.sin(5.11*age));
      const fan=extend(rod.tip,angle+Math.PI*.5,spacing*backswing);
      const turn=angle+.214*sign*backswing;
      const clone=weapon(extend(fan,turn,-w*.666),turn,w*.666,12/96,95/96);
      b.sprite(prop,clone.center,clone.width,turn,charge*.839);
      const echo=b.sprites.at(-1);
      if(echo)echo.h=w*.129;
      lightMap(gl,'splinters',fan,w*.344,w*.239,turn,charge);
    }
  }
  const flame=move==='pike'||move==='rake'?'tide':move==='silk'?'fire':move==='axe'?'fault':'gold';
  lightMap(gl,flame,edge,w*.737,w*.578,angle,charge*.846);
  wake(b,p,alpha);
  const lift=w*(.028+.029*backswing);
  const draw=(at:Point,tint:RGB,opacity:number)=>{
    b.sprite(prop,at,rod.width,rod.angle,opacity,false,false,tint);
    const blade=b.sprites.at(-1);
    if(!blade)return;
    if(move==='staff')blade.h=w*.193*(1+.511*advance);
    if(move==='silk')blade.h*=.63;
  };
  // The reaction clock fades the attacker out during a transformation.
  // Leave the staff pressed against the ward, then blend the same shaft
  // back into its returning stroke. No second tip, landing or stored pose.
  const held=resist?extend(rod.center,angle,-w*.086*resist):rod.center;
  if(resist>.01){
    const stop=extend(rod.tip,angle,-w*.086*resist);
    const radius=w*(.146+.186*resist);
    lightMap(gl,'gold',stop,radius,radius*.78,angle,.47*resist);
  }
  draw(add(held,-side*lift*.48,lift),INK,alpha*.552);
  draw(held,WHITE,alpha+.62*resist);
  gl.drawProps(b.sprites);
  lightMap(gl,'splinters',edge,w*.296,w*.164,angle,alpha*(.549+.371*Math.sin(age*8.19)));
}

// Both nocks and the central riser are registered in the original bow art.
export function archerPose(f:MotionFrame) {
  const {action:a,launch:k}=f;
  const {side,wide,vertical,w,age,rise,center:home}=stage(f);
  const target=a.scenery(f.target);
  const loose=a.index?1:smooth((k-.222)*6.2);
  const kick=Math.sin(loose*Math.PI);
  const angle=bearing(home,target);
  const d=w*(.716+.114*rise);
  const center=extend(home,angle,w*(.077*rise-.073*kick));
  const grip=extend(center,angle,d*24/64);
  const limb=extend(center,angle,-d*14/64);
  const nocks=[-1,1].map(sign=>extend(limb,angle+sign*Math.PI*.5,d*29/64));
  const draw=w*(.093+.217*rise);
  const tail=extend(limb,angle,-draw);
  const oscillation=a.index||k<.238?0:.054*Math.sin((k-.238)*50)*(1-k)**2;
  const string=extend(lerpPoint(tail,limb,loose),angle,oscillation*w);
  const sky=add(center,wide?side*w*.281:0,wide?-.061*w:vertical*w*.143);
  return {sky,w,side,age,grip,angle,center,nocks,string,d,tail,loose};
}

/** Keep each nock on the drawing string. After release, each arrow
 * retains its own impact or in-flight position, including an early kill. */
export function volleyPose(f:MotionFrame, pose=archerPose(f)) {
  const {action:a,launch:k}=f;
  const {w,angle,tail:origin,string}=pose;
  const departure=.222;
  const split=a.hits.findIndex(hit=>hit.targetUid!==a.hits[0]?.targetUid);
  const pierced=a.piercedPoint;
  const step=a.index-(pierced?split:0);
  const first=a.scenery(f.target);
  const count=Math.max(1,Math.min(3,split<0?a.hits.length:Math.max(split,a.hits.length-split)));
  const progress=step+(a.index?k:clamp((k-departure)/(1-departure)));
  const volley=[];
  for(let i=count-1;i>=0;i--){
    const dir=i===0?0:i===1?-1:1;
    const rotation=angle+dir*.148;
    const shaft=Math.min(.826*w,span(origin,first)*.847);
    const start=extend(origin,rotation,shaft*85/96);
    const path=(from:Point,initial:number,end:Point,scale:number,t:number)=>{
      const travel=clamp(t/(i+1))**1.161;
      const destination=bearing(from,end);
      const diff=Math.atan2(Math.sin(destination-initial),Math.cos(destination-initial));
      const theta=initial+diff*smooth(travel*1.218);
      const shift=dir*Math.sin(travel*Math.PI)*w*scale;
      const tip=extend(lerpPoint(from,end,travel),destination+Math.PI*.5,shift);
      return {tip,theta,travel};
    };
    // At the boundary between targets, the previous impact is also the
    // new origin. Aim at the target currently drawn, including its recoil.
    const leg=path(start,rotation,pierced??f.target,.179,pierced?split:progress);
    const flight=pierced?path(leg.tip,leg.theta,f.target,.258,progress):leg;
    const length=shaft*(1-(pierced?.331*smooth(flight.travel):0));
    const theta=flight.theta;
    const stringPull=a.index?0:1-smooth((k-departure)/.159);
    const nock=extend(flight.tip,theta,-length*85/96);
    const tail=lerpPoint(nock,string,stringPull);
    const tip=extend(tail,theta,length*85/96);
    const opacity=i<step?1-smooth((progress-i-1)*1.375):1;
    volley.push({index:i,step,theta,length,tip,tail,opacity,travel:flight.travel,
      center:extend(tip,theta,-length*45/96)});
  }
  return volley;
}

function drawArcher(gl:GlEngine,f:MotionFrame,alpha:number){
  const a=f.action;
  const pose=archerPose(f);
  const {sky,w,side,age,grip,angle,center,nocks,string,d,loose}=pose;
  const b=new Brush(gl,f);
  if (hasArmament(f)) {
    const burn=alpha*(1-smooth(loose));
    lightMap(gl,'wheel',grip,w*.58,w*.58,age*5,burn);
    lightMap(gl,'splinters',string,w*.31,w*.31,-age,burn);
  } else for(let i=0;i<9;i++){
    const t=smooth((age-.046*i)/.336);
    const fall=a.index?1:smooth((a.time-a.launchAt+.175-.042*i)/.377);
    const q=extend(sky,angle+(i-4)*.553,w*(.329+.109*t));
    const sun=lerpPoint(q,grip,fall);
    const r=w*(.071+.145*t)*(1-.412*fall);
    const glow=alpha*t*(1-fall);
    lightMap(gl,'wheel',sun,r*1.34,r*1.34,(i%2?-1:1)*age,glow);
    gl.drawPlate('offerings',8,sun.x,sun.y,side*r*.764,r*.764,side*.18*Math.sin(age*5.17+i),glow,WHITE,1,.31,age);
  }
  gl.beginFxBatch();
  for(const nock of nocks) {
    b.quad(lerpPoint(nock,string,.5),span(nock,string)+1,Math.max(1.4,w*.0087),
      IVORY,alpha,bearing(nock,string),22,0,false);
  }
  b.sprite('prop_houyi_bow',add(center,0,d*.048),d,angle,alpha*.55,false,false,INK);
  b.sprite('prop_houyi_bow',center,d,angle,alpha);
  for(const arrow of volleyPose(f,pose)){
    const {tip,tail,theta,length,opacity,travel,center}=arrow;
    const light=alpha*opacity;
    if(hasArmament(f)&&travel>0) {
      const wake=extend(tail,theta,-.87*length*travel);
      const mid=lerpPoint(wake,tip,.51);
      for(const dir of [-1,1]){
        const path=extend(mid,theta+dir*Math.PI*.5,length*.133*Math.sin(travel*5.78));
        flow(gl,dir===1?'gold':'flame',wake,path,tip,length*.214,light*travel,a.time*11.6);
      }
    }
    jet(gl,'arrow',extend(tail,theta,-length*.56*travel),tip,length*.372,light*(.186+.845*travel));
    b.sprite('prop_sun_arrow',center,length,theta,light);
  }
  gl.flushFxBatch(a.time,false);
  gl.flushFxBatch(a.time,true);
  gl.drawProps(b.sprites);
}

export function drawMartial(gl:GlEngine,f:MotionFrame,alpha:number) {
  const actor=martialActor(f);
  if(!actor)return;
  const a=f.action;
  const resist=actor[0]==='staff' && (a.phase==='between'&&a.impactPoint ||
    a.phase==='approach'&&a.previousPoint) ? 1-f.fade : 0;
  if(alpha<.006 && resist<.01)return;
  const b=new Brush(gl,f);
  switch(actor[0]){
    case 'eye':return drawEye(b,alpha);
    case 'wheels':return drawWheels(b,alpha);
    case 'bow':return drawArcher(gl,f,alpha);
    default:return drawWeapon(b,martialPose(f),alpha,resist);
  }
}
