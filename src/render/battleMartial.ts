import { Brush, GOLD, IVORY, RED, WHITE, add, bearing, extend, span, weapon, type WeaponPose } from './battleBrush';
import { clamp, lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { avatarJoint, diagonalAxe } from './battleTitans';
import { flow, hasArmament, invocation, jet, lightMap, type LightMap } from './battleVision';
import type { GlEngine } from './glEngine';
import { strikeJoints } from './strikeJoints';

type Stroke = 'staff' | 'axe' | 'glaive' | 'pike' | 'mace' | 'rake' | 'lance' | 'bow';
type Actor = [cell:number, move:Stroke, prop:string, size:number, light:LightMap, sweep:number];

// Shift the axe head, forearm and mass of the torso independently. Each weapon
// has a real cutting pixel and a grip point in the same coordinate system as
// the inventory sprite. The torso never scales with the weapon's extension.
const actors: Record<string,Actor> = {
  sun_wukong: [0,'staff','prop_jingu_bang',1,'gold',1.71],
  pangu: [1,'axe','prop_pangu_axe',1.107,'gold',1.427],
  xingtian: [3,'axe','prop_xingtian_axe',.987,'scarlet',1.24],
  yang_jian: [4,'glaive','prop_tri_glaive',.956,'frost',1.95],
  ao_bing: [5,'pike','prop_dragon_lance',.981,'frost',.39],
  niu_mowang: [6,'mace','prop_iron_staff',1.05,'gold',1.17],
  boss_niumowang: [7,'mace','prop_iron_staff',1.094,'scarlet',1.617],
  zhu_bajie: [8,'rake','prop_bajie_rake',.98,'gold',-1.038],
  nezha: [9,'lance','prop_fire_spear',.934,'scarlet',.45],
  hou_yi: [10,'bow','prop_houyi_bow',1.018,'gold',0],
  enemy_yaksha: [19,'pike','prop_tri_glaive',.912,'frost',.627],
  enemy_fire_demon: [22,'mace','prop_sword_zhuxian',1.16,'scarlet',1.379],
  enemy_sky_guard: [23,'pike','prop_dragon_lance',1.157,'gold',.822],
};

const strikeEditions:Record<string,[number,number]>={
  sun_wukong:[0,12],pangu:[1,2],xingtian:[3,13],yang_jian:[4,14],
  ao_bing:[15,5],niu_mowang:[16,6],zhu_bajie:[8,17],nezha:[9,18],
  hou_yi:[10,20],
};

export function martialActor(f:MotionFrame) {
  return f.action.cast.skillKind==='ultimate' && !f.reduced || hasArmament(f) ? actors[f.action.cast.deityId] : undefined;
}

export function lever(cell:number,body:Point,w:number,side:number,turn:number,flex:number) {
  const [ex,ey,gx,gy,top]=strikeJoints[cell];
  const elbow=avatarJoint(body,w,turn,side,360,360,ex,ey);
  const armTurn=turn+side*flex;
  const forearm=avatarJoint(elbow,w,armTurn,side,360,360,180+270-ex,180+top+90-ey);
  const grip=avatarJoint(elbow,w,armTurn,side,360,360,180+gx-ex,180+gy-ey);
  return {elbow,forearm,armTurn,grip};
}

const between=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const blue:RGB=[.412,.838,1];
const jade:RGB=[.45,1,.864];

// Silhouette measured relative to the true grip and cutting edge in axes.png.
// A screen edge can catch either horn while the contact pixel is still safe.
function axeOutline(x:number,y:number,edgeX:number,edgeY:number,points:number[][]) {
  const u=edgeX-x,v=edgeY-y,mag=u*u+v*v;
  return points.map(([a,b])=>[((a-x)*u+(b-y)*v)/mag,((b-y)*u-(a-x)*v)/mag]);
}
export const axeHeads = {
  pangu:axeOutline(132,705,885,292,[[374,260],[544,58],[617,19],[771,9],[867,139],
    [887,291],[856,417],[772,536],[642,635],[499,688],[343,633]]),
  xingtian:axeOutline(1009,699,1768,284,[[1238,303],[1294,172],[1493,4],[1654,7],
    [1753,142],[1768,284],[1722,453],[1514,644],[1342,688],[1204,631]]),
};

/** At each collision (and the start of the following backswing) torque
 * returns to zero. The camera, the weapon and the victim share the pose.
 * Side remains fixed through a retarget. Weapon reach is solved last. */
export function martialPose(f:MotionFrame,k=f.launch) {
  const {action:a,width,height,home,arena}=f;
  const id=a.cast.deityId;
  const [index,move,prop,size,light,sweep]=actors[id];
  const wide=arena?.split??width>height*1.25;
  const card=hasArmament(f);
  const side=wide?home.x<width*.5?1:-1:f.side;
  const up=!wide&&home.y>height*.5;
  const back=!!a.index && !a.last && a.index%2===1;
  const heavy=move==='axe'||move==='mace'||move==='staff';
  const lance=move==='lance'||move==='pike';
  const finish=a.last&&a.index>0;
  const follow=a.index>0;
  const turnBack=finish&&move==='staff';
  const power=turnBack?1.29:back?.72:follow&&move==='axe'?.395:1;
  const collect=follow ? Math.sin(k*Math.PI) : 1-smooth((k-.21)/.79);
  // The last sample is exactly one, even when 1 - .43 rounds above .57.
  const torque=follow ? k<.43?smooth(k/.43):1-clamp((k-.43)/.57)**2.24 : 1-clamp((k-.24)/.76)**2.627;
  const sign=back?-1:1;
  const {age,rise}=invocation(f);
  const draw=torque*power*sign;
  const leap=follow?collect:Math.sin(smooth((k-.191)/.809)*Math.PI);
  const progress=follow?a.index-1+smooth(k):0;
  const advance=progress/Math.max(1,a.hits.length-1);
  const end=a.phase==='recovery'?smooth((age+a.windupAt-a.contactAt)/.416):0;
  const p=a.previousPoint?lerpPoint(a.previousPoint,f.target,smooth(k)):f.target;
  const unit=Math.min(width*(wide?.348:.632),height*(wide?.518:.347))*size*(card?(wide?.767:.815):1);
  const w=unit*(.924+.076*rise+.072*advance+(turnBack?.066:.023)*leap-.067*end);
  const scale=1-end*.68;
  const stride=card?!wide?.098:lance?.345:.218:lance?.236:move==='staff'?.143:.118;
  const rx=wide ? width*(.5-side*(card?.088:.124))+(p.x-width*(.5+side*.255))*.311 :
    width*.5-w*(card?.045:.155)*side+(p.x-width*.5)*.124;
  const inset=card&&!wide?w*.534+width*.097:w*(wide?.454:move==='lance'||move==='axe'?.607:.552);
  const x=between(rx-side*w*(stride*collect+.068*end),inset,width-inset);
  const lift=heavy?(turnBack?.237:back?.042:.128):lance?.089:.057;
  const y0=wide?height*.508+(p.y-height*.461)*.324:
    height*(up?.544:.427)+(p.y-height*(up?.28:.72))*.123;
  const brace=move==='axe'?Math.max(0,draw)*.224:move==='staff'?.094*Math.max(0,draw):0;
  const y=between(y0+w*(.056*(1-draw)-lift*leap-.033*end+brace),
    (wide?.078:.09)*height+w*.405,height*(wide?.813:.796)-w*.392);
  const body={x,y};
  const facing=between((p.y-y+w*.145)/w,-.66,.95);
  const wind=heavy?.265:lance?.071:.191;
  const turn=side*(facing*(wide?.123:.275)+.024-wind*draw+(turnBack?.121:0)*leap-.072*end);
  const flex=between(facing*(lance?.371:.215)-(lance?.206:.399)*draw+.074-.151*end,-.507,.423);
  const cell=card&&move==='lance'?18:strikeEditions[id]?.[a.awakened?1:0]??index;
  const joint=lever(cell,body,w,side,turn,flex);
  const pivot=joint.grip;
  const base=bearing(pivot,p);
  const distance=span(pivot,p);
  const sweepArc=card&&move==='axe'?(id==='pangu'?-.962:1.161):card&&lance?.271:sweep;
  const step=draw*sweepArc*(wide?1:.716);
  const angle=base-side*(step+end*(heavy?.32:.158));
  const handClearance=wide?.075*height:.119*height;
  const limitX=(Math.cos(angle)<0?pivot.x:width-pivot.x)-.043*width;
  const limitY=Math.sin(angle)<0?pivot.y-handClearance:height*.789-pivot.y;
  let limit=Math.min(limitX/Math.max(.01,Math.abs(Math.cos(angle))),limitY/Math.max(.01,Math.abs(Math.sin(angle))));
  if(move==='axe') {
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const [x,y] of id==='pangu'?axeHeads.pangu:axeHeads.xingtian) {
      const v=x*s+y*c;
      const u=x*c-y*s;
      if(v<0)limit=Math.min(limit,(pivot.y-handClearance)/-v);
      if(v>0)limit=Math.min(limit,(height*.786-pivot.y)/v);
      if(Math.abs(u)>.01)limit=Math.min(limit,((u<0?pivot.x:width-pivot.x)-width*(wide?.048:.091))/Math.abs(u));
    }
  }
  const held=between(distance,w*(lance?.622:.512),w*(move==='staff'?1.271:.91));
  const swing=mix(distance,held,torque**.413);
  const clearance=Math.max(w*.147,limit);
  const safe=move==='axe'?smooth(torque/.088):smooth(torque/.307);
  const reach=mix(swing,Math.min(swing,clearance),safe)*(1-.337*end);
  const rod=move==='axe'?diagonalAxe(pivot,angle,reach,id==='pangu'):
    move==='staff'?weapon(pivot,angle,reach,12/96,95/96):
    move==='glaive'||move==='lance'||id==='enemy_yaksha'?weapon(pivot,angle,reach,16/96,94/96):
    id==='enemy_fire_demon'?weapon(pivot,angle,reach,15/96,93/96):
    weapon(pivot,angle,reach,.1,(lance?94:93)/96);
  return {body,w,turn,cell,side,joint,rod,angle,light,move,prop,draw,leap,advance,scale,torque};
}

