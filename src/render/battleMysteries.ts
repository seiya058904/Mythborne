import { Brush, GOLD, IVORY, TAU, WHITE, add, bearing, extend } from './battleBrush';
import { clamp, lerpPoint, mix, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { apparitionPose, familiar, flow, jet, lightMap } from './battleVision';
import { godslayerPose } from './battleSpellFx';
import type { GlEngine } from './glEngine';

type Pose = ReturnType<typeof apparitionPose>;
type Spell = (b:Brush,v:Pose,alpha:number)=>void;
const ICE:RGB=[.497,.821,1], JADE:RGB=[.43,1,.781], DEEP:RGB=[.671,.406,1], RUBY:RGB=[1,.263,.155];
const ARMS=['zhuxian','luxian','xianxian','juexian'];
const JEWELS:RGB[]=[ICE,RUBY,DEEP,JADE];

function curve(source:Point,target:Point,t:number,rise:number) {
  return add(lerpPoint(source,target,t),0,-Math.sin(Math.PI*t)*rise);
}

/** Four true cutting edges. Each has a place in the sky, a prescribed
 * launch order and a separate retreat. On the last beat the other three
 * hilts close in around the victim without crossing the striking tip. */
export function executionerBlade(f:MotionFrame,v:Pose,i:number){
  const {action:a,launch:k,width,height}=f;
  const {w,side,anchor,age}=v;
  const first=a.scenery(f.target);
  const wide=!!f.arena?.split;
  const lift=smooth((age-.214-i*.113)/.479);
  const assembly=smooth((age-.452-i*.078)/.514);
  const sign=i%2?1:-1;
  const front=i===0||i===3;
  const start=anchor(.217+i*.197,.092+(front?.103:0));
  const offset=(i-1.5)*w*(wide?.356:.239);
  const formation={
    x:wide?mix(width*.5,first.x,.48)+side*offset:width*.5+side*offset,
    y:wide?height*(front?.364:.267):height*(f.home.y>height*.5?.285:.62),
  };
  const station=lerpPoint(add(start,0,-w*lift*.123),formation,assembly);
  const attack=i===a.index%4;
  const returning=!!a.index&&i===(a.index-1)%4;
  const t=attack?k**1.759:returning?1-smooth(k):0;
  const target=returning?a.previousPoint??f.target:f.target;
  const orbit=(a.last&&!attack?smooth(k):0);
  const rest=side*(1.5-i)*.249+Math.PI*(lift-.501)+.029*Math.sin(age*7.1+i);
  const angle=bearing(station,target);
  const aim=rest+Math.atan2(Math.sin(angle-rest),Math.cos(angle-rest))*smooth((t+.287*orbit)*3.62);
  const converge=extend(target,angle+Math.PI,w*(.216+.077*i));
  const from=lerpPoint(station,converge,orbit);
  const tip=curve(from,target,t,w*.199*sign);
  const length=w*(.318+.173*lift+.129*t)*(1-.266*orbit);
  const center=extend(tip,aim,-length*45/96);
  return {tip,center,length,aim,attack,lift,t,from};
}

function blades(b:Brush,v:Pose,alpha:number) {
  const f=b.frame, a=f.action;
  const hand=v.anchor(.952,.297);
  for(let i=0;i<4;i++) {
    const {tip,center,length,aim,attack,lift,t,from}=executionerBlade(f,v,i);
    const tint=JEWELS[i];
    const d=length;
    const shine=alpha*lift;
    const charge=attack?.937:.714;
    const tail=extend(tip,aim,-length*.824);
    const hilt=extend(center,aim,-length*.317);
    if(lift<1||a.awakened)b.beam(hand,hilt,tint,shine*(1-t)*.412,v.w*.02,13);
    lightMap(b.gl,'blade',center,d*.496,d*1.341,aim-Math.PI/2,shine*charge,tint);
    if(attack){
      const point=extend(tail,aim,-t*d*.693);
      jet(b.gl,'arrow',point,tip,d*.573,shine*t,tint);
      flow(b.gl,'swords',from,add(lerpPoint(from,tip,.5),0,d*(i%2?-.21:.21)*t),tip,
        d*.59,shine*t*.836,a.time*9.3,tint);
    }
    b.sprite('prop_sword_'+ARMS[i],center,length,aim,shine);
    lightMap(b.gl,'splinters',tip,d*.333,d*.333,aim,shine*charge,tint);
  }
}

function extinction(b:Brush,v:Pose,alpha:number){
  const f=b.frame,{action:a,sweepTarget:p,launch:k}=f;
  const {w,anchor,side,age}=v;
  const extract=smooth((age-.277)/.627);
  const hand=anchor(.823,.355);
  const heart=lerpPoint(hand,{
    x:f.width*(f.arena?.split?.5+side*.123:.5),
    y:f.height*(f.arena?.split?.471:.468),
  },extract);
  const bite=1-Math.sin(Math.PI*k)*.076;
  const d=w*(.193+.637*extract)*bite;
  const power=extract*alpha;
  lightMap(b.gl,'void',heart,d*1.759,d*1.751,-age*1.519,power*.823);
  familiar(b.gl,'blackLotus',heart,d,-.053*Math.sin(age*3),power,WHITE,extract);
  // Twelve detached petals contract towards a single point before release.
  const core=add(heart,0,-d*.062);
  const seed=age*.896;
  for(let i=0;i<12;i++){
    const t=i*TAU/12+seed;
    const r=d*(.493+.088*Math.cos(i*Math.PI+age*2.24));
    const q=add(core,Math.cos(t)*r,Math.sin(t)*r*.592);
    b.sprite('prop_stone_violet',q,d*(i%2?.045:.069),t+.56,power*.929);
  }
  const advance=a.index?1:smooth((k-.112)/.888);
  const point=curve(core,p,advance,d*.263);
  const pulse=Math.sin(age*5.1)*d*.105;
  flow(b.gl,'void',core,curve(core,point,.5,pulse*advance),point,d*(a.last?.579:.336),power,age*8.4);
  lightMap(b.gl,'nightLotus',point,d*.624,d*.696,0,power*.986);
  if(a.last){
    const lance=godslayerPose(f,core,d);
    flow(b.gl,'storm',core,curve(core,lance.tip,.5,-pulse*.623),lance.tip,d*.354,power*.891,age*12,[.975,.521,.873]);
    b.sprite('prop_godslayer',lance.center,lance.width,lance.angle,power);
  }
}

function strings(b:Brush,v:Pose,alpha:number){
  const f=b.frame,{action:a,sweepTarget:p,launch:k}=f;
  const {anchor,w,age}=v;
  const start=a.awakened?anchor(.437,.599):anchor(.419,.496), end=a.awakened?anchor(.937,.533):anchor(.937,.438);
  const pulse=Math.sin(k*Math.PI);
  const power=alpha*smooth(age/.59);
  for(let i=0;i<7;i++){
    const y=w*(i-3)*.008;
    const dy=i===(a.index+2)%7?w*.043*pulse:0;
    b.ribbon(add(start,0,y),add(lerpPoint(start,end,.471),0,y+dy),add(end,0,y),
      w*.0064,i%2?GOLD:IVORY,power);
  }
  const release=a.index?1:smooth(k);
  const play=lerpPoint(end,p,release);
  const vibration=Math.sin(age*9.17)*w*.083*release;
  flow(b.gl,'music',end,curve(end,play,.5,vibration),play,w*(.246+.103*pulse),power,age*7.12);
  const angle=bearing(end,p);
  const disc=a.awakened?anchor(.244,.694):add(end,0,-w*.11);
  const map=w*(.291+.133*release);
  if(a.awakened)b.gl.drawPlate('sacraments',17,disc.x,disc.y,map,map,-age*.504,power*.763,WHITE,release,.486);
  for(let i=0;i<4;i++){
    const travel=((age+.128*i)*1.96)%1;
    const q=lerpPoint(end,play,travel);
    const d=w*(.153+travel*.468);
    lightMap(b.gl,'rainbow',q,d*.612,d,angle+Math.PI*.5,power*Math.sin(Math.PI*travel)*.893);
  }
  for(let i=0;i<8;i++){
    const q=extend(disc,i*TAU/8+age*.637,map*.667);
    b.star(q,w*.032,i%2?GOLD:ICE,power,age*.316);
  }
  lightMap(b.gl,'shock',play,w*.741,w*.538,angle,power*release);
}

function revelations(b:Brush,v:Pose,alpha:number){
  const {launch:k,sweepTarget:p,action:a}=b.frame;
  const {anchor,w,age,side}=v;
  const paw=anchor(.895,.391);
  const open=smooth((age-.217)/.676);
  const book=a.awakened?anchor(.698,.829):add(paw,side*w*.078,w*.254);
  const d=w*(.17+.276*open);
  if(!a.awakened)b.gl.drawPlate('sacraments',10,book.x,book.y,d*open,d,side*.153,alpha*open,WHITE,open,.53);
  const release=a.index?1:smooth(k);
  const q=curve(book,p,release,w*.343);
  const birds=add(book,side*w*(.012+.158*release),-w*(.217+.321*release));
  familiar(b.gl,'cranes',birds,side*w*.544,side*-.157,alpha*open,[.843,1,.94]);
  const reveal=alpha*open*smooth(k*1.78);
  const line=extend(q,bearing(q,book),w*.317);
  jet(b.gl,'arrow',line,q,d*.673,reveal,JADE);
  b.sprite('prop_talisman_seal',q,d*.233,-.33*(1-k),alpha*open);
  lightMap(b.gl,'jade',q,d,d*.986,0,reveal);
}

function flood(b:Brush,v:Pose,alpha:number){
  const {w,age,side,anchor}=v;
  const {launch:k,action:a,sweepTarget:p}=b.frame;
  const frozen=a.cast.deityId==='boss_aobing';
  const lip=frozen?anchor(.888,.41):a.awakened?anchor(.717,.321):anchor(.748,.328);
  const spout=smooth((age-.313)/.6);
  const power=alpha*spout;
  const t=a.index?1:smooth(k);
  const near=add(lip,side*.132*w,w*.391);
  const crest=curve(near,p,t,w*.197);
  const tilt=bearing(lip,crest);
  if(frozen){
    const q=lerpPoint(lip,crest,.243);
    const d=w*(.42+.282*t);
    const jaws=add(q,side*d*.313,-d*.113);
    familiar(b.gl,'seaDragon',q,side*d,-side*.147,power,WHITE,t);
    flow(b.gl,'ice',jaws,curve(jaws,crest,.5,-w*.112*t),crest,w*.476,power,age*9.3);
  }else{
    const spill=add(lerpPoint(lip,crest,.492),-.054*w*side,w*(.046+.203*t));
    flow(b.gl,'sea',lip,spill,crest,w*(.183+.223*t),power,age*7.13);
    for(let i=0;i<3;i++){
      const phase=(age*1.186+i/3)%1;
      const q=curve(near,crest,phase,-.106*w);
      const d=w*(.224+.176*phase);
      lightMap(b.gl,'tide',q,d*side,d,tilt*.176,power*Math.sin(Math.PI*phase));
    }
  }
  const d=w*(.333+.399*t);
  lightMap(b.gl,'tide',crest,d*side,d*.822,-.16,power*.983);
  lightMap(b.gl,'shock',add(crest,0,d*.244),d*1.295,d*.387,0,power,ICE);
}

function samadhi(b:Brush,v:Pose,alpha:number){
  const {w,side,age,anchor}=v;
  const {action:a,sweepTarget:p,launch:k}=b.frame;
  const mouth=a.awakened?anchor(.665,.393):anchor(.405,.352);
  const fire=a.awakened?anchor(.793,.318):anchor(.96,.287);
  const breath=smooth((age-.434)/.601);
  const t=a.index?1:smooth((k-.066)/.934);
  const head=curve(fire,p,t,w*.171);
  const d=w*(.467+.341*breath);
  const center=add(fire,side*d*(.141+.136*t),-d*.018);
  const jaw=add(center,side*d*.36,-d*.099);
  const power=alpha*breath;
  jet(b.gl,'fire',mouth,fire,w*.377,power*.748);
  familiar(b.gl,'fireDragon',center,d*side,side*.072,power,WHITE,t);
  flow(b.gl,'flame',jaw,curve(jaw,head,.5,.113*w*t),head,w*(.22+.334*t),power,age*11.2);
  lightMap(b.gl,'fireLotus',head,d*.855,d*.816,0,power*t);
  if(a.awakened)lightMap(b.gl,'wheel',jaw,d*.413,d*.413,age*2.84,power*.938);
}

function typhoon(b:Brush,v:Pose,alpha:number){
  const {action:a,sweepTarget:p,launch:k}=b.frame;
  const {w,anchor,side,age}=v;
  const fan=a.awakened?anchor(.878,.691):anchor(.724,.221);
  const power=alpha*smooth((age-.211)/.548);
  const release=a.index?1:smooth(k);
  const center=curve(fan,p,release,w*.124);
  const d=w*(.278+.394*release);
  const dir=bearing(fan,center);
  for(let i=0;i<4;i++){
    const t=i/3;
    const pos=add(center,side*Math.sin(age*7.8+i)*w*.047,w*(.234-t*.436));
    const width=d*(.442+t*.694);
    lightMap(b.gl,'jade',pos,side*width,width*.406,Math.sin(age*6.83+t)*.218,power*.786);
    lightMap(b.gl,'shock',pos,width,width*.243,.143,power*.56,JADE);
  }
  flow(b.gl,'jade',fan,curve(fan,center,.5,-w*.18*release),center,w*.512,power*.924,age*9.42);
  lightMap(b.gl,'frost',center,d*.674,d*.922,dir,power*.829,JADE);
}

function fortune(b:Brush,v:Pose,alpha:number){
  const {age,anchor,w}=v;
  const {action:a,launch:k,target}=b.frame;
  const palm=a.awakened?anchor(.902,.242):anchor(.837,.276);
  const power=alpha*smooth(age/.617);
  const flight=k**1.463;
  const ring=add(palm,0,w*.094);
  for(let i=0;i<24;i++){
    const layer=i%3;
    const theta=TAU*(i/24)+age*(layer===0?-1:1)*.859;
    const radius=w*(.159+.065*layer);
    const p=add(ring,radius*Math.cos(theta),radius*Math.sin(theta)*.85);
    const t=Math.max(0,Math.min(1,((a.index+flight)*24/Math.max(1,a.hits.length)-i+2)/3));
    if(t===1&&i!==23)continue;
    const pearl=curve(p,target,t,w*.111*(layer+1));
    const size=w*(.045+.023*layer+.029*t);
    b.sprite('prop_sea_pearl_orb',pearl,size,theta,power);
    if(t>0)jet(b.gl,'arrow',lerpPoint(p,pearl,.575),pearl,size*2.65,power,layer===0?ICE:GOLD);
  }
  const aim=curve(palm,target,flight,w*.286);
  familiar(b.gl,'pearls',aim,w*(.169+.174*flight),age*1.17,power,WHITE,flight);
  if(a.awakened)lightMap(b.gl,'splinters',aim,w*.537,w*.537,age*.782,power);
}

function curse(b:Brush,v:Pose,alpha:number){
  const {age,w,anchor}=v;
  const {action:a,launch:k,sweepTarget:p}=b.frame;
  const hand=a.awakened?anchor(.853,.269):anchor(.812,.298);
  const power=alpha*smooth(age/.457);
  const travel=a.index?1:smooth(k);
  const eye=curve(hand,p,travel,w*.183);
  const d=w*(.322+.276*travel);
  lightMap(b.gl,'void',eye,d,d,age*2.64,power);
  familiar(b.gl,'pearls',eye,d*.668,age*.66,power,DEEP,travel);
  const original=a.previousPoint??hand;
  flow(b.gl,'storm',original,curve(original,eye,.5,d*.217*travel),eye,d*.653,power,age*9.8);
  for(const dir of [-1,1]){
    const rune=extend(eye,age*2.879+dir*Math.PI/2,d*.317);
    b.sprite('prop_stone_violet',rune,d*.134,age*3.12,power);
  }
}

function storm(b:Brush,v:Pose,alpha:number){
  const {w,side,age,anchor}=v;
  const f=b.frame,{action:a,launch:k,target}=f;
  const id=a.cast.deityId;
  const imperial=id==='yuanshi', wings=id==='leizhenzi', boss=id==='boss_wenzhong';
  const tip=imperial?(a.awakened?anchor(.898,.222):anchor(.66,.102)):
    wings?anchor(.891,a.awakened?.656:.799):
    boss?anchor(.863,.335):a.awakened?anchor(.76,.229):anchor(.887,.466);
  const gather=smooth((age-.271)/.58);
  const power=alpha*gather;
  const release=a.index?1:smooth((k-.056)/.944);
  const tint=imperial?IVORY:wings?ICE:boss?DEEP:WHITE;
  const rest=add(tip,side*w*.163,w*.121);
  if(imperial) {
    const mast=add(tip,side*.217*w,.317*w);
    b.sprite('prop_pangu_banner',mast,w*.383,side*(.19-.31*release),power);
    for(let i=0;i<3;i++){
      const pearl=extend(tip,age*1.973+TAU*i/3,w*.182);
      b.sprite('prop_jade_ruyi',pearl,w*.099,age*1.177,power);
      jet(b.gl,'bolt',pearl,mast,w*.162,power*.699,tint);
    }
  }else if(wings){
    const origin=a.previousPoint??tip;
    const front=lerpPoint(origin,target,smooth(k));
    jet(b.gl,'bolt',origin,front,w*.421,power,ICE);
    lightMap(b.gl,'frost',front,w*.392,w*.539,bearing(origin,front),power);
  }else if(boss){
    const whip=anchor(.263,.268);
    const end=add(tip,side*w*.292,w*.218);
    jet(b.gl,'bolt',whip,end,w*.324,power,DEEP);
    jet(b.gl,'bolt',tip,end,w*.218,power);
    lightMap(b.gl,'void',end,w*.617,w*.617,-age*1.29,power);
  }else{
    const mount=a.awakened?anchor(.838,.689):add(rest,w*.117*side,w*.161);
    const size=w*(.46+.152*release);
    if(!a.awakened)familiar(b.gl,'qilin',mount,size*side,side*-.142,power,WHITE,release);
    const horn=add(mount,side*size*.071,-size*.376);
    jet(b.gl,'bolt',tip,horn,w*.178,power);
    if(a.awakened)jet(b.gl,'bolt',horn,lerpPoint(horn,f.sweepTarget,release),w*.238,power,ICE);
  }
  // A single lightning front per strike, travelling from the cloud base
  // to the next unit. No ground flare on the approach frame.
  const top=add(target,side*w*(a.index%2?.121:-.138),-Math.max(w*.422,target.y-f.height*.095));
  const contact=lerpPoint(top,target,k**1.438);
  const strength=power*smooth(k*2.4);
  const breadth=w*(imperial?.561:wings?.324:.424);
  jet(b.gl,imperial?'heaven':'bolt',top,contact,breadth,strength,tint);
  if(imperial||boss)jet(b.gl,'bolt',top,contact,breadth*.614,strength*.827);
  lightMap(b.gl,'splinters',contact,breadth,breadth*.828,0,strength,tint);
}

function tower(b:Brush,v:Pose,alpha:number){
  const {w,age,anchor}=v;
  const {target,launch:k}=b.frame;
  const palm=anchor(.866,.256);
  const ascent=smooth((age-.081)/.861);
  const top=add(target,0,-w*.276);
  const rise=curve(palm,top,ascent,w*.157);
  const drop=clamp((k-.137)/.863)**2.591;
  const size=w*(.143+.532*ascent+.18*drop);
  const end=add(target,0,-size*.341);
  const pagoda=lerpPoint(rise,end,drop);
  const base=add(pagoda,0,size*.341);
  const power=alpha*ascent;
  lightMap(b.gl,'heaven',pagoda,size*1.243,size*1.73,0,power);
  familiar(b.gl,'pagoda',pagoda,size,.083*(1-ascent),power,WHITE,k);
  lightMap(b.gl,'shock',base,size*1.486,size*.374,0,power);
  if(drop>.4)jet(b.gl,'heaven',base,target,size*.861,power);
}

function percussion(b:Brush,v:Pose,alpha:number){
  const {w,age,anchor,side}=v;
  const {action:a,launch:k,target,height}=b.frame;
  const front=a.index%2===0;
  const hammer=front?anchor(.855,.395):anchor(.337,.176);
  const skin=front?anchor(.887,.381):anchor(.317,.108);
  const beat=Math.sin(Math.PI*k);
  const glow=alpha*smooth(age/.432);
  const sound=lerpPoint(hammer,skin,beat);
  const d=w*(.164+.299*beat);
  lightMap(b.gl,'shock',sound,d,d,.137*side,glow*.936,ICE);
  const arc=add(target,w*.117*side,-Math.max(target.y-height*.121,w*.317));
  const end=curve(sound,arc,smooth(k*2.91),.107*w);
  jet(b.gl,'bolt',sound,end,w*.281,glow,ICE);
  const aim=lerpPoint(arc,target,smooth((k-.339)/.661));
  jet(b.gl,'bolt',arc,aim,w*(.243+.163*beat),glow);
  lightMap(b.gl,'splinters',aim,w*.241,w*.217,age,glow*k,ICE);
}

function implosion(b:Brush,v:Pose,alpha:number){
  const {w,age,anchor}=v;
  const {action:a,launch:k,target}=b.frame;
  const palm=anchor(.917,.177);
  const center=a.previousPoint??palm;
  const light=alpha*smooth((age-.18)/.534);
  const front=curve(center,target,smooth(k),w*.233);
  const d=w*(.193+.411*Math.sin(k*Math.PI));
  for(let i=0;i<5;i++){
    const angle=i*TAU/5+age*3.8;
    const shard=extend(front,angle,w*(.051+.221*Math.sin(k*Math.PI)));
    b.sprite('prop_stone_violet',shard,d*.251,angle,light);
    jet(b.gl,'arrow',shard,front,w*.145,light,DEEP);
  }
  lightMap(b.gl,'void',front,d*1.566,d*1.566,-age*3.13,light);
  flow(b.gl,'void',center,curve(center,front,.5,w*.211*k),front,w*.311,light,age*9.63);
}

const spells:Record<string,Spell>={
  enemy_thunder_warden:percussion,enemy_chaos_fiend:implosion,
  tongtian:blades,boss_luohou:extinction,fuxi:strings,baize:revelations,
  yunxiao:flood,boss_aobing:flood,hong_haier:samadhi,tieshan:typhoon,
  zhao_gongming:fortune,shen_gongbao:curse,boss_lijing:tower,
  yuanshi:storm,wen_zhong:storm,leizhenzi:storm,boss_wenzhong:storm,
};

export function drawMystery(gl:GlEngine,f:MotionFrame) {
  const render=spells[f.action.cast.deityId];
  if(!render)return false;
  const alpha=f.fade*smooth(f.windup*1.471);
  if(alpha>.009){
    const b=new Brush(gl,f);
    gl.beginFxBatch();
    render(b,apparitionPose(f),alpha);
    gl.flushFxBatch(f.action.time,false);
    gl.flushFxBatch(f.action.time,true);
    gl.drawProps(b.sprites);
  }
  return true;
}
