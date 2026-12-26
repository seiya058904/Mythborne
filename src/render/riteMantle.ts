import type { GlEngine, PropDrawItem } from './glEngine';
import { silkPainter, marigold, ocean, vermilion, type SilkColor } from './celestialSilk';
import type { DeityFinish } from '../data/apotheosis';

const left=new Float32Array([-.11,-.12, -.27,-.19, -.32,-.058, -.53,-.132, -.644,-.038, -.71,.07, -.58,.14, -.814,.19]);
const right=new Float32Array([.11,-.15, .284,-.22, .39,-.072, .53,.014, .61,-.043, .78,.074, .738,.195, .59,.175]);
const stream=new Float32Array([.093,-.16, .24,-.19, .36,-.155, .57,-.23, .64,-.12, .51,-.05, .73,.043, .91,.015]);
const train=new Float32Array([-.13,-.08, -.32,-.084, -.44,.053, -.61,.063, -.68,.008, -.841,.027, -.782,.144, -.706,.113]);

const stones=['stone_red','stone_gold','stone_jade','stone_azure','stone_violet'];
const rose:SilkColor=[1,.62,.69];
const chalk:SilkColor=[1,.86,.62];
const jade:SilkColor=[.16,.82,.55];

// Atlas bounds in painted pixels. Keep a gutter on each side of a feather.
export const votiveIcons={
  lotus:[6,19,426,386], crane:[430,1,846,377], peach:[853,46,1240,384],
  willow:[21,395,381,774], carp:[391,395,828,770], plume:[856,384,1247,770],
  sun:[7,778,412,1210], chime:[423,772,809,1200], guardian:[812,775,1252,1198],
} as const;
type Icon=keyof typeof votiveIcons;

/** Scaled to the unframed painting, behind the figure but ahead of the wheel.
 * Each procession borrows actual regalia from its combat choreography. */
