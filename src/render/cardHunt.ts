import { add, bearing, extend, GOLD, span, TAU, WHITE } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { arcPoint, Cards, cardLayout } from './cardStage';

const hunters:Record<string,number>={yang_jian:0,niu_mowang:1,zhao_gongming:2,shen_gongbao:3};
// Contact anchors on the extended and landing paintings: jaw and claws.
// Switch drawings at the apex, preserving the mass trajectory in world space.
const marks=[
  [[.884,.388],[.828,.706]], [],
  [[.946,.62],[.859,.792]], [[.927,.593],[.852,.806]],
];

/** The ox plants its forehoof in the aisle. Only the fissure crosses the
 * enemy rank, so the charge and the damage can be read at the same time. */
function oxCharge(f:MotionFrame,k:number) {
  const {d,side,wide}=cardLayout(f);
  const {width,height,arena,target,action:a}=f;
  const left=arena?.coordinates('player',2), right=arena?.coordinates('enemy',3);
  const seam=arena&&left&&right?(left.y+right.y-(wide?arena.pitch:0))*.5:height*.44;
  const aim=a.scenery(target);
  const w=wide?Math.min(d*.69,left&&right?(right.x-left.x)*.61:d):
    Math.min(d*.6,(arena?.pitch??d)*1.02);
  const start={x:width*.5-side*w*(wide?.145:.67),y:seam-w*.019};
  const planted={x:width*.5+(wide?side*w*.14:(aim.x-width*.5)*.52-side*w*.31),
    y:wide?seam+(aim.y-seam)*.83-w*.105:seam-w*.084};
  const stride=smooth((k-.058)/.52),lift=Math.sin(Math.PI*stride);
  const load=Math.sin(Math.PI*f.windup);
  const ground=lerpPoint(start,planted,stride);
  const moving=add(ground,-side*w*.042*load,w*(.04*load-(wide?.143:.066)*lift));
  const turn=side*(.114*lift-.082*load);
  const pose=k<.21?1:k<.56?2:0;
  const hoof=add(planted,side*w*.403,w*.285);
  const foot=add(target,0,(arena?.unitH??w*.7)*.31);
  const front=smooth((k-.56)/.44);
  const tip=lerpPoint(lerpPoint(hoof,foot,Math.min(1,front/.8)),target,Math.max(0,(front-.8)*5));
  const after=a.phase==='approach'?0:Math.max(0,a.time-a.contactAt);
  const strength=(1-.76*smooth((k-.682)/.318))*(1-smooth(after/.119));
  return {beast:1,pose,moving,start,w,turn,tip,ox:{hoof,front,foot,ground,after,strength}};
}

export function huntPose(f:MotionFrame,k=f.launch) {
  if(f.action.cast.deityId==='niu_mowang')return oxCharge(f,k);
  const {id,d,wide,center,side,flight}=cardLayout(f);
  const {action:a,target}=f;
  const beast=hunters[id];
  const rebound=a.index>0;
  const dog=beast===0;
  const step=rebound?2:k<.098?0:k<.416?1:k<.861||dog?2:3;
  const landing=dog&&rebound&&k>.398;
  const pose=landing?3:step;
  const start=add(center,-side*d*(wide?.356:.038),.054*d);
  const w=d*(dog?1.088:.994)*(1+(wide?.12:0)-.152*(1-smooth(f.windup)));
  const rise=dog?.431:.263;
  const leap=smooth(k);
  const base=bearing(start,a.scenery(target));
  const roll=Math.max(-.691,Math.min(.691,Math.atan2(Math.sin(base),Math.abs(Math.cos(base)))))*side;
  const turn=roll*(.31+.69*flight)+.247*side*Math.sin(Math.PI*leap);
  const end=(p:Point,frame:number)=>{
    const [x,y]=marks[beast][frame];
    const dx=side*(x-.5)*w,dy=(y-.5)*w;
    return add(p,-dx*Math.cos(turn)+dy*Math.sin(turn),-dx*Math.sin(turn)-dy*Math.cos(turn));
  };
  const from=a.previousPoint?end(a.previousPoint,0):start;
  const travel=leap;
  const touch=pose===3?1:0;
  const moving=arcPoint(from,end(target,touch),travel,d*(rebound?dog?.137:.078:rise));
  if(!rebound && step===3) {
    // The cat folds its body underneath the leading paw as it falls.
    const before=arcPoint(from,end(target,0),travel,d*rise);
    Object.assign(moving,lerpPoint(before,moving,smooth((k-.861)/.139)));
  }
  const [mx,my]=marks[beast][touch];
  const dx=(mx-.5)*w*side,dy=(my-.5)*w;
  const tip=add(moving,dx*Math.cos(turn)-dy*Math.sin(turn),dx*Math.sin(turn)+dy*Math.cos(turn));
  return {beast,pose,tip,w,turn,moving,start,ox:null};
}

export function hunt(b:Cards) {
  const {frame:f,layout:{side,d,age,wide,strike,flight}}=b;
  const {action:a,target}=f;
  const {beast,pose,tip,w,turn,moving,start,ox}=huntPose(f);
  if(ox) {
    const {hoof,front,foot,ground,after,strength}=ox;
    const earth:RGB=[1,.552,.176];
    const stamp=smooth((f.launch-.51)/.12)*(1-smooth(after/.18));
    b.plate('hunters',4+pose,add(ground,0,w*.289),w*side,0,.48*strength,0,w*.105,[.036,.018,.026]);
    b.glow('fault',hoof,w*(.34+.68*stamp),0,.78*stamp,w*.226,earth);
    b.plate('hunters',4+pose,moving,w*side,turn,.97*strength,.034,w,[.939,.875,.79]);
    if(front>0){
      const mid=lerpPoint(hoof,foot,.5);
      const fade=1-smooth(after/.15);
      b.gl.pushFxQuad(mid.x,mid.y,span(hoof,foot),w*.163,[...earth,.84*fade*b.alpha],
        bearing(hoof,foot),67,Math.min(1,front/.8),2.48,false);
      b.glow('fault',front<.8?tip:foot,w*.391,0,.73*fade,w*.149,earth);
      b.glow('gold',tip,w*.212,0,.6*fade,w*.162,earth);
    }
    // The common hit pass already owns the fracture and splinters at the target.
    return;
  }
  const dog=beast===0,cat=beast===2;
  const tint:RGB=dog?[.65,.851,1]:cat?GOLD:[.635,.377,1];
  const center=add(start,0,-d*(wide?.194:.251));
  const crest=1-smooth((flight-.16)/.74);
  if(dog) {
    const eye=add(center,0,-.234*d);
    b.plate('offerings',a.awakened?11:10,eye,d*.471,0,crest,.43);
    b.ray('arrow',eye,target,d*.065,crest*.716);
    if(a.index) b.ray('bolt',add(target,side*d*.192,-d*.905),target,d*.536,f.launch);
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
  b.trail(dog?'ice':cat?'gold':'void',past,bend,tip,w*.361,.648*flight);
  b.plate('hunters',beast*4+pose,moving,w*side,turn,1,.186+strike*.5);
  if(pose>=2)b.glow(dog?'frost':cat?'scarlet':'nightLotus',tip,d*.611,turn,.28+.57*strike,d*.528,tint);
  if(strike>0) b.glow('splinters',target,d*.526,turn,1,d*.41,WHITE);
}
