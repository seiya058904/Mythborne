import type { Vault } from './vault';
import type { CardRenderItem, GlEngine } from '../render/glEngine';
import { marigold, ocean, silkPainter, wisteria, type SilkColor } from '../render/celestialSilk';

const firstWave=new Float32Array([
   .01,.22, -.24,.304, -.48,.19, -.637,.178, -.79,.243, -.93,.172, -1.06,.02, -1.33,.13,
]);
const secondWave=new Float32Array([
   -.1,.26, .271,.194, .487,.27, .728,.155, .883,.159, 1.05,.281, 1.18,.25, 1.458,.077,
]);
const glows:SilkColor[]=[[.41,1.,.79],[.86,.65,1.],[1.,.68,.19]];
const threads:SilkColor[]=[ocean,wisteria,marigold];
const pearl:SilkColor=[1.17,.8,.474];

/** Lit grains stream up from the dais. The same cone expands into a
 * corona at the opening, narrows, then catches the edge of a turning card. */
const lights=new WeakMap<GlEngine,ReturnType<typeof press>>();
function press(engine:GlEngine) {
  const gl=engine.gl;
  const p=engine.linkProgram(`#version 300 es
    precision highp float;
    uniform vec4 frame;
    uniform vec2 res;
    out vec2 pt;
    void main(){
      vec2 pos=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      pt=(vec2(pos.x,1.-pos.y)*res-frame.xy)/frame.z;
      gl_Position=vec4(pos*2.-1.,0.,1.);
    }`,`#version 300 es
    precision highp float;
    in vec2 pt;
    uniform vec4 pulse;
    uniform vec3 tone;
    out vec4 frag;
    void main(){
      float t=pulse.x, flame=pulse.y, charge=pulse.z;
      float d=length(pt);
      if (d>1.21) discard;
      float theta=atan(pt.y,pt.x+.00001);
      float a=pt.x*(1.-.28*pt.y);
      float threads=.47+.23*sin(a*43.-t*.86)+.241*sin(a*83.+t*1.24);
      float beam=(.094+.22*charge+.16*flame)*threads;
      beam*=1.-smoothstep(.29,.61,abs(a));
      beam*=smoothstep(-.85,.28,pt.y)*(1.-smoothstep(.56,.68,pt.y));
      float haze=.145+.119*charge+.63*flame;
      float brush=sin(29.*theta+t*1.44)*.48+.5;
      float edge=.124+.32*pow(brush,12.)+.26*pow(abs(sin(theta*13.-t*.8)),9.);
      float pattern=(edge+.18*pow(abs(sin(47.*theta+t)),27.))*flame*(1.-smoothstep(.27,1.21,d));
      float brim=1.-smoothstep(.004,.027,abs(d-pulse.w));
      float bloom=(1.-smoothstep(.24,.64,d))*haze;
      vec3 pale=mix(tone,vec3(1.),.55*flame);
      // Fine brass inlays around the dais. Two tracks of incised marks
      // turn with the pull, staying outside the painted centre.
      float orbit=d-.55-.036*charge;
      float line=1.-smoothstep(.0007,.003,abs(abs(orbit)-.018));
      float ticks=smoothstep(.955,.99,cos(72.*theta+.51*t+charge*2.5))*(1.-smoothstep(.009,.016,abs(orbit)));
      float stud=1.-smoothstep(.008,.014,abs(orbit)+abs(sin(theta*6.+.0425*t+charge*.208))*.132);
      float inlay=(line*.41+ticks*.43+stud)*(.66+charge*.31);
      pale=mix(pale,vec3(1.,.806,.45),min(1.,inlay*3.));
      float seal=clamp(beam+bloom+pattern+brim*flame*.62+inlay,0.,.95);
      frag=vec4(pale,seal);
    }`);
  const frame=gl.getUniformLocation(p,'frame'),res=gl.getUniformLocation(p,'res'),
    pulse=gl.getUniformLocation(p,'pulse'),tone=gl.getUniformLocation(p,'tone');
  engine.canvas.addEventListener('webglcontextlost',()=>lights.delete(engine),{once:true});
  return (x:number,y:number,h:number,t:number,color:SilkColor,flame:number,charge:number,rim:number)=>{
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    gl.useProgram(p); gl.bindVertexArray(null);
    gl.uniform2f(res,engine.width,engine.height);
    gl.uniform4f(frame,x,y,h,0);
    gl.uniform4f(pulse,t,flame,charge,rim); gl.uniform3fv(tone,color);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

type CardFromBook=(type:'deity'|'treasure',id:string,x:number,y:number,w:number,h:number,
   yaw:number,pitch:number,flip:number,plain:boolean)=>CardRenderItem;

export function drawVault(gl:GlEngine,ps:Vault,slot:DOMRect|null,at:number,px:number,py:number,
                          reduced:boolean,makeCard:CardFromBook) {
  const t=reduced?0:at;
  if (reduced)px=py=0;
  const opening=ps.phase==='ripping';
  const reveal=ps.phase==='revealing';
  const k=ps.dissolve;
  const active=ps.items[ps.revealIdx];
  const light=reveal&&ps.shown?Math.min(1,(ps.turnAge-.17)*9):0;
  const aura=active?.rank>=4?1:active?.rank>=3?.82:.46;
  const peak=reduced?0:opening?Math.sin(Math.PI*(k**.66)):reveal&&light>0?
    aura*light*Math.max(0,1-ps.turnAge/1.1):0;
  const width=Math.max(gl.width,gl.height*1.777)*(1.019+peak*.063);
  gl.drawPanel('skyarchive',gl.width*(.5-.009*px),gl.height*(.50-.009*py),width,width/1.777,1,ps.phase==='summary'?.33:reveal?.51:.78);
  if(ps.phase==='summary'){
    const gallery=ps.gallery;
    if(!gallery)return;
    const port=gallery.port.getBoundingClientRect(),cards:CardRenderItem[]=[];
    for (let i=0;i<gallery.places.length;i++){
      const b=gallery.places[i].getBoundingClientRect(),item=ps.items[i];
      if(!item||b.width<3||b.bottom<port.top||b.top>port.bottom) continue;
      const focus=i===gallery.focus;
      const deal=reduced?1:Math.min(1,Math.max(0,(ps.displayTime-i*.088)/.53));
      const turn=(1-deal)**2.13;
      const face=makeCard(item.kind,item.id,b.left+b.width*.5,b.top+b.height*(.5+turn*.33),
        b.width,b.height,focus?px*.156:Math.sin(t*1.54+i)*.023,focus?-py*.137:0,Math.PI*turn,false);
      cards.push({...face,lift:focus?.14:0,hover:focus?.93:.19,alpha:Math.min(1,deal*4.7)});
    }
    gl.drawCardRow(cards,t,port);
    return;
  }
  if(!slot?.height)return;
  const paint=silkPainter(gl);
  const showTime=Math.min(1,ps.displayTime/.55);
  const grow=reduced?0:Math.pow(1-showTime,3);
  const x=slot.left+slot.width*.5;
  const y=slot.top+slot.height*.5;
  const seal=ps.tierNum, isScroll=ps.mode==='deity';
  const h=Math.min(slot.height,slot.width*(isScroll?1.51:1.176));
  const cy=y+h*(.068*grow+Math.sin(t*1.884)*.012);
  const tint:SilkColor=light>0?[parseInt(active.color.slice(1,3),16)/255,
    parseInt(active.color.slice(3,5),16)/255,parseInt(active.color.slice(5,7),16)/255]:glows[seal];
  const rise=ps.ripProgress;
  const glow=lights.get(gl)??press(gl);
  lights.set(gl,glow);
  const wheel=seal===0?'tide':seal===1?'sky':isScroll?'lotus':'dragon';
  gl.drawAureole('sky',x,y,h*(1.372+.125*peak),-t*.056+rise*.223,.157+peak*.29);
  gl.drawAureole(wheel,x,y,h*(1.08+.17*peak),t*.058-rise*1.34,.208+peak*.54);
  if(active&&light>0&&active.rank===4) {
    gl.drawAureole(isScroll?'dragon':'tide',x,cy,h*(1.53+.15*peak),-.19*t,.85*light);
    gl.drawAureole('sky',x,cy,h*1.604,.046*t,.59*light,true);
  }
  glow(x,y,h,t,tint,peak,rise,.31+Math.min(1,reveal?ps.turnAge*1.44:k)*.58);
  paint(x,cy,h,t,.57,firstWave,.092,isScroll?pearl:ocean,1.31,1.58);
  paint(x,cy,h,t,.57,secondWave,.081,isScroll?pearl:ocean,2.47,1.29);
  paint(x,cy,h,t,.715,secondWave,.037,threads[seal],.48,1.4);
  if(!reveal) {
    const size=h*(isScroll?.956:.829)*(1-.12*grow+.065*peak);
    gl.drawPacks([{
      tierKey:ps.cover(),tierNum:seal,
      x,y:cy+h*(isScroll?0:.053), w:size*(isScroll?.58:.934), h:size,
      tiltX:px*.23+Math.sin(t*.97)*.102-.55*grow, tiltY:-py*.12+Math.sin(t*.736)*.061,
      roll:(isScroll?.108:.022)+Math.sin(t*.72)*.052+.092*grow-(reduced?0:rise*.093),
      lift:.115+rise*.244, rip:rise, dissolve:k, glowCol:tint,
    }],t);
    paint(x,cy+h*.10,h,t,.84,undefined,0,[1,.71,.21],.95,1,-.087,true);
  } else if(active) {
    const ratio=isScroll?108/136:96/112;
    const size=Math.min(slot.height,slot.width/ratio);
    const cards:CardRenderItem[]=[];
    // Keep the last revealed card to the left. The right card uses only
    // the common back. No future id or quality is needed to build it.
    const earlier=ps.items[ps.revealIdx-1];
    const wide=gl.width>930&&gl.height>520&&gl.width/size>2.28;
    const deal=earlier?grow:0;
    if(wide) {
      for(const side of [-1,1]){
        if(side===-1&&!earlier||side===1&&ps.revealIdx+1===ps.items.length)continue;
        const item=side<0?earlier:active;
        const fan=side<0?1-deal:1;
        const wingH=size*(1-.369*fan);
        const wing=makeCard(item.kind,item.id,x+side*size*.57*fan,cy+size*.071*fan,
          wingH*ratio,wingH,-side*.28*fan,.04*fan,side>0?Math.PI:0,false);
        cards.push({...wing,roll:side*.26*fan,lift:0,hover:0,dim:.57*fan,alpha:side<0?.96:.96-deal*.96});
      }
    } else if(earlier && deal>.004) {
      const out=1-deal;
      const last=makeCard(earlier.kind,earlier.id,x-size*.61*out,cy+size*.077*out,
        size*ratio,size,.32*out,0,0,false);
      cards.push({...last,roll:-.22*out,alpha:deal});
    }
    // Inherit the waiting back's position. Use a shorter slide on phones.
    const actual=size*(1-.134*grow-(wide?.235:.065)*deal+.043*peak);
    const card=makeCard(active.kind,active.id,x+size*(wide?.57:.32)*deal,cy,
      actual*ratio,actual,px*.22-.28*deal,-py*.18,ps.cardFlip,false);
    cards.push({...card,roll:deal*(wide?.26:.12),dim:deal*.57,alpha:wide?1:1-deal});
    gl.drawCards(cards,t);
    if(active.rank===4&&light>0){
      paint(x,cy,h,t+.38,light*.92);
      paint(x,cy,h,t,light*.95,undefined,0,tint,1.2,1,-.245,true);
    }
  }
  paint(x,cy,h,t,.8+.2*peak);
}
