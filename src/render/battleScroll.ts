import { add, WHITE } from './battleBrush';
import { clamp, lerpPoint, smooth, type ArenaProjection, type Point, type RGB } from './battleMotion';
import { flow, lightMap, type Current } from './battleVision';
import { tabletIndex } from './ceremonialWeapons';
import type { GlEngine } from './glEngine';


const aqua: RGB=[.402,.933,1],amber: RGB=[1,.721,.298],purple: RGB=[.871,.429,1];
type SpellKind = 'art'|'array'|'guardian';

export class ScrollCast {
  t=0;
  readonly contact:number;
  readonly end:number;
  readonly icon:number;
  readonly small:boolean;
  readonly targets:Point[];
  constructor(readonly kind:SpellKind, readonly id:string, points:Point[],
    private width:number,private height:number,quiet:boolean) {
    this.targets=points.map(({x,y})=>({x,y}));
    this.icon=tabletIndex(id);
    this.small=quiet;
    this.contact=quiet?.167:kind==='guardian'?.327:kind==='array'?.363:
      id==='art_break_array'?.659:id==='art_spirit_breath'?.416:.572;
    this.end=this.contact+(quiet?.162:kind==='array'?.25:.348);
  }


  reflow(p:ArenaProjection,width:number,height:number) {
    this.width=width;
    this.height=height;
    for(const target of this.targets)Object.assign(target,p.point(target.x,target.y));
  }


