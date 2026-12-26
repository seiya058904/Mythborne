import { marigold, ocean, silkPainter } from '../render/celestialSilk';
import type { CardRenderItem, GlEngine } from '../render/glEngine';
import type { Showcase } from './sanctum';

const knot=new Float32Array([
  .051,-.066, .235,-.185, .40,-.227, .517,-.131, .61,-.174, .737,-.345, .862,-.299, 1.142,-.354,
]);
const bow=new Float32Array([
  -.098,.1, -.323,.06, -.479,.12, -.437,.215, -.552,.262, -.659,.209, -.736,.251, -.744,.318,
]);

export function drawShowpiece(gl:GlEngine,show:Showcase,card:CardRenderItem,time:number,slide:number) {
  const {x,y,h}=card;
  const a=1-Math.abs(slide);
  if (show.kind==='deity') {
    // Keep the collector's card intact. Both moving layers and the orbiting
    // sparks are behind it, including the four corners during a swipe.
    const lit=card.finish && card.finish!=='standard';
    const s=h*(gl.width>gl.height?.801:.789);
    const cy=y+h*(.009*Math.sin(time*1.58)-.008);
    const pivot=x-card.tiltX*s*.125, lift=cy-card.tiltY*s*.181;
    const crest=card.element==='water'?'tide':card.element==='wood'||card.element==='fire'?'lotus':
      card.element==='thunder'?'dragon':'sky';
    const spin=time*.105+slide*.28;
    gl.drawAureole('sky',pivot,lift,s*1.37,-spin*.68,a*.71);
    gl.drawAureole(crest,x,cy,s*1.24,spin,a*(lit?.96:.88));
    gl.drawAureole('sky',pivot,lift,s*1.39,-spin*.68,a*(.24+.08*Math.cos(time*1.721)),true);
    silkPainter(gl)(x,cy,s*1.103,time,a*.89);
    gl.drawCards([{...card,x,y:cy,h:s,w:s*108/136,alpha:a,hover:.42,roll:slide*.07}],time);
    return;
  }
  const paint=silkPainter(gl);
  gl.drawAureole('sky',x,y,h*1.074,-time*.052,.61*a);
  gl.drawAureole('dragon',x,y,h*.99,time*.116,.82*a);
  paint(x,y,h,time,.8*a,bow,.08,marigold,1);
  paint(x,y,h,time,.92*a,knot,.115,ocean,4);
  const size=h*.728;
  gl.drawCards([{...card,y:y-h*.038,w:size*6/7,h:size,alpha:a}],time);
  paint(x,y,h,time,.83*a);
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
