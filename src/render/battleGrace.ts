import { Brush, add, bearing, extend, GOLD, IVORY, TAU, WHITE } from './battleBrush';
import { lerpPoint, smooth, type MotionFrame, type Point, type RGB } from './battleMotion';
import { apparitionPose, familiar, flow, jet, lightMap, revealCast } from './battleVision';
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
  const {w,side,age,rise}=v;
  const hand={x:f.home.x,y:f.home.y-w*.17};
  const top={x:f.width*.5,y:f.height*(f.arena?.split?.425:.372)};
  const ascent=smooth((age-.312)/.777);
  const gate=lerpPoint(add(top,0,w*.17),top,ascent);
  const casting=smooth((k-.064)/.746);
  const seal=w*(.241+.123*ascent+.053*casting);
  const opening=smooth((age-.109)/.46);
  const spent=1-smooth((k-.49)/.56);
  // Five stones rise in sequence to mend the missing span of the sky.
  // A rotating pentagon closes before the pearls fly to the rescued cards.
  const gems:Point[]=[];
  for(let i=0;i<5;i++){
    const come=smooth((age-.102*i)/.524);
    const theta=TAU*i/5+age*.552;
    const base=extend(hand,theta,w*.143);
    const end=extend(gate,theta,seal*(.918-.18*casting));
    end.y=Math.max(f.height*.111,end.y);
    const stone=lerpPoint(base,end,come);
    gems.push(stone);
    gem(b,stone,i,w*(.119+.046*rise),theta*.534,alpha*come*(.3+.7*spent));
    if(come>.137){
      const bridge=extend(lerpPoint(gate,stone,.5),theta+Math.PI*.5,w*.037);
      flow(b.gl,'prism',gate,bridge,stone,w*.116,alpha*.667*come*spent,age*5+i,GEMS[i]);
    }
  }
  const bridge=alpha*spent*smooth((age-.52)/.39);
  for(const [i,p] of gems.entries()){
    jet(b.gl,'rainbow',p,gems[(i+1)%5],w*.111,bridge*.74,GEMS[i]);
    jet(b.gl,'gold',p,gems[(i+2)%5],w*.026,bridge*.54,GEMS[i]);
  }
  const weave=opening*alpha;
  const focus=add(gate,0,w*.038);
  lightMap(b.gl,'rainbow',focus,side*w*(.43+.614*ascent),w*.271,-side*.243,weave*spent*.574);
  familiar(b.gl,'crystal',gate,w*(.104+.098*casting),-.161+age*.22,weave*spent);
  if(a.awakened){
    const phoenix=add(gate,side*w*.055*casting,w*(.197-.34*casting));
    familiar(b.gl,'phoenix',phoenix,side*w*(.536+.354*casting),side*-.163,
      alpha*smooth((age-.627)/.471)*(1-.587*casting),[1,.884,.745]);
  }
  // Detached colour filaments over the real recipients. Their ends reach
  // the cards at the same instant as the ward, including a revived ally.
  const h=f.arena?.unitH??w*.383;
  for(const [i,r] of f.receivers.entries()){
    // Route rear filaments between the forward cards. Reflect the light
    // in the lower third, where the artist placed the gems in hand.
    const arc=!f.arena?.split&&Math.abs(r.x-gate.x)<h*.37?h*(r.y>gate.y?.524:-.524):0;
    const end=add(r,0,h*.173);
    const onArc=(v:number)=>{
      const lift=Math.sin(Math.PI*v);
      return add(lerpPoint(gate,end,v),arc*lift,-w*.156*lift);
    };
    const t=smooth((k-i*.023)/(1-i*.023));
    const tail=smooth((k-.386-i*.023)/(1-i*.023));
    const p=onArc(t),q=onArc(tail),through=onArc((tail+t)*.5);
    const light=alpha*smooth(t*6.4);
    flow(b.gl,'prism',q,through,p,w*(.167-.009*i),light*.893,age*9+i);
    gem(b,p,i%5,w*.099,t*3.1,light*spent);
    if(t>.29)lightMap(b.gl,'jade',end,h*.951,h*.723,-.196,light*.438*smooth((t-.29)/.681));
  }
}

