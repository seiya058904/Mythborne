import { Brush, add, bearing, extend, GOLD, IVORY, TAU, WHITE } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { apparitionPose, familiar, flow, jet, lightMap } from './battleVision';
import type { GlEngine } from './glEngine';

const JADE:RGB=[.33,1,.79], ICE:RGB=[.463,.863,1], ROSE:RGB=[1,.481,.593];
const GEMS:RGB[]=[ROSE,[1,.831,.247],JADE,[.316,.693,1],[.771,.425,1]];
const STONES=['red','gold','jade','azure','violet'];
type Pose=ReturnType<typeof apparitionPose>;

function gem(b:Brush,p:Point,i:number,size:number,angle:number,alpha:number){
  b.sprite('prop_stone_'+STONES[i],p,size*.816,angle,alpha);
  lightMap(b.gl,'splinters',p,size*2.19,size*2.19,angle,alpha*.866,GEMS[i]);
}

function mend(b:Brush,v:Pose,alpha:number){
  const f=b.frame,k=f.launch,a=f.action;
  const {w,side,anchor,age,rise}=v;
  const hand=a.awakened?anchor(.883,.245):anchor(.886,.202);
  const top={x:f.width*(f.arena?.split?.5+side*.129:.5+side*.162),y:Math.max(f.height*.217,hand.y-w*.081)};
  const ascent=smooth((age-.312)/.777);
  const gate=lerpPoint(hand,top,ascent);
  const casting=smooth((k-.064)/.746);
  const seal=w*(.153+.077*ascent+.086*casting);
  const opening=smooth((age-.109)/.46);
  const spent=1-smooth((k-.49)/.56);
  // Five stones rise in sequence to mend the missing span of the sky.
  // They never pile up directly on the portrait or obscure the hands.
  for(let i=0;i<5;i++){
    const come=smooth((age-.102*i)/.524);
    const theta=TAU*i/5+age*.552;
    const base=add(hand,side*w*(.143+.39*i/4),w*(.102+.171*Math.sin(theta)));
    const end=extend(gate,theta,seal*(.918-.18*casting));
    end.y=Math.max(f.height*.111,end.y);
    const stone=lerpPoint(base,end,come);
    gem(b,stone,i,w*(.084+.028*rise),theta*.534,alpha*come*(.3+.7*spent));
    if(come>.137){
      const bridge=extend(lerpPoint(gate,stone,.5),theta+Math.PI*.5,w*.037);
      flow(b.gl,'prism',gate,bridge,stone,w*.116,alpha*.667*come*spent,age*5+i,GEMS[i]);
    }
  }
  const weave=opening*alpha;
  const focus=add(gate,0,w*.038);
  lightMap(b.gl,'rainbow',focus,side*w*(.43+.614*ascent),w*.271,-side*.243,weave*spent*.574);
  familiar(b.gl,'crystal',gate,w*(.104+.098*casting),-.161+age*.22,weave*spent);
  if(a.awakened){
    const phoenix=add(gate,side*w*(f.arena?.split?.311*casting:.038),w*(.194-.078*casting));
    familiar(b.gl,'phoenix',phoenix,side*w*(.379+.298*casting),side*-.163,
      alpha*smooth((age-.627)/.471)*(1-.587*casting),[1,.884,.745]);
  }
  // Detached colour filaments over the real recipients. Their ends reach
  // the cards at the same instant as the ward, including a revived ally.
  for(const [i,r] of f.receivers.entries()){
    const t=smooth((k-i*.023)/(1-i*.023));
    const p=lerpPoint(gate,r,t);
    p.y-=w*.156*Math.sin(Math.PI*t);
    const tail=smooth((k-.386-i*.023)/(1-i*.023));
    const q=lerpPoint(gate,r,tail);
    q.y-=w*.156*Math.sin(Math.PI*tail);
    const through=lerpPoint(gate,r,(tail+t)*.5);
    through.y-=w*.156*Math.sin(Math.PI*(tail+t)*.5);
    const light=alpha*smooth(t*6.4);
    flow(b.gl,'prism',q,through,p,w*(.167-.009*i),light*.893,age*9+i);
    gem(b,p,i%5,w*.099,t*3.1,light*spent);
    if(t>.29)lightMap(b.gl,'jade',r,w*.423,w*.414,-.196,light*.472*smooth((t-.29)/.681));
  }
}