type Pose = ReturnType<typeof martialPose>;

function bodyLayer(gl:GlEngine,pose:Pose,opacity:number,phase:number,flash:number,arm:boolean) {
  const {w,body,cell,side,joint,turn}=pose;
  const point=arm?joint.forearm:body;
  const size=arm?w*.5:w;
  gl.drawPlate(cell<12?'strikes':'assault',cell%12+(arm?12:0),point.x,point.y,side*size,size,arm?joint.armTurn:turn,
    opacity,WHITE,1,flash,phase);
}

function sweepEdge(b:Brush,p:Pose,alpha:number) {
  const f=b.frame,a=f.action;
  const {w,rod,angle,prop,light,move}=p;
  const k=f.launch;
  const age=a.time-a.contactAt;
  const live=alpha*(1-smooth(age/.197));
  const broad=move==='staff'||move==='axe';
  const range=broad?.376:move==='rake'?.534:.271;
  const sample=(d:number)=>martialPose(f,Math.max(0,k-range*d)).rod;
  const early=sample(1), hinge=sample(.47);
  const travel=span(early.tip,hinge.tip)+span(hinge.tip,rod.tip);
  const strength=live*smooth(travel/(w*.546));
  if(strength>.008){
    const tint=light==='frost'?blue:light==='scarlet'?RED:a.awakened&&move==='staff'?jade:GOLD;
    const edge=move==='axe'?p.cell===13?'jade':p.cell===3?'flame':'rock':move==='rake'?'sea':
      move==='pike'?'ice':move==='glaive'?'bolt':light==='scarlet'?'flame':'gold';
    flow(b.gl,edge,early.tip,hinge.tip,rod.tip,w*(broad?.481:.281),strength*.94,a.time*6.1);
    if(a.cast.skillKind!=='exclusive')for(const d of [.78,.42]) {
      const old=sample(d);
      b.sprite(prop,old.center,old.width,old.angle,strength*(1-d)*.321,true,false,tint);
    }
    // Attach both the brilliant lip and the reflected glint to the swing.
    const c=extend(rod.tip,angle,-Math.min(w*.147,rod.width*.284));
    lightMap(b.gl,light,c,w*.635,w*(broad?1.124:.88),angle,strength*.893);
    jet(b.gl,light==='scarlet'?'fire':'arrow',rod.pivot,rod.tip,w*.36,strength*.752,tint);
  }
}

