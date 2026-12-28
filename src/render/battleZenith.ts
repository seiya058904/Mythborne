import { add, bearing, Brush, extend, GOLD, IVORY, TAU, WHITE } from './battleBrush';
import { clamp, lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import type { GlEngine } from './glEngine';
import { votiveIcons } from './riteMantle';
import { revealCast } from './battleVision';

const celestial=new Set(['hongjun','luohou','xifang','donghuang','kunpeng','yuhuang']);
export function isCelestialArt(id:string) { return celestial.has(id); }

const jade:RGB=[.13,1,.79], cinnabar:RGB=[1,.044,.136], ember:RGB=[1,.34,.086];
const moon:RGB=[.82,.1,.53];

// Compute the same projected hub for the painting and the labels it passes.
// Use the real wave order and receiver positions, including empty lanes.
function placement(f:MotionFrame) {
  const a=f.action, t=a.time-a.contactAt;
  if(a.time<a.windupAt)return;
  const targets=a.volley?f.receivers:[f.target];
  const count=targets.length;
  if(!count)return;
  const stop=a.volley?a.waveAt(count-1):0;
  if(t>stop+.52)return;
  const dao=a.cast.deityId==='hongjun', card=a.cast.skillKind==='exclusive';
  const drum=clamp((a.time-a.windupAt)/(a.launchAt-a.windupAt));
  const appear=smooth(drum*1.44)*revealCast(f);
  const split=f.arena?.split??f.width>f.height;
  const unit=Math.min(f.arena?.unitW??95*f.scale,Math.min(f.width,f.height)*.245);
  const middle=targets.reduce((p,x)=>add(p,x.x/count,x.y/count),{x:0,y:0});
  const center=lerpPoint(f.home,middle,.52);
  const d=Math.min(unit*(card?1.32:1.74)*(a.awakened?1:.86),Math.min(f.width,f.height)*.386);
  const midY=f.arena?.coordinates?
    (f.arena.coordinates('enemy',4).y+f.arena.coordinates('player',1).y)*.5:center.y;
  const hub=split?{x:f.width*.5,y:Math.max(d*.52,Math.min(f.height*.69,center.y))}:
    {x:f.width*.5,y:midY};
  const hubAt=lerpPoint(f.home,hub,smooth(drum*1.1));
  const size=d*(.36+.64*appear)*(a.awakened?1.071:1)*(1-.26*smooth((t+.22)/(.22+stop)));
  return {t,targets,stop,dao,card,drum,appear,unit,d,hub,hubAt,size};
}

/** The central lotus or jade disc crosses the leading rank during windup.
 * The spear has no disc and clears its target strip on launch. */
export function zenithCover(f:MotionFrame) {
  const a=f.action;
  if (f.reduced || !a.strong || !isCelestialArt(a.cast.deityId) || a.time>=a.contactAt ||
      (a.cast.deityId==='luohou' && a.cast.skillKind==='exclusive')) return;
  const p=placement(f);
  if (!p || p.appear<.18) return;
  return {x:p.hubAt.x,y:p.hubAt.y,r:p.size*.48};
}

// A bud on the battlefield splits into one projectile per actual recipient.
export function drawZenith(gl:GlEngine,f:MotionFrame) {
  const p=placement(f);
  if (!p) return;
  const {t,targets,stop,dao,card,drum,appear,unit,d,hub,hubAt,size}=p;
  const a=f.action, spear=card&&!dao, jadeSeal=card&&dao;
  const b=new Brush(gl,f);
  if(!dao&&a.cast.deityId!=='luohou'){
    drawCourt(b,hubAt,targets,t,stop,unit,d,appear,card);
    return;
  }
  const power=appear*(1-smooth((t-stop+.31)/.44));
  const charge=t*1.24, turn=t*(card?-1.35:.89);
  const color:RGB=jadeSeal?[.23,.8,1]:dao?jade:cinnabar;
  gl.beginFxBatch();
  if(power>.006 && !spear) {
    if(dao) {
      b.quad(hubAt,size,size,color,power,jadeSeal?-.203+.46*t:turn,jadeSeal?75:72,charge,false);
      if(a.awakened) {
        for(let i=0;i<8;i++) {
          const p=extend(hubAt,i*TAU/8-charge,size*.514);
          b.star(p,size*(i%2?.059:.097),GOLD,.81*power,turn+i*.1);
        }
      }
    } else {
      // Two whorls open at different depths. The five upper petals
      // unfold last and the red heart remains visible between them.
      for(let layer=0;layer<2;layer++){
        const n=layer?5:8;
        const open=smooth((drum-.12*layer)/.83);
        for(let i=0;i<n;i++) {
          const phi=TAU*i/n+layer*.55+turn*(layer?.48:-.32);
          const span=size*(layer?.32:.48)*(.51+.49*open);
          const p=extend(hubAt,phi,span*.531);
          b.quad(p,span,span*(.36+.235*open),layer?cinnabar:moon,power,phi,73,layer?-.63:.83,false);
        }
      }
      b.star(hubAt,size*.338,ember,power,-turn);
      b.star(hubAt,size*.182,IVORY,power,turn);
    }
  }
  for(const [i,to] of targets.entries()) {
    const hit=a.volley?a.waveAt(i):0;
    const age=t-hit;
    const fly=spear?.303:jadeSeal?.39:.533;
    const u=clamp(1+age/fly);
    if((u<=0&&!spear)||age>.44)continue;
    const launchAngle=bearing(hub,to);
    const from=spear?lerpPoint(hub,to,-.13):extend(hub,launchAngle,size*(dao?.31:.22));
    const curve=(v:number)=>{
      const lift=Math.sin(Math.PI*v)*d*(spear?0:jadeSeal?.131:dao?.33:-.385);
      return extend(lerpPoint(from,to,v),launchAngle+Math.PI/2,lift);
    };
    const k=u*(.27+.73*u), after=1-smooth(age/.132);
    const head=curve(k), tail=curve(Math.max(0,k-.34));
    const tip=spear?launchAngle:bearing(curve(Math.max(0,k-.029)),head);
    const fadeIn=smooth((age+fly)/.077);
    const alpha=after*appear*(spear?1:fadeIn);
    const accent=dao?(i%2?GOLD:color):a.awakened?ember:moon;
    if(spear&&age>=-fly-(i?0:.411)) {
      const draw=i?smooth(u*3):appear*smooth((age+fly+.411)/.18);
      const length=d*(1.29+.27*draw);
      const point=extend(head,tip,-.46*length);
      b.sprite('prop_godslayer',point,length,tip,alpha*draw);
    }
    if(u>0 && after>.007) {
      const back=curve(Math.max(0,k-.16));
      b.ribbon(tail,back,head,unit*.109,accent,alpha*.86);
      b.wisp(back,head,IVORY,alpha*.88,unit*.035);
      if(!spear){
        if(!dao)b.quad(extend(head,tip,-.242*unit),unit*.579,unit*.217,cinnabar,alpha,tip,73,-1,false);
        else if(jadeSeal)b.quad(head,unit*.357,unit*.357,color,alpha,turn,75,charge,false);
        else b.star(head,unit*.307,IVORY,alpha,tip);
        b.star(head,unit*.151,WHITE,alpha,turn);
      }
    }
    if(age<0 || !a.strikesUnit(i))continue;
    const burst=1-(1-clamp(age/.407))**3;
    const fade=1-smooth(age/.411);
    b.star(to,unit*(.62-.34*burst),IVORY,fade,tip);
    const n=a.awakened?9:6;
    for(let j=0;j<n;j++){
      const phi=tip+TAU*j/n;
      const end=extend(to,phi,unit*(.23+burst*(j%2?.49:.334)));
      if(!dao&&!spear)b.quad(end,unit*.214,unit*.082,cinnabar,fade,phi+burst,73,.7,false);
      else b.wisp(extend(end,phi,-unit*.213*fade),end,j%2?color:GOLD,fade,unit*.041);
    }
  }
  gl.flushFxBatch(a.time,false);
  gl.flushFxBatch(a.time,true);
  if(b.sprites.length) gl.drawProps(b.sprites);
}

function drawCourt(b:Brush,hub:Point,targets:Point[],t:number,stop:number,unit:number,d:number,appear:number,card:boolean){
  const gl=b.gl, a=b.frame.action, id=a.cast.deityId;
  const pair=id==='xifang', sun=id==='donghuang', decree=id==='yuhuang';
  const lift=appear*(1-smooth((t-stop+.17)/.37));
  const size=d*(.45+.55*appear)*(1-.22*smooth((t+.29)/(.38+stop)));
  const sky:RGB=[.24,.78,1], indigo:RGB=[.59,.44,1];
  const accent=pair?jade:sun?GOLD:decree?indigo:sky;
  const icon=(key:keyof typeof votiveIcons,p:Point,w:number,r:number,alpha:number)=>{
    if(alpha<.01)return;
    const [l,top,right,bot]=votiveIcons[key];
    gl.drawVotive?.([l/1254,top/1254,right/1254,bot/1254],p.x,p.y,w,w*(bot-top)/(right-l),r,alpha,.07,true);
  };
  const lotus=add(hub,-size*.222,size*.065);
  const plume=add(hub,size*.227,-size*.105);
  // Suspend the hanging bell by its crown. Its lip then swings across
  // the fork between ranks, clear of the raised caster underneath it.
  const gate=add(hub,0,-size*(sun&&!b.frame.arena?.split?.334:.179));
  gl.beginFxBatch();
  if(pair){
    icon('plume',plume,size*(card?.448:.615),.25*Math.cos(t*4),lift);
    icon('lotus',lotus,size*(card?.705:.585),-.074*Math.cos(t*3),lift);
    b.ribbon(lotus,add(hub,0,size*(card?-.224:.223)),plume,.043*size,GOLD,.87*lift);
  }else if(sun){
    const angle=card?t*.31:.317*Math.sin(8*t)*Math.exp(-Math.max(0,t)*1.8);
    const pivot=add(gate,-Math.sin(angle)*size*.375,Math.cos(angle)*size*.375);
    icon(card?'sun':'chime',pivot,size*(card?.845:.731),angle,lift);
    b.star(add(pivot,0,size*(card?0:.248)),size*.337,GOLD,lift,angle);
  }else if(decree){
    b.sprite(card?'prop_talisman_seal':'prop_jade_ruyi',gate,size*.865,card?-.24:.225*Math.sin(4*t),lift);
    b.wisp(add(gate,-size*.362,size*.254),add(gate,size*.362,size*.254),GOLD,lift,size*.061);
  }else{
    // The pinions open from the shoulder. Each smaller feather lags behind its neighbour.
    for(const side of [-1,1]){
      for(let j=0;j<(card?3:5);j++){
        const p=add(hub,side*size*(.66-.078*j),-size*(.429*appear-.115*j+.11*Math.cos(t*6-.23*j)));
        b.ribbon(hub,add(p,-side*.2*size,size*.234),p,size*(.11-.009*j),j%2?sky:IVORY,lift);
      }
    }
    b.star(hub,.31*size,sky,lift,.77);
  }
  for(const [i,to] of targets.entries()){
    const age=t-(a.volley?a.waveAt(i):0);
    const u=clamp(1+age/(decree?.357:pair?.545:.439));
    if(u<=0||age>.436)continue;
    const side=i%2?1:-1, k=u*u, trail=appear*smooth(u/.176)*(1-smooth(age/.14));
    const from=pair?(i%2?plume:lotus):decree?gate:hub;
    const col=pair&&i%2?GOLD:accent;
    const point=(s:number)=>{
      const p=lerpPoint(from,to,s), bow=Math.sin(Math.PI*s)*d;
      if(pair)return add(p,side*bow*.217,-bow*(card?.163:.411));
      if(sun)return add(p,0,-bow*(card?.523:.147));
      if(decree)return add(p,0,-bow*(card?.39:.88));
      return add(p,side*bow*(card?.211:.576),bow*(card?-.141:.236));
    };
    const head=point(k), neck=point(Math.max(0,k-.18)), tail=point(Math.max(0,k-.36));
    const theta=bearing(neck,head);
    if(trail>.01){
      if(decree&&!card){
        const cloud=add(to,side*unit*.292,-unit*1.183);
        b.wisp(gate,cloud,GOLD,trail*.49*Math.sin(u*Math.PI),unit*.05);
        b.lightning(cloud,lerpPoint(cloud,to,smooth((u-.47)/.53)),indigo,trail,unit*.45);
      }else if(sun&&!card){
        const radius=unit*(.331+.612*k);
        b.quad(head,radius,radius*.487,GOLD,trail,theta+Math.PI/2,14,3);
        b.wisp(neck,head,IVORY,trail*.76,.066*unit);
      }else{
        b.ribbon(tail,neck,head,unit*(pair?.124:.19),col,trail*.9);
        b.wisp(neck,head,IVORY,trail*.86,.045*unit);
        if(decree)b.sprite('prop_talisman_seal',head,unit*.367,theta,trail);
        else if(sun)icon('sun',head,unit*.476,theta*.235,trail);
        else if(pair&&card)icon('lotus',head,unit*.348,.16*side,trail);
        else if(pair)b.star(head,.313*unit,IVORY,trail,t*2);
        else b.arc(head,unit*.293,theta+side*1.12,-side*2.311,sky,trail,.128);
      }
    }
    if(age<0||!a.strikesUnit(i))continue;
    const spread=1-(1-clamp(age/.41))**3, fade=1-smooth(age/.426);
    b.star(to,unit*(.592-.377*spread),IVORY,fade,theta);
    if(sun&&!card){
      const w=unit*(.436+1.054*spread);
      b.quad(to,w,w*.578,GOLD,fade,0,14,3);
    }else if(!sun&&!decree&&!pair){
      const p=extend(to,theta,unit*spread*.77);
      b.ribbon(extend(to,theta,-.47*unit),to,p,unit*.164,IVORY,fade);
    }else{
      const count=a.awakened?7:5;
      for(let j=0;j<count;j++){
        const ang=j*TAU/count+theta;
        const p=extend(to,ang,unit*(.127+spread*(.538-.069*(j%3))));
        b.wisp(extend(p,ang,-unit*.271*fade),p,j%2?col:GOLD,fade,.057*unit);
      }
    }
  }
  gl.flushFxBatch(a.time,false);
  gl.flushFxBatch(a.time,true);
  if(b.sprites.length)gl.drawProps(b.sprites);
}