function dew(b:Brush,v:Pose,alpha:number){
  const {w,side,anchor,age}=v;
  const f=b.frame,k=f.launch;
  const lip=f.action.awakened?anchor(.926,.191):anchor(.782,.482);
  const source=add(lip,side*w*.086,w*.209);
  const spill=smooth((age-.176)/.517);
  jet(b.gl,'rainbow',lip,lerpPoint(lip,source,spill),w*.091,alpha*.649,JADE);
  for(const [i,r] of f.receivers.entries()){
    const u=smooth((k-i*.018)/(1-i*.018));
    const theta=(i-2.5)*.611+age;
    const bead=add(source,w*.117*Math.cos(theta),w*.074*Math.sin(theta));
    const p=lerpPoint(bead,r,u);
    p.y-=w*(.227+.058*(i%3))*Math.sin(Math.PI*u);
    flow(b.gl,'jade',source,add(lerpPoint(source,p,.5),0,-w*.109*u),p,w*.109,
      alpha*u*(1-.511*u),age*6.6+i*1.3);
    const size=w*(.074+.051*u);
    familiar(b.gl,'pearls',p,size,theta*.237,alpha*spill*(1-u*.753),ICE);
    const landing=smooth((k-.618)/.382);
    const pad=add(r,0,(f.arena?.unitH??w*.36)*.343);
    const d=(f.arena?.unitW??w*.332)*(.448+.584*landing);
    lightMap(b.gl,'shock',pad,d*1.78,d*.437,0,alpha*landing,JADE);
    familiar(b.gl,'lotus',pad,d,.047,alpha*landing*.917);
  }
  if(f.action.awakened) {
    const birds=add(lip,side*w*(.306+.634*k),-.091*w-.092*w*Math.sin(k*Math.PI));
    familiar(b.gl,'cranes',birds,side*w*.561,side*-.097,alpha*spill*(1-k*.772));
  }
}

function elixir(b:Brush,v:Pose,alpha:number) {
  const {w,anchor,age,side}=v;
  const f=b.frame,k=f.launch;
  const mouth=f.action.awakened?anchor(.837,.227):anchor(.826,.533);
  const boil=smooth((age-.14)/.704);
  const fire=add(mouth,0,-w*.12);
  for(const s of [-1,1]){
    const center=add(fire,side*w*(.141*s+.143),-w*.056);
    lightMap(b.gl,s<0?'fire':'jade',center,w*.477,w*.314,-Math.PI*.5+s*.32,alpha*boil*.81);
  }
  const disk=add(fire,side*w*(f.arena?.split?.16:-.053),-w*.087);
  const d=w*(.143+.17*boil);
  b.gl.drawPlate('sacraments',17,disk.x,disk.y,d,d,age*.853,alpha*boil*(1-.483*k),WHITE,k*1.53,.638);
  // The nine pills rise out of the brazier, then follow nine separate arcs.
  for(let i=0;i<9;i++){
    const theta=i*TAU/9-age*1.33;
    const ready=smooth((age-.037*i)/.49);
    const start=lerpPoint(mouth,extend(disk,theta,d*.643),ready);
    const target=f.receivers[i%Math.max(1,f.receivers.length)];
    const t=target?smooth((k-i*.017)/(1-i*.017)):0;
    const p=lerpPoint(start,target??disk,t);
    p.y-=Math.sin(t*Math.PI)*w*(.109+.043*(i%3));
    if(t>0)b.beam(lerpPoint(start,p,.714),p,GOLD,alpha*t*.871,w*.039,12);
    gem(b,p,i%2?1:2,w*.076,theta,alpha*ready);
  }
}

function decree(b:Brush,v:Pose,alpha:number){
  const f=b.frame,k=f.launch;
  const {w,anchor,side,age}=v;
  const hand=f.action.awakened?anchor(.947,.39):anchor(.913,.369);
  const fly=smooth((age-.27)/.413);
  const scroll=add(hand,w*side*(f.arena?.split?.17:-.063),w*.076);
  const bottom=add(scroll,0,w*.172);
  const open=w*(.052+.502*fly);
  b.gl.drawPlate('sacraments',10,scroll.x,scroll.y,open,w*.458,-side*.073,alpha*fly,WHITE,
    fly*1.428,.46);
  for(const [i,r] of f.receivers.entries()){
    const t=smooth((k-i*.024)/(1-i*.024));
    const end=lerpPoint(bottom,r,t);
    end.y-=w*.116*Math.sin(t*Math.PI);
    const d=w*(.123+.132*t);
    flow(b.gl,'gold',bottom,add(lerpPoint(bottom,end,.5),0,-w*.073*t),end,w*.123,
      alpha*fly*.629,age*7.4+i);
    b.sprite('prop_talisman_seal',end,d*.419,-.383*(1-t),alpha*fly);
    if(t>.446){
      const q=add(end,0,-d*.292);
      lightMap(b.gl,'heaven',q,d*1.32,d*1.873,0,alpha*smooth((t-.446)/.5));
    }
  }
}

