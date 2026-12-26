import type { GlEngine } from './glEngine';
import { add, bearing, Brush, extend, forkFrame, span, TAU, WHITE } from './battleBrush';
import { clamp, lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { drawDischarge } from './battleThunder';
import { invocation, lightMap, revealCast } from './battleVision';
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
  const alpha=revealCast(f)*smooth(clock/.34)*(1-smooth((age-.06)/.31));
  const b=new Brush(gl,f);
  gl.beginFxBatch();
  if (alpha>.003) {
    const charge=rise*revealCast(f)*(1-smooth(k));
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

// One continuous pressure front. The same radius drives the luminous lip,
// the cracks, card recoil, damage and the HUD. No per-target axe strokes.
function pressure(gl:GlEngine,f:MotionFrame,age:number,unit:number,tone:RGB) {
  const a=f.action;
  const reach=a.waveRadius(age);
  if (reach<=0 || reach>1.25 || !f.receivers.length) return;
  const extent=Math.max(...f.receivers.map(p=>span(f.target,p)));
  if(extent<2)return;
  const radius=extent*reach;
  const fade=smooth(age/.124)*(1-smooth((reach-.92)/.33));
  const width=unit*.194;
  const d=2*(radius+width);
  gl.pushFxQuad(f.target.x,f.target.y,d,d,[...tone,fade*.79],0,71,
    radius/(radius+width),1,false);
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
  if(!water)pressure(gl,f,age,unit,tone);
  for(const [i,p] of f.receivers.entries()){
    const local=age-a.waveAt(i);
    const length=span(origin,p);
    if(local>.53) continue;
    if(water && length>2 && radius>0 && local<.25){
      // The rake sends a separate curling rush down each occupied channel.
      const u=clamp(radius/length),tail=clamp((radius-unit*.98)/length);
      const at=(k:number)=>add(lerpPoint(origin,p,k),0,-unit*.217*Math.sin(Math.PI*k));
      const head=at(u),gain=smooth(u*4)*(1-smooth(local/.25));
      b.ribbon(at(tail),at((tail+u)*.5),head,unit*.276,tone,gain*.83);
      b.wisp(at((tail+u)*.5),head,WHITE,gain*.82,unit*.068);
      b.quad(head,unit*.641,unit*.43,tone,gain,bearing(origin,p),66,i%2?-1:1,false);
    }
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

/** Evaluate every branch against the same clock as the target's HP.
 * Spells leave a shared source and bend differently in flight. */
export function spellPath(route:MotionFrame['action']['route'],origin:Point,p:Point,i:number,size:number,t:number) {
  const wave=Math.sin(Math.PI*t);
  const side=i%2?-1:1;
  if(route==='drops')return add(lerpPoint(origin,p,t*t),side*size*.217*wave,-size*.77*wave);
  if(route==='gust')return add(lerpPoint(origin,p,t),-size*.68*wave,size*.14*Math.sin(t*TAU));
  if(route==='seals')return add(lerpPoint(origin,p,t),side*size*.36*wave,-size*.19*Math.sin(t*TAU));
  return add(lerpPoint(origin,p,t**1.31),side*size*.21*wave,-size*(.38+.144*(i%3))*wave);
}

function castBranch(b:Brush,source:Point,p:Point,i:number,local:number,size:number,tone:RGB){
  const a=b.frame.action, route=a.route;
  const flame=a.cast.deityId==='hong_haier';
  const flight=.29+.034*Math.min(i,3);
  if(local< -flight||local>.291)return;
  const t=clamp(1+local/flight);
  const tail=clamp(1+(local-.179)/flight);
  const at=(k:number)=>spellPath(route,source,p,i,size,k);
  const head=at(t),back=at(tail),mid=at((t+tail)*.5);
  const angle=bearing(at(Math.max(0,t-.044)),head);
  const gain=smooth(t*4)*(1-smooth(local/.22));
  const pulse=1-smooth(local/.268);
  if(route==='gust'){
    const dir=i%2?-1:1;
    b.ribbon(back,add(mid,0,dir*size*.13),head,.105*size,tone,.87*gain);
    b.ribbon(back,add(mid,0,dir*size*.19),head,.025*size,WHITE,gain);
    if(local>=0){
      const u=local/.291;
      const lip=add(p,size*(u-.32),0);
      b.ribbon(add(lip,0,-size*.31),add(lip,size*.235,-.065*size),add(lip,0,.27*size),size*.111,tone,pulse);
    }
    return;
  }
  b.ribbon(back,mid,head,(flame?.177:.114)*size,tone,gain*.91);
  if(route==='seals'){
    b.sprite('prop_talisman_seal',head,size*(.206+.111*t),Math.sin(i+t*TAU)*.32,gain);
    if(local>=0)b.quad(p,size*.747,size*.563,tone,pulse,-.16,70,i+.51,false);
  } else if(route==='drops'){
    b.wisp(mid,head,WHITE,gain*.85,size*.079);
    b.quad(head,size*.223,size*.161,tone,gain,angle,64,i*.193,false);
    if(local>=0)lightMap(b.gl,'tide',p,size*.62,size*.382,0,pulse*.77);
  } else if(flame){
    b.quad(head,size*.44,size*.317,tone,gain,angle,68,t,false);
    b.star(head,size*.208,[1,.816,.265],gain,angle);
    if(local>=0)b.gl.pushFxQuad(p.x,p.y,size*.89,size*.828,[...tone,pulse],i*.57,68,local/.291,i,false);
  } else {
    b.sprite('prop_stone_violet',head,size*.25,t*3.1,gain);
    if(local>=0)lightMap(b.gl,'nightLotus',p,size*.681,size*.72,angle,pulse*.77);
  }
}

export function drawWave(gl:GlEngine,f:MotionFrame) {
  const {action:a,receivers,launch:k}=f;
  const age=a.time-a.contactAt;
  if(!a.volley || k<.24 || age>a.sweepTime)return;
  const size=f.arena?.unitH??118*f.scale;
  const route=a.route;
  if(route==='fault'||route==='tide')return groundWave(gl,f,age,size,route==='tide');
  const b=new Brush(gl,f);
  const tone=a.technique.color;
  const source=forkFrame(f).target;
  gl.beginFxBatch();
  for (const [i,p] of receivers.entries()) {
    const local=age-a.waveAt(i);
    if(local<-.488||local>.74)continue;
    if(route==='bolts')drawDischarge(b,p,size,i,local);
    else if(route==='pierce'||route==='sweep'){
      if(local>=0&&local<.182)b.star(p,size*.32,tone,1-smooth(local/.182),route==='pierce'?.82:.09);
    } else if(route!=='chord')castBranch(b,source,p,i,local,size,tone);
    if(local>=0)fragments(b,p,size*.454,local,route==='drops'||a.cast.deityId==='ao_bing',tone,route==='drops'?9:5);
  }
  flush(b);
  if(b.sprites.length)gl.drawProps(b.sprites);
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
  const alpha=revealCast(f)*smooth(age/.32)*(1-smooth((t-.048)/.354));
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