// The rear pair has its own timing. Move the entire pauldron, cuff and
// fingers around each shoulder. Both fittings are defined in painted space.
export function lotusHands(p:Pose,k:number,beat:number) {
  const {w,body,turn,side}=p;
  function extendArm(x:number,y:number,angle:number,length:number){
    const root=avatarJoint(body,w,turn,side,360,360,x,y);
    const roll=turn+side*angle;
    const width=w*length;
    const at=(u:number,v:number)=>avatarJoint(root,width,roll,side,768,178,384+u-96,89+v-87);
    return {center:at(384,89),grip:at(698,97),roll,width};
  }
  return [
    extendArm(205,140,-.947+.316*k+.083*beat,.538),
    extendArm(205,156,.666-.208*k-.074*beat,.469),
  ];
}

function rearHands(b:Brush,p:Pose,alpha:number){
  const {action:a,launch:k}=b.frame;
  const {w,side}=p;
  const reach=a.index?1:smooth(k);
  const arms=lotusHands(p,reach,Math.sin(a.time*5.041));
  const low=arms[1];
  const blade=weapon(low.grip,(side<0?Math.PI:0)+low.roll-side*.46,w*.423,15/96,93/96);
  b.sprite('prop_sword_qingping',blade.center,blade.width,blade.angle,alpha);
  b.gl.drawProps(b.sprites);
  b.sprites.length=0;
  for(const [i,{center,roll,width}] of arms.entries()){
    b.gl.drawPlate('gestures',i,center.x,center.y,width*side,width*178/768,roll,alpha,WHITE,1,.21,a.time);
  }
}