  draw(gl:GlEngine,quiet:boolean) {
    const {t,contact,end,icon,width,height,targets}=this;
    if(t<.001||t>=end||icon<0)return;
    const hold=clamp(t/contact);
    const enter=smooth(hold/.43);
    const settle=smooth((t-contact)/(end-contact));
    const travel=smooth((hold-.372)/.628);
    const launch=Math.sin(travel*Math.PI);
    const alpha=enter*(1-settle);
    const w=Math.min(width*.337,height*.254);
    const mid={x:width*.5,y:height*(width>height?.453:.429)};
    const home=targets[0]??mid;
    const tablet=(index:number,point:Point,size:number,turn=0,opacity=alpha,facet=1)=>{
      gl.drawPlate('tablets',index,point.x,point.y,w*size*facet,w*size,turn,opacity,
        WHITE,hold*1.73,.619,t);
    };
    if(quiet||this.small){
      tablet(icon,mid,.643,0,alpha);
      return;
    }
    if(this.kind==='art'){
      gl.beginFxBatch();
      gl.pushFxQuad(mid.x,mid.y,width*1.97,height*1.643,[.017,.029,.073,.513*alpha],0,0,0,-4,false);
      gl.flushFxBatch(t,false);
    }
    const hands=(id:Current,origin:Point,tip:Point,thickness:number,arch:number,glow=alpha)=>{
      const middle=add(lerpPoint(origin,tip,.5),0,-w*arch);
      flow(gl,id,origin,middle,tip,w*thickness,glow,t*9.7);
    };
    const wave=(q:Point,size:number,opacity:number,color:RGB,tilt=0)=>{
      lightMap(gl,'shock',q,w*size,w*size*.366,tilt,opacity,color);
    };
    const shrine=add(mid,0,w*(.168*(1-enter)-.136*launch-.036*travel));
    const open=.573+.411*enter;
    const arrive=smooth((hold-.841)/.159);

    if(this.kind==='guardian'){
      // Flash the engraved face once. The sealed back reaches the same
      // point from which the response will subsequently turn over.
      const pivot=lerpPoint(shrine,home,travel);
      const angle=travel*Math.PI;
      const scale=(open-.538*travel)*(1-.094*settle);
      pivot.y-=w*.279*launch;
      lightMap(gl,'void',pivot,w*scale*1.743,w*scale*1.712,t*2.34,alpha*.686);
      tablet(travel<.5?icon:13,pivot,scale,-.122*launch,alpha,Math.abs(Math.cos(angle)));
      wave(home,.854+.561*settle,alpha*arrive,purple);
      return;
    }
    if(this.kind==='array'){
      const sign=home.x<width/2?1:-1;
      const tilt=sign*(1-travel)*.96;
      const deploy=lerpPoint(shrine,home,travel);
      const breadth=w*(.686+.257*enter+.23*launch+.473*settle);
      wave(home,1.367*travel+.577*settle,alpha,amber);
      if(icon===16){
        for(const d of [-1,1])lightMap(gl,'blade',deploy,w*.274,w*1.65,d*.776,alpha*launch);
      }else if(icon===17){
        tablet(22,add(deploy,0,w*.131),open*.913,tilt,alpha*launch);
      }else if(icon===18){
        lightMap(gl,'void',deploy,breadth*1.57,breadth*1.57,-t*3.6,alpha*.68,aqua);
      }else if(icon===19){
        lightMap(gl,'rainbow',deploy,breadth*1.44,breadth*.716,tilt,alpha);
      }else{
        lightMap(gl,'tide',deploy,breadth*1.71,breadth*.976,-.166,alpha);
      }
      gl.drawPlate('tablets',icon,deploy.x,deploy.y,breadth,breadth*(1-.456*travel),
        tilt,alpha*(1-.266*travel),WHITE,hold*1.624,.618,t);
      return;
    }

    switch(this.id) {
      case 'art_spirit_breath': {
        // The hand retracts during the incantation. Collect the two spirits
        // in the censer, under the same title that reports the actual gain.
        const bowl=add(shrine,0,w*.071);
        const origin=add(bowl,0,-w*.201);
        lightMap(gl,'jade',origin,w*1.584,w*.966,-.037,alpha);
        for(const sign of [-1,1]){
          const spiral=hold*4.863+1.03, arm=(1-travel)*w;
          const q=add(origin,sign*arm*.851*Math.sin(spiral),arm*(.347*Math.cos(spiral)-.126));
          const tail=add(origin,sign*arm*.828*Math.sin(spiral-1.395),arm*(.347*Math.cos(spiral-1.395)-.126));
          const through=add(origin,sign*arm*.966*Math.sin(spiral-.73),arm*(.392*Math.cos(spiral-.73)-.126));
          flow(gl,sign<0?'jade':'sea',tail,through,q,w*.284,alpha,t*7.66);
          tablet(29,q,.207,sign*t*1.88,alpha*(1-travel));
          lightMap(gl,'splinters',q,w*.412,w*.412,sign*t,alpha);
        }
        tablet(icon,bowl,open*(1+.125*launch),0,alpha);
        lightMap(gl,'jade',origin,w*.958,w*.957,0,alpha*arrive);
        wave(bowl,1.157+settle*.658,arrive*alpha,aqua);
        break;
      }
      case 'art_shift_formation': {
        const other=targets[1]??shrine;
        const pivot=lerpPoint(shrine,lerpPoint(home,other,.5),travel);
        for(const sign of [-1,1]){
          const q=sign===1?home:other;
          const tail=sign===1?other:home;
          const head=lerpPoint(tail,q,travel);
          head.y-=sign*.363*w*launch;
          hands(sign===1?'sea':'gold',tail,head,.274,.289*travel*sign,alpha*travel);
          lightMap(gl,'tide',head,sign*w*.662,w*.379,.413*sign,alpha);
          wave(q,1.096*arrive,alpha,aqua);
        }
        tablet(icon,pivot,open*(1-.516*travel),t*5.239,alpha*(1-.666*travel));
        break;
      }
      case 'art_aegis_bell': {
        const gem=add(shrine,0,-w*.043);
        lightMap(gl,'scarlet',gem,w*1.26,w*1.06,t*.67,alpha*(1-travel));
        for(const [i,q] of targets.entries()) {
          const p=lerpPoint(gem,q,travel);
          const rise=.18+.064*(i%3);
          p.y-=w*rise*launch;
          if(launch>.01)hands('flame',gem,p,.138,rise*travel,alpha*launch*.81);
          tablet(icon,p,.218,0,alpha*travel);
          lightMap(gl,'scarlet',p,w*.69,w*.69,0,alpha*arrive);
        }
        tablet(icon,gem,open*(.85-.49*travel),-.17*launch,alpha*(1-travel));
        break;
      }

      case 'art_golden_elixir': {
        const pearl=add(shrine,0,-w*.041);
        lightMap(gl,'fireLotus',pearl,w*1.641,w*1.147,0,alpha*.852);
        for(const [i,q] of targets.entries()){
          const p=lerpPoint(pearl,q,travel);
          p.y-=w*(.178+.058*(i%3))*launch;
          hands('jade',pearl,p,.196,.135*travel,alpha*.813);
          tablet(3,p,.227,0,alpha*travel*(1-settle));
          lightMap(gl,'jade',p,w*.592,w*.589,t*.66,alpha*arrive);
        }
        tablet(icon,pearl,open*(1-.473*travel),0,alpha*(1-.681*travel));
        break;
      }
      case 'art_break_array': {
        // The spike points down the local Y axis. Seat the actual point
        // on the formation anchor, not its half-transparent bounding box.
        const headroom=home.y-height*.094;
        const dip=headroom>w*1.438;
        const origin=dip?add(home,0,-w*1.33):lerpPoint(shrine,home,.153);
        const tip=lerpPoint(origin,home,travel*travel);
        const d=w*open;
        const direction=Math.atan2(home.y-origin.y,home.x-origin.x)-Math.PI/2;
        const turn=direction+.148*(1-travel)*Math.sin(t*11);
        const start=add(tip,d*.931*Math.sin(turn),-d*.931*Math.cos(turn));
        const center=add(tip,d*.471*Math.sin(turn),-d*.471*Math.cos(turn));
        hands('bolt',start,tip,.497,.023,alpha);
        wave(tip,.866+settle,alpha,amber);
        tablet(icon,center,open,turn);
        lightMap(gl,'fault',home,w*(1+settle),w*.619,0,alpha*arrive);
        lightMap(gl,'splinters',home,w,w,.411,alpha*arrive);
        break;
      }
      case 'art_battle_drum': {
        const beat=Math.sin(Math.PI*hold*2);
        const d=open*(1+.118*Math.abs(beat));
        for(const i of [0,1]) {
          const echo=smooth((hold-.317*i)/.622);
          wave(shrine,.584+2.106*echo,alpha*(1-echo),amber,i?.271:-.171);
        }
        for(const q of targets) {
          const march=lerpPoint(shrine,q,travel);
          const heel=add(march,0,w*.187);
          const height=w*(.417+.157*Math.abs(beat));
          lightMap(gl,'fire',add(heel,0,-height*.5),height,w*.489,-1.571,alpha*travel);
          wave(heel,.636,alpha*travel,amber);
        }
        tablet(icon,shrine,d,-.086*beat);
        break;
      }
      case 'art_weak_curse': {
        lightMap(gl,'void',shrine,1.657*w,1.665*w,-t*2.77,alpha*.724);
        for(const [i,q] of targets.entries()) {
          const front=lerpPoint(shrine,q,travel);
          front.y-=launch*w*(i%2?.294:-.294);
          hands('void',shrine,front,.31,travel*(i%2?.174:-.174),alpha*.81);
          tablet(icon,front,.398,.157*Math.sin(t*3+i),alpha*travel);
          lightMap(gl,'nightLotus',q,w*.76,w*.599,0,alpha*arrive);
        }
        tablet(icon,shrine,open,-.141*(1-travel),alpha*(1-.863*travel));
        break;
      }
      case 'art_divine_focus': {
        const crown=add(home,0,-.309*w);
        const p=lerpPoint(shrine,crown,travel);
        p.y-=w*.259*launch;
        lightMap(gl,'heaven',p,.843*w,1.732*w,.019,alpha);
        for(const sign of [-1,1]){
          const tail=add(p,sign*w*(.795-.344*travel),w*.106);
          const middle=add(p,sign*w*.281,-w*.258);
          flow(gl,'flame',tail,middle,p,.233*w,alpha*.764,t*7.3);
        }
        wave(add(home,0,.308*w),1.121,alpha*arrive,amber);
        tablet(icon,p,open*(1-.429*travel));
        break;
      }
    }
  }
}

