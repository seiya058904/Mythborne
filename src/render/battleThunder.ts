import { add, bearing, extend, GOLD, IVORY, span, WHITE, type Brush } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { flow, jet } from './battleVision';

const wind: RGB = [.17,.96,.92];
const storm: RGB = [.58,.44,1];

// The cast and the first descending stroke share one point above the
// primary card. The back row needs room below the speed controls.
function crown(f:MotionFrame, p:Point, h:number, i:number) {
  const wings=f.action.cast.deityId==='leizhenzi';
  const sign=p.x===f.target.x ? f.side : Math.sign(p.x-f.target.x);
  const dx=wings ? -sign*h*(i?.51:.34) : 0;
  const top=f.arena?.split ? Math.min(60,f.height*.10) : Math.min(100,f.height*.115);
  let room=Math.max(h*.39,p.y-top);
  // Make the second row fire from the lane between cards. Even if the
  // upper card is not a recipient, it must not look like a false strike.
  if(f.arena){
    const team=f.arena.split ? (p.x>f.width*.5?'enemy':'player') : (p.y<f.height*.5?'enemy':'player');
    const front=f.arena.coordinates(team,1).y, back=f.arena.coordinates(team,4).y;
    const gap=p.y-Math.min(front,back);
    if(gap>h*.63) room=Math.min(room,Math.max(.5*h,(gap-h*.07)*.5));
  }
  return add(p,dx,-Math.min(room,h*(i?.91:1.61)));
}

/** Gather above a single target. Only drawDischarge may reach a card. */
export function stormFront(b:Brush, source:Point, reach:number, alpha:number) {
  const f=b.frame,{action:a,launch:k}=f;
  const age=a.time-a.contactAt;
  const light=alpha*smooth(k*4)*(1-smooth((age+.09)/.19));
  if(light<.008)return;
  const wings=a.cast.deityId==='leizhenzi',edict=a.cast.deityId==='yuanshi';
  const h=f.arena?.unitH??118*f.scale, to=crown(f,f.target,h,0);
  const tint=wings?wind:edict?IVORY:storm;
  const t=smooth(k/.73);
  for(const side of wings?[-1,1]:[0]){
    const from=add(source,side*reach*.68,-Math.abs(side)*reach*.12);
    const tip=lerpPoint(from,to,t);
    const bend=lerpPoint(from,tip,.5);
    if(f.arena?.split){
      // On desktop carry the charge through the empty lane. A high arc
      // here would rake the faces in the far row on the way to the boss.
      bend.y=f.target.y-to.y<h*.85 ? bend.y+(to.y-bend.y+side*h*.063)*t
        : Math.max(f.height*.09,bend.y-h*.56*t);
    }else{
      // Portrait approaches from below. Curl around the leading card.
      const turn=side || (f.target.x>f.width*.5?-1:1);
      bend.x=Math.max(.09*f.width,Math.min(.91*f.width,bend.x+turn*h*.58*t));
    }
    flow(b.gl,wings?'storm':edict?'gold':'bolt',from,bend,tip,
      h*(wings?.27:.36),light*(1-.74*smooth((k-.68)/.32)),a.time*4,tint);
  }
  const charge=light*smooth((k-.52)/.24);
  b.star(to,h*(.22+.23*k),edict?GOLD:tint,charge,.76);
  if(edict) b.wisp(add(to,-h*.39,0),add(to,h*.39,0),GOLD,charge,h*.061);
}

// A deterministic, branched return stroke. The front of the stroke always
// ends at the sampled tip. No new noise while the hit is held or paused.
function fork(b:Brush, from:Point, tip:Point, h:number, i:number, light:number, tone:RGB) {
  const length=span(from,tip);
  if(length<5)return;
  const angle=bearing(from,tip)+Math.PI/2;
  const grain=Math.min(length,h)*(i%2===0?1:-1);
  let last=from;
  const offsets=[-.064,.052,.013,.122,-.054,.025,0];
  for(let j=0;j<offsets.length;j++) {
    const p=extend(lerpPoint(from,tip,(j+1)/offsets.length),angle,grain*offsets[j]);
    b.wisp(last,p,tone,light*.87,h*.087);
    b.wisp(last,p,WHITE,light,h*.032);
    if((j===1||j===4)&&b.gl.qualityTier!=='low') {
      const sign=j===1?1:-1;
      const spur=add(p,grain*sign*.168,length*.064);
      b.wisp(p,spur,tone,light*.82,h*.035);
      b.wisp(spur,add(spur,grain*sign*.081,length*.137),tone,light*.68,h*.021);
    }
    last=p;
  }
}

/** Spell-clock time is relative to this recipient's recoil, never to
 * the start of the whole volley. Different fronts share that same clock. */
export function drawDischarge(b:Brush, p:Point, h:number, i:number, local:number) {
  if(local<=-.194 || local>=.288)return;
  const f=b.frame, id=f.action.cast.deityId;
  const wings=id==='leizhenzi', edict=id==='yuanshi';
  const tint=edict?GOLD:wings?wind:id==='wen_zhong'?storm:f.action.technique.color;
  const growth=smooth((local+.194)/.194);
  const light=smooth((local+.194)/.096)*(1-smooth((local-.018)/.24));
  const top=crown(f,p,h,i);
  // The core reaches the card on contact, then drains towards that same
  // point. A short rear lane must not get a full-width pillar of light.
  const tip=lerpPoint(top,p,growth*growth);
  const drain=smooth((local-.039)/.189);
  const root=lerpPoint(top,p,drain*.86);
  const width=Math.min(h*(i?.66:.94),span(top,p)*(edict?.94:.84));
  const core=width*(.46+.54*growth)*(1-.57*drain);
  jet(b.gl,edict?'heaven':'bolt',root,tip,core,light*(edict?.87:.73),edict?IVORY:WHITE);
  if(edict){
    for(const d of [-1,1]) {
      const x=d*core*.136;
      b.wisp(add(root,x,0),tip,GOLD,light,h*.038);
    }
  }else if(wings){
    const slope=bearing(top,p)+Math.PI/2;
    for(const d of [-1,1]){
      const bow=extend(lerpPoint(root,tip,.51),slope,d*core*.307*growth);
      b.ribbon(root,bow,tip,h*.067,d<0?wind:IVORY,light);
    }
  }else fork(b,root,tip,h,i,light,tint);
  if(local<0)return;
  const spark=1-smooth(local/.288);
  const angle=wings?bearing(top,p):edict?Math.PI/4:0;
  const mark=Math.min(width,h*.68)*(1-.54*drain);
  b.star(p,mark*.72,tint,spark*.72,angle);
  b.wisp(extend(p,angle,-mark*.47),extend(p,angle,mark*.47),edict?IVORY:tint,spark*.76,h*.061);
}
