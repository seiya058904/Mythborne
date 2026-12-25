import { riteMantle } from '../render/riteMantle';
import { marigold, ocean, silkPainter, vermilion, wisteria } from '../render/celestialSilk';
import type { CardRenderItem, GlEngine, PropDrawItem } from '../render/glEngine';
import type { Showcase } from './sanctum';

// Control points travel away from the shoulder. The near end is pinned.
const pennant=new Float32Array([
   .14,.048, .27,-.249, .102,-.456, -.121,-.45, -.235,-.533, -.438,-.521, -.51,-.437, -.483,-.32,
]);
const knot=new Float32Array([
  .051,-.066, .235,-.185, .40,-.227, .517,-.131, .61,-.174, .737,-.345, .862,-.299, 1.142,-.354,
]);
const bow=new Float32Array([
  -.098,.1, -.323,.06, -.479,.12, -.437,.215, -.552,.262, -.659,.209, -.736,.251, -.744,.318,
]);
const train=new Float32Array([
   .99,.384, .701,.344, .491,.409, .29,.531, .03,.557, -.307,.478, -.459,.327, -.412,.266,
]);
// The initial pantheon carries the same objects as its combat figures.
// The outer arc passes behind the shoulder. Only the leading edge comes
// around the gold lip, below the hands and away from the face.
function escort(gl:GlEngine,id:string,card:CardRenderItem,t:number,opacity:number,near:boolean) {
  const {x,y,h,tiltX,tiltY}=card;
  const regalia:PropDrawItem[]=[];
  const reach=Math.min(.5,gl.width/h*.398);
  const drift=(near?-1:1)*.24;
  const put=(key:string,u:number,v:number,size:number,turn:number,mirror=false)=>{
    const propId='prop_'+key, frame=gl.propFrames[propId];
    if(!frame)return;
    const w=h*size;
    regalia.push({propId,x:x+(u-tiltX*drift)*h,y:y+(v-tiltY*drift)*h,w,h:w*frame.h/frame.w,
      rot:turn,flipX:mirror,tint:[1,1,1,opacity],flash:.06*(1+Math.sin(t*2.1+u))});
  };
  gl.beginFxBatch(false);
  const moon=(color:[number,number,number],d:number,phase:number)=>{
    const mx=x-h*(reach-.07+.15*tiltX),my=y-h*(.29+.034*Math.cos(t*.41));
    gl.pushFxQuad(mx,my,d*h*1.6,d*h*1.6,[...color,.69*opacity],0,1,0,4,true);
    gl.pushFxQuad(mx,my,d*h,d*h,[...color,opacity],0,50,phase,1,false);
    for(let i=0;i<2;i++)gl.pushFxQuad(mx+h*(.11*Math.sin(t*.38+i*3)-.04),my+h*(.051+.059*i),
      h*(.36+.085*i),h*.062,[...color,.92*opacity],0,54,0,0,false);
  };
  if(id==='nezha') {
    if(!near) {
      put('universe_ring',-.398,-.201+Math.sin(t*.96)*.027,.243,t*.54);
      put('wind_fire_wheel',reach-.069,-.037+.028*Math.cos(t*.97),.274,-t*.81);
    }
    // Folded petals corkscrew up the sides. The narrow axis turns first.
    for(let i=0;i<9;i++){
      const f=(i*.618+t*.147)%1;
      const turn=i*2.4+f*2.83;
      const front=i%3===0;
      if(front!==near)continue;
      const side=i%2?1:-1;
      const u=side*(reach-.034+.125*Math.sin(turn))-.19*tiltX;
      const v=.398-f*.878+.023*Math.cos(t+i);
      const size=h*(front?.085:.051);
      gl.pushFxQuad(x+h*u,y+h*v,size*(.19+.53*Math.abs(Math.cos(turn*2))),size,
        [1,.086+i*.019,.148,opacity*Math.min(1,f*6,(1-f)*5)],turn,51,0,side,false);
    }
  }else if(id==='yang_jian'&&!near) {
    moon([.39,.77,1],.34,.19);
    put('xiaotian_hound',-.387,.104+Math.sin(t*1.47)*.015,.41,-.17,true);
  }else if(id==='sun_wukong'&&!near) {
    moon([1,.29,.082],.413,.61+.065*Math.sin(t*.63));
    put('jingu_bang',.19,.046,.87,-.93+.041*Math.cos(t*.75));
  }else if(id==='tongtian'&&!near){
    for(let i=0;i<4;i++){
      const s=i<2?-1:1, u=reach-.153+.132*(i%2);
      gl.pushFxQuad(x+s*h*u,y+h*(.016+.044*Math.cos(t*.87+i*2)),.102*h,(.75-.18*(i%2))*h,
        [.73,.43,1,opacity],s*(.25+.18*(i%2)),53,0,0,false);
    }
  }else if(id==='nuwa'){
    for(const [i,key] of ['jade','red','azure','gold','violet'].entries()) {
      const theta=1.256637*i+t*.46,depth=Math.sin(theta);
      if((depth>.4)!==near)continue;
      put('stone_'+key,Math.cos(theta)*reach,.079+depth*.248,.082+depth*.019,theta);
    }
  }
  gl.flushFxBatch(t,false);
  gl.flushFxBatch(t,true);
  gl.drawProps(regalia);
}

