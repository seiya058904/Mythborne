import type { GlEngine } from './glEngine';
import type { CinematicBanner } from './choreographer';
import { smooth, type RGB } from './battleMotion';
import { WHITE } from './battleBrush';
import { manifestation, panoramaSheets, poses } from './battleVision';
import studies from './studies.json';
import { drawSignature } from './oathGesture';

// Surveyed on 200 px contact prints of the trimmed transparent sources.
// Mark the brow and the physical point of interest (seal, blade or grip).
type Pin = [number,number,number,number];
const marks=new Map<string,Pin>(Object.entries(studies).map(([id,v])=>[id,v.map(p=>p/200) as Pin]));

export function closeUpPath(id:string) {
  return marks.has(id)?'ui/oaths/'+id+'.webp':'';
}
export function closeUpId(b:CinematicBanner){
  const id=b.deityId!;
  return b.awakened || id==='boss_luohou' && (b.bossPhase??1)>1 ? id+'_awakened' : id;
}
export function preludeOpacity(t:number){
  return Math.max(0,Math.min(1,t*15,(1-t)*9));
}

/** A card breaks the frame at the shoulder. Rage replaces the battlefield
 * from horizon to horizon. Camera motion pivots around the painted gaze. */
export function drawPrelude(gl:GlEngine,b:CinematicBanner,img:HTMLImageElement|ImageBitmap|undefined,reduced:boolean){
  const id=b.deityId!, key=closeUpId(b), pin=marks.get(key);
  const sky=key==='boss_luohou_awakened'?38:poses.get(id);
  if(sky===undefined)return;
  const alpha=preludeOpacity(1-b.timer/b.maxTimer);
  if(alpha<.004)return;
  const t=reduced?.5:1-b.timer/b.maxTimer;
  const card=b.tag==='exclusive';
  const {width:w,height:h}=gl, tall=w<=h;
  const left=b.team!=='enemy', dir=left?1:-1;
  const leave=smooth((t-.827)/.176);
  const enter=1-smooth(t/(card?.21:.237));
  const aperture=1-.955*enter-.956*leave;
  const edge=aperture*(card?(tall?.201:.217):.566);
  const tilt=(tall?.062:.146)*(card?1:enter+leave);
  gl.openPainting(panoramaSheets[sky>>3],sky%8,left,tall,edge,tilt,t,alpha,card?1:0);
  const presence=alpha*(1-enter*.88)*(1-.925*leave);
  const approach=t*.857+.114*smooth((t-.224)/.27);
  const base=tall?Math.min(w*(card?.886:1.197),h*(card?.552:.824)):
    Math.min(w*(card?.505:.636),h*(card?.738:1.203));
  const prop=key==='hou_yi'||key==='zhu_bajie';
  const breadth=prop ? Math.min(base,w*(tall?.926:.503),h*(card?.713:.967)) : base;
  const size=breadth*(.963+.083*approach+.107*enter+.034*leave);
  const pan=-enter*.478+leave*.215+(t-.5)*.056;
  const x=w*(tall?.5:(left?.252:.748))+dir*(pan+(prop?-.046:(.675-(pin?.[0]??.675))*(tall?.547:.215)))*size;
  const y=tall ? h*(card?.417:.361) : h*(card?.498:.497);
  const clearance=key==='zhu_bajie'?.09:key==='hou_yi'?.033:0;
  const at={x, y:y+size*((.271-(pin?.[1]??.271))*.679+.065+clearance-.046*approach+.13*enter)};
  const roll=dir*(.009-.027*approach-.097*enter+.041*leave);
  const iridescent:RGB=left?[1,.916,.71]:[.864,.627,1];
  if(!card){
    const x0=at.x-dir*.62*size;
    const wake=presence*(.417-.179*approach);
    const p=(d:number,j:number)=>({x:x0+dir*d*size,y:at.y+j*size});
    // Cross-light behind the mane. Let the original silhouette occlude it.
    gl.drawStroke('streaks',left?0:8,p(-.29,.157),p(.173,.34-.069*t),
      p(.618,.266),p(1.294,.13+.067*t),size*.211,wake,t*5,iridescent);
  }
  if(pin && img?.width && (!('complete' in img) || img.complete && img.naturalWidth)){
    const lens={id,lit:key!==id,alpha:presence,t,size,sign:dir,at,roll,pins:pin,card,tall,reduced};
    const sheen=reduced?-1:(t-.12)*2.32;
    const glint=reduced?.22:Math.pow(Math.max(0,1-Math.abs(t-.502)*4.56),2);
    drawSignature(gl,lens,true);
    gl.paintStudy(key,img,at,dir*size,roll,presence,sheen,glint,t,pin,card?dir*tilt:0,edge);
    drawSignature(gl,lens,false);
  } else {
    // Changing speed in the middle of a fight can outrun the network.
    const {sheet,pose}=manifestation(id,!!b.awakened);
    gl.drawPlate(sheet,pose,at.x,at.y,dir*size*.824,size*.824,roll,presence,WHITE,1,.164,t);
  }
}