function sash(b:Brush,p:Pose,alpha:number) {
  const f=b.frame,a=f.action,k=f.launch;
  const {body,side,w,turn,rod}=p;
  const arm=p.cell===18?avatarJoint(body,w,turn,side,360,360,44,134):avatarJoint(body,w,turn,side,360,360,81,124);
  const wide=!!f.arena?.split;
  const card=a.cast.skillKind==='exclusive';
  const bend=Math.sin(a.time*6.79)*w*.289;
  const ripple=Math.sin(a.time*5.69+1.43)*w*.222;
  const end=card?lotusHands(p,a.index?1:smooth(k),Math.sin(a.time*5.041))[0].grip:rod.tip;
  const height=Math.max(w*.244,Math.min(w*(card?.609:.941),Math.min(arm.y,end.y)-f.height*.049));
  const crest=add(arm,-side*(w*(wide?.421:.244)-ripple),-height+bend);
  const turnPoint=add(lerpPoint(arm,end,.623),side*(w*(wide?.518:.261)+ripple),-height-bend);
  if(!wide) {
    // Fold the rear catenary inside the camera before the spear winds up.
    crest.x=between(crest.x,f.width*.042,f.width*.958);
    turnPoint.x=between(turnPoint.x,f.width*.135,f.width*.865);
    turnPoint.y=Math.max(f.height*.081,turnPoint.y);
  }
  b.gl.drawStroke('brocade',0,arm,crest,turnPoint,end,w*.174,alpha,a.time*8.3,WHITE);
  const coil=card?0:(!a.index?smooth((k-.413)/.587):1);
  if(p.cell===18){
    const fingers=lotusHands(p,a.index?1:smooth(k),Math.sin(a.time*5.041))[0].grip;
    const ring=lerpPoint(fingers,end,coil);
    ring.y-=w*.179*Math.sin(coil*Math.PI);
    b.sprite('prop_universe_ring',ring,w*(.244+.092*coil),side*a.time*5.91,alpha);
  }else b.sprite('prop_universe_ring',end,w*(.182+.154*coil),side*a.time*5.91,alpha*coil);
  for (const sign of [-1,1]) {
    const wheel=p.cell===18?avatarJoint(body,w,turn,side,360,360,sign<0?63:289,309):
      avatarJoint(body,w,turn,side,360,360,sign<0?77:294,278);
    b.sprite('prop_wind_fire_wheel',wheel,w*.276,side*a.time*7.32,alpha);
    lightMap(b.gl,'wheel',wheel,w*.401,w*.401,side*a.time*7.32,alpha);
    jet(b.gl,'fire',add(wheel,-side*w*.715,-w*.046),wheel,w*.236,alpha);
  }
  if(coil>0){
    const half=(f.arena?.unitW??w*.36)*.781;
    for(const sign of [-1,1]){
      const start=add(end,-half,sign*half*.36);
      const to=add(end,half,sign*half*-.314);
      const arc=half*(.571+.17*Math.sin(a.time*9.7+sign));
      const out=add(start,half*.461,arc),back=add(to,-half*.588,arc);
      b.gl.drawStroke('brocade',1,start,out,back,to,half*.412,alpha*coil,a.time*7.1,WHITE);
    }
  }
}

