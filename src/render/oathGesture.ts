import type { GlEngine } from './glEngine';
import { smooth, type Point } from './battleMotion';
import { WHITE, TAU, extend, bearing, span, add } from './battleBrush';
import { flow, jet, lightMap, familiar } from './battleVision';
import { breathAt, eyeMarks } from './closeupGaze';

/** Close-ups have a different lens from the stage. Keep prop and glint
 * coordinates in the same 200 px print space as studies.json until draw. */
export interface Lens {
  id:string;
  lit:boolean;
  t:number;
  alpha:number;
  size:number;
  card:boolean;
  tall:boolean;
  reduced:boolean;
  sign:number;
  roll:number;
  at:Point;
  pins:readonly [number,number,number,number];
}

export function registration(f:Lens,x:number,y:number) {
  const dx=f.sign*(x*.005-.5)*f.size,dy=(y*.005-.5)*f.size;
  const s=Math.sin(f.roll),c=Math.cos(f.roll);
  return {x:f.at.x+c*dx-s*dy, y:f.at.y+c*dy+s*dx};
}

/** The loose arrow travels along its actual shaft. Ease the string to the
 * resting length separately so it can rebound without recalling the arrow. */
export function nock(f:Lens) {
  const time=f.t-.604;
  const loose=Math.max(0,time);
  const rest=smooth(loose/.063);
  const snap=rest*(1+.115*Math.sin(95*(loose-.061))*Math.exp(-21*Math.max(0,loose-.061)));
  const anchor=registration(f,77.4,96.6), aim=registration(f,209,80);
  const angle=bearing(anchor,aim);
  const length=span(anchor,aim)*96/85;
  const pivot=extend(anchor,angle,snap*f.size*.241);
  const release=f.size*(loose*3.819+loose*loose*6.3);
  return {pivot,angle,length,tip:extend(aim,angle,release),tail:extend(anchor,angle,release),
    center:extend(anchor,angle,release+40/96*length)};
}

function arrow(gl:GlEngine,f:Lens){
  const {size:w,t,alpha:a}=f;
  const {pivot,angle,length,tip,tail,center}=nock(f);
  gl.beginFxBatch(false);
  for(const end of [registration(f,126,10),registration(f,125,185)]) {
    gl.pushFxQuad((end.x+pivot.x)*.5,(end.y+pivot.y)*.5,span(end,pivot),Math.max(1.44,w*.005),
      [1,.839,.374,a],bearing(end,pivot),22,1.7,0,false);
  }
  gl.flushFxBatch(t,false);
  const alpha=a*(1-smooth((t-.81)/.11));
  if(alpha<.013)return;
  const power=smooth((t-.19)/.394);
  const spark=extend(tail,angle,-length*.716*smooth((t-.619)/.132));
  jet(gl,'arrow',spark,tip,length*(.129+.244*power),alpha*(.29+.667*power));
  gl.drawProps([{propId:'prop_sun_arrow',...center,w:length,h:length*.18,rot:angle,tint:[1,1,1,alpha]}]);
}