export function riteMantle(gl:GlEngine,id:string,finish:DeityFinish,x:number,y:number,h:number,
    t:number,rise:number,shock:number,landscape:boolean) {
  const paint=silkPainter(gl), pearl=finish==='iridescent', fire=finish==='primordial';
  const d=Math.max(0,1-rise), boost=1-d*.28, alpha=Math.min(1,rise*1.7);
  if(alpha<.005)return;
  // Wind races briefly when the figure opens. Both hems come to rest
  // before the name strikes the base of the screen.
  const clock=t-d*1.6;
  const width=.075+.034*shock;
  const wind=1+shock;
  const c=pearl?rose:fire?vermilion:jade;
  const edge=pearl?chalk:fire?marigold:ocean;
  paint(x,y,h*boost,clock,alpha*.92,left,width,c,1.3,wind,.46,false,pearl);
  paint(x,y,h*boost,clock,alpha*.95,right,width,c,2.82,wind,-.5,false,pearl);
  if(gl.qualityTier!=='low') {
    paint(x,y,h*boost,clock,alpha*.92,train,.022,edge,2.12,wind,.17,false,pearl);
    paint(x,y,h*boost,clock,alpha*.91,stream,.027,edge,-1.43,wind,.27,false,pearl);
  }
  const front:PropDrawItem[]=[];
  const reach=landscape?1:.79;
  const put=(key:string,dx:number,dy:number,w:number,r=0,flip=false,brightness=1)=>{
    const propId='prop_'+key;
    const fr=gl.propFrames[propId];
    if(!fr)return;
    const a=front.length*2.28;
    const span=h*w*boost*(.93+.07*reach);
    front.push({propId, x:x+h*dx*boost*reach, y:y+h*(dy+Math.sin(t*1.49+a)*.014+.11*d),
      w:span,h:span*fr.h/fr.w,rot:r+.044*Math.sin(t+a)+d*Math.sign(dx)*.23,
      tint:[brightness,brightness,brightness,alpha],flash:.3*shock,flipX:flip});
  };
  const charm=(key:Icon,dx:number,dy:number,w:number,r=0,flip=false)=>{
    const [a,b,c,e]=votiveIcons[key];
    const span=w*h*boost;
    const angle=r+d*.29*Math.sign(dx)+.073*Math.sin(1.45*t+9*dx);
    const bob=.019*Math.cos(1.82*t+7*dy+dx*2.2);
    gl.drawVotive([(flip?c:a)/1254,b/1254,(flip?a:c)/1254,e/1254],x+h*dx*boost*reach,
      y+h*(dy+bob+.13*d),span,span*(e-b)/(c-a),angle,alpha,.42*shock);
  };
  const twins=(key:Icon,dx:number,dy:number,w:number,r=0)=>{
    charm(key,-dx,dy,w,r);charm(key,dx,dy,w,-r,true);
  };
  const pair=(key:string,dx:number,dy:number,w:number,r:number)=>{
    put(key,-dx,dy,w,r); put(key,dx,dy,w,-r,true);
  };
  const orbit=(key:string,n:number,angle:number,radius:number,dy:number,w:number)=>{
    for(let j=0;j<n;j++) {
      const phi=angle+j*Math.PI*2/n;
      const z=Math.sin(phi);
      put(key,Math.cos(phi)*radius,dy+z*.134,w*(1+.19*z),z*.14,false,1+z*.18);
    }
  };
  switch(id) {
    case 'hongjun':
      put('array_liangyi',-.492,-.121,.351,clock*.48);
      charm('crane',.527,.088,.325,-.19,true);
      break;
    case 'luohou':
      put('chaos_lotus',-.49,.062,.419,-.16);
      put('godslayer',.419,-.084,.775,-1.11);
      break;
    case 'xifang':
      charm('plume',.523,-.137,.383,.19);
      charm('lotus',-.461,.108,.4,-.14);
      break;
    case 'donghuang':
      charm('sun',-.491,-.098,.42,-.121);
      charm('chime',.47,.095,.369,.13);
      break;
    case 'yuhuang':
      twins('crane',.517,.013,.349,-.129);
      put('jade_ruyi',.513,-.171,.302,.142);
      break;
    case 'kunpeng':
      twins('plume',.53,-.044,.446,-.32);
      charm('carp',-.495,.185,.319,-.17);
      break;
    case 'sun_wukong':
      // The staff is already in his hand. Lotus thrones emerge in the clouds.
      twins('lotus',.537,.097,.212,-.12);
      break;
    case 'nezha':
      pair('wind_fire_wheel_awakened',.512,.082,.233,t*1.23);
      put('universe_ring',-.451,-.213,.199,t*.72);
      break;
    case 'yang_jian':
      put('xiaotian_hound_awakened',-.483,.115,.431,-.18,true);
      put('tri_glaive_awakened',.318,-.076,.76,-.63);
      break;
    case 'pangu':
      put('pangu_axe',.245,-.057,.744,-.23);
      put('chaos_lotus',-.457,.068,.35,-.24);
      break;
    case 'nuwa':
      for(let i=0;i<stones.length;i++){
        const a=(i+.5)*1.25664+clock*.48;
        put(stones[i],.584*Math.cos(a),-.064+.235*Math.sin(a),.076,a*.13);
      }
      break;
    case 'fuxi':
      put('array_bagua',-.471,-.09,.36,clock*.23);
      put('array_liangyi',.491,-.023,.253,-clock*.55);
      break;
    case 'yuanshi':
      charm('crane',-.475,-.121,.363,-.159);
      charm('crane',.507,-.008,.26,.018,true);
      break;
    case 'tongtian':
      // His portrait already carries the four upright blades.
      pair('array_sword',.528,-.072,.245,clock*.26);
      break;
    case 'laojun':
      charm('crane',.471,-.111,.31,.042,true);
      put('cinnabar_furnace',-.45,-.065,.335,-.08);
      break;
    case 'xingtian':
      // Bronze war chimes accompany Gan and Qi in the painted hands.
      twins('chime',.519,-.033,.225,-.124);
      break;
    case 'hou_yi':
      charm('sun',-.488,-.094,.324,-.126);
      for(let i=0;i<3;i++)put('sun_arrow',.333,-.011+i*.061,.691,-.62+.19*i);
      break;
    case 'baize':
      for(let i=0;i<7;i++) {
        const a=t*.32+i*Math.PI*2/7;
        charm('plume',.588*Math.cos(a),-.08+Math.sin(a)*.239,.126,a-.8);
      }
      break;
    case 'yunxiao':
      charm('carp',.524,.083,.258,-.15);
      put('array_jiuqu',-.471,-.078,.334,-clock*.24);
      break;
    case 'hong_haier':
      put('samadhi_lotus',.464,-.053,.276,.22);
      charm('lotus',-.493,-.04,.279,-.19);
      break;
    case 'tieshan':
      for(let i=0;i<5;i++) {
        const phi=t*.391+i*1.2566;
        charm('willow',.555*Math.cos(phi),-.044+.19*Math.sin(phi),.187,phi-.88);
      }
      break;
    case 'zhao_gongming':
      orbit('sea_pearl_orb',18,t*.21,.627,-.079,.073);
      break;
    case 'guanyin':
      charm('willow',.496,-.144,.342,-.28);
      charm('lotus',-.524,.051,.274,-.19);
      break;
    case 'niu_mowang':
      twins('guardian',.536,.031,.255,-.09);
      break;
    case 'wen_zhong':
      put('mo_qilin',.454,.052,.413,.082,true);
      charm('chime',-.512,-.123,.178,-.24);
      break;
    case 'tang_sanzang':
      put('golden_bowl',-.449,-.058,.233,-.126);
      charm('chime',.481,-.046,.192,.12);
      break;
    case 'ao_bing':
      twins('carp',.516,.009,.315,-.485);
      break;
    case 'jiang_ziya':
      put('apricot_banner',-.438,-.056,.298,-.313);
      charm('crane',.457,.008,.32,.097,true);
      break;
    case 'leizhenzi':
      twins('plume',.554,-.045,.276,-1.45);
      twins('plume',.52,.09,.214,-.992);
      break;
    case 'shen_gongbao':
      orbit('talisman_seal',9,t*.313,.581,-.133,.092);
      break;
    case 'zhu_bajie':
      for(let i=0;i<5;i++) {
        const phi=t*.331+i*1.2566;
        charm('peach',.58*Math.cos(phi),-.059+.169*Math.sin(phi),.174,.53*Math.cos(phi));
      }
      break;
    case 'sha_wujing':
      charm('carp',-.535,.042,.277,-.24);
      orbit('sea_pearl_orb',9,t*.29,.574,-.112,.098);
      break;
  }
  gl.drawProps(front);
  paint(x,y,h,clock,alpha*.88);
}
