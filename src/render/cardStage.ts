import { add, bearing, extend, span, WHITE, Brush } from './battleBrush';
import { lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { flow, jet, lightMap, type LightMap, type Current } from './battleVision';
import type { BattleSheet, GlEngine } from './glEngine';

// Miniatures are cut away below the horizon. Leave all six unit slots visible.
// The first number identifies the scene, the second places its centre of mass.
const sets: Record<string,[number,number]> = {
  sun_wukong:[0,.23],nezha:[7,.29],yang_jian:[0,.317],hou_yi:[4,.376],
  pangu:[1,.335],xingtian:[11,.283],niu_mowang:[1,.341],
  tongtian:[11,.239],yuanshi:[5,.317],fuxi:[8,.247],baize:[3,.279],
  yunxiao:[2,.348],shen_gongbao:[10,.315],tieshan:[3,.326],leizhenzi:[5,.297],
  hong_haier:[4,.362],jiang_ziya:[9,.311],laojun:[8,.352],nuwa:[3,.341],
  zhao_gongming:[0,.293],wen_zhong:[5,.338],sha_wujing:[2,.283],tang_sanzang:[8,.332],
  zhu_bajie:[2,.35],ao_bing:[6,.313],guanyin:[7,.311],
};

export function cardScenery(gl:GlEngine,f:MotionFrame) {
  const {action:a,windup,launch,width,height}=f;
  if(!windup||f.reduced||a.cast.skillKind!=='exclusive')return;
  const set=sets[a.cast.deityId];
  if(!set)return;
  const [index,h]=set;
  const wide=f.arena?.split;
  const {age,side}=cardLayout(f);
  const show=smooth(age/.367);
  const thrown=a.index?1:smooth(launch);
  const dim=show*f.fade*(1-.317*thrown);
  if(dim<.004)return;
  const x=width*.5+side*width*(wide?.084:.068)*(thrown-.65);
  const y=height*(wide?h:mix(.381,.462,(h-.215)*6.1))+Math.min(width,height)*.078*(1-show);
  const w=Math.min(width*(wide?.762:1.284),height*(wide?1.48:.88))*(.92+.08*show+.045*thrown);
  const opacity=dim*(wide?.763:.584);
  const tint:RGB=index===7||index===6?[.824,.843,.894]:[.974,.957,.916];
  gl.drawPlate('terraces',index,x,y,w,w*350/606,0,opacity,tint,.12+show*.927,.25*show*(1-thrown),age);
}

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
    this.alpha=this.layout.show*f.fade;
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
