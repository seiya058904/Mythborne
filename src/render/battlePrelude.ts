import type { GlEngine } from './glEngine';
import type { CinematicBanner } from './choreographer';
import { smooth, type RGB } from './battleMotion';
import { WHITE } from './battleBrush';
import { manifestation, poses } from './battleVision';
import { DEITIES } from '../data/deities';
import studies from './studies.json';
import { drawSignature } from './oathGesture';

// Surveyed on 200 px contact prints of the trimmed transparent sources.
// Mark the brow and the physical point of interest (seal, blade or grip).
type Pin = [number,number,number,number];
const marks=new Map<string,Pin>(Object.entries(studies).map(([id,v])=>[id,v.map(p=>p/200) as Pin]));

export function closeUpPath(id:string) {
  return marks.has(id)?'ui/oaths/'+id+'.webp':'';
}
export function closeUpId(b:Pick<CinematicBanner,'deityId'|'awakened'|'bossPhase'>){
  const id=b.deityId!;
  return b.awakened || id==='boss_luohou' && (b.bossPhase??1)>1 ? id+'_awakened' : id;
}
export function preludeOpacity(t:number){
  return Math.max(0,Math.min(1,t*15,(1-t)*9));
}

// Feather the full-screen painting separately from the inscription. Its
// outer frames meet the live battlefield with zero opacity velocity.
export function paintingOpacity(t:number) {
  return smooth(Math.min(t/.109,(1-t)/.171));
}

/** Each entrance owns the whole viewport, from both sides of the arena.
 * Major schools share an atmosphere, with a distinct second-act stage. */
export function realmFor(id:string,awakened=false):['north-sea'|'genesis-sky'|'realms'|'omens'|'empyrean'|'pilgrimage'|'tutelary'|'zenith-sky'|'celestial-sky'|'celestial-dawn',number] {
  const court=['xifang','donghuang','yuhuang','kunpeng'].indexOf(id);
  if(awakened&&id==='kunpeng')return ['north-sea',0];
  if(court>=0)return [awakened?'celestial-dawn':'celestial-sky',court];
  if(id==='hongjun'||id==='luohou')return ['zenith-sky',(id==='luohou'?2:0)+Number(awakened)];
  if(id==='pangu')return ['genesis-sky',0];
  if(id==='hou_yi')return ['empyrean',0];
  if(id==='yang_jian')return ['empyrean',1];
  if(id==='nuwa')return ['empyrean',2];
  if(id==='laojun')return ['empyrean',3];
  if(id==='zhu_bajie')return ['realms',1];
  // Lotus incarnation, not the volcanic cradle of Red Boy.
  if(id==='nezha')return ['realms',2];
  if(id==='yunxiao')return ['pilgrimage',0];
  if(id==='tang_sanzang')return ['pilgrimage',1];
  if(id==='sha_wujing')return ['pilgrimage',2];
  if(id==='tieshan')return ['pilgrimage',3];
  if(id==='baize'||id==='jiang_ziya')return ['tutelary',0];
  if(id==='boss_lijing'||id==='yuanshi')return ['tutelary',1];
  // The tide panel is free now that Kunpeng has his own full-width sea.
  if(id==='zhao_gongming')return ['celestial-dawn',3];
  if(id==='ao_bing'||id==='boss_aobing')return ['tutelary',2];
  if(id==='leizhenzi')return ['tutelary',3];
  if(id==='tongtian'||id==='enemy_sky_guard')return ['omens',0];
  if(['boss_luohou','enemy_chaos_fiend','shen_gongbao','enemy_fox_spirit'].includes(id))return ['omens',1];
  if(id==='fuxi')return ['omens',2];
  if(id==='sun_wukong')return ['omens',3];
  if(id==='xingtian')return ['tutelary',3];
  if(id==='niu_mowang'||id==='boss_niumowang')return ['zenith-sky',2];
  const element=DEITIES[id]?.element;
  return ['realms',element==='thunder'?0:element==='water'?1:element==='fire'?3:2];
}

/** Material 9 writes the supplied alpha over every pixel. Only omit the
 * underlying scene while this exact material is ready and fully opaque. */
