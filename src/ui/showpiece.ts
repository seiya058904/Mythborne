import { marigold, ocean, silkPainter, vermilion, wisteria } from '../render/celestialSilk';
import type { CardRenderItem, GlEngine } from '../render/glEngine';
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
  paint(x,y,h,time,a,pennant,.147,thread,1.54);
  paint(x,y,h,time,a,knot,.133,thread,3.47);
  gl.drawPortal(gateX,gateY,h*.918,h*.88,tilt,a,false);
  gl.drawAureole(seal,ringX,ringY,h*.759,-spin,.97*a);
  gl.drawAureole('sky',ringX,ringY,h*.641,spin*.71,.47*a,true);
  paint(x,y,h,time,a,bow,.092,thread,1.32);
  gl.drawCards([{...card,figureOnly:true,lift:0,hover:.32,flip:0,alpha:a,roll:slide*.117}],time);
  gl.drawPortal(gateX,gateY,h*.918,h*.88,tilt,a,true);
  paint(x,y,h,time,a*.93,undefined,0,[1,.46,.03],.45,1,-.195,true);
  paint(x,y,h*.991,time,a*.59,undefined,0,[1,.64,.04],2.24,1,-.139,true);
  paint(x,y,h,time,a,train,.096,thread,2.72,.52);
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
