import { add, bearing, extend, forkFrame } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame } from './battleMotion';
import type { GlEngine } from './glEngine';
import { arcPoint, Cards } from './cardStage';
import { cardWard } from './cardWards';
import { hunt } from './cardHunt';
import { qinChord } from './battleMysteries';
import { stormFront, wingJoints } from './battleThunder';

type Direction = (b:Cards)=>void;

function rearCaster(b:Cards) {
  const {frame:{arena,home},layout:{wide,up}}=b;
  if(wide||!arena)return false;
  const front=up?arena.coordinates('player',1):arena.coordinates('enemy',4);
  return Math.abs(home.y-front.y)>arena.pitch*.5;
}

function divination(b:Cards){
  const {frame:f,layout:{id,age,center,d,side,strike,flight,wide}}=b;
  const i=f.action.index;
  const rise=add(center,0,-d*(.187+.08*f.windup));
  if(!wide){
    // Hold the upper register beside the player's eye line. The string
    // bed or open book stays beneath the hands.
    rise.x+=(f.home.x<f.width*.43?1:-1)*d*.324;
    rise.y-=d*.124;
  }
  const w=d*(.697+.167*f.windup-.078*flight);
  const p=lerpPoint(center,f.target,smooth(f.launch));
  if(id==='fuxi'){
    const z=age*1.142;
    const qin=add(center,0,d*(wide?.106:.143));
    b.item(1,rise,w*.796,z,.966,.42);
    b.item(0,qin,w*1.213,-side*.088);
    const pluck=add(qin,w*side*(.208-.069*(i%6)),w*(-.155+.03*(i%6)));
    b.glow('splinters',pluck,w*(.21+f.launch*.18),-z);
    qinChord(b,pluck,w,b.alpha);
    if(strike&&!f.action.volley)b.item(1,f.target,d*(.38-.135*strike),-z,.811*strike,.56);
  }else{
    // Foreshorten the open leaves between the two rows when viewed
    // from behind the front line. Keep the full width of the binding.
    const far=rearCaster(b);
    const rest=add(center,0,(far?.134:.218)*d);
    const creature=add(rise,0,d*(.142-.173*f.windup));
    b.plate('companions',2,creature,w*.927*side,side*.075*Math.sin(age*3));
    b.item(11,rest,w*(.31+.743*f.windup),-.066*side,1,.23,w*(far?.61:.858));
    b.glow('jade',add(rest,0,-w*.112),w*.826,0,.618,w*.422);
    const flock=lerpPoint(creature,p,smooth(f.launch));
    flock.y-=d*.306*Math.sin(f.launch*Math.PI);
    b.trail('jade',creature,arcPoint(creature,flock,.434,d*.118),flock,d*.219,.831);
    b.plate('companions',4,flock,w*.523*side,side*(f.launch-.5)*.831,smooth(f.launch*3),.43);
    if(!f.action.volley)b.glow('shock',p,d*.636,0,strike,d*.324);
  }
}

function chariot(b:Cards){
  const {frame:f,layout:{age,center,d,side,flight,wide,strike}}=b;
  const dash=smooth(flight*1.347);
  const w=d*(.808+.223*f.windup);
  const x=side*w*((wide?.367:.221)*(dash-.723)-strike*.044);
  const axle=add(center,x,w*(Math.sin(age*18)*.012+(wide||rearCaster(b)?0:.147)));
  const back=add(axle,-side*w*.379,w*.143);
  const jaw=add(axle,side*w*.453,w*.025);
  b.trail('flame',extend(back,0,-w*.74*side),add(back,-side*w*.3,-w*.067),back,w*.519,.88);
  b.item(4,axle,side*w);
  for(const hub of [-.154,.107]){
    const wheel=add(axle,hub*w*side,.197*w);
    const turn=age*11*side;
    b.plate('offerings',1,wheel,w*.209,turn,1,.372);
    b.glow('wheel',wheel,w*.31,turn*.7,.673);
  }
  const tip=lerpPoint(jaw,f.target,smooth(f.launch));
  const towards=bearing(jaw,tip);
  b.glow('fireLotus',jaw,w*(.178+.254*f.launch),age*.393,.81);
  b.ray('fire',jaw,tip,w*.201,.724);
  b.trail('flame',jaw,arcPoint(jaw,tip,.5,w*.118,true),tip,w*.191);
  b.glow('fire',tip,w*.263,towards,f.launch,w*.216);
}

