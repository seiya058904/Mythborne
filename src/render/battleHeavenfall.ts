import type { GlEngine } from './glEngine';
import { add, bearing, Brush, extend, span, TAU, WHITE } from './battleBrush';
import { lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { invocation, jet, lightMap } from './battleVision';
import { martialPose } from './battleMartial';

// The cutting edge, the sun medallion and the butt all belong to the same
// rigid object. The two paintings have different cutting edges.
export function genesisPose(f: MotionFrame, launch = f.launch) {
  const {width, height, target, action:a} = f;
  const wide = f.arena?.split ?? width > height*1.23;
  const side = wide && f.home.x > width / 2 ? -1 : 1;
  const {rise} = invocation(f);
  const t = smooth((launch - .17) / .83) ** 1.76;
  const size = Math.min(width * (wide ? .54 : 1.035), height * (wide ? .775 : .568)) *
    (a.cast.skillKind === 'ultimate' ? 1 : .74);
  const age = Math.max(0, a.time - a.contactAt);
  const recoil = Math.sin(Math.min(1, age / .345) * Math.PI) * Math.exp(-age * 5);
  const approach = wide ? 1.39 : f.home.y>target.y ? .197 : 2.913;
  const angle = side * (mix(-.31 - .48 * rise - .16 * Math.sin(launch * Math.PI), approach, t) - recoil * .155);
  const local = (x: number, y: number) => {
    const u = side * size * (x - 208) / 1000, v = size * (y - 500) / 1000;
    return {x:u*Math.cos(angle) - v*Math.sin(angle), y:u*Math.sin(angle) + v*Math.cos(angle)};
  };
  const blade = a.awakened ? local(385,221) : local(375,177);
  const start = {x:width*(wide?.5-.038*side:.46), y:height*(wide?.484:.464)+size*(.12*(1-rise)-.021*rise)};
  const center = lerpPoint(start,add(target,-blade.x,-blade.y-recoil*size*.076),t);
  center.y -= size*.147*Math.sin(t*Math.PI);
  const at = (q:Point) => add(center,q.x,q.y);
  return { size, side, angle, center, edge:at(blade), core:at(local(a.awakened?192:246,165)), age };
}

/** A short, deterministic ballistic spray, adapted from PixelFX's water
 * drops and small explosion. Sample positions directly from the spell clock
 * so a hit stop freezes droplets, and rotating the board refits the splash. */
export function fragments(b:Brush, at:Point, unit:number, age:number, water:boolean, tone:RGB, count:number) {
  if (age<0 || age>.74) return;
  for (let i=0;i<count;i++) {
    const u=(i*.618034+.17)%1;
    const life=.34+.39*((i*.75391+.391)%1);
    const t=age/life;
    if (t>1) continue;
    const dx=unit*(u-.5)*1.88;
    const lift=unit*life*(.82+.69*((i*.4321)%1));
    const p=add(at,dx*t,-4*lift*t*(1-t)+unit*t*.22);
    const angle=Math.atan2(4*lift*(2*t-1)+unit*.22,dx);
    const w=Math.max(2.3,unit*(.023+u*.032)*(1-t*.65));
    const alpha=1-smooth((t-.49)/.51);
    b.quad(p,w*(water?2.25:1.42),w,water&&i%3?WHITE:tone,alpha,angle,64,u,false);
  }
}

function flush(b:Brush) {
  b.gl.flushFxBatch(b.frame.action.time,false);
  b.gl.flushFxBatch(b.frame.action.time,true);
}

/** A rigid blade, a trail sampled from its own edge, then fractures through
 * the actual formation. No scenery pass and no halo around the silhouette. */
export function drawGenesis(gl:GlEngine,f:MotionFrame) {
  const {action:a,target,launch:k}=f;
  const {age:clock,rise}=invocation(f);
  const {size:d,side,angle,center,edge,core,age}=genesisPose(f);
  const tone:RGB=a.awakened?[1,.545,.09]:[.233,.96,.79];
  const alpha=smooth(clock/.34)*(1-smooth((age-.06)/.31));
  const b=new Brush(gl,f);
  gl.beginFxBatch();
  if (alpha>.003) {
    const charge=rise*(1-smooth(k));
    b.star(core,d*.175,tone,charge,clock*.77);
    for(let i=0;i<9;i++) {
      const t=(i/9+clock*.893)%1;
      const p=extend(core,i*2.4+clock*.54,d*(.05+.285*(1-t)));
      b.wisp(extend(p,i*2.4+clock*.54,d*.058),p,tone,charge*Math.sin(t*Math.PI)*.92,d*.014);
    }
    if(k>.33) {
      const prev=genesisPose(f,Math.max(.23,k-.33)),mid=genesisPose(f,Math.max(.23,k-.165));
      b.ribbon(prev.edge,mid.edge,edge,d*.239,tone,alpha*.91);
      b.ribbon(prev.core,mid.core,core,d*.049,tone,alpha*.82);
    }
  }
  if(a.phase!=='approach' && age<=1.3) {
    const unit=f.arena?.unitH??118*f.scale;
    if(!a.volley){
      const reach=1-(1-smooth(age/.372))**2;
      for(const sign of [-1,1]){
        const point=add(target,side*sign*unit*.813,-sign*unit*.39);
        const p=lerpPoint(target,point,.5);
        gl.pushFxQuad(p.x,p.y,span(target,point),unit*.245,[...tone,1-smooth((age-.424)/.83)],
          bearing(target,point),67,reach,sign+1.57,false);
      }
      fragments(b,target,unit*1.21,age,false,tone,26);
    }
    b.star(target,unit*(a.volley?.68:1.13),tone,1-smooth(age/.26),angle);
  }
  flush(b);
  if(alpha>.003) {
    gl.drawPlate('genesis',Number(a.awakened),center.x,center.y,side*d*.416,d,angle,alpha,WHITE,1,.52*rise*(1-k),clock);
    lightMap(gl,'gold',edge,d*.238,d*.18,angle,alpha*.52,tone);
  }
}

function strikeFront(gl:GlEngine,p:Point,origin:Point,width:number,unit:number,local:number,i:number,tone:RGB,water:boolean) {
  // A fissure can vanish under the HP bar. Carry its leading edge up
  // through the lower half of the actual victim before the amount opens.
  if (local>=-.148 && local<.196) {
    const side = Math.abs(p.x-origin.x)<width*.31 ? (i%2?1:-1) : Math.sign(p.x-origin.x);
    const travel=smooth((local+.148)/.162);
    const mark=add(p,-side*width*.286*(1-travel),unit*(.583-.506*travel));
    const gain=smooth((local+.148)/.052)*(1-smooth((local-.021)/.175));
    gl.pushFxQuad(mark.x,mark.y,width*(.81+.53*travel),unit*(water?.51:.68),
      [...tone,gain],side*(water?.113:.423),70,travel,(water?-1:1)*(i+.57),false);
  }
}

// One continuous pressure front. The same radius drives the luminous lip,
// the cracks, card recoil, damage and the HUD. No per-target axe strokes.
function pressure(gl:GlEngine,f:MotionFrame,age:number,unit:number,tone:RGB,water:boolean) {
  const a=f.action;
  const reach=a.waveRadius(age);
  if (reach<=0 || reach>1.25 || !f.receivers.length) return;
  const extent=Math.max(...f.receivers.map(p=>span(f.target,p)));
  if(extent<2)return;
  const radius=extent*reach;
  const fade=smooth(age/.124)*(1-smooth((reach-.92)/.33));
  const width=unit*(water?.29:.194);
  const d=2*(radius+width);
  gl.pushFxQuad(f.target.x,f.target.y,d,d,[...tone,fade*(water?.85:.79)],0,71,
    radius/(radius+width),water?-1:1,false);
}

function groundWave(gl:GlEngine,f:MotionFrame,age:number,unit:number,water:boolean){
  if(age<0)return;
  const a=f.action;
  const tone:RGB=water?[.14,.792,1]:a.awakened?[1,.567,.092]:[.218,.987,.759];
  const origin=f.target;
  const b=new Brush(gl,f);
  const reach=a.waveRadius(age);
  const radius=reach*Math.max(0,...f.receivers.map(p=>span(origin,p)));
  gl.beginFxBatch();
  pressure(gl,f,age,unit,tone,water);
  for(const [i,p] of f.receivers.entries()){
    const local=age-a.waveAt(i);
    const length=span(origin,p);
    if(local>.53) continue;
    if(!water && length>2 && radius>0){
      const at=lerpPoint(origin,p,.5);
      gl.pushFxQuad(at.x,at.y,length,unit*.143,[...tone,.76*(1-smooth(local/.38))],
        bearing(origin,p),67,Math.min(1,radius/length),i+.57,false);
    }
    if(local<0)continue;
    const t=local/.53;
    const root=length<2;
    const foot=add(p,0,unit*.29);
    const angle=root?0:bearing(origin,p)+TAU*.25;
    const edge=length>2?lerpPoint(p,origin,-.14*smooth(t*2)):foot;
    gl.pushFxQuad(edge.x,edge.y,unit*(.53+.37*smooth(t*2.17)),unit*(water?.34:.195),
      [...tone,1-smooth((t-.15)/.7)],angle,69,t,(water?-1:1)*(i+.57),false);
    fragments(b,p,unit*(root?.98:.48),local,water,tone,root?17:6);
  }
  flush(b);
}

/** The impact is local to the currently reading card. Preserve the centre
 * for type and leave the rest of the field undisturbed. */
export function drawWave(gl:GlEngine,f:MotionFrame) {
  const {action:a,receivers,launch:k}=f;
  const age=a.time-a.contactAt;
  if(!a.volley || k<.34 || age>a.sweepTime+.52)return;
  const size=f.arena?.unitH??118*f.scale;
  if(a.cast.deityId==='pangu'||a.cast.deityId==='zhu_bajie')
    return groundWave(gl,f,age,size,a.cast.deityId==='zhu_bajie');
  const {delivery,color,motif}=a.technique;
  const water=delivery==='water'||motif==='river';
  const tone:RGB=water?[.26,.818,1]:color;
  const b=new Brush(gl,f);
  gl.beginFxBatch();
  if(delivery!=='bolt')pressure(gl,f,age,size,tone,water);
  for (const [i,p] of receivers.entries()) {
    const local=age-a.waveAt(i);
    if(local<-.151||local>.75)continue;
    const tip=add(p,0,.174*size);
    const t=local+.032;
    if(delivery==='bolt' && local<.15){
      const n=i*TAU/receivers.length;
      const cloud={x:p.x+size*.264*Math.sin(n*2.61),y:p.y-Math.min(size*1.65,p.y*.713)};
      const fall=lerpPoint(cloud,p,smooth((local+.15)/.15)**2);
      jet(gl,'bolt',cloud,fall,size*.58,1-smooth(local/.15),color);
    }
    const burst=delivery==='fire'||delivery==='void'||motif==='ember'||motif==='convoy';
    const cut=!burst && delivery!=='bolt';
    if(cut)strikeFront(gl,p,f.target,f.arena?.unitW??size*.755,size,local*1.4,i,tone,water);
    if(t<0)continue;
    if(t<.38 && burst) {
      gl.pushFxQuad(tip.x,tip.y,size*1.36,size*1.12,[...tone,.91],i*.371,68,t/.38,i,false);
    }
    // A thunder strike ends in a white fork. Blades and waves already
    // have their own contact silhouette. Keep the same physical timing.
    if(delivery==='bolt'){
      const glint=1-smooth(Math.abs(local)/.202);
      b.star(tip,size*.62,tone,glint,i*.24);
      b.wisp(add(tip,-.41*size,0),add(tip,.41*size,0),tone,glint,size*.111);
    }
    fragments(b,tip,size*.52,local,water,tone,water?8:5);
  }
  flush(b);
}

// In portrait the idle rake otherwise already covers the forward rank.
// Pull the whole shaft back, sampling the very same arc for its nine tines.
function riverPose(f:MotionFrame,k:number,wide:boolean){
  const {rod,prop,drive}=martialPose(f,k);
  if(!wide){
    const dy=(f.home.y>f.target.y?1:-1)*f.height*.089*(1-drive);
    rod.center.y+=dy;
    rod.tip.y+=dy;
    rod.pivot.y+=dy;
  }
  return {rod,prop};
}

/** Throw an animated swell from beneath the rake. The crest advances,
 * folds and becomes spray at the point actually struck. */
export function drawRiver(gl:GlEngine, f:MotionFrame) {
  const {action:a,width:w,height:h,home,target,launch:k}=f;
  const {age,rise}=invocation(f);
  const t=a.time-a.contactAt;
  const back=t-(a.volley&&f.receivers.length?a.waveAt(f.receivers.length-1):0);
  if(age<=0 || back>1.57)return;
  const wide=f.arena?.split??w>h;
  const side=wide?(home.x<w*.5?1:-1):(target.y<h*.5?1:-1);
  const d=Math.min(w*(wide?.414:.802),h*(wide?.655:.42))*(a.cast.skillKind==='ultimate'?1:.82);
  const unit=f.arena?.unitH??116*f.scale;
  const alpha=smooth(age/.32)*(1-smooth((t-.048)/.354));
  const blue:RGB=[.251,.796,1];
  const b=new Brush(gl,f);
  gl.beginFxBatch();
  const pose=riverPose(f,k,wide);
  if(alpha>.003){
    const tip=pose.rod.tip;
    const cast=rise*.235+.765*smooth((k-.19)/.81)+smooth(t/.345)*.45;
    const size=d*(.63+.27*rise+.14*smooth(k));
    const p=add(tip,-side*size*(.081+.192*k),size*(-.113+.068*k));
    p.y=Math.min(h*.789-size*.181,p.y);
    gl.pushFxQuad(p.x,p.y,size,size*.576,[...blue,.94*alpha],side*(.186-.18*k),66,cast,side,false);
    if(k>.34){
      const past=riverPose(f,k-.28,wide).rod;
      const mid=riverPose(f,k-.14,wide).rod;
      for(let i=-4;i<=4;i++){
        const tine=(rod:typeof past)=>extend(rod.tip,rod.angle+Math.PI/2,i*size*.024);
        b.wisp(tine(past),tine(mid),blue,alpha*.47,size*.019);
        b.wisp(tine(mid),tine(pose.rod),i%2?WHITE:blue,alpha*.9,size*.021);
      }
    }
    b.star(tip,d*.14,blue,alpha*rise*(.32+.68*smooth(k)),pose.rod.angle);
  }
  if(!a.volley)fragments(b,target,unit*1.08,t,true,blue,32);
  if(back>.09){
    const ret=smooth((back-.09)/.792);
    const tip=lerpPoint(target,home,ret);
    const arc=add(lerpPoint(target,tip,.5),0,d*.157);
    b.ribbon(target,arc,tip,unit*.24,blue,Math.sin(ret*Math.PI)*.834);
    b.star(tip,unit*.41,blue,Math.sin(ret*Math.PI),t);
    const ward=smooth((back-.53)/.397)*(1-smooth((back-.991)/.57));
    b.quad(add(home,0,unit*.337),unit*1.183,unit*.293,blue,ward,0,1,4);
  }
  flush(b);
  if(alpha>.003) {
    const rod=pose.rod;
    gl.drawProps([{propId:pose.prop,...rod.center,w:rod.width,h:rod.width*.5,
      rot:rod.angle,tint:[1,1,1,alpha]}]);
  }
}
