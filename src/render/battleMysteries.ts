import { stormFront, wingJoints } from './battleThunder';
import { Brush, GOLD, IVORY, TAU, WHITE, add, bearing, branchFlight, extend, forkFrame } from './battleBrush';
import { clamp, lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { apparitionPose, familiar, flow, jet, lightMap, revealCast } from './battleVision';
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

// The caster's old hand position may be right against the portrait edge.
// Fit the entire summoning silhouette (including orbiting objects) before
// the camera push. A victim's world position must never be clamped.
function spellOrigin(f:MotionFrame,p:Point,rx:number,ry=rx):Point {
  const fit=(value:number,lo:number,hi:number)=>lo>hi?(lo+hi)/2:Math.min(hi,Math.max(lo,value));
  return {
    x:fit(p.x,f.width*.076+rx,f.width*.924-rx),
    y:fit(p.y,f.height*.114+ry,f.height*.785-ry),
  };
}

/** Four true cutting edges. Each has a place in the sky, a prescribed
 * launch order and a separate retreat. On the last beat the other three
 * hilts close in around the victim without crossing the striking tip. */
export function executionerBlade(f:MotionFrame,v:Pose,i:number){
  const {action:a,launch:k,width,height}=f;
  const {w,side,age}=v;
  const wide=!!f.arena?.split;
  const upward=!wide&&f.home.y>height*.5;
  const lift=smooth((age-.096-i*.092)/.376);
  const assembly=smooth((age-.163-i*.065)/.542);
  const sign=i%2?1:-1;
  const front=i===0||i===3;
  const offset=(i-1.5)*w*(wide?.327:.203);
  // Form above our own side. Even a sword aimed at the near corner of
  // the other formation should have its hilt inside the frame at contact.
  const formation={
    x:width*.5+side*(offset-(wide?w*.246:0)),
    y:wide?height*(front?.534:.446):height*(upward?.492:.41),
  };
  const station=add(formation,-side*offset*.48*(1-assembly),w*(upward?-.086:.086)*(1-lift));
  const attack=i===a.index%4;
  const returning=!!a.index&&i===(a.index-1)%4;
  const recall=a.phase==='recovery'?smooth((a.time-a.contactAt-.05)/.39):0;
  const t=attack?k**(front?1.49:1.16)*(1-recall):returning?1-smooth(k*1.18):0;
  const target=returning?a.previousPoint??f.target:f.target;
  const orbit=a.last&&!attack?.48*smooth(k)*(1-recall):0;
  const rest=(upward?-1:1)*(side*(1.5-i)*.196+Math.PI*.5+sign*.475*(1-lift))+.029*Math.sin(age*7.1+i);
  const angle=bearing(station,target);
  const aim=rest+Math.atan2(Math.sin(angle-rest),Math.cos(angle-rest))*smooth(t*(wide?3.62:1.52)+orbit);
  const converge=extend(target,angle+Math.PI,w*(.216+.077*i));
  const from=lerpPoint(station,converge,orbit);
  // Carry the ribbon through the same arc as its sword, including portrait
  // shots where a vertical offset alone would disappear along the blade.
  const bow=w*(wide?sign*(front?.176:.093):(upward?1:-1)*side*(i-1.5)*.092);
  const onArc=(p:number)=>extend(lerpPoint(from,target,p),angle+Math.PI*.5,Math.sin(Math.PI*p)*bow);
  const tip=onArc(t);
  const length=w*(.318+.173*lift+(wide?.129:.051)*t)*(1-.266*orbit);
  const center=extend(tip,aim,-length*45/96);
  return {tip,center,length,aim,attack,lift,t,from,through:onArc(t*.5),recall};
}

function blades(b:Brush,v:Pose,alpha:number) {
  const f=b.frame, a=f.action;
  for(let layer=3;layer>=0;layer--) {
    const i=(a.index+layer)%4;
    const {tip,center,length,aim,attack,lift,t,from,through,recall}=executionerBlade(f,v,i);
    const tint=JEWELS[i];
    const d=length;
    const shine=alpha*lift*(attack?1-.52*recall:.65-.28*t);
    const charge=attack?.78:.38;
    const tail=extend(tip,aim,-length*.824);
    const hilt=extend(center,aim,-length*.317);
    if(a.awakened)b.star(hilt,d*.084,tint,shine*(1-t)*.56,aim);
    lightMap(b.gl,'blade',center,d*.371,d*1.173,aim-Math.PI/2,shine*charge,tint);
    if(attack&&t>.01){
      const sweep=shine*smooth(t*1.62)*(1-smooth((a.time-a.contactAt)/.134));
      const point=extend(tail,aim,-t*d*.31);
      jet(b.gl,'arrow',point,tip,d*.316,sweep*.69,tint);
      flow(b.gl,'swords',from,through,tip,d*.321,sweep*.63,a.time*9.3,tint);
    }
    b.sprite('prop_sword_'+ARMS[i],center,length,aim,shine);
    if(attack)lightMap(b.gl,'splinters',tip,d*.267,d*.267,aim,shine*charge,tint);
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

// Both zither techniques send one plucked chord. Each visible strand ends
// at an actual recipient, and its tail follows the head off the strings.
export function qinChord(b:Brush,start:Point,diameter:number,power:number) {
  const f=b.frame,{action:a,launch:k}=f;
  const targets=a.volley?f.receivers:[f.sweepTarget];
  for(const [i,r] of targets.entries()){
    const local=a.time-a.contactAt-(a.waveOrder.length?a.waveAt(i):0);
    const t=a.volley?smooth(1+local/.464):smooth(k);
    const tail=a.volley?smooth(1+(local-.246)/.464):smooth((k-.39)/.937);
    const light=power*(1-smooth(local/.16))*smooth(t*4);
    if(light<.008)continue;
    const bow=diameter*(.105+.059*(i%3));
    const at=(u:number)=>curve(start,r,u,bow);
    const head=at(t);
    const tone=i%2?IVORY:ICE;
    flow(b.gl,'music',at(tail),at((t+tail)*.5),head,diameter*(a.volley?.079:.144),
      light,a.time*7+i,tone);
    lightMap(b.gl,'rainbow',head,diameter*.138,diameter*.216,bearing(start,r),light*.88,tone);
  }
}

function strings(b:Brush,v:Pose,alpha:number){
  const f=b.frame,{action:a,launch:k}=f;
  const {w,age,rise}=v;
  const side=f.home.x<f.width*.5?1:-1;
  const wide=f.arena?.split;
  const power=alpha*smooth(age/.48);
  const d=w*(.726+.166*rise);
  const center={
    x:f.width*(wide?.5-side*.081:.5),
    y:f.height*(wide?.476:f.home.y>f.height*.5?.48:.415)+d*.09*(1-rise),
  };
  const play=smooth((k-.028)/.28);
  const angle=side*(-.148+.122*play);
  const strings=extend(center,angle-Math.PI*.5,d*.114);
  const pluck=extend(strings,angle,d*side*(-.256+.534*play));
  const sustain=power*(1-.69*smooth((k-.48)/.52));
  if(a.awakened){
    const dial=add(center,-side*d*.128,-d*.226);
    b.gl.drawPlate('instruments',1,dial.x,dial.y,d*.426,d*.426,age*.587,sustain*.923,WHITE,1,.24);
  }
  b.gl.drawPlate('instruments',0,center.x,center.y,d,d,angle,sustain,WHITE,1,.196);
  b.star(pluck,d*.154,IVORY,sustain*(.42+.58*Math.sin(Math.PI*play)),angle);
  qinChord(b,pluck,d,power);
}

function revelations(b:Brush,v:Pose,alpha:number){
  const {launch:k,sweepTarget:p,action:a}=b.frame;
  const {anchor,w,age,side}=v;
  const paw=anchor(.895,.391);
  const open=smooth((age-.217)/.676);
  const book=spellOrigin(b.frame,a.awakened?anchor(.698,.829):add(paw,side*w*.078,w*.254),w*.31);
  const d=w*(.17+.276*open);
  if(!a.awakened)b.gl.drawPlate('sacraments',10,book.x,book.y,d*open,d,side*.153,alpha*open,WHITE,open,.53);
  const release=a.index?1:smooth(k);
  const q=curve(book,p,release,w*.343);
  const birds=spellOrigin(b.frame,add(book,side*w*(.012+.158*release),-w*(.217+.321*release)),w*.312);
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
    flow(b.gl,'sea',lip,spill,crest,w*(.116+.102*t),power*.84,age*7.13);
    for(let i=0;i<3;i++){
      const phase=(age*1.186+i/3)%1;
      const q=curve(near,crest,phase,-.106*w);
      const d=w*(.152+.087*phase);
      lightMap(b.gl,'tide',q,d*side,d,tilt*.176,power*Math.sin(Math.PI*phase));
    }
  }
  const d=w*(.229+.172*t);
  lightMap(b.gl,'tide',crest,d*side,d*.822,-.16,power*.983);
  if(!a.volley)lightMap(b.gl,'shock',add(crest,0,d*.244),d*1.295,d*.387,0,power,ICE);
}

function samadhi(b:Brush,v:Pose,alpha:number){
  const {w,side,age}=v;
  const f=b.frame,{action:a,sweepTarget:p,launch:k}=f;
  const wide=f.arena?.split;
  const up=wide||f.home.y>f.height*.5?1:-1;
  const breath=smooth((age-.142)/.546);
  const t=a.index?1:smooth((k-.066)/.934);
  // Keep the muzzle lit through the final launch from the common fork.
  // The normal pose fade still ends the apparition on its original beat.
  const last=f.receivers.length-1;
  const hold=last>0&&a.volley?Math.max(0,a.waveAt(last)-branchFlight(last)-.124):0;
  const clear=smooth((a.time-a.contactAt-hold)/.32);
  // Leave room ahead of the muzzle. In portrait the fork is in the gap
  // between ranks, so the dragon must approach it from the caster's side.
  const reach=Math.min(w*.78,f.width*(wide?.29:.481))*(wide?1:.9);
  const d=reach*(.67+.33*breath)*(1-.135*clear);
  const pull=.112*(1-breath)+.097*clear;
  const turn=side*up*(.205*(1-breath)-.197*t+.18*clear-(wide?0:.294));
  const lip=turn+(side>0?-.268:Math.PI+.268);
  // Hold the muzzle beside the raised card. Measure from the rotated jaw,
  // so either facing keeps the flame on the outside until it clears the face.
  const lane=(f.arena?.unitW??f.width*.215)*.51;
  const center=spellOrigin(f,{
    x:wide?f.width*.5-side*reach*(.566+pull-.069*t)
      :f.width*.5-side*(lane+reach*pull)-Math.cos(lip)*d*.373,
    y:f.height*(wide?.464:up>0?.559:.344)+up*reach*(pull-.043*t)-(wide?d*.112:0),
  },d*(wide?.512:.45),d*.512);
  const jaw=extend(center,lip,d*.373);
  const head=curve(jaw,p,t,up*d*.093);
  if(!wide)head.x-=side*d*.094*Math.sin(Math.PI*t);
  const power=alpha*breath;
  familiar(b.gl,'fireDragon',center,d*side,turn,power,WHITE,breath);
  const flame=power*(1-clear);
  if(flame<.01)return;
  lightMap(b.gl,'fire',jaw,d*(.18+.15*t),d*.25,turn,flame*.71);
  if(t>.01){
    const bend=curve(jaw,head,.5,up*d*.071*t);
    if(!wide)bend.x-=side*d*.094*t;
    flow(b.gl,'flame',jaw,bend,head,d*(.094+.135*t),flame,age*8.6);
  }
  if(a.awakened&&t>.06)lightMap(b.gl,'fireLotus',head,d*.292,d*.269,turn,flame*t*.76);
}

function typhoon(b:Brush,v:Pose,alpha:number){
  const {action:a,sweepTarget:p,launch:k}=b.frame;
  const {w,anchor,side,age}=v;
  const fan=a.awakened?anchor(.878,.691):anchor(.724,.221);
  const power=alpha*smooth((age-.211)/.548);
  const release=a.index?1:smooth(k);
  const center=curve(fan,p,release,w*.124);
  const d=w*(.236+.218*release);
  const dir=bearing(fan,center);
  for(let i=0;i<4;i++){
    const t=i/3;
    const pos=add(center,side*Math.sin(age*7.8+i)*w*.047,w*(.234-t*.436));
    const width=d*(.442+t*.694);
    lightMap(b.gl,'jade',pos,side*width,width*.406,Math.sin(age*6.83+t)*.218,power*.786);
  }
  flow(b.gl,'jade',fan,curve(fan,center,.5,-w*.18*release),center,w*.256,power*.842,age*9.42);
  lightMap(b.gl,'frost',center,d*.674,d*.922,dir,power*.829,JADE);
}

function fortune(b:Brush,v:Pose,alpha:number){
  const {age,anchor,w}=v;
  const {action:a,launch:k,target}=b.frame;
  const palm=spellOrigin(b.frame,a.awakened?anchor(.902,.242):anchor(.837,.276),w*.361,w*.394);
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

// Leave room for the camera push as well as the outer feathers. A lone
// survivor on a flank changes the aim, never crops the opposite wing.
function tempest(b:Brush,v:Pose,alpha:number) {
  const f=b.frame,{action:a,width,height,launch:k,target}=f;
  const {w,age,rise}=v;
  const wings=a.cast.deityId==='leizhenzi';
  const boss=a.cast.deityId==='boss_wenzhong';
  const tint=boss?DEEP:ICE;
  const release=smooth((k-.09)/.78);
  const span=Math.min(w*(wings?.813:.521),width*(wings?.403:.336),height*.451);
  const center={
    x:width*(f.arena?.split?f.home.x<width*.5?.429:.571:.5),
    y:height*(f.arena?.split?.412:f.home.y>height*.5?.442:.391),
  };
  const light=alpha*rise;
  const contactAge=a.time-a.contactAt;
  // The current leaves the painted metal before the prop dissolves.
  // Hold its silhouette until the first descending leader takes over.
  const ink=light*(1-.68*smooth((k-.537)/.463))*(1-smooth((contactAge-.012)/.235));
  if (a.volley && contactAge>.1 && ink<.008) return;
  const open=smooth(age/.8);
  const beat=Math.sin(Math.PI*release);
  const tip=add(center,0,span*(wings ? .073*release-.096*beat : .164*release));
  let roots: [Point, Point] | undefined;
  if(wings){
    const size=span*(.92+.596*open-.218*release+.061*beat);
    const roll=f.side*(.047*Math.sin(age*4.38)*(1-release)-.086*beat);
    b.sprite('prop_wind_thunder_wing',tip,size,roll,ink);
    roots=wingJoints(tip,size,b.sprites.at(-1)?.h ?? size*.75,roll);
    const spark=.68+.21*Math.sin(age*18);
    for(const outer of roots){
      const bend=add(lerpPoint(tip,outer,.58),0,span*(.193-.11*beat));
      flow(b.gl,'storm',tip,bend,outer,span*.266,ink*(.57+.34*beat),age*4,tint);
      if(k<.69)jet(b.gl,'bolt',outer,bend,span*.142,ink*spark*(1-smooth((k-.28)/.41)),WHITE);
      b.star(outer,span*.166,IVORY,light*beat,roll+.31);
    }
    lightMap(b.gl,'frost',tip,size*.72,size*.641,age*.74,ink*.54);
  }else{
    // The twin whips close over the thunder seal. The decree stays in the
    // clouds while only its lightning descends along the marked column.
    const angle=.33+.484*open+.443*release;
    const length=span*(1.3+.37*open);
    const glow=span*(1.34+.362*open);
    lightMap(b.gl,boss?'void':'frost',tip,glow,glow,-age*.76,ink*.741);
    for(const sign of [-1,1]){
      const turn=-Math.PI/2+sign*(Math.PI/2-angle);
      const head=extend(tip,turn,length*.46);
      b.sprite('prop_thunder_whip',tip,length,turn,ink);
      jet(b.gl,'bolt',head,tip,span*.351,ink,tint);
    }
    b.sprite('prop_talisman_seal',tip,span*.697,.173*(1-open),ink);
  }

  if(a.volley){
    stormFront(b,tip,light,roots);
  }else if(a.phase==='approach'||a.strikesUnit()){
    const contact=lerpPoint(tip,target,k**1.438);
    const strength=light*smooth(k*2.47);
    jet(b.gl,'bolt',tip,contact,span*.634,strength,tint);
    lightMap(b.gl,'splinters',contact,span*.436,span*.378,0,strength,tint);
  }
}

function imperialStorm(b:Brush,v:Pose,alpha:number){
  const {w,side,age,anchor}=v;
  const {action:a,launch:k,target}=b.frame;
  const tip=spellOrigin(b.frame,a.awakened?anchor(.795,.268):anchor(.66,.198),w*.247);
  const raise=smooth((age-.271)/.58);
  const release=a.index?1:smooth((k-.056)/.944);
  const settle=smooth((a.time-a.contactAt)/.38);
  const power=alpha*raise;
  // Wind up at the foot of the standard. Keep the discharge pinned to
  // the painted eyelet as the shaft tips forward and settles.
  const width=w*(.327+.078*raise-.045*settle);
  const turn=side*(-.32+.188*raise+.38*release-.166*settle);
  const mast=spellOrigin(b.frame,add(tip,side*w*(.051+.097*release),
    w*(.369-.168*raise+.071*release+.097*settle)),w*.271,w*.341);
  const eye=extend(mast,turn-Math.PI*.5,width*48/72);
  b.sprite('prop_pangu_banner',mast,width,turn,power);
  for(let i=0;i<3;i++){
    const gather=smooth((k+.12-i*.117)/.515);
    if(gather>=1)continue;
    const angle=side*(age*.93+TAU*i/3);
    const pearl=extend(eye,angle,w*(.172-.099*gather));
    const glow=power*(1-gather);
    b.sprite('prop_jade_ruyi',pearl,w*.094,angle,glow);
    jet(b.gl,'bolt',pearl,eye,w*.118,glow*.72,IVORY);
  }
  if(a.volley)return stormFront(b,eye,power);
  if(a.phase!=='approach'&&!a.strikesUnit())return;
  const top=add(target,side*w*(a.index%2?.121:-.138),-Math.max(w*.422,target.y-b.frame.height*.095));
  const contact=lerpPoint(top,target,k**1.438);
  const strength=power*smooth(k*2.4);
  const breadth=w*.561;
  jet(b.gl,'heaven',top,contact,breadth,strength,IVORY);
  jet(b.gl,'bolt',top,contact,breadth*.614,strength*.827);
  lightMap(b.gl,'splinters',contact,breadth,breadth*.828,0,strength,IVORY);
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
  yuanshi:imperialStorm,wen_zhong:tempest,leizhenzi:tempest,boss_wenzhong:tempest,
};

export function drawMystery(gl:GlEngine,f:MotionFrame) {
  const render=spells[f.action.cast.deityId];
  if(!render)return false;
  f=forkFrame(f);
  const a=f.action;
  const sustain=a.volley && a.route==='chord'?1-smooth((a.time-a.contactAt-a.waveAt(f.receivers.length-1))/.216):f.fade;
  const alpha=sustain*smooth(f.windup*1.471)*revealCast(f);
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