function signatures(b:Brush,p:Pose,alpha:number) {
  const {body,w,side,turn,cell,move,rod,draw,leap}=p;
  const {action:a,launch:k}=b.frame;
  const at=(x:number,y:number)=>avatarJoint(body,w,turn,side,360,360,x,y);
  const strike=alpha*(1-smooth((a.time-a.contactAt)/.278));
  const flare=(name:LightMap,point:Point,d:number,h:number,angle:number,power:number)=>
    lightMap(b.gl,name,point,d*w,h*w,angle,power*strike);
  if(cell===23) {
    const shield=at(54,164);
    flare('shock',shield,.731,.593,-.371,leap);
    jet(b.gl,'arrow',rod.pivot,rod.tip,w*.23,strike,GOLD);
  }else if(cell===22){
    const shoulder=at(138,123);
    flare('fire',shoulder,-side*.93,.597,.166,.938);
    jet(b.gl,'fire',rod.pivot,rod.tip,w*.428,strike);
  }else if(move==='lance')sash(b,p,alpha);
  else if(move==='glaive') {
    const eye=cell===14?at(228,107):at(226,95);
    jet(b.gl,'arrow',eye,b.frame.sweepTarget,w*(.147-.08*k),strike*.819,blue);
    flare('splinters',eye,.262,.212,.18,.941);
    const crescent=at(319,111);
    flare('frost',crescent,.584,.756,-side*2.473,leap);
  }else if(move==='staff'){
    const ground=at(144,312);
    flare('shock',ground,1.17,.357,.022,leap*.711);
    if(a.awakened)flare('jade',at(19,233),side*.718,.491,-.243,.682);
    if(a.last){
      const peak=extend(rod.tip,p.angle,-w*.144);
      flare('splinters',peak,.411,.353,side*.29,.85*leap);
    }
  }else if(move==='axe'){
    if(cell===3||cell===13)b.sprite('prop_xingtian_shield',at(54,209),w*.48,-side*(.24+.21*draw),alpha);
    else {
      const t=1-clamp((k-.29)/.68);
      flare('heaven',add(rod.tip,0,-w*.338),.422,1.28,-.11,t*.72);
      flare('fault',at(205,317),1.416,.388,.01,.732);
    }
  }else if(move==='mace'){
    flare(cell===7?'fire':'splinters',at(53,239),side*1.289,.685,.247,leap);
    flare('fault',at(260,306),1.233,.375,.126,.758);
  }else if(move==='rake'||move==='pike'){
    flare('tide',at(49,284),side*1.067,.619,-.189,.728);
    if(move==='pike')jet(b.gl,'arrow',rod.pivot,rod.tip,w*.355,strike,blue);
  }
}

function held(b:Brush,prop:string,rod:WeaponPose,alpha:number,weight:number) {
  b.sprite(prop,rod.center,rod.width,rod.angle,alpha);
  const blade=b.sprites.at(-1);
  if(blade?.propId.startsWith('prop_jingu_bang')) {
    blade.h*=weight;
    if (b.frame.action.last) blade.mount='prop_jingu_heaven';
  }
}

/** Two poses share the same bracer and palm. The dragon bow's actual handle
 * is at (56,40) on its 64x80 registration, with the nocks at x=18. */
