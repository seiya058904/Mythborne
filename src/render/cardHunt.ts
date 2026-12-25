import { add, bearing, extend, GOLD, TAU, WHITE } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { arcPoint, Cards, cardLayout } from './cardStage';

const hunters:Record<string,number>={yang_jian:0,niu_mowang:1,zhao_gongming:2,shen_gongbao:3};
// Contact anchors on the extended and landing paintings: jaw, horn and claws.
// Switch drawings at the apex, preserving the mass trajectory in world space.
const marks=[
  [[.884,.388],[.828,.706]], [[.834,.293],[.819,.212]],
  [[.946,.62],[.859,.792]], [[.927,.593],[.852,.806]],
];

export function huntPose(f:MotionFrame,k=f.launch) {
  const {id,d,wide,center,side,flight,age}=cardLayout(f);
  const {action:a,target}=f;
  const beast=hunters[id];
  const after=a.phase==='approach'?0:a.time-a.contactAt;
  const rebound=a.index>0;
  const ox=beast===1, dog=beast===0;
  const step=rebound&&dog?2:rebound?2:k<.098?0:k<.416?1:k<.861||dog||ox?2:3;
  const landing=step===2 && (dog?rebound&&k>.398:ox && a.last && after>.082);
  const pose=landing?3:step;
  const start=add(center,-side*d*(wide?.356:.038),.054*d);
  const w=d*(ox?1.063:dog?1.088:.994)*(1+(wide?.12:0)-.152*(1-smooth(f.windup)));
  const rise=ox?.141:dog?.431:.263;
  const leap=smooth(k);
  const base=bearing(start,a.scenery(target));
  const roll=Math.max(-.691,Math.min(.691,Math.atan2(Math.sin(base),Math.abs(Math.cos(base)))))*side;
  const turn=roll*(.31+.69*flight)+(ox?.174:.247)*side*Math.sin(Math.PI*leap)+
    (ox?-.084:0)*side*Math.sin(age*4.9);
  const end=(p:Point,frame:number)=>{
    const [x,y]=marks[beast][frame];
    const dx=side*(x-.5)*w,dy=(y-.5)*w;
    return add(p,-dx*Math.cos(turn)+dy*Math.sin(turn),-dx*Math.sin(turn)-dy*Math.cos(turn));
  };
  const from=a.previousPoint?end(a.previousPoint,0):start;
  const travel=ox?leap**1.127:leap;
  const touch=pose===3?1:0;
  const moving=arcPoint(from,end(target,touch),travel,d*(rebound?dog?.137:.078:rise));
  if(!rebound && step===3) {
    // The cat folds its body underneath the leading paw as it falls.
    const before=arcPoint(from,end(target,0),travel,d*rise);
    Object.assign(moving,lerpPoint(before,moving,smooth((k-.861)/.139)));
  }
  if(ox && landing)Object.assign(moving,lerpPoint(end(target,0),moving,smooth((after-.082)/.141)));
  const [mx,my]=marks[beast][touch];
  const dx=(mx-.5)*w*side,dy=(my-.5)*w;
  const tip=add(moving,dx*Math.cos(turn)-dy*Math.sin(turn),dx*Math.sin(turn)+dy*Math.cos(turn));
  return {beast,pose,tip,w,turn,moving,start};
}

export function hunt(b:Cards) {
  const {frame:f,layout:{side,d,age,wide,strike,flight}}=b;
  const {action:a,target}=f;
  const {beast,pose,tip,w,turn,moving,start}=huntPose(f);
  const dog=beast===0,ox=beast===1,cat=beast===2;
  const tint:RGB=dog?[.65,.851,1]:ox?[1,.646,.276]:cat?GOLD:[.635,.377,1];
  const center=add(start,0,-d*(wide?.194:.251));
  const crest=1-smooth((flight-.16)/.74);
  if(dog) {
    const eye=add(center,0,-.234*d);
    b.plate('offerings',a.awakened?11:10,eye,d*.471,0,crest,.43);
    b.ray('arrow',eye,target,d*.065,crest*.716);
    if(a.index) b.ray('bolt',add(target,side*d*.192,-d*.905),target,d*.536,f.launch);
  } else if(ox) {
    b.item(12,center,d*.648*(1+.043*Math.cos(age*32)),Math.sin(age*11)*.065,crest*.897);
    const floor=add(moving,0,w*.178);
    b.glow('fault',floor,d*1.021,0,.814,d*.433);
  } else if(cat) {
    // Dragon cable winds from the tiger's saddle around the marked enemy.
    for(let i=0;i<3;i++) {
      const bend=add(lerpPoint(start,target,.5),0,-d*(.48-.16*i));
      const hook=arcPoint(start,target,smooth((flight-i*.073)/.842),d*.383);
      b.trail('gold',start,bend,hook,d*.111,.733);
    }
    const knot=smooth((flight-.53)/.47);
    for(let i=0;i<6;i++){
      const t=age*3.5+TAU*i/6;
      const x=extend(lerpPoint(center,target,knot),t,w*(.391-.155*knot));
      b.plate('offerings',0,x,d*.113,t*.52,.97);
    }
  } else {
    b.glow('nightLotus',center,d,0,crest);
    const j=add(lerpPoint(center,target,flight**1.452),0,-.479*d*Math.sin(flight*Math.PI));
    b.plate('offerings',9,j,.321*d,age*.526,1,.22);
    b.trail('void',center,add(lerpPoint(center,j,.5),0,-d*.324),j,d*.309);
  }
  const past=extend(moving,turn,-w*side*.57);
  const bend=add(moving,0,-w*.144);
  b.trail(ox?'rock':dog?'ice':cat?'gold':'void',past,bend,tip,w*.361,.648*flight);
  b.plate('hunters',beast*4+pose,moving,w*side,turn,1,.186+strike*.5);
  if(pose>=2)b.glow(ox?'gold':dog?'frost':cat?'scarlet':'nightLotus',tip,d*.611,turn,.28+.57*strike,d*.528,tint);
  if(strike>0) b.glow('splinters',target,d*.526,turn,1,d*.41,WHITE);
}