function thunder(b:Cards){
  const {frame:f,layout:{age,center,d,side,strike,flight,id,up,wide}}=b;
  const {action:a,target}=f;
  const sign=a.index%2?-1:1;
  const source=add(center,0,-d*(.182+.269*f.windup-.314*flight));
  if(!wide&&id==='yuanshi')source.y-=d*(.038+.211*flight);
  const blow=smooth(f.launch);
  if(id==='leizhenzi'){
    // The two painted wings foreshorten as they beat down.
    const span=d*(.882+.342*f.windup);
    const fold=Math.sin(age*11.54);
    // Keep the flight feathers above both adjacent portraits on release.
    const joint=add(source,0,d*(fold*.044-(wide?0:.094+.208*flight)));
    const w=span*(.923-.102*fold), h=span*(.765+.327*fold), roll=side*.127*Math.cos(age*5);
    b.item(6,joint,w,roll,1,.479,h);
    if(a.volley)return stormFront(b,joint,b.alpha,wingJoints(joint,w,h,roll));
    if(a.phase!=='approach'&&!a.strikesUnit())return;
    const cloud=add(target,-side*sign*d*.139,-d*.794);
    const split=lerpPoint(joint,cloud,smooth(f.launch*2));
    b.ray('bolt',joint,split,d*.317,.873);
    const tip=lerpPoint(cloud,target,smooth((f.launch-.33)/.67));
    b.ray('bolt',cloud,tip,d*.589);
    if(a.previousPoint) b.trail('bolt',a.previousPoint,arcPoint(a.previousPoint,tip,.5,d*.192),tip,d*.195,1-blow*.783);
    b.glow('frost',tip,d*.701,age*2,f.launch);
  }else if(id==='wen_zhong'){
    for(const s of [-1,1]){
      const attacking=sign===s;
      const w=d*(attacking?.881:.64);
      const head=add(source,d*side*(.037-(wide?.184:.117)*s),d*(wide?.211*s:.152*s-.113));
      const path=arcPoint(head,target,attacking?blow:0,s*d*.267);
      const dir=bearing(head,target)-s*side*(1-blow)*.926;
      const beast=add(path,-side*w*.152,0);
      b.plate('companions',s===1?1:0,beast,w*side,s*.291*side,attacking?1:.78);
      b.ray('bolt',head,path,w*.524);
      const tip=attacking?path:extend(head,s*side*1.125+(side===1?0:Math.PI),w*.531);
      b.tipOf('prop_thunder_whip',tip,w*1.117,attacking?dir:bearing(head,tip),45/96,attacking?1:.826);
    }
  }else{
    const standard=add(source,-side*d*.123,0);
    b.item(9,standard,side*d*.881,side*(.127*Math.sin(age*6)-.198),1,.372);
    if(a.volley)return stormFront(b,standard,b.alpha);
    const overhead=add(target,0,-d*(wide||up?.736:.529));
    const move=smooth(f.launch*1.91);
    const slam=smooth((f.launch-.383)/.617);
    const end=lerpPoint(arcPoint(source,overhead,move,d*.146),target,slam);
    b.trail('storm',source,arcPoint(source,end,.483,d*.188),end,d*.247);
    b.ray('heaven',overhead,end,d*.38,slam*.926);
    b.item(10,end,d*(.383+.138*slam),-side*(1-slam)*.282,.965,.55);
    b.glow('shock',target,d*.717,0,strike,d*.281);
  }
}

function gale(b:Cards){
  const {frame:f,layout:{center,d,side,age,flight}}=b;
  const wave=smooth(flight);
  const turn=side*(-.471+.978*wave+.137*Math.sin(age*7.74));
  const hinge=add(center,-side*d*.238,d*.385);
  const leaf=extend(hinge,(side>0?-.678:Math.PI+.678)+turn,d*.497);
  const tip=extend(hinge,(side>0?-.678:Math.PI+.678)+turn,d*.821);
  const target=arcPoint(tip,f.target,smooth(f.launch),d*.128,true);
  for(let i=0;i<3;i++){
    const plume=arcPoint(tip,target,.518,d*(.269*Math.sin(i*2.1+age*8)+.041),true);
    b.trail(i===0?'jade':'storm',tip,plume,target,d*(.134+.026*i),.713);
  }
  b.item(5,leaf,d*1.052*side,turn);
  b.glow('jade',target,d*.389,-age,f.launch);
}