function dew(b:Brush,v:Pose,alpha:number){
  const {w,age,rise}=v;
  const f=b.frame,k=f.launch;
  const wide=f.arena?.split;
  const side=f.home.x<f.width*.5?-1:1;
  const d=w*(.434+.156*rise);
  const tilt=side*(.077+.627*smooth(k*1.92));
  // The willow branch occupies the right half of offerings[5]. Fit the
  // first drop to its tip after the same reflection and tilt as the vase.
  const center={x:f.width*.5-side*d*.14,y:f.height*(wide?.392:f.home.y>f.height*.5?.333:.533)};
  const source=extend(extend(center,tilt,d*side*.359),tilt+Math.PI*.5,d*.106);
  const pour=alpha*rise*(1-.672*smooth((k-.42)/.58));
  if(f.action.awakened){
    const birds=add(center,side*d*(.491+.304*k),-d*.337);
    familiar(b.gl,'cranes',birds,d*.733*side,-side*.11,pour*.72);
  }
  b.gl.drawPlate('offerings',5,center.x,center.y,d*side,d,tilt,pour,WHITE,1,.149);
  lightMap(b.gl,'jade',source,d*.29,d*.268,age,pour);
  const tail=smooth((k-.34)/.94);
  const fade=alpha*(1-smooth((f.action.time-f.action.contactAt)/.17));
  for(const [i,r] of f.receivers.entries()){
    const u=smooth((k-i*.018)/(1-i*.018));
    const at=(t:number)=>add(lerpPoint(source,r,t),0,-w*(.084+.038*(i%3))*Math.sin(Math.PI*t));
    const p=at(u);
    const light=fade*smooth(u*5);
    flow(b.gl,'jade',at(tail),at((tail+u)*.5),p,w*.082,light*.79,age*6.6+i*1.3);
    familiar(b.gl,'pearls',p,w*.095,age*.44,light,ICE);
    const landing=smooth((k-.8)/.2);
    const pad=add(r,0,(f.arena?.unitH??w*.36)*.362);
    const bloom=(f.arena?.unitW??w*.332)*.685;
    lightMap(b.gl,'shock',pad,bloom*1.7,bloom*.365,0,alpha*landing*.712,JADE);
    b.gl.drawPlate('companions',11,pad.x,pad.y,bloom,bloom*.65,.047,alpha*landing*.887,WHITE,1,.167);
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
    const at=(u:number)=>add(lerpPoint(start,target??disk,u),0,-Math.sin(u*Math.PI)*w*(.109+.043*(i%3)));
    const p=at(t);
    // Sample the pill's own flight. Its tail dissolves before contact.
    const tail=Math.max(0,t-.196);
    const light=alpha*smooth(t*4)*(1-smooth((t-.69)/.31));
    if(light>.01)b.ribbon(at(tail),at((tail+t)*.5),p,w*.013,GOLD,light*.68);
    const visible=i<f.receivers.length?1:1-smooth((t-.71)/.29);
    gem(b,p,i%2?1:2,w*.076,theta,alpha*ready*visible);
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
    const h=f.arena?.unitH??w*.374;
    const tag=add(r,h*(r.x<f.width*.5?-.229:.229),h*.143);
    const end=lerpPoint(bottom,tag,t);
    end.y-=w*.116*Math.sin(t*Math.PI);
    const d=w*(.123+.132*t);
    flow(b.gl,'gold',bottom,add(lerpPoint(bottom,end,.5),0,-w*.073*t),end,w*.123,
      alpha*fly*.629,age*7.4+i);
    b.sprite('prop_talisman_seal',end,d*.35,-.383*(1-t),alpha*fly);
    if(t>.446){
      const q=add(end,0,-d*.292);
      lightMap(b.gl,'heaven',q,d*.811,d*1.513,0,alpha*.793*smooth((t-.446)/.5));
    }
  }
}

