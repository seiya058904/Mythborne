import { add, bearing, extend, span, WHITE, Brush } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { flow, jet, lightMap, revealCast, type LightMap, type Current } from './battleVision';
import type { BattleSheet, GlEngine } from './glEngine';

/** A prop may traverse a column during its release. The staging point stays
 * stable until the end of the technique, even if a victim perishes early. */
export function cardLayout(f:MotionFrame) {
  const {action:a,home,width,height,windup}=f;
  const id=a.cast.deityId;
  const wide=!!f.arena?.split;
  const up=home.y>height*.5;
  const side=wide?home.x<width*.5?1:-1:f.side;
  const age=a.time-a.windupAt;
  const d=Math.min(width*(wide?.294:.612),height*(wide?.397:.33));
  const a0=wide?height*.446:height*(a.support?up?.383:.524:up?.525:.38);
  const x=width*.5-side*(wide?width*(a.support?-.017:.083):0);
  const point={x,y:a0};
  const show=smooth(windup*1.345);
  const center=lerpPoint(lerpPoint(home,point,.551),point,show);
  center.y-=Math.sin(show*Math.PI)*d*.166;
  // The lotus, burner and flag stand on the lower rim of the altar.
  // Raise their common origin, including the relay's furnace mouth.
  if(!wide && up && a.support){
    if(id==='guanyin'||id==='laojun'||id==='jiang_ziya'){
      const front=f.arena?.coordinates('player',1).y??height*.54;
      center.y-=Math.max(.167*d,Math.min(.284*d,a0+.707*d-front))*show;
    }else if(id==='ao_bing')center.y-=d*.096*show;
  }
  const flight=a.index?1:f.launch;
  const strike=a.phase==='approach'?0:1-smooth((a.time-a.contactAt)/.237);
  return {age,d,id,center,side,wide,up,flight,show,strike};
}

export class Cards extends Brush {
  readonly layout:ReturnType<typeof cardLayout>;
  readonly alpha:number;
  constructor(gl:GlEngine,f:MotionFrame) {
    super(gl,f);
    this.layout=cardLayout(f);
    this.alpha=this.layout.show*f.fade*revealCast(f);
  }
  // The size of the painter's square is in scene units. Reflect the ink
  // and its glint together. No lighting halo is baked into the alpha edge.
  plate(key:BattleSheet,index:number,p:Point,w:number,rot=0,power=1,shine=.235,h=Math.abs(w),tint:RGB=WHITE) {
    this.gl.drawPlate(key,index,p.x,p.y,w,h,rot,power*this.alpha,tint,1,shine,this.layout.age);
  }
  item(index:number,p:Point,w:number,rot=0,power=1,shine=.235,h=Math.abs(w)) {
    this.plate('instruments',index,p,w,rot,power,shine,h);
  }
  glow(id:LightMap,p:Point,w:number,rot=0,power=1,h=Math.abs(w),tint:RGB=WHITE) {
    lightMap(this.gl,id,p,w,h,rot,power*this.alpha,tint);
  }
  trail(id:Current,p:Point,q:Point,r:Point,width:number,power=1){
    flow(this.gl,id,p,q,r,width,power*this.alpha,this.layout.age*7.318);
  }
  ray(id:LightMap,from:Point,to:Point,w:number,power=1,tint:RGB=WHITE) {
    jet(this.gl,id,from,to,w,power*this.alpha,tint);
  }

  // The leading pixel is fixed to the event, regardless of local prop rotation.
  tipOf(key:string,tip:Point,w:number,theta:number,edge:number,power=1){
    this.sprite(key,extend(tip,theta,-w*edge),w,theta,this.alpha*power);
  }
}

export function arcPoint(start:Point,end:Point,t:number,arc:number,normal=false){
  const offset=-Math.sin(t*Math.PI)*arc;
  const p=lerpPoint(start,end,t);
  if(normal && span(start,end)>1)return extend(p,bearing(start,end)+Math.PI*.5,offset);
  return add(p,0,offset);
}