/** The back is still rendered by the seal flip. Its front ejects a
 * response only after the hinge has turned past the viewer. */
export function drawIntercession(gl:GlEngine,face:string,targets:Point[],from:Point,d:number,age:number) {
  const icon=tabletIndex(face.slice('prop_scroll_'.length));
  const release=smooth((age-.241)/.278);
  const after=smooth((age-.518)/.482);
  const power=smooth((age-.241)/.143)*(1-after);
  if(power<.006)return;
  const orbit=Math.sin(Math.PI*release);
  const token=(index:number,q:Point,w:number,turn:number,alpha:number,aspect=1)=>
    gl.drawPlate('tablets',index,q.x,q.y,w*aspect,w,turn,alpha,WHITE,1,.39,age);
  for(const [i,receiver] of targets.entries()){
    const point=lerpPoint(from,receiver,release);
    const bend=i%2?.27:-.36;
    const mid=add(lerpPoint(from,point,.5),0,bend*d*release);
    const streak=(type:Current,size:number)=>{
      flow(gl,type,from,mid,point,size*d,power*.782,age*9.16+i);
    };
    const radius=d*(targets.length>1?.778:1.11);
    switch(icon){
      case 8: // Golden protection
        streak('gold',.371);
        lightMap(gl,'heaven',point,radius*1.135,radius*1.461,0,power*.921);
        token(22,point,radius*.764,orbit*.71,power*.866);
        break;
      case 9: { // The dragon seal plunges onto the initiating enemy.
        const height=add(receiver,0,-d*1.112);
        const drop=lerpPoint(height,receiver,release*release);
        lightMap(gl,'tide',drop,d*1.672,d*.891,0,power);
        token(9,add(drop,0,-d*.376),d*.926,-.461*(1-release),power);
        lightMap(gl,'shock',receiver,d*(1.167+after),d*.566,0,power*release,aqua);
        break;
      }
      case 10:
        streak('swords',.431);
        token(21,point,radius,0,power*.876,.193+.811*release);
        lightMap(gl,'blade',point,radius*.67,radius*1.58,-.493,power);
        break;
      case 11: {
        streak('jade',.337);
        const pearl=add(point,0,-d*.391*after);
        token(29,pearl,radius*.418,age*2.61,power);
        lightMap(gl,'jade',pearl,radius*1.367,radius,0,power);
        break;
      }
      case 12: {
        streak('prism',.331);
        const ghost=add(point,0,-d*(.31*orbit+.461*after));
        token(12,ghost,radius*(.576+.416*release),.39*Math.sin(age*9),power);
        lightMap(gl,'jade',ghost,radius*1.356,radius*1.351,0,power*after);
        break;
      }
    }
  }
}