function behind(gl:GlEngine,f:Lens) {
  const {id,sign:d,t,size:w,alpha:a,lit}=f;
  const p=(x:number,y:number)=>registration(f,x,y);
  if(id==='nezha'||id==='hong_haier') {
    // Both ends vanish under the arm rather than floating over the face.
    const tail=Math.sin(t*5.1)*9;
    gl.drawStroke('brocade',id==='nezha'?0:1,p(221,118-55*t),p(62,36+tail),
      p(66,202+tail),p(-44,91+9*t),w*.074,a,t*4,WHITE);
    if(id==='nezha'){
      const hoop=p(118,85),size=w*(.687+.124*smooth(t/.671));
      gl.drawPlate('offerings',0,hoop.x,hoop.y,d*size,size,d*t*.71,a,WHITE,1,.13,t);
    }
  } else if(id==='hongjun'||id==='luohou') {
    const axis=p(f.pins[0]*200,80), dao=id==='hongjun';
    const width=w*(.68+.41*smooth((t-.112)/.49));
    lightMap(gl,dao?'wheel':'nightLotus',axis,width,width,dao?t*.58:-t*.35,a*(lit?.72:.51));
    if(lit)lightMap(gl,dao?'heaven':'void',axis,w*1.22,w*1.22,-t*.207,a*.43);
  } else if(id==='pangu') {
    const source=lit?p(125,54):p(55,59);
    const end=p(198+51*t,-7);
    jet(gl,'bolt',source,end,w*.26,a*.643,[1,.49,.19]);
  } else if(id==='yang_jian' && !lit){
    const hound=p(178-13*t,126-14*t);
    familiar(gl,'hound',hound,-d*w*.311,-d*.21,a*.916,WHITE,t);
  } else if(id==='boss_luohou') {
    lightMap(gl,'nightLotus',p(102,118),d*w*1.704,w*1.373,0,a*(.52+.24*t));
  } else if(id==='tongtian'&&!lit) {
    const blades=['zhuxian','luxian','xianxian','juexian'];
    const swords=blades.map((key,i)=>{
      const r=smooth((t-.012-.069*i)/.344);
      const angle=d*(-1.814+.158*i+.092*(r-1));
      const v=p([63,82,146,158][i],125+74*(1-r)+[17,8,7,38][i]);
      return {propId:'prop_sword_'+key,...extend(v,angle,w*.293),
        w:w*.643,h:w*.643/3,rot:angle,tint:[1,1,1,a*r] as [number,number,number,number]};
    });
    gl.drawProps(swords);
  } else if(id==='leizhenzi'||id==='wen_zhong'||id==='boss_wenzhong'||id==='enemy_thunder_warden'){
    const move=(Math.sin(12.7*t)+1)*.5;
    jet(gl,'bolt',p(207+28*move,-31),p(138,164),w*(.299+.465*move),a*(.24+.408*move));
  } else if(id==='yunxiao'||id==='ao_bing'||id==='boss_aobing'||id==='enemy_yaksha'){
    lightMap(gl,'tide',p(161,102),d*w*.834,w*.877,d*(t-.441),a*.802);
  } else if(id==='sun_wukong' || id==='boss_niumowang'){
    const k=Math.sin(t*3.8)*17;
    gl.drawStroke('brocade',1,p(41,97),p(-98,93+k),p(123,25-k),p(-55,13+14*t),
      w*.083,a,t*3.67,WHITE);
  }
}

const bladesOnBack=[[30,44],[54,25],[153,26],[177,45]];
const notes=[[25,154,136,163],[53,159,161,164],[63,163,157,174]];

// Pairs of materials in leaves.webp. Wind lifts feathers and petals, while
// heavy fragments are ejected from below and fall back under gravity.
const trails:Record<string,[number,number]>={
  hongjun:[18,8],luohou:[20,7],xifang:[0,17],donghuang:[8,21],yuhuang:[18,23],kunpeng:[5,15],
  sun_wukong:[8,7],pangu:[9,8],hou_yi:[4,6],nezha:[0,7],yang_jian:[5,19],
  nuwa:[1,17],tongtian:[19,20],fuxi:[18,2],yuanshi:[23,8],guanyin:[2,0],
  laojun:[18,8],baize:[5,15],xingtian:[9,19],jiang_ziya:[18,23],zhao_gongming:[16,15],
  tieshan:[2,3],hong_haier:[0,21],yunxiao:[13,14],tang_sanzang:[0,12],leizhenzi:[22,5],
  ao_bing:[10,11],sha_wujing:[14,12],zhu_bajie:[1,23],shen_gongbao:[20,15],
  niu_mowang:[9,7],wen_zhong:[19,22],boss_luohou:[20,20],boss_lijing:[8,23],
  boss_aobing:[11,10],boss_wenzhong:[20,19],boss_niumowang:[9,6],enemy_yaksha:[14,10],
  enemy_fire_demon:[6,9],enemy_thunder_warden:[22,8],enemy_fox_spirit:[21,1],
  enemy_chaos_fiend:[20,20],enemy_sky_guard:[8,4],
};
function drift(gl:GlEngine,f:Lens,back:boolean){
  const pair=trails[f.id];
  if(!pair)return;
  const {t,size,sign,alpha}=f;
  const bulk=pair[0]===9||pair[0]===19||pair[0]===10;
  // Far bank crosses the skyline. Foreground veils follow only the hem,
  // staying clear of the face and the type, even when mirrored in portrait.
  for(let i=0;i<(back?6:3);i++){
    const noise=(i*37+pair[0]*61)%103/103;
    const phase=t*(1+noise*.45)+i*2.414;
    const q=(t+.94*noise)%1;
    const depth=back?.52+.326*noise:1+noise*.38;
    const spin=phase*(bulk?3.94:5.86);
    const lift=bulk?Math.sin(q*Math.PI):q+.043*Math.sin(spin);
    const y=back ? (f.tall?.64:.987)-lift*(bulk?.843:.669):.871-lift*(bulk?.162:.194);
    const x=back ? (f.tall?.917:1.217)-q*.478+noise*.142 : .683-q*.877+.09*noise;
    const center=registration(f,x*200,y*200);
    const h=size*depth*(bulk?.037:.048);
    const turn=sign*(bulk?spin:Math.sin(phase*2.47)*1.12+phase*.5);
    const flick=bulk?1:.638+.36*Math.sin(spin);
    const fade=Math.sin(q*Math.PI)**.693*(back?.672:.891);
    gl.drawPlate('leaves',pair[i%2],center.x,center.y,sign*h*flick,h,turn,alpha*fade,WHITE,1,.19,phase);
  }
}