function scripture(b:Brush,v:Pose,alpha:number) {
  const {w,age,rise}=v;
  const f=b.frame,k=f.launch;
  const wide=f.arena?.split;
  const height=f.arena?.unitH??w*.322;
  const light=alpha*smooth((age-.064)/.43);
  const hold=light*(1-smooth((k-.25)/.67));
  const size=Math.min(w*.59,height*(wide?1.64:1.38))*(1-.16*(1-rise)+.04*Math.sin(age*3));
  const bowl={x:f.width*.5,y:f.height*(wide?.46:.366)+size*(.052*(1-rise)-.062*k)};
  const crown=add(bowl,0,-size*.284);
  // One vessel rises into the gap, then the light separates at its rim.
  lightMap(b.gl,'shock',add(bowl,0,size*.277),size*1.28,size*.248,0,hold*.78,GOLD);
  b.gl.drawPlate('offerings',6,bowl.x,bowl.y,size,size,0,hold*.92,WHITE,1,.237);
  lightMap(b.gl,'shock',crown,size*.693,size*.141,0,hold*.69,IVORY);
  if(f.action.awakened)b.star(crown,size*.134,IVORY,hold*(.67+.29*Math.sin(age*5)));
  for(const [i,r] of f.receivers.entries()){
    const t=smooth((k-i*.019)/(1-i*.019)),shine=light*smooth(t*5);
    if(shine<.008)continue;
    const bow=!wide&&Math.abs(r.x-crown.x)<height*.38?height*.605:0;
    const at=(u:number)=>add(lerpPoint(crown,r,u),bow*Math.sin(Math.PI*u),height*(.243*u-.434*Math.sin(Math.PI*u)));
    const p=at(t),tail=smooth((k-.286)/.787);
    flow(b.gl,'gold',at(tail),at((tail+t)*.5),p,w*.089,shine*.796,age*6.3+i);
    const d=height*(.203+t*.38);
    b.sprite('prop_golden_bowl',p,d*.71,0,shine);
    lightMap(b.gl,'heaven',p,d*1.35,d*2.138,0,shine*t);
  }
}

function rosary(b:Brush,v:Pose,alpha:number){
  const f=b.frame,k=f.launch;
  const {w,age,rise}=v;
  const wide=f.arena?.split,height=f.arena?.unitH??w*.322;
  const center={x:f.width*.5,y:f.height*(wide?.473:.395)};
  const rx=Math.min(f.width*(wide?.103:.373),w*.468)*(.84+.16*rise);
  const ry=height*(wide?.517:.25);
  const spin=age*.93;
  const light=smooth((age-.154)/.485);
  const orbit=(i:number)=>add(center,rx*Math.cos(spin+i*TAU/9),ry*Math.sin(spin+i*TAU/9));
  const thread=alpha*light*(1-smooth(k/.167));
  for(let i=0;i<9;i++){
    const theta=spin+i*TAU/9;
    const bead=orbit(i);
    // Untie the cord before the beads fly to different cards.
    if(thread>.02)b.ribbon(bead,orbit(i+.5),orbit(i+1),height*.043,[.26,.793,.82],thread*.79);
    const t=smooth((k-.13)/.87);
    const target=f.receivers[i%Math.max(f.receivers.length,1)];
    const p=lerpPoint(bead,target??bead,t);
    p.y+=height*(.276*t-.408*Math.sin(Math.PI*t));
    const shine=alpha*light*(i<f.receivers.length?1:1-smooth((t-.41)/.53));
    const d=height*(.251+.047*Math.sin(theta));
    b.sprite('prop_sea_pearl_orb',p,d,0,shine);
    lightMap(b.gl,'splinters',p,d*1.34,d*1.22,spin,shine*.62,ICE);
  }
  for(const r of f.receivers){
    const start=add(r,0,(f.arena?.unitH??w*.4)*.43);
    const aim=add(r,0,height*.264);
    const width=(f.arena?.unitW??w*.37)*1.23;
    lightMap(b.gl,'tide',lerpPoint(start,aim,k),width,width*.56,bearing(start,aim)*-.141,alpha*smooth((k-.37)/.63)*.74);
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
  const alpha=f.fade*smooth(f.windup*1.471)*revealCast(f);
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