const swords=['prop_sword_zhuxian','prop_sword_luxian','prop_sword_xianxian','prop_sword_juexian'];
function swordGate(b:Cards){
  const {frame:f,layout:{center,d,side,age,wide,up}}=b;
  const {action:a,target}=f;
  const i=a.index;
  const gate=add(center,wide?-side*d*.094:0,-d*(wide?.074:.147));
  b.item(13,gate,d*(.671+.211*f.windup),0,1,.24);
  const port=add(gate,0,.071*d);
  b.glow('void',port,d*.527,-age*1.534,.61,d*.478);
  const recall=a.phase==='recovery'?smooth((a.time-a.contactAt-.05)/.26):0;
  const normal=wide?side:up?1:-1;
  // Fan across the gate. The departing sword alone leaves a luminous trail.
  for(let j=3;j>=0;j--){
    const n=(i+j)%4;
    const t=n-1.5;
    const root=add(port,wide?0:Math.sign(t)*d*(.128+Math.abs(t)*.074),wide?t*d*.115:0);
    const active=j===0, returning=j===3&&i>0;
    const aim=returning?a.previousPoint??target:target;
    const k=active?smooth(f.launch**(Math.abs(t)>1?1.14:.87))*(1-recall):
      returning?1-smooth(f.launch*1.24):0;
    const arc=-normal*d*t*.136;
    const q=arcPoint(root,aim,k,arc,true);
    const dir=bearing(root,aim)+normal*t*.234*(1-k);
    const w=d*(.416+.292*k);
    const tip=extend(q,dir,(1-k)*w*.429);
    if(active&&k>.01){
      const power=.69*smooth(k*2)*(1-smooth((a.time-a.contactAt)/.118));
      b.trail('swords',root,arcPoint(root,tip,.5,arc*k*k,true),tip,w*.282,power);
    }
    b.tipOf(swords[n],tip,w,dir,45/96,active?1-.54*recall:.58-.25*k);
  }
}

function tide(b:Cards){
  const {frame:f,layout:{center,d,side,age,flight,strike}}=b;
  const k=smooth(f.launch);
  const cup=add(center,-side*d*.073,-d*.308);
  const roll=side*(.18+flight*1.04+Math.sin(age*6.76)*.14);
  const target=arcPoint(cup,f.target,k,d*.211);
  const curl=arcPoint(cup,target,.517,d*.278,true);
  b.trail('sea',cup,curl,target,d*.289);
  b.plate('offerings',7,cup,d*.669,roll,1,.367);
  for(const sign of [-1,1]){
    const t=age*6.174+(sign>0?0:Math.PI);
    const p=add(target,Math.cos(t)*d*.117,Math.sin(t)*d*.047);
    b.glow('tide',p,d*sign*(.369+.126*strike),Math.sin(t)*.18,k,d*.326);
  }
}

function constraint(b:Cards){
  const {frame:f,layout:{center,d,age,flight,strike,wide}}=b;
  const k=smooth(flight);
  const head=add(f.target,0,-(f.arena?.unitW??d*.421)*.217);
  const lift=arcPoint(center,head,k,d*.541);
  const width=d*(.873+.113*f.windup-.518*smooth((k-.467)/.533)-.079*strike);
  b.glow('gold',lift,width*1.113,age*2.633,.756,wide?width*1.113:width*.495);
  b.ray('heaven',add(lift,0,-d*.671),lift,width*.659,k);
  for(let i=2;i>=0;i--){
    const bias=Math.sin(flight*Math.PI)*i;
    const rim=add(lift,0,-d*.104*bias);
    b.item(7,rim,width*(1+bias*.119),Math.sin(age*5)*.12*(1-k),i?bias*.327:1,.472);
  }
}

function blackWarrior(b:Cards){
  const {frame:f,layout:{center,d,side,flight}}=b;
  const w=d*(.822+.168*f.windup);
  const along=bearing(center,f.target);
  const k=smooth(flight);
  const goal=extend(f.target,along,-w*.428);
  const body=arcPoint(center,goal,k,d*.201);
  const theta=along-side*(1-k)*1.48;
  const point=extend(body,theta,w*.428);
  const wake=add(body,0,d*.232);
  b.glow('tide',wake,side*w*1.329,0,.955,w*.791);
  b.plate('instruments',15,body,w*side,side*.157*(k-.83),1,.47);
  b.trail('gold',add(center,0,-.488*w),add(body,side*.334*w,-.36*w),point,d*.243,.928);
  b.tipOf('prop_bajie_rake',point,w*1.129,theta,45/96);
}

const directions:Record<string,Direction>={
  fuxi:divination,baize:divination,hong_haier:chariot,leizhenzi:thunder,
  wen_zhong:thunder,yuanshi:thunder,tieshan:gale,tongtian:swordGate,
  yunxiao:tide,tang_sanzang:constraint,zhu_bajie:blackWarrior,
  nuwa:cardWard,guanyin:cardWard,jiang_ziya:cardWard,ao_bing:cardWard,
  laojun:cardWard,sha_wujing:cardWard,
  yang_jian:hunt,niu_mowang:hunt,zhao_gongming:hunt,shen_gongbao:hunt,
};

export function drawCardSkill(gl:GlEngine,f:MotionFrame){
  const a=f.action;
  const b=new Cards(gl,a.volley&&a.route==='chord'
    ? {...f,fade:1-smooth((a.time-a.contactAt-a.waveAt(f.receivers.length-1))/.216)}
    : forkFrame(f));
  if(b.alpha<.006)return;
  if(b.layout.strike && !a.support && !a.strikesUnit())b.layout.strike=0;
  gl.beginFxBatch();
  directions[b.layout.id](b);
  gl.flushFxBatch(f.action.time,false);
  gl.flushFxBatch(f.action.time,true);
  gl.drawProps(b.sprites);
}