export function coversBattlefield(gl:GlEngine,b:CinematicBanner) {
  if(!b.deityId || (b.tag!=='ultimate' && b.tag!=='exclusive') ||
      !poses.has(b.deityId) || paintingOpacity(1-b.timer/b.maxTimer)!==1)return false;
  const [sheet,cell]=realmFor(b.deityId,!!b.awakened);
  return gl.beginCoveredPainting(sheet,cell);
}

export function drawPrelude(gl:GlEngine,b:CinematicBanner,img:HTMLImageElement|ImageBitmap|undefined,reduced:boolean){
  const id=b.deityId!, key=closeUpId(b), pin=marks.get(key);
  if(!poses.has(id))return;
  const [realm,cell]=realmFor(id,!!b.awakened);
  const alpha=paintingOpacity(1-b.timer/b.maxTimer);
  if(alpha<.004)return;
  const t=reduced?.5:1-b.timer/b.maxTimer;
  const {width:w,height:h}=gl, tall=w<=h;
  const left=b.team!=='enemy', dir=left?1:-1;
  const leave=smooth((t-.827)/.176);
  const enter=1-smooth(t/.238);
  const north=realm==='north-sea';
  const dao=realm==='zenith-sky'&&cell===1;
  gl.openPainting(realm,cell,left,tall,t,alpha);
  const presence=alpha*(1-enter*.88)*(1-.925*leave);
  const approach=t*.857+.114*smooth((t-.224)/.27);
  const base=tall?Math.min(w*1.197,h*.826):Math.min(w*.624,h*1.18);
  const prop=id==='hou_yi'||id==='xingtian'||id==='leizhenzi'&&b.awakened;
  const breadth=prop ? Math.min(base,w*(tall?1.013:.53),h*.998) : base;
  // Pull back from the face to reveal the hand seal on exclusive cards.
  // Keep the established framing for the two wide compositions and calm mode.
  const focus=b.tag==='exclusive'&&!north&&!dao&&!reduced ? .76-.69*approach : approach;
  const size=breadth*(north?(tall?.763:.826):dao?(tall?.993:.931):1)*(.963+.083*focus+.107*enter+.034*leave);
  const pan=-enter*.478+leave*.215+(t-.5)*.056;
  const inset = north ? (tall?-.235:-.068) : tall ? id==='shen_gongbao' && b.awakened ? -.159 : 0 :
    id==='wen_zhong' ? -.095 : id==='zhao_gongming' && b.awakened ? -.055 : 0;
  const x=w*(tall?.5:(left?.252:.748))+dir*(pan+inset+(prop?(tall?-.016:-.021):(.675-(pin?.[0]??.675))*(tall?.547:.215)))*size;
  const y=dao?h*(tall?.33:.435):north?h*(tall?.469:.561):tall ? h*.361 : h*.497;
  const headroom=prop ? .029 : (.271-(pin?.[1]??.271))*.679+.065;
  const at={x, y:y+size*(headroom-.046*approach+.13*enter)};
  const roll=dir*(.009-.027*approach-.097*enter+.041*leave);
  const iridescent:RGB=left?[1,.916,.71]:[.864,.627,1];
  if(!reduced){
    const x0=at.x-dir*.62*size;
    const wake=presence*(.417-.179*approach);
    const p=(d:number,j:number)=>({x:x0+dir*d*size,y:at.y+j*size});
    // Cross-light behind the mane. Let the original silhouette occlude it.
    gl.drawStroke('streaks',left?0:8,p(-.29,.157),p(.173,.34-.069*t),
      p(.618,.266),p(1.294,.13+.067*t),size*.211,wake,t*5,iridescent);
  }
  if(pin && img?.width && (!('complete' in img) || img.complete && img.naturalWidth)){
    const lens={id,lit:key!==id,alpha:presence,t,size,sign:dir,at,roll,pins:pin,card:false,tall,reduced};
    const sheen=reduced?-1:(t-.12)*2.32;
    const glint=reduced?.22:Math.pow(Math.max(0,1-Math.abs(t-.502)*4.56),2);
    drawSignature(gl,lens,true);
    gl.paintStudy(key,img,at,dir*size,roll,presence,sheen,glint,t,pin);
    drawSignature(gl,lens,false);
  } else {
    // Changing speed in the middle of a fight can outrun the network.
    const {sheet,pose}=manifestation(id,!!b.awakened);
    gl.drawPlate(sheet,pose,at.x,at.y,dir*size*.824,size*.824,roll,presence,WHITE,1,.164,t);
  }
}
