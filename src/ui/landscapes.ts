import { assetUrl } from '../assets';

// One independent landscape per player and boss. Decode only the sheets
// needed by the two formations, ahead of the first charge.
export const landscapes:Record<string,[string,number,number]>={};
function sheet(file:string, cols:number, ids:string[]){
  ids.forEach((id,i)=>{if(id)landscapes[id]=[file,cols,i]});
}
sheet('visions.png',2,['sun_wukong','nezha','nuwa','tongtian']);
sheet('realms.png',3,['pangu','yang_jian','niu_mowang','ao_bing','wen_zhong','shen_gongbao','tang_sanzang','baize','fuxi']);
sheet('omensEast.webp',3,['boss_aobing','boss_niumowang','boss_lijing','boss_wenzhong','boss_luohou','hou_yi','tieshan','guanyin','jiang_ziya']);
sheet('omensWest.webp',3,['xingtian','yuanshi','yunxiao','hong_haier','','','leizhenzi','zhao_gongming','laojun']);
sheet('immortals.webp',2,['zhu_bajie','sha_wujing']);
sheet('celestial-sky.webp',2,['xifang','donghuang','yuhuang','kunpeng']);
sheet('zenith-sky.webp',2,['hongjun','','luohou']);

export function vistaStyle(id:string){
  const vision=landscapes[id];
  if(!vision)return '';
  const [file,n,tile]=vision;
  const pos=(i:number)=>1+i*98/(n-1);
  return `background-image:url('${assetUrl('./assets/ui/'+file)}');background-size:${n*102}% ${n*102}%;background-position:${pos(tile%n)}% ${pos(Math.floor(tile/n))}%`;
}