export function drawShowpiece(gl:GlEngine,show:Showcase,card:CardRenderItem,time:number,slide:number) {
  const {x,y,h}=card;
  const paint=silkPainter(gl);
  const a=1-Math.abs(slide);
  if(show.kind==='treasure') {
    gl.drawAureole('sky',x,y,h*1.074,-time*.052,.61*a);
    gl.drawAureole('dragon',x,y,h*.99,time*.116,.82*a);
    paint(x,y,h,time,.8*a,bow,.08,marigold,1);
    paint(x,y,h,time,.92*a,knot,.115,ocean,4);
    const size=h*.728;
    gl.drawCards([{...card,y:y-h*.038,w:size*6/7,h:size,alpha:a}],time);
    paint(x,y,h,time,.83*a);
    return;
  }
  const seal=show.id==='nezha'||show.id==='nuwa'?'lotus':show.id==='tongtian'?'sky':'dragon';
  const thread=show.id==='nezha'||show.id==='sun_wukong'?vermilion:
    show.id==='tongtian'?wisteria:ocean;
  const tilt=.13+.038*Math.sin(time*.79)+card.tiltX*.57+slide*.195;
  const gateX=x+.01*h-card.tiltX*.21*h, gateY=y+.034*h-card.tiltY*.11*h;
  const ringX=x-.02*h-card.tiltX*.19*h, ringY=y-.155*h-card.tiltY*.17*h;
  const spin=time*.129;
  const ascended=card.finish&&card.finish!=='standard';
  if(!ascended){
    paint(x,y,h,time,a,pennant,.147,thread,1.54);
    paint(x,y,h,time,a,knot,.133,thread,3.47);
  }
  gl.drawPortal(gateX,gateY,h*.918,h*.88,tilt,a,false);
  gl.drawAureole(seal,ringX,ringY,h*.759,-spin,.97*a);
  gl.drawAureole('sky',ringX,ringY,h*.641,spin*.71,.47*a,true);
  if(ascended)riteMantle(gl,show.id,card.finish!,x,y,h,time,a,0,false);
  else {
    paint(x,y,h,time,a,bow,.092,thread,1.32);
    escort(gl,show.id,card,time,a,false);
  }
  gl.drawCards([{...card,figureOnly:true,lift:0,hover:.32,flip:0,alpha:a,roll:slide*.117}],time);
  gl.drawPortal(gateX,gateY,h*.918,h*.88,tilt,a,true);
  paint(x,y,h,time,a*.93,undefined,0,[1,.46,.03],.45,1,-.195,true);
  paint(x,y,h*.991,time,a*.59,undefined,0,[1,.64,.04],2.24,1,-.139,true);
  paint(x,y,h,time,a,train,.096,thread,2.72,.52);
  if(!ascended && (show.id==='nuwa'||show.id==='nezha'))escort(gl,show.id,card,time,a,true);
  paint(x,y,h,time,a*.91);
}

/** Pointer capture keeps swipes local. Suppress only the click generated
 * by that pointer, never a subsequent keyboard activation. */
export function bindShowpiece(slot:HTMLElement,step:(delta:number)=>void) {
  let point:{x:number;y:number;id:number}|undefined;
  slot.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0) return;
    point={x:e.clientX,y:e.clientY,id:e.pointerId};
    slot.setPointerCapture(e.pointerId);
  };
  slot.onpointercancel=()=>{point=undefined;};
  slot.onpointerup=e=>{
    if(!point||point.id!==e.pointerId) return;
    const dx=e.clientX-point.x, dy=e.clientY-point.y;
    point=undefined;
    if(Math.abs(dx)<30||Math.abs(dx)<Math.abs(dy)) return;
    step(dx<0?1:-1);
    const cancel=(event:MouseEvent)=>{
      if(event.detail) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    slot.addEventListener('click',cancel,{capture:true,once:true});
    window.setTimeout(()=>slot.removeEventListener('click',cancel,true),350);
  };
  slot.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
      e.preventDefault(); step(e.key==='ArrowLeft'?-1:1);
    }
  };
}