export function drawSignature(gl:GlEngine,f:Lens,back:boolean){
  const {sign:d,alpha:a,t,size:w,lit,id,card,pins}=f;
  if(a<.013)return;
  if(!card&&!f.reduced)drift(gl,f,back);
  if(back) {
    if(!card&&!f.reduced)behind(gl,f);
    return;
  }
  if(id==='hou_yi'&&!lit)arrow(gl,f);
  if(f.reduced)return;
  const p=(x:number,y:number)=>registration(f,x,y);
  const finger=p(pins[2]*200,pins[3]*200);
  const eye=p(pins[0]*200,pins[1]*200);
  const pulse=Math.sin(smooth((t-.192)/.643)*Math.PI);
  const shine=(.204+.796*pulse)*a*(card?.61:1);
  if(id==='hou_yi'&&lit) {
    // The bow has already released. Follow its carved golden limb with a
    // glint, keeping flying arrows for the shot over the actual battlefield.
    const u=smooth((t-.216)/.51);
    lightMap(gl,'gold',p(85+94*u,167-34*u),w*.165,w*.114,-d*.31,shine*.713);
    lightMap(gl,'splinters',p(131,24),w*.129,w*.127,t*.41,shine*.611);
  } else if(id==='sun_wukong') {
    // Trace the engraved crown and the cylinder separately.
    if(lit){
      flow(gl,'gold',p(67,25),p(120,23),p(157,27),w*.038,shine*.895,t*7);
      lightMap(gl,'jade',p(80,125),d*w*.207,w*.183,d*(t-.5),shine);
    } else {
      const h=p(184,101);
      const sword=p(129,133);
      jet(gl,'gold',sword,h,w*.062,shine*.621);
    }
  }
  if(id==='nuwa'||id==='yuanshi'&&lit) {
    lightMap(gl,'splinters',finger,w*.187,w*.18,d*t*.402,shine*.417);
    if(id==='nuwa'&&!card) {
      // Five stones mend their orbit one by one. They are translucent
      // at the far side and pass underneath the outstretched fingertips.
      for(let i=0;i<5;i++){
        const phi=t*3.94+i*TAU/5;
        const r=w*(.161-.079*smooth((t-.461)/.402));
        const dx=d*r*Math.cos(phi), depth=Math.sin(phi);
        const side=w*(.038+.017*depth)*smooth((t-i*.061)/.24);
        gl.drawPlate('tablets',24+i,finger.x+dx,finger.y+r*depth*.461-.257*dx*d,
          side,side,phi,a*(.79+.18*depth),WHITE,1,.247,t);
      }
    }
  } else if(id==='nezha'){
    const wr=lit?p(129,116):p(53,145);
    lightMap(gl,lit?'fireLotus':'fire',wr,d*w*.191,w*.198,-d*.062,shine*.497);
    if(!card) {
      gl.drawStroke('brocade',0,p(-27,119-6*t),p(-7,171),p(73,158+12*Math.sin(t*4.37)),
        p(174,218-21*t),w*.054,a,t*8.71,WHITE);
    }
  } else if(id==='yang_jian') {
    const tian=lit?p(164,54):eye;
    const flare=shine*smooth((t-.097)/.314);
    lightMap(gl,'splinters',tian,w*.169,w*.148,d*.245,flare*.871);
    const reach=smooth((t-.337)/.311);
    const tip=extend(tian,d<0?Math.PI+.142:-.142,w*.276*reach);
    if(!card)jet(gl,'arrow',tian,tip,w*.079,flare*(1-smooth((t-.543)/.23)));
  } else if(id==='hongjun'||id==='luohou') {
    const dao=id==='hongjun';
    if(dao&&lit&&!card){
      const focus=p(120,111);
      gl.beginFxBatch(false);
      gl.pushFxQuad(focus.x,focus.y,w*.387,w*.152,[1,.9,.78,a],f.roll-d*.24,74,t,0,true);
      gl.flushFxBatch(t,true);
      lightMap(gl,'splinters',focus,w*.141,w*.091,-d*.27,shine*.71);
      return;
    }
    const dot=dao?'jade':'scarlet';
    const r=(lit?.162:.116)*w;
    lightMap(gl,dot,finger,r,r,-.31*t,shine*.71);
    if(!card) {
      for(let i=0;i<(lit?5:3);i++){
        const phase=i*TAU/(lit?5:3)+d*t*3.68;
        const h=w*(.032+.057*(1-smooth(t/.76)));
        const adjust=dao?.41:.82;
        const from=(k:number)=>add(finger,h*Math.cos(k),h*adjust*Math.sin(k));
        flow(gl,dao?'jade':'flame',from(phase-.87),from(phase-.44),from(phase),w*.013,shine*.89,t*5);
      }
      if(lit&&!dao){
        const eyes=eyeMarks.get('luohou_awakened')!;
        const light=shine*.78*(1-breathAt(eyes,t))**2;
        for(let i=0;i<8;i+=4){
          const v=eyes.points;
          const at=p((v[i]+v[i+2])*.5,(v[i+1]+v[i+3])*.5);
          lightMap(gl,'scarlet',at,w*.071,w*.031,0,light);
        }
      }
    }
  } else if(id==='xifang'||id==='donghuang'||id==='yuhuang'||id==='kunpeng'){
    const flare=id==='xifang'?'jade':id==='donghuang'?'fire':id==='kunpeng'?'frost':'gold';
    const radius=w*(lit?.195:.146);
    lightMap(gl,flare,finger,radius,radius*.731,-d*t*.37,shine*.681);
    lightMap(gl,'splinters',finger,radius*.745,radius*.587,d*t*.836,shine*.76);
  } else if(id==='fuxi') {
    if(lit) lightMap(gl,'wheel',finger,w*.264,w*.264,t*.71,shine*.533);
    else if(!card)for(const [i,[x,y,u,v]] of notes.entries()){
      const k=smooth((t-.164*i)/.514);
      flow(gl,'music',p(x,y),p(x+(u-x)*.5,y-23*k),p(u,v),w*.078,a*Math.sin(k*Math.PI),k*4);
    }
  } else if(id==='tongtian'){
    if(lit){
      for (const [i,[x,y]] of bladesOnBack.entries()){
        const flicker=Math.sin(smooth((t-.103*i)/.472)*Math.PI);
        lightMap(gl,'blade',p(x,y),w*.096,w*.247,d*(x-107)*.005,shine*flicker);
      }
    } else {
      lightMap(gl,'splinters',finger,w*.128,w*.133,t*.41,shine*.723);
    }
  } else if(id==='boss_luohou'){
    lightMap(gl,'nightLotus',finger,w*.39,w*.327,0,shine*.491);
  } else if(id==='yunxiao'||id==='guanyin'||id==='ao_bing'&&lit){
    const mist=extend(finger,-Math.PI*.5,w*(.026+.041*pulse));
    lightMap(gl,id==='guanyin'?'jade':'tide',mist,w*.183,w*.192,.4*t,shine*.827);
  } else if(id==='zhu_bajie') {
    const surf=shine*smooth((t-.242)/.418);
    flow(gl,'sea',p(-11,166),p(77,172),p(194,104),w*.217,surf*.93,t*5.7);
    lightMap(gl,'frost',finger,w*.312,w*.18,-.46*d,surf*.632);
  } else if(id==='pangu'||id==='xingtian'||id==='boss_niumowang'){
    lightMap(gl,'splinters',eye,w*.146,w*.084,.032,shine*.53,[1,.57,.23]);
    if(id==='pangu'&&lit)lightMap(gl,'fault',finger,w*.404,w*.365,t*.109,shine*.719);
  } else if(id==='wen_zhong'||id==='boss_wenzhong'||id==='leizhenzi'){
    const from=lit&&id==='leizhenzi'?p(196,72):eye;
    lightMap(gl,'splinters',from,w*.156,w*.126,t*.823,shine*.911,[.63,.873,1]);
  } else if(id!=='hou_yi') {
    lightMap(gl,'splinters',finger,w*.127,w*.109,d*t*.132,shine*.632);
  }
}