function scripture(b:Brush,v:Pose,alpha:number) {
  const {w,anchor,age,side}=v;
  const f=b.frame,k=f.launch;
  const crown=f.action.awakened?anchor(.798,.396):anchor(.912,.208);
  const heart=anchor(.611,.443);
  const light=smooth((age-.174)/.73);
  for(let i=0;i<3;i++){
    const t=smooth((age-.196*i)/.517);
    const start=lerpPoint(heart,crown,t);
    const r=w*(.186+.114*i+.258*k);
    lightMap(b.gl,'shock',add(start,side*w*.046*i,w*.143*i),r,r*.268,-side*.166,alpha*t*.622);
  }
  const height=(f.arena?.unitH??w*.322);
  for(const [i,r] of f.receivers.entries()){
    const t=smooth((k-i*.019)/(1-i*.019));
    const p=lerpPoint(crown,r,t);
    p.y-=Math.sin(t*Math.PI)*w*.241;
    flow(b.gl,'music',crown,add(lerpPoint(crown,p,.5),0,-w*.196*t),p,w*.168,
      alpha*light*(1-t*.62),age*6.3+i);
    const d=height*(.203+t*.38);
    b.sprite('prop_golden_bowl',p,d*.71,0,alpha*light);
    lightMap(b.gl,'heaven',p,d*1.35,d*2.138,0,alpha*light*t);
  }
}

function rosary(b:Brush,v:Pose,alpha:number){
  const f=b.frame,k=f.launch;
  const {w,x,y,age}=v;
  const r=w*(.493+.075*Math.sin(age*2.263));
  const spin=age*(1.207+k*.543);
  const light=smooth((age-.154)/.485);
  let previous:Point|undefined;
  for(let i=0;i<=9;i++){
    const theta=spin+(i%9)*TAU/9;
    const bead=add({x,y},r*Math.cos(theta),w*.262*(.557+Math.sin(theta)));
    const t=smooth((k-.086)/.914);
    const target=f.receivers[i%Math.max(f.receivers.length,1)];
    const p=lerpPoint(bead,target??bead,t);
    p.y-=w*.193*Math.sin(Math.PI*t);
    if(previous)b.beam(previous,p,IVORY,alpha*light*(1-t),w*.022,14);
    if(i!==9){
      const d=w*(.056+.053*light+.029*Math.sin(theta));
      b.sprite('prop_sea_pearl_orb',p,d,0,alpha*light);
      lightMap(b.gl,'splinters',p,d*1.43,d*1.38,spin,alpha*light,ICE);
    }
    previous=p;
  }
  for(const r of f.receivers){
    const start=add(r,0,(f.arena?.unitH??w*.4)*.43);
    const aim=add(r,0,-w*.096);
    const width=(f.arena?.unitW??w*.37)*1.55;
    lightMap(b.gl,'tide',lerpPoint(start,aim,k),width,width*.811,bearing(start,aim)*-.141,alpha*k*.793);
  }
}

function foxfire(b:Brush,v:Pose,alpha:number){
  const {w,age,anchor,side}=v;
  const {launch:k,receivers}=b.frame;
  const palm=anchor(.914,.18);
  const light=alpha*smooth((age-.143)/.55);
  const flare=(q:Point,size:number,turn:number,shine:number)=>{
    lightMap(b.gl,'fire',q,size*side,size,turn,light*shine,ROSE);
    lightMap(b.gl,'splinters',q,size*.661,size*.663,turn,light*shine,ROSE);
  };
  for(const [index,target] of receivers.entries()){
    const u=(index+.5)/receivers.length;
    const t=smooth((k-.173*u)/(1-.173*u));
    const drift=age*2.14+u*TAU;
    const q=lerpPoint(palm,target,t);
    q.x+=w*.174*Math.cos(drift)*(1-t);
    q.y+=w*(.124*Math.sin(drift)*(1-t)-.292*Math.sin(Math.PI*t));
    const tail=add(lerpPoint(palm,q,.457),w*.061*Math.cos(drift),-w*.056*t);
    flow(b.gl,'void',palm,tail,q,w*.109,light*(1-t)*.721,age*7+index,ROSE);
    flare(q,w*(.266+.123*t),-Math.PI*.5+.37*Math.cos(drift),.89);
    const landing=smooth((t-.587)/.413);
    const pad=add(target,0,(b.frame.arena?.unitH??w*.36)*.293);
    lightMap(b.gl,'fireLotus',pad,w*.478,w*.311,0,light*landing,[1,.606,.863]);
  }
}

const rites:Record<string,(b:Brush,v:Pose,alpha:number)=>void>={
  enemy_fox_spirit:foxfire,
  nuwa:mend,guanyin:dew,laojun:elixir,jiang_ziya:decree,tang_sanzang:scripture,sha_wujing:rosary,
};
export function drawGrace(gl:GlEngine,f:MotionFrame) {
  const render=rites[f.action.cast.deityId];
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
