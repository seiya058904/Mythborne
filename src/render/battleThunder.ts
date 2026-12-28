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
  const dx=wings ? -sign*h*(i?.51:.158) : 0;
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

/** Follow the actual tilt and span of both painted wing variants. */
export function wingJoints(center:Point,width:number,height:number,roll:number):[Point,Point] {
  const ridge=extend(center,roll-Math.PI/2,height*.221);
  return [extend(ridge,roll,-width*.442),extend(ridge,roll,width*.442)];
}

/** Gather above a single target. Only drawDischarge may reach a card. */
export function stormFront(b:Brush, source:Point, alpha:number, roots?: [Point,Point]) {
  const f=b.frame,{action:a,launch:k}=f;
  const age=a.time-a.contactAt;
  const light=alpha*smooth(k*4)*(1-smooth((age+.09)/.19));
  if(light<.008)return;
  const wings=a.cast.deityId==='leizhenzi',edict=a.cast.deityId==='yuanshi';
  const h=f.arena?.unitH??118*f.scale, to=crown(f,f.target,h,0);
  const tint=wings?wind:edict?IVORY:storm;
  const t=smooth(k/.73);
  for(const side of wings?[-1,1]:[0]){
    const from=roots ? roots[side<0 ? 0 : 1] : source;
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
      const gutter=f.target.x+turn*h*.582;
      bend.x=Math.max(.07*f.width,Math.min(.93*f.width,bend.x+(gutter-bend.x)*t));
    }
    flow(b.gl,wings?(side<0 ? 'ice' : 'storm'):edict?'gold':'bolt',from,bend,tip,
      h*(wings?.316:.36),light*(1-.64*smooth((k-.72)/.28)),a.time*4,wings&&side>0 ? [.47,.81,1] : tint);
  }
  const charge=light*smooth((k-.52)/.24);
  b.star(to,h*(.21+.25*k),edict?GOLD:tint,charge,.76);
  if(edict) b.wisp(add(to,-h*.39,0),add(to,h*.39,0),GOLD,charge,h*.061);
}

// A deterministic, branched return stroke. The front of the stroke always
// ends at the sampled tip. No new noise while the hit is held or paused.
const offsets=[-.064,.052,.013,.122,-.054,.025,0];
function fork(b:Brush, from:Point, tip:Point, h:number, i:number, light:number, tone:RGB) {
  const length=span(from,tip);
  if(length<5)return;
  const angle=bearing(from,tip)+Math.PI/2;
  const grain=Math.min(length,h)*(i%2===0?1:-1);
  let last=from;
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

/** Charge runs along the gutter above each row before the branch turns
 * down. Only the descending stroke can touch a card. */
function leader(b:Brush,top:Point,h:number,i:number,local:number,tint:RGB) {
  if (!i || local<=-.411 || local>=-.056 || b.gl.qualityTier==='low') return;
  const f=b.frame;
  const side=top.x>f.target.x?1:-1;
  const distance=Math.min(1.73*h,Math.max(.58*h,Math.abs(top.x-f.target.x)));
  const origin=top.x-side*distance;
  const head=smooth((local+.411)/.256), tail=smooth((local+.193)/.137);
  const brightness=smooth((local+.411)/.107)*(1-smooth((local+.159)/.103));
  const point=(u:number)=>({
    x:origin+side*distance*u,
    y:top.y+h*(.073*Math.sin(12.17*u+i*2.162)-.052)*Math.sin(Math.PI*u)
  });
  let last=point(tail);
  for(let j=1;j<=5;j++){
    if(j/5<=tail) continue;
    const k=Math.min(j/5,head);
    const at=point(k);
    b.wisp(lerpPoint(last,at,-.16),lerpPoint(last,at,1.09),j%2?tint:IVORY,brightness,h*(j%2?.081:.057));
    last=at;
    if(k>=head)break;
  }
  b.star(last,h*.147,tint,brightness,.46);
}

/** The discharge splits around the number. Wind throws a pair of gilt
 * vanes, a decree draws parallel gold strokes, and the whip crack forks. */
function returnStroke(b:Brush,p:Point,h:number,local:number,wings:boolean,edict:boolean,tint:RGB) {
  const t=local/.32;
  if (t<0 || t>=1) return;
  const spread=1-(1-t)**3, light=1-smooth((t-.16)/.84);
  for(const side of [-1,1]) {
    const edge=add(p,side*h*(.19+spread*.243),h*(.19-.29*spread));
    const top=add(edge,side*h*(edict?0:.103),-h*(.16+.183*spread));
    b.wisp(edge,top,side<0?tint:IVORY,light,h*(wings?.055:.072));
    if(b.gl.qualityTier==='low')continue;
    if(wings) {
      const at=lerpPoint(edge,top,.44);
      b.quad(at,h*(.27+.123*spread),h*.132,side<0?wind:[.281,.593,1],light,
        bearing(edge,top)+side*(.33-.72*t),43,side,false);
    }else {
      const spark=add(edge,-side*h*.119,h*(edict?.063:.14));
      b.wisp(spark,edge,tint,light*.89,h*.042);
    }
  }
}

/** Spell-clock time is relative to this recipient's recoil, never to
 * the start of the whole volley. Different fronts share that same clock. */
export function drawDischarge(b:Brush, p:Point, h:number, i:number, local:number) {
  if(local<=-.411 || local>=.32)return;
  const f=b.frame, id=f.action.cast.deityId;
  const struck=f.action.strikesUnit(i);
  if(local>=0 && !struck)return;
  const wings=id==='leizhenzi', edict=id==='yuanshi';
  const tint=edict?GOLD:wings?wind:id==='wen_zhong'?storm:f.action.technique.color;
  if(local>=.288) return returnStroke(b,p,h,local,wings,edict,tint);
  const top=crown(f,p,h,i);
  leader(b,top,h,i,local,tint);
  if(local<=-.194)return;
  const growth=smooth((local+.194)/.194);
  const light=smooth((local+.194)/.096)*(1-smooth((local-.018)/.24));
  // The core reaches the card on contact, then drains towards that same
  // point. A short rear lane must not get a full-width pillar of light.
  const tip=lerpPoint(top,p,growth*growth*(struck?1:.43));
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
  returnStroke(b,p,h,local,wings,edict,tint);
}