export function archerPose(f:MotionFrame) {
  const {action:a,arena,width,height,launch:k}=f;
  const {age,rise}=invocation(f);
  const wide=arena?.split??width>height*1.25;
  const side=wide?f.home.x<width*.5?1:-1:f.side;
  const target=a.scenery(f.target);
  const low=!wide&&f.home.y>height*.5;
  const unit=Math.min(width*(wide?.372:.591),height*(wide?.498:.344))*(hasArmament(f)?.764:1);
  const released=a.index>0||k>=.238;
  const loose=a.index?1:smooth((k-.222)*6.2);
  const kick=a.index?0:Math.sin(loose*Math.PI);
  const w=unit*(.841+.159*rise)*(a.awakened?1.169:1);
  const body={
    x:width*(wide?.5-.155*side:.5-.091*side)-side*w*((wide?.21:.091)*(1-rise)+.046*kick),
    y:height*(wide?.557:low?.611:.4)+w*(.207*(1-rise)-.028*loose),
  };
  const aim=between((target.y-body.y+w*.167)/w,wide?-.615:-1,wide?.615:1);
  const turn=side*(aim*(wide?.368:.824)-.139*(1-rise)-.049*kick);
  const cell=strikeEditions.hou_yi[a.awakened?1:0]+(released?1:0);
  const joint=lever(cell,body,w,side,turn,.119*(1-rise)-.058*kick);
  const grip=joint.grip;
  const hand=a.awakened?avatarJoint(body,w,turn,side,360,360,169,143):
    avatarJoint(body,w,turn,side,360,360,148,103);
  const angle=bearing(hand,grip);
  const d=w*((a.awakened?.594:.681)+.026*loose);
  const center=extend(grip,angle,-d*24/64);
  const limb=extend(grip,angle,-d*38/64);
  const nocks=[-1,1].map(sign=>extend(limb,angle+sign*Math.PI*.5,d*29/64));
  const oscillation=released?.061*Math.sin((k-.232)*50)*(1-k)**2:0;
  const string=extend(lerpPoint(hand,limb,loose),angle,oscillation*w);
  return {body,w,side,turn,joint,cell,age,angle,center,nocks,string,d,hand,loose,grip};
}

/** The fingers move with the string. After the first column, each arrow
 * retains its own impact or in-flight position, including an early kill. */
export function volleyPose(f:MotionFrame, pose=archerPose(f)) {
  const {action:a,launch:k}=f;
  const {w,angle,hand,string}=pose;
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
    const shaft=Math.min(.826*w,span(hand,first)*.847);
    const start=extend(hand,rotation,shaft*85/96);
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
  const {body,w,side,turn,cell,joint,age,grip,angle,center,nocks,string,d,loose}=pose;
  const b=new Brush(gl,f);
  const light=.213+.192*(1-loose);
  const sky={x:body.x+side*w*.196,y:body.y-w*.113};
  if (hasArmament(f)) {
    const burn=alpha*(1-smooth(loose));
    lightMap(gl,'wheel',grip,w*.58,w*.58,age*5,burn);
    lightMap(gl,'splinters',string,w*.31,w*.31,-age,burn);
  } else for(let i=0;i<9;i++){
    const t=smooth((age-.046*i)/.336);
    const fall=a.index?1:smooth((a.time-a.launchAt+.175-.042*i)/.377);
    const q=extend(sky,-Math.PI*.5+side*(i-4)*.476,w*(.442+.167*t));
    const sun=lerpPoint(q,grip,fall);
    const r=w*(.071+.145*t)*(1-.412*fall);
    const glow=alpha*t*(1-fall);
    lightMap(gl,'wheel',sun,r*1.34,r*1.34,(i%2?-1:1)*age,glow);
    gl.drawPlate('offerings',8,sun.x,sun.y,side*r*.764,r*.764,side*.18*Math.sin(age*5.17+i),glow,WHITE,1,.31,age);
  }
  gl.drawPlate(cell<12?'strikes':'assault',cell%12,body.x,body.y,side*w,w,turn,alpha,WHITE,1,light,age);
  gl.beginFxBatch();
  for(const nock of nocks) {
    b.quad(lerpPoint(nock,string,.5),span(nock,string)+1,Math.max(1.4,w*.0087),
      IVORY,alpha,bearing(nock,string),22,0,false);
  }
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
  gl.drawPlate(cell<12?'strikes':'assault',cell%12+12,joint.forearm.x,joint.forearm.y,side*w*.5,w*.5,joint.armTurn,alpha,WHITE,1,light,age);
}

function cloudArmy(gl:GlEngine,f:MotionFrame,p:Pose,alpha:number) {
  const {action:a}=f;
  const {side,body,w}=p;
  const elapsed=a.time-a.windupAt;
  const collapse=a.last?smooth((f.launch-.16)/.84):0;
  for(const dir of [-1,1]){
    const appear=smooth((elapsed-(dir===1?.19:.091))/.296);
    const spread=appear*(1-collapse);
    if(spread<=.01)continue;
    const orbit=elapsed*4.03+Math.PI*.5*dir;
    const wide=f.arena?.split;
    const offset=(wide?(dir===1?.923:.764):dir*.632)+Math.sin(orbit)*.063;
    const x=body.x-w*side*offset*spread;
    const y=body.y+w*(dir*(wide?.426:.627)+Math.cos(orbit)*.068)*spread;
    const size=w*((wide?.557:.426)+.052*Math.cos(orbit))*(.8+.2*spread);
    const inset=wide?size*.55:size*.553+f.width*.048;
    const center={
      x:between(x,inset,f.width-inset),
      y:between(y,size*.53+f.height*.075,f.height*(wide?.79:.802)-size*.5),
    };
    const facing=wide?side:side*dir;
    const tilt=facing*(dir*.144+p.turn*.287-.157*Math.cos(orbit));
    const joint=lever(p.cell,center,size,facing,tilt,.326*Math.sin(orbit));
    const angle=(facing<0?Math.PI:0)+facing*(wide?dir*.217+Math.sin(orbit)*.271:-.996+Math.sin(orbit)*.313);
    const rod=weapon(joint.grip,angle,size*.783,12/96,95/96);
    const clone={...p,w:size,body:center,turn:tilt,joint,side:facing};
    const b=new Brush(gl,f);
    const glow=alpha*spread*.91;
    lightMap(gl,'shock',add(center,0,size*.393),size*1.54,size*.36,0,glow);
    bodyLayer(gl,clone,glow,elapsed,.43,false);
    b.sprite('prop_jingu_bang',rod.center,rod.width,angle,glow);
    gl.drawProps(b.sprites);
    bodyLayer(gl,clone,glow,elapsed,.43,true);
  }
}

function axeCard(b:Brush,p:Pose,alpha:number) {
  const {target,action:a,launch:k}=b.frame;
  const {w,body,side}=p;
  if(a.cast.deityId==='pangu') {
    const gap=smooth((k+.2)*.953);
    const origin=add(body,-side*w*.124,.08*w);
    const end=lerpPoint(origin,target,gap);
    const hinge=add(lerpPoint(origin,end,.5),0,w*.243*(1-k));
    flow(b.gl,'void',origin,hinge,end,w*(.334+.372*k),alpha*.87,a.time*5.7);
    flow(b.gl,'rock',origin,hinge,end,w*.21,alpha,a.time*8.32);
  } else {
    const hub=avatarJoint(body,w,p.turn,side,360,360,54,209);
    lightMap(b.gl,'scarlet',hub,w*.708,w*.603,a.time*5,alpha);
  }
}

export function drawMartial(gl:GlEngine,f:MotionFrame,alpha:number) {
  if(alpha<.006)return;
  const a=f.action;
  const p=martialPose(f);
  if(p.move==='bow')return drawArcher(gl,f,alpha);
  const age=a.time-a.windupAt;
  const b=new Brush(gl,f);
  const gleam=.123+.324*p.leap+.138*p.advance;
  if(hasArmament(f)){
    if(p.move==='staff')cloudArmy(gl,f,p,alpha);
    if(p.move==='axe')axeCard(b,p,alpha);
  }
  const center=add(p.body,0,p.w*.382);
  lightMap(gl,p.move==='pike'?'tide':'shock',center,p.w*1.287,p.w*.356,0,alpha*.537);
  gl.beginFxBatch();
  if(p.cell===18)rearHands(b,p,alpha);
  sweepEdge(b,p,alpha);
  bodyLayer(gl,p,alpha,age,gleam,false);
  signatures(b,p,alpha);
  gl.flushFxBatch(a.time,false);
  gl.flushFxBatch(a.time,true);
  held(b,p.prop,p.rod,alpha,hasArmament(f)?.846:1.03+.368*p.advance);
  gl.drawProps(b.sprites);
  bodyLayer(gl,p,alpha,age,gleam,true);
}
